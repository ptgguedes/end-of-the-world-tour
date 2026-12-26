'use strict';
/* texts of the third round of additions, merged into every language: {section:{key:[pt, en, es, fr, it, zh]}} */
(() => {
  const L = ['pt', 'en', 'es', 'fr', 'it', 'zh'], X = {
    mini:{orbit:{
      gust:['Rajada chegando', 'Gust coming', 'Viene una ráfaga', 'Rafale en approche', 'Raffica in arrivo', '阵风将至'],
      gHold:['Segure contra o vento', 'Lean against the wind', 'Aguanta contra el viento', 'Tiens contre le vent', 'Resisti contro il vento', '顶住风！'],
      gVeer:['O vento virou!', 'The wind has turned!', '¡El viento cambió!', 'Le vent a tourné !', 'Il vento è girato!', '风向变了！'],
      gOk:['Antena firme!', 'Antenna held!', '¡Antena firme!', 'Antenne tenue !', 'Antenna salda!', '天线稳住了！'],
      gLost:['A rajada levou a antena. Traga de volta!', 'The gust took the antenna. Bring it back!', 'La ráfaga se llevó la antena. ¡Tráela de vuelta!', 'La rafale a emporté l’antenne. Ramène-la !', 'La raffica ha spostato l’antenna. Riportala!', '阵风把天线吹偏了，快转回来！'],
gTip:['O vento empurrou? Vá para o lado oposto!', 'Wind pushing? Steer the other way!', '¿El viento empuja? ¡Ve al lado opuesto!', 'Le vent pousse ? Va du côté opposé !', 'Il vento spinge? Vai dal lato opposto!', '风在推？往反方向转！'],
      rGust:['Rajadas vencidas', 'Gusts held', 'Ráfagas vencidas', 'Rafales tenues', 'Raffiche superate', '顶住的阵风']}}
  };
  const put = (o, x, i) => { for (const k in x) { if (Array.isArray(x[k]) && x[k].length === 6 && typeof x[k][0] === 'string') o[k] = x[k][i]; else put(o[k] = o[k] || {}, x[k], i); } };
  L.forEach((l, i) => put(I18N[l], X, i)); window.I18N_STORY3 = X;
  L.forEach((l, i) => { const s = I18N[l].mini.orbit.steps; if (Array.isArray(s) && s.length === 3) s.splice(1, 0, ['Vento forte: segure a antena para o lado contrário da rajada', 'Strong wind: hold the antenna against the gust', 'Viento fuerte: sostén la antena en contra de la ráfaga', 'Vent fort : tiens l’antenne à l’opposé de la rafale', 'Vento forte: tieni l’antenna contro la raffica', '强风：把天线往阵风的反方向顶住'][i]); });
})();
