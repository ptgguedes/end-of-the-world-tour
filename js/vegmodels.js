'use strict';
/* =====================================================================
   Vegetation models: the Tripo trees, palms, bushes and plants, reduced
   offline and shipped as models/veg/<name>.png (base centred on the
   origin, height 1). Each map loads the ones it uses before it is built
   (VM.use); VEG.tree / palm / bush / pot / rosette then hand out the model
   that fits the call, or the procedural shape when none fits or a file did
   not load. Two sizes: <name> (detail) and <name>_lo (far away and crowds).
   js/veg.js itself is not changed.
   ===================================================================== */
const VM = {ctx:null, A:{}, state:{}, n:{}};
VM.FILE = {A1:'A1_platano', A2:'A2_jacaranda', A3:'A3_laranjeira', A4:'A4_arvore_praca_redonda', A5:'A5_arvore_copa_larga', A6:'A6_ginkgo', A7:'A7_sofora', A8:'A8_choupo', A9:'A9_salgueiro',
  A10:'A10_figueira_bengala', A11:'A11_nim', A12:'A12_arvore_connaught', A13:'A13_carvalho_vivo', A14:'A14_extremosa', A15:'A15_samauma', A16:'A16_subbosque_amazonico', A17:'A17_embauba',
  A18:'A18_ipe_amarelo', A19:'A19_quaresmeira', A20:'A20_mata_atlantica', A21:'A21_arvore_rua_rio', P1:'P1_coqueiro', P2:'P2_acaizeiro', P3:'P3_tamareira', P4:'P4_palmeira_leque',
  B1:'B1_arbusto_florido', B2:'B2_moita_trepadeira', B3:'B3_arbusto_canteiro', B4:'B4_sebe', B5:'B5_arbusto_fundacao', C1:'C1_heliconia', C2:'C2_samambaia', C3:'C3_touceira_capim',
  C4:'C4_planta_folhas_largas', C5:'C5_espada_sao_jorge', C6:'C6_bananeira', C7:'C7_arbusto_em_vaso', C8:'C8_topiaria_bola', C9:'C9_flores_em_vaso', C10:'C10_samambaia_em_vaso'};
// per map: which models it uses and how. 'hi': the detailed model everywhere; 'lo': the light one everywhere; 'lod': detailed near the camera,
// light farther out (VM.lodTick swaps them per instance). A map not listed keeps the procedural vegetation.
VM.SETS = {
  opening:{P1:'lo', C7:'hi'},
  downhill:{P1:'lod', P2:'lod', A4:'hi', A21:'hi', A17:'hi', A18:'hi', A19:'hi', A20:'lod', B1:'hi', C1:'lod', C2:'lod', C4:'hi', C6:'lod', C9:'hi', C10:'hi'},
  rio:{P1:'lod', B1:'hi', B2:'hi', B3:'lod'},
  amazon:{A15:'lod', A16:'lod', P1:'lod', P2:'lod', C1:'lod', C2:'lod', C4:'hi', C6:'hi'},
  houston:{P4:'hi', A13:'lod', A14:'lod'},
  barcelona:{A1:'lod', A3:'hi', A4:'hi', A5:'hi', P3:'lod', B3:'hi', C4:'hi', C9:'hi', C10:'hi'},
  paris:{A1:'lod'},
  ba:{A1:'lod', A2:'lod'},
  delhi:{A10:'hi', A11:'lod', A12:'hi', P3:'hi', C8:'hi', C9:'hi', C10:'hi'},
  china:{A4:'lod', A5:'lod', A6:'lod', A7:'lod', A8:'hi', A9:'hi'},
  geneva:{C7:'hi', C10:'hi'}};
// street trees whose crown starts low: the trunk is lengthened so the crown clears people and the camera ([foliage starts at, raise it to], in model heights)
VM.LIFT = {A1:[0.31, 0.5]};
VM.V = '20261218c';   // bump when the model files change
VM.url = (code, size) => 'models/veg/' + VM.FILE[code] + (size === 'lo' ? '_lo' : '') + '.png';
VM.urls = (code, mode) => mode === 'lod' ? [VM.url(code, 'hi'), VM.url(code, 'lo')] : [VM.url(code, mode)];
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
        const lf = VM.LIFT[Object.keys(VM.FILE).find(c => url.indexOf('/' + VM.FILE[c] + '.') > 0 || url.indexOf('/' + VM.FILE[c] + '_lo.') > 0)];
        if (lf) { const pa = me.geometry.attributes.position, [a0, b0] = lf; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setY(i, y < a0 ? y * b0 / a0 : y - a0 + b0); } pa.needsUpdate = true; }
        me.geometry.computeBoundingBox(); me.geometry.computeBoundingSphere(); const bb = me.geometry.boundingBox;
        VM.A[url] = {geo:me.geometry, mat:VM.mat(me.material.map), w:Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z)}; VM.state[url] = 'ok'; } } catch (e) { console.warn('veg', url, e); } end(); }, e => { console.warn('veg', url, e); end(); }); })
    .catch(e => { console.warn('veg', url, e); end(); }); };
