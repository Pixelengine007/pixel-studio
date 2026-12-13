// DRAWBRIDGE (arcade #26), new 13 Dec 2026 at the arcade quality bar. An old harbour canal with a double bascule bridge, seen from
// downstream. Hold to raise the leaves (they take two seconds to go all the way), let go to lower them. Ships come down the canal and
// cannot stop: each needs the bridge open to its own height when it arrives, or its mast crunches into the steel (a life). Cars come
// along the road and will not stop: on a leaf just starting to rise they jump the gap (AIRTIME!), but too steep and they splash into
// the canal (a life). Five rounds: first ships; rush hour; tall ships; the night ferry; the regatta.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, HZ = 100, YB = 178, DECK = 170, PL = 50, PR = 130, LEAF = 40, RATE = 40, AMAX = 82, ZFAR = 6, VZ = 1.25, CV = 45, DT = 1 / 60;
  const SHIPS = { tall: { req: 78, w: 22, h: 72 }, yacht: { req: 56, w: 12, h: 50 }, ferry: { req: 66, w: 26, h: 40 }, barge: { req: 32, w: 22, h: 20 } };
  const LV = [
    { name: 'FIRST SHIPS', line: 'HOLD TO RAISE THE BRIDGE', goal: 2, time: 22, par: 14, S: 6, ships: ['yacht', 'barge'], gap: 1.7 },
    { name: 'RUSH HOUR', line: 'CARS WILL NOT STOP', goal: 3, time: 26, par: 18, S: 5.5, ships: ['barge', 'yacht', 'ferry'], gap: 1.0 },
    { name: 'TALL SHIPS', line: 'THEY NEED IT ALL THE WAY UP', goal: 3, time: 28, par: 19, S: 6, ships: ['tall', 'yacht', 'tall'], gap: 1.1 },
    { name: 'NIGHT FERRY', line: 'WATCH FOR THEIR LIGHTS', goal: 3, time: 26, par: 18, S: 5.5, ships: ['ferry', 'barge', 'tall'], gap: 1.1, night: true },
    { name: 'REGATTA', line: 'ONE SHIP AFTER ANOTHER', goal: 4, time: 30, par: 22, S: 4.8, ships: ['yacht', 'yacht', 'tall', 'ferry'], gap: 1.0 },
  ];
  S.defineSfx('horn', [{ type: 'sawtooth', f0: 110, f1: 108, at: 0, dur: 0.7, vol: 0.06, bp: 400 }, { type: 'sawtooth', f0: 165, f1: 162, at: 0, dur: 0.7, vol: 0.04, bp: 500 }]);
  S.defineSfx('motor', [{ type: 'square', f0: 70, f1: 80, at: 0, dur: 0.3, vol: 0.02 }]);
  S.defineSfx('pass', [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.1, vol: 0.06 }, { type: 'triangle', f0: 784, f1: 784, at: 0.1, dur: 0.18, vol: 0.06 }]);
  S.defineSfx('crunch', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.18, bp: 900, q: 0.8 }, { type: 'triangle', f0: 140, f1: 60, at: 0, dur: 0.35, vol: 0.12 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.16, bp: 600, q: 0.6, att: 0.01 }, { type: 'sine', f0: 130, f1: 60, at: 0, dur: 0.25, vol: 0.12 }]);
  S.defineSfx('jump', [{ type: 'triangle', f0: 300, f1: 700, at: 0, dur: 0.3, vol: 0.07 }, { type: 'noise', at: 0.55, dur: 0.12, vol: 0.1, bp: 700, q: 0.8 }]);
  S.defineSfx('beep', [{ type: 'square', f0: 660, f1: 660, at: 0, dur: 0.08, vol: 0.03 }]);
  const CARC = ['#e8303e', '#3a8ad0', '#f4c83a', '#5ac05a', '#ff8a3a', '#f0f0f0', '#8a5ad0'];
  let held = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the canal and the road as plain steps, shared by the game and the bot ----------
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  function plan(st, L) {
    st.ships = L.ships.map((k, i) => ({ k, ta: 4.6 + i * L.S + (rnd(st) - 0.5) * 1.0, done: false, crash: false, z: ZFAR + 1, seen: false }));
    const W = st.ships.map((s) => { const r = SHIPS[s.k].req; return [s.ta - (r - 30) / RATE - 0.4, s.ta + 1.0 + (r - 30) / RATE + 0.4]; }); const end = st.ships[st.ships.length - 1].ta + 6;
    st.cars = []; let t = 1.4; while (t < end) { const w = W.find((q) => t > q[0] && t < q[1]); if (w) { t = w[1] + 0.1; continue; } const dir = rnd(st) < 0.5 ? 1 : -1; st.cars.push({ dir, ta: t, s: 'wait', col: CARC[Math.floor(rnd(st) * CARC.length)], x: 0, y: DECK, t: 0, rot: 0 }); t += L.gap + rnd(st) * 1.4; }
  }
  const entry = (c) => (c.dir > 0 ? PL : PR), exitX = (c) => (c.dir > 0 ? PR : PL);
  function launch(st, c, ev) { const a = st.a; if (a <= 30) { c.s = 'jump'; c.t = 0; c.x0 = c.x; c.x1 = exitX(c) + c.dir * 14; c.ha = 8 + a * 0.6; ev && ev.push('jump'); } else { c.s = 'splash'; c.t = 0; c.x0 = c.x; ev && ev.push('splash'); } }
  // inp: { hold }
  function step(st, L, inp, ev) {
    st.t += DT; st.a = clamp(st.a + (inp.hold ? RATE : -RATE) * DT, 0, AMAX);
    for (const s of st.ships) { const pz = s.z; s.z = 1 + (s.ta - st.t) * VZ; if (!s.seen && s.z <= ZFAR) { s.seen = true; ev && ev.push('horn'); }
      if (!s.done && pz > 1 && s.z <= 1) { s.done = true; if (st.a >= SHIPS[s.k].req) ev && ev.push('pass'); else { s.crash = true; ev && ev.push('crunch'); } } }
    st.ships = st.ships.filter((s) => s.z > 0.33);
    for (const c of st.cars) { const ent = entry(c);
      if (c.s === 'wait') { c.x = ent - c.dir * (c.ta - st.t) * CV; if (st.t >= c.ta) { if (st.a < 12) c.s = 'span'; else launch(st, c, ev); } continue; }
      if (c.s === 'span') { c.x += c.dir * CV * DT; if (st.a >= 12) launch(st, c, ev); else if ((c.x - exitX(c)) * c.dir > 12) { c.s = 'away'; ev && ev.push('over'); } continue; }
      if (c.s === 'away') { c.x += c.dir * CV * DT; continue; }
      c.t += DT;
      if (c.s === 'jump') { const u = clamp(c.t / 0.75, 0, 1); c.x = c.x0 + (c.x1 - c.x0) * u; c.y = DECK - 4 * c.ha * u * (1 - u); c.rot = (0.5 - u) * 0.6 * c.dir; if (u >= 1) { c.s = 'away'; c.y = DECK; c.rot = 0; ev && ev.push('land'); } }
      else if (c.s === 'splash') { const u = clamp(c.t / 0.5, 0, 1); c.x = c.x0 + c.dir * u * 10; c.y = DECK + u * u * (YB + 8 - DECK); c.rot = u * 1.4 * c.dir; if (u >= 1 && !c.wet) { c.wet = true; ev && ev.push('wet'); } }
    }
    st.cars = st.cars.filter((c) => !(c.s === 'away' && (c.x < -20 || c.x > 200)) && !(c.s === 'splash' && c.t > 2.4));
  }
  const fresh = (L, seed) => { const st = { t: 0, r: seed, a: 0, ships: [], cars: [] }; plan(st, L); return st; };

  // ---------- the drawing helpers ----------
  const wl = (z) => HZ + (YB - HZ) / z, bankL = (y) => 82 - (y - HZ) * 92 / 220, bankR = (y) => 98 + (y - HZ) * 92 / 220;
  function ship(g, b, s, t, night, id) {
    const sc = 1 / s.z, y = wl(s.z), x = 90, T = SHIPS[s.k], hw = T.w / 2 * sc, H = (s.crash ? 0.55 : 1) * T.h * sc, bob = Math.sin(t * 2 + s.ta) * 0.4 * sc;
    g.ell(x, y + 0.6 * sc, hw * 1.4, 1.8 * sc, 'white', 5, id);      // the bow wave
    if (s.k === 'barge') { g.poly([[x - hw, y - 5 * sc + bob], [x + hw, y - 5 * sc + bob], [x + hw * 0.8, y + bob], [x - hw * 0.8, y + bob]], '#a8482a', (px, py) => (g.wy(py) < y - 3.6 * sc ? 4 : 3), id);
      [['#e8303e', -0.6], ['#3a8ad0', 0], ['#f4c83a', 0.6]].forEach(([c, o], k) => g.rect(x + o * hw - hw * 0.28, y - 5 * sc - 7 * sc + bob, hw * 0.56, 7 * sc, c, (px, py) => ((Math.floor(g.wx(px) / Math.max(1, sc * 1.6)) % 2) ? 3 : 4), id));
      g.rect(x - hw * 0.25, y - 5 * sc - H * 0.95 + bob, hw * 0.5, H * 0.35, 'white', 4, id); g.rect(x - hw * 0.18, y - 5 * sc - H * 0.9 + bob, hw * 0.36, H * 0.1, night ? '#ffd27a' : '#3a5a8a', night ? 5 : 3, id, night ? 1 : 0); }
    else if (s.k === 'ferry') { g.poly([[x - hw, y - 6 * sc + bob], [x + hw, y - 6 * sc + bob], [x + hw * 0.7, y + bob], [x - hw * 0.7, y + bob]], '#2a3a5a', 3, id); g.rect(x - hw * 0.9, y - 6 * sc - H * 0.45 + bob, hw * 1.8, H * 0.45, 'white', (px, py) => (g.wy(py) < y - 6 * sc - H * 0.42 ? 5 : 4), id);
      for (let r = 0; r < 2; r++) for (let k = -3; k <= 3; k++) g.rect(x + k * hw * 0.24 - hw * 0.08, y - 6 * sc - H * (0.38 - r * 0.18) + bob, hw * 0.16, H * 0.08, night ? '#ffd27a' : '#3a7ac0', night ? 5 : 3, id, night ? 1 : 0);
      g.rect(x - hw * 0.5, y - 6 * sc - H * 0.62 + bob, hw, H * 0.18, 'white', 5, id); g.rect(x - hw * 0.14, y - 6 * sc - H + bob, hw * 0.28, H * 0.38, '#d8302a', 3, id); g.rect(x - hw * 0.14, y - 6 * sc - H + bob, hw * 0.28, H * 0.08, '#1a1a1a', 1, id); }
    else if (s.k === 'yacht') { g.poly([[x - hw, y - 4 * sc + bob], [x + hw, y - 4 * sc + bob], [x, y + bob]], 'white', 4, id); g.line(x, y - 4 * sc + bob, x, y - H + bob, '#c8c8d0', 4, Math.max(0.4, 0.6 * sc), id);
      if (!s.crash) { const r = H * 0.3; g.ell(x, y - H * 0.55 + bob, r, r * 1.1, '#e8303e', (px, py, nx, ny) => { const a = Math.atan2(ny, nx); return (Math.floor((a + 4) * 2.2) % 3 === 0) ? 5 : nx * 0.4 - ny * 0.6 > 0.3 ? 4 : 3; }, id); g.ell(x, y - H * 0.55 + bob, r * 0.4, r * 1.06, '#3a6ad0', 3, id); } }
    else { g.poly([[x - hw, y - 7 * sc + bob], [x + hw, y - 7 * sc + bob], [x + hw * 0.75, y + bob], [x - hw * 0.75, y + bob]], '#6a3a1e', (px, py) => (g.wy(py) < y - 5.6 * sc ? 4 : 3), id); g.rect(x - hw, y - 5 * sc + bob, hw * 2, 1.2 * sc, '#f0e0b0', 4, id);
      g.line(x, y - 7 * sc + bob, x, y - H + bob, '#5a3a1e', 3, Math.max(0.5, 0.9 * sc), id); g.line(x, y - 6 * sc + bob, x, y + 6 * sc, '#5a3a1e', 3, Math.max(0.4, 0.6 * sc), id);
      if (!s.crash) for (let k = 0; k < 3; k++) { const yy = y - 7 * sc - H * (0.18 + k * 0.26) + bob, ww = hw * (1.5 - k * 0.32), hh = H * 0.2; g.rect(x - ww, yy - hh, ww * 2, hh, '#f4ecd0', (px, py) => (g.wy(py) < yy - hh * 0.8 ? 5 : g.wy(py) > yy - hh * 0.25 ? 3 : 4), id); g.line(x - ww * 1.05, yy - hh, x + ww * 1.05, yy - hh, '#5a3a1e', 3, Math.max(0.4, 0.5 * sc), id); }
      g.poly([[x, y - H + bob], [x + 5 * sc, y - H + 1.4 * sc + bob], [x, y - H + 2.8 * sc + bob]], '#e8303e', 4, id); }
    if (night) { g.rect(x - 0.6 * sc, y - H - 1 * sc + bob, 1.2 * sc, 1.2 * sc, 'white', 5, 0, 1); g.rect(x + hw * 0.7, y - 4 * sc + bob, 1.4 * sc, 1.2 * sc, '#ff3a3a', 5, 0, 1); g.rect(x - hw * 0.7 - 1.4 * sc, y - 4 * sc + bob, 1.4 * sc, 1.2 * sc, '#3aff6a', 5, 0, 1); }
    if (s.crash) { g.line(x, y - H + bob, x + 6 * sc, y - H + 4 * sc + bob, '#5a3a1e', 3, 0.6, id); }
    b.outline(id);
  }
  function car(g, b, c, id) { const ca = Math.cos(c.rot), sa = Math.sin(c.rot), P = (u, v) => [c.x + u * ca - v * sa, c.y + u * sa + v * ca], d = c.dir;
    g.poly([P(-6, -1), P(6, -1), P(6, -4), P(-6, -4)], c.col, 3, id); g.poly([P(-3.6 * d, -4), P(2.6 * d, -4), P(1.6 * d, -7), P(-2.6 * d, -7)], c.col, 4, id); g.poly([P(-2.2 * d, -4.4), P(1.8 * d, -4.4), P(1.0 * d, -6.4), P(-1.6 * d, -6.4)], '#bfe8ff', 4, id);
    [[-3.8], [3.8]].forEach(([u]) => { const w = P(u, -0.6); g.ell(w[0], w[1], 1.4, 1.4, '#1a1a1a', 1, id); }); const hl = P(6 * d, -2.6); g.rect(hl[0] - 0.5, hl[1] - 0.5, 1, 1, '#fff0a0', 5, id); b.outline(id); }
  function splashFx(w, x, y, k, G) { for (let i = 0; i < 12 * k; i++) { const a = -Math.PI / 2 + (G.rand() - 0.5) * 1.7, v = (50 + G.rand() * 70); w.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2, wy: y }); } }

  Stage.run({
    slug: 'drawbridge', title: 'DRAWBRIDGE', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV, far: true,
    hint: { type: 'hold', x: 180, y: 520 }, uiColors: { edge: '#f4c83a', text: '#ffffff', panel: 'rgba(20, 50, 60, 0.92)', dim: '#6a9aa0' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, drops: [] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d, 1 + Math.floor(G.rand() * 1e6)); w.drops = []; held = false;
      if (d.night) { const h = HD.hourKeys(0.2, 'night'); h.cold = h.cold.slice(0, 4).concat([0.3]); G.mood.night = 1; G.mood.hour = h; G.mood.dim = 0; } else { G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = 0; } G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the canal running away between the quays, and the gabled houses on both banks ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], nt = !!d.night;
      g.poly([[82, HZ], [98, HZ], [bankR(WH), WH], [bankL(WH), WH]], '#2a9aa0', (px, py) => { const y = g.wy(py), x = g.wx(px), q = (y - HZ) / 220, str = Math.abs(Math.sin((x - 90) / Math.max(4, q * 60) * 3 + y * 0.3)) > 0.992; return (q < 0.15 ? 4 : q < 0.5 ? 3 : 2) + (str ? 2 : 0); });
      [[0, bankL], [1, bankR]].forEach(([sd, edge]) => { const P = sd ? [[98, HZ], [WW, HZ], [WW, WH], [bankR(WH), WH]] : [[0, HZ], [82, HZ], [bankL(WH), WH], [0, WH]]; g.poly(P, '#c8a888', (px, py) => { const x = g.wx(px), y = g.wy(py), e = edge(y), dz = (YB - HZ) / Math.max(1, y - HZ), row = Math.floor(dz * 8), fr = dz * 8 - row; const off = Math.abs(x - e); if (off < 1.4 + (y - HZ) * 0.03) return 2; return fr < 0.08 * (y - HZ) / 40 + 0.05 ? 2 : HD.hash(row, Math.floor((x - e) / (3 + (y - HZ) * 0.12))) < 0.3 ? 4 : 3; }); });
      [4.4, 3.1, 2.2, 1.55, 0.72].forEach((z) => [-1, 1].forEach((sd) => { const sc = 1 / z, y = wl(z), x = sd < 0 ? bankL(y) - 4 * sc : bankR(y) + 4 * sc; if (x < -10 || x > 190) return; g.rect(x - 0.6 * sc, y - 12 * sc, 1.2 * sc, 12 * sc, '#5a3a2a', 3); [[0, -15, 6], [-3, -12, 4.4], [3, -12, 4.4]].forEach(([dx, dy, r]) => g.ell(x + dx * sc, y + dy * sc, r * sc, r * 0.85 * sc, '#3a8a3a', (px, py, nx, ny) => (nx * 0.4 - ny * 0.6 > 0.3 ? 5 : nx * 0.4 - ny * 0.6 < -0.4 ? 2 : 3))); }));
      // the houses: stepped gables in bright colours, smaller toward the horizon
      const HOUSE = ['#c8402a', '#e0a040', '#2a9a8a', '#f0ece0', '#8a5aa0', '#d86a4a', '#3a6ab0'];
      [5, 3.6, 2.6, 1.9, 0.8, 0.62].forEach((z, k) => [-1, 1].forEach((sd) => { const sc = 1 / z, y = wl(z), base = sd < 0 ? bankL(y) - 2 * sc : bankR(y) + 2 * sc, wd = 16 * sc, ht = (26 + (k % 3) * 6) * sc, x0 = sd < 0 ? base - wd : base, col = HOUSE[(k * 3 + (sd > 0 ? 2 : 0)) % HOUSE.length];
        if (z < 1 && (x0 + wd < 0 || x0 > WW)) return; g.rect(x0, y - ht, wd, ht, col, (px, py) => (g.wy(py) < y - ht + 1.5 * sc ? 4 : 3));
        for (let st2 = 0; st2 < 3; st2++) g.rect(x0 + wd * (0.15 + st2 * 0.12), y - ht - (st2 + 1) * 3 * sc, wd * (0.7 - st2 * 0.24), 3 * sc, col, 3);
        for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 2; c2++) g.rect(x0 + wd * (0.2 + c2 * 0.4), y - ht + (5 + r * 7) * sc, wd * 0.22, 4 * sc, nt ? '#ffd27a' : '#3a4a6a', nt ? 4 : 2, 0, nt && (r + c2 + k) % 2 ? 1 : 0); g.rect(x0 + wd * 0.38, y - 6 * sc, wd * 0.24, 6 * sc, '#5a3a2a', 2); }));
    },
    // the sky, the town's towers and a windmill where the canal meets the horizon
    far(G, w, b, cam, s) {
      const nt = !!(w.d && w.d.night), SK = nt ? [[80, '#141a4c'], [150, '#1e2462'], [200, '#2a2e78'], [640, '#3a3a8a']] : [[70, '#3a8ae0'], [130, '#52a0ea'], [180, '#72b8f0'], [640, '#a0d0f4']];
      let y0 = 0; for (const q of SK) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      if (nt) { for (let i = 0; i < 50; i++) b.rect((i * 71) % 360, (i * 37) % 180, 1, 1, 'white', 5, 0, 1); b.ell(280, 60, 12, 12, '#fff6dc', 5, 0, 1); } else for (let i = 0; i < 3; i++) { const x = ((i * 140 + G.t * 4) % 460) - 60, y = 40 + i * 40; for (let k = 0; k < 4; k++) b.ell(x + k * 14, y - (k % 2) * 5, 14, 9, 'white', 5, 0, 1); }
      const sk = nt ? '#2a2a50' : '#7a8ab0'; b.rect(120, 176, 120, 24, sk, 3, 0, 1); b.rect(150, 150, 10, 30, sk, 3, 0, 1); b.poly([[148, 150], [162, 150], [155, 128]], sk, 3, 0, 1); b.rect(196, 160, 14, 20, sk, 3, 0, 1);
      b.rect(222, 162, 6, 18, sk, 3, 0, 1); const ma = G.t * 1.2; for (let k = 0; k < 4; k++) { const a = ma + k * Math.PI / 2; b.line(225, 162, 225 + Math.cos(a) * 14, 162 + Math.sin(a) * 14, sk, 3, 2, 0, 1); }
      if (nt) for (let i = 0; i < 14; i++) b.rect(124 + i * 8, 182 + (i % 3) * 4, 2, 2, '#ffd27a', 5, 0, 1);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in; w.drops = w.drops.filter((q) => { q.vy += 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; return q.y < q.wy + 1 && q.life > 0; });
      if (G.punch) return;
      const hold = (I.down && G.mode === 'play') || false, pa = st.a, ev = []; step(st, d, { hold }, ev); if ((st.a > 0 && st.a < AMAX) && Math.floor(st.t * 5) !== Math.floor((st.t - DT) * 5)) G.sfx('beep');
      ev.forEach((e) => {
        if (e === 'horn') G.sfx('horn');
        else if (e === 'pass') { G.sfx('pass'); G.sfx('horn'); G.add(200 * G.level, 90, 120); G.float('ALL CLEAR!', 90, 110, 'gold'); G.gain(1); }
        else if (e === 'crunch') { G.sfx('crunch'); G.hurt('CRUNCH!'); if (G.mode === 'play') G.closeUp(90, 150, 3.0, 0.5); }
        else if (e === 'jump') { G.sfx('jump'); G.float('AIRTIME!', 90, DECK - 30, 'gold'); G.add(150 * G.level, 90, DECK - 20); }
        else if (e === 'splash') G.sfx('splash');
        else if (e === 'wet') { const c = st.cars.find((q) => q.s === 'splash' && q.wet && !q.fx); if (c) { c.fx = true; splashFx(w, c.x, YB + 6, 1.4, G); } G.hurt('SPLASH!'); if (G.mode === 'play' && c) G.closeUp(c.x, YB, 3.0, 0.4); }
        else if (e === 'over') G.add(10 * G.level);
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, nt = !!d.night;
      // wakes and glints on the canal
      for (let k = 0; k < 10; k++) { const z = 0.4 + ((k * 0.61 + t * 0.2) % 5.5), y = wl(z), sc = 1 / z; g.rect(90 - 6 * sc + Math.sin(k * 3) * 10 * sc, y, 4 * sc, 0.8, 'white', 4); }
      // ships still beyond the bridge
      st.ships.filter((s) => s.z >= 1).sort((a, c) => c.z - a.z).forEach((s) => ship(g, b, s, t, nt, G.id()));
      // the bridge: piers, the fixed decks, the towers, then the two leaves at their angle
      [[PL - 6, 10], [PR - 4, 10]].forEach(([x, wd]) => g.rect(x, DECK + 4, wd, YB + 10 - DECK, '#8a8478', (px) => (g.wx(px) < x + 2 ? 4 : 3)));
      [[0, PL], [PR, WW]].forEach(([a, c]) => { g.rect(a, DECK, c - a, 5, '#2a6a4a', (px, py) => (g.wy(py) < DECK + 1 ? 4 : 2)); for (let x = a; x < c; x += 4) g.rect(x, DECK - 6, 0.8, 6, '#f0f0e8', 4); g.rect(a, DECK - 6.4, c - a, 1, '#f0f0e8', 5); });
      [[PL - 16, 0], [PR, 1]].forEach(([x, k]) => { g.rect(x, 120, 16, DECK - 120, '#b84a3a', (px, py) => { const yy = g.wy(py), xx = g.wx(px), row = Math.floor(yy / 3); return yy - row * 3 < 0.5 || ((xx + (row % 2) * 3) % 6 + 6) % 6 < 0.5 ? 2 : 3; }); g.poly([[x - 2, 120], [x + 18, 120], [x + 8, 104]], '#3a4a5a', (px) => (g.wx(px) < x + 8 ? 3 : 2));
        g.rect(x + 4, 130, 8, 9, k === 0 ? '#f4e8c8' : nt ? '#ffd27a' : '#2a3a5a', k === 0 ? 4 : nt ? 4 : 2, 0, nt ? 1 : 0); g.rect(x + 4, 146, 8, 7, nt ? '#ffd27a' : '#2a3a5a', nt ? 4 : 2, 0, nt ? 1 : 0); if (nt) g.light(x + 8, 140, 18, 1.6); });
      { const a = st.a * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); [[PL, 1], [PR, -1]].forEach(([px0, sd]) => { const tip = [px0 + sd * LEAF * ca, DECK - LEAF * sa], nrm = [sa * sd, ca];
        g.poly([[px0, DECK], tip, [tip[0] + nrm[0] * 5, tip[1] + nrm[1] * 5], [px0 + nrm[0] * 5, DECK + nrm[1] * 5]], '#2a6a4a', (pxx, pyy) => 3); g.line(px0, DECK, tip[0], tip[1], '#3a3a40', 2, 1.2);
        const up = [-sd * sa, -ca]; for (let k = 0; k <= 8; k++) { const u = k / 8, bx = px0 + sd * LEAF * ca * u, by = DECK - LEAF * sa * u; g.line(bx, by, bx + up[0] * 6, by + up[1] * 6, '#f0f0e8', 4, 0.5); }
        g.line(px0 + up[0] * 6, DECK + up[1] * 6, tip[0] + up[0] * 6, tip[1] + up[1] * 6, '#f0f0e8', 5, 0.6); if (nt) { g.rect(tip[0] - 1, tip[1] - 8 * ca - 1, 2, 2, '#ff3a3a', 5, 0, 1); g.light(tip[0], tip[1] - 6, 12, 1.4); } }); }
      if (nt) [12, 32, 148, 168].forEach((x) => { g.rect(x - 0.5, DECK - 14, 1, 8, '#3a3a40', 2); g.ell(x, DECK - 15, 1.6, 1.6, '#ffe8a0', 5, 0, 1); g.light(x, DECK - 8, 20, 1.6); });
      // the bridge keeper in the left tower's window
      b.top = Math.round(g.Y(130)); b.clip = Math.round(g.Y(139)); PP.draw(b, g.X(PL - 8), g.Y(146), { skin: '#e8b08a', hair: ['white', 3], hairStyle: 'short', top: 'jacket', c: ['#2a4a8a', 3], hat: 'flatcap', hc: ['#2a3a5a', 2], tache: true, iris: 'wood' }, { K: g.K * 0.42, id: G.id(), expr: st.a > 5 ? 'hope' : 'calm', look: 0.6, side: 1, arms: [[0.8, 1.2], [0.8, 1.2]] }); b.top = 0; b.clip = 0;
      // cars on the road, in the air, in the water
      st.cars.forEach((c) => { if (c.s === 'wait' && (c.x < -14 || c.x > 194)) return; if (c.s === 'splash' && c.wet) { const bob = Math.sin(t * 4) * 0.6; g.rect(c.x - 6, YB + 4 + bob, 12, 3, c.col, 3); g.ell(c.x, YB + 2 + bob, 1.6, 1.6, '#e8b08a', 4); g.line(c.x + 1, YB + 1 + bob, c.x + 3, YB - 2 + Math.sin(t * 9) * 1.5, '#e8b08a', 4, 0.6); return; } car(g, b, c, G.id()); });
      // ships that have come through
      st.ships.filter((s) => s.z < 1).sort((a, c) => c.z - a.z).forEach((s) => ship(g, b, s, t, nt, G.id()));
      w.drops.forEach((q) => g.rect(q.x - 0.8, q.y - 0.8, 1.6, 1.6, '#d8f8ff', 5));
      // gulls
      for (let k = 0; k < 2; k++) { const x = ((k * 90 + t * 12) % 220) - 20, y = 70 + k * 18 + Math.sin(t * 2 + k) * 4, f = Math.floor(t * 6 + k) % 2; g.line(x - 3, y - (f ? 2 : 0), x, y, 'white', 5, 0.6); g.line(x, y, x + 3, y - (f ? 2 : 0), 'white', 5, 0.6); }
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#d0f0f0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got, c = on ? '#f4ecd0' : '#1a3a40'; ui.px(x - 6, 15, 12, 3, on ? '#6a3a1e' : '#1a3a40'); ui.px(x - 4, 7, 8, 7, c); ui.px(x - 0.5, 5, 1, 10, on ? '#5a3a1e' : '#1a3a40'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#1a3a40'); })); }
      // the dial: the leaves' angle, a red mark at what the next ship needs, and how long until it arrives
      { const cx = 44, cy = 74, R = 26, nx = st.ships.find((s) => !s.done); ui.box(cx - R - 6, cy - R - 8, 2 * R + 12, R + 26, 'rgba(10, 24, 30, 0.85)', '#6ab0b0');
        for (let k = 0; k <= 18; k++) { const a = Math.PI - k / 18 * Math.PI * (90 / 90); if (k * 5 > 90) break; const x = cx + Math.cos(Math.PI - k * 5 * Math.PI / 180) * R, y = cy - Math.sin(k * 5 * Math.PI / 180) * R; ui.px(x - 0.5, y - 0.5, 1.5, 1.5, '#6ab0b0'); }
        if (nx) { const ra = SHIPS[nx.k].req * Math.PI / 180; for (let q = 0; q < 6; q++) ui.px(cx + Math.cos(ra) * (R - q) - 1, cy - Math.sin(ra) * (R - q) - 1, 2, 2, '#ff4a4a'); }
        const aa = st.a * Math.PI / 180; for (let q = 0; q < R - 2; q += 1.5) ui.px(cx + Math.cos(aa) * q - 1, cy - Math.sin(aa) * q - 1, 2, 2, nx && st.a >= SHIPS[nx.k].req ? '#7aff9a' : '#f4c83a');
        ui.text(nx ? 'SHIP ' + Math.max(0, nx.ta - st.t).toFixed(1) + 'S' : 'ALL THROUGH', cx, cy + 6, '#d0f0f0'); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#0a1a1e'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#f4c83a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 12) { ui.box(50, 470, 260, 18, 'rgba(20, 50, 60, 0.88)', '#f4c83a'); ui.text('HOLD TO RAISE IN TIME FOR THE SHIP', 180, 476, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 50, 60, 0.92)', '#f4c83a');
      ui.text('SMOOTH SAILING!', 180, 244, '#f4c83a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#d0f0f0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#f4c83a'); ui.text(d.line, 180, 352, '#d0f0f0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(20, 50, 60, 0.9)', '#f4c83a');
      ui.big('DRAWBRIDGE', 180, 166, 30, '#ffffff', '#f4c83a'); ui.text('YOU KEEP THE OLD BRIDGE OVER THE CANAL', 180, 210, '#d0f0f0');
      ui.text('HOLD TO RAISE IT, LET GO TO LOWER', 180, 236, '#ffffff'); ui.text('SHIPS CANNOT STOP', 180, 250, '#ffffff'); ui.text('CARS WILL NOT', 180, 264, '#f4c83a'); ui.text('IT TAKES TWO SECONDS TO GO UP', 180, 284, '#d0f0f0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#d0f0f0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(20, 50, 60, 0.92)', '#f4c83a');
      ui.big(G.won ? 'KEEPER OF THE YEAR' : 'BRIDGE CLOSED', 180, 220, 20, '#ffffff', G.won ? '#f4c83a' : '#8ab0b0'); ui.text(G.won ? 'EVERY MAST WHOLE, EVERY CAR DRY' : 'TOO MANY MASTS AND WET CARS', 180, 264, '#d0f0f0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4c83a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: held };
      const st = o.st, nx = st.ships.find((s) => !s.done), passing = st.ships.some((s) => s.done && !s.crash && s.z > 0.8);
      let want = passing; if (nx) { const need = Math.max(0, SHIPS[nx.k].req + 3 - st.a) / RATE; if (nx.ta - st.t <= need + 0.1) want = true; }
      held = want; return { down: want, x: 180, y: 520 };
    },
  });
})();
