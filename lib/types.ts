/**
 * Game State Machine
 */
export enum GameState {
  IDLE = 'idle',
  GENERATING = 'generating',
  PLAYING = 'playing',
  PAUSED = 'paused',
}

/**
 * What the AI generates — a single 3D primitive
 */
export interface WorldObject {
  id: string;
  type: 'box' | 'sphere' | 'cylinder' | 'cone' | 'plane';
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  label?: string;
  rotation?: [number, number, number];
  emissive?: string;
  metalness?: number;
  roughness?: number;
}

/**
 * Complete world state from AI response
 */
export interface WorldState {
  name: string;
  description: string;
  groundColor: string;
  skyPreset: string;
  ambientLight: number;
  objects: WorldObject[];
}

/**
 * Result returned when game ends
 */
export interface GameResult {
  score?: number;
  highScore?: number;
  level?: number;
  time?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Messages sent to parent frame (fishtank)
 */
export type GameMessage =
  | { type: 'GAME_READY' }
  | { type: 'GAME_START' }
  | { type: 'GAME_PAUSE' }
  | { type: 'GAME_RESUME' }
  | { type: 'WORLD_GENERATED'; worldName: string }
  | { type: 'SCORE_UPDATE'; score: number };
