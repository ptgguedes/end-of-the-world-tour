'use strict';
/* =====================================================================
   Characters (realistic proportions, articulated joints), props,
   flags, instruments, vehicles (extruded profiles, PBR paint)
   ===================================================================== */
const HEAD_S = 0.47; // head group scale: head radius 0.25 -> 0.1175 m
const lathePts = a => a.map(p => new THREE.Vector2(p[0], p[1]));
const CG = {
  sph: new THREE.SphereGeometry(1, 18, 14),
  blob: (() => { const g = new THREE.SphereGeometry(1, 12, 9), p = g.attributes.position, v = new THREE.Vector3(); // lumpy low-poly foliage clump
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.09 * Math.sin(v.x * 5.1 + v.y * 3.7) + 0.07 * Math.sin(v.z * 6.3 - v.y * 4.1); p.setXYZ(i, v.x * n, v.y * n, v.z * n); }
    g.computeVertexNormals(); return g; })(),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  stick: new THREE.CylinderGeometry(0.018, 0.018, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 16),
  torus: new THREE.TorusGeometry(1, 0.25, 8, 20),
  head: new THREE.SphereGeometry(0.25, 28, 22),
  cap: new THREE.SphereGeometry(0.268, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
  hem: new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  spike: new THREE.ConeGeometry(0.08, 0.26, 6),
  thigh: new THREE.CylinderGeometry(0.078, 0.06, 0.44, 12),
  shin: new THREE.CylinderGeometry(0.057, 0.04, 0.42, 12),
  knee: new THREE.SphereGeometry(0.058, 10, 8),
  foot: new THREE.BoxGeometry(0.095, 0.07, 0.25),
  upper: new THREE.CylinderGeometry(0.05, 0.04, 0.29, 12),
  fore: new THREE.CylinderGeometry(0.04, 0.03, 0.26, 10),
  joint: new THREE.SphereGeometry(0.045, 10, 8),
  hand: new THREE.SphereGeometry(1, 10, 8),
  neck: new THREE.CylinderGeometry(0.045, 0.052, 0.12, 10),
  torsoM: new THREE.LatheGeometry(lathePts([[0.14, 0], [0.145, 0.1], [0.165, 0.27], [0.188, 0.4], [0.195, 0.445], [0.165, 0.49], [0.09, 0.525], [0.05, 0.535], [0, 0.535]]), 20),
  torsoF: new THREE.LatheGeometry(lathePts([[0.13, 0], [0.12, 0.1], [0.145, 0.27], [0.158, 0.38], [0.165, 0.43], [0.14, 0.47], [0.08, 0.505], [0.045, 0.515], [0, 0.515]]), 20),
  pelvisM: new THREE.LatheGeometry(lathePts([[0, -0.1], [0.11, -0.085], [0.155, -0.02], [0.145, 0.06], [0.14, 0.08], [0, 0.08]]), 18),
  pelvisF: new THREE.LatheGeometry(lathePts([[0, -0.1], [0.12, -0.085], [0.172, -0.02], [0.155, 0.05], [0.13, 0.08], [0, 0.08]]), 18),
  skirt: new THREE.LatheGeometry(lathePts([[0.15, 0.08], [0.17, 0], [0.21, -0.2], [0.24, -0.4]]), 20),
  dress: new THREE.LatheGeometry(lathePts([[0.15, 0.08], [0.175, 0], [0.22, -0.25], [0.26, -0.52]]), 20),
  lips: new THREE.SphereGeometry(1, 12, 6),
};
// high-definition body: limbs with real muscle profiles, a head with a jaw line, rounded shoes, shaped hands
{ const lg = (pts, seg = 16) => new THREE.LatheGeometry(lathePts(pts), seg);
  CG.thigh = lg([[0, -0.24], [0.059, -0.225], [0.062, -0.16], [0.07, -0.05], [0.084, 0.07], [0.09, 0.16], [0.082, 0.215], [0, 0.235]]);
  CG.shin = lg([[0, -0.215], [0.036, -0.21], [0.04, -0.12], [0.054, 0.02], [0.063, 0.1], [0.061, 0.17], [0.059, 0.215], [0, 0.225]]);
  CG.upper = lg([[0, -0.15], [0.04, -0.145], [0.043, -0.06], [0.052, 0.04], [0.056, 0.1], [0.05, 0.145], [0, 0.155]], 14);
  CG.fore = lg([[0, -0.135], [0.028, -0.13], [0.032, -0.06], [0.042, 0.04], [0.045, 0.09], [0.04, 0.13], [0, 0.135]], 14);
  CG.knee = new THREE.SphereGeometry(0.0595, 12, 10);
  CG.torsoM = lg([[0.135, 0], [0.14, 0.06], [0.15, 0.14], [0.168, 0.25], [0.19, 0.36], [0.2, 0.42], [0.198, 0.455], [0.17, 0.492], [0.11, 0.52], [0.06, 0.535], [0, 0.54]], 26);
  CG.torsoF = lg([[0.128, 0], [0.118, 0.07], [0.116, 0.13], [0.135, 0.24], [0.156, 0.34], [0.166, 0.41], [0.162, 0.445], [0.138, 0.478], [0.085, 0.505], [0.045, 0.517], [0, 0.52]], 26);
  const hp = [[0, -0.232], [0.075, -0.228], [0.13, -0.2], [0.176, -0.15], [0.21, -0.085], [0.236, -0.02]]; for (let k = 0; k <= 9; k++) { const a = 0.06 + (Math.PI / 2 - 0.06) * k / 9; hp.push([0.25 * Math.cos(a), 0.25 * Math.sin(a)]); }
  CG.head = lg(hp, 30);
  CG.shirtHem = new THREE.CylinderGeometry(1, 1.04, 1, 22, 1, true); CG.ring = new THREE.TorusGeometry(1, 0.2, 8, 22); }
CG.torsoM.scale(1, 1, 0.64); CG.torsoF.scale(1, 1, 0.66); CG.pelvisM.scale(1, 1, 0.7); CG.pelvisF.scale(1, 1, 0.72);
const SKINS = [0xf3d3b8, 0xe9c09c, 0xd6a37c, 0xb98a63, 0x93623f, 0x6b4430];
const HAIRS = [0x241c16, 0x3b2a1e, 0x5a3e2b, 0x8a6a45, 0xb8935f, 0x161210];

// ---------- cloth textures (fabric weave + patterns)
const clothTexCache = {};
function clothTex(kind, a, b, c) {
  const key = kind + a + b + c; if (clothTexCache[key]) return clothTexCache[key];
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    if (kind === 'stripes') { g.fillStyle = b; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 7); }
    else if (kind === 'jersey') { g.fillStyle = b; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 7, w, 7); for (const x of [0.22, 0.72]) { g.fillStyle = b; g.fillRect(w * x, 0, 7, h); g.fillStyle = c || b; g.fillRect(w * x + 8, 0, 3, h); } g.fillStyle = c || b; g.fillRect(0, 10, w, 3); g.globalAlpha = 0.07; g.fillStyle = '#000'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); g.globalAlpha = 1; } // football-style shirt: coloured collar and hem bands, side stripes
    else if (kind === 'plaid') { g.globalAlpha = 0.5; g.fillStyle = b; for (let i = 0; i < w; i += 32) { g.fillRect(i, 0, 12, h); g.fillRect(0, i, w, 12); } g.globalAlpha = 0.6; g.fillStyle = c || '#fff'; for (let i = 18; i < w; i += 32) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); } g.globalAlpha = 1; }
    else if (kind === 'camo') { for (let i = 0; i < 46; i++) { g.fillStyle = i % 2 ? b : (c || b); g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 4 + Math.random() * 9, Math.random() * 3, 0, 7); g.fill(); } }
    else if (kind === 'floral') { for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? b : (c || '#fff'); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 4, 0, 7); g.fill(); } }
    else if (kind === 'denim') { for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } }
    noiseOverlay(g, w, h, 0.05, 1);
  });
  t.repeat.set(2, 2); clothTexCache[key] = t; return t;
}
const imgTexCache = {};
function imgTex(url) { // painted texture files (cel-shaded heroes); loads async, the material updates when it arrives
  if (imgTexCache[url]) return imgTexCache[url];
  const t = new THREE.TextureLoader().load(url); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return imgTexCache[url] = t;
}
// cel shading: three flat light bands + an ink outline (inverted hull pushed out along the view-space normal, so it stays ~1.3 cm thick on screen at play distance)
let _celGrad = null, _celInk = null; const _celMats = new Map();
function celGrad() { if (!_celGrad) { _celGrad = new THREE.DataTexture(new Uint8Array([34, 80, 112]), 3, 1, THREE.LuminanceFormat); _celGrad.minFilter = _celGrad.magFilter = THREE.NearestFilter; _celGrad.generateMipmaps = false; _celGrad.needsUpdate = true; } return _celGrad; }
function celInk() {
  if (_celInk) return _celInk;
  _celInk = new THREE.MeshBasicMaterial({color:lin(0x1a120e), side:THREE.BackSide});
  _celInk.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); vec3 vn = normalize(normalMatrix * normal); mvPosition.xyz += vn * 0.0021 * clamp(-mvPosition.z, 1.2, 30.0); gl_Position = projectionMatrix * mvPosition;'); };
  return _celInk;
}
function celMat(m) {
  if (!m.isMeshStandardMaterial) return m; if (_celMats.has(m)) return _celMats.get(m);
  const t = new THREE.MeshToonMaterial({color:m.color.clone(), map:m.map || null, gradientMap:celGrad(), toneMapped:false, transparent:m.transparent, opacity:m.opacity, side:m.side, vertexColors:m.vertexColors});
  if (m.emissive) { t.emissive = m.emissive.clone(); t.emissiveIntensity = m.emissiveIntensity; }
  _celMats.set(m, t); return t;
}
function celify(root) {
  const ms = []; root.traverse(m => { if (m.isMesh) ms.push(m); });
  for (const m of ms) { m.material = celMat(m.material);
    if (m.userData.lod || m.userData.mg === 1 || m.material.transparent) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const sc = m.getWorldScale(new THREE.Vector3()); if (m.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < 0.02) continue;
    const ink = new THREE.Mesh(m.geometry, celInk()); ink.castShadow = ink.receiveShadow = false; ink.userData.ink = 1; m.add(ink); }
}
// imported heroes (.glb from build_hero.py: skinned, 15 bones named hips/spine/head/upperarm_n…/thigh_p…, A-pose, facing +z).
// The procedural rig keeps running underneath (animations, tools, physics); its joint rotations drive the model's bones every frame.
let _celInkSkin = null, _celGrad2 = null;
function celGrad2() { if (!_celGrad2) { _celGrad2 = new THREE.DataTexture(new Uint8Array([86, 88, 92, 100, 108, 112, 113, 114]), 8, 1, THREE.LuminanceFormat); _celGrad2.minFilter = _celGrad2.magFilter = THREE.LinearFilter; /* soft cel ramp: a gentle terminator instead of a hard band, so faceted normals never read as stains */ _celGrad2.generateMipmaps = false; _celGrad2.needsUpdate = true; } return _celGrad2; }
function celInkSkin() { // outline for skinned models: pushed out along the *skinned* normal (bent limbs keep a clean contour) and offset back in depth so it never bleeds through folds
  if (!_celInkSkin) { _celInkSkin = new THREE.MeshBasicMaterial({color:lin(0x1a120e), side:THREE.BackSide, skinning:true, polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:6});
    _celInkSkin.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\n#ifdef USE_SKINNING\nmat4 inkSM = bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix;\nvec3 inkN = normalMatrix * (inkSM * vec4(normal, 0.0)).xyz;\n#else\nvec3 inkN = normalMatrix * normal;\n#endif\nmvPosition.xyz += normalize(inkN) * 0.0012 * clamp(-mvPosition.z, 1.2, 30.0); gl_Position = projectionMatrix * mvPosition;'); }; }
  return _celInkSkin;
}
function loadGlb(url, done, fail) { // models ship as base64 inside a .js file (the host serves no .glb), decoded and parsed in memory
  // A phone loses its connection for a moment, or runs short of memory while it unpacks: the model is asked for again, a little later each time, before giving up
  const v = /hero_jaspal2|npc_chn_(uni|student)_/.test(url) ? '?m=3' : /hero_delhi|enemy_amz_grileiro|npc_(anchor|zhao|maestro|ranger|astronaut)_/.test(url) ? '?m=2' : '';   /* models are kept a week by the browser: one that changed gets a new address */
  let n = 0; const again = why => { n++; if (n > 5) { console.warn('model', url, why); if (fail) fail(why); return; } setTimeout(ask, [600, 1500, 4000, 8000, 15000][n - 1]); };
  const go = () => { const b64 = window.GLB_DATA && window.GLB_DATA[url]; if (!b64) return again('empty'); let u8; try { const bin = atob(b64); u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); } catch (e) { delete window.GLB_DATA[url]; return again(e); } delete window.GLB_DATA[url];
    let ok = false; new THREE.GLTFLoader().parse(u8.buffer, '', g => { if (!ok) { ok = true; done(g); } }, e => { if (!ok) again(e); else console.error('glb', url, e); }); };
  const ask = () => { if (window.GLB_DATA && window.GLB_DATA[url]) return go(); const sc = document.createElement('script'); sc.src = url + '.js' + v + (n ? (v ? '&' : '?') + 'r=' + n : ''); sc.onload = () => { sc.remove(); go(); }; sc.onerror = () => { sc.remove(); again('network'); }; document.head.appendChild(sc); };
  ask();
}
// accessories (backpack, violin): static textured .glb, parsed once and cloned for each user, toon-shaded like the heroes
const _acc = {};
function accLoad(url, done0) {
  const kind = url.split('/').pop().replace('.glb', ''), done = g => { if (window.FACES && kind === 'sagui') g.traverse(m => { if (m.isMesh) FACES.beast(m, kind); }); done0(g); };   /* an animal's face comes alive with its model */
  const A = _acc[url] || (_acc[url] = {scene:null, wait:[]}); if (A.scene) return done(A.scene.clone());
  A.wait.push(done); if (A.wait.length > 1) return;
  loadGlb(url, g => { g.scene.traverse(m => { if (m.isMesh) { const map = m.material.map; if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; } m.material = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), toneMapped:false}); m.castShadow = true; } });
    A.scene = g.scene; const w = A.wait; A.wait = []; w.forEach(f => f(A.scene.clone())); });
}
// tools held by a model hero hang from its hand bones (rest offset undone so they sit like on the procedural rig); the violin body rides the other hand
function glbAdoptTools(c) {
  const G = c.glb; if (!G || !c.tools) return;
  for (const [i, w] of [[0, c.wrists[0]], [1, c.wrists[1]]]) { const hb = G.B['hand_' + (i ? 'p' : 'n')], inv = G.Rafi[i];
    for (const t of Object.values(c.tools)) { for (const o of [t, t.userData.mate]) if (o && o.parent === w) { hb.add(o); o.position.applyQuaternion(inv); o.quaternion.premultiply(inv); o.traverse(m => { if (m.isMesh && !m.userData.accHidden) m.visible = true; }); } } }
}
function fitPack(c, sk, B, wp) {
  const geo = sk.geometry, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bones = sk.skeleton.bones;
  const skip = new Set(['head', 'neck', 'upperarm_n', 'forearm_n', 'hand_n', 'upperarm_p', 'forearm_p', 'hand_p'].map(n => bones.findIndex(b => b.name === n)));
  const T = []; for (let i = 0; i < pos.count; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const wv = sw.array[i * 4 + k]; if (wv > bw) { bw = wv; bi = si.array[i * 4 + k]; } } if (!skip.has(bi)) T.push([pos.getX(i), pos.getY(i), pos.getZ(i)]); }   // torso vertices only
  const ch = wp('chest'), cl = wp('clavicle_p'), pct = (a, q) => { if (!a.length) return null; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.max(0, Math.round(q * (a.length - 1))))]; };
  const band = (y0, y1, f) => T.filter(v => v[1] > y0 && v[1] < y1 && f(v));
  const backAt = (y) => pct(band(y - 0.03, y + 0.03, v => Math.abs(v[0]) < 0.09).map(v => v[2]), 0.06);
  const frontAt = (y, x) => pct(band(y - 0.03, y + 0.03, v => Math.abs(v[0] - x) < 0.035).map(v => v[2]), 0.94);
  const width = 2 * (pct(band(ch.y - 0.05, ch.y + 0.05, () => true).map(v => Math.abs(v[0])), 0.9) || 0.16);
  const S = clamp(width * 0.92 / 0.685, 0.33, 0.45), Hp = 0.977 * S, top = cl.y - 0.035, bot = top - Hp;
  const yA = top - Hp * 0.2, yB = bot + Hp * 0.25, zA = backAt(yA), zB = backAt(yB);
  if (zA === null || zB === null) return;
  const tilt = Math.atan2(zA - zB, yA - yB);   // the back leans: the pack follows it
  accLoad('models/backpack.glb', pk => {
    // contact face of the pack (ignoring the strap loops): a high percentile of -z after it is turned to face the back
    let cz = []; pk.updateMatrixWorld(true); pk.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); cz.push(-v.z); } });
    const face = pct(cz, 0.7) || 0.3, cy = (pk.children[0] && pk.children[0].position.y) || 0.49;
    const zc = Math.min(zA, zB) + 0.02 - face * S;   // pack origin so its face rests on the most backward point of the back
    pk.scale.setScalar(S); pk.rotation.set(-tilt, Math.PI, 0); pk.position.set(0, (top + bot) / 2 - cy * S - ch.y, zc - ch.z);
    pk.traverse(m => { if (m.isMesh) m.castShadow = true; }); B.chest.add(pk); c.pack3d = pk;
    // shoulder straps: from the top of the pack over the shoulder blades, disappearing over the top of the shoulders (the front of the hero stays clean)
    const sm = new THREE.MeshToonMaterial({color:lin(0x26324a), gradientMap:celGrad2(), toneMapped:false}), xs = width * 0.27;
    for (const sg of [-1, 1]) { const x = sg * xs, yTop = (pct(band(-9, 9, v => Math.abs(v[0] - x) < 0.03 && v[2] > zA - 0.05 && v[2] < frontAt(ch.y, x) + 0.02 && v[1] < cl.y + 0.12).map(v => v[1]), 0.97) || cl.y + 0.03);
      const f1 = frontAt(ch.y + 0.06, x), f2 = frontAt(ch.y - 0.06, x * 1.15), f3 = frontAt(ch.y - 0.14, x * 1.45); if (f1 === null || f2 === null) continue;
      const mid = (zA + f1) / 2, P = [[x * 0.9, top - 0.03, zA + 0.004], [x, top + 0.02, zA + 0.01], [x, yTop + 0.01, mid - 0.03], [x, yTop - 0.035, mid + 0.01]];   // only from the pack over the shoulder blade to the top of the shoulder: nothing shows on the chest
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(q[0] - ch.x, q[1] - ch.y, q[2] - ch.z))), 16, 0.011, 6, false);
      const st = new THREE.Mesh(tg, sm); st.castShadow = true; B.chest.add(st); (c.packStraps = c.packStraps || []).push(st); }
  });
}
// ------------------------------------------------ speech: the mouth moves while a character talks (c.talkT seconds left, or a talking mode)
// Scanned heads have their mouth painted in the texture. Once per model the head is rendered straight from the front, offscreen, with its texture
// and its depth: the painted mouth is the darkest long horizontal stroke below the nose. While the character speaks, its own copy of the material
// opens a dark mouth there (lips parting, a hint of teeth and tongue) in model space, so it follows the head wherever the skeleton takes it.
// where each model's mouth is, measured once on its own texture (front view) and checked by eye: 0 = no mouth to move (masks, a face turned away).
// [y and z of the lips' meeting line in the middle (bind space), face scale, left and right corners (x), the line's bend and tilt (y = y0 + k·x² + a·x),
//  upper and lower lip thickness, 1 when the face has its teeth painted in a grin]. A model not listed is measured when it first speaks (glbMouth below)
const MOUTH_AT = {hero_amazon_summer:[1.4466,0.1343,0.96,-0.0344,0.0338,0.51,-0.010,0.0055,0.0055,0], hero_ba_summer:[1.4206,0.1584,1.02,-0.0333,0.0338,1.19,-0.005,0.0025,0.0035,0], hero_barcelona_summer:[1.4000,0.1471,0.80,-0.0338,0.0344,1.16,0.005,0.0085,0.0140,0], hero_china_summer:[1.4193,0.1116,0.92,-0.0297,0.0301,3.36,-0.009,0.0045,0.0090,0], hero_delhi_summer:[1.4181,0.1171,0.92,-0.0291,0.0294,-0.43,0.006,0.0050,0.0050,0], hero_geneva_summer:[1.3951,0.1273,1.10,-0.0399,0.0390,1.31,0.008,0.0085,0.0110,0], hero_houston_summer:[1.4480,0.1058,0.91,-0.0321,0.0328,6.35,-0.001,0.0055,0.0080,0], hero_paris_summer:[1.5662,0.1014,0.93,-0.0343,0.0379,3.51,0.007,0.0025,0.0035,0], thiago_summer:[1.5237,0.1035,1.08,-0.0420,0.0410,4.64,0.006,0.0025,0.0035,0], enemy_amz_grileiro_1:0, enemy_amz_grileiro_2:[1.5611,0.0907,0.80,-0.0440,0.0290,0.00,0.000,0.0090,0.0050,1], enemy_ba_lobbyist:[1.5692,0.1258,0.80,-0.0352,0.0340,0.67,0.012,0.0028,0.0035,0], enemy_bcn_extremist_1:[1.5672,0.1081,0.80,-0.0320,0.0312,1.40,-0.005,0.0025,0.0035,0], enemy_bcn_extremist_2:0, enemy_chn_lobbyist:[1.5296,0.1345,0.80,-0.0452,0.0472,2.80,0.020,0.0025,0.0035,0], enemy_gva_lobbyist:[1.5540,0.1342,0.90,-0.0380,0.0392,0.27,-0.000,0.0025,0.0035,0], enemy_hou_maga_f:[1.4517,0.1079,0.80,-0.0272,0.0272,-3.26,0.029,0.0025,0.0035,0], enemy_hou_maga_m:[1.5293,0.1199,0.84,-0.0380,0.0320,0.65,0.004,0.0025,0.0035,0], enemy_par_blackbloc:0, enemy_par_riot:[1.5375,0.1100,0.82,-0.0272,0.0248,5.90,0.030,0.0025,0.0035,0], enemy_rio_militia:0, enemy_rio_preacher:[1.5370,0.1133,0.80,-0.0420,0.0372,-3.18,0.030,0.0030,0.0040,0], hero_amazon:[1.4172,0.1301,0.96,-0.0310,0.0310,-3.75,-0.029,0.0025,0.0071,0], hero_ba:[1.4329,0.1555,1.02,-0.0317,0.0327,1.66,0.021,0.0027,0.0035,0], hero_barcelona:[1.4161,0.1525,0.80,-0.0323,0.0293,2.11,-0.010,0.0098,0.0105,0], hero_china:[1.4301,0.0941,0.92,-0.0222,0.0252,1.71,-0.001,0.0035,0.0068,0], hero_delhi:[1.4165,0.1296,0.92,-0.0279,0.0256,1.02,-0.004,0.0050,0.0062,0], hero_geneva:[1.3834,0.1386,1.10,-0.0394,0.0371,1.30,0.015,0.0065,0.0035,0], hero_houston:[1.4352,0.1166,0.91,-0.0337,0.0394,2.82,0.003,0.0052,0.0035,0], hero_jaspal:[1.4270,0.1375,1.10,-0.0452,0.0452,2.00,0.009,0.0025,0.0035,0], hero_paris:[1.5624,0.1165,0.93,-0.0408,0.0394,2.45,0.017,0.0025,0.0035,0], npc_amz_indigenous_f_1:[1.2959,0.1822,0.96,-0.0380,0.0280,2.03,0.026,0.0027,0.0048,0], npc_amz_indigenous_f_2:[1.3139,0.1153,0.91,-0.0248,0.0248,2.60,0.000,0.0028,0.0035,0], npc_amz_indigenous_m_1:[1.3409,0.1397,0.80,-0.0320,0.0260,1.90,0.011,0.0041,0.0038,0], npc_amz_indigenous_m_2:[1.3447,0.1171,0.80,-0.0300,0.0260,1.28,-0.002,0.0039,0.0035,0], npc_artist_f:[1.4360,0.1286,0.80,-0.0336,0.0280,4.43,0.018,0.0034,0.0035,0], npc_artist_m:[1.4890,0.1401,0.89,-0.0440,0.0372,1.25,0.048,0.0025,0.0035,0], npc_ba_crowd_m:[1.5237,0.1193,0.97,-0.0360,0.0360,2.62,0.017,0.0025,0.0035,0], npc_ba_fgk_f:[1.4288,0.1149,0.80,-0.0212,0.0172,1.09,0.004,0.0025,0.0035,0], npc_ba_fgk_m:[1.5862,0.0892,0.80,-0.0252,0.0248,0.95,-0.024,0.0025,0.0035,0], npc_ba_fout_f_1:[1.5265,0.1311,0.80,-0.0168,0.0392,7.11,-0.131,0.0025,0.0035,0], npc_ba_fout_f_2:[1.4894,0.1461,1.05,-0.0332,0.0344,3.50,-0.004,0.0070,0.0050,1], npc_ba_fout_m_1:[1.5516,0.1002,1.01,-0.0272,0.0272,-4.60,0.007,0.0025,0.0035,0], npc_ba_fout_m_2:[1.5874,0.1262,0.80,-0.0248,0.0268,-5.11,0.018,0.0043,0.0035,0], npc_ba_gkesp:[1.5066,0.1172,0.80,-0.0228,0.0228,2.69,0.009,0.0032,0.0049,0], npc_ba_gkser:[1.5223,0.1168,0.87,-0.0212,0.0252,1.49,0.029,0.0025,0.0035,0], npc_ba_pesp1:[1.4215,0.1521,0.93,-0.0140,0.0472,6.83,-0.214,0.0031,0.0035,0], npc_ba_pesp2:[1.4324,0.1440,0.80,-0.0248,0.0348,4.95,-0.023,0.0090,0.0050,1], npc_ba_pesp3:[1.4321,0.1265,0.82,-0.0280,0.0168,6.77,0.067,0.0035,0.0037,0], npc_ba_pser:[1.5228,0.1176,0.87,-0.0188,0.0168,-7.56,-0.038,0.0025,0.0057,0], npc_ba_pser2:[1.4420,0.1319,0.80,-0.0288,0.0380,-0.89,0.002,0.0036,0.0035,0], npc_bather_f_1:[1.4545,0.1058,0.89,-0.0280,0.0296,1.93,-0.003,0.0025,0.0035,0], npc_bather_f_2:[1.4377,0.0956,0.80,-0.0180,0.0472,5.84,-0.128,0.0060,0.0035,0], npc_bather_f_3:[1.4377,0.0956,0.80,-0.0180,0.0472,5.84,-0.128,0.0060,0.0035,0], npc_bather_m_1:[1.5683,0.0707,0.80,-0.0268,0.0268,3.06,0.037,0.0030,0.0040,0], npc_bather_m_2:[1.5425,0.0905,0.81,-0.0312,0.0340,4.14,-0.012,0.0080,0.0050,1], npc_bcn_crowd_m:[1.5165,0.1077,0.83,-0.0400,0.0420,2.50,-0.000,0.0025,0.0035,0], npc_bcn_tourist_f:[1.4419,0.0744,0.80,-0.0252,0.0248,1.29,0.017,0.0026,0.0036,0], npc_bcn_tourist_m:[1.4829,0.0943,1.07,-0.0420,0.0432,3.64,0.000,0.0070,0.0050,1], npc_business_f:[1.4581,0.1279,0.80,-0.0200,0.0200,11.50,0.030,0.0064,0.0035,0], npc_business_m:[1.5534,0.0890,0.84,-0.0400,0.0248,0.22,0.022,0.0025,0.0035,0], npc_chn_business_f:[1.4779,0.1029,0.80,-0.0268,0.0268,2.78,0.000,0.0025,0.0035,0], npc_chn_business_m:[1.5388,0.1115,0.80,-0.0352,0.0360,0.94,0.022,0.0025,0.0035,0], npc_chn_crowd_f:[1.4842,0.1148,0.80,-0.0252,0.0232,5.81,0.020,0.0047,0.0035,0], npc_chn_crowd_m:[1.5535,0.1105,0.80,-0.0240,0.0292,4.25,0.015,0.0025,0.0035,0], npc_chn_engineer_m:[1.5123,0.0894,0.91,-0.0272,0.0260,2.82,0.033,0.0060,0.0040,1], npc_chn_grandparent_f:[1.4552,0.1055,0.98,-0.0348,0.0340,2.19,0.019,0.0025,0.0035,0], npc_chn_grandparent_m:[1.5126,0.1505,0.97,-0.0452,0.0460,2.11,0.007,0.0025,0.0035,0], npc_chn_student_f:[1.4566,0.1483,0.90,-0.0268,0.0260,4.03,0.018,0.0036,0.0035,0], npc_chn_student_m:[1.5153,0.1768,0.95,-0.0300,0.0272,3.67,0.031,0.0025,0.0035,0], npc_chn_uni_f:[1.4862,0.1027,0.80,-0.0188,0.0248,11.35,-0.041,0.0025,0.0035,0], npc_chn_uni_m:[1.5404,0.1630,0.80,-0.0272,0.0308,4.28,-0.002,0.0025,0.0035,0], npc_cowboy_f:[1.4251,0.0979,0.80,-0.0240,0.0312,7.08,-0.029,0.0025,0.0035,0], npc_cowboy_m:[1.5008,0.1046,0.82,-0.0280,0.0380,3.16,-0.074,0.0025,0.0035,0], npc_crowd_f:[1.4872,0.1085,0.94,-0.0028,0.0520,9.45,-0.377,0.0047,0.0035,0], npc_crowd_m:[1.5226,0.1467,0.87,-0.0420,0.0448,4.25,-0.012,0.0025,0.0035,0], npc_del_crowd_f:[1.4745,0.1222,0.96,-0.0240,0.0208,5.58,0.000,0.0030,0.0040,0], npc_del_crowd_m:[1.5077,0.1425,0.99,-0.0240,0.0240,2.78,0.000,0.0073,0.0035,0], npc_del_student_f:[1.4708,0.2119,0.89,-0.0348,0.0352,6.04,0.026,0.0037,0.0035,0], npc_del_student_m:[1.5271,0.1659,0.91,-0.0400,0.0332,2.54,0.012,0.0033,0.0035,0], npc_del_uni_f:[1.4824,0.1558,0.97,-0.0220,0.0360,3.09,-0.036,0.0030,0.0040,0], npc_del_uni_m:[1.5389,0.1784,0.89,-0.0320,0.0320,4.88,0.006,0.0090,0.0050,1], npc_del_worker_f:[1.4368,0.1295,0.80,-0.0260,0.0252,3.96,-0.005,0.0030,0.0035,0], npc_del_worker_m:[1.5202,0.1025,0.86,-0.0440,0.0280,1.08,0.023,0.0027,0.0048,0], npc_engineer_f:[1.4426,0.1008,0.80,-0.0180,0.0280,9.09,-0.091,0.0025,0.0035,0], npc_engineer_m:[1.5228,0.1097,0.83,-0.0288,0.0264,2.36,-0.060,0.0037,0.0035,0], npc_geek_f:[1.4386,0.1281,0.80,-0.0280,0.0412,3.98,0.017,0.0035,0.0035,0], npc_geek_m:[1.5238,0.1094,0.88,-0.0400,0.0400,1.50,0.030,0.0070,0.0035,0], npc_grandparent_f:[1.4225,0.1484,0.80,-0.0360,0.0380,3.92,0.030,0.0028,0.0035,0], npc_grandparent_m:[1.5149,0.1631,0.80,-0.0480,0.0488,2.31,-0.006,0.0025,0.0035,0], npc_hou_crowd_m:[1.5054,0.1114,0.88,-0.0460,0.0472,5.34,0.019,0.0025,0.0035,0], npc_journalist_f:[1.4742,0.1253,0.82,-0.0260,0.0252,7.33,0.006,0.0045,0.0035,0], npc_lawyer_f:[1.4943,0.1209,0.80,-0.0240,0.0268,4.03,-0.003,0.0042,0.0035,0], npc_lawyer_m:[1.5549,0.0785,0.80,-0.0340,0.0240,4.28,0.043,0.0029,0.0035,0], npc_mason_m:[1.5566,0.1098,0.85,-0.0412,0.0352,3.45,0.047,0.0025,0.0035,0], npc_retiree_f:[1.4524,0.1209,0.89,-0.0192,0.0400,5.43,-0.167,0.0030,0.0035,0], npc_retiree_m:[1.5450,0.0909,0.82,-0.0428,0.0428,2.29,-0.005,0.0025,0.0035,0], npc_rocker_f:[1.4875,0.1218,0.87,-0.0300,0.0380,3.46,-0.028,0.0028,0.0035,0], npc_rocker_m:[1.5714,0.1150,0.80,-0.0380,0.0272,3.39,0.024,0.0033,0.0035,0], npc_shopkeeper_f:[1.4636,0.1365,0.80,-0.0332,0.0352,4.97,0.031,0.0025,0.0035,0], npc_shopkeeper_m:[1.5311,0.0862,1.02,-0.0480,0.0472,3.62,-0.001,0.0060,0.0035,1], npc_skater_f:[1.4828,0.1034,0.82,-0.0180,0.0388,6.92,-0.088,0.0046,0.0035,0], npc_skater_m:[1.5423,0.0832,0.84,-0.0240,0.0220,4.18,-0.035,0.0025,0.0035,0], npc_student_f:[1.4462,0.1896,0.80,-0.0380,0.0412,5.10,-0.016,0.0025,0.0035,0], npc_student_m:[1.4971,0.1360,0.88,-0.0352,0.0264,5.88,-0.013,0.0036,0.0035,0], npc_teacher_f:[1.4604,0.1535,0.82,-0.0260,0.0300,2.30,0.012,0.0030,0.0040,0], npc_teacher_m:[1.5418,0.0830,0.82,-0.0316,0.0316,5.41,0.006,0.0070,0.0050,1], npc_uni_f:[1.4562,0.1807,0.80,-0.0300,0.0280,6.18,0.026,0.0025,0.0035,0], npc_uni_m:[1.5211,0.1870,0.86,-0.0240,0.0372,-1.71,0.023,0.0025,0.0035,0], npc_worker_f:[1.4646,0.1202,0.80,-0.0320,0.0300,6.86,0.033,0.0025,0.0035,0], npc_worker_m:[1.5554,0.0962,0.80,-0.0340,0.0260,0.89,0.007,0.0025,0.0035,0], thiago:[1.5058,0.1309,1.08,-0.0452,0.0421,1.98,0.023,0.0025,0.0035,0]};
function glbMouth(sk, url) {
  const id = url && url.split('/').pop().replace(/\.glb$/, '');
  if (id && id in MOUTH_AT) { const v = MOUTH_AT[id]; return v ? {c:new THREE.Vector3(0, v[0], v[1]), s:v[2], xl:v[3], xr:v[4], hw:(v[4] - v[3]) / 2, k:v[5], a:v[6], tu:v[7], tl:v[8], teeth:v[9]} : null; }
  const geo = sk.geometry, P = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bones = sk.skeleton.bones, hb = bones.findIndex(b => b.name === 'head');
  if (hb < 0 || !si || !sw || !sk.material.map || typeof renderer === 'undefined') return null;
  const GC = (a, k, j) => j === 0 ? a.getX(k) : j === 1 ? a.getY(k) : j === 2 ? a.getZ(k) : a.getW(k);
  let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  for (let k = 0; k < P.count; k++) { let w = 0; for (let j = 0; j < 4; j++) if (GC(si, k, j) === hb) w += GC(sw, k, j); if (w < 0.5) continue; n++;
    const x = P.getX(k), y = P.getY(k), z = P.getZ(k); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (n < 150) return null;
  const Hh = y1 - y0, cx = (x0 + x1) / 2, N = 320, half = Hh * 0.9, cy = y0 + Hh * 0.15, zA = z1 + 0.2, zB = z0 - 0.4;   // frame: the head-weighted part ends about at the mouth: the frame reaches well below it
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.01, zA - zB); cam.position.set(cx, cy, zA); cam.lookAt(cx, cy, zB);
  const rt = new THREE.WebGLRenderTarget(N, N), sc = new THREE.Scene();
  const mC = new THREE.MeshBasicMaterial({map:sk.material.map, side:THREE.DoubleSide}), mZ = new THREE.ShaderMaterial({side:THREE.DoubleSide, uniforms:{a:{value:zB}, b:{value:zA}},
    vertexShader:'varying float vz; void main(){ vz = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform float a, b; varying float vz; void main(){ float t = clamp((vz - a) / (b - a), 0.0, 1.0); gl_FragColor = vec4(floor(t * 255.0) / 255.0, fract(t * 255.0), 0.0, 1.0); }'});
  const m = new THREE.Mesh(geo, mC); m.frustumCulled = false; sc.add(m); sc.background = new THREE.Color(0x0000ff);
  const prevRT = renderer.getRenderTarget(), C = new Uint8Array(N * N * 4), Z = new Uint8Array(N * N * 4);
  renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, C);
  m.material = mZ; sc.background = new THREE.Color(0x000000); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, Z); renderer.setRenderTarget(prevRT);
  rt.dispose(); mC.dispose(); mZ.dispose();
  const px = (x, y) => (y * N + x) * 4, wy = (r) => cy - half + (r + 0.5) / N * 2 * half, wx = (c) => cx - half + (c + 0.5) / N * 2 * half;   // row 0 is the bottom of the frame
  const zAt = (c, r) => { const i = px(c, r); if (C[i] === 0 && C[i + 1] === 0 && C[i + 2] === 255) return null; return zB + (Z[i] / 255 + Z[i + 1] / 255 / 255) * (zA - zB); };
  const lum = (c, r) => { const i = px(c, r); return C[i] * 0.3 + C[i + 1] * 0.55 + C[i + 2] * 0.15; };
  const skinAt = (c, r) => { const i = px(c, r), R = C[i], G = C[i + 1], B2 = C[i + 2]; return R > 24 && R > G * 1.05 && G > B2 * 0.95 && R - B2 > 9; };   // a nose is skin: not hair, not a cap's brim
  // eyes: the whites (bright, colourless, with skin beside them) give the eye line and the middle of the face; the mouth is looked for below them
  const pal = (c, r) => { const i = px(c, r), R = C[i], G = C[i + 1], B2 = C[i + 2]; return R + G + B2 > 400 && Math.max(R, G, B2) - Math.min(R, G, B2) < 45 && !(R === 0 && G === 0 && B2 === 255); };
  const c0 = Math.round(N / 2), span0 = Math.max(3, Math.round((x1 - x0) * 0.12 / (2 * half / N)));
  let es = 0, ey = 0, eL = N, eR = 0; const cL = Math.round((x0 - (cx - half)) / (2 * half) * N), cR = Math.round((x1 - (cx - half)) / (2 * half) * N), rLo = Math.round((y0 - (cy - half)) / (2 * half) * N);
  const dk = (c, r) => { for (let d = 2; d <= 9; d++) { if (c - d >= 0 && lum(c - d, r) < 70) return true; if (c + d < N && lum(c + d, r) < 70) return true; } return false; };   // an eye white has the iris beside it
  const sk2 = (c, r) => { for (let d = 4; d <= 14; d += 2) if ((c - d >= 0 && skinAt(c - d, r)) || (c + d < N && skinAt(c + d, r))) return true; return false; };
  const eyeAt = (c, r) => pal(c, r) && dk(c, r) && sk2(c, r), hist = new Float32Array(N);
  const qL = Math.round(cL + (cR - cL) * 0.25), qR = Math.round(cR - (cR - cL) * 0.25);
  for (let r = 0; r < N; r++) { if (wy(r) < y0 + Hh * 0.2) continue;   // eyes are well above the chin: not a white collar on a dark jacket
    let sk = 0; for (let c = qL; c <= qR; c++) if (skinAt(c, r)) sk++; if (sk < (qR - qL) * 0.3) continue;   // an eye line crosses the face: skin on most of the row (not a hat's brim)
    for (let c = Math.max(6, cL + 4); c < Math.min(N - 6, cR - 4); c++) if (eyeAt(c, r)) hist[r]++; }
  { let bestR = -1, bestV = 0; for (let r = 3; r < N - 3; r++) { let v = 0; for (let k = -3; k <= 3; k++) v += hist[r + k]; if (v > bestV) { bestV = v; bestR = r; } } if (bestV >= 6) { es = 1; ey = bestR; } }   // the eye line: the densest band of eye whites
  const pxW = 2 * half / N; let s = Hh / 0.26;
  if (!es) {   // no whites seen (glasses, squinting): the nose, then the eye line a little above it
    let z0n = -1e9, rr = -1; for (let r = 0; r < N; r++) { const y = wy(r); if (y < y0 + Hh * 0.12 || y > y0 + Hh * 0.5) continue; for (let c = c0 - span0; c <= c0 + span0; c++) { const z = zAt(c, r); if (z !== null && z > z0n && skinAt(c, r)) { z0n = z; rr = r; } } }
    if (rr < 0) return null; es = 1; ey = rr + Math.round(0.035 / pxW); }
  const er = Math.round(ey), band = Math.round(0.02 * s / pxW);
  for (let r = er - band; r <= er + band; r++) for (let c = Math.max(6, cL + 4); c < Math.min(N - 6, cR - 4); c++) if (eyeAt(c, r)) { eL = Math.min(eL, c); eR = Math.max(eR, c); }
  if (eR > eL && (eR - eL) * pxW > 0.05 && (eR - eL) * pxW < 0.2) s = Math.max(0.7, Math.min(s, 1.15));   // long hair and hats make the head look bigger than the face
  if ((eR - eL) * pxW < 0.08 * s) { const m = Math.round((cx - (cx - half)) / pxW); eL = Math.min(eL, m - Math.round(0.05 * s / pxW)); eR = Math.max(eR, m + Math.round(0.05 * s / pxW)); }   // only one eye seen: search round the middle
  // the nose: the most forward skin between the eyes and a little below them; its column is the middle of the face
  let nz = -1e9, nc = (eL + eR) >> 1, nr = er; for (let r = er; r > er - Math.round(0.09 * s / pxW) && r > 0; r--) for (let c = eL; c <= eR; c++) { const z = zAt(c, r); if (z !== null && z > nz && skinAt(c, r)) { nz = z; nc = c; nr = r; } }
  if (eR > eL && (eR - eL) * pxW > 0.05 && (eR - eL) * pxW < 0.2) nc = (eL + eR) >> 1;   // both eyes seen: the middle of the face is between them
  { const hbm = sk.skeleton.boneInverses[hb].clone().invert(); nc = Math.round((hbm.elements[12] - (cx - half)) / pxW - 0.5); }   // the models face +z with the head joint on the middle line: the mouth is on it too
  const span = Math.max(3, Math.round((x1 - x0) * 0.12 / pxW));
  const rTop = Math.min(er - Math.round(0.045 * s / pxW), nr - Math.round(0.025 * s / pxW)),   /* the shading painted just under the nose is not the mouth */ rBot = Math.max(1, er - Math.round(0.17 * s / pxW));
  // where the chin ends (the neck is well behind the face), then the mouth: the longest, darkest stroke, preferring the usual place (a third of the way from the nose to the chin)
  let rChin = rBot; for (let r = nr; r >= rBot; r--) { let zs = 0, k = 0; for (let c = nc - span; c <= nc + span; c++) { const z = zAt(c, r); if (z !== null) { zs += z; k++; } } if (k < span || zs / k < nz - 0.065) { rChin = r; break; } }
  const rPred = nr - 0.38 * (nr - rChin), sig = Math.max(3, 0.22 * (nr - rChin));
  let best = null;
  for (let r = Math.min(rTop, nr - 2); r > rChin; r--) {
    let zs = 0, k = 0; for (let c = nc - span; c <= nc + span; c++) { const z = zAt(c, r); if (z !== null) { zs += z; k++; } } if (k < span) continue; const zr = zs / k;
    const L = []; for (let c = nc - span * 3; c <= nc + span * 3; c++) { const z = zAt(c, r); L.push(z !== null && z > zr - 0.03 * s ? Math.min(lum(c, r), lum(c, r + 1), lum(c, r - 1)) : null); }   // three rows: a smiling line curves
    const skin = L.filter(v => v !== null).sort((a, b) => a - b); if (skin.length < span * 2) continue; const med = skin[skin.length >> 1];
    let run = 0, i0 = 0, bestRun = 0; L.forEach((v, i) => { if (v !== null && v < med * 0.86 - 4) { if (!run) i0 = i; run++; const mid = (i0 + i) / 2; if (run > bestRun && Math.abs(mid - span * 3) <= run / 2 + 1) bestRun = run; } else run = 0; });
    const score = bestRun * bestRun * (med - skin[0]) * Math.exp(-Math.pow((r - rPred) / sig, 2)); if (bestRun >= span * 0.35 && (!best || score > best.score)) best = {r, score, run:bestRun, z:zr};
  }
  if (!best) { const r = Math.round(rPred); let z = null; for (let c = nc - 2; c <= nc + 2; c++) { const q = zAt(c, r); if (q !== null && (z === null || q > z)) z = q; }   // no painted stroke found: where a mouth usually is, under the eyes
    if (z === null) return null; best = {r, run:Math.round(0.035 * s / pxW), z}; }
  const hw = Math.min(0.034 * s, Math.max(0.015 * s, best.run * pxW * 0.5)), mx = wx(nc);
  return {c:new THREE.Vector3(0, wy(best.r), best.z), s, xl:mx - hw, xr:mx + hw, hw, k:0, a:0, tu:0.003, tl:0.004, teeth:0};
}
// a front view of the mouth and around it, rendered once per model from its own texture (straight on, in the model's own coordinates):
// the talking shader reads the lips, the skin and the chin from here, moved apart as the mouth opens, so every face keeps its own lips, colours and shape
const MPATCH = {w:0.085, lo:0.075, hi:0.045, n:512};   // wide enough that the corners gathered in on o and u still read the cheek from inside it
function glbMouthPatch(T, sk) {
  if (T.patch !== undefined) return T.patch;
  const M = T.mouth; T.patch = null;
  if (!M || !sk.material.map || typeof renderer === 'undefined') return null;
  const x0 = M.c.x - MPATCH.w, x1 = M.c.x + MPATCH.w, y0 = M.c.y - MPATCH.lo, y1 = M.c.y + MPATCH.hi, zA = M.c.z + 0.3;
  const cam = new THREE.OrthographicCamera(x0, x1, y1, y0, 0.01, 0.6); cam.position.set(0, 0, zA);
  const rt = new THREE.WebGLRenderTarget(MPATCH.n, MPATCH.n, {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter}); rt.texture.generateMipmaps = false;
  const sc = new THREE.Scene(), mt = new THREE.MeshBasicMaterial({map:sk.material.map, side:THREE.DoubleSide, toneMapped:false}), m = new THREE.Mesh(sk.geometry, mt); m.frustumCulled = false; sc.add(m);
  const prevRT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(prevRT); renderer.setClearColor(prevC, prevA); mt.dispose();
  return (T.patch = {rt, box:new THREE.Vector4(x0, y0, x1 - x0, y1 - y0), cam});
}
// the talking copy of a model's material: its own uniforms, so each speaker opens its own mouth.
// Everything is drawn from the model's own face: the front view above (glbMouthPatch) is read back with the lips moved apart, so each face keeps its own lips,
// their colour and thickness, the line where they meet (straight, smiling, crooked) and where its corners are.
//  · the upper lip lifts a little and the lower lip drops, each as one piece; the skin above and the chin below follow and fade out
//  · the opening follows the lip line and closes to the painted corners; e and i stretch the corners out, o and u gather them in
//  · inside: the wet inner side of each lip (its own colour, darker), the upper teeth (painted teeth, when the face has them, stay with the upper lip),
//    the dark of the mouth, the tongue on a wide vowel, the lower teeth on e and i, a shadow in each corner. All lit like the rest of the face.
//  · the chin itself also drops a little with the jaw, so its outline moves too
const MOUTH_GLSL = `uniform float uMouth; uniform float uMW; uniform vec3 uMC; uniform vec4 uMX; uniform vec4 uML; uniform sampler2D uPatch; uniform vec4 uPB;
  float mShape(float u, float spr, float rnd) { float q = clamp(1.0 - u * u, 0.0, 1.0); return pow(q, mix(mix(0.5, 0.36, spr), 0.62, rnd)); }
  float mOpen(float xs, out float U, out float D) {   // how far the lips part at this point of the line
    float spr = max(uMW, 0.0), rnd = max(-uMW, 0.0), mc = 0.5 * (uMX.x + uMX.y), hw = 0.5 * (uMX.y - uMX.x);
    float u = (xs - mc) / (hw * mix(0.93, 0.7, rnd)), H = uMouth * hw * (0.54 - 0.2 * spr + 0.2 * rnd) * mShape(u, spr, rnd);
    U = H * (0.22 + 0.2 * rnd); D = H - U; return H; }   // a round vowel lifts the upper lip more: the opening becomes an O, not a bowl
`;
function glbMouthMat(c) {
  const T = c.glbT, M = T.mouth, P = glbMouthPatch(T, c.glbSk), m = c.glbMat.clone(), mu = {value:0}, mw = {value:0}; m.userData.mu = mu; m.userData.mw = mw;
  m.onBeforeCompile = sh => { T.ink(sh); if (c.vary) varyShader(sh, c.vary, T);
    Object.assign(sh.uniforms, {uMouth:mu, uMW:mw, uMC:{value:M.c}, uMX:{value:new THREE.Vector4(M.xl, M.xr, M.k, M.a)}, uML:{value:new THREE.Vector4(M.tu, M.tl, M.s, M.teeth)},
      uPatch:{value:P.rt.texture}, uPB:{value:P.box}});
    sh.vertexShader = MOUTH_GLSL + 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vObj = transformed;
      { float s = uML.z, mc = 0.5 * (uMX.x + uMX.y), hw = 0.5 * (uMX.y - uMX.x), U, D; mOpen(mc, U, D);
        float dx = abs(transformed.x - mc), dy = uMC.y - transformed.y;
        float fz = smoothstep(uMC.z - 0.1 * s, uMC.z - 0.04 * s, transformed.z);
        float w = (1.0 - smoothstep(hw * 1.3, hw * 2.4, dx)) * smoothstep(uML.y + 0.01, uML.y + 0.03, dy) * (1.0 - smoothstep(0.085 * s, 0.15 * s, dy)) * fz;
        transformed.y -= w * D * 0.4; transformed.z -= w * D * 0.12; }`);
    sh.fragmentShader = MOUTH_GLSL + 'varying vec3 vObj;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (uMouth > 0.004) {
        float s = uML.z, spr = max(uMW, 0.0), rnd = max(-uMW, 0.0), mc = 0.5 * (uMX.x + uMX.y), hw = 0.5 * (uMX.y - uMX.x);
        float front = smoothstep(uMC.z - 0.075 * s, uMC.z - 0.05 * s, vObj.z);
        float x = vObj.x - uMC.x;
        float yl0 = uMC.y + uMX.z * x * x + uMX.w * x, dy0 = vObj.y - yl0;
        // the corners: stretched out on e and i, gathered in on o and u (the whole mouth area, fading out on the cheeks and towards nose and chin)
        float sig = (0.1 * spr - 0.42 * rnd) * smoothstep(0.0, 0.35, uMouth);
        float wx = 1.0 - smoothstep(hw * 0.85, hw * 1.35, abs(x - mc)), wv = 1.0 - smoothstep(0.005, 0.014, abs(dy0));   // the lips and just round them: the cheeks stay where they are
        float xs = mc + (x - mc) / (1.0 + sig * wx * wv);
        float yl = uMC.y + uMX.z * xs * xs + uMX.w * xs, dy = vObj.y - yl, U, D; float H = mOpen(xs, U, D);
        float Ru = uML.x, Rl = uML.y, sy = dy;
        vec4 inner = vec4(0.0);
        if (dy >= U) sy = dy - U * (1.0 - smoothstep(Ru, Ru + 0.012, dy - U));            // upper lip, then the skin up to the nose
        else if (dy <= -D) sy = dy + D * (1.0 - smoothstep(Rl, Rl + 0.026, -dy - D));      // lower lip, then the chin
        else {                                                                                   // between the lips
          float Hn = max(U + D, 1e-5), t = U - dy;                                             // depth below the upper lip edge
          // the lips' own colours, a few samples side by side (a seam or a speck in the texture must not run down the mouth as a stripe)
          float yu = (yl + max(Ru * 0.45, 0.0011) - uPB.y) / uPB.w, yd = (yl - max(Rl * 0.45, 0.0014) - uPB.y) / uPB.w, bx = (xs - uPB.x) / uPB.z, ox = 0.0032 / uPB.z;
          vec3 lipU = (texture2D(uPatch, vec2(bx - ox, yu)).rgb + texture2D(uPatch, vec2(bx, yu)).rgb * 2.0 + texture2D(uPatch, vec2(bx + ox, yu)).rgb) * 0.25;
          vec3 lipL = (texture2D(uPatch, vec2(bx - ox, yd)).rgb + texture2D(uPatch, vec2(bx, yd)).rgb * 2.0 + texture2D(uPatch, vec2(bx + ox, yd)).rgb) * 0.25;
          float u = (xs - mc) / hw, au = abs(u), side = 1.0 - smoothstep(0.3, 1.0, au), fr = (Hn - t) / Hn;   // fr: 0 at the lower lip, 1 at the upper one
          // the dark of the mouth: deepest just under the teeth and at the back, a little warmer low in the middle
          vec3 col = mix(vec3(0.003, 0.0008, 0.001), vec3(0.026, 0.005, 0.006), side * smoothstep(0.75, 0.15, fr));
          float ilU = min(0.0010 * s, 0.26 * Hn), ilL = min(0.0013 * s, 0.3 * Hn);
          // upper teeth: each tooth its own width, the front two the widest; the biting edge a little rounded on each; the ones further back shorter and in shadow
          float th = uML.w > 0.5 ? 0.0 : min(0.0036 * s, max(0.0, Hn - ilU - ilL - 0.0005)) * smoothstep(0.0011, 0.0028, Hn) * (1.0 - 0.65 * rnd);
          float tq = au < 0.2 ? au / 0.2 : au < 0.38 ? (au - 0.2) / 0.18 : au < 0.54 ? (au - 0.38) / 0.16 : (au - 0.54) / 0.16;
          float tooth = au < 0.2 ? 1.0 : au < 0.38 ? 0.93 : au < 0.54 ? 0.82 : 0.68;
          float edge = ilU + th * tooth * (0.86 + 0.14 * (1.0 - pow(2.0 * fract(tq) - 1.0, 2.0)));
          float gapT = smoothstep(0.0, 0.07, fract(tq)) * smoothstep(1.0, 0.93, fract(tq));
          float teeth = step(0.00005, th) * smoothstep(ilU - 0.0002, ilU + 0.0001, t) * (1.0 - smoothstep(edge - 0.00022, edge + 0.00008, t));
          vec3 tc = vec3(0.44, 0.4, 0.34) * (0.4 + 0.6 * side) * mix(0.8, 1.0, gapT) * mix(0.55, 1.0, smoothstep(ilU, ilU + 0.0012, t)) * mix(1.06, 0.86, smoothstep(edge - 0.0012, edge, t));
          col = mix(col, tc, teeth);
          // lower teeth, only on e and i, half hidden by the lower lip
          float tb = min(0.0015 * s, max(0.0, Hn * 0.26)) * smoothstep(0.3, 0.65, spr) * step(0.0016, Hn);
          float lt = step(0.00005, tb) * smoothstep(Hn - ilL - tb - 0.0001, Hn - ilL - tb + 0.0002, t) * step(t, Hn - ilL);
          col = mix(col, vec3(0.3, 0.27, 0.23) * (0.4 + 0.6 * side) * mix(0.82, 1.0, gapT), lt);
          // the tongue on the wider vowels: a soft hump in the middle, lit along its top
          float tg = smoothstep(0.35, 0.75, uMouth) * (1.0 - rnd * 0.6), ttop = Hn - ilL - Hn * 0.26 * (1.0 - 0.8 * u * u);
          float tongue = tg * smoothstep(ttop - 0.0003, ttop + 0.0004, t) * (1.0 - lt) * step(t, Hn - ilL * 0.5);
          vec3 tcol = mix(lipL * vec3(0.5, 0.26, 0.26), vec3(0.13, 0.028, 0.032), 0.7) * (0.5 + 0.5 * side) * (0.75 + 0.6 * (1.0 - smoothstep(ttop, ttop + 0.0012, t)));
          col = mix(col, tcol, tongue);
          // the wet inner side of each lip: its own colour, darker, turning into the mouth
          col = mix(col, lipU * vec3(0.46, 0.33, 0.33) * (0.7 + 0.3 * side), 1.0 - smoothstep(ilU * 0.55, ilU, t));
          col = mix(col, lipL * vec3(0.52, 0.38, 0.38) * (0.75 + 0.25 * side), smoothstep(Hn - ilL * 0.8, Hn - ilL * 0.3, t));
          col *= mix(1.0, 0.4, smoothstep(0.6, 1.0, au));                                                                 // the corners in shadow
          inner = vec4(col, 1.0) * front;
        }
        float moved = abs(sy - dy0) + abs(xs - x);
        vec4 pc = texture2D(uPatch, vec2((xs - uPB.x) / uPB.z, (yl + sy - uPB.y) / uPB.w));
        float use = front * smoothstep(0.0002, 0.0012, moved) * step(0.5, pc.a) * (1.0 - inner.a);   // where hardly anything moves the face keeps its own texture: no edge where the moved area ends
        diffuseColor.rgb = mix(diffuseColor.rgb, pc.rgb * diffuse, use);
        diffuseColor.rgb = mix(diffuseColor.rgb, inner.rgb * diffuse, inner.a);
        // where the lips press and roll in: a soft shadow along the line, deeper as they open
        float fold = (1.0 - smoothstep(0.0, 0.0016, abs(dy - (U - D) * 0.5) - 0.5 * (U + D))) * (1.0 - smoothstep(0.85, 1.15, abs(xs - mc) / hw)) * front * smoothstep(0.02, 0.25, uMouth) * (1.0 - inner.a);
        diffuseColor.rgb *= 1.0 - 0.18 * fold;
      }`); };
  m.customProgramCacheKey = () => 'glbMouth4' + (c.vary ? 'v2' : '') + (/jaspal/.test(String((c.opts || {}).glb || '')) ? 'J' : '');
  return m;
}
// visemes: a line becomes mouth keys [open, wide, seconds], one jaw cycle per syllable (wide > 0: lips spread, e/i; wide < 0: rounded, o/u).
// The vowel of a syllable sets how far the jaw drops; the consonants around it only half close the mouth, except m/b/p (lips shut) and f/v (lip on the teeth).
// Words run into each other as in real speech; commas and full stops close the mouth for a breath. A Chinese character is one syllable.
const VIS = {a:[0.82, 0.12], e:[0.56, 0.5], i:[0.34, 0.8], o:[0.64, -0.6], u:[0.38, -0.9], y:[0.36, 0.6]};
function visemes(text) {
  const out = [], s = String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let stress = 0.85 + Math.random() * 0.25, last = 0.3;
  const vow = (v, d) => { const V = VIS[v]; last = V[0] * stress; out.push([last, V[1], d]); };
  const cons = (o, w, d) => out.push([o, w, d]);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[぀-鿿]/.test(ch)) { const h = ch.codePointAt(0), v = 'aeiouao'[h % 7]; cons(last * 0.35, 0.1, 0.05); stress = 0.8 + (h % 5) * 0.07; vow(v, 0.13); continue; }
    if (VIS[ch]) { const nx = s[i + 1]; if (nx && VIS[nx] && nx !== ch) { vow(ch, 0.07); vow(nx, 0.08); i++; } else vow(ch, 0.1); continue; }   // two vowels together glide (eu, ao, ei)
    if ('mbp'.includes(ch)) { cons(0, 0, 0.075); continue; }
    if ('fv'.includes(ch)) { cons(0.07, 0.3, 0.06); continue; }
    if ('wq'.includes(ch)) { cons(0.18, -0.75, 0.06); continue; }
    if (/[a-z]/.test(ch)) { if (s[i - 1] && /[a-z]/.test(s[i - 1]) && !VIS[s[i - 1]]) { out[out.length - 1][2] += 0.025; continue; } cons(Math.max(0.1, last * 0.4), 0.18, 0.05); continue; }   // t, d, n, s, l, r…: the jaw half closes; a cluster only lasts longer
    if (/\s/.test(ch)) { stress = 0.8 + Math.random() * 0.3; if (out.length) out[out.length - 1][2] += 0.015; continue; }
    if (/[.!?…。！？]/.test(ch)) { cons(0, 0, 0.3); last = 0.3; continue; }
    if (/[,;:—，；：]/.test(ch)) { cons(0.02, 0, 0.16); continue; }
  }
  return out;
}
function babble(c) {   // a few made-up syllables at a time, at the pace of speech
  const out = [], n = 2 + (Math.random() * 3 | 0);
  for (let k = 0; k < n; k++) { const v = 'aeiouaeo'[Math.random() * 8 | 0], r = Math.random(), st = 0.75 + Math.random() * 0.3;
    out.push(r < 0.2 ? [0, 0, 0.07] : r < 0.28 ? [0.07, 0.3, 0.06] : [0.12 + Math.random() * 0.1, 0.15, 0.05]);
    out.push([VIS[v][0] * st, VIS[v][1], 0.09 + Math.random() * 0.05]); }
  if (Math.random() < 0.3) out.push([0, 0, 0.15 + Math.random() * 0.2]);
  return out; }
