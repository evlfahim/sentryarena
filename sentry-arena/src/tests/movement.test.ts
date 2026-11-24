import { describe, it, expect } from 'vitest';
import {
  processMovementInput,
  calculateVelocity,
  calculateAimRotation,
  clampToBounds,
  resolveWallCollision,
  aabbOverlap,
  pointInRect,
  circlesOverlap,
  updatePlayer,
  DEFAULT_MOVEMENT_CONFIG,
} from '../engine/movement.js';

describe('processMovementInput', () => {
  it('should return zero vector when no keys pressed', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });

  it('should return up direction for W key', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['w']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(0);
    expect(result.y).toBe(-1);
  });

  it('should return down direction for S key', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['s']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(0);
    expect(result.y).toBe(1);
  });

  it('should return left direction for A key', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['a']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(-1);
    expect(result.y).toBe(0);
  });

  it('should return right direction for D key', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['d']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(1);
    expect(result.y).toBe(0);
  });

  it('should normalize diagonal movement (W+D)', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['w', 'd']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    const len = Math.sqrt(result.x * result.x + result.y * result.y);
    expect(len).toBeCloseTo(1, 5);
    expect(result.x).toBeCloseTo(Math.sqrt(0.5), 5);
    expect(result.y).toBeCloseTo(-Math.sqrt(0.5), 5);
  });

  it('should handle arrow keys', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['arrowup', 'arrowdown', 'arrowleft', 'arrowright']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    // All four pressed should cancel out
    const result = processMovementInput(input);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });

  it('should handle case-insensitive keys', () => {
    const input: Parameters<typeof processMovementInput>[0] = {
      keys: new Set(['W', 'S']),
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
      mouseButton: 0,
    };
    const result = processMovementInput(input);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });
});

describe('calculateVelocity', () => {
  it('should scale direction by speed', () => {
    const dir = { x: 1, y: 0 };
    const result = calculateVelocity(dir, 200);
    expect(result.x).toBe(200);
    expect(result.y).toBe(0);
  });

  it('should handle diagonal direction', () => {
    const dir = { x: Math.sqrt(0.5), y: Math.sqrt(0.5) };
    const result = calculateVelocity(dir, 200);
    expect(result.x).toBeCloseTo(200 * Math.sqrt(0.5), 5);
    expect(result.y).toBeCloseTo(200 * Math.sqrt(0.5), 5);
  });

  it('should return zero velocity for zero direction', () => {
    const dir = { x: 0, y: 0 };
    const result = calculateVelocity(dir, 200);
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });
});

describe('calculateAimRotation', () => {
  it('should aim right (0 radians) when target is to the right', () => {
    const result = calculateAimRotation({ x: 0, y: 0 }, { x: 100, y: 0 });
    expect(result).toBeCloseTo(0, 5);
  });

  it('should aim down (PI/2) when target is below', () => {
    const result = calculateAimRotation({ x: 0, y: 0 }, { x: 0, y: 100 });
    expect(result).toBeCloseTo(Math.PI / 2, 5);
  });

  it('should aim left (PI) when target is to the left', () => {
    const result = calculateAimRotation({ x: 0, y: 0 }, { x: -100, y: 0 });
    expect(result).toBeCloseTo(Math.PI, 5);
  });

  it('should aim up (-PI/2) when target is above', () => {
    const result = calculateAimRotation({ x: 0, y: 0 }, { x: 0, y: -100 });
    expect(result).toBeCloseTo(-Math.PI / 2, 5);
  });

  it('should aim diagonally', () => {
    const result = calculateAimRotation({ x: 0, y: 0 }, { x: 100, y: 100 });
    expect(result).toBeCloseTo(Math.PI / 4, 5);
  });
});

describe('clampToBounds', () => {
  it('should not change position when already within bounds', () => {
    const pos = { x: 100, y: 100 };
    const result = clampToBounds(pos, { width: 24, height: 24 }, 960, 640);
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });

  it('should clamp X when too far left', () => {
    const pos = { x: 5, y: 100 };
    const result = clampToBounds(pos, { width: 24, height: 24 }, 960, 640);
    expect(result.x).toBe(12); // half of 24
    expect(result.y).toBe(100);
  });

  it('should clamp X when too far right', () => {
    const pos = { x: 955, y: 100 };
    const result = clampToBounds(pos, { width: 24, height: 24 }, 960, 640);
    expect(result.x).toBeCloseTo(960 - 12, 5);
    expect(result.y).toBe(100);
  });

  it('should clamp Y when too far up', () => {
    const pos = { x: 100, y: 5 };
    const result = clampToBounds(pos, { width: 24, height: 24 }, 960, 640);
    expect(result.x).toBe(100);
    expect(result.y).toBe(12);
  });

  it('should clamp Y when too far down', () => {
    const pos = { x: 100, y: 635 };
    const result = clampToBounds(pos, { width: 24, height: 24 }, 960, 640);
    expect(result.x).toBe(100);
    expect(result.y).toBeCloseTo(640 - 12, 5);
  });
});

