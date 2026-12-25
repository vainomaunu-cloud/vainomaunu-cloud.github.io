'use strict';
// ============================================================
//  Palikat, esineet ja reseptit
// ============================================================

const B = {};          // nimi -> id
const BLOCKS = [];     // id -> määrittely
const ITEMS = [];      // id (>=100) -> määrittely

// Taulukot nopeaan hakuun (täytetään initBlocks:ssa)
const SOLID = new Uint8Array(256);   // törmäys
const OPAQ = new Uint8Array(256);    // peittää naapurin pinnan / varjostaa
const CROSS = new Uint8Array(256);   // ristikasvi
const EMIS = new Uint8Array(256);    // hehkuu
const SELFCULL = new Uint8Array(256);
const REPLACEABLE = new Uint8Array(256);
const FACES = [];                     // id -> [px,nx,py,ny,pz,nz] tekstuurikerrokset

function defBlock(id, key, name, o) {
  const d = Object.assign({ id, key, name, solid: true, opaque: true, cross: false, emissive: false, hard: 1, tool: null, tex: key, stack: 64, creative: true }, o);
  BLOCKS[id] = d; B[key] = id; return d;
}
function defItem(id, key, name, o) {
  const d = Object.assign({ id, key, name, tex: key, stack: 64, dmg: 1, pick: 1, isItem: true, creative: true }, o);
  ITEMS[id] = d; B[key] = id; return d;
}
function itemDef(id) { return id >= 100 ? ITEMS[id] : BLOCKS[id]; }

// ---------- Palikat ----------
defBlock(1, 'grass', 'Ruoho', { tex: { top: 'grass_top', bottom: 'dirt', side: 'grass_side' }, hard: 0.7 });
defBlock(2, 'dirt', 'Multa', { hard: 0.6 });
defBlock(3, 'stone', 'Kivi', { hard: 4.0, tool: 'pick' });
defBlock(4, 'cobble', 'Mukulakivi', { hard: 4.5, tool: 'pick' });
defBlock(5, 'bedrock', 'Peruskallio', { hard: Infinity, creative: false });
defBlock(6, 'oak_log', 'Tammitukki', { tex: { top: 'oak_top', bottom: 'oak_top', side: 'oak_side' }, hard: 2.2 });
defBlock(7, 'oak_leaves', 'Tammen lehvät', { hard: 0.3 });
defBlock(8, 'birch_log', 'Koivutukki', { tex: { top: 'birch_top', bottom: 'birch_top', side: 'birch_side' }, hard: 2.0 });
defBlock(9, 'birch_leaves', 'Koivun lehvät', { hard: 0.3 });
defBlock(10, 'dark_log', 'Jättipuun tukki', { tex: { top: 'dark_top', bottom: 'dark_top', side: 'dark_side' }, hard: 2.6 });
defBlock(11, 'dark_leaves', 'Jättipuun lehvät', { hard: 0.3 });
defBlock(12, 'moss', 'Sammalmaa', { tex: { top: 'moss_top', bottom: 'dirt', side: 'moss_side' }, hard: 0.7 });
defBlock(13, 'mycel', 'Sienimaa', { tex: { top: 'mycel_top', bottom: 'dirt', side: 'mycel_side' }, hard: 0.7 });
defBlock(14, 'stem', 'Sienen jalka', { tex: { top: 'stem_top', bottom: 'stem_top', side: 'stem' }, hard: 1.3 });
defBlock(15, 'cap_purple', 'Violetti lakki', { hard: 0.6 });
defBlock(16, 'cap_pink', 'Pinkki lakki', { hard: 0.6 });
defBlock(17, 'cap_blue', 'Sininen hehkulakki', { hard: 0.6, emissive: true });
defBlock(18, 'cap_red', 'Punainen lakki', { hard: 0.6 });
defBlock(19, 'planks', 'Tammilankut', { hard: 1.6 });
defBlock(20, 'dark_planks', 'Jättipuulankut', { hard: 1.6 });
defBlock(21, 'birch_planks', 'Koivulankut', { hard: 1.6 });
defBlock(22, 'glass', 'Lasi', { opaque: false, hard: 0.4, selfcull: true });
defBlock(23, 'hay', 'Heinäpaali', { tex: { top: 'hay_top', bottom: 'hay_top', side: 'hay_side' }, hard: 0.6 });
defBlock(24, 'farmland', 'Pelto', { tex: { top: 'farmland', bottom: 'dirt', side: 'dirt' }, hard: 0.6 });
defBlock(25, 'wheat_young', 'Oras', { cross: true, solid: false, opaque: false, hard: 0.05, creative: false });
defBlock(26, 'wheat', 'Vehnä', { cross: true, solid: false, opaque: false, hard: 0.05 });
defBlock(27, 'tallgrass', 'Heinikko', { cross: true, solid: false, opaque: false, hard: 0.05, replace: true });
defBlock(28, 'fern', 'Saniainen', { cross: true, solid: false, opaque: false, hard: 0.05, replace: true });
defBlock(29, 'flower_red', 'Unikko', { cross: true, solid: false, opaque: false, hard: 0.05 });
defBlock(30, 'flower_yellow', 'Voikukka', { cross: true, solid: false, opaque: false, hard: 0.05 });
defBlock(31, 'flower_blue', 'Kissankello', { cross: true, solid: false, opaque: false, hard: 0.05 });
defBlock(32, 'shroom_pink', 'Pinkki hehkusieni', { cross: true, solid: false, opaque: false, hard: 0.05, emissive: true });
defBlock(33, 'shroom_blue', 'Sininen hehkusieni', { cross: true, solid: false, opaque: false, hard: 0.05, emissive: true });
defBlock(34, 'shroom_brown', 'Herkkutatti', { cross: true, solid: false, opaque: false, hard: 0.05 });
defBlock(35, 'path', 'Polku', { tex: { top: 'path_top', bottom: 'dirt', side: 'dirt' }, hard: 0.6 });
defBlock(36, 'lamp', 'Sienilyhty', { hard: 0.5, emissive: true });
defBlock(37, 'coal_ore', 'Hiilimalmi', { hard: 5.0, tool: 'pick' });
defBlock(38, 'iron_ore', 'Rautamalmi', { hard: 5.5, tool: 'pick' });
defBlock(39, 'bricks', 'Kivitiilet', { hard: 4.5, tool: 'pick' });
defBlock(40, 'cap_spotted', 'Pilkkulakki', { hard: 0.6 });
defBlock(41, 'glowcap', 'Hehkupalikka', { hard: 0.5, emissive: true });

