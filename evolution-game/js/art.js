'use strict';
// ================= Pikseligrafiikka =================
function cvs(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
function px(ctx, x, y, c, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function pline(ctx, x0, y0, x1, y1, c, th = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy; ctx.fillStyle = c;
  for (let n = 0; n < 400; n++) {
    ctx.fillRect(x0, y0, th, th);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function sprite(rows, pal) {
  const h = rows.length, w = rows[0].length, c = cvs(w, h), x = c.getContext('2d');
  rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const k = pal[r[i]]; if (k) { x.fillStyle = k; x.fillRect(i, j, 1, 1); } } });
  return c;
}
function flashOf(c) {
  const o = cvs(c.width, c.height), x = o.getContext('2d');
  x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, o.width, o.height);
  return o;
}

// ================= Ötökät =================
const BUGT = {
  larva: { glow: '#7affd4', spd: 12, pal: { o: '#0d3b3a', a: '#7cf7d0', b: '#2bbf9e', c: '#f0fffa' }, rows: [
    '...ooo..',
    '.ooaaaoo',
    'oababacc',
    '.ooaaaoo',
    '...ooo..'] },
  isopod: { glow: '#c79bff', spd: 10, pal: { o: '#2a1d3a', a: '#d6b8f2', b: '#8a6bb5', l: '#a88ad0', e: '#ffffff' }, rows: [
    '..oooo..',
    '.oaaaaoo',
    'oababaeo',
    'oaaaaaao',
    '.l.l.l..'] },
  krill: { glow: '#ff7a8a', spd: 16, pal: { a: '#ff9f8a', b: '#ff5a5f', e: '#1a0a10', l: '#ffc3b3', o: '#7a1e2a' }, rows: [
    '........l',
    '.oaaaaao.',
    'oabbbbbeo',
    '.oaaaaao.',
    '.l.l.l.l.'] },
  copepod: { glow: '#ffd76a', spd: 15, pal: { a: '#ffe27a', b: '#ffb347', o: '#7a4a10', e: '#2a1a00', l: '#ffe9a8' }, rows: [
    'll....',
    '..ooo.',
    '.oabbo',
    'oabeao',
    '.oaao.',
    '..l...'] },
  shrimp: { glow: null, spd: 18, pal: { a: '#ff9c6b', b: '#ffd0b0', e: '#2a1010', l: '#e0704a', o: '#8a3218' }, rows: [
    '......ll.',
    '..ooooo.l',
    'ooaaaaaeo',
    '.obbbbbo.',
    '..l.l.l..'] },
  crab: { glow: null, spd: 12, pal: { c: '#ff5a3c', o: '#7a1e14', a: '#ff7a4a', b: '#ffb08a', e: '#1a0a0a', l: '#c8402a' }, rows: [
    'cc.....cc',
    '.c.e.e.c.',
    '..oaaao..',
    '.oabbbao.',
    'l.l...l.l'] },
  // Uudet ötökät
  worm: { glow: '#ffa040', spd: 9, flee: 0.6, pal: { a: '#ffb36b', b: '#ff7a3c', c: '#fff2c0', l: '#ffd09a' }, rows: [
    '..l.l.l.l..',
    '.aaaaaaaaa.',
    'abababababc',
    '.aaaaaaaaa.',
    '..l.l.l.l..'] },
  flea: { glow: '#6fe3ff', spd: 20, flee: 1.4, pal: { o: '#1e3a4a', a: '#8fe8ff', b: '#3fb0d0', e: '#ffffff', l: '#6fd0f0' }, rows: [
    '...ooo..',
    '..oaaaoo',
    '.oababeo',
    'oaaaaao.',
    'l.l.l...'] },
  jelly: { glow: '#ff8ad8', spd: 8, flee: 0.2, drift: true, pal: { a: '#ff9ad8', b: '#ffd0ef', c: '#ffffff', l: '#e47cc4' }, rows: [
    '..aaa..',
    '.abbba.',
    'abcbcba',
    'abbbbba',
    '.a.a.a.',
    '.l.l.l.',
    'l..l..l',
    '.l...l.'] },
  squidling: { glow: '#ff5a8a', spd: 22, flee: 1.6, val: 1.5, pal: { o: '#6a1830', a: '#ff6a8a', b: '#ffb0c0', e: '#ffffff', l: '#e0506e' }, rows: [
    '.....oo..',
    'l.ooaaao.',
    'llabaeaao',
    'l.ooaaao.',
    '.....oo..'] },
  angel: { glow: '#d0a0ff', spd: 14, flee: 0.8, drift: true, pal: { a: '#c8b0ff', b: '#ff9ad8', c: '#ffffff' }, rows: [
    'aa...aa',
    '.aa.aa.',
    '..bcb..',
    '..bbb..',
    '...b...'] },
  fry: { glow: null, spd: 28, flee: 2, val: 1.5, pal: { a: '#9fd3ff', b: '#e8f6ff', e: '#10202a' }, rows: [
    'a..aaaa.',
    'aaabbbeb',
    'a..bbbb.'] },
};
const GOLD_PAL = { a: '#ffe14d', b: '#ffb000', c: '#fff7c2', o: '#7a4a00', l: '#e0a000', e: '#3a2000' };
const BUG_SPR = {};
for (const k in BUGT) {
  const t = BUGT[k];
  BUG_SPR[k] = { n: sprite(t.rows, t.pal), g: sprite(t.rows, Object.assign({}, t.pal, GOLD_PAL)) };
}

