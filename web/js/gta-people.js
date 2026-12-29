/* People: sidewalk pedestrians, mission thugs, foot cops, Mara the fixer, plus world pickups. */
(function () {
  const GTA = window.GTA, U = GTA.U, City = GTA.City, C = GTA.CFG;
  const W = City.W;
  const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const pickupGeo = {};

  // ---- sidewalk loop helpers ----
  const INSET = 1.5;
  function loopGeom(block) {
    const b = City.blockRect(block.i, block.j);
    const x0 = b.x0 + INSET, x1 = b.x1 - INSET, z0 = b.z0 + INSET, z1 = b.z1 - INSET;
    return { x0, x1, z0, z1, side: x1 - x0, perim: (x1 - x0) * 4 };
  }
  function loopPos(block, s) {
    const g = loopGeom(block), side = g.side, P = g.perim;
    s = ((s % P) + P) % P;
    if (s < side) return { x: g.x0 + s, z: g.z0, dx: 1, dz: 0 };
    if (s < side * 2) return { x: g.x1, z: g.z0 + (s - side), dx: 0, dz: 1 };
    if (s < side * 3) return { x: g.x1 - (s - side * 2), z: g.z1, dx: -1, dz: 0 };
    return { x: g.x0, z: g.z1 - (s - side * 3), dx: 0, dz: -1 };
  }
  function projectLoop(block, x, z) {
    const g = loopGeom(block), side = g.side;
    const d0 = Math.abs(z - g.z0), d1 = Math.abs(x - g.x1), d2 = Math.abs(z - g.z1), d3 = Math.abs(x - g.x0);
    const m = Math.min(d0, d1, d2, d3);
    if (m === d0) return U.clamp(x - g.x0, 0, side);
    if (m === d1) return side + U.clamp(z - g.z0, 0, side);
    if (m === d2) return side * 2 + U.clamp(g.x1 - x, 0, side);
    return side * 3 + U.clamp(g.z1 - z, 0, side);
  }

  // ---- Person ----
  class Person {
    constructor(opts) {
      opts = opts || {};
      this.role = opts.role || 'ped'; // ped | cop | thug | mara
      this.palette = opts.palette || GTA.PALETTES.peds[Math.floor(Math.random() * GTA.PALETTES.peds.length)];
      this.char = new GTA.Character(this.palette, { phase: Math.random() * 6 });
      GTA.scene.add(this.char.root);
      this.x = opts.x || 0; this.z = opts.z || 0;
      this.heading = opts.heading || 0; this.heading0 = this.heading;
      this.speed = 0;
      this.role = this.role;
      this.hp = opts.hp !== undefined ? opts.hp : (this.role === 'cop' ? 85 : this.role === 'thug' ? 65 : 40);
      this.maxHp = this.hp;
      this.dead = false; this.deadT = 0; this.removed = false;
      this.panicT = 0; this.fleeFrom = null;
      this.state = opts.state || (this.role === 'thug' ? 'guard' : 'walk');
      this.stateT = 0;
      this.armed = !!opts.armed;
      this.hostile = !!opts.hostile;
      this.group = opts.group || null;
      this.tag = opts.tag || null;
      this.aiming = false; this.aimPitch = 0; this.punchT = 0; this.punchCd = 0; this.shootCd = 0.4 + Math.random() * 0.5;
      this.block = opts.block || City.blockOf(this.x, this.z);
      this.loop = { s: opts.loopS !== undefined ? opts.loopS : projectLoop(this.block, this.x, this.z), dir: Math.random() < 0.5 ? 1 : -1 };
      this.idleT = Math.random() * 3;
      this.char.setGun(this.armed ? 'pistol' : null);
      this.sync(0);
    }
    sync(dt) {
      this.char.root.position.set(this.x, 0, this.z);
      this.char.root.rotation.y = this.heading;
      this.char.update(dt, { speed: this.dead ? 0 : this.speed, aiming: this.aiming && !this.dead, aimPitch: this.aimPitch, punch: this.punchT > 0 ? 1 - this.punchT / 0.3 : 0, dead: this.dead });
    }
    moveToward(tx, tz, maxSpeed, dt, stopAt) {
      const dx = tx - this.x, dz = tz - this.z; const d = Math.hypot(dx, dz);
      if (d < (stopAt || 0.1)) { this.speed = 0; return d; }
      const sp = Math.min(maxSpeed, d / Math.max(dt, 0.001));
      const nx = this.x + dx / d * sp * dt, nz = this.z + dz / d * sp * dt;
      const res = City.resolveCircle(nx, nz, 0.42);
      this.x = U.clamp(res.x, 3, W - 3); this.z = U.clamp(res.z, 3, W - 3);
      this.heading += U.angDiff(Math.atan2(dx, dz), this.heading) * Math.min(1, dt * 11);
      this.speed = sp;
      return d;
    }
    faceToward(tx, tz, dt) {
      this.heading += U.angDiff(Math.atan2(tx - this.x, tz - this.z), this.heading) * Math.min(1, dt * 9);
    }
    fireAt(tx, ty, tz, color) {
      const tip = U.tmp.v1;
      this.char.root.updateMatrixWorld(true);
      this.char.gunTip.getWorldPosition(tip);
      const dx = tx - tip.x, dz = tz - tip.z; const dist = Math.hypot(dx, dz);
      let ex = tx, ey = ty, ez = tz;
      const hit = City.ray(tip.x, tip.z, dx, dz, Math.max(0.1, dist - 0.4));
      if (hit) {
        const t = Math.max(0, hit.t - 0.15) / Math.max(dist, 1e-3);
        ex = tip.x + dx * t; ey = ey * 0.85; ez = tip.z + dz * t;
        GTA.FX.sparks(ex, 1.2, ez);
      }
      GTA.FX.tracer(tip.x, tip.y, tip.z, ex, ey, ez, color || 0xffd98a);
      GTA.FX.burst(tip.x, tip.y, tip.z, 0xffe2a0, 0.8, 0.06, { grow: 1.2 });
      GTA.Audio.sfx('pistol', Math.max(0.12, 1 - dist / 75));
      return !!hit;
    }
    takeDamage(dmg, cause) {
      if (this.dead || this.role === 'mara' || this.removed) return;
      this.hp -= dmg;
      if (this.role === 'thug') this.hostile = true;
      if (this.role === 'ped') { this.panicT = 8; this.fleeFrom = { x: this.x, z: this.z }; }
      GTA.FX.burst(this.x, 1.2, this.z, 0xe8e2d2, 0.6, 0.12, { grow: 1.4, op: 0.9 });
      if (this.hp <= 0) { this.die(cause); return; }
      if (cause === 'player' && GTA.Police && !this.hitReported) {
        this.hitReported = true;
        GTA.Police.reportCrime(this.role === 'cop' ? 'cop_hit' : 'assault', this);
      }
    }
    die(cause) {
      if (this.dead) return;
      this.dead = true; this.deadT = 0; this.panicT = 0; this.speed = 0; this.aiming = false;
      this.char.setGun(null);
      GTA.Audio.sfx('punch', 0.6);
      if (this.role === 'thug' || this.role === 'cop') People.spawnPickup('cash', this.x + 0.4, this.z + 0.3, { amount: this.role === 'cop' ? 20 : 30 + Math.floor(Math.random() * 60) });
      else if (Math.random() < 0.65) People.spawnPickup('cash', this.x + 0.3, this.z + 0.2, { amount: 8 + Math.floor(Math.random() * 28) });
      if (cause === 'player' && GTA.Police) GTA.Police.reportCrime(this.role === 'cop' ? 'cop_kill' : 'kill', this);
      if (this.role === 'cop' && GTA.Police) GTA.Police.onCopDown(this);
    }
    update(dt) {
      if (this.removed) return;
      if (this.dead) {
        this.deadT += dt;
        if (this.deadT > 22 && this.role === 'ped') this.remove();
        if (this.role !== 'cop' && this.role !== 'thug' && this.deadT > 22) this.remove();
        this.sync(dt);
        return;
      }
      const P = GTA.Player;
      if (this.role === 'mara') {
        this.speed = 0; this.aiming = false;
        if (P && Math.hypot(P.x - this.x, P.z - this.z) < 9) this.faceToward(P.x, P.z, dt);
        else this.heading += U.angDiff(this.heading0, this.heading) * Math.min(1, dt * 3);
        this.sync(dt); return;
      }
      if (this.role === 'cop') { this.sync(dt); return; } // AI lives in gta-police.js
      if (this.role === 'thug') { this.updateThug(dt); this.sync(dt); return; }
      // ---- pedestrian ----
      this.punchT = 0;
      if (this.panicT > 0) {
        this.panicT -= dt;
        const fx = this.fleeFrom ? this.fleeFrom.x : this.x - 1, fz = this.fleeFrom ? this.fleeFrom.z : this.z - 1;
        let dx = this.x - fx, dz = this.z - fz; const d = Math.hypot(dx, dz) || 1;
        dx /= d; dz /= d;
        const sp = 4.1;
        const res = City.resolveCircle(this.x + dx * sp * dt, this.z + dz * sp * dt, 0.42);
        this.x = U.clamp(res.x, 3, W - 3); this.z = U.clamp(res.z, 3, W - 3);
        this.heading += U.angDiff(Math.atan2(dx, dz), this.heading) * Math.min(1, dt * 13);
        this.speed = sp;
        if (this.panicT <= 0) {
          this.block = City.blockOf(this.x, this.z);
          this.loop.s = projectLoop(this.block, this.x, this.z);
          this.state = 'walk';
        }
        this.sync(dt); return;
      }
      // soft separation from player
      if (P && !P.dead && !P.inCar()) {
        const dx = this.x - P.x, dz = this.z - P.z; const d = Math.hypot(dx, dz);
        if (d < 0.75 && d > 0.001) { const push = (0.75 - d); this.x += dx / d * push; this.z += dz / d * push; }
      }
      if (this.state === 'idle') {
        this.speed = 0; this.idleT -= dt;
        if (this.idleT <= 0) this.state = 'walk';
      } else {
        const g = loopGeom(this.block);
        const ws = 1.35;
        this.loop.s = ((this.loop.s + this.loop.dir * ws * dt) % g.perim + g.perim) % g.perim;
        const lp = loopPos(this.block, this.loop.s);
        this.x = lp.x; this.z = lp.z;
        const h = Math.atan2(lp.dx * this.loop.dir, lp.dz * this.loop.dir);
        this.heading += U.angDiff(h, this.heading) * Math.min(1, dt * 8);
        this.speed = ws;
        if (Math.random() < dt * 0.045) { this.state = 'idle'; this.idleT = 1.5 + Math.random() * 3.5; }
      }
      this.sync(dt);
    }
    updateThug(dt) {
      const P = GTA.Player;
      if (!P || P.dead) { this.speed = 0; this.aiming = false; return; }
      const d = Math.hypot(P.x - this.x, P.z - this.z);
      if (!this.hostile) {
        this.speed = 0;
        if (d < 17) this.hostile = true;
        return;
      }
      this.punchCd -= dt; this.shootCd -= dt; if (this.punchT > 0) this.punchT -= dt;
      if (!City.los(this.x, this.z, P.x, P.z)) { this.moveToward(P.x, P.z, 4.8, dt, 1.5); this.aiming = false; return; }
      if (this.armed) {
        if (d > 10) { this.moveToward(P.x, P.z, 4.6, dt, 6); this.aiming = false; }
        else {
          this.speed = 0; this.aiming = true; this.faceToward(P.x, P.z, dt);
          if (this.shootCd <= 0) {
            this.shootCd = 0.95 + Math.random() * 0.25;
            const hit = this.fireAt(P.x, 1.2, P.z);
            if (!hit && Math.random() < 0.5) P.hurt(7 + Math.random() * 5, this.x, this.z, 'thug');
          }
        }
      } else {
        if (d > 1.9) { this.moveToward(P.x, P.z, 5.1, dt, 1.6); this.aiming = false; }
        else {
          this.speed = 0; this.faceToward(P.x, P.z, dt);
          if (this.punchCd <= 0) {
            this.punchCd = 0.85; this.punchT = 0.3;
            GTA.Audio.sfx('punch', 0.7);
            P.hurt(9 + Math.random() * 5, this.x, this.z, 'thug');
          }
        }
      }
    }
    remove() {
      if (this.removed) return;
      this.removed = true;
      GTA.scene.remove(this.char.root);
      const i = People.list.indexOf(this); if (i >= 0) People.list.splice(i, 1);
    }
  }

  // ---- pickups ----
  function pickupMesh(type) {
    if (pickupGeo[type]) return pickupGeo[type];
    const m = new U.Merge();
    if (type === 'cash') {
      m.box(0, 0.16, 0, 0.56, 0.26, 0.34, 0x2f9e58);
      m.box(0, 0.16, 0, 0.6, 0.1, 0.38, 0xe8dcae);
    } else if (type === 'health') {
      m.box(0, 0.22, 0, 0.5, 0.32, 0.4, 0xf4f1e8);
      m.box(0, 0.39, 0, 0.3, 0.06, 0.1, 0xd8322c);
      m.box(0, 0.39, 0, 0.1, 0.06, 0.3, 0xd8322c);
    } else if (type === 'armor') {
      m.box(0, 0.34, 0, 0.44, 0.5, 0.26, 0x3d6fd0);
      m.box(0, 0.6, 0, 0.2, 0.1, 0.24, 0x9fc0ff);
    } else if (type === 'ammo') {
      m.box(0, 0.2, 0, 0.46, 0.3, 0.3, 0x4a5232);
      m.box(0, 0.37, 0, 0.3, 0.06, 0.2, 0xd9c06a);
    } else if (type === 'crate') {
      m.box(0, 0.45, 0, 0.9, 0.9, 0.9, 0x8a6a44);
      m.box(0, 0.45, 0, 0.94, 0.16, 0.94, 0x5f4830);
      m.box(0, 0.45, 0, 0.16, 0.94, 0.94, 0x5f4830);
      m.box(0, 0.95, 0, 0.4, 0.08, 0.4, 0x4dfbe8);
    }
    pickupGeo[type] = m.build();
    return pickupGeo[type];
  }

  const People = { list: [], pickups: [], pedTarget: 17, spawnT: 0, mara: null };

  People.spawnPed = function (x, z, opts) {
    opts = opts || {};
    const block = opts.block || City.blockOf(x, z);
    const p = new Person(Object.assign({ role: 'ped', x, z, block, palette: GTA.PALETTES.peds[Math.floor(Math.random() * GTA.PALETTES.peds.length)] }, opts));
    People.list.push(p);
    return p;
  };
  People.spawnCop = function (x, z, opts) {
    opts = opts || {};
    const p = new Person(Object.assign({ role: 'cop', x, z, armed: true, hp: 85, palette: Math.random() < 0.5 ? GTA.PALETTES.cop : GTA.PALETTES.cop2 }, opts));
    p.heading = opts.heading || 0;
    People.list.push(p);
    return p;
  };
  People.spawnThug = function (x, z, opts) {
    opts = opts || {};
    const p = new Person(Object.assign({ role: 'thug', x, z, armed: opts.armed !== false, hp: opts.hp || 65, palette: Math.random() < 0.6 ? GTA.PALETTES.thug : GTA.PALETTES.thug2 }, opts));
    p.heading0 = p.heading = opts.heading === undefined ? Math.PI : opts.heading;
    People.list.push(p);
    return p;
  };
  People.spawnPickup = function (type, x, z, opts) {
    opts = opts || {};
    const mesh = new THREE.Mesh(pickupMesh(type), bodyMat);
    mesh.position.set(x, 0.05, z);
    GTA.scene.add(mesh);
    const gl = type === 'crate' ? U.glowSprite(0x4dfbe8, 2.6, 0.5) : U.glowSprite(type === 'cash' ? 0x5ed97a : type === 'health' ? 0xff6a5a : type === 'armor' ? 0x6fa8ff : 0xffd27a, 1.6, 0.35);
    gl.position.set(x, 0.5, z);
    GTA.scene.add(gl);
    const pk = { type, x, z, amount: opts.amount || 0, weapon: opts.weapon || null, mesh, gl, taken: false, tag: opts.tag || opts.group || null, t: Math.random() * 6 };
    People.pickups.push(pk);
    return pk;
  };
  People.pickupsByTag = function (tag) { return People.pickups.filter(p => !p.taken && p.tag === tag); };
  People.clearTag = function (tag) {
    for (let i = People.pickups.length - 1; i >= 0; i--) {
      const p = People.pickups[i];
      if (p.tag === tag) { GTA.scene.remove(p.mesh); GTA.scene.remove(p.gl); People.pickups.splice(i, 1); }
    }
  };

  People.alert = function (x, z, radius) {
    for (const p of People.list) {
      if (p.dead || p.role !== 'ped' || p.panicT > 0) continue;
      if (Math.hypot(p.x - x, p.z - z) < radius) { p.panicT = 7 + Math.random() * 3; p.fleeFrom = { x, z }; }
    }
  };
  People.blast = function (x, z, radius, dmg) {
    for (const p of People.list.slice()) {
      if (p.dead || p.role === 'mara') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < radius) p.takeDamage(dmg * (1 - d / radius) + 15, 'explosion');
    }
  };
  People.hitByCar = function (car, p, sp) {
    if (p.dead || p.role === 'mara' || p.removed) return;
    const dmg = sp * 8;
    const cause = car.mode === 'player' ? 'player' : 'car';
    if (p.role === 'ped') { p.panicT = 9; p.fleeFrom = { x: car.x, z: car.z }; }
    p.takeDamage(dmg, cause);
    // nudged aside
    p.x += Math.sin(car.heading) * 0.6; p.z += Math.cos(car.heading) * 0.6;
    const res = City.resolveCircle(p.x, p.z, 0.42); p.x = res.x; p.z = res.z;
  };
  People.byGroup = function (group) { return People.list.filter(p => p.group === group); };
  People.spawnFleeingDriver = function (car) {
    const p = People.spawnPed(car.x - Math.sin(car.heading) * 2.2, car.z - Math.cos(car.heading) * 2.2, { block: City.blockOf(car.x, car.z) });
    p.panicT = 10; p.fleeFrom = { x: car.x, z: car.z };
    return p;
  };

  People.init = function () {
    const m = City.spots.mara;
    People.mara = new Person({ role: 'mara', x: m.x, z: m.z, heading: m.heading, hp: 9999, palette: GTA.PALETTES.mara });
    People.list.push(People.mara);
    // starting pedestrians around the spawn area
    for (let k = 0; k < 6; k++) People.spawnPedNear(C.START_X, C.START_Z, false);
  };

  People.spawnPedNear = function (px, pz, minDist) {
    for (let tries = 0; tries < 8; tries++) {
      const bi = U.clamp(City.blockOf(px, pz).i + Math.floor(Math.random() * 7) - 3, 0, City.N - 1);
      const bj = U.clamp(City.blockOf(px, pz).j + Math.floor(Math.random() * 7) - 3, 0, City.N - 1);
      const block = { i: bi, j: bj };
      const g = loopGeom(block);
      const s = Math.random() * g.perim;
      const lp = loopPos(block, s);
      const d = Math.hypot(lp.x - px, lp.z - pz);
      if (d < (minDist === false ? 0 : 18) || d > 95) continue;
      if (City.pointBlocked(lp.x, lp.z, 0.4)) continue;
      return People.spawnPed(lp.x, lp.z, { block, loopS: s });
    }
    return null;
  };

  People.update = function (dt) {
    const P = GTA.Player;
    const px = P ? P.x : 260, pz = P ? P.z : 260;
    // maintain pedestrians
    let pedCount = 0, removeFar = [];
    for (const p of People.list) {
      if (p.role === 'ped' && !p.dead) {
        pedCount++;
        if (Math.hypot(p.x - px, p.z - pz) > 130) removeFar.push(p);
      }
    }
    for (const p of removeFar) p.remove();
    People.spawnT -= dt;
    if (pedCount < People.pedTarget && People.spawnT <= 0) {
      People.spawnT = 0.5;
      People.spawnPedNear(px, pz, true);
    }
    // update every person
    for (const p of People.list.slice()) p.update(dt);
    // cars vs people / player
    const cars = GTA.Vehicles.list;
    for (const car of cars) {
      if (car.removed || car.speed < 2.2) continue;
      const sinH = Math.sin(car.heading), cosH = Math.cos(car.heading);
      const hl = car.spec.l / 2 + 0.30, hw = car.spec.w / 2 + 0.30;
      for (const p of People.list) {
        if (p.dead || p.role === 'mara' || p.removed) continue;
        const dx = p.x - car.x, dz = p.z - car.z;
        if (Math.abs(dx) > 4.2 || Math.abs(dz) > 4.2) continue;
        const lf = dx * sinH + dz * cosH, lr = -dx * cosH + dz * sinH;
        if (Math.abs(lf) < hl && Math.abs(lr) < hw) People.hitByCar(car, p, car.speed);
      }
      // moving traffic / cops hitting the player on foot
      if (P && !P.dead && !P.inCar() && car.mode !== 'player') {
        const dx = P.x - car.x, dz = P.z - car.z;
        if (Math.abs(dx) < 4.2 && Math.abs(dz) < 4.2) {
          const lf = dx * sinH + dz * cosH, lr = -dx * cosH + dz * sinH;
          if (Math.abs(lf) < hl && Math.abs(lr) < hw) {
            P.hurt(car.speed * 2.4, car.x, car.z, 'car');
            P.x += lr * 0.6; P.z -= lf * 0.6;
          }
        }
      }
    }
    // pickups
    for (let i = People.pickups.length - 1; i >= 0; i--) {
      const pk = People.pickups[i];
      pk.t += dt;
      pk.mesh.rotation.y = pk.t * (pk.type === 'crate' ? 0.3 : 1.6);
      pk.mesh.position.y = 0.08 + Math.sin(pk.t * 2.4) * 0.07;
      pk.gl.position.y = 0.55 + Math.sin(pk.t * 2.4) * 0.08;
      if (pk.type === 'crate') pk.gl.material.opacity = 0.35 + Math.sin(pk.t * 3) * 0.15;
      if (pk.taken) { GTA.scene.remove(pk.mesh); GTA.scene.remove(pk.gl); People.pickups.splice(i, 1); continue; }
      if (P && !P.dead && !P.inCar() && Math.hypot(P.x - pk.x, P.z - pk.z) < (pk.type === 'crate' ? 1.9 : 1.5)) {
        if (P.collectPickup(pk)) pk.taken = true;
      }
    }
  };

  People.reset = function () {
    for (const p of People.list.slice()) { GTA.scene.remove(p.char.root); if (p.char.shadow) GTA.scene.remove(p.char.shadow); }
    People.list.length = 0;
    for (const pk of People.pickups) { GTA.scene.remove(pk.mesh); GTA.scene.remove(pk.gl); }
    People.pickups.length = 0;
    People.mara = null;
  };

  People.Person = Person;
  GTA.People = People;
})();
