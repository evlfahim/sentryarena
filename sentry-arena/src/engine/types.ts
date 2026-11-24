/** Shared type definitions for the game engine. */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GameState {
  running: boolean;
  paused: boolean;
  score: number;
  time: number;
  lastFrameTime: number;
}

export interface InputState {
  keys: Set<string>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
  mouseButton: number;
}

export interface Renderable {
  render(ctx: CanvasRenderingContext2D): void;
}

export interface Updateable {
  update(dt: number, state: GameState): void;
}

export interface GameEntity extends Updateable, Renderable {
  id: string;
  position: Vec2;
  velocity: Vec2;
  size: Size;
  rotation: number;
  visible: boolean;
  layer: number;
}

export interface Bullet extends GameEntity {
  damage: number;
  owner: 'player' | 'enemy';
  lifetime: number;
  maxLifetime: number;
}

export interface Particle extends GameEntity {
  lifetime: number;
  maxLifetime: number;
  color: string;
  particleSize: number;
  decay: number;
}

export interface PowerUp extends GameEntity {
  type: PowerUpType;
  lifetime: number;
  maxLifetime: number;
}

export type PowerUpType = 'speed' | 'shield' | 'multiShot' | 'health';

export interface PowerUpConfig {
  type: PowerUpType;
  color: string;
  label: string;
  duration: number;
}

export interface WallTile {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  type: 'player' | 'enemy';
}

export interface BotState {
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  lastFireTime: number;
  state: 'patrol' | 'chase' | 'attack';
  patrolTarget: Vec2 | null;
  targetEntity: GameEntity | null;
}

export interface PlayerState {
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  lastFireTime: number;
  shieldActive: boolean;
  shieldTimer: number;
  speedBoostTimer: number;
  multiShotActive: boolean;
  multiShotTimer: number;
}

export interface GameConfig {
  canvasWidth: number;
  canvasHeight: number;
  tileSize: number;
  botCount: number;
  botDifficulty: number;
  playerSpeed: number;
  bulletSpeed: number;
  bulletDamage: number;
  playerHealth: number;
  botHealth: number;
  botDamage: number;
  botSpeed: number;
  botFireRate: number;
  powerUpSpawnInterval: number;
  particlePoolSize: number;
  bulletPoolSize: number;
}