VM.ready = (ctx) => { const S = VM.SETS[ctx]; if (S && Object.keys(S).some(c => VM.urls(c, S[c]).some(u => !VM.state[u] || VM.state[u] === 'wait'))) return false; VM.ctx = ctx; VM.n = {}; return true; };
VM.use = (ctx, done) => { // load the models of this map (a small note on screen meanwhile), then build it
  if (VM.ready(ctx)) return done(); const S = VM.SETS[ctx], list = [].concat(...Object.keys(S).map(c => VM.urls(c, S[c]))); let left = list.length;
  let sp = document.getElementById('vmLoad'); if (!sp) { sp = document.createElement('div'); sp.id = 'vmLoad'; sp.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:99;padding:10px 18px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 15px system-ui,sans-serif'; sp.textContent = '⏳ 🌴 🌳 🌿 …'; document.body.appendChild(sp); }
  const one = () => { if (--left > 0) return; sp.remove(); VM.ready(ctx); done(); };
  list.forEach(u => VM.load1(u, one)); };
// the model a call gets ('lod' and 'hi': the detailed one, which lodTick trades for the light one far away), and the light twin of a 'lod' model
VM.get = (code) => { const S = VM.SETS[VM.ctx]; if (!S || !S[code]) return null; return VM.A[VM.url(code, S[code] === 'lo' ? 'lo' : 'hi')] || null; };
VM.twin = (code) => { const S = VM.SETS[VM.ctx]; return S && S[code] === 'lod' ? VM.A[VM.url(code, 'lo')] || null : null; };
// one model as a group (base on the origin): height H, turned at random, a little size variety; bake() turns copies into one instanced draw
VM.make = (code, H, o = {}) => { const A = VM.get(code); if (!A) return null; const g = new THREE.Group(), m = new THREE.Mesh(A.geo, A.mat), sw = H * (o.sw || 1) * rand(0.92, 1.08);
  m.scale.set(sw, H, sw); m.rotation.y = Math.random() * 6.283; m.castShadow = o.cast !== false; m.receiveShadow = true; m.userData.vm = code; g.add(m); g.userData.vm = code; VM.n[code] = (VM.n[code] || 0) + 1; return g; };
VM.has = (code) => !!VM.get(code);
VM.width = (code) => { const A = VM.get(code); return A ? A.w : 1; };
// ---------------------------------------------------------------- detail near the camera, the light model beyond
// After a map is built, every instanced batch of a 'lod' model gets a twin batch of its light model, and loose copies of any model
// (scenes that merge their own props) are gathered into instanced batches. lodTick then hands each copy to one batch or the other.
VM.L = [];
VM.lodScan = () => { const S = VM.SETS[VM.ctx]; if (!S || typeof scene === 'undefined' || !scene) return;
  VM.L = VM.L.filter(e => e.hi.parent === scene);
  const geoCode = new Map(); for (const c in S) { const A = VM.get(c); if (A) geoCode.set(A.geo, c); }
  scene.updateMatrixWorld(true); const loose = new Map(), ims = [];
  scene.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { if (!o.userData.vmLod && geoCode.has(o.geometry)) ims.push(o); } else if (o.userData.vm && geoCode.has(o.geometry)) { const c = o.userData.vm; if (!loose.has(c)) loose.set(c, []); loose.get(c).push(o); } });
  for (const [c, list] of loose) { const A = VM.get(c), im = new THREE.InstancedMesh(A.geo, A.mat, list.length); list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.parent.remove(o); });
    im.castShadow = list.some(o => o.castShadow); im.receiveShadow = true; im.frustumCulled = false; scene.add(im); ims.push(im); }
  for (const hi of ims) { hi.userData.vmLod = true; const c = geoCode.get(hi.geometry), T = VM.twin(c); if (!T) continue;
    const n = hi.count, mats = hi.instanceMatrix.array.slice(0, n * 16), R2 = new Float32Array(n);
    for (let i = 0; i < n; i++) { const sy = Math.hypot(mats[i * 16 + 4], mats[i * 16 + 5], mats[i * 16 + 6]), R = 16 + 2.6 * sy; R2[i] = R * R; }   // farther switch for taller plants
    const lo = new THREE.InstancedMesh(T.geo, T.mat, n); lo.castShadow = hi.castShadow; lo.receiveShadow = true; lo.frustumCulled = false; lo.count = 0; lo.userData.vmLod = true; scene.add(lo);
    const e = {hi, lo, mats, R2, near:new Uint8Array(n).fill(1), n}; VM.L.push(e); hi.onBeforeRender = lo.onBeforeRender = (r, s, cam) => VM.lodTick(cam); }
  VM.lodT = 0; };
VM.lodTick = (cam) => { const t = performance.now(), p = cam.position; if (t - VM.lodT < 150 && VM.lodP && p.distanceToSquared(VM.lodP) < 2) return; VM.lodT = t; VM.lodP = (VM.lodP || new THREE.Vector3()).copy(p);
  for (const e of VM.L) { const {mats, R2, near, n} = e, H = e.hi.instanceMatrix.array, Lo = e.lo.instanceMatrix.array; let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const k = i * 16, dx = mats[k + 12] - p.x, dy = mats[k + 13] - p.y, dz = mats[k + 14] - p.z, d2 = dx * dx + dy * dy + dz * dz;
      near[i] = d2 < R2[i] * (near[i] ? 1.25 : 1) ? 1 : 0;   // a margin, so a copy at the edge does not flicker between the two
      if (near[i]) { for (let j = 0; j < 16; j++) H[a * 16 + j] = mats[k + j]; a++; } else { for (let j = 0; j < 16; j++) Lo[b * 16 + j] = mats[k + j]; b++; } }
    e.hi.count = a; e.lo.count = b; e.hi.instanceMatrix.needsUpdate = true; e.lo.instanceMatrix.needsUpdate = true; } };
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
