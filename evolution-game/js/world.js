'use strict';
// ================= Maailman generointi ja tausta =================
const World = { rocks: [], far: [], dyn: [], floor: null, floorH: null, wallL: null, wallR: null, grad: null, dark: null, dctx: null };
const FLOOR_CV_H = 80;

function floorY(x) { const i = clamp(Math.round(x / 2), 0, World.floorH.length - 1); return World.floorH[i]; }
function wallXL(y) { return 30 + 6 * Math.sin(y * 0.021 + 1.3) + 4 * Math.sin(y * 0.053 + 0.4) + 2 * Math.sin(y * 0.13); }
function wallXR(y) { return WORLD_W - (30 + 6 * Math.sin(y * 0.019 + 2.1) + 4 * Math.sin(y * 0.047 + 3.4) + 2 * Math.sin(y * 0.11 + 1)); }

function genWorld(seed) {
  const R = rng(seed);
  // Vesigradientti (1 px leveä, korkeus SKY + WORLD_H)
  const gH = SKY + WORLD_H, gc = cvs(1, gH), gx = gc.getContext('2d');
  for (let y = 0; y < gH; y += 2) { const wy = y - SKY; gx.fillStyle = waterAt(Math.floor(wy / 6) * 6); gx.fillRect(0, y, 1, 2); }
  World.grad = gc;

  // Pohja
  const p1 = R() * 6, p2 = R() * 6, p3 = R() * 6, n = WORLD_W / 2 + 2;
  World.floorH = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2; World.floorH[i] = WORLD_H - 22 - (9 + 7 * Math.sin(x * 0.011 + p1) + 4 * Math.sin(x * 0.029 + p2) + 2 * Math.sin(x * 0.07 + p3)); }
  const fc = cvs(WORLD_W, FLOOR_CV_H), fx = fc.getContext('2d'), fy0 = WORLD_H - FLOOR_CV_H;
  for (let x = 0; x < WORLD_W; x++) {
    const top = Math.round(floorY(x) - fy0);
    for (let y = Math.max(0, top); y < FLOOR_CV_H; y++) {
      const d = y - top;
      let c = d < 1 ? '#4b3f78' : d < 3 ? '#2e2652' : '#181230';
      if (d >= 3 && hash2(x >> 1, y >> 1) % 9 === 0) c = '#231b40';
      if (d >= 3 && hash2(x, y) % 53 === 0) c = '#3a3060';
      fx.fillStyle = c; fx.fillRect(x, y, 1, 1);
    }
  }
  World.floor = fc;
  World.dyn = [];
  // Pohjan koristeet: putkimadot, lähteet, hehkuvat vuokot
  for (let x = 80; x < WORLD_W - 80; x += 60 + R() * 120) {
    const r = R(), ty = Math.round(floorY(x) - fy0) + 1;
    if (r < 0.45) { const k = 2 + (R() * 4 | 0); for (let i = 0; i < k; i++) dTube(fx, x + i * 3, ty, 5 + (R() * 9 | 0)); }
    else if (r < 0.62) {
      const h = 10 + (R() * 10 | 0);
      for (let i = 0; i < h; i++) { const w = 7 - Math.floor(i / h * 4); px(fx, x - (w >> 1), ty - i, i % 3 ? '#3b2f4f' : '#2a2238', w, 1); }
      World.dyn.push({ type: 'vent', x, y: floorY(x) + 1, h, ph: R() * 6, light: { r: 46, col: '#ff8a3a' } });
    } else if (r < 0.85) World.dyn.push({ type: 'glow', x, y: floorY(x) + 1, col: R() < 0.5 ? '#7affd4' : '#c79bff', ph: R() * 6, light: { r: 20 } });
  }

  // Seinät
  const mkWall = (left) => {
    const w = 52, c = cvs(w, WORLD_H), x = c.getContext('2d');
    for (let y = 0; y < WORLD_H; y++) {
      const pal = ROCKPAL[zoneAt(y)], edge = left ? wallXL(y) : wallXR(y) - (WORLD_W - w);
      for (let i = 0; i < w; i++) {
        const inside = left ? i < edge : i > edge; if (!inside) continue;
        const d = Math.abs(i - edge);
        let col = d < 1.2 ? pal.dark : d < 3 ? pal.rim : pal.base;
        if (d >= 3 && hash2(i >> 1, y >> 1) % 7 === 0) col = pal.dot;
        x.fillStyle = col; x.fillRect(i, y, 1, 1);
      }
    }
    return c;
  };
  World.wallL = mkWall(true); World.wallR = mkWall(false);

  // Kalliosaarekkeet
  World.rocks = [];
  for (let z = 0; z < NZ; z++) {
    let placed = 0, tries = 0;
    while (placed < 10 && tries++ < 200) {
      const wx = 160 + R() * (WORLD_W - 320);
      const wy = zoneTop(z) + 90 + R() * (ZONE_H - (z === 0 ? 230 : 160));
      if (z === 0 && Math.abs(wx - WORLD_W / 2) < 260) continue;
      if (World.rocks.some(r => Math.abs(r.mx - wx) < 260 && Math.abs(r.my - wy) < 170)) continue;
      World.rocks.push(genRock(R, z, wx, wy)); placed++;
    }
  }

  // Kaukaiset siluetit (parallaksi)
  World.far = [];
  for (let z = 0; z < NZ; z++) for (let i = 0; i < 8; i++) {
    const w = 160 + R() * 220 | 0, h = 70 + R() * 120 | 0, wy = zoneTop(z) + R() * ZONE_H;
    const c = cvs(w, h), x = c.getContext('2d'), col = mixHex(waterAt(wy), '#02040c', 0.22);
    x.fillStyle = col;
    const n = 5 + (R() * 4 | 0);
    for (let k = 0; k < n; k++) {
      const r = h * (0.25 + R() * 0.25), ccx = r + R() * (w - 2 * r), ccy = h * 0.4 + R() * h * 0.3;
      for (let yy = -r; yy <= r; yy += 2) { const ww = Math.sqrt(r * r - yy * yy); x.fillRect(Math.round(ccx - ww), Math.round(ccy + yy), Math.round(ww * 2), 2); }
    }
    World.far.push({ x: R() * (WORLD_W * 0.6 + 700) - 100, y: wy - h / 2, c });
  }
  World.dark = cvs(10, 10); World.dctx = World.dark.getContext('2d');
}

