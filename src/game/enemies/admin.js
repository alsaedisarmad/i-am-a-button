/**
 * Admin Enemy - Boss enemy for Level 5. Teleports, spawns minions, screen-wide attacks
 */

import { GameState } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { circleCircle, clamp } from '../collision.js';
import { PopupEnemy } from './popups.js';
import { CookieEnemy } from './cookie.js';

export class AdminEnemy {
  constructor(x, y, difficultyMult = 1) {
    this.type = 'admin';
    this.x = x;
    this.y = y;
    this.radius = CONFIG.enemies.admin.radius;
    this.speed = CONFIG.enemies.admin.speed * difficultyMult;
    this.teleportCooldown = CONFIG.enemies.admin.teleportCooldown / difficultyMult;
    this.minionSpawnCooldown = CONFIG.enemies.admin.minionSpawnCooldown / difficultyMult;
    this.screenAttackCooldown = CONFIG.enemies.admin.screenAttackCooldown / difficultyMult;
    this.damage = CONFIG.enemies.admin.damage;
    this.health = CONFIG.enemies.admin.health * difficultyMult;
    this.maxHealth = this.health;
    this.dead = false;
    this.invulnerable = false;
    this.invulnTimer = 0;

    // Phase system
    this.phase = 1; // 1, 2, 3
    this.phaseThresholds = [0.66, 0.33]; // Health ratios for phase transitions

    // Timers
    this.teleportTimer = 0;
    this.minionTimer = 0;
    this.screenAttackTimer = 0;
    this.attackWarningTimer = 0;

    // Visual
    this.color = '#9c27b0';
    this.glowColor = '#e040fb';
    this.eyeColor = '#ffffff';
    this.suitColor = '#1a1a1a';
    this.tieColor = '#ffd700';

    // State
    this.state = 'idle'; // idle, teleporting, spawning, screenAttack, stunned
    this.teleportTarget = { x: 0, y: 0 };
    this.teleportProgress = 0;
    this.stunTimer = 0;

    // Screen attack
    this.screenAttackActive = false;
    this.screenAttackProgress = 0;
    this.screenAttackZones = [];

    // Visual effects
    this.flashTimer = 0;
    this.scale = 1;
    this.scaleTarget = 1;
    this.rotation = 0;
    this.particles = [];
    this.afterimages = [];

    // Minions spawned
    this.minionsSpawned = 0;
    this.maxMinions = 3;

    // Intro
    this.introTimer = 2;
    this.introComplete = false;
  }

  update(dt, player) {
    if (this.dead) { return; }

    // Intro sequence
    if (!this.introComplete) {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this.introComplete = true;
        this.state = 'idle';
        this.teleportTimer = this.teleportCooldown;
        this.minionTimer = this.minionSpawnCooldown;
        this.screenAttackTimer = this.screenAttackCooldown;
      }
      return;
    }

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

    // Update scale
    this.scale += (this.scaleTarget - this.scale) * dt * 10;
    this.scaleTarget = 1;

