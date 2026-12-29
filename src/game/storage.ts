import {
  ACHIEVEMENTS,
  LevelCompletionContext,
  SECRET_COLLECTIBLES,
  evaluateLevelAchievements,
  evaluateLiveAchievements,
} from './progression';
import {
  GameModeId,
  LEVEL_COUNT,
  OutfitId,
  PlayModeId,
  PlayerStats,
  RankId,
  SAVE_SCHEMA_VERSION,
  SaveData,
  TouchHandedness,
  UserSettings,
} from './types';

const STORAGE_KEY = 'antuan';
const RANK_ORDER: RankId[] = ['BRONCE', 'PLATA', 'ORO'];
const VALID_OUTFITS: OutfitId[] = ['clasico', 'granjero', 'gala'];
const VALID_PLAY_MODES: PlayModeId[] = ['normal', 'challenge', 'speedrun'];
const VALID_HANDEDNESS: TouchHandedness[] = ['right', 'left'];
const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));
const VALID_SECRET_IDS = new Set(SECRET_COLLECTIBLES.map((s) => s.id));

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function createDefaultSettings(): UserSettings {
  return {
    musicVolume: 0.78,
    sfxVolume: 0.9,
    ambienceEnabled: true,
    hapticsEnabled: true,
    touchScale: 1.0,
    touchOpacity: 0.92,
    touchOffsetY: 0,
    touchHandedness: 'right',
  };
}

export function createDefaultStats(): PlayerStats {
  return {
    totalPlaySeconds: 0,
    levelsCompleted: 0,
    starsCollected: 0,
    deaths: 0,
    distanceMeters: 0,
    sessions: 0,
    bestTimes: {},
    bestScores: {},
    bestStars: {},
    usedModes: [],
    challengeClears: [],
    noDamageClears: [],
  };
}

export function createDefaultSave(): SaveData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    unlocked: 1,
    lastLevel: 1,
    playMode: 'normal',
    best: {},
    muted: false,
    music: true,
    outfit: 'clasico',
    settings: createDefaultSettings(),
    stats: createDefaultStats(),
    achievements: [],
    discoveredSecrets: [],
  };
}

function sanitizeRankMap(raw: unknown): Record<number, RankId> {
  const out: Record<number, RankId> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const lvl = Number(k);
    if (
      Number.isInteger(lvl) &&
      lvl >= 1 &&
      lvl <= LEVEL_COUNT &&
      RANK_ORDER.includes(v as RankId)
    ) {
      out[lvl] = v as RankId;
    }
  }
  return out;
}

function sanitizeNumericLevelMap(raw: unknown, minVal = 0): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const lvl = Number(k);
    const num = Number(v);
    if (Number.isInteger(lvl) && lvl >= 1 && lvl <= LEVEL_COUNT && Number.isFinite(num) && num >= minVal) {
      out[lvl] = num;
    }
  }
  return out;
}

