'use strict';
/* =====================================================================
   MOBI — the pictograms of the touch buttons. One family, drawn on a 48 grid: a white solid figure says WHAT, the colour of the button's group says HOW
   (blue: the body moves · amber: she talks to people · violet: the phone · green: her tool, the action of the place · red: stop, get out).
   .w white line · .f white solid · .k colour line · .kf colour solid · .d dark detail
   ===================================================================== */
const MOBI = (() => {
  const G = {
    // the body
    jump:['b', '<circle class="f" cx="25" cy="8.500" r="4.700"/><path class="w" d="M24 16l-2 11.500M23.500 17.500L15 12M24.500 17.500l8.500-5M22 27.500l9.500 3.500-3 8M22 27.500l-8.500 4-5.500-3.500"/><path class="k" d="M41 31V14M35.500 19.500L41 14l5.500 5.500"/><path class="k" d="M10 44h22" opacity=".75"/>'],
    crouch:['b', '<path class="k" d="M7 9h24" stroke-dasharray="4 5.500"/><circle class="f" cx="28" cy="19.500" r="4.700"/><path class="w" d="M23.500 25.500L14.500 31l10.500 4.500-3.500 8H28M14.500 31L10 40l-4 3.500M24 26l6.500 6"/><path class="k" d="M41 12v17M35.500 23.500L41 29l5.500-5.500"/>'],
    run:['b', '<circle class="f" cx="31" cy="8.500" r="4.700"/><path class="w" d="M27 16l-5 11.500 8 6L27 43M22 27.500l-4.500 8H9M27 16.500L18 19l-3.500 6M27.500 17l4.500 7.500 7-1.500"/><path class="k" d="M4 14h9M2 21h6M5 28h5"/>'],
    // people
    talk:['a', '<path class="kf" d="M19 6h21a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4v6l-7-6H19a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z"/><path class="f" d="M8 17h22a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H18l-8 7v-7H8a4 4 0 0 1-4-4V21a4 4 0 0 1 4-4z"/><g class="df"><circle cx="12.500" cy="27" r="2.400"/><circle cx="19" cy="27" r="2.400"/><circle cx="25.500" cy="27" r="2.400"/></g>'],
    mega:['a', '<path class="f" d="M5 19.500a3 3 0 0 1 3-3h7L30 7.500v31L15 29.500H8a3 3 0 0 1-3-3z"/><path class="w" d="M12 30.500l3 11h5l-2.500-10" stroke-width="3.600"/><path class="d" d="M15 17.500v11"/><path class="k" d="M35.500 17.500c3 3.500 3 7.500 0 11M40.500 12.500c6 6.500 6 14.500 0 21"/>'],
    phone:['v', '<rect class="f" x="8" y="5" width="22" height="38" rx="4.500"/><rect class="df" x="11.500" y="10" width="15" height="25" rx="1.500"/><circle class="k" cx="19" cy="22.500" r="4.600" stroke-width="3"/><circle class="kf" cx="19" cy="22.500" r="1.600"/><path class="d" d="M16.500 39.200h5"/><circle cx="39" cy="11" r="4.200" fill="#ff4a4a"/><path class="k" d="M36 20l6-2M37 26.500h7M36 33l6 2"/>'],
    cam:['v', '<rect class="f" x="4" y="13" width="27" height="22" rx="4"/><path class="f" d="M33 22l10-6.500v17L33 26z"/><circle class="kf" cx="17.500" cy="24" r="5.500"/><circle cx="38" cy="8" r="3.600" fill="#ff4a4a"/>'],
    list:['v', '<rect class="f" x="9" y="6" width="30" height="36" rx="4"/><path class="d" d="M20 16h13M20 24h13M20 32h13"/><path class="k" d="M13.500 16h1M13.500 24h1M13.500 32h1" stroke-width="4"/>'],
    // tools
    ext:['g', '<rect class="f" x="8" y="17" width="16" height="26" rx="5.500"/><path class="w" d="M16 17v-5M10 11h11" stroke-width="3.800"/><path class="w" d="M10 11C5.500 12.500 4.500 17 4.500 24" stroke-width="3"/><rect class="kf" x="8" y="25.500" width="16" height="7"/><path class="kf" d="M22 9.500L43 3v17l-21-6z" opacity=".95"/><circle class="kf" cx="39" cy="27" r="2.300"/><circle class="kf" cx="33" cy="24" r="1.700"/>'],
    drop:['g', '<path class="kf" d="M24 4c7 9.500 13 16 13 24a13 13 0 0 1-26 0C11 20 17 13.500 24 4z"/><path class="w" d="M17.500 28.500a6.700 6.700 0 0 0 5.500 6.800" stroke-width="3.200"/>'],
    violin:['g', '<path class="f" d="M12 26c-5 1.500-8 6-6.500 10.500S12 43 17 41.500c3-1 3.600-3.600 6.600-4.600 5-1.600 6-7.500 2.400-11.400S18 21 16 24c-1 1.500-2.300 1.500-4 2z"/><path class="w" d="M23 26.500L38.500 9M36 6l6.500 6" stroke-width="3.800"/><path class="d" d="M14.500 35.500L24 26" stroke-width="2.200"/><path class="k" d="M8 17L43 32" stroke-width="3.200"/>'],
    drone:['g', '<rect class="f" x="17" y="19" width="14" height="12" rx="4"/><path class="w" d="M18 21L10 14M30 21l8-7M18 29l-8 7M30 29l8 7" stroke-width="3.400"/><g class="k" stroke-width="3.200"><path d="M3 12.500h14M31 12.500h14M3 37.500h14M31 37.500h14"/></g><circle class="kf" cx="24" cy="25" r="2.900"/>'],
    recall:['g', '<path class="f" d="M24 26L8.500 38.500H13V44h22v-5.500h4.500z"/><rect class="f" x="18" y="5" width="12" height="7" rx="3"/><path class="w" d="M8 6.500h8M32 6.500h8" stroke-width="3.200"/><path class="k" d="M24 14.500v7.500M19.500 18.500L24 23l4.500-4.500"/>'],
    pan:['g', '<path class="f" d="M5 24h26a13 13 0 0 1-26 0z"/><path class="w" d="M31 26l13-3"/><path class="k" d="M12 17c-2.500-3 2.500-5 0-9M20 17c-2.500-3 2.500-5 0-9M28 17c-2.500-3 2.500-5 0-9"/>'],
    shovel:['g', '<path class="w" d="M34 8L19 25M30 4.500L38 12"/><path class="f" d="M20 20l9 9-6 11c-6 3-14 3-17 2-1-3-1-11 2-17z"/>'],
    bolt:['g', '<path class="kf" d="M28 3L9 27h12l-3 18 20-26H26z"/><path class="w" d="M3 14h7M2 22h5" stroke-width="3.200"/>'],
    bag:['g', '<rect class="f" x="7" y="20" width="34" height="23" rx="3"/><rect class="f" x="4" y="12" width="40" height="9" rx="2.500"/><path class="k" d="M24 12v31M24 12c-9 0-12-9-5.500-9C23 3 24 12 24 12s1-9 5.500-9C36 3 33 12 24 12z" stroke-width="3.600"/>'],
    // the ball: every button shows where it goes
    ball:['g', '<path class="k" d="M20 41V9h25v32" stroke-width="3.600"/><path class="k" d="M28 9v32M37 9v32M20 19h25M20 30h25" stroke-width="1.300" opacity=".8"/><circle class="f" cx="25" cy="25" r="9.500"/><path class="df" d="M25 19.500l5.200 3.800-2 6.200h-6.400l-2-6.200z"/><path class="w" d="M3 20h9M1 26h8M4 32h7" stroke-width="3.200"/>'],
    pass:['b', '<circle class="f" cx="9" cy="36" r="6.500"/><path class="df" d="M9 32.400l3.300 2.400L11 38.700H7l-1.300-3.900z"/><path class="w" d="M17 31L33 18.500" stroke-dasharray="5 5" stroke-width="3.800"/><path class="w" d="M25.500 16.500l9-1-2 9" stroke-width="3.800"/><circle class="kf" cx="40" cy="6.500" r="4"/><path class="kf" d="M33.500 20c0-6 2.500-8.500 6.500-8.500s6.500 2.500 6.500 8.500z"/>'],
    thru:['b', '<circle class="f" cx="9" cy="39" r="5.800"/><path class="w" d="M14.500 34L38 9.500M27.500 8.500L39 8.500V20" stroke-width="4.200"/><g fill="#ff6b5e"><circle cx="13" cy="13" r="4"/><path d="M6.500 26c0-6 2.500-8 6.500-8s6.500 2 6.500 8z"/><circle cx="36" cy="28" r="4"/><path d="M29.500 41c0-6 2.500-8 6.500-8s6.500 2 6.500 8z"/></g>'],
    lob:['b', '<path class="w" d="M8 33C11 8 32 4 40 24" stroke-width="4"/><path class="w" d="M31.500 21l9 4.500 4-9" stroke-width="4"/><circle class="f" cx="8" cy="37" r="6"/><g fill="#ff6b5e"><circle cx="25" cy="25" r="4.200"/><path d="M18 43c0-9 2.500-12 7-12s7 3 7 12z"/></g>'],
    steal:['r', '<path class="f" d="M4 5h11l2 19 14 5c5 2 6 5 6 9H12c-3 0-4-2-4-5z"/><path class="d" d="M12 32.500h20" stroke-width="2.200"/><circle class="kf" cx="38" cy="18" r="7"/><path class="df" d="M38 14l3.700 2.700-1.400 4.300h-4.600l-1.400-4.300z"/><path class="k" d="M27 9l-3.500-4M33 6V2" stroke-width="3"/>'],
    slide:['r', '<circle class="f" cx="10" cy="15" r="4.800"/><path class="w" d="M12 22l7 10h20M19 32l8-8 8 1M12.500 23L6 32"/><circle class="kf" cx="42" cy="22" r="4.600"/><path class="k" d="M4 41h38M26 37h6" stroke-width="3.200"/>'],
    sw:['b', '<circle class="f" cx="11" cy="15" r="4.800"/><path class="f" d="M3 34c0-10 3-13 8-13s8 3 8 13z"/><circle class="kf" cx="37" cy="15" r="4.800"/><path class="kf" d="M29 34c0-10 3-13 8-13s8 3 8 13z"/><path class="w" d="M18 7c4-3 8-3 12 0M30 2.500V7.500h-5M30 41c-4 3-8 3-12 0M18 45.500V40.500h5" stroke-width="3"/>'],
    again:['g', '<path class="w" d="M38 14A17 17 0 1 0 41 26" stroke-width="4.600"/><path class="w" d="M39.500 5v10h-10" stroke-width="4.600"/><path class="kf" d="M20 17l13 8-13 8z"/>'],
    // wheels
    gas:['g', '<path class="w" d="M10 25l14-13 14 13" stroke-width="6"/><path class="k" d="M10 40l14-13 14 13" stroke-width="6"/>'],
    brake:['r', '<path class="kf" d="M16 5h16l11 11v16L32 43H16L5 32V16z"/><rect class="f" x="12" y="20" width="24" height="8" rx="2.500"/>'],
    exit:['r', '<path class="f" d="M5 5h22v38H5z" opacity=".95"/><path class="df" d="M9 9h14v13H9z"/><path class="d" d="M20 28.500h3" stroke-width="3.400"/><path class="k" d="M31 26h13M38 19.500l7 6.500-7 6.500" stroke-width="4.600"/>'],
    car:['g', '<path class="f" d="M4 33v-8l5-3 5-10.500h19L39 22l5 3v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path class="df" d="M17 15.500h13.500L34 22H13.500z"/><circle class="kf" cx="13" cy="35" r="5.600"/><circle class="kf" cx="35" cy="35" r="5.600"/>'],
    bike:['g', '<g class="k" stroke-width="3.800"><circle cx="11" cy="32" r="8.500"/><circle cx="37" cy="32" r="8.500"/></g><path class="w" d="M11 32l8-15h13l5 15M19 17l6 15H11M25 32l7-15M15.500 12.500h7M32 17l-2-6h6" stroke-width="3.400"/>'],
    // the challenges
    water:['b', '<path class="f" d="M11 6h26l-5 13H16z"/><path class="kf" d="M15 23l-4 9a3.600 3.600 0 1 0 7 0zM24 27l-4 9.500a4.200 4.200 0 1 0 8 0zM33 23l-4 9a3.600 3.600 0 1 0 7 0z"/>'],
    therm:['r', '<path class="f" d="M3 24C9 13 16 8.500 24 8.500S39 13 45 24c-6 11-13 15.500-21 15.500S9 35 3 24z"/><path d="M24 13c4.500 5.500 8 8 8 13a8 8 0 0 1-16 0c0-3 1.500-4.500 3-6 .5 2 1.200 3 2.500 3.500C21 19.500 21.500 16 24 13z" fill="#ff5a2a"/><path d="M24 24c2 2 3.300 3.300 3.300 5.200a3.300 3.300 0 0 1-6.600 0c0-1.900 1.300-3.200 3.300-5.200z" fill="#ffd24a"/>'],
    up:['g', '<path class="f" d="M10 24c0-3 4-3 4 0V13c0-3 4.500-3 4.500 0v-3c0-3 4.500-3 4.500 0v2c0-3 4.500-3 4.500 0v3c0-2.500 4.500-2.500 4.500 0v14c0 8-4 13-11 13S10 37 10 29z"/><path class="k" d="M41 30V9M35.500 14.500L41 9l5.500 5.500"/>'],
    heart:['a', '<path class="kf" d="M24 43C9 32 4 25 4 17A10 10 0 0 1 24 12a10 10 0 0 1 20 5c0 8-5 15-20 26z"/><path class="w" d="M4 26h9l4-8 6 14 5-10 3 4h13" stroke-width="3.400"/>'],
    down:['b', '<circle class="f" cx="20" cy="10" r="4.700"/><path class="w" d="M20 17v11M20 28l-9 5 3 9M20 28l9 5-3 9M20 19l-9 6M20 19l9 6"/><path class="k" d="M41 12v20M35.500 26.500L41 32l5.500-5.500"/>'],
    hands:['a', '<path class="f" d="M4 24l9-8 9 3-4 5c2 2 5 2 7-1l5-1 11 10c2 2-1 5-3 4 1 3-2 5-4 3 0 3-4 4-6 2-1 2-4 2-6 0L6 31z"/><path class="k" d="M30 16l6-4 9 9M14 10V4M22 9l3-5M6 13L2 9" stroke-width="3.400"/>'],
    rotL:['b', '<path class="w" d="M13 13A16 16 0 1 1 8 27" stroke-width="5"/><path class="w" d="M13 3v11h11" stroke-width="5"/><rect class="kf" x="19" y="20" width="10" height="12" rx="2.500"/>'], rotR:['b', '<path class="w" d="M35 13A16 16 0 1 0 40 27" stroke-width="5"/><path class="w" d="M35 3v11H24" stroke-width="5"/><rect class="kf" x="19" y="20" width="10" height="12" rx="2.500"/>'],
    jet:['g', '<path class="f" d="M17 4h14l3 17H14z"/><path class="df" d="M20 8h8v6h-8z"/><path class="kf" d="M16 25h16c1 9-4 12-8 20-4-8-9-11-8-20z"/><path d="M20 26h8c0 5-2 7-4 11-2-4-4-6-4-11z" fill="#fff"/>'],
    fire:['g', '<rect class="f" x="4" y="17" width="26" height="13" rx="4"/><path class="f" d="M9 29h8l-2 13H8z"/><path class="k" d="M35 23.500h11M34 15l8-5M34 32l8 5"/>'],
    flag:['a', '<path class="w" d="M9 5v39"/><path class="kf" d="M11 7c10-5 16 5 32 0v20c-16 5-22-5-32 0z"/>']};
  const AL = {sprint:'run', extinguish:'ext', squirt:'drop', kick:'ball', stove:'pan', use:'car', use2:'bike'}, get = k => G[AL[k] || k];
  // the whole icon: <svg class="mi g-?">
  const svg = k => { const g = get(k); return g ? `<svg class="mi" viewBox="0 0 48 48" aria-hidden="true">${g[1]}</svg>` : null; };
  return {svg, group:k => { const g = get(k); return g ? g[0] : 'g'; }, has:k => !!get(k), keys:() => Object.keys(G)};
})();
window.MOBI = MOBI;
