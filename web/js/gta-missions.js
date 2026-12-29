/* Mission chain for Mara, objective markers, dialogue flow and mission cleanup. */
(function () {
  const GTA = window.GTA, U = GTA.U, City = GTA.City, Places = GTA.Places;
  const AMBER = 0xf3c14b, RED = 0xff5a4f, CYAN = 0x4dfbe8;

  const M = { idx: 0, active: null, marker: null, giver: null, markerSpec: null };

  function buildMarker(color, tall) {
    const g = new THREE.Group();
    const colMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, tall || 6, 26, 1, true), colMat);
    col.position.y = (tall || 6) / 2; g.add(col);
    const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 36), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
    const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
    dia.position.y = 4.3; g.add(dia);
    g.userData = { col, ring, dia, colMat, ringMat, diaMat: dia.material, t: 0 };
    g.visible = false;
    GTA.scene.add(g);
    return g;
  }
  function setMarkerMesh(mesh, spec, dt) {
    if (!spec) { mesh.visible = false; return; }
    mesh.visible = true;
    if (mesh.userData.spec !== spec) {
      mesh.userData.spec = spec;
      mesh.position.set(spec.x, 0, spec.z);
      const r = spec.r || 3;
      mesh.scale.set(r, 1, r);
      for (const m of [mesh.userData.colMat, mesh.userData.ringMat, mesh.userData.diaMat]) m.color.setHex(spec.color || AMBER);
    }
    const t = mesh.userData.t += dt;
    mesh.userData.dia.rotation.y += dt * 1.8;
    mesh.userData.dia.position.y = 4.2 + Math.sin(t * 2.4) * 0.25;
    const P = GTA.Player;
    const px = P.inCar() ? P.car.x : P.x, pz = P.inCar() ? P.car.z : P.z;
    const inside = Math.hypot(px - spec.x, pz - spec.z) < (spec.r || 3);
    mesh.userData.colMat.opacity = inside ? 0 : 0.14 + Math.sin(t * 3) * 0.05;
    mesh.userData.ringMat.opacity = 0.65 + Math.sin(t * 3) * 0.25;
    mesh.userData.ring.rotation.z += dt * 0.5;
  }

  const defs = [
    {
      id: 'fresh', title: 'Fresh Off the Bus', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'So you are Rook. Word is you rolled into Vesper City with bus fare and a bad attitude.' },
        { who: 'MARA', text: 'I move things for people who would rather not be seen. First rule of the trade: a driver without wheels is a tourist. Lift any car and bring it to Dockside Customs in the Docks.' },
        { who: 'ROOK', text: 'That is it? Steal a car?' },
        { who: 'MARA', text: 'That is the interview. Keep it quiet. If the cops see you, they will not ask questions.' },
      ],
      steps: [
        { text: 'Steal any vehicle — press F near a car', marker: null, done: () => !!GTA.Player.car },
        { text: 'Drive to Dockside Customs in the Docks', marker: () => ({ x: Places.garage.x, z: Places.garage.z, r: Places.garage.r, color: AMBER }), done: () => { const c = GTA.Player.car; return !!c && Math.hypot(c.x - Places.garage.x, c.z - Places.garage.z) < Places.garage.r; } },
      ],
      reward: 300,
      outro: [{ who: 'MARA', text: 'Not bad. The garage boys owe me a favour, they will keep the paint fresh. Keep bringing me cars and I will keep you fed.' }],
    },
    {
      id: 'cargo', title: 'Hot Cargo', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'A van full of merchandise is sitting at the dock warehouse. The owner does not know it is mine yet.' },
        { who: 'MARA', text: 'It is a slow ride. Take it across town to the drop in the Neon Strip and do not get creative.' },
      ],
      steps: [
        { text: 'Find the cargo van at the dock warehouse', marker: { x: 44, z: 436, r: 6, color: AMBER },
          onStart: () => { GTA.Vehicles.spawn('van', 44, 436, Math.PI / 2, { tag: 'cargoVan', color: 0xd8d6cf, mode: 'parked' }); },
          done: () => { const c = GTA.Player.car; return !!c && c.tag === 'cargoVan'; } },
        { text: 'Deliver the van to the Neon Strip drop', marker: { x: 368, z: 116, r: 7, color: AMBER },
          done: () => { const c = GTA.Player.car; return !!c && c.tag === 'cargoVan' && Math.hypot(c.x - 368, c.z - 116) < 7; } },
      ],
      reward: 600,
      outro: [{ who: 'MARA', text: 'Clean delivery. The customer paid double to keep it quiet. Your cut is in the envelope.' }],
      cleanup: ['cargoVan'],
    },
    {
      id: 'debts', title: 'Bad Debts', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'Three collectors have been leaning on my clients in the Old Quarter. They meet in the parking lot off Copper Street.' },
        { who: 'MARA', text: 'I want them off my books. Permanently. One of them carries, so go in ready.' },
      ],
      steps: [
        { text: 'Go to the Old Quarter parking lot', marker: { x: 188, z: 116, r: 6, color: AMBER }, done: () => Math.hypot(GTA.Player.x - 188, GTA.Player.z - 116) < 7 && !GTA.Player.car },
        { text: () => { const alive = GTA.People.byGroup('m3').filter(p => !p.dead).length; return 'Take out the three collectors (' + (3 - alive) + '/3)'; },
          marker: () => { const a = GTA.People.byGroup('m3').filter(p => !p.dead); if (!a.length) return null; let x = 0, z = 0; for (const p of a) { x += p.x; z += p.z; } return { x: x / a.length, z: z / a.length, r: 4, color: RED }; },
          onStart: () => {
            GTA.People.spawnThug(178, 110, { armed: false, group: 'm3' });
            GTA.People.spawnThug(198, 112, { armed: false, group: 'm3' });
            GTA.People.spawnThug(188, 124, { armed: true, group: 'm3' });
          },
          done: () => { const a = GTA.People.byGroup('m3'); return a.length > 0 && a.every(p => p.dead); } },
        { text: 'Lose the cops', marker: null, tick: (a, dt) => { a.stepT = (a.stepT || 0) + dt; }, done: () => GTA.Police.wanted === 0 },
      ],
      reward: 800,
      outro: [{ who: 'MARA', text: 'The calls stopped. Funny how that works. Here is your cut.' }],
      cleanup: ['group:m3'],
    },
    {
      id: 'repo', title: 'Repo Man', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'A certain collector in Crown Heights stopped paying for his very red, very fast sports car.' },
        { who: 'MARA', text: 'Find it, take it, and park it in front of Ironworks Arms. The owner will call it in, so expect company on the way.' },
      ],
      steps: [
        { text: 'Find the red sports car in Crown Heights', marker: { x: 404, z: 436, r: 6.5, color: AMBER },
          onStart: () => { GTA.Vehicles.spawn('sport', 404, 436, -Math.PI / 2, { tag: 'repoCar', color: 0xd23a2e, mode: 'parked' }); },
          done: () => Math.hypot(GTA.Player.x - 404, GTA.Player.z - 436) < 8 },
        { text: 'Steal the red GT (F) and deliver it to Ironworks Arms', marker: () => { const c = GTA.Vehicles.byTag('repoCar'); return c && GTA.Player.car !== c ? { x: c.x, z: c.z, r: 5, color: RED } : { x: 404, z: 152, r: 7, color: AMBER }; },
          onStart: () => {},
          tick: (a) => { if (!a.flags.hot && GTA.Player.car && GTA.Player.car.tag === 'repoCar') { a.flags.hot = true; GTA.Police.add(1, 'Stolen vehicle reported'); } },
          done: () => { const c = GTA.Player.car; return !!c && c.tag === 'repoCar' && Math.hypot(c.x - 404, c.z - 152) < 7.5; } },
      ],
      reward: 700,
      outro: [{ who: 'MARA', text: 'The car is spoken for. The owner can file a complaint with somebody who cares.' }],
      cleanup: ['repoCar'],
    },
    {
      id: 'heat', title: 'Heat Wave', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'A rival crew has been telling people that Mara is losing her touch. I need a loud night on the Neon Strip.' },
        { who: 'MARA', text: 'Get the cops chasing you, then disappear. If you can shake them, everyone knows I still run these streets.' },
      ],
      steps: [
        { text: 'Head to the Neon Strip', marker: { x: 368, z: 116, r: 6.5, color: AMBER }, done: () => Math.hypot((GTA.Player.car || GTA.Player).x - 368, (GTA.Player.car || GTA.Player).z - 116) < 7.5 },
        { text: 'Cause a scene, then lose the cops (0 stars)', marker: null,
          onStart: () => { setTimeout(() => { if (GTA.Missions.active && GTA.Missions.active.def.id === 'heat' && !GTA.Player.dead) GTA.Police.add(2, 'Making a scene'); }, 900); },
          done: () => GTA.Police.wanted === 0 },
        { text: 'Return to Mara at the Rusty Anchor', marker: { x: 188, z: 291, r: 5.5, color: AMBER }, done: () => !GTA.Player.car && Math.hypot(GTA.Player.x - 188, GTA.Player.z - 291) < 6.5 },
      ],
      reward: 1500,
      outro: [{ who: 'MARA', text: 'Two cruisers and a helicopter and they could not pin you. By morning you will be a rumour with a nickname.' }],
    },
    {
      id: 'oldworld', title: 'The Old World Score', giver: 'MARA',
      intro: [
        { who: 'MARA', text: 'This is the big one. The city fathers dug up three relics from the Old World and left them in crates on the plaza.' },
        { who: 'MARA', text: 'A collector is paying five grand a crate. Guards are armed, the plaza has a silent alarm, and everybody will want what is in those boxes.' },
        { who: 'ROOK', text: 'So: in, out, and gone.' },
        { who: 'MARA', text: 'In, out, and gone. Bring them to me at the Rusty Anchor.' },
      ],
      steps: [
        { text: 'Meet the crew at Old World Plaza', marker: { x: 188, z: 197, r: 6, color: AMBER }, done: () => !GTA.Player.car && Math.hypot(GTA.Player.x - 188, GTA.Player.z - 197) < 7 },
        { text: () => 'Grab the relic crates (' + (3 - GTA.People.pickupsByTag('m6').length) + '/3)',
          marker: () => { const c = GTA.People.pickupsByTag('m6'); if (!c.length) return null; return { x: c[0].x, z: c[0].z, r: 3, color: CYAN }; },
          onStart: () => {
            for (const [x, z] of Places.plazaCrates) GTA.People.spawnPickup('crate', x, z, { tag: 'm6' });
            GTA.People.spawnThug(170, 186, { armed: true, group: 'm6' });
            GTA.People.spawnThug(205, 190, { armed: true, group: 'm6' });
            GTA.People.spawnThug(186, 170, { armed: false, group: 'm6' });
          },
          tick: (a) => {
            const got = 3 - GTA.People.pickupsByTag('m6').length;
            if (!a.flags.alarm && got > 0) { a.flags.alarm = true; GTA.Police.add(2, 'Silent alarm tripped'); if (GTA.UI) GTA.UI.notify('Silent alarm! Cops are on the way.', 'crime'); }
          },
          done: () => GTA.People.pickupsByTag('m6').length === 0 },
        { text: 'Lose the cops', marker: null, done: () => GTA.Police.wanted === 0 },
        { text: 'Bring the relics to Mara at the Rusty Anchor', marker: { x: 188, z: 291, r: 5.5, color: AMBER }, done: () => !GTA.Player.car && Math.hypot(GTA.Player.x - 188, GTA.Player.z - 291) < 6.5 },
      ],
      reward: 5000,
      cleanup: ['group:m6', 'crates:m6'],
      outro: [{ who: 'MARA', text: 'Three relics, five thousand, and a city that finally knows your name. You did not just arrive in Vesper City, Rook. You own a piece of it.' }],
      onComplete: () => { if (GTA.UI) GTA.UI.notify('THE CITY IS YOURS — continue exploring Vesper City', 'good'); },
    },
  ];

  M.defs = defs;
  M.hasMission = () => M.idx < defs.length;
  M.currentDef = () => defs[M.idx];
  M.progress = () => ({ idx: M.idx, active: M.active ? M.active.def.id : null });

  M.stepText = function () {
    const a = M.active; if (!a) return '';
    const st = a.def.steps[a.step]; if (!st) return '';
    return typeof st.text === 'function' ? st.text(a) : st.text;
  };

  function cleanupActive(a) {
    if (!a) return;
    for (const tag of (a.def.cleanup || [])) {
      if (tag.startsWith('group:')) {
        const g = tag.slice(6);
        for (const p of GTA.People.byGroup(g)) p.remove();
      } else if (tag.startsWith('crates:')) {
        GTA.People.clearTag(tag.slice(7));
      } else {
        const c = GTA.Vehicles.byTag(tag);
        if (c && GTA.Player.car !== c) GTA.Vehicles.remove(c); else if (c) c.tag = null;
      }
    }
  }

  M.start = function (def) {
    if (M.active) return;
    M.active = { def, step: -1, flags: {}, stepT: 0 };
    if (GTA.UI) GTA.UI.notify('Mission started: ' + def.title, 'mission');
    M.nextStep();
  };
  M.nextStep = function () {
    const a = M.active; if (!a) return;
    a.step++; a.stepT = 0;
    if (a.step >= a.def.steps.length) { M.complete(); return; }
    const st = a.def.steps[a.step];
    if (st.onStart) st.onStart(a);
    if (GTA.UI) GTA.UI.notify('Objective: ' + M.stepText(), 'mission');
    if (GTA.Audio) GTA.Audio.sfx('click', 0.7);
  };
  M.complete = function () {
    const a = M.active; if (!a) return;
    const def = a.def;
    M.active = null; M.idx++;
    cleanupActive(a);
    GTA.Player.cash += def.reward;
    GTA.Player.stats.missions++;
    if (GTA.Audio) GTA.Audio.sfx('pass', 1);
    if (GTA.UI) GTA.UI.missionPassed(def.title, def.reward);
    if (def.onComplete) def.onComplete(a);
    if (GTA.Game) GTA.Game.save();
    if (def.outro && def.outro.length) {
      setTimeout(() => {
        if (!GTA.Game.playing || GTA.Player.dead || M.active || GTA.Game.modalOpen()) return;
        if (GTA.UI) GTA.UI.dialog(def.outro, {});
      }, 3600);
    }
  };
  M.fail = function () {
    const a = M.active; if (!a) return;
    cleanupActive(a);
    M.active = null; M.markerSpec = null;
    if (GTA.UI) GTA.UI.notify('Mission failed: ' + a.def.title, 'crime');
    if (GTA.Audio) GTA.Audio.sfx('fail', 0.9);
  };

  M.interactMara = function () {
    if (M.active) { if (GTA.UI) GTA.UI.notify('Finish the job first. Mara does not like to repeat herself.', 'warn'); return; }
    if (!M.hasMission()) {
      if (GTA.UI) GTA.UI.dialog([{ who: 'MARA', text: 'You are a legend in Vesper City now. The relics are sold, the city is quiet, and my books have never looked better.' }], {});
      return;
    }
    const def = M.currentDef();
    if (GTA.UI) GTA.UI.dialog(def.intro, { acceptLabel: 'Accept the job', declineLabel: 'Not now', onAccept: () => M.start(def) });
  };

  M.update = function (dt) {
    if (!M.marker) M.marker = buildMarker(AMBER, 6);
    if (!M.giver) { M.giver = buildMarker(AMBER, 3.2); }
    const a = M.active;
    if (a) {
      setMarkerMesh(M.giver, null, dt);
      const st = a.def.steps[a.step];
      if (st) {
        a.stepT += dt;
        if (st.tick) st.tick(a, dt);
        let spec = null;
        if (typeof st.marker === 'function') spec = st.marker(a); else if (st.marker) spec = st.marker;
        M.markerSpec = spec;
        setMarkerMesh(M.marker, spec, dt);
        if (a.stepT > 0.25 && st.done && st.done(a)) M.nextStep();
      }
    } else {
      setMarkerMesh(M.marker, null, dt);
      if (M.hasMission() && !GTA.Player.dead) {
        M.giver.userData.spec = null;
        setMarkerMesh(M.giver, { x: Places.bar.x, z: Places.bar.z + 1.5, r: 2.4, color: AMBER }, dt);
      } else setMarkerMesh(M.giver, null, dt);
    }
  };

  M.reset = function () {
    if (M.active) { cleanupActive(M.active); M.active = null; }
    M.idx = 0; M.markerSpec = null;
  };
  M.skipStep = function () { const a = M.active; if (a) M.nextStep(); };
  M.debugStart = function (i) { M.reset(); M.idx = U.clamp(i, 0, defs.length - 1); M.start(defs[M.idx]); };

  GTA.Missions = M;
})();
