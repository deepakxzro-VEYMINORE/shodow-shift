import { Dimension } from "../config/gameConfig.js";

/**
 * Procedural Web Audio synthesizer (clearly identified synthesized temporary SFX & ambient score).
 * Includes pause/resume handling, duplicate-sound throttling, and all required cues:
 * - Jump, Landing, Collecting Crystal, Dimension Switching
 * - Enemy Detection, Enemy Attack, Enemy Defeat
 * - Player Defeat, Portal Activation, Level Completion, Button Interaction
 */
export class AudioManager {
  constructor(settings = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.compressor = null;
    this.reverb = null;
    this.reverbGain = null;

    this.musicVolume = settings.music ?? 0.6;
    this.sfxVolume = settings.sfx ?? 0.8;
    this.muted = Boolean(settings.muted);
    this.paused = false;

    this.activeDimension = Dimension.LIGHT;
    this._musicRunning = false;
    this._lightPadGain = null;
    this._shadowPadGain = null;
    this._arpTimer = null;
    this._arpStep = 0;
    this._lastStepSound = 0;
    this._lastWarnSound = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      // Master bus: mix -> glue compressor -> speakers
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 22;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.22;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Shared procedural reverb send for spacious cues
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._createImpulseResponse(1.9, 2.4);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.32;
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this._applyVolumes();
      this._setupAmbientPads();
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(
      this.paused ? 0.02 : this.musicVolume * 0.45,
      now,
      0.08
    );
  }

