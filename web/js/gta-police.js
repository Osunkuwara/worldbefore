/* Wanted level, witness reporting, police cruisers, foot officers, helicopter and arrest logic. */
(function () {
  const GTA = window.GTA, U = GTA.U, City = GTA.City, W = City.W;

  const S = {
    wanted: 0, evade: 0, flash: 0,
    cars: [], units: [], helis: [],
    spawnT: 0, footSpawnT: 0, bustT: 0,
    lastLabel: '',
  };

  function playerPos() {
    const P = GTA.Player;
    return P.inCar() ? { x: P.car.x, z: P.car.z } : { x: P.x, z: P.z };
  }
  function witnessed(x, z, radius) {
    for (const p of GTA.People.list) {
      if (p.dead || p.removed || p.role === 'mara') continue;
      if (Math.hypot(p.x - x, p.z - z) < radius && City.los(p.x, p.z, x, z)) return true;
    }
    for (const u of S.units) if (!u.dead && Math.hypot(u.x - x, u.z - z) < radius + 20) return true;
    return false;
  }

  S.add = function (stars, label) {
    if (stars <= 0 || GTA.Player.dead) return;
    const prev = S.wanted;
    S.wanted = Math.min(5, S.wanted + stars);
    S.evade = 0; S.flash = 1.4;
    if (S.wanted > prev) S.everSeen = false;
    if (S.wanted > prev) {
      if (GTA.UI) { GTA.UI.starFlash(); GTA.UI.notify(label || 'Wanted level increased', 'crime'); }
      if (GTA.Audio) GTA.Audio.sfx('star', 0.9);
    }
  };

  S.reportCrime = function (type, info) {
    if (GTA.Player.dead) return;
    const now = GTA.Game ? GTA.Game.time : 0;
    if (S.lastCrime && S.lastCrime.type === type && now - S.lastCrime.t < 1.2) return;
    const mark = () => { S.lastCrime = { type, t: now }; };
    switch (type) {
      case 'gunshot': if (witnessed(info.x, info.z, 30)) { if (S.wanted === 0) S.add(1, 'Discharging a firearm in public'); mark(); } break;
      case 'assault': if (witnessed(info.x, info.z, 26)) { if (S.wanted < 2) S.add(1, 'Assault'); mark(); } break;
      case 'kill': if (witnessed(info.x, info.z, 42)) { S.add(S.wanted === 0 ? 2 : S.wanted < 3 ? 1 : 0, 'Murder'); mark(); } break;
      case 'carjack': if (witnessed(info.x, info.z, 32) && S.wanted === 0) S.add(1, 'Grand theft auto'); break;
      case 'cop_hit': S.add(2, 'Assaulting an officer'); break;
      case 'cop_kill': S.add(3, 'Killing an officer'); break;
      case 'ram_cop': S.add(1, 'Ramming a police cruiser'); break;
      default: break;
    }
  };

  function clearUnits() {
    for (const u of S.units) if (u && !u.removed) u.remove();
    S.units.length = 0;
    for (const c of S.cars) if (c && !c.removed) { c.mode = 'parked'; c.inHandbrake = true; c.inThrottle = 0; c.inBrake = 1; }
    S.cars.length = 0;
    for (const h of S.helis) h.remove();
    S.helis.length = 0;
    S.bustT = 0;
    if (GTA.Audio) GTA.Audio.setSiren(0);
  }
  S.clearWanted = function () {
    S.wanted = 0; S.evade = 0; S.flash = 0; S.everSeen = false;
    clearUnits();
    if (GTA.UI) GTA.UI.updateStars();
  };
  S.reset = function () { S.clearWanted(); };

  // ---------- spawning ----------
  function spawnCruiser() {
    const pl = playerPos();
    let ni = null, nj = null, dir = 0;
    for (let tries = 0; tries < 16; tries++) {
      const i = Math.floor(Math.random() * (City.N + 1)), j = Math.floor(Math.random() * (City.N + 1));
      const p = { x: City.rc(i), z: City.rc(j) };
      const d = Math.hypot(p.x - pl.x, p.z - pl.z);
      if (d < 36 || d > 88) continue;
      ni = i; nj = j; break;
    }
    if (ni === null) return null;
    // prefer a direction along the road that leads toward the player
    const ddx = pl.x - City.rc(ni), ddz = pl.z - City.rc(nj);
    const toward = Math.abs(ddx) > Math.abs(ddz) ? (ddx > 0 ? 0 : 2) : (ddz > 0 ? 1 : 3);
    const dirs = [toward, (toward + 2) % 4, (toward + 1) % 4, (toward + 3) % 4];
    for (const d of dirs) {
      if (!GTA.Vehicles.DIRS[d]) continue;
      const dx = GTA.Vehicles.DIRS[d].x, dz = GTA.Vehicles.DIRS[d].z;
      if (ni + dx < 0 || ni + dx > City.N || nj + dz < 0 || nj + dz > City.N) continue;
      const lp = GTA.Vehicles.lanePoint(ni, nj, d);
      if (City.pointBlocked(lp.x, lp.z, 1.6)) continue;
      const car = GTA.Vehicles.spawn('police', lp.x, lp.z, Math.atan2(dx, dz), { mode: 'cop', driver: true });
      car.cop = { crew: 2, deployed: false, stuckT: 0, reverseT: 0, shootCd: 1 + Math.random(), blocks: false };
      S.cars.push(car);
      return car;
    }
    return null;
  }
  function deployCrew(car) {
    if (!car.cop || car.cop.crew <= 0) return;
    const s = Math.sin(car.heading), c = Math.cos(car.heading);
    const rx = -c, rz = s; // right vector
    for (let k = 0; k < car.cop.crew; k++) {
      const side = k === 0 ? -1 : 1;
      let ux = car.x + rx * side * 1.8 - s * 0.6, uz = car.z + rz * side * 1.8 - c * 0.6;
      if (City.pointBlocked(ux, uz, 0.4)) { ux = car.x - s * 3; uz = car.z - c * 3; }
      const u = GTA.People.spawnCop(ux, uz, { heading: car.heading });
      u.cop = { car, shootCd: 0.6 + Math.random() * 0.5 };
      S.units.push(u);
    }
    car.cop.crew = 0; car.cop.deployed = true; car.cop.blocks = true;
  }
  function spawnExtraFoot() {
    const pl = playerPos();
    for (let tries = 0; tries < 10; tries++) {
      const a = Math.random() * Math.PI * 2, r = 45 + Math.random() * 40;
      const x = U.clamp(pl.x + Math.cos(a) * r, 12, W - 12), z = U.clamp(pl.z + Math.sin(a) * r, 12, W - 12);
      if (City.pointBlocked(x, z, 0.6) || !City.los(x, z, pl.x, pl.z)) continue;
      if (City.districtAt(x, z) && Math.hypot(x - pl.x, z - pl.z) < 40) continue;
      const u = GTA.People.spawnCop(x, z, {});
      u.cop = { car: null, shootCd: 0.8 };
      S.units.push(u);
      return u;
    }
    return null;
  }

  // ---------- helicopter ----------
  function buildHeli() {
    const body = new U.Merge();
    body.box(0, 0, 0, 2.2, 1.5, 3.4, 0x1b2430);
    body.box(0, 0.95, -0.3, 1.5, 0.6, 2.0, 0x263242);
    body.box(0, 0.35, -2.8, 0.5, 0.5, 3.0, 0x1b2430);
    body.box(0, 0.95, -4.25, 0.22, 1.5, 0.8, 0x263242);
    body.box(0, -0.35, 1.7, 1.5, 0.6, 0.4, 0x2c3a4a);
    body.box(-1.05, -0.9, -0.5, 0.12, 0.12, 2.6, 0x0d1014);
    body.box(1.05, -0.9, -0.5, 0.12, 0.12, 2.6, 0x0d1014);
    body.cyl(0, 1.35, 0, 0.14, 0.5, 0x0d1014);
    const rotor = new U.Merge();
    rotor.box(0, 0, 0, 9.5, 0.08, 0.6, 0x0f1318);
    rotor.box(0, 0, 0, 0.6, 0.08, 9.5, 0x0f1318);
    const tailRotor = new U.Merge();
    tailRotor.box(0.3, 0.95, -4.25, 0.08, 1.9, 0.22, 0x0f1318);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const g = new THREE.Group();
    const bodyMesh = new THREE.Mesh(body.build(), mat); g.add(bodyMesh);
    const rotorMesh = new THREE.Mesh(rotor.build(), mat); rotorMesh.position.y = 1.68; g.add(rotorMesh);
    const tailMesh = new THREE.Mesh(tailRotor.build(), mat); g.add(tailMesh);
    const coneGeo = new THREE.ConeGeometry(6.5, 34, 14, 1, true);
    coneGeo.translate(0, -17, 0);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    return { g, rotorMesh, tailMesh, cone };
  }
  class Heli {
    constructor() {
      const b = buildHeli();
      this.group = b.g; this.rotor = b.rotorMesh; this.tail = b.tailMesh; this.cone = b.cone;
      this.angle = Math.random() * Math.PI * 2;
      const pl = playerPos();
      this.x = pl.x + 20; this.z = pl.z + 20; this.y = 30;
      this.group.position.set(this.x, this.y, this.z);
      GTA.scene.add(this.group, this.cone);
      this.shootCd = 1.5;
      this.lastShot = 0;
    }
    update(dt) {
      const P = GTA.Player, pl = playerPos();
      this.angle += dt * 0.36;
      const tx = pl.x + Math.cos(this.angle) * 25, tz = pl.z + Math.sin(this.angle) * 25;
      this.x = U.damp(this.x, tx, 1.4, dt); this.z = U.damp(this.z, tz, 1.4, dt);
      this.group.position.set(this.x, this.y + Math.sin(this.angle * 2) * 0.6, this.z);
      this.group.lookAt(pl.x, 0.5, pl.z);
      this.rotor.rotation.y += dt * 26; this.tail.rotation.x += dt * 22;
      // spotlight cone
      const origin = U.tmp.v2.set(this.x, this.y, this.z);
      const dir = U.tmp.v3.set(pl.x - this.x, 0.2 - this.y, pl.z - this.z).normalize();
      U.tmp.q1.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      this.cone.position.copy(origin); this.cone.quaternion.copy(U.tmp.q1);
      // shooting at high wanted levels
      if (S.wanted >= 4 && !P.dead) {
        this.shootCd -= dt;
        if (this.shootCd <= 0) {
          this.shootCd = 1.1 + Math.random() * 0.6;
          GTA.FX.tracer(this.x, this.y - 1, this.z, pl.x + (Math.random() - 0.5) * 2, 1.1, pl.z + (Math.random() - 0.5) * 2, 0xffd27a);
          GTA.Audio.sfx('smg', 0.5);
          if (Math.random() < 0.28) {
            if (P.inCar()) P.car.damage(8); else P.hurt(8 + Math.random() * 5, this.x, this.z, 'heli');
          }
        }
      }
    }
    remove() {
      GTA.scene.remove(this.group, this.cone);
      this.cone.geometry.dispose();
    }
  }

  // ---------- car AI ----------
  function nodeOf(x, z) {
    return {
      i: U.clamp(Math.round((x - City.rc(0)) / City.CELL), 0, City.N),
      j: U.clamp(Math.round((z - City.rc(0)) / City.CELL), 0, City.N),
    };
  }
  function roadDist(x, z) {
    const ci = U.clamp(Math.round((x - City.rc(0)) / City.CELL), 0, City.N);
    const cj = U.clamp(Math.round((z - City.rc(0)) / City.CELL), 0, City.N);
    return Math.min(Math.abs(x - City.rc(ci)), Math.abs(z - City.rc(cj)));
  }
  function buildCopPath(car, tx, tz) {
    const a = nodeOf(car.x, car.z), b = nodeOf(tx, tz);
    const nodes = [{ i: a.i, j: a.j }];
    let i = a.i, j = a.j;
    while (i !== b.i) { i += Math.sign(b.i - i); nodes.push({ i, j }); }
    while (j !== b.j) { j += Math.sign(b.j - j); nodes.push({ i, j }); }
    const wps = [];
    for (let k = 1; k < nodes.length; k++) {
      const p = nodes[k - 1], q = nodes[k];
      const dx = Math.sign(q.i - p.i), dz = Math.sign(q.j - p.j);
      wps.push({ x: City.rc(q.i) + (-dz) * City.LANE, z: City.rc(q.j) + dx * City.LANE });
    }
    // leave the road and go straight for the player only when they are close to a street;
    // otherwise cruise to the intersection beside them and deploy on foot.
    if (wps.length === 0 || roadDist(tx, tz) < 12 || Math.hypot(tx - car.x, tz - car.z) < 26) wps.push({ x: tx, z: tz, final: true });
    return wps;
  }
  function updateCopCar(car, dt) {
    const P = GTA.Player, pl = playerPos();
    const cp = car.cop;
    if (!cp || car.dead || car.removed) return;
    const dx = pl.x - car.x, dz = pl.z - car.z;
    const dist = Math.hypot(dx, dz);
    cp.shootCd -= dt;
    if (cp.blocks) {
      car.inThrottle = 0; car.inBrake = 1; car.inSteer = 0; car.inHandbrake = true;
      return;
    }
    const los = City.los(car.x, car.z, pl.x, pl.z);
    if (!cp.deployed && cp.crew > 0 && dist < 32 && los) {
      if (Math.abs(car.vf) < 9) { deployCrew(car); return; }
      car.inThrottle = 0; car.inBrake = 1; car.inSteer = 0; car.inHandbrake = false;
      return;
    }
    // shooting from the cruiser
    if (S.wanted >= 2 && dist < 24 && los && cp.shootCd <= 0 && !P.dead) {
      cp.shootCd = 1.0 + Math.random() * 0.5;
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      GTA.FX.tracer(car.x + fx * 2.0, 1.2, car.z + fz * 2.0, pl.x + (Math.random() - 0.5) * 1.6, 1.2, pl.z + (Math.random() - 0.5) * 1.6, 0xffd27a);
      GTA.FX.burst(car.x + fx * 2.0, 1.2, car.z + fz * 2.0, 0xffe2a0, 0.8, 0.06, { grow: 1.2 });
      GTA.Audio.sfx('pistol', Math.max(0.2, 1 - dist / 60));
      if (Math.random() < 0.38) {
        if (P.inCar()) P.car.damage(9); else P.hurt(9 + Math.random() * 5, car.x, car.z, 'cop');
      }
    }
    // driving: road-aware waypoint path, refreshed regularly
    cp.pathT = (cp.pathT || 0) - dt;
    if (!cp.path || cp.pathT <= 0) {
      cp.path = buildCopPath(car, pl.x, pl.z);
      cp.wp = 0; cp.pathT = 0.9;
    }
    let wp = cp.path[cp.wp] || cp.path[cp.path.length - 1];
    let guard = 0;
    while (wp && cp.wp < cp.path.length - 1 && Math.hypot(wp.x - car.x, wp.z - car.z) < (wp.final ? 3.5 : 4.5) && guard++ < 8) {
      cp.wp++; wp = cp.path[cp.wp];
    }
    if (!wp) { car.inThrottle = 0; car.inBrake = 1; return; }
    const wdx = wp.x - car.x, wdz = wp.z - car.z;
    const ang = Math.atan2(wdx, wdz);
    const diff = U.angDiff(ang, car.heading);
    let steer = U.clamp(diff * 2.2, -1, 1);
    let throttle = 1, brake = 0;
    if (Math.abs(diff) > 1.1 && car.vf > 7) { throttle = 0; brake = 1; }
    if (wp.final && dist < 7 && car.vf > 9) { throttle = 0; brake = 1; }
    // obstacle probes
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    if (car.vf > 3 && City.pointBlocked(car.x + fx * 5.5, car.z + fz * 5.5, 0.9)) {
      const lx = Math.sin(car.heading + 0.6), lz = Math.cos(car.heading + 0.6);
      const rx = Math.sin(car.heading - 0.6), rz = Math.cos(car.heading - 0.6);
      const lFree = !City.pointBlocked(car.x + lx * 5, car.z + lz * 5, 0.9);
      const rFree = !City.pointBlocked(car.x + rx * 5, car.z + rz * 5, 0.9);
      steer = lFree ? 1 : rFree ? -1 : steer;
      throttle = 0; brake = 1;
    }
    // weave around vehicles directly ahead
    let ahead = null, aheadD = 7.5;
    for (const c of GTA.Vehicles.list) {
      if (c === car || c.removed) continue;
      const ox = c.x - car.x, oz = c.z - car.z;
      const fwd = ox * fx + oz * fz;
      if (fwd <= 0.5 || fwd > aheadD) continue;
      const lat = -ox * fz + oz * fx;
      if (Math.abs(lat) > 2.2) continue;
      aheadD = fwd; ahead = { lat };
    }
    if (ahead) {
      steer = U.clamp(steer + (ahead.lat >= 0 ? -0.75 : 0.75), -1, 1);
      if (aheadD < 4) { throttle = 0; brake = 1; }
    }
    if (Math.abs(car.vf) < 0.9 && throttle > 0) cp.stuckT += dt; else cp.stuckT = 0;
    if (cp.stuckT > 1.0) { cp.reverseT = 1.0; cp.stuckT = 0; }
    if (cp.reverseT > 0) {
      cp.reverseT -= dt; throttle = 0; brake = 1; steer = -steer;
    }
    car.inSteer = steer; car.inThrottle = throttle; car.inBrake = brake; car.inHandbrake = false;
  }

  // ---------- man-down / stolen hooks ----------
  S.onCopDown = function (u) {
    const i = S.units.indexOf(u);
    if (i >= 0) S.units.splice(i, 1);
    if (GTA.Player) GTA.Player.stats.kills++;
  };
  S.onCopCarStolen = function (car) {
    const i = S.cars.indexOf(car); if (i >= 0) S.cars.splice(i, 1);
    if (car.cop && car.cop.crew > 0) {
      const s = Math.sin(car.heading), c = Math.cos(car.heading);
      const sgn = Math.random() < 0.5 ? 1 : -1;
      const u = GTA.People.spawnCop(car.x - c * sgn * 1.9, car.z + s * sgn * 1.9, { heading: car.heading });
      u.cop = { car: null, shootCd: 0.5 };
      u.hostile = true;
      S.units.push(u);
    }
    car.cop = null;
    S.add(2, 'Grand theft auto — police cruiser');
  };
  S.onCarDestroyed = function (car) {
    const i = S.cars.indexOf(car); if (i >= 0) S.cars.splice(i, 1);
    if (car.cop && car.cop.crew > 0) {
      // crew perishes with the cruiser
      const s = Math.sin(car.heading), c = Math.cos(car.heading);
      for (let k = 0; k < 2; k++) {
        const u = GTA.People.spawnCop(car.x + (k ? 0.7 : -0.7), car.z, {});
        u.takeDamage(999, 'explosion');
      }
    }
    car.cop = null;
  };
  S.onCarCollision = function (a, b, impact) {
    const P = GTA.Player;
    if (!P.car) return;
    const aCop = a.mode === 'cop', bCop = b.mode === 'cop';
    if ((aCop && b === P.car) || (bCop && a === P.car)) {
      if (impact > 5) S.reportCrime('ram_cop', {});
    }
  };
  S.blast = function (x, z) {
    for (const c of S.cars.slice()) {
      if (c.removed) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < 8) c.damage(70 * (1 - d / 8) + 20);
    }
  };
  S.anyCopSees = function (radius) {
    const P = GTA.Player, px = P.x, pz = P.z;
    for (const u of S.units) if (!u.dead && Math.hypot(u.x - px, u.z - pz) < radius && City.los(u.x, u.z, px, pz)) return true;
    for (const c of S.cars) if (!c.removed && Math.hypot(c.x - px, c.z - pz) < radius && City.los(c.x, c.z, px, pz)) return true;
    for (const h of S.helis) return true;
    return false;
  };

  // ---------- main update ----------
  S.update = function (dt) {
    const P = GTA.Player;
    if (!P) return;
    S.flash = Math.max(0, S.flash - dt);
    const pl = playerPos();
    const alive = S.units.filter(u => !u.dead && !u.removed);
    if (alive.length !== S.units.length) S.units = alive;
    if (S.cars.length) S.cars = S.cars.filter(c => !c.removed);

    if (S.wanted > 0 && !P.dead) {
      // --- detection / evasion ---
      let seen = false, nearest = 1e9;
      for (const u of S.units) {
        const d = Math.hypot(u.x - pl.x, u.z - pl.z);
        nearest = Math.min(nearest, d);
        if (d < 46 && City.los(u.x, u.z, pl.x, pl.z)) seen = true;
      }
      for (const c of S.cars) {
        const d = Math.hypot(c.x - pl.x, c.z - pl.z);
        nearest = Math.min(nearest, d);
        if (d < 58 && City.los(c.x, c.z, pl.x, pl.z)) seen = true;
      }
      for (const h of S.helis) { nearest = Math.min(nearest, Math.hypot(h.x - pl.x, h.z - pl.z)); seen = true; }
      if (seen) { S.evade = 0; S.everSeen = true; }
      else if (S.everSeen) S.evade += dt;
      const threshold = 4.5 + S.wanted * 1.3;
      if (S.evade > threshold) {
        S.evade = 0; S.wanted--;
        if (GTA.UI) GTA.UI.notify(S.wanted > 0 ? 'Wanted level down' : 'You lost the cops', S.wanted > 0 ? 'crime' : 'good');
        if (S.wanted === 0) S.clearWanted();
        else if (GTA.UI) GTA.UI.updateStars();
      }
      // --- population targets by stars ---
      const wantCars = S.wanted === 1 ? 1 : S.wanted === 2 ? 2 : S.wanted === 3 ? 3 : S.wanted === 4 ? 4 : 5;
      const wantHeli = S.wanted >= 4 ? 2 : S.wanted >= 3 ? 1 : 0;
      S.spawnT -= dt;
      if (S.cars.length < wantCars && S.spawnT <= 0) { S.spawnT = 2.6 - S.wanted * 0.2; spawnCruiser(); }
      S.footSpawnT -= dt;
      if (S.wanted >= 3 && S.units.length + S.cars.length * 2 < S.wanted * 2 && S.footSpawnT <= 0) { S.footSpawnT = 2.2; spawnExtraFoot(); }
      while (S.helis.length < wantHeli) S.helis.push(new Heli());
      // --- unit AI ---
      for (const c of S.cars) updateCopCar(c, dt);
      let arresting = false;
      for (const u of S.units) {
        if (u.dead) continue;
        const cp = u.cop || (u.cop = { car: null, shootCd: 0.7 });
        cp.shootCd -= dt;
        const dx = pl.x - u.x, dz = pl.z - u.z;
        const d = Math.hypot(dx, dz);
        const los = d < 30 && City.los(u.x, u.z, pl.x, pl.z);
        const close = P.inCar() ? d < 3.6 && P.car.speed < 3.5 : d < 2.3 && P.speed < 4;
        if (close && los) {
          arresting = true;
          u.speed = 0; u.aiming = false; u.faceToward(pl.x, pl.z, dt);
        } else if (S.wanted >= 2 && los && d < 27 && d > 3.5) {
          u.speed = 0; u.aiming = true; u.faceToward(pl.x, pl.z, dt);
          if (cp.shootCd <= 0 && !P.dead) {
            cp.shootCd = 0.9 + Math.random() * 0.45;
            const hit = u.fireAt(P.x, P.inCar() ? 0.9 : 1.15, P.z);
            if (!hit && Math.random() < (P.inCar() ? 0.5 : 0.36)) {
              if (P.inCar()) P.car.damage(8 + S.wanted * 2); else P.hurt(9 + Math.random() * 6 + S.wanted, u.x, u.z, 'cop');
            }
          }
        } else {
          u.aiming = false;
          const gripped = P.inCar();
          u.moveToward(pl.x, pl.z, gripped ? 5.4 : 4.9, dt, 1.8);
          if (d < 1.6 || (gripped && d < 2.6)) u.moveToward(pl.x, pl.z, 1, dt, 1.1);
        }
      }
      if (arresting && S.wanted > 0 && !P.invulnT) S.bustT += dt; else S.bustT = Math.max(0, S.bustT - dt * 2);
      if (S.bustT > 0.65) { S.bustT = 0; if (GTA.Game) GTA.Game.onBusted(); }
      for (const h of S.helis) h.update(dt);
      // siren proximity
      if (GTA.Audio) {
        if (nearest < 1e8) GTA.Audio.setSiren(U.clamp(1 - nearest / 75, 0, 1) * (S.wanted > 0 ? 1 : 0));
        else GTA.Audio.setSiren(0);
      }
    } else {
      // no heat: units leave / despawn
      for (const u of S.units) if (!u.dead && Math.hypot(u.x - pl.x, u.z - pl.z) > 90) u.remove();
      S.units = S.units.filter(u => !u.removed);
      for (const c of S.cars) if (Math.hypot(c.x - pl.x, c.z - pl.z) > 120) { c.mode = 'parked'; c.inHandbrake = true; }
      if (GTA.Audio) GTA.Audio.setSiren(0);
      if (S.helis.length) { for (const h of S.helis) h.remove(); S.helis.length = 0; }
    }
    if (S.wanted === 0 && S.cars.length) {
      // park abandoned cruisers after a while (keeps city lively, no permanent army)
      for (const c of S.cars) {
        if (Math.hypot(c.x - pl.x, c.z - pl.z) > 130) {
          c.mode = 'parked'; c.inHandbrake = true; c.cop = null;
        }
      }
      S.cars = S.cars.filter(c => c.mode === 'cop' && !c.removed);
    }
  };

  S.spawnTest = function (n) {
    for (let k = 0; k < (n || 1); k++) spawnCruiser();
  };
  GTA.Police = S;
})();
