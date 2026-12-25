'use strict';
// ============================================================
//  Proseduraaliset 24x24-pikselin tekstuurit
// ============================================================

const TS = 24;
const TEXTURES = [];   // { name, fn, img, avg, canvas }
const TEXIDX = {};

function T(name, fn) { TEXIDX[name] = TEXTURES.length; TEXTURES.push({ name, fn }); }

class Img {
  constructor() { this.d = new Uint8ClampedArray(TS * TS * 4); }
  set(x, y, c, a) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= TS || y >= TS) return;
    const i = (y * TS + x) * 4;
    this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a === undefined ? 255 : a;
  }
  setW(x, y, c) { x = ((Math.floor(x) % TS) + TS) % TS; y = ((Math.floor(y) % TS) + TS) % TS; this.set(x, y, c); }
  alpha(x, y) { if (x < 0 || y < 0 || x >= TS || y >= TS) return 0; return this.d[(y * TS + x) * 4 + 3]; }
  clear() { this.d.fill(0); }
}
function vary(c, amt, r) { const k = 1 + (r() - 0.5) * amt; return [c[0] * k, c[1] * k, c[2] * k]; }
function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
function noiseFill(im, r, c, amt) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) im.set(x, y, vary(c, amt, r)); }
function speckle(im, r, c, p, amt) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) if (r() < p) im.set(x, y, vary(c, amt === undefined ? 0.1 : amt, r)); }
function line(im, x0, y0, x1, y1, c, r, amt) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
  for (let i = 0; i <= n; i++) { const t = i / n; im.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, amt ? vary(c, amt, r) : c); }
}
function outline(im, c) {
  c = c || [26, 18, 14];
  const a = new Uint8Array(TS * TS);
  for (let i = 0; i < TS * TS; i++) a[i] = im.d[i * 4 + 3] > 0 ? 1 : 0;
  const A = (x, y) => x >= 0 && y >= 0 && x < TS && y < TS && a[y * TS + x];
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++)
    if (!a[y * TS + x] && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1))) im.set(x, y, c);
}
function blobs(im, r, c, n, rmin, rmax, amt) {
  for (let i = 0; i < n; i++) {
    const cx = r() * TS, cy = r() * TS, rad = rmin + r() * (rmax - rmin);
    const R = Math.ceil(rad);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++)
      if (dx * dx + dy * dy <= rad * rad) im.setW(cx + dx, cy + dy, vary(c, amt || 0.1, r));
  }
}

