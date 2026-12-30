'use strict';
/* =====================================================================
   THE END OF THE WORLD TOUR — engine (Three.js r128, PBR + ACES)
   ===================================================================== */
window.I18N = window.I18N || {};
const LANGS = ['pt','en','es','fr','it','zh'];
const LANG_NAMES = {pt:'Português',en:'English',es:'Español',fr:'Français',it:'Italiano',zh:'中文'};
const HTML_LANG = {pt:'pt-BR',en:'en',es:'es',fr:'fr',it:'it',zh:'zh-CN'};
let lang = 'pt';
try { const s = localStorage.getItem('eowt_lang'); if (LANGS.includes(s)) lang = s; } catch(e) {}
function T(path) {
  const get = l => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), I18N[l]);
  let v = get(lang); if (v === undefined) v = get('en'); if (v === undefined) v = get('pt');
  return v === undefined ? path : typeof v === 'string' && v.includes('[[') && typeof KEYT === 'function' ? KEYT(v) : v;
}
function typeName(t) { const P = E && E.phase; const k = P ? P.id + '.types.' + t : ''; const v = P ? T(k) : k; return v !== k ? v : T('ui.types.' + t); }
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
const pick = a => a[Math.random() * a.length | 0];
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const turnTo = (cur, target, rate) => cur + angDiff(cur, target) * Math.min(1, rate);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
// ------------------------------------------------ renderer (physically based look)
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; let shadowTick = 0;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 2600);
let scene = new THREE.Scene();
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
// an upright phone sees a narrow slice of a scene framed for a wide screen: the field of view opens (up to 1.5 times) so that the sides are not lost. camera.fov keeps the value the scene asked for
{ const up = THREE.PerspectiveCamera.prototype.updateProjectionMatrix; camera.updateProjectionMatrix = function () { const a = this.aspect, f = this.fov; if (a < 0.95) { const k = Math.min(1.5, Math.pow(a, -0.55)); this.fov = Math.min(94, 2 * Math.atan(Math.tan(f * Math.PI / 360) * k) * 180 / Math.PI); up.call(this); this.fov = f; } else up.call(this); }; }

const lin = c => new THREE.Color(c).convertSRGBToLinear();
function stdMat(o) {
  const p = Object.assign({roughness:0.85, metalness:0}, o); delete p.gradientMap;
  if (p.color !== undefined && !(p.color instanceof THREE.Color)) p.color = lin(p.color);
  if (p.emissive !== undefined && !(p.emissive instanceof THREE.Color)) p.emissive = lin(p.emissive);
  if (p.map) p.map.encoding = THREE.sRGBEncoding;
  if (p.emissiveMap) p.emissiveMap.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial(p);
}
const matCache = {};
function toon(color, extra) {
  const key = (color instanceof THREE.Color ? color.getHexString() : color) + (extra ? JSON.stringify(extra) : '');
  if (!matCache[key]) matCache[key] = stdMat(Object.assign({color}, extra || {}));
  return matCache[key];
}
const basicCache = {};
const MB = c => basicCache[c] || (basicCache[c] = new THREE.MeshBasicMaterial({color:lin(c)}));
const outlineMat = new THREE.MeshBasicMaterial({color:0x111111, side:THREE.BackSide});
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
function noiseOverlay(g, w, h, a = 0.08, s = 2) {
  for (let i = 0; i < w * h / (6 * s); i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a * Math.random()})` : `rgba(255,255,255,${a * Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, s, s); }
}
// ---------------------------------------------------------------- sculpture: signed distance fields meshed by surface nets
// SDF.* are distance primitives and blends; sdfMesh(f, min, max, step, colour) samples f on a grid, places one vertex per surface cell,
// joins them with quads, takes normals from the field's gradient and (optionally) a vertex colour from colour(p, n, f) — used for cavity patina
const SDF = {
  sph: (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r,
  ell: (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(r[0], r[1], r[2]); },
  cap: (p, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], L2 = bx * bx + by * by + bz * bz;
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (L2 || 1))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); },
  box: (p, c, h, r = 0) => { const qx = Math.abs(p[0] - c[0]) - h[0] + r, qy = Math.abs(p[1] - c[1]) - h[1] + r, qz = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; },
  u: (a, b, k) => { if (!k) return Math.min(a, b); const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); },   // smooth union
  sub: (a, b, k) => -SDF.u(-a, b, k),   // smooth subtraction: a minus b
  i: (a, b, k) => -SDF.u(-a, -b, k),    // smooth intersection
};
function sdfMesh(f, min, max, step, colour) {
  const nx = Math.ceil((max[0] - min[0]) / step) + 1, ny = Math.ceil((max[1] - min[1]) / step) + 1, nz = Math.ceil((max[2] - min[2]) / step) + 1, N = nx * ny * nz;
  const V = new Float32Array(N), id = (i, j, k) => i + nx * (j + ny * k), p = [0, 0, 0];
  if (N < 150000) { for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p[0] = min[0] + i * step; p[1] = min[1] + j * step; p[2] = min[2] + k * step; V[id(i, j, k)] = f(p); } }
  else {   // big grids: a coarse pass first; fine samples are only computed where the coarse field says the surface may be near, elsewhere they take the coarse value (only signs matter there)
    const S = 4, cx = Math.ceil((nx - 1) / S) + 1, cy = Math.ceil((ny - 1) / S) + 1, cz = Math.ceil((nz - 1) / S) + 1, Cv = new Float32Array(cx * cy * cz), lim = step * S * 1.3;
    for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) { p[0] = min[0] + i * S * step; p[1] = min[1] + j * S * step; p[2] = min[2] + k * S * step; Cv[i + cx * (j + cy * k)] = f(p); }
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = Cv[Math.round(i / S) + cx * (Math.round(j / S) + cy * Math.round(k / S))];
      if (Math.abs(c) > lim) { V[id(i, j, k)] = c; continue; } p[0] = min[0] + i * step; p[1] = min[1] + j * step; p[2] = min[2] + k * step; V[id(i, j, k)] = f(p); } }
  const cell = new Int32Array(N).fill(-1), pos = [], C8 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E12 = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0; for (let c = 0; c < 8; c++) { v8[c] = V[id(i + C8[c][0], j + C8[c][1], k + C8[c][2])]; if (v8[c] < 0) neg++; } if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E12) { const va = v8[a], vb = v8[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += C8[a][0] + (C8[b][0] - C8[a][0]) * t; sy += C8[a][1] + (C8[b][1] - C8[a][1]) * t; sz += C8[a][2] + (C8[b][2] - C8[a][2]) * t; n++; }
    cell[id(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + sx / n) * step, min[1] + (j + sy / n) * step, min[2] + (k + sz / n) * step); }
  const idx = [], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v0 = V[id(i, j, k)], s0 = v0 < 0;
    if (s0 !== (V[id(i + 1, j, k)] < 0)) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], s0);
    if (s0 !== (V[id(i, j + 1, k)] < 0)) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], s0);
    if (s0 !== (V[id(i, j, k + 1)] < 0)) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], s0); }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), col = colour ? new Float32Array(nv * 3) : null, e = step * 0.5, q = [0, 0, 0], g = (o, d) => { q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; q[o] += d; return f(q); };
  for (let v = 0; v < nv; v++) { p[0] = pos[v * 3]; p[1] = pos[v * 3 + 1]; p[2] = pos[v * 3 + 2]; let gx = g(0, e) - g(0, -e), gy = g(1, e) - g(1, -e), gz = g(2, e) - g(2, -e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz; if (col) { const c = colour(p, [gx, gy, gz], f); col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2]; } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeBoundingSphere(); return geo;
}
const SDF_CACHE = {}, sdfCached = (key, ...a) => SDF_CACHE[key] || (SDF_CACHE[key] = sdfMesh(...a));   // a sculpture is meshed once per session, then reused when its map is played again
// cast bronze: a warm metal that the weather has turned green-brown, with verdigris and grime settled in the hollows (the field is probed a little way out along the normal)
const bronzeTone = (p, n, f) => { const o = [p[0] + n[0] * 0.07, p[1] + n[1] * 0.07, p[2] + n[2] * 0.07], cav = Math.max(0, Math.min(1, f(o) / 0.07)), c = Math.pow(cav, 1.5), v = (1 - cav) * Math.max(0, n[1]) * 0.7;   // linear RGB
  const r = 0.04 + 0.11 * c, g = 0.048 + 0.09 * c, b = 0.035 + 0.05 * c; return [r + (0.06 - r) * v, g + (0.13 - g) * v, b + (0.1 - b) * v]; };
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'), k = !isTouch && w * h <= 65536 && !/ImageData|setTransform/.test(draw) ? 2 : 1, g = c.getContext('2d'); c.width = w * k; c.height = h * k; if (k > 1) { c.__ss = k; g.scale(k, k); const d0 = draw; draw = (q, W, H) => { if (W !== w) q.setTransform(k, 0, 0, k, 0, 0); d0(q, w, h); }; }   /* small textures are painted at twice the size on computers */
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
  if (typeof BRAND !== 'undefined') BRAND.track(c, draw, t);   /* a sign painted before its typefaces arrived is repainted when they do */
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
function texMat(tex, rx = 1, ry = 1, extra) {
  const t = shareTex(tex); t.repeat.set(rx, ry); t.__tx = tex.__tx; const nm = tex.__nm && !(extra && extra.normalMap) ? {normalMap:shareTex(tex.__nm)} : null;
  if (extra && extra.emissiveMap) { extra.emissiveMap = extra.emissiveMap.clone(); extra.emissiveMap.needsUpdate = true; extra.emissiveMap.repeat.set(rx, ry); }
  const m = stdMat(Object.assign({map:t, roughness:0.9}, nm, extra || {})); if (nm) { m.userData.nm = 1; } return m;
}
// a copy with its own tiling that uses the picture already on the graphics card instead of sending it again
const SEEDED = new Map();
function shareTex(tex) { const t = tex.clone(), img = tex.image; if (!img || !img.width || !(img instanceof HTMLCanvasElement) || tex.format !== t.format) { t.needsUpdate = true; return t; }
  let L = SEEDED.get(tex); if (!L) { L = []; SEEDED.set(tex, L); renderer.initTexture(tex); tex.addEventListener('dispose', () => { for (const c of L) { renderer.properties.remove(c); c.version = Math.max(1, c.version); } L.length = 0; }); }
  const pb = renderer.properties.get(tex); if (!pb.__webglTexture) { renderer.initTexture(tex); } const q = renderer.properties.get(tex); if (!q.__webglTexture) { t.needsUpdate = true; return t; }
  Object.assign(renderer.properties.get(t), {__webglInit:true, __webglTexture:q.__webglTexture, __version:0}); t.version = 0; L.push(t); return t; }
if (!CanvasRenderingContext2D.prototype.__ssDraw) { const D = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.__ssDraw = D; CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) { const k = im && im.__ss; if (k) { if (a.length === 2) a.push(im.width / k, im.height / k); else if (a.length === 8) for (let i = 0; i < 4; i++) a[i] *= k; } return D.call(this, im, ...a); }; }   /* pictures painted at a multiple of their size are still placed by their nominal size */
let CLOUDTEX = null;
function cloudTextures() { // made once: six cumulus puffs, a flat base and a cirrus streak
  if (CLOUDTEX) return CLOUDTEX;
  const N = 64, rnd = new Float32Array(N * N); for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, a = rnd[((yi & 63) * N) + (xi & 63)], b = rnd[((yi & 63) * N) + ((xi + 1) & 63)], c = rnd[(((yi + 1) & 63) * N) + (xi & 63)], d = rnd[(((yi + 1) & 63) * N) + ((xi + 1) & 63)], u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vn(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return s; };
  const make = (w, h, dens, shade) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h, e = Math.min(u, 1 - u, v, 1 - v), win = e > 0.14 ? 1 : e <= 0 ? 0 : (e / 0.14) * (e / 0.14) * (3 - 2 * e / 0.14), k = dens(u, v) * win; const a = Math.max(0, Math.min(1, k)) * Math.min(1, Math.max(0, k) * 1.4); const i = (y * w + x) * 4, [r, gg, b] = shade(u, v, k); d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a * 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const puff = []; for (let p = 0; p < 6; p++) { const ox = Math.random() * 40, oy = Math.random() * 40, lobes = []; for (let i = 0; i < 6; i++) lobes.push([0.22 + Math.random() * 0.56, 0.36 + Math.random() * 0.3, 0.16 + Math.random() * 0.14]);
    puff.push(make(256, 200, (u, v) => { let m = 0; for (const [lx, ly, lr] of lobes) m = Math.max(m, 1 - Math.hypot((u - lx) / lr, (v - ly) / (lr * 1.1))); const n = fbm(u * 6 + ox, v * 6 + oy, 5); const flat = Math.min(1, (0.86 - v) / 0.1); return (m * 1.25 + (n - 0.5) * 0.9) * 2.2 * Math.max(0, flat); },
      (u, v, k) => { const n = fbm(u * 9 + ox + 7, v * 9 + oy, 4), lit = Math.max(0, Math.min(1, 1.15 - v * 1.25 + (n - 0.5) * 0.5)), s = 168 + 87 * lit; return [s - (1 - lit) * 6, s - (1 - lit) * 2, Math.min(255, s + (1 - lit) * 14)]; })); }
  const base = make(256, 64, (u, v) => { const e = 1 - Math.abs(u - 0.5) * 2, n = fbm(u * 8, v * 4 + 3, 4); return (Math.min(e * 2.2, 1) * (1 - Math.abs(v - 0.5) * 2) * 1.6 + (n - 0.5) * 0.6) * 1.2; }, (u, v) => { const s = 182 + (1 - v) * 30; return [s - 6, s - 2, s + 10]; });
  const cirrus = make(512, 96, (u, v) => { const e = Math.min(1, (1 - Math.abs(u - 0.5) * 2) * 2.5), n = fbm(u * 3, v * 22, 5); return (n - 0.42) * 2.6 * e * (1 - Math.abs(v - 0.5) * 2) * 1.4; }, () => [246, 248, 252]);
  return (CLOUDTEX = {puff, base, cirrus});
}
function glowSprite(inner, outer, size) {
  const tex = canvasTex(128, 128, g => { const r = g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0, inner); r.addColorStop(0.22, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0,0,128,128); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, fog:false, depthWrite:false, transparent:true}));
  s.scale.set(size, size, 1); return s;
}
function lathe(points, color, x, z, sx = 1, sz = 1, y = -1, mat) {
  const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), 40);
  const m = new THREE.Mesh(g, mat || toon(color, {roughness:0.95})); m.position.set(x, y, z); m.scale.set(sx, 1, sz); scene.add(m); return m;
}
// static props: bake a positioned group into instanced batches (one draw call per geometry+material)
// the view has turned or moved enough for the lists of what is in it to be made again; until then they hold, because they are made with a little room to spare (VIEW_R metres and VIEW_A radians)
const VIEW_R = 0.8, VIEW_A = 0.05;
function viewMoved(o, cam) { const p = cam.position, q = cam.quaternion; if (o.q && o.f === cam.fov && o.a === cam.aspect && o.p.distanceToSquared(p) < VIEW_R * VIEW_R * 0.8 && Math.abs(o.q.dot(q)) > Math.cos(VIEW_A * 0.45)) return false; o.p = (o.p || new THREE.Vector3()).copy(p); o.q = (o.q || new THREE.Quaternion()).copy(q); o.f = cam.fov; o.a = cam.aspect; return true; }
const BAKE = new Map();
function bake(obj) {
  if (!obj.parent) scene.add(obj); obj.updateMatrixWorld(true);
  obj.traverse(m => { if (!m.isMesh || !m.visible || m.isInstancedMesh) return; const k = m.geometry.uuid + '|' + m.material.uuid; let b = BAKE.get(k); if (!b) BAKE.set(k, b = {geo:m.geometry, mat:m.material, mats:[], cols:[], cast:m.castShadow}); b.mats.push(m.matrixWorld.clone()); b.cols.push(m.userData.tint); });
  obj.parent.remove(obj);
}
function flushBake() {
  for (const b of BAKE.values()) { const im = new THREE.InstancedMesh(b.geo, b.mat, b.mats.length); b.mats.forEach((mm, i) => im.setMatrixAt(i, mm)); if (b.cols.some(c => c !== undefined)) { const w = new THREE.Color(1, 1, 1); b.cols.forEach((c, i) => im.setColorAt(i, c !== undefined ? lin(c) : w)); im.instanceColor.needsUpdate = true; } im.userData.still = 1; im.castShadow = b.cast; im.receiveShadow = true; im.frustumCulled = false; if (b.mat.userData && b.mat.userData.depth) im.customDepthMaterial = b.mat.userData.depth; scene.add(im); }
  BAKE.clear();
}
// instanced batches built by hand: add(key, geo, mat, x, y, z, sx, sy, sz, ry, color) then build(castShadow)
function InstBatch() {
  const parts = {};
  return {add(key, geo, mat, x, y, z, sx, sy, sz, ry = 0, color) { (parts[key] = parts[key] || {geo, mat, items:[]}).items.push([x, y, z, sx, sy, sz, ry, color]); },
    build(cast = false) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
      for (const k in parts) { const p = parts[k], im = new THREE.InstancedMesh(p.geo, p.mat, p.items.length), tinted = p.items.some(it => it[7] !== undefined);
        p.items.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m.compose(v.set(it[0], it[1], it[2]), q, s.set(it[3], it[4], it[5])); im.setMatrixAt(i, m); if (tinted) im.setColorAt(i, it[7] !== undefined ? lin(it[7]) : white); });
        im.userData.still = 1; im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); } }};
}
// many identical small parts (balusters, railing bars) in one draw call
function instRow(geo, mat, parent, pts, sx, sy, sz) {
  const im = new THREE.InstancedMesh(geo, mat, pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(sx, sy, sz), v = new THREE.Vector3();
  pts.forEach((p, i) => { m.compose(v.set(p[0], p[1], p[2]), q, s); im.setMatrixAt(i, m); }); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
function plane(x0, x1, z0, z1, mat, y = 0, shadow = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = shadow; scene.add(m); return m;
}
function boxAt(w, h, d, x, y, z, mat, opts = {}) {
  const ar = mat && mat.userData && mat.userData.arch && !(mat.defines && mat.defines.FA), m = new THREE.Mesh(ar ? CG.box : new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (ar) m.scale.set(w, h, d);   // a façade with depth reads its size from the scale of the box
  m.castShadow = !!opts.cast; m.receiveShadow = opts.receive !== false; (opts.parent || scene).add(m);
  if (opts.collide) E.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2);
  return m;
}
function textTex(lines, o = {}) {   // a printed sign: a lit, bevelled panel; fitted text with a shadow; and, on a wide sign whose words say what it is, a pictogram badge (o.icon: a key, or false for none; o.plain: the flat old look)
  const w = o.w || 512, h = o.h || 128, arr = Array.isArray(lines) ? lines : [lines], SA = typeof SIGNART !== 'undefined' ? SIGNART : null;
  if (SA && o.art) return SA.billboard(arr, {w:Math.max(w, 768), h:Math.max(h, Math.round(Math.max(w, 768) * h / w)), bg:o.bg, fg:o.color, art:o.art, side:o.side, accent:o.accent});
  return canvasTex(w, h, (g) => {
    const clear = /^rgba\(.*,\s*0\)$/.test(o.bg || '') || o.bg === 'transparent';
    if (SA && !o.plain) SA.panel(g, w, h, o.bg || '#fff', {grain:!clear, bevel:!clear && !o.flat}); else { g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h); }
    let pad = 0; if (o.border) { g.strokeStyle = o.border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); pad = 10; }
    let key = !SA || o.plain || o.icon === false ? null : (o.icon || (w / h >= 2.6 && arr.join('').replace(/[^\p{L}]/gu, '').length > 2 ? SA.match(arr) : null)); if (key && key !== 'mark' && !SA.ICONS[key]) key = null;
    // a tall sign (placard, poster, menu, notice) whose words say what it is carries the pictogram above its text instead
    let top = null; if (!key && SA && !o.plain && o.icon !== false && h >= 96 && w / h < 2.6 && !clear) { top = o.icon || SA.match(arr); if (top && !SA.ICONS[top]) top = null; }
    const R = Math.min(h * 0.36, (h - pad * 2) * 0.42), x0 = key ? pad + h * 0.1 + R * 2 + h * 0.08 : pad + h * 0.08, x1 = w - pad - h * 0.08, col = o.color || '#111';
    const lines2 = (key || top) ? arr.map(l => String(l).replace(/^[\p{Extended_Pictographic}\u200d\ufe0f\s]+/u, '')) : arr;
    if (key === 'mark') SA.logo(g, arr[0], pad + h * 0.1 + R, h / 2, R * 0.92, col, o.bg || '#fff'); else if (key) SA.badge(g, key, pad + h * 0.1 + R, h / 2, R, clear ? '#ffffff' : col);
    const tR = top ? Math.min(h * 0.17, w * 0.2) : 0, yc = top ? pad + h * 0.05 + tR * 2 + (h - pad - h * 0.05 - tR * 2 - pad) / 2 : h / 2;
    if (top) SA.badge(g, top, w / 2, pad + h * 0.05 + tR, tR, col);
    let fs = o.size || (h / (arr.length + 0.6)); if (top) fs = Math.min(fs, (h - tR * 2 - h * 0.1 - pad * 2) / (arr.length + 0.25));
    const font = o.font || 'Oswald, Impact, sans-serif', wt = o.weight || 800;
    lines2.forEach((l, i) => { const y = yc + (i - (arr.length - 1) / 2) * fs * 1.05;
      if (SA && !o.plain) SA.text(g, String(l), (x0 + x1) / 2, y, x1 - x0, fs, {color:col, font, weight:wt, shadow:clear ? 'rgba(0,0,0,.5)' : (/^#(f|e|d)/i.test(o.bg || '#fff') ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.4)')});
      else { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${wt} ${fs}px ${font}`; g.fillText(l, w / 2, y); } });
  });
}
// procedural material library (more realistic surfaces)
const TX = {};
function getTex(name) {
  if (TX[name]) return TX[name];
  const make = {
    asphalt:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a3c40'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.22, 1); noiseOverlay(g, w, h, 0.1, 3); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rand(-14, 14); y += rand(-14, 14); g.lineTo(x, y); } g.stroke(); } }),
    sand:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6cf9c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.25, 1); noiseOverlay(g, w, h, 0.08, 4); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(160,130,80,.12)'; g.lineWidth = 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + 6, 2 * w / 3, y - 6, w, y); g.stroke(); } }),
    grass:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6d9a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `hsl(${rand(80, 110)},${rand(30, 50)}%,${rand(25, 45)}%)`; g.fillRect(Math.random() * w, Math.random() * h, 1, rand(2, 4)); } }),
    concrete:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#bdbab2'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.15, 1); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }),
    paving:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cfc9bb'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = `hsl(40,${rand(8, 14)}%,${rand(70, 80)}%)`; g.fillRect(x + 1, y + 1, 30, 14); } noiseOverlay(g, w, h, 0.1, 1); }),
    cobble:() => canvasTex(256, 256, (g, w, h) => { // granite setts (adoquines) in staggered rows, rounded worn tops, dark joints
      g.fillStyle = '#3e3b37'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -14 : 0; x < w; x += 28) { const l = rand(36, 54), gr = g.createLinearGradient(0, y, 0, y + 16);
        gr.addColorStop(0, `hsl(30,${rand(3, 9)}%,${l + 8}%)`); gr.addColorStop(1, `hsl(30,${rand(3, 9)}%,${l - 6}%)`); g.fillStyle = gr;
        const x0 = x + rand(1, 2.5), w0 = rand(23, 25.5); g.beginPath(); g.moveTo(x0 + 3, y + 2); g.lineTo(x0 + w0 - 3, y + 2); g.quadraticCurveTo(x0 + w0, y + 2, x0 + w0, y + 5); g.lineTo(x0 + w0, y + 11); g.quadraticCurveTo(x0 + w0, y + 14, x0 + w0 - 3, y + 14); g.lineTo(x0 + 3, y + 14); g.quadraticCurveTo(x0, y + 14, x0, y + 11); g.lineTo(x0, y + 5); g.quadraticCurveTo(x0, y + 2, x0 + 3, y + 2); g.fill(); }
      noiseOverlay(g, w, h, 0.12, 1); }),
    granite:() => canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#7d786f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${rand(30, 70)},${rand(30, 60)},${rand(25, 50)},${rand(0.1, 0.35)})`; g.lineWidth = rand(1, 5); const x = Math.random() * w; g.beginPath(); g.moveTo(x, Math.random() * h); g.lineTo(x + rand(-8, 8), Math.random() * h); g.stroke(); } noiseOverlay(g, w, h, 0.18, 2); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,90,40,${rand(0.15, 0.4)})`; g.beginPath(); g.ellipse(Math.random() * w, h * rand(0.75, 1), rand(4, 16), rand(3, 10), 0, 0, 7); g.fill(); } }),
    forest:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#244a22'; g.fillRect(0, 0, w, h); // canopy seen from afar: rounded crowns lit from one side, dark gaps between them
      for (let i = 0; i < 420; i++) { const x = Math.random() * w, y = Math.random() * h, r = rand(5, 13), hue = rand(86, 124), l = rand(20, 36); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const gr = g.createRadialGradient(x + dx - r * 0.35, y + dy - r * 0.35, r * 0.1, x + dx, y + dy, r); gr.addColorStop(0, `hsl(${hue},48%,${l + 12}%)`); gr.addColorStop(0.7, `hsl(${hue},44%,${l}%)`); gr.addColorStop(1, `hsl(${hue},40%,${l - 10}%)`); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } } noiseOverlay(g, w, h, 0.08, 1); }),
    stone:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e4d8bd'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,70,.35)'; g.lineWidth = 1.5; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } noiseOverlay(g, w, h, 0.1, 1); }),
    terracotta:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b85c3e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(15,${rand(45, 60)}%,${rand(38, 48)}%)`; g.fillRect(x + 1, y + 1, 30, 30); } noiseOverlay(g, w, h, 0.1, 1); }),
    dirt:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9a36a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.3, 2); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(110,80,40,${rand(0.05, 0.2)})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rand(4, 20), rand(2, 8), 0, 0, 7); g.fill(); } }),
    cloth:() => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${rand(0.03, 0.09)})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${rand(0.03, 0.08)})`; g.fillRect(x, 0, 1, h); } }),
    bark:() => canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#6a5642'; g.fillRect(0, 0, w, h); // furrowed bark: long plates, dark cracks, lighter ridges, knots and a little moss
      for (let i = 0; i < 150; i++) { const x = Math.random() * w, y0 = Math.random() * h, l = rand(30, 110); g.strokeStyle = `rgba(${rand(24, 46)},${rand(16, 30)},${rand(8, 20)},${rand(0.35, 0.8)})`; g.lineWidth = rand(1.2, 3.6); g.beginPath(); g.moveTo(x, y0); let xx = x; for (let y = y0; y < y0 + l; y += 10) { xx += rand(-3, 3); g.lineTo(xx, y); } g.stroke(); g.strokeStyle = `rgba(${rand(150, 190)},${rand(125, 160)},${rand(95, 125)},${rand(0.12, 0.3)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2.5, y0); g.lineTo(xx + 2.5, y0 + l); g.stroke(); }
      for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(30,20,12,.4)'; g.lineWidth = 1; const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(6, 16), y + rand(-2, 2)); g.stroke(); }
      for (let i = 0; i < 4; i++) { const x = rand(10, w - 10), y = rand(10, h - 10); g.fillStyle = 'rgba(34,22,12,.75)'; g.beginPath(); g.ellipse(x, y, 5, 8, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(160,130,95,.4)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 8, 12, 0, 0, 7); g.stroke(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${rand(70, 100)},${rand(110, 140)},${rand(50, 70)},${rand(0.1, 0.24)})`; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(6, 16), rand(8, 24), 0, 0, 7); g.fill(); } noiseOverlay(g, w, h, 0.14, 2); }),
    leaves:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#31572a'; g.fillRect(0, 0, w, h); // dense foliage: hundreds of overlapping leaves with midribs, deep gaps between them and sunlit tips
      const leaf = (x, y, a, l, c, rib) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.36, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.36, 0, 0); g.fill(); if (rib) { g.strokeStyle = rib; g.lineWidth = 0.8; g.beginPath(); g.moveTo(1, 0); g.lineTo(l - 1, 0); g.stroke(); } g.restore(); };
      for (let i = 0; i < 520; i++) leaf(Math.random() * w, Math.random() * h, Math.random() * 6.3, rand(10, 18), `hsl(${rand(92, 118)},${rand(36, 50)}%,${rand(24, 32)}%)`);
      for (let i = 0; i < 950; i++) { const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.3, l = rand(8, 15), c = `hsl(${rand(86, 114)},${rand(40, 56)}%,${rand(33, 45)}%)`; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) if (x + dx > -20 && x + dx < w + 20 && y + dy > -20 && y + dy < h + 20) leaf(x + dx, y + dy, a, l, c, 'rgba(230,255,200,.22)'); }
      for (let i = 0; i < 110; i++) leaf(Math.random() * w, Math.random() * h, Math.random() * 6.3, rand(6, 10), `hsl(${rand(80, 102)},${rand(46, 60)}%,${rand(46, 54)}%)`, 'rgba(255,255,230,.25)');
      for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(6,16,6,.32)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rand(2, 5), rand(1.5, 4), rand(0, 3), 0, 7); g.fill(); } }),
    metal:() => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(255,255,255,${rand(0, 0.08)})`; g.fillRect(0, y, w, 1); } noiseOverlay(g, w, h, 0.05, 1); }),
    brick:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8b0a4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = `hsl(${rand(10, 22)},${rand(35, 55)}%,${rand(32, 46)}%)`; g.fillRect(x + 1, y + 1, 30, 14); } noiseOverlay(g, w, h, 0.12, 1); }),
    stucco:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 1); noiseOverlay(g, w, h, 0.06, 4); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,80,60,${rand(0.02, 0.06)})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rand(10, 40), rand(6, 20), 0, 0, 7); g.fill(); } }),
    shingle:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -10 : 0; x < w; x += 20) { const l = rand(28, 42); g.fillStyle = `hsl(25,${rand(3, 8)}%,${l}%)`; g.fillRect(x + 1, y + 1, 18, 11); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 10, 20, 2); } noiseOverlay(g, w, h, 0.12, 1); }),
    siding:() => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + 6, w, 2); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y, w, 1); } noiseOverlay(g, w, h, 0.05, 1); }),
    window:() => canvasTex(128, 128, (g, w, h) => { // glazing: sky reflection, diagonal glints, net curtains and a sash bar
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b9cbd8'); gr.addColorStop(0.45, '#6f8798'); gr.addColorStop(1, '#2c3a46'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(10, h); g.lineTo(46, 0); g.lineTo(62, 0); g.lineTo(26, h); g.fill(); g.beginPath(); g.moveTo(70, h); g.lineTo(92, 0); g.lineTo(98, 0); g.lineTo(76, h); g.fill();
      for (const [x0, x1] of [[0, 26], [w - 26, w]]) { g.fillStyle = 'rgba(236,226,206,.78)'; g.fillRect(x0, 0, x1 - x0, h); for (let x = x0 + 2; x < x1; x += 5) { g.fillStyle = 'rgba(120,100,80,.18)'; g.fillRect(x, 0, 2, h); } }
      g.fillStyle = '#f4f2ec'; g.fillRect(0, h / 2 - 3, w, 6); g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4); g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h); }),
    drygrass:() => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a8f5a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.18, 2); for (let i = 0; i < 4200; i++) { g.fillStyle = `hsl(${rand(48, 90)},${rand(20, 38)}%,${rand(30, 52)}%)`; g.fillRect(Math.random() * w, Math.random() * h, 1, rand(2, 5)); } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(120,100,60,.18)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(4, 14), 0, 7); g.fill(); } }),
    carpet:() => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#28467e'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 1); g.strokeStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } }),
  }[name];
  TX[name] = window.SURFX && SURFX.has(name) ? SURFX.make(name) : make(); TX[name].__tx = name; return TX[name];
}
function leafShade(sh) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy = normal.y;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.66, 1.2, smoothstep(-0.75, 0.8, vLy));'); }
function surf(name, rx, ry, extra) { const m = texMat(getTex(name), rx, ry, extra); if (name === 'leaves') m.onBeforeCompile = leafShade; return m; }

