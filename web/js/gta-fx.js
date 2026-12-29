/* Pooled visual effects: glow bursts, tracers, explosions, smoke puffs. */
(function () {
  const GTA = window.GTA, U = GTA.U;
  const FX = { sprites: [], tracers: [], scene: null };

  FX.init = function (scene) {
    FX.scene = scene;
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; scene.add(m);
      FX.tracers.push({ m, life: 0, max: 0.07 });
    }
  };

  function getSprite() {
    for (const s of FX.sprites) if (s.life <= 0) return s;
    if (FX.sprites.length >= 70) { let old = FX.sprites[0]; for (const s of FX.sprites) if (s.life < old.life) old = s; return old; }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: U.glowTex(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.visible = false; FX.scene.add(sp);
    const rec = { s: sp, life: 0, max: 1, size0: 1, size1: 2, op: 1, vy: 0, drag: 0, vx: 0, vz: 0 };
    FX.sprites.push(rec);
    return rec;
  }

  FX.burst = function (x, y, z, color, size, life, opts) {
    opts = opts || {};
    const rec = getSprite();
    rec.s.position.set(x, y, z);
    rec.s.material.color.setHex(color);
    rec.life = rec.max = life || 0.2;
    rec.size0 = size; rec.size1 = opts.grow === undefined ? size * 1.8 : opts.grow;
    rec.op = opts.op === undefined ? 1 : opts.op;
    rec.vy = opts.vy || 0; rec.vx = opts.vx || 0; rec.vz = opts.vz || 0;
    rec.s.scale.set(rec.size0, rec.size0, 1);
    rec.s.material.opacity = rec.op;
    rec.s.visible = true;
    return rec;
  };

  FX.tracer = function (x1, y1, z1, x2, y2, z2, color) {
    let t = null;
    for (const k of FX.tracers) if (k.life <= 0) { t = k; break; }
    if (!t) t = FX.tracers[0];
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    t.m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    t.m.lookAt(x2, y2, z2);
    t.m.scale.set(0.055, 0.055, len);
    t.m.material.color.setHex(color || 0xffe0a0);
    t.m.material.opacity = 0.95;
    t.m.visible = true;
    t.life = t.max;
  };

  FX.explosion = function (x, y, z) {
    FX.burst(x, y + 1, z, 0xffc257, 3, 0.25, { grow: 13, vy: 1.5 });
    FX.burst(x, y + 1, z, 0xff7a2a, 2, 0.45, { grow: 10, vy: 2.5 });
    FX.burst(x, y + 1.4, z, 0xfff2c0, 2.4, 0.14, { grow: 7 });
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * 6.28, sp = 3 + Math.random() * 5;
      FX.burst(x, y + 1, z, i % 2 ? 0x2f3438 : 0x555b60, 2.2, 0.9 + Math.random() * 0.7, { grow: 5, vy: 2 + Math.random() * 3, vx: Math.cos(a) * sp * 0.4, vz: Math.sin(a) * sp * 0.4, op: 0.55 });
    }
    if (GTA.Game && GTA.Game.shake) GTA.Game.shake(0.5);
  };

  FX.smoke = function (x, y, z) {
    FX.burst(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4, 0x4a5055, 1.1, 1.5, { grow: 3.6, vy: 1.8, op: 0.5 });
  };

  FX.sparks = function (x, y, z) {
    FX.burst(x, y, z, 0xffd27a, 0.55, 0.14, { grow: 1.3 });
    FX.burst(x, y, z, 0xfff1c4, 0.35, 0.09, { grow: 0.9 });
  };

  FX.update = function (dt) {
    for (const rec of FX.sprites) {
      if (rec.life <= 0) continue;
      rec.life -= dt;
      if (rec.life <= 0) { rec.s.visible = false; continue; }
      const t = 1 - rec.life / rec.max;
      const sz = U.lerp(rec.size0, rec.size1, 1 - (1 - t) * (1 - t));
      rec.s.scale.set(sz, sz, 1);
      rec.s.material.opacity = rec.op * (1 - t);
      rec.s.position.x += rec.vx * dt; rec.s.position.y += rec.vy * dt; rec.s.position.z += rec.vz * dt;
      rec.vy *= Math.exp(-1.2 * dt);
    }
    for (const t of FX.tracers) {
      if (t.life <= 0) continue;
      t.life -= dt;
      if (t.life <= 0) { t.m.visible = false; continue; }
      t.m.material.opacity = 0.95 * (t.life / t.max);
    }
  };
  GTA.FX = FX;
})();
