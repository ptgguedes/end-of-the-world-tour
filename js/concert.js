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
  // lanes from low to high pitch, coloured and placed like the pad's face buttons: A (green, down), X (blue, left), B (red, right), Y (yellow, up);
  // the arrow keys (and W A S D) sit where those buttons sit on the pad
  const LANE_COL = ['#3fbf1f', '#2a7fe8', '#e8333b', '#f5c518'], KEYS = [['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], ['ArrowUp', 'KeyW']];
  const KEYLBL = ['↓', '←', '→', '↑'], GP_BTN = [0, 2, 1, 3], GP_DPAD = [13, 14, 15, 12], GP_LBL = ['A', 'X', 'B', 'Y'];
  const WIN = {easy:{p:0.075, g:0.15, m:0.21}, normal:{p:0.06, g:0.125, m:0.18}, hard:{p:0.045, g:0.095, m:0.15}};
  const GAP = {easy:0.47, normal:0.3, hard:0};   // the shortest gap between two notes to play: easy and normal leave the fastest runs to the band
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
    const gap = GAP[E.diff] !== undefined ? GAP[E.diff] : GAP.normal; if (gap) { const keep = []; let last = -9; for (const n of notes) { if (n.t - last >= gap || (easy && n.d >= 0.45 && n.t - last >= 0.25)) { keep.push(n); last = n.t; } } notes = keep; }
  }
  const MISS = {easy:1.8, normal:2.6, hard:4.2};   // the square stays warm if a bit more than half the notes land (fewer on easy); it warms up again while the band plays alone
  function judge(l, ts) {
    const W = WIN[E.diff] || WIN.normal; let best = null, bd = 9;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.m) break; if (n.j || n.l !== l) continue; const d = Math.abs(n.t - ts); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > W.m) {   // nothing to play in that lane: a stray note only costs if another lane has a note right now
      let near = false; for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.g) break; if (!n.j && Math.abs(n.t - ts) < W.g) near = true; }
      if (near) { squeak(); st.meter -= E.diff === 'easy' ? 0 : E.diff === 'hard' ? 1.5 : 0.8; pop('miss', l); }
      return; }
    if (bd <= W.g) { best.j = bd <= W.p ? 'p' : 'g'; st.hits++; if (best.j === 'p') st.perfect++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.meter += best.j === 'p' ? 2.8 : 2.2; openViolin(best.t, best.t + best.d); pop(best.j, l); flash(l); }
    else { best.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; squeak(); pop('miss', l); }
  }
  function autoMiss(ts) {
    const W = WIN[E.diff] || WIN.normal;
    while (st.first < notes.length && notes[st.first].j) st.first++;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts - W.g) break; if (!n.j) { n.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; pop('miss', n.l); } }
  }
  // ---------------------------------------------------------------- input
  function cardKey(k) { const b = document.querySelector('#cCard [data-k="' + k + '"]'); if (b) { b.click(); return true; } return false; }
  function press(l) { if (document.getElementById('cCard') && cardKey(['a', 'x', 'b', 'y'][l])) return;   /* on a card: the pad's buttons pick the option with the same letter */
    if (!st || st.over || st.paused || !st.started) return; const ts = C.songTime(); if (ts < -0.5) return; judge(l, ts); laneDown(l); }
  function onKey(e) {
    if (!C.active) return;
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') { userOff += e.code === 'BracketLeft' ? -0.01 : 0.01; userOff = Math.round(userOff * 100) / 100; try { localStorage.setItem('eowt_avoff', userOff); } catch (er) {} if (st) st.offMsg = 2; e.preventDefault(); e.stopPropagation(); return; }
    if (document.getElementById('cCard') && ['Enter', 'Space', 'Escape', 'KeyP', 'KeyR'].includes(e.code)) { if (!e.repeat && cardKey(e.code === 'KeyR' ? 'x' : e.code === 'Escape' || e.code === 'KeyP' ? (st && st.paused ? 'a' : 'b') : 'a')) { e.preventDefault(); e.stopPropagation(); } return; }
    if (['Escape', 'KeyP', 'Enter', 'NumpadEnter'].includes(e.code) && st && st.started && !st.over) {   /* the game's own pause key (Enter) works here too */ e.preventDefault(); e.stopPropagation(); if (!e.repeat) C.pause(); return; }
    const l = KEYS.findIndex(k => k.includes(e.code)); if (l < 0) return;
    e.preventDefault(); e.stopPropagation(); if (e.repeat) return; padSeen = false; press(l);
  }
  let gpPrev = [];
  function pollPad() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; } if (!gp) return;
    const btn = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    GP_BTN.forEach((b, l) => { const on = btn(b) || btn(GP_DPAD[l]); if (on && !gpPrev[l]) { padSeen = true; press(l); } gpPrev[l] = on; });
    const start = btn(9); if (start && !gpPrev[9] && st && st.started && !st.over && !st.paused) C.pause(); else if (start && !gpPrev[9] && st && st.paused) cardKey('a'); gpPrev[9] = start; }
  // ---------------------------------------------------------------- HUD
  let H = null;
  // the look: a street banner over the square. Navy glass with a tricolour edge, brass receptors shaped like the pad's face buttons,
  // notes as glossy buttons in the pad's own colours (A green, X blue, B red, Y yellow), a poster-style crowd placard and a flag gauge
  const CSS = `@font-face{font-family:cBungee;src:url(fonts/sign/bungee.woff2) format('woff2');font-display:swap}
@font-face{font-family:cMarker;src:url(fonts/sign/permanent-marker.woff2) format('woff2');font-display:swap}
#cHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:Oswald,Inter,system-ui,sans-serif;color:#fff}
#cHud .top{position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(900px,92vw)}
#cHud .who{display:flex;align-items:flex-end;justify-content:space-between;margin:0 6px 6px}
#cHud .tag{display:flex;align-items:center;gap:8px;filter:drop-shadow(0 3px 6px #0009)}
#cHud .tag i{font-style:normal;font-size:22px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff3c4,#d9a441 55%,#7a5416);box-shadow:inset 0 -2px 4px #0006}
#cHud .tag b{font:400 20px/1 cBungee,Oswald,sans-serif;letter-spacing:.5px;padding:7px 14px 6px;border-radius:6px;background:#0b1631e6;border-left:4px solid #0055a4;border-right:4px solid #ef4135}
#cHud .ws{font:700 15px/1 Oswald,sans-serif;letter-spacing:1.5px;text-transform:uppercase;padding:8px 14px;border-radius:999px;background:#0b1631d9;border:2px solid #ffffff40;box-shadow:0 3px 8px #0008;transition:background .2s,color .2s}
#cHud .ws.turn{background:linear-gradient(180deg,#ffe066,#f5c518);color:#1b1400;border-color:#fff;animation:cPulse .47s infinite alternate}
@keyframes cPulse{from{transform:scale(1)}to{transform:scale(1.07)}}
#cHud canvas{width:100%;height:auto;display:block;filter:drop-shadow(0 8px 18px #000a)}
#cHud .gauge{position:absolute;right:18px;top:50%;transform:translateY(-50%);width:34px;height:min(50vh,360px)}
#cHud .gauge .trk{position:absolute;inset:0;border-radius:18px;background:#0b1631d9;border:2px solid #ffffff55;overflow:hidden;box-shadow:0 6px 16px #0009}
#cHud .gauge .fill{position:absolute;left:3px;right:3px;bottom:3px;border-radius:14px;background:linear-gradient(0deg,#0055a4,#3d7fd6 30%,#f4f4f4 55%,#ff6b5e 78%,#ef4135);transition:height .3s}
#cHud .gauge .flag{position:absolute;left:50%;width:30px;height:20px;margin-left:-6px;transition:bottom .3s;filter:drop-shadow(0 2px 3px #0008)}
#cHud .gauge .flag:before{content:'';position:absolute;left:0;top:-6px;width:2px;height:28px;background:#ddd}
#cHud .gauge .flag:after{content:'';position:absolute;left:2px;top:-6px;width:24px;height:15px;background:linear-gradient(90deg,#0055a4 33%,#fff 33% 66%,#ef4135 66%);animation:cWave 1.2s ease-in-out infinite alternate;transform-origin:left}
@keyframes cWave{from{transform:skewY(-4deg) scaleX(.94)}to{transform:skewY(4deg) scaleX(1)}}
#cHud .gauge.cold .trk{border-color:#ff5a5a;animation:cCold .5s infinite alternate}
@keyframes cCold{to{box-shadow:0 0 22px #ff3a3a}}
#cHud .gLbl{position:absolute;right:60px;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;font:700 13px Oswald,sans-serif;letter-spacing:3px;text-shadow:0 2px 4px #000}
#cHud .people{position:absolute;right:14px;top:calc(50% + min(25vh,180px) + 18px);transform:rotate(-4deg);background:#fbf7ea;color:#1a1a1a;padding:6px 12px 5px;border-radius:3px;box-shadow:0 5px 12px #0009;text-align:center;min-width:110px}
#cHud .people b{display:block;font:400 26px/1 cMarker,Oswald,sans-serif;color:#c8102e}#cHud .people small{font:600 11px Inter,system-ui,sans-serif;letter-spacing:.3px}
#cHud .people:before{content:'';position:absolute;left:50%;top:100%;width:6px;height:26px;margin-left:-3px;background:linear-gradient(90deg,#8a6a40,#c59a62);z-index:-1}
#cHud .jd{position:absolute;left:calc(50% - min(450px,46vw) + 8px);top:calc(12px + 52px + min(236px,24vw));display:flex;align-items:baseline;gap:12px;text-shadow:0 3px 8px #000}
#cHud .jd .w{font:400 30px/1 cMarker,Oswald,sans-serif;transform:rotate(-4deg);display:inline-block}
#cHud .jd .w.jp{color:#7dff5a}#cHud .jd .w.jg{color:#ffd23a}#cHud .jd .w.jmiss{color:#ff5a5a}
#cHud .jd .c{font:400 22px/1 cBungee,Oswald,sans-serif;color:#fff}#cHud .jd .c small{font:600 12px Inter,sans-serif;opacity:.85;margin-left:6px;letter-spacing:.5px}
#cHud .jd .pop{animation:cPop .25s ease-out}
@keyframes cPop{from{transform:scale(1.45) rotate(-4deg)}to{transform:scale(1) rotate(-4deg)}}
body.cOn #toast{display:none!important}
#cHud .msg{position:absolute;left:50%;top:max(62%, 330px);transform:translate(-50%,-50%);text-align:center;transition:opacity .3s;max-width:min(680px,90vw)}
#cHud .msg .t{font:400 clamp(26px,4.6vw,46px)/1.05 cBungee,Oswald,sans-serif;text-shadow:0 4px 14px #000;letter-spacing:.5px}
#cHud .msg small{display:block;font:500 clamp(13px,1.6vw,17px)/1.45 Inter,system-ui,sans-serif;margin-top:10px;background:#0b1631d9;padding:8px 14px;border-radius:10px}
#cHud .msg kbd{display:inline-block;min-width:20px;padding:1px 6px;margin:0 1px;border-radius:5px;background:#fff;color:#111;font:700 13px Inter,sans-serif}
#cHud .msg .bx{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff;font:700 12px Inter,sans-serif;margin:0 1px;vertical-align:-3px}
#cHud .pad{position:absolute;inset:auto 0 12px 0;display:flex;justify-content:space-between;padding:0 16px;pointer-events:none}
#cHud .dia{position:relative;width:min(36vw,190px);height:min(36vw,190px);pointer-events:auto}
#cHud .dia button{position:absolute;width:40%;height:40%;border-radius:50%;border:3px solid #ffffffb0;color:#fff;font:400 clamp(18px,4vw,26px)/1 cBungee,sans-serif;touch-action:none;box-shadow:0 4px 10px #0009,inset 0 -5px 8px #0005;text-shadow:0 2px 3px #0007}
#cHud .dia button.dn{transform:scale(.9);filter:brightness(1.35)}
#cHud .dia .u{left:30%;top:0}#cHud .dia .l{left:0;top:30%}#cHud .dia .r{right:0;top:30%}#cHud .dia .d{left:30%;bottom:0}
#cHud .pz{position:absolute;right:14px;top:12px;width:42px;height:42px;border-radius:50%;border:2px solid #ffffff80;background:#0b1631d9;color:#fff;font:700 16px Inter,sans-serif;pointer-events:auto;display:none}
body.touch #cHud .pz{display:block}
body.touch #cHud .gLbl{display:none}body.touch #cHud .gauge{top:74px;transform:none;height:max(90px,calc(100vh - 74px - min(36vw,190px) - 40px))}body.touch #cHud .people{right:auto;left:12px;top:74px;transform:rotate(-4deg)}body.touch #cHud .people:before{display:none}
@media (max-height:520px){#cHud .msg{top:58%}#cHud .top{width:min(600px,62vw);top:6px}#cHud .who{margin-bottom:3px}#cHud .tag i{width:28px;height:28px;font-size:16px}#cHud .tag b{font-size:14px;padding:5px 10px 4px}#cHud .ws{font-size:11px;padding:5px 10px}
 #cHud .jd{left:calc(50% - min(300px,31vw) + 6px);top:calc(6px + 38px + min(157px,16.3vw))}#cHud .jd .w{font-size:20px}#cHud .jd .c{font-size:15px}
 #cHud .gauge{width:24px;height:min(44vh,360px);right:12px}#cHud .gLbl{font-size:10px;right:42px}#cHud .people{min-width:84px;padding:4px 8px;top:calc(50% + 22vh + 10px)}#cHud .people b{font-size:18px}#cHud .people small{font-size:9px}
 #cHud .dia{width:150px;height:150px}#cHud .pz{top:6px;right:auto;left:10px}}
#cHud .off{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-size:14px;background:#000a;padding:4px 10px;border-radius:8px}
#cCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:41;background:linear-gradient(180deg,#13214a,#0b1631);color:#fff;border-radius:16px;box-shadow:0 18px 50px #000c;padding:22px 26px 18px;max-width:min(480px,92vw);text-align:center;font:15px/1.5 Inter,system-ui,sans-serif;border:2px solid #ffffff2a;overflow:hidden}
#cCard:before{content:'';position:absolute;left:0;right:0;top:0;height:6px;background:linear-gradient(90deg,#0055a4 33.3%,#fff 33.3% 66.6%,#ef4135 66.6%)}
#cCard h3{margin:4px 0 8px;font:400 26px/1.1 cBungee,Oswald,system-ui;letter-spacing:.5px;color:#ffd23a}#cCard p{opacity:.9;margin:0 0 6px}
#cCard .row{display:flex;justify-content:space-around;margin:14px 0 4px;font-size:13px;opacity:.95}#cCard .row b{display:block;font:400 26px/1.1 cBungee,Oswald}
#cCard .btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}
#cCard .cb{display:flex;align-items:center;justify-content:center;gap:10px;padding:11px 16px;border-radius:12px;border:2px solid #ffffff33;background:#ffffff14;color:#fff;font:700 16px Oswald,sans-serif;letter-spacing:.5px;cursor:pointer}
#cCard .cb:hover,#cCard .cb:focus{background:#ffffff26;outline:none;border-color:#fff}
#cCard .cb i{font-style:normal;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;font:700 13px Inter,sans-serif;color:#fff;box-shadow:inset 0 -2px 3px #0005}
#cCard .cb small{font:500 11px Inter,sans-serif;opacity:.65;margin-left:auto}
#cCard .grade{font:400 15px cMarker,sans-serif;color:#7dff5a;transform:rotate(-3deg);display:inline-block;margin-bottom:4px}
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
  const ICON = {trumpet:'🎺', trombone:'🎺', tuba:'🎺', sax:'🎷', clarinet:'🎶', snare:'🥁', bd:'🥁', cym:'🥁', all:'🥁', drums:'🥁', band:'🎶', tutti:'🎶', final:'🎉'};
  const glyph = (l) => usePad() ? GP_LBL[l] : KEYLBL[l];
  const badge = (l) => `<span class="bx" style="background:${LANE_COL[l]}">${GP_LBL[l]}</span>`;
  function keysHelp() {   // the controls line, with the real colours of the pad's buttons
    if (isTouch) return esc(T('concert.keysTouch'));
    return esc(T('concert.keys')).replace('{arrows}', [3, 1, 2, 0].map(l => `<kbd>${KEYLBL[l]}</kbd>`).join('')).replace('{wasd}', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>').replace('{pad}', [3, 1, 2, 0].map(badge).join('')).replace('{sync}', '<kbd>[</kbd> <kbd>]</kbd>');
  }
  function hud(on) {
    if (!on) { if (H) { H.root.remove(); H = null; } return; }
    if (!C.wasHud && typeof CINE !== 'undefined' && CINE._k) { C.wasHud = CINE._k.hideHud(); document.body.classList.add('cOn'); const t = document.getElementById('toast'); if (t) t.classList.remove('show'); }   /* the game's own HUD would sit on top of the highway */
    C.liveCss(); try { document.fonts.load('20px cBungee'); document.fonts.load('20px cMarker'); } catch (e) {}
    const r = document.createElement('div'); r.id = 'cHud';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const dia = (cls, ord) => `<div class="dia">${ord.map(([l, p]) => `<button class="${p}" data-l="${l}" style="background:radial-gradient(circle at 35% 30%,${LANE_COL[l]}ee,${LANE_COL[l]} 60%,#0006)">${cls === 'k' ? KEYLBL[l] : GP_LBL[l]}</button>`).join('')}</div>`;
    r.innerHTML = `<div class="top"><div class="who"><span class="tag"><i class="ic">🎶</i><b class="wn"></b></span><span class="ws"></span></div><canvas width="${900 * dpr}" height="${236 * dpr}"></canvas></div>
      <div class="jd"><span class="w"></span><span class="c"></span></div>
      <div class="gLbl">${esc(T('concert.meter'))}</div><div class="gauge"><div class="trk"><div class="fill"></div></div><div class="flag"></div></div><div class="people"><b></b><small></small></div><div class="msg"></div>`
      + (isTouch ? `<button class="pz" aria-label="pause">❚❚</button><div class="pad">${dia('k', [[3, 'u'], [1, 'l'], [2, 'r'], [0, 'd']])}${dia('p', [[3, 'u'], [1, 'l'], [2, 'r'], [0, 'd']])}</div>` : '') + '<div class="off" style="display:none"></div>';
    document.body.appendChild(r);
    H = {root:r, cv:r.querySelector('canvas'), dpr, ic:r.querySelector('.ic'), wn:r.querySelector('.wn'), ws:r.querySelector('.ws'), fill:r.querySelector('.gauge .fill'), flagEl:r.querySelector('.gauge .flag'), gauge:r.querySelector('.gauge'),
      pb:r.querySelector('.people b'), ps:r.querySelector('.people small'), msg:r.querySelector('.msg'), jw:r.querySelector('.jd .w'), jc:r.querySelector('.jd .c'), off:r.querySelector('.off'), pops:[], flash:[0, 0, 0, 0], down:[0, 0, 0, 0], sparks:[]};
    H.g = H.cv.getContext('2d'); H.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    r.querySelectorAll('.dia button').forEach(b => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); press(+b.dataset.l); }); const up = () => b.classList.remove('dn'); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); });
    const pz = r.querySelector('.pz'); if (pz) pz.addEventListener('pointerdown', (e) => { e.preventDefault(); C.pause(); });
  }
  function pop(kind, l) { if (!H) return; H.pops = H.pops.filter(p => p.l !== l); H.pops.push({kind, l, t:0}); H.lastJ = {kind, at:performance.now()};
    if (kind === 'p') for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 120; H.sparks.push({l, x:0, y:0, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 40, t:0}); } }
  function flash(l) { if (H) H.flash[l] = 1; }
  function laneDown(l) { if (H) H.down[l] = 1; }
  function say(html, sec) { if (!H) return; H.msg.innerHTML = html; H.msg.style.opacity = 1; H.msgT = performance.now() + sec * 1000; }   /* wall clock: a slow frame rate must not keep a message up */
  const SHOW = 2.3, W_ = 900, H_ = 236, RX = 76, TOP = 30, LANE = 44, ENDX = W_ - 24, rowOf = (l) => 3 - l;   // the highest lane (Y) on top, the lowest (A) at the bottom
  const laneY = (l) => TOP + rowOf(l) * LANE + LANE / 2, xOf = (t, ts) => RX + (t - ts) / SHOW * (ENDX - RX);
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function button(g, x, y, r, l, label, dim) {   // a glossy face button in the pad's colour
    const col = dim ? '#5a5f6b' : LANE_COL[l];
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x, y + 2.5, r + 1.5, 0, 7); g.fill();
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, dim ? '#9aa0ab' : '#ffffff'); gr.addColorStop(0.18, col); gr.addColorStop(1, shade(col, -0.35));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - r * 0.1, y - r * 0.45, r * 0.55, r * 0.25, 0, 0, 7); g.fill();
    if (label) { g.fillStyle = '#fff'; g.font = `400 ${Math.round(r * 0.95)}px cBungee, Oswald, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 3; g.fillText(label, x, y + r * 0.06); g.shadowBlur = 0; }
  }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v + (k < 0 ? v * k : (255 - v) * k)))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; }
  function backdrop(g) {
    rrect(g, 2, 8, W_ - 4, H_ - 12, 18); const bg = g.createLinearGradient(0, 0, W_, 0); bg.addColorStop(0, 'rgba(9,18,44,.94)'); bg.addColorStop(0.7, 'rgba(9,18,44,.82)'); bg.addColorStop(1, 'rgba(9,18,44,.45)'); g.fillStyle = bg; g.fill();
    g.save(); rrect(g, 2, 8, W_ - 4, H_ - 12, 18); g.clip(); const third = (W_ - 4) / 3; [['#0055a4', 0], ['#f4f4f4', 1], ['#ef4135', 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(2 + i * third, 8, third + 1, 5); }); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; rrect(g, 2, 8, W_ - 4, H_ - 12, 18); g.stroke();
  }
  function drawHud(dt, ts) {
    if (!H) return; const g = H.g; g.clearRect(0, 0, W_, H_); backdrop(g);
    // the staff: one line per lane; bar lines and beats scroll with the music
    for (let l = 0; l < 4; l++) { const y = laneY(l); H.flash[l] = Math.max(0, H.flash[l] - dt * 4); H.down[l] = Math.max(0, H.down[l] - dt * 6);
      const gl = g.createLinearGradient(RX, 0, ENDX, 0); gl.addColorStop(0, LANE_COL[l] + '55'); gl.addColorStop(1, LANE_COL[l] + '00'); g.fillStyle = gl; g.fillRect(RX, y - 1, ENDX - RX, 2);
      if (H.down[l] > 0) { const gd = g.createLinearGradient(RX, 0, RX + 260, 0); gd.addColorStop(0, LANE_COL[l] + Math.round(H.down[l] * 90).toString(16).padStart(2, '0')); gd.addColorStop(1, LANE_COL[l] + '00'); g.fillStyle = gd; g.fillRect(RX, y - LANE / 2 + 3, 260, LANE - 6); } }
    const beat = 60 / 128; for (let k = Math.ceil((ts - 0.3) / beat); k * beat < ts + SHOW; k++) { const x = xOf(k * beat, ts); if (x < RX + 4) continue; const bar = k % 4 === 0;
      g.fillStyle = bar ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.07)'; g.fillRect(x, TOP + 4, bar ? 2 : 1, LANE * 4 - 8);
      if (bar) { g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '600 9px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(String(k / 4 + 1), x, TOP - 3); } }
    // the brass receptor rail
    { const gr = g.createLinearGradient(RX - 4, 0, RX + 4, 0); gr.addColorStop(0, '#6b4a12'); gr.addColorStop(0.5, '#ffe39a'); gr.addColorStop(1, '#6b4a12'); g.fillStyle = gr; rrect(g, RX - 3, TOP + 2, 6, LANE * 4 - 4, 3); g.fill(); }
    for (let l = 0; l < 4; l++) { const y = laneY(l), r = LANE * 0.4 * (1 + 0.1 * H.down[l] + 0.12 * H.flash[l]);
      g.fillStyle = 'rgba(5,10,24,.9)'; g.beginPath(); g.arc(RX, y, r, 0, 7); g.fill();
      g.lineWidth = 3.5; g.strokeStyle = LANE_COL[l]; g.globalAlpha = 0.65 + 0.35 * Math.max(H.down[l], H.flash[l]); g.beginPath(); g.arc(RX, y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
      if (H.down[l] > 0 || H.flash[l] > 0) { g.globalAlpha = Math.max(H.down[l] * 0.7, H.flash[l]); g.fillStyle = LANE_COL[l]; g.beginPath(); g.arc(RX, y, r - 3, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = H.down[l] > 0.3 || H.flash[l] > 0.3 ? '#fff' : LANE_COL[l]; g.font = `400 ${Math.round(LANE * 0.38)}px cBungee, Oswald, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(glyph(l), RX, y + 1);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '700 12px Inter, sans-serif'; g.fillText(usePad() ? KEYLBL[l] : GP_LBL[l], 28, y + 1); }
    // notes
    const pad = usePad();
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts + SHOW) break; if (n.j && n.j !== 'm') continue;
      const x = xOf(n.t, ts), y = laneY(n.l), len = Math.max(0, n.d - 0.14) / SHOW * (ENDX - RX); if (x + len < RX - 30) continue; const miss = n.j === 'm';
      if (len > 10) { g.fillStyle = miss ? 'rgba(120,120,130,.35)' : LANE_COL[n.l] + '70'; rrect(g, x, y - 6, len, 12, 6); g.fill(); g.fillStyle = miss ? 'rgba(200,200,200,.2)' : 'rgba(255,255,255,.45)'; g.fillRect(x, y - 1.5, len - 4, 3); }
      g.globalAlpha = miss ? 0.5 : 1; button(g, x, y, LANE * 0.36, n.l, pad ? GP_LBL[n.l] : KEYLBL[n.l], miss); g.globalAlpha = 1; }
    // the far end fades in
    { const gf = g.createLinearGradient(ENDX - 70, 0, ENDX + 20, 0); gf.addColorStop(0, 'rgba(9,18,44,0)'); gf.addColorStop(1, 'rgba(9,18,44,.95)'); g.fillStyle = gf; g.fillRect(ENDX - 70, TOP, 92, LANE * 4); }
    // hits: a ring and sparks at the receptor
    H.pops = H.pops.filter(p => (p.t += dt) < 0.4);
    for (const p of H.pops) { const y = laneY(p.l), k = p.t / 0.4; g.globalAlpha = 1 - k;
      if (p.kind === 'miss') { const r = LANE * 0.2; g.strokeStyle = '#ff4a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(RX - r, y - r); g.lineTo(RX + r, y + r); g.moveTo(RX + r, y - r); g.lineTo(RX - r, y + r); g.stroke(); }
      else { g.strokeStyle = p.kind === 'p' ? '#fff' : LANE_COL[p.l]; g.lineWidth = p.kind === 'p' ? 1 + 4 * (1 - k) : 3; g.beginPath(); g.arc(RX, y, LANE * (0.42 + k * 0.55), 0, 7); g.stroke(); }
      g.globalAlpha = 1; }
    H.sparks = H.sparks.filter(s => (s.t += dt) < 0.5); for (const s of H.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; g.globalAlpha = 1 - s.t / 0.5; g.fillStyle = s.t < 0.12 ? '#fff' : LANE_COL[s.l]; g.beginPath(); g.arc(RX + s.x, laneY(s.l) + s.y, 2.6, 0, 7); g.fill(); } g.globalAlpha = 1;
    // the song: progress along the bottom edge, with a mark for each part
    { const end = window.CONCERT_CHART.end, y = H_ - 14, x0 = 24, x1 = W_ - 24; g.fillStyle = 'rgba(255,255,255,.12)'; rrect(g, x0, y, x1 - x0, 4, 2); g.fill();
      const f = Math.max(0, Math.min(1, ts / end)); const gp = g.createLinearGradient(x0, 0, x1, 0); gp.addColorStop(0, '#0055a4'); gp.addColorStop(0.5, '#f4f4f4'); gp.addColorStop(1, '#ef4135'); g.fillStyle = gp; rrect(g, x0, y, (x1 - x0) * f, 4, 2); g.fill();
      for (const s of secs) if (s.kind === 'duet' || s.kind === 'tutti') { const x = x0 + (x1 - x0) * s.t / end; g.fillStyle = s.t <= ts ? '#ffd23a' : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x, y + 2, 3, 0, 7); g.fill(); } }
    // the gauge, the crowd placard, the judgement and the streak
    const m = Math.max(0, Math.min(100, st.meter)); H.fill.style.height = `calc(${m}% - 6px)`; H.flagEl.style.bottom = `calc(${m}% - 8px)`; H.gauge.classList.toggle('cold', m < 25);
    const pn = st.people.toLocaleString(lang === 'zh' ? 'zh-CN' : lang); if (H.pb.textContent !== pn) { H.pb.textContent = pn; H.ps.textContent = fmt(T('concert.people'), {n:''}).trim(); }
    { const J = H.lastJ && performance.now() - H.lastJ.at < 650 ? H.lastJ.kind : null, word = J ? T(J === 'p' ? 'concert.perfect' : J === 'g' ? 'concert.good' : 'concert.miss') : '';
      if (H.jw._w !== word + (H.lastJ ? H.lastJ.at : '')) { H.jw._w = word + (H.lastJ ? H.lastJ.at : ''); H.jw.textContent = word; H.jw.className = 'w' + (J ? ' j' + J + ' pop' : ''); void H.jw.offsetWidth; }
      const cmb = st.combo >= 5 ? `×${st.combo}<small>${esc(fmt(T('concert.combo'), {n:''}).replace(/^[\s·:]+|[\s!]+$/g, ''))}</small>` : ''; if (H.jc._h !== cmb) { H.jc._h = cmb; H.jc.innerHTML = cmb; } }
    if (H.msgT != null && performance.now() > H.msgT) { H.msg.style.opacity = 0; H.msgT = null; }
    if (st.offMsg > 0) { st.offMsg -= dt; H.off.style.display = ''; H.off.textContent = fmt(T('concert.offset'), {ms:Math.round(userOff * 1000)}); } else H.off.style.display = 'none';
  }
  function drawIdle() { if (!H) return; const g = H.g; g.clearRect(0, 0, W_, H_); backdrop(g); for (let l = 0; l < 4; l++) button(g, RX, laneY(l), LANE * 0.36, l, glyph(l), false);
    if (H.msgT != null && performance.now() > H.msgT) { H.msg.style.opacity = 0; H.msgT = null; } }
  let padSeen = false;
  const GPconn = () => { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) return true; return false; };
  const usePad = () => padSeen || GPconn();   // once a pad is used, the notes show its letters
  function whoLine(ts) {   // the banner: whose duet it is and whether Jacques listens or plays
    let s = null; for (const x of secs) { if (x.t > ts + 0.01) break; if (x.kind !== 'duet') s = x; }
    if (!s) return ['', '', false, '🎶'];
    const nm = T('concert.names.' + s.who), ic = ICON[s.who] || '🎶';
    if (s.kind === 'call') return [nm, T('concert.listen'), false, ic];
    if (s.kind === 'answer') return [nm, T('concert.yourTurn'), true, ic];
    if (s.kind === 'tutti') return [nm, T('concert.together'), true, ic];
    if (s.kind === 'listen') return [T('concert.names.band'), T('concert.listenTheme'), false, '🎶'];
    if (s.kind === 'intro') return [T('concert.title'), T('concert.getReady'), false, '🥁'];
    return [T('concert.names.band'), T('concert.together'), true, '🎶'];
  }
  C.section = (ts) => { let s = null; for (const x of secs) { if (x.t > ts + 0.01) break; if (x.kind !== 'duet') s = x; } return s; };
  // ---------------------------------------------------------------- the run
  C.start = (opts) => {   // opts: {onEnd(result), stage(ts, sec, st), crowd(meter)}
    C.opts = opts; C.active = true; prepare(); C.tries = (C.tries || 0); hud(true);
    addEventListener('keydown', onKey, true);
    st = {first:0, meter:65, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, people:400, over:false, started:false, paused:false, waitT:0};
    say(`<div class="t">${esc(T('concert.loading'))}</div><small>${esc(T('concert.howto'))}<br>${keysHelp()}</small>`, 99);
    const go = () => { if (!C.active) return; st.started = true; const from = window.CONCERT_FROM || 0; if (from) notes.forEach(n => { if (n.t < from) n.j = 'p'; }); startAudio(from);   /* CONCERT_FROM: tests start part-way through */ say(`<div class="t">${esc(T('concert.getReady'))}</div><small>${keysHelp()}</small>`, 7); };
    try { const p = C.preload(); if (!p) throw new Error('no audio'); p.then(() => setTimeout(go, 1400)).catch(() => C.finish(true)); } catch (e) { console.error(e); C.finish(true); }
  };
  C.update = (dt) => {
    if (!C.active || !st) return null;
    pollPad();
    if (!st.started || st.over || st.paused) { if (H && !st.paused) drawIdle(dt); return st; }
    const ts = C.songTime();
    if (window.CONCERT_AUTO) for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts) break; if (!n.j) judge(n.l, n.t); }
    autoMiss(ts);
    { let busy = false; for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts + 1.2) break; if (!n.j) { busy = true; break; } } if (!busy && st.meter < 72) st.meter += dt * 1.6; }   // while the band plays alone the square warms up again
    st.meter = Math.max(0, Math.min(100, st.meter));
    const tgt = Math.round(250 + st.meter * 28 + st.hits * 6); st.people += Math.sign(tgt - st.people) * Math.min(Math.abs(tgt - st.people), Math.max(1, Math.abs(tgt - st.people) * dt * 2));
    st.people = Math.round(st.people);
    const [wn, ws, turn, ic] = whoLine(ts); if (H && (H.wn.textContent !== wn || H.ws.textContent !== ws)) { H.wn.textContent = wn; H.ws.textContent = ws; H.ws.className = 'ws' + (turn ? ' turn' : ''); H.ic.textContent = ic; }
    drawHud(dt, ts);
    if (st.meter <= 0 && !window.CONCERT_AUTO) { fail(); return st; }
    if (ts > window.CONCERT_CHART.end - 0.5) { st.over = true; finishSong(); }
    return st;
  };
  const cbtn = (k, l, label, hint) => `<button class="cb" data-k="${k}"><i style="background:${LANE_COL[l]}">${GP_LBL[l]}</i>${esc(label)}<small>${isTouch ? '' : hint}</small></button>`;
  function fail() {
    st.over = true; st.failAt = C.songTime(); C.tries++; stopAudio(1.2); try { S('crowd_boo') || S('ui_quiz_wrong'); } catch (e) {}
    const canSkip = C.tries >= 2;
    E.later(() => card(`<h3>${esc(T('concert.failT'))}</h3><p>${esc(T('concert.failB'))}</p><div class="btns">${cbtn('a', 0, T('concert.retry'), 'Enter')}${canSkip ? cbtn('b', 2, T('concert.skip'), 'Esc') : ''}</div>`, (c) => {
      c.querySelector('[data-k="a"]').onclick = () => { c.remove(); C.opts.onRetry && C.opts.onRetry(); restart(); };
      const sk = c.querySelector('[data-k="b"]'); if (sk) sk.onclick = () => { c.remove(); C.finish(true); };
    }), 1300);
  }
  // pause: Esc / P / Start / the ❚❚ button, and whenever the tab is hidden. The audio clock stops with the song; play resumes after a count of three
  C._say = (h, sec) => say(h, sec);   /* for tests */
  C.isPaused = () => !!(st && st.paused); C.isPlaying = () => !!(st && st.started && !st.over);
  C.pause = () => {
    if (!C.active || !st || !st.started || st.over || st.paused) return; st.paused = true; try { M.ctx.suspend(); } catch (e) {} if (H) { H.msg.style.opacity = 0; H.msgT = null; }
    card(`<h3>${esc(T('concert.pauseT'))}</h3><p>${esc(fmt(T('concert.offset'), {ms:Math.round(userOff * 1000)}))}${isTouch ? '' : ' · <b>[</b> <b>]</b>'}</p><div class="btns">${cbtn('a', 0, T('concert.resume'), 'Enter · Esc')}${cbtn('x', 1, T('concert.restartSong'), 'R')}${cbtn('b', 2, T('concert.skip'), '')}</div>`, (c) => {
      c.querySelector('[data-k="a"]').onclick = () => { c.remove(); countIn(() => { try { M.ctx.resume(); } catch (e) {} st.paused = false; }); };
      c.querySelector('[data-k="x"]').onclick = () => { c.remove(); stopAudio(); try { M.ctx.resume(); } catch (e) {} prepare(); Object.assign(st, {first:0, meter:65, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, over:false, started:false, paused:false}); C.opts.onRetry && C.opts.onRetry();
        countIn(() => { if (!C.active) return; st.started = true; startAudio(0); }); };
      c.querySelector('[data-k="b"]').onclick = () => { c.remove(); try { M.ctx.resume(); } catch (e) {} st.paused = false; C.finish(true); };
      setTimeout(() => { const b = c.querySelector('[data-k="a"]'); if (b) b.focus(); }, 30);
    });
  };
  function countIn(done) { let n = 3; const step = () => { if (!C.active) return; if (n === 0) { say('', 0.01); done(); return; } say(`<div class="t" style="font-size:72px">${n}</div>`, 0.9); try { S('ui_click'); } catch (e) {} n--; setTimeout(step, 600); }; step(); }
  addEventListener('visibilitychange', () => { if (document.hidden && C.active) C.pause(); });
  function restart() {   // back to the start of the part that went wrong (a duet, a refrain), with one bar to get in: the parts already played stay played
    const ts = st.failAt || 0; let cp = 0; for (const x of secs) { if (x.t > ts) break; if (['duet', 'tutti', 'build', 'listen'].includes(x.kind)) cp = x.t; }
    const from = Math.max(0, cp - 1.875);
    notes.forEach(n => { if (n.t >= cp) n.j = null; });
    const kept = notes.filter(n => n.j), hits = kept.filter(n => n.j === 'p' || n.j === 'g').length;
    Object.assign(st, {first:0, meter:65, hits, perfect:kept.filter(n => n.j === 'p').length, miss:kept.length - hits, combo:0, over:false, started:false});
    say(esc(T('concert.getReady')), 2.5); setTimeout(() => { if (!C.active) return; st.started = true; startAudio(from); }, 1500);
  }
  function card(html, wire) { const c = document.createElement('div'); c.id = 'cCard'; c.innerHTML = html; document.body.appendChild(c); wire && wire(c); return c; }
  function finishSong() {
    const total = notes.length, acc = total ? st.hits / total : 0, g = acc >= 0.95 ? 0 : acc >= 0.85 ? 1 : acc >= 0.7 ? 2 : 3;
    C.result = {acc, grade:g, perfect:st.perfect, hits:st.hits, total, maxCombo:st.maxCombo, people:st.people};
    E.later(() => { const c = card(`<div class="grade">${'★'.repeat(4 - g)}${'☆'.repeat(g)}</div><h3>${esc(T('concert.grades')[g])}</h3><p>${esc(T('concert.resultB'))}</p><div class="row"><div><b>${Math.round(acc * 100)}%</b>${esc(T('concert.acc'))}</div><div><b>${st.maxCombo}</b>${esc(T('concert.best'))}</div><div><b>${st.people.toLocaleString(lang === 'zh' ? 'zh-CN' : lang)}</b>${esc(T('concert.crowd'))}</div></div>`);
      setTimeout(() => { c.remove(); C.finish(false); }, C.cardMs || 4200); }, 900);
  }
  C.finish = (skipped) => {
    if (!C.active) return; try { if (M.ctx.state === 'suspended') M.ctx.resume(); } catch (e) {} C.active = false; removeEventListener('keydown', onKey, true); hud(false);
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
