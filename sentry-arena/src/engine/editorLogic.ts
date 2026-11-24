/** Level editor logic: tile placement, spawn point management, save/load, and validation. */

import type { WallTile, SpawnPoint } from './types.js';

// ─── Editor state ────────────────────────────────────────────────────────────

export interface EditorState {
  walls: WallTile[];
  spawnPoints: SpawnPoint[];
  levelName: string;
  gridSize: { width: number; height: number };
  tileSize: number;
  modified: boolean;
}

export interface EditorLevelJSON {
  version: number;
  levelName: string;
  gridSize: { width: number; height: number };
  tileSize: number;
  walls: { x: number; y: number; width: number; height: number }[];
  spawnPoints: { x: number; y: number; type: 'player' | 'enemy' }[];
}

const LEVEL_VERSION = 1;

// ─── Default editor state ────────────────────────────────────────────────────

export function createDefaultEditorState(
  gridSizeWidth: number = 30,
  gridSizeHeight: number = 20,
  tileSize: number = 32
): EditorState {
  return {
    walls: [],
    spawnPoints: [],
    levelName: 'Untitled Level',
    gridSize: { width: gridSizeWidth, height: gridSizeHeight },
    tileSize,
    modified: false,
  };
}

// ─── Wall operations ─────────────────────────────────────────────────────────

/** Place a wall tile at the given grid position. Returns true if placed. */
export function placeWall(
  walls: WallTile[],
  gridX: number,
  gridY: number,
  tileSize: number
): boolean {
  // Check if wall already exists at this position
  if (walls.some(w => w.x === gridX && w.y === gridY)) {
    return false;
  }

  walls.push({
    x: gridX,
    y: gridY,
    width: tileSize,
    height: tileSize,
  });
  return true;
}

/** Remove a wall tile at the given grid position. Returns true if removed. */
export function eraseWall(
  walls: WallTile[],
  gridX: number,
  gridY: number
): boolean {
  const idx = walls.findIndex(w => w.x === gridX && w.y === gridY);
  if (idx === -1) {
    return false;
  }
  walls.splice(idx, 1);
  return true;
}

/** Remove all walls. */
export function clearWalls(walls: WallTile[]): void {
  walls.length = 0;
}

/** Count wall tiles. */
export function countWalls(walls: WallTile[]): number {
  return walls.length;
}

/** Check if a wall exists at the given grid position. */
export function wallExists(walls: WallTile[], gridX: number, gridY: number): boolean {
  return walls.some(w => w.x === gridX && w.y === gridY);
}

/** Get all unique wall positions as a Set of "x,y" strings for fast lookup. */
export function getWallSet(walls: WallTile[]): Set<string> {
  const set = new Set<string>();
  for (const w of walls) {
    set.add(`${w.x},${w.y}`);
  }
  return set;
}

// ─── Spawn point operations ──────────────────────────────────────────────────

/** Set a player spawn point at the given grid position. Returns the new spawn point. */
export function setPlayerSpawn(
  spawnPoints: SpawnPoint[],
  gridX: number,
  gridY: number
): SpawnPoint {
  // Remove any existing player spawn
  const idx = spawnPoints.findIndex(sp => sp.type === 'player');
  if (idx !== -1) {
    spawnPoints.splice(idx, 1);
  }

  const spawn: SpawnPoint = {
    x: gridX + 16, // center of tile
    y: gridY + 16,
    type: 'player',
  };
  spawnPoints.push(spawn);
  return spawn;
}

/** Set an enemy spawn point at the given grid position. Returns the new spawn point. */
export function setEnemySpawn(
  spawnPoints: SpawnPoint[],
  gridX: number,
  gridY: number
): SpawnPoint {
  // Remove any existing enemy spawn
  const idx = spawnPoints.findIndex(sp => sp.type === 'enemy');
  if (idx !== -1) {
    spawnPoints.splice(idx, 1);
  }

  const spawn: SpawnPoint = {
    x: gridX + 16,
    y: gridY + 16,
    type: 'enemy',
  };
  spawnPoints.push(spawn);
  return spawn;
}

/** Remove a spawn point by type. Returns true if removed. */
export function removeSpawnPoint(
  spawnPoints: SpawnPoint[],
  type: 'player' | 'enemy'
): boolean {
  const idx = spawnPoints.findIndex(sp => sp.type === type);
  if (idx === -1) {
    return false;
  }
  spawnPoints.splice(idx, 1);
  return true;
}

/** Get the player spawn point, or null if not set. */
export function getPlayerSpawn(spawnPoints: SpawnPoint[]): SpawnPoint | null {
  return spawnPoints.find(sp => sp.type === 'player') ?? null;
}

/** Get all enemy spawn points. */
export function getEnemySpawns(spawnPoints: SpawnPoint[]): SpawnPoint[] {
  return spawnPoints.filter(sp => sp.type === 'enemy');
}

