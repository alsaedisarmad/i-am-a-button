/**
 * Favicon Health - Draws button health on favicon
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';

export class FaviconHealth {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 32;
    this.canvas.height = 32;
    this.ctx = this.canvas.getContext('2d');
    this.link = null;
    this.lastUpdate = 0;
    this.minInterval = 1000; // Max once per second
    this.currentState = 'healthy'; // healthy, cracked, badlyCracked, broken
    this.init();
  }

  init() {
    // Find or create favicon link
    this.link = document.querySelector('link[rel="icon"]');
    if (!this.link) {
      this.link = document.createElement('link');
      this.link.rel = 'icon';
      this.link.type = 'image/png';
      document.head.appendChild(this.link);
    }
    this.update('healthy');
  }

  update(state) {
    const now = Date.now();

    // Throttle updates (except on damage)
    if (state !== 'damage' && now - this.lastUpdate < this.minInterval) {
      return;
    }

    // Determine health state from player
    let healthState = 'healthy';
    if (state === 'damage') {
      const healthRatio = GameState.player.health / CONFIG.player.maxHealth;
      if (healthRatio <= 0.2) { healthState = 'broken'; } else if (healthRatio <= 0.4) { healthState = 'badlyCracked'; } else if (healthRatio <= 0.6) { healthState = 'cracked'; } else { healthState = 'healthy'; }
    } else {
      healthState = state;
    }

    if (healthState === this.currentState && state !== 'damage') { return; }

    this.currentState = healthState;
    this.drawFavicon(healthState);
    this.lastUpdate = now;
  }

  drawFavicon(state) {
    const { ctx } = this;
    const size = 32;
    const center = size / 2;
    const radius = 12;

    // Clear
    ctx.clearRect(0, 0, size, size);

    // Colors based on state
    const colors = {
      healthy: {
        base: '#00d9a5',
        dark: '#00b890',
        border: '#00ffcc',
        highlight: 'rgba(255,255,255,0.4)',
      },
      cracked: {
        base: '#ffd700',
        dark: '#ccac00',
        border: '#fff000',
        highlight: 'rgba(255,255,255,0.3)',
      },
      badlyCracked: {
        base: '#ff9800',
        dark: '#cc7700',
        border: '#ffaa00',
        highlight: 'rgba(255,255,255,0.2)',
      },
      broken: {
        base: '#ff4444',
        dark: '#cc3333',
        border: '#ff6666',
        highlight: 'rgba(255,255,255,0.2)',
      },
    };

    const c = colors[state] || colors.healthy;

    // Background circle (subtle)
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(center, center + 1, radius, 0, Math.PI * 2);
    ctx.fill();

    // Button base
    const gradient = ctx.createRadialGradient(center - 2, center - 2, 0, center, center, radius);
    gradient.addColorStop(0, c.base);
    gradient.addColorStop(1, c.dark);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fill();

    // Border
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Highlight (top arc)
    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(center, center, radius - 2, Math.PI * 1.3, Math.PI * 0.3, true);
    ctx.stroke();

    // Cracks based on state
    if (state === 'cracked') {
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(center - 5, center - 3);
      ctx.lineTo(center + 2, center + 3);
      ctx.stroke();
    } else if (state === 'badlyCracked') {
      ctx.strokeStyle = '#666';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      // Multiple cracks
      ctx.beginPath();
      ctx.moveTo(center - 5, center - 3);
      ctx.lineTo(center + 2, center + 3);
      ctx.moveTo(center + 4, center - 2);
      ctx.lineTo(center - 2, center + 4);
      ctx.moveTo(center, center - 5);
      ctx.lineTo(center + 3, center);
      ctx.stroke();
    } else if (state === 'broken') {
      ctx.strokeStyle = '#444';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      // Shattered
      ctx.beginPath();
      ctx.moveTo(center - 6, center - 4);
      ctx.lineTo(center + 3, center + 4);
      ctx.moveTo(center + 5, center - 3);
      ctx.lineTo(center - 3, center + 5);
      ctx.moveTo(center - 1, center - 6);
      ctx.lineTo(center + 4, center - 1);
      ctx.moveTo(center + 2, center - 5);
      ctx.lineTo(center - 4, center + 2);
      ctx.stroke();

      // X mark
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(center - 4, center - 4);
      ctx.lineTo(center + 4, center + 4);
      ctx.moveTo(center + 4, center - 4);
      ctx.lineTo(center - 4, center + 4);
      ctx.stroke();
    }

    // "أنا" text for healthy state (tiny)
    if (state === 'healthy') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('أنا', center, center + 1);
    }

    // Update favicon
    this.link.href = this.canvas.toDataURL('image/png');
  }

  // Call on player damage
  onDamage() {
    this.update('damage');
  }

  // Call on health change
  onHealthChange() {
    this.update('healthChange');
  }

  // Reset to healthy
  reset() {
    this.update('healthy');
  }
}

// Singleton
export const FaviconHealthInstance = new FaviconHealth();
