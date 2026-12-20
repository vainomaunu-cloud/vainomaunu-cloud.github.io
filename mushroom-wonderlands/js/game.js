'use strict';
// ============================================================
//  Peli: silmukka, ohjaus, pelaaja, vuorovaikutus, tallennus
// ============================================================

const DAYLEN = 840;          // vuorokauden pituus sekunteina
const EYE = 0.74;            // silmien korkeus (ukkeli on 0.90 palikkaa)
const REACH = 4.5;

const TIPS = [
  'Heinää saa pelloilta! Riko kypsää vehnää tai heinäpaaleja.',
  'Heinäsirkat hyppivät päivisin tavallisessa metsässä.',
  'Anna heinäsirkalle heinää, niin siitä voi tulla ystäväsi!',
  'Ratsastaessa pidä välilyöntiä pohjassa ja päästä irti – hyppäät tosi korkealle!',
  'Ilmassa välilyönti saa heinäsirkan liitämään siivillään.',
  'Ötökät tulevat esiin öisin. Pimeässä jättipuumetsässä niitä on päivälläkin!',
  'Kahdesta herkkutatista saa sienikeittoa. Se parantaa haavat.',
  'Ötökänkuorista saa tehtyä tosi vahvan kuorimiekan.',
  'Kuokalla teet peltoa, ja siemenistä kasvaa uutta vehnää.',
  'Hehkusienistä ja kepeistä saa sienilyhtyjä.',
];

