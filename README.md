# ◭ PRISM RUSH AR

[Play the live game](https://prism-rush-ar.vercel.app) · [Release status](PROGRESS.md) · [Limits](docs/known-limitations.md)

Tap virtual energy emblems in an optional camera overlay. Stay stationary with a clear area around you. The targets follow the virtual game clock and have no connection to a person's real location.

![Orbit Break on Chromium with synthetic camera input](docs/play.png)

## Play with a group

The host and nine guests can play together. Choose Chroma League for five versus five, Prism Clash for individual scores, or Relay Control for timed objectives. Enter distinct nicknames. Create a room and share the link or scan its QR with the phone camera app. Each player needs an independent browser session. Everyone selects Ready up before the host launches. Tap an opposing emblem to score. Orbit Break is the solo option.

## Build and verify

Use Node 22 and pnpm 11. Put a dedicated Neon PostgreSQL connection in DATABASE_URL in .env.local. Keep it server-only.

```sh
pnpm install --frozen-lockfile
node --env-file=.env.local apply.mjs
pnpm dev
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
vercel deploy
vercel --prod
```

Run browser tests with the dev server running. Set BASE_URL for a deployed origin. Use node smoke.mjs ORIGIN for a real room simulation and node socket.mjs ORIGIN for WebSocket verification.

## Architecture

```mermaid
flowchart LR
  Camera --> Browser
  Browser -->|JSON actions| Next.js
  Next.js -->|validated revisions| PostgreSQL
  PostgreSQL -->|room snapshot| Next.js
  Next.js -->|WebSocket or HTTP| Browser
```

React, TypeScript, Tailwind CSS, Three.js, Zod and Vercel Functions drive the game. Target browsers are Android Chrome, iOS Safari and desktop Chrome. Touch is the baseline. Sensor and camera features depend on hardware and permission. Only desktop Chromium has been exercised with synthetic video. The emblem, procedural graphics and oscillator sounds were authored for this project. Third-party packages retain their licenses.

Next work includes hardware tests, abuse controls, registration, persistent progression, spatial tracking and advanced encounters. See [tracking](docs/ar-tracking.md), [deployment](docs/deployment.md) and [test coverage](docs/testing.md).
