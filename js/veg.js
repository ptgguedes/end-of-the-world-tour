'use strict';
/* =====================================================================
   Vegetation library: trees, palms, bushes, potted plants and flowers
   shared by every map. Everything is built from a few shared geometries
   and materials so it batches through bake()/flushBake().
   ===================================================================== */
const VEG = {m:{}, t:{}};
VEG.palmCurve = (t) => 0.13 * t * t; // sideways lean of a palm trunk along its height (in trunk heights)
(() => {
  // lumpy foliage clump (replaces the old smooth blob everywhere it is used)
  { const g = new THREE.SphereGeometry(1, 13, 9), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.17 * Math.sin(v.x * 4.3 + v.y * 2.1 + 1.3) * Math.sin(v.z * 3.7 - v.y * 1.9) + 0.09 * Math.sin(v.x * 9.1 + v.z * 7.3) + 0.06 * Math.sin(v.y * 11 + v.x * 5) + 0.05 * Math.sin(v.z * 13 - v.x * 3); p.setXYZ(i, v.x * n, v.y * n * (v.y < 0 ? 0.82 : 1), v.z * n); }
    g.computeVertexNormals(); CG.blob = g; }
  // trunk: unit height, unit radius at breast height, flared roots, taper, slight sway and irregular girth
  { const pts = [[1.75, -0.5], [1.32, -0.44], [1.08, -0.34], [1.0, -0.15], [0.94, 0.1], [0.84, 0.32], [0.72, 0.5]].map(a => new THREE.Vector2(a[0], a[1])), g = new THREE.LatheGeometry(pts, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 3 + y * 5) + 0.05 * Math.sin(a * 5 - y * 9), fl = y < -0.3 ? 1 + 0.22 * Math.max(0, Math.sin(a * 5)) * (-0.3 - y) * 5 : 1; p.setXYZ(i, x * k * fl + 0.12 * Math.sin((y + 0.5) * 2.6), y, z * k * fl); }
    g.computeVertexNormals(); CG.trunk = g; }
  { const g = new THREE.CylinderGeometry(0.42, 1, 1, 8); g.translate(0, 0.5, 0); CG.limb = g; }
  // palm trunk: unit height, gently curved, ringed
  { const seg = 14, rad = 9, pos = [], uv = [], idx = [];
    for (let j = 0; j <= seg; j++) { const t = j / seg, cx = VEG.palmCurve(t), r = (0.03 - 0.012 * t + (t < 0.08 ? (0.08 - t) * 0.22 : 0)) * (1 + 0.07 * Math.sin(t * 60));
      for (let i = 0; i <= rad; i++) { const a = i / rad * Math.PI * 2; pos.push(cx + Math.cos(a) * r, t, Math.sin(a) * r); uv.push(i / rad, t); } }
    for (let j = 0; j < seg; j++) for (let i = 0; i < rad; i++) { const a = j * (rad + 1) + i, b = a + 1, c = a + rad + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); CG.palmTrunk = g; }
  // palm frond: arched blade along +z, ridge in the middle, leaflets come from the alpha texture
  { const n = 9, pos = [], uv = [], idx = [];
    for (let j = 0; j <= n; j++) { const t = j / n, y = 0.34 * t - 0.62 * t * t, w = 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.97)), 0.55);
      for (const [u, s] of [[0, -1], [0.5, 0], [1, 1]]) { pos.push(s * w, y - Math.abs(s) * w * 0.42, t); uv.push(u, t); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i, b = a + 1, c = a + 3, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); CG.frond = g; }
  // sprig: two crossed cards standing on their base, used to break up the outline of crowns and bushes
  { const a = new THREE.PlaneGeometry(1, 1); a.translate(0, 0.5, 0); const b = a.clone(); b.rotateY(Math.PI / 2); const pos = [...a.attributes.position.array, ...b.attributes.position.array], uv = [...a.attributes.uv.array, ...b.attributes.uv.array], nor = [...a.attributes.normal.array, ...b.attributes.normal.array], idx = [...a.index.array, ...Array.from(b.index.array).map(i => i + 4)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor.map((v, i) => (i % 3 === 1 ? 1 : v * 0.3)), 3)); g.setIndex(idx); CG.sprig = g; }
  CG.pot = new THREE.LatheGeometry([[0, 0], [0.3, 0], [0.34, 0.04], [0.44, 0.62], [0.5, 0.66], [0.5, 0.74], [0.44, 0.74], [0.42, 0.68], [0, 0.66]].map(a => new THREE.Vector2(a[0], a[1])), 18);
  { const s = new THREE.Shape(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, b = a + Math.PI * 2 / 5, m = a + Math.PI / 5; if (!k) s.moveTo(Math.cos(a) * 0.35, Math.sin(a) * 0.35); s.quadraticCurveTo(Math.cos(m) * 1.35, Math.sin(m) * 1.35, Math.cos(b) * 0.35, Math.sin(b) * 0.35); } const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2); CG.petals = g; }
})();
// ---------------------------------------------------------------- materials
VEG.reset = () => { VEG.m = {}; VEG.t = {}; };
VEG.leaf = (color = 0xffffff) => VEG.m['l' + color] || (VEG.m['l' + color] = surf('leaves', 3, 2, {color, roughness:0.88}));
VEG.bark = (color = 0xffffff, kind = 'bark') => VEG.m[kind + color] || (VEG.m[kind + color] = kind === 'bark' ? surf('bark', 2, 2, {color, roughness:0.95}) : texMat(VEG.tex(kind), 1, 1, {color, roughness:0.9}));
VEG.cut = (key, tex, color = 0xffffff, extra) => { const k = key + color; if (VEG.m[k]) return VEG.m[k]; const m = stdMat(Object.assign({map:tex, color, alphaTest:0.42, side:THREE.DoubleSide, roughness:0.82}, extra || {}));
  m.userData.depth = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map:tex, alphaTest:0.42}); return VEG.m[k] = m; };
