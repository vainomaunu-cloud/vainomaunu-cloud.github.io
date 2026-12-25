// ---------- Overworld: maps, walking, bushes, healing center ----------
// T tree  . grass  , grass2  = path  * flowers / small mushrooms  B bush  S sign
// H healing center (HOITOLA, 3x3 tiles)  D center door  P start  M big glowing mushroom
// X exit to another map (see `warps`)
const CENTER_NAME = 'HEALING CENTER';
const PROF_NAME = 'PROFESSOR KUUSI';   // LEGENDS OLYMPOS: gives you your first creature in the LABORATORIO
const STARTERS = ['deter', 'hephig', 'poscher'];   // the three LEGENDS OLYMPOS starters (grass, fire, water)
// the wild OLYMPOS creatures you have caught (for the second MISSION: report your findings to the professor)
const wildFinds = () => game.caught.filter(id => SPECIES[id] && SPECIES[id].world === 'olympos' && SPECIES[id].catchRate > 0);
// the SPARTAN TRAINER on the road to SPARTA and his creatures (the fourth MISSION)
const SPARTAN_NAME = 'SPARTAN TRAINER';
const SPARTAN_TEAM = [{ species: 'wormoll', level: 8 }, { species: 'aposllug', level: 9 }, { species: 'cadoom', level: 10 }];
// the highest level among your creatures (for the third MISSION: train a creature to level 10)
const bestLevel = () => Math.max(0, ...[...game.party, ...game.pc].map(m => m.level));
const MISSION_LEVEL = 10;
const BALL_NAME = 'CATCH BALL';
const BALL_PRICE = 50;

const MAPS = {
  // PEBBLE TOWN: the only area. Grey rocky ground with grass tufts, boulders all around,
  // your red-roofed house in the bottom-left and the white LAB in the top-right, joined by a winding path.
  // T boulder  . , gravel  * grass tuft  = path  K/O house and its door  L laboratory (4x3, sprites/lab.png)  S sign  P start
  pebble: {
    name: 'PEBBLE TOWN',
    tiles: 'tilesPebble', rustle: 'bushRustle', shade: '#5a5a60', music: 'overworld', miniBg: '#8c8c92',
    rows: [
      'TTTTTTTTTTTTTXTTTTTTTTTTTTTT',   // north: ROUTE 1
      'TTTTTTTTTTTTT=TTTTTTTTTTTTTT',
      'TTTT....................TTTT',
      'TTT.....T..........LLLL..TTT',
      'TT.*.*.,....*......LLLL...TT',
      'TT..*......*.......LJLL...TT',
      'TT........*....,....=.....TT',
      'TT.................==...*.TT',
      'TT.T..,......T....==......TT',
      'TT...............==.......TT',
      'TT......*.......==......,.TT',
      'TT.............==.....*...TT',
      'TT.KKK....,...==..........TT',
      'TT.KKK.*.....==.....,.....TT',
      'TT.KOK......==........T...TT',
      'TT..P......==...*.,.......TT',
      'TT*.=.S...==...........*..TT',
      'TT.*=======......T....*...TT',
      'TTT...........*......*...TTT',
      'TTTT.....*..,..*........TTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    encounters: [],
    warps: {
      '20,5': { to: 'lab', x: 7, y: 8, dir: 'up' },   // the LAB door
      '13,0': { to: 'route1', x: 12, y: 24, dir: 'up' },
    },
    houseTexts: {
      '4,14': "Your house. Mom calls from inside: \"Professor Kuusi's LAB is the white building up the path!\"",
    },
    sign: 'PEBBLE TOWN\nA rocky little town. Your house is here, and the white LAB of Professor Kuusi is up the path in the north-east. North: ROUTE 1.',
  },
  // inside the LAB: the professor stands behind his table. The starters are not ready yet.
  // M lab machine  S whiteboard  V potted plant  G table
  lab: {
    name: 'LAB',
    tiles: 'tilesLab', rustle: 'bushRustle', shade: '#2e3446', music: 'overworld', walls: true, miniBg: '#2e3446',
    rows: [
      'TTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTT',
      'TTMM.S.....V.MTT',
      'TT............TT',
      'TTV...GGG.....TT',
      'TT............TT',
      'TT.....==.....TT',
      'TTV....==....VTT',
      'TT.....==.....TT',
      'TTTTTTT==TTTTTTT',
      'TTTTTTTXTTTTTTTT',
    ],
    encounters: [],
    npcs: ['professor', 'keys'],
    warps: { '7,10': { to: 'pebble', x: 20, y: 6, dir: 'down' } },
    sign: 'LAB\nWritten on the whiteboard: STARTER CREATURES - coming soon!',
  },
  // ROUTE 1: grass with bush patches between PEBBLE TOWN (south) and MEGA MINES (north). MOUSTIES live in the bushes.
  route1: {
    name: 'ROUTE 1',
    tiles: 'tilesTown', rustle: 'bushRustle', shade: '#2a6a30', music: 'overworld',
    rows: [
      'TTTTTTTTTTTXTTTTTTTTTTTT',
      'TTTTTTTTTTT=TTTTTTTTTTTT',
      'TTT.......,=......,..TTT',
      'TT.BBBBB.*.=..........TT',
      'TT.BBBBB...=..BBBBBB..TT',
      'TT.BBBBB...=*.BBBBBB..TT',
      'TT..BBBB...=..BBBBBB..TT',
      'TT.........=...BBBB...TT',
      'TT..,.======..........TT',
      'TT....=..T..........*.TT',
      'TT.*..=......BBBBBB...TT',
      'TT....=.,....BBBBBB...TT',
      'TT....=......BBBBBB...TT',
      'TT.T..=======.BBBB....TT',
      'TT..........=......,..TT',
      'TT.BBBBBB...=.........TT',
      'TT.BBBBBB...=...T.....TT',
      'TT.BBBBBB.*.=......*..TT',
      'TT..BBBB....=.........TT',
      'TT..........=.BBBBBB..TT',
      'TT........,.=.BBBBBB..TT',
      'TT..*.......=.BBBBBB..TT',
      'TT.......*..=.........TT',
      'TTT.........=S..*....TTT',
      'TTTTTTTTTTTT=TTTTTTTTTTT',
      'TTTTTTTTTTTTXTTTTTTTTTTT',
    ],
    // chance per step in a bush
    encounters: [
      { species: 'moustie', chance: 0.15 },
      { species: 'plataduck', chance: 0.06 },
      { species: 'rasuitter', chance: 0.03 },
    ],
    warps: {
      '12,25': { to: 'pebble', x: 13, y: 1, dir: 'down' },
      '11,0': { to: 'mines', x: 10, y: 18, dir: 'up' },
    },
    sign: 'ROUTE 1\nMOUSTIES and PLATADUCKS hide in the bushes, and sometimes even a RASUITTER. South: PEBBLE TOWN. North: MEGA MINES.',
  },
  // MEGA MINES: a dark cave with rails and glowing crystals. Wild creatures come out of the dark when you walk on the cave floor.
  // T rock wall  . , cave floor  = rails  * small crystals  M big glowing crystal  S sign
  mines: {
    name: 'MEGA MINES',
    tiles: 'tilesMine', rustle: 'bushRustle', shade: '#1e1a18', music: 'hyujal', walls: true, rails: true, miniBg: '#1e1a18',
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT',
      'TT.M..Z.*.......Z.M.TT',
      'TT..Z.....,....Z....TT',
      'TT...==========..*..TT',
      'TT...=.........,....TT',
      'TT,..=..Z...*......,TT',
      'TTTTT=.TTTTTTTT..TTTTT',
      'TTTTT=.TTTTTTTT..TTTTT',
      'TT...=.,..TTT......MTT',
      'TTZ*.=....TTT...*.Z.TT',
      'TT..,=....TTT.,.....TT',
      'TT...=......Z.....*.TT',
      'TT...======.........TT',
      'TT........=TT....,..TT',
      'TTM..Z..*.=TT.*...Z.TT',
      'TT........=ST.......TT',
      'TTTTTTTTTT=.TTTTTTTTTT',
      'TTTTTTTTTT=.TTTTTTTTTT',
      'TTTTTTTTTTXTTTTTTTTTTT',
    ],
    // chance per step on the cave floor (not on the rails)
    encounterTiles: '.,', encounterFrom: 'cave',
    encounters: [
      { species: 'rasuitter', chance: 0.05 },
      { species: 'moustie', chance: 0.03 },
    ],
    warps: { '10,19': { to: 'route1', x: 11, y: 1, dir: 'down' } },
    sign: 'MEGA MINES\nKeep to the rails! On the cave floor, RASUITTERS and MOUSTIES come out of the dark. Smash the cracked rocks: some hide MEGA STONES! South: ROUTE 1.',
  },
};
for (const [id, m] of Object.entries(MAPS)) {
  m.id = id;
  m.w = m.rows[0].length; m.h = m.rows.length;
  m.rows.forEach((row, i) => { if (row.length !== m.w) throw new Error(`Map ${id} row ${i} has the wrong length`); });
  m.treeRows = buildTreeRows(m);
  for (let y = m.h - 1; y >= 0; y--) for (let x = m.w - 1; x >= 0; x--) {
    const ch = m.rows[y][x];
    if (ch === 'P') m.spawn = { x, y };
    if (ch === 'D') m.door = { x, y };
    if (ch === 'H') m.center = { x, y };   // ends at the top-left H
    if (ch === 'Q') m.kiosk = { x, y };    // ends at the top-left Q
    if (ch === 'W') m.wormhole = { x, y }; // ends at the top-left W
    if (ch === 'C') m.church = { x, y };   // ends at the top-left C
    if (ch === 'L') m.lab = { x, y };      // ends at the top-left L
  }
  // houses: the top-left K of each 3x3 house block; roof colour (red, blue, green, orange, purple) in reading order
  m.houses = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const isHouse = (cx, cy) => cy >= 0 && cx >= 0 && 'KO'.includes(m.rows[cy][cx]);
    if (m.rows[y][x] === 'K' && !isHouse(x - 1, y) && !isHouse(x, y - 1)) m.houses.push({ x, y, style: m.houses.length % 5 });
  }
  // SPARTA ruins: the top-left U of each 3x3 block (style 0-2 in reading order)
  m.ruins = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.rows[y][x] === 'U' && m.rows[y][x - 1] !== 'U' && (y === 0 || m.rows[y - 1][x] !== 'U')) m.ruins.push({ x, y, style: m.ruins.length % 3 });
  }
  // barns: the top-left N of each 4x3 barn block
  m.barns = [];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (m.rows[y][x] === 'N' && m.rows[y][x - 1] !== 'N' && (y === 0 || m.rows[y - 1][x] !== 'N')) m.barns.push({ x, y });
  }
  // statues: each "AA" pair is one statue (species from m.statues in reading order), "EE" an empty pedestal
  m.statueList = [];
  let n = 0;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ch = m.rows[y][x];
    if (ch === 'A' && m.rows[y][x - 1] !== 'A') {
      const list = m.statues || ['psistiel'];
      m.statueList.push({ x, y, species: list[n++ % list.length] });
    }
    if (ch === 'E' && m.rows[y][x - 1] !== 'E') {
      const regis = m.regis || [];
      m.statueList.push({ x, y, species: null, regi: regis[m.statueList.filter(s => s.regi).length] || null });
    }
  }
}


