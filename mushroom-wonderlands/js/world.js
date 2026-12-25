'use strict';
// ============================================================
//  Maailma: lohkot, palikoiden luku/kirjoitus, verkot (mesh)
// ============================================================

class Chunk {
  constructor(cx, cz) {
    this.cx = cx; this.cz = cz; this.key = ckey(cx, cz);
    this.b = new Uint8Array(CA * CH);
    this.top = new Uint8Array(CA);
    this.maxY = 0;
    this.mesh = null;       // { vao, vbo, quads }
    this.dirty = true;
    this.edits = null;
  }
}
function ckey(cx, cz) { return cx * 65536 + cz; }

function skyFrom(t, y) { return y >= t ? 1 : Math.max(0.2, 0.7 - (t - y) * 0.025); }

class World {
  constructor(gen) {
    this.gen = gen;
    this.chunks = new Map();
    this.edits = new Map();   // chunkKey -> Map(index -> id)
    this.changed = new Set(); // heti uudelleen verkotettavat
  }
  getChunk(cx, cz) { return this.chunks.get(ckey(cx, cz)); }
  getBlock(x, y, z) {
    if (y < 0) return B.bedrock; if (y >= CH) return 0;
    const c = this.chunks.get(ckey(x >> 4, z >> 4));
    if (!c) return 0;
    return c.b[(x & 15) + ((z & 15) << 4) + (y << 8)];
  }
  // törmäyksiin: lataamaton alue on kiinteä
  getBlockC(x, y, z) {
    if (y < 0) return B.bedrock; if (y >= CH) return 0;
    const c = this.chunks.get(ckey(x >> 4, z >> 4));
    if (!c) return B.bedrock;
    return c.b[(x & 15) + ((z & 15) << 4) + (y << 8)];
  }
  isLoaded(x, z) { return this.chunks.has(ckey(Math.floor(x) >> 4, Math.floor(z) >> 4)); }
  skyAt(x, y, z) {
    const c = this.chunks.get(ckey(Math.floor(x) >> 4, Math.floor(z) >> 4));
    if (!c) return 1;
    return skyFrom(c.top[(Math.floor(x) & 15) + ((Math.floor(z) & 15) << 4)], Math.floor(y));
  }
  ensureChunk(cx, cz) {
    const k = ckey(cx, cz);
    let c = this.chunks.get(k);
    if (c) return c;
    c = new Chunk(cx, cz);
    c.edits = this.edits.get(k) || null;
    this.gen.generate(c);
    this.computeTop(c);
    this.chunks.set(k, c);
    return c;
  }
  computeTop(c) {
    const b = c.b;
    let maxY = 0;
    for (let y = CH - 1; y >= 0 && !maxY; y--) { const o = y << 8; for (let i = 0; i < CA; i++) if (b[o + i]) { maxY = y; break; } }
    c.maxY = maxY;
    for (let i = 0; i < CA; i++) {
      let t = 0;
      for (let y = maxY; y >= 0; y--) if (OPAQ[b[i + (y << 8)]]) { t = y + 1; break; }
      c.top[i] = t;
    }
  }
  setBlock(x, y, z, id, record) {
    if (y < 0 || y >= CH) return false;
    const cx = x >> 4, cz = z >> 4;
    const c = this.chunks.get(ckey(cx, cz));
    if (!c) return false;
    const lx = x & 15, lz = z & 15, ci = lx + (lz << 4), i = ci + (y << 8);
    if (c.b[i] === id) return false;
    c.b[i] = id;
    if (record !== false) {
      let m = this.edits.get(c.key);
      if (!m) { m = new Map(); this.edits.set(c.key, m); }
      m.set(i, id); c.edits = m;
    }
    if (id && y > c.maxY) c.maxY = y;
    let t = 0;
    for (let yy = Math.max(c.maxY, y); yy >= 0; yy--) if (OPAQ[c.b[ci + (yy << 8)]]) { t = yy + 1; break; }
    c.top[ci] = t;
    this.changed.add(c);
    const ex = lx === 0 ? -1 : lx === 15 ? 1 : 0, ez = lz === 0 ? -1 : lz === 15 ? 1 : 0;
    const mark = (a, b2) => { const n = this.chunks.get(ckey(cx + a, cz + b2)); if (n) this.changed.add(n); };
    if (ex) mark(ex, 0);
    if (ez) mark(0, ez);
    if (ex && ez) mark(ex, ez);
    return true;
  }
  neighborsReady(c) {
    for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) if (!this.chunks.has(ckey(c.cx + a, c.cz + b2))) return false;
    return true;
  }
  // Pinta, jolle voi syntyä: palauttaa y (jalkojen korkeus) tai -1
  spawnY(x, z) {
    x = Math.floor(x); z = Math.floor(z);
    if (!this.isLoaded(x, z)) return -1;
    const h = this.gen.height(x, z);
    for (let y = h + 1; y >= h - 1; y--) {
      if (SOLID[this.getBlock(x, y - 1, z)] && !SOLID[this.getBlock(x, y, z)] && !SOLID[this.getBlock(x, y + 1, z)]) return y;
    }
    return -1;
  }
  // DDA-säteenseuranta
  raycast(ox, oy, oz, dx, dy, dz, maxD) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity, tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
    let tmx = dx > 0 ? (x + 1 - ox) * tdx : (ox - x) * tdx;
    let tmy = dy > 0 ? (y + 1 - oy) * tdy : (oy - y) * tdy;
    let tmz = dz > 0 ? (z + 1 - oz) * tdz : (oz - z) * tdz;
    if (dx === 0) tmx = Infinity; if (dy === 0) tmy = Infinity; if (dz === 0) tmz = Infinity;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 256; i++) {
      const id = this.getBlock(x, y, z);
      if (id && y >= 0) return { x, y, z, id, nx, ny, nz, t };
      if (tmx < tmy && tmx < tmz) { if (tmx > maxD) break; x += sx; t = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (tmy < tmz) { if (tmy > maxD) break; y += sy; t = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
      else { if (tmz > maxD) break; z += sz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
    }
    return null;
  }
  exportEdits() {
    const out = {};
    for (const [k, m] of this.edits) {
      if (!m.size) continue;
      const cx = Math.round(k / 65536), cz = k - cx * 65536;
      const arr = []; for (const [i, id] of m) arr.push(i, id);
      out[cx + ',' + cz] = arr;
    }
    return out;
  }
  importEdits(obj) {
    this.edits.clear();
    if (!obj) return;
    for (const s in obj) {
      const [cx, cz] = s.split(',').map(Number);
      const arr = obj[s], m = new Map();
      for (let i = 0; i < arr.length; i += 2) m.set(arr[i], arr[i + 1]);
      this.edits.set(ckey(cx, cz), m);
    }
  }
}

// ============================================================
//  Verkotus (mesher)
//  Kärkipiste: 8 tavua = x,y,z,liput | u,v,kerros,valo
//  liput: bitti0 hehku, bitti1 huojunta, bitit 2-7 taivasvalo
// ============================================================
const PP = 18, PL = PP * PP;
const PB = new Uint8Array(PL * (CH + 2));
const PT = new Int16Array(PL);
const MAXQ = 160000;
let MBUF = new Uint8Array(MAXQ * 32);

// Tahkot: 0 +X, 1 -X, 2 +Y, 3 -Y, 4 +Z, 5 -Z
const FNORM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const FCORN = [
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
];
const FUV = [[0, 1], [1, 1], [1, 0], [0, 0]];
const FSHADE = [0.72, 0.72, 1.0, 0.55, 0.86, 0.86];
const AOL = [0.5, 0.68, 0.84, 1.0];
const AXOFF = [1, PL, PP]; // x, y, z padded-askeleet
const NOFF = [], AOOFF = [], SKYOFF = [];
for (let f = 0; f < 6; f++) {
  const n = FNORM[f];
  const O = n[0] * AXOFF[0] + n[1] * AXOFF[1] + n[2] * AXOFF[2];
  NOFF.push(O);
  const tang = [0, 1, 2].filter(a => n[a] === 0);
  const ao = [], sk = [];
  for (let c = 0; c < 4; c++) {
    const cr = FCORN[f][c];
    const d1 = cr[tang[0]] ? 1 : -1, d2 = cr[tang[1]] ? 1 : -1;
    const o1 = O + d1 * AXOFF[tang[0]], o2 = O + d2 * AXOFF[tang[1]];
    ao.push([o1, o2, o1 + d2 * AXOFF[tang[1]]]);
    // taivasvalon sarakkeet (vain vaakasuorat akselit)
    const base = n[0] + n[2] * PP;
    const cols = [base];
    const hx = tang.includes(0) ? (cr[0] ? 1 : -1) : 0, hz = tang.includes(2) ? (cr[2] ? 1 : -1) : 0;
    if (hx) cols.push(base + hx);
    if (hz) cols.push(base + hz * PP);
    if (hx && hz) cols.push(base + hx + hz * PP);
    sk.push(cols);
  }
  AOOFF.push(ao); SKYOFF.push(sk);
}
const CROSSQ = [
  [[0, 0, 0], [1, 0, 1], [1, 1, 1], [0, 1, 0]],
  [[1, 0, 1], [0, 0, 0], [0, 1, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 0, 0], [1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [0, 0, 1], [0, 1, 1], [1, 1, 0]],
];

function meshChunk(world, ch) {
  const ymax = Math.min(ch.maxY + 1, CH - 1);
  // täytä täytetty taulukko 3x3 lohkosta
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const n = world.chunks.get(ckey(ch.cx + dx, ch.cz + dz));
    const lx0 = dx === -1 ? 15 : 0, lx1 = dx === 1 ? 0 : 15;
    const lz0 = dz === -1 ? 15 : 0, lz1 = dz === 1 ? 0 : 15;
    const px0 = dx === -1 ? 0 : dx === 0 ? 1 : 17, pz0 = dz === -1 ? 0 : dz === 0 ? 1 : 17;
    for (let lz = lz0; lz <= lz1; lz++) for (let lx = lx0; lx <= lx1; lx++) {
      const px = px0 + lx - lx0, pz = pz0 + lz - lz0, pc = px + pz * PP, ci = lx + (lz << 4);
      PT[pc] = n ? n.top[ci] : 0;
      PB[pc] = B.bedrock;
      if (n) { const b = n.b; for (let y = 0; y <= ymax; y++) PB[pc + (y + 1) * PL] = b[ci + (y << 8)]; }
      else for (let y = 0; y <= ymax; y++) PB[pc + (y + 1) * PL] = 0;
      PB[pc + (ymax + 2) * PL] = 0;
    }
  }
  let q = 0, o = 0;
  const buf = MBUF;
  const ao = [0, 0, 0, 0], sky = [0, 0, 0, 0];
  for (let y = 0; y <= ch.maxY; y++) {
    for (let z = 0; z < 16; z++) {
      for (let x = 0; x < 16; x++) {
        const pi = (x + 1) + (z + 1) * PP + (y + 1) * PL;
        const id = PB[pi];
        if (!id) continue;
        if (q >= MAXQ - 8) break;
        if (CROSS[id]) {
          const layer = FACES[id][0];
          const sk = Math.round(skyFrom(PT[(x + 1) + (z + 1) * PP], y) * 63);
          const flags = EMIS[id] | 2 | (sk << 2);
          const light = 230;
          for (let qq = 0; qq < 4; qq++) {
            const cq = CROSSQ[qq];
            for (let c = 0; c < 4; c++) {
              buf[o] = x + cq[c][0]; buf[o + 1] = y + cq[c][1]; buf[o + 2] = z + cq[c][2]; buf[o + 3] = flags;
              buf[o + 4] = FUV[c][0]; buf[o + 5] = FUV[c][1]; buf[o + 6] = layer; buf[o + 7] = light;
              o += 8;
            }
            q++;
          }
          continue;
        }
        const faces = FACES[id], em = EMIS[id];
        for (let f = 0; f < 6; f++) {
          const nb = PB[pi + NOFF[f]];
          if (OPAQ[nb]) continue;
          if (nb === id && SELFCULL[id]) continue;
          const AO = AOOFF[f], SK = SKYOFF[f], sy = y + FNORM[f][1];
          const colBase = (x + 1) + (z + 1) * PP;
          for (let c = 0; c < 4; c++) {
            const a = AO[c];
            const s1 = OPAQ[PB[pi + a[0]]], s2 = OPAQ[PB[pi + a[1]]], s3 = OPAQ[PB[pi + a[2]]];
            ao[c] = s1 && s2 ? 0 : 3 - (s1 + s2 + s3);
            const cols = SK[c]; let s = 0;
            for (let k = 0; k < cols.length; k++) s += skyFrom(PT[colBase + cols[k]], sy);
            sky[c] = s / cols.length;
          }
          const flip = ao[0] + ao[2] < ao[1] + ao[3];
          const layer = faces[f], sh = FSHADE[f], corn = FCORN[f];
          for (let k = 0; k < 4; k++) {
            const c = flip ? (k + 1) & 3 : k;
            const cr = corn[c];
            buf[o] = x + cr[0]; buf[o + 1] = y + cr[1]; buf[o + 2] = z + cr[2];
            buf[o + 3] = em | (Math.round(sky[c] * 63) << 2);
            buf[o + 4] = FUV[c][0]; buf[o + 5] = FUV[c][1]; buf[o + 6] = layer;
            buf[o + 7] = em ? 255 : Math.round(AOL[ao[c]] * sh * 255);
            o += 8;
          }
          q++;
        }
      }
    }
  }
  return q;
}

// Yksittäisen esineen/palikan verkko (käsi, kuvakkeet 3D:nä)
function meshItem(id, out) {
  let o = 0;
  const d = itemDef(id);
  const put = (corn, layer, light, f) => {
    for (let c = 0; c < 4; c++) {
      out[o] = corn[c][0]; out[o + 1] = corn[c][1]; out[o + 2] = corn[c][2]; out[o + 3] = (63 << 2) | (d.emissive ? 1 : 0);
      out[o + 4] = FUV[c][0]; out[o + 5] = FUV[c][1]; out[o + 6] = layer; out[o + 7] = light;
      o += 8;
    }
  };
  if (d.isItem || d.cross) {
    const layer = d.isItem ? d.layer : FACES[id][0];
    put([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], layer, 255);
    put([[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], layer, 200);
    return 2;
  }
  for (let f = 0; f < 6; f++) put(FCORN[f], FACES[id][f], Math.round(FSHADE[f] * 255), f);
  return 6;
}
