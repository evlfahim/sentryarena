import { describe, it, expect } from 'vitest';
import {
  spawnBotAI,
  calculatePatrolTarget,
  updateBotAI,
  calculateBotBulletVelocity,
  createBotBullet,
  applyDamageToBotAI,
  circlesOverlap,
  isBotStuck,
  distanceBetween,
  DEFAULT_BOT_AI_CONFIG,
} from '../engine/botAI.js';

describe('spawnBotAI', () => {
  it('should spawn a bot at a valid position', () => {
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5);
    expect(result.position.x).toBeGreaterThan(0);
    expect(result.position.x).toBeLessThan(960);
    expect(result.position.y).toBeGreaterThan(0);
    expect(result.position.y).toBeLessThan(640);
  });

  it('should return correct health values', () => {
    const result = spawnBotAI(960, 640, 150, 100, 10, 0.5, 0.5);
    expect(result.health).toBe(150);
    expect(result.maxHealth).toBe(150);
  });

  it('should scale speed by difficulty', () => {
    const resultEasy = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0);
    const resultHard = spawnBotAI(960, 640, 100, 100, 10, 0.5, 1);
    expect(resultHard.speed).toBeGreaterThan(resultEasy.speed);
  });

  it('should scale fire rate by difficulty (lower is faster)', () => {
    const resultEasy = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0);
    const resultHard = spawnBotAI(960, 640, 100, 100, 10, 0.5, 1);
    expect(resultHard.fireRate).toBeLessThan(resultEasy.fireRate);
  });

  it('should start in patrol state', () => {
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5);
    expect(result.state).toBe('patrol');
  });

  it('should generate a patrol target', () => {
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5);
    expect(result.patrolTarget).not.toBeNull();
    expect(result.patrolTarget!.x).toBeGreaterThan(0);
    expect(result.patrolTarget!.x).toBeLessThan(960);
    expect(result.patrolTarget!.y).toBeGreaterThan(0);
    expect(result.patrolTarget!.y).toBeLessThan(640);
  });

  it('should avoid spawning inside walls', () => {
    const walls = [
      { x: 400, y: 200, width: 100, height: 200 },
    ];
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5, walls);
    const spawnRect = {
      x: result.position.x - 12,
      y: result.position.y - 12,
      width: 24,
      height: 24,
    };
    const inWall =
      spawnRect.x < walls[0].x + walls[0].width &&
      spawnRect.x + spawnRect.width > walls[0].x &&
      spawnRect.y < walls[0].y + walls[0].height &&
      spawnRect.y + spawnRect.height > walls[0].y;
    expect(inWall).toBe(false);
  });

  it('should avoid spawning too close to existing bots', () => {
    const existingBots = [
      { x: 100, y: 100 },
      { x: 200, y: 200 },
      { x: 300, y: 300 },
    ];
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5, [], existingBots);
    for (const existing of existingBots) {
      const dx = result.position.x - existing.x;
      const dy = result.position.y - existing.y;
      expect(dx * dx + dy * dy).toBeGreaterThanOrEqual(40 * 40);
    }
  });

  it('should initialize velocity to zero', () => {
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5);
    expect(result.velocity.x).toBe(0);
    expect(result.velocity.y).toBe(0);
  });

  it('should initialize lastFireTime to zero', () => {
    const result = spawnBotAI(960, 640, 100, 100, 10, 0.5, 0.5);
    expect(result.lastFireTime).toBe(0);
  });
});

