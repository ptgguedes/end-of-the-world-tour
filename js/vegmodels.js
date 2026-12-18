'use strict';
/* =====================================================================
   Vegetation models: the Tripo trees, palms, bushes and plants, reduced
   offline and shipped as models/veg/<name>.glb.js (base centred on the
   origin, height 1). Each map loads the ones it uses before it is built
   (VM.use); VEG.tree / palm / bush / pot / rosette then hand out the model
   that fits the call, or the procedural shape when none fits or a file did
   not load. Two sizes of every model: <name> (detail) and <name>_lo (for
   maps that place it by the dozen). js/veg.js itself is not changed.
   ===================================================================== */
const VM = {ctx:null, A:{}, state:{}, n:{}};
VM.FILE = {A1:'A1_platano', A2:'A2_jacaranda', A3:'A3_laranjeira', A4:'A4_arvore_praca_redonda', A5:'A5_arvore_copa_larga', A6:'A6_ginkgo', A7:'A7_sofora', A8:'A8_choupo', A9:'A9_salgueiro',
  A10:'A10_figueira_bengala', A11:'A11_nim', A12:'A12_arvore_connaught', A13:'A13_carvalho_vivo', A14:'A14_extremosa', A15:'A15_samauma', A16:'A16_subbosque_amazonico', A17:'A17_embauba',
  A18:'A18_ipe_amarelo', A19:'A19_quaresmeira', A20:'A20_mata_atlantica', A21:'A21_arvore_rua_rio', P1:'P1_coqueiro', P2:'P2_acaizeiro', P3:'P3_tamareira', P4:'P4_palmeira_leque',
  B1:'B1_arbusto_florido', B2:'B2_moita_trepadeira', B3:'B3_arbusto_canteiro', B4:'B4_sebe', B5:'B5_arbusto_fundacao', C1:'C1_heliconia', C2:'C2_samambaia', C3:'C3_touceira_capim',
  C4:'C4_planta_folhas_largas', C5:'C5_espada_sao_jorge', C6:'C6_bananeira', C7:'C7_arbusto_em_vaso', C8:'C8_topiaria_bola', C9:'C9_flores_em_vaso', C10:'C10_samambaia_em_vaso'};
// per map: which models it uses, and in which size ('lo' where they come by the dozen). A map not listed keeps the procedural vegetation.
VM.SETS = {
  opening:{P1:'lo', C7:'hi'},
  downhill:{P1:'lo', P2:'lo', A4:'hi', A21:'hi', A17:'hi', A18:'hi', A19:'hi', A20:'lo', B1:'hi', C1:'lo', C2:'lo', C4:'hi', C6:'lo', C9:'hi', C10:'lo'},
  rio:{P1:'hi', B1:'hi', B2:'hi', B3:'lo'},
  amazon:{A15:'lo', A16:'lo', P1:'lo', P2:'lo', C1:'lo', C2:'lo', C4:'hi', C6:'hi'},
  houston:{P4:'lo', A13:'lo', A14:'lo'},
  barcelona:{A1:'hi', A3:'hi', A4:'hi', A5:'hi', P3:'hi', B3:'lo', C4:'hi', C9:'hi', C10:'lo'},
  paris:{A1:'hi'},
  ba:{A1:'hi', A2:'hi'},
  delhi:{A10:'hi', A11:'lo', A12:'hi', P3:'hi', C8:'lo', C9:'lo', C10:'lo'},
  china:{A4:'lo', A5:'lo', A6:'lo', A7:'lo', A8:'lo', A9:'hi'},
  geneva:{C7:'hi', C10:'hi'}};
// street trees whose crown starts low: the trunk is lengthened so the crown clears people and the camera ([foliage starts at, raise it to], in model heights)
VM.LIFT = {A1:[0.31, 0.5]};
VM.V = '20261218b';   // bump when the model files change
VM.url = (code, size) => 'models/veg/' + VM.FILE[code] + (size === 'lo' ? '_lo' : '') + '.glb';
// foliage is two-sided: back faces keep the front normal (no dark undersides from the double-side flip)
VM.mat = (map) => { if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; }
  const m = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), side:THREE.DoubleSide, toneMapped:false});
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')); };
  m.customProgramCacheKey = () => 'vegfol'; return m; };
