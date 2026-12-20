import { getSavedLanguage, saveLanguage, type Language } from '../i18n/translations';
import type {
  ClearedLevelRecord,
  LeaderboardEntry,
  MagicLevels,
  SavedGameProgress,
} from '../types/game';

export const GAME_PROGRESS_STORAGE_KEY = 'reruntuhan_langit_progress';
export const CLEARED_LEVELS_STORAGE_KEY = 'reruntuhan_langit_cleared_levels';
export const LEADERBOARD_STORAGE_KEY = 'reruntuhan_langit_leaderboard';

export const SEAL_BOSS_LEVELS: readonly number[] = [5, 10, 15, 20, 25];
export const FINAL_BOSS_LEVEL = 26;

export function countCollectedSeals(clearedLevels: ClearedLevelRecord[]): number {
  const clearedSet = new Set(clearedLevels.map((r) => r.level));
  let count = 0;
  for (const lv of SEAL_BOSS_LEVELS) {
    if (clearedSet.has(lv)) count++;
  }
  return count;
}

export function computeFinalRank(
  score: number,
  totalTimeSeconds: number,
  totalRelics: number,
): 'S' | 'A' | 'B' | 'C' {
  const timeBonus = Math.max(0, 1200 - totalTimeSeconds);
  const rating = score + totalRelics * 120 + timeBonus * 2;
  if (rating >= 14000) return 'S';
  if (rating >= 9500) return 'A';
  if (rating >= 5500) return 'B';
  return 'C';
}

function normalizeLeaderboard(rawList: unknown): LeaderboardEntry[] {
  if (!Array.isArray(rawList)) return [];
  const entries: LeaderboardEntry[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    if (
      typeof e.id !== 'string' ||
      typeof e.name !== 'string' ||
      typeof e.score !== 'number' ||
      !Number.isFinite(e.score)
    ) {
      continue;
    }
    const rank: 'S' | 'A' | 'B' | 'C' =
      e.rank === 'S' || e.rank === 'A' || e.rank === 'B' || e.rank === 'C' ? e.rank : 'B';
    entries.push({
      id: e.id,
      name: e.name.trim().slice(0, 12) || 'Arif',
      score: Math.max(0, Math.floor(e.score)),
      totalTimeSeconds:
        typeof e.totalTimeSeconds === 'number' && Number.isFinite(e.totalTimeSeconds)
          ? Math.max(0, Math.floor(e.totalTimeSeconds))
          : 0,
      totalRelics:
        typeof e.totalRelics === 'number' && Number.isFinite(e.totalRelics)
          ? Math.max(0, Math.floor(e.totalRelics))
          : 0,
      rank,
      completedAt:
        typeof e.completedAt === 'number' && Number.isFinite(e.completedAt)
          ? e.completedAt
          : Date.now(),
    });
  }
  return entries
    .sort((a, b) => b.score - a.score || a.totalTimeSeconds - b.totalTimeSeconds)
    .slice(0, 10);
}

export const DEFAULT_MAGIC_LEVELS: MagicLevels = {
  fire: 1,
  ice: 1,
  mana: 1,
};

export function normalizeMagicLevels(raw: unknown): MagicLevels {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_MAGIC_LEVELS };
  }
  const obj = raw as Record<string, unknown>;
  const safeLv = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.floor(v) : 1;
  return {
    fire: safeLv(obj.fire),
    ice: safeLv(obj.ice),
    mana: safeLv(obj.mana),
  };
}

function isValidRecord(item: unknown): item is ClearedLevelRecord {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.level === 'number' &&
    Number.isInteger(r.level) &&
    r.level >= 1 &&
    typeof r.bestTimeSeconds === 'number' &&
    Number.isFinite(r.bestTimeSeconds) &&
    r.bestTimeSeconds >= 0 &&
    typeof r.bestRelics === 'number' &&
    Number.isFinite(r.bestRelics) &&
    r.bestRelics >= 0 &&
    typeof r.totalRelics === 'number' &&
    Number.isFinite(r.totalRelics) &&
    r.totalRelics >= 0 &&
    typeof r.clearedAt === 'number' &&
    Number.isFinite(r.clearedAt)
  );
}

