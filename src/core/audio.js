/**
 * Audio System - Web Audio API procedural synthesis
 * Generates all sounds programmatically, no audio files needed
 * Includes ZzFX-style minimal synth for effects
 */

import { CONFIG } from '../config.js';

export class AudioManager {
  constructor() {
    this.audioContext = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.isMuted = false;
    this.enabled = false;

    // Sound definitions (ZzFX-style parameters)
    this.sounds = {
      // Player sounds
      dash: [1.5, 0.1, 300, 0.05, 0.3, 0.1, 1.2, , , , , 0.1, , 0.3],
      hit: [1.5, 0.05, 200, 0.1, 0.5, 0.3, , , , , , 0.5, , 0.2],
      heal: [1.5, 0.1, 400, 0.05, 0.2, 0.1, , 0.5, , , , 0.1, , 0.1],
      death: [1.5, 0.05, 150, 0.3, 0.8, 0.5, , , , , , 0.3, , 0.4],

      // Link/collectible
      linkCollect: [1.5, 0.1, 600, 0.02, 0.1, 0.05, , 0.8, , , , 0.05, , 0.1],
      exitOpen: [1.5, 0.1, 500, 0.1, 0.3, 0.1, , 0.5, , , , 0.1, , 0.2],

      // Enemy sounds
      cookieHit: [1.5, 0.1, 350, 0.05, 0.2, 0.1, , , , , , 0.1, , 0.1],
      cookieDeath: [1.5, 0.05, 300, 0.1, 0.4, 0.2, , , , , , 0.2, , 0.2],
      captchaAppear: [1.5, 0.1, 400, 0.05, 0.3, 0.1, 1.1, , , , , 0.1, , 0.1],
      captchaSolve: [1.5, 0.1, 800, 0.05, 0.2, 0.05, , 0.6, , , , 0.05, , 0.1],
      captchaFail: [1.5, 0.05, 200, 0.1, 0.5, 0.3, , , , , , 0.3, , 0.2],
      popupAppear: [1.5, 0.1, 500, 0.02, 0.1, 0.05, , 1.2, , , , 0.05, , 0.1],
      popupClose: [1.5, 0.1, 400, 0.02, 0.1, 0.05, , 0.8, , , , 0.05, , 0.1],
      loadingBarFill: [1.5, 0.05, 200, 0.5, 0.1, 0.05, , , , , , , , 0.1],
      loadingBarComplete: [1.5, 0.1, 150, 0.2, 0.6, 0.4, , , , , , 0.4, , 0.3],
      notRespondingFreeze: [1.5, 0.05, 100, 0.5, 0.8, 0.5, , , , , , 0.5, , 0.4],
      adminStamp: [1.5, 0.1, 120, 0.1, 0.4, 0.2, , , , , , 0.2, , 0.3],
      adminBanhammer: [1.5, 0.1, 80, 0.2, 0.6, 0.4, , , , , , 0.4, , 0.4],
      adminScript: [1.5, 0.05, 300, 0.3, 0.3, 0.2, 1.5, , , , , 0.2, , 0.2],
      adminError404: [1.5, 0.1, 100, 0.3, 0.8, 0.5, , , , , , 0.5, , 0.5],

      // UI sounds
      buttonClick: [1.5, 0.05, 400, 0.02, 0.1, 0.02, , 0.5, , , , 0.02, , 0.05],
      buttonHover: [1.5, 0.02, 800, 0.01, 0.05, 0.01, , 1.0, , , , 0.01, , 0.02],
      achievement: [1.5, 0.1, 500, 0.1, 0.3, 0.1, , 0.6, , , , 0.1, 0.01, 0.2],
      levelComplete: [1.5, 0.1, 400, 0.2, 0.4, 0.1, , 0.5, , , , 0.1, 0.02, 0.3],
      gameOver: [1.5, 0.05, 200, 0.3, 0.6, 0.4, , , , , , 0.4, , 0.4],
      victory: [1.5, 0.1, 500, 0.3, 0.5, 0.1, , 0.4, , , , 0.1, 0.01, 0.4],

      // Fourth-wall
      tabSwitch: [1.5, 0.1, 300, 0.1, 0.2, 0.1, , 0.3, , , , 0.1, , 0.1],
      resize: [1.5, 0.05, 400, 0.05, 0.1, 0.05, , 0.8, , , , 0.05, , 0.05],
      fakeFreeze: [1.5, 0.05, 100, 0.5, 0.5, 0.3, , , , , , 0.3, , 0.3],
    };

    // Music patterns (simple procedural loops)
    this.musicPatterns = {
      menu: this.createMusicPattern(
        [
          { note: 261.63, time: 0, duration: 0.5 }, // C4
          { note: 329.63, time: 0.5, duration: 0.5 }, // E4
          { note: 392.0, time: 1, duration: 0.5 }, // G4
          { note: 523.25, time: 1.5, duration: 1 }, // C5
          { note: 392.0, time: 2.5, duration: 0.5 }, // G4
          { note: 329.63, time: 3, duration: 0.5 }, // E4
          { note: 261.63, time: 3.5, duration: 1 }, // C4
        ],
        4,
      ),
      level: this.createMusicPattern(
        [
          { note: 220.0, time: 0, duration: 0.25 }, // A3
          { note: 246.94, time: 0.25, duration: 0.25 }, // B3
          { note: 261.63, time: 0.5, duration: 0.25 }, // C4
          { note: 293.66, time: 0.75, duration: 0.25 }, // D4
          { note: 329.63, time: 1, duration: 0.5 }, // E4
          { note: 293.66, time: 1.5, duration: 0.25 }, // D4
          { note: 261.63, time: 1.75, duration: 0.25 }, // C4
          { note: 220.0, time: 2, duration: 0.5 }, // A3
        ],
        2,
      ),
      boss: this.createMusicPattern(
        [
          { note: 110.0, time: 0, duration: 0.5 }, // A2
          { note: 110.0, time: 0.5, duration: 0.25 }, // A2
          { note: 130.81, time: 0.75, duration: 0.25 }, // C3
          { note: 110.0, time: 1, duration: 0.5 }, // A2
          { note: 98.0, time: 1.5, duration: 0.5 }, // G2
          { note: 110.0, time: 2, duration: 0.5 }, // A2
        ],
        1,
      ),
      ending: this.createMusicPattern(
        [
          { note: 523.25, time: 0, duration: 1 }, // C5
          { note: 659.25, time: 1, duration: 1 }, // E5
          { note: 783.99, time: 2, duration: 1 }, // G5
          { note: 1046.5, time: 3, duration: 2 }, // C6
        ],
        5,
      ),
    };

    this.currentMusic = null;
    this.musicStartTime = 0;
    this.musicSources = [];
  }

