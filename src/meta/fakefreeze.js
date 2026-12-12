/**
 * Fake Freeze - Shows fake "Not Responding" dialog
 */

import { GameState } from '../core/state.js';
import { STRINGS } from '../strings.ar.js';

export class FakeFreeze {
  constructor() {
    this.active = false;
    this.timer = 0;
    this.duration = 2; // seconds
    this.triggered = false;
    this.dialogVisible = false;
    this.dialogAlpha = 0;
    this.fadeInDuration = 0.3;
    this.fadeOutDuration = 0.5;
    this.phase = 'idle'; // idle, fadingIn, frozen, fadingOut
  }

  trigger() {
    if (this.triggered) { return false; }
    if (GameState.screen !== 'playing') { return false; }
    if (GameState.paused) { return false; }
    if (GameState.tabHidden) { return false; }

    this.active = true;
    this.triggered = true;
    this.timer = this.duration;
    this.phase = 'fadingIn';
    this.dialogAlpha = 0;
    GameState.fakeFreezeActive = true;

    // Pause game logic but not rendering
    GameState.fakeFreezePaused = true;

    // Play sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('fakeFreeze');
    }

    // Vibrate
    if (window.AudioSystem) {
      window.AudioSystem.vibrate([200, 100, 200]);
    }

    return true;
  }

  update(dt) {
    if (!this.active) { return; }

    switch (this.phase) {
      case 'fadingIn':
        this.dialogAlpha += dt / this.fadeInDuration;
        if (this.dialogAlpha >= 1) {
          this.dialogAlpha = 1;
          this.phase = 'frozen';
          this.dialogVisible = true;
        }
        break;

      case 'frozen':
        this.timer -= dt;
        if (this.timer <= 0) {
          this.phase = 'fadingOut';
        }
        break;

      case 'fadingOut':
        this.dialogAlpha -= dt / this.fadeOutDuration;
        if (this.dialogAlpha <= 0) {
          this.dialogAlpha = 0;
          this.dialogVisible = false;
          this.active = false;
          GameState.fakeFreezeActive = false;
          GameState.fakeFreezePaused = false;
          this.phase = 'idle';
        }
        break;
    }
  }

  render(ctx) {
    if (!this.dialogVisible && this.phase !== 'fadingIn' && this.phase !== 'fadingOut') { return; }

    const alpha = this.dialogAlpha;
    if (alpha <= 0) { return; }

    ctx.save();
    ctx.globalAlpha = alpha;

    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, GameState.camera.width, GameState.camera.height);

    // Dialog box
    const dialogWidth = Math.min(400, GameState.camera.width - 40);
    const dialogHeight = 200;
    const x = (GameState.camera.width - dialogWidth) / 2;
    const y = (GameState.camera.height - dialogHeight) / 2;

    // Dialog shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 4, y + 4, dialogWidth, dialogHeight);

    // Dialog background
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(x, y, dialogWidth, dialogHeight);

    // Title bar
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(x, y, dialogWidth, 32);

    // Title bar text
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Tajawal, Tahoma';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(STRINGS.fakeFreeze.title, x + dialogWidth - 15, y + 16);

    // Window controls (fake)
    ctx.fillStyle = '#ff5f57';
    ctx.beginPath();
    ctx.arc(x + 12, y + 16, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffbd2e';
    ctx.beginPath();
    ctx.arc(x + 32, y + 16, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#28ca42';
    ctx.beginPath();
    ctx.arc(x + 52, y + 16, 7, 0, Math.PI * 2);
    ctx.fill();

    // Icon (warning)
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.arc(x + dialogWidth / 2, y + 70, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x + dialogWidth / 2, y + 70);

    // Message
    ctx.fillStyle = '#333';
    ctx.font = '16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = STRINGS.fakeFreeze.message.split('\n');
    lines.forEach((line, i) => {
      ctx.fillText(line, x + dialogWidth / 2, y + 110 + i * 28);
    });

    // Progress bar (fake)
    const barWidth = dialogWidth - 40;
    const barHeight = 8;
    const barX = x + 20;
    const barY = y + dialogHeight - 40;

    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Animated progress
    const progress = (Date.now() / 500) % 1;
    const fillWidth = barWidth * 0.3;
    const fillX = barX + progress * (barWidth - fillWidth);

    ctx.fillStyle = '#2196f3';
    ctx.fillRect(fillX, barY, fillWidth, barHeight);

    // "Not responding" text
    ctx.fillStyle = '#f44336';
    ctx.font = 'bold 13px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.fakeFreeze.notResponding, x + dialogWidth / 2, y + dialogHeight - 15);

    ctx.restore();
  }

  // Check if game logic should be paused
  isPaused() {
    return this.phase === 'frozen';
  }

  reset() {
    this.active = false;
    this.triggered = false;
    this.timer = 0;
    this.phase = 'idle';
    this.dialogVisible = false;
    this.dialogAlpha = 0;
    GameState.fakeFreezeActive = false;
    GameState.fakeFreezePaused = false;
  }
}

// Singleton
export const FakeFreezeInstance = new FakeFreeze();
