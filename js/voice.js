'use strict';
/* =====================================================================
   VOICE — the people of each map have something to say besides the question: a word before it, an answer to the answer, an excuse when they give up.
   Words in js/lang/script2.js, dealt like cards (E.draw), so nobody repeats the neighbour's line.
   VOICE.open(say)            — puts a few words in front of a voter's question
   VOICE.say(who, key)        — a speech bubble over somebody ({c, pos}); key: y convinced, n not convinced, b, p, r, d, f, h, g…
   VOICE.pick(key)            — just the words · VOICE.html(key, icon) — a bubble for an enemy's own label
   KEYT(text, html)           — [[talk]] [[mega]] [[phone]] [[fire]] [[use]] [[crouch]] [[jump]]: the key, the pad button or the touch icon in use now
   ===================================================================== */
const VOICE = (() => {
  const live = [];
  const bank = key => { const P = E.phase, own = P && T('voice.' + P.id + '.' + key), any = T('voice.any.' + key); return Array.isArray(own) ? [P.id, own] : Array.isArray(any) ? ['any', any] : null; };
  const pickV = key => { const b = bank(key); return b ? b[1][E.draw('voice.' + b[0] + '.' + key, b[1].length)] : ''; };
  const EN_LOW = /^(?:How|What|Who|When|Why|Where|Which|Does|Do|Did|Is|Isn|Are|Aren|Can|Could|Should|Shouldn|Would|Wouldn|Will|Has|Have|Was|Were|Must|Doesn|Don|If|My|The|A|An|Only|Since|For|Until|At|By|After|In|On)\b/;   /* English question words and the like: never the first word of a name */
  const NAME = /^(?:Bolsa Fam|Barcelon|Barcellon|Tangshan|Europ|Clair de|Argentin|Bras|Brés|Brazil|Fran[cç]|Chin[ae] |Cina |Liangma|Yang|Pix|Madres|Mães|Unasus|Milei|D[eé]lhi|Déli|Índia|India|Inde|Texas|Houston|Shougang|Par[ií]|Amaz|Buenos)/;
  const lower = s => { const b = s.replace(/^[^\p{L}]+/u, ''); return lang === 'en' && !EN_LOW.test(b) || lang === 'zh' || NAME.test(b) || /^\p{Lu}\p{Lu}/u.test(b) ? s : s.replace(/\p{L}/u, m => m.toLowerCase()); };   /* after a colon the question goes on in small letters, unless it starts with a name */
  const open = say => { if (!say || say.length > 120 || Math.random() > 0.7) return say; const w = pickV(/[?？]["”»]?$/.test(say) ? 'q' : 's'); return w ? w + (lang === 'zh' ? '' : ' ') + (/:$/.test(w) ? lower(say) : say) : say; };
  const secs = s => { const n = [...s].length; return Math.max(2.6, Math.min(6.5, 1.5 + n / (lang === 'zh' ? 7 : 17))); };
  function say(who, key, o = {}) { if (!who) return ''; const text = o.text || pickV(key); if (!text) return ''; const at = who.pos || who;
    for (let i = live.length - 1; i >= 0; i--) if (live[i].who === who) { live[i].el.remove(); live.splice(i, 1); }
    const el = E.label('', '<div class="bubble">' + esc(text) + '</div>'); el.style.display = 'none'; live.push({who, c:who.c || null, at, el, text, t:-(o.lag === undefined ? 0.35 : o.lag), d:secs(text), run:E.run}); return text; }
  function tick(dt) { for (let i = live.length - 1; i >= 0; i--) { const b = live[i]; if (b.run !== E.run) { b.el.remove(); live.splice(i, 1); continue; }
    b.t += dt; if (b.t < 0) continue; if (b.t > b.d) { b.el.remove(); live.splice(i, 1); continue; }
    if (!b.on) { b.on = 1; if (b.c) E.say(b.c, b.text, b.d - 0.9); }
    const y0 = b.c && b.c.root ? b.c.root.position.y : 0; E.place(b.el, b.at.x, y0 + 2.45, b.at.z); } }
  const html = (key, icon) => '<div class="bubble">' + (icon ? icon + ' ' : '') + esc(pickV(key)) + '</div>';
  return {open, say, tick, pick:pickV, html, get live() { return live; }};
})();
window.VOICE = VOICE;

const KEYT = (s, html) => String(s).replace(/ ?\[\[(\w+)\]\]/g, (m, k) => { const P = typeof E !== 'undefined' && E.phase, sp = m[0] === ' ' ? ' ' : '';
  if (typeof isTouch !== 'undefined' && isTouch && !(typeof GP !== 'undefined' && GP.connected)) { const ic = P && P.touchIcons && P.touchIcons[k], emo = {talk:'💬', mega:'📢', phone:'📱', crouch:'🌿', jump:'⤴️', use:ic === 'bike' ? '🚲' : '🚗', fire:({extinguish:'🧯', squirt:'💧', violin:'🎻', drone:'🛸'})[ic] || '⚽'}[k];
    return sp + (html ? '<span class="kt">' + ((typeof TICON !== 'undefined' && (TICON[ic || k] || TICON[k])) || emo) + '</span>' : emo); }
  const key = typeof GP !== 'undefined' && GP.connected ? PAD[k] : k === 'jump' ? T('ui.jumpKey') : KEYS[k]; return html ? sp + '<kbd>' + esc(key) + '</kbd>' : sp + '(' + key + ')'; });
