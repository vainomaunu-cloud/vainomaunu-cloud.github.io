'use strict';
// ================= Käyttöliittymä =================
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fi = n => Math.floor(n).toLocaleString('fi-FI');
let uiT = 0, lbT = 0, cardT = 0, bannerT = 0, toastT = 0, saveT = 5, hoverPart = null, abilHtml = '';

const GOALS = [
  { t: 'Syö hehkuvia ötököitä', n: 10, v: () => S.stats.bugs },
  { t: 'Avaa EVOLVE ja osta ruumiinosa', n: 1, v: () => S.stats.buys },
  { t: 'Kehitä Painekidukset (Kidukset 1)', n: 1, v: () => S.parts.gills },
  { t: 'Nouse Syvänteeseen', n: 1, v: () => S.maxZone >= 1 ? 1 : 0 },
  { t: 'Voita peto tai rivaali', n: 1, v: () => S.stats.kills },
  { t: 'Nouse Keskiyön vyöhykkeelle', n: 1, v: () => S.maxZone >= 2 ? 1 : 0 },
  { t: 'Nouse Hämärävyöhykkeelle', n: 1, v: () => S.maxZone >= 3 ? 1 : 0 },
  { t: 'Nouse Aurinkovyöhykkeelle', n: 1, v: () => S.maxZone >= 4 ? 1 : 0 },
  { t: 'Kehitä Kiduskeuhkot ja ui pintaan', n: 1, v: () => S.won ? 1 : 0 },
  { t: 'Nouse tulostaulun kärkeen', n: 1, v: () => rank() === 1 ? 1 : 0 },
];
function checkGoals() {
  while (S.goal < GOALS.length && GOALS[S.goal].v() >= GOALS[S.goal].n) { S.goal++; sfx('goal'); toast('Tavoite suoritettu!'); }
}
function goalText() {
  if (S.goal >= GOALS.length) return 'Kaikki tavoitteet suoritettu – tee olennostasi legenda!';
  const g = GOALS[S.goal], v = Math.min(g.v(), g.n);
  return 'TAVOITE: ' + g.t + (g.n > 1 ? `  ${v}/${g.n}` : '');
}
function board() {
  const L = rivals.map(e => ({ n: e.name, s: e.score, me: false }));
  L.push({ n: S.name, s: S.score, me: true });
  return L.sort((a, b) => b.s - a.s);
}
function rank() { return board().findIndex(x => x.me) + 1; }
function canAfford() { return PARTS.some(d => S.parts[d.id] < d.max && S.kelp >= d.cost[S.parts[d.id]]); }

