// Wspólne dla wszystkich gier: dźwięk, cicha muzyka, czytanie na głos, przyjaciele (postacie w ruchu), rekordy.
/* global Phaser, ASSETS */

// gdy przeglądarka nie daje pamięci (np. gra w ramce), wyniki trzymamy do zamknięcia strony
const podreczna = {};
const pamiec = {
  get(k, d) {
    if (k in podreczna) return podreczna[k];
    try { const v = localStorage.getItem('gry2d.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set(k, v) { podreczna[k] = v; try { localStorage.setItem('gry2d.' + k, JSON.stringify(v)); } catch (e) { /* zostaje podręczna */ } },
};
// zapisuje najlepszy wynik; zwraca true, gdy pobito poprzedni
function rekord(k, v) { const old = pamiec.get('rekord.' + k, null); if (old === null || v > old) { pamiec.set('rekord.' + k, v); return old !== null; } return false; }

let actx = null, sndOut = null, cisza = pamiec.get('cisza', false);
function audio() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    sndOut = actx.createGain(); sndOut.gain.value = cisza ? 0 : 1; sndOut.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function nuta(f, t, d, type, vol) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(sndOut); o.start(t); o.stop(t + d + 0.02);
}
function beep(freqs, dur = 0.12, type = 'triangle', vol = 0.18) {
  if (cisza) return;
  try { audio(); const t0 = actx.currentTime; freqs.forEach((f, i) => nuta(f, t0 + i * dur, dur, type, vol)); } catch (e) { /* bez dźwięku */ }
}

// cicha melodia w tle: spokojne arpeggio C-Am-F-G z prostą melodią
const muzyka = { krok: 0, nast: 0, timer: null };
const AKORDY = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
const MELODIA = [659, 0, 784, 0, 880, 784, 659, 0, 523, 0, 659, 0, 587, 0, 0, 0, 698, 0, 880, 0, 784, 698, 659, 0, 587, 0, 494, 0, 587, 0, 0, 0];
function graj() {
  if (cisza || document.hidden || !actx || actx.state !== 'running') { muzyka.nast = 0; return; }
  if (muzyka.nast < actx.currentTime) muzyka.nast = actx.currentTime + 0.05;
  while (muzyka.nast < actx.currentTime + 0.4) {
    const k = muzyka.krok++, a = AKORDY[Math.floor(k / 8) % 4], t = muzyka.nast;
    nuta(a[[0, 1, 2, 1][k % 4]], t, 0.42, 'triangle', 0.018);
    if (k % 8 === 0) nuta(a[0] / 2, t, 1.6, 'sine', 0.035);
    const m = MELODIA[k % 32];
    if (m && Math.floor(k / 32) % 2 === 1) nuta(m, t, 0.5, 'sine', 0.022);
    muzyka.nast += 0.27;
  }
}
window.addEventListener('pointerdown', () => { try { audio(); if (!muzyka.timer) muzyka.timer = setInterval(graj, 150); } catch (e) { /* bez dźwięku */ } });

let ostatnie = '';
function say(text) {
  ostatnie = text;
  if (cisza) return;
  try {
    const s = window.speechSynthesis; if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pl-PL'; u.rate = 0.92;
    const v = s.getVoices().find(x => /^pl/i.test(x.lang));
    if (!v && s.getVoices().length) return; // bez polskiego głosu lepiej milczeć
    if (v) u.voice = v;
    s.speak(u);
  } catch (e) { /* brak */ }
}

// dymek czytany ponownie po dotknięciu; mały głośniczek w rogu podpowiada, że można
function czytajPoDotyku(dymek, g, w, h) {
  const x = w / 2 - 8, y = h / 2 - 6;
  g.fillStyle(0xffb703, 1); g.fillCircle(x, y, 22);
  g.fillStyle(0xffffff, 1); g.fillRect(x - 12, y - 5, 7, 10); g.fillTriangle(x - 9, y, x + 1, y - 11, x + 1, y + 11);
  g.lineStyle(3, 0xffffff, 1); g.beginPath(); g.arc(x + 1, y, 9, -0.9, 0.9); g.strokePath();
  dymek.setSize(w + 30, h + 30);
  if (dymek.input) dymek.removeInteractive(); else dymek.on('pointerdown', () => say(ostatnie));
  dymek.setInteractive({ useHandCursor: true });
}

// przycisk powrotu do strony z wyborem gier
function domek(scene, x, y, r) {
  const c = scene.add.container(x, y).setScrollFactor(0).setDepth(4000).setSize(r * 2.2, r * 2.2);
  const g = scene.add.graphics(), k = r / 38; c.add(g);
  g.fillStyle(0x000000, 0.2); g.fillCircle(0, 5, r);
  g.fillStyle(0x3a86c8, 1); g.fillCircle(0, 0, r);
  g.fillStyle(0xffffff, 1); g.fillTriangle(-23 * k, 0, 23 * k, 0, 0, -23 * k); g.fillRect(-15 * k, -1, 30 * k, 19 * k);
  g.fillStyle(0x3a86c8, 1); g.fillRect(-5 * k, 5 * k, 10 * k, 13 * k);
  c.setInteractive({ useHandCursor: true }).on('pointerup', () => { window.location.href = ASSETS.dom; });
  return c;
}

// przycisk głośnika, a obok niego (dx, dy) domek; w grach z menu domek jest tylko w menu
function glosnik(scene, x, y, r = 38, dx = 0, dy = -90, zDomkiem = true) {
  if (ASSETS.dom && zDomkiem) domek(scene, x + dx, y + dy, r);
  const c = scene.add.container(x, y).setScrollFactor(0).setDepth(4000).setSize(r * 2.4, r * 2.4);
  const g = scene.add.graphics(); c.add(g);
  const rys = () => {
    const k = r / 38;
    g.clear();
    g.fillStyle(0x000000, 0.2); g.fillCircle(0, 5, r);
    g.fillStyle(cisza ? 0x8d99ae : 0xffb703, 1); g.fillCircle(0, 0, r);
    g.fillStyle(0xffffff, 1); g.fillRect(-20 * k, -8 * k, 12 * k, 16 * k); g.fillTriangle(-14 * k, 0, 3 * k, -18 * k, 3 * k, 18 * k);
    g.lineStyle(5 * k, 0xffffff, 1);
    if (cisza) { g.lineBetween(10 * k, -9 * k, 24 * k, 9 * k); g.lineBetween(10 * k, 9 * k, 24 * k, -9 * k); }
    else { g.beginPath(); g.arc(4 * k, 0, 10 * k, -0.9, 0.9); g.strokePath(); g.beginPath(); g.arc(4 * k, 0, 19 * k, -0.9, 0.9); g.strokePath(); }
  };
  rys();
  c.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
    cisza = !cisza; pamiec.set('cisza', cisza);
    if (sndOut) sndOut.gain.value = cisza ? 0 : 1;
    if (cisza && window.speechSynthesis) window.speechSynthesis.cancel();
    rys();
  });
  return c;
}

