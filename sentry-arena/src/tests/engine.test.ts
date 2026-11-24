import { describe, it, expect, vi } from 'vitest';
import { ObjectPool } from '../engine/pool.js';
import { DEFAULT_CONFIG } from '../engine/game.js';

describe('ObjectPool', () => {
  it('should create pool with initial size', () => {
    const pool = new ObjectPool<number>(
      () => 0,
      () => {},
      5
    );
    expect(pool.size()).toBe(5);
  });

  it('should acquire from pool', () => {
    const pool = new ObjectPool<number>(
      () => 0,
      () => {},
      3
    );
    const item = pool.acquire();
    expect(item).toBe(0);
    expect(pool.size()).toBe(2);
  });

  it('should create new item when pool is empty', () => {
    const factory = vi.fn(() => 42);
    const pool = new ObjectPool<number>(
      () => factory(),
      () => {},
      0
    );
    const item = pool.acquire();
    expect(item).toBe(42);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it('should release items back to pool', () => {
    const pool = new ObjectPool<number>(
      () => 0,
      () => {},
      2
    );
    const item = pool.acquire();
    pool.release(item);
    expect(pool.size()).toBe(2);
  });

  it('should reset items on release', () => {
    let resetCalled = false;
    const pool = new ObjectPool<number>(
      () => 0,
      () => { resetCalled = true; },
      1
    );
    const item = pool.acquire();
    pool.release(item);
    expect(resetCalled).toBe(true);
  });
});

describe('GameConfig', () => {
  it('should have correct default values', () => {
    expect(DEFAULT_CONFIG.canvasWidth).toBe(960);
    expect(DEFAULT_CONFIG.canvasHeight).toBe(640);
    expect(DEFAULT_CONFIG.tileSize).toBe(32);
    expect(DEFAULT_CONFIG.botCount).toBe(5);
    expect(DEFAULT_CONFIG.botDifficulty).toBe(0.5);
    expect(DEFAULT_CONFIG.playerSpeed).toBe(200);
    expect(DEFAULT_CONFIG.bulletSpeed).toBe(500);
    expect(DEFAULT_CONFIG.bulletDamage).toBe(25);
    expect(DEFAULT_CONFIG.playerHealth).toBe(100);
    expect(DEFAULT_CONFIG.botHealth).toBe(50);
    expect(DEFAULT_CONFIG.botDamage).toBe(10);
    expect(DEFAULT_CONFIG.botSpeed).toBe(100);
    expect(DEFAULT_CONFIG.botFireRate).toBe(1.5);
    expect(DEFAULT_CONFIG.powerUpSpawnInterval).toBe(10);
    expect(DEFAULT_CONFIG.particlePoolSize).toBe(100);
    expect(DEFAULT_CONFIG.bulletPoolSize).toBe(50);
  });
});
