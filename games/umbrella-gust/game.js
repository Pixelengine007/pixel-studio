// UMBRELLA GUST (arcade #32), new 13 Dec 2026 at the arcade quality bar. A hot beach on a windy day. Gusts sweep across the sand,
// a visible front of blown sand. Tap each umbrella as the front reaches it and its owner grabs the pole and holds it down; miss and it
// pops out of the sand and cartwheels away down the beach with its owner running after it (a life). Rounds: a breezy day, windy,
// both ways, two rows, the storm (big umbrellas that need two taps).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, HOLD = 0.5, LATE = 0.22;
  const ROW1 = [[24, 236], [68, 250], [112, 236], [156, 250]], ROW5 = [[20, 232], [55, 248], [90, 232], [125, 248], [160, 232]];
  const ROWS2 = [[28, 204, 0.9], [72, 204, 0.9], [116, 204, 0.9], [158, 204, 0.9], [42, 280, 1.2], [94, 280, 1.2], [146, 280, 1.2]];
  const LV = [
    { name: 'A BREEZY DAY', line: 'TAP EACH UMBRELLA AS THE GUST REACHES IT', spots: ROW1.map((p) => [...p, 1.18]), v: 60, gusts: 3, both: false, big: 0, sky: 0 },
    { name: 'WINDY', line: 'FIVE UMBRELLAS, FASTER GUSTS', spots: ROW5.map((p) => [...p, 1.05]), v: 70, gusts: 3, both: false, big: 0, sky: 1 },
    { name: 'BOTH WAYS', line: 'WATCH THE FLAG: THE WIND TURNS', spots: ROW5.map((p) => [...p, 1.05]), v: 72, gusts: 4, both: true, big: 0, sky: 1 },
    { name: 'TWO ROWS', line: 'TWO AT ONCE WHERE THE ROWS LINE UP', spots: ROWS2, v: 66, gusts: 4, both: true, big: 0, sky: 2 },
    { name: 'THE STORM', line: 'THE BIG ONES NEED TWO TAPS', spots: ROWS2, v: 78, gusts: 4, both: true, big: 2, sky: 3 },
  ];
  LV.forEach((L) => { L.goal = L.gusts; L.time = Math.ceil(L.gusts * ((WW + 28) / L.v + 1.7) * 1.6 + 4); });
  const CAN = [['#e8303e', 'white'], ['#2a7ae8', '#f4c020'], ['#2ab05a', 'white'], ['#ff7a20', '#ff8ab0'], ['#20b0b0', 'white'], ['#9a4ad0', '#f4c020'], ['#e8303e', '#f4c020']];
  const TOW = ['#ff5a8a', '#3ab0e8', '#f4c020', '#3ac87a', '#ff7a2a', '#9a6ae0', '#ffffff'];
  S.defineSfx('wind', [{ type: 'noise', at: 0, dur: 1.6, vol: 0.09, bp: 700, q: 0.4, att: 0.4 }]);
  S.defineSfx('grab', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.07, bp: 2000, q: 1 }, { type: 'triangle', f0: 440, f1: 520, at: 0, dur: 0.07, vol: 0.05 }]);
  S.defineSfx('flap', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.06, bp: 1300, q: 1.2 }]);
  S.defineSfx('pop', [{ type: 'triangle', f0: 300, f1: 700, at: 0, dur: 0.15, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.08, bp: 900, q: 0.8 }]);
  S.defineSfx('saved', [{ type: 'triangle', f0: 660, f1: 660, at: 0, dur: 0.06, vol: 0.05 }, { type: 'triangle', f0: 990, f1: 990, at: 0.06, dur: 0.1, vol: 0.05 }]);
  const SKINS = ['#f0c8a0', '#e8b08a', '#c88a5a', '#a86a42', '#6a3a22', '#f4d4b4'];
  const HAIRS = [['ink', 1], ['wood', 1], ['straw', 3], ['#c85a2a', 3], ['white', 4], ['wood', 2]];
  function owner(i) { const h = (k) => HD.hash(i * 7 + k, 71), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(h(k) * a.length))];
    return { skin: pick(SKINS, 1), hair: pick(HAIRS, 2), hairStyle: pick(['short', 'bob', 'long', 'curls', 'bun'], 3), top: pick(['tee', 'tee', 'blouse'], 4), c: [pick(TOW, 5), 3], sleeves: 'short', bottom: 'shorts', bc: [pick(['#2a5aa0', '#e8303e', '#3a8a3a', '#f4c020'], 6), 3], hat: h(7) < 0.35 ? 'boater' : 'none', hc: ['#f0d890', 4], band: pick(TOW, 8), iris: 'wood' }; }

  // ---------- painting ----------
  const SKY = [['#2a7ae8', '#5aa0f0', '#9ad0f8', '#d0ecfc'], ['#3a7ad8', '#6aa4ea', '#a0cce8', '#d4e8f0'], ['#4a7ac8', '#7a9ad8', '#b0c4e0', '#e0e4ec'], ['#3a3a6a', '#5a5a86', '#8a84a6', '#b4acc0']];
  function paintAll(G, w, b, g) {
    const L = w.d, sk = SKY[L.sky], storm = L.sky === 3;
    for (let k = 0; k < 10; k++) { const u = k / 9, col = sk[Math.min(3, Math.floor(u * 4))]; g.rect(0, k * 9, WW, 10, col, 3, 0, 1); }
    if (!storm) { g.ell(150, 30, 14, 14, '#fff4c0', 4, 0, 1); g.ell(150, 30, 9, 9, 'white', 5, 0, 1); }
    for (let k = 0; k < 4; k++) { const x = 18 + k * 46, y = 22 + (k % 2) * 16; for (let q = 0; q < 4; q++) g.ell(x + q * 7 - 10, y - (q % 2) * 3, 8, 4.4, storm ? '#6a6a8a' : 'white', storm ? 3 : (q % 2 ? 5 : 4), 0, 1); }
    // the sea with surf, a little headland, a boat
    g.rect(0, 88, WW, 50, storm ? '#2a7a8a' : '#20a8c0', (px, py) => { const x = g.wx(px), y = g.wy(py); return Math.sin(x * 0.25 + y * 1.3) > 0.94 ? 5 : y < 96 ? 2 : y < 112 ? 3 : 4; });
    g.poly([[130, 90], [150, 80], [170, 78], [190, 84], [190, 90]], '#5a8a5a', (px, py) => (g.wy(py) < 84 ? 4 : 3)); g.rect(28, 98, 14, 3, 'white', 4); g.poly([[33, 98], [33, 86], [40, 97]], 'white', 5);
    for (let k = 0; k < 3; k++) { const y = 124 + k * 5; for (let x = 0; x < WW; x += 2) g.rect(x, y + Math.sin(x * 0.12 + k * 2) * 1.2, 2, 1, 'white', 5 - k, 0, 1); }
    // wet sand, then dry sand with ripples and footprints
    g.rect(0, 138, WW, 12, '#c8a870', (px, py) => (g.wy(py) < 140 ? 4 : 3)); g.rect(0, 150, WW, WH - 150, '#e8c27e', (px, py) => { const x = g.wx(px), y = g.wy(py), h = HD.hash(Math.floor(x / 1.5) + Math.floor(y / 1.5) * 131, 5); return h < 0.03 ? 5 : h > 0.99 ? 2 : y < 158 ? 4 : 3; });
    for (let k = 0; k < 26; k++) { const x0 = HD.hash(k, 81) * 170, y0 = 160 + HD.hash(k, 83) * 150; for (let q = 0; q < 8; q++) g.rect(x0 + q * 1.5, y0 + Math.sin(q * 0.8) * 1.2, 1.5, 0.7, '#d0a868', 3); }
    for (let k = 0; k < 14; k++) { const x = 20 + k * 11, y = 160 + Math.sin(k) * 6; g.ell(x, y, 1.4, 0.8, '#c8a870', 3); }
    // a lifeguard tower and its flagpole, a sandcastle, a bucket and spade, a beach ball
    { const x = 168, y = 168; g.line(x - 6, y + 4, x - 3, y - 18, 'white', 4, 1); g.line(x + 6, y + 4, x + 3, y - 18, 'white', 4, 1); g.rect(x - 7, y - 30, 14, 12, '#e8303e', (px) => (g.wx(px) < x ? 4 : 3)); g.poly([[x - 9, y - 30], [x + 9, y - 30], [x, y - 37]], 'white', 4); g.rect(x - 0.5, y - 50, 1, 14, '#c8c8d8', 4); }
    { const x = 92, y = 296; g.poly([[x - 12, y], [x + 12, y], [x + 8, y - 8], [x - 8, y - 8]], '#e0b870', (px, py) => (g.wx(px) < x ? 4 : 3)); g.rect(x - 5, y - 15, 10, 7, '#e0b870', 4); g.rect(x - 2, y - 20, 4, 5, '#e0b870', 4); g.rect(x - 0.3, y - 26, 0.6, 6, '#5a3a2a', 2); g.poly([[x, y - 26], [x + 4, y - 25], [x, y - 24]], '#e8303e', 4); }
    g.poly([[118, 304], [126, 304], [127, 296], [117, 296]], '#2a7ae8', 4); g.line(130, 304, 136, 292, '#f4c020', 4, 0.8); g.ell(30, 300, 5, 5, '#e8303e', (px, py, nx) => (nx < -0.3 ? 5 : nx > 0.3 ? 'white' && 5 : 4));
  }

  // ---------- drawing ----------
  // an umbrella's canopy: a striped dome, tilted by a, at the top of a pole from (x, y)
  function canopy(g, cx, cy, r, a, c1, c2, flut) {
    const pts = [], n = 12; for (let k = 0; k <= n; k++) { const u = k / n, ang = Math.PI + u * Math.PI, wob = (k % 2 ? 1 : -1) * flut; pts.push([Math.cos(ang) * r, Math.sin(ang) * r * 0.62 + wob]); }
    const rot = (p) => [cx + p[0] * Math.cos(a) - p[1] * Math.sin(a), cy + p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    for (let k = 0; k < n; k++) { const p0 = rot([0, -r * 0.08]), p1 = rot(pts[k]), p2 = rot(pts[k + 1]); g.poly([p0, p1, p2], k % 2 ? c2 : c1, k < n / 2 ? 4 : 3); }
    for (let k = 0; k < n; k++) { const p1 = rot(pts[k]), p2 = rot(pts[k + 1]), m = rot([(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2 + r * 0.08]); g.poly([p1, m, p2], k % 2 ? c2 : c1, 2); }
    const tp = rot([0, -r * 0.66]); g.ell(tp[0], tp[1], 1.2, 1.2, 'white', 5);
  }
  function umbrella(g, x, y, s, lean, c1, c2, flut) { const h = 34 * s, r = 22 * s, top = [x + Math.sin(lean) * h, y - Math.cos(lean) * h]; g.line(x, y, top[0], top[1], 'white', 4, 1.2 * s); g.line(x, y, top[0], top[1], '#c8c8d8', 2, 0.5 * s); canopy(g, top[0], top[1] + r * 0.2, r, lean, c1, c2, flut); }

  Stage.run({
    slug: 'umbrella-gust', title: 'UMBRELLA GUST', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'BLOWN AWAY',
    hint: { type: 'tap', x: 52, y: 400 }, uiColors: { edge: '#f4c020', text: '#ffffff', panel: 'rgba(30, 60, 100, 0.9)', dim: '#8aa8c8' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { ums: [], gust: null, done: 0, gi: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = L.goal; G.limit = L.time; w.done = 0; w.gi = 0; w.t = 0; w.next = 1.4; w.gust = null; w.fly = []; w.sand = [];
      w.ums = L.spots.map(([x, y, s], i) => ({ i, x, y, s, c: CAN[(i + n) % CAN.length], own: owner(n * 20 + i), hold: 0, big: i < L.big, taps: 0, gone: 0, hit: false, grab: 0, joy: 0 }));
      G.mood.night = 0; G.mood.hour = HD.hourKeys(L.sky === 3 ? 0.6 : 0.45, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.rt < G.limit * 0.7 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in; if (G.punch) return; w.t += DT;
      w.fly.forEach((f) => { f.x += f.vx * DT; f.a += f.vx * DT / 14; f.vy += 180 * DT; f.y += f.vy * DT; if (f.y > f.gy) { f.y = f.gy; f.vy = -Math.abs(f.vy) * 0.55 - 20; } f.t += DT; }); w.fly = w.fly.filter((f) => f.x > -40 && f.x < 220);
      w.sand.forEach((p2) => { p2.x += p2.vx * DT; p2.y += p2.vy * DT; p2.life -= DT; }); w.sand = w.sand.filter((p2) => p2.life > 0);
      // a tap: the owner grabs the pole and holds it down for half a second
      if (G.mode === 'play' && I.pressed) { let best = null, bd = 1e9; w.ums.forEach((u) => { if (u.gone > 0) return; const d = Math.hypot(I.wx - u.x, I.wy - (u.y - 20 * u.s)); if (d < 26 * u.s && d < bd) { bd = d; best = u; } });
        if (best) { best.taps += 1; if (!best.big || best.taps >= 2) { best.hold = HOLD; best.grab = 0.6; best.taps = best.big ? 0 : best.taps; G.sfx('grab'); } else { G.sfx('flap'); G.float('ONE MORE', best.x, best.y - 50 * best.s, 'cream'); best.tapT = 0.5; } } }
      w.ums.forEach((u) => { u.hold -= DT; u.grab -= DT; u.joy -= DT; if (u.tapT > 0) { u.tapT -= DT; if (u.tapT <= 0) u.taps = 0; } if (u.gone > 0) { u.gone -= DT; if (u.gone <= 0) { u.hit = false; } } });
      // the gusts: a warning flag, then the front sweeping across; every umbrella it reaches unheld pops out and cartwheels away
      if (!w.gust && G.mode === 'play') { w.next -= DT; if (w.next <= 0 && w.gi < L.gusts) { const d = L.both ? (G.rand() < 0.5 ? 1 : -1) : 1; w.gust = { d, f: d > 0 ? -14 : WW + 14, warn: 0.8 }; w.gi += 1; w.ums.forEach((u) => { u.hit = false; }); G.sfx('wind'); } }
      if (w.gust) { const gs = w.gust; if (gs.warn > 0) gs.warn -= DT; else { gs.f += gs.d * L.v * DT;
          for (let k = 0; k < 2; k++) w.sand.push({ x: gs.f + (G.rand() - 0.5) * 10, y: 150 + G.rand() * 160, vx: gs.d * (120 + G.rand() * 60), vy: (G.rand() - 0.5) * 10, life: 0.5 });
          w.ums.forEach((u) => { if (u.hit || u.gone > 0) return; const past = gs.d > 0 ? gs.f - u.x : u.x - gs.f; if (past >= LATE * L.v) { u.hit = true; if (u.hold > 0) { u.joy = 0.8; G.sfx('saved'); G.add(30 * G.level, u.x, u.y - 46 * u.s); }
              else { u.gone = 2.6; G.sfx('pop'); w.fly.push({ x: u.x, y: u.y - 26 * u.s, vx: gs.d * (L.v * 1.4), vy: -90, a: 0, gy: u.y - 10 * u.s, s: u.s, c: u.c, t: 0 }); G.shake(2.5, 0.2); if (!gs.cost) { gs.cost = true; G.hurt('BLOWN AWAY!'); } } } });
          if ((gs.d > 0 && gs.f > WW + 14) || (gs.d < 0 && gs.f < -14)) { w.gust = null; w.next = 0.9; w.done += 1; if (G.mode === 'play') { G.add(100 * G.level, 90, 120); G.gain(1); } } } }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t, gs = w.gust;
      // the flag: limp, then streaming toward where the gust is going
      { const x = 168, y = 118, d = gs ? gs.d : (L.both ? 0 : 1), st = gs ? 1 : 0.25; for (let k = 0; k < 5; k++) { const fx = x + d * k * 2.6 * st, fy = y + k * (1 - st) * 2 + Math.sin(t * 12 + k) * st * 0.8; g.rect(fx - 1.3, fy, 2.6, 4, k % 2 ? '#f4c020' : '#e8303e', 4); } }
      if (gs && gs.warn > 0) { const x = gs.d > 0 ? 20 : 160; g.poly([[x - gs.d * 8, 116], [x + gs.d * 8, 120], [x - gs.d * 8, 124]], 'white', 5, 0, 1); HD.btext(b, 'GUST!', g.X(x), g.Y(104), '#e8303e', 2, 'c'); }
      // the gust front: a moving wall of blown sand
      if (gs && gs.warn <= 0) for (let k = 0; k < 44; k++) { const y = 146 + k * 4, x = gs.f - gs.d * ((k * 13) % 22) + Math.sin(t * 20 + k) * 2, l = 14 + (k % 4) * 7; g.line(x, y, x - gs.d * l, y + 0.6, '#fff4d0', 5, k % 3 ? 0.6 : 1, 0, 1); g.line(x - gs.d * (l + 4), y + 1, x - gs.d * (l + 12), y + 1.4, '#f8e0b0', 4, 0.5, 0, 1); }
      w.sand.forEach((p2) => g.rect(p2.x, p2.y, 1.2, 0.6, '#ffe8b0', 5, 0, 1));
      // the umbrellas back to front, each owner under theirs on a towel
      w.ums.slice().sort((a, b2) => a.y - b2.y).forEach((u) => { const s = u.s, near = gs && gs.warn <= 0 ? Math.abs(gs.f - u.x) : 999, flut = near < 30 ? (1 - near / 30) * 2.4 * Math.sin(t * 30 + u.i) : 0;
        g.ell(u.x + 4 * s, u.y + 2, 26 * s, 4 * s, '#c8a870', 3); g.rect(u.x - 16 * s, u.y - 2 * s, 30 * s, 7 * s, TOW[(u.i + 2) % TOW.length], (px, py) => ((Math.floor(g.wx(px) / (3 * s)) % 2) ? 4 : 3));
        if (u.gone <= 0) { const lean = (near < 34 && u.hold <= 0 ? (gs ? gs.d : 0) * (1 - near / 34) * 0.35 : 0) + (u.hold > 0 ? Math.sin(t * 40) * 0.03 : 0); umbrella(g, u.x, u.y - 2 * s, s, lean, u.c[0], u.c[1], flut);
          if (u.big) { g.ell(u.x, u.y - 40 * s, 3 * s, 3 * s, 'gold', 5); } }
        else { g.ell(u.x, u.y - 1, 2 * s, 1, '#8a6a3a', 2); }
        const md = u.gone > 0 ? 'fear' : u.joy > 0 ? 'smile' : u.grab > 0 ? 'angry' : near < 40 ? 'worry' : 'calm', arms = u.grab > 0 ? [[2.7, 0.3], [2.6, 0.3]] : u.gone > 0 ? [[2.4, 2.5], [2.4, 2.5]] : [[0.5, 1.2], [0.6, 1.3]];
        const ox = u.gone > 0 ? (u.gone > 1.6 ? 0 : 0) : 0; b.clip = Math.round(g.Y(u.y - 1)); PP.draw(b, g.X(u.x - 5 * s + ox), g.Y(u.y + 7 * s), u.own, { K: 2.3 * s, id: G.id(), expr: md, side: 1, arms }); b.clip = 0;
        const kx = u.x - 5 * s; g.line(kx, u.y - 2, kx + 9 * s, u.y - 3, u.own.bc[0], 3, 2.2 * s); g.line(kx + 9 * s, u.y - 3, kx + 12 * s, u.y + 1, u.own.skin, 4, 1.8 * s); g.ell(kx + 12.6 * s, u.y + 1.2, 1.6 * s, 0.9 * s, u.own.skin, 4); });
      // the ones blown away, tumbling end over end
      w.fly.forEach((f) => { const h = 30 * f.s, top = [f.x + Math.sin(f.a) * h * 0.5, f.y - Math.cos(f.a) * h * 0.5], bot = [f.x - Math.sin(f.a) * h * 0.5, f.y + Math.cos(f.a) * h * 0.5]; g.line(bot[0], bot[1], top[0], top[1], 'white', 4, 1.2 * f.s); canopy(g, top[0], top[1], 22 * f.s, f.a, f.c[0], f.c[1], 1.2); });
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#cfe8ff', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a3a50'); })); }
      ui.box(110, 26, 140, 22, 'rgba(30, 60, 100, 0.86)', '#f4c020'); ui.text('GUSTS ' + w.done + ' / ' + L.goal, 180, 33, '#ffffff');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a2a3a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#f4c020'); ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(30, 60, 300, 34, 'rgba(30, 60, 100, 0.9)', '#f4c020'); ui.text('TAP EACH UMBRELLA AS THE GUST REACHES IT', 180, 66, '#ffffff'); ui.text('ITS OWNER HOLDS IT DOWN FOR A MOMENT', 180, 80, '#cfe8ff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(30, 60, 100, 0.92)', '#f4c020');
      ui.text('THE WIND DROPS', 180, 244, '#f4c020'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#cfe8ff'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#f4c020'); ui.text(d.line, 180, 352, '#cfe8ff'); },
    titlePanel(G, w, ui) { ui.box(30, 110, 300, 170, 'rgba(30, 60, 100, 0.9)', '#f4c020');
      ui.big('UMBRELLA GUST', 180, 126, 26, '#ffffff', '#f4c020'); ui.text('A WINDY DAY AT THE BEACH', 180, 160, '#cfe8ff');
      ui.text('TAP EACH UMBRELLA AS THE GUST', 180, 182, '#ffffff'); ui.text('REACHES IT, OR IT CARTWHEELS AWAY', 180, 196, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 236, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 254, '#cfe8ff'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(30, 60, 100, 0.92)', '#f4c020');
      ui.big(G.won ? 'NOT ONE LOST' : 'BLOWN AWAY', 180, 220, 22, '#ffffff', G.won ? '#f4c020' : '#a8b8cc'); ui.text(G.won ? 'EVERY UMBRELLA STAYED PUT' : 'THE BEACH IS EMPTY', 180, 264, '#cfe8ff'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4c020'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const L = w.d; return { lv: G.level, punch: !!G.punch, gust: w.gust ? { d: w.gust.d, f: w.gust.f, warn: w.gust.warn } : null, ums: (w.ums || []).map((u) => ({ x: u.x, y: u.y, s: u.s, hold: u.hold, hit: u.hit, gone: u.gone, big: u.big, taps: u.taps })) }; },
    intended(o, f) {
      if (o.punch || !o.gust || o.gust.warn > 0 || f % 2) return { down: false };
      const L = LV[o.lv - 1], gs = o.gust; let best = null, bt = 1e9;
      o.ums.forEach((u) => { if (u.hit || u.gone > 0) return; const tt = ((gs.d > 0 ? u.x - gs.f : gs.f - u.x) + LATE * L.v) / L.v; if (tt < 0.36 && (u.hold < tt + 0.02 || (u.big && u.taps === 1)) && tt < bt) { bt = tt; best = u; } });
      if (!best) return { down: false };
      return { down: true, x: best.x * KP, y: (best.y - 20 * best.s) * KP };
    },
  });
})();
