/** High score management using localStorage. Pure functions only. */

const STORAGE_KEY = 'sentry-arena-highscores';
const DEFAULT_MAX_ENTRIES = 10;

export interface HighScoreEntry {
  score: number;
  date: string; // ISO date string
  difficulty: number;
  duration: number; // seconds survived
}

/** Storage interface for testability. */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Default storage adapter backed by localStorage. */
export function createLocalStorageAdapter(): StorageAdapter {
  return {
    getItem(key: string): string | null {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        localStorage.setItem(key, value);
      } catch {
        // localStorage not available
      }
    },
  };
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

/** Read the full high scores list from storage. Returns empty array on failure. */
export function getHighScores(storage: StorageAdapter = createLocalStorageAdapter()): HighScoreEntry[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/** Save the full high scores list to storage. */
export function setHighScores(scores: HighScoreEntry[], storage: StorageAdapter = createLocalStorageAdapter()): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // storage not available or quota exceeded
  }
}

/** Get the current best (highest) score. Returns 0 if no scores exist. */
export function getBestScore(scores?: HighScoreEntry[], storage?: StorageAdapter): number {
  const list = scores ?? getHighScores(storage);
  if (list.length === 0) return 0;
  return Math.max(...list.map(e => e.score));
}

/** Check if a new score qualifies for the high scores list. */
export function qualifiesForHighScores(
  score: number,
  maxEntries: number = DEFAULT_MAX_ENTRIES,
  storage?: StorageAdapter
): boolean {
  const scores = getHighScores(storage);
  if (scores.length < maxEntries) return true;
  const bestScore = getBestScore(scores);
  return score >= bestScore;
}

/** Insert a new score into the list, keeping it sorted descending, and trim to max entries. */
export function addHighScore(
  score: number,
  difficulty: number = 0.5,
  duration: number = 0,
  maxEntries: number = DEFAULT_MAX_ENTRIES,
  storage?: StorageAdapter
): HighScoreEntry | null {
  if (!qualifiesForHighScores(score, maxEntries, storage)) return null;

  const scores = getHighScores(storage);
  const entry: HighScoreEntry = {
    score,
    date: new Date().toISOString(),
    difficulty,
    duration,
  };

  scores.push(entry);
  scores.sort((a, b) => b.score - a.score);

  if (scores.length > maxEntries) {
    scores.length = maxEntries;
  }

  setHighScores(scores, storage);
  return entry;
}

/** Remove a score at a given index. */
export function removeHighScore(index: number, storage: StorageAdapter = createLocalStorageAdapter()): boolean {
  const scores = getHighScores(storage);
  if (index < 0 || index >= scores.length) return false;
  scores.splice(index, 1);
  setHighScores(scores, storage);
  return true;
}

/** Clear all high scores. */
export function clearHighScores(storage: StorageAdapter = createLocalStorageAdapter()): void {
  setHighScores([], storage);
}

/** Format a score entry for display. */
export function formatScoreEntry(entry: HighScoreEntry): string {
  const date = new Date(entry.date);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString();
  return `#${entry.score}  ${dateStr} ${timeStr}  Diff:${entry.difficulty.toFixed(1)}  Time:${Math.floor(entry.duration)}s`;
}

/** Get the rank of a score in the current list. Returns 0 if not found. */
export function getScoreRank(score: number, storage?: StorageAdapter): number {
  const scores = getHighScores(storage);
  if (scores.length === 0) return 0;
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const idx = sorted.findIndex(e => e.score === score);
  return idx >= 0 ? idx + 1 : 0;
}

/** Get the top N scores. */
export function getTopScores(n: number = 10, storage?: StorageAdapter): HighScoreEntry[] {
  const scores = getHighScores(storage);
  return [...scores].sort((a, b) => b.score - a.score).slice(0, n);
}