const TALK_MODES = new Set(['selfieTalk', 'confTalk', 'anchorTalk']);
// the mouth between keys: each key is reached at its middle, the way there is eased (no snapping from letter to letter), then a light spring smooths what is left
function mouthStep(c, dt, mode) {
  if (c.talkT > 0) c.talkT -= dt;
  const sing = !(c.talkT > 0) && c.singO !== undefined && c.singO !== null, talking = c.talkT > 0 || TALK_MODES.has(mode);
  if (c.sayText !== c._sayK) { c._sayK = c.sayText; c._vq = c.sayText ? visemes(c.sayText) : null; c._vi = 0; c._vt = 0;
    if (c._vq && c._vq.length) { const tot = c._vq.reduce((a, v) => a + v[2], 0), want = c.sayDur || tot; c._vk = Math.max(0.7, Math.min(1.4, want / tot)); } }
  let o = 0, w = 0;
  if (sing) { o = c.singO; w = c.singW || 0; } else if (talking) {
    if (!c._vq || c._vi >= c._vq.length) { c._vq = babble(c); c._vi = 0; c._vt = 0; c._vk = 1; }
    c._vt += dt; while (c._vi < c._vq.length && c._vt > c._vq[c._vi][2] * c._vk) { c._vt -= c._vq[c._vi][2] * c._vk; c._pk = [c._vq[c._vi][0], c._vq[c._vi][1], c._vq[c._vi][2] * c._vk]; c._vi++; }
    if (c._vi >= c._vq.length) { c._vq = babble(c); c._vi = 0; c._vt = 0; c._vk = 1; }
    const a = c._vq[c._vi], Da = a[2] * c._vk, t = c._vt, sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    if (t < Da / 2) { const p = c._pk || [0, 0, 0.1], u = sm((p[2] / 2 + t) / (p[2] / 2 + Da / 2)); o = p[0] + (a[0] - p[0]) * u; w = p[1] + (a[1] - p[1]) * u; }
    else { const b = c._vq[c._vi + 1] || a, Db = b[2] * c._vk, u = sm((t - Da / 2) / (Da / 2 + Db / 2)); o = a[0] + (b[0] - a[0]) * u; w = a[1] + (b[1] - a[1]) * u; }
    const amp = c.mouthAmp || (c.mouthAmp = 0.95 + Math.random() * 0.2); o = Math.min(1, o * amp);
  } else { if (c.sayText) { c.sayText = null; c.sayDur = 0; } c._pk = null; c._vq = null; }
  // a critically damped spring: quick to open, a touch softer to close, never overshooting into a twitch
  let m = c.mouth || 0, v = c.mouthV || 0; const n = Math.ceil(Math.min(dt, 0.06) / 0.008), st = Math.min(dt, 0.06) / n;
  for (let k = 0; k < n; k++) { const K = o > m ? 40 : 30; v += (K * K * (o - m) - 2 * K * v) * st; m += v * st; }
  if (m < 0) { m = 0; v = 0; } if (m > 1.05) { m = 1.05; v = 0; } c.mouth = m; c.mouthV = v;
  const mw = c.mouthW = (c.mouthW || 0) + (w - (c.mouthW || 0)) * Math.min(1, dt * 14);
  c.mEnv = (c.mEnv || 0) + ((talking ? m : 0) - (c.mEnv || 0)) * Math.min(1, dt * 2.5);   // how much the line is being stressed, slowly: the head follows that, not each syllable
  c.nodX = (c.nodX || 0) + ((talking ? (m - c.mEnv) * 0.035 + c.mEnv * 0.02 : 0) - (c.nodX || 0)) * Math.min(1, dt * 5);
  if (c.glbSk && window.FACES && FACES.tick(c, dt, talking || (sing && o > 0.04), o, w)) return;   /* the living face (js/faces.js); until it has arrived, the painted mouth below */
  if (c.glbSk && c.glbT && c.glbT.mouth === undefined && m > 0.02) { try { c.glbT.mouth = glbMouth(c.glbSk, c.glbT.url); } catch (e) { c.glbT.mouth = null; } }
  if (c.glbSk && c.glbT && c.glbT.mouth && glbMouthPatch(c.glbT, c.glbSk)) {
    const sk = c.glbSk;
    if (m > 0.012 || talking) { if (!c.glbMMat) c.glbMMat = glbMouthMat(c); c.glbMMat.userData.mu.value = m; c.glbMMat.userData.mw.value = mw; if (sk.material !== c.glbMMat) sk.material = c.glbMMat; }
    else if (sk.material === c.glbMMat) sk.material = c.glbMat;
  } else if (c.lipLo) { c.mlSx = c.mlSx || c.mouthLn.scale.x; c.lipLo.position.y = c.lipY - m * 0.012; c.mouthLn.scale.y = c.mlS * (1 + m * 5); c.mouthLn.scale.x = c.mlSx * (1 + 0.22 * mw - 0.12 * m); c.mouthLn.position.y = -0.1285 - m * 0.006; }
}
// a character speaks for a while: a duration in seconds, or a line of text (its reading time; the mouth follows the letters)
E.say = (c, what, dur) => { if (!c) return; const d = typeof what === 'number' ? what : (dur || Math.max(1.2, Math.min(5.5, String(what || '').length * 0.05))); c.talkT = Math.max(c.talkT || 0, d); if (typeof what === 'string' && what) { c.sayText = what; c.sayDur = d; } };
const QI = new THREE.Quaternion(), _e = new THREE.Euler(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
// each model file is parsed once; every character using it gets its own skeleton (SkeletonUtils.clone) over the shared geometry, texture and material
const _glbT = {};
// shoulders that move like shoulders. The models come skinned by distance to the bones: the inside of a sleeve (it lies against the ribs in the rest pose)
// and the side of the shirt under the arm are shared between the chest and the upper arm, and the shares jump from one vertex to the next,
// so a raised or swung arm left a sheet of shirt hanging from it, spikes at the shoulder, or the arm coming out of its sleeve. Fixed once per model,
// on its own surface (see below)
// the shoulder pivot where a shoulder turns: auto-rigged models put the upper-arm joint on the skin at the top of the shoulder, so a raised arm
// swings round the surface — the top of the shoulder is crushed flat and the armpit gapes. The joint goes to the middle of the shoulder ball
// (one arm radius under the top, one in from the outside), measured on each model; the mesh does not move at rest
// the knee of a scanned walker was set half-way between hip and ankle: where the leg of the scan was bent, the joint lies beside the knee and the leg never looks straight. It goes to the middle of the leg
function kneePivot(sk) {
  const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bones = sk.skeleton.bones, inv = sk.skeleton.boneInverses; if (g.userData.knee || !SI || !SW) return; g.userData.knee = 1; const at = (a, i, k) => k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i), v = new THREE.Vector3();
  for (const t of ['n', 'p']) { const th = bones.findIndex(b => b.name === 'thigh_' + t), sh = bones.findIndex(b => b.name === 'shin_' + t), ft = bones.findIndex(b => b.name === 'foot_' + t); if (th < 0 || sh < 0 || ft < 0) continue; const e = inv[sh].elements; if (Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) > 0.01) continue;   /* only joints that rest unturned */
    const J = new THREE.Vector3(-e[12], -e[13], -e[14]), X = [], Z = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(sk.bindMatrix); if (Math.abs(v.y - J.y) > 0.025) continue; let w = 0; for (let k = 0; k < 4; k++) { const b = at(SI, i, k); if (b === th || b === sh) w += at(SW, i, k); } if (w < 0.7) continue; X.push(v.x); Z.push(v.z); }
    if (X.length < 16) continue; const s = (a, b) => a - b, q = (L, f) => L[Math.min(L.length - 1, Math.floor(L.length * f))]; X.sort(s); Z.sort(s); const wx = q(X, 0.97) - q(X, 0.03), wz = q(Z, 0.97) - q(Z, 0.03); if (wx > 0.2 || wz > 0.24) continue;   /* a skirt or wide trousers: the knee cannot be seen */
    const dx = (q(X, 0.97) + q(X, 0.03)) / 2 - J.x, dz = (q(Z, 0.97) + q(Z, 0.03)) / 2 - J.z; if (Math.hypot(dx, dz) < 0.012 || Math.hypot(dx, dz) > 0.15) continue;
    bones[sh].position.x += dx; bones[sh].position.z += dz; bones[ft].position.x -= dx; bones[ft].position.z -= dz; e[12] -= dx; e[14] -= dz; bones[sh].updateMatrixWorld(true); }
}
function shoulderPivot(sk) {
  if (sk.geometry.userData.pivotFixed || (window.ARM_TEST || {}).pivot === false) return; sk.geometry.userData.pivotFixed = true;
  { let rt = sk; while (rt.parent) rt = rt.parent; rt.updateMatrixWorld(true); }
  const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bones = sk.skeleton.bones, inv = sk.skeleton.boneInverses; if (!SI || !SW) return;
  const bi = n => bones.findIndex(b => b.name === n), bw = new THREE.Matrix4(), v = new THREE.Vector3(), M = sk.bindMatrix, pts = [];
  for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(M); pts.push(v.x, v.y, v.z); }
  const out = {};
  for (const t of ['n', 'p']) { const ua = bi('upperarm_' + t), fa = bi('forearm_' + t); if (ua < 0 || fa < 0) continue;
    const S = new THREE.Vector3().setFromMatrixPosition(bw.copy(inv[ua]).invert()), E = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(inv[fa]).invert()), sg = Math.sign(S.x) || 1, ax = E.clone().sub(S), L = ax.length(); ax.normalize();
    const rs = []; for (let k = 0; k < P.count; k++) { let w = 0; for (let j = 0; j < 4; j++) if (SI.array[k * 4 + j] === ua) w += SW.array[k * 4 + j]; if (w < 0.7) continue; v.set(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]).sub(S); const tt = v.dot(ax) / L; if (tt < 0.3 || tt > 0.65) continue; rs.push(v.addScaledVector(ax, -tt * L).length()); }
    if (rs.length < 30) continue; rs.sort((a, b) => a - b); const r = Math.max(0.032, Math.min(0.06, rs[Math.floor(rs.length * 0.6)]));
    let top = -1e9; for (let k = 0; k < P.count; k++) { const x = pts[k * 3], y = pts[k * 3 + 1], z = pts[k * 3 + 2]; if (Math.abs(x - S.x) < 0.02 && Math.abs(z - S.z) < 0.05 && Math.abs(y - S.y) < 0.15 && y > top) top = y; }
    if (top < -1e8) continue; const ty = Math.min(S.y, top - r);
    let lat = -1e9, zl = 1e9, zh = -1e9; for (let k = 0; k < P.count; k++) { const x = pts[k * 3] * sg, y = pts[k * 3 + 1], z = pts[k * 3 + 2]; if (Math.abs(y - ty) < 0.012 && Math.abs(z - S.z) < 0.07 && x > lat) lat = x; }
    const tx = Math.min(S.x * sg + 0.02, Math.max(S.x * sg - 0.03, lat - r));
    for (let k = 0; k < P.count; k++) { const x = pts[k * 3] * sg, y = pts[k * 3 + 1], z = pts[k * 3 + 2]; if (Math.abs(y - ty) < 0.015 && Math.abs(x - tx) < 0.015) { zl = Math.min(zl, z); zh = Math.max(zh, z); } }
    const tz = zh > zl && zh - zl < 0.3 ? S.z + Math.max(-0.02, Math.min(0.02, (zl + zh) / 2 - S.z)) : S.z;
    out[t] = {ua, fa, S, sg, d:new THREE.Vector3(tx * sg, ty, tz).sub(S)}; }
  // both shoulders get the same correction (mirrored), and only where the joint really sits too high: a joint already inside the shoulder is left alone
  if (!out.n || !out.p) { g.userData.pivot = {}; return; }
  const dm = new THREE.Vector3((out.p.d.x * out.p.sg + out.n.d.x * out.n.sg) / 2, (out.p.d.y + out.n.d.y) / 2, (out.p.d.z + out.n.d.z) / 2);
  if (dm.y > -0.015) { g.userData.pivot = {skip:+dm.y.toFixed(3)}; return; }
  if (dm.length() > 0.08) dm.setLength(0.08);
  for (const t of ['n', 'p']) { const {ua, fa, S, sg} = out[t], d = new THREE.Vector3(dm.x * sg, dm.y, dm.z);
    // move the joint: its own bind matrix and rest position, and the elbow's rest position back by the same amount (the elbow stays put)
    const B = bones[ua], F = bones[fa], par = B.parent; B.updateMatrixWorld(true);
    const S1 = S.clone().add(d), lp0 = par.worldToLocal(S.clone()), lp1 = par.worldToLocal(S1.clone()); B.position.add(lp1.sub(lp0));
    const fw = F.getWorldPosition(new THREE.Vector3()); B.updateMatrixWorld(true); F.position.copy(B.worldToLocal(fw)); F.updateMatrixWorld(true);
    const bm = bw.copy(inv[ua]).invert(); bm.elements[12] += d.x; bm.elements[13] += d.y; bm.elements[14] += d.z; inv[ua].copy(bm).invert();
    out[t] = d.toArray().map(x => +x.toFixed(3)); }
  g.userData.pivot = {n:out.n, p:out.p};
}
// a helper joint in each shoulder that turns half as far as the upper arm. Linear skinning averages positions, so a point shared half and half
// between the chest and an arm raised 150° falls inward toward the joint (the shoulder loses its volume). Shared instead between chest and
// helper, or helper and arm, each blend spans half the angle and the shoulder keeps its roundness. The helper is driven in skeleton.update
function shoulderHelpers(sk) {
  const g = sk.geometry, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, skel = sk.skeleton, bones = skel.bones; if (!SI || !SW || g.userData.helpers || (window.ARM_TEST || {}).helper === false) return;
  const bi = n => bones.findIndex(b => b.name === n), A = SI.array, W = SW.array; let added = 0;
  for (const t of ['n', 'p']) { const ua = bi('upperarm_' + t), fa = bi('forearm_' + t), hd = bi('hand_' + t); if (ua < 0 || fa < 0 || bones.length >= 60) continue;
    const U = bones[ua], h = new THREE.Bone(); h.name = 'shoulderhelp_' + t; h.position.copy(U.position); h.quaternion.copy(U.quaternion); h.userData.rest = U.quaternion.toArray(); U.parent.add(h); h.updateMatrixWorld(true);
    const hi = bones.length; bones.push(h); skel.boneInverses.push(skel.boneInverses[ua].clone());
    for (let k = 0; k < SI.count; k++) { let wu = 0, wl = 0; for (let j = 0; j < 4; j++) { const b = A[k * 4 + j], w = W[k * 4 + j]; if (b === ua) wu += w; else if (b === fa || b === hd) wl += w; }
      if (wl > 0.001 || wu < 0.004 || wu > 0.996) continue;
      const body = []; for (let j = 0; j < 4; j++) { const b = A[k * 4 + j], w = W[k * 4 + j]; if (b !== ua && w > 0) body.push([b, w]); } body.sort((a, b) => b[1] - a[1]);
      const hw = wu <= 0.5 ? 2 * wu : 2 - 2 * wu, aw = wu <= 0.5 ? 0 : 2 * wu - 1, bt = wu <= 0.5 ? 1 - 2 * wu : 0, keep = body.slice(0, aw > 0 ? 2 : 3); let ks = 0; keep.forEach(q => ks += q[1]);
      const slots = [[hi, hw]]; if (aw > 0) slots.push([ua, aw]); if (bt > 0 && ks > 0) keep.forEach(q => slots.push([q[0], q[1] / ks * bt])); else if (bt > 0) slots[0][1] += bt;
      for (let j = 0; j < 4; j++) { A[k * 4 + j] = slots[j] ? slots[j][0] : 0; W[k * 4 + j] = slots[j] ? slots[j][1] : 0; } }
    added++; }
  if (!added) return; g.userData.helpers = true; skel.boneMatrices = new Float32Array(bones.length * 16); if (skel.boneTexture) { skel.boneTexture.dispose(); skel.boneTexture = null; }
  SI.needsUpdate = true; SW.needsUpdate = true;
}
const _hq = new THREE.Quaternion(), _hm = new THREE.Matrix4(), _hr = new THREE.Quaternion();
function driveHelpers(sk) {
  const skel = sk.skeleton, ups = []; skel.bones.forEach(h => { if (!h.name.startsWith('shoulderhelp_')) return; const ua = skel.bones.find(b => b.name === 'upperarm_' + h.name.slice(-1)); if (ua) ups.push({h, ua, rest:h.userData.rest}); });
  if (!ups.length || skel.userData_helpers) return; skel.userData_helpers = true; const orig = skel.update;
  skel.update = function () { for (const u of ups) { _hq.fromArray(u.rest).slerp(u.ua.quaternion, 0.5); _hm.compose(u.ua.position, _hq, u.ua.scale); u.h.matrixWorld.multiplyMatrices(u.ua.parent.matrixWorld, _hm); } return orig.call(this); };
}
// some scanned models give the skirt or the trousers at the hips a little weight from the hand hanging next to them: when the arm rises (a wave, a cheer)
// those vertices follow it and tear spikes out of the cloth. Below the elbows, a vertex that mostly belongs to the body loses its arm weights
function hipUnbind(sk) {
  const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bones = sk.skeleton.bones;
  if (!SI || !SW || g.userData.hipFixed) return; g.userData.hipFixed = true;
  const arm = new Set(); bones.forEach((b, i) => { for (let o = b; o; o = o.parent) if (/^(upperarm|forearm|hand)_/.test(o.name)) { arm.add(i); break; } });
  const ua = bones.findIndex(b => b.name === 'upperarm_n'), hp = bones.findIndex(b => b.name === 'hips'); if (ua < 0 || hp < 0 || !arm.size) return;
  const yS = new THREE.Vector3().setFromMatrixPosition(sk.skeleton.boneInverses[ua].clone().invert()).y, M = sk.bindMatrix, v = new THREE.Vector3(), A = SI.array, W = SW.array; let n = 0;
  for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(M); if (v.y > yS - 0.3) continue;
    let a = 0; for (let j = 0; j < 4; j++) if (arm.has(A[k * 4 + j])) a += W[k * 4 + j]; if (a <= 1e-4 || a >= 0.5) continue;
    for (let j = 0; j < 4; j++) if (arm.has(A[k * 4 + j])) W[k * 4 + j] = 0;
    for (let j = 0; j < 4; j++) W[k * 4 + j] /= (1 - a); n++; }
  if (n) SW.needsUpdate = true;
}
function armWeights(sk) {
  const g = sk.geometry, P = g.attributes.position, NA = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, IX = g.index, bones = sk.skeleton.bones;
  if (!SI || !SW || !NA || g.userData.armFixed) return; g.userData.armFixed = true;
  const bi = n => bones.findIndex(b => b.name === n), bpos = i => new THREE.Vector3().setFromMatrixPosition(sk.skeleton.boneInverses[i].clone().invert());
  const TOR = new Set(['hips', 'spine', 'chest'].map(bi).filter(i => i >= 0)); if (!TOR.size) return;
  const HEAD = new Set(['neck', 'head'].map(bi).filter(i => i >= 0));
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const n = P.count, A = SI.array, W = SW.array;
  const wOf = (k, b) => { let w = 0; for (let j = 0; j < 4; j++) if (A[k * 4 + j] === b) w += W[k * 4 + j]; return w; };
  const setW = (k, b, wn) => {   // bone b takes wn, the other bones share the rest in their old proportions
    let slot = -1; for (let j = 0; j < 4; j++) if (A[k * 4 + j] === b) slot = j;
    if (slot < 0) { let m = 1e9; for (let j = 0; j < 4; j++) if (W[k * 4 + j] < m) { m = W[k * 4 + j]; slot = j; } A[k * 4 + slot] = b; W[k * 4 + slot] = 0; }
    let rest = 0; for (let j = 0; j < 4; j++) if (j !== slot) rest += W[k * 4 + j];
    for (let j = 0; j < 4; j++) W[k * 4 + j] = j === slot ? wn : rest > 1e-6 ? W[k * 4 + j] * (1 - wn) / rest : 0;
    if (rest <= 1e-6 && wn < 1) { const o = (slot + 1) % 4; A[k * 4 + o] = bi('chest'); W[k * 4 + o] = 1 - wn; } };
  // the surface as a graph: vertices split along texture seams are welded back by position, triangles give the neighbours
  const key = new Map(), uid = new Int32Array(n); let nu = 0;
  for (let k = 0; k < n; k++) { const kk = Math.round(P.getX(k) * 2e3) + ',' + Math.round(P.getY(k) * 2e3) + ',' + Math.round(P.getZ(k) * 2e3); let u = key.get(kk); if (u === undefined) { u = nu++; key.set(kk, u); } uid[k] = u; }
  const nbS = Array.from({length:nu}, () => new Set()), link = (a, b, c) => { nbS[a].add(b).add(c); nbS[b].add(a).add(c); nbS[c].add(a).add(b); };
  if (IX) for (let f = 0; f < IX.count; f += 3) link(uid[IX.getX(f)], uid[IX.getX(f + 1)], uid[IX.getX(f + 2)]);
  else for (let f = 0; f < n; f += 3) link(uid[f], uid[f + 1], uid[f + 2]);
  const nbO = new Int32Array(nu + 1); for (let u = 0; u < nu; u++) nbO[u + 1] = nbO[u] + nbS[u].size;   // neighbours packed flat: the smoothing below runs hundreds of passes
  const nbI = new Int32Array(nbO[nu]); for (let u = 0; u < nu; u++) { let i = nbO[u]; nbS[u].forEach(v => { nbI[i++] = v; }); }
  const verts = Array.from({length:nu}, () => []); for (let k = 0; k < n; k++) verts[uid[k]].push(k);
  for (const t of ['n', 'p']) {
    const ua = bi('upperarm_' + t), fa = bi('forearm_' + t), hd = bi('hand_' + t); if (ua < 0 || fa < 0) continue;
    const S = bpos(ua), E = bpos(fa), sg = Math.sign(S.x) || 1, ax = E.clone().sub(S), L = ax.length(); ax.normalize();
    // the body's own half width, measured below the armpit where the arm hangs clear of it (a wide shirt or tunic counts as body)
    const q = new THREE.Vector3(), xs = [];
    for (let k = 0; k < n; k++) { const x = P.getX(k) * sg, y = P.getY(k); if (x <= 0 || y < S.y - 0.21 || y > S.y - 0.12) continue; let wt = 0; TOR.forEach(b => { wt += wOf(k, b); }); if (wt < 0.6) continue;
      q.set(P.getX(k), y, P.getZ(k)).sub(S); const tt = q.dot(ax), r = q.addScaledVector(ax, -tt).length(); if (r < 0.075) continue; xs.push(x); }
    if (xs.length < 20) continue; xs.sort((p, r) => p - r); const Wb = xs[Math.floor(xs.length * 0.96)];
    const geo = k => { q.set(P.getX(k), P.getY(k), P.getZ(k)).sub(S); const tt = q.dot(ax) / L, r = q.addScaledVector(ax, -tt * L).length(); return [tt, r]; };
    // the arm's share over the shoulder, found like heat spreading over the surface: held at the arm's own value from mid upper arm down,
    // held at nothing on the chest, the back, the neck and below the armpit, and free in between. A sleeve thus follows the arm it is sewn to,
    // the side of the body follows the body, and the shoulder cap and the armpit blend evenly between the two, whatever the shape of the clothes.
    const val = new Float32Array(nu), kind = new Uint8Array(nu);   // 0 untouched, 1 free, 2 held at the arm, 3 held at the body
    for (let u = 0; u < nu; u++) { const k = verts[u][0], x = P.getX(k) * sg, y = P.getY(k); let s0 = 0; verts[u].forEach(v => { s0 += wOf(v, ua); }); val[u] = s0 / verts[u].length;
      if (x <= 0 || y < S.y - 0.32 || y > S.y + 0.16) continue;
      const [tt, r] = geo(k); let wh = 0; HEAD.forEach(b => { wh += wOf(k, b); }); const wl = wOf(k, fa) + (hd >= 0 ? wOf(k, hd) : 0);
      if (g.userData.drape && P.getZ(k) < -0.03 && val[u] < 0.13 && wl < 0.02) { kind[u] = 3; val[u] = 0; }   // a stole hanging down the back (Rachana's dupatta) belongs to the back, even where it lies over the arm
      else if (wl > 0.2) { kind[u] = 2; if (tt > 0.3) verts[u].forEach(v => {   // the elbow keeps its blend with the forearm, but nothing of it may stay with the chest
          const f = wOf(v, fa) + (hd >= 0 ? wOf(v, hd) : 0); if (f > 0.98) return; for (let j = 0; j < 4; j++) { const bb = A[v * 4 + j]; if (bb !== fa && bb !== hd && bb !== ua) W[v * 4 + j] = 0; }
          let slot = -1; for (let j = 0; j < 4; j++) if (A[v * 4 + j] === ua) slot = j; if (slot < 0) for (let j = 0; j < 4; j++) if (W[v * 4 + j] === 0) { slot = j; A[v * 4 + j] = ua; break; }
          if (slot >= 0) W[v * 4 + slot] = 1 - f; }); }
      else if ((tt > 0.5 && r < 0.1 && x > Wb + 0.01) || (tt > 0.12 && r < 0.12 && y < S.y - 0.04 && NA.getX(k) * sg < -0.2) || (tt > 0.3 && r < 0.1 && !(NA.getX(k) * sg > 0.3 && x <= Wb + 0.005))) { kind[u] = 2; val[u] = 1; }   // further down, the arm and its sleeve are all arm — the inside of the sleeve too (it faces the body)
      else if (wh > 0.2 || x < Wb * 0.6 || y < S.y - 0.26 || tt < -0.07 || r > 0.2 || (y < S.y - 0.06 && x <= Wb + 0.005 && r > 0.08 && NA.getX(k) * sg > 0.3)) { kind[u] = 3; val[u] = 0; }   // the side of the body under the arm (facing out, within its outline) is body
      else kind[u] = 1; }
    // a first guess for every free point, from its place and the way it faces (used as is, only smoothed, on pieces of clothing not sewn to the arm)
    for (let u = 0; u < nu; u++) { if (kind[u] !== 1) continue; const k = verts[u][0], x = P.getX(k) * sg, y = P.getY(k), nx = NA.getX(k) * sg, [tt, r] = geo(k), out = x - Wb;
      if (y < S.y - 0.005 && y > S.y - 0.24 && nx < -0.15 && tt > -0.02 && r < 0.1 && x > Wb - 0.06) val[u] = Math.max(val[u], ss(-0.02, 0.1, tt) * ss(-0.15, -0.4, nx));   // inside of the sleeve
      else if (y < S.y + 0.02 && out > 0.005 && tt > 0.03) val[u] = Math.max(val[u], ss(0.03, 0.16, tt) * ss(0.005, 0.022, out) * ss(S.y + 0.02, S.y - 0.01, y));   // out of the body's outline
      else if (out <= 0.004 && y < S.y - 0.03 && nx > 0.1 && r > 0.08) val[u] *= 1 - ss(S.y - 0.03, S.y - 0.1, y); }   // side of the body
    // free patches not joined to the arm (a loose piece of clothing) keep that guess, smoothed
    const comp = new Int32Array(nu).fill(-1), armC = [];
    for (let u = 0; u < nu; u++) { if (kind[u] !== 1 || comp[u] >= 0) continue; const id = armC.length; let arm = false; const st = [u]; comp[u] = id;
      while (st.length) { const v = st.pop(); for (let i = nbO[v]; i < nbO[v + 1]; i++) { const w2 = nbI[i]; if (kind[w2] === 2) arm = true; if (kind[w2] === 1 && comp[w2] < 0) { comp[w2] = id; st.push(w2); } } }
      armC.push(arm); }
    const orig = Float32Array.from(val);
    const fr = []; for (let u = 0; u < nu; u++) if (kind[u] === 1 && nbO[u + 1] > nbO[u]) fr.push(u);
    for (let it = 0; it < 260; it++) for (const u of fr) { const ac = armC[comp[u]]; if (!ac && it >= 30) continue; let s0 = 0; const a0 = nbO[u], a1 = nbO[u + 1];
      for (let i = a0; i < a1; i++) { const v = nbI[i]; s0 += kind[v] === 0 ? orig[v] : val[v]; } const m = s0 / (a1 - a0);
      val[u] = ac ? val[u] + 1.6 * (m - val[u]) : val[u] * 0.5 + 0.5 * m; }   // over-relaxed: settles in fewer passes
    for (let u = 0; u < nu; u++) { if (!(kind[u] === 1 || (kind[u] === 2 && val[u] === 1))) continue; const wv = Math.min(1, Math.max(0, val[u])); verts[u].forEach(k => { if (Math.abs(wOf(k, ua) - wv) >= 0.005) setW(k, ua, wv); }); }
  }
  SI.needsUpdate = true; SW.needsUpdate = true;
}
// ------------------------------------------------ nobody is seen before the model is there: a character waiting for its glb is left out of every picture (and of the shadows).
// E.cut() marks a change of scene: the world stands still under a black curtain until everybody on stage has arrived (or the time is up)
const PEND = new Map(); E.pend = PEND;
// a model that cannot be had at all: whoever waited for it takes the body of somebody of the same sex who is already here (never the bare figure the poses are computed on); if nobody is, the request starts again later
E.modelFail = url => { const T = _glbT[url]; if (T) { T.wait = []; if (!T.g) delete _glbT[url]; } const fem = /_f(_\d)?\.glb/.test(url), hero = /hero_|thiago/.test(url), L = Object.values(_glbT).filter(t => t.g && /models\/npc\/npc_/.test(t.url) && /_f(_\d)?\.glb/.test(t.url) === fem);
  for (const [c, p] of [...PEND]) if (p.url === url) { if (!hero && L.length) attachGlb(c, L[Math.floor(Math.random() * L.length)].url, true); else setTimeout(() => { if (PEND.has(c)) attachGlb(c, url, !hero); }, 20000); } };
