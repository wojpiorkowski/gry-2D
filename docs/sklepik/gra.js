// Sklepik bohatera: gra w Phaserze 4 (pieniądze i wydawanie reszty).
// Dziecko jest sprzedawcą: klient kupuje rzeczy, płaci, a dziecko wydaje resztę monetami.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const CUST_X = 300, CUST_FEET = 800, CUST_H = 470;
const HERO_X = 1360, HERO_FEET = 700, HERO_H = 400;
const TRAY = { x: 600, y: 628, w: 600, h: 132 };

// produkty: emoji, nazwa w bierniku (do „Poproszę …”), cena w zł
const PRODUCTS = [
  ['🍎', 'jabłko', 2], ['🍌', 'banana', 3], ['🥕', 'marchewkę', 1], ['🍪', 'ciastko', 4],
  ['🧃', 'soczek', 3], ['🍭', 'lizaka', 2], ['🎈', 'balonik', 5], ['🧸', 'misia', 9],
  ['✏️', 'ołówek', 2], ['📒', 'zeszyt', 4], ['⚽', 'piłkę', 8], ['🍦', 'lody', 6],
  ['🖍️', 'kredki', 7], ['🥐', 'rogalika', 3],
];
const COINS = [1, 2, 5, 10, 20];

const SFX = {
  tap: () => beep([880], 0.04, 'sine', 0.1),
  coin: () => beep([1320, 1760], 0.05, 'square', 0.06),
  back: () => beep([660, 440], 0.05, 'triangle', 0.08),
  good: () => beep([784, 988, 1319, 1568], 0.09, 'triangle', 0.2),
  bad: () => beep([300, 220], 0.16, 'sawtooth', 0.09),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
  door: () => beep([1568, 1319], 0.1, 'sine', 0.12),
};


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

// moneta lub banknot jako kontener (środek w 0,0)
function money(scene, x, y, v, s = 1) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  if (v >= 10) {
    const col = { 10: 0xc0604a, 20: 0x8e5bb5, 50: 0x3f7fc1 }[v];
    const w = 150 * s, h = 82 * s;
    g.fillStyle(0x000000, 0.2); g.fillRoundedRect(-w / 2, -h / 2 + 5 * s, w, h, 10 * s);
    g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 10 * s);
    g.lineStyle(4 * s, 0xffffff, 0.55); g.strokeRoundedRect(-w / 2 + 8 * s, -h / 2 + 8 * s, w - 16 * s, h - 16 * s, 7 * s);
    g.fillStyle(0xffffff, 0.3); g.fillCircle(w / 2 - 30 * s, 0, 20 * s);
    c.add(g);
    c.add(scene.add.text(-12 * s, 0, v + ' zł', { fontFamily: FONT, fontSize: Math.round(34 * s) + 'px', fontStyle: 'bold', color: '#ffffff', stroke: '#00000055', strokeThickness: 5 }).setOrigin(0.5));
    c.setSize(w, h);
  } else {
    const r = (v === 1 ? 40 : v === 2 ? 44 : 50) * s;
    const gold = 0xf2c14e, silver = 0xcfd6de;
    const outer = v === 5 ? silver : v === 2 ? gold : silver;
    const inner = v === 5 ? gold : v === 2 ? silver : 0xdfe5ea;
    g.fillStyle(0x000000, 0.22); g.fillCircle(0, 5 * s, r);
    g.fillStyle(outer, 1); g.fillCircle(0, 0, r);
    g.fillStyle(inner, 1); g.fillCircle(0, 0, r * (v === 1 ? 0.86 : 0.7));
    g.lineStyle(3 * s, 0x000000, 0.15); g.strokeCircle(0, 0, r);
    g.fillStyle(0xffffff, 0.45); g.fillEllipse(-r * 0.35, -r * 0.45, r * 0.6, r * 0.28);
    c.add(g);
    c.add(scene.add.text(0, 0, v + ' zł', { fontFamily: FONT, fontSize: Math.round((v === 1 ? 24 : 27) * s) + 'px', fontStyle: 'bold', color: '#5b4a1c' }).setOrigin(0.5));
    c.setSize(r * 2, r * 2);
  }
  c.value = v;
  return c;
}

