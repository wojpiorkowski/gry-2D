// Ortograficzny biegacz: gra w Phaserze 4.
// Superbohater biegnie, z prawej nadjeżdża przeszkoda ze słowem z luką.
// Dobra litera = skok nad przeszkodą, zła = potknięcie i pokazanie poprawnej pisowni.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const GROUND_Y = 640;        // stopy bohatera
const HERO_X = 420;
const HERO_H = 320;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const ROUND = 10;            // słów w rundzie

// Słowa w nawiasie kwadratowym mają lukę. Tylko jedna trudność w słowie.
const WORDS = {
  ou: {
    name: 'ó czy u', a: 'ó', b: 'u',
    list: ['g[ó]ra', 'mr[ó]z', 'ogr[ó]d', 'w[ó]z', 'st[ó]ł', 'kr[ó]l', 'oł[ó]wek', 'pi[ó]ro', 'c[ó]rka',
      'k[ó]łko', 's[ó]l', 'sk[ó]ra', 'n[ó]żka', 'k[ó]zka', 'og[ó]rek', 'wiewi[ó]rka', 'jask[ó]łka',
      'k[u]ra', 'b[u]ty', 'l[u]stro', '[u]lica', 'k[u]bek', 'z[u]pa', 'c[u]kierek', 'g[u]zik', 't[u]lipan', 's[u]fit', 'm[u]zyka', 'k[u]bełek'],
  },
  rz: {
    name: 'rz czy ż', a: 'rz', b: 'ż',
    list: ['[rz]eka', 'zwie[rz]ę', 'wa[rz]ywo', 'd[rz]ewo', 'bu[rz]a', 'k[rz]esło', 'ma[rz]ec', 'tale[rz]', 'g[rz]yb', 'p[rz]yjaciel', '[rz]epa', 'ko[rz]eń', 'pot[rz]eba',
      '[ż]aba', '[ż]yrafa', 'ły[ż]ka', 'wie[ż]a', 'pla[ż]a', '[ż]uk', 'je[ż]', 'ba[ż]ant', '[ż]elazko', 'je[ż]yna', 'gara[ż]', 'baga[ż]'],
  },
  ch: {
    name: 'ch czy h', a: 'ch', b: 'h',
    list: ['[ch]leb', 'mu[ch]a', 'u[ch]o', 'da[ch]', '[ch]mura', '[ch]omik', '[ch]łopiec', 'ku[ch]nia', 's[ch]ody', 'pa[ch]nie', 'ko[ch]am', 'stra[ch]',
      '[h]erbata', '[h]amak', '[h]ipopotam', '[h]arfa', '[h]okej', '[h]elikopter', '[h]otel', 'bo[h]ater', '[h]ałas', '[h]umor', '[h]ulajnoga', 'wa[h]adło'],
  },
};

// ---------- dźwięki ----------
const SFX = {
  good: () => beep([660, 880, 1175], 0.09),
  bad: () => beep([260, 190], 0.16, 'sawtooth', 0.1),
  tap: () => beep([880], 0.04, 'sine', 0.1),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
};

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function parse(w) { const m = w.match(/^(.*)\[(.+)\](.*)$/); return { pre: m[1], ans: m[2], post: m[3], full: m[1] + m[2] + m[3] }; }

