/* Äänet syntetisoidaan Web Audiolla: loisteputkien surina, nauhan suhina, askeleet, hengitys, sydämenlyönnit,
   olentojen äänet (Varjon jyminä, Kuulijan naksutus ja kirkaisu, Mallinukken raahautuminen),
   uloskäynnin radiosta kuuluva soittorasiamelodia sekä satunnaiset kaukaiset äänet. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  // Uloskäynnin melodia puolisävelaskelina (null = tauko).
  const MELODY = [0, 3, 7, 12, 10, 7, 3, 5, 3, 0, -2, 0, null, null];

  G.Sound = {
    ctx: null,

    init() {
      if (this.ctx) { this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.ratio.value = 6;
      this.comp.connect(c.destination);
      this.master = c.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.comp);

      const len = c.sampleRate * 2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.distCurve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; this.distCurve[i] = Math.tanh(x * 6); }

      // Kaikuväylä: tyhjien käytävien kaiku.
      this.echo = c.createGain();
      this.echo.gain.value = 0.5;
      const dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
      dl.delayTime.value = 0.19;
      fb.gain.value = 0.42;
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      this.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.master);

      this._hum();
      this._hiss();
      this._drone();
      this._scrape();
      this._beacon();
      this.next = { amb: 14 + Math.random() * 14, heart: 0, vstep: 0, breath: 0, note: 0 };
      this.noteIdx = 0;
    },

    pause() { if (this.ctx) this.ctx.suspend(); },

    _panner(pan) {
      const c = this.ctx;
      if (!c.createStereoPanner) return null;
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan || 0));
      return p;
    },

    _out(pan, echo, dest) {
      const c = this.ctx, g = c.createGain();
      let tail = g;
      if (pan) { const p = this._panner(pan); if (p) { g.connect(p); tail = p; } }
      tail.connect(dest || this.master);
      if (echo) { const s = c.createGain(); s.gain.value = echo; tail.connect(s); s.connect(this.echo); }
      return g;
    },

    _env(g, t, a, peak, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    },

    _noise(o) {
      const c = this.ctx, t = c.currentTime + (o.delay || 0);
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      src.playbackRate.value = o.rate || 1;
      const f = c.createBiquadFilter();
      f.type = o.type || 'lowpass';
      f.frequency.value = o.freq || 1000;
      f.Q.value = o.q || 0.7;
      const g = this._out(o.pan, o.echo, o.dest);
      this._env(g, t, o.attack || 0.005, o.gain, o.dur);
      src.connect(f).connect(g);
      src.start(t, Math.random() * 1.5);
      src.stop(t + o.dur + 0.05);
    },

    _tone(o) {
      const c = this.ctx, t = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t);
      if (o.end) osc.frequency.exponentialRampToValueAtTime(o.end, t + o.dur);
      const g = this._out(o.pan, o.echo, o.dest);
      this._env(g, t, o.attack || 0.005, o.gain, o.dur);
      let node = osc;
      if (o.shaper) { const ws = c.createWaveShaper(); ws.curve = this.distCurve; osc.connect(ws); node = ws; }
      node.connect(g);
      osc.start(t);
      osc.stop(t + o.dur + 0.05);
      return osc;
    },

    _loopNoise(type, freq, q) {
      const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter();
      n.buffer = this.noiseBuf;
      n.loop = true;
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      n.connect(f);
      n.start();
      return f;
    },

    // Loisteputkien 60 Hz surina ja korkea sirinä.
    _hum() {
      const c = this.ctx;
      this.humGain = c.createGain();
      this.humGain.gain.value = 0;
      this.humGain.connect(this.master);
      const o1 = c.createOscillator(), g1 = c.createGain();
      o1.frequency.value = 60;
      g1.gain.value = 0.05;
      o1.connect(g1).connect(this.humGain);
      const o2 = c.createOscillator(), f2 = c.createBiquadFilter(), g2 = c.createGain();
      o2.type = 'sawtooth';
      o2.frequency.value = 120;
      f2.type = 'lowpass';
      f2.frequency.value = 380;
      g2.gain.value = 0.03;
      o2.connect(f2).connect(g2).connect(this.humGain);
      const g3 = c.createGain();
      g3.gain.value = 0.012;
      this._loopNoise('bandpass', 5200, 2).connect(g3).connect(this.humGain);
      o1.start(); o2.start();
    },

    // VHS-nauhan suhina.
    _hiss() {
      this.hissGain = this.ctx.createGain();
      this.hissGain.gain.value = 0.008;
      this._loopNoise('highpass', 7000, 0.7).connect(this.hissGain).connect(this.master);
    },

    // Varjon matala jyminä ja korkea vinkuna.
    _drone() {
      const c = this.ctx;
      this.dPan = this._panner(0);
      const out = this.dPan || this.master;
      if (this.dPan) this.dPan.connect(this.master);
      this.droneGain = c.createGain();
      this.droneGain.gain.value = 0;
      this.droneGain.connect(out);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 170;
      lp.connect(this.droneGain);
      for (const f of [38, 39.7, 57.3]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(lp);
        o.start();
      }
      this.whineGain = c.createGain();
      this.whineGain.gain.value = 0;
      this.whineGain.connect(out);
      const w = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
      w.frequency.value = 1320;
      lfo.frequency.value = 5.3;
      lg.gain.value = 18;
      lfo.connect(lg).connect(w.frequency);
      w.connect(this.whineGain);
      w.start(); lfo.start();
    },

    // Mallinukken raahautuminen lattiaa pitkin.
    _scrape() {
      const c = this.ctx;
      this.sPan = this._panner(0);
      const out = this.sPan || this.master;
      if (this.sPan) this.sPan.connect(this.master);
      this.scrapeGain = c.createGain();
      this.scrapeGain.gain.value = 0;
      this.scrapeGain.connect(out);
      this._loopNoise('bandpass', 650, 1.4).connect(this.scrapeGain);
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = 72;
      g.gain.value = 0.25;
      o.connect(g).connect(this.scrapeGain);
      o.start();
    },

    // Uloskäynnin luona soiva vanha radio: soittorasiamelodia, vaimea kaukaa ja seinien takaa.
    _beacon() {
      const c = this.ctx;
      this.bGain = c.createGain();
      this.bGain.gain.value = 0;
      this.bFilt = c.createBiquadFilter();
      this.bFilt.type = 'lowpass';
      this.bFilt.frequency.value = 800;
      this.bPan = this._panner(0);
      this.bGain.connect(this.bFilt);
      if (this.bPan) { this.bFilt.connect(this.bPan); this.bPan.connect(this.master); } else this.bFilt.connect(this.master);
      const send = c.createGain();
      send.gain.value = 0.6;
      this.bFilt.connect(send);
      send.connect(this.echo);
    },

    update(dt, s) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.humGain.gain.setTargetAtTime(s.hum, now, 0.06);
      this.hissGain.gain.setTargetAtTime(s.hiss, now, 0.1);
      this.droneGain.gain.setTargetAtTime(s.drone * s.drone * 0.55, now, 0.3);
      this.whineGain.gain.setTargetAtTime(s.whine * 0.035, now, 0.3);
      if (this.dPan) this.dPan.pan.setTargetAtTime(s.dronePan * 0.8, now, 0.1);
      const sc = s.scrape > 0 ? s.scrape * (0.7 + 0.3 * Math.random()) : 0;
      this.scrapeGain.gain.setTargetAtTime(sc * 0.4, now, 0.05);
      if (this.sPan) this.sPan.pan.setTargetAtTime(s.scrapePan * 0.8, now, 0.1);

      const b = s.beacon;
      this.bGain.gain.setTargetAtTime(b ? b.v : 0, now, 0.2);
      if (b) {
        this.bFilt.frequency.setTargetAtTime(500 + 3500 * b.bright, now, 0.2);
        if (this.bPan) this.bPan.pan.setTargetAtTime(b.pan * 0.85, now, 0.2);
      }
      if (!s.playing) return;

      // radion melodia
      this.next.note -= dt;
      if (b && this.next.note <= 0) {
        const n = MELODY[this.noteIdx % MELODY.length];
        this.noteIdx++;
        if (n !== null) {
          const f = 523.25 * Math.pow(2, (n + (Math.random() - 0.5) * 0.25) / 12);
          this._tone({ freq: f, dur: 0.9, type: 'triangle', gain: 0.5, dest: this.bGain });
          this._tone({ freq: f * 2.01, dur: 0.5, gain: 0.12, dest: this.bGain });
        }
        this.next.note = 0.36;
      }

      this.next.heart -= dt;
      if (s.fear > 0.05 && this.next.heart <= 0) {
        this.heartbeat(0.3 + s.fear * 0.5);
        this.next.heart = 1.05 - s.fear * 0.6;
      }
      this.next.vstep -= dt;
      if (s.vStep && this.next.vstep <= 0) {
        this.thump(Math.max(0, 1 - s.vStep.dist / 28), s.vStep.pan);
        this.next.vstep = 0.36 + Math.random() * 0.14;
      }
      this.next.breath -= dt;
      if (s.stamina < 0.45 && this.next.breath <= 0) {
        this.breath(0.5 - s.stamina);
        this.next.breath = 0.55 + s.stamina * 0.8;
      }
      this.next.amb -= dt;
      if (this.next.amb <= 0) {
        this.ambient();
        this.next.amb = 18 + Math.random() * 30;
      }
    },

    step(run, sneak) {
      if (!this.ctx) return;
      if (sneak) { this._noise({ dur: 0.08, type: 'lowpass', freq: 250, gain: 0.04 }); return; }
      this._noise({ dur: run ? 0.12 : 0.1, type: 'lowpass', freq: run ? 520 : 380, gain: run ? 0.26 : 0.17, echo: 0.15 });
      this._tone({ freq: 90, end: 60, dur: 0.07, gain: run ? 0.12 : 0.07 });
    },

    heartbeat(v) {
      this._tone({ freq: 58, end: 40, dur: 0.16, gain: v });
      this._tone({ freq: 55, end: 38, dur: 0.16, gain: v * 0.7, delay: 0.27 });
    },

    thump(v, pan) {
      if (v <= 0.01) return;
      this._tone({ freq: 70, end: 42, dur: 0.22, gain: v * 0.55, pan, echo: 0.5 });
      this._noise({ dur: 0.16, type: 'lowpass', freq: 200, gain: v * 0.45, pan, echo: 0.5 });
    },

    breath(v) {
      this._noise({ dur: 0.5, type: 'bandpass', freq: 1100, q: 0.8, gain: v * 0.28, attack: 0.22 });
      this._noise({ dur: 0.45, type: 'bandpass', freq: 800, q: 0.8, gain: v * 0.22, attack: 0.18, delay: 0.55 });
    },

    click() {
      if (!this.ctx) return;
      this._noise({ dur: 0.03, type: 'highpass', freq: 2500, gain: 0.25 });
      this._tone({ freq: 1900, dur: 0.02, type: 'square', gain: 0.04 });
    },

    // Kuulijan naksutus (kaikuluotausta). Kuuluu noin 30 metriin.
    creatureClick(dist, pan, fast) {
      if (!this.ctx || dist > 30) return;
      const v = Math.pow(1 - dist / 30, 1.5), n = fast ? 4 : 2 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) {
        this._noise({ dur: 0.03, type: 'bandpass', freq: 2800 + Math.random() * 900, q: 7, gain: v * 0.9, pan, echo: 0.35, delay: i * (fast ? 0.05 : 0.08) });
      }
    },

    // Kuulijan kirkaisu, kun se kuulee sinut.
    screech(dist, pan) {
      if (!this.ctx) return;
      const v = Math.max(0.15, 1 - dist / 30);
      this._tone({ freq: 900, end: 1700, dur: 0.6, type: 'sawtooth', gain: v * 0.12, attack: 0.02, pan, echo: 0.7, shaper: true });
      this._noise({ dur: 0.6, type: 'bandpass', freq: 2600, q: 2, gain: v * 0.3, attack: 0.02, pan, echo: 0.7 });
    },

    // Kun Mallinukke huomataan yllättäen lähellä.
    thunk() {
      if (!this.ctx) return;
      this._tone({ freq: 55, end: 35, dur: 0.9, type: 'sawtooth', gain: 0.35, attack: 0.005, shaper: true });
      for (const f of [466, 494, 988]) this._tone({ freq: f, dur: 1.6, gain: 0.05, attack: 0.01, echo: 0.5 });
    },

    // Satunnaisia kaukaisia ääniä: koputuksia, natinaa, askelia, sähköpamaus.
    ambient() {
      const pan = Math.random() * 2 - 1, kind = (Math.random() * 4) | 0;
      if (kind === 0) {
        for (let i = 0; i < 3; i++) {
          this._tone({ freq: 95, end: 60, dur: 0.15, gain: 0.12, pan, echo: 0.8, delay: i * 0.33 });
          this._noise({ dur: 0.08, type: 'lowpass', freq: 600, gain: 0.08, pan, echo: 0.8, delay: i * 0.33 });
        }
      } else if (kind === 1) {
        this._tone({ freq: 310, end: 205, dur: 1.4, type: 'triangle', gain: 0.03, attack: 0.3, pan, echo: 0.9 });
      } else if (kind === 2) {
        for (let i = 0; i < 5; i++) this._noise({ dur: 0.12, type: 'lowpass', freq: 260, gain: 0.07, pan, echo: 0.9, delay: i * 0.55 });
      } else {
        this._noise({ dur: 0.05, type: 'highpass', freq: 1500, gain: 0.18, pan, echo: 0.6 });
        this._tone({ freq: 120, dur: 0.6, type: 'sawtooth', gain: 0.04, pan, echo: 0.4, delay: 0.04 });
      }
    },

    // Kun tarkkaileva Varjo huomataan.
    sting() {
      if (!this.ctx) return;
      for (const f of [622, 659, 1244, 1318]) this._tone({ freq: f, dur: 2.4, gain: 0.06, attack: 0.02, echo: 0.5 });
      this._noise({ dur: 0.7, type: 'highpass', freq: 2000, gain: 0.22, attack: 0.5 });
      this._tone({ freq: 45, end: 30, dur: 1.4, type: 'sawtooth', gain: 0.25, attack: 0.02, shaper: true });
    },

    // Kaukainen ulvonta, kun Varjo aloittaa jahdin.
    howl(pan) {
      if (!this.ctx) return;
      const o = this._tone({ freq: 420, end: 250, dur: 2.2, type: 'sawtooth', gain: 0.07, attack: 0.25, pan, echo: 1.2 });
      const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      lfo.frequency.value = 6;
      lg.gain.value = 14;
      lfo.connect(lg).connect(o.frequency);
      lfo.start();
      lfo.stop(this.ctx.currentTime + 2.3);
      this._tone({ freq: 210, end: 120, dur: 2.0, type: 'triangle', gain: 0.05, attack: 0.3, pan, echo: 1.2 });
    },

    jumpscare() {
      if (!this.ctx) return;
      this.ctx.resume();
      this._noise({ dur: 1.2, type: 'highpass', freq: 300, gain: 0.55, attack: 0.01 });
      this._tone({ freq: 180, end: 900, dur: 0.9, type: 'sawtooth', gain: 0.35, attack: 0.01, shaper: true });
      this._tone({ freq: 233, end: 1210, dur: 1.0, type: 'square', gain: 0.2, attack: 0.01, shaper: true });
      this._tone({ freq: 60, end: 30, dur: 1.2, gain: 0.6 });
    },

    staticBurst() {
      if (!this.ctx) return;
      this._noise({ dur: 1.1, type: 'highpass', freq: 900, gain: 0.3, attack: 0.01 });
    },

    // Oven läpi seuraavalle tasolle.
    levelUp() {
      if (!this.ctx) return;
      this.ctx.resume();
      [261.6, 329.6, 392, 523.3].forEach((f, i) => this._tone({ freq: f, dur: 3.0, gain: 0.07, attack: 0.8, delay: i * 0.08, echo: 0.4 }));
      this._noise({ dur: 1.5, type: 'bandpass', freq: 400, q: 0.6, gain: 0.12, attack: 0.6 });
    },
  };
})();