// ---------- przyjaciele: postacie z pętlą ruchu w spoczynku ----------
const PRZYJACIELE = ASSETS.customers || [];
function wczytajPrzyjaciol(scene) { PRZYJACIELE.forEach((c, i) => scene.load.spritesheet('c' + i, c.src, { frameWidth: c.fw, frameHeight: c.fh })); }
function animujPrzyjaciol(scene) {
  PRZYJACIELE.forEach((c, i) => scene.anims.create({ key: 'c' + i, frames: scene.anims.generateFrameNumbers('c' + i, { start: 0, end: c.n - 1 }), frameRate: c.fps, repeat: -1 }));
}
function przyjaciel(scene, x, y, h, i) {
  const k = i % PRZYJACIELE.length, m = PRZYJACIELE[k];
  const s = scene.add.sprite(x, y, 'c' + k).setOrigin(0.5, m.feet).setScale(h / m.stand_h).play('c' + k);
  s.dom = y;
  // radosne podskoki
  s.hop = (n = 3, wys = 40) => scene.tweens.add({ targets: s, y: s.dom - wys, duration: 200, yoyo: true, repeat: n - 1, ease: 'Quad.out' });
  return s;
}

// ---------- ruch bohatera, który ma nagrane tylko czekanie ----------
// Superbohater ma prawdziwy bieg, skok i radość. Pozostałe postacie na razie nie, więc ich ruch udajemy:
// bieg to pochylenie i drobne podskoki, skok i radość to unoszenie. Zmieniamy tylko punkt zaczepienia i kąt,
// żeby nie wchodzić w drogę przesunięciom, które ustawiają gry.
const RUCH_SKOK = 1.1; // sekundy, tyle samo trwa nagrany skok superbohatera
function ozyw(s, skok = 0.42) {
  if (!ASSETS.udawanyRuch) return s;
  const m = ASSETS.anims.idle, sc = s.scene;
  let klucz = 'idle', start = 0, kat = 0;
  const krok = czas => {
    const teraz = s.anims.currentAnim ? s.anims.currentAnim.key : 'idle';
    if (teraz !== klucz) { klucz = teraz; start = czas; }
    const t = (czas - start) / 1000, strona = s.flipX ? -1 : 1;
    let wys = 0, cel = 0;
    if (klucz === 'run') { wys = Math.abs(Math.sin(t * 11)) * 0.07; cel = strona * (9 + Math.sin(t * 11) * 3); }
    if (klucz === 'jump') { const p = Phaser.Math.Clamp((t / RUCH_SKOK - 0.15) / 0.65, 0, 1); wys = 4 * p * (1 - p) * skok; cel = strona * (p > 0 && p < 1 ? 10 * Math.cos(p * Math.PI) : 0); }
    if (klucz === 'cheer' && t < 2.1) { wys = Math.abs(Math.sin(t / 0.7 * Math.PI)) * 0.2; cel = Math.sin(t / 0.7 * Math.PI) * 7; }
    if (klucz === 'sad') cel = Math.sin(t * 22) * 5 * Math.max(0, 1 - t / 0.7);
    kat += (cel - kat) * 0.3;
    s.setAngle(kat).setOrigin(0.5, m.feet + wys * m.stand_h / m.fh);
  };
  sc.events.on('update', krok);
  s.once('destroy', () => sc.events.off('update', krok));
  return s;
}

