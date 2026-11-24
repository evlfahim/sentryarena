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
}
