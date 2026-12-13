// PENDULUM PAINTER (arcade #20), new 13 Dec 2026 at the arcade quality bar. A sunny attic studio seen from above: a paint can swings
// on a long rope over a canvas and drips a line that loops into spirals. Swipe to push the can. Paint every chalk circle before the
// paint runs out, and never drip on the cat, the coffee or the phone (a life). Each round adds a colour to the same painting, which
// is framed and sold at the end. Five rounds: first strokes; the cat; coffee break; the draught (an open window pushes the can); the gallery.
(function () {
  'use strict';
  const HD = window.HD, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, CX = 90, CY = 165, CV = [20, 55, 160, 275], W2X = Math.pow(TAU / 2.7, 2), W2Y = Math.pow(TAU / 2.5, 2), DAMP = 0.12, DR = 6, PUSH = 1.5, PMAX = 120, VMAX = 170, DT = 1 / 60;
  const LV = [
    { name: 'FIRST STROKES', line: 'SWIPE TO PUSH THE CAN', goal: 4, time: 34, par: 20, col: '#3ad0ff', dots: [[58, 118], [126, 206], [86, 252], [130, 96]], obs: [] },
    { name: 'THE CAT', line: 'DO NOT DRIP ON THE CAT', goal: 5, time: 40, par: 26, col: '#ff4a8a', dots: [[48, 92], [132, 146], [66, 222], [124, 258], [40, 170]], obs: [['cat', 136, 82]] },
    { name: 'COFFEE BREAK', line: 'MIND THE MUG', goal: 5, time: 44, par: 28, col: '#ffc83a', dots: [[40, 152], [142, 112], [96, 78], [110, 252], [64, 212]], obs: [['cat', 134, 232], ['mug', 46, 96]] },
    { name: 'THE DRAUGHT', line: 'THE WINDOW IS OPEN', goal: 6, time: 46, par: 32, col: '#7ae04a', dots: [[44, 120], [136, 122], [90, 72], [50, 242], [130, 252], [104, 204]], obs: [['mug', 150, 190]], wind: true },
    { name: 'THE GALLERY', line: 'ONE LAST COLOUR, THEN IT SELLS', goal: 6, time: 50, par: 34, col: '#ff8a3a', dots: [[36, 82], [146, 92], [38, 204], [150, 212], [92, 262], [74, 168]], obs: [['cat', 104, 118], ['mug', 42, 140], ['phone', 146, 248]] },
  ];
  S.defineSfx('push', [{ type: 'noise', at: 0, dur: 0.22, vol: 0.06, bp: 900, q: 0.7, att: 0.06 }, { type: 'sine', f0: 220, f1: 260, at: 0, dur: 0.12, vol: 0.04 }]);
  S.defineSfx('fill', [{ type: 'triangle', f0: 660, f1: 880, at: 0, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 990, f1: 1180, at: 0.08, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('yowl', [{ type: 'sawtooth', f0: 520, f1: 980, at: 0, dur: 0.18, vol: 0.05, bp: 1500 }, { type: 'sawtooth', f0: 980, f1: 420, at: 0.18, dur: 0.3, vol: 0.05, bp: 1500 }]);
  S.defineSfx('plop', [{ type: 'sine', f0: 420, f1: 160, at: 0, dur: 0.16, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.06, bp: 1200, q: 0.8 }]);
  S.defineSfx('sold', [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 659, f1: 659, at: 0.12, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 784, f1: 784, at: 0.24, dur: 0.3, vol: 0.07 }]);
  const OBR = { cat: 11, mug: 7.5, phone: 8.5 }, SPLAT = ['#2a62d0', '#e8304e', '#f4b81a', '#22a86a', '#8a44d0', '#ff8a3a', '#3ac0e0'];
  let plan = null, wait = 0;

  // ---------- the pendulum as plain steps, shared by the game and the bot ----------
  const wind = (L, t) => (L.wind ? -30 - 20 * Math.sin(t * 0.5) : 0);
  function step(st, L, inp, ev) {
    st.t += DT; const c = st.can;
    if (inp.push) { c.vx += inp.push[0]; c.vy += inp.push[1]; const sp = Math.hypot(c.vx, c.vy); if (sp > VMAX) { c.vx *= VMAX / sp; c.vy *= VMAX / sp; } ev && ev.push('push'); }
    c.vx += (-W2X * (c.x - CX) - DAMP * c.vx + wind(L, st.t)) * DT; c.vy += (-W2Y * (c.y - CY) - DAMP * c.vy) * DT; c.x += c.vx * DT; c.y += c.vy * DT;
    for (let i = 0; i < L.dots.length; i++) if (!st.got[i] && Math.hypot(c.x - L.dots[i][0], c.y - L.dots[i][1]) < DR) { st.got[i] = true; ev && ev.push('dot'); }
    for (const o of st.obs) if (o.on && Math.hypot(c.x - o.x, c.y - o.y) < OBR[o.k]) { o.on = false; o.hitT = st.t; ev && ev.push('hit:' + o.k); }
  }
  const fresh = (L) => ({ t: 0, can: { x: CX, y: CY, vx: 0, vy: 0 }, got: L.dots.map(() => false), obs: L.obs.map(([k, x, y]) => ({ k, x, y, on: true, hitT: 0 })) });
  // the bot: try a push (after the four frames a swipe takes) and play the swing forward; the soonest circle without a mishap wins
  function planPush(st, L) {
    const cands = [null]; for (let a = 0; a < 16; a++) for (const m of [40, 70, 100, 120]) cands.push([Math.cos(a / 16 * TAU) * m, Math.sin(a / 16 * TAU) * m]);
    let best = null;
    for (const pu of cands) { const c = JSON.parse(JSON.stringify(st)); let tHit = -1, bad = false, dmin = 1e9;
      for (let k = 0; k < 155 && !bad && tHit < 0; k++) { const ev = []; step(c, L, { push: k === 4 ? pu : null }, ev); if (ev.some((e) => e.startsWith('hit'))) bad = true; else if (ev.includes('dot')) tHit = k;
        const q = c.can; if (q.x < CV[0] + 3 || q.x > CV[2] - 3 || q.y < CV[1] + 3 || q.y > CV[3] - 3) bad = true;
        L.dots.forEach((d, i) => { if (!c.got[i]) dmin = Math.min(dmin, Math.hypot(q.x - d[0], q.y - d[1])); }); }
      if (bad) continue; const sc = (tHit >= 0 ? tHit : 400 + dmin * 4) + (pu ? 6 : 0); if (!best || sc < best.sc) best = { pu, sc }; }
    return best;
  }

  // ---------- the paint: every drip is drawn straight into the studio's still picture (each scale), so the painting stays ----------
  function stroke(g, x0, y0, x1, y1, wd, col) { g.line(x0, y0, x1, y1, col, 3, wd, 0); g.line(x0 - 0.3, y0 - 0.4, x1 - 0.3, y1 - 0.4, col, 4, wd * 0.55, 0); if (wd > 2.2) g.line(x0 - 0.5, y0 - 0.65, x1 - 0.5, y1 - 0.65, col, 5, wd * 0.2, 0); }
  function drip(w, a, b2, col) { const sp = Math.hypot(b2.x - a.x, b2.y - a.y) / DT, wd = Math.max(1.6, Math.min(4.4, 4.4 - sp * 0.02)); w.trail.pts.push([b2.x, b2.y, wd]);
    Object.values(w.cache || {}).forEach((c) => stroke(c.g, a.x, a.y, b2.x, b2.y, wd, col)); }
  // a small picture of the canvas, sampled from the still picture, for the framed painting on the panels
  function thumb(w, G, k) { const c = w.cache && w.cache[KP]; if (!c || typeof document === 'undefined') return null; const s = KP, x0 = Math.round(CV[0] * s), y0 = Math.round(CV[1] * s), PW = Math.floor((CV[2] - CV[0]) * s / k), PH = Math.floor((CV[3] - CV[1]) * s / k), tb = HD.Buf(PW, PH, true);
    for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { const si = (y0 + j * k) * c.b.W + x0 + i * k, di = j * PW + i; tb.R[di] = c.b.R[si]; tb.S[di] = c.b.S[si]; tb.EM[di] = c.b.EM[si]; tb.ID[di] = 0; }
    const o = new Uint32Array(PW * PH); HD.resolve(tb, null, o, { night: 0, hour: G.mood.hour, dim: 0, warmLut: 'normal' });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const cx = cv.getContext('2d'), im = cx.createImageData(PW, PH); new Uint32Array(im.data.buffer).set(o); cx.putImageData(im, 0, 0); return cv; }
  // a shadow (or the sunbeam) made by stepping the colours already there darker (or lighter), so it falls over whatever is painted
  function shadeEll(b, cx, cy, rx, ry, k) { const ya = Math.max(0, Math.floor(cy - ry)), yb = Math.min(b.H, Math.ceil(cy + ry)); for (let y = ya; y < yb; y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) >= 1) continue; const hw = rx * Math.sqrt(1 - dy * dy), xa = Math.max(0, Math.round(cx - hw)), xb = Math.min(b.W, Math.round(cx + hw));
    for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } }

  Stage.run({
    slug: 'pendulum-painter', title: 'PENDULUM PAINTER', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'OUT OF PAINT',
    hint: { type: 'swipe', x: 150, y: 330, x2: 230, y2: 330 }, uiColors: { edge: '#f4b81a', text: '#ffffff', panel: 'rgba(58, 36, 24, 0.92)', dim: '#a88a6a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, cache: {}, layers: [], trail: null, thumbC: null, thumbE: null, fx: [], got0: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d); w.layers = w.layers.slice(0, n - 1); w.trail = { col: d.col, pts: [[CX, CY, 4.4]] }; w.fx = []; plan = null; wait = 0.4;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the studio floor, the drop cloth with old splatters, the canvas, plants and pots; then the painting so far ----------
    paint(G, w, b, g, s) {
      w.cache = w.cache || {}; w.cache[s] = { g, b };
      g.rect(0, 0, WW, WH, '#c8945a', (px, py) => { const x = g.wx(px), y = g.wy(py), pl = Math.floor(x / 12), off = (pl * 37) % 60, seam = (((y + off) % 60) + 60) % 60 < 0.7; return x - pl * 12 < 0.7 || seam ? 2 : HD.hash(pl, Math.floor((y + off) / 60)) < 0.4 ? 4 : 3; });
      [[30, 20], [150, 296], [104, 14], [8, 260]].forEach(([x, y]) => g.ell(x, y, 1.6, 1.0, '#8a5a30', 2));
      g.rect(10, 45, 160, 240, '#d8ccb4', (px, py) => { const x = g.wx(px), y = g.wy(py), wr = Math.sin(x * 0.09 + y * 0.03) + Math.sin(y * 0.07 - x * 0.02); return wr > 1.3 ? 4 : wr < -1.3 ? 2 : 3; });
      for (let i = 0; i < 70; i++) { const x = 11 + HD.hash(i, 3) * 158, y = 46 + HD.hash(i, 5) * 238; if (x > CV[0] - 1 && x < CV[2] + 1 && y > CV[1] - 1 && y < CV[3] + 1) continue; const r = 0.6 + HD.hash(i, 7) * 1.8; g.ell(x, y, r, r * 0.8, SPLAT[i % SPLAT.length], 3); if (HD.hash(i, 9) < 0.4) g.ell(x + r * 1.6, y + r, r * 0.4, r * 0.4, SPLAT[i % SPLAT.length], 3); }
      g.rect(CV[0] + 1.2, CV[1] + 1.6, CV[2] - CV[0], CV[3] - CV[1], '#8a7a62', 2);      // the canvas casts a thin shadow on the cloth
      g.rect(CV[0], CV[1], CV[2] - CV[0], CV[3] - CV[1], '#2a3466', (px, py) => (HD.hash(px, py) < 0.06 ? 2 : 3));
      [[CV[0] - 2, CV[1] - 2, -0.6], [CV[2] - 6, CV[1] - 2, 0.6], [CV[0] - 2, CV[3] - 4, 0.6], [CV[2] - 6, CV[3] - 4, -0.6]].forEach(([x, y]) => g.rect(x, y, 8, 5, '#f0e2b0', 4));
      // corners: two plants, a jar of brushes, paint pots, the artist's slippers
      const plant = (x, y, r) => { g.ell(x, y, r * 0.75, r * 0.75, '#c8683a', 3); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.3; g.ell(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, r * 0.22, '#3a9a4a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.2 ? 5 : nx * 0.5 - ny * 0.6 < -0.4 ? 2 : 3)); } g.ell(x, y, r * 0.3, r * 0.3, '#2e8a3a', 3); };
      plant(10, 22, 12); plant(170, 300, 12);
      g.ell(166, 24, 6, 6, '#3a8ad0', 3); g.ell(166, 24, 4.6, 4.6, '#2a5a9a', 2); [[-2, -1, '#f4b81a'], [1, -2, '#e8304e'], [2, 1, '#22a86a'], [-1, 2, '#8a5a3a']].forEach(([dx, dy, c]) => { g.ell(166 + dx * 1.4, 24 + dy * 1.4, 1.2, 1.2, '#c89a6a', 4); g.ell(166 + dx * 1.4, 24 + dy * 1.4, 0.7, 0.7, c, 3); });
      [[12, 300, '#e8304e'], [26, 306, '#f4b81a'], [14, 313, '#22a86a']].forEach(([x, y, c]) => { g.ell(x, y, 5, 5, '#a8a8b0', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : 3)); g.ell(x, y, 3.8, 3.8, c, 3); g.ell(x - 1, y - 1, 1.2, 0.8, c, 5); });
      [[82, 302], [98, 304]].forEach(([x, y]) => { g.ell(x, y, 4.2, 8, '#d84a6a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3)); g.ell(x, y - 3, 3, 3.4, '#ffb0c0', 4); });
      // the painting so far: every earlier colour, then this round's line
      w.layers.concat(w.trail ? [w.trail] : []).forEach((tr) => { const P = tr.pts; for (let i = 1; i < P.length; i++) stroke(g, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], P[i][2], tr.col); });
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in; w.fx = w.fx.filter((f) => (f.t -= dt) > 0);
      if (G.punch) return;
      let push = null; if (I.released && I.swipe && I.swipe.len >= 10) { let px = I.swipe.dx / 2 * PUSH, py = I.swipe.dy / 2 * PUSH; const m = Math.hypot(px, py); if (m > PMAX) { px *= PMAX / m; py *= PMAX / m; } push = [px, py]; }
      const prev = { x: st.can.x, y: st.can.y }, ev = []; step(st, d, { push }, ev); drip(w, prev, st.can, d.col);
      ev.forEach((e) => {
        if (e === 'push') { G.sfx('push'); G.rt = Math.min(G.limit - 0.05, G.rt + 1.0); }
        else if (e === 'dot') { G.sfx('fill'); G.add(150 * G.level, st.can.x, st.can.y - 12); G.burst(st.can.x, st.can.y, 10, ['gold', 'white'], 50, 0, 1.2); w.fx.push({ x: st.can.x, y: st.can.y, t: 0.8 }); G.gain(1);
          if (G.mode !== 'play') { w.layers[G.level - 1] = w.trail; w.thumbC = thumb(w, G, 4); w.thumbE = G.level >= LV.length ? thumb(w, G, 3) : null; G.sfx('sold'); } }
        else if (e.startsWith('hit:')) { const k = e.slice(4), o = st.obs.find((q) => q.k === k && !q.on); G.sfx(k === 'cat' ? 'yowl' : 'plop'); if (o) G.burst(o.x, o.y, 14, [d.col, 'white'], 80, 0, 1.4);
          G.hurt(k === 'cat' ? 'NOT THE CAT!' : k === 'mug' ? 'PAINT IN THE COFFEE!' : 'THE PHONE!'); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, c = st.can;
      // the sunbeam from the skylight, a step lighter over whatever lies there; dust floating in it
      { const ya = 0, yb = b.H; for (let y = ya; y < yb; y++) { const wy0 = g.wy ? g.wy(y) : y / g.K, x0 = 30 + wy0 * 0.55, xa = Math.max(0, Math.round(g.X(x0))), xb = Math.min(b.W, Math.round(g.X(x0 + 46))); for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1 && b.S[i] < 5) b.S[i] += 1; } }
      for (let i = 0; i < 10; i++) { const y = (i * 37 + t * 4) % 320, x = 30 + y * 0.55 + 6 + ((i * 17) % 34) + Math.sin(t + i) * 2; g.rect(x, y, 0.7, 0.7, 'white', 5, 0, 1); }
      // chalk circles still to paint, a sparkle where one was just filled
      d.dots.forEach(([x, y], i) => { if (st.got[i]) return; for (let k = 0; k < 12; k += 2) { const a0 = k / 12 * TAU + t * 0.4, a1 = (k + 1) / 12 * TAU + t * 0.4; g.line(x + Math.cos(a0) * DR, y + Math.sin(a0) * DR, x + Math.cos(a1) * DR, y + Math.sin(a1) * DR, '#e8e8f4', 4, 0.7); } g.rect(x - 0.5, y - 0.5, 1, 1, '#e8e8f4', 4); });
      w.fx.forEach((f) => { const r = (0.8 - f.t) * 16; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.rect(f.x + Math.cos(a) * r - 0.5, f.y + Math.sin(a) * r - 0.5, 1.2, 1.2, 'gold', 5, 0, 1); } });
      // the things the artist left about: the cat, the mug, the phone
      st.obs.forEach((o) => {
        if (o.k === 'cat') { const since = st.t - o.hitT; if (!o.on && since > 0.9) return; const run = o.on ? 0 : Math.min(1, since / 0.9), dir = o.x < CX ? -1 : 1, x = o.x + dir * run * 90, y = o.y - run * 10, br = 1 + Math.sin(t * 2) * 0.03, sh = shadeEll;
          sh(b, g.X(x + 2), g.Y(y + 2.5), 11 * g.K, 9 * g.K, -1);
          if (o.on) { g.ell(x, y, 10 * br, 8.4 * br, '#e8903a', (px, py, nx, ny) => { const a = Math.atan2(ny, nx); return Math.sin(a * 5) > 0.55 ? 2 : nx * 0.4 - ny * 0.6 > 0.35 ? 4 : 3; });
            const tw = Math.sin(t * 1.3) * 0.4; for (let k = 0; k < 6; k++) { const a = 0.6 + k * 0.42 + (k > 4 ? tw : 0); g.ell(x + Math.cos(a) * 10, y + Math.sin(a) * 8.6, 2.2, 2.2, k % 2 ? '#c8702a' : '#e8903a', 3); }
            g.ell(x - 6.5, y - 4, 4.6, 4.2, '#e8903a', (px, py, nx, ny) => (nx * 0.4 - ny * 0.6 > 0.35 ? 4 : 3)); g.poly([[x - 10, y - 6], [x - 9.6, y - 10.4], [x - 7, y - 7.6]], '#e8903a', 3); g.poly([[x - 5.4, y - 7.8], [x - 3.4, y - 11], [x - 2.6, y - 7]], '#e8903a', 3);
            g.line(x - 8.6, y - 3.2, x - 6.8, y - 3.6, '#3a2010', 1, 0.5); g.line(x - 5.6, y - 4.2, x - 3.9, y - 4.6, '#3a2010', 1, 0.5); g.ell(x - 7.6, y - 1.6, 0.8, 0.6, '#ff9aa8', 4); }
          else { g.ell(x, y, 12, 5, '#e8903a', 3); g.ell(x + dir * 11, y - 1, 4, 3.6, '#e8903a', 4); g.ell(x - dir * 2, y - 1, 4.5, 3, d.col, 3); g.line(x - dir * 12, y, x - dir * 20, y - 6, '#e8903a', 3, 1.6); for (let k = 0; k < 4; k++) g.line(x - dir * (2 + k * 3), y + 4, x - dir * (4 + k * 3) + Math.sin(t * 30 + k) * 2, y + 7, '#c8702a', 2, 1.0); } }
        else if (o.k === 'mug') { shadeEll(b, g.X(o.x + 2), g.Y(o.y + 2.5), 7 * g.K, 6.4 * g.K, -1); g.ell(o.x, o.y, 6, 6, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : 4)); g.ell(o.x + 6.6, o.y + 0.5, 2.2, 1.6, 'white', 4); g.ell(o.x + 6.6, o.y + 0.5, 1.0, 0.6, '#d8ccb4', 3);
          g.ell(o.x, o.y, 4.4, 4.4, o.on ? '#6a3a1a' : d.col, 3); g.ell(o.x - 1.4, o.y - 1.4, 1.4, 0.9, o.on ? '#a8784a' : d.col, 5); }
        else { shadeEll(b, g.X(o.x + 2), g.Y(o.y + 2.5), 6 * g.K, 9 * g.K, -1); g.rect(o.x - 5, o.y - 8, 10, 16, '#2a2a3a', 2); g.rect(o.x - 4, o.y - 6.6, 8, 12.6, o.on ? '#3a8ad0' : d.col, o.on ? 4 : 3, 0, o.on ? 1 : 0); if (o.on) { g.rect(o.x - 2.6, o.y - 4.6, 5, 1, 'white', 5, 0, 1); g.rect(o.x - 2.6, o.y - 2.6, 3.6, 1, 'white', 4, 0, 1); } }
      });
      // the draught: streaks of air blowing in from the open window, the curtain flapping
      if (d.wind) { const f = -wind(d, st.t) / 50; for (let i = 0; i < 7; i++) { const y = 40 + i * 40 + Math.sin(i * 2.3) * 8, x = 190 - ((t * 70 * f + i * 53) % 230); g.line(x, y, x + 10 + f * 6, y, 'white', 4, 0.5, 0, 1); }
        for (let y = 60; y < 270; y += 2) { const sw = Math.sin(y * 0.08 + t * 5) * 2 * f; g.rect(174 + sw, y, 6, 2, '#f4d0e0', Math.floor(y / 8) % 2 ? 4 : 3); } }
      // the can on its rope: its shadow a step darker on the canvas, the rope up to the hook over the middle
      shadeEll(b, g.X(c.x + 6), g.Y(c.y + 8), 7.4 * g.K, 6.8 * g.K, -1);
      g.line(c.x, c.y, CX + (c.x - CX) * 0.15, CY + (c.y - CY) * 0.15, '#d8b478', 4, 0.8);
      g.ell(c.x, c.y, 7, 7, '#a8a8b4', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.45 ? 5 : nx * 0.5 - ny * 0.6 < -0.5 ? 2 : 3));
      g.ell(c.x, c.y, 5.4, 5.4, d.col, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 < -0.4 ? 2 : 3)); g.ell(c.x - 1.8, c.y - 2.0, 1.6, 1.0, d.col, 5);
      g.line(c.x - 6.8, c.y + 0.6, c.x + 6.8, c.y + 0.6, '#d8d8e0', 4, 0.5); g.ell(c.x, c.y + 0.6, 1.1, 1.1, '#d8b478', 3);
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe8c0', 'l');
      d.dots.forEach((_, i) => { const x = 180 - (d.dots.length - 1) * 11 + i * 22, on = st.got[i]; ui.px(x - 6, 7, 12, 12, '#2a1a10'); ui.px(x - 5, 8, 10, 10, on ? d.col : '#f4efe4'); if (!on) ui.px(x - 3, 10, 6, 6, '#c8bca4'); });
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a3a2a'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0e08'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : d.col); ui.text('PAINT', 24, 610, '#ffe8c0'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(70, 520, 220, 18, 'rgba(58, 36, 24, 0.88)', '#f4b81a'); ui.text('SWIPE TO PUSH THE PAINT CAN', 180, 526, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(30, 200, 300, 210, 'rgba(58, 36, 24, 0.94)', '#f4b81a');
      if (w.thumbC) { ui.px(44, 220, w.thumbC.width + 8, w.thumbC.height + 8, '#c8902a'); ui.px(46, 222, w.thumbC.width + 4, w.thumbC.height + 4, '#7a4a1a'); ui.image(w.thumbC, 48, 224); }
      ui.text('A NEW COLOUR!', 236, 222, '#f4b81a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(206 + q * 30, 240, q < G.lastStars, true);
      ui.text('NEXT', 236, 280, '#ffe8c0'); ui.big(d.name, 236, 294, d.name.length > 10 ? 14 : 18, '#ffffff', d.col); ui.text(d.line.length > 22 ? d.line.slice(0, 22) : d.line, 236, 324, '#ffe8c0'); if (d.line.length > 22) ui.text(d.line.slice(22).trim(), 236, 336, '#ffe8c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(58, 36, 24, 0.9)', '#f4b81a');
      ui.big('PENDULUM', 180, 164, 30, '#ffffff', '#f4b81a'); ui.big('PAINTER', 180, 196, 26, '#ffffff', '#e8304e'); ui.text('A CAN, A ROPE AND A BIG BLUE CANVAS', 180, 230, '#ffe8c0');
      ui.text('SWIPE TO PUSH THE SWINGING CAN', 180, 252, '#ffffff'); ui.text('PAINT EVERY CHALK CIRCLE', 180, 266, '#ffffff'); ui.text('NEVER DRIP ON THE CAT', 180, 284, '#f4b81a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#ffe8c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 120, 280, 300, 'rgba(58, 36, 24, 0.94)', '#f4b81a');
      if (G.won && w.thumbE) { const tw = w.thumbE.width, th = w.thumbE.height, x = 180 - tw / 2; ui.px(x - 6, 134, tw + 12, th + 12, '#d8a03a'); ui.px(x - 3, 137, tw + 6, th + 6, '#7a4a1a'); ui.image(w.thumbE, x, 140); }
      const y0 = G.won && w.thumbE ? 300 : 200; ui.big(G.won ? 'SOLD!' : 'BACK TO THE EASEL', 180, y0, G.won ? 28 : 20, '#ffffff', G.won ? '#f4b81a' : '#c8a88a'); ui.text(G.won ? 'THE GALLERY BOUGHT IT FOR $' + (G.score * 3).toLocaleString('en-US') : 'THE CAT HAS SEEN ENOUGH PAINT', 180, y0 + 34, '#ffe8c0');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('SCORE ' + G.score + '   STARS ' + all + ' OF ' + LV.length * 3, 180, y0 + 52, '#f4b81a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, y0 + 80, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1];
      if (plan) { plan.f += 1; if (plan.f < 4) return { down: true, x: 180 + plan.dx * plan.f / 4, y: 380 + plan.dy * plan.f / 4 }; const r = { down: false, x: 180 + plan.dx, y: 380 + plan.dy }; plan = null; wait = 0.35; return r; }
      if (wait > 0) { wait -= DT; return { down: false, x: 180, y: 380 }; }
      const best = planPush(st, L); if (best && best.pu) { plan = { f: 0, dx: best.pu[0] / PUSH * 2, dy: best.pu[1] / PUSH * 2 }; return { down: true, x: 180, y: 380 }; }
      wait = 0.3; return { down: false, x: 180, y: 380 };
    },
  });
})();
