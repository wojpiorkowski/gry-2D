// Ścieżka bohatera: gra w Phaserze 4 (kodowanie strzałkami).
// Dziecko układa program ze strzałek, a potem superbohater biegnie po planszy krok po kroku.
/* global Phaser, ASSETS */

const W = 1600, H = 900;
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
const COLS = 7, ROWS = 5, TILE = 112;
const BX = 70, BY = 150;            // lewy górny róg planszy
const HERO_H = 190;
const MAX_STEPS = 20;

// S start, G skarb, # krzak, o kamień, ~ kałuża, * gwiazdka, . trawa
const LEVELS = [
  ['.......', '.......', 'S..G...', '.......', '.......'],
  ['....G..', '.......', 'S.*....', '.......', '.......'],
  ['...*..G', '...#...', 'S..#...', '...#...', '.......'],
  ['.......', '.##.#..', 'S.*.#G.', '.##.#..', '.......'],
  ['G.~....', '#.~.##.', '..~..#.', '.#.*.#.', 'S..o...'],
  ['S.#....', '..#.*#.', '..#..#.', '.~...#.', '...#..G'],
  ['.*.#...', '.#.#.#.', 'S#...#G', '.##.##.', '...*...'],
  ['G..#...', '##.#.#.', '...#*#.', '.#...#.', 'S..#~..'],
  ['S.~.*..', '#.~.##.', '..o.G#.', '.##.##.', '...*...'],
  ['*.#...G', '..#.#.#', '#...#..', '..#.o*.', 'S.#....'],
];
const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const ARROW = { U: '↑', D: '↓', L: '←', R: '→' };

const SFX = {
  tap: () => beep([880], 0.04, 'sine', 0.1),
  step: () => beep([500, 620], 0.05, 'triangle', 0.08),
  star: () => beep([880, 1175, 1568], 0.07),
  bump: () => beep([220, 150], 0.14, 'sawtooth', 0.1),
  win: () => beep([523, 659, 784, 1047, 1319], 0.14, 'triangle', 0.22),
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

// najkrótsza droga S -> G, która zbiera wszystkie gwiazdki (BFS po stanach: pole + zebrane)
function shortestAll(map) {
  let s, g; const st = [];
  map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'S') s = [x, y]; if (c === 'G') g = [x, y]; if (c === '*') st.push(x + ',' + y); }));
  const full = (1 << st.length) - 1, k0 = s + '|0', dist = { [k0]: 0 }, q = [[s[0], s[1], 0]];
  while (q.length) {
    const [x, y, m] = q.shift(), d0 = dist[x + ',' + y + '|' + m];
    if (x === g[0] && y === g[1]) { if (m === full) return d0; continue; }
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || '#o~'.includes(map[ny][nx])) continue;
      const si = st.indexOf(nx + ',' + ny), nm = si >= 0 ? m | (1 << si) : m, key = nx + ',' + ny + '|' + nm;
      if (key in dist) continue;
      dist[key] = d0 + 1; q.push([nx, ny, nm]);
    }
  }
  return 99;
}

// najkrótsza droga S -> G (BFS); gwiazdki nieobowiązkowe
function shortest(map) {
  let s, g;
  map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'S') s = [x, y]; if (c === 'G') g = [x, y]; }));
  const key = (x, y) => x + ',' + y, dist = { [key(...s)]: 0 }, q = [s];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if ('#o~'.includes(map[ny][nx]) || key(nx, ny) in dist) continue;
      dist[key(nx, ny)] = dist[key(x, y)] + 1; q.push([nx, ny]);
    }
  }
  return dist[key(...g)];
}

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
    const st = pamiec.get('sciezka', []);
    let first = LEVELS.findIndex((_, i) => !st[i]); if (first < 0) first = 0;
    this.scene.start('play', { level: first });
  }
}

class Play extends Phaser.Scene {
  constructor() { super('play'); }
  init(d) {
    this.level = d.level || 0;
    this.startProg = d.prog || [];
    this.wyniki = pamiec.get('sciezka', Play.wyniki || []);
    this.totalStars = this.wyniki.reduce((a, b) => a + (b || 0), 0);
  }

  cx(x) { return BX + x * TILE + TILE / 2; }
  cy(y) { return BY + y * TILE + TILE / 2; }