// the files store quantized vertices (KHR_mesh_quantization: int16 positions, int8 normals, uint16 UVs, half the bytes); unpack them once into floats
VM.deq = (me) => { const geo = me.geometry;
  for (const k of ['position', 'normal', 'uv']) { const a = geo.attributes[k]; if (!a) continue; const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (arr instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const S = !a.normalized ? 1 : arr instanceof Int16Array ? 1 / 32767 : arr instanceof Int8Array ? 1 / 127 : arr instanceof Uint16Array ? 1 / 65535 : arr instanceof Uint8Array ? 1 / 255 : 1, n = a.count, d = a.itemSize, out = new Float32Array(n * d), get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) out[i * d + c] = Math.max(-1, get[c].call(a, i) * S);
    geo.setAttribute(k, new THREE.Float32BufferAttribute(out, d)); }
  me.updateMatrixWorld(true); if (!me.matrixWorld.equals(new THREE.Matrix4())) geo.applyMatrix4(me.matrixWorld);
  const nr = geo.attributes.normal; if (nr) { const v = new THREE.Vector3(); for (let i = 0; i < nr.count; i++) { v.fromBufferAttribute(nr, i).normalize(); nr.setXYZ(i, v.x, v.y, v.z); } } };
VM.load1 = (url, done) => { if (VM.state[url]) return done(); VM.state[url] = 'wait';
  let fin = false; const end = () => { if (fin) return; fin = true; if (VM.state[url] === 'wait') VM.state[url] = 'fail'; done(); }; setTimeout(end, 25000);
  const sc = document.createElement('script'); sc.src = url + '.js?v=' + VM.V; sc.onerror = end;   // versioned, so a browser never keeps an older copy of a model
  sc.onload = () => { try { loadGlb(url, gl => { try { let me = null; gl.scene.traverse(o => { if (o.isMesh && !me) me = o; });
      if (me) { VM.deq(me);   // plain float attributes, node scale applied
        const lf = VM.LIFT[Object.keys(VM.FILE).find(c => url.indexOf('/' + VM.FILE[c] + '.') > 0 || url.indexOf('/' + VM.FILE[c] + '_lo.') > 0)];
        if (lf) { const pa = me.geometry.attributes.position, [a0, b0] = lf; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setY(i, y < a0 ? y * b0 / a0 : y - a0 + b0); } pa.needsUpdate = true; }
        me.geometry.computeBoundingBox(); const b = me.geometry.boundingBox; VM.A[url] = {geo:me.geometry, mat:VM.mat(me.material.map), w:Math.max(b.max.x - b.min.x, b.max.z - b.min.z)}; VM.state[url] = 'ok'; } } catch (e) { console.warn('veg', url, e); } end(); }); }
  catch (e) { console.warn('veg', url, e); end(); } }; document.head.appendChild(sc); };
VM.ready = (ctx) => { const S = VM.SETS[ctx]; if (S && Object.keys(S).some(c => !VM.state[VM.url(c, S[c])] || VM.state[VM.url(c, S[c])] === 'wait')) return false; VM.ctx = ctx; VM.n = {}; return true; };
VM.use = (ctx, done) => { // load the models of this map (a small note on screen meanwhile), then build it
  if (VM.ready(ctx)) return done(); const S = VM.SETS[ctx], list = Object.keys(S); let left = list.length;
  let sp = document.getElementById('vmLoad'); if (!sp) { sp = document.createElement('div'); sp.id = 'vmLoad'; sp.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:99;padding:10px 18px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 15px system-ui,sans-serif'; sp.textContent = '⏳ 🌴 🌳 🌿 …'; document.body.appendChild(sp); }
  const one = () => { if (--left > 0) return; sp.remove(); VM.ready(ctx); done(); };
  list.forEach(c => VM.load1(VM.url(c, S[c]), one)); };
VM.get = (code) => { const S = VM.SETS[VM.ctx]; if (!S || !S[code]) return null; return VM.A[VM.url(code, S[code])] || null; };
// one model as a group (base on the origin): height H, turned at random, a little size variety; bake() turns copies into one instanced draw
VM.make = (code, H, o = {}) => { const A = VM.get(code); if (!A) return null; const g = new THREE.Group(), m = new THREE.Mesh(A.geo, A.mat), sw = H * (o.sw || 1) * rand(0.92, 1.08);
  m.scale.set(sw, H, sw); m.rotation.y = Math.random() * 6.283; m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); g.userData.vm = code; VM.n[code] = (VM.n[code] || 0) + 1; return g; };
VM.has = (code) => !!VM.get(code);
VM.width = (code) => { const A = VM.get(code); return A ? A.w : 1; };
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
    O.play = function (...a) { if (VM.ready(c)) return f.apply(this, a);
      VM.use(c, () => { try { f.apply(this, a); } catch (err) { console.error(err); if (typeof a[0] === 'function') a[0](); } }); }; }
})();
