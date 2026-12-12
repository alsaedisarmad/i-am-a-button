/**
 * HUD - Heads Up Display for health, dash cooldown, score, minimap
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';

export class HUD {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dashCooldownAlpha = 0;
    this.healthFlashTimer = 0;
    this.scorePopupTimer = 0;
    this.scorePopupValue = 0;
    this.scorePopupX = 0;
    this.scorePopupY = 0;
  }

  update(dt) {
    // Health flash on damage
    if (this.healthFlashTimer > 0) {
      this.healthFlashTimer -= dt;
    }

    // Score popup animation
    if (this.scorePopupTimer > 0) {
      this.scorePopupTimer -= dt;
      this.scorePopupY -= dt * 30;
    }
  }

  render(ctx) {
    const { width, height } = this.canvas;
    const { player } = GameState;
    const { settings } = GameState;

    // Health bar (top-right in RTL)
    this.renderHealth(ctx, width, height, player);

    // Dash cooldown (bottom-left)
    this.renderDashCooldown(ctx, width, height, player);

    // Score (top-left)
    this.renderScore(ctx, width, height);

    // Level/Wave indicator
    this.renderLevelIndicator(ctx, width, height);

    // Links collected / required
    this.renderLinksCounter(ctx, width, height);

    // Minimap (bottom-right)
    if (GameState.levelLoader && GameState.levelLoader.currentLevel) {
      this.renderMinimap(ctx, width, height);
    }

    // Score popup
    if (this.scorePopupTimer > 0) {
      this.renderScorePopup(ctx);
    }

    // Debug info (if enabled)
    if (GameState.debug) {
      this.renderDebug(ctx, width, height);
    }
  }

  renderHealth(ctx, width, height, player) {
    const { maxHealth } = CONFIG.player;
    const currentHealth = player.health;
    const heartSize = 28;
    const spacing = 6;
    const startX = width - 20 - maxHealth * (heartSize + spacing);
    const y = 20;

    for (let i = 0; i < maxHealth; i++) {
      const x = startX + i * (heartSize + spacing);
      const filled = i < currentHealth;

      // Heart background
      ctx.fillStyle = '#30363d';
      this.drawHeart(ctx, x, y, heartSize);

      // Heart fill
      if (filled) {
        // Flash on damage
        const flash = this.healthFlashTimer > 0 && i === currentHealth - 1;
        ctx.fillStyle = flash ? '#ff4444' : '#ff4444';
        this.drawHeart(ctx, x, y, heartSize);

        // Heart shine
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this.drawHeartShine(ctx, x, y, heartSize);
      }

      // Heart outline
      ctx.strokeStyle = '#484f58';
      ctx.lineWidth = 2;
      this.drawHeartOutline(ctx, x, y, heartSize);
    }
  }

  drawHeart(ctx, x, y, size) {
    const half = size / 2;
    ctx.beginPath();
    ctx.moveTo(x + half, y + size * 0.3);
    ctx.bezierCurveTo(x + half, y, x, y, x, y + half);
    ctx.bezierCurveTo(x, y + size * 0.8, x + half, y + size, x + half, y + size);
    ctx.bezierCurveTo(x + half, y + size, x + size, y + size * 0.8, x + size, y + half);
    ctx.bezierCurveTo(x + size, y, x + half, y, x + half, y + size * 0.3);
    ctx.fill();
  }

  drawHeartShine(ctx, x, y, size) {
    const half = size / 2;
    ctx.beginPath();
    ctx.moveTo(x + half * 0.5, y + size * 0.35);
    ctx.bezierCurveTo(
      x + half * 0.5,
      y + size * 0.2,
      x + half * 0.8,
      y + size * 0.2,
      x + half * 0.8,
      y + size * 0.35,
    );
    ctx.bezierCurveTo(
      x + half * 0.8,
      y + size * 0.5,
      x + half * 0.5,
      y + size * 0.5,
      x + half * 0.5,
      y + size * 0.35,
    );
    ctx.fill();
  }

  drawHeartOutline(ctx, x, y, size) {
    const half = size / 2;
    ctx.beginPath();
    ctx.moveTo(x + half, y + size * 0.3);
    ctx.bezierCurveTo(x + half, y, x, y, x, y + half);
    ctx.bezierCurveTo(x, y + size * 0.8, x + half, y + size, x + half, y + size);
    ctx.bezierCurveTo(x + half, y + size, x + size, y + size * 0.8, x + size, y + half);
    ctx.bezierCurveTo(x + size, y, x + half, y, x + half, y + size * 0.3);
    ctx.stroke();
  }

  renderDashCooldown(ctx, width, height, player) {
    const barWidth = 120;
    const barHeight = 16;
    const x = 20;
    const y = height - 50;

    // Background
    ctx.fillStyle = '#161b22';
    this.roundRect(ctx, x, y, barWidth, barHeight, 8);
    ctx.fill();

    // Border
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    this.roundRect(ctx, x, y, barWidth, barHeight, 8);
    ctx.stroke();

    // Cooldown progress
    const cooldown = player.dashCooldown;
    const maxCooldown = CONFIG.player.dashCooldown;
    const progress = 1 - Math.min(1, cooldown / maxCooldown);

    if (progress > 0) {
      const fillWidth = (barWidth - 4) * progress;
      const gradient = ctx.createLinearGradient(x, y, x + fillWidth, y);
      gradient.addColorStop(0, '#00d9a5');
      gradient.addColorStop(1, '#00ffcc');

      ctx.fillStyle = gradient;
      this.roundRect(ctx, x + 2, y + 2, fillWidth, barHeight - 4, 6);
      ctx.fill();
    }

    // Icon
    ctx.fillStyle = progress > 0 ? '#00d9a5' : '#484f58';
    ctx.font = '16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', x + barWidth + 20, y + barHeight / 2);

    // Cooldown text
    if (cooldown > 0) {
      ctx.fillStyle = '#8b949e';
      ctx.font = '12px Tajawal, Tahoma';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${STRINGS.fmt(cooldown.toFixed(1)) }s`,
        x + barWidth + 40,
        y + barHeight / 2 + 4,
      );
    }
  }

  renderScore(ctx, width, height) {
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 24px Tajawal, Tahoma';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(STRINGS.fmt(GameState.score), 20, 20);

    // Score label
    ctx.fillStyle = '#8b949e';
    ctx.font = '12px Tajawal, Tahoma';
    ctx.fillText(STRINGS.ui.score, 20, 50);
  }

  renderLevelIndicator(ctx, width, height) {
    let text;
    if (GameState.endless.active) {
      text = `${STRINGS.ui.wave} ${STRINGS.fmt(GameState.endless.wave)}`;
    } else {
      text = `${STRINGS.ui.level} ${STRINGS.fmt(GameState.currentLevel)}`;
    }

    ctx.fillStyle = '#00d9a5';
    ctx.font = 'bold 18px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, width / 2, 20);
  }

  renderLinksCounter(ctx, width, height) {
    if (!GameState.levelLoader || !GameState.levelLoader.currentLevel) { return; }

    const level = GameState.levelLoader.currentLevel;
    const collected = GameState.linksCollected;
    const required = level.requiredLinks || 0;

    if (required === 0) { return; }

    const text = `${STRINGS.ui.linksCollected} ${STRINGS.fmt(collected)} / ${STRINGS.fmt(required)}`;

    ctx.fillStyle = collected >= required ? '#00d9a5' : '#ffd700';
    ctx.font = '16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, width / 2, 50);

    // Exit indicator
    if (collected >= required && level.exit) {
      ctx.fillStyle = '#00d9a5';
      ctx.font = '14px Tajawal, Tahoma';
      ctx.fillText(STRINGS.ui.exitRevealed, width / 2, 70);
    }
  }

  renderMinimap(ctx, width, height) {
    const mapSize = 150;
    const padding = 20;
    const x = width - mapSize - padding;
    const y = height - mapSize - padding;

    const level = GameState.levelLoader.currentLevel;
    if (!level) { return; }

    // Background
    ctx.fillStyle = 'rgba(13, 17, 23, 0.8)';
    this.roundRect(ctx, x, y, mapSize, mapSize, 8);
    ctx.fill();

    // Border
    ctx.strokeStyle = '#00d9a5';
    ctx.lineWidth = 2;
    this.roundRect(ctx, x, y, mapSize, mapSize, 8);
    ctx.stroke();

    // Scale
    const scaleX = mapSize / level.width;
    const scaleY = mapSize / level.height;

    // Walls
    ctx.fillStyle = '#30363d';
    if (level.walls) {
      level.walls.forEach((wall) => {
        ctx.fillRect(
          x + wall.x * scaleX,
          y + wall.y * scaleY,
          wall.width * scaleX,
          wall.height * scaleY,
        );
      });
    }

    // Vanishing floor sections (Level 3)
    if (level.vanishingFloor) {
      level.vanishingFloor.forEach((section) => {
        const alpha = section.visible ? 0.5 : 0.1;
        ctx.fillStyle = `rgba(100, 100, 100, ${alpha})`;
        ctx.fillRect(
          x + section.x * scaleX,
          y + section.y * scaleY,
          section.width * scaleX,
          section.height * scaleY,
        );
      });
    }

    // Broken table sections (Level 4)
    if (level.brokenTable) {
      level.brokenTable.forEach((section) => {
        ctx.fillStyle = section.intact ? '#8b7355' : '#30363d';
        ctx.fillRect(
          x + section.x * scaleX,
          y + section.y * scaleY,
          section.width * scaleX,
          section.height * scaleY,
        );
      });
    }

    // Links
    ctx.fillStyle = '#ffd700';
    if (GameState.links) {
      GameState.links.forEach((link) => {
        if (!link.collected) {
          ctx.beginPath();
          ctx.arc(x + link.x * scaleX, y + link.y * scaleY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Exit
    if (level.exit && GameState.linksCollected >= (level.requiredLinks || 0)) {
      ctx.fillStyle = '#00d9a5';
      ctx.fillRect(x + level.exit.x * scaleX - 4, y + level.exit.y * scaleY - 4, 8, 8);
    }

    // Enemies
    ctx.fillStyle = '#ff4444';
    if (GameState.enemies) {
      GameState.enemies.forEach((enemy) => {
        if (enemy.active) {
          ctx.beginPath();
          ctx.arc(x + enemy.x * scaleX, y + enemy.y * scaleY, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Player
    ctx.fillStyle = '#00d9a5';
    const { player } = GameState;
    ctx.beginPath();
    ctx.arc(x + player.x * scaleX, y + player.y * scaleY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Player direction indicator
    if (player.vx !== 0 || player.vy !== 0) {
      const angle = Math.atan2(player.vy, player.vx);
      ctx.beginPath();
      ctx.moveTo(x + player.x * scaleX, y + player.y * scaleY);
      ctx.lineTo(
        x + player.x * scaleX + Math.cos(angle) * 8,
        y + player.y * scaleY + Math.sin(angle) * 8,
      );
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  renderScorePopup(ctx) {
    const alpha = this.scorePopupTimer / 1; // 1 second duration
    ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.font = 'bold 24px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`+${STRINGS.fmt(this.scorePopupValue)}`, this.scorePopupX, this.scorePopupY);
  }

  renderDebug(ctx, width, height) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(width - 250, 100, 240, 200);

    ctx.fillStyle = '#00d9a5';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const lines = [
      `FPS: ${(1 / GameState.lastDt).toFixed(1)}`,
      `Entities: ${GameState.enemies?.length || 0}`,
      `Particles: ${GameState.particles?.length || 0}`,
      `Projectiles: ${GameState.projectiles?.length || 0}`,
      `Player: ${GameState.player.x.toFixed(0)}, ${GameState.player.y.toFixed(0)}`,
      `Vel: ${GameState.player.vx.toFixed(1)}, ${GameState.player.vy.toFixed(1)}`,
      `Dash CD: ${GameState.player.dashCooldown.toFixed(2)}`,
      `Invuln: ${GameState.player.invulnerableTimer.toFixed(2)}`,
      `Camera: ${GameState.camera?.x.toFixed(0)}, ${GameState.camera?.y.toFixed(0)}`,
      `Shake: ${GameState.camera?.shake.toFixed(1)}`,
      `Level: ${GameState.currentLevel}`,
      `Endless: ${GameState.endless.active}`,
      `Wave: ${GameState.endless.wave}`,
      `Paused: ${GameState.paused}`,
      `Tab Hidden: ${GameState.tabHidden}`,
    ];

    lines.forEach((line, i) => {
      ctx.fillText(line, width - 240, 110 + i * 14);
    });
  }

  showScorePopup(value, x, y) {
    this.scorePopupValue = value;
    this.scorePopupX = x;
    this.scorePopupY = y;
    this.scorePopupTimer = 1; // 1 second
  }

  flashHealth() {
    this.healthFlashTimer = 0.3;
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
}
