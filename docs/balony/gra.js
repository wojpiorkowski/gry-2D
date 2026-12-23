// Balonowy wyścig: gra w Phaserze 4 (dopełnianie do liczby, dla 1 lub 2 graczy przy jednej tablicy).
// Każdy gracz łączy dwie kule, które razem dają liczbę z tabliczki. Każda para unosi jego balon.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const PAR = 8;                 // ile par trzeba, żeby dolecieć do gwiazdy
const Y0 = 596, Y1 = 404;      // dół kosza na starcie i na mecie
const KOL = [0x3a86ff, 0xe63946], KOLJ = [0xa9cbff, 0xffb3b8];

const SFX = {
  tap: () => beep([880], 0.04, 'sine', 0.1),
  wybor: () => beep([700], 0.05, 'triangle', 0.1),
  good: () => beep([784, 1047, 1319], 0.07, 'triangle', 0.17),
  bad: () => beep([260, 200], 0.12, 'sawtooth', 0.08),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
  start: () => beep([523, 523, 1047], 0.22, 'triangle', 0.16),
};
const los = (a, b) => Phaser.Math.Between(a, b);
const wyb = a => a[Math.floor(Math.random() * a.length)];

// cele: suma do uzyskania i krok liczb
const CELE = [
  { id: '10', name: 'razem 10', col: 0x52b788, cel: () => 10, krok: 1 },
  { id: '20', name: 'razem 20', col: 0x457b9d, cel: () => 20, krok: 1 },
  { id: 'inne', name: 'od 11 do 18', col: 0xe76f51, cel: () => los(11, 18), krok: 1 },
  { id: '100', name: 'razem 100', col: 0x9b5de5, cel: () => 100, krok: 10 },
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
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xe9eef7);
    napis(this, 800, 92, 'Balonowy wyścig', 86, '#ffffff', { stroke: '#1d3557', strokeThickness: 15 });
    napis(this, 800, 184, 'Połącz dwie kule, które razem dają liczbę z tabliczki!', 36, '#1d3557', { stroke: '#ffffff', strokeThickness: 9 });
    glosnik(this, 800, 836, 38, 92, 0);
    Menu.kto = Menu.kto || [0, Phaser.Math.Between(1, PRZYJACIELE.length - 1)]; // 0 to postać wybrana na stronie startowej
    Menu.gracze = Menu.gracze || 2;
    // postacie graczy: kliknięcie zmienia
    this.post = [];
    [210, 1390].forEach((x, i) => {
      const e = this.add.ellipse(x, 742, 330, 70, KOL[i], 0.55);
      const rys = () => {
        if (this.post[i]) this.post[i].destroy();
        this.post[i] = przyjaciel(this, x, 748, 430, Menu.kto[i]).setInteractive({ useHandCursor: true });
        this.post[i].on('pointerdown', zmien); this.post[i].hop(1, 26);
      };
      const zmien = () => { SFX.tap(); do Menu.kto[i] = (Menu.kto[i] + 1) % PRZYJACIELE.length; while (Menu.kto[i] === Menu.kto[1 - i]); rys(); };
      rys();
      this['pod' + i] = button(this, x, 832, 300, 76, 'Zmień', KOL[i], zmien, 34);
    });
    // liczba graczy
    const b1 = button(this, 655, 290, 270, 96, '1 gracz', 0x2a9d8f, () => ust(1), 42), b2 = button(this, 945, 290, 270, 96, '2 graczy', 0x2a9d8f, () => ust(2), 42);
    const ram = this.add.graphics().setDepth(1001);
    const ust = n => {
      Menu.gracze = n; ram.clear(); ram.lineStyle(9, 0xffb703, 1); ram.strokeRoundedRect((n === 1 ? 655 : 945) - 139, 238, 278, 104, 32);
      b1.setAlpha(n === 1 ? 1 : 0.8); b2.setAlpha(n === 2 ? 1 : 0.8);
    };
    ust(Menu.gracze);
    CELE.forEach((c, i) => button(this, 800, 412 + i * 104, 520, 90, c.name, c.col, () => this.scene.start('wyscig', { cel: i }), 44));
  }
}

class Wyscig extends Phaser.Scene {
  constructor() { super('wyscig'); }
  init(d) { this.nr = d.cel || 0; this.C = CELE[this.nr]; }

