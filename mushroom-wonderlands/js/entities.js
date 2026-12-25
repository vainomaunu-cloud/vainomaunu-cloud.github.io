'use strict';
// ============================================================
//  Olennot: fysiikka, mallit ja tekoäly
// ============================================================

const ETYPES = {
  ant: { name: 'Jättimuurahainen', w: 0.42, h: 0.62, hp: 12, speed: 4.4, dmg: 2, hostile: true, reach: 1.35 },
  spider: { name: 'Jättihämähäkki', w: 0.66, h: 0.85, hp: 16, speed: 5.0, dmg: 3, hostile: true, reach: 1.6, leap: true },
  beetle: { name: 'Sarvikuoriainen', w: 0.6, h: 0.95, hp: 30, speed: 2.9, dmg: 4, hostile: true, reach: 1.65, kb: 1.8 },
  wasp: { name: 'Jättiampiainen', w: 0.38, h: 0.6, hp: 10, speed: 5.2, dmg: 3, hostile: true, reach: 1.2, fly: true },
  hopper: { name: 'Heinäsirkka', w: 0.5, h: 1.0, hp: 24, speed: 3 },
  villager: { name: 'Sienikyläläinen', w: 0.3, h: 1.0, hp: 20, speed: 1.5 },
};
let ENT_ID = 1;

class Mob {
  constructor(type, x, y, z) {
    const d = ETYPES[type];
    this.id = ENT_ID++; this.type = type; this.def = d;
    this.x = x; this.y = y; this.z = z; this.vx = 0; this.vy = 0; this.vz = 0;
    this.w = d.w; this.h = d.h; this.hp = d.hp;
    this.yaw = Math.random() * TAU; this.yawT = this.yaw; this.pitch = 0;
    this.onGround = false; this.hitH = false;
    this.walk = 0; this.amp = 0; this.hurtT = 0; this.kbT = 0; this.attackCd = 0; this.leapCd = 0;
    this.wanderT = Math.random() * 3; this.moving = false; this.hopCd = 1 + Math.random() * 3;
    this.dead = false; this.tamed = false; this.sitting = false; this.rider = null; this.charge = 0; this.glide = false;
    this.seed = Math.random();
    this.color = 0;
  }
}

// ---------------- Fysiikka ----------------
function boxOverlapsSolid(world, x, y, z, w, h) {
  const x0 = Math.floor(x - w), x1 = Math.floor(x + w - 1e-7), y0 = Math.floor(y), y1 = Math.floor(y + h - 1e-7), z0 = Math.floor(z - w), z1 = Math.floor(z + w - 1e-7);
  for (let by = y0; by <= y1; by++) for (let bz = z0; bz <= z1; bz++) for (let bx = x0; bx <= x1; bx++) if (SOLID[world.getBlockC(bx, by, bz)]) return true;
  return false;
}
function moveAxis(world, e, axis, d) {
  if (d === 0) return false;
  if (axis === 0) e.x += d; else if (axis === 1) e.y += d; else e.z += d;
  const x0 = Math.floor(e.x - e.w), x1 = Math.floor(e.x + e.w - 1e-7);
  const y0 = Math.floor(e.y), y1 = Math.floor(e.y + e.h - 1e-7);
  const z0 = Math.floor(e.z - e.w), z1 = Math.floor(e.z + e.w - 1e-7);
  let hit = false;
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (!SOLID[world.getBlockC(x, y, z)]) continue;
    hit = true;
    if (axis === 0) e.x = d > 0 ? Math.min(e.x, x - e.w - 1e-4) : Math.max(e.x, x + 1 + e.w + 1e-4);
    else if (axis === 1) e.y = d > 0 ? Math.min(e.y, y - e.h - 1e-4) : Math.max(e.y, y + 1);
    else e.z = d > 0 ? Math.min(e.z, z - e.w - 1e-4) : Math.max(e.z, z + 1 + e.w + 1e-4);
  }
  return hit;
}
function physMove(world, e, dt) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy), Math.abs(e.vz)) * dt / 0.3));
  const sdt = dt / steps;
  let ground = false; e.hitH = false;
  for (let s = 0; s < steps; s++) {
    if (moveAxis(world, e, 1, e.vy * sdt)) { if (e.vy < 0) ground = true; e.vy = 0; }
    if (moveAxis(world, e, 0, e.vx * sdt)) { e.hitH = true; e.vx = 0; }
    if (moveAxis(world, e, 2, e.vz * sdt)) { e.hitH = true; e.vz = 0; }
  }
  e.onGround = ground;
}
function unstuck(world, e) {
  let n = 0;
  while (boxOverlapsSolid(world, e.x, e.y, e.z, e.w, e.h) && n < 6) { e.y = Math.floor(e.y) + 1; n++; }
}

