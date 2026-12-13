// CUCKOO SHOP (arcade #29), new 13 Dec 2026 at the arcade quality bar. An old clock shop. Every hour the cuckoo clocks on the wall
// have all stopped at different times. The big shop clock's minute hand sweeps round toward the hour, and its rim carries a mark in
// each cuckoo clock's colour at that clock's time. Tap a clock as the big hand passes its mark and it starts ticking in step; tap early
// or late and it keeps that error. On the hour every bird bursts out: all within a minute is PERFECT, within two and a half a sale,
// worse (or a clock never started) and the customer walks out (a life). Five rounds: 4 clocks up to 8, the hand sweeping faster.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60;
  const MX = 90, MY = 60, MR = 27, START = 25, CS = 1.25;
  const SLOTS = [[34, 148], [146, 148], [34, 222], [146, 222], [90, 222], [90, 148], [24, 64], [156, 64]];
  const COLS = ['#e8303e', '#3a7ae8', '#2ab05a', '#f4c020', '#9a4ad0', '#ff7a20', '#20b0b0', '#ff5aa0'];
  const LV = [
    { name: 'FIRST SALE', line: 'TAP EACH CLOCK AS THE BIG HAND PASSES ITS MARK', n: 4, hours: 2, sp: 5.0, pair: false, cust: 0, hour: 0.42, night: false, wall: ['#3a7a60'] },
    { name: 'A BUSY MORNING', line: 'TWO CLOCKS SHOW THE SAME TIME', n: 5, hours: 2, sp: 5.2, pair: true, cust: 1, hour: 0.5, night: false, wall: ['#3a7a60'] },
    { name: 'THE COLLECTOR', line: 'HIS OWN ROOM. HE WILL KNOW IF ONE IS OFF', n: 6, hours: 2, sp: 5.5, pair: false, cust: 2, hour: 0.58, night: false, wall: ['#8a3040'] },
    { name: 'THE BIG ORDER', line: 'SEVEN CLOCKS AND A FASTER HAND', n: 7, hours: 2, sp: 6.0, pair: true, cust: 3, hour: 0.66, night: false, wall: ['#2a7a86'] },
    { name: 'THE GRAND WALL', line: 'EVERY CLOCK IN THE SHOP AT ONCE', n: 8, hours: 2, sp: 6.4, pair: true, cust: 4, hour: 0.72, night: false, wall: ['#34428a'] },
  ];
  LV.forEach((L) => { L.goal = L.hours; L.hourT = (60 - START) / L.sp + 2.6; L.time = Math.ceil(L.hourT * 4.2); });
  S.defineSfx('tick', [{ type: 'square', f0: 2400, f1: 2400, at: 0, dur: 0.012, vol: 0.025 }]);
  S.defineSfx('tock', [{ type: 'square', f0: 1700, f1: 1700, at: 0, dur: 0.012, vol: 0.022 }]);
  S.defineSfx('wind', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.06, bp: 3600, q: 3 }, { type: 'square', f0: 1900, f1: 1900, at: 0.08, dur: 0.015, vol: 0.04 }]);
  S.defineSfx('cuckoo', [{ type: 'triangle', f0: 784, f1: 784, at: 0, dur: 0.16, vol: 0.06 }, { type: 'triangle', f0: 622, f1: 622, at: 0.22, dur: 0.22, vol: 0.06 }]);
  S.defineSfx('bong', [{ type: 'triangle', f0: 220, f1: 218, at: 0, dur: 1.4, vol: 0.09 }, { type: 'triangle', f0: 440, f1: 438, at: 0, dur: 0.9, vol: 0.04 }, { type: 'triangle', f0: 660, f1: 660, at: 0, dur: 0.5, vol: 0.02 }]);
  S.defineSfx('till', [{ type: 'triangle', f0: 1320, f1: 1320, at: 0, dur: 0.1, vol: 0.07 }, { type: 'triangle', f0: 1760, f1: 1760, at: 0.09, dur: 0.25, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.05, bp: 2000, q: 1 }]);
  S.defineSfx('ugh', [{ type: 'triangle', f0: 260, f1: 150, at: 0, dur: 0.4, vol: 0.08 }]);

  // the customers, one a round
  const CUST = [
    { skin: '#f0c8a0', hair: ['straw', 3], hairStyle: 'short', top: 'jacket', c: ['#e8a030', 3], c2: ['#3a6ad0', 3], hat: 'boater', hc: ['#e8d090', 4], band: '#e8303e', iris: 'sp1', cam: true },
    { skin: '#e8b08a', hair: ['white', 4], hairStyle: 'bun', top: 'dress', c: ['#9a4ad0', 3], hat: 'bigHat', hc: ['#7a3aa8', 3], band: '#ff8ab0', iris: 'wood', bag: true },
    { skin: '#f0c8a0', hair: ['white', 3], hairStyle: 'slick', top: 'waistcoat', c: ['#2a5a3a', 3], tache: true, hat: 'top', hc: ['ink', 1], iris: 'wood', mono: true },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'curls', top: 'jacket', c: ['#2a7ae8', 3], neck: 'tie', acc: '#f4c020', iris: 'wood' },
    { skin: '#f0c8a0', hair: ['#c85a2a', 3], hairStyle: 'bun', top: 'dress', c: ['#e8303e', 3], hat: 'bigHat', hc: ['#2a2a4a', 2], band: '#f4c020', iris: 'sp1' },
  ];

  // ---------- an hour as plain steps, shared by the game and the bot ----------
  function newHour(w, L, rand) {
    const n = L.n, grid = []; for (let v = 30; v <= 57.5; v += 2.5) grid.push(v);
    for (let i = grid.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = grid[i]; grid[i] = grid[j]; grid[j] = t; }
    const times = grid.slice(0, L.pair ? n - 1 : n).map((v) => v + (rand() - 0.5) * 1.2); if (L.pair) times.push(times[Math.floor(rand() * times.length)]);
    w.clocks = times.map((c, i) => ({ i, c, show: c, started: false, ms: 0, off: 0, popped: false, popT: -1, fb: null }));
    for (let i = w.clocks.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = w.clocks[i].c; w.clocks[i].c = w.clocks[j].c; w.clocks[j].c = t; w.clocks[i].show = w.clocks[i].c; w.clocks[j].show = w.clocks[j].c; }
    w.m = START; w.ph = 'run'; w.phT = 0; w.result = null;
  }

  // ---------- painting ----------
  // a warm pool of lamplight: every pixel within r one step brighter, within r/2 two
  function pool(b, g, cx, cy, r) { const X0 = Math.max(0, Math.floor(g.X(cx - r))), X1 = Math.min(b.W, Math.ceil(g.X(cx + r))), Y0 = Math.max(0, Math.floor(g.Y(cy - r))), Y1 = Math.min(b.H, Math.ceil(g.Y(cy + r))), R = r * g.K;
    for (let y = Y0; y < Y1; y++) for (let x = X0, i = y * b.W + X0; x < X1; x++, i++) { if (b.R[i] < 0 || b.EM[i] === 1) continue; const d = Math.hypot(x - g.X(cx), (y - g.Y(cy)) * 1.15) / R; if (d < 1) b.S[i] = Math.min(5, b.S[i] + (d < 0.45 ? 2 : 1)); } }
  function picture(g, b, x, y, kind) {
    g.rect(x - 15, y - 12, 30, 24, 'gold', (px, py, nx) => 3); g.rect(x - 13, y - 10, 26, 20, 'gold', 4); g.rect(x - 11.6, y - 8.6, 23.2, 17.2, kind ? '#8ac4f0' : '#f0c890', 3);
    if (kind) { g.poly([[x - 11.6, y + 8.6], [x - 6, y - 4], [x - 1, y + 2], [x + 4, y - 6], [x + 11.6, y + 8.6]], 'white', 4); g.poly([[x - 11.6, y + 8.6], [x + 11.6, y + 8.6], [x + 11.6, y + 4], [x - 11.6, y + 5]], '#3a8a4a', 3); }
    else { g.ell(x, y - 1, 6, 7, '#7a4a32', 3); g.ell(x, y - 4, 3.4, 3.6, '#e8b08a', 4); g.rect(x - 5, y + 2, 10, 6.6, '#2a3a6a', 3); }
  }
  function paintAll(G, w, b, g) {
    const L = w.d;
    // wallpaper: green with a small gold figure in a diamond grid, narrow darker stripes
    g.rect(0, 0, WW, 268, L.wall[0], (px, py) => { const x = g.wx(px), y = g.wy(py), cx = ((x % 12) + 12) % 12 - 6, cy = ((y + (Math.floor(x / 12) % 2) * 6) % 12 + 12) % 12 - 6, r = Math.abs(cx) + Math.abs(cy); return r < 1.3 ? 5 : r > 3.6 && r < 4.2 ? 4 : 3; });
    for (let k = 0; k < 9; k++) { const x = k * 22 + 11; g.rect(x - 0.4, 0, 0.8, 268, L.wall[0], 2); }
    for (let k = 0; k < 9; k++) { const x = k * 22 + 11; for (let y = 6; y < 266; y += 12) g.rect(x - 0.5, y, 1, 1, 'gold', 4); }
    g.rect(0, 266, WW, 6, '#8a5a32', (px, py) => { const y = g.wy(py); return y < 267.5 ? 5 : y < 269 ? 4 : 2; });
    // whatever hangs where this round's clocks do not: pictures of the mountains and of the shop's founder
    for (let i = L.n; i < SLOTS.length; i++) { const [x, y] = SLOTS[i]; picture(g, b, x, y + (i >= 6 ? 0 : 4), i % 2); }
    for (let i = 0; i < L.n; i++) { const [x, y] = SLOTS[i]; cuckooBody(g, x, y, COLS[i]); }
    // the shop clock: a carved round frame, gold ring, cream dial with ticks, its pendulum box
    { const r0 = MR + 7; g.ell(MX, MY, r0 + 2, r0 + 2, '#5a3218', 1); g.ell(MX, MY, r0, r0, '#9a6438', (px, py, nx, ny) => (-(nx + ny) > 0.3 ? 4 : (nx + ny) > 0.5 ? 2 : 3));
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; g.ell(MX + Math.cos(a) * (r0 - 1.5), MY + Math.sin(a) * (r0 - 1.5), 1.6, 1.6, '#c89a5a', 4); }
      g.ell(MX, MY, MR + 2.4, MR + 2.4, 'gold', (px, py, nx, ny) => (-(nx + ny) > 0.2 ? 5 : 3)); g.ell(MX, MY, MR, MR, '#f8f0dc', (px, py, nx, ny) => (nx * nx + ny * ny > 0.86 ? 3 : 4));
      for (let k = 0; k < 60; k++) { const a = k / 60 * TAU - TAU / 4, big = k % 5 === 0, r1 = MR - (big ? 4.2 : 1.6); g.line(MX + Math.cos(a) * r1, MY + Math.sin(a) * r1, MX + Math.cos(a) * (MR - 0.6), MY + Math.sin(a) * (MR - 0.6), '#2a1a12', big ? 1 : 2, big ? 1.1 : 0.5); }
      g.rect(MX - 9, MY + r0 + 1, 18, 20, '#5a3218', 2); g.rect(MX - 7, MY + r0 + 3, 14, 16, '#3a2a22', 1); g.ell(MX, MY + r0 + 3, 9, 2, '#9a6438', 4); }
    // two brass lamps, and the warm light they throw on the wall
    [[8, 112], [172, 112]].forEach(([x, y]) => { g.rect(x - 0.8, y, 1.6, 8, 'gold', 3); g.rect(x - 3, y + 7, 6, 1.6, 'gold', 4); g.ell(x, y - 2, 5, 4, '#ffe0a0', 5, 0, 1); g.poly([[x - 5, y - 2], [x + 5, y - 2], [x + 3, y - 8], [x - 3, y - 8]], '#f4e4c0', 4, 0, 1); });
    // the counter's glass cabinet of pocket watches, the counter in front, the brass till on it
    g.rect(0, 272, WW, 20, '#6a3a22', (px, py) => (g.wy(py) < 274 ? 4 : 2)); g.rect(6, 275, 168, 14, '#3a5a6a', (px, py) => (g.wy(py) < 277 ? 4 : 3));
    for (let k = 0; k < 12; k++) { const x = 14 + k * 14; g.ell(x, 282, 3.6, 3.6, 'gold', 4); g.ell(x, 282, 2.6, 2.6, '#f8f0dc', 4); g.line(x, 282, x + 1.6, 280.6, '#2a1a12', 1, 0.5); g.line(x, 278.4, x + 1.5, 276, 'gold', 4, 0.5); }
    g.rect(0, 292, WW, 28, '#9a6438', (px, py) => { const y = g.wy(py), x = g.wx(px); return y < 294 ? 5 : y < 296 ? 4 : ((x % 30) < 1 ? 2 : 3); });
    g.rect(6, 282, 28, 14, 'gold', (px, py) => { const x = g.wx(px), y = g.wy(py); return y < 284 ? 5 : x < 11 ? 4 : 3; }); g.poly([[6, 282], [34, 282], [30, 276], [10, 276]], 'gold', 4); g.rect(9, 285, 22, 5, '#2a2a3a', 2); HD.btext(b, '0.00', g.X(20), g.Y(285.6), '#5aff7a', 4, 'c');
  }

  // ---------- drawing a cuckoo clock ----------
  function hands(g, x, y, r, minute, ink) { const am = minute / 60 * TAU - TAU / 4, ah = (11 + minute / 60) / 12 * TAU - TAU / 4; g.line(x, y, x + Math.cos(ah) * r * 0.55, y + Math.sin(ah) * r * 0.55, ink, 1, Math.max(0.9, r * 0.12)); g.line(x, y, x + Math.cos(am) * r * 0.86, y + Math.sin(am) * r * 0.86, ink, 1, Math.max(0.6, r * 0.07)); g.ell(x, y, Math.max(0.8, r * 0.1), Math.max(0.8, r * 0.1), 'gold', 4); }
  function bird(g, x, y, k, open, col) { g.ell(x, y, 3.4 * k, 2.4 * k, '#7a4a22', (px, py) => (g.wy(py) < y - 0.6 * k ? 4 : 2)); g.ell(x + 0.4 * k, y + 0.6 * k, 2 * k, 1.3 * k, '#e8c890', 4); g.ell(x - 2.6 * k, y - 0.8 * k, 1.6 * k, 1.2 * k, col, 3);
    g.ell(x + 2.2 * k, y - 2 * k, 1.8 * k, 1.7 * k, '#7a4a22', 4); g.ell(x + 2.6 * k, y - 2.4 * k, 0.45 * k, 0.45 * k, 'ink', 0); g.poly([[x + 3.6 * k, y - 2.4 * k], [x + 5.6 * k, y - (open ? 3.0 : 2.2) * k], [x + 3.8 * k, y - 1.7 * k]], '#ff8a1a', 4); if (open) g.poly([[x + 3.6 * k, y - 1.8 * k], [x + 5.2 * k, y - 0.9 * k], [x + 3.8 * k, y - 1.5 * k]], '#ff8a1a', 3); }
  // the clock's house, roof, carving and dial face never change: painted once a round
  function cuckooBody(g, x, y, col) {
    const z = CS, X = (d) => x + d * z, Y = (d) => y + d * z;
    g.poly([[X(-13), Y(13)], [X(13), Y(13)], [X(13), Y(-7)], [x, Y(-19)], [X(-13), Y(-7)]], '#c8925a', (px2, py2) => { const xx = g.wx(px2); return Math.abs(xx - x) > 11.6 * z ? 3 : (Math.floor((g.wy(py2) - y) / (3 * z)) % 2 === 0 ? 4 : 3); });
    g.rect(X(-13), Y(11), 26 * z, 2 * z, '#8a5a32', 2);
    for (const sd of [-1, 1]) { g.poly([[x, Y(-23)], [x + sd * 17.5 * z, Y(-5)], [x + sd * 17.5 * z, Y(-1.6)], [x, Y(-19.4)]], col, (px2, py2) => { const d = (g.wy(py2) - Y(-23)) - Math.abs(g.wx(px2) - x) * (18 / 17.5); return d % (2.4 * z) < 0.7 ? 3 : (sd < 0 ? 5 : 4); });
      for (let q = 0; q < 6; q++) { const u = (q + 0.5) / 6, ex = x + sd * 17.5 * z * u, ey = Y(-23) + 18 * z * u + 3.6 * z; g.ell(ex, ey, 1.4 * z, 1 * z, 'white', 5); } }
    for (const sd of [-1, 1]) { const lx = X(sd * 13.4); for (let q = 0; q < 3; q++) g.ell(lx + sd * (q % 2) * 1.4 * z, Y(-2 + q * 5), 2.2 * z, 1.4 * z, '#3a8a3a', q % 2 ? 3 : 4); }
    g.ell(x, Y(-24), 2.6 * z, 1.6 * z, '#6a3a1a', 3); g.ell(X(1.8), Y(-25.4), 1.1 * z, 1 * z, '#6a3a1a', 4); g.poly([[X(2.7), Y(-25.6)], [X(4), Y(-25.3)], [X(2.7), Y(-24.9)]], '#6a3a1a', 4);
    g.ell(x, Y(3), 8.4 * z, 8.4 * z, 'gold', (px2, py2, nx, ny) => (-(nx + ny) > 0.2 ? 5 : 3)); g.ell(x, Y(3), 7.2 * z, 7.2 * z, '#f8f0dc', 4); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.rect(x + Math.cos(a) * 6 * z - 0.4, Y(3) + Math.sin(a) * 6 * z - 0.4, 0.8, 0.8, '#2a1a12', 1); }
    const dy = Y(-11), dw = 3 * z; g.rect(x - dw, dy - dw, dw * 2, dw * 2, '#8a5a32', (px2) => (g.wx(px2) < x - dw * 0.6 ? 4 : 3)); g.ell(x + dw * 0.55, dy, 0.6, 0.6, 'gold', 5);
  }
  // what moves: the weights and the pendulum hanging below, the hands, the door and the bird
  function cuckoo(G, g, b, ck, x, y, col, running, t, pop) {
    const z = CS, X = (d) => x + d * z, Y = (d) => y + d * z;
    const sw = running ? Math.sin(t * 5.2 + ck.i) * 0.32 : 0, py = Y(12.6), pl = 20 * z, w1 = (15 + (ck.i % 3) * 2) * z, w2 = (10 + (ck.i % 2) * 3) * z;
    g.line(X(-5), py, X(-5), py + w1, '#d8b060', 3, 0.5); g.line(X(5), py, X(5), py + w2, '#d8b060', 3, 0.5);
    [[X(-5), py + w1], [X(5), py + w2]].forEach(([wx, wy]) => { g.ell(wx, wy + 4.4 * z, 2.3 * z, 4.6 * z, '#6a3a1a', (px2, py2) => ((Math.floor(g.wy(py2) / 1.2) % 2) ? 4 : 2)); g.rect(wx - 0.8, wy - 0.4, 1.6, 1.2, 'gold', 4); });
    const bx = x + Math.sin(sw) * pl, by = py + Math.cos(sw) * pl; g.line(x, py, bx, by, '#d8b060', 4, 0.7); g.poly([[bx, by - 3.6 * z], [bx + 2.8 * z, by], [bx, by + 3.8 * z], [bx - 2.8 * z, by]], '#7a4a22', 4); g.poly([[bx, by - 2 * z], [bx + 1.3 * z, by], [bx, by + 2.1 * z], [bx - 1.3 * z, by]], '#3ac87a', 4);
    hands(g, x, Y(3), 7.2 * z, ck.show % 60, '#1a120c');
    const dy = Y(-11), dw = 3 * z; if (pop > 0) { g.rect(x - dw, dy - dw, dw * 2, dw * 2, '#1a0e08', 0); g.poly([[x - dw, dy - dw], [x - dw * 2.3, dy - dw * 1.4], [x - dw * 2.3, dy + dw * 1.4], [x - dw, dy + dw]], '#8a5a32', 4);
      const out = Math.min(1, pop * 6), k = z * (1 + out * 0.6), bob = Math.sin(pop * 14) * out * 0.9; g.rect(x - 0.5, dy + 1.4, 1, 2 + out * 4, '#d8b060', 4); bird(g, x, dy + bob + out * 1.8, k, Math.sin(pop * 14) > 0, col); }
  }

  Stage.run({
    slug: 'cuckoo-shop', title: 'CUCKOO SHOP', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'SHOP CLOSED',
    hint: { type: 'tap', x: 68, y: 300 }, uiColors: { edge: '#f4c020', text: '#ffffff', panel: 'rgba(40, 26, 16, 0.92)', dim: '#a88a6a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { clocks: [], m: START, ph: 'run', sales: 0, mood: 'calm', moodT: 0, tickT: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = L.goal; G.limit = L.time; w.sales = 0; w.perfect = 0; w.mood = 'calm'; w.moodT = 0; newHour(w, L, G.rand);
      G.mood.night = L.night ? 1 : 0; G.mood.hour = HD.hourKeys(L.hour, L.night ? 'night' : 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (w.perfect >= w.d.hours ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in; if (G.punch) return; w.phT += DT; w.moodT -= DT;
      if (w.ph === 'run' || w.ph === 'strike') {
        const before = w.m; w.m += L.sp * DT;
        // ticking: the shop clock every half minute of its own
        if (Math.floor(w.m / 2.5) !== Math.floor(before / 2.5) && w.m < 60) G.sfx(Math.floor(w.m / 2.5) % 2 ? 'tick' : 'tock');
        w.clocks.forEach((ck) => { if (ck.started) ck.show = ck.c + (w.m - ck.ms); });
        // a tap starts the clock it lands on
        if (G.mode === 'play' && I.pressed && w.m < 60) { let best = null, bd = 1e9; w.clocks.forEach((ck) => { const [sx, sy] = SLOTS[ck.i], d = Math.hypot(I.wx - sx, I.wy - (sy + 4)); if (!ck.started && Math.abs(I.wx - sx) < 23 && I.wy > sy - 32 && I.wy < sy + 46 && d < bd) { bd = d; best = ck; } });
          if (best) { best.started = true; best.ms = w.m; best.off = w.m - best.c; const e = best.off, [sx, sy] = SLOTS[best.i]; best.fb = Math.abs(e) <= 1 ? 'ON TIME' : Math.abs(e) <= 2.5 ? 'CLOSE' : e < 0 ? 'EARLY' : 'LATE';
            G.sfx('wind'); G.float(best.fb, sx, sy - 30, Math.abs(e) <= 1 ? 'gold' : Math.abs(e) <= 2.5 ? 'cream' : 'red'); if (Math.abs(e) <= 1) G.add(20, sx, sy - 40); } }
        // the hour: the shop clock strikes, each started clock's bird comes out when its own hands reach twelve
        if (before < 60 && w.m >= 60) { w.ph = 'strike'; G.sfx('bong'); G.shake(1.5, 0.2); }
        w.clocks.forEach((ck) => { if (ck.started && !ck.popped && ck.show >= 60) { ck.popped = true; ck.popT = 0; G.sfx('cuckoo'); const [sx, sy] = SLOTS[ck.i]; G.burst(sx, sy - 16, 8, [COLS[ck.i], 'cream'], 40, 30, 1.4); } if (ck.popped) ck.popT += DT; });
        if (w.ph === 'strike') { const left = w.clocks.filter((ck) => ck.started && !ck.popped).length; if (left === 0 || w.m >= 67) {
          const offs = w.clocks.map((ck) => (ck.started ? Math.abs(ck.off) : 99)), worst = Math.max(...offs);
          w.result = worst <= 1 ? 'perfect' : worst <= 2.5 ? 'good' : 'bad'; w.ph = 'react'; w.phT = 0;
          if (w.result !== 'bad') { w.sales += 1; if (w.result === 'perfect') w.perfect += 1; G.sfx('till'); G.add((w.result === 'perfect' ? 400 : 200) * G.level, 145, 226); G.callout(w.result === 'perfect' ? 'PERFECT!' : 'SOLD!', 'gold'); w.mood = 'happy'; w.moodT = 2; G.gain(1); }
          else { G.sfx('ugh'); w.mood = 'angry'; w.moodT = 2; G.hurt(w.clocks.some((ck) => !ck.started) ? 'ONE NEVER WENT!' : 'OUT OF TIME!'); } } }
      } else if (w.ph === 'react') { w.clocks.forEach((ck) => { if (ck.popped) ck.popT += DT; }); if (w.phT >= 1.6) { w.ph = 'reset'; w.phT = 0; w.from = w.clocks.map((ck) => ck.show); w.fromM = w.m; const old = w.clocks; newHour(w, L, G.rand); w.ph = 'reset'; w.phT = 0; w.to = w.clocks.map((ck) => ck.c); w.clocks.forEach((ck, i) => { ck.show = (old[i] ? old[i].show : 60); }); } }
      else if (w.ph === 'reset') { const e = Math.min(1, w.phT / 0.6), ee = e * e * (3 - 2 * e); w.clocks.forEach((ck, i) => { const a = w.from[i] !== undefined ? w.from[i] % 60 : 0, bto = w.to[i]; ck.show = a + (bto - a) * ee; }); w.m = w.fromM + (60 + START - w.fromM) * ee; if (e >= 1) { w.m = START; w.clocks.forEach((ck) => { ck.show = ck.c; }); w.ph = 'run'; w.phT = 0; } }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t;
      if (L.night) { g.light(8, 108, 70, 1.6); g.light(172, 108, 70, 1.6); g.light(MX, MY + 10, 64, 1.2); g.light(90, 200, 80, 0.7); }
      // the shop clock's hands, its pendulum, and the marks of every clock still to start
      { const m = w.m % 60; w.clocks.forEach((ck) => { const a = ck.c / 60 * TAU - TAU / 4, col = COLS[ck.i]; if (!ck.started) { const r1 = MR + 3.2, r2 = MR - 2.6; g.poly([[MX + Math.cos(a) * r2, MY + Math.sin(a) * r2], [MX + Math.cos(a + 0.09) * r1, MY + Math.sin(a + 0.09) * r1], [MX + Math.cos(a - 0.09) * r1, MY + Math.sin(a - 0.09) * r1]], col, 4, 0, 1); g.ell(MX + Math.cos(a) * (MR + 4.6), MY + Math.sin(a) * (MR + 4.6), 1.6, 1.6, col, 4, 0, 1); }
          else { const as = ck.ms / 60 * TAU - TAU / 4; g.ell(MX + Math.cos(as) * (MR - 1.4), MY + Math.sin(as) * (MR - 1.4), 1, 1, col, 4, 0, 1); } });
        hands(g, MX, MY, MR, m, '#1a120c'); const sw = Math.sin(t * 4.4) * 0.28, pl = 13; g.line(MX, MY + MR + 7, MX + Math.sin(sw) * pl, MY + MR + 7 + Math.cos(sw) * pl, 'gold', 4, 0.6); g.ell(MX + Math.sin(sw) * pl, MY + MR + 7 + Math.cos(sw) * pl, 2.6, 2.6, 'gold', 5); }
      // the cuckoo clocks
      w.clocks.forEach((ck) => { const [x, y] = SLOTS[ck.i]; cuckoo(G, g, b, ck, x, y, COLS[ck.i], ck.started && w.ph !== 'reset', t, ck.popped && ck.popT < 1.6 ? ck.popT : 0);
        if (ck.popped && ck.popT < 1.2) { g.rect(x - 12, y - 45, 24, 7, 'white', 5, 0, 1); g.poly([[x - 1, y - 38], [x + 2, y - 38], [x + 3.5, y - 35]], 'white', 5, 0, 1); HD.btext(b, 'CUCKOO', g.X(x), g.Y(y - 44.2), COLS[ck.i], 2, 'c'); } });
      // the customer, looking up at the wall: delighted or fed up
      { const sp = CUST[L.cust], md = w.moodT > 0 ? w.mood : 'calm', x = 152, y = 346, k = 3.6;
        const arms = md === 'happy' ? [[2.7, 0.5 + Math.abs(Math.sin(t * 12)) * 0.5], [2.7, 0.5 + Math.abs(Math.sin(t * 12 + 1)) * 0.5]] : md === 'angry' ? [[2.6, 2.7], [2.6, 2.7]] : [[0.3, 0.6], [0.3, 0.6]];
        const r = PP.draw(b, g.X(x), g.Y(y), sp, { K: k, id: G.id(), expr: md === 'happy' ? 'smile' : md === 'angry' ? 'angry' : 'hope', look: -0.6, side: -1, arms });
        if (sp.cam && md !== 'angry') { const hx = (r.hands[1][0] - g.X(0)) / g.K, hy = (r.hands[1][1] - g.Y(0)) / g.K; g.rect(hx - 3, hy - 2, 6, 4, '#2a2a3a', 2); g.ell(hx - 1, hy, 1.4, 1.4, '#5a8ad0', 4, 0, 1); }
        if (sp.mono) { const hx = (r.head[0] - g.X(0)) / g.K, hy = (r.head[1] - g.Y(0)) / g.K; g.ell(hx - r.r / g.K * 0.4, hy - 0.2, 1.6, 1.6, 'gold', 4); g.line(hx - r.r / g.K * 0.4, hy + 1.4, hx - r.r / g.K * 0.2, hy + 6, 'gold', 4, 0.4); }
        if (w.moodT > 0 && md !== 'calm') { const tx = md === 'happy' ? (w.result === 'perfect' ? 'WONDERFUL!' : 'I WILL TAKE IT') : 'NOT TOGETHER!'; g.rect(70, 296, 66, 9, 'white', 5, 0, 1); g.poly([[132, 305], [137, 300], [141, 308]], 'white', 5, 0, 1); HD.btext(b, tx, g.X(103), g.Y(297.2), md === 'happy' ? '#2a7a3a' : '#c8202e', 1, 'c'); } }
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe0a0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a3a2a'); })); }
      ui.text('SALES ' + w.sales + ' / ' + L.goal, 180, 10, '#ffe0a0');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0e08'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#f4c020'); ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(10, 544, 236, 34, 'rgba(40, 26, 16, 0.92)', '#f4c020'); ui.text('TAP A CLOCK AS THE BIG HAND', 128, 550, '#ffffff'); ui.text('PASSES ITS COLOURED MARK', 128, 564, '#ffe0a0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(40, 26, 16, 0.92)', '#f4c020');
      ui.text('ALL SOLD!', 180, 244, '#f4c020'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0a0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#f4c020'); ui.text(d.line, 180, 352, '#ffe0a0'); },
    titlePanel(G, w, ui) { ui.box(30, 300, 300, 150, 'rgba(40, 26, 16, 0.9)', '#f4c020');
      ui.big('CUCKOO SHOP', 180, 314, 28, '#ffffff', '#f4c020'); ui.text('TAP EACH CLOCK AS THE BIG HAND', 180, 352, '#ffffff'); ui.text('PASSES ITS MARK. ON THE HOUR', 180, 366, '#ffffff'); ui.text('EVERY BIRD MUST SING TOGETHER', 180, 380, '#ffe0a0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 412, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 430, '#ffe0a0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 300, 280, 160, 'rgba(40, 26, 16, 0.92)', '#f4c020');
      ui.big(G.won ? 'SOLD OUT' : 'SHOP CLOSED', 180, 318, 22, '#ffffff', G.won ? '#f4c020' : '#c8a080'); ui.text(G.won ? 'EVERY CLOCK SANG ON THE HOUR' : 'THE CUSTOMERS WALKED OUT', 180, 360, '#ffe0a0'); ui.text('SCORE ' + G.score, 180, 380, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 396, '#f4c020'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 430, '#ffffff'); },
    observe(G, w) { return { m: w.m, ph: w.ph, lv: G.level, punch: !!G.punch, clocks: (w.clocks || []).map((ck) => ({ i: ck.i, c: ck.c, started: ck.started })) }; },
    intended(o, f) {
      if (o.punch || o.ph !== 'run' || f % 2) return { down: false };
      const L = LV[o.lv - 1], step = L.sp * DT * 2, due = o.clocks.filter((ck) => !ck.started && o.m >= ck.c - step * 0.5 && o.m < ck.c + 2);
      if (!due.length) return { down: false };
      const ck = due[0], [sx, sy] = SLOTS[ck.i]; return { down: true, x: sx * KP, y: (sy + 6) * KP };
    },
  });
})();
