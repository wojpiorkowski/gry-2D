// Stacja zegarowa: gra w Phaserze 4 (odczytywanie i ustawianie zegara).
// Przyjaciel mówi, o której odjeżdża, dziecko obraca wskazówki, a pociąg wjeżdża na peron.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const CX = 930, CY = 400, R = 250;          // zegar
const RAIL_Y = 836;                         // szyny
const FR_X = 270, FR_Y = 742, FR_H = 380;   // przyjaciel na peronie
const RUNDY = 6;

const SFX = {
  tap: () => beep([880], 0.04, 'sine', 0.1),
  tick: () => beep([1500], 0.025, 'square', 0.03),
  good: () => beep([784, 988, 1319, 1568], 0.09, 'triangle', 0.2),
  bad: () => beep([300, 220], 0.16, 'sawtooth', 0.09),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
  gwizdek: () => { beep([740], 0.35, 'sine', 0.14); beep([932], 0.35, 'sine', 0.1); },
  buch: () => beep([140], 0.09, 'sawtooth', 0.05),
};

// ---------- godziny po polsku ----------
const MIAN = ['', 'pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta', 'siódma', 'ósma', 'dziewiąta', 'dziesiąta', 'jedenasta', 'dwunasta'];
const DOP = ['', 'pierwszej', 'drugiej', 'trzeciej', 'czwartej', 'piątej', 'szóstej', 'siódmej', 'ósmej', 'dziewiątej', 'dziesiątej', 'jedenastej', 'dwunastej'];
const nast = h => h % 12 + 1;
// „o …”: miejscownik ma tę samą formę co dopełniacz
function slownie(h, m) {
  if (m === 0) return 'o ' + DOP[h];
  if (m === 30) return 'o wpół do ' + DOP[nast(h)];
  if (m === 15) return 'kwadrans po ' + DOP[h];
  if (m === 45) return 'za kwadrans ' + MIAN[nast(h)];
  if (m < 30) return `${LICZ[m]} po ${DOP[h]}`;
  return `za ${LICZB[60 - m]} ${MIAN[nast(h)]}`;
}
const LICZ = { 5: 'pięć', 10: 'dziesięć', 20: 'dwadzieścia', 25: 'dwadzieścia pięć' };
const LICZB = LICZ;
const cyfry = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
const wielka = t => t[0].toUpperCase() + t.slice(1);

// poziomy: jakie minuty i jaki krok wskazówki
const POZIOMY = [
  { id: 'pelne', name: 'pełne godziny', min: [0], krok: 60, col: 0x52b788 },
  { id: 'pol', name: 'i wpół do', min: [0, 30, 30], krok: 30, col: 0x457b9d },
  { id: 'kwadrans', name: 'i kwadranse', min: [15, 45, 30, 15, 45, 0], krok: 15, col: 0xe76f51 },
  { id: 'minuty', name: 'co 5 minut', min: [5, 10, 20, 25, 35, 40, 50, 55], krok: 5, col: 0x9b5de5 },
];

function button(scene, x, y, w, h, label, col, onTap, size = 60) {
  const b = scene.add.container(x, y).setSize(w, h).setDepth(1000);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.2); g.fillRoundedRect(-w / 2, -h / 2 + 7, w, h, 28);
  g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 28);
  g.fillStyle(0xffffff, 0.22); g.fillRoundedRect(-w / 2 + 12, -h / 2 + 7, w - 24, h * 0.26, 14);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: '#ffffff', stroke: '#00000040', strokeThickness: 6 }).setOrigin(0.5);
  b.add([g, t]); b.label = t;
  b.setInteractive({ useHandCursor: true });
  b.on('pointerdown', () => {
    if (b.disabled) return;
    SFX.tap();
    scene.tweens.add({ targets: b, scaleX: 0.92, scaleY: 0.88, duration: 70, yoyo: true, ease: 'Quad.out' });
    onTap();
  });
  b.setEnabled = on => { b.disabled = !on; b.setAlpha(on ? 1 : 0.45); };
  return b;
}
const napis = (s, x, y, t, size, col = '#1d3557', extra = {}) => s.add.text(x, y, t, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: col, align: 'center', ...extra }).setOrigin(0.5);

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    wczytajPrzyjaciol(this);
    this.load.image('bg', ASSETS.bg);
    for (const [key, a] of Object.entries(ASSETS.anims)) this.load.spritesheet(key, a.src, { frameWidth: a.fw, frameHeight: a.fh });
  }
  create() {
    animujPrzyjaciol(this);
    for (const [key, a] of Object.entries(ASSETS.anims)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: a.n - 1 }), frameRate: a.fps, repeat: a.loop ? -1 : 0 });
    }
    this.scene.start('menu');
  }
}

