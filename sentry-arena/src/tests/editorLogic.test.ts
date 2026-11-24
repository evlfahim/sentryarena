/** Tests for the editor logic module. */

import { describe, it, expect } from 'vitest';
import {
  createDefaultEditorState,
  placeWall,
  eraseWall,
  clearWalls,
  countWalls,
  wallExists,
  getWallSet,
  setPlayerSpawn,
  setEnemySpawn,
  removeSpawnPoint,
  getPlayerSpawn,
  getEnemySpawns,
  countSpawnPoints,
  spawnPointExists,
  getSpawnPointAt,
  clearSpawnPoints,
  saveLevel,
  parseLevelJSON,
  loadLevelFromJSON,
  loadLevel,
  validateLevel,
  pixelToGrid,
  gridToPixel,
  isInGridBounds,
  clearLevel,
  duplicateWall,
  fillRect,
  getSortedWalls,
  getSortedSpawnPoints,
  createUndoSnapshot,
  restoreUndoSnapshot,
} from '../engine/editorLogic.js';
import type { WallTile, SpawnPoint } from '../engine/types.js';

// ─── createDefaultEditorState tests ──────────────────────────────────────────

describe('createDefaultEditorState', () => {
  it('creates a state with empty walls and spawn points', () => {
    const state = createDefaultEditorState();
    expect(state.walls).toEqual([]);
    expect(state.spawnPoints).toEqual([]);
  });

  it('has default level name', () => {
    const state = createDefaultEditorState();
    expect(state.levelName).toBe('Untitled Level');
  });

  it('has default grid size 30x20', () => {
    const state = createDefaultEditorState();
    expect(state.gridSize.width).toBe(30);
    expect(state.gridSize.height).toBe(20);
  });

  it('has default tile size 32', () => {
    const state = createDefaultEditorState();
    expect(state.tileSize).toBe(32);
  });

  it('starts with modified = false', () => {
    const state = createDefaultEditorState();
    expect(state.modified).toBe(false);
  });

  it('respects custom parameters', () => {
    const state = createDefaultEditorState(50, 40, 64);
    expect(state.gridSize.width).toBe(50);
    expect(state.gridSize.height).toBe(40);
    expect(state.tileSize).toBe(64);
  });
});

// ─── Wall operations tests ───────────────────────────────────────────────────

describe('placeWall', () => {
  it('places a wall at the given grid position', () => {
    const walls: WallTile[] = [];
    const result = placeWall(walls, 32, 32, 32);
    expect(result).toBe(true);
    expect(walls).toHaveLength(1);
    expect(walls[0]).toEqual({ x: 32, y: 32, width: 32, height: 32 });
  });

  it('does not place a wall if one already exists', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = placeWall(walls, 32, 32, 32);
    expect(result).toBe(false);
    expect(walls).toHaveLength(1);
  });

  it('places multiple walls at different positions', () => {
    const walls: WallTile[] = [];
    placeWall(walls, 0, 0, 32);
    placeWall(walls, 32, 0, 32);
    placeWall(walls, 0, 32, 32);
    expect(walls).toHaveLength(3);
  });

  it('places wall at origin', () => {
    const walls: WallTile[] = [];
    placeWall(walls, 0, 0, 32);
    expect(walls[0].x).toBe(0);
    expect(walls[0].y).toBe(0);
  });

  it('uses the provided tile size', () => {
    const walls: WallTile[] = [];
    placeWall(walls, 64, 64, 64);
    expect(walls[0].width).toBe(64);
    expect(walls[0].height).toBe(64);
  });
});

describe('eraseWall', () => {
  it('removes a wall at the given position', () => {
    const walls: WallTile[] = [
      { x: 32, y: 32, width: 32, height: 32 },
      { x: 64, y: 64, width: 32, height: 32 },
    ];
    const result = eraseWall(walls, 32, 32);
    expect(result).toBe(true);
    expect(walls).toHaveLength(1);
    expect(walls[0].x).toBe(64);
  });

  it('returns false when wall does not exist', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = eraseWall(walls, 64, 64);
    expect(result).toBe(false);
    expect(walls).toHaveLength(1);
  });

  it('handles empty wall list', () => {
    const walls: WallTile[] = [];
    const result = eraseWall(walls, 32, 32);
    expect(result).toBe(false);
  });
});

