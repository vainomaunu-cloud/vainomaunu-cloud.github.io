'use strict';
// ================= Maailman mitat =================
const WORLD_W = 3600, ZONE_H = 640, NZ = 5, WORLD_H = ZONE_H * NZ, SKY = 120;

// Vyöhykkeet alhaalta ylös: 0 = syvin
const ZONES = [
  { name: 'Pohjahauta',       m: [11000, 6000], bugs: ['larva', 'isopod', 'worm', 'flea'],                kelp: 1,  preds: ['kita', 'ahmatti'],              predN: 9, desc: 'Ikuinen pimeys ja kuumat lähteet.' },
  { name: 'Syvänne',          m: [6000, 4000],  bugs: ['larva', 'krill', 'jelly', 'squidling'],         kelp: 2,  preds: ['hirmu', 'kalmari'],             predN: 9, desc: 'Kylmää, hiljaista ja hampaikasta.' },
  { name: 'Keskiyön vyöhyke', m: [4000, 1000],  bugs: ['krill', 'copepod', 'jelly', 'squidling', 'angel'], kelp: 4, preds: ['ankerias', 'jattikalmari'],    predN: 9, desc: 'Ainoa valo on elävää valoa.' },
  { name: 'Hämärävyöhyke',    m: [1000, 200],   bugs: ['copepod', 'shrimp', 'angel', 'fry'],            kelp: 7,  preds: ['barra', 'miekka', 'piikki'],    predN: 8, desc: 'Ensimmäiset auringon säteet.' },
  { name: 'Aurinkovyöhyke',   m: [200, 0],      bugs: ['shrimp', 'crab', 'fry', 'jelly'],               kelp: 11, preds: ['hai', 'mureena', 'piikki'],     predN: 8, desc: 'Korallit, valo ja pinta!' },
];
const ZONE_COL = ['#2a1f4a', '#1f2f5e', '#2a4a8a', '#2f86b0', '#56cfd8'];
const ROCKPAL = [
  { rim: '#4b3f78', base: '#221a38', dark: '#120d20', dot: '#2e2450' },
  { rim: '#3f5a96', base: '#1c2547', dark: '#0e1328', dot: '#26325e' },
  { rim: '#6a5f9e', base: '#2c2850', dark: '#18162e', dot: '#3a3466' },
  { rim: '#c4865c', base: '#4f3a62', dark: '#2a1f3a', dot: '#5f4876' },
  { rim: '#f5a04e', base: '#7c3f68', dark: '#47203c', dot: '#94507c' },
];
const zoneTop = z => WORLD_H - (z + 1) * ZONE_H;
const zoneBot = z => WORLD_H - z * ZONE_H;
const zoneAt = y => Math.max(0, Math.min(NZ - 1, Math.floor((WORLD_H - y) / ZONE_H)));
function depthM(y) {
  if (y <= 0) return 0;
  const z = zoneAt(y), t = (zoneBot(z) - y) / ZONE_H, [a, b] = ZONES[z].m;
  return Math.max(0, Math.round(a + (b - a) * t));
}

// Veden väri ja pimeys syvyyden mukaan
const WATER = [[-SKY, '#bdf2ff'], [-2, '#e6fbff'], [0, '#6adde2'], [640, '#2fa3c2'], [1280, '#1d6496'], [1920, '#16407a'], [2560, '#122c62'], [3200, '#0e1c48']];
const DARK = [[0, 0], [640, 0.03], [1280, 0.25], [1920, 0.45], [2560, 0.56], [3200, 0.64]];

