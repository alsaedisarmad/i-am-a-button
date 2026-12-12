/**
 * Game Loop - Fixed timestep with interpolation
 * Handles pause, visibility change, and frame scheduling
 */

import { CONFIG } from '../config.js';

export class GameLoop {
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.accumulator = 0;
    this.frameId = null;

    // Fixed timestep (60 FPS)
    this.dt = 1 / 60;
    this.maxSubSteps = 5;

    // Interpolation alpha for smooth rendering
    this.alpha = 0;

    // Visibility handling
    this.wasHidden = false;
    this.onVisibilityChange = this.handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    // Focus handling
    this.onBlur = this.handleBlur.bind(this);
    this.onFocus = this.handleFocus.bind(this);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('focus', this.onFocus);
  }

  start() {
    if (this.isRunning) { return; }
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.tick();
  }

  stop() {
    this.isRunning = false;
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    if (!this.isRunning) { return; }
    this.isPaused = false;
    this.lastTime = performance.now(); // Reset to avoid time jump
    this.accumulator = 0;
  }

  togglePause() {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.isPaused;
  }

  tick() {
    if (!this.isRunning) { return; }

    this.frameId = requestAnimationFrame(() => this.tick());

    if (this.isPaused) {
      // Still render at screen refresh rate when paused (for menus)
      this.alpha = 0;
      this.renderFn(this.alpha, true);
      return;
    }

    const now = performance.now();
    const frameTime = (now - this.lastTime) / 1000; // Convert to seconds
    this.lastTime = now;

    // Clamp frame time to prevent spiral of death
    const clampedFrameTime = Math.min(frameTime, 0.25);

    this.accumulator += clampedFrameTime;

    // Fixed timestep updates
    let steps = 0;
    while (this.accumulator >= this.dt && steps < this.maxSubSteps) {
      this.updateFn(this.dt);
      this.accumulator -= this.dt;
      steps++;
    }

    // Interpolation alpha for rendering
    this.alpha = this.accumulator / this.dt;

    // Render with interpolation
    this.renderFn(this.alpha, false);
  }

  handleVisibilityChange() {
    const isHidden = document.hidden;

    if (isHidden && !this.wasHidden) {
      // Tab became hidden
      this.wasHidden = true;
      if (this.isRunning && !this.isPaused) {
        this.pause();
        // Emit custom event for fourth-wall systems
        window.dispatchEvent(new CustomEvent('game:tabHidden'));
      }
    } else if (!isHidden && this.wasHidden) {
      // Tab became visible
      this.wasHidden = false;
      if (this.isRunning && this.isPaused) {
        // Don't auto-resume - let the game decide (shows message first)
        window.dispatchEvent(new CustomEvent('game:tabShown'));
      }
    }
  }

  handleBlur() {
    if (this.isRunning && !this.isPaused) {
      this.pause();
      window.dispatchEvent(new CustomEvent('game:blur'));
    }
  }

  handleFocus() {
    if (this.isRunning && this.isPaused && !document.hidden) {
      // Only auto-resume if not hidden (tab switch handled separately)
      window.dispatchEvent(new CustomEvent('game:focus'));
    }
  }

  destroy() {
    this.stop();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('focus', this.onFocus);
  }

  // Getters for debugging
  getFPS() {
    return this.isRunning ? Math.round(1 / this.dt) : 0;
  }

  getIsPaused() {
    return this.isPaused;
  }

  getIsRunning() {
    return this.isRunning;
  }
}

// Simple timer utility for non-game-loop timing
export class Timer {
  constructor(duration, onComplete, repeating = false) {
    this.duration = duration;
    this.onComplete = onComplete;
    this.repeating = repeating;
    this.elapsed = 0;
    this.isRunning = false;
    this.isPaused = false;
  }

  start() {
    this.elapsed = 0;
    this.isRunning = true;
    this.isPaused = false;
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
  }

  update(dt) {
    if (!this.isRunning || this.isPaused) { return; }

    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      this.onComplete();
      if (this.repeating) {
        this.elapsed = 0;
      } else {
        this.stop();
      }
    }
  }

  getProgress() {
    return Math.min(this.elapsed / this.duration, 1);
  }

  getRemaining() {
    return Math.max(this.duration - this.elapsed, 0);
  }

  setDuration(duration) {
    this.duration = duration;
  }
}

// Cooldown timer specifically for abilities
export class Cooldown {
  constructor(duration) {
    this.duration = duration;
    this.remaining = 0;
  }

  start() {
    this.remaining = this.duration;
  }

  update(dt) {
    this.remaining = Math.max(this.remaining - dt, 0);
  }

  isReady() {
    return this.remaining <= 0;
  }

  getProgress() {
    return 1 - this.remaining / this.duration;
  }

  getRemaining() {
    return this.remaining;
  }

  setDuration(duration) {
    this.duration = duration;
  }

  reset() {
    this.remaining = 0;
  }
}