describe('clearWalls', () => {
  it('removes all walls', () => {
    const walls: WallTile[] = [
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
    ];
    clearWalls(walls);
    expect(walls).toHaveLength(0);
  });

  it('works on empty list', () => {
    const walls: WallTile[] = [];
    clearWalls(walls);
    expect(walls).toHaveLength(0);
  });
});

describe('countWalls', () => {
  it('returns the number of walls', () => {
    const walls: WallTile[] = [
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
      { x: 64, y: 0, width: 32, height: 32 },
    ];
    expect(countWalls(walls)).toBe(3);
  });

  it('returns 0 for empty list', () => {
    expect(countWalls([])).toBe(0);
  });
});

describe('wallExists', () => {
  it('returns true when wall exists', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    expect(wallExists(walls, 32, 32)).toBe(true);
  });

  it('returns false when wall does not exist', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    expect(wallExists(walls, 64, 64)).toBe(false);
  });

  it('returns false for empty list', () => {
    expect(wallExists([], 32, 32)).toBe(false);
  });
});

describe('getWallSet', () => {
  it('returns a set with all wall positions', () => {
    const walls: WallTile[] = [
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
    ];
    const set = getWallSet(walls);
    expect(set.size).toBe(2);
    expect(set.has('0,0')).toBe(true);
    expect(set.has('32,0')).toBe(true);
  });

  it('returns empty set for empty walls', () => {
    expect(getWallSet([]).size).toBe(0);
  });
});

// ─── Spawn point operations tests ─────────────────────────────────────────────

describe('setPlayerSpawn', () => {
  it('sets a player spawn point', () => {
    const spawns: SpawnPoint[] = [];
    const result = setPlayerSpawn(spawns, 32, 32);
    expect(result.type).toBe('player');
    expect(result.x).toBe(48); // 32 + 16
    expect(result.y).toBe(48); // 32 + 16
    expect(spawns).toHaveLength(1);
  });

  it('replaces existing player spawn', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    const result = setPlayerSpawn(spawns, 64, 64);
    expect(result.x).toBe(80);
    expect(result.y).toBe(80);
    expect(spawns).toHaveLength(2);
    const playerSpawn = spawns.find(sp => sp.type === 'player');
    expect(playerSpawn!.x).toBe(80);
  });

  it('centers spawn in the tile', () => {
    const spawns: SpawnPoint[] = [];
    setPlayerSpawn(spawns, 0, 0);
    expect(spawns[0].x).toBe(16);
    expect(spawns[0].y).toBe(16);
  });
});

describe('setEnemySpawn', () => {
  it('sets an enemy spawn point', () => {
    const spawns: SpawnPoint[] = [];
    const result = setEnemySpawn(spawns, 32, 32);
    expect(result.type).toBe('enemy');
    expect(result.x).toBe(48);
    expect(result.y).toBe(48);
    expect(spawns).toHaveLength(1);
  });

  it('replaces existing enemy spawn', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'enemy' },
      { x: 48, y: 48, type: 'player' },
    ];
    const result = setEnemySpawn(spawns, 64, 64);
    expect(result.x).toBe(80);
    expect(result.y).toBe(80);
    expect(spawns).toHaveLength(2);
    const enemySpawn = spawns.find(sp => sp.type === 'enemy');
    expect(enemySpawn!.x).toBe(80);
  });
});

describe('removeSpawnPoint', () => {
  it('removes a player spawn point', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    const result = removeSpawnPoint(spawns, 'player');
    expect(result).toBe(true);
    expect(spawns).toHaveLength(1);
    expect(spawns[0].type).toBe('enemy');
  });

  it('removes an enemy spawn point', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    const result = removeSpawnPoint(spawns, 'enemy');
    expect(result).toBe(true);
    expect(spawns).toHaveLength(1);
    expect(spawns[0].type).toBe('player');
  });

  it('returns false when spawn does not exist', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = removeSpawnPoint(spawns, 'enemy');
    expect(result).toBe(false);
  });
});

describe('getPlayerSpawn', () => {
  it('returns the player spawn point', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    const result = getPlayerSpawn(spawns);
    expect(result).not.toBeNull();
    expect(result!.type).toBe('player');
  });

  it('returns null when no player spawn', () => {
    const spawns: SpawnPoint[] = [{ x: 48, y: 48, type: 'enemy' }];
    expect(getPlayerSpawn(spawns)).toBeNull();
  });

  it('returns null for empty list', () => {
    expect(getPlayerSpawn([])).toBeNull();
  });
});