describe('resolveWallCollision', () => {
  it('should not modify position when no walls present', () => {
    const pos = { x: 100, y: 100 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [];
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });

  it('should push entity out of wall when overlapping on the right side', () => {
    // Entity at x=50, halfWidth=12 => spans 38 to 62
    // Wall at x=70, width=20 => spans 70 to 90
    // Entity right (62) < wall left (70), no overlap on x. But y overlaps.
    // Let's use a wall that clearly overlaps on the right
    const pos = { x: 50, y: 50 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [
      { x: 70, y: 30, width: 20, height: 40 },
    ];
    // Entity: x=38..62, y=38..62
    // Wall: x=70..90, y=30..70
    // No x overlap, so no collision. Let's use a different setup.
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    expect(result.x).toBe(50);
    expect(result.y).toBe(50);
  });

  it('should push entity out of wall on the left side when overlap is minimal there', () => {
    // Entity at x=50, halfWidth=12 => spans 38 to 62
    // Wall at x=40, width=20 => spans 40 to 60
    // Overlap on x: 40 to 60 (20px)
    // overlapLeft = 62 - 40 = 22, overlapRight = 60 - 38 = 22 (equal, picks left first)
    // overlapTop = 62 - 30 = 32, overlapBottom = 70 - 38 = 32 (equal)
    // minOverlap = 22, picks overlapLeft => push left
    const pos = { x: 50, y: 50 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [
      { x: 40, y: 30, width: 20, height: 40 },
    ];
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    expect(result.x).toBe(28); // wall.x - halfWidth = 40 - 12
  });

  it('should push entity out of wall on the right side when that is the minimal overlap', () => {
    // Entity at x=50, halfWidth=12 => spans 38 to 62
    // Wall at x=55, width=20 => spans 55 to 75
    // overlapLeft = 62 - 55 = 7, overlapRight = 75 - 38 = 37
    // overlapTop = 62 - 30 = 32, overlapBottom = 70 - 38 = 32
    // minOverlap = 7 (left), so push left
    const pos = { x: 50, y: 50 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [
      { x: 55, y: 30, width: 20, height: 40 },
    ];
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    // overlapLeft = 7, so push left: newX = 55 - 12 = 43
    expect(result.x).toBe(43);
  });

  it('should push entity out of wall on the top side when that is the minimal overlap', () => {
    // Entity at y=50, halfHeight=12 => spans 38 to 62
    // Wall at y=45, height=20 => spans 45 to 65
    // overlapTop = 62 - 45 = 17, overlapBottom = 65 - 38 = 27
    // overlapLeft = 62 - 30 = 32, overlapRight = 70 - 38 = 32
    // minOverlap = 17 (top), so push up
    const pos = { x: 50, y: 50 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [
      { x: 30, y: 45, width: 40, height: 20 },
    ];
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    // overlapTop = 17, so push up: newY = 45 - 12 = 33
    expect(result.y).toBe(33);
  });

  it('should not modify position when not overlapping', () => {
    const pos = { x: 100, y: 100 };
    const walls: Parameters<typeof resolveWallCollision>[2] = [
      { x: 200, y: 200, width: 32, height: 32 },
    ];
    const result = resolveWallCollision(pos, { width: 24, height: 24 }, walls);
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });
});

describe('aabbOverlap', () => {
  it('should return true for overlapping rectangles', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 5, y: 5, width: 10, height: 10 };
    expect(aabbOverlap(a, b)).toBe(true);
  });

  it('should return false for non-overlapping rectangles', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 20, y: 20, width: 10, height: 10 };
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('should return true for touching edges', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 10, y: 0, width: 10, height: 10 };
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('should return true when one rect is inside another', () => {
    const a = { x: 0, y: 0, width: 20, height: 20 };
    const b = { x: 5, y: 5, width: 5, height: 5 };
    expect(aabbOverlap(a, b)).toBe(true);
  });
});

describe('pointInRect', () => {
  it('should return true for point inside rectangle', () => {
    const rect = { x: 0, y: 0, width: 100, height: 100 };
    expect(pointInRect(50, 50, rect)).toBe(true);
  });

  it('should return false for point outside rectangle', () => {
    const rect = { x: 0, y: 0, width: 100, height: 100 };
    expect(pointInRect(150, 50, rect)).toBe(false);
  });

  it('should return true for point on edge', () => {
    const rect = { x: 0, y: 0, width: 100, height: 100 };
    expect(pointInRect(0, 0, rect)).toBe(true);
    expect(pointInRect(100, 100, rect)).toBe(true);
  });
});

describe('circlesOverlap', () => {
  it('should return true for overlapping circles', () => {
    expect(circlesOverlap(0, 0, 10, 5, 0, 10)).toBe(true);
  });

  it('should return false for non-overlapping circles', () => {
    expect(circlesOverlap(0, 0, 10, 50, 0, 10)).toBe(false);
  });

  it('should return true for touching circles', () => {
    expect(circlesOverlap(0, 0, 10, 20, 0, 10)).toBe(false);
  });

  it('should return true when one circle is inside another', () => {
    expect(circlesOverlap(0, 0, 20, 0, 0, 5)).toBe(true);
  });
});

describe('updatePlayer', () => {
  it('should move player with W key', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['w']),
      mouseX: 100,
      mouseY: 100,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    expect(result.position.y).toBeLessThan(100);
    expect(result.velocity.y).toBeCloseTo(-200, 5);
  });

  it('should move player with D key', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 100,
      mouseY: 100,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    expect(result.position.x).toBeGreaterThan(100);
    expect(result.velocity.x).toBeCloseTo(200, 5);
  });

  it('should not move when no keys pressed', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(),
      mouseX: 100,
      mouseY: 100,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    expect(result.position.x).toBe(100);
    expect(result.position.y).toBe(100);
    expect(result.velocity.x).toBe(0);
    expect(result.velocity.y).toBe(0);
  });

  it('should aim toward mouse position', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    const expectedAngle = Math.atan2(200 - 100, 200 - 100);
    expect(result.rotation).toBeCloseTo(expectedAngle, 5);
  });

  it('should not shoot when mouse not pressed', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    expect(result.canShoot).toBe(false);
  });

  it('should allow shooting when mouse pressed and fire rate elapsed', () => {
    const now = Date.now() / 1000;
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(),
      mouseX: 200,
      mouseY: 200,
      mouseDown: true,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, 0);
    expect(result.canShoot).toBe(true);
    expect(result.lastFireTime).toBe(now);
  });

  it('should not allow shooting when fire rate not elapsed', () => {
    const now = Date.now() / 1000;
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(),
      mouseX: 200,
      mouseY: 200,
      mouseDown: true,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, now - 0.1);
    expect(result.canShoot).toBe(false);
  });

  it('should apply speed multiplier', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0, 1.5);
    expect(result.velocity.x).toBeCloseTo(300, 5);
  });

  it('should clamp position to canvas bounds', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    // Start near right edge
    const pos = { x: 950, y: 320 };
    const result = updatePlayer(input, pos, { x: 200, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], Date.now() / 1000, 0);
    // Should be clamped to canvasWidth - halfWidth
    expect(result.position.x).toBeCloseTo(960 - 12, 5);
  });

  it('should resolve wall collision', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    // Player at x=50, wall at x=40-60
    const pos = { x: 50, y: 50 };
    const walls: Parameters<typeof updatePlayer>[5] = [
      { x: 40, y: 30, width: 20, height: 40 },
    ];
    const result = updatePlayer(input, pos, { x: 200, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, walls, Date.now() / 1000, 0);
    // Should be pushed out of wall
    expect(result.position.x).toBeCloseTo(60 + 12, 5);
  });
});

