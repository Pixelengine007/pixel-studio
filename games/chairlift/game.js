// CHAIRLIFT (arcade #28), new 13 Dec 2026 at the arcade quality bar. You run the bottom station of an old chairlift and the chairs
// never stop. Tap to send the next skiers from the queue up the ramp to the loading line. Each group shuffles at its own pace (skiers,
// snowboarders hopping, ski-school kids, a grandpa); a chair seats everyone waiting on the line up to its seats. Step out just before a
// chair swings out of the housing and it scoops you mid-shuffle; leave it too late and your own chair does: either way someone ends up
// hanging off the front of the seat (a life), drops into the snow pile and rejoins the queue. Seat everyone before the lift closes.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.2, DT = 1 / 60, CAMX = 96, CAMY = 174;
  // the lift: the cable along the platform at CY from the bull wheel (X0) to XB, then up the mountain at TH; chairs hang HANG below it
  const GY = 224, CY = 180, HANG = 34, X0 = 26, XB = 124, TH = 58 * Math.PI / 180, CT = Math.cos(TH), ST = Math.sin(TH);
  const GATE = 66, LINE = 118, QX = 58, QY = 272, V = 60, NL = 98 + (198 - XB) / CT, TURN = 30, SK = 2.84, U = SK / KP;
  const SEATL = LINE + 2 - 6 - X0, STOPL = 98 + 62, DX = 2.6, DYD = -2.2;
  const TYPES = { ski: { v: 26, r: 0.45 }, pro: { v: 34, r: 0.4 }, board: { v: 17, r: 0.55 }, kid: { v: 16, r: 0.6 }, gran: { v: 17, r: 0.6 } };
  const LV = [
    { name: 'FIRST CHAIRS', line: 'SEND THEM JUST AFTER A CHAIR PASSES THE GATE', seats: 2, I: 3.8, sky: 0, roster: [['ski', 1], ['ski', 2], ['ski', 1], ['ski', 1], ['ski', 2]] },
    { name: 'SNOWBOARDERS', line: 'THEY HOP SLOWLY: SEND THEM SOONER', seats: 2, I: 3.6, sky: 1, roster: [['board', 1], ['ski', 1], ['board', 2], ['ski', 2], ['board', 1], ['ski', 1]] },
    { name: 'SKI SCHOOL', line: 'FOUR SEATS NOW. KIDS ARE THE SLOWEST', seats: 4, I: 3.8, sky: 0, roster: [['pro', 1], ['kid', 3], ['kid', 2], ['kid', 2], ['ski', 2], ['pro', 1]] },
    { name: 'POWDER DAY', line: 'EVERYONE WANTS UP. FILL EVERY CHAIR', seats: 4, I: 3.4, sky: 2, roster: [['ski', 2], ['board', 2], ['ski', 1], ['ski', 3], ['board', 1], ['ski', 4], ['board', 2]] },
    { name: 'LAST LIFT', line: 'THE SUN IS GOING. FASTER CHAIRS', seats: 4, I: 3.3, sky: 3, roster: [['ski', 2], ['gran', 1], ['board', 1], ['pro', 2], ['kid', 2], ['ski', 3], ['board', 1], ['ski', 1]] },
  ];
  LV.forEach((L) => { L.goal = L.roster.reduce((a, q) => a + q[1], 0); L.sp = V * L.I; L.n = Math.ceil((2 * NL + TURN + 40) / L.sp); L.lp = L.n * L.sp; L.off = L.lp - 2 * NL - TURN; });
  [26, 28, 26, 30, 28].forEach((t, i) => { LV[i].time = t; });
  S.defineSfx('clunk', [{ type: 'square', f0: 90, f1: 60, at: 0, dur: 0.08, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.05, bp: 900, q: 1.5 }, { type: 'square', f0: 80, f1: 55, at: 0.12, dur: 0.07, vol: 0.05 }]);
  S.defineSfx('seat', [{ type: 'triangle', f0: 260, f1: 180, at: 0, dur: 0.1, vol: 0.09 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.06, bp: 500, q: 1 }]);
  S.defineSfx('whoa', [{ type: 'triangle', f0: 420, f1: 820, at: 0, dur: 0.35, vol: 0.09 }, { type: 'triangle', f0: 700, f1: 520, at: 0.35, dur: 0.3, vol: 0.07 }]);
  S.defineSfx('poof', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.16, bp: 700, q: 0.6, att: 0.01 }]);
  S.defineSfx('stop', [{ type: 'square', f0: 140, f1: 70, at: 0, dur: 0.35, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.08, bp: 400, q: 1 }]);
  S.defineSfx('go', [{ type: 'triangle', f0: 520, f1: 620, at: 0, dur: 0.07, vol: 0.06 }]);
  S.defineSfx('full', [{ type: 'triangle', f0: 660, f1: 660, at: 0, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 990, f1: 990, at: 0.1, dur: 0.18, vol: 0.07 }]);

  // ---------- the people ----------
  const SKINS = ['#f0c8a0', '#e8b08a', '#c88a5a', '#a86a42', '#6a3a22', '#f4d4b4'];
  const HAIRS = [['ink', 1], ['wood', 1], ['wood', 2], ['straw', 3], ['#c85a2a', 3], ['ink', 2]];
  const SUITS = ['#e8303e', '#f4c83a', '#2ab0a0', '#ff5a8a', '#8a4ad0', '#ff8a2a', '#3a8ae8', '#3ac87a'];
  const PANTS = ['#2a3a5a', '#3a3a4a', '#1e1e2e', '#5a2a6a', '#2a5a5a', '#5a3a2a'];
  const GOG = ['#ff8a2a', '#3ad0ff', '#e85ae0', '#f4c83a', '#5affa0'];
  function member(i, type) {
    const h = (k) => HD.hash(i * 17 + k, 53), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(h(k) * a.length))], kid = type === 'kid', gran = type === 'gran';
    const sp = { skin: pick(SKINS, 1), hair: pick(HAIRS, 2), hairStyle: pick(['short', 'bob', 'long', 'curls'], 3), top: 'jacket', c: [kid ? '#ff8a2a' : pick(SUITS, 4), 3], c2: [pick(SUITS, 5), 4], bottom: 'trousers', bc: [pick(PANTS, 6), 2], hat: 'none', shoes: ['#2a2a3a', 2], iris: 'sp1' };
    if (kid) { sp.bh = 0.72; sp.bw = 0.92; }
    if (gran) { sp.hair = ['white', 4]; sp.hat = 'flatcap'; sp.hc = ['#8a5a3a', 2]; sp.tache = true; sp.c = ['#c8302a', 2]; }
    if (type === 'pro') { sp.c = ['#e8303e', 3]; sp.c2 = ['white', 5]; sp.bc = ['#e8303e', 2]; }
    return { sp, ski: pick(['#e8303e', '#3a8ae8', '#f4c83a', '#3ac87a', '#ff5a8a', '#ffffff'], 8), goggle: pick(GOG, 9), board: type === 'board', kid, type, ph: h(10) * TAU, beanie: gran ? null : [pick(SUITS, 11), pick(['white', '#f4c83a', '#ff5a8a', '#3ad0ff'], 12)], up: h(13) < 0.55 };
  }
  const OPER = { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#e8303e', 3], c2: ['white', 5], hat: 'flatcap', hc: ['#2a3a5a', 2], iris: 'wood', tache: true };

  // ---------- the lift's path ----------
  const npos = (l) => (l <= 98 ? [X0 + l, CY] : [XB + (l - 98) * CT, CY - (l - 98) * ST]);      // the near side, where people ride up
  const fpos = (l) => { const p = npos(l); return [p[0] + 3, p[1] - 3]; };                       // the far side, the chairs coming back down
  const lam = (L, j, t) => (((V * t + j * L.sp + L.ph) % L.lp) + L.lp) % L.lp;
  // where a chair is: 'near' (l along the near side), 'far' (l from the wheel, coming back), or hidden
  const where = (L, x) => (x < NL ? ['near', x] : x < NL + L.off ? ['off', 0] : x < 2 * NL + L.off ? ['far', 2 * NL + L.off - x] : ['turn', 0]);

  // ---------- painting ----------
  const SKY = [['#1a3e8c', '#2a5ab8', '#3a78d4', '#5a9ae4', '#8ac0f0', '#b8e0fa'], ['#2250a8', '#3268c4', '#4a88dc', '#6aa8ea', '#98ccf4', '#c8e8fc'],
    ['#34507a', '#46638c', '#5a789e', '#7690b0', '#94aac4', '#b6c6d8'], ['#2a2a6a', '#5a3a8a', '#a8508a', '#e0706a', '#f8a060', '#ffd080']];
  // snow lit and in shade, far haze lit and in shade, per sky
  const SNOW = [['#dce8fa', '#98b0e4', '#c6d6f2', '#92a6dc'], ['#e0ecfa', '#9cb4e6', '#cad8f2', '#98acde'], ['#d2def0', '#8ea2c8', '#b8c8e0', '#8094bc'], ['#fbe2d0', '#a084b8', '#eec4b8', '#9474a8']];
  function peak(g, sx, sy, hw, base, lit, shade, rock, seed) {
    const h = base - sy, P = [[sx - hw, base], [sx - hw * 0.58, sy + h * 0.46], [sx - hw * 0.3, sy + h * 0.2], [sx - hw * 0.12, sy + h * 0.1], [sx, sy], [sx + hw * 0.2, sy + h * 0.14], [sx + hw * 0.42, sy + h * 0.3], [sx + hw * 0.7, sy + h * 0.6], [sx + hw, base]];
    g.poly(P, lit, (px, py) => (g.wy(py) < sy + h * 0.08 ? 5 : 4));
    g.poly([[sx, sy], [sx + hw * 0.2, sy + h * 0.14], [sx + hw * 0.42, sy + h * 0.3], [sx + hw * 0.7, sy + h * 0.6], [sx + hw, base], [sx + hw * 0.06, base], [sx - hw * 0.1, sy + h * 0.66], [sx + hw * 0.06, sy + h * 0.42], [sx - hw * 0.04, sy + h * 0.2]], shade, 3);
    // a darker band of rock under the ridge on the shady side, and a lit spur on the sunny side
    g.poly([[sx + hw * 0.02, sy + h * 0.16], [sx + hw * 0.18, sy + h * 0.22], [sx + hw * 0.3, sy + h * 0.38], [sx + hw * 0.16, sy + h * 0.34], [sx + hw * 0.08, sy + h * 0.5], [sx - hw * 0.02, sy + h * 0.36]], rock, 2);
    g.poly([[sx - hw * 0.34, sy + h * 0.3], [sx - hw * 0.26, sy + h * 0.32], [sx - hw * 0.4, sy + h * 0.62], [sx - hw * 0.46, sy + h * 0.56]], shade, 4);
  }
  function pine(g, x, y, h, sn) { const w = h * 0.4; for (let k = 0; k < 4; k++) { const yy = y - h * (0.16 + k * 0.21), ww = w * (1 - k * 0.2); g.poly([[x - ww, yy + h * 0.2], [x + ww, yy + h * 0.2], [x, yy - h * 0.14]], '#1e5a48', (px) => (g.wx(px) < x - ww * 0.2 ? 3 : 2)); g.poly([[x - ww * 0.85, yy + h * 0.14], [x - ww * 0.3, yy + h * 0.1], [x + ww * 0.1, yy + h * 0.13], [x, yy - h * 0.12]], sn, 4); } g.rect(x - 0.8, y - h * 0.1, 1.6, h * 0.12, 'wood', 1); }

  function paintAll(G, w, b, g) {
    const L = w.d, sk = SKY[L.sky], sn = SNOW[L.sky];
    // the sky in bands down to the peaks; the sun or the setting sun
    for (let k = 0; k < 16; k++) { const u = k / 15, col = sk[Math.min(5, Math.floor(u * 6))]; g.rect(0, k * 9, WW, 10, col, 3, 0, 1); }
    if (L.sky === 3) { g.ell(56, 118, 26, 26, '#ffc080', 4, 0, 1); g.ell(56, 118, 17, 17, '#ffe8a8', 5, 0, 1); }
    else if (L.sky !== 2) { g.ell(52, 64, 16, 16, sk[5], 4, 0, 1); g.ell(52, 64, 9, 9, 'white', 5, 0, 1); }
    if (L.sky === 1 || L.sky === 2) for (let k = 0; k < 6; k++) { const x = 12 + k * 32 + HD.hash(k, 7) * 12, y = 26 + HD.hash(k, 9) * 34; for (let q = 0; q < 4; q++) g.ell(x + q * 6 - 9, y - (q % 2) * 2.6, 7, 4, 'white', L.sky === 2 ? 3 : (q % 2 ? 5 : 4), 0, 1); }
    // the far range, hazy; the near range, white with blue shade, rock and pine belts at the foot
    [[14, 88, 40], [58, 78, 44], [102, 92, 38], [146, 76, 46], [192, 90, 40]].forEach(([x, y, hw], k) => peak(g, x, y, hw, 152, sn[2], sn[3], sn[3], k * 7));
    [[2, 104, 54], [76, 92, 62], [156, 108, 56]].forEach(([x, y, hw], k) => peak(g, x, y, hw, 178, sn[0], sn[1], '#6a7aaa', 40 + k * 7));
    for (let k = 0; k < 30; k++) pine(g, -4 + k * 6.6 + HD.hash(k, 21) * 3, 172 + HD.hash(k, 23) * 7, 12 + HD.hash(k, 25) * 6, sn[2]);
    // the slope the lift climbs, groomed; the snow round the station
    g.poly([[92, 236], [200, 236], [200, 104], [178, 112], [140, 152], [110, 190]], sn[0], (px, py) => { const x = g.wx(px), y = g.wy(py); return ((x * 0.62 + y) % 8 < 0.7) ? 2 : 3; });
    for (let k = 0; k < 5; k++) { const x = 150 + k * 7, y = 150 - k * 9; g.rect(x - 0.4, y - 7, 0.8, 7, k % 2 ? '#e8303e' : '#2a7ae8', 4); g.rect(x - 0.4, y - 7, 2.6, 2.2, k % 2 ? '#e8303e' : '#2a7ae8', 4); }
    g.rect(0, 186, WW, 52, sn[0], (px, py) => { const y = g.wy(py); return y < 192 ? 2 : 3; });
    for (let k = 0; k < 8; k++) pine(g, 2 + k * 11 + HD.hash(k, 27) * 5, 194 + HD.hash(k, 29) * 4, 20 + HD.hash(k, 31) * 8, sn[0]);
    pine(g, 176, 212, 30, sn[0]); pine(g, 166, 218, 22, sn[0]);
    // the lift tower up the slope
    { const tx = 166, ty = CY - (tx - XB) / CT * ST, tb = 214; g.poly([[tx - 4.4, tb], [tx + 4.4, tb], [tx + 1.6, ty + 6], [tx - 1.6, ty + 6]], '#9aaabe', (px) => (g.wx(px) < tx ? 4 : 2)); for (let k = 0; k < 5; k++) { const y = ty + 10 + k * (tb - ty - 10) / 5; g.line(tx - 3.2 + k * 0.4, y, tx + 3.2 - k * 0.4, y + 6, '#5a6a80', 2, 0.6); }
      g.rect(tx - 8, ty + 3, 16, 2.6, '#5a6a80', 3); g.ell(tx - 5, ty + 5.2, 1.8, 1.8, '#2a2a3a', 3); g.ell(tx + 5, ty + 5.2, 1.8, 1.8, '#2a2a3a', 3); g.ell(tx, tb, 7, 1.6, sn[1], 3); }
    // the cable: far side, near side
    for (const off of [3, 0]) { const pts = []; for (let l = 0; l <= NL; l += 4) { const p = npos(l); pts.push([p[0] + off, p[1] - off]); }
      for (let k = 0; k + 1 < pts.length; k++) g.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], '#3a3a4a', off ? 2 : 1, off ? 0.6 : 0.9); }
    // the platform: a raised deck of packed snow, its shady front, the red line, the sign; the soft pile under the cable
    g.rect(38, GY - 6, 106, 6, sn[0], (px, py) => (g.wy(py) < GY - 4.5 ? 4 : 3)); g.rect(38, GY, 106, 8, sn[1], (px, py) => ((g.wy(py) - GY) % 2.6 < 0.7 ? 2 : 3));
    g.poly([[LINE - 1.6, GY - 6], [LINE + 1.4, GY - 6], [LINE + 0.6, GY], [LINE - 2.4, GY]], '#e8303e', 4);
    
    g.ell(160, 229, 22, 10, sn[0], (px, py) => (g.wy(py) < 223 ? 4 : g.wy(py) < 231 ? 3 : 2)); g.ell(154, 224, 12, 6, sn[0], 4);
    for (let k = 0; k < 5; k++) { const x = 128 + k * 5; g.rect(x - 0.4, 196, 0.8, 10, '#5a6a80', 3); } g.rect(128, 197, 21, 7, '#ff7a1a', (px, py) => { const x = g.wx(px), y = g.wy(py); return ((x + y) % 2.4 < 0.9) || ((x - y) % 2.4 < 0.9) ? 4 : 2; });
    g.rect(GATE - 1.4, GY - 15, 1.6, 15, '#5a6a80', 3); g.rect(GATE - 3.6, GY - 19.5, 5.2, 5.2, '#2a2a3a', 2);
    { const x = 106; g.rect(x - 0.7, GY + 2, 1.4, 14, '#5a6a80', 3); g.rect(x - 10, GY + 4, 20, 10, '#e8303e', (px, py) => (g.wy(py) < GY + 5.5 ? 4 : 3)); HD.btext(b, 'LOAD', g.X(x - 1.5), g.Y(GY + 5.2), 'white', 5, 'c'); g.poly([[x + 6, GY + 6.5], [x + 8.6, GY + 9], [x + 6, GY + 11.5]], 'white', 5); }
    // the station: the bull wheel's red housing on its column, a walkway, the motor box
    g.rect(21, 186, 9, GY - 186, '#9aaabe', (px) => (g.wx(px) < 24 ? 4 : 2)); g.rect(14, GY - 5, 22, 5, '#7a8aa0', 3); g.ell(26, GY + 1, 16, 2.4, sn[1], 2);
    g.poly([[2, 188], [54, 188], [56, 179], [50, 166], [30, 159], [10, 163], [1, 174]], '#e8303e', (px, py) => { const y = g.wy(py), x = g.wx(px); return y < 165 ? 5 : y > 184 ? 2 : x < 22 ? 4 : 3; });
    g.rect(1, 183, 55, 2.2, 'white', 5); g.rect(2, 186, 52, 2.6, '#3a3a4a', 2); HD.btext(b, 'LIFT 3', g.X(29), g.Y(169), 'white', 5, 'c');
    g.rect(4, 150, 18, 9, '#9aaabe', 3); g.rect(6, 152, 5, 5, '#3a3a4a', 2); g.rect(14, 152, 5, 5, '#3a3a4a', 2);
    // the foreground: the queue's lane of snow with rope posts, the ramp up to the gate
    g.rect(0, 236, WW, WH - 236, sn[0], (px, py) => { const y = g.wy(py), x = g.wx(px); return y < 240 ? 2 : (HD.hash(Math.floor(x / 3) + Math.floor(y / 2) * 71, 3) < 0.035 ? 4 : 3); });
    for (let k = 0; k < 2; k++) { const y0 = 294 + k * 2.6; for (let x = 0; x < 124; x += 1.5) g.rect(x, y0 + Math.sin(x * 0.045 + 1) * 4, 1.5, 0.7, sn[1], 3); }
    g.poly([[QX - 6, QY + 2], [QX + 14, QY + 2], [GATE + 6, GY + 2], [GATE - 6, GY + 2]], sn[0], (px, py) => ((g.wy(py) % 5) < 0.7 ? 3 : 4));
    g.poly([[QX + 14, QY + 2], [QX + 18, QY + 2], [GATE + 9, GY + 3], [GATE + 6, GY + 2]], sn[1], 3);
    for (let k = 0; k < 6; k++) { const x = 2 + k * 11; g.ell(x + 1.5, QY + 1, 3, 1, sn[1], 2); g.rect(x - 0.8, QY - 15, 1.6, 15, k % 2 ? 'white' : '#e8303e', (px) => (g.wx(px) < x ? 5 : 3)); g.ell(x, QY - 15, 1.4, 1.2, '#f4c83a', 4); if (k < 5) for (let q = 0; q <= 10; q++) { const u = q / 10; g.rect(x + u * 11 - 0.45, QY - 12.5 + Math.sin(u * Math.PI) * 2.4, 0.9, 0.9, '#3a8ae8', 4); } }
    // the operator's hut: logs, a snowy roof, a big window with warm light inside, the red stop button
    { const x0 = 128, x1 = 178, y0 = 246, y1 = 312; g.poly([[x0 - 22, y1 + 2], [x0, y1 + 2], [x0, y0 + 10], [x0 - 8, y0 + 20]], sn[1], 3); g.ell((x0 + x1) / 2, y1, 30, 3, sn[1], 2); g.rect(x0, y0, x1 - x0, y1 - y0, '#9a6438', (px, py) => { const y = g.wy(py), x = g.wx(px); return (y % 5) < 0.9 ? 2 : (y % 5) < 2.2 ? 4 : x > x1 - 6 ? 2 : 3; });
      g.poly([[x0 - 6, y0 + 2], [x1 + 6, y0 + 2], [x1 - 2, y0 - 14], [x0 + 2, y0 - 14]], '#6a3a22', 3); g.poly([[x0 - 7, y0 - 1], [x1 + 7, y0 - 1], [x1 - 1, y0 - 16], [x0 + 1, y0 - 16]], sn[0], (px, py) => (g.wy(py) < y0 - 12 ? 5 : 4));
      for (let k = 0; k < 7; k++) g.poly([[x0 - 6 + k * 9, y0 - 1], [x0 - 3 + k * 9, y0 - 1], [x0 - 4.5 + k * 9, y0 + 3 + (k % 2) * 2]], sn[0], 5);
      g.rect(x0 + 6, y0 + 4, 38, 28, '#5a3a22', 2); g.rect(x0 + 8, y0 + 6, 34, 24, '#ffd27a', (px, py) => (g.wy(py) < y0 + 14 ? 4 : 3), 0, 1); g.rect(x0 + 5, y0 + 31, 40, 2.4, sn[0], 5);
      g.rect(x0 + 4, y0 + 42, 12, 8, '#3a3a4a', 2); g.ell(x0 + 10, y0 + 46, 2.8, 2.8, '#ff3a3a', 5, 0, 1); }
  }

  // ---------- the people drawn ----------
  function beanie(b, hd, r, m) { const hx = hd[0], hy = hd[1], col = m.beanie[0], top = Math.round(hy - r * 0.12); const c0 = b.clip; b.clip = top; b.ell(hx - r * 0.06, hy - r * 0.3, r * 1.1, r * 1.0, col, 3, 0, 0); b.clip = c0;
    for (let q = 0; q < 3; q++) b.ell(hx - r * 0.5 + q * r * 0.5, hy - r * 0.62, r * 0.12, r * 0.42, col, 4, 0, 0);
    b.rect(hx - r * 1.12, hy - r * 0.34, r * 2.2, r * 0.36, col, 2, 0, 0); b.ell(hx - r * 0.1, hy - r * 1.32, r * 0.42, r * 0.4, m.beanie[1], 4, 0, 0); b.ell(hx - r * 0.2, hy - r * 1.42, r * 0.16, r * 0.14, m.beanie[1], 5, 0, 0);
    if (m.up) { b.rect(hx - r * 1.1, hy - r * 0.86, r * 2.1, r * 0.3, '#2a2a3a', 2, 0, 0); b.ell(hx + r * 0.32, hy - r * 0.78, r * 0.56, r * 0.26, m.goggle, 4, 0, 1); b.ell(hx + r * 0.5, hy - r * 0.84, r * 0.14, r * 0.07, 'white', 5, 0, 1); } }
  function goggles(g, b, hd, r, col, side) { const hx = hd[0], hy = hd[1]; b.ell(hx + side * r * 0.42, hy - r * 0.08, r * 0.78, r * 0.34, '#2a2a3a', 2); b.ell(hx + side * r * 0.5, hy - r * 0.1, r * 0.62, r * 0.24, col, 4, 0, 1); b.ell(hx + side * r * 0.7, hy - r * 0.18, r * 0.16, r * 0.08, 'white', 5, 0, 1); }
  // a skier (or boarder) standing or shuffling at feet (x, y), facing right; k = depth scale
  let SNS = null;
  function standing(G, g, b, m, x, y, k, walk, expr) {
    const K = SK * k, u = K / KP, hop = m.board && walk !== null ? Math.abs(Math.sin(walk * Math.PI)) * 2.2 * u : 0, yy = y - hop;
    if (SNS) g.ell(x + 2 * u, y + 0.4, 11 * u - hop * 0.6, 1.6, SNS[1], 2);
    if (m.board) { g.poly([[x - 9 * u, yy - 0.6], [x + 9 * u, yy - 0.6], [x + 10 * u, yy + 0.4], [x + 9 * u, yy + 1.2], [x - 9 * u, yy + 1.2], [x - 10 * u, yy + 0.4]], m.ski, (px, py) => (g.wy(py) < yy ? 5 : 3)); }
    else { const sl = walk !== null ? Math.sin(walk * Math.PI) * 2.6 * u : 0; [[-1, 2], [1, 3]].forEach(([d, s2], q) => { const o = (q ? sl : -sl), yq = yy - (q ? 0 : 0.8); g.line(x - 9 * u + o, yq, x + 10 * u + o, yq, m.ski, s2, 0.9); g.line(x + 10 * u + o, yq, x + 12 * u + o, yq - 1.3 * u, m.ski, s2, 0.9); }); }
    const r = PP.draw(b, g.X(x), g.Y(yy), m.sp, { K, id: G.id(), expr: expr || 'calm', side: 1, walk: walk === null ? undefined : walk, arms: m.board ? [[0.5, 0.6], [0.35, 0.5]] : [[0.55, 0.7], [0.45, 0.6]] });
    if (m.beanie) { beanie(b, r.head, r.r, m); if (!m.up && m.kid) goggles(g, b, r.head, r.r, m.goggle, 1); }
    if (!m.board) r.hands.forEach((hp, q) => { const hx = (hp[0] - g.X(0)) / g.K, hy = (hp[1] - g.Y(0)) / g.K; g.line(hx, hy, hx - 5 * u + q * 2 * u, yy, '#3a3a4a', 3, 0.5); });
    return r;
  }
  // a rider on the seat: upper body above the seat, thighs forward, shins and skis dangling
  function seated(G, g, b, m, x, y, k, swing, expr) {
    const K = SK * k, u = K / KP; b.clip = Math.round(g.Y(y)) + 1;
    const r = PP.draw(b, g.X(x), g.Y(y + 8 * u), m.sp, { K, id: G.id(), expr: expr || 'smile', side: 1, arms: [[-0.35, -0.9], [0.35, 1.0]] }); b.clip = 0;
    const bc = m.sp.bc, kx = x + 7 * u, ky = y - 0.6 * u, fx = kx + (1.2 + swing) * u, fy = y + 6.5 * u;
    HD.tube(b, g.X(x), g.Y(y - 0.8 * u), g.X(kx), g.Y(ky), 1.8 * K, 1.6 * K, bc[0], bc[1] + 1, 0); HD.tube(b, g.X(kx), g.Y(ky), g.X(fx), g.Y(fy), 1.5 * K, 1.3 * K, bc[0], bc[1], 0);
    g.ell(fx + 0.8 * u, fy + 0.5 * u, 1.6 * u, 1.1 * u, '#2a2a3a', 2);
    if (m.board) g.line(fx - 6 * u, fy + 1.6 * u, fx + 8 * u, fy + 1.4 * u - swing * 0.5 * u, m.ski, 4, 1.2 * u);
    else { g.line(fx - 7 * u, fy + 1.4 * u + swing * 0.3 * u, fx + 11 * u, fy + 1.2 * u - swing * 0.8 * u, m.ski, 4, 0.9); }
    if (m.beanie) { beanie(b, r.head, r.r, m); if (!m.up && m.kid) goggles(g, b, r.head, r.r, m.goggle, 1); }
    return r;
  }
  // someone who missed: hanging off the front of the seat by the arms, legs kicking
  function dangling(G, g, b, m, x, y, k, t) {
    const K = SK * k, u = K / KP, ph = t * 9 + m.ph, kick = Math.sin(ph);
    const r = PP.draw(b, g.X(x - 1 * u), g.Y(y + 27 * u), m.sp, { K, id: G.id(), expr: 'fear', side: 1, walk: (t * 3 + m.ph) % 4, arms: [[3.0, 0.15], [2.95, 0.1]], lean: kick * 0.15 });
    if (m.beanie) { beanie(b, r.head, r.r, m); if (!m.up && m.kid) goggles(g, b, r.head, r.r, m.goggle, 1); }
    const fy = y + 27 * u; if (m.board) g.line(x - 8 * u, fy + 0.5, x + 8 * u, fy - kick * 3 * u, m.ski, 4, 1.2 * u); else { g.line(x - 8 * u, fy + kick * 2 * u, x + 9 * u, fy - kick * 3 * u, m.ski, 4, 0.9); g.line(x - 7 * u, fy - 1 - kick * 2 * u, x + 10 * u, fy - 1 + kick * 3 * u, m.ski, 3, 0.9); }
    return r;
  }
  const CHC = ['#2a7ae8', '#f4c020', '#e8303e', '#2ab87a', '#ff7a2a'];
  // a chair at grip (gx, gy): a steel hanger to the back, a slatted back and seat receding in depth, the safety bar with its footrest
  // (bar 0 up .. 1 down); far = the return side, hazier; front = only the parts in front of the riders
  function chair(g, b, gx, gy, seats, col, bar, far, front) {
    const sy = gy + HANG, D = seats - 1, sh = far ? -1 : 0, bw = far ? 0.9 : 1.3, dx = D * DX, dy = D * DYD;
    if (!front) {
      g.rect(gx - 2.6, gy - 1.8, 5.2, 3.6, '#2a2a3a', 2 + sh); g.rect(gx - 2.6, gy - 1.8, 5.2, 1, '#5a6a80', 4 + sh);
      // the hanger: down from the grip, bending back to the seat's back
      g.line(gx + dx * 0.5, gy + 1.5, gx + dx * 0.5, gy + 12, '#7a8aa0', 3 + sh, bw); g.line(gx + dx * 0.5, gy + 12, gx - 10 + dx * 0.5, sy - 16 + dy * 0.5, '#7a8aa0', 3 + sh, bw);
      const ex = dx + DX, ey = dy + DYD;
      // the far end frame, then three bars of the back and three of the seat in the chair's colour, then the near end frame
      g.line(gx - 10 + ex, sy - 15 + ey, gx - 8 + ex, sy + ey, '#7a8aa0', 2 + sh, bw * 0.8); g.line(gx - 8 + ex, sy + ey, gx + 6 + ex, sy + ey, '#7a8aa0', 2 + sh, bw * 0.8);
      for (let q = 0; q < 3; q++) { const y = sy - 14 + q * 4.6, x = gx - 9.7 + q * 0.6; g.line(x, y, x + ex, y + ey, col, (q ? 3 : 4) + sh, 2.2); g.line(x, y - 0.8, x + ex, y + ey - 0.8, col, 5 + sh, 0.6); }
      for (let q = 0; q < 3; q++) { const x = gx - 6.6 + q * 4.6; g.line(x, sy + 0.4, x + ex, sy + ey + 0.4, col, 4 + sh, 1.8); }
      g.line(gx - 10, sy - 15, gx - 8, sy, '#9aaabe', 3 + sh, bw * 0.8); g.line(gx - 8, sy + 1, gx + 6, sy + 1, '#9aaabe', 3 + sh, bw * 0.8);
    } else {
      // the safety bar: up over the back when open, down in front with its footrest once loaded
      const hx = gx - 2 + dx * 0.5, hy = gy + 13, ang = -1.9 + bar * 1.9, ax = hx + Math.cos(ang) * 14, ay = hy + Math.sin(ang) * 14 + 4;
      g.line(hx, hy, ax, ay, '#7a8aa0', 4 + sh, bw * 0.8);
      if (bar > 0.25) { const fx = ax + 1.5, fy = sy + 10; g.line(ax, ay, fx, fy, '#7a8aa0', 4 + sh, bw * 0.8); g.line(fx - 1, fy, fx + 8, fy, '#7a8aa0', 4 + sh, bw * 0.9); }
      g.rect(gx - 8, sy - 0.2, 1.4, 6, '#7a8aa0', 3 + sh);
    }
  }
  Stage.run({
    slug: 'chairlift', title: 'CHAIRLIFT', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'LIFT CLOSED',
    hint: { type: 'tap', x: 110, y: 470 }, uiColors: { edge: '#3ad0ff', text: '#ffffff', panel: 'rgba(20, 40, 70, 0.9)', dim: '#7a8aa8' },
    camera: () => ({ x: CAMX, y: CAMY, k: KP }), establish: () => ({ x: CAMX, y: CAMY, k: KP }),
    setup(G) { return { t: 0, roster: [], groups: [], chairs: [], seated: 0, mood: 0, moodT: 0, flakes: [] }; },
    level(G, w, n) {
      const L = LV[n - 1]; w.d = L; w.n = n; G.goal = L.goal; G.limit = L.time; w.t = 0; w.lt = 0; w.stop = 0; w.fallers = []; w.groups = []; w.seated = 0; w.uid = 0; L.ph = L.lp - 1.6 * V - 0;
      w.roster = L.roster.map(([type, k], gi) => ({ type, n: k, mem: Array.from({ length: k }, (_, q) => member(n * 100 + gi * 7 + q, type)) }));
      w.queue = w.roster.map((q, i) => ({ q, x: QX - i * 19 })); w.chairs = Array.from({ length: L.n }, (_, j) => ({ j, riders: [], dang: [], bar: 0, last: lam(L, j, 0), col: CHC[j % CHC.length] }));
      w.back = []; w.mood = 0; w.moodT = 0;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(L.sky === 3 ? 0.8 : 0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.rt < G.limit * 0.75 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in; if (G.punch) return;
      w.t += DT; w.moodT -= DT; w.fallers = w.fallers || [];
      // when someone is left hanging, you hit STOP once they are up the slope: everything waits while they kick, then they drop into the pile
      if (w.stop > 0) { w.stop -= DT; w.chairs.forEach((c) => c.dang.forEach((d) => { d.t += DT; }));
        if (w.stop <= 0) { const c = w.stopC, p = npos(where(L, lam(L, c.j, w.lt))[1]), groups = {};
          c.dang.forEach((d, i) => { w.fallers.push({ m: d.m, x: p[0] + 5 + i * 2.4, y: p[1] + HANG + i * 0.6 + 27 * U, vy: 0, t: 0 }); if (!d.solo) { const key = d.q.mem[0].ph; if (!groups[key]) groups[key] = { q: d.q }; } });
          Object.values(groups).forEach((gq) => w.back.push({ t: 2.0, q: gq.q })); c.dang = []; G.sfx('clunk'); } }
      else { w.lt += DT;
      // a tap sends the next group from the front of the queue up the ramp
      if (G.mode === 'play' && I.pressed && w.queue.length) { const it = w.queue.shift(), q = it.q, ty = TYPES[q.type], slot = w.groups.filter((g2) => g2.st !== 'gone').reduce((a, g2) => a + g2.n, 0);
        w.groups.push({ q, n: q.n, mem: q.mem, type: q.type, v: ty.v, r: ty.r, st: 'ramp', s: 0, x: QX, y: QY, slot, uid: ++w.uid }); G.sfx('go'); }
      w.queue.forEach((it, i) => { const tx = QX - i * 19; it.x += (tx - it.x) * Math.min(1, dt * 6); });
      // the groups: up the ramp, along the platform, waiting on the line
      w.groups.forEach((gp) => {
        if (gp.st === 'ramp') { gp.s += DT / gp.r; const e = Math.min(1, gp.s), ee = e * e * (3 - 2 * e); gp.x = QX + (GATE - QX) * ee; gp.y = QY + (GY - QY) * ee; if (gp.s >= 1) { gp.st = 'walk'; gp.x = GATE; gp.y = GY; } }
        else if (gp.st === 'walk') { gp.x += gp.v * DT; if (gp.x >= LINE) { gp.x = LINE; gp.st = 'wait'; gp.wt = 0; } }
        else if (gp.st === 'wait') gp.wt += DT;
      });
      // the chairs: catch anyone still shuffling, seat everyone on the line, drop the ones hanging on, clunk out of the housing
      w.chairs.forEach((c) => { const l = lam(L, c.j, w.lt), prev = c.last; c.last = l;
        const wh = where(L, l), wp = where(L, prev);
        if (wh[0] === 'near' && wp[0] !== 'near') { c.riders = []; c.dang = []; c.bar = 0; c.stopped = false; c.hurt = false; if (G.mode === 'play') G.sfx('clunk'); }
        if (wh[0] !== 'near') return; const ln = wh[1], xs = X0 + ln + 6;
        if (ln <= 98) w.groups.forEach((gp) => { if (gp.st === 'walk' && xs >= gp.x - 2 && xs <= gp.x + 1) { gp.st = 'gone'; gp.mem.forEach((m) => c.dang.push({ m, t: 0, q: gp.q })); G.sfx('whoa'); w.mood = 2; w.moodT = 1.6; if (!c.hurt) { c.hurt = true; G.hurt('HANG ON!'); } } });
        if (wp[0] === 'near' && wp[1] < SEATL && ln >= SEATL) { const wait = w.groups.filter((gp) => gp.st === 'wait').sort((a, b2) => a.slot - b2.slot); let got = 0, over = false;
          wait.forEach((gp) => { gp.st = 'gone'; gp.mem.forEach((m) => { if (c.riders.length < L.seats) { c.riders.push({ m }); got += 1; } else { c.dang.push({ m, t: 0, q: gp.q, solo: true }); over = true; } }); });
          if (over) { G.sfx('whoa'); w.mood = 2; w.moodT = 1.6; if (!c.hurt) { c.hurt = true; G.hurt('NO ROOM!'); } const lost = c.dang.filter((d) => d.solo && !d.qd); if (lost.length) { lost.forEach((d) => { d.qd = true; }); w.back.push({ t: 2.6, q: { type: lost[0].q.type, n: lost.length, mem: lost.map((d) => d.m) } }); } }
          if (got) { w.seated += got; G.sfx('seat'); G.add(20 * got, LINE, GY - 40); if (c.riders.length === L.seats) { G.add(50, LINE, GY - 52); G.callout('FULL CHAIR!', 'sp1'); G.sfx('full'); } w.mood = 1; w.moodT = 1.2; G.gain(got); } }
        if (c.riders.length) c.bar = Math.min(1, c.bar + DT * 2.4);
        c.dang.forEach((d) => { d.t += DT; });
        if (c.dang.length && ln >= STOPL && !c.stopped && !(w.stop > 0)) { c.stopped = true; w.stop = 1.5; w.stopC = c; w.mood = 3; w.moodT = 1.6; G.sfx('stop'); }
      });
      w.groups = w.groups.filter((gp) => gp.st !== 'gone'); }
      // the ones who fell drop into the snow pile; then they rejoin the back of the queue
      (w.fallers || []).forEach((f) => { f.vy += 240 * DT; f.y += f.vy * DT; f.t += DT; if (!f.land && f.y >= 224) { f.y = 224; f.land = true; G.sfx('poof'); G.burst(f.x, 220, 12, ['white', 'cream'], 50, 60, 2); } });
      w.fallers = (w.fallers || []).filter((f) => !f.land || f.t < 1.4);
      w.back.forEach((bk) => { bk.t -= DT; if (bk.t <= 0 && !bk.done) { bk.done = true; w.queue.push({ q: bk.q, x: QX - w.queue.length * 19 - 30 }); } }); w.back = w.back.filter((bk) => !bk.done);
      if (L.sky === 2) { if (w.flakes.length < 70) w.flakes.push({ x: G.rand() * 200 - 10, y: -4, v: 14 + G.rand() * 14, s: G.rand() * TAU }); w.flakes.forEach((f) => { f.y += f.v * DT; f.x += Math.sin(w.t * 1.3 + f.s) * 6 * DT - 3 * DT; }); w.flakes = w.flakes.filter((f) => f.y < 300); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = w.t; SNS = SNOW[L.sky];
      // little skiers down the far slope
      for (let k = 0; k < 3; k++) { const u = (t * 0.06 + k / 3) % 1, x = 186 - u * 40 + Math.sin(u * 14 + k) * 6, y = 118 + u * 70; g.rect(x - 0.6, y - 2.2, 1.2, 2.2, CHC[k], 3); g.rect(x - 1.6, y, 3.2, 0.5, 'ink', 2); }
      // the chairs coming back down the far side, empty, behind everything
      w.chairs.forEach((c) => { const wh = where(L, lam(L, c.j, w.lt)); if (wh[0] !== 'far') return; const p = fpos(wh[1]); if (p[0] < 50) return; chair(g, b, p[0], p[1], L.seats, c.col, 0, true, false); chair(g, b, p[0], p[1], L.seats, c.col, 0, true, true); });
      // the gate light: red while a chair is swinging out toward the gate
      { const danger = w.chairs.some((c) => { const wh = where(L, lam(L, c.j, w.lt)); return (wh[0] === 'near' && X0 + wh[1] + 6 < GATE + 2) || (wh[0] === 'turn'); }); g.ell(GATE - 0.9, GY - 15.5, 1.6, 1.6, danger ? '#ff3a3a' : '#5aff7a', 5, 0, 1); }
      // the people on the platform: waiting on the line, shuffling along, coming up the ramp
      const order = w.groups.slice().sort((a, b2) => b2.slot - a.slot);
      order.forEach((gp) => { for (let q = gp.n - 1; q >= 0; q--) { const m = gp.mem[q], dep = gp.slot + q, x = gp.x + dep * DX, y = gp.y + dep * DYD, k = 1 - dep * 0.025;
        standing(G, g, b, m, x, y, k, gp.st === 'wait' ? null : (t * (gp.v / 9) + m.ph) % 4, gp.st === 'wait' ? 'calm' : 'hope'); } });
      // the chairs on the near side, with riders and anyone hanging on
      w.chairs.forEach((c) => { const wh = where(L, lam(L, c.j, w.lt)); if (wh[0] !== 'near') return; const ln = wh[1], p = npos(ln); if (p[0] < 44 || p[0] > 200) return; const gx = p[0], gy = p[1], sy = gy + HANG;
        if (ln <= 98) g.ell(gx + 2, GY - 2, 10, 1.6, SNS[1], 2);
        chair(g, b, gx, gy, L.seats, c.col, c.bar, false, false);
        for (let s2 = c.riders.length - 1; s2 >= 0; s2--) { const rd = c.riders[s2]; seated(G, g, b, rd.m, gx - 3.5 + s2 * DX, sy + s2 * DYD, 1 - s2 * 0.025, Math.sin(t * 2.2 + rd.m.ph) * 0.9, 'smile'); }
        chair(g, b, gx, gy, L.seats, c.col, c.bar, false, true);
        c.dang.forEach((d, i) => dangling(G, g, b, d.m, gx + 5 + i * 2.4, sy + i * 0.6, 1 - i * 0.03, d.t)); });
      // falling into the snow
      (w.fallers || []).forEach((f) => { if (!f.land) dangling(G, g, b, f.m, f.x, f.y - 27 * U, 1, f.t); else { const e = Math.min(1, f.t * 1.5); g.ell(f.x + 3, 223, 6, 2.4, 'white', 5); if (e < 1) { b.clip = Math.round(g.Y(223)); standing(G, g, b, f.m, f.x, 223 + (1 - e) * 10, 1, null, 'splat'); b.clip = 0; } } });
      // the queue in front, the front group's turn shown
      for (let i = Math.min(4, w.queue.length) - 1; i >= 0; i--) { const it = w.queue[i], q = it.q; for (let m = q.n - 1; m >= 0; m--) standing(G, g, b, q.mem[m], it.x - m * 4.2, QY + m * -2.6, 1.04 - m * 0.025, null, i === 0 ? 'hope' : 'calm');
        if (i === 0 && G.mode === 'play') { const bx = it.x + 2, by = QY - 44; g.rect(bx - 6, by - 4, 12, 8, '#ffffff', 5, 0, 1); HD.btext(b, String(q.n), g.X(bx), g.Y(by) - 3, '#2a3a5a', 0, 'c'); g.poly([[bx - 1.5, by + 4], [bx + 1.5, by + 4], [bx, by + 6]], '#ffffff', 5, 0, 1); } }
      // you, in the hut window
      { const ex = w.moodT > 0 ? (w.mood >= 2 ? (w.mood === 3 ? 'angry' : 'fear') : 'smile') : 'calm'; b.clip = Math.round(g.Y(276)); PP.draw(b, g.X(150), g.Y(292), OPER, { K: 2.84, id: G.id(), expr: ex, side: -1, look: -0.4, arms: w.moodT > 0 && w.mood === 2 ? [[2.6, 2.6], [2.6, 2.6]] : w.moodT > 0 && w.mood === 3 ? [[0.4, 0.6], [1.3, 0.2]] : w.moodT > 0 ? [[2.9, 0.2], [0.4, 0.6]] : [[0.4, 0.6], [0.4, 0.6]] }); b.clip = 0;
        g.rect(128 + 24.4, 246 + 6, 1.4, 24, '#5a3a22', 2); g.rect(128 + 8, 246 + 17, 34, 1.4, '#5a3a22', 2); }
      if (L.sky === 2) w.flakes.forEach((f) => g.rect(f.x, f.y, 0.9, 0.9, 'white', 5, 0, 1));
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#cfe8ff', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a3a50'); })); }
      ui.box(96, 30, 168, 30, 'rgba(20, 40, 70, 0.86)', '#3ad0ff'); ui.text('SEATED ' + w.seated + ' / ' + L.goal, 180, 36, '#ffffff'); ui.text(L.seats + ' SEATS A CHAIR', 180, 48, '#9ad8ff');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a2a3a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#3ad0ff'); ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(20, 562, 320, 34, 'rgba(20, 40, 70, 0.9)', '#3ad0ff'); ui.text('TAP TO SEND THE NEXT SKIERS TO THE LINE', 180, 568, '#ffffff'); ui.text('GO JUST AFTER A CHAIR PASSES THE GATE', 180, 582, '#9ad8ff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 40, 70, 0.92)', '#3ad0ff');
      ui.text('EVERYONE IS UP!', 180, 244, '#3ad0ff'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#cfe8ff'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#3ad0ff'); ui.text(d.line, 180, 352, '#cfe8ff'); },
    titlePanel(G, w, ui) { ui.box(30, 120, 300, 230, 'rgba(20, 40, 70, 0.9)', '#3ad0ff');
      ui.big('CHAIRLIFT', 180, 138, 32, '#ffffff', '#3ad0ff'); ui.text('THE CHAIRS NEVER STOP', 180, 180, '#cfe8ff');
      ui.text('TAP TO SEND THE NEXT SKIERS', 180, 204, '#ffffff'); ui.text('UP TO THE LOADING LINE', 180, 218, '#ffffff'); ui.text('TOO EARLY OR TOO LATE: THEY DANGLE', 180, 238, '#ffd27a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 292, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 310, '#cfe8ff'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(20, 40, 70, 0.92)', '#3ad0ff');
      ui.big(G.won ? 'LAST CHAIR UP' : 'LIFT CLOSED', 180, 220, 22, '#ffffff', G.won ? '#3ad0ff' : '#a8b8cc'); ui.text(G.won ? 'NOBODY LEFT HANGING' : 'TOO MANY LEFT DANGLING', 180, 264, '#cfe8ff'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#3ad0ff'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const L = w.d; return { t: w.t, lv: G.level, punch: !!G.punch || w.stop > 0, ls: L ? w.chairs.map((c) => lam(L, c.j, w.lt)) : [], groups: (w.groups || []).map((gp) => ({ st: gp.st, n: gp.n, x: gp.x, v: gp.v, r: gp.r, s: gp.s })), next: w.queue && w.queue[0] ? { n: w.queue[0].q.n, type: w.queue[0].q.type } : null }; },
    intended(o, f) {
      if (o.punch || !o.next || !o.ls.length) return { down: false };
      const L = LV[o.lv - 1], ty = TYPES[o.next.type], r = ty.r, walk = (LINE - GATE) / ty.v, wrap = (a) => ((a % L.lp) + L.lp) % L.lp;
      // the chair that would meet them: the first one not clearly past the gate when they step onto the platform
      let tau = 1e9; o.ls.forEach((l) => { const le = wrap(l + V * r); if (le > 37 && le <= SEATL) return; tau = Math.min(tau, wrap(SEATL - 4 - le) / V); });
      if (tau < walk + 0.14) return { down: false };
      // seats: who else is on their way to that chair
      let ahead = null; o.ls.forEach((l) => { if (l > 37 && l <= SEATL) { const ta = (SEATL - l) / V; ahead = ahead === null ? ta : Math.min(ahead, ta); } });
      let taken = 0; o.groups.forEach((gp) => { const arr = gp.st === 'wait' ? 0 : gp.st === 'walk' ? (LINE - gp.x) / gp.v : (1 - gp.s) * gp.r + walk; if (ahead !== null && arr < ahead - 0.02) return; taken += gp.n; });
      if (taken + o.next.n > L.seats) return { down: false };
      return { down: f % 2 === 0, x: 110, y: 470 };
    },
  });
})();