// ---------------- Mallien apurit ----------------
function partM(parent, px, py, pz, rx, ry, rz) {
  const m = mpush(parent); M4.translate(m, m, px, py, pz);
  if (ry) M4.rotY(m, m, ry); if (rx) M4.rotX(m, m, rx); if (rz) M4.rotZ(m, m, rz);
  return m;
}
function boxAt(parent, ox, oy, oz, sx, sy, sz, c, emis) {
  const m = mpush(parent); M4.translate(m, m, ox, oy, oz); R.box(m, sx, sy, sz, c, emis); mpop();
}
const COL = {
  eye: [0.07, 0.05, 0.06], white: [1, 1, 1], blush: [0.96, 0.58, 0.64],
  stem: [0.94, 0.89, 0.79], legs: [0.62, 0.44, 0.3],
};
const HAND_M = M4.create();

// Sieniukkeli (pelaaja ja kyläläiset)
function drawMushroomGuy(root, o) {
  const sw = Math.sin(o.walk) * o.amp;
  for (const s of [-1, 1]) { const m = partM(root, s * 0.09, 0.22, 0, sw * s, 0, 0); boxAt(m, 0, -0.11, 0, 0.13, 0.22, 0.14, o.legs); mpop(); }
  boxAt(root, 0, 0.40, 0, 0.36, 0.36, 0.30, o.body);
  if (o.apron) boxAt(root, 0, 0.36, -0.155, 0.28, 0.26, 0.02, o.apron);
  for (const s of [-1, 1]) {
    let rx = -sw * s, rz = s * 0.1;
    if (s === 1 && o.swing > 0) { rx = -1.1 - Math.sin(o.swing * Math.PI) * 1.0; rz = 0.2; }
    else if (s === 1 && o.holding) rx -= 0.35;
    if (o.riding) { rx = -0.9; }
    const m = partM(root, s * 0.23, 0.55, 0, rx, 0, rz);
    boxAt(m, 0, -0.13, 0, 0.1, 0.28, 0.1, o.body);
    if (s === 1) { HAND_M.set(m); M4.translate(HAND_M, HAND_M, 0, -0.27, -0.02); }
    mpop();
  }
  const h = partM(root, 0, 0.58, 0, o.pitch, 0, 0);
  boxAt(h, 0, 0.07, 0, 0.32, 0.14, 0.28, o.body);
  for (const s of [-1, 1]) {
    boxAt(h, s * 0.07, 0.085, -0.145, 0.06, 0.08, 0.02, COL.eye);
    boxAt(h, s * 0.07 - 0.012, 0.105, -0.157, 0.022, 0.022, 0.01, COL.white, true);
    boxAt(h, s * 0.125, 0.035, -0.143, 0.05, 0.025, 0.01, COL.blush);
  }
  boxAt(h, 0, 0.18, 0, 0.8, 0.16, 0.8, o.cap);
  boxAt(h, 0, 0.29, 0, 0.56, 0.06, 0.56, o.cap);
  const sp = o.spot;
  if (sp) {
    boxAt(h, 0.12, 0.325, 0.1, 0.12, 0.02, 0.12, sp); boxAt(h, -0.14, 0.325, -0.1, 0.1, 0.02, 0.1, sp);
    boxAt(h, 0.3, 0.265, -0.25, 0.1, 0.02, 0.1, sp); boxAt(h, -0.28, 0.265, 0.27, 0.1, 0.02, 0.1, sp);
    boxAt(h, 0.401, 0.18, 0.12, 0.02, 0.08, 0.14, sp); boxAt(h, -0.401, 0.19, -0.1, 0.02, 0.07, 0.1, sp);
    boxAt(h, -0.15, 0.18, -0.401, 0.14, 0.08, 0.02, sp); boxAt(h, 0.2, 0.17, 0.401, 0.1, 0.07, 0.02, sp);
    boxAt(h, 0.22, 0.2, -0.401, 0.06, 0.05, 0.02, sp);
  }
  if (o.hat) { boxAt(h, 0, 0.355, 0, 0.3, 0.07, 0.3, o.hat); }
  mpop();
}

function legPair(root, z, side, splay, swing, len1, len2, c, y) {
  const m1 = partM(root, side * 0.2, y, z, 0, splay + swing, side * 2.0);
  boxAt(m1, 0, -len1 / 2, 0, 0.07, len1, 0.07, c);
  const m2 = partM(m1, 0, -len1, 0, 0, 0, side * -1.5);
  boxAt(m2, 0, -len2 / 2, 0, 0.06, len2, 0.06, c);
  mpop(2);
}