VEG.tex = (kind) => { if (VEG.t[kind]) return VEG.t[kind];
  const mk = {
    frond:() => canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); // pinnate palm leaf: rachis with dozens of leaflets (the stem is at the bottom of the image)
      for (let y = h - 6; y > 14; y -= 7) { const t = 1 - y / h, len = (0.28 + 0.72 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92))) * 60; for (const s of [-1, 1]) { const l = len * rand(0.85, 1.05), tip = rand(26, 44); g.fillStyle = `hsl(${rand(88, 112)},${rand(42, 60)}%,${rand(22, 40)}%)`; g.beginPath(); g.moveTo(64, y + 3); g.quadraticCurveTo(64 + s * l * 0.5, y - 3, 64 + s * l, y - tip); g.quadraticCurveTo(64 + s * l * 0.45, y - 13, 64, y - 4); g.fill(); } }
      const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#8a9a4a'); gr.addColorStop(1, '#5a8a3a'); g.strokeStyle = gr; g.lineWidth = 4; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 8); g.stroke(); }),
    fan:() => canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 27; k++) { const a = -Math.PI / 2 + (k / 26 - 0.5) * Math.PI * 1.7, l = rand(200, 240); g.fillStyle = `hsl(${rand(84, 108)},${rand(36, 54)}%,${rand(24, 40)}%)`; g.beginPath(); g.moveTo(128, 252); g.lineTo(128 + Math.cos(a - 0.075) * l * 0.72, 252 + Math.sin(a - 0.075) * l * 0.72); g.lineTo(128 + Math.cos(a) * l, 252 + Math.sin(a) * l); g.lineTo(128 + Math.cos(a + 0.075) * l * 0.72, 252 + Math.sin(a + 0.075) * l * 0.72); g.fill(); } }),
    sprig:() => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const leaf = (x, y, a, l, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(l - 2, 0); g.stroke(); g.restore(); };
      g.strokeStyle = '#4a3a22'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(64, 128); g.quadraticCurveTo(60, 80, 64, 30); g.stroke();
      for (let k = 0; k < 15; k++) { const y = 118 - k * 6.4, s = k % 2 ? 1 : -1; leaf(64, y, -Math.PI / 2 + s * rand(0.6, 1.15), rand(30, 46), `hsl(${rand(84, 118)},${rand(40, 62)}%,${rand(24, 44)}%)`); } leaf(64, 32, -Math.PI / 2, 30, 'hsl(100,52%,40%)'); }),
    fern:() => canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = h - 8; y > 10; y -= 9) { const t = 1 - y / h, l = 54 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)); for (const s of [-1, 1]) { g.fillStyle = `hsl(${rand(96, 124)},${rand(40, 58)}%,${rand(24, 40)}%)`; g.beginPath(); g.moveTo(64, y + 4); g.quadraticCurveTo(64 + s * l * 0.6, y - 4, 64 + s * l, y - 10); g.quadraticCurveTo(64 + s * l * 0.5, y - 12, 64, y - 4); g.fill(); } } g.strokeStyle = '#4a6a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 8); g.stroke(); }),
    palmbark:() => canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#8a7558'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 2); for (let y = 0; y < h; y += 9) { g.fillStyle = 'rgba(50,36,22,.5)'; g.fillRect(0, y, w, 2.5); g.fillStyle = 'rgba(255,235,200,.16)'; g.fillRect(0, y + 3, w, 2); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(40,30,18,.28)'; g.fillRect(x + (y % 18 ? 4 : 0), y + 3, 1.5, 6); } } }),
    planebark:() => canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#b8b094'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 2); for (let i = 0; i < 46; i++) { g.fillStyle = pick(['#8a9272', '#d8d2b8', '#a09a7c', '#6f7a5a', '#e6e0c8', '#94886a']); g.beginPath(); let x = rand(0, w), y = rand(0, h); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rand(-16, 16); y += rand(-22, 22); g.lineTo(x, y); } g.fill(); } }), // mottled bark of the London plane
  };
  return VEG.t[kind] = mk[kind](); };
