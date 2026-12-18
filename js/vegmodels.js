'use strict';
/* =====================================================================
   Vegetation models: the Tripo trees, palms, bushes and plants, reduced
   offline and shipped as models/veg/<name>.png (base centred on the
   origin, height 1). Each map loads the ones it uses before it is built
   (VM.use); VEG.tree / palm / bush / pot / rosette then hand out the model
   that fits the call, or the procedural shape when none fits or a file did
   not load. Far from the camera, big groups switch to impostors (one atlas
   per map, models/veg/imp_<map>).
   js/veg.js itself is not changed.
   ===================================================================== */
const VM = {ctx:null, A:{}, state:{}, n:{}};
VM.FILE = {A1:'A1_platano', A2:'A2_jacaranda', A3:'A3_laranjeira', A4:'A4_arvore_praca_redonda', A5:'A5_arvore_copa_larga', A6:'A6_ginkgo', A7:'A7_sofora', A8:'A8_choupo', A9:'A9_salgueiro',
  A10:'A10_figueira_bengala', A11:'A11_nim', A12:'A12_arvore_connaught', A13:'A13_carvalho_vivo', A14:'A14_extremosa', A15:'A15_samauma', A16:'A16_subbosque_amazonico', A17:'A17_embauba',
  A18:'A18_ipe_amarelo', A19:'A19_quaresmeira', A20:'A20_mata_atlantica', A21:'A21_arvore_rua_rio', P1:'P1_coqueiro', P2:'P2_acaizeiro', P3:'P3_tamareira', P4:'P4_palmeira_leque',
  B1:'B1_arbusto_florido', B2:'B2_moita_trepadeira', B3:'B3_arbusto_canteiro', B4:'B4_sebe', B5:'B5_arbusto_fundacao', C1:'C1_heliconia', C2:'C2_samambaia', C3:'C3_touceira_capim',
  C4:'C4_planta_folhas_largas', C5:'C5_espada_sao_jorge', C6:'C6_bananeira', C7:'C7_arbusto_em_vaso', C8:'C8_topiaria_bola', C9:'C9_flores_em_vaso', C10:'C10_samambaia_em_vaso', M1:'M1_copas_mata_atlantica', M2:'M2_copas_amazonicas', M3:'M3_copa_florida'};
// per map: which models it uses and how. 'hi': the detailed model everywhere; 'imp': the detailed model near the camera and, beyond, an impostor
// (a camera-facing card showing that same model photographed from 8 sides, 2 triangles; VM.lodTick hands each copy to one or the other);
// 'impo': impostor only. No decimated middle step: thinning the leaves further left holes and shards. A map not listed keeps the procedural vegetation.
VM.SETS = {
  opening:{P1:'hi', C7:'hi'},
  downhill:{P1:'imp', P2:'imp', A4:'hi', A21:'imp', A17:'imp', A18:'imp', A19:'imp', A20:'imp', M1:'impo', B1:'hi', B2:'imp', C1:'hi', C2:'hi', C4:'hi', C6:'hi', C9:'hi', C10:'hi'},
  rio:{P1:'imp', B1:'hi', B2:'hi', B3:'imp'},
  amazon:{A15:'imp', A16:'imp', M2:'impo', B2:'hi', P1:'hi', P2:'hi', C1:'hi', C2:'hi', C4:'hi', C6:'hi'},
  houston:{P4:'hi', A13:'imp', A14:'imp'},
  barcelona:{A1:'hi', A3:'hi', A4:'hi', A5:'hi', P3:'hi', B3:'hi', C4:'hi', C9:'hi', C10:'hi'},
  paris:{A1:'hi'},
  ba:{A1:'hi', A2:'hi'},
  delhi:{A10:'hi', A11:'hi', A12:'hi', P3:'hi', C8:'hi', C9:'hi', C10:'hi'},
  china:{A4:'hi', A5:'hi', A6:'hi', A7:'imp', A8:'hi', A9:'hi'},
  geneva:{C7:'hi', C10:'hi'}};
