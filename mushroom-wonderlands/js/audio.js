'use strict';
// ============================================================
//  Yksinkertaiset syntetisoidut ääniefektit (WebAudio)
// ============================================================
const SFX = {
  ctx: null, vol: 0.5,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
  },
  env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); },
  tone(type, f0, f1, dur, v) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g, t, 0.01, dur, v * this.vol);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, freq, v, q) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime, n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain(); this.env(g, t, 0.005, dur, v * this.vol);
    s.connect(f).connect(g).connect(c.destination); s.start(t);
  },
  play(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'break': this.noise(0.18, 700, 0.5, 0.8); break;
      case 'dig': this.noise(0.06, 900, 0.18, 1.2); break;
      case 'place': this.noise(0.08, 300, 0.45, 1.5); this.tone('sine', 140, 90, 0.08, 0.2); break;
      case 'hit': this.tone('square', 220, 90, 0.12, 0.18); this.noise(0.08, 1500, 0.2); break;
      case 'hurt': this.tone('sawtooth', 300, 110, 0.25, 0.22); break;
      case 'kill': this.tone('triangle', 500, 60, 0.35, 0.25); this.noise(0.2, 2000, 0.2); break;
      case 'boing': this.tone('sine', 180, 720, 0.3, 0.3); break;
      case 'hop': this.tone('sine', 300, 520, 0.12, 0.12); break;
      case 'tame': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone('triangle', f, f, 0.18, 0.22), i * 90)); break;
      case 'nope': this.tone('triangle', 330, 220, 0.2, 0.18); break;
      case 'pop': this.tone('sine', 600, 900, 0.07, 0.15); break;
      case 'eat': for (let i = 0; i < 3; i++) setTimeout(() => this.noise(0.07, 500, 0.3, 2), i * 110); break;
      case 'click': this.tone('square', 800, 600, 0.04, 0.08); break;
      case 'buzz': this.tone('sawtooth', 210, 190, 0.3, 0.05); break;
      case 'chitter': this.noise(0.15, 3200, 0.08, 4); break;
    }
  },
};
