/**
 * Collision System - Pure functions for collision detection
 * Testable independently of game loop
 */

import { GameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { audio } from '../core/audio.js';
import { fmt } from '../strings.ar.js';

// Utility: Clamp value between min and max
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Circle vs Circle collision
export function circleCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distSq = dx * dx + dy * dy;
  const radiusSum = r1 + r2;
  return distSq <= radiusSum * radiusSum;
}

// Circle vs Rectangle collision
export function circleRect(cx, cy, radius, rx, ry, rw, rh) {
  // Find closest point on rectangle to circle center
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));

  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

// Rectangle vs Rectangle collision (includes touching edges)
export function rectRect(r1x, r1y, r1w, r1h, r2x, r2y, r2w, r2h) {
  return r1x <= r2x + r2w && r1x + r1w >= r2x && r1y <= r2y + r2h && r1y + r1h >= r2y;
}

// Point in circle
export function pointCircle(px, py, cx, cy, radius) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= radius * radius;
}

// Point in rectangle
export function pointRect(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}

// Line segment vs circle (for dash line collision)
export function lineCircle(x1, y1, x2, y2, cx, cy, radius) {
  // Project circle center onto line segment
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;

  if (lengthSq === 0) {
    // Line is a point
    return pointCircle(x1, y1, cx, cy, radius);
  }

  // Parameter t of projection
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));

  // Closest point on segment
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;

  // Distance from circle center to closest point
  const distDx = cx - closestX;
  const distDy = cy - closestY;
  return distDx * distDx + distDy * distDy <= radius * radius;
}

export class CollisionSystem {
  constructor() {
    this.checkOrder = [
      'player-enemy',
      'player-link',
      'player-exit',
      'player-floor',
      'dash-enemy',
      'enemy-enemy',
    ];
  }

  checkAll() {
    // Player vs Enemies
    this.checkPlayerEnemies();

    // Player vs Links
    this.checkPlayerLinks();

    // Player vs Exit
    this.checkPlayerExit();

    // Player vs Floor (level 3)
    this.checkPlayerFloor();

    // Dash vs Enemies (dash kills)
    this.checkDashEnemies();

    // Enemy vs Enemy (separation)
    this.checkEnemyEnemy();
  }

  checkPlayerEnemies() {
    const { player } = GameState;
    if (player.isInvulnerable) { return; }

    for (const enemy of GameState.entities.enemies) {
      if (enemy.dead) { continue; }

      if (
        CollisionSystem.circleCircle(
          player.x,
          player.y,
          player.radius,
          enemy.x,
          enemy.y,
          enemy.radius,
        )
      ) {
        this.resolvePlayerEnemyCollision(enemy);
      }
    }
  }

  resolvePlayerEnemyCollision(enemy) {
    const { player } = GameState;
    const damage = enemy.damage || 1;

    // Knockback
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const knockback = 150;

    player.vx = (dx / dist) * knockback;
    player.vy = (dy / dist) * knockback;

    // Apply damage
    const died = this.applyDamage(damage, enemy);

    // Enemy reaction
    if (enemy.onHit) {
      enemy.onHit(player);
    }

    // Screen shake
    GameState.camera.shakeIntensity = CONFIG.camera.maxShake * 0.5;

    // Vibration
    audio.vibrate([100, 50, 100]);

    return died;
  }

  applyDamage(amount, source) {
    const { player } = GameState;
    if (player.isInvulnerable || GameState.debug.invincible) { return false; }

    player.health = Math.max(0, player.health - amount);
    player.isInvulnerable = true;
    player.invulnerabilityTimer = CONFIG.player.hitInvulnerability;
    GameState.levelDamageTaken += amount;
    GameState.levelNoDamage = false;

    // Play hit sound
    audio.playSound('hit');

    // Narrator
    if (window.narrator) {
      window.narrator.say('hit');
    }

    // Update favicon
    this.updateFaviconState();

    return player.health <= 0;
  }

  updateFaviconState() {
    const { player } = GameState;
    const healthRatio = player.health / player.maxHealth;
    if (healthRatio > 0.75) { GameState.meta.faviconState = 'healthy'; } else if (healthRatio > 0.4) { GameState.meta.faviconState = 'cracked'; } else if (healthRatio > 0) { GameState.meta.faviconState = 'badlyCracked'; } else { GameState.meta.faviconState = 'broken'; }
  }

  checkPlayerLinks() {
    const { player } = GameState;

    for (let i = GameState.entities.links.length - 1; i >= 0; i--) {
      const link = GameState.entities.links[i];
      if (link.collected) { continue; }

      if (
        CollisionSystem.circleCircle(player.x, player.y, player.radius, link.x, link.y, link.radius)
      ) {
        this.collectLink(link, i);
      }
    }
  }

  collectLink(link, index) {
    link.collected = true;
    GameState.entities.links.splice(index, 1);

    // Spawn collect particles
    this.spawnCollectParticles(link.x, link.y);

    // Update state
    GameState.levelLinksCollected++;
    GameState.player.score += CONFIG.scoring.linkCollect;
    GameState.player.totalScore += CONFIG.scoring.linkCollect;

    // Play sound
    audio.playSound('linkCollect');

    // Vibration
    audio.vibrate([30, 20, 30]);

    // Narrator
    if (window.narrator) {
      window.narrator.say('linkCollect');
    }

    // Check if all links collected
    if (GameState.levelLinksCollected >= GameState.levelLinksRequired) {
      this.revealExit();
    }
  }