// ------------------------------------------------ engine state
/* the three levels. NORMAL is the game as it was tuned map by map: every factor is 1. EASY gives time, room and warnings; HARD gives the adversaries sharper senses and a head on their shoulders.
   enemies how many patrol · chase their speed · sight how far they see, fov half the opening of their eyes (rad), hear how well they listen · react seconds between seeing someone and giving chase · memory how long they go on once they lost her
   team they call the others · lead they run to where she will be · search they look around the place where they lost her · det how fast the crowd's suspicion fills · calm how long a megaphone or a phone keeps them quiet
   time the clock of the mission · grace the seconds of protection after a hit · t5, t10, extra tokens on the map · opts how many answers a question shows · tool batteries and tanks */
const DIFF = {
  easy:{voters:1.5, enemies:0.75, chase:0.86, sight:0.8, fov:0.42, hear:0.7, react:0.55, memory:1.7, det:0.62, cool:1.5, calm:1.45, time:1.25, grace:1.6, t5:7, t10:3, extra:1, opts:2, tool:1.4},
  normal:{voters:1, enemies:1, chase:1, sight:1, fov:0.5, hear:1, react:0, memory:2.6, det:1, cool:1, calm:1, time:1, grace:1, t5:5, t10:2, extra:0, opts:3, tool:1},
  hard:{voters:1, enemies:1.5, chase:1.1, sight:1.16, fov:0.6, hear:1.3, react:0, memory:4.4, det:1.3, cool:0.8, calm:0.75, time:0.9, grace:0.95, t5:3, t10:1, extra:0, opts:3, tool:0.8, team:14, lead:0.42, search:2.6}};
const E = {
  state:'title', phase:null, phaseIdx:0, time:0,
  colliders:[], boxes:[], voters:[], enemies:[], vehicles:[], pools:[], bushes:[], chars:[],
  hearts:3, lives:3, timeLeft:300, det:0, grace:0, checkpoint:new THREE.Vector3(), count:0,
  cam:{yaw:0, pitch:0.3, dist:6.2, base:6.2, lastDrag:-10, shake:0},
  bounds:null, nightHooks:[], wantShot:false, shot:null, hits:0, megaCD:0,
  diff:'normal'
};
try { const d = localStorage.getItem('eowt_diff'); if (DIFF[d]) E.diff = d; } catch (e) {}
E.cfg = () => DIFF[E.diff];
E.voterN = n => Math.round(n * E.cfg().voters);
E.enemyPaths = (paths) => {
  const k = E.cfg().enemies; if (k < 1) { const n = paths.length, keep = Math.max(3, Math.ceil(n * k)), drop = n - keep; if (drop <= 0) return paths; return paths.filter((_, i) => !(Math.floor((i + 1) * drop / n) > Math.floor(i * drop / n))); }   /* fewer patrols, taken out evenly over the map */
  if (k <= 1) return paths;
  const out = paths.slice(), extra = Math.round(paths.length * (k - 1));
  for (let i = 0; i < extra; i++) { const p = paths[i % paths.length]; out.push(p.slice().reverse().map(([x, z]) => [x + rand(-3, 3), z + rand(-3, 3)])); }
  return out;
};
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

// ------------------------------------------------ sky & scene
const SKY_V = 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F = `uniform vec3 top;uniform vec3 bot;uniform vec3 sunDir;uniform float night;varying vec3 vp;
#include <common>
void main(){float h=clamp(vp.y*1.6+0.03,0.,1.);vec3 c=mix(bot,top,pow(h,0.47)); c=mix(c,c*c/max(dot(c,vec3(.3,.6,.1)),.05),.18*(1.-night)*smoothstep(0.,.25,h));
float s=max(dot(normalize(vp),normalize(sunDir)),0.);c+=vec3(1.,0.85,0.6)*pow(s,24.)*0.35*(1.-night);
c+=vec3(1.,0.9,0.7)*pow(1.-abs(vp.y),14.)*0.05*(1.-night);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
function disposeScene(sc) { // free GPU memory of the previous phase (shared resources are simply re-uploaded when used again)
  if (!sc) return; const seen = new Set(); for (const t of SEEDED.keys()) t.dispose();
  const freeMat = (m) => { if (!m || seen.has(m)) return; seen.add(m); for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap']) if (m[k] && !seen.has(m[k])) { seen.add(m[k]); m[k].dispose(); } m.dispose(); };
  sc.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(freeMat); if (o.isInstancedMesh && o.dispose) o.dispose(); });
}
const SHPX = isTouch ? 2048 : Math.min(4096, renderer.capabilities.maxTextureSize);   /* shadow map size: finer on computers */
function newScene(cfg) {
  try { disposeScene(scene); } catch (e) {}
  scene = new THREE.Scene(); E.scene = scene; if (E.pend) E.pend.clear(); if (E.cut) E.cut(9000); if (typeof ALLCHARS !== 'undefined') ALLCHARS.length = 0; if (typeof VEG !== 'undefined') VEG.reset();
  E.colliders.length = 0; E.boxes.length = 0; E.voters.length = 0; E.enemies.length = 0; E.vehicles.length = 0;
  E.pools.length = 0; E.bushes.length = 0; E.chars.length = 0; E.nightHooks.length = 0; E.updaters = [];
  E.player.vehicle = null; E.player.anim = null; E.indoor = !!cfg.indoor;
  $('labels').innerHTML = ''; E.prompt = E.label(''); E.prompt.style.display = 'none';
  E.pBubble = E.label(''); E.pBubble.style.display = 'none'; E.pBubbleT = 0;
  const day = {top:lin(cfg.top || 0x2f7fd6), bot:lin(cfg.bot || 0xcfe3f2), fog:lin(cfg.fog || cfg.bot || 0xcfe3f2)};
  const night = {top:lin(cfg.nightTop || 0x050818), bot:lin(cfg.nightBot || 0x1d1838), fog:lin(cfg.nightFog || 0x15132a)};
  const sp = cfg.sunPos || [260, 300, -1000];
  const u = {top:{value:day.top.clone()}, bot:{value:day.bot.clone()}, sunDir:{value:new THREE.Vector3(...sp).normalize()}, night:{value:0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({uniforms:u, side:THREE.BackSide, depthWrite:false, fog:false, vertexShader:SKY_V, fragmentShader:SKY_F}));
  scene.add(sky);
  scene.fog = new THREE.Fog(day.fog.clone(), cfg.fogNear || 180, cfg.fogFar || 1100);
  const hemi = new THREE.HemisphereLight(lin(cfg.hemiSky || 0xcfe2ff), lin(cfg.hemiGround || 0x7a6a50), cfg.hemi || 0.62); scene.add(hemi);
  const sun = new THREE.DirectionalLight(lin(cfg.sunColor || 0xfff0d8), cfg.sun || 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(SHPX, SHPX);
  Object.assign(sun.shadow.camera, {left:-42, right:42, top:42, bottom:-42, near:1, far:260});
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const sunSprite = glowSprite('rgba(255,252,235,1)', 'rgba(255,220,150,0)', 220); sunSprite.position.set(sp[0], sp[1], sp[2]); scene.add(sunSprite);
  const moon = glowSprite('rgba(235,240,255,1)', 'rgba(150,170,255,0)', 90); moon.position.set(-sp[0] * 0.8, sp[1] * 1.1, sp[2]); moon.material.opacity = 0; scene.add(moon);
  // clouds: cumulus built from billboarded puffs with procedural textures (fractal noise, lumpy edges, a bright sunlit top and a flatter grey-blue base), plus a few high wisps of cirrus
  const CT = cloudTextures(), cloudMats = [];
  const cmat = (tex, op) => { const m = new THREE.SpriteMaterial({map:tex, fog:false, transparent:true, depthWrite:false, opacity:op}); m.userData.op = op; cloudMats.push(m); return m; };
  const cloudMat = cmat(CT.puff[0], 0.95);
  const clouds = [];
  if (!cfg.indoor) {
    const nC = cfg.clouds ?? 14;
    for (let i = 0; i < nC; i++) {
      const g = new THREE.Group(), n = 4 + (Math.random() * 5 | 0), W = 60 + n * 22;
      for (let j = 0; j < n; j++) { const t = j / Math.max(1, n - 1), mid = 1 - Math.abs(t - 0.5) * 1.4, sz = (55 + Math.random() * 45) * (0.7 + mid * 0.6);
        const sp = new THREE.Sprite(cmat(CT.puff[(i * 3 + j) % CT.puff.length], 0.95)); sp.scale.set(sz * 1.25, sz, 1); sp.position.set((t - 0.5) * W + rand(-8, 8), mid * sz * 0.22 + rand(-4, 4), rand(-20, 20)); sp.renderOrder = -2; g.add(sp); }
      const base = new THREE.Sprite(cmat(CT.base, 0.8)); base.scale.set(W * 1.15, W * 0.22, 1); base.position.set(0, -W * 0.06, 10); base.renderOrder = -3; g.add(base);
      g.position.set(-650 + Math.random() * 1300, 200 + Math.random() * 120, -480 - Math.random() * 560 + (cfg.cloudZ || 0));
      scene.add(g); clouds.push(g);
    }
    for (let i = 0; i < Math.min(4, 1 + (nC >> 2)); i++) { const g = new THREE.Group(), sp = new THREE.Sprite(cmat(CT.cirrus, 0.55)); sp.scale.set(rand(420, 620), rand(70, 110), 1); sp.renderOrder = -4; g.add(sp); g.position.set(rand(-500, 500), rand(420, 520), rand(-1100, -800)); scene.add(g); clouds.push(g); }
  }
  if (window.FXP) { FXP.setLook(cfg.look || ''); FXP.onScene(cfg, day, night, hemi); }
  const hemiI = hemi.intensity, sunI = sun.intensity;
  E.sky = {sky, u, hemi, sun, sunSprite, moon, cloudMat, clouds, k:0, cfg,
    setNight(k) {
      this.k = k; u.night.value = k;
      u.top.value.copy(day.top).lerp(night.top, k); u.bot.value.copy(day.bot).lerp(night.bot, k);
      scene.fog.color.copy(day.fog).lerp(night.fog, k);
      hemi.intensity = hemiI * (1 - 0.6 * k); sun.intensity = sunI * (1 - 0.82 * k);
      sun.color.copy(lin(k > 0.5 ? 0x9fb4ff : (cfg.sunColor || 0xfff0d8)));
      if (window.FXP) FXP.setEnv(k); sunSprite.material.opacity = 1 - k; moon.material.opacity = k; cloudMats.forEach(m => { m.opacity = m.userData.op * (1 - 0.9 * k); m.color.setScalar(1 - 0.72 * k); });
      E.nightHooks.forEach(f => f(k));
    }};
  E.confetti = pool(900, 0.12, 6, 'paper'); E.fw = pool(3200, 0.5, 5, 'spark'); E.glint = pool(400, 0.09, 5, 'spark'); E.ember = pool(400, 0.045, -0.5, 'spark'); E.smoke = pool(320, 1.5, -0.9, 'smoke'); E.skid = null;
  E.wave = EFX.wave('wave'); E.wave.rotation.x = -Math.PI / 2; E.wave.position.y = 0.08; scene.add(E.wave); E.waveT = 9;
  E.cone = EFX.wave('cone', PHONE_HALF);
  E.cone.rotation.order = 'YXZ'; E.cone.rotation.x = Math.PI / 2; scene.add(E.cone); E.coneT = 9;
}

// ------------------------------------------------ labels / toasts
E.label = (cls, html) => { const el = document.createElement('div'); el.className = 'lbl ' + (cls || ''); if (html) el.innerHTML = html; $('labels').appendChild(el); return el; };
E.place = (el, x, y, z) => {
  tmpV2.set(x, y, z).project(camera);
  if (tmpV2.z > 1 || tmpV2.z < -1 || Math.abs(tmpV2.x) > 1.15 || Math.abs(tmpV2.y) > 1.15) { el.style.display = 'none'; return false; }
  let px = (tmpV2.x * 0.5 + 0.5) * innerWidth, py = (-tmpV2.y * 0.5 + 0.5) * innerHeight;
  el.style.display = '';
  if (el === E.prompt) { const hw = (el.offsetWidth || 120) / 2 + 6; px = clamp(px, hw, innerWidth - hw); py = clamp(py, (el.offsetHeight || 30) + 6, innerHeight - 40); } // action prompts always stay on screen
  el.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`;
  return true;
};
let toastTimer = 0;
function toast(msg, sec = 2.6) { const t = $('toast'); t.innerHTML = UI.rich(msg); t.classList.add('show'); toastTimer = sec; }
let factTimer = 0;
function factCard(a, aTag, b, bTag, sec = 5, center) {
  const f = $('fact'); f.classList.toggle('center', !!center); const fb = f.querySelector('.fb'), ff = f.querySelector('.ff');
  fb.style.display = a ? '' : 'none';
  if (a) { fb.querySelector('b').textContent = aTag; fb.querySelector('span').textContent = a; }
  ff.querySelector('b').textContent = bTag; ff.querySelector('span').textContent = b;
  f.classList.add('show'); factTimer = sec;
}
function flash(color = '#d6001c', o = 0.5) { const f = $('flash'); f.style.background = color; f.style.opacity = o; setTimeout(() => f.style.opacity = 0, 200); }

// ------------------------------------------------ particles
function pool(n, size, grav, kind) { const p = EFX.pool(n, size, grav, kind); E.pools.push(p); return p; }   // paper, spark or smoke: see js/effects.js
const CC = [new THREE.Color(0x00c060), new THREE.Color(0xffd400), new THREE.Color(0xffffff), new THREE.Color(0x3aa0ff), new THREE.Color(0xff3b5c)];
function burst(p, x, y, z, count, speed, colors) {
  const gy = p.kind === 'paper' ? Math.min(y, E.groundAt ? E.groundAt(x, z, y) : 0) : -1e3;
  for (let k = 0; k < count; k++) {
    const i = p.i = (p.i + 1) % p.n;
    p.pos[i * 3] = x; p.pos[i * 3 + 1] = y; p.pos[i * 3 + 2] = z;
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), s = speed * (0.6 + Math.random() * 0.4);
    p.vel[i * 3] = Math.sin(ph) * Math.cos(th) * s; p.vel[i * 3 + 1] = Math.cos(ph) * s + speed * 0.4; p.vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * s;
    const c = colors[Math.random() * colors.length | 0]; p.col[i * 3] = c.r; p.col[i * 3 + 1] = c.g; p.col[i * 3 + 2] = c.b;
    p.life[i] = (1.2 + Math.random() * 0.8) * (p.kind === 'paper' ? 2.4 : p.kind === 'spark' && p !== E.fw ? 0.55 : 1); p.was[i] = 0; p.gy[i] = gy;
  }
}
function updPools(dt) { EFX.update(dt); for (const p of E.pools) p.upd(dt); }

// ------------------------------------------------ audio fx
function sfx(f, d = 0.15, type = 'sine', v = 0.08, f2) {
  const ctx = M.ctx; if (!ctx || M.muted || !M.fxOn || E.ffwd) return;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, ctx.currentTime + d);
  g.gain.setValueAtTime(v, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
  o.connect(g).connect(M.fx); o.start(); o.stop(ctx.currentTime + d);
}
const jingle = (n) => S(n || (E.ot ? 'ui_goal_extra' : 'ui_goal_tick')) || [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => sfx(f, 0.18, 'triangle', 0.07), i * 90));
function megaSound() {
  const fem = !!(E.phase && E.phase.hero && E.phase.hero.female);   // the hero's own voice through the horn: three takes each for the heroines and the heroes, never the same one twice in a row
  if (S(fem ? 'voice_mega_f' : 'voice_mega_m', {delay:0.12, duck:0.35, jit:0.03})) { S('tool_megaphone', {vol:0.45}); return; }
  if (S('tool_megaphone', {duck:0.25})) return;
  const ctx = M.ctx; if (!ctx || M.muted) return; const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sawtooth'; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
  const g = ctx.createGain(); o.connect(bp); bp.connect(g); g.connect(M.fx);
  const syl = 6; for (let i = 0; i < syl; i++) { const ti = t + i * 0.13; o.frequency.setValueAtTime(rand(150, 240), ti); bp.frequency.setValueAtTime(pick([700, 1100, 1700, 2300]), ti); g.gain.setValueAtTime(0.0001, ti); g.gain.exponentialRampToValueAtTime(0.12, ti + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.11); }
  o.start(t); o.stop(t + syl * 0.13 + 0.05);
  sfx(1800, 0.08, 'square', 0.03);
}

// ------------------------------------------------ colliders
E.run = 0; E.later = (fn, ms) => { const r = E.run; setTimeout(() => { if (E.run === r) fn(); }, ms); }; // timers die with the phase (restart-safe)
E.box = (x0, x1, z0, z1, h = 99) => E.boxes.push({x0, x1, z0, z1, h});
E.circle = (x, z, r, h) => E.colliders.push({x, z, r, h});
// oriented solid box (cars, benches, kiosks): stored as AABB of the rotated footprint
E.obb = (x, z, w, d, rot = 0, h = 99) => { const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); const hw = (w * c + d * sn) / 2, hd = (w * sn + d * c) / 2; E.box(x - hw, x + hw, z - hd, z + hd, h); };
const STEP = 0.42; const tmpV3 = new THREE.Vector3();
E.groundAt = (x, z, y = 0) => {
  let g = E.phase && E.phase.groundAt ? E.phase.groundAt(x, z) : 0;
  for (const b of E.boxes) if (b.h < 40 && b.h <= y + STEP && x > b.x0 - 0.12 && x < b.x1 + 0.12 && z > b.z0 - 0.12 && z < b.z1 + 0.12 && b.h > g) g = b.h;
  for (const c of E.colliders) if (c.h !== undefined && c.h <= y + STEP && c.h > g && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) g = c.h;
  return g;
};
function resolve(p, r = 0.4) {
  let hit = false; const py = p.y || 0;
  for (const c of E.colliders) {
    if (c.h !== undefined && py >= c.h - STEP) continue;
    const dx = p.x - c.x, m = c.r + r; if (dx > m || dx < -m) continue; const dz = p.z - c.z, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; const d = Math.sqrt(d2);
    if (d > 0.0001) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; hit = true; }
  }
  for (const b of E.boxes) {
    if (p.x <= b.x0 - r || p.x >= b.x1 + r || py >= b.h - STEP) continue;
    if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) {
      const dl = p.x - (b.x0 - r), dr = (b.x1 + r) - p.x, dd = p.z - (b.z0 - r), du = (b.z1 + r) - p.z;
      const m = Math.min(dl, dr, dd, du);
      if (m === dl) p.x = b.x0 - r; else if (m === dr) p.x = b.x1 + r; else if (m === dd) p.z = b.z0 - r; else p.z = b.z1 + r;
      hit = true;
    }
  }
  if (E.bounds) { const b = E.bounds; const ox = p.x, oz = p.z; p.x = clamp(p.x, b[0], b[1]); p.z = clamp(p.z, b[2], b[3]); if (ox !== p.x || oz !== p.z) hit = true; }
  return hit;
}

