// ---------- Core: screen, assets, input, scripts, UI helpers ----------
const W = 240, H = 160, TILE = 16;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// the screen has twice the pixels of the game grid (W x H): everything is drawn 2x, so big creature pictures can be shown at half size without losing any pixels
const SHARP = 2;
canvas.width = W * SHARP; canvas.height = H * SHARP;

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.max(1, Math.floor(Math.min(innerWidth * dpr / W, (innerHeight - 70) * dpr / H)));
  canvas.style.width = (W * s / dpr) + 'px';
  canvas.style.height = (H * s / dpr) + 'px';
}
addEventListener('resize', fitCanvas);
fitCanvas();

// ---------- Assets (edit these PNGs in Photoshop, then reload the page) ----------
const SPRITES = {
  amperite: 'moi 1st evo.png',            // 32x32 AMPERITE front (your original)
  amperiteBlink: 'sprites/amperite_blink.png',
  amperiteHurt: 'sprites/amperite_hurt.png',
  amperiteAttack: 'sprites/amperite_attack.png',
  amperiteBack: 'sprites/amperite_back.png',
  amperiteBackAttack: 'sprites/amperite_back_attack.png',
  electroball: 'sprites/electroball.png', // 2 frames 16x16
  zubug: 'zubug.png',                     // 32x32 ZUBUG front (your original)
  zubugBlink: 'sprites/zubug_blink.png',
  zubugHurt: 'sprites/zubug_hurt.png',
  zubugAttack: 'sprites/zubug_attack.png',
  zubugBack: 'sprites/zubug_back.png',
  zubugBackAttack: 'sprites/zubug_back_attack.png',
  golbug: 'golbug.png',                   // 32x32 GOLBUG front (your original)
  golbugBlink: 'sprites/golbug_blink.png',
  golbugHurt: 'sprites/golbug_hurt.png',
  golbugAttack: 'sprites/golbug_attack.png',
  golbugBack: 'sprites/golbug_back.png',
  golbugBackAttack: 'sprites/golbug_back_attack.png',
  squishroom: 'squishroom.png',           // 32x32 SQUISHROOM front (your original)
  squishroomBlink: 'sprites/squishroom_blink.png',
  squishroomHurt: 'sprites/squishroom_hurt.png',
  squishroomAttack: 'sprites/squishroom_attack.png',
  squishroomBack: 'sprites/squishroom_back.png',
  squishroomBackAttack: 'sprites/squishroom_back_attack.png',
  plataduck: 'plataduck.png',             // 80x80 PLATADUCK (your own picture)
  pladuckus: 'pladuckus.png',             // 80x80 PLADUCKUS
  megapladuckus: 'mega pladuckus.png',    // 80x80 MEGA PLADUCKUS
  megarasuitter: 'mega rasuitter.png',    // 80x80 MEGA RASUITTER
  megajinglock: 'mega jinglock.png',      // MEGA JINGLOCK: draw this picture (until then the normal JINGLOCK is shown)
  moustie: 'moustie.png',                 // 80x80 MOUSTIE (your own picture)
  rasuitter: 'rasuitter.png',             // 80x80 RASUITTER (your own picture)
  jinglock: 'jinglock.png',                   // 80x80 JINGLOCK (your own picture), the key creature from the LAB
  duckonda: 'duckonda.png',               // 32x32 DUCKONDA front (your original, starter only)
  duckondaBlink: 'sprites/duckonda_blink.png',
  duckondaHurt: 'sprites/duckonda_hurt.png',
  duckondaAttack: 'sprites/duckonda_attack.png',
  duckondaBack: 'sprites/duckonda_back.png',
  duckondaBackAttack: 'sprites/duckonda_back_attack.png',
  shroocid: 'shroocid.png',              // 32x32 SHROOCID front (your original)
  shroocidBlink: 'sprites/shroocid_blink.png',
  shroocidHurt: 'sprites/shroocid_hurt.png',
  shroocidAttack: 'sprites/shroocid_attack.png',
  shroocidBack: 'sprites/shroocid_back.png',
  shroocidBackAttack: 'sprites/shroocid_back_attack.png',
  web: 'sprites/web.png',               // 32x32 STICKY WEB
  slash: 'sprites/slash.png',             // 32x32 AIR SLASH crescent
  tilesSea: 'sprites/tiles_sea.png',      // SAARIMERI tiles (13-14 water, 15-16 bridges, 11-12 palms)
  kiosk: 'sprites/kiosk.png',             // 48x32 beach kiosk
  greatBall: 'sprites/great_ball.png',    // 3 frames 16x16 GREAT PALLO
  ultraBall: 'sprites/ultra_ball.png',    // 3 frames 16x16 ULTRA PALLO
  tilesSpace: 'sprites/tiles_space.png',  // MADONREIKÄ tiles (11 rock edge over space, 12 open space)
  tilesDuo: 'sprites/tiles_duo.png',      // DUO LANDS tiles (1 plowed soil, 6 wheat, 10 wheat front, 11 field edge, 12 night sky)
  tilesGrave: 'sprites/tiles_grave.png',  // HAUTAUSMAA tiles (11-12 dead trees, 13-14 gravestones, 15-19 iron fence)
  graveRustle: 'sprites/grave_rustle.png', // 3 frames: dead bush shaking
  church: 'sprites/church.png',           // 80x112 HAUTAUSMAA church (footprint 5x4 tiles, steeple 3 tiles higher)
  duoRustle: 'sprites/duo_rustle.png',    // 3 frames: wheat swaying
  wormhole: 'sprites/wormhole.png',      // 4 frames 32x32 swirling WORMHOLE
  regiShard: 'sprites/regi_shard.png',   // 2 frames 16x16 REGI SHARD lying on the ground
  wormkeeper: 'sprites/wormkeeper.png',  // MADONREIÄN VARTIJA (player sheet re-coloured)
  tmcollector: 'sprites/tmcollector.png', // TM-KERÄILIJÄ in VEYLORAN KYLÄ (player sheet re-coloured)
  priest: 'sprites/priest.png',           // KIRKKOHERRA at the HAUTAUSMAA church (player sheet re-coloured)
  tmEmpty: 'sprites/tm_empty.png',       // 16x16 TYHJÄ TM disc
  tmFalseSwipe: 'sprites/tm_false_swipe.png', // 16x16 FALSE SWIPE TM disc
  masterBall: 'sprites/master_ball.png',  // 3 frames 16x16 MASTER PALLO
  hummirdSmall: 'sprites/hummird_small.png', // 2 frames 16x16: HUMMIRD sitting on a palm
  center: 'sprites/center.png',          // 48x48 healing center building (HOITOLA)
  ball: 'sprites/ball.png',               // 3 frames 16x16 catch ball (upright, tilt L, tilt R)
  moi: 'moi.png',                         // 32x32 AMPEREEM front (your original)
  titleArt: 'kuvaaa.png',                 // 160x80 MEGA MINES title screen picture (your original)
  moiBlink: 'sprites/moi_blink.png',      // 32x32 front, eyes closed
  moiHurt: 'sprites/moi_hurt.png',        // 32x32 front, > < face
  moiAttack: 'sprites/moi_attack.png',    // 32x32 front, charging
  moiBack: 'sprites/moi_back.png',        // 32x32 back (player side)
  moiBackAttack: 'sprites/moi_back_attack.png',
  player: 'sprites/player.png',           // 16x16 frames, 3 cols x 4 rows (down, up, left, right)
  playerOlympos: 'sprites/player_olympos.png', // LEGENDS OLYMPOS player (Greek look), same layout as player.png
  professor: 'sprites/professor.png',     // PROFESSORI KOIVU (LEGENDS OLYMPOS LABORATORIO), same layout as player.png
  spartanTrainer: 'sprites/spartan_trainer.png', // the SPARTAN TRAINER guarding the road to SPARTA (bronze helmet, red crest), same layout as player.png
  tilesSparta: 'sprites/tiles_sparta.png',     // SPARTA: ash ground, broken flagstones, embers (3-4), sign (9), burnt trees (11-12)
  ruinsSparta: 'sprites/ruins_sparta.png',     // SPARTA: three burnt-out stone houses, 48x48 each (U blocks)
  lab: 'sprites/lab.png',                 // 64x48 LABORATORIO building on the OLYMPOS meadow
  tilesLab: 'sprites/tiles_lab.png',      // LABORATORIO inside tiles (floor, mat, plant, machines, whiteboard, walls, table with a ball)
  trainerBack: 'sprites/trainer_back.png',// 32x32
  trainerBackOlympos: 'sprites/trainer_back_olympos.png',   // 32x32 OLYMPOS battle picture: the Greek player from behind (curls, laurel wreath, white tunic)
  tiles: 'sprites/tiles.png',             // 16x16 tiles in one row
  tilesOlympos: 'sprites/tiles_olympos.png',      // OLYMPOS meadow tiles: tiles.png with orange grass
  centerOlympos: 'sprites/center_olympos.png',    // OLYMPOS HOITOLA: center.png with orange grass at its foot
  bigTreeOlympos: 'sprites/big_tree_olympos.png',  // 48x48 big autumn tree on the OLYMPOS meadow (you walk under it)
  bushRustle: 'sprites/bush_rustle.png',  // 3 frames 16x16
  bushRustleOlympos: 'sprites/bush_rustle_olympos.png',   // OLYMPOS: 3 frames each for yellow, red and orange bushes
  tilesHyujal: 'sprites/tiles_hyujal.png',        // HYUJAL METSÄ tiles (same order as tiles.png)
  bushRustleHyujal: 'sprites/bush_rustle_hyujal.png',
  tilesSnow: 'sprites/tiles_snow.png',            // SNOW MOUNTAIN tiles (same order as tiles.png)
  bushRustleSnow: 'sprites/bush_rustle_snow.png',
  tilesFarm: 'sprites/tiles_farm.png',            // MAATILA tiles (6 corn, 10 corn front, 7-8 hay, 15-19 fence pieces)
  cornRustle: 'sprites/corn_rustle.png',          // 3 frames: corn shaking when walked through
  barn: 'sprites/barn.png',                       // 64x64 red barn (4x3 tiles + roof)
  cow: 'sprites/cow.png',                         // 16x16 cow: right idle, right eating, left idle, left eating
  tilesMine: 'sprites/tiles_mine.png',              // MEGA MINES: cave floor, rails, crystals and rock walls
  tilesPebble: 'sprites/tiles_pebble.png',          // PEBBLE TOWN: grey gravel, path, grass tufts and boulders
  tilesTown: 'sprites/tiles_town.png',            // VEYLORAN KYLÄ tiles (tiles.png + water 13-14 + fence pieces 15-19)
  houses: 'sprites/houses.png',                  // 5 houses 48x48 (red, blue, green, orange, purple roof)
  tilesTemple: 'sprites/tiles_temple.png',        // TEMPLE tiles (floor, carpet, runes, braziers, tablet, walls)
  thunderbolt: 'sprites/thunderbolt.png', // 3 frames 16x32
  spark: 'sprites/spark.png',             // 3 frames 32x32
  hit: 'sprites/hit.png',                 // 2 frames 32x32
};
// DOSOLO family: your files (some have their own names) + sprites/<key>_blink.png ... _back_attack.png
const DUO_FILES = {
  dosolo: 'dosolo.png', psyduo: 'psyduo.png', candyo: 'candyo.png',
  balduo: 'balduo.png', greatbalduo: 'great bolduo.png', ultrabalduo: 'ultra bolduo.png', masterbalduo: 'master balduo.png',
  moonbalduo: 'moon balduo.png', safaribalduo: 'safari balduo.png', luxurybalduo: 'luxury balduo.png',
  octoteal: 'octoteal.png', tentatealind: 'tentatealind.png',
  gravey: 'gravey.png', gravender: 'gravender.png',
  megagravender: 'mega gravender.png',
};
for (const [k, file] of Object.entries(DUO_FILES)) {
  SPRITES[k] = file;
  for (const [suffix, name] of [['Blink', 'blink'], ['Hurt', 'hurt'], ['Attack', 'attack'], ['Back', 'back'], ['BackAttack', 'back_attack']]) {
    SPRITES[k + suffix] = `sprites/${k}_${name}.png`;
  }
}
// ULTRA PEDOT: your "<name> ultra beast.png" files + sprites/<name>_blink.png ... _back_attack.png
for (const k of ['virtuleast', 'droison', 'golbuzz', 'algishiod', 'amperitie', 'dristiel']) {
  SPRITES[k] = k + ' ultra beast.png';
  for (const [suffix, name] of [['Blink', 'blink'], ['Hurt', 'hurt'], ['Attack', 'attack'], ['Back', 'back'], ['BackAttack', 'back_attack']]) {
    SPRITES[k + suffix] = `sprites/${k}_${name}.png`;
  }
}
// Creatures whose files follow the plain pattern: <name>.png + sprites/<name>_blink.png ... _back_attack.png
for (const k of ['psistiel', 'algish', 'serpenalge', 'moonorg', 'binchulin', 'overchill', 'underchill', 'hummird', 'hummirding', 'psiduocipe', 'regiacid', 'regipsy', 'regismile', 'eyevil', 'eyebaldon', 'siniramen', 'poltearamen', 'quackobra', 'coril', 'cornechaun', 'corneliva', 'scarghost']) {
  SPRITES[k] = k + '.png';
  for (const [suffix, name] of [['Blink', 'blink'], ['Hurt', 'hurt'], ['Attack', 'attack'], ['Back', 'back'], ['BackAttack', 'back_attack']]) {
    SPRITES[k + suffix] = `sprites/${k}_${name}.png`;
  }
}

