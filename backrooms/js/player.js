/* First person -pelaaja: hiirellä katselu, WASD-liike, juoksu ja kunto, törmäykset sekä käsivarakameran heilunta. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});
  const TAU = Math.PI * 2;

  class Player {
    constructor(camera) {
      this.camera = camera;
      camera.rotation.order = 'YXZ';
      this.pos = new THREE.Vector3();
      this.vel = new THREE.Vector2();       // (x, z)
      this.yaw = 0;                          // hiiren antama suunta
      this.pitch = 0;
      this.lookYaw = 0;                      // kameran todellinen suunta (seuraa pienellä viiveellä)
      this.lookPitch = 0;
      this.radius = 0.3;
      this.eye = 1.6;
      this.walkSpeed = 2.9;
      this.runSpeed = 5.3;
      this.sensitivity = 0.0021;
      this.stamina = 1;                      // juoksukunto 0..1
      this.exhausted = false;
      this.sneakSpeed = 1.4;
      this.sneaking = false;                 // C pohjassa: hiljainen ja matala
      this.crouch = 0;                       // 0..1, kameran lasku hiipiessä
      this.noise = 0;                        // kuinka kauas askeleet kuuluvat (m)

      this.enabled = false;     // saako liikkua
      this.lookEnabled = false; // osoitinlukitus päällä
      this.allowDrag = false;   // varakeino: katsele vetämällä, jos lukitus ei onnistu

      // Kameran heilunta askelten tahdissa
      this.bob = {
        phase: 0,   // etenee kuljetun matkan mukaan
        amount: 0,  // 0 = paikallaan, 1 = kävely, ~1.8 = juoksu
        stepIdx: 0,
        ampY: 0.055, ampX: 0.04, roll: 0.016, pitch: 0.009,
      };
      this.time = 0;
      this.speed = 0;
      this.running = false;
      this.fovKick = 0;
      this.onStep = null;

      this.keys = Object.create(null);
      window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
      window.addEventListener('blur', () => { this.keys = Object.create(null); });
      document.addEventListener('mousemove', (e) => {
        if (!this.enabled) return;
        if (!this.lookEnabled && !(this.allowDrag && (e.buttons & 1))) return;
        const mx = Math.max(-150, Math.min(150, e.movementX || 0));
        const my = Math.max(-150, Math.min(150, e.movementY || 0));
        this.yaw -= mx * this.sensitivity;
        this.pitch -= my * this.sensitivity;
        this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch));
      });
    }

    reset(x, z, yaw) {
      this.pos.set(x, 0, z);
      this.vel.set(0, 0);
      this.yaw = this.lookYaw = yaw;
      this.pitch = this.lookPitch = 0;
      this.stamina = 1;
      this.exhausted = false;
      this.bob.amount = 0;
      this.speed = 0;
      this.fovKick = 0;
      this.crouch = 0;
      this.noise = 0;
    }

    update(dt, world) {
      this.time += dt;
      const k = this.keys;
      let f = 0, s = 0;
      if (this.enabled) {
        if (k.KeyW || k.ArrowUp) f += 1;
        if (k.KeyS || k.ArrowDown) f -= 1;
        if (k.KeyD || k.ArrowRight) s += 1;
        if (k.KeyA || k.ArrowLeft) s -= 1;
      }
      const moving = f !== 0 || s !== 0;
      if (this.exhausted && this.stamina > 0.4) this.exhausted = false;
      this.sneaking = this.enabled && !!k.KeyC;
      this.running = this.enabled && moving && f >= 0 && !this.exhausted && !this.sneaking && !!(k.ShiftLeft || k.ShiftRight);
      if (this.running && this.speed > 1) {
        this.stamina -= dt / 6.5;
        if (this.stamina <= 0) { this.stamina = 0; this.exhausted = true; this.running = false; }
      } else {
        this.stamina = Math.min(1, this.stamina + dt / (moving ? 11 : 7));
      }

      const sy = Math.sin(this.lookYaw), cy = Math.cos(this.lookYaw);
      // eteenpäin = (-sin, -cos), oikealle = (cos, -sin)
      let wx = -sy * f + cy * s, wz = -cy * f - sy * s;
      const wl = Math.hypot(wx, wz);
      if (wl > 0) { wx /= wl; wz /= wl; }
      const max = this.running ? this.runSpeed : this.sneaking ? this.sneakSpeed : this.walkSpeed * (this.exhausted ? 0.8 : 1);
      const a = 1 - Math.exp(-(wl > 0 ? 9 : 11) * dt);
      this.vel.x += (wx * max - this.vel.x) * a;
      this.vel.y += (wz * max - this.vel.y) * a;

      const ox = this.pos.x, oz = this.pos.z;
      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.y * dt;
      this.collide(world.collidersNear(this.pos.x, this.pos.z));
      const mx = this.pos.x - ox, mz = this.pos.z - oz, moved = Math.hypot(mx, mz);
      if (dt > 0) {
        // Seinää vasten kävellessä nopeus vastaa todellista liikettä (liukuminen seinää pitkin).
        this.vel.set(mx / dt, mz / dt);
        this.speed = moved / dt;
      }
      this.updateBob(dt, moved);
      // Juoksu kuuluu kauas, kävely lähelle, hiipiminen ja paikallaan olo ei lainkaan.
      this.noise = this.speed > 3.6 ? 22 : this.speed > 0.8 && !this.sneaking ? 9 : 0;
      this.crouch += ((this.sneaking ? 1 : 0) - this.crouch) * (1 - Math.exp(-8 * dt));
      this.fovKick += ((this.running && this.speed > 3.5 ? 1 : 0) - this.fovKick) * (1 - Math.exp(-4 * dt));
      this.applyCamera(dt);
    }

    collide(colliders) {
      const r = this.radius, p = this.pos;
      for (let iter = 0; iter < 3; iter++) {
        let hit = false;
        for (let i = 0; i < colliders.length; i++) {
          const c = colliders[i];
          const cx = Math.max(c.minX, Math.min(p.x, c.maxX));
          const cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
          const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2), push = (r - d) / d;
            p.x += dx * push;
            p.z += dz * push;
          } else {
            // Keskipiste laatikon sisällä: työnnä lyhyintä reittiä ulos.
            const l = p.x - c.minX, rr = c.maxX - p.x, u = p.z - c.minZ, dd = c.maxZ - p.z;
            const m = Math.min(l, rr, u, dd);
            if (m === l) p.x = c.minX - r;
            else if (m === rr) p.x = c.maxX + r;
            else if (m === u) p.z = c.minZ - r;
            else p.z = c.maxZ + r;
          }
          hit = true;
        }
        if (!hit) break;
      }
    }

    updateBob(dt, moved) {
      const b = this.bob;
      const target = this.enabled ? Math.min(this.speed / this.walkSpeed, 1.8) : 0;
      b.amount += (target - b.amount) * (1 - Math.exp(-8 * dt));
      if (b.amount < 1e-4) b.amount = 0;
      // Yksi kokonainen jakso (2 askelta) per harppaus; juostessa harppaus pitenee.
      const stride = 2.0 + this.speed * 0.42;
      b.phase += (moved / stride) * TAU;
      // Askel osuu maahan, kun kamera on alimmillaan (phase = PI/2 + n*PI).
      const idx = Math.floor((b.phase - Math.PI / 2) / Math.PI);
      if (idx !== b.stepIdx) {
        b.stepIdx = idx;
        if (b.amount > 0.35 && this.onStep) this.onStep(this.running, this.sneaking);
      }
    }

    applyCamera(dt) {
      const follow = 1 - Math.exp(-26 * dt);
      this.lookYaw += (this.yaw - this.lookYaw) * follow;
      this.lookPitch += (this.pitch - this.lookPitch) * follow;

      const b = this.bob, am = b.amount, sn = Math.sin(b.phase);
      const bobY = -b.ampY * sn * sn * am;      // kaksi notkahdusta per jakso
      const bobX = b.ampX * sn * am;            // sivuttaisheilahdus askeleelta toiselle
      const roll = -b.roll * sn * am;           // kallistus
      const pitchBob = b.pitch * sn * sn * am;  // katse painuu hiukan askeleen osuessa

      // Käsivarakameran hidas huojunta, joka voimistuu väsyneenä ja liikkeessä.
      const t = this.time, tired = 1 + (1 - this.stamina) * 1.6 + am * 0.5;
      const swayYaw = (Math.sin(t * 0.63) * 0.6 + Math.sin(t * 1.71 + 1.3) * 0.3 + Math.sin(t * 3.9 + 0.4) * 0.1) * 0.006 * tired;
      const swayPitch = (Math.sin(t * 0.81 + 2.0) * 0.6 + Math.sin(t * 2.23 + 0.7) * 0.4) * 0.0045 * tired;
      const swayRoll = Math.sin(t * 0.52 + 4.0) * 0.006 * tired;
      const breath = Math.sin(t * (1.5 + (1 - this.stamina) * 1.6)) * 0.008 * Math.max(0.25, 1 - am);

      const rx = Math.cos(this.lookYaw), rz = -Math.sin(this.lookYaw);
      const cam = this.camera;
      cam.position.set(this.pos.x + rx * bobX, this.pos.y + this.eye - this.crouch * 0.45 + bobY + breath, this.pos.z + rz * bobX);
      cam.rotation.set(this.lookPitch - pitchBob + swayPitch, this.lookYaw + swayYaw, roll + swayRoll);
      const fov = 70 + this.fovKick * 5;
      if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  }

  G.Player = Player;
})();