// ---------------- Maa ----------------
function genDirt(im, r, base) {
  base = base || [134, 96, 67];
  noiseFill(im, r, base, 0.22);
  speckle(im, r, shade(base, 0.78), 0.12);
  speckle(im, r, shade(base, 1.18), 0.07);
  for (let i = 0; i < 7; i++) { const x = r() * TS | 0, y = r() * TS | 0; im.setW(x, y, shade(base, 0.68)); im.setW(x + 1, y, shade(base, 0.68)); }
  for (let i = 0; i < 4; i++) im.setW(r() * TS, r() * TS, [150, 140, 130]);
}
function sideOver(im, r, c, minD, maxD) {
  for (let x = 0; x < TS; x++) {
    let d = minD + (r() * (maxD - minD + 1) | 0); if (r() < 0.12) d += 2;
    for (let y = 0; y < d; y++) im.set(x, y, vary(c, 0.22, r));
    im.set(x, d, shade(c, 0.66));
  }
}
T('dirt', (im, r) => genDirt(im, r));
T('grass_top', (im, r) => {
  noiseFill(im, r, [92, 158, 58], 0.22);
  speckle(im, r, [66, 122, 40], 0.18);
  speckle(im, r, [124, 188, 78], 0.1);
  for (let i = 0; i < 14; i++) { const x = r() * TS | 0, y = r() * TS | 0; im.setW(x, y, [142, 202, 92]); im.setW(x, y + 1, [110, 176, 70]); }
});
T('grass_side', (im, r) => { genDirt(im, r); sideOver(im, r, [92, 158, 58], 3, 5); });
T('moss_top', (im, r) => {
  noiseFill(im, r, [52, 76, 42], 0.25);
  speckle(im, r, [76, 62, 40], 0.14);
  speckle(im, r, [82, 112, 54], 0.1);
  speckle(im, r, [38, 54, 30], 0.15);
  for (let i = 0; i < 6; i++) im.setW(r() * TS, r() * TS, [128, 84, 40]);
});
T('moss_side', (im, r) => { genDirt(im, r, [112, 80, 56]); sideOver(im, r, [52, 76, 42], 2, 4); });
T('mycel_top', (im, r) => {
  noiseFill(im, r, [122, 88, 146], 0.22);
  speckle(im, r, [168, 120, 182], 0.12);
  speckle(im, r, [94, 64, 118], 0.15);
  speckle(im, r, [204, 164, 224], 0.04);
  speckle(im, r, [120, 232, 236], 0.014, 0);
});
T('mycel_side', (im, r) => { genDirt(im, r); sideOver(im, r, [122, 88, 146], 2, 4); });
T('path_top', (im, r) => {
  noiseFill(im, r, [152, 124, 82], 0.16);
  speckle(im, r, [128, 102, 66], 0.15);
  speckle(im, r, [134, 130, 124], 0.05);
});
T('farmland', (im, r) => {
  noiseFill(im, r, [92, 62, 40], 0.2);
  for (let y = 1; y < TS; y += 4) for (let x = 0; x < TS; x++) { im.set(x, y, vary([62, 40, 26], 0.15, r)); im.set(x, y + 1, vary([74, 50, 32], 0.15, r)); }
  speckle(im, r, [122, 86, 58], 0.05);
});

// ---------------- Kivi ----------------
T('stone', (im, r) => {
  noiseFill(im, r, [124, 124, 128], 0.14);
  for (let i = 0; i < 11; i++) {
    let x = r() * TS | 0, y = r() * TS | 0; const len = 3 + r() * 5 | 0;
    const c = r() < 0.6 ? [100, 100, 104] : [148, 148, 152];
    for (let k = 0; k < len; k++) { im.setW(x, y, vary(c, 0.06, r)); x += r() < 0.7 ? 1 : 0; y += r() < 0.4 ? 1 : (r() < 0.2 ? -1 : 0); }
  }
});
function cobbleLike(im, r, base, mortar, n) {
  const pts = []; for (let i = 0; i < n; i++) pts.push([r() * TS, r() * TS, 0.78 + r() * 0.4]);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let d1 = 1e9, d2 = 1e9, i1 = 0;
    for (let i = 0; i < pts.length; i++) {
      let dx = Math.abs(x + 0.5 - pts[i][0]), dy = Math.abs(y + 0.5 - pts[i][1]);
      dx = Math.min(dx, TS - dx); dy = Math.min(dy, TS - dy);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; i1 = i; } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 1.25) im.set(x, y, vary(mortar, 0.1, r));
    else im.set(x, y, vary(shade(base, pts[i1][2] * (1.1 - d1 * 0.025)), 0.1, r));
  }
}
T('cobble', (im, r) => cobbleLike(im, r, [130, 130, 134], [68, 68, 72], 11));
T('bedrock', (im, r) => { noiseFill(im, r, [72, 72, 74], 0.4); blobs(im, r, [30, 30, 32], 7, 1, 2.5); speckle(im, r, [120, 120, 122], 0.06); });
T('coal_ore', (im, r) => {
  TEXTURES[TEXIDX.stone].fn(im, mulberry32(strHash('stone')));
  for (let i = 0; i < 6; i++) { const cx = 3 + r() * 18, cy = 3 + r() * 18; for (let k = 0; k < 5; k++) { const x = cx + (r() * 3 | 0) - 1, y = cy + (r() * 3 | 0) - 1; im.set(x, y, [34, 32, 34]); im.set(x + 1, y, [52, 50, 54]); } }
});
T('iron_ore', (im, r) => {
  TEXTURES[TEXIDX.stone].fn(im, mulberry32(strHash('stone')));
  for (let i = 0; i < 6; i++) { const cx = 3 + r() * 18, cy = 3 + r() * 18; for (let k = 0; k < 5; k++) { const x = cx + (r() * 3 | 0) - 1, y = cy + (r() * 3 | 0) - 1; im.set(x, y, [214, 168, 136]); im.set(x + 1, y, [168, 122, 98]); } }
});
T('bricks', (im, r) => {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const row = y / 6 | 0, off = (row % 2) * 6;
    const mort = y % 6 === 5 || (x + off) % 12 === 0;
    im.set(x, y, mort ? vary([84, 84, 88], 0.1, r) : vary([138, 136, 140], 0.12, r));
  }
});

