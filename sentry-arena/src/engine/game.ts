/** Main game class: orchestrates the game loop, input, rendering, and game state. */

import type {
  GameState,
  Vec2,
  GameEntity,
  Bullet,
  PowerUp,
  WallTile,
  SpawnPoint,
  GameConfig,
  BotState,
  PlayerState,
  PowerUpType,
  Rect,
} from './types.js';

import { InputManager } from './input.js';
import { CanvasRenderer } from './renderer.js';
import { ObjectPool } from './pool.js';
import { ParticleSystem } from './particles.js';
import { addHighScore, getBestScore, getTopScores, createLocalStorageAdapter } from './highScores.js';
import {
  getLevelById,
  getDefaultLevel,
  extractLevelData,
  listLevelEntries,
  type LevelDefinition,
  type LevelListEntry,
  type StorageAdapter,
} from './levelManager.js';

// ─── Default config ──────────────────────────────────────────────────────────

export const DEFAULT_CONFIG: GameConfig = {
  canvasWidth: 960,
  canvasHeight: 640,
  tileSize: 32,
  botCount: 5,
  botDifficulty: 0.5,
  playerSpeed: 200,
  bulletSpeed: 500,
  bulletDamage: 25,
  playerHealth: 100,
  botHealth: 50,
  botDamage: 10,
  botSpeed: 100,
  botFireRate: 1.5,
  powerUpSpawnInterval: 10,
  particlePoolSize: 100,
  bulletPoolSize: 50,
};

// ─── Power-up configs ────────────────────────────────────────────────────────

const POWERUP_CONFIGS: Record<PowerUpType, { color: string; label: string; duration: number }> = {
  speed: { color: '#00ffff', label: 'SPD', duration: 8 },
  shield: { color: '#00ff00', label: 'SHD', duration: 6 },
  multiShot: { color: '#ffff00', label: 'MST', duration: 10 },
  health: { color: '#ff4444', label: 'HP', duration: 0 },
};

// ─── Simple AABB collision ───────────────────────────────────────────────────

function aabbOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

// ─── Entity factories ────────────────────────────────────────────────────────

function createBullet(): Bullet {
  return {
    id: '',
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    size: { width: 6, height: 6 },
    rotation: 0,
    visible: true,
    layer: 1,
    damage: 25,
    owner: 'player',
    lifetime: 0,
    maxLifetime: 3,
    update: () => {},
    render: () => {},
  };
}

function resetBullet(b: Bullet): void {
  b.position = { x: 0, y: 0 };
  b.velocity = { x: 0, y: 0 };
  b.rotation = 0;
  b.visible = false;
  b.damage = 25;
  b.owner = 'player';
  b.lifetime = 0;
  b.maxLifetime = 3;
}

// ─── Main Game class ─────────────────────────────────────────────────────────

export class Game {
  private renderer: CanvasRenderer;
  private input: InputManager;
  private state: GameState;
  private config: GameConfig;

  // Player
  private player: GameEntity;
  private playerState: PlayerState;

  // Entities
  private bullets: Bullet[] = [];
  private powerUps: PowerUp[] = [];
  private walls: WallTile[] = [];
  private spawnPoints: SpawnPoint[] = [];
  private bots: GameEntity[] = [];
  private botStates: BotState[] = [];

  // Pools
  private bulletPool: ObjectPool<Bullet>;
  private particleSystem: ParticleSystem;

  // Game mode
  private mode: 'menu' | 'levelSelector' | 'playing' | 'gameover' | 'editor' | 'pause' | 'settings';
  private powerUpTimer: number;
  private highScore: number;
  private editorMode: 'place' | 'erase' | 'setPlayer' | 'setEnemy' = 'place';
  private kills: number = 0;
  private shotsFired: number = 0;
  private shotsHit: number = 0;

  // Level selector
  private levelSelectorIndex: number = 0;
  private levelList: LevelListEntry[] = [];
  private selectedLevelId: string = 'default';

  // Canvas
  private canvas: HTMLCanvasElement;

  // Storage adapter (for testing)
  private storage: StorageAdapter;

  constructor(canvas: HTMLCanvasElement, config: Partial<GameConfig> = {}, storage?: StorageAdapter) {
    this.canvas = canvas;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.renderer = new CanvasRenderer(canvas);
    this.renderer.setSize(this.config.canvasWidth, this.config.canvasHeight);
    this.input = new InputManager();
    this.storage = storage ?? createLocalStorageAdapter();

    this.state = {
      running: false,
      paused: false,
      score: 0,
      time: 0,
      lastFrameTime: performance.now(),
    };

    this.mode = 'menu';
    this.powerUpTimer = 0;
    this.highScore = this.loadHighScore();
    this.levelSelectorIndex = 0;
    this.selectedLevelId = 'default';

    // Player entity
    this.player = {
      id: 'player',
      position: { x: 64, y: 64 },
      velocity: { x: 0, y: 0 },
      size: { width: 24, height: 24 },
      rotation: 0,
      visible: true,
      layer: 0,
      update: () => {},
      render: () => {},
    };

    this.playerState = {
      health: this.config.playerHealth,
      maxHealth: this.config.playerHealth,
      speed: this.config.playerSpeed,
      damage: this.config.bulletDamage,
      fireRate: 0.2,
      lastFireTime: 0,
      shieldActive: false,
      shieldTimer: 0,
      speedBoostTimer: 0,
      multiShotActive: false,
      multiShotTimer: 0,
    };

    // Object pools
    this.bulletPool = new ObjectPool<Bullet>(createBullet, resetBullet, this.config.bulletPoolSize);
    this.particleSystem = new ParticleSystem({ maxParticles: this.config.particlePoolSize });

    // Bind update loop
    this.gameLoop = this.gameLoop.bind(this);
  }

