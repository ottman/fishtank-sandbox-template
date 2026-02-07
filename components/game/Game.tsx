'use client';

import { Suspense, useState, useRef, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { useGameState } from '@/lib/hooks/useGameState';
import { useSynthSound } from '@/lib/hooks/useSynthSound';
import { GameState, WorldState } from '@/lib/types';
import { OpenCodeWorldGen, ConnectionStatus } from '@/lib/opencode';
import WorldRenderer from './WorldRenderer';
import Player from './Player';
import PromptBar from './PromptBar';
import styles from './Game.module.css';

export default function Game() {
  const {
    state,
    startGenerating,
    play,
    pause,
    resume,
    reset,
    postMessage,
    isPlaying,
  } = useGameState();

  const sound = useSynthSound();
  const [world, setWorld] = useState<WorldState | null>(null);
  const [streamText, setStreamText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [idlePrompt, setIdlePrompt] = useState('');
  const [showPromptBar, setShowPromptBar] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const clientRef = useRef<OpenCodeWorldGen | null>(null);

  // Initialize opencode client and pre-connect on mount
  useEffect(() => {
    const client = new OpenCodeWorldGen();
    client.setStatusCallback(setConnectionStatus);
    clientRef.current = client;

    // Start connecting immediately so session is ready when user submits
    client.connect().catch(() => {
      // Error status already set via callback
    });
  }, []);

  const getClient = useCallback(() => {
    if (!clientRef.current) {
      const client = new OpenCodeWorldGen();
      client.setStatusCallback(setConnectionStatus);
      clientRef.current = client;
    }
    return clientRef.current;
  }, []);

  // Generate world from prompt
  const generateWorld = useCallback(async (prompt: string) => {
    setError(null);
    setStreamText('');
    startGenerating();

    try {
      const client = getClient();
      const result = await client.generateWorld(prompt, (text) => {
        // Show last 200 chars of streaming text
        setStreamText(text.slice(-200));
      });

      setWorld(result);
      sound.powerup();
      postMessage({ type: 'WORLD_GENERATED', worldName: result.name });
      play();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate world';
      setError(message);
      sound.hit();
    }
  }, [startGenerating, getClient, play, sound, postMessage]);

  // Handle modifying existing world
  const modifyWorld = useCallback(async (prompt: string) => {
    const modifyPrompt = world
      ? `The current world is "${world.name}": ${world.description}. It has ${world.objects.length} objects. The user wants to: ${prompt}. Generate the COMPLETE updated world JSON including all existing objects plus modifications.`
      : prompt;

    await generateWorld(modifyPrompt);
  }, [world, generateWorld]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (state === GameState.PLAYING) {
        if (e.key === 'Escape') {
          if (showPromptBar) {
            setShowPromptBar(false);
          } else {
            pause();
          }
        } else if (e.key === 'Enter' && !showPromptBar) {
          setShowPromptBar(true);
        }
      } else if (state === GameState.PAUSED) {
        if (e.key === 'Escape') {
          resume();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [state, showPromptBar, pause, resume]);

  // Handle idle prompt submit
  const handleIdleSubmit = () => {
    const trimmed = idlePrompt.trim();
    if (!trimmed) return;
    generateWorld(trimmed);
  };

  const connectionLabel = connectionStatus === 'connected'
    ? 'Connected to AI'
    : connectionStatus === 'connecting'
    ? 'Connecting to AI...'
    : connectionStatus === 'error'
    ? 'Failed to connect'
    : 'Waiting...';

  return (
    <div className={styles.container}>
      <Canvas shadows camera={{ fov: 75, position: [0, 5, 15] }}>
        <Suspense fallback={null}>
          {isPlaying && world && (
            <>
              <WorldRenderer world={world} />
              <Player enabled={!showPromptBar} />
            </>
          )}
          {!isPlaying && (
            <>
              <ambientLight intensity={0.5} />
              <Sky sunPosition={[100, 20, 100]} />
            </>
          )}
        </Suspense>
      </Canvas>

      {/* HUD - shown while playing */}
      {isPlaying && world && (
        <div className={styles.hud}>
          <div className={styles.worldName}>{world.name}</div>
          <div className={styles.worldDesc}>{world.description}</div>
          <div className={styles.controls}>
            WASD to move &bull; A/D to rotate camera &bull; Enter to modify world &bull; Esc to pause
          </div>
          <button className={styles.pauseBtn} onClick={pause}>Pause</button>
        </div>
      )}

      {/* Floating prompt bar while playing */}
      {isPlaying && (
        <PromptBar
          onSubmit={(prompt) => {
            setShowPromptBar(false);
            modifyWorld(prompt);
          }}
          visible={showPromptBar}
          placeholder="Add to or change the world..."
        />
      )}

      {/* IDLE state — full screen prompt */}
      {state === GameState.IDLE && (
        <div className={styles.overlay}>
          <h2>Sandbox</h2>
          <p className={styles.subtitle}>
            Describe a world and explore it in 3D
          </p>
          <div className={styles.idlePrompt}>
            <input
              type="text"
              value={idlePrompt}
              onChange={(e) => setIdlePrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleIdleSubmit();
              }}
              placeholder="a medieval castle town..."
              autoFocus
            />
            <button
              className={styles.generateBtn}
              onClick={handleIdleSubmit}
              disabled={!idlePrompt.trim() || connectionStatus === 'connecting'}
            >
              {connectionStatus === 'connecting' ? 'Connecting...' : 'Generate World'}
            </button>
          </div>
          <div className={styles.connectionStatus} data-status={connectionStatus}>
            {connectionLabel}
          </div>
        </div>
      )}

      {/* GENERATING state — loading */}
      {state === GameState.GENERATING && (
        <div className={styles.overlay}>
          <div className={styles.generatingContent}>
            <div className={styles.spinner} />
            <h2>Generating World...</h2>
            <p className={styles.subtitle}>
              The AI is building your world from primitives
            </p>
            {streamText && (
              <div className={styles.streamText}>{streamText}</div>
            )}
            {error && (
              <>
                <div className={styles.errorText}>{error}</div>
                <button onClick={reset}>Try Again</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* PAUSED state */}
      {state === GameState.PAUSED && (
        <div className={styles.overlay}>
          <h2>Paused</h2>
          {world && (
            <p className={styles.subtitle}>{world.name}</p>
          )}
          <button onClick={resume}>Resume</button>
          <button onClick={reset} className={styles.secondaryBtn}>New World</button>
        </div>
      )}
    </div>
  );
}
