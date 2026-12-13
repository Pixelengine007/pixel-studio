// GULL WATCH (arcade #31), new 13 Dec 2026 at the arcade quality bar. The tables outside a seaside chip shop. Gulls wheel overhead;
// one tucks its wings and dives at somebody's fish, lands on the table and eyes it. Tap the gull to shoo it before it grabs; it wheels
// away and comes back later from behind. A finished meal is a customer served; a stolen fish is a customer lost (a life).
// Rounds: quiet lunch, the pier, a bold one (a big gull that takes two shoos), the crowds, bank holiday.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, LOW = 150, DIVE = 1.1, EYE = 0.95, GK = 1.5, MK = 1.5, CK = 3.2, TR = 30;
  const TBL = { 2: [[46, 246], [134, 246]], 3: [[46, 218], [134, 218], [90, 290]], 4: [[46, 218], [134, 218], [46, 290], [134, 290]] };
  const LV = [
    { name: 'QUIET LUNCH', line: 'TAP A GULL ONCE IT COMES LOW', tables: 2, gulls: 2, gap: 2.4, meal: 7.0, goal: 4, bold: 0, sky: 0 },
    { name: 'THE PIER', line: 'THREE TABLES NOW', tables: 3, gulls: 3, gap: 2.0, meal: 7.5, goal: 6, bold: 0, sky: 1 },
    { name: 'A BOLD ONE', line: 'THE BIG GULL NEEDS TWO SHOOS', tables: 3, gulls: 3, gap: 1.9, meal: 7.5, goal: 6, bold: 1, sky: 1 },
    { name: 'THE CROWDS', line: 'FOUR TABLES. THEY COME FROM BOTH SIDES', tables: 4, gulls: 4, gap: 1.6, meal: 8.0, goal: 8, bold: 1, sky: 2 },
    { name: 'BANK HOLIDAY', line: 'EVERYONE WANTS CHIPS. SO DO THE GULLS', tables: 4, gulls: 5, gap: 1.35, meal: 8.0, goal: 9, bold: 2, sky: 3 },
  ];
  LV.forEach((L) => { L.time = Math.ceil(L.goal / L.tables * (L.meal + 1.4) * 1.9 + 4); });
  S.defineSfx('squawk', [{ type: 'sawtooth', f0: 900, f1: 1300, at: 0, dur: 0.08, vol: 0.05 }, { type: 'sawtooth', f0: 1200, f1: 800, at: 0.1, dur: 0.12, vol: 0.05 }, { type: 'sawtooth', f0: 1000, f1: 700, at: 0.26, dur: 0.1, vol: 0.04 }]);
  S.defineSfx('flap', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.08, bp: 900, q: 0.7 }, { type: 'noise', at: 0.13, dur: 0.1, vol: 0.06, bp: 800, q: 0.7 }]);
  S.defineSfx('shoo', [{ type: 'noise', at: 0, dur: 0.09, vol: 0.09, bp: 2400, q: 0.8 }, { type: 'triangle', f0: 500, f1: 300, at: 0, dur: 0.1, vol: 0.05 }]);
  S.defineSfx('steal', [{ type: 'sawtooth', f0: 600, f1: 1400, at: 0, dur: 0.3, vol: 0.06 }, { type: 'triangle', f0: 300, f1: 150, at: 0.1, dur: 0.4, vol: 0.08 }]);
  S.defineSfx('done', [{ type: 'triangle', f0: 660, f1: 660, at: 0, dur: 0.08, vol: 0.06 }, { type: 'triangle', f0: 880, f1: 880, at: 0.08, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('waves', [{ type: 'noise', at: 0, dur: 1.4, vol: 0.025, bp: 600, q: 0.4, att: 0.5 }]);
  const SKINS = ['#f0c8a0', '#e8b08a', '#c88a5a', '#a86a42', '#6a3a22', '#f4d4b4'];
  const HAIRS = [['ink', 1], ['wood', 1], ['straw', 3], ['#c85a2a', 3], ['white', 4], ['wood', 2]];
  const TOPS = ['#ff5a8a', '#3ab0e8', '#f4c020', '#3ac87a', '#ff7a2a', '#9a6ae0', '#ffffff', '#e8303e'];
  function customer(i) { const h = (k) => HD.hash(i * 11 + k, 61), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(h(k) * a.length))];
    return { skin: pick(SKINS, 1), hair: pick(HAIRS, 2), hairStyle: pick(['short', 'bob', 'long', 'curls', 'bun', 'short'], 3), top: pick(['tee', 'shirt', 'blouse', 'tee'], 4), c: [pick(TOPS, 5), 3], sleeves: 'short', hat: h(6) < 0.25 ? 'boater' : 'none', hc: ['#e8d090', 4], band: pick(TOPS, 7), iris: 'wood', bh: h(8) < 0.12 ? 0.8 : 1 }; }

  // ---------- painting ----------
  const SKY = [['#3a8ae8', '#6ab0f0', '#a0d4f8', '#d8f0fc'], ['#4a8ae0', '#7ab4ee', '#acd8f4', '#e0f2f8'], ['#4a6ac8', '#8a8ad8', '#e8a8a8', '#ffd8a8'], ['#3a3a8a', '#8a4a8a', '#e8705a', '#ffc070']];
  function paintAll(G, w, b, g) {
    const L = w.d, sk = SKY[L.sky];
    for (let k = 0; k < 12; k++) { const u = k / 11, col = sk[Math.min(3, Math.floor(u * 4))]; g.rect(0, k * 9, WW, 10, col, 3, 0, 1); }
    if (L.sky >= 2) { g.ell(150, 96, 16, 16, '#ffd080', 4, 0, 1); g.ell(150, 96, 10, 10, '#fff0c0', 5, 0, 1); }
    for (let k = 0; k < 5; k++) { const x = 14 + k * 40 + HD.hash(k, 3) * 10, y = 20 + HD.hash(k, 5) * 34; for (let q = 0; q < 4; q++) g.ell(x + q * 7 - 10, y - (q % 2) * 3, 8, 4.6, 'white', q % 2 ? 5 : 4, 0, 1); }
    // the sea with wave lines, the pier and its lights, the beach and huts
    g.rect(0, 104, WW, 30, '#2ab0c8', (px, py) => { const x = g.wx(px), y = g.wy(py); return (Math.sin(x * 0.3 + y * 1.7) > 0.93) ? 5 : y < 108 ? 4 : 3; }, 0, 0);
    g.rect(0, 104, WW, 1.4, '#e0f8ff', 4);
    { const y0 = 112; g.rect(96, y0, 90, 3, '#8a6a4a', 3); for (let k = 0; k < 10; k++) g.rect(98 + k * 9, y0 + 3, 1.4, 22, '#5a4a3a', 2); g.rect(150, y0 - 14, 26, 14, '#f0e8d8', 4); g.poly([[148, y0 - 14], [178, y0 - 14], [163, y0 - 24]], '#e8303e', 3); g.ell(163, y0 - 26, 2, 2, 'gold', 5);
      for (let k = 0; k < 9; k++) g.ell(100 + k * 9, y0 - 2, 0.9, 0.9, ['#ffd27a', '#ff8ab0', '#8ad0ff'][k % 3], 5, 0, 1); }
    g.rect(0, 134, WW, 20, '#f0d8a0', (px, py) => { const y = g.wy(py), x = g.wx(px); return y < 136 ? 5 : (HD.hash(Math.floor(x) + Math.floor(y) * 181, 7) < 0.1 ? 3 : 4); });
    [[62, '#ff5a8a'], [76, '#3ab0e8'], [90, '#f4c020'], [104, '#3ac87a']].forEach(([x, c]) => { g.rect(x - 5, 138, 10, 12, c, (px) => ((Math.floor(g.wx(px) - x + 5) % 3 < 1.5) ? 4 : 3)); g.poly([[x - 6, 138], [x + 6, 138], [x, 132]], 'white', 4); g.rect(x - 1.5, 143, 3, 7, '#5a3a2a', 2); });
    // the promenade: blue railings, paving
    g.rect(0, 160, WW, WH - 160, '#d89a72', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor((y - 160) / 16), j = ((x + (row % 2) * 12) % 24 + 24) % 24; return (y - 160) % 16 < 0.8 || j < 0.8 ? 2 : (HD.hash(row * 31 + Math.floor((x + (row % 2) * 12) / 24), 9) < 0.35 ? 4 : 3); });
    g.rect(0, 154, WW, 2.4, '#3a6ab8', 4); g.rect(0, 164, WW, 1.6, '#3a6ab8', 3); for (let k = 0; k < 30; k++) { const x = k * 6.2; g.rect(x - 0.4, 154, 0.8, 16, '#3a6ab8', 3); if (k % 5 === 0) { g.rect(x - 1, 150, 2, 20, '#3a6ab8', 4); g.ell(x, 149, 1.6, 1.6, '#3a6ab8', 5); } }
    // the chip shop: cream front, striped awning, steamy window with the fryer, sign
    g.rect(0, 44, 40, 128, '#f4ecd8', (px, py) => (g.wx(px) > 37 ? 3 : 4)); g.rect(0, 44, 42, 6, '#3a6ab8', 4);
    g.rect(2, 52, 36, 12, '#e8303e', 3); HD.btext(b, 'CHIPS', g.X(20), g.Y(54.5), 'white', 5, 'c');
    for (let k = 0; k < 6; k++) g.poly([[k * 8 - 2, 68], [k * 8 + 6, 68], [k * 8 + 7, 80], [k * 8 - 3, 80]], k % 2 ? 'white' : '#3a6ab8', (px, py) => (g.wy(py) < 70 ? 5 : 4));
    for (let k = 0; k < 6; k++) g.ell(k * 8 + 2, 80.5, 4, 1.6, k % 2 ? 'white' : '#3a6ab8', 4);
    g.rect(3, 86, 26, 34, '#8ac0d8', (px, py) => (g.wy(py) < 98 ? 5 : 4), 0, 1); g.rect(6, 106, 20, 14, '#c8c8d8', 3); g.rect(8, 102, 16, 4, '#ffb030', 4); for (let k = 0; k < 4; k++) g.ell(10 + k * 4, 98 - k * 2, 3, 2, 'white', 5, 0, 1);
    g.rect(31, 100, 8, 72, '#3a6ab8', (px) => (g.wx(px) < 33 ? 4 : 3)); g.rect(2, 122, 28, 3, 'white', 4); g.rect(8, 150, 12, 16, '#2a8a4a', (px) => (g.wx(px) < 12 ? 4 : 3)); g.rect(7, 149, 14, 2, '#2a8a4a', 4);
    // a sign board on the pavement, a bin
    g.poly([[162, 166], [174, 166], [176, 184], [160, 184]], '#2a2a3a', 2); HD.btext(b, 'COD', g.X(168), g.Y(169), 'white', 5, 'c'); HD.btext(b, 'CHIPS', g.X(168), g.Y(176), '#f4c020', 5, 'c');
    // the tables (each round's layout), each with its salt and vinegar
    TBL[L.tables].forEach(([x, y]) => { g.ell(x + 3, y + 22, TR * 0.95, 4, '#a85a3a', 2); g.rect(x - 2, y + 3, 4, 20, '#5a6a80', (px) => (g.wx(px) < x ? 4 : 2)); g.rect(x - 12, y + 21, 24, 2.4, '#5a6a80', 3);
      g.ell(x, y, TR, 7, 'white', (px, py) => (g.wy(py) < y - 1.5 ? 5 : 4)); g.rect(x - TR, y, TR * 2, 3, '#c8c8d8', 3); g.rect(x + 19, y - 11, 3.2, 8, '#d8e0e8', 5); g.rect(x + 19, y - 12.4, 3.2, 1.8, '#c8c8d8', 2); g.rect(x + 24, y - 12, 3.4, 9, '#8a5a2a', 4); g.rect(x + 24.6, y - 14.6, 2.2, 2.6, '#e8303e', 4); });
  }

  // ---------- a gull ----------
  function gull(g, x, y, st, t, sd, big, fish) {
    const k = (big ? 1.45 : 1) * GK, flap = Math.sin(t * (st === 'shoo' ? 22 : 12)), sw = sd;
    if (st === 'land') { // standing on the table edge, leaning at the food
      g.line(x - 1 * k, y, x - 1.6 * k, y + 5 * k, '#ff9a8a', 4, 0.7); g.line(x + 1.4 * k, y, x + 1.8 * k, y + 5 * k, '#ff9a8a', 4, 0.7);
      g.ell(x, y - 3 * k, 6 * k, 4 * k, 'white', (px, py, nx, ny) => (ny < -0.3 ? 5 : 4)); g.ell(x - sw * 1.2 * k, y - 4.2 * k, 5 * k, 2.6 * k, '#9aa8b8', 4); g.poly([[x - sw * 5 * k, y - 4 * k], [x - sw * 9 * k, y - 6 * k], [x - sw * 8 * k, y - 3 * k]], '#2a2a3a', 2);
      const hx = x + sw * 5 * k, hy = y - 7 * k + Math.sin(t * 6) * 0.6; g.ell(hx, hy, 2.8 * k, 2.6 * k, 'white', 5); g.ell(hx + sw * 0.6 * k, hy - 0.6 * k, 0.6 * k, 0.6 * k, 'ink', 0); g.poly([[hx + sw * 2.2 * k, hy - 0.2 * k], [hx + sw * 6 * k, hy + 0.8 * k], [hx + sw * 2.2 * k, hy + 1.2 * k]], '#f4c020', 4); g.rect(hx + sw * 4.6 * k - 0.4, hy + 0.6 * k, 0.9, 0.9, '#e8303e', 4); return; }
    // flying: the body, the wings beating (or swept back in a dive), a fish in the beak if it got one
    const dive = st === 'dive', wy = dive ? 1.6 : -flap * 6;
    g.ell(x, y, 6 * k, 2.6 * k, 'white', (px, py, nx, ny) => (ny < 0 ? 5 : 4)); g.poly([[x - sw * 5 * k, y], [x - sw * 9 * k, y - 1.6 * k], [x - sw * 9 * k, y + 1.4 * k]], '#e8eef4', 4);
    for (const far of [1, 0]) { const ox = far ? sw * 1.2 : 0, tipx = x + (dive ? -sw * 8 : sw * 1) * k + ox, tipy = y + (dive ? 1 : wy) * k - (far ? 1.2 : 0);
      g.poly([[x - sw * 2 * k + ox, y - 1 * k], [x + sw * 2.4 * k + ox, y - 0.6 * k], [tipx + sw * 2 * k, tipy - (dive ? 1 : 5) * k * Math.sign(wy || 1)], [tipx - sw * 3 * k, tipy]], far ? '#8a98a8' : '#aab8c8', far ? 3 : 4); g.poly([[tipx + sw * 2 * k, tipy - (dive ? 1 : 5) * k * Math.sign(wy || 1)], [tipx - sw * 1 * k, tipy - (dive ? 0.4 : 3.4) * k * Math.sign(wy || 1)], [tipx - sw * 3 * k, tipy]], '#2a2a3a', 2); }
    const hx = x + sw * 5.4 * k, hy = y - 1.4 * k; g.ell(hx, hy, 2.4 * k, 2.2 * k, 'white', 5); g.ell(hx + sw * 0.6 * k, hy - 0.5 * k, 0.55 * k, 0.55 * k, 'ink', 0); g.poly([[hx + sw * 2 * k, hy - 0.2 * k], [hx + sw * 5.4 * k, hy + 0.6 * k], [hx + sw * 2 * k, hy + 1 * k]], '#f4c020', 4);
    if (fish) { const fx = hx + sw * 5 * k, fy = hy + 3 * k; g.ell(fx, fy, 2.4 * k, 5 * k, '#e8a840', (px, py, nx) => (nx * sw < 0 ? 5 : 3)); g.poly([[fx - 2 * k, fy + 4.6 * k], [fx + 2 * k, fy + 4.6 * k], [fx, fy + 7.6 * k]], '#d89030', 3); }
  }
  // the meal on its paper: a battered fish, chips, and how much is left
  function meal(g, x, y, left) { const m = MK; g.poly([[x - 12 * m, y - 1], [x + 9 * m, y - 1], [x + 11 * m, y - 4 * m], [x - 10 * m, y - 4 * m]], 'white', 5); g.rect(x - 12 * m, y - 1, 21 * m, 1.4, '#c8c8d8', 3);
    const n = Math.ceil(left * 12); for (let k = 0; k < n; k++) g.rect(x + (-9 + (k % 6) * 2.6) * m, y + (-6 - Math.floor(k / 6) * 1.6 + (k % 2) * 0.4) * m, 2.2 * m, 1.2 * m, '#f4d060', (k % 3) ? 4 : 5);
    if (left > 0.35) { g.ell(x + 2 * m, y - 6.4 * m, 7 * m, 2.6 * m, '#e8a840', (px, py, nx, ny) => (ny < -0.2 ? 5 : nx > 0.5 ? 3 : 4)); g.poly([[x + 8 * m, y - 6.4 * m], [x + 11 * m, y - 8.6 * m], [x + 11 * m, y - 4.4 * m]], '#d89030', 3); } }

  Stage.run({
    slug: 'gull-watch', title: 'GULL WATCH', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'CLOSING TIME',
    hint: { type: 'tap', x: 180, y: 420 }, uiColors: { edge: '#3ab0e8', text: '#ffffff', panel: 'rgba(20, 50, 80, 0.9)', dim: '#8aa8c8' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { tables: [], gulls: [], served: 0, cid: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = L.goal; G.limit = L.time; w.served = 0; w.t = 0; w.cid = n * 40; w.feath = []; w.nextDive = 1.6;
      w.tables = TBL[L.tables].map(([x, y], i) => ({ i, x, y, cust: customer(++w.cid), left: 1, eat: 0, gone: 0, mood: 'calm', moodT: 0, target: false }));
      w.gulls = Array.from({ length: L.gulls }, (_, i) => ({ i, st: 'circle', x: 20 + i * 40, y: 36 + (i % 3) * 18, ph: i * 1.7, sd: i % 2 ? 1 : -1, big: i < L.bold, hits: 0, t: 0, tab: null, fish: false, back: 0 }));
      G.mood.night = 0; G.mood.hour = HD.hourKeys([0.45, 0.6, 0.75, 0.85][L.sky], 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.rt < G.limit * 0.7 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in; if (G.punch) return; w.t += DT;
      w.feath.forEach((f) => { f.x += f.vx * DT; f.y += f.vy * DT; f.vy += 30 * DT; f.vx *= 0.97; f.life -= DT; }); w.feath = w.feath.filter((f) => f.life > 0);
      if (Math.floor(w.t / 1.4) !== Math.floor((w.t - DT) / 1.4)) G.sfx('waves');
      // a tap shoos the low gull it lands on
      if (G.mode === 'play' && I.pressed) { let best = null, bd = 1e9; w.gulls.forEach((gu) => { if ((gu.st === 'dive' || gu.st === 'land') && gu.y > LOW) { const d = Math.hypot(I.wx - gu.x, I.wy - (gu.y - (gu.st === 'land' ? 8 : 0))); if (d < (gu.big ? 28 : 22) && d < bd) { bd = d; best = gu; } } });
        if (best) { best.hits += 1; G.sfx('shoo'); for (let k = 0; k < 6; k++) w.feath.push({ x: best.x, y: best.y - 3, vx: (G.rand() - 0.5) * 60, vy: -20 - G.rand() * 30, life: 0.9 });
          if (best.big && best.hits < 2) { best.flinch = 0.5; G.float('AGAIN!', best.x, best.y - 14, 'red'); }
          else { if (best.tab) best.tab.target = false; best.st = 'shoo'; best.t = 0; best.tab = null; G.sfx('squawk'); G.add(15, best.x, best.y - 12); G.float('SHOO!', best.x, best.y - 20, 'cream'); } } }
      // the gulls: wheel, pick a meal and dive, eye it from the table edge, grab it; shooed ones wheel off and come back from behind
      w.nextDive -= DT;
      w.gulls.forEach((gu) => { gu.t += DT; if (gu.flinch > 0) gu.flinch -= DT;
        if (gu.st === 'circle') { gu.ph += DT * 0.9; gu.x = 90 + Math.cos(gu.ph + gu.i) * 72; gu.y = 50 + Math.sin(gu.ph * 1.3 + gu.i * 2) * 18 + (gu.i % 3) * 6; gu.sd = -Math.sin(gu.ph + gu.i) > 0 ? 1 : -1;
          if (w.nextDive <= 0 && G.mode === 'play') { const free = w.tables.filter((tb) => !tb.target && tb.gone <= 0 && tb.left > 0.2); if (free.length) { const tb = free[Math.floor(G.rand() * free.length)]; tb.target = true; gu.tab = tb; gu.st = 'dive'; gu.t = 0; gu.x0 = gu.x; gu.y0 = gu.y; gu.side = gu.x < tb.x ? -1 : 1; gu.sd = gu.x < tb.x ? 1 : -1; gu.hits = 0; w.nextDive = L.gap * (0.75 + G.rand() * 0.5); G.sfx('squawk'); } } }
        else if (gu.st === 'dive') { const e = Math.min(1, gu.t / DIVE), tb = gu.tab, tx = tb.x + gu.side * 22, ty = tb.y - 3; gu.x = gu.x0 + (tx - gu.x0) * e; gu.y = gu.y0 + (ty - gu.y0) * (e * e); if (e >= 1) { gu.st = 'land'; gu.t = 0; gu.sd = -gu.side; G.sfx('flap'); } }
        else if (gu.st === 'land') { const tb = gu.tab; if (gu.flinch > 0) gu.t = Math.max(0, gu.t - DT * 2); gu.x = tb.x + gu.side * (22 - Math.min(1, gu.t / EYE) * 7); if (gu.t >= EYE) { // it grabs the meal
            gu.st = 'away'; gu.t = 0; gu.fish = true; gu.vx = gu.side * 70; gu.vy = -90; tb.target = false; tb.left = 0; tb.gone = 1.6; tb.mood = 'angry'; tb.moodT = 1.6; G.sfx('steal'); G.shake(3, 0.25); G.hurt('STOLEN!'); } }
        else if (gu.st === 'shoo') { gu.x += gu.sd * -1 * 0 + (gu.x < 90 ? -1 : 1) * 110 * DT; gu.y -= 70 * DT; gu.sd = gu.x < 90 ? -1 : 1; if (gu.y < -20 || gu.x < -30 || gu.x > 210) { gu.st = 'gone'; gu.t = 0; gu.back = 2 + G.rand() * 2; } }
        else if (gu.st === 'away') { gu.x += gu.vx * DT; gu.y += gu.vy * DT; gu.vy += 30 * DT; gu.sd = Math.sign(gu.vx); if (gu.y < -20 || gu.x < -30 || gu.x > 210) { gu.st = 'gone'; gu.t = 0; gu.fish = false; gu.back = 2.5; } }
        else if (gu.st === 'gone') { gu.back -= DT; if (gu.back <= 0) { gu.st = 'circle'; gu.ph = G.rand() * TAU; } }
      });
      // the customers eat; a finished meal is served and a new customer sits down
      w.tables.forEach((tb) => { tb.moodT -= DT;
        if (tb.gone > 0) { tb.gone -= DT; if (tb.gone <= 0) { tb.cust = customer(++w.cid); tb.left = 1; tb.mood = 'calm'; } return; }
        if (G.mode === 'play' && !w.gulls.some((gu) => gu.tab === tb && gu.st === 'land')) tb.left -= DT / L.meal;
        if (tb.left <= 0 && !tb.target) { tb.left = 0; tb.gone = 1.4; tb.mood = 'happy'; tb.moodT = 1.4; w.served += 1; G.sfx('done'); G.add(100 * G.level, tb.x, tb.y - 30); G.gain(1); }
        else if (tb.left <= 0) tb.left = 0.02;
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t;
      // waves rolling in, the pier lights twinkling
      for (let k = 0; k < 8; k++) { const x = ((k * 29 + t * 6) % 200) - 10, y = 130 + (k % 4) * 5; g.rect(x, y, 8, 0.8, 'white', 5, 0, 1); }
      // gulls high up, behind the people
      w.gulls.forEach((gu) => { if (gu.st === 'circle' || ((gu.st === 'shoo' || gu.st === 'away') && gu.y < 170)) gull(g, gu.x, gu.y, gu.st, t + gu.i, gu.sd, gu.big, gu.fish); });
      // each table: the customer behind it eating, the meal, a gull on the edge
      w.tables.forEach((tb) => { const md = tb.moodT > 0 ? tb.mood : (w.gulls.some((gu) => gu.tab === tb && gu.st === 'land') ? 'fear' : 'calm'), eat = tb.left > 0 && tb.gone <= 0 && md === 'calm' ? Math.max(0, Math.sin(t * 3 + tb.i * 2)) : 0;
        if (tb.gone <= 0 || tb.moodT > 0) { const arms = md === 'angry' ? [[2.7, 0.4], [2.7, 0.4]] : md === 'happy' ? [[0.4, 0.6], [2.6, 0.5]] : md === 'fear' ? [[2.4, 2.4], [2.4, 2.4]] : [[0.6, 1.6 + eat * 0.9], [0.5, 1.2]];
          b.clip = Math.round(g.Y(tb.y + 1)); PP.draw(b, g.X(tb.x), g.Y(tb.y + 10), tb.cust, { K: CK, id: G.id(), expr: md === 'happy' ? 'smile' : md, look: 0, side: tb.x < 90 ? 1 : -1, arms }); b.clip = 0; }
        if (tb.left > 0 && tb.gone <= 0) meal(g, tb.x - 3, tb.y + 1, tb.left); });
      w.gulls.forEach((gu) => { if (gu.st === 'land' || gu.st === 'dive' || ((gu.st === 'shoo' || gu.st === 'away') && gu.y >= 170)) gull(g, gu.x, gu.y, gu.st, t + gu.i, gu.sd, gu.big, gu.fish);
        if (gu.st === 'land') { const k = Math.min(1, gu.t / EYE); g.rect(gu.x - 8, gu.y - 24, 16, 2, '#2a2a3a', 2); g.rect(gu.x - 8, gu.y - 24, 16 * k, 2, k > 0.66 ? '#ff3a3a' : '#f4c020', 4, 0, 1); }
        if (gu.st === 'dive' && gu.y > LOW - 30) g.ell(gu.tab.x + gu.side * 22, gu.tab.y + 3, 4 + gu.t * 6, 1.6, '#a85a3a', 2); });
      w.feath.forEach((f) => g.rect(f.x, f.y, 1.4, 0.7, 'white', 5, 0, 1));
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#cfe8ff', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a3a50'); })); }
      ui.box(110, 26, 140, 22, 'rgba(20, 50, 80, 0.86)', '#3ab0e8'); ui.text('SERVED ' + w.served + ' / ' + L.goal, 180, 33, '#ffffff');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a2a3a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#3ab0e8'); ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 8) { ui.box(40, 64, 280, 34, 'rgba(20, 50, 80, 0.9)', '#3ab0e8'); ui.text('TAP A GULL WHEN IT COMES DOWN', 180, 70, '#ffffff'); ui.text('BEFORE IT GRABS THE FISH', 180, 84, '#cfe8ff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 50, 80, 0.92)', '#3ab0e8');
      ui.text('EVERYONE FED!', 180, 244, '#3ab0e8'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#cfe8ff'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#3ab0e8'); ui.text(d.line, 180, 352, '#cfe8ff'); },
    titlePanel(G, w, ui) { ui.box(30, 190, 300, 170, 'rgba(20, 50, 80, 0.9)', '#3ab0e8');
      ui.big('GULL WATCH', 180, 206, 30, '#ffffff', '#3ab0e8'); ui.text('GUARD THE CHIP SHOP TABLES', 180, 244, '#cfe8ff');
      ui.text('TAP A GULL WHEN IT COMES DOWN', 180, 266, '#ffffff'); ui.text('BEFORE IT GRABS SOMEBODY\'S FISH', 180, 280, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 318, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 336, '#cfe8ff'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(20, 50, 80, 0.92)', '#3ab0e8');
      ui.big(G.won ? 'GULL PROOF' : 'GULLS WIN', 180, 220, 22, '#ffffff', G.won ? '#3ab0e8' : '#a8b8cc'); ui.text(G.won ? 'NOT ONE CHIP LOST' : 'THEY TOOK THE FISH', 180, 264, '#cfe8ff'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#3ab0e8'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch, gulls: (w.gulls || []).map((gu) => ({ st: gu.st, x: gu.x, y: gu.y, t: gu.t, big: gu.big })) }; },
    intended(o, f) {
      if (o.punch || f % 2) return { down: false };
      let best = null, bt = 1e9; o.gulls.forEach((gu) => { if ((gu.st === 'dive' || gu.st === 'land') && gu.y > LOW + 4) { const left = gu.st === 'dive' ? (DIVE - gu.t) + EYE : EYE - gu.t; if (left < bt) { bt = left; best = gu; } } });
      if (!best) return { down: false };
      return { down: true, x: best.x * KP, y: (best.y - (best.st === 'land' ? 8 : 0)) * KP };
    },
  });
})();