  // ─── Public API ──────────────────────────────────────────────────────────

  start(): void {
    this.mode = 'levelSelector';
    this.levelList = listLevelEntries(this.storage);
    this.levelSelectorIndex = 0;
    this.selectedLevelId = 'default';
    this.state.running = true;
    this.state.paused = false;
    requestAnimationFrame(this.gameLoop);
  }

  /** Start playing with a specific level by ID. */
  startWithLevel(levelId: string): void {
    const level = getLevelById(levelId, this.storage);
    if (level) {
      this.loadLevelData(level);
    } else {
      this.loadLevelData(getDefaultLevel());
    }
    this.state.score = 0;
    this.state.time = 0;
    this.state.lastFrameTime = performance.now();
    this.powerUpTimer = 0;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;

    // Reset player
    this.player.position = { x: 64, y: 64 };
    this.player.velocity = { x: 0, y: 0 };
    this.player.rotation = 0;
    this.playerState.health = this.config.playerHealth;
    this.playerState.maxHealth = this.config.playerHealth;
    this.playerState.shieldActive = false;
    this.playerState.shieldTimer = 0;
    this.playerState.speedBoostTimer = 0;
    this.playerState.multiShotActive = false;
    this.playerState.multiShotTimer = 0;
    this.playerState.lastFireTime = 0;

    // Clear entities
    this.bullets = [];
    this.powerUps = [];
    this.bots = [];
    this.botStates = [];

    // Clear pools
    while (this.bulletPool.size() > 0) {
      this.bulletPool.release(this.bulletPool.getActive()[0]);
    }
    this.particleSystem.clear();

    // Spawn bots at enemy spawn points
    const enemySpawns = this.spawnPoints.filter(sp => sp.type === 'enemy');
    for (let i = 0; i < this.config.botCount; i++) {
      this.spawnBot(enemySpawns.length > 0 ? enemySpawns[i % enemySpawns.length] : null);
    }

    // Spawn power-ups
    for (let i = 0; i < 3; i++) {
      this.spawnPowerUp();
    }

    this.mode = 'playing';
    this.state.running = true;
    this.state.paused = false;
    requestAnimationFrame(this.gameLoop);
  }

  /** Load level data (walls + spawn points) from a LevelDefinition. */
  private loadLevelData(level: LevelDefinition): void {
    const data = extractLevelData(level);
    this.walls = data.walls;
    this.spawnPoints = data.spawnPoints;

    // Set player position from spawn point if available
    const playerSpawn = this.spawnPoints.find(sp => sp.type === 'player');
    if (playerSpawn) {
      this.player.position = { x: playerSpawn.x, y: playerSpawn.y };
    }
  }

  private spawnBot(enemySpawn: SpawnPoint | null): void {
    const bot: GameEntity = {
      id: `bot_${Date.now()}_${Math.random()}`,
      position: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 },
      size: { width: 20, height: 20 },
      rotation: 0,
      visible: true,
      layer: 0,
      update: () => {},
      render: () => {},
    };

    const state: BotState = {
      health: this.config.botHealth,
      maxHealth: this.config.botHealth,
      speed: this.config.botSpeed * (0.8 + this.config.botDifficulty * 0.4),
      damage: this.config.botDamage,
      fireRate: this.config.botFireRate * (1.2 - this.config.botDifficulty * 0.4),
      lastFireTime: 0,
      state: 'patrol',
      patrolTarget: null,
      targetEntity: null,
    };

    // Place at enemy spawn point or random position
    if (enemySpawn) {
      bot.position.x = enemySpawn.x;
      bot.position.y = enemySpawn.y;
    } else {
      bot.position.x = 100 + Math.random() * (this.config.canvasWidth - 200);
      bot.position.y = 100 + Math.random() * (this.config.canvasHeight - 200);
    }

