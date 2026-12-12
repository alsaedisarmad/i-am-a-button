/**
 * Level Loader Tests
 * Tests level loading, enemy spawning, special mechanics
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameState, resetGameState, getEndlessDifficultyMultiplier } from '../src/core/state.js';
import { CONFIG } from '../src/config.js';
import { LevelLoader, LEVELS } from '../src/game/levels/levelLoader.js';
import { EnemyFactory } from '../src/game/enemies/enemyFactory.js';

describe('Level Loader', () => {
  let levelLoader;

  beforeEach(() => {
    resetGameState();
    levelLoader = new LevelLoader();
    GameState.player.x = 400;
    GameState.player.y = 300;
    GameState.player.radius = 16;
  });

  describe('Level Definitions', () => {
    it('should have 5 main levels defined', () => {
      expect(LEVELS.level1).toBeDefined();
      expect(LEVELS.level2).toBeDefined();
      expect(LEVELS.level3).toBeDefined();
      expect(LEVELS.level4).toBeDefined();
      expect(LEVELS.level5).toBeDefined();
    });

    it('should have endless mode defined', () => {
      expect(LEVELS.endless).toBeDefined();
    });

    it('should have required properties for each level', () => {
      Object.values(LEVELS).forEach(level => {
        expect(level.name).toBeDefined();
        expect(level.description).toBeDefined();
        expect(level.enemies).toBeDefined();
        expect(Array.isArray(level.enemies)).toBe(true);
        expect(level.linksRequired).toBeDefined();
        expect(typeof level.linksRequired).toBe('number');
        // Endless mode and boss level (level5) have 0 links required
        if (level.id !== 'endless' && level.id !== 5) {
          expect(level.linksRequired).toBeGreaterThan(0);
        }
      });
    });

    it('should have increasing difficulty across levels', () => {
      const level1Enemies = LEVELS.level1.enemies.length;
      const level5Enemies = LEVELS.level5.enemies.length;
      expect(level5Enemies).toBeGreaterThanOrEqual(level1Enemies);
    });
  });

  describe('Level Loading', () => {
    it('should load level 1 correctly', () => {
      levelLoader.loadLevel('level1');
      expect(GameState.currentLevel).toBe(1);
      expect(GameState.levelLinksRequired).toBe(LEVELS.level1.linksRequired);
      expect(GameState.entities.enemies.length).toBeGreaterThan(0);
    });

    it('should load level 2 correctly', () => {
      levelLoader.loadLevel('level2');
      expect(GameState.currentLevel).toBe(2);
      expect(GameState.levelLinksRequired).toBe(LEVELS.level2.linksRequired);
    });

    it('should load level 3 with vanishing floor', () => {
      levelLoader.loadLevel('level3');
      expect(GameState.currentLevel).toBe(3);
      expect(GameState.levelData.vanishingFloor).toBeDefined();
    });

    it('should load level 4 with broken table and fake freeze', () => {
      levelLoader.loadLevel('level4');
      expect(GameState.currentLevel).toBe(4);
      expect(GameState.levelData.brokenTable).toBeDefined();
      expect(GameState.meta.fakeFreezeTriggered).toBe(false);
    });

    it('should load level 5 with boss', () => {
      levelLoader.loadLevel('level5');
      expect(GameState.currentLevel).toBe(5);
      expect(GameState.bossActive).toBe(true);
    });

    it('should load endless mode', () => {
      levelLoader.loadLevel('endless');
      expect(GameState.endless.active).toBe(true);
      expect(GameState.endless.wave).toBe(1);
    });
  });

  describe('Enemy Spawning', () => {
    it('should spawn correct enemy types for level 1', () => {
      levelLoader.loadLevel('level1');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('cookie');
    });

    it('should spawn captcha in level 2', () => {
      levelLoader.loadLevel('level2');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('captcha');
    });

    it('should spawn popup in level 2', () => {
      levelLoader.loadLevel('level2');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('popup');
    });

    it('should spawn loadingBar in level 3', () => {
      levelLoader.loadLevel('level3');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('loadingBar');
    });

    it('should spawn notResponding in level 4', () => {
      levelLoader.loadLevel('level4');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('notResponding');
    });

    it('should spawn admin (boss) in level 5', () => {
      levelLoader.loadLevel('level5');
      const enemyTypes = GameState.entities.enemies.map(e => e.type);
      expect(enemyTypes).toContain('admin');
    });
  });

  describe('Link Spawning', () => {
    it('should spawn correct number of links for level', () => {
      levelLoader.loadLevel('level1');
      expect(GameState.entities.links.length).toBe(LEVELS.level1.linksRequired);
    });

    it('should spawn links within level bounds', () => {
      levelLoader.loadLevel('level1');
      GameState.entities.links.forEach(link => {
        expect(link.x).toBeGreaterThanOrEqual(50);
        expect(link.x).toBeLessThanOrEqual(CONFIG.canvas.designWidth - 50);
        expect(link.y).toBeGreaterThanOrEqual(50);
        expect(link.y).toBeLessThanOrEqual(CONFIG.canvas.designHeight - 50);
      });
    });
  });

  describe('Exit Spawning', () => {
    it('should spawn exit after all links collected', () => {
      levelLoader.loadLevel('level1');
      GameState.levelLinksCollected = GameState.levelLinksRequired;
      levelLoader.checkExitReveal();
      expect(GameState.entities.exit).toBeDefined();
      expect(GameState.entities.exit.revealed).toBe(true);
    });

    it('should not spawn exit before all links collected', () => {
      levelLoader.loadLevel('level1');
      GameState.levelLinksCollected = GameState.levelLinksRequired - 1;
      levelLoader.checkExitReveal();
      expect(GameState.entities.exit).toBeDefined();
      expect(GameState.entities.exit.revealed).toBe(false);
    });
  });

  describe('Endless Mode Wave System', () => {
    it('should increment wave on completion', () => {
      levelLoader.loadLevel('endless');
      const initialWave = GameState.endless.wave;
      levelLoader.nextWave();
      expect(GameState.endless.wave).toBe(initialWave + 1);
    });

    it('should increase difficulty multiplier per wave', () => {
      levelLoader.loadLevel('endless');
      GameState.endless.wave = 3;
      const multiplier = levelLoader.getDifficultyMultiplier();
      expect(multiplier).toBeGreaterThan(1);
    });

    it('should spawn more enemies per wave', () => {
      levelLoader.loadLevel('endless');
      GameState.endless.wave = 1;
      const wave1Enemies = levelLoader.getEnemyCountForWave();
      GameState.endless.wave = 5;
      const wave5Enemies = levelLoader.getEnemyCountForWave();
      expect(wave5Enemies).toBeGreaterThanOrEqual(wave1Enemies);
    });
  });

  describe('Special Mechanics', () => {
    it('should have vanishing floor data for level 3', () => {
      levelLoader.loadLevel('level3');
      expect(GameState.levelData.vanishingFloor).toBeDefined();
      expect(GameState.levelData.vanishingFloor.tiles).toBeDefined();
      expect(Array.isArray(GameState.levelData.vanishingFloor.tiles)).toBe(true);
    });

    it('should have broken table data for level 4', () => {
      levelLoader.loadLevel('level4');
      expect(GameState.levelData.brokenTable).toBeDefined();
      expect(GameState.levelData.brokenTable.cells).toBeDefined();
    });

    it('should track fake freeze trigger state', () => {
      levelLoader.loadLevel('level4');
      expect(GameState.levelData.fakeFreezeTriggered).toBe(false);
      GameState.levelData.fakeFreezeTriggered = true;
      expect(GameState.levelData.fakeFreezeTriggered).toBe(true);
    });

    it('should have boss data for level 5', () => {
      levelLoader.loadLevel('level5');
      expect(GameState.levelData.bossActive).toBe(true);
      expect(GameState.levelData.bossPhase).toBe(1);
    });
  });
});