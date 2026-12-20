import { GRADE, GRADE_RANK, bestGrade } from "./Scoring.js";
import { detectDeviceProfile } from "../utils/device.js";

// Keep the existing storage key so players upgrading from v2 keep their progress.
const STORAGE_KEY = "invictus_shadow_shift_save_v2";
const SAVE_VERSION = 3;
const QUALITY_VALUES = new Set(["low", "medium", "high"]);

function clampNumber(value, min, max, fallback) {
  const num = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function toBool(value, fallback) {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

export function createDefaultSave(profile = detectDeviceProfile()) {
  return {
    version: SAVE_VERSION,
    unlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    settings: {
      music: 0.6,
      sfx: 0.8,
      muted: false,
      vibration: true,
      leftHanded: false,
      quality: profile?.quality || "medium",
      cameraSensitivity: 1.0,
      cameraDistance: 10.2,
      controlSensitivity: 1.0,
      largeText: false,
      reducedMotion: Boolean(profile?.reducedMotion)
    }
  };
}

export function sanitizeSettings(raw, fallback) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    music: clampNumber(src.music, 0, 1, fallback.music),
    sfx: clampNumber(src.sfx, 0, 1, fallback.sfx),
    muted: toBool(src.muted, fallback.muted),
    vibration: toBool(src.vibration, fallback.vibration),
    leftHanded: toBool(src.leftHanded, fallback.leftHanded),
    quality: QUALITY_VALUES.has(src.quality) ? src.quality : fallback.quality,
    cameraSensitivity: clampNumber(src.cameraSensitivity, 0.4, 2.0, fallback.cameraSensitivity),
    cameraDistance: clampNumber(src.cameraDistance, 6.5, 14.5, fallback.cameraDistance),
    controlSensitivity: clampNumber(src.controlSensitivity, 0.6, 1.6, fallback.controlSensitivity),
    largeText: toBool(src.largeText, fallback.largeText),
    reducedMotion: toBool(src.reducedMotion, fallback.reducedMotion)
  };
}

/**
 * Local persistence with corrupt-save recovery, storage injection (for tests),
 * schema sanitization, and best-score tracking.
 */
export class SaveManager {
  constructor({ storage = null, totalLevels = 10, profile = undefined } = {}) {
    this.storage = storage || (typeof window !== "undefined" ? window.localStorage : null);
    this.totalLevels = Math.max(1, totalLevels);
    this.defaultSaveFactory = () => createDefaultSave(profile === undefined ? detectDeviceProfile() : profile);
    this.data = this.load();
  }

  _sanitize(parsed) {
    const fallback = this.defaultSaveFactory();
    if (!parsed || typeof parsed !== "object") return fallback;

    const maxLevel = this.totalLevels;
    const completedLevels = Array.from(
      new Set(
        (Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [])
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= maxLevel)
      )
    ).sort((a, b) => a - b);

    const bestScores = {};
    if (parsed.bestScores && typeof parsed.bestScores === "object") {
      for (const [key, rec] of Object.entries(parsed.bestScores)) {
        const levelId = Number(key);
        if (!Number.isInteger(levelId) || levelId < 1 || levelId > maxLevel || !rec || typeof rec !== "object") {
          continue;
        }
        const grade = GRADE_RANK[rec.grade] ? rec.grade : GRADE.BRONZE;
        const crystals = Math.max(0, Math.floor(clampNumber(rec.crystals, 0, 999, 0)));
        const totalCrystals = Math.max(crystals, Math.floor(clampNumber(rec.totalCrystals, 0, 999, crystals)));
        const timeSeconds = clampNumber(rec.timeSeconds, 0, 100000, 0);
        bestScores[levelId] = {
          grade,
          crystals,
          totalCrystals,
          timeSeconds: Number(timeSeconds.toFixed(2))
        };
      }
    }

    const highestCleared = completedLevels.length ? Math.max(...completedLevels) : 0;
    const unlockedLevel = Math.min(
      maxLevel,
      Math.max(
        1,
        highestCleared + 1,
        Math.floor(clampNumber(parsed.unlockedLevel, 1, maxLevel, 1))
      )
    );

    return {
      version: SAVE_VERSION,
      unlockedLevel,
      completedLevels,
      bestScores,
      settings: sanitizeSettings(parsed.settings, fallback.settings)
    };
  }

  load() {
    const fallback = this.defaultSaveFactory();
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      return this._sanitize(JSON.parse(raw));
    } catch {
      return fallback;
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  getSettings() {
    return this.data.settings;
  }

  updateSettings(partial) {
    this.data.settings = sanitizeSettings({ ...this.data.settings, ...partial }, this.data.settings);
    this.save();
    return this.data.settings;
  }

  /**
   * Record a level clear, keeping the best grade / crystal count / time independently.
   * @returns {{ isFirstClear: boolean, isNewBestGrade: boolean, isNewBestTime: boolean, previousBest: object|null, record: object }}
   */
  recordLevelComplete(levelId, { grade, crystals, totalCrystals, timeSeconds }) {
    const prev = this.data.bestScores[levelId] || null;
    const isFirstClear = !prev;
    const nextGrade = GRADE_RANK[grade] ? grade : GRADE.BRONZE;
    const mergedGrade = prev ? bestGrade(prev.grade, nextGrade) : nextGrade;

    const bestCrystals = prev ? Math.max(prev.crystals || 0, crystals) : crystals;
    const isNewBestTime = !prev || timeSeconds < prev.timeSeconds;
    const bestTime = prev ? Math.min(prev.timeSeconds, timeSeconds) : timeSeconds;

    const record = {
      grade: mergedGrade,
      crystals: bestCrystals,
      totalCrystals,
      timeSeconds: Number(bestTime.toFixed(2))
    };
    this.data.bestScores[levelId] = record;

    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
      this.data.completedLevels.sort((a, b) => a - b);
    }

    if (levelId >= this.data.unlockedLevel) {
      this.data.unlockedLevel = Math.min(this.totalLevels, levelId + 1);
    }

    this.save();

    return {
      isFirstClear,
      isNewBestGrade: !prev || GRADE_RANK[mergedGrade] > GRADE_RANK[prev.grade],
      isNewBestTime,
      previousBest: prev,
      record
    };
  }

  getLevelRecord(levelId) {
    return this.data.bestScores[levelId] || null;
  }

  getBestTime(levelId) {
    const rec = this.data.bestScores[levelId];
    return rec ? rec.timeSeconds : null;
  }

  getTotalCrystalsCollected() {
    return Object.values(this.data.bestScores).reduce((sum, r) => sum + (r.crystals || 0), 0);
  }

  getTotalGoldMedals() {
    return Object.values(this.data.bestScores).filter((r) => r.grade === GRADE.GOLD).length;
  }

  getCampaignStats(totalCrystals = 0) {
    return {
      cleared: this.data.completedLevels.length,
      totalLevels: this.totalLevels,
      unlockedLevel: this.data.unlockedLevel,
      crystals: this.getTotalCrystalsCollected(),
      totalCrystals,
      goldMedals: this.getTotalGoldMedals()
    };
  }

  resetProgress() {
    const currentSettings = { ...this.data.settings };
    this.data = this.defaultSaveFactory();
    this.data.settings = currentSettings;
    this.save();
  }
}

export { STORAGE_KEY, SAVE_VERSION };