  create() {
    this.input.addPointer(4);
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xeaf0f8);
    // chmury i meta
    const g = this.add.graphics();
    g.fillStyle(0x1d3557, 0.35); g.fillRoundedRect(20, 622, 745, 262, 36); g.fillRoundedRect(835, 622, 745, 262, 36);
    g.lineStyle(6, KOL[0], 1); g.strokeRoundedRect(20, 622, 745, 262, 36); g.lineStyle(6, KOL[1], 1); g.strokeRoundedRect(835, 622, 745, 262, 36);
    this.cel = this.C.cel();
    // tabliczka
    const t = this.add.graphics().setDepth(50);
    t.fillStyle(0x000000, 0.2); t.fillRoundedRect(650, 32, 300, 178, 36);
    t.fillStyle(0xffffff, 1); t.fillRoundedRect(650, 24, 300, 178, 36); t.lineStyle(8, 0xffb703, 1); t.strokeRoundedRect(650, 24, 300, 178, 36);
    napis(this, 800, 62, 'Razem', 36, '#457b9d').setDepth(51);
    this.celT = napis(this, 800, 134, String(this.cel), 100, '#e76f51').setDepth(51);
    // tor wysokości na środku
    const tor = this.add.graphics();
    tor.fillStyle(0xffffff, 0.75); tor.fillRoundedRect(793, 262, 14, 342, 7);
    this.metaS = this.add.star(800, 246, 5, 18, 40, 0xffd23f).setStrokeStyle(5, 0xe09f00).setDepth(5);
    this.tweens.add({ targets: this.metaS, scale: 1.18, duration: 600, yoyo: true, repeat: -1 });
    this.gr = [0, 1].map(i => this.zrobGracza(i));
    glosnik(this, 800, 838, 34, 0, 0, false);
    button(this, 800, 748, 60, 70, '☰', 0x457b9d, () => this.scene.start('menu'), 36);

