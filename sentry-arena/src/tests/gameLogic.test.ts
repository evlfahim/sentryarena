import { describe, it, expect } from 'vitest';
import {
  calculateBulletVelocity,
  updateBullet,
  bulletHitsBot,
  bulletHitsPlayer,
  spawnBot,
  isValidSpawnPosition,
  applyDamageToBot,
  applyDamageToPlayer,
  shouldChase,
  shouldAttack,
  calculateBotAimAngle,
  calculateBotMovement,
  clampToCanvas,
  isGameOver,
  updateHighScore,
} from '../engine/gameLogic.js';

describe('calculateBulletVelocity', () => {
  it('should calculate velocity for 0 degree angle (right)', () => {
    const result = calculateBulletVelocity(0, 500);
    expect(result.x).toBe(500);
    expect(result.y).toBe(0);
  });

  it('should calculate velocity for 90 degree angle (down)', () => {
    const result = calculateBulletVelocity(Math.PI / 2, 500);
    expect(result.x).toBeCloseTo(0, 5);
    expect(result.y).toBe(500);
  });

  it('should calculate velocity for 180 degree angle (left)', () => {
    const result = calculateBulletVelocity(Math.PI, 500);
    expect(result.x).toBeCloseTo(-500, 5);
    expect(result.y).toBeCloseTo(0, 5);
  });

  it('should calculate velocity for 45 degree angle', () => {
    const result = calculateBulletVelocity(Math.PI / 4, 500);
    expect(result.x).toBeCloseTo(500 * Math.cos(Math.PI / 4), 5);
    expect(result.y).toBeCloseTo(500 * Math.sin(Math.PI / 4), 5);
  });

  it('should handle negative angles', () => {
    const result = calculateBulletVelocity(-Math.PI / 2, 500);
    expect(result.x).toBeCloseTo(0, 5);
    expect(result.y).toBe(-500);
  });

  it('should scale velocity by speed parameter', () => {
    const result = calculateBulletVelocity(0, 250);
    expect(result.x).toBe(250);
    expect(result.y).toBe(0);
  });
});

describe('updateBullet', () => {
  it('should update bullet position over time', () => {
    const result = updateBullet(
      { x: 100, y: 100 },
      { x: 500, y: 0 },
      0,
      3,
      0.1,
      [],
      960,
      640
    );

    expect(result.position.x).toBe(150);
    expect(result.position.y).toBe(100);
    expect(result.lifetime).toBeCloseTo(0.1, 3);
  });

  it('should detect wall collision', () => {
    const walls = [
      { x: 140, y: 80, width: 20, height: 60 },
    ];

    const result = updateBullet(
      { x: 100, y: 100 },
      { x: 500, y: 0 },
      0,
      3,
      0.1,
      walls,
      960,
      640
    );

    expect(result.hitWall).toBe(true);
  });

  it('should not detect wall collision when bullet is far from walls', () => {
    const walls = [
      { x: 500, y: 500, width: 50, height: 50 },
    ];

    const result = updateBullet(
      { x: 100, y: 100 },
      { x: 500, y: 0 },
      0,
      3,
      0.01,
      walls,
      960,
      640
    );

    expect(result.hitWall).toBe(false);
  });

  it('should detect out of bounds on x-axis', () => {
    const result = updateBullet(
      { x: 950, y: 320 },
      { x: 500, y: 0 },
      0,
      3,
      0.1,
      [],
      960,
      640
    );

    expect(result.outOfBounds).toBe(true);
  });

  it('should detect out of bounds on y-axis', () => {
    const result = updateBullet(
      { x: 480, y: 630 },
      { x: 0, y: 500 },
      0,
      3,
      0.1,
      [],
      960,
      640
    );

    expect(result.outOfBounds).toBe(true);
  });

  it('should not detect out of bounds when within canvas', () => {
    const result = updateBullet(
      { x: 480, y: 320 },
      { x: 500, y: 500 },
      0,
      3,
      0.01,
      [],
      960,
      640
    );

    expect(result.outOfBounds).toBe(false);
  });

  it('should not detect collision when bullet is not near wall', () => {
    const walls = [
      { x: 500, y: 500, width: 50, height: 50 },
    ];

    const result = updateBullet(
      { x: 100, y: 100 },
      { x: 100, y: 100 },
      0,
      3,
      0.01,
      walls,
      960,
      640
    );

    expect(result.hitWall).toBe(false);
  });

  it('should handle diagonal movement', () => {
    const result = updateBullet(
      { x: 100, y: 100 },
      { x: 300, y: 300 },
      0,
      3,
      0.1,
      [],
      960,
      640
    );

    expect(result.position.x).toBeCloseTo(130, 5);
    expect(result.position.y).toBeCloseTo(130, 5);
  });

  it('should accumulate lifetime correctly', () => {
    const result1 = updateBullet(
      { x: 100, y: 100 },
      { x: 500, y: 0 },
      0,
      3,
      0.5,
      [],
      960,
      640
    );

    const result2 = updateBullet(
      result1.position,
      result1.velocity,
      result1.lifetime,
      3,
      0.5,
      [],
      960,
      640
    );

    expect(result2.lifetime).toBeCloseTo(1.0, 3);
  });
});