// ---------------------------------------------------------------- parts
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
VEG.sprigs = (g, cx, cy, cz, rx, ry, rz, n, mat, size = 1) => { // leafy twigs on the surface of an ellipsoid, pointing outwards
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = rand(-0.25, 1.35); _n.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const m = mesh(CG.sprig, mat, g, cx + _n.x * rx * 0.78, cy + _n.y * ry * 0.78, cz + _n.z * rz * 0.78); _q.setFromUnitVectors(_up, _n.normalize()); m.quaternion.copy(_q); m.rotateY(Math.random() * 3); m.scale.setScalar(size * rand(0.8, 1.25)); m.castShadow = false; } };
VEG.crown = (g, cx, cy, cz, R, o = {}) => { // several overlapping clumps + twigs; o.flat squashes it, o.tall stretches it
  const mat = o.mat || VEG.leaf(o.color || 0xa8c890), mat2 = o.mat2 || mat, n = o.lobes || 6, fy = o.tall ? 1.25 : o.flat ? 0.55 : 0.82;
  const c = mesh(CG.blob, mat, g, cx, cy, cz); c.scale.set(R * 0.74, R * 0.74 * fy, R * 0.74); c.rotation.y = Math.random() * 6;
  for (let i = 0; i < n - 1; i++) { const a = i / (n - 1) * Math.PI * 2 + rand(-0.3, 0.3), d = R * rand(0.42, 0.6), s = R * rand(0.4, 0.6), m = mesh(CG.blob, i % 2 ? mat2 : mat, g, cx + Math.cos(a) * d, cy + rand(-0.32, 0.3) * R * fy - (i % 3 === 0 ? R * 0.14 : 0), cz + Math.sin(a) * d); m.scale.set(s, s * fy * rand(0.8, 1), s); m.rotation.y = Math.random() * 6; }
  if (o.sprigs !== 0) VEG.sprigs(g, cx, cy, cz, R, R * fy, R, o.sprigs || 26, VEG.cut('sprig', VEG.tex('sprig'), o.sprigColor || o.color || 0xa8c890), Math.min(1.1, R * 0.27));
  if (o.dots) { const dm = toon(0xffffff, {roughness:0.7}); for (let i = 0; i < (o.dotN || 14); i++) { const a = Math.random() * 6.283, e = rand(-0.2, 1.2), m = mesh(CG.sphLo, dm, g, cx + Math.cos(a) * Math.cos(e) * R * 0.92, cy + Math.sin(e) * R * fy * 0.9, cz + Math.sin(a) * Math.cos(e) * R * 0.92); m.scale.setScalar(o.dotSize || 0.09); m.userData.tint = pick(o.dots); m.castShadow = false; } }
};
VEG.flowers = (g, x, y, z, r, n, colors, size = 0.11) => { const pm = VEG.m.petal || (VEG.m.petal = stdMat({color:0xffffff, roughness:0.7, side:THREE.DoubleSide})), cm = VEG.m.pollen || (VEG.m.pollen = toon(0xf2c400)), sm = VEG.m.stem || (VEG.m.stem = toon(0x4a7a34));
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, hh = rand(0.12, 0.3), s = size * rand(0.8, 1.25);
    const st = mesh(CG.cyl, sm, g, fx, y + hh / 2, fz); st.scale.set(0.012, hh, 0.012); st.castShadow = false; const p = mesh(CG.petals, pm, g, fx, y + hh, fz); p.scale.setScalar(s); p.rotation.set(rand(-0.4, 0.4), Math.random() * 6, rand(-0.4, 0.4)); p.userData.tint = pick(colors); p.castShadow = false;
    const c = mesh(CG.sphLo, cm, g, fx, y + hh + 0.01, fz); c.scale.setScalar(s * 0.3); c.castShadow = false; } };