const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function joinPl(names) { return names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' i ' + names[names.length - 1]; }

// zamówienie dla klienta nr i: im dalej, tym więcej rzeczy i większy banknot
function makeOrder(i) {
  for (let tries = 0; tries < 400; tries++) {
    const n = i < 2 ? 1 : i < 4 ? 2 : 3;
    const items = shuffle(PRODUCTS).slice(0, n);
    const total = items.reduce((s, p) => s + p[2], 0);
    let pay;
    if (i < 2) pay = 10;
    else if (i < 4) pay = total < 10 ? 10 : 20;
    else pay = total < 20 ? 20 : 50;
    const change = pay - total;
    if (change < 1) continue;
    if (i < 2 && (total < 3 || total > 8)) continue;
    if (i >= 2 && i < 4 && (total < 6 || total > 17)) continue;
    if (i >= 4 && (total < 11 || change > 39 || change < 3)) continue;
    return { items, total, pay, change };
  }
  return { items: [PRODUCTS[0]], total: 2, pay: 10, change: 8 };
}

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    this.load.image('bg', ASSETS.bg);
    for (const [key, a] of Object.entries(ASSETS.anims)) this.load.spritesheet(key, a.src, { frameWidth: a.fw, frameHeight: a.fh });
    (ASSETS.customers || []).forEach((c, i) => this.load.spritesheet('c' + i, c.src, { frameWidth: c.fw, frameHeight: c.fh }));
  }
  create() {
    for (const [key, a] of Object.entries(ASSETS.anims)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: a.n - 1 }), frameRate: a.fps, repeat: a.loop ? -1 : 0 });
    }
    (ASSETS.customers || []).forEach((c, i) => {
      this.anims.create({ key: 'c' + i, frames: this.anims.generateFrameNumbers('c' + i, { start: 0, end: c.n - 1 }), frameRate: c.fps, repeat: -1 });
    });
    this.scene.start('shop');
  }
}

