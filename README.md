# fishtank-sandbox-template

3D world renderer for the fishtank app builder. The app builder's AI generates world JSON, sends it to this template via `postMessage`, and the player explores it in 3D.

## How It Works

1. Template loads in an iframe, shows "Waiting for world data..."
2. App builder generates world JSON via opencode/AI
3. App builder sends `postMessage({ type: 'SET_WORLD', world: {...} })` to the iframe
4. Three.js renders the primitives, player walks around

## postMessage API

**Parent → iframe:**
```js
// Send parsed world object
iframe.postMessage({ type: 'SET_WORLD', world: worldStateObject }, '*')

// Send raw AI text output (will extract JSON automatically)
iframe.postMessage({ type: 'SET_WORLD_RAW', text: aiResponseString }, '*')

// Clear the world
iframe.postMessage({ type: 'CLEAR_WORLD' }, '*')
```

**iframe → Parent:**
```js
// Template is ready to receive data
{ type: 'SANDBOX_READY' }
```

## World JSON Format

```json
{
  "name": "Medieval Castle Town",
  "description": "A walled castle with towers",
  "groundColor": "#3a5a2e",
  "skyPreset": "sunset",
  "ambientLight": 0.5,
  "objects": [
    {
      "id": "wall-1",
      "type": "box",
      "position": [0, 2.5, -10],
      "size": [20, 5, 1],
      "color": "#8B7355",
      "label": "castle wall"
    }
  ]
}
```

## Controls

- **WASD** — Move
- **A/D** — Rotate camera
- **Escape** — Pause/unpause

## Stack

- Next.js 14 (static export)
- Three.js + React Three Fiber + drei
- No external API calls — pure renderer
