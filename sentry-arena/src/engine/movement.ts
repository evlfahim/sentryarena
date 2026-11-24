/** Player movement controller: WASD movement, mouse aiming, and wall collision. */

import type { Vec2, Size, Rect, WallTile } from './types.js';

export interface MovementInput {
  keys: Set<string>;
  mouseX: number;
  mouseY: number;
  mouseDown: boolean;
  mouseButton: number;
}

export interface MovementConfig {
  playerSpeed: number;
  playerSize: Size;
  canvasWidth: number;
  canvasHeight: number;
  fireRate: number;
}

export interface MovementResult {
  velocity: Vec2;
  rotation: number;
  canShoot: boolean;
  lastFireTime: number;
  position: Vec2;
}

/** Default movement config values. */
export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  playerSpeed: 200,
  playerSize: { width: 24, height: 24 },
  canvasWidth: 960,
  canvasHeight: 640,
  fireRate: 0.2,
};

/**
 * Process WASD input and return normalized movement direction.
 * Diagonal movement is normalized to unit length.
 */
export function processMovementInput(input: MovementInput): Vec2 {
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

  return { x: dx, y: dy };
}

/**
 * Calculate player velocity from movement direction and speed.
 */
export function calculateVelocity(direction: Vec2, speed: number): Vec2 {
  return {
    x: direction.x * speed,
    y: direction.y * speed,
  };
}

/**
 * Calculate aim rotation toward a target point.
 * Returns angle in radians (0 = right, PI/2 = down, etc.).
 */
export function calculateAimRotation(
  playerPos: Vec2,
  targetPos: Vec2
): number {
  return Math.atan2(targetPos.y - playerPos.y, targetPos.x - playerPos.x);
}

/**
 * Clamp player position to canvas bounds, respecting player size.
 */
export function clampToBounds(
  position: Vec2,
  size: Size,
  canvasWidth: number,
  canvasHeight: number
): Vec2 {
  const halfW = size.width / 2;
  const halfH = size.height / 2;
  return {
    x: Math.max(halfW, Math.min(canvasWidth - halfW, position.x)),
    y: Math.max(halfH, Math.min(canvasHeight - halfH, position.y)),
  };
}

/**
 * Resolve wall collision for an entity.
 * Pushes the entity out of any overlapping walls by the minimum overlap amount.
 * Returns true if the entity was pushed (collision occurred).
 */
export function resolveWallCollision(
  position: Vec2,
  size: Size,
  walls: WallTile[]
): Vec2 {
  const halfW = size.width / 2;
  const halfH = size.height / 2;

  let newX = position.x;
  let newY = position.y;

  for (const wall of walls) {
    const entityRect: Rect = {
      x: newX - halfW,
      y: newY - halfH,
      width: size.width,
      height: size.height,
    };

    if (aabbOverlap(entityRect, wall)) {
      // Calculate overlaps
      const overlapLeft = (newX + halfW) - wall.x;
      const overlapRight = (wall.x + wall.width) - (newX - halfW);
      const overlapTop = (newY + halfH) - wall.y;
      const overlapBottom = (wall.y + wall.height) - (newY - halfH);

      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      if (minOverlap === overlapLeft) {
        newX = wall.x - halfW;
      } else if (minOverlap === overlapRight) {
        newX = wall.x + wall.width + halfW;
      } else if (minOverlap === overlapTop) {
        newY = wall.y - halfH;
      } else {
        newY = wall.y + wall.height + halfH;
      }
    }
  }

  return { x: newX, y: newY };
}

/**
 * Check if two rectangles overlap (AABB collision).
 */
export function aabbOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Check if a point is inside a rectangle.
 */
export function pointInRect(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

/**
 * Check if two circles overlap.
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
 * Full player update: processes input, moves player, resolves collisions,
 * calculates aim, and handles shooting.
 */
export function updatePlayer(
  input: MovementInput,
  position: Vec2,
  _velocity: Vec2,
  _rotation: number,
  config: MovementConfig,
  walls: WallTile[],
  now: number,
  lastFireTime: number,
  speedMultiplier: number = 1,
  _multiShotActive: boolean = false,
  dt: number = 1 / 60
): MovementResult {
  // Process movement input
  const direction = processMovementInput(input);

  // Calculate velocity
  const speed = config.playerSpeed * speedMultiplier;
  const newVelocity = calculateVelocity(direction, speed);

  // Update position using delta time for frame-rate independence
  let newPos: Vec2 = {
    x: position.x + newVelocity.x * dt,
    y: position.y + newVelocity.y * dt,
  };

  // Clamp to canvas bounds
  newPos = clampToBounds(newPos, config.playerSize, config.canvasWidth, config.canvasHeight);

  // Resolve wall collision
  newPos = resolveWallCollision(newPos, config.playerSize, walls);

  // Aim toward mouse
  const targetPos: Vec2 = { x: input.mouseX, y: input.mouseY };
  const newRotation = calculateAimRotation(newPos, targetPos);

  // Check if can shoot
  const canShoot = input.mouseDown && input.mouseButton === 0 &&
    (now - lastFireTime >= config.fireRate);

  return {
    velocity: newVelocity,
    rotation: newRotation,
    canShoot,
    lastFireTime: canShoot ? now : lastFireTime,
    position: newPos,
  };
}