// LEGENDS OLYMPOS starters (48x48): clean copies of your "<name> olympos.png" drawings + frames, normal and shiny,
// all in sprites/: <name>.png, <name>_blink.png ... and shiny_<name>.png, shiny_<name>_blink.png ...
const OLYMPOS_MONS = ['deter', 'deterem', 'demeder', 'hephig', 'hestos', 'hephistos', 'poscher', 'podoscher', 'poseigon', 'wormoll', 'cadoom', 'beares', 'aposllug', 'appolasug', 'spardude', 'kingiler', 'kinglem'];
for (const k of OLYMPOS_MONS) {
  for (const pre of ['', 'shiny_']) {
    SPRITES[pre + k] = `sprites/${pre}${k}.png`;
    for (const [suffix, name] of [['Blink', 'blink'], ['Hurt', 'hurt'], ['Attack', 'attack'], ['Back', 'back'], ['BackAttack', 'back_attack']]) {
      SPRITES[pre + k + suffix] = `sprites/${pre}${k}_${name}.png`;
    }
  }
}

// Shiny forms (your "kiiltävä ..." files) + their animation frames: key = 'shiny_' + normal key
const SHINY_FILES = {
  psistiel: 'kiiltävä psistiel.png', algish: 'kiiltävä algish.png', serpenalge: 'kiiltävä serpenalge.png', moonorg: 'kiiltävä moonorg.png',
  binchulin: 'kiiltävä binchulin.png', overchill: 'kiiltävä overchill.png', underchill: 'kiiltävä undechill.png',
  hummird: 'kiiltävä hummird.png', hummirding: 'kiiltävä hummirding.png', psiduocipe: 'kiiltävä psiduocipe.png', eyevil: 'kiiltävä eyevil.png', eyebaldon: 'kiiltävä eyebaldon.png',
  siniramen: 'kiiltävä siniramen.png', poltearamen: 'kiiltävä poltearamen.png', quackobra: 'quackobra kiiltävä.png',
  coril: 'kiiltävä coril.png', cornechaun: 'kiiltävä cornechaun.png', corneliva: 'kiiltävä corneliva.png', scarghost: 'kiiltävä scarghost.png',
  regiacid: 'regiaci kiiltävä (vain admin panelilla).png', regipsy: 'regipsy kiiltävä (vain admin panelilla).png', regismile: 'regismile kiiltävä (vain admin panelilla).png',
  moi: 'kiiltävä ampereem.png', amperite: 'kiiltävä amperite.png', zubug: 'kiiltävä zubug.png',
  golbug: 'kiiltävä golbug.png', squishroom: 'kiiltävä squishroom.png', shroocid: 'kiiltävä shroocid.png',
  duckonda: 'duckonda kiiltävä.png', jinglock: 'kiiltävä jinglock.png', moustie: 'kiiltävä moustie.png', rasuitter: 'kiiltävä rasuitter.png', megarasuitter: 'kiiltävä mega rasuitter.png',
  plataduck: 'kiiltävä plataduck.png', pladuckus: 'pladuckus kiiltävä.png', megapladuckus: 'kiiltävä mega pladuckos.png', megajinglock: 'kiiltävä mega jinglock.png',
  virtuleast: 'virtuleast kiiltävä.png', droison: 'droison kiiltävä.png', golbuzz: 'golbuzz kiiltävä.png',
  algishiod: 'algishiod kiiltävä.png', amperitie: 'amperitie kiiltävä.png', dristiel: 'dristiel kiiltävä.png',
  dosolo: 'kiiltävä dosolo.png',
  // PSYDUO and CANDYO: your shinies with the yellow sparkles added (made by the game's sprite script)
  psyduo: 'sprites/shiny_psyduo.png', candyo: 'sprites/shiny_candyo.png',
  // the BALDUO shinies are made by the game's sprite script (each ball form its own colours, with your yellow sparkles)
  balduo: 'sprites/shiny_balduo.png', greatbalduo: 'sprites/shiny_greatbalduo.png', ultrabalduo: 'sprites/shiny_ultrabalduo.png',
  masterbalduo: 'sprites/shiny_masterbalduo.png', moonbalduo: 'sprites/shiny_moonbalduo.png', safaribalduo: 'sprites/shiny_safaribalduo.png',
  luxurybalduo: 'sprites/shiny_luxurybalduo.png',
  // OCTOTEAL line: shinies made by the game's sprite script (teal turned pink, with your yellow sparkles)
  octoteal: 'sprites/shiny_octoteal.png', tentatealind: 'sprites/shiny_tentatealind.png',
  gravey: 'gravey kiiltävä.png', gravender: 'kiiltävä gravender.png',
  megagravender: 'kiiltävä mega gravender.png',   // only your own shiny GRAVENDER mega evolved; the boss is never shiny
};
for (const [k, file] of Object.entries(SHINY_FILES)) {
  SPRITES['shiny_' + k] = file;
  for (const [suffix, name] of [['Blink', 'blink'], ['Hurt', 'hurt'], ['Attack', 'attack'], ['Back', 'back'], ['BackAttack', 'back_attack']]) {
    SPRITES['shiny_' + k + suffix] = `sprites/shiny_${k}_${name}.png`;
  }
}

