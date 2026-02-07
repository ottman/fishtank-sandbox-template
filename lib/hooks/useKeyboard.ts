import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Keyboard input hook for 3D games
 */
export function useKeyboard() {
  const [keys, setKeys] = useState<Set<string>>(new Set());
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handleDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      setKeys(new Set(keysRef.current));
    };
    const handleUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      setKeys(new Set(keysRef.current));
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, []);

  const isPressed = useCallback((code: string) => keysRef.current.has(code), []);

  const movement = {
    forward: keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp'),
    backward: keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown'),
    left: keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft'),
    right: keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight'),
    jump: keysRef.current.has('Space'),
    sprint: keysRef.current.has('ShiftLeft'),
    crouch: keysRef.current.has('ControlLeft'),
  };

  return { keys, isPressed, movement };
}
