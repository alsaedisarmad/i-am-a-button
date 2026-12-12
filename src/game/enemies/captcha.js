/**
 * Captcha Enemy - Distorted text that fires projectiles when player aligns
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { circleCircle, clamp } from '../collision.js';

const CAPTCHA_CHARS = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';

export class CaptchaEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'captcha';
    this.x = x;
    this.y = y;
    this.radius = CONFIG.enemies.captcha.radius;
    this.speed = CONFIG.enemies.captcha.speed * difficultyMult;
    this.fireRate = CONFIG.enemies.captcha.fireRate / difficultyMult;
    this.projectileSpeed = CONFIG.enemies.captcha.projectileSpeed * difficultyMult;
    this.projectileDamage = CONFIG.enemies.captcha.projectileDamage;
    this.health = CONFIG.enemies.captcha.health;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Visual - generate random distorted text
    this.text = this.generateCaptchaText();
    this.fontSize = 24;
    this.distortion = 0;
    this.distortionTarget = 0;

    // Firing
    this.fireTimer = Math.random() * this.fireRate;
    this.aimAngle = 0;
    this.warningTimer = 0;
    this.warningDuration = 0.8; // Telegraph time

    // State
    this.state = 'idle'; // idle, aiming, firing, cooldown
    this.cooldownTimer = 0;

    // Visual effects
    this.flashTimer = 0;
    this.squish = 1;
    this.squishTarget = 1;
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.color = '#ff6b6b';
    this.bgColor = '#2d1b1b';
    this.borderColor = '#ff4444';
  }

  generateCaptchaText() {
    const length = 5 + Math.floor(Math.random() * 3);
    let text = '';
    for (let i = 0; i < length; i++) {
      text += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
    }
    return text;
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

    // Update squish
    this.squish += (this.squishTarget - this.squish) * dt * 10;
    this.squishTarget = 1;

    // Update wobble
    this.wobblePhase += dt * 3;

    // Update distortion
    this.distortion += (this.distortionTarget - this.distortion) * dt * 5;

    // State machine
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    switch (this.state) {
      case 'idle':
        this.fireTimer -= dt;
        if (this.fireTimer <= 0 && dist < CONFIG.enemies.captcha.range) {
          this.state = 'aiming';
          this.warningTimer = this.warningDuration;
          this.aimAngle = Math.atan2(dy, dx);
        }
        break;

      case 'aiming':
        this.warningTimer -= dt;
        this.aimAngle = Math.atan2(dy, dx); // Track player during aim
        this.distortionTarget = 0.5;

        if (this.warningTimer <= 0) {
          this.state = 'firing';
          this.fireProjectile();
          this.cooldownTimer = this.fireRate;
        }
        break;

      case 'firing':
        this.state = 'cooldown';
        this.distortionTarget = 0;
        break;

      case 'cooldown':
        this.cooldownTimer -= dt;
        if (this.cooldownTimer <= 0) {
          this.state = 'idle';
          this.fireTimer = this.fireRate * (0.5 + Math.random() * 0.5);
        }
        break;
    }

    // Slow drift movement
    this.x += Math.sin(this.wobblePhase) * this.speed * 0.3 * dt;
    this.y += Math.cos(this.wobblePhase * 0.7) * this.speed * 0.3 * dt;

    this.clampToBounds();

    // Update projectiles
    this.updateProjectiles(dt, player);
  }

  clampToBounds() {
    const margin = this.radius + 20;
    this.x = clamp(this.x, margin, CONFIG.canvas.designWidth - margin);
    this.y = clamp(this.y, margin, CONFIG.canvas.designHeight - margin);
  }

  fireProjectile() {
    const projectile = {
      x: this.x,
      y: this.y,
      vx: Math.cos(this.aimAngle) * this.projectileSpeed,
      vy: Math.sin(this.aimAngle) * this.projectileSpeed,
      radius: 8,
      damage: this.projectileDamage,
      life: 3,
      rotation: this.aimAngle,
      spin: (Math.random() - 0.5) * 10,
    };
    GameState.entities.projectiles.push(projectile);
  }

  updateProjectiles(dt, player) {
    for (let i = GameState.entities.projectiles.length - 1; i >= 0; i--) {
      const p = GameState.entities.projectiles[i];
      if (p.source !== 'captcha') { continue; }

      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;

      // Check collision with player
      if (!player.invulnerable && !player.dashing) {
        if (circleCircle(p.x, p.y, p.radius, player.x, player.y, player.radius)) {
          player.takeDamage(p.damage);
          GameState.entities.projectiles.splice(i, 1);
          continue;
        }
      }

      // Remove if out of bounds or expired
      if (
        p.life <= 0 ||
        p.x < -50 ||
        p.x > CONFIG.canvas.designWidth + 50 ||
        p.y < -50 ||
        p.y > CONFIG.canvas.designHeight + 50
      ) {
        GameState.entities.projectiles.splice(i, 1);
      }
    }
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead) { return false; }

    this.health -= amount;
    this.flashTimer = 0.1;
    this.invulnerable = true;
    this.invulnTimer = 0.2;
    this.squishTarget = 0.5;
    this.distortionTarget = 1;

    // Knockback
    if (sourceX !== undefined && sourceY !== undefined) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.x += (dx / dist) * 20;
      this.y += (dy / dist) * 20;
    }

    if (this.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    this.dead = true;
    GameState.addScore(CONFIG.scoring.captchaKill);

    // Explosion particles
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 200;
      GameState.entities.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 1,
        color: this.color,
        size: 3 + Math.random() * 4,
        type: 'captchaDeath',
        char: CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)],
      });
    }
  }

  render(ctx, camera) {
    if (this.dead) { return; }

    const x = this.x - camera.x;
    const y = this.y - camera.y;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this.squish, 2 - this.squish);

    // Flash when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    // Background box
    const textWidth = this.text.length * this.fontSize * 0.6;
    const boxWidth = textWidth + 30;
    const boxHeight = this.fontSize + 20;

    // Wobble the box
    const wobbleX = Math.sin(this.wobblePhase) * 3;
    const wobbleY = Math.cos(this.wobblePhase * 0.7) * 2;

    // Box shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-boxWidth / 2 + wobbleX + 3, -boxHeight / 2 + wobbleY + 3, boxWidth, boxHeight);

    // Box background
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(-boxWidth / 2 + wobbleX, -boxHeight / 2 + wobbleY, boxWidth, boxHeight);

    // Border
    ctx.strokeStyle = this.state === 'aiming' ? '#ffd700' : this.borderColor;
    ctx.lineWidth = this.state === 'aiming' ? 3 : 2;
    ctx.strokeRect(-boxWidth / 2 + wobbleX, -boxHeight / 2 + wobbleY, boxWidth, boxHeight);

    // Warning indicator when aiming
    if (this.state === 'aiming') {
      const warningAlpha = this.warningTimer / this.warningDuration;
      ctx.fillStyle = `rgba(255, 215, 0, ${warningAlpha * 0.3})`;
      ctx.fillRect(-boxWidth / 2 + wobbleX, -boxHeight / 2 + wobbleY, boxWidth, boxHeight);

      // Aim line preview
      ctx.strokeStyle = `rgba(255, 215, 0, ${warningAlpha})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.aimAngle) * 200, Math.sin(this.aimAngle) * 200);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Distorted text
    ctx.fillStyle = this.color;
    ctx.font = `bold ${this.fontSize}px Tajawal, Tahoma`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw each character with distortion
    for (let i = 0; i < this.text.length; i++) {
      const char = this.text[i];
      const charX = (i - (this.text.length - 1) / 2) * this.fontSize * 0.6 + wobbleX;
      const charY = wobbleY;

      ctx.save();
      ctx.translate(charX, charY);

      // Apply distortion
      const distortionAmount = this.distortion * (0.5 + Math.sin(this.wobblePhase + i) * 0.5);
      ctx.scale(1 + distortionAmount * 0.3, 1 - distortionAmount * 0.2);
      ctx.rotate(distortionAmount * 0.2 * Math.sin(this.wobblePhase + i * 0.5));

      ctx.fillText(char, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // Health bar
    if (this.health < this.maxHealth) {
      this.renderHealthBar(ctx, camera);
    }
  }

  renderHealthBar(ctx, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y - this.radius - 15;
    const width = 60;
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
