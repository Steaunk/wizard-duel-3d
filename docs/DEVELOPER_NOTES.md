# Wizard Duel Developer Notes

You are building a small Three.js arena game where the player controls a low-poly wizard and fights either an AI rival or a second local player.

## Files to inspect first

- `src/main.js`: all game logic, scene creation, controls, AI, spell behavior, collision, and rendering.
- `src/styles.css`: HUD layout, spell cards, meters, and responsive styling.
- `index.html`: canvas and HUD DOM targets.
- `package.json`: Vite scripts and Three.js dependency.

## Key systems in `src/main.js`

- `createArena()`: builds the low-poly magical courtyard, towers, candles, crystals, and terrain.
- `createWizard()`: builds the wizard model from simple meshes.
- `createFighter()`: stores gameplay stats for each wizard.
- `SPELLS`: defines spell cost, cooldown, color, damage, speed, and behavior.
- `castSpell()`: central spell dispatcher.
- `updateProjectiles()`: handles projectile movement, collisions, damage, slow, shield, and knockback.
- `updateAI()`: moves the rival and chooses spells in AI mode.
- `updateCamera()`: third-person camera tracking the player and rival.

## Implementation notes

- Keep the game full-screen and canvas-first. The HUD should remain informative but never block the arena.
- If you add new spells, define them in `SPELLS`, then add behavior in `castSpell()` or `updateProjectiles()`.
- If you split files later, good boundaries would be `scene.js`, `fighter.js`, `spells.js`, `input.js`, and `ui.js`.
- Verify changes with `npm run build` and a browser check on the Vite dev server.