// street trees whose crown starts low: the trunk is lengthened so the crown clears people and the camera ([foliage starts at, raise it to], in model heights)
VM.LIFT = {A1:[0.31, 0.5]};
VM.V = '20261218e';   // bump when the model files change
VM.url = (code) => 'models/veg/' + VM.FILE[code] + '.png';
VM.urls = (code, mode) => mode === 'impo' ? [] : [VM.url(code)];
// impostor atlases, one per map: rows = models, 8 columns = views around the model; colour (JPEG) and cut-out (grayscale PNG) apart
VM.IMPS = {downhill:{file:'models/veg/imp_downhill', rows:9, codes:{A20:{row:0, S:1.030}, A17:{row:1, S:1.030}, A18:{row:2, S:1.030}, A19:{row:3, S:1.030}, A21:{row:4, S:1.030}, P2:{row:5, S:1.030}, M1:{row:6, S:1.030}, B2:{row:7, S:1.164}, P1:{row:8, S:1.030}}},
  amazon:{file:'models/veg/imp_amazon', rows:3, codes:{A15:{row:0, S:1.030}, A16:{row:1, S:1.030}, M2:{row:2, S:1.294}}},
  rio:{file:'models/veg/imp_rio', rows:2, codes:{P1:{row:0, S:1.030}, B3:{row:1, S:1.035}}},
  houston:{file:'models/veg/imp_houston', rows:2, codes:{A13:{row:0, S:1.246}, A14:{row:1, S:1.030}}},
  china:{file:'models/veg/imp_china', rows:1, codes:{A7:{row:0, S:1.030}}}};
// where the detailed model gives way to the impostor ([a, b] -> a + b * height, in metres)
VM.RANGE = {imp:[14, 2.0]};
// foliage is two-sided: back faces keep the front normal (no dark undersides from the double-side flip)
VM.mat = (map) => { if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; }
  const m = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), side:THREE.DoubleSide, toneMapped:false});
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')); };
  m.customProgramCacheKey = () => 'vegfol'; return m; };
// the files store quantized vertices (KHR_mesh_quantization: int16 positions, int8 normals, uint16 UVs); unpack them once into floats
VM.deq = (me) => { const geo = me.geometry;
  for (const k of ['position', 'normal', 'uv']) { const a = geo.attributes[k]; if (!a) continue; const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (arr instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const S = !a.normalized ? 1 : arr instanceof Int16Array ? 1 / 32767 : arr instanceof Int8Array ? 1 / 127 : arr instanceof Uint16Array ? 1 / 65535 : arr instanceof Uint8Array ? 1 / 255 : 1, n = a.count, d = a.itemSize, out = new Float32Array(n * d), get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) out[i * d + c] = Math.max(-1, get[c].call(a, i) * S);
    geo.setAttribute(k, new THREE.Float32BufferAttribute(out, d)); }
  me.updateMatrixWorld(true); if (!me.matrixWorld.equals(new THREE.Matrix4())) geo.applyMatrix4(me.matrixWorld);
  const nr = geo.attributes.normal; if (nr) { const v = new THREE.Vector3(); for (let i = 0; i < nr.count; i++) { v.fromBufferAttribute(nr, i).normalize(); nr.setXYZ(i, v.x, v.y, v.z); } } };
// each model travels as a grayscale PNG holding the .glb bytes (the host serves images, and PNG's deflate shrinks the vertex data):
// the file is read as bytes and inflated here, never drawn to a canvas, so nothing can alter it; a checksum guards it anyway
VM.unpng = async (b) => {
  const u32 = (p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; let p = 8, W = 0, H = 0; const parts = [];
  while (p + 8 <= b.length) { const n = u32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (t === 'IHDR') { W = u32(p + 8); H = u32(p + 12); } else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n)); else if (t === 'IEND') break; p += 12 + n; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  if (raw.length < H * (W + 1)) throw Error('short');
  const out = new Uint8Array(W * H); for (let y = 0; y < H; y++) { if (raw[y * (W + 1)] !== 0) throw Error('filter'); out.set(raw.subarray(y * (W + 1) + 1, (y + 1) * (W + 1)), y * W); }
  if (out[0] !== 86 || out[1] !== 69 || out[2] !== 71 || out[3] !== 49) throw Error('magic');
  const dv = new DataView(out.buffer), len = dv.getUint32(4, true), sum = dv.getUint32(8, true), g = out.subarray(12, 12 + len); let h = 0x811c9dc5;
  for (let i = 0; i < g.length; i++) h = Math.imul(h ^ g[i], 0x01000193) >>> 0;
  if (h !== sum) throw Error('checksum'); return g.slice().buffer; };
