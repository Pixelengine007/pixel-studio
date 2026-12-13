// TREE CAT (arcade #34), new 13 Dec 2026 at the arcade quality bar. Christmas Eve, a cosy living room, a fully decorated tree, and
// cats who have decided to climb it. They scramble up in zigzags and stop to bat at the baubles. Tap a cat for a squirt from the water
// bottle: it drops off, lands with an offended shake, stalks off and comes back. A cat that reaches the star knocks it off and brings
// half the baubles down (a life). Hold out until the family is home. Rounds: one cat, two cats, the big one (two squirts), lights out,
// the whole litter.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, TX = 90, TOP = 64, BASE = 262, FLOOR = 272, HIT = 13;
  const hw = (y) => 6 + (y - TOP) * 0.36;
  const LV = [
    { name: 'ONE CAT', line: 'TAP THE CAT TO SQUIRT IT OFF THE TREE', dur: 16, cats: [0], spd: 22, back: 2.2, dark: false },
    { name: 'TWO CATS', line: 'ONE EACH SIDE', dur: 18, cats: [0, 1], spd: 24, back: 2.4, dark: false },
    { name: 'THE BIG ONE', line: 'THE TABBY TAKES TWO SQUIRTS', dur: 18, cats: [4, 1], spd: 25, back: 2.2, dark: false },
    { name: 'LIGHTS OUT', line: 'ONLY THE TREE LIGHTS. WATCH FOR EYES', dur: 18, cats: [1, 2, 3], spd: 25, back: 2.6, dark: true },
    { name: 'THE WHOLE LITTER', line: 'THREE KITTENS AND THE BIG ONE', dur: 20, cats: [0, 2, 3, 4], spd: 27, back: 2.6, dark: false },
  ];
  LV.forEach((L) => { L.goal = 1; L.time = L.dur + 8; });
  const CATS = [{ c: '#f0902a', d: '#c86a1a', k: 1, name: 'ginger' }, { c: '#2a2a34', d: '#14141c', k: 1, name: 'black' }, { c: '#f4f0e8', d: '#c8c0b8', k: 0.82, name: 'white' }, { c: '#e8a050', d: '#3a2a22', k: 0.82, name: 'calico' }, { c: '#8a8a94', d: '#5a5a66', k: 1.3, name: 'tabby', big: true }];
  const BAUBLES = []; [[96, 2], [122, 3], [148, 3], [174, 4], [200, 4], [226, 5]].forEach(([y, n], r) => { for (let k = 0; k < n; k++) { const u = (k + 0.5) / n * 2 - 1; BAUBLES.push({ x: TX + u * (hw(y) - 9) + (r % 2 ? 3 : -3), y, c: ['#e8303e', 'gold', '#3a7ae8', '#c8d0e0', '#ff5aa0'][(r * 3 + k) % 5] }); } });
  S.defineSfx('squirt', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.08, bp: 3800, q: 1.2 }]);
  S.defineSfx('hiss', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.08, bp: 5200, q: 0.8, att: 0.02 }, { type: 'sawtooth', f0: 500, f1: 350, at: 0, dur: 0.15, vol: 0.03 }]);
  S.defineSfx('meow', [{ type: 'triangle', f0: 620, f1: 900, at: 0, dur: 0.14, vol: 0.05 }, { type: 'triangle', f0: 900, f1: 520, at: 0.14, dur: 0.22, vol: 0.05 }]);
  S.defineSfx('smash', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.1, bp: 4200, q: 1 }, { type: 'triangle', f0: 1800, f1: 1200, at: 0, dur: 0.08, vol: 0.05 }, { type: 'triangle', f0: 2400, f1: 1800, at: 0.05, dur: 0.06, vol: 0.04 }]);
  S.defineSfx('thump', [{ type: 'triangle', f0: 160, f1: 70, at: 0, dur: 0.12, vol: 0.08 }]);
  S.defineSfx('crash', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.18, bp: 2200, q: 0.6, att: 0.005 }, { type: 'triangle', f0: 300, f1: 90, at: 0, dur: 0.4, vol: 0.1 }]);
  S.defineSfx('chime', [{ type: 'triangle', f0: 1046, f1: 1046, at: 0, dur: 0.3, vol: 0.05 }, { type: 'triangle', f0: 1318, f1: 1318, at: 0.15, dur: 0.4, vol: 0.05 }, { type: 'triangle', f0: 1568, f1: 1568, at: 0.3, dur: 0.6, vol: 0.05 }]);

  // a fresh climb up one side of the tree in zigzags
  function path(rand, side) { const pts = [[TX + side * 46, FLOOR]], ys = [244, 220, 196, 172, 148, 124, 100, 80]; ys.forEach((y, i) => { const u = i % 2 ? 0.42 + rand() * 0.18 : 0.72 + rand() * 0.16; pts.push([TX + side * Math.max(3, hw(y) * u), y]); }); pts.push([TX, TOP + 4]); return pts; }
  function newCat(w, L, i, kind, rand, delay) { const side = (i % 2) ? 1 : -1; return { i, kind, cat: CATS[kind], st: 'away', t: delay, side, x: side < 0 ? -12 : WW + 12, y: FLOOR, seg: 0, pts: path(rand, side), hits: 0, vx: 0, vy: 0, bat: null, look: side }; }

  // ---------- painting ----------
  function paintAll(G, w, b, g) {
    const L = w.d;
    // wallpaper: warm red with gold sprigs; picture rail, skirting; the floorboards and a rug
    g.rect(0, 0, WW, 250, '#a8343a', (px, py) => { const x = g.wx(px), y = g.wy(py), cx = ((x % 14) + 14) % 14 - 7, cy = ((y + (Math.floor(x / 14) % 2) * 7) % 14 + 14) % 14 - 7; return Math.abs(cx) + Math.abs(cy) < 1.4 ? 4 : (x % 14 < 0.8 ? 2 : 3); });
    g.rect(0, 46, WW, 3, '#7a4a28', 4); g.rect(0, 244, WW, 8, '#e8d8b8', (px, py) => (g.wy(py) < 246 ? 5 : 4));
    g.rect(0, 252, WW, WH - 252, '#8a5a32', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor((y - 252) / 7), j = ((x + row * 23) % 40 + 40) % 40; return (y - 252) % 7 < 0.7 || j < 0.7 ? 2 : (row % 2 ? 3 : 4); });
    g.ell(TX, 288, 78, 22, '#2a6a4a', (px, py, nx, ny) => (nx * nx + ny * ny > 0.78 ? 4 : 3)); g.ell(TX, 288, 70, 18, '#2a6a4a', 2); g.ell(TX, 288, 62, 15, '#e8c858', 3);  g.ell(TX, 288, 58, 13, '#2a6a4a', 3);
    // the fireplace with stockings on the mantel
    g.rect(0, 172, 40, 6, '#e8e0d0', (px, py) => (g.wy(py) < 174 ? 5 : 4)); g.rect(0, 178, 36, 74, '#c8604a', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor(y / 5); return (y % 5 < 0.7 || ((x + row * 4) % 9) < 0.7) ? 2 : 3; });
    g.rect(6, 200, 24, 52, '#1a0e0a', 0); g.rect(4, 248, 30, 4, '#3a2a22', 2);
    [[8, '#e8303e'], [22, '#2ab05a']].forEach(([x, c]) => { g.rect(x - 3, 178, 6, 12, c, 3); g.ell(x, 190, 5, 3, c, 3); g.rect(x - 3.4, 177, 6.8, 3, 'white', 5); });
    // the window with the snowy night, the armchair
    g.rect(144, 94, 36, 76, '#e8e0d0', 4); g.rect(148, 98, 30, 68, L.dark ? '#141a3a' : '#1e2a5a', (px, py) => (g.wy(py) > 150 ? 2 : 3), 0, 1); g.rect(162, 98, 2, 68, '#e8e0d0', 4); g.rect(148, 130, 30, 2, '#e8e0d0', 4);
    g.rect(148, 152, 30, 14, '#e8f0ff', 4, 0, 1); for (let k = 0; k < 4; k++) g.poly([[150 + k * 7, 152], [153 + k * 7, 145], [156 + k * 7, 152]], '#1a4a3a', 3, 0, 1);
    g.rect(140, 90, 40, 5, '#7a3a2a', 3); g.rect(140, 92, 6, 82, '#6a2a2a', (px) => (g.wx(px) < 142 ? 4 : 3)); g.rect(176, 92, 6, 82, '#6a2a2a', 3);
    g.rect(150, 214, 30, 36, '#3a5aa0', (px, py) => (g.wy(py) < 218 ? 4 : 3)); g.rect(146, 228, 34, 26, '#3a5aa0', 4); g.rect(146, 252, 4, 8, '#5a3a22', 2);
    // the tree: tiers of needles, lit from the fire on the left, a gold tinsel swag across each
    g.rect(TX - 5, 250, 10, 14, '#5a3a22', (px) => (g.wx(px) < TX ? 3 : 2)); g.rect(TX - 12, 258, 24, 10, '#c83030', (px, py) => (g.wy(py) < 260 ? 4 : 3));
    for (let k = 4; k >= 0; k--) { const yt = TOP + k * 36 - 4, yb = yt + 58, h = hw(yb);
      g.poly([[TX, yt], [TX + h, yb], [TX - h, yb]], '#2a7a3a', (px, py) => { const x = g.wx(px), y = g.wy(py), u = (x - TX) / Math.max(1, hw(y)), n = HD.hash(Math.floor(x / 2) + Math.floor(y / 2) * 101, 3); return u < -0.45 ? (n < 0.1 ? 5 : 4) : u > 0.4 ? (n < 0.1 ? 3 : 2) : (n < 0.08 ? 4 : 3); });
      for (let q = -6; q <= 6; q++) { const x = TX + q / 6 * h; g.ell(x, yb - 1, h / 6.2, 3, '#2a7a3a', q < -2 ? 4 : q > 2 ? 2 : 3); }
      for (let q = 0; q <= 16; q++) { const u = q / 16, x = TX - h * 0.8 + u * h * 1.6, y = yb - 14 + Math.sin(u * Math.PI) * 7 + u * 4; g.ell(x, y, 1.6, 1.1, 'gold', q % 2 ? 4 : 5); } }
    // presents under the tree
    [[56, 262, 18, 12, '#3a7ae8', '#f4c020'], [120, 264, 20, 10, '#2ab05a', '#e8303e'], [74, 266, 12, 8, '#f4c020', '#e8303e'], [104, 268, 14, 8, '#ff5aa0', 'white']].forEach(([x, y, wd, h, c, r]) => { g.rect(x - wd / 2, y - h, wd, h, c, (px) => (g.wx(px) < x - wd / 4 ? 4 : 3)); g.rect(x - 1, y - h, 2, h, r, 4); g.rect(x - wd / 2, y - h / 2 - 1, wd, 2, r, 4); g.ell(x - 2, y - h - 1, 2, 1.4, r, 5); g.ell(x + 2, y - h - 1, 2, 1.4, r, 5); });
  }

  // ---------- drawing a cat ----------
  function cat(g0, b, id, c, st, x, y, t, look, wet) {
    const g = { ell: (a1, a2, a3, a4, r, sh) => g0.ell(a1, a2, a3, a4, r, sh, id), line: (a1, a2, a3, a4, r, sh, wd) => g0.line(a1, a2, a3, a4, r, sh, wd, id), poly: (pts, r, sh) => g0.poly(pts, r, sh, id) };
    const k = c.k * 1.55, C = c.c, D = c.d;
    if (st === 'climb' || st === 'bat' || st === 'top') { // up the tree: body upright, paws reaching, tail hanging
      const reach = st === 'climb' ? Math.sin(t * 14) * 1.6 * k : 0, sw = look;
      g.line(x, y + 6 * k, x - sw * 3 * k + Math.sin(t * 3) * 2, y + 14 * k, C, 3, 1.6 * k);
      g.ell(x, y + 2 * k, 3.6 * k, 6 * k, C, (px, py, nx) => (nx * sw > 0.3 ? 2 : 4)); if (c.name === 'calico') { g.ell(x - 1.4 * k, y + 1 * k, 1.8 * k, 2.4 * k, '#3a2a22', 3); g.ell(x + 1.6 * k, y + 4 * k, 1.6 * k, 2 * k, 'white', 5); }
      g.line(x - 2.4 * k, y - 1 * k, x - 3.6 * k, y - 5 * k - reach, C, 4, 1.3 * k); g.line(x + 2.4 * k, y - 1 * k, x + 3.6 * k, y - 5 * k + reach, C, 4, 1.3 * k);
      if (st === 'bat') { const bp = Math.sin(t * 18) * 3; g.line(x + sw * 2.4 * k, y - 1 * k, x + sw * (6 + bp) * k, y - 2 * k, C, 4, 1.3 * k); }
      g.ell(x, y - 5 * k, 3.4 * k, 3 * k, C, 4); g.poly([[x - 3.2 * k, y - 6 * k], [x - 2.6 * k, y - 10 * k], [x - 0.6 * k, y - 7.4 * k]], C, 3); g.poly([[x + 3.2 * k, y - 6 * k], [x + 2.6 * k, y - 10 * k], [x + 0.6 * k, y - 7.4 * k]], C, 3);
      const em = st === 'top' ? 1 : 0; g.ell(x - 1.3 * k, y - 5.2 * k, 0.7 * k, 0.8 * k, '#c8e050', 5, 0, 1); g.ell(x + 1.3 * k, y - 5.2 * k, 0.7 * k, 0.8 * k, '#c8e050', 5, 0, 1); g.ell(x, y - 4 * k, 0.6 * k, 0.4 * k, '#ff8aa0', 4);
      return; }
    // on the floor: walking, shaking off, falling
    const sd = look, walk = st === 'walk' || st === 'leave', ph = walk ? t * 12 : 0, sh = st === 'shake' ? Math.sin(t * 40) * 1.2 : 0, rot = st === 'fall';
    if (rot) { const a = t * 9; for (let q = 0; q < 4; q++) { const lx = x + Math.cos(a + q * 1.57) * 5 * k, ly = y + Math.sin(a + q * 1.57) * 5 * k; g.line(x, y, lx, ly, C, 4, 1.3 * k); } g.ell(x, y, 5 * k, 3.6 * k, C, 4); g.ell(x + Math.cos(a) * 5 * k, y + Math.sin(a) * 5 * k, 3 * k, 2.8 * k, C, 4); }
    else { for (let q = 0; q < 4; q++) { const lx = x + (q < 2 ? -3.5 : 3) * k + (q % 2) * 1.2 * k, sw = walk ? Math.sin(ph + q * 1.6) * 1.4 * k : 0; g.line(lx, y - 3 * k, lx + sw, y, C, 3, 1.2 * k); }
      g.line(x - sd * 5 * k, y - 5 * k, x - sd * 9 * k, y - 11 * k + Math.sin(t * 4) * 1.5, C, 3, 1.4 * k);
      g.ell(x + sh, y - 5 * k, 6 * k, 3.4 * k, C, (px, py, nx, ny) => (ny < -0.2 ? 4 : 3)); if (c.name === 'calico') { g.ell(x - 2 * k, y - 6 * k, 2.4 * k, 1.6 * k, '#3a2a22', 3); g.ell(x + 2 * k, y - 4.6 * k, 2 * k, 1.4 * k, 'white', 5); }
      const hx = x + sd * 6 * k + sh, hy = y - 8 * k; g.ell(hx, hy, 3.2 * k, 2.9 * k, C, 4); g.poly([[hx - 2.8 * k, hy - 1 * k], [hx - 2.2 * k, hy - 5 * k], [hx - 0.4 * k, hy - 2.4 * k]], C, 3); g.poly([[hx + 2.8 * k, hy - 1 * k], [hx + 2.2 * k, hy - 5 * k], [hx + 0.4 * k, hy - 2.4 * k]], C, 3);
      g.ell(hx + sd * 1.2 * k, hy - 0.2 * k, 0.6 * k, st === 'shake' ? 0.2 * k : 0.7 * k, '#c8e050', 5, 0, 1); g.ell(hx + sd * 2.6 * k, hy + 0.8 * k, 0.5 * k, 0.4 * k, '#ff8aa0', 4); }
    if (wet > 0) for (let q = 0; q < 6; q++) g.ell(x - 5 + HD.hash(q, 3) * 10, y - 12 + HD.hash(q, 5) * 8 - wet * 6, 0.8, 1.1, '#8ad0ff', 5, 0, 1);
  }

  Stage.run({
    slug: 'tree-cat', title: 'TREE CAT', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'TOO LATE',
    hint: { type: 'tap', x: 132, y: 400 }, uiColors: { edge: '#f4c020', text: '#ffffff', panel: 'rgba(70, 20, 24, 0.92)', dim: '#c8908a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { cats: [], baub: [], t: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = 1; G.limit = L.time; w.t = 0; w.won = false; w.spray = []; w.shards = []; w.star = 1; w.starFall = null; w.topT = 0;
      w.baub = BAUBLES.map((bb) => ({ ...bb, on: true, fx: 0, fy: 0, vy: 0, falling: false }));
      w.cats = L.cats.map((kind, i) => newCat(w, L, i, kind, G.rand, 0.8 + i * 1.6));
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = L.dark ? 1 : 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (w.baub.filter((bb) => bb.on).length >= w.baub.length - 2 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in; if (G.punch || w.won) return; w.t += DT;
      w.spray.forEach((d) => { d.x += d.vx * DT; d.y += d.vy * DT; d.life -= DT; }); w.spray = w.spray.filter((d) => d.life > 0);
      w.shards.forEach((d) => { d.vy += 300 * DT; d.x += d.vx * DT; d.y += d.vy * DT; if (d.y > FLOOR + 4) { d.y = FLOOR + 4; d.vx *= 0.6; d.vy *= -0.3; } d.life -= DT; }); w.shards = w.shards.filter((d) => d.life > 0);
      w.baub.forEach((bb) => { if (bb.falling) { bb.vy += 320 * DT; bb.fy += bb.vy * DT; if (bb.y + bb.fy >= FLOOR + 2) { bb.falling = false; bb.on = false; G.sfx('smash'); for (let k = 0; k < 7; k++) w.shards.push({ x: bb.x, y: FLOOR + 2, vx: (G.rand() - 0.5) * 70, vy: -40 - G.rand() * 50, life: 0.7, c: bb.c }); } } });
      if (w.starFall) { w.starFall.vy += 300 * DT; w.starFall.y += w.starFall.vy * DT; w.starFall.x += w.starFall.vx * DT; if (w.starFall.y > FLOOR) { w.starFall = null; } }
      // a tap: a squirt from the bottle at whatever cat it lands on
      if (G.mode === 'play' && I.pressed) { const tx = I.wx, ty = I.wy; for (let k = 0; k < 8; k++) w.spray.push({ x: 176 - k * 2, y: 300 - k * 2, vx: (tx - 176) * 3 + (G.rand() - 0.5) * 30, vy: (ty - 300) * 3 + (G.rand() - 0.5) * 30, life: 0.3 }); G.sfx('squirt');
        let best = null, bd = 1e9; w.cats.forEach((c) => { if (c.st !== 'climb' && c.st !== 'bat') return; const d = Math.hypot(tx - c.x, ty - (c.y - 2)); if (d < HIT * Math.max(1, c.cat.k) && d < bd) { bd = d; best = c; } });
        if (best) { if (best.cat.big && best.hits < 1) { best.hits = 1; best.seg = Math.max(1, best.seg - 2); best.t = 0; best.st = 'climb'; best.x = best.pts[best.seg][0]; best.y = best.pts[best.seg][1]; best.bat = null; G.sfx('hiss'); G.float('AGAIN!', best.x, best.y - 18, 'cream'); }
          else { best.st = 'fall'; best.vx = best.side * 40; best.vy = -60; best.t = 0; best.wet = 1.2; best.bat = null; G.sfx('hiss'); G.add(20 * G.level, best.x, best.y - 16); } } }
      // the cats
      w.cats.forEach((c) => { c.t += DT; c.wet = Math.max(0, (c.wet || 0) - DT);
        if (c.st === 'away') { if (c.t >= 0) { c.st = 'walk'; c.side = c.side; c.x = c.side < 0 ? -12 : WW + 12; c.y = FLOOR; c.pts = path(G.rand, c.side); c.seg = 0; c.hits = 0; G.sfx('meow'); } }
        else if (c.st === 'walk') { const tx = c.pts[0][0], d = tx - c.x; c.look = Math.sign(d) || c.look; if (Math.abs(d) < 1) { c.st = 'climb'; c.seg = 1; } else c.x += Math.sign(d) * Math.min(Math.abs(d), 40 * DT); }
        else if (c.st === 'climb') { const tgt = c.pts[c.seg], dx = tgt[0] - c.x, dy = tgt[1] - c.y, d = Math.hypot(dx, dy), v = L.spd * (c.cat.big ? 0.8 : c.cat.k < 1 ? 1.15 : 1);
          if (d < 1) { c.seg += 1; if (c.seg >= c.pts.length) { c.st = 'top'; c.t = 0; } }
          else { const s2 = Math.min(d, v * DT); c.x += dx / d * s2; c.y += dy / d * s2; c.look = dx > 0 ? 1 : -1; }
          if (c.st === 'climb') { const bb = w.baub.find((q) => q.on && !q.falling && !q.batted && Math.hypot(q.x - c.x, q.y - c.y) < 9); if (bb) { c.st = 'bat'; c.t = 0; c.bat = bb; bb.batted = true; c.look = bb.x > c.x ? 1 : -1; } } }
        else if (c.st === 'bat') { if (c.t > 0.6) { if (c.bat && c.bat.on) { c.bat.falling = true; c.bat.vy = -30; G.add(-30, c.bat.x, c.bat.y); } c.bat = null; c.st = 'climb'; } }
        else if (c.st === 'top') { if (c.t === DT || c.t < DT * 1.5) { G.sfx('meow'); } if (c.t > 0.7 && w.star) { // it knocks the star off, and down come the baubles
            w.star = 0; w.starFall = { x: TX, y: TOP - 4, vx: c.side * 30, vy: -50 }; G.sfx('crash'); G.shake(6, 0.5); let n = 0; w.baub.forEach((bb) => { if (bb.on && !bb.falling && n < 5 && G.rand() < 0.6) { bb.falling = true; bb.vy = -20 - G.rand() * 40; n += 1; } }); G.hurt('TIMBER!');
            c.st = 'fall'; c.vx = c.side * 50; c.vy = -40; c.t = 0; } }
        else if (c.st === 'fall') { c.vy += 320 * DT; c.x += c.vx * DT; c.y += c.vy * DT; if (c.y >= FLOOR) { c.y = FLOOR; c.st = 'shake'; c.t = 0; G.sfx('thump'); } }
        else if (c.st === 'shake') { if (c.t > 0.55) { c.st = 'leave'; c.look = c.x < TX ? -1 : 1; } }
        else if (c.st === 'leave') { c.x += c.look * 46 * DT; if (c.x < -14 || c.x > WW + 14) { c.st = 'away'; c.t = -(L.back * (0.8 + G.rand() * 0.4)); c.side = G.rand() < 0.5 ? -1 : 1; } }
      });
      if (!w.star && !w.cats.some((c) => c.st === 'top')) { w.topT += DT; if (w.topT > 1.4) { w.star = 1; w.topT = 0; w.baub.forEach((bb) => { bb.batted = false; }); } }
      if (w.t >= L.dur && G.mode === 'play') { w.won = true; G.sfx('chime'); G.callout('THEY\'RE HOME!', 'gold'); const left = w.baub.filter((bb) => bb.on).length; G.add(300 * G.level + left * 20 * G.level, TX, 140); G.gain(1); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t;
      // the fire, the snow outside, the tree's lights, the star
      for (let k = 0; k < 5; k++) { const x = 10 + k * 4.4, h = 10 + Math.abs(Math.sin(t * 7 + k * 1.3)) * 10; g.poly([[x - 3, 248], [x + 3, 248], [x + Math.sin(t * 9 + k) * 1.5, 248 - h]], k % 2 ? '#ffb030' : '#ff6a1a', 5, 0, 1); }
      if (L.dark) g.light(18, 236, 44, 1.6);
      for (let k = 0; k < 18; k++) { const x = 149 + (HD.hash(k, 3) * 28 + Math.sin(t + k) * 2) % 28, y = 98 + (HD.hash(k, 5) * 54 + t * 12) % 54; g.rect(x, y, 0.8, 0.8, 'white', 5, 0, 1); }
      for (let k = 0; k < 4; k++) { const yt = TOP + k * 36 + 50, h = hw(yt); for (let q = 0; q <= 9; q++) { const u = q / 9, x = TX - h * 0.85 + u * h * 1.7, y = yt - 6 + Math.sin(u * Math.PI) * 6, on = Math.floor(t * 3 + q + k * 2) % 3 !== 0; g.ell(x, y, 0.9, 0.9, ['#ff5a5a', '#5aff7a', '#ffd23a', '#5ac8ff'][(q + k) % 4], on ? 5 : 2, 0, on ? 1 : 0); if (on && L.dark) g.light(x, y, 9, 0.5); } }
      // the baubles still hanging, the ones falling
      w.baub.forEach((bb) => { if (!bb.on) return; const y = bb.y + bb.fy, sw = bb.falling ? 0 : Math.sin(t * 2 + bb.x) * 0.4; if (!bb.falling) g.line(bb.x, bb.y - 4, bb.x + sw, y - 2.6, 'gold', 4, 0.4); g.ell(bb.x + sw, y, 2.8, 2.8, bb.c, (px, py, nx, ny) => (nx < -0.3 && ny < -0.3 ? 5 : nx > 0.4 ? 2 : 4)); g.rect(bb.x + sw - 0.8, y - 3.6, 1.6, 1.2, 'gold', 5); });
      if (w.star) { const gl = 0.5 + Math.sin(t * 4) * 0.2; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k / 5 * TAU, a2 = a + TAU / 10; g.poly([[TX, TOP - 6], [TX + Math.cos(a) * 7, TOP - 6 + Math.sin(a) * 7], [TX + Math.cos(a2) * 3, TOP - 6 + Math.sin(a2) * 3]], 'gold', 5, 0, 1); g.poly([[TX, TOP - 6], [TX + Math.cos(a2 - TAU / 5) * 3, TOP - 6 + Math.sin(a2 - TAU / 5) * 3], [TX + Math.cos(a) * 7, TOP - 6 + Math.sin(a) * 7]], 'gold', 4, 0, 1); } if (L.dark) g.light(TX, TOP - 6, 14 + gl * 4, 1); }
      if (w.starFall) { const s2 = w.starFall; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k / 5 * TAU + t * 6; g.poly([[s2.x, s2.y], [s2.x + Math.cos(a) * 7, s2.y + Math.sin(a) * 7], [s2.x + Math.cos(a + 0.6) * 3, s2.y + Math.sin(a + 0.6) * 3]], 'gold', 5, 0, 1); } }
      // the cats
      w.cats.forEach((c) => { if (c.st === 'away') return; const id = G.id(); cat(g, b, id, c.cat, c.st, c.x, c.y, t + c.i, c.look, c.wet || 0); b.outline(id, true); if (L.dark && (c.st === 'climb' || c.st === 'bat')) g.light(c.x, c.y - 8, 9, 0.8); });
      w.spray.forEach((d) => g.ell(d.x, d.y, 0.9, 0.9, '#9ad8ff', 5, 0, 1)); w.shards.forEach((d) => g.rect(d.x, d.y, 1.2, 0.8, d.c, 5));
      // the bottle in your hand at the corner
      g.poly([[168, 320], [180, 320], [180, 300], [172, 296]], '#3ac8e8', 3); g.rect(171, 290, 6, 8, '#e8303e', 4); g.rect(166, 291, 6, 2, '#e8303e', 3);
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe0a0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a3a3a'); })); }
      const left = Math.max(0, Math.ceil(L.dur - w.t)); ui.box(108, 26, 144, 30, 'rgba(70, 20, 24, 0.88)', '#f4c020'); ui.text('HOME IN', 180, 31, '#ffe0a0'); ui.big('0:' + String(left).padStart(2, '0'), 180, 40, 14, '#ffffff', '#f4c020');
      ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(30, 560, 300, 34, 'rgba(70, 20, 24, 0.92)', '#f4c020'); ui.text('TAP A CAT ON THE TREE TO SQUIRT IT', 180, 566, '#ffffff'); ui.text('DO NOT LET IT REACH THE STAR', 180, 580, '#ffe0a0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(70, 20, 24, 0.92)', '#f4c020');
      ui.text('THE TREE SURVIVED!', 180, 244, '#f4c020'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0a0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#f4c020'); ui.text(d.line, 180, 352, '#ffe0a0'); },
    titlePanel(G, w, ui) { ui.box(30, 300, 300, 160, 'rgba(70, 20, 24, 0.9)', '#f4c020');
      ui.big('TREE CAT', 180, 316, 30, '#ffffff', '#f4c020'); ui.text('KEEP THE CAT OUT OF THE TREE', 180, 354, '#ffe0a0'); ui.text('TAP A CLIMBING CAT TO SQUIRT IT', 180, 374, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 412, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 430, '#ffe0a0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 300, 280, 160, 'rgba(70, 20, 24, 0.92)', '#f4c020');
      ui.big(G.won ? 'MERRY CHRISTMAS' : 'TIMBER', 180, 318, 22, '#ffffff', G.won ? '#f4c020' : '#c89080'); ui.text(G.won ? 'THE TREE STOOD ALL NIGHT' : 'THE CATS WON', 180, 360, '#ffe0a0'); ui.text('SCORE ' + G.score, 180, 380, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 396, '#f4c020'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 430, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch || w.won, cats: (w.cats || []).map((c) => ({ st: c.st, x: c.x, y: c.y, k: c.cat.k })) }; },
    intended(o, f) {
      if (o.punch || f % 2) return { down: false };
      let best = null; o.cats.forEach((c) => { if ((c.st === 'climb' || c.st === 'bat') && c.y < FLOOR - 24 && (!best || c.y < best.y)) best = c; });
      if (!best) return { down: false };
      return { down: true, x: best.x * KP, y: best.y * KP };
    },
  });
})();
