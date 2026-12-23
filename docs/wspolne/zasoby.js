// Arkusze klatek: superbohater i sześcioro przyjaciół. Gra wybiera tło i ruchy, których potrzebuje.
const RUCHY = {
  idle: {"src": "../wspolne/obrazy/bohater-idle.webp", "fw": 294, "fh": 395, "n": 38, "fps": 15, "loop": true, "stand_h": 348, "feet": 0.9696},
  run: {"src": "../wspolne/obrazy/bohater-run.webp", "fw": 294, "fh": 395, "n": 28, "fps": 24, "loop": true, "stand_h": 348, "feet": 0.9696},
  jump: {"src": "../wspolne/obrazy/bohater-jump.webp", "fw": 294, "fh": 395, "n": 33, "fps": 30, "loop": false, "stand_h": 348, "feet": 0.9696},
  cheer: {"src": "../wspolne/obrazy/bohater-cheer.webp", "fw": 294, "fh": 395, "n": 48, "fps": 15, "loop": false, "stand_h": 348, "feet": 0.9696},
  sad: {"src": "../wspolne/obrazy/bohater-idle.webp", "fw": 294, "fh": 395, "n": 38, "fps": 15, "loop": true, "stand_h": 348, "feet": 0.9696},
};
const PRZYJACIELE_ARKUSZE = [
  {"src": "../wspolne/obrazy/lisek.webp", "fw": 223, "fh": 299, "n": 29, "fps": 12, "stand_h": 286, "feet": 0.9799},
  {"src": "../wspolne/obrazy/dino.webp", "fw": 213, "fh": 312, "n": 28, "fps": 12, "stand_h": 300, "feet": 0.9808},
  {"src": "../wspolne/obrazy/kotek.webp", "fw": 168, "fh": 319, "n": 28, "fps": 12, "stand_h": 307, "feet": 0.9812},
  {"src": "../wspolne/obrazy/kucharz.webp", "fw": 207, "fh": 328, "n": 37, "fps": 12, "stand_h": 316, "feet": 0.9817},
  {"src": "../wspolne/obrazy/pirat.webp", "fw": 183, "fh": 323, "n": 28, "fps": 12, "stand_h": 310, "feet": 0.9814},
  {"src": "../wspolne/obrazy/wrozka.webp", "fw": 236, "fh": 283, "n": 30, "fps": 12, "stand_h": 271, "feet": 0.9788},
];
function zasoby(tlo, ruchy) {
  return {
    bg: '../wspolne/obrazy/' + tlo + '.webp',
    anims: Object.fromEntries(ruchy.map(k => [k, RUCHY[k]])),
    customers: PRZYJACIELE_ARKUSZE,
    dom: '../',
  };
}
