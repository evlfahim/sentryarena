import { describe, it, expect, vi } from 'vitest';
import { DEFAULT_CONFIG } from '../engine/game.js';
import { CanvasRenderer } from '../engine/renderer.js';
import { createMemoryStorageAdapter } from '../engine/levelManager.js';

// Create a mock canvas
function createMockCanvas(width = 960, height = 640): HTMLCanvasElement {
  return {
    width,
    height,
    getContext: () => ({
      fillStyle: '',
      fillRect: vi.fn(),
      strokeStyle: '',
      lineWidth: 0,
      strokeRect: vi.fn(),
      arc: vi.fn(),
      beginPath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      font: '',
      textAlign: '',
      textBaseline: '',
      fillText: vi.fn(),
      measureText: () => ({ width: 0 }),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      setLineDash: vi.fn(),
      createRadialGradient: () => ({
        addColorStop: vi.fn(),
      }),
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      createLinearGradient: () => ({
        addColorStop: vi.fn(),
      }),
    }),
  } as unknown as HTMLCanvasElement;
}

describe('CanvasRenderer UI methods', () => {
  let renderer: CanvasRenderer;

  beforeEach(() => {
    const canvas = createMockCanvas(960, 640);
    renderer = new CanvasRenderer(canvas);
  });

  it('should draw animated background without error', () => {
    renderer.drawAnimatedBackground(0);
    expect(true).toBe(true);
  });

  it('should draw glowing title without error', () => {
    renderer.drawGlowingTitle('TEST', 480, 200, '#00ffff', 32);
    expect(true).toBe(true);
  });

  it('should draw menu screen without error', () => {
    renderer.drawMenu(
      'SENTRY ARENA',
      'A top-down arena shooter',
      ['Press ENTER to start', 'Press E to open Editor'],
      1500
    );
    expect(true).toBe(true);
  });

  it('should draw game over screen without error', () => {
    renderer.drawGameOver(1500, 2000, 120.5, 15, 75.3);
    expect(true).toBe(true);
  });

  it('should draw pause overlay without error', () => {
    renderer.drawPauseOverlay();
    expect(true).toBe(true);
  });

  it('should draw settings screen without error', () => {
    renderer.drawSettings(5, 0.5, 200);
    expect(true).toBe(true);
  });

  it('should draw enhanced HUD without error', () => {
    renderer.drawHUD(
      1500,
      80,
      100,
      120.5,
      15,
      [
        { label: 'SPD', color: '#00ffff', timer: 5.2 },
        { label: 'SHD', color: '#00ff00', timer: 3.1 },
      ]
    );
    expect(true).toBe(true);
  });

  it('should draw enhanced HUD with empty power-ups', () => {
    renderer.drawHUD(0, 100, 100, 0, 0, []);
    expect(true).toBe(true);
  });

  it('should draw minimap without error', () => {
    renderer.drawMinimap(
      790, 510, 160, 120,
      [{ x: 200, y: 300, color: '#ff4444' }],
      [{ x: 100, y: 100, width: 32, height: 32 }],
      { x: 50, y: 50 }
    );
    expect(true).toBe(true);
  });

  it('should draw game over with zero stats', () => {
    renderer.drawGameOver(0, 0, 0, 0, 0);
    expect(true).toBe(true);
  });

  it('should draw menu without high score', () => {
    renderer.drawMenu(
      'SENTRY ARENA',
      'A top-down arena shooter',
      ['Press ENTER to start'],
      0
    );
    expect(true).toBe(true);
  });
});

describe('Game config defaults', () => {
  it('should have correct default config values', () => {
    expect(DEFAULT_CONFIG.canvasWidth).toBe(960);
    expect(DEFAULT_CONFIG.canvasHeight).toBe(640);
    expect(DEFAULT_CONFIG.botCount).toBe(5);
    expect(DEFAULT_CONFIG.playerSpeed).toBe(200);
    expect(DEFAULT_CONFIG.botDifficulty).toBe(0.5);
  });

  it('should have all expected config keys', () => {
    const keys = Object.keys(DEFAULT_CONFIG);
    expect(keys).toContain('canvasWidth');
    expect(keys).toContain('canvasHeight');
    expect(keys).toContain('tileSize');
    expect(keys).toContain('botCount');
    expect(keys).toContain('botDifficulty');
    expect(keys).toContain('playerSpeed');
    expect(keys).toContain('bulletSpeed');
    expect(keys).toContain('bulletDamage');
    expect(keys).toContain('playerHealth');
    expect(keys).toContain('botHealth');
    expect(keys).toContain('botDamage');
    expect(keys).toContain('botSpeed');
    expect(keys).toContain('botFireRate');
    expect(keys).toContain('powerUpSpawnInterval');
    expect(keys).toContain('particlePoolSize');
    expect(keys).toContain('bulletPoolSize');
  });
});

