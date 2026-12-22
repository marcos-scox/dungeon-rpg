/**
 * Efeitos sonoros e música ambiente gerados em tempo real pela Web Audio API (sem arquivos de áudio).
 */
import { chance, pick } from '../core/utils.js';

export class Sound {
  constructor() { this.ctx = null; this.sfxOn = true; this.musicOn = true; this.last = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.55; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.sfxOn ? 1 : 0; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.musicOn ? 0.2 : 0; this.mus.connect(this.master);
    const len = c.sampleRate; const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    this.startMusic();
  }
  setSfx(on) { this.sfxOn = on; if (this.sfx) this.sfx.gain.value = on ? 1 : 0; }
  setMusic(on) { this.musicOn = on; if (this.mus) this.mus.gain.setTargetAtTime(on ? 0.2 : 0, this.ctx.currentTime, 0.3); }
  tone(freq, dur, type, vol, slide, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.03);
  }
  noise(dur, vol, freq, type, slide, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1000, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }
  play(name) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = performance.now(); if (this.last[name] && now - this.last[name] < 45) return; this.last[name] = now;
    switch (name) {
      case 'swing': this.noise(0.13, 0.22, 2600, 'bandpass', 700); break;
      case 'heavy': this.noise(0.25, 0.32, 1600, 'bandpass', 300); this.tone(110, 0.22, 'sawtooth', 0.12, 50); break;
      case 'hit': this.tone(190, 0.08, 'square', 0.12, 90); this.noise(0.07, 0.18, 1900); break;
      case 'crit': this.tone(560, 0.1, 'square', 0.1, 200); this.noise(0.12, 0.24, 3200); break;
      case 'arrow': this.noise(0.14, 0.16, 4200, 'highpass', 1800); this.tone(950, 0.07, 'triangle', 0.04, 500); break;
      case 'bolt': this.tone(720, 0.17, 'sine', 0.11, 300); this.tone(1150, 0.11, 'triangle', 0.05, 600); break;
      case 'fire': this.noise(0.4, 0.28, 900, 'lowpass', 220); this.tone(130, 0.3, 'sawtooth', 0.07, 60); break;
      case 'explode': this.noise(0.55, 0.42, 1300, 'lowpass', 70); this.tone(85, 0.45, 'sine', 0.3, 30); break;
      case 'ice': this.tone(1400, 0.32, 'sine', 0.08, 2300); this.noise(0.38, 0.15, 5200, 'highpass'); this.tone(700, 0.25, 'triangle', 0.05, 1600, 0.05); break;
      case 'zap': for (let i = 0; i < 4; i++) this.noise(0.05, 0.24, 2600 + Math.random() * 3500, 'bandpass', null, i * 0.04); this.tone(60, 0.22, 'sawtooth', 0.1); break;
      case 'quake': this.noise(0.75, 0.45, 320, 'lowpass', 40); this.tone(52, 0.6, 'sine', 0.35, 25); break;
      case 'dash': this.noise(0.22, 0.2, 900, 'bandpass', 3200); break;
      case 'dodge': this.noise(0.16, 0.12, 2200, 'bandpass', 800); break;
      case 'shield': this.tone(260, 0.18, 'square', 0.1, 140); this.noise(0.2, 0.25, 1400, 'bandpass', 500); this.tone(520, 0.3, 'triangle', 0.06, null, 0.05); break;
      case 'heal': [330, 440, 554, 660].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.08, null, i * 0.07)); break;
      case 'wind': this.noise(0.5, 0.18, 1800, 'bandpass', 4200); this.tone(880, 0.3, 'sine', 0.04, 1500); break;
      case 'stone': this.noise(0.45, 0.35, 380, 'lowpass', 90); this.tone(70, 0.4, 'square', 0.08, 45); break;
      case 'roar': this.tone(110, 0.6, 'sawtooth', 0.16, 70); this.noise(0.5, 0.25, 700, 'bandpass', 250); this.tone(165, 0.5, 'sawtooth', 0.08, 90, 0.05); break;
      case 'hurt': this.tone(150, 0.2, 'sawtooth', 0.16, 60); this.noise(0.1, 0.12, 800); break;
      case 'enemyDie': this.tone(320, 0.24, 'square', 0.08, 60); this.noise(0.2, 0.14, 900); break;
      case 'coin': this.tone(1320, 0.07, 'square', 0.05); this.tone(1760, 0.12, 'square', 0.05, null, 0.06); break;
      case 'pickup': this.tone(620, 0.08, 'triangle', 0.12); this.tone(930, 0.1, 'triangle', 0.12, null, 0.07); break;
      case 'rare': [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, null, i * 0.06)); break;
      case 'chest': this.tone(200, 0.15, 'sawtooth', 0.08, 120); [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.09, null, 0.12 + i * 0.07)); break;
      case 'door': this.tone(95, 0.35, 'sawtooth', 0.06, 70); this.noise(0.3, 0.1, 500); break;
      case 'locked': this.tone(70, 0.5, 'square', 0.1, 50); this.noise(0.3, 0.2, 400); break;
      case 'levelup': [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.38, 'triangle', 0.12, null, i * 0.08)); break;
      case 'potion': this.tone(400, 0.3, 'sine', 0.12, 900); this.tone(600, 0.2, 'sine', 0.06, 1200, 0.1); break;
      case 'stairs': [300, 250, 200, 150].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.1, null, i * 0.1)); break;
      case 'boss': this.tone(70, 1.2, 'sawtooth', 0.22, 40); this.noise(1.0, 0.3, 420, 'lowpass', 100); break;
      case 'bossDie': this.tone(140, 1.6, 'sawtooth', 0.2, 30); this.noise(1.4, 0.35, 1200, 'lowpass', 60); [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.1, null, 0.5 + i * 0.12)); break;
      case 'death': [300, 240, 180, 120].forEach((f, i) => this.tone(f, 0.45, 'sawtooth', 0.12, f * 0.7, i * 0.18)); break;
      case 'click': this.tone(820, 0.04, 'square', 0.04); break;
      case 'error': this.tone(150, 0.15, 'square', 0.08); break;
      case 'equip': this.noise(0.08, 0.2, 2500, 'bandpass'); this.tone(500, 0.06, 'square', 0.05); break;
      case 'eshot': this.tone(420, 0.12, 'triangle', 0.06, 200); break;
      case 'summon': this.tone(200, 0.5, 'sine', 0.12, 600); this.noise(0.5, 0.12, 2000, 'bandpass', 400); break;
      case 'teleport': this.tone(300, 0.35, 'sine', 0.1, 1200); this.noise(0.3, 0.1, 3000, 'highpass'); break;
      case 'soul': this.tone(520, 0.45, 'sine', 0.09, 210); this.tone(784, 0.5, 'sine', 0.05, 330, 0.06); this.noise(0.4, 0.07, 2600, 'bandpass', 700); break;
      case 'rune': [440, 660, 990].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.09, f * 1.5, i * 0.05)); break;
      case 'anvil': this.tone(1480, 0.35, 'triangle', 0.13, 1390); this.tone(2210, 0.22, 'sine', 0.07); this.noise(0.06, 0.25, 3800, 'highpass'); break;
      case 'totem': [98, 98, 131].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.26, 60, i * 0.13)); this.noise(0.3, 0.08, 500); break;
      case 'gravity': this.tone(60, 0.8, 'sine', 0.26, 190); this.tone(240, 0.8, 'triangle', 0.06, 40); break;
      case 'chains': for (let i = 0; i < 5; i++) { this.noise(0.05, 0.2, 4200 + i * 300, 'bandpass', null, i * 0.045); this.tone(1700 - i * 130, 0.05, 'square', 0.03, null, i * 0.045); } break;
      case 'meteor': this.tone(700, 0.9, 'sawtooth', 0.08, 60); this.noise(0.9, 0.24, 2400, 'bandpass', 160); break;
      case 'thunder': this.noise(0.1, 0.4, 5200, 'bandpass', 900); this.noise(0.8, 0.36, 480, 'lowpass', 50, 0.06); this.tone(70, 0.6, 'sine', 0.2, 32, 0.05); break;
      case 'raven': for (let i = 0; i < 3; i++) { this.tone(760 - i * 60, 0.13, 'sawtooth', 0.07, 430, i * 0.15); this.noise(0.1, 0.1, 1800, 'bandpass', 900, i * 0.15); } break;
      case 'horn': this.tone(147, 0.75, 'sawtooth', 0.13, 151); this.tone(220, 0.7, 'sawtooth', 0.08, 224, 0.06); this.tone(294, 0.5, 'triangle', 0.07, null, 0.16); break;
      case 'counter': this.tone(1900, 0.18, 'square', 0.08, 900); this.noise(0.12, 0.3, 4500, 'bandpass', 1500); this.tone(210, 0.2, 'sawtooth', 0.12, 80, 0.05); break;
      case 'ultimate': [131, 196, 262, 392].forEach((f, i) => this.tone(f, 0.7, 'sawtooth', 0.09, f * 1.5, i * 0.05)); this.noise(0.6, 0.2, 500, 'bandpass', 3200); break;
      case 'relic': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.1, null, i * 0.09)); break;
      case 'buy': this.tone(880, 0.06, 'square', 0.05); this.tone(1320, 0.1, 'square', 0.05, null, 0.05); break;
    }
  }
  startMusic() {
    const c = this.ctx;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 360; f.Q.value = 3; f.connect(this.mus);
    [[55, 'sawtooth', 0.2], [55.35, 'sawtooth', 0.2], [82.4, 'triangle', 0.16], [110.7, 'sine', 0.06]].forEach(([fr, ty, v]) => {
      const o = c.createOscillator(); o.type = ty; o.frequency.value = fr; const g = c.createGain(); g.gain.value = v; o.connect(g); g.connect(f); o.start();
    });
    const lfo = c.createOscillator(); lfo.frequency.value = 0.05; const lg = c.createGain(); lg.gain.value = 200; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    const scale = [220, 246.9, 261.6, 329.6, 349.2, 440, 493.9, 523.3];
    this.bellTimer = setInterval(() => { if (!this.musicOn || !this.ctx || c.state !== 'running') return; if (chance(0.7)) this.bell(pick(scale) * (chance(0.3) ? 0.5 : 1)); }, 3200);
  }
  bell(fr) {
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = fr * 2.76;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    const g2 = c.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.mus);
    o.start(t); o2.start(t); o.stop(t + 3.6); o2.stop(t + 3.6);
  }
}