let lensOn = false;
{ const raw = renderer.render; let deep = 0;   /* the world seen by another lens (the windows of a video call, the mirror of the water): what the main camera left out is there again */
  const draw = function (sc, cam) { const other = sc === scene && cam !== camera && cam.isPerspectiveCamera; if (other && !deep) { KIT.sift(cam); if (VM.L.length) VM.lodTick(cam); } else if (other) KIT.whole(true); deep++; try { return raw.call(renderer, sc, cam); } finally { deep--; if (other && deep) KIT.whole(false); } };
  renderer.render = function (sc, cam) { const film = cam.isPerspectiveCamera && (cam === camera || sc !== scene) && sc.isScene && filming(), near = !film && cam === camera && sc === scene && (E.state === 'dialog' || E.state === 'intro' || E.state === 'over' || (E.state === 'play' && E.player && E.player.anim)); const off = [], hide = r => { if (r.visible) { r.visible = false; off.push(r); } };
    for (const [c] of PEND) hide(c.root); if (sc === scene) for (const c of ALLCHARS) if (!c.glb && c.root.parent) hide(c.root);   /* nobody is ever drawn without a model */
    if (lensOn && !filming()) { lensOn = false; LENS.reset(); }
    if (!off.length && !film && !near) return draw.call(renderer, sc, cam); try { if (near) LENS.shoot(sc, cam, hide, () => draw.call(renderer, sc, cam), true); else if (film) { lensOn = true; LENS.shoot(sc, cam, hide, () => draw.call(renderer, sc, cam)); } else draw.call(renderer, sc, cam); } finally { for (const o of off) o.visible = true; } }; }
// (the camera of the films, and the extras in its way: js/lens.js)
const FILM_ST = {cine:1, outro:1, news:1, call:1, final:1, opening:1};
function filming() { return FILM_ST[E.state] || (E.state === 'mini' && typeof MINI !== 'undefined' && MINI.S && MINI.S.mode !== 'run' && MINI.S.mode !== 'card') || ((E.state === 'downhill' || E.state === 'dronerace' || E.state === 'play') && inFilm()); }
let _ift = -1, _ifv = false; const inFilm = () => { if (_ift !== E.time) { _ift = E.time; try { _ifv = !!(window.SKIP && SKIP.film()); } catch (e) { _ifv = false; } } return _ifv; };
const onStage = c => { let o = c.root; while (o.parent) o = o.parent; return !!o.isScene; };
let cutEnd = 0, cutEl = null, cutState = '', cutS = 0;
E.cut = (ms = 7000) => { cutEnd = performance.now() + ms; };
E.curtain = () => {   // true while the scene must wait
  if (E.state !== cutState) { cutState = E.state; if (['cine', 'mini', 'outro', 'news', 'call', 'final', 'opening', 'downhill', 'dronerace', 'intro'].includes(E.state)) E.cut(6000); }
  let wait = false; if (cutEnd && E.state !== 'title' && E.state !== 'pause') { const now = performance.now(); if (now < cutEnd && PEND.size) for (const [c, p] of PEND) if (now - p.t < 14000 && onStage(c)) { wait = true; break; } if (!wait) cutEnd = 0; }
  if (wait) { if (!cutEl) { cutEl = document.createElement('div'); cutEl.id = 'curtain'; cutEl.innerHTML = '<i></i><style>#curtain{position:fixed;inset:0;z-index:7;background:#07090d;opacity:1;pointer-events:none}#curtain.up{opacity:0;transition:opacity .35s}#curtain i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;border:3px solid rgba(255,255,255,.16);border-top-color:#e8f0ff;animation:curtSpin .9s linear infinite;opacity:0}#curtain.slow i{opacity:.9;transition:opacity .4s}@keyframes curtSpin{to{transform:rotate(1turn)}}</style>'; document.body.appendChild(cutEl); } if (!cutS) { cutS = performance.now(); cutEl.style.display = ''; cutEl.className = ''; } else if (performance.now() - cutS > 500) cutEl.className = 'slow'; }
  else if (cutS) { cutS = 0; cutEl.className = 'up'; setTimeout(() => { if (!cutS && cutEl) cutEl.style.display = 'none'; }, 380); }
  return wait; };
E.preloadNpc = (id) => glbTemplate('models/npc/' + id + '.glb', () => {});
// the head as one solid thing. On many bodies the automatic skinning had spread the face over neck, chest and even collar bones, so it bent like rubber when the head turned.
// Everything above the line of the chin (window.HEAD_AT, measured per model) now belongs to the head bone, blending into the neck over a few centimetres; a pivot set far too high comes down to the skull's base
function headRigid(sk, url) {
  const A = (window.HEAD_AT || {})[url.split('/').pop().replace('.glb', '')], g = sk.geometry; if (!A || g.userData.headFixed) return; g.userData.headFixed = true;
  const bones = sk.skeleton.bones, bi = n => bones.findIndex(b => b.name === n), h = bi('head'), nk = bi('neck'), P = g.attributes.position, chin = A[0], zc = A[1]; if (h < 0 || nk < 0) return;
  let SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; const n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), G = (a, i, c) => c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), cut = chin - 0.012 + Math.max(0, zc - 0.03 - z) * 0.22; let k = clamp((y - (cut - 0.055)) / 0.055, 0, 1); k = k * k * (3 - 2 * k) * (1 - clamp((Math.abs(x) - 0.19) / 0.05, 0, 1) * (y < chin + 0.04 ? 1 : 0));
    let own = 0, arm = 0; const L = []; for (let c = 0; c < 4; c++) { const w = G(SW, i, c); if (w <= 0) continue; const b = G(SI, i, c); if (b === h) own += w; else L.push([b, w]); if (/^(forearm|hand)/.test(bones[b].name)) arm += w; } if (Math.abs(x) > 0.2) k *= 1 - clamp((arm - 0.2) / 0.3, 0, 1);   /* hands held up beside the head at rest are still hands */ const want = Math.max(own, k), f = own < 1 ? (1 - want) / (1 - own) : 0; const R = [[h, want]]; for (const q of L) R.push([q[0], q[1] * f]); R.sort((a, b) => b[1] - a[1]); let tot = 0; for (let c = 0; c < 4; c++) tot += R[c] ? R[c][1] : 0;
    for (let c = 0; c < 4; c++) { si[i * 4 + c] = R[c] ? R[c][0] : 0; sw[i * 4 + c] = R[c] ? R[c][1] / tot : 0; } }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const w = i => -sk.skeleton.boneInverses[i].elements[13], yh = w(h), yn = w(nk); if (yh - chin < 0.062) return;
  const yh2 = chin + 0.022, yn2 = Math.min(yn, chin - 0.055), set = (i, y0, y1) => { const e = sk.skeleton.boneInverses[i].elements; e[13] -= y1 - y0; }; set(h, yh, yh2); set(nk, yn, yn2); bones[nk].position.y += yn2 - yn; bones[h].position.y += (yh2 - yn2) - (yh - yn);
}
// this body came with its wrists a hand too high, its fingers tied to the thighs and its backpack to the collar bones
function blocArms(sk) { const g = sk.geometry, bones = sk.skeleton.bones, bi = n => bones.findIndex(b => b.name === n), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (g.userData.bloc) return; g.userData.bloc = 1; const ch = bi('chest'), sp = bi('spine'), nms = bones.map(b => b.name);
  for (const t of ['n', 'p']) { const h = bones[bi('hand_' + t)], f = bones[bi('forearm_' + t)], e = sk.skeleton.boneInverses[bi('hand_' + t)].elements, s = t === 'n' ? -1 : 1, N = [s * 0.352, 0.875, 0.068], F = sk.skeleton.boneInverses[bi('forearm_' + t)].elements; e[12] = -N[0]; e[13] = -N[1]; e[14] = -N[2]; h.position.set(N[0] + F[12], N[1] + F[13], N[2] + F[14]); }
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = x < 0 ? 'n' : 'p', H = bi('hand_' + t), F = bi('forearm_' + t), o = {}; let ch2 = 0; for (let c = 0; c < 4; c++) { const w = SW.array[i * 4 + c]; if (w > 0) o[SI.array[i * 4 + c]] = (o[SI.array[i * 4 + c]] || 0) + w; }
    if (Math.abs(x) > 0.256 && y < 1.0 && y > 0.6 && z > -0.13) { for (const k in o) delete o[k]; const q = clamp((y - 0.845) / 0.06, 0, 1), k = q * q * (3 - 2 * q); o[F] = k; o[H] = 1 - k; ch2 = 1; } else { if (o[H]) { o[F] = (o[F] || 0) + o[H]; delete o[H]; ch2 = 1; }
      if (z < -0.155 && y > 0.85 && y < 1.6) { const q = clamp((-0.155 - z) / 0.03, 0, 1); for (const k in o) if (/clavicle|arm|shoulder/.test(nms[k])) { const w = o[k] * q; o[k] -= w; const d = y > 1.2 ? ch : sp; o[d] = (o[d] || 0) + w; ch2 = 1; } } }
    if (!ch2) continue; const L = Object.entries(o).filter(q => q[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4); let tot = 0; L.forEach(q => tot += q[1]); for (let c = 0; c < 4; c++) { SI.array[i * 4 + c] = L[c] ? +L[c][0] : 0; SW.array[i * 4 + c] = L[c] ? L[c][1] / tot : 0; } }
  SI.needsUpdate = SW.needsUpdate = true; }
// a point skinned to a joint that none of its neighbours follows sticks out as a spike when the limb bends: it takes the weights of the skin around it
function despike(sk) { const g = sk.geometry; if (g.userData.spike || !g.index) return; g.userData.spike = 1; const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, X = g.index.array, n = P.count, key = new Map(), wl = new Int32Array(n), rep = []; if (SI.isInterleavedBufferAttribute || SW.isInterleavedBufferAttribute) return;
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 4e3) + '_' + Math.round(P.getY(i) * 4e3) + '_' + Math.round(P.getZ(i) * 4e3); let q = key.get(k); if (q === undefined) { q = rep.length; key.set(k, q); rep.push(i); } wl[i] = q; }
  const m = rep.length, nb = Array.from({length:m}, () => new Set()); for (let q = 0; q < X.length; q += 3) { const a = wl[X[q]], b = wl[X[q + 1]], c = wl[X[q + 2]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } if (b !== c) { nb[b].add(c); nb[c].add(b); } if (a !== c) { nb[a].add(c); nb[c].add(a); } }
  /* joints one or two steps apart in the skeleton may meet anywhere; only a jump across the body counts */ const B = sk.skeleton.bones, pt = i => { const L = []; let b = B[i]; while (b && b.isBone) { L.push(b); b = b.parent; } return L; }, D = B.map((_, i) => { const a = pt(i); return B.map((__, j) => { const c = pt(j); let k = 0; while (k < a.length && !c.includes(a[k])) k++; return k >= a.length ? 9 : k + c.indexOf(a[k]); }); });
  const wt = r => { const i = rep[r], o = []; for (let c = 0; c < 4; c++) { const w = SW.array[i * 4 + c]; if (w > 0) o.push([SI.array[i * 4 + c], w]); } return o; }; const all = rep.map((_, r) => wt(r)), top = r => { let k = -1, b = 0; for (const q of all[r]) if (q[1] > k) { k = q[1]; b = q[0]; } return b; }; let dom = all.map((_, r) => top(r)), fixed = new Set();
  for (let pass = 0; pass < 3; pass++) { const nx = []; for (let r = 0; r < m; r++) { if (nb[r].size < 3) continue; let far = 0; for (const q of nb[r]) if (D[dom[r]][dom[q]] >= 2) far++; if (far / nb[r].size < 0.6) continue; const o = {}; for (const q of nb[r]) if (D[dom[r]][dom[q]] >= 2) for (const e of all[q]) o[e[0]] = (o[e[0]] || 0) + e[1]; const L = Object.entries(o).map(e => [+e[0], e[1]]).sort((a, b) => b[1] - a[1]).slice(0, 4); let t = 0; L.forEach(e => t += e[1]); nx.push([r, L.map(e => [e[0], e[1] / t])]); } if (!nx.length) break; for (const [r, L] of nx) { all[r] = L; dom[r] = top(r); fixed.add(r); } }
  if (!fixed.size) return; const nrm = SW.normalized ? ({Uint8Array:255, Uint16Array:65535}[SW.array.constructor.name] || 1) : 1; for (let i = 0; i < n; i++) if (fixed.has(wl[i])) for (let c = 0; c < 4; c++) { const e = all[wl[i]][c]; SI.array[i * 4 + c] = e ? e[0] : 0; SW.array[i * 4 + c] = e ? (nrm > 1 ? Math.round(e[1] * nrm) : e[1]) : 0; } g.userData.spike = fixed.size; SI.needsUpdate = SW.needsUpdate = true; }
// Jaspal's texture was painted with the arms hanging: palms and the inside of the sleeves are almost black, and it shows as soon as he raises a hand. On arms and hands the darkest parts of the picture are
// brought up to the colour the same cloth or skin has where the light reached it (attribute lift: that colour, and how much this point belongs to a limb); the light of the scene does the shading
function deshade(sk, map) { const g = sk.geometry, img = map && map.image; if (!img || g.attributes.lift) return !!g.attributes.lift; const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'); let D; try { q.drawImage(img, 0, 0, W, H); D = q.getImageData(0, 0, W, H).data; } catch (e) { return false; }
  const uv = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = uv.count, nm = sk.skeleton.bones.map(b => b.name), at = (a, i, k) => k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i), lin1 = v => Math.pow(v / 255, 2.2), out = new Float32Array(n * 4), skin = [], cloth = [];
  for (let i = 0; i < n; i++) { let h = 0, a = 0; for (let k = 0; k < 4; k++) { const w = at(SW, i, k), b = nm[at(SI, i, k)] || ''; if (/^(hand|fing|thumb)/.test(b)) h += w; else if (/^(upperarm|forearm)/.test(b)) a += w; } if (h + a < 0.35) continue; const x = Math.max(0, Math.min(W - 1, Math.round(uv.getX(i) * W))), y = Math.max(0, Math.min(H - 1, Math.round((map.flipY ? 1 - uv.getY(i) : uv.getY(i)) * H))), o = (y * W + x) * 4, p = [lin1(D[o]), lin1(D[o + 1]), lin1(D[o + 2])], e = [i, p, Math.min(1, (h + a - 0.35) / 0.4), p[0] * 0.3 + p[1] * 0.6 + p[2] * 0.1]; if (h > 0.3 && p[0] > p[2] * 1.3) skin.push(e); else if (p[2] > p[0] * 1.6) cloth.push(e); }
  for (const L of [skin, cloth]) { if (L.length < 20) continue; const S = L.map(e => e).sort((a, b) => a[3] - b[3]), r = S[Math.floor(S.length * 0.7)][1]; for (const [i, , w] of L) { const v = L === cloth ? w * 0.9 : w; out.set([r[0] * v, r[1] * v, r[2] * v, v], i * 4); } }
  if (g.index) { const X = g.index.array, wl = new Map(), id = new Int32Array(n), P = g.attributes.position; let m = 0; for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 4e3) + '_' + Math.round(P.getY(i) * 4e3) + '_' + Math.round(P.getZ(i) * 4e3); let v = wl.get(k); if (v === undefined) wl.set(k, v = m++); id[i] = v; }   // no edge between a sleeve and the jacket: the change runs out over a few points
    for (let pass = 0; pass < 7; pass++) { const A = new Float32Array(m * 5), add = (a, b) => { const o = id[a] * 5, q = b * 4; for (let k = 0; k < 4; k++) A[o + k] += out[q + k]; A[o + 4]++; }; for (let t = 0; t < X.length; t += 3) for (let k = 0; k < 3; k++) { const a = X[t + k]; add(a, a); add(a, X[t + (k + 1) % 3]); add(a, X[t + (k + 2) % 3]); } for (let i = 0; i < n; i++) { const o = id[i] * 5, c2 = A[o + 4]; if (c2) for (let k = 0; k < 4; k++) out[i * 4 + k] = A[o + k] / c2; } } }
  g.setAttribute('lift', new THREE.BufferAttribute(out, 4)); return true; }
const LIFT = sh => { sh.vertexShader = 'attribute vec4 lift; varying vec4 vLift;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLift = lift;');
  sh.fragmentShader = 'varying vec4 vLift;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec3 W3 = vec3(0.3, 0.6, 0.1), T3 = vLift.rgb / max(vLift.a, 0.001); if (vLift.a > 0.02) { float r = dot(diffuseColor.rgb, W3) / max(dot(T3, W3), 0.001); diffuseColor.rgb = mix(diffuseColor.rgb, T3 * (0.62 + 0.38 * smoothstep(0.0, 0.9, r)), vLift.a * (1.0 - smoothstep(0.45, 0.95, r))); } }'); };
