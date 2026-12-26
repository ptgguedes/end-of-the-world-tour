'use strict';
/* =====================================================================
   Procedural music v3 — original compositions in local styles:
   samba de enredo/partido-alto (Rio) · Texas two-step / western swing
   (Houston) · sevillanas (Sevilha) · valse musette + fanfare (Paris) ·
   tango with marcato, síncopa and arrastre (Buenos Aires) · orchestral
   (Geneva) · news theme (title).
   Plucked strings use Karplus-Strong synthesis; reverb via convolution.
   ===================================================================== */
const M = {ctx:null, master:null, fx:null, mus:null, rev:null, style:null, I:0.4, muted:false, step:0, nextT:0, timer:null, noise:null};
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
M.init = () => {
  if (M.ctx) return;
  try {
    const ctx = M.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(ctx.destination);
    M.master = ctx.createGain(); M.master.gain.value = 0.9; M.master.connect(comp);
    M.mus = ctx.createGain(); M.mus.gain.value = 0.5; M.mus.connect(M.master);
    M.fx = ctx.createGain(); M.fx.gain.value = 1; M.fx.connect(M.master);
    const conv = ctx.createConvolver(); const len = ctx.sampleRate * 2.4 | 0; const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    conv.buffer = ir; M.rev = ctx.createGain(); M.rev.gain.value = 0.55; M.rev.connect(conv); conv.connect(M.mus);
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; M.noise = b;
    try { M.muted = localStorage.getItem('eowt_mute') === '1'; } catch (e) {}
    M.applyAudio();
  } catch (e) { M.ctx = null; }
};
// audio settings: music on/off, effects on/off, volume 0..1 (kept in localStorage)
M.musicOn = true; M.fxOn = true; M.vol = 0.8;
try { const a = JSON.parse(localStorage.getItem('eowt_audio') || 'null'); if (a) { M.musicOn = a.m !== false; M.fxOn = a.f !== false; if (a.v >= 0 && a.v <= 1) M.vol = a.v; } } catch (e) {}
M.applyAudio = () => { if (!M.ctx) return; const t = M.ctx.currentTime;
  M.master.gain.setTargetAtTime(M.muted ? 0 : 1.125 * M.vol, t, 0.03); M.mus.gain.setTargetAtTime(M.musicOn ? 0.5 : 0, t, 0.05); M.fx.gain.setTargetAtTime(M.fxOn ? 1 : 0, t, 0.03); };