// ------------------------------------------------ input: keyboard / mouse / touch / gamepad
const keys = {};
const joy = {x:0, y:0, id:null}, gpMove = {x:0, y:0};
let touchSprint = false, gpSprint = false;
if (isTouch) document.body.classList.add('touch');
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (E.state === 'play' && e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON')) { e.target.blur(); if (['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); }
  keys[e.code] = true;
  if (e.code === 'KeyM') M.toggle();
  if (e.code === 'KeyV' && E.state === 'play') E.recenter();
  if (E.state === 'play') {
    if (e.code === 'KeyE') action('talk');
    if (e.code === 'KeyC' || e.code === 'ControlLeft') action('crouch');
    if (e.code === 'KeyF') action('use');
    if (e.code === 'KeyQ') action('mega');
    if (e.code === 'KeyT') action('phone');
    if (e.code === 'Space') action('jump');
    if (e.code === 'KeyR') action('fire');
    if (e.code === 'KeyX' && E.ot && E.endMission) E.endMission();   // overtime: end the mission now
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { E.pause(); e.preventDefault(); }
  } else if (E.state === 'pause') {
    if (e.code === 'Enter' || e.code === 'Escape') { E.resume(); e.preventDefault(); }
  } else if (E.state === 'dialog') {
    const n = {Digit1:0, Digit2:1, Digit3:2, Numpad1:0, Numpad2:1, Numpad3:2}[e.code];
    if (n !== undefined) dlgAnswer(n);
    if (e.code === 'ArrowDown') dlgFocus(1); if (e.code === 'ArrowUp') dlgFocus(-1);
    if (e.code === 'Enter') dlgAnswer(dlgFocusIdx);
    if (e.code === 'Escape') closeDialog();
  } else if (E.state === 'title' && e.code === 'Escape') { const b = $('mBack') || $('oBack') || $('pwCancel'); if (b) b.click(); } // Esc closes a main-menu pop-up
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function action(a) {
  if (E.state !== 'play' || E.player.anim) return;
  if (E.phase && E.phase.action && E.phase.action(a)) return;
  if (a === 'talk') E.tryTalk();
  else if (a === 'crouch') { if (!E.player.vehicle) { E.player.crouch = !E.player.crouch; syncTouch(); } }
  else if (a === 'use') E.toggleVehicle();
  else if (a === 'mega') E.megaphone();
  else if (a === 'phone') E.megaphone('phone');
  else if (a === 'jump') { if (E.player.vehicle) E.player.vehicle.hbT = 0.5; else E.jump(); }
}
let drag = null;
canvas.addEventListener('pointerdown', e => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); drag = {id:e.pointerId, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, t:performance.now()}; try { canvas.setPointerCapture(e.pointerId); } catch(_) {} });
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return;
  E.cam.yaw -= (e.clientX - drag.x) * 0.006; E.cam.pitch = clamp(E.cam.pitch + (e.clientY - drag.y) * 0.004, E.phase && E.phase.crosshair ? -0.4 : 0.02, 1.15);
  drag.x = e.clientX; drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) E.cam.lastDrag = E.time;
});
canvas.addEventListener('pointerup', e => {
  if (drag && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8 && performance.now() - drag.t < 400 && E.state === 'play' && E.phase && E.phase.click) E.phase.click(e.clientX, e.clientY);
  drag = null;
});
canvas.addEventListener('pointercancel', () => drag = null);
canvas.addEventListener('wheel', e => { E.cam.base = clamp(E.cam.base + e.deltaY * 0.005, 3.5, 13); }, {passive:true});
const joyEl = $('joy'), joyKnob = joyEl.querySelector('i');
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  joy.x = dx; joy.y = -dy; joyKnob.style.transform = `translate(${dx * 36}px,${dy * 36}px)`;
}
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyMove(e); });
const joyEnd = () => { joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
['talk', 'crouch', 'use', 'fire', 'mega', 'jump'].forEach(a => { const b = $('t' + a[0].toUpperCase() + a.slice(1)); if (b) b.onclick = () => action(a); });
$('tPause').onclick = () => E.pause(); $('tCam').onclick = () => E.recenter(); $('tPhone').onclick = () => action('phone');
let fireHeldTouch = false; $('tFire').addEventListener('pointerdown', () => fireHeldTouch = true); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $('tFire').addEventListener(ev, () => fireHeldTouch = false));
// continuous action (hose / tools): R held, mouse held on the canvas, touch button held or RT held
E.holding = () => !!(keys.KeyR || fireHeldTouch || GP.rt || (drag && performance.now() - drag.t > 120 && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 12));
$('tSprint').addEventListener('pointerdown', () => { touchSprint = true; syncTouch(); });
['pointerup','pointerleave','pointercancel'].forEach(ev => $('tSprint').addEventListener(ev, () => { touchSprint = false; syncTouch(); }));
function syncTouch() { $('tCrouch').classList.toggle('on', E.player.crouch); $('tSprint').classList.toggle('on', touchSprint); }
function readMove() {
  let ix = 0, iz = 0;
  if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1;
  if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  ix += joy.x + gpMove.x; iz += joy.y + gpMove.y;
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const mv = {ix, iz, l:Math.min(1, l)}; return isTouch && E.state === 'play' && E.player && E.player.vehicle ? MOB.drive(mv) : mv;
}
// Xbox / standard gamepad
const GP = {prev:[], connected:false, focus:0, repeat:0};
function menuButtons() {
  const vis = el => el && !el.classList.contains('hidden') && el.getClientRects().length > 0;
  if (vis($('ovl'))) return [...$('ovl').querySelectorAll('button, input')].filter(b => vis(b));
  if (vis($('title'))) return [...$('title').querySelectorAll('.panel button, #ttRoute button')].filter(b => vis(b) && !b.disabled);
  return [];
}
function setMenuFocus(list, i) { list.forEach(b => b.classList.remove('gpfocus')); if (!list.length) return; GP.focus = (i + list.length) % list.length; list[GP.focus].classList.add('gpfocus'); list[GP.focus].scrollIntoView && list[GP.focus].scrollIntoView({block:'nearest'}); }
function pollGamepad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
  for (const p of pads) if (p && p.connected) { gp = p; break; }
  if (!gp) { gpMove.x = gpMove.y = 0; gpSprint = false; GP.connected = false; if (E.ot && E.otPad) E.otPad(false, dt); GP.rt = GP.x = GP.a = false; return; }
  if (!GP.connected) { GP.connected = true; toast(T('ui.gamepadOn'), 2.2); }
  const dz = v => Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;
  gpMove.x = dz(gp.axes[0] || 0); gpMove.y = -dz(gp.axes[1] || 0);
  const rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
  if (rx || ry) { E.cam.yaw -= rx * dt * 2.6; E.cam.pitch = clamp(E.cam.pitch + ry * dt * 1.4, E.phase && E.phase.crosshair ? -0.4 : 0.02, 1.15); E.cam.lastDrag = E.time; }
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const pr = i => b(i) && !GP.prev[i];
  gpSprint = b(5) || b(10); GP.rt = b(7); GP.x = b(2); GP.a = b(0);
  const st = E.state;
  if (st === 'play') {
    if (pr(0)) action('jump'); if (pr(2)) action('talk'); if (pr(1)) action('crouch'); if (pr(4)) action('mega'); if (pr(6)) action('phone'); if (pr(3)) action('use'); if (pr(7)) action('fire');
    if (pr(9)) E.pause(); if (pr(11)) E.recenter(); if (E.ot && E.otPad) E.otPad(b(13) || b(8), dt);   // goal met: hold D-pad down or View to end the mission
  } else if (st === 'dialog') {
    if (pr(12) || (gpMove.y > 0.6 && GP.repeat <= 0)) { dlgFocus(-1); GP.repeat = 0.25; }
    if (pr(13) || (gpMove.y < -0.6 && GP.repeat <= 0)) { dlgFocus(1); GP.repeat = 0.25; }
    if (pr(0) || pr(2)) dlgAnswer(dlgFocusIdx); if (pr(1)) closeDialog();
  } else if (st === 'cine' && !menuButtons().length) {   // films: js/skip.js. Here only the "Continue" button of a call
    if (pr(0) || pr(9)) { const n = [...document.querySelectorAll('#ccNext,#fnNext')].find(x => x.style.display !== 'none'); if (n) n.click(); }
  } else {
    const list = menuButtons();
    if (list.length) {
      if (!list.some(x => x.classList.contains('gpfocus'))) setMenuFocus(list, 0);
      const up = pr(12) || pr(14) || (GP.repeat <= 0 && (gpMove.y > 0.6 || gpMove.x < -0.6)), dn = pr(13) || pr(15) || (GP.repeat <= 0 && (gpMove.y < -0.6 || gpMove.x > 0.6));
      if (up) { setMenuFocus(list, GP.focus - 1); GP.repeat = 0.25; }
      if (dn) { setMenuFocus(list, GP.focus + 1); GP.repeat = 0.25; }
      if (pr(0) && list[GP.focus]) list[GP.focus].click();
      else if (pr(1) && st !== 'pause') { const bk = ['mBack', 'oBack', 'pwCancel', 'pBack', 'pNo'].map(i => $(i)).find(x => x); if (bk) bk.click(); } // B = back
    }
    if (st === 'title' && pr(9) && $('ovl').classList.contains('hidden')) $('startBtn').click();
    if (pr(9) && st === 'pause') E.resume();
    if (pr(1) && st === 'pause') { const bk = $('oBack') || $('pBack') || $('pNo'); if (bk) bk.click(); else E.resume(); }
  }
  if (GP.repeat > 0) GP.repeat -= dt;
  GP.prev = gp.buttons.map(x => x.pressed);
}

// ------------------------------------------------ player (inertia + natural motion)
E.player = {c:null, pos:new THREE.Vector3(), vel:new THREE.Vector3(), vy:0, air:false, airT:0, land:0, h:Math.PI, crouch:false, sprint:false, moving:false, speed:0, hidden:false, vehicle:null, mode:'walk', frozen:false, megaT:0, anim:null};
E.jump = () => {
  const p = E.player; if (p.vehicle || p.anim || p.frozen || p.air) return;
  if (p.crouch) { p.crouch = false; syncTouch(); return; }
  p.vy = 5.4 + Math.min(p.speed, 7.6) * 0.06; p.air = true; p.airT = 0; p.jumpT = 0.12;
  { const st = E.stam; st.v = Math.max(0, st.v - 0.2); if (st.v < 0.001) { st.v = 0; st.out = true; } st.shown = -1; }   // every jump costs a fifth of the stamina bar
  S('char_jump') || sfx(300, 0.08, 'triangle', 0.03, 380);
};
E.setHero = (opts, x, z, h) => {
  E.stam.v = 1; E.stam.out = false; E.stam.shown = -1;
  const p = E.player; E.riderScale = 0; p.c = makeChar(opts); scene.add(p.c.root);
  p.pos.set(x, 0, z); p.vel.set(0, 0, 0); p.vy = 0; p.air = false; p.land = 0; p.h = h; p.crouch = false; p.vehicle = null; p.anim = null; p.frozen = false; p.c.root.visible = true; p.mode = opts.mode || 'walk';
  giveTools(p.c); p.tool = null; p.toolWant = null; p.toolSw = 0; p.toolHold = 0; p.megaT = 0;
  E.checkpoint.set(x, 0, z); E.cam.yaw = h + Math.PI;
  camera.position.set(x - Math.sin(h) * 7, 4, z - Math.cos(h) * 7);
};
function localToWorld(v, lx, lz) { return [v.pos.x + Math.cos(v.h) * lx + Math.sin(v.h) * lz, v.pos.z - Math.sin(v.h) * lx + Math.cos(v.h) * lz]; }
// stamina: the hero can sprint for 10 s on a full bar, and each jump costs 20 % of it; it refills in 5 s whenever they are not sprinting. Run it dry and they must wait for it to fill up again
E.stam = {v:1, out:false, shown:-1};
E.stamStep = (want, moving, dt) => { const s = E.stam, run = want && moving && !s.out;
  if (run) { s.v -= dt / 10; if (s.v <= 0) { s.v = 0; s.out = true; } } else { s.v = Math.min(1, s.v + dt / 5); if (s.out && s.v >= 1) s.out = false; }
  const k = Math.round(s.v * 200) + (s.out ? 1000 : 0); if (k !== s.shown) { s.shown = k; const el = document.getElementById('stam'); if (el) { el.firstElementChild.nextElementSibling.firstElementChild.style.width = (s.v * 100).toFixed(1) + '%'; el.classList.toggle('out', s.out); el.classList.toggle('low', !s.out && s.v < 0.3); } }
  return run; };
function updPlayer(dt) {
  const p = E.player; if (p.frozen) return;
  if (p.anim || p.vehicle) E.stamStep(false, false, dt);   // resting in a car, on a bike or during a climb
  if (p.megaT > 0) p.megaT -= dt;
  updTool(dt);
  if (p.anim) { updMountAnim(dt); return; }
  if (E.phase.drivePlayer && E.phase.drivePlayer(dt)) return;
  const mv = readMove();
  if (p.vehicle) { driveVehicle(p.vehicle, mv, dt); return; }
  p.sprint = E.stamStep(!!(keys.ShiftLeft || keys.ShiftRight || touchSprint || gpSprint), mv.l > 0.08, dt);
  if (p.sprint && p.crouch) { p.crouch = false; syncTouch(); }
  const sp = (p.crouch ? 2.2 : p.sprint ? 7.6 : 4.4) * (E.fx.crowd > 0 ? 1.25 : 1) * (E.phase.speedMul || 1) * (p.land > 0 ? 0.7 : 1);
  let dx = 0, dz = 0;
  if (mv.l > 0.08) {
    const y = E.cam.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
    const mx = fx * mv.iz + rx * mv.ix, mz = fz * mv.iz + rz * mv.ix, ml = Math.hypot(mx, mz) || 1;
    dx = mx / ml * sp * mv.l; dz = mz / ml * sp * mv.l;
  }
  const acc = p.air ? 2.2 : (dx || dz) ? 9 : 11;
  p.vel.x += (dx - p.vel.x) * Math.min(1, acc * dt); p.vel.z += (dz - p.vel.z) * Math.min(1, acc * dt);
  p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
  p.speed = Math.hypot(p.vel.x, p.vel.z); p.moving = p.speed > 0.3;
  if (p.moving) {
    p.h = turnTo(p.h, Math.atan2(p.vel.x, p.vel.z), dt * 9);
    const want = p.h + Math.PI;
    const idle = E.time - E.cam.lastDrag, off = Math.abs(angDiff(E.cam.yaw, want)); // smart follow: drifts behind the hero; after a manual look it waits, then comes back
    if (idle > 1.2 && off < 1.8) E.cam.yaw = turnTo(E.cam.yaw, want, dt * 1.6); else if (idle > 3.5) E.cam.yaw = turnTo(E.cam.yaw, want, dt * 0.9);
  }
  // NPCs and parked vehicles are solid bodies
  for (const a of E.voters) if (!a.follow && a.c.root.visible) pushOut(p.pos, a.pos, 0.62);
  for (const a of E.enemies) if (a.c.root.visible && !(a.stun > 0 && a.pushT > 0)) pushOut(p.pos, a.pos, 0.62);
  for (const v of E.vehicles) { if (v === p.vehicle) continue; const L = (v.wb || 2.7) / 2 + (v.rider ? 0.25 : 0.7), r = v.rider ? 0.3 : (v.kind === 'bus' ? 1.35 : 1.0), ax = Math.sin(v.h), az = Math.cos(v.h);
    for (let k = -1; k <= 1.001; k += 0.5) tmpV3.set(v.pos.x + ax * L * k, 0, v.pos.z + az * L * k), pushOut(p.pos, tmpV3, r + 0.32); }
  if (resolve(p.pos, 0.35)) { p.vel.multiplyScalar(0.6); }
  // vertical: gravity, step-up on stairs/blocks, landing
  const g = E.groundAt(p.pos.x, p.pos.z, p.pos.y);
  if (!p.air && p.pos.y > g && p.pos.y - g <= 0.02 + p.speed * dt * 0.5) p.pos.y = g;   // walking down a slope (Barcelona's streets): stay on the ground instead of hopping off it every few steps
  if (p.air || p.pos.y > g + 0.01) {
    if (!p.air) { p.air = true; p.airT = 0; }   // stepped off an edge: the fall is timed from here, so a short drop is not a hard landing
    p.airT += dt; p.vy -= 17 * dt; p.pos.y += p.vy * dt;
    if (p.pos.y <= g) { p.pos.y = g; if (p.airT > 0.12) { p.land = Math.min(0.22, 0.06 + Math.max(0, -p.vy) * 0.02); if (p.vy < -5) sfx(110, 0.07, 'sine', 0.05); } p.vy = 0; p.air = false; }
  } else if (g - p.pos.y > 1.6) p.pos.y = g; else if (g > p.pos.y) p.pos.y += Math.min(g - p.pos.y, dt * 5.5); // climb a step smoothly
  if (p.land > 0) p.land -= dt;
  if (p.jumpT > 0) p.jumpT -= dt;
  const wasHid = p.hidden; p.hidden = p.crouch && E.bushes.some(b => Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < b.r);
  if (p.hidden && !wasHid) S('char_crouch_bush', {dur:1.1});   // slipping into a bush: rustle of leaves
  const c = p.c; c.root.position.copy(p.pos); c.root.rotation.set(0, p.h, 0);
  c.vy = p.vy; c.land = p.land;
  animChar(c, dt, p.speed, p.air ? 'jump' : toolMode(p) || (p.crouch ? 'crouch' : p.mode));
}
E.recenter = () => { E.cam.recT = 0.6; E.cam.lastDrag = -10; };
function placeCamera(dt) {
  if (E.phase.camera && E.phase.camera(dt)) return;
  const p = E.player, v = p.vehicle;
  if (E.cam.recT > 0) { E.cam.recT -= dt; E.cam.yaw = turnTo(E.cam.yaw, (v ? v.h : p.h) + Math.PI, dt * 9); E.cam.pitch += (0.3 - E.cam.pitch) * Math.min(1, dt * 8); }
  const base = v ? v.pos : p.pos;
  E.cam.y = (E.cam.y === undefined ? 0 : E.cam.y) + ((v ? 0 : p.pos.y) - (E.cam.y || 0)) * Math.min(1, dt * 6);
  const aim = !v && E.phase.crosshair; // aiming phases: the camera looks over the hero's head, so the crosshair is never on the hero and can be raised above the horizon
  const tgt = tmpV.set(base.x, (v ? (v.camY || 1.8) + v.pos.y : (p.crouch ? 1.05 : 1.5) + E.cam.y + (aim ? 0.75 : 0)), base.z);
  let d = v ? (v.camDist || 9) : E.cam.base * (E.cam.distMul || 1) * (p.sprint && p.moving ? 1.1 : 1);
  E.cam.dist += (d - E.cam.dist) * Math.min(1, dt * 3); d = E.cam.dist;
  const pitch = v ? Math.max(E.cam.pitch, 0.28) : aim ? E.cam.pitch : Math.max(0.02, E.cam.pitch), cp = Math.cos(pitch);
  if (v && E.time - E.cam.lastDrag > 1.0) E.cam.yaw = turnTo(E.cam.yaw, v.h + Math.PI, dt * 2.5);
  const want = tmpV2.set(tgt.x + Math.sin(E.cam.yaw) * d * cp, tgt.y + Math.sin(pitch) * d + 0.4, tgt.z + Math.cos(E.cam.yaw) * d * cp);
  if (E.indoor && E.phase.camClamp) E.phase.camClamp(want);
  if (E.phase.camLimit) E.phase.camLimit(tgt, want);
  { const n = 14; let ok = 1;
    for (let i = 1; i <= n; i++) { const t = i / n, x = tgt.x + (want.x - tgt.x) * t, y = tgt.y + (want.y - tgt.y) * t, z = tgt.z + (want.z - tgt.z) * t;
      if (E.boxes.some(b => y < b.h && x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) break;
      if (i > 2 && y < 7 && E.colliders.some(c => c.r < 1.6 && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + 0.35) ** 2)) break; ok = t; }
    if (ok < 1) { const t = Math.max(0.18, ok - 0.04); want.set(tgt.x + (want.x - tgt.x) * t, tgt.y + (want.y - tgt.y) * t + (1 - t) * 1.2, tgt.z + (want.z - tgt.z) * t); camera.position.lerp(want, 1 - Math.exp(-dt * 20)); } }
  if (E.cam.snap) { camera.position.copy(want); E.cam.snap = false; } else camera.position.lerp(want, 1 - Math.exp(-dt * 7));
  { const gy = (E.phase.groundAt ? E.phase.groundAt(camera.position.x, camera.position.z) : 0) + 0.6; if (camera.position.y < gy) camera.position.y = gy; }
  camera.lookAt(tgt.x - Math.sin(E.cam.yaw) * 2, tgt.y + 0.2, tgt.z - Math.cos(E.cam.yaw) * 2);
  const fast = (p.sprint && p.moving) || (v && Math.abs(v.vF) > v.max * 0.7);
  const fov = fast ? 66 : 60; camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
}

// ------------------------------------------------ vehicles (bicycle-model physics)
const VEH = { // max = top speed in m/s (car 68, pickup 60, bus 52, bicycle 38, scooter 33 km/h — the hero runs at 27 and walks at 16, so every step up is clearly faster); tTop = seconds of full throttle in a straight line to get there
  ev:{mass:1.05, max:20.0, tTop:7.4, brake:10, drag:0.05, roll:2.0, grip:7, maxSteer:0.55, wb:2.87, radius:1.9, camDist:10, camY:1.9, doorX:1.25, mode:'drive', susp:1},   // electric: one gear, instant pull, silent
  car:{mass:1, max:18.889, gears:5, tTop:10.6, brake:9.5, drag:0.06, roll:2.2, grip:6.5, maxSteer:0.55, wb:2.7, radius:1.9, camDist:10, camY:1.9, doorX:1.25, mode:'drive', susp:1},
  pickup:{mass:1.4, max:16.667, gears:5, tTop:10.8, brake:8.5, drag:0.06, roll:2.2, grip:6, maxSteer:0.5, wb:3.4, radius:2.4, camDist:11, camY:2.1, doorX:1.35, mode:'drive', susp:1},
  bus:{mass:5, max:14.444, gears:4, tTop:11.2, brake:6.5, drag:0.07, roll:2.5, grip:7.5, maxSteer:0.52, wb:5.6, radius:1.45, span:4.1, camDist:15, camY:3.2, doorX:-1.6, mode:'drive', susp:0.7},
  bike:{mass:0.12, max:10.556, tTop:6.4, brake:5.5, drag:0.08, roll:1.2, grip:14, maxSteer:0.62, wb:1.05, radius:0.6, camDist:6.8, camY:1.6, doorX:-0.55, mode:'ride', rider:true, lean:true},
  tuktuk:{mass:0.35, max:12.5, tTop:6.4, brake:7.5, drag:0.08, roll:2.0, grip:9, maxSteer:0.64, wb:1.95, radius:0.8, camDist:7.6, camY:2.1, doorX:0.75, mode:'drive', rider:true, riderY:0.3, riderYg:0.47, riderZg:0.3, riderZ:0.42, susp:1.2},   // Delhi auto-rickshaw: narrow, nimble, the driver in view
  scooter:{mass:0.1, max:9.167, tTop:6.3, brake:5, drag:0.1, roll:1.5, grip:12, maxSteer:0.6, wb:0.9, radius:0.55, camDist:6.5, camY:1.6, doorX:-0.5, mode:'scooter', rider:true, lean:true, riderY:0.17},
};
const GEAR_SHARE = {4:[0.15, 0.22, 0.28, 0.35], 5:[0.115, 0.155, 0.195, 0.235, 0.30]}, SHIFT_T = 0.24;
// automatic gearbox: each gear has its own pull (strong and short at the bottom, long and soft at the top); the drive is cut for a moment on every shift
function driveAccel(v, vF, thr, dt) {
  const u = Math.max(0, vF) / v.max;
  if (!v.gears) { v.gear = 0; v.rev = u; return (v.max / v.tTop) * 1.099 * (1.5 - u) * thr; } // legs / small motor: smooth build-up, no gears
  const n = v.gears, top = i => v.max * i / n; // top speed of gear i (1..n)
  if (!v.gear || v.gear < 1) v.gear = 1;
  if (v.shiftT > 0) v.shiftT -= dt;
  if (thr > 0.05 && v.gear < n && vF >= top(v.gear) - 0.05) { v.gear++; v.shiftT = SHIFT_T; v.pV = (v.pV || 0) + 0.5; }
  while (v.gear > 1 && vF < top(v.gear - 1) * 0.78) v.gear--;
  const lo = v.gear === 1 ? 0 : top(v.gear - 1) * 0.55, rev = clamp((Math.max(0, vF) - lo) / (top(v.gear) - lo), 0, 1); v.rev = rev;
  if (v.shiftT > 0) return 0;
  if (E.fx.fuel > 0) thr *= 1.7;
  const inGear = clamp((vF - top(v.gear - 1)) / (v.max / n), 0, 1);
  const tDrive = v.tTop - (n - 1) * SHIFT_T, a = (v.max / n) / (GEAR_SHARE[n][v.gear - 1] * tDrive);
  return a * (1.2 - 0.4 * inGear) * thr;
}

