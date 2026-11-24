/** Tests for the high scores module. */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  getHighScores,
  setHighScores,
  getBestScore,
  qualifiesForHighScores,
  addHighScore,
  removeHighScore,
  clearHighScores,
  formatScoreEntry,
  getScoreRank,
  getTopScores,
  createMemoryStorageAdapter,
} from '../engine/highScores.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeEntry(score: number, difficulty: number = 0.5, duration: number = 0): { score: number; date: string; difficulty: number; duration: number } {
  return { score, date: new Date().toISOString(), difficulty, duration };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('highScores', () => {
  let storage: ReturnType<typeof createMemoryStorageAdapter>;

  beforeEach(() => {
    storage = createMemoryStorageAdapter();
    clearHighScores(storage);
  });

  describe('getHighScores', () => {
    it('returns empty array when no scores exist', () => {
      const scores = getHighScores(storage);
      expect(scores).toEqual([]);
    });

    it('returns stored scores', () => {
      setHighScores([makeEntry(100), makeEntry(200)], storage);
      const scores = getHighScores(storage);
      expect(scores).toHaveLength(2);
      expect(scores[0].score).toBe(100);
      expect(scores[1].score).toBe(200);
    });

    it('returns empty array on corrupted data', () => {
      storage.setItem('sentry-arena-highscores', 'not-json');
      const scores = getHighScores(storage);
      expect(scores).toEqual([]);
    });
  });

  describe('getBestScore', () => {
    it('returns 0 when no scores exist', () => {
      expect(getBestScore(undefined, storage)).toBe(0);
    });

    it('returns the highest score', () => {
      setHighScores([makeEntry(50), makeEntry(200), makeEntry(100)], storage);
      expect(getBestScore(undefined, storage)).toBe(200);
    });

    it('returns the highest from provided array', () => {
      const scores = [makeEntry(50), makeEntry(200), makeEntry(100)];
      expect(getBestScore(scores)).toBe(200);
    });
  });

  describe('qualifiesForHighScores', () => {
    it('returns true when list is not full', () => {
      expect(qualifiesForHighScores(10, 10, storage)).toBe(true);
    });

    it('returns true when score equals best', () => {
      setHighScores([makeEntry(100)], storage);
      expect(qualifiesForHighScores(100, 10, storage)).toBe(true);
    });

    it('returns true when score is higher than best', () => {
      setHighScores([makeEntry(100)], storage);
      expect(qualifiesForHighScores(150, 10, storage)).toBe(true);
    });

    it('returns false when score is lower than best and list is full', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      expect(qualifiesForHighScores(50, 3, storage)).toBe(false);
    });

    it('respects maxEntries parameter', () => {
      setHighScores([makeEntry(100), makeEntry(200)], storage);
      expect(qualifiesForHighScores(50, 3, storage)).toBe(true); // list has 2, max is 3
    });
  });

  describe('addHighScore', () => {
    it('adds a score when list is empty', () => {
      const entry = addHighScore(100, 0.5, 0, 10, storage);
      expect(entry).not.toBeNull();
      expect(entry!.score).toBe(100);
      expect(getHighScores(storage)).toHaveLength(1);
    });

    it('adds a score when list is not full', () => {
      setHighScores([makeEntry(50)], storage);
      const entry = addHighScore(200, 0.5, 0, 10, storage);
      expect(entry).not.toBeNull();
      expect(getHighScores(storage)).toHaveLength(2);
    });

    it('keeps scores sorted descending', () => {
      addHighScore(50, 0.5, 0, 10, storage);
      addHighScore(200, 0.5, 0, 10, storage);
      addHighScore(100, 0.5, 0, 10, storage);
      const scores = getHighScores(storage);
      expect(scores[0].score).toBe(200);
      expect(scores[1].score).toBe(100);
      expect(scores[2].score).toBe(50);
    });

    it('trims to maxEntries', () => {
      for (let i = 0; i < 12; i++) {
        addHighScore(i * 10, 0.5, 60, 10, storage);
      }
      expect(getHighScores(storage)).toHaveLength(10);
    });

    it('returns null when score does not qualify', () => {
      setHighScores([makeEntry(500), makeEntry(400), makeEntry(300)], storage);
      const entry = addHighScore(100, 0.5, 30, 3, storage);
      expect(entry).toBeNull();
      expect(getHighScores(storage)).toHaveLength(3);
    });

    it('stores difficulty and duration', () => {
      const entry = addHighScore(100, 0.8, 120, 10, storage);
      expect(entry!.difficulty).toBe(0.8);
      expect(entry!.duration).toBe(120);
    });
  });

  describe('removeHighScore', () => {
    it('removes score at given index', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      const result = removeHighScore(1, storage);
      expect(result).toBe(true);
      expect(getHighScores(storage)).toHaveLength(2);
      expect(getHighScores(storage)[0].score).toBe(100);
      expect(getHighScores(storage)[1].score).toBe(300);
    });

    it('returns false for out-of-bounds index', () => {
      setHighScores([makeEntry(100)], storage);
      expect(removeHighScore(5, storage)).toBe(false);
      expect(getHighScores(storage)).toHaveLength(1);
    });

    it('returns false for negative index', () => {
      setHighScores([makeEntry(100)], storage);
      expect(removeHighScore(-1, storage)).toBe(false);
      expect(getHighScores(storage)).toHaveLength(1);
    });

    it('returns false when list is empty', () => {
      expect(removeHighScore(0, storage)).toBe(false);
    });
  });

  describe('clearHighScores', () => {
    it('clears all scores', () => {
      setHighScores([makeEntry(100), makeEntry(200)], storage);
      clearHighScores(storage);
      expect(getHighScores(storage)).toEqual([]);
    });
  });

  describe('formatScoreEntry', () => {
    it('returns a formatted string with score, date, difficulty, and duration', () => {
      const entry = makeEntry(999, 0.7, 45);
      const formatted = formatScoreEntry(entry);
      expect(formatted).toContain('#999');
      expect(formatted).toContain('Diff:0.7');
      expect(formatted).toContain('Time:45s');
    });
  });

  describe('getScoreRank', () => {
    it('returns 0 when no scores exist', () => {
      expect(getScoreRank(100, storage)).toBe(0);
    });

    it('returns 1 for the best score', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      expect(getScoreRank(300, storage)).toBe(1);
    });

    it('returns correct rank for middle score', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      expect(getScoreRank(200, storage)).toBe(2);
    });

    it('returns correct rank for last score', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      expect(getScoreRank(100, storage)).toBe(3);
    });

    it('returns 0 for a score not in the list', () => {
      setHighScores([makeEntry(100), makeEntry(200)], storage);
      expect(getScoreRank(999, storage)).toBe(0);
    });
  });

  describe('getTopScores', () => {
    it('returns all scores when n >= list length', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300)], storage);
      const top = getTopScores(10, storage);
      expect(top).toHaveLength(3);
    });

    it('returns top N scores sorted descending', () => {
      setHighScores([makeEntry(100), makeEntry(200), makeEntry(300), makeEntry(400)], storage);
      const top = getTopScores(2, storage);
      expect(top).toHaveLength(2);
      expect(top[0].score).toBe(400);
      expect(top[1].score).toBe(300);
    });

    it('returns empty array when no scores exist', () => {
      const top = getTopScores(5, storage);
      expect(top).toEqual([]);
    });
  });
});