describe('getEnemySpawns', () => {
  it('returns all enemy spawn points', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
      { x: 80, y: 80, type: 'enemy' },
    ];
    const result = getEnemySpawns(spawns);
    expect(result).toHaveLength(2);
    result.forEach(sp => expect(sp.type).toBe('enemy'));
  });

  it('returns empty array when no enemy spawns', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    expect(getEnemySpawns(spawns)).toEqual([]);
  });
});

describe('countSpawnPoints', () => {
  it('returns the number of spawn points', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
      { x: 80, y: 80, type: 'enemy' },
    ];
    expect(countSpawnPoints(spawns)).toBe(3);
  });

  it('returns 0 for empty list', () => {
    expect(countSpawnPoints([])).toBe(0);
  });
});

describe('spawnPointExists', () => {
  it('returns true when spawn exists at grid position', () => {
    const spawns: SpawnPoint[] = [{ x: 48, y: 48, type: 'player' }];
    expect(spawnPointExists(spawns, 32, 32)).toBe(true);
  });

  it('returns false when spawn does not exist at grid position', () => {
    const spawns: SpawnPoint[] = [{ x: 48, y: 48, type: 'player' }];
    expect(spawnPointExists(spawns, 64, 64)).toBe(false);
  });

  it('returns false for empty list', () => {
    expect(spawnPointExists([], 32, 32)).toBe(false);
  });
});

describe('getSpawnPointAt', () => {
  it('returns the spawn point at the given grid position', () => {
    const spawns: SpawnPoint[] = [
      { x: 48, y: 48, type: 'player' },
      { x: 80, y: 80, type: 'enemy' },
    ];
    const result = getSpawnPointAt(spawns, 32, 32);
    expect(result).not.toBeNull();
    expect(result!.type).toBe('player');
  });

  it('returns null when no spawn at grid position', () => {
    const spawns: SpawnPoint[] = [{ x: 48, y: 48, type: 'player' }];
    expect(getSpawnPointAt(spawns, 64, 64)).toBeNull();
  });
});

describe('clearSpawnPoints', () => {
  it('removes all spawn points', () => {
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    clearSpawnPoints(spawns);
    expect(spawns).toHaveLength(0);
  });
});

// ─── Save / Load tests ───────────────────────────────────────────────────────

describe('saveLevel', () => {
  it('serializes level data to JSON', () => {
    const walls: WallTile[] = [
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
    ];
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];
    const json = saveLevel(walls, spawns, 'Test Level', { width: 30, height: 20 }, 32);
    const data = JSON.parse(json);
    expect(data.version).toBe(1);
    expect(data.levelName).toBe('Test Level');
    expect(data.gridSize.width).toBe(30);
    expect(data.gridSize.height).toBe(20);
    expect(data.tileSize).toBe(32);
    expect(data.walls).toHaveLength(2);
    expect(data.spawnPoints).toHaveLength(2);
  });

  it('produces valid JSON string', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    const json = saveLevel(walls, spawns, '', { width: 10, height: 10 }, 32);
    expect(() => JSON.parse(json)).not.toThrow();
  });

  it('handles empty walls and spawns', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    const json = saveLevel(walls, spawns, 'Empty', { width: 10, height: 10 }, 32);
    const data = JSON.parse(json);
    expect(data.walls).toHaveLength(0);
    expect(data.spawnPoints).toHaveLength(0);
  });
});

