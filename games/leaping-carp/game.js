// LEAPING CARP (arcade #25), new 13 Dec 2026 at the arcade quality bar. A lazy river on a summer afternoon: Hank stands in the bow of
// a little aluminium boat with a big landing net while Marge steers. The outboard scares the carp out of the water in silver arcs
// straight at the boat. Tap to swing the net: a carp in the hoop during the swing is netted, and it drops into the cooler as the net
// comes back. One that flies into the boat counts too. One that flies into Hank is a SPLAT to the face (a life). Each swing costs some
// arm strength, which comes back. Five rounds: a slow cruise; full throttle; the big ones (worth two); double jumps; a sunset run.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.6, CAMX = 96, CAMY = 190, WY = 214, DECK = 204, PX = 100, PY = 191, NL = 36, SW = 0.2, BK = 0.32, TH0 = -0.5, TH1 = 1.9, CR = 10, GRAV = 200, DT = 1 / 60;
  const LV = [
    { name: 'SLOW CRUISE', line: 'TAP TO SWING THE NET', goal: 6, time: 32, par: 18, gap: 1.6, spd: 30 },
    { name: 'FULL THROTTLE', line: 'THE ENGINE SCARES MORE OF THEM', goal: 8, time: 36, par: 22, gap: 1.15, spd: 48 },
    { name: 'THE BIG ONES', line: 'A BIG CARP COUNTS TWICE', goal: 9, time: 36, par: 22, gap: 1.3, spd: 40, big: 0.35 },
    { name: 'DOUBLE JUMPS', line: 'THEY COME IN PAIRS', goal: 10, time: 38, par: 24, gap: 1.45, spd: 44, pair: 0.6 },
    { name: 'SUNSET RUN', line: 'EVERYTHING, AND THE SUN GOING DOWN', goal: 12, time: 42, par: 28, gap: 1.05, spd: 50, big: 0.2, pair: 0.3, gold: true },
  ];
  S.defineSfx('motor', [{ type: 'sawtooth', f0: 70, f1: 74, at: 0, dur: 0.5, vol: 0.03, bp: 300 }]);
  S.defineSfx('swing', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.07, bp: 1200, q: 0.8, att: 0.05 }]);
  S.defineSfx('leap', [{ type: 'noise', at: 0, dur: 0.15, vol: 0.07, bp: 1400, q: 0.8 }]);
  S.defineSfx('net', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.1, bp: 700, q: 1 }, { type: 'triangle', f0: 500, f1: 700, at: 0.04, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('catch', [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 659, f1: 659, at: 0.09, dur: 0.09, vol: 0.07 }, { type: 'triangle', f0: 784, f1: 784, at: 0.18, dur: 0.16, vol: 0.07 }]);
  S.defineSfx('splat', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.2, bp: 1600, q: 1.2 }, { type: 'triangle', f0: 180, f1: 90, at: 0.02, dur: 0.25, vol: 0.1 }]);
  S.defineSfx('flop', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.12, bp: 2000, q: 1.2 }, { type: 'noise', at: 0.12, dur: 0.05, vol: 0.1, bp: 2000, q: 1.2 }]);
  S.defineSfx('plop', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.08, bp: 800, q: 0.7 }, { type: 'sine', f0: 200, f1: 100, at: 0, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('laugh', [{ type: 'triangle', f0: 620, f1: 520, at: 0.1, dur: 0.09, vol: 0.06 }, { type: 'triangle', f0: 600, f1: 500, at: 0.24, dur: 0.09, vol: 0.06 }, { type: 'triangle', f0: 580, f1: 460, at: 0.38, dur: 0.14, vol: 0.06 }]);
  const HANK = { skin: '#e8a880', hair: ['#8a6a4a', 2], hairStyle: 'short', top: 'waistcoat', c: ['#6a7a3a', 3], c2: ['#c8b070', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#4a5a3a', 2], hat: 'flatcap', hc: ['#d8302a', 3], tache: true, shoes: ['#2a2a2a', 1], bw: 1.12, belly: 0.6, iris: 'wood' };
  const MARGE = { skin: '#f0c8a0', hair: ['#c8783a', 3], hairStyle: 'bob', top: 'blouse', c: ['#3ab0d0', 3], hat: 'bigHat', hc: ['#f4d23a', 4], band: '#e8303e', iris: 'wood' };
  let tapped = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the river as plain steps, shared by the game and the bot ----------
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  function netAng(n) { if (n.ph === 'swing') { const u = clamp(n.t / SW, 0, 1); return TH0 + (TH1 - TH0) * (1 - Math.pow(1 - u, 2)); } if (n.ph === 'back') { const u = clamp(n.t / BK, 0, 1); return TH1 + (TH0 - TH1) * u * u * (3 - 2 * u); } return TH0 + Math.sin(n.t * 2) * 0.04; }
  const netHead = (th) => [PX + NL * Math.sin(th), PY - NL * Math.cos(th)];
  function spawn(st, L, dt0, mate) { const big = mate ? mate.big : rnd(st) < (L.big || 0), x = mate ? mate.x + 6 : 142 + rnd(st) * 18, vx = mate ? mate.vx - 4 : big ? -(40 + rnd(st) * 20) : -(48 + rnd(st) * 32), vy = mate ? mate.vy + 6 : big ? -(118 + rnd(st) * 24) : -(125 + rnd(st) * 40);
    st.carp.push({ s: 'under', t: -dt0, x, y: WY + 22, big, vx, vy, ang: 0, id: st.n++ }); return st.carp[st.carp.length - 1]; }
  // inp: { tap }
  function step(st, L, inp, ev) {
    st.t += DT; st.arm = Math.min(4, st.arm + 0.8 * DT); st.bonkT = Math.max(0, st.bonkT - DT); const n = st.net; n.t += DT;
    if (inp.tap && n.ph === 'rest' && st.arm >= 1) { n.ph = 'swing'; n.t = 0; st.arm -= 1; ev && ev.push('swing'); }
    if (n.ph === 'swing' && n.t >= SW) { n.ph = 'back'; n.t = 0; }
    else if (n.ph === 'back' && n.t >= BK) { n.ph = 'rest'; n.t = 0; let v = 0; st.carp.forEach((c) => { if (c.s === 'net') { c.s = 'cool'; v += c.big ? 2 : 1; } }); if (v) { st.got += v; ev && ev.push('catch:' + v); } }
    const [hx, hy] = netHead(netAng(n));
    if (st.t >= st.next) { const c1 = spawn(st, L, 0); if (rnd(st) < (L.pair || 0)) spawn(st, L, 0.12, c1); st.next = st.t + L.gap * (0.8 + 0.4 * rnd(st)); }
    for (const c of st.carp) {
      if (c.s === 'under') { c.t += DT; c.y = WY + 22 - Math.max(0, c.t) * 22; if (c.t >= 0.8) { c.s = 'fly'; c.y = WY; ev && ev.push('leap:' + c.id); } continue; }
      if (c.s === 'net') { c.x = hx; c.y = hy + 3; continue; }
      if (c.s !== 'fly') { c.t += DT; if (c.s === 'face' || c.s === 'water') { c.vy += GRAV * DT; c.x += c.vx * DT; c.y = Math.min(WY + 30, c.y + c.vy * DT); } continue; }
      c.vy += GRAV * DT; c.x += c.vx * DT; c.y += c.vy * DT; c.ang = Math.atan2(c.vy, c.vx);
      if (n.ph === 'swing' && Math.hypot(c.x - hx, c.y - hy) < CR + (c.big ? 3 : 0)) { c.s = 'net'; ev && ev.push('net'); continue; }
      if (Math.abs(c.x - 96) < 6 && c.y > 166 && c.y < 202) { c.s = 'face'; c.t = 0; c.vx = 20; c.vy = -40; st.bonkT = 0.9; ev && ev.push('bonk'); continue; }
      if (c.vy > 0 && c.y >= DECK - 3 && c.x > 44 && c.x < 112) { c.s = 'boat'; c.t = 0; c.y = DECK - 2; st.got += c.big ? 2 : 1; ev && ev.push('boat:' + (c.big ? 2 : 1)); continue; }
      if (c.vy > 0 && c.y >= WY) { c.s = 'water'; c.t = 0; c.vy = 30; ev && ev.push('plop:' + c.id); }
    }
    st.carp = st.carp.filter((c) => c.s !== 'cool' && !((c.s === 'water' || c.s === 'face' || c.s === 'boat') && c.t > 1.3) && c.x > -30);
  }
  const fresh = (seed) => ({ t: 0, r: seed, net: { ph: 'rest', t: 0 }, carp: [], next: 0.9, n: 0, arm: 4, bonkT: 0, got: 0 });
  // the bot: would a swing started now catch a carp?
  function at(c, tt) { if (c.s === 'fly') return [c.x + c.vx * tt, c.y + c.vy * tt + 0.5 * GRAV * tt * tt]; if (c.s === 'under' && c.t + tt >= 0.8) { const u = c.t + tt - 0.8; return [c.x + c.vx * u, WY + c.vy * u + 0.5 * GRAV * u * u]; } return null; }
  function faceTime(c) { for (let k = 0; k < 150; k++) { const p = at(c, k * DT); if (!p) continue; if (Math.abs(p[0] - 96) < 6 && p[1] > 166 && p[1] < 202) return k * DT; if (p[1] > WY + 1 && k > 3) return Infinity; } return Infinity; }
  function swingScore(st, delay) { let sc = 0; for (const c of st.carp) { if (c.s !== 'fly' && c.s !== 'under') continue; const tf = faceTime(c);
      for (let k = 1; k <= Math.round(SW / DT); k++) { const tt = (delay + k) * DT; if (tt >= tf) break; const th = TH0 + (TH1 - TH0) * (1 - Math.pow(1 - clamp(k * DT / SW, 0, 1), 2)), [hx, hy] = netHead(th), p = at(c, tt); if (!p) continue;
        if (Math.hypot(p[0] - hx, p[1] - hy) < CR - 2 + (c.big ? 3 : 0)) { sc += tf < Infinity ? 3 : 1; break; } } } return sc; }
  function swingCatches(st) { if (st.net.ph !== 'rest' || st.arm < 1) return false; const now = swingScore(st, 0); if (now <= 0) return false; for (let d = 2; d <= 14; d += 2) if (swingScore(st, d) > now) return false; return true; }

  // ---------- a carp at any angle, its head the way it flies ----------
  function carp(g, b, x, y, ang, big, t, id, flop) {
    const sz = big ? 1.5 : 1, a = ang + (flop ? Math.sin(t * 30) * 0.4 : 0), ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + (u * ca - v * sa) * sz, y + (u * sa + v * ca) * sz];
    const body = []; for (let k = 0; k < 16; k++) { const q = k / 16 * TAU; body.push(P(Math.cos(q) * 7, Math.sin(q) * 2.8)); }
    const wag = Math.sin(t * 20) * 1.2; g.poly([P(-6, 0), P(-11, -3.2 + wag), P(-10, 0), P(-11, 3.2 + wag)], '#a8885a', 3, id);
    g.poly(body, '#c8a878', (px, py) => { const qx = g.wx(px) - x, qy = g.wy(py) - y, v = (-qx * sa + qy * ca) / sz; return v < -1.2 ? 2 : v > 1.4 ? 5 : v > 0.4 ? 4 : 3; }, id);
    g.poly([P(-1, -2.4), P(2, -4.6), P(3, -2.4)], '#8a6a4a', 3, id); g.poly([P(0, 2.2), P(2.4, 3.8), P(3, 2.2)], '#a8885a', 3, id);
    const e = P(4.6, -0.8); g.ell(e[0], e[1], 1.2 * sz, 1.2 * sz, 'white', 5, id); g.rect(e[0] - 0.4 * sz, e[1] - 0.4 * sz, 0.8 * sz, 0.8 * sz, 'ink', 0, id); const m = P(6.6, 0.6); g.ell(m[0], m[1], 0.8 * sz, 0.9 * sz, '#5a2a2a', 1, id);
    for (let k = -1; k <= 2; k++) { const s1 = P(k * 1.6, -0.6), s2 = P(k * 1.6 + 0.8, 0.4); g.line(s1[0], s1[1], s2[0], s2[1], '#a8885a', 2, 0.3, id); }
    b.outline(id); }
  function shadeEll(b, cx, cy, rx, ry, k) { const ya = Math.max(0, Math.floor(cy - ry)), yb = Math.min(b.H, Math.ceil(cy + ry)); for (let y = ya; y < yb; y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) >= 1) continue; const hw = rx * Math.sqrt(1 - dy * dy), xa = Math.max(0, Math.round(cx - hw)), xb = Math.min(b.W, Math.round(cx + hw));
    for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } }
  function splash(w, x, k, wy, G) { const n = Math.round(10 * k + 4); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (G.rand() - 0.5) * 1.7, v = (50 + G.rand() * 60) * (0.7 + k * 0.35); w.drops.push({ x: x + (G.rand() - 0.5) * 6, y: wy - 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2, wy }); } for (let i = 0; i < 2; i++) w.rings.push({ x, y: wy, r: 2 + i * 4, life: 1.2 - i * 0.2 }); }

  Stage.run({
    slug: 'leaping-carp', title: 'LEAPING CARP', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.8], levels: LV, far: true,
    hint: { type: 'tap', x: 180, y: 300 }, uiColors: { edge: '#f4c83a', text: '#ffffff', panel: 'rgba(20, 60, 60, 0.92)', dim: '#6a9a9a' },
    camera: () => ({ x: CAMX, y: CAMY, k: KP }), establish: () => ({ x: CAMX, y: CAMY, k: KP }),
    setup(G) { return { st: null, drops: [], rings: [], motorT: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(1 + Math.floor(G.rand() * 1e6)); w.drops = []; w.rings = []; tapped = false;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(d.gold ? 0.8 : 0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the river under the surface, and the boat: a grey jon boat, the cooler, a red outboard ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, WY, WW, WH - WY, d.gold ? '#3a8a8a' : '#2a9a98', (px, py) => { const y = g.wy(py) - WY; return y < 2 ? 5 : y < 14 ? 4 : y < 40 ? 3 : y < 76 ? 2 : 1; });
      g.rect(0, WY, WW, WH - WY, d.gold ? '#3a8a8a' : '#2a9a98', (px, py) => { const x = g.wx(px), y = g.wy(py) - WY, sh2 = y > 3 && Math.abs((((x + y * 0.5) % 64) + 64) % 64 - 32) < 2.2; return (y < 2 ? 5 : y < 14 ? 4 : y < 40 ? 3 : y < 76 ? 2 : 1) + (sh2 && y > 14 && y < 52 ? 1 : 0); });
      g.rect(0, WH - 10, WW, 10, '#6a5a3a', (px, py) => (g.wy(py) < WH - 9 ? 3 : 2)); for (let i = 0; i < 30; i++) { const x = HD.hash(i, 3) * 180, y = WH - 9 + HD.hash(i, 5) * 3; g.ell(x, y, 1.6 + HD.hash(i, 7) * 2.6, 1.2, '#8a8a80', HD.hash(i, 9) < 0.5 ? 3 : 2); }
      g.poly([[38, 198], [112, 198], [120, 193], [117, 206], [108, 214], [46, 214], [38, 206]], '#a8b0b8', (px, py) => { const y = g.wy(py); return y < 199.5 ? 5 : y > 211 ? 2 : y > 207 ? 3 : 4; });
      for (let x = 44; x < 112; x += 5) { g.rect(x, 201, 0.8, 0.8, '#e0e8f0', 5); g.rect(x + 2.5, 209, 0.8, 0.8, '#7a828a', 2); }
      g.rect(38, 197, 82, 1.4, '#7a828a', 2); g.rect(60, 190, 16, 9, 'white', (px, py) => (g.wy(py) < 191.5 ? 5 : 4)); g.rect(59, 189, 18, 2.4, '#3a8ad0', 4); g.rect(66, 186.6, 4, 2.4, '#3a8ad0', 3);
      g.rect(78, 193, 10, 2, '#8a6a4a', 3); g.rect(48, 194, 9, 2, '#8a6a4a', 3);
      g.rect(28, 182, 12, 12, '#d8302a', (px, py) => (g.wy(py) < 184 ? 5 : g.wx(px) < 30 ? 2 : 3)); g.rect(29, 186, 10, 1.2, 'white', 5); g.rect(32, 194, 3, 26, '#3a3a40', 2); g.rect(30, 216, 7, 3, '#3a3a40', 2);
    },
    // the sky, the far hills and the far bank sliding past, with reeds and willows
    far(G, w, b, cam, s) {
      const d = w.d || LV[0], st = w.st, sh = (st ? st.t : 0) * (d.spd || 30), gold = !!d.gold, hy = Math.round(320 + (WY - cam.y) * cam.k), o = hy - 428;
      const SK = gold ? [[60, '#3a3a8a'], [120, '#7a4a9a'], [180, '#c85a8a'], [240, '#f07a6a'], [300, '#ffa85a'], [640, '#ffd27a']] : [[60, '#2a7ad8'], [120, '#3a8ae0'], [180, '#52a0ea'], [240, '#72b8f0'], [300, '#96ccf4'], [640, '#bfe2f6']];
      let y0 = 0; for (const q of SK) { const y1 = q[0] === 640 ? 640 : q[0] + o; b.rect(0, y0, 360, y1 - y0, q[1], 3, 0, 1); y0 = y1; }
      if (gold) { b.ell(260, 300 + o, 30, 30, '#ffd890', 5, 0, 1); b.ell(260, 300 + o, 20, 20, '#fff4c0', 5, 0, 1); } else for (let i = 0; i < 3; i++) { const x = ((i * 150 - sh * 0.05) % 460 + 460) % 460 - 50, y = 60 + i * 50 + o * 0.5; for (let k = 0; k < 4; k++) b.ell(x + k * 15, y - (k % 2) * 6, 15, 10, 'white', 5, 0, 1); b.rect(x - 6, y, 64, 5, '#dce8f6', 4, 0, 1); }
      for (let k = 0; k < 6; k++) { const x = ((k * 80 - sh * 0.1) % 480 + 480) % 480 - 60; b.ell(x, 360 + o, 70, 34, gold ? '#9a6a8a' : '#6a9ac0', 3, 0, 1); }
      b.rect(0, 360 + o, 360, 68, gold ? '#5a6a3a' : '#3a8a3a', 3, 0, 1);
      for (let k = 0; k < 12; k++) { const x = ((k * 46 - sh * 0.4) % 552 + 552) % 552 - 60, h = 20 + HD.hash(k, 9) * 26; b.rect(x + 14, 400 + o - h * 0.3, 3, h * 0.3 + 4, '#5a4a2a', 3, 0, 1); for (let q = 0; q < 4; q++) b.ell(x + 15 + (q - 1.5) * 9, 392 + o - h * 0.6 - (q % 2) * 6, 13, 11, k % 3 ? (gold ? '#4a6a3a' : '#2e8a3a') : (gold ? '#6a7a3a' : '#4aa040'), 3, 0, 1); }
      b.rect(0, 410 + o, 360, 18, gold ? '#8a7a4a' : '#7a6a4a', 3, 0, 1); for (let k = 0; k < 40; k++) { const x = ((k * 23 - sh * 0.5) % 920 + 920) % 920 - 10; b.rect(x, 404 + o - (k % 3) * 3, 1.4, 12 + (k % 3) * 3, gold ? '#8a9a3a' : '#5aa040', 3, 0, 1); }
      for (let k = 0; k < 18; k++) { const x = ((k * 41 + 7 - sh * 0.8) % 738 + 738) % 738 - 20; b.rect(x, hy + 2 + (k % 4) * 6, 14, 1, 'white', 4, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in; tickParts(w, G.punch ? dt * 0.3 : dt); w.motorT -= dt; if (w.motorT <= 0 && G.mode === 'play') { w.motorT = 0.5; G.sfx('motor'); }
      if (G.punch) return;
      const ev = []; step(st, d, { tap: !!I.pressed && G.mode === 'play' }, ev);
      ev.forEach((e) => { const [k, v] = e.split(':'), c = st.carp.find((q) => q.id === +v);
        if (k === 'swing') G.sfx('swing');
        else if (k === 'leap') { G.sfx('leap'); if (c) splash(w, c.x, 0.6, WY, G); }
        else if (k === 'net') { G.sfx('net'); G.float('NETTED!', 130, 150, 'gold'); }
        else if (k === 'catch') { G.sfx('catch'); G.add(60 * +v * G.level, 68, 180); G.gain(+v); }
        else if (k === 'boat') { G.sfx('flop'); G.add(80 * +v * G.level, 80, 180); G.float('IN THE BOAT!', 80, 170, 'gold'); G.gain(+v); }
        else if (k === 'bonk') { G.sfx('splat'); G.sfx('laugh'); G.hurt('SPLAT!'); if (G.mode === 'play') G.closeUp(96, 182, 3.8, 0.5); }
        else if (k === 'plop') { G.sfx('plop'); if (c) splash(w, c.x, 0.5, WY, G); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, sh = st.t * d.spd;
      // ripples sliding past, glints, the wake behind the boat, the engine's noise rings, the propeller turning
      for (let k = 0; k < 14; k++) { const x = ((k * 31 + 5 - sh) % 210 + 210) % 210 - 15; g.rect(x, WY - 0.6 + (k % 3) * 0.3, 8 + (k % 4) * 3, 0.9, 'white', k % 2 ? 5 : 4); }
      for (let k = 0; k < 7; k++) { const x = 36 - k * 7 - (t * 30 % 7), y = WY - 1 + Math.sin(t * 6 + k) * 0.6; g.ell(x, y, 4 + k * 0.6, 1.4 + k * 0.1, 'white', 5); }
      for (let k = 0; k < 3; k++) { const r = ((t * 1.4 + k / 3) % 1) * 30; if (r > 4) for (let q = -3; q <= 3; q++) { const a = -Math.PI / 2 + q * 0.32; g.rect(34 + Math.cos(a) * r - 0.5, 184 + Math.sin(a) * r * 0.8 - 0.5, 1, 1, 'white', 4, 0, 1); } }
      { const pa = t * 30; g.line(33.5, 219, 33.5 + Math.cos(pa) * 3, 219 + Math.sin(pa) * 1.4, '#8a8a90', 3, 0.8); g.line(33.5, 219, 33.5 - Math.cos(pa) * 3, 219 - Math.sin(pa) * 1.4, '#8a8a90', 3, 0.8); for (let k = 0; k < 4; k++) g.ell(28 - k * 4 - (t * 20) % 4, 220 + Math.sin(t * 4 + k) * 2, 0.9, 0.9, '#d8f8ff', 4); }
      for (let k = 0; k < 9; k++) { const x0 = 12 + k * 21 + (k % 3) * 4, h = 10 + (k % 4) * 5; let px = x0, py = WH - 9; for (let q = 1; q <= 4; q++) { const nx = x0 + Math.sin(t * 1.6 + k + q * 0.7) * q * 0.9, ny = WH - 9 - h * q / 4; g.line(px, py, nx, ny, '#3a8a3a', q < 3 ? 2 : 3, 1.2); px = nx; py = ny; } }
      // carp gathering under the surface before they leap
      st.carp.forEach((c) => { if (c.s !== 'under') return; const u = clamp(c.t / 0.8, 0, 1); g.ell(c.x, c.y, (c.big ? 10 : 7) * (0.6 + u * 0.4), 2.4, '#1e6a68', 2); g.poly([[c.x + 6, c.y], [c.x + 10, c.y - 2.4], [c.x + 10, c.y + 2.4]], '#1e6a68', 2); });
      // Marge at the tiller, laughing when Hank gets slapped
      b.clip = Math.round(g.Y(198.5)); PP.draw(b, g.X(46), g.Y(214), MARGE, { K: g.K * 1.0, id: G.id(), expr: st.bonkT > 0 ? 'smile' : 'calm', look: 0.6, side: 1, arms: [[0.9, 0.6], [st.bonkT > 0 ? 2.3 : 0.7, 0.8]], lean: st.bonkT > 0 ? Math.sin(t * 12) * 0.5 : 0, breath: Math.sin(t * 2) > 0 }); b.clip = 0;
      // the cooler's catch: tails sticking out
      for (let k = 0; k < Math.min(6, st.got); k++) { const x = 61 + k * 2.6, y = 188 - (k % 2); g.poly([[x, y + 2], [x - 1.4, y - 2], [x + 1.4, y - 2]], '#c8a878', 3); }
      // Hank and his net
      const th = netAng(st.net), [hx, hy] = netHead(th), bonk = st.bonkT > 0, ex = bonk ? 'splat' : st.net.ph === 'swing' ? 'hope' : 'calm';
      PP.draw(b, g.X(96), g.Y(DECK), HANK, { K: g.K * 1.05, id: G.id(), expr: ex, look: 0.7, side: 1, arms: [[0.9, 1.2], [clamp(Math.PI - th, 0.4, 3.0), 0.25]], breath: Math.sin(t * 2.4) > 0, lean: bonk ? -0.8 : 0 });
      if (bonk) { const u = 1 - st.bonkT / 0.9; g.poly([[90 - u * 20, 160 - u * 24 + u * u * 40], [98 - u * 20, 160 - u * 24 + u * u * 40], [96 - u * 20, 156 - u * 24 + u * u * 40], [91 - u * 20, 156 - u * 24 + u * u * 40]], '#d8302a', 3); for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; g.rect(96 + Math.cos(a) * 8 - 0.6, 164 + Math.sin(a) * 2 - 0.6, 1.2, 1.2, 'gold', 5, 0, 1); } }
      g.line(PX, PY, hx - Math.sin(th) * 6, hy + Math.cos(th) * 6, '#a87a4a', 3, 1.0);
      { const pts = []; for (let k = 0; k < 14; k++) { const q = k / 14 * TAU, u = Math.cos(q) * 6.5, v = Math.sin(q) * 2.6; pts.push([hx + u * Math.cos(th) - v * Math.sin(th) * 0, hy + u * Math.sin(th) * 1 + v]); } for (let k = 0; k < 14; k++) { const a = pts[k], c = pts[(k + 1) % 14]; g.line(a[0], a[1], c[0], c[1], '#3a3a40', 2, 0.7); }
        const bag = [hx + Math.sin(th) * 1.5, hy + 8]; [0, 3, 7, 10].forEach((k) => g.line(pts[k][0], pts[k][1], bag[0], bag[1], '#d8d8d0', 4, 0.35)); }
      // the carp: flying, in the net, flopping in the boat, bouncing off Hank, back into the river
      st.carp.forEach((c) => { if (c.s === 'under') return; if (c.s === 'water' && c.y > WY + 4) return;
        if (c.s === 'net') carp(g, b, hx, hy + 4, Math.PI / 2 + Math.sin(t * 20) * 0.3, c.big, t, G.id(), true);
        else if (c.s === 'boat') carp(g, b, c.x, DECK - 3, Math.sin(t * 26) * 0.6, c.big, t, G.id(), true);
        else carp(g, b, c.x, c.y, c.s === 'face' ? c.ang + st.t * 14 : c.ang, c.big, t, G.id(), false); });
      w.rings.forEach((q) => { [-1, 1].forEach((sd) => g.rect(q.x + sd * q.r - 2.4, q.y - 0.6, 4.8, 1.0, 'white', q.life > 0.6 ? 5 : 4)); });
      w.drops.forEach((q) => g.rect(q.x - 0.8, q.y - 0.8, 1.6, 1.6, '#d8f8ff', 5));
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#d8f0e0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 8 + i * 16, on = i < G.got, c = on ? '#e0c890' : '#1a3a3a'; ui.px(x - 4, 9, 7, 4, c); ui.px(x + 3, 8, 3, 6, c); if (on) ui.px(x - 3, 10, 1, 1, '#1a1a1a'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#1a3a3a'); })); }
      ui.text('ARM', 26, 34, '#d8f0e0'); for (let i = 0; i < 4; i++) { const f = clamp(st.arm - i, 0, 1); ui.px(44 + i * 14, 30, 12, 7, '#0a1a1a'); ui.px(45 + i * 14, 31, 10 * f, 5, f >= 1 ? '#f4c83a' : '#8a7a3a'); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#0a1a1a'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#f4c83a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(60, 470, 240, 18, 'rgba(20, 60, 60, 0.88)', '#f4c83a'); ui.text('TAP TO SWING WHEN ONE FLIES IN', 180, 476, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 60, 60, 0.92)', '#f4c83a');
      ui.text('A FULL COOLER!', 180, 244, '#f4c83a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#d8f0e0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#f4c83a'); ui.text(d.line, 180, 352, '#d8f0e0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(20, 60, 60, 0.9)', '#f4c83a');
      ui.big('LEAPING', 180, 164, 30, '#ffffff', '#f4c83a'); ui.big('CARP', 180, 196, 30, '#ffffff', '#ff8a5a'); ui.text('HANK, MARGE AND A VERY JUMPY RIVER', 180, 234, '#d8f0e0');
      ui.text('TAP TO SWING THE NET', 180, 256, '#ffffff'); ui.text('NET THE CARP IN THE AIR', 180, 270, '#ffffff'); ui.text('OR TAKE ONE IN THE FACE', 180, 288, '#f4c83a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#d8f0e0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(20, 60, 60, 0.92)', '#f4c83a');
      ui.big(G.won ? 'KING OF THE RIVER' : 'TOO MANY FISH FACES', 180, 220, 20, '#ffffff', G.won ? '#f4c83a' : '#8ab0b0'); ui.text(G.won ? 'MARGE IS STILL LAUGHING' : 'HANK NEEDS A LIE DOWN', 180, 264, '#d8f0e0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4c83a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (tapped) { tapped = false; return { down: false, x: 180, y: 300 }; }
      if (o.punch || !o.st) return { down: false };
      if (swingCatches(o.st)) { tapped = true; return { down: true, x: 180, y: 300 }; }
      return { down: false };
    },
  });

  function tickParts(w, dt) {
    w.drops = w.drops.filter((p) => { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.y < p.wy + 1 && p.life > 0; });
    w.rings = w.rings.filter((q) => { q.r += 20 * dt; q.life -= dt; return q.life > 0; });
  }
})();
