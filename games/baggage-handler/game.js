// BAGGAGE HANDLER (arcade #14), new 13 Dec 2026 at the arcade quality bar. On the apron of a small sunny airport you throw the passengers'
// cases into the open hold of a waiting jet. Swipe up to throw: the length is how far, the sideways lean is the aim. The throw goes into the
// picture, in perspective. Every case has an owner watching from a window; miss and it bursts open on the tarmac. Never miss a fragile one.
// Five departures: the morning flight; fragile (and a cat); heavy and light; the crosswind; last call (the door closes, the plane pushes back).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.25, HZ = 158, HC = 30, FP = 80, ZC = -40, PZ = 40, GRAV = 60, KZ = 0.9, KX = 0.9, LOB = 0.9, L0 = [-12, 26, -12], DT = 1 / 60, FY0 = 10, FY1 = 72;      // FY0..FY1: the fuselage, bottom to top
  const LV = [
    { name: 'THE MORNING FLIGHT', line: 'SWIPE UP TO THROW IT IN', goal: 5, time: 36, par: 18, types: ['case'], hour: 0.3 },
    { name: 'FRAGILE', line: 'NEVER MISS A FRAGILE ONE', goal: 6, time: 44, par: 22, types: ['case', 'case', 'fragile', 'cat'], hour: 0.38 },
    { name: 'HEAVY AND LIGHT', line: 'TRUNKS FLY SHORT, BAGS FLY FAR', goal: 6, time: 44, par: 24, types: ['case', 'trunk', 'holdall', 'trunk', 'holdall', 'fragile'], hour: 0.46 },
    { name: 'THE CROSSWIND', line: 'WATCH THE WINDSOCK', goal: 6, time: 48, par: 26, types: ['case', 'trunk', 'holdall', 'fragile'], wind: true, hour: 0.58 },
    { name: 'LAST CALL', line: 'THE DOOR IS CLOSING', goal: 7, time: 50, par: 30, types: ['case', 'trunk', 'holdall', 'fragile', 'cat'], wind: true, closing: true, push: true, hour: 0.74 },
  ];
  const TYPE = { case: { wt: 1, w: 9, h: 6.4 }, holdall: { wt: 0.8, w: 10, h: 5 }, trunk: { wt: 1.35, w: 11, h: 7 }, fragile: { wt: 1, w: 8, h: 6.4, fragile: true }, cat: { wt: 0.92, w: 8.4, h: 6.4, fragile: true, cat: true } };
  const CASEC = ['#3a6ad0', '#e84a3a', '#2a9a5a', '#8a4ac8', '#ffb02a', '#2ab8c0'];
  S.defineSfx('heave', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.1, bp: 700, q: 0.8 }, { type: 'triangle', f0: 180, f1: 140, at: 0, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('thud', [{ type: 'sine', f0: 140, f1: 70, at: 0, dur: 0.16, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.08, bp: 400, q: 1 }]);
  S.defineSfx('clang', [{ type: 'square', f0: 330, f1: 300, at: 0, dur: 0.1, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.1, bp: 2000, q: 2 }]);
  S.defineSfx('burst', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.18, bp: 800, q: 0.6 }, { type: 'sine', f0: 220, f1: 110, at: 0, dur: 0.15, vol: 0.1 }]);
  S.defineSfx('glass', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.16, bp: 5000, q: 1.5 }, { type: 'square', f0: 2400, f1: 1800, at: 0.02, dur: 0.06, vol: 0.05 }, { type: 'square', f0: 3100, f1: 2600, at: 0.1, dur: 0.05, vol: 0.04 }]);
  S.defineSfx('meow', [{ type: 'sawtooth', f0: 600, f1: 900, at: 0, dur: 0.12, vol: 0.07, bp: 1500 }, { type: 'sawtooth', f0: 900, f1: 500, at: 0.12, dur: 0.2, vol: 0.07, bp: 1500 }]);
  S.defineSfx('ding', [{ type: 'sine', f0: 880, f1: 880, at: 0, dur: 0.25, vol: 0.06 }, { type: 'sine', f0: 660, f1: 660, at: 0.22, dur: 0.35, vol: 0.06 }]);
  const YOU = { skin: 'skin', hair: ['wood', 2], hairStyle: 'short', top: 'jacket', c: ['#ff7a1a', 3], c2: ['#ffd02a', 4], bottom: 'trousers', bc: ['#2a3a5a', 2], hat: 'flatcap', hc: ['#2a3a5a', 2], iris: 'wood', bw: 1.08 };
  const OWNERS = [
    { skin: 'skin', hair: ['white', 3], hairStyle: 'bun', top: 'blouse', c: ['#8a5aa8', 3], iris: 'wood', acc: 'gold' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['white', 4], neck: 'tie', acc: '#c8302a', iris: 'wood' },
    { skin: '#e0b088', hair: ['straw', 3], hairStyle: 'long', top: 'tee', c: ['#3ab0d0', 3], iris: 'sp1' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'curls', top: 'jacket', c: ['#2a4a7a', 3], tache: true, iris: 'wood' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'bob', top: 'dress', c: ['#ff7a6a', 3], iris: 'wood' },
    { skin: 'skin', hair: ['#d8783a', 3], hairStyle: 'slick', top: 'shirt', c: ['#ffd02a', 4], neck: 'bow', acc: '#3a6ad0', iris: 'rock' },
  ];
  const GIRL = { skin: 'skin', hair: ['wood', 2], hairStyle: 'pigtails', top: 'tee', c: ['#ff8ab0', 3], bh: 0.85, iris: 'wood' };
  const proj = (X, Y, Z) => { const s = FP / (Z - ZC); return [80 + X * s, HZ + (HC - Y) * s, s]; };
  const hsh = (a, c) => { let h = (a * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const SEATS = []; for (let i = 0; i < 17; i++) SEATS.push(-54 + i * 7);      // window positions along the fuselage (plane's own X)
  const doorOf = (G, w) => { const d = w.d, u = Math.min(1, G.rt / G.limit); return { x: (d.push ? 8 - 18 * u : 8), y0: 14, y1: d.closing ? 34 - 10 * u : 34, hw: 13 }; };
  // one flight step, the same for the game and for the bot's planning
  const step = (c, wind) => { c.vx += wind * DT; c.vy -= GRAV * DT; c.X += c.vx * DT; c.Y += c.vy * DT; c.Z += c.vz * DT; c.r += c.spin * DT; };
  let plan = null;
  const PORT = {};
  function portrait(G, spec, expr, blink, look) {
    const key = OWNERS.indexOf(spec) + '|' + expr + '|' + (blink ? 1 : 0) + '|' + look + '|' + G.level; if (PORT[key]) return PORT[key];
    const PW = 58, PH = 66, b = HD.Buf(PW, PH); HD.clear(b);
    b.rect(0, 0, PW, PH, '#e8eef4', 4); b.ell(29, 33, 25, 30, '#c8d0dc', 3); b.ell(29, 33, 22, 27, '#2a3a5a', 1); b.ell(29, 33, 21, 26, '#c8e0f0', 4);
    b.ell(29, 33, 20, 25, '#b8c8e0', (px, py, nx, ny) => (ny < -0.4 ? 5 : 4)); b.rect(8, 44, 42, 22, '#4a6aa0', 3);
    PP.draw(b, 29, 104, spec, { K: 2.8, id: 10, expr, look, blink, side: 1, arms: expr === 'fear' ? [[2.6, 1.6], [2.6, 1.6]] : expr === 'smile' ? [[2.7, 0.3], [0.4, 0.4]] : [[0.3, 0.4], [0.3, 0.4]] });
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const nx = (x + 0.5 - 29) / 20, ny = (y + 0.5 - 33) / 25; if (nx * nx + ny * ny > 1) { const i = y * PW + x, nx2 = (x + 0.5 - 29) / 25, ny2 = (y + 0.5 - 33) / 30; b.R[i] = HD.RI[nx2 * nx2 + ny2 * ny2 > 1 ? '#e8eef4' : '#c8d0dc']; b.S[i] = nx2 * nx2 + ny2 * ny2 > 1 ? 4 : (ny2 < 0 ? 4 : 3); b.EM[i] = 0; } }
    const o = new Uint32Array(PW * PH); HD.resolve(b, null, o, { night: 0, hour: G.mood.hour, dim: 0, warmLut: 'normal' });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const cx = cv.getContext('2d'), im = cx.createImageData(PW, PH); new Uint32Array(im.data.buffer).set(o); cx.putImageData(im, 0, 0);
    PORT[key] = cv; return cv;
  }
  // a case as a box seen face on, turned by r, at a screen point and size
  function box(g, b, x, y, s, c, r, G) { const T = TYPE[c.type], hw = T.w * s / 2, hh = T.h * s / 2, cs = Math.cos(r), sn = Math.sin(r), id = G.id(), pt = (u, v) => [x + u * cs - v * sn, y + u * sn + v * cs];
    g.poly([pt(-hw, -hh), pt(hw, -hh), pt(hw, hh), pt(-hw, hh)], c.col, 4, id); g.poly([pt(-hw, hh * 0.45), pt(hw, hh * 0.45), pt(hw, hh), pt(-hw, hh)], c.col, 3, id);
    g.poly([pt(-hw * 0.3, -hh), pt(hw * 0.3, -hh), pt(hw * 0.3, -hh - 1.2 * s), pt(-hw * 0.3, -hh - 1.2 * s)], 'ink', 2, id);
    if (c.type === 'trunk') [-0.5, 0.5].forEach((u) => g.poly([pt(u * hw - 0.6 * s, -hh), pt(u * hw + 0.6 * s, -hh), pt(u * hw + 0.6 * s, hh), pt(u * hw - 0.6 * s, hh)], '#5a3a1a', 2, id));
    if (c.type === 'holdall') g.poly([pt(-hw, -hh * 0.2), pt(hw, -hh * 0.2), pt(hw, hh * 0.1), pt(-hw, hh * 0.1)], 'ink', 3, id);
    if (c.type === 'fragile') { g.poly([pt(-hw * 0.7, -hh * 0.5), pt(hw * 0.7, -hh * 0.5), pt(hw * 0.7, hh * 0.3), pt(-hw * 0.7, hh * 0.3)], '#e8302a', 4, id); g.poly([pt(-hw * 0.15, -hh * 0.35), pt(hw * 0.15, -hh * 0.35), pt(0, hh * 0.15)], 'white', 5, id); }
    if (c.type === 'cat') { g.poly([pt(-hw * 0.6, -hh * 0.5), pt(hw * 0.6, -hh * 0.5), pt(hw * 0.6, hh * 0.4), pt(-hw * 0.6, hh * 0.4)], '#3a2a3a', 1, id); for (let k = -2; k <= 2; k++) g.poly([pt(k * hw * 0.24 - 0.2 * s, -hh * 0.5), pt(k * hw * 0.24 + 0.2 * s, -hh * 0.5), pt(k * hw * 0.24 + 0.2 * s, hh * 0.4), pt(k * hw * 0.24 - 0.2 * s, hh * 0.4)], '#ffb0c8', 4, id);
      const [ex, ey] = pt(0, -hh * 0.1); g.rect(ex - 1.4 * s, ey - 0.4 * s, 0.7 * s, 0.7 * s, '#ffd02a', 5, id); g.rect(ex + 0.7 * s, ey - 0.4 * s, 0.7 * s, 0.7 * s, '#ffd02a', 5, id); }
    b.outline(id); }

  Stage.run({
    slug: 'baggage-handler', title: 'BAGGAGE HANDLER', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, far: true,
    hint: { type: 'swipe', x: 140, y: 560, x2: 170, y2: 400 }, uiColors: { edge: '#ffb02a', text: '#fff8ee', panel: 'rgba(24, 34, 52, 0.9)', dim: '#5a6a80' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { cases: [], fly: [], burst: [], cloth: [], loaded: 0, pile: 0, ready: 0, readyT: 0.6, cur: null, n: 0, wind: 0, owner: null, react: null, reactT: 0, cat: null, tug: -60 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.fly = []; w.burst = []; w.cloth = []; w.loaded = 0; w.pile = 0; w.ready = 0; w.readyT = 0.7; w.cur = null; w.n = 0; w.wind = 0; w.react = null; w.reactT = 0; w.cat = null; plan = null;
      const h = HD.hourKeys(d.hour, 'day'); G.mood.night = 0; G.mood.hour = h; G.mood.dim = 0; G.mood.warmLut = 'normal'; G.sfx('ding'); G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the apron in perspective, drawn once: concrete slabs, taxi lines converging, the terminal far off ----------
    paint(G, w, b, g, s) {
      for (let y = HZ; y < WH; y += 0.5) { const Zr = FP * HC / Math.max(0.01, y - HZ) + ZC, band = Math.floor(Zr / 12); g.rect(0, y, WW, 0.5, '#bcb2a4', band % 2 ? 3 : 4); }
      for (let k = -9; k <= 9; k++) { const X = k * 20, [x1, y1] = proj(X, 0, 500), [x2, y2] = proj(X, 0, -38); g.line(x1, y1, x2, y2, '#a89e90', 2, 0.35); }
      const ln = (X1, Z1, X2, Z2, c, wd) => { const [x1, y1] = proj(X1, 0, Z1), [x2, y2] = proj(X2, 0, Z2); g.line(x1, y1, x2, y2, c, 4, wd); };
      ln(44, 500, 44, -38, '#ffd02a', 1.1); ln(-90, 26, 120, 26, '#ffd02a', 0.8); ln(-90, 24.5, 120, 24.5, '#ffd02a', 0.5); ln(-60, 6, 70, 6, '#ffd02a', 1.4); ln(-60, -20, -60, 6, '#ffd02a', 1.2); ln(70, -20, 70, 6, '#ffd02a', 1.2);
      for (let k = 0; k < 8; k++) ln(74 + k * 7, 2, 80 + k * 7, -16, '#e8402a', 1.8); for (let k = 0; k < 6; k++) ln(-96 + k * 6, 14, -92 + k * 6, -4, '#e8402a', 1.4);
      // the control tower beyond the nose
      g.rect(141, HZ - 74, 6, 50, '#d8dce4', (px) => (g.wx(px) > 144 ? 3 : 4)); g.rect(136, HZ - 84, 16, 10, '#3a5a8a', (px, py) => (g.wy(py) < HZ - 81 ? 5 : 4)); g.rect(135, HZ - 86, 18, 2.4, '#d8dce4', 4); g.rect(143.5, HZ - 92, 1, 6, 'ink', 2);
    },
    far(G, w, b, cam, s) {
      const k = cam.k, hz = Math.round((HZ - cam.y) * k + 320);
      for (let y = 0; y < hz + 4; y += 2) b.rect(0, y, 360, 2, 'sky', y < hz * 0.3 ? 2 : y < hz * 0.55 ? 3 : y < hz * 0.8 ? 4 : 5);
      const sunX = 40 + G.level * 60, sunY = 60 + Math.max(0, G.level - 3) * 70; b.ell(sunX, sunY, 18, 18, '#fff4c0', 5, 0, 1); b.ell(sunX, sunY, 12, 12, 'white', 5, 0, 1);
      for (let i = 0; i < 6; i++) { const x = ((i * 79 - G.t * 3) % 460 + 460) % 460 - 50, y = 30 + (i * 41) % 130, r = 14 + (i % 3) * 6; b.ell(x, y + 4, r * 1.6, r * 0.5, 'white', 4); b.ell(x - r * 0.6, y, r * 0.7, r * 0.6, 'white', 5); b.ell(x + r * 0.3, y - r * 0.3, r * 0.85, r * 0.75, 'white', 5); b.ell(x + r * 1.1, y + 1, r * 0.6, r * 0.5, 'white', 5); }
      // a plane climbing away in the distance now and then
      const q = (G.t % 22) / 22; if (q < 0.5) { const x = 380 - q * 520, y = hz - 30 - q * 160; b.rect(x - 9, y, 18, 2, 'white', 5); b.poly([[x - 2, y], [x + 4, y], [x + 1, y - 5]], 'white', 4); b.rect(x + 7, y - 3, 2, 3, 'white', 4); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; w.reactT -= dt; w.tug += dt * 18; if (w.tug > 260) w.tug = -80;
      w.wind = d.wind ? Math.sin(G.t * 0.35) * 9 + Math.sin(G.t * 1.3 + 1) * 3 : 0;
      // the next case comes up from the cart, with its owner watching from a window
      if (!w.cur) { w.readyT -= dt; if (w.readyT <= 0) { const tp = w.n === 0 ? 'case' : G.pick(d.types), seat = 1 + Math.floor(G.rand() * 15); w.cur = { type: tp, col: tp === 'cat' ? '#ff9ac0' : tp === 'fragile' ? '#d8c8a8' : G.pick(CASEC), seat, owner: tp === 'cat' ? GIRL : G.pick(OWNERS) }; w.n++; } }
      // the throw: the swipe's length is how far it goes, its lean is the aim; heavy cases go shorter, light bags further
      if (w.cur && I.released && I.swipe && I.swipe.dy < -20) { const T = TYPE[w.cur.type], vz = -I.swipe.dy / 2.25 * KZ / T.wt, vx = I.swipe.dx / 2.25 * KX / T.wt;
        w.fly.push(Object.assign({}, w.cur, { X: L0[0], Y: L0[1], Z: L0[2], vx, vy: vz * LOB, vz: Math.min(vz, 140), r: 0, spin: (G.rand() - 0.5) * 6, t: 0, done: 0 })); w.owner = w.cur; w.cur = null; w.readyT = 1.1; w.throwT = 0.3; G.sfx('heave'); }
      w.throwT = (w.throwT || 0) - dt;
      const dr = doorOf(G, w);
      w.fly.forEach((c) => { if (c.done) return; const z0 = c.Z; step(c, w.wind); c.t += dt;
        if (z0 < PZ && c.Z >= PZ && !c.bounced) { const X = c.X, Y = c.Y;
          if (Math.abs(X - dr.x) < dr.hw - 1.5 && Y > dr.y0 + 1 && Y < dr.y1 - 1) { c.done = 1; w.loaded++; w.pile++; G.add(20 * G.level + (Math.abs(X - dr.x) < 4 ? 10 : 0), proj(X, Y, PZ)[0], proj(X, Y, PZ)[1] - 6); G.float('IN!', proj(X, Y, PZ)[0], proj(X, Y, PZ)[1] - 14, 'gold'); G.sfx('thud'); if (c.cat) G.sfx('meow'); w.react = { spec: c.owner, expr: 'smile' }; w.reactT = 1.1; G.gain(1); return; }
          if (Y > FY0 && Y < FY1 && X - (dr.x - 8) > -84 && X - (dr.x - 8) < 80) { c.bounced = 1; c.Z = PZ - 0.5; c.vz = -Math.abs(c.vz) * 0.25; c.vx *= 0.4; c.vy = Math.min(c.vy, 0) * 0.3; G.sfx('clang'); G.shake(1.5); } }
        if (c.Y <= 0) { c.done = 1; c.Y = 0; if (c.Z >= PZ) { G.float('OVER!', 80, HZ - 4, 'white'); w.react = { spec: c.owner, expr: 'worry' }; w.reactT = 1.1; return; }
          w.burst.push({ X: c.X, Z: c.Z, col: c.col, type: c.type, t: 0 }); const [bx, by] = proj(c.X, 0, c.Z);
          for (let k = 0; k < 12; k++) w.cloth.push({ X: c.X, Y: 1, Z: c.Z, vx: (G.rand() - 0.5) * 30, vy: 18 + G.rand() * 26, vz: (G.rand() - 0.5) * 20, col: G.pick(['white', '#ff8ab0', '#3a8ad0', '#ffd02a', '#e84a3a', '#5ad06a', '#c86aff']), w: 1.4 + G.rand() * 2, t: 0, rest: 0 });
          if (c.fragile) { G.sfx(c.cat ? 'meow' : 'glass'); w.react = { spec: c.owner, expr: 'fear' }; w.reactT = 1.6; if (c.cat) w.cat = { X: c.X, Z: c.Z, t: 0 }; G.hurt(c.cat ? 'THE CAT!' : 'SMASHED!', bx, by); }
          else { G.sfx('burst'); G.float('BURST!', bx, by - 10, 'white'); w.react = { spec: c.owner, expr: 'fear' }; w.reactT = 1.3; } } });
      w.fly = w.fly.filter((c) => !c.done);
      w.cloth.forEach((p) => { p.t += dt; if (p.rest) return; p.vy -= GRAV * 0.8 * dt; p.vx *= Math.pow(0.6, dt); p.vz *= Math.pow(0.6, dt); p.X += p.vx * dt; p.Y += p.vy * dt; p.Z += p.vz * dt; if (p.Y <= 0) { p.Y = 0; p.rest = 1; } });
      w.burst.forEach((p) => (p.t += dt)); w.burst = w.burst.filter((p) => p.t < 6); w.cloth = w.cloth.filter((p) => p.t < 6);
      if (w.cat) { w.cat.t += dt; w.cat.X += 46 * dt; w.cat.Z += 6 * dt; if (w.cat.X > 140) w.cat = null; }
    },
    idle(G, w, dt) { w.tug += dt * 18; if (w.tug > 260) w.tug = -80; },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, t = G.t, dr = doorOf(G, w), ox = dr.x - 8, s0 = FP / (PZ - ZC), P = (X, Y) => [80 + (X + ox) * s0, HZ + (HC - Y) * s0];
      // cases that went over the top fall behind the plane
      w.fly.forEach((c) => { if (c.Z < PZ) return; const [x, y, s] = proj(c.X, c.Y, c.Z); box(g, b, x, y, s, c, c.r, G); });
      // the plane, side on: tail fin in the airline's teal with its sun, a long white body with a yellow and teal stripe, a row of windows with faces, the nose and cockpit
      { const id = G.id(), Yof = (py) => HC - (g.wy(py) - HZ) / s0, sh = (py) => { const Y = Yof(py); return Y > 64 ? 5 : Y > 30 ? 4 : Y > 17 ? 3 : 2; };
        const fin = [P(-58, FY1 - 2), P(-84, FY1 - 4), P(-104, 116), P(-86, 116)]; g.poly(fin, '#2ab0b0', (px) => (g.wx(px) > P(-90, 0)[0] ? 4 : 3), id); { const [cx, cy] = P(-88, 100); g.ell(cx, cy, 6 * s0, 6 * s0, '#ffc82a', 5, id); for (let k = 0; k < 8; k++) { const a = k / 8 * HD.TAU; g.line(cx + Math.cos(a) * 7.5, cy + Math.sin(a) * 7.5, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, '#ffc82a', 4, 1.1, id); } }
        g.poly([P(-60, FY1), P(-60, FY0), P(-78, 44), P(-90, 64), P(-88, FY1 - 2)], 'white', (px, py) => sh(py), id);
        const [ax0, ay0] = P(-60, FY1), [bx0, by0] = P(62, FY0); g.rect(ax0, ay0, bx0 - ax0, by0 - ay0, 'white', (px, py) => sh(py), id); const [, by1] = P(0, 38); g.rect(ax0, by1, bx0 - ax0, by0 - by1, '#7ad8d0', (px, py) => (Yof(py) > 30 ? 4 : Yof(py) > 17 ? 3 : 2), id);
        const [nx, ny] = P(62, (FY0 + FY1) / 2); g.ell(nx, ny, 20 * s0, (FY1 - FY0) / 2 * s0, 'white', (px, py, ex, ey) => (ex < 0 ? -9 : ey < -0.7 ? 5 : ey < 0.35 ? 4 : ey < 0.7 ? 3 : 2), id); g.ell(nx, ny, 20 * s0, (FY1 - FY0) / 2 * s0, '#7ad8d0', (px, py, ex, ey) => (ex < 0 || Yof(py) > 38 ? -9 : ey > 0.7 ? 2 : 3), id);
        [[64, 56], [69, 55.4], [74, 54.4]].forEach(([X, Y], k) => { const [cx, cy] = P(X, Y); g.poly([[cx - 2, cy], [cx + 2.6 + k * 0.4, cy], [cx + 3.6 + k * 0.6, cy + 4], [cx - 2, cy + 4]], '#2a3a5a', (px, py) => (g.wy(py) < cy + 1 ? 3 : 1), id); });
        const [s1x, s1y] = P(-86, 46); const [s2x] = P(78, 46); g.rect(s1x, s1y, s2x - s1x, 4 * s0, '#ffc82a', 4, id); g.rect(s1x, s1y + 4 * s0, s2x - s1x - 3, 4 * s0, '#2ab0b0', 4, id);
        const [tx, ty] = P(-26, 66); HD.btext(b, 'SUNNY', g.X(tx), g.Y(ty), '#2ab0b0', 3, 'c', 2);
        SEATS.forEach((X, i) => { const [wx, wy] = P(X, 61), own = w.cur && w.cur.seat === i, wat = w.owner && w.reactT > 0 && w.owner.seat === i; g.rect(wx - 2, wy, 4, 6, '#3a4a6a', 1, id); g.rect(wx - 2, wy, 4, 1, '#c8ccd8', 3, id);
          if (hsh(i, 3) < 0.85 || own || wat) { const sp = own ? w.cur.owner : wat ? w.owner.owner : OWNERS[i % OWNERS.length]; g.ell(wx, wy + 3.6, 1.5, 1.6, sp.skin, 4, id); g.rect(wx - 1.6, wy + 1.6, 3.2, 1.2, sp.hair[0], 2, id); g.rect(wx - 0.8, wy + 3.4, 0.5, 0.5, 'ink', 0, id); g.rect(wx + 0.4, wy + 3.4, 0.5, 0.5, 'ink', 0, id); }
          if (own) for (let a2 = 0; a2 < 14; a2++) { if (a2 % 2) continue; const an = a2 / 14 * HD.TAU + t * 2; g.rect(wx + Math.cos(an) * 4.4 - 0.45, wy + 3 + Math.sin(an) * 5 - 0.45, 0.9, 0.9, 'gold', 5, 0, 1); } });
        // the hold: dark inside with a work lamp, a colleague and what is loaded; the door swung up above it
        const [hx0, hy0] = P(-5, dr.y1), [hx1, hy1] = P(21, dr.y0); g.rect(hx0 - 1.2, hy0 - 1.2, hx1 - hx0 + 2.4, hy1 - hy0 + 2.4, '#b8bcc8', 2, id); g.rect(hx0, hy0, hx1 - hx0, hy1 - hy0, '#2a2a3a', (px, py) => (g.wy(py) < hy0 + 2 ? 2 : 1), id);
        g.ell(hx1 - 3, hy0 + 2.4, 1.4, 1.4, 'gold', 5, 0, 1); g.ell(hx0 + 6, hy1 - 9, 2.6, 2.8, 'skin', 2, id); g.rect(hx0 + 3.2, hy1 - 12.4, 5.6, 1.8, '#2a3a5a', 2, id); g.rect(hx0 + 3, hy1 - 6.4, 6, 4, '#ff7a1a', 2, id);
        for (let k = 0; k < Math.min(w.pile, 14); k++) { const row = Math.floor(k / 4), col = k % 4, cx = hx0 + 10 + col * 4.4 - row * 1.2, cy = hy1 - 2 - row * 3.4; g.rect(cx - 2.1, cy - 1.6, 4.2, 3.1, CASEC[k % CASEC.length], 2, id); }
        const [dx0, dy0] = P(-5, dr.y1 + 12), [dx1, dy1] = P(21, dr.y1 + 0.6); g.rect(dx0, dy0, dx1 - dx0, dy1 - dy0, 'white', (px, py) => (g.wy(py) < dy0 + 2 ? 5 : 4), id); g.rect(dx0, dy1 - 1, dx1 - dx0, 1, '#a8acb4', 2, id); g.rect(dx0 + 2, dy0 + 3, dx1 - dx0 - 4, 0.6, '#c8ccd4', 3, id);
        if (d.closing && dr.y1 < 28 && Math.floor(t * 4) % 2) g.ell(hx1 + 3, hy0 - 2, 1.2, 1.2, '#ff4a32', 5, 0, 1);
        [[-26, 0], [56, 1]].forEach(([X, nose]) => { const [gx, gy] = P(X, FY0), [, gb] = P(X, 0); g.rect(gx - 0.8, gy, 1.6, gb - gy - 3.4, '#8a8a92', 3, id); [-1, 1].forEach((sd2) => { if (nose && sd2 > 0) return; g.ell(gx + sd2 * (nose ? 0 : 3), gb - 3.2, 3.2, 3.2, 'ink', 1, id); g.ell(gx + sd2 * (nose ? 0 : 3), gb - 3.2, 1.4, 1.4, '#a8a8b0', 3, id); }); });
        b.outline(id); }
      // the belt loader, broken (which is why you are throwing), and cones round the nose
      { const id = G.id(), c = (X, Y, Z) => proj(X + ox, Y, Z).slice(0, 2), [x0, y0] = c(30, 6, 30), [x1, y1] = c(58, 0, 30); g.rect(x0, y0, x1 - x0, y1 - y0, '#ffc82a', (px, py) => (g.wy(py) < y0 + 2 ? 5 : 4), id); const [r0x, r0y] = c(26, 8, 30), [r1x, r1y] = c(62, 12, 30); g.poly([[r0x, r0y], [r1x, r1y - 3], [r1x, r1y], [r0x, r0y + 3]], '#3a3a4a', 2, id);
        [34, 54].forEach((X) => { const [wx, wy] = c(X, 2.4, 30); g.ell(wx, wy, 2.6, 2.6, 'ink', 1, id); }); const [sx, sy] = c(44, 16, 29); g.rect(sx - 10, sy - 4, 20, 7.6, '#e8302a', 4, id); b.outline(id); HD.btext(b, 'BROKEN', g.X(sx), g.Y(sy - 2), 'white', 5, 'c'); }
      [[30, 8], [54, 20], [-2, 26]].forEach(([X, Z]) => { const [x, y, sc] = proj(X + ox * (Z > 15 ? 1 : 0), 0, Z), id = G.id(); g.poly([[x - 2.2 * sc, y], [x + 2.2 * sc, y], [x + 0.5 * sc, y - 6 * sc], [x - 0.5 * sc, y - 6 * sc]], '#ff6a1a', 4, id); g.rect(x - 1.5 * sc, y - 3.6 * sc, 3 * sc, 1 * sc, 'white', 5, id); g.rect(x - 2.6 * sc, y - 0.6 * sc, 5.2 * sc, 0.8 * sc, '#ff6a1a', 3, id); b.outline(id); });
      // the near wing and its engine, in front of the body
      { const id = G.id(), c = (X, Y, Z) => proj(X + ox, Y, Z).slice(0, 2); g.poly([c(-12, 23, PZ), c(-50, 23, PZ), c(-118, 29, 4), c(-96, 29, 4)], '#e8ecf2', (px, py) => (g.wy(py) < c(0, 26, 20)[1] - 0.6 ? 5 : 4), id); g.line(...c(-12, 23.4, PZ), ...c(-96, 29.4, 4), '#ffffff', 5, 0.7, id);
        const [ex, ey, es] = proj(-38 + ox, 13, 22); g.rect(ex - 1.4 * es, ey - 10 * es, 2.8 * es, 4 * es, '#c8ccd4', 3, id); g.ell(ex, ey, 9 * es, 8 * es, '#d8dce4', (px, py, nx2, ny2) => (nx2 * 0.4 - ny2 * 0.8 > 0.3 ? 5 : ny2 > 0.5 ? 3 : 4), id); g.ell(ex, ey, 7 * es, 6.2 * es, '#2a2a3a', 1, id);
        for (let k = 0; k < 9; k++) { const a = k / 9 * HD.TAU + t * 9; g.line(ex, ey, ex + Math.cos(a) * 6.4 * es, ey + Math.sin(a) * 5.6 * es, '#5a5a6a', 2, 0.5, id); } g.ell(ex, ey, 2 * es, 2 * es, '#c8c8d0', 4, id); g.ell(ex - 0.6 * es, ey - 0.6 * es, 0.7 * es, 0.7 * es, 'white', 5, id); b.outline(id); }
      // the windsock on the crosswind days
      if (d.wind) { const [px, py, ps] = proj(48, 0, 8), top = py - 22 * ps, ang = Math.min(1.45, Math.abs(w.wind) / 10 * 1.4) + Math.sin(t * 7) * 0.05, sg = w.wind < 0 ? -1 : 1, len = 2.2 * ps; g.rect(px - 0.4, top - 1, 0.8, py - top + 1, '#8a8a92', 3);
        for (let k = 0; k < 5; k++) { const x0 = px + sg * Math.sin(ang) * (k + 0.5) * len, y0 = top + Math.cos(ang) * (k + 0.5) * len, r = (1.3 - k * 0.12) * ps; g.ell(x0, y0, r, r, k % 2 ? 'white' : '#ff5a2a', 4); } }
      // what lies on the tarmac: burst cases and their clothes, a running cat
      w.burst.forEach((p) => { const [x, y, s] = proj(p.X, 0, p.Z); g.rect(x - 5 * s, y - 1.6 * s, 10 * s, 2.4 * s, p.col, 3); g.rect(x - 5 * s, y - 3.6 * s, 10 * s, 2 * s, p.col, 4); g.rect(x - 4 * s, y - 1.2 * s, 8 * s, 1.4 * s, '#f0e8d8', 4); });
      w.cloth.forEach((p) => { const [x, y, s] = proj(p.X, p.Y, p.Z); g.rect(x - p.w * s / 2, y - (p.rest ? 0.4 : 1) * s, p.w * s, (p.rest ? 0.8 : 1.6) * s, p.col, p.rest ? 3 : 4); });
      if (w.cat) { const [x, y, s] = proj(w.cat.X, 0, w.cat.Z), run = Math.floor(t * 12) % 2; g.ell(x, y - 1.8 * s, 2.4 * s, 1.2 * s, '#e8a050', 4); g.ell(x + 2.2 * s, y - 2.8 * s, 1.1 * s, 1 * s, '#e8a050', 4); g.rect(x - 2 * s, y - (run ? 1 : 0.6) * s, 0.6 * s, (run ? 1 : 0.6) * s, '#e8a050', 3); g.rect(x + 1.4 * s, y - (run ? 0.6 : 1) * s, 0.6 * s, (run ? 0.6 : 1) * s, '#e8a050', 3); g.line(x - 2.2 * s, y - 2 * s, x - 3.8 * s, y - 4 * s, '#e8a050', 3, 0.5 * s); }
      // you, from behind, with the next case over your head; the cart of cases beside you
      { const [cx, cy, cs] = proj(-36, 0, -8); g.rect(cx - 14 * cs, cy - 5 * cs, 28 * cs, 3 * cs, '#8a8a92', 3); g.rect(cx - 14 * cs, cy - 2 * cs, 28 * cs, 1 * cs, '#5a5a6a', 2); for (let k = 0; k < 6; k++) { const id = G.id(); g.rect(cx - 13 * cs + (k % 3) * 8.6 * cs, cy - (11 + Math.floor(k / 3) * 6.4) * cs, 8 * cs, 6 * cs, CASEC[(k + 2) % 6], 4, id); g.rect(cx - 13 * cs + (k % 3) * 8.6 * cs, cy - (7 + Math.floor(k / 3) * 6.4) * cs, 8 * cs, 2 * cs, CASEC[(k + 2) % 6], 3, id); b.outline(id); } [-10, 10].forEach((ox2) => g.ell(cx + ox2 * cs, cy - 0.6 * cs, 1.8 * cs, 1.8 * cs, 'ink', 1)); }
      { const [hx, hy, hs] = proj(-15, 0, -14), up = !!w.cur, th = w.throwT > 0; g.shadow(hx, hy + 1, 9 * hs, 2 * hs);
        const R = PP.draw(b, g.X(hx), g.Y(hy), YOU, { K: g.s * hs * 0.95, id: G.id(), back: true, expr: 'calm', side: 1, arms: up ? [[2.75, 0.35], [2.75, 0.35]] : th ? [[2.0, 0.1], [2.0, 0.1]] : [[0.4, 0.6], [0.4, 0.6]] });
        const [hdx, hdy] = R.head; [-1, 1].forEach((sd2) => { b.ell(hdx + sd2 * R.r * 0.95, hdy + R.r * 0.1, R.r * 0.32, R.r * 0.42, '#ffd02a', 4); }); b.rect(hdx - R.r * 0.95, hdy - R.r * 0.9, R.r * 1.9, R.r * 0.22, 'ink', 2);
        if (w.cur) { const [lx, ly, ls] = proj(L0[0], L0[1], L0[2]); box(g, b, lx, ly, ls, w.cur, Math.sin(t * 3) * 0.05, G); } }
      // the cases in the air in front of the plane, tumbling, each with its shadow
      w.fly.forEach((c) => { if (c.Z >= PZ) return; const [sx2, sy2, ss] = proj(c.X, 0, c.Z); g.ell(sx2, sy2, 4 * ss, 1.2 * ss, 'ink', 1); const [x, y, s] = proj(c.X, c.Y, c.Z); box(g, b, x, y, s, c, c.r, G); });
      // while you aim: where the throw starts out
      const I = G.in; if (w.cur && I.down && I.dy < -12 && G.mode === 'play') { const T = TYPE[w.cur.type], c = { X: L0[0], Y: L0[1], Z: L0[2], vx: I.dx / 2.25 * KX / T.wt, vz: Math.min(140, -I.dy / 2.25 * KZ / T.wt), r: 0, spin: 0 }; c.vy = c.vz * LOB; for (let k = 1; k <= 22; k++) { step(c, w.wind); if (k % 3 === 0) { const [x, y] = proj(c.X, c.Y, c.Z); g.rect(x - 0.5, y - 0.5, 1, 1, 'white', 5, 0, 1); } } }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#fff8ee', '#ffe0a0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 10 + i * 20, on = i < G.got; ui.px(x - 6, 9, 12, 9, '#06040c'); ui.px(x - 5, 10, 10, 7, on ? CASEC[i % 6] : '#2a3a4a'); ui.px(x - 2, 7, 4, 2, '#06040c'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      // the owner of the case: in the case in your hands, or the one that just landed
      const who = w.reactT > 0 && w.react ? w.react : w.fly.length && w.owner ? { spec: w.owner.owner, expr: 'worry' } : w.cur ? { spec: w.cur.owner, expr: 'hope' } : null;
      if (who) { const cv = portrait(G, who.spec, who.expr, (G.t % 3.4) < 0.12 && who.expr !== 'fear', who.expr === 'worry' ? -0.4 : 0); ui.px(287, 33, 62, 70, '#06040c'); ui.image(cv, 289, 35); const tp = w.cur ? w.cur.type : w.owner ? w.owner.type : 'case';
        ui.text(who.expr === 'fear' ? 'NOOO!' : who.expr === 'smile' ? 'THANK YOU!' : who.expr === 'worry' ? 'CAREFUL!' : tp === 'cat' ? 'MY CAT!' : tp === 'fragile' ? 'FRAGILE!' : tp === 'trunk' ? 'HEAVY!' : tp === 'holdall' ? 'LIGHT ONE' : 'MY CASE', 318, 106, who.expr === 'fear' ? '#ff6a5a' : '#fff8ee'); }
      // the departure board: boarding, last call, closed
      const u = Math.min(1, G.rt / G.limit), x0 = 40, x1 = 320; ui.px(x0 - 2, 610, x1 - x0 + 4, 22, '#06040c'); ui.px(x0, 612, x1 - x0, 18, '#1a2230'); ui.px(x0 + 2, 626, (x1 - x0 - 4) * (1 - u), 2, u > 0.75 ? '#ff5a3a' : '#ffc82a');
      ui.text((u > 0.75 ? 'LAST CALL  ' : 'BOARDING  ') + d.name, 180, 615, u > 0.75 ? '#ff8a6a' : '#ffd84a');
      if (d.wind) { const a = Math.round(w.wind); ui.text('WIND ' + (a < 0 ? '< ' : '') + Math.abs(a) + (a > 0 ? ' >' : ''), 60, 34, '#c8e0f0', 'l'); }
      if (G.level === 1 && G.rt < 5 && G.mode === 'play') { ui.box(60, 470, 200, 30, 'rgba(24, 34, 52, 0.88)', '#ffb02a'); ui.text('SWIPE UP TO THROW', 180, 476, '#fff8ee'); ui.text('LONGER SWIPE: FURTHER', 180, 488, '#ffe0a0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(24, 34, 52, 0.92)', '#ffb02a');
      ui.text('ALL ABOARD!', 180, 244, '#ffb02a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT DEPARTURE', 180, 300, '#c8d8f0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff8ee', '#ffb02a'); ui.text(d.line, 180, 352, '#c8d8f0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(24, 34, 52, 0.9)', '#ffb02a');
      ui.big('BAGGAGE', 180, 160, 30, '#fff8ee', '#ffb02a'); ui.big('HANDLER', 180, 194, 30, '#fff8ee', '#ffb02a'); ui.text('EVERY CASE HAS AN OWNER WATCHING', 180, 236, '#c8d8f0');
      ui.text('SWIPE UP TO THROW IT IN THE HOLD', 180, 260, '#fff8ee'); ui.text('LONGER: FURTHER. LEAN: AIM', 180, 274, '#fff8ee'); ui.text('NEVER MISS A FRAGILE ONE', 180, 292, '#ffe0a0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 330, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 348, '#c8d8f0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(24, 34, 52, 0.92)', '#ffb02a');
      ui.big(G.won ? 'ON TIME!' : 'DELAYED...', 180, 220, 28, '#fff8ee', G.won ? '#ffb02a' : '#8aa0c0'); ui.text(G.won ? 'EVERY BAG ON BOARD, THE CAT TOO' : 'TOO MANY BROKEN THINGS', 180, 264, '#c8d8f0'); ui.text('SCORE ' + G.score, 180, 284, '#fff8ee');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffb02a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { cur: w.cur ? w.cur.type : null, fly: w.fly.length, door: doorOf(G, w), wind: w.wind, rt: G.rt, limit: G.limit, push: !!w.d.push, closing: !!w.d.closing, lv: G.level, lives: G.lives, t: G.t }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (!o.cur || o.fly > 0) return { down: false };
      // aim at the middle of the door where it will be when the case gets there; play the flight out with the wind and fix the throw twice
      const T = TYPE[o.cur], wnd = (tt) => (o.wind === 0 ? 0 : Math.sin((o.t + tt) * 0.35) * 9 + Math.sin((o.t + tt) * 1.3 + 1) * 3);
      let vz = 42, vx = 16; for (let it = 0; it < 6; it++) { const c = { X: L0[0], Y: L0[1], Z: L0[2], vx, vy: vz * LOB, vz, r: 0, spin: 0 }; let tt = 4 / 60; while (c.Z < PZ && c.Y > 0 && tt < 4) { step(c, wnd(tt)); tt += DT; }
        const u = Math.min(1, (o.rt + tt) / o.limit), dx = o.push ? 8 - 18 * u : 8, y1 = o.closing ? 34 - 10 * u : 34, ym = (14 + y1) / 2; if (c.Z < PZ) { vz *= 1.15; continue; }
        vz *= 1 + (c.Y - ym) * -0.008; vx += (dx - c.X) / Math.max(0.3, tt); }
      const sx = vx * T.wt * 2.25 / KX, sy = -vz * T.wt * 2.25 / KZ; plan = { x0: 150, y0: 590, x1: 150 + sx, y1: 590 + sy, f0: f }; return { down: true, x: 150, y: 590 };
    },
  });
})();
