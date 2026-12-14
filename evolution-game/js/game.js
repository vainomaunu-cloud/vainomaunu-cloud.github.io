'use strict';
// ================= Pelin tila =================
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const buf = cvs(10, 10), bx = buf.getContext('2d');
let DPR = 1, SC = 3, VW = 0, VH = 0;
const S = { mode: 'menu', species: 'kala', t: 0, kelp: 0, score: 0, parts: noParts(), stats: { bugs: 0, buys: 0, kills: 0, deaths: 0 }, maxZone: 0, goal: 0, won: false, play: 0, name: 'Pikkuinen', sound: true };
let P = null, bugs = [], preds = [], rivals = [], fx = [], texts = [];
const cam = { x: 0, y: 0 }, mouse = { down: false }, joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
let keys = {}, touchBoost = false, shopOpen = false, overlayOn = true, lastZone = -1, spawnT = 0, shake = 0;
const BUGS_PER_ZONE = 110;
const MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];

function resize() {
  DPR = window.devicePixelRatio || 1;
  const dw = innerWidth * DPR, dh = innerHeight * DPR;
  SC = Math.max(2, Math.round(Math.min(dh / 270, dw / 360)));
  VW = Math.ceil(dw / SC); VH = Math.ceil(dh / SC);
  buf.width = VW; buf.height = VH;
  cv.width = VW * SC; cv.height = VH * SC;
  cv.style.width = (cv.width / DPR) + 'px'; cv.style.height = (cv.height / DPR) + 'px';
}

// ================= Pelaaja =================
function newPlayer() {
  P = { kind: 'player', x: WORLD_W / 2, y: WORLD_H - 70, vx: 0, vy: 0, ang: 0, hp: 1, maxHp: 0, biteCd: 0, hurt: 0, hurtT: 9, shield: 10, boost: 100, alive: true, ph: 0, name: S.name, pressure: false, shockCd: 0, inkCd: 0, zap: 0, zapR: 0, boosting: false };
  rebuildPlayer(); P.hp = P.maxHp;
}
function rebuildPlayer() {
  const st = statsFor(S.parts, S.species), ratio = P.maxHp ? P.hp / P.maxHp : 1;
  P.st = st; P.maxHp = st.maxHp; P.hp = Math.max(1, ratio * st.maxHp); P.bite = st.bite;
  P.fr = creatureFrames(lookFromParts(S.parts, null, S.species)); P.r = P.fr[0].r;
}
function safeSpot(z, away) {
  for (let k = 0; k < 40; k++) {
    const x = 90 + Math.random() * (WORLD_W - 180), y = zoneTop(z) + 30 + Math.random() * (ZONE_H - 60);
    if (y > floorY(x) - 14 || inRock(x, y, 14)) continue;
    if (away && P && Math.abs(x - P.x) < VW * 0.65 && Math.abs(y - P.y) < VH * 0.65) continue;
    return { x, y };
  }
  return { x: WORLD_W / 2, y: zoneTop(z) + ZONE_H / 2 };
}
function respawn() {
  const z = S.parts.gills, s = z === 0 ? { x: WORLD_W / 2 + (Math.random() - 0.5) * 300, y: WORLD_H - 70 } : safeSpot(z, false);
  Object.assign(P, { x: s.x, y: s.y, vx: 0, vy: 0, alive: true, shield: 10, boost: 100, hurtT: 9, shockCd: 0, inkCd: 0, zap: 0 });
  P.hp = P.maxHp; lastZone = -1;
  cam.x = P.x - VW / 2; cam.y = P.y - VH / 2;
}

