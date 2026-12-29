/* The player: third-person movement/camera, weapons, vehicles enter/exit, health, interactions. */
(function () {
  const GTA = window.GTA, U = GTA.U, C = GTA.CFG, City = GTA.City, W = City.W;

  const P = {
    x: C.START_X, z: C.START_Z, y: 0, vy: 0, heading: C.START_HEADING,
    vx: 0, vz: 0, speed: 0,
    health: 100, maxHealth: 100, armor: 0, cash: 500,
    weapons: null, cur: 1,
    camYaw: C.START_HEADING, camPitch: 0.24, camShake: 0, camFov: 66,
    carOrbit: 0, orbitT: 0,
    car: null, dead: false, invulnT: 0,
    fireT: 0, reloadT: 0, reloadTotal: 0, punchT: 0, stepT: 0, hurtFlash: 0, aimT: 0,
    char: null, camera: null, aim: false,
    stats: { kills: 0, carsStolen: 0, missions: 0, resprays: 0 },
  };

  P.defaultWeapons = () => [
    { owned: true, mag: 0, reserve: 0 },
    { owned: true, mag: 12, reserve: 36 },
    { owned: false, mag: 0, reserve: 0 },
    { owned: false, mag: 0, reserve: 0 },
  ];
  P.weapon = () => GTA.WEAPONS[P.cur];
  P.wst = () => P.weapons[P.cur];
  P.inCar = () => P.car !== null && !P.car.dead;

  P.init = function (camera) {
    P.camera = camera;
    P.weapons = P.defaultWeapons();
    P.char = new GTA.Character(GTA.PALETTES.player, { phase: 0 });
    P.char.setGun('pistol');
    GTA.scene.add(P.char.root);
  };

  P.resetForNewGame = function () {
    P.weapons = P.defaultWeapons(); P.cur = 1;
    P.cash = 500; P.health = 100; P.armor = 0;
    P.stats = { kills: 0, carsStolen: 0, missions: 0, resprays: 0 };
    P.respawn(C.START_X, C.START_Z, C.START_HEADING);
  };

  P.respawn = function (x, z, heading, keepHealth) {
    if (P.car) { P.car.mode = 'parked'; P.car = null; }
    if (!keepHealth) P.health = P.maxHealth;
    P.x = x; P.z = z; P.y = 0; P.vy = 0; P.vx = P.vz = 0; P.speed = 0;
    P.heading = heading; P.camYaw = heading; P.camPitch = 0.24; P.camOrbit = 0;
    P.dead = false; P.reloadT = 0; P.fireT = 0; P.punchT = 0; P.invulnT = 2.5;
    P.char.root.visible = true;
    P.setAim(false);
    if (GTA.Audio) GTA.Audio.Radio.setInCar(false);
  };

  P.look = function (dx, dy) {
    if (P.dead) return;
    if (P.car) {
      P.carOrbit = U.clamp(P.carOrbit - dx * 0.005, -2.7, 2.7);
      P.orbitT = 1.4;
      P.camPitch = U.clamp(P.camPitch + dy * 0.003, 0.08, 0.85);
    } else {
      P.camYaw -= dx * 0.0046;
      P.camPitch = U.clamp(P.camPitch + dy * 0.0036, 0.03, 1.08);
    }
  };
  P.setAim = function (v) {
    if (P.aim === v) return;
    P.aim = v;
    const def = P.weapon();
    if (!P.car) P.char.setGun(def.melee ? null : def.id);
  };

  // ---------- weapons ----------
  P.selectWeapon = function (i) {
    if (i < 0 || i >= P.weapons.length || i === P.cur) return;
    if (!P.weapons[i].owned) {
      const def = GTA.WEAPONS[i];
      if (GTA.UI) GTA.UI.notify('No ' + def.name + '. Buy one at Ironworks Arms.', 'warn');
      return;
    }
    P.cur = i; P.reloadT = 0; P.fireT = 0.1;
    const def = P.weapon();
    P.char.setGun(def.melee ? null : def.id);
    if (GTA.Audio) GTA.Audio.sfx('click', 0.6);
    if (GTA.UI) GTA.UI.notify(def.name, 'weapon');
  };
  P.cycleWeapon = function (dir) {
    for (let k = 1; k <= P.weapons.length; k++) {
      const i = ((P.cur + dir * k) % P.weapons.length + P.weapons.length) % P.weapons.length;
      if (P.weapons[i].owned) { P.selectWeapon(i); return; }
    }
  };
  P.tryReload = function () {
    const def = P.weapon(), st = P.wst();
    if (def.melee || P.reloadT > 0) return;
    if (st.mag >= def.mag) return;
    if (st.reserve <= 0) { if (GTA.UI) GTA.UI.notify('Out of ammo', 'warn'); return; }
    P.reloadT = P.reloadTotal = def.reload;
    if (GTA.Audio) GTA.Audio.sfx('reload', 0.8);
  };

  const _dir = new THREE.Vector3(), _tip = new THREE.Vector3();
  function fireBullet(def, spread) {
    const cam = P.camera;
    cam.getWorldDirection(_dir);
    _dir.x += (Math.random() - 0.5) * spread * 2;
    _dir.y += (Math.random() - 0.5) * spread * 1.1;
    _dir.z += (Math.random() - 0.5) * spread * 2;
    _dir.normalize();
    const dx = _dir.x, dy = _dir.y, dz = _dir.z;
    const ox = P.x, oy = P.y + 1.38, oz = P.z;
    const range = def.range;
    // 2D building occluder from chest
    const wall = City.ray(ox, oz, dx, dz, range);
    const wallT = wall ? wall.t : range;
    let bestT = wallT, hitType = wall ? 'wall' : null, hitObj = null;
    // people
    const people = GTA.People.list;
    for (const p of people) {
      if (p.dead || p.removed || p.role === 'mara') continue;
      const vx = p.x - ox, vz = p.z - oz;
      const t = vx * dx + vz * dz;
      if (t < 0.7 || t > bestT) continue;
      const cy = (p.dead ? 0.4 : 1.15);
      const py = cy - oy;
      const px = vx - dx * t, pyy = py - dy * t, pz = vz - dz * t;
      const perp = Math.hypot(px, pyy, pz);
      if (perp < 0.62) { bestT = t; hitType = 'person'; hitObj = p; }
    }
    // vehicles
    const cars = GTA.Vehicles.list;
    for (const c of cars) {
      if (c.removed) continue;
      const vx = c.x - ox, vz = c.z - oz;
      const t = vx * dx + vz * dz;
      if (t < 0.5 || t > bestT) continue;
      const r = c.spec.w * 0.72;
      const py = 0.82 - oy;
      const px = vx - dx * t, pyy = py - dy * t, pz = vz - dz * t;
      if (Math.hypot(px, pyy, pz) < r) {
        // avoid hitting the car we are driving / sitting in
        if (P.car === c) continue;
        bestT = t; hitType = 'car'; hitObj = c;
      }
    }
    const hx = ox + dx * bestT, hy = oy + dy * bestT, hz = oz + dz * bestT;
    // from gun tip
    P.char.root.updateMatrixWorld(true);
    P.char.gunTip.getWorldPosition(_tip);
    GTA.FX.tracer(_tip.x, _tip.y, _tip.z, hx, hy, hz, 0xffe2a8);
    GTA.FX.burst(_tip.x, _tip.y, _tip.z, 0xffe6b0, 0.95, 0.055, { grow: 1.3 });
    if (hitType === 'person') {
      hitObj.takeDamage(def.dmg, 'player');
      GTA.FX.burst(hx, hy, hz, 0xff8a6a, 0.5, 0.12, { grow: 1.2, op: 0.85 });
      if (hitObj.dead) { P.stats.kills++; if (GTA.UI) GTA.UI.hitmark(); }
      else if (GTA.UI) GTA.UI.hitmark();
    } else if (hitType === 'car') {
      hitObj.damage(def.dmg * 0.6, 'player');
      GTA.FX.sparks(hx, hy, hz);
    } else if (hitType === 'wall') {
      GTA.FX.sparks(hx, hy, hz);
    } else if (hy <= 0.08) {
      GTA.FX.sparks(hx, 0.06, hz);
    }
  }

  function tryFire() {
    if (P.dead || P.car) return;
    const def = P.weapon(), st = P.wst();
    if (P.reloadT > 0 || P.fireT > 0) return;
    if (def.melee) {
      P.fireT = def.rate; P.punchT = 0.3;
      GTA.Audio.sfx('punch', 0.85);
      // melee hit check
      const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
      let best = null, bd = 2.2;
      for (const p of GTA.People.list) {
        if (p.dead || p.removed || p.role === 'mara') continue;
        const dx = p.x - P.x, dz = p.z - P.z; const d = Math.hypot(dx, dz);
        if (d < bd && (dx * fx + dz * fz) / Math.max(d, 0.001) > 0.25) { bd = d; best = p; }
      }
      if (best) { best.takeDamage(def.dmg, 'player'); P.stats.kills += best.dead ? 1 : 0; if (best.dead && GTA.UI) GTA.UI.hitmark(); }
      else {
        const car = GTA.Vehicles.nearest(P.x + fx * 1.2, P.z + fz * 1.2, 1.0);
        if (car) { car.damage(6); GTA.FX.sparks(P.x + fx * 1.2, 0.9, P.z + fz * 1.2); }
      }
      return;
    }
    if (st.mag <= 0) {
      if (st.reserve > 0) { P.tryReload(); return; }
      if (GTA.Audio) GTA.Audio.sfx('click', 0.7);
      if (GTA.UI) GTA.UI.notify('Out of ammo — press 1 for fists or buy ammo at Ironworks', 'warn');
      P.fireT = 0.3;
      return;
    }
    st.mag--;
    P.fireT = def.rate;
    P.aimT = 0.9;
    const spread = P.aim ? def.aimSpread : def.spread;
    const pellets = def.pellets || 1;
    for (let k = 0; k < pellets; k++) fireBullet(def, pellets > 1 ? spread : spread);
    GTA.Audio.sfx(def.sfx, 1);
    GTA.Game.shake(0.08 + (def.id === 'shotgun' ? 0.14 : 0));
    P.camShake = Math.max(P.camShake, 0.05);
    // witnesses
    GTA.People.alert(P.x, P.z, 24);
    if (GTA.Police) GTA.Police.reportCrime('gunshot', { x: P.x, z: P.z });
    if (st.mag === 0 && st.reserve > 0) P.tryReload();
  }
  P.tryFire = tryFire;

  // ---------- entering / exiting vehicles ----------
  P.tryEnterCar = function () {
    if (P.dead) return;
    if (P.car) { P.exitCar(); return; }
    const car = GTA.Vehicles.nearest(P.x, P.z, 1.75);
    if (!car) return;
    P.enterCar(car);
  };
  P.enterCar = function (car) {
    if (!car || car.dead || car.removed) return;
    const wasOccupied = car.mode === 'traffic' || car.mode === 'cop';
    if (car.driverRig) { car.group.remove(car.driverRig.root); car.driverRig = null; }
    if (car.mode === 'traffic') {
      GTA.People.spawnFleeingDriver(car);
      if (GTA.Police) GTA.Police.reportCrime('carjack', { x: car.x, z: car.z });
      P.stats.carsStolen++;
    } else if (car.mode === 'cop') {
      if (GTA.Police) GTA.Police.onCopCarStolen(car);
      P.stats.carsStolen++;
    } else if (car.mode === 'parked') {
      P.stats.carsStolen++;
    }
    car.trail = null; car.mode = 'player'; car.ai.honkT = 0;
    car.inHandbrake = false; car.inThrottle = 0; car.inBrake = 0; car.inSteer = 0;
    P.car = car; P.carOrbit = 0; P.orbitT = 0;
    P.camYaw = car.heading; P.heading = car.heading;
    P.char.root.visible = false;
    P.setAim(false);
    P.fireT = 0; P.reloadT = 0;
    if (GTA.Audio) { GTA.Audio.sfx('door', 0.8); GTA.Audio.Radio.setInCar(true); }
    if (GTA.UI) { GTA.UI.notify('Stole ' + car.spec.name, 'car'); GTA.UI.showCar(car); }
  };
  P.exitCar = function (silent) {
    const car = P.car; if (!car) return;
    if (car.speed > 13 && !silent) { P.hurt(12, car.x, car.z, 'fall'); }
    const s = Math.sin(car.heading), c = Math.cos(car.heading);
    // driver side (left): -R = (c, -s)
    let nx = car.x + c * 1.5, nz = car.z - s * 1.5;
    if (City.pointBlocked(nx, nz, 0.45)) { nx = car.x - c * 1.5; nz = car.z + s * 1.5; }
    if (City.pointBlocked(nx, nz, 0.45)) { nx = car.x; nz = car.z; }
    P.x = U.clamp(nx, 3, W - 3); P.z = U.clamp(nz, 3, W - 3); P.y = 0; P.vy = 0;
    P.heading = car.heading; P.camYaw = car.heading;
    car.mode = 'parked'; car.inThrottle = 0; car.inBrake = 0; car.inSteer = 0; car.steerInput = 0; car.inHandbrake = true;
    car.vx = 0; car.vz = 0; car.vf = 0; car.speed = 0;
    P.car = null;
    P.char.root.visible = true;
    const def = P.weapon();
    P.char.setGun(def.melee ? null : def.id);
    if (GTA.Audio) { GTA.Audio.sfx('door', 0.7); GTA.Audio.Radio.setInCar(false); GTA.Audio.setEngine(false); GTA.Audio.setSkid(0); }
    if (GTA.UI) GTA.UI.hideCar();
  };

  // ---------- damage ----------
  P.hurt = function (dmg, sx, sz, cause) {
    if (P.dead || P.invulnT > 0) return;
    let d = dmg;
    if (P.armor > 0) { const a = Math.min(P.armor, d * 0.65); P.armor -= a; d -= a; }
    P.health -= d; P.hurtFlash = 1;
    if (GTA.Audio) GTA.Audio.sfx('hurt', 0.75);
    if (GTA.Game) GTA.Game.shake(Math.min(0.35, 0.1 + dmg * 0.01));
    if (P.health <= 0) { P.health = 0; P.die(cause || 'hurt'); }
  };
  P.die = function (cause) {
    if (P.dead) return;
    P.dead = true;
    if (P.car) P.exitCar(true);
    P.setAim(false);
    P.char.update(0.016, { speed: 0, dead: true });
    P.char.root.position.set(P.x, 0, P.z);
    P.char.root.rotation.y = P.heading;
    if (GTA.Audio) { GTA.Audio.setEngine(false); GTA.Audio.setSkid(0); GTA.Audio.setSiren(0); }
    if (GTA.Game) GTA.Game.onWasted(cause);
  };
  P.onExplosion = function (ex, ez, car) {
    if (P.car === car) {
      P.exitCar(true);
      P.hurt(65, ex, ez, 'explosion');
    } else {
      const d = Math.hypot(P.x - ex, P.z - ez);
      if (d < 9) P.hurt(75 * (1 - d / 9) + 12, ex, ez, 'explosion');
    }
  };
  P.areaDamage = function (x, z, r, dmg) {
    const px = P.inCar() ? P.car.x : P.x, pz = P.inCar() ? P.car.z : P.z;
    const d = Math.hypot(px - x, pz - z);
    if (d < r) P.hurt(dmg * (1 - d / r), x, z, 'explosion');
  };

  // ---------- pickups ----------
  P.collectPickup = function (pk) {
    if (pk.type === 'cash') {
      P.cash += pk.amount;
      if (GTA.Audio) GTA.Audio.sfx('cash', 0.8);
      if (GTA.UI) GTA.UI.notify('+' + U.cash(pk.amount), 'cash');
      return true;
    }
    if (pk.type === 'health') {
      if (P.health >= P.maxHealth) return false;
      P.health = Math.min(P.maxHealth, P.health + 40);
      if (GTA.Audio) GTA.Audio.sfx('pickup', 0.8);
      if (GTA.UI) GTA.UI.notify('+40 health', 'health');
      return true;
    }
    if (pk.type === 'armor') {
      if (P.armor >= 100) return false;
      P.armor = Math.min(100, P.armor + 50);
      if (GTA.Audio) GTA.Audio.sfx('pickup', 0.8);
      if (GTA.UI) GTA.UI.notify('+50 armour', 'armor');
      return true;
    }
    if (pk.type === 'ammo') {
      const idx = GTA.WEAPONS.findIndex(w => w.id === pk.weapon);
      if (idx < 0 || !P.weapons[idx].owned) return false;
      const def = GTA.WEAPONS[idx], st = P.weapons[idx];
      if (st.reserve >= def.reserveMax) return false;
      st.reserve = Math.min(def.reserveMax, st.reserve + pk.amount);
      if (GTA.Audio) GTA.Audio.sfx('pickup', 0.8);
      if (GTA.UI) GTA.UI.notify('+' + pk.amount + ' ' + def.name + ' rounds', 'ammo');
      return true;
    }
    if (pk.type === 'crate') {
      if (GTA.Audio) GTA.Audio.sfx('pickup', 0.9);
      if (GTA.UI) GTA.UI.notify('Relic crate secured', 'mission');
      return true;
    }
    return false;
  };

  // ---------- interactions ----------
  P.nearestAction = function () {
    if (P.dead) return null;
    const s = City.spots;
    if (P.car) {
      if (Math.hypot(P.car.x - s.garage.x, P.car.z - s.garage.z) < s.garage.r) {
        return { kind: 'garage', label: 'E — Respray & repair ($150)' };
      }
      return null;
    }
    const d = (sp) => Math.hypot(P.x - sp.x, P.z - sp.z);
    if (d(s.bar) < s.bar.r + 0.6) return { kind: 'bar', label: GTA.Missions && GTA.Missions.hasMission() ? 'E — Talk to Mara' : 'E — The Rusty Anchor' };
    if (d(s.gun) < s.gun.r) return { kind: 'gun', label: 'E — Ironworks Arms' };
    if (d(s.safehouse) < s.safehouse.r) return { kind: 'safehouse', label: 'E — Rest & save' };
    if (d(s.hospital) < s.hospital.r) return { kind: 'hospital', label: 'E — Heal ($80)' };
    return null;
  };
  P.interact = function () {
    if (P.dead || !GTA.Game.playing) return;
    const act = P.nearestAction(); if (!act) return;
    if (act.kind === 'bar') { if (GTA.Missions) GTA.Missions.interactMara(); return; }
    if (act.kind === 'gun') { if (GTA.Game) GTA.Game.openShop(); return; }
    if (act.kind === 'safehouse') {
      P.health = P.maxHealth;
      if (GTA.Game) GTA.Game.save();
      if (GTA.Audio) GTA.Audio.sfx('pickup', 0.8);
      if (GTA.UI) GTA.UI.notify('Rested. Health restored, game saved.', 'good');
      return;
    }
    if (act.kind === 'hospital') {
      if (P.health >= P.maxHealth) { if (GTA.UI) GTA.UI.notify('You are already in good health.', 'warn'); return; }
      if (P.cash < 80) { if (GTA.UI) GTA.UI.notify('Vesper General needs $80.', 'warn'); return; }
      P.cash -= 80; P.health = P.maxHealth;
      if (GTA.Audio) GTA.Audio.sfx('cash', 0.8);
      if (GTA.UI) GTA.UI.notify('Patched up. Health restored. (-$80)', 'good');
      return;
    }
    if (act.kind === 'garage') {
      if (P.cash < 150) { if (GTA.UI) GTA.UI.notify('Dockside Customs wants $150.', 'warn'); return; }
      if (GTA.Police && GTA.Police.wanted > 0 && GTA.Police.anyCopSees(34)) {
        if (GTA.UI) GTA.UI.notify('Too hot! Lose the cops before you come in.', 'warn');
        return;
      }
      P.cash -= 150; P.stats.resprays++;
      P.car.hp = P.car.maxHp; P.car.dead = false;
      if (GTA.Police) GTA.Police.clearWanted();
      if (GTA.Audio) GTA.Audio.sfx('cash', 0.9);
      if (GTA.UI) GTA.UI.notify('Fresh paint and a full tank. Heat cleared. (-$150)', 'good');
    }
  };

  // ---------- per-frame ----------
  function moveOnFoot(dt, keys, inp) {
    const aim = P.aim;
    let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (inp.move.x || 0);
    let iy = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (inp.move.y || 0);
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }
    const sprint = (keys.ShiftLeft || keys.ShiftRight || inp.sprint) && !aim && iy > 0.1;
    let maxSp = aim ? 2.9 : sprint ? 7.3 : 4.5;
    if (P.reloadT > 0) maxSp = Math.min(maxSp, 3.6);
    const fx = Math.sin(P.camYaw), fz = Math.cos(P.camYaw);
    const rx = -fz, rz = fx;
    const tvx = (fx * iy + rx * ix) * maxSp, tvz = (fz * iy + rz * ix) * maxSp;
    P.vx = U.damp(P.vx, tvx, 14, dt);
    P.vz = U.damp(P.vz, tvz, 14, dt);
    let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
    // jump
    const grounded = P.y <= 0.0001;
    if ((keys.Space || inp.jump) && grounded && P.vy <= 0) {
      P.vy = 6.7;
      if (GTA.Audio) GTA.Audio.sfx('step', 0.8);
    }
    if (!grounded || P.vy > 0) {
      P.vy -= 20 * dt; P.y += P.vy * dt;
      if (P.y <= 0) { P.y = 0; if (P.vy < -4) GTA.Audio.sfx('land', 0.7); P.vy = 0; }
    }
    // static collision
    const res = City.resolveCircle(nx, nz, 0.42);
    nx = res.x; nz = res.z;
    // car body collision
    for (const c of GTA.Vehicles.list) {
      if (c.removed) continue;
      const dx = nx - c.x, dz = nz - c.z;
      if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5) continue;
      const s = Math.sin(c.heading), co = Math.cos(c.heading);
      let lf = dx * s + dz * co, lr = -dx * co + dz * s;
      const hl = c.spec.l / 2 + 0.36, hw = c.spec.w / 2 + 0.36;
      if (Math.abs(lf) < hl && Math.abs(lr) < hw) {
        const pf = hl - Math.abs(lf), pr = hw - Math.abs(lr);
        if (pr < pf) lr = Math.sign(lr || 1) * hw; else lf = Math.sign(lf || 1) * hl;
        nx = c.x + s * lf - co * lr; nz = c.z + co * lf + s * lr;
      }
    }
    P.x = U.clamp(nx, 3, W - 3); P.z = U.clamp(nz, 3, W - 3);
    P.speed = Math.hypot(P.vx, P.vz);
    // heading
    if (aim || P.aimT > 0) {
      P.heading += U.angDiff(P.camYaw, P.heading) * Math.min(1, dt * 18);
      P.aimT -= dt;
    } else if (P.speed > 0.4) {
      const th = Math.atan2(P.vx, P.vz);
      P.heading += U.angDiff(th, P.heading) * Math.min(1, dt * 12);
    }
    // footsteps
    if (P.speed > 0.8 && P.y <= 0.001) {
      P.stepT -= dt * (P.speed > 5.5 ? 2.6 : 1.8);
      if (P.stepT <= 0) { P.stepT = 0.55; if (GTA.Audio) GTA.Audio.sfx('step', sprint ? 0.65 : 0.45); }
    }
    // aim / fire
    const wantAim = !!inp.aim && !P.reloadT;
    P.setAim(wantAim);
    if (inp.fire) P.tryFire();
    if (P.reloadT > 0) {
      P.reloadT -= dt;
      if (P.reloadT <= 0) {
        P.reloadT = 0;
        const def = P.weapon(), st = P.wst();
        if (!def.melee) { const take = Math.min(def.mag - st.mag, st.reserve); st.mag += take; st.reserve -= take; }
      }
    }
    // character
    P.char.root.position.set(P.x, P.y, P.z);
    P.char.root.rotation.y = P.heading;
    P.char.shadow.position.y = 0.045 - P.y;
    P.char.shadow.material.opacity = 0.85;
    const def = P.weapon();
    P.char.update(dt, {
      speed: P.y > 0.05 ? 0.5 : P.speed,
      aiming: P.aim && !def.melee,
      aimPitch: P.aim ? U.clamp(P.camPitch - 0.24, -0.5, 0.5) : 0,
      punch: P.punchT > 0 ? 1 - P.punchT / 0.3 : 0,
    });
  }

  function driveCar(dt, keys, inp) {
    const car = P.car;
    car.inSteer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - (inp.move.x || 0);
    car.inThrottle = (keys.KeyW || keys.ArrowUp ? 1 : 0) + Math.max(0, inp.move.y || 0);
    car.inBrake = (keys.KeyS || keys.ArrowDown ? 1 : 0) + Math.max(0, -(inp.move.y || 0));
    car.inThrottle = Math.min(1, car.inThrottle); car.inBrake = Math.min(1, car.inBrake);
    car.inHandbrake = !!(keys.Space || keys.ShiftLeft || inp.handbrake);
    P.x = car.x; P.z = car.z;
    // radio & engine audio
    const sp = Math.abs(car.vf);
    const rpm = Math.min(1, sp / car.spec.maxSpeed + Math.abs(car.inThrottle) * 0.18);
    if (GTA.Audio) {
      GTA.Audio.setEngine(true, rpm, car.inThrottle);
      const slide = car.inHandbrake && sp > 4 ? Math.min(1, sp / 16) : Math.min(1, Math.abs(car.steer) * sp / 30);
      GTA.Audio.setSkid(slide);
    }
    if (car.dead) { P.exitCar(true); }
  }

  const _camTarget = new THREE.Vector3();
  function updateCamera(dt) {
    const cam = P.camera;
    if (!cam) return;
    if (P.car) {
      const car = P.car;
      P.orbitT -= dt;
      if (P.orbitT <= 0) P.carOrbit = U.damp(P.carOrbit, 0, 3, dt);
      const want = car.heading + P.carOrbit;
      P.camYaw += U.angDiff(want, P.camYaw) * (1 - Math.exp(-6 * dt));
      const F = { x: Math.sin(P.camYaw), z: Math.cos(P.camYaw) };
      const spF = Math.min(1, Math.abs(car.vf) / car.spec.maxSpeed);
      let dist = 7.4 + spF * 1.4;
      const pitch = P.camPitch;
      const tx = car.x, ty = 1.45, tz = car.z;
      let cx = tx - F.x * dist * Math.cos(pitch), cz = tz - F.z * dist * Math.cos(pitch);
      let cy = ty + 1.1 + dist * Math.sin(pitch);
      for (let k = 0; k < 4 && City.pointBlocked(cx, cz, 0.4); k++) {
        dist *= 0.72;
        cx = tx - F.x * dist * Math.cos(pitch); cz = tz - F.z * dist * Math.cos(pitch);
        cy = ty + 1.1 + dist * Math.sin(pitch);
      }
      cam.position.set(cx + (Math.random() - 0.5) * P.camShake, cy + (Math.random() - 0.5) * P.camShake, cz + (Math.random() - 0.5) * P.camShake);
      cam.rotation.order = 'YXZ';
      cam.rotation.set(-pitch - 0.03, P.camYaw + Math.PI, 0);
      const fov = 66 + spF * 10;
      if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = U.damp(cam.fov, fov, 4, dt); cam.updateProjectionMatrix(); }
      return;
    }
    const F = { x: Math.sin(P.camYaw), z: Math.cos(P.camYaw) };
    const R = { x: -F.z, z: F.x };
    const pitch = P.camPitch;
    const aiming = P.aim;
    let dist = aiming ? 2.5 : 4.7;
    const shoulder = aiming ? 0.62 : 0.32;
    const tx = P.x + R.x * shoulder, ty = P.y + 1.55, tz = P.z + R.z * shoulder;
    let cx = tx - F.x * dist * Math.cos(pitch), cz = tz - F.z * dist * Math.cos(pitch);
    let cy = ty + 0.22 + dist * Math.sin(pitch);
    for (let k = 0; k < 4 && City.pointBlocked(cx, cz, 0.32); k++) {
      dist *= 0.7;
      cx = tx - F.x * dist * Math.cos(pitch); cz = tz - F.z * dist * Math.cos(pitch);
      cy = ty + 0.22 + dist * Math.sin(pitch);
    }
    cam.position.set(cx + (Math.random() - 0.5) * P.camShake, cy + (Math.random() - 0.5) * P.camShake, cz + (Math.random() - 0.5) * P.camShake);
    cam.rotation.order = 'YXZ';
    // orbit height and view pitch are decoupled: default camera looks level along the reticle
    cam.rotation.set(0.24 - pitch, P.camYaw + Math.PI, 0);
    if (Math.abs(cam.fov - 66) > 0.05) { cam.fov = U.damp(cam.fov, 66, 5, dt); cam.updateProjectionMatrix(); }
  }

  P.update = function (dt) {
    P.fireT = Math.max(0, P.fireT - dt);
    P.punchT = Math.max(0, P.punchT - dt);
    P.hurtFlash = Math.max(0, P.hurtFlash - dt * 1.6);
    P.invulnT = Math.max(0, P.invulnT - dt);
    P.camShake = Math.max(0, P.camShake - dt * 1.6);
    const inp = GTA.Input, keys = inp.keys;
    if (P.dead) { updateCamera(dt); return; }
    if (P.car) { driveCar(dt, keys, inp); updateCamera(dt); return; }
    moveOnFoot(dt, keys, inp);
    updateCamera(dt);
  };

  P.horn = function () { if (P.car && GTA.Audio) GTA.Audio.sfx('horn', 0.9); };

  P.teleport = function (x, z, heading) {
    if (P.car) P.exitCar(true);
    P.x = x; P.z = z; P.y = 0; P.vy = 0; P.vx = P.vz = 0; P.heading = heading === undefined ? P.heading : heading;
    P.camYaw = P.heading;
  };

  P.addCash = function (n) { P.cash += n; };

  GTA.Player = P;
})();