  spawnCollectParticles(x, y) {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const speed = 100 + Math.random() * 100;
      GameState.entities.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color: '#00d9a5',
        size: 4 + Math.random() * 4,
        type: 'link',
      });
    }
  }

  revealExit() {
    if (GameState.entities.exit) {
      GameState.entities.exit.revealed = true;
      audio.playSound('exitOpen');
      audio.vibrate([100, 50, 100, 50, 100]);

      if (window.narrator) {
        window.narrator.say('linkCollect'); // Reuse for "exit revealed"
      }
    }
  }

  checkPlayerExit() {
    const { exit } = GameState.entities;
    if (!exit || !exit.revealed) { return; }

    const { player } = GameState;

    if (
      CollisionSystem.circleRect(
        player.x,
        player.y,
        player.radius,
        exit.x - exit.width / 2,
        exit.y - exit.height / 2,
        exit.width,
        exit.height,
      )
    ) {
      // Level complete handled in main update loop
    }
  }

  checkPlayerFloor() {
    if (!GameState.levelData?.floorVanish) { return; }

    const { player } = GameState;

    for (const tile of GameState.entities.floorTiles) {
      if (tile.vanished || tile.vanishing) { continue; }

      if (CollisionSystem.pointRect(player.x, player.y, tile.x, tile.y, tile.width, tile.height)) {
        // Player is on this tile
        tile.occupied = true;
      } else {
        tile.occupied = false;
      }
    }
  }

  checkDashEnemies() {
    const { player } = GameState;
    if (!player.isDashing) { return; }

    // Dash line from previous position to current
    const prevX = player.x - player.vx * CONFIG.player.dashSpeed * (1 / 60); // approximate
    const prevY = player.y - player.vy * CONFIG.player.dashSpeed * (1 / 60);

    for (const enemy of GameState.entities.enemies) {
      if (enemy.dead || enemy.invulnerable) { continue; }

      // Check if dash line intersects enemy
      if (
        CollisionSystem.lineCircle(
          prevX,
          prevY,
          player.x,
          player.y,
          enemy.x,
          enemy.y,
          enemy.radius + 10, // slightly larger hitbox during dash
        )
      ) {
        this.killEnemy(enemy, true); // true = killed by dash
      }
    }
  }

  killEnemy(enemy, byDash = false) {
    if (enemy.dead) { return; }

    enemy.dead = true;
    enemy.deathTime = performance.now() / 1000;

    // Spawn death particles
    this.spawnDeathParticles(enemy);

    // Score
    const score = CONFIG.scoring.enemyKill[enemy.type] || 10;
    GameState.player.score += score;
    GameState.player.totalScore += score;
    GameState.levelEnemiesDefeated++;

    // Play sound
    const deathSound = `${enemy.type}Death` || 'cookieDeath';
    audio.playSound(deathSound);

    // Vibration
    audio.vibrate(byDash ? [80, 40, 80] : [50]);

    // Narrator
    if (window.narrator) {
      window.narrator.say('enemyKill');
    }

    // Check achievements
    if (window.achievementSystem) {
      window.achievementSystem.onEnemyKill(enemy.type);
    }

    // Remove from array after short delay for death animation
    setTimeout(() => {
      const idx = GameState.entities.enemies.indexOf(enemy);
      if (idx !== -1) {
        GameState.entities.enemies.splice(idx, 1);
      }
    }, 500);
  }

  spawnDeathParticles(enemy) {
    const particleCount = 12;
    const color = enemy.deathColor || '#e94560';

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 80 + Math.random() * 120;
      GameState.entities.particles.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
        color,
        size: 3 + Math.random() * 5,
        type: 'death',
      });
    }
  }

  checkEnemyEnemy() {
    // Simple separation to prevent stacking
    const { enemies } = GameState.entities;
    for (let i = 0; i < enemies.length; i++) {
      for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i];
        const b = enemies[j];
        if (a.dead || b.dead) { continue; }

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.radius + b.radius;

        if (distSq < minDist * minDist && distSq > 0) {
          const dist = Math.sqrt(distSq);
          const push = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;

          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  // Utility: Get collision info for debugging
  getCollisionInfo(entity1, entity2) {
    const dx = entity2.x - entity1.x;
    const dy = entity2.y - entity1.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const radiusSum = (entity1.radius || 0) + (entity2.radius || 0);
    return {
      distance: dist,
      radiusSum,
      overlapping: dist < radiusSum,
      penetration: radiusSum - dist,
    };
  }
}

// Export pure functions for testing (both as static methods and standalone)
export const Collision = {
  circleCircle,
  circleRect,
  rectRect,
  pointCircle,
  pointRect,
  lineCircle,
  clamp,
};

// Also export as static methods on the class for backward compatibility
CollisionSystem.circleCircle = circleCircle;
CollisionSystem.circleRect = circleRect;
CollisionSystem.rectRect = rectRect;
CollisionSystem.pointCircle = pointCircle;
CollisionSystem.pointRect = pointRect;
CollisionSystem.lineCircle = lineCircle;
CollisionSystem.clamp = clamp;