M.setAudio = (o) => { Object.assign(M, o); M.vol = Math.round(clamp(M.vol, 0, 1) * 10) / 10; try { localStorage.setItem('eowt_audio', JSON.stringify({m:M.musicOn, f:M.fxOn, v:M.vol})); } catch (e) {} M.applyAudio(); };
M.toggle = () => { if (!M.ctx) return; M.muted = !M.muted; M.applyAudio(); try { localStorage.setItem('eowt_mute', M.muted ? '1' : '0'); } catch (e) {} const b = document.getElementById('muteBtn'); if (b) b.textContent = M.muted ? '🔇' : '♪'; };
// recorded soundtracks: a phase whose style has a track plays the recording (looped, through the same music bus, so the volume, music on/off and mute settings apply); the others keep the generated music
M.TRACKS = {front:'audio/mini/front.mp3', orbit:'audio/mini/orbit.mp3', gegant:'audio/mini/gegant.mp3', news:'audio/title.mp3', sambaEnredo:'audio/rio.mp3', boi:'audio/amazon.mp3', country:'audio/houston.mp3', sevillanas:'audio/barcelona.mp3', violon:'audio/paris.mp3', tango:'audio/ba.mp3', tangoCancha:'audio/ba.mp3', hindustani:'audio/delhi.mp3', guzheng:'audio/china.mp3', orchestral:'audio/geneva.mp3', capeHostel:'audio/cpt_hostel.mp3', capeAirport:'audio/cpt_airport.mp3'};
M.TGAIN = {tangoCancha:0.8, capeHostel:1.3, capeAirport:1.5};   // songs that play under dialogue sit lower than the map themes (1.6)
M.track = null; M.trackName = null; M.cache = {};
M.audioEl = (url) => M.cache[url] || (M.cache[url] = Object.assign(new Audio(url), {loop:true, preload:'auto'})); // one element per song, loaded ahead and reused
M.preload = (name) => { if (M.TRACKS[name]) M.audioEl(M.TRACKS[name]); };
M.stopTrack = () => { const a = M.track; if (!a) return; M.track = null; M.trackName = null; const g = a._g; if (g && M.ctx) { g.gain.setTargetAtTime(0.0001, M.ctx.currentTime, 0.25); clearTimeout(a._stopT); a._stopT = setTimeout(() => { if (M.track !== a) a.pause(); }, 1200); } else a.pause(); };
M.playTrack = (name) => {
  if (M.track && M.TRACKS[M.trackName] === M.TRACKS[name]) { M.trackName = name; if (M.track._g) { const p = M.track._g.gain; p.cancelScheduledValues(M.ctx.currentTime); p.setTargetAtTime(M.TGAIN[name] || 1.6, M.ctx.currentTime, 0.4); } if (M.track.paused) M.track.play().catch(() => {}); return; }   /* the same song under another name may have another volume */
  M.stopTrack(); const a = M.audioEl(M.TRACKS[name]); clearTimeout(a._stopT); M.track = a; M.trackName = name; a.currentTime = 0;
  try { if (!a._g) { const src = M.ctx.createMediaElementSource(a), g = M.ctx.createGain(); src.connect(g); g.connect(M.mus); a._g = g; } a._g.gain.cancelScheduledValues(M.ctx.currentTime); a._g.gain.setValueAtTime(0.0001, M.ctx.currentTime); a._g.gain.setTargetAtTime(M.TGAIN[name] || 1.6, M.ctx.currentTime + 0.05, 0.4); } catch (e) { a.volume = 0.7; }
  a.play().catch(() => {});
};
M.level = (k, sec = 0.6) => { const g = M.track && M.track._g; if (g) { const t = M.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime((M.TGAIN[M.trackName] || 1.6) * k, t, sec / 3); } };   // the song goes down a little under dialogue
M.playing = () => !!(M.track && !M.track.paused && M.ctx && M.ctx.state === 'running');
M.play = (name, I = 0.4) => {
  if (!M.ctx) return;
  if (M.TRACKS[name]) { M.style = null; M.I = I; M.playTrack(name); return; }
  M.stopTrack(); const st = STYLES[name]; if (!st) return;
  if (M.style !== st) { M.style = st; M.step = 0; M.nextT = M.ctx.currentTime + 0.1; }
  M.I = I;
  if (!M.timer) M.timer = setInterval(M.tick, 25);
};
M.stop = () => { M.style = null; M.stopTrack(); };
M.tick = () => {
  const s = M.style; if (!s || !M.ctx) return;
  if (!M.musicOn || M.muted) { M.nextT = M.ctx.currentTime + 0.05; return; } // music switched off: nothing is scheduled
  const dur = 60 / s.bpm / s.spb;
  if (M.nextT < M.ctx.currentTime - 0.2) M.nextT = M.ctx.currentTime + 0.05;
  while (M.nextT < M.ctx.currentTime + 0.15) {
    const sw = s.swing ? (M.step % 2 ? -s.swing : s.swing) * dur : 0;
    s.fn(M.step, M.nextT + sw, M.I, dur);
    M.nextT += dur; M.step++;
  }
};
// ---------- routing helpers
const hum = () => (Math.random() - 0.5) * 0.012;
function route(node, pan = 0, rev = 0.15) {
  const ctx = M.ctx; const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p); p.connect(M.mus);
  if (rev > 0) { const s = ctx.createGain(); s.gain.value = rev; p.connect(s); s.connect(M.rev); }
}
function envG(t, a, hold, rel, v) { const g = M.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); return g; }
// ---------- Karplus-Strong plucked string buffers
const ksCache = new Map();
function ksBuffer(freq, dur, bright, damp) {
  const key = (freq * 10 | 0) + '|' + dur + '|' + bright + '|' + damp; if (ksCache.has(key)) return ksCache.get(key);
  const sr = M.ctx.sampleRate, n = sr * dur | 0, N = Math.max(2, Math.round(sr / freq));
  const buf = M.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), ring = new Float32Array(N);
  let lp = 0; for (let i = 0; i < N; i++) { const x = Math.random() * 2 - 1; lp += (x - lp) * (0.15 + bright * 0.85); ring[i] = lp; }
  let idx = 0; for (let i = 0; i < n; i++) { const cur = ring[idx], nx = ring[(idx + 1) % N]; ring[idx] = damp * 0.5 * (cur + nx); d[i] = cur; idx = (idx + 1) % N; }
  let mx = 0; for (let i = 0; i < Math.min(n, N * 3); i++) mx = Math.max(mx, Math.abs(d[i])); const k = mx > 0 ? 0.9 / mx : 1; for (let i = 0; i < n; i++) d[i] *= k;
  ksCache.set(key, buf); return buf;
}
const V = {};
V.pluck = (t, m, v = 0.15, o = {}) => {
  const ctx = M.ctx, f = mf(m); const src = ctx.createBufferSource(); src.buffer = ksBuffer(f, o.dur || 1.4, o.bright ?? 0.6, o.damp ?? (0.996 + Math.min(0.003, 40 / f / 100)));
  const g = ctx.createGain(); g.gain.setValueAtTime(v, t); if (o.mute) g.gain.setTargetAtTime(0.0001, t + o.mute, 0.03);
  let node = src; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; src.connect(fl); node = fl; }
  node.connect(g); route(g, o.pan || 0, o.rev ?? 0.18); src.start(t); src.stop(t + (o.dur || 1.4));
};
V.strum = (t, notes, v = 0.1, gap = 0.012, up = false, o = {}) => { const ns = up ? notes.slice().reverse() : notes; ns.forEach((m, i) => V.pluck(t + i * gap + hum() * 0.3, m, v * (0.85 + Math.random() * 0.3), o)); };
V.bow = (t, m, dur, v = 0.06, o = {}) => {
  const ctx = M.ctx, f = mf(m);
  const g = envG(t, o.att ?? 0.08, Math.max(0, dur - (o.att ?? 0.08)), o.rel ?? 0.25, v);
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.bright || 2600; fl.Q.value = 0.8;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = o.vibRate || 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib ?? 9, t + Math.min(0.35, dur * 0.6)); lfo.connect(lg);
  for (const dt of (o.det || [-5, 5])) {
    const os = ctx.createOscillator(); os.type = 'sawtooth'; os.detune.value = dt;
    if (o.from) { os.frequency.setValueAtTime(mf(o.from), t); os.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.08)); } else os.frequency.value = f;
    lg.connect(os.detune); os.connect(fl); os.start(t); os.stop(t + dur + (o.rel ?? 0.25) + 0.05);
  }
  lfo.start(t); lfo.stop(t + dur + 0.4); fl.connect(g); route(g, o.pan || 0, o.rev ?? 0.3);
};
V.reed = (t, m, dur, v = 0.05, o = {}) => {
  const ctx = M.ctx, f = mf(m);
  const g = envG(t, o.att ?? 0.025, Math.max(0, dur - 0.03), o.rel ?? 0.08, v);
  if (o.swell) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + o.swell); g.gain.setValueAtTime(v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1); }
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.dark ? 1500 : 2600; fl.Q.value = 1.2;
  const trem = ctx.createGain(); trem.gain.value = 1; if (o.trem) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.trem; lg.gain.value = 0.18; l.connect(lg); lg.connect(trem.gain); l.start(t); l.stop(t + dur + 0.2); }
  for (const dt of (o.det || [0])) { for (const type of ['square', 'sawtooth']) { const os = ctx.createOscillator(); os.type = type; os.frequency.value = f; os.detune.value = dt; const og = ctx.createGain(); og.gain.value = type === 'square' ? 0.55 : 0.45; os.connect(og); og.connect(fl); os.start(t); os.stop(t + dur + 0.15); } }
  fl.connect(trem); trem.connect(g); route(g, o.pan || 0, o.rev ?? 0.2);
};
V.brass = (t, m, dur, v = 0.06, o = {}) => {
  const ctx = M.ctx, f = mf(m);
  const g = envG(t, 0.04, Math.max(0, dur - 0.04), o.rel ?? 0.12, v);
  const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(350, t); fl.frequency.exponentialRampToValueAtTime(o.bright || 2600, t + 0.06); fl.frequency.exponentialRampToValueAtTime((o.bright || 2600) * 0.6, t + dur);
  for (const dt of [-4, 4]) { const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt; os.connect(fl); os.start(t); os.stop(t + dur + 0.2); }
  fl.connect(g); route(g, o.pan || 0, o.rev ?? 0.22);
};
V.flute = (t, m, dur, v = 0.05, o = {}) => {
  const ctx = M.ctx, f = mf(m);
  const g = envG(t, 0.03, Math.max(0, dur - 0.03), 0.1, v);
  const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2; const g2 = ctx.createGain(); g2.gain.value = 0.15; o2.connect(g2); g2.connect(g);
  const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.value = 6; l.connect(lg); lg.connect(os.detune); lg.connect(o2.detune);
  os.connect(g); os.start(t); o2.start(t); l.start(t); os.stop(t + dur + 0.15); o2.stop(t + dur + 0.15); l.stop(t + dur + 0.15);
  const n = ctx.createBufferSource(); n.buffer = M.noise; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 4; const ng = envG(t, 0.01, 0.02, 0.06, v * 0.25); n.connect(nf); nf.connect(ng); route(ng, o.pan || 0, 0.2); n.start(t); n.stop(t + 0.2);
  route(g, o.pan || 0, o.rev ?? 0.3);
};
V.steel = (t, m, dur, v = 0.05, from) => {
  const ctx = M.ctx, f = mf(m);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
  for (const [type, k] of [['sine', 1], ['triangle', 0.35]]) { const os = ctx.createOscillator(); os.type = type; if (from) { os.frequency.setValueAtTime(mf(from), t); os.frequency.exponentialRampToValueAtTime(f, t + 0.18); } else os.frequency.value = f;
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = 7; l.connect(lg); lg.connect(os.detune); l.start(t); l.stop(t + dur + 0.4);
    const og = ctx.createGain(); og.gain.value = k; os.connect(og); og.connect(g); os.start(t); os.stop(t + dur + 0.4); }
  route(g, 0.35, 0.35);
};
V.bass = (t, m, v = 0.3, o = {}) => { V.pluck(t, m, v, {dur:o.dur || 1.1, bright:0.25, damp:0.998, lp:900, pan:0, rev:0.05, mute:o.mute}); const ctx = M.ctx; const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = mf(m); const g = envG(t, 0.01, 0.05, (o.dur || 0.6) * 0.6, v * 0.5); os.connect(g); route(g, 0, 0); os.start(t); os.stop(t + (o.dur || 0.6) + 0.1); };
V.piano = (t, m, v = 0.08, o = {}) => { V.pluck(t, m, v, {dur:o.dur || 1.6, bright:0.92, damp:0.9975, pan:o.pan || 0, rev:0.2}); if (o.honky) V.pluck(t + 0.004, m + 0.12, v * 0.6, {dur:1.2, bright:0.9, damp:0.997, pan:-(o.pan || 0), rev:0.15}); };
V.bell = (t, m, dur = 1.5, v = 0.05, pan = 0) => {
  const ctx = M.ctx, f = mf(m); const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
  car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2, t); mg.gain.exponentialRampToValueAtTime(1, t + dur);
  mod.connect(mg); mg.connect(car.frequency); const g = envG(t, 0.003, 0.01, dur, v); car.connect(g); route(g, pan, 0.4);
  car.start(t); mod.start(t); car.stop(t + dur + 0.1); mod.stop(t + dur + 0.1);
};
// carnival choir ("ahh" formants on detuned saws) — ala de canto
V.choir = (t, m, dur, v = 0.03, o = {}) => {
  const ctx = M.ctx, f = mf(m); const g = envG(t, o.att ?? 0.06, Math.max(0, dur - 0.06), o.rel ?? 0.18, v);
  const mix = ctx.createGain(); mix.gain.value = 1;
  const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = 14; l.connect(lg);
  for (const dt of (o.det || [-11, -4, 4, 11])) { const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.detune.value = dt + (Math.random() - 0.5) * 6; lg.connect(os.detune); os.connect(mix); os.start(t); os.stop(t + dur + 0.3); }
  l.start(t); l.stop(t + dur + 0.3);
  for (const [fr, q, k] of (o.vowel || [[780, 6, 1], [1180, 7, 0.55], [2800, 9, 0.18]])) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; const kg = ctx.createGain(); kg.gain.value = k; mix.connect(bp); bp.connect(kg); kg.connect(g); }
  route(g, o.pan || 0, o.rev ?? 0.35);
};
// pizzicato strings
V.pizz = (t, m, v = 0.06, pan = 0) => V.pluck(t, m, v, {dur:0.5, bright:0.35, damp:0.993, pan, rev:0.3});
function nz(t, d, v, type, f, q = 0.8, pan = 0, rev = 0.08, att = 0.002) {
  const ctx = M.ctx; const s = ctx.createBufferSource(); s.buffer = M.noise; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = envG(t, att, 0, d, v); s.connect(fl); fl.connect(g); route(g, pan, rev); s.start(t, Math.random() * 0.5); s.stop(t + d + att + 0.05);
}
function tone(t, f0, f1, d, v, type = 'sine', pan = 0, rev = 0.06) {
  const ctx = M.ctx; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6);
  const g = envG(t, 0.002, 0, d, v); o.connect(g); route(g, pan, rev); o.start(t); o.stop(t + d + 0.05);
}
const P = {
  kick:(t, v = 0.5) => tone(t, 130, 42, 0.32, v),
  snare:(t, v = 0.2, pan = 0) => { nz(t, 0.14, v, 'bandpass', 2400, 0.7, pan, 0.12); tone(t, 210, 160, 0.08, v * 0.5, 'triangle', pan); },
  brush:(t, v = 0.06, pan = 0) => nz(t, 0.18, v, 'bandpass', 4200, 0.5, pan, 0.08, 0.04),
  hat:(t, v = 0.05, pan = 0.2, open) => nz(t, open ? 0.25 : 0.04, v, 'highpass', 8500, 0.7, pan, 0.05),
  shaker:(t, v = 0.05, pan = -0.3) => nz(t, 0.07, v, 'bandpass', 6800, 1.5, pan, 0.05, 0.012),
  surdo:(t, f = 55, v = 0.5, mute) => { tone(t, f * 1.8, f, mute ? 0.18 : 0.75, v, 'sine', 0, 0.1); nz(t, 0.05, v * 0.25, 'lowpass', 400, 1, 0, 0.05); },
  caixa:(t, v = 0.08, pan = 0.25) => { nz(t, 0.06, v, 'bandpass', 3200, 0.9, pan, 0.08); nz(t, 0.09, v * 0.6, 'highpass', 6000, 0.7, pan, 0.05); },
  tamb:(t, v = 0.12, pan = 0.4) => { tone(t, 1150, 900, 0.06, v * 0.5, 'square', pan, 0.1); nz(t, 0.03, v * 0.45, 'highpass', 4000, 1, pan); },
  agogo:(t, hi, v = 0.07, pan = -0.45) => { const f = hi ? 1180 : 860; tone(t, f, null, 0.35, v, 'sine', pan, 0.25); tone(t, f * 2.7, null, 0.12, v * 0.35, 'sine', pan, 0.2); },
  cuica:(t, up, v = 0.09, pan = 0.5) => { const ctx = M.ctx; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(up ? 420 : 900, t); o.frequency.exponentialRampToValueAtTime(up ? 900 : 380, t + 0.18); const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 2; const g = envG(t, 0.02, 0.08, 0.12, v); o.connect(fl); fl.connect(g); route(g, pan, 0.2); o.start(t); o.stop(t + 0.3); },
  pandeiro:(t, slap, v = 0.06, pan = -0.2) => { nz(t, 0.08, v, 'highpass', 7000, 0.6, pan); if (slap) tone(t, 220, 120, 0.12, v * 1.2, 'sine', pan); },
  repique:(t, v = 0.12, pan = -0.3) => { tone(t, 500, 380, 0.08, v, 'triangle', pan, 0.1); nz(t, 0.05, v * 0.4, 'bandpass', 2500, 1, pan); },
  whistle:(t, d = 0.15, v = 0.06) => { const ctx = M.ctx; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 2900; const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 48; lg.gain.value = 120; l.connect(lg); lg.connect(o.frequency); const g = envG(t, 0.01, d, 0.03, v); o.connect(g); route(g, 0, 0.2); o.start(t); l.start(t); o.stop(t + d + 0.1); l.stop(t + d + 0.1); },
  clap:(t, v = 0.12, pan = 0, sorda) => { for (let i = 0; i < 3; i++) nz(t + i * 0.009, 0.05, v * (i === 2 ? 1 : 0.6), 'bandpass', sorda ? 900 : 1700, 0.9, pan + (Math.random() - 0.5) * 0.3, 0.15); },
  castanet:(t, v = 0.08, pan = 0.35) => { nz(t, 0.025, v, 'bandpass', 3000, 3, pan, 0.12); tone(t, 2200, null, 0.02, v * 0.4, 'square', pan); },
  cajon:(t, v = 0.3, slap) => { if (slap) nz(t, 0.08, v * 0.6, 'bandpass', 1800, 0.9, 0, 0.1); else tone(t, 120, 70, 0.18, v); },
  timpani:(t, m, v = 0.25) => { tone(t, mf(m) * 1.05, mf(m), 1.4, v, 'sine', 0, 0.35); nz(t, 0.08, v * 0.25, 'lowpass', 300, 1, 0, 0.3); },
  crash:(t, v = 0.06) => nz(t, 1.4, v, 'highpass', 5000, 0.5, 0.3, 0.3),
  chicharra:(t, v = 0.05) => { nz(t, 0.09, v, 'bandpass', 3800, 6, 0.4, 0.1); },
};
// ---------- helpers for scores
function seq(arr) { const map = {}; let s = 0; for (const [m, l] of arr) { if (m) map[s] = [m, l]; s += l; } return {map, len:s}; }
const pat = (s, i) => s[i % s.length];
// ---------- STYLES
const SAMBA_CH = [[67, 71, 74, 76], [64, 68, 71, 74], [67, 69, 72, 76], [66, 69, 72, 74], [66, 67, 71, 74], [67, 69, 72, 76], [67, 69, 72, 74], [67, 71, 74, 76]];
const SAMBA_B = [43, 40, 45, 38, 43, 48, 45, 43];
const SAMBA_M = seq([[74,2],[76,2],[79,4],[76,2],[74,2],[71,4], [0,2],[71,2],[74,2],[76,2],[77,3],[76,1],[74,4], [72,2],[74,2],[76,4],[72,2],[69,2],[67,4], [0,2],[66,2],[69,2],[72,2],[74,4],[72,2],[69,2],
  [71,2],[74,2],[78,4],[79,2],[78,2],[74,4], [0,2],[76,2],[79,2],[81,2],[79,3],[76,1],[72,4], [72,2],[76,2],[74,2],[72,2],[69,2],[72,2],[66,4], [67,6],[0,2],[71,2],[74,2],[79,4]]);
