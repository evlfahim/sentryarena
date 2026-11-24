/** Pure game logic functions for bullets, enemies, and damage. */

import type { Vec2, Rect, WallTile } from './types.js';

// ─── Bullet Physics ──────────────────────────────────────────────────────────

export interface BulletConfig {
  bulletSpeed: number;
  bulletDamage: number;
  bulletMaxLifetime: number;
  tileSize: number;
}

export interface BulletResult {
  position: Vec2;
  velocity: Vec2;
  lifetime: number;
  maxLifetime: number;
  damage: number;
  owner: 'player' | 'enemy';
  hitWall: boolean;
  outOfBounds: boolean;
  canvasWidth: number;
  canvasHeight: number;
}

/**
 * Calculate bullet velocity from angle and speed.
 */
export function calculateBulletVelocity(angle: number, speed: number): Vec2 {
  return {
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed,
  };
}

/**
 * Update bullet position and state for a given delta time.
 * Returns updated bullet info including collision results.
 */
export function updateBullet(
  position: Vec2,
  velocity: Vec2,
  lifetime: number,
  maxLifetime: number,
  dt: number,
  walls: WallTile[],
  canvasWidth: number,
  canvasHeight: number
): BulletResult {
  const newLifetime = lifetime + dt;
  const newPosition: Vec2 = {
    x: position.x + velocity.x * dt,
    y: position.y + velocity.y * dt,
  };

  // Check wall collision
  const bulletRect: Rect = {
    x: newPosition.x - 3,
    y: newPosition.y - 3,
    width: 6,
    height: 6,
  };

  let hitWall = false;
  for (const wall of walls) {
    if (bulletRect.x < wall.x + wall.width &&
        bulletRect.x + bulletRect.width > wall.x &&
        bulletRect.y < wall.y + wall.height &&
        bulletRect.y + bulletRect.height > wall.y) {
      hitWall = true;
      break;
    }
  }

  // Check bounds
  const outOfBounds = newPosition.x < 0 || newPosition.x > canvasWidth ||
                      newPosition.y < 0 || newPosition.y > canvasHeight;

  return {
    position: newPosition,
    velocity,
    lifetime: newLifetime,
    maxLifetime,
    damage: 0,
    owner: 'player' as const,
    hitWall,
    outOfBounds,
    canvasWidth,
    canvasHeight,
  };
}

/**
 * Check if a bullet hits a bot (circle-circle overlap).
 */
export function bulletHitsBot(
  bulletPos: Vec2,
  botPos: Vec2,
  botSize: number
): boolean {
  const dx = bulletPos.x - botPos.x;
  const dy = bulletPos.y - botPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < botSize / 2 + 3;
}

/**
 * Check if a bullet hits the player (circle-circle overlap).
 */
export function bulletHitsPlayer(
  bulletPos: Vec2,
  playerPos: Vec2,
  playerSize: number
): boolean {
  const dx = bulletPos.x - playerPos.x;
  const dy = bulletPos.y - playerPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < playerSize / 2 + 3;
}

// ─── Enemy Spawning ──────────────────────────────────────────────────────────

export interface SpawnResult {
  position: Vec2;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  state: 'patrol' | 'chase' | 'attack';
}

/**
 * Spawn a bot at a valid position away from player.
 */
export function spawnBot(
  canvasWidth: number,
  canvasHeight: number,
  botHealth: number,
  botSpeed: number,
  botDamage: number,
  botFireRate: number,
  botDifficulty: number
): SpawnResult {
  // Place at random position away from edges
  const position: Vec2 = {
    x: 100 + Math.random() * (canvasWidth - 200),
    y: 100 + Math.random() * (canvasHeight - 200),
  };

  return {
    position,
    health: botHealth,
    maxHealth: botHealth,
    speed: botSpeed * (0.8 + botDifficulty * 0.4),
    damage: botDamage,
    fireRate: botFireRate * (1.2 - botDifficulty * 0.4),
    state: 'patrol',
  };
}

/**
 * Check if a position is valid for spawning (not inside a wall).
 */
