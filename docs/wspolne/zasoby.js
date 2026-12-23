// Arkusze klatek postaci. Superbohater ma wszystkie ruchy, pozostałe postacie na razie tylko czekanie.
// numer podbija wersja.sh
const WERSJA = '3';
const RUCHY = {
  idle: {"src": "../wspolne/obrazy/bohater-idle.webp", "fw": 294, "fh": 395, "n": 38, "fps": 15, "loop": true, "stand_h": 348, "feet": 0.9696},
  run: {"src": "../wspolne/obrazy/bohater-run.webp", "fw": 294, "fh": 395, "n": 28, "fps": 24, "loop": true, "stand_h": 348, "feet": 0.9696},
  jump: {"src": "../wspolne/obrazy/bohater-jump.webp", "fw": 294, "fh": 395, "n": 33, "fps": 30, "loop": false, "stand_h": 348, "feet": 0.9696},
  cheer: {"src": "../wspolne/obrazy/bohater-cheer.webp", "fw": 294, "fh": 395, "n": 48, "fps": 15, "loop": false, "stand_h": 348, "feet": 0.9696},
  sad: {"src": "../wspolne/obrazy/bohater-idle.webp", "fw": 294, "fh": 395, "n": 38, "fps": 15, "loop": true, "stand_h": 348, "feet": 0.9696},
};
// Kolejność pierwszych siedmiu jest ważna: 1-6 to stali goście w grach (nr 4 to kucharz z Pizzerii).
const POSTACIE = [
  {"id": "super", "nazwa": "Superbohater", "src": "../wspolne/obrazy/bohater-idle.webp", "fw": 294, "fh": 395, "n": 38, "fps": 15, "stand_h": 348, "feet": 0.9696},
  {"id": "lisek", "nazwa": "Dziewczynka z liskiem", "src": "../wspolne/obrazy/lisek.webp", "fw": 297, "fh": 401, "n": 29, "fps": 12, "stand_h": 388, "feet": 0.985},
  {"id": "dino", "nazwa": "Dinozaur", "src": "../wspolne/obrazy/dino.webp", "fw": 284, "fh": 417, "n": 28, "fps": 12, "stand_h": 405, "feet": 0.9856},
  {"id": "kotek", "nazwa": "Kotek", "src": "../wspolne/obrazy/kotek.webp", "fw": 222, "fh": 427, "n": 28, "fps": 12, "stand_h": 414, "feet": 0.9859},
  {"id": "kucharz", "nazwa": "Kucharz", "src": "../wspolne/obrazy/kucharz.webp", "fw": 292, "fh": 440, "n": 37, "fps": 12, "stand_h": 427, "feet": 0.9841},
  {"id": "pirat", "nazwa": "Piratka", "src": "../wspolne/obrazy/pirat.webp", "fw": 244, "fh": 433, "n": 28, "fps": 12, "stand_h": 419, "feet": 0.9861},
  {"id": "wrozka", "nazwa": "Wróżka", "src": "../wspolne/obrazy/wrozka.webp", "fw": 314, "fh": 381, "n": 30, "fps": 12, "stand_h": 368, "feet": 0.9816},
  {"id": "czarodziej", "nazwa": "Czarodziej", "src": "../wspolne/obrazy/czarodziej.webp", "fw": 229, "fh": 427, "n": 29, "fps": 12, "stand_h": 413, "feet": 0.9859},
  {"id": "rycerz", "nazwa": "Rycerz", "src": "../wspolne/obrazy/rycerz.webp", "fw": 245, "fh": 382, "n": 20, "fps": 12, "stand_h": 370, "feet": 0.9843},
  {"id": "syrenka", "nazwa": "Syrenka", "src": "../wspolne/obrazy/syrenka.webp", "fw": 244, "fh": 429, "n": 28, "fps": 12, "stand_h": 416, "feet": 0.986},
  {"id": "astro", "nazwa": "Astronauta", "src": "../wspolne/obrazy/astro.webp", "fw": 265, "fh": 420, "n": 31, "fps": 12, "stand_h": 408, "feet": 0.9857},
  {"id": "ninja", "nazwa": "Ninja", "src": "../wspolne/obrazy/ninja.webp", "fw": 299, "fh": 283, "n": 31, "fps": 12, "stand_h": 300, "feet": 0.9788},
];
[...Object.values(RUCHY), ...POSTACIE].forEach(a => { a.src += '?v=' + WERSJA; });

// postać wybrana na stronie startowej
function wybranaPostac() {
  let id = null;
  try { id = JSON.parse(localStorage.getItem('gry2d.postac')); } catch (e) { /* zostaje superbohater */ }
  return POSTACIE.find(p => p.id === id) || POSTACIE[0];
}

// Ruchy postaci, która ma nagrane tylko czekanie: te same klatki w innym tempie (resztę dodaje ozyw() w wspolne.js).
function ruchyZCzekania(p) {
  const r = (fps, loop) => ({ ...p, fps, loop });
  return { idle: r(p.fps, true), run: r(24, true), jump: r(p.n / 1.1, false), cheer: r(p.n / 3, false), sad: r(p.n / 1.3, true) };
}

// wszyscy = true: gościem może być każda postać, wybrana jest pierwsza; inaczej sześcioro stałych gości,
// a za wybraną postać (żeby nie było jej dwa razy) wchodzi superbohater
function zasoby(tlo, ruchy, wszyscy = false) {
  const ja = wybranaPostac(), bohater = POSTACIE[0];
  const wszystkieRuchy = ja === bohater ? RUCHY : ruchyZCzekania(ja);
  return {
    bg: '../wspolne/obrazy/' + tlo + '.webp?v=' + WERSJA,
    anims: Object.fromEntries(ruchy.map(k => [k, wszystkieRuchy[k]])),
    customers: wszyscy ? [ja, ...POSTACIE.filter(p => p !== ja)] : POSTACIE.slice(1, 7).map(p => (p === ja ? bohater : p)),
    udawanyRuch: ja !== bohater,
    dom: '../',
  };
}
