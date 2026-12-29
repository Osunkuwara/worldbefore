/* Stylised articulated human figure built from merged vertex-coloured boxes, plus procedural animation. */
(function () {
  const GTA = window.GTA, U = GTA.U;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const partCache = new Map();
  const gunCache = new Map();

  function buildParts(p) {
    const key = JSON.stringify(p);
    if (partCache.has(key)) return partCache.get(key);
    // leg: pivot at hip (origin), reaches down to y = -0.88
    const leg = new U.Merge();
    leg.box(0, -0.38, 0, 0.2, 0.76, 0.24, p.pants);
    leg.box(0, -0.81, 0.05, 0.22, 0.14, 0.36, p.shoes);
    // torso
    const torso = new U.Merge();
    torso.box(0, 1.18, 0, 0.56, 0.56, 0.32, p.jacket);
    torso.box(0, 1.22, 0.165, 0.2, 0.46, 0.02, p.shirt);
    torso.box(0, 0.92, 0, 0.58, 0.07, 0.34, 0x1a1a1e);
    torso.box(-0.3, 1.4, 0, 0.14, 0.2, 0.3, p.jacket);
    torso.box(0.3, 1.4, 0, 0.14, 0.2, 0.3, p.jacket);
    // arm: pivot at shoulder (origin), reaches down to ~ -0.75
    const arm = new U.Merge();
    arm.box(0, -0.17, 0, 0.17, 0.34, 0.2, p.jacket);
    arm.box(0, -0.46, 0, 0.145, 0.28, 0.17, p.jacket);
    arm.box(0, -0.67, 0, 0.13, 0.13, 0.14, p.skin);
    // head: pivot at neck (origin)
    const head = new U.Merge();
    head.box(0, 0.04, 0, 0.15, 0.1, 0.15, p.skin);
    head.box(0, 0.25, 0, 0.32, 0.34, 0.31, p.skin);
    head.box(0, 0.44, -0.01, 0.35, 0.12, 0.34, p.hair);
    head.box(0, 0.3, -0.16, 0.35, 0.26, 0.07, p.hair);
    head.box(-0.08, 0.28, 0.16, 0.055, 0.045, 0.02, 0x14110e);
    head.box(0.08, 0.28, 0.16, 0.055, 0.045, 0.02, 0x14110e);
    head.box(0, 0.19, 0.16, 0.1, 0.02, 0.02, 0x6b4030);
    if (p.cap !== null && p.cap !== undefined) {
      head.box(0, 0.47, 0, 0.37, 0.12, 0.37, p.cap);
      head.box(0, 0.42, 0.23, 0.32, 0.04, 0.22, p.cap);
    }
    const out = { leg: leg.build(), torso: torso.build(), arm: arm.build(), head: head.build() };
    partCache.set(key, out);
    return out;
  }

  function gunGeo(type) {
    if (gunCache.has(type)) return gunCache.get(type);
    const m = new U.Merge();
    if (type === 'pistol') {
      m.box(0, -0.14, 0.03, 0.055, 0.26, 0.08, 0x23262b);
      m.box(0, 0.0, 0.075, 0.05, 0.12, 0.07, 0x3a2c22);
    } else if (type === 'smg') {
      m.box(0, -0.2, 0.03, 0.07, 0.44, 0.1, 0x1e2126);
      m.box(0, -0.06, 0.09, 0.055, 0.18, 0.07, 0x2c3037);
      m.box(0, 0.02, 0.075, 0.05, 0.12, 0.07, 0x3a2c22);
    } else {
      m.box(0, -0.3, 0.03, 0.075, 0.64, 0.09, 0x2b2118);
      m.box(0, -0.06, 0.085, 0.065, 0.2, 0.08, 0x4a3524);
      m.box(0, -0.2, 0.03, 0.095, 0.2, 0.11, 0x232323);
    }
    const g = m.build();
    gunCache.set(type, g);
    return g;
  }

  class Character {
    constructor(palette, opts) {
      opts = opts || {};
      this.pal = palette;
      const g = buildParts(palette);
      this.root = new THREE.Group();
      this.tilt = new THREE.Group();
      this.root.add(this.tilt);
      this.torso = new THREE.Mesh(g.torso, mat); this.tilt.add(this.torso);
      this.head = new THREE.Mesh(g.head, mat); this.head.position.set(0, 1.48, 0); this.tilt.add(this.head);
      this.armL = new THREE.Group(); this.armL.position.set(-0.37, 1.4, 0); this.tilt.add(this.armL);
      this.armR = new THREE.Group(); this.armR.position.set(0.37, 1.4, 0); this.tilt.add(this.armR);
      this.armLMesh = new THREE.Mesh(g.arm, mat); this.armL.add(this.armLMesh);
      this.armRMesh = new THREE.Mesh(g.arm, mat); this.armR.add(this.armRMesh);
      this.legL = new THREE.Group(); this.legL.position.set(-0.14, 0.88, 0); this.tilt.add(this.legL);
      this.legR = new THREE.Group(); this.legR.position.set(0.14, 0.88, 0); this.tilt.add(this.legR);
      this.legLMesh = new THREE.Mesh(g.leg, mat); this.legL.add(this.legLMesh);
      this.legRMesh = new THREE.Mesh(g.leg, mat); this.legR.add(this.legRMesh);

      this.gun = new THREE.Group();
      this.gun.position.set(0, -0.68, 0.05);
      this.armR.add(this.gun);
      this.gunMeshes = {};
      for (const t of ['pistol', 'smg', 'shotgun']) {
        const gm = new THREE.Mesh(gunGeo(t), mat);
        gm.visible = false; this.gun.add(gm); this.gunMeshes[t] = gm;
      }
      this.gun.visible = false;
      this.gunTip = new THREE.Object3D(); this.gunTip.position.set(0, -0.42, 0.03); this.gun.add(this.gunTip);
      this.curGun = null;

      this.shadow = U.blobShadow(1.15, 1.15);
      this.root.add(this.shadow);
      this.phase = opts.phase || 0;
      this.root.position.set(opts.x || 0, 0, opts.z || 0);
      this.root.rotation.y = opts.heading || 0;
      this.root.visible = opts.visible !== false;
    }
    setGun(type) {
      if (this.curGun === type) return;
      this.curGun = type;
      this.gun.visible = !!type;
      for (const k in this.gunMeshes) this.gunMeshes[k].visible = k === type;
    }
    // s = { speed, aiming, aimPitch, punch (0..1), dead }
    update(dt, s) {
      if (s.dead) {
        this.tilt.rotation.x = -Math.PI / 2;
        this.tilt.position.y = 0.24;
        this.armL.rotation.set(0.2, 0, -0.5);
        this.armR.rotation.set(0.3, 0, 0.6);
        return;
      }
      const sp = s.speed || 0;
      const moving = sp > 0.18;
      if (moving) this.phase += dt * (3.0 + Math.min(sp, 9) * 1.25);
      const walk = Math.min(1, sp / 2.2);
      const sw = Math.sin(this.phase) * 0.72 * walk;
      const sw2 = Math.sin(this.phase) * 0.52 * walk;
      this.legL.rotation.x = sw;
      this.legR.rotation.x = -sw;

      let lx = -sw2, rx = sw2;
      if (s.aiming) {
        const p = s.aimPitch || 0;
        this.armR.rotation.set(-Math.PI / 2 + p, 0, 0.07);
        this.armL.rotation.set(-1.28 + p * 0.6, 0, 0.52);
        this.head.rotation.x = p * 0.5;
      } else if (s.punch > 0) {
        const k = Math.sin(Math.min(1, s.punch) * Math.PI);
        this.armR.rotation.set(-1.05 - k * 1.3, 0, 0.14);
        this.armL.rotation.set(-0.35 * k, 0, -0.1);
        this.head.rotation.x = 0;
      } else {
        this.armL.rotation.set(lx, 0, -0.07);
        this.armR.rotation.set(rx, 0, 0.07);
        this.head.rotation.x = 0;
      }
      this.tilt.rotation.x = Math.min(0.16, sp * 0.018);
      this.tilt.position.y = moving ? Math.abs(Math.sin(this.phase)) * 0.045 : 0;
      if (!moving && !s.aiming) this.torso.rotation.z = Math.sin(performance.now() * 0.0016 + this.phase) * 0.012;
    }
  }
  GTA.Character = Character;
})();
