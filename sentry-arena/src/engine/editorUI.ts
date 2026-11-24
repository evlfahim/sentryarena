/** Level editor UI: tile palette, grid rendering, and visual feedback. */

import type { WallTile, SpawnPoint } from './types.js';

// ─── Editor UI configuration ─────────────────────────────────────────────────

export const EDITOR_CONFIG = {
  sidebarWidth: 200,
  paletteItemSize: 40,
  paletteGap: 8,
  palettePadding: 12,
  headerHeight: 40,
  cellHighlightSize: 4,
  gridColor: '#1a1a2e',
  gridColorHighlight: '#2a2a4e',
  wallColor: '#4a4a6a',
  wallColorHover: '#6a6a9a',
  playerSpawnColor: '#00ff00',
  enemySpawnColor: '#ff0000',
  paletteBg: '#111122',
  paletteBorder: '#333355',
  textColor: '#cccccc',
  accentColor: '#00ffff',
  sectionTitleColor: '#8888aa',
  infoColor: '#666688',
};

// ─── Editor tool types ───────────────────────────────────────────────────────

export type EditorTool = 'place' | 'erase' | 'setPlayer' | 'setEnemy';

export interface EditorToolInfo {
  id: EditorTool;
  label: string;
  key: string;
  color: string;
  icon: string;
  description: string;
}

export const EDITOR_TOOLS: EditorToolInfo[] = [
  { id: 'place', label: 'Place Wall', key: '1', color: '#4a4a6a', icon: '■', description: 'Click to place a wall tile' },
  { id: 'erase', label: 'Erase Wall', key: '2', color: '#ff4444', icon: '✕', description: 'Click to remove a wall tile' },
  { id: 'setPlayer', label: 'Player Spawn', key: '3', color: '#00ff00', icon: 'P', description: 'Click to set player spawn point' },
  { id: 'setEnemy', label: 'Enemy Spawn', key: '4', color: '#ff0000', icon: 'E', description: 'Click to set enemy spawn point' },
];

// ─── Palette item rendering helpers ──────────────────────────────────────────

export function drawPaletteItem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  label: string,
  _icon: string,
  isActive: boolean,
  borderColor: string = '#333355'
): void {
  // Background
  ctx.fillStyle = isActive ? '#222244' : '#1a1a2e';
  ctx.fillRect(x, y, size, size);

  // Border
  ctx.strokeStyle = isActive ? '#00ffff' : borderColor;
  ctx.lineWidth = isActive ? 2 : 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

  // Icon (tile preview)
  const iconSize = size * 0.5;
  const iconX = x + (size - iconSize) / 2;
  const iconY = y + (size - iconSize) / 2;

  if (label === 'Place Wall') {
    ctx.fillStyle = color;
    ctx.fillRect(iconX, iconY, iconSize, iconSize);
    ctx.strokeStyle = '#5a5a8a';
    ctx.lineWidth = 1;
    ctx.strokeRect(iconX, iconY, iconSize, iconSize);
  } else if (label === 'Erase Wall') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(iconX + 4, iconY + 4);
    ctx.lineTo(iconX + iconSize - 4, iconY + iconSize - 4);
    ctx.moveTo(iconX + iconSize - 4, iconY + 4);
    ctx.lineTo(iconX + 4, iconY + iconSize - 4);
    ctx.stroke();
  } else if (label === 'Player Spawn') {
    ctx.fillStyle = color + '40';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, iconSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, iconSize / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `bold ${iconSize * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', x + size / 2, y + size / 2);
  } else if (label === 'Enemy Spawn') {
    ctx.fillStyle = color + '40';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, iconSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, iconSize / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `bold ${iconSize * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', x + size / 2, y + size / 2);
  }

  // Label below
  ctx.fillStyle = '#cccccc';
  ctx.font = '11px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + size / 2, y + size + 4);

  // Key hint
  ctx.fillStyle = '#666688';
  ctx.font = '10px Arial';
  ctx.fillText(`[${label === 'Place Wall' ? '1' : label === 'Erase Wall' ? '2' : label === 'Player Spawn' ? '3' : '4'}]`, x + size / 2, y + size + 18);
}

// ─── Grid rendering helpers ──────────────────────────────────────────────────

export function drawEditorGrid(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  tileSize: number,
  sidebarWidth: number,
  gridColor: string = '#1a1a2e'
): void {
  const drawWidth = canvasWidth - sidebarWidth;

  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;

  for (let x = 0; x <= drawWidth; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvasHeight);
    ctx.stroke();
  }

  for (let y = 0; y <= canvasHeight; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(drawWidth, y);
    ctx.stroke();
  }
}