    this.stan = 'start';
    this.gr.forEach(p => this.kule(p));
    if (Menu.gracze === 1) this.komputer();
    say(`Połącz dwie liczby, które razem dają ${this.cel}.`);
    ['3', '2', '1', 'Start!'].forEach((s, i) => this.time.delayedCall(500 + i * 700, () => {
      this.baner(s); if (i === 3) { this.stan = 'gra'; SFX.start(); } else SFX.wybor();
    }));
  }

  baner(t, col = '#e76f51', dl = 420) {
    const b = napis(this, 800, 400, t, 130, '#ffffff', { stroke: col, strokeThickness: 20 }).setDepth(900).setScale(0.4);
    this.tweens.add({ targets: b, scale: 1, duration: 230, ease: 'Back.out' });
    this.tweens.add({ targets: b, alpha: 0, delay: dl, duration: 240, onComplete: () => b.destroy() });
  }

  zrobGracza(i) {
    const x = i ? 1310 : 290, p = { i, x, pkt: 0, zle: 0, kule: [], sel: null, blok: false };
    const c = p.balon = this.add.container(x, Y0).setDepth(10).setScale(0.94);
    const g = this.add.graphics();
    // linki
    g.lineStyle(5, 0x8a5a3c, 1); [[-62, -118], [62, 118], [-28, -40], [28, 40]].forEach(([a, b]) => g.lineBetween(a, -62, b * 0.8, -218));
    // czasza w paski
    const r = 128, cy = -300;
    const pas = (k, kol) => { g.fillStyle(kol, 1); g.fillEllipse(0, cy, r * 2 * k, r * 2.04); };
    pas(1, KOL[i]); pas(0.72, 0xffffff); pas(0.4, KOL[i]);
    // miękki cień z prawej strony i światło z lewej
    for (let q = 0; q < 7; q++) { g.lineStyle(9, 0x1d1d4d, 0.075 - q * 0.009); g.beginPath(); g.arc(0, cy, r - 4 - q * 8, -0.75, 1.75); g.strokePath(); }
    g.fillStyle(0xffffff, 0.16); g.fillEllipse(-50, cy - 50, 74, 104); g.fillStyle(0xffffff, 0.3); g.fillEllipse(-56, cy - 58, 38, 62);
    g.fillStyle(KOL[i], 1); g.fillTriangle(-66, cy + 104, 66, cy + 104, 0, cy + 150); g.fillStyle(0xffd23f, 1); g.fillRoundedRect(-46, cy + 116, 92, 16, 8);
    c.add(g);
    const f = p.fr = przyjaciel(this, 8, 62, 250, Menu.kto[i]); f.dom = 62; { const m = PRZYJACIELE[Menu.kto[i]]; f.setCrop(0, 0, m.fw, m.fh * 0.74); } c.add(f);
    const k = this.add.graphics();
    k.fillStyle(0xa8642c, 1); k.fillRoundedRect(-80, -66, 160, 72, 16);
    k.fillStyle(0xc98647, 1); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) k.fillRoundedRect(-74 + a * 30 + (b % 2) * 6, -54 + b * 19, 22, 11, 4);
    k.fillStyle(0x8a4f22, 1); k.fillRoundedRect(-86, -74, 172, 16, 8);
    c.add(k);
    // delikatne kołysanie
    this.tweens.add({ targets: c, angle: { from: -1.6, to: 1.6 }, duration: 1700 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    p.znak = this.add.circle(800 + (i ? 17 : -17), 600, 14, KOL[i]).setStrokeStyle(4, 0xffffff).setDepth(6);
    return p;
  }

  // ---------- kule z liczbami ----------
  liczba() { const k = this.C.krok; return k * los(1, this.cel / k - 1); }
  // ta sama liczba najwyżej dwa razy
  powt(l) { return l.some(a => l.filter(b => b === a).length > 2); }
  maPare(l) { return l.some((a, i) => l.some((b, j) => i < j && a + b === this.cel)); }

  kule(p) {
    let l; do l = Array.from({ length: 8 }, () => this.liczba()); while (!this.maPare(l) || this.powt(l));
    l.forEach((v, n) => {
      const x = (p.i ? 835 : 20) + 108 + (n % 4) * 176, y = 690 + Math.floor(n / 4) * 126;
      const c = this.add.container(x, y).setSize(150, 122).setDepth(20);
      const g = this.add.graphics(); c.add(g); c.g = g;
      c.t = napis(this, 0, 0, '', 54, '#1d3557'); c.add(c.t);
      c.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.klik(p, c));
      p.kule.push(c); this.ustawKule(p, c, v, n * 40);
    });
  }
  ustawKule(p, c, v, delay = 0) {
    c.v = v; c.t.setText(String(v)); this.rysKule(p, c, false);
    c.setScale(0); this.tweens.add({ targets: c, scale: 1, duration: 260, delay, ease: 'Back.out' });
  }
  rysKule(p, c, sel) {
    const g = c.g; g.clear();
    g.fillStyle(0x000000, 0.2); g.fillCircle(0, 6, 56);
    g.fillStyle(sel ? 0xffd23f : KOLJ[p.i], 1); g.fillCircle(0, 0, 56);
    g.fillStyle(0xffffff, sel ? 0.5 : 0.75); g.fillCircle(0, 0, 45);
    g.fillStyle(0xffffff, 0.8); g.fillEllipse(-20, -32, 30, 14);
    if (sel) { g.lineStyle(7, 0xe09f00, 1); g.strokeCircle(0, 0, 57); }
  }

  klik(p, c) {
    if (this.stan !== 'gra' || p.blok || (p.komp)) return;
    if (p.sel === c) { p.sel = null; this.rysKule(p, c, false); return; }
    SFX.wybor(); this.rysKule(p, c, true);
    this.tweens.add({ targets: c, scale: { from: 1.15, to: 1 }, duration: 140 });
    if (!p.sel) { p.sel = c; return; }
    const a = p.sel; p.sel = null; this.para(p, a, c);
  }

  para(p, a, b) {
    p.blok = true;
    const ok = a.v + b.v === this.cel, x = p.x + (p.i ? -250 : 250);
    const t = napis(this, x, 566, `${a.v} + ${b.v} = ${a.v + b.v}`, 44, ok ? '#2d6a4f' : '#c1121f', { stroke: '#ffffff', strokeThickness: 10 }).setDepth(40);
    this.tweens.add({ targets: t, y: 520, alpha: 0, delay: ok ? 500 : 900, duration: 420, onComplete: () => t.destroy() });
    if (!ok) {
      p.zle++; SFX.bad();
      [a, b].forEach(c => this.tweens.add({ targets: c, angle: { from: -9, to: 9 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => c.setAngle(0) }));
      this.time.delayedCall(800, () => { this.rysKule(p, a, false); this.rysKule(p, b, false); p.blok = false; });
      return;
    }
    p.pkt++; SFX.good();
    // kule lecą do balonu jako ciepłe powietrze
    [a, b].forEach(c => {
      const s = this.add.circle(c.x, c.y, 40, 0xffd23f, 0.95).setDepth(30);
      this.tweens.add({ targets: s, x: p.x, y: p.balon.y - 200, scale: 0.2, duration: 420, ease: 'Cubic.in', onComplete: () => s.destroy() });
      this.tweens.add({ targets: c, scale: 0, duration: 160 });
    });
    this.time.delayedCall(420, () => this.wznies(p));
    this.time.delayedCall(330, () => {
      if (this.stan !== 'gra') return;
      // nowe kule, zawsze zostaje przynajmniej jedna para
      const reszta = p.kule.filter(c => c !== a && c !== b).map(c => c.v);
      let u, w, i = 0; do { u = this.liczba(); w = this.liczba(); if (++i > 60) w = this.cel - u; } while (!this.maPare([...reszta, u, w]) || (i < 50 && this.powt([...reszta, u, w])));
      this.ustawKule(p, a, u); this.ustawKule(p, b, w, 60); p.blok = false;
    });
  }

  wznies(p) {
    const y = Y0 + (Y1 - Y0) * Math.min(1, p.pkt / PAR);
    this.tweens.add({ targets: p.balon, y, duration: 700, ease: 'Back.out' });
    this.tweens.add({ targets: p.znak, y: 600 - 342 * Math.min(1, p.pkt / PAR), duration: 700, ease: 'Back.out' });
    p.fr.hop(1, 18);
    if (p.pkt >= PAR && this.stan === 'gra') { this.stan = 'koniec'; this.time.delayedCall(700, () => this.koniec(p)); }
  }

  // przeciwnik sterowany przez komputer: tempo zależy od liczby wygranych gracza
  komputer() {
    const p = this.gr[1]; p.komp = true;
    p.kule.forEach(c => c.setAlpha(0.8));
    const ruch = () => {
      if (this.stan === 'koniec') return;
      const w = pamiec.get('balony.wygrane', Wyscig.wygrane || 0), baza = Math.max(3200, (this.C.krok === 1 && this.cel > 10 ? 8200 : 6800) - w * 450);
      this.time.delayedCall(baza * (0.75 + Math.random() * 0.5), () => {
        if (this.stan === 'gra' && !p.blok) {
          const ks = p.kule; let znal = null;
          ks.forEach((a, i) => ks.forEach((b, j) => { if (!znal && i < j && a.v + b.v === this.cel) znal = [a, b]; }));
          if (znal) { this.rysKule(p, znal[0], true); this.time.delayedCall(350, () => { if (this.stan !== 'gra') return; this.rysKule(p, znal[1], true); this.para(p, ...znal); }); }
        }
        ruch();
      });
    };
    ruch();
  }

  koniec(p) {
    SFX.win();
    const solo = Menu.gracze === 1, ja = !solo || p.i === 0;
    if (solo && p.i === 0) { Wyscig.wygrane = (Wyscig.wygrane || 0) + 1; pamiec.set('balony.wygrane', pamiec.get('balony.wygrane', 0) + 1); }
    this.metaS.setVisible(false);
    const s = this.add.star(800, 246, 5, 18, 40, 0xffd23f).setStrokeStyle(5, 0xe09f00).setDepth(60);
    this.tweens.add({ targets: s, x: p.x, y: Math.max(56, p.balon.y - 400), angle: 360, scale: 1.7, duration: 800, ease: 'Cubic.out' });
    p.fr.hop(6, 26); this.gr[1 - p.i].fr.hop(3, 12);
    serca(this, p.x, 150, 14); this.konfetti(p.x);
    this.time.delayedCall(1500, () => {
      const g = this.add.graphics().setDepth(1500), y = 236;
      g.fillStyle(0x000000, 0.2); g.fillRoundedRect(440, y + 8, 720, 372, 44);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(440, y, 720, 372, 44); g.lineStyle(9, KOL[p.i], 1); g.strokeRoundedRect(440, y, 720, 372, 44);
      const tyt = solo ? (ja ? 'Twój balon wygrywa!' : 'Tym razem drugi balon!') : p.i ? 'Wygrywa czerwony balon!' : 'Wygrywa niebieski balon!';
      napis(this, 800, y + 70, tyt, 50, '#1d3557').setDepth(1501);
      const [a, b] = this.gr;
      napis(this, 800, y + 160, solo ? `Twoje pary: ${a.pkt}    Pomyłki: ${a.zle}` : `Niebieski: ${a.pkt}    Czerwony: ${b.pkt}`, 40, '#457b9d').setDepth(1501);
      button(this, 640, y + 282, 320, 106, 'Rewanż', 0x2d9d5a, () => this.scene.restart({ cel: this.nr }), 48).setDepth(1502);
      button(this, 970, y + 282, 280, 106, 'Menu', 0x457b9d, () => this.scene.start('menu'), 48).setDepth(1502);
      say(tyt);
    });
  }
  konfetti(x) {
    const cols = [0xe63946, 0xffb703, 0x52b788, 0x457b9d, 0xf72585, 0xffffff];
    for (let i = 0; i < 50; i++) {
      const s = this.add.star(x, 240, 5, 6, 15, cols[i % 6]).setDepth(1400), a = Math.random() * 6.28, r = 150 + Math.random() * 380;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * r, y: 240 + Math.sin(a) * r + 160, angle: 360, alpha: 0, duration: 1500, ease: 'Cubic.out', onComplete: () => s.destroy() });
    }
  }
}

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 5 },
    scene: [Boot, Menu, Wyscig],
  });
});
