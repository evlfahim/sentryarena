/** Main game class: orchestrates the game loop, input, rendering, and game state. */

import type {
  GameState,
  Vec2,
  GameEntity,
  Bullet,
  Particle,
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

function createParticle(): Particle {
  return {
    id: '',
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    size: { width: 0, height: 0 },
    rotation: 0,
    visible: true,
    layer: 2,
    lifetime: 0,
    maxLifetime: 0.5,
    color: '#ffffff',
    particleSize: 3,
    decay: 1,
    update: () => {},
    render: () => {},
  };
}

function resetParticle(p: Particle): void {
  p.position = { x: 0, y: 0 };
  p.velocity = { x: 0, y: 0 };
  p.rotation = 0;
  p.visible = false;
  p.lifetime = 0;
  p.maxLifetime = 0.5;
  p.color = '#ffffff';
  p.particleSize = 3;
  p.decay = 1;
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
  private particles: Particle[] = [];
  private powerUps: PowerUp[] = [];
  private walls: WallTile[] = [];
  private spawnPoints: SpawnPoint[] = [];
  private bots: GameEntity[] = [];
  private botStates: BotState[] = [];

  // Pools
  private bulletPool: ObjectPool<Bullet>;
  private particlePool: ObjectPool<Particle>;

  // Game mode
  private mode: 'menu' | 'levelSelector' | 'playing' | 'gameover' | 'editor';
  private powerUpTimer: number;
  private highScore: number;
  private editorMode: 'place' | 'erase' | 'setPlayer' | 'setEnemy' = 'place';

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
    this.particlePool = new ObjectPool<Particle>(createParticle, resetParticle, this.config.particlePoolSize);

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
    this.particles = [];
    this.powerUps = [];
    this.bots = [];
    this.botStates = [];

    // Clear pools
    while (this.bulletPool.size() > 0) {
      this.bulletPool.release(this.bulletPool.getActive()[0]);
    }
    while (this.particlePool.size() > 0) {
      this.particlePool.release(this.particlePool.getActive()[0]);
    }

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

  private spawnParticles(x: number, y: number, count: number, color: string, speed: number = 100): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      const p = this.particlePool.acquire();
      p.id = `particle_${Date.now()}_${Math.random()}`;
      p.position = { x, y };
      p.velocity = { x: Math.cos(angle) * spd, y: Math.sin(angle) * spd };
      p.color = color;
      p.particleSize = 2 + Math.random() * 3;
      p.lifetime = 0;
      p.maxLifetime = 0.3 + Math.random() * 0.4;
      p.visible = true;
      this.particles.push(p);
    }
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

    // Playing mode
    this.updatePlayer(dt);
    this.updateBullets(dt);
    this.updateBots(dt);
    this.updatePowerUps(dt);
    this.updateParticles(dt);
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
          }
        } else {
          this.spawnBullet(
            { x: this.player.position.x, y: this.player.position.y },
            angle,
            'player',
            this.playerState.damage
          );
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
          this.spawnParticles(bullet.position.x, bullet.position.y, 3, '#ffff00', 50);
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
      if (distToPlayer < 300) {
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
        this.spawnParticles(pu.position.x, pu.position.y, 8, POWERUP_CONFIGS[pu.type].color, 80);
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
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.lifetime += dt;

      if (p.lifetime >= p.maxLifetime) {
        this.particlePool.release(p);
        this.particles.splice(i, 1);
        continue;
      }

      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;
      p.velocity.x *= 0.95;
      p.velocity.y *= 0.95;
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
          botState.health -= bullet.damage;
          this.spawnParticles(bullet.position.x, bullet.position.y, 5, '#ff4444', 60);

          if (botState.health <= 0) {
            // Bot destroyed
            this.state.score += 100;
            this.spawnParticles(bot.position.x, bot.position.y, 15, '#ff8800', 120);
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
          this.spawnParticles(bullet.position.x, bullet.position.y, 5, '#00ff00', 60);
        } else {
          this.playerState.health -= bullet.damage;
          this.spawnParticles(bullet.position.x, bullet.position.y, 5, '#ff0000', 60);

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

    // Save high score
    if (this.state.score > this.highScore) {
      this.highScore = this.state.score;
      this.saveHighScore();
    }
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

    if (this.mode === 'editor') {
      this.renderEditor();
      return;
    }

    // Playing mode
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

    // Particles
    for (const p of this.particles) {
      const alpha = 1 - (p.lifetime / p.maxLifetime);
      this.renderer.drawCircle(
        p.position.x, p.position.y,
        p.particleSize * alpha,
        p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0')
      );
    }

    // HUD
    this.renderer.drawHUD(
      this.state.score,
      this.playerState.health,
      this.playerState.maxHealth,
      this.state.time
    );

    // Active power-up indicators
    let indicatorY = 80;
    if (this.playerState.speedBoostTimer > 0) {
      this.renderer.drawTextLeft(`SPD: ${this.playerState.speedBoostTimer.toFixed(1)}s`, 10, indicatorY, '#00ffff', 12);
      indicatorY += 16;
    }
    if (this.playerState.shieldActive) {
      this.renderer.drawTextLeft(`SHD: ${this.playerState.shieldTimer.toFixed(1)}s`, 10, indicatorY, '#00ff00', 12);
      indicatorY += 16;
    }
    if (this.playerState.multiShotActive) {
      this.renderer.drawTextLeft(`MST: ${this.playerState.multiShotTimer.toFixed(1)}s`, 10, indicatorY, '#ffff00', 12);
    }
  }

  private renderMenu(): void {
    this.renderer.drawMenu(
      'SENTRY ARENA',
      'A top-down arena shooter',
      ['Press ENTER or SPACE to start', 'Press E to open Editor']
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
    const scores = this.getHighScoresList(10);
    this.renderer.drawHighScores(scores, this.state.score);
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
    return this.particles.length;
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
