/**
 * UI Screens - Start, How-to, Pause, Game Over, Ending
 */

import { GameState, resetGameState } from '../core/state.js';
import { CONFIG } from '../config.js';
import { STRINGS, fmt } from '../strings.ar.js';
import { TitleControllerInstance } from '../meta/title.js';
import { FaviconHealthInstance } from '../meta/favicon.js';
import { VisibilityHandlerInstance } from '../meta/visibility.js';
import { NarratorInstance } from '../meta/narrator.js';
import { FakeFreezeInstance } from '../meta/fakefreeze.js';
import { LevelLoader, LEVELS } from '../game/levels/levelLoader.js';
import { Achievements } from '../game/achievements.js';

export class ScreenManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.currentScreen = 'start';
    this.transitionAlpha = 0;
    this.transitioning = false;
    this.transitionTarget = null;
    this.transitionSpeed = 2;
    this.buttons = [];
    this.selectedButton = 0;
    this.keyboardNavigation = true;

    // Settings
    this.settingsOpen = false;
    this.settingsButtons = [];

    // How-to pages
    this.howToPage = 0;
    this.howToPages = [
      {
        title: STRINGS.howToPlay.desktop.title,
        lines: [
          STRINGS.howToPlay.desktop.move,
          STRINGS.howToPlay.desktop.dash,
          STRINGS.howToPlay.desktop.pause,
          STRINGS.howToPlay.desktop.interact,
        ],
      },
      {
        title: STRINGS.howToPlay.mobile.title,
        lines: [
          STRINGS.howToPlay.mobile.move,
          STRINGS.howToPlay.mobile.dash,
          STRINGS.howToPlay.mobile.pause,
        ],
      },
      { title: STRINGS.howToPlay.objective.title, lines: [STRINGS.howToPlay.objective.text] },
      {
        title: STRINGS.howToPlay.enemies.title,
        lines: [
          STRINGS.howToPlay.enemies.cookie,
          STRINGS.howToPlay.enemies.captcha,
          STRINGS.howToPlay.enemies.popup,
          STRINGS.howToPlay.enemies.loadingBar,
          STRINGS.howToPlay.enemies.notResponding,
          STRINGS.howToPlay.enemies.admin,
        ],
      },
      {
        title: STRINGS.howToPlay.tips.title,
        lines: [
          STRINGS.howToPlay.tips.dash,
          STRINGS.howToPlay.tips.invulnerability,
          STRINGS.howToPlay.tips.telegraph,
          STRINGS.howToPlay.tips.reducedMotion,
        ],
      },
    ];

    // Ending sequence
    this.endingPhase = 0;
    this.endingTimer = 0;
    this.endingSubPhase = 0;
    this.fakeBrowserBar = null;
    this.giantCursor = null;
    this.blackScreenAlpha = 0;

    this.init();
  }

  init() {
    this.setupStartScreen();
    this.setupPauseScreen();
    this.setupGameOverScreen();
    this.setupEndingScreen();
    this.setupSettingsScreen();
  }

  setupStartScreen() {
    this.buttons = [
      { id: 'start', text: STRINGS.ui.start, action: () => this.startGame() },
      { id: 'howto', text: STRINGS.ui.howTo, action: () => this.showScreen('howto') },
      { id: 'settings', text: STRINGS.ui.settings, action: () => this.showSettings() },
      { id: 'credits', text: STRINGS.ui.credits, action: () => this.showCredits() },
    ];
    this.selectedButton = 0;
  }

  setupPauseScreen() {
    this.pauseButtons = [
      { id: 'resume', text: STRINGS.ui.resume, action: () => this.resumeGame() },
      { id: 'restart', text: STRINGS.ui.restart, action: () => this.restartLevel() },
      { id: 'settings', text: STRINGS.ui.settings, action: () => this.showSettings() },
      { id: 'quit', text: STRINGS.ui.quit, action: () => this.quitToMenu() },
    ];
  }

  setupGameOverScreen() {
    this.gameOverButtons = [
      { id: 'retry', text: STRINGS.ui.retry, action: () => this.retryLevel() },
      { id: 'menu', text: STRINGS.ui.mainMenu, action: () => this.quitToMenu() },
    ];
  }

  setupEndingScreen() {
    this.endingButtons = [
      { id: 'playAgain', text: STRINGS.ui.playAgain, action: () => this.startGame() },
      { id: 'endless', text: STRINGS.ui.endlessMode, action: () => this.startEndless() },
      { id: 'menu', text: STRINGS.ui.mainMenu, action: () => this.quitToMenu() },
    ];
  }

  setupSettingsScreen() {
    this.settingsButtons = [
      {
        id: 'mute',
        text: STRINGS.ui.mute,
        type: 'toggle',
        getValue: () => GameState.settings.mute,
        setValue: (v) => {
          GameState.settings.mute = v;
          GameState.saveSettings();
          if (window.AudioSystem) { window.AudioSystem.setMute(v); }
        },
      },
      {
        id: 'reducedMotion',
        text: STRINGS.ui.reducedMotion,
        type: 'toggle',
        getValue: () => GameState.settings.reducedMotion,
        setValue: (v) => {
          GameState.settings.reducedMotion = v;
          GameState.saveSettings();
        },
      },
      {
        id: 'arabicDigits',
        text: STRINGS.ui.arabicDigits,
        type: 'toggle',
        getValue: () => GameState.settings.arabicDigits,
        setValue: (v) => {
          GameState.settings.arabicDigits = v;
          GameState.saveSettings();
        },
      },
      {
        id: 'vibration',
        text: STRINGS.ui.vibration,
        type: 'toggle',
        getValue: () => GameState.settings.vibration,
        setValue: (v) => {
          GameState.settings.vibration = v;
          GameState.saveSettings();
        },
      },
      {
        id: 'back',
        text: STRINGS.ui.back,
        type: 'button',
        action: () => this.hideSettings(),
      },
    ];
  }

  showScreen(screen) {
    this.transitionTo(screen);
  }

  transitionTo(screen) {
    this.transitioning = true;
    this.transitionTarget = screen;
    this.transitionAlpha = 0;
  }

  updateTransition(dt) {
    if (!this.transitioning) { return; }

    this.transitionAlpha += dt * this.transitionSpeed;
    if (this.transitionAlpha >= 1) {
      this.transitionAlpha = 1;
      this.currentScreen = this.transitionTarget;
      this.transitioning = false;
      this.transitionTarget = null;
      this.onScreenEnter(this.currentScreen);
    }
  }

  onScreenEnter(screen) {
    switch (screen) {
      case 'start':
        this.setupStartScreen();
        resetGameState();
        TitleControllerInstance.setTitle(STRINGS.title.start, 5);
        FaviconHealthInstance.reset();
        FakeFreezeInstance.reset();
        if (window.AudioSystem) { window.AudioSystem.playMusic('menu'); }
        break;
      case 'playing':
        this.startGameplay();
        break;
      case 'paused':
        GameState.paused = true;
        if (window.AudioSystem) { window.AudioSystem.pauseMusic(); }
        break;
      case 'gameover':
        if (window.AudioSystem) { window.AudioSystem.playSound('gameOver'); }
        if (window.AudioSystem) { window.AudioSystem.stopMusic(); }
        TitleControllerInstance.forceTitle(STRINGS.title.gameOver);
        break;
      case 'ending':
        this.startEnding();
        break;
      case 'howto':
        this.howToPage = 0;
        break;
      case 'credits':
        break;
    }
  }

  startGameplay() {
    GameState.screen = 'playing';
    GameState.paused = false;

    // Initialize level loader
    GameState.levelLoader = new LevelLoader();
    const levelId = GameState.endless.active ? 'endless' : GameState.currentLevel || 1;
    GameState.levelLoader.loadLevel(levelId);

    // Initialize meta systems
    GameState.camera = {
      x: GameState.player.x,
      y: GameState.player.y,
      targetX: GameState.player.x,
      targetY: GameState.player.y,
      width: this.canvas.width,
      height: this.canvas.height,
      shake: 0,
      shakeTimer: 0,
    };

    // Reset meta systems
    TitleControllerInstance.reset();
    FaviconHealthInstance.reset();
    VisibilityHandlerInstance.hidden = false;
    GameState.tabHidden = false;
    NarratorInstance.clear();
    FakeFreezeInstance.reset();

    // Start game loop
    if (window.GameLoop) {
      window.GameLoop.resume();
    }

    if (window.AudioSystem) {
      window.AudioSystem.playMusic('gameplay');
    }
  }

  startGame() {
    GameState.endless.active = false;
    GameState.currentLevel = 1;
    this.showScreen('playing');
  }

  startEndless() {
    GameState.endless.active = true;
    GameState.currentLevel = 'endless';
    this.showScreen('playing');
  }

  resumeGame() {
    GameState.paused = false;
    this.showScreen('playing');
    if (window.GameLoop) { window.GameLoop.resume(); }
    if (window.AudioSystem) { window.AudioSystem.resumeMusic(); }
  }

  restartLevel() {
    const levelId = GameState.endless.active ? 'endless' : GameState.currentLevel;
    GameState.levelLoader.loadLevel(levelId);
    GameState.paused = false;
    this.showScreen('playing');
    if (window.GameLoop) { window.GameLoop.resume(); }
    if (window.AudioSystem) { window.AudioSystem.resumeMusic(); }
  }

  retryLevel() {
    this.restartLevel();
  }

  quitToMenu() {
    GameState.endless.active = false;
    if (window.GameLoop) { window.GameLoop.pause(); }
    this.showScreen('start');
  }

  showSettings() {
    this.settingsOpen = true;
    this.previousScreen = this.currentScreen;
    this.currentScreen = 'settings';
    this.selectedButton = 0;
  }

  hideSettings() {
    this.settingsOpen = false;
    this.currentScreen = this.previousScreen || 'start';
    this.selectedButton = 0;
  }

  showCredits() {
    this.showScreen('credits');
  }

  pauseGame() {
    if (GameState.screen === 'playing') {
      this.showScreen('paused');
    }
  }

  handleGameOver() {
    this.showScreen('gameover');
  }

  triggerEnding() {
    this.showScreen('ending');
  }

  update(dt) {
    this.updateTransition(dt);

    // Update meta systems
    if (GameState.screen === 'playing') {
      TitleControllerInstance.update();
      FaviconHealthInstance.update();
      VisibilityHandlerInstance.update(dt);
      NarratorInstance.update(dt);
      FakeFreezeInstance.update(dt);

      // Update level loader
      if (GameState.levelLoader) {
        GameState.levelLoader.update(dt);
      }

      // Check achievements
      Achievements.checkAll();
    }

    // Update ending sequence
    if (this.currentScreen === 'ending') {
      this.updateEnding(dt);
    }
  }

  render(ctx) {
    // Render transition overlay
    if (this.transitioning) {
      ctx.save();
      ctx.globalAlpha = this.transitionAlpha;
      ctx.fillStyle = '#0d1117';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }

    // Render current screen
    switch (this.currentScreen) {
      case 'start':
        this.renderStartScreen(ctx);
        break;
      case 'howto':
        this.renderHowToScreen(ctx);
        break;
      case 'settings':
        this.renderSettingsScreen(ctx);
        break;
      case 'credits':
        this.renderCreditsScreen(ctx);
        break;
      case 'paused':
        this.renderPauseScreen(ctx);
        break;
      case 'gameover':
        this.renderGameOverScreen(ctx);
        break;
      case 'ending':
        this.renderEndingScreen(ctx);
        break;
    }

    // Render narrator (on top of game)
    if (GameState.screen === 'playing') {
      NarratorInstance.render(ctx);
      FakeFreezeInstance.render(ctx);
      VisibilityHandlerInstance.render(ctx);
    }
  }

  renderStartScreen(ctx) {
    const { width, height } = this.canvas;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#0d1117');
    gradient.addColorStop(0.5, '#161b22');
    gradient.addColorStop(1, '#0d1117');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Animated background particles
    this.renderBackgroundParticles(ctx);

    // Title
    ctx.fillStyle = '#00d9a5';
    ctx.font = 'bold 48px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(STRINGS.ui.gameTitle, width / 2, height / 3);

    // Subtitle
    ctx.fillStyle = '#8b949e';
    ctx.font = '20px Tajawal, Tahoma';
    ctx.fillText(STRINGS.ui.subtitle, width / 2, height / 3 + 60);

    // Buttons
    const buttonWidth = 280;
    const buttonHeight = 56;
    const startY = height / 2 + 20;
    const spacing = 70;

    this.buttons.forEach((btn, i) => {
      const x = width / 2 - buttonWidth / 2;
      const y = startY + i * spacing;
      const selected = i === this.selectedButton;

      this.renderButton(ctx, btn.text, x, y, buttonWidth, buttonHeight, selected);
    });

    // Version
    ctx.fillStyle = '#484f58';
    ctx.font = '12px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.version, width / 2, height - 20);
  }

  renderHowToScreen(ctx) {
    const { width, height } = this.canvas;
    const page = this.howToPages[this.howToPage];

    // Background
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, width, height);

    // Page indicator
    ctx.fillStyle = '#8b949e';
    ctx.font = '14px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.howToPage + 1} / ${this.howToPages.length}`, width / 2, 40);

    // Title
    ctx.fillStyle = '#00d9a5';
    ctx.font = 'bold 32px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(page.title, width / 2, 100);

    // Content
    ctx.fillStyle = '#e6edf3';
    ctx.font = '18px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    page.lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, 160 + i * 40);
    });

    // Navigation hints
    ctx.fillStyle = '#8b949e';
    ctx.font = '14px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.howToNav, width / 2, height - 60);

    // Back button
    this.renderButton(ctx, STRINGS.ui.back, width / 2 - 100, height - 100, 200, 48, true);
  }

  renderSettingsScreen(ctx) {
    const { width, height } = this.canvas;

    // Background
    ctx.fillStyle = 'rgba(13, 17, 23, 0.95)';
    ctx.fillRect(0, 0, width, height);

    // Panel
    const panelWidth = Math.min(500, width - 40);
    const panelHeight = this.settingsButtons.length * 70 + 100;
    const x = (width - panelWidth) / 2;
    const y = (height - panelHeight) / 2;

    ctx.fillStyle = '#161b22';
    ctx.fillRect(x, y, panelWidth, panelHeight);
    ctx.strokeStyle = '#00d9a5';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, panelWidth, panelHeight);

    // Title
    ctx.fillStyle = '#00d9a5';
    ctx.font = 'bold 24px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.settings, width / 2, y + 40);

    // Buttons
    this.settingsButtons.forEach((btn, i) => {
      const btnY = y + 80 + i * 70;
      const selected = i === this.selectedButton;

      if (btn.type === 'toggle') {
        this.renderToggleButton(ctx, btn, x + 20, btnY, panelWidth - 40, 50, selected);
      } else {
        this.renderButton(ctx, btn.text, width / 2 - 100, btnY, 200, 48, selected);
      }
    });
  }

  renderCreditsScreen(ctx) {
    const { width, height } = this.canvas;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#00d9a5';
    ctx.font = 'bold 32px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.credits, width / 2, 80);

    ctx.fillStyle = '#e6edf3';
    ctx.font = '18px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    STRINGS.credits.lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, 150 + i * 35);
    });

    // Back button
    this.renderButton(ctx, STRINGS.ui.back, width / 2 - 100, height - 100, 200, 48, true);
  }

  renderPauseScreen(ctx) {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(13, 17, 23, 0.9)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Panel
    const panelWidth = 300;
    const panelHeight = this.pauseButtons.length * 70 + 100;
    const x = (this.canvas.width - panelWidth) / 2;
    const y = (this.canvas.height - panelHeight) / 2;

    ctx.fillStyle = '#161b22';
    ctx.fillRect(x, y, panelWidth, panelHeight);
    ctx.strokeStyle = '#00d9a5';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, panelWidth, panelHeight);

    // Title
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 28px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.paused, this.canvas.width / 2, y + 50);

    // Buttons
    this.pauseButtons.forEach((btn, i) => {
      const btnY = y + 90 + i * 70;
      this.renderButton(
        ctx,
        btn.text,
        this.canvas.width / 2 - 100,
        btnY,
        200,
        48,
        i === this.selectedButton,
      );
    });
  }

  renderGameOverScreen(ctx) {
    const { width, height } = this.canvas;

    // Background
    ctx.fillStyle = '#1a0d0d';
    ctx.fillRect(0, 0, width, height);

    // Game Over text
    ctx.fillStyle = '#ff4444';
    ctx.font = 'bold 48px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.fillText(STRINGS.ui.gameOver, width / 2, height / 3);

    // Score
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 36px Tajawal, Tahoma';
    ctx.fillText(`${STRINGS.ui.finalScore} ${fmt(GameState.score)}`, width / 2, height / 3 + 70);

    // Level reached
    ctx.fillStyle = '#8b949e';
    ctx.font = '18px Tajawal, Tahoma';
    ctx.fillText(
      `${STRINGS.ui.levelReached} ${GameState.endless.active ? `${STRINGS.ui.wave } ${ fmt(GameState.endless.wave)}` : fmt(GameState.currentLevel)}`,
      width / 2,
      height / 3 + 120,
    );

    // Buttons
    this.gameOverButtons.forEach((btn, i) => {
      const btnY = height / 2 + 50 + i * 70;
      this.renderButton(ctx, btn.text, width / 2 - 120, btnY, 240, 56, i === this.selectedButton);
    });
  }

  // Ending sequence
  startEnding() {
    this.endingPhase = 0;
    this.endingTimer = 0;
    this.endingSubPhase = 0;
    this.blackScreenAlpha = 0;

    // Stop music
    if (window.AudioSystem) {
      window.AudioSystem.stopMusic();
      window.AudioSystem.playSound('ending');
    }

    // Initialize fake browser bar
    this.fakeBrowserBar = {
      url: 'https://example.com/submit',
      loading: 0,
      loaded: false,
    };

    // Initialize giant cursor
    this.giantCursor = {
      x: this.canvas.width / 2,
      y: this.canvas.height / 2,
      targetX: this.canvas.width / 2,
      targetY: this.canvas.height / 2,
      size: 1,
      visible: false,
    };
  }

  updateEnding(dt) {
    this.endingTimer += dt;

    switch (this.endingPhase) {
      case 0: // White page
        if (this.endingTimer > 2) {
          this.endingPhase = 1;
          this.endingTimer = 0;
          this.endingSubPhase = 0;
        }
        break;

      case 1: // Fake browser bar appears
        this.fakeBrowserBar.loading += dt * 0.3;
        if (this.fakeBrowserBar.loading >= 1) {
          this.fakeBrowserBar.loading = 1;
          this.fakeBrowserBar.loaded = true;
          this.endingPhase = 2;
          this.endingTimer = 0;
        }
        break;

      case 2: // Giant cursor appears and clicks
        this.giantCursor.visible = true;
        this.giantCursor.size = Math.min(1, this.giantCursor.size + dt * 0.5);

        // Move cursor to button
        this.giantCursor.targetX = this.canvas.width / 2;
        this.giantCursor.targetY = this.canvas.height / 2 + 50;

        this.giantCursor.x += (this.giantCursor.targetX - this.giantCursor.x) * dt * 3;
        this.giantCursor.y += (this.giantCursor.targetY - this.giantCursor.y) * dt * 3;

        if (this.endingTimer > 3) {
          this.endingPhase = 3;
          this.endingTimer = 0;
        }
        break;

      case 3: // Black screen with "تم الإرسال"
        this.blackScreenAlpha = Math.min(1, this.blackScreenAlpha + dt * 0.5);
        if (this.blackScreenAlpha >= 1 && this.endingTimer > 3) {
          this.endingPhase = 4;
        }
        break;

      case 4: // Show ending buttons
        break;
    }
  }

  renderEndingScreen(ctx) {
    const { width, height } = this.canvas;

    switch (this.endingPhase) {
      case 0: // White page
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // "Loading..." text
        ctx.fillStyle = '#666';
        ctx.font = '24px Tajawal, Tahoma';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(STRINGS.ending.whitePage, width / 2, height / 2);
        break;

      case 1: // White page with fake browser bar
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // Browser chrome
        this.renderFakeBrowserBar(ctx);
        break;

      case 2: // Giant cursor clicking
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        this.renderFakeBrowserBar(ctx);
        this.renderGiantCursor(ctx);
        break;

      case 3: // Black screen fade
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        this.renderFakeBrowserBar(ctx);
        this.renderGiantCursor(ctx);

        // Black overlay
        ctx.fillStyle = `rgba(0, 0, 0, ${this.blackScreenAlpha})`;
        ctx.fillRect(0, 0, width, height);

        if (this.blackScreenAlpha > 0.5) {
          ctx.fillStyle = '#00d9a5';
          ctx.font = 'bold 48px Tajawal, Tahoma';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.globalAlpha = (this.blackScreenAlpha - 0.5) * 2;
          ctx.fillText(STRINGS.ending.submitted, width / 2, height / 2);
          ctx.globalAlpha = 1;
        }
        break;

      case 4: // Final screen with buttons
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = '#00d9a5';
        ctx.font = 'bold 48px Tajawal, Tahoma';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(STRINGS.ending.submitted, width / 2, height / 3);

        ctx.fillStyle = '#8b949e';
        ctx.font = '20px Tajawal, Tahoma';
        ctx.fillText(STRINGS.ending.congrats, width / 2, height / 3 + 70);

        // Buttons
        this.endingButtons.forEach((btn, i) => {
          const btnY = height / 2 + 50 + i * 70;
          this.renderButton(
            ctx,
            btn.text,
            width / 2 - 140,
            btnY,
            280,
            56,
            i === this.selectedButton,
          );
        });
        break;
    }
  }

  renderFakeBrowserBar(ctx) {
    const { width } = this.canvas;
    const barHeight = 60;

    // Browser frame
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, width, barHeight);

    // Tab
    ctx.fillStyle = '#fff';
    ctx.fillRect(10, 2, 200, barHeight - 4);
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 2, 200, barHeight - 4);

    // Tab text
    ctx.fillStyle = '#333';
    ctx.font = '13px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('أنا زرّ - الإرسال', 110, barHeight / 2);

    // Address bar
    const urlBarX = 230;
    const urlBarWidth = width - 250;
    ctx.fillStyle = '#fff';
    ctx.fillRect(urlBarX, 10, urlBarWidth, 36);
    ctx.strokeStyle = this.fakeBrowserBar.loaded ? '#4caf50' : '#ddd';
    ctx.lineWidth = 2;
    ctx.strokeRect(urlBarX, 10, urlBarWidth, 36);

    // URL text
    ctx.fillStyle = '#333';
    ctx.font = '14px Tajawal, Tahoma';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.fakeBrowserBar.url, urlBarX + 15, 28);

    // Loading indicator
    if (!this.fakeBrowserBar.loaded) {
      const progress = this.fakeBrowserBar.loading;
      ctx.fillStyle = '#2196f3';
      ctx.fillRect(urlBarX, 46, urlBarWidth * progress, 3);
    } else {
      // Lock icon
      ctx.fillStyle = '#4caf50';
      ctx.font = '16px Tajawal, Tahoma';
      ctx.textAlign = 'center';
      ctx.fillText('🔒', urlBarX + 20, 28);
    }

    // Window controls
    ctx.fillStyle = '#ff5f57';
    ctx.beginPath();
    ctx.arc(width - 50, barHeight / 2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffbd2e';
    ctx.beginPath();
    ctx.arc(width - 70, barHeight / 2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#28ca42';
    ctx.beginPath();
    ctx.arc(width - 90, barHeight / 2, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  renderGiantCursor(ctx) {
    if (!this.giantCursor.visible) { return; }

    const { x, y, size } = this.giantCursor;
    const cursorSize = 40 * size;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 4);

    // Cursor shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cursorSize * 0.5, cursorSize * 0.3);
    ctx.lineTo(cursorSize * 0.3, cursorSize * 0.5);
    ctx.fill();

    // Cursor
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cursorSize, cursorSize * 0.3);
    ctx.lineTo(cursorSize * 0.3, cursorSize);
    ctx.lineTo(cursorSize * 0.2, cursorSize * 0.6);
    ctx.lineTo(cursorSize * 0.6, cursorSize * 0.2);
    ctx.closePath();
    ctx.fill();

    // Cursor outline
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  renderButton(ctx, text, x, y, width, height, selected) {
    const radius = 8;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + 2, y + 2, width, height);

    // Background
    if (selected) {
      const gradient = ctx.createLinearGradient(x, y, x, y + height);
      gradient.addColorStop(0, '#00d9a5');
      gradient.addColorStop(1, '#00b890');
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = '#21262d';
    }

    this.roundRect(ctx, x, y, width, height, radius);
    ctx.fill();

    // Border
    ctx.strokeStyle = selected ? '#00ffcc' : '#30363d';
    ctx.lineWidth = selected ? 3 : 1;
    this.roundRect(ctx, x, y, width, height, radius);
    ctx.stroke();

    // Text
    ctx.fillStyle = selected ? '#0d1117' : '#e6edf3';
    ctx.font = 'bold 18px Tajawal, Tahoma';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + width / 2, y + height / 2 + 1);
  }

  renderToggleButton(ctx, btn, x, y, width, height, selected) {
    const radius = 8;
    const toggleWidth = 60;
    const toggleHeight = 30;
    const toggleX = x + width - toggleWidth - 10;
    const toggleY = y + (height - toggleHeight) / 2;
    const value = btn.getValue();

    // Button background
    if (selected) {
      ctx.fillStyle = '#21262d';
      this.roundRect(ctx, x, y, width, height, radius);
      ctx.fill();

      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      this.roundRect(ctx, x, y, width, height, radius);
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = selected ? '#00d9a5' : '#e6edf3';
    ctx.font = '18px Tajawal, Tahoma';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(btn.text, toggleX - 15, y + height / 2);

    // Toggle track
    ctx.fillStyle = value ? '#00d9a5' : '#30363d';
    this.roundRect(ctx, toggleX, toggleY, toggleWidth, toggleHeight, toggleHeight / 2);
    ctx.fill();

    // Toggle thumb
    const thumbSize = toggleHeight - 4;
    const thumbX = toggleX + (value ? toggleWidth - thumbSize - 2 : 2);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(thumbX + thumbSize / 2, toggleY + toggleHeight / 2, thumbSize / 2, 0, Math.PI * 2);
    ctx.fill();

    // Focus indicator
    if (selected) {
      ctx.strokeStyle = '#00d9a5';
      ctx.lineWidth = 2;
      ctx.strokeRect(toggleX - 2, toggleY - 2, toggleWidth + 4, toggleHeight + 4);
    }
  }

  renderBackgroundParticles(ctx) {
    // Simple animated particles
    const time = Date.now() / 1000;
    for (let i = 0; i < 20; i++) {
      const x = (Math.sin(time * 0.5 + i) * 0.5 + 0.5) * this.canvas.width;
      const y = (Math.cos(time * 0.3 + i * 1.5) * 0.5 + 0.5) * this.canvas.height;
      const alpha = 0.05 + Math.sin(time + i) * 0.03;
      const size = 2 + Math.sin(time * 0.7 + i) * 1;

      ctx.fillStyle = `rgba(0, 217, 165, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    if (w < 2 * r) { r = w / 2; }
    if (h < 2 * r) { r = h / 2; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Input handling
  handleKeyDown(key) {
    if (this.transitioning) { return; }

    switch (this.currentScreen) {
      case 'start':
      case 'paused':
      case 'gameover':
      case 'ending':
      case 'settings':
        const buttons = this.getCurrentButtons();
        if (key === 'ArrowUp' || key === 'w' || key === 'W') {
          this.selectedButton = (this.selectedButton - 1 + buttons.length) % buttons.length;
        } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
          this.selectedButton = (this.selectedButton + 1) % buttons.length;
        } else if (key === 'Enter' || key === ' ') {
          this.activateSelectedButton();
        } else if (key === 'Escape') {
          if (this.currentScreen === 'settings') {
            this.hideSettings();
          } else if (this.currentScreen === 'paused') {
            this.resumeGame();
          }
        }
        break;

      case 'howto':
        if (key === 'ArrowRight' || key === 'd' || key === 'D') {
          this.howToPage = (this.howToPage + 1) % this.howToPages.length;
        } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
          this.howToPage = (this.howToPage - 1 + this.howToPages.length) % this.howToPages.length;
        } else if (key === 'Escape') {
          this.showScreen('start');
        }
        break;

      case 'credits':
        if (key === 'Escape') {
          this.showScreen('start');
        }
        break;

      case 'playing':
        if (key === 'Escape' || key === 'p' || key === 'P') {
          this.pauseGame();
        }
        break;
    }
  }

  handleClick(x, y) {
    if (this.transitioning) { return; }

    const buttons = this.getCurrentButtons();
    buttons.forEach((btn, i) => {
      const btnData = this.getButtonRect(i);
      if (
        btnData &&
        x >= btnData.x &&
        x <= btnData.x + btnData.width &&
        y >= btnData.y &&
        y <= btnData.y + btnData.height
      ) {
        this.selectedButton = i;
        this.activateSelectedButton();
      }
    });

    // How-to navigation
    if (this.currentScreen === 'howto') {
      const { width, height } = this.canvas;
      // Left/right areas for page navigation
      if (x < width * 0.2) {
        this.howToPage = (this.howToPage - 1 + this.howToPages.length) % this.howToPages.length;
      } else if (x > width * 0.8) {
        this.howToPage = (this.howToPage + 1) % this.howToPages.length;
      }
    }
  }

  getCurrentButtons() {
    switch (this.currentScreen) {
      case 'start':
        return this.buttons;
      case 'paused':
        return this.pauseButtons;
      case 'gameover':
        return this.gameOverButtons;
      case 'ending':
        return this.endingButtons;
      case 'settings':
        return this.settingsButtons;
      default:
        return [];
    }
  }

  getButtonRect(index) {
    const { width, height } = this.canvas;
    const buttons = this.getCurrentButtons();
    const btn = buttons[index];
    if (!btn) { return null; }

    if (this.currentScreen === 'start') {
      const buttonWidth = 280;
      const buttonHeight = 56;
      const startY = height / 2 + 20;
      const spacing = 70;
      return {
        x: width / 2 - buttonWidth / 2,
        y: startY + index * spacing,
        width: buttonWidth,
        height: buttonHeight,
      };
    } else if (this.currentScreen === 'settings') {
      const panelWidth = Math.min(500, width - 40);
      const panelHeight = this.settingsButtons.length * 70 + 100;
      const x = (width - panelWidth) / 2;
      const y = (height - panelHeight) / 2;
      return {
        x: x + 20,
        y: y + 80 + index * 70,
        width: panelWidth - 40,
        height: 50,
      };
    } else {
      const panelWidth = 300;
      const panelHeight = buttons.length * 70 + 100;
      const x = (width - panelWidth) / 2;
      const y = (height - panelHeight) / 2;
      return {
        x: width / 2 - 100,
        y: y + 90 + index * 70,
        width: 200,
        height: 48,
      };
    }
  }

  activateSelectedButton() {
    const buttons = this.getCurrentButtons();
    const btn = buttons[this.selectedButton];
    if (btn && btn.action) {
      btn.action();
    } else if (btn && btn.type === 'toggle') {
      btn.setValue(!btn.getValue());
    }
  }
}