// ---------- Esineet ----------
defItem(100, 'stick', 'Keppi');
defItem(101, 'hay_item', 'Heinä');
defItem(102, 'seeds', 'Siemenet');
defItem(103, 'coal', 'Hiili');
defItem(104, 'iron', 'Rautakimpale');
defItem(105, 'shell', 'Ötökänkuori');
defItem(106, 'sword_wood', 'Puumiekka', { stack: 1, dmg: 4 });
defItem(107, 'sword_stone', 'Kivimiekka', { stack: 1, dmg: 5 });
defItem(108, 'sword_iron', 'Rautamiekka', { stack: 1, dmg: 7 });
defItem(109, 'sword_shell', 'Kuorimiekka', { stack: 1, dmg: 8 });
defItem(110, 'pick_wood', 'Puuhakku', { stack: 1, pick: 2.5, dmg: 2 });
defItem(111, 'pick_stone', 'Kivihakku', { stack: 1, pick: 4, dmg: 3 });
defItem(112, 'pick_iron', 'Rautahakku', { stack: 1, pick: 6, dmg: 4 });
defItem(113, 'hoe', 'Kuokka', { stack: 1, dmg: 1 });
defItem(114, 'soup', 'Sienikeitto', { stack: 8, food: 8 });

// ---------- Reseptit ----------
const G_PLANKS = [B.planks, B.dark_planks, B.birch_planks];
const G_GLOW = [B.shroom_pink, B.shroom_blue];
const RECIPES = [
  { out: B.planks, n: 4, ing: [[[B.oak_log], 1]] },
  { out: B.birch_planks, n: 4, ing: [[[B.birch_log], 1]] },
  { out: B.dark_planks, n: 4, ing: [[[B.dark_log], 1]] },
  { out: B.stick, n: 4, ing: [[G_PLANKS, 2]] },
  { out: B.sword_wood, n: 1, ing: [[G_PLANKS, 2], [[B.stick], 1]] },
  { out: B.pick_wood, n: 1, ing: [[G_PLANKS, 3], [[B.stick], 2]] },
  { out: B.hoe, n: 1, ing: [[G_PLANKS, 2], [[B.stick], 2]] },
  { out: B.sword_stone, n: 1, ing: [[[B.cobble], 2], [[B.stick], 1]] },
  { out: B.pick_stone, n: 1, ing: [[[B.cobble], 3], [[B.stick], 2]] },
  { out: B.sword_iron, n: 1, ing: [[[B.iron], 2], [[B.stick], 1]] },
  { out: B.pick_iron, n: 1, ing: [[[B.iron], 3], [[B.stick], 2]] },
  { out: B.sword_shell, n: 1, ing: [[[B.shell], 3], [[B.stick], 1]] },
  { out: B.lamp, n: 2, ing: [[G_GLOW, 1], [[B.stick], 1]] },
  { out: B.lamp, n: 4, ing: [[[B.coal], 1], [[B.stick], 1]] },
  { out: B.glass, n: 2, ing: [[[B.cobble], 1], [[B.coal], 1]] },
  { out: B.bricks, n: 4, ing: [[[B.cobble, B.stone], 4]] },
  { out: B.hay, n: 1, ing: [[[B.hay_item], 9]] },
  { out: B.hay_item, n: 9, ing: [[[B.hay], 1]] },
  { out: B.seeds, n: 2, ing: [[[B.hay_item], 1]] },
  { out: B.soup, n: 1, ing: [[[B.shroom_brown], 2]] },
  { out: B.glowcap, n: 1, ing: [[[B.cap_blue], 2]] },
];

