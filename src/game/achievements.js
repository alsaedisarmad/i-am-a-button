/**
 * Achievements System - Tracks and unlocks achievements
 * Exports an Achievements object with list and methods for testing
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';

// Achievement definitions matching test expectations
const achievementDefinitions = {
  firstBlood: {
    id: 'firstBlood',
    name: 'أول دم',
    desc: 'اهزم أول عدو',
    icon: '⚔️',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.enemiesKilled >= 1,
  },
  firstSteps: {
    id: 'firstSteps',
    name: 'أول خطوة',
    desc: 'اجمع أول رابط',
    icon: '🔗',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.totalLinksCollected >= 1,
  },
  linkCollector: {
    id: 'linkCollector',
    name: 'جامع الروابط',
    desc: 'اجمع 50 رابطاً إجمالاً',
    icon: '📚',
    unlocked: false,
    progress: 0,
    maxProgress: 50,
    check: (state) => state.stats.totalLinksCollected >= 50,
  },
  cookieMonster: {
    id: 'cookieMonster',
    name: 'وحش الكوكيز',
    desc: 'اهزم 20 كوكي',
    icon: '🍪',
    unlocked: false,
    progress: 0,
    maxProgress: 20,
    check: (state) => state.stats.cookiesCrushed >= 20,
  },
  captchaSolver: {
    id: 'captchaSolver',
    name: 'حلال الكابتشا',
    desc: 'حل 10 كابتشا',
    icon: '🤖',
    unlocked: false,
    progress: 0,
    maxProgress: 10,
    check: (state) => state.stats.captchasSolved >= 10,
  },
  popupBlocker: {
    id: 'popupBlocker',
    name: 'مانع النوافذ',
    desc: 'أغلق 15 نافذة منبثقة',
    icon: '🚫',
    unlocked: false,
    progress: 0,
    maxProgress: 15,
    check: (state) => state.stats.popupsClosed >= 15,
  },
  speedRunner: {
    id: 'speedRunner',
    name: 'عداء السرعة',
    desc: 'أكمل مستوى في أقل من 30 ثانية',
    icon: '⚡',
    unlocked: false,
    progress: 0,
    maxProgress: 30,
    check: (state) => state.stats.perfectLevels >= 1 && state.timeSurvived < 30000,
  },
  pacifist: {
    id: 'pacifist',
    name: 'مسالم',
    desc: 'أكمل مستوى دون استخدام الانطلاق',
    icon: '🕊️',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.noDashLevels >= 1,
  },
  ironButton: {
    id: 'ironButton',
    name: 'زرّ حديدي',
    desc: 'أكمل مستوى دون تلقي ضرر',
    icon: '🛡️',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.perfectLevels >= 1,
  },
  level5Complete: {
    id: 'level5Complete',
    name: 'مكتمل المستوى 5',
    desc: 'اهزم اللعبة',
    icon: '🏆',
    unlocked: false,
    progress: 0,
    maxProgress: 5,
    check: (state) => state.stats.levelsCompleted >= 5,
  },
  endlessSurvivor: {
    id: 'endlessSurvivor',
    name: 'ناجٍ لانهائي',
    desc: 'صل للموجة 10 في الوضع اللانهائي',
    icon: '∞',
    unlocked: false,
    progress: 0,
    maxProgress: 10,
    check: (state) => state.stats.endlessWavesSurvived >= 10,
  },
  tabSwitcher: {
    id: 'tabSwitcher',
    name: 'مبدل التبويبات',
    desc: 'بدّل التبويب 5 مرات في لعبة واحدة',
    icon: '🔄',
    unlocked: false,
    progress: 0,
    maxProgress: 5,
    check: (state) => state.stats.tabSwitches >= 5,
  },
  resizeMaster: {
    id: 'resizeMaster',
    name: 'مغير الأحجام',
    desc: 'غيّر حجم النافذة 10 مرات',
    icon: '📐',
    unlocked: false,
    progress: 0,
    maxProgress: 10,
    check: (state) => state.stats.resizes >= 10,
  },
  freezeSurvivor: {
    id: 'freezeSurvivor',
    name: 'ناجٍ من التجميد',
    desc: 'انجُ من التجميد الوهمي',
    icon: '❄️',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.fakeFreezesSurvived >= 1,
  },
  adminDefeated: {
    id: 'adminDefeated',
    name: 'المدير مهزوم',
    desc: 'اهزم مدير النظام',
    icon: '👑',
    unlocked: false,
    progress: 0,
    maxProgress: 1,
    check: (state) => state.stats.adminDefeated >= 1,
  },
  highScorer: {
    id: 'highScorer',
    name: 'صاحب النقاط العالية',
    desc: 'صل لـ 10000 نقطة',
    icon: '💯',
    unlocked: false,
    progress: 0,
    maxProgress: 10000,
    check: (state) => state.stats.totalScore >= 10000,
  },
  marathonRunner: {
    id: 'marathonRunner',
    name: 'عداء الماراثون',
    desc: 'العب لمدة ساعة إجمالاً',
    icon: '🏃',
    unlocked: false,
    progress: 0,
    maxProgress: 3600000,
    check: (state) => state.stats.totalPlayTime >= 3600000,
  },
  perfectionist: {
    id: 'perfectionist',
    name: 'كمالي',
    desc: 'افتح كل الإنجازات',
    icon: '✨',
    unlocked: false,
    progress: 0,
    maxProgress: 17, // All other achievements
    check: (state) => {
      // Check if all other achievements are unlocked
      const otherAchievements = Object.values(Achievements.list).filter(
        (a) => a.id !== 'perfectionist',
      );
      return otherAchievements.every((a) => a.unlocked);
    },
  },
};

// Create the Achievements object that tests expect
export const Achievements = {
  list: achievementDefinitions,

  init(unlockedIds = []) {
    Object.values(this.list).forEach((achievement) => {
      achievement.unlocked = unlockedIds.includes(achievement.id);
      achievement.progress = 0;
    });
  },

  checkAll() {
    const state = GameState;
    for (const achievement of Object.values(this.list)) {
      if (!achievement.unlocked && achievement.check(state)) {
        achievement.unlocked = true;
        achievement.progress = achievement.maxProgress;
        // Trigger toast notification
        this.showToast(achievement);
      } else if (!achievement.unlocked) {
        // Update progress
        this.updateProgress(achievement, state);
      }
    }
    // Save to localStorage
    this.save();
  },

  updateProgress(achievement, state) {
    // Calculate progress based on achievement type
    switch (achievement.id) {
      case 'linkCollector':
        achievement.progress = Math.min(state.stats.totalLinksCollected, achievement.maxProgress);
        break;
      case 'cookieMonster':
        achievement.progress = Math.min(state.stats.cookiesCrushed, achievement.maxProgress);
        break;
      case 'captchaSolver':
        achievement.progress = Math.min(state.stats.captchasSolved, achievement.maxProgress);
        break;
      case 'popupBlocker':
        achievement.progress = Math.min(state.stats.popupsClosed, achievement.maxProgress);
        break;
      case 'speedRunner':
        achievement.progress = state.timeSurvived
          ? Math.min(30000 - state.timeSurvived, achievement.maxProgress)
          : 0;
        break;
      case 'endlessSurvivor':
        achievement.progress = Math.min(state.stats.endlessWavesSurvived, achievement.maxProgress);
        break;
      case 'tabSwitcher':
        achievement.progress = Math.min(state.stats.tabSwitches, achievement.maxProgress);
        break;
      case 'resizeMaster':
        achievement.progress = Math.min(state.stats.resizes, achievement.maxProgress);
        break;
      case 'highScorer':
        achievement.progress = Math.min(state.stats.totalScore, achievement.maxProgress);
        break;
      case 'marathonRunner':
        achievement.progress = Math.min(state.stats.totalPlayTime, achievement.maxProgress);
        break;
      case 'perfectionist':
        const unlockedCount = Object.values(this.list).filter(
          (a) => a.unlocked && a.id !== 'perfectionist',
        ).length;
        achievement.progress = Math.min(unlockedCount, achievement.maxProgress);
        break;
      default:
        achievement.progress = achievement.unlocked ? achievement.maxProgress : 0;
    }
  },

  showToast(achievement) {
    // This will be called by the game to show toast notifications
    if (window.toastManager) {
      window.toastManager.show(achievement.name, achievement.desc, 'achievement');
    }
  },

  save() {
    const data = {};
    Object.values(this.list).forEach((achievement) => {
      data[achievement.id] = {
        unlocked: achievement.unlocked,
        progress: achievement.progress,
      };
    });
    try {
      localStorage.setItem('iab_achievements', JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save achievements:', e);
    }
  },

  load(saved) {
    if (!saved) { return; }
    Object.entries(saved).forEach(([id, data]) => {
      if (this.list[id]) {
        this.list[id].unlocked = data.unlocked || false;
        this.list[id].progress = data.progress || 0;
      }
    });
  },

  getUnlocked() {
    return Object.values(this.list).filter((a) => a.unlocked);
  },

  getLocked() {
    return Object.values(this.list).filter((a) => !a.unlocked);
  },

  getProgress(achievementId) {
    const achievement = this.list[achievementId];
    return achievement ? achievement.progress : 0;
  },

  isUnlocked(achievementId) {
    const achievement = this.list[achievementId];
    return achievement ? achievement.unlocked : false;
  },
};

// Also export a class for backward compatibility with game code
export class AchievementsSystem {
  constructor() {
    this.unlocked = new Set();
    this.newlyUnlocked = [];
    this.toastQueue = [];
  }

  init(unlockedIds = []) {
    this.unlocked = new Set(unlockedIds);
    this.newlyUnlocked = [];
    this.toastQueue = [];
    // Sync with Achievements.list
    Object.values(Achievements.list).forEach((a) => {
      if (a.unlocked) { this.unlocked.add(a.id); }
    });
  }

  checkAll() {
    Achievements.checkAll();
    // Sync unlocked set
    Object.values(Achievements.list).forEach((a) => {
      if (a.unlocked) { this.unlocked.add(a.id); }
    });
  }

  checkLevelComplete(levelId, levelTime, noDamage) {
    // Update stats
    GameState.stats.levelsCompleted++;
    if (levelTime < (GameState.stats.bestLevelTime || Infinity)) {
      GameState.stats.bestLevelTime = levelTime;
    }
    if (noDamage) {
      GameState.stats.noDamageLevels++;
      GameState.levelNoDamage = true;
    }

    // Check level-specific achievements
    if (levelId === 5) {
      GameState.stats.adminKills++;
    }

    this.checkAll();
  }

  checkEndlessWave(wave) {
    GameState.stats.endlessWaveReached = Math.max(GameState.stats.endlessWaveReached, wave);
    this.checkAll();
  }

  onEnemyKill(type) {
    GameState.stats.enemiesKilled++;
    switch (type) {
      case 'cookie':
        GameState.stats.cookieKills++;
        break;
      case 'captcha':
        GameState.stats.captchaKills++;
        break;
      case 'popup':
        GameState.stats.popupKills++;
        break;
      case 'loadingBar':
        GameState.stats.loadingBarKills++;
        break;
      case 'notResponding':
        GameState.stats.notRespondingKills++;
        break;
      case 'admin':
        GameState.stats.adminKills++;
        break;
    }
    this.checkAll();
  }

  onLinkCollected() {
    GameState.stats.linksCollected++;
    this.checkAll();
  }

  onDash() {
    GameState.stats.dashesUsed++;
    this.checkAll();
  }

  onTabSwitch() {
    GameState.stats.tabSwitches++;
    this.checkAll();
  }

  onResize() {
    GameState.stats.resizes++;
    this.checkAll();
  }

  onHealthChange(health) {
    GameState.stats.maxHealthReached = Math.max(GameState.stats.maxHealthReached, health);
    this.checkAll();
  }

  unlock(id) {
    const def = this.definitions[id];
    if (!def || this.unlocked.has(id)) { return false; }

    this.unlocked.add(id);
    this.newlyUnlocked.push(def);

    // Add to toast queue
    this.toastQueue.push({
      ...def,
      timestamp: Date.now(),
    });

    // Save to storage
    GameState.saveAchievements(Array.from(this.unlocked));

    // Play sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('achievement');
    }

    // Vibrate
    if (window.AudioSystem) {
      window.AudioSystem.vibrate([100, 50, 100]);
    }

    return true;
  }

  getNewlyUnlocked() {
    const unlocked = [...this.newlyUnlocked];
    this.newlyUnlocked = [];
    return unlocked;
  }

  getToastQueue() {
    const toasts = [...this.toastQueue];
    this.toastQueue = [];
    return toasts;
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  getAll() {
    return Object.values(this.definitions).map((def) => ({
      ...def,
      unlocked: this.unlocked.has(def.id),
    }));
  }

  getUnlockedCount() {
    return this.unlocked.size;
  }

  getTotalCount() {
    return Object.keys(this.definitions).length;
  }

  update(dt) {
    // Remove old toasts (handled by UI)
  }

  render(ctx, camera) {
    // Achievements don't render in game world
  }
}