describe('parseLevelJSON', () => {
  it('parses valid JSON', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [{ x: 0, y: 0, width: 32, height: 32 }],
      spawnPoints: [{ x: 16, y: 16, type: 'player' }],
    });
    const result = parseLevelJSON(json);
    expect(result).not.toBeNull();
    expect(result!.levelName).toBe('Test');
  });

  it('returns null for invalid JSON', () => {
    expect(parseLevelJSON('not json')).toBeNull();
  });

  it('returns null for missing version', () => {
    const json = JSON.stringify({
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for walls that is not an array', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: 'invalid',
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for spawnPoints that is not an array', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: 'invalid',
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for invalid levelName', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 123,
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for invalid gridSize', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: 'invalid',
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for invalid tileSize', () => {
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 'invalid',
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for version 0', () => {
    const json = JSON.stringify({
      version: 0,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });

  it('returns null for negative version', () => {
    const json = JSON.stringify({
      version: -1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    });
    expect(parseLevelJSON(json)).toBeNull();
  });
});

describe('loadLevelFromJSON', () => {
  it('loads walls and spawn points from JSON data', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    const jsonData = {
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [{ x: 0, y: 0, width: 32, height: 32 }],
      spawnPoints: [{ x: 16, y: 16, type: 'player' as const }],
    };
    loadLevelFromJSON(walls, spawns, jsonData);
    expect(walls).toHaveLength(1);
    expect(spawns).toHaveLength(1);
    expect(walls[0].x).toBe(0);
    expect(spawns[0].type).toBe('player');
  });

  it('clears existing walls and spawns before loading', () => {
    const walls: WallTile[] = [{ x: 999, y: 999, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 999, y: 999, type: 'player' }];
    const jsonData = {
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [],
      spawnPoints: [],
    };
    loadLevelFromJSON(walls, spawns, jsonData);
    expect(walls).toHaveLength(0);
    expect(spawns).toHaveLength(0);
  });
});

describe('loadLevel', () => {
  it('loads a level from a JSON string', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: [{ x: 32, y: 32, width: 32, height: 32 }],
      spawnPoints: [{ x: 48, y: 48, type: 'enemy' }],
    });
    const result = loadLevel(walls, spawns, json);
    expect(result).not.toBeNull();
    expect(walls).toHaveLength(1);
    expect(spawns).toHaveLength(1);
    expect(walls[0].x).toBe(32);
    expect(spawns[0].type).toBe('enemy');
  });

  it('returns null for invalid JSON', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    expect(loadLevel(walls, spawns, 'invalid')).toBeNull();
  });

  it('returns null for JSON with invalid structure', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [];
    const json = JSON.stringify({
      version: 1,
      levelName: 'Test',
      gridSize: { width: 30, height: 20 },
      tileSize: 32,
      walls: 'bad',
      spawnPoints: [],
    });
    expect(loadLevel(walls, spawns, json)).toBeNull();
  });
});

// ─── Validation tests ────────────────────────────────────────────────────────

describe('validateLevel', () => {
  it('is valid with player spawn and walls', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('is invalid without player spawn', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'enemy' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('player spawn');
  });

  it('warns about no enemy spawns', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('enemy spawn');
  });

  it('warns about multiple player spawns', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'player' },
    ];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
    expect(result.warnings.length).toBe(2); // multiple player spawns + no enemy spawns
    expect(result.warnings.some(w => w.includes('player spawn'))).toBe(true);
  });

  it('errors on walls outside grid bounds', () => {
    const walls: WallTile[] = [{ x: -32, y: 0, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('outside grid bounds'))).toBe(true);
  });

  it('errors on walls beyond grid width', () => {
    const walls: WallTile[] = [{ x: 960, y: 0, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(false);
  });

  it('errors on spawn points outside grid bounds', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [{ x: -10, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(false);
  });

  it('warns about walls blocking spawn points', () => {
    const walls: WallTile[] = [{ x: 0, y: 0, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
    expect(result.warnings.some(w => w.includes('inside a wall'))).toBe(true);
  });

  it('warns about overlapping walls', () => {
    const walls: WallTile[] = [
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 0, y: 0, width: 32, height: 32 },
    ];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
    expect(result.warnings.some(w => w.includes('overlap'))).toBe(true);
  });

  it('is valid with no walls', () => {
    const walls: WallTile[] = [];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(true);
  });

  it('has multiple errors when many issues exist', () => {
    const walls: WallTile[] = [
      { x: -32, y: 0, width: 32, height: 32 },
      { x: 0, y: 0, width: 32, height: 32 },
    ];
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: -10, y: 16, type: 'enemy' },
    ];
    const result = validateLevel(walls, spawns, { width: 30, height: 20 }, 32);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(1);
  });
});

// ─── Grid conversion tests ───────────────────────────────────────────────────

