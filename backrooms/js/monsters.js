/* Olennot. Jokaisella on oma tapansa löytää pelaaja:
   - Varjo: pitkä tumma hymyilijä. Ensin tarkkailee kaukaa, sitten jahtaa. Näkee ja kuulee. Valot räpsyvät sen lähellä.
   - Kuulija: kalpea, sokea ja pitkäraajainen. Ei näe mitään, mutta juoksee kohti jokaista ääntä. Hiipimällä (C) se ei kuule.
   - Mallinukke: liikkuu vain silloin, kun et katso sitä. Pimeässä se liikkuu, vaikka katsoisit.
   Jokaisella olennolla: update(dt, t, g) palauttaa tapahtumat, ja reset(level) aloittaa tason alusta. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});
  const rand = Math.random;

  // ---------------------------------------------------------- yhteiset apurit
  // Ruudut pelaajan reittikentästä, joiden etäisyys on minD..maxD ja jotka läpäisevät testin.
  function cellsBetween(g, minD, maxD, test) {
    const f = g.flow, S = f.S, out = [];
    for (let i = 0; i < S * S; i++) {
      const d = f.d[i];
      if (d < minD || d > maxD) continue;
      const cx = f.ox + (i % S), cy = f.oy + ((i / S) | 0);
      if (!test || test(cx, cy)) out.push([cx, cy]);
    }
    return out;
  }
  const pick = (list) => (list.length ? list[(rand() * list.length) | 0] : null);

  class Monster {
    constructor(scene, kind, name) {
      this.kind = kind;
      this.name = name;
      this.group = new THREE.Group();
      this.group.visible = false;
      scene.add(this.group);
      this.events = [];
      this.x = this.z = -999;
      this.dist = 999;
      this.moving = false;
      this.state = 'idle';
      this.timer = 1e9;
      this.myFlow = null;
      this.flowKey = '';
    }
    get active() { return this.state !== 'idle' && this.state !== 'off'; }
    place(W, cx, cy) {
      this.x = (cx + 0.5) * W.CELL;
      this.z = (cy + 0.5) * W.CELL;
      this.group.visible = true;
      this.group.position.set(this.x, 0, this.z);
    }
    hide(wait) {
      this.state = wait === Infinity ? 'off' : 'idle';
      this.timer = wait;
      this.group.visible = false;
      this.x = this.z = -999;
      this.dist = 999;
      this.moving = false;
    }
    face(dx, dz) { if (dx || dz) this.group.rotation.y = Math.atan2(dx, dz); }
    cell(W) { return [W.cellOf(this.x), W.cellOf(this.z)]; }
    // Oma reittikenttä kohteeseen (cx, cy), samassa ikkunassa kuin pelaajan kenttä.
    flowTo(g, cx, cy) {
      const f = g.flow, key = f.ox + ',' + f.oy + ',' + cx + ',' + cy;
      if (key !== this.flowKey) {
        if (!this.myFlow) this.myFlow = { ox: 0, oy: 0, S: f.S, d: new Int16Array(f.S * f.S) };
        this.myFlow.ox = f.ox;
        this.myFlow.oy = f.oy;
        g.world.bfsWindow(cx, cy, this.myFlow);
        this.flowKey = key;
      }
      return this.myFlow;
    }
    // Liiku kohti pistettä; palauttaa jäljellä olevan matkan.
    stepToward(tx, tz, sp, dt) {
      const mx = tx - this.x, mz = tz - this.z, ml = Math.hypot(mx, mz);
      this.moving = ml > 0.05;
      if (this.moving) {
        const s = Math.min(ml, sp * dt);
        this.x += (mx / ml) * s;
        this.z += (mz / ml) * s;
      }
      return ml;
    }
    // Liian kaukana tai ikkunan ulkopuolella oleva olento katoaa ja palaa myöhemmin.
    tooFar(g, limit) {
      const [cx, cy] = this.cell(g.world), d = g.world.flowAt(g.flow, cx, cy);
      return d < 0 || d > limit;
    }
    lightEffect() { return null; }
    distortion() { return 0; }
    threat() { return 0; }
  }

  // ======================================================== VARJO
  class Varjo extends Monster {
    constructor(scene) {
      super(scene, 'varjo', 'Varjo');
      this.headY = 2.22;
      const g = this.group;
      const mat = new THREE.MeshLambertMaterial({ color: 0x0b0907 });
      const add = (geo, x, y, z, parent) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        (parent || g).add(m);
        return m;
      };
      add(new THREE.CylinderGeometry(0.17, 0.1, 0.95, 8), 0, 1.5, 0);
      add(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8), 0, 1.0, 0);
      this.legs = [-1, 1].map((s) => {
        const p = new THREE.Group();
        p.position.set(s * 0.08, 1.02, 0);
        g.add(p);
        add(new THREE.CylinderGeometry(0.05, 0.035, 1.02, 6), 0, -0.51, 0, p);
        return p;
      });
      this.arms = [-1, 1].map((s) => {
        const p = new THREE.Group();
        p.position.set(s * 0.23, 1.92, 0);
        p.rotation.z = s * 0.08;
        g.add(p);
        add(new THREE.CylinderGeometry(0.04, 0.025, 1.3, 6), 0, -0.65, 0, p);
        for (let i = -1; i <= 1; i++) {
          const f = add(new THREE.CylinderGeometry(0.01, 0.004, 0.24, 4), i * 0.018, -1.4, 0, p);
          f.rotation.z = i * 0.15;
        }
        return p;
      });
      this.head = new THREE.Group();
      this.head.position.set(0, 2.06, 0);
      g.add(this.head);
      add(new THREE.CylinderGeometry(0.035, 0.045, 0.18, 6), 0, -0.04, 0, this.head);
      const skull = add(new THREE.SphereGeometry(0.15, 14, 10), 0, 0.14, 0, this.head);
      skull.scale.set(0.9, 1.3, 0.95);
      const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.8) });
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
        e.position.set(s * 0.052, 0.17, 0.127);
        this.head.add(e);
      }
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.07, 0.007, 4, 18, Math.PI),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.5, 2.2) })
      );
      smile.position.set(0, 0.09, 0.138);
      smile.rotation.z = Math.PI;
      this.head.add(smile);
      this.walk = 0;
      this.twist = 0;
      this.twistT = 0;
    }

    reset(level) {
      this.hide(level === 1 ? 24 + rand() * 10 : 14 + rand() * 8);
      this.level = level;
      this.stalks = level === 1 ? 0 : 1;
      this.hunts = level - 1;
      this.seen = 0;
      this.lost = 0;
      this.lastKnown = null;
    }

    startStalk(g) {
      const W = g.world, P = g.player.pos, fw = g.forward;
      const any = [], front = [];
      for (const c of cellsBetween(g, 4, 10)) {
        const x = (c[0] + 0.5) * W.CELL, z = (c[1] + 0.5) * W.CELL, ex = x - P.x, ez = z - P.z, e = Math.hypot(ex, ez);
        if (e < 11 || e > 30 || !W.los(x, z, P.x, P.z)) continue;
        any.push(c);
        if ((ex * fw.x + ez * fw.z) / e > 0.55) front.push(c);
      }
      const c = pick(front.length && rand() < 0.75 ? front : any.length ? any : cellsBetween(g, 5, 8));
      if (!c) return false;
      this.place(W, c[0], c[1]);
      this.state = 'stalk';
      this.timer = 22;
      this.seen = 0;
      return true;
    }

    startHunt(g) {
      const W = g.world, P = g.player.pos;
      const good = cellsBetween(g, 7, 11, (cx, cy) => !W.los((cx + 0.5) * W.CELL, (cy + 0.5) * W.CELL, P.x, P.z));
      const c = pick(good.length ? good : cellsBetween(g, 5, 14));
      if (!c) return false;
      this.place(W, c[0], c[1]);
      this.state = 'hunt';
      this.hunts++;
      this.timer = Math.min(48, 30 + this.hunts * 4);
      this.lost = 0;
      this.lastKnown = g.playerCell.slice();
      this.events.push('huntStart');
      return true;
    }

    update(dt, t, g) {
      const ev = this.events;
      ev.length = 0;
      const W = g.world, P = g.player.pos;
      this.timer -= dt;
      if (this.state === 'idle') {
        if (this.timer <= 0) {
          const huntNext = this.stalks >= 2 || (this.hunts > this.level - 1 && rand() < 0.65);
          if (!(huntNext ? this.startHunt(g) : this.startStalk(g))) this.timer = 3;
        }
        return ev;
      }
      if (this.state === 'off') return ev;
      let dx = P.x - this.x, dz = P.z - this.z, dist = Math.hypot(dx, dz);
      this.dist = dist;

      if (this.state === 'stalk') {
        const canSee = dist < 34 && W.los(this.x, this.z, P.x, P.z);
        const fw = g.forward;
        const dot = canSee && dist > 0.01 ? -(dx * fw.x + dz * fw.z) / dist : -1;
        if (dot > 0.93) this.seen += dt;
        this.face(dx, dz);
        this.animate(dt, false);
        if (this.seen > 0.9 || dist < 7.5) {
          ev.push('vanishSeen');
          this.stalks++;
          this.hide(16 + rand() * 14);
        } else if (this.timer <= 0 || this.tooFar(g, 18)) {
          ev.push('vanish');
          this.stalks++;
          this.hide(10 + rand() * 10);
        }
        return ev;
      }

      // jahti
      const see = dist < 30 && W.los(this.x, this.z, P.x, P.z);
      if (see) { this.lost = 0; this.lastKnown = g.playerCell.slice(); }
      else if (g.noise > 0) {
        // Se kuulee askeleet: kävely hämää vähän, juoksu ei lainkaan.
        this.lastKnown = g.playerCell.slice();
        if (g.noise < 15) this.lost += dt * 0.3;
      } else this.lost += dt;

      let tx, tz;
      if (see) { tx = P.x; tz = P.z; }
      else {
        const lk = this.lastKnown;
        const flow = lk[0] === g.playerCell[0] && lk[1] === g.playerCell[1] ? g.flow : this.flowTo(g, lk[0], lk[1]);
        const s = W.nextStep(this.x, this.z, flow);
        tx = s.x; tz = s.z;
      }
      const sp = see ? Math.min(4.7, 3.4 + this.hunts * 0.25) : 2.9;
      const mx = tx - this.x, mz = tz - this.z;
      this.stepToward(tx, tz, sp, dt);
      if (see || !this.moving) this.face(dx, dz); else this.face(mx, mz);
      this.animate(dt, this.moving);

      dx = P.x - this.x; dz = P.z - this.z; dist = Math.hypot(dx, dz);
      this.dist = dist;
      if (dist < 0.95) { ev.push('caught'); return ev; }
      if (this.timer <= 0 || this.lost > 7 || this.tooFar(g, 16)) {
        ev.push('vanish');
        this.hide(Math.max(12, 30 - this.hunts * 3) + rand() * 12);
      }
      return ev;
    }

    animate(dt, walking) {
      if (walking) this.walk += dt * 8;
      const s = walking ? Math.sin(this.walk) : 0;
      this.legs[0].rotation.x = s * 0.6;
      this.legs[1].rotation.x = -s * 0.6;
      const reach = this.state === 'hunt' || this.state === 'caught' ? -0.9 : 0;
      this.arms[0].rotation.x = reach - s * 0.3;
      this.arms[1].rotation.x = reach + s * 0.3;
      if (rand() < dt * (walking ? 4 : 1)) { this.twist = (rand() - 0.5) * 1.1; this.twistT = 0.08 + rand() * 0.25; }
      this.twistT -= dt;
      const tw = this.twistT > 0 ? this.twist : 0;
      this.head.rotation.z += (tw - this.head.rotation.z) * Math.min(1, dt * 35);
      this.head.rotation.x = walking ? -0.2 : 0.12;
      this.group.position.set(this.x, walking ? Math.abs(s) * 0.06 : 0, this.z);
    }

    scare(dt) { this.animate(dt, false); }

    lightEffect() {
      if (this.state === 'hunt') return { x: this.x, z: this.z, kind: 'hunt' };
      if (this.state === 'stalk') return { x: this.x, z: this.z, kind: 'dim' };
      return null;
    }
    distortion() {
      if (this.state === 'hunt') return Math.pow(Math.max(0, Math.min(1, (18 - this.dist) / 16)), 1.4) * 0.8;
      if (this.state === 'stalk') return this.seen > 0 ? 0.1 + this.seen * 0.3 : 0.03;
      return 0;
    }
    threat() { return this.state === 'hunt' ? Math.max(0, 1 - this.dist / 20) : 0; }
  }

  // ======================================================== KUULIJA
  class Kuulija extends Monster {
    constructor(scene) {
      super(scene, 'kuulija', 'Kuulija');
      this.headY = 0.75;
      this.headFwd = 0.6; // pää on kaukana vartalon edessä
      const g = this.group;
      this.body = new THREE.Group();
      g.add(this.body);
      const mat = new THREE.MeshLambertMaterial({ color: 0xbdb5a3 });
      const dark = new THREE.MeshBasicMaterial({ color: 0x0a0505 });
      const tooth = new THREE.MeshLambertMaterial({ color: 0xf0ead8 });
      const add = (geo, m, x, y, z, parent) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        o.castShadow = true;
        (parent || this.body).add(o);
        return o;
      };
      // Pitkä kumara selkä ja kylkiluut.
      const torso = add(new THREE.CylinderGeometry(0.15, 0.12, 1.0, 10), mat, 0, 0.92, -0.05);
      torso.rotation.x = Math.PI / 2 - 0.25;
      for (let i = 0; i < 5; i++) {
        const rib = add(new THREE.TorusGeometry(0.15, 0.012, 4, 10, Math.PI), mat, 0, 0.9 + i * 0.02, -0.3 + i * 0.12);
        rib.rotation.y = Math.PI / 2;
        rib.rotation.z = -Math.PI / 2;
      }
      const neck = add(new THREE.CylinderGeometry(0.05, 0.065, 0.3, 8), mat, 0, 0.92, 0.47);
      neck.rotation.x = -0.45;
      // Pää ilman silmiä, vain suu.
      this.head = new THREE.Group();
      this.head.position.set(0, 0.78, 0.55);
      this.body.add(this.head);
      const skull = add(new THREE.SphereGeometry(0.15, 12, 10), mat, 0, 0, 0, this.head);
      skull.scale.set(0.85, 0.8, 1.35);
      add(new THREE.BoxGeometry(0.2, 0.03, 0.08), dark, 0, -0.06, 0.15, this.head);
      this.jaw = new THREE.Group();
      this.jaw.position.set(0, -0.07, 0.05);
      this.head.add(this.jaw);
      const jawM = add(new THREE.SphereGeometry(0.11, 10, 6), mat, 0, -0.02, 0.08, this.jaw);
      jawM.scale.set(0.9, 0.35, 1.2);
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2.2;
        const tt = add(new THREE.ConeGeometry(0.012, 0.05, 4), tooth, Math.sin(a) * 0.09, -0.045, 0.1 + Math.cos(a) * 0.08, this.head);
        tt.rotation.x = Math.PI;
        const tb = add(new THREE.ConeGeometry(0.011, 0.04, 4), tooth, Math.sin(a) * 0.08, 0.0, 0.11 + Math.cos(a) * 0.07, this.jaw);
        tb.rotation.x = 0;
      }
      // Neljä pitkää hämähäkkimäistä raajaa: polvi korkealla, jalka levällään.
      this.legs = [];
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        const p = new THREE.Group();
        p.position.set(sx * 0.12, 0.92, sz * 0.38 - 0.05);
        this.body.add(p);
        const knee = [sx * 0.5, 0.4], foot = [sx * 0.72, -0.92];
        const up = add(new THREE.CylinderGeometry(0.035, 0.03, Math.hypot(knee[0], knee[1]), 6), mat, knee[0] / 2, knee[1] / 2, 0, p);
        up.rotation.z = Math.atan2(-knee[0], knee[1]);
        const lv = [foot[0] - knee[0], foot[1] - knee[1]];
        const lo = add(new THREE.CylinderGeometry(0.028, 0.012, Math.hypot(lv[0], lv[1]), 6), mat, (knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2, 0, p);
        lo.rotation.z = Math.atan2(-lv[0], lv[1]);
        add(new THREE.SphereGeometry(0.04, 6, 5), mat, knee[0], knee[1], 0, p);
        this.legs.push(p);
      }
      this.walk = 0;
      this.clickT = 0;
    }

    reset(level, index) {
      this.level = level;
      this.index = index;
      this.headY = 0.75;
      this.body.rotation.x = 0;
      if (index > 0 && level < 3) { this.hide(Infinity); return; }
      this.hide(level === 1 ? 38 + rand() * 10 : 16 + rand() * 10 + index * 25);
      this.tx = this.tz = 0;
      this.roamCell = null;
      this.life = 0;
    }

    spawn(g) {
      const W = g.world, P = g.player.pos;
      const c = pick(cellsBetween(g, 6, 11, (cx, cy) => !W.los((cx + 0.5) * W.CELL, (cy + 0.5) * W.CELL, P.x, P.z)));
      if (!c) return false;
      this.place(W, c[0], c[1]);
      this.state = 'roam';
      this.roamCell = null;
      this.life = 80 + rand() * 40;
      return true;
    }

    pickRoam(g) {
      const W = g.world, [cx, cy] = this.cell(W);
      // Vaeltaa, mutta hakeutuu hiljalleen pelaajaa kohti.
      const P = g.playerCell, bias = rand() < 0.45;
      const tx = bias ? P[0] + ((rand() * 7) | 0) - 3 : cx + ((rand() * 11) | 0) - 5;
      const ty = bias ? P[1] + ((rand() * 7) | 0) - 3 : cy + ((rand() * 11) | 0) - 5;
      this.roamCell = [tx, ty];
      this.roamT = 12;
    }

    update(dt, t, g) {
      const ev = this.events;
      ev.length = 0;
      if (this.state === 'off') return ev;
      const W = g.world, P = g.player.pos;
      this.timer -= dt;
      if (this.state === 'idle') {
        if (this.timer <= 0 && !this.spawn(g)) this.timer = 3;
        return ev;
      }
      let dist = Math.hypot(P.x - this.x, P.z - this.z);
      this.dist = dist;
      this.life -= dt;

      // Kuulo: juoksu kuuluu kauas, kävely lähelle, hiipiminen ja paikallaan olo ei lainkaan.
      if (g.noise > 0) {
        let r = g.noise * (1 + (this.level - 1) * 0.08);
        if (!W.los(this.x, this.z, P.x, P.z)) r *= 0.65;
        if (dist < r) {
          if (this.state !== 'hunt') ev.push('screech');
          this.state = 'hunt';
          this.huntT = 0;
          this.tx = P.x;
          this.tz = P.z;
        }
      }

      if (this.state === 'roam') {
        if (!this.roamCell || (this.roamT -= dt) <= 0) this.pickRoam(g);
        const f = this.flowTo(g, this.roamCell[0], this.roamCell[1]);
        const [cx, cy] = this.cell(W);
        if (W.flowAt(f, cx, cy) <= 0) this.pickRoam(g);
        else {
          const s = W.nextStep(this.x, this.z, f);
          this.face(s.x - this.x, s.z - this.z);
          this.stepToward(s.x, s.z, 1.5, dt);
        }
      } else if (this.state === 'hunt') {
        const sp = Math.min(5.4, 4.6 + (this.level - 1) * 0.2);
        const tcx = W.cellOf(this.tx), tcy = W.cellOf(this.tz);
        const rem = Math.hypot(this.tx - this.x, this.tz - this.z);
        let gx, gz;
        if (rem < 6 && W.los(this.x, this.z, this.tx, this.tz)) { gx = this.tx; gz = this.tz; }
        else {
          const s = W.nextStep(this.x, this.z, this.flowTo(g, tcx, tcy));
          gx = s.x; gz = s.z;
        }
        this.face(gx - this.x, gz - this.z);
        this.stepToward(gx, gz, sp, dt);
        this.huntT += dt;
        if (rem < 0.6 || this.huntT > 10) { this.state = 'sniff'; this.timer = 2.5 + rand(); }
      } else if (this.state === 'sniff') {
        this.moving = false;
        this.group.rotation.y += Math.sin(t * 3) * dt * 1.5;
        if (this.timer <= 0) { this.state = 'roam'; this.roamCell = null; }
      }
      this.animate(dt, t);

      dist = Math.hypot(P.x - this.x, P.z - this.z);
      this.dist = dist;
      // Se törmää sinuun, tai kuulee sinut aivan vierestä.
      if (dist < 0.75 || (dist < 1.7 && g.noise > 0 && this.state !== 'roam')) { ev.push('caught'); return ev; }

      // Naksutus, jolla sen voi paikantaa.
      this.clickT -= dt;
      if (this.clickT <= 0) {
        ev.push('click');
        this.clickT = this.state === 'hunt' ? 0.35 + rand() * 0.2 : 0.9 + rand() * 1.2;
      }
      if ((this.life <= 0 && this.state === 'roam') || this.tooFar(g, 18)) {
        this.hide(25 + rand() * 20);
      }
      return ev;
    }

    animate(dt, t) {
      const fast = this.state === 'hunt';
      if (this.moving) this.walk += dt * (fast ? 14 : 6);
      const s = Math.sin(this.walk);
      this.legs[0].rotation.x = s * 0.45; this.legs[3].rotation.x = s * 0.45;
      this.legs[1].rotation.x = -s * 0.45; this.legs[2].rotation.x = -s * 0.45;
      this.body.position.y = this.moving ? Math.abs(s) * 0.05 : 0;
      this.body.rotation.z = this.moving ? s * 0.05 : 0;
      const open = this.state === 'hunt' ? 0.5 + 0.2 * Math.sin(t * 20) : 0.08 + 0.05 * Math.sin(t * 2);
      this.jaw.rotation.x = open;
      this.head.rotation.y = this.state === 'sniff' ? Math.sin(t * 5) * 0.6 : 0;
      this.head.rotation.x = this.state === 'hunt' ? -0.15 : 0.1;
      this.group.position.set(this.x, 0, this.z);
    }

    // Kiinni jäädessä se ponnistaa kasvoille.
    scare(dt, k) {
      this.jaw.rotation.x = 0.9;
      this.body.position.y = Math.min(0.85, k * 2.5);
      this.body.rotation.x = -Math.min(0.5, k * 1.5);
      this.headY = 0.8 + this.body.position.y;
    }

    distortion() { return this.state === 'hunt' ? Math.pow(Math.max(0, 1 - this.dist / 12), 2) * 0.5 : 0; }
    threat() { return this.state === 'hunt' ? Math.max(0, 1 - this.dist / 16) : 0; }
  }

  // ======================================================== MALLINUKKE
  class Mallinukke extends Monster {
    constructor(scene) {
      super(scene, 'nukke', 'Mallinukke');
      this.headY = 2.12;
      const g = this.group;
      const mat = new THREE.MeshLambertMaterial({ color: 0xe6dccb });
      const add = (geo, x, y, z, parent) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        (parent || g).add(m);
        return m;
      };
      const joint = (x, y, z, p, r) => add(new THREE.SphereGeometry(r || 0.05, 10, 8), x, y, z, p);
      this.torso = new THREE.Group();
      this.torso.position.set(0, 1.0, 0);
      g.add(this.torso);
      add(new THREE.CylinderGeometry(0.17, 0.12, 0.62, 12), 0, 0.42, 0, this.torso);
      add(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 12), 0, 0.03, 0, this.torso);
      joint(0, 0.13, 0, this.torso, 0.1);
      // Liian pitkä kaula ja kasvoton munanmuotoinen pää.
      this.head = new THREE.Group();
      this.head.position.set(0, 0.76, 0);
      this.torso.add(this.head);
      add(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 8), 0, 0.17, 0, this.head);
      const skull = add(new THREE.SphereGeometry(0.13, 14, 12), 0, 0.42, 0, this.head);
      skull.scale.set(0.82, 1.28, 0.95);
      // Kädet: olkapää, kyynärpää ja nivelpallot.
      this.arms = [-1, 1].map((s) => {
        const sh = new THREE.Group();
        sh.position.set(s * 0.22, 0.66, 0);
        this.torso.add(sh);
        joint(0, 0, 0, sh, 0.055);
        add(new THREE.CylinderGeometry(0.04, 0.035, 0.36, 8), 0, -0.2, 0, sh);
        const el = new THREE.Group();
        el.position.set(0, -0.4, 0);
        sh.add(el);
        joint(0, 0, 0, el, 0.042);
        add(new THREE.CylinderGeometry(0.034, 0.026, 0.34, 8), 0, -0.19, 0, el);
        const hand = add(new THREE.BoxGeometry(0.06, 0.15, 0.025), 0, -0.42, 0, el);
        hand.rotation.y = s * 0.3;
        return { sh, el };
      });
      this.legs = [-1, 1].map((s) => {
        const p = new THREE.Group();
        p.position.set(s * 0.09, 1.0, 0);
        g.add(p);
        joint(0, -0.02, 0, p, 0.06);
        add(new THREE.CylinderGeometry(0.055, 0.04, 0.48, 8), 0, -0.27, 0, p);
        joint(0, -0.52, 0, p, 0.045);
        add(new THREE.CylinderGeometry(0.04, 0.03, 0.46, 8), 0, -0.76, 0, p);
        add(new THREE.BoxGeometry(0.08, 0.04, 0.2), 0, -0.98, 0.05, p);
        return p;
      });
      this.wasSeen = true;
      this.v = new THREE.Vector3();
      this.pose();
    }

    // Uusi asento joka kerta, kun se on liikkunut näkymättömissä.
    pose() {
      for (const a of this.arms) {
        a.sh.rotation.set(-0.3 - rand() * 2.4, 0, (rand() - 0.5) * 1.0);
        a.el.rotation.set(-rand() * 1.6, 0, 0);
      }
      this.head.rotation.set((rand() - 0.5) * 0.7, (rand() - 0.5) * 1.2, (rand() - 0.5) * 1.1);
      this.torso.rotation.set((rand() - 0.3) * 0.25, 0, (rand() - 0.5) * 0.2);
    }

    reset(level) {
      this.level = level;
      this.hide(level === 1 ? 75 + rand() * 15 : 30 + rand() * 15);
      this.wasSeen = true;
      this.seenNear = false;
      this.life = 0;
    }

    // Näkeekö pelaaja sen? Pitää olla kuvassa, näköyhteydessä ja tarpeeksi valoisassa.
    isSeen(g) {
      const W = g.world, cam = g.camera, dist = this.dist;
      if (dist > 34) return false;
      let inView = false;
      for (const h of [0.2, 1.1, 2.0]) {
        this.v.set(this.x, h, this.z).project(cam);
        if (this.v.z < 1 && Math.abs(this.v.x) < 1.02 && Math.abs(this.v.y) < 1.02) { inView = true; break; }
      }
      if (!inView || !W.los(cam.position.x, cam.position.z, this.x, this.z)) return false;
      if (dist < 3.5) return true;
      let light = W.lightAt(this.x, this.z);
      if (g.flashOn && dist < 16) {
        const dx = this.x - cam.position.x, dz = this.z - cam.position.z;
        if ((dx * g.forward.x + dz * g.forward.z) / dist > 0.85) light += 1;
      }
      return light > 0.15;
    }

    spawn(g) {
      const W = g.world, P = g.player.pos;
      const c = pick(cellsBetween(g, 8, 13, (cx, cy) => !W.los((cx + 0.5) * W.CELL, (cy + 0.5) * W.CELL, P.x, P.z)));
      if (!c) return false;
      this.place(W, c[0], c[1]);
      this.face(P.x - this.x, P.z - this.z);
      this.state = 'active';
      this.life = 70 + rand() * 25;
      this.wasSeen = false;
      this.pose();
      return true;
    }

    update(dt, t, g) {
      const ev = this.events;
      ev.length = 0;
      if (this.state === 'off') return ev;
      const W = g.world, P = g.player.pos;
      this.timer -= dt;
      if (this.state === 'idle') {
        if (this.timer <= 0 && !this.spawn(g)) this.timer = 3;
        return ev;
      }
      let dist = Math.hypot(P.x - this.x, P.z - this.z);
      this.dist = dist;
      this.life -= dt;
      const seen = this.isSeen(g);
      if (seen) {
        this.moving = false;
        if (!this.wasSeen && dist < 9) ev.push('seenClose');
      } else {
        if (this.wasSeen) this.pose();
        const sp = Math.min(5.0, 3.6 + (this.level - 1) * 0.3);
        let tx, tz;
        if (dist < 30 && W.los(this.x, this.z, P.x, P.z)) { tx = P.x; tz = P.z; }
        else { const s = W.nextStep(this.x, this.z, g.flow); tx = s.x; tz = s.z; }
        this.stepToward(tx, tz, sp, dt);
        this.face(P.x - this.x, P.z - this.z);
        this.group.position.set(this.x, 0, this.z);
      }
      this.wasSeen = seen;
      dist = Math.hypot(P.x - this.x, P.z - this.z);
      this.dist = dist;
      if (dist < 0.9) { ev.push('caught'); return ev; }
      if ((this.life <= 0 && !seen) || this.tooFar(g, 18)) this.hide(35 + rand() * 20);
      return ev;
    }

    scare(dt, k) {
      this.head.rotation.z = Math.sin(k * 40) * 0.3;
      this.arms[0].sh.rotation.x = -1.6;
      this.arms[1].sh.rotation.x = -1.6;
      this.arms[0].el.rotation.x = -0.2;
      this.arms[1].el.rotation.x = -0.2;
    }

    distortion() { return this.state === 'active' && this.dist < 7 ? (1 - this.dist / 7) * 0.35 : 0; }
    threat() { return this.state === 'active' && this.moving ? Math.max(0, 1 - this.dist / 14) : 0; }
  }

  G.Monsters = { Varjo, Kuulija, Mallinukke };
})();