class Menu extends Phaser.Scene {
  constructor() { super('menu'); }
  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xeef2f8);
    const a = ASSETS.anims.idle;
    this.add.sprite(330, 800, 'idle').setOrigin(0.5, a.feet).setScale(430 / a.stand_h).play('idle');
    przyjaciel(this, 610, 810, 320, Phaser.Math.Between(0, 5));
    napis(this, 1080, 130, 'Stacja zegarowa', 80, '#ffffff', { stroke: '#1d3557', strokeThickness: 14 });
    napis(this, 1080, 228, 'Ustaw zegar, żeby pociąg przyjechał na czas!', 36, '#1d3557', { stroke: '#ffffff', strokeThickness: 9 });
    glosnik(this, 70, H - 70);
    POZIOMY.forEach((p, i) => {
      const y = 350 + i * 130;
      button(this, 1040, y, 470, 108, p.name, p.col, () => this.scene.start('stacja', { poziom: i }), 46);
      const best = pamiec.get('zegar.' + p.id, 0);
      for (let j = 0; j < 3; j++) this.add.star(1322 + j * 64, y, 5, 13, 28, j < best ? 0xffd23f : 0xffffff, j < best ? 1 : 0.55).setStrokeStyle(4, j < best ? 0xe09f00 : 0x9fb3c8);
    });
  }
}