// ---------- big walk-under trees (maps with bigTrees: n) ----------
// Random places on open ground (grass and flowers only, so never over paths, bushes, buildings or signs),
// picked again for each saved game but always the same within one game.
const BIG_TREE_GAP = 4;   // tiles between two trees (both ways)
function bigTreesFor(m) {
  const seedText = `${saveGame.slotId || 'new'}:${m.id}`;
  if (m.bigTreeSeed === seedText) return m.bigTreeList;
  let s = 7;
  for (const ch of seedText) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const open = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && '.,*'.includes(m.rows[y][x]);
  const spots = [];
  for (let y = 4; y < m.h - 2; y++) for (let x = 3; x < m.w - 3; x++) {
    let ok = true;
    for (let dy = -2; dy <= 0 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(x + dx, y + dy)) { ok = false; break; }
    if (ok && !(m.spawn && Math.abs(x - m.spawn.x) <= 1 && Math.abs(y - m.spawn.y) <= 2)) spots.push({ x, y });
  }
  const list = [];
  for (let tries = 0; tries < 400 && list.length < m.bigTrees && spots.length; tries++) {
    const p = spots[Math.floor(rand() * spots.length)];
    if (list.every(t => Math.abs(t.x - p.x) >= BIG_TREE_GAP || Math.abs(t.y - p.y) >= BIG_TREE_GAP)) list.push(p);
  }
  list.sort((a, b) => a.y - b.y);
  m.bigTreeSeed = seedText; m.bigTreeList = list;
  return list;
}
const TILE_INDEX = { '.': 0, ',': 1, '=': 2, 'P': 2, 'X': 2, '*': 3, 'B': 6, 'M': 7, 'S': 9, 'H': 0, 'D': 0, '~': 13, '#': 15, '|': 16, 'Q': 2, 'R': 2, ':': 17, 'A': 0, 'E': 0, 'K': 0, 'O': 0, 'Y': 15, 'N': 0, 'W': 0, 'G': 13, 'C': 0, 'L': 0, 'J': 0, 'V': 3, 'U': 0, 'Z': 6 };   // Z: a cracked rock you can smash (MEGA MINES)   // L laboratory (4x3, sprites/lab.png), J its door, V potted plant
const WALL_FACE = 11, WALL_TOP = 12;   // maps with walls: true (REGI TEMPPELI) draw T as bricks
// walls: 'space' (MADONREIKÄ) draws T as open space, with the rock edge (WALL_FACE) right below the floor
const ROCK_STONE_CHANCE = 0.12;         // MEGA MINES: chance that a smashed rock has a mega stone in it
const SHARD_TOTAL = 5;                 // REGI SHARDs to find (one per map with `shard`)
const WANDER_GROUND = '.,*';         // wild creatures walk on open ground only (not in bushes, not on paths)
const WANDER_RESPAWN = 600;          // frames (about 10 s) between new creatures coming in, while a map has fewer than its count
const WANDER_SIZE = 20;              // px: creatures on the map are drawn smaller than in battle (their sprites are 32x32)
const KEEPER_NAME = 'WORMHOLE KEEPER';
// wooden fence Y (tiles_farm.png / tiles_town.png): a post plus rails towards each neighbouring fence tile
const FENCE_POST = 15, FENCE_LEFT = 16, FENCE_RIGHT = 17, FENCE_UP = 18, FENCE_DOWN = 19;
const WATER = '~';
const GREAT_NAME = 'GREAT BALL';
const GREAT_PRICE = 75;
const ULTRA_NAME = 'ULTRA BALL';
const ULTRA_PRICE = 200;
const MASTER_NAME = 'MASTER BALL';
const MASTER_PRICE = 1000;
// every kind of ball: where it is counted in `game`, its price, how much better it catches, its sprite
const BALL_TYPES = [
  { key: 'balls', name: BALL_NAME, short: 'CATCH', price: BALL_PRICE, mult: 1, img: 'ball' },
  { key: 'greatBalls', name: GREAT_NAME, short: 'GREAT', price: GREAT_PRICE, mult: 2, img: 'greatBall' },
  { key: 'ultraBalls', name: ULTRA_NAME, short: 'ULTRA', price: ULTRA_PRICE, mult: 3, img: 'ultraBall' },
  { key: 'masterBalls', name: MASTER_NAME, short: 'MASTER', price: MASTER_PRICE, mult: 1, sure: true, img: 'masterBall' },   // sure: always catches
];
const ballType = key => BALL_TYPES.find(b => b.key === key);
// TYHJÄ TM: sold in the HOITOLA shop; the TM-KERÄILIJÄ in VEYLORAN KYLÄ wants five of them (side quest for the FALSE SWIPE TM)
const EMPTY_TM = { key: 'emptyTMs', name: 'BLANK TM', price: 25, note: ' The TM COLLECTOR in VEYLORA VILLAGE collects them!' };
const TM_QUEST_COUNT = 5;
const shopItem = key => (key === EMPTY_TM.key ? EMPTY_TM : ballType(key));
const totalBalls = () => BALL_TYPES.reduce((n, b) => n + game[b.key], 0);
const BUSH_FRONT = 10, TREE_A = 11, TREE_B = 12;
const AUTUMN_TREE = 13, AUTUMN_BUSH = 16, AUTUMN_FRONT = 19;   // tiles_olympos.png: yellow, red, orange versions of each
const autumnColor = (x, y) => (x * 7 + y * 13 + ((x * y) >> 1)) % 3;   // which of the three colours a tree / bush gets
const SOLID = new Set(['T', 'S', 'H', 'D', 'M', '~', 'Q', 'R', 'A', 'E', 'K', 'O', 'Y', 'N', 'W', 'G', 'C', 'L', 'V', 'U', 'Z']);
const DIR_ROW = { down: 0, up: 1, left: 2, right: 3 };
const WALK_SPEED = 1.5;        // pixels per frame (16 px tile = about 11 frames)
const TREE_LIFT = 6;           // trees are drawn this many px up so the rows overlap

// ---------- minimap ----------
const MINI_R = 25;       // radius in screen pixels
const MINI_SCALE = 2;    // screen pixels per map tile (smaller = shows more of the map)
// colour of each map character on the minimap; per-map overrides in MINI_COLORS_MAP
const MINI_COLORS = {
  '.': '#7cc453', ',': '#7cc453', '*': '#8ccf62', 'P': '#e2c489', '=': '#e2c489', ':': '#e2c489', 'X': '#e2c489',
  'T': '#2a6a30', 'B': '#3f9a44', 'S': '#8a5a2c', 'H': '#2f8f9d', 'D': '#2f8f9d', 'M': '#3fb8ff',
  '~': '#3e9be0', '#': '#c68a4a', '|': '#c68a4a', 'Q': '#2fb5b5', 'R': '#2fb5b5',
};
const MINI_COLORS_MAP = {
  mines: { 'Z': '#927e6c', '.': '#4e443b', ',': '#4e443b', '*': '#9a64dc', '=': '#a08060', 'X': '#a08060', 'T': '#1e1a18', 'M': '#c896ff', 'S': '#8a5a2c' },
  pebble: { '.': '#b4b4b8', ',': '#b4b4b8', '*': '#9cc488', '=': '#6e6660', 'P': '#6e6660', 'T': '#5c5a58', 'K': '#d8483a', 'O': '#8a5a2c', 'L': '#4a6a9a', 'S': '#8a5a2c' },
  hyujal: { '.': '#6b4f9e', ',': '#6b4f9e', '*': '#8e6cc4', '=': '#5a5f8c', 'X': '#5a5f8c', 'T': '#4a2580', 'B': '#9a62e0' },
  sea: { '=': '#f2db9a', '*': '#f2db9a', '.': '#8ed45a', ',': '#8ed45a', 'T': '#3fa34a' },
  snow: { '.': '#eef4fb', ',': '#eef4fb', '*': '#ffffff', '=': '#b4c4d8', 'X': '#b4c4d8', 'T': '#2f5a3a', 'B': '#5f8a6a' },
  town: { 'K': '#d8483a', 'O': '#8a5a2c', 'Y': '#c68a4a', '~': '#3e9be0', 'B': '#3f9a44' },
  farm: { 'N': '#c8382e', 'B': '#d8c040', 'M': '#e8c860', 'Y': '#c68a4a', 'K': '#d8483a', 'O': '#8a5a2c' },
  temple: { '.': '#c89ad8', ',': '#c89ad8', '*': '#ff9cf2', '=': '#6a2a8e', 'X': '#6a2a8e', 'T': '#2e1248', 'A': '#8752b4', 'E': '#b48ad4', 'M': '#ff7ad8', 'S': '#5a3a78', 'W': '#c050f0' },
  space: { '.': '#4a4460', ',': '#4a4460', '*': '#38d8f0', '=': '#2a2440', 'T': '#0a0818', 'M': '#c050f0', 'S': '#7a7498', 'W': '#c050f0' },
  duo: { '.': '#7cd860', ',': '#7cd860', '*': '#7ad8ff', '=': '#e2c489', 'X': '#e2c489', 'T': '#0a0a26', 'B': '#3f9a44', 'M': '#c8a040', 'S': '#8a5a2c' },
  meadow: { '.': '#e89a3a', ',': '#e89a3a', '*': '#f7bd5e', 'T': '#8e1e1e', 'B': '#e8c020', 'H': '#a0a0ac', 'D': '#a0a0ac', 'L': '#4a6a9a', 'J': '#4a6a9a' },
  sparta: { '.': '#564a44', ',': '#564a44', '*': '#ff8a20', '=': '#8c8278', 'X': '#8c8278', 'T': '#2a201c', 'U': '#d8ccb0', 'S': '#8a5a2c' },
  lab: { '.': '#e8eaf0', ',': '#e8eaf0', '=': '#4a78c8', 'X': '#4a78c8', 'T': '#2e3446', 'M': '#9aa4b8', 'S': '#ffffff', 'V': '#3f9a44', 'G': '#a06a3c' },
  grave: { '.': '#4e5e4a', ',': '#4e5e4a', '*': '#ffc040', '=': '#6e6458', 'X': '#6e6458', 'T': '#232a22', 'B': '#6a5e4e', 'M': '#ffc040', 'S': '#4a3a2a', 'G': '#8c8c98', 'Y': '#2c2c34', 'C': '#8e8e9a' },
};

function buildMinimap(m) {
  const c = document.createElement('canvas');
  c.width = m.w; c.height = m.h;
  const g = c.getContext('2d');
  const colors = { ...MINI_COLORS, ...(MINI_COLORS_MAP[m.id] || {}) };
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    g.fillStyle = colors[m.rows[y][x]] || '#555';
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

// filled circle drawn row by row, so the edge stays pixel-sharp
function scanCircle(g, cx, cy, r, color) {
  if (color) g.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy) + 0.5);
    g.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
  }
}

// A list menu that shows 8 rows at a time, with EDELLISET / SEURAAVAT to turn pages.
// Returns the index in `rows`, or -1 when cancelled with X.
function* pagedChoose(rows, x, y, w, perPage = 8) {
  let page = 0;
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  while (true) {
    const start = page * perPage;
    const shown = rows.slice(start, start + perPage);
    const opts = [...shown];
    if (page > 0) opts.push('EDELLISET');
    if (page < pages - 1) opts.push('SEURAAVAT');
    const i = yield* menuBox.choose(opts, x, y, w);
    if (i < 0) return -1;
    if (i < shown.length) return start + i;
    if (opts[i] === 'EDELLISET') page--; else page++;
  }
}

function rollEncounter(list) {
  let r = Math.random();
  for (const e of list) { if (r < e.chance) return e.species; r -= e.chance; }
  return null;
}

// the map a new game starts on (and where a broken save goes back to): each version has its own world
const startMapId = () => 'pebble';   // PEBBLE TOWN is the only area now

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lead = () => game.party.find(m => m.hp > 0) || game.party[0];

// Staggered forest: odd rows are shifted half a tile inside runs of trees.
// Returns, per row, the x pixel positions of the trees to draw.
function buildTreeRows(m) {
  const out = [];
  if (m.walls) return m.rows.map(() => []);   // walls are ground tiles, no trees
  for (let y = 0; y < m.h; y++) {
    const xs = [], row = m.rows[y];
    let x = 0;
    while (x < m.w) {
      if (row[x] !== 'T') { x++; continue; }
      const x0 = x;
      while (x < m.w && row[x] === 'T') x++;
      const x1 = x - 1;
      if (y % 2 === 0 || x0 === x1) { for (let i = x0; i <= x1; i++) xs.push(i * TILE); }
      else {
        xs.push(x0 * TILE);
        for (let i = x0; i < x1; i++) xs.push(i * TILE + 8);
        xs.push(x1 * TILE);
      }
    }
    out.push(xs);
  }
  return out;
}

