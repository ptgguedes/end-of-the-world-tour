'use strict';
/* =====================================================================
   PARIS FINALE — "La Fanfare de la République": a rhythm game.
   Jacques duets with the band at the centre of the square. The band and his violin are two stems played on the Web Audio clock;
   his violin only sounds on the notes the player hits. The notes come from js/concert_chart.js (written by tools/fanfare).
   Hits warm the crowd up and more people come into the square; misses cool it down and people leave. If the square empties the
   song stops: try again (or, after two tries, skip). On success, WORLD NEWS goes live from the square.
   ===================================================================== */
const CONCERT = (() => {
  const C = {active:false}, BPM = window.CONCERT_CHART.bpm, BEAT = 60 / BPM, BAR = BEAT * 4;   // the score's tempo drives everything below
  C.BPM = BPM; C.BAR = BAR;
  // lanes from low to high pitch, coloured and placed like the pad's face buttons: A (green, down), X (blue, left), B (red, right), Y (yellow, up);
  // the arrow keys (and W A S D) sit where those buttons sit on the pad
  const LANE_COL = ['#3fbf1f', '#2a7fe8', '#e8333b', '#f5c518'], KEYS = [['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], ['ArrowUp', 'KeyW']];
  const KEYLBL = ['↓', '←', '→', '↑'], GP_BTN = [0, 2, 1, 3], GP_DPAD = [13, 14, 15, 12], GP_LBL = ['A', 'X', 'B', 'Y'];
  const WIN = {easy:{p:0.075, g:0.15, m:0.21}, normal:{p:0.055, g:0.115, m:0.17}, hard:{p:0.045, g:0.095, m:0.15}};
  const RANK = [75, 45, 20];   // the crowd's mood: great from 75, good from 45, so-so from 20, awful below; the song stops at 0
  const GAIN = {easy:{p:1.5, g:1.0}, normal:{p:1.2, g:0.75}, hard:{p:0.95, g:0.55}}, MISS = {easy:2.6, normal:3.1, hard:4.2}, START = 55;
  // simulated: on normal about 8 notes in 10 hold "good", 9 in 10 reach "great" half-way through, 7 in 10 struggle, 6 in 10 lose the square
  let BUF = null, loading = null;
  // ---------------------------------------------------------------- audio
  C.preload = () => {   // fetch and decode both stems once (needs the audio context: called again at start if it did not exist yet)
    if (BUF) return Promise.resolve(BUF);
    if (loading || typeof M === 'undefined' || !M.ctx) return loading;
    const get = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(ab => new Promise((ok, no) => M.ctx.decodeAudioData(ab, ok, no)));
    loading = Promise.all([get('audio/concert/band.mp3?v=108'), get('audio/concert/violin.mp3?v=108')]).then(([b, v]) => { BUF = {band:b, violin:v}; for (const k of ['crowd', 'roar']) get('audio/concert/' + k + '.mp3?v=1').then(q => { BUF[k] = q; }).catch(() => {}); return BUF; }).catch(e => { console.error(e); loading = null; throw e; });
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
    src = []; enc = null;
  }
  // ---- the encore: after a good show the band bursts into the final refrain again, on the beat, for as long as it is wanted; the crowd roars and claps along
  let enc = null, crowdS = null;
  const ENC_AT = 98 * BAR;   /* two bars of cheering after the last chord, then the drums build up and the refrain comes back */
  function encSeg(at, from, len) {   // one stretch of both stems, with short fades so the seams are never heard
    const ctx = M.ctx, a = Math.max(ctx.currentTime + 0.02, t0 + at), cut = a - (t0 + at); if (cut > len - 0.2) return;
    for (const [k, v] of [['band', 1], ['violin', 0.85]]) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = BUF[k]; g.gain.setValueAtTime(0, a - 0.012); g.gain.linearRampToValueAtTime(v, a + 0.012); g.gain.setValueAtTime(v, a - cut + len - 0.012); g.gain.linearRampToValueAtTime(0, a - cut + len + 0.012); n.connect(g); g.connect(enc.g); n.start(Math.max(ctx.currentTime, a - 0.012), Math.max(0, from + cut - 0.012), len - cut + 0.03); src.push(n); }
  }
  C.encoreTick = () => { if (!enc || !M.ctx) return; const now = M.ctx.currentTime - t0;
    while (enc.next < now + 2.5) { const build = enc.next === ENC_AT; encSeg(enc.next, (build ? 84 : 86) * BAR, (build ? 10 : 8) * BAR); enc.next += (build ? 10 : 8) * BAR; } };
  function startEncore() { const ctx = M.ctx; if (!BUF || !out) return; enc = {next:ENC_AT, g:ctx.createGain()}; enc.g.gain.value = 1; enc.g.connect(out); C.encoreTick(); }
  C.encoreOn = () => !!enc;
  C.duck = (v, sec = 0.6) => { if (enc) enc.g.gain.setTargetAtTime(v, M.ctx.currentTime, sec / 3); if (crowdS) crowdS.g.gain.setTargetAtTime(crowdS.v * v, M.ctx.currentTime, sec / 3); };
  function crowdSound(delay = 0) {   // everybody at once on the last chord, then a bed of cheers with the claps on two and four (through the effects' volume)
    const ctx = M.ctx, bus = (typeof SFX !== 'undefined' && SFX.out) || M.fx || M.master, t = ctx.currentTime; if (crowdS || !BUF || !BUF.roar || !BUF.crowd) { if (!crowdS) try { S('crowd_cheer', {must:true}); S('stadium_goal', {delay:0.4}); } catch (e) {} return; }
    const r = ctx.createBufferSource(), rg = ctx.createGain(); r.buffer = BUF.roar; rg.gain.value = 1.5; r.connect(rg); rg.connect(bus); r.start(t + delay);
    const b = ctx.createBufferSource(), g = ctx.createGain(), b0 = Math.max(t + delay + 1.2, t0 + 96.5 * BAR), L = 8 * BAR; b.buffer = BUF.crowd; b.loop = true; b.loopStart = 0.25; b.loopEnd = 0.25 + L; const ph = (((b0 - t0) % L) + L) % L; b.connect(g); g.connect(bus);
    crowdS = {b, r, g, rg, v:1.15}; g.gain.setValueAtTime(0.0001, b0); g.gain.setTargetAtTime(crowdS.v, b0, 0.9); b.start(b0, 0.25 + ph);   /* the bed is cut to the bars of the song */
  }
  C.crowdStop = (sec = 1.6) => { const q = crowdS; if (!q) return; crowdS = null; const t = M.ctx.currentTime; for (const x of [q.g, q.rg]) { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(0.0001, t, sec / 4); } for (const x of [q.b, q.r]) try { x.stop(t + sec + 0.1); } catch (e) {} };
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
  function prepare() { clearParty(); C.crowdStop(0.3);
    const CH = window.CONCERT_CHART; secs = CH.sections; const easy = E.diff === 'easy';
    notes = CH.notes.map(([t, d, l, who]) => ({t, d, l, who, j:null}));
    const m = E.diff; if (m !== 'hard') { const keep = []; let last = -9, run = 0; for (const n of notes) { const g = n.t - last; if (g < (easy ? 0.85 : 0.43) * BEAT) continue; if (!easy && g < 0.64 * BEAT) { if (run) continue; run = 1; } else run = 0; keep.push(n); last = n.t; } notes = keep; }   // easy: no quavers in a row; normal: pairs, never longer runs
    paginate(); if (E.diff !== 'hard') { finger(easy ? 4 : 2, easy ? 2 : 3); paginate(); }   // (the second pass copies the new buttons to the partner's lines)
  }
  function judge(l, ts) {
    const W = WIN[E.diff] || WIN.normal; let best = null, bd = 9;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.m) break; if (n.j || n.l !== l) continue; const d = Math.abs(n.t - ts); if (d < bd) { bd = d; best = n; } }
    if (!best || bd > W.m) {   // nothing to play in that lane: a stray note only costs if another lane has a note right now
      let near = false; for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t - ts > W.g) break; if (!n.j && Math.abs(n.t - ts) < W.g) near = true; }
      if (near) { squeak(); st.meter -= E.diff === 'easy' ? 0.5 : E.diff === 'hard' ? 2 : 1.4; pop('miss', l); }
      return; }
    if (bd <= W.g) { best.j = bd <= W.p ? 'p' : 'g'; st.hits++; if (best.j === 'p') st.perfect++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.meter += (GAIN[E.diff] || GAIN.normal)[best.j]; openViolin(best.t, best.t + best.d); pop(best.j, l, best); }
    else { best.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; squeak(); pop('miss', l, best); }
  }
  function autoMiss(ts) {
    const W = WIN[E.diff] || WIN.normal;
    while (st.first < notes.length && notes[st.first].j) st.first++;
    for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts - W.g) break; if (!n.j) { n.j = 'm'; st.miss++; st.combo = 0; st.meter -= MISS[E.diff] || MISS.normal; pop('miss', n.l, n); } }
  }
  // ---------------------------------------------------------------- input
  function cardKey(k) { const b = document.querySelector('#cCard [data-k="' + k + '"]'); if (b) { b.click(); return true; } return false; }
  function press(l) { if (C.party && st && st.over) { C.party.off && C.party.off(); return; }
    if (document.getElementById('cCard') && cardKey(['a', 'x', 'b', 'y'][l])) return;   /* on a card: the pad's buttons pick the option with the same letter */
    if (!st || st.over || st.paused || !st.started) return; const ts = C.songTime(); if (ts < -0.5) return; judge(l, ts); laneDown(l); }
  function onKey(e) {
    if (!C.active) return;
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') { userOff += e.code === 'BracketLeft' ? -0.01 : 0.01; userOff = Math.round(userOff * 100) / 100; try { localStorage.setItem('eowt_avoff', userOff); } catch (er) {} if (st) st.offMsg = 2; e.preventDefault(); e.stopPropagation(); return; }
    if (C.party && st && st.over) { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) C.party.off && C.party.off(); } return; }
    if (E.state === 'pause') return;   /* the pause menu is the game's own (js/engine.js) */
    if (st && st.tut && ['Escape', 'Enter', 'NumpadEnter', 'KeyP'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) C.skipTut(); return; }
    if (document.getElementById('cCard') && ['Enter', 'Space', 'Escape', 'KeyP', 'KeyR'].includes(e.code)) { if (!e.repeat && cardKey(e.code === 'KeyR' ? 'x' : e.code === 'Escape' || e.code === 'KeyP' ? (st && st.paused ? 'a' : 'b') : 'a')) { e.preventDefault(); e.stopPropagation(); } return; }
    if (['Escape', 'KeyP', 'Enter', 'NumpadEnter'].includes(e.code) && st && st.started && !st.over) {   /* the game's own pause key (Enter) works here too */ e.preventDefault(); e.stopPropagation(); if (!e.repeat) C.pause(); return; }
    const l = KEYS.findIndex(k => k.includes(e.code)); if (l < 0) return;
    e.preventDefault(); e.stopPropagation(); if (e.repeat) return; padSeen = false; press(l);
  }
  let gpPrev = [];
  function pollPad() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; } if (!gp) return;
    const btn = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    GP_BTN.forEach((b, l) => { const on = btn(b) || btn(GP_DPAD[l]); if (on && !gpPrev[l]) { padSeen = true; press(l); } gpPrev[l] = on; });
    const start = btn(9); if (start && !gpPrev[9] && C.party && st && st.over) C.party.off && C.party.off(); else if (start && !gpPrev[9] && st && st.tut) C.skipTut(); else if (start && !gpPrev[9] && st && st.started && !st.over && !st.paused) C.pause(); else if (start && !gpPrev[9] && st && st.paused) cardKey('a'); gpPrev[9] = start; }
  // ---------------------------------------------------------------- HUD
  let H = null;
  // the look: a call-and-response rhythm game made of cut paper. The partner's head runs along the line and plays the phrase; the same
  // buttons wait on the line below, and Jacques' head runs over them: press each button when his head passes over it. One line at a time, the next one always in view.
  // A sign with four moods (great / good / so-so / awful) shows how the square feels, a placard how many people are there. Everything sits in one panel, so nothing overlaps on a phone
  const CSS = `@font-face{font-family:cBungee;src:url(fonts/sign/bungee.woff2) format('woff2');font-display:swap}
@font-face{font-family:cMarker;src:url(fonts/sign/permanent-marker.woff2) format('woff2');font-display:swap}
#cHud{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:Oswald,Inter,system-ui,sans-serif;color:#161616;--k:#161616}
#cHud .top{position:absolute;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);width:min(980px,94vw);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:stretch}
#cHud .who{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin:0 2px 5px;min-width:0}
#cHud .wn{font:400 18px/1 cBungee,Oswald,sans-serif;background:#fff;border:3px solid var(--k);border-radius:10px;padding:6px 12px 5px;box-shadow:3px 3px 0 var(--k);transform:rotate(-1.2deg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#cHud .ws{font:400 18px/1 cBungee,Oswald,sans-serif;background:#8fc0ff;border:3px solid var(--k);border-radius:999px;padding:6px 14px 5px;white-space:nowrap}
#cHud .ws.turn{background:#ffd91f;box-shadow:3px 3px 0 var(--k);animation:cPulse .278s infinite alternate ease-in-out}
@keyframes cPulse{from{transform:scale(1) rotate(-1deg)}to{transform:scale(1.07) rotate(1deg)}}
#cHud .sp{flex:1}
#cHud .people{display:flex;align-items:center;gap:7px;background:#fff;border:3px solid var(--k);border-radius:8px;padding:3px 10px 2px;box-shadow:3px 3px 0 var(--k);transform:rotate(1.2deg);white-space:nowrap;position:relative;overflow:hidden}
#cHud .people b{font:400 22px/1.1 cMarker,Oswald,sans-serif;color:#d3122c}#cHud .people small{font:700 11px/1 Inter,system-ui,sans-serif}
#cHud .people em{font:400 15px/1 cBungee,sans-serif;font-style:normal;min-width:14px;text-align:center}#cHud .people em.up{color:#1f9d2c}#cHud .people em.dn{color:#e0202f}#cHud .people em.eq{color:#8a8578}
#cHud .people i{position:absolute;left:0;bottom:0;height:3px;background:#0055a4;width:0}
#cHud .people.hit{animation:cHit .5s ease-out}@keyframes cHit{0%{transform:scale(1.22) rotate(-3deg)}100%{transform:scale(1) rotate(1.2deg)}}
#cHud canvas{grid-column:1;width:100%;height:auto;display:block;filter:drop-shadow(4px 5px 0 #0007)}
#cHud .mood{grid-column:2;display:flex;flex-direction:column;justify-content:space-between;gap:4px;width:138px;background:#fff7df;border:4px solid var(--k);border-radius:14px;padding:7px 7px 6px;box-shadow:4px 5px 0 #0007;transform:rotate(.8deg);position:relative}
#cHud .mood span{flex:1;display:grid;place-items:center;font:400 17px/1 cBungee,Oswald,sans-serif;border-radius:8px;border:3px solid transparent;color:#b9b3a2;padding:2px 3px 0;text-align:center}
#cHud .mood span.on{color:#161616;border-color:var(--k);animation:cMood .556s infinite alternate ease-in-out}
#cHud .mood .m0.on{background:#ff5fb0}#cHud .mood .m1.on{background:#ffd91f}#cHud .mood .m2.on{background:#6fc3ff}#cHud .mood .m3.on{background:#a49bd6}
#cHud .mood span.wn1{animation:cWarn .3s infinite alternate}@keyframes cWarn{to{border-color:#e0202f;color:#e0202f}}
@keyframes cMood{from{transform:rotate(-2deg) scale(1)}to{transform:rotate(2deg) scale(1.05)}}
#cHud .mood u{position:absolute;left:-13px;width:0;height:0;border:9px solid transparent;border-left:14px solid #e0202f;filter:drop-shadow(1px 1px 0 #161616);transition:top .25s;margin-top:-9px}
body.cOn #toast{display:none!important}
#cHud .msg{position:absolute;left:50%;top:max(64%, 340px);transform:translate(-50%,-50%);text-align:center;transition:opacity .3s;width:max-content;max-width:min(700px,92vw);color:#fff}
#cHud .msg .t{font:400 clamp(24px,4.6vw,46px)/1.05 cBungee,Oswald,sans-serif;color:#ffd91f;-webkit-text-stroke:7px #161616;paint-order:stroke fill;letter-spacing:.5px}
#cHud .msg small{display:block;font:600 clamp(12px,1.6vw,17px)/1.5 Inter,system-ui,sans-serif;margin-top:10px;background:#fff7df;color:#161616;border:3px solid var(--k);padding:8px 14px;border-radius:12px;box-shadow:4px 4px 0 #0007}
#cHud .msg kbd{display:inline-block;min-width:20px;padding:1px 6px;margin:0 1px;border-radius:5px;background:#161616;color:#fff;font:700 13px Inter,sans-serif}
#cHud .msg .bx{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff;font:700 12px Inter,sans-serif;margin:0 1px;vertical-align:-3px;border:2px solid #161616}
#cHud .pad{position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));display:flex;justify-content:space-between;padding:0 max(14px,env(safe-area-inset-right)) 0 max(14px,env(safe-area-inset-left));pointer-events:none}
#cHud .dia{position:relative;width:min(40vw,46vh,190px);height:min(40vw,46vh,190px);pointer-events:auto}
#cHud .dia button{position:absolute;width:40%;height:40%;border-radius:50%;border:4px solid #161616;color:#fff;font:400 clamp(18px,4vw,26px)/1 cBungee,sans-serif;touch-action:none;box-shadow:3px 4px 0 #0008;padding:0}
#cHud .dia button.dn{transform:translate(2px,3px) scale(.95);box-shadow:none;filter:brightness(1.25)}
#cHud .dia .u{left:30%;top:0}#cHud .dia .l{left:0;top:30%}#cHud .dia .r{right:0;top:30%}#cHud .dia .d{left:30%;bottom:0}
#cHud .pz{width:34px;height:34px;flex:none;border-radius:50%;border:3px solid var(--k);background:#fff;color:#161616;font:700 12px Inter,sans-serif;pointer-events:auto;display:none;padding:0}
body.touch #cHud .pz{display:block}
@media (max-width:900px),(max-height:520px){#cHud .top{gap:0 7px}#cHud .who{gap:6px;margin-bottom:4px}#cHud .wn,#cHud .ws{font-size:12px;padding:5px 8px 4px;border-width:2px;box-shadow:2px 2px 0 var(--k)}#cHud .people{padding:1px 7px;border-width:2px;box-shadow:2px 2px 0 var(--k);gap:5px}#cHud .people b{font-size:16px}#cHud .people small{font-size:9px}#cHud .people em{font-size:12px}
 #cHud .mood{width:78px;padding:4px;border-width:3px;border-radius:10px;gap:1px}#cHud .mood span{font-size:10px;border-width:2px;border-radius:6px}#cHud .mood u{border-width:6px;border-left-width:9px;left:-9px;margin-top:-6px}#cHud .msg{top:62%}}
@media (max-height:520px){#cHud .top{width:min(94vw,calc((100vh - 60px) * 1.95))}#cHud .msg{top:66%;max-width:52vw}}
@media (max-width:560px){#cHud .people small{display:none}#cHud .mood{width:64px}#cHud .mood span{font-size:8.5px}#cHud .msg{top:56%}}
#cHud .tutB{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:8px;pointer-events:auto;cursor:pointer;background:#fff;color:#161616;border:3px solid #161616;border-radius:999px;padding:9px 18px;font:700 15px/1 Oswald,sans-serif;letter-spacing:.4px;box-shadow:3px 4px 0 #0009;white-space:nowrap}
#cHud .tutB small{font:600 11px/1 Inter,sans-serif;opacity:.65}#cHud .tutB:hover{background:#ffd91f}#cHud .tutB i{position:absolute;left:14px;right:14px;bottom:3px;height:3px;border-radius:2px;background:linear-gradient(90deg,#0055a4 var(--p,0%),#0002 0)}
#cHud .who,#cHud .mood,#cHud .people{transition:box-shadow .2s}#cHud .hl{box-shadow:0 0 0 5px #ff5fb0,4px 5px 0 #0007!important;z-index:2}
@media (max-width:560px){#cHud .tutB{bottom:calc(min(40vw,190px) + 26px)}}
#cHud .off{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font:600 14px Inter,sans-serif;background:#fff7df;border:3px solid #161616;padding:4px 10px;border-radius:8px}
#cCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-.6deg);z-index:41;background:#fff7df;color:#161616;border-radius:18px;box-shadow:8px 9px 0 #000a;padding:24px 26px 18px;width:max-content;max-width:min(480px,92vw);max-height:94vh;overflow:auto;text-align:center;font:600 15px/1.5 Inter,system-ui,sans-serif;border:5px solid #161616}
#cCard:before{content:'';position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,#0055a4 33.3%,#fff 33.3% 66.6%,#ef4135 66.6%);border-bottom:3px solid #161616}
#cCard h3{margin:4px 0 8px;font:400 26px/1.1 cBungee,Oswald,system-ui;letter-spacing:.5px;color:#d3122c}#cCard p{margin:0 0 6px}
#cCard .row{display:flex;justify-content:space-around;gap:14px;margin:14px 0 4px;font-size:13px}#cCard .row b{display:block;font:400 26px/1.1 cBungee,Oswald}
#cCard .btns{display:flex;flex-direction:column;gap:9px;margin-top:14px}
#cCard .cb{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 16px;border-radius:12px;border:3px solid #161616;background:#fff;color:#161616;font:700 16px Oswald,sans-serif;letter-spacing:.5px;cursor:pointer;box-shadow:3px 4px 0 #161616}
#cCard .cb:hover,#cCard .cb:focus{background:#ffd91f;outline:none}
#cCard .cb i{font-style:normal;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;font:700 13px Inter,sans-serif;color:#fff;border:2px solid #161616}
#cCard.party{left:auto;right:calc(22px + env(safe-area-inset-right));top:auto;bottom:calc(64px + env(safe-area-inset-bottom));transform:none;padding:16px 20px 12px;max-width:min(360px,80vw);font-size:13px;pointer-events:none;transition:opacity .45s,transform .45s cubic-bezier(.2,1.3,.4,1)}
#cSkip{position:fixed;right:calc(18px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));z-index:41;display:flex;align-items:center;gap:7px;padding:7px 16px;border-radius:99px;background:#161616cc;color:#fff;font:600 12.5px Inter,system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none}#cSkip svg{width:14px;height:14px}
@media (max-height:460px){#cCard.party{bottom:46px;padding:12px 14px 8px;max-width:260px;font-size:11px}#cCard.party h3{font-size:18px}#cCard.party p{display:none}#cCard.party .row{margin:6px 0 0;font-size:10px}#cCard.party .row b{font-size:18px}#cSkip{bottom:10px}}
#cCard .cb small{font:500 11px Inter,sans-serif;opacity:.65;margin-left:auto}
#cCard .grade{font:400 20px cMarker,sans-serif;color:#f0a800;-webkit-text-stroke:3px #161616;paint-order:stroke fill;transform:rotate(-3deg);display:inline-block;margin-bottom:4px}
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
  const glyph = (l) => usePad() ? GP_LBL[l] : KEYLBL[l];
  const badge = (l) => `<span class="bx" style="background:${LANE_COL[l]}">${GP_LBL[l]}</span>`;
  function keysHelp() {   // the controls line, with the real colours of the pad's buttons
    if (isTouch) return esc(T('concert.keysTouch'));
    return esc(T('concert.keys')).replace('{arrows}', [3, 1, 2, 0].map(l => `<kbd>${KEYLBL[l]}</kbd>`).join('')).replace('{wasd}', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>').replace('{pad}', [3, 1, 2, 0].map(badge).join('')).replace('{sync}', '<kbd>[</kbd> <kbd>]</kbd>');
  }
  function hud(on) {
    if (!on) { if (H) { H.root.remove(); H = null; } return; }
    if (!C.wasHud && typeof CINE !== 'undefined' && CINE._k) { C.wasHud = CINE._k.hideHud(); document.body.classList.add('cOn'); const t = document.getElementById('toast'); if (t) t.classList.remove('show'); }   /* the game's own HUD would sit on top of the lines */
    C.liveCss(); try { document.fonts.load('20px cBungee'); document.fonts.load('20px cMarker'); } catch (e) {}
    const r = document.createElement('div'); r.id = 'cHud'; const dpr = Math.min(2, window.devicePixelRatio || 1), R4 = T('concert.ranks');
    const dia = (k) => `<div class="dia">${[[3, 'u'], [1, 'l'], [2, 'r'], [0, 'd']].map(([l, p]) => `<button class="${p}" data-l="${l}" style="background:${LANE_COL[l]}">${k ? KEYLBL[l] : GP_LBL[l]}</button>`).join('')}</div>`;
    r.innerHTML = `<div class="top"><div class="who">${isTouch ? '<button class="pz" aria-label="pause">❚❚</button>' : ''}<span class="wn"></span><span class="ws"></span><span class="sp"></span><span class="people"><b></b><small></small><em class="eq">=</em><i></i></span></div><canvas width="${W_ * dpr}" height="${H_ * dpr}"></canvas>
      <div class="mood">${R4.map((t, i) => `<span class="m${i}">${esc(t)}</span>`).join('')}<u></u></div></div><div class="msg"></div>${isTouch ? `<div class="pad">${dia(1)}${dia(0)}</div>` : ''}<button class="tutB">${esc(T('concert.tutSkip'))}<small>${isTouch ? '' : 'Esc · Start'}</small><i></i></button><div class="off" style="display:none"></div>`;
    document.body.appendChild(r); const q = (s) => r.querySelector(s);
    H = {root:r, cv:q('canvas'), wn:q('.wn'), ws:q('.ws'), ic:{}, moods:[...r.querySelectorAll('.mood span')], ptr:q('.mood u'), pp:q('.people'), pb:q('.people b'), ps:q('.people small'), pe:q('.people em'), pi:q('.people i'), msg:q('.msg'), off:q('.off'), tb:q('.tutB'), top:q('.top'), md:q('.mood'), pops:[], bits:[], down:[0, 0, 0, 0], bump:0};
    H.g = H.cv.getContext('2d'); H.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    r.querySelectorAll('.dia button').forEach(b => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); press(+b.dataset.l); }); const up = () => b.classList.remove('dn'); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); });
    r.querySelectorAll('.dia').forEach(d => d.addEventListener('pointerdown', e => { if (e.target !== d) return; const c = d.getBoundingClientRect(), dx = e.clientX - c.left - c.width / 2, dy = e.clientY - c.top - c.height / 2, k = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? '.l' : '.r') : dy < 0 ? '.u' : '.d', b = d.querySelector(k); e.preventDefault(); b.classList.add('dn'); press(+b.dataset.l); setTimeout(() => b.classList.remove('dn'), 120); }));   // a thumb that lands between two buttons plays the nearest one
    H.tb.addEventListener('click', (e) => { e.preventDefault(); C.skipTut(); });
    const pz = q('.pz'); if (pz) pz.addEventListener('pointerdown', (e) => { e.preventDefault(); if (st && st.tut) C.skipTut(); else C.pause(); });
  }
  // the lines: two bars each. pages[i] = {t0, t1, who, kind, notes}
  const PAGE = BAR * 2, W_ = 860, H_ = 196, X0_ = 108, X1_ = 826, ROW = 94, R_ = 23; let pages = [];
  function paginate() { pages = []; const L = secs.filter(s => s.kind !== 'duet'), end = window.CONCERT_CHART.end; L.forEach((s, i) => { const e = i + 1 < L.length ? L[i + 1].t : end; for (let t = s.t; t < e - 0.3; t += PAGE) pages.push({t0:t, t1:Math.min(e, t + PAGE), who:s.who, kind:s.kind, notes:[]}); });
    for (const n of notes) { let p = pages[0]; for (const q of pages) { if (q.t0 > n.t + 0.03) break; p = q; } p.notes.push(n); }
    pages.forEach((p, i) => { p.ghost = p.kind === 'call' && !p.notes.length && pages[i + 1] ? pages[i + 1].notes.map(n => ({t:n.t - pages[i + 1].t0 + p.t0, d:n.d, l:n.l})) : []; }); }
  // simple fingering (hard keeps the note-by-note one): one button for each group of `span` beats, so quick notes are repeated taps and the hand only moves on a strong beat;
  // the groups still go up and down with the tune, on at most `most` different buttons in a line
  function finger(span, most) {
    for (const p of pages) { if (!p.notes.length) continue; const G = []; for (const n of p.notes) { const k = Math.floor((n.t - p.t0 + 0.04) / (BEAT * span)); (G[k] = G[k] || []).push(n); }
      const L = G.filter(Boolean).map(g => ({g, m:g.reduce((a, n) => a + n.l, 0) / g.length})); let V = [...new Set(L.map(x => x.m))].sort((a, b) => a - b).map(v => [v]);
      while (V.length > most || V.some((c, i) => i && c[0] - V[i - 1][V[i - 1].length - 1] < 0.3)) { let b = 1, bd = 9; for (let i = 1; i < V.length; i++) { const d = V[i][0] - V[i - 1][V[i - 1].length - 1]; if (d < bd) { bd = d; b = i; } } V[b - 1].push(...V.splice(b, 1)[0]); }   // close heights share a button
      const used = []; V.forEach((c, i) => { let l = Math.round(c.reduce((a, v) => a + v, 0) / c.length); if (i) l = Math.max(l, used[i - 1] + 1); used.push(Math.min(l, 4 - V.length + i)); });
      for (const x of L) { const l = used[V.findIndex(c => c.includes(x.m))]; for (const n of x.g) n.l = l; } }
    notes = notes.filter((n, i) => { const q = notes[i + 1]; return !q || q.l === n.l || q.t - n.t > 0.6 * BEAT; });   // never change button between two quick notes: the first of the two is left to the band
  }
  const pageAt = (ts) => { let k = 0; for (let i = 0; i < pages.length; i++) { if (pages[i].t0 > ts + 0.001) break; k = i; } return k; };
  function hitX(n) { const p = pages.find(q => q.notes.includes(n)); return p ? X0_ + (n.t - p.t0) / PAGE * (X1_ - X0_) : X0_; }
  function pop(kind, l, n) { if (!H) return; const x = n ? hitX(n) : H.headX || X0_; H.pops = []; H.pops.push({kind, l, x, t:0}); H.bump = kind === 'miss' ? -1 : 1;
    if (kind === 'p') for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; H.bits.push({l, x, y:0, vx:Math.cos(a) * 150, vy:Math.sin(a) * 130 - 30, t:0, r:Math.random() * 6}); } }
  function flash() {}
  function laneDown(l) { if (H) H.down[l] = 1; }
  function say(html, sec) { if (!H) return; H.msg.innerHTML = html; H.msg.style.opacity = 1; H.msgT = performance.now() + sec * 1000; }   /* wall clock: a slow frame rate must not keep a message up */
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function button(g, x, y, r, l, state) {   // a paper button: 'on' to play, 'ghost' on the partner's line, 'hit', 'miss'
    const K = '#161616', ghost = state === 'ghost', miss = state === 'miss', hit = state === 'hit'; g.lineWidth = ghost ? 3 : 4; g.strokeStyle = miss ? '#8a8578' : K;
    if (!ghost && !miss && !hit) { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(x + 3, y + 4, r, 0, 7); g.fill(); }
    g.globalAlpha = hit ? 0.35 : 1; g.fillStyle = ghost ? '#fff' : miss ? '#cfcabb' : LANE_COL[l]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (ghost) { g.strokeStyle = LANE_COL[l]; } g.stroke();
    if (!ghost && !miss) { g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.42, r * 0.36, r * 0.2, -0.5, 0, 7); g.fill(); }
    g.fillStyle = ghost ? LANE_COL[l] : miss ? '#8a8578' : '#fff'; g.font = `400 ${Math.round(r * 1.06)}px cBungee, Oswald, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (!ghost && !miss) { g.lineWidth = 4; g.strokeStyle = K; g.lineJoin = 'round'; g.strokeText(glyph(l), x, y + r * 0.08); } g.fillText(glyph(l), x, y + r * 0.08); g.globalAlpha = 1;
  }
  const BERET = {trumpet:'#e8333b', trombone:'#2a7fe8', sax:'#8a4fd0', clarinet:'#1d9a6c', tuba:'#f08a1c', snare:'#e8333b', bd:'#2a7fe8', cym:'#f5c518', all:'#ff5fb0', band:'#0055a4', drums:'#e8333b', final:'#ff5fb0'};
  const TOOL = {trumpet:'🎺', trombone:'🎺', tuba:'🎺', sax:'🎷', clarinet:'🎶', snare:'🥁', bd:'🥁', cym:'🥁', all:'🥁', drums:'🥁', band:'🎶', tutti:'🎶', final:'🎉'};
  function headArt(g, who, x, y, r, bob, open, sad) {   // cut-out heads: Jacques (black quiff, red scarf) or a musician of the fanfare (a beret in the section's colour)
    const K = '#161616', J = who === 'jacques'; g.save(); g.translate(x, y + bob); g.rotate(bob * 0.02); g.lineWidth = 3.5; g.strokeStyle = K; g.lineJoin = 'round';
    if (J) { g.fillStyle = '#e0202f'; g.beginPath(); g.moveTo(-r * 0.75, r * 0.72); g.quadraticCurveTo(0, r * 1.25, r * 0.75, r * 0.72); g.lineTo(r * 0.62, r * 1.08); g.quadraticCurveTo(0, r * 1.5, -r * 0.62, r * 1.08); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = J ? '#f6c79c' : '#e9ae80'; g.beginPath(); g.ellipse(0, 0, r * 0.86, r * 0.95, 0, 0, 7); g.fill(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.88, r * 0.08, r * 0.17, 0, 7); g.fill(); g.stroke(); }
    if (J) { g.fillStyle = '#20161a'; g.beginPath(); g.moveTo(-r * 0.92, -r * 0.05); g.quadraticCurveTo(-r * 1.0, -r * 1.05, -r * 0.1, -r * 1.12); g.quadraticCurveTo(r * 0.5, -r * 1.5, r * 0.9, -r * 0.85); g.quadraticCurveTo(r * 1.02, -r * 0.45, r * 0.9, -r * 0.05); g.quadraticCurveTo(r * 0.72, -r * 0.55, r * 0.2, -r * 0.55); g.quadraticCurveTo(-r * 0.6, -r * 0.5, -r * 0.92, -r * 0.05); g.fill(); g.stroke(); }
    else { g.fillStyle = BERET[who] || '#0055a4'; g.beginPath(); g.ellipse(-r * 0.08, -r * 0.72, r * 1.06, r * 0.46, -0.16, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-r * 0.1, -r * 1.15); g.lineTo(-r * 0.02, -r * 1.36); g.stroke(); }
    for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * r * 0.32, -r * 0.02, r * 0.21, r * 0.26, 0, 0, 7); g.fill(); g.lineWidth = 2.5; g.stroke(); g.fillStyle = K; g.beginPath(); g.arc(s * r * 0.32 + r * 0.06, r * 0.02, r * 0.1, 0, 7); g.fill(); g.lineWidth = 3; g.beginPath(); g.moveTo(s * r * 0.14, -r * (sad ? 0.42 : 0.33)); g.lineTo(s * r * 0.5, -r * (sad ? 0.3 : 0.42)); g.stroke(); }
    g.fillStyle = '#8c1020'; g.beginPath(); if (sad) { g.arc(0, r * 0.66, r * 0.2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { g.ellipse(0, r * 0.45, r * 0.24, r * (0.06 + 0.2 * open), 0, 0, 7); g.fill(); g.stroke(); }
    g.restore();
    if (!J) { g.font = `${Math.round(r * 0.95)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TOOL[who] || '🎶', x + r * 0.95, y + bob + r * 0.62); }
  }
  function sheet(g, y, [col, tab], cur) { const x = 6, w = W_ - 12, h = ROW - 12, Y = y + 2; rrect(g, x, Y, w, h, 16); g.fillStyle = col; g.fill(); g.save(); g.clip(); g.fillStyle = tab; g.fillRect(x, Y, 68, h); if (!cur) { g.fillStyle = 'rgba(40,40,60,.13)'; g.fillRect(x, Y, w, h); } g.fillStyle = '#161616'; g.fillRect(x + 68, Y, 4, h); g.restore(); rrect(g, x, Y, w, h, 16); g.lineWidth = cur ? 5 : 4; g.strokeStyle = '#161616'; g.stroke(); }
  function drawRow(g, p, y, ts, cur, dt) {
    const yours = p.notes.length > 0, cy = y + ROW - 38, xAt = (t) => X0_ + (t - p.t0) / PAGE * (X1_ - X0_), mine = yours || ['answer', 'tutti', 'tag'].includes(p.kind);
    sheet(g, y, mine ? ['#ffe680', '#f7a800'] : ['#cfe4ff', '#2a6fd6'], cur); g.globalAlpha = cur ? 1 : 0.85;   // Jacques' lines are yellow with an orange tab, the musicians' are blue
    // the line and its beats
    g.strokeStyle = '#161616'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(X0_ - 8, cy); g.lineTo(xAt(p.t1), cy); g.stroke(); for (let k = 0; k <= 8; k++) { const x = xAt(p.t0 + k * BEAT); if (p.t0 + k * BEAT > p.t1 + 0.01) break; g.lineWidth = k % 4 ? 2.5 : 4; const h = k % 4 ? 5 : 11; g.beginPath(); g.moveTo(x, cy - h); g.lineTo(x, cy + h); g.stroke(); }
    const L = yours ? p.notes : p.ghost; for (const n of L) { const x = xAt(n.t), len = Math.max(0, n.d - 0.2) / PAGE * (X1_ - X0_); if (len > 16) { g.lineWidth = 13; g.strokeStyle = '#161616'; g.beginPath(); g.moveTo(x, cy); g.lineTo(Math.min(x + len, X1_), cy); g.stroke(); g.lineWidth = 6; g.strokeStyle = yours && n.j === 'm' ? '#cfcabb' : yours ? LANE_COL[n.l] : '#fff'; g.beginPath(); g.moveTo(x, cy); g.lineTo(Math.min(x + len, X1_), cy); g.stroke(); } }
    for (const n of L) { const x = xAt(n.t), near = cur && Math.abs(n.t - ts) < 0.09; button(g, x, cy, R_ * (yours ? 1 : 0.8) * (near && !n.j ? 1.13 : 1), n.l, !yours ? 'ghost' : n.j === 'm' ? 'miss' : n.j ? 'hit' : 'on'); }
    if (!L.length && cur) { g.fillStyle = '#8a8578'; g.font = '400 15px cBungee, Oswald, sans-serif'; }
    // who is on the line: a small portrait at its left end, waiting for the turn
    g.globalAlpha = 1; const who = mine ? 'jacques' : p.who, on = cur && ts >= p.t0 - 0.01 && ts < p.t1 + 0.2; if (on) { g.fillStyle = '#fff'; g.strokeStyle = '#161616'; g.lineWidth = 3.5; g.lineJoin = 'round'; const py = y + ROW / 2 - 4; g.beginPath(); g.moveTo(30, py - 14); g.lineTo(56, py); g.lineTo(30, py + 14); g.closePath(); g.fill(); g.stroke(); } else headArt(g, who, 40, y + ROW / 2 - 2, 23, 0, 0);
    return {cy, who, xAt};
  }
  function drawHud(dt, ts) {
    if (!H) return; const g = H.g; g.clearRect(0, 0, W_, H_); const k = pageAt(ts), p = pages[k], nx = pages[k + 1]; for (let l = 0; l < 4; l++) H.down[l] = Math.max(0, H.down[l] - dt * 6);
    if (p) { const sl = Math.max(0, 1 - (ts - p.t0) / 0.16) * (k ? 1 : 0), oy = 4 + sl * sl * ROW;   // the next line slides up when its turn comes
      if (nx && !sl) drawRow(g, nx, ROW + 6, ts, false, dt); const R = drawRow(g, p, oy, ts, true, dt), bt = ts / BEAT, ph = bt - Math.floor(bt), bob = -7 * Math.abs(Math.sin(Math.PI * bt)); H.bump *= Math.exp(-dt * 7); H.headX = R.xAt(ts);
      const L = p.notes.length ? p.notes : p.ghost, sing = L.some(n => ts > n.t - 0.03 && ts < n.t + Math.min(0.3, n.d) && (R.who !== 'jacques' || n.j === 'p' || n.j === 'g')) || (!L.length && R.who !== 'jacques' && ph < 0.4);
      // the running head, on a stalk over the line, with a marker that points at the exact spot
      g.fillStyle = '#161616'; g.beginPath(); g.moveTo(H.headX - 7, R.cy - 14); g.lineTo(H.headX + 7, R.cy - 14); g.lineTo(H.headX, R.cy - 3); g.closePath(); g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = '#e0202f'; g.beginPath(); g.moveTo(H.headX, R.cy - 14); g.lineTo(H.headX, R.cy + 27); g.stroke();
      headArt(g, R.who, H.headX, R.cy - 33, 18, bob * 0.6 - (H.bump > 0 ? H.bump * 5 : 0), sing ? 1 : 0.1, H.bump < -0.2);
      H.pops = H.pops.filter(q => (q.t += dt) < 0.55); for (const q of H.pops) { const f = q.t / 0.55, w = T(q.kind === 'p' ? 'concert.perfect' : q.kind === 'g' ? 'concert.good' : 'concert.miss'); g.save(); { const rt = H.headX < W_ - 190 ? 1 : -1; g.translate(H.headX + rt * 88, R.cy - 34 - f * 5); } g.rotate(-0.08); const s = 1 + 0.5 * Math.max(0, 1 - f * 5); g.scale(s, s); g.globalAlpha = f > 0.7 ? (1 - f) / 0.3 : 1; g.font = '400 21px cBungee, Oswald, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#161616'; g.strokeText(w, 0, 0); g.fillStyle = q.kind === 'p' ? '#7dff5a' : q.kind === 'g' ? '#ffd91f' : '#ff5a5a'; g.fillText(w, 0, 0); g.restore(); }
      H.bits = H.bits.filter(b => (b.t += dt) < 0.45); for (const b of H.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 420 * dt; g.save(); g.translate(b.x, R.cy + b.y); g.rotate(b.r + b.t * 9); g.fillStyle = LANE_COL[b.l]; g.strokeStyle = '#161616'; g.lineWidth = 1.5; g.fillRect(-4, -4, 8, 8); g.strokeRect(-4, -4, 8, 8); g.restore(); }
      if (st.combo >= 5) { const t = '×' + st.combo; g.font = '400 20px cBungee, Oswald, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#161616'; g.strokeText(t, W_ - 14, oy + 18); g.fillStyle = '#ff8ac6'; g.fillText(t, W_ - 14, oy + 18); } }
    side(ts); if (H.msgT != null && performance.now() > H.msgT) { H.msg.style.opacity = 0; H.msgT = null; }
    if (st.offMsg > 0) { st.offMsg -= dt; H.off.style.display = ''; H.off.textContent = fmt(T('concert.offset'), {ms:Math.round(userOff * 1000)}); } else H.off.style.display = 'none';
  }
  C._pages = (d) => { const k = E.diff; E.diff = d; prepare(); const r = pages.filter(p => p.notes.length).map(p => p.notes.map(n => 'AXBY'[n.l] + n.t / BEAT)); E.diff = k; return r; };   /* for tests */
  C.rank = (m) => m >= RANK[0] ? 0 : m >= RANK[1] ? 1 : m >= RANK[2] ? 2 : 3;
  function side(ts) {   // the mood sign and the placard
    const m = Math.max(0, Math.min(100, st.meter)), r = C.rank(m); if (H.r !== r) { H.r = r; H.moods.forEach((e, i) => e.classList.toggle('on', i === r)); }
    const lo = r < 3 && m - RANK[r] < 5 ? r + 1 : -1; if (H.lo !== lo) { H.lo = lo; H.moods.forEach((e, i) => e.classList.toggle('wn1', i === lo)); }   // about to drop a mood: the next one blinks
    const B = [100, ...RANK, 0], f = (B[r] - m) / (B[r] - B[r + 1]), top = (r + f) * 25; H.ptr.style.top = `calc(5% + ${(top * 0.9).toFixed(1)}%)`;
    const pn = Math.round(st.people).toLocaleString(lang === 'zh' ? 'zh-CN' : lang); if (H.pn !== pn) { H.pn = pn; H.pb.textContent = pn; if (!H.ps.textContent) H.ps.textContent = fmt(T('concert.people'), {n:''}).trim(); }
    H.pi.style.width = (ts > 0 ? (ts % 15) / 15 * 100 : 0).toFixed(1) + '%';
  }
  // the stage tells how many people are in the square (every 15 seconds): dir +1 more came, 0 the same, -1 some left
  // ---------------------------------------------------------------- the tutorial (about 20 s, skippable at any time)
  // 1. the two kinds of line; 2. the first duet for real: the musician plays, the player tries the answer (nothing counts); 3. what the mood and the crowd do
  function tutorial(done) {
    if (!C.active || !H) return; const k = pages.findIndex(p => p.ghost.length); if (k < 0) { done(); return; }
    st.tut = {k, step:0, t:0, done, len:4 + pages[k + 1].t1 - pages[k].t0 + 0.9 + 6}; st.all = 0; H.tb.style.display = 'flex'; H.wn.textContent = T('concert.title'); H.ws.textContent = T('concert.listen'); tutSay(1);
  }
  const tutSay = (n) => say(`<div class="t" style="font-size:clamp(20px,3.4vw,34px)">${esc(T('concert.tut' + n + 't'))}</div><small>${n === 3 ? keysHelp().split(' · ').slice(0, 2).join(' · ') : esc(T('concert.tut' + n))}</small>`, 60);
  function tutStep(dt) {
    const U = st.tut, a = pages[U.k], b = pages[U.k + 1]; const now = performance.now(), wd = Math.min(1, (now - (U.at || now)) / 1000); U.at = now; U.t += wd; st.all += wd;   /* wall clock: about 20 s on any machine */ if (H) H.tb.style.setProperty('--p', Math.min(100, st.all / U.len * 100).toFixed(0) + '%');
    if (U.step === 0) { drawTut(a, b); if (U.t > 4) { U.step = 1; U.t = 0; tutSay(2); st.started = true; startAudio(a.t0 - 0.05); } }
    else if (U.step === 1) { const ts = C.songTime(), keep = st.meter; if (window.CONCERT_AUTO) for (const n of b.notes) if (!n.j && n.t <= ts) judge(n.l, n.t); autoMiss(ts); st.meter = keep; if (!U.b && ts > b.t0 - 0.25) { U.b = true; tutSay(3); }
      const [wn, ws, turn] = whoLine(Math.max(ts, a.t0)); if (H) { H.wn.textContent = wn; H.ws.textContent = ws; H.ws.className = 'ws' + (turn ? ' turn' : ''); H._wn = null; } drawHud(dt, Math.max(ts, a.t0)); if (ts > b.t1 + 0.1) { U.step = 2; U.t = 0; st.started = false; stopAudio(0.5); tutSay(4); if (H) { H.md.classList.add('hl'); H.pp.classList.add('hl'); } } }
    else { const f = U.t / 6, p0 = st.people; st.meter = f < 0.45 ? 55 + 40 * Math.min(1, f / 0.35) : f < 0.85 ? Math.max(12, 95 - 83 * (f - 0.45) / 0.3) : 12 + 43 * (f - 0.85) / 0.15; st.people = (st.peopleT || 1000) * (1 + (st.meter - 55) / 220); drawTut(a, b); st.people = p0; if (U.t > 6) endTut(); }
  }
  function drawTut(a, b) { if (!H) return; const g = H.g; g.clearRect(0, 0, W_, H_); drawRow(g, a, 4, -9, true, 0); drawRow(g, b, ROW + 6, -9, true, 0); side(-1); }
  function endTut() { const U = st.tut; if (!U) return; if (st.started) stopAudio(0.4); prepare(); const n = st.people, nT = st.peopleT; st = {first:0, meter:START, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, people:nT || n, peopleT:nT, over:false, started:false, paused:false, waitT:0};
    if (H) { H.tb.style.display = 'none'; H.md.classList.remove('hl'); H.pp.classList.remove('hl'); H.pops = []; H.bits = []; } say(`<div class="t">${esc(T('concert.getReady'))}</div>`, 1.2); setTimeout(() => { if (C.active && !st.started) U.done(); }, 900); }
  C.skipTut = () => { if (st && st.tut) endTut(); };
  C.setCrowd = (n, dir) => { if (!st) return; st.peopleT = n; if (dir === undefined) { st.people = n; return; } if (!H) return; H.pe.className = dir > 0 ? 'up' : dir < 0 ? 'dn' : 'eq'; H.pe.textContent = dir > 0 ? '▲' : dir < 0 ? '▼' : '='; H.pp.classList.remove('hit'); void H.pp.offsetWidth; H.pp.classList.add('hit'); };
  function drawIdle() { if (!H) return; const g = H.g; g.clearRect(0, 0, W_, H_); for (let i = 0; i < 2; i++) if (pages[i]) drawRow(g, pages[i], i ? ROW + 6 : 4, -9, false, 0); side(-1);
    if (H.msgT != null && performance.now() > H.msgT) { H.msg.style.opacity = 0; H.msgT = null; } }
  let padSeen = false;
  const GPconn = () => { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) return true; return false; };
  const usePad = () => padSeen || GPconn();   // once a pad is used, the notes show its letters
  function whoLine(ts) {   // the banner: whose duet it is and whether Jacques listens or plays
    let s = null; for (const x of secs) { if (x.t > ts + 0.01) break; if (x.kind !== 'duet') s = x; }
    if (!s) return ['', '', false, '🎶'];
    const nm = T('concert.names.' + s.who), ic = TOOL[s.who] || '🎶';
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
    st = {first:0, meter:START, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, people:400, peopleT:0, over:false, started:false, paused:false, waitT:0};
    say(`<div class="t">${esc(T('concert.loading'))}</div><small>${esc(T('concert.howto'))}<br>${keysHelp()}</small>`, 99);
    const go = () => { if (!C.active) return; st.started = true; const from = window.CONCERT_FROM || 0; if (from) notes.forEach(n => { if (n.t < from) n.j = 'p'; }); startAudio(from);   /* CONCERT_FROM: tests start part-way through */ say(`<div class="t">${esc(T('concert.getReady'))}</div><small>${keysHelp()}</small>`, 7); };
    try { const p = C.preload(); if (!p) throw new Error('no audio'); p.then(() => setTimeout(window.CONCERT_FROM === undefined ? () => tutorial(go) : go, 1400)).catch(() => C.finish(true)); } catch (e) { console.error(e); C.finish(true); }
  };
  C.update = (dt) => {
    if (!C.active || !st) return null;
    pollPad();
    if (st.tut) { tutStep(dt); return st; }
    if (C.party && st.over) { partyStep(dt); return st; }
    if (!st.started || st.over || st.paused) { if (H && !st.paused) drawIdle(dt); return st; }
    const ts = C.songTime();
    if (window.CONCERT_AUTO) for (let i = st.first; i < notes.length; i++) { const n = notes[i]; if (n.t > ts) break; if (!n.j) judge(n.l, n.t); }
    autoMiss(ts);
    st.meter += dt * (st.meter > 62 ? -0.9 * (st.meter - 62) / 38 : st.meter < 50 ? 0.35 : 0);   // excitement cools by itself unless you keep earning it; a cold square warms a little to the band
    st.meter = Math.max(0, Math.min(100, st.meter));
    { const d = (st.peopleT || st.people) - st.people; st.people += Math.sign(d) * Math.min(Math.abs(d), Math.max(1, Math.abs(d) * dt * 1.6)); }
    const [wn, ws, turn] = whoLine(ts); if (H && (H._wn !== wn || H._ws !== ws)) { H._wn = wn; H._ws = ws; H.wn.textContent = wn; H.ws.textContent = ws; H.ws.className = 'ws' + (turn ? ' turn' : ''); }
    drawHud(dt, ts);
    if (st.meter <= 0 && !window.CONCERT_AUTO) { fail(); return st; }
    if (!C.party && ts > 96.2 * BAR && C.rank(st.meter) <= 1) { C.party = {t:0, at:ts}; crowdSound(); }
    if (C.party && ts > 96.75 * BAR && H) { H.root.style.transition = 'opacity .5s'; H.root.style.opacity = 0; }   /* the last chord rings out and the square explodes */
    if (ts > window.CONCERT_CHART.end - 0.5) { st.over = true; if (C.party) startParty(); else finishSong(); }
    return st;
  };
  const cbtn = (k, l, label, hint) => `<button class="cb" data-k="${k}"><i style="background:${LANE_COL[l]}">${GP_LBL[l]}</i>${esc(label)}<small>${isTouch ? '' : hint}</small></button>`;
  function fail() {
    st.over = true; C.tries++; stopAudio(1.2); try { S('crowd_boo') || S('ui_quiz_wrong'); } catch (e) {}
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
    if (!C.active || !st || st.tut || !st.started || st.over || st.paused) return; st.paused = true; try { M.ctx.suspend(); } catch (e) {} if (H) { H.msg.style.opacity = 0; H.msgT = null; }
    const run = () => { gpPrev = Array(20).fill(true); try { M.ctx.resume(); } catch (e) {} st.paused = false; };
    E.pauseChallenge({state:E.state, hold:true, status, cmds, resume() { gpPrev = Array(20).fill(true); countIn(run); }, skip() { run(); C.finish(true); },
      restart() { stopAudio(); run(); prepare(); Object.assign(st, {first:0, meter:START, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, over:false, started:false}); C.opts.onRetry && C.opts.onRetry(); countIn(() => { if (!C.active) return; st.started = true; startAudio(0); }); }});
  };
  // the figures and the commands of the show, for the pause menu
  function status() { const ts = Math.max(0, C.songTime()), end = window.CONCERT_CHART.end, k = Math.min(1, ts / end); return {id:'paris', kicker:T('paris.city'), title:T('concert.title'), hero:T('paris.hero'), t:ts, tiles:[['users', String(Math.round(st.people)), T('concert.people').replace(/\{n\}\s*/, '')]], goal:T('concert.howto'),
    rows:[{k:'note', t:T('concert.title'), v:Math.floor(k * 100) + '%', p:k}, {k:'heart', t:T('concert.meter'), v:Math.round(st.meter) + '%', p:st.meter / 100}]}; }
  const cmds = () => (isTouch ? `<p>${esc(T('concert.keysTouch'))}</p>` : '') + E.cmdTable(T('concert.title'), [['↑ · ← · → · ↓', 'Y · X · B · A', T('ui.act.violin')], ['W · A · S · D', '—', T('ui.act.violin')], ['[ · ]', '—', fmt(T('concert.offset'), {ms:Math.round(userOff * 1000)})], ['Enter · Esc', 'Start', T('concert.pauseT')]]);
  function countIn(done) { let n = 3; const step = () => { if (!C.active) return; if (n === 0) { say('', 0.01); done(); return; } say(`<div class="t" style="font-size:72px">${n}</div>`, 0.9); try { S('ui_click'); } catch (e) {} n--; setTimeout(step, 600); }; step(); }
  addEventListener('visibilitychange', () => { if (document.hidden && C.active) C.pause(); });
  function restart() {   // the song starts again from the top, with a clean score
    prepare(); Object.assign(st, {first:0, meter:START, hits:0, perfect:0, miss:0, combo:0, maxCombo:0, over:false, started:false}); if (H) { H.pops = []; H.bits = []; }
    say(`<div class="t">${esc(T('concert.getReady'))}</div>`, 2.5); setTimeout(() => { if (!C.active) return; st.started = true; startAudio(0); }, 1500);
  }
  function card(html, wire) { const c = document.createElement('div'); c.id = 'cCard'; c.innerHTML = html; document.body.appendChild(c); wire && wire(c); return c; }
  // the party: "great" and "good" shows end like a big concert (js/phases/paris.js moves the crowd, the band and the cameras); any key or a tap goes on to the news
  const PARTY = 20;   /* seconds after the last bar */
  function startParty() {
    score(); C.party.t = 0; hud(false); startEncore();
    const c = card(gradeHtml()); c.classList.add('party'); C.party.card = c; c.style.opacity = 0; C.party.tap = document.createElement('div'); C.party.tap.id = 'cSkip'; C.party.tap.innerHTML = `${typeof UI !== 'undefined' && UI.icon ? UI.icon('play') : ''}<span>${esc(T('ui.skipCine'))}</span>`; document.body.appendChild(C.party.tap); C.party.off = (e) => { if (C.party && C.party.t > 2.5) endParty(); }; addEventListener('pointerdown', C.party.off);
  }
  function partyStep(dt) { const Q = C.party; if (!Q) return; Q.t += dt; C.encoreTick(); if (Q.card) { const k = Q.t - 3.2; Q.card.style.opacity = k < 0 ? 0 : k < 6.5 ? 1 : 0; Q.card.style.transform = `translateY(${k < 0 ? 30 : 0}px) rotate(-.6deg)`; } if (Q.tap) Q.tap.style.opacity = Q.t > 2.5 ? 0.9 : 0; if (Q.t > PARTY) endParty(); }
  function clearParty() { const Q = C.party; if (!Q) return; C.party = null; if (Q.card) Q.card.remove(); if (Q.tap) Q.tap.remove(); if (Q.off) removeEventListener('pointerdown', Q.off); }
  function endParty() { if (!C.party) return; clearParty(); C.finish(false); }
  function score() { const total = notes.length, acc = total ? st.hits / total : 0, g = acc >= 0.95 ? 0 : acc >= 0.85 ? 1 : acc >= 0.7 ? 2 : 3; C.result = {acc, grade:g, perfect:st.perfect, hits:st.hits, total, maxCombo:st.maxCombo, people:Math.round(st.people), party:!!C.party}; }
  const gradeHtml = () => { const r = C.result, g = r.grade; return `<div class="grade">${'★'.repeat(4 - g)}${'☆'.repeat(g)}</div><h3>${esc(T('concert.grades')[g])}</h3><p>${esc(T('concert.resultB'))}</p><div class="row"><div><b>${Math.round(r.acc * 100)}%</b>${esc(T('concert.acc'))}</div><div><b>${r.maxCombo}</b>${esc(T('concert.best'))}</div><div><b>${r.people.toLocaleString(lang === 'zh' ? 'zh-CN' : lang)}</b>${esc(T('concert.crowd'))}</div></div>`; };
  function finishSong() {
    score(); E.later(() => { const c = card(gradeHtml()); setTimeout(() => { c.remove(); C.finish(false); }, C.cardMs || 4200); }, 900);
  }
  C.finish = (skipped) => {
    if (!C.active) return; try { if (M.ctx.state === 'suspended') M.ctx.resume(); } catch (e) {} C.active = false; removeEventListener('keydown', onKey, true); hud(false);
    if (skipped) { stopAudio(0.8); C.crowdStop(0.8); clearParty(); }
    C.opts && C.opts.onEnd && C.opts.onEnd(Object.assign({skipped:!!skipped}, C.result || {}));
  };
  // after the song: the band keeps playing the final refrain under the live report
  C.encore = (from = 86 * BAR, len = 16) => { if (!BUF || enc) return;   /* (after a party the band is already playing) */ stopAudio(); const ctx = M.ctx; out = ctx.createGain(); out.gain.value = 0.0001; out.connect(M.master); out.gain.setTargetAtTime(0.55, ctx.currentTime, 0.4);
    const s = ctx.createBufferSource(); s.buffer = BUF.band; s.connect(out); s.start(ctx.currentTime + 0.05, from, len); src.push(s); };
  // Jacques alone: one phrase of the violin's own part, before anybody else has joined in (js/phases/paris.js, the film before the show)
  C.solo = (from, len, vol = 0.8) => { if (!BUF || !M.ctx) return null; const ctx = M.ctx, t = ctx.currentTime + 0.03, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = BUF.violin; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + len - 0.5); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g); g.connect(M.musicOn ? M.master : M.mus); s.start(t, from, len + 0.05); return {stop() { try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); s.stop(ctx.currentTime + 0.4); } catch (e) {} }}; };
  C.fadeOut = (sec = 1.5) => { stopAudio(sec); C.crowdStop(sec + 1.4); };
  C.restoreHud = () => { document.body.classList.remove('cOn'); if (C.wasHud && typeof CINE !== 'undefined') CINE._k.restoreHud(C.wasHud); C.wasHud = null; };
  C.stop = () => { C.restoreHud(); C.active = false; removeEventListener('keydown', onKey, true); hud(false); clearParty(); C.crowdStop(0.3); stopAudio(0.3); const c = document.getElementById('cCard'); if (c) c.remove(); };
  C.liveCss = () => { if (!document.getElementById('cHudCss')) { const s = document.createElement('style'); s.id = 'cHudCss'; s.textContent = CSS; document.head.appendChild(s); } };
  return C;
})();
