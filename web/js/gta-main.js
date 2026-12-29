/* Bootstrap: renderer, sky/day-night, input (keyboard, mouse, touch), loop, save/load, wasted/busted. */
(function () {
  const GTA = window.GTA, U = GTA.U, C = GTA.CFG, City = GTA.City;

  const Game = { playing: false, modal: null, time: 0, dayT: C.START_TIME, overlayActive: null, overlayT: 0, saveT: 10, hadSave: null };
  GTA.Game = Game;
  Game.modalOpen = () => Game.modal !== null;

  let renderer, scene, camera, hemi, sun, cv;
  let skyNight, skyDay, skyDusk, fogDark;

  function fatal(msg) {
    const d = document.createElement('div');
    d.id = 'fatal';
    d.innerHTML = '<div><h1>GRAPHICS UNAVAILABLE</h1><p>' + U.esc(msg) + '</p></div>';
    document.body.appendChild(d);
  }

  // ---------- sky ----------
  function applyDayNight() {
    const t = Game.dayT;
    const elev = Math.sin((t - 0.25) * Math.PI * 2); // 0.25 sunrise, 0.5 noon, 0.75 sunset
    const day = U.smooth(-0.06, 0.42, elev);
    const dusk = Math.max(0, 1 - Math.abs(elev) * 2.4);
    const night = 1 - day;
    const sky = skyNight.clone().lerp(skyDay, day).lerp(skyDusk, dusk * 0.7);
    scene.background.copy(sky);
    scene.fog.color.copy(sky).lerp(fogDark, 0.35);
    hemi.intensity = 0.48 + day * 0.46;
    hemi.color.setHex(0xbcd3ff).lerp(new THREE.Color(0xffd2a4), dusk * 0.55);
    sun.intensity = day * 1.15;
    sun.color.setHex(0xfff2dc).lerp(new THREE.Color(0xff9c5e), dusk * 0.85);
    const az = (t - 0.25) * Math.PI * 2;
    sun.position.set(Math.cos(az) * 140, 40 + Math.max(0.06, elev) * 150, 70);
    City.mats.winMat.color.setRGB(0.44 + 0.56 * night, 0.5 + 0.5 * night, 0.58 + 0.42 * night);
    City.mats.glowMat.color.setScalar(0.62 + 0.38 * night);
    City.mats.poolMat.opacity = night * 0.6;
  }

  // ---------- world init ----------
  function initWorld() {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      fatal('This browser could not start WebGL, which Vesper City needs.');
      throw e;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    cv = renderer.domElement;
    cv.id = 'gl';
    document.getElementById('game').appendChild(cv);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b2436);
    scene.fog = new THREE.Fog(0x1b2436, 75, 360);
    skyNight = new THREE.Color(0x0a1020); skyDay = new THREE.Color(0x6f9cc4); skyDusk = new THREE.Color(0xe0763a); fogDark = new THREE.Color(0x1a2230);
    camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 900);
    camera.rotation.order = 'YXZ';
    hemi = new THREE.HemisphereLight(0xbcd3ff, 0x4a4034, 0.55);
    sun = new THREE.DirectionalLight(0xffe6c2, 0.85);
    sun.position.set(-80, 120, 40);
    scene.add(hemi, sun);
    GTA.scene = scene;

    addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });

    City.build(scene);
    GTA.FX.init(scene);
    GTA.Player.init(camera);
    GTA.People.init();
    GTA.Vehicles.initParked();
    GTA.UI.init();
    applyDayNight();
    camera.position.set(C.START_X, 6, C.START_Z + 10);
    camera.rotation.set(-0.18, Math.PI, 0);
  }

  // ---------- modal / pause helpers ----------
  function clearInput() {
    if (!GTA.Input) return;
    for (const k in GTA.Input.keys) delete GTA.Input.keys[k];
    GTA.Input.move.x = 0; GTA.Input.move.y = 0;
    GTA.Input.fire = false; GTA.Input.aim = false; GTA.Input.jump = false; GTA.Input.sprint = false; GTA.Input.handbrake = false;
  }

  // ---------- save / load ----------
  Game.save = function () {
    if (!Game.playing || GTA.Player.dead) return;
    try {
      const P = GTA.Player;
      localStorage.setItem(C.SAVE_KEY, JSON.stringify({
        v: 1, cash: P.cash, armor: P.armor, health: P.health, weapons: P.weapons, cur: P.cur, stats: P.stats,
        pos: [P.x, P.z], heading: P.heading, dayT: Game.dayT, missionsIdx: GTA.Missions.idx, radioIdx: GTA.Audio.Radio.idx, time: Game.time,
      }));
    } catch (e) { /* storage may be blocked; play continues */ }
  };
  Game.load = function () {
    try {
      const raw = localStorage.getItem(C.SAVE_KEY); if (!raw) return null;
      const d = JSON.parse(raw); if (!d || d.v !== 1) return null;
      return d;
    } catch (e) { return null; }
  };
  Game.save = Game.save.bind(Game);

  Game.continueGame = function () {
    const d = Game.hadSave;
    if (!d) return Game.newGame();
    const P = GTA.Player;
    P.cash = Number.isFinite(d.cash) ? d.cash : 500;
    P.armor = Number.isFinite(d.armor) ? U.clamp(d.armor, 0, 100) : 0;
    P.health = Number.isFinite(d.health) && d.health > 0 ? U.clamp(d.health, 1, 100) : 100;
    if (Array.isArray(d.weapons) && d.weapons.length === 4) {
      P.weapons = d.weapons.map(w => ({ owned: !!(w && w.owned), mag: Number.isFinite(w && w.mag) ? w.mag : 0, reserve: Number.isFinite(w && w.reserve) ? w.reserve : 0 }));
    }
    P.weapons[0].owned = true; P.weapons[1].owned = true;
    P.cur = Number.isInteger(d.cur) && d.cur >= 0 && d.cur < 4 && P.weapons[d.cur].owned ? d.cur : 1;
    if (d.stats) {
      P.stats.kills = d.stats.kills | 0; P.stats.carsStolen = d.stats.carsStolen | 0;
      P.stats.missions = d.stats.missions | 0; P.stats.resprays = d.stats.resprays | 0;
    }
    GTA.Missions.idx = U.clamp(d.missionsIdx | 0, 0, GTA.Missions.defs.length);
    Game.dayT = Number.isFinite(d.dayT) ? d.dayT : C.START_TIME;
    Game.time = Number.isFinite(d.time) ? d.time : 0;
    if (Number.isFinite(d.radioIdx)) GTA.Audio.Radio.idx = U.clamp(d.radioIdx | 0, 0, GTA.RADIO.length - 1);
    let x = C.START_X, z = C.START_Z, h = C.START_HEADING;
    if (Array.isArray(d.pos) && Number.isFinite(d.pos[0]) && Number.isFinite(d.pos[1]) &&
      d.pos[0] > 4 && d.pos[0] < City.W - 4 && d.pos[1] > 4 && d.pos[1] < City.W - 4 && !City.pointBlocked(d.pos[0], d.pos[1], 0.6)) {
      x = d.pos[0]; z = d.pos[1]; h = Number.isFinite(d.heading) ? d.heading : 0;
    }
    const def = P.weapon();
    P.char.setGun(def.melee ? null : def.id);
    P.respawn(x, z, h, true);
    Game.begin();
  };

  Game.newGame = function () {
    try { localStorage.removeItem(C.SAVE_KEY); sessionStorage.setItem('twb_vesper_fresh', '1'); } catch (e) { /* ignore */ }
    location.reload();
  };

  Game.begin = function () {
    Game.playing = true;
    Game.last = performance.now();
    Game.modal = null;
    GTA.UI.hideStart();
    GTA.UI.els.touch.classList.toggle('hidden', !TOUCH);
    GTA.Audio.init();
    GTA.Audio.Radio.setInCar(false);
    GTA.UI.updateStars();
    setTimeout(() => {
      if (!Game.playing) return;
      GTA.UI.notify('Welcome to Vesper City, Rook.', 'good');
      GTA.UI.notify('Mara is waiting at The Rusty Anchor — follow the M on your radar.', 'mission');
    }, 400);
  };

  // ---------- wasted / busted ----------
  Game.onWasted = function () {
    if (Game.overlayActive) return;
    const P = GTA.Player;
    const fine = Math.min(P.cash, 100);
    P.cash -= fine;
    GTA.Missions.fail();
    GTA.Police.clearWanted();
    GTA.Audio.setEngine(false); GTA.Audio.setSkid(0); GTA.Audio.setSiren(0);
    GTA.Audio.sfx('fail', 0.9);
    GTA.UI.bigOverlay('WASTED', 'Vesper General patched you up. Medical bill: ' + U.cash(fine), 'wasted');
    clearInput();
    Game.overlayActive = 'wasted'; Game.overlayT = 3.1;
  };
  Game.onBusted = function () {
    if (Game.overlayActive || GTA.Player.dead) return;
    const P = GTA.Player;
    const bail = Math.min(P.cash, 400);
    P.cash -= bail;
    GTA.Missions.fail();
    GTA.Police.clearWanted();
    if (P.car) P.exitCar(true);
    GTA.Audio.setEngine(false); GTA.Audio.setSkid(0); GTA.Audio.setSiren(0);
    GTA.Audio.sfx('fail', 0.9);
    GTA.UI.bigOverlay('BUSTED', 'Bailed out at Precinct 9. Bail cost: ' + U.cash(bail), 'busted');
    clearInput();
    Game.overlayActive = 'busted'; Game.overlayT = 3.1;
  };
  function endOverlay() {
    const kind = Game.overlayActive;
    Game.overlayActive = null;
    GTA.UI.hideOverlay();
    const s = City.spots;
    if (kind === 'wasted') GTA.Player.respawn(s.hospitalRespawn.x, s.hospitalRespawn.z, 0);
    else GTA.Player.respawn(s.policeRespawn.x, s.policeRespawn.z, 0);
    GTA.Player.invulnT = 3;
    Game.saveT = 10;
    Game.save();
  }

  // ---------- shop ----------
  Game.openShop = function () { GTA.UI.openShop(); };
  Game.buyShopItem = function (id) {
    const item = GTA.SHOP_STOCK.find(i => i.id === id); if (!item) return false;
    const P = GTA.Player;
    if (P.cash < item.price) { GTA.UI.notify('Not enough cash', 'warn'); return false; }
    let notify = '';
    if (item.weapon) {
      const idx = GTA.WEAPONS.findIndex(w => w.id === item.weapon);
      const def = GTA.WEAPONS[idx], st = P.weapons[idx];
      const buyingGun = item.id === 'smg' || item.id === 'shotgun';
      if (buyingGun && st.owned) { GTA.UI.notify('Already owned', 'warn'); return false; }
      if (!buyingGun && !st.owned) { GTA.UI.notify('Buy the ' + def.name + ' first', 'warn'); return false; }
      if (buyingGun) { st.owned = true; st.mag = def.mag; st.reserve = Math.min(def.reserveMax, item.ammo); }
      else {
        if (st.reserve + item.ammo > def.reserveMax) { GTA.UI.notify('Ammo full', 'warn'); return false; }
        st.reserve += item.ammo;
      }
    } else if (item.armor) { if (P.armor >= 100) { GTA.UI.notify('Armour full', 'warn'); return false; } P.armor = 100; }
    else if (item.health) { if (P.health >= P.maxHealth) { GTA.UI.notify('Full health', 'warn'); return false; } P.health = P.maxHealth; }
    P.cash -= item.price;
    GTA.Audio.sfx('cash', 0.9);
    GTA.UI.notify('Bought ' + item.label + '  (-' + U.cash(item.price) + ')', 'good');
    if (item.id === 'smg' || item.id === 'shotgun') P.selectWeapon(GTA.WEAPONS.findIndex(w => w.id === item.weapon));
    Game.save();
    return true;
  };

  // ---------- shake ----------
  Game.shake = function (a) {
    const P = GTA.Player;
    P.camShake = Math.max(P.camShake, a);
  };

  // ---------- input ----------
  const TOUCH = window.matchMedia('(pointer: coarse)').matches || (('ontouchstart' in window) && navigator.maxTouchPoints > 0 && !window.matchMedia('(any-pointer: fine)').matches);
  document.body.classList.toggle('touch', TOUCH);
  const Input = GTA.Input = { keys: {}, move: { x: 0, y: 0 }, fire: false, aim: false, sprint: false, jump: false, handbrake: false };

  function bindInput() {
    addEventListener('keydown', e => {
      if (e.code === 'Escape') {
        if (Game.modal === 'dialog') GTA.UI.dialogNext(true);
        else if (Game.modal === 'map') GTA.UI.closeModal();
        else if (Game.modal) GTA.UI.closeModal();
        else if (Game.playing) GTA.UI.openPause();
        return;
      }
      if (!Game.playing) return;
      if (Game.modal) {
        if ((e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') && Game.modal === 'dialog') { e.preventDefault(); GTA.UI.dialogNext(false); }
        return;
      }
      if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault();
      Input.keys[e.code] = true;
      if (e.repeat) return;
      if (GTA.Audio.ctx && GTA.Audio.ctx.state === 'suspended') GTA.Audio.ctx.resume();
      const P = GTA.Player;
      if (P.dead || Game.overlayActive) return;
      if (e.code === 'KeyF') P.tryEnterCar();
      else if (e.code === 'KeyE') P.interact();
      else if (e.code === 'KeyR') { if (P.car) GTA.Audio.Radio.next(); else P.tryReload(); }
      else if (e.code === 'Digit1') P.selectWeapon(0);
      else if (e.code === 'Digit2') P.selectWeapon(1);
      else if (e.code === 'Digit3') P.selectWeapon(2);
      else if (e.code === 'Digit4') P.selectWeapon(3);
      else if (e.code === 'KeyQ') P.cycleWeapon(-1);
      else if (e.code === 'KeyH') P.horn();
      else if (e.code === 'KeyM' || e.code === 'Tab') GTA.UI.openMap();
      else if (e.code === 'KeyP') GTA.UI.openPause();
    });
    addEventListener('keyup', e => { delete Input.keys[e.code]; });
    addEventListener('blur', () => { clearInput(); });

    // mouse
    let lockedOnce = false;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => {
      if (!Game.playing || Game.modal) return;
      if (GTA.Audio.ctx && GTA.Audio.ctx.state === 'suspended') GTA.Audio.ctx.resume();
      if (document.pointerLockElement !== cv) {
        try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) { /* drag fallback */ }
      }
      if (e.button === 0) Input.fire = true;
      if (e.button === 2) Input.aim = true;
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) Input.fire = false;
      if (e.button === 2) Input.aim = false;
    });
    addEventListener('mousemove', e => {
      if (!Game.playing || Game.modal) return;
      if (document.pointerLockElement === cv) GTA.Player.look(e.movementX, e.movementY);
      else if (e.buttons) GTA.Player.look(e.movementX || 0, e.movementY || 0);
    });
    addEventListener('wheel', e => {
      if (!Game.playing || Game.modal) return;
      if (!GTA.Player.car && Math.abs(e.deltaY) > 2) GTA.Player.cycleWeapon(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === cv;
      if (!locked && lockedOnce && Game.playing && !Game.modal && !Game.overlayActive) GTA.UI.openPause();
      lockedOnce = locked;
    });

    // touch controls
    const E = GTA.UI.els;
    const stick = E.stick, knob = E.stickKnob;
    let stickId = null, stickC = { x: 0, y: 0 };
    const setStick = (e) => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - stickC.x, dy = e.clientY - stickC.y;
      const max = r.width * 0.36, d = Math.hypot(dx, dy);
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      Input.move.x = dx / max; Input.move.y = -dy / max;
    };
    stick.addEventListener('pointerdown', e => {
      stickId = e.pointerId; const r = stick.getBoundingClientRect();
      stickC = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      stick.setPointerCapture && stick.setPointerCapture(e.pointerId); setStick(e); e.preventDefault();
    });
    stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) setStick(e); });
    const endStick = e => { if (e.pointerId === stickId) { stickId = null; knob.style.transform = ''; Input.move.x = 0; Input.move.y = 0; } };
    stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);

    const hold = (el, key) => {
      el.addEventListener('pointerdown', e => { Input[key] = true; e.preventDefault(); });
      el.addEventListener('pointerup', () => { Input[key] = false; });
      el.addEventListener('pointercancel', () => { Input[key] = false; });
      el.addEventListener('pointerleave', () => { Input[key] = false; });
    };
    hold(E.tFire, 'fire'); hold(E.tAim, 'aim'); hold(E.tJump, 'jump'); hold(E.tRun, 'sprint');
    E.tCar.addEventListener('pointerdown', e => { e.preventDefault(); if (!Game.modal) GTA.Player.tryEnterCar(); });
    E.tUse.addEventListener('pointerdown', e => { e.preventDefault(); if (!Game.modal) GTA.Player.interact(); });
    E.tPause.addEventListener('pointerdown', e => { e.preventDefault(); if (Game.modal) GTA.UI.closeModal(); else if (Game.playing) GTA.UI.openPause(); });

    // touch look: drag on canvas (not over controls)
    const looks = {};
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !Game.playing || Game.modal) return;
      looks[e.pointerId] = { x: e.clientX, y: e.clientY };
    });
    cv.addEventListener('pointermove', e => {
      const f = looks[e.pointerId]; if (!f) return;
      GTA.Player.look((e.clientX - f.x) * 1.5, (e.clientY - f.y) * 1.5);
      f.x = e.clientX; f.y = e.clientY;
    });
    const endLook = e => { delete looks[e.pointerId]; };
    cv.addEventListener('pointerup', endLook); cv.addEventListener('pointercancel', endLook);
  }

  // ---------- loop ----------
  let savedLast = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - (Game.last || now)) / 1000));
    if (!Game.playing) { Game.last = now; renderer.render(scene, camera); return; }
    if (Game.modal) {
      clearInput();
      if (document.pointerLockElement) document.exitPointerLock();
      Game.last = now;
      renderer.render(scene, camera);
      return;
    }
    Game.last = now;
    Game.time += dt;
    Game.dayT = (Game.dayT + dt / C.DAY_LENGTH) % 1;
    applyDayNight();
    GTA.Player.update(dt);
    GTA.Vehicles.update(dt);
    GTA.People.update(dt);
    GTA.Police.update(dt);
    if (Game.overlayActive) {
      Game.overlayT -= dt;
      if (Game.overlayT <= 0) endOverlay();
    } else {
      GTA.Missions.update(dt);
      Game.saveT -= dt;
      if (Game.saveT <= 0) { Game.saveT = 12; Game.save(); }
    }
    GTA.FX.update(dt);
    if (GTA.UI.dlg === null) GTA.UI.update(dt, now);
    renderer.render(scene, camera);
  }

  // ---------- boot ----------
  function boot() {
    const fresh = (() => { try { const f = sessionStorage.getItem('twb_vesper_fresh'); if (f) sessionStorage.removeItem('twb_vesper_fresh'); return !!f; } catch (e) { return false; } })();
    try { Game.hadSave = Game.load(); } catch (e) { Game.hadSave = null; }
    GTA.UI.showStart(!!Game.hadSave);
    GTA.UI.cache = {};
    GTA.UI.els.btnNew.onclick = () => { if (GTA.Audio) GTA.Audio.init(); Game.newGame(); };
    GTA.UI.els.btnContinue.onclick = () => { if (GTA.Audio) GTA.Audio.init(); Game.continueGame(); };
    bindInput();
    requestAnimationFrame(frame);
    if (fresh) {
      // after "New Game" reload: go straight in (audio unlocks on first click/key)
      Game.begin();
    }
    // debug / test hooks
    GTA.debug = {
      state() {
        const P = GTA.Player;
        return {
          playing: Game.playing, modal: Game.modal, overlay: Game.overlayActive,
          x: +P.x.toFixed(2), z: +P.z.toFixed(2), cash: P.cash, health: P.health, armor: P.armor,
          inCar: P.inCar(), car: P.car ? P.car.type : null, carTag: P.car ? P.car.tag : null, speed: P.car ? +Math.abs(P.car.vf).toFixed(1) : 0,
          wanted: GTA.Police.wanted, cops: GTA.Police.units.length, cruisers: GTA.Police.cars.length, helis: GTA.Police.helis.length,
          mission: GTA.Missions.active ? { id: GTA.Missions.active.def.id, step: GTA.Missions.active.step, text: GTA.Missions.stepText() } : null,
          missionIdx: GTA.Missions.idx, peds: GTA.People.list.filter(p => p.role === 'ped' && !p.dead).length,
          cars: GTA.Vehicles.list.length, traffic: GTA.Vehicles.list.filter(c => c.mode === 'traffic').length,
          weapon: P.weapon().id, mag: P.wst().mag, reserve: P.wst().reserve, district: City.districtAt(P.x, P.z),
        };
      },
      teleport(x, z, h) { GTA.Player.teleport(x, z, h); },
      tpTo(name) {
        const s = City.spots, P = GTA.Player;
        if (name === 'bar') P.teleport(s.bar.x, s.bar.z, Math.PI);
        else if (name === 'gun') P.teleport(s.gun.x, s.gun.z, Math.PI);
        else if (name === 'safehouse') P.teleport(s.safehouse.x, s.safehouse.z, Math.PI);
        else if (name === 'garage') P.teleport(s.garage.x, s.garage.z + 6, Math.PI);
        else if (name === 'plaza') P.teleport(s.plaza.x, s.plaza.z + 12, Math.PI);
        else if (name === 'parking') P.teleport(188, 116, 0);
        else if (name === 'repo') P.teleport(404, 446, Math.PI);
        else if (name === 'docks') P.teleport(44, 442, Math.PI);
        else if (name === 'neon') P.teleport(368, 124, Math.PI);
        else if (name === 'neonDrop') P.teleport(368, 108, Math.PI);
        else if (name === 'market') P.teleport(404, 108, Math.PI);
      },
      wanted(n) { GTA.Police.clearWanted(); if (n > 0) GTA.Police.add(n, 'Debug heat'); },
      cash(n) { GTA.Player.cash += n; },
      giveAll() { const P = GTA.Player; P.weapons.forEach((w, i) => { w.owned = true; const d = GTA.WEAPONS[i]; if (!d.melee) { w.mag = d.mag; w.reserve = d.reserveMax; } }); P.health = 100; },
      spawnCar(type, x, z, h) { return GTA.Vehicles.spawn(type || 'sedan', x === undefined ? GTA.Player.x + 3 : x, z === undefined ? GTA.Player.z : z, h || 0, { mode: 'parked' }).id; },
      copCar(x, z) { return GTA.Vehicles.spawn('police', x === undefined ? GTA.Player.x + 8 : x, z === undefined ? GTA.Player.z : z, 0, { mode: 'cop', driver: true }).id; },
      startMission(i) { GTA.Missions.debugStart(i); },
      skipStep() { GTA.Missions.skipStep(); },
      passMission() { if (GTA.Missions.active) { while (GTA.Missions.active && GTA.Missions.active.def.steps.length > GTA.Missions.active.step + 1) GTA.Missions.skipStep(); GTA.Missions.skipStep(); } },
      interact() { GTA.Player.interact(); },
      enterCar() { GTA.Player.tryEnterCar(); },
      dialogNext(decline) { GTA.UI.dialogNext(!!decline); },
      setDay(t) { Game.dayT = t; applyDayNight(); },
      get people() { return GTA.People.list; },
      get spots() { return City.spots; },
      get missionDefs() { return GTA.Missions.defs; },
      mine() { return GTA.Player; },
    };
    window.VC = GTA.debug;
  }

  function start() {
    initWorld();
    boot();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