// ---------- wspólne: przycisk ----------
function button(scene, x, y, w, h, label, col, onTap, size = 64) {
  const b = scene.add.container(x, y).setScrollFactor(0).setSize(w, h);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.2); g.fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 34);
  g.fillStyle(col, 1); g.fillRoundedRect(-w / 2, -h / 2, w, h, 34);
  g.fillStyle(0xffffff, 0.22); g.fillRoundedRect(-w / 2 + 16, -h / 2 + 8, w - 32, h * 0.26, 16);
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: '#ffffff', stroke: '#00000040', strokeThickness: 6 }).setOrigin(0.5);
  b.add([g, t]); b.label = t;
  b.setInteractive({ useHandCursor: true });
  b.on('pointerdown', () => {
    SFX.tap();
    scene.tweens.add({ targets: b, scaleX: 0.92, scaleY: 0.88, duration: 70, yoyo: true, ease: 'Quad.out' });
    onTap();
  });
  return b;
}

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    wczytajPrzyjaciol(this);
    this.load.image('bg', ASSETS.bg);
    if (ASSETS.island) this.load.image('island', ASSETS.island);
    for (const [key, a] of Object.entries(ASSETS.anims)) this.load.spritesheet(key, a.src, { frameWidth: a.fw, frameHeight: a.fh });
  }
  create() {
    animujPrzyjaciol(this);
    for (const [key, a] of Object.entries(ASSETS.anims)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: a.n - 1 }), frameRate: a.fps, repeat: a.loop ? -1 : 0 });
    }
    // tło lustrzane x2, żeby przewijało się bez szwu
    const src = this.textures.get('bg').getSourceImage();
    const ct = this.textures.createCanvas('bg2', src.width * 2, src.height);
    const c = ct.getContext();
    c.drawImage(src, 0, 0);
    c.save(); c.translate(src.width * 2, 0); c.scale(-1, 1); c.drawImage(src, 0, 0); c.restore();
    ct.refresh();
    // pas ziemi (trawa + ziemia) jako kafelek
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x9b6a45, 1); g.fillRect(0, 30, 256, 230);
    g.fillStyle(0x87583a, 1);
    for (let i = 0; i < 14; i++) g.fillCircle((i * 47) % 256, 70 + (i * 37) % 170, 10 + (i % 4) * 4);
    g.fillStyle(0x6fcf4a, 1); g.fillRect(0, 0, 256, 40);
    g.fillStyle(0x8fe36a, 1); for (let i = 0; i < 16; i++) g.fillTriangle(i * 16, 40, i * 16 + 8, 22 + (i % 3) * 4, i * 16 + 16, 40);
    g.fillStyle(0x57b03a, 1); g.fillRect(0, 36, 256, 8);
    g.generateTexture('ground', 256, 260);
    this.scene.start('menu');
  }
}

