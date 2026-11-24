/** Pure power-up logic: types, configs, spawning, collision, and effect application. */

import type { Vec2, Rect, WallTile, PowerUpType, PowerUpConfig } from './types.js';

// ─── Power-up configurations ─────────────────────────────────────────────────

export const POWERUP_CONFIGS: Record<PowerUpType, PowerUpConfig> = {
  speed:  { type: 'speed',  color: '#00ffff', label: 'SPD', duration: 8 },
  shield: { type: 'shield', color: '#00ff00', label: 'SHD', duration: 6 },
  multiShot: { type: 'multiShot', color: '#ffff00', label: 'MST', duration: 10 },
  health: { type: 'health', color: '#ff4444', label: 'HP', duration: 0 },
};

/** All registered power-up type keys. */
export const POWERUP_TYPES: PowerUpType[] = ['speed', 'shield', 'multiShot', 'health'];

// ─── Spawn result ────────────────────────────────────────────────────────────

export interface PowerUpSpawnResult {
  position: Vec2;
  type: PowerUpType;
  lifetime: number;
  maxLifetime: number;
}

// ─── Effect application result ───────────────────────────────────────────────

export interface PowerUpEffectResult {
  shieldActive: boolean;
  shieldTimer: number;
  speedBoostTimer: number;
  multiShotActive: boolean;
  multiShotTimer: number;
  health: number;
  particles: { x: number; y: number; color: string; count: number; speed: number }[];
}

// ─── Collision detection ─────────────────────────────────────────────────────

/**
 * Check if a power-up at `puPos` collides with the player at `playerPos`.
 * Uses circle-circle overlap with a pickup radius.
 */
export function checkPowerUpCollision(
  puPos: Vec2,
  playerPos: Vec2,
  pickupRadius: number = 20
): boolean {
  const dx = puPos.x - playerPos.x;
  const dy = puPos.y - playerPos.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < pickupRadius;
}

// ─── Spawning ────────────────────────────────────────────────────────────────

/**
 * Pick a random power-up type.
 */
export function randomPowerUpType(): PowerUpType {
  return POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
}

/**
 * Generate a random spawn position within the canvas bounds,
 * avoiding walls.
 */
export function generatePowerUpPosition(
  canvasWidth: number,
  canvasHeight: number,
  walls: WallTile[],
  size: number = 20,
  maxAttempts: number = 50
): Vec2 {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const position: Vec2 = {
      x: size + Math.random() * (canvasWidth - size * 2),
      y: size + Math.random() * (canvasHeight - size * 2),
    };

    if (isPowerUpSpawnValid(position, size, walls)) {
      return position;
    }
  }
  // Fallback: return a safe position
  return { x: canvasWidth / 2, y: canvasHeight / 2 };
}

/**
 * Check if a position is valid for spawning a power-up (not inside a wall).
 */
export function isPowerUpSpawnValid(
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

/**
 * Spawn a single power-up with a random type and valid position.
 */
export function spawnPowerUp(
  canvasWidth: number,
  canvasHeight: number,
  walls: WallTile[],
  lifetime: number = 30
): PowerUpSpawnResult {
  const type = randomPowerUpType();
  const position = generatePowerUpPosition(canvasWidth, canvasHeight, walls);

  return {
    position,
    type,
    lifetime,
    maxLifetime: lifetime,
  };
}

// ─── Effect application ──────────────────────────────────────────────────────

/**
 * Apply a power-up effect to the player state and return the updated state.
 * Pure function — does not mutate the input.
 */
export function applyPowerUpEffect(
  type: PowerUpType,
  currentHealth: number,
  maxHealth: number,
  currentShieldActive: boolean,
  currentShieldTimer: number,
  currentSpeedBoostTimer: number,
  currentMultiShotActive: boolean,
  currentMultiShotTimer: number
): PowerUpEffectResult {
  const config = POWERUP_CONFIGS[type];

  switch (type) {
    case 'speed':
      return {
        shieldActive: currentShieldActive,
        shieldTimer: currentShieldTimer,
        speedBoostTimer: config.duration,
        multiShotActive: currentMultiShotActive,
        multiShotTimer: currentMultiShotTimer,
        health: currentHealth,
        particles: [{ x: 0, y: 0, color: config.color, count: 8, speed: 80 }],
      };

    case 'shield':
      return {
        shieldActive: true,
        shieldTimer: config.duration,
        speedBoostTimer: currentSpeedBoostTimer,
        multiShotActive: currentMultiShotActive,
        multiShotTimer: currentMultiShotTimer,
        health: currentHealth,
        particles: [{ x: 0, y: 0, color: config.color, count: 10, speed: 60 }],
      };

    case 'multiShot':
      return {
        shieldActive: currentShieldActive,
        shieldTimer: currentShieldTimer,
        speedBoostTimer: currentSpeedBoostTimer,
        multiShotActive: true,
        multiShotTimer: config.duration,
        health: currentHealth,
        particles: [{ x: 0, y: 0, color: config.color, count: 8, speed: 80 }],
      };

    case 'health':
      return {
        shieldActive: currentShieldActive,
        shieldTimer: currentShieldTimer,
        speedBoostTimer: currentSpeedBoostTimer,
        multiShotActive: currentMultiShotActive,
        multiShotTimer: currentMultiShotTimer,
        health: Math.min(currentHealth + 30, maxHealth),
        particles: [{ x: 0, y: 0, color: config.color, count: 12, speed: 70 }],
      };

    default:
      // Unknown type — no effect
      return {
        shieldActive: currentShieldActive,
        shieldTimer: currentShieldTimer,
        speedBoostTimer: currentSpeedBoostTimer,
        multiShotActive: currentMultiShotActive,
        multiShotTimer: currentMultiShotTimer,
        health: currentHealth,
        particles: [],
      };
  }
}

// ─── Lifetime management ─────────────────────────────────────────────────────

/**
 * Update a power-up's remaining lifetime. Returns the new lifetime.
 */
export function updatePowerUpLifetime(
  currentLifetime: number,
  dt: number
): number {
  return Math.max(0, currentLifetime - dt);
}

/**
 * Check if a power-up has expired.
 */
export function isPowerUpExpired(lifetime: number): boolean {
  return lifetime <= 0;
}

// ─── Visual helpers ──────────────────────────────────────────────────────────

/**
 * Calculate the visual pulse scale for a power-up based on time.
 */
export function calculatePowerUpPulse(timeMs: number): number {
  return 1 + Math.sin(timeMs / 200) * 0.15;
}

/**
 * Get the color for a power-up type.
 */
export function getPowerUpColor(type: PowerUpType): string {
  return POWERUP_CONFIGS[type].color;
}

/**
 * Get the label for a power-up type.
 */
export function getPowerUpLabel(type: PowerUpType): string {
  return POWERUP_CONFIGS[type].label;
}

/**
 * Get the duration for a power-up type (0 for instant effects like health).
 */
export function getPowerUpDuration(type: PowerUpType): number {
  return POWERUP_CONFIGS[type].duration;
}
