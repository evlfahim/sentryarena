/** Bot AI module: patrol, chase, and shoot behaviors for enemy bots. */

import type { Vec2, Size, WallTile } from './types.js';
import {
  shouldChase,
  shouldAttack,
  calculateBotAimAngle,
  calculateBotMovement,
  clampToCanvas,
} from './gameLogic.js';
import { resolveWallCollision } from './movement.js';

// ─── Bot AI Configuration ────────────────────────────────────────────────────

export interface BotAIConfig {
  botSize: Size;
  canvasWidth: number;
  canvasHeight: number;
  chaseRange: number;
  attackRange: number;
  patrolSpeed: number;
  chaseSpeed: number;
  attackSpeed: number;
  bulletSpeed: number;
  bulletDamage: number;
  bulletMaxLifetime: number;
  tileSize: number;
}

export interface BotAIResult {
  position: Vec2;
  velocity: Vec2;
  rotation: number;
  canShoot: boolean;
  lastFireTime: number;
  state: 'patrol' | 'chase' | 'attack';
  patrolTarget: Vec2 | null;
  health: number;
  maxHealth: number;
}

// ─── Default Config ──────────────────────────────────────────────────────────

export const DEFAULT_BOT_AI_CONFIG: BotAIConfig = {
  botSize: { width: 24, height: 24 },
  canvasWidth: 960,
  canvasHeight: 640,
  chaseRange: 400,
  attackRange: 300,
  patrolSpeed: 80,
  chaseSpeed: 120,
  attackSpeed: 60,
  bulletSpeed: 350,
  bulletDamage: 10,
  bulletMaxLifetime: 3,
  tileSize: 32,
};

// ─── Bot State ───────────────────────────────────────────────────────────────

export interface BotState {
  position: Vec2;
  velocity: Vec2;
  rotation: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  lastFireTime: number;
  state: 'patrol' | 'chase' | 'attack';
  patrolTarget: Vec2 | null;
  targetEntity: Vec2 | null;
}

// ─── Bot Spawn ───────────────────────────────────────────────────────────────

export interface BotSpawnResult {
  position: Vec2;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  fireRate: number;
  state: 'patrol' | 'chase' | 'attack';
  patrolTarget: Vec2 | null;
  targetEntity: Vec2 | null;
  rotation: number;
  velocity: Vec2;
  lastFireTime: number;
}

/**
 * Spawn a new bot at a valid position with random patrol target.
 */