// ================= Ruumiinosat (EVOLVE) =================
const SHOCK = [null, { dmg: 15, r: 45, cd: 9 }, { dmg: 30, r: 58, cd: 8 }, { dmg: 50, r: 72, cd: 7 }];
const INK = [null, { cd: 25, r: 120 }, { cd: 16, r: 170 }];
const CATS = ['Selviytyminen', 'Liike', 'Taistelu', 'Aistit', 'Erikoiskyvyt'];
const PARTS = [
  { id: 'gills', cat: 'Selviytyminen', name: 'Kidukset', max: 4, cost: [25, 70, 170, 380],
    lv: ['Alkeiskidukset', 'Painekidukset', 'Syvyyskidukset', 'Hämäräkidukset', 'Kiduskeuhkot'],
    fx: n => n === 4 ? 'Pääset Aurinkovyöhykkeelle – ja pintaan!' : 'Pääset nousemaan: ' + ZONES[n].name },
  { id: 'fins', cat: 'Liike', name: 'Evät', max: 4, cost: [12, 35, 90, 200],
    lv: ['Tynkäevät', 'Pikkuevät', 'Purje-evät', 'Siipievät', 'Salamaevät'], fx: () => 'Nopeus +16' },
  { id: 'tail', cat: 'Liike', name: 'Pyrstö', max: 3, cost: [15, 50, 130],
    lv: ['Piikkipyrstö', 'Viuhkapyrstö', 'Haarapyrstö', 'Sirppipyrstö'], fx: () => 'Kiihtyvyys ja pidempi vauhtipuuska' },
  { id: 'jaw', cat: 'Taistelu', name: 'Leuat', max: 4, cost: [15, 45, 110, 250],
    lv: ['Imusuu', 'Nirhaimet', 'Hammasleuat', 'Kitaleuat', 'Murskaleuat'], fx: () => 'Purenta +7' },
  { id: 'armor', cat: 'Selviytyminen', name: 'Panssari', max: 4, cost: [20, 55, 130, 280],
    lv: ['Paljas iho', 'Suomut', 'Kilpisuomut', 'Luulevyt', 'Kultapanssari'], fx: () => 'Panssari +9 %, HP +15, uusi väritys' },
  { id: 'body', cat: 'Selviytyminen', name: 'Keho', max: 4, cost: [20, 60, 150, 320],
    lv: ['Pikkuruinen', 'Pieni', 'Keskikokoinen', 'Iso', 'Valtava'], fx: () => 'Koko kasvaa, HP +30, purenta +2' },
  { id: 'lure', cat: 'Aistit', name: 'Valoelin', max: 3, cost: [10, 40, 120],
    lv: ['Ei valoa', 'Hehkupiste', 'Lyhty', 'Majakka'], fx: () => 'Enemmän valoa pimeään, vetää ötököitä puoleensa' },
  { id: 'spikes', cat: 'Taistelu', name: 'Piikit', max: 3, cost: [30, 90, 220],
    lv: ['Sileä selkä', 'Okaat', 'Piikit', 'Siilipanssari'], fx: () => 'Sinua purevat ottavat 5 vahinkoa' },
  // Uudet ruumiinosat
  { id: 'eyes', cat: 'Aistit', name: 'Silmät', max: 3, cost: [18, 60, 150],
    lv: ['Pistesilmät', 'Isot silmät', 'Putkisilmät', 'Yösilmät'], fx: n => n === 2 ? 'Näkö +20 ja pedot näkyvät minikartalla' : 'Näkö pimeässä +20' },
  { id: 'whisk', cat: 'Aistit', name: 'Viikset', max: 3, cost: [25, 75, 180],
    lv: ['Ei viiksiä', 'Tuntoviikset', 'Pitkät viikset', 'Hehkuviikset'], fx: () => '+15 % kelppiä jokaisesta ötököstä' },
  { id: 'venom', cat: 'Taistelu', name: 'Myrkky', max: 3, cost: [40, 110, 240],
    lv: ['Ei myrkkyä', 'Myrkkyhampaat', 'Hermomyrkky', 'Tappomyrkky'], fx: n => `Puremasi myrkyttyy: ${n * 3} vahinkoa/s 4 sekunnin ajan` },
  { id: 'horn', cat: 'Taistelu', name: 'Sarvi', max: 3, cost: [35, 100, 230],
    lv: ['Ei sarvea', 'Nokkasarvi', 'Keihässarvi', 'Miekkasarvi'], fx: n => `Vauhtipuuskalla törmäys tekee +${n * 12} vahinkoa` },
  { id: 'shock', cat: 'Erikoiskyvyt', name: 'Sähköelin', max: 3, cost: [60, 150, 320],
    lv: ['Ei sähköä', 'Kipinäelin', 'Sähköpatteri', 'Salamaelin'], fx: n => `Q: sähköisku ympärille, ${SHOCK[n].dmg} vahinkoa ja tainnutus` },
  { id: 'ink', cat: 'Erikoiskyvyt', name: 'Mustepussi', max: 2, cost: [45, 140],
    lv: ['Ei mustetta', 'Mustepussi', 'Mustepilvi'], fx: n => n === 1 ? 'Kun HP < 35 %, ruiskutat mustetta ja pedot kadottavat sinut' : 'Isompi pilvi ja nopeampi latautuminen' },
];
const PART = Object.fromEntries(PARTS.map(p => [p.id, p]));
const noParts = () => Object.fromEntries(PARTS.map(d => [d.id, 0]));
const totalLv = p => PARTS.reduce((s, d) => s + (p[d.id] || 0), 0);
const TIERS = ['Pohjatoukka', 'Syvyyskala', 'Hehkukala', 'Kitasaalistaja', 'Hämärähirviö', 'Avomeren herra', 'Syvyyksien legenda'];
const tierOf = p => Math.min(TIERS.length, 1 + Math.floor(totalLv(p) / 6.5));