// ================= Ötökät, pedot, rivaalit =================
function spawnBug(z, away) {
  const types = ZONES[z].bugs;
  for (let k = 0; k < 12; k++) {
    const x = 70 + Math.random() * (WORLD_W - 140), y = zoneTop(z) + 14 + Math.random() * (ZONE_H - 28);
    if (y > floorY(x) - 10 || inRock(x, y) || x < wallXL(y) + 10 || x > wallXR(y) - 10) continue;
    if (away && P && P.alive && Math.abs(x - P.x) < VW * 0.6 && Math.abs(y - P.y) < VH * 0.6) continue;
    const gold = Math.random() < 0.04, type = types[Math.random() * types.length | 0];
    const kelp = Math.max(1, Math.round(ZONES[z].kelp * (BUGT[type].val || 1))) * (gold ? 5 : 1);
    bugs.push({ x, y, z, type, gold, vx: 0, vy: 0, a: Math.random() * 6.28, ph: Math.random() * 9, r: 3, face: 1, kelp });
    return;
  }
}
const PRED_FR = {};
const predFrames = k => PRED_FR[k] || (PRED_FR[k] = creatureFrames(PRED[k].look));
function spawnPred(z, away) {
  const list = ZONES[z].preds, k = list[Math.random() * list.length | 0], sp = PRED[k], s = safeSpot(z, away), fr = predFrames(k);
  preds.push({ kind: 'pred', k, sp, z, x: s.x, y: s.y, vx: 0, vy: 0, ang: Math.random() < 0.5 ? 0 : Math.PI, hp: sp.hp, maxHp: sp.hp, bite: sp.bite, cd: sp.cd, biteCd: 0, hurt: 0, aggro: 0, hx: s.x, hy: s.y, wa: Math.random() * 6.28, fr, r: fr[0].r, name: sp.name, ph: Math.random() * 9, st: { armor: sp.look.armor ? 0.09 : 0, thorns: sp.thorns || (sp.look.spikes ? 5 : 0) } });
}
function spentOn(p) { return PARTS.reduce((s, d) => { for (let l = 0; l < p[d.id]; l++) s += d.cost[l]; return s; }, 0); }
function rivalLevel(p) {
  const opts = PARTS.filter(d => p[d.id] < d.max); if (!opts.length) return null;
  const d = (p.gills < 4 && Math.random() < 0.3) ? PART.gills : opts[Math.random() * opts.length | 0];
  return d;
}
function makeRival(i) {
  const p = noParts(), n = [1, 3, 5, 7, 9, 11, 14, 17, 20, 24][i % 10] + (Math.random() * 3 | 0);
  for (let k = 0; k < n; k++) { const d = rivalLevel(p); if (d) p[d.id]++; }
  const hue = (i * 37 + 10) % 360;
  const e = { kind: 'rival', name: RIVAL_NAMES[i], p, hue, pal: rivalPal(hue), spc: SPECIES_IDS[i % SPECIES_IDS.length], kelp: Math.random() * 20 | 0, score: 0, x: 0, y: 0, vx: 0, vy: 0, ang: 0, biteCd: 0, hurt: 0, hurtT: 9, aggro: 0, mode: 'feed', target: null, think: 0, shopT: 2 + Math.random() * 5, ph: Math.random() * 9, dead: 0, hp: 1, maxHp: 0 };
  e.score = Math.round(spentOn(p) * (1.1 + Math.random() * 0.5)) + 10;
  rebuildRival(e); e.hp = e.maxHp; placeRival(e, false);
  return e;
}
function rebuildRival(e) {
  const st = statsFor(e.p, e.spc); e.st = st; e.maxHp = st.maxHp; e.bite = st.bite; e.cd = 0.55;
  e.fr = creatureFrames(lookFromParts(e.p, e.pal, e.spc)); e.r = e.fr[0].r; e.hp = Math.min(e.hp || st.maxHp, e.maxHp);
}
function placeRival(e, away) {
  const z = Math.random() < 0.7 ? e.p.gills : (Math.random() * (e.p.gills + 1) | 0), s = safeSpot(z, away);
  e.x = s.x; e.y = s.y; e.vx = e.vy = 0; e.wx = 0;
}
function rivalBuy(e) {
  const opts = PARTS.filter(d => e.p[d.id] < d.max && e.kelp >= d.cost[e.p[d.id]]);
  if (!opts.length) return;
  const d = opts.find(o => o.id === 'gills') || opts[Math.random() * opts.length | 0];
  e.kelp -= d.cost[e.p[d.id]]; e.p[d.id]++; rebuildRival(e);
}

