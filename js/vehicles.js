'use strict';
/* =====================================================================
   VEÍCULOS — modelos procedurais detalhados: sedã, táxis (Rio / Buenos
   Aires), viatura, SUV, picape cabine dupla, caminhão de toras, ônibus
   urbano / escolar / colectivo, riquixá motorizado (auto), bicicleta e
   patinete elétrico.
   Cada tipo é montado UMA vez: as peças são fundidas numa geometria por
   material e compartilhadas por todas as instâncias. Um carro em movimento
   custa ~14 chamadas de desenho; carros estacionados viram lotes instanciados.
   Texturas procedurais: lataria com vincos de portas, vidros com reflexo
   (mapa de ambiente), faróis/lanternas com lentes e LEDs, grades, placas por
   país, pneus com banda de rodagem, rodas de liga, livrés de ônibus.
   ===================================================================== */
const VX = {T:{}, M:{}, X:{}, env:null, live:[]};
const VFINE = new Set(['seat', 'mirror', 'plate', 'chrome', 'trim', 'under', 'grille', 'grilleB', 'grilleT', 'grilleBus', 'amber', 'liner', 'wheelS', 'alu', 'rubber', 'display', 'basket']); // parts hidden on distant moving vehicles

// ------------------------------------------------------------------ small helpers
const vxM = (k, f) => VX.M[k] || (VX.M[k] = f());
const vxX = (k, w, h, draw) => VX.X[k] || (VX.X[k] = canvasTex(w, h, draw));
const vxClamp = (t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
function vxEnv() { // soft sky / horizon / ground environment for reflections on paint, glass and chrome
  if (VX.env !== null) return VX.env;
  try {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 128); sky.addColorStop(0, '#4a80c4'); sky.addColorStop(0.65, '#a6c4e2'); sky.addColorStop(1, '#eef2f4'); g.fillStyle = sky; g.fillRect(0, 0, 512, 128);
    const s = g.createRadialGradient(150, 46, 0, 150, 46, 70); s.addColorStop(0, 'rgba(255,252,240,1)'); s.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = s; g.fillRect(70, 0, 170, 120);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(Math.random() * 512, 30 + Math.random() * 60, 20 + Math.random() * 40, 5 + Math.random() * 6, 0, 0, 7); g.fill(); }
    for (let x = 0; x < 512; x += 6 + Math.random() * 18) { const h = 4 + Math.random() * 24, l = 125 + Math.random() * 40 | 0; g.fillStyle = `rgb(${l},${l + 6},${l + 14})`; g.fillRect(x, 128 - h, 6 + Math.random() * 16, h); }
    const gr = g.createLinearGradient(0, 128, 0, 256); gr.addColorStop(0, '#6e6a62'); gr.addColorStop(0.08, '#4a4740'); gr.addColorStop(1, '#22211e'); g.fillStyle = gr; g.fillRect(0, 128, 512, 128);
    const hz = g.createLinearGradient(0, 100, 0, 128); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = hz; g.fillRect(0, 100, 512, 26); // bright horizon: the crisp reflection line along car shoulders
    g.fillStyle = 'rgba(20,20,22,.9)'; g.fillRect(0, 127, 512, 3);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(renderer); VX.env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  } catch (e) { VX.env = undefined; }
  return VX.env;
}
function vxStd(o, envI = 1) { const m = stdMat(o); const e = vxEnv(); if (e && envI) { m.envMap = e; m.envMapIntensity = envI; } return m; }
function vxCoat(o, envI = 1.15) { // automotive paint: metallic base coat under a glossy clear coat
  const p = Object.assign({metalness:0.42, roughness:0.34, clearcoat:1, clearcoatRoughness:0.06, reflectivity:0.6}, o);
  if (p.color !== undefined && !(p.color instanceof THREE.Color)) p.color = lin(p.color); if (p.map) p.map.encoding = THREE.sRGBEncoding;
  const m = new THREE.MeshPhysicalMaterial(p), e = vxEnv(); if (e) { m.envMap = e; m.envMapIntensity = envI; } return m;
}
const vxMtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const VG = {box:new THREE.BoxGeometry(1, 1, 1), cyl:new THREE.CylinderGeometry(1, 1, 1, 16), cyl8:new THREE.CylinderGeometry(1, 1, 1, 8), sph:new THREE.SphereGeometry(1, 14, 10), hemi:new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)};
const VRB = {};
function vxRBox(w, h, d, r) { // box with rounded corners (front view) and softened edges — lights, mirrors, seats, roof units
  const k = [w, h, d, r].map(v => v.toFixed(3)).join(); if (VRB[k]) return VRB[k];
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001); const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const bt = Math.min(d * 0.3, r * 0.6, 0.03), g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.002, d - 2 * bt), bevelEnabled:true, bevelThickness:bt, bevelSize:bt * 0.8, bevelSegments:1, curveSegments:3});
  g.translate(0, 0, -(d - 2 * bt) / 2);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
  return VRB[k] = g;
}
// a side-profile shape (x = forward, y = up) extruded across the width: [x,y] points, ['arc',cx,cy,r] wheel arches (over the top), ['q',cx,cy,x,y] curves
function vxShape(def) { const s = new THREE.Shape(); def.forEach((p, i) => { if (p[0] === 'arc') s.absarc(p[1], p[2], p[3], Math.PI, 0, true); else if (p[0] === 'q') s.quadraticCurveTo(p[1], p[2], p[3], p[4]); else if (i === 0) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]); }); return s; }
function vxProf(def, width, bt = 0.06, bs = 0.05, cs = 8, bseg = 2, steps = 1) {
  const d = Math.max(0.005, width - 2 * bt);
  const g = new THREE.ExtrudeGeometry(vxShape(def), {depth:d, steps, bevelEnabled:bt > 0, bevelThickness:bt, bevelSize:bs, bevelSegments:bseg, curveSegments:cs});
  g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); return g; // profile x -> +z (forward), extrusion -> x (width)
}
function vxTumble(g, y0, y1, k) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = clamp((p.getY(i) - y0) / (y1 - y0), 0, 1); p.setX(i, p.getX(i) * (1 - k * t)); } p.needsUpdate = true; }
// convex polygon tools (profile plane) for window outlines
const vxArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
function vxInset(P, d) { if (vxArea(P) < 0) P = P.slice().reverse(); const n = P.length, L = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * d, ny = dx / l * d; L.push([a[0] + nx, a[1] + ny, dx, dy]); }
  const out = []; for (let i = 0; i < n; i++) { const A = L[(i + n - 1) % n], B = L[i], den = A[2] * B[3] - A[3] * B[2]; if (Math.abs(den) < 1e-9) { out.push([B[0], B[1]]); continue; } const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / den; out.push([A[0] + A[2] * t, A[1] + A[3] * t]); }
  return out; }
function vxClip(P, ax, v, keepGreater) { const out = [], ins = p => keepGreater ? p[ax] >= v : p[ax] <= v;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = ins(a), ib = ins(b); if (ia) out.push(a); if (ia !== ib) { const t = (v - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out; }
function vxTriGeo(V) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); const uv = []; V.forEach(v => uv.push(v[2], v[1])); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
function vxFace(V, want) { // orient triangles so their normal points along `want`
  const out = []; for (let i = 0; i < V.length; i += 3) { const a = V[i], b = V[i + 1], c = V[i + 2]; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) out.push(a, c, b); else out.push(a, b, c); }
  return out; }
function vxPanel(P, xOff, tum) { // flat window glass on a side of a (tumbled) cabin
  const tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []), V = [];
  tri.forEach(t => t.forEach(i => { const p = P[i]; V.push([xOff * tum(p[1]), p[1], p[0]]); }));
  return vxTriGeo(vxFace(V, [Math.sign(xOff), 0, 0])); }
function vxQuad(a, b, hw0, hw1, off, e0, e1) { // glass on the cabin wall segment a->b (profile points), inset e0/e1 along it, lifted off the surface
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = uy, ny = -ux;
  const A = [a[0] + ux * e0 + nx * off, a[1] + uy * e0 + ny * off], Bp = [b[0] - ux * e1 + nx * off, b[1] - uy * e1 + ny * off];
  const p = [[-hw0, A[1], A[0]], [hw0, A[1], A[0]], [hw1, Bp[1], Bp[0]], [-hw1, Bp[1], Bp[0]]];
  return vxTriGeo(vxFace([p[0], p[1], p[2], p[0], p[2], p[3]], [0, ny, nx])); }
const vxEdgeX = (pts, y, front) => { let best = front ? -99 : 99; const P = pts.filter(p => typeof p[0] === 'number');
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue; const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); best = front ? Math.max(best, x) : Math.min(best, x); }
  return best; };

// ------------------------------------------------------------------ geometry builder: parts are fused into one geometry per material key
function VB() {
  const parts = [];
  const B = {
    parts,
    add(geo, mat, m) { parts.push({geo, mat, m:m || new THREE.Matrix4()}); return B; },
    box(mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return B.add(VG.box, mat, vxMtx(x, y, z, rx, ry, rz, sx, sy, sz)); },
    rbox(mat, x, y, z, w, h, d, r, rx = 0, ry = 0, rz = 0) { return VX.lod ? B.box(mat, x, y, z, w, h, d, rx, ry, rz) : B.add(vxRBox(w, h, d, r), mat, vxMtx(x, y, z, rx, ry, rz)); },
    cyl(mat, x, y, z, r, h, rx = 0, ry = 0, rz = 0, lo) { return B.add(lo ? VG.cyl8 : VG.cyl, mat, vxMtx(x, y, z, rx, ry, rz, r, h, r)); },
    sph(mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return B.add(VG.sph, mat, vxMtx(x, y, z, rx, ry, rz, sx, sy, sz)); },
    tube(mat, a, b, r, lo = true) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), l = d.length();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return B.add(lo ? VG.cyl8 : VG.cyl, mat, new THREE.Matrix4().compose(A.add(Bv).multiplyScalar(0.5), q, new THREE.Vector3(r, l, r))); },
    sym(fn) { fn(1); fn(-1); return B; },
    build() { return vxMerge(parts); },
  };
  return B;
}
function vxSmooth(g, cosT = 0.5) {
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), fn = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.set(p.getX(i + 1) - p.getX(i), p.getY(i + 1) - p.getY(i), p.getZ(i + 1) - p.getZ(i)); b.set(p.getX(i + 2) - p.getX(i), p.getY(i + 2) - p.getY(i), p.getZ(i + 2) - p.getZ(i)); v.crossVectors(a, b); const ar = v.length() || 1e-9; v.multiplyScalar(1 / ar); fn.push([v.x, v.y, v.z, ar]);
    for (let k = 0; k < 3; k++) { const key = Math.round(p.getX(i + k) * 500) + ',' + Math.round(p.getY(i + k) * 500) + ',' + Math.round(p.getZ(i + k) * 500); (map.get(key) || map.set(key, []).get(key)).push(i / 3); } }
  for (let i = 0; i < p.count; i++) { const f = fn[i / 3 | 0], key = Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500); let x = 0, y = 0, z = 0;
    for (const j of map.get(key)) { const o = fn[j]; if (o[0] * f[0] + o[1] * f[1] + o[2] * f[2] > cosT) { x += o[0] * o[3]; y += o[1] * o[3]; z += o[2] * o[3]; } }
    const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
  n.needsUpdate = true; return g;
}
function vxSubdiv(g, maxL, inZone) { // split long triangles (by their longest edge) where a deformation will bend them
  const A = g.attributes, keys = Object.keys(A).filter(k => A[k].itemSize), src = keys.map(k => A[k].array), sz = keys.map(k => A[k].itemSize), out = keys.map(() => []), pi = keys.indexOf('position');
  const vtx = (i) => keys.map((k, j) => Array.from(src[j].subarray(i * sz[j], i * sz[j] + sz[j]))), mid = (a, b) => a.map((v, j) => v.map((x, c) => (x + b[j][c]) / 2));
  const d2 = (a, b) => (a[pi][0] - b[pi][0]) ** 2; // only spans across the width matter: the bend runs side to side
  const n = A.position.count; let changed = false;
  for (let i = 0; i < n; i += 3) { const st = [[vtx(i), vtx(i + 1), vtx(i + 2), 0]];
    while (st.length) { const [a, b, c, dep] = st.pop(); const l0 = d2(a, b), l1 = d2(b, c), l2 = d2(c, a), m = Math.max(l0, l1, l2);
      if (dep < 5 && m > maxL * maxL && (inZone(a[pi][2]) || inZone(b[pi][2]) || inZone(c[pi][2]))) { changed = true;
        if (m === l0) { const e = mid(a, b); st.push([a, e, c, dep + 1], [e, b, c, dep + 1]); } else if (m === l1) { const e = mid(b, c); st.push([a, b, e, dep + 1], [a, e, c, dep + 1]); } else { const e = mid(c, a); st.push([a, b, e, dep + 1], [e, b, c, dep + 1]); } continue; }
      for (const v of [a, b, c]) v.forEach((arr, j) => { for (const x of arr) out[j].push(x); }); } }
  if (!changed) return g;
  const o = new THREE.BufferGeometry(); keys.forEach((k, j) => o.setAttribute(k, new THREE.Float32BufferAttribute(out[j], sz[j]))); g.dispose(); return o;
}
function vxMerge(parts) {
  const B = {}, n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const pt of parts) {
    const g = pt.geo.index ? pt.geo.toNonIndexed() : pt.geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(pt.m);
    const pa = g.attributes.position.array, na = g.attributes.normal.array, ua = g.attributes.uv ? g.attributes.uv.array : null, ca = g.attributes.color ? g.attributes.color.array : null, cnt = g.attributes.position.count;
    const groups = g.groups.length ? g.groups : [{start:0, count:cnt, materialIndex:0}];
    for (const gr of groups) for (let i = gr.start; i + 2 < gr.start + gr.count; i += 3) {
      let key = pt.mat;
      if (typeof key === 'function') { e1.set(pa[i * 3 + 3] - pa[i * 3], pa[i * 3 + 4] - pa[i * 3 + 1], pa[i * 3 + 5] - pa[i * 3 + 2]); e2.set(pa[i * 3 + 6] - pa[i * 3], pa[i * 3 + 7] - pa[i * 3 + 1], pa[i * 3 + 8] - pa[i * 3 + 2]); n.crossVectors(e1, e2).normalize(); key = key(gr.materialIndex, n, pa[i * 3 + 1]); }
      else if (Array.isArray(key)) key = key[gr.materialIndex];
      if (!key) continue;
      const b = B[key] || (B[key] = {p:[], n:[], u:[], c:[]});
      for (let k = i; k < i + 3; k++) { b.p.push(pa[k * 3], pa[k * 3 + 1], pa[k * 3 + 2]); b.n.push(na[k * 3], na[k * 3 + 1], na[k * 3 + 2]); b.u.push(ua ? ua[k * 2] : 0, ua ? ua[k * 2 + 1] : 0); b.c.push(ca ? ca[k * 3] : 1, ca ? ca[k * 3 + 1] : 1, ca ? ca[k * 3 + 2] : 1); }
    }
    g.dispose();
  }
  const out = {};
  for (const k in B) { const b = B[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    if (b.c.some(v => v !== 1)) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); if (k === 'paint' || k === 'p2' || k === 'sideR' || k === 'sideL' || k === 'canvas') vxSmooth(g, 0.42); g.computeBoundingSphere(); out[k] = g; }
  return out;
}
const vxColorGeo = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(hex).convertSRGBToLinear(), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(c.r, c.g, c.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };

// ------------------------------------------------------------------ textures
function vxSeams(key, L, H, o) { // side panels: door cut lines, handle recesses, shoulder crease, darker rocker — white, tinted by the paint colour
  return vxX('seam' + key, 1024, 256, (g) => { g.scale(2, 2); const w = 512, h = 128;
    const X = x => (x / L + 0.5) * w, Y = y => (1 - y / H) * h;
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    if (o.crease) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(X(o.crease[0]), Y(o.crease[2]) - 1, X(o.crease[1]) - X(o.crease[0]), 2); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(X(o.crease[0]), Y(o.crease[2]) + 1, X(o.crease[1]) - X(o.crease[0]), 3); }
    if (o.rocker) { const r = g.createLinearGradient(0, Y(o.rocker), 0, h); r.addColorStop(0, 'rgba(0,0,0,.05)'); r.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = r; g.fillRect(0, Y(o.rocker), w, h - Y(o.rocker)); }
    g.strokeStyle = 'rgba(20,20,20,.75)'; g.lineWidth = 1.1;
    (o.doors || []).forEach(([x, y0, y1]) => { g.beginPath(); g.moveTo(X(x), Y(y0)); g.lineTo(X(x), Y(y1)); g.stroke(); // panel gap: dark shadow line with a lit edge beside it
      g.save(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(X(x) + 1.1, Y(y0)); g.lineTo(X(x) + 1.1, Y(y1)); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X(x) - 1.8, Y(y0)); g.lineTo(X(x) - 1.8, Y(y1)); g.stroke(); g.restore(); });
    (o.lines || []).forEach(([x0, y0, x1, y1]) => { g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); });
    (o.handles || []).forEach(([x, y]) => { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(X(x), Y(y) + 3, 11, 4, 0, 0, 7); g.fill(); });
    if (o.fuel) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(X(o.fuel[0]), Y(o.fuel[1]), 6, 0, 7); g.stroke(); }
    if (o.mud) for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = h - Math.pow(Math.random(), 2.2) * h * 0.6; g.fillStyle = `rgba(${110 + Math.random() * 40 | 0},${80 + Math.random() * 30 | 0},${50 + Math.random() * 20 | 0},${0.15 + Math.random() * 0.35})`; g.beginPath(); g.arc(x, y, 1 + Math.random() * 5, 0, 7); g.fill(); }
    if (o.belt) { const yb = Y(o.belt); const hl = g.createLinearGradient(0, yb, 0, yb + 9); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(0.25, 'rgba(255,255,255,.12)'); hl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hl; g.fillRect(X(-L / 2 + 0.25), yb, X(L / 2 - 0.25) - X(-L / 2 + 0.25), 9); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.025})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } // faint orange-peel / flake
    if (o.draw) o.draw(g, X, Y, w, h);
  });
}
function vxSideTex(key, L, H, o) { const t = vxSeams(key, L, H, o); if (!t._mapped) { vxClamp(t); t.repeat.set(1 / L, 1 / H); t.offset.set(0.5, 0); t._mapped = 1; } return t; }
function vxLamp(kind) { // light clusters: lens texture + emissive pattern
  const draw = (em) => (g, w, h) => {
    if (kind === 'head') {
      if (!em) { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#d8dde2'); b.addColorStop(0.5, '#6a7078'); b.addColorStop(1, '#2a2e33'); g.fillStyle = b; g.fillRect(0, 0, w, h); }
      else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      for (const cx of [w * 0.3, w * 0.66]) { const r = h * 0.3; const gr = g.createRadialGradient(cx - r * 0.3, h * 0.45 - r * 0.3, 1, cx, h * 0.45, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, em ? '#fff6dc' : '#e8eef4'); gr.addColorStop(1, em ? '#806a40' : '#58606a'); g.fillStyle = gr; g.beginPath(); g.arc(cx, h * 0.45, r, 0, 7); g.fill(); }
      g.fillStyle = em ? '#ffffff' : '#f4f8ff'; g.fillRect(w * 0.08, h * 0.84, w * 0.84, h * 0.08);
    } else if (kind === 'tail') {
      g.fillStyle = em ? '#200000' : '#5a0606'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { g.fillStyle = em ? '#ff2a1a' : '#b81010'; g.fillRect(w * 0.06, h * (0.12 + i * 0.2), w * 0.62, h * 0.1); }
      g.fillStyle = em ? '#3a2000' : '#d07010'; g.fillRect(w * 0.74, h * 0.12, w * 0.2, h * 0.76); // amber indicator section (lit only when blinking)
      if (!em) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, h * 0.05, w, h * 0.06); }
    } else if (kind === 'amber') { g.fillStyle = em ? '#ff9a10' : '#e88a10'; g.fillRect(0, 0, w, h); }
  };
  return [vxX('lamp' + kind, 128, 64, draw(false)), vxX('lampE' + kind, 128, 64, draw(true))];
}
function vxGrille(kind) {
  return vxX('grille' + kind, 256, 64, (g, w, h) => {
    g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h);
    if (kind === 'mesh') { for (let y = 0; y < h; y += 7) for (let x = (y / 7 % 2) * 6; x < w; x += 12) { g.fillStyle = '#2a2d31'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 4); } g.closePath(); g.fill(); } }
    else if (kind === 'bars') { for (let y = 6; y < h - 4; y += 9) { const gr = g.createLinearGradient(0, y, 0, y + 5); gr.addColorStop(0, '#f2f4f6'); gr.addColorStop(1, '#6a7078'); g.fillStyle = gr; g.fillRect(6, y, w - 12, 4); } }
    else if (kind === 'truck') { for (let x = 10; x < w - 8; x += 16) { const gr = g.createLinearGradient(x, 0, x + 10, 0); gr.addColorStop(0, '#d8dce0'); gr.addColorStop(1, '#5a6068'); g.fillStyle = gr; g.fillRect(x, 6, 9, h - 12); } }
    else if (kind === 'bus') { for (let y = 4; y < h; y += 6) { g.fillStyle = '#1e2124'; g.fillRect(4, y, w - 8, 3); } }
    g.strokeStyle = kind === 'mesh' ? '#c8ccd0' : '#e8ecef'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  });
}
const VPLATE = {};
function vxPlate(region, i, commercial) {
  const k = region + i + (commercial ? 'c' : ''); if (VPLATE[k]) return VPLATE[k];
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ', D = '0123456789', r = (s) => s[Math.random() * s.length | 0], txt = (f) => f.replace(/L/g, () => r(L)).replace(/N/g, () => r(D));
  const t = canvasTex(256, 64, (g, w, h) => {
    const font = (s, px, c, y, fam = 'Arial Black, Arial, sans-serif') => { g.fillStyle = c; g.font = `bold ${px}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, w / 2, y); };
    g.fillStyle = commercial ? '#f4c800' : '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    if (region === 'rio' || region === 'amazon' || region === 'ba') {
      g.fillStyle = '#1d3f9a'; g.fillRect(3, 3, w - 6, 14); g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(region === 'ba' ? 'REPÚBLICA ARGENTINA' : 'BRASIL', w / 2, 10.5);
      g.fillStyle = region === 'ba' ? '#7ab8e8' : '#1d9a3a'; g.fillRect(w - 26, 6, 16, 9); font(region === 'ba' ? txt('LL NNN LL') : txt('LLLNLNN'), 34, commercial ? '#c81e1e' : '#111', 41, 'Arial, sans-serif');
    } else if (region === 'houston') {
      font('TEXAS', 14, '#b8202a', 11, 'Georgia, serif'); g.fillStyle = '#1d3f7a'; g.font = '12px Arial'; g.fillText('★', 22, 34); font(txt('LLL-NNNN'), 30, '#111', 38, 'Arial, sans-serif'); g.font = '8px Arial'; g.fillStyle = '#555'; g.fillText('THE LONE STAR STATE', w / 2, 57);
    } else if (region === 'delhi') {
      g.fillStyle = '#1d3f9a'; g.fillRect(3, 3, 22, h - 6); g.fillStyle = '#fff'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText('IND', 14, h - 12); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.arc(14, 20, 6, 0, 7); g.stroke();
      g.fillStyle = '#111'; g.font = 'bold 26px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt('DL NL LL NNNN').replace(/^.../, 'DL '), w / 2 + 12, h / 2 + 1);
    } else if (region === 'china') {
      g.fillStyle = '#123a9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.strokeRect(4, 4, w - 8, h - 8); font('京A·' + txt('NNNNN'), 32, '#fff', h / 2 + 1, 'sans-serif');
    } else if (region === 'geneva') {
      font('GE ' + txt('NNN NNN'), 30, '#111', h / 2 + 2, 'Arial, sans-serif'); g.fillStyle = '#d6001c'; g.fillRect(8, 22, 18, 20); g.fillStyle = '#fff'; g.fillRect(15, 25, 4, 14); g.fillRect(10, 30, 14, 4);
    } else { // EU (Paris, Seville, …)
      g.fillStyle = '#1d3f9a'; g.fillRect(3, 3, 24, h - 6); g.fillStyle = '#f2c400'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; g.fillRect(15 + Math.cos(a) * 7 - 1, 20 + Math.sin(a) * 7 - 1, 2, 2); }
      g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(region === 'seville' ? 'E' : 'F', 15, 46);
      if (region !== 'seville') { g.fillStyle = '#1d3f9a'; g.fillRect(w - 27, 3, 24, h - 6); g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.fillText('75', w - 15, 46); }
      font(region === 'seville' ? txt('NNNN LLL') : txt('LL-NNN-LL'), 30, '#111', h / 2 + 1, 'Arial, sans-serif');
    }
  });
  return VPLATE[k] = t;
}
function vxWheelTex(style) { // atlas: left half = tyre (sidewall + tread lugs), right half = wheel face; + metal/roughness map
  const draw = (mr) => (g, w, h) => {
    const T = (col, rough, metal) => mr ? `rgb(0,${rough * 255 | 0},${metal * 255 | 0})` : col;
    // tyre band (v: 0..1 across the profile; tread in the middle third)
    g.fillStyle = T('#1c1c1d', 0.92, 0); g.fillRect(0, 0, 256, h);
    if (!mr) { g.fillStyle = '#2a2a2b'; g.fillRect(0, h * 0.06, 256, h * 0.05); g.fillRect(0, h * 0.89, 256, h * 0.05); g.fillStyle = 'rgba(160,160,160,.35)'; g.font = 'bold 9px Arial'; for (let x = 6; x < 256; x += 64) { g.fillText('ROAD·GRIP', x, h * 0.09 + 3); g.fillText('225/45 R17', x + 20, h * 0.92 + 3); } }
    const t0 = h * (3 / 9), t1 = h * (6 / 9), lug = style === 'chrome' || style === 'steel' || style === 'steelAT' ? 1 : 0;
    g.fillStyle = T('#262627', 0.9, 0); g.fillRect(0, t0, 256, t1 - t0);
    if (!mr) for (let i = 0; i < 24; i++) { const x = i * 256 / 24; g.fillStyle = '#0e0e0f';
      if (lug) { g.fillRect(x, t0, 4, (t1 - t0) * 0.45); g.fillRect(x + 5, t0 + (t1 - t0) * 0.55, 4, (t1 - t0) * 0.45); g.fillRect(x, t0 + (t1 - t0) * 0.47, 10, 2); }
      else { g.fillRect(x, t0 + (t1 - t0) * 0.3, 256 / 24, 2); g.fillRect(x, t0 + (t1 - t0) * 0.68, 256 / 24, 2); g.save(); g.translate(x, t0); g.rotate(0.5); g.fillRect(0, 0, 2, (t1 - t0) * 0.36); g.restore(); } }
    // wheel face (right half): circle inscribed in 256x256
    const cx = 384, cy = h / 2, R = h / 2 - 2;
    const metal = style === 'steel' || style === 'steelAT' ? (style === 'steelAT' ? '#2a2c2e' : '#3a3d40') : style === 'alloy6' ? '#4a4f55' : style === 'bus' ? '#c8ccd0' : style === 'chrome' ? '#e8ecf0' : '#c8ccd2';
    g.fillStyle = T('#141414', 0.7, 0.2); g.fillRect(256, 0, 256, h); // dark depth behind the spokes
    if (!mr) { g.fillStyle = '#5a5c60'; g.beginPath(); g.arc(cx, cy, R * 0.72, 0, 7); g.fill(); g.fillStyle = '#3a3c40'; g.beginPath(); g.arc(cx, cy, R * 0.6, 0, 7); g.fill(); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28; g.fillStyle = '#2a2b2d'; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5, 2.2, 0, 7); g.fill(); }
      g.fillStyle = style === 'alloy5' ? '#b81e1e' : '#555'; g.fillRect(cx + R * 0.38, cy - R * 0.28, R * 0.2, R * 0.56); } // brake disc + caliper
    const ring = (r0, r1, col, rough, met) => { g.fillStyle = T(col, rough, met); g.beginPath(); g.arc(cx, cy, r1, 0, 7); g.arc(cx, cy, r0, 0, 7, true); g.fill(); };
    ring(R * 0.86, R, metal, 0.25, 0.9); if (!mr) { ring(R * 0.97, R, '#f6f8fa', 0.2, 1); ring(R * 0.84, R * 0.87, '#6a6e72', 0.4, 0.8); }
    if (style === 'aero') {   // EV aero wheel: a flat grey cover with ten curved turbine slots, a bright machined lip and a centre badge
      ring(R * 0.25, R * 0.86, '#4a4e54', 0.3, 0.75);
      if (!mr) { const gr = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R * 0.9); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, 7); g.fill(); }
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; g.fillStyle = T('#121315', 0.7, 0.2); g.beginPath();
        for (let u = 0; u <= 8; u++) { const r = R * (0.42 + 0.4 * u / 8), b = a + 0.5 * u / 8; g.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); }
        for (let u = 8; u >= 0; u--) { const r = R * (0.42 + 0.4 * u / 8), b = a + 0.5 * u / 8 + 0.16 + 0.06 * u / 8; g.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); }
        g.closePath(); g.fill();
        if (!mr) { g.strokeStyle = 'rgba(230,234,238,.55)'; g.lineWidth = 1.2; g.beginPath(); for (let u = 0; u <= 8; u++) { const r = R * (0.42 + 0.4 * u / 8), b = a + 0.5 * u / 8 - 0.02; g.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); } g.stroke(); } }
      ring(R * 0.86, R, '#d6dade', 0.18, 1); if (!mr) { ring(R * 0.96, R, '#f6f8fa', 0.15, 1); ring(R * 0.84, R * 0.87, '#2a2c30', 0.5, 0.5); }
      g.fillStyle = T('#2a2d31', 0.3, 0.8); g.beginPath(); g.arc(cx, cy, R * 0.25, 0, 7); g.fill();
      if (!mr) { g.strokeStyle = '#9aa0a6'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * 0.25, 0, 7); g.stroke(); g.fillStyle = '#d8dce0'; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, 7); g.fill(); g.fillStyle = '#2a7ad8'; g.font = `bold ${R * 0.14 | 0}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('E', cx, cy + 1); }
      return; }
    const spokes = style === 'alloy5' ? 5 : style === 'alloy6' || style === 'chrome' ? 6 : style === 'bus' ? 0 : 0;
    if (spokes) for (let k = 0; k < spokes; k++) { const a = k / spokes * 6.28 - Math.PI / 2, wd = style === 'chrome' ? 0.2 : 0.26; g.fillStyle = T(metal, 0.25, 0.9); g.beginPath();
      g.moveTo(cx + Math.cos(a - wd) * R * 0.3, cy + Math.sin(a - wd) * R * 0.3); g.lineTo(cx + Math.cos(a - wd * 0.42) * R * 0.88, cy + Math.sin(a - wd * 0.42) * R * 0.88); g.lineTo(cx + Math.cos(a + wd * 0.42) * R * 0.88, cy + Math.sin(a + wd * 0.42) * R * 0.88); g.lineTo(cx + Math.cos(a + wd) * R * 0.3, cy + Math.sin(a + wd) * R * 0.3); g.fill();
      if (!mr) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.34, cy + Math.sin(a) * R * 0.34); g.lineTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84); g.stroke(); } }
    else { ring(R * 0.3, R * 0.86, metal, 0.35, 0.85); // steel / bus wheel: dished disc with holes
      if (!mr) for (let k = 0; k < (style === 'bus' ? 10 : 8); k++) { const a = k / (style === 'bus' ? 10 : 8) * 6.28; g.fillStyle = '#121212'; g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6, R * 0.09, R * 0.13, a, 0, 7); g.fill(); }
      if (!mr) { ring(R * 0.7, R * 0.73, 'rgba(255,255,255,.3)', 0.3, 0.8); } }
    g.fillStyle = T(style === 'steelAT' ? '#2a2c2e' : '#d8dce0', 0.25, 0.95); g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.fill();
    if (!mr) { for (let k = 0; k < (style === 'bus' ? 10 : 5); k++) { const a = k / (style === 'bus' ? 10 : 5) * 6.28; g.fillStyle = '#8a8e92'; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2, R * 0.035, 0, 7); g.fill(); }
      g.fillStyle = style === 'bus' ? '#9aa0a6' : '#2a2c30'; g.beginPath(); g.arc(cx, cy, R * 0.11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(cx - R * 0.03, cy - R * 0.03, R * 0.04, 0, 7); g.fill(); }
  };
  return [vxX('wheel' + style, 512, 256, draw(false)), vxX('wheelMR' + style, 512, 256, draw(true))];
}
const VWG = {};
function vxWheelGeo(r, w, kind) { // tyre (lathe, rounded shoulders) + recessed wheel face, one geometry with atlas UVs
  const k = [r, w, kind].join(); if (VWG[k]) return VWG[k];
  const ri = r * (kind === 'auto' ? 0.55 : 0.66), segs = kind === 'lo' ? 12 : 18, hw = w / 2;
  const prof = [[ri, -hw], [r - 0.045, -hw], [r - 0.012, -hw + 0.012], [r, -hw + 0.045], [r, -hw * 0.3], [r, hw * 0.3], [r, hw - 0.045], [r - 0.012, hw - 0.012], [r - 0.045, hw], [ri, hw]];
  const tyre = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), segs); tyre.rotateZ(Math.PI / 2);
  { const uv = tyre.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i)); }
  const face = new THREE.CylinderGeometry(ri + 0.004, ri + 0.004, w * 0.78, segs); face.rotateZ(Math.PI / 2);
  { const g = face.toNonIndexed(), uv = g.attributes.uv; for (const gr of g.groups) for (let i = gr.start; i < gr.start + gr.count; i++) { if (gr.materialIndex === 0) uv.setXY(i, 0.02, 0.02); else uv.setXY(i, 0.5 + uv.getX(i) * 0.5, uv.getY(i)); } g.clearGroups(); face.dispose(); VWG[k] = vxMerge([{geo:tyre, mat:'w', m:new THREE.Matrix4()}, {geo:g, mat:'w', m:new THREE.Matrix4()}]).w; }
  return VWG[k];
}
function vxBikeWheelGeo(R, tube, spokes) { // bicycle / scooter wheel: tyre torus, rim, spokes, hub — vertex coloured, one draw call
  const k = 'bw' + [R, tube, spokes].join(); if (VWG[k]) return VWG[k];
  const P = [], tor = (rr, t, col, seg) => { const g = new THREE.TorusGeometry(rr, t, 6, seg); g.rotateY(Math.PI / 2); P.push({geo:vxColorGeo(g, col), mat:'w', m:new THREE.Matrix4()}); };
  tor(R - tube, tube, 0x1a1a1a, 28); tor(R - tube * 2.3, tube * 0.45, 0xb8bcc0, 24);
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, g = vxColorGeo(VG.cyl8, 0xc8ccd0); P.push({geo:g, mat:'w', m:vxMtx(i % 2 ? 0.012 : -0.012, Math.cos(a) * (R - tube * 2.3) / 2, Math.sin(a) * (R - tube * 2.3) / 2, a, 0, 0, 0.0025, R - tube * 2.3, 0.0025)}); }
  { const g = vxColorGeo(VG.cyl, 0x9a9ea2); P.push({geo:g, mat:'w', m:vxMtx(0, 0, 0, 0, 0, Math.PI / 2, Math.max(0.025, R * 0.09), 0.08, Math.max(0.025, R * 0.09))}); }
  return VWG[k] = vxMerge(P).w;
}