// ================= Aloituslajit =================
const SPECIES = {
  kala: {
    name: 'Kala', desc: 'Nopea uimari, jonka vauhtipuuska latautuu nopeasti.', trait: '+10 nopeus, nopeampi vauhtipuuska',
    win: 'Hengität ilmaa!', mods: { spd: 10, boostRegen: 6 },
    tiers: ['Pohjatoukka', 'Syvyyskala', 'Hehkukala', 'Kitasaalistaja', 'Hämärähirviö', 'Avomeren herra', 'Syvyyksien legenda'],
  },
  pohja: {
    name: 'Merenpohjan eläin', desc: 'Rapumainen kuoriotus: kova kuori ja vahvat sakset, mutta hitaampi.', trait: '+30 HP, +8 % panssari, +4 purenta, −10 nopeus',
    win: 'Kipusit pintaan!', mods: { hp: 30, armor: 0.08, bite: 4, spd: -10 },
    rename: {
      fins: ['Jalat', ['Tynkäjalat', 'Kävelyjalat', 'Pitkät jalat', 'Juoksujalat', 'Hyppyjalat']],
      tail: ['Pyrstöviuhka', ['Tynkäviuhka', 'Pikkuviuhka', 'Uintiviuhka', 'Ponnistusviuhka']],
      jaw: ['Sakset', ['Pikkusakset', 'Nipistimet', 'Sahasakset', 'Murskasakset', 'Jättisakset']],
      armor: ['Kuori', ['Pehmeä kuori', 'Kalkkikuori', 'Piikkikuori', 'Kilpikuori', 'Kultakuori']],
      whisk: ['Tuntosarvet', ['Ei tuntosarvia', 'Lyhyet tuntosarvet', 'Pitkät tuntosarvet', 'Hehkusarvet']],
    },
    tiers: ['Pohjatoukka', 'Mutasiira', 'Kuorirapu', 'Saksiniekka', 'Panssarirapu', 'Syvyyksien hummeri', 'Pohjan legenda'],
  },
  ranta: {
    name: 'Rantaotus', desc: 'Sitkeä sammakkoeläin jaloilla ja kiduksilla. Paranee nopeasti ja kestää painetta.', trait: 'Paranee 2× nopeammin, paine tekee puolet vähemmän vahinkoa',
    win: 'Palasit rannalle!', mods: { hp: 10, regenMul: 2, pressureMul: 0.5 },
    rename: {
      fins: ['Jalat', ['Tynkäjalat', 'Räpyläjalat', 'Uintijalat', 'Loikkajalat', 'Salamajalat']],
      tail: ['Pyrstö', ['Ohut pyrstö', 'Melapyrstö', 'Harjapyrstö', 'Purjepyrstö']],
      armor: ['Nahka', ['Limainen nahka', 'Nystyrät', 'Kilpinystyrät', 'Luulevyt', 'Kultanahka']],
    },
    tiers: ['Pohjatoukka', 'Liejukonna', 'Kidussalamanteri', 'Rantaliskö', 'Hämäräliskö', 'Laguunien herra', 'Rannan legenda'],
  },
};
const SPECIES_IDS = Object.keys(SPECIES);
const tierName = (p, spc) => (SPECIES[spc] || SPECIES.kala).tiers[tierOf(p) - 1];
// Osan nimi ja tasojen nimet lajin mukaan (esim. rapu: Evät -> Jalat)
const partName = (d, spc) => { const r = ((SPECIES[spc] || {}).rename || {})[d.id]; return r ? r[0] : d.name; };
const partLv = (d, spc, l) => { const r = ((SPECIES[spc] || {}).rename || {})[d.id]; return r ? r[1][l] : d.lv[l]; };

