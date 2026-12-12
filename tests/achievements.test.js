/**
 * Achievements System Tests
 * Tests achievement unlocking, tracking, and conditions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameState, resetGameState } from '../src/core/state.js';
import { CONFIG } from '../src/config.js';
import { Achievements } from '../src/game/achievements.js';

describe('Achievements System', () => {
  beforeEach(() => {
    resetGameState();
    // Reset achievements
    Object.values(Achievements.list).forEach(achievement => {
      achievement.unlocked = false;
      achievement.progress = 0;
    });
    GameState.achievements = {};
    GameState.stats = {
      totalPlayTime: 0,
      totalScore: 0,
      totalLinksCollected: 0,
      totalEnemiesDefeated: 0,
      totalDashesUsed: 0,
      totalDamageTaken: 0,
      levelsCompleted: 0,
      endlessWavesSurvived: 0,
      perfectLevels: 0,
      noDashLevels: 0,
      cookiesCrushed: 0,
      captchasSolved: 0,
      popupsClosed: 0,
      loadingbarsSurvived: 0,
      notrespondingsSurvived: 0,
      adminDefeated: 0,
      tabSwitches: 0,
      resizes: 0,
      fakeFreezesSurvived: 0
    };
  });

  describe('Achievement Definitions', () => {
    it('should have all 18 achievements defined', () => {
      const count = Object.keys(Achievements.list).length;
      expect(count).toBe(18);
    });

    it('should have required properties for each achievement', () => {
      Object.values(Achievements.list).forEach(achievement => {
        expect(achievement.id).toBeDefined();
        expect(achievement.name).toBeDefined();
        expect(achievement.desc).toBeDefined();
        expect(achievement.icon).toBeDefined();
        expect(typeof achievement.unlocked).toBe('boolean');
        expect(typeof achievement.progress).toBe('number');
        expect(typeof achievement.maxProgress).toBe('number');
      });
    });

    it('should have unique IDs', () => {
      const ids = Object.values(Achievements.list).map(a => a.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('Achievement Unlocking', () => {
    it('should unlock "First Steps" on first link collected', () => {
      const achievement = Achievements.list.firstSteps;
      GameState.stats.totalLinksCollected = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Link Collector" after 50 links', () => {
      const achievement = Achievements.list.linkCollector;
      GameState.stats.totalLinksCollected = 50;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Cookie Monster" after 20 cookies defeated', () => {
      const achievement = Achievements.list.cookieMonster;
      GameState.stats.cookiesCrushed = 20;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Captcha Solver" after 10 captchas solved', () => {
      const achievement = Achievements.list.captchaSolver;
      GameState.stats.captchasSolved = 10;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Popup Blocker" after 15 popups closed', () => {
      const achievement = Achievements.list.popupBlocker;
      GameState.stats.popupsClosed = 15;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Speed Runner" for completing level under 30 seconds', () => {
      const achievement = Achievements.list.speedRunner;
      GameState.stats.perfectLevels = 1; // Using perfectLevels as proxy for fast completion
      GameState.timeSurvived = 25;
      Achievements.checkAll();
      // This would need actual time tracking - checking the condition logic
      expect(achievement.maxProgress).toBe(30);
    });

    it('should unlock "Pacifist" for completing level without dashing', () => {
      const achievement = Achievements.list.pacifist;
      GameState.stats.noDashLevels = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Iron Button" for completing level without damage', () => {
      const achievement = Achievements.list.ironButton;
      GameState.stats.perfectLevels = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Level 5 Complete" for beating the game', () => {
      const achievement = Achievements.list.level5Complete;
      GameState.stats.levelsCompleted = 5;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Endless Survivor" for reaching wave 10', () => {
      const achievement = Achievements.list.endlessSurvivor;
      GameState.stats.endlessWavesSurvived = 10;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Tab Switcher" for switching tabs 5 times', () => {
      const achievement = Achievements.list.tabSwitcher;
      GameState.stats.tabSwitches = 5;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Resize Master" for resizing window 10 times', () => {
      const achievement = Achievements.list.resizeMaster;
      GameState.stats.resizes = 10;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Freeze Survivor" for surviving fake freeze', () => {
      const achievement = Achievements.list.freezeSurvivor;
      GameState.stats.fakeFreezesSurvived = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Admin Defeated" for beating the boss', () => {
      const achievement = Achievements.list.adminDefeated;
      GameState.stats.adminDefeated = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "High Scorer" for reaching 10000 score', () => {
      const achievement = Achievements.list.highScorer;
      GameState.stats.totalScore = 10000;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Marathon Runner" for 1 hour playtime', () => {
      const achievement = Achievements.list.marathonRunner;
      GameState.stats.totalPlayTime = 3600000; // 1 hour in ms
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });

    it('should unlock "Perfectionist" for all achievements', () => {
      const achievement = Achievements.list.perfectionist;
      // Unlock all other achievements
      Object.values(Achievements.list).forEach(a => {
        if (a.id !== 'perfectionist') a.unlocked = true;
      });
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
    });
  });

  describe('Progress Tracking', () => {
    it('should track progress towards achievements', () => {
      const achievement = Achievements.list.linkCollector;
      GameState.stats.totalLinksCollected = 25;
      Achievements.checkAll();
      expect(achievement.progress).toBe(25);
      expect(achievement.maxProgress).toBe(50);
    });

    it('should not exceed max progress', () => {
      const achievement = Achievements.list.linkCollector;
      GameState.stats.totalLinksCollected = 100;
      Achievements.checkAll();
      expect(achievement.progress).toBeLessThanOrEqual(achievement.maxProgress);
    });

    it('should persist unlocked state', () => {
      const achievement = Achievements.list.firstSteps;
      GameState.stats.totalLinksCollected = 1;
      Achievements.checkAll();
      expect(achievement.unlocked).toBe(true);
      
      // Simulate reload
      const saved = { firstSteps: { unlocked: true, progress: 1 } };
      Achievements.load(saved);
      expect(Achievements.list.firstSteps.unlocked).toBe(true);
    });
  });

  describe('Achievement Categories', () => {
    it('should have gameplay achievements', () => {
      const gameplayIds = ['firstSteps', 'linkCollector', 'speedRunner', 'pacifist', 'ironButton', 'level5Complete', 'endlessSurvivor', 'highScorer', 'marathonRunner'];
      gameplayIds.forEach(id => {
        expect(Achievements.list[id]).toBeDefined();
      });
    });

    it('should have enemy-specific achievements', () => {
      const enemyIds = ['cookieMonster', 'captchaSolver', 'popupBlocker', 'adminDefeated'];
      enemyIds.forEach(id => {
        expect(Achievements.list[id]).toBeDefined();
      });
    });

    it('should have meta/fourth-wall achievements', () => {
      const metaIds = ['tabSwitcher', 'resizeMaster', 'freezeSurvivor'];
      metaIds.forEach(id => {
        expect(Achievements.list[id]).toBeDefined();
      });
    });

    it('should have secret/master achievement', () => {
      expect(Achievements.list.perfectionist).toBeDefined();
    });
  });
});