// ---------------- Puut ----------------
function barkSide(im, r, base, groove, n) {
  const col = []; for (let x = 0; x < TS; x++) col.push(0.86 + r() * 0.28);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) im.set(x, y, shade(base, col[x] * (0.92 + r() * 0.16)));
  for (let g = 0; g < n; g++) {
    const x0 = r() * TS, ph = r() * TAU, len = 6 + r() * 18 | 0, y0 = r() * TS | 0;
    for (let k = 0; k < len; k++) { const y = y0 + k; im.setW(x0 + Math.round(Math.sin(y * 0.45 + ph) * 0.7), y, vary(groove, 0.1, r)); }
  }
}
function rings(im, r, light, dark, bark) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const dx = Math.abs(x - 11.5), dy = Math.abs(y - 11.5), d = Math.max(dx, dy);
    if (d > 10.4) im.set(x, y, vary(bark, 0.15, r));
    else im.set(x, y, vary(((d + r() * 0.5) | 0) % 3 === 0 ? dark : light, 0.06, r));
  }
}
T('oak_side', (im, r) => barkSide(im, r, [106, 80, 48], [64, 46, 28], 9));
T('oak_top', (im, r) => rings(im, r, [184, 146, 94], [148, 110, 66], [106, 80, 48]));
T('birch_side', (im, r) => {
  noiseFill(im, r, [222, 220, 208], 0.07);
  for (let i = 0; i < 9; i++) {
    const y = r() * TS | 0, x = r() * TS | 0, len = 2 + r() * 5 | 0;
    for (let k = 0; k < len; k++) im.setW(x + k, y, [44, 42, 40]);
    if (r() < 0.5) for (let k = 1; k < len - 1; k++) im.setW(x + k, y + 1, [86, 84, 80]);
  }
  speckle(im, r, [172, 170, 162], 0.05);
});
T('birch_top', (im, r) => rings(im, r, [228, 210, 164], [204, 184, 138], [222, 220, 208]));
T('dark_side', (im, r) => { barkSide(im, r, [62, 47, 38], [26, 20, 16], 14); speckle(im, r, [56, 80, 46], 0.04); });
T('dark_top', (im, r) => rings(im, r, [100, 74, 52], [76, 54, 38], [62, 47, 38]));
function leaves(im, r, c, dark, light) {
  noiseFill(im, r, c, 0.3);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const q = r(); if (q < 0.18) im.set(x, y, vary(dark, 0.2, r)); else if (q < 0.27) im.set(x, y, vary(light, 0.15, r)); }
  for (let i = 0; i < 10; i++) { const x = r() * TS | 0, y = r() * TS | 0; im.setW(x, y, light); im.setW(x + 1, y, light); im.setW(x, y + 1, shade(light, 0.9)); }
}
T('oak_leaves', (im, r) => leaves(im, r, [60, 124, 42], [28, 70, 22], [98, 168, 64]));
T('birch_leaves', (im, r) => leaves(im, r, [112, 164, 62], [68, 114, 38], [152, 198, 92]));
T('dark_leaves', (im, r) => leaves(im, r, [30, 66, 50], [12, 34, 26], [50, 98, 66]));
function planks(im, r, base) {
  for (let b = 0; b < 4; b++) {
    const k = 0.88 + r() * 0.22, sx = r() * TS | 0;
    for (let y = b * 6; y < b * 6 + 6; y++) for (let x = 0; x < TS; x++) im.set(x, y, y === b * 6 + 5 ? shade(base, 0.6) : shade(base, k * (0.94 + r() * 0.1)));
    for (let i = 0; i < 3; i++) { const y = b * 6 + 1 + (r() * 4 | 0), x0 = r() * TS | 0, len = 4 + r() * 8 | 0; for (let q = 0; q < len; q++) im.setW(x0 + q, y, shade(base, 0.8 * k)); }
    for (let y = b * 6; y < b * 6 + 5; y++) im.setW(sx, y, shade(base, 0.6));
    im.setW(sx + 2, b * 6 + 2, shade(base, 0.45)); im.setW(sx - 2, b * 6 + 2, shade(base, 0.45));
  }
}
T('planks', (im, r) => planks(im, r, [180, 140, 88]));
T('dark_planks', (im, r) => planks(im, r, [92, 66, 48]));
T('birch_planks', (im, r) => planks(im, r, [218, 198, 148]));