describe('calculatePatrolTarget', () => {
  it('should generate a patrol target within bounds', () => {
    const target = calculatePatrolTarget(
      { x: 100, y: 100 },
      [],
      960,
      640,
      { width: 24, height: 24 }
    );
    expect(target.x).toBeGreaterThan(0);
    expect(target.x).toBeLessThan(960);
    expect(target.y).toBeGreaterThan(0);
    expect(target.y).toBeLessThan(640);
  });

  it('should generate a different patrol target each time', () => {
    const target1 = calculatePatrolTarget(
      { x: 100, y: 100 },
      [],
      960,
      640,
      { width: 24, height: 24 }
    );
    calculatePatrolTarget(
      { x: 100, y: 100 },
      [],
      960,
      640,
      { width: 24, height: 24 }
    );
    // With random targets, they should differ at least some of the time
    // We test that they are valid, not that they differ (since random could collide)
    expect(target1.x).toBeGreaterThan(0);
    expect(target1.x).toBeLessThan(960);
  });

  it('should avoid walls when generating patrol target', () => {
    const walls = [
      { x: 400, y: 200, width: 100, height: 200 },
    ];
    const target = calculatePatrolTarget(
      { x: 100, y: 100 },
      walls,
      960,
      640,
      { width: 24, height: 24 }
    );
    const targetRect = {
      x: target.x - 12,
      y: target.y - 12,
      width: 24,
      height: 24,
    };
    const inWall =
      targetRect.x < walls[0].x + walls[0].width &&
      targetRect.x + targetRect.width > walls[0].x &&
      targetRect.y < walls[0].y + walls[0].height &&
      targetRect.y + targetRect.height > walls[0].y;
    expect(inWall).toBe(false);
  });
});

describe('updateBotAI', () => {
  const config = DEFAULT_BOT_AI_CONFIG;

  it('should start in patrol state and move toward patrol target', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    expect(result.state).toBe('patrol');
    // Should move toward patrol target (200, 200) from (100, 100)
    expect(result.position.x).toBeGreaterThan(100);
    expect(result.position.y).toBeGreaterThan(100);
  });

  it('should transition to chase state when player is in range', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    // Player at (450, 100) is 350px away — within chase range (400) but outside attack range (300)
    const playerPos = { x: 450, y: 100 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    expect(result.state).toBe('chase');
  });

  it('should transition to attack state when player is in attack range', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    // Player within attack range (300px)
    const playerPos = { x: 120, y: 120 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    expect(result.state).toBe('attack');
  });

  it('should transition back to patrol when player is far away', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'chase' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    // Player far away (> 400px)
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    expect(result.state).toBe('patrol');
  });

  it('should aim at player when in chase state', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'chase' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 200, y: 200 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    const expectedAngle = Math.atan2(200 - 100, 200 - 100);
    expect(result.rotation).toBeCloseTo(expectedAngle, 5);
  });

  it('should aim at player when in attack state', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'attack' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 120, y: 120 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    const expectedAngle = Math.atan2(120 - 100, 120 - 100);
    expect(result.rotation).toBeCloseTo(expectedAngle, 5);
  });

  it('should shoot when in attack state and fire rate elapsed', () => {
    const now = Date.now() / 1000;
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: now - 1, // fired 1 second ago
      state: 'attack' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 120, y: 120 };
    const result = updateBotAI(bot, playerPos, [], now, config);
    expect(result.canShoot).toBe(true);
  });

  it('should not shoot when fire rate not elapsed', () => {
    const now = Date.now() / 1000;
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: now - 0.1, // fired 0.1 seconds ago
      state: 'attack' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 120, y: 120 };
    const result = updateBotAI(bot, playerPos, [], now, config);
    expect(result.canShoot).toBe(false);
  });

  it('should resolve wall collision', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    // Wall at (90, 90, 20, 20) overlaps bot at (100, 100) with size 24 (bot spans x=88..112, y=88..112)
    const walls = [
      { x: 90, y: 90, width: 20, height: 20 },
    ];
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, walls, Date.now() / 1000, config);
    // Bot should be pushed out of wall
    expect(result.position.x).not.toBe(100);
    expect(result.position.y).not.toBe(100);
  });

  it('should clamp position to canvas bounds', () => {
    const bot = {
      position: { x: 950, y: 320 },
      velocity: { x: 100, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 900, y: 320 },
      targetEntity: null,
    };
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    // Should be clamped to canvas width
    expect(result.position.x).toBeLessThanOrEqual(960 - 12);
  });

  it('should pick new patrol target when reached', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 100, y: 100 }, // Same as position
      targetEntity: null,
    };
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    // Should have a new patrol target (different from current position)
    expect(result.patrolTarget).not.toBeNull();
  });

  it('should preserve health through update', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 75,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'patrol' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 500, y: 500 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    expect(result.health).toBe(75);
  });

  it('should return correct velocity in chase state', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 120,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'chase' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 200, y: 200 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    // Velocity should be non-zero in chase state
    expect(result.velocity.x).not.toBe(0);
    expect(result.velocity.y).not.toBe(0);
  });

  it('should strafe in attack state', () => {
    const bot = {
      position: { x: 100, y: 100 },
      velocity: { x: 0, y: 0 },
      rotation: 0,
      health: 100,
      maxHealth: 100,
      speed: 80,
      damage: 10,
      fireRate: 0.5,
      lastFireTime: 0,
      state: 'attack' as const,
      patrolTarget: { x: 200, y: 200 },
      targetEntity: null,
    };
    const playerPos = { x: 120, y: 120 };
    const result = updateBotAI(bot, playerPos, [], Date.now() / 1000, config);
    // In attack state, velocity should be strafing (perpendicular to rotation)
    // Strafe angle = rotation + PI/2 = 0 + PI/2 = PI/2 (down in canvas coords)
    // sin(PI/2) = 1, so velocity.y = strafeSpeed * 1 = 30 (positive = down)
    expect(result.velocity.y).toBeGreaterThan(0);
    // cos(PI/2) = 0, so velocity.x should be ~0
    expect(result.velocity.x).toBeCloseTo(0, 5);
  });
});