function normalizeRecords(rawList: unknown): ClearedLevelRecord[] {
  if (!Array.isArray(rawList)) return [];
  const byLevel = new Map<number, ClearedLevelRecord>();
  for (const item of rawList) {
    if (!isValidRecord(item)) continue;
    const score =
      typeof (item as unknown as { score?: unknown }).score === 'number' &&
      Number.isFinite((item as unknown as { score: number }).score)
        ? Math.max(0, Math.floor((item as unknown as { score: number }).score))
        : 0;
    const prev = byLevel.get(item.level);
    if (!prev) {
      byLevel.set(item.level, { ...item, score });
    } else {
      byLevel.set(item.level, {
        level: item.level,
        bestTimeSeconds: Math.min(prev.bestTimeSeconds, item.bestTimeSeconds),
        bestRelics: Math.max(prev.bestRelics, item.bestRelics),
        totalRelics: Math.max(prev.totalRelics, item.totalRelics),
        score: Math.max(prev.score, score),
        clearedAt: Math.max(prev.clearedAt, item.clearedAt),
      });
    }
  }
  return Array.from(byLevel.values()).sort((a, b) => a.level - b.level);
}

function readLegacyClearedLevels(): ClearedLevelRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CLEARED_LEVELS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeRecords(JSON.parse(raw));
  } catch {
    return [];
  }
}

function createDefaultProgress(lang: Language): SavedGameProgress {
  return {
    currentLevel: 1,
    highestLevel: 1,
    score: 0,
    lang,
    clearedLevels: [],
    magicLevels: { ...DEFAULT_MAGIC_LEVELS },
    boltBefriended: false,
    gameCompleted: false,
    leaderboard: [],
  };
}

