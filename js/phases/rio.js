'use strict';
/* =====================================================================
   FASE 1 — RIO DE JANEIRO (Copacabana) · Outubro 2026 · stealth + diálogo
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const ZMIN = -335, ZMAX = 28, MZ = -305, ZT = ZMIN - 62, ZF = ZMAX + 560; // ZT: the tunnel through Morro do Leme at the end of the avenue; ZF: how far the avenue goes on beyond the start
  const P = {
    npcRegion:'rio', // NPC models: this map's own cast first (npc_rio_<kind>_<f|m>), then the shared cast
    id:'rio', flag:'br', music:'sambaEnredo', callMode:'video', need:20, touch:['talk', 'crouch', 'sprint', 'use', 'mega'], touchIcons:{use:'bike'}, touchLabels:{use:'bike'},
    sky:{top:0x2a78d0, bot:0xcfe4f4, fog:0xd4e6f2, sunPos:[260, 320, -1000], clouds:16},
    hero:{glb:'models/thiago.glb', cel:true, skin:0xde8a66, eye:0x3a1e12, hair:0x0a0606, hairImg:'textures/thiago_hair.png', style:'curly', top:{img:'textures/thiago_shirt.png'}, sleeve:{img:'textures/thiago_sleeve.png'}, collar:0x2f8a3c, cuff:0x2f8a3c, legs:{img:'textures/thiago_jeans.png'}, shoes:0xf4f4f2, extras:['backpack', 'megaphone'], female:false},
  };
  let seaU, militants, crowd, posts, buildingMats, lampMat, endLights, dissuaded = 0; const ND = 5;   // second mission: talk 5 enemies out of it with the megaphone or the phone
  const rioDone = () => E.count >= P.need && dissuaded >= ND;

  function makeSea() {
    seaU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime:{value:0}, uDeep:{value:lin(0x0a3f6e)}, uShallow:{value:lin(0x2a9fb0)}, uFoam:{value:lin(0xf4f8fa)}, uSky:{value:lin(0xa9cdea)},
      uSun:{value:new THREE.Vector3(0.26, 0.32, -1).normalize()}, uShore:{value:40.5}, uNight:{value:0}
    }]);
    const mat = new THREE.ShaderMaterial({uniforms:seaU, fog:true,
      vertexShader:`uniform float uTime; varying vec3 vW; varying float vH;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position,1.0);
          float k = smoothstep(40.0, 60.0, w.x) * 0.8 + 0.2;
          float h = (sin(w.x*0.06+uTime*1.1)*0.32 + sin(w.z*0.09+w.x*0.02+uTime*0.85)*0.22 + sin((w.x*0.7+w.z)*0.17+uTime*1.6)*0.08) * k;
          w.y += h; vW = w.xyz; vH = h; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uSky; uniform vec3 uSun; uniform float uShore; uniform float uNight;
        varying vec3 vW; varying float vH;
        #include <common>
        #include <fog_pars_fragment>
        float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*nz(p);p*=2.03;a*=.5;}return v;}
        void main(){
          vec2 q = vW.xz*0.35;
          float e = 0.6;
          float n0 = fbm(q + vec2(uTime*0.25, uTime*0.12)) + fbm(q*1.7 - vec2(uTime*0.18, -uTime*0.2))*0.5;
          float nx = fbm(q + vec2(e,0.) + vec2(uTime*0.25, uTime*0.12)) - fbm(q - vec2(e,0.) + vec2(uTime*0.25, uTime*0.12));
          float nzz = fbm(q + vec2(0.,e) + vec2(uTime*0.25, uTime*0.12)) - fbm(q - vec2(0.,e) + vec2(uTime*0.25, uTime*0.12));
          float dx = cos(vW.x*0.06+uTime*1.1)*0.019 + cos((vW.x*0.7+vW.z)*0.17+uTime*1.6)*0.01;
          float dz = cos(vW.z*0.09+vW.x*0.02+uTime*0.85)*0.02;
          vec3 n = normalize(vec3(-dx*3. - nx*0.35, 1., -dz*3. - nzz*0.35));
          vec3 v = normalize(cameraPosition - vW);
          float d = clamp((vW.x - uShore)/80., 0., 1.);
          vec3 water = mix(uShallow, uDeep, pow(d, 0.5));
          float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
          vec3 col = mix(water, uSky, fres*0.75);
          vec3 r = reflect(-normalize(uSun), n);
          col += vec3(1.0,0.95,0.85) * pow(max(dot(r, v), 0.), 180.) * 3.0 * (1.0-uNight);
          float sh = vW.x - uShore - sin(vW.z*0.11 + uTime*0.6)*1.1 - (sin(uTime*0.5)*0.5+0.5)*2.4;
          float foam = (1.0 - smoothstep(0.0, 1.8, sh)) + (1.0 - smoothstep(0.0, 0.9, abs(sh - 5.0)))*0.45*nz(vW.xz*0.8+uTime*0.4);
          foam += smoothstep(0.62, 0.8, n0) * 0.25 * (1.0 - d*0.7);
          col = mix(col, uFoam, clamp(foam, 0., 1.));
          col = mix(col, col * vec3(0.12, 0.16, 0.3), uNight);
          gl_FragColor = vec4(col, 1.);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`});
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1500, 2100, 150, 200), mat);
    sea.rotation.x = -Math.PI / 2; sea.position.set(40 + 750, -0.25, -250); scene.add(sea);
  }
  // ------------------------------------------------------------------ mountains: a polar terrain mesh per hill — irregular outline, ridges and gullies from fractal noise, Atlantic-forest canopy on the gentle slopes and bare granite where the rock is steep (as on Pão de Açúcar, Corcovado and Dois Irmãos)
  let MT = null;
  function mtnKit() { if (MT) return MT;
    const N = 128, R = new Float32Array(N * N); for (let i = 0; i < R.length; i++) R[i] = Math.random();
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, a = R[((yi & 127) << 7) + (xi & 127)], b = R[((yi & 127) << 7) + ((xi + 1) & 127)], c = R[(((yi + 1) & 127) << 7) + (xi & 127)], d = R[(((yi + 1) & 127) << 7) + ((xi + 1) & 127)], u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vn(x * f, y * f) * a; f *= 2.07; a *= 0.5; } return s; };
    const detail = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const x = Math.random() * w, y = Math.random() * h, r = 3 + Math.random() * 7, v = 175 + Math.random() * 50 | 0; const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r); gr.addColorStop(0, `rgb(${Math.min(255, v + 30)},${Math.min(255, v + 30)},${Math.min(255, v + 30)})`); gr.addColorStop(0.7, `rgb(${v},${v},${v})`); gr.addColorStop(1, 'rgba(40,40,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } noiseOverlay(g, w, h, 0.12, 1); });
    const rockT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d4d0c8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = Math.random() * w, l = 40 + Math.random() * 200; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, `rgba(${60 + Math.random() * 40 | 0},${60 + Math.random() * 40 | 0},${55 + Math.random() * 40 | 0},${(0.15 + Math.random() * 0.3).toFixed(2)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, Math.random() * h * 0.5, 2 + Math.random() * 6, l); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,250,${(0.05 + Math.random() * 0.12).toFixed(2)})`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 14, 20 + Math.random() * 60); } noiseOverlay(g, w, h, 0.14, 1); });
    MT = {fbm, forest:stdMat({map:detail, vertexColors:true, roughness:0.95}), rock:stdMat({map:rockT, vertexColors:true, roughness:0.85, metalness:0.02})};
    return MT; }
  function mountain(x, z, r, h, o = {}) { const irr = o.irr !== undefined ? o.irr : 0.55; // o: {sx, sz, shape:'hill'|'sugar'|'peak', rock (0..1), seed, top (flat summit for a statue)}
    const K = mtnKit(), sx = o.sx || 1, sz = o.sz || 1, sd = o.seed !== undefined ? o.seed : Math.random() * 50, shape = o.shape || 'hill', RINGS = 34, SEG = 84;
    const prof = (p) => shape === 'sugar' ? Math.pow(Math.max(0, 1 - Math.pow(p, 2.6)), 0.6) : shape === 'peak' ? Math.pow(Math.cos(Math.min(1, p) * Math.PI / 2), 1.25) : Math.pow(Math.cos(Math.min(1, p) * Math.PI / 2), 1.7);
    const pos = [], col = [], uv = [], idx = [], green = [new THREE.Color(0x2c5226), new THREE.Color(0x4a7234), new THREE.Color(0x3a6a2c), new THREE.Color(0x5e8040)].map(c => c.multiplyScalar(0.55)), grey = [new THREE.Color(0x8e8a82), new THREE.Color(0xb2ada2), new THREE.Color(0x7e7a74)].map(c => c.multiplyScalar(1.0));
    for (let i = 0; i <= RINGS; i++) { const p = i / RINGS; for (let j = 0; j < SEG; j++) { const a = j / SEG * Math.PI * 2, rr = r * (1 + (K.fbm(Math.cos(a) * 1.4 + sd, Math.sin(a) * 1.4 + sd) - 0.5) * irr), px = Math.cos(a) * rr * p * sx, pz = Math.sin(a) * rr * p * sz;
        const n = K.fbm(px / r * 2.6 + sd, pz / r * 2.6 - sd), rid = 1 - Math.abs(K.fbm(px / r * 4 + sd * 2, pz / r * 4) * 2 - 1), damp = o.top ? Math.min(1, p / 0.12) : 1;
        let y = h * prof(p) + (n - 0.5) * h * 0.22 * Math.sin(Math.min(1, p) * Math.PI) * damp + rid * h * 0.07 * (1 - p) * damp; if (i === RINGS) y = -4;
        pos.push(px, y, pz); uv.push(px / 22, pz / 22); col.push(0, 0, 0); } }
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j, b = i * SEG + (j + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    // colour every vertex: canopy greens with darker gullies and lighter crowns, granite where the slope is steep or above the tree line
    const P = g.attributes.position, Nn = g.attributes.normal, C = g.attributes.color, rockLine = o.rock !== undefined ? o.rock : 0.86, tmp = new THREE.Color(), rockMask = new Float32Array(P.count);
    for (let k = 0; k < P.count; k++) { const px = P.getX(k), py = P.getY(k), pz = P.getZ(k), ny = Nn.getY(k), n = K.fbm(px / 9 + sd, pz / 9), m = K.fbm(px / 40 - sd, pz / 40);
      const steep = shape === 'sugar' ? 0.78 : 0.55, rk = Math.max(0, Math.min(1, (steep - ny) / 0.16 + (py / h - rockLine) / 0.08 + (n - 0.5) * 1.4)); const rk2 = shape === 'sugar' ? Math.max(rk, Math.min(1, (py / h - 0.1) / 0.12 + (n - 0.5) * 0.8)) : rk; rockMask[k] = rk2;
      tmp.copy(green[0]).lerp(green[1], Math.min(1, Math.max(0, n * 1.3 - 0.1))).lerp(green[m > 0.55 ? 3 : 2], Math.abs(m - 0.5)); tmp.multiplyScalar(0.75 + 0.45 * Math.max(0, ny));
      const gr2 = new THREE.Color().copy(grey[0]).lerp(grey[n > 0.5 ? 1 : 2], Math.abs(n - 0.5) * 1.6); tmp.lerp(gr2, rockMask[k]); C.setXYZ(k, tmp.r, tmp.g, tmp.b); }
    const me = new THREE.Mesh(g, rockMask.some(v => v > 0.5) && shape === 'sugar' ? K.rock : K.forest); me.position.set(x, -1, z); me.receiveShadow = false; scene.add(me);
    if (shape !== 'sugar' && rockMask.some(v => v > 0.6)) { const g2 = g.clone(); const C2 = g2.attributes.color; const keep = []; const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) if (rockMask[ix[t]] > 0.55 && rockMask[ix[t + 1]] > 0.55 && rockMask[ix[t + 2]] > 0.55) keep.push(ix[t], ix[t + 1], ix[t + 2]); g2.setIndex(keep); const r2 = new THREE.Mesh(g2, K.rock); r2.position.set(x, -0.9, z); r2.scale.setScalar(1.001); scene.add(r2); }
    return me;
  }
  function christ(x, y, z, s) {
    const g = new THREE.Group(), w = toon(0xe9e5dc, {roughness:0.65});
    mesh(CG.box, w, g, 0, 4, 0).scale.set(9, 8, 9);
    mesh(CG.box, w, g, 0, 8.6, 0).scale.set(7, 1.2, 7);
    const robe = new THREE.Mesh(new THREE.LatheGeometry([[2.2, 0], [2.6, 3], [2.4, 8], [2.0, 13], [1.6, 17], [1.3, 19.5], [0, 20]].map(p => new THREE.Vector2(p[0], p[1])), 24), w);
    robe.position.y = 9.2; robe.scale.z = 0.7; robe.castShadow = true; g.add(robe);
    const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 28, 12), w); arms.rotation.z = Math.PI / 2; arms.position.y = 26.2; g.add(arms);
    const drape = mesh(CG.box, w, g, 0, 24.5, 0); drape.scale.set(24, 3.2, 1.2);
    for (const sd of [-1, 1]) { const hnd = mesh(CG.sph, w, g, sd * 14.4, 26, 0); hnd.scale.set(1, 1.2, 0.6); }
    mesh(CG.cyl, w, g, 0, 28.2, 0).scale.set(0.9, 1.6, 0.9);
    const hd = mesh(CG.sph, w, g, 0, 30.2, 0.1); hd.scale.set(1.35, 1.65, 1.4);
    g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
  }
  // the end of the avenue at Morro do Leme: a stone-clad portal with an arched opening, a concrete arch ring, the tunnel name, lined walls and ceiling lights going deep into the hill
  function tunnel() {
    const X0 = -46, X1 = 4, H = 17, A0 = -24.2, A1 = -9.3, AY = 5.4, AR = (A1 - A0) / 2, AC = (A0 + A1) / 2;
    const stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a49c90'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32 - 32; x < w; x += 64) { g.fillStyle = pick(['#b0a89a', '#9c9488', '#aaa294', '#948c80', '#b8b0a2']); g.fillRect(x + 2, y + 2, 60, 28); } g.fillStyle = 'rgba(40,36,30,.25)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); noiseOverlay(g, w, h, 0.12, 1); for (let i = 0; i < 14; i++) { const x = rand(0, w), l = rand(30, 140), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(50,60,40,.3)'); gr.addColorStop(1, 'rgba(50,60,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, rand(3, 8), l); } });
    const stoneM = texMat(stone, 1, 1, {roughness:0.9}); stoneM.map.repeat.set(1 / 6, 1 / 6);
    // portal face with the arch cut out
    const sh = new THREE.Shape(); sh.moveTo(X0, 0); sh.lineTo(A0, 0); sh.lineTo(A0, AY); sh.absarc(AC, AY, AR, Math.PI, 0, true); sh.lineTo(A1, 0); sh.lineTo(X1, 0); sh.lineTo(X1, H - 2); sh.lineTo(X1 - 6, H); sh.lineTo(X0 + 6, H); sh.lineTo(X0, H - 2); sh.lineTo(X0, 0);
    const pg = new THREE.ExtrudeGeometry(sh, {depth:3, bevelEnabled:false, curveSegments:24}); const portal = new THREE.Mesh(pg, stoneM); portal.position.set(0, 0, ZT - 3); portal.castShadow = portal.receiveShadow = true; scene.add(portal);
    // concrete arch ring standing proud of the face, and a coping along the top
    const ring = new THREE.Shape(); ring.absarc(AC, AY, AR + 0.9, Math.PI, 0, true); ring.lineTo(A1, AY); ring.absarc(AC, AY, AR, 0, Math.PI, false); ring.lineTo(A0 - 0.9, AY);
    const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, {depth:0.5, bevelEnabled:false, curveSegments:24}), toon(0xd8d4cc, {roughness:0.8})); rm.position.set(0, 0, ZT - 0.1); scene.add(rm);
    for (const x of [A0 - 0.45, A1 + 0.45]) mesh(CG.box, toon(0xd8d4cc, {roughness:0.8}), scene, x, AY / 2, ZT + 0.15).scale.set(0.9, AY, 0.5);
    mesh(CG.box, toon(0xcac4b8, {roughness:0.8}), scene, (X0 + X1) / 2, H + 0.2, ZT - 1.5).scale.set(X1 - X0 - 12, 0.4, 3.4);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('TÚNEL NOVO', {w:420, h:60, bg:'#a49c90', color:'#2a2622', size:40}), roughness:0.8})); nm.position.set(AC, AY + AR + 1.9, ZT + 0.02); scene.add(nm);
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.2), stdMat({map:textTex(['↑ BOTAFOGO · CENTRO', 'Túnel Novo  ·  Av. Princesa Isabel'], {w:420, h:132, bg:'#0f5a32', color:'#fff', size:28}), side:THREE.DoubleSide})); gs.position.set(AC, 9.6, ZT + 18); scene.add(gs);
    for (const x of [-23.4, -10]) mesh(CG.box, toon(0x5a5e64, {metalness:0.5}), scene, x, 5, ZT + 18).scale.set(0.22, 10, 0.22); mesh(CG.box, toon(0x5a5e64, {metalness:0.5}), scene, AC, 9.6, ZT + 17.9).scale.set(14, 0.2, 0.2);
    // the bore: a long straight tube lined with pale tiles above a dark dado and a yellow band; the light falls off with depth (vertex shading), the road and its lane markings run on inside, lamps in two lines, reflective studs, jet fans and green exit signs mark the distance, and the daylight of the far portal shines at the end
    const L = 190, Z0 = ZT - 3, ZE = Z0 - L, HT = AY + AR;
    const lin2 = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d4ca'; g.fillRect(0, 0, w, h); for (let y = 0; y < h * 0.88; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = pick(['#e2ded4', '#d0ccc2', '#dad6cc']); g.fillRect(x + 1, y + 1, 30, 14); }
      g.fillStyle = 'rgba(40,36,30,.18)'; for (let y = 0; y < h * 0.88; y += 16) g.fillRect(0, y, w, 1.5); const sg = g.createLinearGradient(0, 0, 0, h * 0.35); sg.addColorStop(0, 'rgba(30,28,26,.55)'); sg.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h * 0.35);
      g.fillStyle = '#e0b830'; g.fillRect(0, h * 0.88, w, h * 0.025); g.fillStyle = '#34363a'; g.fillRect(0, h * 0.905, w, h * 0.095); noiseOverlay(g, w, h, 0.08, 1); });
    const inner = new THREE.Shape(); inner.moveTo(A0, -0.1); inner.lineTo(A0, AY); inner.absarc(AC, AY, AR, Math.PI, 0, true); inner.lineTo(A1, -0.1); inner.lineTo(A1 + 0.6, -0.1); inner.lineTo(A1 + 0.6, AY); inner.absarc(AC, AY, AR + 0.6, 0, Math.PI, false); inner.lineTo(A0 - 0.6, -0.1);
    const bg = new THREE.ExtrudeGeometry(inner, {depth:L, bevelEnabled:false, curveSegments:24, steps:38});
    const fall = (z) => { const d = (Z0 - z) / L; return Math.max(0.16, 0.95 - d * 2.4) + Math.max(0, (d - 0.82) / 0.18) * 0.7; }; // bright at the entrance, dim in the middle, lit again by the far portal
    { const uv = bg.attributes.uv, pos = bg.attributes.position, col = []; for (let i = 0; i < uv.count; i++) { const y = pos.getY(i), x = pos.getX(i), z = pos.getZ(i) + ZE; uv.setXY(i, (Z0 - z) / 8, Math.max(0, y) / HT); const f = fall(z); col.push(f, f, f * 0.98); }
      uv.needsUpdate = true; bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
    const boreM = stdMat({map:lin2, vertexColors:true, side:THREE.DoubleSide, roughness:0.7}); boreM.map.wrapS = THREE.RepeatWrapping;
    const bore = new THREE.Mesh(bg, boreM); bore.position.set(0, 0, ZE); bore.castShadow = true; bore.receiveShadow = true; scene.add(bore);
    // the road inside: its own strip with the same markings, shaded by the same fall-off, and a polished centre where the tyres run
    { const rg = new THREE.PlaneGeometry(A1 - A0, L, 1, 38); rg.rotateX(-Math.PI / 2); const P3 = rg.attributes.position, U3 = rg.attributes.uv, col = []; for (let i = 0; i < P3.count; i++) { const z = P3.getZ(i) + (Z0 + ZE) / 2; U3.setXY(i, (P3.getX(i) + (A1 - A0) / 2) / (A1 - A0), (Z0 - z) / 9); const f = fall(z) * 0.9; col.push(f, f, f); }
      rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const rt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a3a3e'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); for (const x of [0.22, 0.34, 0.66, 0.78]) { const gr = g.createLinearGradient(w * (x - 0.05), 0, w * (x + 0.05), 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(10,10,12,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(w * (x - 0.05), 0, w * 0.1, h); }
        g.fillStyle = '#f0eee4'; g.fillRect(w * 0.494, 0, w * 0.012, h * 0.5); g.fillStyle = '#e8c840'; g.fillRect(w * 0.035, 0, w * 0.012, h); g.fillRect(w * 0.953, 0, w * 0.012, h); for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(w * 0.47, y, w * 0.06, 3); } });
      const rm2 = new THREE.Mesh(rg, stdMat({map:rt, vertexColors:true, roughness:0.45, metalness:0.15})); rm2.material.map.wrapT = THREE.RepeatWrapping; rm2.position.set(AC, 0.03, (Z0 + ZE) / 2); rm2.receiveShadow = true; scene.add(rm2); }
    // the far portal: daylight framed by the arch, with a soft glow
    { const ex = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s2 = new THREE.Shape(); s2.moveTo(A0, 0); s2.lineTo(A0, AY); s2.absarc(AC, AY, AR, Math.PI, 0, true); s2.lineTo(A1, 0); s2.lineTo(A0, 0); return s2; })(), 20), new THREE.MeshBasicMaterial({color:0xf2f0e6, fog:false})); ex.position.set(0, 0, ZE + 0.3); scene.add(ex);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,250,235,.85)'); gr.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent:true, depthWrite:false, fog:false})); glow.scale.set(26, 18, 1); glow.position.set(AC, HT * 0.45, ZE + 4); scene.add(glow); }
    // lamps, studs, fans, exit signs, walkways
    const lampT = stdMat({color:0xfff0c8, emissive:0xffe0a0, emissiveIntensity:1.6, fog:false});
    for (let z = Z0 - 4; z > ZE + 2; z -= 5) for (const s of [-1, 1]) { const q = mesh(CG.box, lampT, scene, AC + s * AR * 0.56, AY + AR * 0.8, z); q.scale.set(0.42, 0.1, 2.6); q.rotation.z = s * 0.5; q.castShadow = false; }
    const stud = stdMat({color:0xff8a20, emissive:0xff7a10, emissiveIntensity:1.2, fog:false}); for (let z = Z0 - 3; z > ZE + 2; z -= 8) for (const x of [A0 + 0.9, A1 - 0.9]) { const q = mesh(CG.box, stud, scene, x, 0.95, z); q.scale.set(0.06, 0.12, 0.2); q.castShadow = false; }
    for (let z = Z0 - 30; z > ZE + 20; z -= 48) for (const s of [-1, 1]) { const f = mesh(CG.cyl, toon(0x7a7e84, {metalness:0.5}), scene, AC + s * 2.2, HT - 1.3, z); f.scale.set(0.55, 3.2, 0.55); f.rotation.x = Math.PI / 2; f.castShadow = false; }
    const ex2 = stdMat({map:textTex('🚶 SAÍDA →', {w:128, h:48, bg:'#0f7a3a', color:'#fff', size:26}), emissive:0x2aff7a, emissiveIntensity:0.5, fog:false}); for (let z = Z0 - 20; z > ZE + 10; z -= 40) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), ex2); sg.position.set(A0 + 0.02, 2.4, z); sg.rotation.y = Math.PI / 2; scene.add(sg); }
    for (const x of [A0 + 0.45, A1 - 0.45]) mesh(CG.box, toon(0xb8b4ac), scene, x, 0.13, (Z0 + ZE) / 2).scale.set(0.9, 0.26, L);
    // carve the bore out of the hill: the hill's materials are clipped inside the box of the tunnel; a cap of earth and grass covers the tube where the hillside is lower than its crown
    renderer.localClippingEnabled = true;
    const cut = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), A0 - 0.7), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(A1 + 0.7)), new THREE.Plane(new THREE.Vector3(0, 1, 0), -(HT + 0.7)), new THREE.Plane(new THREE.Vector3(0, -1, 0), -1), new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZT + 14)), new THREE.Plane(new THREE.Vector3(0, 0, -1), ZE - 6)];
    const K = mtnKit(); for (const m of [K.forest, K.rock]) { m.clippingPlanes = cut; m.clipIntersection = true; m.clipShadows = true; }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(A1 - A0 + 5, 5, 60), stdMat({map:K.forest.map, color:0x4e7a32, roughness:0.95})); cap.position.set(AC, HT + 3.1, ZT - 33); scene.add(cap);
    // creepers and shrubs growing over the top of the portal
    for (let i = 0; i < 14; i++) { const g = VEG.bush({r:rand(1.4, 2.4), lobes:5, sprigs:8, color:pick([0x5e8a3c, 0x4e7a32, 0x6e9a44])}); g.position.set(rand(X0 + 4, X1 - 4), H + rand(-0.3, 0.4), ZT - rand(1, 4)); bake(g); }
  }
  // the limits of the map on the avenue: a line of steel crowd barriers across the road and the pavements, cones, and a banner saying the avenue is reserved for the demonstration
  function roadBlock(z, face) {
    const G = new THREE.Group(), steel = toon(0xb8bcc2, {metalness:0.7, roughness:0.35});
    for (let x = -27.5; x < 1.4; x += 2.3) { const b = new THREE.Group(); mesh(CG.box, steel, b, 0, 1.08, 0).scale.set(2.2, 0.06, 0.06); mesh(CG.box, steel, b, 0, 0.32, 0).scale.set(2.2, 0.05, 0.05); for (let k = -5; k <= 5; k++) mesh(CG.box, steel, b, k * 0.2, 0.7, 0).scale.set(0.025, 0.76, 0.025); for (const e of [-1, 1]) { mesh(CG.box, steel, b, e * 1.08, 0.55, 0).scale.set(0.05, 1.1, 0.05); const f = mesh(CG.box, steel, b, e * 1.08, 0.03, 0); f.scale.set(0.08, 0.05, 0.7); } b.position.set(x + 1.15, 0.03, z); G.add(b); }
    for (let x = -22; x < -10.5; x += 1.7) { const c = mesh(CG.cone, toon(0xff6a10), G, x, 0.38, z + face * 1.4); c.scale.set(0.24, 0.76, 0.24); mesh(CG.cyl, toon(0xf4f4f4), G, x, 0.42, z + face * 1.4).scale.set(0.19, 0.1, 0.19); }
    for (const x of [-23.2, -10.2]) mesh(CG.cyl, toon(0x3a3e44, {metalness:0.5}), G, x, 2.1, z - face * 0.4).scale.set(0.07, 4.2, 0.07);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 1.5), stdMat({map:textTex(['AVENIDA RESERVADA PARA A MANIFESTAÇÃO', 'Trânsito interditado · Desvio pela Rua Barata Ribeiro'], {w:760, h:92, bg:'#c8203a', color:'#fff', size:30}), side:THREE.DoubleSide, roughness:0.8})); ban.position.set(-16.7, 3.4, z - face * 0.4); if (face > 0) ban.rotation.y = Math.PI; G.add(ban); // the text reads the right way from the playing area
    bake(G);
  }
  // a trio elétrico parked in the middle of the avenue: a lorry cab and a long body covered in loudspeaker walls, LED panels and a top deck with railings, lights and flags
  function trio(x, z) {
    const g = new THREE.Group(), body = toon(0x1a1c22, {roughness:0.4, metalness:0.3}), chrome = toon(0xd8dcdf, {metalness:0.8, roughness:0.25});
    const spk = stdMat({map:canvasTex(128, 128, (c) => { c.fillStyle = '#16181c'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 2; y++) for (let x2 = 0; x2 < 2; x2++) { const cx = 32 + x2 * 64, cy = 32 + y * 64; const gr = c.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 28); gr.addColorStop(0, '#5a5e66'); gr.addColorStop(0.35, '#2a2c32'); gr.addColorStop(0.75, '#0c0d10'); gr.addColorStop(1, '#3a3c42'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 28, 0, 7); c.fill(); c.fillStyle = '#8a8e96'; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill(); } c.strokeStyle = '#2e3036'; c.lineWidth = 2; c.strokeRect(1, 1, 126, 126); }), roughness:0.6});
    spk.map.wrapS = spk.map.wrapT = THREE.RepeatWrapping;
    const led = stdMat({map:textTex(['♪ BLOCO DA CIDADANIA ♪', 'VOTE · PARTICIPE · FISCALIZE'], {w:640, h:120, bg:'#0a0a14', color:'#ffd400', size:40}), emissive:0xffffff, emissiveIntensity:0.6, roughness:0.4});
    // cab
    mesh(CG.box, toon(0xf2f2f2, {roughness:0.4}), g, 0, 1.9, 6.6).scale.set(2.5, 2.6, 2.4); mesh(CG.box, toon(0x1a2430, {roughness:0.1, metalness:0.3}), g, 0, 2.5, 7.82).scale.set(2.2, 1.0, 0.06); mesh(CG.box, chrome, g, 0, 1.1, 7.82).scale.set(2.2, 0.6, 0.08); for (const s of [-0.85, 0.85]) mesh(CG.box, stdMat({color:0xfff4d0, emissive:0xfff0c0, emissiveIntensity:0.6}), g, s, 1.0, 7.87).scale.set(0.34, 0.18, 0.04);
    mesh(CG.box, body, g, 0, 0.75, 0).scale.set(2.5, 0.5, 15.4);
    // body with speaker walls on both sides and at the back, LED panel along the top
    mesh(CG.box, body, g, 0, 2.7, -0.6).scale.set(2.6, 3.4, 12.4);
    for (const s of [-1, 1]) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 2.4), spk); w2.material = spk; spk.map.repeat.set(6, 1.2); w2.position.set(s * 1.31, 2.2, -0.6); w2.rotation.y = s * Math.PI / 2; g.add(w2);
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 0.9), led); lp.position.set(s * 1.312, 3.85, -0.6); lp.rotation.y = s * Math.PI / 2; g.add(lp); }
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.2), spk); bk.position.set(0, 2.7, -6.81); bk.rotation.y = Math.PI; g.add(bk);
    // top deck: floor, railings, speaker stacks, a small canopy, flags and coloured lights
    mesh(CG.box, toon(0x2a2c32, {metalness:0.4}), g, 0, 4.45, -0.6).scale.set(2.8, 0.1, 12.6);
    for (const s of [-1, 1]) { mesh(CG.box, chrome, g, s * 1.36, 5.45, -0.6).scale.set(0.05, 0.05, 12.6); for (let k = -6; k <= 6; k++) mesh(CG.box, chrome, g, s * 1.36, 4.95, -0.6 + k).scale.set(0.04, 1.0, 0.04); }
    for (const zz of [-5.6, 4.4]) { mesh(CG.box, body, g, 0, 5.3, zz).scale.set(2.4, 1.6, 1.0); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), spk); f.position.set(0, 5.3, zz + (zz > 0 ? 0.51 : -0.51)); if (zz < 0) f.rotation.y = Math.PI; g.add(f); }
    for (const zz of [-3, 0, 3]) mesh(CG.box, toon(0x3a3c42, {metalness:0.5}), g, 0, 6.4, zz).scale.set(2.6, 0.1, 0.1);
    for (let k = 0; k < 22; k++) { const c = [0xff3a5a, 0xffd400, 0x3ab0ff, 0x4aff7a][k % 4]; const b = mesh(CG.sph, stdMat({color:c, emissive:c, emissiveIntensity:0.8}), g, (k % 2 ? 1 : -1) * 1.36, 5.55, -6.5 + k * 0.56); b.scale.setScalar(0.07); b.castShadow = false; }
    for (const [fx, fz, col] of [[-1.2, -6.3, 0x009c3b], [1.2, -6.3, 0xffdf00], [-1.2, 5.0, 0x002776], [1.2, 5.0, 0xf2f2f2]]) { mesh(CG.cyl, chrome, g, fx, 6.3, fz).scale.set(0.03, 1.8, 0.03); const fl = mesh(CG.box, toon(col, {side:THREE.DoubleSide}), g, fx, 6.9, fz - 0.45); fl.scale.set(0.02, 0.55, 0.85); }
    // wheels on three axles
    for (const zz of [6.2, -3.4, -5.0]) for (const s of [-1, 1]) { const w = mesh(CG.cyl, toon(0x141414, {roughness:0.9}), g, s * 1.15, 0.52, zz); w.scale.set(0.52, 0.36, 0.52); w.rotation.z = Math.PI / 2; const h = mesh(CG.cyl, chrome, g, s * 1.34, 0.52, zz); h.scale.set(0.24, 0.04, 0.24); h.rotation.z = Math.PI / 2; }
    g.position.set(x, 0, z); g.rotation.y = Math.PI; bake(g); E.box(x - 1.5, x + 1.5, z - 8, z + 8, 7);
  }
  // planters at the building entrances: a tapered fibre-cement pot with a rim and a band, dark soil, a clipped box ball with fresh tips
  let PL = null;
  function planter(x, z) {
    PL = PL || { pot:stdMat({map:canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#8c8478'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 1); noiseOverlay(g, w, h, 0.06, 4); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h * 0.18, w, 2); g.fillRect(0, h * 0.78, w, 2); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(40,30,20,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), roughness:0.85}),
      rim:toon(0x9c948a, {roughness:0.8}), soil:toon(0x3a2a1c, {roughness:1}), geo:new THREE.CylinderGeometry(0.34, 0.25, 0.62, 20, 1), rimG:new THREE.TorusGeometry(0.33, 0.035, 6, 20) };
    const g = new THREE.Group(); mesh(PL.geo, PL.pot, g, 0, 0.31, 0); const r = mesh(PL.rimG, PL.rim, g, 0, 0.61, 0); r.rotation.x = Math.PI / 2; const so = mesh(CG.cyl, PL.soil, g, 0, 0.6, 0); so.scale.set(0.31, 0.02, 0.31); mesh(CG.cyl, PL.rim, g, 0, 0.02, 0).scale.set(0.27, 0.04, 0.27);
    const b = VEG.bush({r:0.46, lobes:5, sprigs:10, color:pick([0x3e7a34, 0x4a8a3a, 0x356a2c])}); b.position.set(0, 0.6, 0); g.add(b);
    g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; bake(g);
  }
  // the orange street litter bin of Rio: a ribbed plastic body with a rolled rim and a hinged lid, a front opening, a white label, clamped to a grey pole
  let LB = null;
  function litterBin(x, z) {
    LB = LB || { body:stdMat({map:canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ee6a12'; g.fillRect(0, 0, w, h); for (let x2 = 0; x2 < w; x2 += 8) { const gr = g.createLinearGradient(x2, 0, x2 + 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = gr; g.fillRect(x2, 0, 8, h); }
        g.fillStyle = '#ffffff'; g.fillRect(w * 0.38, h * 0.36, w * 0.24, h * 0.3); g.fillStyle = '#ee6a12'; g.font = 'bold 11px Arial'; g.fillText('LIXO', w * 0.41, h * 0.57); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, h - 5, w, 5); noiseOverlay(g, w, h, 0.05, 1); }), roughness:0.45, metalness:0.05}),
      dark:toon(0x1a1a1a, {roughness:0.9}), pole:toon(0x8a8e92, {metalness:0.6, roughness:0.35}), geo:new THREE.CylinderGeometry(0.25, 0.21, 0.56, 20, 1, true), rimG:new THREE.TorusGeometry(0.25, 0.025, 6, 20), lid:new THREE.SphereGeometry(0.255, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2) };
    const g = new THREE.Group(); mesh(CG.cyl, LB.pole, g, 0, 0.6, -0.28).scale.set(0.04, 1.2, 0.04); for (const y of [0.72, 1.0]) mesh(CG.box, LB.pole, g, 0, y, -0.25).scale.set(0.14, 0.05, 0.08);
    const bd = mesh(LB.geo, LB.body, g, 0, 0.86, 0); bd.material.side = THREE.DoubleSide; const bt = mesh(CG.cyl, LB.body, g, 0, 0.58, 0); bt.scale.set(0.21, 0.02, 0.21);
    const rim = mesh(LB.rimG, LB.body, g, 0, 1.14, 0); rim.rotation.x = Math.PI / 2; mesh(CG.cyl, LB.dark, g, 0, 1.1, 0).scale.set(0.22, 0.02, 0.22);
    const lid = mesh(LB.lid, LB.body, g, 0, 1.15, 0); lid.scale.set(1, 0.32, 1); const op = mesh(CG.box, LB.dark, g, 0, 1.06, 0.215); op.scale.set(0.22, 0.09, 0.06);
    g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; bake(g);
  }
  function world() {
    const LEN = ZMAX - ZMIN + 60;
    plane(-1560, 40, -1200, 1300, surf('grass', 140, 200), -0.06);
    const wave = canvasTex(512, 512, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const s = x / w * 3 + 0.22 * Math.sin(y / h * Math.PI * 4); const black = ((s % 1) + 1) % 1 < 0.5; const c = (black ? 38 : 236) + (Math.random() * 18 - 9); const i = (y * w + x) * 4;
        img.data[i] = c; img.data[i + 1] = c - (black ? 0 : 4); img.data[i + 2] = c - (black ? -2 : 10); img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      g.strokeStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 5; x < w; x += 10) { g.strokeRect(x, y, 10, 9); }
    });
    plane(-10, 1.5, ZT - 4, ZF, texMat(wave, 2, (ZF - ZT) / 7, {roughness:0.75}), 0.02);
    plane(-28, -22.5, ZT - 4, ZF, texMat(wave, 0.8, (ZF - ZT) / 7, {roughness:0.75}), 0.02);
    const road = canvasTex(256, 512, (g, w, h) => { g.drawImage(getTex('asphalt').image, 0, 0, w, h / 2); g.drawImage(getTex('asphalt').image, 0, h / 2, w, h / 2); g.fillStyle = 'rgba(240,240,240,.9)'; g.fillRect(w * 0.49, 0, w * 0.02, h * 0.55); g.fillStyle = '#e8b800'; g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h); });
    plane(-22.5, -11, ZT - 3, ZF, texMat(road, 1, (ZF - ZT + 3) / 9, {roughness:0.92}), 0.015);
    plane(-11, -10, ZT - 4, ZF, surf('concrete', 1, 160), 0.05);
    // dry sand: fine grain, wind ripples, footprints and raked lines; wet sand by the sea: darker, glossy, foam lines and shells
    const dryT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ecd9a8'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); noiseOverlay(g, w, h, 0.07, 6);
      for (let y = 0; y < h; y += 9) { g.strokeStyle = `rgba(160,130,80,${rand(0.05, 0.13)})`; g.lineWidth = rand(1, 2.2); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.045 + y * 0.3) * 3.2); g.stroke(); g.strokeStyle = 'rgba(255,250,225,.16)'; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + 2 + Math.sin(x * 0.045 + y * 0.3) * 3.2); g.stroke(); }
      for (let i = 0; i < 60; i++) { const x = rand(0, w), y = rand(0, h), a = rand(0, 6.3); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(120,95,55,.22)'; g.beginPath(); g.ellipse(x + Math.cos(a) * k * 15 + (k % 2 ? 5 : -5) * Math.sin(a), y + Math.sin(a) * k * 15 - (k % 2 ? 5 : -5) * Math.cos(a), 5.5, 2.6, a, 0, 7); g.fill(); } }
      for (let i = 0; i < 500; i++) { g.fillStyle = pick(['rgba(255,255,255,.5)', 'rgba(110,85,50,.4)', 'rgba(210,150,120,.45)']); g.fillRect(rand(0, w), rand(0, h), 1.4, 1.4); } });
    plane(1.5, 37.6, ZT - 60, ZF, texMat(dryT, 4.5, (ZF - ZT + 60) / 8, {roughness:1}), 0.01);
    const wetT = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#dcc592'); gr.addColorStop(0.3, '#b99a68'); gr.addColorStop(1, '#8f7850'); g.fillStyle = gr; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1);
      for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(255,255,255,${0.12 + k * 0.07})`; g.lineWidth = 1.5 + k * 0.6; g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(70 + k * 38 + Math.sin(y * 0.05 + k * 1.7) * 12 + Math.sin(y * 0.013 + k) * 9, y); g.stroke(); }
      for (let i = 0; i < 70; i++) { g.fillStyle = pick(['rgba(255,255,255,.75)', 'rgba(240,200,180,.7)', 'rgba(70,55,40,.45)']); g.beginPath(); g.ellipse(rand(40, w), rand(0, h), rand(1, 2.6), rand(0.8, 1.8), rand(0, 3), 0, 7); g.fill(); } });
    plane(36.8, 44.5, ZT - 60, ZF, texMat(wetT, 1, (ZF - ZT + 60) / 12, {roughness:0.22, metalness:0.08}), 0.012);
    makeSea();
    // ---- ground floors: building lobbies (portarias), garages and street shops
    const SHOPS = [['PADARIA', '#7a3b1a', '#f2c46a'], ['FARMÁCIA', '#1d6f4a', '#ffffff'], ['BAR DO ZÉ', '#8a1c1c', '#ffe08a'], ['LANCHONETE', '#c84a10', '#ffffff'], ['HORTIFRUTI', '#2f7a2a', '#fff4c8'], ['SALÃO', '#6a2a6a', '#ffffff'], ['ÓTICA', '#1d3f7a', '#ffffff'], ['SORVETERIA', '#e05090', '#ffffff'], ['LIVRARIA', '#2a2a2a', '#f2c400'], ['PAPELARIA', '#1d5fa8', '#ffffff']];
    const NAMES = ['EDIFÍCIO ATLÂNTICO', 'EDIFÍCIO COPACABANA', 'EDIFÍCIO IPANEMA', 'EDIFÍCIO GUANABARA', 'EDIFÍCIO LEME', 'EDIFÍCIO TAMOIOS', 'EDIFÍCIO MAR AZUL', 'EDIFÍCIO SOLAR'];
    const facadeTex = (kind, i) => canvasTex(256, 192, (g, W, H) => {
      const stoneBase = (c1, c2) => { g.fillStyle = c1; g.fillRect(0, 0, W, H); g.strokeStyle = c2; g.lineWidth = 1; for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 24 % 2) * 32; x < W; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 24); g.stroke(); } } noiseOverlay(g, W, H, 0.06, 2); };
      if (kind === 'lobby') {
        stoneBase(pick(['#e9e4dc', '#d8d2c8', '#cfc6b8']), 'rgba(120,110,100,.35)');
        g.strokeStyle = 'rgba(140,130,120,.35)'; for (let k = 0; k < 14; k++) { g.beginPath(); let x = Math.random() * W, y = Math.random() * H; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += rand(-25, 25); y += rand(5, 25); g.lineTo(x, y); } g.stroke(); }
        g.fillStyle = '#1e1e1e'; g.fillRect(64, 44, 128, 148); // door frame
        const gr = g.createLinearGradient(70, 50, 186, 190); gr.addColorStop(0, '#4a6a80'); gr.addColorStop(0.5, '#a9c4d4'); gr.addColorStop(1, '#2a3f4f'); g.fillStyle = gr; g.fillRect(70, 50, 56, 142); g.fillRect(130, 50, 56, 142);
        g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(74, 120, 48, 70); g.fillRect(134, 120, 48, 70); // lit lobby interior
        g.fillStyle = '#c8b070'; g.fillRect(120, 110, 4, 22); g.fillRect(132, 110, 4, 22); // handles
        g.fillStyle = '#b89a50'; g.fillRect(52, 12, 152, 22); g.fillStyle = '#2a2016'; g.font = 'bold 13px Inter, Arial'; g.textAlign = 'center'; g.fillText(NAMES[i % NAMES.length], 128, 28);
        g.fillStyle = '#2a2a2a'; g.fillRect(206, 90, 22, 34); g.fillStyle = '#7a7a7a'; for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 2; c2++) g.fillRect(209 + c2 * 9, 94 + r * 7, 6, 4); // intercom
        g.fillStyle = '#1a1a1a'; g.font = 'bold 16px Inter, Arial'; g.fillText('Nº ' + (1200 + i * 38), 30, 60);
      } else if (kind === 'garage') {
        stoneBase('#bdb7ad', 'rgba(90,85,80,.35)');
        g.fillStyle = '#3a3a3a'; g.fillRect(20, 36, 216, 156);
        for (let y = 40; y < 190; y += 7) { g.fillStyle = y % 14 ? '#8c9096' : '#6c7076'; g.fillRect(24, y, 208, 5); }
        g.fillStyle = '#f2c400'; g.fillRect(20, 30, 216, 6); g.fillStyle = '#111'; for (let x = 20; x < 236; x += 16) g.fillRect(x, 30, 8, 6);
        g.fillStyle = '#1d3f7a'; g.fillRect(84, 8, 88, 18); g.fillStyle = '#fff'; g.font = 'bold 12px Inter, Arial'; g.textAlign = 'center'; g.fillText('GARAGEM', 128, 22);
      } else {
        const [name, bg, fg] = SHOPS[i % SHOPS.length];
        stoneBase(pick(['#d9d4cc', '#c8c0b4', '#e2ddd2']), 'rgba(100,95,90,.3)');
        g.fillStyle = bg; g.fillRect(0, 0, W, 40); g.fillStyle = fg; g.font = 'bold 22px Oswald, Inter, Arial'; g.textAlign = 'center'; g.fillText(name, W / 2, 29);
        g.fillStyle = '#222'; g.fillRect(10, 52, 236, 140);
        const gr = g.createLinearGradient(0, 56, 0, 192); gr.addColorStop(0, '#6d8798'); gr.addColorStop(1, '#2e3e4a'); g.fillStyle = gr; g.fillRect(14, 56, 150, 136);
        for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(30,25,20,.55)'; g.fillRect(18, 74 + r * 30, 142, 4); for (let k = 0; k < 9; k++) { g.fillStyle = pick(['#c8203a', '#f2c400', '#2a8a4a', '#f2f2f2', '#1d6fb0', '#e06010', '#8a5a2a']); g.fillRect(22 + k * 15, 60 + r * 30, 10, 13); } }
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(20, 60); g.lineTo(70, 60); g.lineTo(30, 188); g.lineTo(14, 188); g.fill();
        g.fillStyle = '#4a5a66'; g.fillRect(170, 56, 72, 136); g.fillStyle = 'rgba(255,240,200,.3)'; g.fillRect(174, 60, 64, 132); g.fillStyle = '#c8c8c8'; g.fillRect(176, 120, 4, 18);
      }
    });
    const FT = {lobby:[0, 1, 2, 3].map(i => facadeTex('lobby', i * 2 + 1)), garage:[0, 1].map(i => facadeTex('garage', i)), shop:SHOPS.map((_, i) => facadeTex('shop', i))};
    const awnCols = [0x8a1c1c, 0x1d6f4a, 0x1d3f7a, 0xc84a10, 0x5a3a1a, 0x2a2a2a];
    let gfI = 0; const gfMats = [];
    function groundFloor(z1, w) {
      // split the building front into lobby / garage / shops
      const units = []; let rest = w - 0.6;
      units.push(['lobby', 3.6]); rest -= 3.6;
      if (rest > 6 && Math.random() < 0.5) { units.push(['garage', 3.4]); rest -= 3.4; }
      while (rest > 3.2) { const uw = Math.min(rest, rand(3.6, 5.2)); units.push(['shop', uw]); rest -= uw; }
      shuffle(units);
      let zz = z1 - 0.3 - rest / 2;
      for (const [kind, uw] of units) {
        const zc = zz - uw / 2, list = FT[kind], map = list[gfI++ % list.length];
        const m = stdMat({map, roughness:0.6, emissive:0xffe0a0, emissiveMap:map, emissiveIntensity:0});
        if (kind !== 'garage') gfMats.push(m);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(uw, 4.2), m); pl.rotation.y = Math.PI / 2; pl.position.set(-27.92, 2.1, zc); pl.receiveShadow = true; scene.add(pl);
        if (kind === 'shop') { // fabric awning
          const aw = mesh(CG.box, stdMat({map:getTex('cloth') || null, color:pick(awnCols), roughness:0.85}), scene, -27.35, 3.05, zc); aw.scale.set(1.2, 0.05, uw - 0.2); aw.rotation.z = -0.32;
          const vl = mesh(CG.box, toon(0xf2f2f2, {roughness:0.85}), scene, -26.8, 2.78, zc); vl.scale.set(0.02, 0.26, uw - 0.2);
        }
        if (kind === 'lobby') { // plants + marble step
          for (const s2 of [-1, 1]) { planter(-27.5, zc + s2 * 1.45); E.circle(-27.5, zc + s2 * 1.45, 0.35); }
          boxAt(0.9, 0.12, 2.4, -27.45, 0.06, zc, toon(0xe8e2d8, {roughness:0.3}));
        }
        if (kind === 'garage') { boxAt(1.4, 0.03, uw - 0.4, -27.2, 0.035, zc, toon(0x6e6c68, {roughness:0.9})); }
        zz -= uw;
      }
      // concrete marquise (canopy) running along the building
      boxAt(1.7, 0.2, w - 0.2, -27.15, 4.3, z1 - w / 2, toon(0xe6e2da, {roughness:0.8}));
      // street furniture in front: orange Comlurb bin, pole
      if (Math.random() < 0.6) { const zb = z1 - rand(1, w - 1); litterBin(-23.1, zb); E.circle(-23.1, zb, 0.3, 1.2); }
    }
    // Copacabana apartment buildings
    const BCOL = ['#efe8da', '#ecd5c3', '#d9e2ea', '#efe0b8', '#e4dcea', '#d5e8db', '#f4f1ea'];
    const winT = (base, lit) => canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = lit ? '#000' : base; g.fillRect(0, 0, w, h);
      if (!lit) noiseOverlay(g, w, h, 0.07, 2);
      for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) {
        const x = 10 + xx * 64, y = 14 + yy * 64;
        if (lit) { g.fillStyle = Math.random() < 0.6 ? (Math.random() < 0.5 ? '#ffcf80' : '#fff0c8') : '#000'; g.fillRect(x, y, 44, 34); }
        else { g.fillStyle = '#2d4258'; g.fillRect(x, y, 44, 34); g.fillStyle = 'rgba(180,210,235,.35)'; g.fillRect(x + 3, y + 3, 16, 28); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 6, y + 36, 56, 6); g.fillStyle = '#ddd'; g.fillRect(x - 6, y + 34, 56, 3); for (let k = x - 4; k < x + 50; k += 5) g.fillRect(k, y + 26, 1.5, 9); }
      }
    });
    const winTex = BCOL.map(c => winT(c, false)), litTex = [0, 1, 2].map(() => winT('#000', true));
    buildingMats = [];
    for (let z = ZF; z > ZT + 10;) {
      let w = 11 + Math.random() * 8; const d = 16, h = 16 + Math.random() * 36; if (z - w < ZT + 8) { w = z - (ZT + 8); if (w < 7) break; } // the last building stops at the foot of Morro do Leme
      const map = winTex[Math.random() * BCOL.length | 0].clone(); map.needsUpdate = true; map.repeat.set(Math.round(w / 6), Math.round(h / 6));
      const em = litTex[Math.random() * 3 | 0].clone(); em.needsUpdate = true; em.repeat.copy(map.repeat);
      const m = stdMat({map, emissive:0xffffff, emissiveMap:em, emissiveIntensity:0, roughness:0.85});
      buildingMats.push(m);
      boxAt(d, h, w, -36, h / 2, z - w / 2, m, {collide:true});
      boxAt(d + 0.6, 0.8, w + 0.6, -36, h + 0.4, z - w / 2, toon(0x8f857c));
      groundFloor(z, w);
      // rooftop: water tank + antenna (very typical of Copacabana roofs)
      if (Math.random() < 0.8) { boxAt(3.2, 2.4, 3.2, -38 + rand(-3, 3), h + 2, z - w / 2 + rand(-2, 2), toon(0xd8d4cc, {roughness:0.9})); }
      if (Math.random() < 0.5) mesh(CG.cyl, toon(0x666666, {metalness:0.7}), scene, -33, h + 3, z - w * 0.3).scale.set(0.05, 4, 0.05);
      z -= w + 0.8;
    }
    E.nightHooks.push(k => { gfMats.forEach(m => m.emissiveIntensity = k * 0.35); buildingMats.forEach(m => m.emissiveIntensity = k * 1.2); lampMat.emissiveIntensity = k * 3; endLights.forEach(l => l.intensity = k * 2.5); seaU.uNight.value = k; });
    roadBlock(ZMAX + 15, 1); roadBlock(ZMIN - 7, -1); trio(-16.75, ZMAX + 30);
    mountain(-22, ZT - 72, 92, 112, {sx:1.75, sz:0.8, seed:3, irr:0.12, rock:0.8}); // Morro do Leme closing the bay; the avenue goes into it through a tunnel
    tunnel();
    // Pão de Açúcar (granite) + Urca + Corcovado + Cristo
    mountain(95, -480, 46, 30, {sx:0.95, seed:7, rock:0.9}); mountain(95, -480, 31, 101, {sx:0.8, shape:'sugar', seed:11}); // Pão de Açúcar on its forested base
    mountain(48, -445, 33, 37, {sz:0.8, seed:13, rock:0.8}); // Morro da Urca
    const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(48, 36, -445), new THREE.Vector3(72, 50, -462), new THREE.Vector3(95, 100, -480)]), new THREE.LineBasicMaterial({color:0x222222})); scene.add(cable);
    const car = mesh(CG.box, toon(0xcc2222), scene, 70, 52, -460); car.scale.set(2, 2, 3);
    // the far end behind the start (Leme side): rocky headland and green hills
    [[-220, 760, 150, 150], [-260, 300, 110, 150], [170, 860, 190, 170], [-420, 420, 130, 190], [-300, 620, 170, 210], [260, 700, 120, 150], [-150, 860, 90, 120]].forEach(([x, z, h, r], i) => mountain(x, z, r, h, {sz:0.75, shape:i % 3 === 0 ? 'peak' : 'hill', rock:i % 3 === 0 ? 0.7 : 0.88, seed:20 + i * 5}));
    mountain(-170, -560, 98, 167, {sz:0.8, shape:'peak', rock:0.72, seed:41, top:true}); // Corcovado
    mountain(40, ZF + 40, 70, 34, {sx:1.2, sz:0.7, seed:77, rock:0.6, irr:0.3}); // the rock of the Copacabana fort closing the beach far away, the road bends behind it
    { const f = new THREE.Group(); mesh(CG.box, toon(0xe8dcc4), f, 0, 2, 0).scale.set(30, 4, 18); mesh(CG.box, toon(0xd8ccb4), f, 0, 5, 0).scale.set(18, 2.4, 10); f.position.set(40, 30, ZF + 40); bake(f); }
    christ(-170, 165, -560, 0.55);
    [[-420, -640, 120, 150], [-300, -700, 90, 190], [-60, -720, 110, 130], [220, -760, 90, 120], [-520, -520, 80, 110], [-250, -380, 60, 90], [-140, -300, 48, 70]].forEach(([x, z, h, r], i) => mountain(x, z, r, h, {sz:0.7, seed:60 + i * 7, rock:0.85}));
    // palms
    const trunkM = toon(0x8b6e4e, {roughness:0.95}), leafM = toon(0x3f8a3a, {roughness:0.8});
    const leafGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.5, 0.25, 2.6, -0.4); s.quadraticCurveTo(0.6, -0.1, 0, 0); const g = new THREE.ShapeGeometry(s, 6); return g; })();
    // each palm grows from a raised bed: a granite kerb, dark soil with sand, low ground cover (snake plants and grass tufts) round the trunk
    const soilT = canvasTex(64, 64, (g) => { g.fillStyle = '#5a4232'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 160; i++) { g.fillStyle = pick(['#6a5038', '#4a3426', '#c8b48a', '#3a2a1e', '#7a6040']); g.fillRect(rand(0, 64), rand(0, 64), rand(1, 3), rand(1, 3)); } });
    const bedM = {soil:stdMat({map:soilT, roughness:1}), kerb:toon(0xbfb8aa, {roughness:0.75}), cap:toon(0xd6d0c4, {roughness:0.6}), g:[toon(0x3d7232, {roughness:0.85}), toon(0x4f8a3a, {roughness:0.85}), toon(0x6a9a40, {roughness:0.85})], grass:toon(0x5a8e3a, {roughness:0.9})};
    const palmBed = (g) => { const b = new THREE.Group(); b.rotation.y = -g.rotation.y; g.add(b); const S = 1.9, W = 0.16;
      mesh(CG.box, bedM.soil, b, 0, 0.07, 0).scale.set(S - 2 * W, 0.1, S - 2 * W);
      for (const [px, pz, w, d] of [[0, (S - W) / 2, S, W], [0, -(S - W) / 2, S, W], [(S - W) / 2, 0, W, S - 2 * W], [-(S - W) / 2, 0, W, S - 2 * W]]) { mesh(CG.box, bedM.kerb, b, px, 0.08, pz).scale.set(w, 0.16, d); mesh(CG.box, bedM.cap, b, px, 0.17, pz).scale.set(w + 0.02, 0.025, d + 0.02); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rand(-0.3, 0.3), r = rand(0.5, 0.62); const m = mesh(CG.blob, pick(bedM.g), b, Math.cos(a) * r, 0.14, Math.sin(a) * r); m.scale.set(rand(0.2, 0.28), rand(0.13, 0.2), rand(0.2, 0.28)); }
      for (let i = 0; i < 7; i++) { const a = rand(0, 6.283), r = rand(0.3, 0.7), cl = new THREE.Group(); cl.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r); b.add(cl);
        for (let k = 0; k < 5; k++) { const l = mesh(CG.cone, bedM.grass, cl, 0, 0.1, 0); l.scale.set(0.025, 0.22, 0.025); l.rotation.set(Math.cos(k * 1.3) * 0.5, 0, Math.sin(k * 1.3) * 0.5); } } };
    const palm = (x, z) => { const g = VEG.palm({h:rand(7.4, 9.2)}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; palmBed(g); bake(g); E.circle(x, z, 0.95); }; // coconut palms: curved ringed trunk, arched fronds, coconuts
    for (let z = ZF - 6; z > ZT + 6; z -= 11) palm(-0.6, z + Math.random() * 2);
    for (let z = ZF - 11; z > ZT + 10; z -= 22) palm(-24.8, z);
    lampMat = stdMat({color:0xfff4c8, emissive:0xffd27a, emissiveIntensity:0});
    for (let z = ZF - 4; z > ZT + 4; z -= 18) {
      const g = new THREE.Group();
      mesh(CG.cyl, toon(0x2c3340, {metalness:0.6, roughness:0.4}), g, 0, 3, 0).scale.set(0.09, 6, 0.09);
      mesh(CG.box, toon(0x2c3340, {metalness:0.6, roughness:0.4}), g, 0.5, 6, 0).scale.set(1.2, 0.07, 0.07);
      mesh(CG.sph, lampMat, g, 1.05, 5.85, 0).scale.setScalar(0.25);
      g.position.set(-9.6, 0, z); bake(g); E.circle(-9.6, z, 0.18);
    }
    const KT = {};
    const kiosk = (x, z, roof) => {
      const g = new THREE.Group();
      mesh(CG.cyl, toon(0x1f7a4a, {roughness:0.5}), g, 0, 1.15, 0).scale.set(1.5, 2.3, 1.5);
      mesh(CG.cyl, stdMat({color:0x9fd3ff, roughness:0.1, metalness:0.2, transparent:true, opacity:0.6}), g, 0, 1.7, 0).scale.set(1.52, 0.8, 1.52);
      mesh(CG.cyl, toon(0xffffff), g, 0, 2.2, 0).scale.set(1.55, 0.3, 1.55);
      { const rc = roof || 0xf2f2f2, key = 'kroof' + rc; const rt = KT[key] || (KT[key] = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#' + rc.toString(16).padStart(6, '0'); c.fillRect(i * 16, 0, 16, h); } c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, h - 10, w, 10); noiseOverlay(c, w, h, 0.06, 1); }));
        const rm = KT[key + 'm'] || (KT[key + 'm'] = stdMat({map:rt, roughness:0.75})); const cone = new THREE.Mesh(KT.geo || (KT.geo = new THREE.ConeGeometry(1, 1, 16, 1, true)), rm); cone.position.set(0, 2.95, 0); cone.scale.set(2.5, 1.2, 2.5); cone.castShadow = true; g.add(cone);
        mesh(CG.cyl, toon(0xffffff), g, 0, 2.36, 0).scale.set(2.5, 0.1, 2.5); mesh(CG.sph, toon(0xf2c400), g, 0, 3.6, 0).scale.set(0.12, 0.12, 0.12);
        mesh(CG.cyl, toon(0xc89a62, {roughness:0.6}), g, 0, 1.12, 0).scale.set(1.72, 0.07, 1.72); // counter
        for (let i = 0; i < 5; i++) { const a = i * 1.25; mesh(CG.sph, toon(0x4a8a2a, {roughness:0.7}), g, Math.cos(a) * 1.55, 1.27, Math.sin(a) * 1.55).scale.set(0.12, 0.13, 0.12); }
        const sg = new THREE.Mesh(KT.sg || (KT.sg = new THREE.PlaneGeometry(1.5, 0.36)), KT.sm || (KT.sm = stdMat({map:textTex('ÁGUA DE COCO · AÇAÍ', {w:256, h:60, bg:'#1f7a4a', color:'#ffe98a', size:24}), side:THREE.DoubleSide}))); sg.position.set(0, 2.2, 1.57); g.add(sg); const sg2 = sg.clone(); sg2.position.set(0, 2.2, -1.57); sg2.rotation.y = Math.PI; g.add(sg2); }
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; mesh(CG.cyl, toon(0xffffff), g, Math.cos(a) * 2.6, 0.38, Math.sin(a) * 2.6).scale.set(0.35, 0.04, 0.35); mesh(CG.cyl, toon(0x888888), g, Math.cos(a) * 2.6, 0.19, Math.sin(a) * 2.6).scale.set(0.04, 0.38, 0.04); }
      g.position.set(x, 0, z); bake(g); E.circle(x, z, 1.8);
    };
    for (let z = ZF - 20; z > ZT + 20; z -= 38) kiosk(3.6, z);
    for (let z = ZMAX - 40; z > ZMIN + 20; z -= 45) kiosk(22 + Math.random() * 10, z + Math.random() * 10, pick([0xf2c400, 0x2a8a4a, 0x2a6fb0]));
    const umbCols = [0xc8203a, 0xf2c400, 0x1d6fb0, 0xe06010, 0x2a8a4a, 0xffffff, 0xe05090];
    const chairTex = umbCols.map(c => canvasTex(32, 32, (g) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, 32, 32); g.fillStyle = '#fff'; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 4, 32); }));
    const chairM = chairTex.map(t => stdMat({map:t, roughness:0.8, side:THREE.DoubleSide}));
    const umbGeo = new THREE.ConeGeometry(1.5, 0.55, 16, 1, true), umbM = umbCols.map((c, i) => stdMat({map:canvasTex(256, 64, (g, w, h) => { const a = '#' + c.toString(16).padStart(6, '0'), b = i % 2 ? '#ffffff' : a; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b : a; g.fillRect(k * 32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(k * 32, 0, 1.5, h); } g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, 0, w, 5); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 5, w, 3); noiseOverlay(g, w, h, 0.05, 1); }), side:THREE.DoubleSide, roughness:0.8}));
    for (let i = 0; i < 150; i++) {
      const x = 8 + Math.random() * 28, z = ZF - Math.random() * (ZF - ZT - 30);
      const g = new THREE.Group();
      mesh(CG.cyl, toon(0xdddddd, {metalness:0.5, roughness:0.3}), g, 0, 1.2, 0).scale.set(0.035, 2.4, 0.035);
      const c = mesh(umbGeo, umbM[Math.random() * umbM.length | 0], g, 0, 2.35, 0); c.rotation.z = (Math.random() - 0.5) * 0.3;
      if (Math.random() < 0.65) for (let k = 0; k < 2; k++) {
        const ch = new THREE.Group(); const m = pick(chairM);
        const seat = mesh(CG.box, m, ch, 0, 0.3, 0); seat.scale.set(0.55, 0.03, 0.9);
        const back = mesh(CG.box, m, ch, 0, 0.52, -0.55); back.scale.set(0.55, 0.03, 0.72); back.rotation.x = 1.0;
        for (const s of [-1, 1]) { mesh(CG.box, toon(0xcccccc, {metalness:0.6, roughness:0.3}), ch, 0.27 * s, 0.15, 0.35).scale.set(0.03, 0.3, 0.03); }
        ch.position.set(-0.7 + k * 1.4, 0, 1.4); ch.rotation.y = Math.PI + (Math.random() - 0.5) * 0.4; g.add(ch);
      } else { const tw = mesh(CG.box, toon(pick(umbCols), {roughness:1}), g, 0.8, 0.02, 0.5); tw.scale.set(0.9, 0.02, 1.8); }
      g.position.set(x, 0, z); g.rotation.y = Math.random() * 0.6 - 0.3; bake(g); E.circle(x, z, 0.1);
    }
    for (let z = ZF - 4; z > ZT + 30;) {
      const r = Math.random(); const type = r < 0.15 ? 'bus' : r < 0.45 ? 'taxiRio' : pick(['sedan', 'sedan', 'suv']);
      const col = type === 'bus' ? pick([0xf2f2f2, 0x1d5fa8, 0xe8a400]) : type === 'taxiRio' ? 0xf2c400 : pick([0x8a1c1c, 0x2b4a8a, 0xdddddd, 0x222222, 0x6a6a6a, 0x2a6a4a]);
      const v = makeVehicle(type, col, {lod:1}); const L = type === 'bus' ? 11.5 : 4.8, x = type === 'bus' ? -13.6 : -20.6;
      v.g.position.set(x, 0, z - L / 2); v.g.rotation.y = type === 'bus' ? Math.PI : 0; bake(v.g);
      E.box(x - 1.25, x + 1.25, z - L, z, type === 'bus' ? 3.2 : 1.9);
      z -= L + 4 + Math.random() * 14;
    }
    const bushM = [surf('leaves', 1.5, 1.5, {color:0x9ac88a, roughness:0.9}), surf('leaves', 1.5, 1.5, {color:0xb0d8a0, roughness:0.9})];
    const bush = (x, z) => { const g = VEG.bush({r:1.75, lobes:6, sprigs:14, color:0xa4d090, flowers:Math.random() < 0.5 ? [0xe84a7a, 0xff8c1a, 0xffffff] : null}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; bake(g); E.bushes.push({x, z, r:1.8}); };
    { const clear = (x, z, r) => !E.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r) && !E.boxes.some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
      for (let z = ZMAX - 12; z > ZMIN + 6; z -= 24) { for (const dz of [0, 4, -4, 8, -8]) { if (clear(-10.5, z + dz, 2.6)) { bush(-10.5, z + dz); break; } } } }
    flushBake();
  }

  P.build = () => { MT = null; dissuaded = 0;
    militants = []; crowd = []; posts = []; endLights = [];
    world();
    E.bounds = [-27.4, 39, ZMIN + 8, ZMAX];
    const base = ['retiree', 'bather', 'uni', 'shopkeeper', 'business', 'bather', 'grandma', 'student', 'mason', 'bather', 'lawyer', 'artist', 'grandpa', 'worker', 'engineer', 'bather'];
    const nV = E.voterN(28);
    for (let i = 0; i < nV; i++) {
      const t = base[i % base.length];
      const z = 10 - (i + 0.5) * (300 / nV) + rand(-3, 3);
      const x = t === 'bather' ? rand(12, 34) : pick([rand(-8, 0), rand(5, 26), rand(-26.5, -23.5)]);
      const v = E.addVoter(makeChar(outfit(t)), x, z, {type:t}); v.wander = true; v.home = new THREE.Vector3(x, 0, z);
    }
    const camo = {tex:'camo', a:'#4b5a35', b:'#2f3a22', c:'#6b6b45'};
    const MIL = E.enemyPaths([[[-5, -18], [-5, -48]], [[10, -60], [26, -60], [26, -88], [10, -88]], [[-8, -100], [24, -100]], [[0, -128], [0, -158], [16, -158]], [[18, -170], [32, -198], [8, -204]], [[-7, -215], [-7, -245], [12, -245]], [[-18, -30], [-18, -140]], [[20, -262], [-4, -276], [20, -290]]]);
    MIL.forEach((path, i) => {
      const c = makeChar({npc:'enemy_rio_militia', skin:pick(SKINS), top:camo, legs:camo, longSleeve:true, hat:i % 3 ? 'beret' : 'military', hatColor:0x2f3a22, extras:['shades', 'armband', i % 2 ? 'baton' : 'pistol'], shoes:'boots', bootColor:0x111111, angry:true, style:'buzz', hair:0x111111});
      E.addEnemy(c, path, {lines:'rio.fake', kind:'militia'});
    });
    E.enemyPaths([[[6, -4], [6, -16]], [[-24.5, -170], [-24.5, -265]], [[30, -112], [30, -146]]]).forEach((path) => {
      const c = makeChar({npc:'enemy_rio_preacher', skin:pick(SKINS), top:0xffffff, jacket:0x1a1a1f, sleeve:0x1a1a1f, longSleeve:true, legs:0x1a1a1f, extras:['tie', 'megaphone', 'bible'], tieColor:0x5a0f0f, angry:true, style:'short', hair:0x2b2016, shoes:0x111111});
      E.addEnemy(c, path, {lines:'rio.preach', kind:'preacher', patrol:1.5, chase:3.6, rangeMul:0.85});
    });
    { const t = new THREE.Group();
      mesh(CG.box, toon(0xf2f2f2), t, 0, 0.75, 0).scale.set(2.2, 0.06, 1);
      for (const [x, z] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]]) mesh(CG.stick, toon(0x888888, {metalness:0.6}), t, x, 0.37, z).scale.y = 0.75;
      mesh(CG.box, toon(0x333333, {metalness:0.4}), t, 0, 0.8, 0).scale.set(0.5, 0.02, 0.35);
      const scr = mesh(CG.box, stdMat({color:0x111111, emissive:0x5aaee0, emissiveIntensity:0.8}), t, 0, 0.97, -0.17); scr.scale.set(0.5, 0.32, 0.02); scr.rotation.x = -0.25;
      t.position.set(0, 0, MZ); scene.add(t); E.circle(0, MZ, 1.3); }
    [[-2.2, MZ + 0.5], [2.2, MZ + 0.4], [-1, MZ - 1.3], [1.1, MZ - 1.4], [3.4, MZ - 1], [-3.4, MZ - 0.8]].forEach(([x, z], i) => {
      const c = makeChar(Object.assign(outfit('student'), {top:pick([0x1d7a4a, 0xf2c400, 0xffffff]), extras:['phone']}));
      c.root.position.set(x, 0, z); c.root.rotation.y = Math.atan2(-x, MZ + 8 - z); scene.add(c.root); E.circle(x, z, 0.5);
      militants.push({c, pos:new THREE.Vector3(x, 0, z), el:E.label(''), t:i * 1.3});
    });
    endLights = [new THREE.PointLight(0xffd27a, 0, 40), new THREE.PointLight(0x7affb0, 0, 40)];
    endLights[0].position.set(-6, 7, MZ + 4); endLights[1].position.set(6, 7, MZ - 6); endLights.forEach(l => scene.add(l));
    E.addVehicle(makeVehicle('bike', 0x1d5fa8), 2.2, 16.5, Math.PI, 'bike');
    E.setHero(P.hero, 0, 18, Math.PI);
  };
  P.qKey = 'rio.q';
  P.question = (v) => { const q = T('rio.q')[v.data.qi]; return {who:T('rio.types.' + v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.counters = () => [['🗳️ ' + T('rio.counter'), E.count, P.need], ['📢 ' + T('ui.disCounter'), dissuaded, ND]];   // no cap: every voter and every dissuasion beyond the goal is worth points
  P.goalMet = rioDone;
  P.goal = () => rioDone() ? T('rio.goalDone') : E.count >= P.need ? fmt(T('ui.disGoal'), {d:dissuaded, nd:ND}) : fmt(T('rio.goal'), {n:E.count, need:P.need}) + ' · ' + fmt(T('ui.disGoal'), {d:dissuaded, nd:ND});
  P.onConvert = () => { if (E.count === P.need) E.later(() => toast(rioDone() ? T('rio.goalDone') : fmt(T('ui.disNeed'), {n:ND - dissuaded}), 3.5), 1500); };
  P.cine = true;   // TV-news intro and a hero-to-hero scene to the next map (js/cine.js)
  P.onMegaphone = () => { const was = rioDone(), n = E.disHit(18); if (!n) return; dissuaded += n; toast('🏳️ ' + fmt(T('ui.disOk'), {d:dissuaded, nd:ND}), 2.2); jingle(); updHUD(); if (!was && rioDone()) E.later(() => toast(T('rio.goalDone'), 3.5), 1600); };
  let needCD = 0;
  P.update = (dt) => {
    if (P.id === 'rio') M.I = 0.35 + Math.min(1, E.count / P.need) * 0.6;
    if (needCD > 0) needCD -= dt;
    E.disUpdate(dt);
    const pp = E.player.pos;
    if (pp.z < MZ + 14 && Math.abs(pp.x) < 16) {
      if (rioDone()) { toast(T('rio.sent'), 3.5); E.complete(); }
      else if (needCD <= 0) { toast(E.count < P.need ? fmt(T('rio.needMore'), {n:P.need - E.count}) : fmt(T('ui.disNeed'), {n:ND - dissuaded})); needCD = 4; }
    }
  };
  P.always = (dt) => {
    if (seaU) seaU.uTime.value += dt;
    militants.forEach((m, i) => {
      m.t += dt; animChar(m.c, dt, 0, 'phone');
      const near = E.player.pos.distanceTo(m.pos) < 45 || E.state === 'outro';
      const PS = T('rio.posts');
      if (near && Math.sin(m.t * 0.9) > 0.2) { if (!m.el.firstChild) m.el.innerHTML = '<div class="bubble post">📱 ' + esc(PS[(i * 3 + (m.t / 7 | 0)) % PS.length]) + '</div>'; E.place(m.el, m.pos.x, 2.2, m.pos.z); }
      else { m.el.innerHTML = ''; m.el.style.display = 'none'; }
    });
  };
  P.onLang = () => militants.forEach(m => m.el.innerHTML = '');
  P.titleCam = (dt, t) => { camera.position.set(26 + Math.sin(t * 0.08) * 9, 15 + Math.sin(t * 0.13) * 2, 36); camera.lookAt(-2, 9, -170); };
  P.mini = {x0:-30, x1:46, z0:ZMIN - 5, z1:ZMAX + 5,
    bg(g, mx, mz) {
      g.fillStyle = '#6c6f78'; g.fillRect(0, 0, 200, 300);
      g.fillStyle = '#e8e6df'; g.fillRect(mx(-28), 0, mx(-22.5) - mx(-28), 300);
      g.fillStyle = '#3b3d44'; g.fillRect(mx(-22.5), 0, mx(-11) - mx(-22.5), 300);
      g.fillStyle = '#e8e6df'; g.fillRect(mx(-10), 0, mx(1.5) - mx(-10), 300);
      g.fillStyle = '#e6cf9c'; g.fillRect(mx(1.5), 0, mx(40) - mx(1.5), 300);
      g.fillStyle = '#1d6fa8'; g.fillRect(mx(40), 0, 200, 300);
      g.fillStyle = '#2e6b2a'; for (const b of E.bushes) { g.beginPath(); g.arc(mx(b.x), mz(b.z), 1.8, 0, 7); g.fill(); }
    },
    marks(g, mx, mz) { g.fillStyle = '#ffd400'; g.font = 'bold 12px sans-serif'; g.fillText('★', mx(0) - 5, mz(MZ) + 4); for (const v of E.vehicles) { g.fillStyle = '#3aa0ff'; g.fillRect(mx(v.pos.x) - 2, mz(v.pos.z) - 2, 4, 4); } }
  };
  P.slogans = null;
  P.focus = new THREE.Vector3(0, 0, MZ);
  P.outroDur = 9;
  P.outroStart = () => {
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.el.style.display = 'none'; e.converted = true; });
    E.voters.filter(v => v.converted).forEach((v, i) => { v.pos.set(-9 + (i % 7) * 3 + Math.random(), 0, MZ + 6 + (i / 7 | 0) * 2.6); v.custom = true; v.c.root.position.copy(v.pos); v.c.root.rotation.y = 0; });
    E.voters.filter(v => !v.converted).forEach(v => { v.c.root.visible = false; });
    for (let i = 0; i < 28; i++) {
      const o = outfit('crowd'); if (Math.random() < 0.45) o.flag = 'br';
      const c = makeChar(o); const x = rand(-12, 12), z = MZ - 4 - Math.random() * 12;
      c.root.position.set(x, 0, z); c.root.rotation.y = rand(-0.5, 0.5); c.root.traverse(m => m.castShadow = false); scene.add(c.root);
      crowd.push({c, flag:!!o.flag});
    }
    const all = crowd.map(p => p.c).concat(E.voters.filter(v => v.converted).map(v => v.c));
    for (let i = 0; i < 7; i++) posts.push({el:E.label(''), c:pick(all), t:i * 0.9, k:i});
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 0.8) / 4, 0, 1));
    const a = 0.5 * Math.sin(t * 0.12) + 0.15;
    camera.position.lerp(tmpV.set(Math.sin(a) * 12, 3.6, MZ + 19 + Math.cos(a) * 3), 1 - Math.exp(-dt * 1.2));
    camera.lookAt(0, 2.4 + Math.min(t, 6) * 0.25, MZ - 20);
    crowd.forEach(p => animChar(p.c, dt, 0, p.flag ? 'flag' : 'cheer'));
    E.voters.forEach(v => { if (v.converted) animChar(v.c, dt, 0, 'cheer'); });
    const pc = E.player.c; pc.root.position.set(0, 0, MZ + 10); pc.root.rotation.set(0, 0, 0); animChar(pc, dt, 0, 'cheer');
    if (t > 3 && Math.random() < dt * 2.4) { burst(E.fw, rand(-50, 50), rand(22, 44), MZ - 55 - Math.random() * 40, 140, 14, [pick(CC), pick(CC)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
    const PS = T('rio.posts');
    posts.forEach(p => {
      p.t += dt; const ph = p.t % 4;
      if (ph < 0.05 || !p.el.firstChild) { p.c = pick(crowd.map(q => q.c)); p.k = (p.k + 7) % PS.length; p.el.innerHTML = '<div class="bubble post">' + esc(PS[p.k]) + '</div>'; }
      if (t > 2 && ph < 3.2) { const r = p.c.root.position; E.place(p.el, r.x, 2.3 + p.c.body.position.y + ph * 0.3, r.z); } else p.el.style.display = 'none';
    });
  };
  P.news = () => ({kicker:T('rio.news.kicker'), title:T('rio.news.title'), line:T('rio.news.line'),
    bars:[[T('rio.news.a'), 51.8, 'linear-gradient(90deg,#00a651,#ffd400)', T('rio.news.elected')], [T('rio.news.b'), 48.2, '#6b6f7a']]});
  return P;
})());