// ================= Liike ja tekoäly =================
function angLerp(a, b, t) { const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; }
function steer(e, tx, ty, spd, acc, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 30), k = Math.min(1, acc * dt);
  e.vx += (dx / d * spd * f - e.vx) * k; e.vy += (dy / d * spd * f - e.vy) * k;
}
function moveEnt(e, dt) {
  e.x += e.vx * dt; e.y += e.vy * dt; solveWorld(e);
  const sp = Math.hypot(e.vx, e.vy);
  if (sp > 4) { e.ang = angLerp(e.ang, Math.atan2(e.vy, e.vx), Math.min(1, dt * 8)); e.ang = Math.atan2(Math.sin(e.ang), Math.cos(e.ang)); }
  e.ph += dt * (1.5 + sp * 0.05);
}
// Tainnutus (sähköisku): olento ajelehtii eikä pure
function stunned(e, dt) {
  if (!(e.stun > 0)) return false;
  e.stun -= dt; e.hurt -= dt; e.vx *= 0.9; e.vy *= 0.9;
  if (Math.random() < dt * 14) fx.push({ x: e.x + (Math.random() - 0.5) * e.r * 2, y: e.y + (Math.random() - 0.5) * e.r * 2, vx: 0, vy: -10, life: 0.25, col: '#8ff0ff' });
  moveEnt(e, dt);
  return true;
}
function poisonTick(e, dt) {
  if (!(e.poison > 0)) return;
  e.poison -= dt; e.hp -= e.pdps * dt; e.hurtT = 0;
  e.ptick = (e.ptick || 0) + dt;
  if (e.ptick > 0.45) { e.ptick = 0; puff(e.x, e.y - 2, '#b0ff5a', 2, 18, 0.5); }
}
function updPred(e, dt) {
  if (stunned(e, dt)) return;
  const sp = e.sp; e.biteCd -= dt; e.hurt -= dt; e.aggro -= dt; e.lost = (e.lost || 0) - dt;
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
  const pIn = P.alive && S.mode === 'play' && P.shield <= 0 && !(e.lost > 0) && P.y > zoneTop(e.z) - 50 && P.y < zoneBot(e.z) + 50;
  if (pIn && ((!sp.passive && d < sp.sense) || (e.aggro > 0 && d < 300))) steer(e, P.x, P.y, sp.spd * (e.aggro > 0 ? 1.12 : 1), 3, dt);
  else {
    e.wa += (Math.random() - 0.5) * dt * 2;
    if (Math.hypot(e.hx - e.x, e.hy - e.y) > 220) e.wa = Math.atan2(e.hy - e.y, e.hx - e.x);
    steer(e, e.x + Math.cos(e.wa) * 50, e.y + Math.sin(e.wa) * 30, sp.spd * 0.4, 2, dt);
  }
  if (e.y < zoneTop(e.z) + 12) e.vy = Math.max(e.vy, 25);
  if (e.y > zoneBot(e.z) - 12) e.vy = Math.min(e.vy, -25);
  if (e.aggro <= 0 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
  moveEnt(e, dt);
}
function updRival(e, dt) {
  if (e.dead > 0) { e.dead -= dt; if (e.dead <= 0) { e.hp = e.maxHp; e.poison = 0; e.stun = 0; placeRival(e, true); } return; }
  if (stunned(e, dt)) return;
  e.biteCd -= dt; e.hurt -= dt; e.aggro -= dt; e.think -= dt; e.shopT -= dt; e.hurtT += dt; e.lost = (e.lost || 0) - dt;
  const st = e.st, allowTop = zoneTop(st.allow) + 14, dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy);
  if (e.think <= 0) {
    e.think = 0.35 + Math.random() * 0.2;
    const my = e.maxHp * e.bite, pp = P.maxHp * P.st.bite;
    e.mode = 'feed';
    if (P.alive && S.mode === 'play' && d < 180 && P.y > allowTop - 20 && !(e.lost > 0)) {
      if (P.shield <= 0 && (my > pp * 1.3 || e.aggro > 0)) e.mode = 'hunt';
      else if (my < pp * 0.8) e.mode = 'flee';
    }
    if (e.mode === 'feed') {
      let best = null, bd = 240;
      for (const b of bugs) {
        if (b.dead || Math.abs(b.x - e.x) > bd || Math.abs(b.y - e.y) > bd || b.y < allowTop) continue;
        const dd = Math.hypot(b.x - e.x, b.y - e.y); if (dd < bd) { bd = dd; best = b; }
      }
      e.target = best;
    }
  }
  const spd = st.spd * 0.9;
  if (e.mode === 'hunt') steer(e, P.x, P.y, spd * 1.15, st.accel, dt);
  else if (e.mode === 'flee') steer(e, e.x - dx, e.y - dy, spd * 1.3, st.accel, dt);
  else if (e.target && !e.target.dead) steer(e, e.target.x, e.target.y, spd * 0.8, st.accel, dt);
  else {
    if (!e.wx || Math.hypot(e.wx - e.x, e.wy - e.y) < 30 || Math.random() < dt * 0.1) {
      const z = Math.random() < 0.75 ? st.allow : Math.random() * (st.allow + 1) | 0;
      e.wx = 90 + Math.random() * (WORLD_W - 180); e.wy = zoneTop(z) + 40 + Math.random() * (ZONE_H - 80);
    }
    steer(e, e.wx, e.wy, spd * 0.6, st.accel, dt);
  }
  if (e.y < allowTop) e.vy = Math.max(e.vy, 30);
  const tg = e.target;
  if (tg && !tg.dead && Math.hypot(tg.x - e.x, tg.y - e.y) < e.r + 4) { tg.dead = true; e.kelp += tg.kelp; e.score += tg.kelp; e.target = null; }
  e.kelp += dt * 0.25 * (1 + st.allow); e.score += dt * 0.25 * (1 + st.allow);
  if (e.shopT <= 0) { e.shopT = 3 + Math.random() * 4; rivalBuy(e); }
  if (e.hurtT > 3 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + st.regen * 2 * dt);
  moveEnt(e, dt);
}

