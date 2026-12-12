/**
 * Level Loader - Loads and manages level data
 */

import { GameState, getEndlessDifficultyMultiplier } from '../../core/state.js';
import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { EnemyFactory } from '../enemies/enemyFactory.js';
import { LinksSystem } from '../pickups.js';
import { ExitSystem } from '../pickups.js';

// Level data definitions
export const LEVELS = {
  level1: {
    id: 1,
    name: STRINGS.levels.level1.name,
    description: STRINGS.levels.level1.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 3,
    enemies: [{ type: 'cookie', count: 4 }],
    specialMechanics: [],
    backgroundColor: '#0d1117',
    ambientColor: '#161b22',
  },
  level2: {
    id: 2,
    name: STRINGS.levels.level2.name,
    description: STRINGS.levels.level2.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 4,
    enemies: [
      { type: 'cookie', count: 3 },
      { type: 'captcha', count: 2 },
      { type: 'popup', count: 2 },
    ],
    specialMechanics: [],
    backgroundColor: '#1a0d1a',
    ambientColor: '#2d1b2d',
  },
  level3: {
    id: 3,
    name: STRINGS.levels.level3.name,
    description: STRINGS.levels.level3.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 5,
    enemies: [
      { type: 'cookie', count: 2 },
      { type: 'captcha', count: 2 },
      { type: 'popup', count: 3 },
      { type: 'loadingBar', count: 1 },
    ],
    specialMechanics: ['vanishingFloor'],
    backgroundColor: '#0d1a1a',
    ambientColor: '#1b2d2d',
    vanishingFloor: {
      tileSize: 80,
      vanishDelay: 3,
      respawnDelay: 5,
      warningTime: 1.5,
    },
  },
  level4: {
    id: 4,
    name: STRINGS.levels.level4.name,
    description: STRINGS.levels.level4.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 6,
    enemies: [
      { type: 'cookie', count: 2 },
      { type: 'captcha', count: 2 },
      { type: 'popup', count: 2 },
      { type: 'loadingBar', count: 1 },
      { type: 'notResponding', count: 2 },
    ],
    specialMechanics: ['brokenTable', 'fakeFreeze'],
    backgroundColor: '#1a1a0d',
    ambientColor: '#2d2d1b',
    brokenTable: {
      rows: 4,
      cols: 6,
      cellSize: 100,
      breakChance: 0.15,
      respawnTime: 8,
    },
    fakeFreeze: {
      triggerOnce: true,
      delay: 2,
      message: STRINGS.fakeFreeze.message,
    },
  },
  level5: {
    id: 5,
    name: STRINGS.levels.level5.name,
    description: STRINGS.levels.level5.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 0, // Boss level - no links needed
    enemies: [
      { type: 'admin', count: 1 },
      { type: 'cookie', count: 2 },
      { type: 'popup', count: 2 },
    ],
    specialMechanics: ['bossFight'],
    backgroundColor: '#1a0d1a',
    ambientColor: '#2d1b2d',
    bossIntro: true,
  },
  endless: {
    id: 'endless',
    name: STRINGS.levels.endless.name,
    description: STRINGS.levels.endless.description,
    bounds: { width: CONFIG.canvas.designWidth, height: CONFIG.canvas.designHeight },
    linksRequired: 0, // Wave-based
    enemies: [],
    specialMechanics: ['endlessWaves'],
    backgroundColor: '#0a0a0a',
    ambientColor: '#151515',
  },
};

export class LevelLoader {
  constructor() {
    this.currentLevel = null;
    this.levelData = null;
    this.enemyFactory = new EnemyFactory();
    this.linksSystem = new LinksSystem();
    this.exitSystem = new ExitSystem();
    this.vanishingFloor = null;
    this.brokenTable = null;
    this.fakeFreezeTriggered = false;
  }

