// China Shop (Invented Worlds, rank #4, built third, 13 Dec 2026): you are an elephant nobody can see, come to Madame Hoot's china shop
// for the piece of the day. Drag to walk. Your big body bumps tables and everything on them rattles, wobbles and falls; every crash
// brings the owl with her flour, which shows you up. Fetch the piece and carry it out of the door. Look: games/china-shop/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, WW = 440, WH = 900, TH = 14, FLOORY = 118, FRONT = 878, DX = 220;
  const VMAX = 84, ACC = 150, BRK = 240, TURN = 2.7, FLOUR = 52, OWLV = 150, REACH = 30, DROP = 58, EAR = 72;
  const BODY = [[-15, 15], [0, 16], [15, 15], [28, 10]];      // the body as circles along its heading: [offset, radius]; the last is the head
  const LEGS = [[14, -9, 0], [14, 9, Math.PI], [-14, -9, Math.PI], [-14, 9, 0]];
  const WOOD = '#c89452', WOODD = '#7a4626', TOPW = '#d8a464', WALL = '#f2dcb4', STRIPE = '#e8c898', CHINA = '#f2eee6', GOLD = '#e8b830';
  const OWLC = '#d4a062', OWLW = '#f6eee0', CATC = '#e88a3a', GLASS = '#e4f6ff', FLOURC = '#fbf8f0';
  const CLOTHS = ['#eaa4b0', '#f0d68c', '#a6d8c0', '#c8b8ec', '#a8cce8', '#f4b890'];
  const RUGS = ['#2c7c7a', '#7a3a6a', '#3a7a4a', '#2c4c8a', '#9a2c3a'];
  const PATS = ['#2c54b8', '#2c54b8', '#2c54b8', '#3a66c8', '#e07890', '#5aae8a'];
  const KIND = { cup: [1, 0.6, 7], bowl: [1.3, 0.7, 5], stack: [1.1, 0.6, 6], plate: [0.8, 0.5, 11], jug: [0.9, 0.55, 10], teapot: [1.2, 0.6, 11], vase: [0.6, 0.28, 17], stand: [0.8, 0.45, 13], tower: [0.72, 0.22, 30], fvase: [1, 0.5, 30], gold: [1.2, 0.6, 11] };      // stability, how fast a wobble dies, height

  // ---------- the five days: tables [x, y, w, h, fill], round tables { c: [x, y, r], fill }, floor vases, the piece of the day ----------
  const LV = [
    { name: 'THE TEAPOT', want: 'teapot', par: 26, limit: 60,
      tables: [[44, 240, 120, 26, 'cups'], [276, 240, 120, 26, 'mix'], [44, 380, 120, 26, 'plates'], [276, 380, 120, 26, 'bowls'], [44, 520, 120, 26, 'mix'], [276, 520, 120, 26, 'cups'], [44, 660, 120, 26, 'bowls'], [276, 660, 120, 26, 'plates']],
      floor: [[30, 330], [410, 470], [30, 610], [410, 750]], item: [1, 296] },
    { name: 'TALL VASES', want: 'vase', par: 30, limit: 65,
      tables: [[40, 220, 136, 26, 'vases'], [264, 220, 136, 26, 'mix'], [40, 310, 136, 26, 'mix'], [264, 310, 136, 26, 'vases'], [40, 400, 136, 26, 'vases'], [264, 400, 136, 26, 'plates'], [40, 490, 136, 26, 'bowls'], [264, 490, 136, 26, 'vases'], [40, 580, 136, 26, 'vases'], [264, 580, 136, 26, 'cups'], [40, 670, 136, 26, 'plates'], [264, 670, 136, 26, 'vases'], [40, 760, 136, 26, 'mix'], [264, 760, 136, 26, 'bowls']],
      floor: [[206, 462], [236, 640], [208, 812]], item: [4, 162] },
    { name: 'THE CAT', want: 'jug', par: 36, limit: 70,
      tables: [[40, 220, 140, 26, 'cups'], [260, 220, 140, 26, 'vases'], [40, 320, 140, 26, 'mix'], [260, 320, 140, 26, 'plates'], [40, 420, 140, 26, 'vases'], [260, 420, 140, 26, 'cups'], [40, 580, 140, 26, 'bowls'], [260, 580, 140, 26, 'mix'], [40, 680, 140, 26, 'plates'], [260, 680, 140, 26, 'vases'], [40, 780, 140, 26, 'cups'], [260, 780, 140, 26, 'bowls']],
      floor: [[30, 470], [410, 560]], item: [2, 92], cat: [[66, 512], [374, 512]] },
    { name: 'DUSTING DAY', want: 'stand', par: 40, limit: 80,
      tables: [[70, 240, 100, 26, 'cups'], [270, 240, 100, 26, 'vases'], [70, 350, 100, 26, 'plates'], [270, 350, 100, 26, 'mix'], [70, 460, 100, 26, 'vases'], [270, 460, 100, 26, 'cups'], [70, 570, 100, 26, 'mix'], [270, 570, 100, 26, 'bowls'], [70, 680, 100, 26, 'cups'], [270, 680, 100, 26, 'vases']],
      round: [{ c: [220, 405, 26], fill: 'ring' }, { c: [220, 625, 26], fill: 'ring' }], floor: [[40, 800], [400, 800]], item: [1, 352], dust: [[120, 300], [320, 300], [320, 625], [120, 625]] },
    { name: 'THE GRAND DISPLAY', want: 'gold', par: 44, limit: 85,
      tables: [[40, 220, 150, 26, 'vases'], [250, 220, 150, 26, 'cups'], [40, 316, 110, 26, 'mix'], [290, 316, 110, 26, 'plates'], [30, 440, 76, 26, 'vases'], [334, 440, 76, 26, 'vases'], [40, 600, 110, 26, 'bowls'], [290, 600, 110, 26, 'mix'], [40, 700, 150, 26, 'cups'], [250, 700, 150, 26, 'vases'], [40, 790, 130, 26, 'plates'], [270, 790, 130, 26, 'cups']],
      round: [{ c: [220, 460, 36], fill: 'tower' }], floor: [[60, 560], [380, 560]], item: ['r0', 0], cat: 'ring' },
  ];

  // ---------- sounds: porcelain is high, so every one plays on a phone ----------
  S.defineSfx('tink', [{ type: 'triangle', f0: 2650, f1: 2500, at: 0, dur: 0.06, vol: 0.05 }, { type: 'triangle', f0: 3960, f1: 3900, at: 0.03, dur: 0.05, vol: 0.025 }]);
  S.defineSfx('crash', [{ type: 'noise', at: 0, dur: 0.22, vol: 0.3, bp: 3200, q: 0.7 }, ...[3520, 2960, 4180, 3300].map((f, i) => ({ type: 'triangle', f0: f, f1: f * 0.96, at: 0.02 + i * 0.045, dur: 0.07, vol: 0.06 }))]);
  S.defineSfx('bigcrash', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.34, bp: 2400, q: 0.5 }, { type: 'noise', at: 0.08, dur: 0.4, vol: 0.2, bp: 4200, q: 0.8 }, ...[3300, 2800, 3900, 2500, 4400, 3100].map((f, i) => ({ type: 'triangle', f0: f, f1: f * 0.95, at: 0.03 + i * 0.06, dur: 0.08, vol: 0.06 }))]);
  S.defineSfx('hoot', [{ type: 'triangle', f0: 560, f1: 520, at: 0, dur: 0.16, vol: 0.1 }, { type: 'triangle', f0: 640, f1: 560, at: 0.22, dur: 0.24, vol: 0.1 }]);
  S.defineSfx('puff', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.2, bp: 1400, q: 0.6, att: 0.05 }]);
  S.defineSfx('trumpet', [{ type: 'sawtooth', f0: 460, f1: 920, at: 0, dur: 0.26, vol: 0.07 }, { type: 'sawtooth', f0: 920, f1: 700, at: 0.26, dur: 0.22, vol: 0.06 }]);
  S.defineSfx('hiss', [{ type: 'noise', at: 0, dur: 0.45, vol: 0.18, bp: 4200, q: 1.2, att: 0.04 }]);
  S.defineSfx('pick', [{ type: 'triangle', f0: 1320, f1: 1320, at: 0, dur: 0.06, vol: 0.07 }, { type: 'triangle', f0: 1980, f1: 1980, at: 0.06, dur: 0.1, vol: 0.07 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 1760, f1: 1750, at: 0, dur: 0.5, vol: 0.08 }, { type: 'triangle', f0: 2640, f1: 2630, at: 0, dur: 0.35, vol: 0.04 }, { type: 'triangle', f0: 1760, f1: 1750, at: 0.18, dur: 0.4, vol: 0.05 }]);
  S.defineSfx('thud', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.12, bp: 700, q: 1 }]);
  const KEY = { l: 0, r: 0, u: 0, d: 0 };
  if (!S.fixed) { const set = (e, v) => { const k = e.code; if (k === 'ArrowUp' || k === 'KeyW') KEY.u = v; if (k === 'ArrowDown' || k === 'KeyS') KEY.d = v; if (k === 'ArrowLeft' || k === 'KeyA') KEY.l = v; if (k === 'ArrowRight' || k === 'KeyD') KEY.r = v; };
    window.addEventListener('keydown', (e) => set(e, 1)); window.addEventListener('keyup', (e) => set(e, 0)); }

  // ---------- geometry ----------
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  const circles = (e) => { const c = Math.cos(e.th), s = Math.sin(e.th); return BODY.map(([o, r]) => ({ x: e.x + c * o, y: e.y + s * o, r, o })); };
  function obPush(o, x, y, r) {      // how far, and which way, a circle must move to leave a solid thing (null: it is clear)
    if (o.r !== undefined) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d >= o.r + r) return null; const n = d > 0.01 ? [dx / d, dy / d] : [0, 1]; return { nx: n[0], ny: n[1], pen: o.r + r - d, cx: o.x + n[0] * o.r, cy: o.y + n[1] * o.r }; }
    const qx = clamp(x, o.x, o.x + o.w), qy = clamp(y, o.y, o.y + o.h), dx = x - qx, dy = y - qy, d = Math.hypot(dx, dy);
    if (d > 0.01) { if (d >= r) return null; return { nx: dx / d, ny: dy / d, pen: r - d, cx: qx, cy: qy }; }
    const l = x - o.x, rr = o.x + o.w - x, t = y - o.y, b = o.y + o.h - y, m = Math.min(l, rr, t, b);      // the centre is inside: out by the nearest side
    if (m === l) return { nx: -1, ny: 0, pen: l + r, cx: o.x, cy: y }; if (m === rr) return { nx: 1, ny: 0, pen: rr + r, cx: o.x + o.w, cy: y }; if (m === t) return { nx: 0, ny: -1, pen: t + r, cx: x, cy: o.y }; return { nx: 0, ny: 1, pen: b + r, cx: x, cy: o.y + o.h };
  }
  const obDist = (o, x, y) => (o.r !== undefined ? Math.hypot(x - o.x, y - o.y) - o.r : Math.hypot(Math.max(o.x - x, 0, x - o.x - o.w), Math.max(o.y - y, 0, y - o.y - o.h)));

  // ---------- the world ----------
  const hsh = (a, b) => HD.hash(a * 3.17 + b * 0.73, 11);
  function fillTable(tb, li, ti) {
    const it = [], F = tb.fill, kinds = { cups: ['cup'], plates: ['plate', 'stack'], bowls: ['bowl', 'jug', 'bowl'], vases: ['vase', 'vase', 'jug'], mix: ['cup', 'bowl', 'jug', 'vase', 'plate', 'teapot', 'cup'] }[F] || ['cup'];
    const add = (x, y, k, z) => { const q = hsh(li * 31 + ti, x * 0.37 + y); it.push({ x, y, k, p: PATS[Math.floor(hsh(ti + li * 7, x) * PATS.length) % PATS.length], ph: q * TAU, w: 0, z: z || 0, hx: x, hy: y }); };
    if (tb.r !== undefined) {      // a round table: a ring of pieces; the grand display carries a tower in the middle
      const n = Math.round(tb.r / 4.2); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2; add(tb.x + Math.cos(a) * (tb.r - 7), tb.y + Math.sin(a) * (tb.r - 7), ['cup', 'plate', 'cup', 'bowl'][i % 4]); }
      if (F === 'tower') add(tb.x, tb.y - 2, 'tower'); else add(tb.x, tb.y, ['teapot', 'vase', 'jug'][ti % 3]);
    } else {
      const rows = [tb.y + 7, tb.y + tb.h - 7], n = Math.floor((tb.w - 10) / 13);
      rows.forEach((y, ri) => { for (let i = 0; i < n; i++) { const x = tb.x + 5 + (i + 0.5) * (tb.w - 10) / n + (ri ? 3 : -3); let k = kinds[Math.floor(hsh(ti * 5 + ri, i) * kinds.length) % kinds.length];
        if (F === 'plates') k = ri ? 'stack' : 'plate'; if (F === 'cups' && ri === 0 && i % 3 === 1) k = 'teapot'; if (F === 'vases' && ri) k = i % 2 ? 'jug' : 'bowl'; add(x, y, k); } });
    }
    it.forEach((p) => { const K = KIND[p.k]; p.st = K[0]; p.dc = K[1]; p.hh = K[2]; });
    tb.items = it.sort((a, b) => a.y - b.y);
  }
  function setup(G) { return { t: 0, el: null, tabs: [], floor: [], fall: [], shards: [], prints: [], flour: [], rings: [], parts: [], carry: null, tgt: null, broken: 0, startT: 0, demoOver: false, done: false }; }
  function level(G, w, n) {
    const L = LV[n - 1]; w.L = L; G.goal = 1; G.limit = L.limit; w.done = false; w.broken = 0; w.startT = 0; w.carry = null; w.fall = []; w.shards = []; w.prints = []; w.flour = []; w.rings = []; w.parts = []; w.mark = null;
    w.tabs = L.tables.map(([x, y, tw, th, fill], i) => ({ x, y, w: tw, h: th, fill, cloth: CLOTHS[(i * 5 + n) % CLOTHS.length], key: y + th }));
    (L.round || []).forEach((r, i) => w.tabs.push({ x: r.c[0], y: r.c[1], r: r.c[2], fill: r.fill, cloth: CLOTHS[(i * 3 + n + 2) % CLOTHS.length], key: r.c[1] + r.c[2] * 0.5 }));
    w.tabs.forEach((tb, i) => fillTable(tb, n, i));
    w.floor = L.floor.map(([x, y], i) => ({ x, y, r: 9, w: 0, ph: i * 1.7, p: PATS[i % 3], dead: false }));
    // the piece of the day, at the front of its table
    let [ti, ix] = L.item, tb, it;
    G.rand(); G.rand();      // the generator's first draws lean high for small seeds; the third is fair
    if (typeof ti === 'number' && G.rand() < 0.5) { const t0 = w.tabs[ti], j = w.tabs.findIndex((q, k) => k !== ti && q.r === undefined && q.y === t0.y); if (j >= 0) { ti = j; ix = WW - ix; } }
    if (ti === 'r0') { tb = w.tabs.find((q) => q.r !== undefined); it = { x: tb.x, y: tb.y - tb.r + 8, k: 'gold', p: GOLD, ph: 0, w: 0, z: 0 }; tb.items = tb.items.filter((q) => Math.hypot(q.x - it.x, q.y - it.y) > 10); }
    else { tb = w.tabs[ti]; const fy = tb.y + tb.h - 7; tb.items = tb.items.filter((q) => Math.abs(q.x - ix) > 9 || Math.abs(q.y - fy) > 3); it = { x: ix, y: fy, k: L.want, p: L.want === 'gold' ? GOLD : '#2c54b8', ph: 0, w: 0, z: 0 }; }
    const K = KIND[it.k]; it.st = K[0]; it.dc = K[1]; it.hh = K[2]; it.tgt = true; it.hx = it.x; it.hy = it.y; it.tb = tb; tb.items.push(it); tb.items.sort((a, b) => a.y - b.y); w.tgt = it; w.tgtFloor = null;
    w.el = spawnEl(); w.owl = { x: 176, y: 136, h: 0, st: 'home', tx: 0, ty: 0, t: 0, flap: 0, face: 'calm', faint: 0, pi: 0, look: 0 };
    if (L.dust) { w.owl.st = 'patrol'; w.owl.x = L.dust[0][0]; w.owl.y = L.dust[0][1]; w.owl.h = 26; }
    w.cat = null; if (L.cat === 'ring') w.cat = { x: 220 + 82, y: 460, ring: true, a: 0, wait: 0, hissT: 0, see: 0, dir: 1, walk: 0 }; else if (L.cat) w.cat = { x: L.cat[0][0], y: L.cat[0][1], route: L.cat, i: 1, wait: 0, hissT: 0, see: 0, dir: 1, walk: 0 };
    // what is solid: the walls, the counter, the door, the tables and the floor vases (the planner's map is made from this)
    w.walls = [{ x: -60, y: -60, w: 74, h: 1020 }, { x: 426, y: -60, w: 74, h: 1020 }, { x: -60, y: -60, w: 560, h: FLOORY + 60 }, { x: -60, y: FRONT, w: 246, h: 80 }, { x: 254, y: FRONT, w: 246, h: 80 }, { x: 186, y: 888, w: 68, h: 40 }, { x: 96, y: 150, w: 160, h: 24, counter: true }];
    w.P = plan(w); G.repaint();
  }
  const spawnEl = () => ({ x: DX, y: 846, vx: 0, vy: 0, th: -Math.PI / 2, om: 0, rev: false, walk: 0, dist: 0, nextPrint: 0, pair: 0, floured: 0, ear: 0, blinkT: 2, pickT: 0, fright: 0, worry: 0 });
  function respawn(G, w) { w.el = spawnEl(); if (w.carry) restoreTgt(w); w.carry = null; const o = w.owl; if (o.st !== 'patrol') { o.st = 'back'; } }
  function restoreTgt(w) { const it = w.tgt; if (w.tgtFloor) return; it.x = it.hx; it.y = it.hy; it.w = 0; it.dead = false; if (!it.tb.items.includes(it)) { it.tb.items.push(it); it.tb.items.sort((a, b) => a.y - b.y); } }

  // ---------- one step ----------
  function update(G, w, dt) {
    const I = G.in, e = w.el; w.t += dt; w.startT += dt; if (!e) return;
    let sx = 0, sy = 0;
    if (I.down) { const l = Math.hypot(I.dx, I.dy); if (l > 5) { const m = Math.min(1, (l - 5) / 42); sx = I.dx / l * m; sy = I.dy / l * m; } }
    const kx = (KEY.r || I.right ? 1 : 0) - (KEY.l || I.left ? 1 : 0), ky = KEY.d - KEY.u; if (kx || ky) { const l = Math.hypot(kx, ky); sx = kx / l * 0.7; sy = ky / l * 0.7; }
    if (e.floured > 0) { sx = sy = 0; e.floured -= dt; if (e.floured <= 0) { respawn(G, w); return; } }
    if (w.done) { sx = 0; sy = 0.6; }
    stepEl(G, w, dt, sx, sy);
    stepItems(G, w, dt); stepOwl(G, w, dt); stepCat(G, w, dt); stepBits(G, w, dt);
    // reaching the piece: the trunk takes it; out of the door with it: the day is done
    const c = Math.cos(e.th), sn = Math.sin(e.th), hx = e.x + c * 30, hy = e.y + sn * 30;
    if (!w.carry && !w.done && e.floured <= 0) { const it = w.tgt, tx = w.tgtFloor ? w.tgtFloor.x : it.x, ty = w.tgtFloor ? w.tgtFloor.y : it.y;
      if (Math.hypot(hx - tx, hy - ty) < REACH) { w.carry = it; it.dead = true; it.tb.items = it.tb.items.filter((q) => q !== it); w.tgtFloor = null; e.pickT = 1; G.sfx('pick'); if (G.mode === 'play') G.callout('GOT IT!', 'green'); } }
    if (w.carry && !w.done && e.y > 842 && Math.abs(e.x - DX) < 28) { w.done = true; G.sfx('bell'); if (G.mode === 'play') { G.add(100, e.x, e.y - 60); { const sp = Math.max(0, Math.round((w.L.par * 2 - G.rt) * 10)), care = Math.max(0, 200 - 50 * w.broken); G.add(sp + care); if (sp) G.float('QUICK +' + sp, e.x, e.y - 80, 'cream'); if (care) G.float('CAREFUL +' + care, e.x, e.y - 100, 'cream'); } if (w.broken === 0) G.callout('NOT A CHIP!', 'gold'); if (G.hurtLv === 0) { G.add(100); G.float('NOT CAUGHT +100', e.x, e.y - 120, 'gold'); }      // what pays: a quick errand, a careful one, one nobody caught you on
      G.gain(1); } else w.demoOver = true; }
  }
  function stepEl(G, w, dt, sx, sy) {
    const e = w.el, vdx = sx * VMAX, vdy = sy * VMAX; let dvx = vdx - e.vx, dvy = vdy - e.vy; const dl = Math.hypot(dvx, dvy), lim = (Math.hypot(vdx, vdy) > Math.hypot(e.vx, e.vy) ? ACC : BRK) * dt;
    if (dl > lim) { dvx *= lim / dl; dvy *= lim / dl; } const ax = dvx / dt, ay = dvy / dt; e.vx += dvx; e.vy += dvy;
    const sp = Math.hypot(e.vx, e.vy), th0 = e.th;
    if (sp > 6) { const a = Math.atan2(e.vy, e.vx), d = angDiff(a, e.th);      // the body turns to where it walks; asked to go right back, it backs up instead of turning round
      if (e.rev) { if (Math.abs(d) < 1.8) e.rev = false; } else if (Math.abs(d) > 2.6) e.rev = true;
      const dd = e.rev ? angDiff(a + Math.PI, e.th) : d, mx = TURN * dt * Math.min(1, sp / 40); e.th += clamp(dd, -mx, mx); }
    e.om = angDiff(e.th, th0) / dt; e.x += e.vx * dt; e.y += e.vy * dt;
    collide(G, w, dt);
    e.walk += sp * dt / 7; e.dist += sp * dt; e.ear += dt * (1.6 + sp / 30);
    if (e.dist > e.nextPrint && sp > 10) { e.nextPrint = e.dist + 13; e.pair ^= 1; const c = Math.cos(e.th), s = Math.sin(e.th);
      for (const [lo, ll, ph] of LEGS) if ((ph === 0) === (e.pair === 0)) w.prints.push({ x: e.x + c * lo - s * ll, y: e.y + s * lo + c * ll, t: 0 }); if (w.prints.length > 60) w.prints.splice(0, w.prints.length - 60); }
    // the piece in the trunk sways with every start, stop and turn
    if (w.carry) { e.sway = (e.sway || 0) * 0.9 + (ax * -Math.sin(e.th) + ay * Math.cos(e.th)) * 0.0006 + e.om * 0.02; }
  }
  function collide(G, w, dt) {
    const e = w.el, hits = new Map(); let thud = 0;
    for (let it = 0; it < 3; it++) {
      for (const ci of circles(e)) {
        const ux = e.vx - e.om * (ci.y - e.y), uy = e.vy + e.om * (ci.x - e.x);      // how this part of the body moves, turning included
        const solid = (o, tb) => { const p = obPush(o, ci.x, ci.y, ci.r); if (!p) return; const vn = -(ux * p.nx + uy * p.ny);
          e.x += p.nx * p.pen; e.y += p.ny * p.pen; ci.x += p.nx * p.pen; ci.y += p.ny * p.pen; const vd = e.vx * p.nx + e.vy * p.ny; if (vd < 0) { e.vx -= p.nx * vd; e.vy -= p.ny * vd; }
          if (it === 0 && tb) { const tv = Math.abs(ux * -p.ny + uy * p.nx), h = hits.get(tb); if (!h || vn > h.J) hits.set(tb, { J: Math.max(0, vn), rub: tv, cx: p.cx, cy: p.cy, nx: p.nx, ny: p.ny }); }
          if (it === 0 && !tb && vn > 30) thud = Math.max(thud, vn); };
        for (const o of w.walls) solid(o, null);
        for (const tb of w.tabs) solid(tb, tb);
        for (const f of w.floor) { if (f.dead) continue; const p = obPush(f, ci.x, ci.y, ci.r); if (!p) continue; const vn = Math.max(0, -(ux * p.nx + uy * p.ny));      // a floor vase gives a little, and rocks
          e.x += p.nx * p.pen * 0.75; e.y += p.ny * p.pen * 0.75; f.x -= p.nx * p.pen * 0.25; f.y -= p.ny * p.pen * 0.25; const vd = e.vx * p.nx + e.vy * p.ny; if (vd < 0) { e.vx -= p.nx * vd * 0.8; e.vy -= p.ny * vd * 0.8; }
          if (it === 0) { f.w += (Math.max(0, vn - 4) / 55 + p.pen * 0.01) / KIND.fvase[0]; if (vn > 8) G.sfx('tink'); f.lastN = [-p.nx, -p.ny]; } }
      }
    }
    if (thud && G.mode === 'play') G.sfx('thud');
    for (const [tb, h] of hits) bump(G, w, tb, h, dt);
  }
  function bump(G, w, tb, h, dt) {
    const J = h.J, rub = h.rub; let loud = 0;
    for (const it of tb.items) { const d = Math.hypot(it.x - h.cx, it.y - h.cy), f = Math.max(0, 1 - d / 64); if (f <= 0) continue;
      const dw = (Math.max(0, J - 4) / 50 + rub * rub * dt / 1600) * f * f / it.st; it.w += dw; it.lastN = [h.nx, h.ny]; loud = Math.max(loud, dw); }
    if (loud > 0.05 && G.mode === 'play' && (w.tinkT || 0) < w.t) { G.sfx('tink'); w.tinkT = w.t + 0.12; }
    if (w.carry && J > DROP) drop(G, w);
  }
  function drop(G, w) {      // a hard bump while carrying: the piece leaves the trunk
    const e = w.el, it = w.carry, c = Math.cos(e.th), s = Math.sin(e.th); w.carry = null;
    w.fall.push({ k: it.k, p: it.p, x: e.x + c * 40, y: e.y + s * 40, h: 14, vx: c * 30, vy: s * 30, vh: 40, t: 0, tgt: true }); if (G.mode === 'play') G.callout('DROPPED IT!', 'red');
  }
  function topple(G, w, it, tb) {      // over the edge it goes, away from the bump
    it.dead = true; tb.items = tb.items.filter((q) => q !== it); const n = it.lastN || [0, 1];
    let dx = n[0], dy = n[1]; if (tb.r !== undefined) { const a = Math.atan2(it.y - tb.y, it.x - tb.x); dx = Math.cos(a); dy = Math.sin(a); } else if (Math.abs(dy) < 0.3) dy = it.y > tb.y + tb.h / 2 ? 1 : -1;
    const l = Math.hypot(dx, dy) || 1;
    if (it.k === 'tower') { G.sfx('bigcrash'); ['stack', 'cup', 'plate', 'cup', 'vase', 'cup', 'plate', 'stack'].forEach((k, i) => { const a = i / 8 * TAU + 0.4; w.fall.push({ k, p: PATS[i % PATS.length], x: it.x, y: it.y, h: TH + 6 + i * 2.4, vx: Math.cos(a) * 52, vy: Math.sin(a) * 52, vh: 50 + i * 6, t: 0 }); }); return; }
    w.fall.push({ k: it.k, p: it.p, x: it.x, y: it.y, h: TH + 2, vx: dx / l * 42, vy: dy / l * 42, vh: 40, t: 0 });
    for (const o of tb.items) { const d = Math.hypot(o.x - it.x, o.y - it.y); if (d < 15) o.w += 0.4 * (1 - d / 15) / o.st; }      // it knocks its neighbours as it goes
  }
  function stepItems(G, w, dt) {
    for (const tb of w.tabs) for (const it of tb.items.slice()) { it.w = Math.max(0, it.w - it.dc * dt); if (it.w > 1 && !it.tgt) topple(G, w, it, tb); else if (it.tgt) it.w = Math.min(it.w, 0.9); }
    for (const f of w.floor) { if (f.dead) continue; f.w = Math.max(0, f.w - 0.5 * dt); if (f.w > 1) { f.dead = true; const n = f.lastN || [1, 0]; w.fall.push({ k: 'fvase', p: f.p, x: f.x, y: f.y, h: 10, vx: n[0] * 36, vy: n[1] * 36, vh: 30, t: 0, big: true }); } }
    for (const f of w.fall) { f.t += dt; f.vh -= 520 * dt; f.h += f.vh * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.h <= 0) { f.gone = true;
        if (f.k === 'gold') { w.tgtFloor = { x: f.x, y: f.y }; G.sfx('thud'); continue; }      // gold does not break: it lies where it fell
        shatter(G, w, f); if (f.tgt) restoreTgt(w); } }
    w.fall = w.fall.filter((f) => !f.gone);
  }
  function shatter(G, w, f) {
    const n = f.big || f.k === 'fvase' ? 22 : 12; G.sfx(f.big ? 'bigcrash' : 'crash'); G.shake(f.big ? 4 : 2, 0.2);
    for (let i = 0; i < n; i++) { const a = G.rnd(0, TAU), v = G.rnd(20, f.big ? 110 : 80); w.parts.push({ x: f.x, y: f.y, h: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vh: G.rnd(40, 130), c: i % 3 === 0 ? f.p : CHINA, life: 2, shard: true }); }
    w.rings.push({ x: f.x, y: f.y, t: 0 }); w.broken += 1; if (G.mode === 'play') { G.score = Math.max(0, G.score - 15); if (G.callT <= 0.3) G.callout(G.pick(['CRASH!', 'SMASH!', 'OOPS!']), 'red'); }
    owlHear(G, w, f.x, f.y);
  }
  function stepBits(G, w, dt) {
    for (const p of w.parts) { p.life -= dt; if (p.shard) { p.vh -= 520 * dt; p.h += p.vh * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.h <= 0) { p.gone = true; if (w.shards.length < 500) w.shards.push({ x: p.x, y: p.y, c: p.c, s: G.rand() < 0.4 ? 2 : 1 }); } } else { p.x += p.vx * dt; p.y += p.vy * dt; p.h += (p.vh || 0) * dt; } }
    w.parts = w.parts.filter((p) => !p.gone && p.life > 0);
    for (const q of w.prints) q.t += dt; w.prints = w.prints.filter((q) => q.t < 6);
    for (const r of w.rings) r.t += dt; w.rings = w.rings.filter((r) => r.t < 0.8);
    for (const f of w.flour) f.t += dt; w.flour = w.flour.filter((f) => f.t < 12);
    const e = w.el; e.pickT = Math.max(0, e.pickT - dt); e.blinkT -= dt; if (e.blinkT < -0.12) e.blinkT = 2 + HD.hash(w.t, 3) * 3;
  }

  // ---------- Madame Hoot: she hears every crash, flies to it and throws flour over the spot ----------
  function owlHear(G, w, x, y) { const o = w.owl; if (!o || o.faint) return; if (o.st === 'home' || o.st === 'patrol' || o.st === 'back') G.sfx('hoot'); o.chase = 0; o.st = 'fly'; o.tx = x; o.ty = y; o.t = 0; w.mark = { x, y }; }
  function caught(G, w, why) { const e = w.el; if (e.floured > 0 || w.done) return; e.floured = 1.7; e.vx = e.vy = 0; G.sfx('trumpet'); G.shake(4, 0.35); if (G.mode === 'play') G.hurt(why); else w.demoOver = true; }
  function inFlour(w, x, y, r) { return circles(w.el).some((c) => Math.hypot(c.x - x, c.y - y) < r + c.r * 0.4); }
  function stepOwl(G, w, dt) {
    const o = w.owl, L = w.L; if (!o) return; o.t += dt; o.heard = Math.max(0, (o.heard || 0) - dt); o.flap += dt * (o.h > 8 ? 14 : 2); o.look = Math.sin(w.t * 0.7) * 0.8;
    const fly = (tx, ty, th, v) => { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy), st = v * dt; o.h += (th - o.h) * Math.min(1, dt * 4); if (d <= st) { o.x = tx; o.y = ty; return true; } o.x += dx / d * st; o.y += dy / d * st; o.dir = dx < 0 ? -1 : 1; return false; };
    if (o.st === 'home') { o.face = 'calm'; o.h += (0 - o.h) * Math.min(1, dt * 5); }
    else if (o.st === 'fly') { o.face = 'focus'; if (fly(o.tx, o.ty, 44, OWLV)) { o.st = 'search'; o.t = 0; } }
    else if (o.st === 'search') { o.face = 'focus'; o.look = Math.sin(o.t * 6) * 1; const e = w.el, sp = Math.hypot(e.vx, e.vy);
      if (sp > 25 && e.floured <= 0 && (o.chase || 0) < 2 && Math.hypot(e.x - o.x, e.y - o.y) < EAR) { o.st = 'fly'; o.tx = e.x; o.ty = e.y; o.t = 0; o.heard = 0.8; o.chase = (o.chase || 0) + 1; w.mark = { x: e.x, y: e.y }; G.sfx('hoot'); }      // footsteps (tiptoeing is quiet): she follows the sound, twice at most
      else if (o.t > 0.55) { o.st = 'throw'; o.t = 0; w.flour.push({ x: o.tx, y: o.ty, t: 0 }); G.sfx('puff'); } }
    else if (o.st === 'throw') { o.face = 'angry'; if (o.t > 0.42 && !o.checked) { o.checked = true; if (inFlour(w, o.tx, o.ty, FLOUR)) caught(G, w, 'FLOURED!'); }
      if (o.t > 0.9) { o.checked = false; o.st = 'back'; w.mark = null; } }
    else if (o.st === 'back') { o.face = 'calm'; if (L.dust) { const p = L.dust[o.pi]; if (fly(p[0], p[1], 26, OWLV * 0.8)) o.st = 'patrol'; } else if (fly(176, 136, 0, OWLV * 0.8)) o.st = 'home'; }
    else if (o.st === 'patrol') { o.face = 'happy'; const p = L.dust[(o.pi + 1) % L.dust.length]; if (fly(p[0], p[1], 26, 60)) o.pi = (o.pi + 1) % L.dust.length;
      if (w.t % 0.08 < dt) w.parts.push({ x: o.x + G.rnd(-14, 14), y: o.y + G.rnd(-8, 8), h: G.rnd(8, 22), vx: G.rnd(-10, 10), vy: G.rnd(-6, 6), vh: -6, c: '#e8e0e8', life: 1.2 });
      if (inFlour(w, o.x, o.y, 26)) { caught(G, w, 'DUSTED!'); } }
  }
  // ---------- Biscuit: cats see what nobody else can, and say so ----------
  function stepCat(G, w, dt) {
    const c = w.cat; if (!c) return; const e = w.el, d = Math.min(...circles(e).map((q) => Math.hypot(q.x - c.x, q.y - c.y) - q.r));
    c.hissT = Math.max(0, c.hissT - dt);
    if (d < 46 && e.floured <= 0 && !w.done) { c.see = Math.min(1, c.see + dt * 4); c.dir = e.x < c.x ? -1 : 1; if (c.see >= 1 && c.hissT <= 0) { c.hissT = 2; G.sfx('hiss'); owlHear(G, w, c.x, c.y); if (G.mode === 'play') G.callout('HISSS!', 'red'); } return; }
    c.see = Math.max(0, c.see - dt * 2); if (c.wait > 0) { c.wait -= dt; return; }
    if (c.ring) { c.a += dt * 0.4; const nx = 220 + Math.cos(c.a) * 82, ny = 460 + Math.sin(c.a) * 82; c.dir = nx < c.x ? -1 : 1; c.x = nx; c.y = ny; c.walk += dt * 6; if ((c.a % (TAU / 3)) < dt * 0.4) c.wait = 1.4; return; }
    const p = c.route[c.i], dx = p[0] - c.x, dy = p[1] - c.y, l = Math.hypot(dx, dy), st = 30 * dt; c.walk += dt * 6;
    if (l <= st) { c.x = p[0]; c.y = p[1]; c.i = (c.i + 1) % c.route.length; c.wait = 1.6; } else { c.x += dx / l * st; c.y += dy / l * st; if (Math.abs(dx) > 1) c.dir = dx < 0 ? -1 : 1; }
  }
  function idle(G, w, dt) {      // between days and at the end: the elephant walks out, the owl sees a teapot float through the door
    if (G.mode === 'title' || !w.el) return; w.t += dt; const e = w.el; if (w.done) { e.y += 40 * dt; e.walk += 40 * dt / 7; if (w.owl) w.owl.faint = Math.min(1, w.owl.faint + dt * 1.5); }
    stepBits(G, w, dt); for (const f of w.fall) { f.vh -= 520 * dt; f.h = Math.max(0, f.h + f.vh * dt); }
  }

  // ---------- drawing: the china ----------
  const ptick = (b, x, y, ramp, sh, id) => b.put(x, y, ramp, sh, id);
  function piece(b, k, x, y, u, p, ox, id) {      // (x, y): the middle of its foot on the screen; u: pixels a unit; ox: how far the top sways
    const CH = k === 'gold' ? GOLD : CHINA, X = x + ox, por = (cx) => (px) => (px > cx + 1.3 * u ? 5 : px < cx - 1.8 * u ? 3 : 4);
    const lit = (px, py, nx, ny) => (nx * 0.6 - ny * 0.7 > 0.4 ? 5 : nx < -0.5 ? 3 : 4);
    if (k === 'cup') { b.ell(x, y - 0.6 * u, 4.6 * u, 1.6 * u, CH, (px, py, nx, ny) => (ny < 0 ? 4 : 3), id); b.poly([[X - 3.3 * u, y - 5.8 * u], [X + 3.3 * u, y - 5.8 * u], [X + 2.1 * u, y - 1 * u], [X - 2.1 * u, y - 1 * u]], CH, por(X), id);
      b.ell(X + 3.8 * u, y - 3.6 * u, 1.3 * u, 1.4 * u, CH, 4, id); b.rect(X - 3 * u, y - 4.4 * u, 6 * u, Math.max(1, 0.9 * u), p, 3, id); b.ell(X, y - 5.8 * u, 3.3 * u, 1 * u, '#9a5a2c', (px, py, nx, ny) => (ny < -0.2 ? 4 : 2), id); }
    else if (k === 'teapot' || k === 'gold') { b.ell(X - 6 * u, y - 5 * u, 1.8 * u, 2.6 * u, CH, 3, id); HD.tube(b, X + 4.4 * u, y - 3.6 * u, X + 8.4 * u, y - 8 * u, 1.5 * u, 0.9 * u, CH, 3, id); b.ell(X, y - 4.4 * u, 5.6 * u, 4.4 * u, CH, lit, id);
      b.ell(X, y - 8.8 * u, 3 * u, 1.3 * u, CH, 5, id); b.ell(X, y - 10.2 * u, 1.1 * u, 1.1 * u, k === 'gold' ? '#fff0a0' : p, 4, id); if (k !== 'gold') { b.rect(X - 5 * u, y - 4.6 * u, 10 * u, Math.max(1, 0.9 * u), p, 3, id); [-2.6, 0, 2.6].forEach((dx) => b.ell(X + dx * u, y - 2.4 * u, 0.8 * u, 0.8 * u, p, 3, id)); } }
    else if (k === 'plate') { b.rect(x - 0.5 * u, y - 1.2 * u, Math.max(1, u), 1.2 * u, '#9a7a5a', 2, id); b.ell(X, y - 6 * u, 5.4 * u, 5.4 * u, CH, lit, id);
      for (let a = 0; a < 28; a++) ptick(b, X + Math.cos(a / 28 * TAU) * 4.2 * u, y - 6 * u + Math.sin(a / 28 * TAU) * 4.2 * u, p, 3, id); b.ell(X, y - 6 * u, 1.7 * u, 1.7 * u, p, 3, id); }
    else if (k === 'stack') { for (let i = 0; i < 4; i++) { const yy = y - 0.8 * u - i * 1.3 * u, xx = x + ox * i / 3; b.ell(xx, yy, 5.2 * u, 1.6 * u, CH, (px, py, nx, ny) => (ny < -0.2 ? 5 : 3), id); b.rect(xx - 5 * u, yy + 0.6 * u, 10 * u, Math.max(1, 0.5 * u), p, 3, id); } }
    else if (k === 'bowl') { b.ell(X, y - 2.6 * u, 6 * u, 2.8 * u, CH, (px, py, nx, ny) => (ny < -0.1 ? -9 : nx > 0.4 ? 5 : nx < -0.5 ? 3 : 4), id); b.ell(X, y - 2.8 * u, 6 * u, 1.5 * u, CH, (px, py, nx, ny) => (ny < 0 ? 5 : 3), id); b.rect(X - 4.6 * u, y - 1.6 * u, 9.2 * u, Math.max(1, 0.8 * u), p, 3, id); }
    else if (k === 'jug') { b.ell(X, y - 4 * u, 3.8 * u, 4 * u, CH, lit, id); b.rect(X - 2.4 * u, y - 9.4 * u, 4.8 * u, 2.6 * u, CH, (px) => (px > X ? 5 : 4), id); b.poly([[X + 2.2 * u, y - 9.4 * u], [X + 4.4 * u, y - 10.2 * u], [X + 2.2 * u, y - 7.8 * u]], CH, 4, id);
      b.ell(X - 4.4 * u, y - 5.6 * u, 1.4 * u, 2.4 * u, CH, 3, id); b.rect(X - 3.6 * u, y - 4.6 * u, 7.2 * u, Math.max(1, 0.9 * u), p, 3, id); }
    else if (k === 'vase') { b.ell(X * 1, y - 6 * u, 4.5 * u, 6 * u, CH, lit, id); const X2 = x + ox * 1.5; b.rect(X2 - 1.8 * u, y - 15.6 * u, 3.6 * u, 4.6 * u, CH, (px) => (px > X2 ? 5 : 4), id); b.ell(X2, y - 15.6 * u, 2.7 * u, 1 * u, CH, 5, id);
      b.rect(X - 4.3 * u, y - 7.4 * u, 8.6 * u, Math.max(1, 1.1 * u), p, 3, id); b.rect(X - 3.4 * u, y - 3.4 * u, 6.8 * u, Math.max(1, 0.7 * u), p, 3, id); [-1.8, 1.8].forEach((dx) => b.ell(X + dx * u, y - 10 * u, 0.7 * u, 1.3 * u, p, 3, id)); }
    else if (k === 'stand') { b.rect(x - 0.8 * u, y - 5 * u, 1.6 * u, 5 * u, CH, 4, id); b.ell(x, y - 0.6 * u, 3.4 * u, 1.2 * u, CH, 3, id); b.ell(X, y - 5.6 * u, 6.6 * u, 1.8 * u, CH, (px, py, nx, ny) => (ny < 0 ? 5 : 3), id);
      b.rect(X - 4.4 * u, y - 11.6 * u, 8.8 * u, 5.6 * u, '#f0a0b4', (px) => (px > X + 1.5 * u ? 5 : 4), id); b.ell(X, y - 11.6 * u, 4.4 * u, 1.4 * u, '#fff4ec', 5, id); b.rect(X - 4.4 * u, y - 9 * u, 8.8 * u, Math.max(1, 0.8 * u), '#fff4ec', 5, id); b.ell(X, y - 13 * u, 1.2 * u, 1.2 * u, '#e02a3a', 4, id); }
    else if (k === 'fvase') { b.ell(X, y - 14 * u, 8.6 * u, 13 * u, CH, lit, id); const X2 = x + ox * 1.4; b.rect(X2 - 3.4 * u, y - 32 * u, 6.8 * u, 7 * u, CH, (px) => (px > X2 + u ? 5 : 4), id); b.ell(X2, y - 32 * u, 4.6 * u, 1.6 * u, CH, 5, id);
      b.rect(X - 8 * u, y - 18 * u, 16 * u, 2 * u, p, 3, id); b.rect(X - 7 * u, y - 7 * u, 14 * u, Math.max(1, u), p, 3, id); for (let i = -2; i <= 2; i++) b.ell(X + i * 3 * u, y - 12 * u + (i % 2) * 1.6 * u, 1.1 * u, 1.6 * u, p, 3, id); }
    else if (k === 'tower') { const v = u * 1.35; piece(b, 'stack', x, y, v * 1.5, p, ox * 0.15, id); for (let i = -2; i <= 2; i++) piece(b, 'cup', x + i * 5.4 * v + ox * 0.3, y - 7 * v, v * 0.95, PATS[(i + 3) % 5], ox * 0.15, id);
      piece(b, 'stack', x + ox * 0.55, y - 14 * v, v * 1.15, '#e07890', ox * 0.1, id); for (let i = -1; i <= 1; i += 2) piece(b, 'teapot', x + i * 6 * v + ox * 0.7, y - 19 * v, v * 0.7, '#2c54b8', ox * 0.1, id);
      piece(b, 'plate', x + ox * 0.8, y - 20 * v, v * 0.9, '#3a66c8', ox * 0.1, id); piece(b, 'vase', x + ox, y - 26 * v, v * 0.8, '#2c54b8', ox * 0.3, id); }
  }
  // a table: legs under a cloth with a scalloped drop, the pieces on top, back row first
  function table(G, w, g, NB, tb) {
    const s = g.K, t = w.t, id = G.id();
    if (tb.r !== undefined) { const X = g.X(tb.x), Y = g.Y(tb.y);
      HD.shadow(NB, X, Y + 2 * s, (tb.r + 2) * s, 5 * s); NB.rect(Math.round(X - 3 * s), Math.round(Y - 8 * s), Math.round(6 * s), Math.round(8 * s), WOODD, 2, id);
      NB.ell(X, Y - (TH - 8) * s, tb.r * s, tb.r * s, tb.cloth, (px, py, nx, ny) => (Math.floor((Math.atan2(ny, nx) + 9) * 5) % 2 ? 3 : 2), id);
      NB.ell(X, Y - TH * s, tb.r * s, tb.r * s, tb.cloth, (px, py, nx, ny) => (nx * nx + ny * ny > 0.86 ? 5 : nx * 0.5 - ny * 0.6 > 0.45 ? 5 : 4), id);
    } else { const x0 = g.X(tb.x), x1 = g.X(tb.x + tb.w), yt = g.Y(tb.y - TH), yf = g.Y(tb.y + tb.h - TH), yd = g.Y(tb.y + tb.h - TH + 6), yb = g.Y(tb.y + tb.h);
      HD.shadow(NB, (x0 + x1) / 2, yb, (x1 - x0) / 2 + 2 * s, 3 * s);
      [tb.x + 3, tb.x + tb.w - 6].forEach((lx) => NB.rect(Math.round(g.X(lx)), Math.round(yd), Math.round(3 * s), Math.round(yb - yd), WOODD, 2, id));
      NB.rect(Math.round(x0 - s), Math.round(yf), Math.round(x1 - x0 + 2 * s), Math.round(yd - yf), tb.cloth, (px) => (Math.floor((px - x0) / (5 * s)) % 2 ? 3 : 2), id);
      for (let xx = tb.x; xx <= tb.x + tb.w; xx += 5) NB.ell(g.X(xx + 1.5), yd, 2.6 * s, 1.6 * s, tb.cloth, (px, py, nx, ny) => (ny < 0 ? -9 : 2), id);
      NB.rect(Math.round(x0 - s), Math.round(yt), Math.round(x1 - x0 + 2 * s), Math.round(yf - yt), tb.cloth, (px, py) => (py < yt + s * 1.2 || px > x1 - 1.5 * s ? 5 : 4), id);
      NB.rect(Math.round(x0 - s), Math.round(yf - s), Math.round(x1 - x0 + 2 * s), Math.max(1, Math.round(s)), 'white', 5, id); }
    NB.outline(id); delete NB.box[id];
    for (const it of tb.items) { const ox = Math.sin(t * 22 + it.ph) * Math.min(1, it.w) * 1.8 * s, pid = G.id(); piece(NB, it.k, g.X(it.x), g.Y(it.y - TH), s, it.p, ox, pid); NB.outline(pid); delete NB.box[pid];
      if (it.tgt) sparkle(NB, g.X(it.x), g.Y(it.y - TH - it.hh - 3), s, t); }
  }
  function sparkle(b, x, y, s, t) { const k = (t * 1.3) % 1, r = (2 + k * 3) * s; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, 'gold', 5, 0, 1); } b.rect(Math.round(x - s / 2), Math.round(y - 2.5 * s), Math.max(1, Math.round(s)), Math.round(5 * s), 'gold', 5, 0, 1); b.rect(Math.round(x - 2.5 * s), Math.round(y - s / 2), Math.round(5 * s), Math.max(1, Math.round(s)), 'gold', 5, 0, 1); }
  function counter(G, w, g, NB) {      // the counter: panelled front, polished top, the brass till, the bell, paper bags
    const s = g.K, id = G.id(), x0 = 96, y0 = 150, cw = 160, ch = 24, CH = 26;
    NB.rect(Math.round(g.X(x0)), Math.round(g.Y(y0 + ch - CH)), Math.round(cw * s), Math.round(CH * s), WOODD, (px, py) => { const u = (px - g.X(x0)) / s % 26; return u < 1.2 || u > 24.8 ? 1 : py < g.Y(y0 + ch - CH) + 3 * s ? 3 : 2; }, id);
    NB.rect(Math.round(g.X(x0 - 2)), Math.round(g.Y(y0 - CH)), Math.round((cw + 4) * s), Math.round(ch * s), TOPW, (px, py) => (py < g.Y(y0 - CH) + 1.5 * s ? 5 : px > g.X(x0 + cw - 8) ? 5 : 4), id);
    NB.outline(id); delete NB.box[id]; const top = (x, yy) => [g.X(x), g.Y(yy - CH)], k = G.id();
    { const [x, y] = top(214, 162); NB.rect(Math.round(x - 11 * s), Math.round(y - 14 * s), Math.round(22 * s), Math.round(14 * s), GOLD, (px) => (px > x + 5 * s ? 5 : 4), k); NB.rect(Math.round(x - 8 * s), Math.round(y - 20 * s), Math.round(16 * s), Math.round(7 * s), GOLD, 3, k); NB.rect(Math.round(x - 6 * s), Math.round(y - 19 * s), Math.round(12 * s), Math.round(4 * s), '#3a2a1a', 1, k);
      for (let i = 0; i < 6; i++) NB.rect(Math.round(x - 8 * s + (i % 3) * 6 * s), Math.round(y - 11 * s + Math.floor(i / 3) * 4 * s), Math.round(4 * s), Math.round(2.4 * s), 'white', 4, k); }
    { const [x, y] = top(118, 160); NB.ell(x, y - 3 * s, 4.4 * s, 3.4 * s, GOLD, (px, py, nx, ny) => (ny > 0.3 ? -9 : nx > 0.2 ? 5 : 4), k); NB.ell(x, y - 0.6 * s, 5 * s, 1.2 * s, '#9a6a2a', 3, k); NB.ell(x, y - 6.4 * s, 1 * s, 1 * s, GOLD, 4, k); }
    { const [x, y] = top(152, 160); NB.rect(Math.round(x - 7 * s), Math.round(y - 3 * s), Math.round(14 * s), Math.round(3 * s), '#d8b884', (px, py) => ((py / s) % 1.5 < 0.75 ? 4 : 3), k); }
    { const [x, y] = top(244, 158); NB.ell(x, y - 3.6 * s, 2.6 * s, 3.6 * s, '#5aae8a', 3, k); [[-2.4, -9], [0, -11], [2.4, -9], [-1, -12.5]].forEach(([dx, dy], i) => NB.ell(x + dx * s, y + dy * s, 2 * s, 2 * s, i % 2 ? '#f0d040' : '#ec6a7a', 4, k)); }
    NB.outline(k); delete NB.box[k];
  }

  // ---------- Madame Hoot (x, y: where her feet are, on the screen) ----------
  function owl(G, w, b, x, y, s, o) {
    const id = G.id(), t = w.t, fl = o.h > 8, f = o.faint, ex = f > 0.5 ? 'dizzy' : o.face;
    if (f > 0) { y += f * 6 * s; }
    if (fl) { const a = Math.sin(o.flap) * 0.9; [-1, 1].forEach((sd) => { const wx = x + sd * 8 * s, wy = y - 13 * s; b.poly([[wx, wy - 3 * s], [wx + sd * 22 * s, wy - 4 * s - a * 12 * s], [wx + sd * 18 * s, wy + 4 * s - a * 6 * s], [wx, wy + 5 * s]], OWLC, (px) => (Math.floor(Math.abs(px - wx) / (4 * s)) % 2 ? 3 : 4), id); }); }
    B.blob(b, x, y - 11 * s, 9 * s, 11 * s, OWLC, 2, id); b.ell(x, y - 8 * s, 6 * s, 7.6 * s, OWLW, (px, py, nx, ny) => (nx > 0.3 ? 5 : 4), id);
    for (let i = 0; i < 6; i++) b.put(x + (-3 + (i % 3) * 3) * s, y - (5 + Math.floor(i / 3) * 4) * s, '#8a6a4a', 2, id);
    if (!fl) [-1, 1].forEach((sd) => b.ell(x + sd * 7.6 * s, y - 10 * s, 2.8 * s, 6.6 * s, OWLC, sd > 0 ? 3 : 2, id));
    const lk = o.look || 0; b.ell(x - 2.6 * s + lk * s, y - 17.5 * s, 4.4 * s, 5 * s, OWLW, 5, id); b.ell(x + 2.6 * s + lk * s, y - 17.5 * s, 4.4 * s, 5 * s, OWLW, 5, id);
    for (let k = 0; k < 7; k++) b.ell(x + (-6 + k * 2) * s, y - 7 * s + (k % 2) * 0.6 * s, 1.4 * s, 1.2 * s, 'white', 5, id);
    [-1, 1].forEach((sd) => b.ell(x + sd * 2.6 * s, y - 0.6 * s, 1.6 * s, 0.9 * s, '#b0a8a0', 3, id));
    b.outline(id);
    B.eyes(b, x + lk * s, y - 17.4 * s, 2.1 * s, 5 * s, ex, { iris: '#2a1810', look: [lk * 0.6, 0.1], skin: OWLW, skinSh: 4, id, blink: Math.sin(t * 1.3 + 1) > 0.985 });
    [-1, 1].forEach((sd) => { const cx = x + lk * s + sd * 2.5 * s, cy = y - 17.4 * s; for (let a = 0; a < 20; a++) b.put(cx + Math.cos(a / 20 * TAU) * 3 * s, cy + Math.sin(a / 20 * TAU) * 3.1 * s, GOLD, 4, id); });
    b.poly([[x - 1.2 * s + lk * s, y - 14.6 * s], [x + 1.2 * s + lk * s, y - 14.6 * s], [x + lk * s, y - 12 * s]], '#e8b8a0', 4, id);
    if (o.st === 'fly' || o.st === 'search' || o.st === 'throw') { const bx = x + 10 * s, by = y - 6 * s; b.rect(Math.round(bx - 3 * s), Math.round(by - 5 * s), Math.round(6 * s), Math.round(7 * s), '#e84a3a', (px) => (px > bx ? 4 : 3), id); b.rect(Math.round(bx - 3 * s), Math.round(by - 5 * s), Math.round(6 * s), Math.max(1, Math.round(s)), 'white', 5, id); }
    if (o.st === 'patrol' || (w.L && w.L.dust)) { const bx = x - 11 * s, by = y - 8 * s; b.line(bx, by, bx - 4 * s, by - 10 * s, '#7a4626', 2, Math.max(1, Math.round(s)), id); for (let k = 0; k < 6; k++) b.ell(bx - 4 * s + Math.cos(k + t * 9) * 2.4 * s, by - 13 * s + Math.sin(k * 1.7) * 2 * s, 1.8 * s, 1.8 * s, '#f0a0c0', 4, id); }
    if (o.st === 'home' && !f) { const bx = x + 9 * s, by = y - 7 * s + Math.sin(t * 3) * s; b.ell(bx, by, 3 * s, 2.4 * s, CHINA, 4, id); b.rect(Math.round(bx - 2 * s), Math.round(by - 3 * s + Math.sin(t * 6) * 1.5 * s), Math.round(4 * s), Math.round(2.4 * s), 'white', 5, id); }
  }
  // ---------- Biscuit the cat (x, y: her feet, on the screen) ----------
  function cat(G, w, b, x, y, s, c) {
    const id = G.id(), d = c.dir || 1, h = c.see, st = Math.sin(c.walk) * (c.see ? 0 : 1);
    HD.shadow(b, x, y, 9 * s, 2 * s);
    [[-5, 0], [-3, 1], [4, 0], [6, 1]].forEach(([lx, ph]) => { const sw = (ph ? -st : st) * 2 * s; HD.tube(b, x + lx * d * s, y - 5 * s - h * 3 * s, x + lx * d * s + sw * d, y, 1.4 * s, 1.1 * s, CATC, 2, id); });
    HD.tube(b, x - 8 * d * s, y - 8 * s - h * 3 * s, x - (12 + h * 2) * d * s, y - (16 + h * 4) * s + Math.sin(w.t * 3) * 2 * s, (1.4 + h * 1.4) * s, (1 + h * 1.6) * s, CATC, 3, id);
    b.ell(x, y - (7 + h * 3) * s, 8 * s, (4.4 + h * 1.6) * s, CATC, (px, py, nx, ny) => (Math.floor((px - x) / (3 * s)) % 3 === 0 && ny < 0.2 ? 2 : ny > 0.4 ? 4 : 3), id);
    const hx = x + 8 * d * s, hy = y - (11 + h * 2) * s;
    [-1, 1].forEach((sd) => b.poly([[hx + sd * 1.6 * s, hy - 3 * s], [hx + sd * 4.4 * s, hy - 7.6 * s], [hx + sd * 4.6 * s, hy - 1.6 * s]], CATC, 3, id));
    b.ell(hx, hy, 4.8 * s, 4.2 * s, CATC, (px, py, nx, ny) => (nx * d > 0.3 ? 4 : 3), id); b.ell(hx + d * 1.2 * s, hy + 1.8 * s, 2.4 * s, 1.6 * s, '#fff0dc', 5, id); b.outline(id);
    B.eyes(b, hx + d * 0.6 * s, hy - 0.8 * s, 1.3 * s, 3.6 * s, h > 0.5 ? 'angry' : 'calm', { iris: '#5ac84a', look: [d * 0.6, 0], skin: CATC, skinSh: 3, id, pupil: h > 0.5 ? 0.15 : 0.35 });
    if (h > 0.5) B.mouth(b, hx + d * 1.2 * s, hy + 2.4 * s, 2.6 * s, 'teeth', { id }); else b.put(hx + d * 1.2 * s, hy + 1.4 * s, '#e07890', 4, id);
  }

  // ---------- the elephant: glass. What is behind it shows through, bent; a bright rim on the lit side, a dark one below ----------
  const MB = HD.Buf(W, H, true), SNR = new Int16Array(W * H), SNS = new Int8Array(W * H), SNE = new Uint8Array(W * H);
  function elShape(e, g, s, carry) {      // the silhouette into the mask, part by part from the back of the room forward: body and legs (1), head and trunk (3), ears (2, 4)
    const c = Math.cos(e.th), sn = Math.sin(e.th), P = (o, l, h) => [g.X(e.x + c * o - sn * l), g.Y(e.y + (sn * o + c * l) * 0.66 - h)], fy = (o, l) => e.y + sn * o + c * l, parts = [];      // depth drawn a little shorter than it is, so a body walking up the screen is not a column
    const stad = (o, l, r, h0, h1, id) => { const [x0, y0] = P(o, l, h0), [, y1] = P(o, l, h1); MB.ell(x0, y0, r * s, r * s, 'white', 0, id); MB.ell(x0, y1, r * s, r * s, 'white', 0, id); MB.rect(Math.round(x0 - r * s), Math.round(y1), Math.round(2 * r * s), Math.round(y0 - y1) + 1, 'white', 0, id); };
    parts.push([fy(0, 0), () => {
      for (const [lo, ll, ph] of LEGS) { const sw = Math.sin(e.walk + ph) * 3.4, [fx, fy0] = P(lo + sw, ll, 0), [, ky] = P(lo + sw * 0.5, ll, 14); MB.rect(Math.round(fx - 4.4 * s), Math.round(ky), Math.round(8.8 * s), Math.round(fy0 - ky), 'white', 0, 1); MB.ell(fx, fy0, 4.6 * s, 2 * s, 'white', 0, 1); }
      for (const [o, r, h1] of [[-13, 17, 26], [0, 18, 28], [13, 17, 27]]) stad(o, 0, r, 13, h1, 1);
      const tw = Math.sin(e.walk * 0.5) * 3, [tx0, ty0] = P(-29, 0, 24), [tx1, ty1] = P(-35, tw, 10); HD.tube(MB, tx0, ty0, tx1, ty1, 1.6 * s, 1.1 * s, 'white', 0, 1); MB.ell(tx1, ty1, 1.8 * s, 2.6 * s, 'white', 0, 1); }]);
    const sw = Math.sin(e.walk * 0.7) * 2 + (carry ? 0 : Math.sin(e.ear * 0.8) * 1.5), [k2x, k2y] = P(carry ? 47 : 45, sw * 1.4, carry ? 19 : 2);
    parts.push([fy(27, 0), () => { stad(27, 0, 12, 19, 30, 3); const [k0x, k0y] = P(36, 0, 21), [k1x, k1y] = P(43, sw, carry ? 14 : 9);
      HD.tube(MB, k0x, k0y, k1x, k1y, 4.8 * s, 3.4 * s, 'white', 0, 3); HD.tube(MB, k1x, k1y, k2x, k2y, 3.4 * s, 2.6 * s, 'white', 0, 3); }]);
    const fl = 0.8 + Math.sin(e.ear) * 0.18; [-1, 1].forEach((sd, k) => parts.push([fy(20, sd * 14), () => { const [ex, ey] = P(20, sd * 14, 26); MB.ell(ex, ey, 12 * s * fl, 14.5 * s, 'white', 0, k ? 4 : 2); }]));
    parts.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    const [eyx, eyy] = P(32, 0, 30); return { eye: [eyx, eyy], tip: [k2x, k2y] };
  }
  function glass(G, w, NB, floured) {      // inside, a step lighter than the shop behind it: you can almost see it
    const bx = [MB.box[1], MB.box[2], MB.box[3], MB.box[4]].filter(Boolean); if (!bx.length) return; const ax0 = Math.min(...bx.map((q) => q[0])), ay0 = Math.min(...bx.map((q) => q[1])), ax1 = Math.max(...bx.map((q) => q[2])), ay1 = Math.max(...bx.map((q) => q[3])), x0 = Math.max(2, ax0 - 2), y0 = Math.max(2, ay0 - 2), x1 = Math.min(W - 3, ax1 + 2), y1 = Math.min(H - 3, ay1 + 2), t = w.t;
    for (let y = y0; y <= y1; y++) { const o = y * W; SNR.set(NB.R.subarray(o + x0, o + x1 + 1), o + x0); SNS.set(NB.S.subarray(o + x0, o + x1 + 1), o + x0); SNE.set(NB.EM.subarray(o + x0, o + x1 + 1), o + x0); }
    const M = MB.ID, gl = HD.RI[GLASS], fr = HD.RI[FLOURC], ink = HD.RI['#8a8070'];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, m = M[i]; if (!m) continue;
      const ur = M[i + 1] !== m || M[i - W] !== m, dl = M[i - 1] !== m || M[i + W] !== m, ur2 = M[i + 2 - 2 * W] !== m, dl2 = M[i - 2 + 2 * W] !== m;
      if (floured) { NB.R[i] = dl && !ur ? ink : fr; NB.S[i] = dl && !ur ? 2 : ur ? 5 : ur2 ? 5 : dl2 ? 3 : 4; NB.EM[i] = 0; NB.ID[i] = 0; continue; }
      if (ur) { NB.R[i] = gl; NB.S[i] = 5; NB.EM[i] = 0; NB.ID[i] = 0; continue; }
      const ox = Math.round(1.7 * Math.sin(y * 0.19 + t * 2.3 + m * 1.7)), oy = Math.round(1.2 * Math.sin(x * 0.15 - t * 1.7)), j = clamp(y + oy, y0, y1) * W + clamp(x + ox, x0, x1);
      let r = SNR[j], sh = SNS[j]; if (r < 0) { r = gl; sh = 3; }
      sh += dl ? -2 : ur2 ? 2 : dl2 ? 0 : 1; NB.R[i] = r; NB.S[i] = clamp(sh, 0, 5); NB.EM[i] = SNE[j] === 1 ? 1 : 0; NB.ID[i] = 0; }
    for (let y = ay0; y <= ay1; y++) M.fill(0, y * W + ax0, y * W + ax1 + 1); MB.box = {};
  }
  function elephant(G, w, g, NB) {
    const e = w.el, s = g.K, fl = e.floured > 0, gone = w.done && e.y > 880; if (gone) return;
    const sh = elShape(e, g, s, !!w.carry); glass(G, w, NB, fl);
    // the eyes and brows, floating where the head is: what the shop sees of you is mostly this
    const o = w.owl, near = (x, y, r) => Math.hypot(e.x - x, e.y - y) < r, wob = w.tabs.some((tb) => tb.items.some((it) => it.w > 0.35 && near(it.x, it.y, 60)));
    const ex = fl ? 'dizzy' : w.done || e.pickT > 0 ? 'joy' : o && (o.st === 'fly' || o.st === 'search' || o.st === 'throw') && near(o.tx, o.ty, FLOUR + 40) ? 'fear' : (w.cat && w.cat.see > 0.3) ? 'fear' : wob ? 'worry' : w.carry ? 'happy' : Math.hypot(e.vx, e.vy) > 60 ? 'focus' : 'calm';
    const id = G.id(), c = Math.cos(e.th), sn = Math.sin(e.th), gap = (9.5 + 5 * Math.abs(sn)) * s, [x, y] = sh.eye, bob = Math.sin(e.walk) * 0.6 * s;
    if (sn > -0.55) { B.eyes(NB, x, y + bob, 4.2 * s, gap, ex, { iris: '#3a2a1e', look: [c * 0.8, sn * 0.6], id, skin: GLASS, skinSh: 4, blink: e.blinkT < 0 && !fl, white: 'white' });
    B.brows(NB, x, y - 6.2 * s + bob, gap, 4 * s, ex, '#6a6070', 1, id); }
    if (w.carry) { const [tx, ty] = sh.tip, sw = clamp(e.sway || 0, -1, 1) * 3 * s, pid = G.id(); piece(NB, w.carry.k, tx + sw, ty + 11 * s, s, w.carry.p, sw * 0.5, pid); NB.outline(pid); delete NB.box[pid]; }
  }

  // ---------- the still world: the shop ----------
  function paint(G, w, b, g, s) {
    const L = w.L, rug = RUGS[(LV.indexOf(L) + 5) % 5];
    // the floor: honey planks running away from you, seams, end joints and a little grain
    g.rect(14, FLOORY, 412, FRONT - FLOORY, WOOD, (px, py) => { const x = px / s - 14, y = py / s, i = Math.floor(x / 11); if (px === Math.round((14 + i * 11) * s)) return 1; const jy = (y + hsh(i, 1) * 113) % 113; if (jy * s < 1) return 1;
      const base = 3 - (hsh(i, 2) > 0.7 ? 1 : 0); return hsh(Math.floor(jy / 6), i * 13 + Math.floor((x - i * 11) / 2.5)) > 0.92 ? base + 1 : base; });
    g.rect(14, FLOORY, 412, 5, WOOD, 1); g.rect(14, FLOORY + 5, 412, 3, WOOD, 2);
    // the runner from the door to the counter
    g.rect(194, 190, 52, 664, rug, (px, py) => { const x = px / s - 194, y = py / s - 190, e = Math.min(x, 52 - x, y, 664 - y); if (e < 1 || (e >= 3.5 && e < 5)) return 1;
      const cy = (y % 26) - 13, d = Math.abs(x - 26) / 15 + Math.abs(cy) / 12; return d > 0.84 && d < 1 ? 4 : d < 0.18 ? 4 : px > (220 + 18) * s ? 3 : 2; });
    for (const [x, y, w2, h2] of [[195, 191, 50, 2.5], [195, 851.5, 50, 2.5], [195, 191, 2.5, 663], [242.5, 191, 2.5, 663]]) g.rect(x, y, w2, h2, '#e0b040', 4);
    for (let x = 196; x < 246; x += 3) { g.rect(x, 186, 1, 4, 'white', 4); g.rect(x, 854, 1, 4, 'white', 4); }
    g.rect(194, 856, 52, 20, '#b08850', (px, py) => { const x = px / s - 194, y = py / s - 856; return x < 2 || x > 50 || y < 2 || y > 18 ? 2 : (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 3 : 4; });
    // the back wall: wallpaper, the rails, the panelling
    g.rect(0, 0, WW, FLOORY, WALL, (px, py) => { const x = px / s, y = py / s; if (y > 90) { const u = x % 44; return y > 113 ? 1 : u < 1.5 || y < 92 ? 1 : u < 3 || y < 94 ? 3 : 2; } if (y > 85) return y < 86.5 ? 5 : 3;
      if (y < 12 && y > 9) return 2; const u = x % 18; if (u < 7) return (Math.floor(y / 12) + Math.floor(x / 18)) % 2 === 0 && Math.abs(u - 3.5) < 1.2 && Math.abs(y % 12 - 6) < 1.2 ? 5 : 3; return 4; });
    g.rect(0, 90, WW, 28, WOODD, (px, py) => { const x = px / s, y = py / s, u = x % 44; return y > 113 ? 0 : u < 1.5 || y < 92 ? 1 : u < 3 || y < 94 ? 3 : 2; });
    g.rect(0, 86, WW, 4, TOPW, (px, py) => (py / s < 87 ? 5 : 3));
    // the plate rack behind the counter
    const rid = 1; for (const ry of [34, 58, 82]) { g.rect(104, ry, 146, 3, WOODD, 3, rid); for (let x = 112; x < 246; x += 15) { const p = PATS[Math.floor(hsh(x, ry) * 6)]; g.ell(x, ry - 6, 6, 6, CHINA, (px, py, nx, ny) => (nx * nx + ny * ny > 0.55 && nx * nx + ny * ny < 0.72 ? -9 : 4), rid); g.ell(x, ry - 6, 6, 6, p, (px, py, nx, ny) => (nx * nx + ny * ny > 0.55 && nx * nx + ny * ny < 0.72 ? 3 : -9), rid); g.ell(x, ry - 6, 2, 2, p, 3, rid); } }
    g.rect(102, 14, 3, 72, WOODD, 2, rid); g.rect(249, 14, 3, 72, WOODD, 2, rid); b.outline(rid);
    // the glass cabinet on the left
    const cid = 2; g.rect(20, 6, 72, 112, WOODD, (px, py) => (px > (20 + 66) * s ? 3 : 2), cid); for (const [cx0, cy0] of [[25, 12], [57, 12]]) { g.rect(cx0, cy0, 30, 74, '#bfe0f0', (px, py) => { const u = px / s - cx0 + (py / s - cy0) * 0.5; return u > 14 && u < 19 ? 5 : 4; }, cid);
      for (const sy of [36, 60, 84]) { g.rect(cx0, sy, 30, 2, WOODD, 3, cid); for (let k = 0; k < 3; k++) g.ell(cx0 + 6 + k * 9, sy - 4, 3, 4, k % 2 ? '#e07890' : CHINA, 4, cid); } }
    g.rect(20, 92, 72, 26, WOODD, (px, py) => (py / s < 94 ? 3 : (Math.floor(px / s) % 36) < 1.5 ? 1 : 2), cid); b.outline(cid);
    // the clock, its hands drawn as the day goes
    g.ell(268, 44, 14, 14, WOODD, 2, 3); g.ell(268, 44, 11.5, 11.5, '#fff4e0', (px, py, nx, ny) => (nx > 0.3 && ny < -0.2 ? 5 : 4), 3); for (let k = 0; k < 12; k++) g.rect(268 + Math.cos(k / 12 * TAU) * 9 - 0.5, 44 + Math.sin(k / 12 * TAU) * 9 - 0.5, 1, 1, 'ink', 2, 3); b.outline(3);
    // the bay window: three arches on a sunny street, curtains, geraniums on the sill
    const wid = 4; g.rect(286, 8, 130, 100, 'white', 4, wid);
    for (let k = 0; k < 3; k++) { const x0 = 291 + k * 41, x1 = x0 + 37, ytop = 30; g.rect(x0, ytop, 37, 70, '#9ad0f4', 0, wid); g.ell(x0 + 18.5, ytop, 18.5, 18.5, '#9ad0f4', 0, wid);
      const inP = (x, y) => (y >= ytop ? x >= x0 && x <= x1 && y <= 100 : Math.hypot(x - x0 - 18.5, y - ytop) <= 18.5);
      for (let py = Math.floor(11 * s); py < 100 * s; py++) for (let px = Math.floor(x0 * s); px < x1 * s; px++) { const x = px / s, y = py / s; if (!inP(x, y)) continue; const i = py * b.W + px;
        let r = '#9ad0f4', sh = y < 40 ? 4 : 5; const tr = Math.hypot(x - 300, y - 52) < 24 + HD.fbm(x * 0.3, 2) * 6, roof = y > 74 - (Math.floor((x - 280) / 16) % 2) * 6;
        if (y > 90) { r = '#a8a0a0'; sh = 3; } else if (roof) { r = '#d86a4a'; sh = (Math.floor(y) % 4 === 0) ? 2 : 3; } else if (tr) { r = '#5aa84a'; sh = HD.fbm(x * 0.4 + y * 0.3, 5) > 0.55 ? 4 : 3; }
        b.R[i] = HD.RI[r]; b.S[i] = sh; b.EM[i] = 1; b.ID[i] = wid; }
      g.rect(x0 + 17.5, 12, 2, 88, 'white', 5, wid); g.rect(x0, 62, 37, 2, 'white', 5, wid); }
    g.rect(284, 100, 134, 7, 'white', (px, py) => (py / s < 102 ? 5 : 3), wid); for (const px0 of [300, 392]) { g.rect(px0 - 5, 92, 10, 8, '#c8643c', 3, wid); for (let k = 0; k < 5; k++) g.ell(px0 - 5 + k * 2.5, 89 - (k % 2) * 2, 2.4, 2.4, k % 2 ? '#e8384a' : '#4a9a3a', 4, wid); }
    b.outline(wid); const kid = 5; [[276, 290], [412, 426]].forEach(([a, c2]) => g.rect(a, 4, c2 - a, 108, '#d8788a', (px) => (Math.floor(px / s / 3) % 2 ? 4 : 2), kid)); g.rect(272, 2, 158, 9, '#d8788a', (px, py) => (py / s > 9 ? 4 : 3), kid); g.rect(272, 10, 158, 1, GOLD, 4, kid); b.outline(kid);
    // the side walls, seen from above, and a soft shadow at their feet
    g.rect(0, 0, 14, WH, WOODD, (px) => (px > 12 * s ? 3 : 1)); g.rect(426, 0, 14, WH, WOODD, (px) => (px < 427.5 * s ? 3 : 1)); g.rect(14, FLOORY, 3, FRONT - FLOORY, WOOD, 1); g.rect(423, FLOORY, 3, FRONT - FLOORY, WOOD, 2);
  }
  // the light from the bay window, falling across the shop in three clean beams (screen space, over everything it reaches)
  function beams(G, w, g, NB) {
    const s = g.K, t = w.t, R = NB.R, S = NB.S, E = NB.EM;
    for (let py = 0; py < H; py++) { const y = g.wy(py); if (y < FLOORY || y > FLOORY + 420) continue; const u = (y - FLOORY) / 420;
      for (let k = 0; k < 3; k++) { const c = 312 + k * 41 - 0.62 * (y - FLOORY), hw = 13 * (1 - u * u), xa = Math.max(0, Math.round(g.X(c - hw))), xb = Math.min(W - 1, Math.round(g.X(c + hw)));
        for (let px = xa, i = py * W + xa; px <= xb; px++, i++) if (R[i] >= 0 && E[i] !== 1 && S[i] < 5) S[i] += 1; } }
    for (let i = 0; i < 26; i++) { const k = i % 3, q = (HD.hash(i, 7) + t * 0.015 * (1 + HD.hash(i, 8))) % 1, y = FLOORY + q * 380, c = 312 + k * 41 - 0.62 * (y - FLOORY) + (HD.hash(i, 9) - 0.5) * 18, h = 8 + HD.hash(i, 10) * 40 + Math.sin(t + i) * 4;
      NB.put(g.X(c), g.Y(y - h), 'gold', 5, 0, 1); }
  }
  function frontWall(G, w, g, NB) {
    const s = g.K; g.rect(0, FRONT, 186, 22, WOODD, (px, py) => (py < g.Y(FRONT) + 2 * s ? 3 : 2)); g.rect(254, FRONT, 186, 22, WOODD, (px, py) => (py < g.Y(FRONT) + 2 * s ? 3 : 2));
    g.rect(186, FRONT + 6, 68, 16, '#b0a8a0', (px, py) => ((Math.floor(px / s / 7) + Math.floor(py / s / 4)) % 2 ? 3 : 4)); g.rect(182, FRONT - 4, 5, 26, WOODD, 3); g.rect(253, FRONT - 4, 5, 26, WOODD, 3);
    const bx = g.X(190), by = g.Y(FRONT - 2), ring = w.done ? Math.sin(w.t * 30) * 1.5 * s : 0; NB.ell(bx + ring, by, 3 * s, 2.6 * s, GOLD, (px, py, nx, ny) => (ny > 0.4 ? -9 : nx > 0.2 ? 5 : 4), 0);
  }
  function darken(b, x, y, rx, ry) { for (let py = Math.max(0, Math.ceil(y - ry)); py <= Math.min(H - 1, y + ry); py++) for (let px = Math.max(0, Math.ceil(x - rx)); px <= Math.min(W - 1, x + rx); px++) { const nx = (px - x) / rx, ny = (py - y) / ry, i = py * W + px; if (nx * nx + ny * ny <= 1 && b.R[i] >= 0 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } }      // a footprint: the floor one step darker, whatever floor it is
  const HOUR = HD.hourKeys(0.5, 'day');
  function draw(G, w, g, NB) {
    G.mood.night = 0; G.mood.hour = HOUR; G.mood.bg = 0xff3a2a24; const s = g.K, t = w.t, e = w.el; if (!e) return;
    const vy0 = g.wy(0) - 20, vy1 = g.wy(H) + 60, vx0 = g.wx(0) - 40, vx1 = g.wx(W) + 40;
    { const ang = clamp(G.rt / Math.max(1, G.limit), 0, 1) * TAU - Math.PI / 2, cx = g.X(268), cy = g.Y(44); NB.line(cx, cy, cx + Math.cos(ang) * 8 * s, cy + Math.sin(ang) * 8 * s, 'ink', 1, Math.max(1, Math.round(s * 0.8))); NB.line(cx, cy, cx + Math.cos(ang / 12 - 1) * 5 * s, cy + Math.sin(ang / 12 - 1) * 5 * s, 'ink', 1, Math.max(1, Math.round(s))); }
    // on the floor: footprints, flour, broken bits
    for (const q of w.prints) { const k = 1 - q.t / 6; darken(NB, g.X(q.x), g.Y(q.y), 3.4 * s * (0.6 + k * 0.4), 2.2 * s * (0.6 + k * 0.4)); }
    for (const f of w.flour) { if (f.t < 0.42) continue; const k = clamp(1 - (f.t - 0.42) / 11.5, 0, 1), X = g.X(f.x), Y = g.Y(f.y); NB.ell(X, Y, FLOUR * s * (0.4 + 0.6 * k), FLOUR * 0.8 * s * (0.4 + 0.6 * k), FLOURC, (px, py, nx, ny) => (nx * nx + ny * ny > 0.75 ? (HD.hash(px * 0.7 + py * 1.3, 4) > 0.5 ? 4 : -9) : 4), 0); }
    for (const q of w.shards) { if (q.y < vy0 || q.y > vy1) continue; const X = Math.round(g.X(q.x)), Y = Math.round(g.Y(q.y)), a = Math.max(2, Math.round((q.s + 1) * s * 0.8)), b2 = Math.max(1, Math.round(s)); NB.rect(X, Y + b2, a, 1, '#5a3a24', 1, 0); NB.rect(X, Y, a, b2, q.c, q.c === CHINA ? 5 : 3, 0); }
    // what stands in the shop, back to front
    const list = [];
    for (const tb of w.tabs) { const yb = tb.r !== undefined ? tb.y + tb.r : tb.y + tb.h, ya = tb.r !== undefined ? tb.y - tb.r - TH - 34 : tb.y - TH - 34; if (yb < vy0 || ya > vy1) continue; list.push([tb.key, 0, tb]); }
    for (const f of w.floor) if (!f.dead && f.y > vy0 && f.y - 40 < vy1) list.push([f.y + 8, 1, f]);
    list.push([174, 2, null]); const o = w.owl; if (o) list.push([o.h > 10 ? 3000 + o.y : o.y, 3, o]); if (w.cat) list.push([w.cat.y + 3, 4, w.cat]); list.push([e.y + 16, 5, e]);
    for (const f of w.fall) list.push([f.y + (f.h > 3 ? 60 : 0), 6, f]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, k, q] of list) {
      if (k === 0) table(G, w, g, NB, q);
      else if (k === 1) { const id = G.id(), ox = Math.sin(t * 16 + q.ph) * Math.min(1, q.w) * 2.4 * s; HD.shadow(NB, g.X(q.x), g.Y(q.y), 9 * s, 3 * s); piece(NB, 'fvase', g.X(q.x), g.Y(q.y), s, q.p, ox, id); NB.outline(id); delete NB.box[id]; }
      else if (k === 2) counter(G, w, g, NB);
      else if (k === 3) { if (q.h > 8) HD.shadow(NB, g.X(q.x), g.Y(q.y), 8 * s, 2.6 * s); owl(G, w, NB, g.X(q.x), g.Y(q.y - q.h), s, q); }
      else if (k === 4) cat(G, w, NB, g.X(q.x), g.Y(q.y), s, q);
      else if (k === 5) elephant(G, w, g, NB);
      else if (k === 6) { const id = G.id(); piece(NB, q.k, g.X(q.x), g.Y(q.y - q.h), s, q.p, Math.sin(q.t * 20) * 2 * s, id); NB.outline(id); delete NB.box[id]; }
    }
    beams(G, w, g, NB);
    if (w.mark && w.owl && (w.owl.st === 'fly' || w.owl.st === 'search')) { const X = g.X(w.mark.x), Y = g.Y(w.mark.y), r = FLOUR * s, n = 48; for (let i = 0; i < n; i++) { if ((i + Math.floor(t * 8)) % 4 > 1) continue; const a = i / n * TAU; for (let k = 0; k < 2; k++) NB.put(X + Math.cos(a) * (r - k), Y + Math.sin(a) * (r - k) * 0.8, 'red', 4, 0, 1); } }      // where the flour will come down
    if (w.owl && w.owl.heard > 0) { const X = g.X(w.owl.x), Y = g.Y(w.owl.y - w.owl.h) - 34 * s; NB.rect(Math.round(X - s), Math.round(Y), Math.round(2.4 * s), Math.round(6 * s), 'red', 4, 0, 1); NB.rect(Math.round(X - s), Math.round(Y + 7.4 * s), Math.round(2.4 * s), Math.round(2.4 * s), 'red', 4, 0, 1); }
    // in the air: shards, dust, flour coming down, the noise of a crash
    for (const p of w.parts) NB.rect(Math.round(g.X(p.x)), Math.round(g.Y(p.y - p.h)), Math.max(1, Math.round(s * (p.shard ? 1.4 : 1.2))), Math.max(1, Math.round(s * (p.shard ? 1 : 1.2))), p.c, p.shard ? 4 : 5, 0);
    for (const f of w.flour) if (f.t < 0.9) { const k = clamp(f.t / 0.42, 0, 1), X = g.X(f.x), Y = g.Y(f.y - (1 - k) * 30); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + f.x, rr = FLOUR * k * (0.4 + 0.5 * HD.hash(i, f.y)); NB.ell(X + Math.cos(a) * rr * s, Y + Math.sin(a) * rr * 0.7 * s - (1 - k) * 6 * s, (10 - k * 4) * s, (8 - k * 3) * s, FLOURC, (px, py, nx, ny) => (nx > 0.2 && ny < 0 ? 5 : 4), 0); } }
    for (const r of w.rings) { const X = g.X(r.x), Y = g.Y(r.y - 10), rr = (6 + r.t * 70) * s, n = Math.round(rr * 1.6); for (let i = 0; i < n; i++) { const a = i / n * TAU; NB.put(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.8, r.t < 0.4 ? 'white' : 'gold', 5, 0, 1); } }
    frontWall(G, w, g, NB);
    if (G.mode === 'title') title(G, w, NB);
  }

  // ---------- the start picture: the name in porcelain blue, five price tags to pick a day ----------
  const TAGS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 590]);
  function title(G, w, NB) {
    HD.big(NB, 'CHINA', 180, 22, 50, '#3a66c8'); HD.big(NB, 'SHOP', 180, 74, 50, '#e8b830');
    const sv = G.save; TAGS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, sw = Math.sin(w.t * 1.6 + i) * 0.06, c = open ? (sv.lv[i] && sv.lv[i].stars ? '#fff0c8' : '#fff8ec') : '#b8b0c0';
      NB.line(x, y - 34, x + sw * 40, y - 20, '#9a6a3a', 2, 1, id); NB.poly([[x - 20 + sw * 30, y - 18], [x + 20 + sw * 30, y - 18], [x + 24 + sw * 30, y - 8], [x + 24 + sw * 30, y + 18], [x - 24 + sw * 30, y + 18], [x - 24 + sw * 30, y - 8]], c, (px) => (px > x + 14 ? 4 : 5), id);
      NB.ell(x + sw * 30, y - 11, 2.4, 2.4, '#9a6a3a', 1, id); NB.outline(id); HD.digits(NB, String(i + 1), x + sw * 30, y - 4, 3, open ? '#c83a3a' : '#7a7488', 2);
      const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9 + sw * 30, y + 21, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [tx, ty] = TAGS[i]; if (Math.abs(x - tx) < 30 && Math.abs(y - ty) < 30) return i + 1; } return 0; }

  // ---------- the interface ----------
  const NUT = ['011100', '111110', '111110', '011100', '011100', '111110', '111110', '011100'];
  function icon(ui, k, x, y, on) { const c = on ? '#7cf08a' : '#ffffff', P = { teapot: ['0001000', '0011100', '1111111', '1111111', '0111110'], vase: ['00110', '00110', '01111', '11111', '01110'], jug: ['011100', '111110', '111111', '111110', '011100'], stand: ['0111110', '1111111', '0011100', '0001000', '0111110'], gold: ['0001000', '0011100', '1111111', '1111111', '0111110'] }[k];
    P.forEach((row, j) => [...row].forEach((q, i) => { if (q === '1') ui.px(x + i * 2, y + j * 2, 2, 2, k === 'gold' && !on ? '#ffd23a' : c); })); }
  function hud(G, w, ui) {
    ui.box(0, 0, W, 22, 'rgba(40, 24, 18, 0.7)');
    for (let i = 0; i < 3; i++) NUT.forEach((row, j) => [...row].forEach((q, k) => { if (q === '1') ui.px(8 + i * 14 + k * 1.5, 4 + j * 1.75, 2, 2, i < G.lives ? (j % 3 === 1 ? '#e8c890' : '#c89a58') : '#4a3a40'); }));
    icon(ui, w.L.want, 160, 6, !!w.carry); ui.text(w.carry ? 'TO THE DOOR' : '', 186, 8, '#7cf08a', 'l');
    const left = Math.max(0, Math.ceil(G.limit - G.rt)); ui.text(String(left), 350, 8, left <= 15 ? '#ff6a5a' : '#ffe8c0', 'r');
    if (w.broken) ui.text(String(w.broken), 70, 8, '#ff9a8a', 'l');
    if (w.startT < 2.6 && G.mode === 'play') { ui.box(70, 60, 220, 36, 'rgba(40, 24, 18, 0.86)', '#e8b830'); ui.text('DAY ' + G.level, 180, 67, '#ffd23a'); ui.text(w.L.name, 180, 81, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.6 && w.startT < 8) { ui.box(80, 104, 200, 30, 'rgba(40, 24, 18, 0.7)'); ui.text('DRAG TO WALK', 180, 108, '#ffffff'); ui.text('FETCH THE TEAPOT', 180, 121, '#ffd23a'); }
    // where to go, when it is out of sight
    const e = w.el, tx = w.carry ? DX : (w.tgtFloor ? w.tgtFloor.x : w.tgt.x), ty = w.carry ? 870 : (w.tgtFloor ? w.tgtFloor.y : w.tgt.y), [sx, sy] = G.toScreen(tx, ty - 10);
    if ((sx < 10 || sx > W - 10 || sy < 30 || sy > H - 10) && G.mode === 'play' && e.floured <= 0) { const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy, k = Math.min((W / 2 - 16) / Math.abs(dx || 1), (H / 2 - 40) / Math.abs(dy || 1)), ax = cx + dx * k, ay = cy + dy * k, a = Math.atan2(dy, dx);
      for (let r = 0; r < 9; r++) for (let q = -r * 0.6; q <= r * 0.6; q += 0.5) ui.px(ax - Math.cos(a) * (9 - r) * 1.4 - Math.sin(a) * q * 1.4, ay - Math.sin(a) * (9 - r) * 1.4 + Math.cos(a) * q * 1.4, 2, 2, w.carry ? '#7cf08a' : '#ffd23a'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 108, 'rgba(40, 24, 18, 0.88)', '#e8b830'); ui.text('DAY ' + G.level + ' DONE', 180, 242, '#ffd23a'); ui.big(w.L.name, 180, 256, 18, '#cfe0ff', '#3a66c8');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); ui.text(w.broken ? w.broken + ' BROKEN' : 'NOTHING BROKEN', 180, 310, w.broken ? '#ffb0a0' : '#7cf08a'); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 324, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 470, 300, 124, 'rgba(40, 24, 18, 0.88)', '#e8b830');
    if (G.won) { ui.big('ALL FIVE', 180, 482, 22, '#cfe0ff', '#3a66c8'); ui.big('TAKEN HOME', 180, 508, 22, '#fff4a8', '#e8b830'); } else { ui.big('SHOOED', 180, 482, 22, '#ffc0b4', '#ec5550'); ui.big('OUT!', 180, 508, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 544, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 568, '#ffffff'); }

  // ---------- the planner: a map of how much room there is everywhere, and the way to the piece and to the door ----------
  const CELL = 6, GX = Math.ceil(WW / CELL), GY = Math.ceil(WH / CELL), FREE = 19;
  function plan(w) {
    const solid = [...w.walls, ...w.tabs, ...w.floor.map((f) => ({ x: f.x, y: f.y, r: f.r }))], nav = new Float32Array(GX * GY);
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL; let d = 1e9; for (const o of solid) { const v = obDist(o, x, y); if (v < d) d = v; } nav[j * GX + i] = d; }
    const P = { nav }; P.fExit = field(nav, (x, y) => y > 848 && Math.abs(x - DX) < 14); P.goalAt = null; return P;
  }
  function field(nav, isGoal) {      // the cost of the way from every free cell to the goal: Dijkstra, dearer near anything solid (64-bit costs: a 32-bit store rounds down and the search then skips cells)
    const D = new Float64Array(GX * GY).fill(1e9), hp = []; const push = (d, i) => { hp.push([d, i]); let k = hp.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (hp[p][0] <= hp[k][0]) break; [hp[p], hp[k]] = [hp[k], hp[p]]; k = p; } };
    const pop = () => { const top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hp.length && hp[l][0] < hp[m][0]) m = l; if (r < hp.length && hp[r][0] < hp[m][0]) m = r; if (m === k) break; [hp[m], hp[k]] = [hp[k], hp[m]]; k = m; } } return top; };
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const c = j * GX + i; if (nav[c] >= FREE && isGoal((i + 0.5) * CELL, (j + 0.5) * CELL)) { D[c] = 0; push(0, c); } }
    const NB8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (hp.length) { const [d, c] = pop(); if (d > D[c]) continue; const i = c % GX, j = (c - i) / GX;
      for (const [di, dj, l] of NB8) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GX || b >= GY) continue; const n = b * GX + a; if (nav[n] < FREE) continue; const nd = d + l * (1 + 3 * Math.max(0, 36 - nav[n]) / 17); if (nd < D[n]) { D[n] = nd; push(nd, n); } } }
    return D;
  }
  const cellAt = (x, y) => clamp(Math.floor(y / CELL), 0, GY - 1) * GX + clamp(Math.floor(x / CELL), 0, GX - 1);
  const navAt = (P, x, y) => P.nav[cellAt(x, y)];
  function goalField(P, tx, ty) { const key = Math.round(tx) + ',' + Math.round(ty); if (P.goalAt !== key) { P.goalAt = key; P.fGoal = field(P.nav, (x, y) => Math.hypot(x - tx, y - ty) < 50); } return P.fGoal; }
  function downhill(F, c) { const i = c % GX, j = (c - i) / GX; let best = c, bv = F[c]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GX || b >= GY) continue; const n = b * GX + a; if (F[n] < bv) { bv = F[n]; best = n; } } return best; }
  function flee(st, P, dang) { let best = null, bv = -1e9;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, ca = Math.cos(a), sa = Math.sin(a); let ex = st.x, ey = st.y, ok = 0;
      for (let q = 1; q <= 12; q++) { const x = st.x + ca * q * 6, y = st.y + sa * q * 6; if (navAt(P, x, y) < FREE - 2) break; ex = x; ey = y; ok = q; }
      if (ok < 2) continue; const v = Math.min(...dang.map(([dx, dy, r]) => Math.hypot(ex - dx, ey - dy) - r)) - Math.abs(angDiff(a, st.th)) * 6; if (v > bv) { bv = v; best = [ca, sa]; } }
    return best ? [best[0] * 0.8, best[1] * 0.8] : [0, 0]; }
  function drive(st, o, aim) {      // st: the elephant as the player sees it; returns the stick
    const P = o.P, dang = [];
    if (st.owl && (st.owl.st === 'fly' || st.owl.st === 'search' || st.owl.st === 'throw')) dang.push([st.owl.tx, st.owl.ty, FLOUR + 30]);
    if (st.cat) dang.push([st.cat.x, st.cat.y, 84]); if (st.dust) dang.push([st.dust.x, st.dust.y, 66]);
    if (st.owl && st.owl.st === 'search' && Math.hypot(st.x - st.owl.x, st.y - st.owl.y) < EAR + 8 && Math.hypot(st.x - st.owl.tx, st.y - st.owl.ty) > FLOUR + 14) return [0, 0];      // she is listening: keep still
    if (dang.some(([dx, dy, r]) => Math.hypot(st.x - dx, st.y - dy) < r)) return flee(st, P, dang);
    const F = st.carry ? P.fExit : goalField(P, st.tx, st.ty); let c = cellAt(st.x, st.y);
    if (F[c] >= 1e8) { let best = c, bv = 1e9; const i0 = c % GX, j0 = (c - i0) / GX; for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) { const a = i0 + di, b = j0 + dj; if (a < 0 || b < 0 || a >= GX || b >= GY) continue; const n = b * GX + a; if (F[n] < 1e8 && Math.hypot(di, dj) < bv) { bv = Math.hypot(di, dj); best = n; } } c = best; }
    let ci = c; for (let k = 0; k < 7; k++) { const n = downhill(F, ci); if (n === ci) break; ci = n; }
    let tx = (ci % GX + 0.5) * CELL, ty = (Math.floor(ci / GX) + 0.5) * CELL, sp = 0.62;
    if (!st.carry && F[c] < 2) { tx = st.tx; ty = st.ty; sp = 0.28; }      // at the table: face the piece and reach for it
    for (const [dx, dy, r] of dang) if (Math.hypot(tx - dx, ty - dy) < r + 8) return [0, 0];      // let the cat or the duster go by
    const a = Math.atan2(ty - st.y, tx - st.x) + aim, turn = Math.abs(angDiff(a, st.th));
    if (Math.hypot(tx - st.x, ty - st.y) < 3) return [0, 0];
    sp *= turn > 2.6 ? 0.55 : turn > 1.2 ? 0.4 : turn > 0.6 ? 0.65 : 1; sp *= clamp(navAt(P, st.x, st.y) / 34, 0.55, 1);
    return [Math.cos(a) * sp, Math.sin(a) * sp];
  }
  const HIST = [];
  function snap(G, w) { const e = w.el, o = w.owl, c = w.cat, L = w.L, it = w.tgt;
    return { x: e.x, y: e.y, th: e.th, vx: e.vx, vy: e.vy, carry: !!w.carry, tx: w.tgtFloor ? w.tgtFloor.x : it.x, ty: w.tgtFloor ? w.tgtFloor.y : it.y, floured: e.floured > 0,
      owl: o ? { st: o.st, tx: o.tx, ty: o.ty, x: o.x, y: o.y } : null, cat: c ? { x: c.x, y: c.y } : null, dust: o && L.dust && o.st === 'patrol' ? { x: o.x, y: o.y } : null }; }
  function observe(G, w) { if (!w.el) return {}; const st = snap(G, w); HIST.push(st); if (HIST.length > 90) HIST.shift(); return Object.assign({ P: w.P, late: (n) => HIST[Math.max(0, HIST.length - 1 - n)], done: w.done }, st); }
  function stickOf(sx, sy, ctl) { const m = Math.hypot(sx, sy); if (m < 0.04) { ctl.held = false; return { down: false }; } if (!ctl.held) { ctl.held = true; return { down: true, x: 180, y: 420 }; } const l = 5 + 42 * Math.min(1, m) + 0.5; return { down: true, x: 180 + sx / m * l, y: 420 + sy / m * l }; }
  const CTL = { held: false };
  function intended(o, f) { if (f === 0) { CTL.held = false; HIST.length = 0; } if (!o.P || o.done || o.floured) return stickOf(0, 0, CTL); const [sx, sy] = drive(o, o, 0); return stickOf(sx, sy, CTL); }
  function person(delay, err) { const ctl = { held: false }; return (o, f) => { if (f === 0) { ctl.held = false; HIST.length = 0; } if (!o.P || o.done || o.floured) return stickOf(0, 0, ctl);
    const st = Object.assign({}, o.late(Math.round(delay * 60)) || o); st.x += st.vx * delay * 0.5; st.y += st.vy * delay * 0.5; const aim = Math.sin(f * 0.031 + delay * 7) * err;      // they see it late, guess half the way on, and aim a little off
    const [sx, sy] = drive(st, o, aim); return stickOf(sx, sy, ctl); }; }

  window.Stage.run({
    slug: 'china-shop', quickRetry: true, freshRuns: true, title: 'China Shop', world: { W: WW, H: WH }, scales: [0.711, 1, 1.25, 1.5], night: false, lives: 3,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#e8b830', text: '#ffd23a', panel: 'rgba(40, 24, 18, 0.86)' }, timeMsg: 'CLOSING TIME!',
    stars: (G, w) => 1 + (G.rt <= LV[G.level - 1].par ? 1 : 0) + (w.broken === 0 ? 1 : 0),
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 45, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const e = w.el; return { x: e.x + e.vx * 0.5, y: e.y - 24 + e.vy * 0.5, k: 1.5 }; },
    establish: (G, w) => { const e = w.el; return G.mode === 'end' || !e ? { x: WW / 2, y: WH / 2, k: 0.711 } : { x: e.x, y: e.y - 60, k: 1 }; },
    hint: { type: 'swipe', x: 180, y: 480, x2: 180, y2: 420 },
    observe, intended, policies: { person25: person(0.25, 0.06), person40: person(0.4, 0.1), person60: person(0.6, 0.14) },
  });
})();
