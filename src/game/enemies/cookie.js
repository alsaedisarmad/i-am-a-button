/**
 * Cookie Enemy - Slow wandering cookie banner that chases when close
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { circleCircle, clamp } from '../collision.js';

export class CookieEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'cookie';
    this.x = x;
    this.y = y;
    this.radius = CONFIG.enemies.cookie.radius;
    this.speed = CONFIG.enemies.cookie.speed * difficultyMult;
    this.chaseSpeed = CONFIG.enemies.cookie.chaseSpeed * difficultyMult;
    this.chaseRange = CONFIG.enemies.cookie.chaseRange;
    this.damage = CONFIG.enemies.cookie.damage;
    this.health = CONFIG.enemies.cookie.health;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Wander behavior
    this.wanderAngle = Math.random() * Math.PI * 2;
    this.wanderTimer = 0;
    this.wanderInterval = 2 + Math.random() * 3;

    // Visual
    this.color = '#e8a87c';
    this.borderColor = '#c48b63';
    this.crackLevel = 0;
    this.crumbs = [];
    this.squish = 1;
    this.squishTarget = 1;
    this.flashTimer = 0;

    // State
    this.state = 'wander'; // wander, chase, stunned
    this.stunTimer = 0;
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

    // Update crumbs
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      const crumb = this.crumbs[i];
      crumb.life -= dt;
      crumb.x += crumb.vx * dt;
      crumb.y += crumb.vy * dt;
      crumb.vy += 200 * dt; // gravity
      if (crumb.life <= 0) {
        this.crumbs.splice(i, 1);
      }
    }

    // State machine
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);

    switch (this.state) {
      case 'wander':
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0) {
          this.wanderAngle += (Math.random() - 0.5) * Math.PI * 0.5;
          this.wanderTimer = this.wanderInterval;
        }

        // Check if player in chase range
        if (dist < this.chaseRange && !player.invulnerable) {
          this.state = 'chase';
        }

        // Wander movement
        this.x += Math.cos(this.wanderAngle) * this.speed * dt;
        this.y += Math.sin(this.wanderAngle) * dt * this.speed;
        break;

      case 'chase':
        if (dist > this.chaseRange * 1.5 || player.invulnerable) {
          this.state = 'wander';
          break;
        }

        // Chase player
        if (dist > 0) {
          this.x += (dx / dist) * this.chaseSpeed * dt;
          this.y += (dy / dist) * this.chaseSpeed * dt;
        }
        break;

      case 'stunned':
        this.stunTimer -= dt;
        if (this.stunTimer <= 0) {
          this.state = 'wander';
        }
        break;
    }

    // Clamp to bounds
    this.clampToBounds();

    // Check collision with player
    if (!player.invulnerable && !player.dashing) {
      if (circleCircle(this.x, this.y, this.radius, player.x, player.y, player.radius)) {
        this.onPlayerCollision(player);
      }
    }
  }

  clampToBounds() {
    const margin = this.radius;
    this.x = clamp(this.x, margin, CONFIG.canvas.designWidth - margin);
    this.y = clamp(this.y, margin, CONFIG.canvas.designHeight - margin);
  }

  onPlayerCollision(player) {
    // Deal damage to player
    player.takeDamage(this.damage);

    // Knockback
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    player.vx += (dx / dist) * 300;
    player.vy += (dy / dist) * 300;

    // Squish effect
    this.squishTarget = 0.6;

    // Stun briefly
    this.state = 'stunned';
    this.stunTimer = 0.5;
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead) { return false; }

    this.health -= amount;
    this.flashTimer = 0.1;
    this.invulnerable = true;
    this.invulnTimer = 0.2;

    // Knockback
    if (sourceX !== undefined && sourceY !== undefined) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.x += (dx / dist) * 20;
      this.y += (dy / dist) * 20;
    }

    // Squish
    this.squishTarget = 0.5;

    // Spawn crumbs
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 100;
      this.crumbs.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        life: 0.5 + Math.random() * 0.5,
        size: 2 + Math.random() * 3,
        color: this.color,
      });
    }

    // Update crack level
    const healthRatio = this.health / this.maxHealth;
    if (healthRatio < 0.3) { this.crackLevel = 3; } else if (healthRatio < 0.6) { this.crackLevel = 2; } else if (healthRatio < 1) { this.crackLevel = 1; }

    if (this.health <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    this.dead = true;

    // Death crumbs
    for (let i = 0; i < 15; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 200;
      this.crumbs.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 100,
        life: 1 + Math.random() * 1,
        size: 3 + Math.random() * 4,
        color: this.color,
      });
    }

    // Add score
    GameState.addScore(CONFIG.scoring.cookieKill);
  }

  render(ctx, camera) {
    if (this.dead) {
      // Render death crumbs
      for (const crumb of this.crumbs) {
        ctx.save();
        ctx.globalAlpha = crumb.life;
        ctx.fillStyle = crumb.color;
        ctx.beginPath();
        ctx.arc(crumb.x - camera.x, crumb.y - camera.y, crumb.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    const x = this.x - camera.x;
    const y = this.y - camera.y;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this.squish, 2 - this.squish); // Squish vertically, stretch horizontally

    // Flash white when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    // Cookie body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Cookie border
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Chocolate chips
    ctx.fillStyle = '#4a2c1a';
    const chips = [
      { x: -8, y: -5 },
      { x: 10, y: -3 },
      { x: -5, y: 10 },
      { x: 7, y: 8 },
      { x: 0, y: -12 },
      { x: 12, y: 5 },
    ];
    for (const chip of chips) {
      ctx.beginPath();
      ctx.arc(chip.x, chip.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cracks based on damage
    if (this.crackLevel > 0) {
      ctx.strokeStyle = '#8b5a3c';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';

      if (this.crackLevel >= 1) {
        ctx.beginPath();
        ctx.moveTo(-10, -5);
        ctx.lineTo(0, 5);
        ctx.stroke();
      }
      if (this.crackLevel >= 2) {
        ctx.beginPath();
        ctx.moveTo(10, -3);
        ctx.lineTo(-5, 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(5, 0);
        ctx.stroke();
      }
      if (this.crackLevel >= 3) {
        ctx.beginPath();
        ctx.moveTo(-12, 3);
        ctx.lineTo(8, -8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5, -10);
        ctx.lineTo(-8, 5);
        ctx.stroke();
      }
    }

    // Eyes (give it personality)
    ctx.fillStyle = '#2d1b0e';
    const eyeOffset = this.state === 'chase' ? 2 : 0;
    ctx.beginPath();
    ctx.arc(-6 + eyeOffset, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6 + eyeOffset, -4, 2, 0, Math.PI * 2);
    ctx.fill();

    // Angry eyebrows when chasing
    if (this.state === 'chase') {
      ctx.strokeStyle = '#2d1b0e';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-2, -6);
      ctx.moveTo(2, -6);
      ctx.lineTo(10, -8);
      ctx.stroke();
    }

    ctx.restore();

    // Health bar when damaged
    if (this.health < this.maxHealth) {
      this.renderHealthBar(ctx, camera);
    }
  }

  renderHealthBar(ctx, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y - this.radius - 8;
    const width = this.radius * 2;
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
