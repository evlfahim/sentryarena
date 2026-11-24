import { describe, it, expect } from 'vitest';
import {
  ParticleSystem,
  benchmarkParticleSystem,
  spawnBulletImpact,
  spawnDeathExplosion,
  spawnMuzzleFlash,
  spawnShieldBounce,
  spawnPowerUpPickup,
  spawnPlayerHit,
  spawnBotHit,
  EFFECTS,
  bulletImpactEffect,
  deathExplosionEffect,
  muzzleFlashEffect,
  shieldBounceEffect,
  powerUpPickupEffect,
  playerHitEffect,
  botHitEffect,
  ambientDustEffect,
} from '../engine/particles.js';

describe('ParticleSystem', () => {
  it('should create a particle system with default capacity', () => {
    const system = new ParticleSystem();
    expect(system.size()).toBe(0);
    expect(system.getMax()).toBe(200);
  });

  it('should create a particle system with custom capacity', () => {
    const system = new ParticleSystem({ maxParticles: 500 });
    expect(system.getMax()).toBe(500);
  });

  it('should spawn particles via spawn()', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.spawn('bulletImpact', 100, 200, 10, 50);
    expect(system.size()).toBe(10);
  });

  it('should spawn particles via addParticle()', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.addParticle({
      x: 50, y: 50,
      vx: 10, vy: 20,
      lifetime: 1,
      color: '#ff0000',
      size: 3,
      decay: 1,
      gravity: 0,
      friction: 0.95,
    });
    expect(system.size()).toBe(1);
  });

  it('should update particles over time', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.spawn('bulletImpact', 100, 200, 5, 50);
    expect(system.size()).toBe(5);

    system.update(0.1);
    expect(system.size()).toBe(5); // Not expired yet

    system.update(1);
    // All particles should be expired (max lifetime ~0.5s)
    expect(system.size()).toBe(0);
  });

  it('should recycle oldest particles when at capacity', () => {
    const system = new ParticleSystem({ maxParticles: 3 });
    system.spawn('bulletImpact', 0, 0, 3, 10);
    expect(system.size()).toBe(3);

    // Adding more should recycle the oldest
    system.spawn('muzzleFlash', 10, 10, 3, 10);
    expect(system.size()).toBe(3);
  });

  it('should clear all particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.spawn('deathExplosion', 0, 0, 20, 100);
    expect(system.size()).toBe(20);

    system.clear();
    expect(system.size()).toBe(0);
  });

  it('should return empty array when no particles', () => {
    const system = new ParticleSystem();
    expect(system.getActive()).toEqual([]);
  });

  it('should return active particles with correct properties', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.spawn('bulletImpact', 42, 84, 2, 30);
    const active = system.getActive();

    expect(active.length).toBe(2);
    expect(active[0].x).toBe(42);
    expect(active[0].y).toBe(84);
    expect(active[0].color).toMatch(/^#ff/); // Yellow/orange sparks
    expect(active[0].size).toBeGreaterThan(0);
    expect(active[0].maxLifetime).toBeGreaterThan(0);
  });

  it('should handle unknown effect name gracefully', () => {
    const system = new ParticleSystem();
    system.spawn('nonExistentEffect', 0, 0, 5, 50);
    expect(system.size()).toBe(0);
  });

  it('should apply gravity to particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.addParticle({
      x: 0, y: 0,
      vx: 0, vy: 0,
      lifetime: 2,
      color: '#ff0000',
      size: 3,
      decay: 1,
      gravity: 200,
      friction: 1,
    });

    system.update(0.1);
    const active = system.getActive();
    expect(active[0].vy).toBeGreaterThan(0); // Gravity increases vy
  });

  it('should apply friction to particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    system.addParticle({
      x: 0, y: 0,
      vx: 100, vy: 0,
      lifetime: 2,
      color: '#ff0000',
      size: 3,
      decay: 1,
      gravity: 0,
      friction: 0.9,
    });

    system.update(0.1);
    const active = system.getActive();
    expect(active[0].vx).toBeLessThan(100); // Friction reduces velocity
  });
});

