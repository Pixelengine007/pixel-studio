// BUNGEE OPERATOR (arcade #19), new 13 Dec 2026 at the arcade quality bar. A red bridge high over a sandstone gorge, a green river below.
// You run the bungee platform. Each customer steps on the scale; drag up or down to set the cord's slack length (the dashed line), let go
// and they jump. A heavier jumper stretches the cord further. They should just dip their head in the river and spring back: a perfect dip
// scores most, too short is a dull jump, too much cord and they are dunked (a life). Chalk marks on the wall show where each one reached.
// Five rounds: first jumpers; all sizes; only a perfect dip counts; couples jumping together; the dam (the river rises and falls).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 180, WH = 320, KP = 2.0, AX = 96, AY = 54, DECK = 50, GV = 200, KC = 600, HB = 25, WY0 = 280, RAFTX = 64, DT = 1 / 60, LMIN = 30, LMAX = 180, DRAG = 0.6;
  const J1 = [[72, 'man'], [64, 'girl'], [80, 'suit'], [68, 'teen'], [76, 'man'], [70, 'girl'], [78, 'suit'], [66, 'teen']];
  const J2 = [[38, 'kid'], [118, 'big'], [55, 'girl'], [100, 'suit'], [44, 'kid'], [125, 'muscle'], [62, 'gran'], [90, 'man'], [40, 'kid'], [112, 'big']];
  const J3 = [[66, 'teen'], [92, 'suit'], [50, 'girl'], [110, 'big'], [60, 'gran'], [84, 'man'], [42, 'kid'], [120, 'muscle']];
  const J4 = [[140, 'man+girl'], [70, 'teen'], [152, 'big+gran'], [58, 'girl'], [128, 'teen+kid'], [88, 'suit'], [146, 'suit+girl']];
  const J5 = [[74, 'man'], [104, 'big'], [52, 'girl'], [90, 'suit'], [66, 'teen'], [120, 'muscle'], [45, 'kid']];
  const LV = [
    { name: 'FIRST JUMPERS', line: 'DRAG TO SET THE CORD, LET GO TO JUMP', goal: 3, time: 34, par: 22, q: J1 },
    { name: 'ALL SIZES', line: 'THE HEAVIER, THE MORE IT STRETCHES', goal: 4, time: 46, par: 30, q: J2 },
    { name: 'JUST THE HAIR', line: 'ONLY A PERFECT DIP COUNTS', goal: 3, time: 48, par: 32, q: J3, perfect: true },
    { name: 'TWO AT ONCE', line: 'COUPLES JUMP TOGETHER', goal: 3, time: 48, par: 32, q: J4 },
    { name: 'THE DAM', line: 'THE RIVER RISES AND FALLS', goal: 3, time: 50, par: 34, q: J5, dam: true },
  ];
  S.defineSfx('whoosh', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.08, bp: 900, q: 0.6, att: 0.15 }]);
  S.defineSfx('scream', [{ type: 'sawtooth', f0: 880, f1: 520, at: 0.05, dur: 0.7, vol: 0.035, bp: 1400 }]);
  S.defineSfx('boing', [{ type: 'sine', f0: 140, f1: 300, at: 0, dur: 0.25, vol: 0.12 }, { type: 'triangle', f0: 300, f1: 180, at: 0.2, dur: 0.2, vol: 0.06 }]);
  S.defineSfx('dip', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.1, bp: 1400, q: 0.8 }, { type: 'sine', f0: 600, f1: 900, at: 0.02, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('dunk', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.18, bp: 520, q: 0.5, att: 0.01 }, { type: 'sine', f0: 120, f1: 50, at: 0, dur: 0.3, vol: 0.16 }]);
  S.defineSfx('cheer', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 2400, q: 1 }, { type: 'noise', at: 0.11, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'noise', at: 0.2, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'triangle', f0: 640, f1: 760, at: 0.05, dur: 0.25, vol: 0.05 }]);
  S.defineSfx('boo', [{ type: 'triangle', f0: 260, f1: 180, at: 0, dur: 0.5, vol: 0.07 }]);
  S.defineSfx('laugh', [{ type: 'triangle', f0: 540, f1: 450, at: 0.1, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 520, f1: 430, at: 0.24, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 500, f1: 390, at: 0.38, dur: 0.14, vol: 0.07 }]);
  const LOOK = {
    kid: { skin: '#f0c8a0', hair: ['#e8b040', 3], hairStyle: 'curls', top: 'tee', c: ['#3ab0ff', 3], sleeves: 'short', bottom: 'shorts', bc: ['#ff6a3a', 3], bh: 0.74, bw: 0.9, hat: 'helmet', hc: ['#ffd23a', 4], iris: 'sp1' },
    girl: { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'long', top: 'tee', c: ['#ff5a9a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#2a4a8a', 3], iris: 'wood' },
    man: { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'tee', c: ['#3ac07a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#c8a060', 3], hat: 'flatcap', hc: ['#3a4a6a', 2], iris: 'wood' },
    suit: { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'slick', top: 'shirt', c: ['white', 4], neck: 'tie', acc: '#d83a3a', bottom: 'trousers', bc: ['#3a3a5a', 2], bw: 1.08, iris: 'wood' },
    big: { skin: '#e0a880', hair: ['#c85a2a', 3], hairStyle: 'short', top: 'tee', c: ['#ffd02a', 4], sleeves: 'short', bottom: 'shorts', bc: ['#3a6ad0', 3], bw: 1.3, belly: 1, tache: true, iris: 'rock' },
    gran: { skin: '#f0c8a0', hair: ['white', 4], hairStyle: 'bun', top: 'blouse', c: ['#b06ad0', 3], bottom: 'skirt', bc: ['#5a3a7a', 2], iris: 'wood' },
    muscle: { skin: '#7a4a2a', hair: ['ink', 1], hairStyle: 'bald', top: 'tee', c: ['#ff3a3a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#1a1a2a', 1], bw: 1.35, bh: 1.04, iris: 'wood' },
    teen: { skin: '#f0c8a0', hair: ['#3a2416', 2], hairStyle: 'bob', top: 'tee', c: ['#8a5ad0', 3], sleeves: 'short', bottom: 'trousers', bc: ['#2a6a9a', 3], bh: 0.92, iris: 'sp1' },
  };
  const OP = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['#ff8a1a', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#3a4a5a', 2], hat: 'flatcap', hc: ['#2a6ad0', 3], iris: 'wood' };
  const FANS = [{ skin: '#e8b08a', hair: ['straw', 3], hairStyle: 'long', top: 'dress', c: ['#3ad0c0', 3], iris: 'sp1' }, { skin: '#6a3a22', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#ffd02a', 4], sleeves: 'short', bottom: 'shorts', bc: ['#5a5a7a', 2], iris: 'wood' },
    { skin: '#f0c8a0', hair: ['#c85a2a', 3], hairStyle: 'pigtails', top: 'tee', c: ['#ff6a9a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a6ad0', 3], bh: 0.8, iris: 'sp1' }, { skin: '#c88a5a', hair: ['white', 3], hairStyle: 'short', top: 'shirt', c: ['#7a9ad0', 3], bottom: 'trousers', bc: ['#c8b890', 3], hat: 'boater', hc: ['#e8d090', 4], band: '#d83a3a', iris: 'wood' }];
  const CREW = { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#ff5a2a', 3], hat: 'helmet', hc: ['#ff3a3a', 3], iris: 'wood' };
  const CL = [[46, DECK + 6], [44, 80], [50, 108], [42, 140], [46, 170], [38, 200], [42, 232], [34, 262], [38, 290], [36, WH]], CR = [[136, DECK + 6], [140, 84], [134, 116], [142, 150], [136, 186], [144, 220], [138, 250], [146, 280], [144, WH]];
  const edge = (P, y) => { for (let i = 0; i < P.length - 1; i++) if (y <= P[i + 1][1]) { const u = (y - P[i][1]) / (P[i + 1][1] - P[i][1] || 1); return P[i][0] + (P[i + 1][0] - P[i][0]) * Math.max(0, u); } return P[P.length - 1][0]; };
  let plan = null, SB = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  // ---------- the jump as plain steps, shared by the game and the bot ----------
  const water = (L, t) => (L.dam ? WY0 + 14 * Math.sin(t * 0.55) : WY0);
  const verdict = (dd) => (dd < -10 ? 'short' : dd < 0 ? 'close' : dd <= 6 ? 'perfect' : dd <= 16 ? 'good' : 'dunk');
  const counts = (L, r) => (L.perfect ? r === 'perfect' : r === 'perfect' || r === 'good');
  function phys(st) { const p = st.p, v = st.v, dx = p.x - AX, dy = p.y - AY, d = Math.hypot(dx, dy) || 1, s = d - st.len; let ax = 0, ay = GV;
    if (s > 0) { const k = KC / st.j[0], ux = dx / d, uy = dy / d, vr = v.x * ux + v.y * uy, a = k * s + 0.16 * Math.sqrt(k) * vr; ax -= a * ux; ay -= a * uy; }
    v.x += ax * DT; v.y += ay * DT; p.x += v.x * DT; p.y += v.y * DT; return s; }
  // inp: { len: the cord being set (or null), release: the finger came up }
  function step(st, L, inp, ev) {
    st.t += DT; st.mT += DT; const m = st.mode;
    if ((m === 'walk' || m === 'ready') && inp.len !== null && inp.len !== undefined) st.len = clamp(inp.len, LMIN, LMAX);
    if (m === 'walk') { const u = sm(st.mT / 0.7); st.p = { x: 160 + (AX - 2 - 160) * u, y: DECK }; if (st.mT >= 0.7) { st.mode = 'ready'; st.mT = 0; } return; }
    if (m === 'ready') { if (inp.release && st.mT > 0.2) { st.mode = 'fall'; st.mT = 0; st.p = { x: AX - 1, y: DECK - 2 }; st.v = { x: 14, y: -50 }; st.low = -1e9; st.res = null; st.after = 0; st.dd = 0; ev && ev.push('jump'); } return; }
    if (m === 'fall') { const s = phys(st); st.beta = st.mT < 0.45 ? Math.PI * sm(st.mT / 0.45) : Math.PI + clamp(-st.v.x * 0.004, -0.3, 0.3);
      const hy = st.p.y - HB * Math.cos(st.beta);
      if (!st.res) { if (hy > st.low) st.low = hy; if (st.mT > 0.5 && st.v.y < 0 && s > 0) { st.dd = st.low - water(L, st.t); st.res = verdict(st.dd); ev && ev.push('res'); } }
      else { st.after += DT; if (st.after > 1.15) { st.mode = 'lower'; st.mT = 0; st.from = { x: st.p.x, y: st.p.y }; } }
      return; }
    if (m === 'lower') { const u = sm(st.mT / 0.65), wy = water(L, st.t); st.p = { x: st.from.x + (RAFTX + 6 - st.from.x) * u, y: st.from.y + (wy - HB + 2 - st.from.y) * u }; st.beta = Math.PI + 0.3 * Math.sin(u * Math.PI);
      if (st.mT >= 0.65) { st.raft = st.j; st.n += 1; st.j = L.q[st.n % L.q.length]; st.mode = 'walk'; st.mT = 0; st.p = { x: 160, y: DECK }; st.res = null; ev && ev.push('next'); } }
  }
  const fresh = (L) => ({ t: 0, mode: 'walk', mT: 0, n: 0, j: L.q[0], len: 90, p: { x: 160, y: DECK }, v: { x: 0, y: 0 }, beta: 0, low: 0, res: null, after: 0, dd: 0, raft: null, from: null });
  // the bot: where would the head reach with this cord, letting go after `wait` frames?
  function reach(st, L, len, wait) { const c = JSON.parse(JSON.stringify(st)); c.len = len; for (let k = 0; k < wait; k++) step(c, L, { len: null, release: false }, null);
    const ev = []; step(c, L, { len, release: true }, ev); for (let k = 0; k < 400 && !c.res; k++) step(c, L, { len: null, release: false }, ev); return c.res ? c.dd : -999; }
  function cordFor(st, L, wait) { let a = LMIN, b = LMAX; for (let k = 0; k < 22; k++) { const mid = (a + b) / 2; if (reach(st, L, mid, wait) < 3) a = mid; else b = mid; } return (a + b) / 2; }

  // ---------- a figure turned to any angle: drawn upright in a small picture, then copied turned about the ankles ----------
  function spin(dst, src, sx0, sy0, dx0, dy0, a) {
    const ca = Math.cos(a), sn = Math.sin(a); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; Object.values(src.box).forEach((q) => { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[2] + 1); by1 = Math.max(by1, q[3] + 1); }); if (bx0 > bx1) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].forEach(([cx, cy]) => { const u = cx - sx0, v = cy - sy0, X = dx0 + ca * u - sn * v, Y = dy0 + sn * u + ca * v; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); });
    const ya = Math.max(Math.floor(y0), dst.top || 0), yb = Math.min(Math.ceil(y1) + 1, dst.H, dst.clip || dst.H), xa = Math.max(Math.floor(x0), 0), xb = Math.min(Math.ceil(x1) + 1, dst.W), SW = src.W, SH = src.H;
    for (let Y = ya; Y < yb; Y++) for (let X = xa; X < xb; X++) { const du = X + 0.5 - dx0, dv = Y + 0.5 - dy0, su = Math.floor(sx0 + ca * du + sn * dv), sv = Math.floor(sy0 - sn * du + ca * dv); if (su < 0 || sv < 0 || su >= SW || sv >= SH) continue;
      const si = sv * SW + su; if (src.R[si] < 0) continue; const di = Y * dst.W + X; dst.R[di] = src.R[si]; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = src.ID[si]; }
  }
  // the jumper (or a couple) drawn upright with the feet at (fx, fy) in buffer b
  function jumper(b, j, fx, fy, K, G, o) { const keys = j[1].split('+'), n = keys.length;
    keys.forEach((k, i) => { const off = n > 1 ? (i ? 4.2 : -4.2) * K : 0, arms = n > 1 ? (i ? [[0.9, 1.4], o.arms[1]] : [o.arms[0], [0.9, 1.4]]) : o.arms; PP.draw(b, fx + off, fy, LOOK[k], { K, id: G.id(), expr: o.expr, look: o.look || 0, side: o.side || 1, arms, walk: o.walk, blink: o.blink }); }); }

  Stage.run({
    slug: 'bungee-operator', title: 'BUNGEE OPERATOR', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.4], levels: LV, far: true,
    hint: { type: 'drag', x: 180, y: 320, x2: 180, y2: 420 }, uiColors: { edge: '#ffd23a', text: '#ffffff', panel: 'rgba(60, 26, 22, 0.9)', dim: '#a87a6a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, drops: [], rings: [], marks: [], len0: 90, armed: false, react: '', reactT: 0, prevHy: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d); w.drops = []; w.rings = []; w.marks = []; w.armed = false; w.reactT = 0; plan = null;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.6, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the gorge: sandstone walls in layers, ledges with bushes, the red truss bridge and the jump platform ----------
    paint(G, w, b, g, s) {
      const wall = (P, right) => { const poly = right ? [[180, DECK + 6]].concat(P).concat([[180, WH]]) : [[0, DECK + 6]].concat(P).concat([[0, WH]]);
        const base = right ? 2 : 3; g.poly(poly, right ? '#a8503e' : '#d8803a', (px, py) => { const x = g.wx(px), y = g.wy(py), e = edge(P, y), inEdge = right ? x - e : e - x, yy = y + Math.sin(x * 0.11) * 2.5, bi = Math.floor(yy / 20), fy = yy - bi * 20;
          let sh = base + (bi % 2 ? 0 : 1); if (fy < 1.3) sh += 1; else if (fy > 18.6) sh -= 1; const per = 14 + (((bi % 3) + 3) % 3) * 6, jx = (((x + bi * 37) % per) + per) % per; if (jx < 0.9 && fy > 1.5 && fy < 18.6) sh -= 1;
          if (inEdge < 2.5) sh = right ? base - 1 : 5; else if (inEdge < 5) sh += right ? -1 : 1; if (HD.hash(Math.floor(x / 2), Math.floor(y / 2)) < 0.04) sh -= 1; return sh; }); };
      wall(CL, false); wall(CR, true);
      [[30, 70, 34, 120], [22, 150, 26, 210], [154, 100, 150, 160], [162, 200, 158, 260], [12, 230, 16, 300]].forEach(([a, b1, c, d1]) => g.line(a, b1, c, d1, '#7a3a22', 2, 0.7));
      // ledges with bushes, a little tree leaning out from the left wall, the notch the waterfall comes from
      [[44, 82, 7], [40, 168, 6], [37, 258, 7], [138, 118, 6], [141, 222, 7], [48, 108, 4]].forEach(([x, y, r], k) => { const sd = x < 90 ? 1 : -1; g.rect(x - (sd > 0 ? 6 : 0), y + 1, 6, 2, k % 2 ? '#a8582a' : '#c8703a', 4); for (let q = 0; q < 4; q++) g.ell(x + sd * (q - 1.5) * r * 0.45, y - 1 - (q % 2) * 2, r * 0.42, r * 0.34, '#3a9a3a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.3 ? 5 : nx * 0.5 - ny * 0.7 < -0.3 ? 2 : 3)); });
      g.line(46, 140, 58, 128, '#6a4a2a', 3, 1.4); g.line(58, 128, 64, 126, '#6a4a2a', 3, 0.9); [[58, 122, 7, 5], [64, 124, 5, 4], [53, 125, 5, 4]].forEach(([x, y, rx, ry]) => g.ell(x, y, rx, ry, '#4aa84a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.25 ? 5 : nx * 0.5 - ny * 0.7 < -0.35 ? 2 : 3)));
      g.poly([[142, 146], [148, 144], [148, 152], [142, 152]], '#5a2a1a', 1);
      // the bridge: a red truss with white rivets, the deck, the railing open at the platform
      g.rect(0, DECK, WW, 6, '#c8302a', (px, py) => { const y = g.wy(py); return y < DECK + 1 ? 5 : y > DECK + 4.6 ? 2 : 3; }); for (let x = 3; x < WW; x += 6) g.rect(x, DECK + 2.6, 0.8, 0.8, 'white', 4);
      g.rect(0, 24, WW, 3, '#c8302a', (px, py) => (g.wy(py) < 25 ? 5 : 3)); for (let x = 0; x <= WW; x += 20) { g.line(x, 26, x, DECK, '#c8302a', 3, 1.4); g.line(x, 26, x + 20, DECK, '#a82a24', 2, 1.0); g.line(x + 20, 26, x, DECK, '#c8302a', 4, 1.0); }
      for (let x = 0; x < WW; x += 5) if (x < 86 || x > 104) g.rect(x, DECK - 9, 0.8, 9, '#e8e0d8', 4); g.rect(0, DECK - 9.4, 86, 1, '#f0e8e0', 5); g.rect(104, DECK - 9.4, 76, 1, '#f0e8e0', 5);
      g.rect(86, DECK + 5, 18, 2, '#5a5a6a', 3); for (let x = 86; x < 104; x += 3) g.rect(x, DECK + 5, 1.5, 2, '#ffd23a', 5); g.rect(AX - 1, AY - 1, 2, 2, '#3a3a4a', 4);
      g.rect(66, 13, 48, 10, '#ffd23a', (px, py) => (g.wy(py) < 14 ? 5 : 4)); g.rect(66, 22.4, 48, 0.8, '#8a6a1a', 2); g.line(74, 23, 74, 25, '#5a5a6a', 3, 0.8); g.line(106, 23, 106, 25, '#5a5a6a', 3, 0.8); HD.btext(b, 'BUNGEE!', g.X(90), g.Y(15), '#c8302a', 3, 'c');
      // the winch with its coil of yellow and black cord
      g.ell(82, DECK - 4, 3.6, 3.6, '#5a5a6a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 2)); for (let k = 0; k < 4; k++) g.rect(79.4 + k * 1.4, DECK - 6.4, 0.9, 4.8, k % 2 ? '#1a1a1a' : '#ffd23a', 4);
    },
    // the far end of the gorge in haze, the sky and the sun
    far(G, w, b, cam, s) {
      const SK = [[48, '#2a7ad8'], [100, '#3a8ae0'], [150, '#5aa2ea'], [200, '#7ab8f0'], [250, '#a0ccf2'], [300, '#c8daf0'], [640, '#ecd8c0']];
      let y0 = 0; for (const q of SK) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      for (let y = 0; y < 110; y++) { const dy = y + 0.5 - 30; [60, 40].forEach((r, k) => { if (Math.abs(dy) > r) return; const hw = Math.sqrt(r * r - dy * dy); b.rect(330 - hw, y, hw * 2, 1, y < 48 ? '#2a7ad8' : y < 100 ? '#3a8ae0' : '#5aa2ea', 4 + k, 0, 1); }); }
      b.ell(330, 30, 16, 16, '#fffbe0', 3, 0, 1);
      // canyon walls further down the gorge, each layer hazier, and a glint of the river far away
      [[[60, 640], [60, 220], [110, 250], [120, 330], [150, 360], [150, 640]], [[300, 640], [300, 210], [250, 260], [242, 340], [212, 370], [212, 640]]].forEach((P) => b.poly(P, '#c88a7a', 3, 0, 1));
      [[[100, 640], [100, 330], [140, 360], [160, 420], [176, 640]], [[262, 640], [262, 320], [226, 370], [204, 430], [188, 640]]].forEach((P) => b.poly(P, '#b8706a', 3, 0, 1));
      b.poly([[176, 640], [170, 540], [186, 470], [194, 540], [188, 640]], '#d8a090', 3, 0, 1); b.rect(176, 548, 12, 3, '#e8f4f4', 4, 0, 1);
      for (let i = 0; i < 4; i++) { const x = ((i * 90 + G.t * 6) % 420) - 30, y = 60 + i * 26; b.ell(x, y, 20, 4, 'white', 4, 0, 1); b.ell(x + 10, y - 3, 12, 4, 'white', 5, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in; tickParts(w, G.punch ? dt * 0.3 : dt); w.reactT -= dt;
      if (G.punch) return;
      if (I.pressed) { w.armed = true; w.len0 = st.len; }
      const dy = I.y - I.sy, len = (I.down || I.released) && w.armed ? w.len0 + dy * DRAG : null, ev = [];
      step(st, d, { len, release: !!I.released && w.armed }, ev); if (I.released) w.armed = false;
      // the head breaking the water: a splash, as big as the dip is deep
      if (st.mode === 'fall') { const hy = st.p.y - HB * Math.cos(st.beta), wy = water(d, st.t); if (w.prevHy < wy && hy >= wy) { const v = Math.max(0, st.v.y); splash(w, st.p.x, clamp(v / 160, 0.3, 2.2), wy, G); G.sfx(v > 110 ? 'dunk' : 'dip'); } w.prevHy = hy; } else w.prevHy = 0;
      ev.forEach((e) => {
        if (e === 'jump') { G.sfx('whoosh'); G.sfx('scream'); }
        else if (e === 'res') { const r = st.res, wy = water(d, st.t), ok = counts(d, r); w.marks.push({ y: st.low, kg: st.j[0], r }); if (w.marks.length > 4) w.marks.shift(); G.sfx('boing');
          w.react = r === 'perfect' || r === 'good' ? 'cheer' : r === 'dunk' ? 'laugh' : 'boo'; w.reactT = 2.2;
          if (r === 'perfect') { G.add(250 * G.level, st.p.x, wy - 40); G.callout('PERFECT DIP!', 'gold'); G.sfx('cheer'); }
          else if (r === 'good') { G.add(120 * G.level, st.p.x, wy - 40); G.callout(d.perfect ? 'TOO DEEP' : 'GOOD DIP!', d.perfect ? 'cream' : 'gold'); if (!d.perfect) G.sfx('cheer'); }
          else if (r === 'close') { G.float('SO CLOSE!', st.p.x, wy - 30, 'white'); G.sfx('boo'); }
          else if (r === 'short') { G.float('TOO SHORT', st.p.x, Math.min(wy - 30, st.low + 12), 'white'); G.sfx('boo'); }
          else { G.sfx('laugh'); G.hurt('DUNKED!'); }
          if (ok) G.gain(1);
          if (G.mode === 'play' && (r === 'perfect' || r === 'dunk')) G.closeUp(st.p.x, wy - 14, 3.4, 0.5); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, wy = water(d, st.t), re = w.reactT > 0 ? w.react : '', K = g.K * 0.9, bob = Math.sin(t * 6);
      // the people on the bridge: spectators who react, you at the winch
      [[22, 0, 1], [36, 1, 1], [144, 2, -1], [158, 3, -1]].forEach(([x, k, sd], i) => PP.draw(b, g.X(x), g.Y(DECK), FANS[k], { K, id: G.id(), expr: re === 'cheer' ? 'hope' : re === 'laugh' ? 'smile' : re === 'boo' ? 'worry' : 'calm', look: sd * 0.6, side: sd,
        arms: re === 'cheer' ? [[2.7 + bob * 0.15, 0.3], [2.7 - bob * 0.15, 0.3]] : re === 'laugh' ? [[0.7, 2.0], [0.7, 2.0]] : [[0.3, 0.5], [0.3, 0.5]], lean: re === 'laugh' ? Math.sin(t * 9 + i) * 0.5 : 0, breath: Math.sin(t * 2 + i) > 0 }));
      PP.draw(b, g.X(76), g.Y(DECK), OP, { K, id: G.id(), expr: re === 'cheer' ? 'smile' : re === 'laugh' ? 'worry' : 'calm', look: 0.5, side: 1, arms: st.mode === 'ready' ? [[1.6, 0.4], [0.5, 0.6]] : [[1.0, 0.8], [0.6, 0.7]] });
      // chalk marks on the left wall: where each jumper's head reached
      w.marks.forEach((mk, i) => { if (mk.y > WH - 4) return; const ex = edge(CL, mk.y) - 1; g.rect(ex - 9, mk.y - 0.4, 9, 0.8, 'white', i === w.marks.length - 1 ? 5 : 4); HD.btext(b, String(mk.kg), g.X(ex - 10), g.Y(mk.y) - 4, mk.r === 'dunk' ? '#ffb0a0' : mk.r === 'perfect' ? '#fff0a0' : 'white', 4, 'r'); });
      // the cord's slack length, while you set it
      if (st.mode === 'walk' || st.mode === 'ready') { for (let y = AY; y < AY + st.len; y += 4) g.rect(AX - 0.4, y, 0.8, 2, 'white', 5, 0, 1); g.rect(AX - 2, AY + st.len - 0.5, 4, 1, '#ff4a3a', 5, 0, 1); HD.btext(b, String(Math.round(st.len)), g.X(AX + 4), g.Y(AY + st.len) - 3, 'white', 5, 'l'); }
      // the waterfall down the right wall
      for (let y = 150; y < wy; y += 2) { const x = 143 + Math.sin(y * 0.08) * 0.6, on = Math.floor((y - t * 90) / 6) % 3 === 0; g.rect(x - 1.6, y, 3.2, 2, on ? 'white' : '#bfe8f0', on ? 5 : 4); }
      // the cord and the jumper
      const m = st.mode, p = st.p;
      if (m === 'walk' || m === 'ready') { const coil = [82, DECK - 4]; g.line(coil[0], coil[1], AX, AY, '#ffd23a', 4, 0.8); jumper(b, st.j, g.X(p.x), g.Y(DECK), g.K * 1.06, G, { expr: 'worry', look: 0.6, side: 1, arms: m === 'ready' ? [[1.5, 0.2], [1.5, 0.2]] : [[0.3, 0.4], [0.3, 0.4]], walk: m === 'walk' ? t * 3 : null, blink: Math.sin(t * 3) > 0.95 });
        g.line(AX, AY, p.x + 0.5, DECK - 1.2, '#ffd23a', 4, 0.8); }
      else { const dx = p.x - AX, dy = p.y - AY, dist = Math.hypot(dx, dy), slack = Math.max(0, st.len - dist), stretch = Math.max(0, dist - st.len) / Math.max(1, st.len);
        if (slack > 1) { let px = AX, py = AY; for (let k = 1; k <= 10; k++) { const u = k / 10, sag = Math.sin(u * Math.PI) * slack * 0.45, nx = AX + dx * u + sag * 0.3, ny = AY + dy * u + sag; g.line(px, py, nx, ny, k % 2 ? '#ffd23a' : '#2a2a2a', 4, 0.9); px = nx; py = ny; } }
        else for (let k = 0; k < 8; k++) g.line(AX + dx * k / 8, AY + dy * k / 8, AX + dx * (k + 1) / 8, AY + dy * (k + 1) / 8, k % 2 ? '#ffd23a' : '#2a2a2a', 4, Math.max(0.5, 0.9 - stretch * 0.8));
        if (!SB) SB = HD.Buf(150, 150, true); HD.clear(SB); const KJ = g.K * 1.06, r = st.res, ex = m === 'lower' ? (r === 'dunk' ? 'angry' : r === 'perfect' || r === 'good' ? 'hope' : 'worry') : r ? (r === 'dunk' ? 'angry' : r === 'perfect' || r === 'good' ? 'hope' : 'worry') : 'fear';
        jumper(SB, st.j, 75, 130, KJ, G, { expr: ex, look: 0, side: 1, arms: [[2.85, 0.15], [2.85, 0.15]] });
        b.clip = Math.round(g.Y(wy)); spin(b, SB, 75, 130 - 2 * KJ, g.X(p.x), g.Y(p.y), st.beta); b.clip = 0; }
      // the river, flowing, over anything dipped in it; foam on the rocks at the walls' feet
      for (let y = Math.floor(wy); y < WH; y++) { const xa = edge(CL, y) - 1, xb = edge(CR, y) + 1, dd = y - wy; g.rect(xa, y, xb - xa, 1, '#2aa8a8', dd < 1 ? 5 : dd < 6 ? 4 : dd < 18 ? 3 : 2); }
      for (let i = 0; i < 16; i++) { const y = wy + 2 + (i * 7) % 34, xa = edge(CL, y), xb = edge(CR, y), x = xa + (((i * 37 + t * (26 + (i % 3) * 8)) % (xb - xa)) + (xb - xa)) % (xb - xa); g.rect(x, y, 5 + (i % 3) * 2, 0.8, 'white', y < wy + 8 ? 5 : 4); }
      [[edge(CL, wy) + 1, 0], [edge(CR, wy) - 1, 1], [143, 2]].forEach(([x, k]) => { for (let q = 0; q < 4; q++) g.ell(x + Math.sin(t * 5 + q * 1.7 + k) * 3, wy + 0.4, 2.4, 1.2, 'white', 5); });
      // the raft with its crew, and the last jumper sitting in it
      { const rx = RAFTX, ry = wy + Math.sin(t * 2.2) * 0.6; b.clip = Math.round(g.Y(ry - 1)); PP.draw(b, g.X(rx - 7), g.Y(ry + 8), CREW, { K, id: G.id(), expr: re === 'laugh' ? 'smile' : 'calm', look: 0.6, side: 1, arms: [[1.3, 0.5], [1.3, 0.5]] });
        if (st.raft && m !== 'lower') jumper(b, st.raft, g.X(rx + 6), g.Y(ry + 9), K * 1.0, G, { expr: 'smile', look: 0.3, side: -1, arms: [[2.6, 0.3], [0.4, 0.5]] }); b.clip = 0;
        g.ell(rx, ry, 15, 3.2, '#ffd23a', (px, py, nx, ny) => (ny < -0.3 ? 5 : ny > 0.4 ? 3 : 4)); g.ell(rx, ry - 1, 11, 1.4, '#c89a1a', 2); g.rect(rx - 14, ry - 0.2, 28, 0.8, '#3a3a3a', 1); }
      // swallows in the gorge
      for (let i = 0; i < 3; i++) { const x = 60 + ((i * 50 + t * (24 + i * 6)) % 90), y = 100 + i * 40 + Math.sin(t * 3 + i) * 8, fl = Math.floor(t * 8 + i) % 2; g.line(x - 2.4, y - (fl ? 1.6 : 0), x, y, '#2a2a3a', 1, 0.6); g.line(x, y, x + 2.4, y - (fl ? 1.6 : 0), '#2a2a3a', 1, 0.6); }
      w.rings.forEach((q) => { [-1, 1].forEach((sd) => g.rect(q.x + sd * q.r - 2.4, q.y - 0.6, 4.8, 1.0, 'white', q.life > 0.6 ? 5 : 4)); });
      w.drops.forEach((q) => g.rect(q.x - 0.8, q.y - 0.8, q.col ? 2.2 : 1.6, q.col ? 2.6 : 1.6, q.col ? 'white' : '#bff0ff', 5));
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe0b0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got; ui.px(x - 4, 5, 8, 16, '#120806'); ui.px(x - 3, 6, 6, 14, on ? '#ffd23a' : '#4a2a22'); for (let k = 0; k < 4; k++) ui.px(x - 3, 7 + k * 3.4, 6, 1.4, on ? '#1a1a1a' : '#2a1a14'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a2a24'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0a06'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ffd23a'); ui.text(d.name, 180, 624, '#ffffff');
      // the scale by the platform: the jumper's weight
      if (st.mode === 'walk' || st.mode === 'ready') { const kg = st.j[0], pair = st.j[1].includes('+'); ui.box(224, 122, 96, 40, 'rgba(26, 18, 14, 0.92)', '#ffd23a'); ui.big(kg + ' KG', 272, 128, 18, '#7affb0', '#3ac07a', 'c'); ui.text(pair ? 'TWO JUMPERS' : 'ON THE SCALE', 272, 150, '#e8c8a0'); }
      if (G.mode === 'play' && G.level === 1 && G.rt < 14 && st.mode === 'ready') { ui.box(60, 520, 240, 18, 'rgba(60, 26, 22, 0.88)', '#ffd23a'); ui.text('DRAG DOWN FOR MORE CORD, LET GO', 180, 526, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(60, 26, 22, 0.92)', '#ffd23a');
      ui.text('ALL DRY AND HAPPY!', 180, 244, '#ffd23a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0c0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#ffd23a'); ui.text(d.line, 180, 352, '#ffe0c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(60, 26, 22, 0.9)', '#ffd23a');
      ui.big('BUNGEE', 180, 164, 32, '#ffffff', '#ffd23a'); ui.big('OPERATOR', 180, 198, 24, '#ffffff', '#ff8a3a'); ui.text('YOU RUN THE JUMP ON THE OLD RED BRIDGE', 180, 232, '#ffe0c0');
      ui.text('DRAG TO SET THE CORD, LET GO TO JUMP', 180, 254, '#ffffff'); ui.text('HEAVY JUMPERS STRETCH IT MORE', 180, 268, '#ffffff'); ui.text('A DIP IN THE RIVER, NOT A DUNK', 180, 286, '#ffd23a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#ffe0c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(60, 26, 22, 0.92)', '#ffd23a');
      ui.big(G.won ? 'BEST ON THE RIVER' : 'CLOSED FOR TODAY', 180, 220, 22, '#ffffff', G.won ? '#ffd23a' : '#c89a8a'); ui.text(G.won ? 'EVERY HEAD DIPPED, EVERY GRIN WET' : 'TOO MANY SOAKED CUSTOMERS', 180, 264, '#ffe0c0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffd23a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1];
      if (st.mode !== 'ready') { const was = plan && plan.f > 0 && plan.f <= 8; plan = null; return was ? { down: false, x: 180, y: 300 } : { down: false }; }
      if (!plan) { if (st.mT < 0.25) return { down: false }; const tgt = cordFor(st, L, 8); plan = { f: 0, y1: 300 + (tgt - st.len) / DRAG }; }
      const f = plan.f++, y = f === 0 ? 300 : 300 + (plan.y1 - 300) * Math.min(1, f / 5);
      return f < 8 ? { down: true, x: 180, y } : { down: false, x: 180, y: plan.y1 };
    },
  });

  // ---------- splashes, shared with the lake games' way of drawing them ----------
  function splash(w, x, k, wy, G) { const n = Math.round(12 * k + 4);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (G.rand() - 0.5) * (k > 1.6 ? 1.0 : 1.7), v = (50 + G.rand() * 70) * (0.7 + k * 0.35); w.drops.push({ x: x + (G.rand() - 0.5) * 8, y: wy - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4, wy }); }
    if (k > 1.6) for (let i = 0; i < 16; i++) w.drops.push({ x: x + (G.rand() - 0.5) * 7, y: wy - 2, vx: (G.rand() - 0.5) * 24, vy: -130 - G.rand() * 90, life: 1.6, col: 1, wy });
    for (let i = 0; i < 3; i++) w.rings.push({ x, y: wy, r: 2 + i * 4, life: 1.5 - i * 0.25 });
  }
  function tickParts(w, dt) {
    w.drops = w.drops.filter((p) => { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.y < p.wy + 1 && p.life > 0; });
    w.rings = w.rings.filter((q) => { q.r += 20 * dt; q.life -= dt; return q.life > 0; });
  }
})();
