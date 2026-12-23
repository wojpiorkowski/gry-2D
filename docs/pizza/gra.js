// Pizzeria: gra w Phaserze 4 (mnożenie i dzielenie po równo).
// Dziecko liczy, ile dodatków trzeba na wszystkie pizze, a dodatki naprawdę rozkładają się po równo.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const FR_X = 230, FR_Y = 850, FR_H = 430;     // klient
const PIZZA_Y = 440;                         // rząd pizz na stole
const TX0 = 480, TX1 = 1580;                 // stół
const RUNDY = 6;
const KUCHARZ = 3;                           // numer postaci kucharza na liście przyjaciół

const SFX = {
  tap: () => beep([880], 0.04, 'sine', 0.1),
  plop: () => beep([520, 390], 0.035, 'sine', 0.1),
  good: () => beep([784, 988, 1319, 1568], 0.09, 'triangle', 0.2),
  bad: () => beep([300, 220], 0.16, 'sawtooth', 0.09),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
  dzwonek: () => beep([1568, 2093], 0.12, 'sine', 0.14),
};

// dodatki: [mianownik l.mn., dopełniacz l.mn., rysunek]
const DODATKI = [
  { mian: 'oliwki', dop: 'oliwek', rys: g => { g.fillStyle(0x3d3a5c, 1); g.fillCircle(0, 0, 14); g.fillStyle(0xf6d48f, 1); g.fillCircle(0, 0, 6); g.fillStyle(0xffffff, 0.35); g.fillCircle(-5, -7, 3); } },
  { mian: 'pomidorki', dop: 'pomidorków', rys: g => { g.fillStyle(0xd62828, 1); g.fillCircle(0, 0, 15); g.fillStyle(0xff7b6b, 1); g.fillCircle(0, 0, 11); g.fillStyle(0xffe0a3, 1); [0, 1, 2, 3].forEach(i => g.fillEllipse(Math.cos(i * 1.57) * 6, Math.sin(i * 1.57) * 6, 5, 4)); } },
  { mian: 'pieczarki', dop: 'pieczarek', rys: g => { g.fillStyle(0xa9805b, 1); g.fillEllipse(0, -4, 32, 20); g.fillStyle(0xf7ead6, 1); g.fillEllipse(0, -2, 25, 13); g.fillRoundedRect(-6, -2, 12, 17, 5); } },
  { mian: 'listki bazylii', dop: 'listków bazylii', rys: g => { g.fillStyle(0x2d8a3e, 1); g.fillEllipse(0, 0, 32, 18); g.lineStyle(2, 0xa7e08a, 1); g.lineBetween(-13, 0, 13, 0); } },
];

const POZIOMY = [
  { id: 'x2510', name: 'razy 2, 5 i 10', col: 0x52b788, para: () => [los(2, 5), wyb([2, 5, 10, 5])] },
  { id: 'x34', name: 'razy 3 i 4', col: 0x457b9d, para: () => [los(2, 5), wyb([3, 4])] },
  { id: 'mix', name: 'wszystko do 50', col: 0xe76f51, para: () => [los(2, 5), los(2, 10)] },
  { id: 'dziel', name: 'dzielenie po równo', col: 0x9b5de5, dziel: true, para: () => [los(2, 5), los(2, 8)] },
];
const los = (a, b) => Phaser.Math.Between(a, b);
const wyb = a => a[Math.floor(Math.random() * a.length)];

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
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xf8eee4);
    const a = ASSETS.anims.idle;
    this.add.sprite(290, 800, 'idle').setOrigin(0.5, a.feet).setScale(420 / a.stand_h).play('idle');
    przyjaciel(this, 600, 812, 390, KUCHARZ);
    napis(this, 1080, 130, 'Pizzeria', 92, '#ffffff', { stroke: '#9d2b16', strokeThickness: 16 });
    napis(this, 1080, 228, 'Policz, ile dodatków trzeba na wszystkie pizze!', 34, '#1d3557', { stroke: '#ffffff', strokeThickness: 9 });
    glosnik(this, 70, H - 70);
    POZIOMY.forEach((p, i) => {
      const y = 350 + i * 130;
      button(this, 1040, y, 490, 108, p.name, p.col, () => this.scene.start('kuchnia', { poziom: i }), 42);
      const best = pamiec.get('pizza.' + p.id, 0);
      for (let j = 0; j < 3; j++) this.add.star(1332 + j * 64, y, 5, 13, 28, j < best ? 0xffd23f : 0xffffff, j < best ? 1 : 0.55).setStrokeStyle(4, j < best ? 0xe09f00 : 0x9fb3c8);
    });
  }
}

