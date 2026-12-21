'use strict';
/* =====================================================================
   PARIS FINALE — "La Fanfare de la République": a rhythm game.
   Jacques duets with the band at the centre of the square. The band and his violin are two stems played on the Web Audio clock;
   his violin only sounds on the notes the player hits. The notes come from js/concert_chart.js (written by tools/fanfare).
   Hits warm the crowd up and more people come into the square; misses cool it down and people leave. If the square empties the
   song stops: try again (or, after two tries, skip). On success, WORLD NEWS goes live from the square.
   ===================================================================== */
const CONCERT = (() => {
  const C = {active:false};
  const LANE_COL = ['#ff5a8a', '#ffc21a', '#3ad1ff', '#7aff6a'], KEYS = [['ArrowLeft', 'KeyD'], ['ArrowDown', 'KeyF'], ['ArrowUp', 'KeyJ'], ['ArrowRight', 'KeyK']];
  const KEYLBL = ['←', '↓', '↑', '→'], GP_BTN = [2, 0, 3, 1], GP_LBL = ['X', 'A', 'Y', 'B'];
  const WIN = {easy:{p:0.07, g:0.14, m:0.2}, normal:{p:0.05, g:0.105, m:0.16}, hard:{p:0.04, g:0.085, m:0.14}};
  let BUF = null, loading = null;
  // ---------------------------------------------------------------- audio
  C.preload = () => {   // fetch and decode both stems once (needs the audio context: called again at start if it did not exist yet)
    if (BUF) return Promise.resolve(BUF);
    if (loading || typeof M === 'undefined' || !M.ctx) return loading;
    const get = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(ab => new Promise((ok, no) => M.ctx.decodeAudioData(ab, ok, no)));
    loading = Promise.all([get('audio/concert/band.mp3'), get('audio/concert/violin.mp3')]).then(([b, v]) => { BUF = {band:b, violin:v}; return BUF; }).catch(e => { console.error(e); loading = null; throw e; });
    return loading;
  };
  let src = [], vGain = null, out = null, t0 = 0, songOff = 0;
  const latency = () => { const c = M.ctx; return (c.outputLatency || 0) + (c.baseLatency || 0); };
  let userOff = 0; try { userOff = +(localStorage.getItem('eowt_avoff') || 0) || 0; } catch (e) {}
  C.songTime = () => M.ctx.currentTime - t0 - latency() + userOff;   // what the player hears now, in song seconds
  function startAudio(from = 0) {
    stopAudio(); const ctx = M.ctx; out = ctx.createGain(); out.gain.value = 1.0; out.connect(M.master);
    vGain = ctx.createGain(); vGain.gain.value = 0; vGain.connect(out);
    const at = ctx.currentTime + 0.25; t0 = at - from;
    for (const [k, g] of [['band', out], ['violin', vGain]]) { const s = ctx.createBufferSource(); s.buffer = BUF[k]; s.connect(g); s.start(at, from); src.push(s); }
  }
  function stopAudio(fade = 0) {
    const ctx = M.ctx; if (out && fade) { out.gain.setTargetAtTime(0, ctx.currentTime, fade / 4); const ss = src; setTimeout(() => ss.forEach(s => { try { s.stop(); } catch (e) {} }), fade * 1000 + 100); }
    else src.forEach(s => { try { s.stop(); } catch (e) {} });
    src = [];
  }
  function openViolin(tStart, tEnd) {   // let Jacques' stem through for one note (song seconds)
    const ctx = M.ctx, now = ctx.currentTime, a = Math.max(now, t0 + tStart - 0.012), b = Math.max(a + 0.05, t0 + tEnd + 0.02), g = vGain.gain;
    g.cancelScheduledValues(a); g.setTargetAtTime(1, a, 0.004); g.setTargetAtTime(0, b, 0.03);
  }
  function squeak() {   // a wrong note: a scratchy bow and a sour pair of pitches
    const ctx = M.ctx, now = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.16, now + 0.01); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22); g.connect(out || M.master);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 3; bp.connect(g);
    for (const f of [740, 783]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, now); o.frequency.linearRampToValueAtTime(f * 0.94, now + 0.2); o.connect(bp); o.start(now); o.stop(now + 0.24); }
    const n = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = nb; n.connect(bp); n.start(now);
  }
  // ---------------------------------------------------------------- chart and judging
  let notes = [], secs = [], st = null;
  function prepare() {
    const CH = window.CONCERT_CHART; secs = CH.sections; const easy = E.diff === 'easy';
    notes = CH.notes.map(([t, d, l, who]) => ({t, d, l, who, j:null}));
    if (easy) { const keep = []; let last = -9; for (const n of notes) { if (n.t - last >= 0.3 || n.d >= 0.45) { keep.push(n); last = n.t; } } notes = keep; }   // easy: no fast runs
  }
  const MISS = {easy:2.5, normal:3.5, hard:5};   // the square stays warm if about 3 notes in 5 land (2 in 4 on easy)
  function judge(l, ts) {
    const W = WIN[E.diff] || WIN.normal; let best = null, bd = 9;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.m) break; if (n.j || n.l !== l) continue; const d = Math.abs(n.t - ts); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > W.m) {   // nothing to play in that lane: a stray note only costs if another lane has a note right now
      let near = false; for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.g) break; if (!n.j && Math.abs(n.t - ts) < W.g) near = true; }
      if (near) { squeak(); st.meter -= E.diff === 'easy' ? 1 : 2; st.combo = 0; pop('miss', l); }
      return; }
    if (bd <= W.g) { best.j = bd <= W.p ? 'p' : 'g'; st.hits++; if (best.j === 'p') st.perfect++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.meter += best.j === 'p' ? 2.4 : 1.8; openViolin(best.t, best.t + best.d); pop(best.j, l); flash(l); }
    else { best.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; squeak(); pop('miss', l); }
  }
  function autoMiss(ts) {
    const W = WIN[E.diff] || WIN.normal;
    while (st.first < notes.length && notes[st.first].j) st.first++;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts - W.g) break; if (!n.j) { n.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; pop('miss', n.l); } }
  }
  // ---------------------------------------------------------------- input
  function cardKey(retry) { const b = document.querySelector('#cCard ' + (retry ? '#cRetry' : '#cSkip')); if (b) { b.click(); return true; } return false; }
  function press(l) { if (st && st.over && (l === 1 || l === 3) && cardKey(l === 1)) return;   /* on the fail card: A / down = try again, B / right = go on */
    if (!st || st.over || st.paused || !st.started) return; const ts = C.songTime(); if (ts < -0.5) return; judge(l, ts); laneDown(l); }
  function onKey(e) {
    if (!C.active) return;
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') { userOff += e.code === 'BracketLeft' ? -0.01 : 0.01; userOff = Math.round(userOff * 100) / 100; try { localStorage.setItem('eowt_avoff', userOff); } catch (er) {} if (st) st.offMsg = 2; e.preventDefault(); e.stopPropagation(); return; }
    if (st && st.over && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) { if (cardKey(e.code !== 'Escape')) { e.preventDefault(); e.stopPropagation(); } return; }
    const l = KEYS.findIndex(k => k.includes(e.code)); if (l < 0) return;
    e.preventDefault(); e.stopPropagation(); if (e.repeat) return; press(l);
  }
  let gpPrev = [];
  function pollPad() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; } if (!gp) return;
    GP_BTN.forEach((b, l) => { const on = !!(gp.buttons[b] && gp.buttons[b].pressed) || (l === 0 && gp.buttons[14] && gp.buttons[14].pressed) || (l === 1 && gp.buttons[13] && gp.buttons[13].pressed) || (l === 2 && gp.buttons[12] && gp.buttons[12].pressed) || (l === 3 && gp.buttons[15] && gp.buttons[15].pressed); if (on && !gpPrev[l]) press(l); gpPrev[l] = on; }); }
  // ---------------------------------------------------------------- HUD
  let H = null;
  const CSS = `#cHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:Oswald,Inter,system-ui,sans-serif;color:#fff}
#cHud .top{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:min(760px,94vw)}
#cHud .who{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;text-shadow:0 2px 6px #000}
#cHud .who b{font-size:22px;letter-spacing:1px}#cHud .who span{font-size:16px;padding:3px 10px;border-radius:14px;background:#0008}
#cHud .who span.turn{background:#ffc21a;color:#1a1a1a;animation:cPulse .5s infinite alternate}
@keyframes cPulse{from{transform:scale(1)}to{transform:scale(1.08)}}
#cHud canvas{width:100%;height:auto;display:block;border-radius:12px;box-shadow:0 6px 24px #0009}
#cHud .meter{position:absolute;right:16px;top:50%;transform:translateY(-50%);width:26px;height:min(52vh,360px);border-radius:14px;background:#0009;border:2px solid #fff6;overflow:hidden}
#cHud .meter i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,#ff3a3a,#ffc21a 45%,#3aff7a);transition:height .25s}
#cHud .mLbl{position:absolute;right:50px;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;font-size:14px;letter-spacing:2px;text-shadow:0 2px 4px #000}
#cHud .people{position:absolute;right:12px;top:calc(50% + min(26vh,180px) + 12px);font-size:15px;text-align:right;text-shadow:0 2px 4px #000;white-space:nowrap}
#cHud .combo{position:absolute;left:50%;top:calc(14px + 40px + min(190px,25vw));transform:translateX(-50%);font-size:20px;text-shadow:0 2px 6px #000}
#cHud .combo b{font-weight:700;letter-spacing:.5px}#cHud .combo .jp{color:#7aff6a}#cHud .combo .jg{color:#ffc21a}#cHud .combo .jmiss{color:#ff5a5a}
body.cOn #toast{display:none!important}
#cHud .msg{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-size:clamp(26px,5vw,48px);text-shadow:0 4px 12px #000;text-align:center;transition:opacity .3s}
#cHud .msg small{display:block;font-size:.42em;opacity:.9;margin-top:6px}
#cHud .pad{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:12px;pointer-events:auto}
#cHud .pad button{width:min(20vw,92px);height:min(20vw,92px);border-radius:50%;border:3px solid #fff8;font-size:30px;color:#fff;touch-action:none}
@media (max-height:520px){#cHud .top{width:min(560px,60vw);top:6px}#cHud .who{margin-bottom:3px}#cHud .who b{font-size:16px}#cHud .who span{font-size:12px;padding:2px 8px}#cHud .combo{top:calc(6px + 28px + min(140px,15vw));font-size:15px}#cHud .pad{bottom:8px;gap:10px}#cHud .pad button{width:62px;height:62px;font-size:24px}#cHud .meter{width:18px;height:min(46vh,360px)}#cHud .mLbl{font-size:11px;right:36px}#cHud .people{font-size:12px;top:calc(50% + 23vh + 8px)}#cHud .msg{font-size:24px}}
#cHud .off{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-size:14px;background:#000a;padding:4px 10px;border-radius:8px}
#cCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:41;background:#fff;color:#111;border-radius:14px;box-shadow:0 12px 40px #000a;border-top:7px solid #0055a4;padding:18px 22px;max-width:min(460px,90vw);text-align:center;font:15px/1.45 system-ui,sans-serif}
#cCard h3{margin:0 0 6px;font:800 24px Oswald,system-ui}#cCard .row{display:flex;justify-content:space-around;margin:12px 0;font-size:14px}#cCard .row b{display:block;font:700 24px Oswald}
#cCard .btn{margin:6px}
#cCard .btn small{display:block;font-size:10px;opacity:.7;letter-spacing:.5px;margin-top:2px}
#cLive{position:fixed;inset:0;z-index:31;pointer-events:none;font-family:Oswald,Inter,system-ui,sans-serif;color:#fff}
#cLive .bars{position:absolute;left:0;right:0;height:7vh;background:#000}
#cLive .logo{position:absolute;left:3vw;top:calc(7vh + 14px);display:flex;gap:8px;align-items:center}
#cLive .logo b{background:#d6001c;padding:4px 10px;font-size:20px;letter-spacing:1px}#cLive .logo span{background:#111;padding:4px 10px;font-size:20px}
#cLive .live{position:absolute;right:3vw;top:calc(7vh + 14px);background:#d6001c;padding:4px 10px;font-size:18px;display:flex;gap:8px;align-items:center}
#cLive .live i{width:10px;height:10px;border-radius:50%;background:#fff;animation:cBlink 1s infinite}
@keyframes cBlink{50%{opacity:.15}}
#cLive .lt{position:absolute;left:3vw;bottom:calc(7vh + 54px);max-width:min(720px,88vw)}
#cLive .lt .nm{display:inline-block;background:#fff;color:#111;padding:4px 12px;font-size:18px}#cLive .lt .nm small{color:#d6001c;margin-left:8px}
#cLive .lt .hl{background:#0055a4;padding:6px 12px;font-size:clamp(18px,2.6vw,28px);margin-top:4px}
#cLive .lt .say{background:#000c;padding:8px 12px;font:16px/1.4 Inter,system-ui,sans-serif;margin-top:4px;min-height:2.8em}
#cLive .tick{position:absolute;left:0;right:0;bottom:7vh;height:40px;background:#111;display:flex;align-items:center;overflow:hidden;white-space:nowrap}
#cLive .tick b{background:#d6001c;height:100%;display:flex;align-items:center;padding:0 12px;flex:none;z-index:1}
#cLive .tick span{display:inline-block;padding-left:100%;animation:cTick 26s linear infinite;font-size:17px}
@keyframes cTick{to{transform:translateX(-100%)}}
#cLive .rec{position:absolute;left:50%;top:calc(7vh + 18px);transform:translateX(-50%);font:14px monospace;background:#0008;padding:3px 8px}`;
  function hud(on) {
    if (!on) { if (H) { H.root.remove(); H = null; } return; }
    if (!C.wasHud && typeof CINE !== 'undefined' && CINE._k) { C.wasHud = CINE._k.hideHud(); document.body.classList.add('cOn'); const t = document.getElementById('toast'); if (t) t.classList.remove('show'); }   /* the game's own HUD would sit on top of the highway */
    if (!document.getElementById('cHudCss')) { const s = document.createElement('style'); s.id = 'cHudCss'; s.textContent = CSS; document.head.appendChild(s); }
    const r = document.createElement('div'); r.id = 'cHud';
    r.innerHTML = `<div class="top"><div class="who"><b class="wn"></b><span class="ws"></span></div><canvas width="760" height="190"></canvas></div><div class="combo"></div>
      <div class="mLbl">${esc(T('concert.meter'))}</div><div class="meter"><i></i></div><div class="people"></div><div class="msg"></div>` + (isTouch ? `<div class="pad">${KEYLBL.map((k, i) => `<button data-l="${i}" style="background:${LANE_COL[i]}55">${k}</button>`).join('')}</div>` : '') + '<div class="off" style="display:none"></div>';
    document.body.appendChild(r);
    H = {root:r, cv:r.querySelector('canvas'), wn:r.querySelector('.wn'), ws:r.querySelector('.ws'), meter:r.querySelector('.meter i'), people:r.querySelector('.people'), msg:r.querySelector('.msg'), combo:r.querySelector('.combo'), off:r.querySelector('.off'), pops:[], flash:[0, 0, 0, 0], down:[0, 0, 0, 0]};
    H.g = H.cv.getContext('2d');
    r.querySelectorAll('.pad button').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(+b.dataset.l); }));
  }
  function pop(kind, l) { if (H) { H.pops = H.pops.filter(p => p.l !== l); H.pops.push({kind, l, t:0}); H.lastJ = {kind, at:performance.now()}; } }
  function flash(l) { if (H) H.flash[l] = 1; }
  function laneDown(l) { if (H) H.down[l] = 1; }
  function say(html, sec) { if (!H) return; H.msg.innerHTML = html; H.msg.style.opacity = 1; H.msgT = performance.now() + sec * 1000; }   /* wall clock: a slow frame rate must not keep a message up */
  const SHOW = 2.4, HITX = 92;
  function drawHud(dt, ts) {
    if (!H) return; const g = H.g, W = 760, Hh = 190, lane = (Hh - 30) / 4, y0 = 15;
    g.clearRect(0, 0, W, Hh); g.fillStyle = 'rgba(10,14,28,.78)'; g.fillRect(0, 0, W, Hh);
    for (let l = 0; l < 4; l++) { const y = y0 + l * lane; g.fillStyle = l % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; g.fillRect(0, y, W, lane);
      H.flash[l] = Math.max(0, H.flash[l] - dt * 4); H.down[l] = Math.max(0, H.down[l] - dt * 6);
      g.fillStyle = LANE_COL[l]; g.globalAlpha = 0.25 + 0.6 * H.flash[l] + 0.25 * H.down[l]; g.beginPath(); g.arc(HITX, y + lane / 2, lane * 0.42, 0, 7); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = LANE_COL[l]; g.lineWidth = 3; g.beginPath(); g.arc(HITX, y + lane / 2, lane * 0.42, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 ${lane * 0.42}px Oswald, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(GPconn() ? GP_LBL[l] : KEYLBL[l], 34, y + lane / 2); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(HITX - 1, y0, 2, lane * 4);
    // beat lines
    const beat = 60 / 128; for (let k = Math.ceil(ts / beat); k * beat < ts + SHOW; k++) { const x = HITX + (k * beat - ts) / SHOW * (W - HITX - 20); g.fillStyle = k % 4 === 0 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.08)'; g.fillRect(x, y0, k % 4 === 0 ? 2 : 1, lane * 4); }
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts + SHOW) break; if (n.j && n.j !== 'm') continue;
      const x = HITX + (n.t - ts) / SHOW * (W - HITX - 20), y = y0 + n.l * lane + lane / 2, len = Math.max(0, n.d - 0.12) / SHOW * (W - HITX - 20);
      if (x + len < HITX - 30) continue; const miss = n.j === 'm';
      if (len > 8) { g.fillStyle = miss ? 'rgba(120,120,120,.4)' : LANE_COL[n.l] + '66'; g.fillRect(x, y - lane * 0.13, len, lane * 0.26); }
      g.fillStyle = miss ? '#555' : LANE_COL[n.l]; g.beginPath(); g.arc(x, y, lane * 0.34, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - lane * 0.1, y - lane * 0.1, lane * 0.08, 0, 7); g.fill(); }
    H.pops = H.pops.filter(p => (p.t += dt) < 0.45);
    for (const p of H.pops) { const y = y0 + p.l * lane + lane / 2, k = p.t / 0.45; g.globalAlpha = 1 - k;   // a burst at the hit circle; the word goes on the line under the highway
      if (p.kind === 'miss') { const r = lane * 0.2; g.strokeStyle = '#ff4a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(HITX - r, y - r); g.lineTo(HITX + r, y + r); g.moveTo(HITX + r, y - r); g.lineTo(HITX - r, y + r); g.stroke(); }
      else { g.strokeStyle = p.kind === 'p' ? '#fff' : LANE_COL[p.l]; g.lineWidth = p.kind === 'p' ? 1 + 4 * (1 - k) : 3; g.beginPath(); g.arc(HITX, y, lane * (0.36 + k * 0.45), 0, 7); g.stroke();
        if (p.kind === 'p') { g.fillStyle = LANE_COL[p.l]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + p.l, r1 = lane * (0.42 + k * 0.6); g.beginPath(); g.arc(HITX + Math.cos(a) * r1, y + Math.sin(a) * r1, 1 + 3 * (1 - k), 0, 7); g.fill(); } } }
      g.globalAlpha = 1; }
    H.meter.style.height = Math.max(0, Math.min(100, st.meter)) + '%';
    H.people.textContent = '👥 ' + fmt(T('concert.people'), {n:st.people.toLocaleString(lang === 'zh' ? 'zh-CN' : lang)});
    { const J = H.lastJ && performance.now() - H.lastJ.at < 700 ? H.lastJ.kind : null, word = J ? T(J === 'p' ? 'concert.perfect' : J === 'g' ? 'concert.good' : 'concert.miss') : '', cmb = st.combo >= 5 ? fmt(T('concert.combo'), {n:st.combo}) : '';
      const html = (word ? `<b class="j${J}">${esc(word)}</b>` : '') + (word && cmb ? ' · ' : '') + esc(cmb); if (H.combo._h !== html) { H.combo._h = html; H.combo.innerHTML = html; } }
    if (H.msgT != null && performance.now() > H.msgT) { H.msg.style.opacity = 0; H.msgT = null; }
    if (st.offMsg > 0) { st.offMsg -= dt; H.off.style.display = ''; H.off.textContent = fmt(T('concert.offset'), {ms:Math.round(userOff * 1000)}); } else H.off.style.display = 'none';
  }
  const GPconn = () => { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) return true; return false; };
  function whoLine(ts) {   // the banner: whose duet it is and whether Jacques listens or plays
    let s = null, d = null; for (const x of secs) { if (x.t > ts + 0.01) break; if (x.kind === 'call' || x.kind === 'answer') s = x; else if (x.kind !== 'duet') { s = x; d = null; } if (x.kind === 'duet') d = x; }
    if (!s) return ['', '', false];
    const nm = T('concert.names.' + s.who);
    if (s.kind === 'call') return [nm, T('concert.listen'), false];
    if (s.kind === 'answer') return [nm, T('concert.yourTurn'), true];
    if (s.kind === 'tutti') return [T('concert.names.' + s.who), T('concert.together'), true];
    if (s.kind === 'listen') return [T('concert.names.band'), T('concert.listenTheme'), false];
    if (s.kind === 'intro') return [T('concert.title'), T('concert.getReady'), false];
    return [T('concert.names.band'), '', false];
  }
  C.section = (ts) => { let s = null; for (const x of secs) { if (x.t > ts + 0.01) break; if (x.kind !== 'duet') s = x; } return s; };
  // ---------------------------------------------------------------- the run
  C.start = (opts) => {   // opts: {onEnd(result), stage(ts, sec, st), crowd(meter)}
    C.opts = opts; C.active = true; prepare(); C.tries = (C.tries || 0); hud(true);
    addEventListener('keydown', onKey, true);
    st = {first:0, meter:60, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, people:400, over:false, started:false, paused:false, waitT:0};
    say(`${esc(T('concert.loading'))}<small>${esc(T('concert.howto'))}</small><small>${esc(isTouch ? T('concert.keysTouch') : T('concert.keys'))}</small>`, 99);
    const go = () => { if (!C.active) return; st.started = true; const from = window.CONCERT_FROM || 0; if (from) notes.forEach(n => { if (n.t < from) n.j = 'p'; }); startAudio(from);   /* CONCERT_FROM: tests start part-way through */ say(`${esc(T('concert.getReady'))}<small>${esc(isTouch ? T('concert.keysTouch') : T('concert.keys'))}</small>`, 3.2); };
    try { const p = C.preload(); if (!p) throw new Error('no audio'); p.then(() => setTimeout(go, 1400)).catch(() => C.finish(true)); } catch (e) { console.error(e); C.finish(true); }
  };
  C.update = (dt) => {
    if (!C.active || !st) return null;
    pollPad();
    if (!st.started || st.over) { if (H) drawIdle(dt); return st; }
    const ts = C.songTime();
    if (window.CONCERT_AUTO) for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts) break; if (!n.j) judge(n.l, n.t); }
    autoMiss(ts); st.meter = Math.max(0, Math.min(100, st.meter));
    const tgt = Math.round(250 + st.meter * 28 + st.hits * 6); st.people += Math.sign(tgt - st.people) * Math.min(Math.abs(tgt - st.people), Math.max(1, Math.abs(tgt - st.people) * dt * 2));
    st.people = Math.round(st.people);
    const [wn, ws, turn] = whoLine(ts); if (H && (H.wn.textContent !== wn || H.ws.textContent !== ws)) { H.wn.textContent = wn; H.ws.textContent = ws; H.ws.className = 'ws' + (turn ? ' turn' : ''); }
    drawHud(dt, ts);
    if (st.meter <= 0 && !window.CONCERT_AUTO) { fail(); return st; }
    if (ts > window.CONCERT_CHART.end - 0.5) { st.over = true; finishSong(); }
    return st;
  };
  function drawIdle() { const g = H.g; g.clearRect(0, 0, 760, 190); g.fillStyle = 'rgba(10,14,28,.6)'; g.fillRect(0, 0, 760, 190); }
  function fail() {
    st.over = true; st.failAt = C.songTime(); C.tries++; stopAudio(1.2); try { S('crowd_boo') || S('ui_quiz_wrong'); } catch (e) {}
    const canSkip = C.tries >= 2;
    E.later(() => card(`<h3>${esc(T('concert.failT'))}</h3><p>${esc(T('concert.failB'))}</p><button class="btn" id="cRetry">${esc(T('concert.retry'))}<small>${isTouch ? '' : 'Enter · A'}</small></button>` + (canSkip ? `<button class="btn alt" id="cSkip">${esc(T('concert.skip'))}<small>${isTouch ? '' : 'Esc · B'}</small></button>` : ''), (c) => {
      c.querySelector('#cRetry').onclick = () => { c.remove(); C.opts.onRetry && C.opts.onRetry(); restart(); };
      const sk = c.querySelector('#cSkip'); if (sk) sk.onclick = () => { c.remove(); C.finish(true); };
    }), 1300);
  }
  function restart() {   // back to the start of the part that went wrong (a duet, a refrain), with one bar to get in: the parts already played stay played
    const ts = st.failAt || 0; let cp = 0; for (const x of secs) { if (x.t > ts) break; if (['duet', 'tutti', 'build', 'listen'].includes(x.kind)) cp = x.t; }
    const from = Math.max(0, cp - 1.875);
    notes.forEach(n => { if (n.t >= cp) n.j = null; });
    const kept = notes.filter(n => n.j), hits = kept.filter(n => n.j === 'p' || n.j === 'g').length;
    Object.assign(st, {first:0, meter:60, hits, perfect:kept.filter(n => n.j === 'p').length, miss:kept.length - hits, combo:0, over:false, started:false});
    say(esc(T('concert.getReady')), 2.5); setTimeout(() => { if (!C.active) return; st.started = true; startAudio(from); }, 1500);
  }
  function card(html, wire) { const c = document.createElement('div'); c.id = 'cCard'; c.innerHTML = html; document.body.appendChild(c); wire && wire(c); return c; }
  function finishSong() {
    const total = notes.length, acc = total ? st.hits / total : 0, g = acc >= 0.95 ? 0 : acc >= 0.85 ? 1 : acc >= 0.7 ? 2 : 3;
    C.result = {acc, grade:g, perfect:st.perfect, hits:st.hits, total, maxCombo:st.maxCombo, people:st.people};
    E.later(() => { const c = card(`<h3>${esc(T('concert.grades')[g])}</h3><p>${esc(T('concert.resultB'))}</p><div class="row"><div><b>${Math.round(acc * 100)}%</b>${esc(T('concert.acc'))}</div><div><b>${st.maxCombo}</b>${esc(T('concert.best'))}</div><div><b>${st.people.toLocaleString(lang === 'zh' ? 'zh-CN' : lang)}</b>${esc(T('concert.crowd'))}</div></div>`);
      setTimeout(() => { c.remove(); C.finish(false); }, C.cardMs || 4200); }, 900);
  }
  C.finish = (skipped) => {
    if (!C.active) return; C.active = false; removeEventListener('keydown', onKey, true); hud(false);
    if (skipped) stopAudio(0.8);
    C.opts && C.opts.onEnd && C.opts.onEnd(Object.assign({skipped:!!skipped}, C.result || {}));
  };
  // after the song: the band keeps playing the final refrain under the live report
  C.encore = (from = 161.25, len = 16) => { if (!BUF) return; stopAudio(); const ctx = M.ctx; out = ctx.createGain(); out.gain.value = 0.0001; out.connect(M.master); out.gain.setTargetAtTime(0.55, ctx.currentTime, 0.4);
    const s = ctx.createBufferSource(); s.buffer = BUF.band; s.connect(out); s.start(ctx.currentTime + 0.05, from, len); src.push(s); };
  C.fadeOut = (sec = 1.5) => stopAudio(sec);
  C.restoreHud = () => { document.body.classList.remove('cOn'); if (C.wasHud && typeof CINE !== 'undefined') CINE._k.restoreHud(C.wasHud); C.wasHud = null; };
  C.stop = () => { C.restoreHud(); C.active = false; removeEventListener('keydown', onKey, true); hud(false); stopAudio(0.3); const c = document.getElementById('cCard'); if (c) c.remove(); };
  C.liveCss = () => { if (!document.getElementById('cHudCss')) { const s = document.createElement('style'); s.id = 'cHudCss'; s.textContent = CSS; document.head.appendChild(s); } };
  return C;
})();
