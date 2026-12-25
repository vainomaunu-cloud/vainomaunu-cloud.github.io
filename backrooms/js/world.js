/* Loputon taso: sokkelo luodaan 8 x 8 ruudun paloina pelaajan ympärille ja puretaan kaukaa.
   Jokainen pala on oma labyrinttinsa, jolla on aina aukkoja naapuripaloihin, joten kaikkialle pääsee.
   Sisältää myös loisteputket ja niiden välkkymisen, törmäykset, reitinhaun ja uloskäynnin. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  const CELL = 3.6;      // ruudun koko (m)
  const H = 2.9;         // katon korkeus
  const T = 0.18;        // seinän paksuus
  const C = 8;           // ruutuja palan sivulla
  const CS = C * CELL;   // palan koko metreinä
  const DOOR_W = 1.3, DOOR_H = 2.35, WALL_U = 1.45, PILLAR = 0.38;
  const POOL = 18;       // kuinka monta oikeaa valoa kerrallaan
  const LIGHT_I = 9;     // yhden loisteputken voimakkuus
  const LIGHT_R = 11.5;  // ja kantama
  const LOAD_R = 2;      // palat, jotka pidetään valmiina pelaajan ympärillä
  const KEEP_R = 3;      // tätä kauempana olevat puretaan
  const WIN = 41;        // reitinhaun ikkuna (ruutuja) pelaajan ympärillä
  const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];

  G.WORLD = { CELL, H, C, WIN };

  // ---------------------------------------------------------- geometrian kokoaja
  function Geo() { this.p = []; this.n = []; this.u = []; }
  // a, b, c, d = vasen ala, oikea ala, oikea ylä, vasen ylä ulkoa katsottuna
  Geo.prototype.quad = function (a, b, c, d, n, uv) {
    const pts = [a, b, c, a, c, d], uvs = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]];
    for (let i = 0; i < 6; i++) {
      this.p.push(pts[i][0], pts[i][1], pts[i][2]);
      this.n.push(n[0], n[1], n[2]);
      this.u.push(uvs[i][0], uvs[i][1]);
    }
  };
  // Laatikko, jonka tekstuuri kulkee maailman koordinaateissa (su = vaakamitta, sv = pystymitta).
  Geo.prototype.box = function (x0, y0, z0, x1, y1, z1, su, sv, caps) {
    const v0 = y0 / sv, v1 = y1 / sv;
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0],
      [[-z1 / su, v0], [-z0 / su, v0], [-z0 / su, v1], [-z1 / su, v1]]);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0],
      [[z0 / su, v0], [z1 / su, v0], [z1 / su, v1], [z0 / su, v1]]);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1],
      [[x0 / su, v0], [x1 / su, v0], [x1 / su, v1], [x0 / su, v1]]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1],
      [[-x1 / su, v0], [-x0 / su, v0], [-x0 / su, v1], [-x1 / su, v1]]);
    if (caps) {
      this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0],
        [[x0 / su, z0 / su], [x0 / su, z1 / su], [x1 / su, z1 / su], [x1 / su, z0 / su]]);
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0],
        [[x0 / su, z0 / su], [x1 / su, z0 / su], [x1 / su, z1 / su], [x0 / su, z1 / su]]);
    }
  };
  Geo.prototype.mesh = function (mat, cast) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast !== false;
    m.receiveShadow = true;
    return m;
  };

  // ---------------------------------------------------------- satunnaisuus ilman rajoja
  function hashInt(a, b, c, s) {
    let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1) ^ Math.imul(s | 0, 0x85ebca77);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    h ^= h >>> 15;
    return h >>> 0;
  }
  const hashF = (a, b, c, s) => hashInt(a, b, c, s) / 4294967296;
  function vnoise(x, y, salt, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let tx = x - ix, ty = y - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = hashF(ix, iy, salt, seed), b = hashF(ix + 1, iy, salt, seed);
    const c = hashF(ix, iy + 1, salt, seed), d = hashF(ix + 1, iy + 1, salt, seed);
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }
  function hash1(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  // Rikkinäinen loisteputki: välillä rauhallinen, välillä nykivä välkyntä.
  function flicker(t, seed) {
    if (hash1(Math.floor(t * 0.6 + seed)) < 0.5) return 0.93 + 0.07 * hash1(Math.floor(t * 30) + seed);
    const h = hash1(Math.floor(t * (9 + 8 * hash1(seed))) + seed * 3.1);
    return h < 0.45 ? 0.03 : h < 0.6 ? 0.5 : 1;
  }

  // Jaetut geometriat (ei pureta palojen mukana).
  let shared = null;
  function sharedGeo() {
    if (!shared) {
      shared = {
        panel: new THREE.BoxGeometry(1.25, 0.05, 0.62),
        arrow: new THREE.PlaneGeometry(1.0, 0.5),
        text: new THREE.PlaneGeometry(1.7, 0.53),
      };
    }
    return shared;
  }

  G.buildLevel = function (scene, seed, level, M) {
    const SG = sharedGeo();
    const root = new THREE.Group();
    scene.add(root);
    const darkThr = Math.max(0.54, 0.67 - 0.025 * (level - 1));
    const isOpen = (cx, cy) => vnoise(cx / 6, cy / 6, 11, seed) > 0.63;
    const isDark = (cx, cy) => Math.max(Math.abs(cx), Math.abs(cy)) > 2 && vnoise(cx / 5, cy / 5, 13, seed) > darkThr;

    // ---------------------------------------------------------- seinätieto paloittain
    // ex[l] = seinä ruudun +x-reunalla, ez[l] = seinä ruudun +z-reunalla.
    // 0 = ei seinää, 1 = seinä, 2 = seinä jossa oviaukko
    const data = new Map();
    const ckey = (kx, ky) => (kx + 32768) * 65536 + (ky + 32768);
    let lastK = -1, lastD = null;
    function chunkData(kx, ky) {
      const k = ckey(kx, ky);
      if (k === lastK) return lastD;
      let d = data.get(k);
      if (!d) { d = genData(kx, ky); data.set(k, d); }
      lastK = k; lastD = d;
      return d;
    }
    function edgeLoop(open, r) {
      if (open) return 0;
      const v = r();
      return v < 0.38 ? 0 : v < 0.54 ? 2 : 1;
    }
    function genData(kx, ky) {
      const r = G.makeRng(hashInt(kx, ky, 1, seed));
      const ex = new Uint8Array(C * C).fill(1), ez = new Uint8Array(C * C).fill(1);
      // Palan sisäinen täydellinen labyrintti (syvyyshaku).
      const seen = new Uint8Array(C * C), stack = [(r() * C * C) | 0];
      seen[stack[0]] = 1;
      while (stack.length) {
        const l = stack[stack.length - 1], lx = l % C, ly = (l - lx) / C, opts = [];
        if (lx < C - 1 && !seen[l + 1]) opts.push(0);
        if (lx > 0 && !seen[l - 1]) opts.push(1);
        if (ly < C - 1 && !seen[l + C]) opts.push(2);
        if (ly > 0 && !seen[l - C]) opts.push(3);
        if (!opts.length) { stack.pop(); continue; }
        const d = opts[(r() * opts.length) | 0];
        let n;
        if (d === 0) { ex[l] = 0; n = l + 1; }
        else if (d === 1) { ex[l - 1] = 0; n = l - 1; }
        else if (d === 2) { ez[l] = 0; n = l + C; }
        else { ez[l - C] = 0; n = l - C; }
        seen[n] = 1;
        stack.push(n);
      }
      // Aina vähintään yksi aukko itäiseen ja eteläiseen naapuripalaan.
      for (let i = 0; i < 2; i++) {
        ex[((r() * C) | 0) * C + C - 1] = 0;
        ez[(C - 1) * C + ((r() * C) | 0)] = 0;
      }
      // Iso huone.
      if (r() < 0.7) {
        const w = 2 + ((r() * 3) | 0), h = 2 + ((r() * 3) | 0), x0 = (r() * (C - w)) | 0, y0 = (r() * (C - h)) | 0;
        for (let y = y0; y < y0 + h; y++) {
          for (let x = x0; x < x0 + w; x++) {
            if (x < x0 + w - 1) ex[y * C + x] = 0;
            if (y < y0 + h - 1) ez[y * C + x] = 0;
          }
        }
      }
      // Silmukoita ja oviaukkoja, avoimilla alueilla ei sisäseiniä.
      const bx = kx * C, by = ky * C;
      for (let l = 0; l < C * C; l++) {
        const lx = l % C, ly = (l - lx) / C, cx = bx + lx, cy = by + ly, o = isOpen(cx, cy);
        if (ex[l] === 1) ex[l] = edgeLoop(o || isOpen(cx + 1, cy), r);
        if (ez[l] === 1) ez[l] = edgeLoop(o || isOpen(cx, cy + 1), r);
      }
      return { ex, ez };
    }
    function edgeX(cx, cy) {
      const kx = Math.floor(cx / C), ky = Math.floor(cy / C);
      return chunkData(kx, ky).ex[(cy - ky * C) * C + (cx - kx * C)];
    }
    function edgeZ(cx, cy) {
      const kx = Math.floor(cx / C), ky = Math.floor(cy / C);
      return chunkData(kx, ky).ez[(cy - ky * C) * C + (cx - kx * C)];
    }
    function edgeVal(cx, cy, d) {
      switch (d) {
        case 0: return edgeX(cx, cy);
        case 1: return edgeX(cx - 1, cy);
        case 2: return edgeZ(cx, cy);
        default: return edgeZ(cx, cy - 1);
      }
    }
    const pass = (cx, cy, d) => edgeVal(cx, cy, d) !== 1;
    const cellOf = (v) => Math.floor(v / CELL);

    function fixtureInfo(cx, cy) {
      if ((cx + cy) & 1) return null;
      if (Math.max(Math.abs(cx), Math.abs(cy)) <= 1) return { base: 1, flick: false };
      const r = hashF(cx, cy, 21, seed), worse = 0.012 * (level - 1);
      let base = 1, flick = false;
      if (isDark(cx, cy)) { if (r < 0.72) base = 0; else if (r < 0.9) flick = true; else base = 0.45; }
      else if (r < 0.07 + worse) base = 0;
      else if (r < 0.19 + worse * 2) flick = true;
      else if (r < 0.25 + worse * 2) base = 0.7;
      return { base, flick };
    }

    // ---------------------------------------------------------- uloskäynti
    // Satunnaiseen suuntaan noin 60 - 75 metrin päähän, kokonaiseen seinään.
    const er = G.makeRng(hashInt(level, 7, 3, seed));
    const ang = er() * Math.PI * 2, edist = 16 + er() * 5;
    const tx0 = Math.round(Math.cos(ang) * edist), ty0 = Math.round(Math.sin(ang) * edist);
    let ex = { cx: tx0, cy: ty0, d: 0 };
    search: for (let rad = 0; rad < 10; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
          for (let d = 0; d < 4; d++) {
            if (edgeVal(tx0 + dx, ty0 + dy, d) === 1) { ex = { cx: tx0 + dx, cy: ty0 + dy, d }; break search; }
          }
        }
      }
    }
    const nX = -DX[ex.d], nZ = -DZ[ex.d], wOff = CELL / 2 - T / 2;
    const ewx = (ex.cx + 0.5) * CELL + DX[ex.d] * wOff, ewz = (ex.cy + 0.5) * CELL + DZ[ex.d] * wOff;
    const exit = { x: ewx + nX * 0.75, z: ewz + nZ * 0.75, cx: ex.cx, cy: ex.cy, d: ex.d };
    const faceY = Math.atan2(nX, nZ);
    const doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 2.15), M.door);
    doorMesh.position.set(ewx + nX * 0.01, 1.075, ewz + nZ * 0.01);
    doorMesh.rotation.y = faceY;
    doorMesh.receiveShadow = true;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.25), M.sign);
    sign.position.set(ewx + nX * 0.03, 2.42, ewz + nZ * 0.03);
    sign.rotation.y = faceY;
    const exitLight = new THREE.PointLight(0xff3020, 3.5, 8, 2);
    exitLight.position.set(ewx + nX * 0.5, 2.3, ewz + nZ * 0.5);
    root.add(doorMesh, sign, exitLight);

    // ---------------------------------------------------------- palan rakentaminen
    function faceDecal(grp, cx, cy, d, geo, mat, y, travel, tilt) {
      if (cx === exit.cx && cy === exit.cy && d === exit.d) return false;
      if (edgeVal(cx, cy, d) !== 1) return false;
      const o = CELL / 2 - T / 2 - 0.012;
      const m = new THREE.Mesh(geo, mat);
      m.position.set((cx + 0.5) * CELL + DX[d] * o, y, (cy + 0.5) * CELL + DZ[d] * o);
      m.rotation.order = 'YXZ';
      m.rotation.y = Math.atan2(-DX[d], -DZ[d]);
      if (travel) {
        const th = m.rotation.y;
        if (Math.cos(th) * travel[0] - Math.sin(th) * travel[1] < 0) m.rotation.z = Math.PI;
      } else m.rotation.z = tilt || 0;
      m.receiveShadow = true;
      grp.add(m);
      return true;
    }

    function buildChunk(kx, ky) {
      const grp = new THREE.Group(), walls = new Geo(), props = new Geo(), colliders = [];
      const bx = kx * C, by = ky * C, hd = T / 2, dw = DOOR_W / 2;
      const addCol = (minX, minZ, maxX, maxZ) => colliders.push({ minX, minZ, maxX, maxZ });
      function wallBox(x0, z0, x1, z1, y0, y1) {
        walls.box(x0, y0, z0, x1, y1, z1, WALL_U, H, y0 > 0);
        if (y0 === 0) addCol(x0, z0, x1, z1);
      }
      function shelf(cx, cz, alongX, flip) {
        const hx = alongX ? 0.65 : 0.25, hz = alongX ? 0.25 : 0.65, top = 1.55, P = 0.035;
        for (const qx of [-1, 1]) {
          for (const qz of [-1, 1]) {
            const px = cx + qx * (hx - P), pz = cz + qz * (hz - P);
            props.box(px - P, 0, pz - P, px + P, top, pz + P, 1, 1, true);
          }
        }
        for (const y of [0.08, 0.48, 0.88, 1.28]) props.box(cx - hx, y, cz - hz, cx + hx, y + 0.035, cz + hz, 1, 1, true);
        const s = flip ? 1 : -1;
        for (let y = 0.14; y < top - 0.05; y += 0.13) {
          if (alongX) { const bz = cz + s * (hz - 0.012); props.box(cx - hx, y, bz - 0.012, cx + hx, y + 0.075, bz + 0.012, 1, 1, true); }
          else { const bxx = cx + s * (hx - 0.012); props.box(bxx - 0.012, y, cz - hz, bxx + 0.012, y + 0.075, cz + hz, 1, 1, true); }
        }
        addCol(cx - hx, cz - hz, cx + hx, cz + hz);
      }
      function pallets(cx, cz, r) {
        const n = 2 + ((r() * 3) | 0);
        for (let i = 0; i < n; i++) {
          const ox = (r() - 0.5) * 0.08, oz = (r() - 0.5) * 0.08, y = i * 0.15;
          props.box(cx - 0.55 + ox, y, cz - 0.45 + oz, cx + 0.55 + ox, y + 0.13, cz + 0.45 + oz, 1, 1, true);
        }
        addCol(cx - 0.6, cz - 0.5, cx + 0.6, cz + 0.5);
      }

      const fixtures = [], fixAt = new Int16Array(C * C).fill(-1);
      for (let ly = 0; ly < C; ly++) {
        for (let lx = 0; lx < C; lx++) {
          const cx = bx + lx, cy = by + ly;
          // seinä ruudun +x-reunalla
          let v = edgeX(cx, cy);
          if (v) {
            const X = (cx + 1) * CELL, za = cy * CELL - hd, zb = (cy + 1) * CELL + hd;
            if (v === 1) wallBox(X - hd, za, X + hd, zb, 0, H);
            else {
              const m = (cy + 0.5) * CELL;
              wallBox(X - hd, za, X + hd, m - dw, 0, H);
              wallBox(X - hd, m + dw, X + hd, zb, 0, H);
              wallBox(X - hd, m - dw, X + hd, m + dw, DOOR_H, H);
            }
          }
          // seinä ruudun +z-reunalla
          v = edgeZ(cx, cy);
          if (v) {
            const Z = (cy + 1) * CELL, xa = cx * CELL - hd, xb = (cx + 1) * CELL + hd;
            if (v === 1) wallBox(xa, Z - hd, xb, Z + hd, 0, H);
            else {
              const m = (cx + 0.5) * CELL;
              wallBox(xa, Z - hd, m - dw, Z + hd, 0, H);
              wallBox(m + dw, Z - hd, xb, Z + hd, 0, H);
              wallBox(m - dw, Z - hd, m + dw, Z + hd, DOOR_H, H);
            }
          }
          // pilari ruudun vasemmassa yläkulmassa, jos siihen ei liity seiniä
          if (!edgeX(cx - 1, cy - 1) && !edgeX(cx - 1, cy) && !edgeZ(cx - 1, cy - 1) && !edgeZ(cx, cy - 1)) {
            const anyOpen = isOpen(cx - 1, cy - 1) || isOpen(cx, cy - 1) || isOpen(cx - 1, cy) || isOpen(cx, cy);
            const h = hashF(cx, cy, 31, seed);
            if (anyOpen ? ((cx & 1) === 0 && (cy & 1) === 0) || h < 0.06 : h < 0.2) {
              const px = cx * CELL, pz = cy * CELL;
              wallBox(px - PILLAR, pz - PILLAR, px + PILLAR, pz + PILLAR, 0, H);
            }
          }
          // hyllyt ja lavat
          const isExit = cx === exit.cx && cy === exit.cy;
          if (!isExit && (cx !== 0 || cy !== 0)) {
            const pr = G.makeRng(hashInt(cx, cy, 41, seed));
            if (pr() < (isOpen(cx, cy) ? 0.17 : 0.035)) {
              const px = (cx + 0.5) * CELL + (pr() < 0.5 ? -0.95 : 0.95), pz = (cy + 0.5) * CELL + (pr() < 0.5 ? -0.95 : 0.95);
              if (pr() < 0.65) shelf(px, pz, pr() < 0.5, pr() < 0.5); else pallets(px, pz, pr);
            }
          }
          // loisteputki
          const fi = fixtureInfo(cx, cy);
          if (fi) {
            fixAt[ly * C + lx] = fixtures.length;
            fixtures.push({ x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL, base: fi.base, flick: fi.flick, seed: hashF(cx, cy, 23, seed) * 1000, level: fi.base, slot: null, want: 0, score: 0 });
          }
          // nuolet kohti uloskäyntiä ja seinäkirjoitukset
          const hdec = hashF(cx, cy, 51, seed);
          if (hdec < 0.08) {
            const d = hashInt(cx, cy, 52, seed) % 4;
            const ax = d < 2 ? 0 : 1, az = d < 2 ? 1 : 0;
            const vx = exit.x - (cx + 0.5) * CELL, vz = exit.z - (cy + 0.5) * CELL, vl = Math.hypot(vx, vz) || 1;
            const dot = (ax * vx + az * vz) / vl;
            if (Math.abs(dot) > 0.45) {
              const s = dot > 0 ? 1 : -1;
              faceDecal(grp, cx, cy, d, SG.arrow, M.arrows[hashInt(cx, cy, 55, seed) % M.arrows.length], 1.35 + hdec * 3, [ax * s, az * s]);
            }
          } else if (hdec > 0.983) {
            const idx = hashInt(cx, cy, 53, seed) % M.texts.length;
            faceDecal(grp, cx, cy, hashInt(cx, cy, 54, seed) % 4, SG.text, M.texts[idx], 1.3 + (hdec - 0.983) * 25, null, (hashF(cx, cy, 56, seed) - 0.5) * 0.12);
          }
        }
      }
      // Ensimmäisen tason alkuun vihjeet: nuolet ja musiikki.
      if (kx === 0 && ky === 0 && level === 1) {
        let n = 0;
        for (let d = 0; d < 4 && n < 2; d++) {
          if (faceDecal(grp, 0, 0, d, SG.text, M.texts[n], 1.55, null, n ? 0.04 : -0.03)) n++;
        }
      }
      const wm = walls.mesh(M.wall);
      if (wm) grp.add(wm);
      const pm = props.mesh(M.wood);
      if (pm) grp.add(pm);

      const x0 = bx * CELL, z0 = by * CELL, x1 = x0 + CS, z1 = z0 + CS;
      const fl = new Geo();
      fl.quad([x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [0, 1, 0],
        [[x0 / 2.2, z0 / 2.2], [x0 / 2.2, z1 / 2.2], [x1 / 2.2, z1 / 2.2], [x1 / 2.2, z0 / 2.2]]);
      const ce = new Geo();
      ce.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0],
        [[x0 / 1.2, z0 / 1.2], [x1 / 1.2, z0 / 1.2], [x1 / 1.2, z1 / 1.2], [x0 / 1.2, z1 / 1.2]]);
      grp.add(fl.mesh(M.floor, false), ce.mesh(M.ceil, false));

      const panels = new THREE.InstancedMesh(SG.panel, M.panel, Math.max(1, fixtures.length));
      panels.count = fixtures.length;
      const mtx = new THREE.Matrix4(), col = new THREE.Color(1, 1, 1);
      fixtures.forEach((f, i) => {
        mtx.makeTranslation(f.x, H - 0.022, f.z);
        panels.setMatrixAt(i, mtx);
        panels.setColorAt(i, col);
      });
      panels.instanceMatrix.needsUpdate = true;
      panels.computeBoundingSphere();
      grp.add(panels);
      root.add(grp);
      return { kx, ky, grp, colliders, fixtures, fixAt, panels };
    }

    const loaded = new Map();
    function unload(k, ch) {
      root.remove(ch.grp);
      ch.grp.traverse((o) => {
        if (o.geometry && o.geometry !== SG.panel && o.geometry !== SG.arrow && o.geometry !== SG.text) o.geometry.dispose();
      });
      ch.panels.dispose();
      for (const f of ch.fixtures) if (f.slot) { f.slot.f = null; f.slot.w = 0; f.slot = null; }
      loaded.delete(k);
    }
    // Pidä palat valmiina pelaajan ympärillä: lähimmät heti, kauempana yksi pala per kuva.
    function update(px, pz) {
      const pkx = Math.floor(px / CS), pky = Math.floor(pz / CS);
      for (const [k, ch] of loaded) {
        if (Math.max(Math.abs(ch.kx - pkx), Math.abs(ch.ky - pky)) > KEEP_R) unload(k, ch);
      }
      let best = null, bd = 99;
      for (let dy = -LOAD_R; dy <= LOAD_R; dy++) {
        for (let dx = -LOAD_R; dx <= LOAD_R; dx++) {
          const kx = pkx + dx, ky = pky + dy, k = ckey(kx, ky);
          if (loaded.has(k)) continue;
          const dd = Math.max(Math.abs(dx), Math.abs(dy));
          if (dd <= 1) loaded.set(k, buildChunk(kx, ky));
          else if (dd < bd) { bd = dd; best = [kx, ky]; }
        }
      }
      if (best) loaded.set(ckey(best[0], best[1]), buildChunk(best[0], best[1]));
      if (data.size > 400) {
        for (const k of data.keys()) {
          const kx = Math.floor(k / 65536) - 32768, ky = (k % 65536) - 32768;
          if (Math.max(Math.abs(kx - pkx), Math.abs(ky - pky)) > 6) data.delete(k);
        }
        lastK = -1;
      }
    }
    function loadAll(px, pz) {
      const pkx = Math.floor(px / CS), pky = Math.floor(pz / CS);
      for (let dy = -LOAD_R; dy <= LOAD_R; dy++) {
        for (let dx = -LOAD_R; dx <= LOAD_R; dx++) {
          const k = ckey(pkx + dx, pky + dy);
          if (!loaded.has(k)) loaded.set(k, buildChunk(pkx + dx, pky + dy));
        }
      }
    }

    // ---------------------------------------------------------- kyselyt
    const nearOut = [];
    function collidersNear(x, z) {
      nearOut.length = 0;
      const r = 1.2;
      const kx0 = Math.floor((x - r - 0.5) / CS), kx1 = Math.floor((x + r + 0.5) / CS);
      const ky0 = Math.floor((z - r - 0.5) / CS), ky1 = Math.floor((z + r + 0.5) / CS);
      for (let ky = ky0; ky <= ky1; ky++) {
        for (let kx = kx0; kx <= kx1; kx++) {
          const ch = loaded.get(ckey(kx, ky));
          if (!ch) continue;
          for (const c of ch.colliders) {
            if (c.maxX < x - r || c.minX > x + r || c.maxZ < z - r || c.minZ > z + r) continue;
            nearOut.push(c);
          }
        }
      }
      return nearOut;
    }
    function fixtureAt(cx, cy) {
      const kx = Math.floor(cx / C), ky = Math.floor(cy / C), ch = loaded.get(ckey(kx, ky));
      if (!ch) return null;
      const i = ch.fixAt[(cy - ky * C) * C + (cx - kx * C)];
      return i < 0 ? null : ch.fixtures[i];
    }
    // Kuinka valoisaa kohdassa (x, z) on (0 = pimeää).
    function lightAt(x, z) {
      const cx = cellOf(x), cy = cellOf(z);
      let s = 0;
      for (let y = cy - 2; y <= cy + 2; y++) {
        for (let xx = cx - 2; xx <= cx + 2; xx++) {
          const f = fixtureAt(xx, y);
          if (f) s += f.level * Math.max(0, 1 - Math.hypot(f.x - x, f.z - z) / 6);
        }
      }
      return s;
    }

    // Voiko reunan ylittää kohdassa (x, z)? Oviaukosta pääsee vain aukon kohdalta.
    function crossOK(cx, cy, d, x, z) {
      const v = edgeVal(cx, cy, d);
      if (v === 0) return true;
      if (v === 1) return false;
      const along = d < 2 ? z - (cy + 0.5) * CELL : x - (cx + 0.5) * CELL;
      return Math.abs(along) < DOOR_W / 2;
    }
    // Näköyhteys kahden pisteen välillä (seinät estävät, pilarit eivät).
    function los(x0, z0, x1, z1) {
      const dx = x1 - x0, dz = z1 - z0, steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
      let pcx = cellOf(x0), pcy = cellOf(z0);
      for (let i = 1; i <= steps; i++) {
        const k = i / steps, x = x0 + dx * k, z = z0 + dz * k, cx = cellOf(x), cy = cellOf(z);
        if (cx === pcx && cy === pcy) continue;
        const ddx = cx > pcx ? 0 : 1, ddz = cy > pcy ? 2 : 3;
        if (cx !== pcx && cy !== pcy) {
          const a = crossOK(pcx, pcy, ddx, x, z) && crossOK(cx, pcy, ddz, x, z);
          const b = crossOK(pcx, pcy, ddz, x, z) && crossOK(pcx, cy, ddx, x, z);
          if (!a && !b) return false;
        } else if (cx !== pcx) {
          if (!crossOK(pcx, pcy, ddx, x, z)) return false;
        } else if (!crossOK(pcx, pcy, ddz, x, z)) return false;
        pcx = cx; pcy = cy;
      }
      return true;
    }

    // Reitinhaku ikkunassa: f = { ox, oy, S, d }, d = askelmäärä lähteestä (-1 = ei yhteyttä).
    const q = new Int32Array(WIN * WIN);
    function bfsWindow(sx, sy, f) {
      const S = f.S, dist = f.d;
      dist.fill(-1);
      const lx0 = sx - f.ox, ly0 = sy - f.oy;
      if (lx0 < 0 || ly0 < 0 || lx0 >= S || ly0 >= S) return f;
      let h = 0, t = 0;
      const s = ly0 * S + lx0;
      dist[s] = 0; q[t++] = s;
      while (h < t) {
        const c = q[h++], lx = c % S, ly = (c - lx) / S, cx = f.ox + lx, cy = f.oy + ly, dc = dist[c] + 1;
        if (lx < S - 1 && dist[c + 1] < 0 && edgeX(cx, cy) !== 1) { dist[c + 1] = dc; q[t++] = c + 1; }
        if (lx > 0 && dist[c - 1] < 0 && edgeX(cx - 1, cy) !== 1) { dist[c - 1] = dc; q[t++] = c - 1; }
        if (ly < S - 1 && dist[c + S] < 0 && edgeZ(cx, cy) !== 1) { dist[c + S] = dc; q[t++] = c + S; }
        if (ly > 0 && dist[c - S] < 0 && edgeZ(cx, cy - 1) !== 1) { dist[c - S] = dc; q[t++] = c - S; }
      }
      return f;
    }
    function flowAt(f, cx, cy) {
      const lx = cx - f.ox, ly = cy - f.oy;
      if (lx < 0 || ly < 0 || lx >= f.S || ly >= f.S) return -1;
      return f.d[ly * f.S + lx];
    }
    // Seuraava kohde, kun kuljetaan reittikenttää pitkin kohti sen lähdettä.
    const stepOut = { x: 0, z: 0 };
    function nextStep(x, z, f) {
      const cx = cellOf(x), cy = cellOf(z), cur = flowAt(f, cx, cy);
      stepOut.x = (cx + 0.5) * CELL;
      stepOut.z = (cy + 0.5) * CELL;
      if (cur <= 0) return stepOut;
      let best = -1, bd = cur;
      for (let d = 0; d < 4; d++) {
        if (!pass(cx, cy, d)) continue;
        const v = flowAt(f, cx + DX[d], cy + DZ[d]);
        if (v >= 0 && v < bd) { bd = v; best = d; }
      }
      if (best < 0) return stepOut;
      const k = edgeVal(cx, cy, best) === 2 ? CELL / 2 + 0.5 : CELL;
      stepOut.x += DX[best] * k;
      stepOut.z += DZ[best] * k;
      return stepOut;
    }

    // ---------------------------------------------------------- valot
    const pool = [];
    for (let i = 0; i < POOL; i++) {
      const L = new THREE.PointLight(0xffefc2, 0, LIGHT_R, 2);
      L.position.set(0, H - 0.3, 0);
      root.add(L);
      pool.push({ L, f: null, w: 0 });
    }
    let frame = 0;
    const cand = [], col = new THREE.Color();
    // effects: olentojen vaikutus valoihin, { x, z, kind: 'hunt' (räpsyvät) | 'dim' (himmenevät) }
    function updateLights(dt, t, camPos, fwd, effects) {
      frame++;
      for (const ch of loaded.values()) {
        const fx = ch.fixtures;
        for (let i = 0; i < fx.length; i++) {
          const f = fx[i];
          let lv = f.base;
          if (lv > 0 && f.flick) lv *= flicker(t, f.seed);
          for (let e = 0; e < effects.length && lv > 0; e++) {
            const ef = effects[e], d = Math.hypot(f.x - ef.x, f.z - ef.z);
            if (ef.kind === 'hunt' && d < 11) {
              const k = 1 - d / 11, h = hash1(Math.floor(t * (10 + 20 * k)) + f.seed * 1.7);
              lv *= h < 0.25 + 0.55 * k ? 0.02 : 1 - 0.4 * k;
            } else if (ef.kind === 'dim' && d < 7) lv *= 0.12 + 0.88 * (d / 7);
          }
          f.level = lv;
          const v = 0.05 + lv * 2.6;
          ch.panels.setColorAt(i, col.setRGB(v, v * 0.97, v * 0.8));
        }
        if (ch.panels.instanceColor) ch.panels.instanceColor.needsUpdate = true;
      }

      cand.length = 0;
      const pcx = cellOf(camPos.x), pcy = cellOf(camPos.z), R = 5;
      for (let y = pcy - R; y <= pcy + R; y++) {
        for (let x = pcx - R; x <= pcx + R; x++) {
          const f = fixtureAt(x, y);
          if (!f || f.base <= 0) continue;
          const dx = f.x - camPos.x, dz = f.z - camPos.z, d = Math.hypot(dx, dz);
          const dot = d > 0.01 ? (dx * fwd.x + dz * fwd.z) / d : 1;
          f.score = d * (dot < -0.25 ? 1.9 : dot < 0.3 ? 1.25 : 1);
          cand.push(f);
        }
      }
      cand.sort((a, b) => a.score - b.score);
      const n = Math.min(POOL, cand.length);
      for (let i = 0; i < n; i++) cand[i].want = frame;
      for (const s of pool) {
        if (!s.f) continue;
        if (s.f.want === frame) s.w = Math.min(1, s.w + dt * 3);
        else {
          s.w -= dt * 3;
          if (s.w <= 0) { s.f.slot = null; s.f = null; s.w = 0; }
        }
      }
      for (let i = 0; i < n; i++) {
        const f = cand[i];
        if (f.slot) continue;
        let s = null;
        for (const p of pool) if (!p.f) { s = p; break; }
        if (!s) break;
        s.f = f; f.slot = s; s.w = 0;
        s.L.position.set(f.x, H - 0.3, f.z);
      }
      let local = 0;
      for (const s of pool) {
        if (!s.f) { s.L.intensity = 0; continue; }
        s.L.intensity = s.f.level * LIGHT_I * s.w;
        const d = Math.hypot(s.f.x - camPos.x, s.f.z - camPos.z);
        local += s.f.level * s.w * Math.max(0, 1 - d / 8);
      }
      world.local = Math.min(1.5, local);
      exitLight.intensity = 3.5 * (0.85 + 0.15 * hash1(Math.floor(t * 20)));
    }

    function dispose() {
      for (const [k, ch] of loaded) unload(k, ch);
      scene.remove(root);
      doorMesh.geometry.dispose();
      sign.geometry.dispose();
      data.clear();
    }

    // aloitussuunta: johonkin avoimeen suuntaan
    const YAW = [-Math.PI / 2, Math.PI / 2, Math.PI, 0];
    const openDirs = [0, 1, 2, 3].filter((d) => pass(0, 0, d));
    const startYaw = openDirs.length ? YAW[openDirs[hashInt(level, 9, 9, seed) % openDirs.length]] : 0;

    const world = {
      CELL, H, WIN, level, exit, local: 1, root,
      start: { x: 0.5 * CELL, z: 0.5 * CELL, yaw: startYaw },
      cellOf, pass, edgeVal, los, bfsWindow, flowAt, nextStep, collidersNear, lightAt,
      update, loadAll, updateLights, dispose,
      get chunkCount() { return loaded.size; },
    };
    return world;
  };
})();
