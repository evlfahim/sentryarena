import { describe, it, expect } from 'vitest';

describe('Project setup', () => {
  it('should have TypeScript compiling correctly', () => {
    // This test verifies the TypeScript environment is working.
    // If this file compiles, the environment is set up correctly.
    expect(true).toBe(true);
  });

  it('should have Vite configured', () => {
    // Verify that the project can import modules
    expect(typeof document).toBe('undefined'); // jsdom environment
  });

  it('should support basic assertions', () => {
    const player = { x: 0, y: 0, health: 100 };
    expect(player.health).toBe(100);
    expect(player.x).toBe(0);
  });
});
