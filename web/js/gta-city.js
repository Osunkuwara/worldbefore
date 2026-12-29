/* Vesper City: procedural grid city, landmarks, colliders, spatial queries and radar map bitmap. */
(function () {
  const GTA = window.GTA, U = GTA.U, C = GTA.CFG;
  const N = C.N, ROAD = C.ROAD, BLOCK = C.BLOCK, CELL = C.CELL, W = C.W, LANE = C.LANE, PARK = C.PARK_OFFSET;

  const rc = i => i * CELL + ROAD / 2;
  const blockRect = (i, j) => ({ x0: i * CELL + ROAD, x1: (i + 1) * CELL, z0: j * CELL + ROAD, z1: (j + 1) * CELL });
  const blockOf = (x, z) => ({
    i: U.clamp(Math.floor((x - ROAD / 2) / CELL), 0, N - 1),
    j: U.clamp(Math.floor((z - ROAD / 2) / CELL), 0, N - 1),
  });
  const districtOf = (i, j) => {
    if (i <= 2 && j <= 2) return 'OLD QUARTER';
    if (i >= 4 && j <= 2) return 'NEON STRIP';
    if (i <= 2 && j >= 4) return 'DOCKS';
    if (i >= 4 && j >= 4) return 'CROWN HEIGHTS';
    return 'DOWNTOWN';
  };
  const shade = (c, k) => { const col = new THREE.Color(c); col.multiplyScalar(k); return col.getHex(); };

  const City = {
    rc, blockRect, districtOf, blockOf, W, N, LANE, CELL, ROAD, BLOCK,
    colliders: [], spots: {}, parkingSlots: [], curbSlots: [], mapCanvas: null,
    mats: null, lampCount: 0,
  };
  City.districtAt = (x, z) => { const b = blockOf(x, z); return districtOf(b.i, b.j); };
  City.blockCenter = (i, j) => ({ x: i * CELL + ROAD + BLOCK / 2, z: j * CELL + ROAD + BLOCK / 2 });
  City.nearestIntersection = (x, z, minD, maxD) => {
    let best = null, bd = 1e9;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const d = Math.hypot(rc(i) - x, rc(j) - z);
      if (d < (minD || 0) || d > (maxD || 1e9)) continue;
      if (d < bd) { bd = d; best = { i, j }; }
    }
    return best;
  };

  // ---------- colliders + spatial hash ----------
  const CELLH = 24;
  const hash = new Map();
  function addCol(x0, z0, x1, z1, kind) {
    const c = { x0, z0, x1, z1, kind, stamp: 0 };
    City.colliders.push(c);
    for (let gx = Math.floor(x0 / CELLH); gx <= Math.floor(x1 / CELLH); gx++)
      for (let gz = Math.floor(z0 / CELLH); gz <= Math.floor(z1 / CELLH); gz++) {
        const k = gx + ',' + gz; let a = hash.get(k); if (!a) { a = []; hash.set(k, a); }
        a.push(c);
      }
    return c;
  }
  let stamp = 0;
  function query(x0, z0, x1, z1) {
    stamp++;
    const out = [];
    for (let gx = Math.floor(x0 / CELLH); gx <= Math.floor(x1 / CELLH); gx++)
      for (let gz = Math.floor(z0 / CELLH); gz <= Math.floor(z1 / CELLH); gz++) {
        const a = hash.get(gx + ',' + gz); if (!a) continue;
        for (const c of a) if (c.stamp !== stamp) { c.stamp = stamp; out.push(c); }
      }
    return out;
  }
  City.query = query;
  City.resolveCircle = (x, z, r) => {
    const list = query(x - r, z - r, x + r, z + r);
    let hit = false;
    for (const c of list) {
      const px = U.clamp(x, c.x0, c.x1), pz = U.clamp(z, c.z0, c.z1);
      let dx = x - px, dz = z - pz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-9) { const d = Math.sqrt(d2), p = r - d; x += dx / d * p; z += dz / d * p; }
      else {
        const l = x - c.x0, rt = c.x1 - x, t = z - c.z0, bt = c.z1 - z;
        const m = Math.min(l, rt, t, bt);
        if (m === l) x = c.x0 - r; else if (m === rt) x = c.x1 + r; else if (m === t) z = c.z0 - r; else z = c.z1 + r;
      }
    }
    return { x, z, hit };
  };
  City.pointBlocked = (x, z, r) => {
    r = r === undefined ? 0.1 : r;
    const list = query(x - r, z - r, x + r, z + r);
    for (const c of list) if (x >= c.x0 - r && x <= c.x1 + r && z >= c.z0 - r && z <= c.z1 + r) return true;
    return false;
  };
  City.ray = (ox, oz, dx, dz, maxD) => {
    const len = Math.hypot(dx, dz); if (len < 1e-6) return null;
    dx /= len; dz /= len;
    const ex = ox + dx * maxD, ez = oz + dz * maxD;
    const list = query(Math.min(ox, ex) - 1, Math.min(oz, ez) - 1, Math.max(ox, ex) + 1, Math.max(oz, ez) + 1);
    let best = maxD, hit = null;
    for (const c of list) {
      let tmin = 0, tmax = best;
      if (Math.abs(dx) < 1e-9) { if (ox < c.x0 || ox > c.x1) continue; }
      else {
        let t1 = (c.x0 - ox) / dx, t2 = (c.x1 - ox) / dx; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) continue;
      }
      if (Math.abs(dz) < 1e-9) { if (oz < c.z0 || oz > c.z1) continue; }
      else {
        let t1 = (c.z0 - oz) / dz, t2 = (c.z1 - oz) / dz; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) continue;
      }
      if (tmin < best && tmax > 0) { best = tmin; hit = c; }
    }
    return hit ? { t: best, c: hit } : null;
  };
  City.los = (x1, z1, x2, z2) => {
    const d = Math.hypot(x2 - x1, z2 - z1);
    return !City.ray(x1, z1, x2 - x1, z2 - z1, d - 0.3);
  };

  // ---------- build ----------
  City.build = function (scene) {
    const lam = new U.Merge();   // lit static world
    const win = new U.Merge();   // unlit emissive-ish windows, lamps, neon
    const glow = new U.Merge();  // always-bright small lights
    const pools = new U.UvQuads();
    const mapBuildings = [], mapAreas = [];
    const parkingSlots = City.parkingSlots;
    let rngLamps = 0;

    // ---- ground ----
    lam.quad(W / 2, -0.08, W / 2, 2400, 2400, '+y', 0x1a2225);   // outskirts
    lam.quad(W / 2, 0.0, W / 2, W, W, '+y', 0x2b3034);            // asphalt base

    // perimeter barriers
    const wallC = 0x394247;
    lam.box(-1.4, 0.9, W / 2, 1.4, 1.8, W + 4, wallC);
    lam.box(W + 1.4, 0.9, W / 2, 1.4, 1.8, W + 4, wallC);
    lam.box(W / 2, 0.9, -1.4, W + 4, 1.8, 1.4, wallC);
    lam.box(W / 2, 0.9, W + 1.4, W + 4, 1.8, 1.4, wallC);
    addCol(-2.2, -2.2, -0.6, W + 2.2, 'b'); addCol(W + 0.6, -2.2, W + 2.2, W + 2.2, 'b');
    addCol(-2.2, -2.2, W + 2.2, -0.6, 'b'); addCol(-2.2, W + 0.6, W + 2.2, W + 2.2, 'b');

    // distant skyline
    (function skyline() {
      const r = U.rng(77);
      for (let k = 0; k < 110; k++) {
        const a = r() * Math.PI * 2, rad = U.inRange(r, 330, 600);
        const x = W / 2 + Math.cos(a) * rad, z = W / 2 + Math.sin(a) * rad;
        if (x > -30 && x < W + 30 && z > -30 && z < W + 30) continue;
        const bw = U.inRange(r, 22, 48), bd = U.inRange(r, 22, 48);
        const bh = U.inRange(r, 28, 110);
        const c = U.pick(r, [0x2c3a45, 0x34434f, 0x26323c, 0x3b4954, 0x41505d]);
        lam.box(x, bh / 2 - 2, z, bw, bh, bd, c, U.inRange(r, -0.4, 0.4));
      }
    })();

    // ---- road paint ----
    (function roadMarks() {
      const paint = 0xc9c8b8, yellow = 0xd8b23c;
      for (let i = 0; i <= N; i++) {
        const x = rc(i);
        for (let j = 0; j < N; j++) {
          const za = rc(j) + ROAD / 2 + 3.2, zb = rc(j + 1) - ROAD / 2 - 3.2;
          for (let z = za; z < zb - 1.5; z += 6.4) lam.quad(x, 0.02, z + 1.0, 0.18, 2.0, '+y', paint);
        }
        for (let j = 0; j <= N; j += 2) lam.quad(x, 0.021, rc(j), 0.14, 0.25, '+y', yellow);
      }
      for (let j = 0; j <= N; j++) {
        const z = rc(j);
        for (let i = 0; i < N; i++) {
          const xa = rc(i) + ROAD / 2 + 3.2, xb = rc(i + 1) - ROAD / 2 - 3.2;
          for (let x = xa; x < xb - 1.5; x += 6.4) lam.quad(x + 1.0, 0.02, z, 2.0, 0.18, '+y', paint);
        }
      }
      // zebra crossings at alternating intersections
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        if ((i + j) % 2 !== 0) continue;
        const cx = rc(i), cz = rc(j);
        for (let s = 1; s < ROAD / 2 - 0.8; s += 1.5) {
          lam.quad(cx - s, 0.022, cz - ROAD / 2 - 1.7, 0.72, 2.6, '+y', paint);
          lam.quad(cx + s, 0.022, cz - ROAD / 2 - 1.7, 0.72, 2.6, '+y', paint);
          lam.quad(cx + ROAD / 2 + 1.7, 0.022, cz - s, 2.6, 0.72, '+y', paint);
          lam.quad(cx + ROAD / 2 + 1.7, 0.022, cz + s, 2.6, 0.72, '+y', paint);
        }
      }
      // stop lines
      for (let i = 1; i < N; i += 2) for (let j = 1; j < N; j += 2) {
        lam.quad(rc(i), 0.023, rc(j) - ROAD / 4, ROAD / 2 - 0.6, 0.36, '+y', paint);
        lam.quad(rc(i) + ROAD / 4, 0.023, rc(j), 0.36, ROAD / 2 - 0.6, '+y', paint);
      }
    })();

    // ---- helpers ----
    function addSign(text, opts, x, y, z, face, wW, hW) {
      const m = U.signMesh(text, opts, wW, hW);
      m.position.set(x, y, z);
      if (face === '+z') m.rotation.y = 0;
      else if (face === '-z') m.rotation.y = Math.PI;
      else if (face === '+x') m.rotation.y = Math.PI / 2;
      else if (face === '-x') m.rotation.y = -Math.PI / 2;
      scene.add(m);
      return m;
    }
    function tower(x0, z0, x1, z1, h, wall, roof, mapColor) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
      lam.box(cx, h / 2, cz, w, h, d, wall);
      lam.box(cx, h + 0.3, cz, w + 0.5, 0.6, d + 0.5, roof);
      addCol(x0, z0, x1, z1, 'b');
      if (mapColor) mapBuildings.push({ x0, z0, x1, z1, color: mapColor });
      return { cx, cz, w, d };
    }
    function windowsOn(x0, z0, x1, z1, h, opts) {
      opts = opts || {};
      const floorH = opts.floorH || 3.4, ww = opts.ww || 1.7, wh = opts.wh || 1.9, gap = opts.gap || 3.1;
      const lit = opts.lit === undefined ? 0.42 : opts.lit;
      const startY = opts.startY || 4.6, endY = h - (opts.topPad || 2.6);
      if (endY < startY) return;
      const off = opts.off || 0.07;
      const r = U.rng(Math.floor(x0 * 3.1 + z0 * 7.7 + x1 * 1.3 + h * 17));
      const sides = [
        { axis: 'x', a0: x0, a1: x1, place: z1 + off, face: '+z' },
        { axis: 'x', a0: x0, a1: x1, place: z0 - off, face: '-z' },
        { axis: 'z', a0: z0, a1: z1, place: x1 + off, face: '+x' },
        { axis: 'z', a0: z0, a1: z1, place: x0 - off, face: '-x' },
      ];
      for (const s of sides) {
        const span = s.a1 - s.a0;
        if (span < ww + 3.6) continue;
        const n = Math.max(1, Math.floor((span - 3) / gap));
        const start = s.a0 + (span - (n - 1) * gap - ww) / 2;
        for (let y = startY; y <= endY; y += floorH) {
          for (let k = 0; k < n; k++) {
            if (r() < 0.07) continue;
            const c = start + k * gap + ww / 2;
            const col = r() < lit ? U.pick(r, GTA.WINDOW.lit) : U.pick(r, GTA.WINDOW.dark);
            if (s.axis === 'x') win.quad(c, y + wh / 2, s.place, ww, wh, s.face, col);
            else win.quad(s.place, y + wh / 2, c, ww, wh, s.face, col);
          }
        }
      }
    }
    function storefront(x0, z0, x1, z1, chance) {
      chance = chance === undefined ? 0.7 : chance;
      const y = 1.9, hh = 2.2, off = 0.08, seg = 3.3;
      const r = U.rng(Math.floor(x0 * 5.3 + z0 * 9.1 + z1 * 2.3));
      const faces = [
        { axis: 'x', a0: x0, a1: x1, place: z1 + off, face: '+z' },
        { axis: 'x', a0: x0, a1: x1, place: z0 - off, face: '-z' },
        { axis: 'z', a0: z0, a1: z1, place: x1 + off, face: '+x' },
        { axis: 'z', a0: z0, a1: z1, place: x0 - off, face: '-x' },
      ];
      for (const s of faces) {
        for (let a = s.a0 + 1.6; a + seg <= s.a1 - 1.2; a += seg + 0.9) {
          if (r() > chance) continue;
          const col = r() < 0.65 ? (r() < 0.5 ? 0xffcf7a : 0xfff0c9) : 0x1b2733;
          if (s.axis === 'x') win.quad(a + seg / 2, y + hh / 2, s.place, seg, hh, s.face, col);
          else win.quad(s.place, y + hh / 2, a + seg / 2, seg, hh, s.face, col);
        }
      }
    }
    function roofStuff(x0, z0, x1, z1, h) {
      const r = U.rng(Math.floor(x0 * 7 + z0 * 13 + h * 3));
      const n = 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const w = U.inRange(r, 1.6, 3.4), d = U.inRange(r, 1.6, 3.4);
        lam.box(U.inRange(r, x0 + 2.5, x1 - 2.5), h + 1.25, U.inRange(r, z0 + 2.5, z1 - 2.5), w, 1.0, d, 0x6f7780);
      }
      if (r() < 0.45 && x1 - x0 > 15) {
        const x = U.inRange(r, x0 + 4, x1 - 4), z = U.inRange(r, z0 + 4, z1 - 4);
        lam.cyl(x, h + 2.3, z, 1.05, 2.0, 0x7a5f47);
        lam.cone(x, h + 3.6, z, 1.2, 0.9, 0x5a4636);
        for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) lam.box(x + dx, h + 1.0, z + dz, 0.12, 1.1, 0.12, 0x3a3a3a);
      }
      if (r() < 0.32 && h > 20) lam.box(U.inRange(r, x0 + 3, x1 - 3), h + 3.4, U.inRange(r, z0 + 3, z1 - 3), 0.14, 5.5, 0.14, 0x454c52);
    }
    function lamp(x, z, dirx) {
      lam.cyl(x, 2.9, z, 0.11, 5.8, 0x2b3035);
      lam.box(x + dirx * 0.8, 5.72, z, 1.6, 0.12, 0.12, 0x2b3035);
      const hx = x + dirx * 1.55;
      win.box(hx, 5.64, z, 0.64, 0.16, 0.36, 0xffe0a6);
      pools.add(hx, z, 14, 14);
      addCol(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 'p');
      City.lampCount++;
    }
    function tree(x, z, r, scale) {
      scale = scale || 1;
      const th = U.inRange(r, 2.6, 4.0) * scale;
      lam.cyl(x, th / 2 + 0.1, z, 0.28 * scale, th, 0x5a4634);
      const g = U.pick(r, [0x3f6b3d, 0x4a7a42, 0x37603a, 0x557f3f]);
      lam.cone(x, th + 1.2 * scale, z, 2.1 * scale, 2.6 * scale, g, r() * 3);
      lam.cone(x, th + 2.6 * scale, z, 1.5 * scale, 2.2 * scale, shade(g, 1.12), r() * 3);
      addCol(x - 0.38, z - 0.38, x + 0.38, z + 0.38, 'p');
    }
    function bench(x, z, ry) {
      const c = Math.cos(ry), s = Math.sin(ry);
      lam.box(x, 0.62, z, 2.2, 0.12, 0.58, 0x6e5138, ry);
      lam.box(x - s * 0.26, 0.95, z - c * 0.26, 2.2, 0.5, 0.1, 0x6e5138, ry);
      lam.box(x + c * 0.9, 0.32, z - s * 0.9, 0.12, 0.64, 0.52, 0x3a3a3a, ry);
      lam.box(x - c * 0.9, 0.32, z + s * 0.9, 0.12, 0.64, 0.52, 0x3a3a3a, ry);
      const ex = Math.abs(c) > 0.5 ? 1.15 : 0.35, ez = Math.abs(c) > 0.5 ? 0.35 : 1.15;
      addCol(x - ex, z - ez, x + ex, z + ez, 'p');
    }
    function trashProps(x, z, r) {
      if (r() < 0.5) { lam.cyl(x, 0.42, z, 0.17, 0.84, 0xb23a2e); lam.box(x, 0.86, z, 0.34, 0.16, 0.34, 0xb23a2e); }
      else lam.box(x, 0.55, z, 0.58, 1.1, 0.58, 0x2f4a3c);
      addCol(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 'p');
    }
    function trafficLight(x, z) {
      lam.cyl(x, 2.4, z, 0.1, 4.8, 0x22262a);
      lam.box(x, 4.75, z, 0.44, 1.2, 0.44, 0x14171a);
      win.quad(x, 5.12, z + 0.23, 0.2, 0.2, '+z', 0xff4136);
      win.quad(x, 4.75, z + 0.23, 0.2, 0.2, '+z', 0x3a2f12);
      win.quad(x, 4.38, z + 0.23, 0.2, 0.2, '+z', 0x1a3320);
      win.quad(x, 4.38, z - 0.23, 0.2, 0.2, '-z', 0x37e06a);
      win.quad(x, 4.75, z - 0.23, 0.2, 0.2, '-z', 0x3a2f12);
      win.quad(x, 5.12, z - 0.23, 0.2, 0.2, '-z', 0x3a1412);
      addCol(x - 0.28, z - 0.28, x + 0.28, z + 0.28, 'p');
    }

    // ---- default block styles ----
    function downtownBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const near = 1 - Math.min(1, Math.hypot(cx - 332, cz - 260) / 230);
      const h1 = Math.round(U.lerp(28, 82, near) + U.inRange(r, -6, 10));
      const w = U.inRange(r, 26, 34), d = U.inRange(r, 26, 34);
      const ox = U.inRange(r, -3, 3), oz = U.inRange(r, -3, 3);
      const tx0 = cx - w / 2 + ox, tx1 = tx0 + w, tz0 = cz - d / 2 + oz, tz1 = tz0 + d;
      tower(tx0 - 2.5, tz0 - 2.5, tx1 + 2.5, tz1 + 2.5, 5, 0x4b5560, 0x3a434c, null);
      const wall = U.pick(r, [0x8a97a6, 0x76838f, 0x9aa7b4, 0x6a7888, 0xa9b3bd, 0x5d6b7a]);
      tower(tx0, tz0, tx1, tz1, h1, wall, 0x4c5560, '#4a5665');
      windowsOn(tx0, tz0, tx1, tz1, h1, { lit: 0.44, ww: 2.0, wh: 2.2, gap: 3.3, floorH: 3.6, startY: 6.8 });
      storefront(tx0 - 2.5, tz0 - 2.5, tx1 + 2.5, tz1 + 2.5, 0.85);
      const glass = U.pick(r, [0x2d5b7c, 0x336a8e, 0x26516e, 0x3f7aa0]);
      win.quad(tx0 + 3, h1 / 2 + 2, tz1 + 0.085, 1.3, h1 - 8, '+z', glass);
      win.quad(tx1 - 3, h1 / 2 + 2, tz1 + 0.085, 1.3, h1 - 8, '+z', glass);
      roofStuff(tx0, tz0, tx1, tz1, h1);
      if (r() < 0.5) {
        const sx0 = U.inRange(r, x0, x1 - 14), sz0 = U.inRange(r, z0, z1 - 14);
        const sh = U.inRange(r, 12, Math.max(14, h1 * 0.55));
        tower(sx0, sz0, sx0 + 12, sz0 + 12, sh, U.pick(r, [0x8b96a3, 0x707d8b, 0xa0a9b1]), 0x454e58, '#3d4854');
        windowsOn(sx0, sz0, sx0 + 12, sz0 + 12, sh, { lit: 0.4, ww: 1.5, wh: 1.9, gap: 2.9, floorH: 3.4, startY: 5 });
      }
    }
    function oldQuarterBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const qw = (x1 - x0) / 2, qd = (z1 - z0) / 2;
      for (let qx = 0; qx < 2; qx++) for (let qz = 0; qz < 2; qz++) {
        if (r() < 0.12) continue;
        const ins = U.inRange(r, 1.2, 3.6);
        const bx0 = x0 + qx * qw + ins, bx1 = x0 + (qx + 1) * qw - ins;
        const bz0 = z0 + qz * qd + ins, bz1 = z0 + (qz + 1) * qd - ins;
        const h = U.inRange(r, 8.5, 16.5);
        const wall = U.pick(r, [0x9c5a3c, 0xa8684a, 0x8c6c54, 0xb08660, 0x7a5a48, 0x94745c]);
        const t = tower(bx0, bz0, bx1, bz1, h, wall, 0x453a34, '#6a574b');
        lam.box(t.cx, h + 0.62, t.cz, t.w + 0.7, 0.32, t.d + 0.7, shade(wall, 0.72));
        windowsOn(bx0, bz0, bx1, bz1, h, { lit: 0.46, ww: 1.4, wh: 1.8, gap: 2.9, floorH: 3.2, startY: 4.2, topPad: 2.0 });
        lam.quad(t.cx + U.inRange(r, -4, 4), 1.45, bz1 + 0.08, 1.5, 2.7, '+z', 0x2a2018);
        if (r() < 0.4) { lam.box(bx1 - 1.2, h + 1.4, bz0 + 1.4, 0.7, 2.0, 0.7, 0x6a5648); lam.box(bx1 - 1.2, h + 2.6, bz0 + 1.4, 0.9, 0.25, 0.9, 0x4a3c34); }
      }
    }
    function neonBlock(b, r, signs) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const w = U.inRange(r, 28, 36), d = U.inRange(r, 28, 36);
      const tx0 = cx - w / 2, tx1 = cx + w / 2, tz0 = cz - d / 2 + 2, tz1 = tz0 + d;
      const h = U.inRange(r, 18, 42);
      const wall = U.pick(r, [0x3a3f52, 0x463a52, 0x2f3540, 0x4a3a44, 0x333c47]);
      tower(tx0, tz0, tx1, tz1, h, wall, 0x22262f, '#3f4658');
      windowsOn(tx0, tz0, tx1, tz1, h, { lit: 0.58, ww: 1.9, wh: 2.0, gap: 3.1, floorH: 3.5, startY: 6.5 });
      storefront(tx0, tz0, tx1, tz1, 0.9);
      const c1 = U.pick(r, GTA.NEON), c2 = U.pick(r, GTA.NEON), c3 = U.pick(r, GTA.NEON);
      win.quad(tx0 + 0.55, h / 2 + 1.5, tz1 + 0.09, 0.4, h - 5, '+z', c1);
      win.quad(tx1 - 0.55, h / 2 + 1.5, tz1 + 0.09, 0.4, h - 5, '+z', c1);
      win.quad(cx, h - 1.3, tz1 + 0.09, w - 1.6, 0.45, '+z', c2);
      win.quad(cx, 4.15, tz1 + 0.09, w - 2.5, 0.3, '+z', c3);
      const words = ['HOTEL', 'CASINO', 'MOTEL', 'CLUB 24/7', 'LIQUOR', 'PAWN', 'DINER', 'VESPER', 'ARCADE', 'NIGHT OWL'];
      const word = U.pick(r, words);
      const fg = ['#ff6fb5', '#4dfbe8', '#ffd24a', '#7cff6b', '#ff7a3c'][Math.floor(r() * 5)];
      addSign(word, { bg: '#0b0d12', fg, glow: fg, border: fg, pw: 512, ph: 128 }, cx, Math.min(h - 6, 20) + U.inRange(r, 0, 4), tz1 + 0.12, '+z', Math.min(w - 4, 15), 3.6);
      roofStuff(tx0, tz0, tx1, tz1, h);
    }
    function crownBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const mid = (x0 + x1) / 2;
      for (let s = 0; s < 2; s++) {
        if (r() < 0.08) continue;
        const ins = U.inRange(r, 1.5, 4);
        const bx0 = (s === 0 ? x0 : mid) + ins, bx1 = (s === 0 ? mid : x1) - ins;
        const bz0 = z0 + ins + 1, bz1 = z1 - ins;
        const h = U.inRange(r, 15, 42);
        const wall = U.pick(r, [0xc9bfae, 0xb7ad9c, 0xa8b0b6, 0xd3c6b0, 0x8f9aa3, 0xb9a58a]);
        tower(bx0, bz0, bx1, bz1, h, wall, 0x5a5d60, '#59636b');
        windowsOn(bx0, bz0, bx1, bz1, h, { lit: 0.46, ww: 1.6, wh: 1.9, gap: 3.0, floorH: 3.3, startY: 4.6 });
        storefront(bx0, bz0, bx1, bz1, 0.55);
        roofStuff(bx0, bz0, bx1, bz1, h);
      }
    }
    function docksBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2;
      const bx0 = x0 + 1, bx1 = x1 - 1, bz0 = z0 + 2, bz1 = z0 + 29;
      const h = U.inRange(r, 8, 12.5);
      const wall = U.pick(r, [0x6d7a80, 0x7a6a5a, 0x5d6a72, 0x8a8376, 0x62707a]);
      tower(bx0, bz0, bx1, bz1, h, wall, 0x3f464c, '#55616a');
      windowsOn(bx0, bz0, bx1, bz1, h, { lit: 0.32, ww: 1.5, wh: 1.2, gap: 3.6, floorH: 3.2, startY: h - 3.8, topPad: 0.6 });
      lam.quad(cx, 3.0, bz1 + 0.09, 8.5, 6.0, '+z', 0x11161a);
      lam.box(cx, 6.2, bz1 + 0.25, 9.5, 0.35, 0.5, 0x2b3237);
      // roof vents
      for (let k = -1; k <= 1; k++) lam.cyl(cx + k * 10, h + 1.0, (bz0 + bz1) / 2, 0.7, 1.4, 0x4a545a);
      // containers in the yard
      const cols = [0x8a3b32, 0x2f5a7a, 0x3d6b4a, 0xc07a2a, 0x5a5f66];
      const n = 2 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const horiz = r() < 0.55;
        const cw = horiz ? 12 : 2.7, cd = horiz ? 2.7 : 12;
        const ox = U.inRange(r, x0 + 3 + cw / 2, x1 - 3 - cw / 2);
        const oz = U.inRange(r, bz1 + 4.5 + cd / 2, z1 - 3 - cd / 2);
        const c = U.pick(r, cols);
        lam.box(ox, 1.45, oz, cw, 2.7, cd, c);
        lam.box(ox, 2.46, oz, cw * 0.94, 0.18, cd * 0.9, shade(c, 0.8));
        addCol(ox - cw / 2, oz - cd / 2, ox + cw / 2, oz + cd / 2, 'b');
        if (r() < 0.35) {
          lam.box(ox, 4.15, oz, cw, 2.7, cd, U.pick(r, cols));
        }
      }
      mapAreas.push({ x0: bx0, z0: bz0, x1: bx1, z1: bz1, color: '#55616a' });
    }
    function parkBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      lam.quad(cx, 0.142, cz, x1 - x0, z1 - z0, '+y', 0x45613c);
      lam.quad(cx, 0.145, cz, x1 - x0, 3.0, '+y', 0x9a9384);
      lam.quad(cx - (x1 - x0) / 2 + 1.5, 0.146, cz, 3.0, z1 - z0, '+y', 0x9a9384);
      lam.quad(cx + (x1 - x0) / 2 - 1.5, 0.146, cz, 3.0, z1 - z0, '+y', 0x9a9384);
      // fountain
      lam.cyl(cx, 0.5, cz, 4.3, 0.7, 0x9b968a);
      lam.cyl(cx, 0.72, cz, 3.6, 0.3, 0x3c86a6);
      lam.cyl(cx, 1.25, cz, 0.7, 1.8, 0x8b867c);
      lam.cyl(cx, 2.2, cz, 1.5, 0.3, 0x9b968a);
      lam.cyl(cx, 2.42, cz, 1.1, 0.16, 0x55a9cc);
      addCol(cx - 4.3, cz - 4.3, cx + 4.3, cz + 4.3, 'b');
      mapAreas.push({ x0, z0, x1, z1, color: '#2f5a3c' });
      for (let k = 0; k < 8; k++) {
        const tx = U.inRange(r, x0 + 3, x1 - 3), tz = U.inRange(r, z0 + 3, z1 - 3);
        if (Math.abs(tx - cx) < 4 || Math.abs(tz - cz) < 4 || Math.hypot(tx - cx, tz - cz) < 9) continue;
        tree(tx, tz, r, 1.1);
      }
      bench(cx - 7, cz - 4, 0); bench(cx + 7, cz + 4, Math.PI);
      bench(cx - 4, cz + 7, Math.PI / 2); bench(cx + 4, cz - 7, -Math.PI / 2);
      lamp(x0 + 2, z0 + 2, -1); lamp(x1 - 2, z1 - 2, 1);
    }
    function parkingBlock(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      lam.quad(cx, 0.142, cz, x1 - x0, z1 - z0, '+y', 0x272c30);
      mapAreas.push({ x0, z0, x1, z1, color: '#2b3136' });
      for (const row of [-1, 1]) {
        const rz = cz + row * 8;
        for (let x = cx - 19; x <= cx + 19.01; x += 3.1) lam.quad(x, 0.148, rz, 0.14, 5.2, '+y', 0xc9c8b8);
        for (let k = 0; k < 10; k++) {
          const sx = cx - 19 + 1.55 + k * 3.1;
          if (r() < 0.62) parkingSlots.push({ x: sx, z: rz, heading: row < 0 ? 0 : Math.PI });
        }
      }
      lamp(x0 + 2, z0 + 2, -1); lamp(x1 - 2, z1 - 2, 1);
    }

    // ---- special landmarks ----
    function safehouse(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, fz = z1;
      const bx0 = cx - 12, bx1 = cx + 12, bz0 = fz - 26, bz1 = fz;
      tower(bx0, bz0, bx1, bz1, 10.5, 0x8a5c48, 0x3f342e, '#7a5a48');
      lam.box(cx, 10.9, (bz0 + bz1) / 2, 25, 0.5, 27, 0x4a3a32);
      windowsOn(bx0, bz0, bx1, bz1, 10.5, { lit: 0.5, ww: 1.5, wh: 1.8, gap: 2.9, floorH: 3.2, startY: 4.4, topPad: 2.2 });
      lam.quad(cx, 1.5, fz + 0.09, 1.8, 3.0, '+z', 0x2a1e17);
      lam.box(cx, 3.35, fz + 0.6, 3.4, 0.18, 1.2, 0x7a1f2b);
      lam.box(cx, 0.18, fz + 0.9, 3.0, 0.36, 1.4, 0x9a968c);
      addSign("ROOK'S APT 3B", { bg: '#1a1512', fg: '#e9d9bb', border: '#e9d9bb', pw: 512, ph: 96 }, cx, 4.9, fz + 0.1, '+z', 6.4, 1.2);
    }
    function bar(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, fz = z1;
      const bx0 = cx - 13, bx1 = cx + 13, bz0 = fz - 27, bz1 = fz;
      tower(bx0, bz0, bx1, bz1, 9.2, 0x5e3b34, 0x33241f, '#7c5347');
      lam.box(cx, 9.6, (bz0 + bz1) / 2, 27, 0.5, 28, 0x33241f);
      windowsOn(bx0, bz0, bx1, bz1, 9.2, { lit: 0.72, ww: 2.0, wh: 1.9, gap: 3.4, floorH: 3.3, startY: 4.2, topPad: 2.3 });
      lam.quad(cx + 4, 1.5, fz + 0.09, 1.9, 3.0, '+z', 0x1d1410);
      storefront(bx0, bz0, bx1, bz1, 0.9);
      addSign('THE RUSTY ANCHOR', { bg: '#1a1210', fg: '#ffb057', glow: '#ffb057', border: '#ffb057', pw: 640, ph: 112, sub: 'BAR · OPEN LATE', subColor: '#e9d9bb' }, cx, 7.5, fz + 0.11, '+z', 13, 2.3);
      win.box(cx, 6.4, fz + 0.25, 13.4, 0.18, 0.2, 0xffb057);
      for (const bx of [cx - 8.5, cx - 7]) { lam.cyl(bx, 0.55, fz + 1.2, 0.5, 1.1, 0x6b4a32); addCol(bx - 0.45, fz + 0.75, bx + 0.45, fz + 1.65, 'p'); }
    }
    function gunShop(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, fz = z1;
      const bx0 = cx - 12, bx1 = cx + 12, bz0 = fz - 24, bz1 = fz;
      tower(bx0, bz0, bx1, bz1, 10, 0x4a4f57, 0x2b2f35, '#5a5f66');
      windowsOn(bx0, bz0, bx1, bz1, 10, { lit: 0.35, ww: 1.6, wh: 1.6, gap: 3.2, floorH: 3.4, startY: 4.8, topPad: 2.2 });
      lam.quad(cx, 1.5, fz + 0.09, 1.9, 3.0, '+z', 0x12161a);
      lam.box(cx, 3.6, fz + 0.35, 4.4, 0.2, 0.7, 0x7a1f1f);
      addSign('IRONWORKS ARMS', { bg: '#15161a', fg: '#ff6a4f', glow: '#ff6a4f', border: '#ff6a4f', pw: 640, ph: 112, sub: 'FIREARMS · AMMO · ARMOUR', subColor: '#e9d9bb' }, cx, 8.3, fz + 0.11, '+z', 12.4, 2.2);
      // barred windows
      for (const wx of [cx - 7.5, cx + 7.5]) { lam.quad(wx, 2.2, fz + 0.09, 2.6, 1.9, '+z', 0x18232d); for (let k = -1; k <= 1; k++) lam.box(wx + k * 0.75, 2.2, fz + 0.14, 0.1, 2.0, 0.1, 0x3a3f45); }
    }
    function hospital(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, fz = z1;
      const bx0 = cx - 20, bx1 = cx + 20, bz0 = fz - 30, bz1 = fz;
      tower(bx0, bz0, bx1, bz1, 24, 0xd3d9da, 0x8f9ba0, '#c6d0d2');
      windowsOn(bx0, bz0, bx1, bz1, 24, { lit: 0.58, ww: 1.8, wh: 1.8, gap: 3.4, floorH: 3.5, startY: 4.8, topPad: 3.2 });
      storefront(bx0, bz0, bx1, bz1, 0.8);
      lam.box(cx, 4.0, fz + 2.2, 10, 0.3, 4.4, 0xe2e7e8);
      for (const px of [cx - 4.6, cx + 4.6]) lam.box(px, 2.0, fz + 3.9, 0.24, 4.0, 0.24, 0x9aa5a8);
      lam.quad(cx, 1.7, fz + 0.09, 4.4, 3.2, '+z', 0x9fd8e6);
      addSign('+ VESPER GENERAL', { bg: '#16523c', fg: '#f4f1e8', border: '#7fe0b0', pw: 720, ph: 112, sub: 'EMERGENCY · 24 HOURS', subColor: '#c9f2de' }, cx, 21.2, fz + 0.12, '+z', 17, 2.8);
      win.box(cx, 5.9, fz + 0.16, 15, 0.2, 0.2, 0xff4f45);
    }
    function policeStation(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, fz = z1;
      const bx0 = cx - 14, bx1 = cx + 14, bz0 = fz - 28, bz1 = fz;
      tower(bx0, bz0, bx1, bz1, 16, 0x2f3d59, 0x1f2839, '#3c4d6e');
      lam.box(cx, 6.5, (bz0 + bz1) / 2, 28.6, 0.9, 28.6, 0xd9dee4);
      windowsOn(bx0, bz0, bx1, bz1, 16, { lit: 0.62, ww: 1.6, wh: 1.7, gap: 3.0, floorH: 3.5, startY: 8.4, topPad: 2.6 });
      storefront(bx0, bz0, bx1, bz1, 0.45);
      lam.quad(cx, 1.6, fz + 0.09, 3.6, 3.2, '+z', 0x9fc0ff);
      lam.box(cx, 3.7, fz + 0.4, 6.4, 0.18, 0.8, 0x1c3f8a);
      addSign('VCPD PRECINCT 9', { bg: '#132a5c', fg: '#f4f1e8', border: '#9fc0ff', pw: 640, ph: 112, sub: 'VESPER CITY POLICE', subColor: '#bcd3ff' }, cx, 13.6, fz + 0.12, '+z', 13.5, 2.4);
      win.box(cx, 11.2, fz + 0.16, 12, 0.22, 0.2, 0x4d8dff);
      lam.cyl(bx0 + 3, 18.5, bz0 + 3, 0.1, 5, 0x8a9096);
      lam.box(bx0 + 3, 17.0, bz0 + 3, 2.4, 0.15, 0.15, 0x8a9096);
      glow.box(bx0 + 3, 17.15, bz0 + 3, 0.4, 0.3, 0.4, 0xff4033);
    }
    function garage(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2;
      const bx0 = cx - 19, bx1 = cx + 19, bz0 = z0 + 3, bz1 = z0 + 22;
      tower(bx0, bz0, bx1, bz1, 8.5, 0x646a70, 0x3a4045, '#5c646b');
      lam.box(cx, 6.1, (bz0 + bz1) / 2, 39, 0.9, 20, 0xe0b02a);
      lam.box(cx, 8.9, (bz0 + bz1) / 2, 39.4, 0.5, 20.4, 0x2e3338);
      lam.quad(cx, 3.0, bz1 + 0.09, 13, 6.2, '+z', 0x0c1013);
      lam.box(cx - 6.9, 3.0, bz1 + 0.2, 0.5, 6.2, 0.4, 0xe0b02a);
      lam.box(cx + 6.9, 3.0, bz1 + 0.2, 0.5, 6.2, 0.4, 0xe0b02a);
      lam.box(cx, 6.25, bz1 + 0.2, 14.4, 0.5, 0.4, 0xe0b02a);
      lam.quad(cx, 0.145, (bz1 + z1) / 2, 42, z1 - bz1, '+y', 0x24292c);
      addSign('DOCKSIDE CUSTOMS', { bg: '#14161a', fg: '#ffd24a', glow: '#ffd24a', border: '#ffd24a', pw: 720, ph: 112, sub: 'RESPRAY · REPAIRS · NO QUESTIONS', subColor: '#e9d9bb' }, cx, 8.0, bz1 + 0.11, '+z', 17, 2.4);
      // tyre stacks & crates
      for (const [tx, tz] of [[bx0 + 1.5, z1 - 3], [bx1 - 1.5, z1 - 3], [bx1 - 1.3, bz1 + 3]]) {
        for (let k = 0; k < 3; k++) { lam.cyl(tx, 0.25 + k * 0.42, tz, 0.55, 0.36, 0x1a1c1f); }
        addCol(tx - 0.55, tz - 0.55, tx + 0.55, tz + 0.55, 'p');
      }
      for (const [tx, tz] of [[bx0 + 3, bz1 + 4], [bx0 + 6, bz1 + 6]]) {
        lam.box(tx, 0.65, tz, 1.5, 1.3, 1.5, 0x7a6248, r() * 0.6);
        addCol(tx - 0.85, tz - 0.85, tx + 0.85, tz + 0.85, 'p');
      }
    }
    function plaza(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      lam.quad(cx, 0.143, cz, x1 - x0, z1 - z0, '+y', 0x8a8377);
      mapAreas.push({ x0, z0, x1, z1, color: '#8a8377' });
      // obelisk
      lam.box(cx, 0.85, cz, 5.4, 1.5, 5.4, 0x6f6a60);
      lam.box(cx, 2.2, cz, 3.6, 1.2, 3.6, 0x7d776c);
      lam.box(cx, 9.6, cz, 2.1, 14, 2.1, 0xb7a888);
      lam.box(cx, 12.4, cz, 2.26, 0.4, 2.26, 0xd9b053);
      lam.box(cx, 6.6, cz, 2.26, 0.4, 2.26, 0xd9b053);
      lam.cone(cx, 17.6, cz, 1.55, 1.9, 0xe2b95a, 0, 0, 0, 5);
      for (const gy of [8.2, 10.2, 14.4]) win.quad(cx, gy, cz + 1.08, 0.6, 1.1, '+z', 0x4dfbe8);
      win.quad(cx, 10.2, cz - 1.08, 0.6, 1.1, '-z', 0x4dfbe8);
      addCol(cx - 2.7, cz - 2.7, cx + 2.7, cz + 2.7, 'b');
      // broken columns
      for (const [dx, dz, hh, tilt] of [[-11, -11, 5.4, 0], [11, -11, 3.4, 0], [-11, 11, 2.6, 0], [11, 11, 4.6, 0.06]]) {
        lam.box(cx + dx, 0.3, cz + dz, 2.2, 0.6, 2.2, 0x7d776c);
        lam.cyl(cx + dx, 0.6 + hh / 2, cz + dz, 0.78, hh, 0xb0a48c, 0, tilt, tilt);
        addCol(cx + dx - 0.85, cz + dz - 0.85, cx + dx + 0.85, cz + dz + 0.85, 'p');
      }
      lam.cyl(cx - 4, 0.68, cz + 13, 0.66, 4.6, 0xb0a48c, 0, 0, Math.PI / 2);
      addCol(cx - 6.4, cz + 12.3, cx - 1.6, cz + 13.7, 'p');
      bench(cx - 7.5, cz - 2, 0); bench(cx + 7.5, cz + 2, Math.PI);
      bench(cx - 2, cz + 7.5, Math.PI / 2); bench(cx + 2, cz - 7.5, -Math.PI / 2);
      for (const [dx, dz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) tree(cx + dx, cz + dz, r, 1.15);
    }
    function vesperTower(b, r) {
      const x0 = b.x0 + 5, x1 = b.x1 - 5, z0 = b.z0 + 5, z1 = b.z1 - 5;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      tower(cx - 19, cz - 19, cx + 19, cz + 19, 9, 0x3a4653, 0x27313b, null);
      tower(cx - 17, cz - 17, cx + 17, cz + 17, 92, 0x3d6b8a, 0x2e4a62, '#4f84a6');
      for (const y of [9.4, 44, 80]) lam.box(cx, y, cz, 35.2, 0.8, 35.2, 0x2c4155);
      const glass = 0x6fa3c4;
      for (let gx = cx - 15; gx <= cx + 15.01; gx += 3.8) {
        win.quad(gx, 50, cz + 17.09, 0.95, 80, '+z', glass);
        win.quad(gx, 50, cz - 17.09, 0.95, 80, '-z', glass);
      }
      for (let gz = cz - 15; gz <= cz + 15.01; gz += 3.8) {
        win.quad(cx + 17.09, 50, gz, 0.95, 80, '+x', glass);
        win.quad(cx - 17.09, 50, gz, 0.95, 80, '-x', glass);
      }
      storefront(cx - 19, cz - 19, cx + 19, cz + 19, 0.9);
      lam.box(cx, 94, cz, 21, 4.2, 21, 0x2b4157);
      lam.box(cx, 100.2, cz, 1.3, 12, 1.3, 0xd9d6cc);
      glow.box(cx, 106.6, cz, 1.5, 1.5, 1.5, 0xff3b30);
      addSign('VESPER TOWER', { bg: '#0d1a26', fg: '#d6f0ff', glow: '#7fd0ff', border: '#7fd0ff', pw: 640, ph: 112 }, cx, 88, cz + 17.12, '+z', 17, 3.0);
    }

    // ---- blocks ----
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const b = blockRect(i, j), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const r = U.rng(1000 + i * 131 + j * 977);
      const type = GTA.SPECIAL_BLOCKS[i + ',' + j];
      const dist = districtOf(i, j);
      // sidewalk slab + lot
      lam.box(cx, 0.06, cz, BLOCK, 0.12, BLOCK, 0x8d918f);
      const lotC = type === 'park' ? 0x45613c : type === 'parking' ? 0x272c30 : type === 'plaza' ? 0x8a8377 : 0x7b8083;
      lam.box(cx, 0.126, cz, BLOCK - 6, 0.012, BLOCK - 6, lotC);
      mapAreas.push({ x0: b.x0 + 3, z0: b.z0 + 3, x1: b.x1 - 3, z1: b.z1 - 3, color: type === 'park' ? '#2f5a3c' : type === 'plaza' ? '#8a8377' : type === 'parking' ? '#2b3136' : '#4a5258' });

      if (type === 'safehouse') safehouse(b, r);
      else if (type === 'bar') bar(b, r);
      else if (type === 'gun') gunShop(b, r);
      else if (type === 'hospital') hospital(b, r);
      else if (type === 'police') policeStation(b, r);
      else if (type === 'garage') garage(b, r);
      else if (type === 'plaza') plaza(b, r);
      else if (type === 'tower') vesperTower(b, r);
      else if (type === 'park') parkBlock(b, r);
      else if (type === 'parking') parkingBlock(b, r);
      else if (dist === 'DOWNTOWN') downtownBlock(b, r);
      else if (dist === 'OLD QUARTER') oldQuarterBlock(b, r);
      else if (dist === 'NEON STRIP') neonBlock(b, r);
      else if (dist === 'CROWN HEIGHTS') crownBlock(b, r);
      else docksBlock(b, r);

      // street furniture
      if (type !== 'plaza') {
        lamp(b.x0 + 1.1, b.z0 + 1.1, -1);
        lamp(b.x1 - 1.1, b.z1 - 1.1, 1);
      }
      if (type !== 'park' && type !== 'plaza' && type !== 'parking') {
        if (r() < 0.5) tree(b.x0 + 1.6 + r() * 2, (b.z0 + b.z1) / 2 + U.inRange(r, -12, 12), r, 0.95);
        if (r() < 0.5) tree(b.x1 - 1.6 - r() * 2, (b.z0 + b.z1) / 2 + U.inRange(r, -12, 12), r, 0.95);
      }
      if (r() < 0.5) trashProps(b.x0 + 1.2, b.z0 + 4 + r() * 10, r);
      if (r() < 0.5) trashProps(b.x1 - 1.2, b.z1 - 4 - r() * 10, r);
    }
    // traffic lights at odd intersections
    for (let i = 1; i <= N; i += 2) for (let j = 1; j <= N; j += 2) {
      trafficLight(rc(i) + ROAD / 2 + 1.0, rc(j) - ROAD / 2 - 1.0);
      trafficLight(rc(i) - ROAD / 2 - 1.0, rc(j) + ROAD / 2 + 1.0);
    }

    // ---- kerbside parking slots ----
    (function curbSlots() {
      const r = U.rng(4242);
      const used = [];
      const tryAdd = (x, z, heading, minGap) => {
        for (const p of used) if (Math.hypot(p.x - x, p.z - z) < minGap) return false;
        if (x < 30 || x > W - 30 || z < 30 || z > W - 30) return false;
        used.push({ x, z });
        City.curbSlots.push({ x, z, heading });
        return true;
      };
      // a guaranteed car near the start and by the bar
      tryAdd(rc(2) + PARK, 116, Math.PI, 0);
      tryAdd(rc(2) - PARK, 188, 0, 0);
      tryAdd(156, rc(3) - PARK, -Math.PI / 2, 0);
      tryAdd(rc(4) + PARK, 344, Math.PI, 0);
      for (let k = 0; k < 26 && City.curbSlots.length < 16; k++) {
        const i = 1 + Math.floor(r() * (N - 2)), j = 1 + Math.floor(r() * (N - 2));
        const b = blockRect(i, j), side = Math.floor(r() * 4);
        if (side === 0) tryAdd((b.x0 + b.x1) / 2 + U.inRange(r, -8, 8), rc(j) + PARK, Math.PI / 2, 34);
        else if (side === 1) tryAdd((b.x0 + b.x1) / 2 + U.inRange(r, -8, 8), rc(j + 1) - PARK, -Math.PI / 2, 34);
        else if (side === 2) tryAdd(rc(i) + PARK, (b.z0 + b.z1) / 2 + U.inRange(r, -8, 8), Math.PI, 34);
        else tryAdd(rc(i + 1) - PARK, (b.z0 + b.z1) / 2 + U.inRange(r, -8, 8), 0, 34);
      }
    })();

    // ---- materials & meshes ----
    const lamMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const winMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const poolMat = new THREE.MeshBasicMaterial({ map: U.glowTex(), color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const lamMesh = lam.mesh(lamMat); lamMesh.name = 'city-lit';
    const winMesh = win.mesh(winMat); winMesh.name = 'city-win';
    const glowMesh = glow.mesh(glowMat); glowMesh.name = 'city-glow';
    const poolMesh = new THREE.Mesh(pools.build(), poolMat); poolMesh.position.y = 0.02; poolMesh.renderOrder = 2; poolMesh.name = 'city-pools';
    scene.add(lamMesh, winMesh, glowMesh, poolMesh);
    City.mats = { lamMat, winMat, glowMat, poolMat };
    City.meshes = { lamMesh, winMesh, glowMesh, poolMesh };

    // ---- radar / map bitmap ----
    const cv = U.canvas(W, W), g = cv.getContext('2d');
    g.fillStyle = '#20262b'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#353d43';
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const b = blockRect(i, j); g.fillRect(b.x0, b.z0, BLOCK, BLOCK); }
    for (const a of mapAreas) { g.fillStyle = a.color; g.fillRect(a.x0, a.z0, a.x1 - a.x0, a.z1 - a.z0); }
    for (const bd of mapBuildings) { g.fillStyle = bd.color; g.fillRect(bd.x0, bd.z0, bd.x1 - bd.x0, bd.z1 - bd.z0); }
    City.mapCanvas = cv;

    // ---- places ----
    const spots = City.spots;
    spots.safehouse = { x: 116, z: 141.5, r: 3.6, type: 'safehouse' };
    spots.bar = { x: 188, z: 285.5, r: 3.4, type: 'bar' };
    spots.mara = { x: 192, z: 285.9, heading: 0 };
    spots.gun = { x: 404, z: 141.5, r: 3.6, type: 'gun' };
    spots.hospital = { x: 404, z: 357.5, r: 4.4, type: 'hospital' };
    spots.police = { x: 260, z: 213.5, r: 3.6, type: 'police' };
    spots.garage = { x: 116, z: 437, r: 8.5, type: 'garage' };
    spots.plaza = { x: 188, z: 188 };
    spots.hospitalRespawn = { x: 404, z: 370 };
    spots.policeRespawn = { x: 260, z: 226 };
    spots.start = { x: C.START_X, z: C.START_Z };
    GTA.Places = Object.assign(GTA.Places, {
      safehouse: spots.safehouse, bar: spots.bar, mara: spots.mara, gun: spots.gun, hospital: spots.hospital,
      police: spots.police, garage: spots.garage, plaza: spots.plaza,
      hospitalRespawn: spots.hospitalRespawn, policeRespawn: spots.policeRespawn,
      plazaCrates: [[178, 180], [199, 179], [188, 202]],
      barDeliver: { x: 188, z: 296 },
      yard: { x: 44, z: 432 },
      market: { x: 368, z: 116 },
    });
    return City;
  };

  GTA.City = City;
})();
