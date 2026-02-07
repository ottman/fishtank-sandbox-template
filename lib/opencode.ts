import { WORLD_GEN_SYSTEM_PROMPT } from './prompts';
import { parseWorldResponse } from './worldParser';
import { WorldState } from './types';

const OPENCODE_BASE_URL = 'http://localhost:4096';
const MODEL = { providerID: 'openrouter', modelID: 'anthropic/claude-sonnet-4' };

interface SSEEvent {
  type: string;
  properties: Record<string, unknown>;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * OpenCode client wrapper for world generation.
 * Uses raw fetch + EventSource to avoid Node.js dependency issues with the SDK in browser.
 */
export class OpenCodeWorldGen {
  private baseUrl: string;
  private sessionId: string | null = null;
  private connectPromise: Promise<string> | null = null;
  private onStatusChange?: (status: ConnectionStatus) => void;

  constructor(baseUrl: string = OPENCODE_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setStatusCallback(cb: (status: ConnectionStatus) => void) {
    this.onStatusChange = cb;
  }

  /**
   * Start connecting in the background. Safe to call multiple times.
   */
  connect(): Promise<string> {
    if (this.sessionId) return Promise.resolve(this.sessionId);
    if (this.connectPromise) return this.connectPromise;
    this.connectPromise = this.createSession();
    return this.connectPromise;
  }

  /**
   * Create a session with patient retry logic (opencode can take 30-60s to start)
   */
  private async createSession(): Promise<string> {
    let retries = 0;
    const maxRetries = 20;
    let delay = 3000;

    this.onStatusChange?.('connecting');

    while (retries < maxRetries) {
      try {
        const res = await fetch(`${this.baseUrl}/session?directory=${encodeURIComponent('/home/user')}`, {
          method: 'POST',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data?.id) {
          this.sessionId = data.id;
          this.onStatusChange?.('connected');
          return this.sessionId!;
        }
        throw new Error('No session ID returned');
      } catch (err) {
        retries++;
        if (retries >= maxRetries) {
          this.connectPromise = null;
          this.onStatusChange?.('error');
          throw new Error(`Failed to connect to OpenCode after ${maxRetries} attempts. Is the server running at ${this.baseUrl}?`);
        }
        await new Promise(r => setTimeout(r, delay));
        // Increase delay but cap at 5s to stay responsive
        delay = Math.min(delay * 1.3, 5000);
      }
    }
    throw new Error('Failed to create session');
  }

  /**
   * Generate a world from a prompt. Streams SSE events and calls onText for each text chunk.
   * Returns the final WorldState.
   */
  async generateWorld(
    prompt: string,
    onText?: (text: string) => void,
  ): Promise<WorldState> {
    // Ensure we have a session
    await this.connect();

    // Send the prompt async
    const res = await fetch(`${this.baseUrl}/session/${this.sessionId}/prompt_async`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        parts: [{ type: 'text', text: prompt }],
        system: WORLD_GEN_SYSTEM_PROMPT,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Failed to send prompt: HTTP ${res.status} ${body}`);
    }

    // Subscribe to SSE events and accumulate the response
    const fullText = await this.streamResponse(onText);
    return parseWorldResponse(fullText);
  }

  /**
   * Stream SSE events from opencode, accumulating text parts into full response
   */
  private streamResponse(onText?: (text: string) => void): Promise<string> {
    return new Promise((resolve, reject) => {
      let fullText = '';
      let settled = false;

      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          eventSource.close();
          if (fullText.length > 0) {
            resolve(fullText);
          } else {
            reject(new Error('Timeout waiting for AI response (2 min)'));
          }
        }
      }, 120000);

      const eventSource = new EventSource(`${this.baseUrl}/event/subscribe`);

      eventSource.onmessage = (event) => {
        try {
          const data: SSEEvent = JSON.parse(event.data);

          // Ignore heartbeat and other non-relevant events
          if (data.type === 'server.heartbeat') return;

          if (data.type === 'message.part.updated') {
            const props = data.properties as {
              part: { type: string; text: string; id: string; messageID: string };
              delta?: string;
            };
            if (props.part?.type === 'text' && props.delta) {
              fullText += props.delta;
              onText?.(fullText);
            }
          }

          if (data.type === 'session.status') {
            const status = (data.properties as { status: { type: string } }).status;
            if (status.type === 'idle' && fullText.length > 0) {
              if (!settled) {
                settled = true;
                clearTimeout(timeout);
                eventSource.close();
                resolve(fullText);
              }
            }
          }

          if (data.type === 'session.error') {
            if (!settled) {
              settled = true;
              clearTimeout(timeout);
              eventSource.close();
              reject(new Error('OpenCode session error'));
            }
          }
        } catch {
          // Ignore parse errors on individual events
        }
      };

      eventSource.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          eventSource.close();
          if (fullText.length > 0) {
            resolve(fullText);
          } else {
            reject(new Error('SSE connection lost'));
          }
        }
      };
    });
  }

  isConnected(): boolean {
    return this.sessionId !== null;
  }

  getSessionId(): string | null {
    return this.sessionId;
  }
}