// ---------------- Sienet ----------------
T('stem', (im, r) => {
  noiseFill(im, r, [230, 218, 194], 0.06);
  for (let x = 0; x < TS; x++) if (r() < 0.35) for (let y = 0; y < TS; y++) if (r() < 0.6) im.set(x, y, vary([214, 200, 174], 0.05, r));
  for (let i = 0; i < 12; i++) im.setW(r() * TS, r() * TS, [190, 174, 150]);
});
T('stem_top', (im, r) => {
  noiseFill(im, r, [234, 224, 202], 0.05);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x - 11.5, y - 11.5); if (Math.abs(d - 8) < 0.8 || Math.abs(d - 4) < 0.6) im.set(x, y, vary([206, 190, 164], 0.05, r)); }
});
function capTex(im, r, base, spot, n) {
  noiseFill(im, r, base, 0.12);
  speckle(im, r, shade(base, 0.84), 0.16);
  speckle(im, r, shade(base, 1.12), 0.06);
  for (let i = 0; i < n; i++) {
    const cx = r() * TS, cy = r() * TS, rad = 1.5 + r() * 1.7, R = Math.ceil(rad);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= rad * rad) im.setW(cx + dx, cy + dy, vary(spot, 0.06, r));
  }
}
T('cap_purple', (im, r) => capTex(im, r, [132, 72, 182], [206, 172, 238], 4));
T('cap_pink', (im, r) => capTex(im, r, [234, 112, 174], [255, 228, 242], 5));
T('cap_blue', (im, r) => capTex(im, r, [62, 128, 238], [150, 242, 255], 6));
T('cap_red', (im, r) => capTex(im, r, [208, 42, 40], [248, 240, 232], 5));
T('cap_spotted', (im, r) => capTex(im, r, [238, 142, 52], [255, 232, 124], 6));
T('glowcap', (im, r) => {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const d = Math.max(Math.abs(x - 11.5), Math.abs(y - 11.5));
    im.set(x, y, vary(mixc([180, 255, 255], [60, 170, 230], d / 12), 0.08, r));
  }
  for (let i = 0; i < TS; i++) { im.set(i, 0, [40, 110, 170]); im.set(i, 23, [40, 110, 170]); im.set(0, i, [40, 110, 170]); im.set(23, i, [40, 110, 170]); }
});
T('lamp', (im, r) => {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const d = Math.hypot(x - 11.5, y - 11.5);
    im.set(x, y, mixc([255, 240, 170], [255, 150, 60], clamp(d / 13, 0, 1)));
  }
  const fr = [86, 58, 36];
  for (let i = 0; i < TS; i++) for (let k = 0; k < 2; k++) { im.set(i, k, vary(fr, 0.15, r)); im.set(i, 23 - k, vary(fr, 0.15, r)); im.set(k, i, vary(fr, 0.15, r)); im.set(23 - k, i, vary(fr, 0.15, r)); }
  for (let i = 2; i < 22; i++) { im.set(i, 11, fr); im.set(11, i, fr); }
});