describe('pixelToGrid', () => {
  it('converts pixel coordinates to grid cell', () => {
    const result = pixelToGrid(50, 50, 32);
    expect(result.gridX).toBe(32);
    expect(result.gridY).toBe(32);
  });

  it('handles exact grid positions', () => {
    const result = pixelToGrid(64, 64, 32);
    expect(result.gridX).toBe(64);
    expect(result.gridY).toBe(64);
  });

  it('handles zero coordinates', () => {
    const result = pixelToGrid(0, 0, 32);
    expect(result.gridX).toBe(0);
    expect(result.gridY).toBe(0);
  });

  it('handles large coordinates', () => {
    const result = pixelToGrid(500, 500, 32);
    expect(result.gridX).toBe(480);
    expect(result.gridY).toBe(480);
  });
});

describe('gridToPixel', () => {
  it('converts grid cell to pixel coordinates', () => {
    const result = gridToPixel(2, 3, 32);
    expect(result.pixelX).toBe(64);
    expect(result.pixelY).toBe(96);
  });

  it('handles zero grid position', () => {
    const result = gridToPixel(0, 0, 32);
    expect(result.pixelX).toBe(0);
    expect(result.pixelY).toBe(0);
  });
});

describe('isInGridBounds', () => {
  it('returns true for coordinates within bounds', () => {
    const result = isInGridBounds(50, 50, { width: 30, height: 20 }, 32);
    expect(result).toBe(true);
  });

  it('returns true for origin', () => {
    const result = isInGridBounds(0, 0, { width: 30, height: 20 }, 32);
    expect(result).toBe(true);
  });

  it('returns false for negative coordinates', () => {
    const result = isInGridBounds(-1, 0, { width: 30, height: 20 }, 32);
    expect(result).toBe(false);
  });

  it('returns false for coordinates beyond width', () => {
    const result = isInGridBounds(1000, 50, { width: 30, height: 20 }, 32);
    expect(result).toBe(false);
  });

  it('returns false for coordinates beyond height', () => {
    const result = isInGridBounds(50, 700, { width: 30, height: 20 }, 32);
    expect(result).toBe(false);
  });

  it('returns true for exact grid boundary', () => {
    const result = isInGridBounds(959, 639, { width: 30, height: 20 }, 32);
    expect(result).toBe(true);
  });

  it('returns false for one pixel beyond boundary', () => {
    const result = isInGridBounds(960, 50, { width: 30, height: 20 }, 32);
    expect(result).toBe(false);
  });
});

// ─── Level manipulation tests ────────────────────────────────────────────────

describe('clearLevel', () => {
  it('clears both walls and spawn points', () => {
    const walls: WallTile[] = [{ x: 0, y: 0, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    clearLevel(walls, spawns);
    expect(walls).toHaveLength(0);
    expect(spawns).toHaveLength(0);
  });
});

describe('duplicateWall', () => {
  it('duplicates a wall to a new position', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const result = duplicateWall(walls, 32, 32, 1, 0, 32);
    expect(result).toBe(true);
    expect(walls).toHaveLength(2);
  });

  it('returns false when target position has a wall', () => {
    const walls: WallTile[] = [
      { x: 32, y: 32, width: 32, height: 32 },
      { x: 64, y: 32, width: 32, height: 32 },
    ];
    const result = duplicateWall(walls, 32, 32, 1, 0, 32);
    expect(result).toBe(false);
    expect(walls).toHaveLength(2);
  });

  it('duplicates with negative offset', () => {
    const walls: WallTile[] = [{ x: 64, y: 32, width: 32, height: 32 }];
    const result = duplicateWall(walls, 64, 32, -1, 0, 32);
    expect(result).toBe(true);
    expect(walls).toHaveLength(2);
    const newWall = walls.find(w => w.x === 32 && w.y === 32);
    expect(newWall).toBeDefined();
  });
});

describe('fillRect', () => {
  it('fills a rectangular area with walls', () => {
    const walls: WallTile[] = [];
    const count = fillRect(walls, 0, 0, 64, 32, 32);
    // 3 columns (0, 32, 64) x 2 rows (0, 32) = 6 walls
    expect(count).toBe(6);
    expect(walls).toHaveLength(6);
  });

  it('handles reversed coordinates', () => {
    const walls: WallTile[] = [];
    const count = fillRect(walls, 64, 32, 0, 0, 32);
    expect(count).toBe(6);
  });

  it('skips existing walls', () => {
    const walls: WallTile[] = [{ x: 32, y: 0, width: 32, height: 32 }];
    const count = fillRect(walls, 0, 0, 64, 32, 32);
    // 6 total - 1 existing = 5 new
    expect(count).toBe(5);
    expect(walls).toHaveLength(6);
  });

  it('fills a single cell', () => {
    const walls: WallTile[] = [];
    const count = fillRect(walls, 32, 32, 32, 32, 32);
    expect(count).toBe(1);
  });
});

describe('getSortedWalls', () => {
  it('returns walls sorted by x then y', () => {
    const walls: WallTile[] = [
      { x: 64, y: 0, width: 32, height: 32 },
      { x: 0, y: 32, width: 32, height: 32 },
      { x: 0, y: 0, width: 32, height: 32 },
      { x: 32, y: 0, width: 32, height: 32 },
    ];
    const sorted = getSortedWalls(walls);
    expect(sorted[0].x).toBe(0);
    expect(sorted[0].y).toBe(0);
    expect(sorted[1].x).toBe(0);
    expect(sorted[1].y).toBe(32);
    expect(sorted[2].x).toBe(32);
    expect(sorted[2].y).toBe(0);
    expect(sorted[3].x).toBe(64);
    expect(sorted[3].y).toBe(0);
  });

  it('returns a new array (does not mutate original)', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const sorted = getSortedWalls(walls);
    expect(sorted).not.toBe(walls);
  });
});