function drawMob(m, G) {
  const sky = G.world.skyAt(m.x, m.y + 0.5, m.z);
  R.entLight(sky, m.hurtT > 0 ? 1 : 0);
  const root = mpush(R.ident);
  M4.translate(root, root, m.x, m.y, m.z); M4.rotY(root, root, m.yaw);
  const sw = Math.sin(m.walk) * m.amp;
  switch (m.type) {
    case 'ant': {
      const c = m.color ? [0.48, 0.14, 0.08] : [0.13, 0.11, 0.11], dk = [0.08, 0.06, 0.05];
      boxAt(root, 0, 0.38, 0.42, 0.5, 0.42, 0.62, c);
      boxAt(root, 0, 0.36, -0.05, 0.3, 0.26, 0.36, c);
      const hd = partM(root, 0, 0.42, -0.4, Math.sin(m.walk * 0.5) * 0.08, 0, 0);
      boxAt(hd, 0, 0, -0.02, 0.4, 0.34, 0.34, c);
      for (const s of [-1, 1]) {
        boxAt(hd, s * 0.205, 0.06, -0.08, 0.03, 0.12, 0.12, dk);
        const mn = partM(hd, s * 0.1, -0.1, -0.2, 0, s * (0.3 + Math.sin(m.walk * 2) * 0.15), 0); boxAt(mn, 0, 0, -0.08, 0.06, 0.06, 0.18, dk); mpop();
        const an = partM(hd, s * 0.09, 0.15, -0.12, -0.5 + Math.sin(m.walk + s) * 0.2, s * 0.4, 0); boxAt(an, 0, 0.17, 0, 0.03, 0.34, 0.03, dk); mpop();
      }
      mpop();
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const z = -0.2 + i * 0.15, swing = Math.sin(m.walk + i * 2 + (s > 0 ? Math.PI : 0)) * m.amp * 0.6;
        const l = partM(root, s * 0.13, 0.36, z, 0, (i - 1) * 0.5 * s + swing, s * 0.95); boxAt(l, 0, -0.24, 0, 0.05, 0.48, 0.05, dk); mpop();
      }
      break;
    }
    case 'spider': {
      const c = [0.17, 0.13, 0.12], hair = [0.24, 0.19, 0.16];
      boxAt(root, 0, 0.5, -0.22, 0.62, 0.42, 0.6, c);
      boxAt(root, 0, 0.62, 0.45, 0.9, 0.7, 0.95, hair);
      boxAt(root, 0, 0.98, 0.45, 0.3, 0.02, 0.5, [0.62, 0.1, 0.08]);
      boxAt(root, 0, 0.98, 0.25, 0.5, 0.02, 0.12, [0.62, 0.1, 0.08]);
      for (const [x, y] of [[-0.18, 0.6], [0.18, 0.6], [-0.08, 0.64], [0.08, 0.64], [-0.22, 0.5], [0.22, 0.5], [-0.1, 0.52], [0.1, 0.52]]) boxAt(root, x, y, -0.53, 0.07, 0.07, 0.02, [1, 0.15, 0.1], true);
      for (const s of [-1, 1]) { const f = partM(root, s * 0.1, 0.36, -0.52, 0.3, 0, 0); boxAt(f, 0, -0.06, 0, 0.07, 0.14, 0.07, [0.1, 0.08, 0.08]); mpop(); }
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const splay = s * (-0.9 + i * 0.6), swing = Math.sin(m.walk + i * 1.6 + (s > 0 ? Math.PI : 0)) * m.amp * 0.5;
        legPair(root, -0.4 + i * 0.13, s, splay, swing, 0.55, 0.75, c, 0.5);
      }
      break;
    }
    case 'beetle': {
      const c = m.color ? [0.48, 0.18, 0.5] : [0.14, 0.42, 0.34], dk = [0.08, 0.09, 0.08];
      boxAt(root, 0, 0.5, 0.12, 1.0, 0.56, 1.1, c);
      boxAt(root, 0, 0.83, 0.12, 0.8, 0.12, 0.9, c.map(v => v * 1.15));
      boxAt(root, 0, 0.895, 0.12, 0.04, 0.02, 0.9, dk);
      boxAt(root, 0, 0.42, -0.55, 0.5, 0.36, 0.3, dk);
      const hn = partM(root, 0, 0.52, -0.66, -0.55 + Math.sin(m.walk * 0.5) * 0.08, 0, 0);
      boxAt(hn, 0, 0.22, 0, 0.1, 0.48, 0.1, dk); boxAt(hn, 0, 0.42, -0.08, 0.08, 0.08, 0.16, dk); mpop();
      for (const s of [-1, 1]) boxAt(root, s * 0.2, 0.48, -0.7, 0.06, 0.06, 0.02, [0.9, 0.8, 0.3], true);
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const swing = Math.sin(m.walk + i * 2 + (s > 0 ? Math.PI : 0)) * m.amp * 0.5;
        legPair(root, -0.25 + i * 0.3, s, s * (-0.6 + i * 0.6), swing, 0.3, 0.42, dk, 0.35);
      }
      break;
    }
    case 'wasp': {
      const yl = [0.98, 0.78, 0.12], bk = [0.1, 0.08, 0.06];
      const bob = Math.sin(G.time * 6 + m.seed * 10) * 0.05;
      M4.translate(root, root, 0, bob, 0);
      boxAt(root, 0, 0.35, -0.05, 0.32, 0.3, 0.32, bk);
      const ab = partM(root, 0, 0.33, 0.1, 0.45, 0, 0);
      boxAt(ab, 0, 0, 0.28, 0.34, 0.32, 0.52, yl);
      boxAt(ab, 0, 0, 0.18, 0.36, 0.34, 0.08, bk); boxAt(ab, 0, 0, 0.36, 0.36, 0.34, 0.08, bk);
      boxAt(ab, 0, 0, 0.6, 0.04, 0.04, 0.16, bk);
      mpop();
      boxAt(root, 0, 0.38, -0.32, 0.3, 0.28, 0.24, yl);
      for (const s of [-1, 1]) boxAt(root, s * 0.12, 0.42, -0.4, 0.1, 0.16, 0.1, bk);
      const flap = Math.sin(G.time * 40 + m.seed * 5) * 0.5;
      for (const s of [-1, 1]) { const wg = partM(root, s * 0.12, 0.5, -0.05, 0, 0, s * (0.25 + flap)); boxAt(wg, s * 0.35, 0, 0.08, 0.7, 0.02, 0.3, [0.82, 0.9, 0.96]); mpop(); }
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const l = partM(root, s * 0.1, 0.22, -0.12 + i * 0.1, 0.4, 0, s * 0.3); boxAt(l, 0, -0.14, 0, 0.04, 0.28, 0.04, bk); mpop(); }
      break;
    }
    case 'hopper': drawHopper(root, m, G); break;
    case 'villager': {
      const caps = [[0.55, 0.32, 0.18], [0.85, 0.5, 0.16], [0.52, 0.3, 0.66], [0.82, 0.2, 0.36]];
      M4.scale(root, root, 1.1, 1.1, 1.1);
      drawMushroomGuy(root, { walk: m.walk, amp: m.amp, pitch: m.pitch, cap: caps[m.color % 4], spot: [0.96, 0.92, 0.84], body: [0.9, 0.84, 0.72], legs: [0.36, 0.26, 0.18], apron: [0.3, 0.5, 0.22], swing: 0, hat: m.color === 0 ? [0.86, 0.74, 0.36] : null });
      break;
    }
  }
  mpop();
}