function sanitizeNumberArray(raw: unknown, minVal: number, maxVal: number): number[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<number>();
  for (const item of raw) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= minVal && n <= maxVal) {
      unique.add(n);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Pure, schema-versioned save parser & migrator (supports v1 -> v2 migration and corrupted save recovery).
 */
export function migrateAndValidateSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }
  const src = raw as Record<string, unknown>;
  const best = sanitizeRankMap(src.best);

  let unlocked = Math.floor(clampNumber(src.unlocked, 1, LEVEL_COUNT, 1));
  // Preserve backwards compatibility with earlier 3-level saves and rank maps
  if (best[3]) {
    unlocked = Math.max(unlocked, 4);
  }
  for (let lvl = 1; lvl <= LEVEL_COUNT; lvl++) {
    if (best[lvl]) {
      unlocked = Math.max(unlocked, Math.min(LEVEL_COUNT, lvl + 1));
    }
  }

  const rawSettings =
    src.settings && typeof src.settings === 'object'
      ? (src.settings as Record<string, unknown>)
      : {};
  const defaultSettings = createDefaultSettings();
  const settings: UserSettings = {
    musicVolume: clampNumber(rawSettings.musicVolume, 0, 1, defaultSettings.musicVolume),
    sfxVolume: clampNumber(rawSettings.sfxVolume, 0, 1, defaultSettings.sfxVolume),
    ambienceEnabled:
      rawSettings.ambienceEnabled === undefined
        ? defaultSettings.ambienceEnabled
        : Boolean(rawSettings.ambienceEnabled),
    hapticsEnabled:
      rawSettings.hapticsEnabled === undefined
        ? defaultSettings.hapticsEnabled
        : Boolean(rawSettings.hapticsEnabled),
    touchScale: clampNumber(rawSettings.touchScale, 0.8, 1.25, defaultSettings.touchScale),
    touchOpacity: clampNumber(rawSettings.touchOpacity, 0.45, 1, defaultSettings.touchOpacity),
    touchOffsetY: Math.round(clampNumber(rawSettings.touchOffsetY, 0, 40, defaultSettings.touchOffsetY)),
    touchHandedness: VALID_HANDEDNESS.includes(rawSettings.touchHandedness as TouchHandedness)
      ? (rawSettings.touchHandedness as TouchHandedness)
      : defaultSettings.touchHandedness,
  };

  const rawStats =
    src.stats && typeof src.stats === 'object' ? (src.stats as Record<string, unknown>) : {};
  const clearedCount = Object.keys(best).length;
  const stats: PlayerStats = {
    totalPlaySeconds: Math.round(clampNumber(rawStats.totalPlaySeconds, 0, 1e9, 0)),
    levelsCompleted: Math.max(
      clearedCount,
      Math.floor(clampNumber(rawStats.levelsCompleted, 0, 1e6, clearedCount))
    ),
    starsCollected: Math.floor(clampNumber(rawStats.starsCollected, 0, 1e6, 0)),
    deaths: Math.floor(clampNumber(rawStats.deaths, 0, 1e6, 0)),
    distanceMeters: Math.round(clampNumber(rawStats.distanceMeters, 0, 1e9, 0)),
    sessions: Math.floor(clampNumber(rawStats.sessions, 0, 1e6, 0)),
    bestTimes: sanitizeNumericLevelMap(rawStats.bestTimes, 0.1),
    bestScores: sanitizeNumericLevelMap(rawStats.bestScores, 0),
    bestStars: sanitizeNumericLevelMap(rawStats.bestStars, 0),
    usedModes: sanitizeNumberArray(rawStats.usedModes, 0, 5) as GameModeId[],
    challengeClears: sanitizeNumberArray(rawStats.challengeClears, 1, LEVEL_COUNT),
    noDamageClears: sanitizeNumberArray(rawStats.noDamageClears, 1, LEVEL_COUNT),
  };

  const achievements = Array.isArray(src.achievements)
    ? Array.from(
        new Set(
          src.achievements.filter(
            (id): id is string => typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id)
          )
        )
      )
    : [];

  const discoveredSecrets = Array.isArray(src.discoveredSecrets)
    ? Array.from(
        new Set(
          src.discoveredSecrets.filter(
            (id): id is string => typeof id === 'string' && VALID_SECRET_IDS.has(id)
          )
        )
      )
    : [];

  const merged: SaveData = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    unlocked,
    lastLevel: Math.floor(clampNumber(src.lastLevel, 1, unlocked, Math.min(unlocked, 1))),
    playMode: VALID_PLAY_MODES.includes(src.playMode as PlayModeId)
      ? (src.playMode as PlayModeId)
      : 'normal',
    best,
    muted: Boolean(src.muted),
    music: src.music !== false,
    outfit: VALID_OUTFITS.includes(src.outfit as OutfitId)
      ? (src.outfit as OutfitId)
      : 'clasico',
    settings,
    stats,
    achievements,
    discoveredSecrets,
  };

  // Backfill clear-based achievements cleanly when migrating an existing v1 save
  if (merged.best[1] && !merged.achievements.includes('first_clear')) {
    merged.achievements.push('first_clear');
  }
  if (Object.values(merged.best).includes('ORO') && !merged.achievements.includes('gold_stars')) {
    merged.achievements.push('gold_stars');
  }

  return merged;
}

