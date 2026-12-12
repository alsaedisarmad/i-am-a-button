/**
 * Game State - Single source of truth for all game state
 * No hidden globals, everything passes through here
 */

import { CONFIG } from '../config.js';

export const GameState = {
  // Game flow
  currentScreen: 'start', // start, howto, settings, playing, paused, levelComplete, gameOver, ending
  previousScreen: null,

  // Level
  currentLevel: 1,
  levelData: null,
  levelStartTime: 0,
  levelTime: 0,
  levelLinksCollected: 0,
  levelLinksRequired: 0,
  levelEnemiesDefeated: 0,
  levelDamageTaken: 0,
  levelNoDamage: true,

  // Player
  player: {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: CONFIG.player.radius,
    maxSpeed: CONFIG.player.maxSpeed,
    health: CONFIG.player.maxHealth,
    maxHealth: CONFIG.player.maxHealth,
    isInvulnerable: false,
    invulnerabilityTimer: 0,
    isDashing: false,
    dashTimer: 0,
    dashCooldown: new (class {
      constructor(duration) {
        this.duration = duration;
        this.remaining = 0;
      }

      start() {
        this.remaining = this.duration;
      }

      update(dt) {
        this.remaining = Math.max(this.remaining - dt, 0);
      }

      isReady() {
        return this.remaining <= 0;
      }

      getProgress() {
        return 1 - this.remaining / this.duration;
      }
    })(CONFIG.player.dashCooldown),
    score: 0,
    totalScore: 0,
  },

  // Entities
  entities: {
    links: [],
    enemies: [],
    particles: [],
    exit: null,
    floorTiles: [], // for level 3 vanishing floor
  },

  // Camera
  camera: {
    x: 0,
    y: 0,
    shakeX: 0,
    shakeY: 0,
    shakeIntensity: 0,
    shakeDecay: CONFIG.camera.shakeDecay,
  },

  // Input
  input: {
    moveX: 0,
    moveY: 0,
    dashPressed: false,
    dashJustPressed: false,
    pauseJustPressed: false,
  },

  // Game settings (synced with storage)
  settings: {
    mute: false,
    reducedMotion: false,
    digitsArabic: true,
  },

  // Fourth-wall state
  meta: {
    tabHidden: false,
    tabHiddenTime: 0,
    tabSwitchCount: 0,
    resizeCount: 0,
    lastResizeTime: 0,
    fakeFreezeTriggered: false,
    fakeFreezeActive: false,
    fakeFreezeTimer: 0,
    narratorCooldown: 0,
    lastNarratorLine: '',
    titlePriority: 0,
    titleMessage: '',
    faviconState: 'healthy', // healthy, cracked, badlyCracked, broken
    playTime: 0, // total play time in seconds
    sessionStartTime: 0,
  },

  // Achievements (tracked this session)
  sessionAchievements: [],

  // Endless mode
  endless: {
    active: false,
    wave: 1,
    waveStartTime: 0,
    enemiesPerWave: {},
  },

  // Debug
  debug: {
    showHitboxes: CONFIG.debug.showHitboxes,
    showFPS: CONFIG.debug.showFPS,
    invincible: CONFIG.debug.invincible,
    skipLevels: CONFIG.debug.skipLevels,
  },
};