// ------------------------------------------------------------------ materials
function vxPaint(color) { return vxM('paint' + color, () => vxCoat({color})); }
function vxResolve(key, C) {
  const T = C.tpl;
  if (key === 'paint') return vxPaint(C.color);
  if (key === 'p2') return vxPaint(C.color2);
  if (key === 'sideR' || key === 'sideL') { if (T.livery && T.livery !== 'car') return vxLivery(C, key === 'sideL' ? 'L' : 'R'); return vxM('side' + T.model + C.color, () => vxCoat({color:C.color, map:vxSideTex(T.model, T.L, T.H, T.seams)})); }
  if (key === 'plate') return vxM('plate' + C.region + C.plateV + (C.vo.commercial ? 'c' : ''), () => stdMat({map:vxPlate(C.region, C.plateV, C.vo.commercial), roughness:0.45, metalness:0.1}));
  if (key.startsWith('c:')) return vxM(key, () => vxStd({color:parseInt(key.slice(2), 16), roughness:0.5, metalness:0.15}, 0.5));
  if (key.startsWith('wheel:')) return vxM(key, () => { const [map, mr] = vxWheelTex(key.slice(6)); return vxStd({map, roughnessMap:mr, metalnessMap:mr, roughness:1, metalness:1}, 1.1); });
  if (key.startsWith('sign:')) return vxM(key, () => { const [txt, bg, fg] = key.slice(5).split('|'); const t = canvasTex(512, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); const px = Math.min(46, 470 / (txt.length * 0.66)); g.fillStyle = fg; g.font = `bold ${px | 0}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); if (bg === '#111111') { g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); } }); return stdMat({map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.6, roughness:0.4}); });
  return vxM(key, () => {
    switch (key) {
      case 'glass': return vxStd({color:0x0c141c, metalness:0.1, roughness:0.04, transparent:true, opacity:0.86}, 1.7);
      case 'glassF': return vxStd({color:0x16222c, metalness:0.1, roughness:0.03, transparent:true, opacity:0.72}, 1.6);
      case 'glassL': return vxStd({color:0x2a3a44, metalness:0.1, roughness:0.05, transparent:true, opacity:0.55}, 1.4);
      case 'chrome': return vxStd({color:0xe8ebee, metalness:1, roughness:0.12}, 1.3);
      case 'alu': return vxStd({color:0xb8bcc2, metalness:0.85, roughness:0.35}, 1);
      case 'trim': return vxStd({color:0x141516, metalness:0.05, roughness:0.62}, 0.35);
      case 'rubber': return stdMat({color:0x0d0d0e, roughness:0.95});
      case 'under': return stdMat({color:0x18191a, roughness:0.9});
      case 'seat': return stdMat({color:0x2a2b2e, roughness:0.85});
      case 'mirror': return vxStd({color:0x9aa8b4, metalness:1, roughness:0.05}, 1.5);
      case 'head': { const [m, e] = vxLamp('head'); return vxStd({map:m, emissive:0xffffff, emissiveMap:e, emissiveIntensity:0.75, roughness:0.15, metalness:0.4}, 1.2); }
      case 'tail': { const [m, e] = vxLamp('tail'); return vxStd({map:m, emissive:0xffffff, emissiveMap:e, emissiveIntensity:0.45, roughness:0.2, metalness:0.1}, 1); }
      case 'amber': { const [m] = vxLamp('amber'); return vxStd({map:m, roughness:0.2}, 1); }
      case 'amberOn': return stdMat({color:0xffb020, emissive:0xff9a10, emissiveIntensity:2.6, roughness:0.3});
      case 'redOn': return stdMat({color:0xff3020, emissive:0xff2010, emissiveIntensity:1.8, roughness:0.3});
      case 'blueOn': return stdMat({color:0x3060ff, emissive:0x2050ff, emissiveIntensity:1.8, roughness:0.3});
      case 'grille': return vxStd({map:vxGrille('mesh'), roughness:0.4, metalness:0.6}, 0.8);
      case 'grilleB': return vxStd({map:vxGrille('bars'), roughness:0.3, metalness:0.8}, 1);
      case 'grilleT': return vxStd({map:vxGrille('truck'), roughness:0.3, metalness:0.8}, 1);
      case 'grilleBus': return vxStd({map:vxGrille('bus'), roughness:0.6, metalness:0.3}, 0.5);
      case 'liner': return stdMat({map:vxX('liner', 128, 128, (g, w, h) => { g.fillStyle = '#1e1f21'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = '#2c2d30'; g.fillRect(x, 0, 6, h); g.fillStyle = '#111'; g.fillRect(x + 6, 0, 2, h); } noiseOverlay(g, w, h, 0.12, 1); }), roughness:0.95});
      case 'wood': return stdMat({map:vxX('truckwood', 256, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(28,${30 + Math.random() * 15}%,${28 + Math.random() * 12}%)`; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 15, w, 1); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(60,35,15,.3)'; g.fillRect(Math.random() * w, y + Math.random() * 14, Math.random() * 60, 1); } } }), roughness:0.92});
      case 'bark': return stdMat({map:getTex('bark'), color:0xb8a080, roughness:0.95});
      case 'endgrain': return stdMat({map:vxX('endgrain', 128, 128, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); for (let r = 4; r < 64; r += 3 + Math.random() * 3) { g.strokeStyle = `rgba(120,80,40,${0.25 + Math.random() * 0.3})`; g.lineWidth = 1 + Math.random(); g.beginPath(); g.arc(64 + Math.random() * 3, 64 + Math.random() * 3, r, 0, 7); g.stroke(); } g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.arc(64, 64, 57, 0, 7, true); g.fill(); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(70,40,20,.45)'; g.beginPath(); g.moveTo(64, 64); const a = Math.random() * 6.28; g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.stroke(); } }), roughness:0.9});
      case 'grip': return stdMat({map:vxX('griptape', 64, 256, (g, w, h) => { g.fillStyle = '#18191a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.35, 1); }), roughness:1});
      case 'canvas': return stdMat({map:vxX('canvasR', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.04)'; g.fillRect(0, y, w, 1); } }), color:0xf2c400, roughness:0.85});
      case 'basket': return stdMat({map:vxX('basket', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; for (let x = 0; x <= w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }), transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.6, metalness:0.5});
      case 'display': return stdMat({color:0x0a1a20, emissive:0x40d0ff, emissiveIntensity:0.6, roughness:0.2});
      case 'wv': return vxStd({vertexColors:true, roughness:0.45, metalness:0.55}, 0.8);
      case 'misc': return vxStd({vertexColors:true, roughness:0.5, metalness:0.25}, 0.6);
    }
    return vxStd({color:0xff00ff});
  });
}
// bus liveries (full colour, one texture per side so lettering reads correctly and doors are only on the kerb side)
function vxLivery(C, side) {
  const T = C.tpl, vo = C.vo, st = T.livery, key = ['liv', st, side, C.color, vo.stripe, vo.band, vo.sign, vo.brand, C.region].join('|');
  return vxM(key, () => {
    const L = T.L, H = T.H, doorsSide = C.region === 'delhi' ? 'L' : 'R';
    const t = canvasTex(1024, 256, (g, w, h) => {
      const X = x => (x / L + 0.5) * w, Y = y => (1 - y / H) * h, hex = c => '#' + new THREE.Color(c).getHexString();
      const base = hex(C.color), stripe = hex(vo.stripe !== undefined ? vo.stripe : st === 'school' ? 0x111111 : 0xd8451c), band = hex(vo.band !== undefined ? vo.band : st === 'school' ? 0x111111 : 0xffffff);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const shade = g.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, 'rgba(255,255,255,.12)'); shade.addColorStop(0.6, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = shade; g.fillRect(0, 0, w, h);
      const text = (s, x, y, px, col, font = 'Arial Black, Arial, sans-serif', italic) => { g.save(); g.translate(X(x), Y(y)); if (side === 'L') g.scale(-1, 1); g.fillStyle = col; g.font = `${italic ? 'italic ' : ''}bold ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
      // stripes
      if (st === 'school') { for (const y of [0.62, 1.05, 1.38]) { g.fillStyle = '#111'; g.fillRect(0, Y(y + 0.05), w, Y(y) - Y(y + 0.05)); } }
      else if (st === 'colectivo') { [0xc81e2a, 0xf2c400, 0x1d7a3a, 0x1d5fa8].forEach((c, i) => { g.fillStyle = hex(c); g.fillRect(0, Y(1.05 - i * 0.1), w, Y(0) - Y(0.08)); }); g.fillStyle = '#f2f2ee'; g.fillRect(0, Y(0.62), w, Y(0.45) - Y(0.62)); }
      else { g.fillStyle = band; g.fillRect(0, Y(1.12), w, Y(0.98) - Y(1.12)); g.fillStyle = stripe; g.fillRect(0, Y(0.98), w, Y(0.84) - Y(0.98)); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, Y(0.5), w, Y(0.38) - Y(0.5)); }
      // windows: dark glass with reflections, black frames, a few passengers
      const wy0 = 1.18, wy1 = 2.72, doors = side === doorsSide ? T.doors : [];
      const inDoor = (x) => doors.some(([a, b]) => x > a - 0.05 && x < b + 0.05);
      g.fillStyle = '#0b0d0f'; g.fillRect(X(-L / 2 + 0.25), Y(wy1 + 0.06), X(L / 2 - 0.35) - X(-L / 2 + 0.25), Y(wy0 - 0.06) - Y(wy1 + 0.06));
      for (let x = -L / 2 + 0.35; x < L / 2 - 0.5; x += T.pane) { const x1 = Math.min(x + T.pane - 0.09, L / 2 - 0.45); if (inDoor((x + x1) / 2)) continue;
        const gl = g.createLinearGradient(X(x), Y(wy1), X(x1), Y(wy0)); gl.addColorStop(0, '#5f7a8c'); gl.addColorStop(0.45, '#22313b'); gl.addColorStop(1, '#101820'); g.fillStyle = gl; g.fillRect(X(x), Y(wy1), X(x1) - X(x), Y(wy0) - Y(wy1));
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(X(x + 0.2), Y(wy1)); g.lineTo(X(x + 0.45), Y(wy1)); g.lineTo(X(x + 0.15), Y(wy0)); g.lineTo(X(x - 0.05), Y(wy0)); g.fill();
        if (Math.random() < 0.5) { g.fillStyle = 'rgba(10,10,12,.55)'; g.beginPath(); g.arc(X(x + 0.5), Y(1.75), 6, 0, 7); g.fill(); g.fillRect(X(x + 0.5) - 9, Y(1.62), 18, Y(1.2) - Y(1.62)); }
        g.fillStyle = '#0b0d0f'; g.fillRect(X(x), Y(wy0 + 0.75), X(x1) - X(x), 3); }
      for (const [a, b] of doors) { g.fillStyle = '#0b0d0f'; g.fillRect(X(a), Y(2.78), X(b) - X(a), Y(0.4) - Y(2.78));
        for (const [p, q] of [[a + 0.05, (a + b) / 2 - 0.02], [(a + b) / 2 + 0.02, b - 0.05]]) { const gl = g.createLinearGradient(X(p), 0, X(q), 0); gl.addColorStop(0, '#30424e'); gl.addColorStop(1, '#141c22'); g.fillStyle = gl; g.fillRect(X(p), Y(2.7), X(q) - X(p), Y(0.5) - Y(2.7)); }
        g.fillStyle = '#c8ccd0'; g.fillRect(X(a) + 2, Y(1.3), X(b) - X(a) - 4, 3); }
      if (st === 'school') { text('SCHOOL BUS', 0.3, 2.95, 26, '#111'); text(vo.brand || 'SPACE CITY ISD', 0.2, 0.83, 22, '#111'); text('Nº 26', -4.6, 0.83, 18, '#111'); }
      else if (st === 'colectivo') { text(vo.sign || 'LÍNEA 29', 0, 0.75, 22, '#1a1a1a', 'Georgia, serif', true); }
      else { const b = vo.brand || (C.region === 'delhi' ? 'DTC' : C.region === 'rio' ? 'RIO ÔNIBUS' : 'CITY BUS'); text(b, -0.8, 0.68, 26, '#ffffff'); if (C.region === 'delhi') { g.fillStyle = '#1d9a3a'; text('CNG', 3.2, 0.68, 22, '#f2f2f2'); } text('Nº ' + (100 + (C.color % 800)), -4.4, 0.68, 16, 'rgba(255,255,255,.85)'); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, Y(0.42), w, 3);
    });
    vxClamp(t); t.repeat.set(1 / L, 1 / H); t.offset.set(0.5, 0);
    return vxCoat({map:t, metalness:0.18, roughness:0.38, clearcoat:0.8, clearcoatRoughness:0.1}, 0.9);
  });
}

// ------------------------------------------------------------------ car-type templates
const VSPEC = {
  sedan:{L:4.56, W:1.8, H:1.0, r:0.33, tw:0.215, wx:0.735, xf:1.36, xr:-1.36, wheel:'alloy5', model:'sedan', nose:[0.15, 0.11], crown:0.035,
    body:[[-2.2, 0.27], [-1.76, 0.27], [-1.76, 0.33], ['arc', -1.36, 0.33, 0.4], [-0.96, 0.24], [0.96, 0.24], [0.96, 0.33], ['arc', 1.36, 0.33, 0.4], [1.76, 0.27], [2.12, 0.27], [2.26, 0.36], [2.30, 0.52], [2.25, 0.66], [2.08, 0.79], [1.2, 0.89], [0.64, 0.95], [-1.32, 0.99], [-1.96, 0.97], [-2.2, 0.92], [-2.27, 0.74], [-2.28, 0.5], [-2.22, 0.32]],
    cab:[[0.7, 0.92], [-0.16, 1.42], [-0.98, 1.44], [-1.66, 0.98], [-1.66, 0.92]], Wc:1.66, belt:0.96, roof:1.44, tum:0.13, bp:-0.42, sill:1.0,
    seams:{doors:[[0.62, 0.3, 0.97], [-0.42, 0.3, 0.97], [-1.42, 0.42, 0.97]], handles:[[0.0, 0.86], [-0.98, 0.86]], crease:[-2.1, 2.1, 0.78], rocker:0.34, fuel:[-1.75, 0.82], lines:[[1.95, 0.8, 2.1, 0.62], [-1.9, 0.94, -2.05, 0.78]]}},
  suv:{L:4.8, W:1.9, H:1.2, r:0.38, tw:0.24, wx:0.78, xf:1.43, xr:-1.43, wheel:'alloy6', model:'suv', nose:[0.11, 0.07], crown:0.03,
    body:[[-2.3, 0.42], [-1.89, 0.42], [-1.89, 0.38], ['arc', -1.43, 0.38, 0.46], [-0.97, 0.36], [0.97, 0.36], [0.97, 0.38], ['arc', 1.43, 0.38, 0.46], [1.89, 0.42], [2.2, 0.42], [2.37, 0.54], [2.41, 0.76], [2.36, 0.93], [2.2, 1.04], [1.0, 1.1], [0.76, 1.13], [-2.16, 1.15], [-2.36, 1.1], [-2.4, 0.8], [-2.36, 0.47]],
    cab:[[0.8, 1.1], [-0.04, 1.74], [-2.1, 1.78], [-2.34, 1.18], [-2.34, 1.1]], Wc:1.78, belt:1.12, roof:1.78, tum:0.1, bp:-0.48, cp:-1.48, sill:1.17,
    seams:{doors:[[0.68, 0.42, 1.12], [-0.48, 0.42, 1.12], [-1.52, 0.5, 1.12]], handles:[[0.05, 1.0], [-1.0, 1.0]], crease:[-2.25, 2.25, 0.95], rocker:0.5, fuel:[-1.95, 0.98], lines:[[-2.3, 1.12, -2.3, 0.62]]}},
  pickup:{L:5.8, W:2.0, H:1.4, r:0.42, tw:0.27, wx:0.84, xf:1.95, xr:-1.75, wheel:'chrome', tread:'at', model:'pickup', nose:[0.07, 0.02], crown:0.025,
    body:[[-2.88, 0.55], [-2.25, 0.55], [-2.25, 0.42], ['arc', -1.75, 0.42, 0.5], [-1.25, 0.46], [1.45, 0.46], [1.45, 0.42], ['arc', 1.95, 0.42, 0.5], [2.45, 0.5], [2.72, 0.5], [2.86, 0.62], [2.9, 0.92], [2.86, 1.14], [2.66, 1.27], [1.3, 1.33], [1.12, 1.35], [-1.16, 1.37], [-1.16, 1.0], [-2.88, 1.0]],
    cab:[[1.16, 1.32], [0.28, 1.92], [-1.04, 1.95], [-1.16, 1.42], [-1.16, 1.32]], Wc:1.84, belt:1.33, roof:1.95, tum:0.09, bp:-0.36, sill:1.38,
    seams:{doors:[[1.1, 0.5, 1.35], [-0.36, 0.5, 1.35], [-1.16, 0.5, 1.35]], handles:[[0.55, 1.22], [-0.85, 1.22]], crease:[-2.85, 2.8, 1.12], rocker:0.62, fuel:[-2.4, 1.15], lines:[[-2.86, 1.37, -2.86, 0.62]]}},
};
// electric fastback (Tesla Model 3 / BYD Seal class): low smooth nose with no grille, long glass roof sweeping into a short tail, flush handles, no exhaust
VSPEC.ev = {L:4.72, W:1.86, H:1.0, r:0.35, tw:0.235, wx:0.76, xf:1.45, xr:-1.42, wheel:'aero', model:'sedan', nose:[0.2, 0.12], crown:0.03, ev:true,
  body:[[-2.3, 0.3], [-1.85, 0.3], [-1.85, 0.35], ['arc', -1.42, 0.35, 0.42], [-1.0, 0.26], [1.03, 0.26], [1.03, 0.35], ['arc', 1.45, 0.35, 0.42], [1.87, 0.3], [2.2, 0.3], [2.34, 0.37], [2.39, 0.48], [2.35, 0.58], [2.2, 0.68], [1.4, 0.8], [0.75, 0.89], [-1.4, 0.95], [-2.04, 0.95], [-2.28, 0.88], [-2.34, 0.7], [-2.35, 0.48], [-2.3, 0.33]],
  cab:[[0.86, 0.87], [-0.04, 1.4], [-0.86, 1.42], [-2.0, 0.96], [-2.0, 0.9]], Wc:1.64, belt:0.92, roof:1.42, tum:0.15, bp:-0.42, sill:0.97,
  seams:{doors:[[0.72, 0.3, 0.93], [-0.4, 0.3, 0.93], [-1.4, 0.42, 0.93]], handles:[[0.06, 0.84], [-0.95, 0.84]], crease:[-2.15, 2.2, 0.74], rocker:0.34, fuel:[-1.8, 0.8], lines:[[2.02, 0.74, 2.22, 0.6], [-1.98, 0.9, -2.12, 0.76]]}};
VSPEC.taxiRio = Object.assign({}, VSPEC.sedan, {model:'sedanTR', wheel:'steel', livery:'taxiRio'});
VSPEC.taxiBA = Object.assign({}, VSPEC.sedan, {model:'sedan', wheel:'steel'});
VSPEC.police = Object.assign({}, VSPEC.suv, {model:'suvPol', wheel:'steel', livery:'police'});

function carTpl(type, lod) {
  const m = VSPEC[type], B = VB(), bt = 0.11, bs = 0.07, W = m.W, hw = W / 2;
  const fz = y => vxEdgeX(m.body, y, true) + bs, rz = y => type === 'pickup' && y > 0.98 ? -2.88 - bs : vxEdgeX(m.body, y, false) - bs;
  // lower body: sides get the panel texture, top faces paint, underside dark
  const bodyG = vxProf(m.body, W, bt, bs, 8, 3, VX.lod ? 2 : 8);
  if (m.crown) { const p = bodyG.attributes.position, y0 = m.belt - 0.32; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) continue; const t = Math.min(1, (p.getX(i) / hw) ** 2); p.setY(i, y + m.crown * (1 - t) * Math.min(1, (y - y0) / 0.2)); } } // crowned bonnet / boot lid
  B.add(bodyG, (gi, n) => gi === 0 ? (n.x < 0 ? 'sideR' : 'sideL') : (n.y < -0.3 ? 'under' : 'paint'));
  // cabin with tumblehome; roof panel on top
  const tum = y => 1 - m.tum * clamp((y - m.belt) / (m.roof - m.belt), 0, 1);
  const cab = vxProf(m.cab, m.Wc, 0.08, 0.05, 4, 3); vxTumble(cab, m.belt, m.roof, m.tum);
  B.add(cab, (gi, n) => type === 'taxiBA' && n.y > 0.85 ? 'p2' : 'paint');
  // glass: windscreen, rear screen, side windows split by the pillars
  const C = m.cab, gw = y => (m.Wc / 2 - 0.05 - 0.07) * tum(y);
  B.add(vxQuad(C[0], C[1], gw(C[0][1]), gw(C[1][1]), 0.064, 0.05, 0.05), 'glassF'); // the cabin's bevel swells its surface by 0.05: the screens sit just outside it
  B.add(vxQuad(C[2], C[3], gw(C[2][1]), gw(C[3][1]), 0.064, 0.06, 0.05), 'glass');
  let win = vxClip(vxInset(C, 0.075), 1, m.sill, true);
  const pieces = [vxClip(win, 0, m.bp + 0.05, true)];
  if (m.cp) { pieces.push(vxClip(vxClip(win, 0, m.bp - 0.05, false), 0, m.cp + 0.05, true)); pieces.push(vxClip(win, 0, m.cp - 0.05, false)); } else pieces.push(vxClip(win, 0, m.bp - 0.05, false));
  for (const s of [1, -1]) for (const P of pieces) if (P.length > 2) B.add(vxPanel(P, s * (m.Wc / 2 + 0.004), tum), 'glass');
  // chrome window line + black B-pillar appliqués
  const wx0 = Math.max(...win.map(p => p[0])), wx1 = Math.min(...win.map(p => p[0]));
  B.sym(s => { B.box('chrome', s * (m.Wc / 2 * tum(m.sill) + 0.012), m.sill - 0.015, (wx0 + wx1) / 2, 0.015, 0.022, wx0 - wx1);
    B.box('trim', s * (m.Wc / 2 * tum(m.sill + 0.2) + 0.006), (m.sill + m.roof) / 2 - 0.03, m.bp, 0.01, m.roof - m.sill - 0.14, 0.1, 0, 0, -s * m.tum * 0.4); });
  // front: grille, headlights, intake, fog lamps, plate, badge
  const yH = m.body[12][1] * 0.5 + m.body[13][1] * 0.5;
  const front = (y) => fz(y), slope = (y0, y1) => Math.atan2(fz(y1) - fz(y0), y1 - y0);
  if (type === 'pickup') {
    B.box('grilleB', 0, 0.98, front(0.98) - 0.02, 1.22, 0.36, 0.05, slope(0.86, 1.1));
    B.box('chrome', 0, 1.18, front(1.18) - 0.01, 1.32, 0.05, 0.06); B.box('chrome', 0, 0.78, front(0.78) - 0.01, 1.32, 0.05, 0.06);
    B.sym(s => B.rbox('head', s * 0.78, 1.04, front(1.04) - 0.03, 0.34, 0.2, 0.1, 0.04, slope(0.95, 1.12)));
    B.box('chrome', 0, 0.62, front(0.62) + 0.04, W - 0.06, 0.2, 0.16); B.box('trim', 0, 0.52, front(0.52) + 0.02, W * 0.6, 0.08, 0.1);
    B.sym(s => B.box('trim', s * 0.62, 0.56, front(0.6) + 0.12, 0.08, 0.06, 0.06));
    B.box('plate', 0, 0.66, front(0.62) + 0.125, 0.46, 0.13, 0.01);
    for (let k = -2; k <= 2; k++) B.box('amber', k * 0.18, 1.955, 0.24, 0.07, 0.035, 0.05);
  } else if (m.ev) {   // no grille: a smooth fascia, slim LED headlamps joined by a light strip, a low black intake and the radar panel
    B.sym(s => B.rbox('head', s * (hw - 0.34), 0.63, front(0.63) - 0.03, 0.5, 0.07, 0.1, 0.03, slope(0.59, 0.67)));
    B.box('head', 0, 0.66, front(0.66) - 0.02, W - 0.7, 0.018, 0.04, slope(0.62, 0.7));
    B.box('trim', 0, 0.38, front(0.38) - 0.02, W * 0.56, 0.09, 0.05); B.box('trim', 0, 0.5, front(0.5) - 0.01, 0.24, 0.07, 0.02);
    B.box('plate', 0, 0.47, front(0.47) + 0.005, 0.46, 0.11, 0.012);
  } else {
    const yg = type === 'suv' || type === 'police' ? 0.86 : 0.6, gH = type === 'suv' || type === 'police' ? 0.22 : 0.15;
    B.box(type === 'suv' ? 'grilleB' : 'grille', 0, yg, front(yg) - 0.02, type === 'suv' ? 0.95 : 0.82, gH, 0.05, slope(yg - 0.08, yg + 0.08));
    B.box('chrome', 0, yg + gH / 2 + 0.01, front(yg + gH / 2) - 0.02, type === 'suv' ? 0.98 : 0.86, 0.02, 0.04);
    B.cyl('chrome', 0, yg, front(yg) + 0.015, 0.045, 0.02, Math.PI / 2, 0, 0);
    const yl = type === 'suv' || type === 'police' ? 0.93 : 0.67;
    B.sym(s => B.rbox('head', s * (hw - 0.3), yl, front(yl) - 0.035, 0.42, 0.13, 0.1, 0.05, slope(yl - 0.06, yl + 0.06)));
    const yi = type === 'suv' || type === 'police' ? 0.58 : 0.38;
    B.box('trim', 0, yi, front(yi) - 0.015, W * 0.62, 0.11, 0.05);
    B.sym(s => B.cyl('head', s * (hw - 0.3), yi, front(yi) - 0.01, 0.045, 0.03, Math.PI / 2, 0, 0));
    B.box('plate', 0, yi + 0.12, front(yi + 0.12) + 0.005, 0.46, 0.12, 0.012);
  }
  // rear: lights, plate, badge, exhaust, reflectors
  const yt = type === 'pickup' ? 1.15 : type === 'suv' || type === 'police' ? 1.0 : 0.8;
  if (type === 'pickup') {
    B.sym(s => B.rbox('tail', s * (hw - 0.07), yt, rz(yt) - 0.0, 0.1, 0.42, 0.06, 0.03));
    B.box('paint', 0, 1.18, rz(1.18) + 0.02, W - 0.12, 0.36, 0.05); // tailgate skin
    B.box('chrome', 0, 1.25, rz(1.25) - 0.012, 0.2, 0.05, 0.02);
    B.box('chrome', 0, 0.62, rz(0.62) - 0.05, W - 0.04, 0.2, 0.16); B.box('trim', 0, 0.62, rz(0.62) - 0.14, 0.12, 0.1, 0.14);
    B.box('plate', 0, 0.86, rz(0.86) - 0.005, 0.46, 0.13, 0.01);
  } else if (m.ev) {   // a full-width light bar across the short tail, the plate low on the bumper
    B.box('tail', 0, 0.86, rz(0.86) + 0.02, W - 0.1, 0.06, 0.06); B.sym(s => B.rbox('tail', s * (hw - 0.2), 0.84, rz(0.84) + 0.06, 0.32, 0.1, 0.08, 0.03));
    B.box('plate', 0, 0.6, rz(0.6) - 0.005, 0.46, 0.12, 0.012); B.box('trim', 0, 0.42, rz(0.42), W * 0.72, 0.1, 0.06);
  } else {
    B.sym(s => B.rbox('tail', s * (hw - 0.26), yt, rz(yt) + 0.03, 0.4, 0.14, 0.08, 0.04));
    B.sym(s => B.box('tail', s * (hw - 0.02), yt, rz(yt) + 0.14, 0.05, 0.12, 0.2));
    B.box('chrome', 0, yt - 0.02, rz(yt) - 0.0, 0.24, 0.03, 0.02);
    const yp = type === 'sedan' || type.startsWith('taxi') ? 0.62 : 0.72;
    B.box('plate', 0, yp, rz(yp) - 0.005, 0.46, 0.12, 0.012);
    B.box('trim', 0, yp - 0.2, rz(yp - 0.2) + 0.0, W * 0.7, 0.08, 0.06);
    if (type === 'suv' || type === 'police') { B.box('trim', 0, 1.62, m.cab[3][0] + 0.06, 0.4, 0.02, 0.04, 0.3); B.box('tail', 0, 1.74, m.cab[2][0] - 0.12, 0.3, 0.035, 0.05); }
    else B.box('tail', 0, 1.0, m.cab[3][0] + 0.02, 0.3, 0.03, 0.03);
  }
  if (!m.ev) B.cyl('chrome', 0.5, (type === 'pickup' ? 0.5 : type === 'suv' || type === 'police' ? 0.44 : 0.3), m.xr - 0.7 - (type === 'pickup' ? 0.6 : 0.25), 0.04, 0.2, Math.PI / 2, 0, 0);
  // sides: handles, mirrors, rocker trim, belt chrome, wipers, antenna
  B.sym(s => {
    for (const [hx, hy] of m.seams.handles) B.box(m.ev ? 'trim' : 'chrome', s * (hw + (m.ev ? 0.004 : 0.012)), hy, hx, m.ev ? 0.012 : 0.025, m.ev ? 0.025 : 0.035, 0.17);
    const mz = m.cab[0][0] - 0.12, my = m.belt + 0.08;
    B.box('paint', s * (m.Wc / 2 + 0.05), my - 0.02, mz, 0.12, 0.05, 0.08); B.rbox('paint', s * (m.Wc / 2 + 0.18), my + 0.06, mz - 0.03, 0.2, 0.13, 0.08, 0.04, 0, -s * 0.12, 0);
    B.box('mirror', s * (m.Wc / 2 + 0.18), my + 0.06, mz - 0.075, 0.17, 0.1, 0.01, 0, -s * 0.12, 0);
    B.box('trim', s * (hw + 0.008), (type === 'pickup' ? 0.6 : type === 'suv' || type === 'police' ? 0.5 : 0.3), (m.xf + m.xr) / 2, 0.02, 0.07, (m.xf - m.xr) - 2 * 0.47);
    if (type === 'suv' || type === 'police') B.box('trim', s * 0.7, m.roof + 0.05, (m.cab[1][0] + m.cab[2][0]) / 2, 0.05, 0.05, (m.cab[1][0] - m.cab[2][0]) * 0.9);
    if (type === 'pickup') { B.box('trim', s * (hw + 0.1), 0.55, (m.xf + m.xr) / 2 + 0.05, 0.2, 0.04, 2.0); B.box('trim', s * (hw - 0.05), 1.39, -2.02, 0.12, 0.04, 1.72); B.box('trim', s * 0.62, 0.58, m.xr - 0.55, 0.3, 0.32, 0.02); }
    B.box('trim', s * 0.26, m.cab[0][1] + 0.04, m.cab[0][0] - 0.08, 0.55, 0.015, 0.03, 0, s * 0.18, 0);
  });
  if (m.ev) { const C2 = m.cab; B.add(vxQuad([C2[1][0] + 0.06, C2[1][1] + 0.02], [C2[2][0] - 0.06, C2[2][1] + 0.02], m.Wc / 2 * (1 - m.tum) - 0.12, m.Wc / 2 * (1 - m.tum) - 0.12, 0.02, 0.0, 0.0), 'glass'); }   // panoramic glass roof
  if (!m.ev) B.cyl('trim', -0.45, m.roof + 0.12, (m.cab[1][0] + m.cab[2][0]) / 2 - 0.4, 0.006, 0.28, -0.3, 0, 0, true);
  // pickup bed: floor liner, bed walls (paint outside, liner inside), cab back
  if (type === 'pickup') {
    const z0 = -1.18, z1 = -2.86, zc = (z0 + z1) / 2, yb = 1.0, yr = 1.37;
    B.box('liner', 0, yb + 0.01, zc, W - 0.2, 0.03, z0 - z1);
    B.sym(s => { B.box('liner', s * (hw - 0.1), (yb + yr) / 2, zc, 0.02, yr - yb, z0 - z1); B.box('liner', s * (hw - 0.3), yb + 0.17, m.xr, 0.36, 0.32, 1.0); });
    B.box('liner', 0, (yb + yr) / 2, z1 + 0.06, W - 0.2, yr - yb, 0.02); B.box('paint', 0, (yb + yr) / 2, z0 - 0.02, W - 0.1, yr - yb, 0.04);
    B.sym(s => B.add(vxProf([[z0, yb - 0.02], [z1, yb - 0.02], [z1, yr], [z0, yr]], 0.1, 0.02, 0.015, 2, 1), (gi, n) => gi === 0 ? ((n.x < 0) === (s < 0) ? (s < 0 ? 'sideR' : 'sideL') : 'liner') : 'paint', vxMtx(s * (hw - 0.05), 0, 0)));
  }
  // interior seen through the glass
  if (!lod) {
    const fl = m.belt - 0.38, seatZ = m.bp + 0.25, rearZ = m.bp - 0.55, bTop = m.roof - 0.3, bBot = fl + 0.25;
    B.sym(s => { B.rbox('seat', s * 0.38, fl + 0.18, seatZ, 0.48, 0.14, 0.5, 0.05); B.rbox('seat', s * 0.38, (bTop + bBot) / 2, seatZ - 0.27, 0.48, bTop - bBot, 0.12, 0.06, -0.12); B.rbox('seat', s * 0.38, m.roof - 0.21, seatZ - 0.31, 0.26, 0.14, 0.1, 0.05); });
    B.rbox('seat', 0, fl + 0.18, rearZ, W - 0.36, 0.14, 0.5, 0.05); B.rbox('seat', 0, (bTop + bBot) / 2 - 0.03, rearZ - 0.28, W - 0.36, bTop - bBot - 0.06, 0.12, 0.06, -0.15);
    B.box('seat', 0, m.belt + 0.02, m.cab[0][0] - 0.25, W - 0.3, 0.12, 0.42, -0.25);
    B.add(new THREE.TorusGeometry(0.17, 0.02, 6, 16), 'seat', vxMtx(0.38, m.belt + 0.14, m.cab[0][0] - 0.48, -0.55, 0, 0));
  }
  // undercarriage + wheels
  B.box('under', 0, (type === 'pickup' ? 0.5 : type === 'suv' || type === 'police' ? 0.4 : 0.26), (m.xf + m.xr) / 2, W - 0.4, 0.06, m.L - 0.9);
  // special equipment
  if (type === 'taxiRio' || type === 'taxiBA') { const z = (m.cab[1][0] + m.cab[2][0]) / 2; B.box(type === 'taxiBA' ? 'sign:TAXI|#f2c400|#111111' : 'sign:TÁXI|#f2f2ee|#1d4fa8', 0, m.roof + 0.11, z, 0.62, 0.16, 0.24); B.box('trim', 0, m.roof + 0.02, z, 0.5, 0.03, 0.2); }
  if (type === 'police') { const z = m.cab[1][0] - 0.45; B.box('trim', 0, m.roof + 0.06, z, 1.25, 0.06, 0.28); B.sym(s => B.rbox(s > 0 ? 'lbR' : 'lbB', s * 0.32, m.roof + 0.14, z, 0.56, 0.1, 0.24, 0.04));
    for (const y of [0.62, 0.9]) B.box('trim', 0, y, fz(0.75) + 0.14, 1.0, 0.05, 0.05); B.sym(s => B.box('trim', s * 0.42, 0.76, fz(0.75) + 0.09, 0.06, 0.42, 0.14)); }
  const geos = B.build();
  if (m.nose) { // rounded plan view: corners of the nose and tail sweep back, everything mounted there follows
    const fEnd = vxEdgeX(m.body, yH, true) + bs, rEnd = vxEdgeX(m.body, 0.6, false) - bs, f0 = m.xf + 0.42, r0 = m.xr - 0.42, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    for (const k in geos) { const g = geos[k] = vxSubdiv(geos[k], lod ? 0.3 : 0.16, z => z > f0 || z < r0), p = g.attributes.position; let moved = false;
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = Math.min(1, (p.getX(i) / hw) ** 2);
        if (z > f0) { p.setZ(i, z - m.nose[0] * t * sm((z - f0) / (fEnd - f0))); moved = true; } else if (z < r0) { p.setZ(i, z + m.nose[1] * t * sm((r0 - z) / (r0 - rEnd))); moved = true; } }
      if (moved) { p.needsUpdate = true; g.computeBoundingSphere(); } } // normals: the interpolated smooth ones (re-smoothing across the split edges would ripple)
  }
  const wheels = [];
  for (const z of [m.xf, m.xr]) for (const s of [1, -1]) wheels.push({x:s * m.wx, y:m.r, z, r:m.r, w:m.tw, front:z === m.xf, mat:'wheel:' + m.wheel + (m.tread === 'at' ? '' : ''), geo:vxWheelGeo(m.r, m.tw, lod ? 'lo' : 'car')});
  return {geos, wheels, model:m.model, L:m.L, H:m.H, seams:m.seams, livery:m.livery ? 'car' : null, dims:{L:m.L, W:m.W, r:m.r},
    ind:{R:[[-hw + 0.06, (type === 'pickup' ? 1.05 : yH), fz(yH) - 0.06], [-(hw - 0.06), yt, rz(yt) + 0.06]], L:[[hw - 0.06, (type === 'pickup' ? 1.05 : yH), fz(yH) - 0.06], [hw - 0.06, yt, rz(yt) + 0.06]]},
    exhaust:m.ev ? null : [0.5, type === 'pickup' ? 0.5 : 0.32, m.xr - 0.95], lightbar:type === 'police'};
}
// police / Rio taxi side liveries (full colour, drawn per side so lettering reads correctly)
const VLIV = {
  taxiRio:(g, X, Y, w, h, side, txt) => { g.fillStyle = '#1d4fa8'; g.fillRect(0, Y(0.66), w, Y(0.56) - Y(0.66)); g.fillStyle = '#fff'; g.fillRect(0, Y(0.67), w, 2); txt('TÁXI · RIO', 0.1, 0.61, 13, '#ffffff'); },
  police:(g, X, Y, w, h, side, txt) => { g.fillStyle = '#141414'; g.fillRect(X(0.68), 0, w - X(0.68), h); g.fillRect(0, 0, X(-1.52), h); g.fillStyle = '#f2c400'; g.fillRect(X(-1.52), Y(0.62), X(0.68) - X(-1.52), 3); txt('POLICE', -0.1, 0.84, 22, '#141414'); txt('911', -1.0, 0.66, 14, '#1d3f7a'); },
};
function vxCarLivery(C, side) {
  const T = C.tpl, k = ['carliv', T.model, C.color, side].join('|');
  return vxM(k, () => { const L = T.L, H = T.H;
    const t = canvasTex(1024, 256, (g) => { const w = 512, h = 128; g.scale(2, 2); const X = x => (x / L + 0.5) * w, Y = y => (1 - y / H) * h;
      g.drawImage(vxSeams(T.model, L, H, T.seams).image, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#' + new THREE.Color(C.color).getHexString(); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
      const txt = (s, x, y, px, col) => { g.save(); g.translate(X(x), Y(y)); if (side === 'L') g.scale(-1, 1); g.fillStyle = col; g.font = `bold ${px}px Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
      VLIV[T.model === 'suvPol' ? 'police' : 'taxiRio'](g, X, Y, w, h, side, txt); });
    vxClamp(t); t.repeat.set(1 / L, 1 / H); t.offset.set(0.5, 0); return vxCoat({map:t}); });
}

// ------------------------------------------------------------------ bus (city / school / colectivo)
function busTpl(type, vo, lod) {
  const school = vo.sign === 'SCHOOL BUS' || vo.style === 'school', col = type === 'colectivo';
  const L = col ? 10.5 : 11.5, W = 2.5, H = 3.2, hl = L / 2, r = 0.5, xf = hl - 1.95, xr = -hl + (col ? 2.3 : 2.55), ra = 0.6, B = VB(), bs = 0.06;
  const body = [[-hl + 0.1, 0.38], [xr - ra, 0.38], [xr - ra, r], ['arc', xr, r, ra], [xr + ra, 0.36], [xf - ra, 0.36], [xf - ra, r], ['arc', xf, r, ra], [xf + ra, 0.38], [hl - 0.12, 0.38], [hl, 0.55], [hl + 0.02, 1.05], [hl - 0.04, 2.85], [hl - 0.2, 3.1], [hl - 0.4, H - 0.02], [-hl + 0.35, H - 0.02], [-hl + 0.1, 3.08], [-hl, 2.85], [-hl - 0.02, 0.6]];
  B.add(vxProf(body, W, 0.08, bs, 8, 2), (gi, n) => gi === 0 ? (n.x < 0 ? 'sideR' : 'sideL') : (n.y < -0.3 ? 'under' : 'paint'));
  const fz = y => vxEdgeX(body, y, true) + bs, rz = y => vxEdgeX(body, y, false) - bs;
  // windscreen (two panes), destination sign, rear window
  B.add(vxQuad([hl + 0.02, 1.12], [hl - 0.04, 2.66], W / 2 - 0.12, W / 2 - 0.12, bs + 0.006, 0, 0), 'glassF');
  B.box('trim', 0, 1.9, fz(1.9) + 0.012, 0.05, 1.5, 0.02);
  B.box(school ? 'sign:SCHOOL BUS|#f2c400|#111111' : 'sign:' + (vo.sign || 'CENTRO') + '|#111111|#ff9a1a', 0, 2.82, fz(2.82) - 0.02, W - 0.5, 0.26, 0.05);
  B.add(vxQuad([-hl - 0.01, 2.68], [-hl, 1.65], W / 2 - 0.25, W / 2 - 0.25, bs + 0.006, 0, 0), 'glass');
  if (school) B.box('sign:SCHOOL BUS|#f2c400|#111111', 0, 2.88, rz(2.88) - 0.03, W - 0.7, 0.24, 0.05);
  else { B.box('sign:' + ((vo.sign || 'CENTRO').match(/\d+/) || [vo.sign ? vo.sign.slice(0, 3).toUpperCase() : '100'])[0] + '|#111111|#ff9a1a', 0.55, 2.88, rz(2.88) - 0.03, 0.62, 0.2, 0.05); B.box('trim', 0, 2.88, rz(2.88) - 0.015, W - 0.3, 0.26, 0.03); // rear route number
    B.box('trim', 0, 2.69, rz(2.69) - 0.012, W - 0.44, 0.04, 0.02); B.box('trim', 0, 1.62, rz(1.62) - 0.012, W - 0.44, 0.05, 0.02); B.sym(s2 => B.box('trim', s2 * (W / 2 - 0.23), 2.15, rz(2.15) - 0.012, 0.05, 1.1, 0.02)); } // rear-window frame
  // front: grille panel, lights, bumper, plate, wipers; mirrors on arms
  B.box('grilleBus', 0, 0.82, fz(0.82) - 0.01, 1.1, 0.34, 0.03);
  B.sym(s => { B.rbox('head', s * 0.86, 0.85, fz(0.85) - 0.03, 0.42, 0.18, 0.08, 0.05); B.rbox('amber', s * 1.1, 0.85, fz(0.85) - 0.03, 0.12, 0.16, 0.08, 0.03); });
  B.box(school ? 'trim' : 'c:2a2c2e', 0, 0.5, fz(0.5) + 0.06, W + 0.04, 0.24, 0.16); B.box('plate', 0, 0.5, fz(0.5) + 0.145, 0.46, 0.12, 0.01);
  B.sym(s => { B.box('trim', s * 0.55, 1.2, fz(1.2) + 0.03, 0.85, 0.025, 0.03, 0, 0, s * 0.35);
    B.tube('trim', [s * (W / 2 - 0.05), 2.75, hl - 0.25], [s * (W / 2 + 0.2), 2.95, hl + 0.35], 0.025); B.tube('trim', [s * (W / 2 + 0.2), 2.95, hl + 0.35], [s * (W / 2 + 0.18), 2.2, hl + 0.42], 0.022);
    B.rbox('trim', s * (W / 2 + 0.18), 2.05, hl + 0.42, 0.24, 0.42, 0.08, 0.05); B.box('mirror', s * (W / 2 + 0.18), 2.05, hl + 0.38, 0.2, 0.38, 0.01); });
  // rear: engine grille, lights, bumper, plate
  B.box('grilleBus', 0, 1.1, rz(1.1) + 0.0, 1.7, 0.6, 0.03);
  B.sym(s => { B.rbox('tail', s * (W / 2 - 0.16), 1.0, rz(1.0) + 0.02, 0.22, 0.5, 0.08, 0.05); B.rbox('tail', s * (W / 2 - 0.16), 2.75, rz(2.75) + 0.02, 0.18, 0.12, 0.06, 0.03); });
  B.box(school ? 'trim' : 'c:2a2c2e', 0, 0.48, rz(0.48) - 0.06, W + 0.04, 0.24, 0.16); B.box('plate', 0, 0.72, rz(0.72) - 0.01, 0.46, 0.12, 0.01);
  // roof: AC unit, hatches; school bus flashers + stop arm
  if (!vo.noAC && !school) { B.rbox('c:d8d8d4', 0, H + 0.15, -0.6, 1.7, 0.3, 3.0, 0.12); for (let k = -1; k <= 1; k++) B.box('grilleBus', 0, H + 0.31, -0.6 + k * 0.9, 1.2, 0.01, 0.5); }
  B.box('c:9a9ea2', 0, H + 0.02, 2.2, 0.8, 0.05, 0.8); B.box('c:9a9ea2', 0, H + 0.02, -3.4, 0.8, 0.05, 0.8);
  if (school) { for (const zz of [hl - 0.25, -hl + 0.3]) B.sym(s => { B.cyl(zz > 0 ? 'amber' : 'redOn', s * 0.75, 2.95, zz + Math.sign(zz) * 0.06, 0.09, 0.05, Math.PI / 2, 0, 0); B.cyl('redOn', s * 0.45, 2.95, zz + Math.sign(zz) * 0.06, 0.09, 0.05, Math.PI / 2, 0, 0); });
    B.box('c:c81e1e', W / 2 + 0.03, 1.75, hl - 1.6, 0.03, 0.45, 0.45); B.box('trim', -0.9, 0.5, fz(0.5) + 0.25, 0.04, 0.05, 0.5); }
  // interior seat rows silhouettes (seen through the side windows)
  if (!lod) { const dx = (vo.region || (typeof E !== 'undefined' && E.phase && E.phase.id)) === 'delhi' ? -0.72 : 0.72; // driver's cab seen through the windscreen
    B.box('trim', 0, 1.18, hl - 0.42, W - 0.24, 0.16, 0.55, -0.15); B.box('display', dx * 0.6, 1.3, hl - 0.6, 0.3, 0.1, 0.02, -0.5);
    B.rbox('seat', dx, 0.98, hl - 1.25, 0.5, 0.12, 0.5, 0.05); B.rbox('seat', dx, 1.5, hl - 1.5, 0.5, 0.85, 0.1, 0.05, 0.12);
    B.add(new THREE.TorusGeometry(0.22, 0.025, 6, 18), 'trim', vxMtx(dx, 1.42, hl - 0.85, -1.05, 0, 0)); B.cyl('trim', dx, 1.28, hl - 0.75, 0.03, 0.4, -1.05, 0, 0, true);
    B.box('trim', 0, 2.62, hl - 0.25, W - 0.3, 0.2, 0.3); // sign housing / sun visor
    B.box('c:9a9ea2', 0, 1.6, hl - 1.7, 0.04, 1.6, 0.04); B.box('c:9a9ea2', 0, 2.35, 0, 0.04, 0.04, L - 3); }
  B.sym(s => { for (let z = -hl + 1.0; z < hl - 0.8; z += 2.6) B.box('amber', s * (W / 2 + 0.035), 0.62, z, 0.02, 0.06, 0.12); // side marker lamps
    B.box('trim', s * (W / 2 + 0.03), 0.42, (xf + xr) / 2, 0.03, 0.06, (xf - xr) - 2 * ra - 0.1); // rub rail
    for (const zz of [xf, xr]) B.add(vxProf([[zz - ra - 0.07, r], ['arc', zz, r, ra + 0.07], [zz + ra + 0.07, r], ...Array.from({length:13}, (_, i) => { const t = i / 12 * Math.PI; return [zz + Math.cos(t) * (ra + 0.01), r + Math.sin(t) * (ra + 0.01)]; })], 0.03, 0, 0, 10), 'trim', vxMtx(s * (W / 2 + 0.03), 0, 0)); }); // arch trims
  if (!lod) for (let z = -hl + 1.2; z < hl - 1.6; z += 1.0) B.sym(s => { B.box('seat', s * 0.7, 1.05, z, 0.85, 0.12, 0.45); B.box('seat', s * 0.7, 1.4, z - 0.2, 0.85, 0.6, 0.08); });
  B.box('under', 0, 0.36, 0, W - 0.2, 0.05, L - 1.0);
  const geos = B.build(), wheels = [];
  for (const z of [xf, xr]) for (const s of [1, -1]) { wheels.push({x:s * 1.02, y:r, z, r, w:0.3, front:z === xf, mat:'wheel:bus', geo:vxWheelGeo(r, 0.3, lod ? 'lo' : 'car')}); if (z === xr) wheels.push({x:s * 0.7, y:r, z, r, w:0.28, mat:'wheel:steelAT', geo:vxWheelGeo(r, 0.28, 'lo')}); }
  const doors = col ? [[3.65, 4.55], [-1.0, 0.0]] : school ? [[4.75, 5.5]] : [[4.6, 5.55], [-0.2, 1.0]];
  return {geos, wheels, model:'bus' + type, L, H, livery:school ? 'school' : col ? 'colectivo' : 'city', doors, pane:school ? 0.95 : 1.32, dims:{L, W, r},
    ind:{R:[[-1.1, 0.85, fz(0.85)], [-(W / 2 - 0.16), 1.3, rz(1.3)]], L:[[1.1, 0.85, fz(0.85)], [W / 2 - 0.16, 1.3, rz(1.3)]]}, exhaust:[0.8, 0.4, -hl + 0.2]};
}

// ------------------------------------------------------------------ cab-over truck (log truck in the Amazon)
function truckTpl(vo, lod) {
  const B = VB(), W = 2.45, hw = W / 2, zf = 4.0, zb = zf - 1.95, r = 0.52, xf = 2.9, xr = -2.6;
  const cab = [[zb, 0.95], [zf, 0.95], [zf + 0.06, 1.85], [zf - 0.08, 2.82], [zf - 0.28, 3.0], [zb + 0.1, 3.0], [zb, 2.85]];
  B.add(vxProf(cab, W, 0.08, 0.06, 4, 2), (gi, n) => gi === 0 ? (n.x < 0 ? 'sideR' : 'sideL') : (n.y < -0.3 ? 'under' : 'paint'));
  B.add(vxQuad([zf + 0.06, 1.88], [zf - 0.08, 2.78], hw - 0.1, hw - 0.1, 0.07, 0, 0), 'glass');
  B.box('trim', 0, 2.33, zf + 0.04, 0.05, 0.9, 0.03, -0.15);
  for (const s of [1, -1]) B.add(vxPanel([[zf - 0.15, 1.9], [zf - 0.32, 2.75], [zb + 0.55, 2.75], [zb + 0.55, 1.9]], s * (hw + 0.004), () => 1), 'glass');
  B.box('grilleT', 0, 1.42, zf + 0.09, 1.6, 0.55, 0.04); B.box('c:2a2c2e', 0, 0.82, zf + 0.12, W + 0.05, 0.36, 0.22);
  B.sym(s => { B.rbox('head', s * 0.86, 0.85, zf + 0.24, 0.36, 0.18, 0.04, 0.04); B.rbox('amber', s * 1.12, 0.85, zf + 0.24, 0.12, 0.14, 0.04, 0.03);
    B.tube('trim', [s * (hw - 0.05), 2.4, zf - 0.1], [s * (hw + 0.32), 2.5, zf + 0.12], 0.025); B.rbox('trim', s * (hw + 0.32), 2.2, zf + 0.14, 0.2, 0.55, 0.08, 0.04); B.box('mirror', s * (hw + 0.32), 2.2, zf + 0.1, 0.16, 0.5, 0.01);
    B.box('trim', s * (hw + 0.05), 0.7, zf - 0.45, 0.25, 0.04, 0.4); B.box('trim', s * (hw + 0.05), 0.45, zf - 0.45, 0.25, 0.04, 0.4);
    for (const zz of [zf - 0.3, zb + 0.2]) B.box('amber', s * (hw - 0.12), 3.05, zz, 0.12, 0.06, 0.06); });
  B.box('paint', 0, 3.05, zf - 0.35, W - 0.1, 0.06, 0.35, 0.12); B.box('plate', 0, 0.82, zf + 0.235, 0.46, 0.12, 0.01);
  // chassis, tank, bed (planks), stakes, rear lights
  B.sym(s => B.box('under', s * 0.45, 0.78, -0.3, 0.16, 0.24, 7.6));
  B.cyl('alu', -(hw - 0.35), 0.75, 0.9, 0.3, 1.2, Math.PI / 2, 0, 0);
  const yb = 1.22, z0 = zb - 0.1, z1 = -4.1;
  B.box('wood', 0, yb, (z0 + z1) / 2, W, 0.14, z0 - z1); B.box('trim', 0, yb - 0.12, (z0 + z1) / 2, W, 0.1, z0 - z1);
  for (let z = z0 - 0.2; z > z1; z -= 1.0) B.sym(s => B.box('c:3a2a1e', s * (hw - 0.04), yb + 0.75, z, 0.08, 1.5, 0.08));
  B.sym(s => B.box('wood', s * (hw - 0.03), yb + 0.25, (z0 + z1) / 2, 0.06, 0.36, z0 - z1));
  B.box('wood', 0, yb + 0.6, z0 - 0.02, W, 1.2, 0.08);
  B.sym(s => { B.rbox('tail', s * (hw - 0.25), 0.9, z1 - 0.03, 0.3, 0.14, 0.06, 0.03); B.box('trim', s * 0.8, 0.55, xr - 0.6, 0.5, 0.45, 0.02); });
  B.box('c:2a2c2e', 0, 0.85, z1 + 0.05, W - 0.2, 0.12, 0.1); B.box('plate', 0, 0.68, z1 - 0.01, 0.46, 0.12, 0.01);
  if (vo.logs) { const lz = (z0 + z1) / 2 - 0.1, len = z0 - z1 - 0.3, rows = [[[-0.72, 0], [0, 0], [0.72, 0]], [[-0.36, 1], [0.36, 1]], [[0, 2]]];
    rows.forEach(row => row.forEach(([x, k]) => { const rr = 0.33 + Math.random() * 0.04; B.add(VG.cyl, ['bark', 'endgrain', 'endgrain'], vxMtx(x, yb + 0.07 + rr + k * 0.6, lz + Math.random() * 0.25, Math.PI / 2, 0, 0, rr, len, rr)); }));
    for (const z of [lz + 1.4, lz - 1.4]) B.add(new THREE.TorusGeometry(1.0, 0.018, 4, 20, Math.PI), 'trim', vxMtx(0, yb + 0.8, z, 0, 0, 0, 1.22, 1.38, 1)); }
  if (!lod) { B.sym(s => B.rbox('seat', s * 0.55, 1.55, zb + 0.6, 0.6, 0.7, 0.5, 0.06)); B.add(new THREE.TorusGeometry(0.22, 0.025, 6, 16), 'seat', vxMtx(0.55, 1.95, zf - 0.45, -0.9, 0, 0)); }
  const geos = B.build(), wheels = [];
  for (const s of [1, -1]) { wheels.push({x:s * 1.0, y:r, z:xf, r, w:0.3, front:true, mat:'wheel:steel', geo:vxWheelGeo(r, 0.3, 'car')});
    for (const o of [0.98, 0.66]) wheels.push({x:s * o, y:r, z:xr, r, w:0.3, mat:'wheel:steel', geo:vxWheelGeo(r, 0.3, o > 0.8 ? 'car' : 'lo')}); }
  return {geos, wheels, model:'truck', L:8.2, H:3.0, seams:{doors:[[zf - 0.1, 1.0, 2.9], [zb + 0.45, 1.0, 2.9]], handles:[[zb + 0.6, 1.75]], rocker:1.2, mud:true}, dims:{L:8.2, W, r},
    ind:{R:[[-1.12, 0.85, zf + 0.26], [-(hw - 0.25), 0.9, z1 - 0.05]], L:[[1.12, 0.85, zf + 0.26], [hw - 0.25, 0.9, z1 - 0.05]]}, exhaust:[-(hw - 0.2), 3.1, zb - 0.1]};
}

// ------------------------------------------------------------------ auto-rickshaw (Delhi CNG three-wheeler)
function autoTpl(lod) {
  const B = VB(), W = 1.32;
  const tub = [[0.36, 0.3], [0.36, 0.62], [-0.86, 0.62], [-0.92, 1.0], [-1.24, 1.02], ['q', -1.4, 1.0, -1.4, 0.8], [-1.4, 0.45], [-1.3, 0.3], [-1.03, 0.3], ['arc', -0.75, 0.3, 0.28], [-0.47, 0.3]];
  B.add(vxProf(tub, W, 0.05, 0.04, 6, 2), (gi, n) => gi === 0 ? (n.x < 0 ? 'sideR' : 'sideL') : (n.y < -0.3 ? 'under' : 'paint'));
  const cowl = [[0.28, 0.32], [0.68, 0.4], [0.76, 0.58], [1.18, 0.62], [1.24, 0.78], [1.24, 1.12], [1.12, 1.3], [0.86, 1.3], [0.55, 1.0], [0.28, 0.96]];
  B.add(vxProf(cowl, 0.78, 0.05, 0.04, 4, 2), (gi, n) => n.y < -0.3 ? 'under' : 'paint');
  // canvas roof shell
  const roofO = [[1.06, 1.52], [0.6, 1.7], [-0.9, 1.77], [-1.32, 1.68], [-1.46, 1.3], [-1.46, 0.98]], roofI = roofO.slice().reverse().map(([x, y]) => [x + (x < -1.2 ? 0.04 : 0), y - 0.04]);
  B.add(vxProf(roofO.concat(roofI), 1.44, 0.03, 0.03, 4, 1), 'canvas');
  // windscreen, poles, rails
  B.add(vxQuad([1.0, 1.3], [1.04, 1.52], 0.48, 0.5, 0.0, 0, 0), 'glassL');
  B.sym(s => { B.tube('trim', [s * 0.6, 1.0, 1.02], [s * 0.6, 1.56, 1.05], 0.02); B.tube('trim', [s * 0.64, 0.95, 0.3], [s * 0.64, 1.72, 0.3], 0.018); B.tube('trim', [s * 0.66, 0.62, -0.88], [s * 0.66, 1.76, -0.88], 0.018);
    B.tube('chrome', [s * 0.66, 1.1, 0.3], [s * 0.66, 1.1, -0.88], 0.014); B.tube('trim', [s * 0.67, 0.86, -0.2], [s * 0.67, 0.86, -0.85], 0.014); });
  // headlamp, indicators, handlebar, seats, floor, rear
  B.cyl('chrome', 0, 1.14, 1.2, 0.11, 0.08, Math.PI / 2 - 0.15, 0, 0); B.cyl('head', 0, 1.14, 1.245, 0.09, 0.02, Math.PI / 2 - 0.15, 0, 0);
  B.sym(s => B.sph('amber', s * 0.3, 1.18, 1.16, 0.05, 0.035, 0.05));
  B.tube('chrome', [-0.34, 1.12, 0.86], [0.34, 1.12, 0.86], 0.016); B.sym(s => B.tube('trim', [s * 0.34, 1.12, 0.86], [s * 0.42, 1.12, 0.8], 0.022)); B.tube('chrome', [0, 0.98, 0.95], [0, 1.12, 0.86], 0.02);
  B.rbox('seat', 0, 0.82, 0.38, 0.5, 0.12, 0.4, 0.05); B.rbox('seat', 0, 1.05, 0.15, 0.5, 0.4, 0.08, 0.04, -0.1);
  B.rbox('seat', 0, 0.72, -0.85, 1.12, 0.14, 0.42, 0.05); B.rbox('seat', 0, 1.02, -1.1, 1.12, 0.5, 0.1, 0.05, -0.2);
  B.box('trim', 0, 0.36, -0.4, 1.18, 0.04, 1.5);
  B.sym(s => B.rbox('tail', s * 0.5, 0.58, -1.45, 0.14, 0.1, 0.04, 0.02)); B.box('plate', 0, 0.48, -1.45, 0.4, 0.12, 0.01);
  B.add(new THREE.TorusGeometry(0.31, 0.04, 5, 14, Math.PI), 'paint', vxMtx(0, 0.24, 1.0, 0, Math.PI / 2, 0, 1, 1, 0.55));
  B.cyl('c:9ac8a0', 0, 0.48, -1.05, 0.13, 0.75, 0, 0, Math.PI / 2); // CNG cylinder under the bench
  B.sym(s => { B.tube('trim', [s * 0.6, 1.26, 1.04], [s * 0.8, 1.34, 1.0], 0.012); B.box('chrome', s * 0.82, 1.36, 1.0, 0.1, 0.15, 0.02); B.rbox('c:1a1a1a', s * 0.64, 0.5, -0.75, 0.05, 0.34, 0.62, 0.03); });
  B.box('plate', 0, 0.5, 1.255, 0.34, 0.1, 0.01); B.box('c:f2c400', 0, 0.86, -1.41, 1.0, 0.09, 0.02); B.box('trim', 0, 0.3, -1.43, 1.22, 0.07, 0.06); B.box('c:1a1a1a', 0.3, 1.02, 0.74, 0.1, 0.14, 0.08); B.box('c:c8203a', 0.3, 1.11, 0.74, 0.06, 0.04, 0.05);
  if (!lod) { const spare = vxWheelGeo(0.24, 0.11, 'auto'); B.add(spare, 'wheelS', vxMtx(0, 0.72, -1.55, 0, Math.PI / 2, 0)); }
  const geos = B.build(), wheels = [{x:0, y:0.24, z:1.0, r:0.24, w:0.11, front:true, mat:'wheel:steel', geo:vxWheelGeo(0.24, 0.11, 'auto')}];
  for (const s of [1, -1]) wheels.push({x:s * 0.58, y:0.24, z:-0.75, r:0.24, w:0.11, mat:'wheel:steel', geo:vxWheelGeo(0.24, 0.11, 'auto')});
  return {geos, wheels, model:'auto', L:2.9, H:1.1, seams:{doors:[], rocker:0.42, lines:[[0.3, 0.62, 0.3, 0.32]]}, dims:{L:2.9, W, r:0.24}, color2:0xf2c400,
    ind:{R:[[-0.3, 1.18, 1.18], [-0.5, 0.58, -1.47]], L:[[0.3, 1.18, 1.18], [0.5, 0.58, -1.47]]}, exhaust:[0.35, 0.3, -1.42]};
}

// ------------------------------------------------------------------ bicycle (road / bike-share) and electric kick scooter
function bikeTpl(vo) {
  const B = VB(), R = 0.34, share = !!vo.share;
  const ax = [0, R, -0.5], bb = [0, 0.3, 0.02], st = [0, 0.84, -0.17], ht0 = [0, 0.7, 0.43], ht1 = [0, 0.9, 0.46], fa = [0, R, 0.55];
  B.tube('paint', ax, bb, 0.016); B.sym(s => { B.tube('paint', [s * 0.055, R, -0.5], [s * 0.02, 0.3, 0.0], 0.012); B.tube('paint', [s * 0.055, R, -0.5], [s * 0.02, 0.82, -0.17], 0.011); });
  B.tube('paint', bb, st, 0.02); B.tube('paint', bb, share ? [0, 0.62, 0.42] : ht0, 0.024); if (!share) B.tube('paint', st, ht1, 0.019);
  B.tube('paint', ht0, ht1, 0.028, false);
  B.sym(s => B.tube('paint', [s * 0.045, 0.7, 0.44], [s * 0.05, R, 0.55], 0.012));
  B.tube('alu', [0, 0.84, -0.17], [0, 0.95, -0.21], 0.014); B.tube('alu', ht1, [0, 1.0, 0.43], 0.014);
  // saddle (sculpted), bars, grips, levers, bell, lamp
  B.sph('seat', 0, 0.97, -0.21, 0.075, 0.03, 0.14); B.sph('seat', 0, 0.975, -0.27, 0.09, 0.035, 0.07);
  B.tube('alu', [-0.27, 1.02, 0.4], [0.27, 1.02, 0.4], 0.012, false); B.tube('alu', [0, 1.0, 0.43], [0, 1.02, 0.4], 0.016);
  B.sym(s => { B.tube('trim', [s * 0.18, 1.02, 0.4], [s * 0.29, 1.02, 0.39], 0.018); B.tube('alu', [s * 0.15, 1.025, 0.41], [s * 0.2, 1.01, 0.5], 0.006); });
  B.cyl('chrome', 0.1, 1.04, 0.41, 0.02, 0.02); B.rbox('head', 0, 0.82, 0.55, 0.07, 0.06, 0.05, 0.02); B.box('tail', 0, 0.72, -0.62, 0.06, 0.04, 0.02);
  // fenders, rack / basket, chain guard, kickstand, chainring + chain
  for (const [z, a0] of [[0.55, 1.2], [-0.5, 0.1]]) B.add(new THREE.TorusGeometry(R + 0.035, 0.012, 3, 14, Math.PI * 0.55), share ? 'c:2a2c2e' : 'paint', vxMtx(0, R, z, 0, Math.PI / 2, 0, 1, 1, 2.6).multiply(vxMtx(0, 0, 0, 0, 0, a0)));
  if (share) { B.box('basket', 0, 0.95, 0.68, 0.36, 0.24, 0.3); B.box('c:2a2c2e', 0, 0.83, 0.68, 0.36, 0.01, 0.3); B.box('paint', 0.06, 0.38, -0.24, 0.02, 0.12, 0.5); }
  else { B.box('alu', 0, 0.72, -0.5, 0.14, 0.01, 0.34); B.sym(s => B.tube('alu', [s * 0.06, 0.72, -0.62], [s * 0.055, R, -0.5], 0.006)); }
  B.add(new THREE.TorusGeometry(0.095, 0.008, 4, 22), 'alu', vxMtx(0.045, 0.3, 0.02, 0, Math.PI / 2, 0));
  B.add(new THREE.TorusGeometry(1, 0.006, 3, 24), 'trim', vxMtx(0.05, 0.3, -0.24, 0, Math.PI / 2, 0, 0.27, 0.07, 1));
  B.tube('trim', [-0.05, 0.3, -0.05], [-0.1, 0.02, -0.18], 0.008);
  const geos = B.build();
  const wg = vxBikeWheelGeo(R, 0.02, 24);
  return {geos, wheels:[{x:0, y:R, z:0.55, r:R, front:true, mat:'wv', geo:wg}, {x:0, y:R, z:-0.5, r:R, mat:'wv', geo:wg}], model:'bike', crank:true, dims:{L:1.75, W:0.6, r:R}, ind:null};
}
function scooterTpl() {
  const B = VB(), R = 0.11;
  B.rbox('paint', 0, 0.12, -0.02, 0.17, 0.06, 0.66, 0.025); B.box('grip', 0, 0.152, -0.04, 0.15, 0.006, 0.56);
  B.tube('trim', [0, 0.15, 0.3], [0, 1.0, 0.38], 0.022, false); B.tube('alu', [0, 0.16, 0.31], [0, 0.42, 0.33], 0.03, false);
  B.tube('trim', [-0.25, 1.0, 0.38], [0.25, 1.0, 0.38], 0.014); B.sym(s => B.tube('seat', [s * 0.16, 1.0, 0.38], [s * 0.26, 1.0, 0.38], 0.02));
  B.rbox('trim', 0, 1.02, 0.36, 0.1, 0.03, 0.08, 0.012); B.box('display', 0, 1.04, 0.36, 0.06, 0.004, 0.045);
  B.rbox('head', 0, 0.82, 0.41, 0.06, 0.05, 0.03, 0.015);
  B.sym(s => B.tube('trim', [s * 0.03, 0.2, 0.33], [s * 0.03, R, 0.45], 0.01));
  B.add(new THREE.TorusGeometry(R + 0.025, 0.01, 3, 10, Math.PI * 0.6), 'trim', vxMtx(0, R, -0.43, 0, Math.PI / 2, 0, 1, 1, 3).multiply(vxMtx(0, 0, 0, 0, 0, Math.PI * 0.4)));
  B.box('tail', 0, 0.2, -0.53, 0.05, 0.02, 0.02); B.tube('trim', [-0.06, 0.1, -0.15], [-0.14, 0.01, -0.25], 0.006);
  const wg = vxBikeWheelGeo(R, 0.03, 0);
  return {geos:B.build(), wheels:[{x:0, y:R, z:0.45, r:R, front:true, mat:'wv', geo:wg}, {x:0, y:R, z:-0.43, r:R, mat:'wv', geo:wg}], model:'scooter', dims:{L:1.1, W:0.5, r:R}, ind:null};
}
function vxCrank() { // pedals: arms + platforms (rotate with v.g.userData.crank)
  if (VX.crank) return VX.crank; const B = VB();
  B.sym(s => { B.box('alu', s * 0.07, s * 0.08, 0, 0.02, 0.17, 0.02); B.box('trim', s * 0.11, s * 0.16, 0, 0.08, 0.02, 0.06); });
  return VX.crank = B.build();
}

// ------------------------------------------------------------------ public factory
function vxTemplate(type, vo) {
  const lod = vo.lod ? 1 : 0; if ((type === 'bus' || type === 'colectivo') && !vo.sign) { const rg = (typeof E !== 'undefined' && E.phase && E.phase.id) || ''; vo = Object.assign({}, vo, {sign:{delhi:'JANTAR MANTAR', rio:'COPACABANA', ba:'LA BOCA · 29', houston:'DOWNTOWN', paris:'RÉPUBLIQUE'}[rg] || 'CENTRO'}); }
  const k = [type, lod, vo.sign || '', vo.noAC ? 'n' : '', vo.logs ? 'l' : '', vo.share ? 'h' : ''].join('|'); VX.lod = lod;
  if (VX.T[k]) return VX.T[k];
  let t;
  if (VSPEC[type]) t = carTpl(type, lod);
  else if (type === 'bus' || type === 'colectivo') t = busTpl(type, vo, lod);
  else if (type === 'truck') t = truckTpl(vo, lod);
  else if (type === 'auto') t = autoTpl(lod);
  else if (type === 'bike') t = bikeTpl(vo);
  else if (type === 'scooter') t = scooterTpl();
  else t = carTpl('sedan', lod);
  if (lod) { // light model: everything that is not paint or glass becomes one vertex-coloured mesh (parked cars batch into a handful of draw calls)
    const keep = new Set(['paint', 'p2', 'sideR', 'sideL', 'glass', 'glassF', 'glassL', 'canvas', 'wv', 'head', 'tail', 'plate', 'chrome', 'grille', 'grilleB', 'grilleBus']), list = [];
    for (const k2 in t.geos) { if (keep.has(k2) || k2.startsWith('wheel')) continue; list.push([t.geos[k2], vxKeyColor(k2)]); delete t.geos[k2]; }
    if (list.length) t.geos.misc = vxConcat(list);
  }
  t.type = type; return VX.T[k] = t;
}
const VKC = {glassF:0x16222c, trim:0x141516, rubber:0x0d0d0e, under:0x18191a, seat:0x2a2b2e, liner:0x1e1f21, chrome:0xe8ebee, alu:0xb8bcc2, mirror:0x9aa8b4, grille:0x1a1c1e, grilleB:0xb0b4b8, grilleT:0x9a9ea2, grilleBus:0x1e2124, head:0xf6f2e2, tail:0xb81010, amber:0xe88a10, plate:0xf0f0ea, wood:0x6a4a2e, bark:0x5a4632, endgrain:0xc8a070, lbR:0xc81e1e, lbB:0x1d3fb0, redOn:0xe02818, display:0x2a8aa0, grip:0x18191a, basket:0x2a2a2a};
function vxKeyColor(k) { if (VKC[k] !== undefined) return VKC[k]; if (k.startsWith('c:')) return parseInt(k.slice(2), 16); if (k.startsWith('sign:')) return parseInt(k.split('|')[1].slice(1), 16); return 0x333333; }
function vxConcat(list) {
  const p = [], n = [], u = [], c = [];
  for (const [g, hex] of list) { const col = new THREE.Color(hex).convertSRGBToLinear(), pa = g.attributes.position.array, na = g.attributes.normal.array; for (let i = 0; i < pa.length; i++) { p.push(pa[i]); n.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) { u.push(0, 0); c.push(col.r, col.g, col.b); } g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); out.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); out.computeBoundingSphere(); return out;
}
const VSHG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// under a bicycle or a motorbike: only where the two tyres touch the ground, and a breath of shade between them (the real shape is drawn by the sun's own shadow)
function vxShadowSlim() { return vxM('cshadowS', () => { const t = vxX('cshadowST', 64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const el = (cy, rx, ry, a) => { g.save(); g.translate(w / 2, cy); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.45, `rgba(0,0,0,${a * 0.55})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }; el(h * 0.27, w * 0.2, h * 0.12, 0.6); el(h * 0.73, w * 0.2, h * 0.12, 0.6); el(h * 0.5, w * 0.3, h * 0.3, 0.2); }); return new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2}); }); }
function vxShadowMat() { return vxM('cshadow', () => { const t = vxX('cshadowT', 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h);
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
    for (let i = 0; i < 16; i++) { const k = i / 15, ix = 4 + k * 26, iy = 3 + k * 16; g.fillStyle = 'rgba(0,0,0,.075)'; rr(ix, iy, w - 2 * ix, h - 2 * iy, 26 - k * 18); g.fill(); } });
  vxClamp(t); return new THREE.MeshBasicMaterial({map:t, color:0xffffff, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2}); }); }
const VNOSHADOW = new Set(['glass', 'glassF', 'glassL', 'plate', 'mirror', 'head', 'tail', 'amber', 'display', 'seat', 'grille', 'grilleB', 'grilleBus']);
// the electric car's finish: pearl paint under a deep clear coat, dark reflective glass, gloss-black trim instead of chrome (own materials, other cars untouched)
function evFinish(meshes) {
  const own = (k, f) => { const m = meshes[k]; if (!m) return; m.material = m.material.clone(); f(m.material); m.material.needsUpdate = true; };
  const sp = VSPEC.ev, sideAO = (t) => { if (!t || !t.image) return t; const c = document.createElement('canvas'); c.width = t.image.width; c.height = t.image.height; const g = c.getContext('2d'); g.drawImage(t.image, 0, 0, c.width, c.height);
      const w = c.width, h = c.height, X = x => (x / sp.L + 0.5) * w, Y = y => (1 - y / sp.H) * h;
      let gr = g.createLinearGradient(0, Y(0.62), 0, Y(0.26)); gr.addColorStop(0, 'rgba(40,46,56,0)'); gr.addColorStop(1, 'rgba(40,46,56,.55)'); g.fillStyle = gr; g.fillRect(0, Y(0.62), w, Y(0.26) - Y(0.62));   // lower body falls into shade
      gr = g.createLinearGradient(0, Y(0.95), 0, Y(0.7)); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,.0)'); gr.addColorStop(0.62, 'rgba(110,120,135,.35)'); gr.addColorStop(1, 'rgba(120,130,145,0)'); g.fillStyle = gr; g.fillRect(0, Y(0.95), w, Y(0.7) - Y(0.95));   // shoulder line catches a reflection
      for (const ax of [sp.xf, sp.xr]) { const r = g.createRadialGradient(X(ax), Y(0.35), (sp.r + 0.02) / sp.L * w, X(ax), Y(0.35), (sp.r + 0.22) / sp.L * w); r.addColorStop(0, 'rgba(20,24,30,.6)'); r.addColorStop(1, 'rgba(20,24,30,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }   // arches
      const n = new THREE.CanvasTexture(c); n.encoding = t.encoding; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset.copy(t.offset); n.anisotropy = 8; return n; };
  for (const k of ['sideL', 'sideR']) own(k, m => { m.map = sideAO(m.map); });
  own('paint', m => { m.color.multiplyScalar(0.94); });
  for (const k of ['paint', 'sideL', 'sideR']) own(k, m => { m.metalness = 0.2; m.roughness = 0.2; if (m.clearcoat !== undefined) { m.clearcoat = 1; m.clearcoatRoughness = 0.03; } m.envMapIntensity = 1.75; if (m.sheen !== undefined) m.reflectivity = 0.75; });
  for (const k of ['glass', 'glassF']) own(k, m => { m.color = lin(0x0b151d); m.roughness = 0.02; m.metalness = 0.65; m.envMapIntensity = 2.4; m.opacity = 0.88; });
  own('chrome', m => { m.color = lin(0x15171a); m.metalness = 0.75; m.roughness = 0.22; m.envMapIntensity = 1.6; });
  own('trim', m => { m.roughness = Math.min(m.roughness, 0.3); m.envMapIntensity = 1.3; });
  own('mirror', m => { m.envMapIntensity = 1.5; });
}
// ---- Tripo3D vehicle models: one textured body + separate wheels per type, painted through a mask (white paint in the texture -> any colour)
// the commonest types are Tripo models generated in their own colours, retextured texel by texel (clean paint, glass, satin trim, lamps, tyres, rims) and painted through a mask;
// VXG.V lists each type's variants with the paint they were made in. Police, truck, tuk-tuk, bike and scooter keep a single masked model.
const VXG = {files:['police', 'truck', 'tuktuk', 'bike', 'scooter', 'sedan_silver', 'sedan_blue', 'sedan_red', 'suv_white', 'suv_black', 'pickup_grey', 'pickup_red', 'taxi_yellow', 'taxi_blackyellow', 'bus_blue', 'bus_white'], T:{}, ready:false, wait:[], mats:{},
  map:{sedan:'sedan', suv:'suv', pickup:'pickup', bus:'bus', colectivo:'bus', truck:'truck', auto:'tuktuk', taxiBA:'taxi', taxiRio:'taxi', police:'police', bike:'bike', scooter:'scooter'},
  V:{sedan:[{k:'sedan_silver', p:0xa9adb2}, {k:'sedan_blue', p:0x1c2b4d}, {k:'sedan_red', p:0xb3121c}], suv:[{k:'suv_white', p:0xeceeee}, {k:'suv_black', p:0x141618}],
    pickup:[{k:'pickup_grey', p:0x4d5257}, {k:'pickup_red', p:0xb5161e}], bus:[{k:'bus_blue', p:0x1d3f8f}]}};
VXG.load = (done) => {
  if (VXG.ready) return done(); VXG.wait.push(done); if (VXG.wait.length > 1) return;
  let left = VXG.files.length; const fin = () => { if (VXG.ready || --left > 0) return; VXG.ready = true; const w = VXG.wait; VXG.wait = []; w.forEach(f => f()); };
  setTimeout(() => { left = 0; fin(); }, 25000);   // never hold the game up: types still missing keep their procedural model
  for (const k of VXG.files) { try { loadGlb('models/veh/' + k + '.glb', gl => { try { VXG.prep(k, gl); } catch (e) { console.warn('veh glb', k, e); } fin(); }); } catch (e) { fin(); } }
};
// the sedans' rear windows came out of Tripo a flat light grey (they read as white paint in the sun): their texels are darkened to a smoked glass,
// found as the low-saturation texels of the upward-facing triangles between the roof and the boot lid; the texture keeps a trace of its own shading
VXG.REARGLASS = {sedan_silver:{z:[-1.96, -1.2], lum:[112, 186]}, sedan_blue:{z:[-2.02, -1.18], lum:[112, 196]}, sedan_red:{z:[-2.12, -1.16], lum:[120, 200]}};
VXG.darkGlass = (map, geo, o) => {
  const im = map.image, W = im.width, H = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
  const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const m = mk.getContext('2d'); m.fillStyle = m.strokeStyle = '#fff'; m.lineWidth = 3; m.lineJoin = 'round';
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, n = (I ? I.count : P.count) / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let t = 0; t < n; t++) { const ia = I ? I.getX(t * 3) : t * 3, ib = I ? I.getX(t * 3 + 1) : t * 3 + 1, ic = I ? I.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(P, ia); b.fromBufferAttribute(P, ib); c.fromBufferAttribute(P, ic); const cz = (a.z + b.z + c.z) / 3, cy = (a.y + b.y + c.y) / 3;
    if (cz < o.z[0] || cz > o.z[1] || cy < 0.95) continue; b.sub(a); c.sub(a); const nr = b.cross(c).normalize(); if (nr.y < 0.8) continue;
    m.beginPath(); [ia, ib, ic].forEach((i, j) => { const u = U.getX(i) * W, v = U.getY(i) * H; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); j ? m.lineTo(u, v) : m.moveTo(u, v); }); m.closePath(); m.fill(); m.stroke(); }
  if (x1 <= x0) return;
  const bx = Math.max(0, Math.floor(x0) - 4), by = Math.max(0, Math.floor(y0) - 4), bw = Math.min(W, Math.ceil(x1) + 4) - bx, bh = Math.min(H, Math.ceil(y1) + 4) - by;
  const D = x.getImageData(bx, by, bw, bh), d = D.data, M = m.getImageData(bx, by, bw, bh).data, ramp = (v, e0, e1) => Math.max(0, Math.min(1, (v - e0) / (e1 - e0))), TO = [50, 55, 60];
  for (let i = 0; i < d.length; i += 4) { if (!M[i]) continue; const r = d[i], g = d[i + 1], bl = d[i + 2], mx = Math.max(r, g, bl), l = (r + g + bl) / 3, s = mx ? (mx - Math.min(r, g, bl)) / mx : 0;
    const w = M[i] / 255 * ramp(s, 0.16, 0.08) * ramp(l, o.lum[0], o.lum[0] + 14) * ramp(l, o.lum[1], o.lum[1] - 14); if (w <= 0) continue;
    for (let k = 0; k < 3; k++) d[i + k] = d[i + k] + (TO[k] + (d[i + k] - l) * 0.3 + (l - 155) * 0.25 - d[i + k]) * w; }
  x.putImageData(D, bx, by); map.image = cv; map.needsUpdate = true;
};
VXG.prep = (k, gl) => {   // body + wheel<i> nodes (each wheel mesh centred on its axle); texture = cleaned albedo, emissive slot = masks (R paint, G glass, B lamps); AO per vertex from VXG_AO
  let body = null; const wheels = [], doors = []; gl.scene.updateMatrixWorld(true); const AO = (window.VXG_AO || {})[k] || {};
  const addAO = (geo, key) => { const b64 = AO[key]; if (!b64) return; const bin = atob(b64), n = geo.attributes.position.count; if (bin.length !== n) return; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = bin.charCodeAt(i) / 255; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = v; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
  gl.scene.traverse(o => { if (!o.isMesh) return; const dn = /^door_(\w+?)_(\d)_(-?1)/.exec(o.name) || /^door_(\w+?)_(\d)_(-?1)/.exec(o.parent.name || '');
    if (dn) { const p = new THREE.Vector3(); o.getWorldPosition(p); doors.push({key:dn[1], dir:+dn[3], x:p.x, y:p.y, z:p.z, geo:o.geometry}); return; }
    const nm = /^(body|wheel\d+)/.exec(o.name) ? o.name : o.parent.name; const key = (/^(body|wheel\d+)/.exec(nm) || [])[1]; if (!key) return; addAO(o.geometry, key);
    if (key === 'body') body = o; else { const p = new THREE.Vector3(); o.getWorldPosition(p); wheels.push({x:p.x, y:p.y, z:p.z, r:p.y, geo:o.geometry}); } });
  if (!body) return; const map = body.material.map, mask = body.material.emissiveMap, mask2 = body.material.metalnessMap || body.material.roughnessMap;
  if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 8; } for (const t of [mask, mask2]) if (t) { t.encoding = THREE.LinearEncoding; t.anisotropy = 4; }
  if (map && map.image && VXG.REARGLASS[k]) try { VXG.darkGlass(map, body.geometry, VXG.REARGLASS[k]); } catch (e) { console.warn('rear glass', k, e); }
  // a model without masks is a Tripo model exactly as generated: its own material, only given the scene's reflections
  // (their pictures carry baked light, which washed the paint out in the sun: the tones are deepened once, and the shine comes from a smoother lacquer that mirrors the sky)
  let mat0 = null; if (!mask) { if (map && map.image) try { const I = map.image, c = document.createElement('canvas'); c.width = I.width; c.height = I.height; const g = c.getContext('2d'); g.drawImage(I, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = /white|silver|police|yellow/.test(k) ? 0.34 : 0.72; g.drawImage(I, 0, 0); map.image = c; map.needsUpdate = true; } catch (e) { console.warn('paint', k, e); }
    mat0 = body.material.clone(); const env = vxEnv(); if (env) { mat0.envMap = env; mat0.envMapIntensity = 0.62; } if (!/bike|scooter|tuktuk/.test(k)) { mat0.roughness = 0.3; mat0.color.setScalar(0.94); } mat0.needsUpdate = true; }
  const pw = (window.VXG_WH || {})[k];   // bikes and scooters: their wheels are drawn (round, with spokes), at the Tripo wheels' axles
  const wtD = (window.VXG_WT || {})[k]; let wt = null;   // cars: the Tripo wheel faces, baked into tiles, worn by drawn tyres
  if (wtD) { wt = new THREE.TextureLoader().load(wtD.img); wt.encoding = THREE.sRGBEncoding; wt.anisotropy = 8; wt.n = wtD.n; }
  VXG.T[k] = {geo:body.geometry, map, mask, mask2, wheels, doors, mat0, pw, wt, bb:k === 'bike' ? [0.285, -0.07] : null};   // bb: the bike's bottom bracket (height, z), where its pedals turn
};
// a drawn wheel that turns true: tyre (with a sidewall bead), rim, hub, and for a bicycle 32 laced spokes / for a scooter a five-spoke alloy
VXG.wheelMats = () => VXG._wm || (VXG._wm = (() => { const env = vxEnv(), tyre = new THREE.MeshStandardMaterial({color:0x17181a, roughness:0.88, metalness:0}),
  rim = new THREE.MeshStandardMaterial({color:0xc9ccd2, roughness:0.28, metalness:0.85}), dark = new THREE.MeshStandardMaterial({color:0x3a3d42, roughness:0.45, metalness:0.6});
  if (env) { rim.envMap = env; dark.envMap = env; rim.envMapIntensity = 1.2; } return {tyre, rim, dark, spoke:new THREE.LineBasicMaterial({color:0xb5b9bf})}; })());
VXG.drawWheel = (kind, r, w) => {
  const M = VXG.wheelMats(), G = new THREE.Group(), bike = kind === 'bike', t = bike ? 0.042 : r * 0.3;   // tyre section
  const tor = (R, tube, m) => { const q = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 10, 48), m); q.rotation.y = Math.PI / 2; q.castShadow = true; G.add(q); return q; };
  tor(r - t / 2, t / 2, M.tyre);
  if (bike) {
    tor(r - t - 0.006, 0.009, M.rim);   // rim
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 12), M.dark); hub.rotation.z = Math.PI / 2; G.add(hub);
    const pts = [], Rr = r - t - 0.008;   // 32 spokes laced from the two hub flanges, tangential
    for (let i = 0; i < 32; i++) { const side = i % 2 ? 1 : -1, a0 = i / 32 * Math.PI * 2, a1 = a0 + side * 0.32;
      pts.push(side * 0.035, Math.sin(a0) * 0.03, Math.cos(a0) * 0.03, 0, Math.sin(a1) * Rr, Math.cos(a1) * Rr); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); G.add(new THREE.LineSegments(g, M.spoke));
  } else if (kind === 'bus' || kind === 'tuktuk' || kind === 'truck' || kind === 'police') {   // a tyre with a square shoulder, a pressed-steel rim with its nuts and hub cap
    G.clear(); const bus = kind === 'bus' || kind === 'truck', wt = w, ri = r * (bus ? 0.6 : kind === 'police' ? 0.64 : 0.58), sh = r * (kind === 'police' ? 0.1 : 0.07);
    const prof = [[ri, -wt / 2], [r - sh, -wt / 2], [r, -wt / 2 + sh], [r, wt / 2 - sh], [r - sh, wt / 2], [ri, wt / 2]].map(([a, b]) => new THREE.Vector2(a, b));
    const ty = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), M.tyre); ty.rotation.z = Math.PI / 2; ty.castShadow = true; G.add(ty);
    const face = (rad, depth, m, x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, depth, 32), m); c.rotation.z = Math.PI / 2; c.position.x = x; G.add(c); return c; };
    const rimM = bus ? M.rim : M.dark, nN = bus ? 10 : kind === 'police' ? 5 : 4; face(ri, wt * 0.86, rimM, 0); face(ri * 0.55, wt * 0.9, M.dark, 0); face(ri * 0.3, wt * 0.98, kind === 'police' ? M.rim : rimM, 0);
    for (let i = 0; i < nN; i++) { const a = i / nN * Math.PI * 2, n = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.025, r * 0.025, wt, 6), M.rim); n.rotation.z = Math.PI / 2; n.position.set(0, Math.sin(a) * ri * 0.42, Math.cos(a) * ri * 0.42); G.add(n); }
  } else {   // scooter: solid alloy wheel with five spokes
    const ri = r - t, disc = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, Math.min(w, 0.05) * 0.6, 24), M.dark); disc.rotation.z = Math.PI / 2; G.add(disc);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w, 0.05) * 0.8, ri * 0.95, 0.02), M.rim); b.rotation.x = i / 5 * Math.PI * 2; b.position.set(0, Math.cos(i / 5 * Math.PI * 2) * ri * 0.48, Math.sin(i / 5 * Math.PI * 2) * ri * 0.48); G.add(b); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(ri * 0.25, ri * 0.25, Math.min(w, 0.05), 16), M.rim); hub.rotation.z = Math.PI / 2; G.add(hub); }
  return G;
};
// a car wheel that turns true: a round tyre (rounded shoulders, its rubber the colour of the Tripo tyre) whose outer face is the Tripo wheel itself, baked flat from the side
VXG.texWheel = (T, w) => {
  const G = new THREE.Group(), r = w.r, hw = w.w / 2, sd = w.side;
  let M = T._twm; if (!M) { const env = vxEnv(); M = T._twm = {face:new THREE.MeshStandardMaterial({map:T.wt, roughness:0.5, metalness:0.15}), tyres:{}}; if (env) { M.face.envMap = env; M.face.envMapIntensity = 0.55; } }
  const tc = w.tyre.join(','), tm = M.tyres[tc] || (M.tyres[tc] = (() => { const c = new THREE.Color().setRGB(...w.tyre); c.convertSRGBToLinear(); return new THREE.MeshStandardMaterial({color:c, roughness:0.9, metalness:0}); })());
  const ri = r * 0.6, sh = r * 0.11;   // the tyre: tread and both sidewalls, shoulders rounded
  const prof = [[ri, -hw], [r - sh, -hw], [r - sh * 0.3, -hw + sh * 0.25], [r, -hw + sh], [r, hw - sh], [r - sh * 0.3, hw - sh * 0.25], [r - sh, hw], [ri, hw]].map(([a, b]) => new THREE.Vector2(a, b));
  const ty = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), tm); ty.rotation.z = -Math.PI / 2; ty.castShadow = true; G.add(ty);
  const disc = (x, rad, m, uv) => {   // a flat disc across the wheel at x, facing out of the car on its side
    const n = 48, pos = [x, 0, 0], uvs = [], idx = [], nor = [];
    if (uv) uvs.push((w.k + 0.5) / T.wt.n, 0.5);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, y = Math.sin(a) * rad, z = Math.cos(a) * rad; pos.push(x, y, z); if (uv) uvs.push((w.k + 0.5 + z / (2 * r)) / T.wt.n, 0.5 + y / (2 * r)); }
    for (let i = 0; i <= n + 1; i++) nor.push(Math.sign(x), 0, 0);
    for (let i = 1; i <= n; i++) x > 0 ? idx.push(0, i + 1, i) : idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); const q = new THREE.Mesh(g, m); G.add(q); return q; };
  disc(sd * (hw + 0.003), r * 0.985, M.face, true);   // the Tripo wheel, as seen from outside
  disc(-sd * (hw - 0.002), ri * 1.02, tm, false);      // the inner side: rubber
  return G;
};
// rear lamps and their turn signals. Cars wear their own tail lamps (cut from the Tripo texture: a fine mesh on the lamp's surface, soft at its edges,
// with a coordinate running from the inner end to the outer); a bus, the truck, the police car and the tuk-tuk get lamp units drawn to fit their rear
VXG.haloTex = () => VXG._halo || (VXG._halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })());
VXG.lampShape = (u, sd, z, overlay) => {   // a drawn lamp's outline (rounded rectangle or round), flat at z
  const xa = Math.min(sd * u.x0, sd * u.x1), xb = Math.max(sd * u.x0, sd * u.x1), sh = new THREE.Shape();
  if (u.sh === 'round') sh.absellipse((xa + xb) / 2, (u.y0 + u.y1) / 2, (xb - xa) / 2, (u.y1 - u.y0) / 2, 0, Math.PI * 2, false, 0);
  else { const r = Math.min(0.018, (xb - xa) / 4, (u.y1 - u.y0) / 4); sh.moveTo(xa + r, u.y0); sh.lineTo(xb - r, u.y0); sh.quadraticCurveTo(xb, u.y0, xb, u.y0 + r); sh.lineTo(xb, u.y1 - r); sh.quadraticCurveTo(xb, u.y1, xb - r, u.y1); sh.lineTo(xa + r, u.y1); sh.quadraticCurveTo(xa, u.y1, xa, u.y1 - r); sh.lineTo(xa, u.y0 + r); sh.quadraticCurveTo(xa, u.y0, xa + r, u.y0); }
  const g = new THREE.ShapeGeometry(sh, 10); g.translate(0, 0, z);
  if (overlay) { const P = g.attributes.position, n = P.count, a = new Float32Array(n), t = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = 1; t[i] = (Math.abs(P.getX(i)) - u.x0) / (u.x1 - u.x0); } g.setAttribute('aA', new THREE.BufferAttribute(a, 1)); g.setAttribute('aT', new THREE.BufferAttribute(t, 1)); }
  return g;
};
VXG.lampLens = (LP, body) => {   // drawn lamp units, always there: a dark housing and the lens (amber, red, clear)
  const M = VXG._lensM || (VXG._lensM = {amber:new THREE.MeshStandardMaterial({color:0xd8820f, emissive:0x3a1c00, roughness:0.22, metalness:0.05, side:THREE.DoubleSide}),
    red:new THREE.MeshStandardMaterial({color:0xa3121a, emissive:0x4a0207, roughness:0.22, metalness:0.05, side:THREE.DoubleSide}), white:new THREE.MeshStandardMaterial({color:0xe6e8ea, roughness:0.15, metalness:0.2, side:THREE.DoubleSide}),
    house:new THREE.MeshStandardMaterial({color:0x16171a, roughness:0.6, metalness:0.2})});
  for (const u of LP.units) for (const sd of [1, -1]) { const z = sd > 0 ? u.zL : u.zR; if (z == null) continue;
    const h = new THREE.Mesh(VG.box, M.house); h.scale.set(u.x1 - u.x0 + 0.03, u.y1 - u.y0 + 0.03, 0.05); h.position.set(sd * (u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, z + 0.017); body.add(h);
    body.add(new THREE.Mesh(VXG.lampShape(u, sd, z - 0.01, false), M[u.col])); }
};
VXG.lampMat = () => new THREE.ShaderMaterial({uniforms:{uOn:{value:0}, uSw:{value:1}, uSeq:{value:0}, uCol:{value:new THREE.Color(1.0, 0.5, 0.06)}},
  vertexShader:'attribute float aA; attribute float aT; varying float vA; varying float vT; void main() { vA = aA; vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader:'uniform float uOn; uniform float uSw; uniform float uSeq; uniform vec3 uCol; varying float vA; varying float vT; void main() { float s = uSeq > 0.5 ? smoothstep(vT - 0.1, vT + 0.02, uSw) : 1.0; float a = vA * uOn * s; if (a < 0.004) discard; gl_FragColor = vec4(uCol * (1.3 + 0.9 * vA) * a, a); }',
  transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4});
VXG.lampMirror = (D) => { const p = D.p.slice(), i = D.i.slice(); for (let k = 0; k < p.length; k += 3) p[k] = -p[k]; for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } return {p, a:D.a, t:D.t, i, c:[-D.c[0], D.c[1], D.c[2]], e:D.e}; };
VXG.lampRig = (LP, s, parent) => {   // one side's turn signal: the lit lamp and a soft glow around it
  const sd = s === 'L' ? 1 : -1; let geo, c, e;
  if (LP.drawn) { const u = LP.units.find(u => u.ind), z = u && (sd > 0 ? u.zL : u.zR); if (!u || z == null) return {set() {}}; geo = u['_g' + s] || (u['_g' + s] = VXG.lampShape(u, sd, z - 0.014, true)); c = [sd * (u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, z]; e = [u.x1 - u.x0, u.y1 - u.y0]; }
  else { const D = s === 'R' && LP.L ? (LP._RM || (LP._RM = VXG.lampMirror(LP.L))) : LP[s]; if (!D) return {set() {}};   // the right lamp is the left one mirrored: both sides alike, whatever the texture detection found
    geo = D._g || (D._g = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(D.a, 1)); g.setAttribute('aT', new THREE.Float32BufferAttribute(D.t, 1)); g.setIndex(D.i); return g; })()); c = D.c; e = D.e; }
  const G = new THREE.Group(), mat = VXG.lampMat(); mat.uniforms.uSeq.value = LP.seq ? 1 : 0; const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; G.add(m);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map:VXG.haloTex(), color:0xff9a18, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true, opacity:0}));
  halo.position.set(c[0], c[1], c[2] - 0.06); const hs = Math.max(e[0], e[1]) * 1.1 + 0.16; halo.scale.set(hs, hs, 1); halo.renderOrder = 4; G.add(halo); G.visible = false; parent.add(G);
  return {set(on, sw) { G.visible = on > 0.004; mat.uniforms.uOn.value = on; mat.uniforms.uSw.value = sw; halo.material.opacity = on * 0.5; }};
};
VXG.pick = (type, color) => {   // which variant carries the requested colour: the one made in the nearest paint (its shape), painted in the colour asked for; generic traffic also shows the variants' own paints now and then
  if (type === 'ev') return {k:'sedan_silver', col:color};   // the heroine's car in Houston: the Tripo silver sedan as generated
  if (type === 'taxiRio') return {k:'taxi_yellow', col:0xf2c200}; if (type === 'taxiBA') return {k:'taxi_blackyellow', col:0x131416};
  const L = (VXG.V[VXG.map[type]] || []).filter(v => VXG.T[v.k]); if (!L.length) return null;
  if (['sedan', 'suv', 'pickup'].includes(type) && !window.VXG_FIXED && Math.random() < 0.35) { const v = L[Math.random() * L.length | 0]; return {k:v.k, col:v.p}; }
  const c = new THREE.Color(color), d = v => { const q = new THREE.Color(v.p); return (q.r - c.r) ** 2 * 0.3 + (q.g - c.g) ** 2 * 0.55 + (q.b - c.b) ** 2 * 0.15; };
  return {k:L.reduce((a, b) => d(b) < d(a) ? b : a).k, col:color};
};
// automotive finishes: the caller's colour becomes a real paint (metallic, solid or pearl) with its own gloss; generic cars get extra variety and some two-tone roofs
VXG.PAL = [[0xf2f1ec, 'pearl'], [0xe4e6e8, 'solid'], [0xb8bcc1, 'metal'], [0x8e959d, 'metal'], [0x50555c, 'metal'], [0x2e3237, 'metal'], [0x121416, 'gloss'],
  [0x173462, 'metal'], [0x2b5a8c, 'metal'], [0x0f1d38, 'metal'], [0x9e1220, 'metal'], [0xc41f2a, 'solid'], [0x5a1420, 'metal'], [0x1d3a2b, 'metal'], [0x3f6b52, 'metal'],
  [0x6e6a4e, 'metal'], [0xc9b28e, 'metal'], [0x7a5a3e, 'metal'], [0xd8661c, 'solid'], [0xe9b30f, 'solid'], [0x3a2f5a, 'metal']];
VXG.finish = (color, type, C, fixed) => {
  const c = new THREE.Color(color), hsl = {}; c.getHSL(hsl); let kind;
  if (hsl.s < 0.14) kind = hsl.l > 0.86 ? 'pearl' : hsl.l > 0.16 ? 'metal' : 'gloss';
  else if (hsl.h > 0.07 && hsl.h < 0.18) kind = 'solid';
  else { kind = 'metal'; hsl.s = Math.min(hsl.s, 0.82); hsl.l = THREE.MathUtils.clamp(hsl.l, 0.14, 0.52); c.setHSL(hsl.h, hsl.s, hsl.l); }
  const generic = ['sedan', 'suv', 'pickup', 'truck'].includes(type) && !window.VXG_FIXED && !fixed, R = Math.random();
  if (generic && R < 0.4) { const p = VXG.PAL[Math.random() * VXG.PAL.length | 0]; c.set(p[0]); kind = p[1]; }   // more variety than the map's short list
  let roof = null;
  if (type === 'taxiBA') roof = C.color2;
  else if (type === 'bus' || type === 'colectivo') { const h = {}; c.getHSL(h); roof = (h.s > 0.5 && h.h > 0.1 && h.h < 0.18) || h.l > 0.85 ? c.getHex() : 0xf0f0ec; }   // white belt and roof; a school bus is yellow all over
  else if ((type === 'suv' && Math.random() < 0.35) || (type === 'sedan' && Math.random() < 0.12)) roof = 0x15171a;
  const F = {pearl:[0.12, 0.2], solid:[0.03, 0.24], metal:[0.55, 0.3], gloss:[0.25, 0.16]}[kind];
  return {col:c.getHex(), roof:roof === null ? c.getHex() : roof, metal:F[0], rough:F[1], kind};
};
VXG.mat = (T, k, f, soft) => {   // soft: the Tripo variants' bodies are not perfectly fair, so their reflections are kept softer   // one physical material per model and finish: clear-coated paint (+ roof colour) where mask 1 says paint, glossy dark glass, glowing lamps; mask 2 = roof, satin trim/rubber, bright metal
  const key = [k, f.col, f.roof, f.kind, soft ? 1 : 0].join('|'); if (VXG.mats[key]) return VXG.mats[key];
  const m = new THREE.MeshPhysicalMaterial({map:T.map, vertexColors:true, metalness:0.0, roughness:0.6, clearcoat:soft ? 0.42 : 0.62, clearcoatRoughness:soft ? 0.14 : 0.05, reflectivity:soft ? 0.32 : 0.42});
  const env = vxEnv(); if (env) { m.envMap = env; m.envMapIntensity = soft ? 0.5 : 0.72; }
  const U = {uPaint:{value:lin(f.col)}, uRoof:{value:lin(f.roof)}, uMask:{value:T.mask}, uMask2:{value:T.mask2 || T.mask}, uPM:{value:f.metal}, uPR:{value:f.rough}, uHas2:{value:T.mask2 ? 1 : 0}, uGR:{value:soft ? 0.06 : 0.07}, uPRmin:{value:soft ? 0.3 : 0.0}};
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uGR;\nuniform float uPRmin;\nuniform vec3 uPaint;\nuniform vec3 uRoof;\nuniform sampler2D uMask;\nuniform sampler2D uMask2;\nuniform float uPM;\nuniform float uPR;\nuniform float uHas2;\nvec3 vxMk;\nvec3 vxM2;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', 'vxMk = texture2D(uMask, vUv).rgb; vxM2 = texture2D(uMask2, vUv).rgb * uHas2;\n vec3 pc = mix(uPaint, uRoof, vxM2.r);\n diffuseColor.rgb *= mix(vec3(1.0), pc, vxMk.r);\n#include <color_fragment>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, max(uPR, uPRmin), vxMk.r); roughnessFactor = mix(roughnessFactor, 0.62, vxM2.g); roughnessFactor = mix(roughnessFactor, 0.2, vxM2.b); roughnessFactor = mix(roughnessFactor, uGR, vxMk.g);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, uPM, vxMk.r); metalnessFactor = mix(metalnessFactor, 0.92, vxM2.b);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vxMk.b * 0.9;')
      .replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * vxMk.r;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= mix(1.0, 0.45, vxMk.g) * mix(1.0, 0.5, vxM2.g);\n#include <aomap_fragment>'); };
  m.customProgramCacheKey = () => 'vxg4'; return (VXG.mats[key] = m);
};
// ---- the bus models have open window frames: polished, lightly tinted glass is set into them, on black rubber seals, with sliding panes on the sides and a two-part curved windscreen
VXG.busGlass = (clear) => { const key = clear ? 'gc' : 'gs'; if (VXG[key]) return VXG[key];
  const map = canvasTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); let G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, clear ? 'rgba(46,84,92,.42)' : 'rgba(30,58,66,.58)'); G.addColorStop(0.3, clear ? 'rgba(80,122,130,.2)' : 'rgba(44,78,86,.44)'); G.addColorStop(1, clear ? 'rgba(120,160,166,.16)' : 'rgba(62,98,106,.36)'); g.fillStyle = G; g.fillRect(0, 0, w, h);
    for (const [x, b, a] of [[0.18, 0.1, 0.34], [0.3, 0.03, 0.24], [0.68, 0.14, 0.26], [0.83, 0.025, 0.2]]) { const o = h * 0.55; g.beginPath(); g.moveTo(x * w + o, 0); g.lineTo((x + b) * w + o, 0); g.lineTo((x + b) * w - o * 0.4, h); g.lineTo(x * w - o * 0.4, h); g.closePath(); G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, 'rgba(255,255,255,' + a + ')'); G.addColorStop(0.75, 'rgba(255,255,255,' + a * 0.3 + ')'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fill(); } });
  const m = vxStd({map, color:0xffffff, metalness:0.15, roughness:0.03, transparent:true, side:THREE.DoubleSide, depthWrite:false}, 1.5); if (m.clearcoat !== undefined) { m.clearcoat = 1; m.clearcoatRoughness = 0.02; } return VXG[key] = m; };
VXG.glazeBus = (body, C, D) => { const X0 = -1.525, X1 = 1.49, Y0 = 1.33, Y1 = 2.57;
  if (!VXG.busG) { const G = (P, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const quads = (list) => { const P = [], U = [], I = []; for (const f of list) { const n = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...f[i]); U.push([0, 1, 1, 0][i], [0, 0, 1, 1][i]); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); } return G(P, U, I); };
    const pane = (x, z0, z1) => { const s = Math.sign(x); return s > 0 ? [[x, Y0, z1], [x, Y0, z0], [x, Y1, z0], [x, Y1, z1]] : [[x, Y0, z0], [x, Y0, z1], [x, Y1, z1], [x, Y1, z0]]; }, side = [], bars = [], end = [];
    const run = (x, a, b, n) => { const w = (b - a) / n; for (let i = 0; i < n; i++) { const z = a + i * w; side.push(pane(x, z, z + w)); if (i) bars.push([x + Math.sign(x) * 0.006, (Y0 + Y1) / 2, z, 0.028, Y1 - Y0, 0.05]); } for (const y of [Y0 + 0.02, Y1 - 0.02]) bars.push([x + Math.sign(x) * 0.004, y, (a + b) / 2, 0.024, 0.045, b - a]); for (const z of [a + 0.02, b - 0.02]) bars.push([x + Math.sign(x) * 0.004, (Y0 + Y1) / 2, z, 0.024, Y1 - Y0, 0.045]); };
    run(X1, -5.42, -1.06, 4); run(X1, 0.6, 3.66, 3); run(X0, -5.42, -1.04, 4); run(X0, -0.98, 0.64, 2); run(X0, 0.66, 3.66, 3);
    const curve = (x0, x1, ya, yb, zf, n) => { const P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t; for (let j = 0; j < 2; j++) { P.push(x, j ? yb : ya, zf(x, j)); U.push(t, j); } if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } return [P, U, I]; }, join = (L) => { const P = [], U = [], I = []; for (const [p, u, i] of L) { const n = P.length / 3; P.push(...p); U.push(...u); I.push(...i.map(q => q + n)); } return G(P, U, I); };
    const fz = (x, j) => 5.43 - 0.07 * Math.pow(Math.abs(x) / 1.42, 6) + (j ? 0 : 0.06), rz = (x) => -5.745 + 0.06 * Math.pow(Math.abs(x) / 1.32, 6);
    end.push(curve(-1.42, -0.012, 1.24, 2.56, fz, 12), curve(0.012, 1.42, 1.24, 2.56, fz, 12)); const rear = curve(1.32, -1.32, 1.63, 2.56, rz, 14);
    bars.push([0, 1.9, 5.465, 0.04, 1.32, 0.024], [0, 2.545, 5.44, 2.7, 0.045, 0.024], [0, 1.255, 5.5, 2.7, 0.045, 0.024], [0, 1.645, -5.76, 2.5, 0.04, 0.02], [0, 2.545, -5.76, 2.5, 0.04, 0.02]);
    const B = KIT.geo('bus_seal', b => { b.mat('rubber', 0.7, 0); for (const [x, y, z, w, h, d] of bars) b.box(w, h, d, x, y, z, 0x101316); b.mat('metal', 0.35, 0.7); for (const [x, z] of [[X1 + 0.012, -4.3], [X1 + 0.012, -2.1], [X1 + 0.012, 1.1], [X0 - 0.012, -4.3], [X0 - 0.012, -2.1], [X0 - 0.012, 1.1]]) b.box(0.016, 0.12, 0.03, x, 1.94, z + 0.12, 0xaab0b6); return b; });
    VXG.busG = {side:quads(side), end:join([...end, rear]), seal:B}; }
  const q = VXG.busG, a = new THREE.Mesh(q.side, VXG.busGlass(false)), e = new THREE.Mesh(q.end, VXG.busGlass(true)); a.name = e.name = 'glass'; a.renderOrder = e.renderOrder = 2; body.add(a, e); KIT.put(q.seal, body);
  /* the door leaves: two glass panels each, flush with the leaf, so they swing with it */
  for (const k in D || {}) for (const {h} of D[k]) { const m = h.children[0], G = m && m.geometry; if (!G) continue; if (!G.userData.gx) { G.computeBoundingBox(); const b = G.boundingBox, zc = (b.min.z + b.max.z) / 2, at = y => { const r = new THREE.Raycaster(new THREE.Vector3(3, y, zc), new THREE.Vector3(-1, 0, 0)), q2 = new THREE.Mesh(G, new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); q2.updateMatrixWorld(); const t = r.intersectObject(q2)[0]; return t ? t.point.x : b.max.x; }; G.userData.gx = {z:zc, w:b.max.z - b.min.z - 0.17, x:[at(1.95), at(0.98)]}; }
    const L = G.userData.gx; (k === 'front' ? [[1.92, 0.92]] : [[1.92, 0.92], [0.98, 0.7]]).forEach(([y, hh], i) => { const p = new THREE.Mesh(VXG.pane || (VXG.pane = new THREE.PlaneGeometry(1, 1)), VXG.busGlass(false)); p.scale.set(L.w, hh, 1); p.position.set(L.x[i] + 0.012, y, L.z); p.rotation.y = Math.PI / 2; p.renderOrder = 2; h.add(p); }); } };
function makeVehicle(type, color = 0xb3001b, vo = {}) {
  const tpl = vxTemplate(type, vo);
  const C = {tpl, color, vo, region:vo.region || (typeof E !== 'undefined' && E.phase && E.phase.id) || '', plateV:Math.random() * 3 | 0, color2:vo.color2 !== undefined ? vo.color2 : type === 'taxiBA' ? 0xf2c400 : tpl.color2 !== undefined ? tpl.color2 : 0xf2c400};
  if (type === 'auto') C.vo = Object.assign({commercial:true}, vo);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const meshes = {};
  for (const k in tpl.geos) {
    let mat, tint; const tintable = vo.lod && !vo.solo; // baked light models share white materials and get their colour per instance
    if (tintable && k === 'paint') { mat = vxM('paintW', () => vxCoat({color:0xffffff})); tint = color; }
    else if (tintable && (k === 'sideR' || k === 'sideL') && !tpl.livery) { mat = vxM('sideW' + tpl.model, () => vxCoat({color:0xffffff, map:vxSideTex(tpl.model, tpl.L, tpl.H, tpl.seams)})); tint = color; }
    else if ((k === 'sideR' || k === 'sideL') && (tpl.livery === 'car')) mat = vxCarLivery(C, k === 'sideL' ? 'L' : 'R');
    else if (k === 'wheelS') mat = vxResolve('wheel:steel', C);
    else if (k === 'canvas') mat = vxM('canvas' + C.color2, () => { const m = vxResolve('canvas', C).clone(); m.color = lin(C.color2); return m; });
    else mat = vxResolve(k, C);
    const m = new THREE.Mesh(tpl.geos[k], mat); m.castShadow = !VNOSHADOW.has(k); m.receiveShadow = true; m.name = k; if (tint !== undefined) m.userData.tint = tint; body.add(m); meshes[k] = m;
  }
  if (tpl.dims && !vo.noContact) { const d = tpl.dims, slim = d.W < 1.05, cs = new THREE.Mesh(VSHG, slim ? vxShadowSlim() : vxShadowMat()); if (slim) cs.scale.set(0.62, 1, d.L + 0.5); else cs.scale.set(d.W + 0.55, 1, d.L + 0.7); cs.position.y = 0.035; cs.renderOrder = 1; cs.name = 'cshadow'; g.add(cs); }
  const wheels = [], front = [];
  for (const w of tpl.wheels) {
    const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); g.add(pivot);
    const wm = new THREE.Mesh(w.geo, vxResolve(w.mat, C)); wm.castShadow = true; wm.receiveShadow = true; wm.userData.r = w.r; pivot.add(wm);
    wheels.push(wm); if (w.front) front.push(pivot);
  }
  if (tpl.crank) { const cg = new THREE.Group(); cg.position.set(0, 0.3, 0.02); body.add(cg); const cb = vxCrank(); for (const k in cb) { const m = new THREE.Mesh(cb[k], vxResolve(k, C)); m.castShadow = true; cg.add(m); } g.userData.crank = cg; }
  // brake lights, blinkers, police lights: per-instance materials only when they are first used
  let ownTail = null, ind = null, indT = 0, indOn = null, lbT = 0, LP = null, lampOn = null;   // LP: a Tripo model's own rear lamps (shape and place), lampOn: their blinkers
  const brake = (on) => { const t = meshes.tail; if (!t) return; if (!ownTail) { ownTail = t.material.clone(); t.material = ownTail; } ownTail.emissiveIntensity = on ? 2.4 : 0.45; };
  const indicate = (side) => { // 'L', 'R' or null
    if (side === ind) return; ind = side; indT = 0;
    if (LP) { if (side && !lampOn) lampOn = {L:VXG.lampRig(LP, 'L', body), R:VXG.lampRig(LP, 'R', body)}; if (lampOn) { lampOn.L.set(0, 0); lampOn.R.set(0, 0); } return; }
    if (side && !indOn && tpl.ind) { indOn = {}; for (const s of ['L', 'R']) indOn[s] = tpl.ind[s].map(p => { const m = new THREE.Mesh(VG.sph, vxResolve('amberOn', C)); m.scale.set(0.06, 0.05, 0.05); m.position.set(...p); m.visible = false; body.add(m); return m; }); }
    if (indOn) for (const s of ['L', 'R']) indOn[s].forEach(m => m.visible = false);
  };
  const tick = (dt) => {
    if (ind && lampOn) {   // a blink every 0.74 s: an incandescent lamp glows up and fades; a modern one sweeps outwards along its lamp, holds, and goes out
      indT += dt; const ph = indT % 0.74, S = THREE.MathUtils.smoothstep, on = LP.seq ? 1 - S(ph, 0.44, 0.54) : S(ph, 0, 0.07) * (1 - S(ph, 0.38, 0.5)), sw = Math.min(1.2, ph / 0.3);
      for (const s of ['L', 'R']) lampOn[s].set(ind === s || ind === 'H' ? on : 0, sw); }
    if (ind && indOn) { indT += dt; const on = (indT % 0.72) < 0.4; for (const s of ['L', 'R']) indOn[s].forEach(m => m.visible = on && (ind === s || ind === 'H')); }
    if (tpl.lightbar && meshes.lbR) { lbT += dt; const a = Math.sin(lbT * 12) > 0; meshes.lbR.material = vxResolve(a ? 'redOn' : 'c:5a1010', C); meshes.lbB.material = vxResolve(a ? 'c:101a5a' : 'blueOn', C); }
  };
  if (tpl.lightbar) { meshes.lbR && (meshes.lbR.material = vxResolve('redOn', C)); meshes.lbB && (meshes.lbB.material = vxResolve('c:101a5a', C)); }
  const VP = !vo.proc && (vo.variant && VXG.T[vo.variant] ? {k:vo.variant} : VXG.pick(type, color)), TN = VP && VXG.T[VP.k];
  if (TN) {   // retextured Tripo variant
    for (const k in meshes) { body.remove(meshes[k]); delete meshes[k]; }
    wheels.forEach(w => g.remove(w.parent)); wheels.length = 0; front.length = 0;
    const vmat = TN.mat0 || VXG.mat(TN, VP.k, VXG.finish(VP.col, type, C, true), true);
    const bm = new THREE.Mesh(TN.geo, vmat); bm.castShadow = bm.receiveShadow = true; bm.name = 'paint'; body.add(bm); meshes.paint = bm;
    for (const w of TN.wheels) { const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); g.add(pivot); const wm = new THREE.Mesh(w.geo, vmat); wm.castShadow = true; wm.userData.r = w.r; pivot.add(wm); wheels.push(wm); if (w.z > 0) front.push(pivot); }
    if (TN.pw) for (const w of TN.pw) { const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); g.add(pivot); const wm = TN.wt && w.tyre ? VXG.texWheel(TN, w) : VXG.drawWheel(VXG.map[type] || type, w.y, w.w); wm.userData.r = TN.wt && w.tyre ? w.r : w.y; pivot.add(wm); wheels.push(wm); if (w.z > 0) front.push(pivot); }
    if (TN.doors && TN.doors.length) { const D = {}; for (const d of TN.doors) { const h = new THREE.Group(); h.position.set(d.x, d.y, d.z); body.add(h); const m = new THREE.Mesh(d.geo, vmat); m.castShadow = true; h.add(m); (D[d.key] = D[d.key] || []).push({h, dir:d.dir}); } g.userData.tdoors = D; }   // door leaves cut from the model, on their hinges
    if (VXG.map[type] === 'bus') VXG.glazeBus(body, C, g.userData.tdoors);
    g.userData.tripo = true; g.userData.variant = VP.k;
  }
  const TG = !TN && !vo.proc && VXG.T[VXG.map[type]];
  if (TG) {   // Tripo model: drop the procedural body and wheels (the pedal crank stays for the rider's feet), keep the API
    for (const k in meshes) { body.remove(meshes[k]); delete meshes[k]; }
    wheels.forEach(w => g.remove(w.parent)); wheels.length = 0; front.length = 0;
    if (g.userData.crank && TG.bb) {   // the model's own crank arms and pedals are moulded in and cannot turn: they are cut out once, and the turning crank is set on the model's bottom bracket
      if (!TG.crankCut) { TG.crankCut = true; const P = TG.geo.attributes.position, I = TG.geo.index, keep = [], [by, bz] = TG.bb;
        for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b2 = I.getX(t + 1), c = I.getX(t + 2), x = (P.getX(a) + P.getX(b2) + P.getX(c)) / 3, y = (P.getY(a) + P.getY(b2) + P.getY(c)) / 3, z = (P.getZ(a) + P.getZ(b2) + P.getZ(c)) / 3;
          if (Math.abs(x) > 0.07 && Math.hypot(y - by, z - bz) < 0.21) continue; keep.push(a, b2, c); }
        TG.geo.setIndex(keep); }
      g.userData.crank.position.set(0, TG.bb[0], TG.bb[1]); }
    const fin = VXG.finish(color, type, C), vmat = VXG.mat(TG, VXG.map[type], fin);
    const bm = new THREE.Mesh(TG.geo, vmat); bm.castShadow = bm.receiveShadow = true; bm.name = 'paint'; body.add(bm); meshes.paint = bm;
    for (const w of TG.wheels) { const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); g.add(pivot); const wm = new THREE.Mesh(w.geo, vmat); wm.castShadow = true; wm.userData.r = w.r; pivot.add(wm); wheels.push(wm); if (w.z > 0) front.push(pivot); }
    if (TG.pw) for (const w of TG.pw) { const pivot = new THREE.Group(); pivot.position.set(w.x, w.y, w.z); g.add(pivot); const tw = TG.wt && w.tyre, wm = tw ? VXG.texWheel(TG, w) : VXG.drawWheel(VXG.map[type], w.y, w.w); wm.userData.r = tw ? w.r : w.y; pivot.add(wm); wheels.push(wm); if (w.z > 0) front.push(pivot); }
    if (VXG.map[type] === 'bus') {   // the model's windows are open: glaze them (sides, windscreen, rear window)
      const gm = vxResolve('glass', C), pane = (w, h, x, y, z, ry) => { const q = new THREE.Mesh(VXG.pane || (VXG.pane = new THREE.PlaneGeometry(1, 1)), gm); q.scale.set(w, h, 1); q.position.set(x, y, z); q.rotation.y = ry; body.add(q); };
      pane(10.9, 1.14, 1.535, 2.01, 0, Math.PI / 2); pane(10.9, 1.14, -1.535, 2.01, 0, -Math.PI / 2); pane(2.9, 1.75, 0, 1.95, 5.62, 0); pane(2.7, 1.0, 0, 2.1, -5.74, Math.PI); }
    g.userData.tripo = true;
  }
  if (type === 'auto' && window.RICKSHA && !vo.proc) {   // the auto-rickshaw is modelled whole (js/ricksha.js): clear windscreen, canvas hood, seats, handlebar
    for (const k in meshes) { body.remove(meshes[k]); delete meshes[k]; } wheels.forEach(w => g.remove(w.parent)); wheels.length = 0; front.length = 0;
    const R = RICKSHA.make(vo.rick || 0x1f8a3c), bm = new THREE.Mesh(R.body, KIT.mat()); bm.castShadow = bm.receiveShadow = true; bm.name = 'paint'; body.add(bm); meshes.paint = bm; const gl = new THREE.Mesh(R.glass, R.glassMat); gl.name = 'glass'; gl.renderOrder = 2; body.add(gl); meshes.glass = gl;
    for (const [geo, x, y, z, r] of R.wheels) { const pivot = new THREE.Group(); pivot.position.set(x, y, z); g.add(pivot); const wm = new THREE.Mesh(geo, KIT.mat()); wm.castShadow = true; wm.userData.r = r; pivot.add(wm); wheels.push(wm); if (z > 0) front.push(pivot); }
    g.userData.tripo = true;
  }
  { const lk = TN ? VP.k : TG ? VXG.map[type] : null; LP = lk && (window.VXG_LAMP || {})[lk] || null; if (LP && LP.drawn) VXG.lampLens(LP, body); }
  if (!vo.lod) { const fine = [], cast = []; for (const k in meshes) { if (VFINE.has(k) || k.startsWith('sign:') || k.startsWith('c:')) fine.push(meshes[k]); if (meshes[k].castShadow) cast.push(meshes[k]); } wheels.forEach(w => cast.push(w)); VX.live.push({g, fine, cast, near:true, sh:true}); }
  if (VSPEC[type] && VSPEC[type].ev && !vo.lod && !g.userData.tripo) evFinish(meshes);
  return {g, body, wheels, front, type, brake, indicate, tick, dims:tpl.dims, exhaust:tpl.exhaust, meshes, spec:VSPEC[type] || null};
}
// wheels: roll by the distance covered — at most ~0.5 rad a frame, past which spokes and tread strobe and seem to stop or run backwards —
// and steer the front pair by the yaw it is making (Ackermann: the inner wheel turns more), easing in and out like a real steering rack
function vxWheelBase(v) { if (v._wb) return v._wb; const zs = (v.wheels || []).map(w => w.parent.position.z); return (v._wb = zs.length > 1 ? Math.max(0.8, Math.max(...zs) - Math.min(...zs)) : 2.6); }
function vxRoll(v, dist, dt, dh, steer) {
  for (const w of v.wheels) { const a = dist / (w.userData.r || 0.4); w.rotation.x += Math.max(-0.5, Math.min(0.5, a)); }
  if (!v.front || !v.front.length || (dh === undefined && steer === undefined)) return;
  const wb = vxWheelBase(v), sp = Math.abs(dist) / Math.max(dt, 1e-3);
  let want = steer !== undefined ? steer : (sp > 0.4 ? Math.atan(wb * (dh / Math.max(dt, 1e-3)) / sp) * Math.sign(dist || 1) : v._st || 0);
  want = Math.max(-0.6, Math.min(0.6, want)); v._st = (v._st || 0) + (want - (v._st || 0)) * Math.min(1, dt * 7);
  const t = Math.tan(v._st);
  for (const f of v.front) { const x = f.position.x; f.rotation.y = Math.abs(t) < 1e-4 ? 0 : Math.atan(wb * t / (wb - x * t)); }
}
function vxLOD(camPos, v3) { // distant vehicles: no small parts, no shadows (called a few times per second from the main loop)
  for (const v of VX.live) { if (!v.g.parent) continue; v.g.getWorldPosition(v3); const d = v3.distanceTo(camPos), near = d < 55, sh = d < 75;
    if (near !== v.near) { v.near = near; v.fine.forEach(m => m.visible = near); }
    if (sh !== v.sh) { v.sh = sh; v.cast.forEach(m => m.castShadow = sh); } }
}