// ---------------------------------------------------------------- trees
// o: h (total height), r (crown radius), tr (trunk radius), kind ('round' | 'wide' | 'tall' | 'cone'), color, bark (material), fruit / blossom ([colours])
VEG.tree = (o = {}) => {
  const g = new THREE.Group(), kind = o.kind || 'round', h = o.h || 8, R = o.r || h * 0.3, tr = o.tr || Math.max(0.14, h * 0.028), bm = o.bark || VEG.bark(o.barkColor || 0xffffff);
  if (kind === 'cone') { const th = h * 0.16; mesh(CG.trunk, bm, g, 0, th / 2, 0).scale.set(tr, th, tr); const lm = o.mat || VEG.leaf(o.color || 0x6f9a6a);
    for (let k = 0; k < 4; k++) { const t = k / 4, c = mesh(CG.blob, lm, g, rand(-0.05, 0.05), th + (h - th) * (0.14 + t * 0.74), rand(-0.05, 0.05)); const s = R * (1 - t * 0.68); c.scale.set(s, (h - th) * 0.2, s); c.rotation.y = Math.random() * 6; }
    VEG.sprigs(g, 0, th + (h - th) * 0.5, 0, R * 0.8, (h - th) * 0.5, R * 0.8, 10, VEG.cut('sprig', VEG.tex('sprig'), o.color || 0x8fb888), R * 0.5); return g; }
  const fy = kind === 'wide' ? 0.55 : kind === 'tall' ? 1.25 : 0.82, th = Math.max(h * 0.3, h - R * fy * 1.45), cy = th + R * fy * 0.62;
  mesh(CG.trunk, bm, g, 0, th / 2, 0).scale.set(tr, th, tr);
  const nl = o.limbs === undefined ? 3 : o.limbs; for (let i = 0; i < nl; i++) { const a = i / nl * Math.PI * 2 + rand(-0.4, 0.4), l = mesh(CG.limb, bm, g, 0, th * 0.94, 0), len = R * rand(0.7, 0.95); l.scale.set(tr * 0.55, len, tr * 0.55); l.rotation.set(Math.sin(a) * rand(0.55, 0.85), 0, -Math.cos(a) * rand(0.55, 0.85)); }
  VEG.crown(g, 0, cy, 0, R, Object.assign({flat:kind === 'wide', tall:kind === 'tall', color:o.color}, o, {dots:o.fruit || o.blossom, dotSize:o.fruit ? 0.11 : 0.085, dotN:o.dotN}));
  return g;
};
// o: h, kind ('coco' | 'date' | 'fan' | 'acai'), thick, color, nuts
VEG.palm = (o = {}) => {
  const g = new THREE.Group(), kind = o.kind || 'coco', h = o.h || 8, thick = o.thick || (kind === 'date' ? 1.5 : kind === 'acai' ? 0.55 : kind === 'fan' ? 1.3 : 1), col = o.color || (kind === 'fan' ? 0xb8d0a0 : 0xffffff);
  const tm = VEG.bark(kind === 'acai' ? 0xb8b8a8 : 0xffffff, 'palmbark'), t = mesh(CG.palmTrunk, tm, g, 0, 0, 0); t.scale.set(h * thick, h, h * thick);
  const tx = VEG.palmCurve(1) * h * thick, fm = kind === 'fan' ? VEG.cut('fan', VEG.tex('fan'), col) : VEG.cut('frond', VEG.tex('frond'), col), L = o.len || (kind === 'fan' ? 1.9 : kind === 'acai' ? 2.4 : kind === 'date' ? 3.0 : 3.3), n = o.fronds || (kind === 'date' ? 22 : kind === 'acai' ? 11 : 17);
  for (let i = 0; i < n; i++) { const tier = i % 3, a = i / n * Math.PI * 2 + rand(-0.15, 0.15), f = mesh(CG.frond, fm, g, tx, h - 0.05, 0), pitch = tier === 0 ? rand(-0.95, -0.55) : tier === 1 ? rand(-0.35, -0.05) : rand(0.15, 0.5), s = L * rand(0.85, 1.1) * (tier === 2 ? 0.92 : 1);
    f.rotation.order = 'YXZ'; f.rotation.set(pitch, a, rand(-0.12, 0.12)); f.scale.set(kind === 'fan' ? s * 2.6 : s * 1.15, s, s); }
  const hub = mesh(CG.sphLo, toon(kind === 'acai' ? 0x6a8a4a : 0x7a6a44, {roughness:0.9}), g, tx, h - 0.1, 0); hub.scale.set(0.2 * thick, 0.3, 0.2 * thick);
  if (kind === 'coco' && o.nuts !== 0) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; mesh(CG.sphLo, toon(i % 2 ? 0x6a8a3a : 0x7a5a34, {roughness:0.7}), g, tx + Math.cos(a) * 0.2, h - 0.38, Math.sin(a) * 0.2).scale.set(0.13, 0.16, 0.13); }
  if (kind === 'date') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = mesh(CG.frond, VEG.cut('frond', VEG.tex('frond'), 0xb09a60), g, tx, h - 0.25, 0); f.rotation.order = 'YXZ'; f.rotation.set(rand(0.9, 1.25), a, 0); f.scale.set(1.6, 1.5, 1.5); f.castShadow = false; } // dry skirt
    for (const a of [0.5, 2.6, 4.4]) { const b = mesh(CG.sphLo, toon(0xd8902a, {roughness:0.6}), g, tx + Math.cos(a) * 0.35, h - 0.55, Math.sin(a) * 0.35); b.scale.set(0.16, 0.32, 0.16); } }
  if (kind === 'acai') for (const a of [0.6, 2.9, 4.6]) { const st = mesh(CG.cyl, toon(0x9a8a4a), g, tx + Math.cos(a) * 0.18, h - 0.75, Math.sin(a) * 0.18); st.scale.set(0.02, 0.6, 0.02); for (let k = 0; k < 7; k++) mesh(CG.sphLo, toon(0x3a1a4a, {roughness:0.5}), g, tx + Math.cos(a) * 0.2 + rand(-0.1, 0.1), h - 0.8 - k * 0.08, Math.sin(a) * 0.2 + rand(-0.1, 0.1)).scale.setScalar(0.07); }
  return g;
};
// o: r, color, flowers ([colours]) — low rounded shrub
VEG.bush = (o = {}) => { const g = new THREE.Group(), r = o.r || 1; VEG.crown(g, 0, r * 0.5, 0, r, {flat:true, lobes:o.lobes || 5, color:o.color || 0x9ac88a, mat:o.mat, sprigs:o.sprigs === undefined ? 10 : o.sprigs, dots:o.flowers, dotN:o.dotN || 12, dotSize:0.07}); return g; };
// o: kind ('fern' | 'flowers' | 'ball' | 'palm' | 'shrub'), s (scale), pot (colour), colors
VEG.pot = (o = {}) => { const g = new THREE.Group(), s = o.s || 1, kind = o.kind || 'shrub', pm = VEG.m['pot' + (o.pot || 0)] || (VEG.m['pot' + (o.pot || 0)] = toon(o.pot || 0xb8643a, {roughness:0.85}));
  mesh(CG.pot, pm, g, 0, 0, 0).scale.setScalar(s); mesh(CG.cyl, toon(0x3a2a1c, {roughness:1}), g, 0, 0.68 * s, 0).scale.set(0.43 * s, 0.03, 0.43 * s);
  if (kind === 'fern' || kind === 'palm') { const fm = VEG.cut(kind === 'fern' ? 'fern' : 'frond', VEG.tex(kind === 'fern' ? 'fern' : 'frond'), kind === 'fern' ? 0xffffff : 0xd0e8b8), n = kind === 'fern' ? 11 : 8; for (let i = 0; i < n; i++) { const f = mesh(CG.frond, fm, g, 0, 0.7 * s, 0); f.rotation.order = 'YXZ'; f.rotation.set(i % 2 ? rand(-0.9, -0.5) : rand(-0.4, 0), i / n * 6.283 + rand(-0.2, 0.2), 0); const l = s * (kind === 'fern' ? rand(0.8, 1.1) : rand(1.2, 1.6)); f.scale.set(l * 1.3, l, l); f.castShadow = false; } }
  else if (kind === 'ball') { mesh(CG.cyl, VEG.bark(), g, 0, 1.0 * s, 0).scale.set(0.035 * s, 0.7 * s, 0.035 * s); VEG.crown(g, 0, 1.55 * s, 0, 0.42 * s, {lobes:3, sprigs:6, color:o.color || 0x7aa86a}); }
  else { VEG.crown(g, 0, 0.95 * s, 0, 0.5 * s, {lobes:4, sprigs:8, color:o.color || 0x9ac88a, flat:kind === 'flowers', dots:kind === 'flowers' ? (o.colors || [0xe84a7a, 0xf2c400, 0xffffff, 0xc84ae8]) : null, dotN:14, dotSize:0.06}); }
  return g; };
