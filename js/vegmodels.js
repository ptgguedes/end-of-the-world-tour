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
  downhill:{P1:'imp', P2:'imp', A4:'hi', A21:'imp', A17:'imp', A18:'imp', A19:'imp', A20:'imp', M1:'imp', B1:'hi', B2:'imp', C1:'hi', C2:'hi', C4:'hi', C6:'hi', C9:'hi', C10:'hi'},
  dronerace:{A21:'imp', A20:'imp', A9:'hi', A8:'hi'},
  rio:{P1:'hi', B1:'hi', B2:'hi', B3:'hi'},
  amazon:{A15:'imp', A16:'imp', M2:'imp', B2:'hi', P1:'hi', P2:'hi', C1:'hi', C2:'hi', C4:'hi', C6:'hi'},
  houston:{P4:'hi', A13:'hi', A14:'hi', A4:'hi', B5:'hi', B3:'hi'},
  barcelona:{A1:'hi', A3:'hi', A4:'hi', A5:'hi', P3:'hi', B3:'hi', C4:'hi', C9:'hi', C10:'hi'},
  paris:{A1:'hi'},
  ba:{A1:'hi', A2:'hi'},
  delhi:{A10:'hi', A11:'hi', A12:'hi', P3:'hi', C8:'hi', C9:'hi', C10:'hi'},
  china:{A4:'hi', A5:'hi', A6:'hi', A7:'hi', A8:'hi', A9:'hi'},
  geneva:{C7:'hi', C10:'hi'}};
// street trees whose crown starts low: the trunk is lengthened so the crown clears people and the camera ([foliage starts at, raise it to], in model heights)
VM.LIFT = {A1:[0.31, 0.5]};
VM.V = '20261218f';   // bump when the model files change
VM.url = (code) => 'models/veg/' + VM.FILE[code] + '.png';
VM.urls = (code, mode) => mode === 'impo' ? [] : [VM.url(code)];
// impostor atlases, one per map: rows = models, 16 columns = the model photographed from 8 directions level and 8 from 35° above; three images:
// colour without light (JPEG), the surface normal (JPEG, half size) and the cut-out (PNG). The game lights the normals itself, like the 3D model.
// R: radius of the bounding sphere around the crown centre (height cy), in model heights.
VM.IMPS = {dronerace:{file:'models/veg/imp_downhill', rows:9, codes:{A20:{row:0, R:0.515, cy:0.499}, A21:{row:4, R:0.518, cy:0.5}}},
  downhill:{file:'models/veg/imp_downhill', rows:9, codes:{A20:{row:0, R:0.515, cy:0.499}, A17:{row:1, R:0.536, cy:0.5}, A18:{row:2, R:0.539, cy:0.5}, A19:{row:3, R:0.528, cy:0.496}, A21:{row:4, R:0.518, cy:0.5}, P2:{row:5, R:0.527, cy:0.5}, M1:{row:6, R:0.57, cy:0.5}, B2:{row:7, R:0.632, cy:0.501}, P1:{row:8, R:0.543, cy:0.5}}},
  amazon:{file:'models/veg/imp_amazon', rows:3, codes:{A15:{row:0, R:0.604, cy:0.499}, A16:{row:1, R:0.517, cy:0.495}, M2:{row:2, R:1.011, cy:0.5}}}};
