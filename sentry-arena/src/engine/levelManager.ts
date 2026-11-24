/** Level management: storing, loading, and listing levels via localStorage. */

import type { WallTile, SpawnPoint } from './types.js';

const STORAGE_KEY = 'sentry-arena-levels';

export interface LevelDefinition {
  id: string;
  name: string;
  gridSize: { width: number; height: number };
  tileSize: number;
  walls: WallTile[];
  spawnPoints: SpawnPoint[];
  created: string; // ISO date string
  modified: string; // ISO date string
}

export interface LevelListEntry {
  id: string;
  name: string;
  wallCount: number;
  spawnCount: number;
  modified: string;
}

/** Default arena level: open space with border walls and spawn points. */
export function createDefaultLevel(): LevelDefinition {
  const walls: WallTile[] = [];
  const tileSize = 32;
  const cols = 30;
  const rows = 20;

  // Border walls
  for (let x = 0; x < cols; x++) {
    walls.push({ x: x * tileSize, y: 0, width: tileSize, height: tileSize });
    walls.push({ x: x * tileSize, y: (rows - 1) * tileSize, width: tileSize, height: tileSize });
  }
  for (let y = 0; y < rows; y++) {
    walls.push({ x: 0, y: y * tileSize, width: tileSize, height: tileSize });
    walls.push({ x: (cols - 1) * tileSize, y: y * tileSize, width: tileSize, height: tileSize });
  }

  // Some internal walls for cover
  const internalWalls: [number, number][] = [
    [5, 5], [6, 5], [7, 5],
    [20, 5], [21, 5], [22, 5],
    [5, 14], [6, 14], [7, 14],
    [20, 14], [21, 14], [22, 14],
    [13, 8], [14, 8], [15, 8],
    [13, 11], [14, 11], [15, 11],
    [13, 9], [13, 10], [13, 11],
    [15, 9], [15, 10], [15, 11],
  ];
  for (const [gx, gy] of internalWalls) {
    walls.push({ x: gx * tileSize, y: gy * tileSize, width: tileSize, height: tileSize });
  }

  const spawnPoints: SpawnPoint[] = [
    { x: tileSize * 2 + tileSize / 2, y: tileSize * 10 + tileSize / 2, type: 'player' },
    { x: tileSize * 27 + tileSize / 2, y: tileSize * 10 + tileSize / 2, type: 'enemy' },
  ];

  const now = new Date().toISOString();
  return {
    id: 'default',
    name: 'Default Arena',
    gridSize: { width: cols, height: rows },
    tileSize,
    walls,
    spawnPoints,
    created: now,
    modified: now,
  };
}

/** Read the full levels list from storage. Returns empty array on failure. */
export function getLevels(storage?: StorageAdapter): LevelDefinition[] {
  try {
    const raw = storage?.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/** Save the full levels list to storage. */
export function setLevels(levels: LevelDefinition[], storage?: StorageAdapter): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(levels));
  } catch {
    // storage not available
  }
}

/** Get a level by ID. Returns undefined if not found. */
export function getLevelById(id: string, storage?: StorageAdapter): LevelDefinition | undefined {
  const levels = getLevels(storage);
  return levels.find(l => l.id === id);
}

/** Save a level (create or update). Returns the saved level. */
export function saveLevel(
  level: LevelDefinition,
  storage?: StorageAdapter
): LevelDefinition {
  const levels = getLevels(storage);
  const idx = levels.findIndex(l => l.id === level.id);
  level.modified = new Date().toISOString();
  if (idx >= 0) {
    levels[idx] = level;
  } else {
    levels.push(level);
  }
  setLevels(levels, storage);
  return level;
}

/** Delete a level by ID. Returns true if deleted. */
export function deleteLevel(id: string, storage?: StorageAdapter): boolean {
  const levels = getLevels(storage);
  const idx = levels.findIndex(l => l.id === id);
  if (idx < 0) return false;
  levels.splice(idx, 1);
  setLevels(levels, storage);
  return true;
}

/** List levels as lightweight entries. */
export function listLevelEntries(storage?: StorageAdapter): LevelListEntry[] {
  const levels = getLevels(storage);
  return levels.map(l => ({
    id: l.id,
    name: l.name,
    wallCount: l.walls.length,
    spawnCount: l.spawnPoints.length,
    modified: l.modified,
  }));
}

/** Export a level to JSON string. */
export function exportLevelJSON(level: LevelDefinition): string {
  return JSON.stringify(level, null, 2);
}

/** Import a level from JSON string. Returns null on error. */
export function importLevelJSON(json: string): LevelDefinition | null {
  try {
    const data = JSON.parse(json) as Partial<LevelDefinition>;
    if (!data.id || !data.name || !Array.isArray(data.walls) || !Array.isArray(data.spawnPoints)) {
      return null;
    }
    return {
      id: data.id,
      name: data.name,
      gridSize: data.gridSize ?? { width: 30, height: 20 },
      tileSize: data.tileSize ?? 32,
      walls: data.walls as WallTile[],
      spawnPoints: data.spawnPoints as SpawnPoint[],
      created: data.created ?? new Date().toISOString(),
      modified: data.modified ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/** Convert a LevelDefinition into wall/spawn arrays for the game. */
export function extractLevelData(level: LevelDefinition): { walls: WallTile[]; spawnPoints: SpawnPoint[] } {
  return {
    walls: level.walls.map(w => ({ ...w })),
    spawnPoints: level.spawnPoints.map(sp => ({ ...sp })),
  };
}

/** Get the default level. */
export function getDefaultLevel(): LevelDefinition {
  return createDefaultLevel();
}

/** Check if a level is the default (built-in) level. */
export function isDefaultLevel(id: string): boolean {
  return id === 'default';
}

/** Storage interface for testability. */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** In-memory storage adapter for testing. */
export function createMemoryStorageAdapter(): StorageAdapter {
  const store: Record<string, string> = {};
  return {
    getItem(key: string): string | null {
      return store[key] ?? null;
    },
    setItem(key: string, value: string): void {
      store[key] = value;
    },
  };
}
