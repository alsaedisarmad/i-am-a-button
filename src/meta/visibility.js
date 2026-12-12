/**
 * Visibility Handler - Reacts to tab switching
 */

import { GameState } from '../core/state.js';
import { STRINGS } from '../strings.ar.js';
import { TitleControllerInstance } from './title.js';

export class VisibilityHandler {
  constructor() {
    this.hidden = false;
    this.hiddenTime = 0;
    this.returnMessage = '';
    this.returnMessageTimer = 0;
    this.sarcasticTitles = STRINGS.title.tabHidden;
    this.titleIndex = 0;
    this.titleRotationTimer = 0;
    this.init();
  }

  init() {
    document.addEventListener('visibilitychange', this.onVisibilityChange.bind(this));
    window.addEventListener('blur', this.onBlur.bind(this));
    window.addEventListener('focus', this.onFocus.bind(this));
  }

  onVisibilityChange() {
    this.hidden = document.hidden;

    if (this.hidden) {
      this.onHidden();
    } else {
      this.onVisible();
    }
  }

  onBlur() {
    // Treat blur as hidden for game purposes
    if (!this.hidden) {
      this.hidden = true;
      this.onHidden();
    }
  }

  onFocus() {
    if (this.hidden) {
      this.hidden = false;
      this.onVisible();
    }
  }

  onHidden() {
    if (GameState.screen !== 'playing') { return; }

    this.hiddenTime = Date.now();
    GameState.tabHidden = true;
    GameState.stats.tabSwitches++;

    // Pause the game
    GameState.paused = true;
    GameState.wasPausedByTab = true;

    // Start rotating sarcastic titles
    this.titleRotationTimer = 0;
    this.rotateSarcasticTitle();

    // Pause audio
    if (window.AudioSystem) {
      window.AudioSystem.pauseAll();
    }

    // Stop game loop
    if (window.GameLoop) {
      window.GameLoop.pause();
    }
  }

  onVisible() {
    if (GameState.screen !== 'playing') { return; }

    const hiddenDuration = (Date.now() - this.hiddenTime) / 1000;

    GameState.tabHidden = false;

    // Show return message based on how long they were gone
    this.showReturnMessage(hiddenDuration);

    // Resume game if it was paused by tab switch
    if (GameState.wasPausedByTab) {
      GameState.paused = false;
      GameState.wasPausedByTab = false;

      // Resume audio
      if (window.AudioSystem) {
        window.AudioSystem.resumeAll();
      }

      // Resume game loop
      if (window.GameLoop) {
        window.GameLoop.resume();
      }
    }

    // Reset title controller
    TitleControllerInstance.reset();
  }

  rotateSarcasticTitle() {
    if (!this.hidden) { return; }

    this.titleIndex = (this.titleIndex + 1) % this.sarcasticTitles.length;
    document.title = this.sarcasticTitles[this.titleIndex];

    // Rotate every 2 seconds
    this.titleRotationTimer = setTimeout(() => {
      this.rotateSarcasticTitle();
    }, 2000);
  }

  showReturnMessage(duration) {
    let message = '';

    if (duration < 5) {
      message =
        STRINGS.visibility.backQuick[
          Math.floor(Math.random() * STRINGS.visibility.backQuick.length)
        ];
    } else if (duration < 30) {
      message =
        STRINGS.visibility.backNormal[
          Math.floor(Math.random() * STRINGS.visibility.backNormal.length)
        ];
    } else if (duration < 120) {
      message =
        STRINGS.visibility.backLong[Math.floor(Math.random() * STRINGS.visibility.backLong.length)];
    } else {
      message =
        STRINGS.visibility.backVeryLong[
          Math.floor(Math.random() * STRINGS.visibility.backVeryLong.length)
        ];
    }

    this.returnMessage = message.replace('{time}', this.formatTime(duration));
    this.returnMessageTimer = 4; // Show for 4 seconds

    // Play return sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('tabReturn');
    }
  }

  formatTime(seconds) {
    if (seconds < 60) {
      return `${Math.floor(seconds)} ${STRINGS.ui.seconds}`;
    } else if (seconds < 3600) {
      return `${Math.floor(seconds / 60)} ${STRINGS.ui.minutes}`;
    } else {
      return `${Math.floor(seconds / 3600)} ${STRINGS.ui.hours}`;
    }
  }

  update(dt) {
    if (this.returnMessageTimer > 0) {
      this.returnMessageTimer -= dt;
    }
  }

  render(ctx) {
    if (this.returnMessageTimer > 0) {
      const alpha = Math.min(1, this.returnMessageTimer);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;

      // Background
      const padding = 20;
      const fontSize = 18;
      ctx.font = `bold ${fontSize}px Tajawal, Tahoma`;
      const textWidth = ctx.measureText(this.returnMessage).width;
      const boxWidth = textWidth + padding * 2;
      const boxHeight = fontSize + padding;
      const x = GameState.camera.width / 2 - boxWidth / 2;
      const y = GameState.camera.height / 2 - boxHeight / 2 - 50;

      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(x, y, boxWidth, boxHeight);

      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, boxWidth, boxHeight);

      // Text
      ctx.fillStyle = '#00d9a5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.returnMessage, GameState.camera.width / 2, y + boxHeight / 2);

      ctx.restore();
    }
  }

  cleanup() {
    document.removeEventListener('visibilitychange', this.onVisibilityChange.bind(this));
    window.removeEventListener('blur', this.onBlur.bind(this));
    window.removeEventListener('focus', this.onFocus.bind(this));
    if (this.titleRotationTimer) {
      clearTimeout(this.titleRotationTimer);
    }
  }
}

// Singleton
export const VisibilityHandlerInstance = new VisibilityHandler();