function drawHopper(root, m, G) {
  const g = m.color ? [0.68, 0.76, 0.26] : [0.46, 0.8, 0.3], dg = m.color ? [0.46, 0.54, 0.16] : [0.3, 0.58, 0.18], br = [0.25, 0.16, 0.1];
  const air = !m.onGround;
  const sw = Math.sin(m.walk) * m.amp;
  // ruumis
  const body = partM(root, 0, 0, 0, air ? -0.15 : 0, 0, 0);
  boxAt(body, 0, 0.56, 0.38, 0.42, 0.4, 0.9, g);
  for (let i = 0; i < 4; i++) boxAt(body, 0, 0.56, 0.05 + i * 0.2, 0.44, 0.42, 0.03, dg);
  boxAt(body, 0, 0.63, -0.25, 0.48, 0.5, 0.46, g);
  boxAt(body, 0, 0.9, -0.25, 0.4, 0.06, 0.4, dg);
  const hd = partM(body, 0, 0.7, -0.55, Math.sin(G.time * 1.3 + m.seed * 6) * 0.08, 0, 0);
  boxAt(hd, 0, 0.02, -0.05, 0.4, 0.52, 0.34, g);
  boxAt(hd, 0, -0.18, -0.2, 0.24, 0.16, 0.06, dg);
  for (const s of [-1, 1]) {
    boxAt(hd, s * 0.205, 0.1, -0.08, 0.04, 0.17, 0.15, br);
    boxAt(hd, s * 0.22, 0.14, -0.12, 0.01, 0.04, 0.04, COL.white, true);
    const an = partM(hd, s * 0.08, 0.26, -0.12, -0.7 + Math.sin(G.time * 2 + s + m.seed * 9) * 0.15, s * 0.25, 0);
    boxAt(an, 0, 0.36, 0, 0.03, 0.72, 0.03, dg); mpop();
  }
  mpop();
  // siivet
  if (m.glide || (air && m.vy < 0 && m.rider)) {
    const flap = Math.sin(G.time * 28) * 0.35;
    for (const s of [-1, 1]) { const wg = partM(body, s * 0.18, 0.86, -0.15, 0, 0, s * (0.15 + flap)); boxAt(wg, s * 0.55, 0, 0.3, 1.1, 0.03, 0.7, [0.72, 0.86, 0.56]); mpop(); }
  } else for (const s of [-1, 1]) boxAt(body, s * 0.1, 0.8, 0.22, 0.17, 0.06, 1.0, dg);
  // satula kesytetyllä
  if (m.tamed) {
    boxAt(body, 0, 0.89, -0.12, 0.5, 0.08, 0.56, [0.58, 0.16, 0.12]);
    boxAt(body, 0, 0.94, 0.12, 0.5, 0.08, 0.08, [0.46, 0.12, 0.1]);
    for (const s of [-1, 1]) boxAt(body, s * 0.25, 0.66, -0.12, 0.03, 0.46, 0.12, [0.46, 0.12, 0.1]);
  }
  mpop();
  // takajalat (isot)
  const ext = air ? 1 : clamp(m.charge, 0, 1) * -0.4;
  for (const s of [-1, 1]) {
    const fem = partM(root, s * 0.27, 0.62, 0.0, -0.3 + ext * 0.5, 0, 0);
    boxAt(fem, 0, 0.1, 0.36, 0.13, 0.24, 0.78, g);
    boxAt(fem, s * 0.068, 0.1, 0.36, 0.01, 0.12, 0.6, dg);
    const tib = partM(fem, 0, 0.12, 0.74, 0.6 - ext * 1.1, 0, 0);
    boxAt(tib, 0, -0.45, 0, 0.07, 0.9, 0.07, dg);
    mpop(2);
  }
  // etujalat
  for (let i = 0; i < 2; i++) for (const s of [-1, 1]) {
    const swing = Math.sin(m.walk + i * 2 + (s > 0 ? Math.PI : 0)) * m.amp * 0.6;
    const l = partM(root, s * 0.2, 0.48, -0.42 + i * 0.25, swing, 0, s * 0.35);
    boxAt(l, 0, -0.22, 0, 0.05, 0.46, 0.05, dg); mpop();
  }
}

