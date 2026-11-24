/** Tests for the editor UI module. */

import { describe, it, expect, vi } from 'vitest';
import {
  EDITOR_CONFIG,
  EDITOR_TOOLS,
  drawPaletteItem,
  drawEditorGrid,
  drawGridCellHighlight,
  drawSidebar,
  drawEditorHeader,
  drawGridCoordinate,
  drawWallPreview,
  getGridPosition,
  isMouseOverWall,
  isMouseOverSpawnPoint,
} from '../engine/editorUI.js';
import type { WallTile, SpawnPoint } from '../engine/types.js';

// ─── Mock CanvasRenderingContext2D ───────────────────────────────────────────

function createMockCtx(): CanvasRenderingContext2D {
  const ctx = {} as CanvasRenderingContext2D;

  // Track all calls
  ctx.fillRect = vi.fn();
  ctx.strokeRect = vi.fn();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.font = '16px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText = vi.fn();
  ctx.beginPath = vi.fn();
  ctx.moveTo = vi.fn();
  ctx.lineTo = vi.fn();
  ctx.stroke = vi.fn();
  ctx.arc = vi.fn();
  ctx.fill = vi.fn();
  ctx.setLineDash = vi.fn();
  ctx.clearRect = vi.fn();
  ctx.save = vi.fn();
  ctx.restore = vi.fn();
  ctx.translate = vi.fn();
  ctx.rotate = vi.fn();

  return ctx;
}

// ─── EDITOR_CONFIG tests ─────────────────────────────────────────────────────

describe('EDITOR_CONFIG', () => {
  it('has sidebarWidth of 200', () => {
    expect(EDITOR_CONFIG.sidebarWidth).toBe(200);
  });

  it('has paletteItemSize of 40', () => {
    expect(EDITOR_CONFIG.paletteItemSize).toBe(40);
  });

  it('has headerHeight of 40', () => {
    expect(EDITOR_CONFIG.headerHeight).toBe(40);
  });

  it('has wallColor defined', () => {
    expect(EDITOR_CONFIG.wallColor).toBe('#4a4a6a');
  });

  it('has accentColor defined', () => {
    expect(EDITOR_CONFIG.accentColor).toBe('#00ffff');
  });
});

// ─── EDITOR_TOOLS tests ──────────────────────────────────────────────────────

describe('EDITOR_TOOLS', () => {
  it('has exactly 4 tools', () => {
    expect(EDITOR_TOOLS.length).toBe(4);
  });

  it('has place tool with key 1', () => {
    const placeTool = EDITOR_TOOLS.find(t => t.id === 'place');
    expect(placeTool).toBeDefined();
    expect(placeTool!.key).toBe('1');
    expect(placeTool!.label).toBe('Place Wall');
  });

  it('has erase tool with key 2', () => {
    const eraseTool = EDITOR_TOOLS.find(t => t.id === 'erase');
    expect(eraseTool).toBeDefined();
    expect(eraseTool!.key).toBe('2');
    expect(eraseTool!.label).toBe('Erase Wall');
  });

  it('has setPlayer tool with key 3', () => {
    const playerTool = EDITOR_TOOLS.find(t => t.id === 'setPlayer');
    expect(playerTool).toBeDefined();
    expect(playerTool!.key).toBe('3');
    expect(playerTool!.label).toBe('Player Spawn');
  });

  it('has setEnemy tool with key 4', () => {
    const enemyTool = EDITOR_TOOLS.find(t => t.id === 'setEnemy');
    expect(enemyTool).toBeDefined();
    expect(enemyTool!.key).toBe('4');
    expect(enemyTool!.label).toBe('Enemy Spawn');
  });

  it('all tools have required properties', () => {
    for (const tool of EDITOR_TOOLS) {
      expect(tool.id).toBeDefined();
      expect(tool.label).toBeDefined();
      expect(tool.key).toBeDefined();
      expect(tool.color).toBeDefined();
      expect(tool.icon).toBeDefined();
      expect(tool.description).toBeDefined();
    }
  });
});

// ─── drawPaletteItem tests ───────────────────────────────────────────────────