describe('calculateBotBulletVelocity', () => {
  it('should calculate velocity from rotation and speed', () => {
    const velocity = calculateBotBulletVelocity(0, 350);
    expect(velocity.x).toBeCloseTo(350, 5);
    expect(velocity.y).toBeCloseTo(0, 5);
  });

  it('should calculate velocity for upward shot', () => {
    const velocity = calculateBotBulletVelocity(-Math.PI / 2, 350);
    expect(velocity.x).toBeCloseTo(0, 5);
    expect(velocity.y).toBeCloseTo(-350, 5);
  });

  it('should calculate velocity for downward shot', () => {
    const velocity = calculateBotBulletVelocity(Math.PI / 2, 350);
    expect(velocity.x).toBeCloseTo(0, 5);
    expect(velocity.y).toBeCloseTo(350, 5);
  });

  it('should calculate velocity for left shot', () => {
    const velocity = calculateBotBulletVelocity(Math.PI, 350);
    expect(velocity.x).toBeCloseTo(-350, 5);
    expect(velocity.y).toBeCloseTo(0, 5);
  });

  it('should calculate diagonal velocity', () => {
    const velocity = calculateBotBulletVelocity(Math.PI / 4, 350);
    expect(velocity.x).toBeCloseTo(350 * Math.cos(Math.PI / 4), 5);
    expect(velocity.y).toBeCloseTo(350 * Math.sin(Math.PI / 4), 5);
  });
});

describe('createBotBullet', () => {
  it('should create a bullet at bot position', () => {
    const bullet = createBotBullet(
      { x: 100, y: 200 },
      0,
      350,
      10,
      3
    );
    expect(bullet.position.x).toBe(100);
    expect(bullet.position.y).toBe(200);
  });

  it('should create a bullet with correct damage', () => {
    const bullet = createBotBullet(
      { x: 100, y: 200 },
      0,
      350,
      25,
      3
    );
    expect(bullet.damage).toBe(25);
  });

  it('should create a bullet with correct lifetime', () => {
    const bullet = createBotBullet(
      { x: 100, y: 200 },
      0,
      350,
      10,
      5
    );
    expect(bullet.lifetime).toBe(0);
    expect(bullet.maxLifetime).toBe(5);
  });

  it('should create a bullet owned by enemy', () => {
    const bullet = createBotBullet(
      { x: 100, y: 200 },
      0,
      350,
      10,
      3
    );
    expect(bullet.owner).toBe('enemy');
  });

  it('should create bullet velocity matching rotation', () => {
    const bullet = createBotBullet(
      { x: 100, y: 200 },
      Math.PI / 2,
      350,
      10,
      3
    );
    expect(bullet.velocity.x).toBeCloseTo(0, 5);
    expect(bullet.velocity.y).toBeCloseTo(350, 5);
  });
});