function updBugs(dt) {
  const mag = P.alive && S.mode === 'play' ? P.st.magnet : 0;
  for (const b of bugs) {
    if (b.dead) continue;
    const t = BUGT[b.type];
    b.a += (Math.random() - 0.5) * dt * 4;
    let tx = Math.cos(b.a) * t.spd, ty = Math.sin(b.a) * t.spd * 0.6;
    if (t.drift) { tx *= 0.4; ty = Math.sin(b.ph * 1.6) * t.spd; }
    const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1;
    const live = P.alive && S.mode === 'play', fl = t.flee == null ? 1 : t.flee;
    if (live && mag && d < mag + P.r) { tx = dx / d * 85; ty = dy / d * 85; }
    else if (live && fl > 0 && d < 34 + fl * 8) { tx = -dx / d * t.spd * 2.4 * Math.min(1, fl); ty = -dy / d * t.spd * 2.4 * Math.min(1, fl); }
    const k = Math.min(1, dt * 3);
    b.vx += (tx - b.vx) * k; b.vy += (ty - b.vy) * k;
    b.x += b.vx * dt; b.y += b.vy * dt;
    solveWorld(b);
    const top = zoneTop(b.z) + 8, bot = Math.min(zoneBot(b.z) - 8, floorY(b.x) - 6);
    if (b.y < top) { b.y = top; b.a = Math.PI / 2; }
    if (b.y > bot) { b.y = bot; b.a = -Math.PI / 2; }
    if (Math.abs(b.vx) > 2) b.face = b.vx > 0 ? 1 : -1;
    b.ph += dt;
    if (live && d < P.r + 3.5) {
      b.dead = true; S.stats.bugs++;
      gainKelp(Math.floor(b.kelp * P.st.kelpMul + Math.random()), b.x, b.y, b.gold);
      puff(b.x, b.y, t.glow || '#ffffff', 5, 40, 0.4);
      sfx('eat');
    }
  }
}

// ================= Taistelu =================
function gainKelp(n, x, y, big) {
  S.kelp += n; S.score += n;
  texts.push({ x, y: y - 4, txt: '+' + n, col: big ? '#ffd34d' : '#8ee06a', life: 1, big });
}
function hit(a, b, dmg) {
  const arm = b.st ? b.st.armor || 0 : 0, real = Math.max(1, Math.round(dmg * (1 - arm)));
  b.hp -= real; b.hurt = 0.12; b.hurtT = 0;
  if (b === P) { shake = 4; sfx('hurt'); }
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
  b.vx += dx / d * 110; b.vy += dy / d * 110; a.vx -= dx / d * 40; a.vy -= dy / d * 40;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  puff(mx, my, '#ffffff', 4, 60, 0.3); puff(mx, my, b === P ? '#ff5d6c' : '#ffd34d', 3, 50, 0.35);
  texts.push({ x: b.x + (Math.random() - 0.5) * 6, y: b.y - b.r, txt: '-' + real, col: b === P ? '#ff5d6c' : '#ffffff', life: 0.8, sm: 1 });
  const th = b.st ? b.st.thorns || 0 : 0;
  if (th > 0 && a.hp > 0) { a.hp -= th; a.hurt = 0.12; texts.push({ x: a.x, y: a.y - a.r, txt: '-' + th, col: '#d9cff5', life: 0.7, sm: 1 }); }
  if (a === P && P.st.venom) { b.poison = 4; b.pdps = P.st.venom; }
  if (b === P && P.hp <= 0) die(a.name);
  else if (b === P && S.parts.ink && P.inkCd <= 0 && P.hp < P.maxHp * 0.35) releaseInk();
}
function shock() {
  const lv = S.parts.shock;
  if (!lv || !P.alive || P.shockCd > 0 || S.mode !== 'play' || shopOpen || overlayOn) return;
  const s = SHOCK[lv];
  P.shockCd = s.cd; P.zap = 0.3; P.zapR = s.r;
  const zapE = e => {
    if (e.dead > 0 || e.gone || Math.hypot(e.x - P.x, e.y - P.y) > s.r + e.r) return;
    e.hp -= s.dmg; e.hurt = 0.2; e.stun = 1.6; e.aggro = Math.max(e.aggro || 0, 4);
    texts.push({ x: e.x, y: e.y - e.r, txt: '-' + s.dmg, col: '#8ff0ff', life: 0.9, sm: 1 });
  };
  preds.forEach(zapE); rivals.forEach(zapE);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; fx.push({ x: P.x + Math.cos(a) * 6, y: P.y + Math.sin(a) * 6, vx: Math.cos(a) * s.r * 4.5, vy: Math.sin(a) * s.r * 4.5, life: 0.45, col: i % 3 ? '#8ff0ff' : '#ffffff' }); }
  shake = 3; sfx('zap');
}
function releaseInk() {
  const s = INK[S.parts.ink];
  P.inkCd = s.cd; P.boost = 100;
  const lose = e => { if (Math.hypot(e.x - P.x, e.y - P.y) < s.r) { e.lost = 3.5; e.aggro = 0; if (e.mode === 'hunt') e.mode = 'feed'; } };
  preds.forEach(lose); rivals.forEach(lose);
  for (let i = 0; i < 26 + S.parts.ink * 14; i++) { const a = Math.random() * 6.283, v = 15 + Math.random() * 45; fx.push({ x: P.x, y: P.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2 + Math.random() * 1.2, ink: 1 }); }
  toast('Mustepilvi! Pedot kadottivat sinut'); sfx('ink');
}
function fight(e) {
  const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 0.01, m = P.r + e.r;
  if (d >= m) return;
  const push = (m - d) * 0.5;
  P.x -= dx / d * push; P.y -= dy / d * push; e.x += dx / d * push; e.y += dy / d * push;
  if (P.biteCd <= 0) {
    const ram = P.boosting ? P.st.ram : 0;
    P.biteCd = 0.45; hit(P, e, P.st.bite + ram); e.aggro = 6; sfx('bite');
    if (ram) { e.vx += (dx / d) * 120; e.vy += (dy / d) * 120; texts.push({ x: P.x, y: P.y - P.r - 6, txt: 'Rynnäkkö!', col: '#efe6d0', life: 0.7, sm: 1 }); }
  }
  const hostile = e.kind === 'pred' || e.mode === 'hunt' || e.aggro > 0;
  if (P.alive && hostile && !(e.stun > 0) && !(e.lost > 0) && e.biteCd <= 0 && P.shield <= 0 && e.hp > 0) { e.biteCd = e.cd; hit(e, P, e.bite); }
}
function killEnemy(e) {
  const reward = e.kind === 'pred' ? e.sp.kelp : 15 + Math.floor(e.score * 0.12);
  gainKelp(reward, e.x, e.y - 6, true); S.stats.kills++;
  puff(e.x, e.y, '#ffd34d', 14, 90, 0.7); puff(e.x, e.y, '#ffffff', 10, 70, 0.5); sfx('kill');
  toast(`Söit: ${e.name}  +${reward}`);
  if (e.kind === 'pred') e.gone = true;
  else { e.dead = 8; e.score = Math.floor(e.score * 0.6); e.kelp = 0; e.target = null; e.x = -9999; e.y = -9999; }
}
function die(by) {
  if (!P.alive) return;
  P.alive = false; S.stats.deaths++;
  const lost = Math.floor(S.kelp * 0.3); S.kelp -= lost;
  puff(P.x, P.y, '#ff5d6c', 18, 90, 0.8); puff(P.x, P.y, '#ffffff', 10, 60, 0.6); sfx('die');
  setTimeout(() => showOverlay('dead', { by, lost }), 900);
}

