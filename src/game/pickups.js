/**
 * Links System - Collectible links that open the exit
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';

export class LinksSystem {
  constructor() {
    this.glowPhase = 0;
  }

  update(dt) {
    this.glowPhase += dt * CONFIG.links.glowSpeed;

    // Update link animations
    for (const link of GameState.entities.links) {
      if (!link.collected) {
        link.glowPhase = this.glowPhase;
        link.bobOffset = Math.sin(this.glowPhase + link.phaseOffset) * 4;
        link.rotation += dt * 2;
      }
    }
  }

  spawnLinks(count, bounds) {
    GameState.entities.links = [];

    const margin = CONFIG.links.spawnMargin;
    const width = bounds?.width || CONFIG.canvas.designWidth;
    const height = bounds?.height || CONFIG.canvas.designHeight;

    for (let i = 0; i < count; i++) {
      // Try to find a valid position (not too close to other links or center)
      let x, y;
      let attempts = 0;
      const maxAttempts = 50;

      do {
        x = margin + Math.random() * (width - 2 * margin);
        y = margin + Math.random() * (height - 2 * margin);
        attempts++;
      } while (
        attempts < maxAttempts &&
        this.isPositionTooClose(x, y, GameState.entities.links, 100)
      );

      const link = {
        x,
        y,
        radius: CONFIG.links.radius,
        collected: false,
        phaseOffset: Math.random() * Math.PI * 2,
        bobOffset: 0,
        rotation: 0,
        glowPhase: 0,
        type: 'link',
        id: `link_${Date.now()}_${i}`,
      };

      GameState.entities.links.push(link);
    }
  }

  isPositionTooClose(x, y, existingLinks, minDist) {
    for (const link of existingLinks) {
      const dx = link.x - x;
      const dy = link.y - y;
      if (dx * dx + dy * dy < minDist * minDist) {
        return true;
      }
    }
    return false;
  }

  render(ctx, camera) {
    for (const link of GameState.entities.links) {
      if (link.collected) { continue; }

      const x = link.x - camera.x + Math.cos(link.rotation) * 2;
      const y = link.y - camera.y + link.bobOffset;

      // Glow effect
      const glowIntensity = (Math.sin(link.glowPhase + link.phaseOffset) + 1) / 2;
      const glowAlpha = 0.3 + glowIntensity * CONFIG.links.glowIntensity * 0.5;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(link.rotation);

      // Outer glow
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, link.radius * 2);
      gradient.addColorStop(0, `rgba(0, 217, 165, ${glowAlpha})`);
      gradient.addColorStop(1, 'rgba(0, 217, 165, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, link.radius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Link body (chain link shape)
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      // Draw chain link (two overlapping circles with cutouts)
      const r = link.radius;
      const innerR = r * 0.4;

      // Outer ring
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner cutout (make it look like a link)
      ctx.strokeStyle = CONFIG.canvas.backgroundColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.stroke();

      // Restore link color for inner detail
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;

      // Horizontal bar (link connector)
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.stroke();

      // Vertical indicators
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(0, -innerR);
      ctx.moveTo(0, innerR);
      ctx.lineTo(0, r * 0.7);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Get remaining links count
  getRemainingCount() {
    return GameState.entities.links.filter((l) => !l.collected).length;
  }

  // Get collected count
  getCollectedCount() {
    return GameState.levelLinksCollected;
  }

  // Get required count
  getRequiredCount() {
    return GameState.levelLinksRequired;
  }
}

// Exit Door System
export class ExitSystem {
  constructor() {
    this.glowPhase = 0;
    this.particles = [];
  }

  update(dt) {
    this.glowPhase += dt * CONFIG.exit.glowSpeed;

    // Update exit particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha = p.life / p.maxLife;
      }
    }

    // Spawn ambient particles when revealed
    if (GameState.entities.exit?.revealed && Math.random() < 0.05) {
      this.spawnAmbientParticle();
    }
  }

  spawnAmbientParticle() {
    const { exit } = GameState.entities;
    if (!exit) { return; }

    const angle = Math.random() * Math.PI * 2;
    const dist = exit.width / 2 + Math.random() * 20;
    GameState.entities.particles.push({
      x: exit.x + Math.cos(angle) * dist,
      y: exit.y + Math.sin(angle) * dist - exit.height / 2,
      vx: Math.cos(angle) * 20,
      vy: Math.sin(angle) * 20 - 30,
      life: 1.0,
      maxLife: 1.0,
      color: '#ffd700',
      size: 2 + Math.random() * 3,
      type: 'exit',
    });
  }

  render(ctx, camera) {
    const { exit } = GameState.entities;
    if (!exit) { return; }

    const x = exit.x - camera.x;
    const y = exit.y - camera.y;

    if (!exit.revealed) {
      // Locked state - draw faint outline
      ctx.save();
      ctx.globalAlpha = 0.3;
      this.drawDoor(ctx, x, y, exit.width, exit.height, true);
      ctx.restore();
      return;
    }

    // Revealed state - full glow and animation
    ctx.save();
    ctx.translate(x, y);

    // Glow behind door
    const glowIntensity = (Math.sin(this.glowPhase) + 1) / 2;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, exit.width);
    gradient.addColorStop(0, `rgba(255, 215, 0, ${0.3 + glowIntensity * 0.3})`);
    gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, exit.width, 0, Math.PI * 2);
    ctx.fill();

    // Draw door
    this.drawDoor(ctx, 0, 0, exit.width, exit.height, false);

    // "EXIT" text or arrow
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 14px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('خروج', 0, 5);

    ctx.restore();
  }

  drawDoor(ctx, x, y, width, height, locked) {
    const halfW = width / 2;
    const halfH = height / 2;

    // Door frame
    ctx.strokeStyle = locked ? '#666' : '#ffd700';
    ctx.lineWidth = 3;
    ctx.fillStyle = locked ? '#222' : '#1a1a2e';

    // Main door rectangle
    ctx.beginPath();
    ctx.roundRect(x - halfW, y - halfH, width, height, 8);
    ctx.fill();
    ctx.stroke();

    // Door panels
    ctx.strokeStyle = locked ? '#444' : '#ffd700';
    ctx.lineWidth = 1;

    // Top panel
    ctx.beginPath();
    ctx.moveTo(x - halfW + 4, y - halfH + 4);
    ctx.lineTo(x + halfW - 4, y - halfH + 4);
    ctx.lineTo(x + halfW - 4, y);
    ctx.lineTo(x - halfW + 4, y);
    ctx.closePath();
    ctx.stroke();

    // Bottom panel
    ctx.beginPath();
    ctx.moveTo(x - halfW + 4, y);
    ctx.lineTo(x + halfW - 4, y);
    ctx.lineTo(x + halfW - 4, y + halfH - 4);
    ctx.lineTo(x - halfW + 4, y + halfH - 4);
    ctx.closePath();
    ctx.stroke();

    // Handle
    if (!locked) {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(x + halfW - 10, y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Lock icon
      ctx.strokeStyle = '#666';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + halfW - 10, y - 2, 5, 0, Math.PI, true);
      ctx.moveTo(x + halfW - 15, y - 2);
      ctx.lineTo(x + halfW - 15, y + 6);
      ctx.lineTo(x + halfW - 5, y + 6);
      ctx.lineTo(x + halfW - 5, y - 2);
      ctx.stroke();
    }
  }
}

// Add roundRect polyfill if needed
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  !CanvasRenderingContext2D.prototype.roundRect
) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (w < 2 * r) { r = w / 2; }
    if (h < 2 * r) { r = h / 2; }
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}