const RIGGED = /npc_(anchor|zhao|maestro|ranger|astronaut|chn_uni|chn_student)_|hero_jaspal2/;
function glbTemplate(url, done) {
  const T = _glbT[url] || (_glbT[url] = {g:null, wait:[], mats:null, url}); if (T.g) return done(T);
  T.wait.push(done); if (T.wait.length > 1) return;
  loadGlb(url, g => { let sk = null; g.scene.traverse(m => { if (m.isSkinnedMesh) sk = m; }); if (!sk) { E.modelFail(url); return; }
    if (RIGGED.test(url)) sk.geometry.userData.pivotFixed = sk.geometry.userData.armFixed = true;   /* joints placed by hand and shoulders already solved on these bodies */
    if (!RIGGED.test(url)) headRigid(sk, url); if (/enemy_par_blackbloc/.test(url)) blocArms(sk);
    if (/npc_uni_m/.test(url)) try { kneePivot(sk); } catch (e) { console.error('knee', url, e); }
    shoulderPivot(sk); if (/hero_delhi/.test(url)) sk.geometry.userData.drape = true; armWeights(sk); hipUnbind(sk); shoulderHelpers(sk); if (!RIGGED.test(url)) try { despike(sk); } catch (e) { console.error('spike', url, e); } if (typeof MOVES !== 'undefined') try { MOVES.addFingers(sk); } catch (e) { console.error('fingers', url, e); }
    const map = sk.material.map; if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
      if (typeof isTouch !== 'undefined' && isTouch && (E.phase || {}).npcCast && /models\/npc\//.test(url) && !/journalist/.test(url) && !RIGGED.test(url) && map.image && map.image.width > 512) { const k = document.createElement('canvas'); k.width = k.height = 512; k.getContext('2d').drawImage(map.image, 0, 0, 512, 512); if (map.image.close) map.image.close(); map.image = k; map.needsUpdate = true; } }   // a varied cast on a phone: a quarter of the texture memory each
    // the painted texture carries its own shading: one soft band from the light. Contour: a view-angle ink line drawn in the shader (an inverted hull would show through the open sleeves and folds of scanned meshes)
    let lift = false; if (/jaspal/.test(url)) try { lift = deshade(sk, map); } catch (e) { console.error('lift', e); }
    const ink = sh => { if (lift) LIFT(sh); LENS.shader(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'float inkR = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); gl_FragColor.rgb *= mix(vec3(1.0), ' + (/jaspal/.test(url) ? 'vec3(0.72, 0.62, 0.50)' : 'vec3(0.18)') + ', smoothstep(0.80, 0.93, inkR));\n#include <dithering_fragment>'); };
    T.mats = [1, 0.93, 0.87].map(k => { const m = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), skinning:true, toneMapped:false}); m.color.setScalar(k); m.onBeforeCompile = ink; if (/jaspal/.test(url)) m.customProgramCacheKey = () => 'inkSoft' + (lift ? 'L' : ''); return m; });   // three shades so a crowd of the same model does not look stamped
    sk.geometry.computeBoundingSphere(); sk.geometry.boundingSphere.radius *= 1.35;   // room for raised arms and strides when the crowd is frustum-culled
    T.ink = ink;   // T.mouth is found the first time someone with this model speaks
    T.g = g; const w = T.wait; T.wait = []; w.forEach(f => { try { f(T); } catch (e) { console.error('model', url, e); } }); }, () => E.modelFail(url));
}
// ------------------------------------------------ no two people alike: each member of a varied crowd (P.npcCast) wears the shared model with its own colours.
// The shader tells skin (warm, medium saturation), hair (dark, on the head, away from the face) and clothes apart in the model's texture: skin takes another complexion,
// hair another colour, the top a new dye (plain greys and whites) or a turned hue (coloured cloth), trousers and skirts a smaller change
const VARY_TOP = [[1, 1, 1], [0.78, 0.2, 0.22], [0.2, 0.36, 0.72], [0.18, 0.5, 0.36], [0.95, 0.76, 0.3], [0.5, 0.3, 0.6], [0.92, 0.5, 0.3], [0.32, 0.62, 0.7], [0.93, 0.62, 0.7], [0.5, 0.42, 0.34], [0.86, 0.84, 0.76], [0.28, 0.3, 0.36], [0.62, 0.7, 0.45], [0.55, 0.16, 0.26]];
const VARY_HAIR = [[0.42, 0.26, 0.15], [0.58, 0.36, 0.18], [0.86, 0.66, 0.36], [0.62, 0.24, 0.12], [0.66, 0.64, 0.62], [0.3, 0.2, 0.14], [0.95, 0.8, 0.52]], VARY_DYED = [[0.95, 0.35, 0.6], [0.3, 0.55, 0.95], [0.35, 0.75, 0.5]];
const VARY_SKIN = [[1, 1, 1], [1.04, 1.03, 1.04], [0.9, 0.85, 0.8], [0.78, 0.7, 0.64], [0.64, 0.54, 0.48], [0.52, 0.42, 0.37], [0.42, 0.33, 0.29]];
function randomVary(o = {}) {
  const old = /retiree|grand/.test(o.kind || ''), young = /student|skater|artist|rocker|uni/.test(o.kind || ''), sk = pick(VARY_SKIN);
  return {skin:o.keepSkin ? VARY_SKIN[0] : sk, hair:old || Math.random() < 0.34 ? null : young && Math.random() < 0.1 ? pick(VARY_DYED) : pick(sk[0] < 0.7 ? [VARY_HAIR[0], VARY_HAIR[5]] : VARY_HAIR), top:Math.random() < 0.16 ? null : pick(VARY_TOP), hue:Math.random() * 6.283, white:Math.random() < 0.45, leg:pick([[1, 1, 1], [1, 1, 1], [0.7, 0.72, 0.8], [1.15, 1.08, 0.95], [0.55, 0.55, 0.6], [1.0, 0.86, 0.7], [0.75, 0.9, 0.8]]), h:0.93 + Math.random() * 0.13, w:0.94 + Math.random() * 0.13};
}
// what this body wears, read once per model from its own picture and its joints: which points can only be cloth (never recoloured as skin), which belong to the sleeves, where the top ends
// (jacket hem, or no hem for a dress), whether the top is a plain white or grey one (it takes a dye) or a coloured one (its hue turns, all of it alike)
const HEMS = {npc_chn_crowd_f:0.44, npc_shopkeeper_f:0.53, npc_shopkeeper_m:0.51, npc_del_crowd_m:0.51, npc_del_uni_f:0.48, npc_del_worker_f:0.12, npc_del_worker_m:0.90, npc_lawyer_m:0.79, npc_hou_crowd_m:0.885, npc_del_uni_m:0.83, npc_chn_uni_m:0.86, npc_chn_student_f:0.86, npc_chn_student_m:0.86, npc_chn_engineer_m:0.92, npc_grandparent_m:0.915, npc_del_crowd_f:0.50};   /* long coats, tunics, saris, aprons: where the garment really ends */
function garment(T, sk) {
  if (T.garb) return T.garb; const R = T.garb = {hem:0.86, neutral:false, white:false, ok:false}, g = sk.geometry, uv = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, P = g.attributes.position, map = T.mats[0].map, img = map && map.image, n = P.count, out = new Float32Array(n * 2); g.setAttribute('garb', new THREE.BufferAttribute(out, 2));
  if (!img || !uv || !SI) return R; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; let D; try { const q = c.getContext('2d'); q.drawImage(img, 0, 0, S, S); D = q.getImageData(0, 0, S, S).data; } catch (e) { return R; }
  const nm = sk.skeleton.bones.map(b => b.name), kind = nm.map(b => /^(hips|spine|chest|thigh)/.test(b) ? 1 : /^(clavicle|shoulderhelp)/.test(b) ? 2 : /^upperarm/.test(b) ? 3 : /^forearm/.test(b) ? 4 : /^(hand|fing|thumb)/.test(b) ? 5 : /^(shin|foot|toe)/.test(b) ? 6 : 0), at = (a, i, k) => k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i), J = b => { const i = nm.indexOf(b); return i < 0 ? 1.2 : new THREE.Vector3().setFromMatrixPosition(sk.skeleton.boneInverses[i].clone().invert()).y; }, nk = J('neck'), ch = J('chest'), v = new THREE.Vector3();
  const W = new Float32Array(n * 7), Y = new Float32Array(n), X = new Float32Array(n), C = new Float32Array(n * 3), skn = new Uint8Array(n), acc = Array.from({length:7}, () => [0, 0, 0, 0, 0]);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) W[i * 7 + kind[at(SI, i, k)]] += at(SW, i, k); v.fromBufferAttribute(P, i); Y[i] = v.y; X[i] = Math.abs(v.x); const U = uv.getX(i), Q = uv.getY(i), x = Math.max(0, Math.min(S - 1, Math.floor(U * S))), y = Math.max(0, Math.min(S - 1, Math.floor((map.flipY ? 1 - Q : Q) * S))), o = (y * S + x) * 4, a = D[o] / 255, b = D[o + 1] / 255, d = D[o + 2] / 255, mx = Math.max(a, b, d), mn = Math.min(a, b, d), st = (mx - mn) / Math.max(mx, 0.01), hu = (b - d) / Math.max(mx - mn, 0.01);
    C[i * 3] = a; C[i * 3 + 1] = b; C[i * 3 + 2] = d; skn[i] = a >= b && b + 0.02 >= d && hu > 0.16 && hu < 0.8 && st > 0.2 && st < 0.75 && mx > 0.36 ? 1 : 0; for (let q = 1; q < 7; q++) if (W[i * 7 + q] > 0.6 && !(q === 1 && Y[i] > nk - 0.1)) { const A = acc[q]; A[0] += a; A[1] += b; A[2] += d; A[3] += skn[i]; A[4]++; } }
  const M = acc.map(A => A[4] ? [A[0] / A[4], A[1] / A[4], A[2] / A[4]] : [0, 0, 0]), fr = acc.map(A => A[4] ? A[3] / A[4] : 0), ds = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), cloth = q => fr[q] < 0.1 || (fr[1] > 0.3 && ds(M[q], M[1]) < ds(M[q], M[5])), bare = fr[5] > 0.3 ? 1 : 0, cU = cloth(3), cF = cloth(4), cS = cloth(6);
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < n; i++) { const o = i * 7, collar = sm(nk - 0.13, nk - 0.07, Y[i]) * (1 - sm(0.10, 0.13, X[i])); out[i * 2] = sm(0.3, 0.6, (W[o + 1] + W[o + 2] * (cU ? 1 : 0.5)) * (1 - collar) + (cU ? W[o + 3] : 0) + (cF ? W[o + 4] : 0) + (cS ? W[o + 6] : 0)) - bare * sm(0.35, 0.65, W[o + 5]); out[i * 2 + 1] = sm(0.35, 0.6, W[o + 3] + W[o + 4] + W[o + 2] * 0.6); }
  // the hem: going down from the chest, the first height where the colour of the clothes changes for good
  const at2 = (y0, y1) => { let a = 0, b = 0, d = 0, m = 0; for (let i = 0; i < n; i++) if (Y[i] >= y0 && Y[i] < y1 && W[i * 7 + 1] + W[i * 7 + 6] > 0.6) { a += C[i * 3]; b += C[i * 3 + 1]; d += C[i * 3 + 2]; m++; } return m > 5 ? [a / m, b / m, d / m] : null; }, hipY = J('hips'); let hem = 0.12, best = 0;
  for (const [lo, hi, need] of [[hipY - 0.16, ch - 0.06, 0.085], [0.25, hipY - 0.16, 0.13]]) { best = need; let hit = 0; for (let y = hi; y > lo; y -= 0.01) { const a = at2(y, y + 0.10), b = at2(y - 0.10, y), k = a && b ? ds(a, b) : 0; if (k > best) { best = k; hem = y; hit = 1; } } if (hit) break; }
  let N = 0, H = 0, m = 0; for (let i = 0; i < n; i++) { if (Y[i] < hem || out[i * 2] < 0.6) continue; const a = C[i * 3], b = C[i * 3 + 1], d = C[i * 3 + 2], mx = Math.max(a, b, d), st = (mx - Math.min(a, b, d)) / Math.max(mx, 0.01); m++; if (st < 0.24 || mx < 0.24) { N++; if (a * 0.3 + b * 0.59 + d * 0.11 > 0.6) H++; } }
  const fix = HEMS[String(T.url).split('/').pop().replace('.glb', '')]; if (fix) hem = fix; R.hem = hem; R.neutral = m > 0 && N / m > 0.55; R.white = N > 0 && H / N > 0.4; R.ok = true; R.st = [N / Math.max(1, m), H / Math.max(1, N), ...fr].map(x => +x.toFixed(2)); return R; }