// ---------- people standing on the maps (MAPS[...].npcs) ----------
const NPCS = {
  // stands in front of the WORMHOLE in REGI TEMPPELI; lets you through once you bring the five REGI SHARDs
  wormkeeper: {
    sprite: 'wormkeeper',
    pos: () => (game.shardsGiven ? { x: 19, y: 20, dir: 'up' } : { x: 19, y: 20, dir: 'down' }),
    *talk() {
      const have = game.shards.length;
      if (game.shardsGiven) {
        yield* textBox.say(`${KEEPER_NAME}: The wormhole is open. Step in if you dare!`);
        return;
      }
      if (have < SHARD_TOTAL) {
        yield* textBox.say(`${KEEPER_NAME}: Behind this wormhole lies the WORMHOLE, the world of the ULTRA BEASTS. It only opens with five REGI SHARDS.`);
        yield* textBox.say(`${KEEPER_NAME}: The shards are scattered around the world: in the BUSH FOREST, the HYUJAL FOREST, the ISLAND SEA, on SNOW MOUNTAIN and at the FARM.`);
        yield* textBox.say(`${KEEPER_NAME}: Collect them all and bring them to me. You have ${have}/${SHARD_TOTAL} now.`);
        return;
      }
      yield* textBox.say(`${KEEPER_NAME}: You have all five REGI SHARDS! Give them to me.`);
      yield* textBox.say(`You gave ${SHARD_TOTAL} REGI SHARDS to the ${KEEPER_NAME}.`);
      game.shardsGiven = true;
      yield* flashScreen(2);
      yield* textBox.say(`${KEEPER_NAME}: The shards are shining... The wormhole is open now! Touch it to go to the WORMHOLE.`);
      saveGame.save(true);
    },
  },
  // HAUTAUSMAA: the church's KIRKKOHERRA. Talking to him opens the way up the bell tower to the MEGA GRAVENDER boss.
  priest: {
    sprite: 'priest',
    pos: () => ({ x: 12, y: 8, dir: 'down' }),
    *talk() {
      const N = 'PRIEST';
      if (game.megaBossBeaten) {
        yield* textBox.say(`${N}: Thank you! The bell tower is quiet again, and the church bell only rings on Sundays.`);
        yield* textBox.say(`${N}: Take good care of the MEGA GRAVENDERITE! With it, GRAVENDER can mega evolve from the BAG for four hours, once every three days.`);
        return;
      }
      yield* textBox.say(`${N}: Oh, thank goodness you came! A terrifying beast has nested at the top of the church bell tower: MEGA GRAVENDER!`);
      yield* textBox.say(`${N}: It is too strong to beat with strength alone. When it gathers dark power, its stone shield rises, and then it strikes with a terrible GRAVE BELL.`);
      yield* textBox.say(`${N}: But the ancient church bell scares beasts! Ring the BELL right when the beast gathers power. Then it gets dazed, and your hits do double damage.`);
      yield* textBox.say(`${N}: They say whoever beats the beast gets its mega stone, the MEGA GRAVENDERITE. With it, GRAVENDER can mega evolve too!`);
      yield* textBox.say(`${N}: The door is open now. Climb the bell tower when you are ready. Heal your creatures first!`);
      game.bossQuest = true;
      saveGame.save(true);
    },
  },
  // LEGENDS OLYMPOS: PROFESSORI KOIVU in the LABORATORIO gives you your first creature.
  // LEGENDS OLYMPOS: the SPARTAN TRAINER blocks the road to SPARTA until you beat him (the fourth MISSION, after training a creature to level 10)
  spartan: {
    sprite: 'spartanTrainer',
    pos: () => (game.spartaOpen ? { x: 27, y: 10, dir: 'down' } : { x: 28, y: 11, dir: 'left' }),
    *talk() {
      const N = SPARTAN_NAME;
      if (game.spartaOpen) {
        yield* textBox.say(`${N}: SPARTA lies behind me. The whole village burned down, and the trees there are still burning... Be careful in there!`);
        return;
      }
      if (!game.trained) {
        yield* textBox.say(`${N}: Halt! Nobody gets into SPARTA. Only a trainer with a creature at level ${MISSION_LEVEL} may challenge me.`);
        return;
      }
      yield* textBox.say(`${N}: So you have trained a strong creature. If you want to get into SPARTA, you must beat me first!`);
      startEncounter(null, 'walk', { enemy: {
        name: N,
        team: SPARTAN_TEAM,
        reward: 200,
        *onWin() {
          game.spartaOpen = true;
          yield* textBox.say(`${N}: You are a true warrior! I will let you through.`);
          yield* textBox.say('MISSION COMPLETE! The road to SPARTA is open.');
        },
      } });
    },
  },
  // The starters are not ready yet: the professor just tells you to come back later.
  professor: {
    sprite: 'professor',
    // after he has run off to his meeting he is gone (drawn and found nowhere)
    pos: () => (game.profLeft ? { x: -9, y: -9, dir: 'down' } : { x: 10, y: 4, dir: 'down' }),
    *talk() {
      const N = PROF_NAME;
      yield* textBox.say(`${N}: Ah, there you are! Welcome to my LAB in PEBBLE TOWN.`);
      yield* textBox.say(`${N}: I wanted to give you your very first creature... but the starters are not ready yet!`);
      yield* textBox.say(`${N}: ...Wait, what time is it?! Oh no, I am late for my MEETING!`);
      yield* textBox.say(`${N}: Sorry, I have to go right now! Look around the LAB while I am away!`);
      yield* tween(20, k => { game.fade = k; });
      game.profLeft = true;   // he rushes out; his keys fall where he stood
      yield* tween(20, k => { game.fade = 1 - k; });
      game.fade = 0;
      yield* textBox.say(`${N} rushed out of the LAB...`);
      yield* textBox.say('Clink! Something fell on the floor where he stood. It is a ring of KEYS!');
      saveGame.save(true);
    },
  },
  // the professor's dropped keys; when you pick them up they turn into JINGLOCK
  keys: {
    pos: () => (game.profLeft && !game.keyMon ? { x: 10, y: 4, dir: 'down' } : { x: -9, y: -9, dir: 'down' }),
    // a little key ring drawn in code (16x16 tile at x, y)
    draw(x, y, t) {
      const j = Math.floor(t / 20) % 2;   // a tiny jingle
      ctx.fillStyle = '#5a4a1c'; ctx.fillRect(x + 4, y + 7 + j, 6, 1); ctx.fillRect(x + 4, y + 11 + j, 6, 1); ctx.fillRect(x + 3, y + 8 + j, 1, 3); ctx.fillRect(x + 10, y + 8 + j, 1, 3);
      ctx.fillStyle = '#e8c840'; ctx.fillRect(x + 4, y + 8 + j, 1, 3); ctx.fillRect(x + 9, y + 8 + j, 1, 3);
      ctx.fillStyle = '#c8ccd4'; ctx.fillRect(x + 9, y + 10, 4, 1); ctx.fillRect(x + 12, y + 11, 1, 2); ctx.fillRect(x + 10, y + 12, 3, 1);
      ctx.fillStyle = '#e8c840'; ctx.fillRect(x + 2, y + 12, 4, 1); ctx.fillRect(x + 2, y + 13, 1, 1); ctx.fillRect(x + 4, y + 13, 1, 1);
    },
    *talk() {
      yield* textBox.say(`These are ${PROF_NAME}'S KEYS. You pick them up...`);
      yield* textBox.say('...The keys are jingling all by themselves!');
      yield* flashScreen(3);
      const mon = makeMon('jinglock', 5);
      mon.shiny = Math.random() < SPECIES.jinglock.shinyChance;
      game.party.push(mon);
      if (!game.caught.includes(mon.species)) game.caught.push(mon.species);
      game.keyMon = true;
      yield* textBox.say(`The keys turned into a creature! It is ${mon.name}!${mon.shiny ? ' And it is SHINY!' : ''}`);
      yield* textBox.say(`${mon.name} jingles happily. It wants to come with you!`);
      yield* textBox.say(`${mon.name} joined your team!`);
      saveGame.save(true);
    },
  },  // side quest in VEYLORAN KYLÄ: bring five TYHJÄ TMs (25 coins each in the HOITOLA shop) and get the FALSE SWIPE TM
  tmcollector: {
    sprite: 'tmcollector',
    pos: () => ({ x: 16, y: 9, dir: 'down' }),
    *talk() {
      const N = 'TM COLLECTOR';
      if (game.falseSwipeTM) {
        yield* textBox.say(`${N}: The FALSE SWIPE TM works great, right? Teach it to your creatures from the BAG. You can use it again and again!`);
        return;
      }
      if (game.emptyTMs < TM_QUEST_COUNT) {
        yield* textBox.say(`${N}: Hi! I collect BLANK TM discs. You can store moves on them.`);
        yield* textBox.say(`${N}: Bring me ${TM_QUEST_COUNT} BLANK TMS and I will give you the FALSE SWIPE TM as a reward! The ${CENTER_NAME} sells them for 25 coins each.`);
        yield* textBox.say(`${N}: You have ${game.emptyTMs}/${TM_QUEST_COUNT} now.`);
        return;
      }
      yield* textBox.say(`${N}: Wow, you have ${TM_QUEST_COUNT} BLANK TMS! Can I have them?`);
      textBox.show(`Give ${TM_QUEST_COUNT} BLANK TMS?`);
      const yes = yield* menuBox.choose(['YES', 'NO'], 176, 78, 60);
      if (yes !== 0) { yield* textBox.say(`${N}: Oh, too bad. Come back if you change your mind!`); return; }
      game.emptyTMs -= TM_QUEST_COUNT;
      yield* textBox.say(`You gave ${TM_QUEST_COUNT} BLANK TMS to the TM COLLECTOR.`);
      yield* textBox.say(`${N}: Thank you! I stored a special move on one of them. Here you go!`);
      game.falseSwipeTM = true;
      yield* flashScreen(1);
      yield* textBox.say('You got the FALSE SWIPE TM!');
      yield* textBox.say(`${N}: FALSE SWIPE always leaves the foe at least 1 HP, so it does not faint and you can catch it. Open the BAG and teach it to your creatures. The TM never runs out, so you can teach it to many!`);
      saveGame.save(true);
    },
  },
};

