/* Shared math, deterministic RNG, geometry merging, canvas textures and sign helpers. */
window.GTA = window.GTA || {};
(function () {
  const U = {};
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
  U.wrap = a => { a %= Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; else if (a < -Math.PI) a += Math.PI * 2; return a; };
  U.angDiff = (a, b) => U.wrap(a - b);
  U.dist = (x1, z1, x2, z2) => Math.hypot(x2 - x1, z2 - z1);
  U.dist2 = (x1, z1, x2, z2) => (x2 - x1) * (x2 - x1) + (z2 - z1) * (z2 - z1);
  U.smooth = (a, b, x) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.rng = seed => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.inRange = (r, a, b) => a + r() * (b - a);
  U.pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  U.cash = n => '$' + Math.round(n).toLocaleString('en-US');
  U.el = id => document.getElementById(id);
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.two = n => (n < 10 ? '0' : '') + n;

  // ---------- merged static geometry ----------
  const UNIT = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
    cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
    cyl12: new THREE.CylinderGeometry(1, 1, 1, 12),
    cone7: new THREE.ConeGeometry(1, 1, 7),
    cone5: new THREE.ConeGeometry(1, 1, 5),
    ico: new THREE.IcosahedronGeometry(1, 0),
    plane: new THREE.PlaneGeometry(1, 1),
    sphere: new THREE.SphereGeometry(1, 8, 6),
  };
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  U.m4 = (x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
    return _m4.compose(_p, _q, _s).clone();
  };

  class Merge {
    constructor() { this.pos = []; this.nor = []; this.col = []; }
    add(geo, matrix, color) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      const P = g.attributes.position, N = g.attributes.normal;
      const nm = new THREE.Matrix3().getNormalMatrix(matrix);
      const c = new THREE.Color(color);
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(matrix);
        this.pos.push(v.x, v.y, v.z);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        this.nor.push(n.x, n.y, n.z);
        this.col.push(c.r, c.g, c.b);
      }
      if (g !== geo) g.dispose();
      return this;
    }
    box(x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0) { return this.add(UNIT.box, U.m4(x, y, z, w, h, d, ry, rx, rz), color); }
    cyl(x, y, z, r, h, color, ry = 0, rx = 0, rz = 0) { return this.add(UNIT.cyl8, U.m4(x, y, z, r, h, r, ry, rx, rz), color); }
    sph(x, y, z, r, color, ry = 0, rx = 0, rz = 0) { return this.add(UNIT.sphere, U.m4(x, y, z, r, r, r, ry, rx, rz), color); }
    ico(x, y, z, r, color, ry = 0, rx = 0, rz = 0) { return this.add(UNIT.ico, U.m4(x, y, z, r, r, r, ry, rx, rz), color); }
    cone(x, y, z, r, h, color, ry = 0, rx = 0, rz = 0, seg = 7) { return this.add(seg === 5 ? UNIT.cone5 : UNIT.cone7, U.m4(x, y, z, r, h, r, ry, rx, rz), color); }
    quad(cx, cy, cz, w, h, face, color) {
      if (face === '+y') return this.add(UNIT.plane, U.m4(cx, cy, cz, w, h, 1, 0, -Math.PI / 2, 0), color);
      const rot = face === '+z' ? 0 : face === '-z' ? Math.PI : face === '+x' ? Math.PI / 2 : face === '-x' ? -Math.PI / 2 : 0;
      return this.add(UNIT.plane, U.m4(cx, cy, cz, w, h, 1, rot, 0, 0), color);
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.computeBoundingSphere();
      return g;
    }
    mesh(mat) { return new THREE.Mesh(this.build(), mat); }
    get count() { return this.pos.length / 3; }
  }
  U.Merge = Merge;
  U.UNIT = UNIT;

  // Ground quads with UVs for additive light pools.
  class UvQuads {
    constructor() { this.pos = []; this.uv = []; }
    add(x, z, w, d, y = 0.16) {
      const hw = w / 2, hd = d / 2;
      const cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      const uvs = [[0, 1], [1, 1], [1, 0], [0, 0]];
      for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(x + cs[i][0], y, z + cs[i][1]); this.uv.push(uvs[i][0], uvs[i][1]); }
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      return g;
    }
  }
  U.UvQuads = UvQuads;

  // ---------- canvas textures ----------
  U.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  let _glow = null, _shadow = null, _ring = null;
  U.glowTex = () => {
    if (_glow) return _glow;
    const c = U.canvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    _glow = new THREE.CanvasTexture(c);
    return _glow;
  };
  U.shadowTex = () => {
    if (_shadow) return _shadow;
    const c = U.canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    _shadow = new THREE.CanvasTexture(c);
    return _shadow;
  };
  U.shadowMaterial = null;
  U.blobShadow = (w, l, opacity = 1) => {
    if (!U.shadowMaterial) U.shadowMaterial = new THREE.MeshBasicMaterial({ map: U.shadowTex(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.85 });
    const m = new THREE.Mesh(UNIT.plane, U.shadowMaterial);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, l, 1);
    m.position.y = 0.045;
    m.renderOrder = 1;
    return m;
  };

  // Canvas sign: Impact text, optional border / sub-line.
  U.signMaterial = (text, opts) => {
    opts = opts || {};
    const w = opts.pw || 512, h = opts.ph || 128;
    const c = U.canvas(w, h), x = c.getContext('2d');
    x.fillStyle = opts.bg || '#0d1014';
    x.fillRect(0, 0, w, h);
    if (opts.border) {
      x.strokeStyle = opts.border; x.lineWidth = Math.max(4, h * 0.06);
      x.strokeRect(x.lineWidth / 2 + 2, x.lineWidth / 2 + 2, w - x.lineWidth - 4, h - x.lineWidth - 4);
    }
    if (opts.glow) { x.shadowColor = opts.glow; x.shadowBlur = h * 0.22; }
    const font = opts.font || 'Impact, "Arial Black", sans-serif';
    let size = Math.floor(h * (opts.sub ? 0.5 : 0.62));
    x.fillStyle = opts.fg || '#f4f1e8';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    do {
      x.font = `${opts.weight || '700'} ${size}px ${font}`;
      if (x.measureText(text).width <= w * 0.88) break;
      size -= 2;
    } while (size > 10);
    x.fillText(text, w / 2, opts.sub ? h * 0.4 : h * 0.52);
    if (opts.sub) {
      let ss = Math.floor(h * 0.2);
      x.font = `600 ${ss}px system-ui, sans-serif`;
      x.fillStyle = opts.subColor || opts.fg || '#f4f1e8';
      x.globalAlpha = 0.85;
      while (x.measureText(opts.sub).width > w * 0.86 && ss > 9) { ss -= 1; x.font = `600 ${ss}px system-ui, sans-serif`; }
      x.fillText(opts.sub, w / 2, h * 0.76);
      x.globalAlpha = 1;
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return new THREE.MeshBasicMaterial({ map: t });
  };
  U.signMesh = (text, opts, wWorld, hWorld) => {
    const m = new THREE.Mesh(UNIT.plane, U.signMaterial(text, opts));
    m.scale.set(wWorld, hWorld, 1);
    return m;
  };
  // Soft glow sprite for muzzle flashes, tracers, explosions.
  U.glowSprite = (color, size, opacity = 1) => {
    const mat = new THREE.SpriteMaterial({ map: U.glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.scale.set(size, size, 1);
    return s;
  };
  U.tmp = { v1: new THREE.Vector3(), v2: new THREE.Vector3(), v3: new THREE.Vector3(), q1: new THREE.Quaternion() };
  GTA.U = U;
})();