  async init() {
    if (this.enabled) { return; }

    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: CONFIG.audio.sampleRate,
      });

      // Create gain nodes
      this.masterGain = this.audioContext.createGain();
      this.sfxGain = this.audioContext.createGain();
      this.musicGain = this.audioContext.createGain();

      // Connect: sfx/music -> master -> destination
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.audioContext.destination);

      // Set volumes
      this.masterGain.gain.value = CONFIG.audio.masterVolume;
      this.sfxGain.gain.value = CONFIG.audio.sfxVolume;
      this.musicGain.gain.value = CONFIG.audio.musicVolume;

      // Load mute preference
      this.isMuted = this.getMutePreference();
      this.masterGain.gain.value = this.isMuted ? 0 : CONFIG.audio.masterVolume;

      // Resume context on user interaction (required by browsers)
      const resumeAudio = async () => {
        if (this.audioContext.state === 'suspended') {
          await this.audioContext.resume();
        }
        document.removeEventListener('click', resumeAudio);
        document.removeEventListener('keydown', resumeAudio);
        document.removeEventListener('touchstart', resumeAudio);
      };
      document.addEventListener('click', resumeAudio);
      document.addEventListener('keydown', resumeAudio);
      document.addEventListener('touchstart', resumeAudio);

      this.enabled = true;
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
      this.enabled = false;
    }
  }

  // ZzFX-style sound generation
  playSound(name, options = {}) {
    if (!this.enabled || this.isMuted) { return; }

    const params = this.sounds[name];
    if (!params) {
      console.warn(`Sound "${name}" not found`);
      return;
    }

    try {
      const [volume, , frequency, attack, decay, sustain, , pitchBend, , , , filter, , distortion] =
        params;
      const ctx = this.audioContext;
      const now = ctx.currentTime;

      // Create oscillator
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filterNode = ctx.createBiquadFilter();

      // Apply distortion if specified
      let distortionNode = null;
      if (distortion) {
        distortionNode = ctx.createWaveShaper();
        const curve = new Float32Array(44100);
        const deg = distortion * 100;
        for (let i = 0; i < 44100; i++) {
          const x = (i * 2) / 44100 - 1;
          curve[i] = ((Math.PI + deg) * x) / (Math.PI + deg * Math.abs(x));
        }
        distortionNode.curve = curve;
        distortionNode.oversample = '4x';
      }

      // Configure oscillator
      osc.type = 'square';
      osc.frequency.value = frequency;

      // Pitch bend
      if (pitchBend) {
        osc.frequency.exponentialRampToValueAtTime(frequency * pitchBend, now + attack + decay);
      }

      // Configure filter
      if (filter) {
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 44100 * filter;
        filterNode.Q.value = 1;
      }

      // Configure gain envelope
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(
        volume * (this.sfxGain.gain.value / CONFIG.audio.sfxVolume),
        now + attack,
      );
      gain.gain.linearRampToValueAtTime(
        volume * sustain * (this.sfxGain.gain.value / CONFIG.audio.sfxVolume),
        now + attack + decay,
      );
      gain.gain.linearRampToValueAtTime(0, now + attack + decay + sustain * 0.5);

      // Connect chain
      let currentNode = osc;
      if (distortionNode) {
        currentNode.connect(distortionNode);
        currentNode = distortionNode;
      }
      if (filter) {
        currentNode.connect(filterNode);
        currentNode = filterNode;
      }
      currentNode.connect(gain);
      gain.connect(this.sfxGain);

      // Start and stop
      osc.start(now);
      osc.stop(now + attack + decay + sustain * 0.5 + 0.1);

      // Apply options
      if (options.pitch) {
        osc.frequency.value *= options.pitch;
      }
      if (options.volume !== undefined) {
        gain.gain.value *= options.volume;
      }

      return { osc, gain, stop: () => osc.stop() };
    } catch (e) {
      console.warn('Error playing sound:', e);
    }
  }

  // Music system
  createMusicPattern(notes, loopLength) {
    return { notes, loopLength };
  }

  playMusic(name) {
    if (!this.enabled || this.isMuted) { return; }
    if (this.currentMusic === name) { return; }

    this.stopMusic();
    this.currentMusic = name;
    const pattern = this.musicPatterns[name];
    if (!pattern) { return; }

    this.musicStartTime = this.audioContext.currentTime;
    this.scheduleMusicLoop(pattern);
  }

  scheduleMusicLoop(pattern) {
    if (!this.enabled || this.currentMusic !== pattern) { return; }

    const now = this.audioContext.currentTime;
    const elapsed = now - this.musicStartTime;
    const loopPos = elapsed % pattern.loopLength;

    // Schedule next notes
    for (const note of pattern.notes) {
      const noteTime =
        this.musicStartTime +
        Math.floor(elapsed / pattern.loopLength) * pattern.loopLength +
        note.time;
      if (noteTime > now && noteTime < now + 0.5) {
        this.scheduleNote(note, noteTime);
      }
    }

    // Schedule next loop check
    const nextCheck = now + 0.5;
    setTimeout(() => this.scheduleMusicLoop(pattern), 500);
  }

  scheduleNote(note, time) {
    if (!this.enabled) { return; }

    try {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();

      osc.type = 'sine';
      osc.frequency.value = note.note;

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(
        0.1 * (this.musicGain.gain.value / CONFIG.audio.musicVolume),
        time + 0.05,
      );
      gain.gain.linearRampToValueAtTime(0, time + note.duration);

      osc.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + note.duration + 0.1);

      this.musicSources.push({ osc, gain, stopTime: time + note.duration + 0.1 });
    } catch (e) {
      console.warn('Error scheduling note:', e);
    }
  }

  stopMusic() {
    this.currentMusic = null;
    const now = this.audioContext?.currentTime || 0;
    for (const source of this.musicSources) {
      if (source.stopTime > now) {
        try {
          source.osc.stop(now);
        } catch (e) {}
      }
    }
    this.musicSources = [];
  }

  // Volume controls
  setMasterVolume(volume) {
    if (!this.enabled) { return; }
    CONFIG.audio.masterVolume = Math.max(0, Math.min(1, volume));
    if (!this.isMuted) {
      this.masterGain.gain.value = CONFIG.audio.masterVolume;
    }
  }

  setSfxVolume(volume) {
    if (!this.enabled) { return; }
    CONFIG.audio.sfxVolume = Math.max(0, Math.min(1, volume));
    this.sfxGain.gain.value = CONFIG.audio.sfxVolume;
  }

  setMusicVolume(volume) {
    if (!this.enabled) { return; }
    CONFIG.audio.musicVolume = Math.max(0, Math.min(1, volume));
    this.musicGain.gain.value = CONFIG.audio.musicVolume;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    this.masterGain.gain.value = this.isMuted ? 0 : CONFIG.audio.masterVolume;
    this.saveMutePreference(this.isMuted);
    return this.isMuted;
  }

  getMutePreference() {
    try {
      return localStorage.getItem('iamabutton_mute') === 'true';
    } catch (e) {
      return false;
    }
  }

  saveMutePreference(muted) {
    try {
      localStorage.setItem('iamabutton_mute', String(muted));
    } catch (e) {}
  }

  // Vibration API
  vibrate(pattern) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Ignore silently
      }
    }
  }

  destroy() {
    this.stopMusic();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.enabled = false;
  }
}

// Singleton instance
export const audio = new AudioManager();