// ================= Olennon rakentaja =================
// o = { len, ht, body, belly, fin, jaw, fins, tail, gills, armor, lure, spikes, lureCol }
function buildCreature(o, frame) {
  const rx = Math.max(4, Math.round(o.len)), ry = Math.max(3, Math.round(o.ht));
  const fins = o.fins || 0, tail = o.tail || 0, jaw = o.jaw || 0, gills = o.gills || 0,
    armor = o.armor || 0, lure = o.lure || 0, spikes = o.spikes || 0;
  const squid = !!o.squid, sword = o.sword || 0, sAll = o.spikesAll || 0;
  const eyes = o.eyes || 0, whisk = o.whisk || 0, venom = o.venom || 0, horn = o.horn || 0, shock = o.shock || 0, ink = o.ink || 0;
  const hornL = horn ? 3 + horn * 4 : 0;
  // Lajimuodot: crab = merenpohjan kuoriotus, newt = rantaotus (salamanteri)
  const crab = !!o.crab, newt = !!o.newt, noFins = squid || crab || newt;
  const legL = (crab || newt) ? Math.ceil(o.legLen || 3) : 0, antL = crab ? (o.antennae || 6) : 0, claws = crab ? (o.claws || 0) : 0;
  const fronds = gills >= 3 || newt;
  const tailL = newt ? Math.round(4 + tail * 2 + rx * 0.75) : Math.round(3 + tail * 1.6 + rx * 0.35);
  const tentL = squid ? Math.round(rx * 1.2 + 4) : 0;
  const finH = 1.5 + fins * 1.6 + ry * 0.2;
  const lureL = lure ? 5 + lure * 3 + rx * 0.2 : 0;
  const padX = Math.max(tailL, tentL) + 3 + sAll;
  const padT = Math.ceil(finH + spikes * 1.6 + 4 + sAll + (lure ? lureL * 0.6 + 3 : 0) + (fronds ? 3 + gills : 0) + (crab ? 6 + antL * 0.75 : 0) + (newt ? (o.ridge || 0) + 1 : 0));
  const padB = Math.ceil(finH * 0.9 + 5 + sAll + (fronds ? 3 + gills : 0) + (whisk ? 3 + whisk * 2 : 0) + (venom >= 3 ? 2 : 0) + (legL ? legL + 3 : 0) + claws);
  const padR = 4 + sAll + Math.max(jaw >= 3 ? jaw : 0, lure ? Math.ceil(lureL * 0.8 - rx * 0.65) + 2 : 0, sword ? sword + 1 : 0, hornL ? hornL + 1 : 0,
    claws ? Math.ceil(claws * 2.4 + 4 - rx * 0.25) : 0, antL ? Math.ceil(antL * 0.85 - rx * 0.25) + 2 : 0);
  const W = padX + rx * 2 + padR, H = padT + ry * 2 + 1 + padB;
  const cx = padX + rx, cy = padT + ry;
  const g = new Array(W * H).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; };
  const ryAt = x => {
    const dx = (x - cx) / rx; if (dx <= -1 || dx >= 1) return 0;
    const k = dx < 0 ? 1 + dx * (crab ? 0.05 : newt ? 0.25 : 0.45) : 1 - dx * dx * 0.12;
    return ry * k * Math.sqrt(1 - dx * dx);
  };
  const body = o.body, belly = o.belly || shade(body, 0.45), fin = o.fin || shade(body, -0.25);
  const top = shade(body, -0.16), finD = shade(fin, -0.22), line = o.line || '#12091e';
  const wig = frame ? 1 : -1;

  // Rapu: jalat, tuntosarvet (piirretään kehon taakse)
  if (crab) {
    const n = o.legs || 3, lc = shade(body, -0.25), jc = shade(body, -0.45);
    for (let k = 0; k < n; k++) {
      const bxp = Math.round(cx - rx * 0.6 + k * (rx * 1.15 / Math.max(1, n - 1)));
      const byp = Math.round(cy + ryAt(bxp) - 1), dir = k < n / 2 ? -1 : 1, step = ((k + frame) % 2) ? dir : 0;
      for (let i = 1; i <= 2; i++) set(bxp + dir * i * 0.6, byp + i, lc);
      const kx = bxp + dir, ky = byp + 2;
      set(kx, ky, jc);
      for (let i = 1; i <= legL - 1; i++) set(kx + dir * i * 0.25 + (i === legL - 1 ? step : 0), ky + i, lc);
    }
    const sx = cx + rx * 0.7, sy = cy - ryAt(Math.round(cx + rx * 0.7)) + 1;
    for (const s of [0, 1]) for (let k = 1; k <= antL; k++) set(sx + k * (0.85 - s * 0.2), sy - k * (0.4 + s * 0.3) + k * k * 0.025, shade(body, -0.2));
  }
  // Rantaotus: jalat, selkäharjanne ja pitkä pyrstö
  if (newt) {
    const lc = shade(body, -0.15), dk = shade(body, -0.4);
    for (const [fx0, ph] of [[cx + rx * 0.4, 0], [cx - rx * 0.5, 1]]) {
      const bxp = Math.round(fx0), byp = Math.round(cy + ryAt(bxp) - 1), sw = ((frame + ph) % 2) ? 1 : -1;
      for (let i = 1; i <= legL; i++) { set(bxp + sw * i * 0.4, byp + i, lc); set(bxp + 1 + sw * i * 0.4, byp + i, lc); }
      const fxp = Math.round(bxp + sw * legL * 0.4), fyp = byp + legL + 1;
      for (const t of [-1, 0, 1, 2]) set(fxp + t, fyp, dk);
    }
    if (o.ridge) {
      const x0 = cx - rx * 0.85;
      for (let x = Math.round(x0); x <= cx + rx * 0.3; x++) {
        const t = (x - x0) / (rx * 1.15), h = o.ridge * (0.6 + 0.4 * Math.sin(t * Math.PI)), yt = Math.round(cy - ryAt(x));
        for (let k = 1; k <= h; k++) set(x, yt - k, (x + k) % 3 === 0 ? finD : fin);
      }
    }
    for (let i = 0; i <= tailL; i++) {
      const t = i / tailL, x = cx - rx + 2 - i, yo = wig * t * t * 2, yc = cy - 1 + yo;
      const hh = ry * 0.5 * (1 - t * 0.85) + 0.3, fh = (0.8 + tail * 0.7) * Math.sin(Math.min(1, t * 1.3) * Math.PI);
      for (let y = Math.round(yc - hh - fh); y <= Math.round(yc + hh + fh * 0.7); y++) {
        const dy = y - yc, inB = Math.abs(dy) <= hh;
        set(x, y, inB ? (dy > hh * 0.3 ? belly : body) : fin);
      }
    }
  }

  if (squid) {
    // Lonkerot taakse ja vaippaevät eteen
    const x0 = cx - rx + 2, n = 5;
    for (let k = 0; k < n; k++) {
      const off = k - (n - 1) / 2, L = tentL * (k % 2 ? 1 : 0.8);
      for (let i = 0; i <= L; i++) {
        const y = cy + off * ry * 0.3 + off * i * 0.12 + Math.sin(i * 0.5 + k + (frame ? 1.6 : 0)) * Math.min(1.6, i * 0.15);
        set(x0 - i, y, i % 4 === 3 ? belly : fin);
      }
    }
    const xs = Math.round(cx + rx * 0.3), xe = cx + rx - 1;
    for (let x = xs; x <= xe; x++) {
      const t = (x - xs) / Math.max(1, xe - xs), h = t * (2 + fins * 1.2) * (t > 0.85 ? 0.5 : 1);
      for (let k = 1; k <= h; k++) { set(x, cy - ryAt(x) - k + 1, fin); set(x, cy + ryAt(x) + k - 1, fin); }
    }
  }
  // Piikit joka suuntaan (piikkikala)
  if (sAll) {
    for (let a = 0; a < 6.28; a += 0.42) {
      const ex = cx + Math.cos(a) * rx * 0.92, ey = cy + Math.sin(a) * ryAt(Math.round(ex)) * 0.95;
      for (let k = 1; k <= sAll; k++) set(ex + Math.cos(a) * k, ey + Math.sin(a) * k, k === sAll ? '#ffffff' : '#f5e6a8');
    }
  }
  // Pyrstö
  const tx0 = cx - rx + 2;
  if (!squid && !newt) for (let i = 0; i <= tailL; i++) {
    const t = i / tailL, x = tx0 - i;
    const hh = 0.5 + t * (ry * 0.32 + tail * 1.3 + 0.8), yo = wig * t * t * 1.6;
    for (let y = Math.round(cy + yo - hh); y <= Math.round(cy + yo + hh); y++) {
      const dy = Math.abs(y - (cy + yo));
      if (tail >= 2 && t > 0.55 && dy < (t - 0.55) * hh * 1.7) continue;
      set(x, y, (i % 3 === 0 && dy > 0.6) ? finD : fin);
    }
  }
  // Selkäevä
  const dxa = Math.round(cx - rx * 0.6), dxb = Math.round(cx + rx * 0.2);
  if (!noFins) for (let x = dxa; x <= dxb; x++) {
    const t = (x - dxa) / Math.max(1, dxb - dxa);
    const h = finH * (t < 0.22 ? t / 0.22 : 1 - (t - 0.22) / 0.78 * 0.95);
    const yt = Math.round(cy - ryAt(x));
    for (let k = 0; k <= h; k++) set(x - Math.round(k * 0.35), yt - k, (k % 2 && k < h - 1) ? finD : fin);
  }
  // Vatsaevä
  const vxa = Math.round(cx - rx * 0.65), vxb = Math.round(cx - rx * 0.2), vh = 1 + fins * 0.9 + ry * 0.12;
  if (!noFins) for (let x = vxa; x <= vxb; x++) {
    const t = (x - vxa) / Math.max(1, vxb - vxa);
    const h = vh * (t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7 * 0.9);
    const yb = Math.round(cy + ryAt(x));
    for (let k = 0; k <= h; k++) set(x - Math.round(k * 0.4), yb + k, fin);
  }
  // Piikit
  if (spikes) {
    for (let x = Math.round(cx - rx * 0.75); x <= cx + rx * 0.45; x += 3) {
      const L = 1 + spikes * 1.4, yt = Math.round(cy - ryAt(x));
      for (let k = 1; k <= L; k++) set(x - Math.round(k * 0.45), yt - k, k >= L - 0.6 ? '#ffffff' : '#d9cff5');
    }
  }
  // Ulkoiset kidukset
  if (fronds) {
    const fc = gills >= 4 ? '#ffd25a' : '#ff7aa8', fd = shade(fc, -0.25), gx = Math.round(cx + rx * 0.2);
    for (const s of [-1, 1]) for (let f = 0; f < 3; f++) {
      const len = 2 + gills + (f === 1 ? 1 : 0), a = 0.45 + f * 0.38;
      let x = gx - f * 2, y = cy + s * ryAt(gx - f * 2) * 0.75;
      for (let k = 0; k < len; k++) {
        x -= Math.cos(a); y += s * Math.sin(a) * 1.1;
        set(x, y, fc);
        if (k % 2) set(x - 1, y - s, fd);
      }
    }
  }
  // Valoelimen varsi
  let lurePos = null;
  if (lure) {
    const sx = cx + rx * 0.35, sy = cy - ryAt(Math.round(sx)) + 1;
    let lx = sx, ly = sy;
    const stalk = shade(fin, -0.35);
    for (let s = 0; s <= 1.0001; s += 1 / (lureL * 2)) {
      lx = sx + s * lureL * 0.8; ly = sy - Math.sin(s * Math.PI * 0.85) * lureL * 0.6 - s * 1.5;
      set(lx, ly, stalk);
    }
    const lc = o.lureCol || '#aaffef', bs = lure >= 2 ? 2 : 1;
    for (let i = 0; i <= bs; i++) for (let j = 0; j <= bs; j++) set(lx + i - (bs >> 1), ly + 1 + j - (bs >> 1), lc);
    set(lx, ly + 1, '#ffffff');
    lurePos = { x: Math.round(lx), y: Math.round(ly + 1) };
  }
  // Keho
  for (let x = cx - rx; x <= cx + rx; x++) {
    const h = ryAt(x); if (h <= 0.3) continue;
    for (let y = Math.ceil(cy - h); y <= Math.floor(cy + h); y++) {
      const dy = (y - cy) / h;
      let c = body;
      if (dy < -0.5) c = top; else if (dy > 0.38) c = belly;
      if (Math.abs(dy + 0.5) < 0.14 && (x + y) % 2) c = body;
      if (Math.abs(dy - 0.38) < 0.12 && (x + y) % 2) c = belly;
      // Panssarikuviot
      if (armor && Math.abs(dy) < 0.8) {
        const m4 = ((x - cx) % 4 + 4) % 4;
        if (armor <= 2) {
          if ((x * 2 + y * 3) % 6 === 0 && dy < 0.38) c = shade(body, 0.32);
          if (armor === 2 && y % 3 === 0 && (x + ((y / 3) | 0)) % 2 === 0 && dy < 0.3) c = shade(body, -0.14);
        } else {
          if (dy < 0.36 && m4 === 0) c = shade(body, -0.28);
          else if (dy < -0.15 && m4 === 1) c = shade(body, 0.28);
          if (armor === 4 && dy > 0.3 && dy < 0.48) c = '#fff3b0';
        }
      }
      if (o.stripes && dy < 0.3 && dy > -0.95 && ((x - cx) % 6 + 6) % 6 < 2) c = shade(body, -0.3);
      if (o.spots && Math.abs(dy) < 0.85 && hash2(x >> 1, y >> 1) % 5 === 0) c = o.spotCol || shade(body, 0.35);
      if (crab && dy < 0.45 && ((x - cx) % 3 + 3) % 3 === 0) c = shade(c, -0.14);
      if (newt && dy < 0 && hash2(x, y) % 9 === 0) c = shade(body, -0.22);
      set(x, y, c);
    }
  }
  // Rapu: sakset eteen
  if (claws) {
    const c = claws, px0 = Math.round(cx + rx * 0.7), py0 = Math.round(cy + ry * 0.35), cc = shade(body, 0.08), cd = shade(body, -0.25);
    for (let i = 1; i <= 2 + c * 0.5; i++) set(px0 + i, py0 + i * 0.4, cd);
    const hx = Math.round(px0 + 2 + c * 0.5), hy = Math.round(py0 + 1 + c * 0.2);
    for (let i = -Math.ceil(c * 0.8); i <= c * 0.8; i++) for (let j = -Math.ceil(c * 0.7); j <= c * 0.7; j++) {
      if (i * i / (c * c * 0.6 + 0.5) + j * j / (c * c * 0.45 + 0.5) <= 1) set(hx + i, hy + j, (i + j) % 3 === 0 ? shade(cc, 0.15) : cc);
    }
    const ox = hx + Math.round(c * 0.6), up = frame ? 1 : 0;
    for (let k = 0; k <= c + 1; k++) set(ox + k, hy - Math.round(c * 0.45) + Math.round(k * 0.3) - (k > c * 0.5 ? up : 0), cc);
    for (let k = 0; k <= c; k++) set(ox + k, hy + Math.round(c * 0.35), cc);
    set(ox + c + 1, hy - Math.round(c * 0.45) + Math.round((c + 1) * 0.3) - up, '#ffffff'); set(ox + c, hy + Math.round(c * 0.35), '#ffffff');
  }
  // Sähköraidat
  if (shock) {
    const sc = shock >= 3 ? '#e8ffff' : '#8ff0ff';
    for (let x = Math.round(cx - rx * 0.6); x <= cx + rx * 0.2; x++) {
      set(x, cy - Math.round(ry * 0.15) + (((x >> 1) % 2) ? -1 : 0), sc);
      if (shock >= 2) set(x, cy + Math.round(ry * 0.35) + (((x >> 1) % 2) ? 0 : -1), sc);
    }
  }
  // Mustepussi vatsassa
  if (ink) {
    const ix = Math.round(cx - rx * 0.3), iy = Math.round(cy + ry * 0.45), iw = ink >= 2 ? 3 : 2;
    for (let i = 0; i < iw; i++) for (let j = 0; j < 2; j++) set(ix + i, iy + j, '#3a2350');
    set(ix, iy, '#7a5a9a');
  }
  // Rintaevä
  const pfx = Math.round(cx + rx * 0.08), pfy = Math.round(cy + ry * 0.22), pl = 2 + fins * 1.2 + rx * 0.15;
  if (!noFins) for (let i = 0; i <= pl; i++) {
    const hh = (1 - i / pl) * (1 + fins * 0.45);
    for (let k = 0; k <= hh; k++) set(pfx - i, pfy + Math.round(i * (frame ? 0.55 : 0.25)) + k, k === 0 ? shade(fin, 0.18) : fin);
  }
  // Kidusraot
  const gsx = Math.round(cx + rx * 0.3), ns = 1 + Math.min(gills, 2), gh = Math.max(1, Math.round(ry * 0.33));
  const gc = gills >= 4 ? '#d9962a' : gills >= 3 ? '#d9507a' : shade(body, -0.38);
  if (!squid && !crab && !newt) for (let s = 0; s < ns; s++) for (let y = -gh; y <= gh; y++) set(gsx - s * 2, cy + y, gc);
  // Silmä (rapu: varsisilmät)
  const es = (rx >= 11 ? 3 : 2) + (eyes >= 1 ? 1 : 0) + (eyes >= 2 && rx >= 8 ? 1 : 0);
  const eyeCol = eyes >= 3 ? '#ffe86a' : (o.eyeW || '#ffffff');
  if (crab) {
    for (const exs of [Math.round(cx + rx * 0.45), Math.round(cx + rx * 0.62)]) {
      const tp = Math.round(cy - ryAt(exs));
      for (let k = 1; k <= 2; k++) set(exs, tp - k, shade(body, -0.3));
      const e2 = Math.max(2, es - 1);
      for (let i = 0; i < e2; i++) for (let j = 0; j < e2; j++) set(exs - 1 + i, tp - 2 - e2 + j, eyes >= 3 ? '#ffe86a' : '#120a1a');
      set(exs - 1, tp - 2 - e2, '#ffffff');
    }
  } else {
    const ex = Math.round(cx + rx * (squid ? -0.5 : 0.58)), ey = Math.round(cy - ry * (squid ? 0.1 : newt ? 0.38 : 0.3));
    for (let i = 0; i < es; i++) for (let j = 0; j < es; j++) set(ex + i - 1, ey + j - 1, eyeCol);
    for (let i = 0; i < es - 1; i++) for (let j = 0; j < es - 1; j++) set(ex + i, ey + j, eyes >= 3 && i !== Math.floor((es - 1) / 2) ? '#ffe86a' : '#120a1a');
    if (eyes >= 1) set(ex - 1, ey - 1, '#ffffff');
  }
  // Suu ja hampaat
  const my = Math.round(cy + ry * 0.12), mf = cx + rx, ml = Math.round(2 + jaw * 1.1 + rx * (newt ? 0.35 : 0.18));
  if (!squid && !crab) for (let i = 0; i < ml; i++) { const x = mf - i; if (ryAt(x) > Math.abs(my - cy) + 0.4) set(x, my, '#2a0f1f'); }
  if (sword) for (let k = -2; k <= sword; k++) { set(mf + k, my - 1, k > sword - 3 ? '#ffffff' : '#d8dde8'); if (k < sword * 0.4) set(mf + k, my - 2, '#b8c0d0'); }
  const tc = venom ? '#c6ff7a' : '#ffffff';
  if (jaw >= 1 && !squid) for (let i = 1; i < ml - 1; i += 2) { set(mf - i - 1, my - 1, tc); if (jaw >= 2) set(mf - i - 2, my + 1, tc); }
  if (jaw >= 3) {
    for (let k = -1; k < jaw - 1; k++) { set(mf + k, my + 1, shade(body, -0.2)); set(mf + k, my + 2, shade(body, -0.32)); }
    set(mf + jaw - 2, my, tc);
    if (jaw >= 4) { set(mf + 1, my, tc); set(mf - 1, my - 1, tc); set(mf - 1, my - 2, tc); }
  }
  // Myrkkyrauhanen ja -tippa
  if (venom && !squid) {
    const vx = Math.round(cx + rx * 0.42), vy = my + 1;
    set(vx, vy, '#a050e0'); set(vx + 1, vy, '#a050e0');
    if (venom >= 2) { set(vx, vy + 1, '#7a30b0'); set(vx + 1, vy + 1, '#c080ff'); }
    if (venom >= 3) { set(mf - 2, my + 2, '#b0ff5a'); set(mf - 2, my + 3, '#b0ff5a'); }
  }
  // Viikset leuan alla
  if (whisk && !squid) {
    for (let j = 0; j < whisk; j++) {
      const sx = mf - 2 - j * 2, sy = Math.round(cy + ryAt(mf - 2 - j * 2)), L = 1.5 + whisk + j * 0.5 + rx * 0.12;
      for (let k = 1; k <= L; k++) set(sx - k * (0.3 + j * 0.25), sy + k + (frame && k > L / 2 ? 0.5 : 0), shade(fin, 0.25));
      if (whisk >= 3) set(sx - L * (0.3 + j * 0.25), sy + L + 1, '#aaffef');
    }
  }
  // Sarvi otsassa
  if (hornL) {
    const hy = Math.round(cy - ry * 0.35), hx = Math.round(cx + rx * 0.88);
    for (let k = 0; k <= hornL; k++) set(hx + k, hy - Math.round(k * 0.15), k > hornL - 2 ? '#ffffff' : (k % 2 ? '#c8b890' : '#efe6d0'));
  }
  // Ääriviiva
  const out = g.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (g[i]) continue;
    if ((x > 0 && g[i - 1]) || (x < W - 1 && g[i + 1]) || (y > 0 && g[i - W]) || (y < H - 1 && g[i + W])) out[i] = line;
  }
  const c = cvs(W, H), cx2 = c.getContext('2d'), img = cx2.createImageData(W, H), cache = {};
  for (let i = 0; i < out.length; i++) {
    const k = out[i]; if (!k) continue;
    const v = cache[k] || (cache[k] = hex(k));
    img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = 255;
  }
  cx2.putImageData(img, 0, 0);
  return { c, W, H, cx, cy, rx, ry, lure: lurePos, mouth: { x: mf, y: my }, r: Math.max(4, (rx * 0.9 + ry) * 0.55) };
}
function creatureFrames(look) { const a = buildCreature(look, 0), b = buildCreature(look, 1); a.f = flashOf(a.c); b.f = flashOf(b.c); return [a, b]; }

