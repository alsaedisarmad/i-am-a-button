/**
 * Player Entity - Movement, dash, health, rendering
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { audio } from '../core/audio.js';

export class Player {
  constructor() {
    this.radius = CONFIG.player.radius;
    this.color = '#e94560';
    this.dashColor = '#ff6b7a';
    this.invulnColor = '#ffaa00';
    this.trail = [];
    this.maxTrailLength = 8;
  }

  update(dt) {
    const state = GameState.player;
    const { input } = GameState;

    // Handle dash
    if (state.isDashing) {
      this.updateDash(dt);
      return;
    }

    // Normal movement with acceleration
    const accel = CONFIG.player.acceleration;
    const decel = CONFIG.player.deceleration;
    const { maxSpeed } = CONFIG.player;

    // Apply acceleration based on input
    if (input.moveX !== 0 || input.moveY !== 0) {
      state.vx += input.moveX * accel * dt;
      state.vy += input.moveY * accel * dt;
    } else {
      // Deceleration when no input
      const speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
      if (speed > 0) {
        const decelForce = Math.min(decel * dt, speed);
        state.vx -= (state.vx / speed) * decelForce;
        state.vy -= (state.vy / speed) * decelForce;
      }
    }

    // Clamp to max speed
    const speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
    if (speed > maxSpeed) {
      state.vx = (state.vx / speed) * maxSpeed;
      state.vy = (state.vy / speed) * maxSpeed;
    }

    // Update position
    state.x += state.vx * dt;
    state.y += state.vy * dt;

    // Clamp to level bounds
    if (GameState.levelData?.bounds) {
      const margin = this.radius;
      const { width, height } = GameState.levelData.bounds;
      state.x = Math.max(margin, Math.min(width - margin, state.x));
      state.y = Math.max(margin, Math.min(height - margin, state.y));
    }

    // Update trail for dash effect
    this.updateTrail();
  }

  updateDash(dt) {
    const state = GameState.player;
    state.dashTimer -= dt;

    // Dash movement (much faster)
    const { dashSpeed } = CONFIG.player;
    state.x += state.vx * dashSpeed * dt;
    state.y += state.vy * dt;

    // Add trail particles
    this.addTrailParticle();

    if (state.dashTimer <= 0) {
      state.isDashing = false;
      state.dashTimer = 0;
      // Restore normal speed after dash
      const speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
      if (speed > CONFIG.player.maxSpeed) {
        state.vx = (state.vx / speed) * CONFIG.player.maxSpeed;
        state.vy = (state.vy / speed) * CONFIG.player.maxSpeed;
      }
    }
  }

  tryDash() {
    const state = GameState.player;
    const { input } = GameState;

    // Need movement direction for dash
    if (input.moveX === 0 && input.moveY === 0 && state.vx === 0 && state.vy === 0) {
      return false;
    }

    if (state.dashCooldown.isReady() && !state.isDashing) {
      state.isDashing = true;
      state.dashTimer = CONFIG.player.dashDuration;
      state.dashCooldown.start();
      state.isInvulnerable = true;
      state.invulnerabilityTimer = CONFIG.player.dashInvulnerability;

      // Boost velocity for dash
      const speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
      if (speed > 0) {
        // Normalize and boost
        state.vx = (state.vx / speed) * CONFIG.player.maxSpeed;
        state.vy = (state.vy / speed) * CONFIG.player.maxSpeed;
      } else {
        // Use input direction
        const len = Math.sqrt(input.moveX * input.moveX + input.moveY * input.moveY);
        state.vx = (input.moveX / len) * CONFIG.player.maxSpeed;
        state.vy = (input.moveY / len) * CONFIG.player.maxSpeed;
      }

      // Screen shake
      GameState.camera.shakeIntensity = 8;

      // Vibration
      audio.vibrate([50, 30, 50]);

      return true;
    }
    return false;
  }

  updateTrail() {
    // Add position to trail
    this.trail.unshift({ x: GameState.player.x, y: GameState.player.y, alpha: 1 });
    if (this.trail.length > this.maxTrailLength) {
      this.trail.pop();
    }

    // Fade trail
    for (let i = 0; i < this.trail.length; i++) {
      this.trail[i].alpha = 1 - (i / this.trail.length) * 0.8;
    }
  }

  addTrailParticle() {
    // Add extra trail during dash
    this.trail.unshift({
      x: GameState.player.x,
      y: GameState.player.y,
      alpha: 0.8,
      isDash: true,
    });
    if (this.trail.length > this.maxTrailLength * 2) {
      this.trail.pop();
    }
  }

  render(ctx, alpha, camera) {
    const state = GameState.player;
    const x = state.x - camera.x;
    const y = state.y - camera.y;

    // Draw trail
    if (state.isDashing) {
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const t = this.trail[i];
        const tx = t.x - camera.x;
        const ty = t.y - camera.y;
        const trailAlpha = t.alpha * (t.isDash ? 0.6 : 0.3);
        const trailRadius = this.radius * (0.5 + 0.5 * (1 - i / this.trail.length));

        ctx.globalAlpha = trailAlpha;
        ctx.fillStyle = t.isDash ? this.dashColor : this.color;
        ctx.beginPath();
        ctx.arc(tx, ty, trailRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Draw player (button)
    const isInvuln = state.isInvulnerable && !state.isDashing;
    const { isDashing } = state;

    // Button body
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, this.radius * 0.6, this.radius * 0.8, this.radius * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Button base
    const gradient = ctx.createRadialGradient(
      -this.radius * 0.3,
      -this.radius * 0.3,
      0,
      0,
      0,
      this.radius,
    );

    if (isDashing) {
      gradient.addColorStop(0, '#ff8a9a');
      gradient.addColorStop(0.5, this.dashColor);
      gradient.addColorStop(1, '#c0392b');
    } else if (isInvuln) {
      gradient.addColorStop(0, '#ffcc66');
      gradient.addColorStop(0.5, this.invulnColor);
      gradient.addColorStop(1, '#e67e22');
    } else {
      gradient.addColorStop(0, '#ff6b7a');
      gradient.addColorStop(0.5, this.color);
      gradient.addColorStop(1, '#c0392b');
    }

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Button border
    ctx.strokeStyle = isDashing ? '#ffcccc' : isInvuln ? '#ffdd88' : '#ffffff';
    ctx.lineWidth = isDashing ? 3 : isInvuln ? 2 : 1;
    ctx.globalAlpha = isInvuln ? 0.5 + Math.sin(performance.now() / 50) * 0.3 : 1;
    ctx.stroke();

    // Button holes (like a real button)
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    const holeRadius = this.radius * 0.15;
    const holeOffset = this.radius * 0.35;

    // Four holes
    for (const [hx, hy] of [
      [-holeOffset, -holeOffset],
      [holeOffset, -holeOffset],
      [-holeOffset, holeOffset],
      [holeOffset, holeOffset],
    ]) {
      ctx.beginPath();
      ctx.arc(hx, hy, holeRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Health indicator (small hearts around button when damaged)
    if (state.health < state.maxHealth) {
      this.renderHealthIndicators(ctx);
    }

    ctx.restore();
  }

  renderHealthIndicators(ctx) {
    const state = GameState.player;
    const lostHealth = state.maxHealth - state.health;

    for (let i = 0; i < lostHealth; i++) {
      const angle = (i / lostHealth) * Math.PI * 2 - Math.PI / 2;
      const dist = this.radius + 18;
      const hx = Math.cos(angle) * dist;
      const hy = Math.sin(angle) * dist;

      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      // Small heart
      ctx.moveTo(hx, hy - 3);
      ctx.bezierCurveTo(hx - 4, hy - 6, hx - 8, hy - 2, hx, hy + 4);
      ctx.bezierCurveTo(hx + 8, hy - 2, hx + 4, hy - 6, hx, hy - 3);
      ctx.fill();
    }
  }
}
