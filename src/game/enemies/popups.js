/**
 * Popup Enemy - Spawns at screen edges, rushes player, can be dashed through
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { circleCircle, clamp } from '../collision.js';

const POPUP_TEXTS = [
  'اشترك الآن!',
  'قبل ملفات تعريف الارتباط',
  'سماح بالإشعارات؟',
  'تحديث متاح',
  'عروض خاصة',
  'تحميل...',
  'خطأ 404',
  'هل أنت متأكد؟',
  'انقر هنا',
  'مجاني!',
  'عرض محدود',
];

const POPUP_TYPES = [
  { bg: '#ffffff', border: '#cccccc', text: '#1a1a1a', weight: 'normal' },
  { bg: '#fff3cd', border: '#ffc107', text: '#856404', weight: 'bold' },
  { bg: '#f8d7da', border: '#dc3545', text: '#721c24', weight: 'bold' },
  { bg: '#d1ecf1', border: '#17a2b8', text: '#0c5460', weight: 'normal' },
];

export class PopupEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'popup';
    this.x = x;
    this.y = y;
    this.width = CONFIG.enemies.popup.width;
    this.height = CONFIG.enemies.popup.height;
    this.speed = CONFIG.enemies.popup.speed * difficultyMult;
    this.rushSpeed = CONFIG.enemies.popup.rushSpeed * difficultyMult;
    this.damage = CONFIG.enemies.popup.damage;
    this.health = CONFIG.enemies.popup.health;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Visual
    const style = POPUP_TYPES[Math.floor(Math.random() * POPUP_TYPES.length)];
    this.bgColor = style.bg;
    this.borderColor = style.border;
    this.textColor = style.text;
    this.fontWeight = style.weight;
    this.text = POPUP_TEXTS[Math.floor(Math.random() * POPUP_TEXTS.length)];
    this.closeBtnHover = false;

    // Behavior
    this.state = 'spawning'; // spawning, idle, rushing, closing
    this.spawnTimer = 0.5;
    this.rushTimer = 0;
    this.rushCooldown = 3 + Math.random() * 2;
    this.rushDuration = 1.5;
    this.targetX = 0;
    this.targetY = 0;

    // Visual effects
    this.flashTimer = 0;
    this.scale = 0.1;
    this.scaleTarget = 1;
    this.shake = 0;
    this.shakeTimer = 0;
    this.cornerRadius = 8;

    // Particles
    this.particles = [];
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

    // Update scale animation
    this.scale += (this.scaleTarget - this.scale) * dt * 10;

    // Update shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shake = (Math.random() - 0.5) * 10 * (this.shakeTimer / 0.3);
    } else {
      this.shake = 0;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 100 * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // State machine
    switch (this.state) {
      case 'spawning':
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.state = 'idle';
          this.rushTimer = this.rushCooldown;
        }
        break;

      case 'idle':
        this.rushTimer -= dt;
        if (this.rushTimer <= 0) {
          this.state = 'rushing';
          this.rushTimer = this.rushDuration;
          // Target player position
          this.targetX = player.x;
          this.targetY = player.y;
        }
        // Slow drift
        this.x += (Math.random() - 0.5) * 20 * dt;
        this.y += (Math.random() - 0.5) * 20 * dt;
        break;

      case 'rushing':
        this.rushTimer -= dt;
        // Move toward target
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 10) {
          this.x += (dx / dist) * this.rushSpeed * dt;
          this.y += (dy / dist) * this.rushSpeed * dt;
        }

        if (this.rushTimer <= 0) {
          this.state = 'idle';
          this.rushTimer = this.rushCooldown;
        }
        break;
    }

    this.clampToBounds();

    // Check collision with player
    if (!player.invulnerable) {
      if (this.checkPlayerCollision(player)) {
        if (player.dashing) {
          // Player dashed through - destroy popup
          this.die(true);
        } else {
          this.onPlayerCollision(player);
        }
      }
    }
  }

  clampToBounds() {
    const margin = 10;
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
    // AABB vs Circle collision
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    const closestX = clamp(player.x, this.x - halfW, this.x + halfW);
    const closestY = clamp(player.y, this.y - halfH, this.y + halfH);
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    return dx * dx + dy * dy < player.radius * player.radius;
  }

  onPlayerCollision(player) {
    player.takeDamage(this.damage);

    // Knockback
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    player.vx += (dx / dist) * 400;
    player.vy += (dy / dist) * 400;

    // Shake
    this.shakeTimer = 0.3;
    this.scaleTarget = 0.9;
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead) { return false; }

    this.health -= amount;
    this.flashTimer = 0.1;
    this.invulnerable = true;
    this.invulnTimer = 0.2;
    this.scaleTarget = 0.8;
    this.shakeTimer = 0.2;

    // Knockback
    if (sourceX !== undefined && sourceY !== undefined) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.x += (dx / dist) * 30;
      this.y += (dy / dist) * 30;
    }

    // Particles
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 100;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        life: 0.5,
        color: this.borderColor,
        size: 2 + Math.random() * 3,
      });
    }

    if (this.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die(dashed = false) {
    this.dead = true;
    GameState.addScore(dashed ? CONFIG.scoring.popupDash : CONFIG.scoring.popupKill);

    // Death particles
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 300;
      GameState.entities.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 1,
        color: this.borderColor,
        size: 3 + Math.random() * 5,
        type: 'popupDeath',
      });
    }
  }

  render(ctx, camera) {
    if (this.dead) {
      // Render death particles
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    const x = this.x - camera.x + this.shake;
    const y = this.y - camera.y;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this.scale, this.scale);

    // Flash when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(-this.width / 2 + 3, -this.height / 2 + 3, this.width, this.height);

    // Background
    ctx.fillStyle = this.bgColor;
    this.roundRect(
      ctx,
      -this.width / 2,
      -this.height / 2,
      this.width,
      this.height,
      this.cornerRadius,
    );
    ctx.fill();

    // Border
    ctx.strokeStyle = this.state === 'rushing' ? '#ffd700' : this.borderColor;
    ctx.lineWidth = this.state === 'rushing' ? 3 : 2;
    this.roundRect(
      ctx,
      -this.width / 2,
      -this.height / 2,
      this.width,
      this.height,
      this.cornerRadius,
    );
    ctx.stroke();

    // Title bar
    ctx.fillStyle = this.borderColor;
    this.roundRect(ctx, -this.width / 2, -this.height / 2, this.width, 28, this.cornerRadius);
    ctx.fill();

    // Title bar bottom edge (sharp corners)
    ctx.fillRect(
      -this.width / 2,
      -this.height / 2 + 28 - this.cornerRadius,
      this.width,
      this.cornerRadius,
    );

    // Window controls (fake)
    ctx.fillStyle = '#ff5f57';
    ctx.beginPath();
    ctx.arc(-this.width / 2 + 14, -this.height / 2 + 14, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffbd2e';
    ctx.beginPath();
    ctx.arc(-this.width / 2 + 34, -this.height / 2 + 14, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#28ca42';
    ctx.beginPath();
    ctx.arc(-this.width / 2 + 54, -this.height / 2 + 14, 7, 0, Math.PI * 2);
    ctx.fill();

    // Close button (X) - interactive looking
    const closeX = this.width / 2 - 20;
    const closeY = -this.height / 2 + 14;
    ctx.strokeStyle = this.textColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(closeX - 6, closeY - 6);
    ctx.lineTo(closeX + 6, closeY + 6);
    ctx.moveTo(closeX + 6, closeY - 6);
    ctx.lineTo(closeX - 6, closeY + 6);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Content text
    ctx.fillStyle = this.textColor;
    ctx.font = `${this.fontWeight} 14px Tajawal, Tahoma`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.text, 0, 10);

    // Rush indicator
    if (this.state === 'rushing') {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      this.roundRect(
        ctx,
        -this.width / 2 - 4,
        -this.height / 2 - 4,
        this.width + 8,
        this.height + 8,
        this.cornerRadius + 4,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Health bar
    if (this.health < this.maxHealth) {
      this.renderHealthBar(ctx, camera);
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