export function drawGridCellHighlight(
  ctx: CanvasRenderingContext2D,
  gridX: number,
  gridY: number,
  tileSize: number,
  _sidebarWidth: number,
  color: string = '#00ffff40'
): void {
  ctx.fillStyle = color;
  ctx.fillRect(gridX, gridY, tileSize, tileSize);
  ctx.strokeStyle = color.replace('40', '80');
  ctx.lineWidth = 2;
  ctx.strokeRect(gridX + 1, gridY + 1, tileSize - 2, tileSize - 2);
}

// ─── Sidebar rendering helpers ───────────────────────────────────────────────

export function drawSidebar(
  ctx: CanvasRenderingContext2D,
  sidebarWidth: number,
  canvasHeight: number,
  activeTool: EditorTool,
  wallCount: number,
  spawnCount: number,
  paletteItemSize: number = EDITOR_CONFIG.paletteItemSize,
  paletteGap: number = EDITOR_CONFIG.paletteGap,
  palettePadding: number = EDITOR_CONFIG.palettePadding
): void {
  // Background
  ctx.fillStyle = EDITOR_CONFIG.paletteBg;
  ctx.fillRect(sidebarWidth, 0, 4, canvasHeight);

  // Title
  ctx.fillStyle = EDITOR_CONFIG.accentColor;
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('EDITOR', sidebarWidth + palettePadding, palettePadding);

  ctx.fillStyle = EDITOR_CONFIG.sectionTitleColor;
  ctx.font = '11px Arial';
  ctx.fillText('Tile Palette', sidebarWidth + palettePadding, palettePadding + 22);

  // Draw palette items
  const startY = palettePadding + 40;
  const itemWidth = paletteItemSize;
  const itemHeight = paletteItemSize + 34; // icon + label + key hint

  for (let i = 0; i < EDITOR_TOOLS.length; i++) {
    const tool = EDITOR_TOOLS[i];
    const x = sidebarWidth + palettePadding;
    const y = startY + i * (itemHeight + paletteGap);

    drawPaletteItem(
      ctx,
      x,
      y,
      itemWidth,
      tool.color,
      tool.label,
      tool.icon,
      activeTool === tool.id
    );
  }

  // Divider
  const dividerY = startY + EDITOR_TOOLS.length * (itemHeight + paletteGap) + 10;
  ctx.strokeStyle = EDITOR_CONFIG.paletteBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sidebarWidth + palettePadding, dividerY);
  ctx.lineTo(sidebarWidth + sidebarWidth - palettePadding, dividerY);
  ctx.stroke();

  // Level info section
  ctx.fillStyle = EDITOR_CONFIG.sectionTitleColor;
  ctx.font = '11px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('Level Info', sidebarWidth + palettePadding, dividerY + 10);

  ctx.fillStyle = EDITOR_CONFIG.textColor;
  ctx.font = '12px Arial';
  ctx.fillText(`Walls: ${wallCount}`, sidebarWidth + palettePadding, dividerY + 30);
  ctx.fillText(`Spawns: ${spawnCount}`, sidebarWidth + palettePadding, dividerY + 50);

  // Divider
  const infoDividerY = dividerY + 75;
  ctx.strokeStyle = EDITOR_CONFIG.paletteBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sidebarWidth + palettePadding, infoDividerY);
  ctx.lineTo(sidebarWidth + sidebarWidth - palettePadding, infoDividerY);
  ctx.stroke();

  // Controls section
  ctx.fillStyle = EDITOR_CONFIG.sectionTitleColor;
  ctx.font = '11px Arial';
  ctx.fillText('Controls', sidebarWidth + palettePadding, infoDividerY + 10);

  ctx.fillStyle = EDITOR_CONFIG.infoColor;
  ctx.font = '11px Arial';
  const controls = [
    'LMB: Place/Erase',
    'RMB: Pan view',
    'ESC: Back to menu',
  ];
  controls.forEach((control, i) => {
    ctx.fillText(control, sidebarWidth + palettePadding, infoDividerY + 30 + i * 18);
  });
}

// ─── Header rendering helpers ────────────────────────────────────────────────

export function drawEditorHeader(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  sidebarWidth: number,
  activeTool: EditorTool,
  wallCount: number,
  spawnCount: number
): void {
  const drawWidth = canvasWidth - sidebarWidth;

  // Header background
  ctx.fillStyle = '#0d0d1a';
  ctx.fillRect(0, 0, drawWidth, EDITOR_CONFIG.headerHeight);

  // Header line
  ctx.strokeStyle = '#222244';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, EDITOR_CONFIG.headerHeight);
  ctx.lineTo(drawWidth, EDITOR_CONFIG.headerHeight);
  ctx.stroke();

  // Title
  ctx.fillStyle = EDITOR_CONFIG.accentColor;
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LEVEL EDITOR', 10, EDITOR_CONFIG.headerHeight / 2);

  // Active tool
  const toolInfo = EDITOR_TOOLS.find(t => t.id === activeTool);
  if (toolInfo) {
    ctx.fillStyle = toolInfo.color;
    ctx.font = '12px Arial';
    ctx.fillText(`Tool: ${toolInfo.label}`, 150, EDITOR_CONFIG.headerHeight / 2);
  }

  // Stats
  ctx.fillStyle = EDITOR_CONFIG.infoColor;
  ctx.font = '12px Arial';
  ctx.fillText(`Walls: ${wallCount}  |  Spawns: ${spawnCount}`, drawWidth - 200, EDITOR_CONFIG.headerHeight / 2);

  // Back button hint
  ctx.fillStyle = '#666688';
  ctx.font = '11px Arial';
  ctx.textAlign = 'right';
  ctx.fillText('[ESC] Back to Menu', drawWidth - 10, EDITOR_CONFIG.headerHeight / 2);
}