/** Count spawn points. */
export function countSpawnPoints(spawnPoints: SpawnPoint[]): number {
  return spawnPoints.length;
}

/** Check if a spawn point exists at the given grid position. */
export function spawnPointExists(
  spawnPoints: SpawnPoint[],
  gridX: number,
  gridY: number
): boolean {
  return spawnPoints.some(
    sp =>
      Math.abs(sp.x - (gridX + 16)) < 16 &&
      Math.abs(sp.y - (gridY + 16)) < 16
  );
}

/** Get the spawn point at the given grid position, or null. */
export function getSpawnPointAt(
  spawnPoints: SpawnPoint[],
  gridX: number,
  gridY: number
): SpawnPoint | null {
  return (
    spawnPoints.find(
      sp =>
        Math.abs(sp.x - (gridX + 16)) < 16 &&
        Math.abs(sp.y - (gridY + 16)) < 16
    ) ?? null
  );
}

/** Clear all spawn points. */
export function clearSpawnPoints(spawnPoints: SpawnPoint[]): void {
  spawnPoints.length = 0;
}

// ─── Level save / load ───────────────────────────────────────────────────────

/** Serialize the current level state to a JSON string. */
export function saveLevel(
  walls: WallTile[],
  spawnPoints: SpawnPoint[],
  levelName: string,
  gridSize: { width: number; height: number },
  tileSize: number
): string {
  const data: EditorLevelJSON = {
    version: LEVEL_VERSION,
    levelName,
    gridSize,
    tileSize,
    walls: walls.map(w => ({ x: w.x, y: w.y, width: w.width, height: w.height })),
    spawnPoints: spawnPoints.map(sp => ({
      x: sp.x,
      y: sp.y,
      type: sp.type,
    })),
  };
  return JSON.stringify(data, null, 2);
}