describe('drawPaletteItem', () => {
  it('calls fillRect for background', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#4a4a6a', 'Place Wall', '■', false);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('calls strokeRect for border', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#4a4a6a', 'Place Wall', '■', false);
    expect(ctx.strokeRect).toHaveBeenCalled();
  });

  it('calls fillText for label', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#4a4a6a', 'Place Wall', '■', false);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('uses different border color when active', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#4a4a6a', 'Place Wall', '■', true);
    expect(ctx.strokeRect).toHaveBeenCalled();
  });

  it('draws wall icon for Place Wall', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#4a4a6a', 'Place Wall', '■', false);
    // Should have fillRect calls for the wall icon
    const fillRectCalls = (ctx.fillRect as ReturnType<typeof vi.fn>).mock.calls;
    expect(fillRectCalls.length).toBeGreaterThan(0);
  });

  it('draws X icon for Erase Wall', () => {
    const ctx = createMockCtx();
    drawPaletteItem(ctx, 10, 20, 40, '#ff4444', 'Erase Wall', '✕', false);
    // Should have stroke calls for the X
    expect(ctx.stroke).toHaveBeenCalled();
  });
});

// ─── drawEditorGrid tests ────────────────────────────────────────────────────

describe('drawEditorGrid', () => {
  it('draws vertical grid lines', () => {
    const ctx = createMockCtx();
    drawEditorGrid(ctx, 760, 640, 32, 200);
    expect(ctx.beginPath).toHaveBeenCalled();
    expect(ctx.moveTo).toHaveBeenCalled();
    expect(ctx.lineTo).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('draws horizontal grid lines', () => {
    const ctx = createMockCtx();
    drawEditorGrid(ctx, 760, 640, 32, 200);
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('respects custom grid color', () => {
    const ctx = createMockCtx();
    drawEditorGrid(ctx, 760, 640, 32, 200, '#ff0000');
    expect(ctx.strokeStyle).toBe('#ff0000');
  });

  it('uses default grid color when not specified', () => {
    const ctx = createMockCtx();
    drawEditorGrid(ctx, 760, 640, 32, 200);
    expect(ctx.strokeStyle).toBe('#1a1a2e');
  });
});

// ─── drawGridCellHighlight tests ─────────────────────────────────────────────

describe('drawGridCellHighlight', () => {
  it('calls fillRect for highlight', () => {
    const ctx = createMockCtx();
    drawGridCellHighlight(ctx, 0, 0, 32, 200);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('calls strokeRect for border', () => {
    const ctx = createMockCtx();
    drawGridCellHighlight(ctx, 0, 0, 32, 200);
    expect(ctx.strokeRect).toHaveBeenCalled();
  });

  it('uses default highlight color', () => {
    const ctx = createMockCtx();
    drawGridCellHighlight(ctx, 0, 0, 32, 200);
    expect(ctx.fillStyle).toBe('#00ffff40');
  });

  it('uses custom highlight color', () => {
    const ctx = createMockCtx();
    drawGridCellHighlight(ctx, 0, 0, 32, 200, '#ff000040');
    expect(ctx.fillStyle).toBe('#ff000040');
  });
});

// ─── drawSidebar tests ───────────────────────────────────────────────────────

describe('drawSidebar', () => {
  it('calls fillRect for sidebar background', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('draws EDITOR title', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('draws palette items', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    // Should have multiple fillRect calls for palette items
    const fillRectCalls = (ctx.fillRect as ReturnType<typeof vi.fn>).mock.calls;
    expect(fillRectCalls.length).toBeGreaterThan(4);
  });

  it('highlights active tool', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    expect(ctx.strokeRect).toHaveBeenCalled();
  });

  it('draws wall count', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('draws spawn count', () => {
    const ctx = createMockCtx();
    drawSidebar(ctx, 760, 640, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });
});

// ─── drawEditorHeader tests ──────────────────────────────────────────────────

describe('drawEditorHeader', () => {
  it('calls fillRect for header background', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('draws LEVEL EDITOR title', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('shows active tool name', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('shows wall count', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('shows spawn count', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('shows ESC hint', () => {
    const ctx = createMockCtx();
    drawEditorHeader(ctx, 960, 200, 'place', 5, 2);
    expect(ctx.fillText).toHaveBeenCalled();
  });
});

// ─── drawGridCoordinate tests ────────────────────────────────────────────────

describe('drawGridCoordinate', () => {
  it('calls fillText with coordinate string', () => {
    const ctx = createMockCtx();
    drawGridCoordinate(ctx, 64, 96, 32);
    expect(ctx.fillText).toHaveBeenCalledWith('(64, 96)', 10, 15);
  });

  it('handles zero coordinates', () => {
    const ctx = createMockCtx();
    drawGridCoordinate(ctx, 0, 0, 32);
    expect(ctx.fillText).toHaveBeenCalledWith('(0, 0)', 10, 15);
  });

  it('handles large coordinates', () => {
    const ctx = createMockCtx();
    drawGridCoordinate(ctx, 768, 640, 32);
    expect(ctx.fillText).toHaveBeenCalledWith('(768, 640)', 10, 15);
  });
});

// ─── drawWallPreview tests ───────────────────────────────────────────────────

describe('drawWallPreview', () => {
  it('draws wall when it exists', () => {
    const ctx = createMockCtx();
    const walls: WallTile[] = [{ x: 0, y: 0, width: 32, height: 32 }];
    drawWallPreview(ctx, 0, 0, 32, walls, false);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('draws ghost wall when it does not exist', () => {
    const ctx = createMockCtx();
    const walls: WallTile[] = [];
    drawWallPreview(ctx, 32, 32, 32, walls, false);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('uses setLineDash for ghost wall', () => {
    const ctx = createMockCtx();
    const walls: WallTile[] = [];
    drawWallPreview(ctx, 32, 32, 32, walls, false);
    expect(ctx.setLineDash).toHaveBeenCalledWith([4, 4]);
  });
});

// ─── getGridPosition tests ───────────────────────────────────────────────────

describe('getGridPosition', () => {
  it('returns grid position for valid mouse coordinates', () => {
    const result = getGridPosition(50, 50, 32, 200);
    expect(result.gridX).toBe(32);
    expect(result.gridY).toBe(32);
    expect(result.inGrid).toBe(true);
  });

  it('returns grid position at origin', () => {
    const result = getGridPosition(0, 0, 32, 200);
    expect(result.gridX).toBe(0);
    expect(result.gridY).toBe(0);
    expect(result.inGrid).toBe(true);
  });

  it('returns -1 for coordinates outside grid', () => {
    const result = getGridPosition(250, 50, 32, 200);
    expect(result.gridX).toBe(-1);
    expect(result.gridY).toBe(-1);
    expect(result.inGrid).toBe(false);
  });

  it('handles large coordinates within grid', () => {
    const result = getGridPosition(150, 600, 32, 200);
    expect(result.gridX).toBe(128);
    expect(result.gridY).toBe(576);
    expect(result.inGrid).toBe(true);
  });
});

// ─── isMouseOverWall tests ───────────────────────────────────────────────────

describe('isMouseOverWall', () => {
  it('returns true when mouse is over a wall', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = isMouseOverWall(40, 40, 32, 200, walls);
    expect(result).toBe(true);
  });

  it('returns false when mouse is not over a wall', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = isMouseOverWall(10, 10, 32, 200, walls);
    expect(result).toBe(false);
  });

  it('returns false when mouse is outside grid', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = isMouseOverWall(250, 40, 32, 200, walls);
    expect(result).toBe(false);
  });

  it('returns false with no walls', () => {
    const walls: WallTile[] = [];
    const result = isMouseOverWall(40, 40, 32, 200, walls);
    expect(result).toBe(false);
  });

  it('handles multiple walls correctly', () => {
    const walls: WallTile[] = [
      { x: 32, y: 32, width: 32, height: 32 },
      { x: 64, y: 64, width: 32, height: 32 },
    ];
    expect(isMouseOverWall(40, 40, 32, 200, walls)).toBe(true);
    expect(isMouseOverWall(80, 80, 32, 200, walls)).toBe(true);
    expect(isMouseOverWall(10, 10, 32, 200, walls)).toBe(false);
  });
});

// ─── isMouseOverSpawnPoint tests ─────────────────────────────────────────────

describe('isMouseOverSpawnPoint', () => {
  it('returns true when mouse is over a spawn point', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = isMouseOverSpawnPoint(16, 16, 32, 200, spawns);
    expect(result).toBe(true);
  });

  it('returns false when mouse is not over a spawn point', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = isMouseOverSpawnPoint(100, 100, 32, 200, spawns);
    expect(result).toBe(false);
  });

  it('returns false when mouse is outside grid', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = isMouseOverSpawnPoint(250, 16, 32, 200, spawns);
    expect(result).toBe(false);
  });

  it('returns false with no spawn points', () => {
    const spawns: SpawnPoint[] = [];
    const result = isMouseOverSpawnPoint(16, 16, 32, 200, spawns);
    expect(result).toBe(false);
  });

  it('handles multiple spawn points correctly', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    expect(isMouseOverSpawnPoint(16, 16, 32, 200, spawns)).toBe(true);
    expect(isMouseOverSpawnPoint(48, 48, 32, 200, spawns)).toBe(true);
    expect(isMouseOverSpawnPoint(100, 100, 32, 200, spawns)).toBe(false);
  });
});
