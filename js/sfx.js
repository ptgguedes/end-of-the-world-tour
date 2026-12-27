'use strict';
/* =====================================================================
   Recorded sound effects (ElevenLabs, processed offline: trimmed, levelled,
   mono, loops cross-faded so they repeat without a seam and padded with
   their own wrap-around so the loop points never click).
   Sounds come in script packs (base64, like the NPC models: no fetch, so
   it works from a file and inside the artifact) and play through the
   effects bus M.fx: mute, effects on/off and volume all apply.
   S(name, opts) plays a one-shot and returns true when handled; false
   while the pack is still loading, so callers keep the synthesized
   sound as a fallback:  S('ui_powerup') || sfx(880, ...).
   ===================================================================== */
const SFX = {buf:{}, packs:{}, last:{}, lastT:{}, loops:{}, ends:[], amb:null, ambName:null, out:null};
// mix (linear gain on top of the levelled files) and pitch variation per sound
const SFX_VOL = {
  ui_quiz_right:0.6, ui_quiz_wrong:0.55, ui_goal_tick:0.55, ui_goal_extra:0.55, ui_powerup:0.5, ui_heart_up:0.5, ui_life_up:0.5, ui_life_lost:0.55,
  ui_goal_met:0.6, ui_mission_complete:0.6, ui_game_over:0.6, ui_star:0.5, ui_new_record:0.6, ui_score_tick_loop:0.22,
  npc_yes:0.42, npc_no:0.42, npc_talk_open:0.32, char_jump:0.3, char_hurt:0.5, char_crouch_bush:0.42, char_step_sand:0.2,
  enemy_alert:0.42, enemy_retreat:0.42, enemy_police_whistle:0.38, enemy_chase_loop:0.16, crowd_cheer:0.42,
  voice_mega_m:0.62, voice_mega_f:0.62, tool_phone_photo:0.5, tool_phone_video:0.45, tool_phone_ring:0.38, tool_megaphone:0.5, tool_violin:0.55, band_join:0.45,
  veh_car_horn:0.4, veh_bike_bell:0.4, veh_bus_door:0.45, veh_bus_horn:0.45, veh_truck_pass:0.55, veh_train_pass:0.5,
  veh_car_loop:0.34, veh_bus_loop:0.5, veh_scooter_loop:0.4, veh_bike_loop:0.5, veh_drone_loop:0.5, veh_tractor_loop:0.4, veh_chainsaw_loop:0.4, veh_boat_loop:0.4,
  tool_water_hit:0.45, tool_sign_fall:0.5, tool_fire_out:0.45, tool_solar_install:0.4, tool_water_jet_loop:0.3, tool_extinguisher_loop:0.3, amb_fire_loop:0.55,
  ball_kick:0.55, ball_bounce:0.35, ball_net:0.5, ref_whistle:0.45, ref_whistle_end:0.5, stadium_goal:0.55,
  cine_news_sting:0.5, cine_whoosh:0.32, cine_call_connect:0.42, cine_call_end:0.42, cine_finale_applause:0.5,
  band_trumpet_loop:0.38, band_trombone_loop:0.38, band_tuba_loop:0.42, band_sax_loop:0.36, band_clarinet_loop:0.36, band_drum_loop:0.4, band_accordion_loop:0.36, band_guitar_loop:0.36,
};
const SFX_JIT = {ui_quiz_right:0, ui_quiz_wrong:0, ui_goal_met:0, ui_mission_complete:0, ui_game_over:0, ui_new_record:0, ui_star:0, cine_news_sting:0, tool_violin:0, band_join:0, ref_whistle:0.02, ref_whistle_end:0, stadium_goal:0, char_step_sand:0.1, ball_kick:0.08, ball_bounce:0.1, tool_water_hit:0.08};
// per phase: ambience bed and the packs it needs first (the rest loads in the background)
const SFX_PHASE = {
  rio:{amb:'amb_rio_beach', v:0.7, packs:['veh']}, amazon:{amb:'amb_amazon_forest', v:0.75, packs:['fx', 'veh']}, houston:{amb:'amb_houston_street', v:0.72, packs:['veh']},
  barcelona:{amb:'amb_barcelona_plaza', v:0.7, packs:['fx']}, paris:{amb:'amb_paris_square', v:0.68, packs:['band']}, ba:{amb:'amb_ba_stadium', v:0.55, packs:['ba']},
  delhi:{amb:'amb_delhi_street', v:0.68, packs:['veh']}, china:{amb:'amb_china_industrial', v:0.6, packs:['veh', 'fx']}, geneva:{amb:'amb_geneva_hall', v:0.65, packs:[]},
};
const SFX_ALL = ['core', 'veh', 'fx', 'ba', 'band'];