    // Update afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const img = this.afterimages[i];
      img.life -= dt;
      img.alpha = img.life / img.maxLife;
      if (img.life <= 0) {
        this.afterimages.splice(i, 1);
      }
    }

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

    // Check phase transition
    const healthRatio = this.health / this.maxHealth;
    if (healthRatio < this.phaseThresholds[this.phase - 1] && this.phase < 3) {
      this.phase++;
      this.onPhaseChange();
    }

    // State machine
    switch (this.state) {
      case 'idle':
        this.teleportTimer -= dt;
        this.minionTimer -= dt;
        this.screenAttackTimer -= dt;

        // Slow drift toward player
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 200) {
          this.x += (dx / dist) * this.speed * 0.3 * dt;
          this.y += (dy / dist) * this.speed * 0.3 * dt;
        }

        // Decide next action
        if (this.teleportTimer <= 0) {
          this.state = 'teleporting';
          this.teleportProgress = 0;
          this.pickTeleportTarget(player);
        } else if (this.minionTimer <= 0 && this.getMinionCount() < this.maxMinions) {
          this.state = 'spawning';
        } else if (this.screenAttackTimer <= 0 && this.phase >= 2) {
          this.state = 'screenAttack';
          this.attackWarningTimer = 2; // 2 second warning
          this.prepareScreenAttack();
        }
        break;

      case 'teleporting':
        this.teleportProgress += dt * 3;
        if (this.teleportProgress >= 1) {
          // Create afterimage at old position
          this.afterimages.push({
            x: this.x,
            y: this.y,
            life: 0.5,
            maxLife: 0.5,
            alpha: 1,
          });

          // Teleport
          this.x = this.teleportTarget.x;
          this.y = this.teleportTarget.y;

          // Particles at new position
          this.spawnTeleportParticles();

          this.state = 'idle';
          this.teleportTimer = this.teleportCooldown * (this.phase === 3 ? 0.5 : 1);
        }
        break;

      case 'spawning':
        this.spawnMinion();
        this.minionTimer = this.minionSpawnCooldown * (this.phase === 3 ? 0.7 : 1);
        this.state = 'idle';
        break;

      case 'screenAttack':
        this.attackWarningTimer -= dt;
        if (this.attackWarningTimer <= 0 && !this.screenAttackActive) {
          this.screenAttackActive = true;
          this.screenAttackProgress = 0;
        }

        if (this.screenAttackActive) {
          this.screenAttackProgress += dt * 0.5; // 2 seconds to complete
          this.executeScreenAttack(dt, player);

          if (this.screenAttackProgress >= 1) {
            this.screenAttackActive = false;
            this.state = 'idle';
            this.screenAttackTimer = this.screenAttackCooldown * (this.phase === 3 ? 0.6 : 1);
            this.screenAttackZones = [];
          }
        }
        break;

      case 'stunned':
        this.stunTimer -= dt;
        if (this.stunTimer <= 0) {
          this.state = 'idle';
        }
        break;
    }

    this.clampToBounds();

    // Check collision with player (melee)
    if (!player.invulnerable && !player.dashing && this.state !== 'teleporting') {
      if (circleCircle(this.x, this.y, this.radius, player.x, player.y, player.radius)) {
        this.onPlayerCollision(player);
      }
    }
  }

  clampToBounds() {
    const margin = this.radius + 20;
    this.x = clamp(this.x, margin, CONFIG.canvas.designWidth - margin);
    this.y = clamp(this.y, margin, CONFIG.canvas.designHeight - margin);
  }

  pickTeleportTarget(player) {
    // Teleport to a position near but not on the player
    const angle = Math.random() * Math.PI * 2;
    const distance = 150 + Math.random() * 200;
    let tx = player.x + Math.cos(angle) * distance;
    let ty = player.y + Math.sin(angle) * distance;

    // Clamp to bounds
    const margin = this.radius + 50;
    tx = clamp(tx, margin, CONFIG.canvas.designWidth - margin);
    ty = clamp(ty, margin, CONFIG.canvas.designHeight - margin);

    this.teleportTarget = { x: tx, y: ty };
  }

  spawnTeleportParticles() {
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 300;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.8,
        color: this.glowColor,
        size: 3 + Math.random() * 4,
      });
    }
  }

  getMinionCount() {
    return GameState.entities.enemies.filter(
      (e) => (e.type === 'popup' || e.type === 'cookie') && !e.dead,
    ).length;
  }

  spawnMinion() {
    const angle = Math.random() * Math.PI * 2;
    const distance = this.radius + 50;
    const x = this.x + Math.cos(angle) * distance;
    const y = this.y + Math.sin(angle) * distance;

    const type = Math.random() > 0.5 ? 'popup' : 'cookie';
    const { enemyFactory } = GameState;
    if (enemyFactory) {
      enemyFactory.spawnEnemy(type, x, y, 1);
    }
    this.minionsSpawned++;
  }

  onPhaseChange() {
    // Stun briefly on phase change
    this.state = 'stunned';
    this.stunTimer = 1.5;
    this.scaleTarget = 1.3;
    this.flashTimer = 0.5;

    // Screen shake
    GameState.camera.shake = 15;
    GameState.camera.shakeTimer = 0.5;

    // Particles
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 200 + Math.random() * 400;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.5,
        color: this.glowColor,
        size: 4 + Math.random() * 5,
      });
    }

    // Play phase change sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('adminPhase');
    }
  }

  prepareScreenAttack() {
    // Create warning zones across the screen
    this.screenAttackZones = [];
    const zoneCount = this.phase === 3 ? 5 : 3;
    const zoneWidth = CONFIG.canvas.designWidth / zoneCount;

    for (let i = 0; i < zoneCount; i++) {
      // Randomly skip some zones
      if (this.phase < 3 && Math.random() > 0.7) { continue; }

      this.screenAttackZones.push({
        x: i * zoneWidth + zoneWidth / 2,
        y: CONFIG.canvas.designHeight / 2,
        width: zoneWidth * 0.8,
        height: CONFIG.canvas.designHeight,
        active: false,
        delay: i * 0.15,
      });
    }
  }

  executeScreenAttack(dt, player) {
    for (const zone of this.screenAttackZones) {
      if (this.screenAttackProgress > zone.delay && !zone.active) {
        zone.active = true;

        // Damage player if in zone
        if (!player.invulnerable && !player.dashing) {
          const halfW = zone.width / 2;
          const halfH = zone.height / 2;
          if (
            player.x > zone.x - halfW &&
            player.x < zone.x + halfW &&
            player.y > zone.y - halfH &&
            player.y < zone.y + halfH
          ) {
            player.takeDamage(this.damage);
            player.vy = -400; // Knock up
          }
        }
      }
    }
  }

  onPlayerCollision(player) {
    player.takeDamage(this.damage * 1.5);

    // Strong knockback
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    player.vx += (dx / dist) * 500;
    player.vy += (dy / dist) * 500;

    this.flashTimer = 0.2;
    this.scaleTarget = 0.8;
  }

  takeDamage(amount, sourceX, sourceY) {
    if (this.invulnerable || this.dead || this.state === 'teleporting') { return false; }

    this.health -= amount;
    this.flashTimer = 0.15;
    this.invulnerable = true;
    this.invulnTimer = 0.2;
    this.scaleTarget = 0.9;

    // Knockback
    if (sourceX !== undefined && sourceY !== undefined) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      this.x += (dx / dist) * 15;
      this.y += (dy / dist) * 15;
    }

    // Particles
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 200;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        color: this.glowColor,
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
    GameState.addScore(CONFIG.scoring.adminKill);

    // Massive death explosion
    for (let i = 0; i < 50; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 500;
      GameState.entities.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 2,
        maxLife: 2,
        color: this.glowColor,
        size: 4 + Math.random() * 6,
        type: 'adminDeath',
      });
    }

    // Screen shake
    GameState.camera.shake = 30;
    GameState.camera.shakeTimer = 1;

    // Trigger ending
    GameState.triggerEnding();
  }

  render(ctx, camera) {
    if (this.dead) {
      for (const p of this.particles) {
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

    // Render afterimages
    for (const img of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.3;
      this.drawAdmin(ctx, img.x - camera.x, img.y - camera.y, 1, true);
      ctx.restore();
    }

    const x = this.x - camera.x;
    const y = this.y - camera.y;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(this.scale, this.scale);

    // Flash when hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.5;
    }

    this.drawAdmin(ctx, 0, 0, this.scale, false);

    // Phase indicator
    this.renderPhaseIndicator(ctx);

    ctx.restore();

    // Screen attack warning zones
    if (this.state === 'screenAttack' && !this.screenAttackActive) {
      this.renderScreenAttackWarnings(ctx, camera);
    }

    // Screen attack active zones
    if (this.screenAttackActive) {
      this.renderScreenAttackActive(ctx, camera);
    }

    // Health bar (boss style)
    this.renderBossHealthBar(ctx, camera);
  }

  drawAdmin(ctx, x, y, scale, isAfterimage) {
    const r = this.radius * scale;

    // Glow
    if (!isAfterimage) {
      const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
      glowGradient.addColorStop(0, `rgba(156, 39, 176, ${0.3 * scale})`);
      glowGradient.addColorStop(1, 'rgba(156, 39, 176, 0)');
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body (suit)
    ctx.fillStyle = this.suitColor;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 0.7, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.arc(0, -r * 0.4, r * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(0, -r * 0.7, r * 0.6, Math.PI, 0, true);
    ctx.fill();

    // Eyes
    const eyeY = -r * 0.45;
    const eyeOffset = r * 0.18;

    // Left eye
    ctx.fillStyle = this.eyeColor;
    ctx.beginPath();
    ctx.ellipse(-eyeOffset, eyeY, r * 0.12, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Right eye
    ctx.beginPath();
    ctx.ellipse(eyeOffset, eyeY, r * 0.12, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupils (glowing)
    ctx.fillStyle = this.glowColor;
    ctx.beginPath();
    ctx.arc(-eyeOffset, eyeY, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOffset, eyeY, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows (stern)
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 3 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeOffset - r * 0.15, eyeY - r * 0.18);
    ctx.lineTo(-eyeOffset + r * 0.15, eyeY - r * 0.2);
    ctx.moveTo(eyeOffset - r * 0.15, eyeY - r * 0.2);
    ctx.lineTo(eyeOffset + r * 0.15, eyeY - r * 0.18);
    ctx.stroke();

    // Mustache
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.ellipse(-r * 0.12, -r * 0.2, r * 0.12, r * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.12, -r * 0.2, r * 0.12, r * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tie
    ctx.fillStyle = this.tieColor;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.lineTo(-r * 0.15, r * 0.3);
    ctx.lineTo(r * 0.15, r * 0.3);
    ctx.closePath();
    ctx.fill();

    // Tie knot
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Admin badge
    ctx.fillStyle = '#ffd700';
    ctx.font = `bold ${r * 0.3}px Tajawal, Tahoma`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ADMIN', 0, r * 0.7);

    // Crown (phase 3)
    if (this.phase === 3 && !isAfterimage) {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.7);
      ctx.lineTo(-r * 0.3, -r * 1.1);
      ctx.lineTo(-r * 0.1, -r * 0.7);
      ctx.lineTo(r * 0.1, -r * 1.1);
      ctx.lineTo(r * 0.3, -r * 0.7);
      ctx.lineTo(r * 0.5, -r * 1.1);
      ctx.lineTo(r * 0.5, -r * 0.7);
      ctx.closePath();
      ctx.fill();

      // Crown gems
      ctx.fillStyle = '#e91e63';
      ctx.beginPath();
      ctx.arc(0, -r * 0.9, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderPhaseIndicator(ctx) {
    const y = -this.radius - 30;
    ctx.fillStyle = this.glowColor;
    ctx.font = 'bold 16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const phaseNames = { 1: 'المدير', 2: 'كبير المدراء', 3: 'المدير التنفيذي' };
    ctx.fillText(phaseNames[this.phase], 0, y);
  }

  renderScreenAttackWarnings(ctx, camera) {
    for (const zone of this.screenAttackZones) {
      const x = zone.x - camera.x;
      const y = zone.y - camera.y;
      const halfW = zone.width / 2;
      const halfH = zone.height / 2;

      // Warning flash
      const alpha = 0.2 + Math.sin(Date.now() / 200) * 0.15;
      ctx.fillStyle = `rgba(255, 68, 68, ${alpha})`;
      ctx.fillRect(x - halfW, y - halfH, zone.width, zone.height);

      // Warning border
      ctx.strokeStyle = `rgba(255, 68, 68, ${alpha * 2})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([20, 10]);
      ctx.strokeRect(x - halfW, y - halfH, zone.width, zone.height);
      ctx.setLineDash([]);

      // Warning text
      ctx.fillStyle = `rgba(255, 68, 68, ${alpha * 2})`;
      ctx.font = 'bold 20px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠ تحذير', x, y - halfH - 30);
    }
  }

  renderScreenAttackActive(ctx, camera) {
    for (const zone of this.screenAttackZones) {
      if (!zone.active) { continue; }

      const x = zone.x - camera.x;
      const y = zone.y - camera.y;
      const halfW = zone.width / 2;
      const halfH = zone.height / 2;

      // Active attack zone
      const alpha = 0.4 + Math.sin(Date.now() / 100) * 0.1;
      const gradient = ctx.createLinearGradient(x - halfW, 0, x + halfW, 0);
      gradient.addColorStop(0, `rgba(156, 39, 176, ${alpha})`);
      gradient.addColorStop(0.5, `rgba(224, 64, 251, ${alpha})`);
      gradient.addColorStop(1, `rgba(156, 39, 176, ${alpha})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x - halfW, y - halfH, zone.width, zone.height);

      // Scanlines
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      for (let i = 0; i < zone.height; i += 4) {
        const yPos = y - halfH + i + ((Date.now() / 20) % 4);
        ctx.beginPath();
        ctx.moveTo(x - halfW, yPos);
        ctx.lineTo(x + halfW, yPos);
        ctx.stroke();
      }
    }
  }

  renderBossHealthBar(ctx, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y - this.radius - 40;
    const width = 200;
    const height = 12;

    // Background
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - width / 2 - 2, y - 2, width + 4, height + 4);

    // Health segments (3 phases)
    const segmentWidth = width / 3;
    for (let i = 0; i < 3; i++) {
      const segX = x - width / 2 + i * segmentWidth;
      const healthInSegment = Math.max(0, Math.min(1, (this.health / this.maxHealth - i / 3) * 3));

      // Segment background
      ctx.fillStyle = '#333';
      ctx.fillRect(segX, y, segmentWidth - 2, height);

      // Segment health
      if (healthInSegment > 0) {
        const colors = ['#4caf50', '#ff9800', '#f44336'];
        ctx.fillStyle = colors[i];
        ctx.fillRect(segX, y, (segmentWidth - 2) * healthInSegment, height);
      }

      // Segment border
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.strokeRect(segX, y, segmentWidth - 2, height);
    }

    // Boss label
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 12px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('المدير', x, y - 5);
  }
}