export function spawnBotAI(
  canvasWidth: number,
  canvasHeight: number,
  botHealth: number,
  botSpeed: number,
  botDamage: number,
  botFireRate: number,
  botDifficulty: number,
  walls: WallTile[] = [],
  existingBots: Vec2[] = []
): BotSpawnResult {
  // Try to find a valid spawn position
  let position: Vec2;
  let attempts = 0;
  const maxAttempts = 50;

  do {
    position = {
      x: 100 + Math.random() * (canvasWidth - 200),
      y: 100 + Math.random() * (canvasHeight - 200),
    };

    // Check not inside a wall
    const spawnRect = {
      x: position.x - 12,
      y: position.y - 12,
      width: 24,
      height: 24,
    };
    let inWall = false;
    for (const wall of walls) {
      if (
        spawnRect.x < wall.x + wall.width &&
        spawnRect.x + spawnRect.width > wall.x &&
        spawnRect.y < wall.y + wall.height &&
        spawnRect.y + spawnRect.height > wall.y
      ) {
        inWall = true;
        break;
      }
    }
    if (inWall) continue;

    // Check not too close to existing bots
    let tooClose = false;
    for (const existing of existingBots) {
      const dx = position.x - existing.x;
      const dy = position.y - existing.y;
      if (dx * dx + dy * dy < 40 * 40) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    break;
  } while (++attempts < maxAttempts);

  // Generate a random patrol target within the arena
  const patrolTarget: Vec2 = {
    x: 50 + Math.random() * (canvasWidth - 100),
    y: 50 + Math.random() * (canvasHeight - 100),
  };

  return {
    position,
    health: botHealth,
    maxHealth: botHealth,
    speed: botSpeed * (0.8 + botDifficulty * 0.4),
    damage: botDamage,
    fireRate: botFireRate * (1.2 - botDifficulty * 0.4),
    state: 'patrol',
    patrolTarget,
    targetEntity: null,
    rotation: 0,
    velocity: { x: 0, y: 0 },
    lastFireTime: 0,
  };
}

// ─── Patrol Target ───────────────────────────────────────────────────────────

/**
 * Generate a random patrol target that is not inside a wall.
 */
export function calculatePatrolTarget(
  _botPos: Vec2,
  walls: WallTile[],
  canvasWidth: number,
  canvasHeight: number,
  botSize: Size
): Vec2 {
  let target: Vec2;
  let attempts = 0;
  const maxAttempts = 20;

  do {
    target = {
      x: 50 + Math.random() * (canvasWidth - 100),
      y: 50 + Math.random() * (canvasHeight - 100),
    };

    // Check not inside a wall
    const targetRect = {
      x: target.x - botSize.width / 2,
      y: target.y - botSize.height / 2,
      width: botSize.width,
      height: botSize.height,
    };
    let inWall = false;
    for (const wall of walls) {
      if (
        targetRect.x < wall.x + wall.width &&
        targetRect.x + targetRect.width > wall.x &&
        targetRect.y < wall.y + wall.height &&
        targetRect.y + targetRect.height > wall.y
      ) {
        inWall = true;
        break;
      }
    }
    if (!inWall) break;
  } while (++attempts < maxAttempts);

  return target;
}

// ─── Bot AI Update ───────────────────────────────────────────────────────────

/**
 * Full bot AI update: state transitions, movement, aiming, and shooting.
 * Returned velocity is in pixels per second; position advances by velocity * dt.
 * Bots shoot in both chase and attack states once their fire rate has elapsed.
 */
export function updateBotAI(
  bot: BotState,
  playerPos: Vec2,
  walls: WallTile[],
  now: number,
  config: BotAIConfig,
  dt: number = 1 / 60
): BotAIResult {
  const {
    botSize,
    canvasWidth,
    canvasHeight,
    chaseRange,
    attackRange,
    patrolSpeed,
    chaseSpeed,
    attackSpeed,
  } = config;

  let newState = bot.state;
  let newPatrolTarget = bot.patrolTarget;
  let newVelocity = { ...bot.velocity };
  let newRotation = bot.rotation;
  let canShoot = false;
  let newLastFireTime = bot.lastFireTime;

  // ── State Transitions ───────────────────────────────────────────────────

  const inChaseRange = shouldChase(bot.position, playerPos, chaseRange);
  const inAttackRange = shouldAttack(bot.position, playerPos, attackRange);

  if (inAttackRange) {
    newState = 'attack';
  } else if (inChaseRange) {
    newState = 'chase';
  } else if (newState !== 'patrol') {
    newState = 'patrol';
  }

  // ── Patrol Behavior ─────────────────────────────────────────────────────

  if (newState === 'patrol') {
    // If no patrol target or reached target, pick a new one
    if (!newPatrolTarget || circlesOverlap(
      bot.position.x, bot.position.y, 10,
      newPatrolTarget.x, newPatrolTarget.y, 10
    )) {
      newPatrolTarget = calculatePatrolTarget(
        bot.position,
        walls,
        canvasWidth,
        canvasHeight,
        botSize
      );
    }

    // Move toward patrol target
    if (newPatrolTarget) {
      newVelocity = calculateBotMovement(
        bot.position,
        newPatrolTarget,
        patrolSpeed,
        1
      );
    }
  }

  // ── Chase Behavior ──────────────────────────────────────────────────────

  if (newState === 'chase') {
    newVelocity = calculateBotMovement(
      bot.position,
      playerPos,
      chaseSpeed,
      1
    );

    // Shoot while chasing if fire rate elapsed
    if (now - bot.lastFireTime >= bot.fireRate) {
      canShoot = true;
      newLastFireTime = now;
    }
  }

  // ── Attack Behavior ─────────────────────────────────────────────────────

  if (newState === 'attack') {
    // Strafe while attacking
    const strafeAngle = bot.rotation + Math.PI / 2;
    const strafeSpeed = attackSpeed * 0.5;
    newVelocity = {
      x: Math.cos(strafeAngle) * strafeSpeed,
      y: Math.sin(strafeAngle) * strafeSpeed,
    };

    // Aim at player
    newRotation = calculateBotAimAngle(bot.position, playerPos);

    // Shoot if fire rate elapsed
    if (now - bot.lastFireTime >= bot.fireRate) {
      canShoot = true;
      newLastFireTime = now;
    }
  }

  // ── Movement & Collision ────────────────────────────────────────────────

  // Apply velocity to position
  let newPos: Vec2 = {
    x: bot.position.x + newVelocity.x * dt,
    y: bot.position.y + newVelocity.y * dt,
  };

  // Resolve wall collision
  newPos = resolveWallCollision(newPos, botSize, walls);

  // Clamp to canvas bounds
  newPos = clampToCanvas(newPos, botSize.width, canvasWidth, canvasHeight);

  // ── Aim at player when chasing ──────────────────────────────────────────

  if (newState === 'chase') {
    newRotation = calculateBotAimAngle(bot.position, playerPos);
  }

  return {
    position: newPos,
    velocity: newVelocity,
    rotation: newRotation,
    canShoot,
    lastFireTime: newLastFireTime,
    state: newState,
    patrolTarget: newPatrolTarget,
    health: bot.health,
    maxHealth: bot.maxHealth,
  };
}

// ─── Bot Shooting ────────────────────────────────────────────────────────────

export interface BotShootResult {
  position: Vec2;
  velocity: Vec2;
  damage: number;
  lifetime: number;
  maxLifetime: number;
  owner: 'enemy';
}

/**
 * Calculate bullet velocity from bot rotation.
 */
export function calculateBotBulletVelocity(
  rotation: number,
  bulletSpeed: number
): Vec2 {
  return {
    x: Math.cos(rotation) * bulletSpeed,
    y: Math.sin(rotation) * bulletSpeed,
  };
}

/**
 * Generate a bot bullet.
 */
export function createBotBullet(
  botPos: Vec2,
  botRotation: number,
  bulletSpeed: number,
  bulletDamage: number,
  bulletMaxLifetime: number
): BotShootResult {
  const velocity = calculateBotBulletVelocity(botRotation, bulletSpeed);

  return {
    position: { ...botPos },
    velocity,
    damage: bulletDamage,
    lifetime: 0,
    maxLifetime: bulletMaxLifetime,
    owner: 'enemy' as const,
  };
}

// ─── Bot Health ──────────────────────────────────────────────────────────────

/**
 * Apply damage to a bot. Returns updated health and whether the bot is dead.
 */
export function applyDamageToBotAI(
  botHealth: number,
  bulletDamage: number
): { health: number; dead: boolean } {
  const newHealth = botHealth - bulletDamage;
  return {
    health: Math.max(0, newHealth),
    dead: newHealth <= 0,
  };
}

// ─── Bot Movement Helpers ────────────────────────────────────────────────────

/**
 * Check if two circles overlap (for patrol target reachability).
 */
export function circlesOverlap(
  x1: number, y1: number, r1: number,
  x2: number, y2: number, r2: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy < (r1 + r2) * (r1 + r2);
}

/**
 * Check if a bot is stuck (hasn't moved significantly from its patrol target).
 */
export function isBotStuck(
  botPos: Vec2,
  patrolTarget: Vec2,
  stuckThreshold: number = 15
): boolean {
  const dx = botPos.x - patrolTarget.x;
  const dy = botPos.y - patrolTarget.y;
  return dx * dx + dy * dy < stuckThreshold * stuckThreshold;
}

/**
 * Calculate distance between two positions.
 */
export function distanceBetween(
  pos1: Vec2,
  pos2: Vec2
): number {
  const dx = pos2.x - pos1.x;
  const dy = pos2.y - pos1.y;
  return Math.sqrt(dx * dx + dy * dy);
}