function lookFromParts(p, pal, spc) {
  const a = pal || (SPECIES_PAL[spc] || ARMOR_PAL)[p.armor];
  const o = {
    len: 6 + p.body * 2.4, ht: 4.3 + p.body * 1.45, body: a.body, belly: a.belly, fin: a.fin,
    jaw: p.jaw, fins: p.fins, tail: p.tail, gills: p.gills, armor: p.armor, lure: p.lure, spikes: p.spikes,
    eyes: p.eyes || 0, whisk: p.whisk || 0, venom: p.venom || 0, horn: p.horn || 0, shock: p.shock || 0, ink: p.ink || 0,
    lureCol: '#aaffef',
  };
  if (spc === 'pohja') Object.assign(o, {
    crab: true, len: 6 + p.body * 2.2, ht: 3.6 + p.body * 1.3, legs: 3 + (p.fins >= 2 ? 1 : 0), legLen: 3 + p.fins,
    claws: 1 + p.jaw, jaw: 0, antennae: 5 + (p.whisk || 0) * 3 + p.body, whisk: 0,
  });
  else if (spc === 'ranta') Object.assign(o, {
    newt: true, len: 6.5 + p.body * 2.3, ht: 3.4 + p.body * 1.2, legLen: 2 + p.fins * 0.8, ridge: 1 + p.fins * 0.6,
  });
  return o;
}
function rivalPal(h) { return { body: hsl2hex(h, 55, 62), belly: hsl2hex(h, 65, 86), fin: hsl2hex((h + 20) % 360, 50, 44) }; }