    this.bots.push(bot);
    this.botStates.push(state);
  }

  private spawnPowerUp(): void {
    const types: PowerUpType[] = ['speed', 'shield', 'multiShot', 'health'];
    const type = types[Math.floor(Math.random() * types.length)];

    const powerUp: PowerUp = {
      id: `powerup_${Date.now()}_${Math.random()}`,
      position: {
        x: 50 + Math.random() * (this.config.canvasWidth - 100),
        y: 50 + Math.random() * (this.config.canvasHeight - 100),
      },
      velocity: { x: 0, y: 0 },
      size: { width: 20, height: 20 },
      rotation: 0,
      visible: true,
      layer: 3,
      type,
      lifetime: 30,
      maxLifetime: 30,
      update: () => {},
      render: () => {},
    };

    this.powerUps.push(powerUp);
  }

  private spawnBullet(from: Vec2, angle: number, owner: 'player' | 'enemy', damage: number): Bullet {
    const bullet = this.bulletPool.acquire();
    bullet.id = `bullet_${Date.now()}_${Math.random()}`;
    bullet.position = { x: from.x, y: from.y };
    bullet.velocity = {
      x: Math.cos(angle) * this.config.bulletSpeed,
      y: Math.sin(angle) * this.config.bulletSpeed,
    };
    bullet.rotation = angle;
    bullet.damage = damage;
    bullet.owner = owner;
    bullet.lifetime = 0;
    bullet.maxLifetime = 3;
    bullet.visible = true;
    this.bullets.push(bullet);
    return bullet;
  }

  // ─── Game loop ───────────────────────────────────────────────────────────

  private gameLoop(timestamp: number): void {
    if (!this.state.running) return;

    const dt = Math.min((timestamp - this.state.lastFrameTime) / 1000, 0.05); // Cap delta time
    this.state.lastFrameTime = timestamp;

    if (!this.state.paused) {
      this.update(dt);
    }
    this.render();

    requestAnimationFrame(this.gameLoop);
  }

  // ─── Update ──────────────────────────────────────────────────────────────

  private update(dt: number): void {
    this.state.time += dt;
    this.powerUpTimer += dt;

    if (this.mode === 'menu') {
      this.updateMenu(dt);
      return;
    }

    if (this.mode === 'levelSelector') {
      this.updateLevelSelector(dt);
      return;
    }

    if (this.mode === 'gameover') {
      this.updateGameOver(dt);
      return;
    }

    if (this.mode === 'editor') {
      this.updateEditor(dt);
      return;
    }

    if (this.mode === 'pause') {
      this.updatePause(dt);
      return;
    }

    if (this.mode === 'settings') {
      this.updateSettings(dt);
      return;
    }

    // Playing mode
    if (this.state.paused) {
      this.updatePause(dt);
      return;
    }

    this.updatePlayer(dt);
    this.updateBullets(dt);
    this.updateBots(dt);
    this.updatePowerUps(dt);
    this.updateParticles(dt);
    this.spawnAmbientDust();
    this.checkCollisions();
  }

  private updateMenu(_dt: number): void {
    const input = this.input.getState();
    if (input.keys.has('enter') || input.keys.has(' ')) {
      this.start();
    }
    if (input.keys.has('e')) {
      this.mode = 'editor';
      this.input.reset();
    }
    if (input.keys.has('s') && !input.keys.has('arrowdown')) {
      this.mode = 'settings';
      this.input.reset();
    }
  }

  private updateSettings(_dt: number): void {
    const input = this.input.getState();

    // Adjust bot count
    if (input.keys.has('=')) {
      this.config.botCount = Math.min(20, this.config.botCount + 1);
      this.input.reset();
    }
    if (input.keys.has('-')) {
      this.config.botCount = Math.max(1, this.config.botCount - 1);
      this.input.reset();
    }

    // Adjust difficulty
    if (input.keys.has(']')) {
      this.config.botDifficulty = Math.min(1, this.config.botDifficulty + 0.1);
      this.input.reset();
    }
    if (input.keys.has('[')) {
      this.config.botDifficulty = Math.max(0, this.config.botDifficulty - 0.1);
      this.input.reset();
    }

    // Adjust player speed
    if (input.keys.has('PageUp')) {
      this.config.playerSpeed = Math.min(500, this.config.playerSpeed + 25);
      this.input.reset();
    }
    if (input.keys.has('PageDown')) {
      this.config.playerSpeed = Math.max(50, this.config.playerSpeed - 25);
      this.input.reset();
    }

    // Apply and close
    if (input.keys.has('enter') || input.keys.has(' ')) {
      this.mode = 'menu';
      this.input.reset();
    }

    // Cancel
    if (input.keys.has('escape')) {
      this.mode = 'menu';
      this.input.reset();
    }
  }

  private updatePause(_dt: number): void {
    const input = this.input.getState();
    if (input.keys.has('escape')) {
      this.mode = 'playing';
      this.input.reset();
    }
    if (input.keys.has('r')) {
      this.mode = 'playing';
      this.state.paused = false;
      this.state.lastFrameTime = performance.now();
      this.input.reset();
    }
    if (input.keys.has('m')) {
      this.mode = 'menu';
      this.input.reset();
    }
  }

  private updateLevelSelector(_dt: number): void {
    const input = this.input.getState();

    // Refresh level list periodically (in case levels changed)
    if (this.levelList.length === 0) {
      this.levelList = listLevelEntries(this.storage);
      this.levelSelectorIndex = 0;
    }

    // Clamp index
    if (this.levelSelectorIndex < 0) this.levelSelectorIndex = 0;
    if (this.levelSelectorIndex >= this.levelList.length) this.levelSelectorIndex = this.levelList.length - 1;

    if (input.keys.has('arrowup') || input.keys.has('w')) {
      this.levelSelectorIndex = Math.max(0, this.levelSelectorIndex - 1);
      this.input.reset();
    }
    if (input.keys.has('arrowdown') || input.keys.has('s')) {
      this.levelSelectorIndex = Math.min(this.levelList.length - 1, this.levelSelectorIndex + 1);
      this.input.reset();
    }
    if (input.keys.has('enter') || input.keys.has(' ')) {
      if (this.levelList.length > 0) {
        this.selectedLevelId = this.levelList[this.levelSelectorIndex].id;
        this.startWithLevel(this.selectedLevelId);
      }
    }
    if (input.keys.has('e')) {
      this.mode = 'editor';
      this.input.reset();
    }
    if (input.keys.has('escape')) {
      this.mode = 'menu';
      this.input.reset();
    }
  }

  private updateGameOver(_dt: number): void {
    const input = this.input.getState();
    if (input.keys.has('enter') || input.keys.has(' ')) {
      this.start();
    }
    if (input.keys.has('escape')) {
      this.mode = 'menu';
      this.input.reset();
    }
  }

  private updateEditor(_dt: number): void {
    const input = this.input.getState();
    const mouse = this.input.getMousePosition(this.canvas);
    const gridX = Math.floor(mouse.x / this.config.tileSize) * this.config.tileSize;
    const gridY = Math.floor(mouse.y / this.config.tileSize) * this.config.tileSize;

    if (input.mouseDown && input.mouseButton === 0) {
      if (this.editorMode === 'place') {
        // Check if tile already exists
        const existing = this.walls.find(w => w.x === gridX && w.y === gridY);
        if (!existing) {
          this.walls.push({ x: gridX, y: gridY, width: this.config.tileSize, height: this.config.tileSize });
        }
      } else if (this.editorMode === 'erase') {
        const idx = this.walls.findIndex(w => w.x === gridX && w.y === gridY);
        if (idx !== -1) {
          this.walls.splice(idx, 1);
        }
      } else if (this.editorMode === 'setPlayer') {
        this.spawnPoints = this.spawnPoints.filter(sp => sp.type !== 'player');
        this.spawnPoints.push({ x: gridX + this.config.tileSize / 2, y: gridY + this.config.tileSize / 2, type: 'player' });
      } else if (this.editorMode === 'setEnemy') {
        this.spawnPoints = this.spawnPoints.filter(sp => sp.type !== 'enemy');
        this.spawnPoints.push({ x: gridX + this.config.tileSize / 2, y: gridY + this.config.tileSize / 2, type: 'enemy' });
      }
    }

    // Key bindings for editor
    if (input.keys.has('1')) this.editorMode = 'place';
    if (input.keys.has('2')) this.editorMode = 'erase';
    if (input.keys.has('3')) this.editorMode = 'setPlayer';
    if (input.keys.has('4')) this.editorMode = 'setEnemy';
    if (input.keys.has('escape')) {
      this.mode = 'menu';
    }
  }

  private updatePlayer(dt: number): void {
    const input = this.input.getState();
    const mousePos = this.input.getMousePosition(this.canvas);

    // Pause toggle
    if (input.keys.has('escape')) {
      this.state.paused = true;
      this.mode = 'pause';
      this.input.reset();
      return;
    }

    // Calculate movement direction
    let dx = 0;
    let dy = 0;
    if (input.keys.has('w') || input.keys.has('arrowup')) dy -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) dy += 1;
    if (input.keys.has('a') || input.keys.has('arrowleft')) dx -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) dx += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
    }

    // Apply speed (with boost)
    let speed = this.playerState.speed;
    if (this.playerState.speedBoostTimer > 0) {
      speed *= 1.5;
      this.playerState.speedBoostTimer -= dt;
    }

    this.player.velocity.x = dx * speed;
    this.player.velocity.y = dy * speed;

    // Update position
    this.player.position.x += this.player.velocity.x * dt;
    this.player.position.y += this.player.velocity.y * dt;

    // Clamp to canvas bounds
    const halfSize = this.player.size.width / 2;
    this.player.position.x = Math.max(halfSize, Math.min(this.config.canvasWidth - halfSize, this.player.position.x));
    this.player.position.y = Math.max(halfSize, Math.min(this.config.canvasHeight - halfSize, this.player.position.y));

    // Wall collision
    this.resolveWallCollision(this.player);

    // Aim toward mouse
    this.player.rotation = Math.atan2(
      mousePos.y - this.player.position.y,
      mousePos.x - this.player.position.x
    );

    // Shooting
    if (input.mouseDown && input.mouseButton === 0) {
      const now = performance.now() / 1000;
      if (now - this.playerState.lastFireTime >= this.playerState.fireRate) {
        this.playerState.lastFireTime = now;
        const angle = this.player.rotation;

        if (this.playerState.multiShotActive) {
          // Multi-shot: fire 3 bullets spread
          for (let i = -1; i <= 1; i++) {
            this.spawnBullet(
              { x: this.player.position.x, y: this.player.position.y },
              angle + i * 0.15,
              'player',
              this.playerState.damage
            );
            this.shotsFired++;
          }
          this.particleSystem.spawn('muzzleFlash', this.player.position.x, this.player.position.y, 5, 40);
        } else {
          this.spawnBullet(
            { x: this.player.position.x, y: this.player.position.y },
            angle,
            'player',
            this.playerState.damage
          );
          this.shotsFired++;
          this.particleSystem.spawn('muzzleFlash', this.player.position.x, this.player.position.y, 3, 40);
        }
      }
    }

    // Shield timer
    if (this.playerState.shieldActive) {
      this.playerState.shieldTimer -= dt;
      if (this.playerState.shieldTimer <= 0) {
        this.playerState.shieldActive = false;
      }
    }

    // Multi-shot timer
    if (this.playerState.multiShotActive) {
      this.playerState.multiShotTimer -= dt;
      if (this.playerState.multiShotTimer <= 0) {
        this.playerState.multiShotActive = false;
      }
    }
  }

  private resolveWallCollision(entity: GameEntity): void {
    const halfW = entity.size.width / 2;
    const halfH = entity.size.height / 2;

    for (const wall of this.walls) {
      const entityRect: Rect = {
        x: entity.position.x - halfW,
        y: entity.position.y - halfH,
        width: entity.size.width,
        height: entity.size.height,
      };

      if (aabbOverlap(entityRect, wall)) {
        // Push entity out of wall
        const overlapLeft = (entity.position.x + halfW) - wall.x;
        const overlapRight = (wall.x + wall.width) - (entity.position.x - halfW);
        const overlapTop = (entity.position.y + halfH) - wall.y;
        const overlapBottom = (wall.y + wall.height) - (entity.position.y - halfH);

        const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

        if (minOverlap === overlapLeft) {
          entity.position.x = wall.x - halfW;
        } else if (minOverlap === overlapRight) {
          entity.position.x = wall.x + wall.width + halfW;
        } else if (minOverlap === overlapTop) {
          entity.position.y = wall.y - halfH;
        } else {
          entity.position.y = wall.y + wall.height + halfH;
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bullet.lifetime += dt;

      if (bullet.lifetime >= bullet.maxLifetime) {
        this.bulletPool.release(bullet);
        this.bullets.splice(i, 1);
        continue;
      }

      bullet.position.x += bullet.velocity.x * dt;
      bullet.position.y += bullet.velocity.y * dt;

      // Check wall collision
      const bulletRect: Rect = {
        x: bullet.position.x - 3,
        y: bullet.position.y - 3,
        width: 6,
        height: 6,
      };

      let hitWall = false;
      for (const wall of this.walls) {
        if (aabbOverlap(bulletRect, wall)) {
          hitWall = true;
          this.particleSystem.spawn('bulletImpact', bullet.position.x, bullet.position.y, 5, 50);
          break;
        }
      }

      if (hitWall) {
        this.bulletPool.release(bullet);
        this.bullets.splice(i, 1);
      }

      // Check bounds
      if (bullet.position.x < 0 || bullet.position.x > this.config.canvasWidth ||
          bullet.position.y < 0 || bullet.position.y > this.config.canvasHeight) {
        this.bulletPool.release(bullet);
        this.bullets.splice(i, 1);
      }
    }
  }

  private updateBots(dt: number): void {
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      const botState = this.botStates[i];
      if (!botState) continue;

      const distToPlayer = Math.sqrt(
        (bot.position.x - this.player.position.x) ** 2 +
        (bot.position.y - this.player.position.y) ** 2
      );

      // AI state machine
      if (distToPlayer < 150) {
        botState.state = 'attack';
        botState.targetEntity = this.player;
      } else if (distToPlayer < 300) {
        botState.state = 'chase';
        botState.targetEntity = this.player;
      } else {
        botState.state = 'patrol';
        botState.targetEntity = null;
      }

      if (botState.state === 'patrol') {
        // Move toward patrol target
        if (!botState.patrolTarget || Math.random() < 0.01) {
          botState.patrolTarget = {
            x: 50 + Math.random() * (this.config.canvasWidth - 100),
            y: 50 + Math.random() * (this.config.canvasHeight - 100),
          };
        }

        if (botState.patrolTarget) {
          const dx = botState.patrolTarget.x - bot.position.x;
          const dy = botState.patrolTarget.y - bot.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 5) {
            bot.position.x += (dx / dist) * botState.speed * dt;
            bot.position.y += (dy / dist) * botState.speed * dt;
          }
        }
      } else if (botState.state === 'chase') {
        if (botState.targetEntity) {
          const dx = botState.targetEntity.position.x - bot.position.x;
          const dy = botState.targetEntity.position.y - bot.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > 100) {
            bot.position.x += (dx / dist) * botState.speed * dt;
            bot.position.y += (dy / dist) * botState.speed * dt;
          }

          // Aim and shoot at player
          bot.rotation = Math.atan2(dy, dx);
          const now = performance.now() / 1000;
          if (dist < 400 && now - botState.lastFireTime >= botState.fireRate) {
            botState.lastFireTime = now;
            this.spawnBullet(
              { x: bot.position.x, y: bot.position.y },
              bot.rotation + (Math.random() - 0.5) * 0.2, // Slight inaccuracy
              'enemy',
              botState.damage
            );
            // Bot muzzle flash
            this.particleSystem.spawn('muzzleFlash', bot.position.x, bot.position.y, 3, 30);
          }
        }
      } else if (botState.state === 'attack') {
        if (botState.targetEntity) {
          const dx = botState.targetEntity.position.x - bot.position.x;
          const dy = botState.targetEntity.position.y - bot.position.y;

          // Strafe while attacking
          const strafeAngle = bot.rotation + Math.PI / 2;
          const strafeSpeed = botState.speed * 0.5;
          bot.position.x += Math.cos(strafeAngle) * strafeSpeed * dt;
          bot.position.y += Math.sin(strafeAngle) * strafeSpeed * dt;

          // Aim at player
          bot.rotation = Math.atan2(dy, dx);

          // Shoot at player
          const now = performance.now() / 1000;
          if (now - botState.lastFireTime >= botState.fireRate) {
            botState.lastFireTime = now;
            this.spawnBullet(
              { x: bot.position.x, y: bot.position.y },
              bot.rotation + (Math.random() - 0.5) * 0.15, // Slight inaccuracy
              'enemy',
              botState.damage
            );
            // Bot muzzle flash
            this.particleSystem.spawn('muzzleFlash', bot.position.x, bot.position.y, 3, 30);
          }
        }
      }

      // Clamp to bounds
      const halfSize = bot.size.width / 2;
      bot.position.x = Math.max(halfSize, Math.min(this.config.canvasWidth - halfSize, bot.position.x));
      bot.position.y = Math.max(halfSize, Math.min(this.config.canvasHeight - halfSize, bot.position.y));

      // Wall collision
      this.resolveWallCollision(bot);
    }
  }

  private updatePowerUps(dt: number): void {
    // Spawn new power-ups periodically
    if (this.powerUpTimer >= this.config.powerUpSpawnInterval) {
      this.powerUpTimer = 0;
      this.spawnPowerUp();
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.lifetime -= dt;

      if (pu.lifetime <= 0) {
        this.powerUps.splice(i, 1);
        continue;
      }

      // Check player pickup
      const dist = Math.sqrt(
        (pu.position.x - this.player.position.x) ** 2 +
        (pu.position.y - this.player.position.y) ** 2
      );

      if (dist < 20) {
        this.applyPowerUp(pu.type);
        this.particleSystem.spawn('powerUpPickup', pu.position.x, pu.position.y, 10, 80);
        this.powerUps.splice(i, 1);
      }
    }
  }

  private applyPowerUp(type: PowerUpType): void {
    const config = POWERUP_CONFIGS[type];
    switch (type) {
      case 'speed':
        this.playerState.speedBoostTimer = config.duration;
        break;
      case 'shield':
        this.playerState.shieldActive = true;
        this.playerState.shieldTimer = config.duration;
        break;
      case 'multiShot':
        this.playerState.multiShotActive = true;
        this.playerState.multiShotTimer = config.duration;
        break;
      case 'health':
        this.playerState.health = Math.min(this.playerState.health + 30, this.playerState.maxHealth);
        break;
    }
  }

  private updateParticles(dt: number): void {
    this.particleSystem.update(dt);
  }

  /** Spawn ambient dust particles for atmosphere. */
  private spawnAmbientDust(): void {
    if (Math.random() < 0.05) {
      this.particleSystem.spawn('ambientDust',
        Math.random() * this.config.canvasWidth,
        Math.random() * this.config.canvasHeight,
        1, 5
      );
    }
  }

  private checkCollisions(): void {
    // Bullets vs bots (player bullets)
    for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
      const bullet = this.bullets[bi];
      if (bullet.owner !== 'player') continue;

      for (let bi2 = this.bots.length - 1; bi2 >= 0; bi2--) {
        const bot = this.bots[bi2];
        const botState = this.botStates[bi2];
        if (!botState) continue;

        const dist = Math.sqrt(
          (bullet.position.x - bot.position.x) ** 2 +
          (bullet.position.y - bot.position.y) ** 2
        );

        if (dist < bot.size.width / 2 + 3) {
          // Hit!
          this.shotsHit++;
          botState.health -= bullet.damage;
          this.particleSystem.spawn('botHit', bullet.position.x, bullet.position.y, 5, 60);

          if (botState.health <= 0) {
            // Bot destroyed
            this.state.score += 100;
            this.kills++;
            this.particleSystem.spawn('deathExplosion', bot.position.x, bot.position.y, 20, 150);
            this.bulletPool.release(bullet);
            this.bullets.splice(bi, 1);
            this.bots.splice(bi2, 1);
            this.botStates.splice(bi2, 1);
            this.spawnBot(null); // Respawn
          } else {
            this.bulletPool.release(bullet);
            this.bullets.splice(bi, 1);
          }
          break;
        }
      }
    }

    // Bullets vs player (enemy bullets)
    for (let bi = this.bullets.length - 1; bi >= 0; bi--) {
      const bullet = this.bullets[bi];
      if (bullet.owner !== 'enemy') continue;

      const dist = Math.sqrt(
        (bullet.position.x - this.player.position.x) ** 2 +
        (bullet.position.y - this.player.position.y) ** 2
      );

      if (dist < this.player.size.width / 2 + 3) {
        if (this.playerState.shieldActive) {
          // Shield absorbs hit
          this.particleSystem.spawn('shieldBounce', bullet.position.x, bullet.position.y, 6, 60);
        } else {
          this.playerState.health -= bullet.damage;
          this.particleSystem.spawn('playerHit', bullet.position.x, bullet.position.y, 8, 70);

          if (this.playerState.health <= 0) {
            this.gameOver();
            return;
          }
        }
        this.bulletPool.release(bullet);
        this.bullets.splice(bi, 1);
      }
    }
  }

  private gameOver(): void {
    this.state.running = false;
    this.mode = 'gameover';

    // Death explosion at player position
    this.particleSystem.spawn('deathExplosion', this.player.position.x, this.player.position.y, 30, 200);

    // Save high score
    if (this.state.score > this.highScore) {
      this.highScore = this.state.score;
      this.saveHighScore();
    }
  }

  /** Calculate accuracy percentage. */
  private getAccuracy(): number {
    if (this.shotsFired === 0) return 0;
    return (this.shotsHit / this.shotsFired) * 100;
  }

  /** Get active power-up indicators for HUD. */
  private getActivePowerUps(): { label: string; color: string; timer: number }[] {
    const result: { label: string; color: string; timer: number }[] = [];
    if (this.playerState.speedBoostTimer > 0) {
      result.push({ label: 'SPD', color: '#00ffff', timer: this.playerState.speedBoostTimer });
    }
    if (this.playerState.shieldActive) {
      result.push({ label: 'SHD', color: '#00ff00', timer: this.playerState.shieldTimer });
    }
    if (this.playerState.multiShotActive) {
      result.push({ label: 'MST', color: '#ffff00', timer: this.playerState.multiShotTimer });
    }
    return result;
  }

  /** Get all bot positions and colors for minimap. */
  private getBotPositions(): { x: number; y: number; color: string }[] {
    return this.bots.map(b => ({ x: b.position.x, y: b.position.y, color: '#ff4444' }));
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  render(): void {
    if (this.mode === 'menu') {
      this.renderMenu();
      return;
    }

    if (this.mode === 'levelSelector') {
      this.renderLevelSelector();
      return;
    }

    if (this.mode === 'gameover') {
      this.renderGameOver();
      return;
    }

    if (this.mode === 'pause') {
      this.renderPlaying();
      this.renderer.drawPauseOverlay();
      return;
    }

    if (this.mode === 'settings') {
      this.renderSettings();
      return;
    }

    if (this.mode === 'editor') {
      this.renderEditor();
      return;
    }

    // Playing mode
    this.renderPlaying();
  }

  private renderPlaying(): void {
    this.renderer.clear('#0a0a0a');

    // Grid
    this.renderer.drawGrid(this.config.tileSize, '#1a1a2e');

    // Walls
    this.renderer.drawWalls(this.walls);

    // Spawn points
    this.renderer.drawSpawnPoints(this.spawnPoints);

    // Power-ups
    for (const pu of this.powerUps) {
      const puConfig = POWERUP_CONFIGS[pu.type];
      this.renderer.drawPowerUp(
        pu.position.x, pu.position.y,
        puConfig.color, puConfig.label,
        pu.lifetime, pu.maxLifetime
      );
    }

    // Bots
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      const botState = this.botStates[i];
      if (!botState) continue;

      this.renderer.drawRotatedRect(
        bot.position.x, bot.position.y,
        bot.size.width, bot.size.height,
        bot.rotation,
        '#ff4444'
      );

      // Health bar
      this.renderer.drawHealthBar(
        bot.position.x - 15, bot.position.y - 18,
        30, botState.health, botState.maxHealth,
        '#ff4444', '#333333'
      );
    }

    // Bullets
    for (const bullet of this.bullets) {
      this.renderer.drawBullet(
        bullet.position.x, bullet.position.y,
        bullet.owner === 'player' ? '#ffff00' : '#ff4444'
      );
    }

    // Player
    this.renderer.drawRotatedRect(
      this.player.position.x, this.player.position.y,
      this.player.size.width, this.player.size.height,
      this.player.rotation,
      this.playerState.shieldActive ? '#00ffaa' : '#00aaff'
    );

    // Shield visual
    if (this.playerState.shieldActive) {
      this.renderer.drawCircleOutline(
        this.player.position.x, this.player.position.y,
        18, '#00ff0060', 2
      );
    }

    // Particles (individual with alpha for smooth fade)
    const activeParticles = this.particleSystem.getActive();
    if (activeParticles.length > 0) {
      const renderData: { x: number; y: number; size: number; color: string; alpha: number }[] = [];
      for (const p of activeParticles) {
        const alpha = 1 - (p.lifetime / p.maxLifetime);
        renderData.push({
          x: p.x,
          y: p.y,
          size: p.size * alpha,
          color: p.color,
          alpha,
        });
      }
      this.renderer.drawParticlesIndividual(renderData);
    }

    // Enhanced HUD
    const activePowerUps = this.getActivePowerUps();
    this.renderer.drawHUD(
      this.state.score,
      this.playerState.health,
      this.playerState.maxHealth,
      this.state.time,
      this.kills,
      activePowerUps
    );

    // Minimap
    const botPositions = this.getBotPositions();
    this.renderer.drawMinimap(
      this.config.canvasWidth - 170,
      this.config.canvasHeight - 130,
      160, 120,
      botPositions,
      this.walls,
      this.player.position
    );
  }

  private renderMenu(): void {
    this.renderer.drawMenu(
      'SENTRY ARENA',
      'A top-down arena shooter',
      ['Press ENTER or SPACE to start', 'Press E to open Editor'],
      this.highScore
    );
  }

  private renderLevelSelector(): void {
    // Refresh list if empty
    if (this.levelList.length === 0) {
      this.levelList = listLevelEntries(this.storage);
      this.levelSelectorIndex = 0;
    }
    this.renderer.drawLevelSelector(this.levelList, this.levelSelectorIndex);
  }

  private renderGameOver(): void {
    this.renderer.drawGameOver(
      this.state.score,
      this.highScore,
      this.state.time,
      this.kills,
      this.getAccuracy()
    );
  }

  private renderSettings(): void {
    this.renderer.drawSettings(
      this.config.botCount,
      this.config.botDifficulty,
      this.config.playerSpeed
    );
  }

  private renderEditor(): void {
    const sidebarWidth = 200;
    const drawWidth = this.config.canvasWidth - sidebarWidth;

    // Clear
    this.renderer.clear('#0a0a0a');

    // Draw grid
    this.renderer.drawEditorGrid(drawWidth, this.config.canvasHeight, this.config.tileSize, '#1a1a2e');

    // Draw walls
    for (const wall of this.walls) {
      this.renderer.drawWallTile(wall.x, wall.y, this.config.tileSize);
    }

    // Draw spawn points
    for (const sp of this.spawnPoints) {
      const gridX = Math.floor(sp.x / this.config.tileSize) * this.config.tileSize;
      const gridY = Math.floor(sp.y / this.config.tileSize) * this.config.tileSize;
      this.renderer.drawSpawnPointPreview(gridX, gridY, this.config.tileSize, sp.type, false);
    }

    // Draw header
    this.renderer.drawEditorHeader(
      drawWidth,
      this.editorMode,
      this.walls.length,
      this.spawnPoints.length
    );

    // Draw sidebar (palette)
    this.renderer.drawSidebar(
      drawWidth,
      sidebarWidth,
      this.config.canvasHeight,
      this.editorMode,
      this.walls.length,
      this.spawnPoints.length
    );

    // Draw coordinate display
    const mouse = this.input.getMousePosition(this.canvas);
    if (mouse.x < sidebarWidth) {
      const gridX = Math.floor(mouse.x / this.config.tileSize) * this.config.tileSize;
      const gridY = Math.floor(mouse.y / this.config.tileSize) * this.config.tileSize;
      this.renderer.drawGridCoordinate(gridX, gridY);
    }
  }

  // ─── High score persistence ──────────────────────────────────────────────

  private saveHighScore(): void {
    // High score is saved automatically by addHighScore
  }

  private loadHighScore(): number {
    try {
      return getBestScore(undefined, createLocalStorageAdapter());
    } catch {
      return 0;
    }
  }

  /** Record the current game score. Returns true if it's a new high score. */
  recordScore(score: number, difficulty: number = this.config.botDifficulty, duration: number = this.state.time): boolean {
    const entry = addHighScore(score, difficulty, duration, 10, createLocalStorageAdapter());
    if (entry) {
      this.highScore = score;
      return true;
    }
    return false;
  }

  /** Get the top N high scores. */
  getHighScoresList(n: number = 10): ReturnType<typeof getTopScores> {
    return getTopScores(n, createLocalStorageAdapter());
  }

  // ─── Getters for testing ─────────────────────────────────────────────────

  getState(): GameState {
    return this.state;
  }

  getConfig(): GameConfig {
    return this.config;
  }

  getPlayerPosition(): Vec2 {
    return this.player.position;
  }

  getPlayerHealth(): number {
    return this.playerState.health;
  }

  getScore(): number {
    return this.state.score;
  }

  getBotCount(): number {
    return this.bots.length;
  }

  getBulletCount(): number {
    return this.bullets.length;
  }

  getParticleCount(): number {
    return this.particleSystem.size();
  }

  getPowerUpCount(): number {
    return this.powerUps.length;
  }

  getWalls(): WallTile[] {
    return this.walls;
  }

  getSpawnPoints(): SpawnPoint[] {
    return this.spawnPoints;
  }

  getMode(): string {
    return this.mode;
  }

  getHighScore(): number {
    return this.highScore;
  }

  getBotState(index: number): BotState | undefined {
    return this.botStates[index];
  }

  getPlayerRotation(): number {
    return this.player.rotation;
  }

  getBulletOwner(index: number): 'player' | 'enemy' | undefined {
    if (index < this.bullets.length) {
      return this.bullets[index].owner;
    }
    return undefined;
  }

  getPlayerShieldActive(): boolean {
    return this.playerState.shieldActive;
  }

  getPlayerMultiShotActive(): boolean {
    return this.playerState.multiShotActive;
  }

  getPlayerSpeedBoostActive(): boolean {
    return this.playerState.speedBoostTimer > 0;
  }

  getLevelSelectorIndex(): number {
    return this.levelSelectorIndex;
  }

  getLevelList(): LevelListEntry[] {
    return this.levelList;
  }

  getSelectedLevelId(): string {
    return this.selectedLevelId;
  }
}