// ---------- Pudotukset (selviytyminen) ----------
function blockDrops(id, rnd) {
  switch (id) {
    case B.grass: case B.moss: case B.mycel: case B.farmland: case B.path: return [[B.dirt, 1]];
    case B.stone: return [[B.cobble, 1]];
    case B.coal_ore: return [[B.coal, 1 + (rnd() < 0.3 ? 1 : 0)]];
    case B.iron_ore: return [[B.iron, 1]];
    case B.oak_leaves: case B.birch_leaves: case B.dark_leaves: return rnd() < 0.12 ? [[B.stick, 1]] : [];
    case B.tallgrass: return rnd() < 0.15 ? [[B.seeds, 1]] : [];
    case B.fern: return [];
    case B.wheat_young: return [[B.seeds, 1]];
    case B.wheat: return [[B.hay_item, 1 + (rnd() < 0.5 ? 1 : 0)], [B.seeds, 1 + (rnd() < 0.4 ? 1 : 0)]];
    case B.bedrock: return [];
    default: return [[id, 1]];
  }
}

function initBlocks() {
  for (const d of BLOCKS) {
    if (!d) continue;
    SOLID[d.id] = d.solid ? 1 : 0;
    OPAQ[d.id] = d.opaque ? 1 : 0;
    CROSS[d.id] = d.cross ? 1 : 0;
    EMIS[d.id] = d.emissive ? 1 : 0;
    SELFCULL[d.id] = d.selfcull ? 1 : 0;
    REPLACEABLE[d.id] = d.replace ? 1 : 0;
    const t = d.tex;
    let top, bottom, side;
    if (typeof t === 'string') top = bottom = side = t; else { top = t.top; bottom = t.bottom; side = t.side; }
    const L = n => { if (!(n in TEXIDX)) throw new Error('Tekstuuri puuttuu: ' + n); return TEXIDX[n]; };
    FACES[d.id] = [L(side), L(side), L(top), L(bottom), L(side), L(side)];
    d.icon = L(top);
  }
  REPLACEABLE[0] = 1;
  for (const d of ITEMS) if (d) d.layer = TEXIDX[d.tex];
}

// Kasvi tarvitsee alleen sopivan maan
function plantSupportOk(plant, below) {
  if (plant === B.wheat || plant === B.wheat_young) return below === B.farmland;
  return below === B.grass || below === B.dirt || below === B.moss || below === B.mycel || below === B.farmland;
}