const G = {
  state: 'menu', meta: null, world: null, gen: null, player: null,
  mobs: [], particles: new Particles(), crops: [],
  worldTime: 0, time: 0, camMode: 0, keys: {}, mouse: { left: false, right: false, lp: false, rp: false },
  settings: { rd: 6, fov: 75, sens: 1, scale: 1, vol: 0.5 },
  env: { zenith: [0.3, 0.5, 0.9], horizon: [0.7, 0.8, 1], sunDir: [1, 0, 0], night: 0, sunset: 0, cloud: [1, 1, 1] },
  bw: [1, 0, 0], target: null, targetEnt: null, breakP: 0, breakKey: '', breakRep: 0, useRep: 0, attackCd: 0,
  lastSpace: 0, lastW: 0, sprintTap: false, spawnT: 0, saveT: 0, cropT: 0, regenT: 0, lastHurt: 0,
  villageSpawned: new Set(), loadList: [], lastPc: null, fps: 60, debug: false, locked: false, lockFailed: false,

  // ---------- käynnistys ----------
  init() {
    const data = buildTextures();
    initBlocks();
    R.init(document.getElementById('gl'));
    R.uploadTextures(data, TEXTURES.length);
    buildIcons();
    this.crackMeshes = [];
    for (let s = 0; s < 5; s++) {
      const buf = new Uint8Array(6 * 32); let o = 0;
      for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) {
        const cr = FCORN[f][c];
        buf[o] = cr[0]; buf[o + 1] = cr[1]; buf[o + 2] = cr[2]; buf[o + 3] = 63 << 2;
        buf[o + 4] = FUV[c][0]; buf[o + 5] = FUV[c][1]; buf[o + 6] = TEXIDX['crack' + s]; buf[o + 7] = 255; o += 8;
      }
      const m = R.makeVao(buf, o); m.quads = 6; this.crackMeshes.push(m);
    }
    try { Object.assign(this.settings, JSON.parse(Store.get('mw.settings') || '{}')); } catch (e) { }
    SFX.vol = this.settings.vol;
    this.bindInput();
    UI.init();
    requestAnimationFrame(t => this.frame(t));
  },
  saveSettings() { Store.set('mw.settings', JSON.stringify(this.settings)); SFX.vol = this.settings.vol; this.lastPc = null; },

  // ---------- maailman avaus ----------
  startWorld(meta) {
    this.meta = meta;
    this.mode = meta.mode;
    let data = null;
    try { data = JSON.parse(Store.get('mw.world.' + meta.id) || 'null'); } catch (e) { data = null; }
    this.gen = new WorldGen(meta.seed);
    this.world = new World(this.gen);
    this.mobs = []; this.particles.list = []; this.crops = []; this.villageSpawned = new Set();
    this.lastPc = null; this.loadList = [];
    const p = this.player = {
      x: 0.5, y: 80, z: 0.5, vx: 0, vy: 0, vz: 0, w: 0.3, h: 0.9, yaw: 0, pitch: 0,
      onGround: false, flying: false, hp: 20, maxHp: 20, inv: new Array(36).fill(null), sel: 0,
      dead: false, invulT: 0, fallStart: null, walk: 0, amp: 0, swing: 0, riding: null, spawn: null, sprint: false, sneak: false,
    };
    if (data) {
      this.world.importEdits(data.edits);
      this.worldTime = data.time || 0;
      const sp = data.player || {};
      Object.assign(p, { x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw || 0, pitch: sp.pitch || 0, hp: sp.hp || 20, sel: sp.sel || 0, flying: !!sp.flying, spawn: sp.spawn });
      if (sp.inv) p.inv = sp.inv.map(s => s ? { id: s[0], n: s[1] } : null);
      while (p.inv.length < 36) p.inv.push(null);
      this.crops = data.crops || [];
      for (const pd of data.pets || []) {
        const m = new Mob('hopper', pd.x, pd.y, pd.z);
        m.tamed = true; m.yaw = pd.yaw || 0; m.color = pd.color || 0; m.sitting = !!pd.sitting; m.hp = pd.hp || 24;
        this.mobs.push(m);
      }
      this.fresh = false;
    } else {
      this.worldTime = DAYLEN * 0.04;
      const s = this.findSpawn();
      p.x = s[0]; p.y = s[1]; p.z = s[2]; p.spawn = s.slice();
      p.yaw = s[3] || 0;
      if (this.mode === 'creative') {
        const start = [B.grass, B.planks, B.cap_pink, B.cap_blue, B.lamp, B.glass, B.hay_item, B.stem, B.cap_purple];
        start.forEach((id, i) => p.inv[i] = { id, n: itemDef(id).stack });
      } else {
        p.inv[0] = { id: B.hay_item, n: 3 };
      }
      this.fresh = true;
    }
    if (!p.spawn) p.spawn = [p.x, p.y, p.z];
    this.state = 'loading';
    this.camMode = 0;
    UI.show('loading');
    UI.updateHotbar(); UI.updateHealth();
  },
  findSpawn() {
    // etsi lähin sienikylä – siellä on heinää!
    for (let r = 0; r <= 3; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const v = this.gen.village(a, b);
      if (v) return [v.x + 2.5, v.h + 1, v.z + 2.5, Math.atan2(-(v.houses[0].x - v.x), -(v.houses[0].z - v.z))];
    }
    return [0.5, this.gen.height(0, 0) + 1, 0.5, 0];
  },

  // ---------- lohkojen lataus ----------
  updateChunks(budget) {
    const p = this.player, W = this.world, rd = this.settings.rd;
    const pcx = Math.floor(p.x) >> 4, pcz = Math.floor(p.z) >> 4;
    if (!this.lastPc || this.lastPc[0] !== pcx || this.lastPc[1] !== pcz) {
      this.lastPc = [pcx, pcz];
      const L = [];
      const r1 = rd + 1;
      for (let dx = -r1; dx <= r1; dx++) for (let dz = -r1; dz <= r1; dz++) {
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d <= r1 + 0.5) L.push([pcx + dx, pcz + dz, d]);
      }
      L.sort((a, b) => a[2] - b[2]);
      this.loadList = L;
      // pura kaukaiset
      for (const ch of [...W.chunks.values()]) {
        if (Math.max(Math.abs(ch.cx - pcx), Math.abs(ch.cz - pcz)) > rd + 3) { R.freeChunk(ch); W.chunks.delete(ch.key); }
      }
    }
    const t0 = performance.now();
    for (const ch of W.changed) { if (W.neighborsReady(ch)) { R.uploadChunk(ch, meshChunk(W, ch)); ch.dirty = false; } }
    W.changed.clear();
    for (const [cx, cz] of this.loadList) {
      if (!W.chunks.has(ckey(cx, cz))) {
        const ch = W.ensureChunk(cx, cz);
        if (ch.village) this.scanYoung(ch);
        if (performance.now() - t0 > budget * 0.55) break;
      }
    }
    for (const [cx, cz, d] of this.loadList) {
      if (d > rd + 0.5) break;
      const ch = W.chunks.get(ckey(cx, cz));
      if (ch && ch.dirty && W.neighborsReady(ch)) {
        R.uploadChunk(ch, meshChunk(W, ch)); ch.dirty = false;
        if (performance.now() - t0 > budget) break;
      }
    }
  },
  scanYoung(ch) {
    const b = ch.b;
    for (let i = 0; i < b.length; i++) if (b[i] === B.wheat_young) {
      const x = ch.cx * 16 + (i & 15), z = ch.cz * 16 + ((i >> 4) & 15), y = i >> 8;
      if (!this.crops.some(c => c.x === x && c.y === y && c.z === z)) this.crops.push({ x, y, z, t: this.worldTime + 40 + Math.random() * 120 });
    }
  },
  loadingProgress() {
    const p = this.player, pcx = Math.floor(p.x) >> 4, pcz = Math.floor(p.z) >> 4;
    let ok = 0, n = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { n++; const c = this.world.getChunk(pcx + dx, pcz + dz); if (c && !c.dirty) ok++; }
    return ok / n;
  },

  // ---------- pääsilmukka ----------
  frame(t) {
    requestAnimationFrame(tt => this.frame(tt));
    const now = t / 1000;
    let dt = this.lastT ? now - this.lastT : 0.016;
    this.lastT = now;
    dt = Math.min(dt, 0.05);
    this.fps = this.fps * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
    this.time += dt; R.time = this.time;
    if (this.state === 'menu') { UI.menuFrame(dt); return; }
    if (!this.world) return;
    if (this.state === 'loading') {
      this.updateChunks(40);
      const pr = this.loadingProgress();
      UI.setLoading(pr);
      if (pr >= 1) {
        const p = this.player;
        if (this.fresh) { const y = this.world.spawnY(p.x, p.z); if (y > 0) p.y = y; }
        unstuck(this.world, p);
        this.state = 'playing';
        UI.show('hud');
        UI.toast(this.fresh ? (this.mode === 'creative' ? 'Luova tila: lennä tuplapainamalla välilyöntiä!' : 'Tervetuloa sienikylään! Etsi heinää pelloilta.') : 'Tervetuloa takaisin!');
        this.computeEnv(0);
      }
      this.render(dt);
      return;
    }
    const paused = this.state !== 'playing';
    this.updateChunks(paused ? 6 : 8);
    if (!paused) this.tick(dt);
    this.computeEnv(dt);
    this.render(dt);
    UI.hudFrame(dt);
  },
  tick(dt) {
    const p = this.player;
    this.worldTime += dt;
    this.attackCd -= dt; this.breakRep -= dt; this.useRep -= dt; p.invulT -= dt;
    this.updateLook(dt);
    this.updatePlayer(dt);
    this.updateInteract(dt);
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.dead) { this.mobs.splice(i, 1); continue; }
      if (!this.world.isLoaded(m.x, m.z) || !this.world.isLoaded(m.x + 16, m.z) || !this.world.isLoaded(m.x - 16, m.z)) continue;
      this.updateMob(m, dt);
    }
    this.particles.update(this.world, dt);
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = 0.5; this.spawnTick(); }
    this.cropT -= dt;
    if (this.cropT <= 0) { this.cropT = 2; this.growCrops(); }
    // terveyden palautuminen
    if (this.mode === 'survival' && !p.dead && p.hp < p.maxHp && this.time - this.lastHurt > 5) {
      this.regenT -= dt;
      if (this.regenT <= 0) { this.regenT = 2.5; p.hp = Math.min(p.maxHp, p.hp + 1); UI.updateHealth(); }
    }
    this.saveT += dt;
    if (this.saveT > 30) { this.saveT = 0; this.saveWorld(); }
  },

  // ---------- syöte ----------
  bindInput() {
    const cv = R.canvas;
    const isGame = () => this.state === 'playing';
    // Jotkin näppäimistöt ja selaimet jättävät e.code:n tyhjäksi: päätellään koodi silloin e.key:stä.
    const codeOf = e => {
      if (e.code) return e.code;
      const k = e.key || '';
      if (k === 'Shift') return 'ShiftLeft';
      if (k === 'Control') return 'ControlLeft';
      if (k === ' ' || k === 'Spacebar') return 'Space';
      if (k.length === 1) {
        const u = k.toUpperCase();
        if (u >= 'A' && u <= 'Z') return 'Key' + u;
        if (u >= '0' && u <= '9') return 'Digit' + u;
      }
      return k;
    };
    document.addEventListener('keydown', e => {
      const code = codeOf(e);
      if (code === 'F5' || code === 'F3' || code === 'Tab' || (code === 'Space' && this.state !== 'menu')) e.preventDefault();
      if (this.state === 'menu' || this.state === 'loading') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (code === 'KeyE' && !e.repeat) {
        if (this.state === 'playing') { this.openInv(); return; }
        if (this.state === 'inventory') { this.closeInv(); return; }
      }
      if (code === 'Escape' && this.state === 'inventory') { this.closeInv(); return; }
      if (!isGame()) return;
      this.keys[code] = true;
      if (e.repeat) return;
      if (code === 'Space') {
        if (this.mode === 'creative' && !p_riding() && this.time - this.lastSpace < 0.3) { this.player.flying = !this.player.flying; this.player.vy = 0; UI.toast(this.player.flying ? 'Lento päällä' : 'Lento pois'); this.lastSpace = 0; }
        else this.lastSpace = this.time;
      }
      if (code === 'KeyW') { if (this.time - this.lastW < 0.3) this.sprintTap = true; this.lastW = this.time; }
      if (code.startsWith('Digit')) { const n = +code.slice(5); if (n >= 1 && n <= 9) { this.player.sel = n - 1; UI.updateHotbar(); } }
      if (code === 'KeyV' || code === 'F5') { this.camMode = (this.camMode + 1) % 3; }
      if (code === 'F3') { this.debug = !this.debug; }
      if ((code === 'ShiftLeft' || code === 'ShiftRight') && this.player.riding) this.dismount(true);
      if (code === 'KeyQ') this.dropSelected();
    });
    const p_riding = () => this.player && this.player.riding;
    document.addEventListener('keyup', e => {
      const code = codeOf(e);
      this.keys[code] = false;
      if (code === 'KeyW') this.sprintTap = false;
    });
    window.addEventListener('blur', () => { this.keys = {}; this.mouse.left = this.mouse.right = false; });
    cv.addEventListener('mousedown', e => {
      SFX.init();
      if (this.state !== 'playing') return;
      if (!this.locked) { this.requestLock(); if (!this.lockFailed) return; }
      if (e.button === 0) { this.mouse.left = true; this.mouse.lp = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rp = true; }
      if (e.button === 1) { e.preventDefault(); this.pickBlock(); }
    });
    document.addEventListener('mouseup', e => { if (e.button === 0) this.mouse.left = false; if (e.button === 2) this.mouse.right = false; });
    document.addEventListener('contextmenu', e => { if (this.state === 'playing') e.preventDefault(); });
    document.addEventListener('mousemove', e => {
      if (this.state !== 'playing') return;
      if (!this.locked && !this.lockFailed) return;
      const s = 0.0024 * this.settings.sens;
      this.player.yaw -= e.movementX * s;
      this.player.pitch = clamp(this.player.pitch - e.movementY * s, -1.55, 1.55);
    });
    cv.addEventListener('wheel', e => {
      if (this.state !== 'playing') return;
      e.preventDefault();
      this.player.sel = (this.player.sel + (e.deltaY > 0 ? 1 : -1) + 9) % 9; UI.updateHotbar();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === cv;
      if (!this.locked && this.state === 'playing' && !this.lockFailed) this.pause();
    });
    document.addEventListener('pointerlockerror', () => {
      if (!this.lockFailed && this.state === 'playing') UI.toast('Hiiren lukitus ei onnistu tässä ikkunassa: kääntele kuvaa liikuttamalla hiirtä tai nuolinäppäimillä.');
      this.lockFailed = true;
    });
  },
  requestLock() {
    const cv = R.canvas;
    try {
      const r = cv.requestPointerLock();
      if (r && r.catch) r.catch(() => { this.lockFailed = true; });
    } catch (e) { this.lockFailed = true; }
  },
  updateLook(dt) {
    const k = this.keys, p = this.player, s = 2.2 * dt;
    if (k.ArrowLeft) p.yaw += s; if (k.ArrowRight) p.yaw -= s;
    if (k.ArrowUp) p.pitch = clamp(p.pitch + s, -1.55, 1.55); if (k.ArrowDown) p.pitch = clamp(p.pitch - s, -1.55, 1.55);
  },
  pause() { if (this.state !== 'playing') return; this.state = 'paused'; this.keys = {}; this.mouse.left = this.mouse.right = false; UI.show('pause'); },
  resume() { this.state = 'playing'; UI.show('hud'); this.requestLock(); },
  openInv() { this.state = 'inventory'; this.keys = {}; this.mouse.left = this.mouse.right = false; this.invOpen = true; if (document.pointerLockElement) document.exitPointerLock(); UI.openInventory(); },
  closeInv() { UI.closeInventory(); this.state = 'playing'; UI.show('hud'); this.requestLock(); },

  // ---------- pelaaja ----------
  forward() { const p = this.player; return [-Math.sin(p.yaw), -Math.cos(p.yaw)]; },
  updatePlayer(dt) {
    const p = this.player, k = this.keys, W = this.world;
    if (p.dead) return;
    if (p.riding) { this.updateRide(dt); return; }
    if (!W.isLoaded(p.x, p.z)) return;
    const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    const fw = this.forward(), rt = [Math.cos(p.yaw), -Math.sin(p.yaw)];
    let wx = fw[0] * f + rt[0] * s, wz = fw[1] * f + rt[1] * s;
    const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
    p.sneak = !!(k.ShiftLeft || k.ShiftRight);
    p.sprint = f > 0 && (this.sprintTap || k.KeyR || k.ControlLeft) && !p.sneak;
    if (p.flying) {
      const sp = p.sprint ? 22 : 11;
      p.vx += (wx * sp - p.vx) * Math.min(1, dt * 10);
      p.vz += (wz * sp - p.vz) * Math.min(1, dt * 10);
      const up = (k.Space ? 1 : 0) - (p.sneak ? 1 : 0);
      p.vy += (up * 9 - p.vy) * Math.min(1, dt * 10);
    } else {
      const sp = p.sneak ? 1.5 : p.sprint ? 5.9 : 4.3;
      const acc = p.onGround ? 14 : 3.5;
      p.vx += (wx * sp - p.vx) * Math.min(1, dt * acc);
      p.vz += (wz * sp - p.vz) * Math.min(1, dt * acc);
      p.vy -= 28 * dt; if (p.vy < -48) p.vy = -48;
      if (k.Space && p.onGround) { p.vy = 8.6; }
    }
    const wasGround = p.onGround, y0 = p.y;
    physMove(W, p, dt);
    if (p.flying && p.onGround && (k.ShiftLeft || k.ShiftRight)) p.flying = false;
    // putoamisvahinko
    if (!p.onGround && !p.flying) { if (p.fallStart === null || p.y > p.fallStart) p.fallStart = Math.max(p.fallStart === null ? p.y : p.fallStart, p.y); }
    if (p.onGround || p.flying) {
      if (p.fallStart !== null && !p.flying && this.mode === 'survival') {
        const d = p.fallStart - p.y;
        if (d > 3.6) this.hurtPlayer(Math.floor(d - 3), null);
      }
      p.fallStart = null;
    }
    if (p.y < -20) { this.hurtPlayer(100, null); }
    const hs = Math.hypot(p.vx, p.vz);
    p.amp = lerp(p.amp, p.onGround && hs > 0.5 ? Math.min(1, hs / 5) * 0.9 : 0, Math.min(1, dt * 10));
    p.walk += hs * dt * 3.2;
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.5);
  },
  updateRide(dt) {
    const p = this.player, h = p.riding, k = this.keys, W = this.world;
    if (h.dead) { this.dismount(); return; }
    const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    const fw = this.forward(), rt = [Math.cos(p.yaw), -Math.sin(p.yaw)];
    let wx = fw[0] * f + rt[0] * s, wz = fw[1] * f + rt[1] * s;
    const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
    const sp = (this.sprintTap || k.KeyR) ? 9 : 6.5;
    if (h.onGround) {
      h.glide = false;
      h.vx += (wx * sp - h.vx) * Math.min(1, dt * 7);
      h.vz += (wz * sp - h.vz) * Math.min(1, dt * 7);
      if (k.Space) { h.charge = Math.min(1, h.charge + dt * 1.1); }
      else if (h.charge > 0) {
        const c = h.charge; h.charge = 0;
        h.vy = 9 + 15 * c;
        const dx = wl > 0 ? wx : fw[0], dz = wl > 0 ? wz : fw[1];
        h.vx += dx * 5 * c; h.vz += dz * 5 * c;
        SFX.play('boing');
      }
      if (h.hitH && wl > 0 && h.charge === 0) { h.vy = 8; }
    } else {
      h.charge = 0;
      h.vx += (wx * sp - h.vx) * Math.min(1, dt * 1.6);
      h.vz += (wz * sp - h.vz) * Math.min(1, dt * 1.6);
      h.glide = !!k.Space && h.vy < 0;
      if (h.glide) h.vy = Math.max(h.vy, -2.6);
    }
    h.vy -= 26 * dt; if (h.vy < -50) h.vy = -50;
    if (wl > 0) h.yawT = Math.atan2(-wx, -wz);
    h.yaw += angleDiff(h.yaw, h.yawT) * Math.min(1, dt * 8);
    physMove(W, h, dt);
    const hs = Math.hypot(h.vx, h.vz);
    h.amp = lerp(h.amp, h.onGround && hs > 0.5 ? 0.8 : 0, Math.min(1, dt * 8)); h.walk += hs * dt * 3;
    p.x = h.x; p.y = h.y + 0.92; p.z = h.z; p.vx = h.vx; p.vy = h.vy; p.vz = h.vz;
    p.onGround = h.onGround; p.fallStart = null; p.amp = 0;
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.5);
  },
  mount(h) {
    const p = this.player;
    p.riding = h; h.rider = p; h.sitting = false; p.flying = false;
    h.yawT = h.yaw;
    UI.toast('Ratsastat! Pidä välilyöntiä pohjassa ja päästä irti = superhyppy. Shift tai oikea klikkaus = nouse selästä.', 5);
    SFX.play('hop');
  },
  dismount(byPlayer) {
    const p = this.player, h = p.riding;
    if (!h) return;
    if (byPlayer) SFX.play('pop');
    p.riding = null; h.rider = null; h.charge = 0; h.glide = false;
    const fw = this.forward();
    p.x = h.x + fw[1] * 0.9; p.z = h.z - fw[0] * 0.9; p.y = h.y + 0.2;
    if (boxOverlapsSolid(this.world, p.x, p.y, p.z, p.w, p.h)) { p.x = h.x; p.z = h.z; p.y = h.y + 1.05; }
    unstuck(this.world, p);
    p.vx = p.vy = p.vz = 0;
  },
  hurtPlayer(dmg, src) {
    const p = this.player;
    if (this.mode === 'creative' || p.dead || p.invulT > 0) return;
    p.hp -= dmg; p.invulT = 0.6; this.lastHurt = this.time; this.regenT = 2.5;
    if (src) {
      const dx = p.x - src.x, dz = p.z - src.z, d = Math.hypot(dx, dz) || 1, kb = (src.def && src.def.kb) || 1;
      const tgt = p.riding || p;
      tgt.vx += dx / d * 7 * kb; tgt.vz += dz / d * 7 * kb; tgt.vy = Math.max(tgt.vy, 5);
    }
    SFX.play('hurt'); UI.hurt(); UI.updateHealth();
    if (p.hp <= 0) this.die();
  },
  die() {
    const p = this.player;
    p.hp = 0; p.dead = true;
    if (p.riding) this.dismount();
    this.state = 'dead';
    if (document.pointerLockElement) document.exitPointerLock();
    UI.show('dead');
  },
  respawn() {
    const p = this.player;
    p.dead = false; p.hp = p.maxHp; p.x = p.spawn[0]; p.y = p.spawn[1]; p.z = p.spawn[2]; p.vx = p.vy = p.vz = 0; p.fallStart = null;
    this.lastPc = null;
    this.state = 'loading'; this.fresh = false;
    UI.updateHealth();
    UI.show('loading');
  },

  // ---------- inventaario ----------
  held() { const s = this.player.inv[this.player.sel]; return s ? s.id : 0; },
  giveItem(id, n) {
    const inv = this.player.inv, max = itemDef(id).stack;
    for (let i = 0; i < 36 && n > 0; i++) { const s = inv[i]; if (s && s.id === id && s.n < max) { const a = Math.min(n, max - s.n); s.n += a; n -= a; } }
    for (let i = 0; i < 36 && n > 0; i++) if (!inv[i]) { const a = Math.min(n, max); inv[i] = { id, n: a }; n -= a; }
    UI.updateHotbar();
    return n === 0;
  },
  consumeHeld(n) {
    if (this.mode === 'creative') return;
    const p = this.player, s = p.inv[p.sel];
    if (!s) return;
    s.n -= n || 1; if (s.n <= 0) p.inv[p.sel] = null;
    UI.updateHotbar();
  },
  countItem(ids) { let c = 0; for (const s of this.player.inv) if (s && ids.includes(s.id)) c += s.n; return c; },
  takeItem(ids, n) {
    const inv = this.player.inv;
    for (let i = 0; i < 36 && n > 0; i++) { const s = inv[i]; if (s && ids.includes(s.id)) { const a = Math.min(n, s.n); s.n -= a; n -= a; if (s.n <= 0) inv[i] = null; } }
  },
  canCraft(r) { return this.mode === 'creative' || r.ing.every(([ids, n]) => this.countItem(ids) >= n); },
  craft(r) {
    if (!this.canCraft(r)) return false;
    if (this.mode !== 'creative') for (const [ids, n] of r.ing) this.takeItem(ids, n);
    if (!this.giveItem(r.out, r.n)) UI.toast('Reppu on täynnä!');
    SFX.play('pop');
    return true;
  },
  dropSelected() {
    const p = this.player, s = p.inv[p.sel];
    if (!s) return;
    if (this.mode === 'survival') { s.n--; if (s.n <= 0) p.inv[p.sel] = null; }
    else p.inv[p.sel] = null;
    UI.updateHotbar();
  },
  pickBlock() {
    if (this.mode !== 'creative' || !this.target) return;
    let id = this.target.id; if (id === B.wheat_young) id = B.wheat;
    if (!itemDef(id) || itemDef(id).creative === false) return;
    const p = this.player;
    const i = p.inv.slice(0, 9).findIndex(s => s && s.id === id);
    if (i >= 0) p.sel = i; else p.inv[p.sel] = { id, n: itemDef(id).stack };
    UI.updateHotbar();
  },

  // ---------- vuorovaikutus ----------
  eyePos() {
    const p = this.player;
    return [p.x, p.y + EYE, p.z];
  },
  lookDir() {
    const p = this.player, cp = Math.cos(p.pitch);
    return [-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp];
  },
  rayEntity(o, d, maxT) {
    let best = null, bt = maxT;
    for (const m of this.mobs) {
      if (m === this.player.riding) continue;
      const x0 = m.x - m.w - 0.05, x1 = m.x + m.w + 0.05, y0 = m.y, y1 = m.y + m.h + 0.05, z0 = m.z - m.w - 0.05, z1 = m.z + m.w + 0.05;
      let tmin = 0, tmax = bt;
      for (let a = 0; a < 3; a++) {
        const lo = [x0, y0, z0][a], hi = [x1, y1, z1][a];
        if (Math.abs(d[a]) < 1e-8) { if (o[a] < lo || o[a] > hi) { tmin = Infinity; break; } continue; }
        let t1 = (lo - o[a]) / d[a], t2 = (hi - o[a]) / d[a];
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) { tmin = Infinity; break; }
      }
      if (tmin < bt) { bt = tmin; best = m; }
    }
    return best ? { m: best, t: bt } : null;
  },
  updateInteract(dt) {
    const p = this.player, W = this.world;
    if (p.dead) return;
    const o = this.eyePos(), d = this.lookDir();
    const reach = this.mode === 'creative' ? 6 : REACH;
    const hit = W.raycast(o[0], o[1], o[2], d[0], d[1], d[2], reach);
    const eh = this.rayEntity(o, d, Math.min(reach, hit ? hit.t : reach));
    this.target = eh ? null : hit;
    this.targetEnt = eh ? eh.m : null;
    const m = this.mouse;
    // vasen: lyö / riko
    if (m.lp) { p.swing = 1; }
    if (m.left) {
      if (this.targetEnt) {
        if (m.lp && this.attackCd <= 0) this.attack(this.targetEnt);
        this.breakP = 0;
      } else if (this.target && !p.riding || (this.target && p.riding)) {
        const t = this.target, key = t.x + ',' + t.y + ',' + t.z;
        const def = BLOCKS[t.id];
        if (this.mode === 'creative') {
          if (m.lp || this.breakRep <= 0) { this.breakBlock(t); this.breakRep = 0.22; }
        } else if (def.hard !== Infinity) {
          if (key !== this.breakKey) { this.breakKey = key; this.breakP = 0; }
          let mult = 1;
          const hd = itemDef(this.held());
          if (def.tool === 'pick' && hd && hd.pick > 1) mult = hd.pick;
          this.breakP += dt * mult / Math.max(0.05, def.hard);
          if (Math.floor(this.time * 5) !== Math.floor((this.time - dt) * 5)) { SFX.play('dig'); p.swing = Math.max(p.swing, 0.6); }
          if (this.breakP >= 1) { this.breakBlock(t); this.breakP = 0; this.breakKey = ''; }
        }
      } else this.breakP = 0;
    } else { this.breakP = 0; this.breakKey = ''; }
    // oikea: käytä / aseta
    if (m.rp || (m.right && this.useRep <= 0)) {
      if (this.use(m.rp)) p.swing = 1;
      this.useRep = 0.22;
    }
    m.lp = false; m.rp = false;
  },
  breakBlock(t) {
    const W = this.world;
    W.setBlock(t.x, t.y, t.z, 0);
    this.particles.blockBreak(t.x, t.y, t.z, t.id);
    SFX.play('break');
    if (this.mode === 'survival') for (const [id, n] of blockDrops(t.id, Math.random)) this.giveItem(id, n);
    // kasvi yläpuolella putoaa
    const up = W.getBlock(t.x, t.y + 1, t.z);
    if (CROSS[up]) {
      W.setBlock(t.x, t.y + 1, t.z, 0);
      this.particles.blockBreak(t.x, t.y + 1, t.z, up);
      if (this.mode === 'survival') for (const [id, n] of blockDrops(up, Math.random)) this.giveItem(id, n);
    }
  },
  use(pressed) {
    const p = this.player, W = this.world, held = this.held(), hd = held ? itemDef(held) : null;
    // ratsastaessa oikea klikkaus laskee selästä (pohjassa pitäminen ei)
    if (p.riding) { if (pressed) this.dismount(true); return false; }
    const e = this.targetEnt;
    if (e) {
      if (!pressed) return false;
      if (e.type === 'hopper') return this.useHopper(e, held);
      if (e.type === 'villager') {
        e.talkT = 3; e.yawT = Math.atan2(-(p.x - e.x), -(p.z - e.z));
        UI.toast('Sienikyläläinen: "' + TIPS[Math.floor(Math.random() * TIPS.length)] + '"', 5);
        SFX.play('pop');
        return true;
      }
      return false;
    }
    if (held === B.soup) {
      if (this.mode === 'survival' && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + hd.food); this.consumeHeld(); SFX.play('eat'); UI.updateHealth(); return true; }
      return false;
    }
    const t = this.target;
    if (!t) return false;
    if (held === B.hoe) {
      if ([B.grass, B.dirt, B.moss, B.mycel, B.path].includes(t.id) && !SOLID[W.getBlock(t.x, t.y + 1, t.z)]) {
        if (CROSS[W.getBlock(t.x, t.y + 1, t.z)]) W.setBlock(t.x, t.y + 1, t.z, 0);
        W.setBlock(t.x, t.y, t.z, B.farmland); SFX.play('dig'); return true;
      }
      return false;
    }
    if (held === B.seeds) {
      if (t.id === B.farmland && t.ny === 1 && W.getBlock(t.x, t.y + 1, t.z) === 0) {
        W.setBlock(t.x, t.y + 1, t.z, B.wheat_young);
        this.crops.push({ x: t.x, y: t.y + 1, z: t.z, t: this.worldTime + 60 + Math.random() * 90 });
        this.consumeHeld(); SFX.play('place'); return true;
      }
      return false;
    }
    if (!hd || hd.isItem) return false;
    // aseta palikka
    let x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz;
    if (REPLACEABLE[t.id] && t.id !== 0) { x = t.x; y = t.y; z = t.z; }
    if (y < 1 || y >= CH) return false;
    const cur = W.getBlock(x, y, z);
    if (!REPLACEABLE[cur]) return false;
    if (CROSS[held] && !plantSupportOk(held, W.getBlock(x, y - 1, z))) return false;
    if (SOLID[held]) {
      const hitsBox = (e2) => x < e2.x + e2.w && x + 1 > e2.x - e2.w && y < e2.y + e2.h && y + 1 > e2.y && z < e2.z + e2.w && z + 1 > e2.z - e2.w;
      if (hitsBox(p)) return false;
      for (const m of this.mobs) if (hitsBox(m)) return false;
    }
    W.setBlock(x, y, z, held);
    this.consumeHeld(); SFX.play('place');
    return true;
  },
  useHopper(h, held) {
    const p = this.player;
    const feed = held === B.hay_item || held === B.hay;
    if (feed) {
      this.consumeHeld();
      this.particles.spawn(h.x, h.y + 1.1, h.z, [0.9, 0.78, 0.3], 8, 2, 0.08, 0.6);
      SFX.play('eat');
      if (h.tamed) { h.hp = Math.min(h.def.hp, h.hp + 6); this.hearts(h); UI.toast('Heinäsirkka tykkää heinästä!'); return true; }
      const chance = held === B.hay ? 1 : 0.34;
      if (Math.random() < chance) {
        h.tamed = true; h.sitting = false;
        this.hearts(h); SFX.play('tame');
        UI.toast('Kesytit heinäsirkan! Klikkaa sitä oikealla hiiren napilla ratsastaaksesi.', 5);
      } else {
        this.particles.spawn(h.x, h.y + 1.2, h.z, [0.45, 0.45, 0.45], 6, 1.5, 0.1, 0.8, -1);
        UI.toast('Heinäsirkka maistelee... anna lisää heinää!');
      }
      h.vy = 5; h.hopCd = 2;
      return true;
    }
    if (h.tamed) {
      if (p.sneak) { h.sitting = !h.sitting; UI.toast(h.sitting ? 'Heinäsirkka odottaa tässä.' : 'Heinäsirkka seuraa sinua.'); return true; }
      this.mount(h); return true;
    }
    UI.toast('Tarvitset heinää kesyttääksesi heinäsirkan! Heinää saa sienikylien pelloilta.', 4);
    SFX.play('nope');
    return true;
  },
  hearts(m) { this.particles.spawn(m.x, m.y + m.h + 0.3, m.z, [1, 0.3, 0.45], 10, 2.5, 0.14, 1.2, -1.5, true); },
  attack(m) {
    const p = this.player;
    this.attackCd = 0.32;
    p.swing = 1;
    if (m.type === 'villager') { UI.toast('Sienikyläläinen: "Auts! Älä lyö!"'); return; }
    if (m.type === 'hopper' && m.tamed) { this.hearts(m); return; }
    const hd = itemDef(this.held());
    const dmg = hd && hd.isItem ? Math.max(2, hd.dmg) : 2;
    m.hp -= dmg; m.hurtT = 0.35; m.kbT = 0.3;
    const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1;
    m.vx = dx / d * 6.5; m.vz = dz / d * 6.5; m.vy = 4.5;
    SFX.play('hit');
    this.particles.spawn(m.x, m.y + m.h * 0.6, m.z, [0.9, 0.9, 0.7], 4, 3, 0.06, 0.3);
    if (m.hp <= 0) this.killMob(m);
  },
  killMob(m) {
    m.dead = true;
    if (m.rider) this.dismount();
    this.particles.spawn(m.x, m.y + m.h * 0.5, m.z, [0.85, 0.85, 0.85], 16, 3.5, 0.15, 0.9, -0.5);
    SFX.play('kill');
    if (this.mode === 'survival' && m.def.hostile) {
      const n = m.type === 'beetle' ? 2 + (Math.random() < 0.5 ? 1 : 0) : Math.random() < (m.type === 'spider' ? 0.6 : 0.4) ? 1 : 0;
      if (n) { this.giveItem(B.shell, n); UI.toast('+' + n + ' ötökänkuori'); }
    }
  },

  // ---------- olentojen tekoäly ----------
  updateMob(m, dt) {
    const p = this.player, W = this.world, d = m.def;
    m.hurtT -= dt; m.kbT -= dt; m.attackCd -= dt; m.leapCd -= dt; m.hopCd -= dt;
    if (m.talkT) m.talkT -= dt;
    if (m.rider) return; // ratsastettua ohjataan updateRide:ssa
    const dx = p.x - m.x, dz = p.z - m.z, dy = p.y - m.y, dist = Math.hypot(dx, dz);
    let speed = 0;
    if (d.hostile) {
      const chase = this.mode === 'survival' && !p.dead && dist < 20 && Math.abs(dy) < 12;
      if (chase) {
        m.yawT = Math.atan2(-dx, -dz);
        speed = d.speed;
        if (Math.floor(this.time * 0.7 + m.seed * 9) !== Math.floor((this.time - dt) * 0.7 + m.seed * 9) && dist < 14) SFX.play(m.type === 'wasp' ? 'buzz' : 'chitter');
        const d3 = Math.hypot(dx, dz, dy + 0.4);
        if (d3 < d.reach + 0.3 && m.attackCd <= 0) { this.hurtPlayer(d.dmg, m); m.attackCd = 1.1; m.retreat = d.fly ? 0.8 : 0; }
        if (d.leap && m.onGround && dist < 5 && dist > 2 && m.leapCd <= 0) { m.vy = 7; m.vx = dx / dist * 7.5; m.vz = dz / dist * 7.5; m.leapCd = 2.6; m.kbT = 0.5; }
      } else this.wander(m, dt, d.speed * 0.35);
      if (d.fly) { this.flyMob(m, dt, chase, dx, dy, dz, dist); return; }
    } else if (m.type === 'hopper') {
      this.hopperAI(m, dt, dist, dx, dz);
      return;
    } else if (m.type === 'villager') {
      const v = this.gen.villageNear(m.x, m.z);
      if (m.talkT > 0 || (dist < 3.5)) { m.yawT = Math.atan2(-dx, -dz); speed = 0; m.moving = false; }
      else {
        this.wander(m, dt, d.speed);
        if (v && Math.hypot(m.x - v.x, m.z - v.z) > 20) { m.yawT = Math.atan2(-(v.x - m.x), -(v.z - m.z)); m.moving = true; m.wanderT = 2; }
      }
      m.pitch = dist < 6 ? clamp(Math.atan2(dy, dist) * 0.5, -0.4, 0.4) : 0;
    }
    if (m.moving) speed = Math.max(speed, m.wspeed || 0);
    m.yaw += angleDiff(m.yaw, m.yawT) * Math.min(1, dt * 7);
    const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw);
    if (m.kbT <= 0) {
      const acc = m.onGround ? 10 : 2;
      m.vx += (fx * speed - m.vx) * Math.min(1, dt * acc);
      m.vz += (fz * speed - m.vz) * Math.min(1, dt * acc);
    }
    if (m.hitH && m.onGround && speed > 0) m.vy = 7.6;
    m.vy -= 28 * dt; if (m.vy < -40) m.vy = -40;
    physMove(W, m, dt);
    const hs = Math.hypot(m.vx, m.vz);
    m.amp = lerp(m.amp, hs > 0.3 ? 0.9 : 0, Math.min(1, dt * 8)); m.walk += hs * dt * 4;
  },
  wander(m, dt, sp) {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = 2 + Math.random() * 4;
      m.moving = Math.random() < 0.6;
      m.wspeed = sp;
      m.yawT = m.yaw + (Math.random() - 0.5) * 3;
    }
    if (!m.moving) m.wspeed = 0;
  },
  flyMob(m, dt, chase, dx, dy, dz, dist) {
    const W = this.world;
    let tx, ty, tz;
    if (chase) {
      if (m.retreat > 0) { m.retreat -= dt; tx = -dx; tz = -dz; ty = 2.5; }
      else { tx = dx; ty = dy + 0.5; tz = dz; }
    } else {
      if (!m.home) m.home = [m.x, m.y, m.z];
      const g = W.gen.height(Math.floor(m.x), Math.floor(m.z)) + 4;
      tx = -Math.sin(m.yawT) * 2; tz = -Math.cos(m.yawT) * 2; ty = g - m.y;
    }
    const l = Math.hypot(tx, ty, tz) || 1, sp = chase ? m.def.speed : 2;
    m.vx += (tx / l * sp - m.vx) * Math.min(1, dt * 3);
    m.vy += (ty / l * sp - m.vy) * Math.min(1, dt * 3);
    m.vz += (tz / l * sp - m.vz) * Math.min(1, dt * 3);
    if (m.kbT > 0) m.vy -= 10 * dt;
    if (Math.hypot(m.vx, m.vz) > 0.3) m.yawT = Math.atan2(-m.vx, -m.vz);
    if (chase && m.retreat <= 0) m.yawT = Math.atan2(-dx, -dz);
    m.yaw += angleDiff(m.yaw, m.yawT) * Math.min(1, dt * 6);
    physMove(W, m, dt);
    if (m.hitH) m.vy += 3;
    m.walk += dt * 5; m.amp = 0.3;
  },
  hopperAI(m, dt, dist, dx, dz) {
    const W = this.world;
    if (m.onGround) { m.vx *= Math.exp(-dt * 9); m.vz *= Math.exp(-dt * 9); m.glide = false; }
    let hop = false, dir = m.yaw, power = 1;
    if (m.tamed && !m.sitting) {
      if (dist > 48) { m.x = this.player.x + 2; m.z = this.player.z + 2; m.y = this.player.y + 1; unstuck(W, m); }
      if (dist > 5 && m.hopCd <= 0 && m.onGround) { hop = true; dir = Math.atan2(-dx, -dz); power = dist > 12 ? 1.4 : 1; m.hopCd = 0.6 + Math.random() * 0.6; }
    } else if (!m.sitting) {
      if (m.hopCd <= 0 && m.onGround) {
        m.hopCd = 2 + Math.random() * 5;
        if (Math.random() < 0.7) { hop = true; dir = m.yaw + (Math.random() - 0.5) * 2.4; power = 0.8 + Math.random() * 0.6; }
        else m.yawT = m.yaw + (Math.random() - 0.5) * 2;
      }
    }
    if (hop) {
      m.yawT = dir; m.yaw = dir;
      m.vy = 6.5 + power * 2; m.vx = -Math.sin(dir) * 4 * power; m.vz = -Math.cos(dir) * 4 * power;
      if (dist < 16) SFX.play('hop');
    }
    m.yaw += angleDiff(m.yaw, m.yawT) * Math.min(1, dt * 4);
    m.vy -= 26 * dt; if (m.vy < -40) m.vy = -40;
    physMove(W, m, dt);
    m.amp = 0; m.walk += dt;
  },

  // ---------- syntyminen ----------
  spawnTick() {
    const p = this.player, W = this.world, gen = this.gen;
    if (p.dead) return;
    const day = this.env.night < 0.5;
    let hostile = 0, wild = 0;
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i], dist = Math.hypot(m.x - p.x, m.z - p.z);
      if (m.def.hostile) { hostile++; if (dist > 72) this.mobs.splice(i, 1); }
      else if (m.type === 'hopper' && !m.tamed) { wild++; if (dist > 96) this.mobs.splice(i, 1); }
      else if (m.type === 'villager' && dist > 150) { this.mobs.splice(i, 1); this.villageSpawned.delete(m.village); }
    }
    const pb = gen.biome(Math.floor(p.x), Math.floor(p.z));
    const cap = day ? (pb === BIOME_DARK ? 6 : 3) : 10;
    if (hostile < cap) {
      const a = Math.random() * TAU, r = 22 + Math.random() * 22;
      const x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
      const bio = gen.biome(x, z);
      const v = gen.villageNear(x, z);
      if ((!day || bio === BIOME_DARK) && !(v && Math.hypot(x - v.x, z - v.z) < 38)) {
        const y = W.spawnY(x, z);
        if (y > 0 && W.skyAt(x, y, z) < 1.01) {
          const q = Math.random();
          let type;
          if (bio === BIOME_DARK) type = q < 0.5 ? 'spider' : q < 0.8 ? 'ant' : 'beetle';
          else if (bio === BIOME_MUSH) type = q < 0.35 ? 'wasp' : q < 0.7 ? 'ant' : 'beetle';
          else type = q < 0.45 ? 'ant' : q < 0.7 ? 'beetle' : q < 0.85 ? 'spider' : 'wasp';
          const m = new Mob(type, x + 0.5, y + (type === 'wasp' ? 3 : 0), z + 0.5);
          m.color = (type === 'ant' && Math.random() < 0.35) || (type === 'beetle' && Math.random() < 0.3) ? 1 : 0;
          if (!boxOverlapsSolid(W, m.x, m.y, m.z, m.w, m.h)) this.mobs.push(m);
        }
      }
    }
    // heinäsirkat: vain päivällä, vain metsässä
    if (day && wild < 6) {
      const a = Math.random() * TAU, r = 18 + Math.random() * 30;
      const x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
      if (gen.biome(x, z) === BIOME_FOREST) {
        const y = W.spawnY(x, z);
        if (y > 0 && W.getBlock(x, y - 1, z) === B.grass) {
          const n = Math.random() < 0.4 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const m = new Mob('hopper', x + 0.5 + i * 1.2, y, z + 0.5);
            m.color = Math.random() < 0.25 ? 1 : 0;
            if (!boxOverlapsSolid(W, m.x, m.y, m.z, m.w, m.h)) this.mobs.push(m);
          }
        }
      }
    }
    // sienikyläläiset
    const v = gen.villageNear(p.x, p.z);
    if (v && !this.villageSpawned.has(v.key) && Math.hypot(p.x - v.x, p.z - v.z) < 90 && W.isLoaded(v.x, v.z)) {
      let n = 0;
      for (let i = 0; i < v.villagers * 3 && n < v.villagers; i++) {
        const x = v.x + Math.floor((Math.random() - 0.5) * 16), z = v.z + Math.floor((Math.random() - 0.5) * 16);
        const y = W.spawnY(x, z);
        if (y > 0) {
          const m = new Mob('villager', x + 0.5, y, z + 0.5);
          m.village = v.key; m.color = n % 4;
          if (!boxOverlapsSolid(W, m.x, m.y, m.z, m.w, m.h)) { this.mobs.push(m); n++; }
        }
      }
      if (n) this.villageSpawned.add(v.key);
    }
  },
  growCrops() {
    const W = this.world;
    for (let i = this.crops.length - 1; i >= 0; i--) {
      const c = this.crops[i];
      if (c.t > this.worldTime) continue;
      if (!W.isLoaded(c.x, c.z)) continue;
      if (W.getBlock(c.x, c.y, c.z) === B.wheat_young) W.setBlock(c.x, c.y, c.z, B.wheat);
      this.crops.splice(i, 1);
    }
  },

  // ---------- ympäristö: päivä, yö, biomin sumu ----------
  computeEnv(dt) {
    const e = this.env, p = this.player;
    const t = (this.worldTime / DAYLEN) % 1, a = t * TAU, sunH = Math.sin(a);
    const day = smoothstep(-0.2, 0.25, sunH + 0.05);
    e.night = 1 - day;
    e.sunset = Math.max(0, 1 - Math.abs(sunH + 0.02) * 4.5);
    const sl = Math.hypot(Math.cos(a), sunH, 0.28);
    e.sunDir = [Math.cos(a) / sl, sunH / sl, 0.28 / sl];
    const bw = this.gen.biomeW(Math.floor(p.x), Math.floor(p.z), [0, 0, 0]);
    const k = Math.min(1, dt * 0.6);
    for (let i = 0; i < 3; i++) this.bw[i] = dt ? lerp(this.bw[i], bw[i], k) : bw[i];
    const [wf, wd, wm] = this.bw;
    const under = this.world.skyAt(p.x, p.y + EYE, p.z) < 1 ? 1 : 0;
    this.under = dt ? lerp(this.under || 0, under, Math.min(1, dt * 1.5)) : under;
    let zen = mixc([0.015, 0.02, 0.07], [0.3, 0.52, 0.92], day);
    let hor = mixc([0.04, 0.05, 0.12], [0.7, 0.82, 0.98], day);
    hor = mixc(hor, [0.98, 0.55, 0.32], e.sunset * 0.55);
    // biomien sävyt
    hor = mixc(hor, mixc([0.03, 0.05, 0.05], [0.36, 0.46, 0.4], day), wd * (0.3 + 0.45 * this.under));
    zen = mixc(zen, mixc([0.02, 0.03, 0.04], [0.26, 0.38, 0.42], day), wd * 0.5);
    hor = mixc(hor, mixc([0.1, 0.04, 0.14], [0.86, 0.62, 0.9], day), wm * 0.6);
    zen = mixc(zen, mixc([0.05, 0.02, 0.1], [0.44, 0.4, 0.86], day), wm * 0.45);
    e.zenith = zen; e.horizon = hor;
    e.cloud = mixc([0.13, 0.13, 0.2], [1, 1, 1], day);
    R.fog = hor;
    R.day = Math.max(day, 0.16);
    let tint = mixc([0.58, 0.66, 1.0], [1, 1, 1], day);
    tint = [tint[0] * (1 - wd * 0.12 + wm * 0.04), tint[1] * (1 - wd * 0.03 - wm * 0.04), tint[2] * (1 - wd * 0.08 + wm * 0.08)];
    R.tint = tint;
    const far = this.settings.rd * 16 - 4;
    const fd = wd * this.under;
    let near = far * 0.55;
    near = lerp(near, 10, fd * 0.85);
    R.fogR = [near, lerp(far, far * 0.7, fd * 0.8)];
  },

  // ---------- kamera ja piirto ----------
  camera() {
    const p = this.player, W = this.world;
    const ex = p.x, ey = p.y + EYE + (p.riding ? 0.15 : 0) - (p.sneak && !p.flying && !p.riding ? 0.08 : 0), ez = p.z;
    const cp = Math.cos(p.pitch);
    const d = [-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp];
    if (this.camMode === 0 || p.dead) return { x: ex, y: ey, z: ez, yaw: p.yaw, pitch: p.pitch };
    const sign = this.camMode === 1 ? -1 : 1;
    let dist = p.riding ? 5.5 : 3.6;
    for (let t = 0.2; t < dist; t += 0.1) {
      const x = ex + d[0] * t * sign, y = ey + d[1] * t * sign, z = ez + d[2] * t * sign;
      if (OPAQ[W.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))]) { dist = Math.max(0.3, t - 0.3); break; }
    }
    const cam = { x: ex + d[0] * dist * sign, y: ey + d[1] * dist * sign, z: ez + d[2] * dist * sign, yaw: p.yaw, pitch: p.pitch };
    if (this.camMode === 2) { cam.yaw = p.yaw + Math.PI; cam.pitch = -p.pitch; }
    return cam;
  },
  render(dt) {
    const gl = R.gl, p = this.player, W = this.world;
    R.resize(this.settings.scale);
    gl.clearColor(R.fog[0], R.fog[1], R.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cam = this.camera();
    this.cam = cam;
    R.setCamera(cam, this.settings.fov + (p.sprint && !p.riding ? 6 : 0), this.settings.rd * 16 + 32);
    R.drawSky(this.env);
    R.drawChunks(W);
    // olennot
    R.beginEnt();
    const maxD = this.settings.rd * 16;
    for (const m of this.mobs) {
      if (Math.hypot(m.x - cam.x, m.z - cam.z) > maxD) continue;
      if (!R.boxVisible(m.x - 2, m.y - 1, m.z - 2, m.x + 2, m.y + 2.5, m.z + 2)) continue;
      drawMob(m, this);
    }
    let handItem = 0;
    if (this.camMode !== 0 && !p.dead) {
      R.entLight(W.skyAt(p.x, p.y + 0.5, p.z), p.invulT > 0.3 ? 1 : 0);
      const root = mpush(R.ident);
      M4.translate(root, root, p.x, p.y, p.z);
      const by = p.riding ? p.riding.yaw : p.yaw;
      M4.rotY(root, root, by);
      if (p.riding) M4.translate(root, root, 0, -0.12, 0);
      const pitch = p.riding ? clamp(p.pitch, -0.6, 0.6) : clamp(p.pitch, -0.8, 0.8);
      handItem = this.held();
      drawMushroomGuy(root, { walk: p.walk, amp: p.amp, pitch: -pitch * -1, cap: [0.86, 0.16, 0.14], spot: [0.98, 0.96, 0.92], body: COL.stem, legs: COL.legs, swing: p.swing, holding: !!handItem, riding: !!p.riding });
      mpop();
    }
    // valintareunus
    if (this.target && this.state !== 'dead') {
      const t = this.target, c = [0.05, 0.05, 0.06], m = M4.create();
      R.entLight(1, 0);
      const e = 0.003, L = 1 + 2 * e, th = 0.018;
      for (let a = 0; a < 3; a++) for (let i = 0; i < 4; i++) {
        const o = [0, 0, 0]; o[a] = 0.5;
        const b1 = (a + 1) % 3, b2 = (a + 2) % 3;
        o[b1] = (i & 1) ? 1 + e : -e; o[b2] = (i & 2) ? 1 + e : -e;
        M4.ident(m); M4.translate(m, m, t.x + o[0], t.y + o[1], t.z + o[2]);
        const s = [th, th, th]; s[a] = L;
        R.box(m, s[0], s[1], s[2], c);
      }
    }
    this.particles.draw(W);
    // halkeamat ja kädessä oleva esine (palikkavarjostin)
    R.beginChunks();
    if (this.breakP > 0 && this.target) {
      const t = this.target, st = Math.min(4, Math.floor(this.breakP * 5));
      const m = M4.create(); M4.translate(m, m, t.x - 0.002, t.y - 0.002, t.z - 0.002); M4.scale(m, m, 1.004, 1.004, 1.004);
      gl.uniformMatrix4fv(R.pChunk.u.uModel, false, m);
      gl.bindVertexArray(this.crackMeshes[st].vao);
      gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_INT, 0);
      gl.uniformMatrix4fv(R.pChunk.u.uModel, false, R.ident);
    }
    if (handItem) {
      const d = itemDef(handItem), m = M4.create();
      m.set(HAND_M);
      if (d.isItem || d.cross) { M4.rotX(m, m, -Math.PI / 2); M4.rotZ(m, m, -Math.PI / 4); M4.scale(m, m, 0.45, 0.45, 0.45); M4.translate(m, m, -0.15, -0.15, 0); M4.rotY(m, m, Math.PI / 2); }
      else { M4.scale(m, m, 0.24, 0.24, 0.24); M4.translate(m, m, -0.5, -0.9, -0.5); }
      R.drawItem(handItem, m);
    }
    // ensimmäisen persoonan käsi
    if (this.camMode === 0 && !p.dead && this.state !== 'inventory') this.drawFirstPersonHand();
  },
  drawFirstPersonHand() {
    const gl = R.gl, p = this.player;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const proj = M4.persp(M4.create(), 70 * Math.PI / 180, R.canvas.width / R.canvas.height, 0.01, 10);
    const view = M4.create();
    const held = this.held();
    const sw = p.swing > 0 ? Math.sin((1 - p.swing) * Math.PI) : 0;
    const bob = Math.sin(p.walk) * 0.025 * p.amp, bob2 = Math.abs(Math.cos(p.walk)) * 0.02 * p.amp;
    const sky = this.world.skyAt(p.x, p.y + 0.6, p.z);
    const light = 0.17 + 0.83 * sky * R.day;
    if (!held) {
      R.beginEnt(proj, view);
      R.entLight(sky, 0);
      const m = M4.create();
      M4.translate(m, m, 0.5 + bob - sw * 0.2, -0.55 + bob2 + sw * 0.15, -0.7 - sw * 0.2);
      M4.rotX(m, m, -1.15 + sw * 0.6); M4.rotZ(m, m, 0.1);
      R.box(m, 0.13, 0.5, 0.13, COL.stem);
      return;
    }
    R.beginChunks();
    gl.uniform1f(R.pChunk.u.uDay, R.day * sky);
    gl.uniform2f(R.pChunk.u.uFogR, 100, 200);
    const d = itemDef(held), m = M4.create();
    if (d.isItem || d.cross) {
      M4.translate(m, m, 0.5 + bob - sw * 0.25, -0.44 + bob2 + sw * 0.1, -0.9 - sw * 0.15);
      M4.rotY(m, m, -0.35 - sw * 0.4); M4.rotZ(m, m, 0.15 + sw * 0.9);
      M4.scale(m, m, 0.4, 0.4, 0.4); M4.translate(m, m, -0.5, -0.4, 0);
    } else {
      M4.translate(m, m, 0.56 + bob - sw * 0.25, -0.5 + bob2 + sw * 0.12, -1.0 - sw * 0.2);
      M4.rotY(m, m, 0.75 + sw * 0.4); M4.rotX(m, m, sw * 0.6);
      M4.scale(m, m, 0.21, 0.21, 0.21); M4.translate(m, m, -0.5, -0.5, -0.5);
    }
    R.drawItem(held, m, proj, view);
    void light;
  },

  // ---------- tallennus ----------
  saveWorld() {
    if (!this.world || !this.meta) return;
    const p = this.player;
    const h = p.riding;
    const data = {
      v: 1, time: this.worldTime, edits: this.world.exportEdits(), crops: this.crops,
      player: { x: h ? h.x : p.x, y: h ? h.y + 1.1 : p.y, z: h ? h.z : p.z, yaw: p.yaw, pitch: p.pitch, hp: p.hp, sel: p.sel, flying: p.flying, spawn: p.spawn, inv: p.inv.map(s => s ? [s.id, s.n] : null) },
      pets: this.mobs.filter(m => m.type === 'hopper' && m.tamed && !m.dead).map(m => ({ x: m.x, y: m.y, z: m.z, yaw: m.yaw, color: m.color, sitting: m.sitting, hp: m.hp })),
    };
    const ok = Store.set('mw.world.' + this.meta.id, JSON.stringify(data));
    const list = UI.loadWorldList();
    const w = list.find(x => x.id === this.meta.id);
    if (w) { w.last = Date.now(); UI.saveWorldList(list); }
    if (!ok) UI.toast('Tallennus ei mahtunut selaimen muistiin!');
  },
  quitToMenu() {
    this.saveWorld();
    for (const ch of this.world.chunks.values()) R.freeChunk(ch);
    this.world = null; this.player = null; this.mobs = [];
    this.state = 'menu';
    if (document.pointerLockElement) document.exitPointerLock();
    UI.show('menu'); UI.renderWorldList();
  },
};

window.addEventListener('beforeunload', () => { if (G.world && G.state !== 'menu') G.saveWorld(); });
window.addEventListener('load', () => {
  try { G.init(); }
  catch (e) { console.error(e); const el = document.getElementById('fatal'); if (el) { el.textContent = 'Peliä ei voitu käynnistää: ' + e.message; el.classList.remove('hidden'); } }
});
