// Skoczek liczb: gra w Phaserze 4.
// Bohater skacze po kamieniach-liczbach (+1/-1 krótki skok, +10/-10 długi skok) do liczby-celu.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const STEP = 120;            // odległość między kamieniami (px)
const GROUND_Y = 570;        // wysokość, na której stoją stopy bohatera
const HERO_H = 300;          // wysokość bohatera na ekranie
const ROUNDS = 5;           // ile flag w jednej grze
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';

// ---------- dźwięki z WebAudio (bez plików) ----------
const SFX = {
  hop: () => beep([520, 780], 0.07),
  long: () => beep([400, 600, 900], 0.08),
  win: () => beep([523, 659, 784, 1047], 0.13, 'triangle', 0.22),
  bump: () => beep([220, 160], 0.12, 'sawtooth', 0.1),
  tap: () => beep([880], 0.04, 'sine', 0.1),
};

function rand(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }

// minimalna liczba skoków z a do b przy ruchach ±1 i ±10
function minJumps(a, b) {
  const d = Math.abs(b - a);
  const t = Math.floor(d / 10), o = d % 10;
  return Math.min(t + o, t + 1 + (10 - o));
}

// Zadania rundy: od samej liczby do działań. show = czy flaga i oś zdradzają liczbę.
function makeTask(round, from) {
  for (;;) {
    let t, text, mowa, show = true;
    const a = rand(11, 79), b = rand(6, 29);
    if (round === 0) { t = rand(12, 45); text = `Skocz na ${t}!`; mowa = `Skocz na ${t}`; }
    else if (round === 1) { const d = rand(2, 9), j = rand(1, 9); t = d * 10 + j; text = `${d} dziesiątek i ${j} jedności`.replace(/^([234]) dziesiątek/, '$1 dziesiątki').replace(/ 1 jedności/, ' 1 jedność'); mowa = text; }
    else if (round === 2) { t = a + b; text = `${a} + ${b} = ?`; mowa = `Ile to jest ${a} dodać ${b}?`; show = false; }
    else if (round === 3) { t = a + 20 - b; text = `${a + 20} − ${b} = ?`; mowa = `Ile to jest ${a + 20} odjąć ${b}?`; show = false; }
    else { const k = pickOne([10, 20, 30]), up = Math.random() < 0.5; t = up ? a + k : a + 10 - k; text = up ? `O ${k} więcej niż ${a}` : `O ${k} mniej niż ${a + 10}`; mowa = text; show = false; }
    if (t < 3 || t > 98 || Math.abs(t - from) < 8 || minJumps(from, t) > 9) continue;
    return { t, text, mowa, show };
  }
}
const pickOne = a => a[Math.floor(Math.random() * a.length)];

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    const L = this.load;
    wczytajPrzyjaciol(this);
    L.image('bg', ASSETS.bg);
    if (ASSETS.island) L.image('island', ASSETS.island);
    for (const [key, a] of Object.entries(ASSETS.anims)) {
      L.spritesheet(key, a.src, { frameWidth: a.fw, frameHeight: a.fh });
    }
  }
  create() {
    animujPrzyjaciol(this);
    for (const [key, a] of Object.entries(ASSETS.anims)) {
      this.anims.create({
        key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: a.n - 1 }),
        frameRate: a.fps, repeat: a.loop ? -1 : 0,
      });
    }
    this.scene.start('play');
  }
}

class Play extends Phaser.Scene {
  constructor() { super('play'); }