// ---- Rio: original samba-enredo (parade samba) — sweeping major melody, secondary dominants, ala de canto
const SE_CH = {C:[64, 67, 72, 76], A7:[64, 67, 69, 73], Dm:[65, 69, 74, 77], G7:[65, 67, 71, 74], C7:[64, 67, 70, 72], F:[65, 69, 72, 77], Fm6:[65, 68, 72, 74], Em7:[64, 67, 71, 74], Dm7:[65, 69, 72, 74], D7:[66, 69, 72, 74]};
const SE_B = {C:36, A7:33, Dm:38, G7:43, C7:36, F:41, Fm6:41, Em7:40, Dm7:38, D7:38};
const SE_BARS = ['C', 'A7', 'Dm', 'G7', 'C', 'C7', 'F', 'Fm6', 'Em7', 'A7', 'Dm7', 'G7', 'C', 'A7', 'D7', 'G7'];
const SE_M = seq([[0,4],[67,2],[69,2],[72,4],[74,2],[76,2], [76,6],[73,2],[76,2],[79,4],[77,2], [77,8],[76,2],[74,2],[72,2],[74,2], [71,6],[67,2],[71,2],[74,2],[77,4],
  [76,8],[0,2],[72,2],[74,2],[76,2], [79,6],[76,2],[79,2],[82,4],[79,2], [81,8],[79,2],[77,2],[76,2],[77,2], [80,6],[77,2],[74,4],[72,4],
  [71,4],[74,2],[76,2],[79,6],[76,2], [73,4],[76,2],[79,2],[81,6],[79,2], [77,8],[74,2],[77,2],[81,4], [79,6],[77,2],[76,2],[74,2],[71,4],
  [72,4],[76,2],[79,2],[84,6],[83,2], [81,4],[79,2],[76,2],[73,6],[76,2], [74,4],[78,2],[81,2],[84,4],[81,4], [79,4],[77,2],[74,2],[71,4],[0,4]]);
