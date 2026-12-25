// ---------- Reppu (inventory): balls and the team, from the button under the game ----------
// Shows only the team, not the creatures stored in the PC.
window.invOpen = false;

const inventory = {
  el: null,

  open() {
    if (typeof checkMegaTimers === 'function') checkMegaTimers();   // turn back any mega whose time ran out
    window.invOpen = true;
    for (const k in held) held[k] = false;   // let go of any game keys
    dirStack.length = 0;
    this.render();
    this.el.style.display = 'flex';
  },

  close() {
    window.invOpen = false;
    this.teach = null;
    this.megaMsg = null;
    this.el.style.display = 'none';
  },

  // ----- mega evolution: GRAVENDER -> MEGA GRAVENDER for 4 hours, once every 3 days -----
  megaRow(m, i) {
    if (m.megaUntil) return `<div class="invMega on">⚡ MEGA · turns back into ${SPECIES[m.megaFrom || 'gravender'].name} in ${timeLeftText(m.megaUntil - Date.now())}</div>`;
    if (!MEGA_FORMS[m.species]) return '';
    const stone = MEGA_STONES[m.species];
    if (!hasMegaStone(m.species)) return `<div class="invMega">⚡ Mega evolution needs the ${stone.name} (${stone.where})</div>`;
    const wait = (m.megaReadyAt || 0) - Date.now();
    if (wait > 0) return `<div class="invMega">⚡ Mega evolution again in ${timeLeftText(wait)}</div>`;
    return `<div class="invMega"><button type="button" data-mega="${i}">⚡ MEGA EVOLVE (${MEGA_HOURS} h)</button></div>`;
  },

  megaClick(i) {
    const m = game.party[i];
    if (!m || !MEGA_FORMS[m.species] || !hasMegaStone(m.species)) return;
    if (game.view === 'battle') { this.megaMsg = 'You cannot mega evolve during a battle.'; this.render(); return; }
    if ((m.megaReadyAt || 0) > Date.now()) return;
    const old = m.name;
    megaEvolve(m);
    this.megaMsg = `${old} mega evolved into ${m.name}! It stays mega for ${MEGA_HOURS} hours.`;
    saveGame.save(true);
    this.render();
  },

  // ----- FALSE SWIPE TM: teach it to team members (the TM never runs out) -----
  // this.teach: null, { } = pick who learns, { i } = that one knows 4 moves: pick one to forget, { msg } = result
  tmPanel() {
    const t = this.teach;
    if (!t) return '';
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    let body;
    if (t.msg) {
      body = `<p>${esc(t.msg)}</p><button type="button" data-tm="close">OK</button>`;
    } else if (t.i === undefined) {
      body = '<p>Who should learn FALSE SWIPE?</p>' + game.party.map((m, i) => {
        const knows = m.moves.some(x => x.id === 'falseswipe');
        return `<button type="button" data-tm="mon" data-i="${i}"${knows ? ' disabled' : ''}>${esc(m.name)} LV${m.level}${knows ? ' (knows it)' : ''}</button>`;
      }).join('') + '<button type="button" data-tm="close">Cancel</button>';
    } else {
      const m = game.party[t.i];
      body = `<p>${esc(m.name)} already knows 4 moves. Which one should it forget?</p>`
        + m.moves.map((x, j) => `<button type="button" data-tm="forget" data-j="${j}">${esc(x.name)}</button>`).join('')
        + '<button type="button" data-tm="close">Cancel</button>';
    }
    return `<div class="invTeach">${body}</div>`;
  },

  tmClick(b) {
    const act = b.dataset.tm;
    if (act === 'open') this.teach = game.view === 'battle' ? { msg: 'You cannot use a TM during a battle.' } : {};
    else if (act === 'close') this.teach = null;
    else if (act === 'mon') {
      const i = +b.dataset.i, m = game.party[i];
      if (m.moves.length < 4) { m.moves.push(newMove('falseswipe')); this.teach = { msg: `${m.name} learned FALSE SWIPE!` }; saveGame.save(true); }
      else this.teach = { i };
    } else if (act === 'forget') {
      const m = game.party[this.teach.i], j = +b.dataset.j, old = m.moves[j].name;
      m.moves[j] = newMove('falseswipe');
      this.teach = { msg: `${m.name} forgot ${old} and learned FALSE SWIPE!` };
      saveGame.save(true);
    }
    this.render();
    const panel = this.el.querySelector('.invTeach');
    if (panel) panel.scrollIntoView({ block: 'nearest' });   // the panel sits under the items: bring it into view
  },

  render() {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const statusName = { par: 'Paralyzed', psn: 'Poisoned', brn: 'Burned', slp: 'Asleep' };
    let team;
    if (!game.party.length) {
      team = game.view !== 'title' && game.world === 'olympos'
        ? '<p class="invNote">You have no creatures yet.</p>'
        : '<p class="invNote">Start or continue a game to see your team.</p>';
    } else {
      team = game.party.map((m, i) => {
        const sp = SPECIES[m.species];
        const key = spriteKey(m, sp.sprites.front);
        const img = IMG[key] ? IMG[key].src : '';
        const f = m.hp / m.maxHp;
        const color = f > 0.5 ? '#48c050' : f > 0.2 ? '#e8b830' : '#e04838';
        const next = xpForLevel(m.level + 1), lo = xpForLevel(m.level);
        const moves = m.moves.map(x => `<span class="invMove">${esc(x.name)} <small>${x.left}/${x.pp}</small></span>`).join('');
        return `
          <div class="invMon">
            <img src="${img}" alt="${esc(m.name)}">
            <div class="invInfo">
              <div class="invName">${esc(m.name)}${m.shiny ? ' <span class="invStar">★</span>' : ''} <span class="invLv">LV ${m.level}</span>
                ${m.status ? `<span class="invStatus">${statusName[m.status] || m.status}</span>` : ''}</div>
              <div class="invBar"><div style="width:${Math.round(f * 100)}%;background:${color}"></div></div>
              <div class="invSmall">HP ${m.hp}/${m.maxHp} · XP ${m.xp - lo}/${next - lo}</div>
              <div class="invMoves">${moves}</div>
              ${this.megaRow(m, i)}
            </div>
          </div>`;
      }).join('');
    }
    this.el.innerHTML = `
      <div class="invBox" role="dialog" aria-label="Bag">
        <div class="invHead"><span>🎒 Bag</span><button type="button" data-close>Close ✕</button></div>
        <div class="invItems">
          <div class="invItem"><img src="sprites/ball.png" class="invBall" alt=""> CATCH BALLS <b>${game.balls}</b></div>
          <div class="invItem"><img src="sprites/great_ball.png" class="invBall" alt=""> GREAT BALLS <b>${game.greatBalls}</b></div>
          <div class="invItem"><img src="sprites/ultra_ball.png" class="invBall" alt=""> ULTRA BALLS <b>${game.ultraBalls}</b></div>
          <div class="invItem"><img src="sprites/master_ball.png" class="invBall" alt=""> MASTER BALLS <b>${game.masterBalls}</b></div>
          ${game.shards.length || game.shardsGiven ? `<div class="invItem"><img src="sprites/regi_shard.png" class="invBall" alt=""> REGI SHARDS <b>${game.shardsGiven ? "given" : game.shards.length + "/" + SHARD_TOTAL}</b></div>` : ""}
          ${game.emptyTMs ? `<div class="invItem"><img src="sprites/tm_empty.png" class="invBall" alt=""> BLANK TMS <b>${game.emptyTMs}</b></div>` : ""}
          ${game.falseSwipeTM ? `<div class="invItem"><img src="sprites/tm_false_swipe.png" class="invBall" alt=""> FALSE SWIPE TM <button type="button" data-tm="open">Teach</button></div>` : ""}
          ${Object.keys(MEGA_STONES).filter(s => hasMegaStone(s)).map(s => `<div class="invItem"><img src="sprites/mega_stone.png" class="invBall" alt=""> ${MEGA_STONES[s].name} <b>1</b></div>`).join("")}
          <div class="invItem">🪙 COINS <b>${game.coins}</b></div>
        </div>
        ${this.megaMsg ? `<p class="invMegaMsg">${this.megaMsg}</p>` : ''}
        ${this.tmPanel()}
        <h4>Tiimi (${game.party.length}/6)</h4>
        ${team}
      </div>`;
  },

  setup() {
    const el = document.createElement('div');
    el.id = 'inventory';
    el.style.display = 'none';
    document.body.appendChild(el);
    this.el = el;
    el.addEventListener('click', e => {
      const mega = e.target.closest('[data-mega]');
      if (mega) { this.megaClick(+mega.dataset.mega); return; }
      const tm = e.target.closest('[data-tm]');
      if (tm) { this.tmClick(tm); return; }
      if (e.target === el || e.target.closest('[data-close]')) this.close();   // backdrop or close button
    });
    el.addEventListener('pointerdown', e => e.stopPropagation());
    addEventListener('keydown', e => {
      if (window.invOpen && (e.code === 'Escape' || e.code === 'KeyX')) { e.preventDefault(); this.close(); }
    });
    const btn = document.getElementById('invBtn');
    if (btn) {
      btn.addEventListener('click', () => { btn.blur(); if (window.pcOpen || window.dexOpen) return; window.invOpen ? this.close() : this.open(); });
      btn.addEventListener('pointerdown', e => e.stopPropagation());
    }
    const style = document.createElement('style');
    style.textContent = `
      #inventory { position: fixed; inset: 0; z-index: 900; background: rgba(8,8,14,.55);
                   align-items: center; justify-content: center; touch-action: auto; }
      #inventory .invBox { width: min(460px, 94vw); max-height: 88vh; overflow: auto; box-sizing: border-box; padding: 12px 16px;
                   background: #1d2030; color: #e6e9f2; border: 2px solid #c68a4a; border-radius: 10px;
                   font: 14px system-ui, sans-serif; box-shadow: 0 10px 40px rgba(0,0,0,.6); -webkit-overflow-scrolling: touch; }
      #inventory .invHead { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 17px; }
      #inventory button { font: 600 13px system-ui, sans-serif; color: #fff; background: #3a4260; border: 1px solid #6a74a0;
                   border-radius: 6px; padding: 5px 10px; cursor: pointer; }
      #inventory h4 { margin: 14px 0 6px; color: #f4df1a; font-size: 13px; letter-spacing: .05em; text-transform: uppercase; }
      #inventory .invItems { display: grid; gap: 6px; margin-top: 10px; }
      #inventory .invItem { display: flex; align-items: center; gap: 8px; background: #262a3c; border-radius: 6px; padding: 6px 10px; }
      #inventory .invItem b { margin-left: auto; font-size: 16px; }
      #inventory .invBall { width: 16px; height: 16px; object-fit: none; object-position: 0 0; image-rendering: pixelated; transform: scale(1.5); }
      #inventory .invMon { display: flex; gap: 10px; align-items: center; background: #262a3c; border-radius: 8px; padding: 6px 8px; margin: 6px 0; }
      #inventory .invMon img { width: 64px; height: 64px; image-rendering: pixelated; flex: none; background: #30364c; border-radius: 6px; }
      #inventory .invInfo { flex: 1; min-width: 0; }
      #inventory .invName { font-weight: 700; }
      #inventory .invStar { color: #e8b830; }
      #inventory .invLv { color: #9aa3b5; font-weight: 600; margin-left: 4px; }
      #inventory .invStatus { background: #5a4a7a; border-radius: 4px; padding: 0 5px; font-size: 11px; margin-left: 4px; }
      #inventory .invBar { height: 6px; background: #3a3f55; border-radius: 3px; margin: 4px 0; overflow: hidden; }
      #inventory .invBar div { height: 100%; }
      #inventory .invSmall { font-size: 12px; color: #9aa3b5; }
      #inventory .invMoves { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
      #inventory .invMove { background: #333a52; border-radius: 4px; padding: 1px 6px; font-size: 11px; }
      #inventory .invMove small { color: #9aa3b5; }
      #inventory .invNote { color: #9aa3b5; }
      #inventory .invItem button { margin-left: auto; background: #b8453a; border-color: #e07a6a; }
      #inventory .invMega { margin-top: 5px; font-size: 12px; color: #9aa3b5; }
      #inventory .invMega.on { color: #8dea7a; font-weight: 700; }
      #inventory .invMega button { background: #2e5a2a; border-color: #8dea7a; }
      #inventory .invMegaMsg { color: #8dea7a; font-weight: 700; margin: 8px 0 0; }
      #inventory .invTeach { margin-top: 10px; background: #2c2440; border: 1px solid #8a6ad0; border-radius: 8px; padding: 8px 10px; display: flex; flex-wrap: wrap; gap: 6px; }
      #inventory .invTeach p { width: 100%; margin: 0 0 4px; font-weight: 600; }
      #inventory .invTeach button[disabled] { opacity: .45; cursor: default; }`;
    document.head.appendChild(style);
  },
};

inventory.setup();
