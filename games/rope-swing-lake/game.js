// ROPE SWING LAKE (arcade #18), new 13 Dec 2026 at the arcade quality bar. A summer lake, an old oak on the high bank and a knotted rope.
// Press and hold to leap off the bank on the rope, let go to fly; press again in the air to tuck (you turn faster), let go to open out.
// Land in the deep water (the cutaway shows where the bottom drops away); the friends on the dock hold up a card each for the entry:
// a clean head-first dive scores high, a cannonball always splashes, a flop (doing nothing turns you onto your back) scores 1 or 2.
// Too shallow, the bank, the dock or Mr Osei's canoe costs a life. Five rounds: warm-up; splash Noor; head first; the canoe; golden hour.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, PV = [50, 37], RC = 60, LH = RC - 17.5, W2 = 3.0, GW = W2 * RC, TH0 = -0.7, TK = 4.6, WY = 214, BY = 110, DOCK = 156, DECK = 200, DT = 1 / 60, DAMP = 0.02;
  const LV = [
    { name: 'WARM-UP', line: 'HOLD ON, LET GO OVER THE DEEP WATER', goal: 3, time: 34, par: 22, push: 0.3, need: 'deep' },
    { name: 'CANNONBALL', line: 'HOLD AGAIN IN THE AIR: SPLASH NOOR', goal: 2, time: 44, par: 26, push: 0.3, need: 'noor', noor: true },
    { name: 'HEAD FIRST', line: 'TUCK, THEN OPEN OUT TO DIVE IN CLEAN', goal: 3, time: 46, par: 30, push: 0.32, need: 'clean' },
    { name: 'MR OSEI', line: 'HIS CANOE CROSSES THE DEEP WATER', goal: 3, time: 50, par: 32, push: 0.32, need: 'six', canoe: true },
    { name: 'GOLDEN HOUR', line: 'THE BIG SWING: SCORE 9 OR MORE', goal: 3, time: 52, par: 34, push: 0.62, need: 'nine', gold: true },
  ];
  S.defineSfx('swish', [{ type: 'noise', at: 0, dur: 0.28, vol: 0.07, bp: 1000, q: 0.7, att: 0.08 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.15, bp: 800, q: 0.6, att: 0.01 }, { type: 'sine', f0: 150, f1: 70, at: 0, dur: 0.18, vol: 0.1 }]);
  S.defineSfx('cannon', [{ type: 'noise', at: 0, dur: 0.8, vol: 0.2, bp: 520, q: 0.5, att: 0.01 }, { type: 'sine', f0: 120, f1: 48, at: 0, dur: 0.32, vol: 0.18 }]);
  S.defineSfx('flop', [{ type: 'noise', at: 0, dur: 0.07, vol: 0.22, bp: 2200, q: 1.4 }, { type: 'noise', at: 0.05, dur: 0.32, vol: 0.1, bp: 800, q: 0.6 }]);
  S.defineSfx('cheer', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 2400, q: 1 }, { type: 'noise', at: 0.11, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'noise', at: 0.2, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'triangle', f0: 640, f1: 760, at: 0.05, dur: 0.25, vol: 0.05 }]);
  S.defineSfx('laugh', [{ type: 'triangle', f0: 540, f1: 450, at: 0.1, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 520, f1: 430, at: 0.24, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 500, f1: 390, at: 0.38, dur: 0.14, vol: 0.07 }]);
  S.defineSfx('bonk', [{ type: 'triangle', f0: 240, f1: 90, at: 0, dur: 0.18, vol: 0.1 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.1, bp: 400, q: 0.8 }]);
  const SAM = { skin: '#e8b08a', trunks: '#ff6a2a', stripe: '#ffd23a', hair: '#3a2416' };
  const SAMW = { skin: '#78b4b0', trunks: '#c86852', stripe: '#c8b862', hair: '#1a3442' };      // Sam seen through the water
  const ADE = { skin: '#7a4a2a', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#2ab0a0', 3], sleeves: 'short', bottom: 'shorts', bc: ['#1a6a8a', 3], iris: 'wood' };
  const PIP = { skin: '#f0c8a0', hair: ['#e8b040', 3], hairStyle: 'curls', top: 'tee', c: ['#ff5a8a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a6ad0', 3], bh: 0.84, bw: 0.96, iris: 'sp1' };
  const NOOR = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'long', top: 'tee', c: ['#ffd02a', 4], sleeves: 'short', bottom: 'shorts', bc: ['#ffd02a', 4], iris: 'wood' };
  const OSEI = { skin: '#6a3a22', hair: ['white', 3], hairStyle: 'short', top: 'shirt', c: ['#f0e0b0', 4], sleeves: 'rolled', hat: 'boater', hc: ['#e8d090', 4], band: '#3a6ad0', tache: true, iris: 'wood' };
  const DSKY = [[60, '#2a7ad8'], [130, '#3888e0'], [196, '#4898e8'], [256, '#5aa8ee'], [298, '#6eb8f2'], [330, '#88c8f4'], [640, '#a8d8f6']];
  const GSKY = [[60, '#3a3a8a'], [130, '#5a4a9a'], [196, '#8a5aa0'], [256, '#c86a98'], [298, '#f08a7a'], [330, '#ffae6a'], [640, '#ffd27a']];
  const DLAKE = [[352, '#1e6a8a'], [362, '#2a8ab8'], [380, '#3aa0d0'], [402, '#4ab2de'], [428, '#5cc2ea']], GLAKE = [[352, '#5a3a6a'], [362, '#a8607a'], [380, '#e0867a'], [402, '#f4a478'], [428, '#ffbe7e']];
  const CLOUDS = [[30, 150, 74, 2.0], [200, 92, 96, 1.4], [300, 206, 60, 2.6], [120, 246, 50, 3.0]];
  const WEEDS = [[118, 22, 0], [124, 30, 1.3], [131, 18, 2.4], [150, 26, 0.7], [163, 20, 3.1], [170, 28, 1.9], [92, 10, 0.4], [98, 12, 2.2]];
  let plan = null;

  // ---------- the lake as plain numbers, shared by the game and the bot ----------
  const bottomY = (x) => (x < 38 ? WY + 2 : x < 104 ? WY + 4 + (x - 38) / 66 * 20 : x < 116 ? WY + 24 + (x - 104) / 12 * 68 : WY + 92);
  const faceX = (y) => (y <= BY ? 26 : 26 + 12 * Math.pow((Math.min(WY, y) - BY) / (WY - BY), 0.8));
  const noorX = (t) => 133 + 13 * Math.sin(t * 0.5), canoeX = (t) => 134 + 40 * Math.sin(t * 0.33);
  const STAND = [PV[0] + LH * Math.sin(TH0), PV[1] + LH * Math.cos(TH0) + 17.5];      // where Sam stands on the bank, the rope's end in his raised hands
  function letGo(st) { const th = st.th, om = st.om; st.f = { x: PV[0] + RC * Math.sin(th), y: PV[1] + RC * Math.cos(th), vx: RC * om * Math.cos(th), vy: -RC * om * Math.sin(th), phi: th, om, tuck: false, tuckT: 0, ft: 0 }; st.mode = 'fly'; st.mT = 0; }
  function judge(f) { const a = ((f.phi % TAU) + TAU) % TAU, d = Math.min(a, Math.abs(a - Math.PI), TAU - a);
    if (f.tuck && f.tuckT > 0.1) return { kind: 'cannon', base: 7, d };
    if (d < 0.6) { const head = Math.abs(a - Math.PI) < 1.2, flip = !head && f.phi > 4.5, base = d < 0.22 ? 10 : d < 0.4 ? 9 : 7; return { kind: head ? 'dive' : flip ? 'flip' : 'feet', base: flip ? Math.min(10, base + 1) : base, d }; }
    return { kind: a < Math.PI ? 'backflop' : 'bellyflop', base: d > 1.25 ? 1 : 2, d }; }
  const JIT = [0, 1, -1, 0, -1, 1, 0, 1, 0, -1];
  const cardsOf = (st, r) => [0, 1, 2].map((i) => Math.max(1, Math.min(10, r.base + JIT[(st.jumps * 3 + i) % 10])));
  const counts = (L, st, r) => (L.need === 'deep' ? true : L.need === 'noor' ? r.kind === 'cannon' && Math.abs(st.sx - noorX(st.t)) < 15 : L.need === 'clean' ? r.kind !== 'cannon' && r.base >= 7 : L.need === 'six' ? r.base >= 6 : r.base >= 9);
  function hit(st, why, ev) { const f = st.f; st.mode = 'ouch'; st.mT = 0; st.why = why; st.sx = f.x; st.sy = f.y; ev && ev.push(why); }
  // one step; inp: { down, pressed }; ev collects what happened
  function step(st, L, inp, ev) {
    st.t += DT; st.mT += DT; const R = st.rope, m = st.mode;
    if (m === 'swing' || m === 'stand') { R.th = st.th; R.om = st.om; }
    else if (m === 'fly' || m === 'under' || (m === 'ouch' && st.mT < 0.4)) { R.om += (-W2 * Math.sin(R.th) - 0.7 * R.om) * DT; R.th += R.om * DT; }
    else { R.th += (TH0 - R.th) * Math.min(1, DT * 3.4); R.om = 0; }      // its string pulls it back to the bank
    if (m === 'stand') { st.stT += DT; if (!inp.down) st.armed = true;
      if (inp.pressed && st.armed && st.stT > 0.25) { st.mode = 'swing'; st.mT = 0; st.om = L.push; st.armed = false; ev && ev.push('jump'); } else return; }
    if (st.mode === 'swing') { st.om += (-W2 * Math.sin(st.th) - DAMP * st.om) * DT; st.th += st.om * DT;
      if (!inp.down) { letGo(st); ev && ev.push('let'); }
      else if (st.th < TH0 + 0.01 && st.om < 0) { st.mode = 'stand'; st.mT = 0; st.stT = 0; st.th = TH0; st.om = 0; ev && ev.push('back'); }
      return; }
    if (m === 'fly') { const f = st.f; f.ft += DT; f.tuck = !!inp.down; f.tuckT = f.tuck ? f.tuckT + DT : 0;
      f.vy += GW * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.phi += (f.om + (f.tuck ? TK : 0)) * DT;
      if (f.y > BY - 14 && f.x < faceX(Math.max(BY, f.y)) + 4) { hit(st, 'bank', ev); return; }
      if (f.x > DOCK - 3 && f.y > DECK - 12) { hit(st, 'dock', ev); return; }
      if (L.canoe && f.y > WY - 16 && Math.abs(f.x - canoeX(st.t)) < 17) { hit(st, 'canoe', ev); return; }
      if (f.y >= WY - 3) { if (bottomY(f.x) - WY < 40) { hit(st, 'shallow', ev); return; }
        st.res = judge(f); st.jumps += 1; st.mode = 'under'; st.mT = 0; st.sx = f.x; st.sy = WY; ev && ev.push('splash'); }
      return; }
    if (m === 'under') { if (st.mT > 0.55) { st.mode = 'swim'; st.mT = 0; } return; }
    if (m === 'swim') { st.sx -= 92 * DT; if (st.sx <= 42) { st.sx = 42; st.mode = 'climb'; st.mT = 0; } return; }
    if (m === 'climb') { if (st.mT > 0.45) { st.mode = 'stand'; st.mT = 0; st.stT = 0; st.th = TH0; st.om = 0; st.armed = !inp.down; } return; }
    if (m === 'ouch') { if (st.mT > 0.9) { if (st.why === 'bank' && st.sx < 30) { st.mode = 'stand'; st.mT = 0; st.stT = 0; st.th = TH0; st.om = 0; st.armed = !inp.down; } else { st.mode = 'swim'; st.mT = 0; st.sx = Math.max(44, Math.min(150, st.sx)); } } }
  }
  const fresh = (L) => ({ t: 0, mode: 'stand', th: TH0, om: 0, stT: 0, mT: 0, armed: true, f: null, rope: { th: TH0, om: 0 }, jumps: 0, res: null, sx: 0, sy: 0, why: '' });
  // the bot plays the step forward: let go now, tuck from a to b seconds into the flight
  function sim(st, L, a, b) { const c = JSON.parse(JSON.stringify(st)); step(c, L, { down: false, pressed: false }, null); if (c.mode !== 'fly') return null;
    for (let k = 0; k < 150; k++) { const dn = c.f.ft + DT > a && c.f.ft + DT <= b + 1e-9; step(c, L, { down: dn, pressed: false }, null); if (c.mode !== 'fly') return { mode: c.mode, res: c.res, x: c.sx, t: c.t, ft: c.f.ft, phi: c.f.phi }; } return null; }
  function choose(st, L) {
    const n0 = sim(st, L, -1, -1); if (!n0 || n0.mode !== 'under' || n0.x < 114) return null;
    if (L.need === 'deep') return { a: -1, b: -1 };
    if (L.need === 'noor') { const p = sim(st, L, 0, 9); return p && p.mode === 'under' && p.res.kind === 'cannon' && Math.abs(p.x - noorX(p.t)) < 9 ? { a: 0, b: 9 } : null; }
    const want = L.need === 'clean' ? 7 : L.need === 'six' ? 6 : 9, targets = L.need === 'nine' ? [TAU, Math.PI] : [Math.PI];
    for (const tg of targets) { const tau = (tg - n0.phi) / TK; if (tau < 0.05 || tau > n0.ft - 0.1) continue; let best = null;
      for (let k = -2; k <= 2; k++) { const b = tau + k * DT, p = sim(st, L, 0, b); if (p && p.mode === 'under' && p.res.kind !== 'cannon' && (!best || p.res.base > best.base)) best = { a: 0, b, base: p.res.base }; }
      if (best && best.base >= want) return best; }
    if (L.need === 'six') { const p = sim(st, L, 0, 9); if (p && p.mode === 'under' && p.res.base >= 6) return { a: 0, b: 9 }; }
    return null;
  }

  // ---------- Sam, drawn at any angle: (x, y) his middle, phi his turn (0 upright, pi head down); fl -1 faces left ----------
  function diver(g, b, x, y, phi, pose, C, mood, t, G, fl) {
    fl = fl || 1; const id = G.id(), Z = 1.25, u = [Math.sin(phi), Math.cos(phi)], r = [Math.cos(phi) * fl, -Math.sin(phi) * fl], P = (a, s) => [x + (u[0] * a + r[0] * s) * Z, y + (u[1] * a + r[1] * s) * Z];
    const limb = (p0, p1, w, c, sh) => g.line(p0[0], p0[1], p1[0], p1[1], c, sh, w * Z, id), kick = Math.sin(t * 14);
    let head;
    if (pose === 'tuck') {      // a cannonball: knees to the chest, arms round the shins
      g.ell(...P(1.5, -0.5), 6.2, 6.2, C.trunks, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : nx * 0.5 - ny * 0.6 < -0.5 ? 2 : 3), id); g.line(...P(4.2, -5.4), ...P(4.2, 5.4), C.stripe, 4, 0.9 * Z, id);
      limb(P(3, 1), P(-3, 4.6), 3.2, C.skin, 4); limb(P(-3, 4.6), P(3.5, 5.6), 2.6, C.skin, 3); g.ell(...P(4, 6), 1.5, 1.2, C.skin, 3, id);
      limb(P(-5, -1), P(-1, 5.6), 1.7, C.skin, 4); head = P(-6.4, 0.6);
    } else {
      const arms = pose === 'hang' || pose === 'climb' ? [[-16, -0.8], [-16, 0.8]] : pose === 'dive' ? [[-18, -0.5], [-18, 0.5]] : pose === 'flop' ? [[-9, -11], [-9, 11]] : pose === 'swim' ? [[-8 + kick * 3, 7], [-8 - kick * 3, 6]] : pose === 'mud' ? [[-12, -6], [-12, 6]] : [[-12, -8.5], [-12, 8.5]];
      const legs = pose === 'flop' ? [[16, -6], [16, 6]] : pose === 'mud' ? [[16, -4 + kick * 2], [16, 4 - kick * 2]] : pose === 'swim' ? [[15, -1 + kick * 2], [15, 1 - kick * 2]] : pose === 'climb' ? [[12, 5], [14, 1]] : pose === 'hang' ? [[16, 1.6], [16, 2.6]] : [[17, -0.8], [17, 0.8]];
      limb(P(-6, -2.4), P(...arms[0]), 1.7, C.skin, 3);
      legs.forEach(([a, s], k) => { const kn = pose === 'climb' && k === 0 ? P(9, 6) : P((5 + a) / 2, s * 0.55 + (pose === 'hang' ? 0.8 : 0)); limb(P(5, k ? 1.2 : -1.2), kn, 2.6, C.skin, k ? 3 : 4); limb(kn, P(a, s), 2.2, C.skin, k ? 3 : 4); g.ell(...P(a + 0.6, s), 1.4, 1.2, C.skin, k ? 3 : 4, id); });
      g.poly([P(-6.4, -3.3), P(-6.4, 3.3), P(5, 2.9), P(5, -2.9)], C.skin, (px, py) => { const q = (g.wx(px) - x) * r[0] + (g.wy(py) - y) * r[1]; return q > 1.2 ? 4 : q < -1.6 ? 2 : 3; }, id);      // the chest
      g.poly([P(2.4, -3.1), P(2.4, 3.1), P(7.2, 3.0), P(7.2, -3.0)], C.trunks, (px, py) => { const q = (g.wx(px) - x) * r[0] + (g.wy(py) - y) * r[1]; return q > 1.2 ? 4 : 3; }, id);      // the trunks
      g.line(...P(4.4, 3.05), ...P(7.2, 3.0), C.stripe, 4, 0.9 * Z, id);
      limb(P(-6, 2.4), P(...arms[1]), 1.7, C.skin, 4); [0, 1].forEach((k) => g.ell(...P(arms[k][0] - 0.6, arms[k][1]), 1.3, 1.3, C.skin, 4, id));
      head = pose === 'hang' || pose === 'dive' || pose === 'climb' ? P(-9.6, 0.4) : P(-10.4, 0.4);
    }
    // the head: hair on the crown, a three-quarter face turned the way he faces, the mouth by mood
    const hx = head[0], hy = head[1]; g.ell(hx, hy, 3.8 * Z, 3.8 * Z, C.skin, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.35 ? 5 : nx * 0.5 - ny * 0.6 < -0.5 ? 3 : 4), id);
    const hc = [hx - u[0] * 1.8 * Z, hy - u[1] * 1.8 * Z]; g.ell(hc[0], hc[1], 3.4 * Z, 2.6 * Z, C.hair, 2, id); g.ell(hc[0] - r[0] * 1.6 * Z, hc[1] - r[1] * 1.6 * Z, 2.4 * Z, 2.4 * Z, C.hair, 2, id);
    const F = (a, s) => [hx + (u[0] * a + r[0] * s) * Z, hy + (u[1] * a + r[1] * s) * Z];
    const eye = (s) => { const e = F(0.2, s); if (mood === 'ouch') { g.line(e[0] - 0.7, e[1] - 0.7, e[0] + 0.7, e[1] + 0.7, 'ink', 0, 0.5, id); g.line(e[0] - 0.7, e[1] + 0.7, e[0] + 0.7, e[1] - 0.7, 'ink', 0, 0.5, id); return; }
      g.rect(e[0] - 0.65, e[1] - 0.75, 1.3, 1.5, 'white', 5, id); g.rect(e[0] - 0.2 + r[0] * 0.25, e[1] - 0.45, 0.8, 1.0, 'ink', 0, id); };
    eye(0.6); eye(2.6); const mo = F(2.4, 1.8);
    if (mood === 'joy') g.ell(mo[0], mo[1], 1.5, 1.0, '#a8303a', 2, id); else if (mood === 'fear' || mood === 'ouch') g.ell(mo[0], mo[1], 0.9, 1.2, '#5a1a1a', 1, id); else g.rect(mo[0] - 0.8, mo[1] - 0.3, 1.6, 0.6, '#a85a4a', 2, id);
    g.ell(...F(1.6, 3.1), 0.8, 0.6, '#ff8a7a', 4, id);
    b.outline(id);
  }

  Stage.run({
    slug: 'rope-swing-lake', title: 'ROPE SWING LAKE', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.2], levels: LV, far: true,
    hint: { type: 'hold', x: 180, y: 470 }, uiColors: { edge: '#ffd23a', text: '#ffffff', panel: 'rgba(14, 54, 84, 0.9)', dim: '#5a8aa0' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, drops: [], rings: [], bubs: [], cards: null, cardT: 0, react: '', reactT: 0, wet: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d); w.drops = []; w.rings = []; w.bubs = []; w.cardT = 0; w.reactT = 0; plan = null;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(d.gold ? 0.78 : 0.45, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the lake: the bank and the oak, the cutaway water with its bottom, the dock ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], wyp = Math.round(g.Y(WY));
      const GROUND = [[0, BY], [26, BY], [29, 140], [33, 170], [36, 196], [38, WY], [40, WY + 4], [70, WY + 12], [104, WY + 24], [110, WY + 62], [116, WY + 92], [180, WY + 92], [180, WH], [0, WH]];
      b.clip = wyp; g.poly(GROUND, '#9a6a42', (px, py) => { const x = g.wx(px), y = g.wy(py), q = (((y + Math.sin(x * 0.21) * 2.2 + Math.sin(x * 0.07) * 3) % 11) + 11) % 11; return x > faceX(y) - 2.5 ? 4 : y < BY + 4 ? 2 : q < 1.1 ? 2 : q > 7.5 ? 4 : 3; }); b.clip = 0;
      b.top = wyp; g.poly(GROUND, '#a8a882', (px, py) => { const x = g.wx(px), y = g.wy(py), dep = y - Math.max(WY, bottomY(x)), q = (((y + Math.sin(x * 0.19) * 2.4 + Math.sin(x * 0.06) * 3) % 13) + 13) % 13; return dep < 1.5 ? 5 : dep < 4.5 ? 4 : dep < 9 ? 3 : q < 1.1 ? 1 : 2; }); b.top = 0;
      [[20, 236, 5, 3], [60, 262, 6, 3.5], [36, 292, 4, 2.6], [88, 300, 5, 3], [10, 306, 4, 3], [74, 236, 3, 2]].forEach(([x, y, rx, ry]) => g.ell(x, y, rx, ry, '#6a7a7a', (px, py, nx, ny) => (nx * 0.4 - ny * 0.7 > 0.3 ? 3 : 2)));
      [[62, WY + 9.6], [86, WY + 18], [140, WY + 91]].forEach(([x, y]) => { g.ell(x, y, 1.6, 1.0, '#f0d8c8', 5); g.line(x - 1, y + 0.4, x + 1, y + 0.4, '#c89a88', 3, 0.3); });
      // roots and stones in the bank, grass and flowers on top
      [[27, 118, 20, 132, 14, 150], [30, 146, 24, 160, 26, 176], [34, 180, 28, 190, 31, 204]].forEach(([a, b1, c, d1, e, f]) => { g.line(a, b1, c, d1, '#5a3a22', 2, 0.9); g.line(c, d1, e, f, '#5a3a22', 2, 0.7); });
      [[8, 130], [20, 150], [12, 175], [28, 196], [5, 200]].forEach(([x, y], k) => g.ell(x, y, 2.4 + (k % 2), 1.6, '#a8a8a0', 3));
      g.rect(0, BY - 3, 28, 5, '#5ac04a', (px, py) => (g.wy(py) < BY - 1.6 ? 4 : 3)); for (let x = 0; x < 30; x += 1.5) g.rect(x, BY - 4 - HD.hash(x, 3) * 2.5, 0.6, 3, '#5ac04a', HD.hash(x, 5) < 0.5 ? 5 : 2);
      [[4, '#ffe04a'], [11, 'white'], [17, '#ff8ab0'], [24, '#ffe04a']].forEach(([x, c]) => g.ell(x, BY - 4, 0.9, 0.9, c, 5));
      // the water, bright at the top and deep blue at the bottom, with shafts of sunlight slanting in from the right
      const WATER = [[38, WY], [180, WY], [180, WY + 92], [116, WY + 92], [110, WY + 62], [104, WY + 24], [70, WY + 12], [40, WY + 4]];
      g.poly(WATER, d.gold ? '#3aa8c0' : '#2ab4cc', (px, py) => { const x = g.wx(px), y = g.wy(py), dd = y - WY, shaft = dd > 3 && Math.abs((((x + dd * 0.45) % 46) + 46) % 46 - 23) < (dd < 50 ? 4 : 3); const sh = dd < 3 ? 5 : dd < 16 ? 4 : dd < 38 ? 3 : dd < 64 ? 2 : 1; return sh + (shaft && sh < 5 ? 1 : 0); });
      // the bottom: pebbles, rocks on the drop-off, an old tyre and a lost boot, weed clumps
      for (let x = 40; x < 180; x += 4.5) { const y = bottomY(x) + 1.2, k = HD.hash(x, 8); g.ell(x + k * 2, y, 1.2 + k, 0.9, k < 0.5 ? '#b8a890' : '#8a8478', k < 0.3 ? 4 : 3); }
      [[106, WY + 34, 4, 3], [111, WY + 52, 5, 3.5], [114, WY + 76, 4, 3], [102, WY + 26, 3, 2]].forEach(([x, y, rx, ry]) => g.ell(x, y, rx, ry, '#7a7a84', (px, py, nx, ny) => (nx * 0.4 - ny * 0.7 > 0.3 ? 4 : nx * 0.4 - ny * 0.7 < -0.4 ? 2 : 3)));
      g.ell(146, WY + 89, 7, 2.6, '#3a3a40', 2); g.ell(146, WY + 88.6, 3.4, 1.0, '#1a1a20', 1); g.poly([[124, WY + 91], [130, WY + 91], [131, WY + 88], [127, WY + 87], [127, WY + 83], [124, WY + 83]], '#5a4030', 3);
      WEEDS.forEach(([x]) => { for (let k = -2; k <= 2; k++) g.line(x + k, bottomY(x) + 1, x + k * 1.6, bottomY(x) - 4 - Math.abs(2 - Math.abs(k)) * 1.5, '#2a8a3a', 2, 0.9); });
      // reeds at the foot of the bank
      [[40, 16], [42.5, 22], [45, 14], [47.5, 19], [50, 12]].forEach(([x, h]) => { g.line(x, WY + 2, x - 1, WY - h, '#4a9a3a', 3, 0.8); g.ell(x - 1, WY - h + 2.5, 0.9, 2.4, '#7a4a2a', 3); });
      // the dock: posts (green with weed below the water), a ladder, planks, a towel and a cool box
      [158.5, 172].forEach((x) => { b.clip = wyp; g.rect(x - 1.6, DECK + 4, 3.2, WY - DECK, '#8a6a44', (px) => (g.wx(px) > x ? 2 : 3)); b.clip = 0; b.top = wyp; g.rect(x - 1.6, WY, 3.2, 92, '#3a7a6a', (px) => (g.wx(px) > x ? 2 : 3)); b.top = 0; });
      [155, 159].forEach((x) => g.rect(x, DECK + 2, 0.9, 26, '#c8c8d0', 4)); for (let y = DECK + 6; y < WY + 22; y += 5) g.rect(155, y, 4.9, 0.8, '#c8c8d0', 4);
      g.rect(DOCK, DECK, 30, 4, '#c89458', (px, py) => (g.wy(py) < DECK + 1 ? 5 : 3)); for (let x = DOCK + 5; x < 180; x += 5) g.rect(x, DECK, 0.5, 4, '#8a5a30', 2); g.rect(DOCK, DECK + 4, 30, 1, '#5a3a22', 2);
      g.rect(176, DECK - 2.4, 4, 2.4, '#3a8ad0', 4); g.rect(176, DECK - 2.4, 4, 0.7, 'white', 5);
      // the oak: its trunk leaning out, the long branch with the rope, layers of leaves lit from the right
      g.poly([[1, BY + 2], [18, BY + 2], [16, 84], [14, 46], [12, 14], [3, 14], [5, 50], [2, 88]], '#7a5232', (px, py) => { const x = g.wx(px), y = g.wy(py), c = 9 + (BY - y) * 0.02; return x > c + 3 ? 4 : x < c - 3 ? 2 : HD.hash(Math.floor(x), Math.floor(y / 4)) < 0.25 ? 2 : 3; });
      g.poly([[10, 31], [34, 30], [62, 32], [62, 35.4], [34, 35.6], [10, 40]], '#7a5232', (px, py) => (g.wy(py) < 32.6 ? 4 : 3)); g.line(34, 31, 46, 22, '#7a5232', 3, 1.6);
      g.rect(PV[0] - 1.6, PV[1] - 3, 3.2, 2.4, '#c89a58', 4);
      [[-6, 8, 22, 15], [16, -2, 20, 13], [38, 4, 20, 13], [60, 10, 17, 11], [76, 18, 12, 8], [26, 20, 17, 10], [4, 26, 15, 10], [48, 22, 12, 8], [66, 26, 9, 6]].forEach(([x, y, rx, ry], k) => {
        g.ell(x, y, rx, ry, k % 3 ? '#3a9a3a' : '#2e8a3a', (px, py, nx, ny) => { const q = nx * 0.55 - ny * 0.7, h = HD.hash(Math.floor(g.wx(px) / 2.5), Math.floor(g.wy(py) / 2.5)); return q > 0.55 ? 5 : q > 0.15 ? (h < 0.3 ? 5 : 4) : q > -0.35 ? (h < 0.3 ? 4 : 3) : (h < 0.25 ? 3 : 2); }); });
    },
    // the far side: summer sky and clouds (golden hour: an orange sky and the sun), blue hills, pines, the far water and a sail
    far(G, w, b, cam, s) {
      const gold = !!(w.d && w.d.gold), t = G.t, SK = gold ? GSKY : DSKY, LK = gold ? GLAKE : DLAKE, band = (Q, y) => { for (const q of Q) if (y < q[0]) return q[1]; return Q[Q.length - 1][1]; };
      let y0 = 0; for (const q of SK) { b.rect(0, y0, 360, Math.min(345, q[0]) - y0, q[1], 3, 0, 1); y0 = q[0]; if (y0 >= 345) break; }
      const glow = (cx, cy, rs) => { for (let y = Math.floor(cy - rs[0]); y <= cy + rs[0]; y++) { if (y >= 345) break; const hx = band(SK, y), dy = y + 0.5 - cy; rs.forEach((rr, k) => { if (Math.abs(dy) > rr) return; const hw = Math.sqrt(rr * rr - dy * dy); b.rect(cx - hw, y, hw * 2, 1, hx, 4 + Math.min(1, k), 0, 1); }); } };
      if (gold) { glow(296, 318, [58, 40]); b.ell(296, 318, 18, 18, '#fff0b0', 3, 0, 1); } else { glow(306, 112, [46, 30]); b.ell(306, 112, 15, 15, '#fffbe0', 3, 0, 1); }
      CLOUDS.forEach(([x0, y, wd, sp], i) => { const x = ((x0 + t * sp) % 460) - 70, top = gold ? '#ffc8a0' : 'white', bot = gold ? '#c87a9a' : '#d0e2f4';
        b.rect(x, y - 5, wd, 6, bot, 3, 0, 1); for (let k = 0; k < 4; k++) { const cx = x + wd * (0.18 + 0.64 * k / 3), ry = 6 + ((k + i) % 2) * 4; b.ell(cx, y - 7, wd * 0.18, ry, top, 3, 0, 1); } b.rect(x + 3, y - 3, wd - 6, 3, bot, 3, 0, 1); });
      // hills, then a band of pines along the far shore, with a red boathouse
      b.poly([[0, 330], [0, 302], [60, 286], [120, 300], [190, 278], [260, 296], [320, 284], [360, 292], [360, 330]], gold ? '#9a6aa8' : '#6a9ad0', 3, 0, 1);
      b.poly([[0, 336], [0, 314], [90, 306], [170, 318], [240, 304], [360, 316], [360, 336]], gold ? '#7a5a8a' : '#5a8ac0', 3, 0, 1);
      for (let x = -4; x < 364; x += 6) { const h = 12 + HD.hash(x, 41) * 14; b.poly([[x - 5, 346], [x + 5, 346], [x, 346 - h]], gold ? '#3a3a52' : '#1e6a4a', 3, 0, 1); b.poly([[x, 346 - h], [x + 5, 346], [x + 2, 346]], gold ? '#5a4a62' : '#2e8a5a', 3, 0, 1); }
      b.rect(248, 334, 16, 10, '#c84a3a', 3, 0, 1); b.poly([[246, 335], [266, 335], [256, 328]], '#7a2a2a', 3, 0, 1); b.rect(254, 338, 4, 6, '#3a1a1a', 3, 0, 1);
      y0 = 345; for (const q of LK) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      for (let i = 0; i < 34; i++) { const x = (i * 97 + 13) % 360, y = 356 + (i * 37) % 70, on = (Math.floor(t * 3 + i * 0.7) % 4) !== 0, near = gold ? Math.abs(x - 296) < 50 : true; if (on && near) b.rect(x, y, gold ? 5 : 3, 1, gold ? '#fff0a0' : 'white', 4, 0, 1); }
      const sx = ((40 + t * 5) % 420) - 30; b.poly([[sx - 7, 371], [sx + 7, 371], [sx + 5, 374], [sx - 5, 374]], 'white', 4, 0, 1); b.poly([[sx, 352], [sx, 370], [sx + 9, 370]], 'white', 5, 0, 1); b.poly([[sx - 1, 354], [sx - 1, 370], [sx - 7, 370]], gold ? '#ffd0a0' : '#e8f0ff', 4, 0, 1); b.rect(sx - 5, 375, 10, 1, gold ? '#ffd0a0' : '#d8f0ff', 4, 0, 1);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st; tickParts(w, G.punch ? dt * 0.3 : dt); w.cardT -= dt; w.reactT -= dt; w.wet -= dt;
      if (G.punch) return;
      const ev = []; step(st, d, { down: G.in.down, pressed: G.in.pressed }, ev);
      ev.forEach((e) => {
        if (e === 'jump' || e === 'let') G.sfx('swish');
        else if (e === 'back') G.float('TOO SLOW', STAND[0] + 4, STAND[1] - 30, 'white');
        else if (e === 'splash') { const r = st.res, f = st.f, c = cardsOf(st, r), sum = c[0] + c[1] + c[2], ok = counts(d, st, r), flop = r.kind === 'backflop' || r.kind === 'bellyflop';
          w.cards = c; w.cardT = 2.4; w.react = r.base >= 9 ? 'cheer' : flop ? 'laugh' : 'clap'; w.reactT = 2.4;
          splash(w, f.x, r.kind === 'cannon' ? 2.2 : flop ? 1.4 : r.base >= 9 ? 0.45 : 0.9, G);
          G.add(sum * 10 * G.level, f.x, WY - 30);
          G.callout({ cannon: 'CANNONBALL!', dive: r.base >= 10 ? 'PERFECT DIVE!' : r.base >= 9 ? 'GREAT DIVE!' : 'HEAD FIRST!', flip: 'BACKFLIP!', feet: 'FEET FIRST!', backflop: 'BACK FLOP!', bellyflop: 'BELLY FLOP!' }[r.kind], flop ? 'cream' : 'gold');
          G.sfx(r.kind === 'cannon' ? 'cannon' : flop ? 'flop' : 'splash'); G.sfx(flop ? 'laugh' : 'cheer');
          if (d.noor && r.kind === 'cannon') { if (Math.abs(f.x - noorX(st.t)) < 15) { w.wet = 1.8; G.float('SPLASHED NOOR!', f.x, WY - 44, 'gold'); } else G.float('MISSED NOOR', f.x, WY - 44, 'white'); }
          else if (!ok && d.need !== 'deep') G.float(d.need === 'noor' ? 'HOLD TO TUCK!' : d.need === 'nine' ? 'NEEDS A 9' : 'NOT CLEAN', f.x, WY - 44, 'white');
          if (ok) G.gain(1);
          if (G.mode === 'play' && (r.base >= 9 || flop || (d.noor && w.wet > 0))) G.closeUp(f.x, WY - 14, 3.2, 0.45); }
        else if (e === 'shallow' || e === 'bank' || e === 'dock' || e === 'canoe') { G.sfx('bonk'); if (e !== 'bank') splash(w, st.sx, 0.6, G); w.react = 'wince'; w.reactT = 1.6;
          G.hurt({ shallow: 'TOO SHALLOW!', bank: 'THE BANK!', dock: 'THE DOCK!', canoe: 'MR OSEI!' }[e]); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, sy = Math.round(g.Y(WY));
      // the surface glinting, weeds swaying, fish, bubbles, rings, the splash
      for (let x = 38; x < WW; x += 3) g.rect(x, WY - 0.5 + Math.sin(x * 0.4 + t * 3) * 0.4, 3, 0.9, '#c8f6ff', 5);
      WEEDS.forEach(([x, h, ph]) => { const by = bottomY(x) - 2; let px = x, py = by; for (let k = 1; k <= 5; k++) { const nx = x + Math.sin(t * 1.4 + ph + k * 0.6) * k * 0.8, ny = by - h * k / 5; g.line(px, py, nx, ny, '#3aa84a', k < 3 ? 2 : 3, 1.5 - k * 0.15); px = nx; py = ny; } });
      for (let i = 0; i < 3; i++) { const ph = t * (0.3 + i * 0.13) + i * 2, fx = 140 + Math.sin(ph) * 20, dir = Math.cos(ph) > 0 ? 1 : -1, fy = WY + 40 + i * 16 + Math.sin(t * 1.3 + i) * 2, c = i === 1 ? '#ff9a3a' : '#c8d8e0';
        g.ell(fx, fy, 3.2, 1.6, c, (px, py, nx, ny) => (ny < -0.2 ? 4 : 3)); g.poly([[fx - dir * 3, fy], [fx - dir * 5.6, fy - 1.9], [fx - dir * 5.6, fy + 1.9]], c, 2); g.rect(fx + dir * 1.8 - 0.3, fy - 0.7, 0.7, 0.7, 'ink', 0); }
      w.bubs.forEach((q) => g.ell(q.x, q.y, 0.8, 0.8, '#d8f8ff', 4));
      // the rope: held, swinging free, or coming back to the bank
      const R = st.rope, rEnd = [PV[0] + LH * Math.sin(R.th), PV[1] + LH * Math.cos(R.th)]; g.line(PV[0], PV[1], rEnd[0], rEnd[1], '#d8b070', 3, 0.9); for (let k = 1; k < 4; k++) g.rect(PV[0] + (rEnd[0] - PV[0]) * k / 4 - 0.5, PV[1] + (rEnd[1] - PV[1]) * k / 4 - 0.5, 1, 1, '#a88048', 3);
      g.ell(rEnd[0] + Math.sin(R.th) * 3.4, rEnd[1] + Math.cos(R.th) * 3.4, 1.8, 1.8, '#c89a58', 3);
      // the friends on the dock (cards up after a jump), Noor in the water or on her ring, Mr Osei's canoe
      const K = g.K * 0.7, cardsUp = w.cardT > 0 && w.cards, re = w.reactT > 0 ? w.react : '', bob = Math.sin(t * 3);
      const friend = (spec, x, y, i, side) => { const ex = re === 'laugh' ? 'smile' : re === 'cheer' ? 'hope' : re === 'wince' ? 'worry' : 'calm', arm = cardsUp ? [[0.3, 0.4], [2.9, 0.25]] : re === 'cheer' ? [[2.7 + bob * 0.2, 0.3], [2.7 - bob * 0.2, 0.3]] : re === 'laugh' ? [[0.7, 2.0], [0.7, 2.0]] : re === 'clap' ? [[1.0, 1.6 + bob * 0.3], [1.0, 1.6 + bob * 0.3]] : [[0.15, 0.3], [0.15, 0.3]];
        const o = PP.draw(b, g.X(x), g.Y(y), spec, { K, id: G.id(), expr: ex, look: -0.6, side, arms: arm, lean: re === 'laugh' ? Math.sin(t * 9) * 0.6 : 0, breath: Math.sin(t * 2 + i) > 0 });
        if (cardsUp) { const [hx, hy] = o.hands[1], n = w.cards[i], cw = n >= 10 ? 15 : 10, del = Math.min(1, Math.max(0, (2.4 - w.cardT - i * 0.12) * 6)); if (del > 0) { b.rect(hx - cw / 2 - 1, hy - 13, cw + 2, 12, 'ink', 0, 0, 1); b.rect(hx - cw / 2, hy - 12, cw, 10, 'white', 5, 0, 1); HD.btext(b, String(n), hx, hy - 10.5, n >= 7 ? '#2a6ad0' : '#d83a3a', 3, 'c'); } } return o; };
      friend(ADE, 166, DECK, 0, -1); friend(PIP, 176, DECK, 2, -1);
      if (d.noor) { const nx = noorX(st.t); b.clip = Math.round(g.Y(WY - 1.6)); friend(NOOR, nx, WY + 13, 1, -1); b.clip = 0; if (w.wet > 0) for (let k = 0; k < 5; k++) g.rect(nx - 5 + k * 2.5, WY - 20 + ((t * 40 + k * 7) % 14), 0.7, 1.4, '#c8f0ff', 5);
        g.ell(nx, WY - 0.6, 9, 2.8, '#ff5a9a', (px, py, nx2, ny) => (ny < -0.3 ? 5 : ny > 0.4 ? 3 : 4)); g.ell(nx, WY - 1.4, 4.4, 1.0, '#c8306a', 2); }
      else { b.clip = Math.round(g.Y(WY - 0.5)); friend(NOOR, 151, WY + 14 + bob * 0.5, 1, -1); b.clip = 0; [146, 156].forEach((x, k) => g.rect(x - 2 + Math.sin(t * 4 + k) * 1.2, WY - 0.6, 4, 0.8, 'white', 5)); }
      if (d.canoe) { const cx = canoeX(st.t), dir = Math.cos(st.t * 0.33) > 0 ? 1 : -1; b.clip = Math.round(g.Y(WY - 3.4)); const o = PP.draw(b, g.X(cx - dir * 3), g.Y(WY + 8), OSEI, { K: K * 0.95, id: G.id(), expr: 'calm', look: dir * 0.5, side: dir, arms: [[1.2, 0.6], [1.2, 0.6]] }); b.clip = 0;
        const pa = Math.sin(st.t * 2.4), px = cx - dir * 3 + pa * 6; g.line(px - 2, WY - 13, px + 2 * dir, WY + 3, '#a87a4a', 3, 0.8); g.ell(px + 2 * dir, WY + 2, 1.2, 2.4, '#a87a4a', 3);
        g.poly([[cx - 20, WY - 6], [cx - 16, WY - 3.4], [cx + 16, WY - 3.4], [cx + 20, WY - 6], [cx + 15, WY + 1.6], [cx - 15, WY + 1.6]], '#d84a3a', (px2, py) => (g.wy(py) < WY - 2.6 ? 4 : g.wy(py) > WY ? 2 : 3)); g.rect(cx - 16, WY - 3.8, 32, 0.8, '#f0e0b0', 5); }
      // dragonflies over the reeds
      for (let i = 0; i < 2; i++) { const x = 60 + Math.sin(t * 0.7 + i * 3) * 30 + Math.sin(t * 3.1 + i) * 4, y = 176 + i * 12 + Math.sin(t * 1.9 + i) * 6, fl = Math.floor(t * 30 + i) % 2;
        g.line(x - 2.4, y, x + 2.4, y, i ? '#3ac8e8' : '#4ae08a', 4, 0.6); g.line(x - 0.4, y, x - 2, y - (fl ? 2 : 0.6), 'white', 4, 0.5); g.line(x - 0.4, y, x + 1.2, y - (fl ? 2 : 0.6), 'white', 4, 0.5); }
      // Sam: on the bank, on the rope, in the air, under the water, swimming back, climbing up
      const m = st.mode, mood = m === 'ouch' ? 'ouch' : st.res && (m === 'under' || m === 'swim') ? (st.res.base >= 7 ? 'joy' : 'fear') : m === 'fly' ? 'fear' : 'calm';
      let x = STAND[0], y = STAND[1], phi = 0, pose = 'hang', fl = 1;
      if (m === 'stand') { y += Math.sin(t * 2.2) * 0.4; }
      else if (m === 'swing') { const u = Math.min(1, st.mT / 0.15), cx = PV[0] + RC * Math.sin(st.th), cy = PV[1] + RC * Math.cos(st.th); x = STAND[0] + (cx - STAND[0]) * u; y = STAND[1] + (cy - STAND[1]) * u; phi = st.th * u; }
      else if (m === 'fly') { const f = st.f, a = ((f.phi % TAU) + TAU) % TAU; x = f.x; y = f.y; phi = f.phi; pose = f.tuck ? 'tuck' : Math.abs(a - Math.PI) < 0.9 ? 'dive' : 'fly'; }
      else if (m === 'under') { const u = st.mT / 0.55, r = st.res, a0 = ((st.f.phi % TAU) + TAU) % TAU; x = st.sx - u * 4; y = WY + 4 + Math.sin(u * Math.PI) * 20; phi = a0 > Math.PI ? a0 + (TAU - a0) * u : a0 * (1 - u); pose = r && r.kind === 'cannon' && u < 0.4 ? 'tuck' : 'fly'; fl = 1; }
      else if (m === 'swim') { x = st.sx; y = WY + 9; phi = 0.35; pose = 'swim'; fl = -1; }
      else if (m === 'climb') { const u = Math.min(1, st.mT / 0.45), e = u * u * (3 - 2 * u); x = 42 + (STAND[0] - 42) * e - Math.sin(u * Math.PI) * 6; y = (WY - 6) + (STAND[1] - (WY - 6)) * e; pose = 'climb'; fl = -1; phi = 0.25 * (1 - e); }
      else if (m === 'ouch') { const why = st.why; if (why === 'shallow') { x = st.sx; y = WY - 4; phi = Math.PI; pose = 'mud'; } else if (why === 'bank' && st.sx < 30) { x = Math.max(8, st.sx); y = BY - 4; phi = Math.PI / 2; pose = 'flop'; } else { const u = Math.min(1, st.mT / 0.3); x = Math.max(44, Math.min(150, st.sx)); y = st.sy + (WY + 4 - st.sy) * u; phi = Math.PI / 2 * u; pose = 'flop'; } }
      if (y > WY - 26 && y < WY + 30) { b.clip = sy; diver(g, b, x, y, phi, pose, SAM, mood, t, G, fl); b.clip = 0; b.top = sy; diver(g, b, x, y, phi, pose, SAMW, mood, t, G, fl); b.top = 0; }
      else diver(g, b, x, y, phi, pose, y > WY ? SAMW : SAM, mood, t, G, fl);
      if (m === 'ouch' && st.mT < 0.9) for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; g.rect(x + Math.cos(a) * 7 - 0.6, Math.min(y, WY - 2) - 12 + Math.sin(a) * 2 - 0.6, 1.2, 1.2, 'gold', 5, 0, 1); }
      if (m === 'swim') for (let k = 0; k < 2; k++) g.rect(x - 6 + k * 4 + Math.sin(t * 14 + k) * 1.5, WY - 1.2, 2, 1.2, 'white', 5);
      // rings on the water and the splash itself, over everything
      w.rings.forEach((q) => { [-1, 1].forEach((sd) => g.rect(q.x + sd * q.r - 2.4, WY - 0.6, 4.8, 1.0, 'white', q.life > 0.6 ? 5 : 4)); });
      w.drops.forEach((p) => g.rect(p.x - 0.8, p.y - 0.8, p.col ? 2.2 : 1.6, p.col ? 2.6 : 1.6, p.col ? 'white' : '#bff0ff', 5));
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#bfe8ff', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got, rows = ['0001000', '0011100', '0111110', '1111111', '1111111', '0111110', '0011100']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + (k - 3) * 2 - 1, 6 + j * 2, 2, 2, on ? (j > 1 && j < 4 && k === 2 ? '#e8faff' : '#3ac0f0') : '#1a3a52'); })); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#1a3a44'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#06101a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ffd23a'); ui.text(d.name, 180, 624, '#ffffff');
      // the three cards, big, after each jump
      if (w.cardT > 0 && w.cards) [['ADE', 0], ['NOOR', 1], ['PIP', 2]].forEach(([nm, i]) => { const del = (2.4 - w.cardT) - i * 0.12; if (del < 0) return; const x = 180 + (i - 1) * 62, y0 = 52 + Math.max(0, 0.12 - del) * 120, n = w.cards[i];
        ui.box(x - 24, y0, 48, 50, '#fffaf0', '#1a2a3a'); ui.big(String(n), x, y0 + 6, 28, n >= 7 ? '#2a6ad0' : '#d83a3a', n >= 7 ? '#1a4aa0' : '#a82a2a', 'c'); ui.text(nm, x, y0 + 40, '#3a4a5a'); });
      if (G.mode === 'play' && G.level <= 3) { const m = st.mode, f = st.f, msg = m === 'stand' && G.level === 1 && G.rt < 12 ? 'PRESS AND HOLD TO SWING' : m === 'swing' && G.level === 1 ? 'LET GO OVER THE DEEP WATER' : m === 'fly' && G.level === 2 && f && f.ft < 0.4 ? 'HOLD TO TUCK INTO A BALL' : m === 'fly' && G.level === 3 && f && f.ft < 0.5 ? 'TUCK, THEN LET GO TO OPEN OUT' : null;
        if (msg) { ui.box(70, 520, 220, 18, 'rgba(14, 54, 84, 0.88)', '#ffd23a'); ui.text(msg, 180, 526, '#ffffff'); } }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(14, 54, 84, 0.92)', '#ffd23a');
      ui.text('WHAT A SPLASH!', 180, 244, '#ffd23a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#bfe8ff'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#ffd23a'); ui.text(d.line, 180, 352, '#bfe8ff'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(14, 54, 84, 0.9)', '#ffd23a');
      ui.big('ROPE SWING', 180, 164, 30, '#ffffff', '#ffd23a'); ui.big('LAKE', 180, 196, 26, '#ffffff', '#3ac0f0'); ui.text('SAM AND THE GANG AT THE OLD OAK', 180, 230, '#bfe8ff');
      ui.text('PRESS AND HOLD TO SWING OUT', 180, 252, '#ffffff'); ui.text('LET GO TO FLY, HOLD AGAIN TO TUCK', 180, 266, '#ffffff'); ui.text('LAND IN THE DEEP WATER', 180, 284, '#ffd23a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#bfe8ff'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(14, 54, 84, 0.92)', '#ffd23a');
      ui.big(G.won ? 'KING OF THE LAKE' : 'TOMORROW, AGAIN', 180, 220, 22, '#ffffff', G.won ? '#ffd23a' : '#8ab0c8'); ui.text(G.won ? 'TENS FROM THE WHOLE DOCK' : 'THE LAKE WON TODAY', 180, 264, '#bfe8ff'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffd23a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1];
      if (st.mode === 'stand') { plan = null; return { down: st.armed && st.stT > 0.3 }; }
      if (st.mode === 'swing') { if (st.mT < 0.1) return { down: true }; const p = choose(st, L); if (p) { plan = p; return { down: false }; } return { down: true }; }
      if (st.mode === 'fly' && plan) { const ft = st.f.ft; return { down: ft + DT > plan.a && ft + DT <= plan.b + 1e-9 }; }
      return { down: false };
    },
  });

  // ---------- the splash: drops in a crown (a column for a cannonball), rings spreading, bubbles rising ----------
  function splash(w, x, k, G) { const n = Math.round(14 * k + 6);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (G.rand() - 0.5) * (k > 1.6 ? 1.0 : 1.7), v = (60 + G.rand() * 80) * (0.7 + k * 0.32); w.drops.push({ x: x + (G.rand() - 0.5) * 8, y: WY - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4 }); }
    if (k > 1.6) for (let i = 0; i < 22; i++) w.drops.push({ x: x + (G.rand() - 0.5) * 7, y: WY - 2, vx: (G.rand() - 0.5) * 24, vy: -150 - G.rand() * 100, life: 1.6, col: 1 });
    for (let i = 0; i < 3; i++) w.rings.push({ x, r: 2 + i * 4, life: 1.6 - i * 0.25 });
    for (let i = 0; i < Math.round(6 + k * 5); i++) w.bubs.push({ x: x + (G.rand() - 0.5) * 10, y: WY + 6 + G.rand() * 22, vy: -(12 + G.rand() * 16), life: 1.2 + G.rand() });
  }
  function tickParts(w, dt) {
    w.drops = w.drops.filter((p) => { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.y < WY + 1 && p.life > 0; });
    w.rings = w.rings.filter((q) => { q.r += 20 * dt; q.life -= dt; return q.life > 0; });
    w.bubs = w.bubs.filter((q) => { q.y += q.vy * dt; q.x += Math.sin(q.y * 0.4) * 5 * dt; q.life -= dt; return q.life > 0 && q.y > WY + 2; });
  }
})();