// ---- Paris: original chanson for solo violin & string orchestra (+ brass band joining)
const VN_CH = {Dm:[50, 57, 62, 65], Gm:[43, 55, 58, 62], A7:[45, 55, 61, 64], Bb:[46, 53, 58, 62], F:[41, 53, 57, 60], C7:[48, 55, 58, 64], D7:[50, 54, 57, 60]};
const VN_BARS = ['Dm', 'Dm', 'Gm', 'A7', 'Dm', 'Bb', 'Gm', 'A7', 'F', 'C7', 'F', 'D7', 'Gm', 'A7', 'Dm', 'A7'];
const VN_M = seq([[69,3],[70,1],[69,2],[65,2], [62,2],[65,2],[69,2],[74,2], [74,3],[72,1],[70,2],[67,2], [69,4],[73,2],[76,2], [77,3],[76,1],[74,2],[69,2], [70,2],[74,2],[77,2],[74,2], [72,3],[70,1],[69,2],[67,2], [69,6],[0,2],
  [72,3],[74,1],[72,2],[69,2], [70,2],[72,2],[76,2],[79,2], [77,4],[76,2],[72,2], [74,3],[78,1],[81,2],[78,2], [79,3],[77,1],[74,2],[70,2], [73,2],[76,2],[79,2],[76,2], [74,4],[77,2],[73,2], [74,6],[0,2]]);
// ---- Délhi: Hindustani — tanpura drone, tabla teentaal (16 beats), sitar melody in raag Yaman, harmonium
const YAMAN = [62, 64, 66, 69, 71, 73, 74]; // D Yaman: Sa Re Ga Ma# Pa... (tonic D)
const HI_M = seq([[69,2],[71,2],[73,4],[74,2],[73,1],[71,1],[69,4], [66,2],[69,2],[71,4],[69,2],[66,2],[64,4], [62,2],[64,2],[66,2],[69,2],[71,4],[73,2],[71,2], [69,8],[0,4],[66,2],[69,2],
  [74,4],[76,2],[74,2],[73,4],[71,4], [69,2],[71,2],[73,2],[74,2],[76,6],[74,2], [73,2],[71,2],[69,2],[66,2],[64,4],[66,4], [62,12],[0,4]]);
const TABLA = ['dha','dhin','dhin','dha','dha','dhin','dhin','dha','dha','tin','tin','ta','ta','dhin','dhin','dha'];
// ---- Amazonas: boi-bumbá toada (Parintins) — marujada percussion, palminhas, charcheta, toada melody in major with choir
const BOI_CH = {G:[55, 59, 62, 67], D:[54, 57, 62, 66], Em:[55, 59, 64, 67], C:[55, 60, 64, 67]}, BOI_B = {G:43, D:38, Em:40, C:36};
const BOI_BARS = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'];
const BOI_M = seq([[71,2],[74,2],[76,4],[74,2],[71,2], [69,4],[66,2],[69,2],[74,4], [71,2],[71,2],[74,2],[76,2],[79,4], [76,4],[74,2],[72,2],[71,4],
  [74,2],[76,2],[79,4],[76,2],[74,2], [73,4],[74,2],[76,2],[78,4], [79,2],[76,2],[74,2],[72,2],[71,4], [69,4],[66,4],[67,8]]);
// ---- Pequim: pentatonic (gong mode on D) — guzheng arpeggios & glissandi, erhu with portamento, dizi, woodblock, small gong
const GZ = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const GZ_M = seq([[74,4],[76,2],[78,2],[81,6],[78,2], [76,4],[74,2],[71,2],[69,8], [71,2],[74,2],[76,4],[74,2],[71,2],[69,4], [66,4],[69,2],[71,2],[74,8],
  [81,4],[83,2],[81,2],[78,4],[76,4], [74,2],[76,2],[78,2],[81,2],[78,8], [76,4],[74,2],[71,2],[69,4],[66,4], [62,12],[0,4]]);
const GZ_B = [50, 50, 47, 45, 50, 54, 47, 50];
const TX_CH = {G:[55, 59, 62, 67], C:[55, 60, 64, 67], D7:[54, 57, 60, 62]}, TX_B = {G:[43, 50], C:[48, 43], D7:[50, 45]};
const TX_BARS = ['G', 'G', 'C', 'C', 'G', 'G', 'D7', 'D7', 'G', 'G', 'C', 'C', 'G', 'D7', 'G', 'G'];
const TX_M = seq([[74,2],[71,1],[74,1],[76,2],[74,2], [71,2],[67,2],[69,1],[71,1],[74,2], [76,2],[72,1],[76,1],[79,2],[76,2], [72,4],[0,2],[70,1],[71,1],
  [74,2],[71,1],[74,1],[79,2],[78,1],[76,1], [74,4],[71,2],[69,2], [66,2],[69,1],[72,1],[74,2],[72,2], [69,4],[0,2],[70,1],[71,1],
  [74,2],[71,1],[74,1],[76,2],[74,2], [71,2],[67,2],[71,1],[74,1],[79,2], [79,2],[76,1],[72,1],[76,2],[79,2], [81,4],[79,2],[76,2],
  [74,2],[79,2],[78,1],[76,1],[74,2], [72,2],[69,1],[66,1],[69,2],[72,2], [71,4],[67,2],[0,2], [67,4],[0,4]]);
