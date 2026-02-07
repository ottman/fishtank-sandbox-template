import { useState, useCallback, useEffect } from 'react';
import { GameState, GameMessage } from '../types';

/**
 * Game state machine hook for sandbox
 */
export function useGameState() {
  const [state, setState] = useState<GameState>(GameState.IDLE);

  const postMessage = useCallback((message: GameMessage) => {
    if (typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage(message, '*');
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      postMessage({ type: 'GAME_READY' });
    }
  }, [postMessage]);

  const startGenerating = useCallback(() => {
    setState(GameState.GENERATING);
  }, []);

  const play = useCallback(() => {
    setState(GameState.PLAYING);
    postMessage({ type: 'GAME_START' });
  }, [postMessage]);

  const pause = useCallback(() => {
    setState(GameState.PAUSED);
    postMessage({ type: 'GAME_PAUSE' });
  }, [postMessage]);

  const resume = useCallback(() => {
    setState(GameState.PLAYING);
    postMessage({ type: 'GAME_RESUME' });
  }, [postMessage]);

  const reset = useCallback(() => {
    setState(GameState.IDLE);
  }, []);

  return {
    state,
    startGenerating,
    play,
    pause,
    resume,
    reset,
    postMessage,
    isPlaying: state === GameState.PLAYING,
    isPaused: state === GameState.PAUSED,
    isGenerating: state === GameState.GENERATING,
    isIdle: state === GameState.IDLE,
  };
}
