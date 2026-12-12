/**
 * Toast Notifications - Browser-style achievement notifications
 */

import { GameState } from '../core/state.js';
import { STRINGS } from '../strings.ar.js';

export class ToastManager {
  constructor() {
    this.toasts = [];
    this.maxToasts = 3;
    this.toastHeight = 80;
    this.spacing = 10;
    this.slideDuration = 0.4;
    this.displayDuration = 4;
  }

  show(title, message, type = 'achievement', duration = null) {
    // Limit number of toasts
    if (this.toasts.length >= this.maxToasts) {
      this.toasts.shift();
    }

    const toast = {
      id: Date.now() + Math.random(),
      title,
      message,
      type,
      duration: duration || this.displayDuration,
      timer: 0,
      state: 'entering', // entering, showing, exiting
      slideProgress: 0,
      x: 0,
      y: 0,
      width: 0,
      height: this.toastHeight,
    };

    this.toasts.push(toast);
    this.layoutToasts();

    // Play notification sound
    if (window.AudioSystem && !GameState.settings.mute) {
      window.AudioSystem.playSound('achievement');
    }

    // Vibration
    if (GameState.settings.vibration && navigator.vibrate) {
      navigator.vibrate([50, 30, 50]);
    }

    return toast.id;
  }

  showAchievement(achievement) {
    return this.show(STRINGS.ui.achievementUnlocked, achievement.name, 'achievement', 5);
  }

  layoutToasts() {
    // Position toasts from bottom-right (RTL: bottom-left)
    const padding = 20;
    let y = GameState.canvasHeight - padding - this.toastHeight;

    this.toasts.forEach((toast, i) => {
      toast.targetY = y;
      toast.targetX = padding;
      y -= this.toastHeight + this.spacing;
    });
  }

  update(dt) {
    this.toasts.forEach((toast) => {
      toast.timer += dt;

      // State machine
      switch (toast.state) {
        case 'entering':
          toast.slideProgress += dt / this.slideDuration;
          if (toast.slideProgress >= 1) {
            toast.slideProgress = 1;
            toast.state = 'showing';
          }
          break;

        case 'showing':
          if (toast.timer >= toast.duration) {
            toast.state = 'exiting';
            toast.slideProgress = 1;
          }
          break;

        case 'exiting':
          toast.slideProgress -= dt / this.slideDuration;
          if (toast.slideProgress <= 0) {
            toast.slideProgress = 0;
            toast.markedForRemoval = true;
          }
          break;
      }

      // Interpolate position
      toast.x = toast.targetX + (1 - toast.slideProgress) * 400; // Slide from right
      toast.y = toast.targetY;
    });

    // Remove exited toasts
    this.toasts = this.toasts.filter((t) => !t.markedForRemoval);

    // Re-layout remaining
    this.layoutToasts();
  }

  render(ctx) {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) { return; }

    this.toasts.forEach((toast) => {
      this.renderToast(ctx, toast);
    });
  }

  renderToast(ctx, toast) {
    const { x, y, width: targetWidth } = toast;
    const padding = 20;
    const iconSize = 48;
    const textX = x + padding + iconSize + 12;
    const maxTextWidth = 300;

    // Calculate width based on text
    ctx.font = 'bold 16px Tajawal, Tahoma';
    const titleWidth = ctx.measureText(toast.title).width;
    ctx.font = '14px Tajawal, Tahoma';
    const messageWidth = ctx.measureText(toast.message).width;
    const contentWidth = Math.max(titleWidth, messageWidth) + padding * 2 + iconSize + 12;
    const toastWidth = Math.min(contentWidth, maxTextWidth + padding * 2 + iconSize + 12);

    // Background with type-specific color
    let bgColor, borderColor, iconColor, icon;
    switch (toast.type) {
      case 'achievement':
        bgColor = 'rgba(0, 217, 165, 0.95)';
        borderColor = '#00d9a5';
        iconColor = '#0d1117';
        icon = '🏆';
        break;
      case 'warning':
        bgColor = 'rgba(255, 193, 7, 0.95)';
        borderColor = '#ffc107';
        iconColor = '#0d1117';
        icon = '⚠️';
        break;
      case 'error':
        bgColor = 'rgba(255, 68, 68, 0.95)';
        borderColor = '#ff4444';
        iconColor = '#fff';
        icon = '❌';
        break;
      case 'info':
      default:
        bgColor = 'rgba(33, 150, 243, 0.95)';
        borderColor = '#2196f3';
        iconColor = '#fff';
        icon = 'ℹ️';
        break;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.roundRect(ctx, x + 3, y + 3, toastWidth, toast.height, 12);
    ctx.fill();

    // Background
    ctx.fillStyle = bgColor;
    this.roundRect(ctx, x, y, toastWidth, toast.height, 12);
    ctx.fill();

    // Border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    this.roundRect(ctx, x, y, toastWidth, toast.height, 12);
    ctx.stroke();

    // Icon background
    const iconX = x + padding;
    const iconY = y + (toast.height - iconSize) / 2;
    ctx.fillStyle = iconColor;
    this.roundRect(ctx, iconX, iconY, iconSize, iconSize, 8);
    ctx.fill();

    // Icon emoji
    ctx.font = '24px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = toast.type === 'achievement' ? '#0d1117' : '#fff';
    ctx.fillText(icon, iconX + iconSize / 2, iconY + iconSize / 2);

    // Title
    ctx.fillStyle = toast.type === 'achievement' ? '#0d1117' : '#fff';
    ctx.font = 'bold 16px Tajawal, Tahoma';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(toast.title, x + toastWidth - padding, y + toast.height * 0.35);

    // Message
    ctx.fillStyle =
      toast.type === 'achievement' ? 'rgba(13, 17, 23, 0.8)' : 'rgba(255,255,255,0.9)';
    ctx.font = '14px Tajawal, Tahoma';
    ctx.fillText(toast.message, x + toastWidth - padding, y + toast.height * 0.7);

    // Progress bar (time remaining)
    if (toast.state === 'showing') {
      const progress = 1 - toast.timer / toast.duration;
      const barHeight = 3;
      const barY = y + toast.height - barHeight;

      ctx.fillStyle =
        toast.type === 'achievement' ? 'rgba(13, 17, 23, 0.3)' : 'rgba(255,255,255,0.3)';
      this.roundRect(ctx, x, barY, toastWidth, barHeight, 0);
      ctx.fill();

      ctx.fillStyle = toast.type === 'achievement' ? '#0d1117' : '#fff';
      this.roundRect(ctx, x, barY, toastWidth * progress, barHeight, 0);
      ctx.fill();
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) { r = w / 2; }
    if (h < 2 * r) { r = h / 2; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  clear() {
    this.toasts = [];
  }
}

// Singleton instance
export const ToastManagerInstance = new ToastManager();