function genRock(R, z, wx, wy) {
  const w = 70 + (R() * 130 | 0), h = 36 + (R() * 56 | 0), pad = 52, H = pad + Math.ceil(h * 1.2) + 2;
  const circ = [];
  const n = 4 + (R() * 4 | 0);
  for (let i = 0; i < n; i++) {
    const r = Math.min(h * (0.28 + R() * 0.25), w / 2 - 1);
    circ.push({ x: r + R() * (w - 2 * r), y: pad + h * 0.35 + R() * h * 0.35, r });
  }
  circ.push({ x: w / 2, y: pad + h / 2, r: Math.min(h * 0.48, w / 2 - 1) });
  const mask = new Uint8Array(w * H), topY = new Int16Array(w).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    if (circ.some(c => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r * c.r)) { mask[y * w + x] = 1; if (topY[x] < 0) topY[x] = y; }
  }
  let maxY = 0; for (let i = 0; i < mask.length; i++) if (mask[i]) maxY = Math.max(maxY, (i / w) | 0);
  const c = cvs(w, H), x = c.getContext('2d'), pal = ROCKPAL[z];
  const M = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < H && mask[yy * w + xx];
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < w; xx++) {
    if (!M(xx, yy)) continue;
    const edge = !M(xx - 1, yy) || !M(xx + 1, yy) || !M(xx, yy - 1) || !M(xx, yy + 1);
    const dt = yy - topY[xx];
    let col = pal.base;
    if (edge) col = pal.dark;
    else if (dt < 3) col = pal.rim;
    else if (dt < 5) col = shade(pal.rim, -0.25);
    else {
      if (hash2((xx + 7) >> 1, yy >> 1) % 7 === 0) col = pal.dot;
      if (yy > maxY - (maxY - pad) * 0.3 && (xx + yy) % 2 === 0) col = pal.dark;
    }
    x.fillStyle = col; x.fillRect(xx, yy, 1, 1);
  }
  const ox = Math.round(wx - w / 2), oy = Math.round(wy - pad - h / 2);
  // Koristeet saarekkeen päälle
  const k = 2 + (R() * 4 | 0);
  for (let i = 0; i < k; i++) {
    const lx = 6 + (R() * (w - 12) | 0), ty = topY[lx]; if (ty < 0) continue;
    const r = R(), gxw = ox + lx, gyw = oy + ty + 1;
    if (z === 0) {
      if (r < 0.5) { for (let j = 0; j < 3; j++) dTube(x, lx + j * 3, topY[Math.min(w - 1, lx + j * 3)] + 1, 4 + (R() * 7 | 0)); }
      else World.dyn.push({ type: 'glow', x: gxw, y: gyw, col: R() < 0.5 ? '#7affd4' : '#ff8ad8', ph: R() * 6, light: { r: 20 } });
    } else if (z === 1) {
      if (r < 0.45) dSponge(x, lx, ty + 1, 6 + (R() * 8 | 0), 3, '#cfd8e8');
      else if (r < 0.8) World.dyn.push({ type: 'pen', x: gxw, y: gyw, h: 8 + (R() * 7 | 0), col: '#ff9ad8', ph: R() * 6, light: { r: 18 } });
      else dTube(x, lx, ty + 1, 6);
    } else if (z === 2) {
      if (r < 0.4) dCrinoid(x, lx, ty + 1, 8 + (R() * 8 | 0), '#e07aa0', R);
      else if (r < 0.7) dSponge(x, lx, ty + 1, 5 + (R() * 6 | 0), 4, '#8a6bb5');
      else dAnemone(x, lx, ty + 1, '#ff9a5a');
    } else if (z === 3) {
      if (r < 0.55) World.dyn.push({ type: 'kelp', x: gxw, y: gyw, h: 30 + (R() * 60 | 0), col: '#3f8f37', leaf: '#6cc24a', ph: R() * 6 });
      else if (r < 0.8) World.dyn.push({ type: 'grass', x: gxw, y: gyw, h: 8 + (R() * 6 | 0), n: 4, col: '#2f7a3a', leaf: '#5fb85a', ph: R() * 6 });
      else dSponge(x, lx, ty + 1, 6 + (R() * 5 | 0), 4, '#ff9a3c');
    } else {
      if (r < 0.35) dCoral(x, lx, ty + 2, 7 + R() * 5, -Math.PI / 2 + (R() - 0.5) * 0.5, 3, '#ff7eb0', R);
      else if (r < 0.55) dCoral(x, lx, ty + 2, 6 + R() * 5, -Math.PI / 2 + (R() - 0.5) * 0.5, 3, '#c9405a', R);
      else if (r < 0.7) dAnemone(x, lx, ty + 1, '#ffb347');
      else if (r < 0.85) World.dyn.push({ type: 'grass', x: gxw, y: gyw, h: 8 + (R() * 6 | 0), n: 5, col: '#2f9a4a', leaf: '#8ee06a', ph: R() * 6 });
      else World.dyn.push({ type: 'kelp', x: gxw, y: gyw, h: 24 + (R() * 30 | 0), col: '#4aa83f', leaf: '#8ee06a', ph: R() * 6 });
    }
  }
  return { x: ox, y: oy, w, h: H, c, mx: wx, my: wy, circ: circ.map(q => ({ x: ox + q.x, y: oy + q.y, r: q.r - 1.5 })) };
}