function varyShader(sh, v, T) {
  const Gm = T.garb || {hem:0.86, neutral:true, white:true}, keep = Gm.neutral && Gm.white && v.white; if (/npc_del_worker_m/.test(T.url)) v = Object.assign({}, v, {top:null, skin:null, leg:null});   /* a white shirt that stays white stays white all over */
  const id = String(T.url).split('/').pop().replace('.glb', ''), mo = MOUTH_AT[id], my = mo ? mo[0] : 1.4;
  Object.assign(sh.uniforms, {vSkin:{value:new THREE.Vector3(...(v.skin || [1, 1, 1]))}, vHair:{value:new THREE.Vector4(...(v.hair || [1, 1, 1]), v.hair ? 1 : 0)}, vTop:{value:new THREE.Vector4(...(v.top || [1, 1, 1]), v.top && !keep ? 1 : 0)}, vLeg:{value:new THREE.Vector3(...(v.leg || [1, 1, 1]))}, vHue:{value:v.top ? v.hue : 0}, vNeu:{value:Gm.neutral ? 1 : 0}, vCast:{value:new THREE.Vector4(...(v.cast || [0, 0, 0]), v.cast ? 1 : 0)}, vY:{value:new THREE.Vector3(my - 0.1, my + 0.115, v.cast ? 0.86 : Gm.hem)}});
  sh.vertexShader = 'attribute vec2 garb; varying vec2 vGb; varying vec3 vVp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVp = position; vGb = garb;');
  sh.fragmentShader = 'varying vec2 vGb; varying vec3 vVp; uniform vec3 vSkin; uniform vec4 vHair; uniform vec4 vTop; uniform vec3 vLeg; uniform float vHue; uniform float vNeu; uniform vec4 vCast; uniform vec3 vY;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if (vUv.x < 3.5) { vec3 q = sqrt(max(diffuseColor.rgb, 0.0)); float mx = max(q.r, max(q.g, q.b)), mn = min(q.r, min(q.g, q.b)), st = (mx - mn) / max(mx, 0.01), hu = (q.g - q.b) / max(mx - mn, 0.01), lu = dot(q, vec3(0.3, 0.59, 0.11));
      float headA = smoothstep(vY.x - 0.01, vY.x + 0.02, vVp.y) * (1.0 - smoothstep(0.0, 0.03, abs(vVp.x) - mix(0.04, 0.2, smoothstep(vY.x + 0.035, vY.x + 0.075, vVp.y)))), face = smoothstep(0.045, 0.07, vVp.z) * (1.0 - smoothstep(vY.y - 0.012, vY.y + 0.012, vVp.y)), fa = headA * (1.0 - smoothstep(vY.y - 0.03, vY.y, vVp.y));
      float fcz = step(1.5, vUv.x), skin = step(q.g, q.r) * step(q.b, q.g + 0.02 + 0.06 * fcz) * smoothstep(0.12 - 0.22 * fcz, 0.24 - 0.26 * fcz, hu) * (1.0 - smoothstep(0.72, 0.84, hu)) * smoothstep(mix(0.17, 0.05, fa), mix(0.25, 0.11, fa), st) * (1.0 - smoothstep(0.7, 0.78, st)) * smoothstep(0.3, 0.42, mx) * (1.0 - max(vGb.x, 0.0) * (1.0 - fcz)); skin = max(skin, max(-vGb.x, fa * step(q.b, q.r) * smoothstep(0.36, 0.48, lu) * smoothstep(0.05, 0.11, st)));
      float hair = headA * (1.0 - face) * (1.0 - skin) * (1.0 - smoothstep(0.36, 0.5, lu)) * vHair.w;
      float arms = vGb.y, up = max(smoothstep(vY.z - 0.015, vY.z + 0.015, vVp.y), arms) * (1.0 - headA), lo = (1.0 - up) * (1.0 - headA) * smoothstep(0.12, 0.16, vVp.y);
      vec3 c = q; float ch = cos(vHue), shh = sin(vHue); vec3 k = vec3(0.57735); vec3 rotd = clamp(c * ch + cross(k, c) * shh + k * dot(k, c) * (1.0 - ch), 0.0, 1.0);
      float neutral = 1.0 - smoothstep(0.34, 0.5, st) * smoothstep(0.22, 0.4, mx); vec3 dye = vTop.rgb * (lu * 0.92 + 0.1) * mix(1.0, 1.25, 1.0 - smoothstep(0.2, 0.5, lu)); vec3 topC = vNeu > 0.5 ? mix(c, dye, neutral) : rotd;   /* one treatment for the whole garment: no patches */
      c = mix(c, topC, up * vTop.w * (1.0 - skin)); c = mix(c, clamp(c * vLeg, 0.0, 1.0), lo * (1.0 - skin)); c = mix(c, vHair.rgb * (lu * 1.7 + 0.12), hair); c = mix(c, c * mix(vec3(1.0), vSkin, smoothstep(0.12, 0.36, mx)), skin);
      if (vCast.w > 0.5) { float cl = (1.0 - skin) * (1.0 - headA), fold = 0.78 + 0.34 * smoothstep(0.08, 0.7, lu); c = mix(c, vCast.rgb * fold, cl * up); c = mix(c, vec3(0.93, 0.92, 0.88) * (0.8 + 0.22 * smoothstep(0.05, 0.6, lu)), cl * lo);   /* castellers: coloured shirt, white trousers, black sash wound round the waist */
        float sash = smoothstep(vY.z + 0.0, vY.z + 0.012, vVp.y) * (1.0 - smoothstep(vY.z + 0.17, vY.z + 0.182, vVp.y)) * (1.0 - smoothstep(0.17, 0.19, abs(vVp.x))); c = mix(c, vec3(0.11, 0.1, 0.13) * (0.8 + 0.5 * step(0.5, fract(vVp.y * 24.0 + vVp.x * 1.5))), sash); }
      diffuseColor.rgb = c * c; ${window.DBGV ? 'diffuseColor.rgb = vec3(skin, headA, fa);' : ''} }`);
}
// a living statue: the whole figure in one metallic paint, the model's own shading kept in the folds
function paintMat(T, col) { const m = new THREE.MeshStandardMaterial({map:T.mats[0].map, skinning:true, roughness:0.36, metalness:0.55, toneMapped:false}), k = new THREE.Color(col); if (typeof KIT !== 'undefined' && KIT.env) { const ev = KIT.env(); if (ev) { m.envMap = ev; m.envMapIntensity = 0.8; } }
  m.onBeforeCompile = sh => { sh.uniforms.pnt = {value:k}; sh.fragmentShader = 'uniform vec3 pnt;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float pl = dot(sqrt(max(diffuseColor.rgb, 0.0)), vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = pnt * (0.55 + 0.75 * pl);'); }; m.customProgramCacheKey = () => 'npcPaint'; return m; }
function varyMat(T, v, sk) { try { garment(T, sk); } catch (e) { console.error('garment', T.url, e); } const m = T.mats[0].clone(); m.onBeforeCompile = sh => { T.ink(sh); varyShader(sh, v, T); }; m.customProgramCacheKey = () => 'npcVary6'; return m; }
// a prop held in a procedural hand moves to the model's hand bone (rest offset undone so it sits like on the procedural rig)
function adoptProp(c, o, i) { const G = c.glb, hb = G.B['hand_' + (i ? 'p' : 'n')], inv = G.Rafi[i]; hb.add(o); o.userData.heldProp = 1; o.position.applyQuaternion(inv); o.quaternion.premultiply(inv); o.traverse(m => { if (m.isMesh) m.visible = true; }); }
// NPC models: models/npc/<id>.glb listed in NPC_MODELS (models/npc/index.js). Lookup: explicit o.npc, then by outfit kind and sex (the map's cast P.npcRegion before the shared one)
const NPC_ALIAS = {owner:'shopkeeper', grandpa:'grandparent', grandma:'grandparent'};
function npcModelUrl(o) {
  const have = window.NPC_MODELS || {}, P = E.phase || {}, g = o.female ? 'f' : 'm', reg = P.npcRegion, ids = [];
  if (o.glb) return null;
  if (P.npcCast && !o.npc && o.kind) { const id = P.npcCast(o); if (id && have[id]) return 'models/npc/' + id + '.glb'; }   // a map with its own varied casting
  if (!o.npc && o.kind === 'uni' && /^(gva|hou|bcn)$/.test(reg || '') && !(typeof isTouch !== 'undefined' && isTouch) && Math.random() < 0.35) ids.push('npc_chn_uni_' + g);   // exchange students on the campuses of Geneva, Houston and Barcelona
  if (o.npc) ids.push(o.npc + '_' + g, o.npc);
  else if (o.kind) { const k = NPC_ALIAS[o.kind] || o.kind; const gen = !reg || P.npcGeneric !== false; if (reg) ids.push(`npc_${reg}_${k}_${g}`, `npc_${reg}_${k}`); if (gen) ids.push(`npc_${k}_${g}`); if (k !== 'bather') { if (reg) ids.push(`npc_${reg}_crowd_${g}`); if (gen) ids.push(`npc_crowd_${g}`); } }   // own kind first (map, then shared), then the map's crowd, then the shared crowd: a street never mixes the two styles
  for (const id of ids) { const n = have[id]; if (n) return 'models/npc/' + id + (n > 1 ? '_' + (o.variant ? (o.variant - 1) % n + 1 : 1 + (Math.random() * n | 0)) : '') + '.glb'; }   // o.variant picks a given variant (1…n), else one at random   // n > 1: variants id_1 … id_n
  // a kind this map has no body for (or a list of models that did not arrive): the people of the shared cast
  if (!npcModelUrl.told) npcModelUrl.told = {}; const kk = (o.npc || o.kind || '?') + '_' + g; if (!npcModelUrl.told[kk]) { npcModelUrl.told[kk] = 1; console.warn('cast', kk); }
  return 'models/npc/npc_' + ({business:1, student:1, uni:1, worker:1, teacher:1, retiree:1, rocker:1, artist:1, geek:1, lawyer:1, engineer:1, shopkeeper:1, skater:1, cowboy:1}[o.kind] ? o.kind : /grand/.test(o.kind || '') ? 'grandparent' : /worker|ranger|mason/.test(o.npc || '') ? 'worker' : 'crowd') + '_' + g + '.glb';
}
function attachGlb(c, url, npc) {
  if (!THREE.GLTFLoader) return;
  if (!PEND.has(c)) PEND.set(c, {t:performance.now(), url});
  glbTemplate(url, T => { PEND.delete(c);
    if (npc && !THREE.SkeletonUtils) return;
    const scn = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(T.g.scene) : T.g.scene;
    let sk = null; scn.traverse(m => { if (m.isSkinnedMesh) sk = m; }); driveHelpers(sk);
    sk.material = npc && c.vary ? varyMat(T, c.vary, sk) : T.mats[npc ? c.tint || 0 : 0]; c.glbSk = sk; sk.who = c; c.glbT = T; { const LD = window.LEADS && LEADS[String(T.url).split('/').pop().replace('.glb', '')]; if (LD && !c.movePool) c.movePool = LD; } c.glbMat = sk.material; sk.castShadow = true; sk.receiveShadow = false; sk.frustumCulled = !!npc;
    const B = {}; sk.skeleton.bones.forEach(b => { B[b.name] = b; }); scn.updateMatrixWorld(true);
    const wp = n => B[n].getWorldPosition(new THREE.Vector3());
    const r0 = (a, b, spread = 0) => { const d = wp(b).sub(wp(a)).normalize(); return new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(Math.sign(d.x) * spread, -1, 0).normalize()); }; // arms rest slightly away from the body
    const G = {B, hipsRest:B.hips.position.clone(), hipH:wp('hips').y, Lt:wp('shin_n').distanceTo(wp('thigh_n')), Ls:wp('foot_n').distanceTo(wp('shin_n')), Ra:[], Rai:[], Raf:[], Rafi:[], Rl:[], Rli:[], Rs:[], Rsi:[], cur:{}, t:0};
    G.handDir = ['n', 'p'].map(t => wp('hand_' + t).sub(wp('forearm_' + t)).normalize());   // rest direction of the hands (model space)
    // palm normal of each hand at rest (smallest axis of the vertices skinned to the hand bone): used to turn the arm so the palms face the thighs, not the front
    const GC = (a, k, j) => j === 0 ? a.getX(k) : j === 1 ? a.getY(k) : j === 2 ? a.getZ(k) : a.getW(k);
    const palmN = (t) => { const cache = (T.palm = T.palm || {}); if (cache[t] !== undefined) return cache[t];
      const bi = sk.skeleton.bones.indexOf(B['hand_' + t]), hset = typeof MOVES !== 'undefined' ? MOVES.handIdx(sk, t) : new Set([bi]), pos = sk.geometry.attributes.position, si = sk.geometry.attributes.skinIndex, sw = sk.geometry.attributes.skinWeight, P = [], v = new THREE.Vector3();
      if (bi >= 0 && si && sw) for (let k = 0; k < pos.count; k++) { let w = 0; for (let j = 0; j < 4; j++) if (hset.has(GC(si, k, j))) w += GC(sw, k, j); if (w > 0.5) P.push(v.fromBufferAttribute(pos, k).applyMatrix4(sk.matrixWorld).clone()); }
      if (P.length < 12) return cache[t] = null;
      const m = new THREE.Vector3(); P.forEach(p => m.add(p)); m.multiplyScalar(1 / P.length); const C = [0, 0, 0, 0, 0, 0];
      P.forEach(p => { const x = p.x - m.x, y = p.y - m.y, z = p.z - m.z; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; });
      const mul = (a) => new THREE.Vector3(C[0] * a.x + C[1] * a.y + C[2] * a.z, C[1] * a.x + C[3] * a.y + C[4] * a.z, C[2] * a.x + C[4] * a.y + C[5] * a.z);
      let e1 = new THREE.Vector3(1, 0.3, 0.2).normalize(); for (let k = 0; k < 40; k++) e1 = mul(e1).normalize();
      let e2 = new THREE.Vector3(0.2, 1, 0.3); for (let k = 0; k < 40; k++) { e2 = mul(e2); e2.addScaledVector(e1, -e2.dot(e1)).normalize(); }
      return cache[t] = new THREE.Vector3().crossVectors(e1, e2).normalize(); };
    const palmTwist = (t, rf) => { const n = palmN(t); if (!n) return 0; const q = n.clone().applyQuaternion(rf); if (Math.hypot(q.x, q.z) < 0.35) return 0;
      let ph = Math.atan2(q.z, q.x); if (ph > Math.PI / 2) ph -= Math.PI; if (ph < -Math.PI / 2) ph += Math.PI; return clamp(-ph, -1.3, 1.3); };
    // rest pose fitted to this body (once per model): the arms hang just clear of the torso, hips and thighs — never through a wide jacket, never sticking out —
    // with the upper arm a little forward and a relaxed elbow, so the hands rest beside the thighs instead of behind them
    const armFit = (t) => { const cache = (T.armFit = T.armFit || {}); if (cache[t] !== undefined) return cache[t];
      const bones = sk.skeleton.bones, pos = sk.geometry.attributes.position, si = sk.geometry.attributes.skinIndex, sw = sk.geometry.attributes.skinWeight; if (!si || !sw) return cache[t] = null;
      const idx = n => bones.indexOf(B[n]), torsoB = new Set(['hips', 'spine', 'chest', 'thigh_n', 'thigh_p'].map(idx).filter(i => i >= 0)), uaI = idx('upperarm_' + t), faI = idx('forearm_' + t), hdI = idx('hand_' + t), hset = typeof MOVES !== 'undefined' ? MOVES.handIdx(sk, t) : new Set([hdI]);
      const torso = [], ua = [], fa = [], v = new THREE.Vector3();
      for (let k = 0; k < pos.count; k++) { let bi = -1, bw = 0; for (let j = 0; j < 4; j++) { const w = GC(sw, k, j); if (w > bw) { bw = w; bi = GC(si, k, j); } }
        if (torsoB.has(bi)) { v.fromBufferAttribute(pos, k).applyMatrix4(sk.matrixWorld); torso.push(v.x, v.y, v.z); } else if (bi === uaI || bi === faI || hset.has(bi)) { v.fromBufferAttribute(pos, k).applyMatrix4(sk.matrixWorld); (bi === uaI ? ua : fa).push(v.clone()); } }
      if (torso.length < 300 || ua.length < 20 || fa.length < 20) return cache[t] = null;
      const S = wp('upperarm_' + t), Eb = wp('forearm_' + t), Hb = wp('hand_' + t), La = S.distanceTo(Eb), Lf = Eb.distanceTo(Hb);
      const rad = (P, a, b) => { const d = b.clone().sub(a).normalize(), r = P.map(p => { const q = p.clone().sub(a); return q.addScaledVector(d, -q.dot(d)).length(); }).sort((x, y) => x - y); return r[Math.floor(r.length * 0.7)]; };
      const rA = Math.min(0.075, rad(ua, S, Eb)), rF = Math.min(0.06, rad(fa, Eb, Hb)), side = Math.sign(S.x) || 1;
      const need = (p, r) => { let m = -1; for (let k = 0; k < torso.length; k += 3) { if (Math.abs(torso[k + 1] - p.y) > 0.035 || Math.abs(torso[k + 2] - p.z) > r + 0.05) continue; const x = torso[k] * side; if (x > m) m = x; } return m < 0 ? -1 : m + r + 0.012; };
      const FZ = 0.07, BEND = 0.2, AS0 = window.ARM_TEST || {}, CAP = AS0.cap ?? 0.19;
      const dirs = (a) => ({a, du:new THREE.Vector3(side * Math.sin(a), -Math.cos(a), FZ).normalize(), df:new THREE.Vector3(side * Math.sin(a + 0.02), -Math.cos(BEND), Math.sin(BEND) + FZ).normalize()});
      // only the forearm and the hand are tested: they must pass beside the hips and thighs (the upper arm's clearance at the armpit is the pivot's job, not the angle's)
      let best = null; for (let a = 0.02; a <= CAP; a += 0.005) { const d = dirs(a), el = S.clone().addScaledVector(d.du, La); let ok = true;
        for (const u of [0.35, 0.6, 0.85, 1.1]) { const p = el.clone().addScaledVector(d.df, Lf * u); if (p.x * side < need(p, rF)) { ok = false; break; } }
        if (ok) { best = d; break; } }
      best = best || dirs(CAP); best.mk = dirs;
      return cache[t] = best; };
    const rTo = (a, b, dir) => new THREE.Quaternion().setFromUnitVectors(wp(b).sub(wp(a)).normalize(), dir);
    G.armFitA = [];
    for (const t of ['n', 'p']) { const AS = window.ARM_TEST || {}, twq = (q, ang) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, -1, 0), ang).multiply(q), fit = npc && AS.fit !== false && armFit('n') && armFit('p') ? armFit(t).mk(Math.max(armFit('n').a, armFit('p').a)) : null, ra0 = fit ? rTo('upperarm_' + t, 'forearm_' + t, fit.du) : r0('upperarm_' + t, 'forearm_' + t, npc ? (AS.npc ?? 0.02) : (AS.hero ?? c.armSpread ?? 0.2)), rf0 = fit ? rTo('forearm_' + t, 'hand_' + t, fit.df) : npc && AS.fore !== false ? r0('forearm_' + t, 'hand_' + t, AS.npcFore ?? 0.02) : ra0, tw = AS.tw !== undefined ? (t === 'n' ? -1 : 1) * AS.tw : (npc ? AS.auto !== false : AS.hauto === true) ? palmTwist(t, rf0) * (AS.k ?? 1) : 0, ra = twq(ra0, tw * (AS.fo === false ? 1 : (AS.split ?? 0))), rf = twq(rf0, tw),   /* the palm turns in the forearm (pronation), not at the shoulder: a twisted upper arm would make the elbow bend sideways */ lk = npc ? (() => { const d = wp('foot_' + t).sub(wp('thigh_' + t)); return Math.max(0, Math.abs(d.x) / Math.max(0.1, -d.y) - (AS.legKeep ?? 0.27)); })() : 0, rl = r0('thigh_' + t, 'shin_' + t, lk), rs = npc ? r0('shin_' + t, 'foot_' + t, lk) : rl;   /* a model built with its feet far apart keeps part of that stance: pulling such a leg all the way in pinches the crotch and bows the knees */ G.armFitA.push(fit ? +fit.a.toFixed(3) : null); G.Ra.push(ra); G.Rai.push(ra.clone().invert()); G.Raf.push(rf); G.Rafi.push(rf.clone().invert()); G.Rl.push(rl); G.Rli.push(rl.clone().invert()); G.Rs.push(rs); G.Rsi.push(rs.clone().invert());   /* the shin has its own rest: a model built with bent knees stands straight */ }
    if (npc) {   // a crowd member: the procedural body hides, the props in its hands go to the model's hands; placards and flags on the root stay where they are
      const props = []; c.wrists.forEach((w, i) => w.children.forEach(o => { if (!c.handBase[i].has(o) && !o.userData.merged) props.push([o, i]); }));
      c.body.traverse(m => { if (m.isMesh && !m.userData.instr) m.visible = false; });
      if (c.opts.paint !== undefined) sk.material = c.glbMat = paintMat(T, c.opts.paint); c.root.add(scn); c.glb = G; c.glbNpc = true; restOutOfView(c); c.glbScene = scn; scn.visible = c.body.visible;
      /* a laptop, a tablet or books are really held: on the forearm, the hand under them (BAND.boardIK), instead of hanging from the wrist */
      const xs = c.opts.extras || [], carry = xs.includes('laptop') ? (/engineer/.test(c.opts.npc || c.opts.kind || '') ? 'tablet' : 'laptop') : xs.includes('books') ? 'books' : xs.includes('bible') ? 'bible' : null;
      if (carry && typeof BAND !== 'undefined' && BAND.giveCarry && sk.geometry.userData.fingers && sk.geometry.userData.fingers.n && c.opts.paint === undefined) { for (let q = props.length - 1; q >= 0; q--) if (props[q][1] === 0) { props[q][0].visible = false; props.splice(q, 1); } if (!c.board) BAND.giveCarry(c, carry, 0); }
      props.forEach(([o, i]) => adoptProp(c, o, i));
      c.detail = []; c.mid = []; c.casters = [sk]; sk.castShadow = c.lodShadow !== false; syncGlb(c, 1); return;
    }
    const keep = new Set(); const tg = Object.values(c.tools || {}); tg.forEach(t => t.traverse(o => keep.add(o)));
    c.root.traverse(m => { if (m.isMesh && !keep.has(m)) m.visible = false; }); c.detail = []; c.mid = []; c.casters = [];
    tg.forEach(t => { if (t.userData.mate) t.userData.mate.traverse(o => keep.add(o)); });
    // the backpack the tools come out of, fitted to this body: sized to the shoulders, resting on the back, tilted with it, shoulder straps over the collarbones
    if (!c.opts.noPack) fitPack(c, sk, B, wp);
    c.root.add(scn); c.glb = G; glbAdoptTools(c); syncGlb(c, 1);
    // the stylised hero has short legs for an adult bike: his bikes are a 20-inch frame so the feet really reach the pedals
    if (E.player && E.player.c === c) { E.riderScale = Math.max(0.7, Math.min(1, 0.76 * (G.Lt + G.Ls) / 0.626)); (E.vehicles || []).forEach(v => { if (v.mode === 'ride' && v.g) v.g.scale.setScalar(E.riderScale); }); }
  });
}
// the procedural rig is the "intent"; the model layer adds what a real body does on top of it:
// pelvis counter-rotation and hip drop, spine split over two joints with breathing, neck/head split with gaze stabilisation,
// clavicles that lift with the arms, toes that bend at push-off, and spring smoothing per joint (limbs crisp, spine/head soft = follow-through)
function syncGlb(c, snap) {
  const G = c.glb, B = G.B, dt = Math.min(0.05, c.dt || 0.016), spd = c.spd || 0, mode = c.mode;
  const moving = spd > 0.15, w = Math.min(1.5, c.gait !== undefined ? c.gait : spd / 4.6), run = Math.max(0, Math.min(1, (spd - 5) / 3)), ph = c.phase, sn = Math.sin(ph);
  const loco = moving && (mode === 'walk' || mode === 'idle' || mode === 'run' || mode === 'hold' || mode === 'megaphone' || mode === 'phone' || mode === 'film');
  const T = (name, q, rate) => { const cur = G.cur[name] || (G.cur[name] = q.clone()); if (snap) cur.copy(q); else cur.slerp(q, 1 - Math.exp(-dt * rate)); B[name].quaternion.copy(cur); };
  const acting = typeof MOVES !== 'undefined' && MOVES.begin(c, snap); if (acting) MOVES.pose(c, dt); else {   // js/moves.js plays the standing moves and the walks; what follows is for everything else (driving, sport, jumps, held poses)
  // torso
  _e.setFromQuaternion(c.upper.quaternion, 'YXZ'); const lean = _e.x, twist = _e.y, roll = _e.z;
  const pyaw = loco ? -twist * 0.9 : 0, pdrop = loco ? sn * 0.055 * Math.min(1, w) * (1 - run * 0.4) : 0;
  _qa.copy(c.body.quaternion).multiply(_qb.setFromEuler(_e.set(0, pyaw, pdrop, 'YXZ'))); T('hips', _qa, 30);
  const tw = twist - pyaw, breath = Math.sin(c.t * 1.7) * (moving ? 0.006 : 0.016);
  T('spine', _qa.setFromEuler(_e.set(lean * 0.45, tw * 0.4, roll * 0.5 - pdrop * 0.6, 'YXZ')), 18);
  T('chest', _qa.setFromEuler(_e.set(lean * 0.55 + breath, tw * 0.6, roll * 0.5 - pdrop * 0.4, 'YXZ')), 16);
  _e.setFromQuaternion(c.head.quaternion, 'YXZ'); const hx = _e.x, hy = _e.y, hz = _e.z;
  const stab = loco ? -lean * 0.35 : 0, bob = loco ? Math.cos(ph * 2) * 0.025 * w : 0;
  T('neck', _qa.setFromEuler(_e.set(hx * 0.35 + stab * 0.5, hy * 0.4, hz * 0.4, 'YXZ')), 12);
  T('head', _qa.setFromEuler(_e.set(hx * 0.65 + stab * 0.5 + bob, hy * 0.6, hz * 0.6 + pdrop * 0.5, 'YXZ')), 10);
  // limbs
  for (let i = 0; i < 2; i++) { const t = i ? 'p' : 'n', sg = i ? 1 : -1;
    const ax = c.arms[i].rotation.x, raise = Math.max(0, Math.min(2.6, -ax - 0.5)), clavE = sg * raise * ((window.ARM_TEST || {}).clav ?? 0.11), clavP = -sg * Math.max(0, Math.min(1, -ax)) * 0.07;
    const qc = _qb.setFromEuler(_e.set(0, clavP, clavE, 'YXZ')); T('clavicle_' + t, qc, 12);
    _qa.copy(qc).invert().multiply(c.arms[i].quaternion).multiply(G.Ra[i]); T('upperarm_' + t, _qa, 34);
    T('forearm_' + t, _qa.copy(G.Rai[i]).multiply(c.elbows[i].quaternion).multiply(G.Raf[i]), 34);
    T('hand_' + t, _qa.copy(G.Rafi[i]).multiply(c.wrists[i].quaternion).multiply(G.Raf[i]).multiply(_qb.setFromEuler(_e.set(loco ? -0.12 - run * 0.25 : -0.08, 0, 0))), 22);
    _qa.copy(_qb.setFromEuler(_e.set(0, -pyaw, -pdrop, 'YXZ'))).multiply(c.legs[i].quaternion).multiply(G.Rl[i]); T('thigh_' + t, _qa, 40); // legs keep their direction while the pelvis turns
    T('shin_' + t, _qa.copy(G.Rli[i]).multiply(c.knees[i].quaternion).multiply(G.Rs[i]), 40);
    T('foot_' + t, _qa.copy(G.Rsi[i]).multiply(c.ankles[i].quaternion).multiply(G.Rl[i]), 40);
    const push = loco ? Math.max(0, Math.min(0.75, c.legs[i].rotation.x)) * 1.15 : 0;
    T('toe_' + t, _qa.setFromEuler(_e.set(-push, 0, 0)), 30); }
  // hips height: model legs are shorter than the procedural ones, so contact is solved again with the model's own leg lengths
  const by = c.body.position.y, L = G.Lt + G.Ls; let dy;
  if (['drive', 'ride', 'scooter'].includes(mode) || (mode === 'pose' && c.pose && c.pose.seat)) dy = by + (0.93 - G.hipH);
  else if (['enter', 'jump', 'slide', 'getup', 'dive', 'gkGetup', 'gkGetupBall', 'statue', 'pose'].includes(mode)) dy = by * L / 0.915;
  else { let rm = 0, rp = 0; for (let i = 0; i < 2; i++) { const a = c.legs[i].rotation.x, b = a + c.knees[i].rotation.x; rm = Math.max(rm, G.Lt * Math.cos(a) + G.Ls * Math.cos(b)); rp = Math.max(rp, 0.44 * Math.cos(a) + 0.475 * Math.cos(b)); }
    dy = rm - L + (by - (rp - 0.905)); }
  const sx = loco ? -sn * 0.018 * Math.min(1, w) : 0;
  B.hips.position.set(G.hipsRest.x + c.body.position.x + sx, G.hipsRest.y + dy, G.hipsRest.z + c.body.position.z);
  if (typeof MOVES !== 'undefined') for (let i = 0; i < 2; i++) MOVES.curl(c, i, c.mvH && c.mvH[i] ? 0.7 : ['ride', 'scooter', 'drive', 'aim', 'violin', 'megaphone', 'drum'].includes(mode) ? 0.75 : mode[0] === 'g' && mode[1] === 'k' ? 0.12 : 0.3); }
  if (typeof MOVES !== 'undefined') MOVES.finish(c, dt);
  if (mode === 'scooter' && c.scoot) scootIK(c, G, B);
  if (mode === 'drive' && c.barPts) { /* he leans over the handlebar: the arms of this body are short for it */ B.hips.position.z += 0.05; B.spine.quaternion.multiply(_qb.setFromEuler(_e.set(0.13, 0, 0))); B.chest.quaternion.multiply(_qb); B.neck.quaternion.multiply(_qb.setFromEuler(_e.set(-0.12, 0, 0))); B.head.quaternion.multiply(_qb); c.root.updateMatrixWorld(true); c.root.getWorldQuaternion(_ik.qr); _ik.s = B.hips.getWorldScale(_ik.r).y; for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1; _ikT.set(sg * 0.0, 0.05, -0.085).applyQuaternion(_ik.qr).add(c.barPts[i]); _ikP.set(sg * 0.8, -0.75, -0.25).applyQuaternion(_ik.qr).normalize(); armIK(G, B, i, _ikT, _ikP); MOVES.curl(c, i, 0.85); } }
  if (c.tools && c.tools.violin && c.tools.violin.userData.mate) {   // violin: up to the chin while playing, back to the hand before it goes into the backpack
    c.vioW = Math.max(0, Math.min(1, (c.vioW || 0) + (mode === 'violin' ? dt * 2.6 : -dt * 3.2)));
    if (c.vioW > 0 || c.tools.violin.userData.mate.visible) violinIK(c, G, B, c.vioW); }
  if (mode === 'ride' && c.pedalPts) { if (c.seatPt) { c.root.updateMatrixWorld(true); _ik.v.copy(c.seatPt); c.root.worldToLocal(_ik.v); B.hips.position.set(_ik.v.x, _ik.v.y + 0.02, _ik.v.z + 0.045); } // sit on the saddle
    const lq = _qb.setFromEuler(_e.set(0.24, 0, 0)); B.spine.quaternion.multiply(lq); B.chest.quaternion.multiply(lq);   // lean over the bars so the hands reach the grips
    B.neck.quaternion.multiply(_qb.setFromEuler(_e.set(-0.22, 0, 0))); B.head.quaternion.multiply(_qb.setFromEuler(_e.set(-0.2, 0, 0)));   // eyes stay on the road
    pedalIK(c, G, B); }
  if (c.mic && typeof BAND !== 'undefined') BAND.micIK(c, G, B);
  if (c.board && typeof BAND !== 'undefined') BAND.boardIK(c, G, B);
  if (c.radio && typeof BAND !== 'undefined') BAND.radioIK(c, G, B, dt);
  if (c.mask && c.mask.M) MASK.fit(c);
  if (c.hold) c.hold(c, dt);   // a tool carried in both hands places itself and brings the hands to it (js/arson.js)
  if (c.band && typeof BAND !== 'undefined') BAND.ik(c, G, B);   // a fanfare instrument held in both hands (js/band.js)
}
// procedural rig on a bike: hip and knee angles solved every frame from the real pedal positions (no smoothing lag)
function rideLegsIK(c) {
  const I = _ik, Lt = 0.44, Ls = 0.43; c.root.updateMatrixWorld(true);
  for (let i = 0; i < 2; i++) { const lg = c.legs[i], par = lg.parent;
    I.H.copy(lg.position); I.T.copy(c.pedalPts[i]); par.worldToLocal(I.T); I.T.y += 0.07; I.T.z -= 0.03;   // ankle just above and behind the pedal axle
    const dy = I.T.y - I.H.y, dz = I.T.z - I.H.z; let D = Math.hypot(dy, dz); D = Math.max(Math.abs(Lt - Ls) + 1e-3, Math.min(Lt + Ls - 1e-3, D));
    const phi = Math.atan2(-dz, -dy), al = Math.acos((Lt * Lt + D * D - Ls * Ls) / (2 * Lt * D)), be = Math.acos((Ls * Ls + D * D - Lt * Lt) / (2 * Ls * D));
    lg.rotation.x = phi - al; c.knees[i].rotation.x = al + be;   // knee bends forward over the pedal
    if (c.ankles) c.ankles[i].rotation.x = -(phi + be) * 0.85; }
}
// two-bone IK: each foot rides its pedal platform; the knee bends forward over the pedal, the sole stays level with the bike
const _ik = {H:new THREE.Vector3(), T:new THREE.Vector3(), K:new THREE.Vector3(), d:new THREE.Vector3(), pole:new THREE.Vector3(), qp:new THREE.Quaternion(), qr:new THREE.Quaternion(), v:new THREE.Vector3(), r:new THREE.Vector3()};
// two-bone IK helpers (world space): leg i to an ankle target with a knee pole, foot oriented by quaternion fq; arm i to a hand target with an elbow pole, blended by w
function legIK(G, B, i, T, pole, fq) {
  const I = _ik, t = i ? 'p' : 'n', th = B['thigh_' + t], sh = B['shin_' + t], ft = B['foot_' + t];
  th.getWorldPosition(I.H); const Lt = G.Lt * I.s, Ls = G.Ls * I.s; I.d.subVectors(T, I.H); let d = I.d.length(); d = Math.max(Math.abs(Lt - Ls) + 1e-3, Math.min(Lt + Ls - 1e-3, d)); I.d.normalize();
  const a = (Lt * Lt - Ls * Ls + d * d) / (2 * d), h = Math.sqrt(Math.max(0, Lt * Lt - a * a));
  I.v.copy(pole).addScaledVector(I.d, -pole.dot(I.d)).normalize();
  I.K.copy(I.H).addScaledVector(I.d, a).addScaledVector(I.v, h); I.T.copy(I.H).addScaledVector(I.d, d);
  th.parent.getWorldQuaternion(I.qp); I.v.subVectors(I.K, I.H).applyQuaternion(I.qp.invert()).normalize(); th.quaternion.setFromUnitVectors(I.r.copy(sh.position).normalize(), I.v); th.updateMatrixWorld(true);   // thigh: rest direction onto hip->knee
  th.getWorldQuaternion(I.qp); I.v.subVectors(I.T, I.K).applyQuaternion(I.qp.invert()).normalize(); sh.quaternion.setFromUnitVectors(I.r.copy(ft.position).normalize(), I.v); sh.updateMatrixWorld(true);
  sh.getWorldQuaternion(I.qp); ft.quaternion.copy(I.qp.invert()).multiply(fq); ft.updateMatrixWorld(true);
  for (const b of [th, sh, ft]) G.cur[b.name] && G.cur[b.name].copy(b.quaternion);
}
const _aq = [new THREE.Quaternion(), new THREE.Quaternion()];
function armIK(G, B, i, T, pole, w = 1) {
  if (w <= 0.001) return; const I = _ik, t = i ? 'p' : 'n', ua = B['upperarm_' + t], fa = B['forearm_' + t], hd = B['hand_' + t];
  _aq[0].copy(ua.quaternion); _aq[1].copy(fa.quaternion); ua.getWorldPosition(I.H);
  const L1 = fa.position.length() * I.s, L2 = hd.position.length() * I.s; I.d.subVectors(T, I.H); let d = I.d.length(); d = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min(L1 + L2 - 1e-3, d)); I.d.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  I.v.copy(pole).addScaledVector(I.d, -pole.dot(I.d)).normalize(); I.K.copy(I.H).addScaledVector(I.d, a).addScaledVector(I.v, h); I.T.copy(I.H).addScaledVector(I.d, d);
  ua.parent.getWorldQuaternion(I.qp); I.v.subVectors(I.K, I.H).applyQuaternion(I.qp.invert()).normalize(); ua.quaternion.setFromUnitVectors(I.r.copy(fa.position).normalize(), I.v); if (w < 1) ua.quaternion.slerp(_aq[0], 1 - w); ua.updateMatrixWorld(true);
  ua.getWorldQuaternion(I.qp); I.v.subVectors(I.T, I.K).applyQuaternion(I.qp.invert()).normalize(); fa.quaternion.setFromUnitVectors(I.r.copy(hd.position).normalize(), I.v); if (w < 1) fa.quaternion.slerp(_aq[1], 1 - w); fa.updateMatrixWorld(true);
  for (const b of [ua, fa]) G.cur[b.name] && G.cur[b.name].copy(b.quaternion);
}
const _ikT = new THREE.Vector3(), _ikP = new THREE.Vector3();
// pulling a wheeled case: the hand hangs a little behind the hip with the elbow soft, and the case leans back on its two rear wheels with its
// telescopic handle in that hand. bag: a case built standing on its wheels, handle side towards local -z, grip at local (0, gy, -0.1). side 0 = right hand
const _dc = {S:new THREE.Vector3(), f:new THREE.Vector3(), r:new THREE.Vector3(), T:new THREE.Vector3(), g:new THREE.Vector3(), v:new THREE.Vector3(), q:new THREE.Quaternion(), e:new THREE.Euler()};
function dragCase(c, bag, side, gy) {
  if (!c || !c.glb || !c.glb.B || !bag) return false; const G = c.glb, B = G.B, t = side ? 'p' : 'n', ua = B['upperarm_' + t], fa = B['forearm_' + t], hd = B['hand_' + t]; if (!ua || !fa || !hd || !B.hips) return false;
  const I = _ik, D = _dc; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y; c.root.getWorldQuaternion(D.q);
  D.f.set(0, 0, 1).applyQuaternion(D.q); D.f.y = 0; D.f.normalize(); D.r.set(side ? 1 : -1, 0, 0).applyQuaternion(D.q); D.r.y = 0; D.r.normalize();
  ua.getWorldPosition(D.S); const L = (fa.position.length() + hd.position.length()) * I.s;
  D.T.copy(D.S).addScaledVector(D.f, -L * 0.3).addScaledVector(D.r, L * 0.1); D.T.y -= L * 0.88;
  _ikP.copy(D.f).multiplyScalar(-0.75).addScaledVector(D.r, 0.55); _ikP.y = -0.2; _ikP.normalize(); armIK(G, B, side, D.T, _ikP);
  hd.updateMatrixWorld(true); hd.getWorldPosition(D.g); D.g.y -= 0.06;   // the handle sits in the palm, just under the wrist
  const gl = gy === undefined ? 1.05 : gy, Lc = Math.hypot(gl - 0.03, 0.01), h = Math.max(0.2, Math.min(Lc - 0.02, D.g.y - (c.root.position.y || 0) - 0.03)), th = Math.acos(h / Lc);
  D.e.set(-th, Math.atan2(-D.f.x, -D.f.z), 0, 'YXZ'); bag.quaternion.setFromEuler(D.e);
  D.v.set(0, gl, -0.1).applyQuaternion(bag.quaternion); bag.position.copy(D.g).sub(D.v); bag.updateMatrixWorld(true); return true;
}
function pedalIK(c, G, B) {
  const I = _ik; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y;   // heroes are scaled to their height: bone lengths in world units
  c.root.getWorldQuaternion(I.qr);
  let ex = 0; for (let i = 0; i < 2; i++) { B['thigh_' + (i ? 'p' : 'n')].getWorldPosition(I.H); I.v.set(0, 0.062, -0.035).applyQuaternion(I.qr).add(c.pedalPts[i]); ex = Math.max(ex, I.H.distanceTo(I.v) - (G.Lt + G.Ls) * I.s * 0.985); }
  if (ex > 0) { B.hips.position.y -= ex / I.s; c.root.updateMatrixWorld(true); }   // shorter legs: slide down the saddle a touch so both feet keep the pedals
  for (let i = 0; i < 2; i++) { _ikP.set(0, 0.25, 1).applyQuaternion(I.qr).normalize();   // knees forward (and a little up)
    _ikT.set(0, 0.062, -0.035).applyQuaternion(I.qr).add(c.pedalPts[i]); legIK(G, B, i, _ikT, _ikP, I.qr); }   // ankle just above and behind the pedal axle, sole parallel to the bike
  if (c.gripPts) for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1;   // hands on the grips, elbows out and back
    _ikT.set(-sg * 0.01, 0.015, -0.055).applyQuaternion(I.qr).add(c.gripPts[i]); _ikP.set(sg * 0.7, -0.6, -0.4).applyQuaternion(I.qr).normalize(); armIK(G, B, i, _ikT, _ikP); }
}
// violin (model heroes): the instrument rests on the left collarbone under the chin, pointing forward-left and a little down;
// the left hand holds the neck, the right hand draws the bow across the strings in long strokes
const _vq = new THREE.Quaternion(), _vm = new THREE.Matrix4(), _va = new THREE.Vector3(), _vy = new THREE.Vector3(), _vx = new THREE.Vector3(), _vc = new THREE.Vector3(), _vp = new THREE.Vector3(), _vq2 = new THREE.Quaternion();
const _vh = new THREE.Vector3(), _vhq = new THREE.Quaternion(), _vrq = new THREE.Quaternion();
function violinIK(c, G, B, w) { // w 0..1: 0 = violin carried in the hand (as drawn from the backpack), 1 = playing under the chin
  const I = _ik, g = c.tools.violin, v = g.userData.mate; if (!v) return; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y; const s = I.s;
  // remember where the rig put the violin and the bow in the hands (the carry pose) the first time
  if (!v.userData.home) { v.userData.home = {p:v.parent, pos:v.position.clone(), q:v.quaternion.clone()}; g.userData.home = {p:g.parent, pos:g.position.clone(), q:g.quaternion.clone()}; }
  const vh = v.userData.home, gh = g.userData.home;
  if (w <= 0.001) { g.children.forEach(ch => { if (!ch.userData.accHidden) ch.visible = false; }); if (v.parent !== vh.p) { vh.p.add(v); v.position.copy(vh.pos); v.quaternion.copy(vh.q); } if (g.parent !== gh.p) { gh.p.add(g); g.position.copy(gh.pos); g.quaternion.copy(gh.q); } return; }
  const e = w * w * (3 - 2 * w);
  B.head.quaternion.slerp(_qa.copy(B.head.quaternion).multiply(_qb.setFromEuler(_e.set(0.18, 0.5, 0.32))), e); B.neck.updateMatrixWorld(true);   // head turns and tilts onto the chin rest
  B.chest.getWorldQuaternion(_vq); B.neck.getWorldPosition(_vc);
  const W = (x, y, z, out) => out.set(x, y, z).applyQuaternion(_vq);
  _vc.add(W(0.11 * s, -0.015 * s, 0.05 * s, _vp));   // chin rest: left collarbone, in front of the neck
  W(1.0, -0.38, 1.0, _va).normalize();                  // violin axis, body -> scroll
  W(-0.45, 1, 0.1, _vy); _vy.addScaledVector(_va, -_vy.dot(_va)).normalize(); _vx.crossVectors(_vy, _va.clone().negate()).normalize();
  _vm.makeBasis(_vx, _vy, _va.clone().negate()); _vq2.setFromRotationMatrix(_vm);
  const origin = _vp.copy(_vc).addScaledVector(_va, 0.40 * s);
  // carry pose in world space (from the hand it was drawn with), blended towards the playing pose
  if (v.parent !== vh.p) { vh.p.add(v); } v.position.copy(vh.pos); v.quaternion.copy(vh.q); v.updateMatrixWorld(true); v.getWorldPosition(_vh); v.getWorldQuaternion(_vhq);
  _vh.lerp(origin, e); _vhq.slerp(_vq2, e);
  c.root.add(v); c.root.getWorldQuaternion(_vrq); v.quaternion.copy(_vrq).invert().multiply(_vhq); v.position.copy(c.root.worldToLocal(_vh.clone())); v.scale.setScalar(1);
  // left hand comes up to the neck, elbow under the instrument
  _ikT.copy(origin).addScaledVector(_vy, -0.035 * s); _ikP.set(0.15, -1, 0.2).applyQuaternion(_vq).normalize(); armIK(G, B, 1, _ikT, _ikP, clamp((w - 0.35) / 0.65, 0, 1));
  // bow: crosses the strings between bridge and fingerboard; the hand at the frog travels along the bow
  const st = Math.sin(c.t * 3.1), contact = _vc.clone().addScaledVector(_va, 0.205 * s).addScaledVector(_vy, 0.066 * s), along = 0.2 + 0.28 * (0.5 + 0.5 * st) * e;
  const bd = _vx.clone().negate().addScaledVector(_vy, 0.1 * Math.sin(c.t * 1.55)).normalize();   /* square to the strings, half way between the bridge and the end of the fingerboard; it rolls a little from string to string */
  const hand = contact.clone().addScaledVector(bd, -along * s).addScaledVector(_vy, 0.08 * s);   // the bow hangs 8 cm under the wrist (in the palm): the wrist rides above the strings so the hair lies on them, not under the violin
  _ikP.set(-0.8, -0.6, -0.2).applyQuaternion(_vq).normalize(); armIK(G, B, 0, hand, _ikP, e);
  const hb = B.hand_n; if (g.parent !== hb) hb.add(g); hb.updateMatrixWorld(true); hb.getWorldQuaternion(_vq); _vm.lookAt(new THREE.Vector3(), bd.clone().negate(), _vy); _vq2.setFromRotationMatrix(_vm);
  g.quaternion.copy(_vq).invert().multiply(_vq2); g.position.set(0, 0, 0); g.children.forEach(ch => { if (!ch.userData.accHidden) ch.visible = w > 0.15; });   // the bow joins once the violin is up
}
// kick scooter: hands on the grips, left foot planted on the deck, right foot kicks the ground behind it in a cycle driven by the engine (c.scoot.ph, weight w);
// c.scoot.m 0..1 is the mount (0 = standing beside the scooter on its right, 1 = riding): hands reach, step on with the left foot, then the right
const _scv = new THREE.Vector3(), _scq = new THREE.Quaternion(), _scm = new THREE.Matrix4();
const smooth01 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function scootIK(c, G, B) {
  const I = _ik, S = c.scoot, M = S.M; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y;
  const W = (x, y, z, out) => out.set(x, y, z).applyMatrix4(M); _scm.extractRotation(M); _scq.setFromRotationMatrix(_scm);
  const m = S.m === undefined ? 1 : S.m, L = (G.Lt + G.Ls) * I.s, deck = 0.155, ank = 0.075;
  // kick cycle (0..1): plant beside the deck, push back along the ground, lift and swing forward
  const ph = ((S.ph || 0) % 1 + 1) % 1, w = (S.w || 0) * smooth01((m - 0.85) / 0.15);
  let kx = -0.04, ky = deck + ank, kz = -0.2, crouch = 0;   // right foot resting on the deck behind the left one
  if (w > 0.001) { let x, y, z;
    if (ph < 0.14) { const k = smooth01(ph / 0.14); x = -0.04 - 0.17 * k; y = deck + ank + 0.06 * Math.sin(k * Math.PI) - deck * k; z = -0.2 + 0.4 * k; }   // step off the deck, reach forward to the ground
    else if (ph < 0.58) { const k = (ph - 0.14) / 0.44; x = -0.21; y = ank; z = 0.2 - 0.62 * k; crouch = Math.sin(k * Math.PI); }   // push: the sole drags back along the road, the deck knee bends
    else { const k = smooth01((ph - 0.58) / 0.42); x = -0.21 + 0.17 * k; y = ank + deck * k + 0.16 * Math.sin(k * Math.PI); z = -0.42 + 0.22 * k; }   // recover: heel lifts behind and swings back onto the deck
    kx += (x - kx) * w; ky += (y - ky) * w; kz += (z - kz) * w; crouch *= w; }
  // mount: left foot from the road beside the deck onto the deck, then the right foot
  const mL = smooth01((m - 0.25) / 0.35), mR = smooth01((m - 0.62) / 0.33), mH = smooth01((m - 0.3) / 0.45);
  const lx = -0.3 + 0.33 * mL, ly = ank + deck * mL + 0.2 * Math.sin(mL * Math.PI), lz = 0.08 + 0.06 * mL;
  const rx = -0.5 + (kx + 0.5) * mR, ry = ank + (ky - ank) * mR + 0.22 * Math.sin(mR * Math.PI), rz = -0.05 + (kz + 0.05) * mR;
  // hips: over the deck, a slight bend in the knees, lower while the deck leg takes the push
  const stW = smooth01((ph - 0.04) / 0.12) * (1 - smooth01((ph - 0.54) / 0.12)) * w;   // while the kicking foot is down, the deck knee bends so the sole really reaches the road
  const hy = deck * mH + ank + L * 0.955 - stW * (deck + 0.035) - 0.03 * crouch - 0.02 * (1 - mH);
  W(-0.46 + 0.44 * mH - 0.05 * stW, hy, -0.03 - 0.06 * stW * mH, _scv); c.root.worldToLocal(_scv); B.hips.position.copy(_scv); c.root.updateMatrixWorld(true);
  // torso leans to the bars, more on the push
  const lq = _qb.setFromEuler(_e.set((0.12 + 0.1 * crouch) * mH, 0, 0)); B.spine.quaternion.multiply(lq); B.chest.quaternion.multiply(lq); c.root.updateMatrixWorld(true);
  _ikP.set(0, 0.3, 1).applyQuaternion(_scq).normalize();
  W(lx, ly, lz, _ikT); legIK(G, B, 1, _ikT, _ikP, _scq);
  _ikP.set(-0.2, 0.2 - 0.6 * w * (ph > 0.58 ? 1 : 0), 1).applyQuaternion(_scq).normalize();   // the kicking knee swings back on recovery
  W(rx, ry, rz, _ikT); _scv.copy(_ikT); legIK(G, B, 0, _scv, _ikP, ph > 0.58 && w > 0.3 ? _qa.copy(_scq).multiply(_qb.setFromEuler(_e.set(0.45 * w, 0, 0))) : _scq);
  const ha = smooth01(m / 0.32);   // hands to the grips first
  c.root.getWorldQuaternion(I.qr);
  for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1; W(sg * 0.19, 1.27, 0.2, _ikT);   // the wrists just behind and above the grips (model's bar: x ±0.2, y 1.245, z 0.255)
    _ikP.set(sg * 0.8, -0.7, -0.3).applyQuaternion(_scq).normalize(); armIK(G, B, i, _ikT, _ikP, ha);
    if (ha > 0.01 && G.handDir) { const hb = B['hand_' + (i ? 'p' : 'n')];   // palm down on the grip, fingers wrapping forward round the bar
      const d0 = I.v.copy(G.handDir[i]).applyQuaternion(I.qr), want = I.d.set(sg * 0.25, -0.55, 1).applyQuaternion(_scq).normalize();
      const qw = I.qp.setFromUnitVectors(d0, want).multiply(I.qr); hb.parent.getWorldQuaternion(_qa); const ql = _qa.invert().multiply(qw); hb.quaternion.slerp(ql, ha); hb.updateMatrixWorld(true); G.cur[hb.name] && G.cur[hb.name].copy(hb.quaternion); } }
}
function clothMat(spec) {
  if (typeof spec === 'number') { // plain colours get a woven fabric with soft folds
    const key = 'fab' + spec; if (!matCache[key]) { if (!clothTexCache._fab) { clothTexCache._fab = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.035)'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = 'rgba(0,0,0,.028)'; g.fillRect(x, 0, 1, h); }
        for (let i = 0; i < 9; i++) { const x = Math.random() * w, ww = rand(14, 40), gr = g.createLinearGradient(x, 0, x + ww, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${rand(0.02, 0.06).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, 0, ww, h); }
        for (let i = 0; i < 8; i++) { const x = Math.random() * w, ww = rand(8, 22), gr = g.createLinearGradient(x, 0, x + ww, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, ww, h); }
        noiseOverlay(g, w, h, 0.05, 1); }); clothTexCache._fab.repeat.set(2, 1); }
      matCache[key] = stdMat({color:spec, map:clothTexCache._fab, roughness:0.9}); }
    return matCache[key]; }
  const key = 'cl' + JSON.stringify(spec);
  if (!matCache[key]) matCache[key] = stdMat({map:spec.img ? imgTex(spec.img) : clothTex(spec.tex, spec.a, spec.b, spec.c), roughness:0.92});
  return matCache[key];
}

// ---------- flags
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
const flagCache = {};
function flagTex(code) {
  if (flagCache[code]) return flagCache[code];
  const t = canvasTex(192, 128, (g) => {
    const W = 192, H = 128; g.save(); g.scale(2, 2);
    const W2 = 96, H2 = 64;
    if (code === 'br') {
      g.fillStyle = '#009c3b'; g.fillRect(0, 0, W2, H2);
      g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(48, 6); g.lineTo(90, 32); g.lineTo(48, 58); g.lineTo(6, 32); g.fill();
      g.fillStyle = '#002776'; g.beginPath(); g.arc(48, 32, 14, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(44, 46, 20, -2.15, -0.75); g.stroke();
    } else if (code === 'fr') { ['#0055a4', '#fff', '#ef4135'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 32, 0, 32, H2); }); }
    else if (code === 'us') {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b22234'; g.fillRect(0, i * H2 / 13, W2, H2 / 13 + 0.5); }
      g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 40, 34); g.fillStyle = '#fff';
      for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(4 + x * 6.4 + (y % 2) * 3, 4 + y * 6.4, 1.3, 0, 7); g.fill(); }
    } else if (code === 'tx') { g.fillStyle = '#002868'; g.fillRect(0, 0, 32, H2); g.fillStyle = '#fff'; g.fillRect(32, 0, 64, 32); g.fillStyle = '#bf0a30'; g.fillRect(32, 32, 64, 32); star(g, 16, 32, 10, '#fff'); }
    else if (code === 'es') { g.fillStyle = '#aa151b'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#f1bf00'; g.fillRect(0, 16, W2, 32); }
    else if (code === 'and') { ['#007a3d', '#fff', '#007a3d'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * H2 / 3, W2, H2 / 3 + 0.5); }); }
    else if (code === 'ar') {
      g.fillStyle = '#74acdf'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#fff'; g.fillRect(0, 21, W2, 22);
      g.fillStyle = '#f6b40e'; g.beginPath(); g.arc(48, 32, 7, 0, 7); g.fill();
      g.strokeStyle = '#f6b40e'; g.lineWidth = 1.5; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(48 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); g.lineTo(48 + Math.cos(a) * 11, 32 + Math.sin(a) * 11); g.stroke(); }
    } else if (code === 'ch') { g.fillStyle = '#d52b1e'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#fff'; g.fillRect(42, 14, 12, 36); g.fillRect(30, 26, 36, 12); }
    else if (code === 'de') { ['#000', '#dd0000', '#ffce00'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * H2 / 3, W2, H2 / 3 + 0.5); }); }
    else if (code === 'jp') { g.fillStyle = '#fff'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#bc002d'; g.beginPath(); g.arc(48, 32, 17, 0, 7); g.fill(); }
    else if (code === 'in') { ['#ff9933', '#fff', '#138808'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * H2 / 3, W2, H2 / 3 + 0.5); }); g.strokeStyle = '#000080'; g.lineWidth = 2; g.beginPath(); g.arc(48, 32, 8, 0, 7); g.stroke(); }
    else if (code === 'cn') { g.fillStyle = '#de2910'; g.fillRect(0, 0, W2, H2); star(g, 16, 16, 9, '#ffde00'); [[30, 6], [34, 12], [34, 20], [30, 26]].forEach(([x, y]) => star(g, x, y, 3, '#ffde00')); }
    else if (code === 'no') { g.fillStyle = '#ba0c2f'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#fff'; g.fillRect(24, 0, 16, H2); g.fillRect(0, 24, W2, 16); g.fillStyle = '#00205b'; g.fillRect(28, 0, 8, H2); g.fillRect(0, 28, W2, 8); }
    else if (code === 'eg') { ['#ce1126', '#fff', '#000'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * H2 / 3, W2, H2 / 3 + 0.5); }); g.fillStyle = '#c09300'; g.fillRect(44, 26, 8, 12); }
    else if (code === 'qa') { g.fillStyle = '#8a1538'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 0); for (let i = 0; i < 9; i++) { g.lineTo(34, i * H2 / 9 + H2 / 18); g.lineTo(26, (i + 1) * H2 / 9); } g.lineTo(0, H2); g.fill(); }
    else if (code === 'tr') { g.fillStyle = '#e30a17'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#fff'; g.beginPath(); g.arc(38, 32, 14, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(42, 32, 11, 0, 7); g.fill(); star(g, 58, 32, 6, '#fff'); }
    else if (code === 'id') { g.fillStyle = '#ce1126'; g.fillRect(0, 0, W2, 32); g.fillStyle = '#fff'; g.fillRect(0, 32, W2, 32); }
    else if (code === 'ng') { ['#008751', '#fff', '#008751'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 32, 0, 32, H2); }); }
    else if (code === 'za') { g.fillStyle = '#e03c31'; g.fillRect(0, 0, W2, 32); g.fillStyle = '#001489'; g.fillRect(0, 32, W2, 32); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 24); g.lineTo(W2, 24); g.lineTo(W2, 40); g.lineTo(40, 40); g.lineTo(0, H2); g.fill(); g.fillStyle = '#007749'; g.beginPath(); g.moveTo(0, 6); g.lineTo(38, 28); g.lineTo(W2, 28); g.lineTo(W2, 36); g.lineTo(38, 36); g.lineTo(0, 58); g.fill(); g.fillStyle = '#ffb612'; g.beginPath(); g.moveTo(0, 12); g.lineTo(28, 32); g.lineTo(0, 52); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 16); g.lineTo(24, 32); g.lineTo(0, 48); g.fill(); }
    else if (/^(gh|co|jo|ca|ie|it|kr|ke|bd|rw|mx)$/.test(code)) SIGNART.flag(g, code, 0, 0, W2, H2);   /* drawn once, in js/signart.js */
    else if (code === 'un') { g.fillStyle = '#4b92db'; g.fillRect(0, 0, W2, H2); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(48, 32, 16, 0, 7); g.stroke(); g.beginPath(); g.ellipse(48, 32, 7, 16, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(32, 32); g.lineTo(64, 32); g.stroke(); }
    g.restore();
    // cloth shading folds
    for (let x = 0; x < W; x += 2) { g.fillStyle = `rgba(0,0,0,${0.06 + 0.06 * Math.sin(x / 13)})`; g.fillRect(x, 0, 2, H); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; flagCache[code] = t; return t;
}
function giveFlag(c, code, skip) {
  if (c.hasFlag) return; c.hasFlag = true; const handR = c.wrists[1];
  const pole = mesh(CG.stick, toon(0xbbbbbb, {metalness:0.7, roughness:0.3}), handR, 0, -0.62, 0); pole.scale.y = 1.4;
  const f = flagMesh(code, 0.75, 0.5); f.position.set(0.39, -1.05, 0); f.rotation.x = Math.PI; handR.add(f); f.userData.wave = true;
  if (c.glbNpc) { adoptProp(c, pole, 1); adoptProp(c, f, 1); }
}
function flagMesh(code, w = 0.9, h = 0.6) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 8, 4), stdMat({map:flagTex(code), side:THREE.DoubleSide, roughness:0.9})); }

// ---------- instruments
function makeInstrument(type, c) { c.instr = type;
  const BR = toon(0xd9a53a, {metalness:0.85, roughness:0.28});
  const g = new THREE.Group();
  if (type === 'trumpet' || type === 'clarinet') {
    const m = type === 'clarinet' ? toon(0x1a1a1a, {roughness:0.35}) : BR;
    const tube = mesh(CG.cyl, m, g, 0, 0, 0.3); tube.scale.set(0.012, 0.42, 0.012); tube.rotation.x = Math.PI / 2;
    const bell = mesh(CG.cone, m, g, 0, 0, 0.55); bell.scale.set(0.055, 0.12, 0.055); bell.rotation.x = -Math.PI / 2;
    if (type === 'trumpet') { mesh(CG.box, BR, g, 0, 0.03, 0.25).scale.set(0.03, 0.05, 0.1); const loop = mesh(CG.torus, BR, g, 0, -0.04, 0.3); loop.scale.set(0.035, 0.035, 0.08); loop.rotation.y = Math.PI / 2; }
    g.position.set(0, -0.12, 0.08); if (type === 'clarinet') g.rotation.x = 0.7;
    c.headAnchor.add(g);
  } else if (type === 'trombone') {
    for (const y of [0, -0.06]) { const t = mesh(CG.cyl, BR, g, 0, y, 0.4); t.scale.set(0.011, 0.72, 0.011); t.rotation.x = Math.PI / 2; }
    const bell = mesh(CG.cone, BR, g, 0.06, 0.02, 0.62); bell.scale.set(0.08, 0.16, 0.08); bell.rotation.x = -Math.PI / 2;
    g.position.set(0, -0.12, 0.06); c.headAnchor.add(g);
  } else if (type === 'tuba') {
    const t = mesh(CG.torus, BR, g, 0, 0, 0); t.scale.set(0.17, 0.17, 0.3);
    const bell = mesh(CG.cone, BR, g, 0.05, 0.28, -0.04); bell.scale.set(0.15, 0.2, 0.15); bell.rotation.x = Math.PI;
    g.position.set(0, 1.25, 0.17); c.body.add(g);
  } else if (type === 'sax') {
    const t = mesh(CG.cyl, BR, g, 0, 0, 0); t.scale.set(0.028, 0.45, 0.028); t.rotation.x = 0.2;
    const bell = mesh(CG.cone, BR, g, 0, -0.24, 0.1); bell.scale.set(0.06, 0.13, 0.06); bell.rotation.x = Math.PI * 0.8;
    g.position.set(0.04, 1.15, 0.18); c.body.add(g);
  } else if (type === 'drum' || type === 'bassdrum') {
    const big = type === 'bassdrum';
    const d = mesh(CG.cyl, toon(big ? 0xf0f0f0 : 0xb3001b, {roughness:0.5}), g, 0, 0, 0); d.scale.set(big ? 0.28 : 0.18, big ? 0.2 : 0.14, big ? 0.28 : 0.18); if (big) d.rotation.x = Math.PI / 2;
    const rim = mesh(CG.torus, toon(0xcccccc, {metalness:0.8, roughness:0.3}), g, 0, big ? 0 : 0.07, big ? 0.1 : 0); rim.scale.set(big ? 0.28 : 0.18, big ? 0.28 : 0.18, 0.05); rim.rotation.x = big ? 0 : Math.PI / 2;
    g.position.set(0, big ? 1.0 : 0.92, 0.22); c.body.add(g);
    for (const k of [0, 1]) { const st = new THREE.Group(), wood = toon(big ? 0x5a3a20 : 0xe6d2a8, {roughness:0.5}); const sh = mesh(CG.cyl, wood, st, 0, 0, 0.13); sh.scale.set(0.009, 0.3, 0.009); sh.rotation.x = Math.PI / 2;   // sticks (a felt mallet for the bass drum)
      if (big) mesh(CG.sph, toon(0xf2f2f2, {roughness:0.9}), st, 0, 0, 0.28).scale.setScalar(0.035); else mesh(CG.sph, wood, st, 0, 0, 0.28).scale.setScalar(0.012);
      st.position.set(0, -0.07, 0.02); st.rotation.x = big ? 0.55 : 1.25; st.traverse(m => { if (m.isMesh) m.userData.instr = 1; }); st.userData.instr = 1; c.wrists[k].add(st); }
  } else if (type === 'violin') {
    const wood = stdMat({color:0x7a3010, roughness:0.28, metalness:0.05}), ebony = toon(0x111111, {roughness:0.3});
    const lo = mesh(CG.sph, wood, g, 0, 0, 0); lo.scale.set(0.105, 0.035, 0.085);
    const up = mesh(CG.sph, wood, g, 0, 0, 0.12); up.scale.set(0.09, 0.034, 0.07);
    const wa = mesh(CG.sph, wood, g, 0, 0, 0.06); wa.scale.set(0.07, 0.033, 0.05);
    mesh(CG.box, ebony, g, 0, 0.032, 0.17).scale.set(0.022, 0.012, 0.24);
    mesh(CG.box, wood, g, 0, 0.02, 0.32).scale.set(0.02, 0.02, 0.1);
    const sc = mesh(CG.torus, wood, g, 0, 0.03, 0.38); sc.scale.set(0.02, 0.02, 0.02); sc.rotation.y = Math.PI / 2;
    mesh(CG.box, ebony, g, 0.03, 0.035, -0.06).scale.set(0.06, 0.012, 0.04); // chin rest
    mesh(CG.box, toon(0xe8dcc0, {roughness:0.5}), g, 0, 0.04, 0.02).scale.set(0.035, 0.012, 0.004); // bridge
    g.position.set(0.09, -0.16, 0.12); g.rotation.set(-0.15, 0.45, -0.3); c.headAnchor.add(g);
    const bow = new THREE.Group(); const st = mesh(CG.stick, toon(0x5a2a10), bow, 0, 0, 0); st.scale.set(0.5, 0.55, 0.5); st.rotation.z = Math.PI / 2;
    const hair = mesh(CG.box, toon(0xf2eee0), bow, 0, -0.012, 0); hair.scale.set(0.62, 0.004, 0.008);
    bow.position.set(-0.2, -0.08, 0.04); c.wrists[0].add(bow); c.bow = bow;
  } else if (type === 'accordion') {
    const red = toon(0x8a0f1f, {roughness:0.35, metalness:0.1});
    mesh(CG.box, red, g, -0.12, 0, 0).scale.set(0.09, 0.32, 0.18);
    mesh(CG.box, red, g, 0.12, 0, 0).scale.set(0.09, 0.32, 0.18);
    mesh(CG.box, toon(0x111111), g, 0, 0, 0).scale.set(0.15, 0.29, 0.16);
    for (let i = -2; i <= 2; i++) mesh(CG.box, toon(0xeeeeee), g, i * 0.028, 0, 0.082).scale.set(0.006, 0.27, 0.004);
    mesh(CG.box, toon(0xf5f5f5), g, -0.175, 0, 0.02).scale.set(0.025, 0.27, 0.11);
    g.position.set(0, 1.18, 0.2); c.body.add(g);
  } else if (type === 'cymbals') {
    for (const k of [0, 1]) { const cy = mesh(CG.cyl, BR, null); cy.scale.set(0.15, 0.006, 0.15); cy.rotation.z = Math.PI / 2; cy.position.set(0, -0.06, 0.02); cy.userData.instr = 1; c.wrists[k].add(cy); }
  } else if (type === 'guitar') {
    const wood = toon(0xa0581f, {roughness:0.45});
    mesh(CG.sph, wood, g, 0, 0, 0).scale.set(0.18, 0.2, 0.06);
    mesh(CG.sph, wood, g, 0, 0.19, 0).scale.set(0.14, 0.14, 0.06);
    const hole = mesh(CG.cyl, toon(0x1a1a1a), g, 0, 0.11, 0.055); hole.scale.set(0.045, 0.01, 0.045); hole.rotation.x = Math.PI / 2;
    mesh(CG.box, toon(0x4a2c14), g, 0, 0.52, 0).scale.set(0.045, 0.5, 0.025);
    g.position.set(0.03, 1.05, 0.15); g.rotation.z = -0.9; c.body.add(g);
  }
  c.instrG = g; g.traverse(m => { if (m.isMesh) m.userData.instr = 1; });   /* an instrument given before the body model arrives must stay visible when the procedural body is hidden */
  return g;
}

// ---------- character
CG.sphLo = new THREE.SphereGeometry(1, 10, 8);
// small static parts of one rig group (face features, shoe parts, fingers) are merged into a single vertex-coloured mesh: far fewer draw calls per character
let _mbv, _sv;
function mergeParts(group, list, basic) {
  let nv = 0, ni = 0; for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint16Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let vo = 0, io = 0;
  for (const m of list) { m.updateMatrix(); nm.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, col = m.material.color, cnt = p.count;
    for (let i = 0; i < cnt; i++) { const k = (vo + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N[k] = v.x; N[k + 1] = v.y; N[k + 2] = v.z; C[k] = col.r; C[k + 1] = col.g; C[k + 2] = col.b; }
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[io + i] = a[i] + vo; io += a.length; } else { for (let i = 0; i < cnt; i++) I[io + i] = vo + i; io += cnt; }
    vo += cnt; group.remove(m); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  const mat = basic ? (_mbv || (_mbv = new THREE.MeshBasicMaterial({vertexColors:true}))) : (_sv || (_sv = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.6, metalness:0})));
  const out = new THREE.Mesh(geo, mat); out.castShadow = false; out.receiveShadow = !basic; out.userData.merged = 1; group.add(out); return out;
}
// realistic skin & hair: subtle pores/blush variation and fine hair strands (tinted per character)
let _skinTex, _hairTex; const _skinC = new Map(), _hairC = new Map();
function skinMat(c) {
  if (!_skinTex) _skinTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rand(120, 200)},${rand(60, 110)},${rand(50, 90)},${rand(0.02, 0.06)})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(200,90,80,${rand(0.015, 0.04)})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(8, 22), 0, 7); g.fill(); } });
  if (!_skinC.has(c)) _skinC.set(c, stdMat({color:c, map:_skinTex, roughness:0.55, metalness:0})); return _skinC.get(c);
}
function hairMat(c) {
  if (!_hairTex) { _hairTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = Math.random() * w, l = rand(10, 40); g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${rand(0.08, 0.3)})`; g.lineWidth = rand(0.5, 1.4); g.beginPath(); g.moveTo(x, Math.random() * h); g.lineTo(x + rand(-3, 3), Math.random() * h + l); g.stroke(); } }); _hairTex.repeat.set(2, 2); }
  if (!_hairC.has(c)) _hairC.set(c, stdMat({color:c, map:_hairTex, roughness:0.78, metalness:0})); return _hairC.get(c);
}
const ALLCHARS = [];
function makeChar(o) {
  o = Object.assign({skin:pick(SKINS), eye:0x3b2414, hair:0x241c16, style:'short', top:0xffffff, bottom:'pants', legs:0x34405a, shoes:0x2a2a2a, female:false, extras:[], hat:null}, o);
  const F = o.female;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skinM = skinMat(o.skin), topM = o.top === 'skin' ? skinM : clothMat(o.top), legM = clothMat(o.legs);
  const shoeM = toon(typeof o.shoes === 'number' ? o.shoes : 0x2a2a2a, {roughness:0.55});
  const legs = [], knees = [], arms = [], elbows = [], wrists = [], ankles = [];
  const bareThigh = ['skirt', 'dress', 'bikini', 'trunks', 'shortskirt'].includes(o.bottom);
  const bareShin = bareThigh || o.bottom === 'shorts';
  const HIP = 0.93;
  const LW = F ? 0.9 : 1, soleC = typeof o.shoes === 'number' && new THREE.Color(o.shoes).getHSL({}).l < 0.3 ? 0x1c1c1c : 0xeeeeea;
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set((F ? 0.088 : 0.085) * s, HIP, 0); body.add(hip);
    mesh(CG.thigh, bareThigh ? skinM : legM, hip, 0, -0.22, 0).scale.set(LW, 1, LW);
    const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee);
    mesh(CG.knee, bareShin ? skinM : legM, knee, 0, 0, 0).scale.set(LW, 1, LW);
    mesh(CG.shin, bareShin ? skinM : legM, knee, 0, -0.21, 0.004).scale.set(LW, 1, LW);
    const ank = new THREE.Group(); ank.position.y = -0.43; knee.add(ank);
    const sp = (geo, m, x, y, z, sx, sy, sz) => { const e = mesh(geo, m, ank, x, y, z); e.scale.set(sx, sy, sz); e.userData.mg = 2; return e; };
    const shoe = (m, tall) => { sp(CG.sphLo, m, 0, -0.012, 0.062, 0.05, 0.043, 0.118); sp(CG.sphLo, m, 0, 0.0, -0.022, 0.047, 0.052, 0.058); sp(CG.box, toon(soleC, {roughness:0.7}), 0, -0.046, 0.048, 0.09, 0.02, 0.25);
      if (!tall) sp(CG.box, toon(0xf4f4f0), 0, 0.028, 0.075, 0.03, 0.008, 0.07).rotation.x = 0.42; };
    if (o.shoes === 'flip') { mesh(CG.sph, skinM, ank, 0, -0.02, 0.055).scale.set(0.045, 0.028, 0.12); mesh(CG.box, toon(o.flipColor || 0x1d8fd0), ank, 0, -0.045, 0.05).scale.set(0.1, 0.015, 0.26); const st = mesh(CG.box, toon(o.flipColor || 0x1d8fd0), ank, 0, -0.012, 0.1); st.scale.set(0.085, 0.008, 0.012); }
    else if (o.shoes === 'boots') { const bm = toon(o.bootColor || 0x5a3a20, {roughness:0.5}); shoe(bm, true); mesh(CG.cyl, bm, knee, 0, -0.35, 0).scale.set(0.058, 0.2, 0.062); mesh(CG.cyl, bm, knee, 0, -0.255, 0).scale.set(0.062, 0.018, 0.066); }
    else if (o.shoes === 'heels') { mesh(CG.sph, shoeM, ank, 0, -0.02, 0.07).scale.set(0.042, 0.03, 0.105); mesh(CG.box, shoeM, ank, 0, -0.045, 0.05).scale.set(0.08, 0.012, 0.24); mesh(CG.cyl, shoeM, ank, 0, -0.03, -0.055).scale.set(0.012, 0.05, 0.012); }
    else shoe(shoeM);
    legs.push(hip); knees.push(knee); ankles.push(ank);
  }
  const pelM = (o.bottom === 'bikini' || o.bottom === 'trunks') ? clothMat(o.legs) : (o.bottom === 'dress' ? topM : legM);
  mesh(F ? CG.pelvisF : CG.pelvisM, pelM, body, 0, HIP + 0.02, 0);
  const upper = new THREE.Group(); upper.position.y = HIP + 0.02; body.add(upper);
  mesh(F ? CG.torsoF : CG.torsoM, topM, upper, 0, 0, 0);
  const clothed = o.top !== 'skin';
  if (clothed && o.bottom !== 'dress') { const hm2 = mesh(CG.shirtHem, topM, upper, 0, 0.005, 0); hm2.scale.set(F ? 0.134 : 0.142, 0.07, F ? 0.09 : 0.094); hm2.material = hm2.material.clone(); hm2.material.side = THREE.DoubleSide; } // the shirt hangs over the waistband
  if (clothed && !o.jacket) { const cl = mesh(CG.ring, o.collar ? toon(o.collar, {roughness:0.9}) : topM, upper, 0, F ? 0.508 : 0.527, 0.004); cl.scale.set(0.058, 0.05, 0.05); cl.rotation.x = Math.PI / 2; } // neckline
  if (o.bra) {
    const bm = toon(o.bra, {roughness:0.6});
    for (const s of [-1, 1]) { const b = mesh(CG.sph, bm, upper, 0.062 * s, 0.33, 0.07); b.scale.set(0.062, 0.05, 0.045); }
    const band = mesh(CG.cyl, bm, upper, 0, 0.33, 0); band.scale.set(0.148, 0.03, 0.1);
  }
  if (o.bottom === 'skirt' || o.bottom === 'shortskirt') { const sk = mesh(CG.skirt, legM, body, 0, HIP, 0); sk.material = legM.clone(); sk.material.side = THREE.DoubleSide; if (o.bottom === 'shortskirt') sk.scale.y = 0.55; }
  if (o.bottom === 'dress') { const d = mesh(CG.dress, topM, body, 0, HIP, 0); d.material = topM.clone(); d.material.side = THREE.DoubleSide; if (o.longDress) d.scale.y = 1.55; if (o.dressLen) d.scale.y = o.dressLen; }
  if (o.bottom === 'pants' || o.bottom === 'shorts') { const fl = mesh(CG.box, legM, body, 0, HIP - 0.03, F ? 0.108 : 0.102); fl.scale.set(0.012, 0.11, 0.012); } // fly seam
  if (o.vest) { const v = mesh(CG.cyl, toon(o.vest), upper, 0, 0.27, 0); v.scale.set(0.18, 0.4, 0.125); }
  if (o.jacket) { const jm = toon(o.jacket, {roughness:0.85}); for (const s of [-1, 1]) { const j = mesh(CG.box, jm, upper, 0.09 * s, 0.26, 0.005); j.scale.set(0.17, 0.5, 0.235); const lp = mesh(CG.box, jm, upper, 0.05 * s, 0.42, 0.125); lp.scale.set(0.06, 0.17, 0.012); lp.rotation.z = 0.32 * s; } for (let k = 0; k < 2; k++) mesh(CG.sph, toon(0x1a1a1a), upper, 0.012, 0.2 - k * 0.09, 0.126).scale.setScalar(0.011); }
  const sleeveM = o.sleeve !== undefined ? (o.sleeve === 'skin' ? skinM : clothMat(o.sleeve)) : topM;
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set((F ? 0.165 : 0.19) * s, 0.47, 0); upper.add(sh);
    const upM = o.top === 'skin' && o.sleeve === undefined ? skinM : sleeveM;
    mesh(CG.joint, upM, sh, -0.016 * s, -0.012, 0).scale.set(1.16 * LW, 0.95, 1.12 * LW);
    mesh(CG.upper, upM, sh, 0, -0.145, 0).scale.set(LW, 1, LW);
    if (upM !== skinM && !o.longSleeve) mesh(CG.cyl, o.cuff ? toon(o.cuff, {roughness:0.9}) : upM, sh, 0, -0.255, 0).scale.set(0.05 * LW, 0.02, 0.05 * LW); // sleeve cuff
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    mesh(CG.joint, o.longSleeve ? sleeveM : skinM, el, 0, 0, 0).scale.setScalar(0.92 * LW);
    mesh(CG.fore, o.longSleeve ? sleeveM : skinM, el, 0, -0.13, 0).scale.set(LW, 1, LW);
    if (o.longSleeve) mesh(CG.cyl, sleeveM, el, 0, -0.245, 0).scale.set(0.034 * LW, 0.022, 0.034 * LW);
    const wr = new THREE.Group(); wr.position.y = -0.265; el.add(wr);
    const hM = o.gloves ? toon(o.gloves) : skinM;
    const hand = mesh(CG.hand, hM, wr, 0, -0.034, 0.004); hand.scale.set(0.035, 0.042, 0.02);
    const fg = mesh(CG.hand, hM, wr, 0, -0.082, 0.012); fg.scale.set(0.031, 0.036, 0.016); fg.rotation.x = -0.35;
    const th = mesh(CG.hand, hM, wr, -0.03 * s, -0.036, 0.018); th.scale.set(0.012, 0.032, 0.013); th.rotation.z = -0.5 * s; hand.userData.mg = fg.userData.mg = th.userData.mg = 2;
    arms.push(sh); elbows.push(el); wrists.push(wr);
  }
  mesh(CG.neck, skinM, upper, 0, 0.56, 0).scale.set(F ? 0.95 : 1.12, 1, F ? 0.95 : 1.12);
  const head = new THREE.Group(); head.position.set(0, 0.69, 0.005); head.scale.setScalar(HEAD_S); upper.add(head);
  const headAnchor = new THREE.Group(); headAnchor.position.copy(head.position); upper.add(headAnchor);
  const hm = mesh(CG.head, skinM, head, 0, 0, 0); hm.scale.set(F ? (o.face === 'ea' ? 0.9 : 0.88) : 0.93, o.face === 'ea' ? 1.03 : 1.06, o.face === 'ea' ? 0.95 : 0.97);
  // face: large readable eyes (white, coloured iris with a darker rim, pupil, catch-light), lids and lashes, shaped brows, nose with wings, two-part lips
  const add = (geo, mat, x, y, z, sx, sy, sz) => { const e = mesh(geo === CG.sph ? CG.sphLo : geo, mat, head, x, y, z); e.scale.set(sx, sy, sz); e.castShadow = false; e.userData.mg = 1; return e; };
  const irisC = new THREE.Color(o.eye), irisL = irisC.clone().lerp(new THREE.Color(0xffffff), 0.28).getHex(), lidM = toon(new THREE.Color(o.skin).multiplyScalar(0.9).getHex(), {roughness:0.7});
  const EA = o.face === 'ea'; // East Asian face: almond eyes with a lower, fuller upper lid and the outer corner lifted, straight soft brows, a lower nose bridge, rounder cheeks
  for (const s of [-1, 1]) {
    const ex = (EA ? 0.087 : 0.084) * s, eh = EA ? 0.72 : 1, ey = EA ? 0.012 : 0.016;
    const wh = add(CG.sph, MB(0xf6f3ee), ex, ey, 0.211, EA ? 0.054 : 0.05, 0.034 * eh, 0.022); if (EA) wh.rotation.z = 0.12 * s;
    add(CG.sph, MB(new THREE.Color(o.eye).multiplyScalar(0.55).getHex()), ex, ey - 0.001, 0.2245, 0.029, 0.03 * (EA ? 0.86 : 1), 0.01);
    add(CG.sph, MB(irisL), ex, ey - 0.001, 0.2275, 0.024, 0.025 * (EA ? 0.86 : 1), 0.008);
    add(CG.sph, MB(0x060606), ex, ey - 0.001, 0.2315, 0.012, 0.0125, 0.006);
    add(CG.sph, MB(0xffffff), ex + 0.009, ey + 0.008, 0.2345, 0.006, 0.006, 0.003);
    const lid = add(CG.sph, lidM, ex, EA ? 0.034 : 0.045, 0.209, EA ? 0.062 : 0.058, EA ? 0.024 : 0.02, 0.028); lid.rotation.z = (EA ? 0.1 : -0.1) * s;
    const lash = add(CG.box, MB(0x18100c), ex, EA ? 0.0265 : 0.0385, 0.229, F ? 0.1 : 0.094, F ? 0.009 : 0.006, 0.01); lash.rotation.z = (EA ? 0.13 : -0.07) * s;
    if (F) { const l = add(CG.box, MB(0x18100c), ex + 0.052 * s, EA ? 0.04 : 0.045, 0.214, 0.03, 0.008, 0.01); l.rotation.z = (EA ? 0.62 : 0.5) * s; }
    add(CG.sph, lidM, ex, EA ? -0.006 : -0.012, 0.207, 0.05, EA ? 0.01 : 0.012, 0.022);
    if (EA) { const ck = add(CG.sph, toon(new THREE.Color(o.skin).lerp(new THREE.Color(0xe88a8a), 0.16).getHex(), {roughness:0.75}), 0.112 * s, -0.05, 0.158, 0.045, 0.03, 0.036); ck.userData.mg = 1; }
    const bc = toon(o.angry ? 0x1a1410 : (o.browColor || o.hair)), by = o.angry ? 0.064 : EA ? 0.07 : 0.079, br = add(CG.sph, bc, ex + 0.004 * s, by, 0.219, 0.052, F ? (EA ? 0.008 : 0.009) : 0.013, 0.014); br.rotation.z = (o.angry ? -0.38 : EA ? 0.02 : 0.08) * s;
    const bt = add(CG.sph, bc, ex + 0.05 * s, by - (o.angry ? -0.012 : 0.008), 0.204, 0.024, F ? 0.007 : 0.01, 0.012); bt.rotation.z = (o.angry ? -0.3 : -0.3) * s;
    add(CG.sph, skinM, 0.228 * s * (F ? 0.96 : 1), -0.005, -0.008, 0.028, 0.062, 0.04); add(CG.sph, lidM, 0.236 * s * (F ? 0.96 : 1), -0.005, 0.0, 0.012, 0.036, 0.022);
  }
  const noseM = toon(o.skin, {roughness:0.5});
  if (EA) { add(CG.sph, noseM, 0, -0.018, 0.212, 0.02, 0.048, 0.026); add(CG.sph, noseM, 0, -0.058, 0.228, 0.027, 0.025, 0.028); for (const s of [-1, 1]) add(CG.sph, noseM, 0.025 * s, -0.064, 0.214, 0.017, 0.015, 0.019); }
  else { add(CG.sph, noseM, 0, -0.008, 0.221, 0.022, 0.06, 0.03); add(CG.sph, noseM, 0, -0.056, 0.234, F ? 0.028 : 0.034, 0.028, 0.032);
  for (const s of [-1, 1]) add(CG.sph, noseM, 0.026 * s, -0.066, 0.218, 0.018, 0.016, 0.02); }
  const lipC = F ? (EA ? 0xc4606a : 0xb5525a) : new THREE.Color(o.skin).multiplyScalar(0.74).getHex(), lipM = toon(lipC, {roughness:0.42});
  add(CG.lips, lipM, 0, -0.121, 0.176, EA ? 0.044 : 0.05, o.angry ? 0.008 : EA ? 0.013 : 0.012, 0.022); const lipLo = add(CG.lips, lipM, 0, -0.137, 0.171, EA ? 0.037 : 0.041, o.angry ? 0.009 : EA ? 0.017 : 0.015, 0.022);
  const mouthLn = add(CG.box, MB(new THREE.Color(lipC).multiplyScalar(0.3).getHex()), 0, -0.1285, 0.191, 0.078, 0.004, 0.012);   // the mouth line: it opens when the character speaks
  { if (!o.angry) for (const s of [-1, 1]) { const cr = add(CG.box, MB(new THREE.Color(lipC).multiplyScalar(0.45).getHex()), 0.042 * s, -0.1255, 0.186, 0.016, 0.004, 0.01); cr.rotation.z = 0.5 * s; } }
  // hair
  const hairM = o.hairImg ? (matCache['hi' + o.hairImg] || (matCache['hi' + o.hairImg] = stdMat({map:imgTex(o.hairImg), roughness:0.8}))) : hairMat(o.hair), st = o.style;
  if (!['bald', 'none'].includes(st)) { const c = mesh(CG.cap, hairM, head, 0, 0.025, -0.02); c.rotation.x = -0.28; if (st === 'buzz') { c.scale.setScalar(0.96); c.material = toon(o.hair, {roughness:0.9}); } }
  if (st === 'elder' || st === 'balding') { /* thinner cap via same mesh */ }
  const spikes = (arr) => arr.forEach(([x, y, z, rx, rz, s]) => { const m = mesh(CG.spike, hairM, head, x, y, z); m.rotation.set(rx, 0, rz); if (s) m.scale.setScalar(s); });
  if (st === 'spiky') spikes([[0, 0.25, -0.02, -0.4, 0, 0.8], [0.11, 0.22, -0.06, -0.6, -0.5, 0.75], [-0.11, 0.22, -0.06, -0.6, 0.5, 0.75], [0.06, 0.2, 0.15, 1.3, -0.25, 0.7], [-0.06, 0.2, 0.15, 1.3, 0.25, 0.7], [0, 0.22, 0.13, 1.2, 0, 0.7]]);
  if (st === 'mohawk') spikes([[0, 0.28, 0.1, 0.3, 0, 1.2], [0, 0.3, -0.03, 0, 0, 1.3], [0, 0.27, -0.15, -0.4, 0, 1.2]]);
  if (['long', 'longer', 'pony', 'twin', 'bob', 'bun', 'wavy'].includes(st)) {
    for (const s of [-1, 1]) { const f = mesh(CG.sph, hairM, head, 0.19 * s, -0.02, 0.04); f.scale.set(0.06, 0.2, 0.15); f.rotation.z = 0.12 * s; }
    const fr = mesh(CG.sph, hairM, head, 0.05, 0.165, 0.15); fr.scale.set(0.2, 0.06, 0.1); fr.rotation.set(0.5, 0, -0.25);
  }
  if (st === 'short' || st === 'elder' || st === 'textured') { const f = mesh(CG.sph, hairM, head, 0.02, 0.175, 0.13); f.scale.set(0.2, 0.055, 0.11); f.rotation.set(0.45, 0, -0.1); for (const s of [-1, 1]) { const sb = mesh(CG.sph, hairM, head, 0.2 * s, 0.03, -0.02); sb.scale.set(0.035, 0.11, 0.13); } }
  if (st === 'long' || st === 'wavy' || st === 'longer') { // hair falling over the back and shoulders, tapered locks framing the face
    const L = st === 'longer' ? 1.0 : 0.7;
    const b = mesh(CG.sph, hairM, head, 0, -0.22 * L - 0.05, -0.1); b.scale.set(0.235, 0.36 * L + 0.1, 0.12);
    for (const s of [-1, 1]) { const lk = mesh(CG.sph, hairM, head, 0.19 * s, -0.2 * L - 0.04, -0.01); lk.scale.set(0.055, 0.26 * L + 0.06, 0.09); lk.rotation.z = -0.06 * s; }
    if (st === 'wavy') for (let i = 0; i < 6; i++) { const w = mesh(CG.sph, hairM, head, (i % 3 - 1) * 0.12, -0.3 - (i / 3 | 0) * 0.15, -0.16); w.scale.set(0.09, 0.1, 0.06); }
  }
  if (st === 'bob') { const b = mesh(CG.sph, hairM, head, 0, -0.05, -0.075); b.scale.set(0.28, 0.21, 0.235); for (const s of [-1, 1]) { const sd = mesh(CG.sph, hairM, head, 0.205 * s, -0.09, 0.03); sd.scale.set(0.07, 0.16, 0.14); } }
  if (o.bangs) { const fb = mesh(CG.sph, hairM, head, 0, 0.13, 0.13); fb.scale.set(0.215, 0.075, 0.12); fb.rotation.x = 0.35; for (let i = -2; i <= 2; i++) { const t = mesh(CG.box, hairM, head, i * 0.04, 0.095, 0.205 - Math.abs(i) * 0.012); t.scale.set(0.042, 0.05, 0.03); t.rotation.x = 0.25; } }
  if (st === 'bun') mesh(CG.sph, hairM, head, 0, 0.19, -0.22).scale.setScalar(0.1);
  if (st === 'pony') { mesh(CG.sph, hairM, head, 0, 0.1, -0.25).scale.setScalar(0.07); const t = mesh(CG.cyl, hairM, head, 0, -0.17, -0.3); t.scale.set(0.055, 0.5, 0.055); t.rotation.x = 0.2; }
  if (st === 'twin') for (const s of [-1, 1]) { const t = mesh(CG.cyl, hairM, head, 0.24 * s, -0.15, -0.08); t.scale.set(0.05, 0.45, 0.05); t.rotation.z = -0.2 * s; }
  if (st === 'afro') { const a = mesh(CG.sph, hairM, head, 0, 0.12, -0.1); a.scale.set(0.33, 0.3, 0.29); }
  if (st === 'curly') for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const b = mesh(CG.sph, hairM, head, Math.cos(a) * 0.21, 0.13 + Math.sin(i * 1.7) * 0.05, Math.sin(a) * 0.19 - 0.05); b.scale.setScalar(0.075); }
  if (o.beard) { const bm = toon(o.beard, {roughness:0.9}); const b = mesh(CG.sph, bm, head, 0, -0.15, 0.09); b.scale.set(0.19, 0.13, 0.15); const mu = mesh(CG.box, bm, head, 0, -0.085, 0.225); mu.scale.set(0.11, 0.025, 0.02);
    if (o.beardFull) { b.scale.set(0.17, 0.15, 0.13); b.position.set(0, -0.215, 0.1); for (const s of [-1, 1]) { const j = mesh(CG.sph, bm, head, s * 0.155, -0.11, 0.05); j.scale.set(0.055, 0.1, 0.09); } const mu2 = mesh(CG.box, bm, head, 0, -0.095, 0.222); mu2.scale.set(0.13, 0.03, 0.025); } }   // full beard: down to the chest, up the jaw to the ears
  if (o.hat === 'turban') { // Sikh dastar: a smooth crown, wraps rising from the nape to a peak over the forehead, the inner patka showing at the front
    const tm = toon(o.hatColor || 0x1d3c78, {roughness:0.85}), crown = mesh(CG.sph, tm, head, 0, 0.13, -0.02); crown.scale.set(0.29, 0.25, 0.31);
    for (let k = 0; k < 4; k++) { const w = mesh(CG.sph, tm, head, 0, 0.05 + k * 0.05, 0.0 + k * 0.012); w.scale.set(0.3 - k * 0.012, 0.07, 0.315 - k * 0.01); w.rotation.x = -0.22 - k * 0.04; }
    const pk = mesh(CG.box, tm, head, 0, 0.2, 0.24); pk.scale.set(0.16, 0.2, 0.05); pk.rotation.x = -0.32; pk.rotation.z = Math.PI / 4;
    const pa = mesh(CG.box, toon(o.patka || 0x111111, {roughness:0.8}), head, 0, 0.1, 0.275); pa.scale.set(0.05, 0.06, 0.012); pa.rotation.z = Math.PI / 4; }
  // hats
  const hatM = toon(o.hatColor || 0x111111, {roughness:0.8});
  if (o.hat === 'cap' || o.hat === 'redcap') { const m = o.hat === 'redcap' ? toon(0xb0122a, {roughness:0.8}) : hatM; const h = mesh(CG.hem, m, head, 0, 0.05, 0); h.scale.setScalar(0.28); const br = mesh(CG.box, m, head, 0, 0.065, 0.27); br.scale.set(0.32, 0.025, 0.2); }
  if (o.hat === 'beanie') { const h = mesh(CG.hem, hatM, head, 0, 0.04, 0); h.scale.set(0.285, 0.33, 0.285); }
  if (o.hat === 'beret') { const h = mesh(CG.sph, hatM, head, 0.04, 0.2, -0.02); h.scale.set(0.27, 0.06, 0.27); h.rotation.z = -0.25; }
  if (o.hat === 'helmet') { const h = mesh(CG.hem, toon(o.hatColor || 0xf2b705, {roughness:0.35}), head, 0, 0.04, 0); h.scale.setScalar(0.29); }
  if (o.hat === 'military') { const h = mesh(CG.hem, clothMat(o.top), head, 0, 0.03, 0); h.scale.set(0.3, 0.3, 0.31); }
  if (o.hat === 'riot') { const h = mesh(CG.hem, toon(0x1d2740, {roughness:0.4}), head, 0, 0.03, 0); h.scale.setScalar(0.31); const v = mesh(CG.box, stdMat({color:0x99bbdd, transparent:true, opacity:0.4, roughness:0.1}), head, 0, 0.02, 0.25); v.scale.set(0.42, 0.22, 0.02); }
  if (o.hat === 'cowboy') { const b = mesh(CG.cyl, toon(o.hatColor || 0xc8a165, {roughness:0.85}), head, 0, 0.13, 0); b.scale.set(0.42, 0.02, 0.38); const c = mesh(CG.cyl, toon(o.hatColor || 0xc8a165, {roughness:0.85}), head, 0, 0.23, -0.01); c.scale.set(0.2, 0.2, 0.18); }
  if (o.hat === 'driver' || o.hat === 'police') { const h = mesh(CG.cyl, toon(o.hatColor || 0x1d3c78), head, 0, 0.2, 0); h.scale.set(0.26, 0.1, 0.26); const br = mesh(CG.box, toon(0x111111, {roughness:0.3}), head, 0, 0.16, 0.24); br.scale.set(0.3, 0.025, 0.14); }
  // extras
  const handBase = wrists.map(w => new Set(w.children));   // the hand itself: anything added to the wrist after this is a prop held in it
  const ex = new Set(o.extras), handR = wrists[1], handL = wrists[0];
  if (ex.has('glasses')) for (const s of [-1, 1]) { const r = mesh(CG.torus, toon(0x222222, {metalness:0.5, roughness:0.3}), head, 0.078 * s, 0.012, 0.235); r.scale.set(0.05, 0.04, 0.04); r.castShadow = false; }
  if (ex.has('shades')) { const g = mesh(CG.box, stdMat({color:0x050505, roughness:0.1, metalness:0.5}), head, 0, 0.015, 0.232); g.scale.set(0.3, 0.06, 0.03); }
  if (ex.has('mask')) { const m = mesh(CG.box, toon(o.maskColor || 0x111111, {roughness:0.95}), head, 0, -0.1, 0.16); m.scale.set(0.42, 0.17, 0.2); }
  if (ex.has('hood')) { const h = mesh(CG.hem, toon(o.hoodColor || 0x111111, {roughness:0.95}), head, 0, 0.02, -0.02); h.scale.set(0.3, 0.33, 0.31); h.rotation.x = -0.15; }
  if (ex.has('tie')) { const t = mesh(CG.box, toon(o.tieColor || 0x8a1c1c, {roughness:0.5}), upper, 0, 0.27, 0.112); t.scale.set(0.05, 0.36, 0.012); }
  if (ex.has('collar')) { const t = mesh(CG.box, toon(0xffffff), upper, 0, 0.47, 0.098); t.scale.set(0.06, 0.04, 0.012); }
  if (ex.has('scarf')) { const s = mesh(CG.torus, toon(o.scarfColor || 0xb3001b, {roughness:0.9}), upper, 0, 0.52, 0); s.scale.set(0.085, 0.085, 0.14); s.rotation.x = Math.PI / 2; const t = mesh(CG.cone, toon(o.scarfColor || 0xb3001b, {roughness:0.9}), upper, 0.03, 0.43, 0.1); t.scale.set(0.05, 0.12, 0.02); t.rotation.z = Math.PI; }
  if (ex.has('backpack')) mesh(CG.box, toon(o.packColor || 0x2b4a6a, {roughness:0.8}), upper, 0, 0.27, -0.14).scale.set(0.27, 0.36, 0.13);
  if (ex.has('books')) { [0x8a1c1c, 0x1d4f8a, 0x2f6b3a].forEach((c, i) => { const b = mesh(CG.box, toon(c, {roughness:0.8}), handL, 0, -0.06 + i * 0.035, 0.07); b.scale.set(0.15, 0.032, 0.21); }); }
  if (ex.has('bible')) { const b = mesh(CG.box, toon(0x161616, {roughness:0.6}), handL, 0, -0.07, 0.05); b.scale.set(0.13, 0.035, 0.18); }
  if (ex.has('apron')) { const a = mesh(CG.box, toon(o.apronColor || 0xffffff, {roughness:0.9}), upper, 0, 0.1, 0.11); a.scale.set(0.26, 0.5, 0.012); }
  if (ex.has('armband')) { const a = mesh(CG.cyl, toon(0x6b0f17), arms[0], 0, -0.12, 0); a.scale.set(0.05, 0.06, 0.05); }
  if (ex.has('cane')) { const c = mesh(CG.stick, toon(0x5b3a1e), handR, 0, -0.43, 0.03); c.scale.y = 0.85; }
  if (ex.has('pistol')) { const p = mesh(CG.box, toon(0x161616, {metalness:0.6, roughness:0.4}), handR, 0, -0.09, 0.05); p.scale.set(0.035, 0.08, 0.17); }
  if (ex.has('baton')) { const b = mesh(CG.stick, toon(0x111111, {roughness:0.4}), handR, 0, -0.09, 0.16); b.scale.set(1.3, 0.55, 1.3); b.rotation.x = 1.3; }
  if (ex.has('bat')) { const b = mesh(CG.cyl, toon(0x8b5a2b, {roughness:0.5}), handR, 0, -0.18, 0.24); b.scale.set(0.03, 0.62, 0.03); b.rotation.x = 1.1; }
  if (ex.has('phone')) { const p = mesh(CG.box, stdMat({color:0x111111, emissive:0x3a7aa0, emissiveIntensity:0.5, roughness:0.2}), handR, 0, -0.08, 0.025); p.scale.set(0.07, 0.14, 0.01); }
  let megaMesh = null; if (ex.has('megaphone')) { const m = mesh(CG.cone, toon(0xf2f2f2, {roughness:0.35}), handR, 0, -0.2, 0.03); m.scale.set(0.09, 0.24, 0.09); const hd = mesh(CG.cyl, toon(0xd6001c), handR, 0, -0.08, 0.03); hd.scale.set(0.025, 0.08, 0.025); megaMesh = [m, hd]; if (o.megaHide) megaMesh.forEach(x => x.visible = false); }
  if (ex.has('laptop')) { const l = mesh(CG.box, toon(0x3a3a3a, {metalness:0.5, roughness:0.4}), handL, 0.1, -0.08, 0.12); l.scale.set(0.3, 0.02, 0.21); }
  if (ex.has('briefcase')) { const b = mesh(CG.box, toon(0x3b2416, {roughness:0.45}), handR, 0, -0.2, 0); b.scale.set(0.08, 0.26, 0.34); }
  if (ex.has('skateboard')) { const s = mesh(CG.box, toon(0x8a5a2b), handL, 0.04, -0.2, 0); s.scale.set(0.03, 0.72, 0.19); }
  if (ex.has('camera')) { const c = mesh(CG.box, toon(0x111111), head, 0, 0, 0.32); c.scale.set(0.2, 0.13, 0.12); }
  if (ex.has('shield')) { const s = mesh(CG.box, stdMat({color:0x9fb6d6, transparent:true, opacity:0.55, roughness:0.15}), handL, 0.05, -0.15, 0.12); s.scale.set(0.03, 0.85, 0.48); }
  // LOD lists: tiny parts (no shadow pass, hidden beyond 20 m), small parts (hidden beyond 38 m), shadow casters (off beyond 34 m)
  { const groups = []; root.traverse(g => { if (g.isGroup) groups.push(g); });
    for (const g of groups) { const fb = [], fs = [], ot = []; for (const m of g.children) { if (!m.isMesh || !m.userData.mg) continue; (m.userData.mg === 2 ? ot : m.material.isMeshBasicMaterial ? fb : fs).push(m); }
      if (fb.length > 1) mergeParts(g, fb, true).userData.lod = 1; if (fs.length > 1) mergeParts(g, fs, false).userData.lod = 1; if (ot.length > 1) { const mm = mergeParts(g, ot, false); mm.castShadow = g !== wrists[0] && g !== wrists[1]; } } }
  const detail = [], mid = [], casters = [];
  root.traverse(m => { if (!m.isMesh) return; if (m.userData.lod) { detail.push(m); return; } const sc = m.scale, k = Math.max(sc.x, sc.y, sc.z);
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const sz = m.geometry.boundingSphere.radius * k;
    const mega = megaMesh && megaMesh.includes(m);
    if (k < 0.06) { m.castShadow = false; if (!mega) detail.push(m); }
    else { if (sz < 0.1 && !mega) mid.push(m); if (m.castShadow) casters.push(m); } });
  if (o.flag) giveFlag({wrists}, o.flag, true);
  if (o.cel) celify(root);
  const c = {lipLo, mouthLn, lipY:lipLo.position.y, mlS:mouthLn.scale.y, handR, handL, megaMesh, detail, mid, casters, lodNear:true, lodMid:true, lodShadow:true, root, body, upper, legs, knees, ankles, arms, elbows, wrists, head, headAnchor, phase:Math.random() * 6, t:Math.random() * 6, opts:o, mode:'idle'};
  ALLCHARS.push(c);
  if (o.instrument) makeInstrument(o.instrument, c);
  if (o.guitar) makeInstrument('guitar', c);
  if (F) root.scale.setScalar(0.95);
  E.chars.push(c);
  if (o.glb) { c.armSpread = o.armSpread; attachGlb(c, o.glb); }
  else { const u = npcModelUrl(o); if (u) { c.handBase = handBase; c.tint = Math.random() * 3 | 0; if (o.vary || ((E.phase || {}).npcCast && o.kind && !o.npc)) { c.vary = o.vary || randomVary(o); c.t = Math.random() * 40; root.scale.set((F ? 0.95 : 1) * c.vary.h * c.vary.w, (F ? 0.95 : 1) * c.vary.h, (F ? 0.95 : 1) * c.vary.h * c.vary.w); } PEND.set(c, {t:performance.now(), url:u}); Promise.resolve().then(() => attachGlb(c, u, true)); } }   // after the caller has added its flags and placards
  return c;
}