VM.load1 = (url, done) => { if (VM.state[url]) return done(); VM.state[url] = 'wait';
  let fin = false; const end = () => { if (fin) return; fin = true; if (VM.state[url] === 'wait') VM.state[url] = 'fail'; done(); }; setTimeout(end, 30000);
  if (typeof DecompressionStream === 'undefined') { VM.state[url] = 'fail'; return end(); }   // very old browsers keep the procedural plants
  fetch(url + '?v=' + VM.V).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(ab => VM.unpng(new Uint8Array(ab))).then(buf => {
    new THREE.GLTFLoader().parse(buf, '', gl => { try { let me = null; gl.scene.traverse(o => { if (o.isMesh && !me) me = o; });
      if (me) { VM.deq(me);   // plain float attributes, node scale applied
        const lf = VM.LIFT[Object.keys(VM.FILE).find(c => url.indexOf('/' + VM.FILE[c] + '.') > 0)];
        if (lf) { const pa = me.geometry.attributes.position, [a0, b0] = lf; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setY(i, y < a0 ? y * b0 / a0 : y - a0 + b0); } pa.needsUpdate = true; }
        me.geometry.computeBoundingBox(); me.geometry.computeBoundingSphere(); const bb = me.geometry.boundingBox;
        VM.A[url] = {geo:me.geometry, mat:VM.mat(me.material.map), w:Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z)}; VM.state[url] = 'ok'; } } catch (e) { console.warn('veg', url, e); } end(); }, e => { console.warn('veg', url, e); end(); }); })
    .catch(e => { console.warn('veg', url, e); end(); }); };
VM.impUrls = (ctx) => VM.IMPS[ctx] ? [VM.IMPS[ctx].file + '.jpg', VM.IMPS[ctx].file + '_a.png'] : [];
VM.loadTex = (url, done) => { if (VM.state[url]) return done(); VM.state[url] = 'wait'; let fin = false; const end = () => { if (fin) return; fin = true; if (VM.state[url] === 'wait') VM.state[url] = 'fail'; done(); };
  setTimeout(end, 30000); new THREE.TextureLoader().load(url + '?v=' + VM.V, t => { t.anisotropy = 4; VM.T[url] = t; VM.state[url] = 'ok'; end(); }, undefined, () => end()); };