describe('getSortedSpawnPoints', () => {
  it('returns spawn points sorted by type then position', () => {
    const spawns: SpawnPoint[] = [
      { x: 48, y: 48, type: 'enemy' },
      { x: 16, y: 16, type: 'player' },
      { x: 80, y: 80, type: 'enemy' },
    ];
    const sorted = getSortedSpawnPoints(spawns);
    expect(sorted[0].type).toBe('player');
    expect(sorted[1].type).toBe('enemy');
    expect(sorted[2].type).toBe('enemy');
  });

  it('returns a new array', () => {
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const sorted = getSortedSpawnPoints(spawns);
    expect(sorted).not.toBe(spawns);
  });
});

// ─── Undo / Redo tests ───────────────────────────────────────────────────────

describe('createUndoSnapshot', () => {
  it('creates a snapshot of current state', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const snapshot = createUndoSnapshot(walls, spawns);
    expect(snapshot.walls).toHaveLength(1);
    expect(snapshot.spawnPoints).toHaveLength(1);
    expect(snapshot.walls[0].x).toBe(32);
    expect(snapshot.spawnPoints[0].type).toBe('player');
  });

  it('creates independent copies', () => {
    const walls: WallTile[] = [{ x: 32, y: 32, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 16, y: 16, type: 'player' }];
    const snapshot = createUndoSnapshot(walls, spawns);

    // Modify original
    walls.push({ x: 64, y: 64, width: 32, height: 32 });
    spawns.push({ x: 48, y: 48, type: 'enemy' });

    // Snapshot should be unchanged
    expect(snapshot.walls).toHaveLength(1);
    expect(snapshot.spawnPoints).toHaveLength(1);
  });
});

describe('restoreUndoSnapshot', () => {
  it('restores state from a snapshot', () => {
    const walls: WallTile[] = [
      { x: 32, y: 32, width: 32, height: 32 },
      { x: 64, y: 64, width: 32, height: 32 },
    ];
    const spawns: SpawnPoint[] = [
      { x: 16, y: 16, type: 'player' },
      { x: 48, y: 48, type: 'enemy' },
    ];

    const snapshot = createUndoSnapshot(walls, spawns);

    // Modify state
    walls.length = 0;
    spawns.length = 0;

    // Restore
    restoreUndoSnapshot(walls, spawns, snapshot);
    expect(walls).toHaveLength(2);
    expect(spawns).toHaveLength(2);
  });

  it('clears existing state before restoring', () => {
    const walls: WallTile[] = [{ x: 999, y: 999, width: 32, height: 32 }];
    const spawns: SpawnPoint[] = [{ x: 999, y: 999, type: 'player' }];
    const snapshot = createUndoSnapshot([], []);

    restoreUndoSnapshot(walls, spawns, snapshot);
    expect(walls).toHaveLength(0);
    expect(spawns).toHaveLength(0);
  });
});
