import { WorldState, WorldObject } from './types';

const VALID_TYPES = ['box', 'sphere', 'cylinder', 'cone', 'plane'] as const;
const VALID_SKY_PRESETS = [
  'sunset', 'dawn', 'night', 'noon', 'warehouse', 'forest',
  'apartment', 'studio', 'city', 'park', 'lobby',
];

/**
 * Extract JSON from an AI response that may contain markdown or extra text
 */
function extractJSON(text: string): string {
  // Try to find JSON in code fences first
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) return fenceMatch[1].trim();

  // Try to find a JSON object directly
  const braceStart = text.indexOf('{');
  const braceEnd = text.lastIndexOf('}');
  if (braceStart !== -1 && braceEnd > braceStart) {
    return text.slice(braceStart, braceEnd + 1);
  }

  return text.trim();
}

/**
 * Validate and normalize a single world object
 */
function validateObject(obj: Record<string, unknown>, index: number): WorldObject | null {
  if (!obj || typeof obj !== 'object') return null;

  const type = obj.type as string;
  if (!VALID_TYPES.includes(type as typeof VALID_TYPES[number])) return null;

  const position = obj.position as number[];
  if (!Array.isArray(position) || position.length < 3) return null;

  const size = obj.size as number[];
  if (!Array.isArray(size) || size.length < 3) return null;

  const color = typeof obj.color === 'string' ? obj.color : '#888888';
  const id = typeof obj.id === 'string' ? obj.id : `obj-${index}`;

  const result: WorldObject = {
    id,
    type: type as WorldObject['type'],
    position: [position[0], position[1], position[2]],
    size: [size[0], size[1], size[2]],
    color,
  };

  if (typeof obj.label === 'string') result.label = obj.label;
  if (Array.isArray(obj.rotation) && obj.rotation.length >= 3) {
    result.rotation = [obj.rotation[0], obj.rotation[1], obj.rotation[2]];
  }
  if (typeof obj.emissive === 'string') result.emissive = obj.emissive;
  if (typeof obj.metalness === 'number') result.metalness = obj.metalness;
  if (typeof obj.roughness === 'number') result.roughness = obj.roughness;

  return result;
}

/**
 * Parse AI response text into a validated WorldState
 */
export function parseWorldResponse(text: string): WorldState {
  const jsonStr = extractJSON(text);
  const parsed = JSON.parse(jsonStr);

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Response is not a JSON object');
  }

  const objects: WorldObject[] = [];
  if (Array.isArray(parsed.objects)) {
    for (let i = 0; i < parsed.objects.length; i++) {
      const obj = validateObject(parsed.objects[i], i);
      if (obj) objects.push(obj);
    }
  }

  if (objects.length === 0) {
    throw new Error('No valid objects found in response');
  }

  const skyPreset = VALID_SKY_PRESETS.includes(parsed.skyPreset)
    ? parsed.skyPreset
    : 'sunset';

  return {
    name: typeof parsed.name === 'string' ? parsed.name : 'Generated World',
    description: typeof parsed.description === 'string' ? parsed.description : '',
    groundColor: typeof parsed.groundColor === 'string' ? parsed.groundColor : '#1a1a2e',
    skyPreset,
    ambientLight: typeof parsed.ambientLight === 'number'
      ? Math.max(0, Math.min(1, parsed.ambientLight))
      : 0.5,
    objects,
  };
}