// Piirrä olento kankaalle sopivassa mittakaavassa (valikoita varten)
function drawCreatureFit(ctx, fr, w, h, maxS) {
  const s = Math.max(1, Math.min(maxS || 8, Math.floor(Math.min(w / fr.W, h / fr.H))));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(fr.c, Math.round((w - fr.W * s) / 2), Math.round((h - fr.H * s) / 2), fr.W * s, fr.H * s);
}

// ================= Koristeet =================
function dTube(ctx, x, y, h) {
  for (let i = 0; i < h; i++) { px(ctx, x, y - i, '#e8e0d0'); px(ctx, x + 1, y - i, '#b8ae9c'); }
  px(ctx, x - 1, y - h, '#ff3d5a'); px(ctx, x, y - h - 1, '#ff3d5a', 2, 1); px(ctx, x + 2, y - h, '#ff3d5a'); px(ctx, x, y - h, '#ff9aa8', 2, 1);
}
function dCoral(ctx, x, y, len, ang, dep, col, R) {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  pline(ctx, x, y, x2, y2, col, dep >= 2 ? 2 : 1);
  if (dep > 0) {
    for (let i = 0; i < 2; i++) dCoral(ctx, x2, y2, len * (0.62 + R() * 0.25), ang + (i ? 1 : -1) * (0.3 + R() * 0.45), dep - 1, col, R);
  } else px(ctx, x2 - 1, y2 - 1, shade(col, 0.35), 2, 2);
}
function dSponge(ctx, x, y, h, w, col) {
  for (let i = 0; i < h; i++) {
    const ww = w + (i > h * 0.65 ? 1 : 0);
    for (let k = 0; k < ww; k++) px(ctx, x + k - (ww >> 1), y - i, (k === 0 || k === ww - 1) ? shade(col, -0.3) : ((i + k) % 3 === 0 ? shade(col, 0.25) : col));
  }
  px(ctx, x - (w >> 1) + 1, y - h, shade(col, -0.55), Math.max(1, w - 1), 1);
}
function dCrinoid(ctx, x, y, h, col, R) {
  pline(ctx, x, y, x + (R() - 0.5) * 4, y - h, shade(col, -0.25));
  const tx = x, ty = y - h;
  for (let a = 0; a < 5; a++) {
    const ang = -Math.PI / 2 + (a - 2) * 0.5, L = 5 + R() * 3;
    for (let k = 1; k <= L; k++) {
      const xx = tx + Math.cos(ang) * k, yy = ty + Math.sin(ang) * k + k * k * 0.04;
      px(ctx, xx, yy, col); if (k % 2) px(ctx, xx + 1, yy + 1, shade(col, 0.3));
    }
  }
}
function dAnemone(ctx, x, y, col) {
  px(ctx, x - 3, y - 2, shade(col, -0.3), 7, 3);
  for (let i = -3; i <= 3; i++) {
    const h = 3 + (i % 2 ? 1 : 2);
    pline(ctx, x + i * 0.6, y - 3, x + i * 1.3, y - 3 - h, col);
    px(ctx, x + i * 1.3, y - 3 - h, shade(col, 0.45));
  }
}