const SEV_CH = {Am:[45, 52, 57, 60, 64], G:[43, 47, 50, 55, 59], F:[41, 48, 53, 57, 60], E:[40, 47, 52, 56, 59, 64], C:[48, 52, 55, 60, 64], G7:[43, 47, 50, 53, 59], E7:[40, 47, 50, 56, 59, 64]};
const SEV_BARS = ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E', 'C', 'G7', 'C', 'G7', 'F', 'E7', 'Am', 'E7'];
const SEV_M = seq([[76,2],[77,1],[76,1],[74,1],[72,1], [74,3],[71,1],[72,1],[74,1], [72,2],[71,1],[69,1],[71,1],[72,1], [71,4],[68,2], [69,1],[71,1],[72,1],[74,1],[76,2], [77,1],[76,1],[74,2],[71,2], [72,1],[71,1],[69,2],[68,2], [64,6],
  [72,2],[76,2],[79,2], [77,2],[76,1],[74,1],[71,2], [72,2],[76,1],[79,1],[84,2], [83,2],[81,1],[79,1],[77,2], [76,2],[77,1],[76,1],[74,2], [74,1],[72,1],[71,2],[68,2], [69,4],[72,2], [71,2],[68,2],[64,2]]);
const MUS_CH = {Am:[57, 60, 64], E7:[56, 59, 62, 64], Dm:[57, 62, 65]}, MUS_B = {Am:[45, 40], E7:[40, 47], Dm:[50, 45]};
const MUS_BARS = ['Am', 'Am', 'E7', 'E7', 'E7', 'E7', 'Am', 'Am', 'Dm', 'Dm', 'Am', 'Am', 'E7', 'E7', 'Am', 'E7'];
const MUS_M = seq([[76,2],[75,1],[76,1],[81,2], [79,2],[77,2],[76,2], [74,2],[73,1],[74,1],[80,2], [77,2],[76,2],[74,2], [71,2],[74,2],[77,2], [80,4],[83,2], [81,2],[80,1],[81,1],[76,2], [72,4],[0,2],
  [74,2],[77,2],[81,2], [84,2],[81,2],[77,2], [76,2],[81,2],[84,2], [83,2],[81,2],[76,2], [77,2],[76,1],[74,1],[71,2], [74,2],[80,2],[83,2], [81,6], [0,2],[76,2],[80,2]]);
const HARM_MIN = [57, 59, 60, 62, 64, 65, 68]; // A harmonic minor degrees
const third = m => { const pc = ((m - 57) % 12 + 12) % 12; const deg = [0, 2, 3, 5, 7, 8, 11]; let i = deg.indexOf(pc); if (i < 0) return m - 3; const j = (i + 5) % 7; let d = deg[j] - deg[i]; if (d > 0) d -= 12; return m + d; };
const TG_CH = {Dm:[57, 62, 65], A7:[57, 61, 64, 67], Gm:[55, 58, 62], Bb:[58, 62, 65]}, TG_B = {Dm:38, A7:33, Gm:43, Bb:46};
const TG_BARS = ['Dm', 'Dm', 'A7', 'A7', 'A7', 'A7', 'Dm', 'Dm', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'A7', 'Dm', 'Dm'];
const TG_M = seq([[74,2],[73,1],[74,1],[77,3],[76,1], [74,4],[69,4], [73,2],[74,1],[76,1],[79,3],[77,1], [76,4],[73,4], [76,2],[77,1],[79,1],[81,2],[79,2], [77,2],[76,2],[73,2],[69,2], [74,3],[76,1],[77,2],[74,2], [69,8],
  [70,2],[74,2],[79,3],[77,1], [74,4],[70,4], [69,2],[74,2],[77,3],[76,1], [74,4],[77,2],[81,2], [82,3],[81,1],[79,2],[77,2], [76,2],[73,2],[76,2],[79,2], [77,2],[76,1],[74,1],[73,2],[76,2], [74,6],[0,2]]);
