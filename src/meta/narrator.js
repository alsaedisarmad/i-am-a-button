/**
 * Narrator - The page's voice, delivers dialogue lines
 */

import { GameState } from '../core/state.js';
import { STRINGS } from '../strings.ar.js';

export class Narrator {
  constructor() {
    this.lines = STRINGS.narrator;
    this.lastSpoken = {};
    this.cooldowns = {};
    this.currentLine = '';
    this.currentLineTimer = 0;
    this.queue = [];
    this.enabled = true;
  }

  say(category, ...args) {
    if (!this.enabled) { return; }

    const categoryLines = this.lines[category];
    if (!categoryLines || categoryLines.length === 0) { return; }

    // Check cooldown
    const now = Date.now();
    const cooldown = this.cooldowns[category] || 0;
    if (now - (this.lastSpoken[category] || 0) < cooldown) { return; }

    // Pick a random line
    const line = categoryLines[Math.floor(Math.random() * categoryLines.length)];
    const formatted = this.formatLine(line, ...args);

    this.queue.push({
      text: formatted,
      priority: this.getPriority(category),
      time: now,
      duration: this.calculateDuration(formatted),
    });

    this.lastSpoken[category] = now;
  }

  formatLine(line, ...args) {
    // Replace placeholders
    let formatted = line;
    for (let i = 0; i < args.length; i++) {
      formatted = formatted.replace(`{${i}}`, args[i]);
    }
    // Replace common placeholders
    formatted = formatted.replace('{level}', STRINGS.fmt(GameState.levelId));
    formatted = formatted.replace('{wave}', STRINGS.fmt(GameState.endless.wave));
    formatted = formatted.replace('{score}', STRINGS.fmt(GameState.score));
    formatted = formatted.replace('{time}', this.formatPlayTime(GameState.totalPlayTime));
    formatted = formatted.replace('{health}', STRINGS.fmt(GameState.player.health));
    return formatted;
  }

  formatPlayTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    if (mins > 0) {
      return `${mins} ${STRINGS.ui.minutes} و ${secs} ${STRINGS.ui.seconds}`;
    }
    return `${secs} ${STRINGS.ui.seconds}`;
  }

  getPriority(category) {
    const priorities = {
      gameOver: 100,
      ending: 100,
      fakeFreeze: 90,
      nearDeath: 80,
      hit: 50,
      levelStart: 30,
      levelComplete: 40,
      exitRevealed: 35,
      achievement: 45,
      tabReturn: 25,
      resize: 20,
      idle: 10,
      playTime: 15,
    };
    return priorities[category] || 10;
  }

  calculateDuration(text) {
    // Rough reading time: 3 chars per second for Arabic, minimum 2 seconds
    return Math.max(2, text.length / 30);
  }

  update(dt) {
    // Update current line timer
    if (this.currentLineTimer > 0) {
      this.currentLineTimer -= dt;
      if (this.currentLineTimer <= 0) {
        this.currentLine = '';
      }
    }

    // Process queue
    if (this.queue.length > 0 && this.currentLineTimer <= 0) {
      // Sort by priority
      this.queue.sort((a, b) => b.priority - a.priority);
      const next = this.queue.shift();

      // Don't interrupt high priority with low priority
      if (this.currentLineTimer > 0 && next.priority < 50) {
        this.queue.unshift(next);
        return;
      }

      this.currentLine = next.text;
      this.currentLineTimer = next.duration;
    }

    // Random idle commentary
    if (GameState.screen === 'playing' && !GameState.paused && Math.random() < 0.0005) {
      this.maybeCommentOnPlayTime();
    }
  }

  maybeCommentOnPlayTime() {
    const time = GameState.totalPlayTime;

    // Comment at specific milestones
    const milestones = [60, 180, 300, 600, 1200, 1800, 3600];
    for (const milestone of milestones) {
      if (Math.abs(time - milestone) < 2 && !this.lastSpoken[`playTime_${milestone}`]) {
        this.lastSpoken[`playTime_${milestone}`] = Date.now();
        this.say('playTime', this.formatPlayTime(time));
        break;
      }
    }
  }

  render(ctx) {
    if (this.currentLine && this.currentLineTimer > 0) {
      const alpha = Math.min(1, this.currentLineTimer);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;

      // Speech bubble at bottom center
      const padding = 20;
      const fontSize = 16;
      ctx.font = `${fontSize}px Tajawal, Tahoma`;
      const textWidth = ctx.measureText(this.currentLine).width;
      const maxWidth = Math.min(textWidth, GameState.camera.width - 80);
      const lines = this.wrapText(this.currentLine, maxWidth, ctx);

      const boxWidth = maxWidth + padding * 2;
      const boxHeight = lines.length * (fontSize + 4) + padding;
      const x = GameState.camera.width / 2 - boxWidth / 2;
      const y = GameState.camera.height - boxHeight - 120; // Above HUD

      // Bubble background
      ctx.fillStyle = 'rgba(26, 26, 46, 0.95)';
      ctx.fillRect(x, y, boxWidth, boxHeight);

      // Border
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, boxWidth, boxHeight);

      // Tail
      ctx.fillStyle = 'rgba(26, 26, 46, 0.95)';
      ctx.beginPath();
      ctx.moveTo(GameState.camera.width / 2 - 15, y + boxHeight);
      ctx.lineTo(GameState.camera.width / 2, y + boxHeight + 15);
      ctx.lineTo(GameState.camera.width / 2 + 15, y + boxHeight);
      ctx.fill();
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(GameState.camera.width / 2 - 15, y + boxHeight);
      ctx.lineTo(GameState.camera.width / 2, y + boxHeight + 15);
      ctx.lineTo(GameState.camera.width / 2 + 15, y + boxHeight);
      ctx.stroke();

      // Text
      ctx.fillStyle = '#00d9a5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lines.forEach((line, i) => {
        ctx.fillText(line, GameState.camera.width / 2, y + padding / 2 + i * (fontSize + 4));
      });

      // Speaker indicator
      ctx.fillStyle = '#9c27b0';
      ctx.font = '12px Tajawal, Tahoma';
      ctx.fillText('الصفحة', GameState.camera.width / 2, y - 18);

      ctx.restore();
    }
  }

  wrapText(text, maxWidth, ctx) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine + (currentLine ? ' ' : '') + word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) { lines.push(currentLine); }
    return lines;
  }

  // Force a specific line (for scripted moments)
  forceSay(text, duration = 3) {
    this.currentLine = text;
    this.currentLineTimer = duration;
    this.queue = []; // Clear queue
  }

  clear() {
    this.currentLine = '';
    this.currentLineTimer = 0;
    this.queue = [];
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

// Singleton
export const NarratorInstance = new Narrator();
