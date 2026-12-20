'use strict';
// ============================================================
//  Käyttöliittymä: valikot, HUD, reppu ja askartelu
// ============================================================

const $ = id => document.getElementById(id);
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

const UI = {
  cursor: null, newMode: 'survival', toastT: 0, nameT: 0, dbgT: 0, delArm: null, hearts: {},

  init() {
    this.makeHearts();
    // hotbar
    const hb = $('hotbar');
    hb.innerHTML = Array.from({ length: 9 }, (_, i) => `<div class="slot" id="hb${i}"><img alt=""><span></span></div>`).join('');
    // valikon napit
    $('btn-new').onclick = () => { SFX.init(); SFX.play('click'); this.openNew(); };
    $('btn-back').onclick = () => { SFX.play('click'); this.show('menu'); };
    $('mode-creative').onclick = () => this.setMode('creative');
    $('mode-survival').onclick = () => this.setMode('survival');
    $('new-form').addEventListener('submit', e => { e.preventDefault(); this.createWorld(); });
    $('btn-resume').onclick = () => { SFX.play('click'); G.resume(); };
    $('btn-quit').onclick = () => { SFX.play('click'); G.quitToMenu(); };
    $('btn-respawn').onclick = () => { SFX.play('click'); G.respawn(); };
    $('btn-inv-close').onclick = () => G.closeInv();
    $('btn-help').onclick = () => $('help').classList.toggle('hidden');
    // asetukset
    const S = G.settings;
    const bind = (id, key, fmt) => {
      const el = $(id), out = $(id + '-v');
      el.value = S[key]; out.textContent = fmt(S[key]);
      el.oninput = () => { S[key] = parseFloat(el.value); out.textContent = fmt(S[key]); G.saveSettings(); };
    };
    bind('set-rd', 'rd', v => v + ' lohkoa');
    bind('set-fov', 'fov', v => v + '°');
    bind('set-sens', 'sens', v => v.toFixed(1));
    bind('set-scale', 'scale', v => Math.round(v * 100) + ' %');
    bind('set-vol', 'vol', v => Math.round(v * 100) + ' %');
    // kursorin pino seuraa hiirtä
    document.addEventListener('mousemove', e => { const c = $('cursor-stack'); c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; });
    this.renderWorldList();
    this.show('menu');
    if (!Store.ok) $('store-warn').classList.remove('hidden');
  },
  show(name) {
    for (const s of ['menu', 'newworld', 'loading', 'pause', 'inv', 'dead']) $(s).classList.toggle('hidden', s !== name);
    const inGame = ['hud', 'pause', 'inv', 'dead'].includes(name);
    $('hud').classList.toggle('hidden', !inGame);
    $('gl').classList.toggle('dim', name === 'menu' || name === 'newworld');
    if (name === 'hud' || name === 'pause' || name === 'dead') { this.updateHotbar(); this.updateHealth(); }
  },

  // ---------- maailmalista ----------
  loadWorldList() { try { return JSON.parse(Store.get('mw.worlds') || '[]'); } catch (e) { return []; } },
  saveWorldList(l) { Store.set('mw.worlds', JSON.stringify(l)); },
  renderWorldList() {
    const list = this.loadWorldList().sort((a, b) => (b.last || 0) - (a.last || 0));
    const el = $('world-list');
    if (!list.length) { el.innerHTML = '<p class="empty">Ei vielä maailmoja. Luo ensimmäinen sienimaailmasi!</p>'; return; }
    el.innerHTML = list.map(w => `
      <div class="world">
        <div class="wbadge ${w.mode}">${w.mode === 'creative' ? 'Luova' : 'Selviytyminen'}</div>
        <div class="winfo"><b>${esc(w.name)}</b><small>Siemen ${esc(w.seedText || w.seed)} · ${new Date(w.last || w.created).toLocaleDateString('fi-FI')}</small></div>
        <button class="btn play" data-id="${esc(w.id)}">Pelaa</button>
        <button class="btn del" data-del="${esc(w.id)}" title="Poista maailma">${this.delArm === w.id ? 'Varmasti?' : 'Poista'}</button>
      </div>`).join('');
    el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      SFX.init(); SFX.play('click');
      const w = this.loadWorldList().find(x => x.id === b.dataset.id);
      if (w) G.startWorld(w);
    });
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const id = b.dataset.del;
      if (this.delArm === id) {
        this.saveWorldList(this.loadWorldList().filter(x => x.id !== id));
        Store.del('mw.world.' + id);
        this.delArm = null;
      } else this.delArm = id;
      this.renderWorldList();
    });
  },
  openNew() {
    $('new-name').value = 'Sienimaailma ' + (this.loadWorldList().length + 1);
    $('new-seed').value = '';
    this.setMode(this.newMode);
    this.show('newworld');
    setTimeout(() => $('new-name').focus(), 50);
  },
  setMode(m) {
    this.newMode = m;
    $('mode-creative').classList.toggle('on', m === 'creative');
    $('mode-survival').classList.toggle('on', m === 'survival');
  },
  createWorld() {
    const name = $('new-name').value.trim() || 'Sienimaailma';
    const st = $('new-seed').value.trim();
    let seed;
    if (!st) seed = (Math.random() * 2147483647) | 0;
    else if (/^-?\d+$/.test(st)) seed = parseInt(st, 10) | 0;
    else seed = strHash(st);
    const w = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, seed, seedText: st || String(seed), mode: this.newMode, created: Date.now(), last: Date.now() };
    const l = this.loadWorldList(); l.push(w); this.saveWorldList(l);
    SFX.init(); SFX.play('click');
    G.startWorld(w);
  },
  menuFrame(dt) { },
  setLoading(p) {
    $('load-bar').style.width = Math.round(p * 100) + '%';
  },

  // ---------- HUD ----------
  makeHearts() {
    const pat = ['.XX.XX..', 'XXXXXXX.', 'XXXXXXX.', '.XXXXX..', '..XXX...', '...X....'];
    const mk = (kind) => {
      const c = document.createElement('canvas'); c.width = 9; c.height = 8;
      const g = c.getContext('2d');
      for (let y = -1; y <= 6; y++) for (let x = -1; x <= 8; x++) {
        const at = (xx, yy) => yy >= 0 && yy < 6 && xx >= 0 && xx < 8 && pat[yy][xx] === 'X';
        if (at(x, y)) {
          let col = kind === 'empty' ? '#3a1d22' : (kind === 'half' && x > 3) ? '#3a1d22' : '#e8323c';
          if (kind !== 'empty' && !(kind === 'half' && x > 3) && ((y === 1 && (x === 1 || x === 2)) || (y === 2 && x === 1))) col = '#ff9aa2';
          g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1);
        } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { g.fillStyle = '#140608'; g.fillRect(x + 1, y + 1, 1, 1); }
      }
      return c.toDataURL();
    };
    this.hearts = { full: mk('full'), half: mk('half'), empty: mk('empty') };
    $('hearts').innerHTML = Array.from({ length: 10 }, () => '<img alt="">').join('');
  },
  updateHealth() {
    if (!G.player) return;
    const show = G.mode === 'survival';
    $('hearts').classList.toggle('hidden', !show);
    $('mode-tag').textContent = G.mode === 'creative' ? 'Luova' : '';
    if (!show) return;
    const hp = Math.max(0, G.player.hp);
    $('hearts').querySelectorAll('img').forEach((im, i) => { const v = hp - i * 2; im.src = v >= 2 ? this.hearts.full : v === 1 ? this.hearts.half : this.hearts.empty; });
    $('hearts').classList.toggle('low', hp <= 6);
  },
  updateHotbar() {
    if (!G.player) return;
    const inv = G.player.inv;
    for (let i = 0; i < 9; i++) {
      const el = $('hb' + i), s = inv[i];
      el.classList.toggle('sel', i === G.player.sel);
      const im = el.querySelector('img'), sp = el.querySelector('span');
      if (s) { im.src = ICONS[s.id]; im.style.visibility = 'visible'; sp.textContent = s.n > 1 ? s.n : ''; }
      else { im.style.visibility = 'hidden'; sp.textContent = ''; }
    }
    const s = inv[G.player.sel], name = s ? itemDef(s.id).name : '';
    if (name !== this.lastName) { this.lastName = name; $('itemname').textContent = name; this.nameT = 2.2; }
  },
  toast(msg, secs) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show'); this.toastT = secs || 3.2;
  },
  hurt() { const el = $('hurt'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); },
  hudFrame(dt) {
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) $('toast').classList.remove('show'); }
    if (this.nameT > 0) { this.nameT -= dt; $('itemname').style.opacity = Math.min(1, this.nameT); }
    const p = G.player; if (!p) return;
    // ratsastuksen hyppylataus
    const cb = $('charge');
    if (p.riding) { cb.classList.remove('hidden'); $('charge-fill').style.width = Math.round(p.riding.charge * 100) + '%'; }
    else cb.classList.add('hidden');
    // katsottu olento
    const te = G.targetEnt, tl = $('target');
    if (te) {
      let s = te.def.name;
      if (te.type === 'hopper') s += te.tamed ? (te.sitting ? ' · odottaa' : ' · kesy') : ' · villi';
      if (te.def.hostile) s += ' · ' + Math.max(0, Math.ceil(te.hp)) + '/' + te.def.hp;
      tl.textContent = s; tl.classList.remove('hidden');
    } else tl.classList.add('hidden');
    $('xhair').classList.toggle('hidden', G.camMode !== 0);
    // virhetiedot
    this.dbgT -= dt;
    const dbg = $('debug');
    if (G.debug) {
      if (this.dbgT <= 0) {
        this.dbgT = 0.25;
        const bio = BIOME_NAMES[G.gen.biome(Math.floor(p.x), Math.floor(p.z))];
        const tday = (G.worldTime / DAYLEN) % 1, hh = Math.floor((tday * 24 + 6) % 24), mm = Math.floor(((tday * 24 + 6) % 1) * 60);
        dbg.textContent = `Mushroom Wonderlands  ${Math.round(G.fps)} fps\nXYZ ${p.x.toFixed(1)} / ${p.y.toFixed(1)} / ${p.z.toFixed(1)}\nBiomi: ${bio}\nKello ${hh}:${String(mm).padStart(2, '0')}\nLohkoja ${G.world.chunks.size} (piirretty ${R.drawnChunks})\nOlentoja ${G.mobs.length}\nSiemen ${G.meta.seedText}`;
      }
      dbg.classList.remove('hidden');
    } else dbg.classList.add('hidden');
  },

  // ---------- reppu ----------
  openInventory() {
    this.cursor = null;
    this.show('inv');
    const creative = G.mode === 'creative';
    $('inv-title').textContent = creative ? 'Luovan tilan palikat' : 'Reppu';
    $('creative-pal').classList.toggle('hidden', !creative);
    $('inv-main').classList.toggle('hidden', creative);
    if (creative) {
      const all = [...BLOCKS, ...ITEMS].filter(d => d && d.creative !== false);
      $('creative-pal').innerHTML = all.map(d => `<div class="slot" data-pal="${d.id}" title="${esc(d.name)}"><img src="${ICONS[d.id]}" alt=""></div>`).join('');
      $('creative-pal').querySelectorAll('[data-pal]').forEach(el => el.onmousedown = e => {
        e.preventDefault();
        if (this.cursor) this.cursor = null;
        else { const id = +el.dataset.pal; this.cursor = { id, n: e.shiftKey ? 1 : itemDef(id).stack }; }
        SFX.play('click'); this.renderInv();
      });
    }
    this.renderInv();
  },
  closeInventory() {
    if (this.cursor) { if (G.mode === 'survival') G.giveItem(this.cursor.id, this.cursor.n); this.cursor = null; }
    $('cursor-stack').innerHTML = '';
    $('help').classList.add('hidden');
    this.updateHotbar();
  },
  slotHtml(s, i) { return `<div class="slot" data-slot="${i}">${s ? `<img src="${ICONS[s.id]}" alt=""><span>${s.n > 1 ? s.n : ''}</span>` : ''}</div>`; },
  renderInv() {
    const inv = G.player.inv;
    $('inv-main').innerHTML = inv.slice(9, 36).map((s, i) => this.slotHtml(s, i + 9)).join('');
    $('inv-hot').innerHTML = inv.slice(0, 9).map((s, i) => this.slotHtml(s, i)).join('');
    document.querySelectorAll('#inv [data-slot]').forEach(el => {
      el.onmousedown = e => { e.preventDefault(); this.clickSlot(+el.dataset.slot, e.button, e.shiftKey); };
      el.oncontextmenu = e => e.preventDefault();
      const s = inv[+el.dataset.slot]; if (s) el.title = itemDef(s.id).name;
    });
    // askartelu
    const rec = $('recipes');
    rec.innerHTML = RECIPES.map((r, i) => {
      const ok = G.canCraft(r);
      const ing = r.ing.map(([ids, n]) => `<span class="ing"><img src="${ICONS[ids[0]]}" alt="">${n}</span>`).join('');
      return `<button class="recipe ${ok ? '' : 'no'}" data-r="${i}" title="${esc(itemDef(r.out).name)}"><img src="${ICONS[r.out]}" alt=""><span class="rname">${esc(itemDef(r.out).name)}${r.n > 1 ? ' ×' + r.n : ''}</span><span class="ings">${ing}</span></button>`;
    }).join('');
    rec.querySelectorAll('[data-r]').forEach(b => b.onclick = e => {
      const r = RECIPES[+b.dataset.r];
      if (G.craft(r)) { if (e.shiftKey) while (G.canCraft(r) && G.mode !== 'creative') G.craft(r); }
      else SFX.play('nope');
      this.renderInv(); this.updateHotbar();
    });
    const cs = $('cursor-stack');
    cs.innerHTML = this.cursor ? `<img src="${ICONS[this.cursor.id]}" alt=""><span>${this.cursor.n > 1 ? this.cursor.n : ''}</span>` : '';
  },
  clickSlot(i, button, shift) {
    const inv = G.player.inv, s = inv[i], c = this.cursor;
    if (shift && s && !c) {
      const range = i < 9 ? [9, 36] : [0, 9];
      let n = s.n; const max = itemDef(s.id).stack;
      for (let k = range[0]; k < range[1] && n > 0; k++) { const t = inv[k]; if (t && t.id === s.id && t.n < max) { const a = Math.min(n, max - t.n); t.n += a; n -= a; } }
      for (let k = range[0]; k < range[1] && n > 0; k++) if (!inv[k]) { inv[k] = { id: s.id, n }; n = 0; }
      if (n > 0) s.n = n; else inv[i] = null;
    } else if (button === 0) {
      if (!c) { this.cursor = s; inv[i] = null; }
      else if (!s) { inv[i] = c; this.cursor = null; }
      else if (s.id === c.id) { const max = itemDef(s.id).stack; const a = Math.min(c.n, max - s.n); s.n += a; c.n -= a; if (c.n <= 0) this.cursor = null; }
      else { inv[i] = c; this.cursor = s; }
    } else if (button === 2) {
      if (!c && s) { const h = Math.ceil(s.n / 2); this.cursor = { id: s.id, n: h }; s.n -= h; if (s.n <= 0) inv[i] = null; }
      else if (c && (!s || (s.id === c.id && s.n < itemDef(s.id).stack))) {
        if (!s) inv[i] = { id: c.id, n: 1 }; else s.n++;
        c.n--; if (c.n <= 0) this.cursor = null;
      }
    }
    SFX.play('click');
    this.renderInv(); this.updateHotbar();
  },
};
