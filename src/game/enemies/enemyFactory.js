/**
 * Enemy Factory - Spawns enemies based on level configuration
 */

import { GameState, getEndlessDifficultyMultiplier } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { CookieEnemy } from './cookie.js';
import { CaptchaEnemy } from './captcha.js';
import { PopupEnemy } from './popups.js';
import { LoadingBarEnemy } from './loadingbar.js';
import { NotRespondingEnemy } from './notresponding.js';
import { AdminEnemy } from './admin.js';

export class EnemyFactory {
  constructor() {
    this.enemyClasses = {
      cookie: CookieEnemy,
      captcha: CaptchaEnemy,
      popup: PopupEnemy,
      loadingBar: LoadingBarEnemy,
      notResponding: NotRespondingEnemy,
      admin: AdminEnemy,
    };
  }

  spawnForLevel(levelId, levelData) {
    GameState.entities.enemies = [];

    // Handle both object format {type: count} and array format [{type, count}]
    let enemyConfig = levelData.enemies || {};
    if (Array.isArray(enemyConfig)) {
      // Convert array to object
      const obj = {};
      for (const entry of enemyConfig) {
        obj[entry.type] = entry.count;
      }
      enemyConfig = obj;
    }

    const bounds = levelData.bounds || {
      width: CONFIG.canvas.designWidth,
      height: CONFIG.canvas.designHeight,
    };
    const margin = 80;

    // Get difficulty multiplier for endless mode
    const difficultyMult = GameState.endless.active ? getEndlessDifficultyMultiplier() : 1;

    for (const [type, count] of Object.entries(enemyConfig)) {
      const EnemyClass = this.enemyClasses[type];
      if (!EnemyClass) {
        console.warn(`Unknown enemy type: ${type}`);
        continue;
      }

      const actualCount = Math.ceil(count * difficultyMult);

      for (let i = 0; i < actualCount; i++) {
        // Find valid spawn position
        let x, y;
        let attempts = 0;
        const maxAttempts = 100;

        do {
          x = margin + Math.random() * (bounds.width - 2 * margin);
          y = margin + Math.random() * (bounds.height - 2 * margin);
          attempts++;
        } while (attempts < maxAttempts && this.isPositionTooClose(x, y, margin * 2));

        // Also avoid player spawn area
        const dx = x - GameState.player.x;
        const dy = y - GameState.player.y;
        if (dx * dx + dy * dy < 200 * 200) {
          x = GameState.player.x + (dx > 0 ? 200 : -200);
          y = GameState.player.y + (dy > 0 ? 200 : -200);
        }

        const enemy = new EnemyClass(x, y, difficultyMult);
        GameState.entities.enemies.push(enemy);
      }
    }

    // Track enemies per wave for endless
    if (GameState.endless.active) {
      GameState.endless.enemiesPerWave[GameState.endless.wave] = GameState.entities.enemies.length;
    }
  }

  isPositionTooClose(x, y, minDist) {
    // Check against existing enemies
    for (const enemy of GameState.entities.enemies) {
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }
    // Check against links
    for (const link of GameState.entities.links) {
      const dx = link.x - x;
      const dy = link.y - y;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }
    // Check against exit
    if (GameState.entities.exit) {
      const dx = GameState.entities.exit.x - x;
      const dy = GameState.entities.exit.y - y;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }
    return false;
  }

  // Spawn a single enemy (for dynamic spawning like popups)
  spawnEnemy(type, x, y, difficultyMult = 1) {
    const EnemyClass = this.enemyClasses[type];
    if (!EnemyClass) { return null; }

    const enemy = new EnemyClass(x, y, difficultyMult);
    GameState.entities.enemies.push(enemy);
    return enemy;
  }

  // Spawn enemy at random valid position
  spawnEnemyRandom(type, difficultyMult = 1) {
    const bounds = GameState.levelData?.bounds || {
      width: CONFIG.canvas.designWidth,
      height: CONFIG.canvas.designHeight,
    };
    const margin = 80;

    let x, y;
    let attempts = 0;
    do {
      x = margin + Math.random() * (bounds.width - 2 * margin);
      y = margin + Math.random() * (bounds.height - 2 * margin);
      attempts++;
    } while (attempts < 50 && this.isPositionTooClose(x, y, 100));

    return this.spawnEnemy(type, x, y, difficultyMult);
  }

  // Get enemy count by type
  getEnemyCount(type) {
    return GameState.entities.enemies.filter((e) => e.type === type && !e.dead).length;
  }

  // Get total alive enemies
  getTotalAlive() {
    return GameState.entities.enemies.filter((e) => !e.dead).length;
  }

  // Clear all enemies
  clearAll() {
    GameState.entities.enemies = [];
  }
}