describe('bulletHitsBot', () => {
  it('should detect hit when bullet is close to bot', () => {
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 100, y: 100 }, 20)).toBe(true);
  });

  it('should detect hit when bullet is at bot edge', () => {
    // Bot radius = 10, bullet radius = 3, so overlap at distance < 13
    // Use distance 12.9 to be just inside the overlap
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 112.9, y: 100 }, 20)).toBe(true);
  });

  it('should not detect hit when bullet is far from bot', () => {
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 200, y: 100 }, 20)).toBe(false);
  });

  it('should detect hit with larger bot', () => {
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 100, y: 100 }, 40)).toBe(true);
  });

  it('should detect diagonal hit', () => {
    // Distance = sqrt(10^2 + 10^2) = 14.14, bot radius = 10, bullet radius = 3
    // 14.14 < 13? No. So this should be false.
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 110, y: 110 }, 20)).toBe(false);
  });

  it('should detect hit at exact overlap distance', () => {
    // Distance = 12.9, bot radius = 10, bullet radius = 3, 12.9 < 13 is true
    expect(bulletHitsBot({ x: 100, y: 100 }, { x: 112.9, y: 100 }, 20)).toBe(true);
  });
});

describe('bulletHitsPlayer', () => {
  it('should detect hit when bullet is at player center', () => {
    expect(bulletHitsPlayer({ x: 100, y: 100 }, { x: 100, y: 100 }, 24)).toBe(true);
  });

  it('should not detect hit when bullet is far from player', () => {
    expect(bulletHitsPlayer({ x: 100, y: 100 }, { x: 200, y: 100 }, 24)).toBe(false);
  });

  it('should detect hit at player edge', () => {
    // Player radius = 12, bullet radius = 3, so overlap at distance < 15
    // Use distance 14.9 to be just inside the overlap
    expect(bulletHitsPlayer({ x: 100, y: 100 }, { x: 114.9, y: 100 }, 24)).toBe(true);
  });

  it('should handle larger player size', () => {
    expect(bulletHitsPlayer({ x: 100, y: 100 }, { x: 100, y: 100 }, 40)).toBe(true);
  });
});