// imp: where the 3D model hands over to its impostor, a + b·height metres (about 165 px tall on a 1080p screen), cross-faded over the next 20 %;
// far: a model without an impostor fades out past a + b·height (a 1.5 m plant at 155 m, under 10 px), over the next 30 %
VM.RANGE = {imp:[8, 5, 0.2], far:[20, 90, 0.3]};
// foliage is two-sided: back faces keep the front normal (no dark undersides from the double-side flip). Copies of a model that has an impostor fade
// out pixel by pixel (a fixed screen pattern) across the hand-over band while the impostor fades in on the complementary pixels: no pop, no gap.
VM.DITHER = 'float vmDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
// a map of burnt ground (red: charred, green: burning) laid over the woods: crowns standing on it scorch, thin out and glow (js/mini_fire.js)
VM.wind = {value:new THREE.Vector3(0, 1, 0)};   // x time, y strength
VM.burn = {t:{value:null}, r:{value:new THREE.Vector4(0, 0, 0, 0)}};
VM.mat = (map) => { if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; }
  const m = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), side:THREE.DoubleSide, toneMapped:false}); m.userData.uLod = {value:new THREE.Vector3(-1, 0, 0)};
  m.onBeforeCompile = sh => { sh.uniforms.uLod = m.userData.uLod; sh.uniforms.uBt = VM.burn.t; sh.uniforms.uBr = VM.burn.r; sh.uniforms.uWd = VM.wind; if (window.FXP) { sh.uniforms.uNear = FXP.near; sh.uniforms.uHero = FXP.heroU; }
    sh.vertexShader = 'uniform vec3 uWd; uniform vec3 uLod; uniform sampler2D uBt; uniform vec4 uBr; varying float vFade; varying vec3 vBn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vFade = 0.0; vBn = vec3(0.0);
#ifdef USE_INSTANCING
  { vec3 wo_ = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float hh_ = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), ph_ = dot(wo_.xz, vec2(0.13, 0.17)), up_ = smoothstep(0.12, 1.0, position.y), out_ = length(position.xz);   // the crown leans with the gusts, each branch and leaf adds its own flutter
    vec2 gu_ = vec2(sin(uWd.x * 0.9 + ph_), cos(uWd.x * 0.7 + ph_ * 1.3)) * 0.5 + vec2(0.35, 0.2) * sin(uWd.x * 0.31 + ph_ * 0.6);
    transformed.xz += (gu_ * 0.022 * up_ * up_ + vec2(sin(uWd.x * 3.1 + position.x * 21.0 + position.y * 17.0 + ph_), cos(uWd.x * 2.7 + position.z * 23.0 + ph_)) * 0.0055 * up_ * smoothstep(0.03, 0.22, out_)) * uWd.y * min(1.0, 6.0 / max(hh_, 1.0) + 0.35);
    transformed.y += sin(uWd.x * 2.3 + position.x * 19.0 + position.z * 13.0 + ph_) * 0.004 * uWd.y * up_ * smoothstep(0.03, 0.22, out_); }
