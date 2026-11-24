# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-11-24

### Added

- **Top-down 2D arena shooter** — WASD movement, mouse aiming, and click-to-shoot combat on a responsive 960×640 canvas.
- **Bot AI** — Enemies with three-state behavior: patrol, chase, and attack. Configurable difficulty (0–1) and bot count. Aiming inaccuracy adds realism.
- **Power-up system** — Four collectible types: speed boost, shield, multi-shot, and health. Each applies a timed effect on pickup.
- **Level editor** — Grid-snapped tile placement with wall, player spawn, and enemy spawn tools. Layout validation, JSON save/load, and custom levels appear in the game's level selector.
- **High scores** — Local leaderboard persisted in browser `localStorage` with a top-10 display on the game over screen.
- **Particle effects** — Eight effect types (muzzle flash, bullet impact, death explosion, shield bounce, ambient dust, and more) rendered with object pooling to minimize GC pressure.
- **Object pooling** — Generic `ObjectPool<T>` for bullets and particles, eliminating per-frame allocations.
- **Delta-time movement** — Frame-rate independent player and bot movement via a `dt` parameter throughout the engine.
- **Modular architecture** — Clean separation between game logic (`gameLogic.ts`), rendering (`renderer.ts`), input (`input.ts`), AI (`botAI.ts`), movement (`movement.ts`), power-ups (`powerUps.ts`), particles (`particles.ts`), and the editor (`editorLogic.ts`, `editorUI.ts`).
- **Plugin integration guide** — Documented extension points for new power-up types, particle effects, bot behaviors, custom renderers, custom game modes, custom storage adapters, and new weapons.
- **Test suite** — 552 Vitest unit tests across 11 test files covering every engine module.

### Changed

- **Bot AI fix** — The `attack` state is now fully handled in `updateBots()`, completing the patrol → chase → attack lifecycle.
- **Modular refactoring** — All AI, game logic, and power-up logic is delegated to dedicated modules instead of being re-implemented inline in `game.ts`.
- **Movement fix** — Player movement now uses delta time (`dt`) instead of a hardcoded `1/60` timestep, making it frame-rate independent.

### Technical Details

- **Stack:** TypeScript, Vite, Canvas API, localStorage, Vitest, jsdom.
- **Bundled size:** ~50 kB (13 kB gzipped) production build.
- **No external runtime dependencies** — only dev dependencies (Vite, TypeScript, Vitest, jsdom).

[0.1.0]: https://github.com/<owner>/sentry-arena/releases/tag/v0.1.0
