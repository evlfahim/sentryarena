# SentryArena

A high-performance, browser-based top-down arena shooter with a built-in level editor, modular bot AI, and persistent high scores — zero engine dependencies.

## Screenshots

No screenshots are bundled with this project. Run `npm run dev` and play to see the game in action.

## Why SentryArena?

| Feature | SentryArena | [ringed](https://github.com/KOBUGE-Incubator/ringed) | [PROG_JOC](https://github.com/mirceaiscoding/PROG_JOC) | [MonoGame-TopDown-Shooter](https://github.com/ht2k9/MonoGame-TopDown-Shooter) |
|---|---|---|---|---|
| **Runs in the browser** | ✅ Canvas API | ❌ Desktop | ❌ Desktop | ❌ MonoGame (.NET) |
| **Built-in level editor** | ✅ Grid snapping, JSON export | ❌ | ❌ | ❌ |
| **Modular AI** | ✅ Patrol / chase / attack states | ❌ | ❌ | ❌ |
| **Power-up system** | ✅ 4 types with timers | ❌ | ❌ | ❌ |
| **Particle effects** | ✅ 8 effect types, object pooled | ❌ | ❌ | ❌ |
| **Local high scores** | ✅ localStorage leaderboard | ❌ | ❌ | ❌ |
| **Zero dependencies** | ✅ Only Vite + TypeScript | ❌ | ❌ | ❌ MonoGame |
| **Frame-rate independent** | ✅ Delta-time movement & AI | ❌ | ❌ | ❌ |
| **Test suite** | ✅ 552 Vitest unit tests | ❌ | ❌ | ❌ |

## Features

- **Top-down 2D shooter** — WASD movement, mouse aiming, click-to-shoot combat.
- **Bot AI** — Enemies patrol, chase, and attack with configurable difficulty and inaccuracy.
- **Power-up system** — Collect speed boosts, shields, multi-shot, and health pickups.
- **Level editor** — Place walls, set spawn points, validate layouts, and save custom levels to JSON.
- **High scores** — Local leaderboard persisted in browser `localStorage`.
- **Particle effects** — Muzzle flashes, bullet impacts, death explosions, shield bounces, and ambient dust.
- **Object pooling** — Bullets and particles use pooled allocation to minimize GC pressure.
- **Modular architecture** — Clean separation between game logic, rendering, input, AI, and editor.
- **Responsive canvas** — Scales to fit the viewport with a 960×640 logical resolution.
- **Delta-time movement** — Frame-rate independent player and bot movement.

## Install & Run

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- [npm](https://www.npmjs.com/) 9+

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd sentry-arena

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build for production

```bash
npm run build
npm run preview
```

Output is placed in `dist/`.

## Controls

### Gameplay

| Key / Action       | Effect                                      |
|--------------------|---------------------------------------------|
| `W` / `↑`          | Move up                                     |
| `A` / `←`          | Move left                                   |
| `S` / `↓`          | Move down                                   |
| `D` / `→`          | Move right                                  |
| Mouse move         | Aim direction                               |
| Left click (hold)  | Shoot                                       |
| `ESC`              | Pause / open pause menu                     |
| `Space` / `Enter`  | Confirm / start                             |

### Menus

| Key / Action       | Effect                                      |
|--------------------|---------------------------------------------|
| `↑` / `↓`          | Navigate menus                              |
| `Enter` / `Space`  | Select / confirm                            |
| `Escape`           | Go back / cancel                            |
| `E`                | Open level editor (from main menu)          |

### Settings

| Key / Action       | Effect                                      |
|--------------------|---------------------------------------------|
| `+` / `=`          | Increase bot count                          |
| `-`                | Decrease bot count                          |
| `]`                | Increase bot difficulty                     |
| `[`                | Decrease bot difficulty                     |
| `Page Up`          | Increase player speed                       |
| `Page Down`        | Decrease player speed                       |
| `Enter`            | Apply settings and close                    |
| `Escape`           | Cancel and close                            |

### Level Editor

| Key / Action       | Effect                                      |
|--------------------|---------------------------------------------|
| `1`                | Select Place Wall tool                      |
| `2`                | Select Erase Wall tool                      |
| `3`                | Select Player Spawn tool                    |
| `4`                | Select Enemy Spawn tool                     |
| Left click         | Place / erase / set spawn (depending on tool) |
| `Escape`           | Return to main menu                         |

## Game Modes

### Arena Shooter

Select a level from the level selector and fight waves of bots. Your score increases with each kill. Survive as long as you can and try to beat your high score.

### Level Editor

Design custom arenas by placing walls and setting player/enemy spawn points. Levels are saved as JSON and appear in the level selector for immediate playtesting.

## Configuration

The game accepts a partial `GameConfig` object in the `Game` constructor:

```typescript
import { Game } from './engine/game.js';

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!;

const config = {
  canvasWidth: 960,
  canvasHeight: 640,
  tileSize: 32,
  botCount: 5,
  botDifficulty: 0.5,    // 0 = easy, 1 = insane
  playerSpeed: 200,
  bulletSpeed: 500,
  bulletDamage: 25,
  playerHealth: 100,
  botHealth: 50,
  botDamage: 10,
  botSpeed: 100,
  botFireRate: 1.5,      // seconds between shots
  powerUpSpawnInterval: 10,
  particlePoolSize: 100,
  bulletPoolSize: 50,
};

const game = new Game(canvas, config);
game.start();
```

### Default Configuration

| Option                  | Default | Description                              |
|-------------------------|---------|------------------------------------------|
| `canvasWidth`           | 960     | Logical canvas width in pixels           |
| `canvasHeight`          | 640     | Logical canvas height in pixels           |
| `tileSize`              | 32      | Grid tile size for walls and editor      |
| `botCount`              | 5       | Number of enemy bots                     |
| `botDifficulty`         | 0.5     | 0 (easy) to 1 (insane)                   |
| `playerSpeed`           | 200     | Player movement speed (px/s)             |
| `bulletSpeed`           | 500     | Bullet travel speed (px/s)               |
| `bulletDamage`          | 25      | Damage per bullet                        |
| `playerHealth`          | 100     | Player starting health                   |
| `botHealth`             | 50      | Bot starting health                      |
| `botDamage`             | 10      | Damage dealt by bot bullets              |
| `botSpeed`              | 100     | Bot movement speed (px/s)                |
| `botFireRate`           | 1.5     | Seconds between bot shots                |
| `powerUpSpawnInterval`  | 10      | Seconds between power-up spawns          |
| `particlePoolSize`      | 100     | Maximum concurrent particles             |
| `bulletPoolSize`        | 50      | Maximum concurrent bullets               |

## Architecture

```
src/
├── engine/
│   ├── game.ts          # Main game class: loop, state machine, orchestration
│   ├── gameLogic.ts     # Core game logic (collisions, scoring, state)
│   ├── input.ts         # Keyboard and mouse input manager
│   ├── renderer.ts      # Canvas rendering (HUD, menus, entities, particles)
│   ├── types.ts         # Shared TypeScript interfaces and type definitions
│   ├── botAI.ts         # Bot AI state machine (patrol, chase, attack)
│   ├── movement.ts      # Player movement and wall collision resolution
│   ├── particles.ts     # Particle system with object pooling and effect types
│   ├── pool.ts          # Generic object pool for bullets, particles, etc.
│   ├── powerUps.ts      # Power-up types, configs, spawning, and effects
│   ├── highScores.ts    # High score persistence via localStorage
│   ├── levelManager.ts  # Level loading, saving, and listing
│   ├── editorLogic.ts   # Editor logic: tile ops, validation, JSON serialization
│   └── editorUI.ts      # Editor UI helpers: palette, grid, sidebar rendering
├── tests/
│   └── *.test.ts        # Vitest unit tests for each engine module
├── main.ts              # Entry point: creates canvas and Game instance
├── style.css            # Global styles
└── counter.ts           # Vite template placeholder (unused)
```

### Module Responsibilities

| Module          | Responsibility                                                  |
|-----------------|-----------------------------------------------------------------|
| `game.ts`       | Central orchestrator: game loop, mode transitions, input routing |
| `gameLogic.ts`  | Pure game logic: collision detection, scoring, state updates     |
| `input.ts`      | Keyboard/mouse state tracking with delta-time input              |
| `renderer.ts`   | All Canvas 2D drawing: entities, HUD, menus, particles, editor   |
| `types.ts`      | Shared type definitions (Vec2, GameEntity, Bullet, PowerUp, etc) |
| `botAI.ts`      | Bot AI: patrol targets, chase logic, shooting with inaccuracy    |
| `movement.ts`   | Player movement, diagonal normalization, wall collision          |
| `particles.ts`  | Particle system: 8 effect types, capacity management, recycling  |
| `pool.ts`       | Generic `ObjectPool<T>` for zero-GC entity reuse                 |
| `powerUps.ts`   | Power-up configs, spawn validation, effect application           |
| `highScores.ts` | High score CRUD with pluggable `StorageAdapter`                  |
| `levelManager.ts` | Level persistence: save/load/list custom levels in localStorage|
| `editorLogic.ts`| Editor operations: place/erase walls, spawn points, validation   |
| `editorUI.ts`   | Editor visual helpers: palette items, grid, sidebar, previews    |

## Plugin Integration Guide

SentryArena is designed to be extensible. The following sections describe how to integrate custom features.

### Adding a New Power-Up Type

1. **Add the type to `PowerUpType` in `src/engine/types.ts`:**

```typescript
export type PowerUpType = 'speed' | 'shield' | 'multiShot' | 'health' | 'rapidFire';
```

2. **Add the config to `POWERUP_CONFIGS` in `src/engine/powerUps.ts`:**

```typescript
export const POWERUP_CONFIGS: Record<PowerUpType, PowerUpConfig> = {
  // ... existing configs ...
  rapidFire: { type: 'rapidFire', color: '#ff8800', label: 'RF', duration: 12 },
};
```

3. **Add the effect handler in `src/engine/game.ts` (`applyPowerUp` method):**

```typescript
case 'rapidFire':
  this.playerState.fireRate = 0.05; // Very fast fire rate
  this.playerState.multiShotTimer = config.duration; // Reuse timer
  break;
```

4. **Add the timer decay in `updatePlayer`:**

```typescript
if (this.playerState.multiShotTimer > 0) {
  this.playerState.multiShotTimer -= dt;
  if (this.playerState.multiShotTimer <= 0) {
    this.playerState.fireRate = 0.2; // Reset
    this.playerState.multiShotActive = false;
  }
}
```

### Adding a New Particle Effect

1. **Add the effect definition to `EFFECT_DEFS` in `src/engine/particles.ts`:**

```typescript
rapidFire: {
  particleCount: 6,
  speed: 60,
  colors: ['#ff8800', '#ffaa00', '#ffcc00'],
  gravity: 0,
  friction: 0.95,
  size: { min: 2, max: 5 },
  lifetime: { min: 0.3, max: 0.6 },
},
```

2. **Spawn it from anywhere in the game:**

```typescript
this.particleSystem.spawn('rapidFire', x, y, 6, 60);
```

### Adding a New Bot Behavior

1. **Extend `BotState.state` in `src/engine/types.ts`:**

```typescript
export interface BotState {
  // ... existing fields ...
  state: 'patrol' | 'chase' | 'attack' | 'flank';
}
```

2. **Add the behavior logic in `updateBots` in `src/engine/game.ts`:**

```typescript
else if (botState.state === 'flank') {
  // Move perpendicular to the player
  const angle = Math.atan2(dy, dx) + Math.PI / 2;
  bot.position.x += Math.cos(angle) * botState.speed * dt;
  bot.position.y += Math.sin(angle) * botState.speed * dt;
}
```

### Adding a Custom Renderer Component

The `CanvasRenderer` class in `src/engine/renderer.ts` is the single source of truth for all rendering. To add a custom visual element:

1. **Add a method to `CanvasRenderer`:**

```typescript
drawCustomElement(x: number, y: number, size: number, color: string): void {
  this.ctx.save();
  this.ctx.translate(x, y);
  this.ctx.fillStyle = color;
  this.ctx.beginPath();
  this.ctx.arc(0, 0, size, 0, Math.PI * 2);
  this.ctx.fill();
  this.ctx.restore();
}
```

2. **Call it from `Game.render()` in the appropriate mode block.**

### Adding a Custom Game Mode

1. **Add the mode to the `mode` type in `src/engine/game.ts`:**

```typescript
private mode: 'menu' | 'levelSelector' | 'playing' | 'gameover' | 'editor' | 'pause' | 'settings' | 'custom';
```

2. **Add an `updateCustom` method:**

```typescript
private updateCustom(dt: number): void {
  // Mode-specific update logic
}
```

3. **Add a `drawCustom` call in the `render()` method.**

4. **Add a transition to the mode from another mode (e.g., from menu).**

### Using a Custom Storage Adapter

High scores and levels use a pluggable `StorageAdapter` interface:

```typescript
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
```

Pass a custom adapter to the `Game` constructor:

```typescript
const customStorage: StorageAdapter = {
  getItem(key) { return localStorage.getItem(key); },
  setItem(key, value) { localStorage.setItem(key, value); },
};

const game = new Game(canvas, config, customStorage);
```

This is also useful for testing — use `createMemoryStorageAdapter()` from `highScores.ts` to avoid touching the real `localStorage`.

### Adding a New Weapon

1. **Extend the `Bullet` type in `types.ts` with a `weaponType` field.**
2. **Add weapon configs in a new `weapons.ts` module.**
3. **Modify `spawnBullet()` in `game.ts` to accept a weapon type and apply its properties.**
4. **Add a weapon switch key in `updatePlayer()` and store the current weapon.**

## Level Format

Custom levels are stored as JSON in `localStorage` under the key `sentry-arena-levels`. The format:

```json
{
  "version": 1,
  "levelName": "My Custom Arena",
  "gridSize": { "width": 30, "height": 20 },
  "tileSize": 32,
  "walls": [
    { "x": 0, "y": 0, "width": 32, "height": 32 },
    { "x": 32, "y": 0, "width": 32, "height": 32 }
  ],
  "spawnPoints": [
    { "x": 48, "y": 320, "type": "player" },
    { "x": 912, "y": 320, "type": "enemy" }
  ]
}
```

- `version`: Schema version (currently 1).
- `levelName`: Display name shown in the level selector.
- `gridSize`: Grid dimensions in tiles.
- `tileSize`: Size of each tile in pixels.
- `walls`: Array of wall rectangles.
- `spawnPoints`: Array of spawn points with `type` of `"player"` or `"enemy"`.

## Testing

Run the full test suite:

```bash
npm test
```

```
 Test Files  11 passed (11)
      Tests  552 passed (552)
```

Run individual test suites:

```bash
npm run test:movement    # Movement and collision tests
npm run test:ai          # Bot AI tests
npm run test:scores      # High score tests
npm run test:editor      # Editor logic tests
npm run test:perf        # Particle system tests
npm run test:ui          # UI rendering tests
```

Tests use Vitest with jsdom. All tests create temporary data in memory and never touch the real filesystem.

## Scripts

| Script              | Description                              |
|---------------------|------------------------------------------|
| `npm run dev`       | Start Vite dev server with HMR           |
| `npm run build`     | TypeScript compile + Vite production build |
| `npm run preview`   | Preview production build locally         |
| `npm test`          | Run all Vitest tests                     |
| `npm run test:*`    | Run specific test suite                  |

## License

This project is provided as-is for educational and recreational use.