// ---------------- Rakennus ----------------
T('glass', (im, r) => {
  im.clear();
  const f = [206, 234, 244];
  for (let i = 0; i < TS; i++) { im.set(i, 0, f); im.set(i, 23, f); im.set(0, i, f); im.set(23, i, f); }
  for (let i = 0; i < 5; i++) { im.set(4 + i, 9 - i, [244, 252, 255]); im.set(6 + i, 12 - i, [230, 246, 252]); }
  im.set(17, 18, [244, 252, 255]); im.set(18, 17, [244, 252, 255]);
});
T('hay_side', (im, r) => {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) im.set(x, y, r() < 0.24 ? vary([180, 142, 44], 0.12, r) : vary([216, 180, 64], 0.18, r));
  for (let i = 0; i < 14; i++) { const y = r() * TS | 0, x0 = r() * TS | 0, len = 3 + r() * 7 | 0; for (let k = 0; k < len; k++) im.setW(x0 + k, y, [236, 206, 96]); }
  for (const yb of [4, 18]) for (let x = 0; x < TS; x++) { im.set(x, yb, vary([126, 88, 38], 0.1, r)); im.set(x, yb + 1, vary([104, 70, 30], 0.1, r)); }
});
T('hay_top', (im, r) => {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const d = Math.max(Math.abs(x - 11.5), Math.abs(y - 11.5));
    im.set(x, y, vary(((d + r() * 0.7) | 0) % 3 === 0 ? [184, 146, 48] : [222, 188, 74], 0.12, r));
  }
  for (const k of [4, 19]) for (let i = 0; i < TS; i++) im.set(k, i, vary([126, 88, 38], 0.1, r));
});