export function loadSave(): SaveData {
  try {
    if (typeof localStorage === 'undefined') return createDefaultSave();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed: unknown = JSON.parse(raw);
    return migrateAndValidateSave(parsed);
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function recordSessionStart(current: SaveData): SaveData {
  const next: SaveData = {
    ...current,
    stats: {
      ...current.stats,
      sessions: current.stats.sessions + 1,
    },
  };
  persistSave(next);
  return next;
}

export interface LiveProgressDelta {
  playSecondsDelta?: number;
  distanceMetersDelta?: number;
  starsDelta?: number;
  deathsDelta?: number;
  usedMode?: GameModeId;
  discoveredSecretId?: string;
}

export function recordLiveProgress(
  current: SaveData,
  delta: LiveProgressDelta
): { save: SaveData; newAchievements: string[]; isNewSecret: boolean } {
  const usedModes =
    delta.usedMode !== undefined && !current.stats.usedModes.includes(delta.usedMode)
      ? [...current.stats.usedModes, delta.usedMode]
      : current.stats.usedModes;

  const isNewSecret = Boolean(
    delta.discoveredSecretId &&
      VALID_SECRET_IDS.has(delta.discoveredSecretId) &&
      !current.discoveredSecrets.includes(delta.discoveredSecretId)
  );
  const discoveredSecrets = isNewSecret && delta.discoveredSecretId
    ? [...current.discoveredSecrets, delta.discoveredSecretId]
    : current.discoveredSecrets;

  const draft: SaveData = {
    ...current,
    discoveredSecrets,
    stats: {
      ...current.stats,
      totalPlaySeconds: current.stats.totalPlaySeconds + Math.max(0, Math.round(delta.playSecondsDelta ?? 0)),
      distanceMeters: current.stats.distanceMeters + Math.max(0, Math.round(delta.distanceMetersDelta ?? 0)),
      starsCollected: current.stats.starsCollected + Math.max(0, Math.floor(delta.starsDelta ?? 0)),
      deaths: current.stats.deaths + Math.max(0, Math.floor(delta.deathsDelta ?? 0)),
      usedModes,
    },
  };

  const newAchievements = evaluateLiveAchievements(draft);
  const next: SaveData =
    newAchievements.length > 0
      ? { ...draft, achievements: [...draft.achievements, ...newAchievements] }
      : draft;

  persistSave(next);
  return { save: next, newAchievements, isNewSecret };
}

export interface LevelCompletionRecord {
  level: number;
  rank: RankId;
  stars: number;
  score: number;
  clearSeconds: number;
  damageTaken: number;
  playMode: PlayModeId;
  distanceMeters: number;
}

export function recordLevelCompletion(
  current: SaveData,
  record: LevelCompletionRecord
): { save: SaveData; newAchievements: string[]; isNewBestTime: boolean } {
  const prevRank = current.best[record.level];
  const keepPrevRank =
    prevRank !== undefined && RANK_ORDER.indexOf(prevRank) > RANK_ORDER.indexOf(record.rank);

  const prevBestTime = current.stats.bestTimes[record.level];
  const roundedTime = Math.round(record.clearSeconds * 10) / 10;
  const isNewBestTime =
    roundedTime > 0 && (prevBestTime === undefined || roundedTime < prevBestTime);

  const prevBestScore = current.stats.bestScores[record.level] ?? 0;
  const prevBestStars = current.stats.bestStars[record.level] ?? 0;

  const challengeClears =
    record.playMode === 'challenge' && !current.stats.challengeClears.includes(record.level)
      ? [...current.stats.challengeClears, record.level]
      : current.stats.challengeClears;

  const noDamageClears =
    record.damageTaken === 0 && !current.stats.noDamageClears.includes(record.level)
      ? [...current.stats.noDamageClears, record.level]
      : current.stats.noDamageClears;

  const nextUnlocked = Math.max(current.unlocked, Math.min(LEVEL_COUNT, record.level + 1));

  const draft: SaveData = {
    ...current,
    unlocked: nextUnlocked,
    lastLevel: Math.min(LEVEL_COUNT, record.level + 1),
    best: {
      ...current.best,
      [record.level]: keepPrevRank ? prevRank : record.rank,
    },
    stats: {
      ...current.stats,
      levelsCompleted: current.stats.levelsCompleted + 1,
      distanceMeters: current.stats.distanceMeters + Math.max(0, Math.round(record.distanceMeters)),
      bestTimes: {
        ...current.stats.bestTimes,
        [record.level]: isNewBestTime ? roundedTime : prevBestTime ?? roundedTime,
      },
      bestScores: {
        ...current.stats.bestScores,
        [record.level]: Math.max(prevBestScore, record.score),
      },
      bestStars: {
        ...current.stats.bestStars,
        [record.level]: Math.max(prevBestStars, record.stars),
      },
      challengeClears,
      noDamageClears,
    },
  };

  const ctx: LevelCompletionContext = {
    level: record.level,
    rank: record.rank,
    clearSeconds: roundedTime,
    damageTaken: record.damageTaken,
    playMode: record.playMode,
  };
  const newAchievements = evaluateLevelAchievements(draft, ctx);

  const next: SaveData =
    newAchievements.length > 0
      ? { ...draft, achievements: [...draft.achievements, ...newAchievements] }
      : draft;

  persistSave(next);
  return { save: next, newAchievements, isNewBestTime };
}