  create() {
    this.cameras.main.setBounds(-W, 0, 101 * STEP + 2 * W, H);

    // tło z paralaksą (dwie kopie obok siebie, przewija się wolniej niż świat)
    // kafelki odbijane lustrzanie, żeby nie było widać szwów
    for (let i = -1; i < 6; i++) {
      this.add.image(i * W, 0, 'bg').setOrigin(0, 0).setDisplaySize(W + 2, H).setScrollFactor(0.15, 0).setFlipX(i % 2 !== 0).setTint(0xdfe6f2);
    }

    // kamienie-liczby 0..100
    this.stones = [];
    for (let n = 0; n <= 100; n++) this.stones.push(this.makeStone(n));

    // bohater
    this.num = 0;
    const ia = ASSETS.anims.idle;
    this.hero = ozyw(this.add.sprite(this.xOf(0), GROUND_Y, 'idle'), 0.16).setOrigin(0.5, ia.feet);
    this.hero.setScale(HERO_H / ia.stand_h);
    this.hero.play('idle');
    this.heroBob = 0;

    this.cameras.main.startFollow(this.hero, true, 0.08, 0, 0, 0);
    this.cameras.main.scrollY = 0;

    // cień pod bohaterem
    this.shadow = this.add.ellipse(this.hero.x, GROUND_Y + 4, 150, 26, 0x2a3b6b, 0.25);
    this.children.moveBelow(this.shadow, this.hero);

    this.makeHud();
    this.busy = false;
    // po odświeżeniu strony (nowa wersja) wracamy na to samo miejsce
    const saved = window.claude?.hot?.data;
    if (saved && typeof saved.num === 'number') {
      this.num = saved.num; this.stars = saved.stars | 0;
      this.hero.x = this.xOf(this.num);
    }
    window.claude?.hot?.snapshot?.(() => ({ num: this.num, stars: this.stars }));
    this.roundNo = 0;
    this.friendOrder = Phaser.Utils.Array.Shuffle(PRZYJACIELE.map((_, i) => i));
    const pierwszy = !Play.seenIntro;
    this.newRound();
    if (pierwszy) { Play.seenIntro = true; this.intro(); }

    // klawiatura (dla komputera)
    this.input.keyboard.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard.on('keydown-UP', () => this.move(10));
    this.input.keyboard.on('keydown-DOWN', () => this.move(-10));
  }

  xOf(n) { return n * STEP; }

  makeStone(n) {
    const x = this.xOf(n), big = n % 10 === 0;
    const c = this.add.container(x, GROUND_Y);
    const w = big ? 128 : 104;
    let base;
    if (ASSETS.island) {
      base = this.add.image(0, -10, 'island').setOrigin(0.5, 0);
      base.setScale(w / base.width);
      if (big) base.setTint(0xfff1b8);
    } else {
      base = this.add.graphics();
      base.fillStyle(0x8a5a3c, 1); base.fillRoundedRect(-w / 2 + 6, 8, w - 12, 46, 18);
      base.fillStyle(0xa8714c, 1); base.fillTriangle(-w / 2 + 14, 40, w / 2 - 14, 40, 0, 96);
      base.fillStyle(big ? 0xffc93c : 0x7ed957, 1); base.fillRoundedRect(-w / 2, 0, w, 24, 12);
    }
    const t = this.add.text(0, 58, String(n), {
      fontFamily: FONT, fontSize: big ? '44px' : '32px', fontStyle: 'bold',
      color: big ? '#ffd23f' : '#ffffff', stroke: '#3b2314', strokeThickness: 8,
    }).setOrigin(0.5, 0);
    c.add([base, t]);
    this.tweens.add({ targets: c, y: GROUND_Y + 6, duration: 1400 + (n % 7) * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: (n % 5) * 200 });
    return c;
  }

