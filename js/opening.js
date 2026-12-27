// =====================================================================
// Opening film (New Game): Cape Town. Nine backpackers met by chance at a sea-front hostel. Last evening, on the bar terrace at sunset:
// banter, each one's story, a toast in nine languages, a group selfie. Next morning at the airport: the departures board, goodbyes, a plane takes off,
// and the game starts in Rio. Own scenes and camera, drawn full-screen through the CINE loop (CINE._k gives the shared cut-scene helpers).
// The dialogue lives in the language files: opening.script = [[who, text, flags], …] with '-' for a caption, 'all' for everyone, '@…' for a staged beat.
// =====================================================================
const OPENING = (() => {
  const ease = (x) => x * x * (3 - 2 * x), clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ORDER = ['rio', 'amazon', 'houston', 'barcelona', 'paris', 'ba', 'delhi', 'china', 'geneva'];
  // seats around the long table: one row has its back to the sea, the other faces it
  const SEAT = {rio:[-2.4, -1], amazon:[-1.8, 1], houston:[-1.2, -1], barcelona:[-0.6, 1], paris:[0, -1], ba:[0.6, 1], delhi:[1.2, -1], china:[1.8, 1], geneva:[2.4, -1]};
  const TZ = 0.98;
  let op = null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const MT = (c, o) => stdMat(Object.assign({color:c, roughness:0.8}, o || {}));

  // ================================================================ shared pieces
  function grain(g, w, h, a) { const im = g.getImageData(0, 0, w, h), d = im.data, k = a * 255; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * k; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0); }   // per-pixel noise, fast
  // bake: the static, opaque meshes under a group are merged, one mesh per material, so a richly furnished prop costs a few draw calls instead of dozens.
  // Skipped: transparent or multi-material meshes, skinned/instanced ones, and anything under an object marked userData.nobake (things that move or hide on their own)
  function bake(root) { root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map();
    const walk = (o) => { if (o !== root && o.userData.nobake) return; if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.userData.vm && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.position && !o.geometry.morphAttributes.position) {
        const g = o.geometry, key = o.material.uuid + '|' + Object.keys(g.attributes).sort().join(',') + '|' + o.renderOrder; if (!by.has(key)) by.set(key, []); by.get(key).push(o); } o.children.forEach(walk); };
    walk(root); const m4 = new THREE.Matrix4(), nm = new THREE.Matrix3();
    by.forEach((list) => { if (list.length < 2) return; const names = Object.keys(list[0].geometry.attributes), out = {}; names.forEach(n => out[n] = []); let cast = false, recv = false;
      list.forEach(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4); const flip = m4.determinant() < 0, P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
        for (let t = 0; t < P.count; t += 3) { const ord = flip ? [0, 2, 1] : [0, 1, 2]; for (const k of ord) { const i = t + k; names.forEach(n => { const A = g.attributes[n];
          if (n === 'position') { v.fromBufferAttribute(A, i).applyMatrix4(m4); out[n].push(v.x, v.y, v.z); } else if (n === 'normal') { v.fromBufferAttribute(A, i).applyMatrix3(nm).normalize(); out[n].push(v.x, v.y, v.z); }
          else for (let c = 0; c < A.itemSize; c++) out[n].push(A.array[i * A.itemSize + c]); }); } }
        cast = cast || o.castShadow; recv = recv || o.receiveShadow; o.parent.remove(o); });
      const geo = new THREE.BufferGeometry(); names.forEach(n => geo.setAttribute(n, new THREE.Float32BufferAttribute(out[n], list[0].geometry.attributes[n].itemSize))); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, list[0].material); m.castShadow = cast; m.receiveShadow = recv; m.renderOrder = list[0].renderOrder; root.add(m); }); return root; }
  function lathe(pts, seg, mat, parent) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 24); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
  function glowS(color, size, parent, x, y, z) { const s = glowSprite(color, color.replace(/[\d.]+\)$/, '0)'), size); s.position.set(x, y, z); s.material.depthWrite = false; if (parent) parent.add(s); return s; }
  function woodTex(base, dark, planks, w = 512) { return canvasTex(w, w, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); const n = planks || 8, ph = H / n;
    for (let i = 0; i < n; i++) { const y = i * ph; g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,240,220'},${0.03 + Math.random() * 0.07})`; g.fillRect(0, y, W, ph);
      for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(70,35,12,${0.05 + Math.random() * 0.1})`; g.lineWidth = 1 + Math.random(); g.beginPath(); const yy = y + Math.random() * ph; g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + (Math.random() - 0.5) * 7, W * 0.6, yy + (Math.random() - 0.5) * 7, W, yy + (Math.random() - 0.5) * 4); g.stroke(); }
      if (Math.random() < 0.5) { g.fillStyle = 'rgba(60,30,10,.25)'; g.beginPath(); g.ellipse(Math.random() * W, y + ph / 2, 7, 3, 0, 0, 7); g.fill(); }
      g.fillStyle = dark; g.fillRect(0, y, W, 2); g.fillRect(Math.random() * W, y, 2, ph); }
    noiseOverlay(g, W, H, 0.05, 2); }); }
  function plaster(col, a = 0.05) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.03})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 0, 7); g.fill(); } noiseOverlay(g, w, h, a, 2); }); }
  function cloudTex() { return VEG.t.opCloud || (VEG.t.opCloud = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = w * (0.12 + Math.random() * 0.76), y = h * (0.42 + Math.random() * 0.3), r = 18 + Math.random() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } })); }
  function clouds(s, list, tint, under) { list.forEach(([x, y, z, sx, sy, o]) => { const m = new THREE.SpriteMaterial({map:cloudTex(), color:lin(tint), transparent:true, opacity:o || 0.85, depthWrite:false, fog:false}); const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(sx, sy, 1); s.add(sp);
    if (under) { const m2 = m.clone(); m2.color = lin(under); m2.opacity = (o || 0.85) * 0.7; const sp2 = new THREE.Sprite(m2); sp2.position.set(x, y - sy * 0.12, z + 1); sp2.scale.set(sx * 0.9, sy * 0.55, 1); s.add(sp2); } }); }
  function skyDome(s, top, bot, sunDir) { const u = {top:{value:lin(top)}, bot:{value:lin(bot)}, sunDir:{value:sunDir}, night:{value:0}};
    s.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({uniforms:u, side:THREE.BackSide, depthWrite:false, fog:false, vertexShader:SKY_V, fragmentShader:SKY_F}))); }
  // the last light over the Atlantic: bands of colour that change with the distance to the sun, banks of cloud lit from below, a veil of cirrus above them
  function duskSky(s, sunDir, day) { const m = new THREE.ShaderMaterial({defines:day ? {DAY:1} : {}, uniforms:{sd:{value:sunDir}, t:{value:0}}, side:THREE.BackSide, depthWrite:false, fog:false, toneMapped:false, vertexShader:'varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:`varying vec3 vp;uniform vec3 sd;uniform float t;
float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*71.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<${typeof isTouch !== 'undefined' && isTouch ? 4 : 6};i++){v+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;a*=.5;}return v;}
float cl(vec2 q){vec2 w=vec2(fb(q*.7+9.),fb(q*.7+31.))-.5;return fb(q*vec2(1.,1.7)+w*1.1);}
void main(){vec3 d=normalize(vp);float y=max(d.y,0.),s=max(dot(d,sd),0.),az=dot(normalize(d.xz+1e-5),normalize(sd.xz))*.5+.5;
 vec3 lo=mix(vec3(.40,.21,.25),vec3(.80,.33,.10),pow(az,4.)),mi=mix(vec3(.27,.17,.29),vec3(.56,.21,.15),pow(az,3.)),up=mix(vec3(.10,.11,.25),vec3(.20,.135,.27),az),ze=vec3(.030,.055,.155);

#ifdef DAY
 lo=mix(vec3(.60,.72,.82),vec3(.80,.82,.80),pow(az,4.));mi=vec3(.36,.56,.80);up=vec3(.135,.33,.68);ze=vec3(.045,.15,.44);
#endif
 vec3 c=mix(lo,mi,smoothstep(0.,.13,y));c=mix(c,up,smoothstep(.08,.36,y));c=mix(c,ze,smoothstep(.28,.85,y));
#ifdef DAY
 c+=vec3(1.,.93,.78)*(pow(s,16.)*.10+pow(s,300.)*.4);
#else
 c+=vec3(1.,.50,.16)*(pow(s,12.)*.07+pow(s,90.)*.20+pow(s,900.)*.55);
#endif
 float dk=smoothstep(.99955,.99975,s);c=mix(c,vec3(1.,.93,.74)*1.25,dk);
 if(d.y>.004){vec2 q=d.xz/(d.y+.055);vec2 k=q*.42+vec2(t*.004,0.);vec2 to=normalize(sd.xz)*.16;float a=cl(k),b=cl(k+to);float den=smoothstep(.45,.62,a)*smoothstep(.004,.05,d.y)*smoothstep(.75,.30,d.y);float lit=clamp((a-b)*5.5+.42,0.,1.);
  vec3 sh=mix(vec3(.12,.10,.19),vec3(.25,.12,.16),pow(az,2.)),li=mix(vec3(.72,.34,.32),vec3(1.,.50,.20),pow(az,2.));
#ifdef DAY
  sh=vec3(.42,.50,.62);li=vec3(1.,.98,.95);
#endif
  vec3 cc=mix(sh,li,lit*lit)*(.72+.5*(1.-smoothstep(.50,.82,a)));cc+=vec3(1.,.6,.3)*pow(s,14.)*(1.-smoothstep(.5,.72,a))*.7;c=mix(c,cc,den*.93);
  float ci=smoothstep(.46,.80,fb(q*vec2(.22,1.15)+vec2(t*.002,7.))*.75+fb(q*vec2(1.3,5.)+2.)*.3)*smoothstep(.10,.30,d.y)*(1.-den);c=mix(c,
#ifdef DAY
   vec3(.92,.95,1.)
#else
   mix(vec3(.62,.32,.34),vec3(.95,.52,.30),az)
#endif
   ,ci*.5);}
 c+=(h(gl_FragCoord.xy)-.5)*.006;gl_FragColor=vec4(max(c,0.),1.);
#include <encodings_fragment>
}`}); const me = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), m); me.renderOrder = -10; s.add(me); return m; }
  // a mountain range from a silhouette: a height grid that rises as a cliff at the front. Fractal noise roughens it; ridged noise cuts gullies down the faces;
  // colour comes from height, slope and noise: fynbos on the gentle lower slopes, bare sandstone in bands on the cliffs, a little haze on the far parts
  const VN = (() => { const N = 256, r = new Float32Array(N * N); for (let i = 0; i < r.length; i++) r[i] = Math.random();
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = r[(yi & 255) * N + (xi & 255)], b = r[(yi & 255) * N + ((xi + 1) & 255)], c = r[((yi + 1) & 255) * N + (xi & 255)], d = r[((yi + 1) & 255) * N + ((xi + 1) & 255)]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    return {vn, fbm:(x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 5); i++) { s += vn(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return s; }, ridge:(x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 4); i++) { s += (1 - Math.abs(vn(x * f, y * f) * 2 - 1)) * a; f *= 2.1; a *= 0.5; } return s; }}; })();
  function range(s, sil, x0, x1, z0, depth, o = {}) {
    const nx = o.nx || 280, nz = o.nz || 40, g = new THREE.PlaneGeometry(x1 - x0, depth, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = [];
    const sh = (x) => { for (let i = 1; i < sil.length; i++) if (x <= sil[i][0]) { const a = sil[i - 1], b = sil[i], f = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * ease(clampc(f, 0, 1)); } return sil[sil.length - 1][1]; };
    const lo = lin(o.lo || 0x5e5a44), mid = lin(o.mid || 0x8f7a78), hi = lin(o.hi || 0xc99a8a), veg = lin(o.veg || 0x4a5a32), haze = lin(o.haze || 0xb8c4d4), c = new THREE.Color(); let maxH = 1; sil.forEach(q => maxH = Math.max(maxH, q[1]));
    const sd = Math.random() * 100, Y = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, zz = (p.getZ(i) + depth / 2) / depth, front = clampc(zz / (o.cliff || 0.14), 0, 1), H = sh(x);
      const n = VN.fbm(x * 0.012 + sd, zz * 5, 5) - 0.5, gul = VN.ridge(x * 0.028 + sd, zz * 2.2 + VN.vn(x * 0.01, 3) * 0.8, 4) - 0.55, fine = VN.fbm(x * 0.06, zz * 14 + sd, 3) - 0.5;
      const y = Math.max(0, H * Math.pow(front, 0.55) * (1 - zz * (o.back || 0.25)) + (n * 0.12 + gul * 0.09 * (1 - zz * 0.6) + fine * 0.025) * H * front * (o.flatTop ? 0.2 + 0.8 * (1 - front) + 0.8 * clampc((zz - 0.5) * 2, 0, 1) : 1) - (front < 1 ? (1 - front) * 8 : 0));
      p.setXYZ(i, x, y + (o.y || 0), z0 + (o.flipZ ? -1 : 1) * zz * depth); Y[i] = y; }   // flipZ: the cliff faces +z (a viewer on the +z side)
    if (o.flipZ) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } }
    g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = Y[i], t = y / maxH, zz = Math.abs(p.getZ(i) - z0) / depth, steep = 1 - clampc(nr.getY(i), 0, 1), nv = VN.fbm(x * 0.03, y * 0.03 + 7, 4);
      c.copy(lo).lerp(mid, clampc(t * 2.2, 0, 1)).lerp(hi, clampc((t - 0.55) * 2.2, 0, 1));
      const band = 0.86 + 0.14 * Math.sin(y * (o.strata || 0.32) + VN.vn(x * 0.02, 1) * 3); if (t > 0.45) c.multiplyScalar(1 - (1 - band) * clampc((t - 0.45) * 4, 0, 1) * steep * 1.6);   // sandstone layers on the upper cliffs
      const vg = clampc((1 - steep * 1.8) * (1.15 - t) + (nv - 0.5) * 0.8, 0, 1) * (o.vegK === undefined ? 0.75 : o.vegK); c.lerp(veg, vg);          // scrub where the slope is gentle enough
      c.multiplyScalar(0.85 + nv * 0.3 - clampc(-(VN.ridge(x * 0.028, zz * 2.2, 2) - 0.6), 0, 1) * 0.3);                                         // dark gullies
      c.lerp(haze, clampc(zz * (o.hazeK || 0.35), 0, 1)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({vertexColors:true, roughness:1, flatShading:!!o.flat});
    const rockGL = (sh) => { sh.vertexShader = 'varying vec3 rW;varying vec3 rN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrW=position;rN=normal;'); sh.fragmentShader = `varying vec3 rW;varying vec3 rN;float rH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*71.7);}float rV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rH(i),rH(i+vec2(1.,0.)),f.x),mix(rH(i+vec2(0.,1.)),rH(i+vec2(1.,1.)),f.x),f.y);}