const IMG = {};

function loadAssets() {
  return Promise.all(Object.entries(SPRITES).map(([key, src]) => new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => { IMG[key] = im; resolve(); };
    // a removed picture (the creature pictures were taken out): use an empty one so the game still starts
    im.onerror = () => { const c = document.createElement('canvas'); c.width = c.height = 32; c.missing = true; IMG[key] = c; resolve(); };
    im.src = src + (window.GAME_VERSION ? '?v=' + window.GAME_VERSION : '');   // new pictures load right after an update
  })));
}

// White silhouette of a sprite (used by the evolution animation)
const WHITE = {};
function makeWhite(key) {
  if (WHITE[key]) return WHITE[key];
  const c = document.createElement('canvas');
  c.width = IMG[key].width; c.height = IMG[key].height;
  const g = c.getContext('2d');
  g.drawImage(IMG[key], 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  return (WHITE[key] = c);
}

// Draw frame `i` of a sheet laid out in columns of fw x fh.
function drawFrame(img, i, fw, fh, x, y, scale = 1, cols = 0) {
  const per = cols || Math.floor(img.width / fw);
  const sx = (i % per) * fw, sy = Math.floor(i / per) * fh;
  ctx.drawImage(img, sx, sy, fw, fh, Math.round(x), Math.round(y), fw * scale, fh * scale);
}

// ---------- Input ----------
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Enter: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyF: 'f',
};
const held = {}, pressed = {};
const dirStack = [];
let tapDir = null;   // a direction tapped this frame (even if already released)
addEventListener('keydown', e => {
  if (window.adminOpen || window.invOpen || window.pcOpen || window.nameOpen || window.dexOpen) return;   // a panel (admin / reppu / PC / name / KOKOELMA) is open
  const k = KEYMAP[e.code];
  if (!k) return;
  e.preventDefault();
  if (!held[k]) {
    pressed[k] = true;
    if (k in DIRS) {
      const i = dirStack.indexOf(k);
      if (i >= 0) dirStack.splice(i, 1);
      dirStack.push(k);
      tapDir = k;
    }
  }
  held[k] = true;
});
addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (!k) return;
  held[k] = false;
  const i = dirStack.indexOf(k);
  if (i >= 0) dirStack.splice(i, 1);
});
addEventListener('blur', () => { for (const k in held) held[k] = false; dirStack.length = 0; });