// ---------------- Hiukkaset ----------------
class Particles {
  constructor() { this.list = []; }
  spawn(x, y, z, c, n, speed, size, life, grav, emis) {
    for (let i = 0; i < n; i++) {
      if (this.list.length > 600) this.list.shift();
      this.list.push({ x, y, z, vx: (Math.random() - 0.5) * speed, vy: Math.random() * speed * 0.8 + speed * 0.2, vz: (Math.random() - 0.5) * speed, c, s: size * (0.6 + Math.random() * 0.6), life: life * (0.6 + Math.random() * 0.6), grav: grav === undefined ? 14 : grav, emis });
    }
  }
  blockBreak(x, y, z, id) {
    const t = TEXTURES[FACES[id] ? FACES[id][0] : 0];
    const c = t.avg;
    for (let i = 0; i < 18; i++) {
      const k = 0.8 + Math.random() * 0.35;
      this.list.push({ x: x + 0.2 + Math.random() * 0.6, y: y + 0.2 + Math.random() * 0.6, z: z + 0.2 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4 + 1, vz: (Math.random() - 0.5) * 4, c: [c[0] * k, c[1] * k, c[2] * k], s: 0.08 + Math.random() * 0.07, life: 0.5 + Math.random() * 0.5, grav: 16, emis: EMIS[id] });
    }
  }
  update(world, dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.life <= 0) { L.splice(i, 1); continue; }
      p.vy -= p.grav * dt;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt;
      if (SOLID[world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz))]) { p.vx *= 0.4; p.vz *= 0.4; p.vy = 0; }
      else { p.x = nx; p.y = ny; p.z = nz; }
    }
  }
  draw(world) {
    const m = M4.create();
    for (const p of this.list) {
      R.entLight(world.skyAt(p.x, p.y, p.z), 0);
      M4.ident(m); M4.translate(m, m, p.x, p.y, p.z);
      R.box(m, p.s, p.s, p.s, p.c, p.emis);
    }
  }
}
