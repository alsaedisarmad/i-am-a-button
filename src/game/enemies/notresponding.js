/**
 * Not Responding Enemy - Grayed-out window that freezes player on contact
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { circleCircle, clamp } from '../collision.js';

export class NotRespondingEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'notResponding';
    this.x = x;
    this.y = y;
    this.width = CONFIG.enemies.notResponding.width;
    this.height = CONFIG.enemies.notResponding.height;
    this.speed = CONFIG.enemies.notResponding.speed * difficultyMult;
    this.freezeDuration = CONFIG.enemies.notResponding.freezeDuration;
    this.damage = CONFIG.enemies.notResponding.damage;
    this.health = CONFIG.enemies.notResponding.health;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Visual
    this.bgColor = '#9e9e9e';
    this.borderColor = '#757575';
    this.titleColor = '#ffffff';
    this.dimmedColor = '#bdbdbd';
    this.title = 'البرنامج لا يستجيب';
    this.iconColor = '#616161';

    // Behavior
    this.state = 'drifting'; // drifting, charging, frozen
    this.driftAngle = Math.random() * Math.PI * 2;
    this.driftTimer = 0;
    this.chargeTimer = 0;
    this.chargeCooldown = 4 + Math.random() * 3;
    this.chargeSpeed = this.speed * 3;
    this.targetX = 0;
    this.targetY = 0;

    // Freeze effect
    this.freezeTimer = 0;
    this.freezeParticles = [];

    // Visual effects
    this.flashTimer = 0;
    this.grayScale = 1;
    this.flickerTimer = 0;
    this.flickerVisible = true;
    this.shake = 0;
    this.shakeTimer = 0;

    // "Not responding" banner
    this.showBanner = false;
    this.bannerTimer = 0;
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

    // Update flicker
    this.flickerTimer += dt;
    if (this.flickerTimer > 0.1 + Math.random() * 0.2) {
      this.flickerTimer = 0;
      this.flickerVisible = Math.random() > 0.1;
    }

    // Update shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shake = (Math.random() - 0.5) * 8;
    } else {
      this.shake = 0;
    }

    // Update freeze particles
    for (let i = this.freezeParticles.length - 1; i >= 0; i--) {
      const p = this.freezeParticles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 50 * dt;
      if (p.life <= 0) {
        this.freezeParticles.splice(i, 1);
      }
    }

    // Update banner
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.showBanner = false;
      }
    }

    // State machine
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    switch (this.state) {
      case 'drifting':
        this.driftTimer -= dt;
        if (this.driftTimer <= 0) {
          this.driftAngle += (Math.random() - 0.5) * Math.PI * 0.5;
          this.driftTimer = 1 + Math.random() * 2;
        }

        // Check if should charge
        if (dist < 300 && this.chargeTimer <= 0) {
          this.state = 'charging';
          this.chargeTimer = 2; // Charge duration
          this.targetX = player.x;
          this.targetY = player.y;
          this.showBanner = true;
          this.bannerTimer = 1.5;
        } else {
          this.chargeTimer -= dt;
        }

        // Drift movement
        this.x += Math.cos(this.driftAngle) * this.speed * dt;
        this.y += Math.sin(this.driftAngle) * this.speed * dt;
        break;

      case 'charging':
        this.chargeTimer -= dt;
        // Move toward target
        const tx = this.targetX - this.x;
        const ty = this.targetY - this.y;
        const tdist = Math.sqrt(tx * tx + ty * ty);
        if (tdist > 10) {
          this.x += (tx / tdist) * this.chargeSpeed * dt;
          this.y += (ty / tdist) * this.chargeSpeed * dt;
        }

        if (this.chargeTimer <= 0) {
          this.state = 'drifting';
          this.chargeTimer = this.chargeCooldown;
        }
        break;
    }

    this.clampToBounds();

    // Check collision with player
    if (!player.invulnerable && !player.dashing) {
      if (this.checkPlayerCollision(player)) {
        this.onPlayerCollision(player);
      }
    }
  }

  clampToBounds() {
    const margin = 20;
    this.x = clamp(
      this.x,
      this.width / 2 + margin,
      CONFIG.canvas.designWidth - this.width / 2 - margin,
    );
    this.y = clamp(
      this.y,
      this.height / 2 + margin,
      CONFIG.canvas.designHeight - this.height / 2 - margin,
    );
  }

  checkPlayerCollision(player) {
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    const closestX = clamp(player.x, this.x - halfW, this.x + halfW);
    const closestY = clamp(player.y, this.y - halfH, this.y + halfH);
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    return dx * dx + dy * dy < player.radius * player.radius;
  }

  onPlayerCollision(player) {
    // Freeze player
    player.freeze(this.freezeDuration);

    // Deal damage
    player.takeDamage(this.damage);

    // Knockback
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    player.vx += (dx / dist) * 300;
    player.vy += (dy / dist) * 300;

    // Visual feedback
    this.flashTimer = 0.3;
    this.shakeTimer = 0.5;
    this.showBanner = true;
    this.bannerTimer = 2;

    // Freeze particles
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 150;
      this.freezeParticles.push({
        x: player.x,
        y: player.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        life: this.freezeDuration,
        color: '#ffffff',
        size: 2 + Math.random() * 3,
        type: 'freeze',
      });
    }
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead) { return false; }

    this.health -= amount;
    this.flashTimer = 0.15;
    this.invulnerable = true;
    this.invulnTimer = 0.25;
    this.shakeTimer = 0.3;

    // Knockback
    if (sourceX !== undefined && sourceY !== undefined) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.x += (dx / dist) * 25;
      this.y += (dy / dist) * 25;
    }

    // Particles
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 200;
      this.freezeParticles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        color: this.borderColor,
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
    GameState.addScore(CONFIG.scoring.notRespondingKill);

    // Death particles
    for (let i = 0; i < 25; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 300;
      GameState.entities.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.5,
        maxLife: 1.5,
        color: this.borderColor,
        size: 3 + Math.random() * 5,
        type: 'notRespondingDeath',
      });
    }
  }

  render(ctx, camera) {
    if (this.dead) {
      for (const p of this.freezeParticles) {
        ctx.save();
        ctx.globalAlpha = p.life / (p.maxLife || 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    // Flicker effect
    if (!this.flickerVisible) { return; }

    const x = this.x - camera.x + this.shake;
    const y = this.y - camera.y;
    const halfW = this.width / 2;
    const halfH = this.height / 2;

    ctx.save();
    ctx.translate(x, y);

    // Flash when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    // Window shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-halfW + 4, -halfH + 4, this.width, this.height);

    // Window background (grayed out)
    ctx.fillStyle = this.bgColor;
    ctx.fillRect(-halfW, -halfH, this.width, this.height);

    // Title bar
    ctx.fillStyle = '#616161';
    ctx.fillRect(-halfW, -halfH, this.width, 30);

    // Title bar text
    ctx.fillStyle = this.titleColor;
    ctx.font = '14px Tajawal, Tahoma';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.title, halfW - 50, -halfH + 15);

    // Window controls
    // Close button (red, but disabled looking)
    ctx.fillStyle = '#ef5350';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-halfW + 15, -halfH + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Minimize
    ctx.fillStyle = '#ffa726';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-halfW + 35, -halfH + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Maximize
    ctx.fillStyle = '#66bb6a';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-halfW + 55, -halfH + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Content area - dimmed
    ctx.fillStyle = this.dimmedColor;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-halfW + 10, -halfH + 40, this.width - 20, this.height - 50);
    ctx.globalAlpha = 1;

    // Fake content lines
    ctx.strokeStyle = '#757575';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const lineY = -halfH + 50 + i * 30;
      ctx.beginPath();
      ctx.moveTo(-halfW + 20, lineY);
      ctx.lineTo(halfW - 20, lineY);
      ctx.stroke();
    }

    // "Not Responding" banner
    if (this.showBanner) {
      const bannerY = -halfH - 35;
      ctx.fillStyle = '#f44336';
      ctx.fillRect(-halfW, bannerY, this.width, 30);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠ لا يستجيب', 0, bannerY + 15);
    }

    // Border
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(-halfW, -halfH, this.width, this.height);

    // Charge indicator
    if (this.state === 'charging') {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 5]);
      ctx.strokeRect(-halfW - 4, -halfH - 4, this.width + 8, this.height + 8);
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Freeze particles
    for (const p of this.freezeParticles) {
      ctx.save();
      ctx.globalAlpha = p.life / (p.maxLife || 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Health bar
    if (this.health < this.maxHealth) {
      this.renderHealthBar(ctx, camera);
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