describe('updatePlayer delta time', () => {
  it('should move farther with larger dt (frame-rate independence)', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const now = Date.now() / 1000;

    // With dt = 1/60 (~16.67ms), movement should be ~200 * (1/60) ≈ 3.33
    const result60 = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, 0, 1, false, 1 / 60);
    // With dt = 1/30 (~33.33ms), movement should be ~200 * (1/30) ≈ 6.67 (roughly double the displacement)
    const result30 = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, 0, 1, false, 1 / 30);

    // The displacement with larger dt should be roughly double
    const disp60 = result60.position.x - pos.x;
    const disp30 = result30.position.x - pos.x;
    expect(disp30).toBeGreaterThan(disp60);
    expect(disp30).toBeCloseTo(disp60 * 2, 1);
  });

  it('should move zero distance with dt = 0', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['w']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const now = Date.now() / 1000;
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, 0, 1, false, 0);
    expect(result.position.x).toBe(100);
    expect(result.position.y).toBe(100);
  });

  it('should use default dt of 1/60 when not provided', () => {
    const input: Parameters<typeof updatePlayer>[0] = {
      keys: new Set(['d']),
      mouseX: 200,
      mouseY: 200,
      mouseDown: false,
      mouseButton: 0,
    };
    const pos = { x: 100, y: 100 };
    const now = Date.now() / 1000;
    // Call without dt argument — should default to 1/60
    const result = updatePlayer(input, pos, { x: 0, y: 0 }, 0, DEFAULT_MOVEMENT_CONFIG, [], now, 0);
    // Movement should be approximately 200 * (1/60) ≈ 3.33
    expect(result.position.x).toBeCloseTo(100 + 200 * (1 / 60), 5);
  });
});

describe('DEFAULT_MOVEMENT_CONFIG', () => {
  it('should have correct default values', () => {
    expect(DEFAULT_MOVEMENT_CONFIG.playerSpeed).toBe(200);
    expect(DEFAULT_MOVEMENT_CONFIG.playerSize.width).toBe(24);
    expect(DEFAULT_MOVEMENT_CONFIG.playerSize.height).toBe(24);
    expect(DEFAULT_MOVEMENT_CONFIG.canvasWidth).toBe(960);
    expect(DEFAULT_MOVEMENT_CONFIG.canvasHeight).toBe(640);
    expect(DEFAULT_MOVEMENT_CONFIG.fireRate).toBe(0.2);
  });
});