  create() {
    this.add.image(0, 0, 'bg').setOrigin(0).setDisplaySize(W, H).setTint(0xdfe6f2);
    const map = LEVELS[this.level];
    this.map = map;
    this.best = shortest(map);
    this.bestAll = shortestAll(map);

    // plansza: drewniana rama + kafelki trawy
    const fr = this.add.graphics();
    fr.fillStyle(0x000000, 0.22); fr.fillRoundedRect(BX - 22, BY - 22 + 10, COLS * TILE + 44, ROWS * TILE + 44, 34);
    fr.fillStyle(0x9c6a43, 1); fr.fillRoundedRect(BX - 22, BY - 22, COLS * TILE + 44, ROWS * TILE + 44, 34);
    const tiles = this.add.graphics();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      tiles.fillStyle((x + y) % 2 ? 0x8fd96b : 0x7fcd5c, 1);
      tiles.fillRoundedRect(BX + x * TILE + 3, BY + y * TILE + 3, TILE - 6, TILE - 6, 18);
      tiles.fillStyle(0xffffff, 0.12);
      tiles.fillRoundedRect(BX + x * TILE + 10, BY + y * TILE + 8, TILE - 20, 14, 7);
      // cień na dole kafelka i kępki trawy
      tiles.fillStyle(0x3f8f2f, 0.22); tiles.fillRoundedRect(BX + x * TILE + 6, BY + (y + 1) * TILE - 17, TILE - 12, 12, 6);
      for (let k = 0; k < 3; k++) {
        const tx = BX + x * TILE + 18 + (x * 37 + y * 53 + k * 31) % 76, ty = BY + y * TILE + 34 + (x * 29 + y * 41 + k * 23) % 58;
        tiles.fillStyle((x + y) % 2 ? 0x78c653 : 0x69b847, 1);
        tiles.fillTriangle(tx - 7, ty, tx - 2, ty, tx - 7, ty - 11); tiles.fillTriangle(tx - 3, ty, tx + 3, ty, tx, ty - 15); tiles.fillTriangle(tx + 2, ty, tx + 7, ty, tx + 8, ty - 10);
      }
    }

