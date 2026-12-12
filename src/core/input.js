/**
 * Input System - Keyboard, Touch (Virtual Joystick), Dash Button
 * Handles all player input with multi-touch support
 */

import { CONFIG } from '../config.js';

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.keyJustPressed = new Set();
    this.keyJustReleased = new Set();

    // Movement vector (normalized)
    this.moveX = 0;
    this.moveY = 0;

    // Dash state
    this.dashPressed = false;
    this.dashJustPressed = false;

    // Pause state
    this.pauseJustPressed = false;

    // Touch handling
    this.touches = new Map(); // touchId -> { x, y, startX, startY, type }
    this.joystickTouchId = null;
    this.dashTouchId = null;
    this.joystickActive = false;
    this.joystickCenter = { x: 0, y: 0 };
    this.joystickStickPos = { x: 0, y: 0 };

    // Mobile UI elements
    this.joystickContainer = null;
    this.dashButton = null;

    // Callbacks
    this.onDash = null;
    this.onPause = null;

    this.initKeyboard();
    this.initTouch();
    this.createMobileUI();
  }

  initKeyboard() {
    this.keyDownHandler = (e) => {
      // Prevent default for game keys
      const gameKeys = [
        'w',
        'a',
        's',
        'd',
        'arrowup',
        'arrowdown',
        'arrowleft',
        'arrowright',
        ' ',
        'shift',
        'escape',
        'p',
      ];
      if (gameKeys.includes(e.key.toLowerCase())) {
        e.preventDefault();
      }

      const key = e.key.toLowerCase();
      if (!this.keys.has(key)) {
        this.keyJustPressed.add(key);
      }
      this.keys.add(key);
      this.updateMovement();
    };

    this.keyUpHandler = (e) => {
      const key = e.key.toLowerCase();
      this.keys.delete(key);
      this.keyJustReleased.add(key);
      this.updateMovement();
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
  }

  initTouch() {
    this.touchStartHandler = (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.handleTouchStart(touch);
      }
    };

    this.touchMoveHandler = (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.handleTouchMove(touch);
      }
    };

    this.touchEndHandler = (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        this.handleTouchEnd(touch);
      }
    };

    this.canvas.addEventListener('touchstart', this.touchStartHandler, { passive: false });
    this.canvas.addEventListener('touchmove', this.touchMoveHandler, { passive: false });
    this.canvas.addEventListener('touchend', this.touchEndHandler, { passive: false });
    this.canvas.addEventListener('touchcancel', this.touchEndHandler, { passive: false });
  }

  createMobileUI() {
    // Create joystick container
    this.joystickContainer = document.createElement('div');
    this.joystickContainer.className = 'joystick-container';
    this.joystickContainer.innerHTML = `
      <div class="joystick-base"></div>
      <div class="joystick-stick"></div>
    `;
    document.getElementById('game-root').appendChild(this.joystickContainer);

    // Create dash button
    this.dashButton = document.createElement('button');
    this.dashButton.className = 'dash-button-mobile';
    this.dashButton.innerHTML = '⚡';
    this.dashButton.setAttribute('aria-label', 'انطلاق');
    this.dashButton.type = 'button';
    document.getElementById('game-root').appendChild(this.dashButton);

    // Hide on desktop initially
    this.updateMobileUIVisibility();
    window.addEventListener('resize', () => this.updateMobileUIVisibility());
  }

  updateMobileUIVisibility() {
    const isMobile = window.innerWidth <= 768 || 'ontouchstart' in window;
    const display = isMobile ? 'block' : 'none';
    if (this.joystickContainer) { this.joystickContainer.style.display = display; }
    if (this.dashButton) { this.dashButton.style.display = display; }
  }

  handleTouchStart(touch) {
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    const { width } = rect;
    const { height } = rect;

    // Right side -> joystick
    if (x > width / 2) {
      this.joystickTouchId = touch.identifier;
      this.joystickActive = true;
      this.joystickCenter = { x, y };
      this.joystickStickPos = { x: 0, y: 0 };
      this.joystickContainer.classList.add('active');
      this.updateJoystickVisual();
    } else {
      // Left side -> dash button
      this.dashTouchId = touch.identifier;
      this.dashPressed = true;
      this.dashJustPressed = true;
      this.dashButton.classList.add('active');
      if (this.onDash) { this.onDash(); }
    }

    this.touches.set(touch.identifier, {
      x,
      y,
      startX: x,
      startY: y,
      type: x > width / 2 ? 'joystick' : 'dash',
    });
  }

  handleTouchMove(touch) {
    const touchData = this.touches.get(touch.identifier);
    if (!touchData) { return; }

    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    touchData.x = x;
    touchData.y = y;

    if (touchData.type === 'joystick' && this.joystickActive) {
      // Calculate stick offset from center
      let dx = x - this.joystickCenter.x;
      let dy = y - this.joystickCenter.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const maxRadius = CONFIG.mobile.joystickRadius;

      if (distance > maxRadius) {
        dx = (dx / distance) * maxRadius;
        dy = (dy / distance) * maxRadius;
      }

      this.joystickStickPos = { x: dx, y: dy };
      this.updateJoystickVisual();
      this.updateMovement();
    }
  }

  handleTouchEnd(touch) {
    const touchData = this.touches.get(touch.identifier);
    if (!touchData) { return; }

    if (touchData.type === 'joystick') {
      this.joystickActive = false;
      this.joystickTouchId = null;
      this.joystickStickPos = { x: 0, y: 0 };
      this.joystickContainer.classList.remove('active');
      this.updateJoystickVisual();
      this.updateMovement();
    } else if (touchData.type === 'dash') {
      this.dashPressed = false;
      this.dashTouchId = null;
      this.dashButton.classList.remove('active');
    }

    this.touches.delete(touch.identifier);
  }

  updateJoystickVisual() {
    if (!this.joystickContainer) { return; }
    const stick = this.joystickContainer.querySelector('.joystick-stick');
    if (stick) {
      const centerX = CONFIG.mobile.joystickRadius;
      const centerY = CONFIG.mobile.joystickRadius;
      stick.style.transform = `translate(calc(-50% + ${this.joystickStickPos.x}px), calc(-50% + ${this.joystickStickPos.y}px))`;
    }
  }

  updateMovement() {
    // Reset
    this.moveX = 0;
    this.moveY = 0;

    // Keyboard input
    const keyMap = {
      w: { x: 0, y: -1 },
      arrowup: { x: 0, y: -1 },
      a: { x: -1, y: 0 },
      arrowleft: { x: -1, y: 0 },
      s: { x: 0, y: 1 },
      arrowdown: { x: 0, y: 1 },
      d: { x: 1, y: 0 },
      arrowright: { x: 1, y: 0 },
    };

    for (const [key, dir] of Object.entries(keyMap)) {
      if (this.keys.has(key)) {
        this.moveX += dir.x;
        this.moveY += dir.y;
      }
    }

    // Joystick input (overrides keyboard if active)
    if (this.joystickActive) {
      const { deadZone } = CONFIG.mobile;
      const dx = this.joystickStickPos.x / CONFIG.mobile.joystickRadius;
      const dy = this.joystickStickPos.y / CONFIG.mobile.joystickRadius;

      if (Math.abs(dx) > deadZone || Math.abs(dy) > deadZone) {
        this.moveX = dx;
        this.moveY = dy;
      }
    }

    // Normalize diagonal movement
    const length = Math.sqrt(this.moveX * this.moveX + this.moveY * this.moveY);
    if (length > 1) {
      this.moveX /= length;
      this.moveY /= length;
    }

    // Dash key
    const dashKeys = [' ', 'shift'];
    this.dashJustPressed = false;
    for (const key of dashKeys) {
      if (this.keyJustPressed.has(key)) {
        this.dashJustPressed = true;
        this.dashPressed = true;
        if (this.onDash) { this.onDash(); }
        break;
      }
    }

    // Pause key
    this.pauseJustPressed = false;
    if (this.keyJustPressed.has('escape') || this.keyJustPressed.has('p')) {
      this.pauseJustPressed = true;
      if (this.onPause) { this.onPause(); }
    }
  }

  // Call this once per frame after update
  clearJustPressed() {
    this.keyJustPressed.clear();
    this.keyJustReleased.clear();
    this.dashJustPressed = false;
    this.pauseJustPressed = false;
  }

  // Getters
  getMoveVector() {
    return { x: this.moveX, y: this.moveY };
  }

  isDashPressed() {
    return this.dashPressed;
  }

  isDashJustPressed() {
    return this.dashJustPressed;
  }

  isPauseJustPressed() {
    return this.pauseJustPressed;
  }

  isKeyPressed(key) {
    return this.keys.has(key.toLowerCase());
  }

  isKeyJustPressed(key) {
    return this.keyJustPressed.has(key.toLowerCase());
  }

  isKeyJustReleased(key) {
    return this.keyJustReleased.has(key.toLowerCase());
  }

  // Set callbacks
  setDashCallback(callback) {
    this.onDash = callback;
  }

  setPauseCallback(callback) {
    this.onPause = callback;
  }

  // Update dash button visual state (cooldown)
  setDashCooldown(active) {
    if (this.dashButton) {
      this.dashButton.classList.toggle('cooldown', active);
    }
  }

  destroy() {
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
    this.canvas.removeEventListener('touchstart', this.touchStartHandler);
    this.canvas.removeEventListener('touchmove', this.touchMoveHandler);
    this.canvas.removeEventListener('touchend', this.touchEndHandler);
    this.canvas.removeEventListener('touchcancel', this.touchEndHandler);

    if (this.joystickContainer) { this.joystickContainer.remove(); }
    if (this.dashButton) { this.dashButton.remove(); }
  }
}