// ================= Partikkelit =================
function puff(x, y, col, n, spd, life) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = spd * (0.3 + Math.random() * 0.7); fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), col }); }
}
function bubble(x, y) { if (y > 4) fx.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -14 - Math.random() * 12, life: 1.6 + Math.random() * 1.4, b: 1, ph: Math.random() * 6 }); }

// ================= Päivitys =================
function update(dt) {
  const play = S.mode === 'play';
  if (play && P.alive) updPlayer(dt);
  updBugs(dt);
  for (const e of preds) { updPred(e, dt); poisonTick(e, dt); }
  for (const e of rivals) { updRival(e, dt); if (!(e.dead > 0)) poisonTick(e, dt); }
  if (play && P.alive) {
    for (const e of preds) if (!e.gone) fight(e);
    for (const e of rivals) if (e.dead <= 0) fight(e);
  }
  for (const e of preds) if (e.hp <= 0 && !e.gone) killEnemy(e);
  for (const e of rivals) if (e.hp <= 0 && e.dead <= 0) killEnemy(e);
  preds = preds.filter(e => !e.gone);
  bugs = bugs.filter(b => !b.dead);
  // Uudet ötökät ja pedot
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = 0.5;
    const bc = [0, 0, 0, 0, 0], pc = [0, 0, 0, 0, 0];
    for (const b of bugs) bc[b.z]++;
    for (const e of preds) pc[e.z]++;
    for (let z = 0; z < NZ; z++) {
      for (let k = 0; k < 3 && bc[z] + k < BUGS_PER_ZONE; k++) spawnBug(z, true);
      if (pc[z] < ZONES[z].predN && Math.random() < 0.12) spawnPred(z, true);
    }
  }
  // Lähteiden kuplat
  for (const d of World.dyn) if (d.type === 'vent' && Math.random() < dt * 3 && Math.abs(d.x - cam.x - VW / 2) < VW) bubble(d.x + (Math.random() - 0.5) * 3, d.y - d.h - 2);
  for (const p of fx) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.b) { p.x += Math.sin(S.t * 4 + p.ph) * 0.15; if (p.y < 1) p.life = 0; }
    else if (p.ink) { p.vx *= 0.95; p.vy *= 0.95; }
    else { p.vx *= 0.92; p.vy *= 0.92; }
  }
  fx = fx.filter(p => p.life > 0);
  for (const t of texts) { t.life -= dt; t.y -= dt * (t.sm ? 10 : 16); }
  texts = texts.filter(t => t.life > 0);
  if (play) checkGoals();
}
function updPlayer(dt) {
  const st = P.st;
  P.biteCd -= dt; P.hurt -= dt; P.hurtT += dt; if (P.shield > 0) P.shield -= dt;
  P.shockCd -= dt; P.inkCd -= dt; P.zap -= dt;
  let tx = 0, ty = 0, want = 0;
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (kx || ky) { const l = Math.hypot(kx, ky); tx = kx / l; ty = ky / l; want = 1; }
  else if (joy.active) {
    // Kosketusnäytön virtuaaliohjain (ei seuraa sormea, vaan toimii kuin tikku)
    const l = Math.hypot(joy.dx, joy.dy);
    if (l > 6) { tx = joy.dx / l; ty = joy.dy / l; want = clamp((l - 6) / 40, 0, 1); }
  }
  const boosting = (mouse.down || keys.Space || touchBoost) && P.boost > 1 && want > 0;
  P.boosting = boosting;
  if (boosting) { P.boost -= st.boostDrain * dt; if (Math.random() < dt * 25) bubble(P.x - Math.cos(P.ang) * P.r, P.y - Math.sin(P.ang) * P.r); }
  else P.boost = Math.min(100, P.boost + st.boostRegen * dt);
  const spd = st.spd * want * (boosting ? st.boostMul : 1), k = Math.min(1, st.accel * dt * (boosting ? 1.6 : 1));
  P.vx += (tx * spd - P.vx) * k; P.vy += (ty * spd - P.vy) * k;
  moveEnt(P, dt);
  if (P.hurtT > 3) P.hp = Math.min(P.maxHp, P.hp + st.regen * dt);
  P.pressure = st.allow < 4 && P.y < zoneTop(st.allow);
  if (P.pressure) { P.hp -= P.maxHp * 0.14 * st.pressureMul * dt; P.hurtT = 0; if (P.hp <= 0) die('Paine'); }
  if (st.allow >= 4 && P.y < P.r * 0.4 + 2 && !S.won) win();
  const z = zoneAt(P.y);
  if (z !== lastZone) { if (lastZone >= 0 || z > 0) enterZone(z); lastZone = z; if (z > S.maxZone) S.maxZone = z; }
  if (Math.random() < dt * 0.5) bubble(P.x + Math.cos(P.ang) * P.r * 0.6, P.y - 2);
}