  loadLevel(levelId) {
    const levelConfig = LEVELS[levelId];
    if (!levelConfig) {
      console.error(`Level ${levelId} not found`);
      return false;
    }

    this.currentLevel = levelId;
    this.levelData = { ...levelConfig };
    this.fakeFreezeTriggered = false;

    // Reset game state for new level
    // Extract numeric level ID from string (e.g., 'level1' -> 1)
    const numericLevelId =
      typeof levelId === 'string' && levelId.startsWith('level')
        ? parseInt(levelId.replace('level', ''), 10)
        : levelId;
    GameState.currentLevel = numericLevelId;
    GameState.levelData = this.levelData;
    GameState.levelLinksCollected = 0;
    GameState.levelLinksRequired = levelConfig.linksRequired;
    GameState.levelStartTime = GameState.totalPlayTime;
    GameState.levelComplete = false;
    GameState.entities.enemies = [];
    GameState.entities.projectiles = [];
    GameState.entities.particles = [];
    GameState.entities.links = [];
    GameState.entities.exit = null;

    // Initialize special mechanics
    this.initSpecialMechanics();

    // Spawn links (except boss and endless)
    if (levelConfig.linksRequired > 0) {
      this.linksSystem.spawnLinks(levelConfig.linksRequired, levelConfig.bounds);
    }

    // Spawn exit
    this.spawnExit(levelConfig.bounds);

    // Spawn enemies
    this.enemyFactory.spawnForLevel(levelId, levelConfig);

    // Set background colors
    GameState.backgroundColor = levelConfig.backgroundColor;
    GameState.ambientColor = levelConfig.ambientColor;

    // Play level start sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('levelStart');
    }

    // Narrator line
    if (window.Narrator) {
      window.Narrator.say('levelStart', levelId);
    }