const OR_CH = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62], [40, 55, 60, 64], [41, 53, 57, 65], [43, 53, 59, 62], [36, 55, 60, 64]];
const OR_M = seq([[67,8],[72,8], [76,12],[74,4], [72,8],[77,8], [74,16], [76,8],[79,8], [81,12],[79,4], [77,8],[74,8], [72,16]]);
const STYLES = {
  news:{bpm:120, spb:4, fn(s, t, I) {
    const p = s % 16, bar = (s / 16 | 0) % 4; const ch = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]][bar];
    if (p === 0 || p === 6 || p === 8) P.kick(t, 0.38); if (p === 4 || p === 12) P.snare(t, 0.12);
    P.hat(t, p % 2 ? 0.03 : 0.045);
    if (p === 0) { P.timpani(t, ch[0] - 12, 0.18); V.bow(t, ch[1], 1.9, 0.018, {att:0.4, det:[-8, 8], bright:1800}); V.bow(t, ch[2], 1.9, 0.018, {att:0.4, det:[-6, 6], bright:1800}); }
    V.bass(t, [38, 38, 50, 38, 38, 50, 38, 48][p % 8] - 12 + (ch[0] - 50), 0.12, {dur:0.25});
    if (p === 0 || p === 10) ch.forEach(n => V.brass(t, n + 12, 0.28, 0.022, {bright:2200}));
    if (p % 4 === 2) V.bell(t, ch[(s / 4 | 0) % 4] + 24, 0.4, 0.012);
  }},
  sambaEnredo:{bpm:134, spb:4, fn(s, t, I, dur) {
    const p = s % 16, bi = (s / 16 | 0) % 16, c = SE_BARS[bi], ch = SE_CH[c], b = SE_B[c], cyc = (s / 256 | 0);
    const brk = bi === 15 && p >= 8 && cyc % 2 === 1; // paradinha: the bateria stops, repinique calls
    if (!brk) {
      if (p === 4 || p === 12) P.surdo(t, 50, 0.5); if (p === 0 || p === 8) P.surdo(t, 66, 0.3, true);
      if ('..x..x.x..x..x.x'[p] === 'x') P.surdo(t, 84, 0.15, true);
      P.caixa(t + hum(), 'X.xxX.xx.xX.xxX.'[p] === 'X' ? 0.09 : 0.035);
      if ('x.x.xx.x.x.xx.x.'[p] === 'x') P.tamb(t + hum(), 0.12);
      P.shaker(t + hum(), p % 4 === 0 ? 0.06 : 0.03, 0.15); P.shaker(t + hum() + 0.003, p % 4 === 2 ? 0.05 : 0.025, -0.35);
      const ag = 'H..LH.L.H..LH.L.'[p]; if (ag !== '.') P.agogo(t, ag === 'H', 0.05);
      if ((p === 3 || p === 11) && I > 0.25) P.cuica(t, p === 3, 0.06);
      if (p % 4 === 3) P.repique(t, 0.06);
    } else if (p % 2 === 0 || p === 13) P.repique(t, 0.14 + (p - 8) * 0.01);
    if (bi === 0 && p === 0 && cyc > 0) { P.crash(t, 0.04); [0, 0.15, 0.3].forEach(d => P.whistle(t + d, 0.08, 0.045)); }
    // cavaquinho in a parade-samba ostinato + 7-string guitar baixarias
    if ('x.xx.x.xx.xx.x.x'[p] === 'x') V.strum(t, ch.map(n => n + 12), 0.042, 0.006, p % 2 === 1, {dur:0.3, bright:0.92, mute:0.1, pan:0.32});
    if (p === 0) V.bass(t, b, 0.3); if (p === 6) V.bass(t, b + 7, 0.17, {dur:0.35}); if (p === 8) V.bass(t, b + 12, 0.2, {dur:0.35}); if (p === 12) V.bass(t, b + 7, 0.17, {dur:0.3});
    if (p >= 12 && p % 2 === 0) { const nb = SE_B[SE_BARS[(bi + 1) % 16]]; const walk = [nb - 3, nb - 1]; V.pluck(t, walk[(p - 12) / 2] + 12, 0.11, {bright:0.45, dur:0.5, pan:-0.25}); }
    // melody: flute + ala de canto (choir); the whole school sings the chorus (second half)
    const e = SE_M.map[s % SE_M.len];
    if (e) {
      const d = e[1] * dur * 0.95;
      if (I > 0.2) V.flute(t, e[0] + 12, d, 0.035 + I * 0.02, {pan:-0.15});
      if (I > 0.35) V.choir(t, e[0], d, 0.022 + I * 0.012, {pan:-0.05});
      if (I > 0.55 && bi >= 8) V.choir(t, e[0] - (e[0] % 12 === 4 || e[0] % 12 === 11 ? 3 : 4), d, 0.016, {pan:0.25});
    }
    if (I > 0.6 && p === 0 && bi % 2 === 1) V.brass(t, ch[0] - 12, dur * 6, 0.02, {bright:1300, pan:0.4});
  }},
  violon:{bpm:104, spb:2, fn(s, t, I, dur) {
    const p = s % 8, bi = (s / 8 | 0) % 16, c = VN_BARS[bi], ch = VN_CH[c];
    // string orchestra: sustained pads + pizzicato bass + harp-like arpeggio
    if (p === 0) ch.forEach((n, k) => V.bow(t, n + (k ? 12 : 0), dur * 7.6, 0.012 + I * 0.004, {att:0.25, rel:0.5, det:[-7, 0, 7], bright:1500, vib:5, pan:(k - 1.5) * 0.35, rev:0.45}));
    if (p === 0 || p === 4) V.pizz(t, ch[0] - 12 + (p === 4 ? 7 : 0), 0.14, -0.1);
    if (p % 2 === 1) V.pizz(t, ch[(p >> 1) % 4] + 12, 0.04, 0.4);
    // solo violin (expressive portamento and vibrato)
    const e = VN_M.map[s % VN_M.len];
    if (e) V.bow(t, e[0] + 12, e[1] * dur * 0.97, 0.05 + I * 0.012, {from:e[1] >= 3 ? e[0] + 10 : null, glide:0.09, vib:18, vibRate:6.2, bright:4200, att:0.07, pan:-0.12, rev:0.38, det:[-3, 3]});
    // the brass band of converted protesters joins as it grows
    if (I > 0.3 && e) V.brass(t, e[0] - 12, e[1] * dur * 0.9, 0.018 * Math.min(1, I * 1.3), {bright:1600, pan:0.35});
    if (I > 0.45) { if (p === 2 || p === 6) P.snare(t, 0.05 * I, -0.2); if (p === 0 || p === 4) P.kick(t, 0.22 * I); }
    if (I > 0.7 && p === 0) { ch.forEach(n => V.brass(t, n + 12, dur * 1.6, 0.012, {bright:2200, pan:0.5})); if (bi % 4 === 0) P.crash(t, 0.03); }
  }},
  hindustani:{bpm:96, spb:4, fn(s, t, I, dur) {
    const p = s % 16, cyc = (s / 16 | 0);
    if (p === 0) { [50, 57, 62, 50].forEach((n, k) => V.pluck(t + k * dur * 3.6, n, 0.06, {dur:3, bright:0.7, damp:0.9993, pan:-0.3, rev:0.4})); V.reed(t, 50, dur * 15.5, 0.012, {det:[-6, 6], dark:true, pan:0.1}); V.reed(t, 57, dur * 15.5, 0.008, {det:[-5, 5], dark:true, pan:0.1}); }
    // tabla: bayan (bass, with pitch bend) + dayan (ringing treble)
    const bol = TABLA[p];
    if (bol === 'dha' || bol === 'dhin') { tone(t, 95, 70, 0.4, 0.22, 'sine', -0.1, 0.12); }
    if (bol !== 'dha' || p % 4 === 0) tone(t, bol === 'tin' || bol === 'ta' ? 520 : 470, null, bol === 'dhin' || bol === 'tin' ? 0.45 : 0.12, 0.06, 'sine', 0.2, 0.15);
    if (bol === 'dha' || bol === 'ta') nz(t, 0.03, 0.04, 'bandpass', 3200, 2, 0.2);
    if (p % 2 === 1 && I > 0.4) tone(t, 470, null, 0.08, 0.025, 'sine', 0.2, 0.1);
    if (p === 15 && cyc % 4 === 3) for (let k = 0; k < 4; k++) tone(t + k * dur / 4, 480, null, 0.06, 0.04, 'sine', 0.2); // tihai-like flourish
    // sitar: bright pluck with meend (glide) and jawari buzz
    const e = HI_M.map[s % HI_M.len];
    if (e && I > 0.2) { V.pluck(t, e[0], 0.11 + I * 0.03, {dur:1.4, bright:0.95, damp:0.9975, pan:-0.15, rev:0.3}); if (e[1] >= 4) V.pluck(t + dur * 1.5, e[0] + (e[0] % 2 ? 1 : 2), 0.05, {dur:0.9, bright:0.95, pan:-0.15}); if (e[1] >= 2) nz(t, 0.05, 0.015, 'bandpass', 5000, 6, -0.15); }
    if (I > 0.55 && e) V.reed(t, e[0] - 12, e[1] * dur * 0.95, 0.012, {det:[-8, 0, 8], pan:0.25});
    if (I > 0.7 && p % 4 === 0) P.shaker(t, 0.03, 0.4);
  }},
  boi:{bpm:132, spb:4, fn(s, t, I, dur) {
    const p = s % 16, bi = (s / 16 | 0) % 8, c = BOI_BARS[bi], ch = BOI_CH[c], b = BOI_B[c];
    // marujada: big bass drums on the beats, caixinhas rolling, palminhas (wooden clappers) and charcheta shakers
    if (p % 4 === 0) P.surdo(t, p % 8 ? 62 : 48, p % 8 ? 0.3 : 0.5);
    if (p % 4 === 2) P.surdo(t, 70, 0.14, true);
    P.caixa(t + hum(), p % 2 ? 0.035 : 0.06, -0.25);
    if ('..x...x...x...x.'[p] === 'x' || (I > 0.4 && 'x.x.x.x.x.x.x.x.'[p] === 'x' && p % 4 === 2)) P.clap(t + hum(), 0.09, 0.3);
    P.shaker(t + hum(), p % 4 === 2 ? 0.05 : 0.025, 0.35);
    if (p === 6 || p === 14) P.repique(t, 0.07, -0.4);
    // guitar/keys harmony and bass
    if (p % 4 === 2) V.strum(t, ch.map(n => n + 12), 0.045, 0.008, false, {dur:0.4, bright:0.8, mute:0.15, pan:0.3});
    if (p === 0) V.bass(t, b, 0.3); if (p === 8) V.bass(t, b + 7, 0.22); if (p === 12) V.bass(t, b + 12, 0.16, {dur:0.3});
    // toada: lead voice + the whole galera singing
    const e = BOI_M.map[s % BOI_M.len];
    if (e) { const d = e[1] * dur * 0.95; if (I > 0.2) V.flute(t, e[0] + 12, d, 0.03 + I * 0.015, {pan:-0.1}); if (I > 0.3) V.choir(t, e[0], d, 0.02 + I * 0.012, {pan:0}); if (I > 0.6) V.choir(t, e[0] - 4, d, 0.012, {pan:0.3}); }
    if (I > 0.5 && p === 0 && bi % 2 === 0) V.brass(t, ch[0], dur * 6, 0.02, {bright:1400, pan:-0.35});
  }},
  guzheng:{bpm:88, spb:4, fn(s, t, I, dur) {
    const p = s % 16, bi = (s / 16 | 0) % 8, root = GZ_B[bi];
    // guzheng: rolling pentatonic arpeggios, glissando at phrase starts
    if (p === 0 && bi % 2 === 0) for (let k = 0; k < 7; k++) V.pluck(t + k * 0.035, GZ[k + 2], 0.04, {dur:1.5, bright:0.85, damp:0.998, pan:0.35, rev:0.35});
    if (p % 2 === 0) { const n = GZ[(p / 2 + bi) % 6]; V.pluck(t, n, 0.05, {dur:1.6, bright:0.8, damp:0.9982, pan:0.3, rev:0.3}); }
    if (p === 0 || p === 8) V.pluck(t, root - 12, 0.12, {dur:2.2, bright:0.5, damp:0.999, pan:0.2, rev:0.3});
    // erhu: bowed melody with sliding portamento and wide vibrato
    const e = GZ_M.map[s % GZ_M.len];
    if (e && I > 0.2) V.bow(t, e[0], e[1] * dur * 0.97, 0.04 + I * 0.015, {from:e[1] >= 4 ? e[0] - 2 : null, glide:0.14, vib:24, vibRate:5.4, bright:2600, att:0.08, pan:-0.2, det:[-3, 3], rev:0.4});
    if (e && I > 0.55) V.flute(t, e[0] + 12, e[1] * dur * 0.9, 0.018, {pan:0.1});
    // woodblock, small gong on phrase ends
    if (p % 4 === 0) tone(t, 900, null, 0.05, 0.05, 'sine', -0.3, 0.1); if (p === 14 && I > 0.4) tone(t, 1300, null, 0.04, 0.03, 'sine', -0.3);
    if (p === 0 && bi === 0) { tone(t, 180, 160, 2.5, 0.06, 'sine', 0, 0.5); nz(t, 1.5, 0.02, 'bandpass', 900, 3, 0, 0.5); }
  }},
  cancha:{bpm:126, spb:4, fn(s, t, I, dur) { // football terrace: bombo murguero + platillo + crowd chant (hinchada)
    const p = s % 16;
    if ('x..x..x.x..x..x.'[p] === 'x') P.surdo(t, 58, 0.45); if (p % 4 === 2) P.crash(t, 0.025); P.caixa(t, p % 2 ? 0.02 : 0.045, 0.2);
    const e = BOI_M.map[s % BOI_M.len]; if (e && I > 0.3) V.choir(t, e[0] - 5, e[1] * dur * 0.95, 0.03, {pan:0, vowel:[[700, 5, 1], [1100, 6, 0.6], [2600, 8, 0.2]]});
    if (p % 8 === 4 && I > 0.5) V.brass(t, 62, dur * 2, 0.02, {bright:1800});
  }},
  samba:{bpm:102, spb:4, fn(s, t, I) {
    const p = s % 16, bar = (s / 16 | 0) % 8, ch = SAMBA_CH[bar], b = SAMBA_B[bar];
    // batucada
    if (p === 4 || p === 12) P.surdo(t, 52, 0.5); if (p === 0 || p === 8) P.surdo(t, 70, 0.28, true);
    if (I > 0.3 && 'x..x..x....x..x.'[p] === 'x') P.surdo(t, 88, 0.16, true);
    P.caixa(t + hum(), 'X.xxX.xxX.xxX.xx'[p] === 'X' ? 0.085 : 0.04);
    if ('x.x.xx.x.x.xx.x.'[p] === 'x') P.tamb(t + hum(), 0.11);
    P.shaker(t + hum(), p % 4 === 2 ? 0.055 : 0.028);
    const ag = 'H.L.H.LLH.L.H.L.'[p]; if (ag !== '.') P.agogo(t, ag === 'H', 0.055);
    if (p === 0 || p === 8) P.pandeiro(t, true, 0.05); else if (p % 2) P.pandeiro(t, false, 0.025);
    if ((p === 6 || p === 14) && I > 0.25) P.cuica(t, p === 6, 0.07);
    // cavaquinho (partido-alto chords) + 7-string guitar baixaria
    if ('x.xx.x.xx.xx.x.x'[p] === 'x') V.strum(t, ch.map(n => n + 12), 0.045, 0.006, p % 2 === 1, {dur:0.35, bright:0.9, mute:0.12, pan:0.3});
    if (p === 0) V.bass(t, b, 0.28); if (p === 6) V.bass(t, b + 7, 0.18, {dur:0.4}); if (p === 8) V.bass(t, b, 0.24); if (p === 12) V.bass(t, b + 4, 0.16, {dur:0.3}); if (p === 14) V.bass(t, b + 5, 0.16, {dur:0.3});
    if (bar === 7 && p >= 8 && p % 2 === 0) V.pluck(t, [43, 45, 47, 48, 50][(p - 8) / 2] || 50, 0.12, {bright:0.4, dur:0.6, pan:-0.2});
    // melody (flute) & whistle
    if (I > 0.28) { const e = SAMBA_M.map[s % SAMBA_M.len]; if (e) V.flute(t, e[0] + 12, e[1] * 0.147 * 0.95, 0.05 + I * 0.025, {pan:-0.15}); }
    if (I > 0.6 && bar % 2 === 1 && p % 4 === 0) V.strum(t, ch.slice(1), 0.025, 0.01, false, {dur:0.8, bright:0.5, pan:-0.4});
    if (I > 0.8 && s % 128 === 0) [0, 0.16, 0.32].forEach(d => P.whistle(t + d, 0.1, 0.05));
  }},
  country:{bpm:172, spb:2, swing:0.06, fn(s, t, I) {
    const p = s % 8, bi = (s / 8 | 0) % 16, c = TX_BARS[bi], ch = TX_CH[c], bb = TX_B[c];
    if (p === 0 || p === 4) P.kick(t, 0.32); if (p === 2 || p === 6) { P.snare(t, 0.07); P.brush(t, 0.05); } else P.brush(t, 0.025);
    if (p === 0) V.bass(t, bb[0], 0.3, {dur:0.5}); if (p === 4) V.bass(t, bb[1], 0.26, {dur:0.5});
    if (p === 6 && (bi % 2 === 1)) V.bass(t, bb[1] + 2, 0.18, {dur:0.25});
    if (p === 2 || p === 6) V.strum(t, ch.map(n => n + 12), 0.05, 0.008, false, {dur:0.25, bright:0.7, mute:0.1, pan:-0.3});
    if (I > 0.3 && (p === 2 || p === 6)) ch.forEach(n => V.piano(t, n + 12, 0.025, {honky:true, pan:0.35, dur:0.6}));
    if (I > 0.3) { const e = TX_M.map[s % TX_M.len]; if (e) V.bow(t, e[0], e[1] * 60 / 172 / 2 * 0.95, 0.045 + I * 0.02, {from:e[1] >= 2 ? e[0] - 2 : null, glide:0.06, vib:12, bright:3500, pan:-0.15, att:0.03}); }
    if ((bi === 3 || bi === 7 || bi === 11) && p === 4) V.steel(t, [76, 74, 79][(bi / 4) | 0], 0.6, 0.04, [74, 72, 76][(bi / 4) | 0]);
    if (I > 0.7 && p === 0 && bi % 4 === 0) P.crash(t, 0.03);
  }},
  sevillanas:{bpm:192, spb:2, fn(s, t, I) {
    const p = s % 6, bi = (s / 6 | 0) % 16, ch = SEV_CH[SEV_BARS[bi]];
    if (p === 0 || p === 2 || p === 4) P.clap(t + hum(), p === 0 ? 0.13 : 0.08); else P.clap(t + hum(), 0.04, 0, true);
    if (p === 0) P.castanet(t, 0.09); if (p === 4) for (let k = 0; k < 4; k++) P.castanet(t + k * 0.035, 0.05 + k * 0.012);
    if (p === 0) V.strum(t, ch, 0.08, 0.009, false, {dur:0.9, bright:0.75, pan:0.2});
    if (p === 2) V.strum(t, ch.slice(1), 0.05, 0.007, false, {dur:0.5, bright:0.75, pan:0.2});
    if (p === 3) V.strum(t, ch.slice(2), 0.045, 0.006, true, {dur:0.4, bright:0.8, pan:0.2});
    if (p === 4) V.strum(t, ch, 0.06, 0.006, false, {dur:0.5, bright:0.8, pan:0.2});
    if (p === 0) V.bass(t, ch[0] - 12 < 28 ? ch[0] : ch[0] - 12, 0.22, {dur:0.6}); if (p === 4) P.cajon(t, 0.18);
    if (I > 0.25) { const e = SEV_M.map[s % SEV_M.len]; if (e) V.pluck(t, e[0], 0.1 + I * 0.04, {dur:0.9, bright:0.85, pan:-0.25, rev:0.25}); }
    if (I > 0.55) { const e = SEV_M.map[s % SEV_M.len]; if (e) V.bow(t, e[0] - 12, e[1] * 60 / 192 / 2, 0.025, {vib:14, bright:2000, pan:0.1, att:0.05}); }
    if (bi % 8 === 7 && p >= 3) V.pluck(t, [76, 74, 72, 71, 69, 68][p] || 64, 0.07, {dur:0.4, bright:0.9, pan:-0.3});
  }},
  musette:{bpm:176, spb:2, fn(s, t, I) {
    const p = s % 6, bi = (s / 6 | 0) % 16, c = MUS_BARS[bi], ch = MUS_CH[c], bb = MUS_B[c];
    if (p === 0) V.bass(t, bb[bi % 2], 0.27, {dur:0.6});
    if (p === 2 || p === 4) V.strum(t, ch.map(n => n), 0.05, 0.006, false, {dur:0.22, bright:0.75, mute:0.12, pan:0.3});
    const e = MUS_M.map[s % MUS_M.len], beat = 60 / 176 / 2;
    if (e) {
      if (e[1] >= 2) V.reed(t, e[0] + 1, beat * 0.25, 0.03, {det:[-14, 0, 14], trem:0, pan:-0.1});
      V.reed(t + (e[1] >= 2 ? beat * 0.25 : 0), e[0], e[1] * beat * 0.95, 0.045, {det:[-14, 0, 14], trem:5.5, pan:-0.1});
      if (I > 0.5) V.brass(t, third(e[0]) - 12, e[1] * beat * 0.9, 0.022 * I, {pan:0.35, bright:2200});
      if (I > 0.85) V.reed(t, e[0] + 12, e[1] * beat * 0.9, 0.016, {det:[0], pan:-0.4});
    }
    if (p === 0) ch.forEach(n => V.reed(t, n - 12, beat * 1.6, 0.012, {det:[-10, 10], dark:true, pan:0.1}));
    // fanfare layers grow with the band
    if (I > 0.2 && p === 0) V.brass(t, bb[bi % 2] - 12 + 12, beat * 1.6, 0.05 * Math.min(1, I * 1.6), {bright:900, pan:0});
    if (I > 0.35) { if (p === 2 || p === 4) P.snare(t, 0.06 * I, -0.2); if (bi === 15 && p >= 2) for (let k = 0; k < 4; k++) P.snare(t + k * beat / 4, 0.03 + k * 0.01, -0.2); }
    if (I > 0.6 && p === 0) { P.kick(t, 0.3); if (bi % 4 === 0) P.crash(t, 0.035); }
    if (I > 0.7 && p === 0 && e) V.brass(t, ch[0], beat * 1.8, 0.03 * I, {bright:1400, pan:0.4});
  }},
  tango:{bpm:116, spb:2, fn(s, t, I) {
    const p = s % 8, bi = (s / 8 | 0) % 16, c = TG_BARS[bi], ch = TG_CH[c], b = TG_B[c], beat = 60 / 116 / 2;
    const sinc = bi >= 8;
    const hits = sinc ? [0, 3, 6] : [0, 2, 4, 6];
    if (hits.includes(p)) {
      const acc = p === 0 || (!sinc && p === 4) ? 1 : 0.7;
      const arr = sinc && p === 0; // arrastre: crescendo slide into downbeat
      ch.forEach(n => V.reed(arr ? t - beat * 0.5 : t, n, beat * (sinc ? 1.4 : 0.8), 0.03 * acc, {det:[-8, 8], dark:true, att:0.01, swell:arr ? beat * 0.5 : 0, pan:-0.2}));
      ch.forEach(n => V.piano(t, n - 12, 0.03 * acc, {dur:0.5, pan:0.25}));
      if (p === 0 || p === 4 || (sinc && p === 3)) V.bass(t, b, 0.3 * acc, {dur:0.4});
    }
    if (!sinc && (p === 1 || p === 5)) P.cajon(t, 0.06, true);
    if (I > 0.2) { const e = TG_M.map[s % TG_M.len]; if (e) V.bow(t, e[0], e[1] * beat * 0.97, 0.045 + I * 0.02, {from:e[1] >= 3 ? e[0] - 3 : null, glide:0.12, vib:16, vibRate:6, bright:3200, pan:0.15, att:0.06}); }
    if (I > 0.5 && bi >= 14 && (p === 1 || p === 3)) P.chicharra(t, 0.04);
    if (I > 0.6 && bi % 4 === 3 && p === 6) ch.forEach((n, k) => V.piano(t + k * 0.03, n + 12, 0.035, {dur:0.8}));
  }},
  orchestral:{bpm:70, spb:4, fn(s, t, I) {
    const p = s % 16, bi = (s / 16 | 0) % 8, ch = OR_CH[bi], beat = 60 / 70 / 4;
    if (p === 0) { ch.forEach((n, k) => V.bow(t, n + (k ? 12 : 0), beat * 15.5, 0.016, {att:0.9, rel:0.9, det:[-7, 0, 7], bright:1600, vib:5, pan:(k - 1.5) * 0.3, rev:0.5})); V.bass(t, ch[0] - 12, 0.18, {dur:2.5}); }
    V.pluck(t, ch[p % 4] + 12 + (p >= 8 ? 12 : 0), 0.035, {dur:1.6, bright:0.5, damp:0.9985, pan:0.35, rev:0.45});
    if (I > 0.3) { const e = OR_M.map[s % OR_M.len]; if (e) V.brass(t, e[0] - 12, e[1] * beat * 0.95, 0.03 + I * 0.015, {bright:1200, pan:-0.2, rel:0.4}); }
    if (I > 0.55 && p % 8 === 0) V.bell(t, ch[3] + 24, 1.8, 0.018, 0.4);
    if (bi === 7 && p >= 8) P.timpani(t, 36, 0.05 + (p - 8) * 0.012);
    if (bi === 0 && p === 0) P.timpani(t, 36, 0.2);
  }},
};
STYLES.flamenco = STYLES.sevillanas; STYLES.musetteBand = STYLES.musette;
