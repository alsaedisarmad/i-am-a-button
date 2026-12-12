/**
 * Title Controller - Manages document.title with priority system
 */

import { GameState } from '../core/state.js';
import { STRINGS } from '../strings.ar.js';

export class TitleControllerClass {
  constructor() {
    this.currentTitle = document.title;
    this.defaultTitle = STRINGS.title.default;
    this.lastUpdate = 0;
    this.minInterval = 1000; // Max once per second
    this.pendingTitle = null;
    this.pendingPriority = -1;

    // Title queues by priority (higher = more important)
    this.queues = {
      critical: [], // Priority 100: Game over, ending
      high: [], // Priority 50: Low health, boss
      normal: [], // Priority 10: Level, score
      low: [], // Priority 1: Idle, tab hidden
    };

    this.init();
  }

  init() {
    this.setDefault();
  }

  setDefault() {
    document.title = this.defaultTitle;
    this.currentTitle = this.defaultTitle;
  }

  // Set title with priority (higher priority wins)
  setTitle(title, priority = 10) {
    const now = Date.now();

    // Throttle updates
    if (now - this.lastUpdate < this.minInterval && priority < 50) {
      // Queue for later
      this.queueTitle(title, priority);
      return;
    }

    // Check if we should override current
    if (priority >= this.pendingPriority) {
      this.applyTitle(title);
      this.pendingPriority = priority;
    } else {
      this.queueTitle(title, priority);
    }
  }

  queueTitle(title, priority) {
    let queue;
    if (priority >= 100) { queue = this.queues.critical; } else if (priority >= 50) { queue = this.queues.high; } else if (priority >= 10) { queue = this.queues.normal; } else { queue = this.queues.low; }

    queue.push({ title, priority, time: Date.now() });
  }

  applyTitle(title) {
    if (title !== this.currentTitle) {
      document.title = title;
      this.currentTitle = title;
      this.lastUpdate = Date.now();
    }
  }

  // Update based on game state
  update() {
    const state = GameState;
    const now = Date.now();

    // Process queued titles
    this.processQueues();

    // Determine title based on state
    let title = this.defaultTitle;
    let priority = 1;

    if (state.screen === 'gameover') {
      title = STRINGS.title.gameOver.replace('{score}', STRINGS.fmt(state.player.totalScore));
      priority = 100;
    } else if (state.screen === 'ending') {
      title = STRINGS.title.ending;
      priority = 100;
    } else if (state.screen === 'playing') {
      // Health-based titles
      const healthRatio = state.player.health / 5;
      if (healthRatio <= 0.2) {
        title = STRINGS.title.nearDeath[Math.floor(Math.random() * STRINGS.title.nearDeath.length)];
        priority = 50;
      } else if (healthRatio <= 0.4) {
        title = STRINGS.title.lowHealth.replace('{health}', STRINGS.fmt(state.player.health));
        priority = 30;
      } else if (state.bossActive) {
        title = STRINGS.title.playing
          .replace('{level}', STRINGS.fmt(state.levelId))
          .replace('{health}', STRINGS.fmt(state.player.health))
          .replace('{score}', STRINGS.fmt(state.player.score));
        priority = 40;
      } else if (state.levelId === 'endless') {
        title = STRINGS.title.playing
          .replace('{level}', `∞ موجة ${ STRINGS.fmt(state.endless.wave)}`)
          .replace('{health}', STRINGS.fmt(state.player.health))
          .replace('{score}', STRINGS.fmt(state.player.score));
        priority = 20;
      } else {
        title = STRINGS.title.playing
          .replace('{level}', STRINGS.fmt(state.levelId))
          .replace('{health}', STRINGS.fmt(state.player.health))
          .replace('{score}', STRINGS.fmt(state.player.score));
        priority = 10;
      }
    } else if (state.screen === 'paused') {
      title = STRINGS.title.paused;
      priority = 15;
    } else if (state.screen === 'start') {
      title = STRINGS.title.default;
      priority = 5;
    }

    // Tab hidden - sarcastic titles
    if (state.tabHidden) {
      title = STRINGS.title.hidden[Math.floor(Math.random() * STRINGS.title.hidden.length)];
      priority = 5; // Low priority so it doesn't override critical
    }

    this.setTitle(title, priority);
  }

  processQueues() {
    const now = Date.now();

    // Process in priority order
    const processQueue = (queue) => {
      if (queue.length > 0) {
        // Get highest priority item
        queue.sort((a, b) => b.priority - a.priority);
        const item = queue.shift();
        if (now - item.time < 5000) {
          // Expire after 5 seconds
          this.applyTitle(item.title);
          this.pendingPriority = item.priority;
          return true;
        }
      }
      return false;
    };

    if (processQueue(this.queues.critical)) { return; }
    if (processQueue(this.queues.high)) { return; }
    if (processQueue(this.queues.normal)) { return; }
    if (processQueue(this.queues.low)) {}
  }

  // Force immediate title (for critical moments)
  forceTitle(title) {
    this.applyTitle(title);
    this.pendingPriority = 100;
  }

  // Reset to default
  reset() {
    this.queues.critical = [];
    this.queues.high = [];
    this.queues.normal = [];
    this.queues.low = [];
    this.pendingPriority = -1;
    this.setDefault();
  }
}

// Singleton
export const TitleController = new TitleControllerClass();
export const TitleControllerInstance = TitleController;