E.addVehicle = (veh, x, z, h, kind, o = {}) => {
  const v = Object.assign({g:veh.g, body:veh.body, wheels:veh.wheels, front:veh.front, tailLight:veh.brake, tick:veh.tick, indicate:veh.indicate, exhaustP:veh.exhaust, meshes:veh.meshes, spec:veh.spec, pos:new THREE.Vector3(x, 0, z), vel:new THREE.Vector3(), h, vF:0, steer:0, pitch:0, bank:0, type:veh.type, kind}, VEH[kind], o);
  v.g.position.copy(v.pos); v.g.rotation.y = h; scene.add(v.g); E.vehicles.push(v); vehTerrain(v);
  if (E.riderScale && v.mode === 'ride') v.g.scale.setScalar(E.riderScale);
  return v;
};
E.toggleVehicle = () => {
  const p = E.player; if (p.anim || p.air) return;
  if (p.vehicle) {
    const v = p.vehicle; if (Math.abs(v.vF) > 3) { toast(T('ui.slowDown'), 1.2); return; }
    v.vel.set(0, 0, 0); v.vF = 0; if (v.tailLight && v.tl) { v.tl = false; v.tailLight(false); }
    const [dx, dz] = doorRig(v, 1) ? localToWorld(v, ...E.doorSpot(v, 1)) : localToWorld(v, v.doorX, 0);
    p.anim = {type:'exit', v, t:0, from:new THREE.Vector3(v.pos.x, v.pos.y, v.pos.z), to:new THREE.Vector3(dx, v.pos.y, dz)};
    p.c.root.visible = !doorRig(v); return;
  }
  let best = null, bd = 4.2;
  for (const v of E.vehicles) { if (v.noEnter) continue; const d = v.pos.distanceTo(p.pos); if (d < bd) { bd = d; best = v; } }
  if (best) {
    let [dx, dz] = localToWorld(best, best.doorX, best.rider ? 0 : 0.6), path = null;
    if (doorRig(best, 1)) { path = E.doorPath(best, p.pos, 1); dx = path[path.length - 1].x; dz = path[path.length - 1].z; }   // always the driver's door, walking round the car if she is on the other side
    p.crouch = false; p.vel.set(0, 0, 0);
    p.anim = {type:'enter', v:best, t:0, from:p.pos.clone(), door:new THREE.Vector3(dx, p.pos.y, dz), path};
  }
};
// the driver's door of cars and pickups: a hinged panel (painted lower half, glass and frame above, handle) that swings out, and the dark cabin seen through the opening
function doorRig(v, side = 1) {
  const R = v.rigs || (v.rigs = {}); if (R[side] !== undefined) return R[side]; const sp = v.spec;
  if (v.g && v.g.userData.tripo && !v.rider && v.mode === 'drive') {   // Tripo model: its own door, cut out of the mesh, swings on its hinge; behind it a dark cabin opening
    const TD = v.g.userData.tdoors, key = v.kind === 'bus' ? (side === 1 ? 'front' : null) : (side === 1 ? 'drv' : 'pas'), L = TD && key && TD[key];
    if (!L) return (R[side] = sp && sp.seams && sp.seams.doors ? {hinge:new THREE.Group(), cab:new THREE.Group(), side} : null);
    const bb = new THREE.Box3(); for (const d of L) { d.h.updateMatrix(); const b = d.h.children[0].geometry; if (!b.boundingBox) b.computeBoundingBox(); bb.union(b.boundingBox.clone().applyMatrix4(d.h.matrix)); }
    let cab = new THREE.Group();
    if (v.kind !== 'bus') {   // the opening: a deep sill-to-belt box, and above the belt a shallower one set back from the A pillar, so nothing pokes through the glass or the roof
      const m = CABIN2 || (CABIN2 = stdMat({color:0x17191c, roughness:0.9, side:THREE.BackSide})), xo = side > 0 ? bb.max.x : bb.min.x, h = bb.max.y - bb.min.y, yb = bb.min.y + h * 0.64;
      const lo = new THREE.Mesh(CG.box, m); lo.position.set(xo - side * 0.3, (bb.min.y + 0.03 + yb) / 2, (bb.min.z + bb.max.z) / 2); lo.scale.set(0.5, yb - bb.min.y - 0.03, bb.max.z - bb.min.z - 0.05);
      const hi = new THREE.Mesh(CG.box, m), z0 = bb.min.z + 0.05, z1 = bb.max.z - 0.55, yt = bb.max.y - 0.22; hi.position.set(xo - side * 0.3, (yb + yt) / 2, (z0 + z1) / 2); hi.scale.set(0.26, yt - yb, z1 - z0);
      cab.add(lo, hi); cab.visible = false; v.body.add(cab); }
    const xo = side > 0 ? bb.max.x : bb.min.x, zc = v.kind === 'bus' ? (bb.min.z + bb.max.z) / 2 : (bb.min.z + bb.max.z) / 2 - 0.12;
    return (R[side] = {leaves:L, cab, side, spot:[xo + side * 0.45, zc], ang:v.kind === 'bus' ? 1.45 : 1.15}); }
  if (!sp || v.rider || v.mode !== 'drive' || !sp.seams || !sp.seams.doors || sp.seams.doors.length < 2) return (R[side] = null);
  const zf = sp.seams.doors[0][0] - 0.02, zr = sp.seams.doors[1][0] + 0.02, len = zf - zr, W = sp.W, Wc = sp.Wc || W * 0.92, y0 = sp.seams.doors[0][1], belt = sp.belt || sp.H * 0.85, roof = (sp.roof || sp.H + 0.5) - 0.06;
  const paint = v.meshes && v.meshes.paint ? v.meshes.paint.material : toon(0x888888), trim = toon(0x141516, {roughness:0.5}), chrome = toon(0xd8dcdf, {metalness:0.8, roughness:0.25});
  const glass = DOORGLASS || (DOORGLASS = stdMat({color:0x1c2a34, transparent:true, opacity:0.55, roughness:0.05, metalness:0.4}));
  const hinge = new THREE.Group(); hinge.position.set(side * (W / 2 + 0.01), 0, zf); v.body.add(hinge);
  const B = (m, x, y, z, a, b, c) => { const q = new THREE.Mesh(CG.box, m); q.position.set(x * side, y, z); q.scale.set(a, b, c); q.castShadow = true; hinge.add(q); return q; };
  B(paint, 0, (y0 + belt) / 2, -len / 2, 0.07, belt - y0, len); B(toon(0x2a2b2e, {roughness:0.8}), -0.045, (y0 + belt) / 2 + 0.03, -len / 2, 0.02, belt - y0 - 0.12, len - 0.12);
  const ix = -(W - Wc) / 2; B(glass, ix, (belt + roof) / 2, -len * 0.47, 0.02, roof - belt - 0.06, len * 0.86); B(trim, ix, roof, -len * 0.47, 0.05, 0.05, len * 0.9); B(trim, ix, (belt + roof) / 2, -len * 0.92, 0.05, roof - belt, 0.05); B(trim, ix * 0.5, belt + 0.01, -len / 2, 0.06, 0.04, len);
  B(chrome, 0.045, belt - 0.12, -len * 0.82, 0.03, 0.04, 0.2); B(trim, 0.06, belt + 0.02, -0.12, 0.12, 0.1, 0.16); // handle, mirror base
  const cab = new THREE.Mesh(CG.box, CABIN || (CABIN = stdMat({map:canvasTex(128, 96, (g) => { g.fillStyle = '#16181a'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#2c2e32'; g.fillRect(40, 30, 60, 60); g.fillStyle = '#34373c'; g.fillRect(44, 6, 50, 30); g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(24, 30, 16, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(0, 70, 128, 26); }), roughness:0.9})));
  cab.position.set(side * (W / 2 + 0.012), (y0 + roof) / 2, (zf + zr) / 2); cab.scale.set(0.02, roof - y0 - 0.04, len); v.body.add(cab);
  hinge.visible = cab.visible = false; return (R[side] = {hinge, cab, side});
}
let DOORGLASS = null, CABIN = null, CABIN2 = null;
function setDoor(v, k, side = 1) { const r = doorRig(v, side); if (!r) return; if (side === 1 && typeof v.doorK !== 'object') v.doorK = k; const vis = k > 0.01, e = k * k * (3 - 2 * k);
  if (r.leaves) { r.cab.visible = vis; for (const d of r.leaves) d.h.rotation.y = d.dir * side * r.ang * e; if (v.doorK && typeof v.doorK === 'object') v.doorK.front = k; return; }
  r.hinge.visible = r.cab.visible = vis; r.hinge.rotation.y = -1.2 * e * side; }
E.carDoor = (v, side, k) => setDoor(v, k, side); E.hasDoors = (v) => !!doorRig(v, 1);
// a walk to a car door that goes round the bonnet or the boot instead of through the car: waypoints (world) ending in front of the door on 'side' (+1 driver, -1 passenger)
E.doorSpot = (v, side) => { const rg = doorRig(v, side); if (rg && rg.spot) return rg.spot; const sp = v.spec || {}, W = sp.W || 1.9, dz = sp.seams && sp.seams.doors ? (sp.seams.doors[0][0] + sp.seams.doors[1][0]) / 2 - 0.12 : 0.6; return [side * (W / 2 + 0.42), dz]; };
E.doorPath = (v, from, side) => {
  const sp = v.spec || {}, W = sp.W || 1.9, L = sp.L || (v.wb || 2.7) + 1.6, c = Math.cos(v.h), s = Math.sin(v.h), dx = from.x - v.pos.x, dz = from.z - v.pos.z;
  const lx = c * dx - s * dz, lz = s * dx + c * dz, m = W / 2 + 0.65, e = L / 2 + 0.75, door = E.doorSpot(v, side), pts = [];
  if (lx * side < W / 2 + 0.15) { const ez = lz >= door[1] ? e : -e;
    if (lx * side < -W / 2 && Math.abs(lz) < e) pts.push([-side * m, ez]);
    pts.push([side * m, ez]); }
  pts.push(door);
  return pts.map(([x, z]) => { const [wx, wz] = localToWorld(v, x, z); return new THREE.Vector3(wx, from.y, wz); });
};
E.pathLen = (from, pts) => { let L = 0, a = from; for (const b of pts) { L += Math.hypot(b.x - a.x, b.z - a.z); a = b; } return L; };
E.pathAt = (from, pts, d) => { let a = from; for (const b of pts) { const l = Math.hypot(b.x - a.x, b.z - a.z); if (d <= l || b === pts[pts.length - 1]) { const k = l > 1e-4 ? Math.min(1, d / l) : 1; return {x:a.x + (b.x - a.x) * k, z:a.z + (b.z - a.z) * k, h:Math.atan2(b.x - a.x, b.z - a.z)}; } d -= l; a = b; } return {x:a.x, z:a.z, h:0}; };
function updMountAnim(dt) {
  const p = E.player, a = p.anim, v = a.v, c = p.c; a.t += dt;
  const rig = doorRig(v), OPEN = 0.38, IN = 0.55, CLOSE = 0.34;
  if (v.kind === 'scooter' && c.glb) { // step on: hands to the bars, left foot onto the deck, then the right; step off in reverse
    v.body.updateWorldMatrix(true, false); c.scoot = c.scoot || {}; c.scoot.M = v.body.matrixWorld; c.scoot.w = 0; c.scoot.ph = 0;
    const MT = 1.05;
    if (a.type === 'enter') { const walkT = Math.min(0.9, a.from.distanceTo(a.door) / 3.0), t = a.t - walkT;
      if (a.t < walkT) { const k = a.t / walkT; p.pos.lerpVectors(a.from, a.door, k); p.h = turnTo(p.h, Math.atan2(a.door.x - a.from.x, a.door.z - a.from.z), dt * 12); animChar(c, dt, 3.0, 'walk'); }
      else { const k = Math.min(1, t / MT); p.pos.copy(v.pos); p.h = v.h; c.scoot.m = k; animChar(c, dt, 0, 'scooter');
        if (k >= 1) { p.anim = null; p.vehicle = v; sfx(300, 0.2, 'sawtooth', 0.03, 500); } }
      c.root.position.set(p.pos.x, p.pos.y + (a.t >= walkT ? (v.riderY || 0) : 0), p.pos.z); c.root.rotation.set(0, p.h, 0);
    } else { const k = Math.min(1, a.t / (MT * 0.85));
      if (k < 1) { p.pos.copy(v.pos); p.h = v.h; c.scoot.m = 1 - k; animChar(c, dt, 0, 'scooter'); c.root.position.set(p.pos.x, p.pos.y + (v.riderY || 0), p.pos.z); }
      else { p.pos.copy(a.to); p.anim = null; p.vehicle = null; resolve(p.pos, 0.35); c.scoot.m = 0; animChar(c, dt, 0, 'idle'); c.root.position.copy(p.pos); }
      c.root.rotation.set(0, p.h, 0); }
    placeCamera(dt); return;
  }
  if (a.type === 'enter') {
    if (a.path && a.len === undefined) { a.len = E.pathLen(a.from, a.path); a.spd = a.len > 5 ? 4.8 : 3.2; }
    const walkT = a.path ? a.len / a.spd : Math.min(0.7, a.from.distanceTo(a.door) / 3.2), t = a.t - walkT;
    if (a.t < walkT && a.path) { const q = E.pathAt(a.from, a.path, a.t * a.spd); p.pos.x = q.x; p.pos.z = q.z; p.h = turnTo(p.h, q.h, dt * 10); animChar(c, dt, a.spd, a.spd > 4 ? 'run' : 'walk'); }
    else if (a.t < walkT) { const k = a.t / walkT; p.pos.lerpVectors(a.from, a.door, k); p.h = turnTo(p.h, Math.atan2(a.door.x - a.from.x, a.door.z - a.from.z), dt * 12); animChar(c, dt, 3.2, 'walk'); }
    else if (rig) { // open the door, climb in, pull the door shut
      if (t < OPEN) { setDoor(v, t / OPEN); p.h = turnTo(p.h, v.h - Math.PI / 2, dt * 12); animChar(c, dt, 0, 'talk'); if (!a.click) { a.click = 1; sfx(420, 0.06, 'square', 0.03, 300); } }
      else if (t < OPEN + IN) { const k = (t - OPEN) / IN; setDoor(v, 1); p.pos.lerpVectors(a.door, v.pos, k * 0.55); p.h = turnTo(p.h, v.h, dt * 9); animChar(c, dt, 0, k < 0.5 ? 'enter' : 'drive'); if (k > 0.75) p.c.root.visible = false; }
      else { const k = Math.min(1, (t - OPEN - IN) / CLOSE); setDoor(v, 1 - k); p.c.root.visible = false;
        if (k >= 1) { p.anim = null; p.vehicle = v; sfx(110, 0.22, 'square', 0.06, 70); E.cam.shake = Math.max(E.cam.shake || 0, 0.08); } }
    } else {
      const k = Math.min(1, t / 0.5);
      p.pos.lerpVectors(a.door, v.pos, k * (v.rider ? 1 : 0.6)); p.h = turnTo(p.h, v.h, dt * 10);
      animChar(c, dt, 0, k < 0.6 ? 'enter' : v.mode);
      if (k >= 1) { p.anim = null; p.vehicle = v; p.c.root.visible = !!v.rider; (v.kind === 'bike' && S('veh_bike_bell', {vol:0.7})) || sfx(v.rider ? 300 : 160, 0.25, 'sawtooth', 0.035, v.rider ? 500 : 90); }
    }
  } else if (rig) { // open the door from inside, step out, swing it shut behind her
    const t = a.t;
    if (t < OPEN) { setDoor(v, t / OPEN); p.c.root.visible = false; if (!a.click) { a.click = 1; sfx(420, 0.06, 'square', 0.03, 300); a.inside = new THREE.Vector3().lerpVectors(a.from, a.to, 0.45); } p.pos.copy(a.inside); p.h = v.h; }
    else if (t < OPEN + IN) { const k = (t - OPEN) / IN; setDoor(v, 1); p.c.root.visible = true; p.pos.lerpVectors(a.inside, a.to, k); p.h = turnTo(p.h, v.h + Math.PI / 2, dt * 8); animChar(c, dt, k < 0.5 ? 0 : 2, k < 0.5 ? 'enter' : 'walk'); }
    else { const k = Math.min(1, (t - OPEN - IN) / CLOSE); setDoor(v, 1 - k); p.h = turnTo(p.h, v.h - Math.PI / 2, dt * 10); animChar(c, dt, 0, k < 0.7 ? 'talk' : 'idle');
      if (k >= 1) { p.anim = null; p.vehicle = null; resolve(p.pos, 0.35); sfx(110, 0.22, 'square', 0.06, 70); } }
  } else {
    const k = Math.min(1, a.t / 0.55);
    p.pos.lerpVectors(a.from, a.to, k); p.h = turnTo(p.h, v.h + Math.PI / 2, dt * 8);
    animChar(c, dt, k < 1 ? 2.5 : 0, k < 0.4 ? 'enter' : 'walk');
    if (k >= 1) { p.anim = null; p.vehicle = null; resolve(p.pos, 0.35); }
  }
  c.root.position.set(p.pos.x, p.pos.y + ((a.type === 'enter' && v.rider && a.t > 0.6) ? ((c.glb && v.riderYg !== undefined ? v.riderYg : v.riderY) || 0.05) : 0), p.pos.z); c.root.rotation.set(0, p.h, 0);
  placeCamera(dt);
}
// vehicles follow the relief (phases with P.groundAt): height from both axles, body pitched along the slope
function vehTerrain(v) {
  const P = E.phase; if (!P || !P.groundAt) return;
  const fx = Math.sin(v.h), fz = Math.cos(v.h), L = Math.max(0.5, (v.wb || 2) / 2), hf = P.groundAt(v.pos.x + fx * L, v.pos.z + fz * L), hr = P.groundAt(v.pos.x - fx * L, v.pos.z - fz * L);
  v.pos.y = (hf + hr) / 2; v.slope = Math.atan2(hf - hr, 2 * L); v.g.rotation.order = 'YXZ'; v.g.position.y = v.pos.y; v.g.rotation.x = -v.slope;
}
function driveVehicle(v, mv, dt) {
  const p = E.player;
  const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -Math.cos(v.h), rz = Math.sin(v.h);
  let vF = v.vel.x * fx + v.vel.z * fz, vR = v.vel.x * rx + v.vel.z * rz;
  const thr = mv.iz, st = mv.ix;
  if (v.hbT > 0) v.hbT -= dt;
  const hb = !v.rider && (keys.Space || v.hbT > 0) && Math.abs(vF) > 0.6; // handbrake: the rear wheels lock and the tail slides out
  if (v.max0 === undefined) v.max0 = v.max; v.surf = E.phase.vehSurf ? E.phase.vehSurf(v) : 1; v.max = v.max0 * (E.fx.boost > 0 ? 1.4 : 1) * v.surf;   // electric boost power-up: higher top speed; a map can slow a vehicle on soft ground (sand)
  const sFrac = clamp(Math.abs(v.steer) / (v.maxSteer * 0.42), 0, 1), lim0 = v.max * (1 - 0.13 * sFrac); // the very top speed needs a straight line
  let kick = 1;
  if (v.kind === 'scooter') { // kick scooter: speed comes from the rider's kicks — strong pull while the foot pushes on the road, almost none in between
    const want = thr > 0.05 && vF > -0.3 && vF < lim0 * 0.97 ? 1 : 0; v.kickW = (v.kickW || 0) + (want - (v.kickW || 0)) * Math.min(1, dt * 5); v.kickPh = v.kickPh || 0;
    const fr = v.kickPh % 1; if (want || (fr > 0.02 && fr < 0.98)) v.kickPh += dt * (1.05 + 0.45 * clamp(vF / v.max, 0, 1)); else v.kickPh = Math.round(v.kickPh);
    const f2 = v.kickPh % 1; kick = f2 > 0.14 && f2 < 0.58 ? 2.25 : 0.12; }
  if (thr > 0.05) { if (vF < -0.5) vF += v.brake * thr * dt; else if (vF < lim0) vF = Math.min(lim0, vF + driveAccel(v, vF, thr, dt) * kick * (E.fx.boost > 0 ? 1.8 : 1) * dt); else vF -= Math.min(vF - lim0, (v.surf < 1 ? 4 : 1.6) * dt); }
  else { driveAccel(v, vF, 0, dt);
    if (thr < -0.05) { if (vF > 0.5) vF -= v.brake * (-thr) * dt; else vF -= (v.max / (v.tTop * 0.5)) * (-thr) * (1 - Math.max(0, -vF) / (v.max * 0.3)) * dt; }
    vF -= vF * v.drag * dt; if (Math.abs(thr) < 0.05) vF -= Math.sign(vF) * Math.min(Math.abs(vF), v.roll * dt); }
  if (hb) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 6.5 * dt);
  if (v.slope && Math.abs(vF) > 0.05) vF -= 9.8 * Math.sin(v.slope) * 0.35 * dt; // climbing costs speed, downhill gives a little back
  const maxSt = v.maxSteer * (1 - 0.55 * clamp(Math.abs(vF) / v.max, 0, 1));
  v.steer += (st * maxSt - v.steer) * Math.min(1, dt * 7);
  const yaw = -(vF / v.wb) * Math.tan(v.steer) * (hb ? 1.45 : 1);
  // the velocity keeps its direction while the body turns: tyres then pull it back in line (grip) — less grip once sliding or on the handbrake
  const wvx = fx * vF + rx * vR, wvz = fz * vF + rz * vR;
  v.h += yaw * dt;
  const nfx = Math.sin(v.h), nfz = Math.cos(v.h), nrx = -Math.cos(v.h), nrz = Math.sin(v.h);
  vF = wvx * nfx + wvz * nfz; vR = wvx * nrx + wvz * nrz;
  const slide = Math.abs(vR), grip = v.grip * (hb ? 0.2 : slide > 4 ? 0.55 : 1);
  const vR2 = vR * Math.exp(-grip * dt); { const before2 = Math.hypot(vF, vR); vF += Math.sign(vF || 1) * (slide - Math.abs(vR2)) * (hb ? 0.15 : 0.55); vR = vR2; const after2 = Math.hypot(vF, vR); if (after2 > before2 && after2 > 0) { vF *= before2 / after2; vR *= before2 / after2; } } // most of the cornering speed is kept
  v.vel.set(nfx * vF + nrx * vR, 0, nfz * vF + nrz * vR);
  const before = tmpV2.set(v.pos.x + v.vel.x * dt, v.pos.y, v.pos.z + v.vel.z * dt);
  v.pos.copy(before);
  // long vehicles (bus) collide with three circles along their axis, so the nose and tail can't sink into walls
  let hit = false; const offs = v.span ? [-v.span, 0, v.span] : [0];
  for (let it = 0; it < 2; it++) for (const o of offs) { const q = {x:v.pos.x + nfx * o, y:v.pos.y, z:v.pos.z + nfz * o}, ox = q.x, oz = q.z; if (resolve(q, v.radius)) { v.pos.x += q.x - ox; v.pos.z += q.z - oz; hit = true; } }
  if (hit) {
    const nx = v.pos.x - before.x, nz = v.pos.z - before.z, nl = Math.hypot(nx, nz) || 1;
    const vn = (v.vel.x * nx + v.vel.z * nz) / nl;
    if (vn < 0) { v.vel.x -= nx / nl * vn * 1.3; v.vel.z -= nz / nl * vn * 1.3; if (-vn > 4) { sfx(90, 0.2, 'square', 0.05); E.cam.shake = Math.min(0.5, -vn * 0.04); v.hV = (v.hV || 0) + Math.min(1.6, -vn * 0.12); } }
    vF = v.vel.x * nfx + v.vel.z * nfz;
  }
  // other vehicles are bodies with mass: parked cars get shoved, bicycles are knocked away
  for (const o of E.vehicles) { if (o === v) continue; const rr = (o.rider ? 0.45 : o.radius * 0.8) + (v.rider ? 0.4 : v.radius * 0.8), dx = v.pos.x - o.pos.x, dz = v.pos.z - o.pos.z, d = Math.hypot(dx, dz);
    if (d >= rr || d < 0.01) continue; const nx = dx / d, nz = dz / d, vn = (v.vel.x - o.vel.x) * nx + (v.vel.z - o.vel.z) * nz, ma = v.mass || 1, mb = o.mass || 1;
    v.pos.x += nx * (rr - d) * mb / (ma + mb); v.pos.z += nz * (rr - d) * mb / (ma + mb); o.pos.x -= nx * (rr - d) * ma / (ma + mb); o.pos.z -= nz * (rr - d) * ma / (ma + mb);
    if (vn < 0) { const jimp = -1.3 * vn / (1 / ma + 1 / mb); v.vel.x += nx * jimp / ma; v.vel.z += nz * jimp / ma; o.vel.x -= nx * jimp / mb; o.vel.z -= nz * jimp / mb; o.spin = (o.spin || 0) + (nx * nfz - nz * nfx) * vn * 0.12 / mb;
      if (-vn > 2.5) { sfx(110, 0.18, 'square', 0.05, 70); E.cam.shake = Math.min(0.4, -vn * 0.03); v.hV = (v.hV || 0) + 0.8; } vF = v.vel.x * nfx + v.vel.z * nfz; } }
  { // hard speed limit: steering used to turn side-slip back into forward speed without any ceiling (weaving pumped the speed up)
    const lim = v.max, sp = Math.hypot(v.vel.x, v.vel.z); if (sp > lim) { const k = lim / sp; v.vel.x *= k; v.vel.z *= k; }
    vF = clamp(v.vel.x * nfx + v.vel.z * nfz, -v.max * 0.3, lim); }
  const acc = (vF - v.vF) / Math.max(dt, 0.001); v.vF = vF;
  if (v.tailLight) { const tl = thr < -0.05 || hb || (thr > 0.05 && vF < -0.3); if (tl !== v.tl) { v.tl = tl; v.tailLight(tl); } } // brake lights
  if (v.indicate) {   // turn signals with the arrow keys: on as soon as she steers, and kept for one more blink after she straightens up (no flicker)
    const want = Math.abs(v.steer) > 0.2 && Math.abs(vF) > 0.3 ? (v.steer > 0 ? 'R' : 'L') : null;
    if (want) { v.indSide = want; v.indHold = 0.75; } else if (v.indSide && (v.indHold -= dt) <= 0) v.indSide = null;
    v.indicate(v.indSide || null); }
  // body on its suspension: dives under braking, squats on acceleration, rolls in corners, bounces after a bump
  const sp = v.susp || 0, pitchT = clamp(-acc * 0.0045, -0.07, 0.07) * sp, rollT = v.lean ? clamp(-yaw * Math.abs(vF) * 0.06, -0.55, 0.55) : clamp(yaw * vF * 0.011 - vR * 0.012, -0.1, 0.1) * sp;
  if (v.lean) { v.pitch = 0; v.bank += (rollT - v.bank) * Math.min(1, dt * 6); }
  else { v.pV = (v.pV || 0) + ((pitchT - v.pitch) * 70 - (v.pV || 0) * 9) * dt; v.pitch = clamp(v.pitch + v.pV * dt, -0.12, 0.12);
    v.rV = (v.rV || 0) + ((rollT - v.bank) * 70 - (v.rV || 0) * 9) * dt; v.bank = clamp(v.bank + v.rV * dt, -0.14, 0.14);
    v.hV = (v.hV || 0) + (-(v.heave || 0) * 130 - (v.hV || 0) * 10) * dt; v.heave = clamp((v.heave || 0) + v.hV * dt, -0.07, 0.1); }
  v.g.position.copy(v.pos); v.g.rotation.set(0, v.h, 0);
  vehTerrain(v);
  if (v.lean) { v.g.rotation.z = v.bank; } else { v.body.rotation.x = v.pitch; v.body.rotation.z = v.bank; v.body.position.y = v.heave || 0; }
  if (v.rider) { for (const w of v.wheels) w.rotation.x += Math.max(-0.5, Math.min(0.5, vF * dt / (w.userData.r || 0.4))); for (const f of v.front) f.rotation.y = -v.steer; }
  else { const keep = hb ? v.wheels.filter(w => !v.front.includes(w.parent)).map(w => w.rotation.x) : null; vxRoll(v, vF * dt, dt, undefined, -v.steer); if (keep) v.wheels.filter(w => !v.front.includes(w.parent)).forEach((w, i) => w.rotation.x = keep[i]); }   // handbrake: the rear wheels lock
  if (v.g.userData.crank) { v.g.userData.crank.rotation.x += vF * dt * 0.9; }
  // tyres: skid marks, smoke and squeal when sliding; a puff from the exhaust when pulling away
  if (!v.rider) {
    if ((hb && Math.abs(vF) > 2.5) || slide > 3.4) { const ang = Math.atan2(v.vel.x, v.vel.z);
      for (const w of v.wheels) { const pv = w.parent; if (v.front.includes(pv) && slide < 5) continue; const [wx, wz] = localToWorld(v, pv.position.x, pv.position.z);
        if (pv.userData.sx === undefined || Math.hypot(wx - pv.userData.sx, wz - pv.userData.sz) > 0.42) { pv.userData.sx = wx; pv.userData.sz = wz; skidMark(wx, wz, ang); if (Math.random() < 0.5) smokePuff(wx, 0.25, wz, 0.42); } }
      if (!v.sqT || E.time - v.sqT > 0.22) { v.sqT = E.time; tyreSfx(clamp((slide + Math.abs(vF) * 0.3) / 14, 0.15, 1)); } }
    if (v.exhaustP && thr > 0.4 && Math.abs(vF) < 9 && Math.random() < dt * 14) { const [ex, ez] = localToWorld(v, v.exhaustP[0], v.exhaustP[2]); smokePuff(ex, v.exhaustP[1], ez, 0.2); }
  }
  p.pos.copy(v.pos); p.h = v.h; p.moving = Math.abs(vF) > 0.5; p.speed = Math.abs(vF);
  if (v.rider) {
    E.seatRider(v, p.c);
    if (v.kind === 'scooter') { v.body.updateWorldMatrix(true, false); p.c.scoot = p.c.scoot || {}; Object.assign(p.c.scoot, {M:v.body.matrixWorld, ph:v.kickPh || 0, w:v.kickW || 0, m:1}); }
    animChar(p.c, dt, 0, toolMode(p) || v.mode);
  }
  for (const a of E.voters) pushOut(a.pos, v.pos, v.radius + 0.5, a.c);
  for (const a of E.enemies) pushOut(a.pos, v.pos, v.radius + 0.5, a.c);
}
// the rider on the saddle: root, pedals, grips (the feet and hands are solved onto them)
E.seatRider = (v, c) => { const p = {c};
    { const g = p.c.glb && v.riderYg !== undefined, rz = (g ? v.riderZg : v.riderZ) || 0; p.c.root.position.set(v.pos.x + Math.sin(v.h) * rz, v.pos.y + ((g ? v.riderYg : v.riderY) || 0.05), v.pos.z + Math.cos(v.h) * rz); } p.c.root.rotation.set(0, v.h, v.bank);
    p.c.pedal = v.g.userData.crank ? v.g.userData.crank.rotation.x : 0;
    if (v.kind === 'tuktuk') { v.g.updateWorldMatrix(true, false); const bp = p.c.barPts || (p.c.barPts = [new THREE.Vector3(), new THREE.Vector3()]); bp[0].set(-0.335, 1.045, 0.64).applyMatrix4(v.g.matrixWorld); bp[1].set(0.335, 1.045, 0.64).applyMatrix4(v.g.matrixWorld); } else p.c.barPts = null;   /* both fists on the handlebar of the auto-rickshaw */
    if (v.g.userData.crank) { const cr = v.g.userData.crank; cr.updateWorldMatrix(true, false); // pedal platforms in world space: the rider's feet are solved onto them (IK)
      p.c.pedalPts = p.c.pedalPts || [new THREE.Vector3(), new THREE.Vector3()]; p.c.pedalPts[0].set(-0.11, -0.16, 0).applyMatrix4(cr.matrixWorld); p.c.pedalPts[1].set(0.11, 0.16, 0).applyMatrix4(cr.matrixWorld);
      const bm = cr.parent.matrixWorld; p.c.seatPt = (p.c.seatPt || new THREE.Vector3()).set(0, 0.995, -0.235).applyMatrix4(bm);
      p.c.gripPts = p.c.gripPts || [new THREE.Vector3(), new THREE.Vector3()]; p.c.gripPts[0].set(-0.235, 1.025, 0.395).applyMatrix4(bm); p.c.gripPts[1].set(0.235, 1.025, 0.395).applyMatrix4(bm); }
};
// ------------------------------------------------ vehicle effects: skid marks, smoke, engine and tyre sounds, speedometer, coasting parked vehicles
function skidMark(x, z, ang) {
  let k = E.skid;
  if (!k || k.scene !== scene) { const g = new THREE.PlaneGeometry(0.2, 0.62).rotateX(-Math.PI / 2), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({color:0x0c0c0c, transparent:true, opacity:0.42, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}), 320);
    im.frustumCulled = false; im.count = 0; scene.add(im); k = E.skid = {im, i:0, scene, m:new THREE.Matrix4(), q:new THREE.Quaternion(), e:new THREE.Euler(), s:new THREE.Vector3(1, 1, 1), v:new THREE.Vector3()}; }
  k.e.set(0, ang, 0); k.q.setFromEuler(k.e); k.m.compose(k.v.set(x, 0.035 + E.groundAt(x, z, 0.5), z), k.q, k.s); k.im.setMatrixAt(k.i % 320, k.m); k.i++; k.im.count = Math.min(320, k.i); k.im.instanceMatrix.needsUpdate = true;
}
function smokePuff(x, y, z, grey) {
  const p = E.smoke; if (!p) return; const i = p.i = (p.i + 1) % p.n;
  p.pos[i * 3] = x + rand(-0.15, 0.15); p.pos[i * 3 + 1] = y; p.pos[i * 3 + 2] = z + rand(-0.15, 0.15);
  p.vel[i * 3] = rand(-0.4, 0.4); p.vel[i * 3 + 1] = rand(0.3, 0.9); p.vel[i * 3 + 2] = rand(-0.4, 0.4);
  p.col[i * 3] = p.col[i * 3 + 1] = p.col[i * 3 + 2] = grey * rand(0.7, 1); p.life[i] = rand(0.7, 1.3);
}
function tyreSfx(vol) {
  const ctx = M.ctx; if (!ctx || M.muted || M.fxOn === false || !M.noise) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = M.noise; src.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(1500, 2100); bp.Q.value = 7;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  src.connect(bp); bp.connect(g); g.connect(M.fx); src.start(t, Math.random() * 0.5); src.stop(t + 0.32);
}
const ENG = {};
// recorded vehicle loops: pitch and level follow the revs (gear changes included) and the throttle; bicycle and scooter follow the road speed
const ENG_REC = {pickup:'veh_car_loop', car:'veh_car_loop', bus:'veh_bus_loop', scooter:'veh_scooter_loop', bike:'veh_bike_loop'};
function engineRec(v, thr) {
  const name = ENG_REC[v.kind]; if (!name) return false;
  const sp = Math.abs(v.vF || 0), th = Math.abs(thr);
  if (v.kind === 'bike' || v.kind === 'scooter') { const k = clamp(sp / (v.kind === 'bike' ? 9 : 7), 0, 1);
    return SFX.loop('eng', name, {vol:k < 0.04 ? 0 : 0.25 + 0.75 * k, rate:0.8 + k * 0.45}); }
  const rev = clamp(0.18 + (v.rev || 0) * 0.92 - (v.shiftT > 0 ? 0.25 : 0), 0.1, 1.1), big = v.kind === 'bus';
  return SFX.loop('eng', name, {vol:0.55 + th * 0.35 + rev * 0.15, rate:(big ? 0.72 : 0.68) + rev * (big ? 0.55 : 0.75), rateT:0.06});
}
function engineSound(v, thr) { // continuous engine note of the vehicle being driven (gears: the pitch climbs and drops back on each shift); electric whine for the scooter, freewheel tick for the bicycle
  const ctx = M.ctx; if (!ctx) return; const t = ctx.currentTime;
  const on = v && !M.muted && M.fxOn !== false && E.state === 'play';
  if (!on) { if (ENG.g) ENG.g.gain.setTargetAtTime(0, t, 0.06); return; }
  if (engineRec(v, thr)) { if (ENG.g) ENG.g.gain.setTargetAtTime(0, t, 0.06); return; }   // recorded engine loop ready: the synthesized one stays silent
  if (v.kind === 'bike') { if (ENG.g) ENG.g.gain.setTargetAtTime(0, t, 0.06); if (Math.abs(v.vF) > 1.5 && Math.abs(thr) < 0.1) { v.tickA = (v.tickA || 0) + Math.abs(v.vF) * 0.016; if (v.tickA > 0.09) { v.tickA = 0; sfx(2600, 0.012, 'square', 0.006); } } return; }
  if (!ENG.g) { try { const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.Q.value = 1.2; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(M.fx); o1.start(); o2.start(); Object.assign(ENG, {o1, o2, f, g}); } catch (e) { return; } }
  const sp = Math.abs(v.vF), el = v.kind === 'scooter', big = v.kind === 'bus';
  let hz, vol, cut;
  if (v.kind === 'tuktuk') { const rev = clamp(sp / 12.5, 0, 1); hz = 52 + rev * 70 + Math.abs(thr) * 10; vol = 0.016 + Math.abs(thr) * 0.016; cut = 700 + rev * 900; }   // the two-stroke putter of an auto-rickshaw
  else if (v.kind === 'ev') { hz = 140 + sp * 34; vol = sp > 0.3 || Math.abs(thr) > 0.05 ? 0.008 + Math.abs(thr) * 0.012 : 0; cut = 1400 + sp * 60; }   // electric motor: a soft rising whine
  else if (el) { hz = 180 + sp * 46; vol = sp > 0.3 ? 0.012 + Math.abs(thr) * 0.01 : 0; cut = 1800; }
  else { const rev = 0.18 + (v.rev || 0) * 0.92 - (v.shiftT > 0 ? 0.25 : 0);
    hz = (big ? 34 : 46) + rev * (big ? 60 : 92); vol = 0.016 + Math.abs(thr) * 0.022 + rev * 0.008; cut = 260 + rev * 900 + Math.abs(thr) * 500; }
  ENG.o1.frequency.setTargetAtTime(hz, t, 0.05); ENG.o2.frequency.setTargetAtTime(hz * (el || v.kind === 'ev' ? 2.01 : 0.5), t, 0.05); ENG.f.frequency.setTargetAtTime(cut, t, 0.08); ENG.g.gain.setTargetAtTime(vol, t, 0.08);
}
// speed gauge (racing-game style, bottom corner): arc dial with a needle, digital read-out, current gear and a small rev bar
function speedGauge(pv) {
  let sd = E.speedo;
  if (!sd) { sd = E.speedo = document.createElement('canvas'); sd.id = 'speedo'; const dpr = Math.min(2, window.devicePixelRatio || 1); sd.width = 150 * dpr; sd.height = 114 * dpr; sd._dpr = dpr;
    sd.style.cssText = 'position:fixed;width:150px;height:114px;border-radius:75px 75px 16px 16px;pointer-events:none;display:none;z-index:6;opacity:.94;' + (isTouch ? 'right:176px;bottom:calc(30px + env(safe-area-inset-bottom,0px));transform:scale(.82);transform-origin:right bottom' : 'right:14px;bottom:calc(34px + env(safe-area-inset-bottom,0px))'); document.body.appendChild(sd); }
  if (!pv) { if (sd.style.display !== 'none') sd.style.display = 'none'; return; }
  if (isTouch) return;   /* a phone shows the speed in figures (js/mobile.js) */
  if (sd.style.display === 'none') sd.style.display = '';
  const mph = E.opts.mph, k = mph ? 2.237 : 3.6, sp = Math.abs(pv.vF) * k, top = pv.max * k, full = Math.ceil(top * 1.12 / 10) * 10;
  const gear = !pv.gears ? '' : pv.vF < -0.3 ? 'R' : Math.abs(pv.vF) < 0.15 && !(pv.shiftT > 0) && Math.abs(readMove().iz) < 0.05 ? 'N' : String(pv.gear || 1);
  const key = Math.round(sp * 4) + '|' + gear + '|' + Math.round((pv.rev || 0) * 24) + '|' + full + (mph ? 'm' : 'k'); if (sd._k === key) return; sd._k = key;
  const g = sd.getContext('2d'), d = sd._dpr; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 150, 114);
  const cx = 75, cy = 73, R = 58, A0 = Math.PI * 0.96, A1 = Math.PI * 2.04, ang = v => A0 + (A1 - A0) * clamp(v / full, 0, 1);
  g.fillStyle = 'rgba(10,12,18,.6)'; g.fillRect(0, 0, 150, 114);
  g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(cx, cy, R, A0, A1); g.stroke();
  const gr = g.createLinearGradient(cx - R, 0, cx + R, 0); gr.addColorStop(0, '#3ad1ff'); gr.addColorStop(0.6, '#ffd400'); gr.addColorStop(1, '#ff4030');
  if (sp > 0.3) { g.strokeStyle = gr; g.beginPath(); g.arc(cx, cy, R, A0, ang(sp)); g.stroke(); }
  g.lineCap = 'butt'; g.font = '700 8px Oswald,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const stepV = full <= 40 ? 5 : 10;
  for (let v = 0; v <= full + 0.01; v += stepV / 2) { const a = ang(v), big = Math.round(v / stepV * 2) % 2 === 0, r0 = R - (big ? 13 : 9), r1 = R - 5; g.strokeStyle = v > top + 0.5 ? 'rgba(255,90,70,.9)' : 'rgba(255,255,255,' + (big ? .85 : .4) + ')'; g.lineWidth = big ? 1.6 : 1;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
    if (big && (full <= 40 || v % 20 === 0)) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(String(v), cx + Math.cos(a) * (R - 21), cy + Math.sin(a) * (R - 21)); } }
  const a = ang(sp); g.strokeStyle = '#ff5a3c'; g.lineWidth = 2.4; g.lineCap = 'round'; g.shadowColor = 'rgba(255,80,50,.7)'; g.shadowBlur = 5;
  g.beginPath(); g.moveTo(cx - Math.cos(a) * 7, cy - Math.sin(a) * 7); g.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); g.stroke(); g.shadowBlur = 0;
  g.beginPath(); g.arc(cx, cy, 4.2, 0, 7); g.fillStyle = '#e8eaf0'; g.fill();
  g.fillStyle = '#fff'; g.font = '700 21px Oswald,Impact,Arial,sans-serif'; g.fillText(String(Math.round(sp)), cx, cy + 19);
  g.fillStyle = 'rgba(255,255,255,.62)'; g.font = '600 8px Oswald,Arial,sans-serif'; g.fillText(mph ? 'MPH' : 'KM/H', cx, cy + 32);
  if (gear) { g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(cx + 44, cy + 27, 9.5, 0, 7); g.fill(); g.fillStyle = pv.shiftT > 0 ? '#ffd400' : '#fff'; g.font = '700 12px Oswald,Arial,sans-serif'; g.fillText(gear, cx + 44, cy + 27.5);
    const bx = cx - 55, by = cy + 24, n = 6, rv = clamp(pv.rev || 0, 0, 1); for (let i = 0; i < n; i++) { g.fillStyle = i / n < rv ? (i >= n - 1 ? '#ff4030' : i >= n - 3 ? '#ffd400' : '#3ad1ff') : 'rgba(255,255,255,.16)'; g.fillRect(bx + i * 3.6, by + 8 - (3 + i * 1.3), 2.6, 3 + i * 1.3); } }
}
function updVehFx(dt) {
  const pv = E.state === 'play' ? E.player.vehicle : null;
  engineSound(pv, pv ? readMove().iz : 0);
  speedGauge(pv);
  for (const v of E.vehicles) {
    if (v.tick) v.tick(dt);
    if (v === E.player.vehicle) continue;
    if (v.indicate && v.indOff !== 1) { v.indOff = 1; v.indicate(null); }
    const sp = Math.hypot(v.vel.x, v.vel.z); // a vehicle that was hit coasts to a stop (and stays out of walls)
    if (sp > 0.05 || Math.abs(v.spin || 0) > 0.02) { v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt; v.h += (v.spin || 0) * dt; const k = Math.exp(-(v.rider ? 2.2 : 3.2) * dt); v.vel.multiplyScalar(k); v.spin = (v.spin || 0) * k;
      if (resolve(v.pos, v.rider ? 0.4 : v.radius * 0.8)) v.vel.multiplyScalar(0.4);
      const fwd = v.vel.x * Math.sin(v.h) + v.vel.z * Math.cos(v.h); vxRoll(v, fwd * dt, dt);
      v.g.position.copy(v.pos); v.g.rotation.y = v.h; vehTerrain(v); } else { v.vel.set(0, 0, 0); v.spin = 0; }
  }
}
// NPCs follow the terrain and climb steps like the player (phases with relief set P.npcGround)
function npcGround(o, dt) { const g = E.groundAt(o.pos.x, o.pos.z, o.pos.y); if (g - o.pos.y > 1.1) o.pos.y = g; /* placed below the ground (a map opening on a slope): straight up to it */ else if (g > o.pos.y) o.pos.y += Math.min(g - o.pos.y, dt * 5.5); else if (g < o.pos.y) o.pos.y = Math.max(g, o.pos.y - dt * 8); }
function pushOut(pos, from, r, c) {
  const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz);
  if (d < r && d > 0.01) { pos.x = from.x + dx / d * r; pos.z = from.z + dz / d * r; if (c) c.root.position.copy(pos); }
}