    return true;
  }

  initSpecialMechanics() {
    const mechanics = this.levelData.specialMechanics || [];

    // Vanishing floor (Level 3)
    if (mechanics.includes('vanishingFloor')) {
      this.initVanishingFloor();
    }

    // Broken table (Level 4)
    if (mechanics.includes('brokenTable')) {
      this.initBrokenTable();
    }

    // Fake freeze (Level 4)
    if (mechanics.includes('fakeFreeze')) {
      this.fakeFreezeTriggered = false;
      GameState.levelData.fakeFreezeTriggered = false;
    }

    // Boss fight (Level 5)
    if (mechanics.includes('bossFight')) {
      GameState.bossActive = true;
      GameState.levelData.bossActive = true;
      GameState.levelData.bossPhase = 1;
    }

    // Endless waves
    if (mechanics.includes('endlessWaves')) {
      this.initEndlessMode();
    }
  }

  initVanishingFloor() {
    const config = this.levelData.vanishingFloor;
    const { tileSize, vanishDelay, respawnDelay, warningTime } = config;
    const { bounds } = this.levelData;

    const cols = Math.ceil(bounds.width / tileSize);
    const rows = Math.ceil(bounds.height / tileSize);

    this.vanishingFloor = {
      tiles: [],
      tileSize,
      vanishDelay,
      respawnDelay,
      warningTime,
      cols,
      rows,
    };

    // Store in GameState.levelData for test access
    GameState.levelData.vanishingFloor = this.vanishingFloor;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        this.vanishingFloor.tiles.push({
          col,
          row,
          x: col * tileSize + tileSize / 2,
          y: row * tileSize + tileSize / 2,
          state: 'solid', // solid, warning, vanished, respawning
          timer: 0,
          delay: Math.random() * vanishDelay, // Stagger initial vanishing
        });
      }
    }
  }

  updateVanishingFloor(dt) {
    if (!this.vanishingFloor) { return; }

    for (const tile of this.vanishingFloor.tiles) {
      tile.timer -= dt;

      switch (tile.state) {
        case 'solid':
          if (tile.timer <= 0) {
            tile.state = 'warning';
            tile.timer = this.vanishingFloor.warningTime;
          }
          break;

        case 'warning':
          if (tile.timer <= 0) {
            tile.state = 'vanished';
            tile.timer = this.vanishingFloor.respawnDelay;
          }
          break;

        case 'vanished':
          if (tile.timer <= 0) {
            tile.state = 'respawning';
            tile.timer = 0.5; // Respawn animation
          }
          break;

        case 'respawning':
          if (tile.timer <= 0) {
            tile.state = 'solid';
            tile.timer =
              this.vanishingFloor.vanishDelay + Math.random() * this.vanishingFloor.vanishDelay;
          }
          break;
      }
    }

    // Check if player on vanished tile
    this.checkPlayerOnFloor();
  }

  checkPlayerOnFloor() {
    if (!this.vanishingFloor) { return; }

    const { player } = GameState;
    const { tileSize } = this.vanishingFloor;
    const col = Math.floor(player.x / tileSize);
    const row = Math.floor(player.y / tileSize);
    const index = row * this.vanishingFloor.cols + col;

    if (index >= 0 && index < this.vanishingFloor.tiles.length) {
      const tile = this.vanishingFloor.tiles[index];
      if (tile.state === 'vanished' && !player.invulnerable && !player.dashing) {
        // Player falls - damage and knockback
        player.takeDamage(1);
        player.vy = -300;
        player.vx += (Math.random() - 0.5) * 200;

        // Screen shake
        GameState.camera.shake = 10;
        GameState.camera.shakeTimer = 0.3;
      }
    }
  }

  renderVanishingFloor(ctx, camera) {
    if (!this.vanishingFloor) { return; }

    const { tileSize } = this.vanishingFloor;

    for (const tile of this.vanishingFloor.tiles) {
      const x = tile.x - camera.x;
      const y = tile.y - camera.y;

      // Only render visible tiles
      if (
        x < -tileSize ||
        x > CONFIG.canvas.designWidth + tileSize ||
        y < -tileSize ||
        y > CONFIG.canvas.designHeight + tileSize
      ) {
        continue;
      }

      ctx.save();
      ctx.translate(x, y);

      switch (tile.state) {
        case 'solid':
          // Normal floor tile
          ctx.fillStyle = '#1a1a2e';
          ctx.fillRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          ctx.strokeStyle = '#00d9a5';
          ctx.lineWidth = 1;
          ctx.strokeRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          break;

        case 'warning':
          // Blinking warning
          const alpha = 0.5 + Math.sin(Date.now() / 100) * 0.3;
          ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
          ctx.fillRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);

          // Warning icon
          ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
          ctx.font = 'bold 20px Tajawal, Tahoma';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚠', 0, 0);
          break;

        case 'vanished':
          // Empty space with grid lines
          ctx.strokeStyle = 'rgba(0, 217, 165, 0.1)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          break;

        case 'respawning':
          // Reappearing
          const progress = 1 - tile.timer / 0.5;
          ctx.fillStyle = `rgba(0, 217, 165, ${0.3 * progress})`;
          ctx.fillRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          ctx.strokeStyle = `rgba(0, 217, 165, ${0.5 * progress})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(-tileSize / 2, -tileSize / 2, tileSize, tileSize);
          break;
      }

      ctx.restore();
    }
  }

  initBrokenTable() {
    const config = this.levelData.brokenTable;
    const { rows, cols, cellSize, breakChance, respawnTime } = config;

    this.brokenTable = {
      cells: [],
      rows,
      cols,
      cellSize,
      breakChance,
      respawnTime,
    };

    // Store in GameState.levelData for test access
    GameState.levelData.brokenTable = this.brokenTable;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        this.brokenTable.cells.push({
          col,
          row,
          x: col * cellSize + cellSize / 2 + (CONFIG.canvas.designWidth - cols * cellSize) / 2,
          y: row * cellSize + cellSize / 2 + (CONFIG.canvas.designHeight - rows * cellSize) / 2,
          state: 'intact', // intact, cracked, broken, respawning
          timer: 0,
          crackLevel: 0,
        });
      }
    }
  }

  updateBrokenTable(dt) {
    if (!this.brokenTable) { return; }

    for (const cell of this.brokenTable.cells) {
      cell.timer -= dt;

      switch (cell.state) {
        case 'intact':
          // Random chance to start cracking
          if (Math.random() < this.brokenTable.breakChance * dt) {
            cell.state = 'cracked';
            cell.crackLevel = 1;
            cell.timer = 2; // Time before breaking
          }
          break;

        case 'cracked':
          if (cell.timer <= 0) {
            cell.state = 'broken';
            cell.timer = this.brokenTable.respawnTime;
            // Particles
            for (let i = 0; i < 5; i++) {
              const angle = Math.random() * Math.PI * 2;
              const speed = 50 + Math.random() * 100;
              GameState.entities.particles.push({
                x: cell.x,
                y: cell.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5,
                color: '#888',
                size: 2 + Math.random() * 3,
              });
            }
          }
          break;

        case 'broken':
          if (cell.timer <= 0) {
            cell.state = 'respawning';
            cell.timer = 1;
          }
          break;

        case 'respawning':
          if (cell.timer <= 0) {
            cell.state = 'intact';
            cell.crackLevel = 0;
          }
          break;
      }
    }

    // Check player on broken cell
    this.checkPlayerOnTable();
  }

  checkPlayerOnTable() {
    if (!this.brokenTable) { return; }

    const { player } = GameState;
    const { cellSize } = this.brokenTable;
    const offsetX = (CONFIG.canvas.designWidth - this.brokenTable.cols * cellSize) / 2;
    const offsetY = (CONFIG.canvas.designHeight - this.brokenTable.rows * cellSize) / 2;

    const col = Math.floor((player.x - offsetX) / cellSize);
    const row = Math.floor((player.y - offsetY) / cellSize);
    const index = row * this.brokenTable.cols + col;

    if (index >= 0 && index < this.brokenTable.cells.length) {
      const cell = this.brokenTable.cells[index];
      if (cell.state === 'broken' && !player.invulnerable && !player.dashing) {
        player.takeDamage(1);
        player.vy = -300;
        GameState.camera.shake = 8;
        GameState.camera.shakeTimer = 0.2;
      }
    }
  }

  renderBrokenTable(ctx, camera) {
    if (!this.brokenTable) { return; }

    const { cellSize } = this.brokenTable;

    for (const cell of this.brokenTable.cells) {
      const x = cell.x - camera.x;
      const y = cell.y - camera.y;

      if (
        x < -cellSize ||
        x > CONFIG.canvas.designWidth + cellSize ||
        y < -cellSize ||
        y > CONFIG.canvas.designHeight + cellSize
      ) {
        continue;
      }

      ctx.save();
      ctx.translate(x, y);

      switch (cell.state) {
        case 'intact':
          ctx.fillStyle = '#2d2d2d';
          ctx.fillRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 1;
          ctx.strokeRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);
          break;

        case 'cracked':
          ctx.fillStyle = '#3d3d3d';
          ctx.fillRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);
          ctx.strokeStyle = '#666';
          ctx.lineWidth = 1;
          ctx.strokeRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);

          // Cracks
          ctx.strokeStyle = '#888';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          for (let i = 0; i < cell.crackLevel; i++) {
            const angle = (i / cell.crackLevel) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * cellSize * 0.4, Math.sin(angle) * cellSize * 0.4);
            ctx.stroke();
          }
          break;

        case 'broken':
          // Debris
          ctx.fillStyle = '#444';
          for (let i = 0; i < 8; i++) {
            const dx = (Math.random() - 0.5) * cellSize * 0.8;
            const dy = (Math.random() - 0.5) * cellSize * 0.8;
            const size = 3 + Math.random() * 5;
            ctx.fillRect(dx - size / 2, dy - size / 2, size, size);
          }
          break;

        case 'respawning':
          const progress = 1 - cell.timer;
          ctx.fillStyle = `rgba(45, 45, 45, ${progress})`;
          ctx.fillRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);
          ctx.strokeStyle = `rgba(68, 68, 68, ${progress})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(-cellSize / 2, -cellSize / 2, cellSize, cellSize);
          break;
      }

      ctx.restore();
    }
  }

  initEndlessMode() {
    GameState.endless.active = true;
    GameState.endless.wave = 1;
    GameState.endless.enemiesPerWave = {};
    GameState.endless.nextWaveTimer = 0;
    GameState.endless.waveInProgress = false;
  }

  spawnExit(bounds) {
    // Place exit at a corner far from player start
    const margin = 100;
    const corners = [
      { x: margin, y: margin },
      { x: bounds.width - margin, y: margin },
      { x: margin, y: bounds.height - margin },
      { x: bounds.width - margin, y: bounds.height - margin },
    ];

    // Pick corner farthest from player
    let bestCorner = corners[0];
    let bestDist = 0;
    for (const corner of corners) {
      const dx = corner.x - GameState.player.x;
      const dy = corner.y - GameState.player.y;
      const dist = dx * dx + dy * dy;
      if (dist > bestDist) {
        bestDist = dist;
        bestCorner = corner;
      }
    }

    GameState.entities.exit = {
      x: bestCorner.x,
      y: bestCorner.y,
      width: 60,
      height: 80,
      revealed: false,
      type: 'exit',
    };
  }

  checkExitReveal() {
    if (GameState.levelLinksRequired === 0) { return; } // Boss or endless

    if (GameState.levelLinksCollected >= GameState.levelLinksRequired) {
      if (GameState.entities.exit && !GameState.entities.exit.revealed) {
        GameState.entities.exit.revealed = true;
        GameState.camera.shake = 10;
        GameState.camera.shakeTimer = 0.5;

        if (window.AudioSystem) {
          window.AudioSystem.playSound('exitReveal');
        }

        if (window.Narrator) {
          window.Narrator.say('exitRevealed');
        }
      }
    }
  }

  checkLevelComplete() {
    const { exit } = GameState.entities;
    if (!exit || !exit.revealed) { return false; }

    const { player } = GameState;
    const dx = player.x - exit.x;
    const dy = player.y - exit.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < exit.width / 2 + player.radius) {
      return true;
    }
    return false;
  }

  completeLevel() {
    GameState.levelComplete = true;
    const levelTime = GameState.totalPlayTime - GameState.levelStartTime;

    // Calculate bonus
    const timeBonus = Math.max(0, Math.floor((60 - levelTime) * 10));
    const healthBonus = GameState.player.health * 100;
    const noDamageBonus = GameState.levelNoDamage ? 500 : 0;

    GameState.addScore(CONFIG.scoring.levelComplete + timeBonus + healthBonus + noDamageBonus);

    // Track level completion
    GameState.completedLevels.add(this.currentLevel);
    GameState.stats.levelsCompleted++;

    // Check achievements
    if (window.Achievements) {
      window.Achievements.checkLevelComplete(this.currentLevel, levelTime, GameState.levelNoDamage);
    }

    // Play sound
    if (window.AudioSystem) {
      window.AudioSystem.playSound('levelComplete');
    }

    // Narrator
    if (window.Narrator) {
      window.Narrator.say('levelComplete', this.currentLevel);
    }

    return {
      levelTime,
      timeBonus,
      healthBonus,
      noDamageBonus,
      totalBonus: timeBonus + healthBonus + noDamageBonus,
    };
  }

  // Endless mode wave management
  updateEndlessMode(dt) {
    if (!GameState.endless.active) { return; }

    if (!GameState.endless.waveInProgress) {
      GameState.endless.nextWaveTimer -= dt;
      if (GameState.endless.nextWaveTimer <= 0) {
        this.startNextWave();
      }
    } else {
      // Check if wave cleared
      const aliveEnemies = GameState.entities.enemies.filter((e) => !e.dead).length;
      if (aliveEnemies === 0) {
        this.completeWave();
      }
    }
  }

  startNextWave() {
    GameState.endless.wave++;
    GameState.endless.waveInProgress = true;

    // Increase difficulty
    const difficultyMult = getEndlessDifficultyMultiplier();

    // Determine enemies for this wave
    const waveConfig = this.getWaveConfig(GameState.endless.wave);

    // Spawn enemies
    for (const [type, count] of Object.entries(waveConfig)) {
      for (let i = 0; i < count; i++) {
        this.enemyFactory.spawnEnemyRandom(type, difficultyMult);
      }
    }

    // Spawn links occasionally
    if (GameState.endless.wave % 3 === 0) {
      this.linksSystem.spawnLinks(2, this.levelData.bounds);
    }

    // Narrator
    if (window.Narrator) {
      window.Narrator.say('endlessWave', GameState.endless.wave);
    }

    if (window.AudioSystem) {
      window.AudioSystem.playSound('waveStart');
    }
  }

  getWaveConfig(wave) {
    const baseConfig = {
      cookie: Math.min(2 + Math.floor(wave / 2), 8),
      captcha: Math.min(1 + Math.floor(wave / 3), 5),
      popup: Math.min(1 + Math.floor(wave / 4), 4),
      loadingBar: Math.min(Math.floor(wave / 5), 3),
      notResponding: Math.min(Math.floor(wave / 6), 2),
    };

    // Add admin every 10 waves
    if (wave % 10 === 0) {
      baseConfig.admin = 1;
    }

    return baseConfig;
  }

  completeWave() {
    GameState.endless.waveInProgress = false;
    GameState.endless.nextWaveTimer = 5; // 5 second break

    // Wave bonus
    const waveBonus = GameState.endless.wave * 100;
    GameState.addScore(waveBonus);

    // Heal player slightly
    GameState.player.heal(1);

    if (window.Achievements) {
      window.Achievements.checkEndlessWave(GameState.endless.wave);
    }
  }

  // Public methods for testing
  nextWave() {
    this.startNextWave();
  }

  getDifficultyMultiplier() {
    return getEndlessDifficultyMultiplier();
  }

  getEnemyCountForWave() {
    const waveConfig = this.getWaveConfig(GameState.endless.wave);
    let total = 0;
    for (const count of Object.values(waveConfig)) {
      total += count;
    }
    return total;
  }

  update(dt) {
    // Update links
    this.linksSystem.update(dt);

    // Update exit
    this.exitSystem.update(dt);

    // Check exit reveal
    this.checkExitReveal();

    // Update special mechanics
    if (this.vanishingFloor) {
      this.updateVanishingFloor(dt);
    }
    if (this.brokenTable) {
      this.updateBrokenTable(dt);
    }
    if (GameState.endless.active) {
      this.updateEndlessMode(dt);
    }

    // Check fake freeze trigger (Level 4)
    if (this.levelData.specialMechanics?.includes('fakeFreeze') && !this.fakeFreezeTriggered) {
      const config = this.levelData.fakeFreeze;
      if (config.triggerOnce && GameState.totalPlayTime - GameState.levelStartTime > 30) {
        this.triggerFakeFreeze();
      }
    }
  }

  triggerFakeFreeze() {
    this.fakeFreezeTriggered = true;
    GameState.fakeFreezeActive = true;
    GameState.fakeFreezeTimer = this.levelData.fakeFreeze.delay;

    if (window.Narrator) {
      window.Narrator.say('fakeFreeze');
    }
  }

  render(ctx, camera) {
    // Render vanishing floor (behind everything)
    if (this.vanishingFloor) {
      this.renderVanishingFloor(ctx, camera);
    }

    // Render broken table
    if (this.brokenTable) {
      this.renderBrokenTable(ctx, camera);
    }

    // Render links
    this.linksSystem.render(ctx, camera);

    // Render exit
    this.exitSystem.render(ctx, camera);
  }

  // Get level info for UI
  getLevelInfo() {
    return {
      id: this.currentLevel,
      name: this.levelData.name,
      description: this.levelData.description,
      linksCollected: GameState.levelLinksCollected,
      linksRequired: GameState.levelLinksRequired,
      enemiesRemaining: GameState.entities.enemies.filter((e) => !e.dead).length,
      isBoss: this.levelData.specialMechanics?.includes('bossFight') || false,
      isEndless: GameState.endless.active,
      wave: GameState.endless.wave,
    };
  }
}