#endif
#ifdef USE_INSTANCING
  if (uBr.z > 0.0) { vec2 bq = ((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz - uBr.xy) * uBr.zw; if (bq.x > 0.0 && bq.y > 0.0 && bq.x < 1.0 && bq.y < 1.0) vBn = vec3(texture2D(uBt, bq).rg, position.y); }
  if (uLod.x >= 0.0) { vec3 ip_ = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float h_ = length((modelMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), r_ = uLod.x + uLod.y * h_;
    vFade = clamp((distance(cameraPosition, ip_) - r_) / (uLod.z * r_), 0.0, 1.0); }
#endif`);
    sh.fragmentShader = (window.FXP ? 'uniform vec3 uNear;uniform vec4 uHero;\n' : '') + 'varying float vFade; varying vec3 vBn;\n' + VM.DITHER + '\n' + sh.fragmentShader.replace('#include <map_fragment>', (window.FXP ? THREE.ShaderChunk.fx_near + '\n' : '') + `#include <map_fragment>
  if (vBn.x > 0.02 || vBn.y > 0.02) { float bk_ = clamp(vBn.x * 1.25, 0.0, 1.0); vec2 bc_ = floor(vUv * 90.0); float bh_ = fract(sin(dot(bc_, vec2(12.9898, 78.233))) * 43758.5453);
    if (vBn.z > 0.42 && bh_ < bk_ * 0.72) discard; float bl_ = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.043, 0.038) + bl_ * 0.12, bk_ * 0.93); bEm_ = vec3(2.4, 0.42, 0.03) * vBn.y * smoothstep(0.55, 1.0, bh_) * 0.9; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += bEm_;').replace('void main() {', 'vec3 bEm_ = vec3(0.0);\nvoid main() {').replace('void main() {', 'void main() {\n  if (vFade > 0.0 && vmDither(gl_FragCoord.xy) < vFade) discard;')
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')); };
  m.customProgramCacheKey = () => 'vegfol5'; return m; };
// the files store quantized vertices (KHR_mesh_quantization: int16 positions, int8 normals, uint16 UVs); unpack them once into floats
VM.deq = (me) => { const geo = me.geometry;
  for (const k of ['position', 'normal', 'uv']) { const a = geo.attributes[k]; if (!a) continue; const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (arr instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const S = !a.normalized ? 1 : arr instanceof Int16Array ? 1 / 32767 : arr instanceof Int8Array ? 1 / 127 : arr instanceof Uint16Array ? 1 / 65535 : arr instanceof Uint8Array ? 1 / 255 : 1, n = a.count, d = a.itemSize, out = new Float32Array(n * d), get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) { const x = get[c].call(a, i) * S; out[i * d + c] = a.normalized ? Math.max(-1, x) : x; }
    geo.setAttribute(k, new THREE.Float32BufferAttribute(out, d)); }
  me.updateMatrixWorld(true); if (!me.matrixWorld.equals(new THREE.Matrix4())) geo.applyMatrix4(me.matrixWorld);
  // quantized texture coordinates come with a texture transform (KHR_texture_transform): fold it into the coordinates, so the map can be shared plainly
  const map = me.material && me.material.map, uv = geo.attributes.uv; if (map && uv && (map.offset.x || map.offset.y || map.repeat.x !== 1 || map.repeat.y !== 1 || map.rotation)) { map.updateMatrix(); const v = new THREE.Vector3();
    for (let i = 0; i < uv.count; i++) { v.set(uv.getX(i), uv.getY(i), 1).applyMatrix3(map.matrix); uv.setXY(i, v.x, v.y); } map.offset.set(0, 0); map.repeat.set(1, 1); map.rotation = 0; map.updateMatrix(); }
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
    const L = new THREE.GLTFLoader(); if (typeof MeshoptDecoder !== 'undefined') L.setMeshoptDecoder(MeshoptDecoder); L.parse(buf, '', gl => { try { let me = null; gl.scene.traverse(o => { if (o.isMesh && !me) me = o; });
      if (me) { VM.deq(me);   // plain float attributes, node scale applied
        const lf = VM.LIFT[Object.keys(VM.FILE).find(c => url.indexOf('/' + VM.FILE[c] + '.') > 0)];
        if (lf) { const pa = me.geometry.attributes.position, [a0, b0] = lf; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setY(i, y < a0 ? y * b0 / a0 : y - a0 + b0); } pa.needsUpdate = true; }
        me.geometry.computeBoundingBox(); me.geometry.computeBoundingSphere(); const bb = me.geometry.boundingBox;
        VM.A[url] = {geo:me.geometry, mat:VM.mat(me.material.map), w:Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z)}; VM.state[url] = 'ok'; } } catch (e) { console.warn('veg', url, e); } end(); }, e => { console.warn('veg', url, e); end(); }); })
    .catch(e => { console.warn('veg', url, e); end(); }); };
VM.impUrls = (ctx) => VM.IMPS[ctx] ? [VM.IMPS[ctx].file + '.jpg', VM.IMPS[ctx].file + '_n.jpg', VM.IMPS[ctx].file + '_a.png'] : [];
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
  const [cu, nu, au] = VM.impUrls(VM.ctx), C = I.codes[code]; return VM.T[cu] && VM.T[nu] && VM.T[au] ? {col:VM.T[cu], nor:VM.T[nu], alpha:VM.T[au], rows:I.rows, row:C.row, R:C.R, cy:C.cy} : null; };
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
// A camera-facing card at the crown centre, as wide as the bounding sphere. The view is picked in the model's own frame (its yaw undone), blending
// the two nearest of the 8 directions and the two heights; colour, cut-out and normal are blended alike, then lit with the scene's own lights by
// the toon material's rules (gradient ramp for the sun, hemisphere and ambient light), so it matches the 3D model whatever way the copy is turned.
VM.impGeo = null;
VM.impMat = (I) => { const m = new THREE.ShaderMaterial({fog:true, lights:true, toneMapped:false,
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog, THREE.UniformsLib.lights, {uCol:{value:null}, uNor:{value:null}, uAlpha:{value:null}, uGrad:{value:null}, uRow:{value:0}, uRows:{value:1}, uR:{value:0.5}, uCy:{value:0.5}, uLod:{value:new THREE.Vector3()}}]),
    vertexShader:`uniform float uRow, uRows, uR, uCy; uniform vec3 uLod; varying vec2 vA, vB, vC, vD; varying vec4 vW; varying float vFade; varying mat3 vRot; uniform sampler2D uBt; uniform vec4 uBr; varying vec2 vBn;
#include <fog_pars_vertex>
void main() { vec3 ip = instanceMatrix[3].xyz, c0 = instanceMatrix[0].xyz, c1 = instanceMatrix[1].xyz, c2 = instanceMatrix[2].xyz; float sx = length(c0), sy = length(c1);
  vec3 toCam = cameraPosition - ip; float d = length(toCam), rs = uLod.x + uLod.y * sy; vFade = clamp((d - rs) / (uLod.z * rs), 0.0, 1.0);
  if (vFade <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   /* inside the hand-over distance the 3D model alone is drawn */
  vBn = vec2(0.0); if (uBr.z > 0.0) { vec2 bq = (ip.xz - uBr.xy) * uBr.zw; if (bq.x > 0.0 && bq.y > 0.0 && bq.x < 1.0 && bq.y < 1.0) vBn = texture2D(uBt, bq).rg; }
  vRot = mat3(c0 / sx, c1 / sy, c2 / length(c2)); vec3 ctr = ip + c1 * uCy;
  vec3 w = cameraPosition - ctr, o = normalize(vec3(dot(vRot[0], w), dot(vRot[1], w), dot(vRot[2], w)));   /* the camera direction in the model's own frame */
  float a = atan(o.x, o.z) / 6.2831853 * 8.0, k0 = floor(a), f = a - k0; k0 = mod(k0, 8.0); float k1 = mod(k0 + 1.0, 8.0);
  float e = clamp(asin(clamp(o.y, -1.0, 1.0)) / 0.6108652, 0.0, 1.0), v = (uRows - 1.0 - uRow + uv.y) / uRows;
  vA = vec2((k0 + uv.x) / 16.0, v); vB = vec2((k1 + uv.x) / 16.0, v); vC = vec2((8.0 + k0 + uv.x) / 16.0, v); vD = vec2((8.0 + k1 + uv.x) / 16.0, v);
  vW = vec4((1.0 - f) * (1.0 - e), f * (1.0 - e), (1.0 - f) * e, f * e);
  vec4 mvPosition = viewMatrix * vec4(ctr, 1.0); mvPosition.xy += position.xy * vec2(2.0 * uR * sx, 2.0 * uR * sy); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader:`uniform sampler2D uCol, uNor, uAlpha, uGrad; varying vec2 vA, vB, vC, vD; varying vec4 vW; varying float vFade; varying mat3 vRot; varying vec2 vBn;
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <fog_pars_fragment>
${VM.DITHER}
void main() { if (vmDither(gl_FragCoord.xy) >= vFade) discard;
  vec4 al = vec4(texture2D(uAlpha, vA, -0.6).r, texture2D(uAlpha, vB, -0.6).r, texture2D(uAlpha, vC, -0.6).r, texture2D(uAlpha, vD, -0.6).r) * vW; float a = al.x + al.y + al.z + al.w; if (a < 0.5) discard;
  vec3 col = (sRGBToLinear(texture2D(uCol, vA, -1.0)).rgb * al.x + sRGBToLinear(texture2D(uCol, vB, -1.0)).rgb * al.y + sRGBToLinear(texture2D(uCol, vC, -1.0)).rgb * al.z + sRGBToLinear(texture2D(uCol, vD, -1.0)).rgb * al.w) / a;
  vec3 n = (texture2D(uNor, vA).rgb * al.x + texture2D(uNor, vB).rgb * al.y + texture2D(uNor, vC).rgb * al.z + texture2D(uNor, vD).rgb * al.w) / a * 2.0 - 1.0;
  n = normalize((viewMatrix * vec4(vRot * n, 0.0)).xyz);   /* model frame -> world -> view, where three.js keeps the light directions */
  vec3 irr = ambientLightColor;
#if NUM_HEMI_LIGHTS > 0
  for (int i = 0; i < NUM_HEMI_LIGHTS; i++) irr += mix(hemisphereLights[i].groundColor, hemisphereLights[i].skyColor, 0.5 * dot(n, hemisphereLights[i].direction) + 0.5);
#endif
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) irr += texture2D(uGrad, vec2(dot(n, directionalLights[i].direction) * 0.5 + 0.5, 0.0)).r * directionalLights[i].color;
#endif
  if (vBn.x > 0.02) col = mix(col, vec3(0.05, 0.043, 0.038), clamp(vBn.x * 1.2, 0.0, 0.93));
  gl_FragColor = vec4(col * irr + vec3(1.1, 0.2, 0.015) * vBn.y * 0.35, 1.0);
#include <encodings_fragment>
#include <fog_fragment>
}`});
  const u = m.uniforms; u.uBt = VM.burn.t; u.uBr = VM.burn.r; u.uCol.value = I.col; u.uNor.value = I.nor; u.uAlpha.value = I.alpha; u.uGrad.value = celGrad2(); u.uRow.value = I.row; u.uRows.value = I.rows; u.uR.value = I.R; u.uCy.value = I.cy;
  u.uLod.value.set(VM.RANGE.imp[0], VM.RANGE.imp[1], VM.RANGE.imp[2]); return m; };
VM.impBatch = (I, mats, n) => { if (!VM.impGeo) VM.impGeo = new THREE.PlaneGeometry(1, 1);
  const im = new THREE.InstancedMesh(VM.impGeo, VM.impMat(I), n); im.instanceMatrix.array.set(mats.subarray(0, n * 16)); im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.vmLod = true; return im; };
// ---------------------------------------------------------------- one batch per model, culled copy by copy every frame
// After a map is built, loose copies of a model (scenes that merge their own props) and VM.place copies are gathered into instanced batches; a model
// with an impostor also gets an impostor batch holding every copy. Then, every frame, before three.js gathers and uploads anything (scene.onBeforeRender),
// each batch keeps only the copies inside the camera's view (with room for the shadows they cast into it) and, for a model with an impostor, not past
// its hand-over band. Nothing is decided ahead of time, so nothing can be late: what is drawn always matches the camera of that very frame.
VM.L = [];
// how light each model's leaves are on a map (their textures were painted for a softer light)
VM.TINT = {houston:{A13:1.9, A14:1.2}, china:{A7:1.15}, amazon:{A15:1.12, A16:1.25}};
VM.lodScan = () => { const S = VM.SETS[VM.ctx]; if (!S || typeof scene === 'undefined' || !scene) return; for (const c in S) { const A = VM.get(c), k = (VM.TINT[VM.ctx] || {})[c] || 1; if (A && A.mat.color) A.mat.color.setRGB(k, k, k * 0.96); }
  VM.L = VM.L.filter(e => e.hi && e.hi.parent === scene);
  const geoCode = new Map(); for (const c in S) { const A = VM.get(c); if (A) { geoCode.set(A.geo, c); const I = S[c] === 'imp' ? VM.imp(c) : null; A.mat.userData.uLod.value.fromArray(I ? VM.RANGE.imp : VM.RANGE.far); } }
  scene.updateMatrixWorld(true); const loose = new Map(), ims = [];
  scene.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { if (!o.userData.vmLod && geoCode.has(o.geometry)) ims.push(o); } else if (o.userData.vm && geoCode.has(o.geometry)) { const c = o.userData.vm; if (!loose.has(c)) loose.set(c, []); loose.get(c).push(o); } });
  const codes = new Set([...loose.keys(), ...Object.keys(VM.pend || {})]);
  for (const c of codes) { const list = loose.get(c) || [], P = (VM.pend || {})[c] || [], n = list.length + P.length / 16; if (!n) continue; const A = VM.get(c);
    if (!A) { const I = VM.imp(c); if (I) { const im = VM.impBatch(I, new Float32Array(P), P.length / 16); im.material.uniforms.uLod.value.set(0.001, 0, 0.001); scene.add(im); } continue; }   // impostor only (no 3D file)
    const im = new THREE.InstancedMesh(A.geo, A.mat, n); list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.parent.remove(o); }); im.instanceMatrix.array.set(P, list.length * 16);
    im.castShadow = true; im.receiveShadow = true; scene.add(im); ims.push(im); }
  VM.pend = {};
  for (const hi of ims) { hi.userData.vmLod = true; hi.frustumCulled = false; const c = geoCode.get(hi.geometry), I = S[c] === 'imp' ? VM.imp(c) : null, n = hi.count;
    const mats = hi.instanceMatrix.array.slice(0, n * 16), cols = hi.instanceColor ? hi.instanceColor.array.slice(0, n * 3) : null, H = new Float32Array(n), W = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = i * 16; H[i] = Math.hypot(mats[k + 4], mats[k + 5], mats[k + 6]); W[i] = Math.max(Math.hypot(mats[k], mats[k + 1], mats[k + 2]), Math.hypot(mats[k + 8], mats[k + 9], mats[k + 10])); }
    const e = {hi, mats, cols, H, W, n, A:VM.get(c)}; if (I) { e.imp = VM.impBatch(I, mats, n); scene.add(e.imp); }
    // copies past the area the sun's shadow map covers go to a twin batch that casts no shadow (they could not cast one into view anyway)
    for (const [key, geo] of [['mid', VM.lite(e.A, 34)], ['mds', VM.lite(e.A, 34)], ['far', e.imp ? null : VM.lite(e.A, 20)]]) { if (!geo || (key === 'mds' && geo === e.A.geo)) continue; const t = e[key] = new THREE.InstancedMesh(geo, hi.material, n); t.castShadow = key === 'mds';   /* mds: far enough for the lighter twin, near enough to throw a shadow */ t.receiveShadow = true; t.frustumCulled = false; t.userData.vmLod = true; t.count = 0; if (cols) t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); scene.add(t); } VM.L.push(e); }
  if (!scene.userData.vmTick) { scene.userData.vmTick = true; const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, cam) { prev.apply(this, arguments); if (VM.L.length && typeof camera !== 'undefined' && cam === camera) VM.lodTick(cam); }; }
  VM.lodM = null; };
