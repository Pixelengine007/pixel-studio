// SPINNING PLATES (arcade #21), new 13 Dec 2026 at the arcade quality bar. An old variety theatre at night: the Great Marco keeps a china
// plate spinning on every pole in a row. Tap a pole to send him there; he shakes it and its plate spins up again (taps queue up, three
// at most). Every plate slows and wobbles more as it slows; one that stops falls and smashes (a life). The house claps every few seconds
// and an assistant adds a pole. Five rounds: the first act; a full row; soup bowls (heavy, slow down faster); Fifi the poodle bumps the
// poles; the grand finale.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, FLOOR = 206, SPEED = 95, SPIN = 0.22, CLAP = 4.5, R = 9, DT = 1 / 60;
  const SLOT = [18, 36, 54, 72, 90, 108, 126, 144, 162], ORDER = [4, 2, 6, 3, 5, 1, 7, 0, 8], RIMS = ['#e8304e', '#2a62d0', '#22a86a', '#f4b81a', '#ff6ab0', '#8a44d0', '#ff8a3a', '#2ab0c0', '#d84a2a'];
  const LV = [
    { name: 'FIRST ACT', line: 'TAP A POLE TO SPIN ITS PLATE', goal: 3, time: 30, par: 16, start: 3, decay: 0.09 },
    { name: 'A FULL ROW', line: 'A NEW POLE AT EVERY CLAP', goal: 3, time: 32, par: 16, start: 4, decay: 0.10 },
    { name: 'SOUP BOWLS', line: 'HEAVY BOWLS SLOW DOWN FASTER', goal: 4, time: 36, par: 21, start: 4, decay: 0.10, bowls: [1, 3, 6] },
    { name: 'FIFI', line: 'THE POODLE BUMPS THE POLES', goal: 4, time: 36, par: 21, start: 4, decay: 0.10, dog: true },
    { name: 'GRAND FINALE', line: 'EVERY PLATE IN THE HOUSE', goal: 4, time: 36, par: 21, start: 5, decay: 0.10, bowls: [2, 5], dog: true },
  ];
  S.defineSfx('whirr', [{ type: 'triangle', f0: 300, f1: 900, at: 0, dur: 0.22, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.18, vol: 0.04, bp: 2400, q: 1 }]);
  S.defineSfx('order', [{ type: 'triangle', f0: 880, f1: 880, at: 0, dur: 0.05, vol: 0.05 }]);
  S.defineSfx('crash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.18, bp: 3200, q: 0.9 }, { type: 'noise', at: 0.05, dur: 0.25, vol: 0.12, bp: 5200, q: 1.2 }, { type: 'triangle', f0: 1800, f1: 1200, at: 0, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('clap', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.12, bp: 2400, q: 1 }, { type: 'noise', at: 0.09, dur: 0.05, vol: 0.11, bp: 2200, q: 1 }, { type: 'noise', at: 0.17, dur: 0.05, vol: 0.12, bp: 2600, q: 1 }, { type: 'noise', at: 0.26, dur: 0.05, vol: 0.1, bp: 2400, q: 1 }, { type: 'noise', at: 0.34, dur: 0.6, vol: 0.06, bp: 2000, q: 0.5 }]);
  S.defineSfx('save', [{ type: 'triangle', f0: 660, f1: 990, at: 0, dur: 0.1, vol: 0.07 }, { type: 'triangle', f0: 990, f1: 1320, at: 0.08, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('bump', [{ type: 'triangle', f0: 200, f1: 140, at: 0, dur: 0.1, vol: 0.08 }, { type: 'sine', f0: 520, f1: 760, at: 0.02, dur: 0.12, vol: 0.04 }]);
  const MARCO = { skin: '#e0a880', hair: ['ink', 1], hairStyle: 'slick', top: 'waistcoat', c: ['#c8302a', 3], c2: ['#f4b81a', 4], sleeves: 'long', bottom: 'trousers', bc: ['#1a1a2a', 1], neck: 'bow', acc: '#f4b81a', tache: true, shoes: ['ink', 1], iris: 'wood' };
  let pressed = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the act as plain steps, shared by the game and the bot ----------
  function addPole(st, L) { const n = st.poles.length, k = ORDER[n]; if (k === undefined) return; const bowl = !!(L.bowls && L.bowls.includes(n));
    st.poles.push({ x: SLOT[k], k, h: 62 + ((k * 37) % 5) * 7, s: 0.94 - (n % 3) * 0.13, r: L.decay * (bowl ? 1.4 : 1) * (0.9 + ((k * 13) % 5) * 0.05), bowl, phi: k * 1.3, psi: 0, fall: 0, gone: 0, dir: k < 4 ? -1 : 1, bump: -1, wig: 0, col: RIMS[k] }); }
  const dogX = (t) => { const u = (t * 2 / 9) % 2; return 10 + 160 * (u < 1 ? u : 2 - u); }, dogDir = (t) => ((t * 2 / 9) % 2 < 1 ? 1 : -1), dogPass = (t) => Math.floor(t * 2 / 9);
  const poleAt = (st, x) => { let best = -1, bd = 10; st.poles.forEach((pl, i) => { const d = Math.abs(pl.x - x); if (d < bd) { bd = d; best = i; } }); return best; };
  const standX = (pl) => pl.x - 6;
  // inp: { tapX: the world x of a tap this frame, or null }
  function step(st, L, inp, ev) {
    st.t += DT; const p = st.p;
    if (inp.tapX !== null && inp.tapX !== undefined) { const i = poleAt(st, inp.tapX); if (i >= 0 && !st.q.includes(i) && p.at !== i && st.q.length < 3) { st.q.push(i); ev && ev.push('order'); } }
    if (p.busy > 0) { p.busy -= DT; const pl = st.poles[p.at]; if (pl) pl.wig = 0.25; if (p.busy <= 0) { if (pl && !pl.fall && pl.gone <= 0) { const save = pl.s < 0.22; pl.s = 1; ev && ev.push(save ? 'save' : 'spin'); } p.at = -1; } }
    else if (st.q.length) { const i = st.q[0], tx = standX(st.poles[i]), dx = tx - p.x, sp = SPEED * DT; p.dir = dx > 0 ? 1 : dx < 0 ? -1 : p.dir;
      if (Math.abs(dx) <= sp) { p.x = tx; st.q.shift(); p.busy = SPIN; p.at = i; } else { p.x += Math.sign(dx) * sp; p.run += DT; } }
    st.poles.forEach((pl, i) => { pl.wig = Math.max(0, pl.wig - DT);
      if (pl.gone > 0) { pl.gone -= DT; if (pl.gone <= 0) { pl.s = 1; pl.fall = 0; ev && ev.push('new'); } return; }
      if (pl.fall > 0) { pl.fall += DT; if (pl.fall >= 0.5) { pl.fall = 0; pl.gone = 1.6; ev && ev.push('crash:' + i); } return; }
      if (p.at !== i) pl.s -= pl.r * DT; const w = clamp((0.55 - pl.s) / 0.55, 0, 1); pl.phi += (2 + 11 * w) * DT; pl.psi += (3 + 16 * Math.max(0, pl.s)) * DT;
      if (L.dog) { const dx = dogX(st.t), pass = dogPass(st.t); if (Math.abs(dx - pl.x) < 2 && pl.bump !== pass && p.at !== i && Math.abs(p.x - pl.x) > 8) { pl.bump = pass; pl.s = Math.max(0.06, pl.s - 0.25); pl.wig = 0.5; ev && ev.push('bump'); } }
      if (pl.s <= 0) { pl.s = 0; pl.fall = 0.0001; ev && ev.push('drop'); } });
    st.ap += DT / CLAP; if (st.ap >= 1) { st.ap -= 1; st.claps += 1; ev && ev.push('clap'); if (st.claps < L.goal) addPole(st, L); }
  }
  const fresh = (L) => { const st = { t: 0, poles: [], p: { x: 84, busy: 0, at: -1, dir: 1, run: 0 }, q: [], ap: 0, claps: 0 }; for (let i = 0; i < L.start; i++) addPole(st, L); return st; };

  // ---------- a plate (or a bowl) in 3D: tilted by `tilt` about a level axis at angle phi, its painted flowers turned by psi ----------
  function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  function plate(g, cx, cy, tilt, phi, psi, col, bowl, id) {
    const e = 0.42, ce = Math.cos(e), se = Math.sin(e), ux = Math.cos(phi), uz = Math.sin(phi), ct = Math.cos(tilt), sn = Math.sin(tilt), rr = bowl ? R * 0.8 : R;
    const rot = (x, y, z) => { const d = ux * x + uz * z; return [x * ct - uz * y * sn + ux * d * (1 - ct), y * ct + (uz * x - ux * z) * sn, z * ct + ux * y * sn + uz * d * (1 - ct)]; };
    const pr = (v) => [cx + v[0], cy - v[1] * ce + v[2] * se], ring = (r, y0) => { const out = []; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; out.push(pr(rot(r * Math.cos(a), y0, r * Math.sin(a)))); } return out; };
    const n = rot(0, 1, 0), top = n[1] * se + n[2] * ce > -0.05, rim = ring(rr, 0);
    if (bowl) { const low = ring(rr * 0.62, -4); g.poly(hull(rim.concat(low)), '#3a6ad0', (px, py) => { const q = g.wy(py) - cy; return q > 3 ? 2 : q > 1 ? 3 : 4; }, id); g.poly(rim, '#e8eef8', top ? 3 : 2, id); for (let k = 0; k < 20; k++) { const a = rim[k], b = rim[(k + 1) % 20]; g.line(a[0], a[1], b[0], b[1], '#2a4aa0', 3, 0.7, id); }
      g.poly(ring(rr * 0.55, -1.6), '#c8d4e8', 2, id); return; }
    g.poly(rim, top ? '#f6f2ea' : '#c8c0b0', (px, py) => (top ? (g.wx(px) - cx + (g.wy(py) - cy) < -3 ? 5 : 4) : 2), id);
    for (let k = 0; k < 20; k++) { const a = rim[k], b = rim[(k + 1) % 20]; g.line(a[0], a[1], b[0], b[1], col, 3, 1.0, id); }
    if (top) { const inner = ring(rr * 0.68, 0.01); for (let k = 0; k < 20; k += 2) { const a = inner[k], b = inner[(k + 1) % 20]; g.line(a[0], a[1], b[0], b[1], col, 4, 0.5, id); }
      for (let k = 0; k < 3; k++) { const a = psi + k * TAU / 3, f = pr(rot(rr * 0.4 * Math.cos(a), 0.02, rr * 0.4 * Math.sin(a))); g.ell(f[0], f[1], 1.3, 1.0, col, 3, id); g.rect(f[0] - 0.35, f[1] - 0.35, 0.7, 0.7, '#f4b81a', 5, id); } }
  }

  function shadeEll(b, cx, cy, rx, ry, k) { const ya = Math.max(0, Math.floor(cy - ry)), yb = Math.min(b.H, Math.ceil(cy + ry)); for (let y = ya; y < yb; y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) >= 1) continue; const hw = rx * Math.sqrt(1 - dy * dy), xa = Math.max(0, Math.round(cx - hw)), xb = Math.min(b.W, Math.round(cx + hw));
    for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } }
  function brighten(b, g, pts, k) { const P = pts.map(([x, y]) => [g.X(x), g.Y(y)]), ya = Math.max(0, Math.floor(Math.min(...P.map((q) => q[1])))), yb = Math.min(b.H, Math.ceil(Math.max(...P.map((q) => q[1]))));
    for (let y = ya; y < yb; y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if ((a[1] <= yc) !== (c[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); } xs.sort((u, v) => u - v);
      for (let j = 0; j + 1 < xs.length; j += 2) { const xa = Math.max(0, Math.round(xs[j])), xb = Math.min(b.W, Math.round(xs[j + 1])); for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } } }

  Stage.run({
    slug: 'spinning-plates', title: 'SPINNING PLATES', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.2], levels: LV,
    hint: { type: 'tap', x: 180, y: 300 }, uiColors: { edge: '#f4b81a', text: '#ffffff', panel: 'rgba(70, 14, 20, 0.92)', dim: '#a87a7a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, react: 0, shards: [] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d); w.react = 0; w.shards = []; pressed = null;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the theatre: the painted starry backdrop, the curtains and valance, the stage boards, the pit and the stalls ----------
    paint(G, w, b, g, s) {
      g.rect(0, 30, WW, FLOOR - 26, '#2a3aa0', (px, py) => { const y = g.wy(py); return y < 70 ? 2 : y < 120 ? 3 : 4; });
      for (let i = 0; i < 40; i++) { const x = 12 + HD.hash(i, 3) * 156, y = 40 + HD.hash(i, 5) * 130, r = 0.6 + HD.hash(i, 7) * 1.2; g.rect(x - r, y - 0.3, r * 2, 0.6, '#f4c83a', 4); g.rect(x - 0.3, y - r, 0.6, r * 2, '#f4c83a', 4); }
      g.ell(132, 70, 16, 16, '#f8e8a0', 4); g.ell(139, 64, 13, 13, '#2a3aa0', 3);      // a painted crescent moon
      g.poly([[12, FLOOR - 4], [12, 176], [40, 160], [70, 172], [100, 156], [130, 170], [168, 158], [168, FLOOR - 4]], '#1e6a5a', (px, py) => (g.wy(py) < 172 ? 4 : 3));
      g.rect(0, FLOOR - 8, WW, 16, '#c8884a', (px, py) => { const y = g.wy(py), x = g.wx(px); return y < FLOOR - 7 ? 5 : ((x + (y - FLOOR) * (x - 90) * 0.06) % 12 + 12) % 12 < 0.8 ? 2 : 3; });
      g.rect(0, FLOOR + 4, WW, 4, '#e8a85a', (px, py) => (g.wy(py) > FLOOR + 6 ? 5 : 4)); g.rect(0, FLOOR + 8, WW, 3, '#7a4a2a', 2); g.rect(0, FLOOR + 11, WW, 14, '#2a2024', 1);
      // the stalls: rows of heads in the dark, hats here and there
      [[238, 15, 5.4, 8], [264, 17, 6.6, 0], [298, 21, 8.6, 10]].forEach(([y, dx, r, off], row) => { for (let x = -4 + off; x < WW + 10; x += dx) { const k = Math.floor(x * 7 + row * 13) % 5;
        const hc = ['#4a3e66', '#3e4a5e', '#5a4048', '#3a4a4a'][k % 4]; g.ell(x, y + r * 1.6, r * 1.9, r * 1.1, '#34344e', (px, py, nx, ny) => (ny < -0.7 ? 3 : 2)); g.ell(x, y, r, r * 1.1, hc, (px, py, nx, ny) => (ny < -0.55 ? 4 : nx * 0.3 - ny * 0.5 > 0.2 ? 3 : 2));
        if (k === 0) { g.rect(x - r * 0.8, y - r * 1.9, r * 1.6, r * 1.1, '#2a2a3a', (px, py) => (g.wy(py) < y - r * 1.75 ? 3 : 2)); g.rect(x - r * 1.3, y - r * 0.9, r * 2.6, r * 0.3, '#2a2a3a', 2); } else if (k === 2) g.ell(x, y - r * 0.9, r * 0.5, r * 0.5, hc, 3); } });
      // the side curtains in velvet folds, the scalloped valance with its gold fringe, the gold arch
      [[0, 11], [169, 180]].forEach(([a, bx]) => g.rect(a, 26, bx - a, FLOOR - 18, '#b8202e', (px, py) => { const x = g.wx(px), f = Math.sin(x * 1.1); return f > 0.5 ? 4 : f < -0.5 ? 2 : 3; }));
      g.rect(0, 0, WW, 26, '#b8202e', (px, py) => { const x = g.wx(px), f = Math.sin(x * 0.7); return f > 0.55 ? 4 : f < -0.55 ? 2 : 3; });
      for (let x = 0; x < WW; x += 18) g.ell(x + 9, 26, 9.4, 5, '#b8202e', (px, py, nx, ny) => (ny > 0.4 ? 2 : nx > 0.3 ? 4 : 3));
      for (let x = 0; x < WW; x += 2) { const y = 26 + Math.sqrt(Math.max(0, 1 - Math.pow((((x % 18) + 18) % 18 - 9) / 9.4, 2))) * 5; g.rect(x, y, 1.2, 2.4, '#f4b81a', x % 4 ? 4 : 5); }
      g.rect(0, 0, WW, 3, '#d8a02a', 5); [[11, 13], [167, 169]].forEach(([a, bx]) => g.rect(a, 30, bx - a, FLOOR - 22, '#d8a02a', 4));
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in; w.react -= dt; w.shards = w.shards.filter((q) => (q.t -= dt) > 0);
      if (G.punch) return;
      const ev = []; step(st, d, { tapX: I.pressed && G.mode === 'play' ? I.wx : null }, ev);
      ev.forEach((e) => {
        if (e === 'order') G.sfx('order');
        else if (e === 'spin') { G.sfx('whirr'); G.add(10 * G.level); }
        else if (e === 'save') { const pl = st.poles[st.p.at] || null; G.sfx('save'); G.sfx('whirr'); G.add(60 * G.level, st.p.x + 6, FLOOR - 100); G.float('SAVE!', st.p.x + 6, FLOOR - 112, 'gold'); }
        else if (e === 'bump') G.sfx('bump');
        else if (e === 'clap') { G.sfx('clap'); G.add(100 * G.level, 90, 150); G.float('BRAVO!', 90, 160, 'gold'); w.react = 1.6; G.gain(1); }
        else if (e.startsWith('crash:')) { const pl = st.poles[+e.slice(6)], x = pl.x + pl.dir * 20; G.sfx('crash'); G.burst(x, FLOOR - 2, 16, ['white', pl.col, 'cream'], 90, 300, 1.3); w.shards.push({ x, t: 1.6, col: pl.col });
          G.hurt('CRASH!'); if (G.mode === 'play') G.closeUp(x, FLOOR - 16, 3.2, 0.35); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, p = st.p;
      // the light: a warm wash on the stage, the follow-spot on Marco, a small light on each plate, the footlights
      { const sx = p.x + 3, top = [sx + 26, 30]; brighten(b, g, [[top[0] - 4, top[1]], [top[0] + 4, top[1]], [sx + 15, FLOOR - 1], [sx - 15, FLOOR - 1]], 1); shadeEll(b, g.X(sx), g.Y(FLOOR - 0.5), 16 * g.K, 4.4 * g.K, 1); }
      // the pit: the conductor's baton keeping time, two music-stand lamps
      [[56, 1], [124, 1]].forEach(([x]) => { g.rect(x - 4, FLOOR + 14, 8, 1.6, '#ffd890', 5, 0, 1); shadeEll(b, g.X(x), g.Y(FLOOR + 15), 7 * g.K, 2.4 * g.K, 1); });
      { const a = -0.6 + Math.sin(t * 5.2) * 0.7; g.ell(90, FLOOR + 22, 9, 5, '#1a1a26', 1); g.ell(90, FLOOR + 15, 3.6, 3.8, '#22222e', 1); g.line(94, FLOOR + 17, 94 + Math.cos(a) * 9, FLOOR + 17 + Math.sin(a) * 6, 'white', 4, 0.5); }
      // the poles and their plates
      st.poles.forEach((pl, i) => { const ty = FLOOR - pl.h, w2 = clamp((0.55 - pl.s) / 0.55, 0, 1), tilt = 0.04 + 0.62 * Math.pow(w2, 1.4), wig = pl.wig > 0 ? Math.sin(t * 50) * pl.wig * 2.4 : 0, sway = Math.sin(tilt) * Math.cos(pl.phi) * 2 + wig;
        g.line(pl.x, FLOOR - 1, pl.x + sway, ty, '#c8c8d8', 4, 0.75); g.line(pl.x + 0.3, FLOOR - 1, pl.x + sway + 0.3, ty, '#8a8aa0', 2, 0.3); g.ell(pl.x, FLOOR - 0.6, 2.4, 0.9, '#5a5a6a', 3);
        if (pl.gone > 0) return;
        if (pl.fall > 0) { const u = pl.fall / 0.5; plate(g, pl.x + pl.dir * u * 20, ty + u * u * (FLOOR - 3 - ty), 0.4 + u * 1.0, pl.phi, pl.psi, pl.col, pl.bowl, G.id()); return; }
        plate(g, pl.x + sway, ty - 0.6, tilt, pl.phi, pl.psi, pl.col, pl.bowl, G.id());
        if (pl.s < 0.22 && Math.floor(t * 6) % 2 === 0) { g.ell(pl.x, ty - 14, 3.2, 3.6, '#e8303e', 4, 0, 1); g.rect(pl.x - 0.5, ty - 16.4, 1, 3, 'white', 5, 0, 1); g.rect(pl.x - 0.5, ty - 12.4, 1, 1, 'white', 5, 0, 1); }
        const qi = st.q.indexOf(i); if (qi >= 0) { g.ell(pl.x, ty - 24, 3.6, 3.6, '#f4b81a', 5, 0, 1); HD.btext(b, String(qi + 1), g.X(pl.x), g.Y(ty - 24) - 3, '#3a1a0a', 0, 'c'); } });
      w.shards.forEach((q) => { for (let k = 0; k < 6; k++) { const x = q.x - 7 + k * 2.6 + Math.sin(k * 3) * 1.4; g.poly([[x, FLOOR - 1], [x + 1.6, FLOOR - 2.4], [x + 2.4, FLOOR - 0.6]], k % 2 ? 'white' : q.col, 4); } });
      // Fifi the poodle in her tutu
      if (d.dog) { const x = dogX(st.t), dir = dogDir(st.t), y = FLOOR - 4, f = Math.floor(t * 10) % 2; [[-2.4, f], [2.4, 1 - f]].forEach(([dx, up]) => g.line(x + dx, y + 1, x + dx + (up ? 0.8 : -0.4) * dir, y + 4, 'white', 3, 0.7));
        g.ell(x, y, 4, 2.8, 'white', (px, py, nx, ny) => (ny < -0.3 ? 5 : 4)); g.ell(x, y + 0.8, 5.2, 1.4, '#ff8ac8', 4); g.ell(x + dir * 4.4, y - 3.2, 2.4, 2.4, 'white', 5); g.ell(x + dir * 6.4, y - 2.6, 1.2, 0.9, 'white', 4); g.ell(x - dir * 4.6, y - 2.4, 1.4, 1.4, 'white', 5);
        g.rect(x + dir * 5 - 0.3, y - 3.8, 0.7, 0.7, 'ink', 0); g.ell(x + dir * 3.8, y - 5, 1.2, 1.4, 'white', 4); }
      // the Great Marco
      { const busy = p.busy > 0, running = !busy && st.q.length > 0, sad = G.hurtT > 0, ex = busy ? 'hope' : w.react > 0 ? 'smile' : 'calm';
        PP.draw(b, g.X(p.x), g.Y(FLOOR), MARCO, { K: g.K * 1.05, id: G.id(), expr: ex, look: busy ? 0.7 : p.dir * 0.5, side: busy ? 1 : p.dir, walk: running ? p.run * 4 : null,
          arms: busy ? [[0.8, 0.6], [2.3 + Math.sin(t * 40) * 0.15, 0.5]] : w.react > 0 ? [[2.5, 0.3], [2.5, 0.3]] : running ? [[0.5, 0.8], [0.5, 0.8]] : [[1.3, 0.4], [1.3, 0.4]], breath: Math.sin(t * 2.4) > 0 }); }
      // the footlights in their shells
      for (let x = 10; x < WW; x += 16) { g.ell(x, FLOOR + 8.5, 3.4, 1.6, '#3a2a2a', 2); g.ell(x, FLOOR + 7.6, 1.8, 1.1, '#ffe8a0', 5, 0, 1); }
      // the house claps: hands go up in the stalls
      if (w.react > 0) for (let i = 0; i < 12; i++) { const x = 8 + i * 15 + (i % 2) * 6, y = 228 + (i % 3) * 26 - Math.abs(Math.sin(t * 14 + i)) * 3; g.ell(x - 2.2, y, 1.6, 2.2, '#3a3a52', 3); g.ell(x + 2.2, y, 1.6, 2.2, '#3a3a52', 3); }
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe0a0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got, rows = ['0101010', '0101010', '1111110', '1111111', '0111111', '0011110']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + (k - 3) * 2 - 1, 6 + j * 2, 2, 2, on ? '#f4b81a' : '#5a2a2e'); })); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a2a2e'); })); }
      ui.px(120, 26, 120, 6, '#1a0608'); ui.px(121, 27, 118 * Math.min(1, st.ap), 4, '#f4b81a'); ui.text('APPLAUSE', 180, 36, '#ffe0a0');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0608'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#f4b81a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(70, 470, 220, 18, 'rgba(70, 14, 20, 0.88)', '#f4b81a'); ui.text('TAP A POLE BEFORE ITS PLATE STOPS', 180, 476, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(70, 14, 20, 0.92)', '#f4b81a');
      ui.text('A STANDING OVATION!', 180, 244, '#f4b81a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0c0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#f4b81a'); ui.text(d.line, 180, 352, '#ffe0c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(70, 14, 20, 0.9)', '#f4b81a');
      ui.big('SPINNING', 180, 164, 30, '#ffffff', '#f4b81a'); ui.big('PLATES', 180, 196, 28, '#ffffff', '#ff6a5a'); ui.text('THE GREAT MARCO, TONIGHT ONLY', 180, 232, '#ffe0c0');
      ui.text('TAP A POLE TO SPIN ITS PLATE', 180, 254, '#ffffff'); ui.text('A SLOW PLATE WOBBLES, THEN FALLS', 180, 268, '#ffffff'); ui.text('EVERY CLAP BRINGS ANOTHER POLE', 180, 286, '#f4b81a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#ffe0c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(70, 14, 20, 0.92)', '#f4b81a');
      ui.big(G.won ? 'EIGHT PLATES!' : 'THE CURTAIN FALLS', 180, 220, 22, '#ffffff', G.won ? '#f4b81a' : '#c89a9a'); ui.text(G.won ? 'THE WHOLE HOUSE ON ITS FEET' : 'TOO MUCH BROKEN CHINA', 180, 264, '#ffe0c0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4b81a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (pressed) { const r = { down: false, x: pressed[0], y: pressed[1] }; pressed = null; return r; }
      if (o.punch || !o.st) return { down: false };
      const st = o.st; if (st.q.length || st.p.busy > 0) return { down: false };
      let best = -1, bs = 1e9; st.poles.forEach((pl, i) => { if (pl.fall > 0 || pl.gone > 0 || pl.s > 0.8) return; const travel = Math.abs(standX(pl) - st.p.x) / SPEED + SPIN, slack = pl.s / pl.r - travel; if (slack < bs) { bs = slack; best = i; } });
      if (best < 0) return { down: false };
      const pl = st.poles[best]; pressed = [pl.x * 2, (FLOOR - pl.h) * 2]; return { down: true, x: pressed[0], y: pressed[1] };
    },
  });
})();
