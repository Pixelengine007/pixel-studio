// Lightning Run (Invented Worlds, rank #6, built fifth, 13 Dec 2026): you are the lightning. Each strike drops from the storm cloud and
// zig-zags down over the town; tap (or swipe) left or right and it forks that way. Land on the lightning rods, not on the houses (a struck
// house goes dark). Rain clouds put you out, gusts push you aside, ships carry rods across the harbour. Look: games/lightning-run/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, WH = 1100, GROUND = 1040, TOP = 128, SX = 0.45, SY = 0.893, ROD = 30, HIT = 8, PULL = 26;

  // ---------- the five storms: a town (buildings with roofs and rods), rain clouds, gusts, ships ----------
  // buildings: [x, w, h, roof, rod (offset from the middle, or null), colour]; roof: gable, flat, spire, dome
  const TOWNS = {      // houses, and between them trees and gardens, where a missed strike does no harm
    town: [[0, 26, 0, 'tree'], [26, 56, 110, 'gable', null, 0], [82, 26, 0, 'tree'], [108, 56, 150, 'gable', 0, 1], [164, 40, 0, 'tree'], [204, 60, 120, 'flat', 0, 3], [264, 30, 0, 'tree'], [294, 50, 104, 'gable', null, 0], [344, 16, 0, 'tree']],
    market: [[0, 52, 120, 'gable', null, 2], [52, 24, 0, 'tree'], [76, 70, 120, 'flat', 0, 3], [146, 30, 0, 'tree'], [176, 56, 170, 'gable', 0, 1], [232, 28, 0, 'tree'], [260, 56, 112, 'gable', -8, 2], [316, 44, 140, 'gable', null, 0]],
    city: [[0, 56, 200, 'flat', null, 3], [56, 22, 0, 'tree'], [78, 50, 150, 'gable', 6, 1], [128, 56, 250, 'flat', null, 3], [184, 54, 180, 'dome', 0, 4], [238, 22, 0, 'tree'], [260, 46, 230, 'flat', -4, 3], [306, 54, 140, 'gable', null, 0]],
    harbour: [[0, 50, 140, 'gable', null, 1], [50, 22, 0, 'tree'], [72, 48, 110, 'gable', 0, 2], [120, 30, 0, 'tree'], [150, 134, 0, 'water'], [284, 40, 240, 'light', 0, 5], [324, 36, 120, 'gable', null, 2]],
    old: [[0, 48, 120, 'gable', null, 2], [48, 50, 160, 'gable', 6, 0], [98, 20, 0, 'tree'], [118, 34, 110, 'gable', null, 1], [152, 58, 330, 'spire', 0, 6], [210, 22, 0, 'tree'], [232, 46, 120, 'gable', null, 2], [278, 46, 180, 'flat', -6, 3], [324, 36, 120, 'gable', null, 1]],
  };

  const LV = [
    { name: 'FIRST STORM', town: 'town', goal: 3, par: 28, speed: 220, clouds: 0, gusts: 0 },
    { name: 'RAIN CLOUDS', town: 'market', goal: 4, par: 34, speed: 228, clouds: 3, gusts: 0 },
    { name: 'THE HARBOUR', town: 'harbour', goal: 4, par: 36, speed: 240, clouds: 3, gusts: 1, ships: 2 },
    { name: 'WINDY CITY', town: 'city', goal: 4, par: 38, speed: 234, clouds: 2, gusts: 2 },
    { name: 'THE BIG STORM', town: 'old', goal: 5, par: 44, speed: 250, clouds: 3, gusts: 2 },
  ];
  const ROOFC = ['#4a5a7a', '#a8483a', '#4a8a7a', '#5a5a6a', '#3a7a6a', '#e8e0d0', '#6a6a8a'], WALLC = ['#e8d8c0', '#c8b8a8', '#d8c0a0', '#b8b0b8', '#c8c0b0', '#f0f0f0', '#a89a8a'];
  function town(L) {      // the buildings with their roof lines and rods
    return TOWNS[L.town].map(([x, w, h, roof, rod, c], i) => { const b = { x, w, h, roof, c, i, cx: x + w / 2 }; b.top = GROUND - h;
      if (rod !== null && rod !== undefined) { b.rodX = b.cx + rod; b.rodBase = roofY(b, b.rodX); b.rodTip = b.rodBase - ROD - (roof === 'spire' || roof === 'light' ? 6 : 0); } return b; });
  }
  function roofY(b, x) {      // the height of the roof (or tree, or water) at x
    const u = Math.abs(x - b.cx) / (b.w / 2);
    if (b.roof === 'gable') return b.top - (1 - u) * b.w * 0.36;
    if (b.roof === 'spire') return u < 0.3 ? b.top - 40 - 70 * (1 - u / 0.3) : b.top - 40 * (1 - (u - 0.3) / 0.7);
    if (b.roof === 'dome') return b.top - Math.sqrt(Math.max(0, 1 - u * u)) * b.w * 0.45;
    if (b.roof === 'light') return u < 0.2 ? b.top - 40 : u < 0.45 ? b.top - 26 : b.top;
    if (b.roof === 'tree') return GROUND - 54 + u * u * 30;
    if (b.roof === 'water') return GROUND + 4;
    return b.top;
  }

  // ---------- sounds ----------
  S.defineSfx('zap', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.26, bp: 3200, q: 0.5 }, { type: 'sawtooth', f0: 1800, f1: 600, at: 0, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('fork', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 4200, q: 1.2 }]);
  S.defineSfx('thunder', [{ type: 'noise', at: 0.05, dur: 0.9, vol: 0.32, bp: 520, q: 0.5, att: 0.06 }, { type: 'noise', at: 0, dur: 0.25, vol: 0.2, bp: 1400, q: 0.6 }]);
  S.defineSfx('ground', [{ type: 'triangle', f0: 1320, f1: 1320, at: 0, dur: 0.08, vol: 0.08 }, { type: 'triangle', f0: 1760, f1: 1760, at: 0.08, dur: 0.14, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.14, bp: 3600, q: 0.8 }]);
  S.defineSfx('blackout', [{ type: 'square', f0: 330, f1: 110, at: 0.05, dur: 0.4, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.18, bp: 900, q: 0.7 }]);
  S.defineSfx('fizzle', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.14, bp: 2600, q: 1.2, att: 0.08 }]);
  S.defineSfx('charge', [{ type: 'sawtooth', f0: 400, f1: 900, at: 0, dur: 0.5, vol: 0.03 }, { type: 'noise', at: 0, dur: 0.5, vol: 0.05, bp: 2000, q: 1 }]);
  S.defineSfx('meow', [{ type: 'triangle', f0: 900, f1: 1400, at: 0, dur: 0.1, vol: 0.05 }, { type: 'triangle', f0: 1400, f1: 800, at: 0.1, dur: 0.16, vol: 0.05 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, bolt: null, forks: [], parts: [], dark: [], flash: 0, startT: 0, strike: 0, cats: [], demoOver: false }; }
  function level(G, w, n) {
    const L = LV[n - 1]; w.L = L; G.goal = L.goal; G.limit = 52; w.startT = 0; w.forks = []; w.parts = []; w.flash = 0; w.strike = 0; w.res = null;
    w.town = town(L); w.dark = w.town.map(() => false); w.rods = w.town.filter((b) => b.rodX !== undefined).map((b) => ({ x: b.rodX, tip: b.rodTip, base: b.rodBase, b, glow: 0, ship: null }));
    w.ships = []; for (let i = 0; i < (L.ships || 0); i++) { const s = { x: 190 + i * 50, dir: i ? -1 : 1, v: 22 + i * 8, w: 54 }; w.ships.push(s); w.rods.push({ x: s.x, tip: GROUND - 20 - 74, base: GROUND - 20, b: null, glow: 0, ship: s }); }
    w.cats = w.town.filter((b) => b.roof === 'gable' && b.rodX === undefined).slice(0, 3).map((b, i) => ({ b, x: b.x + b.w * (i % 2 ? 0.28 : 0.7), scared: 0, gone: false }));
    newStrike(G, w); G.repaint();
  }
  function newStrike(G, w) {      // the cloud charges over a new place; rain clouds and gusts are laid out afresh
    const L = w.L; w.strike += 1; const x0 = G.rnd(70, 290);
    w.bolt = { x: x0, y: TOP, d: G.rand() < 0.5 ? -1 : 1, st: 'charge', t: 0, pts: [{ x: x0, y: TOP }], acc: 0, v: L.speed, lastD: 0 };
    w.rain = []; for (let i = 0; i < L.clouds; i++) { let c, tries = 0; do { c = { x: G.rnd(40, 320), y: G.rnd(TOP + 160, GROUND - 330), r: G.rnd(26, 40) }; tries++; } while (tries < 20 && (w.rain.some((q) => Math.hypot(q.x - c.x, q.y - c.y) < q.r + c.r + 50) || Math.abs(c.x - x0) < 40 && c.y < TOP + 240)); w.rain.push(c); }
    w.gusts = []; for (let i = 0; i < L.gusts; i++) w.gusts.push({ y: TOP + 140 + i * ((GROUND - 400 - TOP) / Math.max(1, L.gusts)) + G.rnd(0, 40), h: 70, v: (G.rand() < 0.5 ? -1 : 1) * G.rnd(55, 85) });
    w.res = null;
  }
  function update(G, w, dt) {
    const L = w.L, b = w.bolt, I = G.in; w.t += dt; w.startT += dt; if (!b) return;
    w.flash = Math.max(0, w.flash - dt * 3); stepBits(G, w, dt);
    for (const s of w.ships) { s.x += s.dir * s.v * dt; if (s.x > 250) s.dir = -1; if (s.x < 182) s.dir = 1; } for (const r of w.rods) { if (r.ship) r.x = r.ship.x; r.glow = Math.max(0, r.glow - dt); }
    b.t += dt;
    if (b.st === 'charge') { if (b.t === dt) G.sfx('charge'); if (b.t > 0.75) { b.st = 'fall'; b.t = 0; } return; }
    if (b.st === 'hit') { if (b.t > 1.15) newStrike(G, w); return; }
    // steering: hold or tap a side of the screen, swipe, or the arrow keys
    let want = 0; if (I.down) want = I.x < W / 2 ? -1 : 1; if (I.swipe && Math.abs(I.swipe.dx) > 24) want = Math.sign(I.swipe.dx); if (I.left) want = -1; if (I.right) want = 1;
    if (want && want !== b.d) turn(G, w, want);
    // down it goes, gusts push it aside, the screen's edges throw it back
    const gx = w.gusts.reduce((a, g) => (b.y > g.y && b.y < g.y + g.h ? a + g.v : a), 0);
    b.x += (b.d * SX * b.v + gx) * dt; b.y += SY * b.v * dt;
    for (const r of w.rods) { const dx = r.x - b.x; if (Math.abs(dx) < PULL && b.y > r.tip - 100 && b.y < r.tip + 4) { b.x += dx * Math.min(1, dt * 7 * (1 - Math.abs(dx) / PULL * 0.5)); b.pulled = r; } }      // a rod pulls the bolt in, as rods do
    if (b.x < 8) { b.x = 8; turn(G, w, 1); } if (b.x > W - 8) { b.x = W - 8; turn(G, w, -1); }
    b.acc += b.v * dt; if (b.acc > 9) { b.acc = 0; b.pts.push({ x: b.x + G.rnd(-2.6, 2.6), y: b.y }); }
    for (const r of w.rods) { const dd = Math.abs(r.x - b.x); if (dd < 60 && b.y > r.tip - 120) r.glow = Math.max(r.glow, 0.3 * (1 - dd / 60)); }
    // what it meets: a rain cloud, a rod, a roof, a tree, the water, the street
    for (const c of w.rain) if (Math.hypot(b.x - c.x, b.y - c.y) < c.r) return land(G, w, 'cloud', null);
    for (const r of w.rods) if (b.y >= r.tip && b.y <= r.base + 2 && Math.abs(b.x - r.x) < HIT) return land(G, w, 'rod', r);
    for (const q of w.ships) if (b.y >= GROUND - 22 && Math.abs(b.x - q.x) < q.w / 2) return land(G, w, 'ship', null);
    for (const q of w.town) if (b.x >= q.x && b.x < q.x + q.w && b.y >= roofY(q, b.x)) return land(G, w, q.roof === 'tree' ? 'tree' : q.roof === 'water' ? 'water' : 'house', q);
    if (b.y >= GROUND) return land(G, w, 'street', null);
  }
  function turn(G, w, d) { const b = w.bolt; if (b.d === d) return; b.pts.push({ x: b.x, y: b.y });
    const f = { pts: [{ x: b.x, y: b.y }], life: 0.5 + G.rand() * 0.3, t: 0 }; let fx = b.x, fy = b.y; const n = 4 + Math.floor(G.rand() * 4);      // the old way goes on a little, a fork that dies
    for (let i = 0; i < n; i++) { fx += b.d * SX * 10 + G.rnd(-4, 4); fy += SY * 10 + G.rnd(-2, 3); f.pts.push({ x: fx, y: fy }); } w.forks.push(f); b.d = d; if (G.mode === 'play' && w.t - (b.lastF || 0) > 0.09) { G.sfx('fork'); b.lastF = w.t; } }
  function land(G, w, what, q) {
    const b = w.bolt, L = w.L; b.st = 'hit'; b.t = 0; b.pts.push({ x: b.x, y: b.y }); w.flash = 1; w.res = { what, x: b.x, y: b.y, t: 0 }; const play = G.mode === 'play';
    for (let i = 0; i < 26; i++) { const a = G.rnd(0, TAU), v = G.rnd(40, 200); w.parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: G.rnd(0.4, 0.8), c: what === 'rod' ? G.pick(['#fff4a0', '#ffd23a', '#ffffff']) : G.pick(['#e8f4ff', '#a8d8ff', '#ffffff']), g: 300 }); }
    for (const c of w.cats) if (!c.gone && Math.abs(c.x - b.x) < 70) { c.scared = 1; if (play) G.sfx('meow'); }
    if (what === 'cloud') { G.sfx('fizzle'); w.flash = 0.3; if (play) G.callout('FIZZLE', 'red'); }
    else G.sfx('thunder');
    if (what === 'rod') { q.glow = 1.6; G.sfx('ground'); G.shake(3, 0.25); const bull = Math.abs(b.x - q.x) < 3; if (play) { G.add(bull ? 150 : 100, q.x, q.tip - 20); G.callout(bull ? 'BULLSEYE!' : 'GROUNDED!', bull ? 'gold' : 'green'); G.gain(1); } }
    else if (what === 'house') { w.dark[q.i] = true; G.sfx('blackout'); G.shake(5, 0.3); if (play) G.hurt('BLACKOUT!'); else w.demoOver = true; }
    else if (what === 'tree') { for (let i = 0; i < 10; i++) w.parts.push({ x: b.x + G.rnd(-8, 8), y: b.y, vx: G.rnd(-10, 10), vy: G.rnd(-40, -20), life: 1.6, c: '#8a8a9a', g: -6 }); if (play) G.callout('ZAP!', 'gold'); }
    else if (what === 'water' || what === 'ship') { for (let i = 0; i < 12; i++) w.parts.push({ x: b.x, y: GROUND, vx: G.rnd(-50, 50), vy: G.rnd(-140, -40), life: 0.7, c: '#8ac8f0', g: 400 }); if (play) G.callout('SPLASH', 'gold'); }
    else if (play) G.callout('MISSED', 'gold');
    if (!play && w.strike > 6) w.demoOver = true;
  }
  function stepBits(G, w, dt) {
    for (const p of w.parts) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    for (const f of w.forks) f.t += dt; w.forks = w.forks.filter((f) => f.t < f.life);
    for (const c of w.cats) if (c.scared > 0) { c.scared += dt; if (c.scared > 1.4) c.gone = true; } if (w.res) w.res.t += dt;
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.bolt) return; w.t += dt; w.flash = Math.max(0, w.flash - dt * 3); stepBits(G, w, dt); if (w.bolt) w.bolt.t += dt; }

  // ---------- drawing: the still town ----------
  function building(b, g, q, id, lit) {
    const X = (v) => g.X(v), Y = (v) => g.Y(v), s = g.K, roof = ROOFC[q.c % ROOFC.length], wall = WALLC[q.c % WALLC.length];
    if (q.roof === 'tree') { const n = Math.max(1, Math.round(q.w / 26)); for (let j = 0; j < n; j++) { const tx = q.x + (j + 0.5) * q.w / n; g.rect(tx - 2, GROUND - 26, 4, 26, '#4a3424', 2, id); g.ell(tx, GROUND - 40, Math.min(13, q.w / n / 2 + 2), 16, '#2a5a3a', undefined, id); } b.outline(id); return; }
    if (q.roof === 'water') return;
    g.rect(q.x, q.top, q.w, q.h, wall, (px) => (px > X(q.x + q.w - 8) ? 4 : px < X(q.x + 5) ? 2 : 3), id);
    if (q.roof === 'gable') g.poly([[q.x - 3, q.top + 2], [q.cx, q.top - q.w * 0.36 - 2], [q.x + q.w + 3, q.top + 2]], roof, (px, py) => (Math.floor((g.wy(py) - q.top) / 5) % 2 ? 2 : 3) + (px > X(q.cx) ? 1 : 0), id);
    else if (q.roof === 'flat') g.rect(q.x - 2, q.top - 6, q.w + 4, 7, roof, (px, py) => (py < Y(q.top - 4) ? 4 : 2), id);
    else if (q.roof === 'dome') g.ell(q.cx, q.top, q.w / 2, q.w * 0.45, roof, (px, py, nx, ny) => (ny > 0 ? -9 : nx * 0.5 - ny * 0.7 > 0.4 ? 4 : 2), id);
    else if (q.roof === 'spire') { g.poly([[q.x - 2, q.top + 2], [q.cx - 9, q.top - 40], [q.cx, q.top - 110], [q.cx + 9, q.top - 40], [q.x + q.w + 2, q.top + 2]], roof, (px) => (px > X(q.cx) ? 3 : 2), id); g.ell(q.cx, q.top + 50, 14, 14, '#f0e8d0', 4, id, 1); g.line(q.cx, q.top + 50, q.cx, q.top + 40, 'ink', 1, 1.4, id); g.line(q.cx, q.top + 50, q.cx + 7, q.top + 50, 'ink', 1, 1.4, id); }
    else if (q.roof === 'light') { g.rect(q.cx - 12, q.top - 26, 24, 26, '#f0e050', 5, id, 1); g.poly([[q.cx - 16, q.top - 26], [q.cx, q.top - 40], [q.cx + 16, q.top - 26]], '#a8483a', 3, id); for (let y = q.top + 20; y < GROUND; y += 40) g.rect(q.x, y, q.w, 14, '#c8483a', 3, id); }
    if (q.roof === 'gable' && q.i % 2 === 0) g.rect(q.x + q.w * 0.68, q.top - q.w * 0.3, 7, 18, '#7a5a4a', 2, id);
    b.outline(id);
    // windows: warm squares in rows (drawn dark again per frame if the house is struck)
    for (let y = q.top + 14; y < GROUND - 26; y += 26) for (let x = q.x + 8; x < q.x + q.w - 12; x += 16) { const on = HD.hash(x * 3 + y, q.i) > 0.3; g.rect(x, y, 9, 12, on ? '#ffd27a' : '#3a4060', on ? 4 : 2, 0, on ? 1 : 0); }
    if (q.roof !== 'light' && q.roof !== 'spire') g.rect(q.cx - 6, GROUND - 22, 12, 22, '#5a3a2a', 2, 0);
    if (q.rodX !== undefined) rod(b, g, q.rodX, q.rodTip, q.rodBase);
  }
  function rod(b, g, x, tip, base) { g.rect(x - 1, tip, 2.4, base - tip + 2, '#2a2a34', 2, 0); g.ell(x + 0.2, tip, 3.2, 3.2, '#e8b830', (px, py, nx, ny) => (nx > 0.1 && ny < 0 ? 5 : 3), 0); }
  function paint(G, w, b, g, s) {
    const L = w.L; if (!L) return;
    // the street, wet and shining; the harbour water
    g.rect(0, GROUND, W, WH - GROUND, '#3a3a4a', (px, py) => (Math.floor(g.wx(px) / 22) % 2 && g.wy(py) < GROUND + 4 ? 3 : g.wy(py) < GROUND + 2 ? 4 : 2), 0);
    for (const q of w.town) if (q.roof === 'water') g.rect(q.x, GROUND - 2, q.w, WH - GROUND + 2, '#2a4a7a', (px, py) => { const yy = g.wy(py) - GROUND, xx = g.wx(px); return yy < 2 ? 4 : (Math.abs((xx * 0.8 + yy * 3) % 40) < 4 ? 3 : 2); }, 0);
    w.town.forEach((q, i) => building(b, g, q, 100 + i, true));
    // the storm cloud across the top, lit from inside at its belly
    for (let i = 0; i < 16; i++) { const cx = (i / 15) * W, cy = 52 + HD.hash(i, 3) * 40, r = 40 + HD.hash(i, 4) * 26; g.ell(cx, cy, r, r * 0.7, '#3a4468', (px, py, nx, ny) => (ny > 0.5 ? 4 : ny > 0.1 ? 3 : 2), 0); }
    g.rect(0, 0, W, 40, '#2a3050', 2, 0);
  }
  // ---------- the far layer: the storm sky, rolling clouds, a far town ----------
  const SKYK = [[0, '#14143a'], [0.5, '#2a2458'], [0.85, '#4a3a70'], [1, '#6a4a7a']];
  const mix = (a, b, u) => { const A = HD.HEX(a), C = HD.HEX(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  { const SK = []; for (let i = 0; i < 24; i++) { const u = i / 23; let j = 0; while (j < SKYK.length - 2 && u > SKYK[j + 1][0]) j++; SK.push(mix(SKYK[j][1], SKYK[j + 1][1], (u - SKYK[j][0]) / (SKYK[j + 1][0] - SKYK[j][0]))); } for (let r = 0; r < 4; r++) HD.addRamp('lrsky' + r, SK.slice(r * 6, r * 6 + 6)); }
  const HOUR = HD.hourKeys(0.15, 'night');
  function far(G, w, b, cam) {
    const t = w.t, sh = (cam.y - 600) * 0.3;
    for (let y = 0; y < H; y++) { const i = clamp(Math.round(((y + cam.y - 320) / WH) * 23), 0, 23); b.rect(0, y, W, 1, 'lrsky' + Math.floor(i / 6), i % 6, 0, 1); }
    for (let k = 0; k < 9; k++) { const cx = ((k * 83 + t * (6 + k % 3 * 3)) % 460) - 50, cy = 120 + k * 60 - sh * 0.6; b.ell(cx, cy, 60, 22, '#3a3a64', (px, py, nx, ny) => (ny < -0.3 ? 3 : 2), 0); }
    const fy = 980 - cam.y + 320; for (let x = 0; x < W; x++) { const k = Math.floor((x + 13) / 17), h = 50 + HD.hash(k, 6) * 70; b.rect(x, Math.round(fy - h), 1, H, '#26284a', 2, 0); if (HD.hash(k * 7 + Math.floor((fy - h) / 9), 2) > 0.8 && x % 17 > 5 && x % 17 < 9) b.rect(x, Math.round(fy - h + 14), 1, 4, '#ffd27a', 4, 0, 1); }
  }
  // ---------- what moves ----------
  function boltLine(NB, g, pts, k, core, alpha) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i]; NB.line(g.X(a.x), g.Y(a.y), g.X(c.x), g.Y(c.y), '#9ad8ff', 4, Math.max(1, Math.round((core + 2) * k)), 0, 1); }
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i]; NB.line(g.X(a.x), g.Y(a.y), g.X(c.x), g.Y(c.y), 'white', 5, Math.max(1, Math.round(core * k)), 0, 1); } }
  function draw(G, w, g, NB) {
    const L = w.L, b = w.bolt; if (!b) return; const k = g.K, t = w.t; G.mood.night = 1; G.mood.hour = HOUR; G.mood.warmLut = 'normal'; G.mood.flash = w.flash;
    // struck houses: their windows go dark
    w.town.forEach((q, i) => { if (!w.dark[i]) return; for (let y = q.top + 14; y < GROUND - 26; y += 26) for (let x = q.x + 8; x < q.x + q.w - 12; x += 16) g.rect(x, y, 9, 12, '#262a40', 1, 0); });
    // rods glow as the bolt comes near; ships sail
    for (const s of w.ships) { const X = s.x, id = G.id(); g.poly([[X - s.w / 2, GROUND - 22], [X + s.w / 2, GROUND - 22], [X + s.w / 2 - 10, GROUND + 2], [X - s.w / 2 + 8, GROUND + 2]], '#8a4a3a', (px) => (px > g.X(X + 10) ? 3 : 2), id); g.rect(X - 1, GROUND - 96, 2.4, 76, '#5a4a3a', 2, id); g.poly([[X + 2, GROUND - 90], [X + 26, GROUND - 40], [X + 2, GROUND - 40]], '#e8e0d0', 3, id); NB.outline(id); rod(NB, g, X, GROUND - 94, GROUND - 22); }
    for (const r of w.rods) if (r.glow > 0) { const X = g.X(r.x), Y = g.Y(r.tip); NB.ell(X, Y, (3 + r.glow * 4) * k, (3 + r.glow * 4) * k, '#fff4a0', 5, 0, 1); if (r.glow > 0.8 && Math.sin(t * 50) > 0) for (let j = 0; j < 3; j++) NB.line(X, Y, X + Math.cos(j * 2.1 + t * 9) * 12 * k, Y + Math.sin(j * 2.1 + t * 9) * 12 * k, 'white', 5, 1, 0, 1); }
    // cats on the roofs
    for (const c of w.cats) { if (c.gone) continue; const q = c.b, y = roofY(q, c.x) - (c.scared > 0 ? Math.sin(c.scared * 9) * 10 + c.scared * 20 : 0), X = g.X(c.x + c.scared * 60 * (c.x > q.cx ? 1 : -1)), Y = g.Y(y), id = G.id(), up = c.scared > 0;
      NB.ell(X, Y - 4 * k, 6 * k, (up ? 5 : 3.4) * k, '#2a2a3a', 2, id); NB.ell(X + 5 * k, Y - 8 * k, 3.4 * k, 3 * k, '#2a2a3a', 2, id); NB.poly([[X + 3 * k, Y - 10 * k], [X + 4 * k, Y - 14 * k], [X + 6 * k, Y - 10 * k]], '#2a2a3a', 2, id); NB.poly([[X + 6 * k, Y - 10 * k], [X + 8 * k, Y - 14 * k], [X + 8.4 * k, Y - 9 * k]], '#2a2a3a', 2, id);
      HD.tube(NB, X - 5 * k, Y - 4 * k, X - 9 * k, Y - (up ? 14 : 6) * k, (up ? 1.8 : 1) * k, (up ? 1.6 : 0.8) * k, '#2a2a3a', 2, id); NB.outline(id); NB.rect(Math.round(X + 4 * k), Math.round(Y - 9 * k), Math.max(1, Math.round(k)), Math.max(1, Math.round(k)), up ? '#ffe86a' : '#8ae05a', 5, 0, 1); NB.rect(Math.round(X + 6.5 * k), Math.round(Y - 9 * k), Math.max(1, Math.round(k)), Math.max(1, Math.round(k)), up ? '#ffe86a' : '#8ae05a', 5, 0, 1); }
    // rain clouds and gusts
    for (const c of w.rain) { const id = G.id(); for (let j = 0; j < 5; j++) NB.ell(g.X(c.x + (j - 2) * c.r * 0.42), g.Y(c.y + (j % 2 ? -c.r * 0.2 : c.r * 0.1)), c.r * 0.6 * k, c.r * 0.55 * k, '#5a5e70', (px, py, nx, ny) => (ny < -0.3 ? 4 : 2), id); NB.outline(id);
      for (let j = 0; j < 6; j++) { const x = c.x - c.r * 0.6 + j * c.r * 0.24, y = c.y + c.r * 0.5 + ((t * 120 + j * 13) % 40); NB.rect(Math.round(g.X(x)), Math.round(g.Y(y)), Math.max(1, Math.round(k)), Math.max(2, Math.round(4 * k)), '#9ab8e0', 4, 0, 1); } }
    for (const q of w.gusts) for (let j = 0; j < 9; j++) { const x = ((j * 47 + t * q.v * 1.4) % 400 + 400) % 400 - 20, y = q.y + 8 + (j * 23) % (q.h - 16); NB.line(g.X(x), g.Y(y), g.X(x - Math.sign(q.v) * 26), g.Y(y), '#c8d8f0', 4, 1, 0, 1); }
    // rain
    for (let i = 0; i < 70; i++) { const x = (HD.hash(i, 1) * 400 + t * 60) % 380 - 10, y = ((HD.hash(i, 2) * 700 + t * 520) % 700) + g.wy(0) - 30; NB.line(g.X(x), g.Y(y), g.X(x - 3), g.Y(y + 12), '#7a90c0', 3, 1, 0, 1); }
    // the bolt: forks first, then the main line, its light on the town
    for (const f of w.forks) boltLine(NB, g, f.pts, k * (1 - f.t / f.life) * 0.9, 1, 1);
    if (b.st === 'fall' || (b.st === 'hit' && b.t < 0.45)) { const pts = b.pts.concat([{ x: b.x, y: b.y }]); boltLine(NB, g, pts, k, b.st === 'hit' ? 3 : 2, 1); for (let i = pts.length - 1; i >= 0 && i > pts.length - 12; i -= 3) NB.light(g.X(pts[i].x), g.Y(pts[i].y), 70 * k, 1.6);
      NB.ell(g.X(b.x), g.Y(b.y), 5 * k, 5 * k, 'white', 5, 0, 1); }
    if (b.st === 'charge') { const X = g.X(b.x), Y = g.Y(TOP - 30), q = Math.min(1, b.t / 0.6); NB.ell(X, Y, (16 + q * 10) * k, (10 + q * 6) * k, '#c8e8ff', 4, 0, 1); NB.light(X, Y, 90 * k, 1.4 * q);
      [-1, 1].forEach((sd) => { const ex = X + sd * 7 * k; NB.ell(ex, Y, 3.6 * k, 3 * k, 'white', 5, 0, 1); NB.ell(ex + b.d * 1.2 * k, Y + 0.8 * k, 1.6 * k, 1.6 * k, '#2a8ad8', 4, 0, 1); NB.line(ex - 3.6 * k, Y - (4.4 - sd * 1.4 * q) * k, ex + 3.6 * k, Y - (4.4 + sd * 1.4 * q) * k, '#1a2a5a', 2, Math.max(1, Math.round(k)), 0, 1); }); }
    for (const p of w.parts) NB.rect(Math.round(g.X(p.x)), Math.round(g.Y(p.y)), Math.max(1, Math.round(1.6 * k)), Math.max(1, Math.round(1.6 * k)), p.c, 5, 0, 1);
    if (w.res && w.res.t < 0.35 && w.res.what !== 'cloud') { const u = w.res.t / 0.35, r = (8 + u * 60) * k; NB.ell(g.X(w.res.x), g.Y(w.res.y), r, r * 0.6, w.res.what === 'rod' ? '#fff4a0' : w.res.what === 'house' ? '#ff8a6a' : '#e8f4ff', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.86 ? (u < 0.5 ? 5 : 4) : -9), 0, 1); }
    if (G.mode === 'title') title(G, w, NB);
  }

  // ---------- the start picture ----------
  const CL = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 586]);
  function title(G, w, NB) {
    HD.big(NB, 'LIGHTNING', 180, 24, 40, '#e8f4ff'); HD.big(NB, 'RUN', 180, 66, 56, '#ffe86a');
    const sv = G.save; CL.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, bob = Math.sin(w.t * 1.8 + i) * 1.5;
      [[-14, 0, 14], [0, -6, 17], [14, 0, 13]].forEach(([dx, dy, r]) => NB.ell(x + dx, y + dy + bob, r, r * 0.8, open ? '#6a7aa8' : '#4a4a5a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), id)); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 8 + bob, 3, open ? '#ffe86a' : '#7a7488', 5, open ? 1 : 0); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 20 + bob, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CL[i]; if (Math.abs(x - cx) < 30 && Math.abs(y - cy) < 28) return i + 1; } return 0; }

  // ---------- the interface ----------
  function hud(G, w, ui) {
    ui.box(0, 0, W, 22, 'rgba(14, 14, 40, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives; ui.px(10 + i * 14, 6, 10, 12, on ? '#ffd27a' : '#262a40'); ui.px(14 + i * 14, 6, 1, 12, '#3a3050'); ui.px(10 + i * 14, 11, 10, 1, '#3a3050'); }
    for (let i = 0; i < G.goal; i++) { const on = i < G.got; ui.px(206 + i * 15, 7, 9, 9, on ? '#ffe86a' : '#5a5470'); if (on) ui.px(208 + i * 15, 8, 3, 3, '#ffffff'); }
    ui.text(String(Math.max(0, Math.ceil(G.limit - G.rt))), 352, 8, G.limit - G.rt < 12 ? '#ff6a5a' : '#c8d8ff', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 150, 220, 36, 'rgba(14, 14, 40, 0.86)', '#ffe86a'); ui.text('STORM ' + G.level, 180, 157, '#ffe86a'); ui.text(w.L.name, 180, 171, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 9) { ui.box(60, 240, 240, 30, 'rgba(14, 14, 40, 0.72)'); ui.text('TAP LEFT OR RIGHT TO FORK', 180, 244, '#ffffff'); ui.text('HIT THE RODS, NOT THE HOUSES', 180, 257, '#ffe86a'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 104, 'rgba(14, 14, 40, 0.88)', '#ffe86a'); ui.text('STORM ' + G.level + ' GROUNDED', 180, 242, '#ffe86a'); ui.big(w.L.name, 180, 256, 18, '#e8f4ff', '#6a9ad8');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#e8e8ff'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 470, 300, 124, 'rgba(14, 14, 40, 0.88)', '#ffe86a');
    if (G.won) { ui.big('THE STORM', 180, 482, 22, '#e8f4ff', '#6a9ad8'); ui.big('IS OVER', 180, 508, 22, '#fff4a8', '#ffb31a'); } else { ui.big('THE TOWN', 180, 482, 22, '#ffc0b4', '#ec5550'); ui.big('IS DARK', 180, 508, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 544, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 568, '#ffffff'); }

  // ---------- the planner: pick a rod it can reach, aim for where it will be, steer round rain clouds, mind the gusts ----------
  function aim(o, st) {
    const L = o.L, ty = (r) => (r.tip - st.y) / (SY * L.speed); let best = null;
    for (const r of o.rods) { if (r.tip < st.y + 4) continue; const t = ty(r), rx = r.ship ? clamp(r.x + r.ship.dir * r.ship.v * t, 182, 250) : r.x, drift = o.gusts.reduce((a, gq) => a + (gq.y + gq.h > st.y ? gq.v * Math.min(gq.h, Math.max(0, gq.y + gq.h - Math.max(st.y, gq.y))) / (SY * L.speed) : 0), 0), need = rx - drift;
      const reach = SX * L.speed * t - Math.abs(need - st.x); if (reach < -4) continue; const v = reach - t * 20; if (!best || v > best.v) best = { v, x: need, y: r.tip, r }; }
    return best;
  }
  function steer(o, st, err) {
    const L = o.L, tg = aim(o, st); let want = st.d;
    if (tg) { const tx = tg.x + err; if (st.x < tx - 3) want = 1; else if (st.x > tx + 3) want = -1; }
    else { const safe = o.town.filter((q) => q.roof === 'tree' || q.roof === 'water'); if (safe.length) { const q = safe.reduce((a, c) => (Math.abs(c.cx - st.x) < Math.abs(a.cx - st.x) ? c : a)); want = st.x < q.cx ? 1 : -1; } }
    const hits = (d) => o.rain.some((c) => { for (let s = 6; s < 150; s += 6) { const x = st.x + d * SX * s, y = st.y + SY * s; if (Math.hypot(x - c.x, y - c.y) < c.r + 10) return true; } return false; });
    if (hits(want) && !hits(-want)) want = -want;
    return want;
  }
  const HIST = [];
  function observe(G, w) { const b = w.bolt; if (!b) return {}; const st = { x: b.x, y: b.y, d: b.d, st: b.st }; HIST.push(st); if (HIST.length > 90) HIST.shift();
    return Object.assign({ L: w.L, rods: w.rods.map((r) => ({ x: r.x, tip: r.tip, ship: r.ship ? { dir: r.ship.dir, v: r.ship.v } : null })), rain: w.rain, gusts: w.gusts, town: w.town, seed: S.seed || 1, late: (n) => HIST[Math.max(0, HIST.length - 1 - n)] }, st); }
  function intended(o, f) { if (f === 0) HIST.length = 0; if (!o.L || o.st !== 'fall') return { down: false }; const want = steer(o, o, 0); return want !== o.d ? { down: true, x: want < 0 ? 60 : 300, y: 420 } : { down: false }; }
  // a person: sees the bolt late and guesses part of the way on, and aims a little off
  function person(delay, err) { return (o, f) => { if (f === 0) HIST.length = 0; if (!o.L || o.st !== 'fall') return { down: false }; const st = o.late(Math.round(delay * 60)) || o; if (st.st !== 'fall') return { down: false };
    const e = Math.sin(f * 0.05 + o.seed * 1.7 + delay * 5) * err, gx = st.x + st.d * SX * o.L.speed * delay * 0.6, gy = st.y + SY * o.L.speed * delay * 0.6, want = steer(o, Object.assign({}, st, { x: gx, y: gy, d: o.d }), e); return want !== o.d ? { down: true, x: want < 0 ? 60 : 300, y: 420 } : { down: false }; }; }

  window.Stage.run({
    slug: 'lightning-run', quickRetry: true, freshRuns: true, title: 'Lightning Run', world: { W, H: WH }, scales: [0.58, 0.8, 1], night: true, lives: 3, vig: true,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#ffe86a', text: '#ffe86a', panel: 'rgba(14, 14, 40, 0.86)' }, timeMsg: 'STORM OVER!',
    setup, level, update, idle, draw, far, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 40, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const b = w.bolt; if (!b) return { x: W / 2, y: 320, k: 1 }; const y = b.st === 'charge' ? TOP + 200 : b.st === 'hit' ? Math.max(b.y - 120, 700) : b.y + 130; return { x: W / 2, y, k: 1 }; },
    establish: (G, w) => ({ x: W / 2, y: G.mode === 'end' ? 760 : 560, k: 0.58 }),
    hint: { type: 'tap', x: 300, y: 420 },
    observe, intended, policies: { person25: person(0.25, 4), person40: person(0.4, 6), person60: person(0.6, 9) },
  });
})();