// Helper functions to manipulate state immutably where needed
export function resetGameState() {
  GameState.currentScreen = 'playing';
  GameState.currentLevel = 1;
  GameState.levelStartTime = performance.now() / 1000;
  GameState.levelTime = 0;
  GameState.levelLinksCollected = 0;
  GameState.levelLinksRequired = 0;
  GameState.levelEnemiesDefeated = 0;
  GameState.levelDamageTaken = 0;
  GameState.levelNoDamage = true;

  GameState.player.x = 0;
  GameState.player.y = 0;
  GameState.player.vx = 0;
  GameState.player.vy = 0;
  GameState.player.health = GameState.player.maxHealth;
  GameState.player.isInvulnerable = false;
  GameState.player.invulnerabilityTimer = 0;
  GameState.player.isDashing = false;
  GameState.player.dashTimer = 0;
  GameState.player.dashCooldown.remaining = 0;
  GameState.player.score = 0;
  GameState.player.totalScore = 0;

  GameState.entities.links = [];
  GameState.entities.enemies = [];
  GameState.entities.particles = [];
  GameState.entities.exit = null;
  GameState.entities.floorTiles = [];

  GameState.camera.x = 0;
  GameState.camera.y = 0;
  GameState.camera.shakeX = 0;
  GameState.camera.shakeY = 0;
  GameState.camera.shakeIntensity = 0;

  GameState.input.moveX = 0;
  GameState.input.moveY = 0;
  GameState.input.dashPressed = false;
  GameState.input.dashJustPressed = false;
  GameState.input.pauseJustPressed = false;

  GameState.meta.tabHidden = false;
  GameState.meta.tabHiddenTime = 0;
  GameState.meta.tabSwitchCount = 0;
  GameState.meta.resizeCount = 0;
  GameState.meta.lastResizeTime = 0;
  GameState.meta.fakeFreezeTriggered = false;
  GameState.meta.fakeFreezeActive = false;
  GameState.meta.fakeFreezeTimer = 0;
  GameState.meta.narratorCooldown = 0;
  GameState.meta.lastNarratorLine = '';
  GameState.meta.titlePriority = 0;
  GameState.meta.titleMessage = '';
  GameState.meta.faviconState = 'healthy';
  GameState.meta.playTime = 0;
  GameState.meta.sessionStartTime = performance.now() / 1000;

  GameState.sessionAchievements = [];

  GameState.endless.active = false;
  GameState.endless.wave = 1;
  GameState.endless.waveStartTime = 0;
  GameState.endless.enemiesPerWave = {};
}

export function setScreen(screen) {
  GameState.previousScreen = GameState.currentScreen;
  GameState.currentScreen = screen;
}

export function startLevel(levelId) {
  GameState.currentLevel = levelId;
  GameState.levelStartTime = performance.now() / 1000;
  GameState.levelTime = 0;
  GameState.levelLinksCollected = 0;
  GameState.levelEnemiesDefeated = 0;
  GameState.levelDamageTaken = 0;
  GameState.levelNoDamage = true;

  // Reset player position but keep health/score
  GameState.player.x = 0;
  GameState.player.y = 0;
  GameState.player.vx = 0;
  GameState.player.vy = 0;
  GameState.player.isInvulnerable = false;
  GameState.player.invulnerabilityTimer = 0;
  GameState.player.isDashing = false;
  GameState.player.dashTimer = 0;
  GameState.player.dashCooldown.remaining = 0;

  // Clear entities
  GameState.entities.links = [];
  GameState.entities.enemies = [];
  GameState.entities.particles = [];
  GameState.entities.exit = null;
  GameState.entities.floorTiles = [];

  // Reset camera
  GameState.camera.x = 0;
  GameState.camera.y = 0;
  GameState.camera.shakeX = 0;
  GameState.camera.shakeY = 0;
  GameState.camera.shakeIntensity = 0;
}

export function addScore(points) {
  GameState.player.score += points;
  GameState.player.totalScore += points;
}

export function takeDamage(amount) {
  if (GameState.player.isInvulnerable || GameState.debug.invincible) { return false; }

  GameState.player.health = Math.max(0, GameState.player.health - amount);
  GameState.player.isInvulnerable = true;
  GameState.player.invulnerabilityTimer = CONFIG.player.hitInvulnerability;
  GameState.levelDamageTaken += amount;
  GameState.levelNoDamage = false;

  // Update favicon based on health
  updateFaviconState();

  // Camera shake
  GameState.camera.shakeIntensity = CONFIG.camera.maxShake;

  return GameState.player.health <= 0;
}

export function heal(amount) {
  GameState.player.health = Math.min(GameState.player.maxHealth, GameState.player.health + amount);
  updateFaviconState();
}

function updateFaviconState() {
  const healthRatio = GameState.player.health / GameState.player.maxHealth;
  if (healthRatio > 0.75) { GameState.meta.faviconState = 'healthy'; } else if (healthRatio > 0.4) { GameState.meta.faviconState = 'cracked'; } else if (healthRatio > 0) { GameState.meta.faviconState = 'badlyCracked'; } else { GameState.meta.faviconState = 'broken'; }
}

export function useDash() {
  if (GameState.player.dashCooldown.isReady() && !GameState.player.isDashing) {
    GameState.player.isDashing = true;
    GameState.player.dashTimer = CONFIG.player.dashDuration;
    GameState.player.dashCooldown.start();
    GameState.player.isInvulnerable = true;
    GameState.player.invulnerabilityTimer = CONFIG.player.dashInvulnerability;
    return true;
  }
  return false;
}

export function collectLink() {
  GameState.levelLinksCollected++;
  addScore(CONFIG.scoring.linkCollect);
}