class Stacja extends Phaser.Scene {
  constructor() { super('stacja'); }
  init(d) { this.jedzie = false; this.trzyma = null; this.cel = null; this.poziom = d.poziom || 0; this.P = POZIOMY[this.poziom]; }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xe6ecf5);
    this.rysujPeron();
    this.pociag = this.zrobPociag(-1500);
    this.rysujZegar();

    // HUD
    this.info = this.add.text(40, 30, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 10 }).setDepth(50);
    this.gw = this.add.text(W - 40, 30, '', { fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: '#ffd166', stroke: '#1d3557', strokeThickness: 10 }).setOrigin(1, 0).setDepth(50);
    glosnik(this, W - 70, 150, 34, 0, 0, false);
    button(this, W - 70, 240, 92, 76, '☰', 0x457b9d, () => this.scene.start('menu'), 40);
    this.ok = button(this, 1400, 610, 300, 120, 'Odjazd!', 0x2d9d5a, () => this.sprawdz(), 54);
    this.pomoc = button(this, 1400, 480, 220, 84, 'Pomoc', 0xf4a261, () => this.podpowiedz(), 38);

    // dymek przyjaciela
    this.dymek = this.add.container(300, 215).setDepth(60).setVisible(false);
    this.dG = this.add.graphics(); this.dT = napis(this, 0, 0, '', 40, '#1d3557', { wordWrap: { width: 440 }, lineSpacing: 6 });
    this.dymek.add([this.dG, this.dT]);

    this.kolej = Phaser.Utils.Array.Shuffle(PRZYJACIELE.map((_, i) => i));
    this.nr = 0; this.gwiazdki = 0; this.busy = true; this.uzyte = [];
    this.input.keyboard.on('keydown-RIGHT', () => this.krok(1));
    this.input.keyboard.on('keydown-LEFT', () => this.krok(-1));
    this.input.keyboard.on('keydown-ENTER', () => this.sprawdz());
    this.ustaw(12 * 60 - 0);
    this.nastepny();
  }

  rysujPeron() {
    const g = this.add.graphics().setDepth(1);
    // peron
    g.fillStyle(0xe9d8c3, 1); g.fillRect(0, 716, W, 60);
    g.fillStyle(0xffffff, 0.35); g.fillRect(0, 716, W, 8);
    g.fillStyle(0xffc93c, 1); g.fillRect(0, 758, W, 10);
    g.fillStyle(0xb79a7c, 1); g.fillRect(0, 768, W, 22);
    for (let x = 0; x < W; x += 100) { g.fillStyle(0x000000, 0.06); g.fillRect(x, 724, 3, 34); }
    // tory
    g.fillStyle(0x7a6a5c, 1); g.fillRect(0, 790, W, 110);
    for (let i = 0; i < 60; i++) { g.fillStyle(i % 2 ? 0x8d7c6c : 0x6a5b4e, 1); g.fillCircle((i * 97) % W, 800 + (i * 41) % 96, 7 + i % 5); }
    for (let x = 10; x < W; x += 74) { g.fillStyle(0x5b3a22, 1); g.fillRoundedRect(x, RAIL_Y - 4, 34, 44, 5); }
    g.fillStyle(0xc9d1da, 1); g.fillRect(0, RAIL_Y, W, 9); g.fillRect(0, RAIL_Y + 26, W, 9);
  }

  zrobPociag(x) {
    const c = this.add.container(x, RAIL_Y).setDepth(30);
    const g = this.add.graphics(); c.add(g);
    this.kola = [];
    const kolo = (kx, r) => {
      const k = this.add.graphics({ x: kx, y: -r + 8 });
      k.fillStyle(0x2b2d42, 1); k.fillCircle(0, 0, r); k.fillStyle(0xffd166, 1); k.fillCircle(0, 0, r * 0.62);
      k.lineStyle(6, 0x2b2d42, 1); k.lineBetween(-r * 0.6, 0, r * 0.6, 0); k.lineBetween(0, -r * 0.6, 0, r * 0.6); k.fillCircle(0, 0, r * 0.18);
      c.add(k); this.kola.push(k);
    };
    // dwa otwarte wagoniki
    [[-640, 0x457b9d, 0xa8dadc], [-330, 0x52b788, 0xb7e4c7]].forEach(([wx, a, b]) => {
      g.fillStyle(0x2b2d42, 1); g.fillRect(wx + 135, -48, 60, 10);
      g.fillStyle(a, 1); g.fillRoundedRect(wx - 140, -140, 280, 104, 22);
      g.fillStyle(b, 1); g.fillRoundedRect(wx - 122, -118, 244, 28, 12);
      g.fillStyle(0xffffff, 0.25); g.fillRoundedRect(wx - 130, -136, 260, 12, 6);
    });
    // lokomotywa
    g.fillStyle(0xe63946, 1); g.fillRoundedRect(-150, -150, 330, 116, 26);
    g.fillStyle(0xc1121f, 1); g.fillRoundedRect(-160, -262, 150, 220, 20);
    g.fillStyle(0xbfe3ff, 1); g.fillRoundedRect(-136, -236, 100, 78, 12);
    g.fillStyle(0xffd166, 1); g.fillRoundedRect(-178, -282, 186, 28, 14);
    g.fillStyle(0x2b2d42, 1); g.fillRoundedRect(86, -216, 46, 72, 8); g.fillRoundedRect(74, -230, 70, 22, 10);
    g.fillStyle(0xffd166, 1); g.fillEllipse(34, -150, 60, 44); g.fillCircle(176, -104, 20);
    g.fillStyle(0xffffff, 0.25); g.fillRoundedRect(-4, -144, 176, 16, 8);
    g.fillStyle(0xffd166, 1); g.fillTriangle(176, -40, 236, 4, 176, 4);
    g.fillStyle(0xffffff, 1); g.fillCircle(150, -88, 0);
    [-720, -560, -410, -250].forEach(k => kolo(k, 27));
    kolo(-100, 44); kolo(10, 34); kolo(110, 34);
    c.komin = [108, -236];
    return c;
  }

  dym(n = 1) {
    for (let i = 0; i < n; i++) {
      const p = this.add.circle(this.pociag.x + this.pociag.komin[0], RAIL_Y + this.pociag.komin[1], 16, 0xffffff, 0.85).setDepth(29);
      this.tweens.add({ targets: p, x: p.x - Phaser.Math.Between(40, 120), y: p.y - Phaser.Math.Between(90, 170), scale: 2.8, alpha: 0, duration: 1300, delay: i * 90, onComplete: () => p.destroy() });
    }
  }

  // ---------- zegar ----------
  rysujZegar() {
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x5b3a22, 1); g.fillRect(CX - 16, CY + R, 32, 722 - CY - R);
    g.fillStyle(0x000000, 0.2); g.fillCircle(CX, CY + 10, R + 30);
    g.fillStyle(0x8a4f22, 1); g.fillCircle(CX, CY, R + 30);
    g.fillStyle(0xffc93c, 1); g.fillCircle(CX, CY, R + 14);
    g.fillStyle(0xfffdf5, 1); g.fillCircle(CX, CY, R);
    for (let i = 0; i < 60; i++) {
      const a = i * 6 * Math.PI / 180, big = i % 5 === 0;
      g.lineStyle(big ? 8 : 3, big ? 0x1d3557 : 0x9aa5b1, 1);
      g.lineBetween(CX + Math.sin(a) * (R - 8), CY - Math.cos(a) * (R - 8), CX + Math.sin(a) * (R - (big ? 28 : 18)), CY - Math.cos(a) * (R - (big ? 28 : 18)));
    }
    for (let h = 1; h <= 12; h++) {
      const a = h * 30 * Math.PI / 180;
      napis(this, CX + Math.sin(a) * (R - 58), CY - Math.cos(a) * (R - 58), String(h), 48, '#1d3557').setDepth(6);
    }
    // liczby minut na obwodzie (pokazywane jako pomoc)
    this.minuty = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * Math.PI / 180;
      const c = this.add.container(CX + Math.sin(a) * (R + 16), CY - Math.cos(a) * (R + 16)).setDepth(7);
      const k = this.add.circle(0, 0, 26, 0x457b9d).setStrokeStyle(3, 0xffffff);
      c.add([k, napis(this, 0, 0, String(i * 5), 26, '#ffffff')]);
      c.setVisible(this.P.krok === 5); this.minuty.push(c);
    }
    this.wsk = this.add.graphics().setDepth(8);
    // niewidoczne pole do łapania wskazówek
    const pole = this.add.circle(CX, CY, R + 40, 0xffffff, 0.001).setDepth(9).setInteractive({ useHandCursor: true, draggable: false });
    pole.on('pointerdown', p => { if (this.busy) return; this.chwyc(p); });
    this.input.on('pointermove', p => { if (this.trzyma && p.isDown) this.ciagnij(p); });
    this.input.on('pointerup', () => this.pusc());
    this.input.on('gameout', () => this.pusc());
  }

  // czas w minutach 0..719; wskazówki rysowane ze stanu
  ustaw(t) {
    this.t = ((t % 720) + 720) % 720;
    const g = this.wsk; g.clear();
    const am = (this.t % 60) * 6 * Math.PI / 180, ah = this.t * 0.5 * Math.PI / 180;
    const rys = (a, len, w, col, chwyt) => {
      const x = CX + Math.sin(a) * len, y = CY - Math.cos(a) * len;
      g.lineStyle(w + 8, 0xffffff, 0.9); g.lineBetween(CX, CY, x, y);
      g.lineStyle(w, col, 1); g.lineBetween(CX - Math.sin(a) * 24, CY + Math.cos(a) * 24, x, y);
      g.fillStyle(col, 1); g.fillCircle(x, y, chwyt); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, chwyt * 0.45);
    };
    rys(ah, 122, 20, 0xe63946, 24);
    rys(am, 186, 13, 0x457b9d, 22);
    g.fillStyle(0x1d3557, 1); g.fillCircle(CX, CY, 18); g.fillStyle(0xffd166, 1); g.fillCircle(CX, CY, 8);
  }
  krok(k) { if (this.busy) return; SFX.tick(); this.ustaw(Math.round(this.t / this.P.krok) * this.P.krok + k * this.P.krok); }

  kat(p) { return ((Math.atan2(p.worldX - CX, CY - p.worldY) * 180 / Math.PI) + 360) % 360; }
  chwyc(p) {
    // bliższa wskazówka wygrywa: porównujemy odległość od końcówek
    const am = (this.t % 60) * 6 * Math.PI / 180, ah = this.t * 0.5 * Math.PI / 180;
    const d = (a, l) => Math.hypot(p.worldX - CX - Math.sin(a) * l, p.worldY - CY + Math.cos(a) * l);
    const r = Math.hypot(p.worldX - CX, p.worldY - CY);
    if (r < 26) return;
    this.trzyma = this.P.krok === 60 ? 'h' : d(ah, 122) < d(am, 186) ? 'h' : 'm';
    this.ciagnij(p);
  }
  ciagnij(p) {
    const a = this.kat(p), przed = this.t;
    if (this.trzyma === 'h') {
      // krótka wskazówka: przeskakuje o pełne godziny, minuty zostają
      const m = this.t % 60, h = Math.round((a - m * 0.5) / 30);
      this.ustaw(((h % 12) + 12) % 12 * 60 + m);
    } else {
      // długa wskazówka: przejście przez 12 zmienia też godzinę
      const m = Math.round(a / 6 / this.P.krok) * this.P.krok % 60, stare = this.t % 60;
      let h = Math.floor(this.t / 60);
      if (stare >= 45 && m <= 15) h++; else if (stare <= 15 && m >= 45) h--;
      this.ustaw(h * 60 + m);
    }
    if (this.t !== przed) SFX.tick();
  }
  pusc() { this.trzyma = null; }

  // ---------- przebieg ----------
  hud() { this.info.setText(`Pasażer ${Math.min(this.nr + 1, RUNDY)} z ${RUNDY}`); this.gw.setText('★ ' + this.gwiazdki); }

  mow(text, col = 0xffffff) {
    this.dT.setText(text);
    const w = Math.max(280, this.dT.width + 64), h = this.dT.height + 48, g = this.dG;
    g.clear();
    g.fillStyle(0x000000, 0.15); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 28);
    g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 28);
    g.fillTriangle(-50, h / 2 - 4, 0, h / 2 - 4, -40, h / 2 + 36);
    czytajPoDotyku(this.dymek, g, w, h);
    this.dymek.setVisible(true).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: this.dymek, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
  }

  losuj() {
    for (let i = 0; i < 200; i++) {
      const h = Phaser.Math.Between(1, 12), m = this.P.min[(this.nr + i) % this.P.min.length];
      const t = (h % 12) * 60 + m;
      if (this.uzyte.includes(t) || t === this.t) continue;
      this.uzyte.push(t); return { h, m, t };
    }
    return { h: 3, m: 0, t: 180 };
  }

  nastepny() {
    this.busy = true; this.proby = 0; this.hud();
    this.minuty.forEach(c => c.setVisible(this.P.krok === 5));
    this.cel = this.losuj();
    // co trzeci pasażer pokazuje bilet z cyframi zamiast słów
    this.bilet = this.nr % 3 === 2;
    const f = this.fr = przyjaciel(this, -200, FR_Y, FR_H, this.kolej[this.nr % this.kolej.length]).setDepth(20);
    this.tweens.add({ targets: f, x: FR_X, duration: 1000, ease: 'Sine.out' });
    this.tweens.add({ targets: f, y: FR_Y - 20, duration: 170, yoyo: true, repeat: 2, ease: 'Sine.out' });
    this.time.delayedCall(1050, () => {
      const s = slownie(this.cel.h, this.cel.m);
      this.pytanie = this.bilet ? `Na bilecie mam:\n${cyfry(this.cel.h, this.cel.m)}` : `Mój pociąg będzie\n${s}.`;
      this.mow(this.pytanie);
      say(this.bilet ? 'Taką godzinę mam na bilecie. Ustaw zegar!' : `Mój pociąg będzie ${s}.`);
      this.ok.setVisible(true); this.pomoc.setVisible(true);
      this.ok.setEnabled(true); this.pomoc.setEnabled(true);
      this.busy = false;
    });
    this.ok.setEnabled(false); this.pomoc.setEnabled(false);
  }

  podpowiedz() {
    if (this.busy) return;
    const { h, m } = this.cel;
    let t;
    if (m === 0) t = `Długa na 12,\nkrótka na ${h}.`;
    else if (m === 30) t = `Długa na 6, krótka\nmiędzy ${h} a ${nast(h)}.`;
    else if (m === 15) t = `Długa na 3, krótka\ntuż za ${h}.`;
    else if (m === 45) t = `Długa na 9, krótka\nprawie na ${nast(h)}.`;
    else t = `Długa na ${m / 5} (${m} minut),\nkrótka między ${h} a ${nast(h)}.`;
    this.minuty.forEach(c => c.setVisible(this.P.krok < 60));
    this.mow(t, 0xfff3d6);
    say(t.replace('\n', ' '));
    this.time.delayedCall(4200, () => { if (!this.busy && this.dT.text === t) this.mow(this.pytanie); });
  }

  sprawdz() {
    if (this.busy || !this.cel) return;
    this.pusc(); this.proby++;
    const { h, m, t } = this.cel;
    if (this.t !== t) {
      SFX.bad();
      const mh = Math.floor(this.t / 60) || 12, mm = this.t % 60;
      const godz = mh === h, minut = mm === m;
      const rada = godz ? 'Popraw długą wskazówkę.' : minut ? 'Popraw krótką wskazówkę.' : 'Spróbuj jeszcze raz!';
      const jest = `Teraz jest ${cyfry(mh, mm)}.\n${rada}`;
      this.mow(jest, 0xffe5e5);
      say(`Teraz zegar pokazuje inną godzinę. ${rada}`);
      this.tweens.add({ targets: this.fr, angle: { from: -4, to: 4 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => this.fr.setAngle(0) });
      this.time.delayedCall(3200, () => { if (!this.busy && this.dT.text === jest) { if (this.proby >= 2) this.podpowiedz(); else this.mow(this.pytanie); } });
      return;
    }
    this.busy = true;
    this.ok.setEnabled(false); this.pomoc.setEnabled(false);
    if (this.proby === 1) { this.gwiazdki++; }
    this.hud(); SFX.good();
    this.mow(`Tak! Jest ${cyfry(h, m)},\n${m === 0 ? MIAN[h] : slownie(h, m).replace('o wpół', 'wpół')}.`, 0xd8f3dc);
    say(`Tak! ${wielka(m === 0 ? MIAN[h] : slownie(h, m).replace('o wpół', 'wpół'))}.`);
    this.fr.hop(3, 40); serca(this, FR_X, FR_Y - FR_H - 10, 7);
    this.time.delayedCall(1300, () => this.odjazd());
  }

  // pociąg wjeżdża, przyjaciel wskakuje do wagonika i odjeżdża
  odjazd() {
    this.ok.setVisible(false); this.pomoc.setVisible(false);
    SFX.gwizdek();
    const p = this.pociag; p.x = -300;
    const stop = FR_X + 480 + 160;
    this.jedzie = true;
    this.tweens.add({
      targets: p, x: stop, duration: 1700, ease: 'Cubic.out',
      onComplete: () => {
        this.jedzie = false;
        const f = this.fr, wx = p.x - 330;
        this.dymek.setVisible(false);
        f.setDepth(28);
        this.tweens.add({ targets: f, x: wx, duration: 520, ease: 'Sine.inOut' });
        this.tweens.add({ targets: f, scale: f.scale * 0.72, duration: 520 });
        this.tweens.chain({ targets: f, tweens: [{ y: FR_Y - 130, duration: 260, ease: 'Quad.out' }, { y: RAIL_Y - 64, duration: 260, ease: 'Quad.in' }] });
        this.time.delayedCall(700, () => {
          SFX.gwizdek(); this.jedzie = true;
          this.tweens.add({ targets: p, x: W + 1000, duration: 2000, ease: 'Cubic.in' });
          this.tweens.add({ targets: f, x: W + 670, duration: 2000, ease: 'Cubic.in', onComplete: () => {
            this.jedzie = false; f.destroy(); this.nr++;
            if (this.nr >= RUNDY) this.koniec(); else this.nastepny();
          } });
        });
      },
    });
  }

  koniec() {
    SFX.win();
    const ile = this.gwiazdki >= RUNDY ? 3 : this.gwiazdki >= RUNDY - 2 ? 2 : 1;
    if (ile > pamiec.get('zegar.' + this.P.id, 0)) pamiec.set('zegar.' + this.P.id, ile);
    this.add.rectangle(0, 0, W, H, 0x1d3557, 0.5).setOrigin(0).setDepth(2000).setInteractive();
    const g = this.add.graphics().setDepth(2001);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(560, 130, 900, 620, 44);
    g.lineStyle(8, 0xffb703, 1); g.strokeRoundedRect(560, 130, 900, 620, 44);
    const a = ASSETS.anims.cheer;
    const s = ozyw(this.add.sprite(300, 800, 'cheer')).setOrigin(0.5, a.feet).setScale(480 / a.stand_h).setDepth(2001).play('cheer');
    s.on('animationcomplete', x => { if (x.key === 'cheer') s.play('idle'); });
    const X = 1010;
    napis(this, X, 215, 'Wszyscy odjechali!', 62, '#1d3557').setDepth(2002);
    trzyGwiazdki(this, X, 360, ile, 140, null, 2002);
    napis(this, X, 500, `Dobry czas za pierwszym razem: ${this.gwiazdki} z ${RUNDY}`, 36, '#457b9d').setDepth(2002);
    const dalej = ile >= 2 && this.poziom < POZIOMY.length - 1;
    button(this, X - 215, 640, 390, 116, dalej ? 'Trudniejszy' : 'Jeszcze raz', 0x2d9d5a, () => this.scene.restart({ poziom: this.poziom + (dalej ? 1 : 0) }), 48).setDepth(2003);
    button(this, X + 215, 640, 390, 116, 'Menu', 0x457b9d, () => this.scene.start('menu'), 48).setDepth(2003);
    say(ile === 3 ? 'Brawo! Wszystkie pociągi odjechały na czas!' : 'Brawo! Wszyscy odjechali!');
  }

  update(time) {
    if (this.jedzie) {
      this.kola.forEach(k => { k.rotation += 0.13; });
      if (time - (this.ostDym || 0) > 170) { this.ostDym = time; this.dym(); SFX.buch(); }
    }
  }
}

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Menu, Stacja],
  });
});
