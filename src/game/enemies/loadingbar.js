/**
 * Loading Bar Enemy - Horizontal bar that sweeps across screen, instant kill zone
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { clamp } from '../collision.js';

export class LoadingBarEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'loadingBar';
    this.x = x;
    this.y = y;
    this.width = CONFIG.enemies.loadingBar.width;
    this.height = CONFIG.enemies.loadingBar.height;
    this.speed = CONFIG.enemies.loadingBar.speed * difficultyMult;
    this.damage = CONFIG.enemies.loadingBar.damage;
    this.health = CONFIG.enemies.loadingBar.health;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Direction: 1 = right, -1 = left
    this.direction = Math.random() > 0.5 ? 1 : -1;
    this.progress = 0; // 0 to 1
    this.paused = false;
    this.pauseTimer = 0;
    this.pauseDuration = 1.5;

    // Visual
    this.bgColor = '#1a1a2e';
    this.borderColor = '#00d9a5';
    this.fillColor = '#00d9a5';
    this.glowColor = '#00d9a5';
    this.textColor = '#00d9a5';
    this.percent = 0;
    this.fakeText = 'جاري التحميل...';

    // Warning zone
    this.warningWidth = 100;
    this.warningActive = false;

    // Visual effects
    this.flashTimer = 0;
    this.scanlinePhase = 0;
    this.particles = [];

    // State
    this.state = 'loading'; // loading, paused, complete, retreating
    this.retreatTimer = 0;
  }

  update(dt, player) {
    if (this.dead) { return; }

    // Update invulnerability
    if (this.invulnerable) {
      this.invulnTimer -= dt;
      if (this.invulnTimer <= 0) {
        this.invulnerable = false;
      }
    }

    // Update flash
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
    }

    // Update scanlines
    this.scanlinePhase += dt * 20;

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // State machine
    switch (this.state) {
      case 'loading':
        if (!this.paused) {
          this.progress += (this.speed / this.width) * this.direction * dt;
          this.percent = Math.floor(this.progress * 100);

          // Check if reached edge
          const halfW = this.width / 2;
          if (
            (this.direction === 1 && this.x + halfW >= CONFIG.canvas.designWidth - 50) ||
            (this.direction === -1 && this.x - halfW <= 50)
          ) {
            this.paused = true;
            this.pauseTimer = this.pauseDuration;
            this.direction *= -1; // Reverse direction
            this.fakeText = this.getRandomText();
          }
        } else {
          this.pauseTimer -= dt;
          if (this.pauseTimer <= 0) {
            this.paused = false;
          }
        }
        break;

      case 'retreating':
        this.retreatTimer -= dt;
        this.x += this.direction * this.speed * 2 * dt;
        if (
          this.retreatTimer <= 0 ||
          this.x < -this.width ||
          this.x > CONFIG.canvas.designWidth + this.width
        ) {
          this.dead = true;
        }
        break;
    }

    // Update position based on progress
    const halfW = this.width / 2;
    this.x = halfW + 50 + this.progress * (CONFIG.canvas.designWidth - this.width - 100);

    // Check collision with player (instant kill zone)
    if (this.state === 'loading' && !player.invulnerable && !player.dashing) {
      this.checkPlayerCollision(player);
    }
  }

  getRandomText() {
    const texts = [
      'جاري التحميل...',
      'يرجى الانتظار',
      'معالجة البيانات',
      'تثبيت التحديثات',
      'تحميل الأصول',
      'مزامنة...',
      'جارٍ التحقق',
      'تقريباً انتهى',
      '99%...',
    ];
    return texts[Math.floor(Math.random() * texts.length)];
  }

  checkPlayerCollision(player) {
    const halfW = this.width / 2;
    const halfH = this.height / 2;

    // Check if player overlaps with the loading bar
    const closestX = clamp(player.x, this.x - halfW, this.x + halfW);
    const closestY = clamp(player.y, this.y - halfH, this.y + halfH);
    const dx = player.x - closestX;
    const dy = player.y - closestY;

    if (dx * dx + dy * dy < player.radius * player.radius) {
      // Player touched the bar - massive damage
      player.takeDamage(this.damage);

      // Strong knockback
      const knockbackDir = player.y < this.y ? -1 : 1;
      player.vy = knockbackDir * 600;
      player.vx += (Math.random() - 0.5) * 400;

      // Flash
      this.flashTimer = 0.2;
    }
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead) { return false; }

    this.health -= amount;
    this.flashTimer = 0.15;
    this.invulnerable = true;
    this.invulnTimer = 0.3;

    // Particles on hit
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 200;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        color: this.fillColor,
        size: 2 + Math.random() * 4,
      });
    }

    if (this.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    this.dead = true;
    GameState.addScore(CONFIG.scoring.loadingBarKill);

    // Death explosion
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 300;
      GameState.entities.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.5,
        maxLife: 1.5,
        color: this.fillColor,
        size: 3 + Math.random() * 5,
        type: 'loadingBarDeath',
      });
    }
  }

  // Called when level completes - bar retreats
  startRetreat() {
    this.state = 'retreating';
    this.retreatTimer = 2;
    this.direction = this.x < CONFIG.canvas.designWidth / 2 ? -1 : 1;
  }

  render(ctx, camera) {
    if (this.dead) {
      // Render death particles
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    const x = this.x - camera.x;
    const y = this.y - camera.y;
    const halfW = this.width / 2;
    const halfH = this.height / 2;

    ctx.save();
    ctx.translate(x, y);

    // Flash when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    // Background
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(-halfW, -halfH, this.width, this.height);

    // Border
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(-halfW, -halfH, this.width, this.height);

    // Progress fill
    const fillWidth = this.width * this.progress;
    const fillX = -halfW;

    // Gradient fill
    const gradient = ctx.createLinearGradient(fillX, -halfH, fillX + fillWidth, -halfH);
    gradient.addColorStop(0, this.fillColor);
    gradient.addColorStop(0.5, '#00ffcc');
    gradient.addColorStop(1, this.fillColor);

    ctx.fillStyle = gradient;
    ctx.fillRect(fillX, -halfH, fillWidth, this.height);

    // Scanlines on fill
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < this.height; i += 3) {
      const yPos = -halfH + i + (this.scanlinePhase % 3);
      ctx.beginPath();
      ctx.moveTo(fillX, yPos);
      ctx.lineTo(fillX + fillWidth, yPos);
      ctx.stroke();
    }

    // Glow on leading edge
    if (this.progress > 0 && this.progress < 1) {
      const edgeX = fillX + fillWidth;
      const glowGradient = ctx.createRadialGradient(edgeX, 0, 0, edgeX, 0, 30);
      glowGradient.addColorStop(0, 'rgba(0, 217, 165, 0.5)');
      glowGradient.addColorStop(1, 'rgba(0, 217, 165, 0)');
      ctx.fillStyle = glowGradient;
      ctx.fillRect(edgeX - 30, -halfH - 10, 60, this.height + 20);
    }

    // Percentage text
    ctx.fillStyle = this.textColor;
    ctx.font = 'bold 16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.percent}%`, 0, 0);

    // Fake loading text below
    ctx.font = '12px Tajawal, Tahoma';
    ctx.fillStyle = 'rgba(0, 217, 165, 0.7)';
    ctx.fillText(this.fakeText, 0, halfH + 18);

    // Warning zones at edges
    if (!this.paused) {
      this.renderWarningZones(ctx, halfW, halfH);
    }

    ctx.restore();

    // Health bar
    if (this.health < this.maxHealth) {
      this.renderHealthBar(ctx, camera);
    }
  }

  renderWarningZones(ctx, halfW, halfH) {
    // Left warning
    if (this.direction === -1) {
      const warnX = -halfW - this.warningWidth;
      const alpha = 0.3 + Math.sin(Date.now() / 100) * 0.2;
      const gradient = ctx.createLinearGradient(warnX, -halfH, -halfW, -halfH);
      gradient.addColorStop(0, 'rgba(255, 68, 68, 0)');
      gradient.addColorStop(1, `rgba(255, 68, 68, ${alpha})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(warnX, -halfH - 5, this.warningWidth, this.height + 10);

      // Warning text
      ctx.fillStyle = `rgba(255, 68, 68, ${alpha})`;
      ctx.font = 'bold 14px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ خطر', warnX + this.warningWidth / 2, -halfH - 15);
    }

    // Right warning
    if (this.direction === 1) {
      const warnX = halfW;
      const alpha = 0.3 + Math.sin(Date.now() / 100) * 0.2;
      const gradient = ctx.createLinearGradient(halfW, -halfH, halfW + this.warningWidth, -halfH);
      gradient.addColorStop(0, `rgba(255, 68, 68, ${alpha})`);
      gradient.addColorStop(1, 'rgba(255, 68, 68, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(warnX, -halfH - 5, this.warningWidth, this.height + 10);

      ctx.fillStyle = `rgba(255, 68, 68, ${alpha})`;
      ctx.font = 'bold 14px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ خطر', warnX + this.warningWidth / 2, -halfH - 15);
    }
  }

  renderHealthBar(ctx, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y - this.height / 2 - 10;
    const { width } = this;
    const height = 4;

    ctx.fillStyle = '#333';
    ctx.fillRect(x - width / 2, y, width, height);

    const healthRatio = this.health / this.maxHealth;
    ctx.fillStyle = healthRatio > 0.5 ? '#00d9a5' : healthRatio > 0.25 ? '#ffd700' : '#ff4444';
    ctx.fillRect(x - width / 2, y, width * healthRatio, height);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - width / 2, y, width, height);
  }
}
