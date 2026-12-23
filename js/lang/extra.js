'use strict';
/* texts added later, merged into every language: {section:{key:[pt, en, es, fr, it, zh]}} */
(() => {
  const X = {
    delhi:{
      oilSlip:['Óleo na pista! Segure o volante!', 'Oil on the road! Hold the wheel!', '¡Aceite en la calle! ¡Sujeta el volante!', 'De l’huile sur la route ! Tiens bon le volant !', 'Olio in strada! Tieni il volante!', '路上有油！握紧方向盘！'],
      oilSeen:['Alguém vai derramar óleo na sua frente! Use o megafone.', 'Someone is about to pour oil ahead of you! Use the megaphone.', '¡Alguien va a tirar aceite delante de ti! Usa el megáfono.', 'Quelqu’un va verser de l’huile devant toi ! Prends le mégaphone.', 'Qualcuno sta per versare olio davanti a te! Usa il megafono.', '前面有人要倒油！快用扩音器。'],
      oilOff:['Sabotador afugentado! +3 s', 'Saboteur chased off! +3 s', '¡Saboteador ahuyentado! +3 s', 'Saboteur mis en fuite ! +3 s', 'Sabotatore messo in fuga! +3 s', '破坏者被赶跑了！+3秒'],
      oilTruck:['O caminhão das fake news está largando óleo!', 'The fake-news truck is dropping oil!', '¡El camión de las fake news está soltando aceite!', 'Le camion des fake news lâche de l’huile !', 'Il camion delle fake news perde olio apposta!', '假新闻卡车正在漏油！']}
  };
  const L = ['pt', 'en', 'es', 'fr', 'it', 'zh'];
  const put = (o, x, i) => { for (const k in x) { if (Array.isArray(x[k]) && x[k].length === 6) o[k] = x[k][i]; else put(o[k] = o[k] || {}, x[k], i); } };
  window.I18N_EXTRA = X; L.forEach((l, i) => put(I18N[l], X, i));
})();