// Työnnä olento ulos kallioista ja seinistä
function solveWorld(e) {
  for (const rk of World.rocks) {
    if (e.x < rk.x - 20 || e.x > rk.x + rk.w + 20 || e.y < rk.y - 20 || e.y > rk.y + rk.h + 20) continue;
    for (const c of rk.circ) {
      const dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy), m = c.r + e.r * 0.8;
      if (d < m && d > 0.01) { e.x = c.x + dx / d * m; e.y = c.y + dy / d * m; const vn = (e.vx * dx + e.vy * dy) / d; if (vn < 0) { e.vx -= vn * dx / d; e.vy -= vn * dy / d; } }
    }
  }
  const l = wallXL(e.y) + e.r, r = wallXR(e.y) - e.r;
  if (e.x < l) { e.x = l; e.vx = Math.abs(e.vx) * 0.3; }
  if (e.x > r) { e.x = r; e.vx = -Math.abs(e.vx) * 0.3; }
  const fy = floorY(e.x) - e.r * 0.7;
  if (e.y > fy) { e.y = fy; e.vy = -Math.abs(e.vy) * 0.3; }
  if (e.y < e.r * 0.4) { e.y = e.r * 0.4; e.vy = Math.abs(e.vy) * 0.3; }
}
function inRock(x, y, pad = 6) {
  for (const rk of World.rocks) {
    if (x < rk.x - pad || x > rk.x + rk.w + pad || y < rk.y - pad || y > rk.y + rk.h + pad) continue;
    for (const c of rk.circ) if ((x - c.x) ** 2 + (y - c.y) ** 2 < (c.r + pad) ** 2) return true;
  }
  return false;
}

