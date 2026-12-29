/* Vehicles: procedural car meshes, arcade driving physics, OBV-vs-AABB collisions, traffic rail AI. */
(function () {
  const GTA = window.GTA, U = GTA.U, C = GTA.CFG, City = GTA.City;
  const W = City.W, LANE = City.LANE;
  const N = City.N;
  const rc = City.rc;
  const DIRS = [{ x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }];
  const rightOf = d => ({ x: -DIRS[d].z, z: DIRS[d].x });
  const headingOf = d => Math.atan2(DIRS[d].x, DIRS[d].z);
  const lanePoint = (i, j, d) => ({ x: rc(i) + rightOf(d).x * LANE, z: rc(j) + rightOf(d).z * LANE });
  const inGrid = (i, j) => i >= 0 && i <= N && j >= 0 && j <= N;

  const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const wheelMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geosCache = new Map(), wheelGeomCache = new Map();

  function carGeos(type, color) {
    const key = type + '|' + color;
    if (geosCache.has(key)) return geosCache.get(key);
    const S = GTA.VEHICLES[type];
    const w = S.w, l = S.l, h = S.h;
    const body = new U.Merge(), lights = new U.Merge();
    const baseH = h * 0.46, baseTop = 0.34 + baseH;
    // hull + underside + bumpers
    body.box(0, 0.34 + baseH / 2, 0, w, baseH, l, color);
    body.box(0, 0.36, 0, w * 0.98, 0.12, l * 0.92, 0x14171a);
    body.box(0, 0.46, l / 2 + 0.02, w * 0.97, 0.26, 0.24, 0x1b1f23);
    body.box(0, 0.46, -l / 2 - 0.02, w * 0.97, 0.26, 0.24, 0x1b1f23);
    let barY = 0, cabZ = 0;
    if (type === 'van') {
      const cabH = h - baseH - 0.12;
      cabZ = -l * 0.05;
      body.box(0, baseTop + cabH / 2 - 0.02, cabZ, w * 0.94, cabH, l * 0.8, color);
      body.box(0, baseTop + cabH * 0.6, l * 0.355, w * 0.86, cabH * 0.44, 0.1, 0x1c2c3a);
      body.box(0, baseTop + cabH * 0.64, -l * 0.455, w * 0.8, cabH * 0.34, 0.1, 0x1c2c3a);
      body.box(0, baseTop + cabH + 0.01, cabZ, w * 0.9, 0.08, l * 0.78, color);
      body.box(0, baseTop + 0.06, l * 0.06, w * 0.955, 0.06, 0.08, 0x2a2e33);
      barY = baseTop + cabH;
    } else {
      const cabH = type === 'sport' ? h * 0.36 : h * 0.42;
      const cabL = type === 'sport' ? l * 0.4 : l * 0.46;
      cabZ = type === 'sport' ? -l * 0.03 : -l * 0.07;
      body.box(0, baseTop + cabH / 2 - 0.02, cabZ, w * 0.84, cabH, cabL, color);
      body.box(0, baseTop + cabH * 0.45, cabZ, w * 0.86, cabH * 0.5, cabL + 0.04, 0x1c2c3a);
      body.box(0, baseTop + cabH + 0.01, cabZ, w * 0.87, 0.07, cabL * 0.88, color);
      if (type === 'sport') {
        body.box(0, baseTop + 0.14, -l / 2 + 0.24, w * 0.9, 0.07, 0.32, color);
        body.box(-w * 0.32, baseTop + 0.03, -l / 2 + 0.24, 0.08, 0.2, 0.2, 0x181b1f);
        body.box(w * 0.32, baseTop + 0.03, -l / 2 + 0.24, 0.08, 0.2, 0.2, 0x181b1f);
        body.box(0, baseTop + 0.012, 0.15, 0.32, 0.02, l * 0.8, 0xf4f1e8);
      }
      if (type === 'taxi') lights.box(0, baseTop + cabH + 0.19, cabZ, 0.72, 0.2, 0.26, 0xffd24a);
      barY = baseTop + cabH;
    }
    if (type === 'police') {
      const cabH = h * 0.42, cabL = l * 0.46;
      body.box(w / 2 + 0.006, 0.34 + baseH * 0.55, 0.15, 0.025, baseH * 0.74, l * 0.5, 0xe8ecf0);
      body.box(-w / 2 - 0.006, 0.34 + baseH * 0.55, 0.15, 0.025, baseH * 0.74, l * 0.5, 0xe8ecf0);
      body.box(0, barY + 0.06, cabZ, w * 0.84, 0.07, cabL * 0.8, 0xe8ecf0);
      body.box(0, baseTop + 0.015, l * 0.27, w * 0.6, 0.025, l * 0.2, 0xe8ecf0);
    }
    // lights
    const hy = 0.66, hz = l / 2 + 0.145;
    lights.box(-w * 0.33, hy, hz, 0.36, 0.15, 0.05, 0xfff0c0);
    lights.box(w * 0.33, hy, hz, 0.36, 0.15, 0.05, 0xfff0c0);
    lights.box(-w * 0.33, hy + 0.03, -l / 2 - 0.145, 0.36, 0.13, 0.05, 0xd82a20);
    lights.box(w * 0.33, hy + 0.03, -l / 2 - 0.145, 0.36, 0.13, 0.05, 0xd82a20);
    let lightbar = null;
    if (type === 'police') {
      const red = new U.Merge(); red.box(-0.3, barY + 0.2, cabZ, 0.52, 0.17, 0.3, 0xffffff);
      const blue = new U.Merge(); blue.box(0.3, barY + 0.2, cabZ, 0.52, 0.17, 0.3, 0xffffff);
      lightbar = { red: red.build(), blue: blue.build() };
    }
    const out = { body: body.build(), lights: lights.build(), lightbar, wx: w / 2 - 0.1, wz: l * 0.31, wr: type === 'van' ? 0.37 : 0.34, barY: barY + 0.2 };
    geosCache.set(key, out);
    return out;
  }
  function wheelGeom(r) {
    if (wheelGeomCache.has(r)) return wheelGeomCache.get(r);
    const m = new U.Merge();
    m.add(U.UNIT.cyl12, U.m4(0, 0, 0, r, 0.27, r, 0, 0, Math.PI / 2), 0x141619);
    m.add(U.UNIT.cyl12, U.m4(0, 0, 0, r * 0.52, 0.29, r * 0.52, 0, 0, Math.PI / 2), 0x8f969c);
    m.box(0, 0.01, 0, 0.3, r * 0.9, r * 1.15, 0x2a2e33);
    const g = m.build();
    wheelGeomCache.set(r, g);
    return g;
  }

  let carId = 0;
  const driverRigCache = new Map();
  function makeDriverRig() {
    const pals = GTA.PALETTES.peds;
    const drv = new GTA.Character(pals[Math.floor(Math.random() * pals.length)], {});
    drv.shadow.visible = false;
    drv.legL.visible = false; drv.legR.visible = false;
    drv.root.scale.setScalar(0.94);
    drv.root.position.set(-0.36, -0.24, 0.1);
    drv.armL.rotation.set(-1.15, 0, -0.2);
    drv.armR.rotation.set(-1.15, 0, 0.2);
    drv.tilt.rotation.x = 0;
    return drv;
  }

  class Car {
    constructor(type, x, z, heading, opts) {
      opts = opts || {};
      this.id = ++carId;
      this.type = type;
      this.spec = GTA.VEHICLES[type];
      this.color = opts.color !== undefined ? opts.color : this.spec.colors[Math.floor(Math.random() * this.spec.colors.length)];
      this.x = x; this.z = z; this.heading = heading;
      this.vx = 0; this.vz = 0; this.vf = 0; this.speed = 0;
      this.steer = 0; this.steerInput = 0; this.throttle = 0; this.brake = 0; this.handbrake = false;
      this.inSteer = 0; this.inThrottle = 0; this.inBrake = 0; this.inHandbrake = false;
      this.hp = this.spec.hp; this.maxHp = this.spec.hp;
      this.dead = false; this.burnT = 0; this.smokeT = 0; this.hitFlash = 0;
      this.mode = opts.mode || 'parked'; // parked | traffic | cop | player
      this.tag = opts.tag || null;
      this.removed = false;
      this.ai = { reverseT: 0, stuckT: 0, honkT: 0, exitT: 0 };
      this.trail = null;

      const g = carGeos(type, this.color);
      this.geo = g;
      this.group = new THREE.Group();
      this.bodyMesh = new THREE.Mesh(g.body, bodyMat); this.group.add(this.bodyMesh);
      this.lightsMat = new THREE.MeshBasicMaterial({ vertexColors: true });
      this.group.add(new THREE.Mesh(g.lights, this.lightsMat));
      if (g.lightbar) {
        this.barRedMat = new THREE.MeshBasicMaterial({ color: 0x5a0c0c });
        this.barBlueMat = new THREE.MeshBasicMaterial({ color: 0x0c1a4a });
        this.group.add(new THREE.Mesh(g.lightbar.red, this.barRedMat), new THREE.Mesh(g.lightbar.blue, this.barBlueMat));
      }
      this.wheels = [];
      const wg = wheelGeom(g.wr);
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        const pivot = new THREE.Group(); pivot.position.set(sx * g.wx, g.wr, sz * g.wz);
        const mesh = new THREE.Mesh(wg, wheelMat); pivot.add(mesh); this.group.add(pivot);
        this.wheels.push({ pivot, mesh, front: sz > 0 });
      }
      this.shadow = U.blobShadow(this.spec.w + 1.1, this.spec.l + 1.2); this.group.add(this.shadow);
      this.spin = 0;
      this.sirenT = Math.random() * 3;
      if (opts.driver) { this.driverRig = makeDriverRig(); this.group.add(this.driverRig.root); }
      this.sync();
      GTA.scene.add(this.group);
    }

    sync() {
      this.group.position.set(this.x, 0, this.z);
      this.group.rotation.y = this.heading;
    }

    // ---------- arcade physics ----------
    physics(dt) {
      const S = this.spec;
      if (this.dead) {
        this.vx *= Math.exp(-3 * dt); this.vz *= Math.exp(-3 * dt);
        this.x += this.vx * dt; this.z += this.vz * dt; this.vf = 0; this.speed = 0;
        this.clampBounds(); this.collideStatic(dt, 0); return;
      }
      const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
      const rx = -fz, rz = fx;
      let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
      const maxS = S.maxSpeed;
      this.steer = U.damp(this.steer, this.steerInput, 9, dt);
      const th = this.inThrottle, br = this.inBrake, hb = this.inHandbrake;
      if (th > 0) {
        const lim = Math.max(0, 1 - Math.max(0, vf) / maxS);
        vf += S.accel * th * lim * dt;
      }
      if (br > 0) {
        if (vf > 0.5) { vf = Math.max(0, vf - S.brake * br * dt); }
        else { vf = Math.max(-maxS * 0.34, vf - S.accel * 0.6 * br * dt); }
      }
      if (th <= 0 && br <= 0) {
        const dec = (2.8 + Math.abs(vf) * 0.05) * dt;
        if (Math.abs(vf) <= dec) vf = 0; else vf -= Math.sign(vf) * dec;
      }
      if (hb) { const dec = 8 * dt; if (Math.abs(vf) <= dec) vf = 0; else vf -= Math.sign(vf) * dec; }
      vl *= Math.exp(-(hb ? S.grip * 0.22 : S.grip) * dt);
      const spNorm = Math.min(1, Math.abs(vf) / 6.5);
      const yawRate = this.steer * S.turn * spNorm * (vf >= 0 ? 1 : -1) * (hb ? 1.35 : 1);
      this.heading += yawRate * dt;
      const nfx = Math.sin(this.heading), nfz = Math.cos(this.heading);
      const nrx = -nfz, nrz = nfx;
      this.vx = nfx * vf + nrx * vl; this.vz = nfz * vf + nrz * vl;
      this.x += this.vx * dt; this.z += this.vz * dt;
      this.vf = vf; this.speed = Math.hypot(this.vx, this.vz);
      this.clampBounds();
      this.collideStatic(dt, Math.abs(vf));
    }
    clampBounds() {
      const m = 3.2;
      if (this.x < m) { this.x = m; if (this.vx < 0) this.vx = 0; }
      if (this.x > W - m) { this.x = W - m; if (this.vx > 0) this.vx = 0; }
      if (this.z < m) { this.z = m; if (this.vz < 0) this.vz = 0; }
      if (this.z > W - m) { this.z = W - m; if (this.vz > 0) this.vz = 0; }
    }
    collideStatic(dt, impactSpeed) {
      const cs = City.query(this.x - 3.5, this.z - 3.5, this.x + 3.5, this.z + 3.5);
      let impact = 0;
      for (const c of cs) {
        const hit = obbSat(this, c);
        if (!hit) continue;
        this.x += hit.nx * hit.depth; this.z += hit.nz * hit.depth;
        const vn = this.vx * hit.nx + this.vz * hit.nz;
        if (vn < 0) { impact = Math.max(impact, -vn); this.vx -= hit.nx * vn * 1.25; this.vz -= hit.nz * vn * 1.25; }
      }
      if (impact > 5.5) {
        this.damage((impact - 5.5) * 2.2);
        if (this.mode === 'player') { GTA.Audio.sfx('crash', Math.min(1, impact / 14)); GTA.Game.shake(Math.min(0.5, impact * 0.035)); }
        if (impact > 9) GTA.FX.sparks(this.x + Math.sin(this.heading) * this.spec.l * 0.45, 0.7, this.z + Math.cos(this.heading) * this.spec.l * 0.45);
      }
    }

    damage(dmg, cause) {
      if (this.dead || dmg <= 0) return;
      this.hp -= dmg; this.hitFlash = 0.12;
      if (this.hp <= 0) this.explode(cause);
    }
    explode(cause) {
      if (this.dead) return;
      this.dead = true; this.burnT = 12; this.hp = 0;
      GTA.FX.explosion(this.x, 0.5, this.z);
      GTA.Audio.sfx('explosion', 1);
      this.lightsMat.color.setHex(0x151515);
      if (this.barRedMat) { this.barRedMat.color.setHex(0x1a1a1a); this.barBlueMat.color.setHex(0x1a1a1a); }
      if (GTA.Player) GTA.Player.onExplosion(this.x, this.z, this);
      if (GTA.People) GTA.People.blast(this.x, this.z, 7.5, 110);
      if (GTA.Police) GTA.Police.onCarDestroyed(this);
    }

    // ---------- traffic rail ----------
    initTraffic(ni, nj, dir, baseSpeed) {
      this.mode = 'traffic';
      const d = DIRS[dir];
      const from = { i: ni, j: nj };
      const to = { i: ni + d.x, j: nj + d.z };
      const p = lanePoint(from.i, from.j, dir);
      this.x = p.x; this.z = p.z; this.heading = headingOf(dir);
      this.vx = d.x * baseSpeed; this.vz = d.z * baseSpeed;
      this.vf = baseSpeed; this.speed = baseSpeed;
      this.trail = {
        from, to, dir, phase: 'straight', laneEnd: lanePoint(to.i, to.j, dir),
        base: baseSpeed || U.inRange(Math.random, 8.5, 12), speed: baseSpeed || 9.5,
        t: 0, turn: null, stun: 0, honkT: 0,
      };
    }
    beginTrafficTurn() {
      const tr = this.trail;
      const from = tr.to;
      const opts = [];
      const same = tr.dir, rd = (tr.dir + 1) % 4, ld = (tr.dir + 3) % 4;
      if (inGrid(from.i + DIRS[same].x, from.j + DIRS[same].z)) opts.push([same, 0.58]);
      if (inGrid(from.i + DIRS[rd].x, from.j + DIRS[rd].z)) opts.push([rd, 0.22]);
      if (inGrid(from.i + DIRS[ld].x, from.j + DIRS[ld].z)) opts.push([ld, 0.2]);
      if (!opts.length) { // dead end at a corner: U-turn allowed
        const opp = (tr.dir + 2) % 4;
        if (inGrid(from.i + DIRS[opp].x, from.j + DIRS[opp].z)) opts.push([opp, 1]);
      }
      let pick = opts[0][0], acc = 0, tot = opts.reduce((s, o) => s + o[1], 0), rv = Math.random() * tot;
      for (const o of opts) { acc += o[1]; if (rv <= acc) { pick = o[0]; break; } }
      if (pick === tr.dir) {
        tr.from = from; tr.to = { i: from.i + DIRS[pick].x, j: from.j + DIRS[pick].z };
        tr.dir = pick; tr.laneEnd = lanePoint(tr.to.i, tr.to.j, pick);
        return;
      }
      const p0x = this.x, p0z = this.z, p1x = rc(from.i), p1z = rc(from.j);
      const r = rightOf(pick);
      const p2x = p1x + r.x * LANE, p2z = p1z + r.z * LANE;
      let len = 0, px = p0x, pz = p0z;
      for (let k = 1; k <= 8; k++) {
        const tt = k / 8, a = 1 - tt;
        const bx = a * a * p0x + 2 * a * tt * p1x + tt * tt * p2x;
        const bz = a * a * p0z + 2 * a * tt * p1z + tt * tt * p2z;
        len += Math.hypot(bx - px, bz - pz); px = bx; pz = bz;
      }
      tr.phase = 'turn'; tr.t = 0;
      tr.turn = { p0x, p0z, p1x, p1z, p2x, p2z, len: Math.max(1, len), newDir: pick, from };
    }
    trafficGap() {
      const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
      let gap = 60;
      const check = (ox, oz, r) => {
        const dx = ox - this.x, dz = oz - this.z;
        const fwd = dx * fx + dz * fz;
        if (fwd <= 0 || fwd > 22) return;
        const lat = Math.abs(-dx * fz + dz * fx);
        if (lat > r + 1.15) return;
        gap = Math.min(gap, Math.max(0, fwd - r - 2.4));
      };
      const list = GTA.Vehicles.list;
      for (let i = 0; i < list.length; i++) {
        const c = list[i]; if (c === this || c.removed) continue;
        const dx = c.x - this.x; if (dx > 22 || dx < -22) continue;
        const dz = c.z - this.z; if (dz > 22 || dz < -22) continue;
        check(c.x, c.z, 1.55);
      }
      const P = GTA.Player;
      if (P && !P.inCar()) check(P.x, P.z, 0.75);
      return gap;
    }
    trafficUpdate(dt) {
      const tr = this.trail; if (!tr) return;
      if (this.dead) { this.vf = 0; this.speed = 0; return; }
      if (tr.stun > 0) {
        tr.stun -= dt; tr.speed = U.damp(tr.speed, 0, 7, dt);
      } else {
        const gap = this.trafficGap();
        const want = gap < 1.5 ? 0 : Math.min(tr.base, gap * 1.8);
        tr.speed = U.damp(tr.speed, want, 2.6, dt);
        if (want < 0.4) { tr.honkT += dt; if (tr.honkT > 2.6 && tr.honkT < 2.75) GTA.Audio.sfx('horn', 0.35); }
        else tr.honkT = 0;
      }
      const sp = tr.speed;
      if (tr.phase === 'straight') {
        const d = DIRS[tr.dir];
        const rem = (tr.laneEnd.x - this.x) * d.x + (tr.laneEnd.z - this.z) * d.z;
        const step = Math.min(rem, sp * dt);
        this.x += d.x * step; this.z += d.z * step;
        this.heading = headingOf(tr.dir);
        if (rem - step <= 0.75) this.beginTrafficTurn();
      } else {
        tr.t += sp * dt;
        if (tr.t >= tr.turn.len) {
          const tn = tr.turn;
          this.x = tn.p2x; this.z = tn.p2z;
          tr.from = tn.from; tr.dir = tn.newDir;
          tr.to = { i: tn.from.i + DIRS[tn.newDir].x, j: tn.from.j + DIRS[tn.newDir].z };
          tr.laneEnd = lanePoint(tr.to.i, tr.to.j, tn.newDir);
          tr.phase = 'straight'; tr.turn = null;
          this.heading = headingOf(tr.dir);
        } else {
          const tt = tr.t / tr.turn.len, a = 1 - tt, tn = tr.turn;
          this.x = a * a * tn.p0x + 2 * a * tt * tn.p1x + tt * tt * tn.p2x;
          this.z = a * a * tn.p0z + 2 * a * tt * tn.p1z + tt * tt * tn.p2z;
          const dx = 2 * a * (tn.p1x - tn.p0x) + 2 * tt * (tn.p2x - tn.p1x);
          const dz = 2 * a * (tn.p1z - tn.p0z) + 2 * tt * (tn.p2z - tn.p1z);
          if (Math.abs(dx) + Math.abs(dz) > 1e-4) this.heading = Math.atan2(dx, dz);
        }
      }
      this.vf = sp; this.speed = sp;
      this.vx = Math.sin(this.heading) * sp; this.vz = Math.cos(this.heading) * sp;
    }

    // ---------- visuals ----------
    updateVisual(dt) {
      this.spin -= this.vf * dt / 0.34;
      for (const w of this.wheels) {
        w.mesh.rotation.x = this.spin;
        if (w.front) w.pivot.rotation.y = this.steer * 0.55;
      }
      if (this.barRedMat) {
        this.sirenT += dt;
        const k = Math.floor(this.sirenT * 7) % 2;
        const active = this.mode === 'cop' || this.mode === 'player' ? 1 : 0;
        const dead = this.dead ? 0 : 1;
        this.barRedMat.color.setHex(k && active && dead ? 0xff2a2a : 0x5a0c0c);
        this.barBlueMat.color.setHex(!k && active && dead ? 0x3d7dff : 0x0c1a4a);
      }
      if (this.hitFlash > 0) this.hitFlash -= dt;
      // smoke / fire
      if (this.burnT > 0) {
        this.burnT -= dt;
        this.smokeT -= dt;
        if (this.smokeT <= 0) {
          this.smokeT = 0.12;
          GTA.FX.smoke(this.x + (Math.random() - 0.5) * 0.6, 1.1, this.z + (Math.random() - 0.5) * 0.6);
          if (this.dead && Math.random() < 0.5) GTA.FX.burst(this.x + (Math.random() - 0.5) * 0.4, 0.9, this.z + (Math.random() - 0.5) * 0.4, 0xff8a2a, 0.9, 0.4, { grow: 1.8, vy: 2, op: 0.9 });
        }
        if (this.dead && this.burnT <= 0) this.removed = true;
      } else if (!this.dead && this.hp < this.maxHp * 0.35) {
        this.smokeT -= dt;
        if (this.smokeT <= 0) { this.smokeT = 0.3; GTA.FX.smoke(this.x + Math.sin(this.heading) * this.spec.l * 0.35, 0.9, this.z + Math.cos(this.heading) * this.spec.l * 0.35); }
      }
      if (!this.removed) this.sync();
    }
  }

  // Oriented bounding box (car) vs axis-aligned box: returns push-out normal + depth.
  function obbSat(car, c) {
    const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
    const hw = car.spec.w / 2, hl = car.spec.l / 2;
    const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2, hx = (c.x1 - c.x0) / 2, hz = (c.z1 - c.z0) / 2;
    const dx = car.x - mx, dz = car.z - mz;
    if (Math.abs(dx) > hx + 3 || Math.abs(dz) > hz + 3) return null;
    const axes = [[1, 0], [0, 1], [sinH, cosH], [-cosH, sinH]];
    const carR = [hx, hz, hl, hw];
    let minOv = 1e9, nx = 0, nz = 0;
    for (let i = 0; i < 4; i++) {
      const ax = axes[i][0], az = axes[i][1];
      const proj = Math.abs(dx * ax + dz * az);
      let boxR;
      if (i === 0) boxR = hx;
      else if (i === 1) boxR = hz;
      else {
        const p = Math.abs(sinH * ax + cosH * az), r = Math.abs(-cosH * ax + sinH * az);
        boxR = hx * p + hz * r;
      }
      const ov = carR[i] + boxR - proj;
      if (ov <= 0) return null;
      if (ov < minOv) {
        minOv = ov;
        const sgn = (dx * ax + dz * az) >= 0 ? 1 : -1;
        nx = ax * sgn; nz = az * sgn;
      }
    }
    return { nx, nz, depth: minOv };
  }

  // ---------- manager ----------
  const Vehicles = { list: [], trafficTarget: 9, spawnT: 0 };
  Vehicles.spawn = function (type, x, z, heading, opts) {
    const c = new Car(type, x, z, heading, opts || {});
    Vehicles.list.push(c);
    return c;
  };
  Vehicles.remove = function (car) {
    if (!car || car.removed) return;
    car.removed = true;
    GTA.scene.remove(car.group);
    const i = Vehicles.list.indexOf(car);
    if (i >= 0) Vehicles.list.splice(i, 1);
  };
  Vehicles.nearest = function (x, z, maxD, filter) {
    let best = null, bd = 1e9;
    for (const c of Vehicles.list) {
      if (c.removed || c.dead) continue;
      if (filter && !filter(c)) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      const lim = (maxD || 999) + c.spec.l * 0.38;
      if (d < lim && d < bd) { bd = d; best = c; }
    }
    return best;
  };
  Vehicles.byTag = function (tag) {
    for (const c of Vehicles.list) if (!c.removed && c.tag === tag) return c;
    return null;
  };

  Vehicles.initParked = function () {
    const r = U.rng(9182);
    const curbTypes = ['sedan', 'sedan', 'van', 'taxi', 'sport', 'sedan'];
    for (const s of City.curbSlots) {
      const type = curbTypes[Math.floor(r() * curbTypes.length)];
      Vehicles.spawn(type, s.x, s.z, s.heading, { mode: 'parked' });
    }
    let n = 0;
    for (const s of City.parkingSlots) {
      if (r() < 0.45 && n < 14) {
        Vehicles.spawn(U.pick(r, ['sedan', 'sedan', 'van', 'sport', 'taxi']), s.x, s.z, s.heading, { mode: 'parked' });
        n++;
      }
    }
  };

  function spawnTrafficNear(x, z) {
    for (let tries = 0; tries < 18; tries++) {
      const ni = Math.floor(Math.random() * (N + 1)), nj = Math.floor(Math.random() * (N + 1));
      const dir = Math.floor(Math.random() * 4);
      const d = DIRS[dir];
      if (!inGrid(ni + d.x, nj + d.z)) continue;
      const p = lanePoint(ni, nj, dir);
      const dist = Math.hypot(p.x - x, p.z - z);
      if (dist < 55 || dist > 125) continue;
      let clear = true;
      for (const c of Vehicles.list) if (!c.removed && Math.hypot(c.x - p.x, c.z - p.z) < 9) { clear = false; break; }
      if (!clear) continue;
      const type = U.pick(Math.random, ['sedan', 'sedan', 'sedan', 'taxi', 'van', 'sport']);
      const sp = U.inRange(Math.random, 8.5, 12);
      const car = Vehicles.spawn(type, p.x, p.z, headingOf(dir), { mode: 'traffic', driver: true });
      car.initTraffic(ni, nj, dir, sp);
      return car;
    }
    return null;
  }
  Vehicles.spawnTrafficAt = function (ni, nj, dir, type) {
    if (!inGrid(ni + DIRS[dir].x, nj + DIRS[dir].z)) return null;
    const p = lanePoint(ni, nj, dir);
    const car = Vehicles.spawn(type || 'sedan', p.x, p.z, headingOf(dir), { mode: 'traffic', driver: true });
    car.initTraffic(ni, nj, dir, U.inRange(Math.random, 8.5, 11.5));
    return car;
  };

  function carCircleHit(c1, c2, r1, r2) {
    const dx = c2.x - c1.x, dz = c2.z - c1.z;
    const d = Math.hypot(dx, dz), min = r1 + r2;
    if (d >= min || d < 1e-4) return null;
    return { nx: dx / d, nz: dz / d, depth: min - d };
  }

  Vehicles.update = function (dt) {
    const P = GTA.Player;
    const px = P ? P.x : 260, pz = P ? P.z : 260;
    // --- traffic population ---
    let trafficCount = 0;
    for (const c of Vehicles.list) {
      if (c.mode === 'traffic') {
        trafficCount++;
        if (!P.inCar() || P.car !== c) {
          if (Math.hypot(c.x - px, c.z - pz) > 150) { Vehicles.remove(c); continue; }
        }
      }
    }
    Vehicles.spawnT -= dt;
    if (trafficCount < Vehicles.trafficTarget && Vehicles.spawnT <= 0) {
      Vehicles.spawnT = 0.35;
      spawnTrafficNear(px, pz);
    }

    // --- per-car update ---
    for (const c of Vehicles.list) {
      if (c.removed) continue;
      if (c.mode === 'traffic') c.trafficUpdate(dt);
      else if (c.mode === 'player' || c.mode === 'cop') c.physics(dt);
      c.updateVisual(dt);
    }

    // --- car vs car ---
    const list = Vehicles.list;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.removed || !(a.mode === 'player' || a.mode === 'cop' || (a.mode === 'traffic' && a.speed > 3))) continue;
      const ra = a.spec.l * 0.42;
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const b = list[j]; if (b.removed) continue;
        const rb = b.spec.l * 0.42;
        if (Math.abs(a.x - b.x) > 8 || Math.abs(a.z - b.z) > 8) continue;
        const hit = carCircleHit(a, b, ra, rb);
        if (!hit) continue;
        const freeA = a.mode === 'player' || a.mode === 'cop';
        const freeB = b.mode === 'player' || b.mode === 'cop';
        if (!freeA && !freeB) continue;
        const impact = Math.abs((a.vx - b.vx) * hit.nx + (a.vz - b.vz) * hit.nz);
        if (freeA) {
          a.x -= hit.nx * hit.depth * (freeB ? 0.5 : 1); a.z -= hit.nz * hit.depth * (freeB ? 0.5 : 1);
          if (impact > 0.2) { a.vx -= hit.nx * impact * (impact > 0 ? 1.1 : 0); a.vz -= hit.nz * impact * 1.1; }
        }
        if (freeB) {
          b.x += hit.nx * hit.depth * (freeA ? 0.5 : 1); b.z += hit.nz * hit.depth * (freeA ? 0.5 : 1);
          if (impact > 0.2) { b.vx += hit.nx * impact * 1.1; b.vz += hit.nz * impact * 1.1; }
        }
        if (impact > 2.2) {
          if (!freeA || a.mode === 'player') a.damage(impact * 1.1); else if (b.mode === 'traffic') b.damage(impact * 1.4);
          if (!freeB || b.mode === 'player') b.damage(impact * 1.1);
          if (a.mode === 'traffic') { a.trail.stun = 1.0 + impact * 0.12; }
          if (b.mode === 'traffic') { b.trail.stun = 1.0 + impact * 0.12; }
          if (impact > 5 && (a.mode === 'player' || b.mode === 'player')) {
            GTA.Audio.sfx('crash', Math.min(1, impact / 14));
            GTA.Game.shake(Math.min(0.45, impact * 0.03));
            GTA.FX.sparks((a.x + b.x) / 2, 0.8, (a.z + b.z) / 2);
          }
          if (GTA.Police) GTA.Police.onCarCollision(a, b, impact);
        }
      }
    }

    // --- cleanup ---
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (c.removed) { GTA.scene.remove(c.group); list.splice(i, 1); }
    }
  };

  Vehicles.Car = Car;
  Vehicles.DIRS = DIRS;
  Vehicles.rightOf = rightOf;
  Vehicles.lanePoint = lanePoint;
  GTA.Vehicles = Vehicles;
})();
