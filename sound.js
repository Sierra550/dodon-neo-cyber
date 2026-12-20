// ==========================================
// 1. PROCEDURAL HEAVY-METAL & BEAM AUDIO ENGINE
// ==========================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.noiseBuffer = null;
    this.laserOsc = null;
    this.laserSub = null;
    this.laserGain = null;
  }
  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.34;
    this.master.connect(this.ctx.destination);

    const len = this.ctx.sampleRate * 2.0;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
    }

    // Continuous thick beam hum synthesizer
    this.laserOsc = this.ctx.createOscillator();
    this.laserSub = this.ctx.createOscillator();
    this.laserGain = this.ctx.createGain();
    this.laserOsc.type = 'sawtooth';
    this.laserSub.type = 'sine';
    this.laserOsc.frequency.value = 110;
    this.laserSub.frequency.value = 55;
    this.laserGain.gain.value = 0.0001;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 580;

    this.laserOsc.connect(filter);
    this.laserSub.connect(filter);
    filter.connect(this.laserGain);
    this.laserGain.connect(this.master);
    this.laserOsc.start();
    this.laserSub.start();
  }
  unlock() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  toggle() {
    this.unlock();
    this.enabled = !this.enabled;
    if (!this.enabled && this.laserGain && this.ctx) {
      this.laserGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
    }
    return this.enabled;
  }
  setLaserBeam(active, auraActive = false) {
    if (!this.ctx || !this.laserGain) return;
    const t = this.ctx.currentTime;
    if (!this.enabled || !active) {
      this.laserGain.gain.setTargetAtTime(0.0001, t, 0.03);
    } else {
      this.laserOsc.frequency.setTargetAtTime(auraActive ? 148 : 112, t, 0.04);
      this.laserSub.frequency.setTargetAtTime(auraActive ? 74 : 56, t, 0.04);
      this.laserGain.gain.setTargetAtTime(auraActive ? 0.24 : 0.16, t, 0.03);
    }
  }
  playShot() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(270 + Math.random() * 45, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.055);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.06);
  }
  playHit(armor = false) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = armor ? 'square' : 'sine';
    osc.frequency.setValueAtTime(armor ? 940 : 190, t);
    osc.frequency.exponentialRampToValueAtTime(armor ? 380 : 48, t + 0.045);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.05);
  }
  playExplosion(size = 1.0) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = Math.min(1.8, 0.35 + size * 0.45);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(640 + size * 180, t);
    filter.frequency.exponentialRampToValueAtTime(35, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.72, 0.26 * size), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t, Math.random() * 0.5, dur);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(112, t);
    sub.frequency.exponentialRampToValueAtTime(22, t + dur * 0.85);
    subGain.gain.setValueAtTime(Math.min(0.65, 0.32 * size), t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.85);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(t);
    sub.stop(t + dur * 0.9);
  }
  playBomb() {
    if (!this.enabled || !this.ctx) return;
    this.playExplosion(2.8);
  }
  playWarning() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = t + i * 0.24;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720, start);
      osc.frequency.linearRampToValueAtTime(410, start + 0.17);
      g.gain.setValueAtTime(0.16, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(g);
      g.connect(this.master);
      osc.start(start);
      osc.stop(start + 0.19);
    }
  }
}

const sfx = new SoundEngine();