export function defeatEnemy(type) {
  GameState.levelEnemiesDefeated++;
  const scoreKey = `enemyKill.${type}`;
  const score = CONFIG.scoring.enemyKill[type] || 0;
  addScore(score);
}

export function completeLevel() {
  const timeTaken = GameState.levelTime;
  const timeBonus = Math.max(0, Math.floor((120 - timeTaken) * CONFIG.scoring.timeBonus));
  const noDamageBonus = GameState.levelNoDamage ? CONFIG.scoring.noDamageBonus : 0;
  const perfectBonus =
    GameState.levelNoDamage &&
    GameState.levelLinksCollected === GameState.levelLinksRequired &&
    GameState.levelEnemiesDefeated > 0
      ? CONFIG.scoring.perfectLevelBonus
      : 0;

  const levelScore =
    GameState.player.score +
    CONFIG.scoring.levelComplete +
    timeBonus +
    noDamageBonus +
    perfectBonus;
  addScore(levelScore);

  return {
    levelScore,
    timeBonus,
    noDamageBonus,
    perfectBonus,
    timeTaken,
    linksCollected: GameState.levelLinksCollected,
    enemiesDefeated: GameState.levelEnemiesDefeated,
    noDamage: GameState.levelNoDamage,
  };
}

export function updateMeta(dt) {
  GameState.meta.playTime += dt;
  GameState.levelTime = performance.now() / 1000 - GameState.levelStartTime;

  // Update dash cooldown
  GameState.player.dashCooldown.update(dt);

  // Update invulnerability
  if (GameState.player.isInvulnerable) {
    GameState.player.invulnerabilityTimer -= dt;
    if (GameState.player.invulnerabilityTimer <= 0) {
      GameState.player.isInvulnerable = false;
      GameState.player.invulnerabilityTimer = 0;
    }
  }

  // Update dash
  if (GameState.player.isDashing) {
    GameState.player.dashTimer -= dt;
    if (GameState.player.dashTimer <= 0) {
      GameState.player.isDashing = false;
      GameState.player.dashTimer = 0;
    }
  }

  // Update camera shake
  if (GameState.camera.shakeIntensity > 0) {
    GameState.camera.shakeX = (Math.random() - 0.5) * GameState.camera.shakeIntensity * 2;
    GameState.camera.shakeY = (Math.random() - 0.5) * GameState.camera.shakeIntensity * 2;
    GameState.camera.shakeIntensity *= GameState.camera.shakeDecay;
    if (GameState.camera.shakeIntensity < 0.5) {
      GameState.camera.shakeIntensity = 0;
      GameState.camera.shakeX = 0;
      GameState.camera.shakeY = 0;
    }
  }

  // Update narrator cooldown
  if (GameState.meta.narratorCooldown > 0) {
    GameState.meta.narratorCooldown -= dt;
  }

  // Update fake freeze
  if (GameState.meta.fakeFreezeActive) {
    GameState.meta.fakeFreezeTimer -= dt;
    if (GameState.meta.fakeFreezeTimer <= 0) {
      GameState.meta.fakeFreezeActive = false;
      GameState.meta.fakeFreezeTimer = 0;
    }
  }
}

export function triggerFakeFreeze() {
  if (!GameState.meta.fakeFreezeTriggered && !GameState.meta.fakeFreezeActive) {
    GameState.meta.fakeFreezeTriggered = true;
    GameState.meta.fakeFreezeActive = true;
    GameState.meta.fakeFreezeTimer = CONFIG.notResponding.freezeDuration;
    return true;
  }
  return false;
}

export function recordTabSwitch() {
  GameState.meta.tabSwitchCount++;
}

export function recordResize() {
  GameState.meta.resizeCount++;
  GameState.meta.lastResizeTime = performance.now() / 1000;
}

export function unlockSessionAchievement(id) {
  if (!GameState.sessionAchievements.includes(id)) {
    GameState.sessionAchievements.push(id);
    return true;
  }
  return false;
}

export function startEndlessMode() {
  GameState.endless.active = true;
  GameState.endless.wave = 1;
  GameState.endless.waveStartTime = performance.now() / 1000;
  GameState.endless.enemiesPerWave = {};
}

export function nextEndlessWave() {
  GameState.endless.wave++;
  GameState.endless.waveStartTime = performance.now() / 1000;
}

export function getEndlessDifficultyMultiplier() {
  return CONFIG.levels.endless.difficultyRamp ** (GameState.endless.wave - 1);
}