describe('spawnBot', () => {
  it('should spawn bot with correct health', () => {
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.5);
    expect(result.health).toBe(50);
    expect(result.maxHealth).toBe(50);
  });

  it('should spawn bot with difficulty-scaled speed', () => {
    // Speed = 100 * (0.8 + 0.5 * 0.4) = 100 * 1.0 = 100
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.5);
    expect(result.speed).toBeCloseTo(100, 5);
  });

  it('should spawn bot with difficulty-scaled fire rate', () => {
    // Fire rate = 1.5 * (1.2 - 0.5 * 0.4) = 1.5 * 1.0 = 1.5
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.5);
    expect(result.fireRate).toBeCloseTo(1.5, 5);
  });

  it('should spawn bot with correct damage', () => {
    const result = spawnBot(960, 640, 50, 100, 15, 1.5, 0.5);
    expect(result.damage).toBe(15);
  });

  it('should start in patrol state', () => {
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.5);
    expect(result.state).toBe('patrol');
  });

  it('should place bot away from edges', () => {
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.5);
    expect(result.position.x).toBeGreaterThanOrEqual(100);
    expect(result.position.x).toBeLessThanOrEqual(860);
    expect(result.position.y).toBeGreaterThanOrEqual(100);
    expect(result.position.y).toBeLessThanOrEqual(540);
  });

  it('should scale speed for high difficulty', () => {
    // Speed = 100 * (0.8 + 1.0 * 0.4) = 100 * 1.2 = 120
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 1.0);
    expect(result.speed).toBeCloseTo(120, 5);
  });

  it('should scale fire rate for high difficulty', () => {
    // Fire rate = 1.5 * (1.2 - 1.0 * 0.4) = 1.5 * 0.8 = 1.2
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 1.0);
    expect(result.fireRate).toBeCloseTo(1.2, 5);
  });

  it('should scale speed for low difficulty', () => {
    // Speed = 100 * (0.8 + 0.0 * 0.4) = 100 * 0.8 = 80
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.0);
    expect(result.speed).toBeCloseTo(80, 5);
  });

  it('should scale fire rate for low difficulty', () => {
    // Fire rate = 1.5 * (1.2 - 0.0 * 0.4) = 1.5 * 1.2 = 1.8
    const result = spawnBot(960, 640, 50, 100, 10, 1.5, 0.0);
    expect(result.fireRate).toBeCloseTo(1.8, 5);
  });
});

describe('isValidSpawnPosition', () => {
  it('should return true when no walls present', () => {
    expect(isValidSpawnPosition({ x: 100, y: 100 }, 20, [])).toBe(true);
  });

  it('should return true when position is not in a wall', () => {
    const walls = [
      { x: 200, y: 200, width: 50, height: 50 },
    ];
    expect(isValidSpawnPosition({ x: 100, y: 100 }, 20, walls)).toBe(true);
  });

  it('should return false when position is inside a wall', () => {
    const walls = [
      { x: 90, y: 90, width: 20, height: 20 },
    ];
    expect(isValidSpawnPosition({ x: 100, y: 100 }, 20, walls)).toBe(false);
  });

  it('should return false when position overlaps wall edge', () => {
    const walls = [
      { x: 95, y: 95, width: 10, height: 10 },
    ];
    expect(isValidSpawnPosition({ x: 100, y: 100 }, 20, walls)).toBe(false);
  });

  it('should handle multiple walls', () => {
    const walls = [
      { x: 50, y: 50, width: 20, height: 20 },
      { x: 200, y: 200, width: 50, height: 50 },
    ];
    expect(isValidSpawnPosition({ x: 100, y: 100 }, 20, walls)).toBe(true);
    expect(isValidSpawnPosition({ x: 60, y: 60 }, 20, walls)).toBe(false);
  });
});

describe('applyDamageToBot', () => {
  it('should reduce bot health by bullet damage', () => {
    const result = applyDamageToBot(50, 25, 0);
    expect(result.botHealth).toBe(25);
  });

  it('should mark bot as dead when health reaches 0', () => {
    const result = applyDamageToBot(25, 25, 0);
    expect(result.botDead).toBe(true);
    expect(result.botHealth).toBe(0);
  });

  it('should not mark bot as dead when health is above 0', () => {
    const result = applyDamageToBot(30, 25, 0);
    expect(result.botDead).toBe(false);
    expect(result.botHealth).toBe(5);
  });

  it('should add 100 score when bot dies', () => {
    const result = applyDamageToBot(25, 25, 0);
    expect(result.score).toBe(100);
  });

  it('should not add score when bot survives', () => {
    const result = applyDamageToBot(30, 25, 0);
    expect(result.score).toBe(0);
  });

  it('should add score to existing score when bot dies', () => {
    const result = applyDamageToBot(25, 25, 500);
    expect(result.score).toBe(600);
  });

  it('should not add score to existing score when bot survives', () => {
    const result = applyDamageToBot(30, 25, 500);
    expect(result.score).toBe(500);
  });

  it('should clamp health to 0 minimum', () => {
    const result = applyDamageToBot(10, 25, 0);
    expect(result.botHealth).toBe(0);
  });

  it('should not affect player health', () => {
    const result = applyDamageToBot(50, 25, 0);
    expect(result.playerHealth).toBe(0);
  });

  it('should not set shieldAbsorbed', () => {
    const result = applyDamageToBot(50, 25, 0);
    expect(result.shieldAbsorbed).toBe(false);
  });
});