SFX.init = () => {
  if (SFX.out) return true; if (!M.ctx || typeof SFX_META === 'undefined') return false;
  const ctx = M.ctx;
  SFX.out = ctx.createGain(); SFX.out.connect(M.fx);
  SFX.ambG = ctx.createGain(); SFX.ambG.gain.value = 1; SFX.ambG.connect(M.fx);
  try { SFX.duckG = ctx.createGain(); M.mus.disconnect(); M.mus.connect(SFX.duckG); SFX.duckG.connect(M.master); } catch (e) { SFX.duckG = null; try { M.mus.connect(M.master); } catch (e2) {} }   // music ducking under big moments
  SFX.pack('core'); setTimeout(() => SFX_ALL.forEach(SFX.pack), 6000);
  return true;
};
SFX.pack = (pk) => { // load a script pack once, then decode every sound in it
  if (SFX.packs[pk] || !SFX.out) return; SFX.packs[pk] = 'loading';
  const done = () => { SFX.packs[pk] = 'ready'; const D = window.SFX_DATA || {};
    for (const key of Object.keys(D)) { const b64 = D[key]; delete D[key]; SFX.decode(key, b64); } };
  const sc = document.createElement('script'); sc.src = 'audio/sfx/' + pk + '.js'; sc.onload = done; sc.onerror = () => { SFX.packs[pk] = 'error'; }; document.head.appendChild(sc);
};
SFX.decode = (key, b64) => {
  let ab; try { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); ab = u8.buffer; } catch (e) { return; }
  const m = /^(.*)_(\d+)$/.exec(key), name = SFX_META[key] ? key : m ? m[1] : key, idx = SFX_META[key] ? 0 : m ? +m[2] - 1 : 0;
  const ok = (buf) => { (SFX.buf[name] = SFX.buf[name] || [])[idx] = buf; };
  try { const p = M.ctx.decodeAudioData(ab, ok, () => {}); if (p && p.catch) p.catch(() => {}); } catch (e) {}
};
SFX.has = (name) => !!(SFX.buf[name] && SFX.buf[name].some(Boolean));
SFX.on = () => SFX.init() && !M.muted && M.fxOn !== false;
// distance attenuation and stereo position relative to the camera (listener = the player)
const _sfxV = new THREE.Vector3();
SFX.spatial = (pos, ref = 8, max = 70) => {
  const L = E.player && E.player.c ? E.player.pos : camera.position;
  const d = Math.hypot(pos.x - L.x, pos.z - L.z);
  let att = d <= ref ? 1 : ref / d; if (d > max * 0.6) att *= Math.max(0, 1 - (d - max * 0.6) / (max * 0.4));
  _sfxV.set(pos.x - camera.position.x, 0, pos.z - camera.position.z); const l = _sfxV.length() || 1;
  const e = camera.matrixWorld.elements, pan = clamp((_sfxV.x * e[0] + _sfxV.z * e[2]) / l * Math.min(1, d / 4) * 0.75, -0.85, 0.85);
  return [att, pan];
};
function S(name, o = {}) {
  if (!SFX.init()) return false;
  if (M.muted || M.fxOn === false || E.ffwd) return true;
  const arr = SFX.buf[name]; if (!arr) { const m = SFX_META[name]; if (m) SFX.pack(m.p); return false; }
  const ctx = M.ctx, t = ctx.currentTime + (o.delay || 0);
  if (t - (SFX.lastT[name] || -9) < (o.gap ?? 0.06)) return true; // the same sound twice in a few ms: once is enough
  SFX.ends = SFX.ends.filter(e => e > ctx.currentTime); if (SFX.ends.length > 28 && !o.must) return true;   // voice limit
  const ok = arr.map((b, i) => b ? i : -1).filter(i => i >= 0); if (!ok.length) return false;
  let i = ok[(Math.random() * ok.length) | 0]; if (ok.length > 1 && i === SFX.last[name]) i = ok[(ok.indexOf(i) + 1) % ok.length];
  SFX.last[name] = i; SFX.lastT[name] = t;
  let v = (SFX_VOL[name] ?? 0.45) * (o.vol ?? 1), pan = 0;
  if (o.pos) { const s = SFX.spatial(o.pos, o.ref, o.max); v *= s[0]; pan = s[1]; if (v < 0.004) return true; }
  const src = ctx.createBufferSource(); src.buffer = arr[i];
  const j = o.jit ?? SFX_JIT[name] ?? 0.04; src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * j);
  const g = ctx.createGain(); g.gain.value = v; src.connect(g); let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
  node.connect(o.bus || SFX.out);
  const off = o.offset || 0, len = src.buffer.duration - off;
  src.start(t, off);
  if (o.dur && o.dur < len) { const fo = Math.min(0.35, o.dur * 0.4); g.gain.setValueAtTime(v, t + o.dur - fo); g.gain.linearRampToValueAtTime(0.0001, t + o.dur); src.stop(t + o.dur + 0.02); }
  SFX.ends.push(t + Math.min(o.dur || 99, len / src.playbackRate.value)); src.onended = () => { try { node.disconnect(); } catch (e) {} };
  if (o.duck) SFX.duck(o.duck, Math.min(o.dur || len, 6));
  return true;
}
SFX.duck = (amt, dur) => { // music dips under a big moment, then comes back
  if (!SFX.duckG) return; const g = SFX.duckG.gain, t = M.ctx.currentTime;
  g.cancelScheduledValues(t); g.setTargetAtTime(1 - amt, t, 0.08); g.setTargetAtTime(1, t + Math.max(0.3, dur - 0.4), 0.5);
};
// continuous sounds: call SFX.loop(key, ...) every frame while the sound should play; when the calls stop it fades out by itself
SFX.loop = (key, name, o = {}) => {
  if (!SFX.on()) return SFX.out ? true : false;
  const m = SFX_META[name]; if (!m || !m.l) return false;
  const arr = SFX.buf[name]; if (!arr || !arr[0]) { SFX.pack(m.p); return false; }
  const ctx = M.ctx, t = ctx.currentTime; let L = SFX.loops[key];
  if (L && L.name !== name) { SFX.stopLoop(key, 0.15); L = null; }
  let v = (SFX_VOL[name] ?? 0.4) * (o.vol ?? 1), pan = 0;
  if (o.pos) { const s = SFX.spatial(o.pos, o.ref, o.max); v *= s[0]; pan = s[1]; }
  if (!L) {
    if (v < 0.003) return true;
    const src = ctx.createBufferSource(); src.buffer = arr[0]; src.loop = true; src.loopStart = m.l[0]; src.loopEnd = m.l[0] + m.l[1];
    const g = ctx.createGain(); g.gain.value = 0.0001; src.connect(g); let node = g, p = null;
    if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); g.connect(p); node = p; }
    node.connect(o.bus || SFX.out); src.start(t, m.l[0] + Math.random() * m.l[1]);
    L = SFX.loops[key] = {name, src, g, p, node};
  }
  L.hit = true;
  L.g.gain.setTargetAtTime(Math.max(0.0001, v), t, o.fade ?? 0.12);
  if (L.p) L.p.pan.setTargetAtTime(pan, t, 0.1);
  L.src.playbackRate.setTargetAtTime(o.rate || 1, t, o.rateT ?? 0.1);
  return true;
};
SFX.stopLoop = (key, fade = 0.25) => {
  const L = SFX.loops[key]; if (!L) return; delete SFX.loops[key];
  const t = M.ctx.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0.0001, t, fade / 3);
  try { L.src.stop(t + fade + 0.1); } catch (e) {} setTimeout(() => { try { L.node.disconnect(); } catch (e) {} }, (fade + 0.3) * 1000);
};
// ambience bed of the current phase (cross-fades between phases, softer in the pause menu, silent on the title and in cut-scenes)
SFX.ambient = (name, vol = 0.5) => {
  if (!SFX.init()) return;
  const ctx = M.ctx, t = ctx.currentTime;
  if (SFX.ambName !== name) {
    if (SFX.amb) { const a = SFX.amb; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0.0001, t, 0.6); try { a.src.stop(t + 3); } catch (e) {} SFX.amb = null; }
    SFX.ambName = name; SFX.ambVol = -1;
  }
  if (!name || SFX.amb) { if (SFX.amb && SFX.ambVol !== vol) { SFX.ambVol = vol; SFX.amb.g.gain.setTargetAtTime(Math.max(0.0001, vol), t, 0.5); } return; }
  const m = SFX_META[name], arr = SFX.buf[name]; if (!m) return; if (!arr || !arr[0]) { SFX.pack(m.p); return; }
  const src = ctx.createBufferSource(); src.buffer = arr[0]; src.loop = true; src.loopStart = m.l[0]; src.loopEnd = m.l[0] + m.l[1];
  const g = ctx.createGain(); g.gain.value = 0.0001; src.connect(g); g.connect(SFX.ambG); src.start(t, m.l[0] + Math.random() * m.l[1]);
  g.gain.setTargetAtTime(Math.max(0.0001, vol), t, 0.9); SFX.amb = {src, g}; SFX.ambVol = vol;
};
SFX.phaseStart = (id) => { if (!SFX.init()) return; const d = SFX_PHASE[id]; if (!d) return; SFX.pack(d.amb); d.packs.forEach(SFX.pack); };
// once per frame (from the main loop): untouched loops fade out, the ambience follows the game state
SFX.update = (dt) => {
  if (!SFX.out) { if (M.ctx) SFX.init(); return; }
  for (const k in SFX.loops) { const L = SFX.loops[k]; if (!L.hit) SFX.stopLoop(k); else L.hit = false; }
  if (SFX.ambOverride) return SFX.ambient(SFX.ambOverride.name, SFX.ambOverride.v);   // a cut-scene with its own place (the opening film) sets its ambience
  const P = E.phase, d = P && SFX_PHASE[P.id], st = E.state;
  const live = d && (st === 'play' || st === 'dialog' || st === 'pause' || st === 'outro');
  SFX.ambient(live ? d.amb : null, live ? d.v * (st === 'pause' ? 0.45 : 1) : 0);
};
// short phrase of a band instrument (Paris: a musician who joins plays two bars), music dipped under it
SFX.phrase = (name, pos, dur = 4) => S(name, {pos, ref:10, max:60, dur, jit:0, duck:0.35, offset:0});