describe('Effect definitions', () => {
  it('should register all effects', () => {
    expect(EFFECTS.bulletImpact).toBeDefined();
    expect(EFFECTS.deathExplosion).toBeDefined();
    expect(EFFECTS.muzzleFlash).toBeDefined();
    expect(EFFECTS.shieldBounce).toBeDefined();
    expect(EFFECTS.powerUpPickup).toBeDefined();
    expect(EFFECTS.playerHit).toBeDefined();
    expect(EFFECTS.botHit).toBeDefined();
    expect(EFFECTS.ambientDust).toBeDefined();
  });

  it('bulletImpactEffect should spawn correct number of particles', () => {
    const particles = bulletImpactEffect.spawnParticles(0, 0, 7, 40);
    expect(particles.length).toBe(7);
    for (const p of particles) {
      expect(p.x).toBe(0);
      expect(p.y).toBe(0);
      expect(p.color).toMatch(/#ff/);
    }
  });

  it('deathExplosionEffect should spawn correct number of particles', () => {
    const particles = deathExplosionEffect.spawnParticles(0, 0, 15, 100);
    expect(particles.length).toBe(15);
    for (const p of particles) {
      expect(p.gravity).toBe(80);
      expect(p.size).toBeGreaterThan(0);
    }
  });

  it('muzzleFlashEffect should spawn short-lived particles', () => {
    const particles = muzzleFlashEffect.spawnParticles(0, 0, 4, 30);
    expect(particles.length).toBe(4);
    for (const p of particles) {
      expect(p.lifetime).toBeLessThanOrEqual(0.15);
      expect(p.gravity).toBe(0);
    }
  });

  it('shieldBounceEffect should spawn green particles', () => {
    const particles = shieldBounceEffect.spawnParticles(0, 0, 8, 60);
    expect(particles.length).toBe(8);
    for (const p of particles) {
      expect(p.color).toBe('#00ff88');
    }
  });

  it('powerUpPickupEffect should spawn cyan particles', () => {
    const particles = powerUpPickupEffect.spawnParticles(0, 0, 12, 80);
    expect(particles.length).toBe(12);
    for (const p of particles) {
      expect(p.color).toBe('#00ffff');
    }
  });

  it('playerHitEffect should spawn red particles', () => {
    const particles = playerHitEffect.spawnParticles(0, 0, 10, 70);
    expect(particles.length).toBe(10);
    for (const p of particles) {
      expect(p.color).toBe('#ff0000');
    }
  });

  it('botHitEffect should spawn red particles', () => {
    const particles = botHitEffect.spawnParticles(0, 0, 6, 60);
    expect(particles.length).toBe(6);
    for (const p of particles) {
      expect(p.color).toBe('#ff4444');
    }
  });

  it('ambientDustEffect should spawn long-lived particles', () => {
    const particles = ambientDustEffect.spawnParticles(0, 0, 3, 10);
    expect(particles.length).toBe(3);
    for (const p of particles) {
      expect(p.lifetime).toBeGreaterThanOrEqual(1);
      expect(p.gravity).toBe(0);
    }
  });
});

describe('Convenience spawn helpers', () => {
  it('spawnBulletImpact should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnBulletImpact(system, 50, 50, 5, 40);
    expect(system.size()).toBe(5);
  });

  it('spawnDeathExplosion should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnDeathExplosion(system, 50, 50, 15, 120);
    expect(system.size()).toBe(15);
  });

  it('spawnMuzzleFlash should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnMuzzleFlash(system, 50, 50, 3, 30);
    expect(system.size()).toBe(3);
  });

  it('spawnShieldBounce should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnShieldBounce(system, 50, 50, 6, 50);
    expect(system.size()).toBe(6);
  });

  it('spawnPowerUpPickup should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnPowerUpPickup(system, 50, 50, 10, 70);
    expect(system.size()).toBe(10);
  });

  it('spawnPlayerHit should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnPlayerHit(system, 50, 50, 8, 60);
    expect(system.size()).toBe(8);
  });

  it('spawnBotHit should add particles', () => {
    const system = new ParticleSystem({ maxParticles: 100 });
    spawnBotHit(system, 50, 50, 5, 50);
    expect(system.size()).toBe(5);
  });
});

describe('Performance benchmark', () => {
  it('should complete benchmark within reasonable time', () => {
    const result = benchmarkParticleSystem(500, 50, 100, 0.016);

    // Spawn 50 batches of 10 particles = 500 particles
    expect(result.spawnMs).toBeGreaterThan(0);
    expect(result.updateMs).toBeGreaterThan(0);
    expect(result.finalCount).toBeLessThanOrEqual(500);

    // Total should be under 500ms for reasonable performance
    expect(result.totalMs).toBeLessThan(500);
  });

  it('should handle large particle counts', () => {
    const system = new ParticleSystem({ maxParticles: 1000 });
    system.spawn('deathExplosion', 500, 500, 50, 200);
    system.spawn('deathExplosion', 200, 200, 50, 200);
    system.spawn('deathExplosion', 800, 800, 50, 200);
    expect(system.size()).toBe(150); // Capped at 1000

    // Update for several frames
    for (let i = 0; i < 60; i++) {
      system.update(0.016);
    }
    // All should have expired by now
    expect(system.size()).toBe(0);
  });

  it('should maintain performance with continuous spawning', () => {
    const system = new ParticleSystem({ maxParticles: 500 });
    const start = performance.now();

    for (let i = 0; i < 1000; i++) {
      system.spawn('bulletImpact', Math.random() * 960, Math.random() * 640, 3, 50);
    }

    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100); // Should spawn 3000 particles in under 100ms
  });
});