VM.T = {};
VM.ready = (ctx) => { const S = VM.SETS[ctx]; if (S && [].concat(...Object.keys(S).map(c => VM.urls(c, S[c])), VM.impUrls(ctx)).some(u => !VM.state[u] || VM.state[u] === 'wait')) return false; VM.ctx = ctx; VM.n = {}; VM.pend = {}; return true; };
VM.use = (ctx, done) => { // load the models of this map (a small note on screen meanwhile), then build it
  if (VM.ready(ctx)) return done(); const S = VM.SETS[ctx], list = [].concat(...Object.keys(S).map(c => VM.urls(c, S[c]))), tex = VM.impUrls(ctx); let left = list.length + tex.length;
  let sp = document.getElementById('vmLoad'); if (!sp) { sp = document.createElement('div'); sp.id = 'vmLoad'; sp.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:99;padding:10px 18px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 15px system-ui,sans-serif'; sp.textContent = '⏳ 🌴 🌳 🌿 …'; document.body.appendChild(sp); }
  const one = () => { if (--left > 0) return; sp.remove(); VM.ready(ctx); done(); };
  list.forEach(u => VM.load1(u, one)); tex.forEach(u => VM.loadTex(u, one)); };
// the model a call gets ('imp' and 'hi': the detailed one; lodTick trades it for the impostor away from the camera)
VM.get = (code) => { const S = VM.SETS[VM.ctx]; if (!S || !S[code] || S[code] === 'impo') return null; return VM.A[VM.url(code)] || null; };
// the impostor of a model on this map, if its atlas loaded
VM.imp = (code) => { const S = VM.SETS[VM.ctx], I = VM.IMPS[VM.ctx]; if (!S || !I || !I.codes[code] || (S[code] !== 'imp' && S[code] !== 'impo')) return null;
  const [cu, au] = VM.impUrls(VM.ctx); return VM.T[cu] && VM.T[au] ? {col:VM.T[cu], alpha:VM.T[au], rows:I.rows, row:I.codes[code].row, S:I.codes[code].S} : null; };
VM.hasImp = (code) => !!VM.imp(code);
// one model as a group (base on the origin): height H, turned at random, a little size variety; bake() turns copies into one instanced draw
VM.make = (code, H, o = {}) => { const A = VM.get(code); if (!A) return null; const g = new THREE.Group(), m = new THREE.Mesh(A.geo, A.mat), sw = H * (o.sw || 1) * rand(0.92, 1.08);
  m.scale.set(sw, H, sw); m.rotation.y = Math.random() * 6.283; m.castShadow = o.cast !== false; m.receiveShadow = true; m.userData.vm = code; g.add(m); g.userData.vm = code; VM.n[code] = (VM.n[code] || 0) + 1; return g; };
// many copies without scene objects (forests): base at (x, y, z), height H, yaw, width factor; VM.lodScan turns them into batches
VM.pend = {};
VM.place = (code, x, y, z, H, yaw = Math.random() * 6.283, sw = 1) => { if (!VM.get(code) && !VM.imp(code)) return false; const w = H * sw, c = Math.cos(yaw), sn = Math.sin(yaw);
  (VM.pend[code] || (VM.pend[code] = [])).push(c * w, 0, -sn * w, 0, 0, H, 0, 0, sn * w, 0, c * w, 0, x, y, z, 1); VM.n[code] = (VM.n[code] || 0) + 1; return true; };
VM.has = (code) => !!VM.get(code);
VM.width = (code) => { const A = VM.get(code); return A ? A.w : 1; };
// ---------------------------------------------------------------- impostors
VM.impGeo = null;
VM.impMat = (I, near) => { const m = new THREE.ShaderMaterial({fog:true, toneMapped:false,
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uCol:{value:null}, uAlpha:{value:null}, uRow:{value:0}, uRows:{value:1}, uS:{value:1}, uNear:{value:new THREE.Vector3()}}]),
    vertexShader:`uniform float uRow, uRows, uS; uniform vec3 uNear; varying vec2 vUv0, vUv1; varying float vW;
#include <fog_pars_vertex>
void main() { vec3 ip = instanceMatrix[3].xyz, ax = instanceMatrix[0].xyz; float sx = length(ax), sy = length(instanceMatrix[1].xyz), yaw = atan(-ax.z, ax.x);
  vec3 toCam = cameraPosition - ip; if (uNear.z > 0.5 && length(toCam) < uNear.x + uNear.y * sy) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv0 = vUv1 = vec2(0.0); vW = 0.0; return; }
  vec2 d = normalize(toCam.xz + vec2(1e-4, 0.0)); vec3 right = vec3(d.y, 0.0, -d.x);
  vec3 wp = ip + right * (position.x * uS * sx) + vec3(0.0, position.y * uS * sy, 0.0);
  float a = (atan(d.x, d.y) - yaw) / 6.2831853 * 8.0, k0 = floor(a); vW = a - k0; k0 = mod(k0, 8.0); float k1 = mod(k0 + 1.0, 8.0), v = (uRows - 1.0 - uRow + uv.y) / uRows;
  vUv0 = vec2((k0 + uv.x) / 8.0, v); vUv1 = vec2((k1 + uv.x) / 8.0, v);   /* the two photographs either side of the view, blended: no jump from one to the next */
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader:`uniform sampler2D uCol, uAlpha; varying vec2 vUv0, vUv1; varying float vW;
#include <fog_pars_fragment>
void main() { float a0 = texture2D(uAlpha, vUv0).r * (1.0 - vW), a1 = texture2D(uAlpha, vUv1).r * vW; if (a0 + a1 < 0.45) discard;
  vec3 c = (sRGBToLinear(texture2D(uCol, vUv0)).rgb * a0 + sRGBToLinear(texture2D(uCol, vUv1)).rgb * a1) / (a0 + a1); gl_FragColor = vec4(c, 1.0);
#include <encodings_fragment>
#include <fog_fragment>
}`});
  m.uniforms.uCol.value = I.col; m.uniforms.uAlpha.value = I.alpha; m.uniforms.uRow.value = I.row; m.uniforms.uRows.value = I.rows; m.uniforms.uS.value = I.S; if (near) m.uniforms.uNear.value.set(near[0], near[1], 1); return m; };
VM.impBatch = (I, mats, n, near) => { if (!VM.impGeo) { VM.impGeo = new THREE.PlaneGeometry(1, 1); VM.impGeo.translate(0, 0.5, 0); }
  const im = new THREE.InstancedMesh(VM.impGeo, VM.impMat(I, near), n); im.instanceMatrix.array.set(mats.subarray(0, n * 16)); im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.vmLod = true; return im; };
// ---------------------------------------------------------------- detail near the camera, impostors beyond
// After a map is built, every instanced batch of an 'imp' model gets an impostor batch holding all its copies; loose copies of any model (scenes that
// merge their own props) and VM.place copies are gathered into instanced batches first. lodTick then keeps in the detailed batch only the copies near the camera.
VM.L = [];
VM.lodScan = () => { const S = VM.SETS[VM.ctx]; if (!S || typeof scene === 'undefined' || !scene) return;
  VM.L = VM.L.filter(e => e.hi && e.hi.parent === scene);
  const geoCode = new Map(); for (const c in S) { const A = VM.get(c); if (A) geoCode.set(A.geo, c); }
  scene.updateMatrixWorld(true); const loose = new Map(), ims = [];
  scene.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { if (!o.userData.vmLod && geoCode.has(o.geometry)) ims.push(o); } else if (o.userData.vm && geoCode.has(o.geometry)) { const c = o.userData.vm; if (!loose.has(c)) loose.set(c, []); loose.get(c).push(o); } });
  const codes = new Set([...loose.keys(), ...Object.keys(VM.pend || {})]);
  for (const c of codes) { const list = loose.get(c) || [], P = (VM.pend || {})[c] || [], n = list.length + P.length / 16; if (!n) continue; const A = VM.get(c);
    if (!A) { const I = VM.imp(c); if (I) scene.add(VM.impBatch(I, new Float32Array(P), P.length / 16, null)); continue; }   // impostor only
    const im = new THREE.InstancedMesh(A.geo, A.mat, n); list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.parent.remove(o); }); im.instanceMatrix.array.set(P, list.length * 16);
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); ims.push(im); }
  VM.pend = {};
  for (const hi of ims) { hi.userData.vmLod = true; const c = geoCode.get(hi.geometry), I = S[c] === 'imp' ? VM.imp(c) : null; if (!I) continue;
    const n = hi.count, mats = hi.instanceMatrix.array.slice(0, n * 16), H = new Float32Array(n);
    for (let i = 0; i < n; i++) H[i] = Math.hypot(mats[i * 16 + 4], mats[i * 16 + 5], mats[i * 16 + 6]);
    const e = {hi, mats, H, n, near:new Uint8Array(n), r:VM.RANGE.imp}; e.imp = VM.impBatch(I, mats, n, e.r); scene.add(e.imp); VM.L.push(e); }
  // the hand-over runs before three.js gathers and uploads the batches of a frame (scene.onBeforeRender), for the game camera only, so the copies and
  // their count always reach the GPU together (from a mesh's own onBeforeRender, the count changed a frame before the matrices: a one-frame blink)
  if (!scene.userData.vmTick) { scene.userData.vmTick = true; const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, cam) { prev.apply(this, arguments); if (VM.L.length && typeof camera !== 'undefined' && cam === camera) VM.lodTick(cam); }; }
  VM.lodP = null; };
// The impostor hides itself on the GPU, every frame, inside a + b·height; the detailed copy is kept out to that distance + 1.5 m (+6 % once it is near),
// and the hand-over is redone every 0.8 m the camera moves: the two forms overlap for a moment at the edge, never leave a gap
VM.lodTick = (cam) => { const p = cam.position; if (VM.lodP && p.distanceToSquared(VM.lodP) < 0.64) return; VM.lodP = (VM.lodP || new THREE.Vector3()).copy(p);
  for (const e of VM.L) { const {mats, H, near, n, r} = e, HA = e.hi.instanceMatrix.array; let a = 0;
    for (let i = 0; i < n; i++) { const k = i * 16, dx = mats[k + 12] - p.x, dy = mats[k + 13] - p.y, dz = mats[k + 14] - p.z, R = (r[0] + r[1] * H[i] + 1.5) * (near[i] ? 1.06 : 1);
      near[i] = dx * dx + dy * dy + dz * dz < R * R ? 1 : 0; if (near[i]) { for (let j = 0; j < 16; j++) HA[a * 16 + j] = mats[k + j]; a++; } }
    e.hi.count = a; e.hi.instanceMatrix.needsUpdate = true; } };
// every batch of baked props goes through flushBake: the scan follows it
if (typeof flushBake === 'function') { const FB = flushBake; flushBake = function () { FB.apply(this, arguments); try { VM.lodScan(); } catch (e) { console.warn('veg lod', e); } }; }
// ---------------------------------------------------------------- which model a VEG call stands for, on the map being built
(() => {
  const bl = (c) => VEG.m['bl' + c], is = (m, c) => m && m === bl(c), ctx = () => VM.ctx;
  const treeCode = (o) => { const c = ctx();
    if (o.weep) return 'A9';
    if (c === 'paris') return 'A1';
    if (c === 'ba') return is(o.mat, 0xb890f0) ? 'A2' : 'A1';
    if (c === 'barcelona') return o.fruit ? 'A3' : o.kind === 'tall' ? 'A1' : o.kind === 'wide' ? 'A5' : 'A4';
    if (c === 'china') return o.kind === 'tall' ? 'A8' : is(o.mat, 0xe8c84a) ? 'A6' : o.kind === 'wide' ? 'A5' : is(o.mat, 0x7aa050) ? 'A4' : 'A7';
    if (c === 'delhi') return o.kind === 'wide' && o.h >= 9 ? 'A10' : (o.tr || o.limbs === 0) ? 'A11' : 'A12';
    if (c === 'downhill') return [0x4a8a3a, 0x5a9a3e, 0x6a8a30].includes(o.color) ? 'A21' : 'A4';
    return null; };
  const T0 = VEG.tree, P0 = VEG.palm, B0 = VEG.bush, Q0 = VEG.pot, R0 = VEG.rosette;
  VEG.tree = (o = {}) => { const k = treeCode(o), H = o.h || 8, g = k && VM.has(k) && VM.make(k, H, {sw:o.r ? Math.min(1.1, Math.max(0.7, 2.3 * o.r / (H * VM.width(k)))) : 1}); return g || T0(o); };   // crown about as wide as the shape it replaces
  VEG.palm = (o = {}) => { const k = {coco:'P1', acai:'P2', date:'P3', fan:'P4'}[o.kind || 'coco'], g = VM.make(k, (o.h || 8) * (o.kind === 'fan' ? 1.08 : 1.12)); return g || P0(o); };
  VEG.bush = (o = {}) => { const c = ctx(), r = o.r || 1;
    const k = c === 'rio' ? (r < 0.6 ? 'B3' : o.sprigs === 8 && o.lobes === 5 ? 'B2' : 'B1') : c === 'downhill' ? 'B1' : c === 'barcelona' ? 'B3' : null;
    const g = k && VM.has(k) ? VM.make(k, Math.min(1.5 * r, 1.8 * r / VM.width(k))) : null; return g || B0(o); };
  VEG.pot = (o = {}) => { const s = o.s || 1, kind = o.kind || 'shrub', k = {shrub:'C7', flowers:'C9', fern:'C10', palm:'C10', ball:'C8'}[kind];
    const g = k && VM.make(k, s * {C7:1.5, C9:1.1, C10:1.4, C8:1.9}[k], {cast:s > 0.8}); return g || Q0(o); };
  VEG.rosette = (o = {}) => { if (o.into && o.into.userData.vm) return o.into;   // a model pot already carries its own plant
    if ((o.y || 0) > 0.3) return R0(o);   // crowns of a banana stem or a tree fern stay as they are
    const L = o.len || 1, broad = o.kind === 'broad', k = broad ? (o.flower ? 'C1' : o.up || L >= 0.6 ? 'C4' : null) : 'C2';
    const g = k && VM.make(k, L * {C1:1.1, C4:0.85, C2:0.7}[k], {cast:L > 1}); if (!g) return R0(o);
    if (!o.into) return g; g.position.set(o.x || 0, o.y || 0, o.z || 0); o.into.add(g); return o.into; };
  // the drone race, the downhill and the opening build their own scenes: each loads its models first
  for (const [name, c] of [['DOWNHILL', 'downhill'], ['DRONERACE', 'dronerace'], ['OPENING', 'opening']]) { const O = window[name]; if (!O || !O.play) continue; const f = O.play;
    const run = (self, a) => { const r = f.apply(self, a); if (c === 'downhill') try { VM.lodScan(); } catch (e) { console.warn('veg lod', e); } return r; };   // the downhill merges its own props: gather its models after
    O.play = function (...a) { if (VM.ready(c)) return run(this, a);
      VM.use(c, () => { try { run(this, a); } catch (err) { console.error(err); if (typeof a[0] === 'function') a[0](); } }); }; }
})();