class Kuchnia extends Phaser.Scene {
  constructor() { super('kuchnia'); }
  init(d) { this.poziom = d.poziom || 0; this.P = POZIOMY[this.poziom]; }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xf0e4da);
    this.kucharz = przyjaciel(this, 1440, 452, 350, KUCHARZ).setDepth(3);
    this.rysujKuchnie();
    this.info = this.add.text(40, 26, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 10 }).setDepth(50);
    this.gw = this.add.text(W - 40, 26, '', { fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: '#ffd166', stroke: '#1d3557', strokeThickness: 10 }).setOrigin(1, 0).setDepth(50);

    // dymek klienta
    this.dymek = this.add.container(285, 240).setDepth(60).setVisible(false);
    this.dG = this.add.graphics(); this.dT = napis(this, 0, 0, '', 36, '#1d3557', { wordWrap: { width: 420 }, lineSpacing: 6 });
    this.dymek.add([this.dG, this.dT]);

    // karteczka z zamówieniem nad stołem
    this.kartka = this.add.container(950, 175).setDepth(12);

    // klawiatura liczb
    this.wpis = '';
    const kx = 545, ky = 712;
    for (let i = 0; i < 10; i++) {
      const c = i === 9 ? 0 : i + 1;
      button(this, kx + (i % 5) * 116, ky + Math.floor(i / 5) * 112, 104, 100, String(c), 0x457b9d, () => this.cyfra(c), 54);
    }
    const eg = this.add.graphics().setDepth(40);
    eg.fillStyle(0xffffff, 1); eg.fillRoundedRect(1095, 660, 180, 104, 24); eg.lineStyle(6, 0xffb703, 1); eg.strokeRoundedRect(1095, 660, 180, 104, 24);
    this.ekran = napis(this, 1185, 713, '?', 68, '#1d3557').setDepth(41);
    button(this, 1185, 824, 180, 100, '⌫', 0xe76f51, () => this.kasuj(), 50);
    this.ok = button(this, 1412, 712, 236, 116, 'Połóż!', 0x2d9d5a, () => this.poloz(), 50);
    button(this, 1392, 830, 196, 84, 'Pomoc', 0xf4a261, () => this.podpowiedz(), 36);
    glosnik(this, 1546, 830, 34, 0, 0, false);
    button(this, 70, 120, 92, 70, '☰', 0x457b9d, () => this.scene.start('menu'), 38);

    this.input.keyboard.on('keydown', e => {
      if (/^[0-9]$/.test(e.key)) this.cyfra(+e.key);
      else if (e.key === 'Backspace') this.kasuj();
      else if (e.key === 'Enter') this.poloz();
    });

    this.kolej = Phaser.Utils.Array.Shuffle(PRZYJACIELE.map((_, i) => i).filter(i => i !== KUCHARZ));
    this.nr = 0; this.gwiazdki = 0; this.uzyte = []; this.pizze = []; this.dod = [];
    this.nastepny();
  }

  rysujKuchnie() {
    const g = this.add.graphics().setDepth(4);
    // stół w kratę
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(TX0, 316, TX1 - TX0, 300, 34);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(TX0, 300, TX1 - TX0, 300, 34);
    g.fillStyle(0xe76f51, 0.32);
    for (let x = 0; x < 22; x++) g.fillRect(TX0 + 14 + x * 50, 300, 25, 300);
    for (let y = 0; y < 6; y++) g.fillRect(TX0, 306 + y * 50, TX1 - TX0, 25);
    g.lineStyle(8, 0xc65a3f, 1); g.strokeRoundedRect(TX0, 300, TX1 - TX0, 300, 34);
    // blat z klawiaturą
    const b = this.add.graphics().setDepth(9);
    b.fillStyle(0x7a3e1d, 0.82); b.fillRoundedRect(TX0, 632, TX1 - TX0, 262, 34);
  }

  hud() { this.info.setText(`Zamówienie ${Math.min(this.nr + 1, RUNDY)} z ${RUNDY}`); this.gw.setText('★ ' + this.gwiazdki); }

  mow(text, col = 0xffffff) {
    this.dT.setText(text);
    const w = Math.max(260, this.dT.width + 54), h = this.dT.height + 44, g = this.dG;
    g.clear();
    g.fillStyle(0x000000, 0.15); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 28);
    g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 28);
    g.fillTriangle(-70, h / 2 - 4, -20, h / 2 - 4, -60, h / 2 + 34);
    czytajPoDotyku(this.dymek, g, w, h);
    this.dymek.setVisible(true).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: this.dymek, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
  }

  zrobPizze(x, y, r) {
    const c = this.add.container(x, y).setDepth(6), g = this.add.graphics();
    g.fillStyle(0x000000, 0.18); g.fillEllipse(0, r * 0.12, r * 2.16, r * 2.1);
    g.fillStyle(0xf1f3f5, 1); g.fillCircle(0, 0, r * 1.1); g.lineStyle(3, 0xced4da, 1); g.strokeCircle(0, 0, r * 1.03);
    g.fillStyle(0xc9823f, 1); g.fillCircle(0, 0, r);
    g.fillStyle(0xe5a55b, 1); g.fillCircle(0, -1, r * 0.95);
    g.fillStyle(0xd1452c, 1); g.fillCircle(0, 0, r * 0.83);
    g.fillStyle(0xffd97a, 1); g.fillCircle(0, 0, r * 0.78);
    g.fillStyle(0xffeaa8, 1); [[-0.35, -0.3, 0.2], [0.3, -0.4, 0.15], [0.05, 0.35, 0.22], [-0.45, 0.25, 0.12], [0.45, 0.15, 0.14]].forEach(([a, b, k]) => g.fillCircle(a * r, b * r, k * r));
    c.add(g); c.r = r;
    return c;
  }
  // miejsca dodatków na pizzy: środek + okręgi, równo rozłożone
  miejsce(p, i, n) {
    const r = p.r;
    if (n === 1) return [p.x, p.y];
    if (n <= 5) { const a = i / n * Math.PI * 2 - Math.PI / 2; return [p.x + Math.cos(a) * r * 0.46, p.y + Math.sin(a) * r * 0.46]; }
    const wew = n > 7 ? 3 : 1;
    if (i < wew) { const a = i / wew * Math.PI * 2 + 0.4; const k = wew === 1 ? 0 : 0.25; return [p.x + Math.cos(a) * r * k, p.y + Math.sin(a) * r * k]; }
    const a = (i - wew) / (n - wew) * Math.PI * 2 - Math.PI / 2;
    return [p.x + Math.cos(a) * r * 0.6, p.y + Math.sin(a) * r * 0.6];
  }

  nastepny() {
    this.busy = true; this.proby = 0; this.hud(); this.kasujWpis();
    let a, b, i = 0;
    do { [a, b] = this.P.para(); i++; } while (this.uzyte.includes(a + 'x' + b) && i < 60);
    this.uzyte.push(a + 'x' + b);
    this.z = { a, b, razem: a * b, d: DODATKI[(this.nr + this.poziom) % DODATKI.length], odp: this.P.dziel ? b : a * b };
    const f = this.fr = przyjaciel(this, -220, FR_Y, FR_H, this.kolej[this.nr % this.kolej.length]).setDepth(20);
    SFX.dzwonek();
    this.tweens.add({ targets: f, x: FR_X, duration: 1000, ease: 'Sine.out' });
    this.tweens.add({ targets: f, y: FR_Y - 20, duration: 170, yoyo: true, repeat: 2, ease: 'Sine.out' });
    // pizze wjeżdżają na stół
    const r = a >= 5 ? 92 : a === 4 ? 104 : 114, krok = Math.min(290, (TX1 - TX0 - 40) / a), x0 = (TX0 + TX1) / 2 - (a - 1) * krok / 2;
    this.pizze = Array.from({ length: a }, (_, k) => {
      const p = this.zrobPizze(x0 + k * krok, PIZZA_Y + 12, r).setScale(0);
      this.tweens.add({ targets: p, scale: 1, duration: 320, delay: 500 + k * 120, ease: 'Back.out' });
      return p;
    });
    this.time.delayedCall(1100 + a * 100, () => {
      const { d } = this.z, pizz = odmiana(a, 'pizzę', 'pizze', 'pizz');
      this.pytanie = this.P.dziel ? `Rozłóż ${this.z.razem} ${this.formaD(this.z.razem)}\npo równo na ${a} pizze.\nPo ile na każdą?`.replace('5 pizze', '5 pizz')
        : `Poproszę ${a} ${pizz}.\nNa każdej\n${b} ${this.formaD(b)}!`;
      this.mow(this.pytanie);
      say(this.pytanie.replace(/\n/g, ' ') + (this.P.dziel ? '' : ` Ile razem weźmiesz ${d.dop}?`));
      this.karta(this.P.dziel ? 'Po ile na każdą?' : `Ile razem ${d.dop}?`);
      this.busy = false;
    });
  }
  // 2 oliwki, 5 oliwek
  formaD(n) { return odmiana(n, this.z.d.mian, this.z.d.mian, this.z.d.dop); }

  karta(t, col = 0xfffbe9) {
    const c = this.kartka; c.removeAll(true);
    const tx = napis(this, 0, 0, t, 44, '#1d3557'), w = tx.width + 130;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(-w / 2, -44 + 6, w, 88, 24);
    g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -44, w, 88, 24);
    g.lineStyle(5, 0xffb703, 1); g.strokeRoundedRect(-w / 2, -44, w, 88, 24);
    const ik = this.add.graphics({ x: -w / 2 + 44, y: 0 }).setScale(1.6); this.z.d.rys(ik);
    tx.x = 32;
    c.add([g, tx, ik]);
    c.setScale(0.8); this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.out' });
  }

  cyfra(c) {
    if (this.busy) return;
    if (this.wpis.length >= 2) this.wpis = '';
    this.wpis = this.wpis === '0' ? String(c) : this.wpis + c;
    this.ekran.setText(this.wpis);
    this.tweens.add({ targets: this.ekran, scale: { from: 1.3, to: 1 }, duration: 130 });
  }
  kasujWpis() { this.wpis = ''; this.ekran && this.ekran.setText('?'); }
  kasuj() { if (!this.busy) this.kasujWpis(); }

  podpowiedz() {
    if (this.busy) return;
    const { a, b, razem } = this.z;
    this.karta(this.P.dziel ? `${a} × ? = ${razem}` : Array(a).fill(b).join(' + ') + ' = ?', 0xfff0cc);
    say(this.P.dziel ? `Ile razy ${a} daje ${razem}?` : `Dodaj: ${Array(a).fill(b).join(' dodać ')}.`);
  }

  // dodatki lecą z miski i rozkładają się po kolei na pizze
  poloz() {
    if (this.busy) return;
    if (!this.wpis) { this.tweens.add({ targets: this.ekran, angle: { from: -12, to: 12 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => this.ekran.setAngle(0) }); return; }
    const { a, b, razem, odp, d } = this.z, n = +this.wpis;
    this.busy = true; this.proby++;
    // mnożenie: n sztuk na wszystkie pizze, każda chce b. Dzielenie: każda pizza chce dostać n, a mamy razem sztuk.
    const naPizze = this.P.dziel ? n : b, sztuk = Math.min(this.P.dziel ? razem : n, 60);
    const plan = Array(a).fill(0); let zostalo = 0;
    for (let k = 0; k < sztuk; k++) {
      const i = k % a;
      if (plan[i] < naPizze) plan[i]++; else zostalo++;
    }
    let k = 0; const razemNa = plan.reduce((x, y) => x + y, 0), odst = Math.max(28, Math.min(110, 2000 / Math.max(1, sztuk)));
    const lec = (x, y, wolny) => {
      const g = this.add.graphics({ x: 1185, y: 640 }).setDepth(14); d.rys(g);
      const skala = this.pizze[0].r / 100; g.setScale(0.4);
      this.dod.push(g);
      this.time.delayedCall(k * odst, () => { if (k < 30 || Math.random() < 0.5) SFX.plop(); });
      this.tweens.add({ targets: g, x, y, scale: (naPizze > 7 ? 1.05 : naPizze > 5 ? 1.3 : 1.65) * skala, angle: Phaser.Math.Between(-25, 25), duration: 380, delay: k * odst, ease: 'Cubic.out' });
      if (wolny) this.tweens.add({ targets: g, y: y - 12, duration: 260, delay: k * odst + 400, yoyo: true, repeat: -1 });
      k++;
    };
    const max = Math.max(...plan, 1);
    for (let w = 0; w < max; w++) plan.forEach((ile, i) => { if (w < ile) lec(...this.miejsce(this.pizze[i], w, naPizze), false); });
    for (let z = 0; z < zostalo; z++) lec(TX0 + 40 + (z % 26) * 40, 582 - Math.floor(z / 26) * 30, true);
    this.time.delayedCall(k * odst + 650, () => {
      if (n === odp) this.dobrze(); else this.zle({ n, plan, naPizze, zostalo, razemNa });
    });
  }

  zle({ n, plan, naPizze, zostalo, razemNa }) {
    SFX.bad();
    const { a, d } = this.z, brak = naPizze * a - razemNa;
    const t = zostalo ? `Zostało: ${zostalo}!\nTo za ${this.P.dziel ? 'mało' : 'dużo'}.` : `Zabrakło: ${brak}!\nTo za ${this.P.dziel ? 'dużo' : 'mało'}.`;
    this.mow(t, 0xffe5e5); say(t.replace('\n', ' '));
    // puste miejsca: przerywane kółka tam, gdzie zabrakło dodatku
    this.pizze.forEach((p, i) => {
      for (let w = plan[i]; w < Math.min(naPizze, 14); w++) {
        const [x, y] = this.miejsce(p, w, naPizze), g = this.add.graphics({ x, y }).setDepth(13);
        g.lineStyle(5, 0xe63946, 1);
        for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(0, 0, p.r * 0.2, k * 1.047, k * 1.047 + 0.65); g.strokePath(); }
        this.tweens.add({ targets: g, scale: 1.2, duration: 350, yoyo: true, repeat: -1 });
        this.dod.push(g);
      }
    });
    // pizze, którym czegoś brakuje, podskakują
    this.pizze.forEach((p, i) => { if (plan[i] < naPizze) this.tweens.add({ targets: p, angle: { from: -5, to: 5 }, duration: 90, yoyo: true, repeat: 4, onComplete: () => p.setAngle(0) }); });
    this.time.delayedCall(2600, () => {
      this.dod.forEach(g => { this.tweens.killTweensOf(g); this.tweens.add({ targets: g, x: 1185, y: 640, scale: 0.2, alpha: 0, duration: 380, onComplete: () => g.destroy() }); });
      this.dod = [];
      this.time.delayedCall(420, () => { this.busy = false; this.kasujWpis(); this.mow(this.pytanie); if (this.proby >= 1) this.podpowiedz(); });
    });
  }

  dobrze() {
    const { a, b, razem } = this.z;
    if (this.proby === 1) this.gwiazdki++;
    this.hud(); SFX.good();
    this.karta(this.P.dziel ? `${razem} : ${a} = ${b}` : `${a} × ${b} = ${razem}`, 0xd8f3dc);
    this.mow(this.proby === 1 ? 'Mniam! Idealnie!' : 'Mniam! Dziękuję!', 0xd8f3dc);
    say(this.P.dziel ? `Tak! ${razem} podzielić na ${a} to ${b}.` : `Tak! ${a} razy ${b} to ${razem}.`);
    this.fr.hop(3, 40); this.kucharz.hop(3, 24); serca(this, FR_X, FR_Y - FR_H - 10, 8);
    this.pizze.forEach((p, i) => this.tweens.add({ targets: p, scale: 1.08, duration: 160, delay: i * 90, yoyo: true }));
    this.time.delayedCall(2500, () => {
      // pizze z dodatkami lecą do klienta
      const all = [...this.pizze, ...this.dod];
      all.forEach(o => { this.tweens.killTweensOf(o); o.setDepth(o.depth + 20); this.tweens.add({ targets: o, x: FR_X + (o.x - 1030) * 0.12, y: FR_Y - 200 + (o.y - PIZZA_Y) * 0.2, scale: 0.15, alpha: 0, duration: 620, ease: 'Cubic.in', onComplete: () => o.destroy() }); });
      this.pizze = []; this.dod = []; this.kartka.removeAll(true);
      this.time.delayedCall(650, () => {
        this.dymek.setVisible(false);
        const f = this.fr; f.setFlipX(true);
        this.tweens.add({ targets: f, x: -260, duration: 850, ease: 'Sine.in', onComplete: () => { f.destroy(); this.nr++; if (this.nr >= RUNDY) this.koniec(); else this.nastepny(); } });
      });
    });
  }

  koniec() {
    SFX.win();
    const ile = this.gwiazdki >= RUNDY ? 3 : this.gwiazdki >= RUNDY - 2 ? 2 : 1;
    if (ile > pamiec.get('pizza.' + this.P.id, 0)) pamiec.set('pizza.' + this.P.id, ile);
    this.add.rectangle(0, 0, W, H, 0x1d3557, 0.5).setOrigin(0).setDepth(2000).setInteractive();
    const g = this.add.graphics().setDepth(2001);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(560, 130, 900, 620, 44);
    g.lineStyle(8, 0xffb703, 1); g.strokeRoundedRect(560, 130, 900, 620, 44);
    const a = ASSETS.anims.cheer;
    const s = ozyw(this.add.sprite(300, 820, 'cheer')).setOrigin(0.5, a.feet).setScale(480 / a.stand_h).setDepth(2001).play('cheer');
    s.on('animationcomplete', x => { if (x.key === 'cheer') s.play('idle'); });
    const X = 1010;
    napis(this, X, 215, 'Wszyscy najedzeni!', 62, '#1d3557').setDepth(2002);
    trzyGwiazdki(this, X, 360, ile, 140, null, 2002);
    napis(this, X, 500, `Dobrze za pierwszym razem: ${this.gwiazdki} z ${RUNDY}`, 36, '#457b9d').setDepth(2002);
    const dalej = ile >= 2 && this.poziom < POZIOMY.length - 1;
    button(this, X - 215, 640, 390, 116, dalej ? 'Trudniejszy' : 'Jeszcze raz', 0x2d9d5a, () => this.scene.restart({ poziom: this.poziom + (dalej ? 1 : 0) }), 48).setDepth(2003);
    button(this, X + 215, 640, 390, 116, 'Menu', 0x457b9d, () => this.scene.start('menu'), 48).setDepth(2003);
    say('Brawo! Wszyscy najedzeni!');
  }
}

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Menu, Kuchnia],
  });
});
