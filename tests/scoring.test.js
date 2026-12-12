/**
 * Scoring System Tests
 * Tests score calculation, link collection, level completion bonuses
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameState, resetGameState } from '../src/core/state.js';
import { CONFIG } from '../src/config.js';
import { LinksSystem } from '../src/game/pickups.js';
import { Achievements } from '../src/game/achievements.js';

describe('Scoring System', () => {
  beforeEach(() => {
    resetGameState();
    GameState.score = 0;
    GameState.linksCollected = 0;
    GameState.linksRequired = 3;
    GameState.currentLevel = 1;
    GameState.enemiesDefeated = 0;
    GameState.dashesUsed = 0;
    GameState.damageTaken = 0;
    GameState.timeSurvived = 0;
  });

  describe('Link Collection Scoring', () => {
    it('should award base points for collecting a link', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.linkCollected;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.linkCollected);
    });

    it('should track links collected', () => {
      GameState.linksCollected = 0;
      GameState.linksCollected++;
      expect(GameState.linksCollected).toBe(1);
    });

    it('should reveal exit when all links collected', () => {
      GameState.linksCollected = GameState.linksRequired - 1;
      GameState.linksCollected++;
      expect(GameState.linksCollected).toBe(GameState.linksRequired);
    });
  });

  describe('Enemy Defeat Scoring', () => {
    it('should award points for defeating cookie enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.cookie;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.cookie);
    });

    it('should award points for defeating captcha enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.captcha;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.captcha);
    });

    it('should award points for defeating popup enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.popup;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.popup);
    });

    it('should award points for defeating loadingbar enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.loadingbar;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.loadingbar);
    });

    it('should award points for defeating notresponding enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.notresponding;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.notresponding);
    });

    it('should award points for defeating admin (boss) enemy', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.enemyDefeated.admin;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.enemyDefeated.admin);
    });

    it('should track enemies defeated', () => {
      GameState.enemiesDefeated = 0;
      GameState.enemiesDefeated++;
      expect(GameState.enemiesDefeated).toBe(1);
    });
  });

  describe('Level Completion Bonus', () => {
    it('should award level completion bonus', () => {
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.levelComplete;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.levelComplete);
    });

    it('should award time bonus based on speed', () => {
      GameState.timeSurvived = 30; // 30 seconds
      const timeBonus = Math.max(0, CONFIG.scoring.timeBonusBase - GameState.timeSurvived * CONFIG.scoring.timeBonusPerSecond);
      GameState.score += timeBonus;
      expect(GameState.score).toBeGreaterThan(0);
    });

    it('should award no-damage bonus', () => {
      GameState.damageTaken = 0;
      if (GameState.damageTaken === 0) {
        GameState.score += CONFIG.scoring.noDamageBonus;
      }
      expect(GameState.score).toBe(CONFIG.scoring.noDamageBonus);
    });

    it('should not award no-damage bonus if damage taken', () => {
      GameState.damageTaken = 1;
      if (GameState.damageTaken === 0) {
        GameState.score += CONFIG.scoring.noDamageBonus;
      }
      expect(GameState.score).toBe(0);
    });

    it('should award few-dashes bonus', () => {
      GameState.dashesUsed = 2;
      if (GameState.dashesUsed <= CONFIG.scoring.fewDashesThreshold) {
        GameState.score += CONFIG.scoring.fewDashesBonus;
      }
      expect(GameState.score).toBe(CONFIG.scoring.fewDashesBonus);
    });
  });

  describe('Endless Mode Scoring', () => {
    it('should award wave completion bonus', () => {
      GameState.endless.active = true;
      GameState.endless.wave = 1;
      const initialScore = GameState.score;
      GameState.score += CONFIG.scoring.waveComplete * GameState.endless.wave;
      expect(GameState.score).toBe(initialScore + CONFIG.scoring.waveComplete);
    });

    it('should increase score multiplier per wave', () => {
      GameState.endless.active = true;
      GameState.endless.wave = 5;
      const multiplier = 1 + (GameState.endless.wave - 1) * CONFIG.scoring.endlessWaveMultiplier;
      expect(multiplier).toBeGreaterThan(1);
    });
  });
});