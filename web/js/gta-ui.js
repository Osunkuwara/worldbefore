/* HUD, rotating radar, big map, notifications, dialogue, shop, pause menu and overlays. */
(function () {
  const GTA = window.GTA, U = GTA.U, City = GTA.City;
  const UI = { els: {}, cache: {}, notifT: [], bannerT: null, overT: null };

  const $ = id => document.getElementById(id);

  UI.init = function () {
    const ids = ['start', 'btnNew', 'btnContinue', 'hud', 'missionBox', 'missionTitle', 'missionObj', 'notifs', 'cash', 'stars', 'radioTag',
      'crosshair', 'hitmark', 'district', 'radar', 'weaponName', 'ammo', 'carBox', 'carName', 'speedo', 'prompt', 'vignette',
      'banner', 'bannerTitle', 'bannerReward', 'bannerTag', 'bigOverlay', 'ovTitle', 'ovSub',
      'pausePanel', 'pauseResume', 'pauseMap', 'pauseMute', 'pauseRestart', 'pauseStats', 'pauseControls',
      'mapPanel', 'mapBig', 'mapClose', 'dialogPanel', 'dlgWho', 'dlgText', 'dlgNext', 'dlgDecline',
      'shopPanel', 'shopCash', 'shopBody', 'shopClose', 'touch', 'stick', 'stickKnob', 'tFire', 'tAim', 'tCar', 'tUse', 'tJump', 'tRun', 'tPause'];
    for (const id of ids) UI.els[id] = $(id);
    // stars
    let sh = '';
    for (let i = 0; i < 5; i++) sh += '<span class="star">&#9733;</span>';
    UI.els.stars.innerHTML = sh;
    UI.starEls = [...UI.els.stars.querySelectorAll('.star')];
    UI.radarCtx = UI.els.radar.getContext('2d');
    UI.mapCtx = UI.els.mapBig.getContext('2d');

    UI.els.pauseResume.onclick = () => UI.closeModal();
    UI.els.pauseMap.onclick = () => { UI.els.pausePanel.classList.remove('on'); UI.openMap(); };
    UI.els.pauseMute.onclick = () => { const m = GTA.Audio.Radio.toggleMute(); UI.els.pauseMute.textContent = m ? 'Sound: OFF' : 'Sound: ON'; };
    UI.els.pauseRestart.onclick = () => { if (confirm('Start a new game? Your progress in Vesper City will be reset.')) { UI.closeModal(); GTA.Game.newGame(); } };
    UI.els.mapClose.onclick = () => { UI.els.mapPanel.classList.remove('on'); GTA.Game.modal = null; };
    UI.els.dlgNext.onclick = () => UI.dialogNext(false);
    UI.els.dlgDecline.onclick = () => UI.dialogNext(true);
    UI.els.shopClose.onclick = () => { UI.els.shopPanel.classList.remove('on'); GTA.Game.modal = null; };
    for (const p of [UI.els.pausePanel, UI.els.mapPanel, UI.els.dialogPanel, UI.els.shopPanel]) {
      p.addEventListener('pointerdown', e => { if (e.target === p) { if (p === UI.els.dialogPanel) UI.dialogNext(true); else UI.closeModal(); } });
    }
    // pickups / starting world health items
    if (GTA.People) {
      const P = GTA.Places;
      GTA.People.spawnPickup('health', P.hospital.x - 2, P.hospital.z + 0.4, {});
      GTA.People.spawnPickup('health', P.safehouse.x - 2.2, P.safehouse.z + 0.4, {});
      GTA.People.spawnPickup('armor', P.gun.x + 2.2, P.gun.z + 0.4, {});
      GTA.People.spawnPickup('ammo', P.gun.x - 2.2, P.gun.z + 0.4, { weapon: 'pistol', amount: 24 });
    }
  };

  // ---------- start screen ----------
  UI.showStart = function (hasSave) {
    UI.els.start.classList.remove('hidden');
    UI.els.hud.classList.add('hidden');
    UI.els.btnContinue.classList.toggle('hidden', !hasSave);
    UI.els.btnNew.textContent = hasSave ? 'New Game' : 'Enter Vesper City';
    UI.els.btnNew.classList.add('primary');
  };
  UI.hideStart = function () {
    UI.els.start.classList.add('hidden');
    UI.els.hud.classList.remove('hidden');
  };

  // ---------- notifications ----------
  UI.notify = function (text, kind) {
    if (!text) return;
    const now = performance.now();
    if (UI._lastNotif && UI._lastNotif.text === text && now - UI._lastNotif.t < 1400) return;
    UI._lastNotif = { text, t: now };
    const box = UI.els.notifs;
    const d = document.createElement('div');
    d.className = 'notif ' + (kind || '');
    d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 5) box.removeChild(box.firstChild);
    requestAnimationFrame(() => d.classList.add('on'));
    setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 3600);
  };

  // ---------- stars / cash / weapons ----------
  UI.updateStars = function () {
    const w = GTA.Police ? GTA.Police.wanted : 0;
    UI.starEls.forEach((el, i) => {
      el.classList.toggle('lit', i < w);
      el.classList.toggle('pulse', i < w);
    });
    UI.els.stars.classList.toggle('active', w > 0);
  };
  UI.starFlash = function () {
    UI.updateStars();
    UI.els.stars.classList.remove('flash');
    void UI.els.stars.offsetWidth;
    UI.els.stars.classList.add('flash');
  };
  UI.hitmark = function () {
    const h = UI.els.hitmark;
    h.classList.remove('on');
    void h.offsetWidth;
    h.classList.add('on');
  };

  UI.missionPassed = function (title, reward) {
    const b = UI.els.banner;
    UI.els.bannerTag.textContent = 'MISSION PASSED';
    UI.els.bannerTitle.textContent = title;
    UI.els.bannerReward.textContent = 'Reward ' + U.cash(reward);
    b.className = 'pass on';
    clearTimeout(UI.bannerT);
    UI.bannerT = setTimeout(() => b.classList.remove('on'), 5200);
  };
  UI.bigOverlay = function (title, sub, kind) {
    const o = UI.els.bigOverlay;
    UI.els.ovTitle.textContent = title;
    UI.els.ovSub.textContent = sub;
    o.className = 'on ' + (kind || 'wasted');
  };
  UI.hideOverlay = function () { UI.els.bigOverlay.classList.remove('on'); };

  // ---------- vehicle HUD ----------
  UI.showCar = function (car) {
    UI.els.carBox.classList.remove('hidden');
    UI.els.carName.textContent = car.spec.name;
  };
  UI.hideCar = function () { UI.els.carBox.classList.add('hidden'); };

  // ---------- dialogue ----------
  UI.dlg = null;
  function renderDialog() {
    const d = UI.dlg, l = d.lines[d.i];
    const last = d.i >= d.lines.length - 1;
    UI.els.dlgWho.innerHTML = '<span class="whoDot"></span><b>' + U.esc(l.who) + '</b>';
    UI.els.dlgText.textContent = l.text;
    UI.els.dlgNext.textContent = last ? (d.opts.acceptLabel || 'Close') : 'Continue';
    UI.els.dlgDecline.style.display = last && d.opts.declineLabel ? '' : 'none';
    if (d.opts.declineLabel) UI.els.dlgDecline.textContent = d.opts.declineLabel;
  }
  UI.dialog = function (lines, opts) {
    if (!Array.isArray(lines)) lines = [lines];
    if (!lines.length) return;
    UI.dlg = { lines, opts: opts || {}, i: 0 };
    GTA.Game.modal = 'dialog';
    UI.els.dialogPanel.classList.add('on');
    renderDialog();
    UI.els.dlgNext.focus({ preventScroll: true });
  };
  UI.dialogNext = function (decline) {
    const d = UI.dlg; if (!d) return;
    if (!decline && d.i < d.lines.length - 1) { d.i++; renderDialog(); if (GTA.Audio) GTA.Audio.sfx('click', 0.5); return; }
    UI.els.dialogPanel.classList.remove('on');
    UI.dlg = null;
    GTA.Game.modal = null;
    if (!decline && d.opts.onAccept) d.opts.onAccept();
    if (GTA.Audio) GTA.Audio.sfx('click', 0.6);
  };

  // ---------- shop ----------
  UI.openShop = function () {
    UI.els.shopPanel.classList.add('on');
    GTA.Game.modal = 'shop';
    UI.refreshShop();
  };
  UI.refreshShop = function () {
    const P = GTA.Player;
    UI.els.shopCash.textContent = U.cash(P.cash);
    let h = '';
    for (const it of GTA.SHOP_STOCK) {
      let note = '', disabled = false;
      if (it.weapon) {
        const idx = GTA.WEAPONS.findIndex(w => w.id === it.weapon);
        const def = GTA.WEAPONS[idx], st = P.weapons[idx];
        const isGun = it.ammo >= (def.mag || 0) && it.label.indexOf('+') >= 0 && (it.id === 'smg' || it.id === 'shotgun');
        if (isGun && st.owned) { note = 'Owned'; disabled = true; }
        else if (!isGun && !st.owned) { note = 'Requires ' + def.name; disabled = true; }
        else if (!isGun && st.reserve >= def.reserveMax) { note = 'Full'; disabled = true; }
        else if (isGun && st.owned) { note = 'Owned'; disabled = true; }
      } else if (it.armor) { if (P.armor >= 100) { note = 'Full'; disabled = true; } }
      else if (it.health) { if (P.health >= P.maxHealth) { note = 'Full health'; disabled = true; } }
      if (P.cash < it.price) disabled = true;
      h += '<div class="shopRow' + (disabled ? ' off' : '') + '"><div class="shopInfo"><b>' + U.esc(it.label) + '</b>' +
        (note ? '<span>' + U.esc(note) + '</span>' : '') + '</div>' +
        '<button data-item="' + it.id + '"' + (disabled ? ' disabled' : '') + '>' + U.cash(it.price) + '</button></div>';
    }
    UI.els.shopBody.innerHTML = h;
    UI.els.shopBody.querySelectorAll('button[data-item]').forEach(b => {
      b.onclick = () => { if (GTA.Game.buyShopItem(b.dataset.item)) UI.refreshShop(); };
    });
  };

  // ---------- pause / map ----------
  UI.openPause = function () {
    const P = GTA.Player, M = GTA.Missions;
    UI.els.pauseStats.innerHTML =
      '<div><span>Cash</span><b>' + U.cash(P.cash) + '</b></div>' +
      '<div><span>Missions passed</span><b>' + P.stats.missions + ' / ' + M.defs.length + '</b></div>' +
      '<div><span>Vehicles stolen</span><b>' + P.stats.carsStolen + '</b></div>' +
      '<div><span>Kills</span><b>' + P.stats.kills + '</b></div>' +
      '<div><span>Resprays</span><b>' + P.stats.resprays + '</b></div>';
    UI.els.pausePanel.classList.add('on');
    GTA.Game.modal = 'pause';
    UI.els.pauseResume.focus({ preventScroll: true });
  };
  UI.openMap = function () {
    UI.els.mapPanel.classList.add('on');
    GTA.Game.modal = 'map';
    UI.drawMap();
  };
  UI.closeModal = function () {
    for (const p of [UI.els.pausePanel, UI.els.mapPanel, UI.els.shopPanel]) p.classList.remove('on');
    if (UI.els.dialogPanel.classList.contains('on')) { UI.els.dialogPanel.classList.remove('on'); UI.dlg = null; }
    GTA.Game.modal = null;
  };

  const POI = [
    { x: 188, z: 285.5, label: 'RUSTY ANCHOR', color: '#f0a33c', letter: 'M' },
    { x: 404, z: 141.5, label: 'IRONWORKS ARMS', color: '#ff5a4f', letter: 'G' },
    { x: 404, z: 357.5, label: 'VESPER GENERAL', color: '#e8ecef', letter: 'H' },
    { x: 260, z: 213.5, label: 'VCPD PRECINCT 9', color: '#5a9bff', letter: 'P' },
    { x: 116, z: 141.5, label: 'SAFEHOUSE', color: '#6fd47a', letter: 'S' },
    { x: 116, z: 438, label: 'DOCKSIDE CUSTOMS', color: '#ffd24a', letter: 'C' },
  ];

  function drawBlip(ctx, x, y, r, color, letter) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.stroke();
    if (letter) { ctx.fillStyle = '#0b0f12'; ctx.font = '700 ' + Math.round(r * 1.35) + 'px Oswald, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(letter, x, y + 0.5); }
    ctx.restore();
  }
  function toRadar(px, pz, camYaw, zoom, bx, bz) {
    const a = camYaw + Math.PI, c = Math.cos(a), s = Math.sin(a);
    const dx = bx - px, dz = bz - pz;
    return { x: (dx * c - dz * s) * zoom, y: (dx * s + dz * c) * zoom, d: Math.hypot(dx, dz) };
  }

  UI.drawRadar = function () {
    const ctx = UI.radarCtx, W = 264, R = 108, ZOOM = 1.12;
    const P = GTA.Player, cam = P.camYaw;
    const px = P.inCar() ? P.car.x : P.x, pz = P.inCar() ? P.car.z : P.z;
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.translate(W / 2, W / 2);
    // disc
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.closePath();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#0c1215'; ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.rotate(cam + Math.PI);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-px, -pz);
    ctx.drawImage(City.mapCanvas, 0, 0);
    ctx.restore();

    // blips
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R - 2, 0, Math.PI * 2); ctx.clip();
    const blip = (bx, bz, color, r, letter, clampEdge) => {
      const p = toRadar(px, pz, cam, ZOOM, bx, bz);
      if (clampEdge && p.d * ZOOM > R - 14) {
        const ang = Math.atan2(p.y, p.x), rr = R - 14;
        const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(6, 5); ctx.lineTo(-6, 5); ctx.closePath();
        ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
        return;
      }
      if (p.d * ZOOM <= R - 6) drawBlip(ctx, p.x, p.y, r || 5, color, letter);
    };
    // POIs
    for (const p of POI) blip(p.x, p.z, p.color, 4.6, p.letter, false);
    // mission
    const Ms = GTA.Missions;
    if (Ms && Ms.markerSpec) blip(Ms.markerSpec.x, Ms.markerSpec.z, '#f3c14b', 6, '!', true);
    else if (Ms && Ms.hasMission()) blip(GTA.Places.bar.x, GTA.Places.bar.z + 1.5, '#f3c14b', 6, 'M', true);
    // police
    if (GTA.Police && GTA.Police.wanted > 0) {
      const flash = Math.floor(performance.now() / 220) % 2;
      for (const c of GTA.Police.cars) { if (!c.removed) blip(c.x, c.z, flash ? '#ff4d4d' : '#4d86ff', 5, null, false); }
      for (const u of GTA.Police.units) { if (!u.dead) blip(u.x, u.z, flash ? '#4d86ff' : '#ff4d4d', 3.6, null, false); }
      for (const h of GTA.Police.helis) blip(h.x, h.z, '#ff4d4d', 4.4, null, false);
    }
    ctx.restore();

    // rim
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(243,193,75,.55)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R + 6, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.stroke();

    // north marker
    const nd = Math.PI - cam;
    const nx = -Math.sin(nd) * (R + 13), ny = -Math.cos(nd) * (R + 13);
    ctx.fillStyle = '#f4f1e8'; ctx.font = '700 15px Oswald, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny);

    // health + armour arcs
    const arc = (r, frac, color) => {
      ctx.beginPath(); ctx.arc(0, 0, r, -1.08, -1.08 + 2.16 * U.clamp(frac, 0, 1));
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r, -1.08, 1.08); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r, -1.08, -1.08 + 2.16 * U.clamp(frac, 0, 1));
      ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
    };
    arc(R + 13, P.health / P.maxHealth, '#57d46b');
    if (P.armor > 0) arc(R + 21, P.armor / 100, '#5aa9ff');

    // player arrow
    const delta = (P.inCar() ? P.car.heading : P.heading) - (P.inCar() ? cam + P.carOrbit : cam);
    ctx.save();
    ctx.rotate(-(P.inCar() ? U.angDiff(P.car.heading, cam + P.carOrbit) : U.angDiff(P.heading, cam)));
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4.5); ctx.lineTo(-8, 8); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0b0f12'; ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  UI.drawMap = function () {
    const ctx = UI.mapCtx, S = 560, k = S / City.W;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#1a2226'; ctx.fillRect(0, 0, S, S);
    ctx.drawImage(City.mapCanvas, 0, 0, S, S);
    ctx.save();
    ctx.scale(k, k);
    // district labels
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 16px Oswald, Arial, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,15,.85)';
    const dl = [['OLD QUARTER', 116, 90], ['NEON STRIP', 404, 90], ['DOWNTOWN', 260, 260], ['DOCKS', 116, 404], ['CROWN HEIGHTS', 404, 448]];
    for (const [t, x, z] of dl) { ctx.strokeText(t, x, z); ctx.fillStyle = '#e9e2cf'; ctx.fillText(t, x, z); }
    // POIs
    for (const p of POI) {
      ctx.beginPath(); ctx.arc(p.x, p.z, 7, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0b0f12'; ctx.stroke();
      ctx.fillStyle = '#0b0f12'; ctx.font = '700 9px Oswald, Arial, sans-serif'; ctx.fillText(p.letter, p.x, p.z + 0.5);
    }
    const Ms = GTA.Missions;
    if (Ms && Ms.markerSpec) {
      const m = Ms.markerSpec;
      ctx.beginPath(); ctx.arc(m.x, m.z, 9 + Math.sin(performance.now() / 200) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f3c14b'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#0b0f12'; ctx.stroke();
    }
    if (GTA.Police && GTA.Police.wanted > 0) {
      const fl = Math.floor(performance.now() / 220) % 2;
      for (const c of GTA.Police.cars) { ctx.beginPath(); ctx.arc(c.x, c.z, 6, 0, Math.PI * 2); ctx.fillStyle = fl ? '#ff4d4d' : '#4d86ff'; ctx.fill(); }
    }
    const P = GTA.Player, px = P.inCar() ? P.car.x : P.x, pz = P.inCar() ? P.car.z : P.z;
    ctx.save(); ctx.translate(px, pz); ctx.rotate(-P.heading);
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 9); ctx.lineTo(0, 5); ctx.lineTo(-9, 9); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#0b0f12'; ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  // ---------- per-frame HUD ----------
  let distT = 0, curDistrict = '', lastRadar = 0;
  UI.update = function (dt, now) {
    const P = GTA.Player, Ms = GTA.Missions, Pol = GTA.Police;
    const c = UI.cache;
    // cash
    const cashStr = U.cash(P.cash);
    if (c.cash !== cashStr) { c.cash = cashStr; UI.els.cash.textContent = cashStr; }
    // stars
    const w = Pol ? Pol.wanted : 0;
    if (c.wanted !== w) { c.wanted = w; UI.updateStars(); if (w === 0 || Pol.flash <= 0) UI.starEls.forEach((el, i) => el.classList.toggle('lit', i < w)); }
    if (w > 0) {
      UI.starEls.forEach((el, i) => { if (i < w) el.classList.toggle('lit', Pol.flash <= 0 || Math.floor(now / 140) % 2 === 0); });
    }
    // mission
    let mt = '', mo = '';
    if (Ms && Ms.active) { mt = Ms.active.def.title.toUpperCase(); mo = Ms.stepText(); }
    if (c.mt !== mt) { c.mt = mt; UI.els.missionTitle.textContent = mt; UI.els.missionBox.classList.toggle('on', !!mt); }
    if (c.mo !== mo) { c.mo = mo; UI.els.missionObj.textContent = mo; }
    // district
    const dist = City.districtAt(P.inCar() ? P.car.x : P.x, P.inCar() ? P.car.z : P.z);
    if (dist !== curDistrict) { curDistrict = dist; distT = 4.2; UI.els.district.textContent = dist; }
    distT -= dt;
    UI.els.district.classList.toggle('on', distT > 0);
    // weapons
    const def = P.weapon(), st = P.wst();
    const wn = P.car ? '' : def.name.toUpperCase();
    if (c.wn !== wn) { c.wn = wn; UI.els.weaponName.textContent = wn; UI.els.carBox.classList.toggle('hidden', !P.car); }
    let ammoStr = '';
    if (!P.car) {
      if (def.melee) ammoStr = '';
      else ammoStr = st.mag + ' / ' + st.reserve + (P.reloadT > 0 ? '  RELOADING' : '');
    }
    if (c.ammo !== ammoStr) {
      c.ammo = ammoStr;
      UI.els.ammo.innerHTML = P.reloadT > 0 ? '<b>' + st.mag + '</b> / ' + st.reserve + ' <em>RELOADING</em>' : '<b>' + st.mag + '</b> / ' + st.reserve;
    }
    if (P.car) {
      const sp = Math.round(Math.abs(P.car.vf) * 3.6);
      if (c.speed !== sp) { c.speed = sp; UI.els.speedo.textContent = sp + ' KM/H'; UI.els.carName.textContent = P.car.spec.name; }
      const stn = GTA.RADIO[GTA.Audio.Radio.idx].name;
      if (c.radio !== stn) { c.radio = stn; UI.els.radioTag.textContent = stn; }
      UI.els.radioTag.classList.toggle('hidden', false);
    } else {
      if (c.radio !== '') { c.radio = ''; UI.els.radioTag.classList.add('hidden'); }
    }
    // prompt
    const act = P.nearestAction();
    const pr = act ? act.label.replace(/^E — /, document.body.classList.contains('touch') ? '' : '[E] ') : '';
    if (c.prompt !== pr) { c.prompt = pr; UI.els.prompt.textContent = pr; UI.els.prompt.classList.toggle('on', !!pr); }
    // crosshair
    const showCross = !P.car && !P.dead && !GTA.Game.modal;
    UI.els.crosshair.classList.toggle('on', showCross);
    UI.els.crosshair.classList.toggle('aim', P.aim);
    UI.els.crosshair.classList.toggle('melee', def.melee);
    // vignette
    const lowHp = P.health < 30 && !P.dead ? 0.25 + Math.sin(now / 260) * 0.12 : 0;
    const vg = U.clamp(P.hurtFlash * 0.85 + lowHp, 0, 1);
    UI.els.vignette.style.opacity = vg.toFixed(2);
    // radar (throttle to ~30 fps)
    if (now - lastRadar > 32) { lastRadar = now; UI.drawRadar(); }
    if (UI.els.mapPanel.classList.contains('on')) UI.drawMap();
  };

  GTA.UI = UI;
})();
