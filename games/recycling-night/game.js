// RECYCLING NIGHT (arcade #15), new 13 Dec 2026 at the arcade quality bar. Midnight on a terraced street: from your third-floor balcony you
// lob the empties into the bottle banks below, sorted by colour. Swipe to throw: the length is how far out, the lean is the aim. A miss smashes
// and a window across the street lights up with an angry neighbour; four awake and the whole street is up.
// Five nights: the first bottle; sorting by colour; the fox; the banks across the road (night traffic); after the party.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.25, H = 36, F = 70, CY = 60, ZW = 44, GRAV = 50, KZ = 0.45, KX = 0.45, LOB = 0.25, L0 = [0, 31, 2], HOLE = 2.2, BINY = 9, DT = 1 / 60;
  const COL = { green: '#2a9a4a', brown: '#a8641e', clear: '#d8eef4' };
  const LV = [
    { name: 'THE FIRST BOTTLE', line: 'SWIPE TO LOB IT IN THE BANK', goal: 5, time: 36, par: 18, bins: [['green', 0, 21]], hour: 0.1 },
    { name: 'SORT IT OUT', line: 'GREEN, BROWN AND CLEAR', goal: 6, time: 44, par: 24, bins: [['green', -18, 21], ['brown', 0, 21], ['clear', 18, 21]], hour: 0.14 },
    { name: 'THE FOX', line: 'HE LIKES TO SIT ON THE LIDS', goal: 6, time: 46, par: 26, bins: [['green', -18, 21], ['brown', 0, 21], ['clear', 18, 21]], fox: true, hour: 0.18 },
    { name: 'ACROSS THE ROAD', line: 'MIND THE NIGHT TRAFFIC', goal: 6, time: 48, par: 28, bins: [['green', -17, 41.6], ['brown', 0, 41.6], ['clear', 17, 41.6]], cars: true, hour: 0.22 },
    { name: 'AFTER THE PARTY', line: 'SO MANY EMPTIES', goal: 8, time: 56, par: 36, bins: [['green', -17, 21], ['brown', 17, 21], ['clear', 0, 41.6]], fox: true, cars: true, hour: 0.26 },
  ];
  S.defineSfx('lob', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.05, bp: 1400, q: 0.8 }]);
  S.defineSfx('clink', [{ type: 'triangle', f0: 1800, f1: 1800, at: 0, dur: 0.06, vol: 0.07 }, { type: 'triangle', f0: 2400, f1: 2400, at: 0.06, dur: 0.12, vol: 0.05 }, { type: 'noise', at: 0.02, dur: 0.1, vol: 0.05, bp: 3000, q: 2 }]);
  S.defineSfx('smash', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.24, bp: 4200, q: 0.9 }, { type: 'square', f0: 2600, f1: 1900, at: 0, dur: 0.05, vol: 0.06 }, { type: 'square', f0: 3300, f1: 2800, at: 0.07, dur: 0.05, vol: 0.05 }, { type: 'square', f0: 2100, f1: 1700, at: 0.15, dur: 0.06, vol: 0.04 }]);
  S.defineSfx('wrong', [{ type: 'square', f0: 220, f1: 200, at: 0, dur: 0.14, vol: 0.06 }, { type: 'square', f0: 180, f1: 160, at: 0.16, dur: 0.2, vol: 0.06 }]);
  S.defineSfx('quiet', [{ type: 'sawtooth', f0: 260, f1: 200, at: 0, dur: 0.18, vol: 0.08, bp: 900 }, { type: 'sawtooth', f0: 300, f1: 180, at: 0.22, dur: 0.24, vol: 0.08, bp: 900 }]);
  S.defineSfx('yelp', [{ type: 'sawtooth', f0: 900, f1: 1400, at: 0, dur: 0.08, vol: 0.07, bp: 1600 }, { type: 'sawtooth', f0: 1300, f1: 700, at: 0.08, dur: 0.14, vol: 0.06, bp: 1600 }]);
  S.defineSfx('alarm', [0, 0.25, 0.5, 0.75, 1.0].map((at, k) => ({ type: 'square', f0: k % 2 ? 700 : 950, f1: k % 2 ? 700 : 950, at, dur: 0.22, vol: 0.05 })));
  S.defineSfx('car', [{ type: 'noise', at: 0, dur: 0.9, vol: 0.05, bp: 300, q: 0.6, att: 0.3 }]);
  const NEIGH = [
    { skin: 'skin', hair: ['white', 3], hairStyle: 'bun', top: 'blouse', c: ['#ffb0c8', 4], hat: 'scarf', hc: ['#ff8ab0', 3], iris: 'wood' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'bald', top: 'tee', c: ['white', 4], sleeves: 'short', tache: true, iris: 'wood' },
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'long', top: 'tee', c: ['#8ac8ff', 4], iris: 'sp1' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'curls', top: 'shirt', c: ['#c8a8ff', 4], iris: 'wood' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'tee', c: ['#ffd02a', 4], sleeves: 'short', iris: 'wood' },
    { skin: '#e0b088', hair: ['#d8783a', 3], hairStyle: 'bob', top: 'blouse', c: ['#9ae0a0', 4], iris: 'rock' },
  ];
  const proj = (X, Y, Z) => { const s = F / Math.max(0.5, Z); return [80 + X * s, CY + (H - Y) * s, s]; };
  const ground = (x, y) => { if (y <= CY + 0.01) return null; const Z = F * H / (y - CY); return [(x - 80) * Z / F, Z]; };
  const wallAt = (x, y) => [(x - 80) * ZW / F, H - (y - CY) * ZW / F];
  const LAMPS = [[30, 23.6], [-36, 39.6], [42, 39.6]];
  const hsh = (a, c) => { let h = (a * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const WINS = []; [[14, 23], [28, 37], [42, 50]].forEach(([y0, y1], fl) => [-42, -28, -14, 0, 14, 28, 42].forEach((X, k) => { if (fl === 0 && (k === 1 || k === 2)) return; WINS.push({ X, y0, y1, hw: 3.8, spec: NEIGH[(k + fl * 3) % NEIGH.length], baby: fl === 1 && k === 4 }); }));
  const step = (c) => { c.vy -= GRAV * DT; c.X += c.vx * DT; c.Y += c.vy * DT; c.Z += c.vz * DT; c.r += c.spin * DT; };
  const quad = (g, X0, X1, Y0, Y1, Z, ramp, sh, id, em) => g.poly([proj(X0, Y0, Z), proj(X1, Y0, Z), proj(X1, Y1, Z), proj(X0, Y1, Z)].map((p) => [p[0], p[1]]), ramp, sh, id, em);
  const DEF = {};
  let plan = null;

  function bottle(g, b, x, y, s, col, r, G) { const id = G.id(), cs = Math.cos(r), sn = Math.sin(r), pt = (u, v) => [x + (u * cs - v * sn) * s, y + (u * sn + v * cs) * s];
    g.poly([pt(-0.7, 1.6), pt(0.7, 1.6), pt(0.7, -0.6), pt(0.3, -1.2), pt(0.3, -2.2), pt(-0.3, -2.2), pt(-0.3, -1.2), pt(-0.7, -0.6)], COL[col], 4, id); g.poly([pt(0.15, 1.2), pt(0.45, 1.2), pt(0.45, -0.4), pt(0.15, -0.4)], 'white', 5, id); g.poly([pt(-0.65, 0.2), pt(0.65, 0.2), pt(0.65, 0.9), pt(-0.65, 0.9)], col === 'clear' ? '#ff8a6a' : 'cream', 4, id); b.outline(id); }

  Object.assign(DEF, {
    slug: 'recycling-night', title: 'RECYCLING NIGHT', lives: 3, world: { W: WW, H: WH }, scales: [KP, 4.5], levels: LV, far: true, night: true, timeMsg: 'TIME!',
    hint: { type: 'swipe', x: 180, y: 560, x2: 180, y2: 420 }, uiColors: { edge: '#ffb050', text: '#fff4e0', panel: 'rgba(14, 18, 40, 0.9)', dim: '#4a5070' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { fly: [], shards: [], lit: [], cur: null, readyT: 0.5, n: 0, fox: null, cars: [], carT: 1, flash: null, throwT: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.fly = []; w.shards = []; w.lit = WINS.map(() => 0); w.awake = 0; w.closed = 0; w.cur = null; w.readyT = 0.6; w.n = 0; w.cars = []; w.carT = 1.2; w.flash = null; plan = null; DEF.timeMsg = 'TIME!';
      w.fox = d.fox ? { X: -30, Z: 17, tx: 0, tz: 18, sit: -1, sitT: 0, t: 0, yelp: 0 } : null;
      const h = HD.hourKeys(d.hour, 'night'); h.cold = h.cold.slice(0, 4).concat([0.16]); G.mood.night = 1; G.mood.hour = h; G.mood.dim = -1; G.mood.warmLut = null; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the street, drawn once: the terrace opposite (brick, sash windows, the corner shop), the road, both pavements, the bottle banks ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], W0 = b.W, H0 = b.H, R = b.R, Sh = b.S, ri = (c) => HD.RI[c], rB = ri('#c0604a'), rBl = ri('#e8945a'), rM = ri('#c8a898'), rP = ri('#86869a'), rPl = ri('#b89a78'), rK = ri('#c0bcc8'), rKl = ri('#e0ccaa'), rT = ri('#46485e'), rTl = ri('#6e5e58'), rL = ri('#e8e4d8'), rShop = ri('#d8f0f4'), rSign = ri('#3ac8a8'), rDoor = ri('#2a3a6a'), rCor = ri('#d8d0c8');
      const lit = (X, Z) => { let m = 9; for (const [lx, lz] of LAMPS) { const dd = Math.hypot((X - lx) / 9, (Z - lz) / 5); if (dd < m) m = dd; } return m < 0.55 ? 2 : m < 1 ? 1 : 0; };
      for (let py = 0; py < H0; py++) { const y = (py + 0.5) / s; for (let px = 0; px < W0; px++) { const x = (px + 0.5) / s, i = py * W0 + px; let r = -1, v = 0; const [X, Y] = wallAt(x, y);
        if (Y >= 0 && Y <= 52) { const fy = Y / 2.3 - Math.floor(Y / 2.3), fx0 = (X + (Math.floor(Y / 2.3) % 2) * 2.2) / 4.4, mort = fy < 0.14 || (fx0 - Math.floor(fx0)) < 0.06; let lw = 0; for (const [lx, lz] of LAMPS) if (lz > 30) { const dd = Math.hypot((X - lx) / 10, (Y - 24) / 9); if (dd < 1) lw = Math.max(lw, dd < 0.55 ? 2 : 1); }
          r = mort ? rM : lw ? rBl : rB; v = mort ? 2 : lw === 2 ? 4 : 3; if (Y > 50.6) { r = rCor; v = 4; } else if (Y > 50) { r = rCor; v = 2; } if (Y < 1) { r = rK; v = 2; } if (Math.abs(Y - 26) < 0.5 || Math.abs(Y - 40) < 0.5) { r = rCor; v = 3; }
          if (Y > 1 && Y < 10.5 && X > -42 && X < -12) { r = rShop; v = (X > -40 && X < -14 && Y > 2 && Y < 9) ? (Math.floor(Y * 1.2) % 3 === 0 ? 3 : 5) : 2; } if (Y > 10.5 && Y < 13 && X > -42 && X < -12) { r = rSign; v = 3; }
          if (Y > 0.5 && Y < 10 && (Math.abs(X - 4) < 3 || Math.abs(X - 30) < 3 || Math.abs(X - 46) < 3)) { const dc = Math.abs(X - 4) < 3 ? rDoor : Math.abs(X - 30) < 3 ? ri('#d8343a') : ri('#e8b82a'); r = dc; v = Math.abs(X - 4) < 2.6 || Math.abs(X - 30) < 2.6 || Math.abs(X - 46) < 2.6 ? 3 : 4; } }
        else if (Y < 0) { const gz = ground(x, y); if (gz) { const [GX, Z] = gz, L = lit(GX, Z);
          if (Z < 23) { const jx = GX / 5 - Math.floor(GX / 5), jz = Z / 4 - Math.floor(Z / 4), pub = Z < 16.5 && ((GX + 70) % 26) < 14 - (16.5 - Z) * 0.6 && ((GX + 70) % 26) > (16.5 - Z) * 0.6; r = pub ? ri('#e8a868') : L ? rPl : rP; v = jx < 0.05 || jz < 0.06 ? 2 : pub ? (Z < 14 ? 4 : 3) : L === 2 ? 4 : 3; }
          else if (Z < 24.2) { r = L ? rKl : rK; v = Z < 23.4 ? 4 : 2; } else if (Z < 38) { r = L ? rTl : rT; v = L === 2 ? 4 : 3; if (Math.abs(Z - 31) < 0.35 && (GX / 12 - Math.floor(GX / 12)) < 0.5) { r = rL; v = 4; } }
          else if (Z < 39.2) { r = L ? rKl : rK; v = Z < 38.4 ? 4 : 2; } else { const jx = GX / 5 - Math.floor(GX / 5), jz = Z / 4 - Math.floor(Z / 4); r = L ? rPl : rP; v = jx < 0.05 || jz < 0.06 ? 2 : L === 2 ? 4 : 3; } } }
        R[i] = r; Sh[i] = v; b.EM[i] = 0; b.ID[i] = 0; } }
      // the sash windows of the terrace opposite, dark and asleep, the lamplight caught in the glass
      WINS.forEach((wn) => { quad(g, wn.X - wn.hw - 0.6, wn.X + wn.hw + 0.6, wn.y0 - 0.9, wn.y1 + 0.5, ZW, 'white', 4); quad(g, wn.X - wn.hw, wn.X + wn.hw, wn.y0, wn.y1, ZW, '#34407a', 2); quad(g, wn.X - wn.hw, wn.X + wn.hw, (wn.y0 + wn.y1) / 2 - 0.25, (wn.y0 + wn.y1) / 2 + 0.25, ZW, 'white', 4); quad(g, wn.X - 0.2, wn.X + 0.2, wn.y0, wn.y1, ZW, 'white', 4); quad(g, wn.X + 0.8, wn.X + 2.4, wn.y0 + 0.8, wn.y1 - 1, ZW, '#5a6aa8', 3); quad(g, wn.X - wn.hw - 0.4, wn.X + wn.hw + 0.4, wn.y0 - 1.6, wn.y0 - 0.9, ZW, '#d8d0c8', 3); if (hsh(Math.round(wn.X), Math.round(wn.y0)) < 0.5) { quad(g, wn.X - wn.hw, wn.X + wn.hw, wn.y0 - 2.8, wn.y0 - 1.6, ZW, '#9a5a3a', 3); for (let k = 0; k < 5; k++) { const [fx2, fy2, fs2] = proj(wn.X - wn.hw + 0.8 + k * 1.6, wn.y0 - 1.2, ZW); g.ell(fx2, fy2, 0.8 * fs2, 0.7 * fs2, k % 2 ? '#ff4a6a' : '#ffd84a', 4); } } });
      // chimneys on the roofline
      for (let k = -3; k <= 3; k++) { quad(g, k * 21 - 2.4, k * 21 + 2.4, 50.6, 56, ZW, '#9a5048', 3); quad(g, k * 21 - 3, k * 21 + 3, 56, 57, ZW, '#d8d0c8', 4); }
      // the bottle banks: round-topped, coloured, each with a round hole on top
      d.bins.forEach(([c, X, Z]) => { const id = G.id(), cc = c === 'clear' ? '#e8f0f4' : c === 'green' ? '#3aa858' : '#c8803a'; quad(g, X - 4.4, X + 4.4, 0, 7, Z - 2, cc, 4, id); quad(g, X + 2.4, X + 4.4, 0, 7, Z - 2, cc, 3, id);
        g.poly([proj(X - 4.4, 7, Z - 2), proj(X + 4.4, 7, Z - 2), proj(X + 4, BINY, Z), proj(X - 4, BINY, Z)].map((p) => [p[0], p[1]]), cc, 5, id); g.poly([proj(X - 4, BINY, Z), proj(X + 4, BINY, Z), proj(X + 4.4, 7, Z + 2), proj(X - 4.4, 7, Z + 2)].map((p) => [p[0], p[1]]), cc, 4, id);
        quad(g, X - 4.4, X + 4.4, 3, 4.6, Z - 2, 'white', 4, id); const [hx, hy, hs] = proj(X, BINY, Z); g.ell(hx, hy, HOLE * hs, HOLE * hs * 0.5, 'ink', 1, id); g.ell(hx, hy - HOLE * hs * 0.12, HOLE * hs * 0.9, HOLE * hs * 0.3, '#1a1a2a', 0, id); b.outline(id);
        const [lx, ly] = proj(X, 3.8, Z - 2); HD.btext(b, c.toUpperCase(), g.X(lx), g.Y(ly) - 2, c === 'clear' ? '#3a6a8a' : 'white', c === 'clear' ? 2 : 5, 'c'); });
      // lamp posts at the kerbs
      LAMPS.forEach(([X, Z]) => { const [x0, y0, s0] = proj(X, 0, Z), [x1, y1] = proj(X, 26, Z); g.line(x0, y0, x1, y1, '#3a3a4a', 2, Math.max(0.6, 0.45 * s0)); g.line(x1, y1, x1 - 1.4 * s0, y1, '#3a3a4a', 2, Math.max(0.5, 0.35 * s0)); });
    },
    far(G, w, b, cam, s) {
      for (let y = 0; y < 120; y += 2) b.rect(0, y, 360, 2, 'sky', y < 40 ? 1 : y < 80 ? 2 : 3);
      for (let i = 0; i < 40; i++) { const x = (i * 97) % 360, y = (i * 53) % 110; if ((G.t * 0.7 + i * 0.37) % 1 < 0.85) b.rect(x, y, 1, 1, 'white', 5, 0, 1); }
      b.ell(286, 30, 12, 12, '#fff8e0', 5, 0, 1); b.ell(281, 27, 10, 10, 'sky', 1);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; w.throwT -= dt;
      if (!w.cur) { w.readyT -= dt; if (w.readyT <= 0) { const cols = d.bins.map((q) => q[0]); w.cur = { col: w.n === 0 ? cols[0] : G.pick(cols) }; w.n++; } }
      if (w.cur && I.released && I.swipe && I.swipe.dy < -16) { const vz = Math.min(60, -I.swipe.dy / 2.25 * KZ), vx = I.swipe.dx / 2.25 * KX;
        w.fly.push({ col: w.cur.col, X: L0[0], Y: L0[1], Z: L0[2], vx, vy: vz * LOB, vz, r: 0, spin: (G.rand() - 0.5) * 10, done: 0 }); w.cur = null; w.readyT = 0.65; w.throwT = 0.25; G.sfx('lob'); }
      const wake = (n, why, x, y) => { let last = -1; for (let k = 0; k < n; k++) { const dark = w.lit.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (!dark.length) break; last = G.pick(dark); w.lit[last] = G.t; w.awake++; } G.sfx('quiet'); G.float(why, x, y, 'white');
        if (last >= 0 && !w.closed && w.awake < 4) { w.closed = 1; const wn = WINS[last], [wx, wy] = proj(wn.X, (wn.y0 + wn.y1) / 2, ZW); G.closeUp(wx, wy + 6, 4.5, 0.8); }      // the first one woken each night: the view closes in on their face
        if (w.awake >= 4 && G.mode === 'play') { DEF.timeMsg = 'THE WHOLE STREET IS UP!'; G.rt = G.limit; } };
      const smash = (c, x, y, z) => { c.done = 1; G.sfx('smash'); G.shake(1.5); for (let k = 0; k < 14; k++) w.shards.push({ X: x, Y: Math.max(0.2, y), Z: z, vx: (G.rand() - 0.5) * 26, vy: 6 + G.rand() * 18, vz: (G.rand() - 0.5) * 20, col: c.col, t: 0, rest: 0, ph: G.rand() * 6 }); };
      w.fly.forEach((c) => { if (c.done) return; const y0 = c.Y; step(c);
        // the night traffic: a bottle that meets a car sets its alarm off, and that wakes two
        for (const car of w.cars) if (Math.abs(c.X - car.X) < car.len / 2 && Math.abs(c.Z - car.Z) < 3.2 && c.Y < car.h) { const [px, py] = proj(c.X, c.Y, c.Z); smash(c, c.X, car.h, c.Z); G.sfx('alarm'); car.alarm = 3; wake(2, 'CAR ALARM!', px, py - 10); return; }
        // the fox on a lid
        const fx = w.fox; if (fx && Math.hypot(c.X - fx.X, c.Z - fx.Z) < 3 && c.Y < (fx.sit >= 0 ? BINY + 3 : 3.2) && c.Y > (fx.sit >= 0 ? BINY - 1 : -1)) { const [px, py] = proj(c.X, c.Y, c.Z); smash(c, c.X, c.Y, c.Z); G.sfx('yelp'); fx.yelp = 1; fx.sit = -1; fx.sitT = 1.5; fx.tx = fx.X + (G.rand() < 0.5 ? -20 : 20); wake(1, 'YELP!', px, py - 10); return; }
        // through the lid line: into a hole, onto a lid, or on by
        if (y0 >= BINY && c.Y < BINY) for (const [bc, BX, BZ] of d.bins) { const dh = Math.hypot(c.X - BX, (c.Z - BZ) * 1.0); const [px, py] = proj(BX, BINY, BZ);
          if (dh < HOLE) { c.done = 1; if (bc === c.col) { G.sfx('clink'); G.add(20 * G.level + (dh < 0.8 ? 10 : 0), px, py - 6); G.float(dh < 0.8 ? 'SWISH!' : 'CLINK!', px, py - 14, 'gold'); w.flash = { X: BX, Z: BZ, ok: 1, t: 0.6 }; G.gain(1); } else { G.sfx('wrong'); G.float('WRONG BANK!', px, py - 14, 'white'); w.flash = { X: BX, Z: BZ, ok: 0, t: 0.8 }; G.score = Math.max(0, G.score - 15); } return; }
          if (Math.abs(c.X - BX) < 4.4 && Math.abs(c.Z - BZ) < 2.2) { smash(c, c.X, BINY, c.Z); wake(1, 'CRASH!', px, py - 10); return; } }
        if (c.Y <= 0) { const [px, py] = proj(c.X, 0, c.Z); smash(c, c.X, 0, c.Z); wake(1, 'SMASH!', px, py - 10); } });
      w.fly = w.fly.filter((c) => !c.done);
      w.shards.forEach((p) => { p.t += dt; if (p.rest) return; p.vy -= GRAV * dt; p.X += p.vx * dt; p.Y += p.vy * dt; p.Z += p.vz * dt; if (p.Y <= 0) { p.Y = 0; p.rest = 1; } }); w.shards = w.shards.filter((p) => p.t < 9);
      if (w.flash) { w.flash.t -= dt; if (w.flash.t <= 0) w.flash = null; }
      // the fox trots round the banks and sits on a lid now and then
      const fx = w.fox; if (fx) { fx.t += dt; fx.sitT -= dt; fx.yelp = Math.max(0, fx.yelp - dt);
        if (fx.sit >= 0) { if (fx.sitT <= 0) { fx.sit = -1; fx.sitT = 1 + G.rand() * 1.5; fx.tx = G.rnd(-34, 34); fx.tz = G.rnd(15, 22.5); } }
        else { const dx = fx.tx - fx.X, dz = fx.tz - fx.Z, dl = Math.hypot(dx, dz); if (dl > 0.5) { fx.X += dx / dl * 14 * dt; fx.Z += dz / dl * 14 * dt; } else if (fx.sitT <= 0) { const near = d.bins.filter((q) => q[2] < 30); if (near.length && G.rand() < 0.6) { const q = G.pick(near); fx.tx = q[1]; fx.tz = q[2]; fx.goSit = 1; } else { fx.tx = G.rnd(-34, 34); fx.tz = G.rnd(15, 22.5); } fx.sitT = 0.6; }
          if (fx.goSit && dl < 0.6) { fx.goSit = 0; fx.sit = 1; fx.sitT = 2.2 + G.rand() * 1.5; } } }
      // night traffic
      if (d.cars) { w.carT -= dt; if (w.carT <= 0) { const dir = G.rand() < 0.5 ? 1 : -1, bus = G.rand() < 0.2; w.cars.push({ X: dir > 0 ? -70 : 70, Z: dir > 0 ? 27.6 : 34.6, v: dir * (bus ? 18 : 26), len: bus ? 30 : 15, h: bus ? 12 : 6, bus, col: bus ? '#d83a3a' : G.pick(['#ffc82a', '#3a6ad0', '#e8e8f0', '#2a2a3a']), alarm: 0 }); w.carT = G.rnd(1.8, 3.2); G.sfx('car'); }
        w.cars.forEach((car) => { car.X += car.v * dt; car.alarm = Math.max(0, car.alarm - dt); }); w.cars = w.cars.filter((car) => Math.abs(car.X) < 90); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, t = G.t;
      // streetlamp light on the pavements, warm windows where people are awake, the shop sign flickering
      LAMPS.forEach(([X, Z]) => { const [x1, y1, s1] = proj(X, 26, Z); g.ell(x1, y1, 1.6 * s1, 0.9 * s1, '#ffd890', 5, 0, 1); });
      { const [sx, sy] = proj(-27, 11.8, ZW); if (Math.floor(t * 7) % 23 !== 0) HD.btext(b, 'OPEN 24', g.X(sx), g.Y(sy) - 3, '#9affe0', 5, 'c'); }
      WINS.forEach((wn, i) => { if (!w.lit[i]) return; const age = t - w.lit[i]; quad(g, wn.X - wn.hw, wn.X + wn.hw, wn.y0, wn.y1, ZW, '#ffd27a', age < 0.15 ? 5 : 4, 0, 1);
        const [cx, cy, cs] = proj(wn.X, wn.y0, ZW), id = G.id(); b.clip = Math.ceil(g.Y(cy)); b.top = Math.floor(g.Y(proj(wn.X, wn.y1, ZW)[1]));
        PP.draw(b, g.X(cx - 0.6 * cs), g.Y(cy + 7.0 * cs), wn.spec, { K: g.s * cs * 0.56, id, expr: age < 0.6 ? 'worry' : 'angry', look: -0.2, blink: age > 0.6 && (t % 3) < 0.1, side: 1, arms: age > 0.8 && Math.floor(t * 3 + i) % 2 ? [[0.4, 0.6], [2.4, 0.6]] : [[0.4, 0.6], [0.4, 0.6]] });
        b.clip = 0; b.top = 0; quad(g, wn.X - wn.hw, wn.X - wn.hw + 1.4, wn.y0, wn.y1, ZW, '#e86a5a', 3); quad(g, wn.X + wn.hw - 1.4, wn.X + wn.hw, wn.y0, wn.y1, ZW, '#e86a5a', 3); 
        if (age < 1.6) { const [tx, ty] = proj(wn.X, wn.y1 + 1.2, ZW); HD.btext(b, wn.baby ? 'WAAAH!' : ['QUIET!', 'OI!', 'SHH!', 'HONESTLY!'][i % 4], g.X(tx), g.Y(ty), 'white', 5, 'c'); } });
      // the target bank's hole ringed in gold; a flash on the bank you hit
      const tgt = w.cur ? d.bins.find((q) => q[0] === w.cur.col) : null; if (tgt) { const [hx, hy, hs] = proj(tgt[1], BINY, tgt[2]); for (let a = 0; a < 18; a++) { if (a % 2) continue; const an = a / 18 * HD.TAU + t * 1.6; g.rect(hx + Math.cos(an) * (HOLE + 0.9) * hs - 0.5, hy + Math.sin(an) * (HOLE + 0.9) * hs * 0.62 - 0.5, 1, 1, 'gold', 5, 0, 1); } }
      if (w.flash) { const [hx, hy, hs] = proj(w.flash.X, BINY, w.flash.Z); g.ell(hx, hy, HOLE * hs * 1.6, HOLE * hs, w.flash.ok ? '#7aff8a' : '#ff4a32', 5, 0, 1); }
      // shards glinting where they fell
      w.shards.forEach((p) => { const [x, y, s] = proj(p.X, p.Y, p.Z), on = p.rest && (t * 3 + p.ph) % 2 < 0.25; g.rect(x - 0.35 * s, y - 0.35 * s, Math.max(0.6, 0.7 * s), Math.max(0.6, 0.5 * s), on ? 'white' : COL[p.col], on ? 5 : 4, 0, on ? 1 : 0); });
      // the fox
      if (w.fox) { const fx = w.fox, y0 = fx.sit >= 0 ? BINY : 0, [x, y, s] = proj(fx.X, y0, fx.Z), run = fx.sit < 0 && Math.floor(t * 10) % 2, id = G.id(), f = fx.tx > fx.X ? 1 : -1;
        if (fx.sit >= 0) { g.ell(x, y - 1.6 * s, 1.2 * s, 1.6 * s, '#e8783a', 4, id); g.ell(x, y - 3.4 * s, 1.1 * s, 1 * s, '#e8783a', 4, id); g.poly([[x - 1 * s, y - 4 * s], [x - 0.6 * s, y - 5.4 * s], [x - 0.2 * s, y - 4 * s]], '#e8783a', 4, id); g.poly([[x + 0.2 * s, y - 4 * s], [x + 0.6 * s, y - 5.4 * s], [x + 1 * s, y - 4 * s]], '#e8783a', 4, id); g.ell(x, y - 3 * s, 0.5 * s, 0.4 * s, 'white', 5, id); g.ell(x + 1.4 * s, y - 0.4 * s, 1.6 * s, 0.6 * s, '#e8783a', 3, id); g.rect(x + 2.6 * s, y - 0.8 * s, 0.8 * s, 0.7 * s, 'white', 5, id); }
        else { g.ell(x, y - 1.4 * s, 2 * s, 0.9 * s, '#e8783a', 4, id); g.ell(x + f * 2 * s, y - 2 * s, 0.9 * s, 0.8 * s, '#e8783a', 4, id); g.poly([[x + f * 1.6 * s, y - 2.6 * s], [x + f * 1.9 * s, y - 3.6 * s], [x + f * 2.3 * s, y - 2.6 * s]], '#e8783a', 4, id); g.ell(x - f * 2.6 * s, y - 1.6 * s, 1.4 * s, 0.6 * s, '#e8783a', 3, id); g.rect(x - f * 3.8 * s, y - 1.9 * s, 0.7 * s, 0.6 * s, 'white', 5, id); [-1, 1].forEach((k) => g.rect(x + k * 1.2 * s, y - (run && k > 0 ? 0.9 : 0.6) * s, 0.4 * s, 0.6 * s, 'ink', 1, id)); }
        if (fx.yelp > 0) g.rect(x - 0.3 * s, y - 7 * s, 0.6 * s, 1.4 * s, '#ff4a32', 5, 0, 1); b.outline(id); }
      // the night traffic, far lane first
      w.cars.slice().sort((a, c) => c.Z - a.Z).forEach((car) => { const id = G.id(), L = car.len / 2; quad(g, car.X - L, car.X + L, 0.8, car.h * 0.55, car.Z - 3, car.col, 3, id); g.poly([proj(car.X - L, car.h * 0.55, car.Z - 3), proj(car.X + L, car.h * 0.55, car.Z - 3), proj(car.X + L * 0.8, car.h, car.Z), proj(car.X - L * 0.8, car.h, car.Z)].map((p) => [p[0], p[1]]), car.col, 4, id);
        if (car.bus) for (let k = 0; k < 6; k++) quad(g, car.X - L + 2 + k * 4.6, car.X - L + 5.6 + k * 4.6, car.h * 0.6, car.h * 0.88, car.Z - 2.2, '#ffe0a0', 4, id, 1); else quad(g, car.X - L * 0.5, car.X + L * 0.5, car.h * 0.6, car.h * 0.92, car.Z - 2, '#2a3a5a', 2, id);
        if (car.col === '#ffc82a') { const [tx, ty, ts] = proj(car.X, car.h + 0.8, car.Z); g.rect(tx - 1.6 * ts, ty - 0.6 * ts, 3.2 * ts, 1.2 * ts, '#ffe08a', 5, id, 1); }
        [-L * 0.6, L * 0.6].forEach((ox) => { const [wx, wy, ws] = proj(car.X + ox, 1.2, car.Z - 3.1); g.ell(wx, wy, 1.3 * ws, 1.0 * ws, 'ink', 1, id); }); const [hx, hy, hs] = proj(car.X + Math.sign(car.v) * L, 2.2, car.Z - 2); g.ell(hx, hy, 0.9 * hs, 0.7 * hs, '#fff4c0', 5, id, 1);
        if (car.alarm > 0 && Math.floor(t * 6) % 2) { const [ax, ay, as] = proj(car.X, car.h * 0.5, car.Z - 3); g.ell(ax - L * as * 0.8, ay, 0.8 * as, 0.8 * as, '#ff9a2a', 5, 0, 1); g.ell(ax + L * as * 0.8, ay, 0.8 * as, 0.8 * as, '#ff9a2a', 5, 0, 1); } b.outline(id); });
      // bottles in the air, spinning, each with its shadow on the ground below
      w.fly.slice().sort((a, c) => c.Z - a.Z).forEach((c) => { const [gx, gy, gs] = proj(c.X, 0, c.Z); g.ell(gx, gy, 0.9 * gs, 0.4 * gs, 'ink', 1); const [x, y, s] = proj(c.X, c.Y, c.Z); bottle(g, b, x, y, Math.min(s, 6.4), c.col, c.r, G); });
      // while you aim: where the throw starts out
      const I = G.in; if (w.cur && I.down && I.dy < -10 && G.mode === 'play') { const c = { X: L0[0], Y: L0[1], Z: L0[2], vx: I.dx / 2.25 * KX, vz: Math.min(60, -I.dy / 2.25 * KZ), r: 0, spin: 0 }; c.vy = c.vz * LOB; for (let k = 1; k <= 30; k++) { step(c); if (k % 4 === 0) { const [x, y] = proj(c.X, c.Y, c.Z); g.rect(x - 0.5, y - 0.5, 1, 1, 'white', 5, 0, 1); } } }
      // the balcony in front: the iron rail, the crate of empties, a pot of geraniums, and your hands with the next bottle
      { const id = G.id(); g.rect(0, 246, WW, 4, '#3a3a4c', (px, py) => (g.wy(py) < 247.2 ? 5 : 3), id); for (let x = 4; x < WW; x += 11) g.rect(x, 250, 2.2, 34, '#3a3a4c', (px) => (g.wx(px) - x < 0.8 ? 4 : 3), id); g.rect(0, 270, WW, 2.4, '#3a3a4c', 3, id); b.outline(id); }
      { const id = G.id(); g.rect(2, 262, 40, 24, '#2a6ad0', (px, py) => (g.wy(py) < 265 ? 4 : 3), id); for (let k = 0; k < 5; k++) { const bx = 7 + k * 7, cc = ['green', 'brown', 'clear', 'green', 'brown'][k]; g.rect(bx - 1.6, 252, 3.2, 10, COL[cc], 4, id); g.rect(bx - 0.7, 246, 1.4, 6, COL[cc], 4, id); } for (let k = 0; k < 3; k++) g.rect(6 + k * 12, 270, 8, 12, '#1a4aa0', 2, id); b.outline(id); }
      { const id = G.id(); g.poly([[120, 266], [148, 266], [144, 286], [124, 286]], '#c8683a', (px) => (g.wx(px) > 138 ? 3 : 4), id); for (let k = 0; k < 9; k++) g.ell(122 + k * 3.2, 262 - (k % 3) * 3, 2.6, 2.2, '#3a8a3a', 3, id); for (let k = 0; k < 4; k++) g.ell(124 + k * 6.4, 256 - (k % 2) * 3, 2, 1.8, '#ff4a5a', 4, id); b.outline(id); }
      { const up = !!w.cur, th = w.throwT > 0, by = up ? 235 : th ? 226 : 262; if (up) bottle(g, b, 80, by - 2, 6.4, w.cur.col, Math.sin(t * 2) * 0.04, G);
        [-1, 1].forEach((sd) => { const id = G.id(), hx = 80 + sd * (up ? 5.6 : th ? 7 : 9); g.ell(hx, by + 4, 4.2, 5.4, 'skin', (px, py, nx, ny) => (nx * sd < -0.3 ? 4 : 3), id); g.rect(hx - 4, by + 7, 8, 20, '#4a5aa0', (px) => (g.wx(px) * sd > hx * sd ? 2 : 3), id); for (let k = 0; k < 3; k++) g.rect(hx - sd * 3.6 - 0.8, by + 1 + k * 2.2, 1.6, 1.6, 'skin', 4, id); b.outline(id); }); }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#fff4e0', '#ffd08a', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 9 + i * 18, on = i < G.got; ui.px(x - 3, 6, 6, 14, '#06040c'); ui.px(x - 2, 10, 4, 9, on ? '#7aff8a' : '#2a3050'); ui.px(x - 1, 7, 2, 3, on ? '#7aff8a' : '#2a3050'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      // how awake the street is: four little windows, lit as people wake
      ui.text('STREET', 60, 30, '#c8c8e8'); for (let k = 0; k < 4; k++) { const on = k < w.awake; ui.px(86 + k * 13, 27, 10, 12, '#06040c'); ui.px(87 + k * 13, 28, 8, 10, on ? '#ffd27a' : '#2a3460'); ui.px(90 + k * 13, 28, 1, 10, '#06040c'); ui.px(87 + k * 13, 32, 8, 1, '#06040c'); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#06040c'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ffb050'); ui.text(d.name, 180, 624, '#fff4e0');
      if (G.level === 1 && G.rt < 5 && G.mode === 'play') { ui.box(70, 330, 220, 30, 'rgba(14, 18, 40, 0.88)', '#ffb050'); ui.text('SWIPE UP TO LOB THE BOTTLE', 180, 336, '#fff4e0'); ui.text('INTO THE RINGED HOLE', 180, 348, '#ffd08a'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(14, 18, 40, 0.92)', '#ffb050');
      ui.text('ALL SORTED, NOBODY WOKE', 180, 244, '#ffb050'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('THE NEXT NIGHT', 180, 300, '#c8c8e8'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff4e0', '#ffb050'); ui.text(d.line, 180, 352, '#c8c8e8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(14, 18, 40, 0.9)', '#ffb050');
      ui.big('RECYCLING', 180, 160, 30, '#fff4e0', '#ffb050'); ui.big('NIGHT', 180, 194, 30, '#fff4e0', '#ffb050'); ui.text('THE EMPTIES, THE BANKS, THE NEIGHBOURS', 180, 236, '#c8c8e8');
      ui.text('SWIPE UP TO LOB A BOTTLE', 180, 260, '#fff4e0'); ui.text('INTO THE BANK OF ITS COLOUR', 180, 274, '#fff4e0'); ui.text('EVERY MISS WAKES SOMEONE', 180, 292, '#ffd08a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 330, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 348, '#c8c8e8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(14, 18, 40, 0.92)', '#ffb050');
      ui.big(G.won ? 'SLEEP TIGHT' : 'LIGHTS ON...', 180, 220, 28, '#fff4e0', G.won ? '#ffb050' : '#8a90c0'); ui.text(G.won ? 'EVERY BOTTLE SORTED, THE STREET ASLEEP' : 'THE WHOLE STREET IS AWAKE', 180, 264, '#c8c8e8'); ui.text('SCORE ' + G.score, 180, 284, '#fff4e0');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffb050'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { cur: w.cur ? w.cur.col : null, fly: w.fly.length, bins: w.d.bins, fox: w.fox, cars: w.cars, lv: G.level, lives: G.lives }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (!o.cur || o.fly > 0) return { down: false };
      const bin = o.bins.find((q) => q[0] === o.cur), BX = bin[1], BZ = bin[2];
      if (o.fox && o.fox.sit >= 0 && Math.hypot(o.fox.X - BX, o.fox.Z - BZ) < 4) return { down: false };      // wait for the fox to get off that lid
      // play the throw out and correct it until it drops through the middle of the hole
      let vz = BZ * 0.85, vx = BX * 0.9, ok = true, tt = 0; for (let it = 0; it < 8; it++) { const c = { X: L0[0], Y: L0[1], Z: L0[2], vx, vy: vz * LOB, vz, r: 0, spin: 0 }; tt = 4 / 60; let y0 = c.Y; while (!(y0 >= BINY && c.Y < BINY) && tt < 5) { y0 = c.Y; step(c); tt += DT; }
        vz += (BZ - c.Z) / Math.max(0.4, tt) * 0.8; vx += (BX - c.X) / Math.max(0.4, tt) * 0.8; }
      // the cars and the fox along the way
      { const c = { X: L0[0], Y: L0[1], Z: L0[2], vx, vy: vz * LOB, vz, r: 0, spin: 0 }; let tq = 4 / 60, y0 = c.Y; while (!(y0 >= BINY && c.Y < BINY) && tq < 5) { y0 = c.Y; step(c); tq += DT; for (const car of o.cars) { const cx = car.X + car.v * tq; if (Math.abs(c.X - cx) < car.len / 2 + 3 && Math.abs(c.Z - car.Z) < 4.5 && c.Y < car.h + 2) ok = false; }
          if (o.fox && o.fox.sit < 0 && Math.hypot(c.X - o.fox.X, c.Z - o.fox.Z) < 6 && c.Y < 5) ok = false; } }
      if (!ok) return { down: false };
      const sx = vx * 2.25 / KX, sy = -vz * 2.25 / KZ; plan = { x0: 180, y0: 610, x1: 180 + sx, y1: 610 + sy, f0: f }; return { down: true, x: 180, y: 610 };
    },
  });
  Stage.run(DEF);
})();