function updateHUD(dt) {
  if (S.mode !== 'play') return;
  $('hpF').style.width = (100 * clamp(P.hp / P.maxHp, 0, 1)) + '%';
  $('boF').style.width = clamp(P.boost, 0, 100) + '%';
  uiT -= dt;
  if (uiT <= 0) {
    uiT = 0.1;
    $('kelpN').textContent = fi(S.kelp);
    $('evoK').textContent = fi(S.kelp);
    $('hpT').textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.maxHp}`;
    $('depth').textContent = `Syvyys ${fi(depthM(P.y))} m`;
    $('zoneN').textContent = ZONES[zoneAt(P.y)].name;
    const st = $('status');
    if (P.alive && P.pressure) { st.textContent = 'PAINE!  Kiduksesi eivät kestä – sukella alemmas'; st.className = 'bad'; }
    else if (P.alive && P.shield > 0) { st.innerHTML = `<b>SUOJA</b> Pedot eivät voi purra ${fmtT(P.shield)}`; st.className = ''; }
    else { st.textContent = ''; st.className = ''; }
    $('warn').style.opacity = P.alive && P.pressure ? 0.55 + 0.4 * Math.sin(S.t * 8) : 0;
    $('goal').textContent = goalText();
    $('evoBtn').classList.toggle('ready', canAfford());
    const t = tierOf(S.parts);
    $('species').innerHTML = `<b>${tierName(S.parts, S.species)}</b> / T${t} / ${P.maxHp} HP`;
    // Erikoiskykyjen tila
    const ab = [];
    if (S.parts.shock) ab.push(`<button class="ab${P.shockCd <= 0 ? ' on' : ''}" data-ab="shock">Q Sähköisku${P.shockCd > 0 ? ' ' + Math.ceil(P.shockCd) + ' s' : ''}</button>`);
    if (S.parts.ink) ab.push(`<span class="ab${P.inkCd <= 0 ? ' on' : ''}">Muste ${P.inkCd > 0 ? Math.ceil(P.inkCd) + ' s' : 'valmiina'}</span>`);
    if (S.parts.venom) ab.push('<span class="ab on v">Myrkkypurenta</span>');
    if (S.parts.horn) ab.push(`<span class="ab${P.boosting ? ' on' : ''}">Sarvi: vauhtipuuska + törmäys</span>`);
    const h = ab.join('');
    if (h !== abilHtml) { abilHtml = h; $('abil').innerHTML = h; }
  }
  lbT -= dt; if (lbT <= 0) { lbT = 0.5; updateLB(); drawMini(); }
  if (cardT > 0) { cardT -= dt; if (cardT <= 0) $('card').classList.remove('on'); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
}
function updateLB() {
  const L = board(), r = rank();
  let h = '<li class="h">Tulostaulu</li>' + L.slice(0, 8).map((x, i) => `<li class="${x.me ? 'me' : ''}"><span>${i + 1}. ${esc(x.n)}</span><b>${fmtN(x.s)}</b></li>`).join('');
  if (r > 8) h += `<li class="me"><span>${r}. ${esc(S.name)}</span><b>${fmtN(S.score)}</b></li>`;
  $('lb').innerHTML = h;
}
function drawMini() {
  const c = $('mini'), m = c.getContext('2d'), w = c.width, h = c.height, sx = w / WORLD_W, sy = h / WORLD_H;
  for (let z = 0; z < NZ; z++) { m.fillStyle = ZONE_COL[z]; m.fillRect(0, Math.floor(zoneTop(z) * sy), w, Math.ceil(ZONE_H * sy) + 1); }
  m.fillStyle = 'rgba(0,0,0,0.35)';
  for (const rk of World.rocks) m.fillRect(Math.round(rk.mx * sx) - 3, Math.round(rk.my * sy) - 1, 6, 3);
  const a = P.st.allow;
  if (a < 4) {
    const ly = Math.round(zoneTop(a) * sy);
    m.fillStyle = 'rgba(4,6,15,0.55)'; m.fillRect(0, 0, w, ly);
    m.fillStyle = '#ff5d6c'; for (let x = 0; x < w; x += 4) m.fillRect(x, ly, 2, 1);
  }
  for (const e of rivals) if (e.dead <= 0) { m.fillStyle = e.pal.body; m.fillRect(Math.round(e.x * sx) - 1, Math.round(e.y * sy) - 1, 2, 2); }
  if (P.st.seePreds) { m.fillStyle = '#ff5d6c'; for (const e of preds) m.fillRect(Math.round(e.x * sx) - 1, Math.round(e.y * sy) - 1, 2, 2); }
  m.strokeStyle = 'rgba(255,255,255,0.5)'; m.lineWidth = 1;
  m.strokeRect(Math.round(cam.x * sx) + 0.5, Math.round(cam.y * sy) + 0.5, Math.round(VW * sx), Math.round(VH * sy));
  m.fillStyle = '#ffffff'; m.fillRect(Math.round(P.x * sx) - 2, Math.round(P.y * sy) - 2, 4, 4);
  m.fillStyle = '#ffd34d'; m.fillRect(Math.round(P.x * sx) - 1, Math.round(P.y * sy) - 1, 2, 2);
}
function showCard(sec) {
  const t = tierOf(S.parts);
  $('cardT').textContent = `${tierName(S.parts, S.species)}  /  Taso ${t}`;
  $('cardS').innerHTML = `<span>${P.maxHp} HP</span><span>${P.st.bite} purenta</span><span>${P.st.spd} nopeus</span><span>${Math.round(P.st.armor * 100)} % panssari</span>`;
  $('cardD').textContent = `Selviää vyöhykkeillä ${ZONES[0].name} – ${ZONES[P.st.allow].name}.` + (S.parts.spikes ? ' Purijat saavat piikeistä vahinkoa.' : '');
  const c = $('cardCv'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  drawCreatureFit(x, P.fr[0], c.width, c.height, 4);
  $('card').classList.add('on'); cardT = sec || 4;
}
function banner(t, s) { $('bannerT').textContent = t; $('bannerS').textContent = s; $('banner').classList.add('on'); bannerT = 3.2; }
function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = 2.2; }
function enterZone(z) {
  const Z = ZONES[z];
  banner(Z.name, `${fi(Z.m[1])}–${fi(Z.m[0])} m · ${Z.desc}`);
  sfx('zone');
}

// ================= EVOLVE-valikko =================
function openShop() {
  if (S.mode !== 'play' || overlayOn || !P.alive) return;
  shopOpen = true; $('shop').classList.add('on'); $('evoBtn').classList.add('hide'); renderShop();
}
function closeShop() { shopOpen = false; hoverPart = null; $('shop').classList.remove('on'); $('evoBtn').classList.remove('hide'); }
function toggleShop() { shopOpen ? closeShop() : openShop(); }
function renderShop() {
  $('shopK').textContent = fi(S.kelp);
  const card = d => {
    const l = S.parts[d.id], max = l >= d.max, cost = max ? 0 : d.cost[l], can = !max && S.kelp >= cost;
    const pips = Array.from({ length: d.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
    const btn = max ? 'Täysin kehitetty' : can ? `Kehitä <i class="ki"></i> ${cost}` : `<i class="ki"></i> ${cost} · puuttuu ${Math.ceil(cost - S.kelp)}`;
    return `<div class="part${max ? ' max' : ''}${d.id === 'gills' ? ' key' : ''}" data-id="${d.id}">
      <h4><span>${partName(d, S.species)}</span><span class="pips">${pips}</span></h4>
      <p class="cur">${partLv(d, S.species, l)}</p>
      <p class="nx">${max ? 'Ei enempää kehitettävää.' : `Seuraava: <b>${partLv(d, S.species, l + 1)}</b> – ${d.fx(l + 1)}`}</p>
      <button data-id="${d.id}" ${can ? '' : 'disabled'}>${btn}</button>
    </div>`;
  };
  $('grid').innerHTML = CATS.map(c => `<h3 class="cat">${c}</h3>` + PARTS.filter(d => d.cat === c).map(card).join('')).join('');
  drawPreview();
}
const prevCache = {};
function drawPreview() {
  const p = Object.assign({}, S.parts);
  const d = hoverPart && PART[hoverPart];
  if (d && p[d.id] < d.max) p[d.id]++;
  const key = PARTS.map(q => p[q.id]).join('');
  const ck = S.species + key, fr = prevCache[ck] || (prevCache[ck] = buildCreature(lookFromParts(p, null, S.species), 0));
  const c = $('prevCv'), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, c.height), z = Math.min(4, p.gills);
  g.addColorStop(0, waterAt(zoneTop(z) + 100)); g.addColorStop(1, waterAt(zoneBot(z) - 40));
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 26; i++) x.fillRect((i * 97) % c.width, (i * 53) % c.height, 2, 2);
  drawCreatureFit(x, fr, c.width, c.height - 10, 6);
  const a = statsFor(S.parts, S.species), b = statsFor(p, S.species);
  const row = (n, va, vb, f) => {
    const s = f ? f : v => v, up = vb > va;
    return `<div><span>${n}</span><b class="${up ? 'up' : ''}">${s(va)}${up ? ` → ${s(vb)}` : ''}</b></div>`;
  };
  $('pstats').innerHTML = `<h3>${tierName(p, S.species)} <small>T${tierOf(p)}</small></h3>` +
    row('HP', a.maxHp, b.maxHp) + row('Purenta', a.bite, b.bite) + row('Nopeus', a.spd, b.spd) +
    row('Panssari', a.armor, b.armor, v => Math.round(v * 100) + ' %') + row('Näkö', a.light, b.light) +
    row('Kelppiä / ötökkä', a.kelpMul, b.kelpMul, v => '+' + Math.round((v - 1) * 100) + ' %') +
    row('Myrkky', a.venom, b.venom, v => v ? v + '/s' : '–') + row('Rynnäkkö', a.ram, b.ram, v => v ? '+' + v : '–') +
    row('Ylin vyöhyke', a.allow, b.allow, v => ZONES[v].name);
}
function buy(id) {
  const d = PART[id], l = S.parts[id];
  if (l >= d.max) return;
  const c = d.cost[l];
  if (S.kelp < c) { sfx('no'); return; }
  S.kelp -= c; S.parts[id]++; S.stats.buys++;
  rebuildPlayer(); sfx('buy'); renderShop(); showCard(5); save();
  puff(P.x, P.y, '#8ee06a', 16, 70, 0.7);
  if (id === 'gills') toast(`Uusi vyöhyke avattu: ${ZONES[S.parts.gills].name}`);
}

// ================= Peittonäkymät =================
function showOverlay(kind, data) {
  overlayOn = true; closeShop();
  const box = $('ovBox');
  document.body.classList.toggle('menu', kind === 'start');
  if (kind === 'start') {
    const sv = load();
    if (!SPECIES[pickSpc]) pickSpc = 'kala';
    const svSpc = sv ? (SPECIES[sv.species] ? sv.species : 'kala') : null;
    box.innerHTML = `<h1>Syvyyksistä</h1>
      <p class="sub">Synnyt meren pohjahaudassa 11 000 metrin syvyydessä. Syö hehkuvia ötököitä, kerää kelppiä ja osta <b>EVOLVE</b>-valikosta uusia ruumiinosia. Mitä paremmat kidukset, sitä ylemmäs pääset – aina pintaan asti.</p>
      <h2 id="spcH">Valitse, minä aloitat</h2>
      <div class="spc" role="group" aria-labelledby="spcH">${SPECIES_IDS.map(id => `<button type="button" data-spc="${id}" aria-pressed="${id === pickSpc}"><canvas width="150" height="96" data-cv="${id}"></canvas><b>${SPECIES[id].name}</b><span>${SPECIES[id].desc}</span><em>${SPECIES[id].trait}</em></button>`).join('')}</div>
      <input id="nick" maxlength="14" placeholder="Olentosi nimi" value="${esc(sv && sv.name || '')}" aria-label="Olentosi nimi">
      <div class="row">${sv ? `<button class="btn" id="bCont">Jatka: ${SPECIES[svSpc].name} (${fi(sv.kelp)} kelppiä)</button><button class="btn alt" id="bStart">Uusi peli</button>` : '<button class="btn" id="bStart">Aloita</button>'}</div>
      <ul class="keys"><li><b>Nuolet / WASD</b> uinti</li><li><b>Välilyönti</b> vauhtipuuska</li><li><b>E</b> Evolve-valikko</li><li><b>Q</b> sähköisku (kun kehitetty)</li><li><b>M</b> äänet</li></ul>`;
    box.querySelectorAll('[data-cv]').forEach(c => drawSpeciesIcon(c, c.dataset.cv));
  } else if (kind === 'dead') {
    box.innerHTML = `<h1>Sinut syötiin!</h1>
      <p class="sub">${data.by === 'Paine' ? 'Paine murskasi sinut – kidukset eivät kestäneet.' : `Sinut söi <b>${esc(data.by)}</b>.`}</p>
      <p>Menetit ${fi(data.lost)} kelppiä. Ruumiinosat säilyvät.</p>
      <div class="row"><button class="btn" id="bRes">Synny uudelleen</button></div>`;
  } else if (kind === 'win') {
    box.innerHTML = `<h1>${SPECIES[S.species].win}</h1>
      <p class="sub">Nousit 11 000 metrin syvyydestä pintaan ajassa <b>${fmtT(S.play)}</b>.</p>
      <div class="facts"><div><b>${fi(S.stats.bugs)}</b><span>ötökkää syöty</span></div><div><b>${fi(S.stats.kills)}</b><span>petoa voitettu</span></div><div><b>${fi(S.stats.deaths)}</b><span>kertaa syöty</span></div></div>
      <div class="row"><button class="btn" id="bWin">Jatka uintia</button></div>`;
  }
  $('ov').classList.add('on');
  const b = box.querySelector('.btn'); if (b) setTimeout(() => b.focus(), 50);
}
function hideOverlay() { overlayOn = false; $('ov').classList.remove('on'); document.body.classList.remove('menu'); }
// Lajikortin kuva: hieman kehittynyt olento, rajattu tiukasti ja kokonaislukuskaalattu
let pickSpc = 'kala';
function trimBox(fr) {
  const d = fr.c.getContext('2d').getImageData(0, 0, fr.W, fr.H).data;
  let x0 = fr.W, y0 = fr.H, x1 = -1, y1 = -1;
  for (let y = 0; y < fr.H; y++) for (let x = 0; x < fr.W; x++) if (d[(y * fr.W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? { x: 0, y: 0, w: fr.W, h: fr.H } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function drawSpeciesIcon(c, spc) {
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  const fr = buildCreature(lookFromParts(Object.assign(noParts(), { gills: 2, fins: 2, tail: 1, jaw: 2, armor: 1, body: 1, eyes: 1 }), null, spc), 0);
  const b = trimBox(fr), s = Math.max(1, Math.floor(Math.min((c.width - 8) / b.w, (c.height - 4) / b.h)));
  x.drawImage(fr.c, b.x, b.y, b.w, b.h, Math.round((c.width - b.w * s) / 2), Math.round((c.height - b.h * s) / 2), b.w * s, b.h * s);
}
function startGame(cont) {
  initAudio();
  const nm = ($('nick') && $('nick').value || '').trim().slice(0, 14);
  const sv = cont ? load() : null;
  S.species = sv ? (SPECIES[sv.species] ? sv.species : 'kala') : pickSpc;
  if (sv) {
    Object.assign(S, { kelp: sv.kelp || 0, score: sv.score || 0, parts: Object.assign(noParts(), sv.parts), stats: Object.assign({ bugs: 0, buys: 0, kills: 0, deaths: 0 }, sv.stats), maxZone: sv.maxZone || 0, goal: sv.goal || 0, won: !!sv.won, play: sv.play || 0 });
  } else {
    Object.assign(S, { kelp: 0, score: 0, parts: noParts(), stats: { bugs: 0, buys: 0, kills: 0, deaths: 0 }, maxZone: 0, goal: 0, won: false, play: 0 });
  }
  S.name = nm || (sv && sv.name) || 'Pikkuinen' + (Math.random() * 90 + 10 | 0);
  S.mode = 'play'; P.name = S.name; P.maxHp = 0;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  keys = {}; mouse.down = false; joy.active = false;
  rebuildPlayer(); respawn();
  for (const e of preds) if (Math.hypot(e.x - P.x, e.y - P.y) < 260) { const s = safeSpot(e.z, true); e.x = e.hx = s.x; e.y = e.hy = s.y; }
  for (const e of rivals) if (e.dead <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 260) placeRival(e, true);
  hideOverlay(); showCard(5); save();
  setTimeout(() => { if (S.mode === 'play') banner(ZONES[zoneAt(P.y)].name, ZONES[zoneAt(P.y)].desc); }, 600);
}
function win() { S.won = true; sfx('zone'); save(); showOverlay('win'); }

// ================= Tallennus =================
const SAVE_KEY = 'syvyyksista-v1';
function save() {
  if (S.mode !== 'play') return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ kelp: Math.floor(S.kelp), score: Math.floor(S.score), parts: S.parts, stats: S.stats, maxZone: S.maxZone, goal: S.goal, won: S.won, play: S.play, name: S.name, species: S.species })); } catch (e) { /* tallennus ei käytettävissä */ }
}
function load() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }

// ================= Syötteet =================
// Ohjaus: nuolet/WASD. Hiiri ei ohjaa kalaa (vasen nappi = vauhti, oikea = sähköisku).
// Kosketusnäytöllä virtuaalitikku: vedä sormea mistä tahansa, kala ui siihen suuntaan.
cv.addEventListener('pointerdown', e => {
  cv.focus();
  if (e.pointerType === 'touch') {
    if (!joy.active) Object.assign(joy, { active: true, id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0 });
    return;
  }
  if (e.button === 2) { shock(); return; }
  mouse.down = true;
});
cv.addEventListener('pointermove', e => {
  if (joy.active && e.pointerId === joy.id) { joy.dx = e.clientX - joy.sx; joy.dy = e.clientY - joy.sy; }
});
const endJoy = e => { if (e.pointerId === joy.id) { joy.active = false; joy.id = null; } };
addEventListener('pointerup', e => { mouse.down = false; endJoy(e); });
addEventListener('pointercancel', endJoy);
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (overlayOn && e.target.tagName === 'INPUT') { if (e.key === 'Enter') { const b = document.querySelector('#ovBox .btn'); if (b) b.click(); } return; }
  keys[e.code] = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'KeyE' && !e.repeat) toggleShop();
  if (e.code === 'KeyQ' && !e.repeat) shock();
  if (e.code === 'Escape') closeShop();
  if (e.code === 'KeyM' && !e.repeat) { S.sound = !S.sound; toast(S.sound ? 'Äänet päällä' : 'Äänet pois'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { keys = {}; mouse.down = false; touchBoost = false; });
$('evoBtn').addEventListener('click', toggleShop);
$('abil').addEventListener('pointerdown', e => { const b = e.target.closest('[data-ab]'); if (b) { e.preventDefault(); shock(); } });
$('close').addEventListener('click', closeShop);
$('grid').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b && !b.disabled) buy(b.dataset.id); });
$('grid').addEventListener('pointerover', e => { const p = e.target.closest('.part'); const id = p ? p.dataset.id : null; if (id !== hoverPart) { hoverPart = id; drawPreview(); } });
$('grid').addEventListener('pointerleave', () => { hoverPart = null; drawPreview(); });
$('ovBox').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.spc) {
    pickSpc = b.dataset.spc; sfx('buy');
    b.parentElement.querySelectorAll('[data-spc]').forEach(o => o.setAttribute('aria-pressed', o === b));
    return;
  }
  if (b.id === 'bStart') startGame(false);
  else if (b.id === 'bCont') startGame(true);
  else if (b.id === 'bRes') { respawn(); hideOverlay(); }
  else if (b.id === 'bWin') hideOverlay();
});
const bb = $('boostBtn');
bb.addEventListener('pointerdown', e => { e.preventDefault(); touchBoost = true; });
['pointerup', 'pointerleave', 'pointercancel'].forEach(k => bb.addEventListener(k, () => { touchBoost = false; }));

// ================= Käynnistys =================
function boot() {
  resize(); addEventListener('resize', resize);
  genWorld(20261214);
  const st = document.createElement('style');
  st.textContent = `.ki{background-image:url(${KELP_ICON.toDataURL()})}`;
  document.head.appendChild(st);
  newPlayer(); P.alive = false;
  for (let z = 0; z < NZ; z++) {
    for (let i = 0; i < BUGS_PER_ZONE; i++) spawnBug(z, false);
    for (let i = 0; i < ZONES[z].predN; i++) spawnPred(z, false);
  }
  rivals = RIVAL_NAMES.map((_, i) => makeRival(i));
  showOverlay('start');
  requestAnimationFrame(frame);
}
boot();
