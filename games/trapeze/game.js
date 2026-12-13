// TRAPEZE (arcade #17), new 13 Dec 2026 at the arcade quality bar. A flying-trapeze rig on a city rooftop at sunset. Tap to leave the board,
// tap again to let go of your bar: Teo, your catcher, hangs by his knees from the other bar and swings at his own pace, so leave when your
// hands will meet his. After the catch he drops you safely in the net, or tap to fly back to your own bar for a bonus.
// Five rounds: first flight; Teo's own rhythm; the somersault (tap in the air to tuck); a lazy catcher; the night show.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 180, WH = 320, KP = 2.0, PA = [48, 36], LA = 42, PC = [146, 36], LC = 44, AA = 1.05, TA = 2.4, WA = 2 * Math.PI / TA, GRAV = 95, NETY = 214, R = 7, DT = 1 / 60;
  // the sky in bands (bottom of each band in screen pixels, colour) and the city, worked out once
  const DSKY = [[64, '#2c2470'], [128, '#44288a'], [186, '#663098'], [238, '#90389c'], [284, '#bc4692'], [326, '#e2587c'], [362, '#fa7462'], [394, '#ff9450'], [422, '#ffb24c'], [450, '#ffcc5c'], [640, '#ffe07a']];
  const NSKY = [[90, '#141a4c'], [180, '#1a2160'], [256, '#222870'], [322, '#2e2e80'], [378, '#3e328c'], [424, '#563894'], [462, '#763c92'], [640, '#94468c']];
  const CLOUDS = [[30, 132, 84, 2.2], [230, 106, 110, 1.6], [130, 196, 120, 2.8], [330, 228, 70, 2.0], [10, 268, 96, 3.2], [200, 300, 130, 2.4]];
  const TOWERS = []; (() => { let x = -6; while (x < 366) { const wd = 14 + Math.floor(HD.hash(x, 7) * 16), near = Math.abs(x + wd / 2 - 272) < 40, top = 352 + Math.floor(HD.hash(x, 9) * 70) + (near ? 40 : 0); TOWERS.push({ far: true, x, w: wd, top, mast: HD.hash(x, 11) < 0.25 }); x += wd + 1 + Math.floor(HD.hash(x, 13) * 4); }
    x = -10; let n = 0; while (x < 366) { const wd = 20 + Math.floor(HD.hash(x, 17) * 18), near = Math.abs(x + wd / 2 - 272) < 46, top = 380 + Math.floor(HD.hash(x, 19) * 84) + (near ? 46 : 0); TOWERS.push({ far: false, x, w: wd, top, tank: HD.hash(x, 23) < 0.3 && wd > 24, mast: HD.hash(x, 29) < 0.22, neon: n % 4 === 1 && wd > 24 ? ['#ff5ab0', '#5af0ff', '#ffd23a'][n % 3] : null }); x += wd + 2 + Math.floor(HD.hash(x, 31) * 6); n++; } })();
  const LV = [
    { name: 'FIRST FLIGHT', line: 'TAP ON HEP!, THEN TAP TO LET GO', goal: 2, time: 34, par: 18, tc: 2.4, ac: 0.95, hep: true, hour: 0.7 },
    { name: 'HIS OWN RHYTHM', line: 'TEO SWINGS FASTER', goal: 3, time: 46, par: 26, tc: 2.0, ac: 0.95, hep: true, hour: 0.74 },
    { name: 'THE SOMERSAULT', line: 'TAP IN THE AIR TO TURN OVER', goal: 4, time: 50, par: 32, tc: 2.8, ac: 0.95, hep: true, somer: true, hour: 0.8 },
    { name: 'A LAZY CATCHER', line: 'HIS SWING COMES AND GOES', goal: 3, time: 50, par: 30, tc: 2.2, ac: 0.95, lazy: true, hour: 0.86 },
    { name: 'THE NIGHT SHOW', line: 'NO HEP! OVER THE MUSIC', goal: 3, time: 54, par: 32, tc: 2.6, ac: 0.95, night: true, somer: true, hour: 0.12 },
  ];
  S.defineSfx('hep', [{ type: 'sawtooth', f0: 520, f1: 600, at: 0, dur: 0.12, vol: 0.08, bp: 1200 }]);
  S.defineSfx('swoosh', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.08, bp: 900, q: 0.6, att: 0.08 }]);
  S.defineSfx('clap', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 2400, q: 1 }, { type: 'noise', at: 0.1, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'noise', at: 0.18, dur: 0.06, vol: 0.1, bp: 2400, q: 1 }, { type: 'noise', at: 0.3, dur: 0.6, vol: 0.12, bp: 1800, q: 0.4 }]);
  S.defineSfx('slap', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.14, bp: 1800, q: 1.2 }, { type: 'triangle', f0: 300, f1: 200, at: 0, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('net', [{ type: 'sine', f0: 160, f1: 90, at: 0, dur: 0.25, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.06, bp: 600, q: 0.7 }]);
  S.defineSfx('ooh', [{ type: 'triangle', f0: 400, f1: 300, at: 0, dur: 0.5, vol: 0.06 }]);
  const MIRA = { leo: '#2ab0b0', leo2: '#1a8a90', skin: '#f0c8a0', skin2: '#d8a07a', hair: '#4a2a1a' };
  const TEO = { leo: '#d83a3a', leo2: '#a82a2a', skin: '#c88a5a', skin2: '#a86a42', hair: '#1a1018' };
  const FOLK = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'long', top: 'dress', c: ['#ffd02a', 4], iris: 'sp1' }, { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['#3a8ad0', 3], bottom: 'trousers', bc: ['#e8d8b0', 4], iris: 'wood' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'curls', top: 'tee', c: ['#ff7a9a', 3], sleeves: 'short', iris: 'wood' }, { skin: '#e0b088', hair: ['white', 3], hairStyle: 'bun', top: 'blouse', c: ['#7ad05a', 3], iris: 'wood' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'bob', top: 'tee', c: ['#c86aff', 3], sleeves: 'short', iris: 'wood' }, { skin: 'skin', hair: ['#d8783a', 3], hairStyle: 'slick', top: 'shirt', c: ['white', 4], neck: 'bow', acc: '#e8302a', iris: 'rock' },
  ];
  let plan = null, held = false;

  // ---------- the rules as plain steps, shared by the game and the bot ----------
  const thA = (tau) => -AA * Math.cos(WA * tau), dthA = (tau) => AA * WA * Math.sin(WA * tau);
  const cAmp = (L, t) => L.lazy ? L.ac * (0.78 + 0.22 * Math.sin(t * 0.5)) : L.ac;
  const thC = (L, t, ph) => cAmp(L, t) * Math.sin(2 * Math.PI / L.tc * t + ph), dthC = (L, t, ph) => (thC(L, t + 0.001, ph) - thC(L, t - 0.001, ph)) / 0.002;
  const handA = (th) => [PA[0] + LA * Math.sin(th), PA[1] + LA * Math.cos(th)], handC = (th) => [PC[0] + LC * Math.sin(th), PC[1] + LC * Math.cos(th)];
  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  // one step of the world; tap: the player tapped this frame; ev collects what happened
  function step(st, L, tap, ev) {
    st.t += DT; const m = st.mode;
    if (m === 'board') { st.thA = -AA; st.boardT += DT; if (tap && st.boardT > 0.3) { st.mode = 'swing'; st.tau = 0; ev && ev.push('go'); } return; }
    if (m !== 'climb') { st.tau += DT; st.thA = thA(st.tau); } else { st.thA += (-AA - st.thA) * Math.min(1, DT * 3); }
    if (m === 'swing') { if (tap) { const [hx, hy] = handA(st.thA), w = dthA(st.tau); st.mode = 'fly'; st.f = { x: hx, y: hy, vx: LA * w * Math.cos(st.thA), vy: -LA * w * Math.sin(st.thA), ang: st.thA, spin: w * 0.55, tuck: 0, flips: 0 }; ev && ev.push('let'); }
      else if (st.tau > TA * 2.05) { st.mode = 'fly'; const [hx, hy] = handA(st.thA); st.f = { x: hx, y: hy, vx: 0, vy: 0, ang: st.thA, spin: 0, tuck: 0, flips: 0 }; ev && ev.push('slip'); } }
    else if (m === 'fly' || m === 'back') { const f = st.f; if (tap && L.somer && m === 'fly' && !f.tuck && !f.flips) { f.tuck = 0.5; ev && ev.push('tuck'); }
      f.vy += GRAV * DT; f.x += f.vx * DT; f.y += f.vy * DT; if (f.tuck > 0) { f.ang += (2 * Math.PI / 0.5) * DT; f.tuck -= DT; if (f.tuck <= 0) { f.tuck = 0; f.flips = 1; } } else f.ang += f.spin * DT;
      const straight = !f.tuck && Math.abs(wrap(f.ang)) < 1.15;
      if (m === 'fly') { const [cx, cy] = handC(thC(L, st.t, st.ph)); if (straight && Math.hypot(f.x - cx, f.y - cy) < R) { st.mode = 'caught'; st.catchT = 0; ev && ev.push(f.flips ? 'catch2' : 'catch'); return; } }
      else { const [ax, ay] = handA(st.thA); if (straight && Math.hypot(f.x - ax, f.y - ay) < R) { st.mode = 'home'; ev && ev.push('return'); return; } }
      if (f.y > NETY - 34) { st.mode = 'net'; st.f.vy = Math.min(st.f.vy, 120); ev && ev.push(m === 'back' ? 'missback' : 'miss'); } }
    else if (m === 'caught') { st.catchT += DT; const th = thC(L, st.t, st.ph), [cx, cy] = handC(th); st.f = { x: cx, y: cy, vx: 0, vy: 0, ang: th, spin: 0, tuck: 0, flips: st.f.flips };
      if (tap && st.catchT > 0.25) { const w = dthC(L, st.t, st.ph); st.mode = 'back'; st.f = { x: cx, y: cy, vx: LC * w * Math.cos(th), vy: -LC * w * Math.sin(th), ang: th, spin: w * 0.55, tuck: 0, flips: 0 }; ev && ev.push('letback'); }
      else if (st.catchT > L.tc * 0.95) { st.mode = 'net'; st.f.vy = 10; st.f.vx = 0; ev && ev.push('drop'); } }
    else if (m === 'home') { const [ax, ay] = handA(st.thA); st.f = { x: ax, y: ay, vx: 0, vy: 0, ang: st.thA, spin: 0, tuck: 0, flips: 0 }; if (st.thA < -AA * 0.92 && dthA(st.tau) < 0.3) { st.mode = 'board'; st.boardT = 0; ev && ev.push('board'); } }
    else if (m === 'net') { const f = st.f; f.vy += GRAV * 1.2 * DT; f.y += f.vy * DT; f.x += f.vx * DT; const tgt = wrap(f.ang) < 0 ? -Math.PI / 2 : Math.PI / 2; f.ang += (tgt - wrap(f.ang)) * Math.min(1, DT * 5); if (f.y > NETY - 4) { f.y = NETY - 4; if (f.vy > 30) { f.vy = -f.vy * 0.45; ev && ev.push('bounce'); } else { st.mode = 'climb'; st.climbT = 1.3; } } }
    else if (m === 'climb') { st.climbT -= DT; if (st.climbT <= 0) { st.mode = 'board'; st.boardT = 0; } }
  }
  const fresh = (G, L) => ({ t: 0, tau: 0, thA: -AA, mode: 'board', boardT: 0, ph: G.rnd(0, 6.28), f: null, catchT: 0, climbT: 0 });

  // ---------- an acrobat drawn at any angle: hands at (x, y), the body hanging along phi; poses: hang, tuck, catcher, fall ----------
  function acro(g, b, x, y, phi, C, pose, G, mood) {
    const id = G.id(), Z = 1.25, u = [Math.sin(phi), Math.cos(phi)], r = [Math.cos(phi), -Math.sin(phi)], P = (a, s2) => [x + (u[0] * a + r[0] * s2) * Z, y + (u[1] * a + r[1] * s2) * Z];
    const limb = (p0, p1, w, c, sh) => g.line(p0[0], p0[1], p1[0], p1[1], c, sh, w * Z, id);
    if (pose === 'tuck') { const hip = P(14, 0), kn = P(8, 3.4), ft = P(14, 5.4), sh = P(6, 0); limb(hip, kn, 2.6, C.leo, 4); limb(kn, ft, 2.0, C.skin, 3); limb(sh, kn, 1.6, C.skin, 4);
      g.poly([P(5, -2.8), P(5, 2.8), P(14, 2.4), P(14, -2.4)].map((p) => p), C.leo, 4, id); }
    else { const legBend = pose === 'catcher', hipA = 18, ftA = 30, spread = pose === 'fall' ? 3 : 0.6;
      // arms from the hands to the shoulders, either side of the head
      limb(P(0, -0.8), P(9, -3.2), 1.6, C.skin, 4); limb(P(0, 0.8), P(9, 3.2), 1.6, C.skin, 3);
      g.poly([P(8.6, -3.4), P(8.6, 3.4), P(hipA, 2.6), P(hipA, -2.6)].map((p) => p), C.leo, (px, py) => { const qx = g.wx(px) - x, qy = g.wy(py) - y, side = qx * r[0] + qy * r[1]; return side > 1 ? 3 : 4; }, id);
      g.poly([P(hipA - 2.6, -2.6), P(hipA - 2.6, 2.6), P(hipA, 2.6), P(hipA, -2.6)].map((p) => p), C.leo2, 3, id);
      if (legBend) { const kn = P(hipA + 9, 0); limb(P(hipA, -1.2), kn, 2.4, C.skin, 4); limb(P(hipA, 1.2), kn, 2.4, C.skin, 3); limb(kn, P(hipA + 9 + 0, 0).map((v, i) => v + (i ? -u[1] : -u[0]) * 0 + r[i] * 7), 2.0, C.skin, 3); }
      else { limb(P(hipA, -1.4), P(ftA, -spread), 2.4, C.skin, 4); limb(P(hipA, 1.4), P(ftA, spread), 2.4, C.skin, 3); g.ell(...P(ftA + 0.6, -spread), 1.5, 1.5, C.skin, 4, id); g.ell(...P(ftA + 0.6, spread), 1.5, 1.5, C.skin, 3, id); }
      if (pose !== 'catcher') for (let k = 0; k < 4; k++) { const sp = P(10 + k * 2, (k % 2 ? 1 : -1) * 1.2); g.rect(sp[0] - 0.3, sp[1] - 0.3, 0.6, 0.6, 'gold', 5, id); } }
    // the head, between the arms
    const hd = pose === 'tuck' ? P(3.6, 0) : P(10.6, 0), hx = hd[0], hy = hd[1]; g.ell(hx, hy, 4.1, 4.1, C.skin, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : 4), id);
    const hairC = P((pose === 'tuck' ? 3.6 : 10.6) - 2.2, 0); g.ell(hairC[0], hairC[1], 3.7, 3.7, C.hair, 2, id); const bun = P((pose === 'tuck' ? 3.6 : 10.6) - 4.6, 0); if (C === MIRA) g.ell(bun[0], bun[1], 2.0, 2.0, C.hair, 3, id);
    const eye = (s2) => { const e = [hx + u[0] * 0.8 + r[0] * s2, hy + u[1] * 0.8 + r[1] * s2]; g.rect(e[0] - 0.55, e[1] - 0.55, 1.1, 1.1, 'ink', 0, id); g.rect(e[0] - 0.15, e[1] - 0.55, 0.4, 0.4, 'white', 5, id); }; eye(-1.5); eye(1.5);
    const mo = [hx + u[0] * 2.5, hy + u[1] * 2.5]; if (mood === 'joy') g.ell(mo[0], mo[1], 1.4, 1.0, '#a83a3a', 2, id); else if (mood === 'fear') g.ell(mo[0], mo[1], 1.0, 1.2, '#5a1a1a', 1, id); else g.rect(mo[0] - 0.9, mo[1] - 0.35, 1.8, 0.7, '#a85a4a', 2, id); g.ell(hx + r[0] * 2.4 + u[0] * 1.6, hy + r[1] * 2.4 + u[1] * 1.6, 0.8, 0.6, '#ff8a8a', 4, id); g.ell(hx - r[0] * 2.4 + u[0] * 1.6, hy - r[1] * 2.4 + u[1] * 1.6, 0.8, 0.6, '#ff8a8a', 4, id);
    if (C === TEO) { g.ell(...P(-0.4, -0.6), 1.2, 1.2, 'white', 5, id); g.ell(...P(-0.4, 0.6), 1.2, 1.2, 'white', 5, id); }
    b.outline(id);
  }

  Stage.run({
    slug: 'trapeze', title: 'TRAPEZE', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.4], levels: LV, far: true,
    hint: { type: 'tap', x: 180, y: 470 }, uiColors: { edge: '#ffb070', text: '#fff6ec', panel: 'rgba(40, 24, 50, 0.9)', dim: '#6a5070' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, cheerT: 0, hepT: 0, msg: 0, netDip: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(G, d); w.cheerT = 0; w.netDip = 0; plan = null;
      if (d.night) { const h = HD.hourKeys(d.hour, 'night'); h.cold = h.cold.slice(0, 4).concat([0.2]); G.mood.night = 1; G.mood.hour = h; G.mood.dim = -1; G.mood.warmLut = 'normal'; } else { G.mood.night = 0; G.mood.hour = HD.hourKeys(d.hour, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; }
      G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the rooftop: the rig (towers, beam, board, net), the deck with the crowd and the potted palms ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 262, WW, 58, '#c4683a', (px, py) => { const y = g.wy(py); return y < 264 ? 5 : (Math.floor(y / 5) % 2 ? 4 : 3); }); for (let y = 264; y < 320; y += 5) for (let x = (y % 10 ? 0 : 7); x < WW; x += 14) g.rect(x, y, 0.6, 5, '#8a4424', 2);
      g.rect(0, 252, WW, 10, '#3a3a4a', 2); for (let x = 2; x < WW; x += 8) g.rect(x, 240, 1, 12, '#3a3a4a', 2); g.rect(0, 239, WW, 1.4, '#5a5a6a', 3);
      [[6, 'l'], [174, 'r']].forEach(([x]) => { g.rect(x - 2.4, 30, 4.8, 232, 'white', (px) => (g.wx(px) > x ? 3 : 5)); for (let y = 40; y < 250; y += 16) { g.line(x - 2.4, y, x + 2.4, y + 8, '#c8ccd8', 3, 0.5); g.line(x + 2.4, y + 8, x - 2.4, y + 16, '#c8ccd8', 3, 0.5); } });
      g.rect(2, 30, 176, 4, 'white', (px, py) => (g.wy(py) < 31.4 ? 5 : 3)); g.line(6, 30, 2, 262, '#8a8a9a', 2, 0.4); g.line(174, 30, 178, 262, '#8a8a9a', 2, 0.4);
      g.rect(0, 86, 24, 3, '#b8844a', (px, py) => (g.wy(py) < 87 ? 5 : 3)); g.rect(1, 89, 1.4, 20, '#b8844a', 2); g.rect(21, 89, 1.4, 20, '#b8844a', 2); for (let y = 92; y < 262; y += 6) g.rect(8, y, 8, 0.8, '#d8d8e0', 4); g.rect(8, 89, 0.8, 173, '#d8d8e0', 4); g.rect(15.2, 89, 0.8, 173, '#d8d8e0', 4);
      // the net, sagging a little, and its edge ropes
      for (let x = 8; x < 172; x += 5) { g.line(x, NETY + Math.sin((x - 8) / 164 * Math.PI) * 3, x + 5, NETY + 6 + Math.sin((x - 3) / 164 * Math.PI) * 3, '#f0e6d0', 4, 0.35); g.line(x + 5, NETY + Math.sin((x - 3) / 164 * Math.PI) * 3, x, NETY + 6 + Math.sin((x - 8) / 164 * Math.PI) * 3, '#f0e6d0', 3, 0.35); }
      for (let x = 8; x < 172; x += 2) g.rect(x, NETY + Math.sin((x - 8) / 164 * Math.PI) * 3 - 0.5, 2, 1, '#e8d8b8', 4); [10, 170].forEach((x) => g.line(x, NETY, x + (x < 90 ? -6 : 6), 252, '#8a8a9a', 2, 0.4));
      // the crowd in deckchairs, potted palms, a string of lights along the rail
      [[30, 0], [52, 1], [74, 2], [104, 3], [126, 4], [148, 5]].forEach(([x, k]) => { g.poly([[x - 6, 280], [x + 6, 280], [x + 4, 268], [x - 8, 266]], ['#ff7a5a', '#3ab0d0', '#ffd02a'][k % 3], 4); g.rect(x - 6, 280, 1, 8, 'wood', 2); g.rect(x + 5, 280, 1, 8, 'wood', 2);
        PP.draw(b, g.X(x), g.Y(282), FOLK[k], { K: s * 0.7, id: 0, expr: 'smile', look: -0.3 + (k % 3) * 0.2, side: 1, arms: [[0.6, 1.2], [0.6, 1.2]] }); });
      [[14, 296], [166, 300]].forEach(([x, y]) => { g.poly([[x - 7, y], [x + 7, y], [x + 5, y + 14], [x - 5, y + 14]], '#c8683a', 4); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; g.line(x, y - 2, x + Math.cos(a) * 16, y - 2 + Math.sin(a) * 12 + 6, '#3a9a4a', k % 2 ? 3 : 4, 1.4); } g.rect(x - 0.8, y - 14, 1.6, 12, 'wood', 3); });
    },
    // the sky and the city: a sunset in clean bands (the night show: a city glow, the moon, searchlights), two layers of towers with their own light
    far(G, w, b, cam, s) {
      const nt = !!(w.d && w.d.night), t = G.t, BANDS = nt ? NSKY : DSKY, bandAt = (y) => { for (const q of BANDS) if (y < q[0]) return q[1]; return BANDS[BANDS.length - 1][1]; };
      let y0 = 0; for (const q of BANDS) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      // rings of light round the sun or the moon: each ring the band's own colour, lighter (no blending, no dither)
      const glow = (cx, cy, rs) => { for (let y = Math.floor(cy - rs[0]); y <= cy + rs[0]; y++) { const hx = bandAt(y), dy = y + 0.5 - cy; rs.forEach((r, k) => { if (Math.abs(dy) > r) return; const hw = Math.sqrt(r * r - dy * dy); b.rect(cx - hw, y, hw * 2, 1, hx, 4 + Math.min(1, k), 0, 1); }); } };
      if (nt) {
        for (let i = 0; i < 70; i++) { const x = (i * 73 + (i * i) % 17) % 360, y = (i * 41 + (i * 7) % 13) % 330, tw = (Math.floor(t * 1.5 + i * 0.37) % 7) === 0; b.rect(x, y, 1, 1, i % 5 ? 'white' : '#ffe0a0', tw ? 2 : 5, 0, 1); if (i % 9 === 0 && !tw) { b.rect(x - 1, y, 3, 1, 'white', 3, 0, 1); b.rect(x, y - 1, 1, 3, 'white', 3, 0, 1); } }
        // two searchlights sweeping from the city
        [[64, -1, 0.0], [304, 1, 1.7]].forEach(([bx, sd, ph]) => { const a = sd * (0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.4 + ph))), dx = Math.sin(a), dy = -Math.cos(a); for (let y = 170; y < 470; y++) { const u = (470 - y) / -dy, cx = bx + dx * u, hw = 1.5 + u * 0.05; b.rect(cx - hw, y, hw * 2, 1, bandAt(y), 4, 0, 1); } });
        glow(76, 96, [32, 22]); b.ell(76, 96, 14, 14, '#fff6dc', 3, 0, 1); b.ell(72, 92, 3, 2, '#e8dcc0', 3, 0, 1); b.ell(81, 100, 2, 2, '#e8dcc0', 3, 0, 1);
      } else {
        glow(272, 418, [64, 46]); b.ell(272, 418, 28, 28, '#fff0b4', 3, 0, 1);
        // long clouds, dark against the glow with their undersides lit by the sun
        CLOUDS.forEach(([x0, y, wd, sp], i) => { const x = ((x0 + t * sp) % 480) - 70, hx = bandAt(y - 4), n = 3 + (i % 2); b.rect(x, y - 4, wd, 5, hx, 2, 0, 1); for (let k = 0; k < n; k++) { const cx = x + wd * (0.22 + 0.56 * k / (n - 1)), ry = 4 + ((k + i) % 2) * 2.5; b.ell(cx, y - 4, wd * 0.17, ry, hx, 2, 0, 1); }
          b.rect(x + 2, y + 1, wd - 4, 2, y < 250 ? '#ff7aa8' : '#ff9a7a', 3, 0, 1); b.rect(x + 8, y + 3, wd - 18, 1, y < 250 ? '#ff7aa8' : '#ff9a7a', 4, 0, 1); });
      }
      // the far towers, half lost in the glow, then the near towers, rimmed by the sun on the side that faces it
      TOWERS.forEach((tw) => { if (tw.far) { b.rect(tw.x, tw.top, tw.w, 640 - tw.top, nt ? '#2e2a6e' : '#b04e8c', 3, 0, 1); if (tw.mast) b.rect(tw.x + tw.w / 2 - 0.5, tw.top - 14, 1, 14, nt ? '#2e2a6e' : '#b04e8c', 3, 0, 1); if (nt) for (let yy = tw.top + 5; yy < 500; yy += 7) for (let xx = tw.x + 2; xx < tw.x + tw.w - 2; xx += 4) if (HD.hash(xx, yy) < 0.28) b.rect(xx, yy, 1, 2, '#ffd27a', 4, 0, 1); } });
      TOWERS.forEach((tw) => { if (tw.far) return; const body = nt ? '#1c1a46' : '#4a2268', sunL = tw.x + tw.w / 2 > 272; b.rect(tw.x, tw.top, tw.w, 640 - tw.top, body, 3, 0, 1); b.rect(tw.x, tw.top, tw.w, 2, body, 4, 0, 1);
        if (!nt) b.rect(sunL ? tw.x : tw.x + tw.w - 2, tw.top, 2, 640 - tw.top, '#ff9068', 3, 0, 1); else b.rect(tw.x, tw.top, 1, 640 - tw.top, '#3e3c8a', 3, 0, 1);
        if (tw.tank) { const cx = tw.x + tw.w * 0.6; b.rect(cx - 5, tw.top - 12, 10, 9, body, 3, 0, 1); b.poly([[cx - 6, tw.top - 12], [cx + 6, tw.top - 12], [cx, tw.top - 17]], body, 3, 0, 1); b.rect(cx - 4, tw.top - 3, 1, 3, body, 3, 0, 1); b.rect(cx + 3, tw.top - 3, 1, 3, body, 3, 0, 1); if (!nt) b.rect(sunL ? cx - 5 : cx + 4, tw.top - 12, 1, 9, '#ff9068', 3, 0, 1); }
        if (tw.mast) { b.rect(tw.x + 3, tw.top - 20, 1, 20, body, 3, 0, 1); if (nt ? Math.floor(t * 1.2 + tw.x) % 2 === 0 : true) b.rect(tw.x + 2, tw.top - 22, 3, 2, '#ff4a4a', nt ? 5 : 3, 0, 1); }
        for (let yy = tw.top + 6; yy < 630; yy += 8) for (let xx = tw.x + 3; xx < tw.x + tw.w - 4; xx += 5) { const h = HD.hash(xx * 3 + 1, yy * 5 + 2); if (h < (nt ? 0.5 : 0.16)) b.rect(xx, yy, 2, 3, nt ? (h < 0.1 ? '#7ae0ff' : h < 0.16 ? '#ff8ac0' : '#ffd27a') : '#ffcf70', nt ? 4 : 3, 0, 1); }
        if (tw.neon && nt) { const nx = tw.x + 3, ny = tw.top + 8, on = Math.floor(t * 2 + tw.x) % 6 !== 0; b.rect(nx, ny, tw.w - 6, 7, tw.neon, on ? 5 : 2, 0, 1); b.rect(nx + 1, ny + 1, tw.w - 8, 5, body, 3, 0, 1); for (let k = 0; k < (tw.w - 10) / 4; k++) b.rect(nx + 3 + k * 4, ny + 2, 2, 3, tw.neon, on ? 5 : 2, 0, 1); } });
      if (!nt) for (let i = 0; i < 4; i++) { const x = ((i * 120 + t * 14) % 420) - 30, y = 170 + i * 28 + Math.sin(t * 2 + i) * 4, fl = Math.floor(t * 6 + i) % 2; b.line(x - 4, y - (fl ? 2 : 0), x, y, '#3a1a4a', 3, 1, 0, 1); b.line(x, y, x + 4, y - (fl ? 2 : 0), '#3a1a4a', 3, 1, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st; w.cheerT -= dt; w.netDip *= Math.pow(0.02, dt);
      if (G.punch) return;
      const ev = []; step(st, d, G.in.tap, ev);
      ev.forEach((e) => { const f = st.f;
        if (e === 'go') G.sfx('swoosh'); else if (e === 'let' || e === 'letback') G.sfx('swoosh');
        else if (e === 'catch' || e === 'catch2') { const pts = (e === 'catch2' ? 120 : 60) * G.level; G.add(pts, f.x, f.y - 14); G.float(e === 'catch2' ? 'SOMERSAULT!' : 'CATCH!', f.x, f.y - 24, 'gold'); G.sfx('slap'); G.sfx('clap'); w.cheerT = 1.6; G.gain(e === 'catch2' && d.somer ? 2 : 1); if (G.mode === 'play') G.closeUp(f.x, f.y + 4, 3.4, 0.55); }
        else if (e === 'return') { G.add(80 * G.level, f.x, f.y - 14); G.float('RETURN!', f.x, f.y - 24, 'gold'); G.sfx('slap'); G.sfx('clap'); w.cheerT = 1.4; }
        else if (e === 'miss' || e === 'missback' || e === 'slip') { G.float(e === 'slip' ? 'TOO LATE!' : 'MISSED!', f ? f.x : 90, 120, 'white'); G.sfx('ooh'); }
        else if (e === 'bounce') { G.sfx('net'); w.netDip = 6; } else if (e === 'drop') G.sfx('swoosh'); });
      // Teo calls HEP! when leaving the board now would bring your hands together on the first swing
      w.hepCalc = (w.hepCalc || 0) - dt; if (d.hep && st.mode === 'board' && st.boardT > 0.3 && w.hepCalc <= 0) { w.hepCalc = 0.07; const c = JSON.parse(JSON.stringify(st)); let ok = false; step(c, d, true, null); for (let k = 0; k < 160 && !ok; k++) { const c2 = JSON.parse(JSON.stringify(c)); step(c2, d, true, null); for (let q = 0; q < 80; q++) { const e2 = []; step(c2, d, false, e2); if (e2.includes('catch')) { ok = true; break; } if (c2.mode !== 'fly') break; } step(c, d, false, null); if (c.mode !== 'swing') break; }
        if (ok && w.hepT <= 0) { w.hepT = 0.9; G.sfx('hep'); } } w.hepT -= dt;
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, nt = !!d.night;
      // string lights along the beam and the rail
      for (let k = 0; k < 24; k++) { const x = 6 + k * 7.2, on = (Math.floor(t * 2) + k) % 5 !== 0; g.ell(x, 35.5 + Math.sin(k * 0.8) * 0.6, 0.9, 0.9, ['#ffd27a', '#ff8a6a', '#9ae0ff', '#c8a0ff'][k % 4], on ? 5 : 3, 0, on ? 1 : 0); }
      for (let k = 0; k < 26; k++) g.ell(2 + k * 7, 239.5 + Math.sin(k) * 0.5, 0.7, 0.7, ['#ffd27a', '#ff8a6a'][k % 2], 5, 0, 1);
      if (nt) { const f = st.f || { x: 30, y: 70 }; g.light(f.x, f.y + 10, 40, 1.6); g.light(PC[0], PC[1] + 40, 34, 1.3); g.light(52, 280, 50, 2.4); g.light(126, 280, 50, 2.4); g.light(12, 92, 22, 1.2); }
      // the bars: your bar, and Teo's with Teo hanging from it by his knees
      const thc = thC(d, st.t, st.ph), [chx, chy] = handC(thc), [bhx, bhy] = handA(st.thA);
      { const ax = PA[0] + Math.sin(st.thA) * LA, ay = PA[1] + Math.cos(st.thA) * LA, perp = [Math.cos(st.thA), -Math.sin(st.thA)]; g.line(PA[0] - 3, PA[1], ax - perp[0] * 3, ay - perp[1] * 3, '#d8d8e0', 4, 0.4); g.line(PA[0] + 3, PA[1], ax + perp[0] * 3, ay + perp[1] * 3, '#d8d8e0', 3, 0.4); g.line(ax - perp[0] * 3.4, ay - perp[1] * 3.4, ax + perp[0] * 3.4, ay + perp[1] * 3.4, '#ffd27a', 4, 1.0); }
      { const kx = PC[0] + Math.sin(thc) * (LC - 27), ky = PC[1] + Math.cos(thc) * (LC - 27), perp = [Math.cos(thc), -Math.sin(thc)]; g.line(PC[0] - 3, PC[1], kx - perp[0] * 3, ky - perp[1] * 3, '#d8d8e0', 4, 0.4); g.line(PC[0] + 3, PC[1], kx + perp[0] * 3, ky + perp[1] * 3, '#d8d8e0', 3, 0.4); g.line(kx - perp[0] * 3.4, ky - perp[1] * 3.4, kx + perp[0] * 3.4, ky + perp[1] * 3.4, '#ffd27a', 4, 1.0);
        acro(g, b, chx, chy, thc + Math.PI, TEO, 'catcher', G, st.mode === 'caught' || w.cheerT > 0 ? 'joy' : 'calm');
        if (w.hepT > 0.3 && d.hep) HD.btext(b, 'HEP!', g.X(chx), g.Y(chy - 30), '#ffd27a', 5, 'c'); }
      // Mira
      { const m = st.mode, mood = m === 'net' || m === 'climb' ? 'fear' : m === 'caught' || m === 'home' ? 'joy' : 'calm';
        if (m === 'board') { acro(g, b, ...handA(-AA), 0, MIRA, 'hang', G, 'calm'); }
        else if (m === 'swing' || m === 'home') acro(g, b, bhx, bhy, st.thA, MIRA, 'hang', G, mood);
        else if (m === 'climb') { const u = 1 - st.climbT / 1.3; acro(g, b, 12, NETY - 30 - u * (NETY - 130), 0, MIRA, 'hang', G, 'calm'); }
        else { const f = st.f; acro(g, b, f.x, f.y, f.ang, MIRA, f.tuck > 0 ? 'tuck' : m === 'net' ? 'fall' : 'hang', G, mood); }
        if (m === 'fly' && st.f) { const f = st.f; g.rect(f.x - f.vx * 0.02 - 0.5, f.y - f.vy * 0.02 - 0.5, 1, 1, 'white', 4, 0, 1); } }
      // the ring where the hands meet, while you are flying towards them
      if (st.mode === 'fly') for (let a = 0; a < 16; a++) { if (a % 2) continue; const an = a / 16 * HD.TAU + t * 3; g.rect(chx + Math.cos(an) * R - 0.4, chy + Math.sin(an) * R - 0.4, 0.8, 0.8, 'gold', 5, 0, 1); }
      // the crowd's cheer
      if (w.cheerT > 0 && G.cam.k < KP * 1.15) [[30], [52], [74], [104], [126], [148]].forEach(([x], k) => HD.btext(b, k % 2 ? 'BRAVO!' : 'WOW!', g.X(x), g.Y(258 - Math.abs(Math.sin(t * 7 + k)) * 3), '#ffd27a', 5, 'c'));
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#fff6ec', '#ffd0b0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got; ui.px(x - 6, 7, 12, 12, '#06040c'); ui.px(x - 5, 8, 10, 10, on ? '#ffd27a' : '#3a2a4a'); ui.px(x - 3, 10, 2, 5, on ? '#c88a5a' : '#2a1a3a'); ui.px(x + 1, 10, 2, 5, on ? '#c88a5a' : '#2a1a3a'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#06040c'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ffb070'); ui.text(d.name, 180, 624, '#fff6ec');
      const st = w.st; if (G.mode === 'play' && G.level <= 2 && G.rt < 9) { const msg = st.mode === 'board' ? 'TAP WHEN TEO CALLS HEP!' : st.mode === 'swing' ? 'TAP TO LET GO' : st.mode === 'caught' ? 'TAP TO FLY BACK (OR WAIT)' : null; if (msg) { ui.box(80, 520, 200, 18, 'rgba(40, 24, 50, 0.88)', '#ffb070'); ui.text(msg, 180, 526, '#fff6ec'); } }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(40, 24, 50, 0.92)', '#ffb070');
      ui.text('WHAT A ROUTINE!', 180, 244, '#ffb070'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#e0c8e8'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff6ec', '#ffb070'); ui.text(d.line, 180, 352, '#e0c8e8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(40, 24, 50, 0.9)', '#ffb070');
      ui.big('TRAPEZE', 180, 168, 34, '#fff6ec', '#ffb070'); ui.text('MIRA AND TEO ON THE ROOFTOP RIG', 180, 214, '#e0c8e8');
      ui.text('TAP TO LEAVE THE BOARD', 180, 242, '#fff6ec'); ui.text('TAP AGAIN TO LET GO OF THE BAR', 180, 256, '#fff6ec'); ui.text("MEET TEO'S HANDS IN THE AIR", 180, 274, '#ffd0b0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#e0c8e8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(40, 24, 50, 0.92)', '#ffb070');
      ui.big(G.won ? 'STANDING OVATION' : 'TOMORROW NIGHT', 180, 220, 22, '#fff6ec', G.won ? '#ffb070' : '#a890c0'); ui.text(G.won ? 'THE WHOLE ROOF ON ITS FEET' : 'THE NET CAUGHT YOU TOO OFTEN', 180, 264, '#e0c8e8'); ui.text('SCORE ' + G.score, 180, 284, '#fff6ec');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffb070'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o, f) {
      if (held) { held = false; return { down: false, x: 180, y: 470 }; }      // let go: that is the tap
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1], tapNext = (c) => { const c2 = JSON.parse(JSON.stringify(c)); step(c2, L, false, null); return c2; };
      // try: tap on the next frame, then fly the rest out; tap if it ends in a catch (in a somersault round, also try a tuck)
      const tries = (m) => { const base = tapNext(st); const outs = [];
        if (m === 'board') { if (base.boardT <= 0.3) return false; const c = JSON.parse(JSON.stringify(base)); step(c, L, true, null); for (let k = 0; k < 160; k++) { const c2 = JSON.parse(JSON.stringify(c)); step(c2, L, true, null); let hit = false; for (let q = 0; q < 80; q++) { const e = []; step(c2, L, false, e); if (e.includes('catch') || e.includes('catch2')) { hit = true; break; } if (c2.mode !== 'fly') break; } if (hit) return true; step(c, L, false, null); if (c.mode !== 'swing') break; } return false; }
        if (m === 'swing') { const tk = L.somer ? [-1, 4, 8, 12] : [-1]; for (const tt of tk) { const c = JSON.parse(JSON.stringify(base)); step(c, L, true, null); for (let q = 0; q < 90; q++) { const e = []; step(c, L, q === tt, e); if (e.includes('catch2') || (e.includes('catch') && !L.somer)) { outs.push(tt); break; } if (e.includes('catch')) { outs.push(tt); break; } if (c.mode !== 'fly') break; } } plan = outs.length ? { tuck: L.somer ? Math.max(...outs) : -1 } : null; return outs.length > 0; }
        return false; };
      if (st.mode === 'fly' && plan && plan.tuck >= 0) { plan.tuck -= 1; if (plan.tuck === 0) { held = true; return { down: true, x: 180, y: 470 }; } return { down: false }; }
      if ((st.mode === 'board' || st.mode === 'swing') && tries(st.mode)) { held = true; return { down: true, x: 180, y: 470 }; }
      return { down: false };
    },
  });
})();