// ================= Taustan piirto =================
function drawBackground(ctx, cx, cy, vw, vh, t) {
  ctx.drawImage(World.grad, 0, cy + SKY, 1, vh, 0, 0, vw, vh);
  // Aurinko ja pilvet
  if (cy < 0) {
    const sx = Math.round(vw * 0.78 - cx * 0.05), sy = Math.round(-SKY * 0.62 - cy);
    ctx.fillStyle = '#fff6c8';
    for (let yy = -9; yy <= 9; yy++) { const w = Math.round(Math.sqrt(81 - yy * yy)); ctx.fillRect(sx - w, sy + yy, w * 2, 1); }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 640 + 200 - cx * 0.3 + t * 3) % (WORLD_W * 0.4 + vw)) - 100, by = -SKY + 22 + (i % 3) * 16 - cy;
      ctx.fillRect(Math.round(bx), Math.round(by), 34, 4); ctx.fillRect(Math.round(bx + 6), Math.round(by - 4), 16, 4); ctx.fillRect(Math.round(bx + 18), Math.round(by - 2), 10, 2);
    }
  }
  // Kaukaiset siluetit
  for (const f of World.far) {
    const sx = Math.round(f.x - cx * 0.6), sy = Math.round(f.y - cy);
    if (sx > vw || sx + f.c.width < 0 || sy > vh || sy + f.c.height < 0) continue;
    ctx.drawImage(f.c, sx, sy);
  }
  // Valonsäteet pinnan alla
  if (cy < 900) {
    ctx.save();
    const gr = ctx.createLinearGradient(0, -cy, 0, 820 - cy);
    gr.addColorStop(0, 'rgba(255,255,240,0.16)'); gr.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.fillStyle = gr;
    for (let i = 0; i < 9; i++) {
      const x0 = i * 430 + 120 + Math.sin(t * 0.25 + i * 1.7) * 40 - cx, w = 18 + (i % 3) * 14;
      ctx.beginPath(); ctx.moveTo(x0, -cy); ctx.lineTo(x0 + w, -cy); ctx.lineTo(x0 + w - 300, 820 - cy); ctx.lineTo(x0 - 300 - w, 820 - cy); ctx.fill();
    }
    ctx.restore();
  }
  // Meren lumi
  const cs = 28, i0 = Math.floor(cx / cs), j0 = Math.floor(cy / cs);
  for (let i = i0; i <= i0 + vw / cs + 1; i++) for (let j = j0 - 1; j <= j0 + vh / cs + 1; j++) {
    const h = hash2(i, j); if (h % 3) continue;
    const wx = i * cs + (h % cs), wy = j * cs + (((h >> 5) % cs) + t * (3 + (h >> 11) % 5)) % cs;
    if (wy < 6) continue;
    ctx.fillStyle = wy < 900 ? 'rgba(255,255,255,0.35)' : 'rgba(200,220,255,0.28)';
    ctx.fillRect(Math.round(wx - cx), Math.round(wy - cy), 1, 1);
  }
  // Saarekkeet ja koristeet
  for (const rk of World.rocks) {
    const sx = rk.x - cx, sy = rk.y - cy;
    if (sx > vw || sx + rk.w < 0 || sy > vh || sy + rk.h < 0) continue;
    ctx.drawImage(rk.c, Math.round(sx), Math.round(sy));
  }
  for (const d of World.dyn) {
    if (d.x < cx - 40 || d.x > cx + vw + 40 || d.y < cy - 2 || d.y > cy + vh + 130) continue;
    drawDyn(ctx, d, t, cx, cy);
  }
  // Pohja ja seinät
  const fy = WORLD_H - FLOOR_CV_H - cy;
  if (fy < vh) ctx.drawImage(World.floor, Math.max(0, Math.round(cx)), 0, Math.min(vw, WORLD_W), FLOOR_CV_H, 0, Math.round(fy), Math.min(vw, WORLD_W), FLOOR_CV_H);
  if (cx < 60) ctx.drawImage(World.wallL, Math.round(-cx), Math.round(-cy));
  if (cx + vw > WORLD_W - 60) ctx.drawImage(World.wallR, Math.round(WORLD_W - 52 - cx), Math.round(-cy));
}

