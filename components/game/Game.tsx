'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { WorldState } from '@/lib/types';
import { parseWorldResponse } from '@/lib/worldParser';
import WorldRenderer from './WorldRenderer';
import Player from './Player';
import styles from './Game.module.css';

export default function Game() {
  const [world, setWorld] = useState<WorldState | null>(null);
  const [paused, setPaused] = useState(false);

  // Listen for world data from parent frame (app builder)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data) return;

      // Accept world JSON directly
      if (data.type === 'SET_WORLD' && data.world) {
        try {
          // If world is a string, parse it; if object, validate it
          const worldState = typeof data.world === 'string'
            ? parseWorldResponse(data.world)
            : parseWorldResponse(JSON.stringify(data.world));
          setWorld(worldState);
          setPaused(false);
        } catch (err) {
          console.error('[Sandbox] Failed to parse world data:', err);
        }
        return;
      }

      // Accept raw JSON string (AI output piped directly)
      if (data.type === 'SET_WORLD_RAW' && typeof data.text === 'string') {
        try {
          const worldState = parseWorldResponse(data.text);
          setWorld(worldState);
          setPaused(false);
        } catch (err) {
          console.error('[Sandbox] Failed to parse raw world text:', err);
        }
        return;
      }

      // Clear world
      if (data.type === 'CLEAR_WORLD') {
        setWorld(null);
        return;
      }
    };

    window.addEventListener('message', handleMessage);

    // Tell parent we're ready to receive world data
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'SANDBOX_READY' }, '*');
    }

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Keyboard: Escape to pause/unpause
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && world) {
        setPaused(p => !p);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [world]);

  const handleResume = useCallback(() => setPaused(false), []);
  const handleClear = useCallback(() => {
    setWorld(null);
    setPaused(false);
  }, []);

  return (
    <div className={styles.container}>
      <Canvas shadows camera={{ fov: 75, position: [0, 5, 15] }}>
        <Suspense fallback={null}>
          {world ? (
            <>
              <WorldRenderer world={world} />
              <Player enabled={!paused} />
            </>
          ) : (
            <>
              <ambientLight intensity={0.5} />
              <Sky sunPosition={[100, 20, 100]} />
            </>
          )}
        </Suspense>
      </Canvas>

      {/* HUD - shown when world is loaded and not paused */}
      {world && !paused && (
        <div className={styles.hud}>
          <div className={styles.worldName}>{world.name}</div>
          <div className={styles.worldDesc}>{world.description}</div>
          <div className={styles.controls}>
            WASD to move &bull; A/D to rotate camera &bull; Esc to pause
          </div>
        </div>
      )}

      {/* Waiting state — no world loaded */}
      {!world && (
        <div className={styles.overlay}>
          <h2>Sandbox</h2>
          <p className={styles.subtitle}>
            Waiting for world data...
          </p>
          <p className={styles.hint}>
            Use the app builder to generate a 3D world
          </p>
        </div>
      )}

      {/* Paused */}
      {world && paused && (
        <div className={styles.overlay}>
          <h2>Paused</h2>
          <p className={styles.subtitle}>{world.name}</p>
          <button onClick={handleResume}>Resume</button>
          <button onClick={handleClear} className={styles.secondaryBtn}>Clear World</button>
        </div>
      )}
    </div>
  );
}