describe('Memory storage adapter for UI tests', () => {
  it('should create a memory storage adapter', () => {
    const adapter = createMemoryStorageAdapter();
    expect(adapter).toBeDefined();
  });

  it('should save and load data from memory', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem('test_key', 'test_value');
    expect(adapter.getItem('test_key')).toBe('test_value');
  });

  it('should return null for missing keys', () => {
    const adapter = createMemoryStorageAdapter();
    expect(adapter.getItem('nonexistent')).toBeNull();
  });

  it('should overwrite existing values', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem('key', 'value1');
    adapter.setItem('key', 'value2');
    expect(adapter.getItem('key')).toBe('value2');
  });

  it('should store multiple independent keys', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem('a', '1');
    adapter.setItem('b', '2');
    adapter.setItem('c', '3');
    expect(adapter.getItem('a')).toBe('1');
    expect(adapter.getItem('b')).toBe('2');
    expect(adapter.getItem('c')).toBe('3');
  });

  it('should handle numeric string values', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem('count', '42');
    expect(adapter.getItem('count')).toBe('42');
  });

  it('should handle empty string values', () => {
    const adapter = createMemoryStorageAdapter();
    adapter.setItem('empty', '');
    expect(adapter.getItem('empty')).toBe('');
  });
});

describe('CanvasRenderer size', () => {
  it('should report correct canvas dimensions', () => {
    const canvas = createMockCanvas(800, 600);
    const renderer = new CanvasRenderer(canvas);
    expect(renderer['width']).toBe(800);
    expect(renderer['height']).toBe(600);
  });

  it('should update canvas size', () => {
    const canvas = createMockCanvas(800, 600);
    const renderer = new CanvasRenderer(canvas);
    renderer.setSize(1024, 768);
    expect(renderer['width']).toBe(1024);
    expect(renderer['height']).toBe(768);
  });
});

describe('CanvasRenderer basic drawing', () => {
  it('should clear canvas', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.clear('#ff0000');
    expect(true).toBe(true);
  });

  it('should draw a rectangle', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawRect(10, 20, 100, 50, '#ff0000');
    expect(true).toBe(true);
  });

  it('should draw a circle', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawCircle(100, 100, 20, '#ff0000');
    expect(true).toBe(true);
  });

  it('should draw text', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawText('Hello', 480, 320, '#ffffff', 24);
    expect(true).toBe(true);
  });

  it('should draw text left-aligned', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawTextLeft('Hello', 10, 320, '#ffffff', 24);
    expect(true).toBe(true);
  });

  it('should draw a health bar', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawHealthBar(10, 10, 200, 75, 100, '#00ff00', '#333333');
    expect(true).toBe(true);
  });

  it('should draw a bullet', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawBullet(100, 100, '#ffff00');
    expect(true).toBe(true);
  });

  it('should draw a power-up', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawPowerUp(100, 100, '#00ffff', 'SPD', 5, 10);
    expect(true).toBe(true);
  });

  it('should draw a grid', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawGrid(32, '#1a1a2e');
    expect(true).toBe(true);
  });

  it('should draw walls', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawWalls([
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
    ]);
    expect(true).toBe(true);
  });

  it('should draw spawn points', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawSpawnPoints([
      { x: 100, y: 100, type: 'player' },
      { x: 200, y: 200, type: 'enemy' },
    ]);
    expect(true).toBe(true);
  });

  it('should draw a rotated rectangle', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawRotatedRect(100, 100, 20, 20, Math.PI / 4, '#ff0000');
    expect(true).toBe(true);
  });

  it('should draw a line', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawLine(0, 0, 100, 100, '#ff0000', 2);
    expect(true).toBe(true);
  });

  it('should draw a circle outline', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawCircleOutline(100, 100, 20, '#ff0000', 2);
    expect(true).toBe(true);
  });

  it('should draw a rectangle outline', () => {
    const canvas = createMockCanvas(960, 640);
    const renderer = new CanvasRenderer(canvas);
    renderer.drawRectOutline(10, 20, 100, 50, '#ff0000', 2);
    expect(true).toBe(true);
  });
});