    // drobne kwiatki na trawie (stałe dla poziomu)
    const deco = this.add.graphics();
    map.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '.' || (x * 7 + y * 13 + this.level) % 3) return;
      const px = this.cx(x) + ((x * 31 + y * 17) % 50) - 25, py = this.cy(y) + ((x * 23 + y * 29) % 50) - 25;
      const col = [0xffffff, 0xffd6e8, 0xfff3b0][(x + y) % 3];
      deco.fillStyle(col, 1); for (let k = 0; k < 5; k++) deco.fillCircle(px + Math.cos(k * 1.256) * 6, py + Math.sin(k * 1.256) * 6, 4);
      deco.fillStyle(0xffb703, 1); deco.fillCircle(px, py, 3);
    }));
    this.preview = this.add.graphics().setDepth(900);

    this.stars = [];
    map.forEach((row, y) => [...row].forEach((c, x) => {
      const px = this.cx(x), py = this.cy(y);
      if (c === 'S') this.start = [x, y];
      if (c === 'G') { this.goal = [x, y]; this.drawGoal(px, py); }
      if (c === '#') this.drawBush(px, py);
      if (c === 'o') this.drawRock(px, py);
      if (c === '~') this.drawPuddle(px, py);
      if (c === '*') {
        const s = this.add.star(px, py, 5, 18, 40, 0xffd23f).setStrokeStyle(5, 0xe09f00).setDepth(py);
        this.tweens.add({ targets: s, angle: 360, duration: 4000, repeat: -1 });
        this.tweens.add({ targets: s, scale: 1.12, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        s.pos = [x, y]; this.stars.push(s);
      }
    }));

    // bohater
    const a = ASSETS.anims.idle;
    this.hero = ozyw(this.add.sprite(this.cx(this.start[0]), this.cy(this.start[1]) + 34, 'idle')).setOrigin(0.5, a.feet).setScale(HERO_H / a.stand_h);
    this.hero.play('idle');
    this.hero.setDepth(this.hero.y);
    this.pos = this.start.slice();

    // panel programu po prawej
    const PX = 900, PW = 650;
    const pg = this.add.graphics();
    pg.fillStyle(0xffffff, 0.92); pg.fillRoundedRect(PX, 140, PW, 330, 36);
    pg.lineStyle(6, 0xffb703, 1); pg.strokeRoundedRect(PX, 140, PW, 330, 36);
    this.add.text(PX + 30, 160, 'Program', { fontFamily: FONT, fontSize: '40px', fontStyle: 'bold', color: '#1d3557' });
    this.countText = this.add.text(PX + PW - 30, 166, '', { fontFamily: FONT, fontSize: '32px', fontStyle: 'bold', color: '#6c757d' }).setOrigin(1, 0);
    this.slots = [];
    for (let i = 0; i < MAX_STEPS; i++) {
      const sx = PX + 52 + (i % 10) * 61, sy = 262 + Math.floor(i / 10) * 92;
      const r = this.add.graphics();
      const t = this.add.text(sx, sy, '', { fontFamily: FONT, fontSize: '46px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
      this.slots.push({ r, t, x: sx, y: sy });
    }
    this.running = false;
    this.prog = this.startProg.slice();
    this.drawProg();

    // przyciski strzałek (krzyżak) i sterowania
    const ax = 1050, ay = 650, s = 120;
    this.arrows = [
      button(this, ax, ay - s, 110, 110, '↑', 0x457b9d, () => this.add1('U'), 70),
      button(this, ax - s, ay, 110, 110, '←', 0x457b9d, () => this.add1('L'), 70),
      button(this, ax + s, ay, 110, 110, '→', 0x457b9d, () => this.add1('R'), 70),
      button(this, ax, ay + s, 110, 110, '↓', 0x457b9d, () => this.add1('D'), 70),
    ];
    this.btnGo = button(this, 1400, 560, 250, 120, 'Start', 0x2d9d5a, () => this.run(), 56);
    this.btnUndo = button(this, 1330, 710, 130, 100, '⌫', 0xe76f51, () => this.undo(), 50);
    this.btnClear = button(this, 1475, 710, 130, 100, '✕', 0x9b5de5, () => this.clear(), 50);

    this.drawLevels();
    glosnik(this, 1250, 66, 32, -80, 0);
    this.msg = this.add.text(BX + COLS * TILE / 2, BY + ROWS * TILE + 60, this.stars.length ? 'Zbierz gwiazdki i dobiegnij do przyjaciela!' : 'Ułóż strzałki do przyjaciela i naciśnij Start', {
      fontFamily: FONT, fontSize: '38px', fontStyle: 'bold', color: '#1d3557', stroke: '#ffffff', strokeThickness: 10,
      wordWrap: { width: COLS * TILE + 40 }, align: 'center',
    }).setOrigin(0.5);
    this.totalText = this.add.text(W - 40, 40, `★ ${this.totalStars} z ${LEVELS.length * 3}`, { fontFamily: FONT, fontSize: '44px', fontStyle: 'bold', color: '#ffffff', stroke: '#1d3557', strokeThickness: 10 }).setOrigin(1, 0);

    this.input.keyboard.on('keydown', e => {
      const k = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key];
      if (k) this.add1(k);
      if (e.key === 'Enter') this.run();
      if (e.key === 'Backspace') this.undo();
    });
    this.running = false;
  }

  // cel: przyjaciel czekający na złotym kręgu
  drawGoal(x, y) {
    const g = this.add.ellipse(x, y + 34, 100, 34, 0xffd23f, 0.85).setDepth(2);
    this.tweens.add({ targets: g, scale: 1.12, alpha: 0.45, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.friend = przyjaciel(this, x, y + 38, 158, this.level);
    this.friend.setDepth(y + 38);
  }

  // pasek poziomów: ukończone można powtarzać
  drawLevels() {
    const n = LEVELS.length;
    LEVELS.forEach((_, i) => {
      const x = BX + 30 + i * 86, y = 66, done = this.wyniki[i] || 0;
      const open = i === 0 || done || this.wyniki[i - 1];
      const c = this.add.container(x, y).setSize(80, 84);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.2); g.fillCircle(0, 4, 32);
      g.fillStyle(i === this.level ? 0xffb703 : done ? 0x52b788 : open ? 0x457b9d : 0xadb5bd, 1); g.fillCircle(0, 0, 32);
      if (i === this.level) { g.lineStyle(5, 0xffffff, 1); g.strokeCircle(0, 0, 32); }
      c.add([g, this.add.text(0, -1, String(i + 1), { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5)]);
      for (let k = 0; k < 3; k++) c.add(this.add.star(-20 + k * 20, 38, 5, 5, 11, k < done ? 0xffd23f : 0xe9ecef).setStrokeStyle(2, k < done ? 0xb97f00 : 0x9aa5b1));
      if (open) c.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.running) return; SFX.tap(); this.scene.restart({ level: i }); });
    });
  }

  drawBush(x, y) {
    const g = this.add.graphics().setDepth(y), v = Math.round(x + y) % 3;
    g.fillStyle(0x1f4d1f, 0.28); g.fillEllipse(x + 4, y + 38, 104, 26);
    kula(g, x - 26, y + 10, 30, 0x1f7a35, 0x6fd45f); kula(g, x + 27, y + 11, 29, 0x1a6e30, 0x5cc552);
    kula(g, x, y - 14, 37, 0x258a3c, 0x8be673); kula(g, x + 2, y + 20, 25, 0x1f7a35, 0x66cf5a);
    const kw = [0xff6b9d, 0xffd166, 0xffffff][v];
    [[20, -24], [-28, 4], [30, 10], [-8, -34], [4, 18]].forEach(([a, b]) => {
      g.fillStyle(kw, 1); for (let k = 0; k < 5; k++) g.fillCircle(x + a + Math.cos(k * 1.257) * 4.6, y + b + Math.sin(k * 1.257) * 4.6, 3.6);
      g.fillStyle(v === 1 ? 0xe76f51 : 0xffc93c, 1); g.fillCircle(x + a, y + b, 2.8);
    });
  }
  drawRock(x, y) {
    const g = this.add.graphics().setDepth(y);
    g.fillStyle(0x1f4d1f, 0.28); g.fillEllipse(x + 4, y + 36, 100, 24);
    kula(g, x - 8, y + 2, 38, 0x5c677d, 0xc3ccd9); kula(g, x + 28, y + 17, 23, 0x56617a, 0xb4bfce); kula(g, x - 32, y + 22, 16, 0x5c677d, 0xbcc6d4);
    g.fillStyle(0x6fbf4a, 1); [[-46, 38], [-20, 41], [16, 41], [44, 38]].forEach(([a, b]) => { g.fillTriangle(x + a - 8, y + b, x + a - 2, y + b, x + a - 7, y + b - 15); g.fillTriangle(x + a - 3, y + b, x + a + 5, y + b, x + a + 4, y + b - 18); });
  }
  drawPuddle(x, y) {
    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0x5f9a45, 1); g.fillEllipse(x, y + 8, 108, 84);
    g.fillStyle(0x2f86c9, 1); g.fillEllipse(x, y + 8, 98, 74);
    g.fillStyle(0x4ea8de, 1); g.fillEllipse(x, y + 11, 90, 64);
    g.fillStyle(0x7cc6f0, 1); g.fillEllipse(x - 4, y + 15, 66, 42);
    g.fillStyle(0xffffff, 0.75); g.fillEllipse(x - 22, y - 6, 26, 9); g.fillEllipse(x + 4, y - 11, 10, 5);
    // rozchodzące się kręgi
    const k = this.add.ellipse(x + 8, y + 14, 60, 38).setStrokeStyle(3, 0xffffff, 0.8).setDepth(1).setScale(0.2);
    this.tweens.add({ targets: k, scale: 1.1, alpha: 0, duration: 1900, repeat: -1, delay: (x * 7 + y * 3) % 900 });
  }

  drawProg() {
    this.slots.forEach((s, i) => {
      s.r.clear();
      const c = this.prog[i];
      s.r.fillStyle(c ? 0x457b9d : 0xe9ecef, 1);
      s.r.fillRoundedRect(s.x - 27, s.y - 36, 54, 72, 14);
      if (this.active === i) { s.r.lineStyle(6, 0xffb703, 1); s.r.strokeRoundedRect(s.x - 27, s.y - 36, 54, 72, 14); }
      if (this.badStep === i) { s.r.lineStyle(6, 0xe63946, 1); s.r.strokeRoundedRect(s.x - 27, s.y - 36, 54, 72, 14); }
      s.t.setText(c ? ARROW[c] : '');
    });
    this.countText.setText(`${this.prog.length} / ${MAX_STEPS}`);
    this.drawPreview();
  }

  // podgląd trasy: kropki tam, gdzie pobiegnie bohater, czerwony krzyżyk przy przeszkodzie
  drawPreview() {
    const g = this.preview; if (!g || !this.start) return;
    g.clear();
    if (this.running) return;
    let [x, y] = this.start;
    let px = this.cx(x), py = this.cy(y);
    for (const d of this.prog) {
      const [dx, dy] = DIRS[d], nx = x + dx, ny = y + dy;
      const bad = nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || '#o~'.includes(this.map[ny][nx]);
      const tx = px + dx * TILE * (bad ? 0.45 : 1), ty = py + dy * TILE * (bad ? 0.45 : 1);
      for (let k = 1; k <= 4; k++) { g.fillStyle(0xffffff, 0.85); g.fillCircle(px + (tx - px) * k / 4, py + (ty - py) * k / 4, 7); }
      if (bad) {
        g.lineStyle(10, 0xe63946, 1);
        g.lineBetween(tx - 16, ty - 16, tx + 16, ty + 16); g.lineBetween(tx + 16, ty - 16, tx - 16, ty + 16);
        return;
      }
      x = nx; y = ny; px = tx; py = ty;
    }
    if (this.prog.length) { g.lineStyle(6, 0xffffff, 0.9); g.strokeCircle(px, py, 22); }
  }

  add1(d) {
    if (this.running || this.prog.length >= MAX_STEPS) return;
    this.badStep = -1; this.prog.push(d); this.drawProg();
    const s = this.slots[this.prog.length - 1];
    this.tweens.add({ targets: s.t, scale: { from: 1.5, to: 1 }, duration: 160 });
  }
  undo() { if (this.running) return; this.badStep = -1; this.prog.pop(); this.drawProg(); }
  clear() { if (this.running) return; this.badStep = -1; this.prog = []; this.drawProg(); }

  setRunning(on) {
    this.running = on;
    this.drawPreview();
    [...this.arrows, this.btnGo, this.btnUndo, this.btnClear].forEach(b => b.setEnabled(!on));
  }

  resetHero() {
    this.pos = this.start.slice();
    this.hero.setPosition(this.cx(this.pos[0]), this.cy(this.pos[1]) + 34).setFlipX(false).setDepth(this.hero.y);
    this.stars.forEach(s => s.setVisible(true).setScale(1));
    this.got = 0;
  }

  run() {
    if (this.running || !this.prog.length) return;
    this.resetHero();
    this.setRunning(true);
    this.msg.setText('Biegnę!');
    this.badStep = -1;
    this.stepAt(0);
  }

  stepAt(i) {
    this.active = i; this.drawProg();
    if (i >= this.prog.length) return this.end(false);
    const d = this.prog[i], [dx, dy] = DIRS[d];
    const nx = this.pos[0] + dx, ny = this.pos[1] + dy;
    if (dx) this.hero.setFlipX(dx < 0);
    const blocked = nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || '#o~'.includes(this.map[ny][nx]);
    this.hero.play('run', true);
    if (blocked) {
      // dobiegnięcie do połowy i odbicie
      const hx = this.hero.x, hy = this.hero.y;
      this.tweens.add({
        targets: this.hero, x: hx + dx * TILE * 0.32, y: hy + dy * TILE * 0.32, duration: 260, yoyo: true, ease: 'Quad.out',
        onComplete: () => {
          SFX.bump(); this.cameras.main.shake(200, 0.007);
          this.hero.play('idle');
          this.badStep = i; this.active = -1; this.drawProg();
          const why = (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) ? 'Tu jest koniec planszy!' : this.map[ny][nx] === '~' ? 'Ojej, kałuża! Spróbuj inaczej.' : 'Tędy nie przejdę! Popraw strzałkę.';
          this.msg.setText(why);
          this.setRunning(false);
        },
      });
      return;
    }
    SFX.step();
    // przyjaciel robi miejsce, a bohater staje obok niego
    const meta = nx === this.goal[0] && ny === this.goal[1], bok = nx === COLS - 1 ? -1 : 1;
    if (meta) this.tweens.add({ targets: this.friend, x: this.cx(nx) + 58 * bok, duration: 380, ease: 'Sine.out' });
    this.tweens.add({
      targets: this.hero, x: this.cx(nx) - (meta ? 50 * bok : 0), y: this.cy(ny) + 34, duration: 430, ease: 'Sine.inOut',
      onUpdate: () => this.hero.setDepth(this.hero.y),
      onComplete: () => {
        this.pos = [nx, ny];
        const st = this.stars.find(s => s.visible && s.pos[0] === nx && s.pos[1] === ny);
        if (st) { SFX.star(); this.got++; this.tweens.add({ targets: st, scale: 1.8, alpha: 0, duration: 300, onComplete: () => st.setVisible(false).setAlpha(1) }); }
        if (nx === this.goal[0] && ny === this.goal[1]) return this.end(true, i + 1);
        this.stepAt(i + 1);
      },
    });
  }

  end(won, used) {
    this.active = -1; this.drawProg();
    if (!won) {
      this.hero.play('idle');
      this.msg.setText('Program się skończył, a do przyjaciela jeszcze kawałek. Dodaj strzałki!');
      this.setRunning(false);
      return;
    }
    SFX.win();
    this.hero.setFlipX(false).play('cheer');
    const allStars = this.got === this.stars.length;
    // 3: wszystkie gwiazdki i krótki program; 2: gwiazdki albo krótki program; 1: doszedł
    const shortOk = used <= this.best + 1;
    const stars = allStars && used <= this.bestAll + 2 ? 3 : (allStars || shortOk) ? 2 : 1;
    this.msg.setText('');
    this.friend.hop(5, 26); serca(this, this.friend.x, this.friend.y - 170);
    this.confetti(this.hero.x, this.hero.y - 120);
    this.wyniki[this.level] = Math.max(this.wyniki[this.level] || 0, stars);
    Play.wyniki = this.wyniki; pamiec.set('sciezka', this.wyniki);
    this.time.delayedCall(1700, () => this.card(stars, allStars, used));
  }

  // karta po poziomie: gwiazdki, wskazówka jak zdobyć więcej, dwa przyciski
  card(stars, allStars, used) {
    const last = this.level === LEVELS.length - 1;
    const g = this.add.graphics().setDepth(2000);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(890, 140, 670, 700, 44);
    g.lineStyle(8, 0xffb703, 1); g.strokeRoundedRect(890, 140, 670, 700, 44);
    const X = 1225, tx = (y, t, size, col) => this.add.text(X, y, t, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: col, align: 'center', wordWrap: { width: 600 }, lineSpacing: 8 }).setOrigin(0.5).setDepth(2001);
    tx(220, stars === 3 ? 'Super program!' : stars === 2 ? 'Brawo!' : 'Udało się!', 60, '#1d3557');
    trzyGwiazdki(this, X, 360, stars, 130, null, 2002);
    const total = this.wyniki.reduce((a, b) => a + (b || 0), 0);
    this.totalText.setText(`★ ${total} z ${LEVELS.length * 3}`);
    let tip = `Program z ${used} ${odmiana(used, 'strzałki', 'strzałek', 'strzałek')}.`;
    if (!allStars) tip += '\nZbierz wszystkie gwiazdki na planszy!';
    else if (stars < 3) tip += `\nDa się krócej: ${this.bestAll}.`;
    else if (last) tip += `\nTo ostatni poziom! Masz ★ ${total} z ${LEVELS.length * 3}.`;
    tx(510, tip, 34, '#457b9d');
    button(this, X - 155, 690, 270, 116, stars === 3 ? 'Jeszcze raz' : 'Popraw', 0x457b9d, () => this.scene.restart({ level: this.level, prog: stars === 3 ? [] : this.prog }), 40).setDepth(2003);
    button(this, X + 155, 690, 270, 116, last ? 'Od nowa' : 'Dalej', 0x2d9d5a, () => this.scene.restart({ level: last ? 0 : this.level + 1 }), 48).setDepth(2003);
  }

  confetti(x, y) {
    const cols = [0xe63946, 0xffb703, 0x52b788, 0x457b9d, 0xf72585, 0xffffff];
    for (let i = 0; i < 50; i++) {
      const s = this.add.star(x, y, 5, 6, 14, cols[i % cols.length]).setDepth(1500);
      const ang = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 350;
      this.tweens.add({ targets: s, x: x + Math.cos(ang) * sp, y: y + Math.sin(ang) * sp + 150, angle: 360, alpha: 0, duration: 1300, ease: 'Cubic.out', onComplete: () => s.destroy() });
    }
  }
}

window.addEventListener('load', () => {
  window.gra = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    scene: [Boot, Play],
  });
});
