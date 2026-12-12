/**
 * Main Entry Point - Boot, Screen Router, Game Initialization
 * أنا زرّ - A meta browser game
 */

import { GameLoop } from './core/loop.js';
import { InputManager } from './core/input.js';
import { audio } from './core/audio.js';
import { storage } from './core/storage.js';
import {
  GameState,
  resetGameState,
  setScreen,
  updateMeta,
  startLevel,
  completeLevel,
} from './core/state.js';
import { CONFIG } from './config.js';
import { STRINGS, fmt, randomChoice } from './strings.ar.js';
import { Player } from './game/player.js';
import { CollisionSystem } from './game/collision.js';
import { LinksSystem } from './game/pickups.js';
import { EnemyFactory } from './game/enemies/enemyFactory.js';
import { LevelLoader } from './game/levels/levelLoader.js';
import { Achievements } from './game/achievements.js';
import { TitleController } from './meta/title.js';
import { FaviconHealthInstance } from './meta/favicon.js';
import { VisibilityHandlerInstance } from './meta/visibility.js';
import { FakeFreezeInstance } from './meta/fakefreeze.js';
import { NarratorInstance } from './meta/narrator.js';
import { ScreenManager } from './ui/screens.js';
import { HUD } from './ui/hud.js';
import { ToastManager } from './ui/toast.js';
import { Renderer } from './game/renderer.js';

// Global references for debugging
window.GameState = GameState;
window.CONFIG = CONFIG;
window.STRINGS = STRINGS;
window.AudioSystem = audio;

// DOM Elements
const canvas = document.getElementById('game-canvas');
const uiOverlay = document.getElementById('ui-overlay');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

// Core Systems
let gameLoop = null;
let inputManager = null;
let renderer = null;
let player = null;
let collisionSystem = null;
let linksSystem = null;
let enemyFactory = null;
let levelLoader = null;
let achievementSystem = null;
let titleController = null;
let faviconController = null;
let visibilityController = null;
let fakeFreezeController = null;
let narrator = null;
let screenManager = null;
let hud = null;
let toastManager = null;

// Animation frame for non-game-loop rendering (menus)
let menuRenderFrame = null;
let lastMenuTime = 0;