function heldDir() { return dirStack.length ? dirStack[dirStack.length - 1] : tapDir; }
function take(k) { if (pressed[k]) { pressed[k] = false; return true; } return false; }
function clearPressed() { for (const k in pressed) pressed[k] = false; tapDir = null; }

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// ---------- Scripts: generators that run one step per frame ----------
class Runner {
  constructor() { this.tasks = []; }
  run(gen) { this.tasks.push(gen); return gen; }
  update() { this.tasks = this.tasks.filter(t => !t.next().done); }
  get busy() { return this.tasks.length > 0; }
}
function* wait(frames) { for (let i = 0; i < frames; i++) yield; }
function* tween(frames, fn) { for (let i = 1; i <= frames; i++) { fn(i / frames); yield; } }
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ---------- Drawing helpers ----------
function fillEllipse(cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const hw = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
    ctx.fillRect(cx - hw, cy + dy, hw * 2, 1);
  }
}

function drawBox(x, y, w, h, fill = '#f8f8f0') {
  ctx.fillStyle = '#283040';
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = '#c8d0e0';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
}

function hpColor(frac) { return frac > 0.5 ? '#48c050' : frac > 0.2 ? '#e8b830' : '#e04838'; }

function drawBar(x, y, w, frac, color) {
  ctx.fillStyle = '#283040';
  ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = '#586070';
  ctx.fillRect(x, y, w, 3);
  const fw = Math.max(0, Math.min(w, Math.ceil(w * frac)));
  ctx.fillStyle = color;
  ctx.fillRect(x, y, fw, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, fw, 1);
}