/** Parse a JSON string into an EditorLevelJSON. Returns null on parse error. */
export function parseLevelJSON(json: string): EditorLevelJSON | null {
  try {
    const data = JSON.parse(json) as EditorLevelJSON;

    // Validate version
    if (typeof data.version !== 'number' || data.version < 1) {
      return null;
    }

    // Validate required fields
    if (!Array.isArray(data.walls) || !Array.isArray(data.spawnPoints)) {
      return null;
    }

    if (typeof data.levelName !== 'string') {
      return null;
    }

    if (
      typeof data.gridSize !== 'object' ||
      typeof data.gridSize.width !== 'number' ||
      typeof data.gridSize.height !== 'number'
    ) {
      return null;
    }

    if (typeof data.tileSize !== 'number') {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

/** Load walls and spawn points from a parsed EditorLevelJSON. Returns the loaded data. */
export function loadLevelFromJSON(
  walls: WallTile[],
  spawnPoints: SpawnPoint[],
  jsonData: EditorLevelJSON
): void {
  walls.length = 0;
  spawnPoints.length = 0;

  for (const w of jsonData.walls) {
    walls.push({ x: w.x, y: w.y, width: w.width, height: w.height });
  }

  for (const sp of jsonData.spawnPoints) {
    spawnPoints.push({ x: sp.x, y: sp.y, type: sp.type });
  }
}

/** Load a level from a JSON string. Returns null on error. */
export function loadLevel(
  walls: WallTile[],
  spawnPoints: SpawnPoint[],
  json: string
): EditorLevelJSON | null {
  const data = parseLevelJSON(json);
  if (!data) {
    return null;
  }
  loadLevelFromJSON(walls, spawnPoints, data);
  return data;
}

// ─── Level validation ────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/** Validate a level configuration. A valid level must have at least one player spawn. */
export function validateLevel(
  walls: WallTile[],
  spawnPoints: SpawnPoint[],
  gridSize: { width: number; height: number },
  tileSize: number
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Must have at least one player spawn
  const playerSpawns = spawnPoints.filter(sp => sp.type === 'player');
  if (playerSpawns.length === 0) {
    errors.push('Level must have at least one player spawn point');
  } else if (playerSpawns.length > 1) {
    warnings.push(`Level has ${playerSpawns.length} player spawn points (recommended: 1)`);
  }

  // Must have at least one enemy spawn
  const enemySpawns = spawnPoints.filter(sp => sp.type === 'enemy');
  if (enemySpawns.length === 0) {
    warnings.push('No enemy spawn points defined');
  }

  // Check walls are within grid bounds
  const gridWidth = gridSize.width * tileSize;
  const gridHeight = gridSize.height * tileSize;

  for (const wall of walls) {
    if (wall.x < 0 || wall.y < 0) {
      errors.push(`Wall at (${wall.x}, ${wall.y}) is outside grid bounds`);
    }
    if (wall.x + wall.width > gridWidth || wall.y + wall.height > gridHeight) {
      errors.push(
        `Wall at (${wall.x}, ${wall.y}) extends beyond grid bounds (${gridWidth}x${gridHeight})`
      );
    }
  }

  // Check spawn points are within grid bounds
  for (const sp of spawnPoints) {
    if (sp.x < 0 || sp.y < 0) {
      errors.push(`Spawn point at (${sp.x}, ${sp.y}) is outside grid bounds`);
    }
    if (sp.x > gridWidth || sp.y > gridHeight) {
      errors.push(
        `Spawn point at (${sp.x}, ${sp.y}) extends beyond grid bounds`
      );
    }
  }

  // Check for overlapping walls
  const wallSet = getWallSet(walls);
  if (wallSet.size !== walls.length) {
    warnings.push('Some wall tiles overlap');
  }

  // Check for walls blocking spawn points
  for (const sp of spawnPoints) {
    const gridX = Math.floor(sp.x / tileSize) * tileSize;
    const gridY = Math.floor(sp.y / tileSize) * tileSize;
    if (wallExists(walls, gridX, gridY)) {
      warnings.push(
        `Spawn point at (${sp.x}, ${sp.y}) is inside a wall tile`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ─── Grid operations ─────────────────────────────────────────────────────────

/** Convert pixel coordinates to grid cell coordinates. */
export function pixelToGrid(
  pixelX: number,
  pixelY: number,
  tileSize: number
): { gridX: number; gridY: number } {
  return {
    gridX: Math.floor(pixelX / tileSize) * tileSize,
    gridY: Math.floor(pixelY / tileSize) * tileSize,
  };
}

/** Convert grid cell coordinates to pixel coordinates. */
export function gridToPixel(
  gridX: number,
  gridY: number,
  tileSize: number
): { pixelX: number; pixelY: number } {
  return {
    pixelX: gridX * tileSize,
    pixelY: gridY * tileSize,
  };
}

/** Check if coordinates are within the grid bounds. */
export function isInGridBounds(
  pixelX: number,
  pixelY: number,
  gridSize: { width: number; height: number },
  tileSize: number
): boolean {
  return (
    pixelX >= 0 &&
    pixelY >= 0 &&
    pixelX < gridSize.width * tileSize &&
    pixelY < gridSize.height * tileSize
  );
}

// ─── Level manipulation helpers ──────────────────────────────────────────────

/** Clear the entire level (walls and spawn points). */
export function clearLevel(
  walls: WallTile[],
  spawnPoints: SpawnPoint[]
): void {
  walls.length = 0;
  spawnPoints.length = 0;
}

/** Duplicate a wall tile to a new position. Returns true if duplicated. */
export function duplicateWall(
  walls: WallTile[],
  gridX: number,
  gridY: number,
  dx: number,
  dy: number,
  tileSize: number
): boolean {
  const targetX = gridX + dx * tileSize;
  const targetY = gridY + dy * tileSize;

  if (wallExists(walls, targetX, targetY)) {
    return false;
  }

  walls.push({
    x: targetX,
    y: targetY,
    width: tileSize,
    height: tileSize,
  });
  return true;
}

/** Fill a rectangular area with walls. */
export function fillRect(
  walls: WallTile[],
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  tileSize: number
): number {
  const xMin = Math.min(startX, endX);
  const xMax = Math.max(startX, endX);
  const yMin = Math.min(startY, endY);
  const yMax = Math.max(startY, endY);

  let count = 0;
  for (let x = xMin; x <= xMax; x += tileSize) {
    for (let y = yMin; y <= yMax; y += tileSize) {
      if (placeWall(walls, x, y, tileSize)) {
        count++;
      }
    }
  }
  return count;
}

/** Get a list of all wall tiles as a sorted array (by x, then y). */
export function getSortedWalls(walls: WallTile[]): WallTile[] {
  return [...walls].sort((a, b) => a.x - b.x || a.y - b.y);
}

/** Get a list of all spawn points as a sorted array (by type, then position). */
export function getSortedSpawnPoints(spawnPoints: SpawnPoint[]): SpawnPoint[] {
  return [...spawnPoints].sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'player' ? -1 : 1;
    }
    return a.x - b.x || a.y - b.y;
  });
}

// ─── Undo / Redo ─────────────────────────────────────────────────────────────

export interface UndoEntry {
  walls: WallTile[];
  spawnPoints: SpawnPoint[];
}

/** Create an undo snapshot of the current state. */
export function createUndoSnapshot(
  walls: WallTile[],
  spawnPoints: SpawnPoint[]
): UndoEntry {
  return {
    walls: walls.map(w => ({ ...w })),
    spawnPoints: spawnPoints.map(sp => ({ ...sp })),
  };
}

/** Restore a state from an undo snapshot. */
export function restoreUndoSnapshot(
  walls: WallTile[],
  spawnPoints: SpawnPoint[],
  snapshot: UndoEntry
): void {
  walls.length = 0;
  spawnPoints.length = 0;

  for (const w of snapshot.walls) {
    walls.push({ ...w });
  }
  for (const sp of snapshot.spawnPoints) {
    spawnPoints.push({ ...sp });
  }
}