// ================= Piirto =================
function lurePos(e, fr) {
  if (!fr.lure) return null;
  const ux = fr.lure.x - fr.cx, uy = (fr.lure.y - fr.cy) * (Math.cos(e.ang) < 0 ? -1 : 1), a = qa(e.ang);
  return { x: e.x + Math.cos(a) * ux - Math.sin(a) * uy, y: e.y + Math.sin(a) * ux + Math.cos(a) * uy };
}
const qa = a => Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
function drawEnt(e, cx, cy) {
  const sx = e.x - cx, sy = e.y - cy;
  if (sx < -80 || sy < -80 || sx > VW + 80 || sy > VH + 80) return;
  const fr = e.fr[Math.floor(e.ph * 3) % 2];
  bx.save(); bx.translate(Math.round(sx), Math.round(sy)); bx.rotate(qa(e.ang));
  if (Math.cos(e.ang) < 0) bx.scale(1, -1);
  bx.drawImage(e.hurt > 0 ? fr.f : fr.c, -fr.cx, -fr.cy);
  bx.restore();
}
function pcircle(x, y, r, col) {
  bx.fillStyle = col;
  const n = Math.ceil(r * 6);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; bx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); }
}
function render() {
  const cx = Math.round(cam.x), cy = Math.round(cam.y), t = S.t, play = S.mode === 'play';
  bx.imageSmoothingEnabled = false;
  drawBackground(bx, cx, cy, VW, VH, t);
  const lights = [];
  // Ötökät
  for (const b of bugs) {
    const sx = b.x - cx, sy = b.y - cy;
    if (sx < -10 || sy < -10 || sx > VW + 10 || sy > VH + 10) continue;
    const spr = BUG_SPR[b.type][b.gold ? 'g' : 'n'], bob = Math.round(Math.sin(b.ph * 4) * 0.6);
    const ox = spr.width >> 1, oy = (spr.height >> 1) - bob;
    if (b.face < 0) { bx.save(); bx.translate(Math.round(sx), 0); bx.scale(-1, 1); bx.drawImage(spr, -ox, Math.round(sy) - oy); bx.restore(); }
    else bx.drawImage(spr, Math.round(sx) - ox, Math.round(sy) - oy);
    if (b.z <= 2 || b.gold) lights.push({ x: b.x, y: b.y, r: b.gold ? 14 : 9, a: 0.9 });
  }
  for (const d of World.dyn) if (d.light && Math.abs(d.x - cx - VW / 2) < VW && Math.abs(d.y - cy - VH / 2) < VH) lights.push({ x: d.x, y: d.y - (d.h || 2), r: d.light.r, a: 0.85 });
  // Olennot
  for (const e of preds) {
    drawEnt(e, cx, cy);
    const l = lurePos(e, e.fr[0]); if (l) lights.push({ x: l.x, y: l.y, r: 16, a: 0.9, glow: e.fr[0].lureCol || '#9dfff0', lc: PRED[e.k].look.lureCol });
  }
  for (const e of rivals) {
    if (e.dead > 0) continue;
    drawEnt(e, cx, cy);
    lights.push({ x: e.x, y: e.y, r: 18 + e.p.lure * 12, a: 0.55 });
    const l = lurePos(e, e.fr[0]); if (l) lights.push({ x: l.x, y: l.y, r: 12, a: 0.9, lc: '#aaffef' });
  }
  if (play && P.alive) {
    drawEnt(P, cx, cy);
    lights.push({ x: P.x, y: P.y, r: P.st.light, a: 1 });
    const l = lurePos(P, P.fr[0]); if (l) lights.push({ x: l.x, y: l.y, r: 14 + S.parts.lure * 6, a: 1, lc: '#aaffef' });
    if (P.zap > 0) {
      const zr = P.zapR * (1 - P.zap / 0.3) + 4;
      pcircle(P.x - cx, P.y - cy, zr, '#e8ffff'); pcircle(P.x - cx, P.y - cy, zr - 2, '#8ff0ff');
      lights.push({ x: P.x, y: P.y, r: P.zapR * 1.6, a: 1 });
    }
    if (P.shield > 0) pcircle(P.x - cx, P.y - cy, P.r + 5 + Math.sin(t * 6) * 0.6, P.shield < 2 && (t * 8 | 0) % 2 ? 'rgba(111,227,255,0.3)' : 'rgba(111,227,255,0.85)');
  }
  // Partikkelit
  for (const p of fx) {
    const sx = Math.round(p.x - cx), sy = Math.round(p.y - cy);
    if (p.b) { bx.fillStyle = 'rgba(220,245,255,0.75)'; bx.fillRect(sx, sy, 1, 1); bx.fillStyle = 'rgba(255,255,255,0.9)'; bx.fillRect(sx + 1, sy - 1, 1, 1); }
    else if (p.ink) { bx.fillStyle = `rgba(22,12,38,${Math.min(0.85, p.life / 2).toFixed(2)})`; bx.fillRect(sx - 3, sy - 3, 7, 7); }
    else { bx.fillStyle = p.col; bx.fillRect(sx, sy, p.life > 0.25 ? 2 : 1, p.life > 0.25 ? 2 : 1); }
  }
  drawSurface(bx, cx, cy, VW, t);
  drawDarkness(bx, cx, cy, VW, VH, lights);
  // Hehku pimeyden päälle
  bx.save(); bx.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    if (!L.lc) continue;
    const sx = Math.round(L.x - cx), sy = Math.round(L.y - cy);
    bx.fillStyle = L.lc; bx.globalAlpha = 0.25; bx.fillRect(sx - 2, sy - 2, 5, 5); bx.globalAlpha = 0.9; bx.fillRect(sx, sy, 1, 1);
  }
  bx.globalAlpha = 1;
  for (const b of bugs) {
    if (b.z > 2 && !b.gold) continue;
    const sx = Math.round(b.x - cx), sy = Math.round(b.y - cy);
    if (sx < 0 || sy < 0 || sx > VW || sy > VH) continue;
    const g = b.gold ? '#ffd34d' : BUGT[b.type].glow;
    if (!g) continue;
    bx.fillStyle = g; bx.globalAlpha = 0.18 + Math.sin(b.ph * 3) * 0.08; bx.fillRect(sx - 2, sy - 2, 5, 5);
    bx.globalAlpha = 0.7; bx.fillRect(sx, sy, 1, 1);
  }
  bx.restore();
  // Paineraja
  const lim = play ? (P.st.allow < 4 ? zoneTop(P.st.allow) : null) : null;
  if (lim !== null) {
    const ly = Math.round(lim - cy);
    if (ly > -2 && ly < VH + 2) {
      const off = Math.floor(t * 12) % 8;
      bx.fillStyle = (t * 2 | 0) % 2 ? '#ff5d6c' : '#ff9aa4';
      for (let x = -off; x < VW; x += 8) bx.fillRect(x, ly, 4, 1);
      bx.fillStyle = 'rgba(255,93,108,0.12)'; bx.fillRect(0, ly - 6, VW, 6);
    }
  }
  // Skaalaus näytölle
  ctx.imageSmoothingEnabled = false;
  const shx = shake > 0 ? Math.round((Math.random() - 0.5) * shake) * SC / 2 : 0, shy = shake > 0 ? Math.round((Math.random() - 0.5) * shake) * SC / 2 : 0;
  ctx.drawImage(buf, shx, shy, VW * SC, VH * SC);
  drawLabels(cx, cy, lim);
}
function txt(s, x, y, size, col, weight) {
  ctx.font = `${weight || 600} ${Math.round(size * DPR)}px 'Pixelify Sans', sans-serif`;
  ctx.lineWidth = Math.max(2, 3 * DPR); ctx.strokeStyle = 'rgba(4,6,15,0.85)'; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function drawLabels(cx, cy, lim) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const W = (x) => (x - cx) * SC, H = (y) => (y - cy) * SC;
  const bar = (e, col) => {
    if (e.hp >= e.maxHp) return;
    const w = Math.max(24 * DPR, e.r * 2.2 * SC), x = W(e.x) - w / 2, y = H(e.y - e.r) - 30 * DPR;
    ctx.fillStyle = 'rgba(4,6,15,0.8)'; ctx.fillRect(x - 2, y - 2, w + 4, 6 * DPR + 4);
    ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(e.hp / e.maxHp, 0, 1), 6 * DPR);
  };
  for (const e of preds) {
    if (Math.abs(e.x - cx - VW / 2) > VW / 2 + 40 || Math.abs(e.y - cy - VH / 2) > VH / 2 + 40) continue;
    if (darkAt(e.y) > 0.5 && P && Math.hypot(e.x - P.x, e.y - P.y) > P.st.light + 20 && e.hp >= e.maxHp) continue;
    txt(e.name, W(e.x), H(e.y - e.r) - 4 * DPR, 12, '#ffb3b8');
    bar(e, '#ff5d6c');
  }
  for (const e of rivals) {
    if (e.dead > 0 || Math.abs(e.x - cx - VW / 2) > VW / 2 + 40 || Math.abs(e.y - cy - VH / 2) > VH / 2 + 40) continue;
    txt(e.name, W(e.x), H(e.y - e.r) - 16 * DPR, 13, '#ffffff');
    txt(fmtN(e.score), W(e.x), H(e.y - e.r) - 3 * DPR, 12, '#ffd34d');
    bar(e, '#ffb347');
  }
  if (S.mode === 'play' && P.alive) {
    txt(S.name, W(P.x), H(P.y - P.r) - 16 * DPR, 13, '#ffffff');
    txt(fmtN(S.score), W(P.x), H(P.y - P.r) - 3 * DPR, 12, '#ffd34d');
  }
  for (const t of texts) {
    ctx.globalAlpha = clamp(t.life * 2, 0, 1);
    txt(t.txt, W(t.x), H(t.y), t.sm ? 14 : t.big ? 20 : 16, t.col, 700);
  }
  ctx.globalAlpha = 1;
  if (joy.active && S.mode === 'play') {
    const jx = joy.sx * DPR, jy = joy.sy * DPR, R = 44 * DPR, l = Math.hypot(joy.dx, joy.dy) * DPR, k = l > R ? R / l : 1;
    ctx.lineWidth = 3 * DPR; ctx.strokeStyle = 'rgba(111,227,255,0.6)';
    ctx.beginPath(); ctx.arc(jx, jy, R, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(111,227,255,0.55)';
    ctx.beginPath(); ctx.arc(jx + joy.dx * DPR * k, jy + joy.dy * DPR * k, 16 * DPR, 0, 6.283); ctx.fill();
  }
  if (lim !== null) {
    const ly = H(lim);
    if (ly > 20 * DPR && ly < cv.height + 4) {
      const need = S.parts.gills + 1, nm = PART.gills.lv[need];
      for (let x = ((-cx * SC) % (420 * DPR)) + 200 * DPR; x < cv.width + 200; x += 420 * DPR) txt(`${nm} tarvitaan (Kidukset ${need})`, x, ly - 6 * DPR, 14, '#ff9aa4', 700);
    }
  }
}

