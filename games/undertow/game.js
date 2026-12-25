// Undertow (Thomas's own idea, 23 Dec 2026; the fourteenth game on the Invented Worlds page): you are a single kraken tentacle.
// Hold and drag to whip it up out of the sea; the whole arm is above the water, at its full length, for everyone to see.
// Pluck the crew off the decks to grow longer; circle a mast to coil it (every coil uses up arm) and let go to pull the ship under.
// The fleet sails past once: what you do not pull under gets away. A harpooner aims as low on the arm as he can reach, and
// everything past the cut is gone: length is both your power and your exposure. Let go and the arm slides back under, where no
// harpoon reaches; a long arm takes longer. Card: games/undertow/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, SEA = 400, EX = 180, EY = SEA, DECK = SEA - 22, N = 18;
  const L0 = 150, LMAX = 420, GROW = 10, ROOT = 80, HEAL = 15, TIPV = 800, WHIP = 1000, RETRACT = 700, WRAP = 30, LIFT = 1500, OFF = 110, CR = 26, ZONE = 75, MID = 16, CHAIN = 1.5, LOCK = 0.25, SURE = 0.15, JAB = 9, RUNV = 20;
  // a rowing boat (no mast), a sloop, a brig, a galleon: deck crew, a lookout in the crow's nest, and how many coils the mast takes
  const TYPES = [{ w: 44, mast: 0, crew: 2, nest: 0, coils: 0, pts: 0, v: 34 }, { w: 84, mast: 80, crew: 3, nest: 0, coils: 1, pts: 200, v: 28 }, { w: 112, mast: 120, crew: 4, nest: 1, coils: 2, pts: 400, v: 25 }, { w: 144, mast: 160, crew: 6, nest: 1, coils: 3, pts: 700, v: 22 }];

  // ---------- the five tides: each adds one thing. fleet: the ships that sail past, once; quota: how many must go under; h: harpooners on deck and in the
  // nest of a sloop, a brig, a galleon; aim, rng, cool: a deck harpooner's aiming time, throw and wait for a new harpoon; faim, frng, fcool: the lookout's ----------
  const LV = [
    { name: 'FIRST SAILS', fleet: [1, 1, 1], quota: 1, gap: 9, sp: 1.1, h: [[0, 0], [0, 0], [0, 0]], aim: 1.2, rng: 100, cool: [3.2, 4.4], hv: 400, faim: 1.4, frng: 300, fcool: [5, 6.5] },
    { name: 'HARPOONS', fleet: [1, 1, 2], quota: 2, gap: 9, sp: 1.2, h: [[1, 0], [1, 0], [0, 0]], aim: 1.1, rng: 100, cool: [3.2, 4.4], hv: 400, faim: 1.4, frng: 300, fcool: [5, 6.5] },
    { name: 'THE BRIGS', fleet: [2, 1, 2], quota: 2, gap: 6, sp: 1.45, h: [[1, 0], [2, 0], [0, 0]], aim: 0.85, rng: 100, cool: [3.0, 4.0], hv: 420, faim: 1.4, frng: 300, fcool: [5, 6.5] },
    { name: 'THE GALLEON', fleet: [2, 2, 3], quota: 2, gap: 8, sp: 1.45, h: [[1, 0], [2, 0], [2, 1]], aim: 0.85, rng: 100, cool: [2.8, 3.8], hv: 440, faim: 1.3, frng: 300, fcool: [4.5, 6] },
    { name: 'THE WHOLE FLEET', fleet: [2, 3, 2, 3], quota: 3, gap: 7, sp: 1.5, h: [[1, 0], [2, 1], [3, 1]], aim: 0.8, rng: 100, cool: [2.6, 3.6], hv: 460, faim: 1.1, frng: 300, fcool: [4, 5.5] },
  ];
  const aimOf = (L, c) => (c.nest ? L.faim : L.aim), rngOf = (L, c) => (c.nest ? L.frng : L.rng);
  const sinkY = (s) => s.sink * s.sink * 170;
  const cpOf = (s) => [s.x, DECK - TYPES[s.type].mast * 0.5 + sinkY(s)];
  const dkOf = (s) => (s.type ? DECK : SEA - 9);
  const ratPos = (s, c) => (c.nest ? [s.x, DECK - TYPES[s.type].mast - 6 + sinkY(s)] : [s.x + c.dx, dkOf(s) - 7 + sinkY(s)]);
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [Math.hypot(px - ax - dx * u, py - ay - dy * u), u]; };

  // ---------- sounds (all above 300 Hz, for a phone speaker). The warning gets louder as the danger grows: a harpooner takes aim (aim, or the ship's bell the
  // first time), his aim is fixed (tick), he throws (throw); only the cut is louder ----------
  S.defineSfx('pluck', [{ type: 'triangle', f0: 660, f1: 1320, at: 0, dur: 0.08, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.05, vol: 0.05, bp: 2200, q: 1 }]);
  S.defineSfx('throw', [{ type: 'noise', at: 0, dur: 0.14, vol: 0.13, bp: 3000, q: 1.2 }, { type: 'triangle', f0: 2300, f1: 1300, at: 0, dur: 0.14, vol: 0.09 }]);
  S.defineSfx('cut', [{ type: 'noise', at: 0, dur: 0.14, vol: 0.16, bp: 2600, q: 0.8 }, { type: 'square', f0: 1100, f1: 400, at: 0, dur: 0.2, vol: 0.07 }]);
  S.defineSfx('coil', [{ type: 'sawtooth', f0: 380, f1: 520, at: 0, dur: 0.12, vol: 0.08 }]);
  S.defineSfx('grip', [{ type: 'square', f0: 440, f1: 660, at: 0, dur: 0.1, vol: 0.07 }, { type: 'square', f0: 660, f1: 880, at: 0.1, dur: 0.12, vol: 0.07 }]);
  S.defineSfx('sink', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.14, bp: 700, q: 0.6 }, { type: 'triangle', f0: 880, f1: 440, at: 0, dur: 0.5, vol: 0.06 }, { type: 'triangle', f0: 1568, f1: 2093, at: 0.5, dur: 0.16, vol: 0.06 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 1760, f1: 1760, at: 0, dur: 0.1, vol: 0.075 }, { type: 'triangle', f0: 1760, f1: 1760, at: 0.16, dur: 0.1, vol: 0.075 }]);
  S.defineSfx('aim', [{ type: 'triangle', f0: 1047, f1: 1397, at: 0, dur: 0.07, vol: 0.075 }]);
  S.defineSfx('tick', [{ type: 'square', f0: 1480, f1: 1480, at: 0, dur: 0.05, vol: 0.08 }, { type: 'square', f0: 1976, f1: 1976, at: 0.07, dur: 0.06, vol: 0.08 }]);
  S.defineSfx('gulp', [{ type: 'sine', f0: 520, f1: 330, at: 0, dur: 0.09, vol: 0.07 }]);
  S.defineSfx('jab', [{ type: 'square', f0: 900, f1: 500, at: 0, dur: 0.08, vol: 0.07 }]);
  S.defineSfx('ready', [{ type: 'triangle', f0: 880, f1: 1175, at: 0, dur: 0.08, vol: 0.06 }]);
  S.defineSfx('away', [{ type: 'triangle', f0: 587, f1: 440, at: 0, dur: 0.16, vol: 0.07 }, { type: 'triangle', f0: 440, f1: 330, at: 0.16, dur: 0.22, vol: 0.07 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.08, bp: 1400, q: 0.8 }]);

  const sfx = (G, n, p) => { if (!G.demo) G.sfx(n, p); };      // the start screen plays by itself without a sound
  const HINT = { type: 'drag', x: 180, y: 530, x2: 82, y2: SEA - 16 + OFF };
  // ---------- the world ----------
  function chain0(w) { w.cx = new Float64Array(N + 1).fill(EX); w.cy = new Float64Array(N + 1).fill(EY); w.ox = new Float64Array(N + 1).fill(EX); w.oy = new Float64Array(N + 1).fill(EY); w.tcx = EX; w.tcy = EY - 1; }
  function setup(G) { const w = { t: 0, len: L0, out: 0, used: 0, ships: [], harps: [], bits: [], parts: [], queue: [], spawnT: 0, boatT: 5, side: 1, ids: 1, coil: { id: -1, mx: 0, my: 0, la: null, lb: null, sa: 0, sb: 0, turns: 0, away: 0, held: 0 }, grip: -1, cuts: 0, sunk: 0, away: 0, over: false, demoOver: false, joy: 0, grace: 0, stun: 0, short: false, sayT: 0, pts: 0, chain: 0, chainT: 0, gulps: [], log: [], suck: 1, st: { thr: 0, lost: 0, plucks: 0, roots: 0, jabs: 0, best: 0 } }; chain0(w); return w; }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; G.goal = 1; G.limit = 900; w.len = L0; w.out = 0; w.used = 0; chain0(w); w.ships = []; w.harps = []; w.bits = []; w.parts = []; w.queue = L.fleet.slice(); w.side = G.rnd(0, 1) < 0.5 ? 1 : -1;
    if (n > 1 && G.rnd(0, 1) < 0.5) { const i = Math.floor(G.rnd(0, w.queue.length - 1)), q = w.queue[i]; w.queue[i] = w.queue[i + 1]; w.queue[i + 1] = q; }      // the fleet does not always come in the same order
    w.spawnT = 2.2; w.boatT = 0; drop(w); w.cuts = 0; w.sunk = 0; w.away = 0; w.over = false; w.demoOver = false; w.grace = 0; w.stun = 0; w.sayT = 0; w.pts = 0; w.chain = 0; w.chainT = 0; w.gulps = []; w.log = []; w.st = { thr: 0, lost: 0, plucks: 0, roots: 0, jabs: 0, best: 0 };
    w.goalT = 0.5; w.showT = 0; HINT.x2 = w.side > 0 ? 82 : 278; HINT.y2 = SEA - 16 + OFF; ship(G, w, 0, w.side > 0 ? 70 : 290); G.repaint(); }      // the hand on the first tide points at the rowing boat
  // sparks and spray. `own`: a puff that is picture only takes its numbers from its own generator, so that adding one cannot shift the game's random numbers
  // (which ships, which waits); the older puffs keep drawing from the game's, as they always did
  function puff(G, w, x, y, c, n, own) { const r = own ? (a, b) => { w.fx = (Math.imul(w.fx || 20261225, 1103515245) + 12345) >>> 0; return a + (b - a) * w.fx / 4294967296; } : G.rnd;
    for (let i = 0; i < (n || 8); i++) { const a = r(0, TAU), v = r(30, 120); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: r(0.3, 0.6), c }); } }
  function ship(G, w, type, x0) { const T = TYPES[type], L = w.L, dir = w.side; w.side = -w.side; const s = { id: w.ids++, type, dir, x: x0 !== undefined ? x0 : dir > 0 ? -T.w / 2 - 24 : W + T.w / 2 + 24, v: T.v * L.sp, crew: [], sink: 0, bob: G.rnd(0, TAU), alarm: false, hid: 0 }, hd = type > 0 ? L.h[type - 1] : [0, 0];
    for (let i = 0; i < T.crew; i++) { const u = (i + 0.5) / T.crew, dx = (u - 0.5) * (T.w - 20); s.crew.push({ id: s.id * 10 + i, dx: type > 0 && Math.abs(dx) < 7 ? dx + 9 : dx, nest: false, harp: false, alive: true, aim: 0, cool: G.rnd(0.3, 1), k: -1, wait: G.rnd(0.3, 1.1) }); }
    // deck harpooners: at the ends first. On a sloop never the one in the middle: he stands beside the mast, right under the ring of marks, and a tip that
    // followed the ring exactly ran into his harpoon about one coil in eight
    const order = type === 1 ? [T.crew - 1, 0] : [T.crew - 1, 0, Math.floor(T.crew / 2)]; if (G.rnd(0, 1) < 0.5) order.reverse(); for (let i = 0; i < hd[0]; i++) s.crew[order[i]].harp = true;
    if (T.nest) s.crew.push({ id: s.id * 10 + 9, dx: 0, nest: true, harp: hd[1] > 0, alive: true, aim: 0, cool: G.rnd(0.3, 1), k: -1 });
    w.ships.push(s); }
  const pay = (G, w, n, x, y) => { w.pts += n; G.add(n, x, y); };
  function drop(w) { w.coil = { id: -1, mx: 0, my: 0, la: null, lb: null, sa: 0, sb: 0, turns: 0, away: 0, held: 0 }; w.used = 0; w.grip = -1; }
  // a harpoon met the arm at `at` (in pixels of arm from the root): everything past the cut is gone
  function cut(G, w, at, x, y) { const play = G.mode === 'play', seg = Math.max(1, w.out - w.used) / N, i0 = Math.min(N, Math.ceil(at / seg)), lost = Math.round(w.len - at), piece = [];
    const pvx = G.rnd(-40, 40), pvy = -G.rnd(60, 110), spin = G.rnd(-2.5, 2.5), mi = (i0 + N) >> 1; for (let j = i0; j <= N; j++) piece.push({ x: w.cx[j], y: w.cy[j], vx: pvx - (w.cy[j] - w.cy[mi]) * spin, vy: pvy + (w.cx[j] - w.cx[mi]) * spin }); if (piece.length) w.bits.push({ p: piece, life: 1.4, r: 3 + 4 * Math.min(1, piece.length / 8) });
    w.cuts += 1; w.st.lost += lost; if (at < ROOT) w.st.roots += 1; drop(w); sfx(G, 'cut'); G.shake(5, 0.3); puff(G, w, x, y, '#ff6a8a', 12);
    if (at < ROOT) { w.len = Math.round(L0 + (w.len - L0) / 2); w.out = 0; chain0(w); w.stun = 1; w.grace = 2.2; if (play) G.hurt('CUT AT THE ROOT!'); return; }      // a life, and half of what the arm had grown
    // what is left keeps its shape: the eighteen links are laid along the old arm up to the cut
    const nx = [], ny = []; for (let j = 0; j <= N; j++) { const a = at * j / N / seg, i = Math.min(N - 1, Math.floor(a)), u = Math.min(1, a - i); nx.push(w.cx[i] + (w.cx[i + 1] - w.cx[i]) * u); ny.push(w.cy[i] + (w.cy[i + 1] - w.cy[i]) * u); }
    for (let j = 0; j <= N; j++) { w.cx[j] = w.ox[j] = nx[j]; w.cy[j] = w.oy[j] = ny[j]; } w.tcx = nx[N]; w.tcy = ny[N]; w.len = at; w.out = Math.min(w.out, at); w.grace = 0.7; if (play) G.float('CUT! -' + lost, clamp(x, 40, W - 40), y - 14, 'red'); }
  // the arm: eighteen links that hold their length, held up by the arm's own strength, so slack stands up as an arch
  function chain(w, dt, pin, seg) { const cx = w.cx, cy = w.cy, ox = w.ox, oy = w.oy;
    // sliding back under: every link is drawn in after the one below it, so the arm keeps its shape as it shortens
    if (!pin) { for (let i = 0; i < N; i++) { const dx = cx[i + 1] - cx[i], dy = cy[i + 1] - cy[i], d = Math.hypot(dx, dy) || 1; cx[i + 1] = cx[i] + dx / d * seg; cy[i + 1] = cy[i] + dy / d * seg; } for (let i = 1; i <= N; i++) { ox[i] = cx[i]; oy[i] = cy[i]; } return; }
    for (let i = 1; i <= N; i++) { if (pin && i === N) { ox[i] = cx[i]; oy[i] = cy[i]; continue; } const vx = (cx[i] - ox[i]) * 0.9, vy = (cy[i] - oy[i]) * 0.9; ox[i] = cx[i]; oy[i] = cy[i]; cx[i] += vx; cy[i] += vy - LIFT * dt * dt; }
    for (let it = 0; it < 16; it++) { cx[0] = EX; cy[0] = EY; if (pin) { cx[N] = w.tcx; cy[N] = w.tcy; }
      for (let i = 0; i < N; i++) { let dx = cx[i + 1] - cx[i], dy = cy[i + 1] - cy[i], d = Math.hypot(dx, dy); if (d < 1e-4) { dx = 0; dy = -1e-3; d = 1e-3; } const k = (d - seg) / d, a = i === 0 ? 0 : 0.5, b = pin && i + 1 === N ? 0 : 0.5, sum = a + b || 1;
        cx[i] += dx * k * a / sum; cy[i] += dy * k * a / sum; cx[i + 1] -= dx * k * b / sum; cy[i + 1] -= dy * k * b / sum; } }
    for (let i = 1; i <= N; i++) { cy[i] = clamp(cy[i], 28, SEA); cx[i] = clamp(cx[i], 2, W - 2); } }
  // the tide is over when the last ship has gone under or got away
  function tideEnd(G, w) { w.over = true; const L = w.L, play = G.mode === 'play'; if (!play) { w.demoOver = true; return; }
    if (w.sunk < L.quota) { if (w.pts > 0) { G.score -= w.pts; G.float('THE LOOT GOES WITH THEM -' + w.pts, 180, 300, 'red'); } G.limit = Math.max(0.01, G.rt); return; }      // too many got away: the stage takes a life and the fleet comes again
    if (w.away === 0) { G.add(200); G.float('NONE GOT AWAY +200', 180, 584, 'gold'); } const lb = Math.round(w.len - L0) * 2; if (lb > 0) { G.add(lb); G.float('ARM KEPT +' + lb, 180, 560, 'cream'); } if (w.cuts === 0) { G.add(150); G.float('NEVER CUT +150', 180, 536, 'gold'); }
    G.limit = G.rt; G.gain(1); }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; if (!L) return; const play = G.mode === 'play'; w.thumb = I.down ? [I.x, I.y] : null;
    for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    for (const b of w.bits) { b.life -= dt; for (const q of b.p) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; } } w.bits = w.bits.filter((b) => b.life > 0);
    // the first tide's hint hand goes where the nearest crew within the arm's reach is now (the rowing boat drifts; at first the hand pointed at where it had been)
    if (play && G.level === 1 && !G.hintShown) { let bx = 0, by = 0, bd = 1e9; for (const s of w.ships) for (const c of s.crew) { if (!c.alive) continue; const [rx, ry] = ratPos(s, c), d = Math.hypot(rx - EX, ry - EY); if (rx > 24 && rx < W - 24 && d < 0.96 * w.len - 4 && d < bd) { bd = d; bx = rx; by = ry; } } if (bd < 1e9) { HINT.x2 = Math.round(bx); HINT.y2 = Math.round(by) + OFF; } }
    w.joy = Math.max(0, w.joy - dt); w.grace = Math.max(0, w.grace - dt); w.stun = Math.max(0, w.stun - dt); w.sayT = Math.max(0, w.sayT - dt); w.chainT = Math.max(0, w.chainT - dt); w.showT = Math.max(0, (w.showT || 0) - dt); w.jabT = Math.max(0, (w.jabT || 0) - dt); if (w.goalT > 0 && play && (w.goalT -= dt) <= 0) G.callout(L.quota > 1 ? 'PULL ' + L.quota + ' OF ' + L.fleet.length + ' UNDER' : 'PULL A SHIP UNDER', 'gold'); for (const q of w.gulps) { q.s -= 420 * dt; if (q.s <= 0) sfx(G, 'gulp'); } w.gulps = w.gulps.filter((q) => q.s > 0); if (w.len < L0) w.len = Math.min(L0, w.len + HEAL * dt);
    // the fleet sails past, one ship after another, and a rowing boat now and then; the next ship comes sooner when the sea is empty
    const big = w.ships.filter((s) => s.type > 0).length; w.spawnT -= dt; if (!big && w.spawnT > 1.2) w.spawnT = 1.2; if (w.spawnT <= 0 && w.queue.length) { ship(G, w, w.queue.shift()); w.spawnT = L.gap; w.boatT = 2.5; }
    if (w.boatT > 0) { w.boatT -= dt; if (w.boatT <= 0) ship(G, w, 0); }
    if (!w.over && !w.queue.length && !big && w.boatT <= 0 && w.spawnT < L.gap - 0.5 && !w.ships.some((s) => s.crew.some((c) => c.alive))) tideEnd(G, w);
    let held = w.grip >= 0 ? w.ships.find((s) => s.id === w.grip) : null;
    for (const s of w.ships) { s.bob += dt * 2; if (s.bang > 0) s.bang -= dt;
      if (s.sink > 0) { s.sink += dt; if (Math.floor(s.sink * 30) !== Math.floor((s.sink - dt) * 30)) puff(G, w, s.x + G.rnd(-0.5, 0.5) * TYPES[s.type].w, SEA - 2, '#dceeff', 3); if (s.sink >= 1) { s.gone = true; const clean = !s.hid && !s.crew.some((c) => c.alive); w.sunk += 1; w.log.push(1); drop(w); held = null; w.joy = 1; puff(G, w, s.x, SEA, '#c8e8ff', 22); if (play) { pay(G, w, TYPES[s.type].pts + (clean ? 50 : 0), s.x, SEA - 40); G.callout(clean ? 'CLEAN SWEEP!' : 'PULLED UNDER!', 'gold'); } } continue; }
      if (s !== held) s.x += s.dir * s.v * dt; const hw = TYPES[s.type].w / 2 + 26; if (s.x < -hw || s.x > W + hw) { s.gone = true; if (s.type > 0) { w.away += 1; w.log.push(0); sfx(G, 'away'); if (play) G.float('GOT AWAY', clamp(s.x, 40, W - 40), SEA - 50, 'red'); } } }
    w.ships = w.ships.filter((s) => !s.gone);
    // the alarm: when the arm's tip comes near a ship, or a harpooner on its deck takes aim, its crew run for the hatch at the foot of the mast and are gone below;
    // harpooners and the lookout stay
    for (const s of w.ships) { if (s.type < 1 || s.sink > 0) continue; if (!s.alarm && w.out > 16 && Math.abs(w.cx[N] - s.x) < TYPES[s.type].w / 2 + 40 && w.cy[N] > DECK - 70) { s.alarm = true; s.bang = 0.7; sfx(G, 'bell'); }
      if (s.alarm) for (const c of s.crew) { if (!c.alive || c.harp || c.nest) continue; c.wait -= dt; if (c.wait > 0) continue; const hx = c.dx > 0 ? 9 : -9; c.run = Math.sign(hx - c.dx) || 1; c.dx += c.run * RUNV * dt; if (Math.abs(c.dx - hx) < 1.5) { c.alive = false; s.hid += 1; puff(G, w, s.x + c.dx, DECK - 4, '#c8b89a', 3, 1); } } }
    // a mast in the grip goes under when you let go (or drag down): the dive is the pull, and nothing can stop it
    if (held && !(held.sink > 0) && (!I.down || I.y - OFF > cpOf(held)[1] + 46)) { held.sink = 0.001; sfx(G, 'sink'); G.shake(4, 0.5); }
    const pulling = !!held && held.sink > 0;
    // the arm: out of the water while the thumb is down, sliding back under when it is up; the tip goes where the thumb points, as far as the arm is long
    const want = (I.down && w.stun <= 0) || !!held; if (want) w.out = Math.min(w.len, w.out + WHIP * dt); else w.out = Math.max(0, w.out - RETRACT * dt);
    let free = Math.max(0, w.out - w.used); w.short = false;
    if (held) { const [cx, cy] = cpOf(held); w.tcx = cx; w.tcy = Math.min(cy, SEA - 2); if (pulling) free = Math.min(free, Math.hypot(cx - EX, w.tcy - EY) / 0.96 + 2); }
    else if (want) { let gx = clamp(I.x, 6, W - 6), gy = clamp(I.y - OFF, 30, SEA - 3); const mv = TIPV * dt, dd = Math.hypot(gx - w.tcx, gy - w.tcy); if (dd > mv) { gx = w.tcx + (gx - w.tcx) / dd * mv; gy = w.tcy + (gy - w.tcy) / dd * mv; }
      const r = Math.hypot(gx - EX, gy - EY), R = 0.96 * free; if (r > R) { w.short = w.out >= w.len - 1 && r > R + 4; gx = EX + (gx - EX) * R / (r || 1); gy = EY + (gy - EY) * R / (r || 1); } w.tcx = gx; w.tcy = Math.min(gy, SEA - 1); }
    chain(w, dt, want, free / N); if (!want) { w.tcx = w.cx[N]; w.tcy = w.cy[N]; }
    const tipX = w.cx[N], tipY = w.cy[N], live = want && !held && w.out > 16, seg = free / N;
    // plucking: the tip on a crew member takes him, and the arm grows. A harpooner who still holds his harpoon jabs the tip instead: he can only be taken after his throw
    if (live) for (const s of w.ships) { if (s.sink > 0) continue; for (const c of s.crew) { if (!c.alive) continue; const [rx, ry] = ratPos(s, c), d = Math.hypot(rx - tipX, ry - tipY);
        if (c.harp && c.cool <= 0) { if (d < JAB && w.grace <= 0 && (free > ROOT + 20 || !(w.jabT > 0))) { if (free > ROOT + 20) { cut(G, w, free - 12, tipX, tipY); w.st.jabs += 1; } else { w.jabT = 0.5; puff(G, w, tipX, tipY, '#ffffff', 6, 1); } sfx(G, 'jab'); if (play && w.sayT <= 0) { w.sayT = 2.5; G.callout('HE HAS A HARPOON!', 'red'); } } continue; }
        if (d < 13) { c.alive = false; if (!s.alarm) { s.alarm = true; s.bang = 0.7; } w.st.plucks += 1; w.len = Math.min(LMAX, w.len + GROW); w.gulps.push({ s: free }); w.chain = w.chainT > 0 ? Math.min(6, w.chain + 1) : 1; w.chainT = CHAIN; w.st.best = Math.max(w.st.best, w.chain); sfx(G, 'pluck', 1 + (w.chain - 1) * 0.12); puff(G, w, rx, ry, '#ffe86a', 6); if (play) pay(G, w, 20 * w.chain + (c.harp ? 20 : 0), clamp(rx, 20, W - 20), ry - 14 - (w.chain % 2) * 9); } } }
    // coiling: circle the mast with the tip; every full turn is a coil, and a coil uses up arm. The thumb is forgiven a lot: the circle is measured round its own
    // middle as well as round the mast (whichever is further on counts), as long as that middle is near the mast; it may be large or small, and a moment outside it (or a thumb that lifts for an instant) does not undo it:
    // the arm comes loose at once, as it always did, but the turns already made count again if the tip is back within a fifth of a second
    if (live) { let near = null, nd = ZONE; for (const s of w.ships) { if (s.type < 1 || s.sink > 0) continue; const [cx, cy] = cpOf(s), d = Math.hypot(tipX - cx, tipY - cy); if (d < nd) { nd = d; near = s; } }
      if (near && w.coil.id !== near.id && w.coil.id >= 0 && w.coil.turns > 0 && w.ships.some((s) => s.id === w.coil.id && Math.hypot(tipX - cpOf(s)[0], tipY - cpOf(s)[1]) < ZONE)) near = w.ships.find((s) => s.id === w.coil.id);      // a coil that is begun keeps its mast
      if (!near) { if (w.coil.id >= 0) { w.used = 0; if ((w.coil.away += dt) > 0.2) { if (w.short && w.sayT <= 0 && play) { w.sayT = 2; G.callout('TOO SHORT!', 'red'); } drop(w); } } }
      else { const [cx, cy] = cpOf(near), ex = tipX - cx, ey = tipY - cy; if (w.coil.id !== near.id) { drop(w); w.coil = { id: near.id, mx: 0, my: 0, la: null, lb: null, sa: 0, sb: 0, turns: 0, away: 0, held: 0 }; }
        const c = w.coil; c.away = 0; w.used = c.turns * WRAP; const turn = (a, l) => { let d = a - l; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.abs(d) < 1.5 ? d : 0; };      // a jump of the angle is the tip crossing the middle, not a turn
        if (Math.hypot(ex, ey) > 7) { const a = Math.atan2(ey, ex); if (c.la !== null) c.sa += turn(a, c.la); c.la = a; }      // round the mast itself
        c.mx += (ex - c.mx) * Math.min(1, dt / 0.45); c.my += (ey - c.my) * Math.min(1, dt / 0.45); const ml = Math.hypot(c.mx, c.my), k = ml > MID ? MID / ml : 1, ax = ex - c.mx * k, ay = ey - c.my * k;      // and round the circle's own middle, taken no further than MID from the mast
        if (Math.hypot(ax, ay) > 6) { const a = Math.atan2(ay, ax); if (c.lb !== null) c.sb += turn(a, c.lb); c.lb = a; }
        { const t = Math.floor(Math.max(Math.abs(c.sa), Math.abs(c.sb)) / TAU);
          if (t > c.turns) { c.turns = t; w.used = t * WRAP; sfx(G, 'coil', 1 + (t - 1) * 0.16); if (t >= TYPES[near.type].coils) { w.grip = near.id; sfx(G, 'grip'); if (play) { if (G.level === 1 && w.sunk === 0) G.callout('LET GO!', 'gold'); else G.float('GOT IT!', clamp(near.x, 70, W - 70), cy - 34, 'gold'); } } } }
        if (w.short && w.grip < 0) { if ((c.held += dt) > 0.45 && w.sayT <= 0 && play) { w.sayT = 2.5; c.held = 0; G.callout('TOO SHORT!', 'red'); } } else c.held = Math.max(0, c.held - dt * 0.5); } }      // held back for most of half a second in all: a circle at the end of the arm's reach is held back half of every round
    else if (!held && w.coil.id >= 0) { w.used = 0; if ((w.coil.away += dt) > 0.2) drop(w); }      // the arm is let go at once; the turns are remembered for a moment
    // harpooners: one who has the arm within his throw takes aim at it as low down as he can reach (the line follows the arm). Once he has aimed for a moment he
    // will throw, even if the arm is gone by then: at the spot he saw it last. For the last quarter of a second his aim is fixed (the line turns red). The harpoon
    // comes down on that spot, and he has to fetch another. Nobody aims while a ship is going under: all hands stare
    for (const s of w.ships) { const calm = !(s.sink > 0) && s !== held && !pulling; for (const c of s.crew) { if (!c.alive || !c.harp) continue; if (c.cue > 0) c.cue -= dt; if (!calm) { c.aim = 0; c.k = -1; c.lock = false; continue; } if (c.cool > 0) { c.cool -= dt; c.aim = 0; c.k = -1; if (c.cool <= 0 && s.x > 10 && s.x < W - 10) sfx(G, 'ready'); continue; }
        const [hx, hy] = ratPos(s, c), A = aimOf(L, c), was = c.lock; c.lock = c.aim >= A - LOCK; if (c.lock && !was) sfx(G, 'tick');
        if (!c.lock) { let k = -1; const R = rngOf(L, c); if (w.out > 14 && hx > 8 && hx < W - 8) for (let i = 1; i <= N; i++) if (Math.hypot(w.cx[i] - hx, w.cy[i] - hy) < R) { k = i; break; }
          if (k >= 0) { c.k = k; c.gx = w.cx[k]; c.gy = w.cy[k]; if (!s.alarm && !c.nest) { s.alarm = true; s.bang = 0.7; sfx(G, 'bell'); } } else if (c.aim < SURE) { c.aim = Math.max(0, c.aim - 2 * dt); c.k = -1; continue; } }
        if (c.aim === 0 && !(c.cue > 0)) { c.cue = 1; if (!s.bang || s.bang <= 0) sfx(G, 'aim'); } c.aim += dt;
        if (c.aim >= A) { const dx = c.gx - hx, dy = c.gy - (hy - 6), d = Math.hypot(dx, dy) || 1, cl = c.nest ? L.fcool : L.cool; w.harps.push({ x: hx, y: hy - 6, x0: hx, y0: hy - 6, gx: c.gx, gy: c.gy, T: d / L.hv, t: 0, vx: dx / d * L.hv, vy: dy / d * L.hv, life: 3 }); w.st.thr += 1; c.aim = 0; c.k = -1; c.lock = false; c.cool = G.rnd(cl[0], cl[1]); sfx(G, 'throw'); } } }
    // a harpoon comes down on the spot it was aimed at: if the arm is still there, it is cut there. If not, the harpoon goes on into the sea
    for (const h of w.harps) { h.t += dt; h.life -= dt; if (h.t < h.T) { const u = h.t / h.T; h.x = h.x0 + (h.gx - h.x0) * u; h.y = h.y0 + (h.gy - h.y0) * u; continue; }
      if (!h.done) { h.done = true; h.x = h.gx; h.y = h.gy; if (w.out > 10 && w.grace <= 0 && !pulling) { let bi = -1, bd = 9, bu = 0; for (let i = 0; i < N; i++) { const [d, u] = segDist(h.gx, h.gy, w.cx[i], w.cy[i], w.cx[i + 1], w.cy[i + 1]); if (d < bd) { bd = d; bi = i; bu = u; } } if (bi >= 0) { h.life = 0; cut(G, w, (bi + bu) * seg, h.gx, h.gy); continue; } } }
      h.vy += 500 * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.y > SEA + 2) { h.life = 0; puff(G, w, h.x, SEA, '#c8e8ff', 4); sfx(G, 'splash'); } }
    w.harps = w.harps.filter((h) => h.life > 0 && h.x > -20 && h.x < W + 20 && h.y > -20);
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); }

  // ---------- the picture ----------
  const FUR = ['#9a94a8', '#b29c84', '#8c8676', '#a69cb4'], STRIPE = ['', '#2e8a86', '#c89a2e', '#b0342e'], WOOD = '#6e3e22', MAST = '#5c3a20', SAIL = '#e6dcc4', SKIN = '#c62c66', SKIN2 = '#f6b0c4', DEEPARM = '#8c2462';
  function paint(G, w, b, g, s) { if (!w.L) return;
    // the night sky in clean bands, the moon in its rings, stars, banks of cloud, a headland with a light
    [[0, '#0b1136'], [64, '#0f1844'], [140, '#152254'], [220, '#1c2f68'], [300, '#25407c'], [362, '#30528e']].forEach(([y, c], i, a) => g.rect(0, y, W, (i < a.length - 1 ? a[i + 1][0] : SEA) - y, c, 3, 0));
    for (let i = 0; i < 70; i++) { const x = Math.floor(HD.hash(i * 3.1, 7) * W), y = 26 + Math.floor(HD.hash(i * 5.7, 9) * 290); g.rect(x, y, 1, 1, '#c8d0ff', i % 3 ? 3 : 5, 0, 1); }
    g.ell(288, 100, 58, 58, '#16255a', 3, 0); g.ell(288, 100, 43, 43, '#1e3270', 3, 0);
    g.ell(288, 100, 30, 30, '#f4ecc8', (px, py, nx, ny) => (nx * 0.6 + ny * 0.5 > 0.55 ? 3 : 5), 0, 1); [[278, 92, 6], [298, 110, 4], [294, 86, 3], [282, 112, 3]].forEach(([x, y, r]) => g.ell(x, y, r, r, '#d8cea0', 3, 0, 1));
    [[66, 226, 96, 8], [118, 235, 64, 6], [300, 268, 84, 7], [246, 276, 50, 5], [150, 172, 60, 5]].forEach(([x, y, rx, ry], i) => g.ell(x, y, rx, ry, i < 2 ? '#22346e' : i < 4 ? '#2b4684' : '#1a2a60', 3, 0));
    g.poly([[0, SEA], [0, 370], [16, 364], [34, 372], [58, 384], [86, SEA]], '#111b42', (px, py) => (py < 374 && px < 30 ? 4 : 3), 0); g.rect(12, 346, 6, 20, '#1c2a58', (px) => (px > 14 ? 4 : 3), 0); g.rect(11, 342, 8, 4, '#ffe08a', 5, 0, 1); g.rect(13, 338, 4, 4, '#1c2a58', 3, 0);
    // the sea below: bands that darken with the depth, shafts of moonlight, and the kraken in the dark with its other arms at rest
    [[SEA, '#1b4c86'], [408, '#153e72'], [452, '#103162'], [512, '#0b2650'], [574, '#081c40']].forEach(([y, c], i, a) => g.rect(0, y, W, (i < a.length - 1 ? a[i + 1][0] : H) - y, c, 3, 0));
    [[250, 30, 96], [318, 22, 150], [120, 18, 70]].forEach(([x, wd, dx]) => g.poly([[x, SEA + 2], [x + wd, SEA + 2], [x + wd * 0.5 - dx, 600], [x - dx - wd * 0.1, 600]], '#1c4f8c', (px, py) => (py < 408 ? 4 : py < 452 ? 3 : py < 512 ? 2 : py < 574 ? 1 : 0), 0));
    g.ell(180, 690, 176, 116, '#1d0c32', (px, py, nx, ny) => (ny < -0.82 ? 4 : 3), 0); [[96, 612, 16, 7], [258, 618, 20, 8], [140, 632, 10, 5], [226, 596, 9, 4]].forEach(([x, y, rx, ry]) => g.ell(x, y, rx, ry, '#1d0c32', 2, 0));
    [-1, 1].forEach((q) => { const X = (v) => 180 + q * v; HD.tube(b, X(150), 660, X(166), 560, 15, 10, '#2a1244', 1, 0); HD.tube(b, X(166), 560, X(148), 506, 10, 6, '#2a1244', 1, 0); HD.tube(b, X(148), 506, X(126), 494, 6, 3.5, '#2a1244', 1, 0); HD.tube(b, X(126), 494, X(120), 506, 3.5, 2, '#2a1244', 1, 0); });
  }
  // a ship's rat: fourteen pixels tall. A harpooner wears a red scarf: with his harpoon upright he cannot be touched, drawn back he is about to throw, and without one he waves his arms
  function rat(NB, G, w, s, c, x, fy, L) { const id = G.id(), f = c.run ? (c.run > 0 ? 1 : -1) : (w.cx[N] >= x ? 1 : -1), fur = FUR[c.id % 4], step = c.run ? Math.floor(w.t * 14 + c.id) % 2 : 0, wav = (c.harp && c.cool > 0) || s.sink > 0 || w.grip === s.id ? Math.floor(w.t * 10 + c.id) % 2 : -1;
    NB.line(x - f * 3, fy - 3, x - f * 7, fy - 6 - (Math.floor(w.t * 3 + c.id) % 2), '#e89aa8', 3, 1, id); NB.rect(x - 3, fy - 2 - step, 2, 2 + step, fur, 2, id); NB.rect(x + 1, fy - 3 + step, 2, 3 - step, fur, 2, id);
    NB.ell(x, fy - 6, 4, 4.5, fur, (px, py, nx, ny) => (nx * f * 0.3 - ny > 0.35 ? 4 : 3), id); NB.rect(x - 3, fy - 8, 7, 3, c.harp ? '#8a2a2a' : c.nest ? '#3a5a9a' : '#d8e0f0', (px, py) => (py % 2 ? 3 : 4), id);
    NB.ell(x + f, fy - 11.5, 4, 3.6, fur, (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); NB.rect(x + f * 4 - (f < 0 ? 1 : 0), fy - 12, 2, 2, fur, 5, id); NB.put(x + f * 6 - (f < 0 ? 1 : 0), fy - 12, '#e89aa8', 4, id);
    [-2, 2].forEach((q) => { NB.ell(x + q + f, fy - 15, 2.2, 2.2, fur, 3, id); NB.put(x + q + f, fy - 15, '#e89aa8', 3, id); }); NB.put(x + f * 2, fy - 12, 'ink', 0, id);
    if (c.harp) NB.rect(x - 3 + f, fy - 14, 7, 1, '#e03a3a', 4, id, 1);
    if (wav >= 0) { [-1, 1].forEach((q) => NB.line(x + q * 4, fy - 9, x + q * 6, fy - 14 - wav * 2, fur, 3, 1, id)); NB.put(x - f * 5, fy - 17 - wav, '#a8d8ff', 5, 0, 1); }
    else if (c.run) [-1, 1].forEach((q) => NB.line(x + q * 4, fy - 9, x + q * 5, fy - 13, fur, 3, 1, id));
    NB.outline(id, false);
    if (c.harp && c.cool <= 0 && !(s.sink > 0) && w.grip !== s.id) { const A = aimOf(L, c), k = c.aim > 0 && c.k >= 0 ? Math.min(1, c.aim / A) : 0;
      if (!k) { const hx = x + f * 6; NB.line(hx, fy - 1, hx, fy - 18, '#8a6a4a', 4, 1, 0, 1); NB.rect(hx, fy - 24, 1, 6, 'white', 5, 0, 1); NB.rect(hx - 1, fy - 22, 3, 2, 'white', 4, 0, 1); NB.put(hx - 2, fy - 20, 'white', 3, 0, 1); NB.put(hx + 2, fy - 20, 'white', 3, 0, 1); }
      else { const dx = c.gx - x, dy = c.gy - (fy - 13), d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, bx = x - ux * (3 + k * 5), by = fy - 13 - uy * (3 + k * 5); NB.line(bx - ux * 7, by - uy * 7, bx + ux * 8, by + uy * 8, '#8a6a4a', 4, 1, 0, 1); NB.line(bx + ux * 8, by + uy * 8, bx + ux * 13, by + uy * 13, c.lock ? 'red' : 'white', 5, 1, 0, 1); NB.rect(Math.round(bx + ux * 10) - 1, Math.round(by + uy * 10) - 1, 3, 3, c.lock ? 'red' : 'white', 4, 0, 1); } } }
  function drawShip(NB, G, w, s) { const T = TYPES[s.type], L = w.L, f = s.dir, oy = Math.round(sinkY(s)), x = Math.round(s.x + (s.sink > 0 ? Math.sin(w.t * 40) * 1.5 : 0)), dk = dkOf(s) + oy, hw = T.w / 2, id = G.id(), bot = SEA + 4 + oy; NB.clip = SEA + 3;
    if (!s.type) { NB.poly([[x - hw, dk], [x + hw, dk], [x + hw - 7, bot], [x - hw + 7, bot]], WOOD, (px, py) => (py < dk + 2 ? 5 : py < dk + 5 ? 4 : 3), id); NB.outline(id);
      s.crew.forEach((c) => { if (c.alive) rat(NB, G, w, s, c, Math.round(x + c.dx), dk, L); }); const a = Math.sin(w.t * 5 + s.id) * 5; NB.line(x - 4, dk - 3, x - 14 - a, dk + 12, MAST, 4, 1, 0); NB.line(x + 4, dk - 3, x + 14 + a, dk + 12, MAST, 4, 1, 0); NB.clip = 0; return; }
    const st = x - f * hw, lx = st - f * 2, top = dk - T.mast;
    NB.poly([[st, dk], [x + f * (hw - 8), dk], [x + f * (hw + 9), dk - 6], [x + f * (hw - 13), bot], [st + f * 7, bot]], WOOD, (px, py) => (py < dk + 2 ? 5 : py < dk + 5 ? 4 : (py - dk) % 6 === 1 ? 2 : 3), id);
    NB.rect(Math.min(st + f * 3, x + f * (hw - 12)), dk + 6, T.w - 16, 3, STRIPE[s.type], 4, id); NB.line(x + f * (hw - 2), dk - 3, x + f * (hw + 20), dk - 13, MAST, 3, 2, id);
    if (s.type > 1) { NB.rect(Math.min(st, st - f * 12), dk - 9, 13, 9, WOOD, (px, py) => (py < dk - 7 ? 5 : 4), id); NB.rect(Math.min(st - f * 4, st - f * 8), dk - 6, 4, 3, '#ffd070', 5, id, 1); }
    NB.rect(lx - 1, dk - 15, 1, 6, MAST, 2, id); NB.rect(lx - 2, dk - 14, 4, 4, '#ffd070', 5, id, 1); [[-5, -12], [4, -12], [-1, -18], [-1, -8]].forEach(([qx, qy]) => NB.rect(lx + qx, dk + qy, qx === -1 ? 2 : 1, qx === -1 ? 1 : 2, '#ffd070', 3, 0, 1));      // the stern lantern, with four glints
    NB.rect(x - 2, top, 5, T.mast, MAST, (px) => (px > x ? 4 : 3), id); NB.rect(x - 15, top + 12, 31, 2, MAST, 3, id);
    const more = s.type === 2 ? [[f * hw * 0.58, 0.8]] : s.type === 3 ? [[f * hw * 0.62, 0.82], [-f * hw * 0.66, 0.7]] : [];
    more.forEach(([mx, k]) => { const h = Math.round(T.mast * k); NB.rect(x + mx - 1, dk - h, 3, h, MAST, 3, id); NB.rect(x + mx - 13, dk - h + 8, 27, 2, MAST, 3, id); }); NB.outline(id);
    const sid = G.id(); NB.ell(x, top + 17, 14, 4, SAIL, (px, py, nx, ny) => (ny > 0.2 ? 3 : 4), sid);                                                       // the main sail is furled: the mast stands free for the coil
    more.forEach(([mx, k]) => { const h = Math.round(T.mast * k), bl = Math.sin(w.t * 1.6 + s.id) * 1.5; NB.poly([[x + mx - 12, dk - h + 10], [x + mx + 12, dk - h + 10], [x + mx + 13 + f * 3, dk - h * 0.42 + bl], [x + mx - 13 + f * 3, dk - h * 0.42 + bl]], SAIL, (px, py) => ((py - dk) % 9 === 0 ? 3 : px - x - mx > 5 ? 5 : 4), sid); });
    if (s.type === 1) NB.poly([[x + f * 3, top + 6], [x + f * (hw + 16), dk - 12], [x + f * 9, dk - 8]], SAIL, (px, py) => (py > dk - 30 ? 3 : 4), sid); NB.outline(sid);
    const fl = Math.floor(w.t * 6 + s.id) % 2, fx = x + (more.length ? Math.round(more[0][0]) : 0), ft = more.length ? dk - Math.round(T.mast * more[0][1]) : top; NB.poly([[fx + 1, ft - 9], [fx - f * 13, ft - 6 + fl], [fx + 1, ft - 3]], s.type === 3 ? '#1a1424' : STRIPE[s.type], 4, 0, 1); NB.rect(fx, ft - 10, 1, 10, MAST, 2, 0); if (s.type === 3) NB.rect(fx - f * 6 - 1, ft - 7 + fl, 3, 2, '#ffd23a', 5, 0, 1);
    NB.rect(x - 13, dk - 1, 9, 2, 'ink', 1, 0); NB.rect(x + 5, dk - 1, 9, 2, 'ink', 1, 0);                                                                // the hatches
    s.crew.forEach((c) => { if (!c.alive) return; const [rx, ry] = ratPos(s, c); rat(NB, G, w, s, c, Math.round(rx), Math.round(ry + 7), L); });
    if (T.nest) { const nid = G.id(); NB.rect(x - 9, top + 1, 19, 6, WOOD, (px, py) => (py < top + 3 ? 5 : 3), nid); NB.outline(nid); }
    if (w.coil.id === s.id) { const cy = cpOf(s)[1], cid = G.id(); for (let q = 0; q < w.coil.turns; q++) NB.ell(x, cy - 5 + q * 8, 8, 4.5, SKIN, (px, py, nx, ny) => (ny < -0.2 ? 4 : nx > 0.5 ? 2 : 3), cid); NB.outline(cid); }
    if (s.bang > 0 && !(s.sink > 0)) { const by = top - 26 - Math.round(Math.sin(Math.min(1, (0.7 - s.bang) * 4) * Math.PI / 2) * 5); NB.rect(x - 2, by, 4, 9, 'gold', 5, 0, 1); NB.rect(x - 2, by + 11, 4, 3, 'gold', 5, 0, 1); }
    for (let i = 0; i < 3; i++) if (HD.hash(i + Math.floor(w.t * 4), s.id) > 0.4) NB.rect(lx - 3 + i * 2, SEA + 3 + i * 3, 4 - i, 1, '#ffd070', 4, 0, 1);      // the lantern on the water
    NB.clip = 0; }
  function drawArm(NB, G, w) { const sway = Math.sin(w.t * 1.3) * 3, uid = G.id();
    HD.tube(NB, EX, SEA + 5, 170 - sway, 468, 9.5, 11, DEEPARM, 1, uid); HD.tube(NB, 170 - sway, 468, 142, 540, 11, 13, DEEPARM, 1, uid); HD.tube(NB, 142, 540, 112, 612, 13, 16, DEEPARM, 1, uid); NB.outline(uid, false);
    if (w.out <= 2 || (w.grace > 0 && Math.floor(w.t * 14) % 2)) return; const id = G.id(), free = Math.max(1, w.out - w.used), seg = free / N, R0 = 8 + (w.len - L0) / 280 * 3.5;
    const rad = (a) => { let r = R0 + (3 - R0) * Math.pow(clamp(a / free, 0, 1), 0.8); for (const q of w.gulps) r += 3.2 * Math.max(0, 1 - Math.abs(a - q.s) / 12); return r; };
    for (let i = 0; i < N; i++) HD.tube(NB, w.cx[i], w.cy[i], w.cx[i + 1], w.cy[i + 1], rad(i * seg), rad((i + 1) * seg), SKIN, i * seg < ROOT - 4 ? 1 : 2, id);
    // the suckers sit on the inside of the bend
    const mx = (EX + w.cx[N]) / 2, my = (EY + w.cy[N]) / 2; let sum = 0; for (let i = 2; i < N - 1; i += 3) { const dx = w.cx[i + 1] - w.cx[i - 1], dy = w.cy[i + 1] - w.cy[i - 1]; sum += -dy * (mx - w.cx[i]) + dx * (my - w.cy[i]); } if (Math.abs(sum) > 600) w.suck = sum > 0 ? 1 : -1;
    for (let a = 10; a < free - 4; a += 11) { const i = Math.min(N - 1, Math.floor(a / seg)), u = a / seg - i, dx = w.cx[i + 1] - w.cx[i], dy = w.cy[i + 1] - w.cy[i], d = Math.hypot(dx, dy) || 1, r = rad(a), k = w.suck * (r - 2.4); NB.ell(w.cx[i] + dx * u - dy / d * k, w.cy[i] + dy * u + dx / d * k, Math.max(1.3, r * 0.3), Math.max(1.3, r * 0.3), SKIN2, 4, id); }
    NB.outline(id); }
  function draw(G, w, g, NB) { const L = w.L; if (!L) return; G.mood.night = 0; const t = w.t;
    for (let i = 0; i < 9; i++) if (HD.hash(i * 1.7 + Math.floor(t * 5), 3) > 0.35) NB.rect(270 + Math.round(HD.hash(i, 5) * 36), SEA + 4 + i * 4, 3 + (i % 3) * 2, 1, '#f4ecc8', 4, 0, 1);      // the moon on the water
    w.ships.forEach((s) => drawShip(NB, G, w, s));
    // the kraken's eye follows the arm; it narrows when the arm is cut and opens wide when a ship goes under
    const eid = G.id(), blink = Math.floor(t * 0.7) % 5 === 0 && (t * 0.7) % 1 < 0.12; NB.ell(214, 602, 23, 21, '#1d0c32', 2, eid);
    B.eye(NB, 214, 602, 17, { iris: '#e8a020', white: '#f4e890', pupil: w.joy > 0 ? 0.3 : 0.42, irisR: 0.7, look: [clamp((w.cx[N] - EX) / 150, -1, 1), w.out > 20 ? -0.9 : -0.3], lid: blink ? 1 : w.grace > 0 ? 0.45 : w.joy > 0 ? 0 : 0.16, low: w.grace > 0 ? 0.25 : 0, slant: 0, skin: '#1d0c32', skinSh: 3, tall: 0.92, id: eid });
    for (let i = 0; i < 5; i++) { const k = (t * 0.22 + i * 0.2) % 1; NB.rect(Math.round(150 + i * 17 + Math.sin(t * 2 + i) * 4), Math.round(590 - k * 170), 2, 2, '#7ab0e0', k > 0.7 ? 2 : 3, 0); }      // bubbles
    // the surface: a bright line that rocks, foam where the hulls and the arm break it
    for (let x = 0; x < W; x += 9) NB.rect(x, SEA + Math.round(Math.sin(t * 2.2 + x * 0.09) * 1.3), 6, 2, '#5c98d6', 4, 0, 1);
    w.ships.forEach((s) => { if (s.sink > 0) return; const hw = TYPES[s.type].w / 2; [-1, 1].forEach((q) => NB.rect(Math.round(s.x + q * (hw - 2) - 3 + Math.sin(t * 6 + s.id + q) * 2), SEA - 1, 7, 2, 'white', 4, 0, 1)); });
    drawArm(NB, G, w); if (w.out > 4) [-1, 1].forEach((q) => NB.rect(EX + q * 11 - 3 + Math.round(Math.sin(t * 7 + q) * 1.5), SEA - 1, 7, 2, 'white', 5, 0, 1));
    // a mast the arm is long enough for, here and now: a ring of gold marks to circle; the first time, a spark runs round it to show how
    for (const s of w.ships) { if (s.type < 1 || s.sink > 0) continue; const [cx, cy] = cpOf(s), T = TYPES[s.type];
      if (w.grip === s.id) { HD.ring(NB, cx, cy, CR - 2 + Math.sin(t * 16) * 2, 'gold', 5); continue; } if (0.96 * (w.len - T.coils * WRAP - 6) - CR - 4 < Math.hypot(cx - EX, cy - EY) || cx < 20 || cx > W - 20) continue;
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 1.2; NB.rect(Math.round(cx + Math.cos(a) * CR) - 1, Math.round(cy + Math.sin(a) * CR) - 1, 2, 2, 'gold', i % 2 ? 3 : 5, 0, 1); }
      if (G.level === 1 && w.sunk === 0 && G.mode === 'play') { w.showT = 0.1; w.showX = cx; w.showY = cy; const a = t * 5; NB.ell(cx + Math.cos(a) * CR, cy + Math.sin(a) * CR, 3.5, 3.5, 'white', 5, 0, 1); NB.ell(cx + Math.cos(a - 0.5) * CR, cy + Math.sin(a - 0.5) * CR, 2.5, 2.5, 'gold', 5, 0, 1); } }
    // the aim: a dotted white line from the harpooner to the spot he means while it follows the arm; once it is fixed, a solid red line and a cross on the spot
    // (the shape changes with the colour). A harpoon in the air keeps its mark: a ring that closes on the spot as it comes down
    const cross = (x, y, r, col) => { x = Math.round(x); y = Math.round(y); const D = '#1c0a24'; NB.rect(x - r - 1, y - 1, r + 1, 3, D, 3, 0, 1); NB.rect(x + 1, y - 1, r + 1, 3, D, 3, 0, 1); NB.rect(x - 1, y - r - 1, 3, r + 1, D, 3, 0, 1); NB.rect(x - 1, y + 1, 3, r + 1, D, 3, 0, 1);
      NB.rect(x - r, y, r - 1, 1, col, 5, 0, 1); NB.rect(x + 2, y, r - 1, 1, col, 5, 0, 1); NB.rect(x, y - r, 1, r - 1, col, 5, 0, 1); NB.rect(x, y + 2, 1, r - 1, col, 5, 0, 1); };
    for (const s of w.ships) for (const c of s.crew) { if (!c.alive || !c.harp || c.aim <= 0 || c.k < 0) continue; const [rx, ry] = ratPos(s, c), dx = c.gx - rx, dy = c.gy - (ry - 6), d = Math.hypot(dx, dy) || 1;
      if (c.lock) { NB.line(rx + dx / d * 12, ry - 6 + dy / d * 12, c.gx - dx / d * 7, c.gy - dy / d * 7, 'red', 4, 1, 0, 1); HD.ring(NB, c.gx, c.gy, 5, 'red', 5); cross(c.gx, c.gy, 9, 'red'); }
      else { for (let a = 12 + (t * 30) % 7; a < d - 6; a += 7) NB.rect(Math.round(rx + dx / d * a), Math.round(ry - 6 + dy / d * a), 2, 2, 'white', 5, 0, 1); HD.ring(NB, c.gx, c.gy, 7 - (c.aim * 6 % 2), 'white', 5); } }
    for (const h of w.harps) { const u = h.done ? 1 : h.t / h.T, lift = h.done ? 0 : Math.sin(u * Math.PI) * Math.min(22, h.T * 60), vy = h.done ? h.vy : h.vy - Math.cos(u * Math.PI) * lift * Math.PI / h.T, d = Math.hypot(h.vx, vy) || 1, ux = h.vx / d, uy = vy / d, x = h.x, y = h.y - lift;
      if (!h.done) { HD.ring(NB, h.gx, h.gy, 4 + (1 - u) * 10, 'red', 5); cross(h.gx, h.gy, 9, 'red'); }
      NB.line(x - ux * 10, y - uy * 10, x + ux * 4, y + uy * 4, '#8a6a4a', 4, 1, 0, 1); NB.line(x + ux * 4, y + uy * 4, x + ux * 9, y + uy * 9, 'white', 5, 1, 0, 1); NB.rect(Math.round(x + ux * 6) - 1, Math.round(y + uy * 6) - 1, 3, 3, 'white', 4, 0, 1); }
    for (const p of w.bits) { const id = G.id(), n = p.p.length; for (let i = 0; i + 1 < n; i++) HD.tube(NB, p.p[i].x, p.p[i].y, p.p[i + 1].x, p.p[i + 1].y, Math.max(2, p.r - i * 0.3), Math.max(1.6, p.r - (i + 1) * 0.3), SKIN, 2, id); if (n === 1) NB.ell(p.p[0].x, p.p[0].y, 3, 3, SKIN, 3, id); NB.outline(id); }
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    const hand = window.Stage.hand; if (G.mode === 'title') { if (w.thumb) hand(NB, Math.round(w.thumb[0]) - 1, Math.round(w.thumb[1]) + 1, 3); title(G, w, NB); }
    else if (G.mode === 'play' && !S.fixed && G.hintShown && G.level === 1 && w.sunk === 0 && w.grip < 0 && w.coil.turns === 0 && w.showT > 0) hand(NB, Math.round(w.showX + Math.cos(t * 5) * CR) - 1, Math.round(w.showY + OFF + Math.sin(t * 5) * CR) + 1, 3);
  }
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 172]);
  function title(G, w, NB) { HD.big(NB, 'UNDERTOW', 182, 45, 38, '#0b1136'); HD.big(NB, 'UNDERTOW', 180, 42, 38, '#ff9ab8');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', 3, id, 1); NB.outline(id); HD.digits(NB, String(i + 1), x, y - 16, 3, open ? '#2a2a5a' : '#5a5470', 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 14, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); }); }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // the top strip: the kraken's three arms, the fleet (gold: under, red: got away, a tick under the ones that must go under), the arm's length
  function hud(G, w, ui) { const L = w.L, n = L.fleet.length; ui.box(0, 0, W, 22, 'rgba(8, 10, 34, 0.74)');
    for (let i = 0; i < 3; i++) { const c = i < G.lives ? '#ff8ab0' : '#3a3048', x = 8 + i * 15; ui.px(x + 3, 9, 4, 9, c); ui.px(x + 5, 5, 4, 6, c); ui.px(x + 7, 4, 4, 3, c); ui.px(x + 9, 6, 2, 3, c); }
    ui.text(String(G.score), 58, 8, '#ffd23a', 'l');
    for (let i = 0; i < n; i++) { const x = 192 - n * 11 + i * 22 + 4, c = i < w.log.length ? (w.log[i] ? '#ffd23a' : '#c84848') : '#93a0c8'; ui.px(x, 13, 14, 4, c); ui.px(x + 2, 17, 10, 2, c); ui.px(x + 6, 4, 2, 9, c); ui.px(x + 8, 5, 5, 5, c); }
    ui.text(Math.min(w.sunk, L.quota) + '/' + L.quota, 192 + n * 11 + 2, 8, w.sunk >= L.quota ? '#9af0a0' : '#ffffff', 'l');
    ui.text('ARM ' + Math.round(w.len), 352, 8, '#ffb0c8', 'r'); }
  function clearPanel(G, w, ui) { ui.box(50, 60, 260, 104, 'rgba(10, 14, 40, 0.88)', '#ff8ab0'); ui.text('TIDE ' + G.level + ' IS YOURS', 180, 72, '#ffd23a'); ui.big(w.L.name, 180, 86, 16, '#ffe0ea', '#ff8ab0');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 122, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 148, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 60, 300, 124, 'rgba(10, 14, 40, 0.9)', '#ff8ab0');
    if (G.won) { ui.big('THE SEA', 180, 72, 22, '#ffe0ea', '#ff8ab0'); ui.big('IS YOURS', 180, 98, 22, '#fff4a8', '#ffb31a'); } else { ui.big('NO ARMS', 180, 72, 22, '#ffc0b4', '#ec5550'); ui.big('LEFT', 180, 98, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 134, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 158, '#ffffff'); }
  // one star for the tide, one when no ship got away, one when no life was lost either
  const stars = (G, w) => 1 + (w.away === 0 ? 1 : 0) + (w.away === 0 && G.hurtLv === 0 ? 1 : 0);

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {};
    return { L: w.L, len: w.len, out: w.out, used: w.used, tip: { x: w.cx[N], y: w.cy[N] }, grip: w.grip, turns: w.coil.turns, stun: w.stun, grace: w.grace, seed: S.seed || 1, cuts: w.cuts, sunk: w.sunk, away: w.away, st: w.st, harps: w.harps.filter((h) => !h.done).map((h) => ({ x: h.x, y: h.y, gx: h.gx, gy: h.gy, eta: h.T - h.t })),
      ships: w.ships.filter((s) => !(s.sink > 0)).map((s) => ({ id: s.id, type: s.type, x: s.x, dir: s.dir, v: s.v, alarm: s.alarm, cp: cpOf(s), coils: TYPES[s.type].coils,
        crew: s.crew.filter((c) => c.alive).map((c) => { const [x, y] = ratPos(s, c), on = c.harp && c.aim > 0 && c.k >= 0; return { id: c.id, x, y, th: s.type < 1 || c.harp || c.nest ? 99 : Math.max(0, c.wait) + Math.abs(c.dx - (c.dx > 0 ? 9 : -9)) / RUNV, harp: c.harp, nest: c.nest, armed: c.harp && c.cool <= 0, A: aimOf(w.L, c), R: rngOf(w.L, c), aim: c.aim, lock: !!c.lock && on, cool: c.cool, at: on ? 1 : -1, gx: on ? c.gx : 0, gy: on ? c.gy : 0 }; }) })) }; }
  // a player. It sees where everyone is, but what a harpooner does (taking aim, being without a harpoon) it sees `delay` seconds late.
  // It lets a gripped ship go under. For a throw that is coming it pulls the arm back far enough, just in time (a long arm needs longer; a person goes by its own
  // guess of the moment, earlier to be safe, and sometimes too late). A person stays under while a deck harpooner with a harpoon has the root within his throw and the
  // arm is too long to pull in after seeing him aim. It takes a harpooner while he is without a harpoon and never touches one who holds his, plucks whoever else is
  // in reach, coils a mast when the arm is long enough and nobody can throw at the arm before the coil is done (at once when the ship is about to sail out of reach),
  // shows the arm to a harpooner who stands in the way so that he throws, and waits under water when there is nothing to take
  function player(delay, noise, hv, hw) { const me = { hist: [], ang: 0, hide: 0, coil: -1, rt: 0, px: 180, py: 500, peek: 0, after: 0 }, mind = (o, f) => { if (!o.L) return { down: false }; if (o.rt < me.rt) { me.hist = []; me.hide = 0; me.coil = -1; me.px = 180; me.py = 500; me.peek = 0; } me.rt = o.rt; me.hist.push(o); if (me.hist.length > 60) me.hist.shift();
    const s = me.hist[Math.max(0, me.hist.length - 1 - Math.round(delay * 60))], L = o.L, tip = o.tip, up = (x, y) => ({ down: true, x, y: Math.min(y, SEA - 4) + OFF }), dive = { down: false, x: tip.x, y: 620 };
    if (o.stun > 0 || o.grip >= 0) { me.coil = -1; me.peek = 0; return dive; } if (me.peek > 0) { me.peek -= 1; if (!me.peek) me.hide = me.after; return up(EX, SEA - 70); } if (me.hide > 0) { me.hide -= 1; me.coil = -1; return dive; }
    const late = {}; for (const sh of s.ships) for (const c of sh.crew) late[c.id] = c; const all = []; for (const sh of o.ships) for (const c of sh.crew) { c.sh = sh; all.push(c); }
    const seen = (c) => late[c.id] || c, armed = (c) => c.harp && seen(c).armed, reach = 0.96 * o.len - 3, inReach = (c) => c.x > 8 && c.x < W - 8 && Math.hypot(c.x - EX, c.y - EY) < reach;
    const jit = noise ? (HD.hash(Math.floor(f / 24) * 1.7, 5) * 2 - 1) * noise : 0, margin = 0.07 + delay * (0.3 + noise * 0.7), spikes = all.filter(armed);
    // the way to a point: straight if that touches no harpoon, else up, over and down
    const clear = (ax, ay, bx, by) => spikes.every((h) => segDist(h.x, h.y, ax, ay, bx, by)[0] > 16), go = (x, y) => { if (clear(tip.x, tip.y, x, y)) return up(x, y); const top = Math.min(tip.y, y) - 40; if (tip.y > top + 4 && clear(tip.x, tip.y, tip.x, top)) return up(tip.x, top); if (clear(tip.x, tip.y, x, top)) return up(x, top); return up(tip.x, Math.max(34, tip.y - 40)); };
    // the throws that are coming, and the harpoons in the air: the spot each one is meant for must be clear of the arm when it lands. Under water, the player
    // stays there until it has seen every harpoon that is sure to come land
    const hidden = o.out <= 12; let duck = false, until = -1; const threat = (gx, gy, eta, sure) => { const r = Math.hypot(gx - EX, gy - EY); if (r - 12 > o.len) return; if (hidden) { if (sure) duck = true; return; } const need = Math.max(0, o.out - Math.max(10, r - 12)) / RETRACT + 0.02; if (eta < need + margin) { duck = true; until = Math.max(until, eta); } };
    for (const h of s.harps) threat(h.gx, h.gy, h.eta - delay * (1 + jit), true);
    for (const c of all) { const v = late[c.id]; if (!v || !v.harp || v.aim <= 0 || v.at < 0) continue; const left = v.A - v.aim - delay * (1 + jit), eta = left + Math.hypot(v.gx - c.x, v.gy - c.y) / L.hv; threat(v.gx, v.gy, eta, v.aim >= SURE);
      if (!v.lock && !c.nest && Math.hypot(c.x + c.sh.dir * c.sh.v * Math.max(0, left - LOCK) - EX, c.y - EY + 8) < c.R) threat(EX, EY - 8, eta, v.aim >= SURE);      // his ship is carrying him within reach of the root before his aim is fixed
      // the perfect player goes by the worst that can still happen: until his aim is fixed it slides down the arm (the arm slides back, his ship sails on), as low
      // as his throw reaches from where he will stand then. (The others go by the spot they see, with their own margin: that is how they lose an arm now and then)
      if (!delay && !v.lock && !c.nest) { const hx = c.x + c.sh.dir * c.sh.v * Math.max(0, left - LOCK), D = Math.hypot(hx - EX, c.y - EY) || 1, low = Math.max(8, D - c.R); if (low < Math.hypot(v.gx - EX, v.gy - EY)) threat(EX + (hx - EX) / D * low, EY + (c.y - EY) / D * low, left + (D - low) / L.hv, v.aim >= SURE); } }
    if (duck) { if (!hidden) me.hide = Math.round((Math.max(0, until) + 0.12 + delay * 0.3) * 60); me.coil = -1; return dive; }
    // a harpooner, harpoon in hand, who can reach the root, and an arm too long to pull in after seeing him aim: a person is under before he is ready, then lets him
    // see the arm for a moment and is gone until his harpoon has landed
    if (delay > 0) { let worst = 0, soon = false; for (const c of all) { if (!c.harp || c.x < 8 || c.x > W - 8) continue; const dE = Math.hypot(c.x - EX, c.y - EY); if (!c.nest && dE > c.R) continue; if (c.A + dE / L.hv - delay * (1 + noise) - (o.len - 10) / RETRACT - 0.1 >= 0) continue; if (armed(c)) worst = Math.max(worst, c.A + dE / L.hv); else if (c.cool < delay + 0.3) soon = true; }
      if (worst > 0 && o.out < 20) { me.peek = 14; me.after = Math.round((worst + 0.2) * 60) - 14; me.coil = -1; return up(EX, SEA - 70); } if (worst > 0 || soon) { me.coil = -1; return dive; } }
    // a mast to coil: the arm must reach round it with the coils on, and nobody may be able to hit the arm before the coil is done. A coil is begun only where the
    // game shows the ring of marks (nearer the edge the screen holds the tip back and the circle cannot be drawn). A coil that is begun is finished
    let wait = null, doCoil = null; for (const sh of o.ships) { if (sh.type < 1 || ((sh.cp[0] < 20 || sh.cp[0] > W - 20) && me.coil !== sh.id)) continue; const h = EY - sh.cp[1], lim = 0.96 * (o.len - sh.coils * WRAP - 6) - CR - 4; if (lim <= h) continue; const dxMax = Math.sqrt(lim * lim - h * h), off = (sh.x - EX) * sh.dir; if (Math.abs(sh.x - EX) > dxMax) continue;
      const mine = me.coil === sh.id, tGrip = (mine ? 0 : Math.hypot(tip.x - sh.cp[0], tip.y - sh.cp[1]) / Math.min(TIPV, hv) + 0.15 + (o.out < 20 ? 0.15 : 0)) + (sh.coils - (mine ? o.turns : 0)) * TAU / hw / 60 + 0.05;
      const foe = mine ? null : all.find((c) => { if (!c.harp) return false; const d = segDist(c.x, c.y, EX, EY, sh.cp[0], sh.cp[1])[0]; if (d > c.R + 10) return false; const enter = c.x < 8 ? (8 - c.x) / c.sh.v : c.x > W - 8 ? (c.x - W + 8) / c.sh.v : 0; return Math.max(enter, c.cool, 0) + Math.max(0, c.A - c.aim) + d / L.hv < tGrip + 0.1 + margin; });
      if (foe) { wait = wait || sh; continue; } const rats = sh.crew.filter((c) => inReach(c) && !armed(c)).length, left = (dxMax - off) / sh.v; if (!rats || left < tGrip + 1.2 || mine) { doCoil = sh; break; } }
    if (doCoil) { const sh = doCoil; if (me.coil !== sh.id) { me.coil = sh.id; me.ang = Math.atan2(tip.y - sh.cp[1], tip.x - sh.cp[0]); } me.ang += hw; return up(sh.cp[0] + Math.cos(me.ang) * CR, sh.cp[1] + Math.sin(me.ang) * CR); }
    me.coil = -1;
    // someone to pluck: a harpooner without his harpoon first, then whoever is nearest and not standing against a harpoon. A crew that has not been startled yet is left
    // alone until its whole deck is in reach, or the ship is about to carry one of them out of reach
    const calm = {}; for (const sh of o.ships) { if (sh.type < 1 || sh.alarm) continue; const deck = sh.crew.filter((c) => !c.harp && !c.nest); if (deck.length && !deck.every(inReach) && !deck.some((c) => inReach(c) && !inReach({ x: c.x + sh.dir * sh.v * 1.5, y: c.y }))) calm[sh.id] = true; }
    let best = null, bd = 1e9; for (const c of all) { if (!inReach(c) || armed(c) || calm[c.sh.id] || spikes.some((h) => Math.hypot(h.x - c.x, h.y - c.y) < 18)) continue; if (c.harp && c.cool < 0.25) continue; const d0 = Math.hypot(c.x - tip.x, c.y - tip.y), get = d0 / Math.min(TIPV, hv * 1.1) + 0.05; if (c.th < get) continue; const d = d0 - (c.harp ? 150 : 0) + Math.min(c.th, 4) * 40; if (d < bd) { bd = d; best = c; } }
    if (best) return go(best.x, best.y);
    // a mast that is guarded: show the arm above it, so that whoever guards it throws. A harpooner with nothing else to take near him: show him the arm from as near as is safe
    if (wait) return go(wait.cp[0], wait.cp[1] - CR - 14);
    const foe = spikes.filter(inReach).sort((a, b) => Math.abs(a.x - EX) - Math.abs(b.x - EX))[0];
    if (foe && foe.cool <= 0) { const dx = foe.x - EX, dy = foe.y - EY, d = Math.hypot(dx, dy) || 1, r = Math.min(reach - 4, d - 46); if (r > 40) return go(EX + dx / d * r, Math.min(EY + dy / d * r, SEA - 30)); return go(EX + (dx > 0 ? -50 : 50), SEA - 70); }
    return dive; };
    // the hand: the thumb does not jump, it travels
    return (o, f) => { const a = mind(o, f); if (!a.down || hv >= 2000) { if (a.down) { me.px = a.x; me.py = a.y; } return a; } const d = Math.hypot(a.x - me.px, a.y - me.py), st = hv / 60; if (d > st) { me.px += (a.x - me.px) / d * st; me.py += (a.y - me.py) / d * st; } else { me.px = a.x; me.py = a.y; } return { down: true, x: me.px, y: me.py }; }; }
  const perfect = player(0, 0, 9999, 0.2), shown = player(0, 0, 420, 0.13), intended = (o, f) => (o.demo ? shown : perfect)(o, f);      // on the start screen the thumb travels like a person's, so that it can be followed

  window.Stage.run({
    slug: 'undertow', quickRetry: true, freshRuns: true, title: 'Undertow', world: { W, H }, scales: [1], night: true, lives: 3, vig: false,
    levels: LV.map((l) => ({ name: l.name, par: 60 })), uiColors: { edge: '#ff8ab0', text: '#ffd23a', panel: 'rgba(10, 14, 40, 0.86)' }, timeMsg: 'THE FLEET GOT AWAY!', stars,
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoHand: false, demoLen: 60, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: HINT,
    observe, intended, policies: { person25: player(0.25, 0.3, 480, 0.18), person40: player(0.4, 0.4, 360, 0.16), person60: player(0.6, 0.5, 260, 0.125) },
  });
})();