float rK(vec2 p){float x=p.x+rV(p*.02)*18.+rV(p*vec2(.07,.05))*9.;float g=1.-abs(rV(vec2(x*.045,p.y*.006))*2.-1.);g=g*.55+(1.-abs(rV(vec2(x*.13,p.y*.017+4.))*2.-1.))*.3+rV(vec2(x*.4,p.y*.11))*.15;return g;}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec2 q=vec2(rW.x+rW.z*.6,rW.y);float st=smoothstep(.15,.75,1.-rN.y),k=rK(q),kx=rK(q+vec2(2.5,0.)),ky=rK(q+vec2(0.,2.5));float ly=rV(vec2(q.x*.006,q.y*.17+rV(q*.02)*2.))*.6+rV(vec2(q.x*.02,q.y*.55))*.4;
float bl=rV(q*.011+3.)*.6+rV(q*.037)*.4;float sh0=clamp(1.+(k-kx)*(1.1+1.9*bl)+(ky-k)*1.5,.55,1.45);vec3 rc=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.05,.98,.94),.35)*mix(1.,sh0*(.66+.6*ly)*(.62+.45*k)*(.72+.6*bl),st);float gr=rV(q*.09)*.5+rV(q*.31)*.5;vec3 sc=vec3(.055,.075,.030)*(.6+.9*gr);diffuseColor.rgb=mix(rc,sc,smoothstep(.42,.62,gr+(1.-st)*.55-rW.y*.0012)*(.35+.65*(1.-st)));}`); };
    mat.onBeforeCompile = rockGL; mat.customProgramCacheKey = () => 'rangeRock';
    if (o.keyLight) { mat.onBeforeCompile = (sh) => { rockGL(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * (0.08 + ${o.keyLight.toFixed(2)} * max(dot(normal, normalize(vec3(0.45, 0.5, 0.75))), 0.0));`); }; mat.customProgramCacheKey = () => 'rangeKey' + o.keyLight; }   // a morning sun behind the viewer lights the face
    const m = new THREE.Mesh(g, mat); s.add(m); return m; }
  // ---------------------------------------------------------------- the airliner: a lathed fuselage with a painted livery, swept wings with winglets,
  // engines on pylons, a fin with the company globe, landing gear, navigation lights
  function liveryTex(col, name) { return canvasTex(2048, 512, (g, W, H) => {   // x = along the body (tail → nose), y = around it (bottom, side, top, side, bottom)
    g.fillStyle = '#f5f7f9'; g.fillRect(0, 0, W, H); const U = (u) => u * H;
    g.fillStyle = '#c9ced4'; g.fillRect(0, 0, W, U(0.17)); g.fillRect(0, U(0.83), W, U(0.17));
    g.fillStyle = col; g.fillRect(0, U(0.205), W, U(0.03)); g.fillRect(0, U(0.765), W, U(0.03)); g.fillStyle = '#1d2a3a'; g.fillRect(0, U(0.24), W, U(0.008)); g.fillRect(0, U(0.752), W, U(0.008));
    for (const u of [0.305, 0.695]) for (let x = W * 0.16; x < W * 0.86; x += W * 0.0135) { if (Math.abs(x - W * 0.52) < W * 0.012) continue; g.fillStyle = '#1b2733'; g.beginPath(); g.ellipse(x, U(u), W * 0.0036, U(0.016), 0, 0, 7); g.fill(); }
    for (const [x, u] of [[0.86, 0.3], [0.86, 0.7], [0.19, 0.3], [0.19, 0.7], [0.52, 0.29], [0.52, 0.71]]) { g.strokeStyle = '#9aa3ad'; g.lineWidth = 3; const ww = x === 0.52 ? 0.012 : 0.018; g.strokeRect(W * (x - ww / 2), U(u - 0.045), W * ww, U(0.09)); }
    g.fillStyle = '#16202b'; for (const uc of [0.64, 0.36]) for (let k = 0; k < 3; k++) { const x0 = W * (0.948 + k * 0.011); g.beginPath(); g.moveTo(x0, U(uc - 0.028)); g.lineTo(x0 + W * 0.009, U(uc - 0.02)); g.lineTo(x0 + W * 0.009, U(uc + 0.02)); g.lineTo(x0, U(uc + 0.028)); g.fill(); }
    g.strokeStyle = 'rgba(120,130,142,.28)'; g.lineWidth = 2; for (let x = W * 0.05; x < W * 0.97; x += W * 0.031) { g.beginPath(); g.moveTo(x, U(0.1)); g.lineTo(x, U(0.9)); g.stroke(); }
    for (const u of [0.13, 0.45, 0.55, 0.87]) { g.beginPath(); g.moveTo(W * 0.05, U(u)); g.lineTo(W * 0.95, U(u)); g.stroke(); }
    g.strokeStyle = '#8a939d'; g.lineWidth = 3; for (const x of [0.36, 0.7]) for (const u of [0.115, 0.885]) g.strokeRect(W * (x - 0.017), U(u - 0.05), W * 0.034, U(0.1));
    g.fillStyle = 'rgba(90,100,112,.5)'; for (const [x, u] of [[0.9, 0.2], [0.9, 0.8], [0.28, 0.14], [0.6, 0.86], [0.12, 0.5]]) g.fillRect(W * x, U(u), W * 0.008, U(0.025));
    g.font = `800 ${U(0.075)}px Oswald, Arial Narrow, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = col; g.textAlign = 'center';
    g.save(); g.translate(W * 0.5, U(0.62)); g.fillText(name, 0, 0); g.restore();
    g.save(); g.translate(W * 0.5, U(0.38)); g.rotate(Math.PI); g.fillText(name, 0, 0); g.restore();
    g.beginPath(); g.moveTo(0, U(0.5)); g.lineTo(W * 0.16, U(0.5)); g.lineTo(0, U(0.25)); g.fill(); g.beginPath(); g.moveTo(0, U(0.5)); g.lineTo(W * 0.16, U(0.5)); g.lineTo(0, U(0.75)); g.fill(); }); }
  function logoTex(col) { return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.ellipse(128, 128, 40, 88, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(40, 128); g.lineTo(216, 128); g.stroke(); g.beginPath(); g.moveTo(58, 82); g.quadraticCurveTo(128, 100, 198, 82); g.stroke(); g.beginPath(); g.moveTo(58, 174); g.quadraticCurveTo(128, 156, 198, 174); g.stroke(); }); }
  function wingGeo(pts, thick) { const sh = new THREE.Shape(); pts.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const g = new THREE.ExtrudeGeometry(sh, {depth:thick, bevelEnabled:true, bevelThickness:thick * 0.4, bevelSize:thick * 0.35, bevelSegments:2}); g.translate(0, 0, -thick / 2); return g; }
  function airliner(col, name) {
    const P = new THREE.Group(), L = 34, white = envd(stdMat({map:VEG.t.opWing || (VEG.t.opWing = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(130,140,150,.4)'; g.lineWidth = 2; for (let i = 0; i < w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 128) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.fillStyle = 'rgba(90,100,110,.35)'; g.fillRect(0, 200, w, 3); })), roughness:0.3, metalness:0.12}), 0.6), grey = MT(0xb4bac2, {roughness:0.35, metalness:0.35}), dark = MT(0x1a2028, {roughness:0.3}), tint = MT(col, {roughness:0.35, metalness:0.1}), hex = '#' + lin(col).clone().convertLinearToSRGB().getHexString();
    const prof = [[0.0, 0], [0.42, 0.1], [0.9, 1.6], [1.4, 4], [1.86, 8], [2.0, 11], [2.0, 27.5], [1.92, 29.8], [1.66, 31.7], [1.22, 33.0], [0.62, 33.8], [0.0, 34.1]];
    const fg = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), 40); fg.rotateZ(-Math.PI / 2);   // axis along +x, nose at x = 34
    { const p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = p.getY(i); const ang = Math.atan2(z, y); uv.setXY(i, x / 34.1, (ang + Math.PI) / (Math.PI * 2));
      if (x < 9) y += (9 - x) * (9 - x) * 0.026; if (x > 31) y -= (x - 31) * (x - 31) * 0.05; p.setXYZ(i, x - L / 2, y, z); } fg.computeVertexNormals(); }
    const body = new THREE.Mesh(fg, envd(stdMat({map:liveryTex(hex, name), roughness:0.26, metalness:0.1}), 0.6)); body.castShadow = body.receiveShadow = true; P.add(body);
    for (const sd of [1, -1]) {
      const w = new THREE.Mesh(wingGeo([[4.2, 0], [-3.6, 0], [-8.3, 16.2], [-6.2, 16.6]], 0.32), white); w.rotation.set(sd * Math.PI / 2 - sd * 0.08, 0, 0); w.position.set(0.5, -1.1, 0); w.castShadow = true; P.add(w);
      const wl = new THREE.Mesh(wingGeo([[0, 0], [-1.5, 0], [-2.3, 2.2], [-1.6, 2.2]], 0.12), tint); wl.position.set(-6.3, -1.1 + 1.25, sd * 16.4); wl.castShadow = true; P.add(wl);
      const hs = new THREE.Mesh(wingGeo([[0, 0], [-2.6, 0], [-4.3, 5.6], [-3.3, 5.8]], 0.2), white); hs.rotation.set(sd * Math.PI / 2 - sd * 0.1, 0, 0); hs.position.set(-13.2, 1.15, 0); hs.castShadow = true; P.add(hs);
      const eg = new THREE.Group(); eg.position.set(2.1, -2.35, sd * 6.1); P.add(eg);
      const nac = lathe([[0.95, 0], [1.08, 0.12], [1.16, 0.6], [1.12, 2.4], [0.96, 3.6], [0.66, 4.2]], 28, grey, eg); nac.rotation.z = Math.PI / 2; nac.position.x = 2.1;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 28), MT(0xd8dde2, {roughness:0.25, metalness:0.6})); lip.rotation.y = Math.PI / 2; lip.position.x = 2.08; eg.add(lip);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.96, 28), new THREE.MeshStandardMaterial({map:VEG.t.opFan || (VEG.t.opFan = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#16191e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5b636d'; g.lineWidth = 5; for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a + 0.4) * 40, 64 + Math.sin(a + 0.4) * 40, 64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); } g.fillStyle = '#c0c6cc'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); })), roughness:0.4, metalness:0.6}));
      fan.rotation.y = Math.PI / 2; fan.position.x = 1.95; eg.add(fan);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 20), dark); cone.rotation.z = Math.PI / 2; cone.position.x = -2.55; eg.add(cone);
      glowS(sd > 0 ? 'rgba(80,255,120,1)' : 'rgba(255,60,60,1)', 1.4, P, -7.0, -0.2, sd * 16.4); glowS('rgba(255,255,255,.9)', 0.9, P, -7.6, -0.15, sd * 16.5);
      for (const sp of [4.5, 8.5, 12.5]) { const xt = -3.6 - 4.7 * sp / 16.2, ft = mesh(CG.sph, grey, P, xt - 0.2, -1.42 + sp * 0.08, sd * sp); ft.scale.set(1.5, 0.22, 0.2); }   // flap track fairings
      const py = new THREE.Mesh(wingGeo([[3.0, 0], [-1.6, 0], [-2.4, 0.95], [1.4, 0.95]], 0.36), white); py.position.set(1.6, -1.78, sd * 6.1); P.add(py);
    }
    { const apu = mesh(CG.cyl, dark, P, -17.15, 2.08, 0); apu.scale.set(0.2, 0.3, 0.2); apu.rotation.z = Math.PI / 2;
      for (const [x, y] of [[6, 2.02], [1.5, 2.05], [-4, 2.02]]) mesh(CG.box, grey, P, x, y, 0).scale.set(0.5, 0.18, 0.05); mesh(CG.box, grey, P, 3, -2.05, 0).scale.set(0.4, 0.14, 0.05);
      glowS('rgba(255,50,40,1)', 1.2, P, 0.5, -2.1, 0); glowS('rgba(255,255,255,.9)', 0.9, P, -17.2, 2.2, 0); }
    const fin = new THREE.Mesh(wingGeo([[-10.6, 1.4], [-16.6, 1.4], [-18.6, 9.4], [-16.0, 9.4]], 0.3), tint); fin.castShadow = true; P.add(fin);
    for (const sd of [1, -1]) { const lg = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshStandardMaterial({map:logoTex(hex), transparent:true, roughness:0.4})); lg.position.set(-15.4, 5.5, sd * 0.3); if (sd < 0) lg.rotation.y = Math.PI; P.add(lg); }
    const fair = mesh(CG.sph, white, P, -0.5, -1.55, 0); fair.scale.set(7.5, 0.9, 1.9);
    const gear = new THREE.Group(); P.add(gear); const tyre = MT(0x16161a, {roughness:0.8}), strut = MT(0xb0b6bc, {roughness:0.3, metalness:0.7});
    for (const [x, z, n] of [[12.2, 0, 2], [-1.2, 2.6, 4], [-1.2, -2.6, 4]]) { mesh(CG.cyl, strut, gear, x, -2.7, z).scale.set(0.12, 1.6, 0.12); for (let k = 0; k < n; k++) { const wz = z + (k % 2 ? 0.32 : -0.32), wx = x + (n > 2 ? (k < 2 ? 0.55 : -0.55) : 0); const w = mesh(CG.cyl, tyre, gear, wx, -3.27, wz); w.scale.set(0.48, 0.3, 0.48); w.rotation.x = Math.PI / 2; } }
    gear.userData.nobake = true; P.userData.gear = gear; P.userData.beacon = glowS('rgba(255,50,40,1)', 1.6, P, 1, 2.15, 0);
    return bake(P);
  }

  // ================================================================ the terrace
  function rattanTex() { return VEG.t.opRattan || (VEG.t.opRattan = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c89a5a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,55,20,.55)'; c.lineWidth = 3; for (let i = -h; i < w; i += 10) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } })); }
  function bistroChair(p, x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); g.userData.nobake = true;
    const metal = MT(0x23262b, {roughness:0.45, metalness:0.6}), rattan = stdMat({map:rattanTex(), roughness:0.85});
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.04, 24), rattan); seat.position.y = 0.41; seat.castShadow = seat.receiveShadow = true; g.add(seat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 6, 28), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 0.39; g.add(ring);
    for (const [a, b] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) { const l = mesh(CG.cyl, metal, g, a * 1.12, 0.195, b * 1.12); l.scale.set(0.012, 0.41, 0.012); l.rotation.set(b * 0.35, 0, -a * 0.35); }
    const back = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 24, Math.PI), metal); back.position.set(0, 0.57, -0.19); g.add(back);
    for (const a of [-0.2, 0.2]) mesh(CG.cyl, metal, g, a, 0.49, -0.19).scale.set(0.012, 0.18, 0.012);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), stdMat({map:rattanTex(), roughness:0.85, side:THREE.DoubleSide})); bp.position.set(0, 0.65, -0.19); g.add(bp); bake(g); return g; }
  const GLASSM = () => VEG.m.opGlass || (VEG.m.opGlass = stdMat({color:0xe8f4f8, transparent:true, opacity:0.13, roughness:0.04, metalness:0.2, side:THREE.DoubleSide, depthWrite:false}));
  // ---------------------------------------------------------------- tableware. Glass is clear face-on and bright at its silhouette (fresnel opacity), and everything
  // shiny takes the scene's reflection map (applyEnv: a cube camera over the table, once the scene is built)
  const envd = (m, k) => { m.userData.envK = k || 1; return m; };   // the scene's cube map is set on every material marked so (applyEnv)
  function applyEnv(scene, tex) { scene.traverse(o => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData && m.userData.envK && m.envMap !== tex) { m.envMap = tex; m.envMapIntensity = m.userData.envK; m.needsUpdate = true; } }); }); }
  function fresnel(m, edge) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
    `float frE = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); gl_FragColor = vec4(outgoingLight, clamp(mix(diffuseColor.a, ${edge.toFixed(2)}, frE), 0.0, 1.0));`); }; m.customProgramCacheKey = () => 'fr' + edge; return m; }
  const CRYSTAL = () => VEG.m.opCrystal || (VEG.m.opCrystal = envd(fresnel(stdMat({color:0xf6fbff, transparent:true, opacity:0.07, roughness:0.03, metalness:0.0, side:THREE.DoubleSide, depthWrite:false}), 0.62), 1.6));
  const RIM = () => VEG.m.opRim || (VEG.m.opRim = new THREE.MeshBasicMaterial({color:lin(0xfff3e2), transparent:true, opacity:0.5, depthWrite:false}));
  const liquidM = (c, o) => envd(fresnel(stdMat({color:c, transparent:true, opacity:o || 0.86, roughness:0.05, emissive:c, emissiveIntensity:0.22, depthWrite:false}), 0.97), 0.8);
  const rAt = (prof, y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i], f = (y - a[1]) / Math.max(1e-6, b[1] - a[1]); return a[0] + (b[0] - a[0]) * f; } return prof[prof.length - 1][0]; };
  function rimRing(g, r, y, tube) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube || 0.0012, 4, 40), RIM()); t.rotation.x = Math.PI / 2; t.position.y = y; t.castShadow = false; g.add(t); return t; }
  // a tulip wine glass: foot, stem, bowl; the wine follows the bowl's inside up to its level, a light meniscus on top
  const WG = [[0.034, 0], [0.035, 0.002], [0.031, 0.005], [0.007, 0.008], [0.0036, 0.02], [0.0034, 0.075], [0.0045, 0.085], [0.011, 0.093], [0.024, 0.103], [0.036, 0.119], [0.043, 0.14], [0.0445, 0.16], [0.042, 0.183], [0.038, 0.205]];
  function wineGlass(color, fill = 0.55) { const g = new THREE.Group(); lathe(WG, 36, CRYSTAL(), g).castShadow = false; rimRing(g, 0.038, 0.205); rimRing(g, 0.034, 0.001, 0.0014);
    if (fill > 0) { const top = 0.096 + 0.085 * fill, pts = [[0, 0.094]]; for (const q of WG) if (q[1] > 0.094 && q[1] < top) pts.push([q[0] * 0.94, q[1]]); pts.push([rAt(WG, top) * 0.94, top], [0, top]);
      const lq = lathe(pts, 32, liquidM(color, 0.9), g); lq.castShadow = false; lq.renderOrder = 1;
      const men = new THREE.Mesh(new THREE.RingGeometry(rAt(WG, top) * 0.8, rAt(WG, top) * 0.94, 32), new THREE.MeshBasicMaterial({color:lin(color).clone().lerp(lin(0xffffff), 0.45), transparent:true, opacity:0.45, depthWrite:false})); men.rotation.x = -Math.PI / 2; men.position.y = top + 0.0004; g.add(men); } return g; }
  // a highball: a thick base, ice, a lime wheel on the rim, a paper straw
  let LIMET = null;
  function tumbler(color) { const g = new THREE.Group(); const TB = [[0.029, 0], [0.031, 0.002], [0.032, 0.012], [0.0335, 0.13], [0.034, 0.135]];
    lathe(TB, 32, CRYSTAL(), g).castShadow = false; rimRing(g, 0.034, 0.135);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0295, 0.0305, 0.012, 28), CRYSTAL()); base.position.y = 0.006; g.add(base);
    const lq = lathe([[0, 0.012], [0.0315, 0.012], [0.032, 0.105], [0, 0.105]], 28, liquidM(color, 0.8), g); lq.castShadow = false; lq.renderOrder = 1;
    const iceM = VEG.m.opIce || (VEG.m.opIce = envd(fresnel(stdMat({color:0xffffff, transparent:true, opacity:0.35, roughness:0.08, depthWrite:false}), 0.85), 1.2));
    for (const [x, y, z, r] of [[0.008, 0.098, 0.006, 0.4], [-0.01, 0.094, -0.004, 1.1], [0.002, 0.075, -0.01, 0.7]]) { const ic = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.022, 2, 2, 2), iceM); ic.position.set(x, y, z); ic.rotation.set(r, r * 0.7, r * 0.3); g.add(ic); }
    LIMET = LIMET || canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#4f8f1e'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.fillStyle = '#e8f2b0'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill(); c.fillStyle = '#b6d84a';
      for (let k = 0; k < 9; k++) { const a0 = k / 9 * 6.283 + 0.05, a1 = (k + 1) / 9 * 6.283 - 0.05; c.beginPath(); c.moveTo(64 + Math.cos(a0 + 0.1) * 6, 64 + Math.sin(a0 + 0.1) * 6); c.arc(64, 64, 51, a0, a1); c.closePath(); c.fill(); } c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(64, 64, 5, 0, 7); c.fill(); });
    const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 24), [MT(0x4f8f1e), stdMat({map:LIMET, roughness:0.4}), stdMat({map:LIMET, roughness:0.4})]); lime.position.set(0.03, 0.128, 0); lime.rotation.set(0, 0, Math.PI / 2 - 0.25); g.add(lime);
    const straw = mesh(CG.cyl, stdMat({map:VEG.t.opStraw || (VEG.t.opStraw = canvasTex(16, 64, (c, w, h) => { c.fillStyle = '#f6f0e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8402a'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 7); })), roughness:0.7}), g, -0.008, 0.12, 0.004);
    straw.scale.set(0.0032, 0.17, 0.0032); straw.rotation.set(0.12, 0, 0.18); straw.castShadow = false; return g; }
  // a wine or spirit bottle: blown-glass profile with a punt, a foil capsule or a cap, a printed paper label (front and back, the glass shows between them)
  function labelTex(o) { const key = 'opLab' + o.name + o.sub + o.paper; return VEG.t[key] || (VEG.t[key] = canvasTex(512, 160, (c, w, h) => { c.clearRect(0, 0, w, h);
    const panel = (x0, pw, back) => { c.fillStyle = o.paper; c.fillRect(x0, 0, pw, h); c.fillStyle = 'rgba(120,90,50,.07)'; for (let i = 0; i < 300; i++) c.fillRect(x0 + Math.random() * pw, Math.random() * h, 2, 2);
      c.strokeStyle = o.ink; c.lineWidth = 2; c.strokeRect(x0 + 8, 8, pw - 16, h - 16); c.textAlign = 'center'; c.fillStyle = o.ink; const cx = x0 + pw / 2;
      if (back) { c.font = '600 13px Inter, sans-serif'; for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(40,30,20,.55)'; c.fillRect(cx - 70, 40 + i * 14, 140 - (i % 3) * 22, 5); } c.fillStyle = o.ink; c.font = '600 14px Inter, sans-serif'; c.fillText(o.sub, cx, 140); return; }
      if (o.emblem) { c.fillStyle = o.accent; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k - 4.5) * 0.24; c.ellipse(cx + Math.cos(a) * 14, 44 + Math.sin(a) * 14, 4, 11, a + Math.PI / 2, 0, 7); } c.fill(); c.fillStyle = o.paper; c.beginPath(); c.arc(cx, 46, 7, 0, 7); c.fill(); }
      c.fillStyle = o.ink; c.font = `700 ${o.big || 30}px Georgia, 'Times New Roman', serif`; c.fillText(o.name, cx, o.emblem ? 96 : 78); c.fillStyle = o.accent; c.fillRect(cx - 40, o.emblem ? 106 : 92, 80, 3);
      c.fillStyle = o.ink; c.font = '600 15px Inter, sans-serif'; c.fillText(o.sub, cx, o.emblem ? 130 : 120); };
    panel(10, 230, false); panel(280, 200, true); })); }
  function bottle(glassCol, label, o) { o = o || {}; const g = new THREE.Group(), kind = o.kind || 'wine';
    const P = {wine:[[0, 0.014], [0.018, 0.011], [0.032, 0.002], [0.0365, 0], [0.0378, 0.006], [0.0378, 0.19], [0.0362, 0.212], [0.029, 0.234], [0.019, 0.252], [0.0138, 0.268], [0.0132, 0.316], [0.0152, 0.319], [0.0152, 0.326], [0.0128, 0.33], [0, 0.33]],
      spirit:[[0, 0.008], [0.034, 0], [0.04, 0.006], [0.04, 0.175], [0.037, 0.196], [0.022, 0.212], [0.015, 0.222], [0.014, 0.262], [0, 0.262]],
      squat:[[0, 0.008], [0.04, 0], [0.047, 0.01], [0.047, 0.12], [0.04, 0.148], [0.019, 0.17], [0.0155, 0.2], [0, 0.2]],
      beer:[[0, 0.006], [0.029, 0], [0.031, 0.006], [0.031, 0.12], [0.027, 0.15], [0.015, 0.19], [0.0125, 0.215], [0.0138, 0.22], [0, 0.222]]}[kind];
    const gm = envd(fresnel(stdMat({color:glassCol, roughness:0.05, metalness:0.1, transparent:true, opacity:o.op || 0.86, depthWrite:false}), 1.0), 1.4);
    const body = lathe(P, kind === 'spirit' && o.square ? 4 : 32, gm, g); if (kind === 'spirit' && o.square) body.rotation.y = Math.PI / 4; body.renderOrder = 2;
    const top = P[P.length - 1][1], neckR = P[P.length - 2][0];
    if (kind === 'wine') { const cap = lathe([[0.0142, 0.266], [0.0144, 0.3], [0.0162, 0.304], [0.0162, 0.328], [0.0135, 0.333], [0, 0.334]], 24, envd(stdMat({color:o.cap || 0x7a1426, roughness:0.28, metalness:0.75}), 1), g); cap.castShadow = false; }
    else if (kind === 'beer') { const cap = mesh(CG.cyl, envd(stdMat({color:o.cap || 0xc8a030, roughness:0.3, metalness:0.8}), 1), g, 0, top + 0.003, 0); cap.scale.set(0.0145, 0.007, 0.0145); }
    else { const cap = mesh(CG.cyl, stdMat({color:o.cap || 0x1a1a1a, roughness:0.4, metalness:0.3}), g, 0, top + 0.012, 0); cap.scale.set(neckR * 1.15, 0.026, neckR * 1.15);
      if (o.pour) { const sp = mesh(CG.cyl, envd(stdMat({color:0xd8dde2, roughness:0.2, metalness:0.9}), 1), g, 0.004, top + 0.04, 0); sp.scale.set(0.004, 0.04, 0.004); sp.rotation.z = -0.35; } }
    const lw = o.square ? 0.052 : rAt(P, 0.1) + 0.0007, ly = kind === 'wine' ? 0.1 : kind === 'squat' ? 0.065 : kind === 'beer' ? 0.07 : 0.095, lh = kind === 'wine' ? 0.095 : kind === 'beer' ? 0.06 : 0.08;
    const lt = labelTex({name:o.name || 'PINOTAGE', sub:o.sub || 'WESTERN CAPE', paper:o.paper || (typeof label === 'string' ? label : '#f4ecdc'), ink:o.ink || '#2a1a12', accent:o.accent || '#a8202a', emblem:o.emblem !== false, big:o.big});
    const lm = stdMat({map:lt, roughness:0.75, transparent:true, alphaTest:0.5, side:THREE.FrontSide});
    if (o.square) { const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.05, lh), stdMat({map:(() => { const t = lt.clone(); t.needsUpdate = true; t.repeat.set(0.47, 1); t.offset.set(0.02, 0); return t; })(), roughness:0.75})); lp.position.set(0, ly, 0.0405 * Math.SQRT1_2 * 1.0 + 0.0005); g.add(lp); }
    else { const lb = new THREE.Mesh(new THREE.CylinderGeometry(lw, lw, lh, 40, 1, true, -Math.PI * 0.488, Math.PI * 2), lm); lb.position.y = ly; lb.castShadow = false; g.add(lb); }
    if (kind === 'wine') { const nl = new THREE.Mesh(new THREE.CylinderGeometry(0.0141, 0.0139, 0.014, 24, 1, true), stdMat({color:o.paper || 0xf4ecdc, roughness:0.7})); nl.position.y = 0.258; g.add(nl); }
    return g; }
  const BACKBAR = [{kind:'spirit', square:true, g:0x6a8aa0, op:0.6, name:'CAPE GIN', sub:'DRY · BOTANICAL', paper:'#eef4f2', ink:'#1d3a5a', accent:'#2a7a6a', big:22, pour:true},
    {kind:'squat', g:0x5a2a0e, name:'BRANDY', sub:'POT STILL · 10 YR', paper:'#1a1a1a', ink:'#e8c878', accent:'#c8a040', big:24, cap:0x2a1a0a, pour:true},
    {kind:'wine', g:0x1e3a22, name:'PINOTAGE', cap:0x7a1426}, {kind:'spirit', g:0x7a3a10, op:0.75, name:'DARK RUM', sub:'AGED', paper:'#f2e2b8', ink:'#3a1a0a', accent:'#a8202a', big:24, pour:true},
    {kind:'wine', g:0x8aa868, op:0.7, name:'CHENIN BLANC', big:22, cap:0xc8a030, paper:'#f6f0e0', accent:'#c8a030'}, {kind:'spirit', g:0xcfe4ee, op:0.35, name:'VODKA', sub:'TRIPLE DISTILLED', paper:'#ffffff', ink:'#1a2a4a', accent:'#c8202a', big:26, cap:0xc8202a, emblem:false, pour:true},
    {kind:'squat', g:0xe8902a, op:0.7, name:'TRIPLE SEC', sub:'ORANGE LIQUEUR', paper:'#fff6e0', ink:'#8a3a0a', accent:'#e87a1a', big:22, cap:0x8a3a0a, emblem:false},
    {kind:'wine', g:0x2a1418, name:'SHIRAZ', cap:0x1a1a1a, paper:'#efe6d2', accent:'#1d3a5a'}, {kind:'spirit', square:true, g:0x8a4a18, op:0.7, name:'WHISKY', sub:'SINGLE GRAIN', paper:'#f4ead2', ink:'#2a1a0a', accent:'#8a5a1a', big:24, cap:0x1a1a1a},
    {kind:'beer', g:0x5a3a10, op:0.85, name:'LAGER', sub:'CRAFT', paper:'#e8d8a8', ink:'#1a3a2a', accent:'#c8402a', big:24, emblem:false}, {kind:'beer', g:0x2a5a2a, op:0.8, name:'PALE ALE', sub:'CRAFT', paper:'#f4f0e4', ink:'#2a1a0a', accent:'#2a7a4a', big:20, emblem:false}];
  // ---------------------------------------------------------------- the braai plates: porcelain with a painted rim, three South African dinners
  const foodT = (key, w, h, draw) => VEG.t[key] || (VEG.t[key] = canvasTex(w, h, draw));
  const FM = (key, o) => VEG.m[key] || (VEG.m[key] = stdMat(o));
  function blobAt(p, mat, x, y, z, sx, sy, sz, ry) { const m = mesh(CG.blob, mat, p, x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry || 0; m.castShadow = false; return m; }
  function cutlery() { if (VEG.m.opCut) return VEG.m.opCut;
    const fs = new THREE.Shape(); fs.moveTo(0, -0.006); fs.lineTo(0.11, -0.0075); fs.quadraticCurveTo(0.125, -0.0085, 0.135, -0.004); fs.lineTo(0.15, -0.011); fs.lineTo(0.192, -0.011);
    const tw = 0.0038, gw = (0.022 - 4 * tw) / 3; for (let k = 0; k < 4; k++) { const y0 = -0.011 + k * (tw + gw); fs.lineTo(0.192, y0); fs.lineTo(0.192, y0 + tw); if (k < 3) { fs.lineTo(0.158, y0 + tw); fs.lineTo(0.158, y0 + tw + gw); } }
    fs.lineTo(0.15, 0.011); fs.lineTo(0.135, 0.004); fs.quadraticCurveTo(0.125, 0.0085, 0.11, 0.0075); fs.lineTo(0, 0.006); fs.quadraticCurveTo(-0.008, 0, 0, -0.006);
    const fork = new THREE.ExtrudeGeometry(fs, {depth:0.0018, bevelEnabled:true, bevelThickness:0.0006, bevelSize:0.0005, bevelSegments:1}); fork.rotateX(-Math.PI / 2);
    const bs = new THREE.Shape(); bs.moveTo(0.1, -0.006); bs.lineTo(0.2, -0.007); bs.quadraticCurveTo(0.225, -0.004, 0.232, 0.009); bs.lineTo(0.1, 0.009); bs.lineTo(0.1, -0.006);
    const blade = new THREE.ExtrudeGeometry(bs, {depth:0.0012, bevelEnabled:true, bevelThickness:0.0004, bevelSize:0.0004, bevelSegments:1}); blade.rotateX(-Math.PI / 2);
    const hs = new THREE.Shape(); hs.moveTo(0, -0.008); hs.lineTo(0.1, -0.0075); hs.lineTo(0.104, 0); hs.lineTo(0.1, 0.0085); hs.lineTo(0, 0.0095); hs.quadraticCurveTo(-0.01, 0.001, 0, -0.008);
    const handle = new THREE.ExtrudeGeometry(hs, {depth:0.006, bevelEnabled:true, bevelThickness:0.0015, bevelSize:0.0015, bevelSegments:2}); handle.rotateX(-Math.PI / 2);
    return (VEG.m.opCut = {fork, blade, handle, steel:envd(stdMat({color:0xe6e2dc, roughness:0.3, metalness:0.85}), 0.7), wood:stdMat({map:woodTex('#4a2a16', '#1e0f06', 3, 128), roughness:0.45}),
      rivet:stdMat({color:0xc8ccd2, roughness:0.2, metalness:0.9})}); }
  function placeSetting(p, x, z, side) { const C = cutlery(), dirZ = -side;   // the diner sits at z = side·0.98; cutlery points away from them
    const lay = (geo, mat, px, pz, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, y, pz); m.rotation.y = dirZ > 0 ? -Math.PI / 2 : Math.PI / 2; m.castShadow = false; m.receiveShadow = true; p.add(m); return m; };
    const kx = x + side * 0.205, fx = x - side * 0.205, z0 = z + side * 0.105;
    const napM = VEG.m.opNapM || (VEG.m.opNapM = stdMat({map:canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#efe4d0'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(90,60,30,${Math.random() * 0.06})`; c.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; c.fillRect(x, 0, 1, h); } c.fillStyle = '#b8502a'; c.fillRect(10, 0, 5, h); c.fillRect(19, 0, 2, h); }), roughness:1}));
    for (const [dy, dx, sx] of [[0, 0, 1], [0.0035, 0.006, 0.82]]) { const nap = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), napM); nap.position.set(fx + side * dx, 0.7925 + dy, z + side * 0.01); nap.scale.set(0.105 * sx, 0.003, 0.19); nap.castShadow = false; nap.receiveShadow = true; p.add(nap); }
    lay(C.fork, C.steel, fx, z0, 0.8);
    lay(C.blade, C.steel, kx, z0, 0.7915); lay(C.handle, C.wood, kx, z0, 0.7915);
    for (const d of [0.03, 0.07]) { const r = mesh(CG.cyl, C.rivet, p, kx, 0.7995, z0 + dirZ * d); r.scale.set(0.0022, 0.001, 0.0022); r.castShadow = false; } }
  function plateFood(p, x, z, kind, side) { const g = new THREE.Group(); g.position.set(x, 0.79, z); p.add(g); g.rotation.y = (side || 1) < 0 ? Math.PI : 0;
    const china = VEG.m.opChina || (VEG.m.opChina = envd(stdMat({color:0xffffff, roughness:0.2, vertexColors:true}), 0.5));
    const pl = lathe([[0, 0.004], [0.088, 0.004], [0.092, 0], [0.1, 0], [0.104, 0.005], [0.112, 0.008], [0.152, 0.017], [0.168, 0.021], [0.171, 0.0235], [0.166, 0.0245], [0.15, 0.0205], [0.112, 0.0128], [0.104, 0.011], [0, 0.011]], 40, china, g); pl.castShadow = false; shadeChina(pl.geometry, 0.108, 0.165);
    const band = lathe([[0.157, 0.0228], [0.1625, 0.0242]], 40, MT([0x1d4a7a, 0x2a6a5a, 0xa8402a][kind % 3], {roughness:0.3}), g); band.castShadow = false;
    const Y = 0.011;
    if (kind === 0) {   // boerewors coiled on the grill, a scoop of pap, chakalaka
      const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2 * 2.6, r = 0.013 + 0.0175 * a / (Math.PI * 2); pts.push(V(Math.cos(a) * r, 0, Math.sin(a) * r)); }
      const curve = new THREE.CatmullRomCurve3(pts), wt = foodT('opWors', 512, 32, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a2a14'); gr.addColorStop(0.45, '#9a4a26'); gr.addColorStop(0.55, '#a8582e'); gr.addColorStop(1, '#4a200e'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(240,210,170,.25)' : 'rgba(40,15,5,.3)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 1); } for (let x = 6; x < w; x += 22) { c.fillStyle = 'rgba(25,10,4,.75)'; c.fillRect(x, 0, 5, h); } });
      wt.repeat.set(1, 1); const wm = FM('opWorsM', {map:wt, roughness:0.38}), coil = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.0105, 10, false), wm); coil.position.set(-0.032, Y + 0.011, 0.012); coil.scale.y = 0.85; coil.castShadow = false; g.add(coil);
      for (const q of [pts[0], pts[60]]) { const e = mesh(CG.sph, FM('opWorsEnd', {color:0x5a2812, roughness:0.45}), coil, q.x, 0, q.z); e.scale.set(0.0112, 0.0105, 0.0112); }
      const pap = FM('opPap', {color:0xf3ecd8, roughness:0.82}); blobAt(g, pap, 0.058, Y + 0.012, -0.032, 0.042, 0.024, 0.038); blobAt(g, pap, 0.074, Y + 0.008, -0.004, 0.026, 0.016, 0.024, 1);
      chakalaka(g, 0.058, Y, 0.05, 1);
      for (let i = 0; i < 7; i++) blobAt(g, FM('opPars', {color:0x3a7a2a, roughness:0.7}), 0.05 + Math.random() * 0.03, Y + 0.035, -0.04 + Math.random() * 0.03, 0.003, 0.0015, 0.004, i);
    } else if (kind === 1) {   // braaied lamb chops, a charred mielie with butter, chakalaka
      const cs = new THREE.Shape(); cs.moveTo(-0.045, 0); cs.bezierCurveTo(-0.048, 0.03, -0.01, 0.042, 0.018, 0.03); cs.bezierCurveTo(0.034, 0.022, 0.04, 0.008, 0.036, -0.004); cs.lineTo(0.07, -0.006); cs.lineTo(0.07, -0.016); cs.lineTo(0.03, -0.018); cs.bezierCurveTo(0.01, -0.03, -0.04, -0.032, -0.045, 0);
      const cg = new THREE.ExtrudeGeometry(cs, {depth:0.012, bevelEnabled:true, bevelThickness:0.004, bevelSize:0.004, bevelSegments:3, curveSegments:10}); cg.rotateX(-Math.PI / 2);
      const ct = foodT('opChop', 128, 128, (c, w, h) => { c.fillStyle = '#7a4024'; c.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(200,130,80,.25)' : 'rgba(40,15,5,.25)'; c.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
        c.strokeStyle = 'rgba(20,8,2,.85)'; c.lineWidth = 6; for (let k = -2; k < 8; k++) { c.beginPath(); c.moveTo(k * 22, 0); c.lineTo(k * 22 + 60, h); c.stroke(); } }); ct.repeat.set(14, 14);
      const chopM = [FM('opChopTop', {map:ct, roughness:0.42}), FM('opChopSide', {color:0xd8b48a, roughness:0.5})];
      for (const [cx, cz, ry, cy] of [[-0.04, -0.018, 0.4, 0], [-0.03, 0.03, -0.3, 0.012]]) { const ch = new THREE.Mesh(cg, chopM); ch.position.set(cx, Y + 0.004 + cy, cz); ch.rotation.y = ry; ch.rotation.z = cy ? 0.12 : 0; ch.castShadow = false; g.add(ch);
        const bone = mesh(CG.cyl, FM('opBone', {color:0xeee2c8, roughness:0.5}), ch, 0.074, 0.008, 0.011); bone.scale.set(0.0045, 0.012, 0.0045); bone.rotation.z = Math.PI / 2; }
      const kt = foodT('opCorn', 256, 128, (c, w, h) => { c.fillStyle = '#c89a2a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 5; x < w; x += 10) { const ch = Math.random(); c.fillStyle = ch < 0.12 ? '#3a2410' : ch < 0.3 ? '#a8701e' : '#f2c63a'; c.beginPath(); c.ellipse(x + 4, y + 4, 4.2, 3.8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,250,220,.55)'; c.fillRect(x + 2, y + 2, 2, 1.5); } });
      const hold = new THREE.Group(); hold.position.set(0.075, Y + 0.0185, -0.025); hold.rotation.y = 1.1; g.add(hold);
      const cob = lathe([[0, 0], [0.012, 0.002], [0.0175, 0.014], [0.018, 0.08], [0.0155, 0.1], [0.008, 0.112], [0, 0.114]], 24, FM('opCob', {map:kt, roughness:0.45}), hold); cob.geometry.translate(0, -0.057, 0); cob.rotation.z = Math.PI / 2; cob.castShadow = false;
      const bt = mesh(CG.box, FM('opButter', {color:0xfff0a0, roughness:0.3, emissive:0x3a2a00, emissiveIntensity:0.2}), hold, 0.008, 0.019, 0); bt.scale.set(0.014, 0.006, 0.012); bt.rotation.set(0.1, 0.4, -0.12);
      chakalaka(g, 0.045, Y, 0.075, 0.8);
    } else {   // bobotie with its golden egg custard and bay leaves, yellow rice with raisins, chutney, a tomato-onion sambal
      const rs = (w, d, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); return s; };
      const mg = new THREE.ExtrudeGeometry(rs(0.04, 0.034, 0.008), {depth:0.024, bevelEnabled:true, bevelThickness:0.002, bevelSize:0.002, bevelSegments:2}); mg.rotateX(-Math.PI / 2);
      const mt = foodT('opMince', 64, 64, (c, w, h) => { c.fillStyle = '#6a3a1e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = ['rgba(150,90,50,.6)', 'rgba(40,18,6,.6)', 'rgba(210,150,60,.4)'][i % 3]; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }); mt.repeat.set(30, 30);
      const mince = new THREE.Mesh(mg, FM('opMinceM', {map:mt, roughness:0.75})); mince.position.set(-0.035, Y + 0.002, 0.0); mince.rotation.y = 0.2; mince.castShadow = false; g.add(mince);
      const ug = new THREE.ExtrudeGeometry(rs(0.0415, 0.0355, 0.009), {depth:0.006, bevelEnabled:true, bevelThickness:0.003, bevelSize:0.0016, bevelSegments:3}); ug.rotateX(-Math.PI / 2);
      const ut = foodT('opCust', 128, 128, (c, w, h) => { c.fillStyle = '#f0c86a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 6; c.fillStyle = `rgba(${170 + Math.random() * 40},${100 + Math.random() * 30},30,${0.12 + Math.random() * 0.25})`; c.beginPath(); c.ellipse(x, y, r, r * 0.8, Math.random() * 3, 0, 7); c.fill(); }
        for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(255,245,210,.35)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }); ut.repeat.set(14, 14);
      const cust = new THREE.Mesh(ug, FM('opCustM', {map:ut, roughness:0.48})); cust.position.set(0, 0.024, 0); cust.castShadow = false; mince.add(cust);
      const ls = new THREE.Shape(); ls.moveTo(-0.026, 0); ls.quadraticCurveTo(0, 0.011, 0.026, 0); ls.quadraticCurveTo(0, -0.011, -0.026, 0); const lg = new THREE.ShapeGeometry(ls, 8); lg.rotateX(-Math.PI / 2);
      for (const [lx, lz, lr] of [[-0.008, -0.006, 0.5], [0.01, 0.008, -0.7]]) { const lf = new THREE.Mesh(lg, FM('opBay', {color:0x55652a, roughness:0.55, side:THREE.DoubleSide})); lf.position.set(lx, 0.0335, lz); lf.rotation.set(0.04, lr, 0.05); mince.add(lf);
        const vein = mesh(CG.box, FM('opBayV', {color:0x8a9a4a, roughness:0.6}), lf, 0, 0.0004, 0); vein.scale.set(0.048, 0.0004, 0.0009); }
      const rt = foodT('opRice', 512, 512, (c, w, h) => { c.fillStyle = '#c8941a'; c.fillRect(0, 0, w, h); for (let q = 0; q < 4; q++) { c.fillStyle = ['#f6d65a', '#eec440', '#fff2b0', '#dcae2a'][q]; c.beginPath(); for (let i = 0; i < 3200; i++) { const x = Math.random() * w, y = Math.random() * h; c.moveTo(x + 2.3, y); c.ellipse(x, y, 2.3, 0.9, Math.random() * 3.14, 0, 6.3); } c.fill(); }
        for (let i = 0; i < 40; i++) { c.fillStyle = '#3a1a14'; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 3.2, 2.2, Math.random() * 3, 0, 7); c.fill(); } });
      rt.repeat.set(2, 1.4); blobAt(g, FM('opRiceM', {map:rt, roughness:0.7}), 0.065, Y + 0.012, 0.0, 0.05, 0.025, 0.06, 0.4);
      blobAt(g, FM('opChut', {color:0xb8561a, roughness:0.22, emissive:0x3a1000, emissiveIntensity:0.25}), 0.018, Y + 0.004, 0.072, 0.018, 0.007, 0.015);
      for (let i = 0; i < 12; i++) { const c = mesh(CG.box, FM(i % 3 ? 'opTom' : 'opOni', {color:i % 3 ? 0xd8301e : 0xf4ecdc, roughness:0.35}), g, -0.025 + Math.random() * 0.03, Y + 0.004 + Math.random() * 0.004, -0.07 + Math.random() * 0.02); c.scale.setScalar(0.006); c.rotation.set(Math.random() * 3, Math.random() * 3, 0); c.castShadow = false; }
    }
    return g; }
  // glazed china shading: a soft shadow where the well meets the rim and under the lip (vertex colours by radius)
  function shadeChina(geo, rw, re) { const p = geo.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), y = p.getY(i);
    const k = 1 - 0.13 * Math.exp(-Math.pow((r - rw) / 0.01, 2)) - 0.06 * Math.exp(-Math.pow((r - re) / 0.006, 2)) - (y < 0.006 ? 0.15 : 0) + 0.03 * Math.exp(-Math.pow(r / 0.06, 2)); col.push(k * 0.985, k * 0.975, k * 0.955); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  function chakalaka(g, x, y, z, s) { const base = blobAt(g, FM('opChak', {color:0xb8401c, roughness:0.32}), x, y + 0.006 * s, z, 0.032 * s, 0.01 * s, 0.026 * s);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.017 * s * Math.sqrt((i + 1) / 10), m = mesh(CG.sph, FM(['opBean', 'opCarr', 'opPep'][i % 3], {color:[0xa04a24, 0xf08a1a, 0x4a8a2a][i % 3], roughness:0.35}), g, x + Math.cos(a) * r, y + 0.013 * s, z + Math.sin(a) * r * 0.8);
      m.scale.set(0.0055, 0.0035, i % 3 === 1 ? 0.0035 : 0.0042); m.rotation.y = a; m.castShadow = false; } return base; }
  function lantern(p, x, y, z, light) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const m = MT(0x2a2620, {roughness:0.4, metalness:0.6});
    lathe([[0.05, 0], [0.055, 0.005], [0.055, 0.14], [0.05, 0.145]], 16, GLASSM(), g); mesh(CG.cyl, m, g, 0, 0.005, 0).scale.set(0.058, 0.01, 0.058); mesh(CG.cyl, m, g, 0, 0.15, 0).scale.set(0.058, 0.012, 0.058);
    mesh(CG.cyl, MT(0xfff4dc, {roughness:0.9}), g, 0, 0.04, 0).scale.set(0.022, 0.06, 0.022); const fl = [glowS('rgba(255,190,90,1)', 0.16, g, 0, 0.095, 0), glowS('rgba(255,140,40,0.7)', 0.42, g, 0, 0.09, 0)];
    if (light) { const L = new THREE.PointLight(lin(0xffa04a), 0.55, 3.2, 2); L.position.set(0, 0.12, 0); g.add(L); g.userData.L = L; } g.userData.fl = fl; return g; }
  function protea(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); lathe([[0.03, 0], [0.04, 0.02], [0.045, 0.1], [0.035, 0.14], [0.03, 0.15]], 16, stdMat({color:0xbfe0e6, transparent:true, opacity:0.5, roughness:0.05}), g);   // the national flower in a jar
    for (const [dx, dz, s] of [[0, 0, 1], [0.04, 0.02, 0.8], [-0.035, 0.03, 0.75]]) { mesh(CG.cyl, MT(0x5a7a3a), g, dx * 0.5, 0.2, dz * 0.5).scale.set(0.005, 0.14, 0.005);
      const head = new THREE.Group(); head.position.set(dx, 0.27 + s * 0.02, dz); g.add(head); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, b = mesh(CG.sph, MT(k % 2 ? 0xe86a8a : 0xf2a0b4, {roughness:0.6}), head, Math.cos(a) * 0.022 * s, 0.005, Math.sin(a) * 0.022 * s); b.scale.set(0.012 * s, 0.04 * s, 0.012 * s); b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
      mesh(CG.sph, MT(0xf6e6c8), head, 0, 0.02, 0).scale.setScalar(0.018 * s); } return g; }
  function surfboard(p, x, z, ry, col, stripe) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const b = mesh(CG.sph, stdMat({map:canvasTex(64, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = stripe; c.fillRect(w * 0.44, 0, w * 0.12, h); c.fillRect(0, h * 0.4, w, h * 0.05); }), roughness:0.3}), g, 0, 1.05, 0); b.scale.set(0.28, 1.05, 0.04); b.rotation.x = -0.16; return g; }
  function stool(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const m = MT(0x23262b, {roughness:0.45, metalness:0.6}); mesh(CG.cyl, MT(0x6b4426, {roughness:0.55}), g, 0, 0.76, 0).scale.set(0.19, 0.05, 0.19);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.78, l = mesh(CG.cyl, m, g, Math.cos(a) * 0.12, 0.37, Math.sin(a) * 0.12); l.scale.set(0.013, 0.76, 0.013); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); } const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 6, 20), m); r.rotation.x = Math.PI / 2; r.position.y = 0.28; g.add(r); return g; }
  function chalkboard(p, x, z, ry, lines) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const fr = MT(0x6b4426, {roughness:0.6});
    const tx = canvasTex(256, 384, (c, w, h) => { c.fillStyle = '#20262a'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, 0.08, 2); c.textAlign = 'center'; c.fillStyle = '#f2efe6'; c.font = '700 34px "Comic Sans MS", cursive'; c.fillText(lines[0], w / 2, 60); c.font = '600 24px "Comic Sans MS", cursive';
      lines.slice(1).forEach((l, i) => { c.fillStyle = i % 2 ? '#ffd27a' : '#f2efe6'; c.font = `600 ${l.length > 18 ? 19 : 23}px "Comic Sans MS", cursive`; c.fillText(l, w / 2, 122 + i * 52); }); c.strokeStyle = '#f2efe6'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 82); c.lineTo(216, 82); c.stroke(); });
    const b = mesh(CG.box, stdMat({map:tx, roughness:0.95}), g, 0, 0.78, 0); b.scale.set(0.62, 0.92, 0.03); mesh(CG.box, fr, g, 0, 0.78, 0.02).scale.set(0.68, 0.98, 0.025);
    for (const a of [-0.28, 0.28]) { const l = mesh(CG.box, fr, g, a, 0.6, 0.16); l.scale.set(0.04, 1.25, 0.04); l.rotation.x = 0.25; } g.rotation.x = -0.1; return g; }
  // ---------------------------------------------------------------- Sea Point apartment blocks
  // Each block is built from real parts: a shopfront set back under the first floor (glass, a lit interior, a fascia sign, a striped awning),
  // windows with projecting surrounds and sills, balconies with rounded slabs and railings (pot plants, towels, chairs), floor bands, pilasters,
  // sunshade "eyebrows", bay windows, a cornice and parapet, and on the roof water tanks, solar water heaters, AC units, aerials and dishes.
  // Textures are atlases (windows, shops, signs, awnings) so a whole row bakes into a few draw calls.
  const BLD = {};
  const atlasPlane = (cols, rows, i) => { const k = cols + 'x' + rows + ':' + i; if (BLD[k]) return BLD[k]; const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv, c = i % cols, r = Math.floor(i / cols);
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (c + 0.02 + uv.getX(j) * 0.96) / cols, (rows - 1 - r + 0.02 + uv.getY(j) * 0.96) / rows); return (BLD[k] = g); };
  function bldTex() { if (BLD.tex) return BLD.tex;
    // windows: 4×2 cells (128×256). Top row lit rooms (curtains, a lamp, a plant, blinds), bottom row glass reflecting the sunset sky
    const drawWin = (g, x, y, w, h, i, lit, emis) => { if (emis && !lit) { g.fillStyle = '#000'; g.fillRect(x, y, w, h); return; }
      if (lit) { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, ['#ffd9a0', '#ffe2b8', '#ffc98a', '#f6e0c0'][i]); gr.addColorStop(1, ['#d88a48', '#c8905a', '#b86a38', '#c89a70'][i]); g.fillStyle = gr; g.fillRect(x, y, w, h);
        const rg = g.createRadialGradient(x + w * 0.5, y + h * 0.18, 2, x + w * 0.5, y + h * 0.18, w * 0.7); rg.addColorStop(0, 'rgba(255,250,230,.9)'); rg.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = rg; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(90,50,30,.55)'; if (i === 1) g.fillRect(x + w * 0.15, y + h * 0.55, w * 0.5, h * 0.3); if (i === 2) { g.beginPath(); g.ellipse(x + w * 0.7, y + h * 0.62, w * 0.16, h * 0.12, 0, 0, 7); g.fill(); g.fillRect(x + w * 0.66, y + h * 0.7, w * 0.08, h * 0.2); }
        if (i === 3) for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(160,110,70,.35)'; g.fillRect(x, y + k * h / 14, w, h / 30); } }
      else { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, ['#c8968a', '#b8a0a8', '#d8a888', '#a8a0b0'][i]); gr.addColorStop(0.55, '#6a6a7a'); gr.addColorStop(1, '#2a3040'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,240,230,.22)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.27, y + h); g.fill();
        if (i === 1 || i === 3) { g.fillStyle = 'rgba(240,230,215,.35)'; g.fillRect(x, y, w * 0.22, h); g.fillRect(x + w * 0.78, y, w * 0.22, h); } }
      if (lit && i !== 3) { g.fillStyle = ['rgba(200,70,50,.75)', 'rgba(40,90,140,.7)', 'rgba(230,220,200,.85)', ''][i]; g.fillRect(x, y, w * 0.2, h); g.fillRect(x + w * 0.8, y, w * 0.2, h); }
      g.fillStyle = emis ? 'rgba(0,0,0,1)' : 'rgba(235,235,232,1)'; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h * 0.38, w, 5); };
    const win = (emis) => canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) drawWin(g, (i % 4) * 128, Math.floor(i / 4) * 256, 128, 256, i % 4, i < 4, emis); });
    // shop interiors (4×4 cells of 256×128) and their fascia signs (2×8 cells of 512×64), one per shop
    const SHOPS = [['SURF SHOP', '#1d6a8a', 'surf'], ['CAFÉ', '#6a3a1e', 'cafe'], ['PHARMACY', '#2a8a4a', 'shelf'], ['DELI', '#8a2a1a', 'deli'], ['GELATO', '#e86a8a', 'cafe'], ['BOOKS', '#2a3a5a', 'books'], ['BAKERY', '#b8702a', 'deli'], ['WINE BAR', '#5a1a2a', 'bar'],
      ['SUSHI', '#1a1a1a', 'bar'], ['LAUNDROMAT', '#3a7ab8', 'shelf'], ['FLOWERS', '#4a8a3a', 'flowers'], ['BIKE HIRE', '#d8902a', 'surf'], ['BARBER', '#1d2a44', 'shelf'], ['PIZZERIA', '#c8402a', 'cafe'], ['RECEPTION', '#183f5e', 'gallery'], ['SEA VIEW CAFÉ', '#183f5e', 'cafe']];
    const shop = (emis) => canvasTex(1024, 512, (g, W, H) => { SHOPS.forEach(([nm, col, k], i) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 128, w = 256, h = 128;
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#fff0d0'); gr.addColorStop(1, '#e8b880'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (k === 'books' || k === 'shelf' || k === 'deli') for (let r = 0; r < 3; r++) { g.fillStyle = 'rgba(90,60,40,.8)'; g.fillRect(x, y + 30 + r * 30, w, 4); for (let q = 0; q < 26; q++) { g.fillStyle = `hsl(${(q * 47 + i * 30) % 360},55%,${k === 'deli' ? 60 : 45}%)`; g.fillRect(x + 4 + q * 9.6, y + 12 + r * 30, 7, 18); } }
      else if (k === 'cafe' || k === 'bar') { g.fillStyle = k === 'bar' ? 'rgba(60,30,20,.75)' : 'rgba(110,70,40,.65)'; g.fillRect(x, y + 70, w, 58); for (let q = 0; q < 4; q++) { g.fillStyle = 'rgba(70,40,25,.8)'; g.fillRect(x + 20 + q * 62, y + 88, 30, 4); g.fillRect(x + 33 + q * 62, y + 92, 4, 30); }
        for (let q = 0; q < 5; q++) { g.fillStyle = 'rgba(255,220,150,.9)'; g.beginPath(); g.arc(x + 25 + q * 52, y + 18, 7, 0, 7); g.fill(); } }
      else if (k === 'surf') for (let q = 0; q < 9; q++) { g.fillStyle = ['#f2b632', '#1d6a8a', '#e8402a', '#f6efe2', '#2a9a4a'][q % 5]; g.beginPath(); g.ellipse(x + 18 + q * 28, y + 70, 10, 52, 0, 0, 7); g.fill(); }
      else if (k === 'flowers') for (let q = 0; q < 40; q++) { g.fillStyle = ['#e83a5a', '#f2b632', '#f6efe2', '#c84a9a', '#4a8a3a'][q % 5]; g.beginPath(); g.arc(x + Math.random() * w, y + 60 + Math.random() * 60, 6 + Math.random() * 6, 0, 7); g.fill(); }
      else for (let q = 0; q < 4; q++) { g.fillStyle = 'rgba(40,40,50,.8)'; g.fillRect(x + 18 + q * 60, y + 22, 44, 50); g.fillStyle = ['#e8402a', '#1d6a8a', '#f2b632', '#2a9a4a'][q]; g.fillRect(x + 22 + q * 60, y + 26, 36, 42); }
      if (emis) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y, w, h); } g.fillStyle = 'rgba(30,30,30,.9)'; for (let q = 1; q < 4; q++) g.fillRect(x + q * w / 4 - 2, y, 4, h); g.fillRect(x, y, w, 4); });
      if (emis) return; });
    const sign = canvasTex(1024, 512, (g) => { SHOPS.forEach(([nm, col], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 64; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 64); g.clip(); BRAND.draw(g, nm, {city:'opening', seed:i, bg:col}, 512, 64); g.restore(); }); });
    // awnings: 4 striped canvases over 4 scalloped valances (alpha-tested)
    const awn = canvasTex(512, 256, (g) => { g.clearRect(0, 0, 512, 256); const sets = [['#c8402a', '#f6efe2'], ['#1d6a8a', '#f6efe2'], ['#2a7a4a', '#f2e8d0'], ['#d8902a', '#f6efe2']];
      sets.forEach((cs, i) => { for (let s = 0; s < 8; s++) { g.fillStyle = cs[s % 2]; g.fillRect(i * 128 + s * 16, 0, 16, 128); for (let q = 0; q < 2; q++) { g.beginPath(); g.moveTo(i * 128 + s * 16, 128); g.lineTo(i * 128 + s * 16 + 16, 128); g.lineTo(i * 128 + s * 16 + 16, 200); g.arc(i * 128 + s * 16 + 8, 200, 8, 0, Math.PI); g.closePath(); g.fill(); } } }); });
    const rail = canvasTex(256, 128, (g) => { g.clearRect(0, 0, 256, 128); g.fillStyle = '#e8ecee'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 112, 256, 8); for (let x = 4; x < 256; x += 21) g.fillRect(x, 0, 5, 128); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 8, 256, 2); });
    rail.wrapS = THREE.RepeatWrapping;
    const grille = canvasTex(64, 64, (g) => { g.fillStyle = '#d8dad6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7a7e80'; for (let y = 6; y < 58; y += 5) g.fillRect(6, y, 52, 2); g.fillStyle = '#5a5e60'; g.beginPath(); g.arc(46, 32, 12, 0, 7); g.fill(); });
    const solar = canvasTex(128, 64, (g) => { g.fillStyle = '#1d2a44'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#8a9ab8'; g.lineWidth = 1; for (let x = 0; x < 128; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); } g.strokeStyle = '#c8ccd2'; g.lineWidth = 3; g.strokeRect(1, 1, 126, 62); });
    return (BLD.tex = {win:win(false), winE:win(true), shop:shop(false), sign, awn, rail, grille, solar, nShops:SHOPS.length}); }
  function bldMats() { if (BLD.mats) return BLD.mats; const T = bldTex();
    BLD.mats = {win:envd(stdMat({map:T.win, emissive:0xffffff, emissiveMap:T.winE, emissiveIntensity:0.85, roughness:0.25, metalness:0.2}), 0.7), shop:stdMat({map:T.shop, emissive:0xffffff, emissiveMap:T.shop, emissiveIntensity:0.75, roughness:0.3}),
      sign:stdMat({map:T.sign, emissive:0xffffff, emissiveMap:T.sign, emissiveIntensity:0.35, roughness:0.6}), awn:stdMat({map:T.awn, roughness:0.85, alphaTest:0.5, side:THREE.DoubleSide}),
      rail:stdMat({map:T.rail, roughness:0.4, metalness:0.4, alphaTest:0.5, side:THREE.DoubleSide}), grille:stdMat({map:T.grille, roughness:0.6}), solar:envd(stdMat({map:T.solar, roughness:0.2, metalness:0.4}), 0.8),
      trim:MT(0xf6f3ec, {roughness:0.7}), frame:MT(0xf2f0ea, {roughness:0.5}), alu:MT(0x5a6068, {roughness:0.35, metalness:0.6}), dark:MT(0x2a2e34, {roughness:0.7}), steel:MT(0xc8ccd2, {roughness:0.35, metalness:0.7}),
      tank:MT(0x2a2e34, {roughness:0.6}), pot:MT(0xb8643a, {roughness:0.8}), leaf:MT(0x3e6e2e, {roughness:0.8}), glassDoor:envd(stdMat({color:0x3a4a58, roughness:0.08, metalness:0.5}), 1)};
    return BLD.mats; }
  const wallMat = (col) => VEG.m['opWall' + col] || (VEG.m['opWall' + col] = (() => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.035})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 0, 7); g.fill(); }
      for (let i = 0; i < 14; i++) { const x = Math.random() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,50,40,.07)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + Math.random() * 6, h); } grain(g, w, h, 0.05); });
    t.repeat.set(3, 3); return stdMat({map:t, roughness:0.93}); })());
  const roundSlab = (w, d) => { const k = 'slab' + w.toFixed(1) + 'x' + d.toFixed(2); if (BLD[k]) return BLD[k]; const r = Math.min(d * 0.9, 0.6), s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2;
    s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, -d + r); s.quadraticCurveTo(x1, -d, x1 - r, -d); s.lineTo(x0 + r, -d); s.quadraticCurveTo(x0, -d, x0, -d + r); s.lineTo(x0, 0);
    const g = new THREE.ExtrudeGeometry(s, {depth:0.16, bevelEnabled:false, curveSegments:6}); g.rotateX(Math.PI / 2); g.translate(0, 0.08, 0); return (BLD[k] = g); };   // its front edge at z = -d
  const railPlane = (len) => { const k = 'rail' + len.toFixed(1); if (BLD[k]) return BLD[k]; const g = new THREE.PlaneGeometry(len, 1.0), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) * len / 1.2); return (BLD[k] = g); };
  // a striped awning sloping out from the wall (top edge at y 3.0, z0) with a scalloped valance
  function awning(g, x, w, v, z0) { const M = bldMats(), aw = new THREE.Mesh(atlasPlane(4, 2, v), M.awn); aw.scale.set(w, 1.47, 1); aw.position.set(x, 2.775, z0 - 0.7); aw.rotation.x = 1.26; g.add(aw);
    const va = new THREE.Mesh(atlasPlane(4, 2, 4 + v), M.awn); va.scale.set(w, 0.36, 1); va.position.set(x, 2.37, z0 - 1.41); va.rotation.y = Math.PI; g.add(va); for (const sx of [-1, 1]) { const ar = mesh(CG.box, M.steel, g, x + sx * w / 2, 2.78, z0 - 0.7); ar.scale.set(0.03, 0.03, 1.45); ar.rotation.x = -0.31; } }
  // a shop unit on a plain wall: glass with a lit interior, aluminium mullions, a fascia sign (front faces -z at z0)
  function shopUnit(g, x, w, si, z0, aw) { const M = bldMats(); const q = new THREE.Mesh(atlasPlane(4, 4, si), M.shop); q.scale.set(w, 2.7, 1); q.position.set(x, 1.75, z0); q.rotation.y = Math.PI; g.add(q);
    for (let k = 0; k <= 4; k++) mesh(CG.box, M.alu, g, x - w / 2 + k * w / 4, 1.75, z0 - 0.03).scale.set(0.06, 2.7, 0.06); mesh(CG.box, M.alu, g, x, 3.12, z0 - 0.03).scale.set(w, 0.08, 0.08); mesh(CG.box, M.alu, g, x, 0.1, z0 - 0.03).scale.set(w, 0.2, 0.08);
    const sg = new THREE.Mesh(atlasPlane(2, 8, si), M.sign); sg.scale.set(Math.min(w * 0.85, 5.2), 0.6, 1); sg.position.set(x, 3.6, z0 - 0.02); sg.rotation.y = Math.PI; g.add(sg); if (aw >= 0) awning(g, x, w, aw, z0); }
  // a block whose front faces -z at z, centred on x, standing on y0 (the street). o: w, d, floors, col, style 0..3, shop (index or -1), awning (0..3 or -1), sides {l, r}, y0, noGround
  function aptBlock(p, o) { const M = bldMats(), g = new THREE.Group(); g.position.set(o.x, o.y0 === undefined ? -4.1 : o.y0, o.z); p.add(g);
    const R = (() => { let s = o.seed || Math.random() * 1e4; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); R(); const r = () => R();
    const w = o.w, d = o.d || 12, F = o.floors, GF = o.noGround ? 0 : 4.2, FH = 3.1, H = GF + F * FH + 0.3, wall = wallMat(o.col), st = o.style || 0, box = (m, x, y, z, sx, sy, sz) => { const b = mesh(CG.box, m, g, x, y, z); b.scale.set(sx, sy, sz); return b; };
    const plane = (geo, m, x, y, z, sx, sy, ry) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, 1); q.rotation.y = ry === undefined ? Math.PI : ry; g.add(q); return q; };
    // the mass: upper floors flush at z, the ground floor set back under them
    const up = box(wall, 0, GF + (H - GF) / 2, d / 2, w, H - GF, d); up.castShadow = up.receiveShadow = true;
    if (GF) { box(wall, 0, GF / 2, d / 2 + 0.55, w, GF, d - 1.1).receiveShadow = true;
      for (const sx of [-1, 1]) box(M.trim, sx * (w / 2 - 0.22), GF / 2, 0.22, 0.44, GF, 0.44);
      box(M.trim, 0, GF - 0.12, 0.05, w + 0.06, 0.24, 0.12);   // the soffit edge
      const sw = w - 0.9, si = o.shop >= 0 ? o.shop : (r() * 16) | 0; plane(atlasPlane(4, 4, si), M.shop, 0, 1.75, 0.6, sw, 2.7); box(M.alu, 0, 0.1, 0.62, sw, 0.2, 0.08);
      for (let k = 0; k <= 4; k++) box(M.alu, -sw / 2 + k * sw / 4, 1.75, 0.58, 0.06, 2.7, 0.06); box(M.alu, 0, 3.12, 0.58, sw, 0.08, 0.08);
      plane(atlasPlane(2, 8, si), M.sign, 0, 3.6, 0.46, Math.min(sw * 0.8, 5.2), 0.62);
      if (o.awning >= 0) awning(g, 0, sw, o.awning, 0.5); }
    // upper floors: bays of windows, balconies by style
    const nb = Math.max(2, Math.round((w - 1.2) / 2.6)), bw = (w - 1.2) / nb, bx = k => -w / 2 + 0.6 + bw * (k + 0.5);
    for (let f = 0; f < F; f++) { const y = GF + f * FH, top = f === F - 1;
      if (st === 2 || st === 3) box(M.trim, 0, y + 0.02, -0.05, w + 0.08, 0.16, 0.12);   // floor band
      const longBalc = st === 0 && f % 1 === 0, bayWin = st === 3 && (nb >= 3);
      if (longBalc) { const sd = 1.25, sl = new THREE.Mesh(roundSlab(w - 0.6, sd), M.trim); sl.position.set(0, y + 0.08, 0); g.add(sl);
        const rp = new THREE.Mesh(railPlane(w - 1.4), M.rail); rp.position.set(0, y + 0.66, -sd + 0.02); rp.rotation.y = Math.PI; g.add(rp);
        for (const sx of [-1, 1]) { const rs = new THREE.Mesh(railPlane(sd - 0.5), M.rail); rs.position.set(sx * (w / 2 - 0.36), y + 0.66, -sd / 2 - 0.15); rs.rotation.y = Math.PI / 2; g.add(rs); }
        box(M.steel, 0, y + 1.17, -sd + 0.02, w - 1.3, 0.05, 0.05);
        for (let k = 0; k < nb; k++) { const wi = (r() * 8) | 0, lit = r() < 0.4; plane(atlasPlane(4, 2, lit ? wi % 4 : 4 + (wi % 4)), M.win, bx(k), y + 1.25, -0.03, bw * 0.78, 2.3); box(M.alu, bx(k), y + 1.25, -0.012, bw * 0.8 + 0.08, 2.38, 0.02);
          const life = r(); if (life < 0.3) { box(M.pot, bx(k) + bw * 0.3, y + 0.38, -0.85, 0.34, 0.36, 0.34); mesh(CG.blob, M.leaf, g, bx(k) + bw * 0.3, y + 0.75, -0.85).scale.set(0.32, 0.42, 0.32); }
          else if (life < 0.45) { const tw = box(MT([0xe8402a, 0x2a8ad8, 0xf2b632, 0x2aa86a, 0xf6efe2][(r() * 5) | 0], {roughness:0.9}), bx(k) - bw * 0.2, y + 0.85, -sd - 0.02, 0.6, 0.75, 0.02); tw.castShadow = false; }
          else if (life < 0.55) { box(M.alu, bx(k), y + 0.45, -0.7, 0.42, 0.04, 0.42); box(M.alu, bx(k), y + 0.7, -0.5, 0.42, 0.5, 0.04); } } }
      else { for (let k = 0; k < nb; k++) { const x = bx(k), wi = (r() * 8) | 0, lit = r() < 0.38, ww = Math.min(1.5, bw * 0.55), wh = st === 1 && f % 2 === 0 ? 2.2 : 1.6, wy = y + (wh > 2 ? 1.2 : 1.55);
          if (bayWin && (k === 1 || k === nb - 2) && !top) { const bd = 0.6; box(wall, x, wy, -bd / 2, ww + 0.7, wh + 0.5, bd); plane(atlasPlane(4, 2, lit ? wi % 4 : 4 + (wi % 4)), M.win, x, wy, -bd - 0.01, ww + 0.4, wh);
            box(M.trim, x, wy - wh / 2 - 0.3, -bd / 2 - 0.04, ww + 0.8, 0.12, bd + 0.08); box(M.trim, x, wy + wh / 2 + 0.3, -bd / 2 - 0.04, ww + 0.8, 0.12, bd + 0.08); continue; }
          plane(atlasPlane(4, 2, lit ? wi % 4 : 4 + (wi % 4)), M.win, x, wy, -0.01, ww, wh);
          const fr = st === 2 ? M.alu : M.frame; box(fr, x, wy + wh / 2 + 0.05, -0.05, ww + 0.2, 0.1, 0.1); box(fr, x - ww / 2 - 0.05, wy, -0.05, 0.1, wh + 0.2, 0.1); box(fr, x + ww / 2 + 0.05, wy, -0.05, 0.1, wh + 0.2, 0.1);
          box(M.trim, x, wy - wh / 2 - 0.05, -0.1, ww + 0.34, 0.08, 0.2);   // sill
          if (st === 2) box(M.trim, x, wy + wh / 2 + 0.28, -0.3, ww + 0.6, 0.07, 0.6);   // sunshade eyebrow
          if (st === 1 && wh > 2) { const sl = new THREE.Mesh(roundSlab(ww + 0.8, 0.8), M.trim); sl.position.set(x, y + 0.08, 0); g.add(sl); const rp = new THREE.Mesh(railPlane(ww + 0.5), M.rail); rp.position.set(x, y + 0.66, -0.78); rp.rotation.y = Math.PI; g.add(rp);
            if (r() < 0.4) { box(M.pot, x + ww * 0.3, y + 0.35, -0.5, 0.3, 0.3, 0.3); mesh(CG.blob, M.leaf, g, x + ww * 0.3, y + 0.7, -0.5).scale.set(0.28, 0.36, 0.28); } }
          if (st === 1 && wh < 2 && r() < 0.5) { box(MT(o.shutter || 0x2a6a8a, {roughness:0.7}), x - ww / 2 - 0.36, wy, -0.07, 0.5, wh + 0.1, 0.05); box(MT(o.shutter || 0x2a6a8a, {roughness:0.7}), x + ww / 2 + 0.36, wy, -0.07, 0.5, wh + 0.1, 0.05); }
          if (r() < 0.12 && !top) { box(M.grille, x + ww / 2 + 0.6, y + 0.55, -0.18, 0.75, 0.5, 0.3); } } } }
    // pilasters, cornice, parapet
    if (st !== 0) for (const sx of [-1, 1]) box(M.trim, sx * (w / 2 - 0.15), GF + (H - GF) / 2, -0.06, 0.3, H - GF, 0.14);
    box(M.trim, 0, H + 0.1, d / 2 - 0.05, w + 0.3, 0.22, d + 0.2); box(wall, 0, H + 0.6, 0.05, w, 0.8, 0.12); box(M.trim, 0, H + 1.05, 0.05, w + 0.1, 0.1, 0.22);
    for (const sx of [-1, 1]) box(wall, sx * (w / 2 - 0.06), H + 0.6, d / 2, 0.12, 0.8, d);
    if (st === 2 || st === 3) { box(wall, 0, H + 1.3, 0.1, Math.min(4, w * 0.4), 1.4, 0.3); for (const fx of [-0.6, 0, 0.6]) box(M.trim, fx, H + 1.5, -0.08, 0.14, 1.6, 0.12); }   // a stepped deco crown
    // on the roof
    const ry = H + 0.2; if (r() < 0.8) { const t = mesh(CG.cyl, M.tank, g, -w / 2 + 1.6 + r() * (w - 3.2), ry + 0.9, d * 0.55); t.scale.set(0.7, 1.6, 0.7); }
    if (r() < 0.7) { const sp = new THREE.Group(); sp.position.set(w / 2 - 2.2, ry, d * 0.35); g.add(sp); const pn = new THREE.Mesh(atlasPlane(1, 1, 0), M.solar); pn.scale.set(2.0, 1.2, 1); pn.rotation.x = -Math.PI / 2 + 0.6; pn.rotation.z = Math.PI; pn.position.set(0, 0.5, 0); sp.add(pn);
      const tk = mesh(CG.cyl, M.steel, sp, 0, 0.98, 0.42); tk.scale.set(0.22, 2.0, 0.22); tk.rotation.z = Math.PI / 2; box(M.alu, 0, 0.25, 0.42, 1.8, 0.5, 0.06); }
    for (let k = 0; k < 1 + ((r() * 3) | 0); k++) box(M.grille, -w / 2 + 1 + r() * (w - 2), ry + 0.3, 2 + r() * (d - 4), 0.8, 0.6, 0.5);
    if (r() < 0.5) { box(M.steel, w / 2 - 1, ry + 1.5, 2.5, 0.04, 3, 0.04); box(M.steel, w / 2 - 1, ry + 2.6, 2.5, 0.8, 0.03, 0.03); }
    if (r() < 0.5) { const dsh = mesh(CG.sph, M.trim, g, -w / 2 + 1.2, ry + 0.8, 1.5); dsh.scale.set(0.45, 0.45, 0.12); dsh.rotation.set(0.5, 0.6, 0); }
    if (r() < 0.4) box(wall, -w / 2 + 2, ry + 1.2, d - 3, 2.4, 2.4, 2.4);   // the stair head
    // side faces that can be seen: a column of small windows per floor
    for (const sd of [o.sides && o.sides.l ? -1 : 0, o.sides && o.sides.r ? 1 : 0]) if (sd) for (let f = 0; f < F; f++) for (const zz of [2.2, 5.4]) { if (zz > d - 1) continue; const wi = (r() * 8) | 0;
      plane(atlasPlane(4, 2, r() < 0.35 ? wi % 4 : 4 + (wi % 4)), M.win, sd * (w / 2 + 0.01), GF + f * FH + 1.55, zz, 1.0, 1.4, sd > 0 ? Math.PI / 2 : -Math.PI / 2); box(M.trim, sd * (w / 2 + 0.06), GF + f * FH + 0.8, zz, 0.14, 0.08, 1.3); }
    return g; }
  function buildingRow(s, x0, dir, z, minF, maxF, n) {   // a row of Sea Point blocks along the promenade, in pastel plaster, each different
    const cols = ['#f4e3c8', '#d9ecf2', '#f2d2d0', '#f6efc8', '#e2f0dc', '#efe9e1', '#cfe0ee', '#f7d9b0'], grp = new THREE.Group(); s.add(grp); let x = x0;
    for (let i = 0; i < n; i++) { const w = 8 + Math.random() * 6, floors = Math.floor(minF + Math.random() * (maxF - minF + 1)) - 1;
      aptBlock(grp, {x:x + dir * w / 2, z, w, d:12, floors, col:cols[(Math.random() * cols.length) | 0], style:(Math.random() * 4) | 0, shop:(Math.random() * 14) | 0, awning:Math.random() < 0.7 ? (Math.random() * 4) | 0 : -1,
        sides:{l:i === 0 && dir > 0, r:i === 0 && dir < 0}, shutter:[0x2a6a8a, 0x2a7a4a, 0x8a3a2a, 0x3a3a3a][i % 4], seed:1 + Math.floor(Math.random() * 2e9)});
      x += dir * w; } return grp; }
  function lampPost(s, x, y, z) { const m = MT(0x2b3036, {roughness:0.4, metalness:0.6}); mesh(CG.cyl, m, s, x, y + 2.1, z).scale.set(0.07, 4.2, 0.07); mesh(CG.cyl, m, s, x, y + 0.15, z).scale.set(0.16, 0.3, 0.16);
    mesh(CG.box, m, s, x + 0.3, y + 4.15, z).scale.set(0.65, 0.05, 0.05); mesh(CG.sph, stdMat({color:0xfff2d0, emissive:0xffc070, emissiveIntensity:1.5}), s, x + 0.6, y + 4.05, z).scale.set(0.16, 0.1, 0.16);
    glowS('rgba(255,200,120,.9)', 1.6, s, x + 0.6, y + 4.0, z); }
  function npcWalker(s, kind, female, x, y, z, dir, v) { const base = ['geek', 'engineer', 'lawyer', 'teacher'].includes(kind) ? 'business' : kind === 'grandparent' ? (female ? 'grandma' : 'grandpa') : kind;
    const c = makeChar(Object.assign(outfit(base, female), {npc:'npc_' + kind})); c.keepLod = true; s.add(c.root); c.root.position.set(x, y, z); c.root.rotation.y = dir * Math.PI / 2; return {c, dir, v}; }

  // ---------------------------------------------------------------- out at sea. Hulls are lofted from stations (half-beam, freeboard, draft along the length,
  // a rounded bilge for the yachts, a boxy midship and flared bow for the ship), painted by height with vertex colours (bottom paint, boot stripe, topsides,
  // sheer stripe, a teak or steel deck); sails are cambered panelled meshes; standing rigging and lifelines are thin lines
  const linC = (h) => new THREE.Color(h).convertSRGBToLinear();
  function hullGeo(o) {   // o: L, b(u), h(u) freeboard, d(u) draft, rake (stem rake at the waterline), sec (bilge shape exponents), paint(y, u, h) -> colour, deck colour
    const NU = o.nu || 28, NS = 12, pos = [], col = [], idx = [], ring = [];
    const X = (u, t) => (u - 0.5) * o.L - (o.rake || 0) * Math.pow(u, 6) * t;   // t 0 at the deck .. 1 at the keel: the stem leans forward above the water
    for (let i = 0; i <= NU; i++) { const u = i / NU, b = o.b(u), h = o.h(u), d = o.d(u), r = [];
      for (let j = -NS; j <= NS; j++) { const s = Math.abs(j) / NS, y = h - (h + d) * Math.pow(s, o.sec[0]), z = Math.sign(j || 1) * b * Math.pow(Math.max(0, 1 - Math.pow(s, o.sec[1])), 0.5) * (j === 0 ? 0 : 1);
        r.push(pos.length / 3); pos.push(X(u, s), y, j === 0 ? 0 : z); const c = o.paint(y, u, h); col.push(c.r, c.g, c.b); }
      ring.push(r); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < 2 * NS; j++) { const a = ring[i][j], b2 = ring[i + 1][j], c = ring[i + 1][j + 1], d2 = ring[i][j + 1]; idx.push(a, b2, d2, b2, c, d2); }
    const dk = o.deck; for (let i = 0; i < NU; i++) { const base = pos.length / 3; for (const k of [i, i + 1]) { const u = k / NU, h = o.h(u) - 0.02; for (const zz of [-1, 1]) { pos.push(X(u, 0), h, zz * o.b(u) * 0.97); col.push(dk.r, dk.g, dk.b); } }
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); }
    { const r = ring[0], c0 = pos.length / 3, u = 0; pos.push(X(0, 0.5), (o.h(0) - o.d(0)) / 2, 0); const c = o.paint(o.h(0) * 0.5, 0, o.h(0)); col.push(c.r, c.g, c.b); for (let j = 0; j < 2 * NS; j++) idx.push(c0, r[j + 1], r[j]); }   // the transom
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function sailTex(kind) { const key = 'opSail' + kind; return VEG.t[key] || (VEG.t[key] = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = kind === 'jib' ? '#f6f1e6' : '#fbf6ec'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,100,80,.22)'; g.lineWidth = 2; for (let y = 34; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w / 2, y + 6, w, y + 2); g.stroke(); }   // panel seams
    if (kind === 'main') { g.strokeStyle = 'rgba(90,80,70,.35)'; g.lineWidth = 5; for (const y of [0.22, 0.42, 0.62, 0.8]) { g.beginPath(); g.moveTo(w * 0.55, h * (1 - y)); g.lineTo(w, h * (1 - y) - 3); g.stroke(); } }   // battens
    g.fillStyle = 'rgba(160,140,110,.25)'; g.fillRect(0, h - 26, w, 26); g.fillRect(0, 0, 8, h);   // foot tape and luff tape
    g.fillStyle = 'rgba(150,130,100,.35)'; g.beginPath(); g.moveTo(w, h); g.lineTo(w - 60, h); g.lineTo(w, h - 60); g.fill(); })); }   // clew patch
  function sailMesh(o) {   // a cambered sail: luff from (0,0) up to (0,H) (or raked to lx), chord c(v), camber to +z
    const NU = 10, NV = 16, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV, c = o.chord(v); for (let i = 0; i <= NU; i++) { const u = i / NU; pos.push(-u * c + (o.lx || 0) * v, v * o.H, o.camber * 4 * u * (1 - u) * c * (1 - 0.35 * v)); uv.push(1 - u, v); } }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, stdMat({map:sailTex(o.kind), roughness:0.75, side:THREE.DoubleSide, emissive:0xff9a60, emissiveIntensity:0.1})); }
  function sailboat(p, x, z, k, ry, hull) {   // a 12 m cruising yacht under main and genoa, heeled a little to leeward
    const g = new THREE.Group(); g.position.set(x, -4.25, z); g.rotation.y = ry; g.scale.setScalar(k); p.add(g); const b = new THREE.Group(); g.add(b); g.userData.body = b;
    const L = 12, Bm = 1.95, white = linC(hull), stripe = linC(0x1d2f4a), bottom = linC(0x7a2a24), teak = linC(0xb08a5c);
    const geo = hullGeo({L, nu:30, rake:1.4, sec:[1.7, 2.4], deck:teak, b:u => Bm * (u < 0.45 ? 0.72 + 0.28 * Math.sin(u / 0.45 * Math.PI / 2) : Math.pow(Math.cos((u - 0.45) / 0.55 * Math.PI / 2), 0.85)),
      h:u => 1.05 + 0.35 * u * u, d:u => 0.55 * Math.min(1, (1 - u) * 6) * (0.75 + 0.25 * Math.sin(Math.PI * u)),
      paint:(y, u, h) => y < -0.04 ? bottom : y < 0.1 ? stripe : y > h - 0.14 ? stripe : white});
    const hm = new THREE.Mesh(geo, stdMat({vertexColors:true, roughness:0.35, metalness:0.05})); hm.castShadow = true; b.add(hm);
    const keel = mesh(CG.box, stdMat({color:0x2a2a30, roughness:0.6}), b, -0.3, -1.3, 0); keel.scale.set(1.6, 1.6, 0.16);
    // coachroof with its windows, the cockpit coaming, the sprayhood
    const cab = new THREE.Shape(); cab.moveTo(-2.4, 0); cab.lineTo(1.7, 0); cab.quadraticCurveTo(2.6, 0.05, 2.9, 0.38); cab.lineTo(-2.2, 0.55); cab.lineTo(-2.4, 0);
    const cg = new THREE.ExtrudeGeometry(cab, {depth:2.2, bevelEnabled:true, bevelThickness:0.08, bevelSize:0.06, bevelSegments:2}); cg.translate(0, 0, -1.1);
    const cm = new THREE.Mesh(cg, stdMat({color:0xf2efe8, roughness:0.4})); cm.position.y = 1.15; cm.castShadow = true; b.add(cm);
    const win = stdMat({color:0x1a222c, roughness:0.1, metalness:0.4}); for (const s of [-1, 1]) for (const wx of [-1.3, 0.1, 1.3]) { const w = mesh(CG.box, win, b, wx, 1.48, s * 1.17); w.scale.set(0.9, 0.16, 0.02); }
    const hood = mesh(CG.sph, stdMat({color:0x23344e, roughness:0.8}), b, -2.55, 1.72, 0); hood.scale.set(0.5, 0.42, 1.0);
    const coam = mesh(CG.box, stdMat({color:0xeae6de, roughness:0.4}), b, -4.0, 1.3, 0); coam.scale.set(3.2, 0.3, 2.6);
    const ck = mesh(CG.box, stdMat({color:0x8a6a48, roughness:0.8}), b, -4.0, 1.33, 0); ck.scale.set(3.0, 0.3, 2.3);
    const metal = stdMat({color:0xc8ccd2, metalness:0.7, roughness:0.3}), MX = 0.9, MH = 16;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, MH, 8), metal); mast.position.set(MX, 1.2 + MH / 2, 0); b.add(mast);
    for (const sy of [6.5, 11.5]) { const sp = mesh(CG.box, metal, b, MX, 1.2 + sy, 0); sp.scale.set(0.06, 0.05, sy < 8 ? 2.6 : 1.7); }
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.6, 8), metal); boom.rotation.z = Math.PI / 2; boom.position.set(MX - 2.8, 2.6, 0.25); boom.rotation.y = 0.09; b.add(boom);
    const main = sailMesh({kind:'main', H:MH - 2.2, camber:0.09, chord:v => 5.5 * Math.pow(1 - v, 0.95) + 0.5 * Math.sin(Math.PI * v) + 0.15}); main.position.set(MX - 0.1, 2.7, 0.05); main.rotation.y = 0.09; b.add(main);
    const jib = sailMesh({kind:'jib', H:MH * 0.86, lx:-(5.6 - MX) * 0.8, camber:0.11, chord:v => 6.2 * Math.pow(1 - v, 1.05) + 0.1}); jib.position.set(5.6, 1.6, 0.06); jib.rotation.y = 0.12; b.add(jib);
    // standing rigging and lifelines
    const top = [MX, 1.2 + MH, 0], P = [top, [5.75, 1.45, 0], top, [-5.9, 1.25, 0]];
    for (const s of [-1, 1]) P.push(top, [MX, 7.7, s * 1.3], [MX, 7.7, s * 1.3], [MX - 0.2, 1.15, s * 1.85], [MX, 12.7, s * 0.85], [MX, 7.7, s * 1.3]);
    const st = [], ll = []; for (let i = 0; i <= 8; i++) { const u = 0.08 + i * 0.1, xx = (u - 0.5) * L, zz = Bm * 0.92 * (u < 0.45 ? 0.72 + 0.28 * Math.sin(u / 0.45 * Math.PI / 2) : Math.pow(Math.cos((u - 0.45) / 0.55 * Math.PI / 2), 0.85)), yy = 1.05 + 0.35 * u * u; for (const s of [-1, 1]) { P.push([xx, yy, s * zz], [xx, yy + 0.65, s * zz]); ll.push([xx, yy + 0.65, s * zz]); } }
    for (let i = 0; i + 2 < ll.length; i += 2) for (const o2 of [0, 1]) P.push(ll[i + o2], ll[i + 2 + o2]);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); b.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color:0x3a3c40, transparent:true, opacity:0.75})));
    // the wake: a fan of foam behind the transom, and a bow wave
    const wt = VEG.t.opWake || (VEG.t.opWake = canvasTex(128, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(w * 0.42, 0); c.lineTo(w * 0.58, 0); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.moveTo(w * 0.5, h * 0.1); c.lineTo(w * 0.85, h); c.lineTo(w * 0.15, h); c.fill();
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.5) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 3); } }));
    const wm = new THREE.MeshBasicMaterial({map:wt, transparent:true, depthWrite:false, opacity:0.5, fog:true}); const wk = new THREE.Mesh(new THREE.PlaneGeometry(7, 22), wm); wk.rotation.x = -Math.PI / 2; wk.rotation.z = Math.PI / 2; wk.position.set(-6 - 11, 0.06, 0); g.add(wk);
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5), wm); bw.rotation.x = -Math.PI / 2; bw.rotation.z = -Math.PI / 2; bw.position.set(4.6, 0.05, 0); g.add(bw);
    b.rotation.x = 0.08; b.position.y = -0.12; return g; }   // heeled to leeward (the sails' camber side)
  function containerTex() { return VEG.t.opBox || (VEG.t.opBox = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) { c.fillStyle = (x / 4) % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.0)'; c.fillRect(x, 3, 2, h - 6); }   // corrugation
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, w, 3); c.fillRect(0, h - 3, w, 3); c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h);   // the frame
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 18; i++) c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 8, 1); })); }
  function containerShip(p, x, z, ry) {   // a 190 m feeder container ship lying at anchor: bridge and funnel aft, a stacked deck of boxes, anchor chain down from the bow
    const g = new THREE.Group(); g.position.set(x, -4.25, z); g.rotation.y = ry; p.add(g); const L = 190, B = 14;
    const hullC = linC(0x1c2a3c), red = linC(0x8e2a22), white = linC(0xe8e4dc), deckC = linC(0x5a6a5a);
    const geo = hullGeo({L, nu:40, rake:6, sec:[4.5, 7], deck:deckC, b:u => B * (u < 0.12 ? 0.82 + 0.18 * u / 0.12 : u < 0.72 ? 1 : Math.pow(Math.max(0, Math.cos((u - 0.72) / 0.28 * Math.PI / 2)), 0.55)),
      h:u => 11 + 3.5 * Math.pow(Math.max(0, (u - 0.82) / 0.18), 2) + 1.2 * Math.pow(Math.max(0, (0.06 - u) / 0.06), 2), d:u => 9 * Math.min(1, (1 - u) * 8),
      paint:(y, u, h) => y < 1.2 ? red : y > h - 0.5 ? white : hullC});
    const hm = new THREE.Mesh(geo, stdMat({vertexColors:true, roughness:0.6})); g.add(hm);
    // the boxes: 40 ft units, eight across, stacked unevenly bay by bay (some bays half loaded), one instanced draw
    const pal = [0x2a5a9a, 0xb8352a, 0x2f6a4a, 0xd8d2c4, 0x8a8a8e, 0xd9822b, 0x1f3f6a, 0x6a2a3a, 0xc9b23a, 0x3c8a8a];
    const slots = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let bay = 0; bay < 11; bay++) { const bx = -38 + bay * 12.8; const tiers0 = 3 + Math.floor(rnd() * 4); for (let r = 0; r < 8; r++) { const tiers = Math.max(1, tiers0 - (r === 0 || r === 7 ? 1 : 0) - (rnd() < 0.25 ? 1 : 0)); for (let t = 0; t < tiers; t++) slots.push([bx, 11 + 1.3 + t * 2.6, (r - 3.5) * 2.55]); } }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(12.2, 2.55, 2.44), stdMat({map:containerTex(), roughness:0.75}), slots.length), mt = new THREE.Matrix4(), cc = new THREE.Color();
    slots.forEach((s2, i) => { mt.makeTranslation(s2[0], s2[1], s2[2]); im.setMatrixAt(i, mt); cc.setHex(pal[Math.floor(rnd() * pal.length)]).convertSRGBToLinear(); im.setColorAt(i, cc); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; g.add(im);
    // hatch-cover lashing bridges between bays, the forecastle and its breakwater
    const steel = stdMat({color:0x3a4a4a, roughness:0.7}); for (let bay = 0; bay <= 11; bay++) { const lb = mesh(CG.box, steel, g, -44.4 + bay * 12.8, 13.5, 0); lb.scale.set(0.4, 5, 2 * B - 3); }
    const bwk = mesh(CG.box, stdMat({color:0xd8d4cc, roughness:0.6}), g, 80, 15.5, 0); bwk.scale.set(1.2, 3, 2 * B - 6); bwk.rotation.y = 0.0;
    // the accommodation block: five decks with window rows, the bridge with wings, mast and radar, the funnel with its company band
    const blkT = VEG.t.opBlk || (VEG.t.opBlk = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ece8e0'; c.fillRect(0, 0, w, h); for (let f = 0; f < 5; f++) for (let i = 0; i < 12; i++) { c.fillStyle = f === 0 ? '#1a2a36' : '#2a3640'; c.fillRect(8 + i * 20.5, 18 + f * 50, f === 0 ? 19 : 12, f === 0 ? 22 : 14); } c.fillStyle = 'rgba(0,0,0,.12)'; for (let f = 1; f < 5; f++) c.fillRect(0, f * 50 - 4, w, 3); }));
    const blk = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 22), stdMat({map:blkT, roughness:0.6})); blk.position.set(-62, 11 + 7.5, 0); g.add(blk);
    const wing = mesh(CG.box, stdMat({color:0xece8e0, roughness:0.6}), g, -56, 25.2, 0); wing.scale.set(5, 1.2, 2 * B + 1);
    const top = mesh(CG.box, stdMat({color:0xece8e0, roughness:0.6}), g, -62, 26.4, 0); top.scale.set(17, 0.6, 23);
    const mst = mesh(CG.box, stdMat({color:0xd8d4cc}), g, -62, 31, 0); mst.scale.set(1, 9, 1); const rad = mesh(CG.box, stdMat({color:0x2a2a2a}), g, -62, 33.5, 0); rad.scale.set(0.4, 0.4, 5);
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 10, 14), stdMat({color:0x22262c, roughness:0.5})); fun.position.set(-74, 22, 0); fun.scale.set(1.3, 1, 0.8); g.add(fun);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.32, 3.42, 2.2, 14), stdMat({color:0xc9532a, roughness:0.6})); band.position.set(-74, 24, 0); band.scale.set(1.3, 1, 0.8); g.add(band);
    const fore = mesh(CG.box, stdMat({color:0xd8d4cc}), g, 88, 20, 0); fore.scale.set(0.5, 7, 0.5);   // foremast
    g.userData.lights = [glowS('rgba(255,240,210,1)', 3.5, g, 88, 24, 0), glowS('rgba(255,240,210,1)', 3.5, g, -62, 36, 0), glowS('rgba(255,90,70,1)', 2.2, g, -56, 26, -B - 0.5), glowS('rgba(90,255,140,1)', 2.2, g, -56, 26, B + 0.5)];   // anchor and steaming lights, port red, starboard green
    const ch = new THREE.BufferGeometry(); ch.setAttribute('position', new THREE.Float32BufferAttribute([92, 12, 6, 98, 0, 9], 3)); g.add(new THREE.LineSegments(ch, new THREE.LineBasicMaterial({color:0x1a1a1a})));   // the anchor chain
    return g; }
  function buildTerrace() {
    const s = new THREE.Scene(); const st = {scene:s, chars:{}, upd:[], walkers:[], bakeList:[]};
    const sunDir = V(0.36, 0.05, -1).normalize();
    const dusk = duskSky(s, sunDir); st.upd.push((dt, t) => { dusk.uniforms.t.value = t; }); s.fog = new THREE.Fog(lin(0xb8705c), 420, 1900); st.sun = sunDir.clone().multiplyScalar(1300);
    const sunG = glowS('rgba(255,240,200,1)', 70, s, 0, 0, 0); sunG.position.copy(sunDir).multiplyScalar(1300); sunG.material.fog = false;
    const halo = glowS('rgba(255,140,60,.10)', 380, s, 0, 0, 0); halo.position.copy(sunDir).multiplyScalar(1320); halo.material.fog = false;
    s.add(new THREE.HemisphereLight(lin(0xb4b8e8), lin(0x5c4a48), 0.4));   // the shade is cool: the light of the evening sky
    const sun = new THREE.DirectionalLight(lin(0xff9448), 1.45); sun.position.copy(sunDir).multiplyScalar(70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-16, right:16, top:13, bottom:-13, near:1, far:170}); sun.shadow.radius = 2.4; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(lin(0xffefe4), 0.78); fill.position.set(-2, 4, 9); s.add(fill);
    const rim = new THREE.DirectionalLight(lin(0xff8a5a), 0.6); rim.position.set(6, 2, -8); s.add(rim);
    // ocean, beach, promenade
    const sea = AQUA.beach({at:[0, -47], out:[0, -1], y0:0.02, y1:-4.2, amp:0.85, len:3400, far:1400, sky:{top:{value:new THREE.Color(0.11, 0.10, 0.22)}, bot:{value:new THREE.Color(0.52, 0.25, 0.16)}}, sun:sunDir, sunC:new THREE.Color(1.7, 0.80, 0.30), clouds:0.55,
      bed:[0.34, 0.215, 0.13], s1:[0.050, 0.105, 0.120], s2:[0.018, 0.046, 0.080], s3:[0.010, 0.026, 0.060], glow:[0.26, 0.19, 0.09], foam:[0.74, 0.54, 0.45],
      ground:'float ground(vec3 w){float x=w.x,z=w.z,d=-11.-z;float dn=d<14.?.22*pow(max(0.,1.-d/14.),2.)*(.6+.4*sin(x*.09+1.3)*sin(x*.031)):0.;return -4.1-d*.0046+dn+.016*sin(x*.13+.5)+.01*sin(x*.41+z*.2)-max(0.,d-37.)*.045;}'}); s.add(sea); st.sea = sea;
    st.upd.push((dt) => { sea.userData.un.uTime.value += dt; });
    // the beach: sand that slopes down under the sea (the waterline is wherever the two cross), dunes against the promenade wall, wind ripples,
    // wet sand that shines, the swash running up and back, breakers rolling in, footprints, granite boulders, kelp, shells, the lifeguards' flags
    const BH = (x, z) => { const d = -11 - z; return -4.1 - d * 0.0046 + (d < 14 ? 0.22 * Math.pow(1 - d / 14, 2) * (0.6 + 0.4 * Math.sin(x * 0.09 + 1.3) * Math.sin(x * 0.031)) : 0) + 0.016 * Math.sin(x * 0.13 + 0.5) + 0.01 * Math.sin(x * 0.41 + z * 0.2) + 0.004 * Math.sin(x * 1.7 + z * 2.3) - Math.max(0, d - 37) * 0.045; };
    st.BH = BH;
    { const sandT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e4c69e'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() < 0.5 ? '190,150,110' : '250,232,205'},.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let i = 0; i < 26000; i++) { const k = Math.random(); g.fillStyle = k < 0.05 ? 'rgba(70,60,55,.55)' : k < 0.12 ? 'rgba(200,120,90,.35)' : k < 0.55 ? 'rgba(255,248,232,.35)' : 'rgba(150,115,80,.28)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + (k < 0.12 ? 1 : 0), 1); } });
      sandT.repeat.set(70, 7);
      const ripT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = -10; y < h + 10; y += 13) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= w; x += 8) { const yy = y + Math.sin(x * 0.049 + y) * 4 + Math.sin(x * 0.123) * 2; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
          g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 8) { const yy = y + 5 + Math.sin(x * 0.049 + y) * 4 + Math.sin(x * 0.123) * 2; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } grain(g, w, h, 0.2, 2); });
      ripT.repeat.set(110, 10);
      const sg = new THREE.PlaneGeometry(520, 52, 260, 78); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position, col = [], wet = [];
      for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i) - 37, y = BH(x, z); sp.setXYZ(i, x, y, z); const w = clampc((-4.2 - y) / 0.035, 0, 1), dw = clampc((-4.165 - y) / 0.04, 0, 1) * 0.35, k = 1 - w * 0.36 - dw * 0.1;
        col.push(k * (1 - w * 0.04), k * (1 - w * 0.06), k * (1 - w * 0.07)); wet.push(w); }
      sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sg.setAttribute('wet', new THREE.Float32BufferAttribute(wet, 1)); sg.computeVertexNormals();
      const sm = envd(stdMat({map:sandT, bumpMap:ripT, bumpScale:0.012, roughness:0.96, vertexColors:true}), 0.9);
      sm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet; varying float vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet = wet;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWet;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, vWet);'); };
      sm.customProgramCacheKey = () => 'opSand';
      const sand = new THREE.Mesh(sg, sm); sand.receiveShadow = true; s.add(sand); }
    // footprints: two people walked down to the water and along it
    { const fpT = canvasTex(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(32, 40, 2, 32, 40, 26); gr.addColorStop(0, 'rgba(120,90,60,.55)'); gr.addColorStop(0.7, 'rgba(140,105,70,.35)'); gr.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 40, 22, 30, 0, 0, 7); g.fill();
        const g2 = g.createRadialGradient(32, 100, 2, 32, 100, 18); g2.addColorStop(0, 'rgba(120,90,60,.55)'); g2.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = g2; g.beginPath(); g.ellipse(32, 100, 16, 20, 0, 0, 7); g.fill(); });
      const fm = new THREE.MeshStandardMaterial({map:fpT, transparent:true, depthWrite:false, roughness:1, polygonOffset:true, polygonOffsetFactor:-2}); fpT.encoding = THREE.sRGBEncoding; const fg = new THREE.PlaneGeometry(0.13, 0.28); fg.rotateX(-Math.PI / 2);
      const prints = [], o3 = new THREE.Object3D(); const trail = (x0, z0, ang, n, curl) => { let x = x0, z = z0, a = ang; for (let i = 0; i < n; i++) { a += curl + Math.sin(i * 0.3) * 0.02; x += Math.sin(a) * 0.36; z -= Math.cos(a) * 0.36; const sd = i % 2 ? 1 : -1, ox = Math.cos(a) * 0.11 * sd, oz = Math.sin(a) * 0.11 * sd;
        const y = BH(x + ox, z + oz); if (y < -4.215) continue; o3.position.set(x + ox, y + 0.004, z + oz); o3.rotation.set(0, -a, 0); o3.updateMatrix(); prints.push(o3.matrix.clone()); } };
      trail(-8, -14, 0.35, 70, -0.004); trail(-7.4, -14.2, 0.42, 66, -0.005); trail(18, -15, -0.2, 54, 0.006);
      const fpI = new THREE.InstancedMesh(fg, fm, prints.length); prints.forEach((m, i) => fpI.setMatrixAt(i, m)); fpI.renderOrder = 1; s.add(fpI); }
    // granite boulders, dark and weed-green where the sea reaches them
    const rockG = (seed, det) => { const g = new THREE.IcosahedronGeometry(1, det || 3), p = g.attributes.position, v = V(0, 0, 0), col = [];
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.22 * Math.sin(v.x * 2.1 + seed) * Math.sin(v.y * 1.7 + seed * 2) + 0.12 * Math.sin(v.z * 4.3 + v.x * 3.1 + seed * 3) + 0.05 * Math.sin(v.x * 9 + v.y * 11 + seed); v.multiplyScalar(n); v.y = v.y < -0.2 ? -0.2 + (v.y + 0.2) * 0.3 : v.y; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
    const rockM = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.82, metalness:0.0}); const rocks = [], rockGrp = new THREE.Group(); s.add(rockGrp); st.bakeList.push(rockGrp);
    const rock = (x, z, r, seed, sy) => { const g = rockG(seed), m = new THREE.Mesh(g, rockM), y0 = BH(x, z) - r * 0.12; m.scale.set(r, r * (sy || 0.62), r * 0.85); m.rotation.y = seed; m.position.set(x, y0, z); m.castShadow = m.receiveShadow = true; rockGrp.add(m); rocks.push(m);
      m.updateMatrixWorld(true); const p = g.attributes.position, col = [], w = V(0, 0, 0); for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const sp = (Math.sin(w.x * 37 + w.z * 21) * Math.sin(w.y * 43) + 1) * 0.5, base = 0.42 + sp * 0.14 + (Math.random() - 0.5) * 0.08;
        const hgt = w.y - (-4.25), wetk = clampc(1 - hgt / 0.5, 0, 1), weed = clampc(1 - Math.abs(hgt - 0.08) / 0.16, 0, 1) * (z < -40 ? 1 : 0.2);
        let r0 = base * 0.92, g0 = base * 0.86, b0 = base * 0.8; r0 *= 1 - wetk * 0.5; g0 *= 1 - wetk * 0.45; b0 *= 1 - wetk * 0.42; r0 += (0.12 - r0) * weed * 0.7; g0 += (0.2 - g0) * weed * 0.7; b0 += (0.08 - b0) * weed * 0.7; const c = new THREE.Color(r0, g0, b0).convertSRGBToLinear(); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return m; };
    for (const [cx, cz, n, rr] of [[-27, -41, 7, 1.6], [-34, -46, 5, 2.2], [33, -43, 8, 1.8], [44, -49, 5, 2.6], [58, -40, 4, 1.4], [-60, -44, 6, 2.4], [-12, -52, 3, 1.1], [80, -47, 6, 2.2], [-90, -42, 5, 2.0]]) for (let i = 0; i < n; i++) { const a = i * 2.4 + cx, d = Math.sqrt(i / n) * rr * 2.2; rock(cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.7, rr * (0.35 + Math.random() * 0.75), cx + i * 1.7, 0.5 + Math.random() * 0.35); }
    // washed-up kelp (sea bamboo: a long stipe, a bulb, a tangle of fronds) and shells along the high-water line
    { const km = MT(0x4a3a16, {roughness:0.45}), kf = stdMat({color:0x5a4a1a, roughness:0.5, side:THREE.DoubleSide}), kg = new THREE.Group(); s.add(kg); st.bakeList.push(kg);
      for (let i = 0; i < 9; i++) { const x0 = -40 + i * 10 + Math.random() * 6, z0 = -36.5 - Math.random() * 3, pts = []; let a = Math.random() * 6, x = x0, z = z0; for (let k = 0; k < 9; k++) { pts.push(V(x, BH(x, z) + 0.03, z)); a += (Math.random() - 0.5) * 0.7; x += Math.cos(a) * 0.4; z += Math.sin(a) * 0.4; }
        const st0 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 6), km); st0.castShadow = true; kg.add(st0); const e = pts[pts.length - 1]; mesh(CG.sph, km, kg, e.x, e.y + 0.03, e.z).scale.set(0.09, 0.06, 0.09);
        for (let f = 0; f < 4; f++) { const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.9), kf); fr.rotation.set(-Math.PI / 2, 0, a + (f - 1.5) * 0.4); fr.position.set(e.x + Math.cos(a + (f - 1.5) * 0.4) * 0.45, e.y + 0.01 + f * 0.003, e.z + Math.sin(a + (f - 1.5) * 0.4) * 0.45); kg.add(fr); } }
      const shG = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), shells = new THREE.InstancedMesh(shG, stdMat({color:0xffffff, roughness:0.5}), 140), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), ps = V(0, 0, 0), cc = new THREE.Color();
      for (let i = 0; i < 140; i++) { const x = -45 + Math.random() * 100, z = -34 - Math.random() * 6; ps.set(x, BH(x, z) + 0.003, z); q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.4, Math.random() * 6, (Math.random() - 0.5) * 0.4)); const r = 0.02 + Math.random() * 0.03; sc.set(r, r * 0.4, r * 0.8); mt.compose(ps, q, sc); shells.setMatrixAt(i, mt);
        shells.setColorAt(i, cc.set([0xf6efe4, 0xf2d6c8, 0xe8e0d0, 0x3a3a4a, 0xd8c0a0][i % 5]).convertSRGBToLinear()); } s.add(shells); }
    // the lifeguards: red-and-yellow flags marking the bathing area, a tall chair; a towel, a closed umbrella and a sandcastle someone left behind
    { const pole = MT(0xdedad2, {roughness:0.5}), flagM = stdMat({map:canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8201a'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f6d21a'; g.fillRect(0, h / 2, w, h / 2); }), roughness:0.8, side:THREE.DoubleSide});
      st.flags = []; for (const x of [6, 30]) { const z = -36, y = BH(x, z); mesh(CG.cyl, pole, s, x, y + 1.5, z).scale.set(0.035, 3, 0.035); const fg = new THREE.PlaneGeometry(0.9, 0.6, 8, 1); fg.translate(0.45, 0, 0); const f = new THREE.Mesh(fg, flagM); f.position.set(x, y + 2.68, z); s.add(f); st.flags.push(f); }
      st.upd.push((dt, t) => st.flags.forEach((f, k) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 6 - t * 7 + k) * 0.06 * x); } p.needsUpdate = true; }));
      const lc = new THREE.Group(); lc.position.set(17, BH(17, -30), -30); lc.rotation.y = 0.15; s.add(lc); st.bakeList.push(lc); const wd = MT(0xf2f0ea, {roughness:0.6});
      for (const [lx, lz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) { const l = mesh(CG.box, wd, lc, lx * 0.85, 1.0, lz * 0.85); l.scale.set(0.09, 2.1, 0.09); l.rotation.set(lz * 0.12, 0, -lx * 0.12); }
      mesh(CG.box, wd, lc, 0, 2.05, 0).scale.set(1.2, 0.08, 0.9); mesh(CG.box, MT(0xe8201a, {roughness:0.6}), lc, 0, 2.55, 0.42).scale.set(1.2, 0.9, 0.06); for (let k = 0; k < 4; k++) mesh(CG.box, wd, lc, 0, 0.35 + k * 0.42, -0.52).scale.set(1.0, 0.06, 0.06);
      const umb = mesh(CG.cone, MT(0x1d6a8a, {roughness:0.7}), s, -14, BH(-14, -27) + 1.45, -27); umb.scale.set(0.14, 1.3, 0.14); umb.rotation.z = 0.08; mesh(CG.cyl, pole, s, -14.05, BH(-14, -27) + 1.0, -27).scale.set(0.02, 2.2, 0.02);
      const tw = mesh(CG.box, stdMat({map:canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = ['#f2b632', '#1d6a8a', '#f6efe2', '#c8402a'][(y / 16) % 4]; g.fillRect(0, y, w, 16); } }), roughness:1}), s, -13.2, BH(-13.2, -28.2) + 0.012, -28.2); tw.scale.set(0.8, 0.01, 1.7); tw.rotation.y = 0.3;
      const sc = new THREE.Group(); sc.position.set(2.5, BH(2.5, -35.5), -35.5); s.add(sc); st.bakeList.push(sc); const sdM = MT(0xc8a478, {roughness:1}); mesh(CG.cyl, sdM, sc, 0, 0.12, 0).scale.set(0.45, 0.24, 0.45);
      for (const [x, z] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) { mesh(CG.cyl, sdM, sc, x, 0.38, z).scale.set(0.13, 0.32, 0.13); mesh(CG.cone, sdM, sc, x, 0.62, z).scale.set(0.14, 0.18, 0.14); } mesh(CG.cyl, sdM, sc, 0, 0.42, 0).scale.set(0.2, 0.36, 0.2); }
    // out at sea: three yachts heading home under sail, a container ship waiting at anchor on the horizon
    { st.yachts = [sailboat(s, -130, -380, 1.0, 0.3, 0xf4f2ee), sailboat(s, 210, -620, 1.15, -0.4, 0xf2efe6), sailboat(s, 60, -900, 1.25, 2.8, 0x2a3a52)];
      st.upd.push((dt, t) => st.yachts.forEach((y, i) => { y.position.y = -4.25 + Math.sin(t * 0.9 + i * 2) * 0.12; const b = y.userData.body; b.rotation.x = 0.08 + Math.sin(t * 0.7 + i) * 0.03; b.rotation.z = Math.sin(t * 0.55 + i * 1.3) * 0.02; y.translateX(dt * 1.1); }));
      containerShip(s, -420, -1150, 0.12); }
    const promT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a8a196'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } noiseOverlay(g, w, h, 0.06, 2); }); promT.repeat.set(80, 1.2);
    const prom = new THREE.Mesh(new THREE.PlaneGeometry(500, 7), stdMat({map:promT, roughness:0.95})); prom.rotation.x = -Math.PI / 2; prom.position.set(0, -4.08, -7.5); prom.receiveShadow = true; s.add(prom);
    mesh(CG.box, MT(0xd8d2c4), s, 0, -3.85, -11.05).scale.set(500, 0.5, 0.35);
    for (let x = -90; x <= 90; x += 11) { if (Math.abs(x) < 9) continue; const pm = VEG.palm({h:7 + Math.abs(Math.sin(x * 1.7)) * 2.5}); pm.position.set(x + Math.sin(x) * 1.2, -4.08, -9.6); pm.rotation.y = x; s.add(pm); }
    for (let x = -85; x <= 85; x += 14) if (Math.abs(x) > 9) lampPost(s, x, -4.08, -5.0);   // none right under the terrace, where its head would show at deck level
    // behind the city: Table Mountain's flat top with its cloud "tablecloth", Devil's Peak, Lion's Head, the Twelve Apostles
    range(s, [[-1300, 0], [-900, 40], [-700, 120], [-560, 170], [-470, 120], [-400, 60], [-300, 150], [-240, 260], [-200, 318], [-160, 330], [250, 336], [320, 330], [370, 360], [420, 420], [470, 330], [560, 250], [700, 300], [800, 260], [900, 320], [1000, 280], [1100, 300], [1300, 160]], -1300, 1300, 760, 500, {lo:0x4f5a3e, mid:0x8c7477, hi:0xd29c8c, cliff:0.1});
    range(s, [[-900, 0], [-760, 60], [-690, 150], [-655, 240], [-630, 262], [-600, 240], [-560, 140], [-480, 40], [-400, 0]], -900, -400, 560, 220, {lo:0x50603f, mid:0x8a7272, hi:0xcf9686, cliff:0.35, back:0.7});
    clouds(s, [[-80, 345, 770, 220, 28, 0.9], [120, 350, 780, 260, 26, 0.9], [300, 345, 790, 160, 24, 0.85], [20, 335, 820, 300, 22, 0.8]], 0xffe8dc, 0xffb6a0);
    { const gt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a5248'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(52,60,34,.6)', 'rgba(120,100,78,.5)', 'rgba(70,70,72,.6)'][i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 26, 5 + Math.random() * 18); } grain(g, w, h, 0.1, 2); }); gt.repeat.set(26, 8);
      const gg = new THREE.PlaneGeometry(2600, 800, 60, 40); gg.rotateX(-Math.PI / 2); { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + 400; p.setY(i, Math.pow(Math.max(0, z - 60) / 740, 1.7) * 96 + (z > 40 ? VN.fbm(p.getX(i) * 0.006, z * 0.008, 3) * 7 : 0)); } gg.computeVertexNormals(); }
      const gr0 = new THREE.Mesh(gg, stdMat({map:gt, roughness:1})); gr0.position.set(0, -4.14, 396); gr0.receiveShadow = false; s.add(gr0); const hgt = (x, z) => -4.14 + Math.pow(Math.max(0, z - 64) / 740, 1.7) * 96;
      const ft = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8a694'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y * 32 + 29, w, 3); for (let x = 0; x < 8; x++) { const lit = Math.random() < 0.3; g.fillStyle = lit ? '#ffd48a' : ['#7a6c70', '#84747a', '#6c6470'][(x + y) % 3]; g.fillRect(x * 32 + 8, y * 32 + 8, 16, 17); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * 32 + 8, y * 32 + 25, 16, 2); } } }), em = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const src = ft.image.getContext('2d').getImageData(0, 0, w, h).data; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = ((y * 32 + 14) * w + x * 32 + 14) * 4; if (src[i] > 240) { g.fillStyle = '#ffb860'; g.fillRect(x * 32 + 8, y * 32 + 8, 16, 17); } } });
      const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0); { const uv = bg.attributes.uv, nr = bg.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(nr.getY(i)) > 0.5) uv.setXY(i, 0.02, 0.02); }
      const N = 520, im = new THREE.InstancedMesh(bg, stdMat({map:ft, emissiveMap:em, emissive:0xffffff, emissiveIntensity:0.9, roughness:0.9}), N), o3 = new THREE.Object3D(), cc = new THREE.Color(); for (let i = 0; i < N; i++) { const z = 24 + Math.pow(Math.random(), 1.4) * 470, x = (Math.random() - 0.5) * (420 + z * 3.2), tall = Math.random() < 0.08 && z > 110 && z < 330; o3.position.set(x, hgt(x, z) - 1, z); o3.rotation.y = (Math.random() - 0.5) * 0.2; o3.scale.set(11 + Math.random() * 12, tall ? 30 + Math.random() * 26 : 7 + Math.random() * 13, 11 + Math.random() * 9); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); im.setColorAt(i, cc.set([0xffffff, 0xf0d8c8, 0xe0d8e0, 0xf4e4c8, 0xd8c0b4][i % 5]).convertSRGBToLinear()); } im.frustumCulled = false; s.add(im);
      const tg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), stdMat({color:0x4a5a34, roughness:1}), 700); for (let i = 0; i < 700; i++) { const z = 18 + Math.pow(Math.random(), 1.2) * 560, x = (Math.random() - 0.5) * (400 + z * 3.4), r = 2.2 + Math.random() * 3.4; o3.position.set(x, hgt(x, z) + r * 0.7, z); o3.rotation.y = i; o3.scale.set(r, r * 0.85, r); o3.updateMatrix(); tg.setMatrixAt(i, o3.matrix); tg.setColorAt(i, cc.setScalar(0.7 + Math.random() * 0.6)); } tg.frustumCulled = false; s.add(tg); }
    st.bakeList.push(buildingRow(s, -14.4, -1, 0.5, 3, 7, 11), buildingRow(s, 9.2, 1, 2.5, 2, 6, 11));
    // the hostel: a deck one floor up, glass balustrade, the bar pavilion behind, the main building on the left
    const deckT = woodTex('#a7764a', '#4a2c16', 10); deckT.repeat.set(4, 3);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(16, 9.6), stdMat({map:deckT, roughness:0.75})); deck.rotation.x = -Math.PI / 2; deck.rotation.z = Math.PI / 2; deck.position.set(0, 0, 0.6); deck.receiveShadow = true; s.add(deck);
    const podT = plaster('#ece4d6'); podT.repeat.set(4, 1); mesh(CG.box, stdMat({map:podT, roughness:0.9}), s, 0, -2.14, 0.6).scale.set(16, 4.22, 9.6);
    const steel = MT(0x33373c, {roughness:0.35, metalness:0.7});
    for (let x = -7.5; x < 7.6; x += 1.5) { mesh(CG.box, GLASSM(), s, x + 0.75, 0.55, -4.1).scale.set(1.46, 1.0, 0.02); mesh(CG.box, steel, s, x, 0.55, -4.1).scale.set(0.05, 1.1, 0.05); }
    mesh(CG.box, stdMat({map:woodTex('#7a4e2c', '#3a2414', 3), roughness:0.5}), s, 0, 1.1, -4.1).scale.set(15.3, 0.06, 0.16);
    const trim = MT(0x2c5f8a, {roughness:0.5});
    const bar = new THREE.Group(); s.add(bar); bar.position.set(1, 0, 5.3);
    const wallT = plaster('#c2a488', 0.07); wallT.repeat.set(3, 1); mesh(CG.box, stdMat({map:wallT, roughness:0.9}), bar, 0, 1.75, 0.25).scale.set(9.2, 3.5, 0.5);
    [-3.2, -1.1, 1.1, 3.2].forEach((x, wi) => { const wq = new THREE.Mesh(atlasPlane(4, 2, [0, 2, 1, 2][wi]), bldMats().win); wq.scale.set(1.45, 1.55, 1); wq.position.set(x, 1.8, -0.01); wq.rotation.y = Math.PI; bar.add(wq);
      mesh(CG.box, trim, bar, x, 2.62, -0.06).scale.set(1.62, 0.08, 0.1); mesh(CG.box, trim, bar, x, 0.98, -0.06).scale.set(1.62, 0.08, 0.1); for (const sx of [-0.76, 0.76]) mesh(CG.box, trim, bar, x + sx, 1.8, -0.06).scale.set(0.08, 1.72, 0.1); mesh(CG.box, trim, bar, x, 1.8, -0.06).scale.set(0.04, 1.55, 0.06); });
    mesh(CG.box, MT(0xe7dccb), bar, 0, 3.55, -0.2).scale.set(9.6, 0.16, 1.1);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.66), new THREE.MeshBasicMaterial({map:canvasTex(720, 132, (g, w, h) => { g.fillStyle = '#183f5e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd88a'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffe6b0'; g.font = '700 58px Oswald, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEA VIEW HOSTEL · BAR', w / 2, h / 2 + 2); })}));
    sign.position.set(0, 3.05, -0.08); sign.rotation.y = Math.PI; bar.add(sign); glowS('rgba(255,210,140,.35)', 5, bar, 0, 3.05, -0.4);
    const ctr = new THREE.Group(); ctr.position.set(-3.1, 0, -1.05); bar.add(ctr); mesh(CG.box, stdMat({map:woodTex('#6e4426', '#2e1a0c', 6), roughness:0.55}), ctr, 0, 0.55, 0).scale.set(2.8, 1.1, 0.62); mesh(CG.box, MT(0x1d1f22, {roughness:0.25, metalness:0.3}), ctr, 0, 1.13, 0).scale.set(2.95, 0.06, 0.74);
    mesh(CG.box, stdMat({color:0xffe0b0, emissive:0xffb060, emissiveIntensity:0.9}), ctr, 0, 1.75, 0.6).scale.set(2.6, 0.7, 0.04);
    BACKBAR.forEach((o, i) => { const b = bottle(o.g, 0, o); b.position.set(-1.18 + i * 0.215, 1.452, 0.5); b.rotation.y = Math.PI; b.scale.setScalar(1.08); ctr.add(b); });
    { const sh = MT(0x3a2414, {roughness:0.5}); mesh(CG.box, sh, ctr, 0, 1.44, 0.52).scale.set(2.7, 0.03, 0.2); mesh(CG.box, sh, ctr, 0, 2.18, 0.52).scale.set(2.7, 0.03, 0.2);
      for (let i = 0; i < 9; i++) { const gl = i % 3 === 2 ? tumbler(0xffffff) : wineGlass(0xffffff, 0); gl.traverse(o => { if (o.material && o.material.opacity > 0.7 && o.material !== CRYSTAL()) o.visible = false; }); gl.position.set(-1.1 + i * 0.27, 2.195, 0.5); ctr.add(gl); }
      for (const [x, c] of [[-0.35, 0xd8a020], [0.35, 0x3a1a10]]) { const tp = new THREE.Group(); tp.position.set(x, 1.16, -0.12); ctr.add(tp); const cm = envd(stdMat({color:0xd8dde2, roughness:0.14, metalness:0.95}), 1.2);
        mesh(CG.cyl, cm, tp, 0, 0.17, 0).scale.set(0.022, 0.34, 0.022); const sp = mesh(CG.cyl, cm, tp, 0, 0.3, 0.05); sp.scale.set(0.011, 0.1, 0.011); sp.rotation.x = 1.2; const hd = mesh(CG.cyl, MT(c, {roughness:0.4}), tp, 0, 0.44, 0); hd.scale.set(0.016, 0.16, 0.016); }
      const drip = mesh(CG.box, envd(stdMat({color:0x9aa0a8, roughness:0.3, metalness:0.9}), 1), ctr, 0, 1.165, -0.2); drip.scale.set(1.0, 0.012, 0.14);
      const shaker = lathe([[0, 0], [0.034, 0], [0.04, 0.12], [0.03, 0.15], [0.016, 0.17], [0.017, 0.2], [0, 0.2]], 24, envd(stdMat({color:0xd8dde2, roughness:0.12, metalness:0.95}), 1.2), ctr); shaker.position.set(0.95, 1.16, -0.18);
      for (let i = 0; i < 4; i++) { const lm = mesh(CG.sph, MT([0x6aa82a, 0xf2c632][i % 2], {roughness:0.5}), ctr, -1.05 + i * 0.07, 1.19, -0.22); lm.scale.set(0.03, 0.026, 0.026); } }
    for (const x of [-0.9, 0, 0.9]) stool(ctr, x, -0.7);
    mesh(CG.cyl, MT(0xd8dde2, {roughness:0.2, metalness:0.9}), ctr, 0.7, 1.32, 0.1).scale.set(0.03, 0.34, 0.03);
    chalkboard(s, 4.7, 4.65, Math.PI + 0.12, ['BRAAI NIGHT', 'Boerewors & pap', 'Lamb chops · Mielies', 'Bobotie · Yellow rice', 'Chakalaka · Malva', 'Rooibos iced tea']);
    surfboard(s, 6.5, 4.85, 0.25, '#f6efe2', '#1d6a8a'); surfboard(s, 7.0, 4.75, -0.1, '#f2b632', '#c8402a');
    // the hostel: a coral L round the deck — the tall wing on the left with the reception on the promenade, the rooms over the bar behind
    const left = new THREE.Group(); s.add(left);
    { const HC = '#e8876a', M = bldMats();
      aptBlock(left, {x:-11.25, z:-5, w:6.3, d:21, floors:4, col:HC, style:1, shop:14, awning:1, sides:{l:true}, shutter:0x1d6a8a, seed:7});
      // the deck side of the wing: a glazed door from the deck, windows and Juliet balconies on the floors above
      const ds = new THREE.Group(); ds.position.set(-8.1, 0.1, 0); left.add(ds); const pl = (i, z, y, w, h) => { const q = new THREE.Mesh(atlasPlane(4, 2, i), M.win); q.scale.set(w, h, 1); q.position.set(0.012, y, z); q.rotation.y = Math.PI / 2; ds.add(q); };
      { const door = new THREE.Mesh(atlasPlane(4, 2, 1), M.win); door.scale.set(1.2, 2.3, 1); door.position.set(0.02, 1.15, -2.0); door.rotation.y = Math.PI / 2; ds.add(door); } for (const dz of [-0.62, 0.62]) mesh(CG.box, M.alu, ds, 0.05, 1.2, -2.0 + dz).scale.set(0.08, 2.42, 0.08); mesh(CG.box, M.alu, ds, 0.05, 2.38, -2.0).scale.set(0.08, 0.08, 1.32);
      { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), stdMat({map:canvasTex(300, 68, (c, w, h) => { c.fillStyle = '#183f5e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe6b0'; c.font = '700 30px Oswald, Arial Narrow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RECEPTION · DORMS', w / 2, h / 2 + 1); }), emissive:0xffffff, emissiveIntensity:0.3, roughness:0.6}));
        sg.rotation.y = Math.PI / 2; sg.position.set(0.03, 2.72, -2.0); ds.add(sg); }
      mesh(CG.box, M.trim, ds, 0.2, 2.62, -2.0).scale.set(0.45, 0.06, 1.6);
      for (let f = 1; f < 4; f++) for (let z = -3.6; z <= 14; z += 2.7) { if (z > 4.6 && f < 3) continue; const y = f * 3.1 + 1.55, lit = Math.random() < 0.45; pl(lit ? (Math.random() * 4) | 0 : 4 + ((Math.random() * 4) | 0), z, y, 1.1, 1.7);
        mesh(CG.box, M.frame, ds, 0.05, y + 0.9, z).scale.set(0.1, 0.1, 1.3); mesh(CG.box, M.trim, ds, 0.09, y - 0.9, z).scale.set(0.2, 0.08, 1.4); if (f === 1 || Math.random() < 0.35) { const rp = new THREE.Mesh(railPlane(1.3), M.rail); rp.scale.y = 0.85; rp.position.set(0.12, y - 0.42, z); rp.rotation.y = Math.PI / 2; ds.add(rp); } }
      // the blade sign at the sea-front corner, ringed with bulbs
      const bl = new THREE.Group(); bl.position.set(-7.5, 7.4, -4.55); left.add(bl); mesh(CG.box, MT(0x183f5e, {roughness:0.5}), bl, 0, 0, 0).scale.set(1.1, 6.2, 0.16); mesh(CG.box, M.steel, bl, -0.45, 2.6, 0).scale.set(0.5, 0.06, 0.06); mesh(CG.box, M.steel, bl, -0.45, -2.6, 0).scale.set(0.5, 0.06, 0.06);
      const bt = canvasTex(160, 900, (c, w, h) => { c.fillStyle = '#183f5e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe6b0'; c.font = '700 112px Oswald, Arial Narrow, sans-serif'; c.textAlign = 'center'; 'HOSTEL'.split('').forEach((ch, i) => c.fillText(ch, w / 2, 150 + i * 132)); c.font = '700 22px Oswald, sans-serif'; c.fillText('SEA VIEW', w / 2, 46);
        for (let y = 14; y < h; y += 36) for (const x of [12, w - 12]) { c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } });
      for (const sd of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 6.0), new THREE.MeshBasicMaterial({map:bt})); q.position.set(0, 0, sd * 0.085); q.rotation.y = sd < 0 ? Math.PI : 0; bl.add(q); }
      glowS('rgba(255,210,140,.35)', 3.2, bl, 0, 0, -0.5);
      // the rooms over the bar: two floors of balconies with towels and plants, walls with windows and doors at deck level either side of the bar
      aptBlock(left, {x:0.55, z:5.8, w:17.3, d:10, floors:2, col:HC, style:0, y0:3.62, noGround:true, sides:{r:false}, seed:11});
      for (const [x0, x1] of [[-8.1, -3.6], [5.6, 9.2]]) { const w = x1 - x0, cx = (x0 + x1) / 2, fw = mesh(CG.box, wallMat(HC), left, cx, 1.81, 5.8 + 5); fw.scale.set(w, 3.62, 10); fw.receiveShadow = true;
        const n = Math.max(1, Math.round(w / 2.2)); for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * w / n, q = new THREE.Mesh(atlasPlane(4, 2, k % 2 ? 4 + k % 4 : k % 4), M.win); q.scale.set(1.1, 2.2, 1); q.position.set(x, 1.3, 5.79); q.rotation.y = Math.PI; left.add(q);
          mesh(CG.box, M.frame, left, x, 2.45, 5.75).scale.set(1.3, 0.1, 0.1); mesh(CG.box, M.trim, left, x, 0.12, 5.72).scale.set(1.3, 0.08, 0.16); } }
      // the deck's street front: the hostel café, surf rental and bike hire under the deck edge
      const pf = new THREE.Group(); pf.position.set(0, -4.1, -4.21); left.add(pf); shopUnit(pf, -5.2, 4.6, 15, 0, 1); shopUnit(pf, 0, 4.4, 0, 0, 3); shopUnit(pf, 5.2, 4.6, 11, 0, 2);
      for (const x of [-7.75, -2.6, 2.6, 7.75]) mesh(CG.box, M.trim, pf, x, 2.05, -0.1).scale.set(0.42, 4.1, 0.22); }
    // hostel life: a travellers' wall of postcards and polaroids around a world map, a lounge corner with bean bags on a woven rug, bunting, wall lamps, a brass foot rail
    { const wall = new THREE.Group(); wall.position.set(-8.08, 0, 1.6); wall.rotation.y = Math.PI / 2; s.add(wall); st.bakeList.push(wall);
      const mapT = canvasTex(1024, 640, (c, w, h) => { c.fillStyle = '#c89a5a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '90,55,20' : '240,210,160'},${Math.random() * 0.25})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
        c.fillStyle = '#f2ead8'; c.fillRect(170, 90, 520, 300); c.fillStyle = '#9cc8d8'; c.fillRect(180, 100, 500, 280);
        c.fillStyle = '#e8dcb8'; const land = [[[300, 140], [360, 130], [380, 170], [350, 210], [330, 250], [310, 200], [280, 170]], [[340, 255], [372, 268], [370, 320], [352, 360], [340, 300]], [[430, 140], [470, 128], [520, 130], [600, 140], [640, 170], [600, 200], [540, 205], [500, 190], [470, 180]],
          [[440, 190], [490, 200], [500, 250], [480, 300], [460, 280], [440, 230]], [[600, 280], [640, 275], [650, 310], [610, 315]]];
        land.forEach(pl => { c.beginPath(); pl.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); c.strokeStyle = 'rgba(80,60,30,.5)'; c.lineWidth = 2; c.stroke(); });
        c.strokeStyle = '#c8402a'; c.lineWidth = 2; c.setLineDash([6, 5]); const pins = [[478, 292], [352, 300], [325, 190], [445, 150], [452, 145], [455, 152], [548, 205], [600, 170], [458, 147]]; pins.forEach(q => { c.beginPath(); c.moveTo(478, 292); c.quadraticCurveTo((478 + q[0]) / 2, Math.min(292, q[1]) - 40, q[0], q[1]); c.stroke(); }); c.setLineDash([]);
        pins.forEach(q => { c.fillStyle = '#c8202a'; c.beginPath(); c.arc(q[0], q[1], 5, 0, 7); c.fill(); });
        const cols = ['#ffe9a8', '#bfe3f2', '#f6c8d8', '#d8f0c8', '#fff6ea', '#ffd8b0'];
        for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * (w - 140), y = 20 + Math.random() * (h - 140); if (x > 150 && x < 690 && y > 70 && y < 390) continue; c.save(); c.translate(x + 50, y + 50); c.rotate((Math.random() - 0.5) * 0.4);
          if (i % 2) { c.fillStyle = '#fbfaf6'; c.fillRect(-46, -54, 92, 108); const sky = c.createLinearGradient(0, -46, 0, 30); sky.addColorStop(0, ['#f2a060', '#6ab0e0', '#e86a5a', '#4a90c8'][i % 4]); sky.addColorStop(1, ['#3a5a8a', '#f6e0b0', '#2a3a5a', '#b8e0f0'][i % 4]); c.fillStyle = sky; c.fillRect(-40, -48, 80, 78);
            c.fillStyle = 'rgba(30,30,40,.8)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-18 + k * 18, 22, 9, 0, 7); c.fill(); c.fillRect(-26 + k * 18, 22, 16, 10); } }
          else { c.fillStyle = cols[i % cols.length]; c.fillRect(-44, -36, 88, 72); c.strokeStyle = 'rgba(40,40,80,.55)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-34, -18 + k * 13); c.bezierCurveTo(-10, -22 + k * 13, 10, -14 + k * 13, 34 - (k % 2) * 16, -18 + k * 13); c.stroke(); } }
          c.fillStyle = ['#c8202a', '#1d63c8', '#f2b632'][i % 3]; c.beginPath(); c.arc(0, i % 2 ? -50 : -32, 5, 0, 7); c.fill(); c.restore(); }
        c.fillStyle = '#2a1a0e'; c.font = '700 44px "Comic Sans MS", cursive'; c.textAlign = 'center'; c.fillText('WHERE ARE YOU FROM?', 430, 450); });
      const board = mesh(CG.box, stdMat({map:mapT, roughness:0.9}), wall, 0, 1.75, 0.03); board.scale.set(3.2, 2.0, 0.04); mesh(CG.box, MT(0x5a3418, {roughness:0.6}), wall, 0, 1.75, 0.01).scale.set(3.32, 2.12, 0.03);
      const lampM = stdMat({color:0xffe0a8, emissive:0xffb060, emissiveIntensity:1.2}), brass = envd(stdMat({color:0xc89a4a, roughness:0.3, metalness:0.9}), 1);
      for (const x of [-1.9, 1.9]) { const lp = mesh(CG.sph, lampM, wall, x, 2.65, 0.2); lp.scale.set(0.1, 0.13, 0.1); mesh(CG.cyl, brass, wall, x, 2.52, 0.12).scale.set(0.03, 0.12, 0.03); glowS('rgba(255,190,110,.6)', 1.0, wall, x, 2.65, 0.25); } }
    { const lg = new THREE.Group(); lg.position.set(-6.0, 0, 2.6); s.add(lg); st.bakeList.push(lg);
      const rugT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c8a06a'; c.fillRect(0, 0, w, h); const band = ['#8a2a1a', '#f2e2c0', '#1d4a6a', '#e8902a', '#2a2a2a']; for (let y = 0; y < h; y += 16) { c.fillStyle = band[(y / 16) % band.length]; c.fillRect(0, y, w, 8);
          for (let x = 0; x < w; x += 16) { c.fillStyle = band[(y / 16 + 2) % band.length]; c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x + 8, y + 16); c.lineTo(x + 16, y + 8); c.fill(); } } grain(c, w, h, 0.18, 2); });
      const rug = mesh(CG.box, stdMat({map:rugT, roughness:1}), lg, 0, 0.006, 0); rug.scale.set(2.4, 0.012, 1.7);
      const bean = (x, z, col, ry) => { const b = mesh(CG.blob, stdMat({color:col, roughness:0.75}), lg, x, 0.26, z); b.scale.set(0.45, 0.3, 0.42); b.rotation.y = ry; const d = mesh(CG.sph, b.material, lg, x + Math.sin(ry) * 0.05, 0.36, z - Math.cos(ry) * 0.05); d.scale.set(0.3, 0.22, 0.3); return b; };
      bean(-0.7, 0.35, 0xc8402a, 0.3); bean(0.75, 0.4, 0x2a6a8a, -0.4); bean(0, -0.65, 0xe8b23a, 3.1);
      const pal = MT(0xb08458, {roughness:0.8}); for (const z of [-0.22, 0, 0.22]) mesh(CG.box, pal, lg, 0, 0.27, z).scale.set(0.8, 0.03, 0.18); for (const x of [-0.34, 0, 0.34]) mesh(CG.box, pal, lg, x, 0.14, 0).scale.set(0.1, 0.22, 0.62);
      lantern(lg, 0.15, 0.285, 0.05, true); const book = mesh(CG.box, MT(0x1d4a6a, {roughness:0.7}), lg, -0.18, 0.3, -0.05); book.scale.set(0.16, 0.03, 0.22); book.rotation.y = 0.3;
      const gtr = new THREE.Group(); gtr.position.set(-1.15, 0.02, -0.6); gtr.rotation.set(0, 0.6, -1.35); lg.add(gtr); mesh(CG.sph, MT(0x8a5a2a, {roughness:0.4}), gtr, 0, 0.2, 0).scale.set(0.17, 0.2, 0.05); mesh(CG.sph, gtr.children[0].material, gtr, 0, 0.42, 0).scale.set(0.13, 0.14, 0.05);
      { const hole = mesh(CG.cyl, MT(0x1a1a1a), gtr, 0, 0.3, 0.051); hole.scale.set(0.045, 0.002, 0.045); hole.rotation.x = Math.PI / 2; } mesh(CG.box, MT(0x3a2414, {roughness:0.5}), gtr, 0, 0.75, 0).scale.set(0.05, 0.5, 0.03); }
    { const bunt = new THREE.Group(); s.add(bunt); st.bakeList.push(bunt); const flags = ['#e8201a', '#f6d21a', '#1d63c8', '#2a9a4a', '#ffffff', '#e8701a', '#8a2a9a'], pts = [], N = 34, a = V(-7.6, 2.75, 4.95), b = V(7.6, 2.75, 4.95);
      for (let i = 0; i <= N; i++) { const f = i / N; pts.push(V(a.x + (b.x - a.x) * f, a.y - Math.sin(f * Math.PI) * 0.35, a.z)); if (i < N) { const tg = new THREE.Shape(); tg.moveTo(-0.11, 0); tg.lineTo(0.11, 0); tg.lineTo(0, -0.24); tg.lineTo(-0.11, 0);
          const pm = new THREE.Mesh(new THREE.ShapeGeometry(tg), FM('opFlag' + (i % flags.length), {color:flags[i % flags.length], roughness:0.8, side:THREE.DoubleSide})); pm.position.copy(pts[i]).lerp(V(a.x + (b.x - a.x) * (i + 1) / N, a.y - Math.sin((i + 1) / N * Math.PI) * 0.35, a.z), 0.5); pm.rotation.x = 0.1; bunt.add(pm); } }
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xf2efe6}))); }
    { const brass = envd(stdMat({color:0xc89a4a, roughness:0.28, metalness:0.9}), 1); const fr = mesh(CG.cyl, brass, ctr, 0, 0.22, -0.4); fr.scale.set(0.025, 2.7, 0.025); fr.rotation.z = Math.PI / 2;
      for (const x of [-1.2, 0, 1.2]) mesh(CG.cyl, brass, ctr, x, 0.13, -0.36).scale.set(0.015, 0.2, 0.015);
      for (const x of [-4.2, 4.2]) { const l = mesh(CG.sph, stdMat({color:0xffe0a8, emissive:0xffb060, emissiveIntensity:1.3}), bar, x, 2.45, -0.12); l.scale.set(0.12, 0.16, 0.08); glowS('rgba(255,190,110,.55)', 1.1, bar, x, 2.45, -0.3); } }
    // festoon lights over the terrace
    const bulbM = new THREE.MeshBasicMaterial({color:lin(0xffc46a).multiplyScalar(3.2)}), sockM = MT(0x1c1a18, {roughness:0.6}), wire = new THREE.LineBasicMaterial({color:0x1a1a1a});
    const poles = [[-7.6, -3.95], [7.6, -3.95], [-7.6, 4.95], [7.6, 4.95]]; poles.forEach(([x, z]) => mesh(CG.cyl, steel, s, x, 1.65, z).scale.set(0.05, 3.3, 0.05));
    const strand = (a, b, sag) => { const pts = []; for (let i = 0; i <= 28; i++) { const f = i / 28; const p = V(a[0] + (b[0] - a[0]) * f, 3.2 - Math.sin(f * Math.PI) * sag, a[1] + (b[1] - a[1]) * f); pts.push(p);
      if (i % 2 === 0 && i > 0 && i < 28) { const bb = mesh(CG.sph, bulbM, s, p.x, p.y - 0.1, p.z); bb.scale.set(0.026, 0.034, 0.026); bb.castShadow = false; const so = mesh(CG.cyl, sockM, s, p.x, p.y - 0.055, p.z); so.scale.set(0.016, 0.04, 0.016); so.castShadow = false; glowS('rgba(255,190,105,.42)', 0.3, s, p.x, p.y - 0.1, p.z); } }
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); };
    strand(poles[0], poles[3], 0.75); strand(poles[1], poles[2], 0.75); strand(poles[0], poles[1], 0.45); strand([-7.6, 0.5], [7.6, 0.5], 0.6);
    [[-3, 1.2], [3, 1.2], [0, -2.5]].forEach(([x, z]) => { const pl = new THREE.PointLight(lin(0xffc894), 0.6, 8, 2); pl.position.set(x, 2.7, z); s.add(pl); });
    // the long table, laid for a braai
    const tab = new THREE.Group(); s.add(tab); const topT = woodTex('#8a5a34', '#3e2412', 5); topT.repeat.set(3, 1);
    mesh(CG.box, stdMat({map:topT, roughness:0.45}), tab, 0, 0.755, 0).scale.set(6.4, 0.07, 1.32);
    for (const x of [-2.9, 2.9]) { mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, x, 0.4, 0).scale.set(0.09, 0.72, 1.1); mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, x, 0.06, 0).scale.set(0.12, 0.08, 1.2); }
    mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, 0, 0.35, 0).scale.set(5.8, 0.07, 0.07);
    const linT = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#ece3d2'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(0, y, w, 1); } g.fillStyle = '#c8402a'; g.fillRect(0, 10, w, 5); g.fillRect(0, h - 15, w, 5); }); linT.repeat.set(4, 1);
    mesh(CG.box, stdMat({map:linT, roughness:1}), tab, 0, 0.792, 0).scale.set(6.2, 0.004, 0.42);
    st.glasses = {}; const drinks = {rio:[0xf2b632, 't'], amazon:[0xd84a3a, 't'], houston:[0xf6d98a, 'w'], barcelona:[0x9a1a2a, 'w'], paris:[0x7a1020, 'w'], ba:[0x6a1020, 'w'], delhi:[0xf4a020, 't'], china:[0xc8e0a0, 't'], geneva:[0xf0e2b0, 'w']};
    ORDER.forEach((id, i) => { const [x, side] = SEAT[id]; bistroChair(s, x, side * TZ, side < 0 ? 0 : Math.PI); plateFood(tab, x, side * 0.38, i % 3, side); placeSetting(tab, x, side * 0.38, side);
      const [c, k] = drinks[id], g = k === 'w' ? wineGlass(c) : tumbler(c); g.position.set(x + side * 0.23, 0.79, side * 0.19); tab.add(g); st.glasses[id] = g; st.drinkCol = st.drinkCol || {}; st.drinkCol[id] = drinks[id]; });
    for (const x of [-2.1, 0, 2.1]) lantern(tab, x + 0.3, 0.79, 0, x === 0);
    lantern(tab, -1.2, 0.79, 0.05, false); lantern(tab, 1.2, 0.79, -0.05, true);
    protea(tab, -0.7, 0.79, 0.02); protea(tab, 1.6, 0.79, -0.02);
    for (const [x, c, o, ry] of [[-1.55, 0x1e3a22, {name:'PINOTAGE', cap:0x7a1426}, 0.3], [0.65, 0x2a1418, {name:'SHIRAZ', cap:0x1a1a1a, paper:'#efe6d2', accent:'#1d3a5a'}, -2.6], [2.05, 0x8aa868, {name:'CHENIN BLANC', big:24, cap:0xc8a030, paper:'#f6f0e0', accent:'#c8a030', op:0.7}, 2.9]]) { const b = bottle(c, 0, o); b.position.set(x, 0.79, 0.08); b.rotation.y = ry; tab.add(b); }
    { const cf = new THREE.Group(); cf.position.set(-0.2, 0.79, -0.06); tab.add(cf); const CP = [[0.05, 0], [0.058, 0.004], [0.064, 0.04], [0.058, 0.13], [0.04, 0.2], [0.033, 0.24], [0.038, 0.262]];
      lathe(CP, 32, CRYSTAL(), cf).castShadow = false; rimRing(cf, 0.038, 0.262); const wq = lathe([[0, 0.004], [0.057, 0.004], [0.062, 0.04], [0.058, 0.13], [0.05, 0.16], [0, 0.16]], 28, liquidM(0xdff2f6, 0.28), cf); wq.renderOrder = 1;
      for (const [y, r] of [[0.07, 0.4], [0.115, -0.6]]) { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 20), [MT(0xe8c020), stdMat({map:LIMET, color:0xfff2a0, roughness:0.4}), stdMat({map:LIMET, color:0xfff2a0, roughness:0.4})]); sl.position.set(0.012, y, 0.01); sl.rotation.set(1.3, r, 0.2); cf.add(sl); } }
    // a bread board with roosterkoek off the grill, salt and pepper, a bowl of chakalaka, a jar of chutney
    for (const [bx, bz, br] of [[-0.95, 0.02, 0.2], [1.55, -0.04, -0.3]]) { const bb = new THREE.Group(); bb.position.set(bx, 0.79, bz); bb.rotation.y = br; tab.add(bb);
      const board = mesh(CG.box, stdMat({map:woodTex('#b07a48', '#5a3418', 4, 128), roughness:0.55}), bb, 0, 0.009, 0); board.scale.set(0.34, 0.018, 0.2); const hnd = mesh(CG.box, board.material, bb, 0.2, 0.009, 0); hnd.scale.set(0.07, 0.018, 0.06);
      const rk = FM('opRoost', {map:foodT('opRoostT', 128, 128, (c, w, h) => { c.fillStyle = '#e2b878'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,200,.35)' : 'rgba(120,70,30,.3)'; c.fillRect(Math.random() * w, Math.random() * h, 3, 2); } c.fillStyle = 'rgba(40,20,8,.75)'; for (let x = 10; x < w; x += 28) c.fillRect(x, 0, 6, h); }), roughness:0.8});
      for (let i = 0; i < 5; i++) { const r = mesh(CG.blob, rk, bb, -0.11 + (i % 3) * 0.08 + (i > 2 ? 0.04 : 0), 0.032, i > 2 ? 0.045 : -0.035); r.scale.set(0.042, 0.022, 0.038); r.rotation.y = i; r.castShadow = false; } }
    { const bowl = lathe([[0, 0], [0.04, 0], [0.058, 0.03], [0.062, 0.046], [0.058, 0.047], [0.054, 0.033], [0.036, 0.008], [0, 0.008]], 28, VEG.m.opChina, tab); shadeChina(bowl.geometry, 0.045, 0.06); bowl.position.set(-0.45, 0.79, 0.05); chakalaka(bowl, 0, 0.028, 0, 1.3);
      for (const [x, c] of [[1.0, 0xf4f4f0], [1.06, 0x2a2622]]) { const gr = lathe([[0, 0], [0.017, 0], [0.018, 0.06], [0.014, 0.075], [0.016, 0.09], [0.008, 0.1], [0, 0.1]], 18, stdMat({color:c, roughness:0.35}), tab); gr.position.set(x, 0.79, 0.1); }
      const jar = lathe([[0, 0], [0.028, 0], [0.03, 0.06], [0.024, 0.07], [0.025, 0.078], [0, 0.078]], 22, liquidM(0xb8561a, 0.92), tab); jar.position.set(-1.25, 0.79, -0.1); const lid = mesh(CG.cyl, MT(0xd8a020, {roughness:0.3, metalness:0.7}), tab, -1.25, 0.873, -0.1); lid.scale.set(0.026, 0.01, 0.026); }
    st.lanterns = []; tab.traverse(o => { if (o.userData.fl) st.lanterns.push(o); }); Object.values(st.glasses).forEach(g => g.userData.nobake = true);
    st.upd.push((dt, t) => st.lanterns.forEach((l, i) => { const f = 0.85 + Math.sin(t * 13 + i * 3) * 0.08 + Math.sin(t * 29 + i) * 0.05; l.userData.fl.forEach(sp => { sp.userData.s0 = sp.userData.s0 || sp.scale.x; sp.scale.setScalar(sp.userData.s0 * f); }); if (l.userData.L) l.userData.L.intensity = 0.55 * f; }));
    // plants: strelitzia (bird-of-paradise) in pots, a bougainvillea over the bar
    for (const [x, z, s2] of [[-7.1, -3.4, 1.3], [7.1, -3.4, 1.2], [-7.1, 4.4, 1.4], [6.0, 4.2, 1.0], [-5.0, 4.6, 0.9]]) { const g = VEG.pot({s:s2 * 0.9, kind:'shrub'}); g.position.set(x, 0, z); s.add(g); VEG.rosette({into:g, n:7, len:0.9 * s2, y:0.66 * s2, up:true, flower:true, kind:'broad', color:0x4a8a4a}); }
    { const N = typeof isTouch !== 'undefined' && isTouch ? 500 : 1500, lg = new THREE.PlaneGeometry(0.075, 0.1, 1, 2); { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.5 - p.getY(i) * p.getY(i) * 3); lg.computeVertexNormals(); }
      const leafT = (kind) => canvasTex(64, 96, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); if (kind) { gr.addColorStop(0, '#ff5aa8'); gr.addColorStop(1, '#b8186e'); } else { gr.addColorStop(0, '#8ab04a'); gr.addColorStop(1, '#3f6a2a'); } g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 1); g.quadraticCurveTo(w + 6, h * 0.5, w / 2, h - 1); g.quadraticCurveTo(-6, h * 0.5, w / 2, 1); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w / 2, h - 4); g.stroke(); });
      const stem = MT(0x5a4030, {roughness:0.95}), o3 = new THREE.Object3D(), A2 = [[], []], cc = new THREE.Color(), arms = [[[-3.45, 0], [-3.3, 1.4], [-3.5, 2.6], [-2.2, 3.35], [-0.4, 3.45], [1.6, 3.4], [3.6, 3.5]], [[5.5, 0], [5.35, 1.2], [5.45, 2.4], [4.2, 3.2], [3.0, 3.4]], [[-3.4, 2.4], [-4.2, 3.2], [-4.4, 3.5]]];
      const crv = arms.map(a => new THREE.CatmullRomCurve3(a.map(([x, y]) => V(x + 1, y, 5.02)))), vg = new THREE.Group(); s.add(vg); crv.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.028 - i * 0.004, 6), stem); t.castShadow = true; vg.add(t); });
      for (let i = 0; i < N; i++) { const c = crv[i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2], u = Math.pow(Math.random(), 0.62), q = c.getPoint(u), sp = 0.10 + 0.22 * u, cl2 = 0.5 + 0.5 * Math.sin(u * 23 + (i % 10)); o3.position.set(q.x + (Math.random() - 0.5) * 2 * sp, q.y + (Math.random() - 0.5) * 2 * sp - (u > 0.5 ? Math.random() * 0.34 * cl2 : 0), q.z - Math.random() * 0.17); o3.rotation.set((Math.random() - 0.5) * 1.5, Math.PI + (Math.random() - 0.5) * 1.7, Math.random() * 6.28); o3.scale.setScalar(0.7 + Math.random() * 0.7); o3.updateMatrix(); A2[u > 0.32 && Math.random() < 0.38 + 0.4 * cl2 ? 1 : 0].push(o3.matrix.clone()); }
      A2.forEach((L, k) => { const im = new THREE.InstancedMesh(lg, stdMat({map:leafT(k), alphaTest:0.5, side:THREE.DoubleSide, roughness:0.7}), L.length); L.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cc.setScalar(0.72 + Math.random() * 0.4)); }); im.castShadow = im.receiveShadow = true; s.add(im); });
      const mg = new THREE.BufferGeometry(), P3 = new Float32Array(70 * 3); for (let i = 0; i < 70; i++) { P3[i * 3] = (Math.random() - 0.5) * 13; P3[i * 3 + 1] = 0.7 + Math.random() * 2.4; P3[i * 3 + 2] = -3.6 + Math.random() * 7.4; } mg.setAttribute('position', new THREE.BufferAttribute(P3, 3)); const B3 = P3.slice(), mo = new THREE.Points(mg, new THREE.PointsMaterial({map:glowSprite('rgba(255,214,150,1)', 'rgba(255,180,90,0)', 1).material.map, color:lin(0xffd9a0), size:0.035, transparent:true, opacity:0.7, depthWrite:false, blending:THREE.AdditiveBlending})); s.add(mo);
      st.upd.push((dt, t) => { for (let i = 0; i < 70; i++) { P3[i * 3] = B3[i * 3] + Math.sin(t * 0.21 + i) * 0.5; P3[i * 3 + 1] = B3[i * 3 + 1] + Math.sin(t * 0.33 + i * 2.1) * 0.22; P3[i * 3 + 2] = B3[i * 3 + 2] + Math.cos(t * 0.17 + i * 1.3) * 0.4; } mg.attributes.position.needsUpdate = true; }); }
    // people strolling on the promenade below, seagulls over the beach
    [['bather', true, -40, -7.0, 1, 1.1], ['crowd', false, 22, -7.8, -1, 1.2], ['retiree', true, -10, -6.4, 1, 0.8], ['skater', false, 60, -8.2, -1, 2.4], ['bather', false, -70, -7.6, 1, 1.0]].forEach(([k, f, x, z, d, v]) => { try { st.walkers.push(npcWalker(s, k, f, x, -4.08, z, d, v)); } catch (e) {} });
    st.upd.push((dt) => st.walkers.forEach(w => { const p = w.c.root.position; p.x += w.dir * w.v * dt; if (p.x > 95) p.x = -95; if (p.x < -95) p.x = 95; animChar(w.c, dt, w.v, w.v > 2 ? 'run' : 'walk'); }));
    st.gulls = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const wm = MT(0xf2f2f2, {side:THREE.DoubleSide}); mesh(CG.sph, wm, g, 0, 0, 0).scale.set(0.35, 0.12, 0.12);
      const hd = new THREE.Group(); hd.position.set(0.34, 0.05, 0); g.add(hd); mesh(CG.sph, wm, hd, 0.05, 0.02, 0).scale.set(0.105, 0.085, 0.08); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.16, 6), MT(0xf0a020)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.2, 0.012, 0); hd.add(bk); const jw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.12, 5), MT(0xd88a18)); jw.rotation.z = -Math.PI / 2; jw.position.set(0.18, -0.012, 0); hd.add(jw); const ey = [-1, 1].map(q => { const e = mesh(CG.sph, MT(0x111111), hd, 0.09, 0.04, q * 0.066); e.scale.setScalar(0.017); return e; });   /* the head: looks down for fish, calls, blinks */
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.9), wm), wr = wl.clone(); wl.position.set(0, 0, 0.45); wr.position.set(0, 0, -0.45); wl.rotation.x = -Math.PI / 2; wr.rotation.x = -Math.PI / 2; g.add(wl, wr); g.userData = {hd, jw, ey, wl, wr, r:20 + Math.random() * 30, h:10 + Math.random() * 12, c:V(-20 + Math.random() * 40, 0, -40 - Math.random() * 40), ph:Math.random() * 6, v:0.15 + Math.random() * 0.1}; s.add(g); st.gulls.push(g); }
    st.upd.push((dt, t) => st.gulls.forEach(g => { const u = g.userData, a = t * u.v + u.ph; g.position.set(u.c.x + Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.ph) * 1.5, u.c.z + Math.sin(a) * u.r * 0.5); g.rotation.y = -a; const fl = Math.sin(t * 7 + u.ph) * 0.5; u.wl.rotation.x = -Math.PI / 2 + fl; u.hd.rotation.set(0, Math.sin(t * 0.9 + u.ph * 3) * 0.7, -0.35 + Math.sin(t * 0.5 + u.ph) * 0.3); u.jw.position.y = -0.012 - Math.max(0, Math.sin(t * 13)) * 0.02 * (Math.sin(t * 0.6 + u.ph * 2) > 0.8 ? 1 : 0); { const b = (t * 0.33 + u.ph) % 1 < 0.05 ? 0.15 : 1; for (const e of u.ey) e.scale.y = 0.017 * b; } u.wr.rotation.x = -Math.PI / 2 - fl; }));
    // the heroes, seated
    for (const id of ORDER) { const P = PHASES.find(p => p.id === id); if (!P) continue; const c = makeChar(Object.assign({}, P.hero, {glb:summerGlb(P.hero.glb), extras:(P.hero.extras || []).filter(e => e === 'scarf'), instrument:null, guitar:false, noPack:true}));   // on holiday: the summer clothes
      c.keepLod = true; s.add(c.root); const [x, side] = SEAT[id]; c.root.position.set(x, -0.36, side * TZ); c.root.rotation.y = side < 0 ? 0 : Math.PI; c.id = id; c.side = side; c.x0 = x;
      c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = c.lodMid = true; st.chars[id] = c; }
    [tab, bar, left].concat(st.bakeList).forEach(bake);
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.09, 3600); st.look = 'capetown'; st.env = FXP.filmEnv(s, {top:0x5a5a90, bot:0xe89a68, gnd:0x6a4632, city:0x9a6a58, sun:sunDir, sunK:0.4, k:0.27});
    try { const rt = new THREE.WebGLCubeRenderTarget(256, {format:THREE.RGBFormat, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter}); const cc = new THREE.CubeCamera(0.3, 3000, rt); cc.position.set(0, 1.45, 0); s.add(cc); st.cube = {cc, rt, hide:[tab]}; } catch (e) {}
    return st;
  }

  // ================================================================ the airport, next morning
  // a hard-shell spinner case: a rounded shell with ribs, the zip seam round its middle, corner guards, four spinner wheels, a telescopic handle, a carry handle, a luggage tag
  function suitcase(p, col, o) { o = o || {}; const g = new THREE.Group(); p.add(g);
    if (!VEG.m.opCase) { const rr = (w, h, r) => { const s2 = new THREE.Shape(); s2.moveTo(-w + r, -h); s2.lineTo(w - r, -h); s2.quadraticCurveTo(w, -h, w, -h + r); s2.lineTo(w, h - r); s2.quadraticCurveTo(w, h, w - r, h); s2.lineTo(-w + r, h); s2.quadraticCurveTo(-w, h, -w, h - r); s2.lineTo(-w, -h + r); s2.quadraticCurveTo(-w, -h, -w + r, -h); return s2; };
      const shell = new THREE.ExtrudeGeometry(rr(0.19, 0.29, 0.06), {depth:0.2, bevelEnabled:true, bevelThickness:0.025, bevelSize:0.02, bevelSegments:3, curveSegments:6}); shell.translate(0, 0, -0.1);
      const seam = new THREE.ExtrudeGeometry(rr(0.2125, 0.3125, 0.07), {depth:0.014, bevelEnabled:false, curveSegments:6}); seam.translate(0, 0, -0.007);
      VEG.m.opCase = {shell, seam, dark:MT(0x1c1d21, {roughness:0.55}), metal:stdMat({color:0xb8bec6, roughness:0.3, metalness:0.85}), mats:{}}; }
    const C = VEG.m.opCase, M = C.mats[col] || (C.mats[col] = envd(stdMat({color:col, roughness:0.3, metalness:0.05}), 0.5));
    const sh = new THREE.Mesh(C.shell, M); sh.position.y = 0.38; sh.castShadow = true; g.add(sh); const sm = new THREE.Mesh(C.seam, C.dark); sm.position.y = 0.38; g.add(sm);
    for (const zz of [-1, 1]) for (const x of [-0.11, 0, 0.11]) { const rb = mesh(CG.box, M, g, x, 0.38, zz * 0.126); rb.scale.set(0.028, 0.5, 0.008); rb.castShadow = false; }
    for (const x of [-0.17, 0.17]) for (const z of [-0.09, 0.09]) { mesh(CG.box, C.dark, g, x, 0.075, z).scale.set(0.05, 0.035, 0.05); const w = mesh(CG.cyl, C.dark, g, x, 0.03, z); w.scale.set(0.03, 0.02, 0.03); w.rotation.z = Math.PI / 2; }
    const ext = o.ext === undefined ? 1 : o.ext; for (const x of [-0.08, 0.08]) mesh(CG.cyl, C.metal, g, x, 0.7 + ext * 0.16, -0.1).scale.set(0.008, 0.06 + ext * 0.32, 0.008);
    mesh(CG.box, C.dark, g, 0, 0.73 + ext * 0.32, -0.1).scale.set(0.2, 0.03, 0.035);
    const ch = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 6, 12, Math.PI), C.dark); ch.position.set(0, 0.695, 0); g.add(ch);
    const tag = mesh(CG.box, MT([0xf2c632, 0xe8402a, 0x2a9ad8, 0x3ac87a][Math.floor(Math.random() * 4)], {roughness:0.6}), g, 0.215, 0.6, 0.02); tag.scale.set(0.004, 0.08, 0.05); tag.rotation.x = 0.2; return bake(g); }
  function boardTex(rows, title, sub, hiRow, blink) { return canvasTex(1024, 560, (g, w, h) => {
    g.fillStyle = '#080b10'; g.fillRect(0, 0, w, h); g.fillStyle = '#10161f'; g.fillRect(0, 0, w, 70);
    g.fillStyle = '#ffcc33'; g.font = '700 36px Oswald, Arial Narrow, sans-serif'; g.textBaseline = 'middle'; g.fillText('✈  ' + title, 22, 36); g.fillStyle = '#8fa3c0'; g.font = '600 20px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(sub, w - 22, 36); g.textAlign = 'left';
    const top = 84, rh = (h - top - 10) / rows.length;
    const flap = (txt, x, y, cw, n, col) => { for (let i = 0; i < n; i++) { const cx = x + i * cw; g.fillStyle = '#1a2029'; g.fillRect(cx, y - rh * 0.36, cw - 3, rh * 0.72); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(cx, y - 1, cw - 3, 2); g.fillStyle = col; g.textAlign = 'center'; g.fillText(txt[i] || ' ', cx + (cw - 3) / 2, y + 1); } g.textAlign = 'left'; };
    rows.forEach((r, i) => { const y = top + i * rh + rh / 2; g.font = '700 22px "Courier New", monospace';
      flap(r[0], 16, y, 18, 5, '#f2f2f2'); flap(r[1], 118, y, 18, 5, '#f2f2f2'); flap([...r[2]].slice(0, 15), 222, y, 23, 15, '#ffd34d'); flap(r[3], 582, y, 18, 2, '#f2f2f2');
      const hi = i === hiRow; g.fillStyle = hi ? (blink ? '#35d07f' : '#1b7a48') : '#8fd0ff'; g.font = '700 21px Inter, sans-serif'; g.fillText(r[4], 646, y); if (hi && blink) { g.fillStyle = '#35d07f'; g.beginPath(); g.arc(1000, y, 6, 0, 7); g.fill(); } }); }); }
  // shop interiors: a painted wall of shelves behind (goods drawn per shop) and real things in front: the café's counter, espresso machine and tables,
  // duty-free bottles on a gondola, stacks of books, curios (woven baskets, carved animals, masks)
  function shelfWall(kind) { return canvasTex(512, 384, (c, w, h) => { c.fillStyle = {cafe:'#5a3a22', duty:'#1d2430', books:'#3a2a1e', curio:'#6a4a2a'}[kind]; c.fillRect(0, 0, w, h); const rows = 4, rh = h / rows;
    for (let r = 0; r < rows; r++) { const y = r * rh; c.fillStyle = 'rgba(255,230,190,.08)'; c.fillRect(0, y, w, rh - 10); let x = 8;
      while (x < w - 14) { const k = Math.random();
        if (kind === 'books') { const bw = 7 + Math.random() * 12, bh = rh * (0.55 + Math.random() * 0.33); c.fillStyle = `hsl(${Math.random() * 360},${35 + Math.random() * 40}%,${30 + Math.random() * 35}%)`; c.fillRect(x, y + rh - 10 - bh, bw, bh); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 2, y + rh - 10 - bh * 0.7, bw - 4, 2); c.fillRect(x + 2, y + rh - 10 - bh * 0.3, bw - 4, 2); x += bw + 1; }
        else if (kind === 'duty') { const bw = 14 + Math.random() * 8, bh = rh * (0.45 + Math.random() * 0.4); c.fillStyle = ['#2a6a3a', '#8a3a1a', '#d8c070', '#e8e8f0', '#4a2a6a', '#c8a030'][Math.floor(k * 6)]; c.fillRect(x, y + rh - 10 - bh, bw, bh); c.fillRect(x + bw * 0.35, y + rh - 10 - bh - 12, bw * 0.3, 12);
          c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x + 2, y + rh - 10 - bh * 0.6, bw - 4, bh * 0.28); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 2, y + rh - 10 - bh, 2, bh); x += bw + 4; }
        else if (kind === 'cafe') { const bw = 26, bh = rh * 0.55; if (r < 2) { c.fillStyle = ['#c8a070', '#8a5a3a', '#e8dcc8'][Math.floor(k * 3)]; c.fillRect(x, y + rh - 10 - bh, bw, bh); c.fillStyle = '#2a1a10'; c.fillRect(x + 4, y + rh - 10 - bh * 0.6, bw - 8, 10); }
          else { c.fillStyle = '#f4f0e8'; c.beginPath(); c.moveTo(x + 2, y + rh - 40); c.lineTo(x + 22, y + rh - 40); c.lineTo(x + 19, y + rh - 12); c.lineTo(x + 5, y + rh - 12); c.fill(); } x += bw + 6; }
        else { const bw = 30 + Math.random() * 16; if (k < 0.35) { c.fillStyle = ['#c8202a', '#1d63c8', '#f2b632', '#2a9a4a', '#1a1a1a'][Math.floor(Math.random() * 5)]; c.beginPath(); c.ellipse(x + bw / 2, y + rh - 30, bw / 2, 20, 0, 0, 7); c.fill(); for (let q = 0; q < 4; q++) { c.strokeStyle = ['#ffffff', '#f2b632', '#1a1a1a', '#e8402a'][q]; c.lineWidth = 3; c.beginPath(); c.ellipse(x + bw / 2, y + rh - 30, Math.max(2, bw / 2 - 4 - q * 4), Math.max(2, 16 - q * 3), 0, 0, 7); c.stroke(); } }
          else if (k < 0.7) { c.fillStyle = '#5a3a1e'; c.beginPath(); c.ellipse(x + bw / 2, y + rh - 44, bw * 0.32, rh * 0.32, 0, 0, 7); c.fill(); c.fillStyle = '#1a0e06'; c.fillRect(x + bw * 0.3, y + rh - 56, 6, 4); c.fillRect(x + bw * 0.6, y + rh - 56, 6, 4); c.fillRect(x + bw * 0.45, y + rh - 36, 6, 8); }
          else { c.fillStyle = '#b8864a'; c.fillRect(x + bw * 0.4, y + rh - 10 - rh * 0.7, 6, rh * 0.5); c.fillRect(x + bw * 0.2, y + rh - 10 - rh * 0.25, bw * 0.6, rh * 0.12); c.fillStyle = '#3a2410'; for (let q = 0; q < 5; q++) c.fillRect(x + bw * 0.25 + q * 4, y + rh - 10 - rh * 0.22, 2, 3); } x += bw + 6; } }
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, y + rh - 10, w, 3); c.fillStyle = {cafe:'#8a5a32', duty:'#c8ccd2', books:'#7a5232', curio:'#a8784a'}[kind]; c.fillRect(0, y + rh - 8, w, 8); } grain(c, w, h, 0.05, 2); }); }
  function shopGoods(g, kind) {
    const swT = shelfWall(kind), wall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.4), stdMat({map:swT, roughness:0.8, emissive:0xffffff, emissiveMap:swT, emissiveIntensity:0.15})); wall.rotation.y = Math.PI; wall.position.set(0, 1.9, 0.03); g.add(wall);
    if (kind === 'cafe') { mesh(CG.box, stdMat({map:woodTex('#6e4426', '#2e1a0c', 5, 256), roughness:0.5}), g, 0, 0.55, -0.3).scale.set(4.2, 1.1, 0.7); mesh(CG.box, MT(0xe8e4dc, {roughness:0.2}), g, 0, 1.12, -0.3).scale.set(4.3, 0.05, 0.78);
      const em = new THREE.Group(); em.position.set(-1.2, 1.15, -0.15); g.add(em); const chrome = envd(stdMat({color:0xd8dde2, roughness:0.15, metalness:0.95}), 1); mesh(CG.box, chrome, em, 0, 0.25, 0).scale.set(0.8, 0.5, 0.45); mesh(CG.box, MT(0xb8302a, {roughness:0.3}), em, 0, 0.42, -0.2).scale.set(0.78, 0.12, 0.04);
      for (const x of [-0.2, 0.2]) { mesh(CG.cyl, chrome, em, x, 0.12, -0.24).scale.set(0.05, 0.06, 0.05); mesh(CG.box, MT(0x1a1a1a), em, x, 0.06, -0.3).scale.set(0.03, 0.03, 0.16); }
      const case_ = mesh(CG.box, GLASSM(), g, 1.1, 1.35, -0.3); case_.scale.set(1.4, 0.45, 0.6); for (let i = 0; i < 10; i++) { const pa = mesh(CG.blob, MT([0xd8a050, 0x8a4a2a, 0xf2e0b0][i % 3], {roughness:0.6}), g, 0.55 + (i % 5) * 0.27, 1.2 + (i > 4 ? 0.18 : 0), -0.32); pa.scale.set(0.09, 0.05, 0.09); }
      for (const x of [-2.4, 0.2, 2.6]) { const t = new THREE.Group(); t.position.set(x, 0, -2.4); g.add(t); mesh(CG.cyl, MT(0x2a2e34, {metalness:0.5, roughness:0.4}), t, 0, 0.37, 0).scale.set(0.04, 0.74, 0.04); mesh(CG.cyl, MT(0xf2efe8, {roughness:0.3}), t, 0, 0.75, 0).scale.set(0.38, 0.03, 0.38);
        const cup = lathe([[0, 0], [0.03, 0], [0.04, 0.07], [0, 0.07]], 14, MT(0xffffff, {roughness:0.3}), t); cup.position.set(0.1, 0.765, 0.05); for (const a of [0, Math.PI]) { const ch = new THREE.Group(); ch.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); ch.rotation.y = -a - Math.PI / 2; t.add(ch); bistroChair(ch, 0, 0, 0); } } }
    else if (kind === 'duty') { const gd = mesh(CG.box, MT(0xe8eaee, {roughness:0.3}), g, 0, 0.45, -1.6); gd.scale.set(3.2, 0.9, 0.9);
      for (let i = 0; i < 14; i++) { const o = BACKBAR[i % BACKBAR.length], b = bottle(o.g, 0, o); b.position.set(-1.4 + (i % 7) * 0.46, 0.9, -1.8 + Math.floor(i / 7) * 0.4); b.scale.setScalar(1.3); g.add(b); }
      for (let i = 0; i < 8; i++) mesh(CG.box, MT([0x1a1a1a, 0xc8a030, 0xe8d8e8, 0x8a1a2a][i % 4], {roughness:0.3, metalness:0.2}), g, -1.3 + i * 0.37, 1.0, -1.35).scale.set(0.14, 0.2, 0.1); }
    else if (kind === 'books') { mesh(CG.box, MT(0x7a5232, {roughness:0.6}), g, 0, 0.42, -1.6).scale.set(2.8, 0.84, 1.1);
      for (let st2 = 0; st2 < 6; st2++) { let y = 0.84; const n = 3 + Math.floor(Math.random() * 4); for (let k = 0; k < n; k++) { const bh = 0.035 + Math.random() * 0.03, bk = mesh(CG.box, MT(new THREE.Color().setHSL(Math.random(), 0.45, 0.35 + Math.random() * 0.25).getHex(), {roughness:0.7}), g, -1.1 + st2 * 0.44 + (Math.random() - 0.5) * 0.04, y + bh / 2, -1.6 + (st2 % 2 ? 0.2 : -0.2)); bk.scale.set(0.24, bh, 0.32); bk.rotation.y = (Math.random() - 0.5) * 0.3; y += bh; } } }
    else { const bt = canvasTex(256, 64, (c, w, h) => { const cols = ['#c8202a', '#1a1a1a', '#f2b632', '#1d63c8', '#f2efe6', '#2a9a4a']; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { c.fillStyle = cols[(Math.floor(x / 16) + Math.floor(y / 8) * 2) % cols.length]; c.fillRect(x, y, 8, 8); } });
      for (const [x, s2] of [[-1.6, 1], [-1.0, 0.8], [1.3, 1.2]]) { const b = lathe([[0, 0], [0.1, 0], [0.22, 0.12], [0.26, 0.3], [0.2, 0.42], [0.12, 0.46], [0.13, 0.48]], 24, stdMat({map:bt, roughness:0.8}), g); b.position.set(x, 0, -1.4); b.scale.setScalar(s2); }
      const wd = MT(0x8a5a2a, {roughness:0.6}); for (const [x, hgt] of [[0.1, 1.5], [0.5, 1.1]]) { const gf = new THREE.Group(); gf.position.set(x, 0, -1.6); g.add(gf); mesh(CG.box, wd, gf, 0, hgt * 0.45, 0).scale.set(0.34, 0.16, 0.12); for (const [lx, lz] of [[-0.13, -0.04], [0.13, -0.04], [-0.13, 0.04], [0.13, 0.04]]) mesh(CG.box, wd, gf, lx, hgt * 0.2, lz).scale.set(0.035, hgt * 0.4, 0.035);
        const nk = mesh(CG.box, wd, gf, 0.17, hgt * 0.72, 0); nk.scale.set(0.06, hgt * 0.5, 0.06); nk.rotation.z = -0.35; mesh(CG.box, wd, gf, 0.28, hgt * 0.95, 0).scale.set(0.14, 0.07, 0.07); } } }
  function buildAirport() {
    const s = new THREE.Scene(); const st = {scene:s, upd:[], bk:[]};
    const sunDir = V(0.75, 0.4, -0.5).normalize(); st.look = 'airport'; st.sun = sunDir.clone().multiplyScalar(1300); st.env = FXP.filmEnv(s, {top:0x4a88d0, bot:0xdce8f0, gnd:0x9a958c, city:0xb8bcc0, sun:sunDir, sunK:0.7, k:0.5});
    const sky = duskSky(s, sunDir, true); st.upd.push((dt, t) => { sky.uniforms.t.value = t; }); s.fog = new THREE.Fog(lin(0xc6d9ea), 700, 3400);
    s.add(new THREE.HemisphereLight(lin(0xdfeaff), lin(0x8a8278), 0.6));
    const sun = new THREE.DirectionalLight(lin(0xfff2dc), 2.0); sun.position.copy(sunDir).multiplyScalar(90); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-30, right:30, top:30, bottom:-30, near:1, far:240}); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    // outside: apron with markings, runway with lights, grass, the control tower, hangars, the mountain
    // the apron: 5 m concrete slabs with joints, stains and tyre marks; stand lead-in lines with their numbers, stop bars, the red equipment line, a taxilane
    const apT = canvasTex(1024, 1024, (g, w, h) => { const n = 4, sz = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 120 + Math.random() * 14; g.fillStyle = `rgb(${v + 4},${v + 6},${v + 10})`; g.fillRect(x * sz, y * sz, sz, sz); }
      grain(g, w, h, 0.09, 2); for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(30,30,34,${0.08 + Math.random() * 0.18})`); gr.addColorStop(1, 'rgba(30,30,34,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.strokeStyle = 'rgba(20,20,24,.55)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * sz, 0); g.lineTo(i * sz, h); g.stroke(); g.beginPath(); g.moveTo(0, i * sz); g.lineTo(w, i * sz); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let i = 0; i < 30; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } });
    apT.repeat.set(200, 200);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), stdMat({map:apT, roughness:0.88})); apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.02, -2000); apron.receiveShadow = true; s.add(apron);
    const line = (x0, z0, x1, z1, col, w) => { const d = Math.hypot(x1 - x0, z1 - z0), m = mesh(CG.box, MB(col), s, (x0 + x1) / 2, 0.012, (z0 + z1) / 2); m.scale.set(d, 0.01, w || 0.25); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = false; return m; };
    const paint = (txt, x, z, col, size, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.6, size), new THREE.MeshBasicMaterial({map:canvasTex(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = col; c.font = '800 120px Oswald, Arial Narrow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 6); }), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}));
      m.rotation.set(-Math.PI / 2, 0, ry || 0); m.position.set(x, 0.015, z); s.add(m); return m; };
    [-102, -68, -34, 0, 34, 68].forEach((x, i) => { line(x, -16, x, -72, 0xf2c230, 0.2); line(x - 1.6, -31, x + 1.6, -31, 0xf2c230, 0.35); line(x - 0.9, -33, x + 0.9, -33, 0xf2c230, 0.2); paint('A' + (i + 1), x + 2.6, -24, '#f2c230', 2.2, Math.PI); });
    line(-120, -20, 120, -20, 0xd0202a, 0.25); line(-120, -72, 120, -72, 0xf2c230, 0.25); line(-120, -96, 120, -96, 0xf2c230, 0.25);
    line(-1500, -84, 1500, -84, 0xf2c230, 0.18);
    { const tm = new THREE.MeshBasicMaterial({color:0x101014, transparent:true, opacity:0.18, depthWrite:false}); for (let i = 0; i < 14; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 18 + Math.random() * 20), tm); t.rotation.set(-Math.PI / 2, 0, (Math.random() - 0.5) * 0.4); t.position.set(-110 + Math.random() * 220, 0.008, -84 + (Math.random() - 0.5) * 6); s.add(t); } }
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(4000, 46), stdMat({color:0x3a3d42, roughness:0.85})); rw.rotation.x = -Math.PI / 2; rw.position.set(0, 0.0, -170); rw.receiveShadow = true; s.add(rw);
    for (let x = -1500; x < 1500; x += 36) line(x, -170, x + 18, -170, 0xf4f4f4, 0.9);
    for (const z of [-148, -192]) line(-1500, z, 1500, z, 0xf4f4f4, 0.5);
    for (let x = -600; x < 600; x += 30) for (const z of [-147, -193]) glowS('rgba(255,240,200,.9)', 0.8, s, x, 0.3, z);
    const grT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a9a5a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 3); }); grT.repeat.set(120, 6);
    for (const [z, d] of [[-125, 46], [-250, 110]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(4000, d), stdMat({map:grT, roughness:1})); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0.005, z); s.add(gr); }
    { const t = new THREE.Group(); t.position.set(140, 0, -110); s.add(t); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 18, 0).scale.set(2.2, 36, 2.2); mesh(CG.cyl, stdMat({color:0x6a8aa8, roughness:0.1, metalness:0.4}), t, 0, 38, 0).scale.set(4.4, 4, 4.4); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 40.4, 0).scale.set(5, 0.8, 5); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 36, 0).scale.set(4.8, 0.6, 4.8); }
    for (const [x, z] of [[-260, -112], [-200, -112], [260, -114]]) { const hg = new THREE.Group(); hg.position.set(x, 0, z); s.add(hg); mesh(CG.box, MT(0xd8dce0, {roughness:0.6, metalness:0.2}), hg, 0, 9, 0).scale.set(50, 18, 36); const r = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 50, 24, 1, false, 0, Math.PI), MT(0xc8ccd2, {roughness:0.5, metalness:0.3})); r.rotation.z = Math.PI / 2; r.position.y = 18; hg.add(r); }
    // Table Mountain from the airport side: the long flat top with its cloth of cloud, Devil's Peak to the right of it (north), the lower ranges to the left (south)
    range(s, [[-1600, 0], [-1300, 40], [-1050, 105], [-860, 148], [-720, 128], [-580, 165], [-470, 205], [-380, 232], [-320, 240], [-60, 246], [30, 241], [95, 214], [150, 222], [200, 252], [232, 246], [290, 196], [380, 118], [470, 66], [620, 48], [800, 30], [1700, 0]], -1600, 1700, -1250, 320, {lo:0x4a5a38, mid:0x7a7468, hi:0x8e8a84, veg:0x3e5230, haze:0xa8b8cc, hazeK:0.5, cliff:0.13, back:0.55, strata:0.28, flatTop:true, flipZ:true, keyLight:0.9});
    clouds(s, [[-260, 256, -1262, 240, 24, 0.9], [-110, 258, -1258, 220, 22, 0.9], [10, 255, -1262, 160, 18, 0.85], [-180, 250, -1248, 300, 14, 0.6]], 0xffffff, 0xe0e6ee);
    // planes: one at the gate with its jet bridge, one taxiing out, the one that takes off
    const parked = airliner(0x00a651, 'WORLD AIR'); parked.position.set(-34, 3.6, -50); parked.rotation.y = -Math.PI / 2; s.add(parked); st.parked = parked; parked.updateMatrixWorld(true);
    const fly = airliner(0xd6001c, 'WORLD AIR'); fly.position.set(-240, 3.6, -170); s.add(fly); st.fly = fly;
    const other = airliner(0x1d63c8, 'WORLD AIR'); other.position.set(150, 3.6, -84); other.rotation.y = Math.PI; s.add(other); st.other = other;
    { const door = parked.localToWorld(V(9.5, 0.6, -2.05)); const bm = MT(0xc8ccd2, {roughness:0.4, metalness:0.4}), gm = stdMat({color:0x6a8aa8, roughness:0.15, metalness:0.4});
      const a = V(-28, 4.3, -13.5), b = V(door.x + 1.8, 4.3, door.z), d = b.distanceTo(a), ry = -Math.atan2(b.z - a.z, b.x - a.x);
      const tube = mesh(CG.box, bm, s, (a.x + b.x) / 2, 4.3, (a.z + b.z) / 2); tube.scale.set(d, 2.8, 2.6); tube.rotation.y = ry;
      const win = mesh(CG.box, gm, s, (a.x + b.x) / 2, 4.6, (a.z + b.z) / 2); win.scale.set(d * 0.96, 1.0, 2.64); win.rotation.y = ry; mesh(CG.box, bm, s, b.x - 0.6, 4.3, b.z).scale.set(2.4, 3.0, 3.0);
      mesh(CG.cyl, MT(0x5a5e64, {metalness:0.6, roughness:0.4}), s, b.x - 2, 1.4, b.z).scale.set(0.25, 2.8, 0.25); for (const sx of [-0.6, 0.6]) { const w = mesh(CG.cyl, MT(0x111111), s, b.x - 2, 0.35, b.z + sx); w.scale.set(0.35, 0.3, 0.35); w.rotation.x = Math.PI / 2; } }
    // beyond the airfield: dry grass and scrub, the perimeter fence, low suburbs and their trees under the mountain; floodlight masts over the apron
    { const fT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8f9460'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, ['rgba(70,90,50,.5)', 'rgba(170,160,110,.45)', 'rgba(110,110,70,.4)'][i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } grain(g, w, h, 0.12, 2); });
      fT.repeat.set(40, 12); const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 960), stdMat({map:fT, roughness:1})); far.rotation.x = -Math.PI / 2; far.position.set(0, 0.01, -785); s.add(far);
      const fence = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2.6), new THREE.MeshBasicMaterial({map:(() => { const t = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(70,74,80,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); c.fillStyle = 'rgba(60,64,70,.9)'; c.fillRect(0, 0, 4, h); }); t.repeat.set(1500, 1); return t; })(), transparent:true, depthWrite:false, side:THREE.DoubleSide}));
      fence.position.set(0, 1.3, -306); s.add(fence);
      const bm = [0xe8e2d4, 0xf2ead8, 0xd8dcd4, 0xe8d8c8, 0xc8ccd0].map(c => MT(c, {roughness:0.9})), rm = [0x8a4a3a, 0x5a5e66, 0x9a6a4a].map(c => MT(c, {roughness:0.8})), tm = MT(0x3e5a32, {roughness:1});
      const NB = 420, NT = 260, bI = new THREE.InstancedMesh(CG.box, MT(0xffffff, {roughness:0.9}), NB), rI = new THREE.InstancedMesh(CG.box, MT(0xffffff, {roughness:0.8}), NB), tI = new THREE.InstancedMesh(CG.blob, tm, NT), o3 = new THREE.Object3D(), cc = new THREE.Color();
      for (let i = 0; i < NB; i++) { const x = -1500 + Math.random() * 3000, z = -420 - Math.random() * 760, w = 8 + Math.random() * 14, h = 4 + Math.random() * (Math.random() < 0.1 ? 18 : 6), d = 8 + Math.random() * 10;
        o3.position.set(x, h / 2, z); o3.scale.set(w, h, d); o3.updateMatrix(); bI.setMatrixAt(i, o3.matrix); bI.setColorAt(i, bm[i % bm.length].color);
        o3.position.set(x, h + 0.3, z); o3.scale.set(w + 0.6, 0.6, d + 0.6); o3.updateMatrix(); rI.setMatrixAt(i, o3.matrix); rI.setColorAt(i, rm[i % rm.length].color); }
      for (let i = 0; i < NT; i++) { const x = -1500 + Math.random() * 3000, z = -330 - Math.random() * 850, r = 4 + Math.random() * 6; o3.position.set(x, r * 0.9, z); o3.scale.set(r, r * 0.8, r); o3.rotation.y = i; o3.updateMatrix(); tI.setMatrixAt(i, o3.matrix); tI.setColorAt(i, cc.setHSL(0.27 + Math.random() * 0.06, 0.3, 0.2 + Math.random() * 0.08)); }
      tm.color.set(0xffffff); s.add(bI, rI, tI);
      const mast = MT(0xb8bec6, {roughness:0.4, metalness:0.6}); for (const [x, z] of [[-86, -22], [52, -22], [-140, -60], [120, -60]]) { mesh(CG.cyl, mast, s, x, 13, z).scale.set(0.35, 26, 0.35); mesh(CG.box, mast, s, x, 26.2, z).scale.set(4.2, 1.6, 0.5);
        for (let k = 0; k < 4; k++) mesh(CG.box, stdMat({color:0xffffff, emissive:0xfff2d8, emissiveIntensity:0.4}), s, x - 1.5 + k, 26.2, z - 0.28).scale.set(0.8, 1.2, 0.05); } }
    // ground service at the parked plane (its right side, away from the jet bridge): belt loader at the hold, catering truck at the rear door, fuel bowser under the wing,
    // a ground power unit at the nose, the tug with baggage carts and containers, chocks and cones, the ground crew in hi-vis
    { const W = (p, x, y, z, r, wd) => { const w = mesh(CG.cyl, MT(0x16161a, {roughness:0.8}), p, x, y, z); w.scale.set(r, wd || 0.25, r); w.rotation.x = Math.PI / 2; const hb = mesh(CG.cyl, MT(0x9aa0a8, {roughness:0.4, metalness:0.6}), p, x, y, z); hb.scale.set(r * 0.5, (wd || 0.25) + 0.02, r * 0.5); hb.rotation.x = Math.PI / 2; };
      const Y = MT(0xf2c230, {roughness:0.5}), Wt = MT(0xf2f2f0, {roughness:0.5}), Dk = MT(0x2a2e34, {roughness:0.6}), Gl = stdMat({color:0x2a3a4a, roughness:0.1, metalness:0.5});
      const cab = (p, x, y, z, col) => { mesh(CG.box, col, p, x, y, z).scale.set(1.6, 1.4, 2.2); mesh(CG.box, Gl, p, x + 0.81, y + 0.25, z).scale.set(0.02, 0.7, 2.0); mesh(CG.box, Gl, p, x, y + 0.25, z + 1.11).scale.set(1.4, 0.7, 0.02); mesh(CG.box, Gl, p, x, y + 0.25, z - 1.11).scale.set(1.4, 0.7, 0.02); };
      const bl = new THREE.Group(); bl.position.set(-39.2, 0, -43.6); bl.rotation.y = -0.35; s.add(bl); mesh(CG.box, Y, bl, 0, 0.75, 0).scale.set(6.5, 0.6, 1.8); cab(bl, -2.4, 1.7, 0.2, Y); for (const x of [-2.4, 2.2]) for (const z of [-0.8, 0.8]) W(bl, x, 0.4, z, 0.4);
      const belt = mesh(CG.box, Dk, bl, 1.4, 2.0, 0); belt.scale.set(7.2, 0.18, 0.9); belt.rotation.z = 0.3; for (const z of [-0.5, 0.5]) { const rl = mesh(CG.box, Y, bl, 1.4, 2.35, z); rl.scale.set(7.2, 0.06, 0.06); rl.rotation.z = 0.3; }
      for (let k = 0; k < 3; k++) { const bg = suitcase(bl, [0x1d1d22, 0xa0202a, 0x2a4a7a][k]); bg.position.set(-0.4 + k * 1.8, 1.65 + k * 0.55, 0); bg.rotation.set(Math.PI / 2, 0, 0.3); bg.scale.setScalar(0.85); }
      const ct = new THREE.Group(); ct.position.set(-39.8, 0, -61.5); s.add(ct); mesh(CG.box, Dk, ct, 0, 0.8, 0).scale.set(2.4, 0.5, 7.5); cab(ct, 0, 1.75, 3.0, Wt); for (const z of [-2.6, 2.8]) for (const x of [-1, 1]) W(ct, x, 0.45, z, 0.45);
      const box = mesh(CG.box, stdMat({map:canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d63c8'; c.fillRect(0, h - 26, w, 10); c.fillStyle = '#1d2a3a'; c.font = '700 30px Oswald, sans-serif'; c.textAlign = 'center'; c.fillText('SKY CATERING', w / 2, 52); }), roughness:0.6}), ct, 0, 3.6, -0.9); box.scale.set(2.5, 2.4, 5.0);
      for (const z of [-3, 1.2]) for (const sd of [-1, 1]) { const sc = mesh(CG.box, MT(0x7a8088, {metalness:0.5, roughness:0.4}), ct, 0, 1.75, z * 0.6); sc.scale.set(0.08, 2.4, 0.08); sc.rotation.x = sd * 0.6; }
      const ft = new THREE.Group(); ft.position.set(-45.5, 0, -47); s.add(ft); mesh(CG.box, Dk, ft, 0, 0.75, 0).scale.set(2.3, 0.4, 9); cab(ft, 0, 1.75, 3.6, Wt); for (const z of [-3.2, -1.9, 3.5]) for (const x of [-1, 1]) W(ft, x, 0.48, z, 0.48);
      const tank = mesh(CG.cyl, envd(stdMat({color:0xe8eaec, roughness:0.35, metalness:0.3}), 0.5), ft, 0, 2.0, -1.0);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), stdMat({map:canvasTex(512, 100, (c, w, h) => { c.fillStyle = '#e8eaec'; c.fillRect(0, 0, w, h); c.fillStyle = '#d0202a'; c.fillRect(0, 74, w, 14); c.fillStyle = '#1d2a3a'; c.font = '800 58px Oswald, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JET A-1', w / 2, 38); }), roughness:0.4}));
      tl.rotation.y = Math.PI / 2; tl.position.set(1.17, 2.05, -1.0); ft.add(tl);
      tank.scale.set(1.15, 5.8, 1.15); tank.rotation.x = Math.PI / 2; const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.9, 1.3, 0.5), V(2.5, 0.3, 1.4), V(4.5, 0.3, 1.0), V(6.8, 2.6, 0.2)]), 30, 0.07, 6), Dk); ft.add(hose);
      const gpu = new THREE.Group(); gpu.position.set(-37.3, 0, -30.5); s.add(gpu); mesh(CG.box, MT(0x2a7a4a, {roughness:0.6}), gpu, 0, 0.75, 0).scale.set(1.3, 1.1, 2.2); for (const z of [-0.8, 0.8]) for (const x of [-0.6, 0.6]) W(gpu, x, 0.25, z, 0.25, 0.15);
      const cbl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-37, 1.0, -31.6), V(-36.2, 0.05, -33), V(-35, 0.05, -35), V(-34.2, 1.5, -36.5)]), 24, 0.05, 6), Dk); s.add(cbl);
      const tug = new THREE.Group(); tug.position.set(-20, 0, -42); s.add(tug); mesh(CG.box, Y, tug, 0, 0.75, 0).scale.set(3, 1.0, 1.8); mesh(CG.box, Dk, tug, -0.9, 1.45, 0).scale.set(0.8, 0.5, 1.4); mesh(CG.box, MT(0x23262b, {metalness:0.6, roughness:0.4}), tug, -0.7, 2.2, 0).scale.set(1.4, 0.06, 1.7);
      for (const [x, z] of [[-1.1, -0.75], [-1.1, 0.75], [-0.3, -0.75], [-0.3, 0.75]]) mesh(CG.cyl, Dk, tug, x, 1.8, z).scale.set(0.04, 0.8, 0.04); for (const z of [-1, 1]) for (const x of [-1, 1]) W(tug, x, 0.35, z * 0.9, 0.35);
      const uld = (p, x) => { const sh = new THREE.Shape(); sh.moveTo(-0.78, 0); sh.lineTo(0.78, 0); sh.lineTo(0.78, 1.0); sh.lineTo(0.5, 1.62); sh.lineTo(-0.78, 1.62); sh.lineTo(-0.78, 0); const g = new THREE.ExtrudeGeometry(sh, {depth:1.5, bevelEnabled:false}); g.translate(0, 0, -0.75);
        const m = new THREE.Mesh(g, envd(stdMat({color:0xb8bec6, roughness:0.4, metalness:0.6}), 0.5)); m.position.set(x, 0.95, 0); m.castShadow = true; p.add(m); const cur = mesh(CG.box, MT(0xc83a2a, {roughness:0.8}), p, x, 1.6, 0.76); cur.scale.set(1.2, 1.1, 0.02); };
      for (let i = 0; i < 3; i++) { const cx = 3.4 + i * 2.8; mesh(CG.box, MT(0x7a8088, {roughness:0.5, metalness:0.3}), tug, cx, 0.75, 0).scale.set(2.3, 0.2, 1.6); for (const z of [-0.7, 0.7]) for (const x of [-0.8, 0.8]) W(tug, cx + x, 0.3, z, 0.3, 0.15);
        if (i === 1) uld(tug, cx); else { for (let k = 0; k < 5; k++) { const bg = suitcase(tug, [0x1d1d22, 0xa0202a, 0x2a4a7a, 0x3a3a3a, 0xc89a3a][(i + k) % 5]); bg.position.set(cx - 0.6 + (k % 3) * 0.6, 0.85 + (k > 2 ? 0.27 : 0), k > 2 ? 0.2 : -0.3); bg.rotation.set(Math.PI / 2, 0, (k % 2) * 0.3); bg.scale.setScalar(0.9); } }
        mesh(CG.box, Dk, tug, cx - 1.4, 0.6, 0).scale.set(0.6, 0.06, 0.06); }
      for (const [x, z] of [[-34, -37.05], [-34, -38.55], [-31.4, -50.35], [-36.6, -50.35]]) mesh(CG.box, Y, s, x, 0.15, z).scale.set(0.5, 0.25, 0.25);
      const crew = (x, z, ry, vest, pose) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g); const skin = MT([0x8a5a3a, 0x5a3a22, 0xc89a78][Math.floor(Math.random() * 3)], {roughness:0.7});
        const vt = canvasTex(64, 64, (c, w, h) => { c.fillStyle = vest; c.fillRect(0, 0, w, h); c.fillStyle = '#d8dce0'; c.fillRect(0, 30, w, 6); c.fillRect(0, 44, w, 6); c.fillRect(16, 0, 5, 30); c.fillRect(43, 0, 5, 30); });
        for (const sd of [-1, 1]) { const l = mesh(CG.cyl, MT(0x23283a, {roughness:0.8}), g, sd * 0.11, 0.45, 0); l.scale.set(0.085, 0.9, 0.09); mesh(CG.box, Dk, g, sd * 0.11, 0.05, 0.05).scale.set(0.12, 0.1, 0.26);
          const a = mesh(CG.cyl, stdMat({map:vt, roughness:0.7}), g, sd * 0.27, 1.18, 0); a.scale.set(0.065, 0.62, 0.065); a.rotation.z = sd * (pose ? 2.6 : 0.12); if (pose) a.position.y = 1.55; }
        const t = mesh(CG.cyl, stdMat({map:vt, roughness:0.7}), g, 0, 1.2, 0); t.scale.set(0.21, 0.7, 0.15); mesh(CG.sph, skin, g, 0, 1.72, 0).scale.set(0.12, 0.14, 0.13);
        for (const sd of [-1, 1]) { const ear = mesh(CG.cyl, MT(0xd8202a, {roughness:0.5}), g, sd * 0.13, 1.72, 0); ear.scale.set(0.05, 0.04, 0.05); ear.rotation.z = Math.PI / 2; } mesh(CG.box, MT(0xd8202a), g, 0, 1.86, 0).scale.set(0.26, 0.03, 0.04); return bake(g); };
      crew(-37.6, -31.8, 0.4, '#f6d21a'); crew(-38.2, -41.5, -1.2, '#ff7a1a'); crew(-36.5, -44.8, 2.2, '#f6d21a'); crew(-18.6, -43.8, 0.9, '#ff7a1a'); crew(-42.8, -46.2, 1.6, '#f6d21a'); crew(-33.2, -29.5, 3.1, '#ff7a1a', true); [bl, ct, ft, gpu, tug].forEach(bake); }
    for (const [x, z] of [[-26, -36], [-29, -36], [-40, -36], [-43, -36]]) mesh(CG.cone, MT(0xff6a1a, {roughness:0.6}), s, x, 0.35, z).scale.set(0.22, 0.7, 0.22);
    // the terminal: stone floor, roof arches with skylights, the glass front, tree columns, shops, the gate
    const tiles = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8dadd'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#cfd2d6' : '#dcdfe2'; g.fillRect(x * 128, y * 128, 128, 128); for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(120,120,130,${Math.random() * 0.12})`; g.beginPath(); g.moveTo(x * 128 + Math.random() * 128, y * 128); g.bezierCurveTo(x * 128 + Math.random() * 128, y * 128 + 40, x * 128 + Math.random() * 128, y * 128 + 90, x * 128 + Math.random() * 128, y * 128 + 128); g.stroke(); } }
      g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }); tiles.repeat.set(11, 6.5);
    const floorM = stdMat({map:tiles, roughness:0.16, metalness:0.05}); const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.01, 0); floor.receiveShadow = true; s.add(floor);
    { const band = new THREE.Mesh(new THREE.PlaneGeometry(44, 1.2), stdMat({color:0x2a3440, roughness:0.3})); band.rotation.x = -Math.PI / 2; band.position.set(0, 0.015, -4.6); s.add(band); }
    const ceilT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d9c3a0'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(x, 0, 2, h); } }); ceilT.repeat.set(30, 1);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), stdMat({map:ceilT, roughness:0.8})); ceil.rotation.x = Math.PI / 2; ceil.position.y = 12.5; s.add(ceil);
    const trussM = MT(0xeef0f2, {roughness:0.4, metalness:0.5});
    for (let x = -21; x <= 21; x += 6) { s.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x, 9.2, -13), V(x, 13.6, 0), V(x, 9.2, 13)), 24, 0.18, 8, false), trussM));
      const sk = mesh(CG.box, new THREE.MeshBasicMaterial({color:lin(0xeaf4ff)}), s, x + 3, 12.45, 0); sk.scale.set(1.2, 0.04, 24); sk.castShadow = false; }
    const frame = MT(0x3c434c, {roughness:0.35, metalness:0.7}), glassF = stdMat({color:0xbcd6e6, transparent:true, opacity:0.1, roughness:0.04, metalness:0.3, depthWrite:false});
    mesh(CG.box, glassF, s, 0, 6.25, -13).scale.set(44, 12.5, 0.05);
    for (let x = -22; x <= 22; x += 2.75) mesh(CG.box, frame, s, x, 6.25, -13).scale.set(0.07, 12.5, 0.12);
    for (const y of [0.15, 4.2, 8.4, 12.4]) mesh(CG.box, frame, s, 0, y, -13).scale.set(44, 0.08, 0.14);
    const backT = plaster('#ecebe6'); backT.repeat.set(6, 2); mesh(CG.box, stdMat({map:backT, roughness:0.9}), s, 0, 6.25, 13).scale.set(44, 12.5, 0.3);
    for (const x of [-22, 22]) mesh(CG.box, stdMat({map:backT, roughness:0.9}), s, x, 6.25, 0).scale.set(0.3, 12.5, 26);
    for (const x of [-12, 12]) for (const z of [-5.5, 5.5]) { const c = new THREE.Group(); c.position.set(x, 0, z); s.add(c); mesh(CG.cyl, MT(0xf4f4f2, {roughness:0.4}), c, 0, 3.5, 0).scale.set(0.42, 7, 0.42);
      for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.78, br = mesh(CG.cyl, trussM, c, Math.cos(a) * 1.0, 8.6, Math.sin(a) * 1.0); br.scale.set(0.14, 3.6, 0.14); br.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
      mesh(CG.box, stdMat({color:0x0d1622, emissive:0x2a6ab0, emissiveIntensity:0.5}), c, 0, 2.6, -0.44).scale.set(0.7, 1.2, 0.05); }
    [['CAFÉ', '#6a3a1e', -16, 'cafe'], ['DUTY FREE', '#1d2a44', -6, 'duty'], ['BOOKS', '#2a5a3a', 6, 'books'], ['CURIO · ART', '#8a3a1a', 16, 'curio']].forEach(([nm, col, x, kind]) => { const g = new THREE.Group(); g.position.set(x, 0, 12.7); s.add(g);
      mesh(CG.box, stdMat({color:0xffe6c0, emissive:0xffc080, emissiveIntensity:0.55}), g, 0, 2, 0.1).scale.set(7.4, 4, 0.1);
      shopGoods(g, kind);
      mesh(CG.box, glassF, g, 0, 2, -0.9).scale.set(7.4, 4, 0.04); for (const sx of [-3.7, 3.7]) mesh(CG.box, frame, g, sx, 2.2, -0.9).scale.set(0.12, 4.4, 0.16);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), new THREE.MeshBasicMaterial({map:canvasTex(460, 80, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3dc'; c.font = '700 46px Oswald, Arial Narrow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, h / 2 + 2); })}));
      sg.position.set(0, 4.7, -0.95); sg.rotation.y = Math.PI; g.add(sg); bake(g); });
    { const gd = new THREE.Group(); gd.position.set(9, 0, -9.6); s.add(gd); mesh(CG.box, MT(0xf2f2f2, {roughness:0.3}), gd, 0, 0.55, 0).scale.set(3.2, 1.1, 0.8); mesh(CG.box, MT(0x1d63c8, {roughness:0.4}), gd, 0, 0.35, 0.41).scale.set(3.2, 0.5, 0.02);
      const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshBasicMaterial({map:canvasTex(440, 180, (c, w, h) => { c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcc33'; c.font = '800 70px Oswald, sans-serif'; c.fillText('A1', 20, 75); c.fillStyle = '#fff'; c.font = '700 40px Inter, sans-serif'; c.fillText('WA801 · RIO', 140, 72); c.fillStyle = '#8fd0ff'; c.font = '600 30px Inter, sans-serif'; c.fillText('09:55', 140, 135); })}));
      gs.position.set(0, 2.6, 0.45); gd.add(gs); mesh(CG.cyl, frame, gd, 0, 1.6, 0.42).scale.set(0.05, 1.6, 0.05); }
    const seatM = MT(0x22262c, {roughness:0.5}), chrome = MT(0xb8bec6, {roughness:0.25, metalness:0.8}); st.seats = [];
    const seatG = new THREE.Group(); s.add(seatG); for (const [x0, z0] of [[-19.5, -5.8], [-19.5, -3.2], [13.5, -5.8], [13.5, -3.2]]) { mesh(CG.box, chrome, seatG, x0 + 2.8, 0.2, z0).scale.set(5.8, 0.06, 0.1); for (let i = 0; i < 9; i++) { const x = x0 + i * 0.66; mesh(CG.box, seatM, seatG, x, 0.45, z0).scale.set(0.58, 0.08, 0.52); const bk = mesh(CG.box, seatM, seatG, x, 0.78, z0 + 0.25); bk.scale.set(0.58, 0.6, 0.07); bk.rotation.x = -0.12; st.seats.push(V(x, 0, z0)); } } bake(seatG);
    { const cpT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#2a3446'; c.fillRect(0, 0, w, h); grain(c, w, h, 0.18, 2); c.strokeStyle = 'rgba(120,140,170,.25)'; c.lineWidth = 2; for (let i = 0; i < w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }); cpT.repeat.set(6, 4);
      for (const x0 of [-19.5, 13.5]) { const cp = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 5.2), stdMat({map:cpT, roughness:1})); cp.rotation.x = -Math.PI / 2; cp.position.set(x0 + 2.65, 0.02, -4.5); cp.receiveShadow = true; s.add(cp); }
      for (const [x, z] of [[-10.6, -6.2], [10.6, -6.2], [-10.6, 6.2], [10.6, 6.2]]) { const bn = new THREE.Group(); bn.position.set(x, 0, z); s.add(bn); st.bk.push(bn); [0x3a7a4a, 0x2a5aa8, 0x8a8e94].forEach((c, k) => { mesh(CG.box, MT(c, {roughness:0.4, metalness:0.3}), bn, (k - 1) * 0.42, 0.45, 0).scale.set(0.38, 0.9, 0.38); mesh(CG.box, MT(0x1a1a1a), bn, (k - 1) * 0.42, 0.91, 0).scale.set(0.3, 0.02, 0.2); }); }
      const tr = MT(0xb8bec6, {roughness:0.3, metalness:0.8}); for (let i = 0; i < 6; i++) { const t = new THREE.Group(); t.position.set(19 - i * 0.45, 0, 9.5); s.add(t); st.bk.push(t); mesh(CG.box, tr, t, 0, 0.35, 0).scale.set(0.6, 0.04, 1.1); mesh(CG.box, tr, t, 0, 0.75, -0.5).scale.set(0.6, 0.8, 0.04); mesh(CG.box, MT(0xd82a2a, {roughness:0.5}), t, 0, 1.15, -0.58).scale.set(0.62, 0.05, 0.05); for (const z of [-0.45, 0.45]) for (const x of [-0.25, 0.25]) { const w = mesh(CG.cyl, MT(0x111111), t, x, 0.08, z); w.scale.set(0.08, 0.05, 0.08); w.rotation.z = Math.PI / 2; } } }
    for (const [x, z] of [[-18, -11.4], [18.5, -11.6], [-20, 11], [20, 11], [-12, 0], [12, 0]]) { const g = VEG.pot({s:1.6, kind:'shrub', pot:0x3a3d42}); g.position.set(x, 0, z); s.add(g); VEG.rosette({into:g, n:9, len:1.5, y:1.1, up:true, kind:'broad', color:0x3f7a3f}); }
    const bd = new THREE.Group(); bd.position.set(0, 5.4, 7); s.add(bd); mesh(CG.box, MT(0x15181e, {roughness:0.4, metalness:0.4}), bd, 0, 0, 0.12).scale.set(8.8, 4.9, 0.28);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.5), new THREE.MeshBasicMaterial({color:0xffffff})); bp.rotation.y = Math.PI; bp.position.z = -0.03; bd.add(bp); st.boardPlane = bp; st.board = bd;
    mesh(CG.cyl, frame, bd, 0, -3.8, 0.12).scale.set(0.22, 3.4, 0.22); mesh(CG.box, frame, bd, 0, -5.4, 0.12).scale.set(1.4, 0.1, 1.4);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.7), new THREE.MeshBasicMaterial({map:textTex(['✈  GATES A1 – A9  →'], {w:512, h:72, bg:'#ffcc33', color:'#111', size:44})})); sg.position.set(-12, 7.2, 5.8); sg.rotation.y = Math.PI; s.add(sg);
    // travellers from the game's own cast: walking with their bags, sitting at the gate, watching the planes
    st.trav = []; st.npcs = [];
    [['geek', false, -11.9, 1, 1.15], ['lawyer', true, -12.3, -1, 1.25], ['engineer', false, 2.6, -1, 1.2], ['business', true, 4.2, 1, 1.3], ['student', false, 3.4, -1, 1.1], ['teacher', true, -11.6, 1, 1.05], ['artist', false, 2.0, 1, 1.0], ['rocker', true, -12.0, -1, 1.15]].forEach(([k, f, z, d, v], i) => {
      try { const w = npcWalker(s, k, f, -20 + i * 5.3, 0, z, d, v); w.bag = suitcase(s, [0x1d1d22, 0xa0202a, 0x2a4a7a, 0x3a3a3a, 0xc89a3a][i % 5]); st.trav.push(w); } catch (e) {} });
    [['retiree', true, 2], ['geek', true, 5], ['lawyer', false, 11], ['uni', false, 21], ['student', true, 24], ['engineer', false, 30]].forEach(([k, f, si]) => { try { const p = st.seats[si]; const base = ['geek', 'engineer', 'lawyer'].includes(k) ? 'business' : k; const c = makeChar(Object.assign(outfit(base, f), {npc:'npc_' + k})); c.keepLod = true; s.add(c.root); c.root.position.set(p.x, -0.38, p.z - 0.05); c.root.rotation.y = Math.PI;
      c.pose = {hip:[-1.5, -1.45], knee:[1.5, 1.45], sh:[-0.3, -0.9], el:[-0.5, -1.4], shz:[0.1, -0.1], headX:0.25}; st.npcs.push(c);
      const bg = suitcase(s, [0x2a4a7a, 0xa0202a, 0x3a3a3a, 0xc89a3a, 0x1d1d22, 0x2a7a6a][si % 6], {ext:0}); bg.position.set(p.x + 0.38, 0, p.z - 0.62); bg.rotation.y = 0.4 + si * 0.3; } catch (e) {} });
    [['skater', false, -6.5, -11.9], ['grandparent', true, -5.6, -12.0]].forEach(([k, f, x, z]) => { try { const c = makeChar(Object.assign(outfit(k === 'grandparent' ? 'grandma' : k, f), {npc:'npc_' + k})); c.keepLod = true; s.add(c.root); c.root.position.set(x, 0, z); c.root.rotation.y = Math.PI; c.stand = true; st.npcs.push(c); } catch (e) {} });
    st.upd.push((dt) => { st.trav.forEach(o => { const p = o.c.root.position; p.x += o.dir * o.v * dt; if (p.x > 21) p.x = -21; if (p.x < -21) p.x = 21; animChar(o.c, dt, o.v, 'walk'); const ok = typeof dragCase === 'function' && dragCase(o.c, o.bag, 0); o.bag.visible = ok && o.c.root.visible; });   // the case is in the hand, or not shown at all while the model loads
      st.npcs.forEach(c => animChar(c, dt, 0, c.stand ? 'idle' : 'pose')); });
    st.bk.forEach(bake);
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 5000);
    try { const rt = new THREE.WebGLCubeRenderTarget(256, {format:THREE.RGBFormat, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter}); const cc = new THREE.CubeCamera(0.5, 3000, rt); cc.position.set(0, 2.5, -3); s.add(cc); st.cube = {cc, rt, mats:[floorM]}; } catch (e) {}
    return st;
  }

  // ================================================================ the film
  const TXT = (k) => { const v = T('opening.' + k); return typeof v === 'string' && v !== 'opening.' + k ? v : ''; };
  const TOAST = {rio:'Saúde!', amazon:'Tim-tim!', houston:'Cheers!', barcelona:'Bsaha! Salut!', paris:'À la vôtre !', ba:'¡Salud!', delhi:'जय हो! Jai ho!', china:'干杯! Gānbēi!', geneva:'Santé, Prost, Salute!'};
  const FLIGHTS = [['07:40', 'WA212', 'houston', 'A3'], ['08:05', 'WA330', 'barcelona', 'A5'], ['08:20', 'WA118', 'paris', 'A6'], ['08:35', 'WA471', 'delhi', 'A2'], ['08:50', 'WA590', 'china', 'A8'],
    ['09:10', 'WA264', 'geneva', 'A7'], ['09:25', 'WA905', 'ba', 'A4'], ['09:40', 'WA802', 'amazon', 'A9'], ['09:55', 'WA801', 'rio', 'A1']];
  function seatPose(c) { if (c.pose) return c.pose; const j = (ORDER.indexOf(c.id) * 0.37) % 1; return (c.pose = {hip:[-1.5, -1.5], knee:[1.55 + j * 0.1, 1.5], sh:[-0.5 - j * 0.15, -0.45], el:[-1.2 - j * 0.15, -1.25], shz:[0.12, -0.12], lean:0.06, headX:0, headY:0, by:0, twist:0}); }
  // every model sits on its own chair: once its body has loaded, its hip joints are lifted to a hand's breadth above the cushion top (the chair's seat
  // is at 0.43, a café chair's height), and if its ankles then hang in the air the thighs slope down a little (less hip flexion, the shins kept upright) towards the floor
  const SEAT_TOP = 0.43, FLESH = 0.085, ANKLE = 0.085;
  function fitSeat(c) { const sk = c.glbSk; if (!sk || c.seatFit || !c.root.parent) return; c.seatFit = true;
    const P = seatPose(c), par = c.root.parent, y0 = c.root.position.y, k0 = P.knee.slice(), bn = n => sk.skeleton.bones.find(b => b.name === n), hips = bn('hips'), feet = [bn('foot_n'), bn('foot_p')], v = V(0, 0, 0);
    if (!hips || !feet[0] || !feet[1]) return;
    const yOf = b => { b.getWorldPosition(v); return par.worldToLocal(v).y; };
    const measure = () => { for (let i = 0; i < 40; i++) animChar(c, 0.05, 0, 'pose'); c.root.updateMatrixWorld(true); return {hip:yOf(hips), ankle:Math.min(yOf(feet[0]), yOf(feet[1]))}; };
    try { let best = null; for (let h = -1.5; h < -1.19; h += 0.05) { P.hip = [h, h]; P.knee = [k0[0] + h + 1.5, k0[1] + h + 1.5]; c.root.position.y = y0; const m = measure(), lift = SEAT_TOP + FLESH - m.hip, a = m.ankle + lift;
        if (window.SEATDBG) console.log('fit', c.id, h.toFixed(2), m.hip.toFixed(3), m.ankle.toFixed(3), lift.toFixed(3));
        if (!best || a < best.a - 0.004) best = {h, lift, a}; if (a <= ANKLE + 0.01) break; }   // the most upright thighs that still put the feet down (or as near the floor as these legs reach)
      const h = best.h; P.hip = [h, h]; P.knee = [k0[0] + h + 1.5, k0[1] + h + 1.5]; c.root.position.y = y0 + best.lift;
    } catch (e) { console.warn('fitSeat', e); c.root.position.y = y0; } }
  const _p = V(0, 0, 0), _q = new THREE.Quaternion(), _s = V(1, 1, 1);
  function upright(g) {   // a held glass stays upright and life-size whatever the hand bone does
    const par = g.parent; if (!par) return; par.updateWorldMatrix(true, false); par.matrixWorld.decompose(_p, _q, _s); const want = _p.clone();
    g.quaternion.copy(_q).invert(); g.scale.set(1 / _s.x, 1 / _s.y, 1 / _s.z); g.position.copy(par.worldToLocal(want)); }
  function headOf(c, out) { if (c.headAnchor) { c.headAnchor.getWorldPosition(out); return out; } return out.copy(c.root.position).add(V(0, 1.2, 0)); }
  function lerpAngleO(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
  const summerGlb = u => u && u.replace(/\.glb$/, '_summer.glb');   // models/<hero>_summer.glb: the same hero in holiday clothes (hostel scenes only)
  function play(onDone) {
    const K = CINE._k, was = K.hideHud(); E.state = 'cine';
    K.mountUI(`<div style="position:absolute;inset:0;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%)"></div>
      <div id="opFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .4s"></div>
      <div style="position:absolute;left:0;right:0;top:0;height:8.5vh;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:8.5vh;background:#000"></div>
      <div id="opTitle" style="position:absolute;left:0;right:0;top:22%;text-align:center;opacity:0;transition:opacity 1.2s;text-shadow:0 2px 22px rgba(0,0,0,.6)"><div id="opTitleA" style="font:700 clamp(32px,6.6vw,80px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.14em"></div>
        <div style="width:min(40vw,380px);height:3px;margin:14px auto 10px;background:linear-gradient(90deg,transparent,#ffb24a,transparent)"></div><div id="opTitleB" style="font:600 clamp(13px,1.8vw,19px) Inter,sans-serif;letter-spacing:.28em;opacity:.92"></div></div>
      <div id="opWho" style="position:absolute;left:24px;top:calc(8.5vh + 18px);opacity:0;transform:translateX(-20px);transition:opacity .45s,transform .45s"><div id="opWhoA" style="display:inline-block;background:var(--ac);color:var(--aci);padding:4px 30px 6px 16px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%);text-transform:uppercase;font:700 clamp(16px,2.2vw,24px) Oswald,sans-serif;letter-spacing:.05em;box-shadow:0 4px 16px rgba(0,0,0,.35)"></div><br>
        <div id="opWhoB" style="margin-top:4px;display:inline-block;background:rgba(10,14,24,.78);padding:3px 12px;font:600 clamp(12px,1.4vw,15px) Inter,sans-serif"></div></div>
      <div style="position:absolute;left:0;right:0;bottom:calc(8.5vh + 14px);display:flex;justify-content:center"><div id="opLine" style="display:none;background:rgba(10,14,24,.8);max-width:min(80vw,880px);padding:10px 18px;border-radius:6px;font:600 clamp(14px,2vw,20px)/1.42 Inter,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3)"></div></div>
      <div id="opPhoto" style="position:absolute;left:50%;top:46%;width:min(46vw,560px);padding:12px 12px 46px;background:#fbfaf6;box-shadow:0 18px 50px rgba(0,0,0,.55);transform:translate(-50%,-50%) rotate(-4deg) scale(.6);opacity:0;transition:opacity .5s,transform .7s cubic-bezier(.2,.9,.25,1.2);color:#222">
        <img id="opPhotoImg" style="width:100%;display:block;aspect-ratio:16/9;object-fit:cover;background:#ccc"><div id="opPhotoCap" style="position:absolute;left:0;right:0;bottom:10px;text-align:center;font:600 22px 'Segoe Print','Comic Sans MS',cursive"></div></div>
      <div id="opFlash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s"></div>${K.skipHint()}`);
    const urls = ORDER.map(id => { const P = PHASES.find(p => p.id === id); return P && summerGlb(P.hero.glb); }).filter(Boolean);   // the hostel: the summer models first
    op = {t:0, ready:false, beats:null, k:-1, bt:0, cam:null, scene:null, seen:{}};
    let waiting = urls.length; const go = () => { if (!op || op.ready) return; try { start(); } catch (e) { console.error(e); K.end(); } };
    urls.forEach(u => glbTemplate(u, () => { if (--waiting <= 0) setTimeout(go, 60); })); setTimeout(go, 12000);   // the nine models first (a black screen meanwhile), never more than 12 s
    if (!urls.length) setTimeout(go, 60);
    const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), look = V(0, 0, 0);
    function start() {
      const A = op.A = buildTerrace(), B = op.B = buildAirport(); op.ready = true; op.scene = A.scene; op.cam = A.cam;
      B.chars = {}; for (const id of ORDER) { const P = PHASES.find(p => p.id === id); if (!P) continue; try { const c = makeChar(Object.assign({}, P.hero, {extras:(P.hero.extras || []).filter(e => e === 'scarf'), instrument:null, guitar:false, noPack:true}));   // the airport, next morning: the travel clothes (these models load while the hostel plays)
        c.keepLod = true; c.id = id; c.root.visible = false; c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = c.lodMid = true; B.chars[id] = c; } catch (e) { console.warn(e); } }
      Object.values(A.chars).forEach(c => { seatPose(c);
        try { const T2 = giveTools(c); Object.keys(T2).forEach(n => T2[n].visible = false); const dc = A.drinkCol[c.id]; const g = dc[1] === 'w' ? wineGlass(dc[0]) : tumbler(dc[0]); g.visible = false; c.handR.add(g); T2.glass = g; c.hGlass = g; if (c.glb) glbAdoptTools(c); } catch (e) { console.warn(e); } });
      for (const X of [A, B]) if (X.cube) { try { const hid = (X.cube.hide || []).concat(X === A ? Object.values(A.chars).map(c => c.root) : []); hid.forEach(o => o.visible = false); X.cube.cc.update(renderer, X.scene); hid.forEach(o => o.visible = true); applyEnv(X.scene, X.cube.rt.texture); } catch (e) {} }
      if (B.cube) { try { B.cube.mats.forEach(m => { m.envMap = B.cube.rt.texture; m.envMapIntensity = 0.55; m.needsUpdate = true; }); } catch (e) {} }
      // the beats, from the script: [who, text, flags]
      const S = T('opening.script'), L = [{kind:'est', d:11}]; let place = 'terrace', capN = 0;
      (Array.isArray(S) ? S : []).forEach(row => { const [who, text, fl] = row, last = L[L.length - 1];
        if (who === '@toast') L.push({kind:'toast', d:ORDER.length * 0.62 + 2.0});
        else if (who === '@selfie') L.push({kind:'selfie', d:5.4});
        else if (who === '@airport') { place = 'airport'; L.push({kind:'cut', d:1.0}); }
        else if (who === '@leave') L.push({kind:'leave', d:5.0});
        else if (who === '@plane') L.push({kind:'plane', d:3.6});
        else if (who === '-') { if (place === 'airport') { if (last.kind === 'plane') { last.text = text; last.d = Math.max(last.d, 7.2); } else L.push({kind:'board', text}); } else L.push({kind:capN++ === 0 ? 'est2' : 'wide', text}); }
        else if (who === 'all') L.push({kind:'toastAll', text, x:{all:true}});
        else L.push({kind:place === 'airport' ? (last.kind === 'leave' || last.kind === 'farewell' ? 'farewell' : 'group') : 'cu', who, text, laugh:fl === 'laugh'}); });
      L.push({kind:'black', d:2.4});
      L.forEach(b => { if (!b.d) b.d = b.text ? 1.25 + b.text.length * (/[　-鿿]/.test(b.text) ? 0.12 : 0.036) : 3; if (b.laugh) b.d += 0.6; });   // reading time (Chinese: per character); a joke leaves room for the laugh
      op.total = L.reduce((a, b) => a + b.d, 0); op.beats = L; op.k = -1;
      M.play('capeHostel'); M.preload('capeAirport'); try { SFX.pack('amb_rio_beach'); SFX.pack('amb_geneva_hall'); SFX.ambOverride = {name:'amb_rio_beach', v:0.32}; } catch (e) {}
      for (const X of [A, B]) X.scene.traverse(o => { if (o.isMesh && o.castShadow && o.material && o.material.transparent && o.material.opacity < 0.6) o.castShadow = false; });   // glass lets the sun through
      for (const X of [A, B]) try { FXP.enrich(X.scene); } catch (e) { console.warn('finish', e); }
      setTimeout(() => { try { if (typeof VXG !== 'undefined' && !VXG.ready) VXG.load(() => {}); } catch (e) {} }, 1500);   // the vehicle models load meanwhile, so Rio starts at once after the film
    }
    const showTitle = (a, b) => { $('opTitleA').textContent = a || ''; $('opTitleB').textContent = b || ''; $('opTitle').style.opacity = a ? 1 : 0; };
    const showWho = (id) => { const w = $('opWho'); if (!id) { w.style.opacity = 0; w.style.transform = 'translateX(-20px)'; return; } $('opWhoA').textContent = T(id + '.hero'); $('opWhoB').textContent = TXT('from_' + id) || T(id + '.city'); w.style.opacity = 1; w.style.transform = 'none'; };
    const enter = (b) => {
      const el = $('opLine'); if (b.text && b.kind !== 'toast') { el.style.display = ''; el.textContent = ''; el.style.borderLeft = b.who ? '4px solid var(--ac)' : 'none'; el.style.fontStyle = b.who || (b.x && b.x.all) ? 'normal' : 'italic'; } else el.style.display = 'none';
      showTitle(b.kind === 'est' ? TXT('place') : '', b.kind === 'est' ? TXT('placeSub') : '');
      const first = b.who && !op.seen[b.who]; if (b.who) op.seen[b.who] = true; const keep = b.kind === 'cu' && (first || op.whoUp === b.who) ? b.who : null; showWho(keep); op.whoUp = keep;
      if (!(b.kind === 'cu' && op.cuWho === b.who)) { op.cuT = 0; op.cuSide = (op.cuSide || 1) * -1; } op.cuWho = b.kind === 'cu' ? b.who : null;
      if (b.kind === 'cut') $('opFade').style.opacity = 1;
      if (['board', 'cut', 'est', 'est2', 'wide', 'plane', 'toast', 'selfie', 'leave'].includes(b.kind)) op.shotT = 0;
      if (b.kind === 'board' && op.scene !== op.B.scene) { op.scene = op.B.scene; op.cam = op.B.cam; standAt(); $('opFade').style.opacity = 0; M.play('capeAirport'); try { SFX.ambOverride = {name:'amb_geneva_hall', v:0.42}; } catch (e) {} }   // the morning: the airport song
      if (b.kind === 'toast') Object.values(op.A.chars).forEach(c => { c.toastAt = 0.35 + ORDER.indexOf(c.id) * 0.55; c.said = false; });
      if (b.kind === 'black') { $('opFade').style.opacity = 1; showTitle(''); }
      if (b.laugh) op.laughAt = b.d - 1.25;
      { const CS = op.scene === op.A.scene ? op.A.chars : op.B.chars, sc = b.who && CS[b.who]; if (sc) { sc.sayText = b.text; sc.sayDur = b.d - (b.laugh ? 1.3 : 0.45); } if (b.kind === 'toastAll') Object.values(CS).forEach(c => { c.sayText = b.text; c.sayDur = 1.6; }); }   // the mouth follows the words of the line
      sfx(b.who ? 700 : 520, 0.05, 'sine', 0.025);
    };
    function standAt() {   // at the airport: a loose huddle by the glass front
      Object.values(op.A.chars).forEach(c => c.root.visible = false); const C = op.B.chars; ORDER.forEach((id, i) => { const c = C[id]; if (!c) return; op.B.scene.add(c.root); c.pose = null; if (c.tools) Object.values(c.tools).forEach(t => t.visible = false);
        const a = -1.25 + i / (ORDER.length - 1) * 2.5, jit = [0.1, -0.15, 0.05, -0.1, 0.12, -0.05, 0.08, -0.12, 0][i]; c.home = V(Math.sin(a) * 2.9 + jit, 0, -9.3 + 2.1 * (1 - Math.cos(a)) + jit); c.root.position.copy(c.home); c.root.rotation.y = Math.atan2(-c.home.x, -6.0 - c.home.z); c.walkTo = null; c.root.visible = true; }); }
    const camSet = (p, a, f) => { const cam = op.cam; cam.position.copy(p); cam.lookAt(a); if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } };
    const shake = (t, k) => tmp2.set(Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9) * 0.25, Math.sin(t * 1.7 + 1) * 0.5, Math.sin(t * 1.1 + 2) * 0.5).multiplyScalar(k);
    K.begin({
      skipTo() { K.end(); },
      cleanup() { K.restoreHud(was); try { SFX.ambOverride = null; } catch (e) {} if (op) { [op.A, op.B].forEach(st => st && st.scene && st.scene.traverse(o => { if (o.isMesh && o.geometry && !Object.values(CG).includes(o.geometry)) o.geometry.dispose(); }));
        for (const X of [op.A, op.B]) if (X && X.env) try { X.env.dispose(); } catch (e) {}
        if (op.B && op.B.cube) try { op.B.cube.rt.dispose(); } catch (e) {} if (op.A) Object.values(op.A.chars).concat(Object.values((op.B && op.B.chars) || {})).forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); }); } op = null; },
      done() { onDone && onDone(); },
      update(dt) {
        this.t += dt; if (!op || !op.ready || !op.beats) return; const t = (op.t += dt); op.shotT = (op.shotT || 0) + dt; op.cuT = (op.cuT || 0) + dt;
        if (op.k < 0 || op.bt >= op.beats[op.k].d) { if (op.k + 1 >= op.beats.length) return K.end(); op.k++; op.bt = 0; enter(op.beats[op.k]); }
        const b = op.beats[op.k], u = clampc(op.bt / b.d, 0, 1); op.bt += dt; if (b.kind === 'est' && u > 0.58 && $('opTitle').style.opacity !== '0') $('opTitle').style.opacity = 0;
        if (op.k === 0) $('opFade').style.opacity = Math.max(0, 1 - Math.max(0, t - 0.3) / 1.8).toFixed(3);
        else if (b.kind !== 'cut' && b.kind !== 'black' && $('opFade').style.opacity !== '0') $('opFade').style.opacity = 0;
        if (b.text && b.kind !== 'toast') { const el = $('opLine'), sh = Math.min(b.text.length, Math.floor(op.bt * 46)), who = b.who ? T(b.who + '.hero') + ': ' : (b.x && b.x.all ? TXT('all') + ': ' : ''); const full = who + b.text.slice(0, sh); if (el.textContent !== full) el.textContent = full; }
        const talking = b.who && op.bt < b.d - (b.laugh ? 1.3 : 0.45);
        (op.A.upd || []).forEach(f => f(dt, t)); (op.B.upd || []).forEach(f => f(dt, t));
        const terrace = op.scene === op.A.scene, C = terrace ? op.A.chars : op.B.chars, list = Object.values(C), spk = b.who ? C[b.who] : null;
        const laughing = b.laugh && op.bt > op.laughAt && op.bt < op.laughAt + 1.5, lq = laughing ? Math.sin((op.bt - op.laughAt) / 1.5 * Math.PI) : 0;
        if (terrace) list.forEach(c => { fitSeat(c); const P = seatPose(c), me = c === spk, k = Math.min(1, dt * 5);
          P.lean = 0.06 + Math.sin(t * 0.9 + c.x0) * 0.012; P.by = 0;
          if (me && talking) { c.talkT = 0.15; const g1 = Math.abs(Math.sin(t * 2.6 + c.x0)), g2 = Math.sin(t * 1.7 + c.x0); P.sh[1] += (-0.8 - 0.35 * g1 - P.sh[1]) * k; P.el[1] += (-1.3 + 0.25 * g2 - P.el[1]) * k; P.shz[1] += (-0.22 - 0.1 * g1 - P.shz[1]) * k; P.sh[0] += (-0.55 - 0.15 * Math.abs(g2) - P.sh[0]) * k; P.headX = 0.04 * Math.sin(t * 3.1); P.twist = 0.05 * Math.sin(t * 0.8); }
          else { P.sh[1] += (-0.45 - P.sh[1]) * k; P.el[1] += (-1.25 - P.el[1]) * k; P.shz[1] += (-0.12 - P.shz[1]) * k; P.sh[0] += (-0.5 - P.sh[0]) * k; P.twist *= 0.95; P.headX *= 0.9; }
          if (laughing && !me) { P.lean -= 0.14 * lq; P.by = Math.abs(Math.sin(t * 15 + c.x0)) * 0.018 * lq; P.headX = -0.22 * lq; c.talkT = 0.12; if (c.sayText !== 'ha ha ha ha') { c.sayText = 'ha ha ha ha'; c.sayDur = 1.4; } }
          let want = 0; if (spk && !me) want = clampc(Math.atan2(spk.root.position.x - c.root.position.x, Math.abs(spk.root.position.z - c.root.position.z) + 0.6) * (c.side < 0 ? 1 : -1), -0.9, 0.9);
          if (b.kind === 'selfie') want = clampc(Math.atan2(-3.0 - c.root.position.x, 1.0) * (c.side < 0 ? 1 : -1), -0.95, 0.95) * 0.75;
          P.headY += (want - P.headY) * Math.min(1, dt * 3);
          const raise = b.kind === 'toast' ? clampc((op.bt - (c.toastAt || 0)) / 0.45, 0, 1) : b.kind === 'toastAll' ? 1 : 0; c.raise = (c.raise || 0) + (raise - (c.raise || 0)) * Math.min(1, dt * 6);
          if (c.raise > 0.01) { const r = ease(c.raise), clink = b.kind === 'toastAll' ? Math.sin(op.bt * 6) * 0.06 : 0; P.sh[1] += (-1.6 + clink - P.sh[1]) * r; P.el[1] += (-0.55 - P.el[1]) * r; P.shz[1] += (-0.05 - P.shz[1]) * r; }
          const showG = c.raise > 0.3; if (c.hGlass && c.hGlass.visible !== showG) { c.hGlass.visible = showG; const tg = op.A.glasses[c.id]; if (tg) tg.visible = !showG; }
          if (b.kind === 'toast' && c.toastAt && op.bt > c.toastAt + 0.1 && !c.said) { c.said = true; c.talkT = 0.8; c.sayText = TOAST[c.id]; c.sayDur = 0.8; if (c.id === ORDER[ORDER.length - 1]) { sfx(2400, 0.06, 'sine', 0.05); setTimeout(() => sfx(2900, 0.06, 'sine', 0.05), 90); setTimeout(() => sfx(2650, 0.05, 'sine', 0.04), 170); } }
          if (b.kind === 'toastAll') c.talkT = op.bt < 1.6 ? 0.2 : 0;
          // the selfie: Thiago holds the phone up at arm's length, everyone leans towards it
          const nx = op.beats[op.k + 1], sf = b.kind === 'selfie' || (b.kind === 'cu' && c.id === 'rio' && nx && nx.kind === 'selfie' && op.bt > b.d * 0.55);
          if (c.id === 'rio') { const ph = c.tools && c.tools.phone; c.sf = (c.sf || 0) + ((sf ? 1 : 0) - (c.sf || 0)) * Math.min(1, dt * 5); if (c.sf > 0.02) { const r = ease(c.sf); P.sh[1] += (-2.35 - P.sh[1]) * r; P.el[1] += (-0.25 - P.el[1]) * r; P.shz[1] += (0.35 - P.shz[1]) * r; }
            if (ph) { const on = c.sf > 0.4; if (ph.visible !== on) { ph.visible = on; const S2 = CINE.SELFIE.phone; ph.rotation.set(S2[0], S2[1], S2[2]); } } }
          else if (b.kind === 'selfie') { P.lean += 0.06; P.twist = clampc((-2.6 - c.root.position.x) * 0.03, -0.18, 0.18) * (c.side < 0 ? 1 : -1); }
          animChar(c, dt, 0, 'pose'); if (c.hGlass && c.hGlass.visible) upright(c.hGlass); });
        else list.forEach(c => { const me = c === spk;
          if (c.walkTo) { tmp.copy(c.walkTo).sub(c.root.position); tmp.y = 0; const d = tmp.length(); if (d > 0.2) { c.root.position.addScaledVector(tmp.normalize(), Math.min(d, dt * 1.35)); c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.atan2(tmp.x, tmp.z), 1 - Math.exp(-dt * 6)); animChar(c, dt, 1.35, 'walk'); }
            else if (c.id === 'rio') { c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.PI, 1 - Math.exp(-dt * 4)); animChar(c, dt, 0, 'idle'); } else c.root.visible = false; return; }
          if (me && talking) c.talkT = 0.15; if (laughing && !me) { c.talkT = 0.1; if (c.sayText !== 'ha ha ha ha') { c.sayText = 'ha ha ha ha'; c.sayDur = 1.4; } }
          if (spk && !me && c.home) c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.atan2(spk.root.position.x - c.root.position.x, spk.root.position.z - c.root.position.z), 1 - Math.exp(-dt * 2));
          animChar(c, dt, 0, b.kind === 'leave' && op.bt < 1.8 ? 'greet' : laughing && !me && lq > 0.4 ? 'cheer' : me && talking ? 'talk' : 'idle'); });
        if (b.kind === 'toast') { const el = $('opLine'); const said = ORDER.filter(id => C[id] && C[id].said).map(id => TOAST[id]); el.style.display = said.length ? '' : 'none'; el.style.borderLeft = 'none'; el.style.fontStyle = 'normal'; el.textContent = said.join('  ·  '); }
        if (b.kind === 'leave') ORDER.forEach((id, i) => { const c = C[id]; if (!c || c.walkTo || id === 'rio') return; if (op.bt > 1.4 + (ORDER.length - 1 - i) * 0.36) { const left = c.home.x < 0; c.walkTo = V(left ? -16 - i : 16 + i, 0, 1 + (i % 3) * 2); } });
        if (b.kind === 'plane' && C.rio && !C.rio.walkTo) { C.rio.walkTo = V(0.5, 0, -12.2); op.B.trav.forEach(o => { if (o.c.root.position.z < -11) { o.c.root.visible = false; o.bag.visible = false; } }); }
        { const f = op.B.fly; if (b.kind === 'plane' || b.kind === 'black') { const q = clampc(op.shotT / 7.2, 0, 1); f.position.x = -240 + q * q * 420; const air = Math.max(0, f.position.x + 20); f.position.y = 3.6 + air * air * 0.0016 + air * 0.06; f.rotation.z = Math.min(0.17, air * 0.004); f.userData.gear.visible = f.position.y < 20; }
          [op.B.parked, f, op.B.other].forEach(P => { if (P.userData.beacon) P.userData.beacon.material.opacity = Math.sin(t * 6) > 0.6 ? 1 : 0.05; }); }
        // the camera
        const sp = spk ? headOf(spk, V()) : null; const hand = shake(t, 0.04);
        switch (b.kind) {
          case 'est': { /* low over the breaking waves against the sun, back across the beach, over the rail and round to the table */ const PT = [[31, -2.95, -56], [24, -2.7, -49], [12, -1.7, -33], [1.5, 0.9, -13], [-4.4, 2.1, -4.9], [-5.6, 2.35, -2.6], [-6.4, 2.6, -1.4]], w = ease(clampc(u / 0.98, 0, 1)) * (PT.length - 1), k = Math.min(PT.length - 2, w | 0), f = w - k, G = i => PT[clampc(i, 0, PT.length - 1)], cr = a => { const p0 = G(k - 1)[a], p1 = G(k)[a], p2 = G(k + 1)[a], p3 = G(k + 2)[a]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
            const e = ease(clampc((u - 0.56) / 0.44, 0, 1)); tmp.set(cr(0), cr(1), cr(2)).add(hand); const dir = (x, y, z) => { const dx = x - tmp.x, dy = y - tmp.y, dz = z - tmp.z; return [Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; }, a = dir(150, 14, -460), q = dir(-0.3, 0.95, 0.2), ya = a[0] + (q[0] - a[0]) * e, pi = a[1] + (q[1] - a[1]) * e; camSet(tmp, look.set(tmp.x + Math.sin(ya) * Math.cos(pi) * 9, tmp.y + Math.sin(pi) * 9, tmp.z - Math.cos(ya) * Math.cos(pi) * 9), 46 - 2 * e); break; }
          case 'est2': { const e = ease(clampc(op.shotT / 9, 0, 1)); camSet(tmp.set(-37 + e * 9, 10.5 - e * 1.5, -62 + e * 12), look.set(-1 + e, 15 - e * 4, 6), 40); break; }
          case 'wide': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(5.9 - e * 1.4, 2.4 - e * 0.35, 3.3 - e * 0.5).add(hand), look.set(-0.6, 0.95, 0), 44); break; }
          case 'cu': { const sd = spk.side, x = spk.x0, push = ease(clampc(op.cuT / 11, 0, 1)), off = op.cuSide * 0.07; camSet(tmp.set(x + off, 1.44 - push * 0.03, -sd * (1.78 - push * 0.22)).add(hand), look.set(x + off * 0.3, sp.y - 0.1, sd * TZ), 31 - push * 4); break; }
          case 'toast': case 'toastAll': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(-5.0 + e * 0.5, 1.9 + e * 0.1, 0.6 + e * 0.2).add(hand), look.set(0.4, 1.0, 0), 44 - e * 4); break; }
          case 'selfie': { const hp = headOf(C.rio, V()); camSet(tmp.set(hp.x - 0.5, hp.y + 0.5, hp.z + 0.3), look.set(0.8, 0.98, 0.0), 62); break; }
          case 'cut': break;
          case 'board': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(1.4 - e * 1.4, 1.65 + e * 0.35, 1.0 - e * 0.8).add(hand), look.set(0, 5.1, 7), 46 - e * 8); break; }
          case 'group': case 'farewell': { const h = headOf(spk || C.rio, V()); camSet(tmp.set(h.x * 0.6 + Math.sin(t * 0.25) * 0.25, 1.62, -3.6 + Math.sin(t * 0.2) * 0.2).add(hand), look.set(h.x * 0.9, h.y - 0.12, h.z), 27); break; }
          case 'leave': { const e = ease(u); camSet(tmp.set(0.4, 1.7, -1.4 + e * 0.8).add(hand), look.set(0, 1.1, -8), 50); break; }
          case 'plane': case 'black': { const f = op.B.fly.position, w = ease(clampc((f.x + 160) / 140, 0, 1)) * 0.3; look.set(-30 * (1 - w) + f.x * w, 9 * (1 - w) + f.y * w, -170); camSet(tmp.set(2.6, 1.6, -7.8).add(hand), look, 46); break; }
        }
        if (b.kind === 'board' || b.kind === 'group' || b.kind === 'farewell') { const blink = Math.floor(t * 1.6) % 2 === 0; if (op.blink !== blink || !op.B.boardPlane.material.map) { op.blink = blink; const old = op.B.boardPlane.material.map;
          op.B.boardPlane.material.map = boardTex(FLIGHTS.map(f => [f[0], f[1], (TXT('to_' + f[2]) || T(f[2] + '.city')).toUpperCase(), f[3], f[2] === 'houston' ? TXT('boarding') : TXT('onTime')]), TXT('departures'), 'CPT · ' + TXT('cpt'), 0, blink); op.B.boardPlane.material.needsUpdate = true; old && old.dispose(); } }
        if (b.kind === 'selfie') { if (op.bt > 2.0 && !op.flashed) { op.flashed = true; op.wantShot = true; sfx(1800, 0.05, 'square', 0.05); sfx(900, 0.1, 'triangle', 0.04); }
          if (op.bt > 2.3 && !op.shown && op.shot) { op.shown = true; const ph = $('opPhoto'); $('opPhotoImg').src = op.shot; $('opPhotoCap').textContent = TXT('photoCap'); ph.style.opacity = 1; ph.style.transform = 'translate(-50%,-50%) rotate(-4deg) scale(1)'; } }
        else if (op.shown && !op.hid && b.kind !== 'cu') { op.hid = true; $('opPhoto').style.opacity = 0; }
        else if (op.shown && !op.hid && op.bt > b.d - 0.4) { op.hid = true; $('opPhoto').style.opacity = 0; }
      },
      render() { if (!op || !op.ready || !op.scene) { renderer.setClearColor(0x000000, 1); renderer.clear(); return; }
        const W = innerWidth, H = innerHeight; op.cam.aspect = W / H; op.cam.updateProjectionMatrix(); renderer.setViewport(0, 0, W, H);
        { const b = op.beats && op.beats[op.k], X = op.scene === op.A.scene ? op.A : op.B, C = X.chars || {}, sp = b && b.who && C[b.who], q = b && b.kind; let D = null; if (sp) { const h = headOf(sp, V()), d = h.distanceTo(op.cam.position); D = [q === 'cu' ? 0.7 : 0.6, d, q === 'cu' ? 1.0 : 1.4]; } else if (q === 'toast' || q === 'toastAll') D = [0.55, 4.6, 2.2]; else if (q === 'wide') D = [0.45, 6, 3]; else if (q === 'leave') D = [0.45, 6.5, 3.5];
          FXP.render({scene:op.scene, cam:op.cam, look:X.look, sun:X.sun, dof:D}); }
        if (op.wantShot) { op.wantShot = false; try { const c = renderer.domElement, w = 640, h = 360, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const sw = c.width, sh = sw * 9 / 16; g.drawImage(c, 0, (c.height - sh) / 2, sw, sh, 0, 0, w, h);
          op.shot = cv.toDataURL('image/jpeg', 0.86); window.EOWT_SELFIE = op.shot; try { localStorage.setItem('eowt_selfie', op.shot); } catch (e) {} } catch (e) { console.error(e); }
          const fl = $('opFlash'); fl.style.transition = 'none'; fl.style.opacity = 1; setTimeout(() => { fl.style.transition = 'opacity .6s'; fl.style.opacity = 0; }, 60); } }
    });
  }
  return {play, buildTerrace, buildAirport, ORDER, SEAT, active:() => !!op, _op:() => op, photo:() => window.EOWT_SELFIE || (() => { try { return localStorage.getItem('eowt_selfie'); } catch (e) { return null; } })()};
})();
window.OPENING = OPENING;