// Initialize everything
async function init() {
  // Set up canvas
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Initialize audio (requires user interaction)
  await audio.init();

  // Load settings from storage
  GameState.settings.mute = storage.getMute();
  GameState.settings.reducedMotion = storage.getReducedMotion();
  GameState.settings.digitsArabic = storage.getDigitsArabic();
  GameState.settings.vibration = storage.getVibration();

  if (GameState.settings.mute) {
    audio.toggleMute();
  }

  // Initialize core systems
  inputManager = new InputManager(canvas);
  renderer = new Renderer(canvas, ctx);
  player = new Player();
  collisionSystem = new CollisionSystem();
  linksSystem = new LinksSystem();
  enemyFactory = new EnemyFactory();
  levelLoader = new LevelLoader();
  achievementSystem = Achievements;

  // Initialize fourth-wall systems (singletons)
  titleController = TitleController;
  faviconController = FaviconHealthInstance;
  visibilityController = VisibilityHandlerInstance;
  fakeFreezeController = FakeFreezeInstance;
  narrator = NarratorInstance;

  // Initialize UI systems
  screenManager = new ScreenManager(canvas);
  hud = new HUD(canvas);
  toastManager = new ToastManager();

  // Make toast manager globally accessible for achievements
  window.ToastManager = toastManager;

  // Set up input callbacks
  inputManager.setDashCallback(() => {
    if (GameState.screen === 'playing' && !GameState.meta.fakeFreezeActive) {
      const dashed = player.tryDash();
      if (dashed) {
        audio.playSound('dash');
        narrator.say('dash');
      }
    }
  });

  inputManager.setPauseCallback(() => {
    if (GameState.screen === 'playing') {
      togglePause();
    } else if (GameState.screen === 'paused') {
      togglePause();
    }
  });

  // Start with start screen
  setScreen('start');
  screenManager.showScreen('start');

  // Start game loop
  gameLoop = new GameLoop(gameUpdate, gameRender);
  gameLoop.start();

  // Start menu render loop
  lastMenuTime = performance.now();
  menuRenderFrame = requestAnimationFrame(menuRenderLoop);

  // Record first play
  storage.recordFirstPlay();

  console.log('أنا زرّ - Game initialized');
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width }px`;
  canvas.style.height = `${height }px`;

  ctx.scale(dpr, dpr);

  // Update renderer with new size
  if (renderer) {
    renderer.resize(width, height);
  }

  // Update screen manager canvas size
  if (screenManager) {
    screenManager.canvas.width = width * dpr;
    screenManager.canvas.height = height * dpr;
    screenManager.canvas.style.width = `${width }px`;
    screenManager.canvas.style.height = `${height }px`;
  }

  // Notify fourth-wall systems
  if (GameState.screen === 'playing') {
    recordResize();
    narrator.say('resize');
  }
}

function gameUpdate(dt) {
  // Update meta systems
  updateMeta(dt);

  // Update input
  inputManager.clearJustPressed();

  // Update screen manager
  screenManager.update(dt);

  // Update current screen
  switch (GameState.screen) {
    case 'playing':
      updatePlaying(dt);
      break;
    case 'paused':
      // Pause menu handles its own input
      break;
    case 'gameover':
    case 'ending':
      // These screens handle input via UI
      break;
  }

  // Update fourth-wall systems
  titleController.update(dt);
  faviconController.update(dt);
  visibilityController.update(dt);
  fakeFreezeController.update(dt);
  narrator.update(dt);
}

function updatePlaying(dt) {
  // Skip update during fake freeze
  if (GameState.meta.fakeFreezeActive) {
    return;
  }

  // Update player
  player.update(dt);

  // Update links
  linksSystem.update(dt);

  // Update enemies
  for (const enemy of GameState.entities.enemies) {
    enemy.update(dt);
  }

  // Update particles
  updateParticles(dt);

  // Update exit
  if (GameState.entities.exit) {
    GameState.entities.exit.update(dt);
  }

  // Update floor tiles (level 3)
  updateFloorTiles(dt);

  // Check collisions
  collisionSystem.checkAll();

  // Check win condition
  if (GameState.linksCollected >= GameState.levelLinksRequired && GameState.entities.exit) {
    const dx = GameState.player.x - GameState.entities.exit.x;
    const dy = GameState.player.y - GameState.entities.exit.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < GameState.player.radius + 30) {
      onLevelComplete();
    }
  }

  // Check game over
  if (GameState.player.health <= 0) {
    onGameOver();
  }

  // Update camera to follow player
  updateCamera(dt);

  // Update HUD
  hud.update(dt);
}

function gameRender(alpha, isPaused) {
  // Clear canvas
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);
  ctx.fillStyle = CONFIG.canvas.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  if (GameState.screen === 'playing' || GameState.screen === 'paused') {
    // Render game world
    renderer.renderWorld(alpha);

    // Render HUD (always on top)
    hud.render(ctx);
  }

  // Render screen manager (menus, overlays)
  screenManager.render(ctx);
}

function updateParticles(dt) {
  for (let i = GameState.entities.particles.length - 1; i >= 0; i--) {
    const p = GameState.entities.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      GameState.entities.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += CONFIG.particles.gravity * dt;
    p.alpha = p.life / p.maxLife;
  }
}

function updateFloorTiles(dt) {
  if (!GameState.levelData?.floorVanish) { return; }

  for (const tile of GameState.entities.floorTiles) {
    if (tile.vanishing) {
      tile.vanishTimer -= dt;
      tile.alpha = Math.max(0, tile.vanishTimer / tile.vanishDuration);
      if (tile.vanishTimer <= 0) {
        tile.vanished = true;
        tile.alpha = 0;
      }
    } else if (tile.reappearing) {
      tile.reappearTimer -= dt;
      tile.alpha = 1 - Math.max(0, tile.reappearTimer / tile.reappearDuration);
      if (tile.reappearTimer <= 0) {
        tile.reappearing = false;
        tile.vanished = false;
        tile.alpha = 1;
      }
    }
  }
}

function updateCamera(dt) {
  const canvasWidth = canvas.width / (window.devicePixelRatio || 1);
  const canvasHeight = canvas.height / (window.devicePixelRatio || 1);

  // Target position (center on player)
  const targetX = GameState.player.x - canvasWidth / 2;
  const targetY = GameState.player.y - canvasHeight / 2;

  // Lerp camera
  const { lerp } = CONFIG.camera;
  GameState.camera.x += (targetX - GameState.camera.x) * lerp;
  GameState.camera.y += (targetY - GameState.camera.y) * lerp;

  // Apply shake
  GameState.camera.x += GameState.camera.shakeX;
  GameState.camera.y += GameState.camera.shakeY;

  // Clamp to level bounds (if defined)
  if (GameState.levelData?.bounds) {
    const { width, height } = GameState.levelData.bounds;
    GameState.camera.x = Math.max(0, Math.min(width - canvasWidth, GameState.camera.x));
    GameState.camera.y = Math.max(0, Math.min(height - canvasHeight, GameState.camera.y));
  }
}

function startGame() {
  storage.recordPlay();
  resetGameState();
  startLevel(1);
  loadLevel(1);
  setScreen('playing');
  screenManager.showScreen('playing');
  hud.show();

  // Play level music
  audio.playMusic('level');

  // Narrator level start
  narrator.say('levelStart', { levelName: GameState.levelData.name });
}

function loadLevel(levelId) {
  GameState.levelData = levelLoader.load(levelId);
  GameState.levelLinksRequired = GameState.levelData.linksRequired;

  // Spawn player at center
  GameState.player.x = 0;
  GameState.player.y = 0;

  // Spawn links
  linksSystem.spawnLinks(GameState.levelLinksRequired, GameState.levelData.bounds);

  // Spawn enemies
  enemyFactory.spawnForLevel(levelId, GameState.levelData);

  // Create exit (hidden until links collected)
  GameState.entities.exit = levelLoader.createExit(GameState.levelData);

  // Create floor tiles for level 3
  if (GameState.levelData.floorVanish) {
    levelLoader.createFloorTiles(GameState.levelData);
  }

  // Reset camera
  GameState.camera.x = GameState.player.x - canvas.width / (window.devicePixelRatio || 1) / 2;
  GameState.camera.y = GameState.player.y - canvas.height / (window.devicePixelRatio || 1) / 2;
}

function onLevelComplete() {
  const result = completeLevel();

  // Save level best
  storage.setLevelBest(GameState.currentLevel, {
    time: result.timeTaken,
    score: result.levelScore,
    noDamage: result.noDamage,
  });

  // Add totals
  storage.addLinksCollected(GameState.linksCollected);
  storage.addEnemiesDefeated(GameState.levelEnemiesDefeated);
  storage.addPlayTime(GameState.levelTime);

  // Check achievements
  achievementSystem.checkLevelComplete(GameState.currentLevel, result);

  // Play sound
  audio.playSound('levelComplete');
  audio.vibrate([100, 50, 100]);

  // Narrator
  narrator.say('ending');

  // Check if final level
  if (GameState.currentLevel >= 5) {
    // Show ending
    setScreen('ending');
    screenManager.triggerEnding();
    audio.playMusic('ending');
  } else {
    // Show level complete screen
    setScreen('levelComplete');
    screenManager.showScreen('levelComplete');
    audio.playMusic('menu');
  }

  hud.hide();
}

function onGameOver() {
  // Save score
  storage.setBestScore(GameState.player.totalScore);
  storage.addPlayTime(GameState.levelTime);

  // Play sound
  audio.playSound('gameOver');
  audio.vibrate([200, 100, 200, 100, 200]);

  // Show game over screen
  setScreen('gameover');
  screenManager.handleGameOver();
  audio.playMusic('menu');

  hud.hide();
}

function nextLevel() {
  const nextLevelId = GameState.currentLevel + 1;
  if (nextLevelId <= 5) {
    startLevel(nextLevelId);
    loadLevel(nextLevelId);
    setScreen('playing');
    screenManager.showScreen('playing');
    hud.show();
    audio.playMusic('level');
    narrator.say('levelStart', { levelName: GameState.levelData.name });
  }
}

function restartGame() {
  if (GameState.endless.active) {
    startEndlessMode();
  } else {
    startGame();
  }
}

function goToMainMenu() {
  GameState.endless.active = false;
  setScreen('start');
  screenManager.showScreen('start');
  hud.hide();
  audio.playMusic('menu');
}

function startEndlessMode() {
  GameState.endless.active = true;
  GameState.endless.wave = 1;
  resetGameState();
  startLevel('endless');
  loadLevel('endless');
  setScreen('playing');
  screenManager.showScreen('playing');
  hud.show();
  audio.playMusic('boss');
  narrator.say('levelStart', { levelName: GameState.levelData.name });
}

function togglePause() {
  if (GameState.screen === 'playing') {
    gameLoop.pause();
    setScreen('paused');
    screenManager.showScreen('paused');
    audio.playSound('buttonClick');
  } else if (GameState.screen === 'paused') {
    gameLoop.resume();
    setScreen('playing');
    screenManager.showScreen('playing');
    audio.playSound('buttonClick');
  }
}

function recordResize() {
  GameState.meta.resizeCount++;
  GameState.meta.lastResizeTime = performance.now() / 1000;
}

function recordTabSwitch() {
  GameState.meta.tabSwitchCount++;
  GameState.meta.lastTabSwitchTime = performance.now() / 1000;
}

// Handle tab visibility for fourth-wall
window.addEventListener('game:tabHidden', () => {
  GameState.meta.tabHidden = true;
  GameState.meta.tabHiddenTime = performance.now() / 1000;
  if (GameState.screen === 'playing') {
    gameLoop.pause();
    setScreen('paused');
    screenManager.showScreen('paused');
  }
});

window.addEventListener('game:tabShown', () => {
  GameState.meta.tabHidden = false;
  recordTabSwitch();
  // Don't auto-resume, show message instead
  if (GameState.screen === 'paused') {
    screenManager.showScreen('paused');
    // The screen manager will show the return message
  }
});

window.addEventListener('game:blur', () => {
  if (GameState.screen === 'playing') {
    gameLoop.pause();
    setScreen('paused');
    screenManager.showScreen('paused');
  }
});

window.addEventListener('game:focus', () => {
  // Handled by tabShown
});

// Keyboard shortcuts for menus
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (GameState.screen === 'playing') {
      togglePause();
    } else if (GameState.screen === 'paused') {
      togglePause();
    } else if (
      GameState.screen === 'howto' ||
      GameState.screen === 'settings' ||
      GameState.screen === 'credits'
    ) {
      setScreen(GameState.previousScreen === 'playing' ? 'paused' : 'start');
      screenManager.showScreen(GameState.previousScreen === 'playing' ? 'paused' : 'start');
    }
  }
});

// Menu render loop (for non-gameplay screens)
function menuRenderLoop() {
  const now = performance.now();
  const dt = (now - lastMenuTime) / 1000;
  lastMenuTime = now;

  // Clear canvas
  const width = canvas.width / (window.devicePixelRatio || 1);
  const height = canvas.height / (window.devicePixelRatio || 1);
  ctx.fillStyle = CONFIG.canvas.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  // Render screen manager
  screenManager.render(ctx);

  // Continue loop if not in gameplay
  if (GameState.screen !== 'playing') {
    menuRenderFrame = requestAnimationFrame(menuRenderLoop);
  }
}

// Start initialization
init().catch(console.error);

// Export for debugging
window.game = {
  state: GameState,
  audio,
  storage,
  CONFIG,
  STRINGS,
};
