'use strict';
// ============================================================
//  Proseduraalinen maailmageneraattori
//  Biomit: 0 = Metsä, 1 = Iso pimeä puumetsä, 2 = Sienimetsä
// ============================================================

const CS = 16, CH = 128, CA = CS * CS;
const BIOME_FOREST = 0, BIOME_DARK = 1, BIOME_MUSH = 2;
const BIOME_NAMES = ['Metsä', 'Iso pimeä puumetsä', 'Sienimetsä'];
const VREG = 224;          // kylä-alueen koko (jaollinen 16:lla)
const VFLAT = 46;          // kylän tasoitussäde

class WorldGen {
  constructor(seed) {
    this.seed = seed | 0;
    const s = this.seed;
    this.nH = new Simplex(s); this.nH2 = new Simplex(s + 101); this.nH3 = new Simplex(s + 202);
    this.nB1 = new Simplex(s + 303); this.nB2 = new Simplex(s + 404); this.nD = new Simplex(s + 505);
    this.nC1 = new Simplex(s + 606); this.nC2 = new Simplex(s + 707);
    this.vcache = new Map();
    this._w = [0, 0, 0];
  }

  // Biomipainot [metsä, pimeä, sieni]
  biomeW(x, z, out) {
    out = out || this._w;
    const b1 = this.nB1.fbm2(x / 380, z / 380, 3) + this.nD.n2(x / 60, z / 60) * 0.035;
    const b2 = this.nB2.fbm2(x / 340 + 17.3, z / 340 - 9.1, 3) + this.nD.n2(x / 55 + 40, z / 55) * 0.035;
    const sd = Math.min(b1 - 0.1, b1 - b2), sm = Math.min(b2 - 0.1, b2 - b1);
    const wd = smoothstep(-0.04, 0.05, sd), wm = smoothstep(-0.04, 0.05, sm);
    const wf = Math.max(0, 1 - wd - wm);
    const t = wf + wd + wm;
    out[0] = wf / t; out[1] = wd / t; out[2] = wm / t;
    return out;
  }
  biome(x, z) {
    const w = this.biomeW(x, z);
    return w[1] > w[0] && w[1] >= w[2] ? BIOME_DARK : w[2] > w[0] && w[2] > w[1] ? BIOME_MUSH : BIOME_FOREST;
  }
  rawHeight(x, z, w) {
    w = w || this.biomeW(x, z);
    const base = 46 + this.nH.fbm2(x / 260, z / 260, 4) * 16;
    const det = this.nH2.fbm2(x / 70, z / 70, 3);
    const hf = base + det * 4;
    const hd = base + 3 + det * 8 + Math.max(0, this.nH3.n2(x / 140, z / 140)) * 10;
    const hm = base - 1 + det * 5 + this.nH3.n2(x / 30, z / 30) * 1.2;
    return hf * w[0] + hd * w[1] + hm * w[2];
  }
  height(x, z) {
    let h = this.rawHeight(x, z);
    const v = this.villageNear(x, z);
    if (v) {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d < VFLAT) h = h + (v.h - h) * smoothstep(VFLAT, 30, d);
    }
    return clamp(Math.floor(h), 6, 100);
  }

  // ---------- Sienikylät ----------
  village(rx, rz) {
    const key = rx * 65536 + rz;
    if (this.vcache.has(key)) return this.vcache.get(key);
    let v = null;
    if (hash2(this.seed ^ 0x5bd1e995, rx, rz) < 0.62) {
      const x = rx * VREG + 56 + Math.floor(hash2(this.seed ^ 0x1234, rx, rz) * 112);
      const z = rz * VREG + 56 + Math.floor(hash2(this.seed ^ 0x4321, rx, rz) * 112);
      v = { rx, rz, x, z, h: Math.floor(this.rawHeight(x, z)), key: rx + ':' + rz };
      this.layoutVillage(v);
    }
    this.vcache.set(key, v);
    return v;
  }
  villageNear(x, z) { return this.village(Math.floor(x / VREG), Math.floor(z / VREG)); }
  layoutVillage(v) {
    const rng = mulberry32(hashi(this.seed ^ 0xbeef, v.rx, v.rz));
    const nH = 4 + Math.floor(rng() * 3);
    const a0 = rng() * TAU;
    v.houses = []; v.farms = [];
    const caps = [B.cap_red, B.cap_red, B.cap_purple, B.cap_pink, B.cap_spotted];
    for (let i = 0; i < nH; i++) {
      const a = a0 + i * TAU / nH + (rng() - 0.5) * 0.3, d = 14 + rng() * 4;
      const hx = Math.round(v.x + Math.cos(a) * d), hz = Math.round(v.z + Math.sin(a) * d);
      // ovi kohti keskustaa
      const ddx = v.x - hx, ddz = v.z - hz;
      const door = Math.abs(ddx) > Math.abs(ddz) ? [Math.sign(ddx), 0] : [0, Math.sign(ddz)];
      v.houses.push({ x: hx, z: hz, r: 3, wall: 4 + (rng() < 0.35 ? 1 : 0), cap: caps[Math.floor(rng() * caps.length)], door, hayCorner: Math.floor(rng() * 4) });
    }
    const nF = Math.min(nH, 2 + (rng() < 0.6 ? 1 : 0));
    const used = new Set();
    for (let j = 0; j < nF; j++) {
      let k; do { k = Math.floor(rng() * nH); } while (used.has(k)); used.add(k);
      const a = a0 + (k + 0.5) * TAU / nH, d = 25;
      const fx = Math.round(v.x + Math.cos(a) * d), fz = Math.round(v.z + Math.sin(a) * d);
      const rot = rng() < 0.5;
      v.farms.push({ x: fx, z: fz, hw: rot ? 3 : 4, hl: rot ? 4 : 3 });
    }
    v.villagers = nH;
  }

  // ---------- Lohkon generointi ----------
  generate(ch) {
    const b = ch.b, ox = ch.cx * CS, oz = ch.cz * CS, seed = this.seed;
    const hmap = new Int16Array(CA), bmap = new Uint8Array(CA);
    const w = [0, 0, 0];
    // 1) Maasto
    for (let lz = 0; lz < CS; lz++) for (let lx = 0; lx < CS; lx++) {
      const x = ox + lx, z = oz + lz;
      this.biomeW(x, z, w);
      const bio = w[1] > w[0] && w[1] >= w[2] ? BIOME_DARK : w[2] > w[0] && w[2] > w[1] ? BIOME_MUSH : BIOME_FOREST;
      const h = this.height(x, z);
      hmap[lx + lz * CS] = h; bmap[lx + lz * CS] = bio;
      const top = bio === BIOME_DARK ? B.moss : bio === BIOME_MUSH ? B.mycel : B.grass;
      const col = lx + (lz << 4);
      b[col] = B.bedrock;
      for (let y = 1; y <= h; y++) {
        let id;
        if (y === h) id = top;
        else if (y >= h - 3) id = B.dirt;
        else {
          id = B.stone;
          if (y < 4 && hash3(seed, x, y, z) < 0.5) id = B.bedrock;
          else if (y > 3 && y < h - 5) {
            const n1 = this.nC1.n3(x / 30, y / 18, z / 30), n2 = this.nC2.n3(x / 30, y / 18, z / 30);
            if (n1 * n1 + n2 * n2 < 0.011) { id = 0; }
            else {
              const o = hash3(seed ^ 0x0e0e, x, y, z);
              if (o < 0.011) id = B.coal_ore;
              else if (o < 0.017 && y < 42) id = B.iron_ore;
            }
          }
        }
        b[col + (y << 8)] = id;
      }
      // pintakasvit
      const ab = col + ((h + 1) << 8);
      const r = hash2(seed ^ 0x77aa, x, z), r2 = hash2(seed ^ 0x33cc, x, z);
      let p = 0;
      if (bio === BIOME_FOREST) {
        if (r < 0.2) p = B.tallgrass;
        else if (r < 0.235) p = r2 < 0.4 ? B.flower_red : r2 < 0.75 ? B.flower_yellow : B.flower_blue;
        else if (r < 0.239) p = B.shroom_brown;
      } else if (bio === BIOME_DARK) {
        if (r < 0.13) p = B.fern;
        else if (r < 0.17) p = B.tallgrass;
        else if (r < 0.19) p = B.shroom_brown;
        else if (r < 0.193) p = B.shroom_blue;
      } else {
        if (r < 0.06) p = B.shroom_pink;
        else if (r < 0.11) p = B.shroom_blue;
        else if (r < 0.15) p = B.tallgrass;
        else if (r < 0.16) p = B.shroom_brown;
      }
      if (p && h + 1 < CH) b[ab] = p;
    }

    // Asetusfunktio, joka rajaa kirjoitukset tähän lohkoon.
    // mode 0 = pakota, 1 = vain ilmaan/kasviin, 2 = ilmaan/kasviin/lehviin
    const S = (x, y, z, id, mode) => {
      const lx = x - ox, lz = z - oz;
      if (lx < 0 || lx >= CS || lz < 0 || lz >= CS || y < 1 || y >= CH) return;
      const i = lx + (lz << 4) + (y << 8);
      if (mode) {
        const cur = b[i];
        if (cur !== 0 && !CROSS[cur]) {
          if (mode !== 2 || !(cur === B.oak_leaves || cur === B.birch_leaves || cur === B.dark_leaves)) return;
        }
      }
      b[i] = id;
    };
    const village = this.villageNear(ox + 8, oz + 8);
    const treeOk = (x, z, rad) => !village || Math.hypot(x - village.x, z - village.z) > 34 + rad;

    // 2) Puut ja jättisienet – jokaisella biomilla oma ruudukkonsa
    const grids = [
      [BIOME_DARK, 11, 0.9, 12, 0xd41],
      [BIOME_FOREST, 8, 0.6, 8, 0xf02],
      [BIOME_MUSH, 9, 0.72, 10, 0x5a3],
    ];
    for (const [bio, cell, prob, R, salt] of grids) {
      const gx0 = Math.floor((ox - R) / cell), gx1 = Math.floor((ox + CS + R) / cell);
      const gz0 = Math.floor((oz - R) / cell), gz1 = Math.floor((oz + CS + R) / cell);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        if (hash2(seed ^ salt, gx, gz) > prob) continue;
        const tx = gx * cell + Math.floor(hash2(seed ^ (salt + 1), gx, gz) * cell);
        const tz = gz * cell + Math.floor(hash2(seed ^ (salt + 2), gx, gz) * cell);
        if (this.biome(tx, tz) !== bio) continue;
        if (!treeOk(tx, tz, R)) continue;
        const ty = this.height(tx, tz) + 1;
        const rng = mulberry32(hashi(seed ^ salt ^ 0x9999, gx, gz));
        if (bio === BIOME_FOREST) this.forestTree(S, tx, ty, tz, rng);
        else if (bio === BIOME_DARK) this.darkTree(S, tx, ty, tz, rng);
        else this.giantShroom(S, tx, ty, tz, rng);
      }
    }

    // 3) Sienikylä
    if (village && Math.abs(village.x - (ox + 8)) < 50 && Math.abs(village.z - (oz + 8)) < 50) { this.buildVillage(S, village); ch.village = true; }

    // 4) Pelaajan muutokset
    if (ch.edits) for (const [i, id] of ch.edits) b[i] = id;
  }

  // ---------- Puut ----------
  blob(S, cx, cy, cz, rx, ry, rz, id, rag) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry), z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz, d = dx * dx + dy * dy + dz * dz;
      if (d > 1) continue;
      if (d > 0.62 && hash3(this.seed ^ 0xabc, x, y, z) < rag) continue;
      S(x, y, z, id, 1);
    }
  }
  logLine(S, x0, y0, z0, x1, y1, z1, id) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)) * 1.5) + 1;
    for (let i = 0; i <= n; i++) { const t = i / n; S(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), Math.round(z0 + (z1 - z0) * t), id, 2); }
  }
  forestTree(S, x, y, z, rng) {
    const kind = rng();
    if (kind < 0.3) { // koivu
      const H = 9 + Math.floor(rng() * 5);
      for (let i = 0; i < H; i++) S(x, y + i, z, B.birch_log, 2);
      this.blob(S, x, y + H - 3, z, 2.7, 4.2, 2.7, B.birch_leaves, 0.35);
      this.blob(S, x, y + H, z, 1.6, 1.6, 1.6, B.birch_leaves, 0.3);
    } else if (kind < 0.86) { // iso tammi
      const H = 8 + Math.floor(rng() * 5);
      for (let i = 0; i < H; i++) S(x, y + i, z, B.oak_log, 2);
      const R = 3.6 + rng() * 0.9;
      this.blob(S, x, y + H - 1, z, R, R * 0.78, R, B.oak_leaves, 0.4);
      for (let k = 0; k < 2; k++) {
        const a = rng() * TAU, L = 2 + rng() * 2, hy = y + H - 3 - Math.floor(rng() * 2);
        const ex = x + Math.cos(a) * L, ez = z + Math.sin(a) * L;
        this.logLine(S, x, hy, z, ex, hy + 1, ez, B.oak_log);
        this.blob(S, ex, hy + 2, ez, 2.6, 2, 2.6, B.oak_leaves, 0.4);
      }
    } else { // jättitammi 2x2
      const H = 14 + Math.floor(rng() * 6);
      for (let i = -1; i < H; i++) for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) S(x + a, y + i, z + c, B.oak_log, 2);
      const cx = x + 0.5, cz = z + 0.5;
      this.blob(S, cx, y + H, cz, 5.5, 3.8, 5.5, B.oak_leaves, 0.4);
      const nb = 3 + Math.floor(rng() * 2);
      for (let k = 0; k < nb; k++) {
        const a = k * TAU / nb + rng() * 0.8, L = 4 + rng() * 3, hy = y + Math.floor(H * (0.5 + rng() * 0.3));
        const ex = cx + Math.cos(a) * L, ez = cz + Math.sin(a) * L;
        this.logLine(S, cx, hy, cz, ex, hy + L * 0.6, ez, B.oak_log);
        this.blob(S, ex, hy + L * 0.6 + 1, ez, 3.2, 2.3, 3.2, B.oak_leaves, 0.4);
      }
    }
  }
  darkTree(S, x, y, z, rng) {
    if (rng() < 0.6) { // jättiläinen
      const s = rng() < 0.5 ? 2 : 3, H = 24 + Math.floor(rng() * 16);
      const cx = x + (s - 1) / 2, cz = z + (s - 1) / 2;
      for (let i = -3; i < H; i++) for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) S(x + a, y + i, z + c, B.dark_log, 2);
      // juuret
      for (let k = 0; k < 6; k++) {
        const a = k * TAU / 6 + rng() * 0.6, L = 2 + rng() * 3;
        const ex = cx + Math.cos(a) * (L + s / 2), ez = cz + Math.sin(a) * (L + s / 2);
        this.logLine(S, cx + Math.cos(a) * s / 2, y + 2 + rng() * 2, cz + Math.sin(a) * s / 2, ex, y - 1, ez, B.dark_log);
      }
      // oksat
      const nb = 4 + Math.floor(rng() * 3);
      for (let k = 0; k < nb; k++) {
        const a = rng() * TAU, L = 5 + rng() * 5, hb = y + Math.floor(H * (0.5 + rng() * 0.4));
        const ex = cx + Math.cos(a) * L, ez = cz + Math.sin(a) * L, ey = hb + L * 0.45;
        this.logLine(S, cx, hb, cz, ex, ey, ez, B.dark_log);
        this.blob(S, ex, ey + 1, ez, 3.8 + rng(), 2.6, 3.8 + rng(), B.dark_leaves, 0.35);
        // roikkuvat lehvät
        for (let v = 0; v < 3; v++) { const vx = Math.round(ex + (rng() - 0.5) * 6), vz = Math.round(ez + (rng() - 0.5) * 6); const vl = 2 + Math.floor(rng() * 4); for (let q = 0; q < vl; q++) S(vx, Math.round(ey) - 1 - q, vz, B.dark_leaves, 1); }
      }
      const R = 7 + rng() * 2;
      this.blob(S, cx, y + H, cz, R, 4, R, B.dark_leaves, 0.35);
      this.blob(S, cx, y + H + 3, cz, R * 0.6, 2.5, R * 0.6, B.dark_leaves, 0.35);
    } else { // keskikokoinen
      const s = rng() < 0.4 ? 2 : 1, H = 11 + Math.floor(rng() * 7);
      const cx = x + (s - 1) / 2, cz = z + (s - 1) / 2;
      for (let i = -1; i < H; i++) for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) S(x + a, y + i, z + c, B.dark_log, 2);
      this.blob(S, cx, y + H - 1, cz, 4.5, 3.2, 4.5, B.dark_leaves, 0.4);
      this.blob(S, cx, y + H - 5, cz, 3.2, 2, 3.2, B.dark_leaves, 0.4);
    }
  }
  giantShroom(S, x, y, z, rng) {
    const kind = Math.floor(rng() * 4);
    const huge = rng() < 0.22;
    const H = huge ? 15 + Math.floor(rng() * 9) : 6 + Math.floor(rng() * 8);
    const R = huge ? 6.5 + rng() * 2 : 3.2 + rng() * 2.4;
    const thick = huge ? 2 : 1;
    const lx = (rng() - 0.5) * (huge ? 4 : 3), lz = (rng() - 0.5) * (huge ? 4 : 3);
    let tx = x, tz = z;
    for (let i = -1; i < H; i++) {
      const t = Math.max(0, i) / H;
      tx = Math.round(x + lx * t * t); tz = Math.round(z + lz * t * t);
      for (let a = 0; a < thick; a++) for (let c = 0; c < thick; c++) S(tx + a, y + i, tz + c, B.stem, 2);
    }
    const cx = tx + (thick - 1) / 2, cz = tz + (thick - 1) / 2, cy = y + H;
    const capId = kind === 0 ? B.cap_purple : kind === 1 ? B.cap_pink : kind === 2 ? B.cap_blue : (rng() < 0.5 ? B.cap_spotted : B.cap_purple);
    const Ri = Math.ceil(R);
    if (kind === 2) { // litteä hehkuva lakki
      for (let dx = -Ri; dx <= Ri; dx++) for (let dz = -Ri; dz <= Ri; dz++) {
        const d = Math.hypot(dx - (cx - Math.floor(cx)), dz - (cz - Math.floor(cz)));
        const X = Math.floor(cx) + dx, Z = Math.floor(cz) + dz;
        if (d <= R) S(X, cy, Z, capId, 0);
        if (d <= R - 1.2) S(X, cy + 1, Z, capId, 0);
        if (d > R - 1 && d <= R) S(X, cy - 1, Z, capId, 0);
      }
    } else if (kind === 1) { // kellomainen pinkki
      const Hc = Math.round(R * 1.2);
      for (let dy = -1; dy <= Hc; dy++) {
        const rr = dy < 0 ? R : R * Math.pow(1 - dy / (Hc + 1), 0.6);
        for (let dx = -Ri; dx <= Ri; dx++) for (let dz = -Ri; dz <= Ri; dz++) {
          const d = Math.hypot(dx, dz);
          if (d <= rr && (d > rr - 1.3 || dy === Hc)) S(Math.floor(cx) + dx, cy + dy, Math.floor(cz) + dz, capId, 0);
        }
      }
    } else { // kupoli
      for (let dy = -1; dy <= Ri; dy++) for (let dx = -Ri; dx <= Ri; dx++) for (let dz = -Ri; dz <= Ri; dz++) {
        const d = Math.sqrt(dx * dx + dz * dz + (Math.max(0, dy) * 1.15) ** 2);
        if (d <= R && d > R - 1.35 && (dy >= 0 || Math.hypot(dx, dz) > R - 1)) S(Math.floor(cx) + dx, cy + dy, Math.floor(cz) + dz, capId, 0);
      }
    }
    if (huge) for (let k = 0; k < 4; k++) S(Math.floor(cx) + (k % 2 ? 1 : -1) * 2, y, Math.floor(cz) + (k < 2 ? 1 : -1), B.shroom_blue, 1);
  }

  // ---------- Kylän rakennukset ----------
  buildVillage(S, v) {
    const h = v.h;
    const clearAbove = (x, z, from, to) => { for (let y = from; y <= to; y++) S(x, y, z, 0, 0); };
    // aukio
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) if (dx * dx + dz * dz <= 17) { S(v.x + dx, h, v.z + dz, B.path, 0); clearAbove(v.x + dx, v.z + dz, h + 1, h + 3); }
    // polut
    const path = (x0, z0, x1, z1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 1.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = Math.round(x0 + (x1 - x0) * t), z = Math.round(z0 + (z1 - z0) * t);
        for (const [a, c] of [[0, 0], [1, 0], [0, 1]]) { S(x + a, h, z + c, B.path, 0); S(x + a, h + 1, z + c, 0, 0); }
      }
    };
    for (const ho of v.houses) path(v.x, v.z, ho.x + ho.door[0] * 4, ho.z + ho.door[1] * 4);
    for (const f of v.farms) path(v.x, v.z, f.x, f.z);
    // lyhtypylväs keskellä
    for (let y = h + 1; y <= h + 3; y++) S(v.x, y, v.z, B.cobble, 0);
    S(v.x, h + 4, v.z, B.lamp, 0);
    // pellot
    for (const f of v.farms) {
      for (let dx = -f.hw - 1; dx <= f.hw + 1; dx++) for (let dz = -f.hl - 1; dz <= f.hl + 1; dz++) {
        const X = f.x + dx, Z = f.z + dz;
        clearAbove(X, Z, h + 1, h + 4);
        const edge = Math.abs(dx) === f.hw + 1 || Math.abs(dz) === f.hl + 1;
        if (edge) S(X, h, Z, B.oak_log, 0);
        else {
          S(X, h, Z, B.farmland, 0);
          S(X, h + 1, Z, hash2(this.seed ^ 0xfa, X, Z) < 0.8 ? B.wheat : B.wheat_young, 0);
        }
      }
      // heinäpaalikasa
      const hx = f.x + f.hw + 3, hz = f.z - f.hl;
      for (let k = 0; k < 3; k++) { S(hx, h + 1, hz + k, B.hay, 0); S(hx + 1, h + 1, hz + k, B.hay, 0); clearAbove(hx + 2, hz + k, h + 1, h + 2); }
      S(hx, h + 2, hz + 1, B.hay, 0); S(hx + 1, h + 2, hz, B.hay, 0); S(hx, h + 2, hz + 2, B.hay, 0);
      // lyhty
      S(f.x - f.hw - 1, h + 1, f.z - f.hl - 1, B.oak_log, 0); S(f.x - f.hw - 1, h + 2, f.z - f.hl - 1, B.lamp, 0);
    }
    // sienitalot
    for (const ho of v.houses) {
      const r = ho.r, R = r + 2.2, top = h + ho.wall;
      for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) {
        const X = ho.x + dx, Z = ho.z + dz, d = Math.hypot(dx, dz);
        if (d <= r + 0.5) {
          S(X, h, Z, B.planks, 0);
          clearAbove(X, Z, h + 1, top + 5);
          if (d > r - 0.5) for (let y = h + 1; y <= top; y++) S(X, y, Z, B.stem, 0);
        } else if (d <= R + 0.5) clearAbove(X, Z, h + 1, top + 5);
        // lakki
        for (let dy = 0; dy <= Math.ceil(R); dy++) {
          const dd = Math.sqrt(dx * dx + dz * dz + (dy * 1.2) ** 2);
          if (dd <= R && dd > R - 1.4) S(X, top + dy, Z, ho.cap, 0);
        }
      }
      // ovi
      const ox = ho.x + ho.door[0] * r, oz = ho.z + ho.door[1] * r;
      S(ox, h + 1, oz, 0, 0); S(ox, h + 2, oz, 0, 0);
      S(ox + ho.door[0], h, oz + ho.door[1], B.path, 0);
      // ikkunat muille sivuille
      for (const [wx, wz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (wx === ho.door[0] && wz === ho.door[1]) continue;
        S(ho.x + wx * r, h + 2, ho.z + wz * r, B.glass, 0);
        if (ho.wall > 4) S(ho.x + wx * r, h + 3, ho.z + wz * r, B.glass, 0);
      }
      // sisustus: kattolyhty ja heinäpaali
      S(ho.x, top + 2, ho.z, B.lamp, 0);
      const corners = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      const c = corners[ho.hayCorner];
      S(ho.x + c[0] * 2, h + 1, ho.z + c[1] * 1, B.hay, 0);
    }
  }
}