// ---------- natural animation (targets + smoothing)
const NOGAIT = new Set(['volley', 'header', 'bike', 'gkGetupBall', 'poke', 'drive', 'ride', 'scooter', 'enter', 'dive', 'jump', 'slide', 'getup', 'gkGetup', 'gkCatch', 'gkSave', 'gkJump', 'gkReady', 'gkHold', 'gkThrow', 'receive', 'kick', 'statue', 'pose']);
// While a map is being played, people outside the picture and people far away cost less: out of view one frame in eight is worked out (and the bones stay where they are), beyond 45 m one in two, beyond 80 m one in three.
// The time they skip is given back to them at the next frame they get, so nobody walks slower for it
const _vF = new THREE.Frustum(), _vM = new THREE.Matrix4(), _vS = new THREE.Sphere(); let _vT = -1;
function viewRate(c) { if (_vT !== E.time) { _vT = E.time; _vM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _vF.setFromProjectionMatrix(_vM); }
  const p = c.root.position; if (c.root.parent !== scene) return 1; const d = Math.sqrt((p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2); if (d > 128) return 8; _vS.center.set(p.x, p.y + 1, p.z); _vS.radius = 3.6 + d * 0.28; return _vF.intersectsSphere(_vS) ? d > 80 ? 3 : d > 45 ? 2 : 1 : 8; }
function animChar(c, dt, speed, mode = 'walk') {
  if (E.state === 'play' && c.glbNpc && !c.keepLod && dt > 0 && dt < 0.06 && !E.cam.snap && !E.filming) { const n = viewRate(c); c._ad = (c._ad || 0) + dt; c._ak = c._ak === undefined ? Math.random() * 24 | 0 : c._ak + 1; if (n === 8) c._outT = E.time;
    if (n > 1 && c._ak % n && c._am === mode) { c.spd = speed; return; } dt = c._ad; }
  c._ad = 0; c._am = mode; animBody(c, dt, speed, mode); }
const _oUM = THREE.Object3D.prototype.updateMatrixWorld;
function restOutOfView(c) { c.root.updateMatrixWorld = function (force) { if (c._outT === E.time && E.state === 'play') { if (this.matrixAutoUpdate) this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); c._late = 1; return; } const f = force || c._late; c._late = 0; _oUM.call(this, f); }; }
function animBody(c, dt, speed, mode = 'walk') {
  // some phase scripts move a character without telling how fast: measure how far the root really went, so it walks instead of sliding
  const rp = c.root.position;
  if (c.mPrev && dt > 0 && !NOGAIT.has(mode)) { const md = Math.hypot(rp.x - c.mPrev.x, rp.z - c.mPrev.z) / dt; c.mSpd = (c.mSpd || 0) * 0.75 + (md < 12 ? md : 0) * 0.25; if (speed < 0.15 && c.mSpd > 0.45) speed = Math.min(c.mSpd, 6); }
  (c.mPrev || (c.mPrev = new THREE.Vector3())).copy(rp);
  c.t += dt; c.dt = dt; c.spd = speed;
  mouthStep(c, dt, mode);
  const moving = speed > 0.15;
  const ext = c.ext || 0;
  // stride length grows with speed (walk ~1.5 m per cycle, sprint ~3.2 m), so the cadence stays natural instead of the legs spinning faster and faster
  const stride = c.glb && typeof MOVES !== 'undefined' && MOVES.on && MOVES.GAIT.has(mode) ? MOVES.stride(c, speed) : 0.95 + 0.34 * Math.min(speed, 7);   // a slow stroll takes short quick steps (~1.9 steps/s at 1.3 m/s), so the feet do not skate
  c.phase += moving ? dt * speed * (Math.PI * 2) / stride : dt * 1.2;
  // gait amplitude saturates early: a stroll (1-1.5 m/s) already swings hips ~±19°, knees ~40° and arms ~±17°; only a shuffle below ~0.5 m/s is small
  const wRaw = clamp(speed / 4.6, 0, 1.5), rmp = clamp((speed - 0.15) / 0.75, 0, 1), gait = moving ? (0.35 + 0.65 * Math.pow(Math.min(wRaw, 1), 0.6)) * rmp * rmp * (3 - 2 * rmp) : 0;
  const w = wRaw > 1 ? wRaw : gait, wl = Math.min(1, w), run = clamp((speed - 4.6) / 2.4, 0, 1); c.gait = w;
  const s = Math.sin(c.phase), co = Math.cos(c.phase);
  // turning: the body banks into the curve and the head leads it (works for any direction the stick points)
  const hNow = c.root.rotation.y, dH = c.hPrev === undefined ? 0 : Math.atan2(Math.sin(hNow - c.hPrev), Math.cos(hNow - c.hPrev)); c.hPrev = hNow;
  c.turn = (c.turn || 0) + ((dt > 0 ? clamp(dH / dt, -6, 6) : 0) - (c.turn || 0)) * Math.min(1, dt * 8);
  // defaults: idle / walk / run. Legs: forward swing larger than the push-off behind; knees fold in the swing, a little give at contact
  const amp = 0.5 * wl + 0.32 * run, fw = (x) => x < 0 ? x * (1.12 + 0.25 * run) : x * (0.82 - 0.12 * run);
  let hip = [fw(s * amp) - 0.08 * run, fw(-s * amp) - 0.08 * run];
  const kf = (p) => (0.08 + 0.1 * run) * wl + Math.max(0, Math.sin(p)) * (0.95 * wl + 1.05 * run) + Math.max(0, -Math.sin(p - 0.9)) * 0.12 * wl;
  let knee = [kf(c.phase + 1.9), kf(c.phase + 1.9 + Math.PI)];
  const aamp = 0.45 * wl + 0.28 * run;   // arms swing against the legs, elbows bend more as she runs
  let sh = [-s * aamp - 0.04 * run, s * aamp - 0.04 * run], shz = [0.08 + 0.16 * run, -0.08 - 0.16 * run];   // elbows out a little when running so the hands pass beside the ribs, not across the chest
  const wry = [null, null];   /* the forearm turning the palm (null: left as it is) */
  const shy = [0, 0];   // the upper arm turning on its own axis (a wave swings the forearm side to side with it)
  let el = [-(0.2 + run * 0.95 + Math.max(0, -s) * (0.3 * wl + 0.3 * run)), -(0.2 + run * 0.95 + Math.max(0, s) * (0.3 * wl + 0.3 * run))];
  let hipz = [0, 0];   // leg abduction (side steps); 0 for every other pose
  let lean = wl * 0.05 + run * 0.17, twist = s * (0.08 * wl + 0.05 * run), by = moving ? Math.abs(co) * (0.03 * wl + 0.035 * run) - 0.012 * wl : Math.sin(c.t * 1.4) * 0.004, sway = s * 0.024 * wl * (1 - run * 0.5) - c.turn * 0.035 * wl, headX = moving ? -(wl * 0.05 + run * 0.17) * 0.5 : 0, headY = moving ? c.turn * 0.06 : 0, lift = moving ? run * Math.max(0, co) * 0.06 : 0;
  if (!moving) {
    hip = [0.02, -0.02]; knee = [0.04, 0.06]; sh = [0.03 + Math.sin(c.t * 1.4) * 0.015, 0.03]; el = [-0.14, -0.14]; lean = Math.sin(c.t * 1.4) * 0.008; twist = 0; sway = 0;
    // natural idle life: weight shifts, looking around, stretching, checking the phone/watch
    if (mode === 'idle' || mode === 'walk' || mode === 'run') {
      c.gT = (c.gT === undefined ? Math.random() * 8 : c.gT) - dt;
      if (c.gT <= 0) { c.g = pick(['shift', 'look', 'shift', 'look', 'watch', 'none', 'shift', Math.random() < 0.3 ? 'stretch' : 'none']); c.gT = c.g === 'stretch' ? rand(1.8, 2.4) : rand(4, 9); c.gA = 0; }   // a stretch is short
      c.gA = Math.min(1, (c.gA || 0) + dt * 1.6); const e = Math.sin(Math.min(1, c.gA) * Math.PI / 2) * (c.gT > 1 ? 1 : c.gT);
      if (c.g === 'shift') { sway = 0.035 * e; hip = [0.02, -0.12 * e]; knee = [0.04, 0.22 * e]; }
      else if (c.g === 'look') headY = Math.sin(c.t * 0.7) * 0.7 * e;
      else if (c.g === 'stretch') { sh = [-2.9 * e, -2.9 * e]; shz = [-0.22 * e, 0.22 * e]; el = [-0.25, -0.25]; lean = -0.12 * e; headX = -0.25 * e; }
      else if (c.g === 'watch') { sh[0] = -0.75 * e; el[0] = -1.55 * e; shz[0] = 0.35 * e; headX = 0.35 * e; headY = 0.25 * e; }
    }
  }
  switch (mode) {
    case 'hold': sh[1] = -0.35; el[1] = -0.95; break;
    case 'phone': sh[1] = -0.35; el[1] = -2.0; shz[1] = -0.12; headX = 0.25; break;
    case 'talk': sh[0] = -0.4 - Math.abs(Math.sin(c.t * 2.2)) * 0.35; el[0] = -1.2; shz[0] = 0.25; sh[1] = -0.2; el[1] = -0.6; break;
    case 'anchor': sh = [0.02, 0.02]; el = [-0.12, -0.12]; shz = [0.0, 0.0]; headX = 0.02; break;   // news anchor behind the desk: arms close to the body
    case 'anchorTalk': sh = [0.02, -0.85 + Math.sin(c.t * 2.6) * 0.14]; el = [-0.12, -1.25 + Math.sin(c.t * 3.1) * 0.12]; shz = [0.0, 0.0]; headX = 0.02; break;
    case 'confIdle': { const br = Math.sin(c.t * 1.1) * 0.03; sh = [-0.4 + br, -0.4 - br]; el = [-1.35, -1.35]; shz = [0.02, -0.02]; headX = 0.03; break; }   // video call, listening: forearms resting forward, hands loosely together
    case 'confTalk': { const g1 = 0.5 + 0.5 * Math.sin(c.t * 1.9), g2 = 0.5 + 0.5 * Math.sin(c.t * 1.6 + 1.7), r1 = Math.sin(c.t * 2.7), r2 = Math.sin(c.t * 2.3 + 0.9);   // video call, talking: both hands gesture in turn at chest height, small and fluid
      sh = [-0.62 - 0.3 * g1, -0.6 - 0.28 * g2]; el = [-1.5 - 0.22 * g1 + 0.08 * r1, -1.48 - 0.2 * g2 + 0.08 * r2]; shz = [0.16 + 0.1 * g1, -0.16 - 0.1 * g2]; headX = 0.03 + 0.03 * r1; headY = 0.06 * Math.sin(c.t * 0.9); break; }
    case 'bizTalk': { const g = 0.5 + 0.5 * Math.sin(c.t * 1.8), r = Math.sin(c.t * 2.6), h = 0.5 + 0.5 * Math.sin(c.t * 1.1 + 0.6);   // talking face to face with a phone in the left hand: the phone held low at the waist, screen toward him; the free hand opens toward the listener, palm up and in
      sh = [-0.55 - 0.32 * g, -0.42 - 0.06 * h]; el = [-1.25 - 0.2 * g + 0.08 * r, -1.2 - 0.06 * h]; shz = [0.2 + 0.1 * g, -0.1]; wry[0] = -0.8 - 0.15 * g; wry[1] = -1.0; headX = 0.03 + 0.025 * r; headY = 0.05 * Math.sin(c.t * 0.9); break; }
    case 'selfie': sh = [0.04, -1.42]; el = [-0.3, -0.75]; shz = [0.05, -0.26]; headX = 0.04; break;   // right arm stretched toward the camera holding the phone
    case 'selfieTalk': sh = [-0.55 - Math.abs(Math.sin(c.t * 2.2)) * 0.3, -1.42]; el = [-1.15, -0.75]; shz = [0.12, -0.26]; headX = 0.04; break;
    case 'film': sh[1] = -1.3; el[1] = -0.75; shz[1] = -0.25; headX = 0.08; break; // phone held up, recording
    case 'aim': sh[1] = -1.32; el[1] = -0.22; shz[1] = -0.12; sh[0] = -1.15; el[0] = -0.75; shz[0] = 0.5; lean += 0.06; twist += 0.12; break; // two-handed: extinguisher nozzle / water pistol
    case 'megaphone': sh[1] = -1.45; el[1] = -0.15; shz[1] = -0.05; sh[0] = -0.3; el[0] = -0.4; lean += 0.05; break;
    case 'play': sh = [-0.85, -0.85]; el = [-1.45, -1.45]; shz = [0.3, -0.3]; break;
    case 'drum': { const b = Math.sin(c.t * 12.6); sh = [-0.42 - b * 0.1, -0.42 + b * 0.1]; el = [-1.2 + b * 0.32, -1.2 - b * 0.32]; shz = [0.2, -0.2]; headX = 0.18; break; }   // sticks on the drum, left and right in turn
    case 'hold': { const b = Math.sin(c.t * 4.2); sh = [-0.5, -0.5]; el = [-1.05 + b * 0.05, -1.05 - b * 0.05]; shz = [0.32, -0.32]; break; }   // both hands on a big instrument (tuba)
    case 'laptop': sh = [-0.6, -0.6]; el = [-1.2, -1.2]; shz = [0.2, -0.2]; headX = 0.3; break;
    case 'greet': { const k = Math.sin(c.t * 7); sh[1] = -1.8; shz[1] = 0.8 + k * 0.13; el[1] = -1.3 + k * 0.22; sh[0] = 0.05; headX = -0.04; break; } // a wave: the upper arm out to the side about level with the shoulder, the forearm up, the hand swinging side to side. Higher than that, the shirt under the arm has to stretch too far (with the arm raised, a positive z swings the right arm outwards)
    case 'cheer': { const j = Math.abs(Math.sin(c.t * 4.6)); by = j * 0.26; lift = by; const AV = (window.ARM_TEST || {}).v ?? -0.3, AU = (window.ARM_TEST || {}).up ?? 2.45; /* arms open in a wide V with the elbows a little bent: fully vertical, locked arms crush the shoulders of the models */ sh = [-AU - j * 0.15, -AU - j * 0.15]; shz = [AV, -AV]; el = [(window.ARM_TEST || {}).cel ?? -0.35, (window.ARM_TEST || {}).cel ?? -0.35]; hip = [-(1 - j) * 0.35, -(1 - j) * 0.35]; knee = [(1 - j) * 0.7, (1 - j) * 0.7]; lean = -0.05; break; }
    case 'flag': { const j = Math.abs(Math.sin(c.t * 3.2)); by = j * 0.12; lift = by; sh[1] = -2.9 + Math.sin(c.t * 2) * 0.12; el[1] = -0.05; shz[1] = 0.08; sh[0] = -2.3 - j * 0.3; shz[0] = -0.2; el[0] = -0.3; hip = [-(1 - j) * 0.15, -(1 - j) * 0.15]; knee = [(1 - j) * 0.3, (1 - j) * 0.3]; break; }
    case 'drive': hip = [-1.45, -1.45]; knee = [1.4, 1.4]; sh = [-0.95, -0.95]; el = [-0.55, -0.55]; shz = [0.15, -0.15]; lean = -0.12; by = -0.4; twist = 0; sway = 0; break;
    case 'ride': { const p = c.pedal || 0; hip = [-1.05 + Math.sin(p) * 0.42, -1.05 - Math.sin(p) * 0.42]; knee = [1.35 + Math.cos(p) * 0.45, 1.35 - Math.cos(p) * 0.45]; sh = [-1.0, -1.0]; el = [-0.25, -0.25]; shz = [0.12, -0.12]; lean = 0.38; by = -0.08; twist = 0; sway = 0; headX = -0.25; break; }
    case 'scooter': hip = [-0.08, 0.25]; knee = [0.12, 0.2]; sh = [-0.85, -0.85]; el = [-0.3, -0.3]; lean = 0.1; by = 0; twist = 0; sway = 0; break;
    case 'crouch': { hip = [-1.1 + s * 0.35 * w, -1.1 - s * 0.35 * w]; knee = [1.85, 1.85]; lean = 0.42; by = -0.33; sh = [-0.4 - s * 0.2 * w, -0.4 + s * 0.2 * w]; el = [-0.9, -0.9]; break; }
    case 'enter': hip = [-0.6, -0.1]; knee = [0.8, 0.3]; lean = 0.25; break;
    case 'jump': { const vy = c.vy || 0, up = clamp(vy / 5.5, -1, 1);
      if (up > 0) { hip = [-0.95 * up - 0.15, -0.1]; knee = [1.25 * up + 0.2, 0.3 + 0.2 * up]; sh = [-1.1 * up, 0.4 * up - 0.2]; el = [-0.9, -0.5]; shz = [0.2, -0.35]; lean = 0.08; }
      else { const d = -up; hip = [-0.35 - 0.15 * d, -0.2 - 0.1 * d]; knee = [0.45 - 0.1 * d, 0.35]; sh = [-0.5, -0.4]; shz = [0.55 * d + 0.15, -0.55 * d - 0.15]; el = [-0.4, -0.4]; lean = 0.02; }
      twist = 0; sway = 0; by = 0; lift = 0; break; }
    case 'violin': { const b = Math.sin(c.t * 3.1); sh[1] = -1.4; shz[1] = 0.18; el[1] = -0.5; sh[0] = -0.95 - b * 0.12; shz[0] = -0.35 - b * 0.18; el[0] = -1.15 + b * 0.35; headX = 0.18; headY = 0.25; if (!moving) { sway = b * 0.025; } break; }
    // football: actions driven by the match (c.ap = progress 0..1 of the action, c.side = +1 right / -1 left). Leg / arm 1 is the right one: right-footed players
    case 'kick': case 'pass': { const p = c.ap || 0, big = mode === 'kick' ? 1 : 0.6, E2 = (x) => x * x * (3 - 2 * x), wnd = E2(clamp(p / 0.28, 0, 1)), st = E2(clamp((p - 0.28) / 0.17, 0, 1)), fo = clamp((p - 0.45) / 0.55, 0, 1);   // contact at ~40% of the action
      hip[1] = p < 0.28 ? 0.7 * big * wnd : p < 0.45 ? 0.7 * big + (-1.5 * big - 0.7 * big) * st : -1.5 * big + 0.9 * big * fo; knee[1] = p < 0.28 ? 1.55 * big * wnd : p < 0.45 ? 1.55 * big * (1 - st) + 0.08 : 0.08 + 0.45 * fo;
      hip[0] = -0.22; knee[0] = 0.38; sh = [-0.85 * big, 0.5 * big]; shz = [0.8 * big + 0.1, -0.55 * big - 0.1]; el = [-0.45, -0.35]; lean = p < 0.28 ? 0.12 : -0.14 * big; twist = p < 0.28 ? -0.38 * big * wnd : 0.32 * big * st * (1 - fo * 0.6); headX = 0.32; sway = 0; break; }
    // the rehearsed finishes: contact at 45 % of the action; the match lifts and tilts the body (js/bapower.js)
    case 'volley': { const p = c.ap || 0, E2 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, w = E2(p / 0.28), st = E2((p - 0.28) / 0.17), fo = E2((p - 0.5) / 0.5);   // side volley: the body leans away, the right leg comes round at hip height
      hip[1] = 0.55 * w * (1 - st) - 1.35 * st * (1 - fo); knee[1] = 1.7 * w * (1 - st) + 0.06 + 0.35 * fo * (1 - fo); hipz[1] = (0.75 * w + 0.15 * st) * (1 - fo); hip[0] = -0.18 * w * (1 - fo); knee[0] = 0.4 * w * (1 - fo);
      sway = 0.5 * E2(p / 0.42) * (1 - fo); lean = -0.22 * st * (1 - fo); twist = (-0.5 * w * (1 - st) + 0.55 * st) * (1 - fo); sh = [-0.7 * w * (1 - fo), 0.55 * w * (1 - fo)]; shz = [1.25 * w * (1 - fo) + 0.08, -0.95 * w * (1 - fo) - 0.08]; el = [-0.35, -0.4]; headX = 0.12; break; }
    case 'header': { const p = c.ap || 0, E2 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, l = E2(p / 0.16) * (1 - E2((p - 0.16) / 0.12)), ar = E2((p - 0.16) / 0.2), sn = E2((p - 0.37) / 0.09), fo = E2((p - 0.6) / 0.4);   // crouch, leap with the chest open, then the snap of the neck and the trunk through the ball
      const fl = ar * (1 - fo); hip = [-0.6 * l + (0.35 - 0.75 * sn) * fl, -0.6 * l + (0.15 - 0.6 * sn) * fl]; knee = [1.05 * l + (1.25 - 0.7 * sn) * fl, 1.05 * l + (1.0 - 0.6 * sn) * fl];
      lean = 0.3 * l + (-0.42 + 0.9 * sn) * fl; headX = (-0.5 + 1.0 * sn) * fl; sh = [0.5 * l - (0.9 - 1.3 * sn) * fl, 0.5 * l - (0.9 - 1.3 * sn) * fl]; shz = [0.75 * fl + 0.1, -0.75 * fl - 0.1]; el = [-0.9, -0.9]; twist = 0; sway = 0; break; }
    case 'bike': { const p = (c.ap || 0) * 1.65, E2 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, g1 = E2((p - 0.94) / 0.34), g2 = E2((p - 1.24) / 0.4), l = E2(p / 0.14) * (1 - E2((p - 0.14) / 0.12)), tk = E2((p - 0.14) / 0.2), st = E2((p - 0.32) / 0.13), fo = E2((p - 0.55) / 0.3);   // bicycle kick: the left knee goes up first, then the legs scissor and the right boot meets the ball overhead
      hip[0] = -0.5 * l - 1.75 * tk * (1 - st) - 0.35 * st; knee[0] = 1.0 * l + 1.0 * tk * (1 - st) + 0.75 * st; hip[1] = -0.5 * l + 0.25 * tk * (1 - st) - 1.85 * st + 1.2 * fo; knee[1] = 1.0 * l + 1.35 * tk * (1 - st) + 0.05 + 0.5 * fo;
      lean = 0.25 * l + 0.28 * st * (1 - fo); headX = 0.35 * tk; sh = [0.3 * l + 0.55 * tk, 0.3 * l + 0.55 * tk]; shz = [1.05 * tk + 0.1, -1.05 * tk - 0.1]; el = [-0.25, -0.25];
      if (g1 > 0) { const k = 1 - g2, mix = (v, to) => (v + (to - v) * g1) * k; hip = [mix(hip[0], -1.75), mix(hip[1], -1.55)]; knee = [mix(knee[0], 1.95), mix(knee[1], 1.8)]; lean = mix(lean, 0.55); headX = mix(headX, -0.2); sh = [mix(sh[0], 0.35), mix(sh[1], -0.6)]; shz = [mix(shz[0], 0.5), mix(shz[1], -0.3)]; }   // on her back, then up through a crouch
      twist = 0; sway = 0; by = 0; lift = 0; break; }
    case 'receive': { const q = Math.sin(clamp(c.ap || 0, 0, 1) * Math.PI); hip[1] = -0.5 * q + hip[1] * (1 - q); knee[1] = 0.6 * q + knee[1] * (1 - q); hip[0] = -0.15 * q + hip[0] * (1 - q); knee[0] = 0.32 * q + knee[0] * (1 - q); shz = [0.5 * q + 0.07, -0.5 * q - 0.07]; sh = [-0.25 * q + sh[0] * (1 - q), -0.25 * q + sh[1] * (1 - q)]; headX = 0.42 * q; lean += 0.1 * q; break; }
    case 'slide': hip = [-0.55, -1.48]; knee = [1.95, 0.06]; lean = -0.95; sh = [0.9, -1.25]; shz = [0.38, -0.3]; el = [-0.1, -0.45]; headX = 0.55; twist = 0.12; sway = 0; by = -0.64; lift = 0; break;
    case 'getup': { const q = clamp(c.ap || 0, 0, 1), e = q * q * (3 - 2 * q); hip = [-1.4 + 1.05 * e, -1.25 + 0.95 * e]; knee = [1.6 - 1.1 * e, 1.2 - 0.8 * e]; lean = -0.45 + 0.8 * e; sh = [0.8 - 0.8 * e, -0.3]; shz = [0.3, -0.25]; el = [-0.1, -0.5]; by = -0.62 + 0.5 * e; twist = 0; sway = 0; headX = 0.2; break; }
    case 'gkReady': { // keeper without the ball, square to the pitch: real footwork in the ready crouch, driven by the measured ground velocity so the planted foot never skates.
      // Side-steps: the lead foot reaches out while the trail foot is planted, then the trail foot closes the gap (no crossing); forward / back: short steps in the crouch;
      // diagonals mix both. Standing still: the little bounce on the balls of the feet.
      const rp2 = c.root.position, hR = c.root.rotation.y; if (!c.gkP) c.gkP = rp2.clone();
      const ivx = dt > 0 ? (rp2.x - c.gkP.x) / dt : 0, ivz = dt > 0 ? (rp2.z - c.gkP.z) / dt : 0; c.gkP.copy(rp2);
      const kv = Math.min(1, dt * 10), okv = Math.hypot(ivx, ivz) < 15; c.gkVx = (c.gkVx || 0) + ((okv ? ivx : 0) - (c.gkVx || 0)) * kv; c.gkVz = (c.gkVz || 0) + ((okv ? ivz : 0) - (c.gkVz || 0)) * kv;
      const vl = c.gkVx * Math.cos(hR) - c.gkVz * Math.sin(hR), vf = c.gkVx * Math.sin(hR) + c.gkVz * Math.cos(hR), sp = Math.hypot(vl, vf);   // vl + toward her left (leg 1), vf + forward
      const D = 0.38 + 0.1 * Math.min(sp, 6);   // ground covered per full cycle (two steps)
      if (sp > 0.06) c.gkPh = ((c.gkPh || 0) + dt * sp / D) % 1;
      c.gkA = (c.gkA || 0) + (clamp(sp / 0.6, 0, 1) - (c.gkA || 0)) * Math.min(1, dt * 8);   // footwork weight: eases in and out, so starting and stopping settle the feet
      const amp = c.gkA, x = c.gkPh || 0, fl = sp > 0.06 ? Math.abs(vl) / sp : c.gkFl || 0, ff = 1 - fl; c.gkFl = fl;
      const m = vl >= 0 ? 1 : -1, lead = m > 0 ? 1 : 0, ez = (t) => t * t * (3 - 2 * t), half = D / 2;
      const latLead = x < 0.5 ? half * ez(x / 0.5) : half * (1 - (x - 0.5) / 0.5), latTrail = x < 0.5 ? -half * (x / 0.5) : -half * (1 - ez((x - 0.5) / 0.5));
      const fwdOf = (y) => (D / 4) * (y < 0.5 ? -1 + 2 * ez(y / 0.5) : 1 - 2 * (y - 0.5) / 0.5), fsg = vf >= 0 ? 1 : -1;
      const swingOf = (y) => y < 0.5 ? Math.sin(Math.PI * y / 0.5) : 0, Le = 0.6, b = Math.sin(c.t * 7) * 0.04 * (1 - amp);
      for (let i = 0; i < 2; i++) {
        const isLead = i === lead, y = isLead ? x : (x + 0.5) % 1, rest = isLead ? 0.115 : -0.115;
        const relL = rest + amp * fl * (isLead ? latLead : latTrail), footX = m * relL, hipX = i ? 0.085 : -0.085;   // foot position across her body (+ = her left)
        const relF = amp * ff * fsg * fwdOf(y), lift = amp * swingOf(y) * (0.75 + 0.25 * Math.min(1, sp / 2.5));
        hipz[i] = Math.asin(clamp((footX - hipX) / Le, -0.85, 0.85));
        hip[i] = -0.55 - Math.asin(clamp(relF / Le, -0.6, 0.6)) - 0.2 * lift; knee[i] = 0.95 + (i ? -b : b) + 0.42 * lift;
      }
      lean = 0.36 + 0.05 * amp * ff * fsg; sh = [-0.55 - 0.05 * amp, -0.55 - 0.05 * amp]; shz = [0.55 + 0.06 * amp * fl, -0.55 - 0.06 * amp * fl]; el = [-0.75, -0.75]; headX = -0.12; twist = 0;
      sway = clamp(vl * 0.025, -0.1, 0.1); by = -0.05 - 0.025 * amp + Math.abs(Math.sin(x * Math.PI * 2)) * 0.012 * amp; break; }
    case 'poke': { // standing tackle: plant on the far leg and crouch, cock the near leg, then jab it out low at the ball, arms out for balance, and recover
      const p = clamp(c.ap || 0, 0, 1), L = (c.side || 1) > 0 ? 1 : 0, O = 1 - L, E2 = (x) => x * x * (3 - 2 * x), ld = E2(clamp(p / 0.3, 0, 1)), jb = E2(clamp((p - 0.3) / 0.14, 0, 1)), rc = E2(clamp((p - 0.55) / 0.45, 0, 1)), on = (1 - rc);
      hip[O] = (-0.42 * ld) * on; knee[O] = (0.75 * ld) * on;                                     // standing leg: bent, weight on it
      hip[L] = (0.12 * ld * (1 - jb) - 1.0 * jb) * on; knee[L] = (1.1 * ld * (1 - jb) + 0.12 * jb) * on;   // tackling leg: cocked back, then shot out straight and low
      lean = (0.28 * ld + 0.14 * jb) * on; twist = (L ? 1 : -1) * (0.16 * ld + 0.12 * jb) * on; sway = 0; by = -0.07 * ld * on;
      sh = [-0.35 * on, -0.35 * on]; shz = [(0.35 + 0.45 * jb) * on + 0.08, -((0.35 + 0.45 * jb) * on + 0.08)]; el = [-0.5 * on, -0.5 * on]; headX = 0.35 * on; break; }
    case 'gkHold': sh = [-0.2, -0.2]; el = [-1.65, -1.65]; shz = [0.27, -0.27]; lean += 0.06; headX = 0.12 + Math.sin(c.t * 1.1) * 0.05; headY = Math.sin(c.t * 0.9) * 0.32; break;   // ball hugged at the chest, a glove on each side of it
    case 'gkCatch': { const p = clamp(c.ap || 0, 0, 1), S = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, dn = S(p / 0.34) * (1 - S((p - 0.42) / 0.5)), g = S((p - 0.3) / 0.45), L = 1 - clamp(c.hi || 0, 0, 1), m = (a, b) => a + (b - a) * g;   // she goes down to a low ball with both gloves behind it, scoops it up and rises with it hugged to the chest; a ball at the body is simply taken in
      hip = [-(0.4 + 0.75 * L) * dn, -(0.4 + 0.55 * L) * dn]; knee = [(0.7 + 0.75 * L) * dn, (0.7 + 0.95 * L) * dn]; lean = (0.12 + 0.62 * L) * dn + 0.06 * g; const w = S(p / 0.16); sh = [m(-(1.25 - 0.5 * L), -0.2) * w, m(-(1.25 - 0.5 * L), -0.2) * w]; el = [m(-(0.85 - 0.6 * L), -1.65) * w, m(-(0.85 - 0.6 * L), -1.65) * w]; shz = [0.2 + 0.07 * g, -0.2 - 0.07 * g]; headX = 0.2 + 0.2 * L * dn; break; }
    case 'dive': { const p = clamp(c.ap || 0, 0, 1), sd = c.side || 1, hi = c.hi === undefined ? 0.5 : c.hi, S = (x) => x * x * x * (x * (x * 6 - 15) + 10);   // load (crouch, arms back) -> push-off with the arms leading -> flight -> landing on the side, arms absorbing
      if (p < 0.12) { const l = S(p / 0.12); hip = [-0.55 * l, -0.55 * l]; knee = [0.95 * l, 0.95 * l]; lean = 0.25 * l; sh = [-0.55 + 0.2 * l, -0.55 + 0.2 * l]; shz = [0.5, -0.5]; el = [-0.75 - 0.2 * l, -0.75 - 0.2 * l]; by = -0.12 * l; sway = sd * 0.08 * l; twist = 0; headX = -0.05; break; }
      const ea = S(clamp((p - 0.08) / 0.3, 0, 1)), e = S(clamp((p - 0.12) / 0.4, 0, 1)), fl = Math.sin(clamp((p - 0.12) / 0.66, 0, 1) * Math.PI), lan = S(clamp((p - 0.7) / 0.3, 0, 1));
      sway = sd * (1.4 * e - 0.1 * lan); by = -0.48 * e + 0.04 * fl - 0.2 * S(clamp((p - 0.56) / 0.26, 0, 1)); const reachA = -(2.3 + 0.6 * hi) * ea + 0.5 * lan;
      sh = [reachA, reachA]; shz = [0.12 * sd + 0.16 * (1 - ea), 0.12 * sd - 0.16 * (1 - ea)]; el = [-0.15 - 0.3 * lan, -0.15 - 0.3 * lan];
      const tr = 0.85 * e, ld = 0.2 * e + 0.45 * fl;
      hip = [sd > 0 ? -0.2 - 0.3 * fl : -tr, sd > 0 ? -tr : -0.2 - 0.3 * fl]; knee = [sd > 0 ? 0.3 + ld : 0.85 * e, sd > 0 ? 0.85 * e : 0.3 + ld]; lean = 0.15 * (1 - e) - 0.1 * lan; twist = 0.1 * sd * e; headX = -0.12; headY = sd * 0.3 * e; lift = 0; break; }
    case 'gkGetupBall': { // dive and catch: lies with the ball locked between the gloves, arms still out -> draws it into the chest and curls round it -> gets up with it hugged, ending in the holding pose
      const q = clamp(c.ap || 0, 0, 1), sd = c.side || 1, SS = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, g1 = SS((q - 0.22) / 0.3), r1 = SS((q - 0.55) / 0.45), mid = Math.sin(r1 * Math.PI);
      sway = sd * 1.42 * (1 - r1); by = -0.68 * (1 - r1) - 0.16 * mid;
      const r2 = SS((q - 0.48) / 0.22);   // the ball comes down to the chest before she rises, so the gloves never cross her face
      sh = [-1.95 + 1.05 * g1 + 0.7 * r2, -1.95 + 1.05 * g1 + 0.7 * r2]; el = [-0.2 - 1.45 * g1, -0.2 - 1.45 * g1];
      shz = [0.12 * sd * (1 - r1) + (0.06 + 0.1 * g1) * (1 - r1) + 0.27 * r1, 0.12 * sd * (1 - r1) - (0.06 + 0.1 * g1) * (1 - r1) - 0.27 * r1];
      const tuck = g1 * (1 - r1);   // knees drawn up round the ball while still down
      hip = [(-0.6 - 0.4 * tuck) * (1 - r1) - 0.75 * mid, (-0.4 - 0.5 * tuck) * (1 - r1) - 0.75 * mid]; knee = [(0.8 + 0.6 * tuck) * (1 - r1) + 1.05 * mid, (0.6 + 0.7 * tuck) * (1 - r1) + 1.05 * mid];
      lean = 0.2 * tuck + 0.32 * mid + 0.06 * r1; twist = 0; headX = 0.25 * g1 * (1 - r1) + 0.12 * r1; headY = sd * 0.3 * (1 - r1); lift = 0; break; }
    case 'gkGetup': { const q = clamp(c.ap || 0, 0, 1), sd = c.side || 1, e = clamp((q - 0.4) / 0.6, 0, 1), s2 = e * e * (3 - 2 * e), mid = Math.sin(s2 * Math.PI);   // lies a moment, then pushes up with one hand and gets on his feet
      sway = sd * 1.42 * (1 - s2); by = -0.68 * (1 - s2) - 0.2 * mid; sh = [-2.2 * (1 - s2) - 0.2 * s2, -2.2 * (1 - s2) - 0.2 * s2]; shz = [0.12 * sd * (1 - s2) + 0.25 * s2, 0.12 * sd * (1 - s2) - 0.25 * s2]; el = [-0.15 - 0.4 * mid, -0.15 - 0.4 * mid];
      hip = [-0.6 * (1 - s2) - 0.7 * mid, -0.4 * (1 - s2) - 0.7 * mid]; knee = [0.8 * (1 - s2) + 1.0 * mid, 0.6 * (1 - s2) + 1.0 * mid]; lean = 0.35 * mid; twist = 0; headX = 0.1; headY = sd * 0.3 * (1 - s2); lift = 0; break; }
    case 'gkSave': { const p = clamp(c.ap || 0, 0, 1), sd = c.side || 1, hi = clamp(c.hi || 0, 0, 1), lat = clamp(c.lat2 || 0, -1, 1), S = (x) => x * x * x * (x * (x * 6 - 15) + 10), lowK = 1 - hi;   // set (hands up, knees bent) -> reach to the ball -> gather it into the chest (catch) or flick it away (parry) -> recover
      const ant = S(clamp(p / 0.14, 0, 1)), rch = S(clamp((p - 0.1) / 0.24, 0, 1)), rc = S(clamp((p - 0.72) / 0.28, 0, 1)), rs = -0.8 - 1.9 * hi, lead = sd > 0 ? 1 : 0, o = 1 - lead, step = Math.min(1, Math.abs(lat) * 1.3), fade = 1 - 0.75 * rc;
      const dip = (0.28 * ant + 0.5 * rch * (0.35 + 0.65 * lowK)) * fade; hip = [-dip * 0.8, -dip * 0.8]; knee = [dip * 1.5, dip * 1.5];
      hip[lead] -= 0.25 * rch * step * fade; knee[lead] += 0.12 * rch * step * fade; hip[o] += 0.12 * rch * step * fade;
      if (c.kind === 1) { const sw = S(clamp((p - 0.24) / 0.2, 0, 1)), ret = S(clamp((p - 0.56) / 0.4, 0, 1)), out = lead ? -1 : 1, arm = rs * rch * (1 - ret * 0.55) - 0.5 * ant * (1 - rch);
        sh = [(-0.5 - 0.5 * hi) * rch * (1 - ret) - 0.55 * ant * (1 - rch), (-0.5 - 0.5 * hi) * rch * (1 - ret) - 0.55 * ant * (1 - rch)]; sh[lead] = arm; el = [-0.75 * ant * (1 - rch) - 0.3 * rch, -0.75 * ant * (1 - rch) - 0.3 * rch]; el[lead] = -0.75 * ant * (1 - rch) - (0.12 + 0.3 * sw) * rch;
        shz = [0.4 * ant * (1 - rch) + 0.3 * rch, -0.4 * ant * (1 - rch) - 0.3 * rch]; shz[lead] = out * (0.4 * ant * (1 - rch) + (0.12 + 0.95 * sw) * (1 - ret * 0.7) * rch); shz[o] = -out * (0.4 * ant * (1 - rch) + 0.28 * rch);
        sway = sd * 0.28 * rch * (1 - ret * 0.7); lean = (0.1 * ant + (0.1 + 0.24 * lowK) * rch) * (1 - ret * 0.5); twist = 0; headX = 0.05; by = -(0.03 + 0.07 * lowK) * rch * fade; break; }
      const gt = S(clamp((p - 0.34) / 0.28, 0, 1)), rsv = (rs * rch * (1 - gt) - 0.7 * gt * rch) * (1 - rc * 0.4) - 0.55 * ant * (1 - rch), la = Math.max(0, lat), lb = Math.max(0, -lat), ge = (0.2 + 0 * gt);
      sh = [rsv, rsv]; el = [-0.75 * ant * (1 - rch) + (-0.15 - 2.1 * gt) * rch, -0.75 * ant * (1 - rch) + (-0.15 - 2.1 * gt) * rch];
      shz = [(0.4 * ant * (1 - rch) + (0.22 + 0.5 * lb - 0.25 * la) * (1 - gt * 0.4) * rch), -(0.4 * ant * (1 - rch) + (0.22 + 0.5 * la - 0.25 * lb) * (1 - gt * 0.4) * rch)];
      lean = (0.12 * ant + (0.16 + 0.36 * lowK + 0.22 * gt) * rch) * fade; sway = lat * 0.16 * rch * (1 - gt * 0.6); twist = 0; headX = 0.12; by = -(0.03 + 0.1 * lowK) * rch * fade; break; }
    case 'gkJump': { const p = clamp(c.ap || 0, 0, 1), up = Math.sin(p * Math.PI), r = Math.min(1, p * 3.5);   // vertical leap: arms straight up to the ball, one knee driving up
      sh = [-2.95 * r, -2.95 * r]; shz = [0.18, -0.18]; el = [-0.15, -0.15]; hip = [-0.35 * up, -1.0 * up]; knee = [0.55 * up, 1.4 * up]; lean = -0.06; twist = 0; sway = 0; headX = -0.35 * r; lift = 0; break; }
    case 'gkThrow': { const p = clamp(c.ap || 0, 0, 1), E2 = (x) => x * x * (3 - 2 * x), wu = E2(clamp(p / 0.45, 0, 1)), rl = E2(clamp((p - 0.45) / 0.2, 0, 1)), fo = clamp((p - 0.65) / 0.35, 0, 1);   // overarm throw with the right hand
      sh = [-0.85 + (-3.55 + 0.85) * wu + (3.55 - 1.5) * rl + 0.9 * fo, -0.85 - 0.6 * wu + 0.9 * rl]; el = [-0.9 * wu * (1 - rl) - 0.1, -0.5]; shz = [0.35 * (1 - rl), -0.25];
      hip = [-0.55 * wu + 0.25 * rl, 0.3 * wu - 0.2 * rl]; knee = [0.35 * wu, 0.25 + 0.3 * rl]; lean = -0.18 * wu + 0.42 * rl - 0.15 * fo; twist = -0.45 * wu + 0.75 * rl - 0.2 * fo; headX = 0.1; sway = 0; break; }
    case 'statue': sh = [0, -2.95]; el = [-0.1, 0]; hip = [0, 0]; knee = [0, 0]; lean = 0; twist = 0; by = 0; sway = 0; break;
    case 'pose': { const P = c.pose || {}; hip = (P.hip || [0, 0]).slice(); knee = (P.knee || [0, 0]).slice(); hipz = (P.hipz || [0, 0]).slice(); sh = (P.sh || [0, 0]).slice(); el = (P.el || [0, 0]).slice(); shz = (P.shz || [0.1, -0.1]).slice();   // a held pose for sculptures: c.pose gives every joint; seat:true seats the hips like driving
      lean = P.lean || 0; twist = P.twist || 0; by = P.by || 0; sway = P.sway || 0; headX = P.headX || 0; headY = P.headY || 0; break; }
  }
  // carrying a placard: the right arm stays raised, fist around the pole (not while cheering / pointing a tool)
  if (c.signArm && ['idle', 'walk', 'phone', 'talk', 'hold', 'run'].includes(mode)) { sh[1] = -2.55 + Math.sin(c.t * 2.2) * 0.05; el[1] = -0.2; shz[1] = 0.16; }
  // reaching over the shoulder into the backpack (taking a tool out / putting it back): c.reach 0..1
  if (c.reach > 0) { const r = c.reach * c.reach * (3 - 2 * c.reach); sh[1] += (-2.85 - sh[1]) * r; el[1] += (-2.25 - el[1]) * r; shz[1] += (0.42 - shz[1]) * r; twist += 0.38 * r; headY += 0.45 * r; headX += 0.12 * r; lean -= 0.06 * r; sh[0] += (0.25 - sh[0]) * r * 0.6; }
  // landing squash (absorbs impact through the knees)
  if (c.land > 0 && mode !== 'jump') { const q = Math.min(1, c.land / 0.15); hip = hip.map(v => v - 0.55 * q); knee = knee.map(v => v + 1.0 * q); lean += 0.18 * q; sh = sh.map(v => v - 0.3 * q); }
  const k = 1 - Math.exp(-dt * (mode === 'jump' ? 18 : mode === 'kick' || mode === 'pass' || mode === 'dive' || mode === 'slide' || mode === 'volley' || mode === 'header' || mode === 'bike' ? 26 : mode === 'gkReady' ? 60 : 13));   // keeper footwork targets are already continuous: follow them closely so the planted foot stays put
  const L = (o, ax, v) => { o.rotation[ax] += (v - o.rotation[ax]) * k; };
  for (let i = 0; i < 2; i++) { L(c.legs[i], 'x', hip[i]); L(c.legs[i], 'z', hipz[i]); L(c.knees[i], 'x', knee[i]); L(c.arms[i], 'x', sh[i]); L(c.arms[i], 'z', shz[i]); L(c.arms[i], 'y', shy[i]); L(c.elbows[i], 'x', el[i]);
    if (wry[i] !== null) { L(c.wrists[i], 'y', wry[i]); c._wry = true; } else if (c._wry) { L(c.wrists[i], 'y', 0); if (i && Math.abs(c.wrists[0].rotation.y) + Math.abs(c.wrists[1].rotation.y) < 0.002) c._wry = false; } }
  L(c.upper, 'x', lean); L(c.upper, 'y', twist); L(c.body, 'z', sway);
  if (c.nodX) headX += c.nodX;   // speech: a small dip of the head with the stressed syllables
  L(c.head, 'y', -twist * 0.7 + headY); L(c.head, 'x', headX); L(c.headAnchor, 'x', headX); L(c.headAnchor, 'y', -twist * 0.7 + headY);
  // feet: keep soles parallel to the ground on the support leg, toe down on the swing leg
  const contact = !['bike', 'drive', 'ride', 'scooter', 'statue', 'pose', 'enter', 'jump', 'slide', 'getup', 'dive', 'gkGetup', 'gkGetupBall'].includes(mode);
  if (c.ankles) for (let i = 0; i < 2; i++) {
    const legA = c.legs[i].rotation.x + c.knees[i].rotation.x;
    const swing = moving && contact ? Math.max(0, Math.sin(c.phase + 1.9 + i * Math.PI)) : 0;
    const want = mode === 'jump' ? 0.35 : mode === 'slide' || mode === 'kick' ? 0.25 : mode === 'ride' || mode === 'drive' ? -legA * 0.5 : -legA + swing * 0.45 * w;
    c.ankles[i].rotation.x += (want - c.ankles[i].rotation.x) * k;
  }
  if (contact) {
    // ground contact from leg kinematics: the lowest foot always touches the floor (no sinking)
    let reach = 0;
    for (let i = 0; i < 2; i++) { const a = c.legs[i].rotation.x, b = a + c.knees[i].rotation.x; reach = Math.max(reach, 0.44 * Math.cos(a) * Math.cos(c.arms ? 0 : 0) + 0.475 * Math.cos(b)); }
    c.body.position.y = reach - 0.905 + lift;
  } else c.body.position.y += (by - c.body.position.y) * Math.min(1, dt * 16);
  if (mode === 'ride' && c.pedalPts && !c.glb) rideLegsIK(c);
  c.mode = mode; if (typeof MOVES !== 'undefined') MOVES.direct(c, dt, speed, mode);
  if (c.glb && (!c.glbScene || c.glbScene.visible)) syncGlb(c);
}