function statsFor(p, spc) {
  const m = (SPECIES[spc] || SPECIES.kala).mods;
  return {
    maxHp: 50 + p.body * 30 + p.armor * 15 + p.gills * 5 + (m.hp || 0),
    armor: p.armor * 0.09 + (m.armor || 0),
    bite: 6 + p.jaw * 7 + p.body * 2 + (m.bite || 0),
    spd: 64 + p.fins * 16 + p.tail * 5 + (m.spd || 0),
    accel: 3 + p.tail * 1.2 + p.fins * 0.4,
    boostMul: 1.65 + p.tail * 0.15,
    boostDrain: 40 - p.tail * 6,
    boostRegen: 14 + p.tail * 7 + (m.boostRegen || 0),
    light: 70 + p.lure * 28 + (p.eyes || 0) * 20,
    magnet: p.lure ? 22 + p.lure * 24 : 0,
    thorns: p.spikes * 5,
    regen: (0.8 + p.gills * 0.5 + p.body * 0.3) * (m.regenMul || 1),
    pressureMul: m.pressureMul || 1,
    allow: p.gills,
    kelpMul: 1 + (p.whisk || 0) * 0.15,
    venom: (p.venom || 0) * 3,
    ram: (p.horn || 0) * 12,
    seePreds: (p.eyes || 0) >= 2,
  };
}

// Pelaajan värit panssaritason mukaan
const ARMOR_PAL = [
  { body: '#f2b8d8', belly: '#fde4f0', fin: '#d77fbf' },
  { body: '#c49cf0', belly: '#eadcff', fin: '#9467d6' },
  { body: '#5fc9c0', belly: '#d2f7f0', fin: '#35999c' },
  { body: '#5c8fe0', belly: '#d3e3ff', fin: '#3b5fb8' },
  { body: '#e8b44a', belly: '#fff0c4', fin: '#c4762a' },
];
const SPECIES_PAL = {
  kala: ARMOR_PAL,
  pohja: [
    { body: '#e8845a', belly: '#ffd0b0', fin: '#b85a3a' },
    { body: '#d9603a', belly: '#ffc0a0', fin: '#a03a24' },
    { body: '#c0405a', belly: '#f0a0b0', fin: '#8a2840' },
    { body: '#6a5ad0', belly: '#c8c0ff', fin: '#483aa0' },
    { body: '#e8b44a', belly: '#fff0c4', fin: '#c4762a' },
  ],
  ranta: [
    { body: '#8fc46a', belly: '#e8f5c8', fin: '#5f9a4a' },
    { body: '#6aa84f', belly: '#d8f0c0', fin: '#3f7a34' },
    { body: '#c9a24a', belly: '#f5e6b0', fin: '#9a7430' },
    { body: '#4f9a8a', belly: '#c8ece4', fin: '#2f6a5e' },
    { body: '#e8b44a', belly: '#fff0c4', fin: '#c4762a' },
  ],
};