// ------------------------------------------------ megaphone (deterrence tool)
// tools live in the backpack: the hero reaches back, takes the tool out, uses it and puts it away a moment later
E.useTool = (name, mode, hold = 2.2) => { const p = E.player; p.toolWant = name; p.toolHold = hold; p.useMode = mode; return p.tool === name ? 0 : 0.45; };
function updTool(dt) {
  const p = E.player, c = p.c; if (!c || !c.handR) return; const T = giveTools(c);
  if (p.toolHold > 0) { p.toolHold -= dt; if (p.toolHold <= 0) p.toolWant = null; }
  if (p.toolSw === undefined) { p.toolSw = 0; p.tool = null; }
  if (p.toolSw <= 0 && (p.toolWant || null) !== p.tool && !(p.megaT > 0 && !p.toolWant)) { p.toolSw = 0.5; p.toolSwapped = false; sfx(900, 0.05, 'triangle', 0.02, 500); }
  if (p.toolSw > 0) { p.toolSw -= dt; const k = 1 - p.toolSw / 0.5; c.reach = Math.sin(Math.min(1, k) * Math.PI);
    if (!p.toolSwapped && k >= 0.5) { p.toolSwapped = true; p.tool = p.toolWant || null; for (const n in T) { T[n].visible = n === p.tool; if (T[n].userData.mate) T[n].userData.mate.visible = n === p.tool; } if (c.bow) c.bow.visible = !p.tool; }
    if (p.toolSw <= 0) c.reach = 0; }
}
const toolMode = (p) => p.megaT > 0 && !(p.toolSw > 0.22) && (p.tool || p.useMode === 'violin') ? (p.useMode || 'megaphone') : null;
const MEGA_R = 10, PHONE_R = 16, PHONE_HALF = 0.4; // megaphone: a shield, a circle around the hero that makes enemies step back a little; phone: a narrow beam that must be aimed at the enemy and drives it far away
E.megaphone = (kind = 'mega') => {
  const p = E.player;
  if (E.megaCD > 0) return;
  const phone = kind === 'phone', film = phone && Math.random() < 0.5;
  E.megaCD = 2.4; p.megaT = 1.1 + E.useTool(phone ? 'phone' : kind === 'violin' ? 'violin' : 'mega', phone ? (film ? 'film' : 'phone') : kind === 'violin' ? 'violin' : 'megaphone', 2.4);
  if (kind === 'violin') { p.megaT = 2.0; if (!S('tool_violin', {duck:0.35})) [659, 784, 880, 988, 880, 784].forEach((f, i) => setTimeout(() => sfx(f, 0.26, 'sawtooth', 0.035, f * 1.01), i * 170)); E.pBubble.innerHTML = '<div class="bubble mega">🎻 ♪ ♫ ♪</div>'; E.pBubbleT = 2.2; }
  else if (phone) { const L = T('ui.phoneLines'), half = L.length >> 1, line = film ? pick(L.slice(half)) : pick(L.slice(0, half)); E.pBubble.innerHTML = '<div class="bubble mega">' + (film ? '🎥 ' : '📱 ') + esc(line) + '</div>'; E.pBubbleT = 2.8; if (!S(film ? 'tool_phone_video' : 'tool_phone_photo', {delay:0.45})) [1320, 1760].forEach((f, i) => setTimeout(() => sfx(f, 0.09, 'sine', 0.05), 450 + i * 110)); }
  else { const sl = T(E.phase.id + '.slogans'); const line = Array.isArray(sl) ? pick(sl) : pick(T('ui.slogans'));
    E.pBubble.innerHTML = '<div class="bubble mega">📢 ' + esc(line) + '</div>'; E.pBubbleT = 2.6; setTimeout(megaSound, 380); }
  const gy0 = E.groundAt(p.pos.x, p.pos.z, p.pos.y) + 0.08, fx = Math.sin(p.h), fz = Math.cos(p.h);
  if (phone) { E.cone.position.set(p.pos.x, gy0, p.pos.z); E.cone.rotation.y = p.h; E.coneT = 0; } else { E.wave.position.set(p.pos.x, gy0, p.pos.z); E.waveT = 0; }
  for (const e of E.enemies) {
    if (e.converted || e.noStun || e.stun > 50) continue;
    const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, d = e.pos.distanceTo(p.pos);
    if (phone) { if (d > PHONE_R || (l > 1.1 && (dx * fx + dz * fz) / l < Math.cos(PHONE_HALF))) continue; } else if (d > MEGA_R) continue;
    e.stun = phone ? 2.8 : 3.4; e.state = 'patrol'; e.lostT = 0;
    e.push = new THREE.Vector2(dx / l, dz / l); e.pushT = phone ? 2.6 : 0.42;
    e.phoneStun = phone; if (phone) { e.phoneHits = (e.phoneHits || 0) + 1; e.calmT = 5 * Math.min(3, e.phoneHits) * E.cfg().calm; e.stun = e.calmT; e.pushT = 1.6; } // filmed: steps back, then stays out of action for 5 s, then 10 s, then 15 s
    e.bubbleShow = 1.8; e.el.innerHTML = '<div class="bubble">😣 ' + esc(VOICE.pick('r')) + (phone ? ' · ' + e.calmT + 's' : '') + '</div>';
  }
  E.det = Math.max(0, E.det - (phone ? 0.3 : 0.6));
  E.phase.onMegaphone && E.phase.onMegaphone(kind);
};
// dissuasion: an enemy that was just pushed back by the megaphone / the phone beam (and is still within range) can be talked out of it: it gives up, walks away and disappears. max = how many more the mission still needs
E.disHit = (R = 18, max = 99) => { let n = 0; for (const e of E.enemies) { if (n >= max) break; if (!e.dis && !e.disDone && !e.converted && !e.noStun && e.stun > 2.7 && e.pushT > 0.3 && e.pos.distanceTo(E.player.pos) < R) { e.dis = true; e.leaveT = 0; e.disDur = e.phoneStun ? e.calmT : 5; e.bubbleShow = 2; e.el.innerHTML = VOICE.html('x', '🏳️'); n++; } } return n; };
E.disStep = (e, dt) => { // dissuaded: walks away for ~3 s, stays out of action (5 s megaphone; 5/10/15 s phone), then goes back to patrol / attack. It only counts once for the mission (disDone)
  const pp = E.player.pos; e.leaveT += dt; e.stun = 99; e.noDetect = true;
  if (e.leaveT < 3.2) { const dx = e.pos.x - pp.x, dz = e.pos.z - pp.z, l = Math.hypot(dx, dz) || 1; e.pos.x += dx / l * 2.6 * dt; e.pos.z += dz / l * 2.6 * dt; e.c.root.position.copy(e.pos); e.c.root.rotation.y = Math.atan2(dx, dz); animChar(e.c, dt, 2.6, 'walk'); }
  else animChar(e.c, dt, 0, 'idle');
  if (e.leaveT >= (e.disDur || 5)) { e.dis = false; e.disDone = true; e.noDetect = false; e.stun = 0; e.state = 'patrol'; e.lostT = 0; e.el.style.display = 'none'; e.bubbleShow = 0; }
};
E.disUpdate = (dt) => { for (const e of E.enemies) if (e.dis && !e.converted) E.disStep(e, dt); };
function updMegaFx(dt) {
  if (E.megaCD > 0) E.megaCD -= dt;
  UI.tick(); if (window.ROOTS) ROOTS.tick(dt); VOICE.tick(dt);
  if (E.waveT < 0.8) { E.waveT += dt; const k = E.waveT / 0.8; E.wave.scale.setScalar(0.5 + k * (MEGA_R - 0.5)); E.wave.material.opacity = 0.7 * (1 - k); } else E.wave.material.opacity = 0;
  if (E.coneT < 0.9) { E.coneT += dt; const k = E.coneT / 0.9; E.cone.scale.setScalar(0.6 + k * (PHONE_R - 0.6)); E.cone.material.opacity = 0.75 * (1 - k); } else E.cone.material.opacity = 0;
  if (E.pBubbleT > 0) { E.pBubbleT -= dt; if (E.pBubbleT > 0.7 && E.player.c) bubTalk(E.player.c, E.pBubble, E.pBubbleT); const p = E.player, v = p.vehicle; E.place(E.pBubble, p.pos.x, (p.pos.y || 0) + (v && !v.rider ? 3.2 : 2.3), p.pos.z); } else E.pBubble.style.display = 'none';
}

