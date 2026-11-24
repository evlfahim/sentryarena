/** Modular particle system for combat feedback and visual effects. */

// ─── Particle configuration ──────────────────────────────────────────────────

export interface ParticleConfig {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifetime: number;
  color: string;
  size: number;
  decay: number;
  gravity: number;
  friction: number;
}

export interface ParticleEffect {
  name: string;
  spawnParticles: (
    x: number,
    y: number,
    count: number,
    speed: number,
    config?: Partial<ParticleConfig>
  ) => ParticleConfig[];
}

// ─── Effect definitions ──────────────────────────────────────────────────────

/** Small sparks from a bullet impact. */
export const bulletImpactEffect: ParticleEffect = {
  name: 'bulletImpact',
  spawnParticles: (x, y, count = 5, speed = 50) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.2 + Math.random() * 0.3,
        color: Math.random() > 0.5 ? '#ffff00' : '#ffaa00',
        size: 1.5 + Math.random() * 2,
        decay: 1,
        gravity: 0,
        friction: 0.92,
      });
    }
    return particles;
  },
};

/** Large explosion for bot death. */
export const deathExplosionEffect: ParticleEffect = {
  name: 'deathExplosion',
  spawnParticles: (x, y, count = 20, speed = 150) => {
    const particles: ParticleConfig[] = [];
    const colors = ['#ff4400', '#ff6600', '#ff8800', '#ffaa00', '#ffcc00', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.3 + Math.random() * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 2 + Math.random() * 5,
        decay: 1,
        gravity: 80,
        friction: 0.95,
      });
    }
    return particles;
  },
};

/** Muzzle flash when firing. */
export const muzzleFlashEffect: ParticleEffect = {
  name: 'muzzleFlash',
  spawnParticles: (x, y, count = 3, speed = 40) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.05 + Math.random() * 0.1,
        color: Math.random() > 0.3 ? '#ffff88' : '#ffffff',
        size: 1 + Math.random() * 2,
        decay: 1,
        gravity: 0,
        friction: 0.9,
      });
    }
    return particles;
  },
};

/** Shield bounce particles. */
export const shieldBounceEffect: ParticleEffect = {
  name: 'shieldBounce',
  spawnParticles: (x, y, count = 6, speed = 60) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.2 + Math.random() * 0.3,
        color: '#00ff88',
        size: 2 + Math.random() * 2,
        decay: 1,
        gravity: 0,
        friction: 0.93,
      });
    }
    return particles;
  },
};

/** Power-up pickup burst. */
export const powerUpPickupEffect: ParticleEffect = {
  name: 'powerUpPickup',
  spawnParticles: (x, y, count = 10, speed = 80) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.3 + Math.random() * 0.4,
        color: '#00ffff',
        size: 2 + Math.random() * 3,
        decay: 1,
        gravity: 0,
        friction: 0.94,
      });
    }
    return particles;
  },
};

/** Player hit / damage flash. */
export const playerHitEffect: ParticleEffect = {
  name: 'playerHit',
  spawnParticles: (x, y, count = 8, speed = 70) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.2 + Math.random() * 0.3,
        color: '#ff0000',
        size: 2 + Math.random() * 3,
        decay: 1,
        gravity: 0,
        friction: 0.93,
      });
    }
    return particles;
  },
};

/** Bot hit (non-lethal) sparks. */
export const botHitEffect: ParticleEffect = {
  name: 'botHit',
  spawnParticles: (x, y, count = 5, speed = 60) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 0.15 + Math.random() * 0.25,
        color: '#ff4444',
        size: 1.5 + Math.random() * 2,
        decay: 1,
        gravity: 0,
        friction: 0.92,
      });
    }
    return particles;
  },
};

/** Ambient floating dust. */
export const ambientDustEffect: ParticleEffect = {
  name: 'ambientDust',
  spawnParticles: (x, y, count = 1, speed = 10) => {
    const particles: ParticleConfig[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * speed;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        lifetime: 1 + Math.random() * 2,
        color: '#444466',
        size: 1 + Math.random() * 1.5,
        decay: 1,
        gravity: 0,
        friction: 0.99,
      });
    }
    return particles;
  },
};

// ─── Effect registry ─────────────────────────────────────────────────────────

export const EFFECTS: Record<string, ParticleEffect> = {
  bulletImpact: bulletImpactEffect,
  deathExplosion: deathExplosionEffect,
  muzzleFlash: muzzleFlashEffect,
  shieldBounce: shieldBounceEffect,
  powerUpPickup: powerUpPickupEffect,
  playerHit: playerHitEffect,
  botHit: botHitEffect,
  ambientDust: ambientDustEffect,
};

// ─── Particle system ─────────────────────────────────────────────────────────

export interface ActiveParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifetime: number;
  maxLifetime: number;
  color: string;
  size: number;
  gravity: number;
  friction: number;
}