// Dynaamiset (animoidut) koristeet
function drawDyn(ctx, d, t, ox, oy) {
  const x0 = d.x - ox, y0 = d.y - oy;
  if (d.type === 'kelp') {
    for (let i = 0; i < d.h; i++) {
      const sway = Math.sin(t * 1.2 + d.ph + i * 0.09) * i * 0.09;
      const xx = Math.round(x0 + sway), yy = y0 - i;
      px(ctx, xx, yy, d.col, 2, 1);
      if (i > 4 && i % 6 === 3) { px(ctx, xx + 2, yy, d.leaf, 2, 1); px(ctx, xx + 4, yy - 1, d.leaf); }
      if (i > 4 && i % 6 === 0) { px(ctx, xx - 2, yy, d.leaf, 2, 1); px(ctx, xx - 3, yy - 1, d.leaf); }
    }
  } else if (d.type === 'grass') {
    for (let b = 0; b < d.n; b++) {
      const bx = x0 + b * 2 - d.n;
      for (let i = 0; i < d.h - (b % 2) * 3; i++) px(ctx, Math.round(bx + Math.sin(t * 1.6 + d.ph + b + i * 0.2) * i * 0.12), y0 - i, i > d.h - 5 ? d.leaf : d.col);
    }
  } else if (d.type === 'vent') {
    const p = 0.6 + Math.sin(t * 3 + d.ph) * 0.2;
    px(ctx, x0 - 1, y0 - d.h - 1, p > 0.6 ? '#ffd27a' : '#ff9a3c', 3, 1);
  } else if (d.type === 'glow') {
    const p = 0.5 + Math.sin(t * 2 + d.ph) * 0.5;
    px(ctx, x0 - 2, y0 - 1, shade(d.col, -0.5), 5, 2);
    for (let i = -2; i <= 2; i++) px(ctx, x0 + i, y0 - 2 - (i % 2 ? 1 : 2), p > 0.5 ? d.col : shade(d.col, -0.25));
  } else if (d.type === 'pen') {
    for (let i = 0; i < d.h; i++) px(ctx, x0, y0 - i, '#8a5a3a');
    const p = 0.5 + Math.sin(t * 2.4 + d.ph) * 0.5;
    for (let i = 3; i < d.h; i += 2) { px(ctx, x0 - 2, y0 - i - 1, p > 0.5 ? d.col : shade(d.col, -0.3), 2, 1); px(ctx, x0 + 1, y0 - i, d.col, 2, 1); }
  }
}

// Kelppi-ikoni käyttöliittymään
const KELP_ICON = sprite([
  '....gg....',
  '...gGg..g.',
  '....gGg.g.',
  '...gGg.gg.',
  '..gGg.gGg.',
  '...gGggg..',
  '....gGg...',
  '...gGg....',
  '....gg....',
  '....dd....',
], { g: '#8ee06a', G: '#d2ffa8', d: '#3f8f37' });