// ------------------------------------------------ green & yellow hearts
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.5);
heartShape.bezierCurveTo(-0.1, -0.35, -0.5, -0.1, -0.5, 0.15);
heartShape.bezierCurveTo(-0.5, 0.45, -0.15, 0.55, 0, 0.3);
heartShape.bezierCurveTo(0.15, 0.55, 0.5, 0.45, 0.5, 0.15);
heartShape.bezierCurveTo(0.5, -0.1, 0.1, -0.35, 0, -0.5);
const heartGeo = new THREE.ExtrudeGeometry(heartShape, {depth:0.14, bevelEnabled:true, bevelSize:0.04, bevelThickness:0.04, bevelSegments:3, curveSegments:18}); heartGeo.center();
function makeHeart(col = 0x00a651, rim = 0xffd400) {
  const m = new THREE.Mesh(heartGeo, stdMat({color:col, emissive:col, emissiveIntensity:0.35, roughness:0.3, metalness:0.2}));
  const o = new THREE.Mesh(heartGeo, new THREE.MeshBasicMaterial({color:lin(rim), side:THREE.BackSide})); o.scale.setScalar(1.18); m.add(o); scene.add(m); m.scale.setScalar(0.01); return m;
}

// ------------------------------------------------ voters
E.addVoter = (c, x, z, data = {}) => {
  const h = Math.random() * Math.PI * 2;
  if (data.type) { const q = {x, z, y:0}; for (let k = 0; k < 3; k++) resolve(q, 0.45); x = q.x; z = q.z; } // street voters never spawn inside a solid
  c.root.position.set(x, 0, z); c.root.rotation.y = h; scene.add(c.root);
  const el = E.label('', '<div class="q">?</div>');
  const v = {c, pos:new THREE.Vector3(x, 0, z), h, converted:false, cool:0, heart:null, el, hop:0, data, mode:'idle', speed:0};
  E.voters.push(v); return v;
};
E.nearestVoter = (maxD = 2.9) => {
  let best = null, bd = maxD;
  for (const v of E.voters) { if (v.converted || v.noTalk) continue; const d = v.pos.distanceTo(E.player.pos); if (d < bd) { bd = d; best = v; } }
  return best;
};
// ------------------------------------------------ question decks
// Every bank is dealt like a shuffled deck that is saved between sessions: no question comes back before the whole bank
// has been seen, a new round never starts with the last questions of the previous one, and a voter who was answered
// wrong asks something else next time (so the right option cannot be learnt by trial and error).
const DECKS = (() => { try { return JSON.parse(localStorage.getItem('eowt_decks') || '{}') || {}; } catch (e) { return {}; } })();
E.draw = (key, n) => {
  if (!(n > 0)) return 0;
  let d = DECKS[key];
  if (!d || d.n !== n || !Array.isArray(d.o) || d.o.length !== n || !(d.p < n)) {
    const last = d && Array.isArray(d.o) ? d.o.slice(Math.max(0, (d.p | 0) - Math.max(1, Math.min(12, n / 3 | 0))), d.p | 0) : [];
    const o = shuffle([...Array(n).keys()]);
    d = DECKS[key] = {n, o:o.filter(i => !last.includes(i)).concat(o.filter(i => last.includes(i))), p:0};
  }
  const i = d.o[d.p++];
  try { localStorage.setItem('eowt_decks', JSON.stringify(DECKS)); } catch (e) {}
  return i;
};
E.drawT = (key) => E.draw(key, (T(key) || []).length);
E.tryTalk = () => {
  const pv = E.player.vehicle; if (pv && Math.abs(pv.vF) > 5) { toast(T('ui.slowDown'), 1.2); return; }
  const v = E.nearestVoter(pv ? pv.radius + 3.4 : 2.9); if (!v || v.cool > 0) return;
  if (pv) { pv.vel.set(0, 0, 0); pv.vF = 0; } // you can talk from the saddle or through the car window
  if (E.phase.qKey && v.data.qi == null) v.data.qi = E.drawT(E.phase.qKey);
  const q = E.phase.question(v); if (!q) return; if (E.phase.qKey && !v.data.name && !v.data.tech) q.say = VOICE.open(q.say);
  E.quiz(Object.assign(q, {onResult:ok => {
    if (ok) { if (!(E.phase.customConvert && E.phase.customConvert(v))) E.convert(v); }
    else { v.cool = 6; E.react(v.c, 'reject', 3.6); E.react(E.player.c, 'sad', 2.6, 0.9); if (E.phase.qKey) v.data.qi = null; toast(T('ui.bad')); if (!v.data.tech) VOICE.say(v, 'n'); E.det = Math.min(0.95, E.det + 0.25); S('npc_no', {pos:v.pos, delay:0.25}); S('ui_quiz_wrong') || sfx(220, 0.25, 'sawtooth', 0.05, 140); }
  }}));
};
E.convert = (v) => {
  v.converted = true; v.hop = 3.2; E.count++; v.c.re = null; E.react(E.player.c, 'victory', 2.2, 0.15); for (const o of E.voters) if (o !== v && o.converted && o.pos.distanceTo(v.pos) < 9) E.react(o.c, 'applaud', 2.8, Math.random() * 0.7);
  if (E.fx.boca) { E.fx.boca = 0; let b = null, bd = 18; for (const o of E.voters) { if (o === v || o.converted || o.noTalk || o.custom) continue; const d = o.pos.distanceTo(v.pos); if (d < bd) { bd = d; b = o; } } if (b) E.later(() => { if (!b.converted && E.state === 'play') { E.convert(b); toast('🗣️ ' + T('ui.pw.bocaDone'), 2.2); } }, 900); }
  v.heart = {m:makeHeart(), t:0};
  burst(E.confetti, v.pos.x, 2.1, v.pos.z, 90, 5, CC.slice(0, 3));
  E.checkpoint.copy(E.player.pos);
  v.el.style.display = 'none';
  toast(T('ui.ok'), 1.8); if (!v.data.name && !v.data.tech) VOICE.say(v, v.viaViolin ? 'b' : 'y'); S('npc_yes', {pos:v.pos, delay:0.3}); S('ui_quiz_right') || jingle();
  if (E.phase.onConvert) E.phase.onConvert(v);
  updHUD();
};
function updVoters(dt) {
  const pp = E.player.pos;
  for (const v of E.voters) {
    if (v.cool > 0) v.cool -= dt;
    const d = v.pos.distanceTo(pp);
    if (!v.custom) {
      if (v.wander && E.phase.wanderNext && (!v.converted || (v.tgt && v.keepWalking))) { // phase-routed pedestrians: pavement to pavement, over the zebra crossings, into squares and car parks, with pauses
        if (!v.tgt) { v.speed = 0; v.wt = (v.wt || 0) - dt; if (v.wt <= 0 && !v.converted) { const n = E.phase.wanderNext(v); if (n) { v.tgt = new THREE.Vector3(n.x, 0, n.z); v.wt = n.wait || 0; v.stuckT = 0; v.lastL = 1e9; v.segT = 0; } else v.wt = 1; } }
        else if (d > 5 || v.keepWalking) { const dx = v.tgt.x - v.pos.x, dz = v.tgt.z - v.pos.z, l = Math.hypot(dx, dz), sp = v.wsp || 1.3;   // never stops in the middle of a crossing
          if (l > 0.35) { let ux = dx / l, uz = dz / l;
            if (v.detT > 0) { v.detT -= dt; const c = 0.5, sn = 0.866 * v.detS; [ux, uz] = [ux * c - uz * sn, ux * sn + uz * c]; }   // side-step round a pole, a hydrant or a mailbox
            v.pos.x += ux * sp * dt; v.pos.z += uz * sp * dt; v.h = turnTo(v.h, Math.atan2(ux, uz), dt * 5); v.speed = sp; resolve(v.pos, 0.4);
            v.segT = (v.segT || 0) + dt;
            if (l < v.lastL - 0.05) { v.lastL = l; v.stuckT = 0; }
            if (v.segT > 30) { v.tgt = null; v.wt = 0.5; v.lost = true; v.keepWalking = false; }   // really blocked: find the nearest pavement point again
            else if ((v.stuckT += dt) > 0.4 && !(v.detT > 0)) { v.detT = 0.8; v.detS = v.detS === 1 ? -1 : 1; v.lastL = 1e9; } }
          else { v.tgt = null; v.keepWalking = false; } }
        else v.speed = 0;
      }
      else if (v.wander && !v.converted) {
        v.wt = (v.wt || 0) - dt;
        if (v.wt <= 0) { v.wt = rand(3, 7); v.tgt = Math.random() < 0.5 ? null : new THREE.Vector3(v.home.x + rand(-4, 4), 0, v.home.z + rand(-4, 4)); }
        if (v.tgt && d > 5) { const dx = v.tgt.x - v.pos.x, dz = v.tgt.z - v.pos.z, l = Math.hypot(dx, dz); if (l > 0.3) { v.pos.x += dx / l * 1.3 * dt; v.pos.z += dz / l * 1.3 * dt; v.h = turnTo(v.h, Math.atan2(dx, dz), dt * 5); v.speed = 1.3; if (resolve(v.pos, 0.4)) v.tgt = null; } else v.speed = 0; } else v.speed = 0;
      }
      if (d < 7 && !v.converted && !v.keepWalking) { v.h = turnTo(v.h, Math.atan2(pp.x - v.pos.x, pp.z - v.pos.z), dt * 3); v.speed = 0; }
      if (E.phase.npcGround) npcGround(v, dt);
      v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h;
      animChar(v.c, dt, v.speed || 0, v.hop > 0 ? 'cheer' : (d < 4 && !v.converted ? 'talk' : v.mode));
      if (v.hop > 0) v.hop -= dt;
    }
    if (v.heart) {
      const hh = v.heart; hh.t += dt; const base = v.c.root.position.y + v.c.body.position.y + 2.05; let y, s;
      if (hh.t < 0.45) { const k = hh.t / 0.45; y = base + 1.0 * Math.sin(k * Math.PI / 2); s = 0.9 * k; }
      else if (hh.t < 1.1) { const k = (hh.t - 0.45) / 0.65; y = base + 1.0 - 0.7 * k; s = 0.9 - 0.55 * k; }
      else { y = base + 0.3 + Math.sin(hh.t * 3) * 0.06; s = 0.35; }
      hh.m.position.set(v.c.root.position.x, y, v.c.root.position.z); hh.m.scale.setScalar(Math.max(0.01, s)); hh.m.rotation.y += dt * 2.2;
    }
    if (!v.converted && !v.noTalk && E.state === 'play') {
      if (d < 34) { const q = v.el.firstChild; q.className = 'q' + (v.cool > 0 ? ' cool' : ''); q.textContent = v.cool > 0 ? '…' : '?'; E.place(v.el, v.pos.x, v.c.root.position.y + 2.15, v.pos.z);   /* over the head, also on a street that climbs */ }
      else v.el.style.display = 'none';
    } else v.el.style.display = 'none';
  }
}

// ------------------------------------------------ enemies (stealth AI + megaphone stun)
const coneGeo = new THREE.CircleGeometry(1, 28, -Math.PI / 2 - 0.5, 1.0);
// patrol routes are cleaned against the scenery: waypoints are pushed out of solids and a detour point is added wherever a leg would cross one
function cleanPath(path) {
  if (!path.length || !Array.isArray(path[0])) return path;
  if (cleanPath.phase !== E.phase) { cleanPath.phase = E.phase; cleanPath.t0 = performance.now(); } // at most ~0.35 s of route finding per map, so a slow device never stalls on start
  const gy = (x, z) => (E.phase && E.phase.groundAt ? E.phase.groundAt(x, z) : 0), free = (x, z, r) => { const q = {x, y:gy(x, z), z}; for (let k = 0; k < 4; k++) if (!resolve(q, r)) break; return q; };
  const R = 0.55, blocked = (x, z) => { const q = {x, y:gy(x, z), z}; return resolve(q, R); };
  const clear = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5)); for (let k = 1; k < n; k++) if (blocked(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; };
  const route = (a, b) => { // breadth-first search on a small grid around the leg, then the path is pulled straight
    const cs = 0.8, x0 = Math.min(a[0], b[0]) - 10, z0 = Math.min(a[1], b[1]) - 10, nx = Math.ceil((Math.abs(a[0] - b[0]) + 20) / cs) + 1, nz = Math.ceil((Math.abs(a[1] - b[1]) + 20) / cs) + 1;
    const cell = (p) => Math.round((p[1] - z0) / cs) * nx + Math.round((p[0] - x0) / cs), pos = (i) => [x0 + (i % nx) * cs, z0 + (i / nx | 0) * cs], st = cell(a), go = cell(b), prev = new Int32Array(nx * nz).fill(-1), blk = new Int8Array(nx * nz), q = [st]; prev[st] = st;
    for (let h = 0; h < q.length && h < 9000; h++) { const c = q[h]; if (c === go) break; const cx = c % nx, cz = c / nx | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const ex = cx + dx, ez = cz + dz; if (ex < 0 || ez < 0 || ex >= nx || ez >= nz) continue; const n = ez * nx + ex; if (prev[n] >= 0) continue;
        if (!blk[n]) { const pp = pos(n); blk[n] = n === go || !blocked(pp[0], pp[1]) ? 1 : 2; } if (blk[n] === 2) continue; prev[n] = c; q.push(n); } }
    if (prev[go] < 0) return [];
    const cells = []; for (let c = go; c !== st; c = prev[c]) cells.push(pos(c)); cells.reverse(); cells.pop();
    const res = []; let cur = a, i = 0; while (i < cells.length) { if (clear(cur, b)) break; let j = cells.length - 1; while (j > i && !clear(cur, cells[j])) j--; res.push(cells[j]); cur = cells[j]; i = j + 1; }
    return res; };
  const bnd = E.bounds; E.bounds = null; // only the scenery counts here
  const pts = path.map(([x, z]) => { const q = free(x, z, 0.7); return [q.x, q.z]; }), out = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; out.push(a); if (pts.length === 1 || (pts.length === 2 && i === 1)) continue; if (performance.now() - cleanPath.t0 < 350 && !clear(a, b)) out.push(...route(a, b)); }
  if (pts.length === 2 && out.length > 2) { for (let k = out.length - 2; k > 0; k--) out.push(out[k]); } // a there-and-back patrol returns the same way round
  E.bounds = bnd; return out;
}
E.addEnemy = (c, path, o = {}) => {
  path = cleanPath(path);
  const coneMat = EFX.vision(0.5);
  const cone = new THREE.Mesh(coneGeo, coneMat); cone.rotation.x = -Math.PI / 2; cone.position.y = 0.06;
  const holder = new THREE.Group(); holder.add(cone); scene.add(holder);
  c.root.position.set(path[0][0], 0, path[0][1]); scene.add(c.root);
  const el = E.label(''); el.style.display = 'none';
  const cf = E.cfg();
  const e = Object.assign({c, path, wp:1 % path.length, pos:new THREE.Vector3(path[0][0], 0, path[0][1]), h:0, state:'patrol', wait:0, lostT:0, cone, coneMat, holder, el, bubbleT:2 + Math.random() * 6, bubbleShow:0, last:new THREE.Vector3(), speed:0, atkCD:0, converted:false,
    patrol:1.9, chase:4.2, rangeMul:1, lines:null, mode:'hold', stun:0, pushT:0}, o);
  e.chase *= cf.chase; e.patrol *= cf.chase;
  c.villain = true; E.enemies.push(e); return e;
};
function updEnemies(dt) {
  const p = E.player, pp = p.pos;
  let seeing = 0, closest = 1; const cf = E.cfg();
  const baseRange = (p.crouch ? 7 : (p.sprint && p.moving ? 15 : 11)) * cf.sight;
  const hear = p.crouch ? 1.6 : (p.sprint && p.moving ? 6 : 2.6) * cf.hear;
  for (const e of E.enemies) {
    if (e.atkCD > 0) e.atkCD -= dt;
    if (e.converted) {
      e.holder.visible = false; if (e.c.villain) { e.c.villain = false; E.react(e.c, 'defeat', 4); }
      let spd = 0;
      if (e.post) { // keeps order at the edge of the square: walks to a post there and takes along any troublemaker met on the way
        const vx = e.post[0] - e.pos.x, vz = e.post[1] - e.pos.z, vl = Math.hypot(vx, vz), there = vl <= 0.6;
        if (!there) { spd = 2.5; e.pos.x += vx / vl * spd * dt; e.pos.z += vz / vl * spd * dt; e.h = turnTo(e.h, Math.atan2(vx, vz), dt * 6); } else e.h = turnTo(e.h, Math.atan2(-e.pos.x, -e.pos.z), dt * 3);
        resolve(e.pos, 0.35);
        if (!e.holding) for (const o of E.enemies) if (!o.converted && o.kind === e.protectFrom && o.pos.distanceTo(e.pos) < (there ? 7 : 4.5)) {
          e.holding = o; o.heldBy = e; o.converted = true; o.state = 'patrol'; o.cone.visible = false; o.bubbleShow = 2; o.el.innerHTML = VOICE.html('r', '😣'); e.bubbleShow = 2; e.el.innerHTML = '<div class="bubble mega">🛡️ ' + esc(T('ui.protect')) + '</div>'; S('enemy_retreat', {pos:o.pos}) || sfx(520, 0.12, 'triangle', 0.04); break; }
        if (e.holding) { const o = e.holding, sx = e.pos.x + Math.cos(e.h) * 0.95, sz = e.pos.z - Math.sin(e.h) * 0.95, ox = sx - o.pos.x, oz = sz - o.pos.z, ol = Math.hypot(ox, oz), ms = Math.min(4.2, ol * 3);
          if (ol > 0.05) { o.pos.x += ox / ol * ms * dt; o.pos.z += oz / ol * ms * dt; } o.moveSpd = ol > 0.3 ? ms : spd; o.h = turnTo(o.h, ol > 1 ? Math.atan2(ox, oz) : e.h, dt * 6);
          if (there && ol < 0.5) { o.moveSpd = 0; e.holding = null; } } // delivered: the troublemaker stays at the edge
      } else if (e.heldBy) { spd = e.moveSpd || 0; }
      else if (e.guard) { // escort the player and keep hostile enemies away
        const ang = e.guardA || 0, gx = pp.x + Math.sin(p.h + ang) * 2.6, gz = pp.z + Math.cos(p.h + ang) * 2.6;
        const vx = gx - e.pos.x, vz = gz - e.pos.z, vl = Math.hypot(vx, vz);
        if (vl > 0.8) { spd = Math.min(7, vl * 1.6); e.pos.x += vx / vl * spd * dt; e.pos.z += vz / vl * spd * dt; e.h = turnTo(e.h, Math.atan2(vx, vz), dt * 6); }
        else e.h = turnTo(e.h, Math.atan2(pp.x - e.pos.x, pp.z - e.pos.z), dt * 2);
        resolve(e.pos, 0.35);
        for (const o of E.enemies) if (!o.converted && o.kind === e.protectFrom && o.stun <= 0 && o.pos.distanceTo(e.pos) < 5.5 && o.pos.distanceTo(pp) < 7) {
          o.stun = 3.5; o.state = 'patrol'; const dx2 = o.pos.x - e.pos.x, dz2 = o.pos.z - e.pos.z, l2 = Math.hypot(dx2, dz2) || 1; o.push = new THREE.Vector2(dx2 / l2, dz2 / l2); o.pushT = 1.2;
          o.bubbleShow = 1.6; o.el.innerHTML = VOICE.html('r', '😣');
          e.bubbleShow = 1.6; e.el.innerHTML = '<div class="bubble mega">🛡️ ' + esc(T('ui.protect')) + '</div>';
        }
      } else e.h = turnTo(e.h, Math.atan2(pp.x - e.pos.x, pp.z - e.pos.z), dt * 2);
      if (E.phase.npcGround) npcGround(e, dt); e.c.root.position.copy(e.pos); e.c.root.rotation.y = e.h;
      animChar(e.c, dt, spd, spd > 0.3 ? 'walk' : (e.calmMode || 'idle'));
      if (e.bubbleShow > 0) { e.bubbleShow -= dt; if (e.bubbleShow > 0.7) bubTalk(e.c, e.el, e.bubbleShow); E.place(e.el, e.pos.x, e.c.root.position.y + 2.35, e.pos.z); } else e.el.style.display = 'none';
      continue;
    }
    const range = baseRange * e.rangeMul;
    const dx = pp.x - e.pos.x, dz = pp.z - e.pos.z, d = Math.hypot(dx, dz);
    let tx, tz, spd = 0;
    if (e.calmT > 0) e.calmT -= dt;
    if (e.stun > 0) {
      e.stun -= dt;
      if (e.pushT > 0) { e.pushT -= dt; e.pos.x += e.push.x * 4.2 * dt; if (!E.phase.npcGround) e.pos.y = 0; e.pos.z += e.push.y * 4.2 * dt; e.h = turnTo(e.h, Math.atan2(e.push.x, e.push.y), dt * 8); spd = 4.2; }
      else { e.h += Math.sin(E.time * 3) * dt * 1.5; }
      resolve(e.pos, 0.35);
      if (E.phase.npcGround) npcGround(e, dt); e.c.root.position.copy(e.pos); e.c.root.rotation.y = e.h; if (!e.c.re) E.react(e.c, e.calmT > 0 ? 'think' : Math.random() < 0.5 ? 'scared' : 'angry', 2.4); animChar(e.c, dt, spd, spd > 0.3 ? 'walk' : 'idle');
      e.holder.visible = false;
      if (e.calmT > 0 && e.bubbleShow <= 0) { const n = Math.ceil(e.calmT); if (n !== e.calmShown) { e.calmShown = n; e.el.innerHTML = '<div class="bubble">📵 ' + n + 's</div>'; } E.place(e.el, e.pos.x, e.c.root.position.y + 2.35, e.pos.z); }
      else if (e.bubbleShow > 0) { e.bubbleShow -= dt; if (e.bubbleShow > 0.7) bubTalk(e.c, e.el, e.bubbleShow); E.place(e.el, e.pos.x, e.c.root.position.y + 2.35, e.pos.z); } else e.el.style.display = 'none';
      continue;
    }
    let sees = false;
    if (!p.hidden && !(p.vehicle && !p.vehicle.rider) && E.grace <= 0 && E.state === 'play') {
      if (d < range) { const dot = (dx * Math.sin(e.h) + dz * Math.cos(e.h)) / (d || 1); if (dot > Math.cos(cf.fov)) sees = true; }
      if (d < hear) sees = true;
      if (E.fx.cloak > 0) sees = false;
      if (e.calmT > 0) { sees = false; if (e.state === 'chase') e.state = 'patrol'; }
    }
    // on EASY the first look is only a doubt: a question mark, half a second to get out of sight
    if (cf.react && e.state !== 'chase') { if (sees) { const t0 = e.doubt || 0; e.doubt = t0 + dt; if (!t0) { e.bubbleShow = 0.9; e.el.innerHTML = '<div class="bubble"><b>?</b></div>'; } if (e.doubt < cf.react && d > 2) { sees = false; e.h = turnTo(e.h, Math.atan2(dx, dz), dt * 3); } } else e.doubt = Math.max(0, (e.doubt || 0) - dt * 0.7); }
    if (sees) {
      seeing++; closest = Math.min(closest, d / range); e.last.copy(pp); e.lostT = 0;
      if (e.state !== 'chase') { e.state = 'chase'; e.bubbleShow = 1.6; e.el.innerHTML = '<div class="bubble bad"><b>!</b> ' + esc(VOICE.pick('e') || T('ui.spotted')) + '</div>'; S(e.kind === 'police' ? 'enemy_police_whistle' : 'enemy_alert', {pos:e.pos, ref:14, max:90}) || sfx(880, 0.12, 'square', 0.05); }
    }
    if (e.state === 'chase') {
      if (sees && cf.team && (e.callT = (e.callT || 0) - dt) <= 0) { e.callT = 2.2; for (const o of E.enemies) if (o !== e && !o.converted && o.kind === e.kind && o.state === 'patrol' && !(o.stun > 0) && !(o.calmT > 0) && o.pos.distanceTo(e.pos) < cf.team) { o.state = 'chase'; o.last.copy(pp); o.lostT = 0; o.bubbleShow = 1.2; o.el.innerHTML = '<div class="bubble bad"><b>!</b></div>'; } }   /* HARD: the others of his group come running */
      if (!sees) { e.lostT += dt; if (cf.search && Math.hypot(e.last.x - e.pos.x, e.last.z - e.pos.z) < 0.8 && !(e.lookT > 0)) { e.lookT = cf.search; } if (e.lookT > 0) { e.lookT -= dt; e.h += Math.sin(E.time * 2.6 + e.pos.x) * dt * 2.4; e.lostT = Math.max(e.lostT - dt, 0); if (e.lookT <= 0) e.lostT = 99; } if (e.lostT > cf.memory) { e.lookT = 0; e.state = 'patrol'; let bi = 0, bd = 1e9; e.path.forEach((w, i) => { const dd = Math.hypot(w[0] - e.pos.x, w[1] - e.pos.z); if (dd < bd) { bd = dd; bi = i; } }); e.wp = bi; } }
      if (sees) e.lookT = 0; tx = e.last.x; tz = e.last.z; spd = e.lookT > 0 ? 0 : e.chase; if (cf.lead && sees && d > 3 && p.vel) { const k = Math.min(cf.lead, d / 14); tx += p.vel.x * k; tz += p.vel.z * k; }   /* HARD: he cuts the corner */
      if (sees && d < 1.25 && pp.y - e.pos.y < 0.9 && e.atkCD <= 0) { e.atkCD = 1.6; E.hit(e); }
    }
    if (e.state === 'patrol') {
      const w = e.path[e.wp]; tx = w[0]; tz = w[1]; spd = e.patrol;
      if (Math.hypot(tx - e.pos.x, tz - e.pos.z) < 0.3) { e.wait = 1.4; e.wp = (e.wp + 1) % e.path.length; e.stuckT = 0; }
      else { const mv = Math.hypot(e.pos.x - (e.lx === undefined ? e.pos.x : e.lx), e.pos.z - (e.lz === undefined ? e.pos.z : e.lz)); e.lx = e.pos.x; e.lz = e.pos.z; e.stuckT = e.wait > 0 || mv > spd * dt * 0.35 ? 0 : (e.stuckT || 0) + dt; if (e.stuckT > 2) { e.stuckT = 0; e.wp = (e.wp + 1) % e.path.length; } } // blocked by something: head for the next point instead of pushing against it
    }
    if (e.wait > 0) { e.wait -= dt; spd = 0; e.h += Math.sin(E.time * 2.5) * dt * 1.4; }
    const vx = tx - e.pos.x, vz = tz - e.pos.z, vl = Math.hypot(vx, vz);
    e.speed += ((spd > 0 && vl > 0.25 ? spd : 0) - e.speed) * Math.min(1, dt * 6);
    if (vl > 0.25) { e.pos.x += vx / vl * e.speed * dt; e.pos.z += vz / vl * e.speed * dt; e.h = turnTo(e.h, Math.atan2(vx, vz), dt * 6); }
    resolve(e.pos, 0.35);
    if (E.phase.npcGround) npcGround(e, dt); e.c.root.position.copy(e.pos); e.c.root.rotation.y = e.h;
    animChar(e.c, dt, e.speed, e.mode);
    e.holder.visible = true; e.holder.position.copy(e.pos); e.holder.rotation.y = e.h; e.cone.scale.setScalar(range);
    e.coneMat.color.setHex(e.state === 'chase' ? 0xff2030 : 0xffd400); e.coneMat.opacity = e.state === 'chase' ? 0.28 : 0.15; EFX.visionSync(e.coneMat);
    e.bubbleT -= dt;
    if (e.bubbleT <= 0 && e.state === 'patrol' && e.lines) { e.bubbleT = 6 + Math.random() * 6; if (d < 40) { e.bubbleShow = 3; e.el.innerHTML = '<div class="bubble bad">' + esc(pick(T(e.lines))) + '</div>'; } }
    if (e.bubbleShow > 0) { e.bubbleShow -= dt; if (e.bubbleShow > 0.7) bubTalk(e.c, e.el, e.bubbleShow); E.place(e.el, e.pos.x, e.c.root.position.y + 2.35, e.pos.z); } else e.el.style.display = 'none';
  }
  if (E.state === 'play' && E.enemies.some(e => e.state === 'chase' && !e.converted)) SFX.loop('chase', 'enemy_chase_loop', {fade:0.4});   // tension under a chase
  if (seeing) E.det = Math.min(1, E.det + dt * (0.5 + (1 - closest) * 1.1) * cf.det);
  else E.det = Math.max(0, E.det - dt * 0.22 * cf.cool);
  if (E.det >= 1) { E.det = 0.35; E.hit(null); }
}
E.resetEnemies = () => { for (const e of E.enemies) if (!e.converted && e.state === 'chase') { e.state = 'patrol'; e.pos.set(e.path[0][0], 0, e.path[0][1]); e.wp = 1 % e.path.length; } };