// blossom / autumn foliage: neutral clustered-petal texture that takes any tint (jacaranda violet, crape-myrtle pink, ginkgo yellow)
VEG.bloom = (color) => { const k = 'bl' + color; if (VEG.m[k]) return VEG.m[k]; const t = VEG.t.bloom || (VEG.t.bloom = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1700; i++) { const l = rand(120, 255) | 0; g.fillStyle = `rgba(${l},${l},${l},${rand(0.5, 1).toFixed(2)})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rand(2, 5.5), rand(1.5, 4), rand(0, 3), 0, 7); g.fill(); } for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(30,40,24,.45)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(1.5, 4), 0, 7); g.fill(); } }));
  const m = texMat(t, 3, 2, {color, roughness:0.88}); m.onBeforeCompile = leafShade; return VEG.m[k] = m; };
// ground plants: a rosette of fern fronds, or of broad banana-like leaves (o.up makes them stand up, o.flower adds a red-orange heliconia spike)
VEG.broadTex = () => VEG.t.broad || (VEG.t.broad = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#3f8a3a'); gr.addColorStop(0.5, '#6ab04e'); gr.addColorStop(1, '#3a8236'); g.fillStyle = gr; g.beginPath(); g.moveTo(64, h - 4); g.bezierCurveTo(4, h * 0.72, 2, h * 0.22, 64, 6); g.bezierCurveTo(126, h * 0.22, 124, h * 0.72, 64, h - 4); g.fill();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const y = rand(60, h - 80), s = Math.random() < 0.5 ? -1 : 1; g.beginPath(); g.moveTo(64 + s * 62, y); g.lineTo(64 + s * rand(18, 34), y + rand(8, 16)); g.lineTo(64 + s * 62, y + rand(5, 9)); g.fill(); } g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(30,70,30,.35)'; g.lineWidth = 1; for (let y = 20; y < h - 10; y += 9) { g.beginPath(); g.moveTo(64, y + 8); g.lineTo(4, y - 6); g.moveTo(64, y + 8); g.lineTo(124, y - 6); g.stroke(); } g.strokeStyle = '#b8d88a'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, h); g.lineTo(64, 8); g.stroke(); }));
VEG.rosette = (o = {}) => { const g = o.into || new THREE.Group(), broad = o.kind === 'broad', n = o.n || (broad ? 5 : 8), L = o.len || 1, fm = broad ? VEG.cut('broad', VEG.broadTex(), o.color || 0xffffff) : VEG.cut('fern', VEG.tex('fern'), o.color || 0xffffff), y = o.y || 0;
  for (let i = 0; i < n; i++) { const f = mesh(CG.frond, fm, g, o.x || 0, y, o.z || 0); f.rotation.order = 'YXZ'; f.rotation.set(o.up ? rand(-1.25, -0.85) : (i % 2 ? rand(-0.75, -0.45) : rand(-0.35, -0.1)), i / n * 6.283 + rand(-0.3, 0.3), rand(-0.15, 0.15)); const l = L * rand(0.8, 1.15); f.scale.set(l * (broad ? 1.5 : 1.3), l, l); f.castShadow = !!o.cast; }
  if (o.flower) { const st = mesh(CG.cyl, toon(0x5a8a3a), g, o.x || 0, y + L * 0.55, o.z || 0); st.scale.set(0.02, L * 1.1, 0.02); st.castShadow = false; for (let k = 0; k < 5; k++) { const b = mesh(CG.sphLo, toon(k % 2 ? 0xf2a010 : 0xd8301a, {roughness:0.6}), g, (o.x || 0) + (k % 2 ? 0.09 : -0.09), y + L * (0.8 + k * 0.09), o.z || 0); b.scale.set(0.11, 0.045, 0.05); b.rotation.z = k % 2 ? 0.5 : -0.5; b.castShadow = false; } }
  return g; };
