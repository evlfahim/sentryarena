# SentryArena

> A high-performance browser-based top-down shooter featuring a built-in level editor, persistent high scores, and modular bot AI, runnable locally without heavy engine dependencies.

Task: Top-down 2D arena shooter in the browser with bots, power-ups, a level editor and local high scores #game #web

## Why it is better than what exists
- KOBUGE-Incubator/ringed
- mirceaiscoding/PROG_JOC
- ht2k9/MonoGame-TopDown-Shooter

## Features
- Top-down 2D arena shooter with WASD movement and mouse aiming.
- Built-in level editor with grid snapping, tile placement, and spawn points.
- Bot AI with patrol, chase, and shoot behaviors.
- Power-up system including speed, shield, multi-shot, and health.
- Local high scores saved to browser localStorage.
- Modular architecture separating game logic from rendering.
- Configurable bot count and difficulty settings.
- Responsive canvas scaling and particle effects.

## Stack
TypeScript, Vite, Canvas API, LocalStorage

## Steps
- [x] 1. Initialize project with Vite and TypeScript, install dependencies, and run initial build and test to verify environment. Command: `npm create vite@latest sentry-arena -- --template vanilla-ts && cd sentry-arena && npm install && npm run build && npm run test`
- [x] 2. Implement core game loop, input manager, and canvas renderer; verify compilation. Command: `npm run build`
- [x] 3. Add player movement with WASD, mouse aiming, and wall collision; verify with test script. Command: `npm run test:movement`
- [x] 4. Implement bullet physics, enemy spawning, and damage system; verify compilation. Command: `npm run build`
- [x] 5. Create bot AI with chase and shoot behaviors; verify with test script. Command: `npm run test:ai`
- [x] 6. Add power-up types, random spawning, and effect application; verify compilation. Command: `npm run build`
- [x] 7. Implement local high scores using localStorage and UI display; verify with test script. Command: `npm run test:scores`
- [x] 8. Build level editor UI with tile palette and grid rendering; verify compilation. Command: `npm run build`
- [x] 9. Implement level editor logic for placing tiles, setting spawn points, and saving to JSON; verify with test script. Command: `npm run test:editor`
- [x] 10. Integrate editor levels into game mode and add level selector menu; verify compilation. Command: `npm run build`
- [x] 11. Add particle effects for combat feedback and optimize rendering with object pooling; verify performance. Command: `npm run test:perf`
- [x] 12. Polish UI with menus, HUD, game over screen, and settings; verify compilation. Command: `npm run build`
- [x] 13. Write README with setup instructions, controls, and plugin integration guide. Command: `npm run test:readme`
- [x] 14. Fix: Bot AI 'attack' state is defined in types and botAI.ts but never handled in game.ts updateBots() — bots only patrol and chase, never enter attack mode. The game.ts updateBots() only checks for 'patrol' and 'chase' states (lines 799, 817), completely ignoring 'attack'.
- [x] 15. Fix: game.ts does not import or use the modular botAI.ts, gameLogic.ts, or powerUps.ts modules — all AI, game logic, and power-up logic is re-implemented inline in game.ts, making those modules dead code despite having 237 tests. This contradicts the plan's claim of "Modular architecture separating game logic from rendering."
- [x] 16. Fix: movement.ts now uses delta time (dt) parameter instead of hardcoded `1/60` timestep, making movement frame-rate independent. The `updatePlayer` function accepts an optional `dt` parameter (defaulting to `1/60` for backward compatibility), and uses it for position updates. Added 3 tests verifying delta time behavior. Command: `npm run build && npm test`
