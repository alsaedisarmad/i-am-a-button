/**
 * Game Renderer - Handles all Canvas 2D rendering
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';

export class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.frameCount = 0;
    this.fps = 60;
    this.lastFpsUpdate = 0;

    // Screen shake
    this.shakeX = 0;
    this.shakeY = 0;

    // Debug
    this.showDebug = false;
  }

  resize(width, height) {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.canvas.style.width = `${width }px`;
    this.canvas.style.height = `${height }px`;
    this.ctx.scale(dpr, dpr);
    this.width = width;
    this.height = height;
  }

  renderWorld(interpolation) {
    const { ctx } = this;
    const { camera } = GameState;

    // Clear
    ctx.fillStyle = CONFIG.canvas.backgroundColor;
    ctx.fillRect(0, 0, this.width, this.height);

    // Apply camera transform with interpolation
    const interpX = camera.x + (camera.targetX - camera.x) * interpolation;
    const interpY = camera.y + (camera.targetY - camera.y) * interpolation;

    // Screen shake
    this.shakeX = 0;
    this.shakeY = 0;
    if (camera.shake > 0 && !GameState.settings.reducedMotion) {
      this.shakeX = (Math.random() - 0.5) * camera.shake * 2;
      this.shakeY = (Math.random() - 0.5) * camera.shake * 2;
    }

    ctx.save();
    ctx.translate(
      -interpX + this.width / 2 + this.shakeX,
      -interpY + this.height / 2 + this.shakeY,
    );

    // Render level background/mechanics
    this.renderLevelBackground(ctx);

    // Render entities
    this.renderEntities(ctx);

    // Render player
    this.renderPlayer(ctx);

    // Render particles
    this.renderParticles(ctx);

    // Render projectiles
    this.renderProjectiles(ctx);

    ctx.restore();

    // Update FPS counter
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsUpdate >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = now;
    }
  }

  renderLevelBackground(ctx) {
    const level = GameState.levelLoader?.currentLevel;
    if (!level) { return; }

    // Level background color
    ctx.fillStyle = level.backgroundColor || CONFIG.canvas.backgroundColor;
    ctx.fillRect(0, 0, level.width, level.height);

    // Level bounds border
    ctx.strokeStyle = level.wallColor || '#30363d';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, level.width, level.height);

    // Vanishing floor sections (Level 3)
    if (level.vanishingFloor) {
      level.vanishingFloor.forEach((section) => {
        if (!section.vanished) {
          ctx.fillStyle = `rgba(100, 100, 100, ${section.alpha || 1})`;
          ctx.fillRect(section.x, section.y, section.width, section.height);

          // Grid pattern
          ctx.strokeStyle = `rgba(150, 150, 150, ${(section.alpha || 1) * 0.3})`;
          ctx.lineWidth = 1;
          const gridSize = 40;
          for (let { x } = section; x < section.x + section.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, section.y);
            ctx.lineTo(x, section.y + section.height);
            ctx.stroke();
          }
          for (let { y } = section; y < section.y + section.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(section.x, y);
            ctx.lineTo(section.x + section.width, y);
            ctx.stroke();
          }
        }
      });
    }

    // Broken table sections (Level 4)
    if (level.brokenTable) {
      level.brokenTable.forEach((section) => {
        ctx.fillStyle = section.intact ? '#8b7355' : '#30363d';
        ctx.fillRect(section.x, section.y, section.width, section.height);

        // Wood grain for intact sections
        if (section.intact) {
          ctx.strokeStyle = '#6b5b45';
          ctx.lineWidth = 1;
          for (let i = 0; i < 5; i++) {
            const y = section.y + ((i + 0.5) * section.height) / 5;
            ctx.beginPath();
            ctx.moveTo(section.x, y);
            ctx.lineTo(section.x + section.width, y);
            ctx.stroke();
          }
        }
      });
    }

    // Walls
    if (level.walls) {
      ctx.fillStyle = level.wallColor || '#30363d';
      level.walls.forEach((wall) => {
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
      });
    }
  }

  renderEntities(ctx) {
    // Render enemies
    for (const enemy of GameState.entities.enemies) {
      if (enemy.active && !enemy.dead) {
        enemy.render(ctx);
      }
    }

    // Render links
    for (const link of GameState.entities.links) {
      if (!link.collected) {
        link.render(ctx);
      }
    }

    // Render exit
    if (GameState.entities.exit && GameState.entities.exit.revealed) {
      GameState.entities.exit.render(ctx);
    }
  }

  renderPlayer(ctx) {
    const { player } = GameState;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Dash trail
    if (player.dashTrail && player.dashTrail.length > 1) {
      ctx.strokeStyle = 'rgba(0, 217, 165, 0.5)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(player.dashTrail[0].x, player.dashTrail[0].y);
      for (let i = 1; i < player.dashTrail.length; i++) {
        const alpha = (i / player.dashTrail.length) * 0.5;
        ctx.globalAlpha = alpha;
        ctx.lineTo(player.dashTrail[i].x, player.dashTrail[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Invulnerability flash
    if (player.invulnerable && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    // Player body (button)
    const r = player.radius;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.7, r * 0.8, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Button base
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gradient.addColorStop(0, player.color);
    gradient.addColorStop(1, player.darkColor);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Button border
    ctx.strokeStyle = player.borderColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Button highlight (top)
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, Math.PI * 1.2, Math.PI * 0.2, true);
    ctx.stroke();

    // Button face - "أنا زرّ" text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('أنا زرّ', 0, 2);

    // Dash cooldown indicator (ring around button)
    if (player.dashCooldown > 0) {
      const progress = 1 - player.dashCooldown / CONFIG.player.dashCooldown;
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    // Health indicators (small hearts/dots around button)
    this.renderPlayerHealth(ctx, player);

    ctx.restore();
  }

  renderPlayerHealth(ctx, player) {
    const r = player.radius;
    const { maxHealth } = CONFIG.player;
    const { health } = player;

    for (let i = 0; i < maxHealth; i++) {
      const angle = (i / maxHealth) * Math.PI * 2 - Math.PI / 2;
      const dist = r + 18;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;

      if (i < health) {
        // Full health
        ctx.fillStyle = '#ff4444';
      } else {
        // Empty health
        ctx.fillStyle = '#333';
      }

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();

      // Heart shape for full health
      if (i < health) {
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.moveTo(x, y - 2);
        ctx.bezierCurveTo(x - 3, y - 5, x - 6, y - 2, x, y + 3);
        ctx.bezierCurveTo(x + 6, y - 2, x + 3, y - 5, x, y - 2);
        ctx.fill();
      }
    }
  }

  renderParticles(ctx) {
    for (const particle of GameState.entities.particles) {
      ctx.save();
      ctx.globalAlpha =
        particle.alpha !== undefined ? particle.alpha : particle.life / (particle.maxLife || 1);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderProjectiles(ctx) {
    for (const projectile of GameState.entities.projectiles) {
      ctx.save();
      ctx.translate(projectile.x, projectile.y);
      ctx.rotate(projectile.rotation || 0);

      // Captcha projectile (distorted character)
      if (projectile.source === 'captcha') {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 20px Tajawal, Tahoma';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const chars = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي';
        const char = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(char, 0, 0);
      } else {
        // Generic projectile
        ctx.fillStyle = projectile.color || '#ff4444';
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // Screen effects
  renderScreenFlash(color, intensity) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  renderVignette(intensity = 0.5) {
    const { ctx } = this;
    const gradient = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      0,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) / 2,
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, `rgba(0,0,0,${intensity})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
