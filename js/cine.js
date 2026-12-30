// Cutscene toolkit (no network, no tracking): a TV-news intro for a map and a hero-to-hero scene between maps.
//  CINE.news(P, onDone)  — the map itself is the "footage": the camera flies over it while a news anchor, in a studio window, reads the context and the missions
//  CINE.call(i, onDone)  — hero of map i, in the local scenery, talks with the hero of the next map (shown in a video window); subtitles, camera cuts
// Every film can be skipped, except the two of the end of the game, which can only be sped up (js/skip.js). If something fails the old screens are used instead.
const CINE = (() => {
  const clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => x * x * (3 - 2 * x);
  let run = null, studio = null, pip = null;

  // ---------------- the studio window (a second, tiny scene drawn in a corner of the screen)
  function rnd(seed) { let x = seed | 0 || 1; return () => (x = (x * 1664525 + 1013904223) | 0, ((x >>> 0) % 10000) / 10000); }
  function canv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const buildNewsStudio = label => STUDIO.build(label);   // js/studio.js
  // The scenery behind a hero on a call: a large picture taken inside her or his own map as it is today, with the distance of every point of it (js/cinebg → textures/cine: <id>.jpg, <id>.png). The picture is
  // laid over a relief built from those distances, so near and far move apart as the lens moves, and the light on the hero is the light of that place.
  const BGC = {fov:50, y:1.45, z:3.0, ly:1.35};   // the lens the pictures were taken with, in the space of this little scene
  function buildBackdropScene(id) {
    const s = new THREE.Scene(), L = (window.CINE_LIGHT || {})[id] || {}, sun = L.sun || [0.4, 0.7, 0.6];
    s.add(new THREE.HemisphereLight(L.hs || 0xffffff, L.hg || 0x8a8f99, L.h || 0.85)); const d = new THREE.DirectionalLight(L.sc || 0xffffff, L.k || 0.85); d.position.set(sun[0] * 5 + (Math.abs(sun[0]) < 0.25 ? 2 : 0), Math.max(0.5, sun[1]) * 5, Math.max(0.55, Math.abs(sun[2])) * 5); s.add(d);
    const rim = new THREE.DirectionalLight(L.sc || 0xffffff, L.r === undefined ? 0.7 : L.r); rim.position.set(sun[0] * 5 || 1, Math.max(0.4, sun[1]) * 5, -4); s.add(rim);
    const NX = 144, NY = 81, g = new THREE.PlaneGeometry(1, 1, NX, NY), mat = new THREE.MeshBasicMaterial({color:0x5a6880, toneMapped:false, side:THREE.DoubleSide}), wall = new THREE.Mesh(g, mat); wall.position.set(0, BGC.y, BGC.z); wall.rotation.x = Math.atan2(BGC.ly - BGC.y, BGC.z); wall.frustumCulled = false; wall.renderOrder = -1; s.add(wall);
    const pos = g.attributes.position, tv = Math.tan(BGC.fov * Math.PI / 360), th = tv * 16 / 9, relief = dist => { for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const q = dist(i / NX, j / NY); pos.setXYZ(j * (NX + 1) + i, (i / NX * 2 - 1) * th * q, (1 - j / NY * 2) * tv * q, -q); } pos.needsUpdate = true; }; relief(() => 16);
    const ld = new THREE.TextureLoader(); ld.load('textures/cine/' + id + '.jpg?p=2', tx => { tx.encoding = THREE.sRGBEncoding; tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); mat.map = tx; mat.color.set(0xffffff); mat.needsUpdate = true; }, undefined, () => {});
    const im = new Image(); im.onload = () => { try { const w = im.naturalWidth, h = im.naturalHeight, c = canv(w, h), q = c.getContext('2d'); q.drawImage(im, 0, 0); const D = q.getImageData(0, 0, w, h).data, at = (x, y) => D[(Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4]; let G = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = Math.round(i / NX * (w - 1)), y = Math.round(j / NY * (h - 1)); let m = 255; for (let a = -2; a <= 2; a += 2) for (let b = -2; b <= 2; b += 2) m = Math.min(m, at(x + a, y + b)); G.push(Math.log(Math.max(4.4, Math.min(48, Math.pow(600, m / 255))))); } const W1 = NX + 1; for (let k = 0; k < 7; k++) { const O = G.slice(); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { let t = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = j + a, r = i + b; if (p < 0 || r < 0 || p > NY || r > NX) continue; t += O[p * W1 + r]; n++; } G[j * W1 + i] = t / n; } }   /* the relief is smoothed: straight walls stay straight when the lens moves */ relief((u, v) => Math.max(4.4, Math.exp(G[Math.round(v * NY) * W1 + Math.round(u * NX)]))); } catch (e) {} }; im.src = 'textures/cine/' + id + '.png?p=2';   /* 4.4 m at the nearest: always behind the hero, who stands 3 m from that lens */
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.28})); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.01, 0.15); sh.scale.set(1, 0.6, 1); s.add(sh);
    return {scene:s, cam:new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 90), chars:[], g, mat};
  }
  function addActor(st, spec, x, z, rotY, scale) {
    const c = makeChar(spec); c.keepLod = true; st.scene.add(c.root); c.root.position.set(x, 0, z); c.root.rotation.y = rotY; if (scale) c.root.scale.setScalar(scale); st.chars.push(c);
    c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = true; c.lodMid = true; return c;
  }
  function frameRect() { // the studio window, in CSS pixels from the bottom-left corner of the canvas
    const w = window.innerWidth, h = window.innerHeight, ww = clampc(w * 0.34, 200, 480), hh = ww * 9 / 16, x = w - ww - 18, y = Math.max(h * 0.2, Math.min(138, h * 0.29));   /* clear of three lines of subtitles */
    return {x, y, w:ww, h:hh, top:h - y - hh};
  }

  // ---------------- common overlay + loop hooks
  const HUD_IDS = ['hud', 'mini', 'goal', 'timer', 'touch', 'cross', 'detBox'];
  function hideHud() { const was = {}; HUD_IDS.forEach(i => { const e = $(i); if (e) { was[i] = e.classList.contains('hidden'); e.classList.add('hidden'); } }); E.prompt.style.display = 'none'; return was; }
  function restoreHud(was) { HUD_IDS.forEach(i => { const e = $(i); if (e && was && was[i] === false && i !== 'touch') e.classList.remove('hidden'); }); }
  function mountUI(html) {
    let el = $('cineUI'); if (!el) { el = document.createElement('div'); el.id = 'cineUI'; document.body.appendChild(el); }
    el.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff;overflow:hidden';
    el.innerHTML = html; el.style.display = ''; return el;
  }
  function unmountUI() { const el = $('cineUI'); if (el) { el.style.display = 'none'; el.innerHTML = ''; } }
  function skipHint() { return ''; }   /* the sign is one for all the films: js/skip.js */
  function end(kind) { E.focusC = null; { const q = $('labels'); if (q) q.style.display = ''; }
    if (!run) return; const r = run; run = null;
    if (studio) { studio.chars.forEach(c => { const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }); studio = null; }
    if (pip) { pip.chars.forEach(c => { const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }); pip = null; }
    unmountUI(); r.cleanup && r.cleanup(); r.done && r.done();
  }
  function begin(r) {
    if (run) end(); run = r; r.t = 0; E.state = 'cine'; { const q = $('labels'); if (q) q.style.display = 'none'; }   /* no signs of the map over the film */
  }
  function camLook(dt, px, py, pz, tx, ty, tz, rate) {   // an indoor map can give camBox {x:[a,b], y:[a,b], z:[a,b]} so the cutscene camera never leaves the room
    const B = E.phase && E.phase.camBox; if (B) { px = clamp(px, B.x[0], B.x[1]); py = clamp(py, B.y[0], B.y[1]); pz = clamp(pz, B.z[0], B.z[1]); }
    camera.position.lerp(tmpV.set(px, py, pz), 1 - Math.exp(-dt * rate)); camera.lookAt(tx, ty, tz); }

  // ---------------- 1) TV-news intro for a map
  // Authored b-roll per map (world coordinates): each shot glides the camera from p[0] to p[1] while the aim goes from a[0] to a[1], the lens from f[0] to f[1] (vertical fov); w = share of the running time.
  // The last shot is always generated: a reveal of the hero, chosen among several angles so that no wall, tree or vehicle sits between the lens and her.
  const SHOTS = {
    rio:[{p:[[96, 16, -78], [58, 11, -30]], a:[[-6, 4, -20], [-12, 5, -6]], f:[52, 46], w:1.25, air:1},          // over the waves towards Copacabana: sand, umbrellas, the promenade, the towers
         {p:[[-3, 1.9, -16], [-3, 2.5, 2]], a:[[-1, 3.2, -90], [0, 3.6, -90]], f:[44, 50], w:1},                   // the wavy pavement, gliding back, the Sugarloaf at the end
         {p:[[-24, 5.5, -70], [-24, 6.5, -42]], a:[[6, 1, -52], [8, 1, -24]], f:[50, 50], w:0.9}],                 // the Avenida Atlântica: traffic, palms, the beach behind
    amazon:[{p:[[100, 34, -52], [92, 26, 4]], a:[[24, 0, -12], [20, 0, 12]], f:[50, 46], w:1.25, air:1},          // the river and the village on its bank, the forest beyond
         {p:[[-12, 9, 8], [-28, 6, 16]], a:[[-52, 0, 36], [-58, 0, 40]], f:[50, 46], w:1, air:1},                 // the clearing: stumps where the forest stood
         {p:[[72, 2.6, -34], [70, 2.8, -10]], a:[[44, 2.2, 6], [42, 2, 14]], f:[46, 46], w:0.9}],                  // from the river edge to the stilt houses
    houston:[{p:[[-168, 62, -130], [-126, 48, -86]], a:[[-50, 0, 6], [-66, 0, 2]], f:[48, 44], w:1.2, air:1},    // the endless suburb grid
         {p:[[-36, 2.6, 1.6], [-54, 2.8, 1.6]], a:[[-140, 2.2, 0.5], [-140, 2.2, 0.5]], f:[48, 52], w:1},                // down a residential street: lawns, porches, power lines
         {p:[[64, 14, -4], [56, 11, -10]], a:[[40, 0, -30], [38, 0, -31]], f:[50, 46], w:0.9, air:1}],            // the park and its basketball court
    barcelona:[{p:[[0, 50, 128], [0, 38, 92]], a:[[0, 8, -10], [0, 8, -40]], f:[50, 46], w:1.25, air:1},       // down the Rambla, the plane trees, the city
         {p:[[96, 48, 34], [88, 40, 12]], a:[[60, 6, -18], [60, 6, -20]], f:[50, 46], w:1, air:1},                // an Eixample block: chamfered corners, inner courtyard
         {p:[[12, 12, -38], [16, 11, -48]], a:[[30, 9, -60], [30, 9, -62]], f:[48, 44], w:0.9}],                  // the square with its fountain
    paris:[{p:[[-96, 34, 64], [-62, 26, 52]], a:[[0, 2, 0], [4, 2, -2]], f:[50, 46], w:1.25, air:1},             // the great square, the crowd, the boulevards
         {p:[[-32, 2.1, 16], [-15, 2.5, 9]], a:[[0, 4.5, 0], [0, 5, 0]], f:[46, 40], w:1},                         // through the crowd towards the monument
         {p:[[42, 16, 24], [14, 16, 24]], a:[[30, 12, 62], [2, 12, 62]], f:[50, 50], w:0.9, air:1}],                      // along the Haussmann façades
    ba:[{p:[[-86, 40, -44], [-62, 32, -14]], a:[[16, 0, 80], [22, 0, 90]], f:[50, 46], w:1.25, air:1},           // across the colourful barrio to the Riachuelo and the port
         {p:[[0.5, 2.0, -21], [0.5, 2.4, -5]], a:[[0, 2.6, 30], [0, 2.8, 36]], f:[46, 50], w:1},                  // along Caminito, under the bunting
         {p:[[-52, 2.6, 65.5], [-30, 3.2, 69]], a:[[30, 4, 100], [50, 6, 104]], f:[48, 44], w:0.9}],               // the promenade: lighters, the transporter bridge, the cranes
    delhi:[{p:[[34, 56, 150], [26, 44, 110]], a:[[0, 0, 56], [0, 0, 50]], f:[50, 46], w:1.25, air:1},            // the roundabout and the avenues
         {p:[[-34, 3.2, -2], [-22, 3.2, -8]], a:[[-12, 1, -28], [-12, 1, -30]], f:[50, 46], w:1},                 // the bazaar
         {p:[[0, 32, -78], [0, 24, -100]], a:[[0, 4, -146], [0, 4, -148]], f:[48, 44], w:0.9, air:1}],          // the metro line across the city
    china:[{p:[[24, 26, 96], [10, 20, 64]], a:[[-26, 0, -4], [-30, 0, -10]], f:[52, 48], w:1.25, air:1},           // over the hutong roofs and the works
         {p:[[-24, 3.2, -82], [-31, 3.4, -79]], a:[[-40, 3, -64], [-40, 3, -63]], f:[44, 40], w:1},                // the pavilion on the lake
         {p:[[22, 2.6, -33.4], [6, 2.8, -33.4]], a:[[-40, 3.4, -34], [-40, 3.4, -34]], f:[48, 50], w:0.9}],                // down a lantern alley
    geneva:[{p:[[-30, 9, 24], [-18, 9, 23]], a:[[0, 2, -14], [4, 2, -16]], f:[56, 50], w:1.25},                  // the assembly hall
         {p:[[26, 2.6, 12], [26, 2.9, -4]], a:[[0, 1.4, -2], [0, 1.4, -4]], f:[50, 46], w:1},                      // the rows of delegates
         {p:[[0, 3.2, 6], [0, 3.0, -8]], a:[[0, 3, -26], [0, 3.2, -26]], f:[46, 40], w:0.9}],                      // up the carpet to the podium
  };
  const HERO_AT = {delhi:[-1.1, 142], houston:[-72.0, -3.4]}, HERO_ANG = {houston:[0.06, 0.2, 0.32]};   /* Houston: beside her electric car, which stands in the picture */   // where the hero waits during the intro when her start point is taken (Delhi: beside the bus door, not inside the bus)
  const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  function blockedAt(p, soft) {   // would a lens at p sit inside something?
    const m = soft ? 0.05 : 0.4;
    for (const b of E.boxes) if (p.y < b.h + (soft ? 0 : 0.3) && p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m) return true;
    for (const c of E.colliders) if ((c.h == null || p.y < c.h + 0.3) && Math.hypot(p.x - c.x, p.z - c.z) < c.r + (soft ? 0.15 : 0.7)) return true;
    for (const v of ((window.VX && VX.live) || []).concat(E.vehicles || [])) { const g = v.g; if (!g || !g.parent || g === skipG || !g.visible) continue; const bb = vbox.setFromObject(g); if (bb.isEmpty()) continue; bb.expandByScalar(soft ? 0.1 : 0.6); if (bb.containsPoint(p)) return true; }
    return false;
  }
  function clearPath(a, b) { const d = a.distanceTo(b), n = Math.max(4, Math.ceil(d / 0.4)); for (let k = 0; k <= n - 2; k++) if (blockedAt(tmpA.lerpVectors(a, b, k / n), true)) return false; return true; }
  const tmpA = new THREE.Vector3(), vbox = new THREE.Box3(); let skipG = null;
  function heroShot(base, h, ang) {   // the reveal: from a wide three-quarter angle down to a medium shot of her face; tries both sides and several angles
    const head = base.clone().add(new THREE.Vector3(0, 1.5, 0)), dir = (a, r, y) => new THREE.Vector3(base.x + Math.sin(a) * r, base.y + y, base.z + Math.cos(a) * r);
    for (const R of [1, 0.78, 0.6]) for (const a of ang || [0.55, 0.32, 0.8, 1.05]) for (const side of [1, -1]) {
      const S = dir(h + side * (a + 0.75), 9 * R, 3.4), F = dir(h + side * a, 3.7 * R, 1.72), M = dir(h + side * (a + 0.38), 6.3 * R, 2.5);
      if ([S, M, F].some(q => blockedAt(q)) || !clearPath(F, head) || !clearPath(S, head) || !clearPath(M, head)) continue;
      return {p:[S, F], m:M, a:[base.clone().add(new THREE.Vector3(0, 1.15, 0)), head], f:[50, 38], hero:true}; }
    const S = dir(h, 6, 6.5), F = dir(h, 3.6, 3.2); return {p:[S, F], a:[base.clone().add(new THREE.Vector3(0, 1.0, 0)), head], f:[50, 42], hero:true};   // nothing clear at eye level: look down on her from above
  }
  function news(P, onDone) {
    const heroName = T(P.id + '.hero'), lead = T(P.id + '.cineLead'), lines = [];
    if (typeof lead === 'string' && lead && lead !== P.id + '.cineLead') lines.push(fmt(lead, {hero:heroName}));
    { const N = T(P.id + '.lead'); if (Array.isArray(N)) { lines.length = 0; N.forEach(s => lines.push(fmt(s, {hero:heroName}))); } else (T(P.id + '.intro') || []).forEach(s => lines.push(s)); }   /* the bulletin tells the story (js/lang/script1.js); the keys are on the briefing card */
    if (!lines.length) { onDone && onDone(); return; }
    const nA = lines.length; { const me = T('roots.me.' + P.id); if (Array.isArray(me)) lines.push(...me); }   /* the studio reads the first nA lines; then the hero answers from the street: who she is, and why she is here (js/lang/roots.js) */
    const was = hideHud(), pl = E.player, base0 = pl.pos.clone(), base = pl.pos.clone(), ry = pl.h !== undefined ? pl.h : (pl.c ? pl.c.root.rotation.y : 0), fov0 = camera.fov;
    if (HERO_AT[P.id]) { base.x = HERO_AT[P.id][0]; base.z = HERO_AT[P.id][1]; base.y = P.groundAt ? P.groundAt(base.x, base.z) : base.y; }
    if (pl.c) { pl.c.root.position.copy(base); pl.c.root.rotation.y = ry; pl.c.root.visible = true; }   // she stands where the map starts, facing the way she will go
    studio = buildNewsStudio(T(P.id + '.city'));
    const anchor = addActor(studio, Object.assign(outfit('business', true), {extras:[], style:'bob', npc:'npc_anchor'}), -0.5, 0.05, 0, 1); anchor.root.position.y = studio.stand;
    const dur = lines.map((s, i) => i < nA ? 2.6 + s.length * 0.055 : REEL.durOf(s) + 0.5), said = dur.slice(0, nA).reduce((a, b) => a + b, 0), own = nA < lines.length; const total = dur.reduce((a, b) => a + b, 0) + 1.2;
    // the shot list: authored b-roll, then the hero; durations share the running time
    const shots = (SHOTS[P.id] || []).map(o => ({p:o.p.map(V3), a:o.a.map(V3), f:o.f, w:o.w, air:o.air})); const hs = heroShot(base, ry, HERO_ANG[P.id]); hs.w = 1.15; shots.push(hs);
    const OPEN = Math.min(3.6, total * 0.3), SHR = 0.95;   /* the bulletin opens on the whole newsroom; then the picture draws back into its window and the city appears */
    { const H0 = own ? said - 3.4 : total, L = own ? shots.slice(0, -1) : shots, W = L.reduce((a, o) => a + o.w, 0); let t0 = OPEN; L.forEach(o => { o.t0 = t0; o.d = (H0 - OPEN) * o.w / W; t0 += o.d; }); if (own) { hs.t0 = H0; hs.d = total - H0; hs.in = 5.2; } }   /* with words of her own, the lens reaches her as the studio hands over, and stays */
    const city = esc(T(P.id + '.city'));   // the maps carry no date
    const ui = mountUI(`<div id="cnLbT" style="position:absolute;left:0;right:0;top:0;height:0;background:#000;transition:height .9s cubic-bezier(.2,.7,.2,1)"></div><div id="cnLbB" style="position:absolute;left:0;right:0;bottom:0;height:0;background:#000;transition:height .9s cubic-bezier(.2,.7,.2,1)"></div>
      <div id="cnFade" style="position:absolute;inset:0;background:#000;opacity:1"></div>
      <div id="cnTitle" style="position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;transition:opacity .9s,transform 6s linear;transform:scale(1.04);text-shadow:0 2px 18px rgba(0,0,0,.65)">
        <div style="font:700 clamp(30px,6.4vw,76px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.14em">${city}</div>
        <div style="width:min(38vw,360px);height:3px;margin:14px auto 10px;background:linear-gradient(90deg,transparent,var(--ac),transparent)"></div></div>
      <div id="cnHero" style="position:absolute;left:18px;top:30%;opacity:0;transform:translateX(-24px);transition:opacity .6s,transform .6s"><div style="font:600 12px Inter,sans-serif;letter-spacing:.24em;opacity:.85;margin-bottom:4px">★ ${esc(T('ui.heroTag') !== 'ui.heroTag' ? T('ui.heroTag') : '')}</div>
        <div style="display:inline-block;background:var(--ac);color:var(--aci);padding:4px 30px 6px 16px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%);text-transform:uppercase;font:700 clamp(17px,2.4vw,26px) Oswald,sans-serif;letter-spacing:.06em;box-shadow:0 4px 16px rgba(0,0,0,.35)">${esc(heroName)}</div></div>
      <div id="cnTop" style="position:absolute;left:18px;top:16px;display:flex;gap:10px;align-items:center"><b style="background:linear-gradient(180deg,#f01f38,#c40a20);padding:4px 14px;transform:skewX(-9deg);font:800 14px Oswald,sans-serif;letter-spacing:.06em">● ${esc(T('ui.live'))}</b><b style="font:700 18px Oswald,sans-serif;text-shadow:0 1px 4px #000">WORLD NEWS</b></div>
      <div id="cnWin" style="position:absolute;border:2px solid rgba(255,255,255,.92);border-right:4px solid var(--ac);box-shadow:0 10px 34px rgba(0,0,0,.55)"></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 0 26px 18px"><div id="cnTag" style="display:inline-block;background:var(--ac);color:var(--aci);padding:4px 26px 4px 15px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%);text-transform:uppercase;font:700 15px Oswald,sans-serif;letter-spacing:.05em">${city}</div>
      <div id="cnLine" style="background:var(--pan);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);max-width:min(66vw,760px);padding:13px 34px 13px 18px;font:600 clamp(14px,2.1vw,20px)/1.35 Inter,sans-serif;min-height:2.7em;border-left:4px solid var(--ac)"></div></div>${skipHint()}`);
    const shrink = () => { const k = run && run.cnews ? clampc((run.t - OPEN) / SHR, 0, 1) : 0; return k * k * (3 - 2 * k); };
    const rect = () => { const q = frameRect(), k = shrink(), W = window.innerWidth, H = window.innerHeight, m = (a, b) => a + (b - a) * k, r = {x:m(0, q.x), y:m(0, q.y), w:m(W, q.w), h:m(H, q.h)}; r.top = H - r.y - r.h; const w = $('cnWin'); if (w) { w.style.opacity = k > 0.02 ? 1 : 0; w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    rect(); setTimeout(() => { ['cnLbT', 'cnLbB'].forEach(id => { const e = $(id); if (e) e.style.height = '7vh'; }); }, 40);
    let idx = -1, tt = 0, shotIdx = -1; const look = new THREE.Vector3(), hand = new THREE.Vector3(), hidden = [];
    begin({cnews:true, cleanup() { hidden.forEach(g => g.visible = true); if (pl.c) { pl.c.re = null; pl.c.talkT = 0; } restoreHud(was); camera.fov = fov0; camera.updateProjectionMatrix(); if (pl.c) { pl.c.root.position.set(base0.x, base0.y, base0.z); pl.c.root.rotation.y = ry; pl.c.root.visible = !pl.vehicle; } E.cam.snap = true; }, done() { onDone && onDone(); },
      update(dt) {
        const t = (run.t += dt); run.swap = t < OPEN; updVoters(dt); if (studio && studio.tick) studio.tick(dt);
        // line being read
        let acc = 0, k = 0; for (; k < dur.length; k++) { if (t < acc + dur[k]) break; acc += dur[k]; }
        if (k >= dur.length) { if (t > total) return end(); k = dur.length - 1; }
        if (k !== idx) { idx = k; tt = 0; $('cnLine') && ($('cnLine').textContent = ''); if (idx < nA) { sfx(660, 0.07, 'sine', 0.04); anchor.sayText = lines[idx]; anchor.sayDur = dur[idx] - 0.5; }
          else { sfx(880, 0.07, 'sine', 0.04); anchor.sayText = null; const tg = $('cnTag'); if (tg) tg.textContent = heroName; if (pl.c) { E.say(pl.c, lines[idx], dur[idx] - 1.0); E.react(pl.c, idx === nA ? 'greet' : 'talk', idx === nA ? 2.4 : dur[idx] - 1.4); if (idx === nA) E.later(() => { if (run && run.cnews && idx === nA) E.react(pl.c, 'talk', Math.max(1, dur[nA] - 3.6)); }, 2500); } } }
        tt += dt; const ln = lines[idx], shown = Math.min(ln.length, Math.floor(tt * 42)); const el = $('cnLine'); if (el && el.textContent.length !== shown) el.textContent = ln.slice(0, shown);
        animChar(anchor, dt, 0, idx < nA && tt < dur[idx] - 0.5 ? 'anchorTalk' : 'anchor');   // she reads the whole line, not only while it types anchor.root.rotation.y = Math.sin(t * 0.6) * 0.06;
        // b-roll: the current shot, a slow eased glide with a touch of hand-held drift
        let si = shots.length - 1; while (si > 0 && t < shots[si].t0) si--; const S = shots[si], u = clampc((t - S.t0) / S.d, 0, 1), ug = S.in ? clampc((t - S.t0) / S.in, 0, 1) : u, e = ug * ug * (3 - 2 * ug) * 0.7 + ug * 0.3;
        if (si !== shotIdx) { shotIdx = si; if (si > 0) sfx(220, 0.05, 'sine', 0.02); }
        if (S.m) { const q = 1 - e; camera.position.set(0, 0, 0).addScaledVector(S.p[0], q * q).addScaledVector(S.m, 2 * q * e).addScaledVector(S.p[1], e * e); }   // the hero reveal curves round her
        else camera.position.lerpVectors(S.p[0], S.p[1], e);
        look.lerpVectors(S.a[0], S.a[1], e); if (S.in) look.y -= 0.33 * e;   /* room for the words under her face */ const hh = S.air ? 0.35 : S.hero ? 0.05 : 0.08;
        hand.set(Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9) * 0.25, Math.sin(t * 1.7 + 1) * 0.5 + Math.sin(t * 3.7) * 0.15, Math.sin(t * 1.1 + 2) * 0.5).multiplyScalar(hh);
        camera.position.add(hand); look.addScaledVector(hand, 0.6);
        const B = E.phase && E.phase.camBox; if (B) { camera.position.x = clamp(camera.position.x, B.x[0], B.x[1]); camera.position.y = clamp(camera.position.y, B.y[0], B.y[1]); camera.position.z = clamp(camera.position.z, B.z[0], B.z[1]); }
        for (const v of ((window.VX && VX.live) || []).concat(E.vehicles || [])) { const g = v.g; if (g && g.parent && g.visible && Math.hypot(g.position.x - base.x, g.position.z - base.z) > 9 && Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z) < 4 && camera.position.y < 5) { g.visible = false; hidden.push(g); } }   // clean plate: a vehicle about to brush the lens leaves the shot
        camera.lookAt(look); const fv = S.f[0] + (S.f[1] - S.f[0]) * e - (S.in ? 7 * ease(clampc((t - S.t0 - S.in) / Math.max(1, S.d - S.in), 0, 1)) : 0); if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); }
        // the hero: idle, then a wave to the camera once the lens settles on her
        if (pl.c && (!pl.vehicle || HERO_AT[P.id])) { const greet = S.hero && !S.in && u > 0.45 && u < 0.9; animChar(pl.c, dt, 0, greet ? 'greet' : 'idle'); pl.c.root.position.copy(base); if (S.hero) pl.c.root.rotation.y = lerpAngleC(pl.c.root.rotation.y, Math.atan2(camera.position.x - base.x, camera.position.z - base.z), 1 - Math.exp(-dt * (S.in || u > 0.3 ? 2.2 : 0))); }
        // titles and transitions: fade in from black, a dip to black at each cut, the place name over the first shot, her name over the last
        const toCut = S.t0 + S.d - t, fromCut = t - S.t0; let fade = 0; if (t < 1.0) fade = 1 - t / 1.0; else if (si < shots.length - 1 && toCut < 0.3) fade = 1 - toCut / 0.3; else if (si > 0 && fromCut < 0.35) fade = 1 - fromCut / 0.35; if (total - t < 0.5) fade = Math.max(fade, 1 - (total - t) / 0.5);
        const fd = $('cnFade'); if (fd) fd.style.opacity = fade.toFixed(3);
        const tl = $('cnTitle'); if (tl) { const on = t > OPEN + SHR * 0.7 && t < OPEN + Math.min(6.5, shots[0].d - 0.6); if (tl.dataset.on !== String(on)) { tl.dataset.on = String(on); tl.style.opacity = on ? 1 : 0; tl.style.transform = on ? 'scale(1)' : 'scale(1.04)'; } }
        const hn = $('cnHero'); if (hn) { const on = S.hero && (S.in ? t > S.t0 + 1.2 && t < said + 0.4 : u > 0.35) && total - t > 0.8; if (hn.dataset.on !== String(on)) { hn.dataset.on = String(on); hn.style.opacity = on ? 1 : 0; hn.style.transform = on ? 'none' : 'translateX(-24px)'; } }
        rect();
      },
      render() { if (!studio) return; const r = rect(); const pz = 1.42 - Math.min(1, run.t / 16) * 0.15, k = shrink(), u = clampc(run.t / OPEN, 0, 1), e = u * u * (3 - 2 * u), mx = (a, b) => a + (b - a) * k;   /* the crane shot over the set, then a medium close-up of the anchor beside the title on the LED wall, slowly closing in: her lips are readable */
        studio.cam.position.set(mx(2.3 - e * 2.3, -0.3), mx(2.15 - e * 0.42, 1.63), mx(5.3 - e * 3.0, pz)); studio.cam.lookAt(mx(-0.5 + e * 0.12, -0.33), mx(1.5, 1.54), 0); studio.cam.fov = mx(42 - e * 6, 33); studio.cam.aspect = r.w / r.h; studio.cam.updateProjectionMatrix(); drawWindow(r, studio); } });
  }
  function lerpAngleC(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
  function drawWindow(r, st) {
    renderer.setScissorTest(true); renderer.setViewport(r.x, r.y, r.w, r.h); renderer.setScissor(r.x, r.y, r.w, r.h); renderer.clearDepth(); renderer.render(st.scene, st.cam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }

  // ---------------- 2) hero-to-hero scene between maps
  const SELFIE = {turn:Math.PI, phone:[1.57, 0, 3.14, 0, 0, 0], D:2.1, cy:1.78, ly:1.58};
  function call(i, onDone) {
    const P = PHASES[i], N = PHASES[i + 1]; if (!P || !N) { onDone && onDone(); return; }
    const raw = T('calls.' + P.id), lines = Array.isArray(raw) ? raw.filter(l => l[0].length < 2 || l[0][1] === (E.drWon ? 'W' : 'L')).map(l => [l[0][0], l[1], l[2]]) : raw; if (!lines || !lines.length) { onDone && onDone(); return; } if (!lines.some(l => l[2])) { let n = 0; lines.forEach(l => { if (l[0] === 'b' && n++ % 2 === 0) l[2] = 'swap'; }); }   /* every other answer fills the screen: the one who talks is the one we see */   // a line marked 'aW' / 'bL' is said only after a won / lost challenge
    const A = { name:T(P.id + '.hero') }, B = { name:T(N.id + '.hero') }, was = hideHud(), pl = E.player, own = P.callChar && P.callChar(), hc = own || pl.c, base = own ? own.root.position.clone() : pl.pos.clone(), ry0 = hc ? (own && P.callRy != null ? P.callRy : hc.root.rotation.y) : 0;   // the map's hero makes the call (a phase can name another character than the one being played)
    pip = buildBackdropScene(N.id); E.focusC = hc;
    const hb = addActor(pip, N.hero, 0, 0.15, 0, 1); if (N.id === 'china' && window.MASK) MASK.on(hb);   /* the air of Tangshan is still bad: she answers with her respirator on */
    pl.vehicle = null; if (hc) { hc.root.visible = true; try { const T2 = giveTools(hc); Object.keys(T2).forEach(n => T2[n].visible = false); if (T2.phone) { T2.phone.visible = true; T2.phone.rotation.set(SELFIE.phone[0], SELFIE.phone[1], SELFIE.phone[2]); T2.phone.position.set(SELFIE.phone[3], SELFIE.phone[4], SELFIE.phone[5]); } } catch (err) {} }
    const ui = mountUI(`<div id="ccWin" style="position:absolute;border:3px solid #fff;box-shadow:0 6px 24px rgba(0,0,0,.55);border-radius:10px;overflow:hidden"><span style="position:absolute;left:8px;top:6px;background:#d6001c;font:800 12px Oswald,sans-serif;padding:2px 7px;border-radius:3px">● ${esc(T('ui.video'))}</span><span id="ccWho" style="position:absolute;left:8px;bottom:6px;background:rgba(0,0,0,.6);font:600 12px Inter,sans-serif;padding:2px 8px;border-radius:3px">${esc(B.name)}</span></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 18px 24px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px"><div id="ccName" style="background:#1d63c8;padding:4px 12px;font:700 15px Oswald,sans-serif;letter-spacing:.04em"></div>
      <div id="ccLine" style="background:var(--pan);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);max-width:min(72vw,820px);padding:13px 34px 13px 18px;font:600 clamp(14px,2.1vw,20px)/1.4 Inter,sans-serif;min-height:2.8em;border-left:6px solid #00a651"></div>
      <button id="ccNext" class="btn" style="pointer-events:auto;display:none">${esc(T('ui.cont'))}</button></div><div id="ccSlip" style="position:absolute;right:9vw;top:20vh;width:clamp(150px,20vw,250px);transform:translateY(-130%) rotate(-9deg);opacity:0;transition:transform .7s cubic-bezier(.2,1.2,.3,1),opacity .3s;background:linear-gradient(180deg,#fffdf5,#f1ecdc);color:#1c2733;padding:14px 16px 16px;box-shadow:0 14px 34px rgba(0,0,0,.45);border-top:8px solid #1f9a55;font-family:Inter,sans-serif"><div style="font:800 clamp(15px,1.9vw,22px) Oswald,sans-serif;letter-spacing:.04em">${esc(T('reel.slip1'))}</div><div style="font:600 12px Inter,sans-serif;opacity:.75;margin:3px 0 9px">Manaus · AM</div><div style="border-top:2px dashed #b9b29c;padding-top:9px;display:flex;align-items:center;gap:9px"><b style="width:34px;height:34px;border-radius:50%;background:#1f9a55;color:#fff;display:grid;place-items:center;font-size:20px">✓</b><span style="font:700 14px Inter,sans-serif">Iara<br><small style="font-weight:500;opacity:.7">${esc(T('reel.slip2'))}</small></span></div></div>${skipHint()}`);
    const rectW = () => { const r = frameRect(), w = $('ccWin'); if (w) { w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    const cam0 = camera, f0 = cam0.fov; let k = -1, tt = 0, finished = false; const durs = lines.map(l => 2.2 + l[1].length * 0.06);
    const beepVote = () => { let t0 = 0; for (const [f, d] of [[1480, 0.07], [1850, 0.07], [1480, 0.07], [1850, 0.07], [1480, 0.07], [2220, 0.42]]) { setTimeout(() => sfx(f, d, 'square', 0.035), t0); t0 += d * 1000 + 12; } };   // the little tune of the voting machine
    const showLine = (n) => { const [who, txt, act] = lines[n]; run.swap = /swap/.test(act || ''); { const nm = $('ccWho'), sl = $('ccSlip'); if (nm) nm.textContent = run.swap ? A.name : B.name; if (sl) { const on = /vote/.test(act || ''); sl.style.opacity = on ? 1 : 0; sl.style.transform = on ? 'rotate(4deg)' : 'translateY(-130%) rotate(-9deg)'; if (on) setTimeout(beepVote, 1500); } } if (/ring/.test(act || '')) { sfx(880, 0.14, 'sine', 0.05, 1100); setTimeout(() => sfx(880, 0.14, 'sine', 0.05, 1100), 260); } { const sp = who === 'a' ? hc : hb; if (sp) { sp.sayText = txt; sp.sayDur = durs[n] - 0.45; } }   /* the mouth follows the words */ $('ccName').style.display = ''; $('ccName').textContent = who === 'a' ? A.name : B.name; $('ccLine').style.borderLeftColor = who === 'a' ? '#00a651' : '#1d63c8'; $('ccLine').textContent = ''; sfx(who === 'a' ? 880 : 660, 0.08, 'sine', 0.05); };
    const finish = () => { finished = true; run.swap = false; const nm = $('ccWho'); if (nm) nm.textContent = B.name; const sl = $('ccSlip'); if (sl) sl.style.opacity = 0; const b = $('ccNext'); if (b) { b.style.display = ''; b.onclick = () => end(); } $('ccName').style.display = 'none'; };
    rectW();
    begin({cleanup() { restoreHud(was); cam0.fov = f0; cam0.updateProjectionMatrix(); if (hc) { hc.root.rotation.y = ry0; hc.root.position.copy(base); if (hc.tools && hc.tools.phone) { hc.tools.phone.visible = false; hc.tools.phone.rotation.set(0, 0, 0); hc.tools.phone.position.set(0, 0, 0); } } E.cam.snap = true; },
      done() { onDone && onDone(); },
      update(dt) {
        run.t += dt; updVoters(dt); const ph = hc; if (!ph) return;
        if (!finished) {
          tt += dt; if (k < 0 || tt > durs[k]) { if (k + 1 >= lines.length) return finish(); k++; tt = 0; showLine(k); }
        }
        const who = finished ? 'b' : lines[k][0], txt = finished ? '' : lines[k][1];
        if (!finished) { const el = $('ccLine'), sh = Math.min(txt.length, Math.floor(tt * 40)); if (el && el.textContent.length !== sh) el.textContent = txt.slice(0, sh); }
        const talking = !finished && tt < durs[k] - 0.45;   // the speaker talks as long as the line is up
        animChar(ph, dt, 0, who === 'a' && talking ? 'selfieTalk' : 'selfie'); if (who === 'b' && talking) hb.talkT = 0.1; animChar(hb, dt, 0, who === 'b' && talking ? 'talk' : 'idle');
        const who2 = $('ccWho'); if (who2) who2.style.outline = who === 'b' ? '2px solid #fff' : 'none';
        // selfie framing: the camera is the phone. The hero faces it, right arm stretched out with the phone, the local scenery behind
        const ang = ry0 + SELFIE.turn + Math.sin(run.t * 0.35) * 0.22, D = SELFIE.D + Math.sin(run.t * 0.5) * 0.12;
        if (cam0.fov !== 58) { cam0.fov = 58; cam0.updateProjectionMatrix(); }
        camLook(dt, base.x + Math.sin(ang) * D, base.y + SELFIE.cy, base.z + Math.cos(ang) * D, base.x - Math.sin(ang) * 0.05, base.y + SELFIE.ly, base.z - Math.cos(ang) * 0.05, run.t < 0.3 ? 60 : 4);
        ph.root.rotation.y = lerpAngle(ph.root.rotation.y, ang + 0.12, 1 - Math.exp(-dt * 5)); ph.root.position.set(base.x, base.y, base.z);
        rectW();
      },
      render() { if (!pip) return; const r = rectW(), c = pip.cam;
        if (run.swap) {   // the friend on the other end fills the screen, her own place behind her; the caller is in the window
          const e = Math.min(1, tt / 6), W = innerWidth, H = innerHeight; c.fov = 36; c.position.set(0.16 * Math.sin(run.t * 0.3) - 0.12, 1.5, 2.15 - e * 0.22); c.lookAt(-0.02, 1.4, 0); c.aspect = W / H; c.updateProjectionMatrix(); drawWindow({x:0, y:0, w:W, h:H}, pip); c.fov = 32;
          const a0 = camera.aspect; camera.aspect = r.w / r.h; camera.updateProjectionMatrix(); drawWindow(r, {scene, cam:camera}); camera.aspect = a0; camera.updateProjectionMatrix(); return; }
        c.position.set(0, 1.45, 3.0); c.lookAt(0, 1.35, 0); c.aspect = r.w / r.h; c.updateProjectionMatrix(); drawWindow(r, pip); } });
  }
  // ---------------- 3) the finale: a video conference (gallery view) — every hero on a laptop / phone camera, in the scenery of his/her own map
  let fin = null;
  const FIN_BG = {amazon:'amazon_done', china:'china_done'};   // by the finale the fires are out and Tangshan's sky is clean
  const DEVICE = {rio:'phone', amazon:'phone', houston:'laptop', barcelona:'laptop', paris:'phone', ba:'phone', delhi:'laptop', china:'laptop', geneva:'laptop'};
  function finale(onDone) {
    const ids = PHASES.map(P => P.id), n = ids.length, host = n - 1, was = hideHud(), photo = (() => { const v = window.OPENING && OPENING.photo(); return typeof v === 'string' && v.startsWith('data:image/') ? v : null; })();   // the group selfie from the Cape Town opening, if it was taken
    const say = (key) => { const v = T('finale.' + key); return typeof v === 'string' && v && v !== 'finale.' + key ? v : ''; };
    const lines = []; if (say('open')) lines.push({k:host, text:say('open')});
    ids.forEach((id, k) => { if (say(id)) lines.push({k, text:say(id)}); });
    if (!lines.length) { onDone && onDone(); return; }
    if (say('end')) lines.push({k:-1, text:say('end')});
    fin = {tiles:[], chars:[]};
    ids.forEach((id, k) => { const st = buildBackdropScene(FIN_BG[id] || id), dev = DEVICE[id] || 'laptop'; const c = addActor(st, PHASES[k].hero, 0, 0, 0, 1); fin.chars.push(c);
      if (dev === 'phone') { try { const T2 = giveTools(c); Object.keys(T2).forEach(nm => T2[nm].visible = false); } catch (e) {} }   // the phone is the camera: the arm goes out of frame, no phone in the picture
      fin.tiles.push({st, c, dev, id, z:1.6, sway:k * 0.7}); });
    const tilesHtml = ids.map((id, k) => `<div class="fnT" id="fnT${k}" style="position:absolute;border-radius:8px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.08);transition:box-shadow .25s">
      <span style="position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:4px;font:600 12px Inter,sans-serif;display:flex;gap:6px;align-items:center"><span id="fnM${k}" style="font-size:11px;opacity:.55">🎙️</span>${esc(T(id + '.hero'))} · ${esc(T(id + '.city'))}</span></div>`).join('');
    mountUI(`
      <div style="position:absolute;left:0;right:0;top:0;height:44px;display:flex;align-items:center;gap:10px;padding:0 16px;background:#0e1014;border-bottom:1px solid #262a33">
        <b style="background:linear-gradient(180deg,#f01f38,#c40a20);padding:3px 14px;transform:skewX(-9deg);font:800 13px Oswald,sans-serif;letter-spacing:.06em">WORLD NEWS</b><b style="font:600 14px Inter,sans-serif">${esc(T('finale.title'))}</b>
        <span style="margin-left:auto;font:600 12px Inter,sans-serif;opacity:.7">👥 ${n}</span><span id="fnClock" style="font:600 12px Inter,sans-serif;opacity:.7;margin-left:12px">00:00</span></div>
      ${tilesHtml}
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 18px 20px 18px;display:flex;flex-direction:column;align-items:center;gap:6px">
        <div id="fnLine" style="background:rgba(0,0,0,.78);max-width:min(86vw,900px);padding:9px 16px;border-radius:6px;font:600 clamp(13px,1.9vw,18px)/1.4 Inter,sans-serif;min-height:2.6em;text-align:center;display:none"></div>
        <button id="fnNext" class="btn" style="pointer-events:auto;display:none">${esc(T('ui.cont'))}</button></div>${skipHint()}
      ${photo ? `<div id="fnPhoto" style="position:absolute;left:50%;top:46%;width:min(40vw,480px);padding:10px 10px 40px;background:#fbfaf6;box-shadow:0 18px 50px rgba(0,0,0,.6);transform:translate(-50%,-50%) rotate(3deg) scale(.6);opacity:0;transition:opacity .6s,transform .8s cubic-bezier(.2,.9,.25,1.2);color:#222;z-index:2">
        <img src="${photo}" style="width:100%;display:block;aspect-ratio:16/9;object-fit:cover"><div style="position:absolute;left:0;right:0;bottom:8px;text-align:center;font:600 20px 'Segoe Print','Comic Sans MS',cursive">${esc(T('opening.photoCap'))}</div></div>` : ''}`);
    const grid = () => { const W = innerWidth, H = innerHeight, top = 54, bot = 118, gap = 8, cols = W < H ? 2 : Math.ceil(n / 2), rows = Math.ceil(n / cols);   // landscape: 5 above, 4 below
      let tw = (W - 32 - gap * (cols - 1)) / cols, th = tw * 9 / 16; const maxH = (H - top - bot - gap * (rows - 1)) / rows; if (th > maxH) { th = maxH; tw = th * 16 / 9; }
      const gw = tw * cols + gap * (cols - 1), x0 = (W - gw) / 2, gh = th * rows + gap * (rows - 1), y0 = top + Math.max(0, (H - top - bot - gh) / 2);
      return ids.map((_, k) => { const r = Math.floor(k / cols), c = k % cols, inRow = Math.min(cols, n - r * cols), off = (cols - inRow) * (tw + gap) / 2; return {l:x0 + off + c * (tw + gap), t:y0 + r * (th + gap), w:tw, h:th}; }); };
    const speaker = (sp) => {   // active-speaker view: one big tile, the others as thumbnails
      const W = innerWidth, H = innerHeight, top = 54, bot = 118, gap = 8, aw = W - 32, ah = H - top - bot, others = ids.map((_, k) => k).filter(k => k !== sp), out = [];
      if (W >= H) { const tc = 2, tr = Math.ceil(others.length / tc); let th = (ah - gap * (tr - 1)) / tr, tw = th * 16 / 9;
        let bh = ah, bw = bh * 16 / 9; const room = aw - gap - (tw * tc + gap * (tc - 1)); if (bw > room) { bw = room; bh = bw * 9 / 16; }
        if (bw < aw * 0.55) { bw = aw * 0.62; bh = Math.min(ah, bw * 9 / 16); bw = bh * 16 / 9; tw = (aw - bw - gap - gap * (tc - 1)) / tc; th = tw * 9 / 16; }
        const gw = bw + gap + tw * tc + gap * (tc - 1), x0 = (W - gw) / 2, gh = Math.max(bh, th * tr + gap * (tr - 1)), y0 = top + (ah - gh) / 2;
        out[sp] = {l:x0, t:y0 + (gh - bh) / 2, w:bw, h:bh}; const ty0 = y0 + (gh - (th * tr + gap * (tr - 1))) / 2;
        others.forEach((k, m) => { out[k] = {l:x0 + bw + gap + (m % tc) * (tw + gap), t:ty0 + Math.floor(m / tc) * (th + gap), w:tw, h:th}; }); }
      else { const tc = 4, tr = Math.ceil(others.length / tc), tw = (aw - gap * (tc - 1)) / tc, th = tw * 9 / 16, bw = aw, bh = Math.min(bw * 9 / 16, ah - tr * (th + gap)), bw2 = bh * 16 / 9, y0 = top;
        out[sp] = {l:(W - bw2) / 2, t:y0, w:bw2, h:bh}; others.forEach((k, m) => { out[k] = {l:16 + (m % tc) * (tw + gap), t:y0 + bh + gap + Math.floor(m / tc) * (th + gap), w:tw, h:th}; }); }
      return out; };
    let cur = null;
    const layout = (sp, dt) => { const want = sp >= 0 ? speaker(sp) : grid(), H = innerHeight, a = cur && dt ? 1 - Math.exp(-dt * 5) : 1;
      if (!cur) cur = want.map(r => Object.assign({}, r));
      return ids.map((_, k) => { const c = cur[k], w = want[k]; ['l', 't', 'w', 'h'].forEach(p => c[p] += (w[p] - c[p]) * a);
        const el = $('fnT' + k); if (el) { el.style.left = c.l + 'px'; el.style.top = c.t + 'px'; el.style.width = c.w + 'px'; el.style.height = c.h + 'px'; }
        return {x:c.l, y:H - c.t - c.h, w:c.w, h:c.h}; }); };
    const durs = lines.map(l => 2.6 + l.text.length * 0.055); let k = -1, tt = 0, finished = false, rects = layout(-1, 0);
    const finish = () => { finished = true; const b = $('fnNext'); if (b) { b.style.display = ''; b.onclick = () => end(); } run.over = run.t; };
    const show = (i) => { const L = lines[i], el = $('fnLine'); (L.k >= 0 ? [fin.tiles[L.k]] : fin.tiles).forEach(o => { if (o && o.c) { o.c.sayText = L.text; o.c.sayDur = durs[i] - 0.45; } }); el.style.display = ''; el.textContent = ''; sfx(L.k < 0 ? 990 : 700 + (L.k % 3) * 50, 0.07, 'sine', 0.04); };
    begin({final:true, cleanup() { restoreHud(was); if (fin) { fin.chars.forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); }); fin = null; } },
      done() { onDone && onDone(); },
      update(dt) {
        const t = (run.t += dt); if (!fin) return; if (run.over && t - run.over > 4) return end();   /* the closing broadcast follows by itself */
        const ck = $('fnClock'); if (ck) { const sct = Math.floor(t); ck.textContent = String(Math.floor(sct / 60)).padStart(2, '0') + ':' + String(sct % 60).padStart(2, '0'); }
        if (t > 1.2 && !finished) { tt += dt; if (k < 0 || tt > durs[k]) { if (k + 1 >= lines.length) finish(); else { k++; tt = 0; show(k); } } }
        const L = k >= 0 ? lines[k] : null; if (L && !finished) { const sh = Math.min(L.text.length, Math.floor(tt * 40)), el = $('fnLine'); if (el && el.textContent.length !== sh) el.textContent = (L.k >= 0 ? T(ids[L.k] + '.hero') : T('finale.all')) + ': ' + L.text.slice(0, sh); }
        const talking = L && !finished && tt < durs[k] - 0.45;
        fin.tiles.forEach((o, j) => { const me = L && (L.k === j || L.k < 0), tk = me && talking;
          animChar(o.c, dt, 0, tk ? 'confTalk' : 'confIdle');
          o.c.root.rotation.y = Math.sin(t * 0.4 + o.sway) * 0.05;
          o.z += ((me && L.k >= 0 ? 1.45 : 1.6) - o.z) * (1 - Math.exp(-dt * 2));
          const el = $('fnT' + j); if (el) el.style.boxShadow = me && talking ? 'inset 0 0 0 3px #35d07f' : 'inset 0 0 0 2px rgba(255,255,255,.08)';
          const m = $('fnM' + j); if (m) m.style.opacity = me && talking ? 1 : 0.45; });
        rects = layout(L && !finished && L.k >= 0 ? L.k : -1, dt);
        { const ph = $('fnPhoto'); if (ph && L && L.k < 0 && ph.dataset.on !== '1') { ph.dataset.on = '1'; ph.style.opacity = 1; ph.style.transform = 'translate(-50%,-50%) rotate(3deg) scale(1)'; } }   // the last line, said by all: the Cape Town photo comes back
      },
      render() { if (!fin) return; const cc = renderer.getClearColor(tmpC0), ca = renderer.getClearAlpha(); renderer.setClearColor(0x15171c, 1); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.clear();
        fin.tiles.forEach((o, j) => { const r = rects[j]; if (!r) return; const sw = 0; o.st.cam.fov = 40; o.st.cam.position.set(sw, 1.46, o.z); o.st.cam.lookAt(sw * 0.5, 1.33, 0); o.st.cam.aspect = r.w / r.h; o.st.cam.updateProjectionMatrix(); drawWindow(r, o.st); });
        renderer.setClearColor(cc, ca); } });
  }
  const tmpC0 = new THREE.Color();
  // ---------------- 4) the closing broadcast: World News, special edition. The anchor opens in the studio; then one report per city, full screen (the hero in
  // her or his scenery, doing their thing: Thiago with the flag on Copacabana at night, Iara in the fire-free forest, Jacques on the violin, Valentina
  // juggling a ball, Rachana and Jaspal greeting, Lin Mei with her drone on the Lanyun roof, Léa in the UN hall...) with the anchor in a window; back in
  // the studio: congratulations, a word to whoever is watching (with small things anyone can do), the planet's weather, and the sign-off, when the nine
  // heroes walk in behind the desk. A ticker of joke headlines runs along the bottom. Watched whole; holding a button plays it twice as fast (js/skip.js).
  let wr = null;
  const WRAP_BG = {rio:'rio_night', amazon:'amazon_done', china:'china_lanterns'};
  function wrap(onDone) {
    const ids = PHASES.map(P => P.id), say = (k) => { const v = T('wrap.' + k); return typeof v === 'string' && v && v !== 'wrap.' + k ? v : ''; }, arr = (k) => { const v = T('wrap.' + k); return Array.isArray(v) ? v : []; };
    if (!say('open')) { onDone && onDone(); return; }
    const was = hideHud(), zh = lang === 'zh', durOf = (s) => 2.4 + [...s].length * (zh ? 0.17 : 0.055);
    studio = buildNewsStudio(say('wall') || 'WORLD NEWS');
    const anchor = addActor(studio, Object.assign(outfit('business', true), {extras:[], style:'bob', npc:'npc_anchor'}), -0.5, 0.05, 0, 1); anchor.root.position.y = studio.stand;
    const crew = ids.map((id, k) => { const o = k < 5 ? (k - 5) * 0.56 - 0.2 : (k - 4) * 0.56 + 0.2, c = addActor(studio, PHASES[k].hero, -0.5 + o, -0.62 - 0.5 * (1 - Math.min(1, Math.abs(o) / 2.9)), -o * 0.075, 0.94);   /* five on her right, four on her left: nobody stands behind the anchor */ c.root.position.y = studio.stageY(c.root.position.x, c.root.position.z); c.root.visible = false; c.actM = k % 2; return c; });
    // what each one does behind the desk, in slow turns: some wave, some clap, one lays a hand on the heart; neighbours never do the same thing together
    const SHOW = [[['acWave', 5.6], ['acClap', 5.2], ['acJoy', 5], ['acWave', 6]], [['acClap', 5], ['acHeart', 5.6], ['acWave', 6], ['acClap', 6]], [['acHeart', 5.2], ['acWave', 5.8], ['acClap', 5.4], ['acHands', 7]], [['acWave', 6], ['acJoy', 5], ['acHeart', 5.4], ['acClap', 6]], [['acClap', 5.6], ['acWave', 5.6], ['acProud', 6], ['acWave', 6]],
      [['acWave', 5.4], ['acHeart', 5.6], ['acClap', 5.6], ['acWave', 6]], [['acJoy', 5], ['acClap', 5.4], ['acWave', 6], ['acClap', 6]], [['acClap', 5.2], ['acWave', 6], ['acHeart', 5.6], ['acHands', 7]], [['acWave', 5.8], ['acClap', 5.4], ['acWave', 5.4], ['acHeart', 6]]];
    // a ball with its pentagons, a small quadcopter
    const ballT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#16181c';
      for (let i = 0; i < 12; i++) { const x = (i % 6) * 43 + (i < 6 ? 10 : 31), y = i < 6 ? 34 : 92; g.beginPath(); for (let a = 0; a < 5; a++) { const q = a * 1.2566 - 1.57; g.lineTo(x + Math.cos(q) * 13, y + Math.sin(q) * 13); } g.fill(); }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
    const drone = () => LANYUN.drone(0.62);   // the very quadcopter of the game (models/drone.glb)
    // body language for the cameras (js/leads.js): each move blends slowly into the next one; nothing here switches from one pose to another
    const CREW = {lead:1, film:1, modes:{}, idle:['acListen', 'acHands', 'acProud'], cheer:['acWave', 'acClap', 'acJoy'], greet:['acWave']}, film = c => { c.movePool = CREW; return c; }; crew.forEach(film);
    const act = (c, list, dt, still) => {   // list: [move, seconds] one after the other, the last one again and again; still: how long to stand before the first
      if (c.actT === undefined) { c.actT = -(still || 0); c.actI = -1; c.actN = 0; } c.actT += dt; if (c.actT >= c.actN) { c.actI = Math.min(list.length - 1, c.actI + 1); const [m, d] = list[c.actI]; c.actN = c.actT + d; MOVES.play(c, m, d + 0.1); if (c.mvForce && c.actM) c.mvForce.mir = 1; } animChar(c, dt, 0, 'idle'); };
    const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
    const lift = (u) => ({hip:[-1.45 * u, 0], knee:[1.5 * u, 0.08], sh:[0.12, 0.12], shz:[-0.32, 0.32], el:[-0.5, -0.5]});
    // the reports
    const segs = [{kind:'studio', shot:'open', line:say('open')}];
    ids.forEach((id, k) => { const line = say(id); if (!line) return; const st = buildBackdropScene(WRAP_BG[id] || id), two = id === 'delhi' && PHASES[k].sidekick, x0 = two ? -0.86 : id === 'rio' || id === 'ba' ? -0.34 : -0.28, r0 = two ? 0.2 : id === 'ba' ? 0.75 : 0, c = addActor(st, PHASES[k].hero, x0, 0.15, r0, 1), s = {r0, kind:'city', id, k, st, c, line, cap:say('cap.' + id), mode:'greet'};
      if (id === 'rio') { try { const w = c.wrists[1], n0 = w.children.length; giveFlag(c, 'br'); w.children.slice(n0).forEach(o => { o.position.multiplyScalar(0.5); o.scale.multiplyScalar(0.5); if (c.glb && !c.glbNpc) adoptProp(c, o, 1); }); } catch (e) {} s.mode = 'wave'; s.up = 1; }   /* a fan's hand flag, waved */
      else if (id === 'amazon' || id === 'barcelona') s.mode = 'glad';
      else if (id === 'paris') { try { const T2 = giveTools(c); Object.keys(T2).forEach(n => T2[n].visible = n === 'violin'); if (T2.violin.userData.mate) T2.violin.userData.mate.visible = true; } catch (e) {} s.mode = 'violin'; }
      else if (id === 'ba') { s.ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({map:ballT, roughness:0.4})); st.scene.add(s.ball); s.mode = 'juggle';
        try { c.pose = lift(1); for (let i = 0; i < 30; i++) animChar(c, 0.05, 0, 'pose'); c.root.updateMatrixWorld(true); const kn = [0, 1].map(i => (c.glb ? c.glb.B[i ? 'shin_p' : 'shin_n'] : c.knees[i]).getWorldPosition(new THREE.Vector3())); s.kc = kn[0].y > kn[1].y ? kn[0] : kn[1]; } catch (e) { s.kc = new THREE.Vector3(-0.1, 0.55, 0.45); } }
      else if (id === 'china') { s.drone = drone(); st.scene.add(s.drone); try { const T2 = giveTools(c); Object.keys(T2).forEach(n => T2[n].visible = n === 'phone'); } catch (e) {} s.mode = 'pilot'; s.wide = 1; }
      else if (id === 'geneva') s.mode = 'confTalk';
      else s.mode = 'wave';
      if (two) { s.c2 = film(addActor(st, PHASES[k].sidekick, -0.02, 0.12, 0.02, 1)); s.mode = 'namaste'; }
      if (s.mode !== 'violin' && s.mode !== 'juggle') film(c);
      segs.push(s); });
    segs.push({kind:'studio', shot:'congrats', line:say('congrats')}, {kind:'studio', shot:'act', line:say('act'), extra:4.5}, {kind:'studio', shot:'weather', line:say('weather'), extra:3}, {kind:'studio', shot:'bye', line:say('bye'), extra:3.5}, {kind:'end', line:'', d:5});
    let t0 = 0; segs.forEach(s => { s.d = s.d || durOf(s.line) + (s.extra || 0) + (s.kind === 'city' ? 0.6 : 0); s.t0 = t0; t0 += s.d; }); const total = t0;
    const chips = arr('chips'), wx = arr('wx'), tick = arr('ticker');
    mountUI(`<div id="wrWipe" style="position:absolute;inset:-10% -60%;background:linear-gradient(100deg,transparent 30%,#d6001c 30%,#d6001c 46%,#1d63c8 46%,#1d63c8 62%,transparent 62%);transform:translateX(-120%);z-index:5"></div>
      <div style="position:absolute;left:18px;top:16px;display:flex;gap:10px;align-items:center"><b style="background:linear-gradient(180deg,#f01f38,#c40a20);padding:4px 14px;transform:skewX(-9deg);font:800 14px Oswald,sans-serif;letter-spacing:.06em">● ${esc(T('ui.live'))}</b><b style="font:700 18px Oswald,sans-serif;text-shadow:0 1px 4px #000">WORLD NEWS</b><b style="background:#f2c400;color:#111;padding:3px 9px;border-radius:3px;font:800 13px Oswald,sans-serif;letter-spacing:.08em">${esc(say('special'))}</b></div>
      <div id="wrHead" style="position:absolute;left:18px;top:62px;max-width:min(60vw,640px);background:rgba(255,255,255,.95);color:#0d1626;padding:8px 14px;border-left:8px solid #d6001c;font:800 clamp(16px,2.4vw,26px)/1.15 Oswald,sans-serif;letter-spacing:.02em;text-transform:uppercase;opacity:0;transform:translateX(-30px);transition:opacity .45s,transform .45s"></div>
      <div id="wrWin" style="position:absolute;border:2px solid rgba(255,255,255,.92);border-right:4px solid var(--ac);box-shadow:0 10px 34px rgba(0,0,0,.55);display:none"></div>
      <div style="position:absolute;left:0;right:0;bottom:30px;padding:0 0 10px 18px"><div id="wrCity" style="display:inline-block;background:var(--ac);color:var(--aci);padding:4px 26px 4px 15px;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%);text-transform:uppercase;font:700 15px Oswald,sans-serif;letter-spacing:.05em"></div>
        <div id="wrLine" style="background:var(--pan);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);max-width:min(66vw,780px);padding:13px 34px 13px 18px;font:600 clamp(14px,2.0vw,20px)/1.38 Inter,sans-serif;min-height:2.7em;border-left:4px solid var(--ac)"></div></div>
      <div style="position:absolute;left:0;right:0;bottom:0;height:30px;background:#0d1626;border-top:2px solid #d6001c;overflow:hidden;display:flex;align-items:center"><b style="position:relative;z-index:2;background:#d6001c;height:100%;display:flex;align-items:center;padding:0 10px;font:800 12px Oswald,sans-serif;letter-spacing:.06em;white-space:nowrap">${esc(say('humor'))}</b>
        <div id="wrTick" style="white-space:nowrap;font:600 13px Inter,sans-serif;padding-left:20px;will-change:transform">${tick.map(s => '● ' + esc(s)).join('&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;')}</div></div>
      <div id="wrChips" style="position:absolute;left:50%;top:15%;transform:translateX(-50%);width:min(90vw,820px);display:flex;flex-wrap:wrap;gap:10px;justify-content:center">${chips.map((s, i) => `<span class="wrChip" data-i="${i}" style="background:rgba(255,255,255,.95);color:#0d1626;border-radius:22px;padding:8px 16px;font:700 clamp(13px,1.7vw,18px) Inter,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;transform:translateY(16px) scale(.9);transition:opacity .4s,transform .5s cubic-bezier(.2,.9,.25,1.3)">${esc(s)}</span>`).join('')}</div>
      <div id="wrWx" style="position:absolute;left:50%;top:12%;transform:translateX(-50%) scale(.96);width:min(92vw,860px);background:linear-gradient(160deg,rgba(14,52,110,.96),rgba(8,24,56,.96));border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.5);padding:14px 18px 16px;opacity:0;transition:opacity .5s,transform .5s">
        <div style="font:800 clamp(16px,2.2vw,24px) Oswald,sans-serif;letter-spacing:.08em;margin-bottom:10px">🌍 ${esc(say('wxTitle'))}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${wx.map(([e, p, f], i) => `<div class="wrWx" style="background:rgba(255,255,255,.1);border-radius:8px;padding:8px 10px;opacity:0;transform:translateY(10px);transition:opacity .35s,transform .35s"><div style="font-size:26px;line-height:1">${e}</div><div style="font:700 13px Oswald,sans-serif;letter-spacing:.04em;margin-top:4px">${esc(p)}</div><div style="font:500 12px Inter,sans-serif;opacity:.85">${esc(f)}</div></div>`).join('')}</div></div>
      <div id="wrEnd" style="position:absolute;inset:0;background:#05080f;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;transition:opacity 1s;z-index:6">
        <div style="font:600 13px Inter,sans-serif;letter-spacing:.32em;opacity:.7">THE END OF THE WORLD TOUR</div><div style="font:800 clamp(44px,9vw,110px)/1 Oswald,sans-serif;letter-spacing:.12em;margin:10px 0 6px">${esc(say('endTitle'))}</div>
        <div style="width:min(40vw,380px);height:3px;background:linear-gradient(90deg,transparent,#d6001c,#f2c400,#1d63c8,transparent);margin:6px 0 14px"></div><div style="font:600 clamp(14px,2vw,20px) Inter,sans-serif;opacity:.92;text-align:center;padding:0 20px">${esc(say('endSub'))}</div></div>${skipHint()}`);
    wr = {segs, total, cur:-1, tt:0};
    try { M.play('news', 0.55); } catch (e) {}
    const segAt = (t) => { let i = segs.length - 1; while (i > 0 && t < segs[i].t0) i--; return i; };
    const camS = new THREE.Vector3(), lookS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
    begin({final:true, step() { const i = segAt(run.t); if (i >= segs.length - 1) return end(); run.t = segs[i + 1].t0; },
      cleanup() { restoreHud(was); if (wr) { wr.segs.forEach(s => s.st && s.st.chars.forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); })); wr = null; } },
      done() { onDone && onDone(); },
      update(dt) {
        const t = (run.t += dt); if (!wr) return; if (studio && studio.tick) studio.tick(dt); if (t >= total) return end();
        const i = segAt(t), S = segs[i], u = (t - S.t0) / S.d;
        if (i !== wr.cur) { wr.cur = i; wr.tt = 0; const ln = $('wrLine'); if (ln) ln.textContent = '';
          if (S.line) { anchor.sayText = S.line; anchor.sayDur = durOf(S.line) - 0.5; sfx(660, 0.07, 'sine', 0.04); }
          const wp = $('wrWipe'); if (wp && i > 0) { wp.style.transition = 'none'; wp.style.transform = 'translateX(-120%)'; void wp.offsetWidth; wp.style.transition = 'transform .7s cubic-bezier(.6,0,.4,1)'; wp.style.transform = 'translateX(120%)'; S_('cine_whoosh'); }
          const hd = $('wrHead'); if (hd) { const on = S.kind === 'city' && S.cap; hd.textContent = on ? S.cap : ''; hd.style.opacity = on ? 1 : 0; hd.style.transform = on ? 'none' : 'translateX(-30px)'; }
          const cy = $('wrCity'); if (cy) { cy.textContent = S.kind === 'city' ? T(S.id + '.city') : 'WORLD NEWS'; }
          if (S.shot === 'bye') crew.forEach(c => c.root.visible = true);
          if (S.kind === 'end') { const e = $('wrEnd'); if (e) e.style.opacity = 1; try { S_('cine_finale_applause', {duck:0.3}); } catch (e2) {} } }
        wr.tt += dt; const L = S.line, n = Math.min([...L].length, Math.floor(wr.tt * (zh ? 18 : 44))), el = $('wrLine'); if (el && el.parentNode) { el.parentNode.style.display = L ? '' : 'none'; if (L && el.textContent.length !== n) el.textContent = [...L].slice(0, n).join(''); }
        const talking = L && wr.tt < durOf(L) - 0.5; if (talking) anchor.talkT = 0.12; animChar(anchor, dt, 0, talking ? 'anchorTalk' : 'anchor');
        { const tk = $('wrTick'); if (tk) { const w = tk.scrollWidth + innerWidth; tk.style.transform = 'translateX(' + (innerWidth - (t * 70) % w) + 'px)'; } }
        // chips and weather cards come in one by one while the anchor speaks
        document.querySelectorAll('.wrChip').forEach((c) => { const on = S.shot === 'act' && wr.tt > 1.2 + (+c.dataset.i) * 0.55; if (c.dataset.on !== String(on)) { c.dataset.on = String(on); c.style.opacity = on ? 1 : 0; c.style.transform = on ? 'none' : 'translateY(16px) scale(.9)'; } });
        { const w = $('wrWx'); if (w) { const on = S.shot === 'weather'; if (w.dataset.on !== String(on)) { w.dataset.on = String(on); w.style.opacity = on ? 1 : 0; w.style.transform = on ? 'translateX(-50%) scale(1)' : 'translateX(-50%) scale(.96)'; } }
          document.querySelectorAll('.wrWx').forEach((c, j) => { const on = S.shot === 'weather' && wr.tt > 0.6 + j * 0.28; if (c.dataset.on !== String(on)) { c.dataset.on = String(on); c.style.opacity = on ? 1 : 0; c.style.transform = on ? 'none' : 'translateY(10px)'; } }); }
        // the report: the hero (and props) in the scenery
        if (S.kind === 'city') { const c = S.c, k = S.k, T0 = run.t;
          if (S.mode === 'juggle') { const per = 0.95, tau = (T0 % per) / per, dl = tau < 0.5 ? tau : tau - 1; c.pose = lift(Math.exp(-((dl / 0.17) ** 2))); animChar(c, dt, 0, 'pose');   /* the ball meets the thigh as the knee tops out */
            S.ball.position.set(S.kc.x, S.kc.y + 0.17 + 0.62 * 4 * tau * (1 - tau), S.kc.z + 0.02); S.ball.rotation.x -= dt * 5; }
          else if (S.mode === 'namaste') { for (const cc of [c, S.c2]) act(cc, cc === c ? [['namaste', 3.4], ['acWave', 5.2], ['acHeart', 5.4], ['acWave', 5.2]] : [['namaste', 3.4], ['jsWave', 5.8], ['jsWarm', 4.4], ['jsWave', 5.4]], dt, cc === c ? 0.35 : 0.5); }   /* the same greeting as everywhere else in the game (js/movelib.js) */
          else if (S.mode === 'pilot') { if (wr.tt < S.d * 0.55) animChar(c, dt, 0, 'phone'); else act(c, [['acWave', 5.6]], dt); }
          else if (S.mode === 'glad') act(c, [['acJoy', 5], ['acWave', 5.4], ['acClap', 5.2], ['acHeart', 5.6]], dt, 0.2);
          else if (S.mode === 'wave') act(c, S.up ? [['acWave', 30]] : [['acWave', 5.2], ['acTell', 5.4], ['acWave', 5.2], ['acProud', 6]], dt, 0.3);
          else animChar(c, dt, 0, S.mode);
          if (S.drone) { S.drone.position.set(0.5 + Math.sin(T0 * 0.9) * 0.12, 2.12 + Math.sin(T0 * 2.1) * 0.06, 0.5 + Math.cos(T0 * 0.7) * 0.1); S.drone.rotation.set(Math.sin(T0 * 1.3) * 0.08, -0.4 + Math.sin(T0 * 0.7) * 0.15, Math.sin(T0 * 1.7) * 0.06); (S.drone.userData.rot || []).forEach(r => r.rotation.y += dt * 40); }
          c.root.rotation.y = S.r0 + (S.mode === 'juggle' ? 0 : Math.sin(T0 * 0.5) * 0.04); }
        // the studio
        crew.forEach((c, j) => { if (c.root.visible) act(c, SHOW[j % 9], dt, 0.15 + (j * 0.37) % 1.1); });
        rect();
      },
      render() { if (!wr || wr.cur < 0) return; const S = segs[wr.cur], u = Math.min(1, (run.t - S.t0) / S.d), e = u * u * (3 - 2 * u), W = innerWidth, H = innerHeight;
        const full = {x:0, y:0, w:W, h:H};
        if (S.kind === 'city') { const cam = S.st.cam; cam.fov = 34; const wd = S.wide ? 0.6 : S.up ? 0.35 : 0, up = S.up ? 0.34 : 0; cam.position.set(Math.sin(run.t * 0.25) * 0.08, 1.42 + wd * 0.2 - e * 0.04, 3.4 + wd - e * 0.55); cam.lookAt(0, 1.3 + wd * 0.3 + up, 0); cam.aspect = W / H; cam.updateProjectionMatrix(); drawWindow(full, S.st);
          const r = rect(); studio.cam.fov = 39; studio.cam.position.set(-0.3, 1.63, 1.3); studio.cam.lookAt(-0.33, 1.54, 0); studio.cam.aspect = r.w / r.h; studio.cam.updateProjectionMatrix(); drawWindow(r, studio); return; }
        const sc = studio.cam; let p, l, f = 34;
        if (S.shot === 'open') { p = tmpP.set(1.9 - e * 2.1, 2.05 - e * 0.36, 4.9 - e * 2.9); l = tmpL.set(-0.45, 1.5 - e * 0.02, 0); f = 40 - e * 6; }
        else if (S.shot === 'congrats') { p = tmpP.set(-0.3 + Math.sin(run.t * 0.3) * 0.05, 1.55, 2.3 - e * 0.25); l = tmpL.set(-0.45, 1.4, 0); f = 32; }
        else if (S.shot === 'act') { p = tmpP.set(0.6, 1.55, 2.6 - e * 0.3); l = tmpL.set(-0.35, 1.35, 0); }
        else if (S.shot === 'weather') { p = tmpP.set(-1.2, 1.7, 3.2); l = tmpL.set(-0.2, 1.3, -0.4); }
        else { p = tmpP.set(-0.5 - e * 0.18, 1.66 + e * 0.42, 1.9 + e * 3.0); l = tmpL.set(-0.5 - e * 0.2, 1.42 - e * 0.02, -0.7); f = 34 + e * 10; }
        sc.position.copy(p); sc.lookAt(l); sc.fov = f; sc.aspect = W / H; sc.updateProjectionMatrix(); drawWindow(full, studio); } });
    const rect = () => { const w = $('wrWin'), S = wr && segs[wr.cur], on = S && S.kind === 'city', r = frameRect(); if (w) { w.style.display = on ? '' : 'none'; w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    const S_ = (n, o) => { try { return S(n, o); } catch (e) { return false; } };
  }
  function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

  return {
    news, call, finale, wrap, SELFIE, fullscreen: () => !!fin || !!wr || !!(run && run.swap) || !!(window.OPENING && OPENING.active()),
    _k: {begin, end, mountUI, unmountUI, skipHint, hideHud, restoreHud},   // shared with the opening film (js/opening.js)
    active: () => !!run,
    film: () => run,
    skip: () => { const r = run; if (r && !r.final) r.skipAll ? r.skipAll() : end(); },   // straight to the end of the film (js/skip.js)
    step: () => run && run.step && run.step(),   // tests: the next part of the closing broadcast
    update: (dt) => { if (run) run.update(dt); },
    render: () => { if (run && run.render) run.render(); },
    end
  };
})();
window.CINE = CINE;