// ---------------- Kasvit (läpinäkyvä tausta) ----------------
T('wheat_young', (im, r) => {
  im.clear();
  for (let i = 0; i < 8; i++) {
    const x = 1 + i * 3 + (r() * 2 | 0), h = 8 + r() * 7 | 0, ph = r() * 6;
    for (let k = 0; k < h; k++) im.set(x + Math.round(Math.sin(k * 0.3 + ph) * 0.8 * k / h), 23 - k, vary(k > h - 3 ? [126, 204, 74] : [72, 152, 46], 0.12, r));
  }
});
T('wheat', (im, r) => {
  im.clear();
  for (let i = 0; i < 7; i++) {
    const x = 1 + i * 3 + (r() * 2 | 0), h = 15 + r() * 7 | 0, ph = r() * 6;
    for (let k = 0; k < h; k++) {
      const xx = x + Math.round(Math.sin(k * 0.25 + ph) * 0.9 * k / h), y = 23 - k;
      if (k < h - 6) im.set(xx, y, vary([150, 152, 52], 0.12, r));
      else { im.set(xx, y, vary([224, 192, 82], 0.1, r)); if (k % 2 === 0) im.set(xx + (k % 4 === 0 ? 1 : -1), y, vary([182, 138, 46], 0.1, r)); }
    }
  }
});
T('tallgrass', (im, r) => {
  im.clear();
  for (let i = 0; i < 13; i++) {
    const x0 = 1 + r() * 22, h = 6 + r() * 14 | 0, bend = (r() - 0.5) * 6;
    for (let k = 0; k < h; k++) { const t = k / h; im.set(x0 + bend * t * t, 23 - k, vary(t > 0.75 ? [124, 196, 76] : [74, 146, 46], 0.15, r)); }
  }
});
T('fern', (im, r) => {
  im.clear();
  const fr = [[12, -9, 16], [12, 9, 16], [12, -4, 20], [12, 5, 19], [12, 0, 21]];
  for (const [x0, dx, h] of fr) {
    for (let k = 0; k < h; k++) {
      const t = k / h, x = x0 + dx * t * t, y = 23 - k;
      im.set(x, y, vary([46, 104, 52], 0.12, r));
      if (k > 3 && k % 2 === 0) { im.set(x - 1, y, vary([60, 128, 62], 0.12, r)); im.set(x + 1, y - 1, vary([60, 128, 62], 0.12, r)); }
    }
  }
});
function flowerStem(im, r, x, top) { for (let y = 23; y >= top; y--) im.set(x, y, vary([60, 136, 46], 0.1, r)); im.set(x - 1, 18, [70, 150, 52]); im.set(x - 2, 17, [70, 150, 52]); im.set(x + 1, 15, [70, 150, 52]); }
T('flower_red', (im, r) => {
  im.clear(); flowerStem(im, r, 12, 10);
  for (let dy = -3; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy * 1.3 <= 10) im.set(12 + dx, 8 + dy, vary([218, 38, 34], 0.12, r));
  im.set(12, 8, [40, 20, 22]); im.set(11, 8, [40, 20, 22]); im.set(12, 7, [40, 20, 22]);
});
T('flower_yellow', (im, r) => {
  im.clear(); flowerStem(im, r, 12, 11);
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 10) im.set(12 + dx, 8 + dy, vary([252, 214, 44], 0.1, r));
  im.set(12, 8, [232, 150, 30]); im.set(12, 7, [232, 150, 30]); im.set(11, 8, [240, 170, 30]);
});
T('flower_blue', (im, r) => {
  im.clear();
  for (let k = 0; k < 14; k++) im.set(10 + Math.round(Math.sin(k / 14 * 1.4) * 4), 23 - k, vary([60, 136, 46], 0.1, r));
  const bell = [[0, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3], [-2, 4], [0, 4], [2, 4]];
  for (const [dx, dy] of bell) im.set(15 + dx, 9 + dy, vary([98, 112, 238], 0.12, r));
  im.set(14, 7, [60, 136, 46]); im.set(15, 8, [60, 136, 46]);
});
function smallShroom(im, r, cap, spot, x, base, h, w) {
  for (let y = base; y > base - h; y--) { im.set(x, y, vary([234, 224, 204], 0.06, r)); im.set(x + 1, y, vary([214, 202, 180], 0.06, r)); }
  const top = base - h;
  for (let row = 0; row < 4; row++) {
    const half = Math.round(w / 2) - (row === 0 ? 2 : row === 1 ? 1 : 0);
    for (let dx = -half; dx <= half + 1; dx++) im.set(x + dx, top - 3 + row, vary(row === 3 ? shade(cap, 0.75) : cap, 0.1, r));
  }
  im.set(x - 1, top - 2, spot); im.set(x + 2, top - 1, spot); im.set(x + 1, top - 3, spot);
}
T('shroom_pink', (im, r) => { im.clear(); smallShroom(im, r, [244, 112, 186], [255, 236, 246], 8, 23, 6, 7); smallShroom(im, r, [244, 112, 186], [255, 236, 246], 16, 23, 3, 5); });
T('shroom_blue', (im, r) => { im.clear(); smallShroom(im, r, [80, 176, 252], [190, 250, 255], 11, 23, 7, 8); smallShroom(im, r, [80, 176, 252], [190, 250, 255], 4, 23, 3, 4); });
T('shroom_brown', (im, r) => { im.clear(); smallShroom(im, r, [154, 98, 52], [196, 142, 86], 11, 23, 5, 9); });

// ---------------- Rikkoutumisen halkeamat ----------------
for (let s = 0; s < 5; s++) T('crack' + s, (im) => {
  im.clear();
  const rr = mulberry32(777);
  const lines = 2 + s * 2;
  for (let i = 0; i < lines; i++) {
    let x = 6 + rr() * 12, y = 6 + rr() * 12; const a = rr() * TAU, len = 5 + i * 1.3;
    let dx = Math.cos(a), dy = Math.sin(a);
    for (let k = 0; k < len; k++) { im.set(x, y, [28, 22, 20]); x += dx; y += dy; const t = (rr() - 0.5) * 0.8; const c = Math.cos(t), sn = Math.sin(t); const ndx = dx * c - dy * sn; dy = dx * sn + dy * c; dx = ndx; }
  }
});

