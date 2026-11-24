/** Tests for the power-up system: types, configs, spawning, collision, and effects. */

import { describe, it, expect } from 'vitest';
import {
  POWERUP_CONFIGS,
  POWERUP_TYPES,
  checkPowerUpCollision,
  randomPowerUpType,
  generatePowerUpPosition,
  isPowerUpSpawnValid,
  spawnPowerUp,
  applyPowerUpEffect,
  updatePowerUpLifetime,
  isPowerUpExpired,
  calculatePowerUpPulse,
  getPowerUpColor,
  getPowerUpLabel,
  getPowerUpDuration,
} from '../engine/powerUps.js';
import type { PowerUpType } from '../engine/types.js';
import type { WallTile } from '../engine/types.js';

describe('powerUps module', () => {

  describe('POWERUP_CONFIGS', () => {
    it('has exactly 4 power-up types', () => {
      expect(Object.keys(POWERUP_CONFIGS).length).toBe(4);
    });

    it('defines speed config with correct properties', () => {
      const cfg = POWERUP_CONFIGS.speed;
      expect(cfg.type).toBe('speed');
      expect(cfg.color).toBe('#00ffff');
      expect(cfg.label).toBe('SPD');
      expect(cfg.duration).toBe(8);
    });

    it('defines shield config with correct properties', () => {
      const cfg = POWERUP_CONFIGS.shield;
      expect(cfg.type).toBe('shield');
      expect(cfg.color).toBe('#00ff00');
      expect(cfg.label).toBe('SHD');
      expect(cfg.duration).toBe(6);
    });

    it('defines multiShot config with correct properties', () => {
      const cfg = POWERUP_CONFIGS.multiShot;
      expect(cfg.type).toBe('multiShot');
      expect(cfg.color).toBe('#ffff00');
      expect(cfg.label).toBe('MST');
      expect(cfg.duration).toBe(10);
    });

    it('defines health config with zero duration (instant)', () => {
      const cfg = POWERUP_CONFIGS.health;
      expect(cfg.type).toBe('health');
      expect(cfg.color).toBe('#ff4444');
      expect(cfg.label).toBe('HP');
      expect(cfg.duration).toBe(0);
    });
  });

  describe('POWERUP_TYPES', () => {
    it('contains all four types', () => {
      expect(POWERUP_TYPES).toContain('speed');
      expect(POWERUP_TYPES).toContain('shield');
      expect(POWERUP_TYPES).toContain('multiShot');
      expect(POWERUP_TYPES).toContain('health');
    });

    it('has exactly 4 types', () => {
      expect(POWERUP_TYPES.length).toBe(4);
    });
  });

  describe('checkPowerUpCollision', () => {
    it('returns true when power-up is within pickup radius', () => {
      const result = checkPowerUpCollision(
        { x: 100, y: 100 },
        { x: 105, y: 105 },
        20
      );
      expect(result).toBe(true);
    });

    it('returns true when power-up is exactly at pickup radius', () => {
      const result = checkPowerUpCollision(
        { x: 0, y: 0 },
        { x: 19.9, y: 0 },
        20
      );
      expect(result).toBe(true);
    });

    it('returns false when power-up is outside pickup radius', () => {
      const result = checkPowerUpCollision(
        { x: 0, y: 0 },
        { x: 50, y: 0 },
        20
      );
      expect(result).toBe(false);
    });

    it('returns false when power-up is far away', () => {
      const result = checkPowerUpCollision(
        { x: 0, y: 0 },
        { x: 500, y: 500 },
        20
      );
      expect(result).toBe(false);
    });

    it('returns true when power-up is at the same position', () => {
      const result = checkPowerUpCollision(
        { x: 100, y: 100 },
        { x: 100, y: 100 },
        20
      );
      expect(result).toBe(true);
    });

    it('respects custom pickup radius', () => {
      const result = checkPowerUpCollision(
        { x: 0, y: 0 },
        { x: 49.9, y: 0 },
        50
      );
      expect(result).toBe(true);
    });
  });

  describe('randomPowerUpType', () => {
    it('returns a valid power-up type', () => {
      for (let i = 0; i < 100; i++) {
        const type = randomPowerUpType();
        expect(POWERUP_TYPES).toContain(type);
      }
    });

    it('returns a PowerUpType', () => {
      const type = randomPowerUpType();
      expect(type).toBeTypeOf('string');
    });
  });

  describe('isPowerUpSpawnValid', () => {
    it('returns true when no walls are present', () => {
      const walls: WallTile[] = [];
      const result = isPowerUpSpawnValid({ x: 100, y: 100 }, 20, walls);
      expect(result).toBe(true);
    });

    it('returns false when position is inside a wall', () => {
      const walls: WallTile[] = [{ x: 90, y: 90, width: 30, height: 30 }];
      const result = isPowerUpSpawnValid({ x: 100, y: 100 }, 20, walls);
      expect(result).toBe(false);
    });

    it('returns true when position is outside a wall', () => {
      const walls: WallTile[] = [{ x: 200, y: 200, width: 30, height: 30 }];
      const result = isPowerUpSpawnValid({ x: 100, y: 100 }, 20, walls);
      expect(result).toBe(true);
    });

    it('returns false when position partially overlaps a wall', () => {
      const walls: WallTile[] = [{ x: 95, y: 95, width: 20, height: 20 }];
      const result = isPowerUpSpawnValid({ x: 100, y: 100 }, 20, walls);
      expect(result).toBe(false);
    });

    it('returns true when position is adjacent to a wall', () => {
      const walls: WallTile[] = [{ x: 120, y: 120, width: 30, height: 30 }];
      const result = isPowerUpSpawnValid({ x: 100, y: 100 }, 20, walls);
      expect(result).toBe(true);
    });
  });

  describe('generatePowerUpPosition', () => {
    it('returns a position within canvas bounds', () => {
      const walls: WallTile[] = [];
      const pos = generatePowerUpPosition(800, 600, walls);
      expect(pos.x).toBeGreaterThan(10);
      expect(pos.x).toBeLessThan(790);
      expect(pos.y).toBeGreaterThan(10);
      expect(pos.y).toBeLessThan(590);
    });

    it('returns a position not inside any wall', () => {
      const walls: WallTile[] = [
        { x: 0, y: 0, width: 200, height: 600 },
        { x: 600, y: 0, width: 200, height: 600 },
      ];
      const pos = generatePowerUpPosition(800, 600, walls);
      expect(isPowerUpSpawnValid(pos, 20, walls)).toBe(true);
    });

    it('returns a fallback position when all attempts fail', () => {
      // Fill the canvas with walls so no valid position exists
      const walls: WallTile[] = [];
      for (let x = 0; x < 800; x += 32) {
        for (let y = 0; y < 600; y += 32) {
          walls.push({ x, y, width: 32, height: 32 });
        }
      }
      const pos = generatePowerUpPosition(800, 600, walls);
      // Should return the fallback center position
      expect(pos.x).toBe(400);
      expect(pos.y).toBe(300);
    });

    it('respects the size parameter', () => {
      const walls: WallTile[] = [];
      const pos = generatePowerUpPosition(800, 600, walls, 40);
      expect(pos.x).toBeGreaterThan(20);
      expect(pos.x).toBeLessThan(780);
      expect(pos.y).toBeGreaterThan(20);
      expect(pos.y).toBeLessThan(580);
    });
  });

  describe('spawnPowerUp', () => {
    it('returns a valid spawn result with all required fields', () => {
      const walls: WallTile[] = [];
      const result = spawnPowerUp(800, 600, walls, 30);
      expect(result).toHaveProperty('position');
      expect(result).toHaveProperty('type');
      expect(result).toHaveProperty('lifetime');
      expect(result).toHaveProperty('maxLifetime');
      expect(result.position).toHaveProperty('x');
      expect(result.position).toHaveProperty('y');
    });

    it('returns a valid power-up type', () => {
      const walls: WallTile[] = [];
      for (let i = 0; i < 50; i++) {
        const result = spawnPowerUp(800, 600, walls);
        expect(POWERUP_TYPES).toContain(result.type);
      }
    });

    it('uses the provided lifetime', () => {
      const walls: WallTile[] = [];
      const result = spawnPowerUp(800, 600, walls, 45);
      expect(result.lifetime).toBe(45);
      expect(result.maxLifetime).toBe(45);
    });

    it('uses default lifetime of 30', () => {
      const walls: WallTile[] = [];
      const result = spawnPowerUp(800, 600, walls);
      expect(result.lifetime).toBe(30);
      expect(result.maxLifetime).toBe(30);
    });

    it('returns a position not inside any wall', () => {
      const walls: WallTile[] = [
        { x: 0, y: 0, width: 200, height: 600 },
        { x: 600, y: 0, width: 200, height: 600 },
      ];
      const result = spawnPowerUp(800, 600, walls);
      expect(isPowerUpSpawnValid(result.position, 20, walls)).toBe(true);
    });

    it('returns a position within canvas bounds', () => {
      const walls: WallTile[] = [];
      const result = spawnPowerUp(800, 600, walls);
      expect(result.position.x).toBeGreaterThan(0);
      expect(result.position.x).toBeLessThan(800);
      expect(result.position.y).toBeGreaterThan(0);
      expect(result.position.y).toBeLessThan(600);
    });
  });

  describe('applyPowerUpEffect', () => {
    describe('speed power-up', () => {
      it('sets speedBoostTimer to the config duration', () => {
        const result = applyPowerUpEffect(
          'speed', 100, 100, false, 0, 0, false, 0
        );
        expect(result.speedBoostTimer).toBe(8);
      });

      it('does not modify shield state', () => {
        const result = applyPowerUpEffect(
          'speed', 100, 100, false, 0, 0, false, 0
        );
        expect(result.shieldActive).toBe(false);
        expect(result.shieldTimer).toBe(0);
      });

      it('does not modify multiShot state', () => {
        const result = applyPowerUpEffect(
          'speed', 100, 100, false, 0, 0, false, 0
        );
        expect(result.multiShotActive).toBe(false);
        expect(result.multiShotTimer).toBe(0);
      });

      it('does not modify health', () => {
        const result = applyPowerUpEffect(
          'speed', 75, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(75);
      });

      it('includes particle effect info', () => {
        const result = applyPowerUpEffect(
          'speed', 100, 100, false, 0, 0, false, 0
        );
        expect(result.particles.length).toBe(1);
        expect(result.particles[0].color).toBe('#00ffff');
        expect(result.particles[0].count).toBe(8);
        expect(result.particles[0].speed).toBe(80);
      });
    });

    describe('shield power-up', () => {
      it('activates shield and sets timer', () => {
        const result = applyPowerUpEffect(
          'shield', 100, 100, false, 0, 0, false, 0
        );
        expect(result.shieldActive).toBe(true);
        expect(result.shieldTimer).toBe(6);
      });

      it('does not modify speed boost', () => {
        const result = applyPowerUpEffect(
          'shield', 100, 100, false, 0, 0, false, 0
        );
        expect(result.speedBoostTimer).toBe(0);
      });

      it('does not modify multiShot', () => {
        const result = applyPowerUpEffect(
          'shield', 100, 100, false, 0, 0, false, 0
        );
        expect(result.multiShotActive).toBe(false);
      });

      it('does not modify health', () => {
        const result = applyPowerUpEffect(
          'shield', 50, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(50);
      });

      it('includes particle effect info', () => {
        const result = applyPowerUpEffect(
          'shield', 100, 100, false, 0, 0, false, 0
        );
        expect(result.particles.length).toBe(1);
        expect(result.particles[0].color).toBe('#00ff00');
        expect(result.particles[0].count).toBe(10);
        expect(result.particles[0].speed).toBe(60);
      });
    });

    describe('multiShot power-up', () => {
      it('activates multiShot and sets timer', () => {
        const result = applyPowerUpEffect(
          'multiShot', 100, 100, false, 0, 0, false, 0
        );
        expect(result.multiShotActive).toBe(true);
        expect(result.multiShotTimer).toBe(10);
      });

      it('does not modify shield state', () => {
        const result = applyPowerUpEffect(
          'multiShot', 100, 100, false, 0, 0, false, 0
        );
        expect(result.shieldActive).toBe(false);
      });

      it('does not modify speed boost', () => {
        const result = applyPowerUpEffect(
          'multiShot', 100, 100, false, 0, 0, false, 0
        );
        expect(result.speedBoostTimer).toBe(0);
      });

      it('does not modify health', () => {
        const result = applyPowerUpEffect(
          'multiShot', 30, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(30);
      });

      it('includes particle effect info', () => {
        const result = applyPowerUpEffect(
          'multiShot', 100, 100, false, 0, 0, false, 0
        );
        expect(result.particles.length).toBe(1);
        expect(result.particles[0].color).toBe('#ffff00');
        expect(result.particles[0].count).toBe(8);
        expect(result.particles[0].speed).toBe(80);
      });
    });

    describe('health power-up', () => {
      it('increases health by 30', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(80);
      });

      it('caps health at maxHealth', () => {
        const result = applyPowerUpEffect(
          'health', 90, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(100);
      });

      it('caps health at maxHealth when over 30', () => {
        const result = applyPowerUpEffect(
          'health', 85, 100, false, 0, 0, false, 0
        );
        expect(result.health).toBe(100);
      });

      it('does not modify shield state', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 0, false, 0
        );
        expect(result.shieldActive).toBe(false);
      });

      it('does not modify speed boost', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 0, false, 0
        );
        expect(result.speedBoostTimer).toBe(0);
      });

      it('does not modify multiShot', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 0, false, 0
        );
        expect(result.multiShotActive).toBe(false);
      });

      it('includes particle effect info', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 0, false, 0
        );
        expect(result.particles.length).toBe(1);
        expect(result.particles[0].color).toBe('#ff4444');
        expect(result.particles[0].count).toBe(12);
        expect(result.particles[0].speed).toBe(70);
      });
    });

    describe('preserves existing active effects', () => {
      it('preserves existing shield when applying speed', () => {
        const result = applyPowerUpEffect(
          'speed', 100, 100, true, 3, 0, false, 0
        );
        expect(result.shieldActive).toBe(true);
        expect(result.shieldTimer).toBe(3);
      });

      it('preserves existing multiShot when applying shield', () => {
        const result = applyPowerUpEffect(
          'shield', 100, 100, false, 0, 0, true, 5
        );
        expect(result.multiShotActive).toBe(true);
        expect(result.multiShotTimer).toBe(5);
      });

      it('preserves existing speed when applying health', () => {
        const result = applyPowerUpEffect(
          'health', 50, 100, false, 0, 4, false, 0
        );
        expect(result.speedBoostTimer).toBe(4);
      });

      it('stacks multiple active effects correctly', () => {
        const result = applyPowerUpEffect(
          'multiShot', 50, 100, true, 2, 3, false, 0
        );
        expect(result.shieldActive).toBe(true);
        expect(result.shieldTimer).toBe(2);
        expect(result.speedBoostTimer).toBe(3);
        expect(result.multiShotActive).toBe(true);
        expect(result.multiShotTimer).toBe(10);
        expect(result.health).toBe(50);
      });
    });
  });

  describe('updatePowerUpLifetime', () => {
    it('decreases lifetime by dt', () => {
      const result = updatePowerUpLifetime(10, 2);
      expect(result).toBe(8);
    });

    it('does not go below zero', () => {
      const result = updatePowerUpLifetime(1, 5);
      expect(result).toBe(0);
    });

    it('returns zero when lifetime is already zero', () => {
      const result = updatePowerUpLifetime(0, 1);
      expect(result).toBe(0);
    });

    it('handles small dt correctly', () => {
      const result = updatePowerUpLifetime(5, 0.016);
      expect(result).toBeCloseTo(4.984, 3);
    });

    it('handles zero dt', () => {
      const result = updatePowerUpLifetime(5, 0);
      expect(result).toBe(5);
    });
  });

  describe('isPowerUpExpired', () => {
    it('returns true when lifetime is zero', () => {
      expect(isPowerUpExpired(0)).toBe(true);
    });

    it('returns true when lifetime is negative', () => {
      expect(isPowerUpExpired(-5)).toBe(true);
    });

    it('returns false when lifetime is positive', () => {
      expect(isPowerUpExpired(1)).toBe(false);
    });

    it('returns false when lifetime is large', () => {
      expect(isPowerUpExpired(100)).toBe(false);
    });
  });

  describe('calculatePowerUpPulse', () => {
    it('returns a value around 1', () => {
      const pulse = calculatePowerUpPulse(0);
      // sin(0) = 0, so pulse = 1 + 0 * 0.15 = 1
      expect(pulse).toBeCloseTo(1, 2);
    });

    it('returns a value between 0.85 and 1.15', () => {
      for (let i = 0; i < 100; i++) {
        const pulse = calculatePowerUpPulse(i * 100);
        expect(pulse).toBeGreaterThan(0.84);
        expect(pulse).toBeLessThan(1.16);
      }
    });

    it('oscillates over time', () => {
      const p1 = calculatePowerUpPulse(0);
      const p2 = calculatePowerUpPulse(500);
      const p3 = calculatePowerUpPulse(1000);
      expect(p1).not.toBe(p2);
      expect(p2).not.toBe(p3);
    });
  });

  describe('getPowerUpColor', () => {
    it('returns correct color for speed', () => {
      expect(getPowerUpColor('speed')).toBe('#00ffff');
    });

    it('returns correct color for shield', () => {
      expect(getPowerUpColor('shield')).toBe('#00ff00');
    });

    it('returns correct color for multiShot', () => {
      expect(getPowerUpColor('multiShot')).toBe('#ffff00');
    });

    it('returns correct color for health', () => {
      expect(getPowerUpColor('health')).toBe('#ff4444');
    });
  });

  describe('getPowerUpLabel', () => {
    it('returns correct label for speed', () => {
      expect(getPowerUpLabel('speed')).toBe('SPD');
    });

    it('returns correct label for shield', () => {
      expect(getPowerUpLabel('shield')).toBe('SHD');
    });

    it('returns correct label for multiShot', () => {
      expect(getPowerUpLabel('multiShot')).toBe('MST');
    });

    it('returns correct label for health', () => {
      expect(getPowerUpLabel('health')).toBe('HP');
    });
  });

  describe('getPowerUpDuration', () => {
    it('returns 8 for speed', () => {
      expect(getPowerUpDuration('speed')).toBe(8);
    });

    it('returns 6 for shield', () => {
      expect(getPowerUpDuration('shield')).toBe(6);
    });

    it('returns 10 for multiShot', () => {
      expect(getPowerUpDuration('multiShot')).toBe(10);
    });

    it('returns 0 for health (instant)', () => {
      expect(getPowerUpDuration('health')).toBe(0);
    });
  });

  describe('integration: full power-up lifecycle', () => {
    it('spawns, checks collision, applies effect, and expires', () => {
      const walls: WallTile[] = [];
      const canvasWidth = 800;
      const canvasHeight = 600;

      // 1. Spawn
      const spawn = spawnPowerUp(canvasWidth, canvasHeight, walls);
      expect(spawn.type).toBeOneOf(POWERUP_TYPES);
      expect(spawn.lifetime).toBe(30);

      // 2. Collision check — player at power-up position
      const playerPos = { ...spawn.position };
      expect(checkPowerUpCollision(spawn.position, playerPos)).toBe(true);

      // 3. Apply effect
      const effect = applyPowerUpEffect(
        spawn.type, 80, 100, false, 0, 0, false, 0
      );
      expect(effect.particles.length).toBe(1);

      // 4. Lifetime update and expiry
      let lifetime = spawn.lifetime;
      lifetime = updatePowerUpLifetime(lifetime, 30);
      expect(isPowerUpExpired(lifetime)).toBe(true);
    });

    it('spawns multiple power-ups with different types', () => {
      const walls: WallTile[] = [];
      const types: PowerUpType[] = [];
      for (let i = 0; i < 20; i++) {
        const spawn = spawnPowerUp(800, 600, walls);
        types.push(spawn.type);
      }
      // Should have variety
      const uniqueTypes = new Set(types);
      expect(uniqueTypes.size).toBeGreaterThan(1);
    });
  });
});
