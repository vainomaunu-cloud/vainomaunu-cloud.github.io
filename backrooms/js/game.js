/* Pääsilmukka: renderöinti, pelitilat (valikko, peli, tauko, tasonvaihto, kiinni jääminen), olennot, syötteet ja kameran ruutunäyttö. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // Miten nauha loppui, olennon mukaan.
  const CAUGHT_TEXT = {
    varjo: 'Se löysi sinut.',
    kuulija: 'Kuulija kuuli sinut.',
    nukke: 'Käänsit selkäsi nukelle.',
  };

  G.showError = function (err) {
    console.error(err);
    const s = $('start-status');
    if (s) {
      s.textContent = 'Lataus epäonnistui. Peli tarvitsee internetyhteyden (3D-kirjasto Three.js ladataan verkosta).';
      s.className = 'error';
    }
  };

  G.start = async function () {
    const Sound = G.Sound;
    try {
      await Promise.race([document.fonts.load('48px "Permanent Marker"'), new Promise((r) => setTimeout(r, 2500))]);
    } catch (e) { /* fontti ei ole välttämätön */ }

    // ---------------------------------------------------------- renderöinti
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    $('app').appendChild(renderer.domElement);
    G.maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const tex = G.makeTextures();
    const decal = (map) => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const mats = {
      wall: new THREE.MeshLambertMaterial({ map: tex.wall }),
      floor: new THREE.MeshLambertMaterial({ map: tex.carpet }),
      ceil: new THREE.MeshLambertMaterial({ map: tex.ceiling }),
      wood: new THREE.MeshLambertMaterial({ map: tex.wood }),
      panel: new THREE.MeshBasicMaterial({ map: tex.panel }),
      door: new THREE.MeshLambertMaterial({ map: tex.door }),
      sign: new THREE.MeshBasicMaterial({ map: tex.exit, color: new THREE.Color(3, 3, 3) }),
      arrows: tex.arrows.map(decal),
      texts: tex.texts.map(decal),
    };

    const scene = new THREE.Scene();
    const FOG_LIT = new THREE.Color(0x4a4219), FOG_DARK = new THREE.Color(0x0a0904);
    scene.fog = new THREE.FogExp2(FOG_LIT.clone(), 0.046);
    scene.background = scene.fog.color;
    scene.add(new THREE.AmbientLight(0xfff0c0, 0.1));

    const camera = new THREE.PerspectiveCamera(70, 4 / 3, 0.05, 90);
    camera.rotation.order = 'YXZ';

    // Kameran oma valo (F).
    const flash = new THREE.SpotLight(0xfff4dc, 0, 22, 0.5, 0.55, 2);
    flash.castShadow = true;
    flash.shadow.mapSize.set(1024, 1024);
    flash.shadow.camera.near = 0.2;
    flash.shadow.bias = -0.0008;
    scene.add(flash, flash.target);

    const player = new G.Player(camera);
    player.onStep = (run, sneak) => Sound.step(run, sneak);
    const M = G.Monsters;
    const varjo = new M.Varjo(scene);
    const kuulijat = [new M.Kuulija(scene), new M.Kuulija(scene)];
    const nukke = new M.Mallinukke(scene);
    const monsters = [varjo, kuulijat[0], kuulijat[1], nukke];
    const vhs = new G.VHS(renderer);

    const st = {
      mode: 'menu', t: 0, playTime: 0, run: 0, level: 1, seed: 0,
      flash: false, glitch: 0, staticAmt: 0, white: 0, fogK: 1,
      caughtT: 0, exitT: 0, endAt: 0, staticPlayed: false, catcher: null,
      hadLock: false, fallback: false,
      flow: null, flowCx: 1e9, flowCy: 1e9, playerCell: [0, 0],
      beacon: { v: 0, bright: 0, pan: 0 }, beaconLos: false, beaconT: 0,
      best: loadBest(),
    };
    const fwd = { x: 0, z: -1 };
    const effects = [];
    let world = null;

    function loadBest() { try { return parseInt(localStorage.getItem('backrooms.depth'), 10) || 0; } catch (e) { return 0; } }
    function saveBest(v) { try { localStorage.setItem('backrooms.depth', String(v)); } catch (e) { /* ei tallennusta */ } }
    const shownLevel = () => st.level - 1; // pelaajalle tasot alkavat nollasta

    // Rakentaa tason ja asettaa pelaajan ja olennot sen alkuun.
    function enterLevel(level, seed) {
      if (world) world.dispose();
      st.level = level;
      world = G.buildLevel(scene, seed + level * 7919, level, mats);
      world.loadAll(world.start.x, world.start.z);
      player.reset(world.start.x, world.start.z, world.start.yaw);
      monsters.forEach((m, i) => m.reset(level, m === kuulijat[1] ? 1 : 0));
      scene.fog.density = Math.min(0.062, 0.046 + 0.0025 * (level - 1));
      st.flow = null;
      st.flowCx = st.flowCy = 1e9;
      st.catcher = null;
      player.applyCamera(1);
      setText('osd-level', `TASO ${shownLevel()}`);
    }
    function newRun() {
      st.seed = (Math.random() * 1e9) | 0;
      st.playTime = 0;
      st.flash = false;
      st.glitch = 0;
      st.white = 0;
      st.staticPlayed = false;
      enterLevel(1, st.seed);
    }

    // ---------------------------------------------------------- koko ja 4:3-kuva
    function resize() {
      const r = $('frame').getBoundingClientRect();
      const w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      vhs.setSize(w, h);
    }
    window.addEventListener('resize', resize);
    resize();

    // ---------------------------------------------------------- ruutunäyttö
    let msgTimer = 0;
    function showMsg(text, secs) {
      const m = $('msg');
      m.textContent = text;
      m.classList.add('show');
      clearTimeout(msgTimer);
      msgTimer = setTimeout(() => m.classList.remove('show'), secs * 1000);
    }
    function setMode(paused) {
      $('osd-mode').innerHTML = paused ? 'PAUSE <i class="bars"></i>' : 'PLAY <i class="tri"></i>';
    }
    const osdCache = {};
    function setText(id, v) { if (osdCache[id] !== v) { osdCache[id] = v; $(id).textContent = v; } }
    function updateOSD() {
      const d = new Date();
      let h = d.getHours();
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      const s = Math.floor(st.playTime);
      setText('osd-date', `${MONTHS[d.getMonth()]} ${d.getDate()} 1991`);
      setText('osd-time', `${pad(h)}:${pad(d.getMinutes())} ${ap}`);
      setText('osd-counter', `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`);
    }

    newRun();

    // ---------------------------------------------------------- osoitinlukitus
    function useFallback() {
      if (st.fallback) return;
      st.fallback = true;
      player.allowDrag = true;
      showMsg('KATSELE VETÄMÄLLÄ HIIRELLÄ', 3);
    }
    function lockFailed() {
      if (st.hadLock) { if (st.mode === 'play') pause(); } else useFallback();
    }
    function requestLock() {
      const el = renderer.domElement;
      if (st.fallback || !el.requestPointerLock) { if (!el.requestPointerLock) useFallback(); return; }
      try {
        const p = el.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(lockFailed);
      } catch (e) { lockFailed(); }
    }
    document.addEventListener('pointerlockerror', lockFailed);
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === renderer.domElement;
      player.lookEnabled = locked;
      if (locked) st.hadLock = true;
      else if ((st.mode === 'play' || st.mode === 'exit') && !st.fallback) pause();
    });
    function releaseLock() { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); }

    // ---------------------------------------------------------- pelitilat
    function begin() {
      Sound.init();
      ['start', 'pause', 'end'].forEach((id) => $(id).classList.add('hidden'));
      st.mode = 'play';
      player.enabled = true;
      st.staticAmt = 1;
      st.white = 0;
      setMode(false);
      requestLock();
      const run = ++st.run;
      showMsg(`TASO ${shownLevel()}`, 2.4);
      setTimeout(() => { if (st.run === run && st.mode === 'play') showMsg('SEURAA MUSIIKKIA JA NUOLIA', 3.2); }, 2800);
    }
    function pause() {
      if (st.mode !== 'play' && st.mode !== 'exit') return;
      st.pausedFrom = st.mode;
      st.mode = 'pause';
      player.enabled = false;
      $('pause').classList.remove('hidden');
      setMode(true);
      Sound.pause();
      releaseLock();
    }
    function resume() {
      if (st.mode !== 'pause') return;
      $('pause').classList.add('hidden');
      st.mode = st.pausedFrom || 'play';
      player.enabled = st.mode === 'play';
      setMode(false);
      Sound.init();
      requestLock();
    }
    function startCaught(m) {
      st.mode = 'caught';
      st.caughtT = 0;
      st.catcher = m;
      player.enabled = false;
      releaseLock();
      $('prompt').classList.add('hidden');
      $('msg').classList.remove('show');
      Sound.jumpscare();
      m.state = 'caught';
      m.group.visible = true;
      for (const o of monsters) if (o !== m) o.group.visible = false;
    }
    // Ovesta seuraavalle tasolle: valkoinen välähdys, uusi taso, kuva palaa.
    function startExit() {
      st.mode = 'exit';
      st.exitT = 0;
      st.swapped = false;
      player.enabled = false;
      $('prompt').classList.add('hidden');
      Sound.levelUp();
    }
    function showEnd() {
      st.mode = 'over';
      st.endAt = st.t;
      const depth = shownLevel();
      const newBest = depth > st.best;
      if (newBest) { st.best = depth; saveBest(depth); }
      $('end-title').textContent = 'NAUHA PÄÄTTYI';
      $('end-text').textContent = `${CAUGHT_TEXT[st.catcher ? st.catcher.kind : 'varjo']} Pääsit tasolle ${depth} ja selvisit ${fmtTime(st.playTime)}.`;
      $('end-best').textContent = newBest && depth > 0 ? 'Uusi ennätys tällä koneella!' : st.best ? `Syvin taso tällä koneella: ${st.best}` : '';
      $('end').classList.remove('hidden');
    }

    $('start').addEventListener('click', () => { if (st.mode === 'menu') begin(); });
    $('pause').addEventListener('click', resume);
    $('end').addEventListener('click', () => {
      if (st.mode !== 'over' || st.t - st.endAt < 0.8) return;
      newRun();
      begin();
    });
    renderer.domElement.addEventListener('click', () => {
      if (st.mode === 'play' && !player.lookEnabled && !st.fallback) requestLock();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyF' && st.mode === 'play') { st.flash = !st.flash; Sound.click(); }
      if (e.code === 'KeyE' && st.mode === 'play' && nearExit()) startExit();
      if ((e.code === 'Escape' || e.code === 'KeyP') && st.fallback) {
        if (st.mode === 'play') pause(); else if (st.mode === 'pause') resume();
      }
    });

    function nearExit() { return Math.hypot(player.pos.x - world.exit.x, player.pos.z - world.exit.z) < 1.7; }

    // Reittikenttä pelaajan ympärille; olennot kulkevat sitä pitkin.
    function updateFlow() {
      const cx = world.cellOf(player.pos.x), cy = world.cellOf(player.pos.z);
      st.playerCell[0] = cx;
      st.playerCell[1] = cy;
      if (cx === st.flowCx && cy === st.flowCy && st.flow) return;
      st.flowCx = cx;
      st.flowCy = cy;
      const S = world.WIN, h = (S - 1) / 2;
      if (!st.flow) st.flow = { ox: 0, oy: 0, S, d: new Int16Array(S * S) };
      st.flow.ox = cx - h;
      st.flow.oy = cy - h;
      world.bfsWindow(cx, cy, st.flow);
    }

    function panOf(x, z) {
      if (x < -900) return 0;
      const dx = x - player.pos.x, dz = z - player.pos.z, d = Math.hypot(dx, dz) || 1;
      return (dx * Math.cos(player.lookYaw) - dz * Math.sin(player.lookYaw)) / d;
    }

    // ---------------------------------------------------------- olennot
    const g = { world: null, player, flow: null, playerCell: st.playerCell, forward: fwd, noise: 0, camera, flashOn: false };
    function updateMonsters(dt, t) {
      g.world = world;
      g.flow = st.flow;
      g.noise = player.noise;
      g.flashOn = st.flash;
      // Kerralla liikkeellä vain rajallinen määrä olentoja.
      const maxActive = st.level === 1 ? 2 : st.level < 4 ? 2 : 3;
      let active = 0;
      for (const m of monsters) if (m.active) active++;
      for (const m of monsters) {
        if (!m.active && m.state === 'idle' && m.timer <= dt && active >= maxActive) m.timer = 4 + Math.random() * 6;
        const evs = m.update(dt, t, g);
        for (const e of evs) {
          if (e === 'caught') { startCaught(m); return; }
          if (e === 'vanishSeen') { st.glitch = 1; Sound.sting(); }
          else if (e === 'vanish') st.glitch = Math.max(st.glitch, 0.35);
          else if (e === 'huntStart') Sound.howl(panOf(m.x, m.z));
          else if (e === 'click') Sound.creatureClick(m.dist, panOf(m.x, m.z), m.state === 'hunt');
          else if (e === 'screech') { Sound.screech(m.dist, panOf(m.x, m.z)); st.glitch = Math.max(st.glitch, 0.45); }
          else if (e === 'seenClose') { Sound.thunk(); st.glitch = Math.max(st.glitch, 0.7); }
        }
        if (m.active) active++;
      }
    }

    // Radio uloskäynnin luona: kuuluu kaukaa vaimeana, selvempänä kun näköyhteys on.
    function updateBeacon(dt) {
      const ex = world.exit, d = Math.hypot(ex.x - player.pos.x, ex.z - player.pos.z);
      st.beaconT -= dt;
      if (st.beaconT <= 0) {
        st.beaconT = 0.2;
        st.beaconLos = d < 45 && world.los(player.pos.x, player.pos.z, ex.x, ex.z);
      }
      const k = Math.max(0, 1 - d / 95);
      st.beacon.v = 0.03 + 0.55 * k * k;
      st.beacon.bright = clamp01((st.beaconLos ? 0.75 : 0.08) + 0.25 * k);
      st.beacon.pan = panOf(ex.x, ex.z);
    }

    // ---------------------------------------------------------- välikohtaukset
    function caughtUpdate(dt) {
      st.caughtT += dt;
      const k = st.caughtT, m = st.catcher;
      const fx = -Math.sin(player.lookYaw), fz = -Math.cos(player.lookYaw);
      const hf = m.headFwd || 0, d = Math.max(0.45 + hf, 0.95 + hf - k * 1.3);
      m.x = player.pos.x + fx * d;
      m.z = player.pos.z + fz * d;
      m.face(-fx, -fz);
      m.group.position.set(m.x, 0, m.z);
      m.scare(dt, k);
      m.dist = d;
      const target = Math.atan2(m.headY - player.eye, d - hf);
      player.pitch += (target - player.pitch) * Math.min(1, dt * 12);
      player.applyCamera(dt);
      camera.rotation.x += (Math.random() - 0.5) * 0.05;
      camera.rotation.y += (Math.random() - 0.5) * 0.05;
      camera.rotation.z += (Math.random() - 0.5) * 0.08;
      st.glitch = 1;
      if (k > 1.0) {
        st.staticAmt = 1;
        m.group.visible = false;
        if (!st.staticPlayed) { st.staticPlayed = true; Sound.staticBurst(); }
      }
      if (k > 1.9) { m.hide(Infinity); showEnd(); }
    }
    function exitUpdate(dt) {
      st.exitT += dt;
      const k = st.exitT;
      player.applyCamera(dt);
      if (k < 1.4) st.white = k / 1.4;
      else if (!st.swapped) {
        st.swapped = true;
        st.white = 1;
        enterLevel(st.level + 1, st.seed);
        st.staticAmt = 0.8;
      } else st.white = Math.max(0, 1 - (k - 1.6) / 1.2);
      if (k > 2.9) {
        st.white = 0;
        st.mode = 'play';
        player.enabled = true;
        showMsg(`TASO ${shownLevel()}`, 2.6);
        if (st.level === 2) setTimeout(() => { if (st.mode === 'play') showMsg('ÄLÄ KÄÄNNÄ SELKÄÄSI NUKELLE', 3); }, 3000);
        if (st.level === 3) setTimeout(() => { if (st.mode === 'play') showMsg('NE OVAT KAKSI', 3); }, 3000);
      }
    }

    // ---------------------------------------------------------- pääsilmukka
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const sndState = { playing: false, hum: 0, hiss: 0, drone: 0, whine: 0, dronePan: 0, scrape: 0, scrapePan: 0, beacon: null, fear: 0, vStep: null, stamina: 1 };
    const vStep = { dist: 0, pan: 0 };
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      st.t += dt;
      const t = st.t;

      if (st.mode === 'play') {
        st.playTime += dt;
        player.update(dt, world);
        world.update(player.pos.x, player.pos.z);
        updateFlow();
        fwd.x = -Math.sin(player.lookYaw);
        fwd.z = -Math.cos(player.lookYaw);
        updateMonsters(dt, t);
        updateBeacon(dt);
        $('prompt').classList.toggle('hidden', !(st.mode === 'play' && nearExit()));
      } else if (st.mode === 'caught') caughtUpdate(dt);
      else if (st.mode === 'exit') exitUpdate(dt);
      else if (st.mode === 'menu') player.applyCamera(dt);

      // valot
      fwd.x = -Math.sin(player.lookYaw);
      fwd.z = -Math.cos(player.lookYaw);
      effects.length = 0;
      for (const m of monsters) { const e = m.lightEffect(); if (e) effects.push(e); }
      world.updateLights(dt, t, camera.position, fwd, effects);
      st.fogK += (Math.min(1, world.local) - st.fogK) * (1 - Math.exp(-2 * dt));
      scene.fog.color.copy(FOG_DARK).lerp(FOG_LIT, st.fogK);

      // kameran valo
      const flashOn = st.flash && (st.mode === 'play' || st.mode === 'pause' || st.mode === 'caught');
      let fi = flashOn ? 14 : 0;
      if (flashOn && varjo.state === 'hunt' && varjo.dist < 12 && Math.random() < 0.3) fi *= 0.1;
      flash.intensity = fi;
      flash.position.copy(v1.set(0.12, -0.15, 0).applyQuaternion(camera.quaternion).add(camera.position));
      flash.target.position.copy(v2.set(0, 0, -6).applyQuaternion(camera.quaternion).add(camera.position));
      flash.target.updateMatrixWorld();
      renderer.shadowMap.autoUpdate = flashOn;

      // nauhan häiriöt
      let ed = 0, fear = 0;
      for (const m of monsters) { ed = Math.max(ed, m.distortion()); fear = Math.max(fear, m.threat()); }
      st.glitch = Math.max(0, st.glitch - dt * 1.3);
      if (st.mode === 'play' || st.mode === 'menu' || st.mode === 'exit') st.staticAmt = Math.max(0, st.staticAmt - dt * 1.4);

      // äänet
      const playing = st.mode === 'play';
      const s = sndState;
      s.playing = playing;
      s.hum = playing || st.mode === 'caught' || st.mode === 'exit' ? 0.25 + 0.75 * st.fogK : 0;
      s.hiss = st.mode === 'over' ? 0 : 0.008 + st.staticAmt * 0.1;
      const vOn = playing || st.mode === 'caught';
      s.drone = !vOn ? 0 : varjo.state === 'hunt' || varjo.state === 'caught' ? clamp01(1 - varjo.dist / 28) : varjo.state === 'stalk' ? 0.3 * clamp01(1 - varjo.dist / 34) : 0;
      s.whine = !vOn ? 0 : varjo.state === 'hunt' ? clamp01(1 - varjo.dist / 14) : varjo.state === 'stalk' ? clamp01(varjo.seen) : 0;
      s.dronePan = panOf(varjo.x, varjo.z);
      s.scrape = playing && nukke.state === 'active' && nukke.moving ? clamp01(1 - nukke.dist / 22) : 0;
      s.scrapePan = panOf(nukke.x, nukke.z);
      s.beacon = playing ? st.beacon : null;
      s.fear = playing ? fear : 0;
      if (playing && varjo.state === 'hunt' && varjo.moving) { vStep.dist = varjo.dist; vStep.pan = s.dronePan; s.vStep = vStep; } else s.vStep = null;
      s.stamina = player.stamina;
      Sound.update(dt, s);

      vhs.render(scene, camera, {
        time: t,
        distort: Math.min(1, Math.max(ed, st.glitch)),
        static: st.staticAmt,
        fade: 0,
        white: st.white,
        exposure: 1.0,
      });
      updateOSD();
    }

    requestAnimationFrame(frame);
    G.debug = { st, player, monsters, varjo, kuulijat, nukke, get world() { return world; }, camera, scene, renderer, enterLevel, startExit };
    setMode(false);
    const s = $('start-status');
    s.textContent = 'KLIKKAA TOISTAAKSESI';
    s.className = 'blink';
  };
})();