class Shop extends Phaser.Scene {
  constructor() { super('shop'); }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xf3e6d8);
    this.drawShop();

    // bohater-sprzedawca za ladą
    const a = ASSETS.anims.idle;
    this.hero = ozyw(this.add.sprite(HERO_X, HERO_FEET, 'idle')).setOrigin(0.5, a.feet).setScale(HERO_H / a.stand_h).setFlipX(true).play('idle').setDepth(5);
    this.hero.on('animationcomplete', anim => { if (anim.key !== 'idle') this.hero.play('idle'); });
    this.drawCounter();

    // HUD
    this.infoText = this.add.text(40, 26, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffffff', stroke: '#7a3e1d', strokeThickness: 10 }).setDepth(50);
    this.starText = this.add.text(W - 40, 26, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffd166', stroke: '#7a3e1d', strokeThickness: 10 }).setOrigin(1, 0).setDepth(50);
    this.cashText = this.add.text(W - 40, 82, '', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#ffffff', stroke: '#7a3e1d', strokeThickness: 8 }).setOrigin(1, 0).setDepth(50);

    // dymek klienta
    this.bubble = this.add.container(CUST_X + 120, 150).setDepth(60).setVisible(false);
    this.bubbleG = this.add.graphics();
    this.bubbleT = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: '#1d3557', align: 'center', wordWrap: { width: 440 }, lineSpacing: 6 }).setOrigin(0.5);
    this.bubble.add([this.bubbleG, this.bubbleT]);

    // tacka z resztą
    this.trayText = this.add.text(TRAY.x + TRAY.w - 18, TRAY.y + 6, '', { fontFamily: FONT, fontSize: '42px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(1, 0).setDepth(21);
    this.add.text(TRAY.x + 18, TRAY.y + 14, 'Reszta dla klienta', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#ffe8c2' }).setDepth(21);
    this.tray = [];

    // monety do wydawania
    this.add.text(70, 838, 'Kasa:', { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#ffffff', stroke: '#7a3e1d', strokeThickness: 8 }).setOrigin(0, 0.5).setDepth(30);
    this.coinBtns = COINS.map((v, i) => {
      const c = money(this, 250 + i * 160, 838, v, v >= 10 ? 0.95 : 1.1).setDepth(30);
      c.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.addCoin(v, c));
      return c;
    });
    this.giveBtn = button(this, 1300, 838, 380, 104, 'Wydaj resztę', 0x2a9d8f, () => this.check(), 44);
    this.hintBtn = button(this, 1180, 545, 170, 64, 'Pomoc', 0xf4a261, () => this.showHint(true), 30).setDepth(40);

    glosnik(this, 1546, 838, 34);

    this.order = shuffle((ASSETS.customers || []).map((_, i) => i));
    if (!this.order.length) this.order = [-1];
    this.idx = 0; this.stars = 0; this.cash = 0; this.busy = true;
    this.updateHud();
    if (!Shop.seenIntro) this.intro(); else this.nextCustomer();
    window.sklep = this;
  }

  drawShop() {
    const g = this.add.graphics().setDepth(1);
    // ściana i półki
    g.fillStyle(0xfff4e0, 0.75); g.fillRoundedRect(560, 120, 1000, 420, 30);
    g.fillStyle(0xa86b3c, 1);
    [270, 420].forEach(y => { g.fillRoundedRect(590, y, 940, 22, 8); });
    g.fillStyle(0x000000, 0.08); [292, 442].forEach(y => g.fillRect(596, y, 928, 10));
    // markiza
    for (let i = 0; i < 17; i++) {
      g.fillStyle(i % 2 ? 0xffffff : 0xe76f51, 1);
      g.fillRect(i * 100 - 20, 0, 100, 90);
      g.fillCircle(i * 100 + 30, 90, 50);
    }
    g.fillStyle(0x000000, 0.1); g.fillRect(0, 0, W, 12);
    // towary na półkach (ozdoba)
    const deco = ['🍎', '🍌', '🧃', '🍪', '🥕', '🍭', '🎈', '🧸', '📒', '⚽', '🍦', '🥐'];
    deco.forEach((e, i) => {
      const x = 640 + (i % 6) * 168, y = i < 6 ? 272 : 422;
      this.add.text(x, y, e, { fontFamily: EMOJI, fontSize: '72px' }).setOrigin(0.5, 1).setDepth(2).setAlpha(0.6);
    });
    // szyld
    const sg = this.add.graphics().setDepth(3);
    sg.fillStyle(0x7a3e1d, 1); sg.fillRoundedRect(820, 136, 480, 78, 22);
    sg.fillStyle(0xffd166, 1); sg.fillRoundedRect(830, 144, 460, 62, 18);
    this.add.text(1060, 175, 'Sklepik bohatera', { fontFamily: FONT, fontSize: '42px', fontStyle: 'bold', color: '#7a3e1d' }).setOrigin(0.5).setDepth(4);
  }

  drawCounter() {
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(560, 590, 1000, 200, 24);
    g.fillStyle(0x9c6a43, 1); g.fillRoundedRect(550, 600, 1000, 186, 24);
    g.fillStyle(0xc68b59, 1); g.fillRoundedRect(530, 560, 1040, 52, 20);
    g.fillStyle(0xffffff, 0.2); g.fillRoundedRect(546, 566, 1008, 12, 6);
    // tacka
    g.fillStyle(0x6b4226, 1); g.fillRoundedRect(TRAY.x, TRAY.y, TRAY.w, TRAY.h, 22);
    g.fillStyle(0x000000, 0.18); g.fillRoundedRect(TRAY.x + 8, TRAY.y + 52, TRAY.w - 16, TRAY.h - 60, 16);
    // pasek na dole
    const b = this.add.graphics().setDepth(9);
    b.fillStyle(0x7a3e1d, 0.85); b.fillRect(0, 786, W, 114);
  }

  updateHud() {
    const n = this.order.length;
    this.infoText.setText(`${Shop.dzien > 1 ? `Dzień ${Shop.dzien}, k` : 'K'}lient ${Math.min(this.idx + 1, n)} z ${n}`);
    this.starText.setText('★ ' + this.stars);
    this.cashText.setText(`W kasie: ${this.cash} zł`);
  }

  setBubble(text, col = 0xffffff) {
    this.bubbleT.setText(text);
    const w = Math.max(260, this.bubbleT.width + 60), h = this.bubbleT.height + 44;
    const g = this.bubbleG; g.clear();
    g.fillStyle(0x000000, 0.15); g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 28);
    g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 28);
    g.fillTriangle(-90, h / 2 - 4, -40, h / 2 - 4, -110, h / 2 + 40);
    czytajPoDotyku(this.bubble, g, w, h);
    this.bubble.setVisible(true).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: this.bubble, scale: 1, alpha: 1, duration: 220, ease: 'Back.out' });
  }

  intro() {
    const c = this.add.container(0, 0).setDepth(2000);
    c.add(this.add.rectangle(0, 0, W, H, 0x1d3557, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(300, 170, 1000, 560, 40);
    c.add(g);
    c.add(this.add.text(800, 250, 'Prowadzisz sklepik!', { fontFamily: FONT, fontSize: '64px', fontStyle: 'bold', color: '#e76f51' }).setOrigin(0.5));
    c.add(this.add.text(800, 420, 'Klient kupuje i płaci.\nPolicz, ile reszty mu się należy,\ni wydaj ją monetami z kasy.', { fontFamily: FONT, fontSize: '40px', color: '#1d3557', align: 'center', lineSpacing: 12 }).setOrigin(0.5));
    [1, 2, 5, 10].forEach((v, i) => c.add(money(this, 560 + i * 150, 560, v)));
    const b = button(this, 800, 660, 300, 100, 'Graj!', 0x2a9d8f, () => {
      Shop.seenIntro = true; c.destroy(); b.destroy(); this.nextCustomer();
    }, 54);
    b.setDepth(2001);
  }

  nextCustomer() {
    this.busy = true;
    this.tries = 0;
    this.clearTray(false);
    this.updateHud();
    const ci = this.order[this.idx];
    this.cur = makeOrder(Math.min(5, this.idx + (Shop.dzien - 1) * 2));
    // klient wchodzi z lewej, lekko podskakując
    SFX.door();
    if (ci >= 0) {
      const m = ASSETS.customers[ci];
      this.cust = this.add.sprite(-200, CUST_FEET, 'c' + ci).setOrigin(0.5, m.feet).setScale(CUST_H / m.stand_h).play('c' + ci).setDepth(15);
    } else {
      const a = ASSETS.anims.idle;
      this.cust = this.add.sprite(-200, CUST_FEET, 'idle').setOrigin(0.5, a.feet).setScale(CUST_H / a.stand_h).play('idle').setDepth(15);
    }
    this.custBaseScale = this.cust.scaleX;
    this.custShadow = this.add.ellipse(-200, CUST_FEET + 4, 300, 36, 0x3b2a1a, 0.22).setDepth(14);
    this.tweens.add({ targets: [this.cust, this.custShadow], x: CUST_X, duration: 1100, ease: 'Sine.out' });
    this.tweens.add({ targets: this.cust, y: CUST_FEET - 22, duration: 180, yoyo: true, repeat: 2, ease: 'Sine.out' });
    this.time.delayedCall(1150, () => this.showOrder());
  }

  showOrder() {
    const o = this.cur;
    const emo = o.items.map(p => p[0]).join(' ');
    this.setBubble('Poproszę ' + emo);
    say('Dzień dobry! Poproszę ' + joinPl(o.items.map(p => p[1])) + '.');
    // towary na ladzie z cenami
    this.goods = [];
    const n = o.items.length, x0 = 860 - (n - 1) * 85;
    o.items.forEach((p, i) => {
      const x = x0 + i * 170;
      const c = this.add.container(x, 556).setDepth(20);
      const e = this.add.text(0, 0, p[0], { fontFamily: EMOJI, fontSize: '96px' }).setOrigin(0.5, 1);
      const tg = this.add.graphics();
      tg.fillStyle(0xffffff, 1); tg.fillRoundedRect(-44, -150, 88, 44, 12);
      tg.lineStyle(3, 0xe76f51, 1); tg.strokeRoundedRect(-44, -150, 88, 44, 12);
      const pt = this.add.text(0, -128, p[2] + ' zł', { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#e63946' }).setOrigin(0.5);
      c.add([e, tg, pt]);
      c.setScale(0); this.goods.push(c);
      this.tweens.add({ targets: c, scale: 1, duration: 300, delay: 200 + i * 220, ease: 'Back.out' });
    });
    // klient płaci
    this.time.delayedCall(700 + n * 220, () => {
      this.paid = money(this, CUST_X + 80, 520, o.pay, 1.1).setDepth(25);
      this.tweens.add({ targets: this.paid, x: 1260, y: 470, duration: 650, ease: 'Cubic.out' });
      this.time.delayedCall(800, () => {
        this.setBubble(`Płacę ${o.pay} zł.\nIle dostanę reszty?`);
        say(`Płacę ${zlotych(o.pay)}. Ile dostanę reszty?`);
        this.showHint(this.idx < 2 && Shop.dzien === 1);
        this.busy = false;
      });
    });
  }

  // podpowiedź: działanie na ladzie
  showHint(on) {
    if (this.hintTxt) { this.hintTxt.destroy(); this.hintTxt = null; }
    if (!on || !this.cur) return;
    const o = this.cur;
    const sum = o.items.length > 1 ? `Razem: ${o.items.map(p => p[2]).join(' + ')} = ${o.total} zł\n` : `Razem: ${o.total} zł\n`;
    this.hintTxt = this.add.text(870, 300, sum + `Reszta: ${o.pay} − ${o.total} = ?`, { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#1d3557', align: 'center', backgroundColor: '#fffbe9', padding: { x: 22, y: 12 }, lineSpacing: 6 }).setOrigin(0.5).setDepth(40);
    this.hintTxt.setScale(0.7); this.tweens.add({ targets: this.hintTxt, scale: 1, duration: 200, ease: 'Back.out' });
  }

  traySum() { return this.tray.reduce((s, c) => s + c.value, 0); }

  layoutTray() {
    // monety układane w rzędzie, banknoty pierwsze
    const sorted = this.tray.slice().sort((a, b) => b.value - a.value);
    let x = TRAY.x + 30;
    const n = sorted.length, step = n > 7 ? Math.max(48, (TRAY.w - 140) / n) : null;
    sorted.forEach(c => {
      const w = c.value >= 10 ? 112 : c.value === 5 ? 78 : 70;
      const half = w / 2;
      const tx = x + half;
      this.tweens.add({ targets: c, x: tx, y: TRAY.y + 92, duration: 220, ease: 'Cubic.out' });
      x += step || (w + 10);
    });
    this.trayText.setText(this.tray.length ? `= ${this.traySum()} zł` : '');
  }

  addCoin(v, src) {
    if (this.busy) return;
    if (this.tray.length >= 12) return;
    SFX.coin();
    this.tweens.add({ targets: src, scale: src.scale * 0.88, duration: 60, yoyo: true });
    const c = money(this, src.x, src.y, v, 0.8).setDepth(22);
    c.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.removeCoin(c));
    this.tray.push(c);
    this.layoutTray();
  }

  removeCoin(c) {
    if (this.busy) return;
    SFX.back();
    this.tray = this.tray.filter(t => t !== c);
    this.tweens.add({ targets: c, y: c.y + 120, alpha: 0, duration: 200, onComplete: () => c.destroy() });
    this.layoutTray();
  }

  clearTray(anim) {
    this.tray.forEach(c => { if (anim) this.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => c.destroy() }); else c.destroy(); });
    this.tray = [];
    this.trayText && this.trayText.setText('');
  }

  check() {
    if (this.busy || !this.cur) return;
    const sum = this.traySum(), need = this.cur.change;
    if (!this.tray.length) { this.setBubble('Daj mi resztę\nmonetami z kasy!'); this.pulseCoins(); return; }
    this.tries++;
    if (sum === need) this.good();
    else this.bad(sum, need);
  }

  pulseCoins() {
    this.coinBtns.forEach((c, i) => this.tweens.add({ targets: c, y: 820, duration: 160, delay: i * 70, yoyo: true, ease: 'Sine.out' }));
  }

  good() {
    this.busy = true;
    const first = this.tries === 1;
    if (first) this.stars++;
    this.cash += this.cur.total;
    SFX.good();
    this.showHint(false);
    this.setBubble(first ? `Dziękuję! Super!\n${this.cur.pay} − ${this.cur.total} = ${this.cur.change}` : `Dziękuję!\n${this.cur.pay} − ${this.cur.total} = ${this.cur.change}`, 0xd8f3dc);
    say(`Dziękuję! ${this.cur.pay} odjąć ${this.cur.total} to ${this.cur.change}.`);
    this.hero.play('cheer');
    // reszta i towary lecą do klienta
    this.tray.forEach((c, i) => this.tweens.add({ targets: c, x: CUST_X + 40, y: 560, scale: 0.3, alpha: 0, duration: 520, delay: i * 50, ease: 'Cubic.in', onComplete: () => c.destroy() }));
    this.tray = []; this.trayText.setText('');
    this.goods.forEach((g, i) => this.tweens.add({ targets: g, x: CUST_X + 60, y: 600, scale: 0.4, alpha: 0, duration: 600, delay: 150 + i * 80, ease: 'Cubic.in', onComplete: () => g.destroy() }));
    if (this.paid) { const p = this.paid; this.paid = null; this.tweens.add({ targets: p, x: HERO_X, y: 640, scale: 0.4, alpha: 0, duration: 500, onComplete: () => p.destroy() }); }
    // radość klienta: podskoki i serduszka
    const s = this.custBaseScale;
    this.tweens.add({ targets: this.cust, y: CUST_FEET - 60, scaleY: s * 1.04, duration: 220, yoyo: true, repeat: 2, ease: 'Quad.out' });
    this.hearts(CUST_X, CUST_FEET - CUST_H - 10);
    if (first) this.flyStar();
    this.updateHud();
    this.time.delayedCall(2600, () => this.leave());
  }

  bad(sum, need) {
    SFX.bad();
    const d = need - sum;
    const msg = d > 0 ? `Za mało!\nBrakuje mi ${d} zł.` : `Za dużo!\nOddaję ${-d} zł.`;
    this.setBubble(msg, 0xffe5e5);
    say(d > 0 ? `Za mało. Brakuje mi jeszcze: ${zlotych(d)}.` : `Za dużo. Oddaję ${zlotych(-d)}.`);
    const s = this.custBaseScale;
    this.tweens.add({ targets: this.cust, angle: { from: -4, to: 4 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => this.cust.setAngle(0) });
    this.tweens.add({ targets: this.cust, scaleX: s * 0.97, duration: 120, yoyo: true });
    this.cameras.main.shake(160, 0.003);
    if (this.tries >= 2) this.showHint(true);
  }

  leave() {
    this.bubble.setVisible(false);
    const c = this.cust, sh = this.custShadow;
    c.setFlipX(true);
    this.tweens.add({ targets: [c, sh], x: -260, duration: 1000, ease: 'Sine.in', onComplete: () => { c.destroy(); sh.destroy(); } });
    this.tweens.add({ targets: c, y: CUST_FEET - 20, duration: 170, yoyo: true, repeat: 2 });
    this.idx++;
    this.time.delayedCall(1100, () => {
      if (this.idx >= this.order.length) this.finish(); else this.nextCustomer();
    });
  }

  hearts(x, y) {
    for (let i = 0; i < 9; i++) {
      const t = this.add.text(x + Phaser.Math.Between(-90, 90), y + Phaser.Math.Between(0, 80), pick(['❤', '★', '❤']), { fontFamily: FONT, fontSize: Phaser.Math.Between(34, 60) + 'px', color: pick(['#ff6b8b', '#ffd166', '#ff8fab']) }).setOrigin(0.5).setDepth(70);
      this.tweens.add({ targets: t, y: t.y - Phaser.Math.Between(110, 220), x: t.x + Phaser.Math.Between(-60, 60), alpha: 0, angle: Phaser.Math.Between(-40, 40), duration: Phaser.Math.Between(900, 1400), ease: 'Cubic.out', onComplete: () => t.destroy() });
    }
  }

  flyStar() {
    const st = this.add.text(CUST_X, 300, '★', { fontFamily: FONT, fontSize: '90px', color: '#ffd166', stroke: '#7a3e1d', strokeThickness: 8 }).setOrigin(0.5).setDepth(80);
    this.tweens.add({ targets: st, x: W - 80, y: 50, scale: 0.5, duration: 900, ease: 'Cubic.inOut', onComplete: () => { st.destroy(); this.tweens.add({ targets: this.starText, scale: 1.25, duration: 120, yoyo: true }); } });
  }

  finish() {
    SFX.win();
    this.hero.play('cheer');
    const n = this.order.length;
    const c = this.add.container(0, 0).setDepth(2000);
    c.add(this.add.rectangle(0, 0, W, H, 0x1d3557, 0.5).setOrigin(0).setInteractive());
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(330, 150, 940, 600, 40);
    c.add(g);
    c.add(this.add.text(800, 240, 'Sklepik zamknięty!', { fontFamily: FONT, fontSize: '66px', fontStyle: 'bold', color: '#e76f51' }).setOrigin(0.5));
    c.add(this.add.text(800, 345, `Obsłużeni klienci: ${n}.  W kasie: ${this.cash} zł.`, { fontFamily: FONT, fontSize: '38px', color: '#1d3557' }).setOrigin(0.5));
    const big = this.stars >= n ? 3 : this.stars >= n - 2 ? 2 : 1;
    trzyGwiazdki(this, 800, 470, big, 130, c);
    const nowy = rekord('sklepik', this.stars);
    c.add(this.add.text(800, 570, `Za pierwszym razem: ${this.stars} z ${n}${nowy ? '. Nowy rekord!' : ''}`, { fontFamily: FONT, fontSize: '32px', color: '#457b9d' }).setOrigin(0.5));
    const b = button(this, 800, 670, 460, 100, big >= 2 ? 'Następny dzień' : 'Jeszcze raz', 0x2a9d8f, () => { if (big >= 2) Shop.dzien++; this.scene.restart(); }, 50);
    b.setDepth(2001);
    say(big === 3 ? 'Brawo! Wszystkie reszty wydane bezbłędnie!' : 'Brawo! Sklepik zamknięty.');
  }
}

Shop.dzien = 1;

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W, height: H,
    transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Shop],
  });
});