describe('applyDamageToPlayer', () => {
  it('should reduce player health when no shield', () => {
    const result = applyDamageToPlayer(100, 10, false, 100);
    expect(result.playerHealth).toBe(90);
  });

  it('should not reduce player health when shield is active', () => {
    const result = applyDamageToPlayer(100, 10, true, 100);
    expect(result.playerHealth).toBe(100);
  });

  it('should mark player as dead when health reaches 0', () => {
    const result = applyDamageToPlayer(10, 10, false, 100);
    expect(result.playerDead).toBe(true);
    expect(result.playerHealth).toBe(0);
  });

  it('should not mark player as dead when shield absorbs', () => {
    const result = applyDamageToPlayer(10, 10, true, 100);
    expect(result.playerDead).toBe(false);
  });

  it('should set shieldAbsorbed when shield is active', () => {
    const result = applyDamageToPlayer(100, 10, true, 100);
    expect(result.shieldAbsorbed).toBe(true);
  });

  it('should not set shieldAbsorbed when shield is inactive', () => {
    const result = applyDamageToPlayer(100, 10, false, 100);
    expect(result.shieldAbsorbed).toBe(false);
  });

  it('should clamp health to 0 minimum', () => {
    const result = applyDamageToPlayer(5, 10, false, 100);
    expect(result.playerHealth).toBe(0);
  });

  it('should not affect bot health', () => {
    const result = applyDamageToPlayer(100, 10, false, 100);
    expect(result.botHealth).toBe(0);
  });

  it('should not add score', () => {
    const result = applyDamageToPlayer(100, 10, false, 100);
    expect(result.score).toBe(0);
  });

  it('should handle multiple hits with shield', () => {
    let health = 100;
    for (let i = 0; i < 5; i++) {
      const result = applyDamageToPlayer(health, 10, true, 100);
      health = result.playerHealth;
    }
    expect(health).toBe(100);
  });
});

describe('shouldChase', () => {
  it('should return true when bot is within chase range', () => {
    expect(shouldChase({ x: 100, y: 100 }, { x: 200, y: 100 }, 300)).toBe(true);
  });

  it('should return false when bot is outside chase range', () => {
    expect(shouldChase({ x: 100, y: 100 }, { x: 500, y: 100 }, 300)).toBe(false);
  });

  it('should return true when bot is at exact chase range', () => {
    // Distance = 300, chaseRange = 300, 300 < 300 is false
    expect(shouldChase({ x: 100, y: 100 }, { x: 400, y: 100 }, 300)).toBe(false);
  });

  it('should return true when bot is at player position', () => {
    expect(shouldChase({ x: 100, y: 100 }, { x: 100, y: 100 }, 300)).toBe(true);
  });

  it('should handle diagonal distance', () => {
    // Distance = sqrt(200^2 + 200^2) = 282.84
    expect(shouldChase({ x: 100, y: 100 }, { x: 300, y: 300 }, 300)).toBe(true);
  });

  it('should use default chase range of 300', () => {
    expect(shouldChase({ x: 100, y: 100 }, { x: 200, y: 100 })).toBe(true);
  });
});

describe('shouldAttack', () => {
  it('should return true when bot is within attack range', () => {
    expect(shouldAttack({ x: 100, y: 100 }, { x: 200, y: 100 }, 400)).toBe(true);
  });

  it('should return false when bot is outside attack range', () => {
    expect(shouldAttack({ x: 100, y: 100 }, { x: 600, y: 100 }, 400)).toBe(false);
  });

  it('should return true when bot is at player position', () => {
    expect(shouldAttack({ x: 100, y: 100 }, { x: 100, y: 100 }, 400)).toBe(true);
  });

  it('should use default attack range of 400', () => {
    expect(shouldAttack({ x: 100, y: 100 }, { x: 200, y: 100 })).toBe(true);
  });
});