// ---------- Pop-up list menu ----------
const menuBox = {
  active: null,
  // returns the chosen index, or -1 if cancelled with X
  *choose(options, x, y, w) {
    const m = { options, index: 0, x, y, w };
    this.active = m;
    while (true) {
      if (take('up')) m.index = (m.index + options.length - 1) % options.length;
      if (take('down')) m.index = (m.index + 1) % options.length;
      if (take('a')) { this.active = null; return m.index; }
      if (take('b')) { this.active = null; return -1; }
      yield;
    }
  },
  draw() {
    const m = this.active;
    if (!m) return;
    drawBox(m.x, m.y, m.w, 10 + m.options.length * 12);
    m.options.forEach((s, i) => drawText(ctx, s, m.x + 16, m.y + 6 + i * 12));
    drawText(ctx, '►', m.x + 6, m.y + 6 + m.index * 12, '#e04838');
  },
};

// ---------- Text box (bottom of the screen) ----------
const textBox = {
  lines: [], chars: 0, total: 0, waiting: false, visible: false, blink: 0, x: 0, w: W,
  *say(text, opts = {}) {
    const auto = opts.auto || 0;          // >0: continue by itself after N frames
    this.x = opts.x || 0; this.w = opts.w || W;
    const lines = wrapText(text, this.w - 20);
    this.visible = true;
    for (let p = 0; p < lines.length; p += 2) {
      this.lines = lines.slice(p, p + 2);
      this.total = this.lines.join('').length;
      this.chars = 0;
      this.waiting = false;
      while (this.chars < this.total) {
        if (take('a')) this.chars = this.total;
        else this.chars += held.a ? 2 : 1;
        yield;
      }
      if (auto && p + 2 >= lines.length) { yield* wait(auto); break; }
      this.waiting = true;
      while (!take('a')) yield;
      this.waiting = false;
    }
    if (!opts.keep) this.visible = false;
  },
  // show text instantly and keep it up (e.g. as a prompt next to a menu)
  show(text, x = 0, w = W) {
    this.visible = true; this.x = x; this.w = w;
    this.lines = wrapText(text, w - 20).slice(0, 2); this.chars = 999; this.waiting = false;
  },
  hide() { this.visible = false; this.lines = []; },
  draw() {
    if (!this.visible) return;
    drawBox(this.x, 112, this.w, 48);
    let left = this.chars;
    this.lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length;
      drawText(ctx, part, this.x + 10, 121 + i * 16);
    });
    this.blink++;
    if (this.waiting && (this.blink >> 4) % 2 === 0) drawText(ctx, '▼', this.x + this.w - 14, 147, '#e04838');
  },
};