const overworld = {
  map: MAPS.pebble,
  player: null,
  rustles: [],
  runner: new Runner(),
  t: 0,
  stepsSinceBattle: 0,
  showWallet: false,
  banner: null,

  init() {
    this.map = MAPS[startMapId()];
    const s = this.map.spawn;
    this.player = { tx: s.x, ty: s.y, dir: 'up', moving: false, offset: 0, steps: 0, turnDelay: 0, justWalked: false };
  },

  tileAt(x, y) {
    const m = this.map;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return 'T';
    const ch = m.rows[y][x];
    if (ch === 'Z' && this.smashed && this.smashed.has(`${x},${y}`)) return ',';   // a smashed rock: floor until you leave the map
    return ch;
  },

  enterMap(id, x, y, dir) {
    this.map = MAPS[id];
    this.rustles = [];
    this.smashed = new Set();   // the rocks grow back every time you come in
    this.fishing = null;
    Object.assign(this.player, { tx: x, ty: y, dir, moving: false, offset: 0, justWalked: false, surfing: false });
    this.banner = { text: this.map.name, t: 0 };
    this.rollPalmBirds();
    // cows in the farm pen: tile position, pixel position, where they are walking to
    this.cows = (this.map.cows || []).map(c => ({ x: c.x, y: c.y, px: c.x * TILE, py: c.y * TILE, tx: c.x, ty: c.y, dir: Math.random() < 0.5 ? 'left' : 'right', wait: rnd(30, 150), eat: 0 }));
    this.spawnWanderers();
  },

  cowAt(x, y) { return (this.cows || []).find(c => (c.x === x && c.y === y) || (c.tx === x && c.ty === y)); },

  // ----- wild creatures you can see walking around (MAPS[...].wanderers: the ULTRA PEDOT in MADONREIKÄ) -----
  // Other maps hide their creatures in bushes (`encounters`); a map with `wanderers` has them walking on open ground.
  // They are placed away from the player when you arrive, more come by now and then, and you battle one by walking into it.
  spawnWanderers() {
    this.wanderMap = this.map;
    this.wanderers = [];
    this.wanderRespawn = WANDER_RESPAWN;
    const w = this.map.wanderers;
    if (!w) return;
    this.wanderReach = this.reachableFrom(this.player.tx, this.player.ty);
    for (let i = 0; i < w.count; i++) this.addWanderer(5);
  },

  // tiles a creature may stand on: open ground, not in the cow pen, not on someone
  wanderTile(x, y) {
    const m = this.map, pen = m.cowPen;
    if (!WANDER_GROUND.includes(this.tileAt(x, y))) return false;
    if (pen && x >= pen.x0 && x <= pen.x1 && y >= pen.y0 && y <= pen.y1) return false;
    return !this.npcAt(x, y) && !this.cowAt(x, y);
  },

  // every tile the player can walk to from (sx, sy), so no creature appears somewhere you can't reach
  reachableFrom(sx, sy) {
    const seen = new Set([`${sx},${sy}`]), todo = [[sx, sy]];
    while (todo.length) {
      const [x, y] = todo.pop();
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (seen.has(k) || nx < 0 || ny < 0 || nx >= this.map.w || ny >= this.map.h || SOLID.has(this.tileAt(nx, ny))) continue;
        seen.add(k); todo.push([nx, ny]);
      }
    }
    return seen;
  },

  // put one more creature on a free tile at least `away` tiles from the player
  addWanderer(away) {
    const w = this.map.wanderers, p = this.player, free = [];
    for (let y = 0; y < this.map.h; y++) for (let x = 0; x < this.map.w; x++) {
      if (this.wanderReach.has(`${x},${y}`) && this.wanderTile(x, y) && !this.wandererAt(x, y)
        && Math.max(Math.abs(x - p.tx), Math.abs(y - p.ty)) > away) free.push({ x, y });
    }
    if (!free.length) return;
    const at = free[rnd(0, free.length - 1)];
    const total = w.species.reduce((n, s) => n + s.weight, 0);
    let r = Math.random() * total, species = w.species[0].species;
    for (const s of w.species) { if (r < s.weight) { species = s.species; break; } r -= s.weight; }
    const shiny = hasShinyArt(species) && Math.random() < shinyChance(species);   // you can spot a shiny one from afar
    this.wanderers.push({ species, shiny, x: at.x, y: at.y, px: at.x * TILE, py: at.y * TILE, tx: at.x, ty: at.y, dir: Math.random() < 0.5 ? 'left' : 'right', wait: rnd(20, 120), phase: rnd(0, 99) });
  },

  wandererAt(x, y) { return (this.wanderers || []).find(c => (c.x === x && c.y === y) || (c.tx === x && c.ty === y)); },

  // they wander from tile to tile now and then (never into bushes, onto paths, into the pen or onto the player)
  updateWanderers() {
    if (this.wanderMap !== this.map) this.spawnWanderers();   // a new game or a loaded save starts without enterMap
    const p = this.player, w = this.map.wanderers;
    if (w && this.wanderers.length < w.count && --this.wanderRespawn <= 0) {   // a new one comes in, out of sight
      this.wanderRespawn = WANDER_RESPAWN;
      this.addWanderer(8);
    }
    for (const c of this.wanderers || []) {
      if (c.px !== c.tx * TILE || c.py !== c.ty * TILE) {
        c.px += Math.sign(c.tx * TILE - c.px) * 0.5; c.py += Math.sign(c.ty * TILE - c.py) * 0.5;
        if (c.px === c.tx * TILE && c.py === c.ty * TILE) { c.x = c.tx; c.y = c.ty; }
        continue;
      }
      if (--c.wait > 0) continue;
      c.wait = rnd(40, 160);
      const dir = ['up', 'down', 'left', 'right'][rnd(0, 3)];
      const nx = c.x + DIRS[dir][0], ny = c.y + DIRS[dir][1];
      if (dir === 'left' || dir === 'right') c.dir = dir;
      const blocked = !this.wanderTile(nx, ny) || this.wandererAt(nx, ny) || (p.tx === nx && p.ty === ny)
        || (p.moving && p.tx + DIRS[p.dir][0] === nx && p.ty + DIRS[p.dir][1] === ny);
      if (!blocked) { c.tx = nx; c.ty = ny; }
    }
  },

  // walked into a wild creature: it is gone from the map once the battle starts (caught, beaten or fled)
  *wandererTouch(c) {
    this.wanderers = this.wanderers.filter(q => q !== c);
    startEncounter(c.species, this.map.id === 'space' ? 'space' : 'walk', { shiny: c.shiny });
  },

  // cows amble around inside their pen now and then, and sometimes put their heads down to eat
  updateCows() {
    const pen = this.map.cowPen, p = this.player;
    for (const c of this.cows || []) {
      if (c.px !== c.tx * TILE || c.py !== c.ty * TILE) {          // walking one tile, slowly
        c.px += Math.sign(c.tx * TILE - c.px) * 0.5; c.py += Math.sign(c.ty * TILE - c.py) * 0.5;
        if (c.px === c.tx * TILE && c.py === c.ty * TILE) { c.x = c.tx; c.y = c.ty; }
        continue;
      }
      if (c.eat > 0) c.eat--;
      if (--c.wait > 0) continue;
      c.wait = rnd(60, 220);
      if (Math.random() < 0.35) { c.eat = rnd(60, 140); continue; }   // graze for a while
      const dir = ['up', 'down', 'left', 'right'][rnd(0, 3)];
      const nx = c.x + DIRS[dir][0], ny = c.y + DIRS[dir][1];
      if (dir === 'left' || dir === 'right') c.dir = dir;
      const inPen = pen && nx >= pen.x0 && nx <= pen.x1 && ny >= pen.y0 && ny <= pen.y1;
      const blocked = !inPen || SOLID.has(this.tileAt(nx, ny)) || this.cowAt(nx, ny) || (p.tx === nx && p.ty === ny)
        || (p.moving && p.tx + DIRS[p.dir][0] === nx && p.ty + DIRS[p.dir][1] === ny);
      if (!blocked) { c.tx = nx; c.ty = ny; }
    }
  },

  *cowTalk() {
    yield* textBox.say(['Muuuu!', 'The cow chews happily.', 'Moo? The cow looks at you with its big eyes.', 'The cow swishes its tail. Mooo!'][rnd(0, 3)]);
  },

  // which palms have a HUMMIRD sitting on top (rolled again every time you come to the map)
  rollPalmBirds() {
    const m = this.map;
    this.birds = null;
    if (!m.palmBirds) return;
    this.birds = new Set();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (m.rows[y][x] === 'T' && Math.random() < m.palmBirds.chance) this.birds.add(`${x},${y}`);
    }
    if (!this.birds.size) {   // always at least one bird on the beach
      const palms = [];
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.rows[y][x] === 'T') palms.push(`${x},${y}`);
      if (palms.length) this.birds.add(palms[rnd(0, palms.length - 1)]);
    }
  },

  // after losing a battle: wake up at the start of PEBBLE TOWN (in front of your house)
  respawnAtCenter() {
    const id = startMapId(), s = MAPS[id].spawn;
    this.enterMap(id, s.x, s.y, 'up');
    this.banner = null;
  },

  say(text) { this.runner.run(textBox.say(text)); },

  update() {
    this.t++;
    for (const r of this.rustles) r.t++;
    this.rustles = this.rustles.filter(r => r.t < 18);
    if (this.banner && ++this.banner.t > 170) this.banner = null;
    this.updateCows();
    this.updateWanderers();
    if (this.runner.busy) { this.runner.update(); return; }
    if (this.trainedNow()) { this.runner.run(this.missionTrained()); return; }   // OLYMPOS: a creature just reached level 10

    const p = this.player;
    if (!p.surfing && !p.moving && this.tileAt(p.tx, p.ty) === WATER) p.surfing = true;   // e.g. a save made out on the water
    if (p.moving) {
      p.offset += WALK_SPEED;
      if (p.offset < TILE) return;   // (offset may overshoot 16 slightly; it is reset below)
      p.moving = false; p.offset = 0;
      p.tx += DIRS[p.dir][0]; p.ty += DIRS[p.dir][1];
      p.justWalked = true;
      if (this.onStep()) return;   // battle or map change started
    }

    if (take('a')) { this.interact(); return; }
    if (take('f')) { this.runner.run(this.fish()); return; }

    const d = heldDir();
    if (!d) { p.justWalked = false; p.turnDelay = 0; return; }
    if (d !== p.dir) {
      p.dir = d;
      if (!p.justWalked) { p.turnDelay = 6; return; }   // tap = just turn around
    }
    if (p.turnDelay > 0) { p.turnDelay--; return; }
    const nx = p.tx + DIRS[d][0], ny = p.ty + DIRS[d][1];
    const npc = this.npcAt(nx, ny);
    if (npc) { this.runner.run(npc.talk()); return; }               // walked into someone: they talk
    if (this.cowAt(nx, ny)) { this.runner.run(this.cowTalk()); return; }   // bumped into a cow
    const wild = this.wandererAt(nx, ny);
    if (wild) { this.runner.run(this.wandererTouch(wild)); return; }   // walked into an ULTRA PETO
    const regi = this.regiAt(nx, ny);
    if (regi) { this.runner.run(this.regiTouch(regi)); return; }    // touched a regi on its pedestal
    if (this.tileAt(nx, ny) === 'W') { this.runner.run(this.wormholeTouch()); return; }   // touched the wormhole
    const ahead = this.tileAt(nx, ny);
    if (ahead === WATER && !p.surfing && this.map.surfEncounters && this.surfRider()) { this.runner.run(this.askSurf(true)); return; }   // deep water: ride a SERPENALGE?
    if (!SOLID.has(ahead) || (p.surfing && ahead === WATER)) { p.moving = true; p.offset = 0; p.steps++; }
    else if (this.birds && this.birds.has(`${nx},${ny}`)) {   // walked into a palm with a HUMMIRD on it
      this.birds.delete(`${nx},${ny}`);
      startEncounter(this.map.palmBirds.species, 'palm');
    }
  },

  onStep() {
    const p = this.player;
    const warp = this.map.warps[`${p.tx},${p.ty}`];
    if (warp) { warpTo(warp); return true; }
    if (this.shardHere(p.tx, p.ty)) { this.runner.run(this.pickShard()); return true; }
    if (p.surfing && this.tileAt(p.tx, p.ty) !== WATER) p.surfing = false;   // stepped ashore (or onto a bridge): off the SERPENALGE
    if (p.surfing) {   // out on the water: OCTOTEALs and TENTATEALINDs live here
      this.stepsSinceBattle++;
      const species = this.stepsSinceBattle > 2 && rollEncounter(this.map.surfEncounters || []);
      if (species) { this.stepsSinceBattle = 0; startEncounter(species, 'surf'); return true; }
      return false;
    }
    this.stepsSinceBattle++;
    const tile = this.tileAt(p.tx, p.ty);
    if (tile !== 'B' && !(this.map.encounterTiles || '').includes(tile)) return false;
    if (tile === 'B') this.rustles.push({ x: p.tx, y: p.ty, t: 0 });
    if (!game.party.length) return false;   // OLYMPOS before the LABORATORIO: no creature of your own yet, so nothing jumps out
    const species = this.stepsSinceBattle > 2 && rollEncounter(this.map.encounters);
    if (species) {
      this.stepsSinceBattle = 0;
      startEncounter(species, this.map.encounterFrom || (this.map.encounterTiles ? 'space' : 'bush'));
      return true;
    }
    return false;
  },

  // the person standing on this tile on the current map, if any
  npcAt(x, y) {
    for (const id of this.map.npcs || []) {
      const n = NPCS[id], at = n.pos();
      if (at.x === x && at.y === y) return n;
    }
    return null;
  },

  // the regi (still on its pedestal) covering this tile, if any
  regiAt(x, y) {
    if (this.tileAt(x, y) !== 'E') return null;
    const s = (this.map.statueList || []).find(q => q.regi && q.y === y && (q.x === x || q.x + 1 === x));
    return s && !game.regisCaught.includes(s.regi) ? s.regi : null;
  },

  *regiTouch(regi) {
    yield* textBox.say(`${SPECIES[regi].name} stares at you from its stone pedestal...`);
    startEncounter(regi, 'regi', { level: 50, regi: true });
  },

  // ----- HAUTAUSMAA church door: locked until the KIRKKOHERRA has told you about the beast; then up the tower to the boss -----
  *churchDoor() {
    if (game.megaBossBeaten) { yield* textBox.say('The church is peaceful now. No more shrieks come from the bell tower.'); return; }
    if (!game.bossQuest) { yield* textBox.say(this.map.churchText || 'The church door is locked.'); return; }
    if (!game.party.some(m => m.hp > 0)) { yield* textBox.say('Your creatures are too tired. Heal them at the HEALING CENTER first.'); return; }
    textBox.show('Climb the bell tower to MEGA GRAVENDER?');
    const yes = yield* menuBox.choose(['YES', 'NO'], 176, 78, 60);
    textBox.hide();
    if (yes !== 0) return;
    yield* textBox.say('You climb the narrow stone stairs up the bell tower...');
    yield* textBox.say('At the top of the tower, next to the great church bell, two green eyes are glowing!');
    startEncounter('megagravender', 'tower', { level: BOSS_LEVEL, boss: true, shiny: false, bg: 'tower' });
  },

  // ----- riding a SERPENALGE on deep water (maps with `surfEncounters`: SAARIMERI) -----
  surfRider() { return game.party.find(m => m.species === 'serpenalge' && m.hp > 0); },

  // asked when you walk into the water (only if you have a SERPENALGE) or press Z facing it
  *askSurf(fromBump) {
    const p = this.player;
    if (!this.map.surfEncounters) { if (!fromBump) yield* textBox.say('You cannot ride in this water.'); return; }
    const rider = this.surfRider();
    if (!rider) {
      yield* textBox.say('The water is deep. If you had a SERPENALGE in your team, you could ride it in the water.');
      return;
    }
    textBox.show(`The water is deep. Ride ${rider.name}?`);
    const yes = yield* menuBox.choose(['YES', 'NO'], 176, 78, 60);
    textBox.hide();
    if (yes !== 0) return;
    yield* textBox.say(`You jumped onto ${rider.name}'s back!`, { auto: 30 });
    p.surfing = true;
    p.moving = true; p.offset = 0; p.steps++;   // and off into the water
  },

  // ----- MEGA MINES: smash a cracked rock. Sometimes a mega stone is inside (one you don't have yet), often some coins -----
  *smashRock(x, y) {
    textBox.show('A cracked rock. Smash it?');
    const yes = yield* menuBox.choose(['YES', 'NO'], 176, 78, 60);
    textBox.hide();
    if (yes !== 0) return;
    yield* flashScreen(1);
    this.smashed.add(`${x},${y}`);
    yield* textBox.say('CRACK! The rock broke into pieces!');
    const missing = ['jinglock', 'rasuitter', 'pladuckus'].filter(s => !game.megaStones.includes(s));
    const r = Math.random();
    if (missing.length && r < ROCK_STONE_CHANCE) {
      const s = missing[rnd(0, missing.length - 1)];
      game.megaStones.push(s);
      yield* flashScreen(2);
      yield* textBox.say(`Something is glowing in the rubble... You found the ${MEGA_STONES[s].name}!`);
      yield* textBox.say(`With it, ${SPECIES[s].name} can mega evolve from the BAG for ${MEGA_HOURS} hours.`);
      saveGame.save(true);
    } else if (r < 0.5) {
      const coins = rnd(2, 8) * 5;
      game.coins += coins;
      yield* textBox.say(`There were ${coins} coins in the rubble!`);
    } else {
      yield* textBox.say('Nothing inside, just dust.');
    }
  },

  // ----- REGI SHARDs: one lies on each map with `shard`, until picked up -----
  shardHere(x, y) {
    const s = this.map.shard;
    return !!s && s.x === x && s.y === y && !game.shards.includes(this.map.id);
  },

  *pickShard() {
    game.shards.push(this.map.id);
    const n = game.shards.length;
    yield* textBox.say(`You found a REGI SHARD! (${n}/${SHARD_TOTAL})`);
    if (n >= SHARD_TOTAL && !game.shardsGiven) yield* textBox.say(`You have all the shards! Take them to the ${KEEPER_NAME} in the REGI TEMPLE.`);
    saveGame.save(true);
  },

  // ----- WORMHOLE: REGI TEMPPELI <-> MADONREIKÄ -----
  *wormholeTouch() {
    const to = this.map.wormholeTo;
    if (!to) return;
    if (this.map.id === 'temple' && !game.shardsGiven) {
      yield* textBox.say('The wormhole swirls and pulls you in...');
      yield* textBox.say(`${KEEPER_NAME}: Hey! Nobody goes in there without the REGI SHARDS. (${game.shards.length}/${SHARD_TOTAL})`);
      return;
    }
    yield* textBox.say(this.map.id === 'temple' ? 'The wormhole sucks you in!' : 'The wormhole takes you back to the REGI TEMPLE!');
    yield* flashScreen(1);
    warpTo(to);
  },

  interact() {
    const p = this.player;
    const fx = p.tx + DIRS[p.dir][0], fy = p.ty + DIRS[p.dir][1];
    const npc = this.npcAt(fx, fy);
    if (npc) { this.runner.run(npc.talk()); return; }
    const regi = this.regiAt(fx, fy);
    if (regi) { this.runner.run(this.regiTouch(regi)); return; }
    const tile = this.tileAt(fx, fy);
    if (tile === 'W') { this.runner.run(this.wormholeTouch()); return; }
    if (tile === WATER && !p.surfing) { this.runner.run(this.askSurf(false)); return; }
    if (tile === 'Z') { this.runner.run(this.smashRock(fx, fy)); return; }
    if (tile === 'S') this.say((this.map.signs && this.map.signs[`${fx},${fy}`]) || this.map.sign);
    if (tile === 'O') this.say((this.map.houseTexts && this.map.houseTexts[`${fx},${fy}`]) || 'The door is locked.');
    if (tile === 'N') this.say(this.map.barnText || 'The barn door is closed.');
    if (tile === 'C') { this.runner.run(this.churchDoor()); return; }
    if (this.cowAt(fx, fy)) this.runner.run(this.cowTalk());
    const wild = this.wandererAt(fx, fy);
    if (wild) this.runner.run(this.wandererTouch(wild));
    if (tile === 'D') this.runner.run(this.centerVisit());
    if (tile === 'R') this.runner.run(this.kioskVisit());
  },

  // ----- fishing: face the water and press F -----
  *fish() {
    const p = this.player;
    const fx = p.tx + DIRS[p.dir][0], fy = p.ty + DIRS[p.dir][1];
    if (this.tileAt(fx, fy) !== WATER) {
      yield* textBox.say('To fish, stand in front of the water and press F.');
      return;
    }
    this.fishing = { x: fx, y: fy, t: 0, bite: false };
    yield* textBox.say('You cast your line into the water...', { auto: 20 });
    const waitFrames = rnd(100, 200);
    for (let i = 0; i < waitFrames; i++) { this.fishing.t++; yield; }
    const species = rollEncounter(this.map.fishing || []);
    if (species) {
      this.fishing.bite = true;
      yield* textBox.say('Something bit!', { auto: 20 });
      this.fishing = null;
      startEncounter(species, 'fish');
      return;
    }
    yield* textBox.say('Nothing is biting...');
    this.fishing = null;
  },

  // one round of a ball shop: pick a ball, confirm, pay. Returns true when the player leaves (POISTU / X).
  *buyBall(keys, question) {
    const types = keys.map(shopItem);
    textBox.show(question);
    const c = yield* menuBox.choose([...types.map(b => `${b.name} ${b.price}`), 'LEAVE'], 122, 30, 114);
    const b = types[c];
    if (!b) return true;
    if (game.coins < b.price) {
      yield* textBox.say(`A ${b.name} costs ${b.price} coins. You only have ${game.coins}.`);
      return false;
    }
    const better = b.note || (b.sure ? ' It always catches!' : { 2: ' It catches twice as well!', 3: ' It catches three times as well!' }[b.mult] || '');
    const acc = `a ${b.name}`;
    textBox.show(`Buy ${acc} for ${b.price} coins?${better}`);
    const yes = yield* menuBox.choose(['YES', 'NO'], 176, 78, 60);
    if (yes === 0) {
      game.coins -= b.price;
      game[b.key]++;
      yield* textBox.say(`You bought ${acc}!`);
    }
    return false;
  },

  // ----- beach kiosk shop -----
  *kioskVisit() {
    this.showWallet = true;
    yield* textBox.say('Welcome to the BEACH KIOSK!');
    while (!(yield* this.buyBall(['balls', 'greatBalls', 'ultraBalls', 'masterBalls'],'What would you like?')));
    textBox.hide();
    yield* textBox.say('Thank you, and happy fishing!');
    this.showWallet = false;
    saveGame.save(true);
  },

  *centerVisit() {
    this.showWallet = true;
    yield* textBox.say(`Welcome to the ${CENTER_NAME}!`);
    while (true) {
      textBox.show('How can I help you?');
      const c = yield* menuBox.choose(['HEAL', 'BUY', 'TEAM', 'COLLECTION', 'PC', 'LEAVE'], 146, 30, 90);
      if (c === 0) {
        textBox.hide();
        yield* flashScreen(2);
        healParty();
        yield* textBox.say('Your creatures are at full strength again!');
      } else if (c === 1) {
        // TYHJÄ TMs are only for the TM-KERÄILIJÄ in VEYLORA
        const goods = game.world === 'olympos' ? ['balls', 'ultraBalls', 'masterBalls'] : ['balls', 'ultraBalls', 'masterBalls', 'emptyTMs'];
        while (!(yield* this.buyBall(goods, 'What would you like to buy?')));
      } else if (c === 2 && !game.party.length) {
        yield* textBox.say('You have no creatures yet.');
      } else if (c === 2) {
        textBox.show('Who should lead the team?');
        const opts = game.party.map(m => `${m.name}${m.shiny ? '★' : ''} LV${m.level} ${m.hp}/${m.maxHp}`);
        const i = yield* menuBox.choose(opts, 40, 8, 160);
        if (i > 0) {
          const [m] = game.party.splice(i, 1);
          game.party.unshift(m);
          yield* textBox.say(`${m.name} now leads the team.`);
        }
      } else if (c === 3) {
        // KOKOELMA: its own screen with sprite cards (js/dex.js); wait until it is closed
        // the SHINY CHARM does not need the regis: count only the species it needs
        const need = charmSpecies(), have = need.filter(id => game.caught.includes(id)).length;
        textBox.hide();
        this.showWallet = false;
        dexScreen.open();
        while (dexScreen.isOpen) yield;
        for (const k in held) held[k] = false;   // the key that closed it must not also press the menu
        this.showWallet = true;
        if (game.world === 'olympos') continue;   // the charms belong to VEYLORA's creatures
        if (!game.shinyCharm && have === need.length) {   // complete already (e.g. from an older save): hand it out now
          game.shinyCharm = true;
          yield* flashScreen(2);
          yield* textBox.say('Your COLLECTION now has ALL the creatures! You got the SHINY CHARM!');
          yield* textBox.say('You now see shiny creatures more often: 1/100 (before 1/150).');
        } else if (!game.shinyCharm) {
          yield* textBox.say(`Catch or evolve at least one of every creature to get the SHINY CHARM (${have}/${need.length}). Regis and ULTRA BEASTS are not needed! With it you see shiny ones more often.`);
        }
        // BEAST CHARM: every ULTRA PETO caught; it only helps with shiny ULTRA PEDOT
        const beasts = beastCharmSpecies(), gotBeasts = beasts.filter(id => game.caught.includes(id)).length;
        if (!game.beastCharm && gotBeasts === beasts.length) {
          game.beastCharm = true;
          yield* flashScreen(2);
          yield* textBox.say('You have caught ALL the ULTRA BEASTS! You got the BEAST CHARM!');
          yield* textBox.say('You now see shiny ULTRA BEASTS more often: 1/100 (before 1/150).');
        } else if (!game.beastCharm && game.shardsGiven) {
          yield* textBox.say(`Catch every ULTRA BEAST to get the BEAST CHARM (${gotBeasts}/${beasts.length}). The SHINY CHARM does not help with ULTRA BEASTS, but the BEAST CHARM does.`);
        }
      } else if (c === 4) {
        this.showWallet = false;
        yield* this.pcMenu();
        this.showWallet = true;
      } else {
        break;
      }
    }
    textBox.hide();
    yield* textBox.say('Please come again!');
    this.showWallet = false;
    saveGame.save(true);
  },

  // ----- PC: store creatures you don't want in the team -----
  // the PC is its own screen (js/pcscreen.js); wait here until it is closed
  *pcMenu() {
    textBox.hide();
    pcScreen.open();
    while (pcScreen.isOpen) yield;
    for (const k in held) held[k] = false;   // the key that closed it must not also press the menu
  },

  draw() {
    const m = this.map, p = this.player, tiles = IMG[m.tiles];
    const px = p.tx * TILE + (p.moving ? DIRS[p.dir][0] * p.offset : 0);
    const py = p.ty * TILE + (p.moving ? DIRS[p.dir][1] * p.offset : 0);
    const camX = Math.round(clamp(px + 8 - W / 2, 0, m.w * TILE - W));
    const camY = Math.round(clamp(py + 8 - H / 2, 0, m.h * TILE - H));
    const x0 = Math.floor(camX / TILE), y0 = Math.floor(camY / TILE);
    const y1 = y0 + Math.ceil(H / TILE) + 1, x1 = x0 + Math.ceil(W / TILE);

    // ground layer
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const ch = this.tileAt(tx, ty);
        const sx = tx * TILE - camX, sy = ty * TILE - camY;
        if (ch === 'T' && m.walls === 'space') {   // open space; the asteroid's rock edge right below the floor
          const up = this.tileAt(tx, ty - 1);
          drawFrame(tiles, ty > 0 && up !== 'T' ? WALL_FACE : WALL_TOP, 16, 16, sx, sy);
          continue;
        }
        if (ch === 'T' && m.walls) {   // brick face where a wall meets the floor, dark top elsewhere
          drawFrame(tiles, this.tileAt(tx, ty + 1) === 'T' ? WALL_TOP : WALL_FACE, 16, 16, sx, sy);
          continue;
        }
        if (ch === 'T') {
          if (this.tileAt(tx, ty + 1) === 'T') { ctx.fillStyle = m.shade; ctx.fillRect(sx, sy, TILE, TILE); }
          else drawFrame(tiles, m.treeGround || 0, 16, 16, sx, sy);
          continue;
        }
        if (ch === 'Y') {   // fence: grass, then the rails towards neighbouring fence tiles, then the post on top
          drawFrame(tiles, 0, 16, 16, sx, sy);
          if (this.tileAt(tx, ty - 1) === 'Y') drawFrame(tiles, FENCE_UP, 16, 16, sx, sy);
          if (this.tileAt(tx, ty + 1) === 'Y') drawFrame(tiles, FENCE_DOWN, 16, 16, sx, sy);
          if (this.tileAt(tx - 1, ty) === 'Y') drawFrame(tiles, FENCE_LEFT, 16, 16, sx, sy);
          if (this.tileAt(tx + 1, ty) === 'Y') drawFrame(tiles, FENCE_RIGHT, 16, 16, sx, sy);
          drawFrame(tiles, FENCE_POST, 16, 16, sx, sy);
          continue;
        }
        if (ch === WATER) {
          drawFrame(tiles, 13 + (Math.floor((this.t + (tx + ty) * 7) / 45) % 2), 16, 16, sx, sy);
          this.drawFoam(tx, ty, sx, sy);
          continue;
        }
        const rustle = ch === 'B' && this.rustles.find(r => r.x === tx && r.y === ty);
        if (rustle) { drawFrame(IMG[m.rustle], Math.floor(rustle.t / 6) % 3 + (m.autumn ? autumnColor(tx, ty) * 3 : 0), 16, 16, sx, sy); continue; }
        let idx = TILE_INDEX[ch];
        if (ch === '*') idx = 3 + (Math.floor(this.t / 40) % 2);
        if (ch === 'M') idx = 7 + (Math.floor((this.t + tx * 13) / 36) % 2);
        if (ch === 'X' && m.exitTile) idx = m.exitTile;
        if (ch === '=' && m.rails && !'=X'.includes(this.tileAt(tx, ty - 1)) && !'=X'.includes(this.tileAt(tx, ty + 1))) idx = 5;   // MEGA MINES: rails running sideways
        if (ch === 'B' && m.autumn) idx = AUTUMN_BUSH + autumnColor(tx, ty);
        if (ch === 'G') idx = 13 + (((tx >> 1) + (ty >> 1) + (tx * ty) % 3) % 2);   // HAUTAUSMAA: rounded gravestones and crosses mixed
        drawFrame(tiles, idx, 16, 16, sx, sy);
      }
    }

    // objects, row by row so lower things overlap higher ones
    const playerRow = Math.floor((py + 8) / TILE);
    for (let ty = y0 - 1; ty <= y1 + 1; ty++) {
      if (ty < 0 || ty >= m.h) continue;
      for (const x of m.treeRows[ty]) {
        if (x - camX < -16 || x - camX > W) continue;
        const v = m.autumn ? AUTUMN_TREE + autumnColor(x >> 3, ty) : ((x >> 3) * 7 + ty * 3) % 3 === 0 ? TREE_B : TREE_A;
        drawFrame(tiles, v, 16, 16, x - camX, ty * TILE - TREE_LIFT - camY);
        if (m.burning) this.drawFlames(x - camX + 2, ty * TILE - TREE_LIFT - camY + 6, (x >> 2) + ty * 5, 3);   // SPARTA: the trees keep burning
        if (this.birds && x % TILE === 0 && this.birds.has(`${x / TILE},${ty}`)) {   // HUMMIRD perched on the palm
          const bob = Math.floor((this.t + x) / 24) % 2;
          drawFrame(IMG.hummirdSmall, bob, 16, 16, x - camX + 1, ty * TILE - TREE_LIFT - camY - 9 - bob);
        }
      }
      if (m.center && ty === m.center.y + 2) ctx.drawImage(game.world === 'olympos' ? IMG.centerOlympos : IMG.center, m.center.x * TILE - camX, m.center.y * TILE - camY);
      if (m.kiosk && ty === m.kiosk.y + 1) ctx.drawImage(IMG.kiosk, m.kiosk.x * TILE - camX, m.kiosk.y * TILE - camY);
      if (m.wormhole && ty === m.wormhole.y + 1) {   // swirling portal; spins faster once it is open
        const open = m.id !== 'temple' || game.shardsGiven;
        drawFrame(IMG.wormhole, Math.floor(this.t / (open ? 6 : 12)) % 4, 32, 32, m.wormhole.x * TILE - camX, m.wormhole.y * TILE - camY);
      }
      if (m.shard && ty === m.shard.y && !game.shards.includes(m.id)) {   // REGI SHARD glinting on the ground
        const bob = Math.floor(this.t / 20) % 2;
        drawFrame(IMG.regiShard, Math.floor(this.t / 30) % 3 === 0 ? 1 : 0, 16, 16, m.shard.x * TILE - camX, ty * TILE - camY - 2 - bob);
      }
      for (const h of m.houses) if (ty === h.y + 2) drawFrame(IMG.houses, h.style, 48, 48, h.x * TILE - camX, h.y * TILE - camY);
      for (const r of m.ruins) if (ty === r.y + 2) {   // SPARTA: burnt-out house, still on fire here and there
        drawFrame(IMG.ruinsSparta, r.style, 48, 48, r.x * TILE - camX, r.y * TILE - camY);
        this.drawFlames(r.x * TILE - camX + 6 + r.style * 9, r.y * TILE - camY + 18, r.x * 7 + r.y, 3);
      }
      for (const b of m.barns) if (ty === b.y + 2) ctx.drawImage(IMG.barn, b.x * TILE - camX, (b.y - 1) * TILE - camY);   // roof reaches one row up
      if (m.church && ty === m.church.y + 3) ctx.drawImage(IMG.church, m.church.x * TILE - camX, (m.church.y - 3) * TILE - camY);   // roof and steeple reach 3 rows up
      if (m.lab && ty === m.lab.y + 2) ctx.drawImage(IMG.lab, m.lab.x * TILE - camX, m.lab.y * TILE - camY);   // LEGENDS OLYMPOS LABORATORIO
      for (const c of this.cows || []) {
        if (Math.floor((c.py + 8) / TILE) !== ty) continue;
        const walking = c.px !== c.tx * TILE || c.py !== c.ty * TILE;
        const frame = (c.dir === 'left' ? 2 : 0) + (c.eat > 0 && !walking ? 1 : 0);
        const bob = walking ? Math.floor(this.t / 8) % 2 : 0;
        drawFrame(IMG.cow, frame, 16, 16, Math.round(c.px) - camX, Math.round(c.py) - camY - 2 - bob);
      }
      for (const c of this.wanderers || []) {   // wild creature walking around, drawn small (WANDER_SIZE), with a soft shadow (violet in MADONREIKÄ)
        if (Math.floor((c.py + 8) / TILE) !== ty) continue;
        const S = WANDER_SIZE;
        const bob = Math.round(Math.sin((this.t + c.phase * 7) / 14));
        const sx = Math.round(c.px) - camX + (TILE - S) / 2, sy = Math.round(c.py) - camY + TILE - S - 1;
        ctx.fillStyle = m.id === 'space' ? 'rgba(20,0,40,0.45)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(sx + S / 2 - 5, sy + S - 1, 10, 2); ctx.fillRect(sx + S / 2 - 3, sy + S - 2, 6, 4);
        const key = SPECIES[c.species].sprites[Math.floor((this.t + c.phase * 13) / 8) % 30 === 0 ? 'blink' : 'front'];
        const img = IMG[c.shiny && IMG['shiny_' + key] ? 'shiny_' + key : key];
        if (c.dir === 'right') { ctx.save(); ctx.translate(sx + S, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, sy - bob, S, S); ctx.restore(); }
        else ctx.drawImage(img, sx, sy - bob, S, S);
        if (c.shiny && (this.t + c.phase * 5) % 50 < 14) {   // shiny: a little twinkle
          const k = (this.t + c.phase * 5) % 50, gx = sx + 3 + (c.phase * 7) % (S - 6), gy = sy - bob + 2 + (c.phase * 3) % (S / 2);
          ctx.fillStyle = k % 4 < 2 ? '#ffffff' : '#ffe070';
          ctx.fillRect(gx, gy - 2, 1, 5); ctx.fillRect(gx - 2, gy, 5, 1);
        }
      }
      for (const s of m.statueList) if (s.y === ty) this.drawStatue(s, s.x * TILE - camX, ty * TILE - camY);
      for (const id of m.npcs || []) {
        const n = NPCS[id], at = n.pos();
        if (at.y === ty) { if (n.draw) n.draw(at.x * TILE - camX, ty * TILE - camY, this.t); else drawFrame(IMG[n.sprite], DIR_ROW[at.dir] * 3, 16, 16, at.x * TILE - camX, ty * TILE - camY - 4); }
      }
      if (ty === playerRow) this.drawPlayer(px - camX, py - camY, camX, camY);
    }
    if (this.fishing) this.drawFishing(px - camX, py - camY, camX, camY);
    if (m.bigTrees) this.drawBigTrees(m, px, py, camX, camY);
    this.drawExitArrows(camX, camY);

    if (m.glow) this.drawGlow();
    if (m.sparkle) this.drawGlow(['#ff9cf2', '#ffe0fa'], 0);
    if (m.night) { ctx.fillStyle = 'rgba(30,30,90,0.10)'; ctx.fillRect(0, 0, W, H); }   // DUO LANDS: a soft evening hint over the bright fields
    if (m.stars) this.drawGlow(['#ffffff', '#9fe3ff'], 0);
    if (m.wisps) this.drawGlow(['#d8e8d0', '#c8d0ff'], 0.14);   // HAUTAUSMAA: a little gloom and pale lights drifting in the fog
    if (m.shootingStars) this.drawShootingStars();
    if (m.snowfall) this.drawSnowfall();
    if (m.burning) this.drawEmbers();
    if (!menuBox.active) this.drawMinimap(px, py);

    if (this.banner) this.drawBanner();
    else if (game.world === 'olympos' && !game.spartaOpen && !textBox.visible) this.drawMission();
    if (this.starterPreview) this.drawStarterPreview();
    if (this.showWallet) {
      drawBox(4, 4, 92, 78);
      drawText(ctx, 'COINS', 10, 9); drawTextRight(ctx, String(game.coins), 90, 9);
      drawText(ctx, 'BALLS', 10, 21); drawTextRight(ctx, String(game.balls), 90, 21);
      drawText(ctx, 'GREAT', 10, 33, '#2f7acb'); drawTextRight(ctx, String(game.greatBalls), 90, 33);
      drawText(ctx, 'ULTRA', 10, 45, '#2a2a33'); drawTextRight(ctx, String(game.ultraBalls), 90, 45);
      drawText(ctx, 'MASTER', 10, 57, '#8a3aae'); drawTextRight(ctx, String(game.masterBalls), 90, 57);
      drawText(ctx, 'BLANK TM', 10, 69, '#5a6070'); drawTextRight(ctx, String(game.emptyTMs), 90, 69);
    }
    textBox.draw();
    menuBox.draw();
  },

  // ----- round minimap in the top-right corner -----
  // one pixel per tile, drawn 2x around the player and cut to a circle
  drawMinimap(px, py) {
    const m = this.map, R = MINI_R, S = MINI_SCALE, size = R * 2 + 1;
    if (!m.mini) m.mini = buildMinimap(m);
    if (!this.miniCanvas) {
      this.miniCanvas = document.createElement('canvas');
      this.miniCanvas.width = this.miniCanvas.height = size;
    }
    const g = this.miniCanvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = m.miniBg || (MINI_COLORS_MAP[m.id] || {}).T || MINI_COLORS.T;   // outside the map: forest / sea
    g.fillRect(0, 0, size, size);
    const ptx = (px + 8) / TILE, pty = (py + 8) / TILE;
    g.drawImage(m.mini, Math.round(R - ptx * S), Math.round(R - pty * S), m.w * S, m.h * S);
    // exits blink yellow, the player is a red dot in the middle
    if (Math.floor(this.t / 20) % 2 === 0) {
      g.fillStyle = '#f4df1a';
      for (const key of Object.keys(m.warps)) {
        const [x, y] = key.split(',').map(Number);
        g.fillRect(Math.round(R + (x + 0.5 - ptx) * S) - 1, Math.round(R + (y + 0.5 - pty) * S) - 1, 3, 3);
      }
    }
    g.fillStyle = '#ff7ad8';   // ULTRA PEDOT wandering around
    for (const c of this.wanderers || []) g.fillRect(Math.round(R + (c.px / TILE + 0.5 - ptx) * S) - 1, Math.round(R + (c.py / TILE + 0.5 - pty) * S) - 1, 2, 2);
    g.fillStyle = '#ffffff'; g.fillRect(R - 2, R - 2, 5, 5);
    g.fillStyle = '#e04838'; g.fillRect(R - 1, R - 1, 3, 3);
    // cut to a circle (crisp pixel edge); the mask must be drawn in one go for destination-in
    if (!this.miniMask) {
      this.miniMask = document.createElement('canvas');
      this.miniMask.width = this.miniMask.height = size;
      scanCircle(this.miniMask.getContext('2d'), R, R, R, '#000');
    }
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.miniMask, 0, 0);
    g.globalCompositeOperation = 'source-over';
    // frame
    const cx = W - R - 5, cy = R + 5;
    scanCircle(ctx, cx, cy, R + 2, '#283040');
    scanCircle(ctx, cx, cy, R + 1, '#c8d0e0');
    ctx.drawImage(this.miniCanvas, cx - R, cy - R);
  },

  // small bouncing arrows on every exit, pointing out of the map, so the way onward is easy to see
  drawExitArrows(camX, camY) {
    const m = this.map, bounce = Math.floor(this.t / 15) % 2;
    for (const key of Object.keys(m.warps)) {
      const [x, y] = key.split(',').map(Number);
      const dir = x === 0 ? 'left' : x === m.w - 1 ? 'right' : y === 0 ? 'up' : 'down';
      const [dx, dy] = DIRS[dir];
      const cx = x * TILE - camX + 8 + dx * bounce * 2, cy = y * TILE - camY + 8 + dy * bounce * 2;
      // arrow: a 7px wide triangle pointing in dir, dark outline then white fill
      for (const [col, grow] of [['#283040', 1], ['#ffffff', 0]]) {
        ctx.fillStyle = col;
        for (let i = 0; i <= 3; i++) {
          const half = 3 - i + grow;
          const along = i - 1;   // distance from the arrow's back towards its tip
          if (dx) ctx.fillRect(cx + dx * along, cy - half, 1, half * 2 + 1);
          else ctx.fillRect(cx - half, cy + dy * along, half * 2 + 1, 1);
        }
      }
    }
  },

  // light foam where water meets land (bridges count as water)
  drawFoam(tx, ty, sx, sy) {
    const m = this.map, t = this.t;
    const land = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && !'~#|'.includes(m.rows[y][x]);
    const wave = Math.floor(t / 30) % 2;
    ctx.fillStyle = '#d8f4ff';
    if (land(tx, ty - 1)) for (let i = wave; i < 16; i += 3) ctx.fillRect(sx + i, sy, 2, 1);
    if (land(tx, ty + 1)) for (let i = 1 - wave; i < 16; i += 3) ctx.fillRect(sx + i, sy + 15, 2, 1);
    if (land(tx - 1, ty)) for (let i = wave; i < 16; i += 3) ctx.fillRect(sx, sy + i, 1, 2);
    if (land(tx + 1, ty)) for (let i = 1 - wave; i < 16; i += 3) ctx.fillRect(sx + 15, sy + i, 1, 2);
  },

  // fishing line from the player's hand to a bobbing float on the water
  drawFishing(psx, psy, camX, camY) {
    const f = this.fishing, p = this.player;
    const hand = { down: [11, 10], up: [4, 2], left: [2, 6], right: [13, 6] }[p.dir];
    const hx = psx + hand[0], hy = psy - 4 + hand[1];
    const bob = f.bite ? 3 : Math.round(Math.sin(f.t / 9) * 1.2);
    const bx = f.x * TILE - camX + 8, by = f.y * TILE - camY + 8 + bob;
    ctx.fillStyle = '#e8e8e8';
    const n = Math.max(Math.abs(bx - hx), Math.abs(by - hy));
    for (let i = 0; i <= n; i++) {
      const k = i / n, sag = Math.sin(k * Math.PI) * 4;
      ctx.fillRect(Math.round(hx + (bx - hx) * k), Math.round(hy + (by - hy) * k + sag), 1, 1);
    }
    // rings on the water and the red-white float
    if (f.t % 60 < 30) { ctx.fillStyle = 'rgba(216,244,255,0.8)'; ctx.fillRect(bx - 4, by + 3, 9, 1); }
    ctx.fillStyle = '#e04838'; ctx.fillRect(bx - 1, by - 2, 3, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 1, by, 3, 2);
  },

  // gently falling snow (SNOW MOUNTAIN)
  drawSnowfall() {
    const t = this.t;
    ctx.fillStyle = 'rgba(200,220,255,0.10)';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const speed = 0.35 + (i % 4) * 0.12;
      const x = ((i * 61 + t * 0.18 * (1 + i % 3) + Math.sin(t / 45 + i) * 6) % (W + 10) + W + 10) % (W + 10) - 5;
      const y = ((i * 37 + t * speed) % (H + 10)) - 5;
      ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.95)' : 'rgba(160,182,215,0.85)';   // some greyish flakes so they show on the snow
      const s = i % 6 === 0 ? 2 : 1;
      ctx.fillRect(Math.round(x), Math.round(y), s, s);
    }
  },

  // SPARTA: little flickering flames (n of them, spread over 12 px) with their bottoms at (x, y)
  drawFlames(x, y, seed, n) {
    for (let k = 0; k < n; k++) {
      const fx = Math.round(x + ((seed * 7 + k * 5) % 12)), base = Math.round(y + ((seed + k * 3) % 4));
      const f = Math.floor(this.t / 6 + k * 2 + seed) % 4, h = [7, 10, 8, 11][f];
      const sway = f === 1 ? 1 : f === 3 ? -1 : 0;
      ctx.fillStyle = 'rgba(255,120,20,0.22)';   // warm glow around the flame
      ctx.fillRect(fx - 4, base - h - 1, 9, h + 3);
      ctx.fillStyle = '#c82818';
      ctx.fillRect(fx - 2, base - 4, 5, 4);
      ctx.fillRect(fx - 1, base - h + 3, 3, h - 3);
      ctx.fillRect(fx + sway, base - h, 1, 3);
      ctx.fillStyle = '#ff8a20';
      ctx.fillRect(fx - 1, base - 5, 3, 4);
      ctx.fillRect(fx + (sway > 0 ? 1 : 0), base - h + 3, 1, h - 6);
      ctx.fillStyle = '#ffd848';
      ctx.fillRect(fx, base - 4, 1, 3);
    }
  },

  // SPARTA: a warm, smoky tint and sparks drifting up from the fires
  drawEmbers() {
    const t = this.t;
    ctx.fillStyle = 'rgba(120,30,0,0.13)';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) {
      const speed = 0.3 + (i % 4) * 0.12;
      const x = ((i * 53 + Math.sin(t / 30 + i) * 5) % W + W) % W;
      const y = H + 5 - ((i * 41 + t * speed) % (H + 10));
      ctx.fillStyle = i % 3 === 0 ? '#ffd848' : i % 3 === 1 ? '#ff8a20' : '#d83018';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  },

  // floating glowing specks (HYUJAL METSÄ)
  drawGlow(colors = ['#9fe3ff', '#e3b5ff'], dim = 0.16) {
    if (dim) { ctx.fillStyle = `rgba(30,0,70,${dim})`; ctx.fillRect(0, 0, W, H); }
    const t = this.t;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 53 + t * (0.15 + (i % 3) * 0.08) + Math.sin(t / 70 + i) * 14) % (W + 20) + W + 20) % (W + 20) - 10;
      const y = ((i * 37 - t * (0.1 + (i % 4) * 0.05) + Math.cos(t / 55 + i * 2) * 10) % (H + 20) + H + 20) % (H + 20) - 10;
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t / 30 + i));
      ctx.fillStyle = colors[i % 2];
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (i % 5 === 0) { ctx.globalAlpha *= 0.4; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;
  },

  // ----- DUO LANDS: a shooting star streaks down across the sky every few seconds -----
  drawShootingStars() {
    const PERIOD = 200, FLY = 34;
    for (const off of [0, 97]) {   // two independent streams, so they don't come at a steady beat
      const t = this.t + off, n = Math.floor(t / PERIOD), k = (t % PERIOD) / FLY;
      if (k > 1) continue;
      const x0 = 40 + (n * 89) % (W - 20), y0 = 4 + (n * 37) % 50, len = 70;
      const hx = x0 - k * len, hy = y0 + k * len * 0.45;   // head moves down-left
      for (let i = 0; i < 12; i++) {                       // fading tail behind the head
        ctx.globalAlpha = (1 - i / 12) * (k < 0.85 ? 1 : (1 - k) / 0.15);
        ctx.fillStyle = i < 2 ? '#ffffff' : i < 6 ? '#ffe9a0' : '#9fe3ff';
        ctx.fillRect(Math.round(hx + i * 2), Math.round(hy - i * 0.9), i < 2 ? 2 : 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  },

  // ----- REGI TEMPPELI statues: your creature sprite turned to violet stone, on a pedestal (2 tiles wide) -----
  // Made with blend modes only (no pixel reading), so it also works when the game is opened as a file.
  statueImg(species) {
    this.statueCache = this.statueCache || {};
    if (this.statueCache[species]) return this.statueCache[species];
    const src = IMG[SPECIES[species].sprites.front];
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, 32, 32, 0, 0, 32, 32);
    g.globalCompositeOperation = 'color';           // keep the light and dark of the sprite, take the violet colour
    g.fillStyle = '#9a5ccc'; g.fillRect(0, 0, 32, 32);
    g.globalCompositeOperation = 'multiply';        // darker stone so it stands out from the light floor
    g.fillStyle = '#9468c4'; g.fillRect(0, 0, 32, 32);
    g.globalCompositeOperation = 'destination-in';  // back to the creature's shape
    g.drawImage(src, 0, 0, 32, 32, 0, 0, 32, 32);
    return (this.statueCache[species] = c);
  },

  drawStatue(s, sx, sy) {
    const sp = s.species ? SPECIES[s.species] : null;
    if (s.species && !sp) return;
    // pedestal: 28x10 block in the lower part of the two tiles
    const px = sx + 2, py = sy + 5;
    ctx.fillStyle = '#2a1240'; ctx.fillRect(px, py, 28, 10);
    ctx.fillStyle = '#b48ad4'; ctx.fillRect(px + 1, py + 1, 26, 3);
    ctx.fillStyle = '#6a3a94'; ctx.fillRect(px + 1, py + 4, 26, 5);
    ctx.fillStyle = '#ff9cf2'; ctx.fillRect(px + 1, py + 5, 26, 1);
    ctx.fillStyle = 'rgba(42,18,64,0.35)'; ctx.fillRect(px + 1, py + 10, 26, 2);   // shadow on the floor
    if (s.regi && !game.regisCaught.includes(s.regi)) {   // a regi waits on the pedestal, floating gently in a pink aura
      const rs = SPECIES[s.regi];
      const bob = Math.round(Math.sin(this.t / 30 + s.x) * 1.5);
      const pulse = 0.25 + 0.15 * Math.sin(this.t / 20 + s.x);
      ctx.fillStyle = `rgba(255,156,242,${pulse})`;
      ctx.fillRect(px + 3, py - 30, 22, 30); ctx.fillRect(px + 6, py - 33, 16, 36);
      const feet = 30 - Math.round((rs.feetY || 0) / 2);
      const blink = (this.t + s.x * 37) % 220 < 8;
      drawFrame(IMG[blink ? rs.sprites.blink : rs.sprites.front], 0, 32, 32, sx, py + 1 - feet + bob - 2);
      return;
    }
    if (!sp) {   // empty pedestal: a faint pink glow where a statue will stand some day
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(this.t / 25 + s.x);
      ctx.fillStyle = '#ff9cf2'; ctx.fillRect(px + 8, py + 2, 12, 1);
      ctx.fillStyle = '#ffe0fa'; ctx.fillRect(px + 12, py + 2, 4, 1);
      ctx.globalAlpha = 1;
      return;
    }
    // the creature stands on top (AMPEREEM's feet are on row 30; feetY = how much higher, in 2x pixels)
    const feet = 30 - Math.round((sp.feetY || 0) / 2);
    ctx.drawImage(this.statueImg(s.species), sx, py + 1 - feet);
  },

  // area name that slides in from the top for a moment
  // LEGENDS OLYMPOS: the current task at the top: get your starter, then catch a wild creature and report to the professor
  // LEGENDS OLYMPOS: the third MISSION is done as soon as you are back from the battle where a creature reached level 10
  trainedNow() {
    return game.world === 'olympos' && game.reported && !game.trained && game.view === 'overworld' && !game.locked && bestLevel() >= MISSION_LEVEL;
  },

  *missionTrained() {
    const m = [...game.party, ...game.pc].find(x => x.level >= MISSION_LEVEL);
    game.trained = true;
    yield* flashScreen(1);
    yield* textBox.say(`MISSION COMPLETE! ${m.name} reached level ${m.level}!`);
    game.greatBalls += 3;
    yield* textBox.say(`${PROF_NAME} sent you a reward: you got 3 ${GREAT_NAME}S!`);
    yield* textBox.say(`A new MISSION: beat the ${SPARTAN_NAME} on the road east of the meadow to get into SPARTA!`);
    saveGame.save(true);
  },

  drawMission() {
    const prof = PROF_NAME.replace('PROFESSOR', 'PROF.');
    const text = !game.starterChosen ? `MISSION: GO TO ${PROF_NAME}'S LAB TO GET YOUR STARTER`
      : !game.reported ? `MISSION: GO TO CATCH A WILD CREATURE AND REPORT YOUR FINDINGS TO ${prof}`
      : !game.trained ? `MISSION: TRAIN A CREATURE TO LEVEL ${MISSION_LEVEL} (BEST: LV${bestLevel()})`
      : `MISSION: BEAT THE TRAINER IN FRONT OF SPARTA TO GET IN`;
    const lines = wrapText(text, 164);
    const h = 8 + lines.length * 9;
    drawBox(4, 4, 176, h);
    lines.forEach((l, i) => drawText(ctx, l, 10, 8 + i * 9, i === 0 ? '#c07020' : '#283040'));
  },

  // the starter under the menu cursor in the LABORATORIO, big, with its type; a shiny one sparkles
  drawStarterPreview() {
    const s = this.starterPreview;
    const i = !s.fixed && menuBox.active ? menuBox.active.index : s.pick;
    const id = STARTERS[i], sp = SPECIES[id], shiny = Array.isArray(game.labShinies) && game.labShinies[i];
    if (!sp) return;
    const x = 8, y = 8, w = 104, h = 96;
    drawBox(x, y, w, h);
    const key = (shiny ? 'shiny_' : '') + sp.sprites.front, img = IMG[key];
    const bob = Math.floor(this.t / 20) % 2;
    if (img) ctx.drawImage(img, 0, 0, img.width, img.height, x + w / 2 - 24, y + 8 - bob, 48, 48);
    drawTextCenter(ctx, sp.name, x + w / 2, y + 60, '#283040');
    drawTextCenter(ctx, ['GRASS', 'FIRE', 'WATER'][i], x + w / 2, y + 70, ['#3f9a44', '#e06020', '#3a7ad0'][i]);
    if (shiny) {
      drawTextCenter(ctx, 'SHINY!', x + w / 2, y + 82, '#d0a000');
      if (this.t % 40 < 20) drawText(ctx, '★', x + 10, y + 82, '#f4c020');
    }
  },

  drawBanner() {
    const b = this.banner, w = textWidth(b.text) * 2 + 24;
    const k = b.t < 15 ? b.t / 15 : b.t > 150 ? 1 - (b.t - 150) / 20 : 1;
    const y = Math.round(-30 + 36 * k);
    drawBox(W / 2 - w / 2, y, w, 26);
    drawTextCenter(ctx, b.text, W / 2, y + 6, '#283040', 2);
  },

  // a long SERPENALGE swimming flat on the water (like a surfboard), its body waving; head toward `face` (1 right, -1 left).
  // Colours from your serpenalge.png (or the shiny one). Returns the y of its back under the middle, where the player stands.
  drawSerpentRide(cx, cy, face, shiny) {
    const pal = shiny
      ? { body: '#ce6361', light: '#e8a8a6', dark: '#874342' }
      : { body: '#5a8a5e', light: '#91a392', dark: '#436846' };
    const L = 40, t = this.t;
    const yAt = i => Math.round(cy + Math.sin(i / 5 - t / 9) * 1.6);   // i: 0 = tail ... L = head
    const xAt = i => cx + face * (i - L / 2);
    ctx.fillStyle = 'rgba(216,244,255,0.8)';   // foam where it cuts through the water
    ctx.fillRect(xAt(L) + face * 2 - 1, yAt(L) - 1, 2, 5); ctx.fillRect(xAt(0) - face * 2, yAt(0) + 1, 2, 2);
    for (let i = 0; i <= L; i++) {
      const x = xAt(i), y = yAt(i);
      const th = i < 6 ? 1 + (i >> 1) : 4;   // thin tail, thicker body
      ctx.fillStyle = pal.dark; ctx.fillRect(x, y - th + 2, 1, th + 1);
      ctx.fillStyle = pal.body; ctx.fillRect(x, y - th + 2, 1, th);
      ctx.fillStyle = pal.light; ctx.fillRect(x, y - th + 2, 1, 1);
      if (i % 6 === 3 && i > 6) { ctx.fillStyle = pal.dark; ctx.fillRect(x, y, 1, 1); }   // scale marks
    }
    // head: a bit taller than the body, yellow eye with a black pupil, a small open mouth
    const hx = xAt(L) + face * 1, hy = yAt(L);
    ctx.fillStyle = pal.dark; ctx.fillRect(face > 0 ? hx : hx - 5, hy - 4, 6, 7);
    ctx.fillStyle = pal.body; ctx.fillRect(face > 0 ? hx : hx - 4, hy - 3, 5, 5);
    ctx.fillStyle = pal.light; ctx.fillRect(face > 0 ? hx : hx - 4, hy - 3, 5, 1);
    ctx.fillStyle = '#f0dd70'; ctx.fillRect(hx + face * 2 - (face > 0 ? 0 : 1), hy - 2, 2, 2);
    ctx.fillStyle = '#080808'; ctx.fillRect(hx + face * 3 - (face > 0 ? 0 : 1) - (face > 0 ? 1 : 0), hy - 2, 1, 1);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(face > 0 ? hx + 4 : hx - 5, hy + 1, 2, 1);
    return yAt(L / 2) - 2;
  },

  // OLYMPOS meadow: big autumn trees in random places (fixed for each saved game). You walk under them:
  // they are drawn over the player, and the one you stand under turns see-through.
  drawBigTrees(m, px, py, camX, camY) {
    for (const t of bigTreesFor(m)) {
      const x = (t.x - 1) * TILE - camX, y = (t.y + 1) * TILE - 48 - camY;
      if (x < -48 || x > W || y < -48 || y > H) continue;
      const under = px + 8 > x + camX + 4 && px + 8 < x + camX + 44 && py + 8 > y + camY + 2 && py + 8 < y + camY + 46;
      if (under) ctx.globalAlpha = 0.55;
      ctx.drawImage(IMG.bigTreeOlympos, x, y);
      ctx.globalAlpha = 1;
    }
  },

  drawPlayer(sx, sy, camX, camY) {
    const p = this.player;
    const col = p.moving && p.offset < 8 ? (p.steps % 2 ? 1 : 2) : 0;
    if (p.surfing) {   // riding a SERPENALGE: it lies stretched out on the water and the player stands on its back
      if (p.dir === 'left' || p.dir === 'right') p.surfFace = p.dir;   // the head points the way you last went sideways
      const rider = this.surfRider();
      const mid = this.drawSerpentRide(sx + 8, sy + 13, p.surfFace === 'right' ? 1 : -1, rider && rider.shiny);
      drawFrame(IMG.player, DIR_ROW[p.dir] * 3, 16, 16, sx, mid - 17);
      return;
    }
    // LEGENDS OLYMPOS has its own Greek-looking player (laurel wreath, white tunic, sandals)
    drawFrame(game.world === 'olympos' ? IMG.playerOlympos : IMG.player, DIR_ROW[p.dir] * 3 + col, 16, 16, sx, sy - 4);
    // front leaves of the bush the player stands in
    const px = sx + camX, py = sy + camY;
    const cover = (p.moving && (p.dir === 'left' || p.dir === 'right'))
      ? [[p.tx, p.ty], [p.tx + DIRS[p.dir][0], p.ty]]
      : [[Math.floor((px + 8) / TILE), Math.floor((py + 8) / TILE)]];
    for (const [tx, ty] of cover) {
      if (this.tileAt(tx, ty) === 'B') drawFrame(IMG[this.map.tiles], this.map.autumn ? AUTUMN_FRONT + autumnColor(tx, ty) : BUSH_FRONT, 16, 16, tx * TILE - camX, ty * TILE - camY);
    }
  },
};

// walk through an exit into another map (fade out -> switch -> fade in, then show the area name)
function warpTo(w) {
  game.locked = true;
  game.runner.run((function* () {
    yield* tween(14, k => { game.fade = k; });
    overworld.enterMap(w.to, w.x, w.y, w.dir);
    music.play(overworld.map.music);
    overworld.stepsSinceBattle = 0;
    clearPressed();
    game.locked = false;
    yield* tween(14, k => { game.fade = 1 - k; });
    game.fade = 0;
    saveGame.save();
  })());
}
