/**
 * Storage Wrapper - localStorage with try/catch and defaults
 * Handles persistence for settings, scores, achievements
 */

const STORAGE_KEY = 'iamabutton';

const DEFAULTS = {
  // Settings
  mute: false,
  reducedMotion: false,
  digitsArabic: true,
  vibration: true,

  // Game progress
  bestScore: 0,
  totalLinksCollected: 0,
  totalEnemiesDefeated: 0,
  totalPlayTime: 0,
  levelsCompleted: {}, // levelId -> { bestTime, bestScore, noDamageCount }
  endlessBestWave: 0,
  endlessBestScore: 0,

  // Achievements
  achievements: {}, // achievementId -> { unlocked: true, timestamp }

  // Statistics
  stats: {
    gamesPlayed: 0,
    deaths: 0,
    dashesUsed: 0,
    tabSwitches: 0,
    resizes: 0,
    damageTaken: 0,
    damageDealt: 0,
  },

  // Meta
  version: '1.0.0',
  firstPlay: null,
  lastPlay: null,
};

class Storage {
  constructor() {
    this.data = { ...DEFAULTS };
    this.load();
  }

  load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Deep merge with defaults to handle new fields
        this.data = this.deepMerge(DEFAULTS, parsed);
      }
    } catch (e) {
      console.warn('Failed to load from localStorage:', e);
      this.data = { ...DEFAULTS };
    }
    return this.data;
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
      return false;
    }
  }

  deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  // Settings
  getMute() {
    return this.data.mute;
  }

  setMute(value) {
    this.data.mute = Boolean(value);
    return this.save();
  }

  getReducedMotion() {
    return this.data.reducedMotion;
  }

  setReducedMotion(value) {
    this.data.reducedMotion = Boolean(value);
    return this.save();
  }

  getDigitsArabic() {
    return this.data.digitsArabic;
  }

  setDigitsArabic(value) {
    this.data.digitsArabic = Boolean(value);
    return this.save();
  }

  getVibration() {
    return this.data.vibration;
  }

  setVibration(value) {
    this.data.vibration = Boolean(value);
    return this.save();
  }

  // Scores
  getBestScore() {
    return this.data.bestScore;
  }

  setBestScore(score) {
    if (score > this.data.bestScore) {
      this.data.bestScore = score;
      return this.save();
    }
    return false;
  }

  getLevelBest(levelId) {
    return this.data.levelsCompleted[levelId] || { bestTime: null, bestScore: 0, noDamageCount: 0 };
  }

  setLevelBest(levelId, { time, score, noDamage }) {
    const current = this.data.levelsCompleted[levelId] || {
      bestTime: null,
      bestScore: 0,
      noDamageCount: 0,
    };
    let updated = false;

    if (time !== null && (current.bestTime === null || time < current.bestTime)) {
      current.bestTime = time;
      updated = true;
    }
    if (score > current.bestScore) {
      current.bestScore = score;
      updated = true;
    }
    if (noDamage) {
      current.noDamageCount = (current.noDamageCount || 0) + 1;
      updated = true;
    }

    if (updated) {
      this.data.levelsCompleted[levelId] = current;
      return this.save();
    }
    return false;
  }

  getEndlessBestWave() {
    return this.data.endlessBestWave;
  }

  setEndlessBestWave(wave) {
    if (wave > this.data.endlessBestWave) {
      this.data.endlessBestWave = wave;
      return this.save();
    }
    return false;
  }

  getEndlessBestScore() {
    return this.data.endlessBestScore;
  }

  setEndlessBestScore(score) {
    if (score > this.data.endlessBestScore) {
      this.data.endlessBestScore = score;
      return this.save();
    }
    return false;
  }

  // Totals
  addLinksCollected(count) {
    this.data.totalLinksCollected += count;
    return this.save();
  }

  addEnemiesDefeated(count) {
    this.data.totalEnemiesDefeated += count;
    return this.save();
  }

  addPlayTime(seconds) {
    this.data.totalPlayTime += seconds;
    return this.save();
  }

  // Achievements
  getAchievement(id) {
    return this.data.achievements[id] || { unlocked: false };
  }

  isAchievementUnlocked(id) {
    return this.data.achievements[id]?.unlocked === true;
  }

  unlockAchievement(id) {
    if (!this.data.achievements[id]?.unlocked) {
      this.data.achievements[id] = {
        unlocked: true,
        timestamp: Date.now(),
      };
      return this.save();
    }
    return false;
  }

  getUnlockedAchievements() {
    return Object.entries(this.data.achievements)
      .filter(([, v]) => v.unlocked)
      .map(([id]) => id);
  }

  // Statistics
  incrementStat(stat, value = 1) {
    if (this.data.stats[stat] !== undefined) {
      this.data.stats[stat] += value;
      return this.save();
    }
    return false;
  }

  getStat(stat) {
    return this.data.stats[stat] || 0;
  }

  getAllStats() {
    return { ...this.data.stats };
  }

  // Meta
  recordFirstPlay() {
    if (!this.data.firstPlay) {
      this.data.firstPlay = Date.now();
      return this.save();
    }
  }

  recordPlay() {
    this.data.lastPlay = Date.now();
    this.data.stats.gamesPlayed++;
    return this.save();
  }

  // Reset
  resetAll() {
    this.data = { ...DEFAULTS };
    return this.save();
  }

  resetProgress() {
    this.data.bestScore = 0;
    this.data.totalLinksCollected = 0;
    this.data.totalEnemiesDefeated = 0;
    this.data.totalPlayTime = 0;
    this.data.levelsCompleted = {};
    this.data.endlessBestWave = 0;
    this.data.endlessBestScore = 0;
    this.data.achievements = {};
    this.data.stats = { ...DEFAULTS.stats };
    return this.save();
  }

  // Export/Import for backup
  exportData() {
    return JSON.stringify(this.data, null, 2);
  }

  importData(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      this.data = this.deepMerge(DEFAULTS, parsed);
      return this.save();
    } catch (e) {
      console.warn('Failed to import data:', e);
      return false;
    }
  }
}

// Singleton instance
export const storage = new Storage();
