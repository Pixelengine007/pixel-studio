// SWAN PEDALO (arcade #9), new 13 Dec 2026 at the arcade quality bar. A first date on the boating lake in the city park.
// You pedal your side of the swan: hold anywhere. Your date, Rosa, pedals the other side in her own rhythm. Pedal together and the swan
// goes straight; pedal alone and it turns away from your side; rest while she pedals and it turns towards you. Reach the buoys in order.
// Five evenings: the first date; the ducklings (do not run them down); the fountain (it soaks you); the rowing club; fireworks night.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 300, WH = 460, KP = 2.6, FY = 0.72, ISL = [150, 197, 27, 21.5], FOUNT = [150, 336], JET = [164, 426, 200, 446];
  const TH = 16, TQ = 3.2, VD = 0.55, OD = 0.08, CATCH = 20, SPRAY = 26, SW = 1.2;      // SW: the swan's size
  const LV = [
    { name: 'THE FIRST DATE', line: 'PEDAL TOGETHER, OR APART', goal: 4, time: 30, par: 17, hour: 0.56, rhythm: [1.8, 1.1], buoys: [[150, 350], [205, 300], [210, 225], [165, 165]] },
    { name: 'THE DUCKLINGS', line: 'MIND THE MOTHER DUCK', goal: 4, time: 34, par: 22, hour: 0.62, rhythm: [1.8, 1.1], chat: true, ducks: true, buoys: [[200, 370], [220, 285], [120, 262], [90, 335]] },
    { name: 'THE FOUNTAIN', line: 'IT BUBBLES BEFORE IT SPRAYS', goal: 5, time: 36, par: 25, hour: 0.68, rhythm: [2.0, 1.2], photo: true, fountain: true, buoys: [[196, 350], [160, 290], [104, 318], [112, 380], [180, 384]] },
    { name: 'THE ROWING CLUB', line: 'THEY DO NOT STOP FOR SWANS', goal: 4, time: 40, par: 27, hour: 0.74, rhythm: [1.2, 0.6], burst: true, rowers: true, lanes: [260, 330, 390], buoys: [[200, 372], [218, 275], [125, 255], [100, 335]] },
    { name: 'FIREWORKS NIGHT', line: 'TO THE MIDDLE OF THE LAKE BY TEN', goal: 5, time: 48, par: 33, hour: 0.12, rhythm: [2.4, 1.2], tired: true, ducks: true, fountain: true, rowers: true, night: true, lanes: [150, 260, 390], buoys: [[200, 388], [225, 300], [190, 228], [110, 240], [150, 285]] },
  ];
  S.defineSfx('paddle', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.06, bp: 900, q: 1.2 }]);
  S.defineSfx('buoy', [{ type: 'triangle', f0: 880, f1: 880, at: 0, dur: 0.1, vol: 0.08 }, { type: 'triangle', f0: 1175, f1: 1175, at: 0.1, dur: 0.16, vol: 0.08 }]);
  S.defineSfx('quack', [{ type: 'sawtooth', f0: 520, f1: 400, at: 0, dur: 0.1, vol: 0.09 }, { type: 'sawtooth', f0: 500, f1: 380, at: 0.14, dur: 0.1, vol: 0.08 }]);
  S.defineSfx('spray', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.18, bp: 3000, q: 0.5, att: 0.1 }]);
  S.defineSfx('bubble', [{ type: 'sine', f0: 300, f1: 520, at: 0, dur: 0.08, vol: 0.06 }, { type: 'sine', f0: 340, f1: 600, at: 0.12, dur: 0.08, vol: 0.05 }]);
  S.defineSfx('bump', [{ type: 'triangle', f0: 200, f1: 120, at: 0, dur: 0.12, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.1, bp: 500, q: 1 }]);
  S.defineSfx('stroke', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.1, bp: 700, q: 0.8 }, { type: 'square', f0: 220, f1: 200, at: 0, dur: 0.06, vol: 0.05 }]);
  S.defineSfx('snap', [{ type: 'square', f0: 1800, f1: 1800, at: 0, dur: 0.03, vol: 0.05 }, { type: 'noise', at: 0.02, dur: 0.1, vol: 0.06, bp: 4000, q: 1 }]);
  S.defineSfx('bang', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.22, bp: 600, q: 0.5 }, { type: 'noise', at: 0.05, dur: 0.6, vol: 0.08, bp: 3000, q: 0.6 }]);
  const ME = { skin: 'skin', hair: ['wood', 2], hairStyle: 'curls', top: 'jacket', c: ['#e8b03a', 3], c2: ['#e8b03a', 4], bottom: 'trousers', bc: ['#3a4a6a', 2], iris: 'wood' };
  const DATE = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'long', top: 'dress', c: ['#ff7a6a', 3], hat: 'bigHat', hc: ['straw', 4], band: '#ff7a6a', iris: 'wood' };
  const BAND = { skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'uniform', c: ['#c8302a', 3], bottom: 'trousers', bc: ['ink', 2], hat: 'flatcap', hc: ['#c8302a', 2], iris: 'wood' };
  const FOLK = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'bob', top: 'blouse', c: ['#6ac0e8', 3], bottom: 'skirt', bc: ['#3a4a8a', 2], iris: 'wood' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['white', 4], bottom: 'trousers', bc: ['#5a4a3a', 2], hat: 'boater', hc: ['straw', 4], iris: 'wood' },
    { skin: 'skin', hair: ['white', 3], hairStyle: 'bun', top: 'jacket', c: ['#8a5aa8', 3], bottom: 'skirt', bc: ['#5a3a6a', 2], iris: 'wood' },
    { skin: '#e0b088', hair: ['wood', 2], hairStyle: 'pigtails', top: 'tee', c: ['#ffd02a', 4], sleeves: 'short', bottom: 'shorts', bc: ['#3a6aa8', 3], iris: 'wood' },
  ];

  // ---------- the lake: a rounded basin with an island, the boathouse jetty at the bottom ----------
  function bankD(x, y) { const rx = 134 + Math.sin(y / 30) * 4, ry = 214 + Math.sin(x / 26) * 4, ax = Math.abs(x - 150) / rx, ay = Math.abs(y - 230) / ry, a3 = ax * ax * ax, b3 = ay * ay * ay, gr = Math.hypot(4 * a3 / rx, 4 * b3 / ry); return gr < 1e-4 ? 999 : (1 - a3 * ax - b3 * ay) / gr; }
  const islD = (x, y) => (Math.hypot((x - ISL[0]) / ISL[2], (y - ISL[1]) / ISL[3]) - 1) * ISL[3];
  const jetD = (x, y) => { const dx = Math.max(JET[0] - x, 0, x - JET[2]), dy = Math.max(JET[1] - y, 0, y - JET[3]); return dx > 0 || dy > 0 ? Math.hypot(dx, dy) : -Math.min(x - JET[0], JET[2] - x, y - JET[1], JET[3] - y); };
  const shoreD = (x, y) => Math.min(bankD(x, y), islD(x, y), jetD(x, y));
  // the hull at the waterline as it is drawn (bow, stern and both sides): all of it has to be on the water
  const HULL = [[11.5, 0], [8.2, 4.6], [0, 6.4], [-7.2, 4.6], [-10, 0], [-7.2, -4.6], [0, -6.4], [8.2, -4.6]];      // eight points round the waterline, so its rounded corners do not ride up on the island or the bank
  const hullOK = (x, y, h) => { const c = Math.cos(h) * SW, s = Math.sin(h) * SW; for (const [f, sd] of HULL) if (shoreD(x + f * c - sd * s, y + (f * s + sd * c) * FY) <= 0) return false; return true; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };      // soft 2D noise
  const hsh = (a, c) => { let h = (a * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // trees round the banks: willows lean over the water, chestnuts stand back; none in front of the boathouse
  const TREES = []; for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * HD.TAU, c = Math.cos(a), sn = Math.sin(a), bx = 150 + 134 * Math.sign(c) * Math.sqrt(Math.abs(c)), by = 230 + 214 * Math.sign(sn) * Math.sqrt(Math.abs(sn)), nx = bx - 150, ny = by - 230, nl = Math.hypot(nx / 134, ny / 214) || 1, willow = i % 3 !== 1, out = willow ? 8 : 16;
    const x = bx + (nx / Math.hypot(nx, ny)) * out, y = by + (ny / Math.hypot(nx, ny)) * out; if (y > 420 && Math.abs(x - 150) < 70) continue; if (nl === 0) continue; TREES.push({ x, y, willow, r: willow ? 12 : 10 + (i % 4) }); }
  const LAMPS = []; for (let i = 0; i < 18; i++) { const a = i / 18 * HD.TAU, c = Math.cos(a), sn = Math.sin(a), bx = 150 + 140 * Math.sign(c) * Math.sqrt(Math.abs(c)), by = 230 + 220 * Math.sign(sn) * Math.sqrt(Math.abs(sn)); if (by > 440 && Math.abs(bx - 150) < 40) continue; LAMPS.push([bx, by]); }
  let goal = null;
  const PORT = {};      // the two faces at the bottom, drawn once per look

  // a face at the bottom of the screen: head and shoulders in a frame, lit like the evening, with what they are doing
  function portrait(G, who, st) {
    const nt = G.mood.night ? 1 : 0, key = who + '|' + st.expr + '|' + (st.blink ? 1 : 0) + '|' + st.pose + '|' + st.look + '|' + st.bob + '|' + nt; if (PORT[key]) return PORT[key];
    const PW = 62, PH = 62, b = HD.Buf(PW, PH); HD.clear(b);
    for (let y = 0; y < PH; y++) b.rect(0, y, PW, 1, y < 36 ? (nt ? '#3a3a8a' : '#ffb27a') : (nt ? '#24548e' : '#2fa0b8'), y < 36 ? (nt ? (y < 18 ? 2 : 3) : (y < 12 ? 5 : y < 26 ? 4 : 3)) : (y < 40 ? 4 : 3));
    for (let k = 0; k < 7; k++) b.rect(4 + ((k * 23) % 54), 40 + ((k * 7) % 20), 6, 1, nt ? '#24548e' : '#2fa0b8', 5);
    if (!nt) b.ell(48, 14, 6, 6, '#fff0b0', 5, 0, 1); else for (let k = 0; k < 6; k++) b.rect((k * 19) % 60, (k * 11) % 30, 1, 1, 'white', 5, 0, 1);
    const spec = who === 'me' ? ME : DATE, P = st.pose;
    const arms = P === 'up' ? [[2.7, 0.3], [2.7, 0.3]] : P === 'wave' ? [[0.5, 0.6], [st.bob ? 2.9 : 2.4, 0.5]] : P === 'phone' ? [[2.2, 1.6], [2.0, 1.7]] : P === 'chat' ? [[0.7, 1.3], [st.bob ? 1.5 : 1.2, 1.2]] : P === 'pedal' ? [[0.7, 1.1], [0.7, 1.1]] : [[0.25, 0.4], [0.25, 0.4]];
    PP.draw(b, 31, 98 + (st.bob && P === 'pedal' ? 1 : 0), spec, { K: 2.9, id: 10, expr: st.expr, look: st.look, blink: st.blink, side: who === 'me' ? 1 : -1, arms });
    if (P === 'phone') { b.rect(26, 24, 9, 6, 'ink', 1, 11); b.rect(27, 25, 7, 4, '#5a6a8a', 3, 11); b.outline(11); if (st.bob) { b.ell(30, 27, 9, 9, 'white', 5, 0, 1); } }
    if (P === 'chat') { b.ell(48, 9, 10, 7, 'white', 5, 12); b.poly([[42, 13], [46, 15], [40, 19]], 'white', 5, 12); b.outline(12); b.ell(46, 9, 2, 2, '#ff5a7a', 4); b.ell(50, 9, 2, 2, '#ff5a7a', 4); b.poly([[44.2, 9.6], [51.8, 9.6], [48, 14]], '#ff5a7a', 4); }
    if (P === 'tired') { b.ell(44, 20, 1.6, 2.4, '#8ad0ff', 5, 13); b.poly([[44, 16], [42.6, 19.5], [45.4, 19.5]], '#8ad0ff', 5, 13); b.outline(13); }
    if (P === 'burst') [[8, 26], [6, 32], [54, 26], [56, 32]].forEach(([x, y]) => b.rect(x, y, 3, 1, 'white', 5, 0, 1));
    if (P === 'wet') for (let k = 0; k < 9; k++) b.rect(6 + (k * 13) % 50, ((k * 17) % 50) + (st.bob ? 2 : 0), 1, 3, '#8ad0ff', 5);
    const o = new Uint32Array(PW * PH); HD.resolve(b, null, o, { night: nt, hour: G.mood.hour, dim: 0, warmLut: 'normal' });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const cx = cv.getContext('2d'), im = cx.createImageData(PW, PH); new Uint32Array(im.data.buffer).set(o); cx.putImageData(im, 0, 0);
    PORT[key] = cv; return cv;
  }
  // what each of you is doing, for the faces at the bottom and the two small figures in the swan
  function moods(G, w) {
    const t = G.t, bob = Math.floor(t * 6) % 2, near = w.rowers && w.rowers.go && Math.abs(w.rowers.y - w.boat.y) < 30 && Math.abs(w.rowers.x - w.boat.x) < 90;
    const me = { expr: w.sadT > 0 ? 'worry' : w.joyT > 0 ? 'smile' : near ? 'fear' : 'calm', blink: (t % 3.7) < 0.12, pose: w.joyT > 0 ? 'up' : w.wetT > 0 ? 'wet' : w.mp ? 'pedal' : 'rest', look: w.mp ? 0 : 0.5, bob: w.mp || w.wetT > 0 ? bob : 0 };
    const rest = w.rest || 'look', dp = w.dp > 0.3;
    const date = { expr: w.sadT > 0 ? 'worry' : w.joyT > 0 ? 'smile' : w.burstOn ? 'angry' : !dp && rest !== 'look' && rest !== 'tired' ? 'smile' : !dp && rest === 'tired' ? 'worry' : near ? 'fear' : 'calm', blink: ((t + 1.3) % 4.1) < 0.12,
      pose: w.joyT > 0 ? 'up' : w.wetT > 0 ? 'wet' : dp ? (w.burstOn ? 'burst' : 'pedal') : rest === 'wave' ? 'wave' : rest === 'photo' ? 'phone' : rest === 'chat' ? 'chat' : rest === 'tired' ? 'tired' : 'rest',
      look: dp ? 0 : rest === 'look' ? (Math.floor(t * 0.8) % 2 ? 0.6 : -0.6) : -0.5, bob: (dp || w.wetT > 0 || rest === 'wave' || rest === 'chat' || rest === 'photo') ? bob : 0 };
    if (date.pose === 'phone') date.bob = (w.restT % 1.4) < 0.12 ? 1 : 0;      // the flash
    return { me, date };
  }

  // ---------- the swan pedalo, at any heading: a hull, two wings, a tail and the neck; the two of you inside ----------
  function ring(P, z, k, off) { const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * HD.TAU, c = Math.cos(a); pts.push(P((off || 0) + (c > 0 ? 12 : 10.5) * c * k, 6.6 * Math.sin(a) * k, z)); } return pts; }
  function lowY(pts, sx) { let m = -1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [x1, y1] = pts[i], [x2, y2] = pts[j]; if ((x1 > sx) !== (x2 > sx)) { const yy = y1 + (y2 - y1) * (sx - x1) / (x2 - x1); if (yy > m) m = yy; } } return m; }
  function drawSwan(G, w, g, b, md) {
    const bt = w.boat, x = bt.x, y = bt.y, h = bt.h, ch = Math.cos(h), sh = Math.sin(h), s = g.s, id = G.id(), nt = !!w.d.night;
    const P = (f, sd, z) => [x + (f * ch - sd * sh) * SW, y + ((f * sh + sd * ch) * FY - z) * SW], away = sh < -0.3, fx = ch >= 0 ? 1 : -1;
    // the paddle wheels churn the water at the stern, each side only while its rider pedals
    [[-1, w.mp], [1, w.dp > 0.3 ? 1 : 0]].forEach(([sd, on]) => { if (!on) return; for (let k = 0; k < 4; k++) { const q = (G.t * 6 + k * 0.25) % 1, [cx, cy] = P(-9.5 - q * 7, sd * (5.2 + q * 2.4), 0); g.ell(cx, cy, 1.4 - q * 0.7, 0.9 - q * 0.4, 'white', q < 0.5 ? 5 : 4); } });
    g.shadow(x - 3, y + 3, 12.5 * SW, 6.4 * SW);      // its shadow on the water, away from the evening sun
    const base = ring(P, 0, 1), rim = ring(P, 3, 1), inner = ring(P, 3, 0.86), well = ring(P, 3.1, 0.58, -1.6);
    g.poly(base, 'white', 2, id); g.poly(rim, 'white', (px, py) => ((g.wx(px) - x) * 0.45 - (g.wy(py) - y + 3) * 0.9 > 2.4 ? 5 : 4), id); g.poly(inner, 'white', 3, id);
    g.poly(well, '#a8b8d8', (px, py) => (g.wy(py) > y - 3.4 ? 3 : 2), id);
    const wing = (sg) => { const top = [], bot = []; for (let k = 0; k <= 10; k++) { const f = 2.5 - k * 1.38, zt = 3.6 + Math.max(0, 2 - f) * 0.44 + (k % 2 ? 0 : 0.8); top.push(P(f, sg * 5.3, zt)); bot.push(P(f, sg * 6.5, 2.4)); } return { top, pts: top.concat(bot.slice().reverse()) }; };
    const drawWing = (sg) => { const wg = wing(sg); g.poly(wg.pts, 'white', (sg * ch > 0) === (sh > 0) ? 4 : 5, id); for (let k = 1; k < 10; k += 2) { const [ax, ay] = wg.top[k]; g.line(ax, ay, ax + (wg.top[k + 1][0] - ax) * 0.4, ay + 2.2, '#c8d4ec', 3, 0.35, id); } };
    const tail = [P(-10.2, -2.6, 3), P(-13.2, -1.4, 8.6), P(-14.2, 0, 10.4), P(-13.2, 1.4, 8.6), P(-10.2, 2.6, 3)];
    const neck = () => { const pts = [[9.2, 3], [11.8, 6.6], [11.6, 10.6], [9.9, 13.8], [10.8, 17.2]].map(([f, z]) => P(f, 0, z)); for (let k = 0; k + 1 < pts.length; k++) g.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], 'white', k === 1 || k === 2 ? 4 : 5, 3.2 - k * 0.3, id);
      const [hx, hy] = P(11.3, 0, 18.6); g.ell(hx, hy, 2.7, 2.2, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.2 ? 5 : 4), id);
      if (Math.abs(ch) > 0.3) { g.poly([[hx + fx * 1.7, hy - 1.0], [hx + fx * 5.2, hy + 0.5], [hx + fx * 1.7, hy + 1.1]], '#ff8a2a', 4, id); g.rect(hx + fx * 1.4 - 0.5, hy - 1.2, 1.0, 1.4, 'ink', 1, id); g.rect(hx + fx * 0.2 - 0.35, hy - 0.9, 0.7, 0.7, 'ink', 0, id); }
      else if (!away) { g.poly([[hx - 1.1, hy + 0.5], [hx + 1.1, hy + 0.5], [hx, hy + 3.6]], '#ff8a2a', 4, id); g.rect(hx - 1.8, hy - 0.8, 0.7, 0.7, 'ink', 0, id); g.rect(hx + 1.1, hy - 0.8, 0.7, 0.7, 'ink', 0, id); }
      if (nt) { const [lx, ly] = P(10.2, 0, 8); g.ell(lx, ly, 1.2, 1.4, 'gold', 5, 0, 1); } };
    if (away) neck();
    const nearSg = ch >= 0 ? 1 : -1;      // the wing on the far side of the hull goes behind the two of you
    drawWing(-nearSg); g.poly(tail, 'white', (px, py) => (g.wx(px) - x > 0 ? 5 : 4), id);
    const seats = [{ sd: -1, spec: ME, st: md.me, on: w.mp }, { sd: 1, spec: DATE, st: md.date, on: w.dp > 0.3 }].map((r) => { const q = P(-1.8, r.sd * 3.1, 3); return Object.assign(r, { sx: q[0], sy: q[1] }); }).sort((a, c) => a.sy - c.sy);
    seats.forEach((r) => { const K = s * 0.62, hip = 6.8 / SW, q = P(-1.8, r.sd * 3.1, 3 - hip), bob = r.on ? Math.abs(Math.sin(G.t * 8 + r.sd)) * 0.7 : 0, st = r.st;
      b.clip = Math.max(1, Math.min(b.H, Math.ceil(g.Y(lowY(inner, q[0]) + 0.4))));
      const arms = st.pose === 'up' ? [[2.7, 0.3], [2.7, 0.3]] : st.pose === 'wave' ? [[0.4, 0.5], [Math.floor(G.t * 6) % 2 ? 2.9 : 2.4, 0.5]] : st.pose === 'phone' ? [[2.2, 1.6], [2.0, 1.7]] : st.pose === 'pedal' || st.pose === 'burst' ? [[0.9, 1.0], [0.9, 1.0]] : [[0.3, 0.5], [0.3, 0.5]];
      PP.draw(b, g.X(q[0]), g.Y(q[1] - bob), r.spec, { K, id: G.id(), expr: st.expr, look: st.look * 0.6, blink: st.blink, back: away && Math.abs(ch) < 0.7, side: fx, arms });
      b.clip = 0; });
    drawWing(nearSg); if (!away) neck(); b.outline(id);
    if (nt) rim.forEach(([lx, ly], k) => { if (k % 2) return; g.rect(lx - 0.45, ly - 0.45, 0.9, 0.9, k % 4 ? 'gold' : '#ff9a7a', 5, 0, 1); });      // fireworks night: a string of fairy lights round the rim
  }

  Stage.run({
    slug: 'swan-pedalo', title: 'SWAN PEDALO', lives: 3, world: { W: WW, H: WH }, scales: [1.8, KP], levels: LV,
    hint: { type: 'hold', x: 180, y: 470 }, uiColors: { edge: '#ff9a7a', text: '#fff4ec', panel: 'rgba(16, 36, 44, 0.88)', dim: '#4a6a6a' },
    camera: (G, w) => { const b = w.boat || { x: 150, y: 300, h: 0 }; return { x: b.x + Math.cos(b.h) * 14, y: b.y + Math.sin(b.h) * 14 - 4, k: KP }; }, establish: () => ({ x: 150, y: 250, k: 1.8 }),
    setup(G) { return { boat: null, wake: [], joyT: 0, sadT: 0, wetT: 0, ducks: [], rowers: null, fount: { t: 0, on: false }, fw: [], paddleT: 0, dp: 0, mp: 0, dState: 0, dT: 0, rest: 'look', restT: 0, notes: [] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.boat = { x: 150, y: 430, h: -Math.PI / 2, v: 0, om: 0, bumpT: 0 }; w.next = 0; w.wake = []; w.notes = [];
      w.dState = n === 1 ? 1 : 0; w.dT = n === 1 ? d.rhythm[0] : 1.0; w.rest = 'wave'; w.restT = 0; w.dp = 0;      // after the first evening, Rosa starts by waving to someone on the bank
      w.ducks = d.ducks ? [0, 1, 2, 3, 4].map((i) => ({ i, t: -i * 0.5 })) : []; w.rowers = d.rowers ? { t: 3, x: -30, y: 250, dir: 1 } : null; w.fount = { t: 2, on: false, hit: false }; w.fw = [];
      if (d.night) { const h = HD.hourKeys(d.hour, 'night'); h.cold = h.cold.slice(0, 4).concat([0.22]); G.mood.night = 1; G.mood.hour = h; G.mood.dim = -1; G.mood.warmLut = 'normal'; } else { G.mood.night = 0; G.mood.hour = HD.hourKeys(d.hour, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; }
      G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the park lake, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], nt = !!d.night, W0 = b.W, H0 = b.H, R = b.R, Sh = b.S;
      const rDeep = HD.RI[nt ? '#24508f' : '#2a8ec0'], rMid = HD.RI[nt ? '#285a98' : '#2fa2c2'], rShal = HD.RI[nt ? '#2e6a98' : '#46bcae'], rGlint = HD.RI[nt ? '#ffe6a0' : '#ffe08a'];
      const rKerb = HD.RI[nt ? '#b8aca0' : '#e2cc9e'], rPath = HD.RI[nt ? '#a8907a' : '#d6b27c'], rGrass = HD.RI[nt ? '#3e8a52' : '#62b04a'], rGrass2 = HD.RI[nt ? '#347a48' : '#53a044'], rBed = HD.RI['#ff7aa0'];
      const WATER = new Set([rDeep, rMid, rShal, rGlint]);
      // the same picture as a pixel-by-pixel test of each formula, worked out faster: per column and per row what can be, the noise from a table, the ripples per cell
      const TB = new Float32Array(4096); for (let k = 0; k < 4096; k++) TB[k] = hsh(k & 63, k >> 6);
      const vt = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), i0 = (yi & 63) << 6, i1 = ((yi + 1) & 63) << 6, a0 = TB[i0 + (xi & 63)], b0 = TB[i0 + ((xi + 1) & 63)], c0 = TB[i1 + (xi & 63)], d0 = TB[i1 + ((xi + 1) & 63)]; return a0 + (b0 - a0) * u + (c0 - a0) * v + (a0 - b0 - c0 + d0) * u * v; };
      const XC = new Float64Array(W0), RYC = new Float64Array(W0); for (let px = 0; px < W0; px++) { XC[px] = (px + 0.5) / s; RYC[px] = 214 + Math.sin(XC[px] / 26) * 4; }
      const NCX = Math.ceil(WW / 9) + 1, NCY = Math.ceil(WH / 5) + 1, CQ = new Float32Array(NCX * NCY), COX = new Float32Array(NCX * NCY), COY = new Float32Array(NCX * NCY), CL = new Float32Array(NCX * NCY);
      for (let cy = 0; cy < NCY; cy++) for (let cx = 0; cx < NCX; cx++) { const k = cy * NCX + cx; CQ[k] = hsh(cx, cy); COX[k] = cx * 9 + hsh(cy, cx) * 5; COY[k] = cy * 5 + hsh(cx + 7, cy) * 3.4; CL[k] = hsh(cx, cy + 3); }
      const base = nt ? 0.035 : 0.05, more = nt ? 0.12 : 0.26, EM = b.EM, IDA = b.ID, i3 = 1 / ISL[2], j3 = 1 / ISL[3];
      for (let py = 0; py < H0; py++) { const y = (py + 0.5) / s, rx = 134 + Math.sin(y / 30) * 4, ay = Math.abs(y - 230), iy = (y - ISL[1]) * j3, iy2 = iy * iy, cy = Math.floor(y / 5), sunY = (210 - y) / 180, cl2y = y / 11, cl1y = y / 30;
        for (let px = 0, i = py * W0; px < W0; px++, i++) { const x = XC[px], ax = Math.abs(x - 150) / rx, ayn = ay / RYC[px], a3 = ax * ax * ax, b3 = ayn * ayn * ayn, ga = 4 * a3 / rx, gb = 4 * b3 / RYC[px], gr = Math.sqrt(ga * ga + gb * gb), dB = gr < 1e-4 ? 999 : (1 - a3 * ax - b3 * ayn) / gr, ix = (x - ISL[0]) * i3, dI = (Math.sqrt(ix * ix + iy2) - 1) * ISL[3]; let r, v;
        if (dB > 0 && dI > 0) { const dw = dB < dI ? dB : dI; r = dw < 9 ? rShal : dw < 22 ? rMid : rDeep; v = dw < 3 ? 4 : 3;
          // ripples: short light strokes, more and golden where the low sun lies on the water (the upper right)
          let sun = (x - 140) / 110 + sunY; sun = sun < 0 ? 0 : sun > 1 ? 1 : sun; const k = cy * NCX + Math.floor(x / 9), hq = CQ[k];
          if (!nt && dw > 20 && vt(x / 42, cl1y) * 0.72 + vt(x / 15 + 9, cl2y) * 0.28 > 0.66) v = 4;      // the reflection of a cloud
          if (hq < base + sun * more) { const ox = COX[k], oy = COY[k], len = 2 + CL[k] * (3 + sun * 3); if (x >= ox && x < ox + len && y >= oy && y < oy + 0.75) { if (sun > 0.45 && hq < base + sun * more * 0.6) { r = rGlint; v = hq < base + 0.03 ? 5 : 4; } else v = v < 5 ? v + 1 : 5; } else if (x >= ox + 0.6 && x < ox + len + 0.6 && y >= oy + 0.75 && y < oy + 1.3) v = v > 0 ? v - 1 : 0; } }
        else if (dB > 0) { r = rGrass; v = 3; }
        else { const o = -dB; if (o < 2.4) { r = rKerb; v = o < 0.6 ? 2 : o > 1.9 ? 3 : 4; } else if (o < 9.5) { r = rPath; v = hsh(Math.floor(x * 1.3), Math.floor(y * 1.3)) < 0.06 ? 4 : hsh(Math.floor(x * 1.1) + 5, Math.floor(y * 1.1)) < 0.05 ? 2 : 3; if (o > 9) v = 2; }
          else { const c = hsh(Math.floor(x / 3.4), Math.floor(y / 2.6)); r = c < 0.5 ? rGrass : rGrass2; v = c < 0.06 ? 4 : 3; } }
        R[i] = r; Sh[i] = v; EM[i] = 0; IDA[i] = 0; } }
      // shade on the water under the willows and the chestnuts, cast down and to the left by the low sun
      const shadeWater = (cx, cy, rx, ry) => { const x0 = Math.max(0, Math.floor((cx - rx) * s)), x1 = Math.min(W0 - 1, Math.ceil((cx + rx) * s)), y0 = Math.max(0, Math.floor((cy - ry) * s)), y1 = Math.min(H0 - 1, Math.ceil((cy + ry) * s));
        for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const nx = ((px + 0.5) / s - cx) / rx, ny = ((py + 0.5) / s - cy) / ry; if (nx * nx + ny * ny > 1) continue; const i = py * W0 + px; if (WATER.has(R[i])) { R[i] = R[i] === rGlint ? rMid : R[i]; Sh[i] = Math.max(1, Sh[i] - 1); } } };
      if (nt) LAMPS.forEach(([lx, ly]) => { for (let k = 0; k < 10; k++) { const yy = ly + 2 + k * 2.3, ww = 2.6 - k * 0.2, xx = lx + Math.sin(k * 2.1) * 0.8 - ww / 2; for (let py = Math.floor(yy * s); py < Math.ceil((yy + 0.6) * s); py++) for (let px = Math.floor(xx * s); px < Math.ceil((xx + ww) * s); px++) { if (px < 0 || py < 0 || px >= W0 || py >= H0) continue; const i = py * W0 + px; if (!WATER.has(R[i])) continue; R[i] = rGlint; Sh[i] = k < 4 ? 5 : 4; b.EM[i] = 1; } } });
      TREES.forEach((t) => shadeWater(t.x - 9, t.y + 8, t.r * 1.15, t.r * 0.8)); shadeWater(ISL[0] - 8, ISL[1] + 9, ISL[2], ISL[3] * 0.85);
      // lily pads in clumps along the quiet edges, with pink and white flowers; none on the buoys, the fountain or the way out of the boathouse
      const keep = (x, y) => d.buoys.every(([bx, by]) => Math.hypot(x - bx, y - by) > 12) && Math.hypot(x - FOUNT[0], y - FOUNT[1]) > (d.fountain ? 34 : 0) && !(Math.abs(x - 150) < 22 && y > 390);
      for (let c = 0; c < 22; c++) { const a = hsh(c, 99) * HD.TAU, ca = Math.cos(a), sa = Math.sin(a), k = 0.84 + hsh(c, 7) * 0.1, cx = 150 + 134 * Math.sign(ca) * Math.sqrt(Math.abs(ca)) * k, cy = 230 + 214 * Math.sign(sa) * Math.sqrt(Math.abs(sa)) * k;
        for (let p = 0; p < 5; p++) { const x = cx + (hsh(c, p) - 0.5) * 16, y = cy + (hsh(p, c) - 0.5) * 10, r = 2.4 + hsh(c + p, 3) * 1.6; if (bankD(x, y) < 3 || islD(x, y) < 3 || !keep(x, y)) continue; const notch = hsh(p, c + 1) * HD.TAU;
          g.ell(x, y + 0.5, r, r * 0.72, nt ? '#2a6a8a' : '#2a8aa8', 2); g.ell(x, y, r, r * 0.72, nt ? '#3a8a4a' : '#56a83e', (px, py, nx, ny) => { const an = Math.atan2(ny, nx), dd = Math.abs(((an - notch + 9.42) % 6.283) - 3.14); return dd > 2.9 && nx * nx + ny * ny > 0.08 ? -9 : nx * 0.5 - ny * 0.8 > 0.35 ? 4 : nx * 0.5 - ny * 0.8 < -0.5 ? 2 : 3; });
          if (hsh(c, p + 9) < 0.35) { const fc = hsh(p, 3) < 0.6 ? '#ff9ac8' : 'white'; g.ell(x - 0.4, y - 0.8, 1.2, 0.9, fc, 4); g.ell(x - 0.4, y - 1.2, 0.6, 0.5, fc, 5); g.rect(x - 0.6, y - 1.0, 0.5, 0.5, 'gold', 5); } } }
      // the island: a stone edge, lawn and two small trees behind where the bandstand will stand
      g.ell(ISL[0], ISL[1] + 0.5, ISL[2], ISL[3], rKerb, 2); g.ell(ISL[0], ISL[1] - 1, ISL[2] - 0.6, ISL[3] - 0.8, rKerb, (px, py, nx, ny) => (ny < 0 ? 4 : 3));
      g.ell(ISL[0], ISL[1] - 1.6, ISL[2] - 2.2, ISL[3] - 2.4, rGrass, (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.45 ? 4 : nx * 0.5 - ny * 0.7 < -0.6 ? 2 : 3));
      [[133, 183, 6], [168, 182, 7], [124, 196, 5]].forEach(([x, y, r]) => { g.shadow(x - 3, y + 4, r, r * 0.45); g.rect(x - 0.7, y, 1.4, 4, 'wood', 2); g.ell(x, y - 1, r, r * 0.85, nt ? '#3a7a3a' : '#4a9a3a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.75 > 0.35 ? 4 : nx * 0.5 - ny * 0.75 < -0.5 ? 2 : 3)); });
      // the boathouse and its jetty, a pedalo of another colour tied up beside it
      g.rect(JET[0], JET[1], JET[2] - JET[0] - 14, JET[3] - JET[1] + 6, 'wood', (px, py) => (Math.floor(g.wy(py) / 2.4) % 2 ? 3 : 4)); for (let k = 0; k < 3; k++) g.rect(JET[0] + 0.5 + k * 10, JET[1] - 0.5, 1.6, 2, 'wood', 1);
      g.ell(190, 436, 9, 5, '#ff9ab8', (px, py, nx, ny) => (ny < -0.2 ? 5 : 4)); g.ell(190, 434.6, 6, 3, '#d87a98', 3); g.line(197, 435, 199, 428, '#ff9ab8', 4, 1.6); g.ell(199.5, 427, 1.6, 1.3, '#ff9ab8', 5); g.rect(200.6, 426.8, 1.6, 0.8, '#ff8a2a', 4);
      g.rect(112, 447, 76, 13, nt ? '#c8b8a0' : '#f0e2c8', (px, py) => (g.wx(px) > 160 ? 3 : 4)); for (let k = 0; k < 8; k++) g.rect(112 + k * 9.5, 444, 9.5, 4, k % 2 ? 'white' : '#e84a3a', (px, py) => (g.wy(py) > 446.5 ? 3 : 4)); g.rect(112, 448, 76, 0.8, 'ink', 2);
      HD.btext(b, 'BOATS', g.X(150), g.Y(451.5), 'white', 5, 'c');
      // the path round the lake: benches with people watching the water, lamp posts, flower beds; trees last, nearest the water in front
      if (nt) LAMPS.forEach(([x, y], k) => { const [x2, y2] = LAMPS[(k + 1) % LAMPS.length]; if (Math.hypot(x2 - x, y2 - y) > 70) return; for (let q = 1; q < 8; q++) { const u = q / 8, lx = x + (x2 - x) * u, ly = y + (y2 - y) * u - 11 + Math.sin(u * Math.PI) * 4, c = ['#ff5a3a', '#ffb02a', '#ff7aa0', '#ffd84a'][(q + k) % 4];      // paper lanterns strung between the lamp posts, their light on the water
        g.rect(lx - 0.3, ly - 1.8, 0.6, 1, 'ink', 1); g.ell(lx, ly, 1.3, 1.6, c, 5, 0, 1); g.rect(lx - 0.4, ly + 1.4, 0.8, 0.5, 'ink', 1);
        for (let r = 0; r < 4; r++) { const ry = y + (y2 - y) * u + 4 + r * 2.2; if (bankD(lx, ry) > 0.5) g.rect(lx - 0.8 + r * 0.15, ry, 1.6 - r * 0.3, 0.6, c, r < 2 ? 5 : 4, 0, 1); } } });
      LAMPS.forEach(([x, y]) => { g.rect(x - 0.5, y - 9, 1, 9, 'ink', 2); g.rect(x - 1.4, y - 11.4, 2.8, 2.6, nt ? 'gold' : '#3a3a4a', nt ? 5 : 3, 0, nt ? 1 : 0); g.rect(x - 1.8, y - 12, 3.6, 0.8, 'ink', 2); });
      [[44, 14, 0], [112, 8, 1], [196, 8, 2], [254, 14, 3]].forEach(([x, y, k]) => { g.rect(x - 6, y - 4, 12, 1.4, 'wood', 4); g.rect(x - 6, y - 1.8, 12, 1.2, 'wood', 3); g.rect(x - 5, y - 0.6, 1, 2, 'ink', 2); g.rect(x + 4, y - 0.6, 1, 2, 'ink', 2);
        PP.draw(b, g.X(x - 2.4), g.Y(y + 1.4), FOLK[k], { K: s * 0.42, id: 0, expr: 'smile', look: 0.3, side: 1, arms: [[0.4, 1.2], [0.4, 1.2]] }); PP.draw(b, g.X(x + 2.6), g.Y(y + 1.4), FOLK[(k + 2) % 4], { K: s * 0.42, id: 0, expr: 'calm', look: -0.3, side: -1, arms: [[0.4, 1.2], [0.4, 1.2]] }); });
      [[20, 120], [282, 330], [24, 380], [278, 90]].forEach(([x, y], k) => PP.draw(b, g.X(x), g.Y(y), FOLK[(k + 1) % 4], { K: s * 0.42, id: 0, expr: 'smile', look: x < 150 ? 0.6 : -0.6, side: x < 150 ? 1 : -1, walk: k * 1.3 }));
      [[30, 444], [270, 448], [12, 24], [288, 30]].forEach(([x, y]) => { g.ell(x, y, 9, 4.5, rGrass2, 2); for (let k = 0; k < 9; k++) g.ell(x - 7 + hsh(k, x) * 14, y - 2.6 + hsh(x, k) * 5, 1.2, 1, k % 3 ? rBed : '#ffd84a', 4); });
      TREES.slice().sort((a, c) => a.y - c.y).forEach((t) => { const { x, y, r } = t; g.shadow(x - 5, y + 5, r * 0.9, r * 0.4);
        if (t.willow) { g.rect(x - 1, y - 2, 2, 6, 'wood', 2); g.ell(x, y - 4, r, r * 0.78, nt ? '#4a8a4a' : '#86c45a', (px, py, nx, ny) => (nx * 0.55 - ny * 0.7 > 0.35 ? 4 : nx * 0.55 - ny * 0.7 < -0.45 ? 2 : 3));
          for (let k = -5; k <= 5; k++) { const sx = x + k * r * 0.17, len = 7 + hsh(k + 9, Math.round(x)) * 6; g.line(sx, y - 4 + Math.abs(k) * 0.5, sx + 0.6, y - 1 + len, nt ? '#4a8a4a' : (k > 1 ? '#a8dc6a' : '#78b850'), k > 1 ? 4 : 3, 0.55); } }
        else { g.rect(x - 1.2, y - 3, 2.4, 7, 'wood', 2); [[0, -6, 1], [-r * 0.45, -4, 0.75], [r * 0.45, -5, 0.8], [0, -9, 0.7]].forEach(([ox, oy, k]) => g.ell(x + ox, y + oy, r * k, r * k * 0.82, nt ? '#3a7a3a' : '#4a9a3a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.75 > 0.3 ? 4 : nx * 0.5 - ny * 0.75 < -0.55 ? 2 : 3))); } });
      if (d.fountain) { g.ell(FOUNT[0], FOUNT[1] + 1, 10, 6.8, rKerb, 2); g.ell(FOUNT[0], FOUNT[1], 10, 6.8, rKerb, 4); g.ell(FOUNT[0], FOUNT[1] + 0.4, 8, 5.2, rMid, (px, py, nx, ny) => (ny < -0.3 ? 2 : 3)); g.rect(FOUNT[0] - 1.2, FOUNT[1] - 6, 2.4, 6, rKerb, 3); g.ell(FOUNT[0], FOUNT[1] - 6.4, 3.4, 1.6, rKerb, 4); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, bt = w.boat; w.joyT -= dt; w.sadT -= dt; w.wetT -= dt; bt.bumpT -= dt; w.restT += dt;
      if (G.punch) return;
      // Rosa's rhythm: pedalling, then a rest (looking round, chatting, a photo, getting tired); a burst at the end of some spells
      w.dT -= dt; if (w.dT <= 0) { w.dState = w.dState ? 0 : 1; const [on, off] = d.rhythm;
        if (w.dState) { w.dT = on * G.rnd(0.8, 1.25); if (d.tired) w.dT *= Math.max(0.6, 1 - G.rt / 100); }
        else { const chat = d.chat && G.rand() < 0.3, photo = d.photo && G.rand() < 0.3; w.dT = off * G.rnd(0.8, 1.3) * (chat ? 1.5 : 1) * (photo ? 1.5 : 1); w.rest = photo ? 'photo' : chat ? 'chat' : d.tired && G.rt > 12 ? 'tired' : 'look'; w.restT = 0; } }
      w.burstOn = !!(d.burst && w.dState && w.dT < 0.4); const target = w.dState ? (w.burstOn ? 1.4 : 1) : 0; w.dp += (target - w.dp) * Math.min(1, dt * 6);
      if (!w.dState && w.rest === 'photo' && (w.restT % 1.4) < dt) G.sfx('snap');
      const me = I.down ? 1 : 0; w.mp = me; if (me || w.dp > 0.3) { w.paddleT -= dt; if (w.paddleT <= 0) { G.sfx('paddle'); w.paddleT = 0.3; } }
      // two paddle wheels: their sum drives the swan forward, their difference turns it (your side alone turns it away from you)
      bt.v += (me + w.dp) * TH * dt; bt.om += (me - w.dp) * TQ * dt; bt.v *= Math.pow(VD, dt); bt.om *= Math.pow(OD, dt); bt.h += bt.om * dt;
      const push = () => { const gx = shoreD(bt.x + 1.5, bt.y) - shoreD(bt.x - 1.5, bt.y), gy = shoreD(bt.x, bt.y + 1.5) - shoreD(bt.x, bt.y - 1.5), gl = Math.hypot(gx, gy) || 1; bt.x += gx / gl * 1.2; bt.y += gy / gl * 1.2; };
      const nx = bt.x + Math.cos(bt.h) * bt.v * dt, ny = bt.y + Math.sin(bt.h) * bt.v * dt;
      if (hullOK(nx, ny, bt.h)) { bt.x = nx; bt.y = ny; } else { bt.v *= -0.3; bt.om *= 0.5; push(); if (bt.bumpT <= 0) { G.sfx('bump'); bt.bumpT = 0.8; w.sadT = 0.8; G.float('BUMP!', bt.x, bt.y - 22, 'white'); G.shake(2); } }
      for (let k = 0; k < 3 && !hullOK(bt.x, bt.y, bt.h); k++) push();
      if (bt.v > 3 && G.rand() < 0.7) w.wake.push({ x: bt.x - Math.cos(bt.h) * 10 * SW, y: bt.y - Math.sin(bt.h) * 10 * SW * FY, h: bt.h, t: 0, v: bt.v }); w.wake.forEach((p) => (p.t += dt)); w.wake = w.wake.filter((p) => p.t < 1.6);
      // the buoys, in order
      goal = d.buoys[w.next]; if (goal && Math.hypot(bt.x - goal[0], bt.y - goal[1]) < CATCH) { w.next++; w.joyT = 1.2; G.add(30 * G.level, goal[0], goal[1] - 12); G.sfx('buoy'); G.float(w.next < d.goal ? 'BUOY ' + w.next + '!' : 'MADE IT!', goal[0], goal[1] - 22, 'gold'); G.burst(goal[0], goal[1] - 4, 10, ['white', '#ff5a3a', 'gold'], 30, 40, 1); G.gain(1); }
      // the ducklings follow their mother round a loop; run into them and Rosa is not impressed
      w.ducks.forEach((dk) => { dk.t += dt; const a = dk.t * 0.22, x = 150 + Math.cos(a) * 80, y = 300 + Math.sin(a * 2) * 40; dk.vx = -Math.sin(a) * 80; dk.vy = Math.cos(a * 2) * 80; dk.x = x; dk.y = y; if (Math.hypot(bt.x - x, bt.y - y) < 7 && !dk.hitT) { dk.hitT = 2; G.sfx('quack'); w.sadT = 1.4; G.hurt('THE DUCKLINGS!', x, y); } if (dk.hitT) dk.hitT = Math.max(0, dk.hitT - dt); });
      // the fountain bubbles, then sprays
      if (d.fountain) { const f = w.fount; f.t -= dt; if (f.t <= 0) { f.on = !f.on; f.t = f.on ? 1.6 : 2.9; f.hit = false; if (f.on) G.sfx('spray'); } if (!f.on && f.t < 1 && f.t + dt >= 1) G.sfx('bubble');
        if (f.on && !f.hit && Math.hypot(bt.x - FOUNT[0], bt.y - FOUNT[1]) < SPRAY) { f.hit = true; w.sadT = 1.6; w.wetT = 2; G.hurt('SOAKED!', bt.x, bt.y); } }
      // the rowing eight crosses the lake at speed, the cox calling the stroke
      if (w.rowers) { const r = w.rowers; r.t -= dt; if (r.t <= 0 && !r.go) { r.go = true; r.dir = G.rand() < 0.5 ? 1 : -1; r.x = r.dir > 0 ? -40 : WW + 40; r.y = G.pick(w.d.lanes); r.warn = 1.2; }
        if (r.go) { if (r.warn > 0) r.warn -= dt; else { r.x += r.dir * 60 * dt; r.ph = (r.ph || 0) + dt; if ((r.ph % 0.55) < dt && Math.abs(r.x - bt.x) < 160) G.sfx('stroke', 0.5); }
          if (Math.abs(bt.x - r.x) < 22 && Math.abs(bt.y - r.y) < 5 && r.warn <= 0 && !r.hit) { r.hit = true; w.sadT = 1.6; G.sfx('bump'); G.hurt('CRASH!', bt.x, bt.y); } if (r.x < -60 || r.x > WW + 60) { r.go = false; r.hit = false; r.t = G.rnd(4, 7); } } }
      if (d.night && G.rand() < dt * (w.next >= d.goal - 1 ? 1.8 : w.next >= d.goal - 2 ? 1.0 : 0.55)) { w.fw.push({ x: bt.x + G.rnd(-60, 60), y: bt.y - G.rnd(40, 110), t: 0, c: G.pick(['#ff5a5a', '#ffd02a', '#5ad0ff', '#c86aff', '#7aff8a', '#ff9a3a']), n: 22 + Math.floor(G.rand() * 12) }); G.sfx('bang', 0.5); }
      w.fw.forEach((f) => (f.t += dt)); w.fw = w.fw.filter((f) => f.t < 1.8);
      if (G.rand() < dt * 0.7) w.notes.push({ x: ISL[0] + G.rnd(-8, 8), y: ISL[1] - 14, t: 0 }); w.notes.forEach((q) => (q.t += dt)); w.notes = w.notes.filter((q) => q.t < 2.4);
    },
    idle(G, w, dt) { w.wake.forEach((p) => (p.t += dt)); w.wake = w.wake.filter((p) => p.t < 1.6); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d, bt = w.boat, nt = !!d.night, x0 = g.wx(0) - 30, x1 = g.wx(b.W) + 30, y0 = g.wy(0) - 40, y1 = g.wy(b.H) + 40, vis = (x, y) => x > x0 && x < x1 && y > y0 && y < y1, md = moods(G, w);
      // the low sun glitters on the water (the upper right of the lake)
      for (let cy = Math.floor(y0 / 14); cy <= Math.floor(y1 / 14); cy++) for (let cx = Math.floor(x0 / 14); cx <= Math.floor(x1 / 14); cx++) { const hq = hsh(cx + 31, cy + 17), x = cx * 14 + hq * 12, y = cy * 14 + hsh(cy, cx + 3) * 12, sun = Math.max(0, Math.min(1, (x - 140) / 110 + (210 - y) / 180)); if (hq > 0.2 + sun * 0.6 || shoreD(x, y) < 3) continue; const ph = (G.t * 0.9 + hq * 7) % 1; if (ph > 0.18) continue; const k = ph < 0.09 ? 1 : 0.5;
        g.rect(x - 1.2 * k, y, 2.4 * k + 0.4, 0.5, nt ? 'white' : '#ffe08a', 5, 0, 1); g.rect(x, y - 1.0 * k, 0.5, 2.0 * k + 0.4, nt ? 'white' : '#ffe08a', 5, 0, 1); }
      // the wake: foam spreading out in a V behind the swan
      w.wake.forEach((p) => { if (!vis(p.x, p.y)) return; const k = p.t / 1.6, sp = 1.6 + p.t * 7, c = Math.cos(p.h), sn = Math.sin(p.h); [-1, 1].forEach((sg) => g.ell(p.x - sn * sp * sg, p.y + c * sp * sg * FY, 1.4 - k * 0.8, 0.7, 'white', k < 0.4 ? 5 : 4)); if (p.t < 0.5) g.ell(p.x, p.y, 2.4 - p.t * 3, 1, 'white', 5); });
      const items = [];      // everything that stands up out of the water, drawn back to front
      // the fountain: it bubbles (the warning), then a tall jet and a ring of falling spray
      if (d.fountain && vis(FOUNT[0], FOUNT[1])) { const f = w.fount; items.push([FOUNT[1], () => {
        if (!f.on && f.t < 1) { for (let k = 0; k < 6; k++) g.ell(FOUNT[0] + Math.sin(G.t * 9 + k * 2) * 4, FOUNT[1] + Math.cos(G.t * 7 + k) * 2.4, 0.9, 0.8, 'white', 5); for (let k = 0; k < 28; k++) { if (k % 2) continue; const a = k / 28 * HD.TAU; g.rect(FOUNT[0] + Math.cos(a) * SPRAY - 0.5, FOUNT[1] + Math.sin(a) * SPRAY * FY - 0.3, 1.0, 0.6, Math.floor(G.t * 6) % 2 ? 'white' : '#ff9a7a', 5, 0, 1); } g.rect(FOUNT[0] - 0.6, FOUNT[1] - 6.4 - (1 - f.t) * 6, 1.2, (1 - f.t) * 6, '#e0f4ff', 5); }
        if (f.on) { const up = Math.min(1, (1.6 - f.t) * 4) * Math.min(1, f.t * 3); g.rect(FOUNT[0] - 1.6, FOUNT[1] - 6 - 30 * up, 3.2, 30 * up, '#e0f4ff', (px, py) => (g.wx(px) > FOUNT[0] ? 5 : 4)); g.ell(FOUNT[0], FOUNT[1] - 6 - 30 * up, 4, 2.6, 'white', 5);
          for (let k = 0; k < 40; k++) { const a = k / 40 * HD.TAU + G.t * 0.6, q = (G.t * 1.6 + (k % 5) * 0.2) % 1, rr = SPRAY * (0.35 + q * 0.65), z = (1 - (2 * q - 1) * (2 * q - 1)) * 22 * up; g.rect(FOUNT[0] + Math.cos(a) * rr, FOUNT[1] + Math.sin(a) * rr * FY - z, 0.8, 1.3, '#d8f0ff', 5); }
          for (let k = 0; k < 24; k++) { const a = k / 24 * HD.TAU; g.ell(FOUNT[0] + Math.cos(a) * SPRAY, FOUNT[1] + Math.sin(a) * SPRAY * FY, 1.4, 0.7, 'white', 5); } } }]); }
      // the bandstand on the island, its band playing
      if (vis(ISL[0], ISL[1])) items.push([ISL[1] - 2, () => { const cx = ISL[0], cy = ISL[1] - 5, col = (a, back) => { const x = cx + Math.cos(a) * 11, y = cy + Math.sin(a) * 4.4; if ((Math.sin(a) < 0) !== back) return; g.rect(x - 0.7, y - 12, 1.4, 12, 'white', Math.cos(a) > 0 ? 5 : 4); };
        g.ell(cx, cy + 1.2, 13.5, 6, '#c8bca8', 2); g.ell(cx, cy, 13.5, 5.6, '#e8dcc8', (px, py, nx, ny) => (nx * 0.5 - ny * 0.8 > 0.4 ? 5 : 4)); for (let k = 0; k < 8; k++) col(k / 8 * HD.TAU + 0.2, true);
        [[-5, 0], [0, 1.5], [5, 0]].forEach(([ox, oy], k) => PP.draw(b, g.X(cx + ox), g.Y(cy + oy + 1.2), BAND, { K: s * 0.38, id: G.id(), expr: 'calm', look: ox * 0.1, side: ox < 0 ? 1 : -1, arms: [[1.2 + (Math.floor(G.t * 4 + k) % 2) * 0.3, 1.4], [1.2, 1.4]] }));
        g.ell(cx + 5.6, cy - 3, 1.8, 1.8, 'gold', 5); for (let k = 0; k < 8; k++) col(k / 8 * HD.TAU + 0.2, false);
        const roof = []; for (let k = 0; k < 8; k++) { const a = k / 8 * HD.TAU + 0.2; roof.push([cx + Math.cos(a) * 15, cy - 12 + Math.sin(a) * 5.6]); } g.poly(roof, 'white', 4); g.poly([[cx - 15, cy - 12], [cx + 15, cy - 12], [cx + 2, cy - 23], [cx - 2, cy - 23]], '#2a6a4a', (px) => (g.wx(px) > cx + 1 ? 4 : 3)); g.poly(roof.filter((p) => p[1] >= cy - 12), '#2a6a4a', 3);
        g.rect(cx - 15, cy - 12.6, 30, 1.2, 'white', 5); g.rect(cx - 0.8, cy - 26, 1.6, 3.4, 'gold', 4); g.ell(cx, cy - 26.4, 1.2, 1.2, 'gold', 5);
        if (nt) { for (let k = 0; k < 11; k++) { const bx = cx - 15 + k * 3; g.rect(bx - 0.6, cy - 11.8, 1.2, 1.2, k % 2 ? 'gold' : '#ff9a5a', 5, 0, 1); } for (let k = 1; k < 5; k++) [-1, 1].forEach((sd) => g.rect(cx + sd * (2 + k * 2.6) - 0.5, cy - 23 + k * 2.6, 1, 1, 'gold', 5, 0, 1)); }
        w.notes.forEach((q) => { const yy = q.y - 12 - q.t * 8, xx = q.x + Math.sin(q.t * 3) * 3; g.rect(xx, yy, 0.8, 3, 'ink', 1); g.ell(xx - 0.6, yy + 3, 1.1, 0.8, 'ink', 1); g.rect(xx, yy, 1.8, 0.7, 'ink', 1); }); }]);
      // the buoys: red and white, a numbered flag; the next one has a gold ring where it counts and glows at night
      d.buoys.forEach(([x, y], i) => { if (i < w.next || !vis(x, y)) return; items.push([y, () => { const nxt = i === w.next, bob = Math.sin(G.t * 3 + i) * 0.5, id = G.id();
        if (nxt) { for (let k = 0; k < 36; k++) { const a = k / 36 * HD.TAU + G.t * 0.5; if (k % 3 === 2) continue; g.rect(x + Math.cos(a) * CATCH - 0.4, y + Math.sin(a) * CATCH * FY - 0.3, 0.9, 0.6, 'gold', 5, 0, 1); } }
        g.ell(x, y + 1.4, 4, 1.6, 'white', 4); g.ell(x, y - bob, 3.2, 3.2, '#ff4a32', (px, py, nx, ny) => (Math.abs(ny + 0.1) < 0.28 ? (nx > 0.2 ? 5 : 4) : nx * 0.5 - ny * 0.7 > 0.3 ? 4 : nx * 0.5 - ny * 0.7 < -0.5 ? 2 : 3), id);
        g.rect(x - 0.4, y - 11 - bob, 0.8, 8, 'ink', 2, id); g.poly([[x + 0.4, y - 11 - bob], [x + 8, y - 9 - bob], [x + 0.4, y - 6.4 - bob]], nxt ? 'gold' : 'white', 4, id); b.outline(id);
        HD.btext(b, String(i + 1), g.X(x + 3.4), g.Y(y - 10.6 - bob), nxt ? '#c8302a' : '#4a5a6a', 2, 'c'); }]); });
      // ducks: a mother and her line of ducklings, each with a small wake
      w.ducks.forEach((dk) => { if (dk.x === undefined || !vis(dk.x, dk.y)) return; items.push([dk.y, () => { const big = dk.i === 0, r = big ? 2.8 : 1.6, f = dk.vx >= 0 ? 1 : -1, id = G.id(), hit = dk.hitT > 0;
        g.ell(dk.x - f * r * 1.4, dk.y + 0.6, r * 1.6, r * 0.5, 'white', 4); g.ell(dk.x, dk.y, r * 1.4, r, big ? '#9a7450' : '#ffd84a', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); g.poly([[dk.x - f * r * 1.2, dk.y - r * 0.2], [dk.x - f * r * 2.2, dk.y - r * 0.9], [dk.x - f * r * 1.2, dk.y + r * 0.3]], big ? '#9a7450' : '#ffd84a', 3, id);
        g.ell(dk.x + f * r * 0.9, dk.y - r * (hit ? 1.6 : 1.1), r * 0.62, r * 0.6, big ? '#7a5a3a' : '#ffe06a', 4, id); g.rect(dk.x + f * r * 1.4 - (f < 0 ? r * 0.7 : 0), dk.y - r * (hit ? 1.6 : 1.1), r * 0.7, r * 0.3, '#ff8a2a', 4, id); g.rect(dk.x + f * r * 1.0, dk.y - r * (hit ? 1.8 : 1.3), 0.6, 0.6, 'ink', 0, id); b.outline(id);
        if (hit) { g.rect(dk.x - 0.4, dk.y - r * 3.6, 0.8, 1.8, '#ff4a32', 5, 0, 1); g.rect(dk.x - 0.4, dk.y - r * 3.6 + 2.2, 0.8, 0.8, '#ff4a32', 5, 0, 1); } }]); });
      // the rowing eight: a long thin shell, eight rowers in club blue pulling together, the cox in the stern
      if (w.rowers && w.rowers.go && vis(w.rowers.x, w.rowers.y)) { const r = w.rowers; items.push([r.y, () => { const f = r.dir, id = G.id(), ph = (r.ph || 0) / 0.55 * HD.TAU, sw = Math.sin(ph);
        for (let k = 0; k < 6; k++) g.ell(r.x - f * (30 + k * 7), r.y + 0.4, 3 + k, 0.8, 'white', k < 2 ? 5 : 4);
        g.ell(r.x, r.y, 28, 2.2, '#efe6d2', (px, py, nx, ny) => (ny < -0.1 ? 5 : 4), id); g.ell(r.x - f * 2, r.y - 0.3, 22, 0.9, '#8a6a4a', 2, id); g.poly([[r.x + f * 28, r.y], [r.x + f * 31, r.y - 0.4], [r.x + f * 28, r.y - 1.2]], '#efe6d2', 5, id);
        for (let k = 0; k < 8; k++) { const ox = r.x + f * (18 - k * 5), lean = sw * 1.4 * f; [-1, 1].forEach((sd) => { if ((k % 2 ? 1 : -1) !== sd) return; const bx = ox - f * sw * 3.4, by = r.y + sd * 11; g.line(ox, r.y, bx, by, 'wood', 4, 0.45, id); g.rect(bx - 1, by - (sd < 0 ? 1.4 : 0), 2, 1.4, '#3a5aa8', 4, id); });
          g.ell(ox - lean, r.y - 2.4, 1.6, 1.8, '#3a5aa8', 3, id); g.ell(ox - lean * 1.2, r.y - 4.6, 1.15, 1.15, 'skin', 4, id); }
        g.ell(r.x - f * 23, r.y - 2.6, 1.6, 1.8, '#c8302a', 3, id); g.ell(r.x - f * 23, r.y - 4.8, 1.15, 1.15, 'skin', 4, id); g.poly([[r.x - f * 22, r.y - 4.8], [r.x - f * 19.4, r.y - 5.8], [r.x - f * 19.4, r.y - 3.8]], 'gold', 4, id); b.outline(id); }]); }
      // the swan, last of all at its depth
      items.push([bt.y, () => drawSwan(G, w, g, b, md)]);
      items.sort((a, c) => a[0] - c[0]).forEach((it) => it[1]());
      // the way it will go if the two of you keep doing what you are doing now: small dots ahead on the water
      { let h = bt.h, om = bt.om, v = bt.v, x = bt.x, y = bt.y; for (let k = 1; k <= 24; k++) { const dt = 0.05; v += (w.mp + w.dp) * TH * dt; om += (w.mp - w.dp) * TQ * dt; v *= Math.pow(VD, dt); om *= Math.pow(OD, dt); h += om * dt; x += Math.cos(h) * v * dt; y += Math.sin(h) * v * dt; if (k % 4 === 0 && k > 4) g.rect(x - 0.45, y - 0.3, 0.9, 0.6, 'white', 5, 0, 1); } }
      // fireworks over the lake on the last night, their light on the water
      w.fw.forEach((f) => { const k = (f.t - 0.35) / 1.45, r = 4 + Math.sqrt(Math.max(0, k)) * 40, fade = k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1, n = f.n || 24; if (f.t < 0.35) { g.rect(f.x - 0.5, f.y + 44 - f.t * 126, 1, 3.4, 'gold', 5, 0, 1); g.rect(f.x - 0.3, f.y + 48 - f.t * 126, 0.6, 3, '#ff9a3a', 4, 0, 1); return; }
        if (k < 0.12) g.ell(f.x, f.y, 7 - k * 30, 6 - k * 26, 'white', 5, 0, 1);
        for (let q = 0; q < n; q++) { const a = q / n * HD.TAU + f.x, px = f.x + Math.cos(a) * r, py = f.y + Math.sin(a) * r * 0.82 + k * k * 14; if (fade < 0.35 && q % 2) continue; g.rect(px - 0.7, py - 0.7, 1.4, 1.4, k > 0.7 && q % 3 === 0 ? 'white' : f.c, 5, 0, 1); for (let tr = 1; tr <= 3; tr++) g.rect(px - Math.cos(a) * tr * 2.6 - 0.35, py - Math.sin(a) * tr * 2.2 - tr * 0.4 - 0.35, 0.7, 0.7, f.c, 5 - tr, 0, 1); }
        for (let q = 0; q < 9; q++) { const rx = f.x + (q - 4) * r * 0.2, ry = f.y + 46 + Math.abs(q - 4) * 1.5 + (q % 3) * 2.4; if (shoreD(rx, ry) > 1 && fade > 0.2) g.rect(rx - 0.4, ry, 0.8, 2.2 + (q % 2) * 1.6, f.c, q % 2 ? 4 : 5, 0, 1); } });      // its light on the water below
    },
    hud(G, w, ui) {
      const md = moods(G, w), d = w.d;
      ui.big(String(G.score), 10, 6, 16, '#fff4ec', '#ffd0b8', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got, nx = i === G.got; ui.px(x - 6, 8, 12, 12, '#06040c'); ui.px(x - 5, 9, 10, 10, on ? '#ff5a3a' : nx ? (Math.floor(G.t * 3) % 2 ? '#ffd02a' : '#c89a1a') : '#1e3a44'); ui.px(x - 5, 13, 10, 2, on ? '#ffffff' : '#2a4a54'); ui.text(String(i + 1), x, 24, on ? '#ffd0b8' : '#8ab0b8'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      // the two of you: faces at the bottom corners, each with a pedal that turns while that one pedals
      const face = (who, st, x, on, col, name) => { const cv = portrait(G, who, st); ui.px(x - 3, 552, 68, 68, '#06040c'); ui.px(x - 2, 553, 66, 66, on ? col : '#3a4a54'); ui.image(cv, x, 555);
        ui.px(x - 3, 621, 68, 15, '#06040c'); ui.text(name, x + 20, 625, on ? col : '#c8d8d8'); const a = on ? G.t * 10 : 0.8, cx = x + 50, cy = 628; for (let k = 0; k < 4; k++) ui.px(cx + Math.cos(a) * k * 1.6 - 1, cy + Math.sin(a) * k * 1.6 - 1, 2, 2, on ? col : '#5a6a74'); ui.px(cx + Math.cos(a) * 6 - 2, cy + Math.sin(a) * 6 - 1, 4, 2, on ? '#ffffff' : '#5a6a74'); };
      face('me', md.me, 8, !!w.mp, '#ffc83a', 'YOU'); face('date', md.date, 290, w.dp > 0.3, '#ff8a7a', 'ROSA');
      if (G.level === 1 && G.rt < 6 && G.mode === 'play') { ui.box(80, 584, 200, 42, 'rgba(16, 36, 44, 0.86)', '#ff9a7a'); ui.text('HOLD: YOU PEDAL', 180, 590, '#fff4ec'); ui.text('BOTH PEDAL: STRAIGHT ON', 180, 602, '#ffd0b8'); ui.text('ONLY ONE: IT TURNS', 180, 614, '#ffd0b8'); }
      // where the next buoy is, when it is off the screen
      const gl = d.buoys[w.next]; if (gl) { const [sx, sy] = G.toScreen(gl[0], gl[1]); if (sx < 12 || sx > 348 || sy < 40 || sy > 540) { const a = Math.atan2(sy - 300, sx - 180), ex = 180 + Math.cos(a) * 156, ey = 300 + Math.sin(a) * 230; for (let k = 0; k < 7; k++) ui.px(ex - Math.cos(a) * k * 2 - 2, ey - Math.sin(a) * k * 2 - 2, 5 - k * 0.6, 5 - k * 0.6, k ? '#ffd02a' : '#fff4c0'); ui.text(String(w.next + 1), ex - Math.cos(a) * 18, ey - Math.sin(a) * 18 - 3, '#ffd02a'); } }
      // the rowers are coming: a warning at the edge they will come from
      const r = w.rowers; if (r && r.go) { const [, sy] = G.toScreen(0, r.y), [sx] = G.toScreen(r.x, 0); if ((sx < 0 || sx > 360) && sy > 40 && sy < 540 && Math.floor(G.t * 5) % 2) { const ex = r.dir > 0 ? 14 : 346; ui.px(ex - 7, sy - 9, 14, 18, '#06040c'); ui.px(ex - 6, sy - 8, 12, 16, '#ff4a32'); ui.text('!', ex, sy - 4, '#ffffff'); } }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(16, 36, 44, 0.92)', '#ff9a7a');
      ui.text('A LOVELY EVENING', 180, 244, '#ff9a7a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('ANOTHER DATE?', 180, 300, '#c8e0e0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff4ec', '#ff9a7a'); ui.text(d.line, 180, 352, '#c8e0e0'); },
    titlePanel(G, w, ui) { ui.box(30, 112, 300, 316, 'rgba(16, 36, 44, 0.9)', '#ff9a7a');
      ui.big('SWAN PEDALO', 180, 128, 32, '#fff4ec', '#ff9a7a'); ui.text('A FIRST DATE ON THE BOATING LAKE', 180, 172, '#c8e0e0');
      const bl = (G.t % 3.3) < 0.12, me = portrait(G, 'me', { expr: 'smile', blink: bl, pose: 'rest', look: 0.6, bob: 0 }), ro = portrait(G, 'date', { expr: 'smile', blink: (G.t % 4.1) < 0.12, pose: 'rest', look: -0.6, bob: 0 });
      ui.px(85, 189, 66, 66, '#ffc83a'); ui.image(me, 87, 191); ui.px(209, 189, 66, 66, '#ff8a7a'); ui.image(ro, 211, 191); ui.text('YOU', 118, 260, '#ffc83a'); ui.text('ROSA', 242, 260, '#ff8a7a');
      const beat = 1 + Math.max(0, Math.sin(G.t * 5)) * 0.4, hr = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; hr.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(180 + (k - 3) * 2 * beat - 1, 214 + (j - 2) * 2 * beat, Math.ceil(2 * beat), Math.ceil(2 * beat), j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a'); }));
      ui.text('HOLD TO PEDAL YOUR SIDE', 180, 282, '#fff4ec'); ui.text('ROSA PEDALS THE OTHER', 180, 296, '#fff4ec'); ui.text('TOGETHER: STRAIGHT ON', 180, 314, '#ffd0b8'); ui.text('ONLY ONE OF YOU: IT TURNS', 180, 326, '#ffd0b8');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 380, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 400, '#c8e0e0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(16, 36, 44, 0.92)', '#ff9a7a');
      ui.big(G.won ? 'A PERFECT DATE!' : 'IT WAS NICE...', 180, 220, G.won ? 24 : 26, '#fff4ec', G.won ? '#ff9a7a' : '#8ab0c0');
      const ex = G.won ? 'smile' : 'worry', po = G.won ? 'up' : 'rest'; ui.px(83, 117, 66, 66, '#ffc83a'); ui.image(portrait(G, 'me', { expr: ex, blink: 0, pose: po, look: 0.6, bob: 0 }), 85, 119); ui.px(211, 117, 66, 66, '#ff8a7a'); ui.image(portrait(G, 'date', { expr: ex, blink: 0, pose: po, look: -0.6, bob: 0 }), 213, 119); ui.text(G.won ? 'FIREWORKS FROM THE MIDDLE OF THE LAKE' : 'MAYBE ROWING NEXT TIME', 180, 264, '#c8e0e0'); ui.text('SCORE ' + G.score, 180, 284, '#fff4ec');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ff9a7a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const bt = w.boat, gl = w.d.buoys[w.next]; return { x: bt.x, y: bt.y, h: bt.h, v: bt.v, om: bt.om, dp: w.dp, gx: gl ? gl[0] : 150, gy: gl ? gl[1] : 230, fo: w.d.fountain ? w.fount : null, ds: w.dState, dT: w.dT, on: w.d.rhythm[0], off: w.d.rhythm[1], ducks: w.ducks, ro: w.rowers, lv: G.level, rt: G.rt, lives: G.lives, punch: !!G.punch }; },
    intended(o) {
      if (o.punch) return { down: false };
      let tx = o.gx, ty = o.gy; const vx = tx - o.x, vy = ty - o.y, L = Math.hypot(vx, vy) || 1, t = Math.max(0, Math.min(1, ((ISL[0] - o.x) * vx + (ISL[1] - o.y) * vy) / (L * L))), qx = o.x + vx * t, qy = o.y + vy * t, dq = Math.hypot(qx - ISL[0], qy - ISL[1]);
      if (dq < 42 && t > 0 && t < 1) { const nx = (qx - ISL[0]) / (dq || 1), ny = (qy - ISL[1]) / (dq || 1); tx = ISL[0] + (dq > 1 ? nx : -vy / L) * 50; ty = ISL[1] + (dq > 1 ? ny : vx / L) * 50; }      // round the island, not into it
      // try every way to pedal or rest over the next five fifths of two seconds (32 plans), with Rosa keeping to the rhythm you can see,
      // the fountain to its cycle, the ducks to their loop and the rowers to their lane; score each plan by the time it would still need at its end
      let best = 1, bc = 1e9; const ro = o.ro && o.ro.go ? o.ro : null;
      for (let m = 0; m < 32; m++) { let h = o.h, om = o.om, v = o.v, x = o.x, y = o.y, pen = 0, ds = o.ds, dT = o.dT, dp = o.dp, fon = o.fo ? o.fo.on : false, ft = o.fo ? o.fo.t : 0, c = null;
        for (let k = 1; k <= 40; k++) { const dt = 0.05, t = k * dt, u = (m >> Math.floor((k - 1) / 8)) & 1; dT -= dt; if (dT <= 0) { ds = ds ? 0 : 1; dT = ds ? o.on : o.off; } dp += ((ds ? 1 : 0) - dp) * Math.min(1, dt * 6);
          if (o.fo) { ft -= dt; if (ft <= 0) { fon = !fon; ft = fon ? 1.6 : 2.9; } }
          v += (u + dp) * TH * dt; om += (u - dp) * TQ * dt; v *= Math.pow(VD, dt); om *= Math.pow(OD, dt); h += om * dt; x += Math.cos(h) * v * dt; y += Math.sin(h) * v * dt;
          if (shoreD(x, y) < 7) pen += 1; if (fon && Math.hypot(x - FOUNT[0], y - FOUNT[1]) < SPRAY + 2) pen += 0.8;
          if (ro) { const rx = ro.x + ro.dir * 60 * Math.max(0, t - Math.max(0, ro.warn)); if (Math.abs(x - rx) < 28 && Math.abs(y - ro.y) < 9) pen += 2; }
          if (k % 2 === 0) for (const dk of o.ducks) { const a2 = (dk.t + t) * 0.22; if (Math.hypot(x - 150 - Math.cos(a2) * 80, y - 300 - Math.sin(a2 * 2) * 40) < 9) pen += 1; }
          if (tx === o.gx && Math.hypot(tx - x, ty - y) < CATCH - 3) { c = t - 100 + pen; break; } }
        if (c === null) { let e = Math.atan2(ty - y, tx - x) - h; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; c = Math.hypot(tx - x, ty - y) / 30 + Math.abs(e) / 1.2 + pen; }
        if (c < bc - 0.01) { bc = c; best = m & 1; } }
      return { down: best === 1, x: 120, y: 470 };
    },
  });
})();