// ================= Pedot =================
const PRED = {
  kita:     { name: 'Kitaturska',   hp: 40,  bite: 6,  cd: 1.0,  spd: 46, sense: 110, kelp: 8,
              look: { len: 8, ht: 7, body: '#4a2f5c', belly: '#7a5a86', fin: '#6b3f7d', jaw: 4, fins: 1, tail: 1, lure: 3, lureCol: '#9dfff0' } },
  hirmu:    { name: 'Hirmuhammas',  hp: 90,  bite: 12, cd: 0.9,  spd: 60, sense: 130, kelp: 18,
              look: { len: 13, ht: 4.5, body: '#22406e', belly: '#5679a8', fin: '#2f4f80', jaw: 4, fins: 2, tail: 2, lure: 1, lureCol: '#ff6fd8' } },
  ankerias: { name: 'Hämyankerias', hp: 170, bite: 18, cd: 0.85, spd: 70, sense: 140, kelp: 34,
              look: { len: 19, ht: 3.6, body: '#6a5236', belly: '#b09468', fin: '#8a6a40', jaw: 3, fins: 1, tail: 1, spikes: 1 } },
  barra:    { name: 'Barrakuda',    hp: 260, bite: 26, cd: 0.8,  spd: 92, sense: 160, kelp: 60,
              look: { len: 17, ht: 4.4, body: '#7f98ad', belly: '#e3edf3', fin: '#5d7387', jaw: 3, fins: 3, tail: 3, armor: 1, stripes: true } },
  hai:      { name: 'Riuttahai',    hp: 420, bite: 38, cd: 0.8,  spd: 90, sense: 170, kelp: 100,
              look: { len: 22, ht: 7, body: '#6f8497', belly: '#eef3f6', fin: '#55697b', jaw: 4, fins: 4, tail: 3 } },
  // Uudet pedot
  ahmatti:  { name: 'Ahmattiankerias', hp: 55, bite: 7, cd: 0.95, spd: 52, sense: 120, kelp: 11,
              look: { len: 15, ht: 3.4, body: '#3a2c55', belly: '#5a4a7a', fin: '#2b2140', jaw: 4, fins: 0, tail: 0, lure: 1, lureCol: '#ff6fd8', eyeW: '#ff9ad8' } },
  kalmari:  { name: 'Syvyyskalmari', hp: 100, bite: 11, cd: 0.8, spd: 72, sense: 140, kelp: 20,
              look: { len: 10, ht: 4, body: '#b0304e', belly: '#e8708a', fin: '#7a1e36', fins: 2, squid: true } },
  jattikalmari: { name: 'Jättikalmari', hp: 210, bite: 19, cd: 0.8, spd: 74, sense: 150, kelp: 40,
              look: { len: 15, ht: 5.5, body: '#7a3fa0', belly: '#c89ae0', fin: '#4e2470', fins: 3, squid: true, spots: true, spotCol: '#d8b0f0' } },
  miekka:   { name: 'Miekkakala', hp: 240, bite: 30, cd: 0.85, spd: 108, sense: 170, kelp: 65,
              look: { len: 17, ht: 5, body: '#3d5f8a', belly: '#cfe0ef', fin: '#2c4566', jaw: 1, fins: 4, tail: 3, sword: 12 } },
  mureena:  { name: 'Mureena', hp: 330, bite: 36, cd: 0.85, spd: 78, sense: 150, kelp: 85,
              look: { len: 22, ht: 4, body: '#4f7a2e', belly: '#a8c868', fin: '#3a5e20', jaw: 4, fins: 1, tail: 0, spots: true, spotCol: '#e8e070' } },
  piikki:   { name: 'Piikkikala', hp: 200, bite: 14, cd: 0.9, spd: 40, sense: 0, kelp: 45, passive: true, thorns: 12,
              look: { len: 7, ht: 6.5, body: '#e8c25a', belly: '#fff0c0', fin: '#c49030', jaw: 1, fins: 1, tail: 1, spikesAll: 4, spots: true, spotCol: '#9a6a20' } },
};

const RIVAL_NAMES = ['Kuplakuningas', 'Limanuljaska', 'Syvä_Seppo', 'KrilliKalle', 'Mutapohja', 'Hammas_Hanna', 'Turska_X', 'Möllykkä', 'Kalmarimarja', 'Pohjanakka'];

// ================= Apufunktiot =================
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function toHex(a) { return '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function mixHex(a, b, t) { const A = hex(a), B = hex(b); return toHex([0, 1, 2].map(i => lerp(A[i], B[i], t))); }
function shade(c, t) { return t < 0 ? mixHex(c, '#000000', -t) : mixHex(c, '#ffffff', t); }
function hsl2hex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
function stops(arr, y) {
  if (y <= arr[0][0]) return arr[0][1];
  for (let i = 1; i < arr.length; i++) {
    if (y <= arr[i][0]) {
      const t = (y - arr[i - 1][0]) / (arr[i][0] - arr[i - 1][0]), a = arr[i - 1][1], b = arr[i][1];
      return typeof a === 'number' ? lerp(a, b, t) : mixHex(a, b, t);
    }
  }
  return arr[arr.length - 1][1];
}
const waterAt = y => stops(WATER, y);
const darkAt = y => stops(DARK, y);
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(i, j) {
  let h = Math.imul((i * 374761393 + j * 668265263) | 0, 1274126177);
  h ^= h >>> 13; h = Math.imul(h, 1103515245);
  return (h ^ h >>> 16) >>> 0;
}
const fmtN = n => n >= 10000 ? (n / 1000).toFixed(0) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(Math.floor(n));
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