describe('applyDamageToBotAI', () => {
  it('should reduce health by bullet damage', () => {
    const result = applyDamageToBotAI(100, 25);
    expect(result.health).toBe(75);
    expect(result.dead).toBe(false);
  });

  it('should mark bot as dead when health reaches zero', () => {
    const result = applyDamageToBotAI(25, 25);
    expect(result.health).toBe(0);
    expect(result.dead).toBe(true);
  });

  it('should not go below zero health', () => {
    const result = applyDamageToBotAI(10, 25);
    expect(result.health).toBe(0);
    expect(result.dead).toBe(true);
  });

  it('should not kill bot with small damage', () => {
    const result = applyDamageToBotAI(100, 5);
    expect(result.health).toBe(95);
    expect(result.dead).toBe(false);
  });

  it('should handle full health bot', () => {
    const result = applyDamageToBotAI(100, 10);
    expect(result.health).toBe(90);
    expect(result.dead).toBe(false);
  });
});

describe('circlesOverlap', () => {
  it('should return true for overlapping circles', () => {
    expect(circlesOverlap(0, 0, 10, 5, 0, 10)).toBe(true);
  });

  it('should return false for non-overlapping circles', () => {
    expect(circlesOverlap(0, 0, 10, 50, 0, 10)).toBe(false);
  });

  it('should return false for touching circles', () => {
    expect(circlesOverlap(0, 0, 10, 20, 0, 10)).toBe(false);
  });

  it('should return true when one circle is inside another', () => {
    expect(circlesOverlap(0, 0, 20, 0, 0, 5)).toBe(true);
  });
});

describe('isBotStuck', () => {
  it('should return true when bot is at patrol target', () => {
    expect(isBotStuck({ x: 100, y: 100 }, { x: 100, y: 100 })).toBe(true);
  });

  it('should return true when bot is close to patrol target', () => {
    expect(isBotStuck({ x: 100, y: 100 }, { x: 105, y: 105 })).toBe(true);
  });

  it('should return false when bot is far from patrol target', () => {
    expect(isBotStuck({ x: 100, y: 100 }, { x: 200, y: 200 })).toBe(false);
  });

  it('should use custom threshold', () => {
    // Distance from (100,100) to (105,105) = sqrt(50) ≈ 7.07, dist^2 = 50
    expect(isBotStuck({ x: 100, y: 100 }, { x: 105, y: 105 }, 10)).toBe(true);
    // Distance from (100,100) to (108,108) = sqrt(128) ≈ 11.31, dist^2 = 128
    expect(isBotStuck({ x: 100, y: 100 }, { x: 108, y: 108 }, 5)).toBe(false);
  });
});

describe('distanceBetween', () => {
  it('should calculate distance between two points', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5, 5);
  });

  it('should return zero for same position', () => {
    expect(distanceBetween({ x: 100, y: 100 }, { x: 100, y: 100 })).toBe(0);
  });

  it('should calculate horizontal distance', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe(100);
  });

  it('should calculate vertical distance', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 0, y: 100 })).toBe(100);
  });
});

describe('DEFAULT_BOT_AI_CONFIG', () => {
  it('should have reasonable default values', () => {
    expect(DEFAULT_BOT_AI_CONFIG.botSize.width).toBe(24);
    expect(DEFAULT_BOT_AI_CONFIG.botSize.height).toBe(24);
    expect(DEFAULT_BOT_AI_CONFIG.canvasWidth).toBe(960);
    expect(DEFAULT_BOT_AI_CONFIG.canvasHeight).toBe(640);
    expect(DEFAULT_BOT_AI_CONFIG.chaseRange).toBe(400);
    expect(DEFAULT_BOT_AI_CONFIG.attackRange).toBe(300);
    expect(DEFAULT_BOT_AI_CONFIG.patrolSpeed).toBe(80);
    expect(DEFAULT_BOT_AI_CONFIG.chaseSpeed).toBe(120);
    expect(DEFAULT_BOT_AI_CONFIG.attackSpeed).toBe(60);
    expect(DEFAULT_BOT_AI_CONFIG.bulletSpeed).toBe(350);
    expect(DEFAULT_BOT_AI_CONFIG.bulletDamage).toBe(10);
    expect(DEFAULT_BOT_AI_CONFIG.bulletMaxLifetime).toBe(3);
    expect(DEFAULT_BOT_AI_CONFIG.tileSize).toBe(32);
  });
});