export function isValidSpawnPosition(
  position: Vec2,
  size: number,
  walls: WallTile[]
): boolean {
  const spawnRect: Rect = {
    x: position.x - size / 2,
    y: position.y - size / 2,
    width: size,
    height: size,
  };

  for (const wall of walls) {
    if (spawnRect.x < wall.x + wall.width &&
        spawnRect.x + spawnRect.width > wall.x &&
        spawnRect.y < wall.y + wall.height &&
        spawnRect.y + spawnRect.height > wall.y) {
      return false;
    }
  }
  return true;
}

// ─── Damage System ───────────────────────────────────────────────────────────

export interface DamageResult {
  botHealth: number;
  playerHealth: number;
  botDead: boolean;
  playerDead: boolean;
  score: number;
  shieldAbsorbed: boolean;
}

/**
 * Apply damage to a bot from a bullet.
 */
export function applyDamageToBot(
  botHealth: number,
  bulletDamage: number,
  score: number
): DamageResult {
  const newHealth = botHealth - bulletDamage;
  const botDead = newHealth <= 0;

  return {
    botHealth: Math.max(0, newHealth),
    playerHealth: 0, // Not applicable
    botDead,
    playerDead: false,
    score: botDead ? score + 100 : score,
    shieldAbsorbed: false,
  };
}

/**
 * Apply damage to the player from an enemy bullet.
 */
export function applyDamageToPlayer(
  playerHealth: number,
  bulletDamage: number,
  shieldActive: boolean,
  _maxHealth: number
): DamageResult {
  if (shieldActive) {
    return {
      botHealth: 0, // Not applicable
      playerHealth,
      botDead: false,
      playerDead: false,
      score: 0,
      shieldAbsorbed: true,
    };
  }

  const newHealth = playerHealth - bulletDamage;
  const playerDead = newHealth <= 0;

  return {
    botHealth: 0, // Not applicable
    playerHealth: Math.max(0, newHealth),
    botDead: false,
    playerDead,
    score: 0,
    shieldAbsorbed: false,
  };
}

/**
 * Check if a bot should enter chase mode based on distance to player.
 */
export function shouldChase(
  botPos: Vec2,
  playerPos: Vec2,
  chaseRange: number = 300
): boolean {
  const dx = botPos.x - playerPos.x;
  const dy = botPos.y - playerPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < chaseRange;
}

/**
 * Check if a bot should attack based on distance to player.
 */
export function shouldAttack(
  botPos: Vec2,
  playerPos: Vec2,
  attackRange: number = 400
): boolean {
  const dx = botPos.x - playerPos.x;
  const dy = botPos.y - playerPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < attackRange;
}

/**
 * Calculate angle from bot to player.
 */
export function calculateBotAimAngle(
  botPos: Vec2,
  playerPos: Vec2
): number {
  return Math.atan2(
    playerPos.y - botPos.y,
    playerPos.x - botPos.x
  );
}

/**
 * Calculate movement direction from bot to target.
 */
export function calculateBotMovement(
  botPos: Vec2,
  targetPos: Vec2,
  speed: number,
  dt: number
): Vec2 {
  const dx = targetPos.x - botPos.x;
  const dy = targetPos.y - botPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > 5) {
    return {
      x: (dx / dist) * speed * dt,
      y: (dy / dist) * speed * dt,
    };
  }
  return { x: 0, y: 0 };
}

/**
 * Clamp position to canvas bounds.
 */
export function clampToCanvas(
  position: Vec2,
  size: number,
  canvasWidth: number,
  canvasHeight: number
): Vec2 {
  const halfSize = size / 2;
  return {
    x: Math.max(halfSize, Math.min(canvasWidth - halfSize, position.x)),
    y: Math.max(halfSize, Math.min(canvasHeight - halfSize, position.y)),
  };
}

/**
 * Check if player health is zero (game over condition).
 */
export function isGameOver(playerHealth: number): boolean {
  return playerHealth <= 0;
}

/**
 * Calculate high score update.
 */
export function updateHighScore(currentScore: number, highScore: number): number {
  return currentScore > highScore ? currentScore : highScore;
}