// ================= Silmukka =================
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const paused = shopOpen || overlayOn;
  if (S.mode === 'play' && !paused) { S.t += dt; S.play += dt; update(dt); followCam(dt); }
  else if (S.mode === 'menu') {
    S.t += dt; update(dt);
    cam.x = WORLD_W / 2 - VW / 2 + Math.sin(S.t * 0.05) * 900; cam.y = ZONE_H * 0.12 - VH * 0.2;
    clampCam();
  } else if (S.mode === 'play' && !P.alive) { S.t += dt; update(dt); }
  if (shake > 0) shake = Math.max(0, shake - dt * 20);
  render();
  updateHUD(dt);
  requestAnimationFrame(frame);
}
function clampCam() { cam.x = clamp(cam.x, 0, WORLD_W - VW); cam.y = clamp(cam.y, -SKY, WORLD_H - VH); }
function followCam(dt) {
  const k = Math.min(1, dt * 5);
  cam.x += (P.x - VW / 2 - cam.x) * k; cam.y += (P.y - VH / 2 - cam.y) * k;
  clampCam();
}

// ================= Ääni =================
let AC = null;
const SFX = {
  eat: ['square', 660, 990, 0.06, 0.035], bite: ['square', 200, 90, 0.08, 0.05], hurt: ['sawtooth', 150, 60, 0.15, 0.06],
  kill: ['square', 300, 900, 0.25, 0.06], buy: ['triangle', 520, 1040, 0.3, 0.1], zone: ['triangle', 330, 660, 0.6, 0.09],
  die: ['sawtooth', 300, 40, 0.8, 0.08], goal: ['triangle', 660, 1320, 0.25, 0.08], no: ['square', 160, 120, 0.12, 0.05],
  zap: ['sawtooth', 1200, 120, 0.35, 0.07], ink: ['triangle', 220, 70, 0.45, 0.09],
};
function sfx(k) {
  if (!S.sound || !AC) return;
  try {
    const p = SFX[k], t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = p[0]; o.frequency.setValueAtTime(p[1], t); o.frequency.exponentialRampToValueAtTime(p[2], t + p[3]);
    g.gain.setValueAtTime(p[4], t); g.gain.exponentialRampToValueAtTime(0.0001, t + p[3]);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + p[3] + 0.02);
  } catch (e) { /* ääni ei käytettävissä */ }
}
function initAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