// on hard the extra patrols may begin right beside the hero: whoever stands within 22 m of her (at the start, after a lost life) begins the round at the far end of the path instead
E.settle = () => { if (!E.cfg().team || !E.player) return; const p = E.player.vehicle ? E.player.vehicle.pos : E.player.pos; for (const e of E.enemies) { if (e.converted || !e.path || !e.pos || Math.hypot(e.pos.x - p.x, e.pos.z - p.z) > 22) continue; let b = -1, bd = 22; e.path.forEach((q, i) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d > bd) { bd = d; b = i; } }); if (b < 0) continue; e.state = 'patrol'; e.pos.set(e.path[b][0], e.pos.y, e.path[b][1]); e.wp = (b + 1) % e.path.length; } };

// ------------------------------------------------ power-ups: tokens hidden around the maps (time, megaphone, one themed item per city) + rewards for playing well (hearts, lives)
const PW = {
  t5:{i:'⏱️', c:'#3ad1ff', use:() => { E.timeLeft += 5; }}, t10:{i:'⏰', c:'#ffd400', use:() => { E.timeLeft += 10; }},
  heart:{i:'❤️', c:'#ff5a6e', use:() => { E.hearts = Math.min(5, E.hearts + 1); }}, coco:{i:'🥥', c:'#8ad06a', use:() => { E.hearts = Math.min(5, E.hearts + 1); }},
  mega:{i:'📢', c:'#ffd400', dur:15}, boca:{i:'🗣️', c:'#7affb0', use:() => { E.fx.boca = 1; }}, check:{i:'✅', c:'#7affb0', use:() => { E.fx.check = 1; }}, cloak:{i:'🫥', c:'#b8a0ff', dur:8},
  rain:{i:'🌧️', c:'#6ab8ff'}, boost:{i:'⚡', c:'#4ae0ff', dur:10}, fuel:{i:'⛽', c:'#ff9a3c', dur:20}, range:{i:'💦', c:'#6ab8ff', dur:20}, agua:{i:'💧', c:'#39b6ff'}, bis:{i:'🎻', c:'#ffb070', dur:15}, crowd:{i:'🥁', c:'#7ab8e8', dur:20}, clear:{i:'🚧', c:'#ffd400', dur:20},
};
const PW_THEME = {rio:'coco', amazon:'rain', houston:'boost', barcelona:'range', paris:'bis', ba:'crowd', delhi:'clear', china:'cloak', geneva:'check'}, PW_BOCA = ['rio', 'houston', 'ba', 'amazon'];
E.fx = {}; E.powers = [];
E.givePower = (kind, quiet) => {
  const d = PW[kind]; if (!d) return; if (d.dur) E.fx[kind] = d.dur; if (d.use) d.use(); if (E.phase.onPower) E.phase.onPower(kind);
  if (!quiet) toast(d.i + ' ' + T('ui.pw.' + kind), 2.6); if (!S(kind === 'heart' || kind === 'coco' ? 'ui_heart_up' : 'ui_powerup')) { sfx(880, 0.09, 'triangle', 0.05, 1320); E.later(() => sfx(1320, 0.14, 'triangle', 0.05, 1760), 90); } updHUD();
};
E.addPower = (kind, x, z, y) => {
  const d = PW[kind]; if (!d) return null;
  const {sp, ring} = EFX.pickup(kind, d.c), gy = y !== undefined ? y : E.groundAt(x, z, 0); ring.position.set(x, gy + 0.06, z);
  sp.position.set(x, gy + 1.25, z); scene.add(sp); scene.add(ring); const o = {kind, x, z, y:gy, sp, ring, color:d.c, t:Math.random() * 6}; E.powers.push(o); return o;
};
function scatterPowers() { // tokens go to reachable spots away from the start, preferably tucked beside walls and corners
  E.powers = []; E.fx = {}; E.msDone = false; E.pwTaken = 0;
  if (E.phase.roadPowers) E.phase.roadPowers().forEach(([k, x, z]) => E.addPower(k, x, z));   // time-attack trails laid along the streets
  const P = E.phase, B = E.bounds || (P.mini ? [P.mini.x0 + 3, P.mini.x1 - 3, P.mini.z0 + 3, P.mini.z1 - 3] : null); if (!B || P.noPowers) return;
  const cs = 2, R = P.keepVehicle ? 2.1 : 0.7, nx = Math.floor((B[1] - B[0]) / cs) + 1, nz = Math.floor((B[3] - B[2]) / cs) + 1; if (nx * nz > 60000) return;
  const gy = (x, z) => (P.groundAt ? P.groundAt(x, z) : 0), free = new Int8Array(nx * nz), X = i => B[0] + (i % nx) * cs, Z = i => B[2] + (i / nx | 0) * cs;
  const isFree = (i) => { if (!free[i]) { const q = {x:X(i), y:gy(X(i), Z(i)), z:Z(i)}; free[i] = resolve(q, R) ? 2 : 1; } return free[i] === 1; };
  const pp = E.player.pos, st = clamp(Math.round((pp.z - B[2]) / cs), 0, nz - 1) * nx + clamp(Math.round((pp.x - B[0]) / cs), 0, nx - 1), seen = new Uint8Array(nx * nz), q = [st], cand = []; seen[st] = 1; free[st] = 1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % nx, cz = c / nx | 0; let walls = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ex = cx + dx, ez = cz + dz; if (ex < 0 || ez < 0 || ex >= nx || ez >= nz) { walls++; continue; } const n = ez * nx + ex; if (!isFree(n)) { walls++; continue; } if (!seen[n]) { seen[n] = 1; q.push(n); } }
    if (Math.hypot(X(c) - pp.x, Z(c) - pp.z) > 14) cand.push([c, walls + Math.random() * 1.2]); }
  if (cand.length < 12) return; cand.sort((a, b) => b[1] - a[1]);
  const cf = E.cfg(), kinds = []; for (let i = 0; i < cf.t5; i++) kinds.push('t5'); for (let i = 0; i < cf.t10; i++) kinds.push('t10');
  const th = PW_THEME[P.id], ths = th && P.themeSpots ? P.themeSpots() : null; if (th && !ths) kinds.push(th, th); if (P.touch && P.touch.includes('mega')) kinds.push('mega'); if (PW_BOCA.includes(P.id)) kinds.push('boca'); for (let i = 0; i < cf.extra; i++) { if (th && !ths) kinds.push(th); if (P.touch && P.touch.includes('mega')) kinds.push('mega'); }
  if (P.extraPowers) kinds.push(...P.extraPowers);
  const space = clamp(Math.sqrt((B[1] - B[0]) * (B[3] - B[2]) / (kinds.length * 5)), 9, 30), placed = [], taken = [];
  if (P.wantPowers) for (const [k, wx, wz] of P.wantPowers) { let b = null, bd = 1e9; for (const [c] of cand) { const x = X(c), z = Z(c), d = Math.hypot(x - wx, z - wz); if (d < bd && Math.abs(gy(x, z) - E.groundAt(x, z, gy(x, z))) <= 0.05) { bd = d; b = [x, z]; } } if (b) { E.addPower(k, b[0], b[1], gy(b[0], b[1])); taken.push(b); } }   /* tokens a map wants at a given place */
  for (const pass of [1, 0.6]) for (const [c] of cand) { if (placed.length >= kinds.length) break; const x = X(c), z = Z(c); if (placed.some(o => Math.hypot(o[0] - x, o[1] - z) < space * pass) || taken.some(o => Math.hypot(o[0] - x, o[1] - z) < 5)) continue; if (Math.abs(gy(x, z) - E.groundAt(x, z, gy(x, z))) > 0.05) continue; placed.push([x, z]); }
  shuffle(placed).forEach(([x, z], i) => E.addPower(kinds[i], x, z, gy(x, z)));
  if (ths) for (const [x, z] of ths) E.addPower(th, x, z, gy(x, z));
}
E.takePower = (o, i) => { // pick a token up (safe against any effect failing, so the token always disappears)
  const k = E.powers.indexOf(o); if (k < 0) return; E.powers.splice(k, 1); E.pwTaken = (E.pwTaken || 0) + 1; 
  try { EFX.take(o, () => { const p = E.player, v = p.vehicle; return {x:p.pos.x, y:p.pos.y + (v ? 1.3 : 1.05), z:p.pos.z}; }); } catch (err) { console.error(err); }
  try { E.givePower(o.kind); } catch (err) { console.error(err); } };
function updPowers(dt) {
  if (E.state !== 'play') return; const p = E.player, P = E.phase, reach = p.vehicle ? (p.vehicle.radius || 1.5) + 1.6 : 1.5;
  for (let i = E.powers.length - 1; i >= 0; i--) { const o = E.powers[i]; o.t += dt; o.sp.position.y = o.y + 1.25 + Math.sin(o.t * 2.4) * 0.14; EFX.spin(o, o.t);
    if (Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < reach && Math.abs(p.pos.y - o.y) < 2.5) E.takePower(o, i); }
  let chips = '', act = null; for (const k in E.fx) if (PW[k] && PW[k].dur && E.fx[k] > 0) act = PW[k].c; EFX.hold(act); for (const k in E.fx) { if (!PW[k]) continue; if (PW[k].dur) { if (E.fx[k] > 0) { E.fx[k] -= dt; if (E.fx[k] > 0) chips += '<span>' + UI.rich(PW[k].i + ' ' + Math.ceil(E.fx[k]) + 's') + '</span>'; else if (P.onPowerEnd) P.onPowerEnd(k); } } else if (E.fx[k]) chips += '<span>' + UI.rich(PW[k].i + ' ') + '</span>'; }
  let el = E.fxEl; if (!el) { el = E.fxEl = document.createElement('div'); el.id = 'pwfx'; el.style.cssText = 'position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));display:flex;gap:6px;pointer-events:none;z-index:6;font:700 14px/1 Oswald,Arial,sans-serif;color:#fff'; document.body.appendChild(el); const stl = document.createElement('style'); stl.textContent = '#pwfx span{background:rgba(10,12,18,.66);border:1px solid rgba(255,255,255,.35);border-radius:14px;padding:5px 9px}'; document.head.appendChild(stl); }
  if (el._h !== chips) { el._h = chips; el.innerHTML = chips; }
  if (E.fx.mega > 0) E.megaCD = 0;
  // reward for playing well: one extra heart per phase when the first milestone of the objective is reached
  if (!E.msDone && P.counters) { const ms = P.heartAt || [0, 5], c = P.counters()[ms[0]]; if (c && c[1] >= ms[1]) { E.msDone = true; if (E.hearts < 5) { E.givePower('heart', true); toast('❤️ ' + T('ui.pw.milestone'), 2.8); } } }
}
// ------------------------------------------------ hearts / lives
E.hit = (src) => {
  if (E.grace > 0 || E.state !== 'play') return;
  E.hearts--; E.hits++; E.grace = 1.8 * E.cfg().grace; E.cam.shake = 0.35; E.react(E.player.c, 'scared', 1.6); if (src && src.c) E.react(src.c, 'laugh', 2.4);
  flash(); S(E.hearts <= 0 ? 'ui_life_lost' : 'char_hurt', {must:true}) || sfx(160, 0.4, 'sawtooth', 0.07, 70);
  const p = E.player;
  if (src && src.pos && !p.vehicle) { const dx = p.pos.x - src.pos.x, dz = p.pos.z - src.pos.z, d = Math.hypot(dx, dz) || 1; p.vel.set(dx / d * 6, 0, dz / d * 6); }
  if (E.hearts <= 0) {
    E.lives--;
    if (E.lives <= 0) { updHUD(); E.gameOver('lives'); return; }
    E.hearts = 3; toast(T('ui.lifeLost'), 2.8); E.respawn();
  } else toast(T('ui.hit'), 1.6);
  updHUD();
};
E.respawn = () => {
  const p = E.player; p.anim = null;
  if (p.vehicle && !E.phase.keepVehicle) { p.vehicle.vel.set(0, 0, 0); p.vehicle = null; p.c.root.visible = true; }
  if (!p.vehicle) { p.pos.copy(E.checkpoint); p.vel.set(0, 0, 0); }
  else { p.vehicle.pos.copy(E.checkpoint); p.vehicle.vel.set(0, 0, 0); }
  E.det = 0; E.grace = 2.4 * E.cfg().grace; E.resetEnemies(); E.settle();
};

// ------------------------------------------------ quiz dialog
let dlg = null, dlgFocusIdx = 0;
// Answer balancing: the correct option must not give itself away by being the longest. The correct text is cut at a
// natural clause boundary (its full explanation is shown after a right answer) and neutral "authority" tails are added
// so that the longest option is the right one in only about a third of the questions (tails go on right and wrong ones).
function quizBalance(q) {
  if (q.correct !== 0 || q.options.length !== 3 || q.noBalance) return q;
  const o = q.options.slice(), wr = [o[1], o[2]], mx = Math.max(o[1].length, o[2].length), avg = (o[1].length + o[2].length) / 2;
  // a comma is only a place to stop when a new thought follows it ("…, and", "…, but", "…, because"): never inside a list or before a verb still to come
  const JOIN = /^\s*(?:e|mas|porque|pois|para|então|embora|enquanto|o que|mesmo|sem|inclusive|sobretudo|principalmente|y|pero|para que|entonces|aunque|mientras|lo que|incluso|sin|sobre todo|and|but|because|so|to|although|while|even|without|especially|mainly|et|mais|car|pour|donc|bien que|tandis que|ce qui|même|sans|surtout|ed|ma|perché|per|quindi|anche se|mentre|il che|anche|senza|soprattutto)\s|^(?:并|但|而|因为|所以|以便|不过|同时|也|尤其|从而|还)/i;
  const FRONT = /^\s*(?:em|no|na|nos|nas|ao|à|aos|desde|quando|se|depois|antes|com|sem|para|por|pela|pelo|segundo|durante|entre|como|até|além|apesar|en|al|cuando|si|después|con|sin|según|tras|hasta|además|in|on|at|since|when|if|after|before|with|without|for|by|under|during|between|as|until|besides|despite|from|à|au|aux|dans|depuis|quand|lorsque|après|avant|avec|sans|pour|par|selon|pendant|entre|jusqu|malgré|dès|nel|nella|nei|da|dal|dalla|dopo|prima|per|secondo|durante|tra|fino|oltre|nonostante)\s|^(?:在|从|自|当|如果|除了|根据|由于|虽然|为了|对|经过)/i;
  let full = null; const hang = (s, i) => { if (/\d/.test(s[i + 1] || '') && /\d/.test(s[i - 1] || '')) return true; const rest = s.slice(i + 1), last = s.slice(0, i).split(/[.;:!?。；：！？]\s*/).pop(); if (/[,，]/.test(s[i]) && !JOIN.test(rest) && (/[,，]/.test(rest) || /[,，]/.test(last) || FRONT.test(last))) return true; if (!/[a-zà-ÿ]/i.test(s)) return false; const p = s.slice(0, i), c = p.slice(Math.max(p.lastIndexOf(','), p.lastIndexOf(':'), p.lastIndexOf(';')) + 1).trim(); return c.length < p.length - 2 && c.split(/\s+/).length < 3; };   /* never cut after a clause of one or two words */
  if (o[0].length > mx) { const re = /([.;:—。；：！？!?,，])\s*/g; let m;
    while ((m = re.exec(o[0]))) { if (hang(o[0], m.index)) continue; const cut = m.index + (/[.。！？!?]/.test(m[1]) ? 1 : 0); let head = o[0].slice(0, cut).replace(/[;:—；：,，]\s*$/, '').trim();
      if (head.length > mx * 1.05) break; if (head.length >= avg * 0.7) { if (!/[.。!?！？]$/.test(head)) head += /[\u4e00-\u9fff]/.test(head) ? '。' : '.'; full = o[0]; o[0] = head; break; } } }
  const tails = q.tails || T('ui.tails'); if (!Array.isArray(tails)) return Object.assign({}, q, {options:o, full});
  let h = 0; for (const ch of q.say || o[1]) h = (h * 31 + ch.charCodeAt(0)) | 0; h = Math.abs(h);
  // the right answer may be a little longer than the others, never by much; the tail goes on a wrong one when that is needed, and as often on the right one, so it gives nothing away
  const target = h % 3, wt = target || 1 + (h >> 5) % 2, plain = x => /[.。]\s*$/.test(x), wmax = () => Math.max(o[1].length, o[2].length), addTail = (i, min, max) => { if (!plain(o[i])) return false; const base = o[i].replace(/[.。]\s*$/, ''), pool = q.tails || max === Infinity || /\d/.test(base) ? tails : tails.slice(0, 3), ts = pool.map((_, k) => pool[(k + (h >> 3)) % pool.length]), t = ts.find(x => base.length + x.length >= min && base.length + x.length <= max) || (max === Infinity ? (ts.find(x => tails.indexOf(x) > 2) || ts[0]) : null); if (t) o[i] = base + t; return !!t; };
  if (o[0].length > wmax() * (target ? 1.08 : 1.22) && o[0].length > wmax() + 5) addTail(wt, o[0].length * (target ? 1.01 : 0.8), Infinity); else if ((h >> 7) % 5 < 2) addTail(0, 0, wmax() * 1.3);
  const mxw = Math.max(o[1].length, o[2].length);
  if (target === 0 && !full && o[0].length > mxw * 1.3) { // longest by design here, but not by a mile
    const re = /([.;:—。；：！？!?,，])\s*/g; let m;
    while ((m = re.exec(o[0]))) { if (hang(o[0], m.index)) continue; const cut = m.index + (/[.。！？!?]/.test(m[1]) ? 1 : 0); const head = o[0].slice(0, cut).replace(/[;:—；：,，]\s*$/, '').trim(); if (head.length > mxw * 1.25) break; if (head.length >= mxw * 0.85) { full = o[0]; o[0] = /[.。!?！？]$/.test(head) ? head : head + (/[\u4e00-\u9fff]/.test(head) ? '。' : '.'); break; } }
  }
  if (target !== 0 && o[0].length > o[target].length * 1.12 && !full) { // still the longest: shorten the right answer at a clause, keep the full text as the explanation
    const re = /([.;:—。；：！？!?,，])\s*/g; let m, best = null;
    while ((m = re.exec(o[0]))) { if (hang(o[0], m.index)) continue; const cut = m.index + (/[.。！？!?]/.test(m[1]) ? 1 : 0); const head = o[0].slice(0, cut).replace(/[;:—；：,，]\s*$/, '').trim(); if (head.length >= o[target].length) break; if (head.length >= avg * 0.5) best = head; }
    if (best) { full = o[0]; o[0] = /[.。!?！？]$/.test(best) ? best : best + (/[\u4e00-\u9fff]/.test(best) ? '。' : '.'); }
  }
  return Object.assign({}, q, {options:o, full});
}
// someone with a speech bubble talks, and the mouth follows the words in it
function bubTalk(c, el, left) { c.talkT = Math.max(c.talkT || 0, 0.1); const tx = el && el.textContent || ''; if (tx && c.sayText !== tx) { c.sayText = tx; c.sayDur = Math.max(0.6, left - 0.7); } }
E.quiz = (q) => {
  q = quizBalance(q); if (q.full) { const r = q.onResult, full = q.full; q.onResult = (ok, oi) => { r && r(ok, oi); if (ok) factCard(null, '', full, '✔', 5, true); }; }
  let order = shuffle(q.options.map((_, i) => i));
  if (E.cfg().opts < 3 && !E.fx.check && q.options.length > 2 && q.correct !== undefined) { const drop = order.find(i => i !== q.correct); order = order.filter(i => i !== drop); }   /* EASY: one wrong answer less */
  if (E.fx.check && q.options.length > 2 && q.correct !== undefined) { E.fx.check = 0; const drop = order.find(i => i !== q.correct); order = order.filter(i => i !== drop); }
  dlg = Object.assign({}, q, {order});
  { let spk = q.speaker || null, bd = 7; if (!spk) for (const o of E.voters.concat(E.enemies)) { if (!o.c || !o.pos) continue; const dd = o.pos.distanceTo(E.player.pos); if (dd < bd) { bd = dd; spk = o.c; } }   // who asks: given, or the nearest character
    dlg.spk = spk; if (spk) E.say(spk, q.say || 2); }
  $('dlgWho').textContent = q.who || '';
  $('dlgSay').textContent = q.say ? (lang === 'fr' ? '«\u00a0' + q.say + '\u00a0»' : '“' + q.say + '”') : '';
  $('dlgAsk').textContent = q.ask || T('ui.dlgTitle');
  const tr = $('dlgTrust');
  if (q.trust !== undefined) { tr.classList.remove('hidden'); $('dlgTrustL').textContent = T('geneva.trust'); $('dlgTrustB').style.width = clamp(q.trust, 0, 100) + '%'; } else tr.classList.add('hidden');
  const box = $('dlgOpts'); box.innerHTML = '';
  order.forEach((oi, k) => {
    const b = document.createElement('button'); b.className = 'opt'; b.innerHTML = '<b>' + (k + 1) + '</b>'; b.appendChild(document.createTextNode(q.options[oi]));
    b.onclick = () => dlgAnswer(k); box.appendChild(b);
  });
  dlgFocusIdx = 0; dlgFocus(0);
  $('dialog').classList.remove('hidden'); E.prompt.style.display = 'none';
  E.state = 'dialog'; S('npc_talk_open', {dur:1.2}) || sfx(660, 0.08, 'triangle', 0.05);
  dlgLock = q.noRead ? 0 : E.opts.read; updDlgLock(0);
};
let dlgLock = 0;
function updDlgLock(dt) {
  if (!dlg) return;
  const was = dlgLock > 0; if (dlgLock > 0) dlgLock = Math.max(0, dlgLock - dt);
  const bs = [...$('dlgOpts').children], rd = $('dlgRead');
  bs.forEach(b => b.disabled = dlgLock > 0);
  if (rd) { rd.classList.toggle('hidden', dlgLock <= 0); if (dlgLock > 0) { rd.firstChild.textContent = fmt(T('ui.reading'), {n:Math.ceil(dlgLock)}); rd.lastChild.style.width = (dlgLock / Math.max(1, E.opts.read) * 100) + '%'; } }
  if (was && dlgLock <= 0) sfx(880, 0.05, 'triangle', 0.03);
}
E.updDlgLock = updDlgLock;
function dlgFocus(d) {
  const bs = [...$('dlgOpts').children]; if (!bs.length) return;
  dlgFocusIdx = (dlgFocusIdx + d + bs.length) % bs.length;
  bs.forEach((b, i) => b.classList.toggle('gpfocus', i === dlgFocusIdx && (GP.connected || d !== 0)));
}
function dlgAnswer(k) {
  if (!dlg || dlgLock > 0) return; const d = dlg; const oi = d.order[k]; if (oi === undefined) return;
  closeDialog(true);
  if (d.correct !== undefined) S(oi === d.correct ? 'ui_quiz_right' : 'ui_quiz_wrong', {must:true});   // answer chime (the callers' own success sounds are merged into it)
  const said = String(d.options[oi] || ''); if (E.player.c) E.say(E.player.c, said);   // the hero says the chosen answer, the other replies
  if (d.spk && d.correct !== undefined && oi !== d.correct) { const spk = d.spk; E.later(() => E.say(spk, 1.3), Math.min(5500, Math.max(1200, said.length * 50)) + 200); }
  d.onResult && d.onResult(oi === d.correct, oi);
}
function closeDialog(silent) {
  $('dialog').classList.add('hidden'); dlg = null;
  if (E.state === 'dialog') E.state = 'play';
  if (!silent && E.phase && E.phase.onDialogClose) E.phase.onDialogClose();
}
$('dlgLeave').onclick = () => closeDialog();

