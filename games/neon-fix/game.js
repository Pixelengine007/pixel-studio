// NEON FIX (arcade #37), new 13 Dec 2026 at the arcade quality bar. A shop front at night; its neon sign keeps failing. A letter
// buzzes and flickers, then dies: tap it while it flickers to fix it. Let the wrong letters die and the sign says something silly
// (FISH & CHIPS becomes FISH & HIPS) and the whole street laughs; more than half the sign dark is LIGHTS OUT. Both cost a life.
// Tapping a healthy letter knocks it out; a dead letter is relit with a tap (no count). Rounds: five shops, faster and busier.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, EVT = 2.6;
  const FONT = {
    A: [[[0, 6], [0, 2], [2, 0], [4, 2], [4, 6]], [[0, 3.6], [4, 3.6]]], B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[0, 0], [3, 0], [4, 1], [4, 2], [3, 3]]],
    C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]], D: [[[0, 0], [0, 6], [2.6, 6], [4, 4.6], [4, 1.4], [2.6, 0], [0, 0]]],
    E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]], F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
    G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.4], [2.2, 3.4]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
    I: [[[2, 0], [2, 6]], [[1, 0], [3, 0]], [[1, 6], [3, 6]]], L: [[[0, 0], [0, 6], [4, 6]]], N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
    O: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]]], P: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]]],
    R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[2, 3], [4, 6]]], S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
    T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]], U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]], Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
    '&': [[[4, 6], [1, 2.4], [1, 1], [2, 0], [3, 1], [3, 2], [0, 4], [0, 5], [1, 6], [2, 6], [4, 4]]],
  };
  const SKINS = ['#f0c8a0', '#e8b08a', '#c88a5a', '#a86a42', '#6a3a22', '#f4d4b4'];
  const HAIRS = [['ink', 1], ['wood', 1], ['straw', 3], ['#c85a2a', 3], ['white', 4], ['wood', 2]];
  const TOPS = ['#ff5a8a', '#3ab0e8', '#f4c020', '#3ac87a', '#ff7a2a', '#9a6ae0', '#e8e8f0', '#e8303e', '#2a8a8a'];
  function walkerSpec(i) { const h = (k) => HD.hash(i * 11 + k, 73), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(h(k) * a.length))];
    return { skin: pick(SKINS, 1), hair: pick(HAIRS, 2), hairStyle: pick(['short', 'bob', 'long', 'curls', 'bun', 'short', 'slick'], 3), top: pick(['jacket', 'shirt', 'blouse', 'jacket', 'tee'], 4), c: [pick(TOPS, 5), 3], sleeves: 'long', bottom: h(9) < 0.25 ? 'skirt' : 'trousers', bc: [pick(['#2a3a5a', '#3a3a44', '#5a4a3a', '#2a2a3a'], 10), 3], hat: h(6) < 0.2 ? 'flatcap' : h(6) < 0.3 ? 'bowler' : 'none', hc: [pick(['#5a4a3a', '#2a2a3a', '#7a3a3a'], 7), 3], neck: h(11) < 0.3 ? 'kerchief' : undefined, acc: pick(TOPS, 12), iris: 'wood', bh: h(8) < 0.12 ? 0.86 : 1 }; }
  const OWNERS = [
    { skin: '#f0c8a0', hair: ['wood', 1], hairStyle: 'short', top: 'whites', c: ['white', 5], hat: 'chef', apron: ['white', 4], tache: true, iris: 'wood' },
    { skin: '#c88a5a', hair: ['white', 4], hairStyle: 'short', top: 'jacket', c: ['#2a3a7a', 3], c2: ['#f4c020', 4], hat: 'boater', hc: ['white', 5], band: '#2a3a7a', tache: true, iris: 'wood' },
    { skin: '#e8b08a', hair: ['#c85a2a', 3], hairStyle: 'bun', top: 'whites', c: ['white', 5], apron: ['#ff8ac8', 4], iris: 'wood' },
    { skin: '#f4d4b4', hair: ['white', 4], hairStyle: 'bun', top: 'blouse', c: ['#7a3a6a', 3], apron: ['#e8e0d0', 4], apronKind: 'waist', bh: 0.92, iris: 'wood' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'whites', c: ['white', 5], hat: 'chef', neck: 'kerchief', acc: '#e8303e', iris: 'wood' },
  ];
  const SPARKY = { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#f47a1a', 4], c2: ['#f4f060', 5], bottom: 'trousers', bc: ['#2a3a5a', 3], hat: 'hardhat', hc: ['#f4c020', 4], iris: 'wood' };
  const LV = [
    { name: 'FISH & CHIPS', rows: ['FISH &', 'CHIPS'], rc: ['#5ae8ff', '#ff5aa8'], gag: [[1, 0]], say: 'FISH & HIPS', goal: 10, fl: 2.1, sp: 1.55, mx: 1, wall: 'brick', aw: ['#2a6ad8', '#f0f0f0'] },
    { name: 'BOATS FOR HIRE', rows: ['BOATS', 'FOR HIRE'], rc: ['#ffd24a', '#5aff8a'], gag: [[0, 0]], say: 'OATS FOR HIRE', goal: 12, fl: 1.9, sp: 1.3, mx: 2, wall: 'planks', aw: ['#e8303e', '#f0f0f0'] },
    { name: 'DOUGHNUTS', rows: ['DOUGH', 'NUTS'], rc: ['#ff6ac8', '#ffa040'], gag: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], say: 'NUTS', goal: 14, fl: 1.7, sp: 1.1, mx: 2, wall: 'stucco', aw: ['#ff7ab8', '#fff0f6'] },
    { name: 'THE GOLDEN GOOSE', rows: ['THE', 'GOLDEN', 'GOOSE'], rc: ['#e8f0ff', '#ffc83a', '#7ad0ff'], gag: [[1, 0], [1, 4], [1, 5]], say: 'THE OLD GOOSE', goal: 16, fl: 1.5, sp: 0.95, mx: 3, wall: 'brick2', aw: ['#2a6a3a', '#e8c860'] },
    { name: 'THE FRIENDLY DINER', rows: ['THE', 'FRIENDLY', 'DINER'], rc: ['#ff4a5a', '#5af0ff', '#ff4a5a'], gag: [[1, 1], [1, 6], [1, 7]], say: 'THE FIEND DINER', goal: 18, fl: 1.35, sp: 0.85, mx: 3, wall: 'steel', aw: ['#e8303e', '#f8f8f8'] },
  ];
  LV.forEach((L) => { L.line = 'DON\'T LET IT SAY ' + L.say; });
  S.defineSfx('buzz', [{ type: 'square', f0: 118, f1: 122, at: 0, dur: 0.28, vol: 0.025 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.02, bp: 2400, q: 3 }]);
  S.defineSfx('fix', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.06, bp: 3200, q: 2 }, { type: 'triangle', f0: 620, f1: 1240, at: 0.02, dur: 0.14, vol: 0.06 }, { type: 'sine', f0: 1240, f1: 1240, at: 0.14, dur: 0.18, vol: 0.03 }]);
  S.defineSfx('pop', [{ type: 'triangle', f0: 420, f1: 90, at: 0, dur: 0.22, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.05, bp: 1800, q: 1 }]);
  S.defineSfx('knock', [{ type: 'triangle', f0: 160, f1: 80, at: 0, dur: 0.12, vol: 0.09 }, { type: 'noise', at: 0.02, dur: 0.1, vol: 0.07, bp: 3000, q: 2 }]);
  S.defineSfx('ign', [{ type: 'square', f0: 300, f1: 330, at: 0, dur: 0.1, vol: 0.025 }, { type: 'square', f0: 330, f1: 360, at: 0.14, dur: 0.1, vol: 0.025 }]);
  S.defineSfx('laugh', [0, 0.16, 0.32, 0.5, 0.66].map((at, i) => ({ type: 'square', f0: [440, 400, 370, 430, 390][i], f1: [400, 360, 330, 390, 350][i], at, dur: 0.12, vol: 0.05 })));
  S.defineSfx('dark', [{ type: 'triangle', f0: 320, f1: 55, at: 0, dur: 0.6, vol: 0.09 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.05, bp: 900, q: 1 }]);
  S.defineSfx('flash', [{ type: 'noise', at: 0, dur: 0.04, vol: 0.05, bp: 5000, q: 2 }]);

  // ---------- the sign's letters, laid out per shop ----------
  function layout(L) {
    const n = L.rows.length, mx = Math.max(...L.rows.map((r) => r.length)), CW = Math.min(28, Math.floor(150 / mx)), CH = n === 3 ? 27 : 30, gap = n === 3 ? 5 : 7, top = 112 - (n * CH + (n - 1) * gap) / 2, sx = Math.min(4.6, (CW - 7) / 4), sy = (CH - 4) / 6, out = [];
    L.rows.forEach((row, r) => { const x0 = 90 - row.length * CW / 2, y = top + r * (CH + gap);
      [...row].forEach((ch, i) => { if (ch === ' ') return; const ox = x0 + i * CW + (CW - 4 * sx) / 2, oy = y + 2;
        out.push({ ch, r, i, idx: out.length, x: x0 + i * CW, y, w: CW, h: CH, cx: x0 + i * CW + CW / 2, cy: y + CH / 2, col: ch === '&' ? '#ffe04a' : L.rc[r], gag: L.gag.some(([gr, gi]) => gr === r && gi === i), st: 'on', t: 0, dur: 1,
          segs: FONT[ch].map((pl) => pl.map(([gx, gy]) => [ox + gx * sx, oy + gy * sy])) }); }); });
    return { lets: out, bottom: top + n * CH + (n - 1) * gap, top };
  }
  const lineAll = (g, L, ramp, sh, wd, em) => { for (const pl of L.segs) for (let q = 1; q < pl.length; q++) g.line(pl[q - 1][0], pl[q - 1][1], pl[q][0], pl[q][1], ramp, sh, wd, 0, em); };

  // ---------- the still picture ----------
  function sky(g, b) {
    g.rect(0, 0, WW, 60, '#26205a', (px, py) => { const y = g.wy(py); return y < 18 ? 2 : y < 40 ? 3 : 4; });
    for (let q = 0; q < 40; q++) { const x = HD.hash(q, 1) * WW, y = HD.hash(q, 2) * 40; g.rect(x, y, 0.6, 0.6, 'white', HD.hash(q, 3) < 0.3 ? 5 : 4, 0, 1); }
    g.ell(24, 18, 13, 13, '#3a3070', 3); g.ell(24, 18, 8.5, 8.5, '#fff4d0', (px, py, nx, ny) => (nx + ny > 0.7 ? 4 : 5), 0, 1); g.ell(21.5, 16, 1.8, 1.6, '#e8dcb0', 4, 0, 1); g.ell(26.5, 21, 1.3, 1.2, '#e8dcb0', 4, 0, 1);
    // the skyline behind: rooftops, a spire, chimneys, lit windows
    const tops = [[40, 34], [58, 28], [74, 38], [96, 30], [118, 36], [140, 26], [160, 32], [184, 40]]; let x0 = 34;
    tops.forEach(([x1, y], k) => { g.rect(x0, y, x1 - x0, 60 - y, '#3a2e66', 3); for (let wy = y + 4; wy < 52; wy += 6) for (let wx = x0 + 2; wx < x1 - 3; wx += 5) if (HD.hash(wx * 3 + wy, k) < 0.32) g.rect(wx, wy, 2, 2.4, HD.hash(wy, wx) < 0.5 ? '#ffd27a' : '#ffe8b0', 4, 0, 1); x0 = x1; });
    g.poly([[60, 28], [64, 8], [68, 28]], '#3a2e66', 3); g.rect(63.4, 4, 1.2, 4, '#3a2e66', 3); g.rect(126, 26, 4, 10, '#4a3a72', 3); g.rect(150, 20, 3, 8, '#4a3a72', 3);
  }
  function wall(g, L) {
    const W0 = 58, H0 = 108;
    if (L.wall === 'brick' || L.wall === 'brick2') { const cs = L.wall === 'brick' ? ['#7a3e30', '#8a4a3a', '#6a3428'] : ['#5a3a3a', '#6a4440', '#4e3232']; g.rect(0, W0, WW, H0, '#3a2422', 2);
      for (let r = 0; r < 27; r++) { const y = W0 + r * 4; for (let c = -1; c < 21; c++) { const x = c * 9 + (r % 2 ? 4.5 : 0), h = HD.hash(c * 31 + r * 7, 4); g.rect(x + 0.5, y + 0.5, 8, 3, h < 0.15 ? cs[1] : h < 0.32 ? cs[2] : cs[0], h > 0.93 ? 4 : 3); } } }
    else if (L.wall === 'planks') { g.rect(0, W0, WW, H0, '#2a5a8a', 2); for (let r = 0; r < 18; r++) g.rect(0, W0 + r * 6 + 0.5, WW, 5, r % 3 ? '#3a6a9a' : '#346494', (px, py) => (g.wy(py) - (W0 + r * 6) < 1.2 ? 4 : 3)); for (let q = 0; q < 30; q++) g.rect(HD.hash(q, 5) * WW, W0 + Math.floor(HD.hash(q, 6) * 18) * 6 + 2, 0.8, 0.8, '#1a3a5a', 2); }
    else if (L.wall === 'stucco') { g.rect(0, W0, WW, H0, '#c86a8a', (px, py) => (HD.noise1(g.wx(px) * 0.05 + HD.noise1(g.wy(py) * 0.04, 3) * 4, 7) > 0.7 ? 4 : 3)); for (let q = 0; q < 9; q++) g.rect(q * 20 + 2, W0, 1, H0, '#b45a7a', 2); }
    else { g.rect(0, W0, WW, H0, '#8a9aaa', (px, py) => { const y = g.wy(py), k = (y - W0) % 12; return k < 1.2 ? 5 : k < 2.4 ? 4 : k > 10.5 ? 2 : 3; }); g.rect(0, W0 + H0 - 6, WW, 6, '#e8303e', (px, py) => (g.wy(py) < W0 + H0 - 4.5 ? 4 : 3)); }
    // the cornice along the roof
    g.rect(0, 52, WW, 8, '#c8b89c', (px, py) => (g.wy(py) < 55 ? 4 : g.wy(py) > 58 ? 2 : 3)); for (let x = 2; x < WW; x += 6) g.rect(x, 60, 3, 2, '#a8987c', 2);
    // drainpipes at the edges
    for (const x of [3, 175]) { g.rect(x, 60, 2.4, 106, '#4a4a5a', (px, py) => (g.wx(px) < x + 1 ? 4 : 2)); for (let y = 70; y < 166; y += 24) g.rect(x - 0.6, y, 3.6, 1.6, '#3a3a48', 2); }
  }
  function shopFront(G, w, g, b) {
    const L = w.d, n = w.n;
    // the awning: stripes and a scalloped edge
    g.rect(0, 166, WW, 4, '#2a2a3a', 2);
    for (let x = 0; x < WW; x += 10) { g.poly([[x, 168], [x + 10, 168], [x + 11, 180], [x - 1, 180]], (x / 10) % 2 ? L.aw[1] : L.aw[0], (px, py) => (g.wy(py) < 172 ? 4 : 3)); g.ell(x + 5, 180, 5, 2.6, (x / 10) % 2 ? L.aw[1] : L.aw[0], (px, py, nx, ny) => (ny > 0.2 ? 2 : 3)); }
    // the window: frame, warm inside, and what each shop shows
    g.rect(12, 184, 114, 56, '#3a2a22', 2); g.rect(15, 187, 108, 50, '#ffcf7a', (px, py) => (g.wy(py) < 200 ? 4 : 3), 0, 1);
    if (n === 1) { g.rect(15, 187, 108, 22, '#e8dcb8', 4, 0, 1); g.rect(24, 190, 34, 16, '#1e4a3a', 3); for (let k = 0; k < 4; k++) g.rect(27, 193 + k * 3.4, 18 + HD.hash(k, 3) * 10, 1, '#f0f0e0', 4, 0, 1); g.rect(80, 192, 30, 14, '#c8ccd4', 3); g.rect(84, 196, 22, 3, '#ffb84a', 5, 0, 1); }
    else if (n === 2) { g.rect(15, 187, 108, 50, '#c89a62', (px, py) => (Math.floor(g.wx(px) / 6) % 2 ? 4 : 3)); for (const [x, y] of [[32, 200], [100, 198]]) { g.ell(x, y, 8, 8, '#e8303e', 4); g.ell(x, y, 4.4, 4.4, '#c89a62', 3); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; g.ell(x + Math.cos(a) * 6.2, y + Math.sin(a) * 6.2, 1.8, 1.8, 'white', 5); } }
      g.line(52, 190, 76, 212, '#8a5a2a', 3, 1.6); g.line(76, 190, 52, 212, '#8a5a2a', 3, 1.6); g.ell(51, 189, 2.4, 3.6, '#8a5a2a', 4); g.ell(77, 189, 2.4, 3.6, '#8a5a2a', 4); }
    else if (n === 3) { for (let r = 0; r < 2; r++) { g.rect(18, 198 + r * 14, 102, 1.6, '#e8e0d0', 4); for (let k = 0; k < 9; k++) { const x = 24 + k * 11, y = 194 + r * 14, ic = ['#ff7ab8', '#7a4a2a', '#f8f0e8', '#ffd24a', '#7ad0ff'][(k + r * 2) % 5]; g.ell(x, y, 4.6, 3.4, '#d89a5a', 3); g.ell(x, y - 0.6, 4, 2.6, ic, 4); g.ell(x, y - 0.4, 1.4, 0.9, '#a86a3a', 2); for (let q = 0; q < 3; q++) g.rect(x - 2.4 + q * 2, y - 1.8 + (q % 2), 0.7, 0.7, ['#ff4a4a', '#4ae8ff', '#fff04a'][q], 5); } } }
    else if (n === 4) { g.rect(15, 187, 108, 50, '#6a3a22', (px, py) => (g.wy(py) < 198 ? 3 : 2)); for (let r = 0; r < 2; r++) { g.rect(18, 196 + r * 10, 102, 1.4, '#3a2214', 2); for (let k = 0; k < 16; k++) { const x = 21 + k * 6.2, c = ['#3ac87a', '#c8a03a', '#e8e8f0', '#a83a3a', '#3a7ae8'][(k * 3 + r) % 5]; g.rect(x, 189 + r * 10, 2.6, 7, c, 3); g.rect(x + 0.6, 189.6 + r * 10, 0.8, 4, c, 5); g.rect(x + 0.7, 187.4 + r * 10, 1.2, 1.8, c, 2); } } g.ell(40, 190, 5, 2, '#ffe0a0', 5, 0, 1); g.ell(98, 190, 5, 2, '#ffe0a0', 5, 0, 1); }
    else { g.rect(15, 187, 108, 50, '#7ad8d0', (px, py) => (g.wy(py) < 200 ? 4 : 3)); g.rect(20, 192, 26, 30, '#e8303e', 3); g.rect(22, 194, 22, 12, '#ff6a6a', 4); g.rect(94, 190, 20, 30, '#4a3a6a', 3); g.ell(104, 196, 9, 7, '#ff5aa8', 4, 0, 1); g.ell(104, 196, 6.4, 4.6, '#ffe04a', 5, 0, 1); g.ell(104, 196, 3.8, 2.4, '#5af0ff', 5, 0, 1); for (let k = 0; k < 4; k++) g.rect(97 + k * 4.4, 206, 2.6, 8, ['#3ac87a', '#ffd24a', '#ff5a5a', '#5a8aff'][k], 4, 0, 1); }
    // the counter in front (the shopkeeper stands behind it)
    const cc = ['#b8c0c8', '#8a5a2a', '#f0e0e8', '#4a2a16', '#d8dde4'][n - 1]; g.rect(15, 216, 108, 21, cc, (px, py) => (g.wy(py) < 219 ? 4 : g.wy(py) > 233 ? 2 : 3));
    if (n === 1) for (let k = 0; k < 4; k++) { g.poly([[30 + k * 9, 217], [36 + k * 9, 217], [33 + k * 9, 224]], '#f0f0f0', 4); for (let q = 0; q < 3; q++) g.rect(31 + k * 9 + q * 1.4, 213.6 - (q % 2), 0.9, 3.6, '#ffd24a', 4); }
    if (n === 4) for (let k = 0; k < 3; k++) { g.rect(54 + k * 8, 206, 1.6, 11, '#e8c048', 4); g.ell(54.8 + k * 8, 205.4, 1.6, 1.2, '#2a2a2a', 2); }
    if (n === 5) for (let k = 0; k < 4; k++) { g.rect(52 + k * 12, 230, 1.4, 8, '#c8ccd4', 4); g.ell(52.7 + k * 12, 229, 4, 1.6, '#e8303e', 4); }
    g.rect(12, 236, 114, 4, '#3a2a22', 2); g.rect(66, 184, 3, 56, '#3a2a22', 2);
    // the door: wood, a lit pane, a handle, an OPEN card
    g.rect(130, 184, 32, 56, '#3a2a22', 2); g.rect(133, 187, 26, 53, ['#2a5aa8', '#8a3a2a', '#c84a7a', '#2a5a3a', '#c8303e'][n - 1], (px, py) => (g.wx(px) < 136 ? 4 : 3)); g.rect(137, 191, 18, 22, '#ffcf7a', 4, 0, 1); g.rect(145.4, 191, 1.2, 22, '#3a2a22', 2);
    g.ell(155.4, 216, 1.2, 1.2, '#e8c048', 5); g.rect(139, 200, 14, 7, '#f8f4e8', 4); HD.btext(b, 'OPEN', g.X(146), g.Y(201.4), '#e8303e', 4, 'c');
    // the pavement: slabs with the window's light on them; the kerb; a wet street with puddles; the lamppost
    g.rect(0, 240, WW, 22, '#6a6a7a', (px, py) => { const x = g.wx(px), y = g.wy(py); return (y - 240) % 11 < 0.8 || x % 15 < 0.8 ? 1 : x > 12 && x < 162 && y < 252 ? 4 : 3; });
    g.rect(0, 262, WW, 3, '#a0a0aa', (px, py) => (g.wy(py) < 263.4 ? 4 : 2));
    g.rect(0, 265, WW, 55, '#2e2e44', (px, py) => (HD.hash(Math.floor(g.wx(px) / 3), Math.floor(g.wy(py) / 3)) < 0.025 ? 4 : 3));
    for (const [x, y, rx] of [[36, 286, 22], [128, 302, 26], [92, 314, 14]]) g.ell(x, y, rx, 3.4, '#262640', 2);
    g.rect(146, 278, 14, 4, '#1e1e2e', 1); for (let k = 0; k < 6; k++) g.rect(147 + k * 2.2, 278.6, 0.8, 2.8, '#4a4a5a', 3);
    g.rect(172, 148, 2.6, 112, '#2a2a3a', (px, py) => (g.wx(px) < 173 ? 4 : 2)); g.rect(170.6, 256, 5.4, 4, '#2a2a3a', 2); g.poly([[168, 146], [178, 146], [176, 154], [170, 154]], '#2a2a3a', 3); g.rect(170.4, 147.4, 5.2, 5.4, '#ffe0a0', 5, 0, 1); g.ell(173.3, 258, 12, 3, '#8a8a9a', 4);
  }
  function paintAll(G, w, b, g) {
    sky(g, b); wall(g, w.d);
    // the sign's fittings: unlit glass of every letter, brackets, the wire along each row to a transformer
    const lets = w.lets;
    w.d.rows.forEach((row, r) => { const rl = lets.filter((L) => L.r === r); if (!rl.length) return; const y = rl[0].y + rl[0].h - 1, xa = rl[0].x + 2, xb = rl[rl.length - 1].x + rl[rl.length - 1].w - 2; g.line(xa, y, xb, y, '#1e1e26', 1, 0.6); g.rect(xb + 1, y - 3, 5, 5, '#4a4a56', (px, py) => (g.wy(py) < y - 1.5 ? 4 : 2)); });
    lets.forEach((L) => { lineAll(g, L, '#6a7090', 2, 1.4, 0); lineAll(g, L, '#9aa0c0', 3, 0.5, 0); const p0 = L.segs[0][0], p1 = L.segs[0][L.segs[0].length - 1]; for (const p of [p0, p1]) g.rect(p[0] - 0.7, p[1] - 0.7, 1.4, 1.4, '#3a3a44', 1); });
    shopFront(G, w, g, b);
  }

  // ---------- the play ----------
  function newLevel(G, w, n) { const L = LV[n - 1], lay = layout(L); w.d = L; w.n = n; w.lets = lay.lets; w.sbot = lay.bottom; w.stop = lay.top; w.t = 0; w.spT = 1.6; w.ev = null; w.quiet = 0;
    w.lad = { x: lay.lets[0].x - 2, tx: lay.lets[0].x - 2, poke: 0, px: 0, py: 0 }; w.ppl = w.ppl || []; w.pid = w.pid || 1; w.pT = 0.5; w.flash = []; w.darkLv = 0; }
  const isLit = (w, L) => { if (w.ev) return w.ev.kind === 'gag' ? !L.gag : false; if (L.st === 'on') return true; if (L.st === 'flick') { const u = 1 - L.t / L.dur; return HD.hash(L.idx * 7 + 3, Math.floor(w.t * 15)) > 0.22 + u * 0.55; } if (L.st === 'ign') return Math.floor(L.t * 24) % 2 === 0; return false; };
  function resetSign(w) { w.lets.forEach((L) => { L.st = 'on'; L.t = 0; }); w.spT = 1.2; }
  function walkers(G, w) {
    w.pT -= DT; if (w.pT <= 0 && w.ppl.length < 5 && !w.ev) { w.pT = 2.4 + G.rand() * 2.4; const dir = G.rand() < 0.5 ? 1 : -1; w.ppl.push({ x: dir > 0 ? -10 : WW + 10, dir, spd: 10 + G.rand() * 8, spec: walkerSpec(w.pid++), ph: G.rand() * 4, y: 252 + G.rand() * 6, look: 0 }); }
    w.ppl.forEach((p) => { if (!w.ev) { p.x += p.dir * p.spd * DT; p.ph += DT * p.spd * 0.16; } }); w.ppl = w.ppl.filter((p) => p.x > -16 && p.x < WW + 16); w.ppl.sort((a, c) => a.y - c.y);
  }
  function ambient(G, w) { w.t += DT; walkers(G, w); w.lad.x += (w.lad.tx - w.lad.x) * Math.min(1, DT * 9); w.lad.poke -= DT; w.flash.forEach((f) => { f.t -= DT; }); w.flash = w.flash.filter((f) => f.t > 0); }

  Stage.run({
    slug: 'neon-fix', title: 'NEON FIX', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'CLOSING TIME',
    hint: { type: 'tap', x: 84, y: 252 }, uiColors: { edge: '#ff5aa8', text: '#ffffff', panel: 'rgba(30, 16, 50, 0.9)', dim: '#7a6a9a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { const w = {}; newLevel(G, w, 1); G.mood.night = 0; G.mood.dim = 0; G.mood.vig = true; G.mood.warmLut = 'normal'; G.mood.hour = HD.hourKeys(0.5, 'day'); return w; },
    level(G, w, n) { newLevel(G, w, n); const L = w.d; G.goal = L.goal; G.limit = Math.ceil(L.goal * L.sp * 1.3 + 14); G.mood.night = 0; G.mood.dim = 0; G.mood.vig = true; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (w.darkLv === 0 ? 1 : 0); },
    paint(G, w, b, g) { paintAll(G, w, b, g); },
    idle(G, w) { ambient(G, w); if (w.ev) { w.ev.t += DT; if (w.ev.t > EVT) { w.ev = null; resetSign(w); } } },
    update(G, w) {
      const L = w.d, I = G.in; ambient(G, w);
      // a scene on the pavement: the street reacts, the owner storms out; the clock waits
      if (w.ev) { w.ev.t += DT; G.rt -= DT; if (w.ev.t < 1.6 && Math.floor(w.ev.t * 6) !== Math.floor((w.ev.t - DT) * 6) && w.ppl.length) { const p = w.ppl[Math.floor(G.rand() * w.ppl.length)]; w.flash.push({ x: p.x + p.dir * 3, y: p.y - 18, t: 0.18 }); G.sfx('flash'); }
        if (w.ev.t > EVT) { w.ev = null; resetSign(w); } return; }
      // letters fail: one after another, faster each shop; the silly word's letters a little more often
      w.spT -= DT; const fl = w.lets.filter((q) => q.st === 'flick').length;
      if (w.spT <= 0) { w.spT = L.sp * (0.7 + G.rand() * 0.6); if (fl < L.mx) { const on = w.lets.filter((q) => q.st === 'on'); if (on.length) { let tot = 0; on.forEach((q) => { tot += q.gag ? 2.2 : 1; }); let r = G.rand() * tot, pick = on[0]; for (const q of on) { r -= q.gag ? 2.2 : 1; if (r <= 0) { pick = q; break; } } pick.st = 'flick'; pick.t = L.fl; pick.dur = L.fl; G.sfx('buzz'); } } }
      w.lets.forEach((q) => { if (q.st === 'flick') { q.t -= DT; if (q.t <= 0) { q.st = 'dark'; w.darkLv += 1; G.sfx('pop'); G.burst(q.cx, q.y + q.h, 6, ['cream', '#8a8a9a'], 40, 120, 1); } } else if (q.st === 'ign') { q.t += DT; if (q.t > 0.45) { q.st = 'on'; q.t = 0; } } });
      // a tap: fix what flickers, relight what is dead, knock out what was fine
      if (I.pressed) { const q = w.lets.find((z) => I.wx >= z.x - 1.5 && I.wx <= z.x + z.w + 1.5 && I.wy >= z.y - 2 && I.wy <= z.y + z.h + 2);
        if (q) { w.lad.tx = Math.max(6, Math.min(WW - 18, q.cx - 9)); w.lad.poke = 0.32; w.lad.px = q.cx; w.lad.py = q.y + q.h * 0.7;
          if (q.st === 'flick') { q.st = 'on'; q.t = 0; G.sfx('fix'); G.burst(q.cx, q.cy, 10, ['cream', 'gold'], 70, 60, 1); G.add(100 * G.level, q.cx, q.y - 4); G.gain(1); if (G.mode !== 'play') return; }
          else if (q.st === 'dark') { q.st = 'ign'; q.t = 0; G.sfx('ign'); G.add(20 * G.level, q.cx, q.y - 4); }
          else if (q.st === 'on') { q.st = 'dark'; w.darkLv += 1; G.sfx('knock'); G.burst(q.cx, q.cy, 8, ['cream', 'gold'], 80, 120, 1); G.float('OOPS', q.cx, q.y - 4, 'red'); } } }
      // the silly word, or half the sign dark: a scene and a life
      const dark = w.lets.filter((q) => q.st === 'dark'), gagOn = w.lets.filter((q) => q.gag).every((q) => q.st === 'dark');
      if (gagOn || dark.length > w.lets.length / 2) { w.ev = { kind: gagOn ? 'gag' : 'out', t: 0 }; w.lets.forEach((q) => { if (q.st === 'flick' || q.st === 'ign') q.st = 'on'; }); G.sfx(gagOn ? 'laugh' : 'dark'); G.hurt(gagOn ? L.say + '!' : 'LIGHTS OUT!'); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t, title = G.mode === 'title', lit = w.lets.filter((q) => (title ? true : isLit(w, q)));
      // the neon: glow on the wall, the tube, its hot core; the street mirrors it in streaks
      lit.forEach((q) => lineAll(g, q, q.col, 2, 4.4, 1));
      lit.forEach((q) => lineAll(g, q, q.col, q.st === 'flick' ? 3 : 4, 2.0, 1));
      lit.forEach((q) => lineAll(g, q, q.col, 5, 0.7, 1));
      const nr = L.rows.length; lit.forEach((q) => { const band = 268 + (nr - 1 - q.r) * (48 / nr); for (let k = 0; k < 5; k++) { const y = band + k * (44 / nr / 5) + HD.hash(q.idx * 5 + k, 2) * 2, len = q.w * (0.62 - k * 0.07) * (0.8 + 0.2 * Math.sin(t * 3 + k + q.idx)); g.rect(q.cx - len / 2 + Math.sin(t * 2.2 + k * 1.7 + q.idx) * 1.2, y, len, 0.6, q.col, k < 2 ? 4 : 3, 0, 1); } });
      // sparks spitting from a dying letter
      w.lets.forEach((q) => { if (q.st === 'flick' && HD.hash(q.idx, Math.floor(t * 10)) < 0.35) for (let k = 0; k < 3; k++) g.rect(q.cx + (HD.hash(q.idx * 3 + k, Math.floor(t * 20)) - 0.5) * q.w * 0.8, q.y + q.h + (HD.hash(k, Math.floor(t * 20) + q.idx) * 4), 0.8, 0.8, k ? '#fff4a0' : '#ffffff', 5, 0, 1); });
      // the shopkeeper behind the counter (out on the pavement during a scene)
      const own = OWNERS[w.n - 1], out = w.ev && w.ev.t > 0.35;
      if (!out) { b.clip = Math.round(g.Y(217)); PP.draw(b, g.X(96), g.Y(229), own, { K: g.K * 1.05, id: G.id(), expr: 'calm', look: Math.sin(t * 0.7) * 0.6, blink: Math.floor(t * 2.3) % 9 === 0, breath: Math.sin(t * 2) > 0, side: -1, arms: [[0.5, 0.9], [0.5, 0.9]] }); b.clip = 0; }
      // the ladder slides to each letter you fix; the electrician pokes it with his insulated pole
      { const lx = w.lad.x, feet = w.sbot + 31, top = feet - 4; for (const x of [lx - 4.4, lx + 4.4]) g.rect(x - 0.7, top, 1.4, 258 - top, '#b8c0cc', (px, py) => (g.wx(px) < x ? 4 : 3)); for (let y = top + 3; y < 256; y += 5) g.rect(lx - 4.4, y, 8.8, 0.9, '#9aa2ae', 3); g.ell(lx, 258.6, 7, 1.2, '#2a2a3a', 1);
        const poke = w.lad.poke > 0 && !title, r = PP.draw(b, g.X(lx), g.Y(feet), SPARKY, { K: g.K * 1.05, id: G.id(), expr: 'calm', back: true, side: 1, arms: poke ? [[2.75, 0.15], [2.55, 0.25]] : [[0.25, 1.1], [0.25, 1.1]] });
        if (poke) { const hx = (r.hands[0][0] + r.hands[1][0]) / 2, hy = Math.min(r.hands[0][1], r.hands[1][1]), wx = g.wx(hx), wy = g.wy(hy); g.line(wx, wy, w.lad.px, w.lad.py, '#e8c048', 3, 1.0); g.line(wx, wy, wx + (w.lad.px - wx) * 0.3, wy + (w.lad.py - wy) * 0.3, '#2a2a3a', 2, 1.1); g.ell(w.lad.px, w.lad.py, 1.8, 1.8, '#ffffff', 5, 0, 1); } }
      // the people walking by; in a scene they stop, point and laugh (or groan in the dark)
      const ev = w.ev; w.ppl.forEach((p, i) => { const react = ev && ev.t > 0.2, laugh = react && ev.kind === 'gag'; PP.draw(b, g.X(p.x), g.Y(p.y), p.spec, { K: g.K * 1.05, id: G.id(), expr: react ? (laugh ? 'smile' : 'worry') : 'calm', look: react ? -p.dir * 0.4 : 0, walk: react ? null : p.ph, side: react ? (p.x < 90 ? 1 : -1) : p.dir, arms: react ? (laugh ? [[2.5 + Math.sin(t * 9 + i) * 0.15, 0.2], [0.4, 1.0 + Math.sin(t * 12 + i) * 0.3]] : [[2.2, 1.6], [2.2, 1.6]]) : undefined, lean: laugh ? Math.sin(t * 10 + i) * 0.5 : 0 });
        if (laugh && ev.t < 2.2 && Math.floor(t * 3 + i) % 3 === 0) HD.btext(b, i % 2 ? 'HA HA' : 'HA!', g.X(p.x), g.Y(p.y - 34), '#ffe04a', 5, 'c'); });
      if (out) { const u = Math.min(1, (w.ev.t - 0.35) / 0.4); PP.draw(b, g.X(146 - 6 * u), g.Y(256), own, { K: g.K * 1.1, id: G.id(), expr: 'angry', look: -0.6, side: -1, arms: [[0.3, 0.5], [2.3 + Math.sin(t * 18) * 0.35, 1.4]] }); }
      w.flash.forEach((f) => { g.ell(f.x, f.y, 5, 5, '#ffffff', 5, 0, 1); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.line(f.x, f.y, f.x + Math.cos(a) * 9, f.y + Math.sin(a) * 9, '#fff8d0', 5, 0.6, 0, 1); } });
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffb0d8', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a2a4a'); })); }
      ui.box(96, 24, 168, 28, 'rgba(30, 16, 50, 0.86)', '#ff5aa8'); ui.text('FIXED ' + G.got + ' / ' + G.goal, 180, 30, '#ffffff');
      const u = Math.min(1, G.rt / G.limit); ui.px(102, 43, 156, 4, '#140a20'); ui.px(102, 43, 156 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#ff5aa8');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(20, 60, 320, 34, 'rgba(30, 16, 50, 0.92)', '#ff5aa8'); ui.text('TAP A FLICKERING LETTER TO FIX IT', 180, 66, '#ffffff'); ui.text('DON\'T LET IT SAY ' + L.say.replace('&', '+'), 180, 80, '#ffe080'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(30, 404, 300, 112, 'rgba(30, 16, 50, 0.93)', '#ff5aa8');
      ui.text('SHOP SHUT, SIGN SHINING', 180, 414, '#ff8ac8'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 432, q < G.lastStars, true);
      ui.text('NEXT', 180, 456, '#ffd0e8'); ui.big(d.name, 180, 468, d.name.length > 14 ? 16 : 20, '#ffffff', '#ff5aa8'); ui.text(d.line.replace('&', '+'), 180, 500, '#ffe080'); },
    titlePanel(G, w, ui) { ui.box(30, 400, 300, 132, 'rgba(30, 16, 50, 0.9)', '#ff5aa8');
      ui.big('NEON FIX', 180, 412, 34, '#ffffff', '#ff5aa8'); ui.text('THE SIGN KEEPS FAILING. YOU FIX IT', 180, 454, '#ffd0e8');
      ui.text('TAP A LETTER WHILE IT FLICKERS', 180, 472, '#ffffff'); ui.text('OR IT MIGHT SAY SOMETHING SILLY', 180, 486, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 510, '#ffe080'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(30, 400, 300, 132, 'rgba(30, 16, 50, 0.92)', '#ff5aa8');
      ui.big(G.won ? 'ALL SIGNS LIT' : 'SIGN OFF', 180, 412, 24, '#ffffff', G.won ? '#ff5aa8' : '#8a7aa8'); ui.text(G.won ? 'FIVE SHOPS, NOT ONE SILLY WORD LEFT' : 'THE STREET IS STILL LAUGHING', 180, 446, '#ffd0e8'); ui.text('SCORE ' + G.score, 180, 464, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 480, '#ff8ac8'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 508, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch, ev: !!w.ev, w }; },
    intended(o, f) {
      if (o.punch || o.ev || f % 2) return { down: false };
      const w = o.w, L = LV[o.lv - 1]; let best = null, bs = 1e9;
      // a person needs a moment to see the flicker; then the one closest to dying, the silly word's letters first
      w.lets.forEach((q) => { if (q.st !== 'flick' || q.dur - q.t < 0.34) return; const pr = q.t - (q.gag ? 0.6 : 0); if (pr < bs) { bs = pr; best = q; } });
      if (!best) best = w.lets.find((q) => q.st === 'dark' && q.gag) || null;
      if (!best && w.lets.filter((q) => q.st === 'dark').length >= 2) best = w.lets.find((q) => q.st === 'dark');
      if (!best) return { down: false };
      return { down: true, x: best.cx * KP, y: best.cy * KP };
    },
  });
})();
