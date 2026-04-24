# Wizard Duel

A low-poly Three.js wizard duel game. You control a spell-casting wizard in a magical courtyard and fight either an AI rival or a second local player.

## Run

```sh
npm install
npm run dev -- --port 5173
```

Open `http://127.0.0.1:5173/`.

## Controls

- Player 1: `WASD` to move, `1`-`4` to cast.
- Player 2 in local PvP: arrow keys to move, `I`, `O`, `P`, `L` to cast.
- Use the HUD button to switch between AI and local PvP.

## Verify

```sh
npm run build
npm run verify:render
```

The render verifier opens the game at desktop and mobile viewports, writes screenshots to `artifacts/`, and checks that the canvas is visible and nonblank.
