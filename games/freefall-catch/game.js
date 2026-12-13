// FREEFALL CATCH (arcade #23), new 13 Dec 2026 at the arcade quality bar. Skydiving seen from above, the patchwork earth zooming up as
// the altimeter drops. Your student's parachute has failed into a streamer and they tumble below you. Drag (like a stick) to fly; take
// their hands, which works only when you have matched their speed (too fast and you bounce off). Then your canopy opens over you both.
// If the altimeter reaches reserve height first, their reserve pops open and they drift off to the cow field (a life).
// Five rounds: the first catch; the tumbler; a cloud deck that hides them; gusts; the golden hour.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, VMAX = 80, GRAB = 10, DVOK = 26, DT = 1 / 60;
  const LV = [
    { name: 'FIRST CATCH', line: 'DRAG TO FLY TO YOUR STUDENT', goal: 2, time: 30, par: 14, dead: 9, A: 14, w: 0.9 },
    { name: 'THE TUMBLER', line: 'SLOW DOWN BEFORE YOU GRAB', goal: 3, time: 40, par: 20, dead: 8.5, A: 22, w: 1.2 },
    { name: 'CLOUD DECK', line: 'YOU LOSE THEM IN THE CLOUD', goal: 3, time: 40, par: 20, dead: 8.5, A: 20, w: 1.1, cloud: true },
    { name: 'GUSTS', line: 'THE WIND THROWS THEM ABOUT', goal: 3, time: 40, par: 20, dead: 8, A: 26, w: 1.3, gust: true },
    { name: 'GOLDEN HOUR', line: 'THE LAST JUMP OF THE DAY', goal: 3, time: 40, par: 20, dead: 7.5, A: 28, w: 1.4, gust: true, gold: true },
  ];
  S.defineSfx('wind', [{ type: 'noise', at: 0, dur: 0.8, vol: 0.06, bp: 500, q: 0.4, att: 0.3 }]);
  S.defineSfx('grab', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 1800, q: 1 }, { type: 'triangle', f0: 523, f1: 523, at: 0.05, dur: 0.1, vol: 0.07 }, { type: 'triangle', f0: 784, f1: 784, at: 0.15, dur: 0.2, vol: 0.07 }]);
  S.defineSfx('canopy', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.14, bp: 300, q: 0.6, att: 0.02 }, { type: 'sine', f0: 90, f1: 60, at: 0, dur: 0.25, vol: 0.12 }]);
  S.defineSfx('bump', [{ type: 'triangle', f0: 260, f1: 160, at: 0, dur: 0.12, vol: 0.09 }]);
  S.defineSfx('pop', [{ type: 'sine', f0: 300, f1: 140, at: 0, dur: 0.2, vol: 0.1 }, { type: 'noise', at: 0, dur: 0.15, vol: 0.06, bp: 700, q: 0.7 }]);
  const YOU = { suit: '#2ab0b0', suit2: '#f4d23a', rig: '#2a3a5a', helmet: '#f4d23a', glove: '#3a3a4a', shoe: '#2a2a2a', pilot: '#e8303e' };
  const STU = { suit: '#ff7a2a', suit2: '#8a44d0', rig: '#5a2a7a', helmet: 'white', glove: '#8a44d0', shoe: '#2a2a2a', pilot: '#f4d23a' };
  const FIELDS = ['#5aa84a', '#7ac05a', '#d8c060', '#a8804a', '#3a8a4a', '#b8d070', '#6ab05a', '#c8a85a'], GFIELDS = ['#a8a84a', '#c8b05a', '#f0b850', '#c87a4a', '#7a7a3a', '#e0c070', '#b8a050', '#e09a5a'];
  let SB = null, held = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the jump as plain steps, shared by the game and the bot ----------
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  function startJump(st) { st.mode = 'exit'; st.mT = 0; st.u = { x: 0, y: -100, vx: 0, vy: 0 }; const sd = rnd(st) < 0.5 ? -1 : 1; st.s = { x: sd * (22 + rnd(st) * 28), y: 30 + rnd(st) * 40, vx: 0, vy: 0, ang: rnd(st) * TAU, ph: rnd(st) * 10 }; st.alt = 3000; st.cool = 0; }
  function sv(L, st) { const s = st.s, t = st.mT + s.ph; let vx = L.A * Math.sin(t * L.w) + L.A * 0.5 * Math.sin(t * L.w * 2.3 + 1), vy = L.A * 0.7 * Math.sin(t * L.w * 1.4 + 2);
    if (L.gust) vx += 30 * Math.sin(st.t * 0.8) * (Math.sin(st.t * 0.31) > 0.3 ? 1 : 0.3); vx += -s.x * 0.5; vy += (40 - s.y) * 0.4; return [vx, vy]; }
  // inp: { cmd: [x, y] in -1..1, the stick }
  function step(st, L, inp, ev) {
    st.t += DT; st.mT += DT; st.cool = Math.max(0, st.cool - DT);
    if (st.mode === 'exit') { if (st.mT > 0.6) { st.mode = 'fall'; st.mT = 0; ev && ev.push('go'); } return; }
    if (st.mode === 'fall') { st.alt = 3000 - 2100 * st.mT / L.dead; const u = st.u, s = st.s, c = inp.cmd || [0, 0], a = Math.min(1, DT / 0.25);
      u.vx += (c[0] * VMAX - u.vx) * a; u.vy += (c[1] * VMAX - u.vy) * a; u.x = clamp(u.x + u.vx * DT, -82, 82); u.y = clamp(u.y + u.vy * DT, -145, 145);
      const [vx, vy] = sv(L, st); s.vx = vx; s.vy = vy; s.x += vx * DT; s.y += vy * DT; s.ang += (2.2 + L.w) * DT;
      const dx = s.x - u.x, dy = s.y - u.y, d = Math.hypot(dx, dy);
      if (d < GRAB && st.cool <= 0) { const dv = Math.hypot(s.vx - u.vx, s.vy - u.vy); if (dv < DVOK) { st.mode = 'grab'; st.mT = 0; ev && ev.push('grab'); return; }
        const nx = dx / (d || 1), ny = dy / (d || 1); u.vx -= nx * 50; u.vy -= ny * 50; s.x += nx * 4; s.y += ny * 4; st.cool = 0.6; ev && ev.push('bump'); }
      if (st.mT >= L.dead) { st.mode = 'fail'; st.mT = 0; ev && ev.push('fail'); }
      return; }
    if (st.mode === 'grab' && st.mT > 1.6) { ev && ev.push('next'); startJump(st); }
    if (st.mode === 'fail' && st.mT > 1.4) { ev && ev.push('next'); startJump(st); }
  }
  const fresh = (seed) => { const st = { t: 0, r: seed, mode: 'exit', mT: 0, u: null, s: null, alt: 3000, cool: 0 }; startJump(st); return st; };

  // ---------- figures turned to any angle (Bungee Operator's way), and darker or lighter steps of what is drawn ----------
  function spin(dst, src, sx0, sy0, dx0, dy0, a) {
    const ca = Math.cos(a), sn = Math.sin(a); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; Object.values(src.box).forEach((q) => { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[2] + 1); by1 = Math.max(by1, q[3] + 1); }); if (bx0 > bx1) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].forEach(([cx, cy]) => { const u = cx - sx0, v = cy - sy0, X = dx0 + ca * u - sn * v, Y = dy0 + sn * u + ca * v; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); });
    const ya = Math.max(Math.floor(y0), dst.top || 0), yb = Math.min(Math.ceil(y1) + 1, dst.H, dst.clip || dst.H), xa = Math.max(Math.floor(x0), 0), xb = Math.min(Math.ceil(x1) + 1, dst.W), SW = src.W, SH = src.H;
    for (let Y = ya; Y < yb; Y++) for (let X = xa; X < xb; X++) { const du = X + 0.5 - dx0, dv = Y + 0.5 - dy0, su = Math.floor(sx0 + ca * du + sn * dv), sv2 = Math.floor(sy0 - sn * du + ca * dv); if (su < 0 || sv2 < 0 || su >= SW || sv2 >= SH) continue;
      const si = sv2 * SW + su; if (src.R[si] < 0) continue; const di = Y * dst.W + X; dst.R[di] = src.R[si]; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = src.ID[si]; }
  }
  // a skydiver from above: (x, y) the middle, ang the way the head points (0 = up the screen); pose: box, flail, reach
  function diver(b, g, C, x, y, ang, t, G, pose) {
    const id = G.id(), ca = Math.cos(ang), sa = Math.sin(ang), Z = 1.25, P = (px, py) => [x + (px * ca - py * sa) * Z, y + (px * sa + py * ca) * Z];
    const limb = (a, c, w, col, sh) => g.line(...P(a[0], a[1]), ...P(c[0], c[1]), col, sh, w * Z, id), oval = (cx, cy, rx, ry, col, sh) => { const pts = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; pts.push(P(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)); } g.poly(pts, col, sh, id); };
    const f1 = pose === 'flail' ? Math.sin(t * 13) : Math.sin(t * 3) * 0.15, f2 = pose === 'flail' ? Math.cos(t * 11) : Math.cos(t * 3.4) * 0.15;
    [[-1, f1], [1, -f1]].forEach(([sd, f]) => { const hip = [sd * 1.8, 4.2], knee = [sd * (5.6 + f), 9.4 + f * 0.8], foot = [sd * (4.4 + f), 12.6]; limb(hip, knee, 2.7, C.suit, sd < 0 ? 3 : 4); limb(knee, foot, 2.2, C.suit2, 3); g.ell(...P(foot[0], foot[1] + 0.6), 1.3 * Z, 1.3 * Z, C.shoe, 2, id); });
    [[-1, f2], [1, -f2]].forEach(([sd, f]) => { const sh = [sd * 3.2, -3.6], el = pose === 'reach' ? [sd * 4.8, -7] : [sd * (7.4 + f), -4.4 + f], hand = pose === 'reach' ? [sd * 1.6, -12.4] : [sd * (7.8 + f * 1.4), -9.8 + f]; limb(sh, el, 2.3, C.suit, sd < 0 ? 3 : 4); limb(el, hand, 1.9, C.suit, 3); g.ell(...P(hand[0], hand[1]), 1.35 * Z, 1.35 * Z, C.glove, 3, id); });
    oval(0, 0.4, 3.8, 5.8, C.suit, 3); oval(1.4, -0.6, 1.3, 4.0, C.suit, 4); oval(0, 1.0, 2.8, 3.6, C.rig, 2); oval(0, -0.4, 2.2, 1.0, C.suit2, 3); g.ell(...P(2.2, 4.0), 1.0 * Z, 1.0 * Z, C.pilot, 4, id);
    g.ell(...P(0, -7.2), 2.9 * Z, 2.9 * Z, C.helmet, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : nx * 0.5 - ny * 0.6 < -0.4 ? 3 : 4), id); limb([-2.6, -7.6], [2.6, -7.6], 0.7, '#2a2a3a', 1);
    b.outline(id); }

  Stage.run({
    slug: 'freefall-catch', title: 'FREEFALL CATCH', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV, far: true,
    hint: { type: 'swipe', x: 180, y: 300, x2: 180, y2: 420 }, uiColors: { edge: '#f4d23a', text: '#ffffff', panel: 'rgba(16, 50, 70, 0.92)', dim: '#6a9ab0' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(1 + Math.floor(G.rand() * 1e6)); held = false;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.5, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },
    paint(G, w, b, g, s) {},
    // the earth from above, zooming up as you fall: fields with hedges, a river, roads, a village and the landing target
    far(G, w, b, cam, s) {
      const st = w.st, d = w.d || LV[0], alt = st.mode === 'fall' ? st.alt : st.mode === 'exit' ? 3000 : 900, sc = 3000 / Math.max(700, alt), CELL = 36, gx0 = st.t * 4 + 30, gy0 = -st.t * 2, F = d.gold ? GFIELDS : FIELDS;
      b.rect(0, 0, 360, 640, d.gold ? '#6a6a2a' : '#3a6a3a', 3, 0, 1);
      const i0 = Math.floor((gx0 - 180 / sc) / CELL) - 1, i1 = Math.ceil((gx0 + 180 / sc) / CELL) + 1, j0 = Math.floor((gy0 - 320 / sc) / CELL) - 1, j1 = Math.ceil((gy0 + 320 / sc) / CELL) + 1, gap = Math.max(1, sc * 1.3);
      for (let j = j0; j <= j1; j++) { const off = HD.hash(j, 41) * CELL; for (let i = i0; i <= i1; i++) { const x = 180 + (i * CELL + off - gx0) * sc, y = 320 + (j * CELL - gy0) * sc, w2 = CELL * sc, h = HD.hash(i * 7 + 3, j * 13 + 5), col = F[Math.floor(h * F.length)], h2 = HD.hash(i * 3 + 1, j * 5 + 2);
        if (h2 < 0.3) { const c2 = F[Math.floor(HD.hash(i, j * 3) * F.length)]; b.rect(x + gap / 2, y + gap / 2, (w2 - gap) * 0.5, w2 - gap, col, 3, 0, 1); b.rect(x + w2 * 0.5, y + gap / 2, (w2 - gap) * 0.5, w2 - gap, c2, 3, 0, 1); } else b.rect(x + gap / 2, y + gap / 2, w2 - gap, w2 - gap, col, 3, 0, 1);
        if (sc > 1.6 && (col === F[2] || col === F[3])) for (let k = 4; k < w2 - gap; k += 4) b.rect(x + gap / 2, y + gap / 2 + k, w2 - gap, 1, col, 2, 0, 1);
        if (h2 > 0.82) for (let k = 0; k < 5; k++) b.ell(x + w2 * (0.1 + k * 0.2), y, 1.6 * sc, 1.6 * sc, '#2a6a2a', 3, 0, 1); else if (h2 > 0.78) { b.rect(x + w2 * 0.4, y + w2 * 0.4, 5 * sc, 3.6 * sc, '#f0e8d8', 4, 0, 1); b.rect(x + w2 * 0.4, y + w2 * 0.4, 5 * sc, 1.6 * sc, '#8a3a2a', 3, 0, 1); } } }
      for (let y = 0; y < 640; y++) { const gy = gy0 + (y - 320) / sc, rx = 180 + (60 * Math.sin(gy * 0.012) + 70 - gx0) * sc, rw = 9 * sc; b.rect(rx - rw / 2, y, rw, 1, d.gold ? '#e8a060' : '#3a8ad8', 3, 0, 1); b.rect(rx - rw / 2, y, Math.max(1, sc * 0.8), 1, d.gold ? '#f0c080' : '#7ac0f0', 4, 0, 1); }
      const road = (gx) => { const x = 180 + (gx - gx0) * sc; b.rect(x - 1.6 * sc, 0, 3.2 * sc, 640, '#8a8a90', 3, 0, 1); }; road(-60); road(160);
      for (let k = 0; k < 9; k++) { const gx = 110 + (k % 3) * 9, gy = -70 + Math.floor(k / 3) * 10, x = 180 + (gx - gx0) * sc, y = 320 + (gy - gy0) * sc; b.rect(x, y, 6 * sc, 5 * sc, '#c8402a', 3, 0, 1); b.rect(x, y + 2.2 * sc, 6 * sc, 0.8 * sc, '#8a2a1a', 2, 0, 1); }
      { const x = 180 + (40 - gx0) * sc, y = 320 + (30 - gy0) * sc, r = 10 * sc; b.ell(x, y, r, r, 'white', 5, 0, 1); b.ell(x, y, r * 0.75, r * 0.75, F[0], 3, 0, 1); b.rect(x - r * 0.6, y - 0.5 * sc, r * 1.2, sc, 'white', 5, 0, 1); b.rect(x - 0.5 * sc, y - r * 0.6, sc, r * 1.2, 'white', 5, 0, 1); }
      // a few small clouds far below
      for (let k = 0; k < 5; k++) { const x = ((k * 97 + st.t * 6) % 420) - 30, y = ((k * 151 + 40) % 600) + 20, r = (10 + (k % 3) * 4) * Math.min(2, sc * 0.8); b.ell(x, y, r * 1.6, r, 'white', 5, 0, 1); b.ell(x + r, y + r * 0.3, r, r * 0.7, '#e0ecf8', 4, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in;
      if (G.punch) return;
      let cmd = [0, 0]; if (I.down && G.mode === 'play') { let cx = I.dx / 60, cy = I.dy / 60; const m = Math.hypot(cx, cy); if (m > 1) { cx /= m; cy /= m; } cmd = [cx, cy]; } else if (I.left || I.right) cmd = [I.left ? -1 : 1, 0];
      const pm = st.mode, pt = st.mT, ev = []; step(st, d, { cmd }, ev); if (st.mode === 'grab' && pm === 'grab' && pt < 0.55 && st.mT >= 0.55) G.sfx('canopy');
      ev.forEach((e) => {
        if (e === 'go') G.sfx('wind');
        else if (e === 'grab') { G.sfx('grab'); G.add(200 * G.level + Math.round(st.alt / 10) * G.level, 90 + st.u.x, 160 + st.u.y - 20); G.callout('CAUGHT!', 'gold'); G.gain(1); if (G.mode === 'play') G.closeUp(90 + (st.u.x + st.s.x) / 2, 160 + (st.u.y + st.s.y) / 2, 3.0, 0.5); }
        else if (e === 'bump') { G.sfx('bump'); G.float('TOO FAST!', 90 + st.s.x, 160 + st.s.y - 24, 'white'); }
        else if (e === 'fail') { G.sfx('pop'); G.hurt('RESERVE!'); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, u = st.u, s = st.s, ox = 90, oy = 160;
      const m = st.mode;
      // the rush of air: short streaks flying out from the middle
      if (m === 'fall') for (let k = 0; k < 12; k++) { const a = k * 2.39996, ph = ((t * 1.6 + k * 0.37) % 1), r0 = 20 + ph * 150, x = 90 + Math.cos(a) * r0 * 0.6, y = 160 + Math.sin(a) * r0; g.line(x, y, x + Math.cos(a) * 6 * 0.6, y + Math.sin(a) * 6, 'white', 4, 0.4, 0, 1); }
      if (m === 'exit') { const u2 = st.mT / 0.6; g.poly([[20 + u2 * 120, 20], [60 + u2 * 120, 20], [56 + u2 * 120, 26], [24 + u2 * 120, 26]], 'white', 4); g.rect(30 + u2 * 120, 14, 22, 2, '#3a3a4a', 2); HD.btext(b, 'GO!', g.X(90), g.Y(150), '#f4d23a', 5, 'c', 3); }
      if (m === 'fall' || m === 'exit') {
        // the streamer: the failed parachute fluttering from the student's back
        let px = ox + s.x, py = oy + s.y; for (let k = 1; k <= 9; k++) { const nx = ox + s.x + Math.sin(t * 9 + k * 0.8) * k * 0.9 - s.vx * 0.04 * k, ny = oy + s.y - k * 4.2 - s.vy * 0.03 * k; g.line(px, py, nx, ny, k % 2 ? '#ff7a2a' : 'white', 4, 2.4 - k * 0.15); px = nx; py = ny; }
        diver(b, g, STU, ox + s.x, oy + s.y, s.ang, t, G, 'flail');
        const dv = Math.hypot(s.vx - u.vx, s.vy - u.vy), near = Math.hypot(s.x - u.x, s.y - u.y) < 30;
        { const spd = Math.hypot(u.vx, u.vy), tgt = spd > 22 ? Math.atan2(u.vx, -u.vy) : 0; let da = tgt - (w.uang || 0); while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; w.uang = (w.uang || 0) + da * 0.12; diver(b, g, YOU, ox + u.x, oy + u.y, w.uang, t, G, near ? 'reach' : 'box'); }
        if (near) { const ok = dv < DVOK, c = ok ? '#7affa0' : '#ff6a5a'; for (let k = 0; k < 10; k += 2) { const a0 = k / 10 * TAU + t * 2, a1 = (k + 1) / 10 * TAU + t * 2; g.line(ox + s.x + Math.cos(a0) * 13, oy + s.y + Math.sin(a0) * 13, ox + s.x + Math.cos(a1) * 13, oy + s.y + Math.sin(a1) * 13, c, 5, 0.8, 0, 1); } }
      }
      if (m === 'grab') { const cx = ox + (u.x + s.x) / 2, cy = oy + (u.y + s.y) / 2, sp = st.mT < 0.5 ? st.mT * 4 : 2;
        const a0 = (w.gang || 0) + sp; diver(b, g, STU, cx + Math.cos(a0) * 9, cy + Math.sin(a0) * 9, a0 - Math.PI / 2, t, G, 'reach'); diver(b, g, YOU, cx - Math.cos(a0) * 9, cy - Math.sin(a0) * 9, a0 + Math.PI / 2, t, G, 'reach');
        if (st.mT > 0.55) { const o = Math.min(1, (st.mT - 0.55) / 0.3), cw = 74 * o, chh = 28 * o, cy2 = cy - 16 * o; for (let k = 0; k < 6; k++) g.line(cx - cw / 2 + k * cw / 5, cy2 + chh / 2, cx, cy, '#e8e8f0', 4, 0.4);
          for (let k = 0; k < 7; k++) g.rect(cx - cw / 2 + k * cw / 7, cy2 - chh / 2, cw / 7 + 0.4, chh, ['#e8303e', '#ff8a2a', '#f4d23a', '#5ad05a', '#2ab0e0', '#5a6ae0', '#b04ad0'][k], (px, py) => (g.wy(py) < cy2 - chh / 2 + 2 ? 5 : 3)); } }
      if (m === 'fail') { const o = Math.min(1, st.mT / 0.3), x = ox + s.x, y = oy + s.y - st.mT * 30; g.ell(x, y - 22 * o, 18 * o, 12 * o, '#f0f0f8', (px, py, nx, ny) => (Math.floor(Math.atan2(ny, nx) * 4) % 2 ? 4 : 5)); g.ell(x, y - 22 * o, 4 * o, 3 * o, '#3a6ad0', 3);
        for (let k = -2; k <= 2; k++) g.line(x + k * 7 * o, y - 14 * o, x, y, '#c8c8d0', 4, 0.4); diver(b, g, STU, x, y, 0, t, G, 'box'); diver(b, g, YOU, ox + u.x, oy + u.y, w.uang || 0, t, G, 'box'); }
      // the cloud deck: big white puffs rush out from the middle as you fall through
      if (d.cloud && m === 'fall') { const a = st.alt, dd = a - 1800; if (dd < 380 && dd > -260) { const k = 1 - Math.abs(dd + 40) / 340; for (let i = 0; i < 9; i++) { const ang = i / 9 * TAU + 0.4, rr = (30 + (1 - (dd + 260) / 640) * 110) * (0.6 + (i % 3) * 0.2), x = 90 + Math.cos(ang) * rr * 0.7, y = 160 + Math.sin(ang) * rr, r = 26 + k * 34 + (i % 2) * 8;
        if (k > 0) { g.ell(x, y, r, r * 0.8, 'white', 5); g.ell(x + r * 0.4, y + r * 0.3, r * 0.7, r * 0.5, '#e0ecf8', 4); } } } }
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#cfefff', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got; ui.px(x - 7, 6, 14, 5, on ? '#e8303e' : '#2a3a4a'); ui.px(x - 3, 6, 6, 5, on ? '#f4d23a' : '#2a3a4a'); for (let k = -1; k <= 1; k++) ui.px(x + k * 5, 11, 1, 6, on ? '#ffffff' : '#2a3a4a'); ui.px(x - 1, 16, 2, 3, on ? '#2ab0b0' : '#2a3a4a'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      const alt = Math.max(900, Math.round(st.alt / 10) * 10), low = alt < 1400; ui.box(126, 30, 108, 30, 'rgba(10, 20, 30, 0.8)', low ? '#ff5a4a' : '#7affd0'); ui.big(String(alt) + ' M', 180, 34, 18, low && Math.floor(G.t * 6) % 2 ? '#ff6a5a' : '#7affd0', low ? '#c83a3a' : '#2ab08a', 'c'); ui.text(low ? 'RESERVE SOON!' : 'ALTITUDE', 180, 52, low ? '#ffb0a0' : '#a8d8e8');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#0a141c'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#f4d23a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(50, 540, 260, 18, 'rgba(16, 50, 70, 0.88)', '#f4d23a'); ui.text('DRAG LIKE A STICK, MATCH THEIR SPEED', 180, 546, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(16, 50, 70, 0.92)', '#f4d23a');
      ui.text('SAFE ON THE GROUND!', 180, 244, '#f4d23a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#cfefff'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#f4d23a'); ui.text(d.line, 180, 352, '#cfefff'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(16, 50, 70, 0.9)', '#f4d23a');
      ui.big('FREEFALL', 180, 164, 30, '#ffffff', '#f4d23a'); ui.big('CATCH', 180, 196, 28, '#ffffff', '#ff7a2a'); ui.text('YOUR STUDENT HAS NO WORKING CHUTE', 180, 232, '#cfefff');
      ui.text('DRAG LIKE A STICK TO FLY', 180, 254, '#ffffff'); ui.text('MATCH THEIR SPEED, TAKE THEIR HANDS', 180, 268, '#ffffff'); ui.text('BEFORE THE ALTIMETER RUNS OUT', 180, 286, '#f4d23a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#cfefff'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(16, 50, 70, 0.92)', '#f4d23a');
      ui.big(G.won ? 'INSTRUCTOR OF THE YEAR' : 'GROUNDED', 180, 220, G.won ? 18 : 22, '#ffffff', G.won ? '#f4d23a' : '#8ab0c0'); ui.text(G.won ? 'EVERY STUDENT DOWN UNDER YOUR CANOPY' : 'TOO MANY RESERVES IN THE COW FIELD', 180, 264, '#cfefff'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4d23a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st || o.st.mode !== 'fall') { held = false; return { down: false }; }
      if (!held) { held = true; return { down: true, x: 180, y: 400 }; }
      const st = o.st, u = st.u, s = st.s, dx = s.x - u.x, dy = s.y - u.y, d = Math.hypot(dx, dy), k = d > 30 ? 1.8 : 1.1;
      let cx = (s.vx + dx * k) / VMAX, cy = (s.vy + dy * k) / VMAX; const m = Math.hypot(cx, cy); if (m > 1) { cx /= m; cy /= m; }
      return { down: true, x: 180 + cx * 60, y: 400 + cy * 60 };
    },
  });
})();
