# fishtank-sandbox-template

AI-powered 3D world sandbox. Type a prompt (e.g. "create a medieval castle town"), the AI generates a world as JSON primitives, Three.js renders it, and you walk around exploring.

## How It Works

1. **Describe a world** — Enter a prompt like "a forest with a cabin" or "an alien planet"
2. **AI generates it** — OpenCode sends the prompt to Claude, which returns JSON describing 3D primitives
3. **Explore in 3D** — Three.js renders the primitives and you walk around with WASD controls

## Architecture

```
[Player] → [Prompt Input] → [OpenCode API :4096] → [Claude] → [World JSON]
                                                                     ↓
[Player walks around] ← [Three.js renders primitives] ← [Parse JSON objects]
```

## Controls

- **WASD** — Move
- **A/D** — Rotate camera
- **Enter** — Open prompt bar to modify the world
- **Escape** — Pause

## Setup

Designed to run in an e2b sandbox with the opencode server at `localhost:4096`.

```bash
npm install
npm run dev
```

## Stack

- **Next.js 14** — App framework
- **Three.js + React Three Fiber** — 3D rendering
- **OpenCode** — AI integration (REST + SSE at localhost:4096)

## Template

Based on `fishtank-threejs-template`. Built for the fishtank platform.