// ---------- outfits per archetype
function outfit(kind, female = Math.random() < 0.5) {
  const skin = pick(SKINS), F = female;
  const base = {kind, skin, female:F, hair:pick(HAIRS), eye:pick([0x3b2414, 0x2a4a2a, 0x2b4a7a, 0x5a3a1a])};
  const style = F ? pick(['long', 'pony', 'bun', 'bob', 'wavy', 'curly', 'longer']) : pick(['short', 'textured', 'buzz', 'curly', 'short']);
  const denim = {tex:'denim', a:pick(['#2d4a78', '#3b5b8f', '#1f3456'])};
  switch (kind) {
    case 'retiree': return Object.assign(base, {hair:pick([0xd9d9d9, 0xbfbfbf, 0xeeeeee]), style:F ? 'bun' : 'elder', top:pick([0x9fbfb7, 0xe8dca8, 0xd9a8b2, {tex:'floral', a:'#8fb0a8', b:'#d9a8b2'}]), bottom:F ? 'skirt' : 'pants', legs:F ? 0x6a5a8a : 0xb8a27c, extras:['glasses'].concat(Math.random() < 0.6 ? ['cane'] : [])});
    case 'worker': return Object.assign(base, {style, top:pick([0x2f5d8f, 0xe8e8e8, 0x8f3a34, 0x4a5a3a]), legs:denim, vest:Math.random() < 0.4 ? 0xe86a10 : null, hat:Math.random() < 0.3 ? 'helmet' : null, shoes:'boots'});
    case 'business': return Object.assign(base, {style:F ? pick(['bun', 'bob', 'pony']) : 'short', top:pick([0xf0f0f0, 0xdfe8f2]), jacket:pick([0x1f2a3a, 0x2f3238, 0x3a2f2a]), sleeve:pick([0x1f2a3a, 0x2f3238]), longSleeve:true, legs:0x1f2a3a, bottom:F ? 'skirt' : 'pants', extras:F ? ['briefcase'] : ['tie', 'briefcase'], tieColor:pick([0x8a1c1c, 0x1d3f7a]), shoes:0x111111});
    case 'bather': return F ? Object.assign(base, {style, top:'skin', bra:pick([0xc8203a, 0x1d6f4a, 0xe0a800, 0x1d5f9f, 0xe06010]), bottom:'bikini', legs:pick([0xc8203a, 0x1d6f4a, 0xe0a800, 0x1d5f9f]), shoes:'flip', extras:Math.random() < 0.5 ? ['shades'] : []})
                              : Object.assign(base, {style, top:'skin', bottom:'trunks', legs:pick([{tex:'floral', a:'#1d5f9f', b:'#e0a800'}, 0xe06010, 0x1d6f4a, {tex:'stripes', a:'#ffffff', b:'#1d4f9f'}]), shoes:'flip', extras:Math.random() < 0.5 ? ['shades'] : []});
    case 'student': return Object.assign(base, {style, top:pick([0xf2f2f2, 0x5a4a8a, 0x2f6b4a, 0xd8b030, 0x2f6a9f]), legs:denim, bottom:F && Math.random() < 0.4 ? 'skirt' : 'pants', extras:['backpack', 'books'], packColor:pick([0x8a1c1c, 0x1d3f7a, 0x111111, 0x5a5a5a]), shoes:0xf0f0f0});
    case 'skater': return Object.assign(base, {style, top:pick([0x333333, 0xb0501a, 0x2f5d8f]), bottom:'shorts', legs:{tex:'denim', a:'#4a6a95'}, hat:'beanie', hatColor:pick([0x8a1c1c, 0x111111, 0x2f5a3a]), extras:['skateboard'], shoes:0xf0f0f0});
    case 'rocker': return Object.assign(base, {style:F ? 'longer' : pick(['long', 'textured']), hair:pick([0x111111, 0x3b2a1e, 0x8a6a45]), top:0x141414, jacket:0x1a1a1a, sleeve:0x1a1a1a, longSleeve:true, legs:0x1a1a22, shoes:'boots', bootColor:0x111111, guitar:true});
    case 'cowboy': return Object.assign(base, {style:F ? 'pony' : 'short', top:{tex:'plaid', a:'#2b4f8f', b:'#0d2a5a', c:'#ddd'}, longSleeve:true, legs:denim, hat:'cowboy', shoes:'boots', beard:!F && Math.random() < 0.4 ? base.hair : null});
    case 'geek': return Object.assign(base, {style, top:pick([0x4a4a4a, 0x2b4f8f, 0x5a3a7a]), longSleeve:true, legs:denim, extras:['glasses', 'laptop']});
    case 'owner': return Object.assign(base, {style, top:pick([0xf0f0f0, 0x9fbfb7]), legs:0x3b3f46, extras:['apron'], apronColor:pick([0x8a1c1c, 0x2f6b4a, 0x1d4f8a])});
    case 'uni': return Object.assign(base, {style, top:pick([{tex:'stripes', a:'#f2f2f2', b:'#1d3f7a'}, 0x7a2a2a, 0x2f4f6f, 0xe0d6c0, 0x3f5f3f]), longSleeve:Math.random() < 0.5, legs:pick([denim, 0xb8a27c, 0x2a2f3a]), extras:['backpack', Math.random() < 0.5 ? 'glasses' : 'books'], packColor:pick([0x2a2a2a, 0x5a3a1a, 0x1d3f7a]), shoes:pick([0xf0f0f0, 0x6a4a2a])});
    case 'shopkeeper': return Object.assign(base, {style, top:pick([0xf0f0f0, 0xd8d0b8, {tex:'stripes', a:'#ffffff', b:'#2f6b4a'}]), legs:pick([0x3b3f46, 0x5a4a3a]), extras:['apron'], apronColor:pick([0x8a1c1c, 0x2f6b4a, 0x1d4f8a, 0x5a3a1a]), shoes:0x2a2a2a});
    case 'grandpa': return Object.assign(base, {female:false, hair:pick([0xd9d9d9, 0xbfbfbf, 0xeeeeee]), style:'elder', top:pick([{tex:'plaid', a:'#8a7a5a', b:'#5a4a3a', c:'#ddd'}, 0xb8b0a0, 0x7a8a9a]), longSleeve:true, legs:pick([0x7a6a5a, 0x3b3f46, 0xb8a27c]), hat:Math.random() < 0.4 ? 'beret' : null, hatColor:0x3a3a3a, extras:['glasses'].concat(Math.random() < 0.7 ? ['cane'] : []), beard:Math.random() < 0.3 ? 0xdddddd : null, shoes:0x3a2a1a});
    case 'grandma': return Object.assign(base, {female:true, hair:pick([0xd9d9d9, 0xbfbfbf, 0xeeeeee, 0xc8c0b8]), style:pick(['bun', 'bob', 'curly']), top:pick([{tex:'floral', a:'#7a8fa8', b:'#d9a8b2'}, 0xb894a8, 0x8fa89f, 0xd8c8a8]), longSleeve:true, bottom:'skirt', legs:pick([0x5a4a6a, 0x3a4a5a, 0x6a5a4a]), extras:['glasses'].concat(Math.random() < 0.4 ? ['cane'] : []), shoes:0x2a2a2a});
    case 'lawyer': return Object.assign(base, {style:F ? pick(['bun', 'bob', 'pony']) : 'short', top:0xf4f4f4, jacket:pick([0x1a1d24, 0x24282f, 0x2a2f3d]), sleeve:0x1a1d24, longSleeve:true, legs:0x1a1d24, bottom:F ? 'skirt' : 'pants', extras:F ? ['briefcase', 'glasses'] : ['tie', 'briefcase'], tieColor:pick([0x3a1a4a, 0x1d3f7a, 0x5a1a1a]), shoes:0x0d0d0d});
    case 'engineer': return Object.assign(base, {style, top:pick([0xdfe8f2, 0xf0f0f0, 0x9fb4c8]), longSleeve:true, legs:pick([0x3b3f46, 0xb8a27c, denim]), vest:0xf2c200, hat:'helmet', hatColor:0xf4f4f4, extras:['laptop'], shoes:'boots'});
    case 'mason': return Object.assign(base, {female:false, style:pick(['buzz', 'short', 'curly']), top:pick([0x8a8a8a, 0xe8e8e8, 0x5a6a7a, 0xa85a2a]), legs:pick([{tex:'denim', a:'#5a6a85'}, 0x6a6a5a]), vest:Math.random() < 0.5 ? 0xe86a10 : null, hat:Math.random() < 0.6 ? 'helmet' : 'cap', hatColor:pick([0xf2c200, 0xe86a10, 0xf4f4f4]), gloves:0x9a8a6a, shoes:'boots', bootColor:0x5a4a3a});
    case 'artist': return Object.assign(base, {style:F ? pick(['curly', 'wavy', 'longer', 'bun']) : pick(['textured', 'long', 'curly']), top:pick([0x1a1a1a, 0xc87a2a, 0x2a4a6a, 0x6a2a3a]), longSleeve:Math.random() < 0.5, legs:pick([0x1a1a22, denim, 0x5a4a3a]), hat:Math.random() < 0.4 ? 'beret' : null, hatColor:pick([0x1a1a1a, 0x8a1c1c]), extras:['scarf'].concat(Math.random() < 0.5 ? ['glasses'] : []), scarfColor:pick([0xc8203a, 0xe0a800, 0x2f6b4a, 0x5a3a7a]), shoes:0x2a2a2a});
    case 'crowd': return Object.assign(base, {style, top:pick([0x2f6b4a, 0xd8b030, 0xf2f2f2, 0x2f5d8f, 0x8f3a34, 0xb0501a, 0x5a5a5a]), legs:pick([denim, 0x2a2f3a, 0xe8e2d0, 0x3b3f46]), bottom:F && Math.random() < 0.3 ? 'skirt' : 'pants'});
  }
  return base;
}

