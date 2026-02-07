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
 * Messages sent to parent frame (fishtank)
 */
export type GameMessage =
  | { type: 'SANDBOX_READY' }
  | { type: 'WORLD_LOADED'; worldName: string };