function writeProgress(progress: SavedGameProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    window.localStorage.setItem(
      CLEARED_LEVELS_STORAGE_KEY,
      JSON.stringify(progress.clearedLevels),
    );
    window.localStorage.setItem(
      LEADERBOARD_STORAGE_KEY,
      JSON.stringify(progress.leaderboard ?? []),
    );
    saveLanguage(progress.lang);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export interface LoadedProgressResult {
  progress: SavedGameProgress;
  hasSavedRun: boolean;
}

export function getSavedProgress(): LoadedProgressResult {
  const fallbackLang = getSavedLanguage();
  if (typeof window === 'undefined') {
    return { progress: createDefaultProgress(fallbackLang), hasSavedRun: false };
  }

  try {
    const raw = window.localStorage.getItem(GAME_PROGRESS_STORAGE_KEY);
    if (!raw) {
      const legacyCleared = readLegacyClearedLevels();
      if (legacyCleared.length > 0) {
        const maxCleared = legacyCleared[legacyCleared.length - 1].level;
        const nextLevel = maxCleared + 1;
        return {
          progress: {
            currentLevel: nextLevel,
            highestLevel: nextLevel,
            score: 0,
            lang: fallbackLang,
            clearedLevels: legacyCleared,
            magicLevels: { ...DEFAULT_MAGIC_LEVELS },
          },
          hasSavedRun: nextLevel > 1,
        };
      }
      return { progress: createDefaultProgress(fallbackLang), hasSavedRun: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { progress: createDefaultProgress(fallbackLang), hasSavedRun: false };
    }

    const obj = parsed as Record<string, unknown>;
    const currentLevel =
      typeof obj.currentLevel === 'number' &&
      Number.isInteger(obj.currentLevel) &&
      obj.currentLevel >= 1
        ? obj.currentLevel
        : 1;
    const rawHighest =
      typeof obj.highestLevel === 'number' &&
      Number.isInteger(obj.highestLevel) &&
      obj.highestLevel >= 1
        ? obj.highestLevel
        : currentLevel;
    const highestLevel = Math.max(currentLevel, rawHighest);
    const score =
      typeof obj.score === 'number' && Number.isFinite(obj.score) && obj.score >= 0
        ? Math.floor(obj.score)
        : 0;
    const lang: Language = obj.lang === 'en' ? 'en' : obj.lang === 'id' ? 'id' : fallbackLang;
    const clearedLevels = normalizeRecords(obj.clearedLevels);
    const magicLevels = normalizeMagicLevels(obj.magicLevels);
    const boltBefriended = obj.boltBefriended === true;
    const gameCompleted = obj.gameCompleted === true;
    let leaderboard = normalizeLeaderboard(obj.leaderboard);
    if (leaderboard.length === 0) {
      try {
        const rawLb = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
        if (rawLb) leaderboard = normalizeLeaderboard(JSON.parse(rawLb));
      } catch {
        // Ignore storage read failure
      }
    }

    const hasSavedRun =
      currentLevel > 1 ||
      highestLevel > 1 ||
      score > 0 ||
      clearedLevels.length > 0 ||
      boltBefriended ||
      gameCompleted ||
      leaderboard.length > 0 ||
      magicLevels.fire > 1 ||
      magicLevels.ice > 1 ||
      magicLevels.mana > 1;
    return {
      progress: {
        currentLevel,
        highestLevel,
        score,
        lang,
        clearedLevels,
        magicLevels,
        boltBefriended,
        gameCompleted,
        leaderboard,
      },
      hasSavedRun,
    };
  } catch {
    return { progress: createDefaultProgress(fallbackLang), hasSavedRun: false };
  }
}

export function getClearedLevels(): ClearedLevelRecord[] {
  return getSavedProgress().progress.clearedLevels;
}

export function saveClearedLevel(
  record: ClearedLevelRecord,
  lang: Language = getSavedLanguage(),
  magicLevels?: MagicLevels,
): SavedGameProgress {
  const { progress } = getSavedProgress();
  const nextCleared = [...progress.clearedLevels];
  const idx = nextCleared.findIndex((item) => item.level === record.level);

  if (idx >= 0) {
    const prev = nextCleared[idx];
    nextCleared[idx] = {
      level: record.level,
      bestTimeSeconds: Math.min(prev.bestTimeSeconds, record.bestTimeSeconds),
      bestRelics: Math.max(prev.bestRelics, record.bestRelics),
      totalRelics: Math.max(prev.totalRelics, record.totalRelics),
      score: Math.max(prev.score, record.score),
      clearedAt: record.clearedAt,
    };
  } else {
    nextCleared.push(record);
  }

  const nextLevel = record.level + 1;
  const updated: SavedGameProgress = {
    currentLevel: nextLevel,
    highestLevel: Math.max(progress.highestLevel, nextLevel),
    score: Math.max(0, Math.floor(record.score)),
    lang,
    clearedLevels: nextCleared.sort((a, b) => a.level - b.level),
    magicLevels: magicLevels ? normalizeMagicLevels(magicLevels) : normalizeMagicLevels(progress.magicLevels),
    boltBefriended: progress.boltBefriended === true,
    gameCompleted: progress.gameCompleted === true || record.level === FINAL_BOSS_LEVEL,
    leaderboard: progress.leaderboard ?? [],
  };

  writeProgress(updated);
  return updated;
}

export function saveBoltBefriended(
  befriended: boolean,
  lang: Language = getSavedLanguage(),
): SavedGameProgress {
  const { progress } = getSavedProgress();
  const updated: SavedGameProgress = {
    ...progress,
    lang,
    boltBefriended: befriended,
  };
  writeProgress(updated);
  return updated;
}

export function saveMagicLevels(
  magicLevels: MagicLevels,
  lang: Language = getSavedLanguage(),
): SavedGameProgress {
  const { progress } = getSavedProgress();
  const updated: SavedGameProgress = {
    ...progress,
    lang,
    magicLevels: normalizeMagicLevels(magicLevels),
  };
  writeProgress(updated);
  return updated;
}

export function unlockAllLevelsInStorage(
  lang: Language = getSavedLanguage(),
): SavedGameProgress {
  const { progress } = getSavedProgress();
  const updated: SavedGameProgress = {
    ...progress,
    highestLevel: Math.max(progress.highestLevel, FINAL_BOSS_LEVEL),
    boltBefriended: true,
    lang,
  };
  writeProgress(updated);
  return updated;
}

export function saveActiveLevelState(
  currentLevel: number,
  score: number,
  lang: Language,
  magicLevels?: MagicLevels,
): SavedGameProgress {
  const safeLevel = Math.max(1, Math.floor(currentLevel));
  const safeScore = Math.max(0, Math.floor(score));
  const { progress } = getSavedProgress();
  const updated: SavedGameProgress = {
    currentLevel: safeLevel,
    highestLevel: Math.max(progress.highestLevel, safeLevel),
    score: safeScore,
    lang,
    clearedLevels: progress.clearedLevels,
    magicLevels: magicLevels ? normalizeMagicLevels(magicLevels) : normalizeMagicLevels(progress.magicLevels),
    boltBefriended: progress.boltBefriended === true,
    gameCompleted: progress.gameCompleted === true,
    leaderboard: progress.leaderboard ?? [],
  };
  writeProgress(updated);
  return updated;
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'rank' | 'completedAt'>,
  lang: Language = getSavedLanguage(),
): { progress: SavedGameProgress; entry: LeaderboardEntry; isNewRecord: boolean } {
  const { progress } = getSavedProgress();
  const prevTopScore = progress.leaderboard?.[0]?.score ?? -1;
  const newEntry: LeaderboardEntry = {
    id: `run_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    name: entry.name.trim().slice(0, 12) || 'Arif',
    score: Math.max(0, Math.floor(entry.score)),
    totalTimeSeconds: Math.max(0, Math.floor(entry.totalTimeSeconds)),
    totalRelics: Math.max(0, Math.floor(entry.totalRelics)),
    rank: computeFinalRank(entry.score, entry.totalTimeSeconds, entry.totalRelics),
    completedAt: Date.now(),
  };
  const nextLb = normalizeLeaderboard([...(progress.leaderboard ?? []), newEntry]);
  const updated: SavedGameProgress = {
    ...progress,
    lang,
    gameCompleted: true,
    leaderboard: nextLb,
  };
  writeProgress(updated);
  return {
    progress: updated,
    entry: newEntry,
    isNewRecord: newEntry.score > prevTopScore,
  };
}

export function updateLeaderboardEntryName(
  entryId: string,
  name: string,
  lang: Language = getSavedLanguage(),
): SavedGameProgress {
  const { progress } = getSavedProgress();
  const cleanName = name.trim().slice(0, 12) || 'Arif';
  const nextLb = (progress.leaderboard ?? []).map((item) =>
    item.id === entryId ? { ...item, name: cleanName } : item,
  );
  const updated: SavedGameProgress = {
    ...progress,
    lang,
    leaderboard: nextLb,
  };
  writeProgress(updated);
  return updated;
}

export function updateLanguageInStorage(lang: Language): void {
  saveLanguage(lang);
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(GAME_PROGRESS_STORAGE_KEY);
    if (!raw) return;
    const { progress, hasSavedRun } = getSavedProgress();
    if (hasSavedRun) {
      writeProgress({ ...progress, lang });
    }
  } catch {
    // Ignore storage failures
  }
}

export function resetSavedProgress(lang: Language): SavedGameProgress {
  const fresh = createDefaultProgress(lang);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(GAME_PROGRESS_STORAGE_KEY);
      window.localStorage.removeItem(CLEARED_LEVELS_STORAGE_KEY);
      window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
      saveLanguage(lang);
    } catch {
      // Ignore storage failures
    }
  }
  return fresh;
}