class Menu extends Phaser.Scene {
  constructor() { super('menu'); }
  create() {
    this.add.image(0, 0, 'bg2').setOrigin(0).setDisplaySize(W * 2, H);
    this.add.rectangle(0, 0, W, H, 0xffffff, 0.25).setOrigin(0);
    const a = ASSETS.anims.idle;
    ozyw(this.add.sprite(330, 740, 'idle')).setOrigin(0.5, a.feet).setScale(420 / a.stand_h).play('idle');
    this.add.text(1000, 150, 'Ortograficzny biegacz', { fontFamily: FONT, fontSize: '76px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 14 }).setOrigin(0.5);
    this.add.text(1000, 222, 'Kliknij brakującą literę, zanim dobiegniesz do przeszkody!', { fontFamily: FONT, fontSize: '36px', color: '#1d3557', stroke: '#ffffff', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(1000, 290, 'Wybierz, co ćwiczymy:', { fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: '#1d3557', stroke: '#ffffff', strokeThickness: 10 }).setOrigin(0.5);
    glosnik(this, 70, H - 70);
    let wolno = pamiec.get('biegacz.wolno', Menu.wolno);
    const tb = button(this, 330, 830, 380, 84, '', 0xf4a261, () => { wolno = !wolno; Menu.wolno = wolno; pamiec.set('biegacz.wolno', wolno); opisz(); }, 36);
    const opisz = () => tb.label.setText(wolno ? 'Tempo: spokojne' : 'Tempo: szybkie');
    opisz();
    const opts = [['ou', 'ó  /  u', 0xe76f51], ['rz', 'rz  /  ż', 0x2a9d8f], ['ch', 'ch  /  h', 0x457b9d], ['all', 'wszystko', 0x9b5de5]];
    opts.forEach(([k, label, col], i) => {
      button(this, 1000, 410 + i * 125, 520, 110, label, col, () => this.scene.start('run', { mode: k }), 58);
      const best = pamiec.get('biegacz.' + k, 0);
      for (let j = 0; j < 3; j++) this.add.star(1305 + j * 62, 410 + i * 125, 5, 13, 28, j < best ? 0xffd23f : 0xffffff, j < best ? 1 : 0.55).setStrokeStyle(4, j < best ? 0xe09f00 : 0x9fb3c8);
    });
  }
}

class Run extends Phaser.Scene {
  constructor() { super('run'); }

  init(data) { this.mode = data.mode || 'ou'; }

  create() {
    this.bg = this.add.tileSprite(0, 0, W, H, 'bg2').setOrigin(0);
    this.bg.tileScaleX = this.bg.tileScaleY = H / this.textures.get('bg2').getSourceImage().height;
    this.bg.setTint(0xe4ebf5);
    this.ground = this.add.tileSprite(0, GROUND_Y - 8, W, H - GROUND_Y + 8, 'ground').setOrigin(0);

    const a = ASSETS.anims.run;
    this.hero = ozyw(this.add.sprite(HERO_X, GROUND_Y, 'run')).setOrigin(0.5, a.feet).setScale(HERO_H / a.stand_h);
    this.hero.play('run');
    this.shadow = this.add.ellipse(HERO_X, GROUND_Y + 6, 170, 26, 0x2a3b6b, 0.22);
    this.children.moveBelow(this.shadow, this.hero);

    // scena jest używana ponownie, więc czyścimy obiekty z poprzedniego biegu
    this.obs = null; this.friend = null; this.answered = false;
    // kolejka słów
    let pool;
    if (this.mode === 'all') pool = [].concat(...Object.entries(WORDS).map(([k, v]) => v.list.map(w => ({ w, k }))));
    else pool = WORDS[this.mode].list.map(w => ({ w, k: this.mode }));
    this.queue = shuffle(pool).slice(0, ROUND);
    this.idx = 0; this.good = 0; this.streak = 0; this.mistakes = []; this.results = []; this.bestStreak = 0; this.repeated = false;

    // HUD
    this.add.text(36, 30, WORDS[this.mode] ? WORDS[this.mode].name : 'wszystko', { fontFamily: FONT, fontSize: '38px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 9 });
    this.progress = this.add.text(W - 36, 30, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 9 }).setOrigin(1, 0);
    this.btnA = button(this, W / 2 - 190, H - 90, 320, 130, '', 0xe76f51, () => this.answer(0), 80);
    this.btnB = button(this, W / 2 + 190, H - 90, 320, 130, '', 0x2a9d8f, () => this.answer(1), 80);
    this.input.keyboard.on('keydown-LEFT', () => this.answer(0));
    this.input.keyboard.on('keydown-RIGHT', () => this.answer(1));

    glosnik(this, 70, H - 70, 38, 0, 0, false);
    button(this, 165, H - 70, 84, 76, '☰', 0x457b9d, () => this.scene.start('menu'), 38);
    // trasa do mety: bohater, przeszkody i przyjaciel na końcu
    this.friendNo = Phaser.Math.Between(0, PRZYJACIELE.length - 1);
    this.route = this.add.graphics();
    this.combo = this.add.text(36, 84, '', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#ffd23f', stroke: '#9d3c00', strokeThickness: 9 });
    this.lines = this.add.graphics();
    // tempo wybrane w menu: spokojne albo szybkie
    const wolno = pamiec.get('biegacz.wolno', Menu.wolno);
    this.vMin = wolno ? 180 : 250; this.vMax = wolno ? 260 : 400;
    this.speed = wolno ? 200 : 280;   // px/s przewijania
    // odliczanie przed startem
    this.state = 'stop';
    this.hero.play('idle');
    const steps = ['3', '2', '1', 'Start!'];
    steps.forEach((t, i) => this.time.delayedCall(i * 700, () => {
      this.banner(t, i === 3 ? 0x52b788 : 0xffb703);
      if (i === 3) { this.state = 'run'; this.hero.play('run'); this.time.delayedCall(500, () => this.spawn()); }
    }));
  }

  updateHud() { const n = this.queue.length; this.progress.setText(`${Math.min(this.idx + 1, n)} / ${n}   ★ ${this.good}`); this.drawRoute(); }

  drawRoute() {
    const g = this.route, n = this.queue.length, x0 = 480, w = 640, y = 54;
    g.clear();
    g.fillStyle(0x1d3557, 0.55); g.fillRoundedRect(x0 - 40, y - 30, w + 80, 60, 30);
    g.fillStyle(0xffffff, 0.5); g.fillRoundedRect(x0, y - 4, w, 8, 4);
    for (let i = 0; i < n; i++) {
      const res = this.results[i];
      g.fillStyle(res === undefined ? 0xffffff : res ? 0x52b788 : 0xe76f51, 1);
      g.fillCircle(x0 + w * i / n, y, i === this.idx ? 15 : 11);
      if (i === this.idx) { g.lineStyle(5, 0xffd23f, 1); g.strokeCircle(x0 + w * i / n, y, 18); }
    }
    g.fillStyle(0xffffff, 1); g.fillRect(x0 + w - 2, y - 24, 5, 44);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { g.fillStyle((a + b) % 2 ? 0x1d3557 : 0xffffff, 1); g.fillRect(x0 + w + 3 + a * 10, y - 24 + b * 11, 10, 11); }
  }

  spawn() {
    if (this.idx >= this.queue.length && this.mistakes.length && !this.repeated) {
      // błędne słowa wracają na koniec rundy (najwyżej 3)
      this.repeated = true;
      this.mistakes.slice(0, 3).forEach(m => this.queue.push({ ...m, again: true }));
      this.banner('Powtórka trudnych słów!');
    }
    if (this.idx >= this.queue.length) { this.finish(); return; }
    const item = this.queue[this.idx];
    const set = WORDS[item.k];
    const p = parse(item.w);
    // luka zawsze tej samej szerokości, żeby jej długość nie zdradzała odpowiedzi
    this.cur = { ...p, set };
    // losowa kolejność na przyciskach? Nie: stała kolejność, łatwiej dziecku
    // kolory przycisków zostają, zmienia się tylko litera
    this.btnA.label.setText(set.a); this.btnB.label.setText(set.b);
    this.updateHud();

    // przeszkoda: krzaczek-kłoda + tabliczka ze słowem nad nią
    const c = this.add.container(W + 260, GROUND_Y);
    const log = this.add.graphics();
    const typ = this.idx % 3;
    log.fillStyle(0x1f4d1f, 0.25); log.fillEllipse(0, 2, 210, 22);
    if (typ === 0) {
      // kłoda
      log.fillStyle(0x6a3f22, 1); log.fillEllipse(-74, -36, 40, 72);
      pas(log, -76, -72, 148, 72, 0xb67c4d, 0x5f381d, 12);
      log.lineStyle(3, 0x54301a, 0.5); [[-60, -50, 20], [-30, -28, 60], [-50, -14, 30]].forEach(([a, b, w]) => log.lineBetween(a, b, a + w, b));
      log.fillStyle(0x8a5a34, 1); log.fillEllipse(72, -36, 46, 72); log.fillStyle(0xe2b57f, 1); log.fillEllipse(73, -36, 34, 58);
      log.lineStyle(3, 0xb98550, 1); log.strokeEllipse(73, -36, 22, 38); log.strokeEllipse(73, -36, 9, 16);
      kula(log, -44, -72, 22, 0x2c8a3b, 0x93e07a, 5); kula(log, -16, -78, 17, 0x2c8a3b, 0x93e07a, 5);
    } else if (typ === 1) {
      // głazy
      kula(log, -30, -36, 50, 0x5c677d, 0xc6cfdb); kula(log, 40, -27, 38, 0x56617a, 0xb4bfce); kula(log, 4, -15, 22, 0x5c677d, 0xbcc6d4);
      log.fillStyle(0x4fa63a, 1); for (let q = -84; q < 86; q += 17) log.fillTriangle(q, 2, q + 13, 2, q + 6, -14 - (Math.abs(q) % 9));
    } else {
      // płotek
      [-66, -22, 22, 66].forEach(px => { log.fillStyle(0xf0ae6c, 1); log.fillTriangle(px - 15, -82, px + 15, -82, px, -106); pas(log, px - 15, -84, 30, 86, 0xf0ae6c, 0xb8692c); log.fillStyle(0xffffff, 0.25); log.fillRect(px - 12, -80, 5, 78); });
      [-64, -32].forEach(py => { pas(log, -94, py, 188, 15, 0xd58a48, 0x9a5522, 4); });
    }
    const post = this.add.graphics();
    post.fillStyle(0x6b4f3a, 1); post.fillRect(-6, -330, 12, 260);
    const board = this.add.graphics();
    const txt = this.add.text(0, -380, p.pre + (item.k === 'ou' ? '_' : '__') + p.post, {
      fontFamily: FONT, fontSize: '78px', fontStyle: 'bold', color: '#1d3557',
    }).setOrigin(0.5);
    const bw = Math.max(320, txt.width + 90);
    board.fillStyle(0x000000, 0.18); board.fillRoundedRect(-bw / 2, -440 + 8, bw, 120, 30);
    board.fillStyle(0xfff8e7, 1); board.fillRoundedRect(-bw / 2, -440, bw, 120, 30);
    board.lineStyle(8, 0xffb703, 1); board.strokeRoundedRect(-bw / 2, -440, bw, 120, 30);
    c.add([post, log, board, txt]);
    c.txt = txt; c.board = board; c.bw = bw;
    this.obs = c;
    this.children.moveBelow(c, this.hero);
    c.sign = [post, board, txt];
    this.answered = false;
    this.tweens.add({ targets: c, angle: { from: -1.5, to: 1.5 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  answer(i) {
    if (!this.obs || this.answered || this.state !== 'run') return;
    const choice = i === 0 ? this.cur.set.a : this.cur.set.b;
    this.answered = true;
    const ok = choice === this.cur.ans;
    const c = this.obs;
    c.txt.setText(this.cur.full).setColor(ok ? '#2d6a4f' : '#c1121f');
    say(this.cur.full);
    if (ok) {
      this.good++; this.streak++; this.results[this.idx] = true;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (this.streak >= 3) { this.combo.setText(`Seria ${this.streak}!`); this.tweens.add({ targets: this.combo, scale: { from: 1.5, to: 1 }, duration: 260, ease: 'Back.out' }); }
      if (this.streak === 3) this.banner('Super bieg!', 0xf77f00);
      SFX.good();
      this.sparkle(c.x, GROUND_Y - 380);
      this.speed = Math.min(this.vMax, this.speed + (this.streak >= 3 ? 22 : 10));
      // tabliczka odlatuje, żeby nie zasłaniać skoku
      this.tweens.add({ targets: c.sign, y: '-=90', alpha: 0, duration: 450, delay: 1200 });
    } else {
      this.streak = 0; this.results[this.idx] = false; this.combo.setText(''); this.speed = Math.max(this.vMin, this.speed - 25);
      if (!this.queue[this.idx].again) this.mistakes.push(this.queue[this.idx]);
      SFX.bad();
      // na tablicy tylko poprawna pisownia; skreślamy samą wybraną literę, a nie całe słowo
      c.txt.setColor('#2d6a4f');
      const zla = this.add.text(-70, -285, choice, { fontFamily: FONT, fontSize: '60px', fontStyle: 'bold', color: '#c1121f', stroke: '#ffffff', strokeThickness: 10 }).setOrigin(0.5);
      const dobra = this.add.text(70, -285, this.cur.ans, { fontFamily: FONT, fontSize: '72px', fontStyle: 'bold', color: '#2d6a4f', stroke: '#ffffff', strokeThickness: 10 }).setOrigin(0.5);
      const line = this.add.rectangle(-70, -280, zla.width + 16, 8, 0xc1121f).setAngle(-18);
      c.add([zla, dobra, line]);
      this.tweens.add({ targets: dobra, scale: 1.25, duration: 300, yoyo: true, repeat: 3 });
    }
    this.okAnswer = ok;
    this.updateHud();
  }

  // gdy przeszkoda dojeżdża do bohatera
  reach() {
    const ok = this.answered && this.okAnswer;
    if (!this.answered) {
      // brak odpowiedzi = jak zła odpowiedź, pokaż poprawne słowo
      this.answered = true; this.okAnswer = false; this.streak = 0; this.results[this.idx] = false; this.combo.setText(''); this.speed = Math.max(this.vMin, this.speed - 25);
      if (!this.queue[this.idx].again) this.mistakes.push(this.queue[this.idx]);
      SFX.bad();
      this.obs.txt.setText(this.cur.full).setColor('#2d6a4f');
      say(this.cur.full);
    }
    if (ok) {
      // skok nad przeszkodą: unoszenie jest w animacji, świat jedzie dalej
      this.state = 'jump';
      this.hero.play('jump');
      this.hero.once('animationcomplete', () => { this.hero.play('run'); this.state = 'run'; });
    } else {
      // potknięcie: stop, wstrząs, chwila postoju i bieg dalej
      this.state = 'stop';
      this.hero.play('idle');
      this.cameras.main.shake(220, 0.008);
      this.tweens.add({ targets: this.hero, x: HERO_X - 40, duration: 120, yoyo: true, ease: 'Quad.out' });
      this.time.delayedCall(1700, () => {
        // przeszkoda odsuwa się w dół, bohater biegnie dalej
        const o = this.obs;
        if (!o || this.state === 'end' || this.state === 'finish') return;
        this.tweens.killTweensOf(o);
        this.tweens.add({ targets: o, y: GROUND_Y + 400, alpha: 0, duration: 500, onComplete: () => o.destroy() });
        this.obs = null;
        this.hero.play('run'); this.state = 'run';
        this.next();
      });
      return;
    }
  }

  next() {
    this.idx++;
    this.time.delayedCall(600, () => this.spawn());
  }

  banner(text, col = 0xffb703) {
    const t = this.add.text(W / 2, 330, text, { fontFamily: FONT, fontSize: '110px', fontStyle: 'bold', color: '#ffffff', stroke: Phaser.Display.Color.IntegerToColor(col).rgba, strokeThickness: 18 }).setOrigin(0.5).setDepth(3000);
    t.setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 250, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: 290, delay: 450, duration: 300, onComplete: () => t.destroy() });
  }

  sparkle(x, y) {
    const cols = [0xffb703, 0x52b788, 0xffffff, 0xf72585];
    for (let i = 0; i < 26; i++) {
      const s = this.add.star(x, y, 5, 6, 14, cols[i % cols.length]);
      const ang = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 220;
      this.tweens.add({ targets: s, x: x + Math.cos(ang) * sp, y: y + Math.sin(ang) * sp, angle: 360, alpha: 0, duration: 900, ease: 'Cubic.out', onComplete: () => s.destroy() });
    }
  }

  // meta: z prawej nadjeżdża brama i czekający przyjaciel
  finish() {
    this.state = 'finish'; this.speed = 400;
    this.btnA.setVisible(false); this.btnB.setVisible(false); this.combo.setText('');
    this.route.clear(); this.progress.setText('');
    const g = this.add.graphics({ x: W + 200, y: GROUND_Y });
    g.fillStyle(0xe63946, 1); g.fillRoundedRect(-150, -430, 18, 430, 8); g.fillRoundedRect(150, -430, 18, 430, 8);
    for (let a = 0; a < 16; a++) for (let b = 0; b < 3; b++) { g.fillStyle((a + b) % 2 ? 0x1d3557 : 0xffffff, 1); g.fillRect(-150 + a * 20, -440 + b * 20, 20, 20); }
    this.children.moveBelow(g, this.hero);
    this.friend = przyjaciel(this, W + 460, GROUND_Y, 300, this.friendNo);
    this.gate = g;
  }

  celebrate() {
    this.state = 'end';
    SFX.win();
    this.hero.play('cheer');
    this.hero.on('animationcomplete-cheer', () => this.hero.play('idle'));
    this.friend.hop(5, 44);
    serca(this, this.friend.x, GROUND_Y - 330, 12);
    this.sparkle(HERO_X, GROUND_Y - 250);
    const n = this.queue.length, ratio = this.good / n;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
    if (stars > pamiec.get('biegacz.' + this.mode, 0)) pamiec.set('biegacz.' + this.mode, stars);
    this.time.delayedCall(1300, () => {
      const X = 1190, words = [...new Set(this.mistakes.map(m => parse(m.w).full))].slice(0, 4);
      const panel = this.add.graphics().setDepth(1500);
      panel.fillStyle(0xffffff, 0.95); panel.fillRoundedRect(X - 340, 110, 680, 480, 44);
      panel.lineStyle(8, 0xffb703, 1); panel.strokeRoundedRect(X - 340, 110, 680, 480, 44);
      const tx = (y, t, size, col) => this.add.text(X, y, t, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: col, align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5).setDepth(1501);
      tx(175, stars === 3 ? 'Mistrzowski bieg!' : stars === 2 ? 'Brawo!' : 'Meta! Trenuj dalej!', 56, '#1d3557');
      trzyGwiazdki(this, X, 300, stars, 120, null, 1502);
      tx(410, `Dobrze: ${this.good} z ${n}    Najdłuższa seria: ${this.bestStreak}`, 32, '#2d6a4f');
      if (words.length) { tx(462, 'Zapamiętaj:', 28, '#6c757d'); tx(520, words.join(',  '), 40, '#2d6a4f'); }
      else tx(490, 'Bez ani jednej pomyłki!', 38, '#e76f51');
      button(this, X - 165, 690, 320, 110, 'Jeszcze raz', 0x52b788, () => this.scene.restart({ mode: this.mode }), 46).setDepth(1600);
      button(this, X + 185, 690, 260, 110, 'Menu', 0x457b9d, () => this.scene.start('menu'), 46).setDepth(1600);
    });
  }

  update(time, dt) {
    const move = (this.state === 'run' || this.state === 'jump' || this.state === 'finish') ? this.speed * dt / 1000 : 0;
    this.bg.tilePositionX += move * 0.25 / this.bg.tileScaleX;
    this.ground.tilePositionX += move;
    if (this.state === 'finish' && this.friend) {
      this.friend.x -= move; this.gate.x -= move;
      if (this.friend.x <= HERO_X + 290) this.celebrate();
    }
    // smugi prędkości przy serii
    this.lines.clear();
    if (this.streak >= 3 && move) {
      this.lines.fillStyle(0xffffff, 0.55);
      for (let i = 0; i < 7; i++) this.lines.fillRoundedRect((((i * 263 - time * 1.3) % 420) + 420) % 420 - 60, 350 + i * 38, 90 + (i % 3) * 40, 5, 2);
    }
    if (this.obs) {
      this.obs.x -= move;
      // dojazd do bohatera
      if (!this.obs.reached && this.obs.x <= HERO_X + 150) { this.obs.reached = true; this.reach(); }
      if (this.obs && this.obs.x < -300) { this.tweens.killTweensOf(this.obs); this.tweens.killTweensOf(this.obs.sign); this.obs.destroy(); this.obs = null; this.next(); }
    }
    // cień maleje, gdy bohater jest w powietrzu (w animacji skoku)
    this.shadow.setScale(this.state === 'jump' ? 0.75 : 1);
  }
}

Menu.wolno = false;

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    scene: [Boot, Menu, Run],
  });
});