// lighter twins of a model for the distance: corners that fall in the same cell (and look the same way) become one; small triangles vanish, the outline stays
VM.lite = (A, cells) => { const k = 'l' + cells; if (A[k]) return A[k]; const g = A.geo, p = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv, ix = g.index, n = ix ? ix.count : p.count; if (n / 3 < 3500) return A[k] = g;
  const id = new Map(), rep = new Int32Array(p.count).fill(-1), P = [], N = [], I = [], C = [], T = [], seen = new Set();
  const at = i => { if (rep[i] >= 0) return rep[i]; const o = nr.getY(i) > 0 ? 1 : 0, q = Math.round(p.getX(i) * cells) + ',' + Math.round(p.getY(i) * cells) + ',' + Math.round(p.getZ(i) * cells) + ',' + o; let j = id.get(q);
    if (j === undefined) { j = C.length; id.set(q, j); C.push(0); P.push(0, 0, 0); N.push(0, 0, 0); } C[j]++; P[j * 3] += p.getX(i); P[j * 3 + 1] += p.getY(i); P[j * 3 + 2] += p.getZ(i); N[j * 3] += nr.getX(i); N[j * 3 + 1] += nr.getY(i); N[j * 3 + 2] += nr.getZ(i); return rep[i] = j; };
  for (let i = 0; i < n; i += 3) { const a = at(ix ? ix.getX(i) : i), b = at(ix ? ix.getX(i + 1) : i + 1), c = at(ix ? ix.getX(i + 2) : i + 2); if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), M = Math.max(a, b, c), key = m * 4294967296 + (a + b + c - m - M) * 65536 + M; if (seen.has(key)) continue; seen.add(key); I.push(a, b, c); let u = 0, v = 0; for (let q = 0; q < 3; q++) { const w = ix ? ix.getX(i + q) : i + q; u += uv.getX(w) / 3; v += uv.getY(w) / 3; } T.push(u, v); }   // every facet keeps the colour at its own middle: no smears across the seams of the texture
  for (let j = 0; j < C.length; j++) { for (let q = 0; q < 3; q++) P[j * 3 + q] /= C[j]; const l = Math.hypot(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]) || 1; N[j * 3] /= l; N[j * 3 + 1] /= l; N[j * 3 + 2] /= l; }
  const m = I.length, P2 = new Float32Array(m * 3), N2 = new Float32Array(m * 3), U2 = new Float32Array(m * 2); for (let i = 0; i < m; i++) { const j = I[i] * 3, t = (i / 3 | 0) * 2; for (let q = 0; q < 3; q++) { P2[i * 3 + q] = P[j + q]; N2[i * 3 + q] = N[j + q]; } U2[i * 2] = T[t]; U2[i * 2 + 1] = T[t + 1]; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P2, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); o.computeBoundingSphere(); return A[k] = o; };
