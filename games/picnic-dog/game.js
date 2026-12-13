// PICNIC DOG (arcade #24), new 13 Dec 2026 at the arcade quality bar. A sunny park seen from low on the grass just behind Biscuit the
// beagle. The kids on the picnic blanket toss him treats that fly toward you, growing as they come, a shadow sliding over the lawn to where
// they land. Drag left and right to be under the good ones; some of the treats are broccoli (catch one and it is PTUI!, a life).
// Five rounds: first bites; two throwers; green things (a pickle is fine, broccoli is not); the seagull steals treats; granny's pie.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, ZD = 50, Z0 = 195, HC = 30, FW = 275, HY = 118, XR = 14, DSPD = 26, CATCH = 2.3, YM = 4, DT = 1 / 60;
  const KIDX = [-7, 0, 7];
  const LV = [
    { name: 'FIRST BITES', line: 'CATCH THE TREATS, NOT THE BROCCOLI', goal: 6, time: 32, par: 18, kids: [1], gap: 1.6, T: 1.6, mix: [['treat', 3], ['broc', 1]] },
    { name: 'TWO THROWERS', line: 'THE TWINS THROW TOGETHER', goal: 7, time: 34, par: 20, kids: [0, 2], gap: 1.2, T: 1.5, mix: [['treat', 3], ['broc', 1.3]] },
    { name: 'GREEN THINGS', line: 'A PICKLE IS FINE, BROCCOLI IS NOT', goal: 7, time: 34, par: 20, kids: [0, 1, 2], gap: 1.1, T: 1.45, mix: [['treat', 2], ['pickle', 1.2], ['broc', 1.4]] },
    { name: 'THE SEAGULL', line: 'IT STEALS TREATS IN THE AIR', goal: 7, time: 36, par: 22, kids: [0, 1, 2], gap: 1.0, T: 1.4, mix: [['treat', 3], ['broc', 1.4], ['pickle', 0.6]], gull: true },
    { name: "GRANNY'S PIE", line: 'THE LAST TREAT IS THE BEST', goal: 8, time: 38, par: 24, kids: [0, 1, 2], gap: 0.9, T: 1.35, mix: [['treat', 3], ['broc', 1.6], ['pickle', 0.8]], pie: true },
  ];
  S.defineSfx('toss', [{ type: 'noise', at: 0, dur: 0.15, vol: 0.05, bp: 1400, q: 0.8, att: 0.04 }]);
  S.defineSfx('yum', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.1, bp: 900, q: 1 }, { type: 'triangle', f0: 600, f1: 900, at: 0.04, dur: 0.1, vol: 0.06 }, { type: 'triangle', f0: 900, f1: 1200, at: 0.14, dur: 0.1, vol: 0.05 }]);
  S.defineSfx('ptui', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.14, bp: 2400, q: 1.2 }, { type: 'triangle', f0: 300, f1: 140, at: 0.05, dur: 0.3, vol: 0.08 }]);
  S.defineSfx('woof', [{ type: 'sawtooth', f0: 260, f1: 180, at: 0, dur: 0.1, vol: 0.06, bp: 700 }, { type: 'sawtooth', f0: 280, f1: 190, at: 0.16, dur: 0.1, vol: 0.06, bp: 700 }]);
  S.defineSfx('gull', [{ type: 'sawtooth', f0: 1200, f1: 900, at: 0, dur: 0.14, vol: 0.04, bp: 1800 }, { type: 'sawtooth', f0: 1250, f1: 880, at: 0.18, dur: 0.16, vol: 0.04, bp: 1800 }]);
  const KIDS = [{ skin: '#f0c8a0', hair: ['#e8b040', 3], hairStyle: 'pigtails', top: 'tee', c: ['#ff5a8a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a5ad0', 3], bh: 0.8, iris: 'sp1' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'curls', top: 'tee', c: ['#3ac07a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#f4b81a', 3], bh: 0.78, iris: 'wood' },
    { skin: '#f0c8a0', hair: ['#e8b040', 3], hairStyle: 'short', top: 'tee', c: ['#3a9ae8', 3], sleeves: 'short', bottom: 'shorts', bc: ['#e8303e', 3], bh: 0.8, iris: 'sp1' }];
  const MUM = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'long', top: 'dress', c: ['#f4b81a', 4], iris: 'wood' }, DAD = { skin: '#f0c8a0', hair: ['wood', 1], hairStyle: 'short', top: 'shirt', c: ['#7ac0e8', 3], bottom: 'trousers', bc: ['#c8b080', 3], hat: 'boater', hc: ['#e8d090', 4], band: '#e8303e', tache: true, iris: 'wood' };
  const GRAN = { skin: '#f0c8a0', hair: ['white', 4], hairStyle: 'bun', top: 'blouse', c: ['#b06ad0', 3], bottom: 'skirt', bc: ['#5a3a7a', 2], iris: 'wood' };
  const TREATS = ['sausage', 'cookie', 'cheese', 'sausage', 'cookie', 'bone'];
  let tgtPrev = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), proj = (X, Y, Z) => [90 + X * FW / Z, HY + (HC - Y) * FW / Z];

  // ---------- the picnic as plain steps, shared by the game and the bot ----------
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  function pos(tr, t) { const u = clamp((t - tr.t0) / tr.T, 0, 1); return [tr.x0 + (tr.x1 - tr.x0) * u, tr.y0 + (YM - tr.y0) * u + 4 * tr.h * u * (1 - u), tr.z0 + (ZD - tr.z0) * u, u]; }
  const gullAt = (st) => { const k = Math.floor(st.t / 4.5), u = st.t - k * 4.5, dir = k % 2 ? -1 : 1; return u < 2.4 ? [dir * (-26 + u * 22), 16, 112, dir] : null; };
  // inp: { target: the X the finger points to, or null }
  function step(st, L, inp, ev) {
    st.t += DT; st.snap = Math.max(0, st.snap - DT); st.spit = Math.max(0, st.spit - DT); st.happy = Math.max(0, st.happy - DT);
    if (inp.target !== null && inp.target !== undefined) { const dx = clamp(inp.target, -XR, XR) - st.x, sp = DSPD * DT; st.vx = Math.abs(dx) > 0.05 ? Math.sign(dx) * Math.min(Math.abs(dx) / DT, DSPD) : 0; st.x += clamp(dx, -sp, sp); } else st.vx = 0;
    if (st.t >= st.next) { const kid = L.kids[st.n % L.kids.length], tot = L.mix.reduce((a, m) => a + m[1], 0); let q = rnd(st) * tot, k = 'treat'; for (const m of L.mix) { if (q < m[1]) { k = m[0]; break; } q -= m[1]; }
      if (k === 'treat') k = TREATS[Math.floor(rnd(st) * TREATS.length)]; let x1 = -12 + rnd(st) * 24; if (Math.abs(x1 - st.last) < 3) x1 = clamp(x1 + (x1 > st.last ? 4 : -4), -12, 12); st.last = x1;
      st.treats.push({ k, kid, x0: KIDX[kid], y0: 10, z0: Z0, x1, h: 20 + rnd(st) * 8, t0: st.t + 0.35, T: L.T * (0.92 + rnd(st) * 0.16), done: false }); st.n += 1; st.next = st.t + L.gap * (0.85 + 0.3 * rnd(st)); ev && ev.push('wind'); }
    if (L.pie && !st.pieOut && st.got >= L.goal - 2) { st.pieOut = true; st.treats.push({ k: 'pie', kid: 3, x0: 10, y0: 8, z0: Z0 + 4, x1: clamp(-st.x * 0.6, -10, 10), h: 28, t0: st.t + 0.5, T: 1.8, done: false }); }
    const gl = L.gull ? gullAt(st) : null;
    for (const tr of st.treats) { if (tr.done) continue; if (st.t < tr.t0) continue; if (!tr.flying) { tr.flying = true; ev && ev.push('toss'); }
      const [X, Y, Z, u] = pos(tr, st.t);
      if (gl && tr.k !== 'pie' && Math.abs(Z - gl[2]) < 7 && Math.abs(X - gl[0]) < 2.6 && Math.abs(Y - gl[1]) < 4.5) { tr.done = true; tr.snatched = true; tr.dt = st.t; ev && ev.push('snatch'); continue; }
      if (u >= 1) { tr.done = true; tr.dt = st.t; if (Math.abs(tr.x1 - st.x) < CATCH) { tr.caught = true; st.snap = 0.25; if (tr.k === 'broc') { st.spit = 0.9; st.spitSide = tr.x1 > st.x ? 1 : -1; ev && ev.push('broc'); } else { st.happy = 1.2; st.got += tr.k === 'pie' ? 2 : 1; ev && ev.push('yum:' + tr.k); } } else { tr.miss = true; ev && ev.push('miss:' + tr.k); } } }
    st.treats = st.treats.filter((tr) => !tr.done || st.t - tr.dt < 1.0);
  }
  const fresh = (seed) => ({ t: 0, r: seed, x: 0, vx: 0, treats: [], next: 0.8, n: 0, last: 0, snap: 0, spit: 0, spitSide: 1, happy: 0, got: 0, pieOut: false });

  function shadeEll(b, cx, cy, rx, ry, k) { const ya = Math.max(0, Math.floor(cy - ry)), yb = Math.min(b.H, Math.ceil(cy + ry)); for (let y = ya; y < yb; y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) >= 1) continue; const hw = rx * Math.sqrt(1 - dy * dy), xa = Math.max(0, Math.round(cx - hw)), xb = Math.min(b.W, Math.round(cx + hw));
    for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } }
  // ---------- the treats, drawn at their size for how near they are ----------
  function treat(g, b, k, x, y, s0, t, id) {
    const s = s0 * 1.6, sp = Math.sin(t * 9 + x);
    if (k === 'sausage') { g.ell(x, y, 1.3 * s, 0.55 * s, '#b8603a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), id); g.rect(x - 0.6 * s, y - 0.35 * s, 1.2 * s, 0.15 * s, '#e8a07a', 5, id); }
    else if (k === 'cookie') { g.ell(x, y, 0.9 * s, 0.85 * s, '#d8a058', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3), id); [[-0.3, -0.2], [0.35, 0.1], [-0.05, 0.4], [0.2, -0.4]].forEach(([dx, dy]) => g.ell(x + dx * s, y + dy * s, 0.13 * s, 0.13 * s, '#4a2a1a', 1, id)); }
    else if (k === 'cheese') { g.poly([[x - 1.0 * s, y + 0.5 * s], [x + 1.0 * s, y + 0.5 * s], [x + 0.6 * s, y - 0.6 * s]], '#f4c83a', (px, py) => (g.wy(py) < y ? 4 : 3), id); g.ell(x + 0.2 * s, y + 0.15 * s, 0.14 * s, 0.14 * s, '#c89a1a', 2, id); }
    else if (k === 'bone') { g.rect(x - 0.9 * s, y - 0.18 * s, 1.8 * s, 0.36 * s, 'white', 4, id); [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, c]) => g.ell(x + a * 0.95 * s, y + c * 0.24 * s, 0.3 * s, 0.3 * s, 'white', 4, id)); }
    else if (k === 'broc') { g.rect(x - 0.22 * s, y, 0.44 * s, 0.8 * s, '#a8d878', 4, id); [[-0.45, -0.1], [0.45, -0.1], [0, -0.45], [-0.25, 0.2], [0.25, 0.2]].forEach(([dx, dy]) => g.ell(x + dx * s, y + dy * s, 0.42 * s, 0.38 * s, '#2a7a2a', (px, py, nx, ny) => (ny < -0.3 ? 3 : 2), id)); }
    else if (k === 'pickle') { g.ell(x, y, 1.3 * s, 0.45 * s, '#6aa83a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), id); [-0.6, 0, 0.6].forEach((dx) => g.ell(x + dx * s, y - 0.1 * s, 0.12 * s, 0.1 * s, '#3a6a1a', 2, id)); }
    else if (k === 'pie') { g.ell(x, y, 1.9 * s, 0.9 * s, '#d8903a', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); for (let q = -2; q <= 2; q++) g.rect(x + q * 0.6 * s - 0.1 * s, y - 0.7 * s, 0.2 * s, 1.4 * s, '#f0c070', 5, id); g.ell(x, y + 0.7 * s, 1.9 * s, 0.35 * s, '#a8a8b0', 4, id); }
    if (id) b.outline(id);
  }
  // ---------- Biscuit from behind: (x, y) the ground under him ----------
  function dog(g, b, x, y, t, st, G) {
    const id = G.id(), run = Math.abs(st.vx) > 2, f = run ? Math.sin(t * 18) : 0, wag = Math.sin(t * (st.happy > 0 ? 26 : 9)) * (st.happy > 0 ? 1 : 0.55), lift = st.snap > 0 ? 3 : 0, spit = st.spit > 0;
    shadeEll(b, g.X(x), g.Y(y), 15 * g.K, 3.4 * g.K, -1);
    // the head, beyond the body: the back of it with the ears, or turned in profile to spit
    const hx = x + clamp(st.vx * 0.06, -2, 2), hy = y - 23 - lift - (run ? Math.abs(f) : 0);
    if (!spit) { g.ell(hx, hy, 6.4, 6, '#d89048', (px, py, nx, ny) => (nx * -0.4 - ny * 0.7 > 0.35 ? 4 : 3), id); g.rect(hx - 0.8, hy - 6, 1.6, 5, 'white', 4, id);
      [-1, 1].forEach((sd) => g.ell(hx + sd * 6.2, hy + 1.6 + (run ? f * sd : 0), 2.5, 5, '#7a4a28', (px, py, nx, ny) => (ny < -0.4 ? 3 : 2), id)); }
    else { const sd = st.spitSide, u = 1 - st.spit / 0.9; g.ell(hx + sd * 1.2, hy, 6.4, 5.8, '#d89048', (px, py, nx, ny) => (nx * sd * 0.4 - ny * 0.7 > 0.3 ? 4 : 3), id); g.poly([[hx + sd * 4, hy - 2.4], [hx + sd * 11, hy - 0.6], [hx + sd * 11, hy + 3.2], [hx + sd * 4, hy + 3.6]], '#e8c098', 4, id); g.rect(hx + sd * 1.2 - 0.8, hy - 5.6, 1.6, 4, 'white', 4, id);
      g.ell(hx + sd * 11, hy + 0.2, 1.5, 1.3, '#1a1010', 1, id); g.rect(hx + sd * 6 - 1.4, hy + 3.2, 2.8, 0.8, '#5a2a1a', 1, id); g.ell(hx + sd * 8.4, hy + 5.2, 1.4, 2.2, '#ff6a8a', 4, id);
      g.ell(hx - sd * 3.2, hy + 2, 2.8, 5.4, '#7a4a28', 2, id); g.line(hx + sd * 2.6, hy - 2.8, hx + sd * 4.6, hy - 1.6, '#1a1010', 1, 0.5, id); g.line(hx + sd * 2.6, hy - 0.6, hx + sd * 4.6, hy - 1.6, '#1a1010', 1, 0.5, id); g.line(hx + sd * 2, hy - 4.6, hx + sd * 4.4, hy - 3.6, '#5a3a20', 2, 0.4, id); const bx = hx + sd * (12 + u * 26), by = hy - u * 10 + u * u * 26; treat(g, b, 'broc', bx, by, 3.2, t, G.id()); }
    g.rect(hx - 5.6, hy + 4.2, 11.2, 2, '#e8303e', 3, id); g.ell(hx, hy + 6.6, 1, 1, '#f4c83a', 5, id);
    // legs: the front pair beyond, the hind pair near, white socks; then the rump with its black saddle, and the tail
    [[-4.2, f], [4.2, -f]].forEach(([dx, ph]) => { g.rect(x + dx - 1.3, y - 9, 2.6, 9 - ph, '#c88040', 3, id); g.rect(x + dx - 1.3, y - 2.6 - ph, 2.6, 2.4, 'white', 4, id); });
    [[-7.6, -f], [7.6, f]].forEach(([dx, ph]) => { g.ell(x + dx, y - 7.6, 3.6, 4.4, '#d89048', (px, py, nx, ny) => (nx * -0.4 - ny * 0.6 > 0.3 ? 4 : 3), id); g.rect(x + dx - 1.8, y - 5 + ph, 3.6, 5 - ph, '#d89048', 3, id); g.rect(x + dx - 1.8, y - 2 + ph, 3.6, 2, 'white', 4, id); });
    g.ell(x, y - 11.5, 11, 8.6, '#d89048', (px, py, nx, ny) => (nx * -0.4 - ny * 0.6 > 0.4 ? 4 : ny > 0.55 ? 2 : 3), id); g.ell(x, y - 15.8, 8.6, 4.4, '#3a2a1e', (px, py, nx, ny) => (ny < -0.4 ? 3 : 2), id); g.ell(x, y - 6, 3, 2.4, '#e8b078', 4, id);
    let px = x, py = y - 17; for (let k = 1; k <= 5; k++) { const nx = x + wag * k * 1.4, ny = y - 17 - k * 2.4 + Math.abs(wag) * k * 0.3; g.line(px, py, nx, ny, k < 5 ? '#d89048' : 'white', k < 5 ? 3 : 4, 2.2 - k * 0.2, id); px = nx; py = ny; }
    b.outline(id);
  }

  Stage.run({
    slug: 'picnic-dog', title: 'PICNIC DOG', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV, far: true,
    hint: { type: 'swipe', x: 130, y: 560, x2: 230, y2: 560 }, uiColors: { edge: '#f4b81a', text: '#ffffff', panel: 'rgba(30, 70, 40, 0.92)', dim: '#7aa87a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(1 + Math.floor(G.rand() * 1e6)); tgtPrev = 0;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the park: the striped lawn running away, the pond, trees, the blanket and basket, daisies ----------
    paint(G, w, b, g, s) {
      g.rect(0, HY, WW, WH - HY, '#4aa83a', (px, py) => { const x = g.wx(px), y = g.wy(py), Z = HC * FW / Math.max(0.5, y - HY), X = (x - 90) * Z / FW, band = Math.floor((X + 200) / 5) % 2; return (y - HY < 6 ? 4 : 3) + (band ? 1 : 0) + (HD.hash(px >> 1, py >> 1) < 0.04 ? -1 : 0); });
      { const P = [], c = [-22, 150]; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; P.push(proj(c[0] + Math.cos(a) * 9, 0, c[1] + Math.sin(a) * 18)); } g.poly(P, '#5ab0e0', (px, py) => (HD.hash(px, py >> 1) < 0.05 ? 5 : 4)); }
      [[-30, 135], [-17, 215], [24, 160], [33, 228], [-34, 250], [16, 270]].forEach(([X, Z]) => { const [bx, by] = proj(X, 0, Z), sc = FW / Z; g.rect(bx - 0.5 * sc, by - 6 * sc, sc, 6 * sc, '#6a4a2a', 3);
        [[0, -9, 4.2], [-2.6, -7.4, 3], [2.6, -7.4, 3], [0, -6, 3.2]].forEach(([dx, dy, r]) => g.ell(bx + dx * sc, by + dy * sc, r * sc, r * 0.9 * sc, '#2e8a3a', (px, py, nx, ny) => (nx * -0.4 - ny * 0.7 > 0.3 ? 5 : nx * -0.4 - ny * 0.7 < -0.4 ? 2 : 3))); });
      { const C = [[-11, 186], [11, 186], [11, 206], [-11, 206]].map(([X, Z]) => proj(X, 0, Z)); g.poly(C, 'white', 5);
        for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { if ((i + j) % 2) continue; const xa = -11 + i * 22 / 9, xb = xa + 22 / 9, za = 186 + j * 2.5, zb = za + 2.5; g.poly([proj(xa, 0, za), proj(xb, 0, za), proj(xb, 0, zb), proj(xa, 0, zb)], '#e8303e', 3); } }
      { const [bx, by] = proj(9, 0, 196), sc = FW / 196; g.rect(bx - 3 * sc, by - 3.6 * sc, 6 * sc, 3.6 * sc, '#b8803a', (px, py) => ((Math.floor(g.wx(px) * 2) + Math.floor(g.wy(py) * 2)) % 2 ? 3 : 4)); g.line(bx - 2.4 * sc, by - 3.6 * sc, bx, by - 6 * sc, '#8a5a2a', 2, 0.5); g.line(bx, by - 6 * sc, bx + 2.4 * sc, by - 3.6 * sc, '#8a5a2a', 2, 0.5);
        const [tx, ty] = proj(-9, 0, 192); g.rect(tx - 0.6 * sc, ty - 3 * sc, 1.2 * sc, 3 * sc, '#3a6ad0', 4); const [px2, py2] = proj(-3, 0, 189); g.ell(px2, py2 - 0.3, 2.4 * sc, 0.8 * sc, 'white', 5); g.rect(px2 - 1.2 * sc, py2 - 1 * sc, 2.4 * sc, 0.8 * sc, '#f4c87a', 4); }
      for (let i = 0; i < 60; i++) { const X = -40 + HD.hash(i, 3) * 80, Z = 55 + HD.hash(i, 5) * 160; if (Math.abs(X) < 13 && Z > 182 && Z < 210) continue; const [x, y] = proj(X, 0, Z), sc = FW / Z; g.ell(x, y, Math.max(0.5, 0.35 * sc), Math.max(0.5, 0.25 * sc), 'white', 5); g.rect(x - 0.3, y - 0.3, 0.6, 0.6, '#f4c83a', 5); }
    },
    // the sky, clouds, a kite, the row of trees on the horizon
    far(G, w, b, cam, s) {
      const SK = [[60, '#3a8ae0'], [120, '#4a9ae8'], [170, '#62acee'], [210, '#80c0f2'], [640, '#a8d8f6']]; let y0 = 0; for (const q of SK) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      for (let i = 0; i < 3; i++) { const x = ((i * 140 + G.t * 5) % 460) - 60, y = 50 + i * 46; for (let k = 0; k < 4; k++) b.ell(x + k * 16, y - (k % 2) * 6, 16, 11, 'white', 5, 0, 1); b.rect(x - 8, y, 70, 6, '#e0ecf8', 4, 0, 1); }
      { const kx = 260 + Math.sin(G.t * 0.8) * 14, ky = 78 + Math.sin(G.t * 1.3) * 6; b.poly([[kx, ky - 14], [kx + 10, ky], [kx, ky + 14], [kx - 10, ky]], '#e8303e', 3, 0, 1); b.poly([[kx, ky - 14], [kx + 10, ky], [kx, ky]], '#f4c83a', 3, 0, 1); b.line(kx, ky + 14, 200, 330, 'white', 4, 1, 0, 1);
        for (let k = 1; k <= 4; k++) { const tx = kx + Math.sin(G.t * 3 + k) * 4, ty = ky + 14 + k * 9; b.rect(tx - 3, ty, 6, 3, k % 2 ? '#3a9ae8' : '#f4c83a', 4, 0, 1); } }
      for (let x = -10; x < 370; x += 18) { const h = 10 + HD.hash(x, 9) * 8; b.ell(x, 236 - h, 13, h, x % 36 ? '#3a8a4a' : '#2e7a40', 3, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in;
      if (G.punch) return;
      const target = I.down && G.mode === 'play' ? (I.wx - 90) * ZD / FW : I.left ? -XR : I.right ? XR : null, ev = []; step(st, d, { target }, ev);
      ev.forEach((e) => { const [k, kind] = e.split(':'), [dx, dy] = proj(st.x, 0, ZD);
        if (k === 'toss') G.sfx('toss');
        else if (k === 'yum') { G.sfx('yum'); const pts = (kind === 'pie' ? 300 : kind === 'bone' ? 100 : 50) * G.level; G.add(pts, dx, dy - 40); G.float(kind === 'pie' ? 'PIE!' : kind === 'pickle' ? 'CRUNCH!' : 'YUM!', dx, dy - 50, 'gold'); G.gain(kind === 'pie' ? 2 : 1); if (Math.floor(st.t * 7) % 3 === 0) G.sfx('woof'); }
        else if (k === 'broc') { G.sfx('ptui'); G.hurt('PTUI!'); if (G.mode === 'play') G.closeUp(dx, dy - 22, 3.0, 0.6); }
        else if (k === 'snatch') { G.sfx('gull'); G.float('SNATCHED!', 90, 120, 'white'); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t;
      // the family on the blanket: the parents sitting behind the basket, granny, the kids winding up and throwing
      const [bkx, bky] = proj(0, 0, 186); b.clip = Math.round(g.Y(bky - 1));
      [[MUM, -4, 205], [DAD, 4, 205]].forEach(([spec, X, Z]) => { const [x, y] = proj(X, 0, Z); PP.draw(b, g.X(x), g.Y(y + 6), spec, { K: g.K * FW / Z * 0.62, id: G.id(), expr: 'smile', look: 0, side: X < 0 ? 1 : -1, arms: [[0.6, 1.0], [0.6, 1.0]] }); });
      if (d.pie) { const [x, y] = proj(10, 0, 199); PP.draw(b, g.X(x), g.Y(y + 4), GRAN, { K: g.K * FW / 199 * 0.58, id: G.id(), expr: 'smile', look: -0.4, side: -1, arms: st.pieOut && st.treats.some((tr) => tr.k === 'pie' && st.t < tr.t0 + 0.2) ? [[2.4, 0.3], [0.4, 0.5]] : [[0.7, 1.1], [0.7, 1.1]] }); }
      b.clip = 0;
      d.kids.forEach((ki) => { const X = KIDX[ki], [x, y] = proj(X, 0, Z0), next = st.treats.find((tr) => tr.kid === ki && !tr.flying), wind = next ? clamp(1 - (next.t0 - st.t) / 0.35, 0, 1) : 0, thrown = st.treats.find((tr) => tr.kid === ki && tr.flying && st.t - tr.t0 < 0.2);
        PP.draw(b, g.X(x), g.Y(y), KIDS[ki], { K: g.K * FW / Z0 * 0.56, id: G.id(), expr: 'smile', look: 0, side: 1, arms: thrown ? [[0.3, 0.4], [2.7, 0.2]] : wind > 0 ? [[0.3, 0.4], [1.0 - wind * 0.6, 1.6]] : [[0.4, 0.6], [0.4, 0.6]], breath: Math.sin(t * 2 + ki) > 0 }); });
      // the seagull
      if (d.gull) { const gl = gullAt(st); if (gl) { const [x, y] = proj(gl[0], gl[1], gl[2]), sc = FW / gl[2], fl = Math.sin(t * 12) * 3 * sc / 2.4; g.ell(x, y, 1.4 * sc, 0.7 * sc, 'white', 5); g.line(x, y, x - 3 * sc, y - fl, 'white', 4, 0.5 * sc); g.line(x, y, x + 3 * sc, y - fl, 'white', 4, 0.5 * sc); g.rect(x + gl[3] * 1.2 * sc, y - 0.2 * sc, 0.6 * sc, 0.4 * sc, '#f4b81a', 5);
        const got = st.treats.find((tr) => tr.snatched && st.t - tr.dt < 1.0); if (got) treat(g, b, got.k, x, y + 0.9 * sc, sc * 0.6, t, G.id()); } }
      // the treats in the air, far ones first, each with its shadow on the lawn; the missed ones lying in the grass
      const fly = st.treats.filter((tr) => st.t >= tr.t0 && (!tr.done || tr.miss)).map((tr) => ({ tr, p: tr.done ? [tr.x1, 0.6, ZD - 2, 1] : pos(tr, st.t) })).sort((a, c) => c.p[2] - a.p[2]);
      for (const { tr, p } of fly) { const [X, Y, Z] = p, [sx, sy] = proj(X, 0, Z), sc = FW / Z; shadeEll(b, g.X(sx), g.Y(sy), 1.2 * sc * g.K, 0.35 * sc * g.K, -1); const [x, y] = proj(X, Y, Z); treat(g, b, tr.k, x, y, sc, t, G.id()); }
      // Biscuit
      { const [x, y] = proj(st.x, 0, ZD); dog(g, b, x, y, t, st, G); if (st.happy > 0.6) for (let k = 0; k < 2; k++) { const hx = x - 6 + k * 12, hy = y - 40 - (1.2 - st.happy) * 20; g.ell(hx - 1, hy, 1.4, 1.4, '#ff5a8a', 5, 0, 1); g.ell(hx + 1, hy, 1.4, 1.4, '#ff5a8a', 5, 0, 1); g.poly([[hx - 2.4, hy + 0.4], [hx + 2.4, hy + 0.4], [hx, hy + 3]], '#ff5a8a', 5, 0, 1); } }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe8c0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 10 + i * 20, on = i < G.got, c = on ? '#ffffff' : '#2a4a2a'; ui.px(x - 5, 11, 10, 3, c); ui.px(x - 7, 9, 3, 3, c); ui.px(x - 7, 13, 3, 3, c); ui.px(x + 4, 9, 3, 3, c); ui.px(x + 4, 13, 3, 3, c); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a2a'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#0a1a0a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#f4b81a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(60, 214, 240, 18, 'rgba(30, 70, 40, 0.88)', '#f4b81a'); ui.text('DRAG LEFT AND RIGHT, CATCH THE TREATS', 180, 220, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(30, 70, 40, 0.92)', '#f4b81a');
      ui.text('GOOD BOY!', 180, 244, '#f4b81a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#d8f0c8'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#f4b81a'); ui.text(d.line, 180, 352, '#d8f0c8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(30, 70, 40, 0.9)', '#f4b81a');
      ui.big('PICNIC', 180, 164, 32, '#ffffff', '#f4b81a'); ui.big('DOG', 180, 198, 30, '#ffffff', '#ff8a5a'); ui.text('BISCUIT THE BEAGLE AT THE PARK', 180, 234, '#d8f0c8');
      ui.text('DRAG LEFT AND RIGHT', 180, 256, '#ffffff'); ui.text('CATCH EVERY TREAT THE KIDS THROW', 180, 270, '#ffffff'); ui.text('BUT NOT THE BROCCOLI', 180, 288, '#f4b81a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#d8f0c8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(30, 70, 40, 0.92)', '#f4b81a');
      ui.big(G.won ? 'BEST BOY IN THE PARK' : 'TUMMY TROUBLE', 180, 220, 20, '#ffffff', G.won ? '#f4b81a' : '#a8c8a0'); ui.text(G.won ? 'AND NOT ONE BITE OF BROCCOLI TOO MANY' : 'TOO MUCH BROCCOLI FOR ONE BEAGLE', 180, 264, '#d8f0c8'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4b81a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, up = st.treats.filter((tr) => !tr.done).map((tr) => ({ tr, ta: tr.t0 + tr.T })).sort((a, c) => a.ta - c.ta);
      const safe = (x, t0, t1) => !up.some((v) => v.tr.k === 'broc' && v.ta >= t0 && v.ta <= t1 && Math.abs(v.tr.x1 - x) < 2.9);
      let goal = null; for (const u of up) { if (u.tr.k === 'broc') continue; if (Math.abs(u.tr.x1 - st.x) / DSPD <= u.ta - st.t + 0.02 && safe(u.tr.x1, u.ta - 0.18, u.ta + 0.18)) { goal = u; break; } }
      let target = goal ? goal.tr.x1 : tgtPrev;
      for (const u of up) { if (u.tr.k !== 'broc') continue; if (goal && u.ta > goal.ta + 0.01) break; if (u.ta - st.t > 0.7) continue; if (Math.abs(u.tr.x1 - target) < 2.9) { let alt = u.tr.x1 + (target >= u.tr.x1 ? 3.2 : -3.2); if (Math.abs(alt) > XR) alt = u.tr.x1 - Math.sign(alt) * 3.2; target = alt; } }
      tgtPrev = target; return { down: true, x: 2 * (90 + clamp(target, -XR, XR) * FW / ZD), y: 560 };
    },
  });
})();