// ---------- vehicles: extruded side profiles + PBR paint
// vehicles: see vehicles.js (makeVehicle)

// ---------- hero tools: carried in the backpack, taken out when used and put back afterwards
function giveTools(c) {
  if (c.tools) return c.tools; const out = giveTools0(c); if (c.glb) glbAdoptTools(c); return out;
}
function giveTools0(c) {
  const T = c.tools = {}, H = c.handR, add = (name, build) => { const g = new THREE.Group(); build(g); g.visible = false; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); H.add(g); T[name] = g; };
  const part = (g, geo, mat, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const m = mesh(geo, mat, g, x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.rotation.z = rz; return m; };
  const dark = toon(0x16181c, {roughness:0.5}), red = toon(0xc8141e, {roughness:0.35, metalness:0.3}), steel = toon(0xc8ccd0, {metalness:0.8, roughness:0.3});
  if (c.megaMesh) { c.megaMesh.forEach(m => m.visible = false); const g = new THREE.Group(); H.add(g); c.megaMesh.forEach(m => { g.add(m); m.visible = true; }); g.visible = false; // megaphone: horn, grip, trigger, rim, strap ring
    part(g, CG.cyl, toon(0xd6001c), 0, -0.325, 0.03, 0.095, 0.02, 0.095); part(g, CG.cyl, dark, 0, -0.07, 0.03, 0.045, 0.05, 0.045); part(g, CG.box, dark, 0, -0.06, -0.03, 0.03, 0.03, 0.09); T.mega = g; }
  add('phone', g => { part(g, CG.box, dark, 0, -0.1, 0.03, 0.074, 0.15, 0.011); part(g, CG.box, stdMat({color:0x0a1420, emissive:0x4aa0e0, emissiveIntensity:0.9, roughness:0.15}), 0, -0.1, 0.0365, 0.066, 0.138, 0.002);
    part(g, CG.cyl, toon(0x0a0a0a, {metalness:0.6}), 0.02, -0.15, 0.022, 0.011, 0.006, 0.011, Math.PI / 2); part(g, CG.box, toon(0x2a7ad0, {roughness:0.6}), 0, -0.1, 0.024, 0.078, 0.154, 0.004); });
  add('ext', g => { part(g, CG.cyl, red, 0, -0.1, 0.05, 0.055, 0.3, 0.055); part(g, CG.sph, red, 0, 0.05, 0.05, 0.055, 0.035, 0.055); part(g, CG.cyl, steel, 0, 0.09, 0.05, 0.02, 0.05, 0.02);
    part(g, CG.box, dark, 0, 0.12, 0.08, 0.025, 0.02, 0.12); part(g, CG.box, dark, 0, 0.1, 0.09, 0.02, 0.015, 0.1, 0.3); part(g, CG.cyl, toon(0xf2f2f2), 0, -0.08, 0.106, 0.04, 0.09, 0.012); // label
    part(g, CG.cyl, dark, 0.05, 0.02, 0.1, 0.012, 0.22, 0.012, 1.2); part(g, CG.cone, dark, 0.05, -0.02, 0.24, 0.035, 0.12, 0.035, Math.PI / 2); part(g, CG.cyl, toon(0xf2c400), 0, 0.075, 0.05, 0.03, 0.012, 0.03); });
  add('pistol', g => { const body = toon(0x1fa0e0, {roughness:0.35}), org = toon(0xff7a10, {roughness:0.4}); part(g, CG.box, body, 0, -0.07, 0.1, 0.045, 0.07, 0.24); part(g, CG.box, org, 0, -0.13, 0.03, 0.04, 0.1, 0.055, -0.25);
    part(g, CG.cyl, org, 0, -0.07, 0.25, 0.014, 0.07, 0.014, Math.PI / 2); part(g, CG.sph, stdMat({color:0x9ae0ff, transparent:true, opacity:0.75, roughness:0.1}), 0, 0.0, 0.06, 0.05, 0.05, 0.08); part(g, CG.cyl, org, 0, 0.045, 0.06, 0.018, 0.02, 0.018);
    part(g, CG.box, toon(0xf2c400), 0, -0.115, 0.085, 0.012, 0.035, 0.012); part(g, CG.box, org, 0, -0.07, 0.16, 0.05, 0.03, 0.05); });
  for (const n of ['ext', 'pistol']) { T[n].rotation.x = Math.PI / 2; T[n].position.set(0, -0.06, n === 'ext' ? 0.0 : 0.07); } // barrel / nozzle along the forearm
  add('violin', g => { part(g, CG.cyl, toon(0x3a2a1a), 0, -0.08, 0.3, 0.006, 0.66, 0.006, Math.PI / 2); part(g, CG.box, toon(0xf4f0e0), 0, -0.072, 0.3, 0.004, 0.004, 0.6); part(g, CG.box, dark, 0, -0.08, 0.0, 0.016, 0.02, 0.05); // bow
    const v = new THREE.Group(), wood = toon(0x9a4a1e, {roughness:0.3}); part(v, CG.sph, wood, 0, 0, 0.16, 0.085, 0.022, 0.1); part(v, CG.sph, wood, 0, 0, 0.3, 0.1, 0.024, 0.11); part(v, CG.box, dark, 0, 0.012, 0.02, 0.022, 0.012, 0.3); part(v, CG.box, wood, 0, 0.0, -0.14, 0.03, 0.03, 0.05);
    part(v, CG.box, toon(0xe8e0c8), 0, 0.03, 0.2, 0.03, 0.02, 0.006); v.position.set(0, -0.1, 0.02); v.rotation.set(-0.5, 0, 0.3); v.visible = false; v.traverse(m => { if (m.isMesh) m.castShadow = true; }); c.handL.add(v); g.userData.mate = v;
    accLoad('models/violin.glb', sc => { const vb = sc.getObjectByName('violin'), bw = sc.getObjectByName('bow'), S = 0.68;   // the modelled violin and bow replace the simple shapes
      v.children.forEach(m => { m.visible = false; m.userData.accHidden = 1; }); g.children.forEach(m => { m.visible = false; m.userData.accHidden = 1; });
      if (vb) { vb.position.set(0, 0, 0.13); vb.rotation.set(-Math.PI / 2, 0, 0); vb.scale.setScalar(S); v.add(vb); }   // neck in the left hand, body under the chin
      if (bw) { bw.position.set(0, -0.08, 0.3); bw.rotation.set(Math.PI / 2, 0, 0); bw.scale.setScalar(S); g.add(bw); } }); });
  // the backpack itself (if the outfit has none): body, front pocket, flap, straps
  if ((!c.opts.extras || !c.opts.extras.includes('backpack')) && !c.opts.glb) { const col = toon(c.opts.packColor || 0x2b4a6a, {roughness:0.85}), col2 = toon(0x1a2e44, {roughness:0.85}); const U = c.upper;
    const b = mesh(CG.box, col, U, 0, 0.27, -0.145); b.scale.set(0.27, 0.34, 0.12); const pk = mesh(CG.box, col2, U, 0, 0.2, -0.215); pk.scale.set(0.19, 0.16, 0.04); const fl = mesh(CG.box, col2, U, 0, 0.43, -0.15); fl.scale.set(0.28, 0.05, 0.13);
    for (const s of [-1, 1]) { const st = mesh(CG.box, col2, U, s * 0.1, 0.3, 0.085); st.scale.set(0.035, 0.34, 0.012); [b, pk, fl, st].forEach(m => m.castShadow = true); } }
  return T;
}