// ---------------- Esineet ----------------
function sword(im, blade, edge, guard, handle) {
  im.clear();
  for (let i = 0; i <= 12; i++) { const x = 8 + i, y = 15 - i; im.set(x, y, blade); im.set(x + 1, y, shade(blade, 0.8)); im.set(x, y - 1, edge); }
  im.set(21, 2, edge);
  line(im, 6, 17, 3, 20, handle); line(im, 5, 17, 3, 19, shade(handle, 0.8));
  im.set(2, 21, guard); im.set(3, 21, guard); im.set(2, 20, guard);
  line(im, 4, 13, 10, 19, guard); line(im, 5, 13, 10, 18, shade(guard, 1.2));
  outline(im);
}
function pickaxe(im, head, handle) {
  im.clear();
  line(im, 4, 20, 15, 9, handle); line(im, 5, 20, 16, 9, shade(handle, 0.8));
  for (let i = 0; i <= 30; i++) {
    const t = i / 30, u = 1 - t;
    const x = u * u * 9 + 2 * u * t * 20 + t * t * 21, y = u * u * 3 + 2 * u * t * 3 + t * t * 15;
    im.set(x, y, head); im.set(x - 1, y + 1, shade(head, 0.78));
  }
  outline(im);
}
T('stick', (im) => { im.clear(); line(im, 5, 19, 18, 6, [124, 88, 48]); line(im, 6, 19, 19, 6, [96, 66, 34]); outline(im); });
T('hay_item', (im, r) => {
  im.clear();
  for (let i = 0; i < 9; i++) { const x0 = 8 + i; line(im, x0, 20, x0 + (i - 4) * 0.9, 4, i % 2 ? [226, 190, 74] : [200, 162, 52]); }
  for (let x = 8; x <= 16; x++) { im.set(x, 12, [140, 88, 40]); im.set(x, 13, [112, 68, 30]); }
  outline(im);
});
T('seeds', (im, r) => {
  im.clear();
  for (const [x, y] of [[6, 8], [12, 6], [17, 10], [9, 14], [15, 16], [7, 19]]) { im.set(x, y, [184, 178, 76]); im.set(x + 1, y, [160, 154, 60]); im.set(x, y + 1, [150, 144, 54]); im.set(x + 1, y + 1, [120, 116, 44]); }
  outline(im, [52, 46, 20]);
});
function lump(im, r, c, hi, lo, ol) {
  im.clear();
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const dx = (x - 12) / 7.5, dy = (y - 12.5) / 6.2, d = dx * dx + dy * dy + Math.sin(x * 1.7 + y) * 0.12;
    if (d < 1) im.set(x, y, vary(d < 0.35 && dx < 0 && dy < 0 ? hi : dx + dy > 0.6 ? lo : c, 0.12, r));
  }
  outline(im, ol);
}
T('coal', (im, r) => lump(im, r, [44, 44, 48], [96, 96, 104], [26, 26, 28], [14, 14, 16]));
T('iron', (im, r) => lump(im, r, [214, 170, 140], [244, 218, 200], [160, 116, 94], [70, 44, 34]));
T('shell', (im, r) => {
  im.clear();
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const dx = (x - 11.5) / 7, dy = (y - 12) / 9.5;
    if (dx * dx + dy * dy < 1) im.set(x, y, vary(mixc([60, 168, 120], [110, 70, 190], clamp((x + y) / 40, 0, 1)), 0.1, r));
  }
  for (let y = 4; y < 21; y++) im.set(11.5, y, [30, 60, 60]);
  im.set(8, 8, [200, 255, 230]); im.set(8, 9, [160, 240, 210]);
  outline(im, [16, 28, 30]);
});
T('sword_wood', (im) => sword(im, [178, 138, 84], [212, 176, 118], [120, 84, 46], [96, 66, 34]));
T('sword_stone', (im) => sword(im, [140, 140, 146], [196, 196, 202], [96, 70, 40], [96, 66, 34]));
T('sword_iron', (im) => sword(im, [214, 214, 222], [255, 255, 255], [110, 110, 118], [96, 66, 34]));
T('sword_shell', (im) => sword(im, [70, 176, 132], [170, 255, 220], [120, 70, 190], [60, 40, 80]));
T('pick_wood', (im) => pickaxe(im, [178, 138, 84], [110, 76, 40]));
T('pick_stone', (im) => pickaxe(im, [140, 140, 146], [110, 76, 40]));
T('pick_iron', (im) => pickaxe(im, [220, 220, 228], [110, 76, 40]));
T('hoe', (im) => { im.clear(); line(im, 4, 20, 15, 9, [110, 76, 40]); line(im, 5, 20, 16, 9, [88, 60, 30]); line(im, 15, 9, 11, 5, [160, 160, 168]); line(im, 16, 9, 12, 5, [120, 120, 128]); line(im, 11, 5, 9, 7, [160, 160, 168]); outline(im); });
T('soup', (im, r) => {
  im.clear();
  for (let y = 12; y <= 20; y++) for (let x = 3; x <= 21; x++) { const dx = (x - 12) / 9, dy = (y - 12) / 8.5; if (dx * dx + dy * dy <= 1) im.set(x, y, vary([132, 86, 52], 0.1, r)); }
  for (let x = 4; x <= 20; x++) { im.set(x, 12, [166, 112, 68]); }
  for (let x = 6; x <= 18; x++) { im.set(x, 11, vary([184, 82, 54], 0.1, r)); }
  im.set(9, 11, [240, 210, 180]); im.set(14, 11, [240, 210, 180]); im.set(12, 10, [244, 112, 186]);
  outline(im);
});