export interface ParticleSystemOptions {
  maxParticles: number;
}

export class ParticleSystem {
  private particles: ActiveParticle[];
  private maxParticles: number;

  constructor(options: ParticleSystemOptions = { maxParticles: 200 }) {
    this.maxParticles = options.maxParticles;
    this.particles = [];
  }

  /** Spawn particles from a named effect. */
  spawn(
    effectName: string,
    x: number,
    y: number,
    count: number = 5,
    speed: number = 50,
    extra?: Partial<ParticleConfig>
  ): void {
    const effect = EFFECTS[effectName];
    if (!effect) return;

    const configs = effect.spawnParticles(x, y, count, speed, extra);
    for (const cfg of configs) {
      this.addParticle(cfg);
    }
  }

  /** Spawn a single particle from config. */
  addParticle(cfg: ParticleConfig): void {
    if (this.particles.length >= this.maxParticles) {
      // Recycle oldest particle
      this.particles.shift();
    }
    this.particles.push({
      x: cfg.x,
      y: cfg.y,
      vx: cfg.vx,
      vy: cfg.vy,
      lifetime: 0,
      maxLifetime: cfg.lifetime,
      color: cfg.color,
      size: cfg.size,
      gravity: cfg.gravity,
      friction: cfg.friction,
    });
  }

  /** Update all particles by dt seconds. Returns removed particles count. */
  update(dt: number): number {
    let removed = 0;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.lifetime += dt;

      if (p.lifetime >= p.maxLifetime) {
        this.particles.splice(i, 1);
        removed++;
        continue;
      }

      // Apply gravity
      p.vy += p.gravity * dt;

      // Apply friction
      p.vx *= Math.pow(p.friction, dt * 60);
      p.vy *= Math.pow(p.friction, dt * 60);

      // Move
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    return removed;
  }

  /** Get all active particles for rendering. */
  getActive(): readonly ActiveParticle[] {
    return this.particles;
  }

  /** Get the number of active particles. */
  size(): number {
    return this.particles.length;
  }

  /** Clear all particles. */
  clear(): void {
    this.particles.length = 0;
  }

  /** Get the max capacity. */
  getMax(): number {
    return this.maxParticles;
  }
}

// ─── Convenience helpers ──────────────────────────────────────────────────────

/** Spawn a combat burst at position with a given effect. */
export function spawnCombatEffect(
  system: ParticleSystem,
  effectName: string,
  x: number,
  y: number,
  count: number = 5,
  speed: number = 50
): void {
  system.spawn(effectName, x, y, count, speed);
}

/** Spawn a bullet impact effect. */
export function spawnBulletImpact(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 5,
  speed: number = 50
): void {
  system.spawn('bulletImpact', x, y, count, speed);
}

/** Spawn a death explosion. */
export function spawnDeathExplosion(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 20,
  speed: number = 150
): void {
  system.spawn('deathExplosion', x, y, count, speed);
}

/** Spawn a muzzle flash. */
export function spawnMuzzleFlash(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 3,
  speed: number = 40
): void {
  system.spawn('muzzleFlash', x, y, count, speed);
}

/** Spawn shield bounce particles. */
export function spawnShieldBounce(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 6,
  speed: number = 60
): void {
  system.spawn('shieldBounce', x, y, count, speed);
}

/** Spawn power-up pickup particles. */
export function spawnPowerUpPickup(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 10,
  speed: number = 80
): void {
  system.spawn('powerUpPickup', x, y, count, speed);
}

/** Spawn player hit particles. */
export function spawnPlayerHit(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 8,
  speed: number = 70
): void {
  system.spawn('playerHit', x, y, count, speed);
}

/** Spawn bot hit particles. */
export function spawnBotHit(
  system: ParticleSystem,
  x: number,
  y: number,
  count: number = 5,
  speed: number = 60
): void {
  system.spawn('botHit', x, y, count, speed);
}

// ─── Performance helpers ──────────────────────────────────────────────────────

/**
 * Benchmark particle spawning and updating.
 * Returns timing results in milliseconds.
 */
export function benchmarkParticleSystem(
  maxParticles: number,
  spawnCount: number,
  updateSteps: number,
  dt: number = 0.016
): { spawnMs: number; updateMs: number; totalMs: number; finalCount: number } {
  const system = new ParticleSystem({ maxParticles });

  // Spawn phase
  const spawnStart = performance.now();
  for (let i = 0; i < spawnCount; i++) {
    system.spawn('deathExplosion', 480, 320, 10, 100);
  }
  const spawnEnd = performance.now();

  // Update phase
  const updateStart = performance.now();
  for (let s = 0; s < updateSteps; s++) {
    system.update(dt);
  }
  const updateEnd = performance.now();

  return {
    spawnMs: spawnEnd - spawnStart,
    updateMs: updateEnd - updateStart,
    totalMs: (updateEnd - spawnStart),
    finalCount: system.size(),
  };
}