// serduszka i gwiazdki nad postacią
function serca(scene, x, y, n = 9) {
  for (let i = 0; i < n; i++) {
    const t = scene.add.text(x + Phaser.Math.Between(-80, 80), y + Phaser.Math.Between(0, 70), i % 3 ? '♥' : '★', { fontFamily: 'Arial, sans-serif', fontSize: Phaser.Math.Between(34, 58) + 'px', color: ['#ff6b8b', '#ffd166', '#ff8fab'][i % 3], stroke: '#ffffff', strokeThickness: 5 }).setOrigin(0.5).setDepth(1600);
    scene.tweens.add({ targets: t, y: t.y - Phaser.Math.Between(110, 200), x: t.x + Phaser.Math.Between(-60, 60), alpha: 0, angle: Phaser.Math.Between(-40, 40), duration: Phaser.Math.Between(900, 1500), ease: 'Cubic.out', onComplete: () => t.destroy() });
  }
}

// trzy gwiazdki wpadające po kolei
function trzyGwiazdki(scene, x, y, ile, size = 120, parent = null, depth = 5100) {
  for (let i = 0; i < 3; i++) {
    const on = i < ile;
    const s = scene.add.star(x + (i - 1) * size * 1.15, y - (i === 1 ? size * 0.12 : 0), 5, size * 0.24, size * 0.52, on ? 0xffd23f : 0xdde3ea).setStrokeStyle(6, on ? 0xe09f00 : 0xc3ccd6).setScrollFactor(0).setDepth(depth).setScale(0);
    if (parent) parent.add(s);
    scene.tweens.add({ targets: s, scale: 1, angle: { from: -90, to: 0 }, duration: 420, delay: 250 + i * 260, ease: 'Back.out', onStart: () => { if (on) beep([659 + i * 160, 988 + i * 160], 0.08); } });
  }
}
function odmiana(n, jeden, kilka, wiele) {
  if (n === 1) return jeden;
  const d = n % 10, s = n % 100;
  return d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? kilka : wiele;
}
const zlotych = n => `${n} ${odmiana(n, 'złoty', 'złote', 'złotych')}`;

// kula z miękkim cieniowaniem: od ciemnego brzegu do jasnego środka przesuniętego ku światłu
function kula(g, x, y, r, ciemny, jasny, n = 7) {
  const a = Phaser.Display.Color.IntegerToColor(ciemny), b = Phaser.Display.Color.IntegerToColor(jasny);
  for (let i = 0; i < n; i++) {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, n - 1, i), k = 1 - i / n;
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
    g.fillCircle(x - r * 0.3 * (1 - k), y - r * 0.36 * (1 - k), r * k);
  }
}
// pas z pionowym cieniowaniem (np. kłoda, ziemia)
function pas(g, x, y, w, h, gora, dol, n = 8) {
  const a = Phaser.Display.Color.IntegerToColor(gora), b = Phaser.Display.Color.IntegerToColor(dol);
  for (let i = 0; i < n; i++) {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, n - 1, i);
    g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1); g.fillRect(x, y + h * i / n, w, h / n + 1);
  }
}