// ------------------------------------------------ HUD
function updHUD() {
  if (!E.phase) return;
  if (E.fxEl && E.state !== 'play' && E.fxEl._h) { E.fxEl._h = ''; E.fxEl.innerHTML = ''; }
  UI.hud();
}
function updTimerHUD() {
  const t = Math.max(0, Math.ceil(E.timeLeft)); if (t !== updTimerHUD.t) { updTimerHUD.t = t; UI.timer(t); }
}
function drawMini() { if (E.phase.mini && innerWidth > 700 && innerHeight > 540) UI.mini(miniPaint); }
function miniPaint(mini, mx, mz, s, W, H) {
  const P = E.phase, dot = (x, z, r, c, ring) => { mini.beginPath(); mini.arc(mx(x), mz(z), r, 0, 7); mini.fillStyle = c; mini.fill(); if (ring) { mini.lineWidth = 1.4; mini.strokeStyle = ring; mini.stroke(); } };
  mini.fillStyle = '#10141f'; mini.fillRect(0, 0, W, H); mini.save();
  P.mini.bg && P.mini.bg(mini, mx, mz, s); mini.restore();
  { const g = mini.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(12,16,30,.26)'); g.addColorStop(1, 'rgba(12,16,30,.44)'); mini.fillStyle = g; mini.fillRect(0, 0, W, H); }   // the plan recedes, what matters stands out
  for (const v of E.voters) { if (v.noTalk) continue; if (v.converted) dot(v.pos.x, v.pos.z, 2.6, '#46d98a'); else dot(v.pos.x, v.pos.z, 3, '#ffffff', 'rgba(8,10,18,.75)'); }
  for (const e of E.enemies) {
    if (e.converted) { dot(e.pos.x, e.pos.z, 2.4, '#8ff0b8'); continue; }
    if (e.stun <= 0 && !(e.calmT > 0)) { const R = 11, x = mx(e.pos.x), z = mz(e.pos.z), g = mini.createRadialGradient(x, z, 1, x, z, R * s), hot = e.state === 'chase'; g.addColorStop(0, hot ? 'rgba(255,50,60,.75)' : 'rgba(255,205,60,.6)'); g.addColorStop(1, 'rgba(255,120,40,0)'); mini.fillStyle = g; mini.beginPath(); mini.moveTo(x, z);
      for (let t = -0.5; t <= 0.5; t += 0.125) mini.lineTo(mx(e.pos.x + Math.sin(e.h + t) * R), mz(e.pos.z + Math.cos(e.h + t) * R)); mini.fill(); }
    dot(e.pos.x, e.pos.z, 3.1, e.stun > 0 ? '#ff9a9a' : '#f0263c', '#2a060c');
  }
  P.mini.marks && P.mini.marks(mini, mx, mz, s);
  const pp = E.player.pos, ac = UI.AC[P.id] || UI.AC.rio, px = mx(pp.x), pz = mz(pp.z), pu = 7 + 5 * ((E.time * 0.8) % 1);
  mini.strokeStyle = ac[0]; mini.globalAlpha = 1 - ((E.time * 0.8) % 1); mini.lineWidth = 1.6; mini.beginPath(); mini.arc(px, pz, pu, 0, 7); mini.stroke(); mini.globalAlpha = 1;
  mini.save(); mini.translate(px, pz); mini.rotate(-E.player.h + Math.PI); mini.fillStyle = ac[0]; mini.strokeStyle = '#0b0e17'; mini.lineWidth = 2; mini.lineJoin = 'round';
  mini.beginPath(); mini.moveTo(0, -8.5); mini.lineTo(6, 6); mini.lineTo(0, 3); mini.lineTo(-6, 6); mini.closePath(); mini.stroke(); mini.fill(); mini.restore();
}

// ------------------------------------------------ portraits
let prR = null; const portraitCache = {};
const PORTRAIT_IMG = new Set(['rio', 'amazon', 'houston', 'barcelona', 'paris', 'ba', 'delhi', 'china', 'geneva']); // painted concept-art busts for the transition screens
function portrait(key, opts) {
  if (portraitCache[key]) return portraitCache[key];
  if (PORTRAIT_IMG.has(key)) return portraitCache[key] = 'portraits/' + key + '.png';
  try {
    if (!prR) { prR = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); prR.setSize(256, 256); prR.outputEncoding = THREE.sRGBEncoding; prR.toneMapping = THREE.ACESFilmicToneMapping; }
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(lin(0xffffff), lin(0x887766), 0.9));
    const dl = new THREE.DirectionalLight(0xffffff, 1.8); dl.position.set(1, 2, 3); s.add(dl);
    const c = makeChar(Object.assign({}, opts)); s.add(c.root);
    c.gT = 1e9; c.g = 'none'; for (let i = 0; i < 30; i++) animChar(c, 0.05, 0, 'idle');
    const sc = opts.female ? 0.95 : 1;
    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20); cam.position.set(0.12, 1.6 * sc, 1.25); cam.lookAt(0, 1.54 * sc, 0);
    prR.setClearColor(0x000000, 0); prR.render(s, cam);
    portraitCache[key] = prR.domElement.toDataURL('image/png');
  } catch (e) { portraitCache[key] = ''; }
  return portraitCache[key];
}

// ------------------------------------------------ overlays
function ovl(html) { const o = $('ovl'); o.onclick = null; o.innerHTML = html; UI.dress(o); o.classList.remove('hidden'); GP.focus = 0; return o; }
function closeOvl() { $('ovl').classList.add('hidden'); $('ovl').innerHTML = ''; }

E.showNews = (n, onDone) => {
  E.state = 'news';
  const bars = (n.bars || []).map(([l, p, c, el]) => `<div class="row"><span>${esc(l)}${el ? `<span class="elected">${esc(el)}</span>` : ''}</span><div class="b"><i data-w="${p}" style="background:${c}"></i></div><span class="p">${String(p).replace('.', lang === 'en' || lang === 'zh' ? '.' : ',')}%</span></div>`).join('');
  const por = n.portraits ? `<div class="por">${n.portraits.map(([src, name], k) => (n.portraits.length > 6 && k === Math.ceil(n.portraits.length / 2) ? '<span style="flex-basis:100%;height:0"></span>' : '') + `<div><img src="${src}" alt="">${esc(name)}</div>`).join('')}</div>` : '';
  const photo = n.photo ? `<img class="photo" src="${n.photo}" alt=""><div style="font-size:11px;color:#aaa;margin-top:3px">${esc(n.caption || '')}</div>` : '';
  const o = ovl(`<div class="card news"><div class="hd"><span>WORLD NEWS</span><span>● ${esc(T('ui.live'))}</span></div><div class="bd">
    <div class="tv">${photo}${por}
    <div class="kick">${esc(n.kicker)}</div>
    <div class="big"><h2>${esc(n.title)}</h2><p>${esc(n.line)}</p></div>
    ${bars ? `<div class="res">${bars}</div>` : ''}</div>
    <div class="fic">${esc(T('ui.fiction'))}</div></div>
    <div class="ft"><button class="btn" id="nx">${esc(n.btn || T('ui.cont'))}</button></div></div>`);
  setTimeout(() => o.querySelectorAll('.row .b i').forEach(i => i.style.width = i.dataset.w + '%'), 300);
  $('nx').onclick = () => { closeOvl(); onDone && onDone(); };
  if (!S('cine_news_sting', {duck:0.5})) { sfx(392, 0.25, 'triangle', 0.06); setTimeout(() => sfx(523, 0.4, 'triangle', 0.06), 220); }
};

E.showCall = (c, onDone) => {
  E.state = 'call'; if (c.mode === 'video') S('cine_call_connect');
  const lines = c.lines; let i = 0;
  let html;
  if (c.mode === 'video') {
    html = `<div class="dev"><div class="scr"><div class="bar"><img src="${c.b.img}" alt=""><div>${esc(c.b.name)}<small>${esc(T('ui.video'))} · 00:00</small></div></div>
      <div class="video"><span class="tag">● REC</span><img class="remote" id="vRemote" src="${c.b.img}" alt=""><img class="self" src="${c.a.img}" alt=""><div class="sub" id="vSub"></div></div></div>
      <div class="callbtns"><button class="btn alt" id="cSkip">⏭</button><button class="btn hidden" id="cNext">${esc(T('ui.cont'))}</button></div></div>`;
  } else if (c.mode === 'email') {
    html = `<div class="dev laptop"><div class="scr"><div class="bar" style="background:#2b59c3"><img src="${c.a.img}" alt=""><div>${esc(T('ui.email'))}<small>${esc(c.a.name)} → ${esc(c.b.name)}</small></div></div>
      <div class="mail" id="mail"><div class="mh">${esc(T('ui.from'))}: <b>${esc(c.a.name)}</b> · ${esc(T('ui.to'))}: <b>${esc(c.b.name)}</b><h3>${esc(c.subject || '')}</h3></div></div></div>
      <div class="callbtns"><button class="btn alt" id="cSkip">⏭</button><button class="btn hidden" id="cNext">${esc(T('ui.cont'))}</button></div></div>`;
  } else {
    html = `<div class="dev"><div class="scr ${c.mode === 'dm' ? 'dm' : ''}"><div class="bar"><img src="${c.b.img}" alt=""><div>${esc(c.b.name)}<small>${esc(c.mode === 'dm' ? T('ui.dm') : T('ui.chat'))}</small></div></div>
      <div class="msgs" id="msgs"></div><div class="typing" id="typing"></div></div>
      <div class="callbtns"><button class="btn alt" id="cSkip">⏭</button><button class="btn hidden" id="cNext">${esc(T('ui.cont'))}</button></div></div>`;
  }
  ovl(html);
  let timer = null;
  const show = (k) => {
    const [who, text] = lines[k]; const name = who === 'a' ? c.a.name : c.b.name;
    if (c.mode === 'video') { $('vSub').innerHTML = `<b>${esc(name)}:</b> ${esc(text)}`; $('vRemote').src = who === 'a' ? c.a.img : c.b.img; }
    else if (c.mode === 'email') { const p = document.createElement('p'); if (who === 'b') p.className = 'r'; p.innerHTML = (who === 'b' ? `<b>${esc(name)}:</b> ` : '') + esc(text); $('mail').appendChild(p); }
    else { const m = document.createElement('div'); m.className = 'msg ' + who; m.textContent = text; $('msgs').appendChild(m); $('msgs').scrollTop = 1e6; $('typing').textContent = ''; }
    sfx(who === 'a' ? 880 : 660, 0.08, 'sine', 0.05);
  };
  const step = () => {
    if (!$('cSkip')) return; // the call screen was closed some other way (menu, new phase): stop the timer chain
    if (i >= lines.length) { $('cNext').classList.remove('hidden'); $('cSkip').classList.add('hidden'); setMenuFocus(menuButtons(), 0); return; }
    show(i); i++;
    if (i < lines.length && c.mode !== 'video' && c.mode !== 'email') { const nw = lines[i][0] === 'a' ? c.a.name : c.b.name; $('typing').textContent = nw + ' · ' + T('ui.typing'); }
    timer = setTimeout(step, 1300 + Math.min(2600, lines[i - 1][1].length * 28));
  };
  step();
  $('cSkip').onclick = () => { clearTimeout(timer); while (i < lines.length) { show(i); i++; } step(); };
  $('cNext').onclick = () => { clearTimeout(timer); S('cine_call_end'); closeOvl(); onDone && onDone(); };
};

// ------------------------------------------------ options
E.opts = {read:5, mph:false};
try { const o = JSON.parse(localStorage.getItem('eowt_opts') || 'null'); if (o && [0, 3, 5].includes(o.read)) E.opts.read = o.read; if (o) E.opts.mph = !!o.mph; } catch (e) {}
E.showOptions = (onBack) => {
  const row = (v, l) => `<button class="btn ${E.opts.read === v ? '' : 'alt'}" data-read="${v}">${esc(l)}</button>`;
  const sw = (k, on) => `<div class="optrow two"><button class="btn ${on ? '' : 'alt'}" data-au="${k}:1">${esc(T('ui.on'))}</button><button class="btn ${on ? 'alt' : ''}" data-au="${k}:0">${esc(T('ui.off'))}</button></div>`;
  const pct = Math.round(M.vol * 100);
  ovl(`<div class="card" style="max-width:640px"><div class="hd"><span>⚙ ${esc(T('ui.options'))}</span><span>WORLD NEWS</span></div>
    <div class="bd opts">${SCR.opt()}<h4>♪ ${esc(T('ui.musicLabel'))}</h4>${sw('m', M.musicOn)}
    <h4>🔊 ${esc(T('ui.sfxLabel'))}</h4>${sw('f', M.fxOn)}
    <h4>🎚 ${esc(T('ui.volume'))} · ${pct}%</h4><div class="volrow"><button class="btn alt" data-vol="-1" aria-label="-">−</button><div class="volbar"><i style="width:${pct}%"></i></div><button class="btn alt" data-vol="1" aria-label="+">+</button></div>
    <h4>🚗 km/h · mph</h4><div class="optrow two"><button class="btn ${E.opts.mph ? 'alt' : ''}" data-un="0">km/h</button><button class="btn ${E.opts.mph ? '' : 'alt'}" data-un="1">mph</button></div>
    <h4>${UI.icon('image')} ${esc(UI.w('gfx'))}</h4><div class="optrow gx">${['auto', 'high', 'medium', 'low'].map(k => `<button class="btn ${FXP.pref === k ? '' : 'alt'}" data-gx="${k}">${esc(UI.w({auto:'ga', high:'gh', medium:'gm', low:'gl'}[k]))}</button>`).join('')}</div><p style="margin:7px 0 0;font-size:12.5px;opacity:.7">${esc(UI.w('gd'))}</p>
    ${SCR.shell && SCR.shell.canFull() ? `<h4>📱 ${esc(SCR.L('full'))}</h4><div class="optrow two">${[1, 0].map(v => `<button class="btn ${!!v === SCR.shell.isFull() ? '' : 'alt'}" data-fs="${v}">${esc(T(v ? 'ui.yes' : 'ui.no'))}</button>`).join('')}</div>` : ''}
    <h4>⏱ ${esc(T('ui.readTime'))}</h4><p style="margin:0 0 8px;font-size:13px;opacity:.8">${esc(T('ui.readTimeDesc'))}</p>
    <div class="optrow">${row(5, T('ui.read5'))}${row(3, T('ui.read3'))}${row(0, T('ui.read0'))}</div></div>
    <div class="ft"><button class="btn" id="oBack">${esc(T('ui.back'))}</button></div></div>`);
  const again = (sel) => { E.showOptions(onBack); const l = menuButtons(), k = l.findIndex(b => b.matches(sel)); if (k >= 0) setMenuFocus(l, k); };
  const held = () => E._pz && E._pz.hold, wake = () => { if (held()) return; M.init(); if (M.ctx && M.ctx.state === 'suspended') M.ctx.resume(); };   /* held: a paused song keeps its clock stopped, so no test beeps either */
  document.querySelectorAll('[data-read]').forEach(b => b.onclick = () => { E.opts.read = +b.dataset.read; try { localStorage.setItem('eowt_opts', JSON.stringify(E.opts)); } catch (e) {} again(`[data-read="${E.opts.read}"]`); });
  document.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.au.split(':'); wake(); M.setAudio(k === 'm' ? {musicOn:v === '1'} : {fxOn:v === '1'}); if (k === 'f' && v === '1' && !held()) setTimeout(() => sfx(660, 0.12, 'triangle', 0.07), 60); again(`[data-au="${b.dataset.au}"]`); });
  document.querySelectorAll('[data-vol]').forEach(b => b.onclick = () => { wake(); M.setAudio({vol:M.vol + 0.1 * +b.dataset.vol}); if (!held()) setTimeout(() => sfx(520, 0.1, 'triangle', 0.07), 60); again(`[data-vol="${b.dataset.vol}"]`); });
  document.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { E.opts.mph = b.dataset.un === '1'; try { localStorage.setItem('eowt_opts', JSON.stringify(E.opts)); } catch (e) {} again(`[data-un="${b.dataset.un}"]`); });
  document.querySelectorAll('[data-gx]').forEach(b => b.onclick = () => { FXP.setPref(b.dataset.gx); again(`[data-gx="${b.dataset.gx}"]`); });
  document.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { SCR.full(b.dataset.fs === '1'); setTimeout(() => again(`[data-fs="${b.dataset.fs}"]`), 350); });
  SCR.wire(m => again(`[data-scr="${m}"]`));
  $('oBack').onclick = onBack;
  setMenuFocus(menuButtons(), 0);
};
// ------------------------------------------------ pause
E.pause = () => {
  if (E.state !== 'play') return;
  E.state = 'pause'; E.prompt.style.display = 'none';
  showPauseMenu();
};
// the challenges (downhill, drone race, front line, orbit, castell, the Paris concert) open this very same menu. z: {state, status(), cmds(), resume(), restart(), skip(), hold: the audio clock is stopped}
E.pauseChallenge = (z) => { E._pz = z; E.state = 'pause'; E.prompt.style.display = 'none'; document.body.classList.add('pzc'); showPauseMenu(); };
const leavePause = (then) => { const z = E._pz; E._pz = null; closeOvl(); document.body.classList.remove('pzc'); E.state = z.state; if (then) z[then](); };
function showPauseMenu() {
  const z = E._pz, b = (id, ic, t, alt = 1) => `<button class="btn${alt ? ' alt' : ''} wide" id="${id}">${UI.icon(ic)}${esc(UI.split(t)[1].replace(/^[▶↻⟳↺\s]+/, ''))}</button>`;
  ovl(`<div class="card pz"><div class="hd"><span>${esc(T('ui.pause'))}</span><span>WORLD NEWS</span></div>
    <div class="bd pzg"><div class="pausebd">${b('pRes', 'play', T('ui.resume'), 0)}${z ? b('pSkip', 'flag', T('ui.skipCh')) : E.ot ? b('pEnd', 'flag', T('ui.score.otEnd')) : ''}${b('pRestart', 'again', T(z ? 'ui.restartCh' : 'ui.restart'))}${b('pCmd', 'list', T('ui.commands'))}${b('pOpt', 'gear', T('ui.options'))}${b('pMenu', 'exit', T('ui.mainMenu'))}${SCR.row()}</div>${UI.status(z && z.status())}</div></div>`); SCR.wire(showPauseMenu);
  // a question before anything that loses progress: No goes back to the menu
  const ask = (title, text, yes) => { ovl(`<div class="card" style="max-width:460px"><div class="hd"><span>${esc(title)}</span><span>WORLD NEWS</span></div><div class="bd"><p>${esc(text)}</p></div>
      <div class="ft"><button class="btn alt" id="pNo">${esc(T('ui.no'))}</button><button class="btn" id="pYes">${esc(T('ui.yes'))}</button></div></div>`);
    $('pNo').onclick = showPauseMenu; $('pYes').onclick = yes; };
  $('pRes').onclick = () => E.resume();
  if ($('pEnd')) $('pEnd').onclick = () => { E.resume(); E.endMission && E.endMission(); };
  if ($('pSkip')) $('pSkip').onclick = () => ask(T('ui.skipCh'), T('ui.confirmSkipCh'), () => leavePause('skip'));
  $('pOpt').onclick = () => E.showOptions(showPauseMenu);
  $('pRestart').onclick = () => { ask(T(z ? 'ui.restartCh' : 'ui.restart'), T(z ? 'ui.confirmRestartCh' : 'ui.confirmRestart'), z ? () => leavePause('restart') : () => { closeOvl(); E.restart && E.restart(); }); setMenuFocus(menuButtons(), 1); };
  // the commands of the city being played: keyboard, controller and what the action does here (each map has its own: the football match, the drone, the extinguisher…)
  $('pCmd').onclick = () => {
    ovl(`<div class="card"><div class="hd"><span>${esc(T('ui.commands'))}</span><span>WORLD NEWS</span></div><div class="bd cmds">
      ${isTouch && !(z && !z.touch) ? `<h4>📱 ${esc(z ? z.name || '' : fmt(T('ui.cmdMap'), {city:T(E.phase.id + '.city')}))}</h4>` + MOB.help(z) : z ? z.cmds() : `${E.phase ? E.cmdTable(T(E.phase.id + '.city'), T(E.phase.id + '.cmds')) : ''}
      <h4>🌐 ${esc(T('ui.cmdGeneral'))}</h4>
      <h4 style="font-size:13px;opacity:.8">⌨️ ${esc(T('ui.keyboardTitle'))}</h4><div class="ctrl2">${T('ui.controls')}</div>
      <h4 style="font-size:13px;opacity:.8">🎮 ${esc(T('ui.gamepadTitle'))}</h4><div class="ctrl2">${T('ui.gpControls')}</div>`}</div>
      <div class="ft"><button class="btn" id="pBack">${esc(T('ui.back'))}</button></div></div>`);
    $('pBack').onclick = showPauseMenu;
  };
  $('pMenu').onclick = () => ask(T('ui.mainMenu'), T('ui.confirmMenu'), () => location.reload());
  setMenuFocus(menuButtons(), 0);
}
// a table of commands: [keyboard, controller, what it does]
E.cmdTable = (name, L) => { const C = T('ui.cmdCols'); if (!Array.isArray(L)) return '';
  const key = (s) => s === '—' ? '<span style="opacity:.4">—</span>' : s.split(' · ').map(x => '<b>' + esc(x) + '</b>').join(' · ');
  return `<h4>🗺 ${esc(E._pz ? name : fmt(T('ui.cmdMap'), {city:name}))}</h4><table class="cmdt"><tr><th>${esc(C[0])}</th><th>${esc(C[1])}</th><th>${esc(C[2])}</th></tr>${L.map(([k, p, d]) => `<tr><td>${key(k)}</td><td>${key(p)}</td><td>${esc(d)}</td></tr>`).join('')}</table>`; };
// the races describe their controls in lines, 'key: action · key: action'
E.cmdLines = (name, keys, pad, touch) => { const f = (L) => L.join(' · ').split(' · ').map(x => { const m = /^(.*?)\s*[:：]\s*(.*)$/.exec(x); return m ? '<b>' + esc(m[1]) + '</b> ' + esc(m[2]) : esc(x); }).join(' · '), h = (t) => `<h4 style="font-size:13px;opacity:.8">${t}</h4>`;
  return `<h4>🗺 ${esc(E._pz ? name : fmt(T('ui.cmdMap'), {city:name}))}</h4>${isTouch ? `<div class="ctrl2">${f(touch)}</div>` : ''}${h('⌨️ ' + esc(T('ui.keyboardTitle')))}<div class="ctrl2">${f(keys)}</div>${h('🎮 ' + esc(T('ui.gamepadTitle')))}<div class="ctrl2">${f(pad)}</div>`; };
E.resume = () => { if (E.state !== 'pause') return; if (E._pz) return leavePause('resume'); closeOvl(); E.state = 'play'; };