// ---------------- Rakentaminen ----------------
function buildTextures() {
  const N = TEXTURES.length;
  const data = new Uint8Array(TS * TS * 4 * N);
  for (let i = 0; i < N; i++) {
    const t = TEXTURES[i];
    const im = new Img();
    t.fn(im, mulberry32(strHash(t.name)));
    t.img = im;
    data.set(im.d, i * TS * TS * 4);
    let r = 0, g = 0, b = 0, n = 0;
    for (let p = 0; p < TS * TS; p++) if (im.d[p * 4 + 3] > 0) { r += im.d[p * 4]; g += im.d[p * 4 + 1]; b += im.d[p * 4 + 2]; n++; }
    t.avg = n ? [r / n / 255, g / n / 255, b / n / 255] : [0.5, 0.5, 0.5];
    const cv = document.createElement('canvas'); cv.width = cv.height = TS;
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.d), TS, TS), 0, 0);
    t.canvas = cv;
  }
  return data;
}

// Esineiden kuvakkeet käyttöliittymään (isometrinen kuutio palikoille)
const ICONS = {};
function buildIcons() {
  const all = [];
  for (const d of BLOCKS) if (d) all.push(d);
  for (const d of ITEMS) if (d) all.push(d);
  for (const d of all) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    if (d.isItem || d.cross) {
      const t = TEXTURES[d.isItem ? d.layer : FACES[d.id][2]];
      g.drawImage(t.canvas, 0, 0, 48, 48);
    } else {
      const f = FACES[d.id];
      const top = TEXTURES[f[2]].canvas, side = TEXTURES[f[0]].canvas;
      g.setTransform(20 / 24, -10 / 24, 20 / 24, 10 / 24, 4, 12); g.drawImage(top, 0, 0);
      g.setTransform(20 / 24, 10 / 24, 0, 1, 4, 12); g.drawImage(side, 0, 0); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 24, 24);
      g.setTransform(20 / 24, -10 / 24, 0, 1, 24, 22); g.drawImage(side, 0, 0); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 24, 24);
      if (d.emissive) { g.setTransform(1, 0, 0, 1, 0, 0); }
    }
    ICONS[d.id] = cv.toDataURL();
  }
}