// ─── Coordinate display helper ───────────────────────────────────────────────

export function drawGridCoordinate(
  ctx: CanvasRenderingContext2D,
  gridX: number,
  gridY: number,
  _tileSize: number
): void {
  ctx.fillStyle = '#444466';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`(${gridX}, ${gridY})`, 10, 15);
}

// ─── Wall preview helper ─────────────────────────────────────────────────────

export function drawWallPreview(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  walls: WallTile[],
  _isHoveringWall: boolean
): void {
  const existing = walls.find(w => w.x === x && w.y === y);

  if (existing) {
    // Wall exists - show with border
    ctx.fillStyle = EDITOR_CONFIG.wallColor;
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.strokeStyle = '#5a5a8a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, tileSize, tileSize);
  } else {
    // No wall - show ghost preview
    ctx.fillStyle = '#4a4a6a30';
    ctx.fillRect(x, y, tileSize, tileSize);
    ctx.strokeStyle = '#4a4a6a';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x, y, tileSize, tileSize);
    ctx.setLineDash([]);
  }
}

// ─── Spawn point preview helper ──────────────────────────────────────────────

export function drawSpawnPointPreview(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  spawnPoints: SpawnPoint[],
  tool: EditorTool
): void {
  const existing = spawnPoints.find(sp =>
    Math.abs(sp.x - (x + tileSize / 2)) < tileSize / 2 &&
    Math.abs(sp.y - (y + tileSize / 2)) < tileSize / 2
  );

  if (existing) {
    // Existing spawn point
    const color = existing.type === 'player' ? EDITOR_CONFIG.playerSpawnColor : EDITOR_CONFIG.enemySpawnColor;
    ctx.fillStyle = color + '40';
    ctx.beginPath();
    ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(existing.type === 'player' ? 'P' : 'E', x + tileSize / 2, y + tileSize / 2);
  } else if (tool === 'setPlayer' || tool === 'setEnemy') {
    // Ghost preview
    const color = tool === 'setPlayer' ? EDITOR_CONFIG.playerSpawnColor : EDITOR_CONFIG.enemySpawnColor;
    ctx.fillStyle = color + '20';
    ctx.beginPath();
    ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color + '80';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(x + tileSize / 2, y + tileSize / 2, tileSize / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ─── Utility: get grid position from mouse ───────────────────────────────────

export function getGridPosition(
  mouseX: number,
  mouseY: number,
  tileSize: number,
  sidebarWidth: number
): { gridX: number; gridY: number; inGrid: boolean } {
  const inGrid = mouseX < sidebarWidth;
  const gridX = inGrid ? Math.floor(mouseX / tileSize) * tileSize : -1;
  const gridY = inGrid ? Math.floor(mouseY / tileSize) * tileSize : -1;
  return { gridX, gridY, inGrid };
}

// ─── Utility: check if mouse is over a wall ──────────────────────────────────

export function isMouseOverWall(
  mouseX: number,
  mouseY: number,
  tileSize: number,
  sidebarWidth: number,
  walls: WallTile[]
): boolean {
  if (mouseX >= sidebarWidth) return false;
  const gridX = Math.floor(mouseX / tileSize) * tileSize;
  const gridY = Math.floor(mouseY / tileSize) * tileSize;
  return walls.some(w => w.x === gridX && w.y === gridY);
}

// ─── Utility: check if mouse is over a spawn point ───────────────────────────

export function isMouseOverSpawnPoint(
  mouseX: number,
  mouseY: number,
  tileSize: number,
  sidebarWidth: number,
  spawnPoints: SpawnPoint[]
): boolean {
  if (mouseX >= sidebarWidth) return false;
  const centerX = Math.floor(mouseX / tileSize) * tileSize + tileSize / 2;
  const centerY = Math.floor(mouseY / tileSize) * tileSize + tileSize / 2;
  return spawnPoints.some(sp =>
    Math.abs(sp.x - centerX) < tileSize / 2 &&
    Math.abs(sp.y - centerY) < tileSize / 2
  );
}