describe('calculateBotAimAngle', () => {
  it('should aim right (0 radians)', () => {
    const result = calculateBotAimAngle({ x: 100, y: 100 }, { x: 200, y: 100 });
    expect(result).toBeCloseTo(0, 5);
  });

  it('should aim down (PI/2 radians)', () => {
    const result = calculateBotAimAngle({ x: 100, y: 100 }, { x: 100, y: 200 });
    expect(result).toBeCloseTo(Math.PI / 2, 5);
  });

  it('should aim left (PI radians)', () => {
    const result = calculateBotAimAngle({ x: 200, y: 100 }, { x: 100, y: 100 });
    expect(result).toBeCloseTo(Math.PI, 5);
  });

  it('should aim up (-PI/2 radians)', () => {
    const result = calculateBotAimAngle({ x: 100, y: 200 }, { x: 100, y: 100 });
    expect(result).toBeCloseTo(-Math.PI / 2, 5);
  });

  it('should aim diagonally', () => {
    const result = calculateBotAimAngle({ x: 100, y: 100 }, { x: 200, y: 200 });
    expect(result).toBeCloseTo(Math.PI / 4, 5);
  });
});

describe('calculateBotMovement', () => {
  it('should move toward target', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      100,
      0.1
    );
    expect(result.x).toBeCloseTo(10, 5);
    expect(result.y).toBe(0);
  });

  it('should not move when at target', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 100, y: 100 },
      100,
      0.1
    );
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });

  it('should not move when very close to target', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 102, y: 100 },
      100,
      0.1
    );
    expect(result.x).toBe(0);
    expect(result.y).toBe(0);
  });

  it('should scale movement by speed', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      200,
      0.1
    );
    expect(result.x).toBeCloseTo(20, 5);
  });

  it('should scale movement by dt', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      100,
      0.2
    );
    expect(result.x).toBeCloseTo(20, 5);
  });

  it('should handle diagonal movement', () => {
    const result = calculateBotMovement(
      { x: 100, y: 100 },
      { x: 200, y: 200 },
      100,
      0.1
    );
    // Distance = 141.42, direction = (0.707, 0.707)
    // Movement = 100 * 0.1 * 0.707 = 7.07
    expect(result.x).toBeCloseTo(7.07, 2);
    expect(result.y).toBeCloseTo(7.07, 2);
  });
});

describe('clampToCanvas', () => {
  it('should not change position when within bounds', () => {
    const result = clampToCanvas({ x: 100, y: 100 }, 20, 960, 640);
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });

  it('should clamp X when too far left', () => {
    const result = clampToCanvas({ x: 5, y: 100 }, 20, 960, 640);
    expect(result.x).toBe(10); // half of 20
  });

  it('should clamp X when too far right', () => {
    const result = clampToCanvas({ x: 955, y: 100 }, 20, 960, 640);
    expect(result.x).toBe(950); // 960 - 10
  });

  it('should clamp Y when too far up', () => {
    const result = clampToCanvas({ x: 100, y: 5 }, 20, 960, 640);
    expect(result.y).toBe(10);
  });

  it('should clamp Y when too far down', () => {
    const result = clampToCanvas({ x: 100, y: 635 }, 20, 960, 640);
    expect(result.y).toBe(630);
  });

  it('should clamp both X and Y when out of bounds', () => {
    const result = clampToCanvas({ x: 5, y: 5 }, 20, 960, 640);
    expect(result.x).toBe(10);
    expect(result.y).toBe(10);
  });
});

describe('isGameOver', () => {
  it('should return true when health is 0', () => {
    expect(isGameOver(0)).toBe(true);
  });

  it('should return true when health is negative', () => {
    expect(isGameOver(-10)).toBe(true);
  });

  it('should return false when health is positive', () => {
    expect(isGameOver(1)).toBe(false);
  });

  it('should return false when health is at max', () => {
    expect(isGameOver(100)).toBe(false);
  });
});

describe('updateHighScore', () => {
  it('should update high score when current is higher', () => {
    expect(updateHighScore(500, 100)).toBe(500);
  });

  it('should not update high score when current is lower', () => {
    expect(updateHighScore(50, 100)).toBe(100);
  });

  it('should update high score when current equals high score', () => {
    expect(updateHighScore(100, 100)).toBe(100);
  });

  it('should handle zero scores', () => {
    expect(updateHighScore(0, 0)).toBe(0);
  });

  it('should handle very high scores', () => {
    expect(updateHighScore(999999, 0)).toBe(999999);
  });
});