function drawSurface(ctx, cx, cy, vw, t) {
  const y0 = -cy; if (y0 < -4 || y0 > 400) return;
  for (let x = 0; x < vw; x += 2) {
    const wx = x + cx, yy = Math.round(y0 + Math.sin(wx * 0.07 + t * 2) * 1.2 + Math.sin(wx * 0.023 - t * 1.3) * 1.5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, yy, 2, 1);
    ctx.fillStyle = 'rgba(210,250,255,0.6)'; ctx.fillRect(x, yy + 1, 2, 2);
  }
}

// Pimeys + valonlähteet (portaittainen valokehä)
function drawDarkness(ctx, cx, cy, vw, vh, lights) {
  const top = darkAt(cy), bot = darkAt(cy + vh);
  if (top < 0.02 && bot < 0.02) return;
  const d = World.dctx, dc = World.dark;
  if (dc.width !== vw || dc.height !== vh) { dc.width = vw; dc.height = vh; }
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, vw, vh);
  const g = d.createLinearGradient(0, 0, 0, vh);
  for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, `rgba(2,4,12,${darkAt(cy + vh * k / 4).toFixed(3)})`);
  d.fillStyle = g; d.fillRect(0, 0, vw, vh);
  d.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    const x = L.x - cx, y = L.y - cy, r = L.r;
    if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const a = L.a == null ? 1 : L.a, rg = d.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(0.5, `rgba(0,0,0,${a})`);
    rg.addColorStop(0.5, `rgba(0,0,0,${a * 0.72})`); rg.addColorStop(0.74, `rgba(0,0,0,${a * 0.72})`);
    rg.addColorStop(0.74, `rgba(0,0,0,${a * 0.36})`); rg.addColorStop(0.92, `rgba(0,0,0,${a * 0.36})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = rg; d.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.drawImage(dc, 0, 0);
}