VM.FAR2 = 105;   // metres beyond which the lightest twin takes over
VM._fr = new THREE.Frustum(); VM._pm = new THREE.Matrix4(); VM._sp = new THREE.Sphere();
VM.NEAR = 44;   // … and within which they keep every leaf
VM.SHADOW = 62;   // metres from the camera within which copies cast shadows (the sun's shadow map spans 84 m around the player)
VM.lodTick = (cam) => { cam.updateMatrixWorld(); if (!viewMoved(VM.lodM || (VM.lodM = {}), cam)) return; VM._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); VM._fr.setFromProjectionMatrix(VM._pm);
  const p = cam.position, fr = VM._fr, sp = VM._sp, SH = VM.SHADOW;
  const put = (B, CA, cols, mats, k, i, j) => { const A = B.instanceMatrix.array; for (let q = 0; q < 16; q++) A[j * 16 + q] = mats[k + q]; if (CA) { CA[j * 3] = cols[i * 3]; CA[j * 3 + 1] = cols[i * 3 + 1]; CA[j * 3 + 2] = cols[i * 3 + 2]; } };
  const done = (B, a, CA) => { B.count = a; const at = B.instanceMatrix; at.updateRange.offset = 0; at.updateRange.count = Math.max(a, 1) * 16; at.needsUpdate = true;
    if (CA) { const ac = B.instanceColor; ac.updateRange.offset = 0; ac.updateRange.count = Math.max(a, 1) * 3; ac.needsUpdate = true; } };
  for (const e of VM.L) { const {mats, cols, H, W, n} = e, CH = cols ? e.hi.instanceColor.array : null, CM = cols ? e.mid.instanceColor.array : null, CF = cols && e.far ? e.far.instanceColor.array : null, CS = cols && e.mds ? e.mds.instanceColor.array : null, F2 = VM.FAR2 * VM.FAR2, [ra, rb, rz] = e.imp ? VM.RANGE.imp : VM.RANGE.far; let a = 0, b = 0, c = 0, s2 = 0;
    for (let i = 0; i < n; i++) { const k = i * 16, h = H[i], x = mats[k + 12], y = mats[k + 13], z = mats[k + 14], dx = x - p.x, dy = y - p.y, dz = z - p.z, d2 = dx * dx + dy * dy + dz * dz, cr = Math.max(h, W[i]) * 0.75;
      const rs = (ra + rb * h) * (1 + rz) + 1; if (d2 > rs * rs) continue;   // past the hand-over band (impostor) or the fade-out
      sp.center.set(x, y + h * 0.5, z);
      if (d2 < (SH + cr) * (SH + cr)) { sp.radius = cr + h * 1.5 + VIEW_R + Math.sqrt(d2) * VIEW_A; if (fr.intersectsSphere(sp)) { if (e.mds && d2 > (VM.NEAR + cr) * (VM.NEAR + cr)) put(e.mds, CS, cols, mats, k, i, s2++); else put(e.hi, CH, cols, mats, k, i, a++); } }   // the crown, and the shadow it may cast into view
      else { sp.radius = cr + VIEW_R + Math.sqrt(d2) * VIEW_A; if (fr.intersectsSphere(sp)) { if (e.far && d2 > F2) put(e.far, CF, cols, mats, k, i, c++); else put(e.mid, CM, cols, mats, k, i, b++); } } }
    done(e.hi, a, CH); if (e.mds) done(e.mds, s2, CS); done(e.mid, b, CM); if (e.far) done(e.far, c, CF); } };
// every batch of baked props goes through flushBake: the scan follows it
if (typeof flushBake === 'function') { const FB = flushBake; flushBake = function () { FB.apply(this, arguments); try { VM.lodScan(); } catch (e) { console.warn('veg lod', e); } }; }
// ---------------------------------------------------------------- which model a VEG call stands for, on the map being built
(() => {
  const bl = (c) => VEG.m['bl' + c], is = (m, c) => m && m === bl(c), ctx = () => VM.ctx;
  const treeCode = (o) => { const c = ctx();
    if (o.weep) return 'A9'; if (c === 'dronerace') return o.kind === 'tall' ? 'A8' : 'A21';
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
    const run = (self, a) => { const r = f.apply(self, a); if (c !== 'opening') try { VM.lodScan(); } catch (e) { console.warn('veg lod', e); } return r; };   // the downhill merges its own props: gather its models after
    O.play = function (...a) { if (VM.ready(c)) return run(this, a);
      VM.use(c, () => { try { run(this, a); } catch (err) { console.error(err); if (typeof a[0] === 'function') a[0](); } }); }; }
})();
