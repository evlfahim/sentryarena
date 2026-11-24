/** Canvas renderer: handles all rendering operations. */

import type { Vec2, Rect, WallTile, SpawnPoint } from './types.js';

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  /** Set canvas dimensions. */
  setSize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.width = width;
    this.height = height;
  }

  /** Clear the entire canvas. */
  clear(color: string = '#0a0a0a'): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  /** Draw a filled rectangle. */
  drawRect(x: number, y: number, width: number, height: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, width, height);
  }

  /** Draw a rectangle outline. */
  drawRectOutline(x: number, y: number, width: number, height: number, color: string, lineWidth: number = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.strokeRect(x, y, width, height);
  }

  /** Draw a filled circle. */
  drawCircle(x: number, y: number, radius: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.fill();
  }

  /** Draw a circle outline. */
  drawCircleOutline(x: number, y: number, radius: number, color: string, lineWidth: number = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.stroke();
  }

  /** Draw a line. */
  drawLine(x1: number, y1: number, x2: number, y2: number, color: string, lineWidth: number = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
  }

  /** Draw a rotated shape (rectangle) at position. */
  drawRotatedRect(x: number, y: number, width: number, height: number, rotation: number, color: string): void {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(rotation);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(-width / 2, -height / 2, width, height);
    this.ctx.restore();
  }

  /** Draw text centered at position. */
  drawText(text: string, x: number, y: number, color: string = '#ffffff', fontSize: number = 16, font: string = 'Arial'): void {
    this.ctx.fillStyle = color;
    this.ctx.font = `${fontSize}px ${font}`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(text, x, y);
  }

  /** Draw text left-aligned at position. */
  drawTextLeft(text: string, x: number, y: number, color: string = '#ffffff', fontSize: number = 16, font: string = 'Arial'): void {
    this.ctx.fillStyle = color;
    this.ctx.font = `${fontSize}px ${font}`;
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(text, x, y);
  }

  /** Draw a grid pattern. */
  drawGrid(cellSize: number, color: string = '#1a1a2e', width: number = 0, height: number = 0): void {
    const w = width || this.width;
    const h = height || this.height;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.5;

    for (let x = 0; x <= w; x += cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, h);
      this.ctx.stroke();
    }

    for (let y = 0; y <= h; y += cellSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(w, y);
      this.ctx.stroke();
    }
  }

  /** Draw wall tiles. */
  drawWalls(walls: WallTile[], color: string = '#4a4a6a'): void {
    for (const wall of walls) {
      this.drawRect(wall.x, wall.y, wall.width, wall.height, color);
      this.drawRectOutline(wall.x, wall.y, wall.width, wall.height, '#5a5a8a', 1);
    }
  }

  /** Draw spawn points. */
  drawSpawnPoints(spawnPoints: SpawnPoint[]): void {
    for (const sp of spawnPoints) {
      const color = sp.type === 'player' ? '#00ff00' : '#ff0000';
      this.drawCircle(sp.x, sp.y, 12, color + '40');
      this.drawCircleOutline(sp.x, sp.y, 12, color, 2);
      this.drawText(sp.type === 'player' ? 'P' : 'E', sp.x, sp.y, color, 12);
    }
  }

  /** Draw a health bar. */
  drawHealthBar(x: number, y: number, width: number, health: number, maxHealth: number, color: string = '#00ff00', bgColor: string = '#333333'): void {
    const ratio = Math.max(0, health / maxHealth);
    this.drawRect(x, y, width, 6, bgColor);
    this.drawRect(x, y, width * ratio, 6, color);
    this.drawRectOutline(x, y, width, 6, '#000000', 1);
  }

  /** Draw a bullet. */
  drawBullet(x: number, y: number, color: string = '#ffff00'): void {
    this.drawCircle(x, y, 3, color);
  }

  /**
   * Batch-draw particles using a single path for performance.
   * Particles are drawn with alpha based on their lifetime ratio.
   */
  drawParticlesBatch(particles: { x: number; y: number; size: number; color: string; alpha: number }[]): void {
    if (particles.length === 0) return;

    // Group by color for fewer state changes
    const byColor = new Map<string, { x: number; y: number; size: number }[]>();

    for (const p of particles) {
      const key = p.color;
      let group = byColor.get(key);
      if (!group) {
        group = [];
        byColor.set(key, group);
      }
      group.push({ x: p.x, y: p.y, size: p.size });
    }

    for (const [color, group] of byColor) {
      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      for (const p of group) {
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      this.ctx.fill();
    }
  }

  /**
   * Draw particles individually (fallback for per-particle alpha).
   * Each particle gets its own draw call with computed alpha.
   */
  drawParticlesIndividual(particles: { x: number; y: number; size: number; color: string; alpha: number }[]): void {
    for (const p of particles) {
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  /** Draw a power-up. */
  drawPowerUp(x: number, y: number, color: string, label: string, lifetime: number, maxLifetime: number): void {
    const pulse = 1 + Math.sin(Date.now() / 200) * 0.15;
    const radius = 10 * pulse;
    this.drawCircle(x, y, radius, color + '80');
    this.drawCircleOutline(x, y, radius, color, 2);
    this.drawText(label, x, y, color, 10);

    // Draw lifetime indicator
    if (lifetime < maxLifetime) {
      const ratio = lifetime / maxLifetime;
      this.drawLine(x - 10, y + 15, x + 10, y + 15, '#333333');
      this.drawLine(x - 10, y + 15, x - 10 + 20 * ratio, y + 15, color);
    }
  }

  /** Draw HUD elements. */
  drawHUD(score: number, health: number, maxHealth: number, time: number): void {
    // Score
    this.drawTextLeft(`Score: ${score}`, 10, 20, '#ffffff', 18);

    // Time
    this.drawTextLeft(`Time: ${Math.floor(time)}s`, 10, 45, '#aaaaaa', 14);

    // Health bar
    this.drawHealthBar(10, 60, 200, health, maxHealth, '#00ff00', '#333333');
    this.drawTextLeft(`HP: ${health}/${maxHealth}`, 215, 63, '#ffffff', 12);
  }

  /** Draw a menu screen. */
  drawMenu(title: string, subtitle: string, options: string[]): void {
    // Background
    this.clear('#0a0a0a');

    // Title
    this.drawText(title, this.width / 2, this.height / 3, '#00ffff', 48);

    // Subtitle
    this.drawText(subtitle, this.width / 2, this.height / 3 + 50, '#aaaaaa', 18);

    // Options
    options.forEach((option, index) => {
      const y = this.height / 2 + index * 50;
      const color = index === 0 ? '#00ffff' : '#888888';
      this.drawText(option, this.width / 2, y, color, 24);
    });
  }

  /** Draw game over screen. */
  drawGameOver(score: number, highScore: number, time: number): void {
    this.clear('#0a0a0a');

    this.drawText('GAME OVER', this.width / 2, this.height / 3, '#ff4444', 48);
    this.drawText(`Score: ${score}`, this.width / 2, this.height / 2 - 30, '#ffffff', 24);
    this.drawText(`High Score: ${highScore}`, this.width / 2, this.height / 2, '#ffff00', 20);
    this.drawText(`Time: ${Math.floor(time)}s`, this.width / 2, this.height / 2 + 30, '#aaaaaa', 18);
    this.drawText('Press SPACE to restart', this.width / 2, this.height / 2 + 80, '#00ffff', 16);
  }

  /** Draw the high scores leaderboard. */
  drawHighScores(scores: { score: number; date: string; difficulty: number; duration: number }[], currentScore: number): void {
    const listY = 100;
    const lineHeight = 22;
    const maxEntries = 10;

    this.drawText('HIGH SCORES', this.width / 2, listY - 30, '#ffff00', 28);

    for (let i = 0; i < maxEntries; i++) {
      const y = listY + i * lineHeight;
      if (i < scores.length) {
        const entry = scores[i];
        const isNew = entry.score === currentScore;
        const color = isNew ? '#00ff00' : (i === 0 ? '#ffff00' : '#cccccc');
        this.drawTextLeft(`${i + 1}. ${entry.score}`, 10, y, color, 14);
        this.drawTextLeft(`  ${Math.floor(entry.duration)}s`, this.width / 2, y, '#888888', 12);
      } else {
        this.drawTextLeft(`  ---`, 10, y, '#444444', 14);
      }
    }

    this.drawText('Press SPACE to restart', this.width / 2, this.height - 40, '#00ffff', 16);
  }

  /** Draw a minimap. */
  drawMinimap(x: number, y: number, width: number, height: number, entities: Vec2[], walls: Rect[], playerPos: Vec2, scale: number = 0.2): void {
    this.drawRect(x, y, width, height, '#00000080');
    this.drawRectOutline(x, y, width, height, '#444444', 1);

    // Draw walls
    for (const wall of walls) {
      this.drawRect(
        x + wall.x * scale,
        y + wall.y * scale,
        wall.width * scale,
        wall.height * scale,
        '#4a4a6a'
      );
    }

    // Draw entities
    for (const entity of entities) {
      this.drawCircle(
        x + entity.x * scale,
        y + entity.y * scale,
        2,
        '#ff0000'
      );
    }

    // Draw player
    this.drawCircle(
      x + playerPos.x * scale,
      y + playerPos.y * scale,
      3,
      '#00ff00'
    );
  }

  /** Draw a loading screen. */
  drawLoading(progress: number, message: string): void {
    this.clear('#0a0a0a');
    this.drawText(message, this.width / 2, this.height / 2 - 20, '#ffffff', 24);

    // Progress bar
    const barWidth = 300;
    const barHeight = 20;
    const barX = this.width / 2 - barWidth / 2;
    const barY = this.height / 2 + 20;

    this.drawRect(barX, barY, barWidth, barHeight, '#333333');
    this.drawRect(barX, barY, barWidth * progress, barHeight, '#00ffff');
    this.drawRectOutline(barX, barY, barWidth, barHeight, '#00ffff', 1);
  }

  // ─── Editor rendering ──────────────────────────────────────────────────

  /** Draw the editor grid background. */
  drawEditorGrid(
    drawWidth: number,
    drawHeight: number,
    tileSize: number,
    color: string = '#1a1a2e'
  ): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.5;

    for (let x = 0; x <= drawWidth; x += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, drawHeight);
      this.ctx.stroke();
    }

    for (let y = 0; y <= drawHeight; y += tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(drawWidth, y);
      this.ctx.stroke();
    }
  }

  /** Draw a highlighted grid cell. */
  drawGridCellHighlight(
    x: number,
    y: number,
    tileSize: number,
    color: string = '#00ffff40'
  ): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, tileSize, tileSize);
    this.ctx.strokeStyle = color.replace('40', '80');
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
  }

  /** Draw the editor sidebar (palette panel). */
  drawSidebar(
    sidebarX: number,
    sidebarWidth: number,
    canvasHeight: number,
    activeTool: string,
    wallCount: number,
    spawnCount: number,
    paletteItemSize: number = 40,
    paletteGap: number = 8,
    palettePadding: number = 12
  ): void {
    // Sidebar background
    this.ctx.fillStyle = '#111122';
    this.ctx.fillRect(sidebarX, 0, sidebarWidth, canvasHeight);

    // Title
    this.ctx.fillStyle = '#00ffff';
    this.ctx.font = 'bold 16px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('EDITOR', sidebarX + palettePadding, palettePadding);

    this.ctx.fillStyle = '#8888aa';
    this.ctx.font = '11px Arial';
    this.ctx.fillText('Tile Palette', sidebarX + palettePadding, palettePadding + 22);

    // Draw palette items
    const startY = palettePadding + 40;
    const itemHeight = paletteItemSize + 34;

    const tools = [
      { id: 'place', label: 'Place Wall', key: '1', color: '#4a4a6a', icon: '■' },
      { id: 'erase', label: 'Erase Wall', key: '2', color: '#ff4444', icon: '✕' },
      { id: 'setPlayer', label: 'Player Spawn', key: '3', color: '#00ff00', icon: 'P' },
      { id: 'setEnemy', label: 'Enemy Spawn', key: '4', color: '#ff0000', icon: 'E' },
    ];

    for (let i = 0; i < tools.length; i++) {
      const tool = tools[i];
      const x = sidebarX + palettePadding;
      const y = startY + i * (itemHeight + paletteGap);
      const isActive = activeTool === tool.id;

      // Background
      this.ctx.fillStyle = isActive ? '#222244' : '#1a1a2e';
      this.ctx.fillRect(x, y, paletteItemSize, paletteItemSize);

      // Border
      this.ctx.strokeStyle = isActive ? '#00ffff' : '#333355';
      this.ctx.lineWidth = isActive ? 2 : 1;
      this.ctx.strokeRect(x + 0.5, y + 0.5, paletteItemSize - 1, paletteItemSize - 1);

      // Icon
      const iconSize = paletteItemSize * 0.5;
      const iconX = x + (paletteItemSize - iconSize) / 2;
      const iconY = y + (paletteItemSize - iconSize) / 2;

      if (tool.label === 'Place Wall') {
        this.ctx.fillStyle = tool.color;
        this.ctx.fillRect(iconX, iconY, iconSize, iconSize);
        this.ctx.strokeStyle = '#5a5a8a';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(iconX, iconY, iconSize, iconSize);
      } else if (tool.label === 'Erase Wall') {
        this.ctx.strokeStyle = tool.color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(iconX + 4, iconY + 4);
        this.ctx.lineTo(iconX + iconSize - 4, iconY + iconSize - 4);
        this.ctx.moveTo(iconX + iconSize - 4, iconY + 4);
        this.ctx.lineTo(iconX + 4, iconY + iconSize - 4);
        this.ctx.stroke();
      } else {
        const color = tool.color;
        this.ctx.fillStyle = color + '40';
        this.ctx.beginPath();
        this.ctx.arc(x + paletteItemSize / 2, y + paletteItemSize / 2, iconSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(x + paletteItemSize / 2, y + paletteItemSize / 2, iconSize / 2, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.fillStyle = color;
        this.ctx.font = `bold ${iconSize * 0.6}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(tool.icon, x + paletteItemSize / 2, y + paletteItemSize / 2);
      }

      // Label
      this.ctx.fillStyle = '#cccccc';
      this.ctx.font = '11px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(tool.label, x + paletteItemSize / 2, y + paletteItemSize + 4);

      // Key hint
      this.ctx.fillStyle = '#666688';
      this.ctx.font = '10px Arial';
      this.ctx.fillText(`[${tool.key}]`, x + paletteItemSize / 2, y + paletteItemSize + 18);
    }

    // Divider
    const dividerY = startY + tools.length * (itemHeight + paletteGap) + 10;
    this.ctx.strokeStyle = '#333355';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(sidebarX + palettePadding, dividerY);
    this.ctx.lineTo(sidebarX + sidebarWidth - palettePadding, dividerY);
    this.ctx.stroke();

    // Level info
    this.ctx.fillStyle = '#8888aa';
    this.ctx.font = '11px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Level Info', sidebarX + palettePadding, dividerY + 10);

    this.ctx.fillStyle = '#cccccc';
    this.ctx.font = '12px Arial';
    this.ctx.fillText(`Walls: ${wallCount}`, sidebarX + palettePadding, dividerY + 30);
    this.ctx.fillText(`Spawns: ${spawnCount}`, sidebarX + palettePadding, dividerY + 50);

    // Divider
    const infoDividerY = dividerY + 75;
    this.ctx.strokeStyle = '#333355';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(sidebarX + palettePadding, infoDividerY);
    this.ctx.lineTo(sidebarX + sidebarWidth - palettePadding, infoDividerY);
    this.ctx.stroke();

    // Controls
    this.ctx.fillStyle = '#8888aa';
    this.ctx.font = '11px Arial';
    this.ctx.fillText('Controls', sidebarX + palettePadding, infoDividerY + 10);

    this.ctx.fillStyle = '#666688';
    this.ctx.font = '11px Arial';
    const controls = [
      'LMB: Place/Erase',
      'ESC: Back to menu',
    ];
    controls.forEach((control, i) => {
      this.ctx.fillText(control, sidebarX + palettePadding, infoDividerY + 30 + i * 18);
    });
  }

  /** Draw the editor header bar. */
  drawEditorHeader(
    drawWidth: number,
    activeTool: string,
    wallCount: number,
    spawnCount: number
  ): void {
    const headerHeight = 40;

    // Header background
    this.ctx.fillStyle = '#0d0d1a';
    this.ctx.fillRect(0, 0, drawWidth, headerHeight);

    // Header line
    this.ctx.strokeStyle = '#222244';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(0, headerHeight);
    this.ctx.lineTo(drawWidth, headerHeight);
    this.ctx.stroke();

    // Title
    this.ctx.fillStyle = '#00ffff';
    this.ctx.font = 'bold 14px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('LEVEL EDITOR', 10, headerHeight / 2);

    // Active tool
    const toolColors: Record<string, string> = {
      place: '#4a4a6a',
      erase: '#ff4444',
      setPlayer: '#00ff00',
      setEnemy: '#ff0000',
    };
    const toolLabels: Record<string, string> = {
      place: 'Place Wall',
      erase: 'Erase Wall',
      setPlayer: 'Player Spawn',
      setEnemy: 'Enemy Spawn',
    };
    this.ctx.fillStyle = toolColors[activeTool] || '#ffffff';
    this.ctx.font = '12px Arial';
    this.ctx.fillText(`Tool: ${toolLabels[activeTool] || activeTool}`, 150, headerHeight / 2);

    // Stats
    this.ctx.fillStyle = '#666688';
    this.ctx.font = '12px Arial';
    this.ctx.fillText(`Walls: ${wallCount}  |  Spawns: ${spawnCount}`, drawWidth - 200, headerHeight / 2);

    // Back hint
    this.ctx.fillStyle = '#666688';
    this.ctx.font = '11px Arial';
    this.ctx.textAlign = 'right';
    this.ctx.fillText('[ESC] Back to Menu', drawWidth - 10, headerHeight / 2);
  }

  /** Draw a wall tile (with optional hover highlight). */
  drawWallTile(x: number, y: number, tileSize: number, isHovered: boolean = false): void {
    this.ctx.fillStyle = isHovered ? '#6a6a9a' : '#4a4a6a';
    this.ctx.fillRect(x, y, tileSize, tileSize);
    this.ctx.strokeStyle = isHovered ? '#8a8aba' : '#5a5a8a';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, tileSize, tileSize);
  }

  /** Draw a ghost wall preview (dashed outline). */
  drawGhostWall(x: number, y: number, tileSize: number): void {
    this.ctx.fillStyle = '#4a4a6a30';
    this.ctx.fillRect(x, y, tileSize, tileSize);
    this.ctx.strokeStyle = '#4a4a6a';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 4]);
    this.ctx.strokeRect(x, y, tileSize, tileSize);
    this.ctx.setLineDash([]);
  }

  /** Draw a spawn point preview (ghost or existing). */
  drawSpawnPointPreview(
    x: number,
    y: number,
    tileSize: number,
    type: 'player' | 'enemy' | null,
    isHovered: boolean
  ): void {
    const color = type === 'player' ? '#00ff00' : type === 'enemy' ? '#ff0000' : '#888888';
    const cx = x + tileSize / 2;
    const cy = y + tileSize / 2;

    if (type) {
      // Existing spawn point
      this.ctx.fillStyle = color + '40';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, tileSize / 2 - 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, tileSize / 2 - 2, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.fillStyle = color;
      this.ctx.font = 'bold 14px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(type === 'player' ? 'P' : 'E', cx, cy);
    } else if (isHovered) {
      // Ghost preview
      this.ctx.fillStyle = color + '20';
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, tileSize / 2 - 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = color + '80';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([3, 3]);
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, tileSize / 2 - 2, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }
  }

  /** Draw grid coordinate display. */
  drawGridCoordinate(x: number, y: number): void {
    this.ctx.fillStyle = '#444466';
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'bottom';
    this.ctx.fillText(`(${x}, ${y})`, 10, 15);
  }

  /** Draw the level selector menu. */
  drawLevelSelector(
    levels: { id: string; name: string; wallCount: number; spawnCount: number; modified: string }[],
    selectedIndex: number
  ): void {
    this.clear('#0a0a0a');

    // Title
    this.drawText('SELECT LEVEL', this.width / 2, 60, '#00ffff', 36);
    this.drawText('Choose a level to play', this.width / 2, 100, '#aaaaaa', 16);

    // Level list
    const listY = 140;
    const lineHeight = 50;
    const maxVisible = 8;

    for (let i = 0; i < maxVisible && i < levels.length; i++) {
      const idx = i + selectedIndex;
      if (idx >= levels.length) break;
      const entry = levels[idx];
      const y = listY + i * lineHeight;
      const isSelected = idx === selectedIndex;

      // Background
      if (isSelected) {
        this.ctx.fillStyle = '#00ffff15';
        this.ctx.fillRect(20, y - 10, this.width - 40, lineHeight - 10);
        this.ctx.strokeStyle = '#00ffff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(20, y - 10, this.width - 40, lineHeight - 10);
      }

      // Name
      this.drawTextLeft(
        `${isSelected ? '► ' : '  '}${entry.name}`,
        30,
        y + 5,
        isSelected ? '#00ffff' : '#cccccc',
        18
      );

      // Stats
      this.drawTextLeft(
        `  Walls: ${entry.wallCount}  |  Spawns: ${entry.spawnCount}`,
        30,
        y + 28,
        '#666688',
        12
      );
    }

    // Navigation hints
    this.drawText('↑↓ Navigate  |  ENTER Play  |  E Editor  |  ESC Main Menu', this.width / 2, this.height - 40, '#00ffff', 14);
  }
}
