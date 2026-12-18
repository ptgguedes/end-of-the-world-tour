'use strict';
/* =====================================================================
   FASE 1 — RIO DE JANEIRO (Copacabana) · Outubro 2026 · stealth + diálogo
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const ZMIN = -335, ZMAX = 28, MZ = -305, ZT = ZMIN - 62, ZF = ZMAX + 560, DX = -15.5;   // DX: the Avenida Atlântica has two carriageways; everything on the building side sits this far west of the beach-side carriageway (a 4 m median + 11.5 m of road)
  /* the beach side (sea, sand, calçadão, the near carriageway) keeps its coordinates */ // ZT: the tunnel through Morro do Leme at the end of the avenue; ZF: how far the avenue goes on beyond the start
  const P = {
    npcRegion:'rio', // NPC models: this map's own cast first (npc_rio_<kind>_<f|m>), then the shared cast
    id:'rio', flag:'br', music:'sambaEnredo', callMode:'video', need:15, touch:['talk', 'crouch', 'sprint', 'use', 'mega'], touchIcons:{use:'bike'}, touchLabels:{use:'bike'},
    sky:{top:0x2a78d0, bot:0xcfe4f4, fog:0xd4e6f2, sunPos:[260, 320, -1000], clouds:16},
    hero:{glb:'models/thiago.glb', cel:true, skin:0xde8a66, eye:0x3a1e12, hair:0x0a0606, hairImg:'textures/thiago_hair.png', style:'curly', top:{img:'textures/thiago_shirt.png'}, sleeve:{img:'textures/thiago_sleeve.png'}, collar:0x2f8a3c, cuff:0x2f8a3c, legs:{img:'textures/thiago_jeans.png'}, shoes:0xf4f4f2, extras:['backpack', 'megaphone'], female:false},
  };
  let seaU, swU, militants, crowd, posts, buildingMats, lampMat, endLights, dissuaded = 0; const ND = 5;   // second mission: talk 5 enemies out of it with the megaphone or the phone
  const rioDone = () => E.count >= P.need && dissuaded >= ND;

  // the swash: a thin sheet of water that runs up the wet sand fast, with a ragged line of foam at its front, then slides back slowly,
  // leaving the sand dark and glossy for a moment; every wave reaches a different height, and the front is never straight
  const WAVE_P = 9.0, SHORE_X = 44.6;
  function makeSwash() {
    swU = {uTime:seaU.uTime, uNight:seaU.uNight, uShallow:seaU.uShallow, uSky:seaU.uSky, uFoam:seaU.uFoam, fogColor:seaU.fogColor, fogNear:seaU.fogNear, fogFar:seaU.fogFar, fogDensity:seaU.fogDensity};
    const m = new THREE.ShaderMaterial({uniforms:swU, fog:true, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4,
      vertexShader:`varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`uniform float uTime; uniform float uNight; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uFoam; varying vec3 vW;
        #include <common>
        #include <fog_pars_fragment>
        float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
        void main(){
          float zo = sin(vW.z*0.035)*1.2 + sin(vW.z*0.011+1.3)*2.0, tt = (uTime + zo) / ${WAVE_P.toFixed(1)}, n = floor(tt), u = fract(tt);
          float big = 0.55 + 0.6 * hsh(vec2(n, 3.7));                                   // this wave's strength
          float up = 0.26;                                                                 // run-up takes a quarter of the cycle, the backwash the rest
          float r = u < up ? 1.0 - pow(1.0 - u / up, 2.2) : pow(1.0 - (u - up) / (1.0 - up), 1.5);
          float rag = (nz(vec2(vW.z*0.45, n*7.3)) - 0.5) * 1.6 + sin(vW.z*1.3 + n*2.1) * 0.18;   // a ragged front
          float R = 6.8 * big, xf = ${SHORE_X.toFixed(1)} - (R + rag) * r;
          float cover = smoothstep(xf - 0.04, xf + 0.3, vW.x), depth = clamp((vW.x - xf) / 3.5, 0., 1.);
          float adv = u < up ? 1.0 : 1.0 - smoothstep(0.3, 0.8, u);
          float edge = exp(-pow((vW.x - xf - 0.3) / (0.28 + 0.25 * adv), 2.0)) * (0.45 + 0.55 * adv) * (0.55 + 0.6 * nz(vW.xz*vec2(2.5, 1.4) + vec2(0., n*5.)));
          float lace = smoothstep(0.5, 0.72, nz(vW.xz*vec2(1.3, 0.7) + vec2(uTime*0.25*sign(up - u), n*9.))) * smoothstep(0.0, 0.25, vW.x - xf) * (1.0 - depth) * 0.75 * (0.35 + 0.65 * adv);
          float foam = clamp(edge + lace, 0., 1.) * cover;
          vec3 col = mix(mix(uShallow, uSky, 0.35) + vec3(0.05, 0.06, 0.04), mix(uShallow, uSky, 0.22), depth);   // the thin edge lighter and sandier, the deeper wash the colour of the shallows
          float a = cover * mix(0.28, 0.92, pow(depth, 0.7)) * (1.0 - 0.15 * (1.0 - adv));
          col = mix(col, uFoam, foam); a = max(a, foam * 0.95);
          float reach = ${SHORE_X.toFixed(1)} - R - rag;                                   // where this wave got to: the sand stays wet and shiny behind the backwash
          float wet = (1.0 - cover) * smoothstep(reach - 0.2, reach + 0.6, vW.x) * (u < up ? u / up : 1.0 - smoothstep(up, 0.95, u)) * 0.42;
          vec3 film = vec3(0.30, 0.24, 0.15);
          float A = max(a, wet); col = (col * a + film * wet * (1.0 - a)) / max(A, 1e-3);
          col = mix(col, col * vec3(0.12, 0.16, 0.3), uNight);
          gl_FragColor = vec4(col, A);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`});
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(10, ZF - ZT + 60, 1, 1), m); sw.rotation.x = -Math.PI / 2; sw.position.set(SHORE_X - 9 + 5, 0.03, (ZT - 60 + ZF) / 2); sw.renderOrder = 2; scene.add(sw);
  }
  function makeSea() {
    seaU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime:{value:0}, uDeep:{value:lin(0x0a3f6e)}, uShallow:{value:lin(0x2a9fb0)}, uFoam:{value:lin(0xf4f8fa)}, uSky:{value:lin(0xa9cdea)},
      uSun:{value:new THREE.Vector3(0.26, 0.32, -1).normalize()}, uShore:{value:40.5}, uNight:{value:0}
    }]);
    // one sea, one rhythm: the swell comes in every WAVE_P seconds from the open sea, its crests drawing closer and steeper as the water shoals,
    // breaking a few metres out and running on as white water; a lighter chop rides on it, also heading for the shore; the swash on the sand starts as each crest lands
    const WAVES = `uniform float uTime;
        float zOff(float z){ return sin(z*0.035)*1.2 + sin(z*0.011+1.3)*2.0; }
        float shoal(float x){ return smoothstep(140.0, 50.0, x); }
        float gOf(vec2 p){ float c = 1.6 + 0.05*max(p.x - ${SHORE_X.toFixed(1)}, 0.0); return fract((uTime + zOff(p.y)) / ${WAVE_P.toFixed(1)} + log(c/1.6) / (0.05*${WAVE_P.toFixed(1)})); }
        float swell(vec2 p){ float sh = shoal(p.x), g = gOf(p), g2 = g + 0.11*sh*sin(6.2831853*g);   // the front of each crest steepens near the beach
          float cr = pow(0.5 + 0.5*cos(6.2831853*g2), 1.0 + 5.0*sh);
          return (cr - 0.3) * mix(0.32, 0.58, sh) * smoothstep(44.2, 50.0, p.x) * (0.85 + 0.15*sin(p.y*0.05 + floor((uTime + zOff(p.y)) / ${WAVE_P.toFixed(1)})*1.7)); }
        float chop(vec2 p){ float k = 0.35 + 0.65*(1.0 - shoal(p.x)) ; return k*smoothstep(44.0, 52.0, p.x)*(0.07*sin(0.21*(p.x*0.96 + p.y*0.28) + 6.2831853*uTime/4.5) + 0.045*sin(0.42*(p.x*0.82 - p.y*0.57) + 6.2831853*uTime/3.0) + 0.025*sin(0.9*(p.x*0.7 + p.y*0.71) + 6.2831853*uTime/2.1)); }
        float seaH(vec2 p){ return swell(p) + chop(p); }`;
    const mat = new THREE.ShaderMaterial({uniforms:seaU, fog:true,
      vertexShader:`varying vec3 vW; varying vec3 vN; varying float vCrest; varying float vBore;
        ${WAVES}
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position,1.0); vec2 p = w.xz;
          float h = seaH(p), e = 0.35;
          vN = normalize(vec3(-(seaH(p + vec2(e, 0.)) - seaH(p - vec2(e, 0.))) / (2.0*e), 1.0, -(seaH(p + vec2(0., e)) - seaH(p - vec2(0., e))) / (2.0*e)));
          float g = gOf(p), sh = shoal(p.x), brk = smoothstep(58.0, 50.0, p.x) * smoothstep(44.4, 46.0, p.x);
          vCrest = pow(0.5 + 0.5*cos(6.2831853*g), 8.0) * brk;                               // the lip of a breaking crest
          vBore = (1.0 - smoothstep(0.0, 0.3, g)) * smoothstep(55.0, 50.0, p.x) * smoothstep(44.4, 45.5, p.x);   // the white water it leaves behind, rolling on to the sand
          w.y += h; vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uSky; uniform vec3 uSun; uniform float uShore; uniform float uNight;
        varying vec3 vW; varying vec3 vN; varying float vCrest; varying float vBore;
        #include <common>
        #include <fog_pars_fragment>
        float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*nz(p);p*=2.03;a*=.5;}return v;}
        void main(){
          vec2 fl = vec2(uTime*0.55, uTime*0.04);                                             // ripples drift shorewards with the swell
          vec2 q = vW.xz*0.35 + fl; float e = 0.6;
          float n0 = fbm(q) + fbm(q*1.9 + vec2(uTime*0.2, -uTime*0.07))*0.5;
          float nx = fbm(q + vec2(e,0.)) - fbm(q - vec2(e,0.)), nzz = fbm(q + vec2(0.,e)) - fbm(q - vec2(0.,e));
          vec3 n = normalize(vN + vec3(nx*0.3, 0., nzz*0.3));
          vec3 v = normalize(cameraPosition - vW);
          float d = clamp((vW.x - 44.0)/90., 0., 1.);
          vec3 water = mix(uShallow, uDeep, pow(d, 0.55));
          float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
          vec3 col = mix(water, uSky, fres*0.75);
          col = mix(col, uShallow*1.25, clamp((vN.x*-1.0)*2.5, 0., 0.35) * (1.0 - d));          // light through the steep front of a crest
          vec3 r = reflect(-normalize(uSun), n);
          col += vec3(1.0,0.95,0.85) * pow(max(dot(r, v), 0.), 180.) * 3.0 * (1.0-uNight);
          float lace = nz(vW.xz*vec2(0.8, 0.45) + vec2(uTime*0.9, 0.)), lace2 = nz(vW.xz*2.4 + vec2(uTime*1.2, uTime*0.1));
          float foam = vCrest * (0.6 + 0.6*lace) + vBore * smoothstep(0.35, 0.75, lace*0.6 + lace2*0.6) * 1.1;
          foam += smoothstep(0.66, 0.84, n0) * 0.2 * (1.0 - d*0.7);
          col = mix(col, uFoam, clamp(foam, 0., 1.));
          col = mix(col, col * vec3(0.12, 0.16, 0.3), uNight);
          gl_FragColor = vec4(col, 1.);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`});
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1420.5, 2100, 142, 200), mat);
    sea.rotation.x = -Math.PI / 2; sea.position.set(119.5 + 710.25, -0.25, -250); scene.add(sea);
    const near = new THREE.Mesh(new THREE.PlaneGeometry(80, 2100, 200, 525), mat);   // the shallows, finely meshed so the crests can be seen to rise and roll in
    near.rotation.x = -Math.PI / 2; near.position.set(80, -0.25, -250); scene.add(near);
    makeSwash();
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
  // the end of the avenue at Morro do Leme: a stone-clad portal with two arched openings, one for each carriageway (the near one goes in, the far one comes out),
  // concrete arch rings, the tunnel name, lined walls and ceiling lights going deep into the hill
  function tunnel() {
    const X0 = -46 + DX, X1 = 4, H = 17, AY = 5.4, BORES = [[-24.2 + DX, -9.3 + DX], [-24.2, -9.3]], BW = BORES[0][0], BE = BORES[1][1], HT = AY + (BORES[1][1] - BORES[1][0]) / 2;
    const stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a49c90'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32 - 32; x < w; x += 64) { g.fillStyle = pick(['#b0a89a', '#9c9488', '#aaa294', '#948c80', '#b8b0a2']); g.fillRect(x + 2, y + 2, 60, 28); } g.fillStyle = 'rgba(40,36,30,.25)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); noiseOverlay(g, w, h, 0.12, 1); for (let i = 0; i < 14; i++) { const x = rand(0, w), l = rand(30, 140), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(50,60,40,.3)'); gr.addColorStop(1, 'rgba(50,60,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, rand(3, 8), l); } });
    const stoneM = texMat(stone, 1, 1, {roughness:0.9}); stoneM.map.repeat.set(1 / 6, 1 / 6);
    // portal face with the arches cut out
    const sh = new THREE.Shape(); sh.moveTo(X0, 0); for (const [A0, A1] of BORES) { const AR = (A1 - A0) / 2, AC = (A0 + A1) / 2; sh.lineTo(A0, 0); sh.lineTo(A0, AY); sh.absarc(AC, AY, AR, Math.PI, 0, true); sh.lineTo(A1, 0); }
    sh.lineTo(X1, 0); sh.lineTo(X1, H - 2); sh.lineTo(X1 - 6, H); sh.lineTo(X0 + 6, H); sh.lineTo(X0, H - 2); sh.lineTo(X0, 0);
    const pg = new THREE.ExtrudeGeometry(sh, {depth:3, bevelEnabled:false, curveSegments:24}); const portal = new THREE.Mesh(pg, stoneM); portal.position.set(0, 0, ZT - 3); portal.castShadow = portal.receiveShadow = true; scene.add(portal);
    mesh(CG.box, toon(0xcac4b8, {roughness:0.8}), scene, (X0 + X1) / 2, H + 0.2, ZT - 1.5).scale.set(X1 - X0 - 12, 0.4, 3.4);
    const L = 190, Z0 = ZT - 3, ZE = Z0 - L;
    const lin2 = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d4ca'; g.fillRect(0, 0, w, h); for (let y = 0; y < h * 0.88; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = pick(['#e2ded4', '#d0ccc2', '#dad6cc']); g.fillRect(x + 1, y + 1, 30, 14); }
      g.fillStyle = 'rgba(40,36,30,.18)'; for (let y = 0; y < h * 0.88; y += 16) g.fillRect(0, y, w, 1.5); const sg = g.createLinearGradient(0, 0, 0, h * 0.35); sg.addColorStop(0, 'rgba(30,28,26,.55)'); sg.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h * 0.35);
      g.fillStyle = '#e0b830'; g.fillRect(0, h * 0.88, w, h * 0.025); g.fillStyle = '#34363a'; g.fillRect(0, h * 0.905, w, h * 0.095); noiseOverlay(g, w, h, 0.08, 1); });
    const fall = (z) => { const d = (Z0 - z) / L; return Math.max(0.16, 0.95 - d * 2.4) + Math.max(0, (d - 0.82) / 0.18) * 0.7; }; // bright at the entrance, dim in the middle, lit again by the far portal
    const lampT = stdMat({color:0xfff0c8, emissive:0xffe0a0, emissiveIntensity:1.6, fog:false});
    const stud = stdMat({color:0xff8a20, emissive:0xff7a10, emissiveIntensity:1.2, fog:false}), ex2 = stdMat({map:textTex('🚶 SAÍDA →', {w:128, h:48, bg:'#0f7a3a', color:'#fff', size:26}), emissive:0x2aff7a, emissiveIntensity:0.5, fog:false}); 
    BORES.forEach(([A0, A1], bi) => { const AR = (A1 - A0) / 2, AC = (A0 + A1) / 2;
      // concrete arch ring standing proud of the face, and a coping along the top
      const ring = new THREE.Shape(); ring.absarc(AC, AY, AR + 0.9, Math.PI, 0, true); ring.lineTo(A1, AY); ring.absarc(AC, AY, AR, 0, Math.PI, false); ring.lineTo(A0 - 0.9, AY);
      const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, {depth:0.5, bevelEnabled:false, curveSegments:24}), toon(0xd8d4cc, {roughness:0.8})); rm.position.set(0, 0, ZT - 0.1); scene.add(rm);
      for (const x of [A0 - 0.45, A1 + 0.45]) mesh(CG.box, toon(0xd8d4cc, {roughness:0.8}), scene, x, AY / 2, ZT + 0.15).scale.set(0.9, AY, 0.5);
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('TÚNEL NOVO', {w:420, h:60, bg:'#a49c90', color:'#2a2622', size:40}), roughness:0.8})); nm.position.set(AC, AY + AR + 1.9, ZT + 0.02); scene.add(nm);
      if (bi === 1) {   // the direction sign over the carriageway that goes in
        const gs = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.2), stdMat({map:textTex(['↑ BOTAFOGO · CENTRO', 'Túnel Novo  ·  Av. Princesa Isabel'], {w:420, h:132, bg:'#0f5a32', color:'#fff', size:28}), side:THREE.DoubleSide})); gs.position.set(AC, 9.6, ZT + 18); scene.add(gs);
        for (const x of [-23.4, -10]) mesh(CG.box, toon(0x5a5e64, {metalness:0.5}), scene, x, 5, ZT + 18).scale.set(0.22, 10, 0.22); mesh(CG.box, toon(0x5a5e64, {metalness:0.5}), scene, AC, 9.6, ZT + 17.9).scale.set(14, 0.2, 0.2);
      }
      // the bore: a long straight tube lined with pale tiles above a dark dado and a yellow band; the light falls off with depth (vertex shading), the road and its lane markings run on inside, lamps in two lines, reflective studs, jet fans and green exit signs mark the distance, and the daylight of the far portal shines at the end
      const inner = new THREE.Shape(); inner.moveTo(A0, -0.1); inner.lineTo(A0, AY); inner.absarc(AC, AY, AR, Math.PI, 0, true); inner.lineTo(A1, -0.1); inner.lineTo(A1 + 0.6, -0.1); inner.lineTo(A1 + 0.6, AY); inner.absarc(AC, AY, AR + 0.6, 0, Math.PI, false); inner.lineTo(A0 - 0.6, -0.1);
      const bg = new THREE.ExtrudeGeometry(inner, {depth:L, bevelEnabled:false, curveSegments:24, steps:38});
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
      for (let z = Z0 - 4; z > ZE + 2; z -= 5) for (const s of [-1, 1]) { const q = mesh(CG.box, lampT, scene, AC + s * AR * 0.56, AY + AR * 0.8, z); q.scale.set(0.42, 0.1, 2.6); q.rotation.z = s * 0.5; q.castShadow = false; }
      for (let z = Z0 - 3; z > ZE + 2; z -= 8) for (const x of [A0 + 0.9, A1 - 0.9]) { const q = mesh(CG.box, stud, scene, x, 0.95, z); q.scale.set(0.06, 0.12, 0.2); q.castShadow = false; }
      for (let z = Z0 - 30; z > ZE + 20; z -= 48) for (const s of [-1, 1]) { const f = mesh(CG.cyl, toon(0x7a7e84, {metalness:0.5}), scene, AC + s * 2.2, HT - 1.3, z); f.scale.set(0.55, 3.2, 0.55); f.rotation.x = Math.PI / 2; f.castShadow = false; }
      for (let z = Z0 - 20; z > ZE + 10; z -= 40) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), ex2); sg.position.set(A0 + 0.02, 2.4, z); sg.rotation.y = Math.PI / 2; scene.add(sg); }
      for (const x of [A0 + 0.45, A1 - 0.45]) mesh(CG.box, toon(0xb8b4ac), scene, x, 0.13, (Z0 + ZE) / 2).scale.set(0.9, 0.26, L);
    });
    // carve the bore out of the hill: the hill's materials are clipped inside the box of the tunnel; a cap of earth and grass covers the tube where the hillside is lower than its crown
    renderer.localClippingEnabled = true;
    const cut = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), BW - 0.7), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(BE + 0.7)), new THREE.Plane(new THREE.Vector3(0, 1, 0), -(HT + 0.7)), new THREE.Plane(new THREE.Vector3(0, -1, 0), -1), new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZT + 14)), new THREE.Plane(new THREE.Vector3(0, 0, -1), ZE - 6)];
    const K = mtnKit(); for (const m of [K.forest, K.rock]) { m.clippingPlanes = cut; m.clipIntersection = true; m.clipShadows = true; }
    const cap = new THREE.Mesh(new THREE.BoxGeometry(BE - BW + 5, 5, 60), stdMat({map:K.forest.map, color:0x4e7a32, roughness:0.95})); cap.position.set((BW + BE) / 2, HT + 3.1, ZT - 33); scene.add(cap);
    // creepers and shrubs growing over the top of the portal
    for (let i = 0; i < 14; i++) { const g = VEG.bush({r:rand(1.4, 2.4), lobes:5, sprigs:8, color:pick([0x5e8a3c, 0x4e7a32, 0x6e9a44])}); g.position.set(rand(X0 + 4, X1 - 4), H + rand(-0.3, 0.4), ZT - rand(1, 4)); bake(g); }
  }
  // the limits of the map on the avenue: a line of steel crowd barriers across the road and the pavements, cones, and a banner saying the avenue is reserved for the demonstration
  function roadBlock(z, face) {
    const G = new THREE.Group(), steel = toon(0xb8bcc2, {metalness:0.7, roughness:0.35});
    for (let x = -27.5 + DX; x < 1.4; x += 2.3) { const b = new THREE.Group(); mesh(CG.box, steel, b, 0, 1.08, 0).scale.set(2.2, 0.06, 0.06); mesh(CG.box, steel, b, 0, 0.32, 0).scale.set(2.2, 0.05, 0.05); for (let k = -5; k <= 5; k++) mesh(CG.box, steel, b, k * 0.2, 0.7, 0).scale.set(0.025, 0.76, 0.025); for (const e of [-1, 1]) { mesh(CG.box, steel, b, e * 1.08, 0.55, 0).scale.set(0.05, 1.1, 0.05); const f = mesh(CG.box, steel, b, e * 1.08, 0.03, 0); f.scale.set(0.08, 0.05, 0.7); } b.position.set(x + 1.15, 0.03, z); G.add(b); }
    for (const o of [0, DX]) for (let x = -22 + o; x < -10.5 + o; x += 1.7) { const c = mesh(CG.cone, toon(0xff6a10), G, x, 0.38, z + face * 1.4); c.scale.set(0.24, 0.76, 0.24); mesh(CG.cyl, toon(0xf4f4f4), G, x, 0.42, z + face * 1.4).scale.set(0.19, 0.1, 0.19); }
    for (const x of [-23.2, -10.2, -23.2 + DX, -10.2 + DX]) mesh(CG.cyl, toon(0x3a3e44, {metalness:0.5}), G, x, 2.1, z - face * 0.4).scale.set(0.07, 4.2, 0.07);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 1.5), stdMat({map:textTex(['AVENIDA RESERVADA PARA A MANIFESTAÇÃO', 'Trânsito interditado · Desvio pela Rua Barata Ribeiro'], {w:760, h:92, bg:'#c8203a', color:'#fff', size:30}), side:THREE.DoubleSide, roughness:0.8})); ban.position.set(-16.7, 3.4, z - face * 0.4); if (face > 0) ban.rotation.y = Math.PI; G.add(ban); const b2 = ban.clone(); b2.position.x += DX; G.add(b2); // the text reads the right way from the playing area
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
  // ------------------------------------------------------------------ Copacabana façades in depth (the buildings along the play zone)
  // a painted render skin over the building with real openings: reveals, a sill and a head band, aluminium frames, glass, and behind it curtains,
  // venetian blinds or a roller shutter (one look per flat; some rooms lit at night); balcony doors open onto slabs with white steel or glass railings;
  // on the ground floor the shops sit back behind their display windows (lit interiors with their own goods, a recessed glass door, the sign over them),
  // the lobby (portaria) behind marble and brass, the garage behind its roll-up door
  let RI = null, RF = null, RZ = null, RS = null; const RPG = new THREE.PlaneGeometry(1, 1), RMC = {};
  const rPlane = (key, mk, w, h, p, ry) => { const mat = RMC[key] || (RMC[key] = Object.assign(mk(), {polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4})), q = new THREE.Mesh(RPG, mat); q.scale.set(w, h, 1); q.position.set(...p); q.rotation.y = ry; RS.add(q); return q; };   // labels and signs: one material per text, batched
  function rzM() {
    if (RZ) return RZ; const env = vxEnv(), met = (c, r = 0.35, m = 0.7) => { const q = stdMat({color:c, roughness:r, metalness:m}); if (env) { q.envMap = env; q.envMapIntensity = 0.8; } return q; };
    const glass = stdMat({color:0xa9bccb, roughness:0.05, metalness:0.7, transparent:true, opacity:0.22, depthWrite:false}); if (env) { glass.envMap = env; glass.envMapIntensity = 0.65; }
    const plasterT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 1); noiseOverlay(g, w, h, 0.03, 5);
      for (let i = 0; i < 18; i++) { const x = rand(0, w), l = rand(30, 160), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(90,80,70,.12)'); gr.addColorStop(1, 'rgba(90,80,70,0)'); g.fillStyle = gr; g.fillRect(x, rand(0, h), rand(2, 6), l); } });
    const blindT = canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, '#fbfaf5'); gr.addColorStop(0.65, '#e9e5dc'); gr.addColorStop(1, '#aaa49a'); g.fillStyle = gr; g.fillRect(0, y, w, 7); g.fillStyle = 'rgba(45,40,34,.6)'; g.fillRect(0, y + 7, w, 1); } });
    const shutT = canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 6) { const gr = g.createLinearGradient(0, y, 0, y + 6); gr.addColorStop(0, '#f0eee8'); gr.addColorStop(0.7, '#d4d0c6'); gr.addColorStop(1, '#8a867e'); g.fillStyle = gr; g.fillRect(0, y, w, 6); } });
    const curT = canvasTex(128, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 12), v = 214 + s * 38 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
    return (RZ = {plasterT, glass, alu:met(0xc8ccd2, 0.3, 0.8), bronze:met(0x3a322a, 0.4, 0.6), steel:met(0xc9ccd0, 0.25, 0.9), white:toon(0xf4f3ee, {roughness:0.45}), stone:toon(0xe8e2d6, {roughness:0.55}),
      marble:stdMat({map:canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ece8e0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(130,120,110,.3)'; for (let k = 0; k < 10; k++) { g.beginPath(); let x = rand(0, w), y = 0; g.moveTo(x, y); while (y < h) { x += rand(-12, 12); y += rand(6, 18); g.lineTo(x, y); } g.stroke(); } }), roughness:0.25, metalness:0.05}),
      core:toon(0x24272c, {roughness:0.95}), slab:toon(0xdcd8d0, {roughness:0.8}), curtain:stdMat({map:curT, roughness:0.9}), shutter:stdMat({map:shutT, roughness:0.6}), dark:toon(0x1c1d20, {roughness:0.5}),
      lit:stdMat({color:0x2a2620, emissive:0xffd8a0, emissiveIntensity:0, roughness:0.9}), lampOn:new THREE.MeshBasicMaterial({color:lin(0xfff0c8)}), blindT, w:toon(0xffffff, {roughness:0.55}), g:toon(0xffffff, {roughness:0.22}), tile:toon(0x6a6660, {roughness:0.6})});
  }
  const rBlind = (k) => { const key = 'bl' + k; return RZ[key] || (RZ[key] = (() => { const t = RZ.blindT.clone(); t.needsUpdate = true; t.repeat.set(1, k * 1.3 / 0.3); return stdMat({map:t, roughness:0.6}); })()); };
  const rPlaster = {}; const plasterMat = (c) => rPlaster[c] || (rPlaster[c] = (() => { const t = rzM().plasterT.clone(); t.needsUpdate = true; return stdMat({map:t, color:c, roughness:0.85}); })());
  const RFace = (ox, oz, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return {ox, oz, ry, c, s, w:(a, y, d) => [ox + a * c + d * s, y, oz - a * s + d * c], n:[s, 0, c], t:[c, 0, -s]}; };
  function RShell(mat, TU = 3) {
    const P = [], N = [], U = [], I = []; const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const quad = (v, n, uv) => { const b = P.length / 3, e1 = sub(v[1], v[0]), e2 = sub(v[2], v[0]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (let i = 0; i < 4; i++) { P.push(...v[i]); N.push(...n); U.push(uv[i][0] / TU, uv[i][1] / TU); } if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    return {piece(F, a0, a1, y0, y1, d0, d1, S) { const w = F.w, neg = v => [-v[0], -v[1], -v[2]];
        if (S.f) quad([w(a0, y0, d1), w(a1, y0, d1), w(a1, y1, d1), w(a0, y1, d1)], F.n, [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]);
        for (const [on, a, n] of [[S.l, a0, neg(F.t)], [S.r, a1, F.t]]) if (on) for (const [ya, yb] of on) quad([w(a, ya, d0), w(a, ya, d1), w(a, yb, d1), w(a, yb, d0)], n, [[d0, ya], [d1, ya], [d1, yb], [d0, yb]]);
        if (S.t) quad([w(a0, y1, d0), w(a1, y1, d0), w(a1, y1, d1), w(a0, y1, d1)], [0, 1, 0], [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]);
        if (S.b) quad([w(a0, y0, d0), w(a1, y0, d0), w(a1, y0, d1), w(a0, y0, d1)], [0, -1, 0], [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]); },
      build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
        const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }};
  }
  function rSkin(SH, F, A0, A1, H, T, ops) {
    const xs = [...new Set([A0, A1, ...ops.flatMap(o => [o.a0, o.a1])])].filter(x => x >= A0 && x <= A1).sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; if (xb - xa < 1e-4) continue;
      const here = ops.filter(o => o.a0 < xb - 1e-4 && o.a1 > xa + 1e-4).sort((p, q) => p.y0 - q.y0);
      const side = (ya, yb, e) => ops.filter(o => Math.abs((e === 'l' ? o.a1 : o.a0) - (e === 'l' ? xa : xb)) < 1e-4 && o.y0 < yb && o.y1 > ya).map(o => [Math.max(ya, o.y0), Math.min(yb, o.y1)]);
      let y = 0, prev = false; const put = (ya, yb, top, bot) => { if (yb - ya < 1e-4) return; const l = side(ya, yb, 'l'), r = side(ya, yb, 'r'); if (i === 0) l.push([ya, yb]); if (i === xs.length - 2) r.push([ya, yb]); SH.piece(F, xa, xb, ya, yb, -T, 0, {f:1, l:l.length && l, r:r.length && r, t:top, b:bot}); };
      for (const o of here) { put(y, o.y0, true, prev); y = o.y1; prev = true; } put(y, H, false, prev); }
  }
  const lookOf = (seed) => { const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, r2 = Math.abs(Math.sin(seed * 78.233) * 12345.678) % 1;
    return r < 0.4 ? {t:'blind', k:[0.25, 0.45, 0.7, 1][r2 * 4 | 0]} : r < 0.72 ? {t:'cur', col:[0xf3ede2, 0xe8e2d4, 0xdcd6ca, 0xd4dbd2, 0xe9dfcf, 0xf2d8c8][r2 * 6 | 0]} : {t:'shut', k:[0.2, 0.45, 0.8, 1][r2 * 4 | 0]}; };
  // what fills one upper-floor opening, and its sill, head band and (for balcony doors) the balcony
  function rOpening(F, o, T, look, rail, lit) {
    const Z = rzM(), w = o.a1 - o.a0, h = o.y1 - o.y0, ac = (o.a0 + o.a1) / 2, dg = -T + 0.08, ft = 0.05, fd = 0.07;
    const put = (I, k, mat, a, y, d, sa, sy, sd, c) => { const p = F.w(a, y, d); I.add('r' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    put(RF, 'fr', Z.alu, o.a0 + ft / 2, o.y0 + h / 2, dg, ft, h, fd); put(RF, 'fr', Z.alu, o.a1 - ft / 2, o.y0 + h / 2, dg, ft, h, fd); put(RF, 'fr', Z.alu, ac, o.y1 - ft / 2, dg, w, ft, fd); put(RF, 'fr', Z.alu, ac, o.y0 + ft / 2, dg, w, ft, fd);
    put(RF, 'fr', Z.alu, ac + (o.k === 'B' ? 0 : w * 0.02), o.y0 + h / 2, dg + 0.015, ft * 1.2, h, fd * 0.6);   // the sliding sashes meet in the middle
    put(RF, 'gl', Z.glass, ac, o.y0 + h / 2, dg, w - 0.03, h - 0.03, 0.006);
    if (lit) put(RF, 'lit', Z.lit, ac, o.y0 + h / 2, -T + 0.018, w - 0.04, h - 0.04, 0.004);
    const db = -T + 0.035;
    if (look.t === 'blind') { const bh = Math.max(0.12, (h - 0.06) * look.k); const p = F.w(ac, o.y1 - 0.03 - bh / 2, db); RF.add('rbl' + look.k, CG.box, rBlind(look.k), p[0], p[1], p[2], w - 0.08, bh, 0.008, F.ry); put(RF, 'fr', Z.alu, ac, o.y1 - 0.03 - bh, db + 0.004, w - 0.08, 0.016, 0.025); }
    else if (look.t === 'cur') { const pw = Math.min(0.5, w * 0.3); for (const sd of [-1, 1]) put(RF, 'cur', Z.curtain, ac + sd * (w / 2 - 0.04 - pw / 2), o.y0 + h / 2 + 0.02, db, pw, h - 0.06, 0.03, look.col); }
    else { const sh = Math.max(0.1, h * look.k); put(RF, 'shut', Z.shutter, ac, o.y1 - sh / 2, dg + 0.04, w - 0.06, sh, 0.012); put(RF, 'shbox', Z.white, ac, o.y1 + 0.08, -T + 0.12, w + 0.04, 0.16, 0.2); }   // roller shutter in front of the glass, its box at the head
    if (o.k !== 'B') put(RI, 'sill', Z.stone, ac, o.y0 - 0.03, (-T + 0.1) / 2 + 0.02, w + 0.14, 0.06, T + 0.06);
    if (o.k === 'B') {   // balcony slab with a white steel railing, a glass one or a low parapet with a rail
      const bw = w + 0.6, dd = 0.95, y0 = o.y0 - 0.02;
      put(RI, 'slab', Z.slab, ac, y0 - 0.08, dd / 2, bw, 0.16, dd); put(RF, 'slabE', Z.white, ac, y0 - 0.08, dd + 0.01, bw + 0.02, 0.18, 0.02);
      if (rail === 'parapet') { put(RI, 'par', Z.white, ac, y0 + 0.45, dd - 0.06, bw, 0.9, 0.1); for (const sd of [-1, 1]) put(RI, 'par', Z.white, ac + sd * (bw / 2 - 0.05), y0 + 0.45, dd / 2, 0.1, 0.9, dd - 0.02); put(RF, 'rail', Z.steel, ac, y0 + 0.93, dd - 0.06, bw, 0.04, 0.06); }
      else { const R = rail === 'glass' ? Z.steel : Z.white; for (const [y, s] of [[y0 + 1.0, 0.05], [y0 + 0.1, 0.03]]) { put(RF, 'rail' + rail, R, ac, y, dd - 0.04, bw, s, 0.05); for (const sd of [-1, 1]) put(RF, 'rail' + rail, R, ac + sd * (bw / 2 - 0.025), y, dd / 2, 0.05, s, dd - 0.02); }
        if (rail === 'glass') { put(RF, 'balG', Z.glass, ac, y0 + 0.55, dd - 0.04, bw - 0.06, 0.85, 0.012); for (const sd of [-1, 1]) put(RF, 'balG', Z.glass, ac + sd * (bw / 2 - 0.025), y0 + 0.55, dd / 2, 0.012, 0.85, dd - 0.06); }
        else { for (let x = -bw / 2 + 0.12; x < bw / 2 - 0.05; x += 0.12) put(RF, 'bal', Z.white, ac + x, y0 + 0.55, dd - 0.04, 0.02, 0.86, 0.02); for (const sd of [-1, 1]) for (let z = 0.14; z < dd - 0.08; z += 0.12) put(RF, 'bal', Z.white, ac + sd * (bw / 2 - 0.025), y0 + 0.55, z, 0.02, 0.86, 0.02); } } }
    else put(RI, 'head', Z.stone, ac, o.y1 + 0.07, 0.012, w + 0.22, 0.14, 0.04);
  }
  // ground floor: a shop front (display window, recessed door, lit interior with the goods of its trade, the sign), the lobby, the garage
  function rShop(F, a0, a1, name, bg, fg, i) {
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, dg = -0.32, dd = -0.62, db = -1.98, aD = a1 - 0.75, aW1 = a1 - 1.45;   // glass line, door line, back wall; door bay at the right end
    const A = (k, geo, mat, a, y, d, sa, sy, sd, c, I = RI) => { const p = F.w(a, y, d); I.add('s' + k, geo, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    const B = (k, mat, a, y, d, sa, sy, sd, c, I) => A(k, CG.box, mat, a, y, d, sa, sy, sd, c, I);
    const col = new THREE.Color(bg).getHex(), wc = [0xf4e2c8, 0xdce8ee, 0xe8f0dc, 0xf6dcd6, 0xeae2f2, 0xf2ecd8][i % 6];
    B('floor', Z.tile, ac, 0.01, (db + 0) / 2, W, 0.02, -db, 0xd8d2c6); B('wall' + wc, toon(wc, {emissive:wc, emissiveIntensity:0.08, roughness:0.9}), ac, 1.8, db + 0.02, W, 3.6, 0.04);
    for (const a of [a0 + W * 0.3, a0 + W * 0.7]) B('light', Z.lampOn, a, 3.57, -1.2, W * 0.3, 0.02, 0.25, undefined, RF);
    for (const a of [a0 - 0.02, a1 + 0.02]) B('part' + wc, toon(wc, {emissive:wc, emissiveIntensity:0.08, roughness:0.9}), a, 2.3, (db - 0.25) / 2, 0.04, 4.6, -db - 0.25);   // side walls of the shop
    // display window, bulkhead, frame, transom; door vestibule with its side light; the door
    B('bulk', Z.tile, (a0 + aW1) / 2, 0.24, dg + 0.08, aW1 - a0, 0.48, 0.22, 0x3a3a3a); B('gl', Z.glass, (a0 + aW1) / 2, 1.6, dg, aW1 - a0 - 0.05, 2.24, 0.006, undefined, RF); B('gl', Z.glass, ac, 3.15, dg, W - 0.05, 0.74, 0.006, undefined, RF);
    for (const a of [a0 + 0.03, (a0 + aW1) / 2, aW1]) B('alu', Z.alu, a, 1.79, dg, 0.06, 3.58, 0.09); B('alu', Z.alu, a1 - 0.03, 1.79, dg, 0.06, 3.58, 0.09);
    for (const [y, h, a, w] of [[0.5, 0.05, (a0 + aW1) / 2, aW1 - a0], [2.75, 0.09, ac, W], [3.56, 0.06, ac, W]]) B('alu', Z.alu, a, y, dg, w, h, 0.09);
    B('gl', Z.glass, aW1, 1.6, (dg + dd) / 2, 0.006, 2.24, dg - dd, undefined, RF); B('alu', Z.alu, (aW1 + a1) / 2, 2.735, (dg + dd) / 2, a1 - aW1, 0.04, dg - dd);
    B('gl', Z.glass, aD, 1.36, dd, 1.16, 2.62, 0.006, undefined, RF); for (const [a, y, w, h] of [[aD - 0.6, 1.36, 0.08, 2.72], [aD + 0.6, 1.36, 0.08, 2.72], [aD, 2.67, 1.3, 0.1], [aD, 0.14, 1.3, 0.28]]) B('alu', Z.alu, a, y, dd, w, h, 0.07);
    B('steel', Z.steel, aD - 0.42, 1.1, dd + 0.09, 0.03, 0.75, 0.03); B('steel', Z.steel, aD, 0.14, dd + 0.04, 1.1, 0.22, 0.006);
    // sign: a raised panel with the name, over the opening
    rPlane('sign' + name, () => stdMat({map:textTex(name, {w:360, h:58, bg, color:fg}), emissive:0xffffff, emissiveIntensity:0.12, emissiveMap:textTex(name, {w:360, h:58, bg:'#000', color:'#fff'})}), W - 0.4, 0.72, F.w(ac, 4.0, 0.085), F.ry); B('signBk', Z.dark, ac, 4.0, 0.035, W - 0.3, 0.8, 0.07);
    rPlane('open', () => new THREE.MeshBasicMaterial({map:textTex('ABERTO', {w:128, h:48, bg:'#14060a', color:'#ff3a4a'}), toneMapped:false}), 0.62, 0.24, F.w(a0 + 0.6, 2.35, dg - 0.04), F.ry);
    rGoods(name, F, a0 + 0.15, aW1 - 0.1, db, A, B);
  }
  function rGoods(N, F, X0, X1, db, A, B) {
    const Z = rzM(), R = rand, P = pick, zW = db + 0.02, zm = -1.25, zw = -0.55, yw = 0.6, XC = (X0 + X1) / 2, XL = X1 - X0;
    const bottleG = () => RZ.bottleG || (RZ.bottleG = new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.62], [0.42, 0.72], [0.2, 0.8], [0.18, 1], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 12));
    const cylX = () => RZ.cylX || (RZ.cylX = new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2));
    const shelves = (ys, d = 0.4, c = 0xf2f2ee) => { for (const y of ys) B('shelf', Z.w, XC, y, zW + d / 2, XL, 0.03, d, c); for (const a of [X0, XC, X1]) B('shelf', Z.w, a, (ys[ys.length - 1] + 0.05) / 2, zW + d / 2, 0.03, ys[ys.length - 1] + 0.05, d + 0.02, c); };
    const riser = (c = 0x3a3d42) => B('riser', Z.w, XC, yw - 0.06, zw, XL - 0.1, 0.12, 0.3, c);
    const counter = (c = 0x6a4a32) => { B('counter', Z.w, XC + XL * 0.15, 0.47, zm, XL * 0.6, 0.94, 0.5, c); B('ctop', Z.g, XC + XL * 0.15, 0.96, zm, XL * 0.6 + 0.04, 0.04, 0.55, 0xe8e4dc); return 0.98; };
    const bottle = (a, y, d, r, h, c, cap = 0x1a1a1a) => { A('bottle', bottleG(), Z.g, a, y, d, r * 2, h, r * 2, c); A('cap', CG.cyl, Z.w, a, y + h + 0.012, d, r * 0.38, 0.024, r * 0.38, cap); };
    const box = (a, y, d, w, h, dp, c) => B('pack', Z.w, a, y + h / 2, d, w, h, dp, c);
    const menu = (title, lines, bgc, fgc) => rPlane('menu' + title, () => stdMat({map:textTex([title, ...lines], {w:400, h:150, bg:bgc, color:fgc}), roughness:0.6}), XL * 0.7, 0.6, F.w(XC, 2.15, zW + 0.03), F.ry);
    const caseG = (y0, h) => { B('caseB', Z.w, XC - XL * 0.15, y0 / 2, zm, XL * 0.6, y0, 0.5, 0xf2f0ea); B('caseG', Z.glass, XC - XL * 0.15, y0 + h / 2, zm + 0.25, XL * 0.6, h, 0.006, undefined, RF); B('caseG', Z.glass, XC - XL * 0.15, y0 + h, zm, XL * 0.6, 0.006, 0.5, undefined, RF); };
    const crate = (a, y, d, fr, n = 10) => { box(a, y, d, 0.36, 0.14, 0.28, 0xa8804a); for (let k = 0; k < n; k++) A('fruit', CG.sph, Z.g, a + R(-0.14, 0.14), y + 0.15 + R(0, 0.04), d + R(-0.1, 0.1), 0.04, 0.04, 0.04, fr); };
    if (N === 'PADARIA' || N === 'LANCHONETE' || N === 'SORVETERIA') {
      menu(N, N === 'PADARIA' ? ['Pão francês 0,90  Pão de queijo 3,50', 'Cafezinho 4,00  Bolo 9,00'] : N === 'LANCHONETE' ? ['Coxinha 7  Pastel 9  Misto 12', 'Suco de laranja 8  Açaí 15'] : ['Chocolate  Morango  Coco', 'Casquinha 9  Taça 16'], N === 'SORVETERIA' ? '#e05090' : '#2a1a12', '#fff2d0');
      B('back', Z.w, XC, 0.45, zW + 0.3, XL, 0.9, 0.5, 0xd8d4cc); caseG(0.55, 0.45);
      const cx0 = XC - XL * 0.45, n = Math.floor(XL * 0.6 / 0.15);
      for (const ty of [0.7, 0.86]) for (let k = 0; k < n; k++) { const a = cx0 + k * 0.15, d = zm + (k % 2 ? -0.1 : 0.08);
        if (N === 'PADARIA') { if (ty < 0.8) A('pao', CG.sph, Z.w, a, ty + 0.03, d, 0.06, 0.035, 0.045, 0xd8984a); else A('pqueijo', CG.sph, Z.w, a, ty + 0.025, d, 0.03, 0.025, 0.03, 0xf2d080); }
        else if (N === 'LANCHONETE') { if (k % 2) { A('coxinha', CG.cone, Z.w, a, ty + 0.05, d, 0.035, 0.07, 0.035, 0xd88a3a); A('coxB', CG.sph, Z.w, a, ty + 0.025, d, 0.04, 0.03, 0.04, 0xd88a3a); } else B('pastel', Z.w, a, ty + 0.012, d, 0.13, 0.02, 0.08, 0xf2c870); }
        else { A('tub', CG.cyl, Z.g, a, ty + 0.03, d, 0.065, 0.06, 0.065, P([0x6a3a20, 0xf4a0b0, 0xf8f4e8, 0x8ad07a, 0xf2d040, 0xb050a0])); } }
      if (N === 'PADARIA') { for (let k = 0; k < 6; k++) A('bag', cylX(), Z.w, XC - XL * 0.4 + k * 0.12, 1.05, zW + 0.25, 0.03, 0.5, 0.03, 0xd8984a); box(XC + XL * 0.35, 0.9, zW + 0.3, 0.45, 0.4, 0.4, 0xc9ccd0); A('cake', CG.cyl, Z.w, XC, 0.94 + 0.06, zW + 0.3, 0.13, 0.12, 0.13, 0xf4f0e6); }
      if (N === 'LANCHONETE') { box(XC + XL * 0.3, 0.9, zW + 0.3, 0.3, 0.42, 0.3, 0xc9ccd0); for (let k = 0; k < 6; k++) A('orange', CG.sph, Z.g, XC + XL * 0.3 + R(-0.1, 0.1), 1.34 + R(0, 0.06), zW + 0.3 + R(-0.08, 0.08), 0.045, 0.045, 0.045, 0xf28a1a); for (let k = 0; k < 3; k++) { A('stool', CG.cyl, Z.steel, XC - XL * 0.3 + k * 0.5, 0.35, zm + 0.42, 0.03, 0.7, 0.03); A('stoolS', CG.cyl, Z.g, XC - XL * 0.3 + k * 0.5, 0.72, zm + 0.42, 0.16, 0.07, 0.16, 0xc8201c); } }
      if (N === 'SORVETERIA') for (let k = 0; k < 8; k++) A('cone', CG.cone, Z.w, XC + XL * 0.25 + (k % 4) * 0.08, 1.0 + (k < 4 ? 0 : 0.03), zW + 0.3, 0.025, 0.12, 0.025, 0xd8a050);
      riser(N === 'SORVETERIA' ? 0xf4c0d8 : 0x6a4a32); for (let k = 0; k < 4; k++) { const a = X0 + 0.4 + k * (XL - 0.8) / 3;
        if (N === 'PADARIA') { A('basket', CG.cyl, Z.w, a, yw + 0.05, zw, 0.16, 0.1, 0.12, 0xa8804a); for (let j = 0; j < 3; j++) A('pao', CG.sph, Z.w, a + (j - 1) * 0.07, yw + 0.12, zw, 0.06, 0.035, 0.045, 0xd8984a); }
        else if (N === 'LANCHONETE') { A('juice', CG.cyl, Z.glass, a, yw + 0.09, zw, 0.04, 0.18, 0.04, undefined, RF); A('juiceF', CG.cyl, Z.g, a, yw + 0.07, zw, 0.036, 0.13, 0.036, P([0xf28a1a, 0x7a2a6a, 0x4aa83a])); }
        else { A('coneW', CG.cone, Z.w, a, yw + 0.1, zw, 0.04, 0.2, 0.04, 0xd8a050); A('scoop', CG.sph, Z.g, a, yw + 0.25, zw, 0.055, 0.05, 0.055, P([0x6a3a20, 0xf4a0b0, 0x8ad07a])); A('scoop', CG.sph, Z.g, a, yw + 0.33, zw, 0.05, 0.045, 0.05, P([0xf8f4e8, 0xf2d040, 0xb050a0])); } } }
    else if (N === 'BAR DO ZÉ') {
      for (const y of [1.2, 1.55, 1.9]) { B('barShelf', Z.g, XC, y, zW + 0.1, XL, 0.03, 0.18, 0x6a4a32); for (let a = X0 + 0.08; a < X1 - 0.06; a += 0.11) bottle(a, y + 0.015, zW + 0.1, 0.03, R(0.2, 0.26), P([0x5a3a10, 0x2a5a2a, 0xe8e0c8, 0x7a1a10, 0xc8a050])); }
      B('back', Z.w, XC, 0.47, zW + 0.3, XL, 0.94, 0.5, 0x5a3a24); B('tv', Z.dark, XC, 2.6, zW + 0.05, 0.9, 0.52, 0.05);
      const tv = rPlane('tv', () => new THREE.MeshBasicMaterial({map:canvasTex(96, 54, (g, w, h) => { g.fillStyle = '#2a8a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w / 2, h - 4); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 8, 0, 7); g.stroke(); g.fillStyle = '#111'; g.fillRect(4, 4, 30, 8); g.fillStyle = '#fff'; g.font = '7px Arial'; g.fillText('FLA 1x0 FLU', 5, 10); })}), 0.85, 0.47, F.w(XC, 2.6, zW + 0.08), F.ry);
      for (let k = 0; k < 3; k++) B('crate', Z.w, X1 - 0.3, 0.13 + k * 0.26, zm, 0.4, 0.25, 0.3, 0xe8b800);
      for (let k = 0; k < 2; k++) { const a = X0 + 0.5 + k * 1.1; A('table', CG.cyl, Z.g, a, 0.72, zm, 0.32, 0.03, 0.32, 0xd8201c); A('tableL', CG.cyl, Z.g, a, 0.36, zm, 0.03, 0.72, 0.03, 0xd8201c);
        for (const sd of [-1, 1]) { B('chair', Z.g, a + sd * 0.42, 0.44, zm, 0.36, 0.04, 0.36, 0xd8201c); B('chair', Z.g, a + sd * 0.58, 0.68, zm, 0.04, 0.46, 0.36, 0xd8201c); }
        bottle(a, 0.735, zm, 0.035, 0.26, 0x5a3a10, 0xc8a050); A('copo', CG.cyl, Z.glass, a + 0.1, 0.78, zm + 0.05, 0.03, 0.09, 0.03, undefined, RF); }
      riser(0x5a3a24); for (let k = 0; k < 5; k++) bottle(X0 + 0.3 + k * (XL - 0.6) / 4, yw, zw, 0.04, 0.3, P([0x5a3a10, 0x2a5a2a, 0xc8a050]), 0xc8a050); }
    else if (N === 'FARMÁCIA' || N === 'LIVRARIA' || N === 'PAPELARIA' || N === 'HORTIFRUTI') {
      const ys = [0.3, 0.75, 1.2, 1.65, 2.1]; shelves(ys, 0.38, N === 'LIVRARIA' ? 0x6a4a32 : 0xf2f2ee);
      for (const y of ys) for (let a = X0 + 0.06; a < X1 - 0.06;) {
        if (N === 'LIVRARIA') { const t = R(0.025, 0.05), h = R(0.2, 0.3); B('spine', Z.w, a + t / 2, y + 0.015 + h / 2, zW + 0.17, t, h, R(0.15, 0.2), P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060, 0xe8e0d0, 0x3a3a3a])); a += t + 0.003; }
        else if (N === 'FARMÁCIA') { if (Math.random() < 0.6) box(a, y + 0.015, zW + 0.2, 0.1, R(0.1, 0.18), 0.12, P([0xffffff, 0xffffff, 0x1d6fb0, 0x2aa87a, 0xe8604a])); else bottle(a, y + 0.015, zW + 0.2, 0.03, R(0.1, 0.16), P([0xffffff, 0xd88a2a, 0x2a6ab0]), 0xf4f4f0); a += R(0.11, 0.15); }
        else if (N === 'PAPELARIA') { if (y < 1.0) { box(a, y + 0.015, zW + 0.2, 0.22, R(0.08, 0.2), 0.28, P([0xd8201c, 0x1d4fb0, 0xf2c400, 0x2a8a3a, 0xe05090])); a += 0.24; } else { box(a, y + 0.015, zW + 0.18, 0.03, 0.28, 0.21, P([0xd8201c, 0x1d4fb0, 0xf2c400, 0x2a8a3a, 0xf4f4f0, 0x8a2aa8])); a += 0.035; } }
        else { if (y < 1.3) { crate(a + 0.18, y + 0.015, zW + 0.2, P([0xd8201c, 0xf28a1a, 0xf2d020, 0x6aa82a, 0x8a2a6a, 0x3a8a2a]), 6); a += 0.4; } else { bottle(a, y + 0.015, zW + 0.2, 0.04, 0.2, P([0xf2c400, 0x2a8a3a, 0xc8281c]), 0xf4f4f0); a += 0.12; } } }
      if (N === 'FARMÁCIA') { counter(0xf2f2ee); rPlane('cross', () => stdMat({map:textTex('+', {w:64, h:64, bg:'#1d9a4a', color:'#fff'}), emissive:0x1d9a4a, emissiveIntensity:0.6}), 0.5, 0.5, F.w(X1 - 0.4, 2.35, -0.36), F.ry); }
      riser(N === 'HORTIFRUTI' ? 0x6a4a2a : 0xf4f4f0); const n = Math.floor((XL - 0.3) / 0.5);
      for (let k = 0; k < n; k++) { const a = X0 + 0.35 + k * 0.5;
        if (N === 'HORTIFRUTI') crate(a, yw, zw, [0xd8201c, 0xf28a1a, 0xf2d020, 0x6aa82a, 0x8a2a6a, 0x3a8a2a][k % 6], 12);
        else if (N === 'LIVRARIA') B('bookS', Z.w, a, yw + 0.13, zw, 0.18, 0.26, 0.04, P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060]));
        else if (N === 'PAPELARIA') { box(a, yw, zw, 0.3, 0.3, 0.12, P([0xd8201c, 0x1d4fb0, 0x8a2aa8])); A('globe', CG.sph, Z.g, a, yw + 0.45, zw, 0.12, 0.12, 0.12, k % 2 ? 0x2a6ac8 : 0x3a9a4a); }
        else for (let j = 0; j < 3; j++) box(a + (j - 1) * 0.13, yw, zw, 0.11, 0.14, 0.09, P([0xffffff, 0x1d6fb0, 0x2aa87a])); } }
    else if (N === 'SALÃO' || N === 'ÓTICA') {
      if (N === 'SALÃO') { for (let k = 0; k < 2; k++) { const a = X0 + 0.6 + k * 1.3; B('mirror', Z.steel, a, 1.6, zW + 0.02, 0.8, 1.0, 0.02); A('chairB', CG.cyl, Z.steel, a, 0.25, zm, 0.2, 0.5, 0.2); B('chairS', Z.g, a, 0.55, zm, 0.55, 0.12, 0.5, 0x1a1a1a); B('chairS', Z.g, a, 0.95, zm - 0.2, 0.55, 0.7, 0.1, 0x1a1a1a);
          A('dryer', CG.hem, Z.g, a, 1.25, zm - 0.12, 0.25, 0.22, 0.25, 0xe8e8e8); for (let j = 0; j < 4; j++) bottle(a - 0.3 + j * 0.2, 1.0, zW + 0.12, 0.03, 0.14, P([0xe05090, 0x8a2aa8, 0xf4f4f0, 0x2aa8a8]), 0x1a1a1a); }
          B('ledge', Z.g, XC, 0.98, zW + 0.12, XL, 0.03, 0.22, 0xf4f4f0); riser(0xe8c8d8); for (let k = 0; k < 6; k++) bottle(X0 + 0.3 + k * (XL - 0.6) / 5, yw, zw, 0.04, 0.2, P([0xe05090, 0x8a2aa8, 0xf4f4f0, 0x2aa8a8]), 0x1a1a1a); }
      else { const glasses = (a, y, d, c) => { for (const sd of [-1, 1]) A('lens', RZ.ringG || (RZ.ringG = new THREE.TorusGeometry(1, 0.18, 6, 16)), Z.g, a + sd * 0.035, y, d, 0.03, 0.025, 0.03, c); B('bridge', Z.g, a, y + 0.01, d, 0.025, 0.006, 0.006, c); };
        for (let r = 0; r < 6; r++) { B('ledge', Z.g, XC, 0.9 + r * 0.25, zW + 0.06, XL, 0.015, 0.1, 0xf4f4f0); for (let a = X0 + 0.15; a < X1 - 0.1; a += 0.17) glasses(a, 0.95 + r * 0.25, zW + 0.08, P([0x1a1a1a, 0x6a3a1a, 0xc8a050, 0x1d3f7a, 0xd8201c])); }
        counter(0xf4f4f0); B('mirrorS', Z.steel, XC + XL * 0.15, 1.15, zm, 0.3, 0.35, 0.02);
        riser(0xf4f4f0); for (let k = 0; k < 5; k++) { const a = X0 + 0.35 + k * (XL - 0.7) / 4; A('stand', CG.cyl, Z.steel, a, yw + 0.08, zw, 0.01, 0.16, 0.01); glasses(a, yw + 0.17, zw, P([0x1a1a1a, 0x6a3a1a, 0xc8a050])); } } }
    else { shelves([0.3, 0.8, 1.3, 1.8]); riser(); }
  }
  function rLobby(F, a0, a1, name, num) {   // marble surround, brass name, glass double doors set back, a lit lobby with a mirror and mailboxes, the intercom
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, dg = -0.6, db = -1.98, put = (k, mat, a, y, d, sa, sy, sd, I = RI, c) => { const p = F.w(a, y, d); I.add('l' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    put('floor', Z.marble, ac, 0.012, db / 2, W, 0.02, -db); put('back', toon(0xf2ece0, {emissive:0xffe8c0, emissiveIntensity:0.12}), ac, 1.6, db + 0.02, W, 3.2, 0.04); put('mirror', Z.steel, ac, 1.5, db + 0.05, W * 0.5, 1.6, 0.02);
    for (const a of [a0 - 0.02, a1 + 0.02]) put('part', Z.marble, a, 2.3, (db - 0.25) / 2, 0.04, 4.6, -db - 0.25);
    put('mail', Z.bronze, a0 + 0.35, 1.3, -1.2, 0.04, 0.7, 0.5); put('step', Z.marble, ac, 0.06, 0.3, W + 0.4, 0.12, 0.6); put('light', Z.lampOn, ac, 3.18, -1.1, 0.5, 0.02, 0.5, RF);
    for (const sd of [-1, 1]) { const a = ac + sd * 0.45; put('door', Z.glass, a, 1.25, dg, 0.86, 2.4, 0.012, RF); for (const [da, y, w, h] of [[-0.42, 1.25, 0.06, 2.5], [0.42, 1.25, 0.06, 2.5], [0, 0.06, 0.9, 0.12], [0, 2.47, 0.9, 0.06]]) put('frame', Z.bronze, a + da, y, dg, w, h, 0.06); put('handle', Z.bronze, ac + sd * 0.1, 1.15, dg + 0.06, 0.03, 0.5, 0.03); }
    put('transom', Z.glass, ac, 2.85, dg, 1.8, 0.7, 0.012, RF); put('frame', Z.bronze, ac, 3.2, dg, 1.9, 0.05, 0.06);
    for (const sd of [-1, 1]) put('clad', Z.marble, ac + sd * (W / 2 + 0.3), 1.7, 0.03, 0.6, 3.4, 0.06); put('clad', Z.marble, ac, 3.55, 0.03, W + 1.2, 0.3, 0.06);
    rPlane('lname' + name, () => stdMat({map:textTex(name, {w:308, h:36, bg:'#e8e2d6', color:'#8a6a28'}), roughness:0.4, metalness:0.3}), W + 0.8, 0.26, F.w(ac, 3.55, 0.065), F.ry);
    put('intercom', Z.dark, a1 + 0.35, 1.35, 0.05, 0.22, 0.34, 0.04); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) put('btn', Z.steel, a1 + 0.3 + c * 0.09, 1.25 + r * 0.06, 0.075, 0.05, 0.03, 0.01);
    rPlane('num' + num, () => stdMat({map:textTex('Nº ' + num, {w:100, h:40, bg:'#1d2a3a', color:'#f4efe4'})}), 0.5, 0.2, F.w(a0 - 0.35, 2.4, 0.07), F.ry);
  }
  function rGarage(F, a0, a1) {
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, put = (k, mat, a, y, d, sa, sy, sd) => { const p = F.w(a, y, d); RI.add('g' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry); };
    const roll = RZ.roll || (RZ.roll = stdMat({map:canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = '#9aa0a6'; g.fillRect(0, y, w, 3); g.fillStyle = '#6a6e74'; g.fillRect(0, y + 3, w, 1); } }), roughness:0.45, metalness:0.5}));
    const t = roll.map.clone(); t.needsUpdate = true; t.repeat.set(1, 4); const rm = RZ['roll' + W.toFixed(1)] || (RZ['roll' + W.toFixed(1)] = stdMat({map:t, roughness:0.45, metalness:0.5}));
    const p = F.w(ac, 1.5, -0.3); RI.add('groll' + W.toFixed(1), CG.box, rm, p[0], p[1], p[2], W, 3.0, 0.04, F.ry);
    put('guide', Z.dark, a0 + 0.04, 1.5, -0.27, 0.08, 3.0, 0.1); put('guide', Z.dark, a1 - 0.04, 1.5, -0.27, 0.08, 3.0, 0.1); put('box', Z.dark, ac, 3.1, -0.22, W, 0.22, 0.25);
    rPlane('stripe', () => stdMat({map:canvasTex(128, 16, (g, w, h) => { for (let x = -16; x < w; x += 16) { g.fillStyle = '#f2c400'; g.fillRect(x, 0, 8, h); g.fillStyle = '#111'; g.fillRect(x + 8, 0, 8, h); } })}), W, 0.16, F.w(ac, 3.32, 0.02), F.ry);
    rPlane('garage', () => stdMat({map:textTex('GARAGEM', {w:140, h:32, bg:'#1d3f7a', color:'#fff'})}), 1.4, 0.32, F.w(ac, 3.7, 0.03), F.ry);
  }
  // one building front: ground-floor units and upper floors (style of bays and railings per building), its skin and core
  function rBuilding(z, w, h, d, sideMat, colHex, units, gfIdx, SHOPS, NAMES) {
    const T = 0.25, F = RFace((-28 + DX), z - w / 2, Math.PI / 2), ops = [], A0 = -w / 2, A1 = w / 2, GF = 4.6, fh = 2.9, nf = Math.max(1, Math.floor((h - GF - 0.6) / fh));
    // the core: blank rendered gable walls (empenas) where the buildings stand apart, its front kept clear behind the dark rooms; the ground floor's core in the same render
    const pm = plasterMat(colHex), uvBox = (sx, sy, sz, k = 3) => { const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * (f < 2 ? sz : sx) / k, uv.getY(i) * (f === 2 || f === 3 ? sz : sy) / k); } return g; };
    const core = new THREE.Mesh(uvBox(d - T - 0.03, h - GF, w), pm); core.position.set((-36 + DX) - (T + 0.03) / 2, GF + (h - GF) / 2, z - w / 2); core.castShadow = core.receiveShadow = true; scene.add(core);
    const gcore = new THREE.Mesh(uvBox(d - 2.0, GF, w), pm); gcore.position.set((-36 + DX) - 1.0, GF / 2, z - w / 2); gcore.receiveShadow = true; scene.add(gcore);
    for (const s of [-1, 1]) RI.add('plinth', CG.box, toon(0xd8d2c6, {roughness:0.86}), (-36 + DX) - 0.2, 0.07, z - w / 2 + s * (w / 2 + 0.03), d - 0.4, 0.14, 0.06);   // a plinth along each gable
    { const p = F.w(0, GF + (h - GF) / 2, -T + 0.002); RF.add('rcoreF', CG.box, rzM().core, p[0], p[1], p[2], w, h - GF, 0.002, F.ry); }   // the dark rooms behind the openings
    E.box((-44 + DX), (-28 + DX), z - w, z, h);
    for (const ze of [z - 0.02, z - w + 0.02]) boxAt(1.8, GF, 0.04, (-29.1 + DX), GF / 2, ze, pm);   // close the ground floor's recess at the building's ends
    // ground floor (units listed from the high z end): their openings and what fills them
    let a = A0 + 0.3 + (w - 0.6 - units.reduce((s, u) => s + u[1], 0)) / 2;
    for (const [kind, uw] of units) { const a0 = a, a1 = a + uw; a = a1;
      if (kind === 'shop') { const [nm, bg, fg] = SHOPS[gfIdx.i++ % SHOPS.length]; ops.push({a0:a0 + 0.25, a1:a1 - 0.25, y0:0, y1:3.6}); rShop(F, a0 + 0.25, a1 - 0.25, nm, bg, fg, gfIdx.i); }
      else if (kind === 'lobby') { const c = (a0 + a1) / 2; ops.push({a0:c - 1.0, a1:c + 1.0, y0:0, y1:3.2}); rLobby(F, c - 1.0, c + 1.0, NAMES[gfIdx.j++ % NAMES.length], 1200 + gfIdx.j * 38);
        for (const s2 of [-1, 1]) { const p = F.w(c + s2 * 1.45, 0, 0.45); planter(p[0], p[2]); E.circle(p[0], p[2], 0.35); } }
      else { ops.push({a0:a0 + 0.2, a1:a1 - 0.2, y0:0, y1:3.0}); rGarage(F, a0 + 0.2, a1 - 0.2); } }
    // upper floors
    const nb = Math.max(3, Math.round(w / 3.1)), bw = (w - 0.4) / nb, style = pick(['balc', 'mixed', 'mixed', 'win']), rail = pick(['bars', 'glass', 'parapet']), seed = z * 0.37;
    const bays = Array.from({length:nb}, (_, i) => style === 'balc' ? 'B' : style === 'win' ? 'W' : (i === 0 || i === nb - 1 ? 'W' : 'B'));
    for (let f = 0; f < nf; f++) { const fy = GF + f * fh;
      bays.forEach((t, i) => { const ac = A0 + 0.2 + (i + 0.5) * bw, ow = t === 'B' ? Math.min(1.9, bw - 0.7) : Math.min(1.6, bw - 0.8), y0 = fy + (t === 'B' ? 0.05 : 0.95), y1 = fy + (t === 'B' ? 2.25 : 2.3);
        const o = {k:t, a0:ac - ow / 2, a1:ac + ow / 2, y0, y1}; ops.push(o); rOpening(F, o, T, lookOf(seed + i * 3.1 + f * 7.7), rail, Math.abs(Math.sin(seed + i * 1.7 + f * 2.3)) < 0.42); });
      const p = F.w(0, fy - 0.07, 0.02); RI.add('rband', CG.box, rzM().stone, p[0], p[1], p[2], w + 0.02, 0.12, 0.04, F.ry); }
    const SH = RShell(plasterMat(colHex), 3); rSkin(SH, F, A0, A1, h, T, ops); SH.build();
    boxAt(1.7, 0.2, w - 0.2, (-27.15 + DX), 4.47, z - w / 2, toon(0xe6e2da, {roughness:0.8}));   // the concrete marquise along the front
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
    plane(-28 + DX, -22.5 + DX, ZT - 4, ZF, texMat(wave, 0.8, (ZF - ZT) / 7, {roughness:0.75}), 0.02);
    const road = canvasTex(256, 512, (g, w, h) => { g.drawImage(getTex('asphalt').image, 0, 0, w, h / 2); g.drawImage(getTex('asphalt').image, 0, h / 2, w, h / 2); g.fillStyle = 'rgba(240,240,240,.9)'; g.fillRect(w * 0.49, 0, w * 0.02, h * 0.55); g.fillStyle = '#e8b800'; g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h); });
    plane(-22.5, -11, ZT - 3, ZF, texMat(road, 1, (ZF - ZT + 3) / 9, {roughness:0.92}), 0.015);
    plane(-22.5 + DX, -11 + DX, ZT - 3, ZF, texMat(road, 1, (ZF - ZT + 3) / 9, {roughness:0.92}), 0.015);   // the far carriageway, on the building side
    // the median between them: concrete kerbs and a strip of black-and-white stone mosaic
    for (const x of [-11 + DX, -22.5]) plane(x === -22.5 ? x - 0.3 : x, x === -22.5 ? x : x + 0.3, ZT - 3, ZF, surf('concrete', 1, 160), 0.05);
    // the same Portuguese stone as the median in the downhill: black waves running across the strip, one band every 3.5 m
    const medT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1e'; const A = 46, per = 256;
      for (let k = -1; k < 3; k++) { g.beginPath(); const y0 = k * per; for (let x = 0; x <= w; x += 4) g.lineTo(x, y0 + 64 + Math.sin(x / w * Math.PI * 2) * A); for (let x = w; x >= 0; x -= 4) g.lineTo(x, y0 + 64 + 128 + Math.sin(x / w * Math.PI * 2) * A); g.closePath(); g.fill(); }
      g.globalAlpha = 0.25; for (let i = 0; i < 2600; i++) { g.fillStyle = ['#000', '#fff', '#888'][i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 3 * (0.5 + Math.random()), 3 * (0.5 + Math.random())); } g.globalAlpha = 1; });
    plane(-11 + DX + 0.3, -22.8, ZT - 3, ZF, texMat(medT, 3.4 / 7, (ZF - ZT + 3) / 7, {roughness:0.8}), 0.045);
    plane(-11, -10, ZT - 4, ZF, surf('concrete', 1, 160), 0.05);
    // dry sand: fine grain, wind ripples, footprints and raked lines; wet sand by the sea: darker, glossy, foam lines and shells
    const dryT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ecd9a8'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); noiseOverlay(g, w, h, 0.07, 6);
      for (let y = 0; y < h; y += 9) { g.strokeStyle = `rgba(160,130,80,${rand(0.05, 0.13)})`; g.lineWidth = rand(1, 2.2); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.045 + y * 0.3) * 3.2); g.stroke(); g.strokeStyle = 'rgba(255,250,225,.16)'; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + 2 + Math.sin(x * 0.045 + y * 0.3) * 3.2); g.stroke(); }
      for (let i = 0; i < 60; i++) { const x = rand(0, w), y = rand(0, h), a = rand(0, 6.3); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(120,95,55,.22)'; g.beginPath(); g.ellipse(x + Math.cos(a) * k * 15 + (k % 2 ? 5 : -5) * Math.sin(a), y + Math.sin(a) * k * 15 - (k % 2 ? 5 : -5) * Math.cos(a), 5.5, 2.6, a, 0, 7); g.fill(); } }
      for (let i = 0; i < 500; i++) { g.fillStyle = pick(['rgba(255,255,255,.5)', 'rgba(110,85,50,.4)', 'rgba(210,150,120,.45)']); g.fillRect(rand(0, w), rand(0, h), 1.4, 1.4); } });
    plane(1.5, 36.8, ZT - 60, ZF, texMat(dryT, 4.5, (ZF - ZT + 60) / 8, {roughness:1}), 0.01);
    const wetT = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#dcc592'); gr.addColorStop(0.3, '#b99a68'); gr.addColorStop(1, '#8f7850'); g.fillStyle = gr; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1);
      for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(120,95,60,${0.1 + k * 0.04})`; g.lineWidth = 1; g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(60 + k * 60 + Math.sin(y * 0.05 + k * 1.7) * 10 + Math.sin(y * 0.013 + k) * 8, y); g.stroke(); }   // faint lines of fine debris left by earlier waves (the foam itself is the live swash now)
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
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(uw, 4.2), m); pl.rotation.y = Math.PI / 2; pl.position.set((-27.92 + DX), 2.1, zc); pl.receiveShadow = true; scene.add(pl);
        if (kind === 'shop') { // fabric awning
          const aw = mesh(CG.box, stdMat({map:getTex('cloth') || null, color:pick(awnCols), roughness:0.85}), scene, (-27.35 + DX), 3.05, zc); aw.scale.set(1.2, 0.05, uw - 0.2); aw.rotation.z = -0.32;
          const vl = mesh(CG.box, toon(0xf2f2f2, {roughness:0.85}), scene, (-26.8 + DX), 2.78, zc); vl.scale.set(0.02, 0.26, uw - 0.2);
        }
        if (kind === 'lobby') { // plants + marble step
          for (const s2 of [-1, 1]) { planter((-27.5 + DX), zc + s2 * 1.45); E.circle((-27.5 + DX), zc + s2 * 1.45, 0.35); }
          boxAt(0.9, 0.12, 2.4, (-27.45 + DX), 0.06, zc, toon(0xe8e2d8, {roughness:0.3}));
        }
        if (kind === 'garage') { boxAt(1.4, 0.03, uw - 0.4, (-27.2 + DX), 0.035, zc, toon(0x6e6c68, {roughness:0.9})); }
        zz -= uw;
      }
      // concrete marquise (canopy) running along the building
      boxAt(1.7, 0.2, w - 0.2, (-27.15 + DX), 4.3, z1 - w / 2, toon(0xe6e2da, {roughness:0.8}));
      // street furniture in front: orange Comlurb bin, pole
      if (Math.random() < 0.6) { const zb = z1 - rand(1, w - 1); litterBin((-23.1 + DX), zb); E.circle((-23.1 + DX), zb, 0.3, 1.2); }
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
    const BCOL2 = BCOL.map(c => parseInt(c.slice(1), 16)), GFI = {i:0, j:0}; RI = InstBatch(); RF = InstBatch(); RS = new THREE.Group(); scene.add(RS); rzM();
    buildingMats = [];
    for (let z = ZF; z > ZT + 10;) {
      let w = 11 + Math.random() * 8; const d = 16, h = 16 + Math.random() * 36; if (z - w < ZT + 8) { w = z - (ZT + 8); if (w < 7) break; } // the last building stops at the foot of Morro do Leme
      const bci = Math.random() * BCOL.length | 0, map = winTex[bci].clone(); map.needsUpdate = true; map.repeat.set(Math.round(w / 6), Math.round(h / 6));
      const em = litTex[Math.random() * 3 | 0].clone(); em.needsUpdate = true; em.repeat.copy(map.repeat);
      const m = stdMat({map, emissive:0xffffff, emissiveMap:em, emissiveIntensity:0, roughness:0.85});
      buildingMats.push(m);
      if (z - w < ZMAX + 70 && z > ZMIN - 40) {   // in the play zone: façade in depth
        const units = []; let rest = w - 0.6; units.push(['lobby', 3.6]); rest -= 3.6; if (rest > 6 && Math.random() < 0.5) { units.push(['garage', 3.4]); rest -= 3.4; }
        while (rest > 3.2) { const uw = Math.min(rest, rand(3.6, 5.2)); units.push(['shop', uw]); rest -= uw; } shuffle(units);
        rBuilding(z, w, h, d, m, BCOL2[bci], units, GFI, SHOPS, NAMES);
        if (Math.random() < 0.6) { const zb = z - rand(1, w - 1); litterBin((-23.1 + DX), zb); E.circle((-23.1 + DX), zb, 0.3, 1.2); } }
      else { const g = new THREE.BoxGeometry(d, h, w), uv = g.attributes.uv; for (let i = 16; i < 24; i++) uv.setX(i, uv.getX(i) * d / w);   // gable faces: windows at the same size as on the front
        const b = new THREE.Mesh(g, m); b.position.set((-36 + DX), h / 2, z - w / 2); b.receiveShadow = true; scene.add(b); E.box((-36 + DX) - d / 2, (-36 + DX) + d / 2, z - w, z, h); groundFloor(z, w); }
      boxAt(d + 0.6, 0.8, w + 0.6, (-36 + DX), h + 0.4, z - w / 2, toon(0x8f857c));
      // rooftop: water tank + antenna (very typical of Copacabana roofs)
      if (Math.random() < 0.8) { boxAt(3.2, 2.4, 3.2, (-38 + DX) + rand(-3, 3), h + 2, z - w / 2 + rand(-2, 2), toon(0xd8d4cc, {roughness:0.9})); }
      if (Math.random() < 0.5) mesh(CG.cyl, toon(0x666666, {metalness:0.7}), scene, (-33 + DX), h + 3, z - w * 0.3).scale.set(0.05, 4, 0.05);
      z -= w + 0.8;
    }
    RI.build(true); RF.build(false); bake(RS);
    E.nightHooks.push(k => { RZ.lit.emissiveIntensity = k * 0.9; gfMats.forEach(m => m.emissiveIntensity = k * 0.35); buildingMats.forEach(m => m.emissiveIntensity = k * 1.2); lampMat.emissiveIntensity = k * 3; endLights.forEach(l => l.intensity = k * 2.5); seaU.uNight.value = k; });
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
    lampMat = stdMat({color:0xfff4c8, emissive:0xffd27a, emissiveIntensity:0});
    // the promenade lamps: a turned cast-iron column (stepped foot, a ribbed base drum with a service door, a slim tapering shaft with collars, a finial),
    // a swan-neck arm held by a scrolled bracket, and a lantern hung from it: a domed cap with a rim, an opal globe that lights at dusk, a drop finial
    const LG = (() => { const V2 = (r, y) => new THREE.Vector2(r, y), V3 = (x, y) => new THREE.Vector3(x, y, 0);
      const col = new THREE.LatheGeometry([V2(0, 0), V2(0.25, 0), V2(0.25, 0.07), V2(0.22, 0.09), V2(0.2, 0.13), V2(0.2, 0.5), V2(0.22, 0.53), V2(0.22, 0.58), V2(0.165, 0.63), V2(0.15, 0.92), V2(0.175, 0.95),
        V2(0.175, 0.99), V2(0.115, 1.04), V2(0.1, 1.12), V2(0.07, 5.5), V2(0.088, 5.53), V2(0.088, 5.6), V2(0.07, 5.63), V2(0.068, 5.95), V2(0.092, 5.98), V2(0.06, 6.05), V2(0.028, 6.15), V2(0.042, 6.22), V2(0, 6.3)], 16);
      const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.04, 5.72), V3(0.24, 6.06), V3(0.6, 6.24), V3(1.0, 6.2), V3(1.2, 6.04)]), 28, 0.036, 8);
      const scroll = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.05, 5.22), V3(0.26, 5.34), V3(0.42, 5.62), V3(0.42, 5.9), V3(0.3, 6.02), V3(0.2, 5.94), V3(0.24, 5.84)]), 32, 0.02, 6);
      const curl = new THREE.TorusGeometry(0.06, 0.014, 6, 16), cap = new THREE.LatheGeometry([V2(0, 0.2), V2(0.04, 0.2), V2(0.06, 0.16), V2(0.17, 0.08), V2(0.26, 0.02), V2(0.28, 0), V2(0.28, -0.03), V2(0.2, -0.03), V2(0, -0.03)], 16);
      return {col, arm, scroll, curl, cap, globe:new THREE.SphereGeometry(0.2, 18, 12), drop:new THREE.SphereGeometry(0.045, 10, 8)}; })();
    const LM = {iron:toon(0x2a3038, {metalness:0.6, roughness:0.38}), rib:toon(0x343c46, {metalness:0.6, roughness:0.35}), door:toon(0x222830, {metalness:0.5, roughness:0.5})};
    for (let z = ZF - 4; z > ZT + 4; z -= 18) {
      const g = new THREE.Group();
      mesh(LG.col, LM.iron, g, 0, 0, 0);
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; mesh(CG.box, LM.rib, g, Math.cos(a) * 0.205, 0.315, Math.sin(a) * 0.205).scale.set(0.028, 0.34, 0.028); }
      mesh(CG.box, LM.door, g, -0.2, 0.31, 0).scale.set(0.03, 0.26, 0.12);
      mesh(LG.arm, LM.iron, g, 0, 0, 0); mesh(LG.scroll, LM.iron, g, 0, 0, 0); mesh(LG.curl, LM.iron, g, 0.27, 5.9, 0);
      mesh(CG.cyl, LM.iron, g, 1.2, 5.99, 0).scale.set(0.03, 0.1, 0.03);
      mesh(LG.cap, LM.iron, g, 1.2, 5.78, 0);
      mesh(LG.globe, lampMat, g, 1.2, 5.55, 0).scale.set(1, 1.12, 1);
      mesh(LG.drop, LM.iron, g, 1.2, 5.31, 0);
      g.position.set(-9.6, 0, z); bake(g); E.circle(-9.6, z, 0.26);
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
    for (let z = ZF - 30; z > ZT + 40;) {   // the far carriageway is closed too: a few cars left by the kerb
      const type = Math.random() < 0.35 ? 'taxiRio' : pick(['sedan', 'sedan', 'suv']), col = type === 'taxiRio' ? 0xf2c400 : pick([0x8a1c1c, 0x2b4a8a, 0xdddddd, 0x222222, 0x6a6a6a, 0x2a6a4a]);
      const v = makeVehicle(type, col, {lod:1}), L = 4.8, x = -20.6 + DX;
      v.g.position.set(x, 0, z - L / 2); v.g.rotation.y = Math.PI; bake(v.g); E.box(x - 1.25, x + 1.25, z - L, z, 1.9);
      z -= L + 10 + Math.random() * 26; }
    const bushM = [surf('leaves', 1.5, 1.5, {color:0x9ac88a, roughness:0.9}), surf('leaves', 1.5, 1.5, {color:0xb0d8a0, roughness:0.9})];
    // flowering shrubs on the central median, each in a round planter: a stone kerb with a rounded cap, dark soil, a few low plants round the rim
    const ringG = new THREE.TorusGeometry(1, 0.07, 6, 32), cyl32 = new THREE.CylinderGeometry(1, 1, 1, 32); ringG.rotateX(Math.PI / 2);
    const roundBed = (g, R) => { mesh(cyl32, bedM.kerb, g, 0, 0.09, 0).scale.set(R, 0.18, R); mesh(ringG, bedM.cap, g, 0, 0.18, 0).scale.set(R - 0.05, 1, R - 0.05);
      mesh(cyl32, bedM.soil, g, 0, 0.19, 0).scale.set(R - 0.12, 0.02, R - 0.12);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rand(-0.2, 0.2), r = R - rand(0.28, 0.4), m = mesh(CG.blob, pick(bedM.g), g, Math.cos(a) * r, 0.24, Math.sin(a) * r); m.scale.set(rand(0.16, 0.24), rand(0.1, 0.16), rand(0.16, 0.24)); m.castShadow = false; } };
    const MX = (-11 + DX + 0.3 - 22.8) / 2;   // the middle of the median
    const bush = (x, z) => { const g = new THREE.Group(), b = VEG.bush({r:1.3, lobes:6, sprigs:14, color:0xa4d090, flowers:Math.random() < 0.5 ? [0xe84a7a, 0xff8c1a, 0xffffff] : null}); b.position.y = 0.17; b.rotation.y = Math.random() * 6; g.add(b); roundBed(g, 1.3);
      g.position.set(x, 0, z); bake(g); E.bushes.push({x, z, r:1.4}); };
    { const clear = (x, z, r) => !E.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r) && !E.boxes.some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
      for (let z = ZMAX - 12; z > ZMIN + 6; z -= 24) { for (const dz of [0, 4, -4, 8, -8]) { if (clear(MX, z + dz, 1.6)) { bush(MX, z + dz); break; } } } }
    flushBake();
  }

  P.build = () => { MT = null; dissuaded = 0;
    militants = []; crowd = []; posts = []; endLights = [];
    world();
    E.bounds = [-27.4 + DX, 39, ZMIN + 8, ZMAX];
    const base = ['retiree', 'bather', 'uni', 'shopkeeper', 'bather', 'business', 'bather', 'grandma', 'student', 'bather', 'mason', 'bather', 'lawyer', 'artist', 'bather', 'grandpa', 'worker', 'engineer'];
    const nV = E.voterN(42);   // a busy Sunday: bathers all over the sand, walkers on the calçadão, the building side and the closed avenue
    for (let i = 0; i < nV; i++) {
      const t = base[i % base.length];
      const z = 10 - (i + 0.5) * (300 / nV) + rand(-3, 3);
      const x = t === 'bather' ? rand(5, 36) : pick([rand(-8, 0), rand(-8, 0), rand(-26.5 + DX, -23.5 + DX), rand(-20, -13), rand(-36, -29)]);
      const v = E.addVoter(makeChar(outfit(t)), x, z, {type:t}); v.wander = true; v.home = new THREE.Vector3(x, 0, z);
    }
    const camo = {tex:'camo', a:'#4b5a35', b:'#2f3a22', c:'#6b6b45'};
    const MIL = E.enemyPaths([[[-5, -18], [-5, -48]], [[10, -60], [26, -60], [26, -88], [10, -88]], [[-8, -100], [24, -100]], [[0, -128], [0, -158], [16, -158]], [[18, -170], [32, -198], [8, -204]], [[-7, -215], [-7, -245], [12, -245]], [[-18, -30], [-18, -140]], [[20, -262], [-4, -276], [20, -290]]]);
    MIL.forEach((path, i) => {
      const c = makeChar({npc:'enemy_rio_militia', skin:pick(SKINS), top:camo, legs:camo, longSleeve:true, hat:i % 3 ? 'beret' : 'military', hatColor:0x2f3a22, extras:['shades', 'armband', i % 2 ? 'baton' : 'pistol'], shoes:'boots', bootColor:0x111111, angry:true, style:'buzz', hair:0x111111});
      E.addEnemy(c, path, {lines:'rio.fake', kind:'militia'});
    });
    E.enemyPaths([[[6, -4], [6, -16]], [[-24.5 + DX, -170], [-24.5 + DX, -265]], [[30, -112], [30, -146]]]).forEach((path) => {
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
  P.vehSurf = (v) => v.kind === 'bike' && v.pos.x > 1.5 ? 0.75 : 1;   // the bike loses a quarter of its speed on the sand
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
  P.mini = {x0:-30 + DX, x1:46, z0:ZMIN - 5, z1:ZMAX + 5,
    bg(g, mx, mz) {
      g.fillStyle = '#6c6f78'; g.fillRect(0, 0, 200, 300);
      g.fillStyle = '#e8e6df'; g.fillRect(mx(-28 + DX), 0, mx(-22.5 + DX) - mx(-28 + DX), 300);
      g.fillStyle = '#3b3d44'; g.fillRect(mx(-22.5 + DX), 0, mx(-11 + DX) - mx(-22.5 + DX), 300);
      g.fillStyle = '#9aa08a'; g.fillRect(mx(-11 + DX), 0, mx(-22.5) - mx(-11 + DX), 300);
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