  applySettings(settings) {
    if (typeof settings.music === "number") this.musicVolume = settings.music;
    if (typeof settings.sfx === "number") this.sfxVolume = settings.sfx;
    if (typeof settings.muted === "boolean") this.muted = settings.muted;
    this._applyVolumes();
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
    this.musicGain.gain.setTargetAtTime(
      this.paused ? 0.02 : this.musicVolume * 0.45,
      now,
      0.06
    );
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.72, now, 0.03);
  }

  _createImpulseResponse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * duration));
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return impulse;
  }

  _setupAmbientPads() {
    if (!this.ctx || this._musicRunning) return;
    this._musicRunning = true;

    this._lightPadGain = this.ctx.createGain();
    this._lightPadGain.gain.value = this.activeDimension === Dimension.LIGHT ? 0.16 : 0.0;
    const lightFilter = this.ctx.createBiquadFilter();
    lightFilter.type = "lowpass";
    lightFilter.frequency.value = 1100;
    this._lightPadGain.connect(lightFilter);
    lightFilter.connect(this.musicGain);

    [261.63, 392.0, 587.33].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 2 ? "sine" : "triangle";
      osc.frequency.value = freq;
      const subGain = this.ctx.createGain();
      subGain.gain.value = i === 2 ? 0.18 : 0.35;
      osc.connect(subGain);
      subGain.connect(this._lightPadGain);
      osc.start();
    });

    this._shadowPadGain = this.ctx.createGain();
    this._shadowPadGain.gain.value = this.activeDimension === Dimension.SHADOW ? 0.2 : 0.0;
    const shadowFilter = this.ctx.createBiquadFilter();
    shadowFilter.type = "lowpass";
    shadowFilter.frequency.value = 520;
    this._shadowPadGain.connect(shadowFilter);
    shadowFilter.connect(this.musicGain);

    [110.0, 164.81, 246.94].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? "sawtooth" : "triangle";
      osc.frequency.value = freq;
      const subGain = this.ctx.createGain();
      subGain.gain.value = i === 0 ? 0.22 : 0.34;
      osc.connect(subGain);
      subGain.connect(this._shadowPadGain);
      osc.start();
    });

    const lightNotes = [523.25, 659.25, 783.99, 587.33, 659.25, 987.77];
    const shadowNotes = [220.0, 261.63, 329.63, 246.94, 293.66, 392.0];

    this._arpTimer = window.setInterval(() => {
      if (
        !this.ctx ||
        this.ctx.state !== "running" ||
        this.muted ||
        this.paused ||
        this.musicVolume <= 0.01
      ) {
        return;
      }
      const notes = this.activeDimension === Dimension.LIGHT ? lightNotes : shadowNotes;
      const freq = notes[this._arpStep % notes.length];
      this._arpStep += 1;
      if (this._arpStep % 2 === 1) return;
      this._playTone({
        freq,
        duration: 1.6,
        type: this.activeDimension === Dimension.LIGHT ? "sine" : "triangle",
        gain: 0.06,
        attack: 0.12,
        target: this.musicGain
      });
    }, 950);
  }

  setDimension(dimension) {
    this.activeDimension = dimension;
    if (!this.ctx || !this._lightPadGain || !this._shadowPadGain) return;
    const now = this.ctx.currentTime;
    const isLight = dimension === Dimension.LIGHT;
    this._lightPadGain.gain.setTargetAtTime(isLight ? 0.16 : 0.0, now, 0.28);
    this._shadowPadGain.gain.setTargetAtTime(isLight ? 0.0 : 0.2, now, 0.28);
  }

  _playTone({
    freq,
    endFreq = null,
    duration = 0.2,
    type = "sine",
    gain = 0.2,
    attack = 0.01,
    delay = 0,
    target = null,
    reverb = 0
  }) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(g);
    g.connect(target || this.sfxGain);

    if (reverb > 0 && this.reverb) {
      const send = this.ctx.createGain();
      send.gain.value = reverb;
      g.connect(send);
      send.connect(this.reverb);
    }

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playUIConfirm() {
    this.unlock();
    this._playTone({ freq: 520, endFreq: 780, duration: 0.12, type: "sine", gain: 0.16 });
  }

  playUICancel() {
    this.unlock();
    this._playTone({ freq: 380, endFreq: 240, duration: 0.13, type: "triangle", gain: 0.14 });
  }

  playJump(isDouble = false) {
    this._playTone({
      freq: isDouble ? 340 : 240,
      endFreq: isDouble ? 680 : 520,
      duration: 0.16,
      type: "sine",
      gain: 0.18
    });
  }

  playLand() {
    this._playTone({ freq: 145, endFreq: 65, duration: 0.11, type: "triangle", gain: 0.18 });
  }

  playFootstep(running = false) {
    const now = performance.now();
    const minGap = running ? 175 : 250;
    if (now - this._lastStepSound < minGap) return;
    this._lastStepSound = now;
    const base = this.activeDimension === Dimension.LIGHT ? 210 : 150;
    this._playTone({
      freq: base + (Math.random() * 24 - 12),
      endFreq: base * 0.65,
      duration: 0.055,
      type: "triangle",
      gain: 0.055
    });
  }

  playShift(toDimension) {
    if (toDimension === Dimension.SHADOW) {
      this._playTone({ freq: 587.33, duration: 0.14, type: "triangle", gain: 0.18, reverb: 0.4 });
      this._playTone({ freq: 349.23, endFreq: 293.66, duration: 0.26, type: "sine", gain: 0.22, delay: 0.07, reverb: 0.5 });
      this._playTone({ freq: 73.42, duration: 0.3, type: "sine", gain: 0.22, reverb: 0.2 });
    } else {
      this._playTone({ freq: 392.0, duration: 0.14, type: "sine", gain: 0.18, reverb: 0.4 });
      this._playTone({ freq: 659.25, endFreq: 783.99, duration: 0.26, type: "sine", gain: 0.22, delay: 0.07, reverb: 0.5 });
      this._playTone({ freq: 98.0, duration: 0.3, type: "sine", gain: 0.18, reverb: 0.2 });
    }
  }

  playShiftRejected() {
    this._playTone({ freq: 170, endFreq: 130, duration: 0.14, type: "sawtooth", gain: 0.13 });
    this._playTone({ freq: 140, endFreq: 110, duration: 0.14, type: "sawtooth", gain: 0.11, delay: 0.08 });
  }

  playCrystal() {
    this._playTone({ freq: 783.99, duration: 0.12, type: "sine", gain: 0.18, reverb: 0.3 });
    this._playTone({ freq: 1046.5, duration: 0.18, type: "sine", gain: 0.2, delay: 0.06, reverb: 0.35 });
    this._playTone({ freq: 1318.5, duration: 0.25, type: "triangle", gain: 0.14, delay: 0.12, reverb: 0.4 });
  }

  playCheckpoint() {
    this._playTone({ freq: 440, duration: 0.18, type: "triangle", gain: 0.16, reverb: 0.35 });
    this._playTone({ freq: 554.37, duration: 0.2, type: "sine", gain: 0.16, delay: 0.09, reverb: 0.35 });
    this._playTone({ freq: 659.25, duration: 0.3, type: "sine", gain: 0.18, delay: 0.18, reverb: 0.4 });
  }

  playSwitch() {
    this._playTone({ freq: 330, duration: 0.12, type: "triangle", gain: 0.18 });
    this._playTone({ freq: 493.88, duration: 0.22, type: "sine", gain: 0.2, delay: 0.08 });
  }

  playPortalActivate() {
    this._playTone({ freq: 392.0, duration: 0.22, type: "sine", gain: 0.18, reverb: 0.4 });
    this._playTone({ freq: 587.33, duration: 0.26, type: "sine", gain: 0.2, delay: 0.09, reverb: 0.45 });
    this._playTone({ freq: 783.99, duration: 0.38, type: "triangle", gain: 0.2, delay: 0.18, reverb: 0.5 });
  }

  playHazardWarn() {
    const now = performance.now();
    if (now - this._lastWarnSound < 280) return;
    this._lastWarnSound = now;
    this._playTone({ freq: 660, duration: 0.07, type: "sine", gain: 0.07 });
  }

  playEnemyDetect() {
    this._playTone({ freq: 420, endFreq: 680, duration: 0.14, type: "triangle", gain: 0.15 });
  }

  playEnemyAttack() {
    this._playTone({ freq: 290, endFreq: 110, duration: 0.22, type: "sawtooth", gain: 0.17, reverb: 0.15 });
  }

  playEnemyDefeat() {
    this._playTone({ freq: 330, endFreq: 660, duration: 0.16, type: "triangle", gain: 0.18, reverb: 0.3 });
    this._playTone({ freq: 880, duration: 0.22, type: "sine", gain: 0.16, delay: 0.08, reverb: 0.35 });
  }

  playStomp() {
    this._playTone({ freq: 170, endFreq: 52, duration: 0.14, type: "triangle", gain: 0.24 });
    this._playTone({ freq: 620, endFreq: 930, duration: 0.1, type: "square", gain: 0.06, delay: 0.02 });
  }

  playHurt() {
    this._playTone({ freq: 220, endFreq: 80, duration: 0.25, type: "sawtooth", gain: 0.2, reverb: 0.18 });
    this._playTone({ freq: 90, endFreq: 45, duration: 0.2, type: "sine", gain: 0.22 });
  }

  playPlayerDefeat() {
    this._playTone({ freq: 240, endFreq: 140, duration: 0.24, type: "sawtooth", gain: 0.2, reverb: 0.3 });
    this._playTone({ freq: 140, endFreq: 60, duration: 0.42, type: "triangle", gain: 0.22, delay: 0.16, reverb: 0.35 });
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._playTone({
        freq: f,
        duration: 0.35,
        type: "sine",
        gain: 0.2,
        delay: idx * 0.11,
        reverb: 0.5
      });
    });
  }

  dispose() {
    if (this._arpTimer) {
      clearInterval(this._arpTimer);
      this._arpTimer = null;
    }
    this._musicRunning = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