  // mała oś 0-100: widać, gdzie jest bohater, a gdzie flaga
  mapX(n) { return W / 2 - 500 + n * 10; }
  makeMap() {
    const y = 722, g = this.add.graphics().setScrollFactor(0);
    g.fillStyle(0x1d3557, 0.55); g.fillRoundedRect(W / 2 - 550, y - 30, 1100, 62, 31);
    g.fillStyle(0xffffff, 0.9); g.fillRoundedRect(this.mapX(0), y - 13, 1000, 6, 3);
    for (let n = 0; n <= 100; n += 10) {
      g.fillRect(this.mapX(n) - 2, y - 18, 4, 16);
      this.add.text(this.mapX(n), y + 13, String(n), { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setScrollFactor(0);
    }
    this.mapFlag = this.add.star(0, y - 10, 5, 8, 18, 0xffd23f).setStrokeStyle(3, 0xe09f00).setScrollFactor(0);
    this.mapHero = this.add.circle(0, y - 10, 12, 0xe63946).setStrokeStyle(4, 0xffffff).setScrollFactor(0);
  }

  makeHud() {
    this.makeMap();
    glosnik(this, 70, H - 70);
    const font = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
    // tablica celu
    const panel = this.add.graphics().setScrollFactor(0);
    panel.fillStyle(0xffffff, 0.92); panel.fillRoundedRect(W / 2 - 300, 24, 600, 120, 36);
    panel.lineStyle(6, 0xffb703, 1); panel.strokeRoundedRect(W / 2 - 300, 24, 600, 120, 36);
    const pole = this.add.rectangle(W / 2, 84, 600, 120, 0xffffff, 0.001).setScrollFactor(0).setInteractive({ useHandCursor: true });
    pole.on('pointerdown', () => this.task && say(this.task.mowa));
    this.goalText = this.add.text(W / 2, 84, '', { fontFamily: font, fontSize: '54px', fontStyle: 'bold', color: '#1d3557' })
      .setOrigin(0.5).setScrollFactor(0);
    this.infoText = this.add.text(40, 40, '', { fontFamily: font, fontSize: '34px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 8 })
      .setScrollFactor(0);
    this.scoreText = this.add.text(W - 40, 40, '', { fontFamily: font, fontSize: '40px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 8 })
      .setOrigin(1, 0).setScrollFactor(0);
    this.roundText = this.add.text(W / 2, 160, '', { fontFamily: font, fontSize: '30px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 7 }).setOrigin(0.5).setScrollFactor(0);
    // liczba nad bohaterem
    this.bubble = this.add.text(0, 0, '0', { fontFamily: font, fontSize: '46px', fontStyle: 'bold', color: '#e63946', stroke: '#ffffff', strokeThickness: 10 })
      .setOrigin(0.5, 1);

    // duże przyciski (tablica interaktywna)
    this.btns = {};
    const defs = [[-10, '−10', 0x457b9d], [-1, '−1', 0x6c9bd2], [1, '+1', 0x52b788], [10, '+10', 0x2d6a4f]];
    defs.forEach(([d, label, col], i) => {
      const x = W / 2 + (i - 1.5) * 230, y = H - 82;
      const b = this.add.container(x, y).setScrollFactor(0).setSize(200, 120);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.18); g.fillRoundedRect(-100, -52, 200, 120, 34);
      g.fillStyle(col, 1); g.fillRoundedRect(-100, -60, 200, 120, 34);
      g.fillStyle(0xffffff, 0.22); g.fillRoundedRect(-84, -52, 168, 30, 15);
      const t = this.add.text(0, 0, label, { fontFamily: font, fontSize: '62px', fontStyle: 'bold', color: '#ffffff', stroke: '#00000033', strokeThickness: 4 }).setOrigin(0.5);
      b.add([g, t]);
      b.setInteractive({ useHandCursor: true });
      this.btns[d] = b;
      b.on('pointerdown', () => {
        SFX.tap();
        this.tweens.add({ targets: b, scaleX: 0.9, scaleY: 0.86, duration: 70, yoyo: true, ease: 'Quad.out' });
        this.move(d);
      });
    });

    this.stars = 0;
  }

  setGoal(t) {
    this.goalText.setText(t).setScale(1);
    if (this.goalText.width > 550) this.goalText.setScale(550 / this.goalText.width);
  }

  newRound() {
    // drugi etap: same działania
    this.task = makeTask(Play.etap > 1 ? 2 + (this.roundNo + Play.etap) % 3 : this.roundNo, this.num);
    const target = this.target = this.task.t;
    this.jumps = 0;
    this.best = minJumps(this.num, target);
    this.setGoal(this.task.text);
    this.roundText.setText(`${Play.etap > 1 ? `Etap ${Play.etap},  p` : 'P'}rzyjaciel ${this.roundNo + 1} z ${ROUNDS}`);
    if (Play.seenIntro) say(this.task.mowa);
    this.updateInfo();
    // cel: flaga i przyjaciel, który tam czeka
    if (this.flag) this.flag.destroy();
    const fx = this.xOf(target);
    this.flag = this.add.container(fx + 30, GROUND_Y - 4);
    const g = this.add.graphics();
    g.fillStyle(0x6b4f3a, 1); g.fillRect(-4, -170, 8, 170);
    g.fillStyle(0xe63946, 1); g.fillRoundedRect(4, -172, 96, 62, 10);
    const ft = this.flagText = this.add.text(52, -141, this.task.show ? String(target) : '?', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    this.flag.add([g, ft]);
    if (this.glow) this.glow.destroy();
    this.glow = this.add.ellipse(fx, GROUND_Y + 8, 150, 40, 0xffd23f, 0.55);
    this.children.moveBelow(this.glow, this.stones[0]);
    this.tweens.add({ targets: this.glow, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: this.flag, angle: { from: -3, to: 3 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (this.friend) this.friend.destroy();
    this.friend = przyjaciel(this, fx + 2 * STEP, GROUND_Y + 4, 250, this.friendOrder[this.roundNo % this.friendOrder.length]);
    this.children.moveBelow(this.friend, this.hero);
    this.children.moveBelow(this.flag, this.friend);
    this.mapFlag.setVisible(this.task.show).setX(this.mapX(target));
  }

  updateInfo() {
    this.infoText.setText(`Skoki: ${this.jumps}\nNajmniej: ${this.best}`);
    this.scoreText.setText('★ ' + this.stars);
  }

  move(d) {
    // jedno naciśnięcie w trakcie skoku zapamiętujemy i wykonujemy po lądowaniu
    if (this.busy) { if (this.moving) this.queued = d; return; }
    this.queued = null;
    const to = this.num + d;
    if (to < 0 || to > 100) { this.bump(); return; }
    this.busy = true;
    this.moving = true;
    this.jumps++;
    this.updateInfo();
    const long = Math.abs(d) === 10;
    (long ? SFX.long : SFX.hop)();
    const fromX = this.hero.x, toX = this.xOf(to);
    this.hero.setFlipX(d < 0);
    this.hero.play(long ? 'run' : 'jump');
    // krótki skok: unoszenie jest już w animacji z wideo, więc przesuwamy tylko w bok, gdy postać jest w powietrzu
    // długi skok: bieg + łuk w powietrzu
    const jl = ASSETS.anims.jump;
    const dur = long ? 900 : Math.round(1000 * jl.n / jl.fps);
    const peak = long ? 260 : 0;
    const smooth = t => t * t * (3 - 2 * t);
    this.tweens.addCounter({
      from: 0, to: 1, duration: dur, ease: long ? 'Sine.inOut' : 'Linear',
      onUpdate: tw => {
        const p = tw.getValue();
        const px = long ? p : smooth(Phaser.Math.Clamp((p - 0.15) / 0.65, 0, 1));
        this.hero.x = fromX + (toX - fromX) * px;
        this.hero.y = GROUND_Y - Math.sin(p * Math.PI) * peak;
      },
      onComplete: () => {
        this.num = to;
        this.moving = false;
        this.hero.y = GROUND_Y;
        // lądowanie: lekkie spłaszczenie
        const sx = this.hero.scaleX;
        this.tweens.add({ targets: this.hero, scaleY: sx * 0.9, scaleX: sx * 1.06, duration: 90, yoyo: true });
        this.dust(toX);
        if (to === this.target) this.win();
        else {
          this.hero.play('idle'); this.busy = false;
          const q = this.queued; this.queued = null;
          if (q) this.time.delayedCall(60, () => this.move(q)); else this.hint();
        }
      },
    });
  }

  hint() {
    if (this.jumps < this.best + 3) return;
    const d = this.target - this.num;
    const k = Math.abs(d) >= 6 ? (d > 0 ? 10 : -10) : (d > 0 ? 1 : -1);
    const b = this.btns[k];
    if (this.hintTw) this.hintTw.stop();
    this.btns[-10].setScale(1); this.btns[-1].setScale(1); this.btns[1].setScale(1); this.btns[10].setScale(1);
    this.hintTw = this.tweens.add({ targets: b, scale: 1.12, duration: 350, yoyo: true, repeat: 3 });
  }

  bump() {
    SFX.bump();
    this.busy = true;
    this.hero.play('sad');
    this.cameras.main.shake(180, 0.006);
    this.time.delayedCall(1300, () => { this.hero.play('idle'); this.busy = false; });
  }

  win() {
    SFX.win();
    const earned = this.jumps <= this.best ? 3 : this.jumps <= this.best + 2 ? 2 : 1;
    this.stars += earned;
    this.updateInfo();
    this.hero.setFlipX(false);
    this.hero.play('cheer');
    this.confetti(this.hero.x);
    this.flagText.setText(String(this.target));
    this.friend.hop(4, 46); serca(this, this.friend.x, GROUND_Y - 270);
    const gw = '★'.repeat(earned);
    this.setGoal(this.task.show ? `${['Udało się!', 'Super!', 'Najkrócej!'][earned - 1]} ${gw}` : `${this.task.text.includes('?') ? this.task.text.replace('?', this.target) : this.task.text + ' to ' + this.target} ${gw}`);
    this.roundNo = (this.roundNo || 0) + 1;
    this.time.delayedCall(3300, () => {
      this.hero.play('idle');
      if (this.roundNo >= ROUNDS) { this.summary(); return; }
      this.busy = false;
      this.newRound();
    });
  }

  summary() {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(5000);
    const g = this.add.graphics();
    g.fillStyle(0x1d3557, 0.55); g.fillRect(0, 0, W, H);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(W / 2 - 400, 180, 800, 460, 44);
    g.lineStyle(8, 0xffb703, 1); g.strokeRoundedRect(W / 2 - 400, 180, 800, 460, 44);
    const max = ROUNDS * 3, nowy = rekord('skoczek', this.stars);
    const t1 = this.add.text(W / 2, 250, this.stars >= max - 2 ? 'Mistrz skakania!' : 'Brawo!', { fontFamily: FONT, fontSize: '64px', fontStyle: 'bold', color: '#1d3557' }).setOrigin(0.5);
    const t3 = this.add.text(W / 2, 480, nowy ? `Nowy rekord: ${this.stars} z ${max}!` : `Gwiazdki: ${this.stars} z ${max}   Rekord: ${pamiec.get('rekord.skoczek', this.stars)}`, { fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: '#457b9d' }).setOrigin(0.5);
    c.add([g, t1, t3]);
    trzyGwiazdki(this, W / 2, 380, this.stars >= max - 2 ? 3 : this.stars >= max * 0.6 ? 2 : 1, 130, c);
    const b = this.add.container(W / 2, 570).setSize(340, 100).setScrollFactor(0);
    const bg = this.add.graphics(); bg.fillStyle(0x52b788, 1); bg.fillRoundedRect(-170, -50, 340, 100, 30);
    const dalej = this.stars >= max * 0.6;
    const bt = this.add.text(0, 0, dalej ? 'Następny etap' : 'Jeszcze raz', { fontFamily: FONT, fontSize: '42px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    b.add([bg, bt]); c.add(b);
    b.setInteractive({ useHandCursor: true }).on('pointerdown', () => { SFX.tap(); if (dalej) Play.etap++; this.scene.restart(); });
  }

  intro() {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(5000);
    const g = this.add.graphics();
    g.fillStyle(0x1d3557, 0.45); g.fillRect(0, 0, W, H);
    g.fillStyle(0xffffff, 0.97); g.fillRoundedRect(W / 2 - 430, 170, 860, 480, 44);
    g.lineStyle(8, 0xffb703, 1); g.strokeRoundedRect(W / 2 - 430, 170, 860, 480, 44);
    const t1 = this.add.text(W / 2, 260, 'Skoczek liczb', { fontFamily: FONT, fontSize: '72px', fontStyle: 'bold', color: '#1d3557' }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, 390, 'Doprowadź bohatera do przyjaciela przy fladze.\n+1 i −1 to mały skok, +10 i −10 to wielki skok.\nIm mniej skoków, tym więcej gwiazdek!', { fontFamily: FONT, fontSize: '36px', color: '#1d3557', align: 'center', lineSpacing: 10 }).setOrigin(0.5);
    c.add([g, t1, t2]);
    const b = this.add.container(W / 2, 560).setSize(300, 100).setScrollFactor(0);
    const bg = this.add.graphics(); bg.fillStyle(0x52b788, 1); bg.fillRoundedRect(-150, -50, 300, 100, 30);
    const bt = this.add.text(0, 0, 'Graj!', { fontFamily: FONT, fontSize: '52px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    b.add([bg, bt]); c.add(b);
    this.tweens.add({ targets: b, scale: 1.06, duration: 600, yoyo: true, repeat: -1 });
    this.busy = true;
    b.setInteractive({ useHandCursor: true }).on('pointerdown', () => { SFX.tap(); c.destroy(); this.busy = false; say(this.task.mowa); });
  }

  dust(x) {
    for (let i = 0; i < 8; i++) {
      const p = this.add.circle(x + rand(-50, 50), GROUND_Y - 4, rand(6, 12), 0xffffff, 0.8);
      this.tweens.add({ targets: p, x: p.x + rand(-60, 60), y: p.y - rand(10, 40), alpha: 0, scale: 0.3, duration: 450, onComplete: () => p.destroy() });
    }
  }

  confetti(x) {
    const cols = [0xe63946, 0xffb703, 0x52b788, 0x457b9d, 0xf72585, 0xffffff];
    for (let i = 0; i < 60; i++) {
      const star = this.add.star(x, GROUND_Y - 200, 5, 7, 16, cols[i % cols.length]);
      const ang = Math.random() * Math.PI * 2, sp = rand(200, 520);
      this.tweens.add({
        targets: star, x: x + Math.cos(ang) * sp, y: GROUND_Y - 200 + Math.sin(ang) * sp + 200,
        angle: rand(-360, 360), alpha: 0, duration: rand(900, 1500), ease: 'Cubic.out', onComplete: () => star.destroy(),
      });
    }
  }

  update(time) {
    // rysujemy tylko kamienie w kadrze (słabsze tablety)
    const cx = this.cameras.main.scrollX;
    this.stones.forEach((s, n) => s.setVisible(Math.abs(this.xOf(n) - cx - W / 2) < W / 2 + 160));
    this.mapHero.x = this.mapX(Phaser.Math.Clamp(this.hero.x / STEP, 0, 100));
    this.shadow.x = this.hero.x;
    const lift = (GROUND_Y - this.hero.y) / 300;
    this.shadow.setScale(1 - lift * 0.5).setAlpha(0.25 - lift * 0.12);
    this.bubble.setPosition(this.hero.x, Math.max(200, this.hero.y - HERO_H - 4)).setText(String(this.num));
  }
}

Play.etap = 1;

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W, height: H,
    transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    scene: [Boot, Play],
  });
});
