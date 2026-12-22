// Runaway Wheel (Invented Worlds #2, 13 Dec 2026): the fair's big wheel has broken loose and rolls down the streets of a hill town of
// badgers and hens. Drag to make its six passengers lean: forward to roll faster, back to brake. Keep speed for humps and jumps, slow
// down on the steps, and stop inside the marked zone before the fountain, the wall or the river. Look: games/runaway-wheel/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, WH = 1700, R = 110, GV = 600, GA = 760, PUSH = 150, BRAKE = 300, FRICT = 14, DRAG = 0.002, HARD = 520;

  // ---------- the streets: a ground line per level, made of pieces ----------
  function track(segs) {
    let x = 0, y = 640; const pts = [[0, y]], marks = {}, steps = [], pits = [], stalls = [];
    for (const sg of segs) { const [k, a, b, c] = sg;
      if (k === 'flat') { x += a; pts.push([x, y]); }
      else if (k === 'slope') { x += a; y += b; pts.push([x, y]); }
      else if (k === 'up') { x += a; y -= b; pts.push([x, y]); }
      else if (k === 'steps') { const x0 = x; for (let i = 0; i < a; i++) { x += b; pts.push([x, y]); y += c; x += 0.5; pts.push([x, y]); } steps.push([x0, x, sg[4] || 230]); }
      else if (k === 'pit') { const x0 = x; pts.push([x + 0.5, WH + 300]); x += a; pts.push([x - 0.5, WH + 300]); y += b; pts.push([x, y]); pits.push([x0, x, y - b, y]); }
      else if (k === 'stall') stalls.push(x + a);
      else if (k === 'mark') marks[a] = x; }
    pts.push([x + 400, y]); return { pts, marks, steps, pits, stalls, W: x + 400 };
  }
  const LV = [
    { name: 'FAIR GATE', par: 11, end: 'fountain', t: track([['flat', 220], ['slope', 900, 220], ['flat', 280], ['mark', 'z0'], ['flat', 230], ['mark', 'z1'], ['flat', 150], ['mark', 'end'], ['flat', 150]]) },
    { name: 'MARKET STREET', par: 14, end: 'wall', t: track([['flat', 280], ['stall', 300], ['slope', 640, 190], ['stall', 120], ['flat', 160], ['mark', 'hump'], ['up', 200, 70], ['flat', 70], ['stall', 180], ['slope', 300, 130], ['stall', 260], ['slope', 480, 120], ['flat', 200], ['mark', 'z0'], ['flat', 170], ['mark', 'z1'], ['flat', 110], ['mark', 'end'], ['flat', 120]]) },
    { name: 'THE STEPS', par: 14, end: 'chapel', t: track([['flat', 260], ['slope', 300, 70], ['steps', 14, 60, 22, 235], ['flat', 300], ['mark', 'z0'], ['flat', 170], ['mark', 'z1'], ['flat', 120], ['mark', 'end'], ['flat', 120]]) },
    { name: 'ROOFTOPS', par: 13, end: 'townwall', t: track([['flat', 260], ['slope', 900, 320], ['mark', 'kick'], ['up', 80, 24], ['pit', 232, 180], ['slope', 140, 90], ['slope', 200, 50], ['flat', 240], ['mark', 'z0'], ['flat', 150], ['mark', 'z1'], ['flat', 110], ['mark', 'end'], ['flat', 120]]) },
    { name: 'THE RIVER', par: 17, end: 'river', t: track([['flat', 260], ['stall', 400], ['slope', 600, 190], ['mark', 'hump'], ['up', 160, 56], ['flat', 50], ['slope', 280, 50], ['steps', 9, 58, 20, 245], ['slope', 460, 110], ['mark', 'kick'], ['up', 80, 22], ['pit', 196, 170], ['slope', 140, 70], ['stall', 100], ['slope', 260, 40], ['flat', 180], ['mark', 'z0'], ['flat', 150], ['mark', 'z1'], ['flat', 30], ['mark', 'end']]) },
  ];
  LV.forEach((L) => { L.zone = [L.t.marks.z0, L.t.marks.z1]; L.endX = L.t.marks.end; if (L.end === 'river') { L.t.pts.push([L.endX + 0.5, WH + 300]); } });
  function gY(L, x) { const p = L.t.pts; if (x <= p[0][0]) return p[0][1]; let lo = 0, hi = p.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m][0] <= x) lo = m; else hi = m; } const a = p[lo], b = p[hi]; return b[0] === a[0] ? Math.max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  function contact(L, x) { let y = 1e9; for (let dx = -R + 1; dx <= R - 1; dx += 2) { const c = gY(L, x + dx) - Math.sqrt(R * R - dx * dx); if (c < y) y = c; } return y; }      // the wheel rests where its rim first meets the ground
  const pitAt = (L, x) => L.t.pits.find((p) => x > p[0] + 40 && x < p[1] - 40);
  const stepAt = (L, x) => L.t.steps.find((p) => x > p[0] && x < p[1] + 10);

  // ---------- the passengers ----------
  const CAB = ['#9ae0c0', '#ffe38a', '#9ad0f4', '#d0b0f0', '#ffb0a8', '#c8f0a0'];
  const WHO = ['badger', 'hen', 'goat', 'owl', 'pig', 'rabbit'];

  // ---------- sounds ----------
  const S = window.Studio;
  S.defineSfx('rumble', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.1, bp: 500, q: 0.8 }]);
  S.defineSfx('bang', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.32, bp: 600, q: 0.6 }, { type: 'square', f0: 300, f1: 90, at: 0, dur: 0.25, vol: 0.12 }, { type: 'noise', at: 0.04, dur: 0.18, vol: 0.12, bp: 2400, q: 1 }]);
  S.defineSfx('screech', [{ type: 'sawtooth', f0: 1400, f1: 1100, at: 0, dur: 0.18, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.18, vol: 0.08, bp: 3800, q: 2 }]);
  S.defineSfx('smash', [{ type: 'noise', at: 0, dur: 0.22, vol: 0.26, bp: 1500, q: 0.7 }, { type: 'square', f0: 520, f1: 260, at: 0, dur: 0.12, vol: 0.08 }]);
  S.defineSfx('scream', [{ type: 'square', f0: 900, f1: 1500, at: 0, dur: 0.18, vol: 0.06 }, { type: 'square', f0: 1500, f1: 1100, at: 0.18, dur: 0.2, vol: 0.05 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.45, vol: 0.3, bp: 2000, q: 0.6 }, { type: 'noise', at: 0.08, dur: 0.3, vol: 0.14, bp: 700, q: 1 }]);
  S.defineSfx('cheer2', [{ type: 'noise', at: 0, dur: 0.7, vol: 0.12, bp: 2600, q: 0.6, att: 0.1 }, ...[784, 988, 1175, 1568].map((f, i) => ({ type: 'square', f0: f, f1: f, at: i * 0.09, dur: 0.12, vol: 0.06 }))]);

  // ---------- the world ----------
  function setup(G) { return { wh: null, parts: [], folk: [], smashed: [], t: 0, startT: 0, stopT: 0, shakeL: 0, scared: 0, stepHit: 0, ended: false, demoOver: false, dust: 0 }; }
  function level(G, w, n) {
    const L = LV[n - 1]; G.goal = 1; G.limit = 0; w.L = L; w.startT = 0; w.stopT = 0; w.ended = false; w.smashed = []; w.parts = []; w.stepHit = 0;
    w.wh = { x: 150, y: 0, v: 110, vx: 0, vy: 0, ground: true, rot: 0, lean: 0, sw: CAB.map(() => 0), swv: CAB.map(() => 0), acc: 0, air: 0 }; w.wh.y = contact(L, w.wh.x);
    w.folk = []; for (let x = 420; x < L.endX - 100; x += 140 + ((x * 7919) % 120)) w.folk.push({ x, home: x, run: 0, kind: (x >> 5) % 3, gone: false, hop: 0 });
    G.repaint();
  }
  const reset = (G, w) => { const L = w.L; w.wh = { x: 150, y: contact(L, 150), v: 110, vx: 0, vy: 0, ground: true, rot: 0, lean: 0, sw: CAB.map(() => 0), swv: CAB.map(() => 0), acc: 0, air: 0 }; w.stopT = 0; w.startT = 0; };
  function crash(G, w, msg) { G.sfx(msg === 'SPLASH!' ? 'splash' : 'bang'); G.shake(7, 0.5); if (G.mode === 'play') { G.hurt(msg, w.wh.x, w.wh.y); if (G.mode === 'play') reset(G, w); } else w.demoOver = true; }
  function update(G, w, dt) {
    const L = w.L, wh = w.wh, I = G.in; w.t += dt; w.startT += dt;
    // the lean: a drag left or right (or the arrow keys); the passengers follow it a little behind
    let want = 0; if (I.down) want = clamp(I.dx / 60, -1, 1); if (I.left) want = -1; if (I.right) want = 1;
    wh.lean += (want - wh.lean) * Math.min(1, dt * 9);
    const v0 = wh.v;
    if (wh.ground) {
      const c1 = contact(L, wh.x + 3), c0 = contact(L, wh.x - 3), s = (c1 - c0) / 6, cs = 1 / Math.sqrt(1 + s * s), sn = s * cs;
      let a = GV * sn - FRICT * Math.sign(wh.v) - DRAG * wh.v * Math.abs(wh.v);
      if (wh.lean > 0) a += PUSH * wh.lean; else if (wh.lean < 0) { if (wh.v > 6) a -= BRAKE * -wh.lean; else if (wh.v < -6) a += BRAKE * -wh.lean; else a -= 70 * -wh.lean; }
      if (Math.abs(wh.v) < 4 && Math.abs(sn) < 0.03 && Math.abs(wh.lean) < 0.05) { wh.v = 0; a = 0; }
      wh.v += a * dt; const nx = wh.x + wh.v * cs * dt, ny = contact(L, nx), vy = (ny - wh.y) / dt;
      const k3 = 4 * dt, yb = wh.y + wh.vy * k3 + 0.5 * GA * k3 * k3, yc = contact(L, wh.x + wh.v * cs * k3);
      if (yc > yb + 3 && wh.v > 160) { if (G.mode === 'play' && wh.v > 240) G.float('WHEEE!', wh.x, wh.y - R - 30, 'gold'); wh.ground = false; wh.vx = wh.v * cs; wh.x = nx; wh.y = wh.y + wh.vy * dt + 0.5 * GA * dt * dt; wh.air = 0; }      // a few frames on, the street is below where it would fly to: it flies, at the lip
      else { wh.x = nx; wh.vy += (vy - wh.vy) * 0.5; wh.y = ny; wh.vx = wh.v * cs; }
      if (Math.abs(wh.v) > 60 && wh.lean < -0.5 && G.mode === 'play' && w.t % 0.25 < dt) G.sfx('screech');
    } else {
      wh.air += dt; wh.vy += GA * dt; wh.x += wh.vx * dt; wh.y += wh.vy * dt;
      const cy = contact(L, wh.x);
      if (wh.y >= cy) { const c1 = contact(L, wh.x + 3), c0 = contact(L, wh.x - 3), s = (c1 - c0) / 6, cs = 1 / Math.sqrt(1 + s * s), vn = (wh.vy - wh.vx * s) * cs;
        wh.y = cy; wh.ground = true; wh.v = (wh.vx + wh.vy * s) * cs; G.shake(Math.min(6, vn / 90), 0.25); G.sfx('bang'); wh.swv = wh.swv.map((q, i) => q + (i % 2 ? 1 : -1) * vn * 0.004);
        for (let i = 0; i < 10; i++) w.parts.push({ x: wh.x + G.rnd(-40, 40), y: wh.y + R, vx: G.rnd(-60, 60), vy: G.rnd(-80, -20), life: 0.6, c: '#d8c8b0', k: 'dust' });
        if (vn > HARD * 0.6) { w.scared = 1.4; G.sfx('scream'); if (G.mode === 'play') G.callout('WHUMP!'); } } }
    wh.rot += (wh.ground ? wh.v : wh.vx) / R * dt;
    // too fast on the steps: the passengers are thrown about (a life), at most once a second and a half
    const st = stepAt(L, wh.x); if (!st) w.stepHit = 0;
    w.overT = st && wh.ground && wh.v > st[2] ? (w.overT || 0) + dt : 0; if (w.overT > 0.25 && wh.v > st[2] - 60 && wh.v > st[2] * 0.9) w.scared = 0.6;
    if (w.overT > 0.25 && w.stepHit <= 0) { w.stepHit = 1; w.overT = 0; w.scared = 1.4; G.shake(5, 0.3); G.sfx('scream'); if (G.mode === 'play') G.hurt('TOO FAST!', wh.x, wh.y - R); }
    // pits and the end: falling in, or rolling past the stopping place into what is there
    const pit = L.t.pits.find((p) => wh.x > p[0] && wh.x < p[1] - R * 0.3); if (pit && wh.y + R > pit[3] + 30) crash(G, w, 'CRASH!');      // down in the gap, below the far side's edge
    else if (wh.x > L.endX - R * 0.7) crash(G, w, L.end === 'river' ? 'SPLASH!' : L.end === 'fountain' ? 'SPLOSH!' : 'BONK!');
    // the stalls burst; the townsfolk scatter
    for (const sx of L.t.stalls) if (!w.smashed.includes(sx) && Math.abs(wh.x + R * 0.6 - sx) < 22 && wh.y + R > gY(L, sx) - 60) { w.smashed.push(sx); G.sfx('smash'); wh.v *= 0.94; 
      for (let i = 0; i < 18; i++) w.parts.push({ x: sx, y: gY(L, sx) - 30, vx: G.rnd(-40, 220), vy: G.rnd(-320, -80), life: 1.2, c: G.pick(['#e8402a', '#ffb02a', '#7ac83a', '#f0e04a', '#b06a3a']), k: 'fruit' }); }
    for (const f of w.folk) { if (f.gone) continue; if (f.x - wh.x < 230 && f.x > wh.x - 40) { f.run = 1; } if (f.run) { f.x += 160 * dt; f.hop += dt; if (f.hop > 0.7) f.gone = true; } }
    // gondolas swing with every push and jolt
    const acc = (wh.v - v0) / dt; wh.acc = acc;
    for (let i = 0; i < wh.sw.length; i++) { wh.swv[i] += (-30 * wh.sw[i] - 3 * wh.swv[i] - acc * 0.012) * dt; wh.sw[i] = clamp(wh.sw[i] + wh.swv[i] * dt, -0.9, 0.9); }
    w.scared = Math.max(0, w.scared - dt);
    for (const p of w.parts) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    if (wh.ground && wh.lean < -0.5 && wh.v > 80 && w.t % 0.06 < dt) w.parts.push({ x: wh.x + R * 0.2, y: wh.y + R - 2, vx: G.rnd(-40, 10), vy: G.rnd(-50, -10), life: 0.5, c: '#e8dcc8', k: 'dust' });
    if (wh.ground && wh.lean < -0.5 && wh.v > 120) for (let i = 0; i < 2; i++) w.parts.push({ x: wh.x + G.rnd(-4, 6), y: wh.y + R - 1, vx: G.rnd(60, 220), vy: G.rnd(-220, -60), life: G.rnd(0.2, 0.4), c: G.pick(['#fff6a0', '#ffd23a', '#ff9a3a']), k: 'spark' });
    // stopped: inside the zone it is done; anywhere else you just push on
    if (wh.ground && Math.abs(wh.v) < 6) w.stopT += dt; else w.stopT = 0;
    if (w.stopT > 0.5 && !w.ended && wh.x > L.zone[0] && wh.x < L.zone[1]) { w.ended = true; G.sfx('cheer2'); if (G.mode === 'play') { const d = Math.abs(wh.x - (L.zone[0] + L.zone[1]) / 2); const k = d < 12 ? 0 : d < 30 ? 1 : d < (L.zone[1] - L.zone[0]) * 0.3 ? 2 : 3; w.perfect = k < 2; G.add([300, 220, 140, 60][k], wh.x, wh.y - 30); G.callout(['PERFECT STOP!', 'GREAT STOP!', 'GOOD STOP!', 'STOPPED!'][k], k < 2 ? 'gold' : 'green');      // the hub over the gold mark
      { const sp = Math.max(0, Math.round((L.par * 2 - G.rt) * 20)); G.add(sp); if (sp) G.float('FAST +' + sp, wh.x, wh.y + 2, 'cream'); } if (G.hurtLv === 0) { G.add(100); G.float('SMOOTH RIDE +100', wh.x, wh.y + 34, 'gold'); }      // what pays: the stop, a fast ride, a ride nobody was thrown about on
      G.gain(1); } else w.demoOver = true; }
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.wh) return; w.t += dt; for (const p of w.parts) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); const wh = w.wh; for (let i = 0; i < wh.sw.length; i++) { wh.swv[i] += (-30 * wh.sw[i] - 3 * wh.swv[i]) * dt; wh.sw[i] += wh.swv[i] * dt; } }

  // ---------- drawing: the passengers' heads (x, y: the middle of the head, s: scale) ----------
  function animal(b, kind, x, y, s, o) {
    const id = o.id, ex = o.expr, lk = o.look || [0.3, 0];
    if (kind === 'badger') { B.blob(b, x, y, 9 * s, 8 * s, '#9a9aa8', 2, id); [-1, 1].forEach((sd) => b.ell(x + sd * 6 * s, y - 6.5 * s, 2.6 * s, 2.6 * s, '#3a3a44', 2, id)); b.ell(x, y - 1 * s, 2.6 * s, 7.6 * s, 'white', 4, id); [-1, 1].forEach((sd) => b.ell(x + sd * 4.2 * s, y - 0.5 * s, 2.4 * s, 5 * s, '#2a2a34', 1, id)); b.outline(id);
      B.eyes(b, x, y - 1 * s, 2 * s, 8.4 * s, ex, { iris: '#3a2a1a', look: lk, skin: '#2a2a34', skinSh: 1, id }); b.ell(x, y + 4.8 * s, 2.2 * s, 1.6 * s, 'ink', 1, id); B.mouth(b, x, y + 6.6 * s, 5 * s, (B.EXPR[ex] || B.EXPR.calm).mouth, { id }); }
    else if (kind === 'hen') { B.blob(b, x, y, 8 * s, 8.5 * s, '#f4f0e4', 3, id); [[-2.5, -8.4, 2.2], [0.5, -9.6, 2.4], [3.4, -8.4, 2]].forEach(([dx, dy, r]) => b.ell(x + dx * s, y + dy * s, r * s, r * s, '#e83a3a', 3, id)); b.outline(id);
      B.eyes(b, x, y - 2 * s, 2.1 * s, 7.6 * s, ex, { iris: '#c87a1a', look: lk, skin: '#f4f0e4', skinSh: 3, id });
      const op = ex === 'fear' || ex === 'joy'; b.poly([[x - 2.6 * s, y + 1.4 * s], [x + 2.6 * s, y + 1.4 * s], [x, y + (op ? 4 : 5.4) * s]], '#ffb02a', 4, id); if (op) b.poly([[x - 2.2 * s, y + 4.6 * s], [x + 2.2 * s, y + 4.6 * s], [x, y + 7 * s]], '#e8902a', 3, id); b.ell(x + 0.5 * s, y + 7.2 * s, 1.4 * s, 2 * s, '#e83a3a', 3, id); }
    else if (kind === 'goat') { [-1, 1].forEach((sd) => { HD.tube(b, x + sd * 3 * s, y - 7 * s, x + sd * 8 * s, y - 13 * s, 1.6 * s, 0.9 * s, '#e8d8b0', 2, id); b.ell(x + sd * 9 * s, y - 3 * s, 3.8 * s, 1.8 * s, '#c89a6a', 2, id); }); B.blob(b, x, y, 7.6 * s, 8.6 * s, '#d8b088', 2, id); b.poly([[x - 2 * s, y + 6 * s], [x + 2 * s, y + 6 * s], [x + 0.5 * s, y + 12 * s]], '#f0e8d8', 3, id); b.outline(id);
      B.eyes(b, x, y - 1.6 * s, 2 * s, 7.4 * s, ex === 'calm' ? 'sleepy' : ex, { iris: '#c8a020', look: lk, skin: '#d8b088', skinSh: 2, id }); B.mouth(b, x, y + 4 * s, 5 * s, ex === 'calm' ? 'flat' : (B.EXPR[ex] || B.EXPR.calm).mouth, { id }); }
    else if (kind === 'owl') { [-1, 1].forEach((sd) => b.poly([[x + sd * 4 * s, y - 7 * s], [x + sd * 8 * s, y - 12 * s], [x + sd * 8.5 * s, y - 5 * s]], '#8a5a3a', 2, id)); B.blob(b, x, y, 9.6 * s, 9 * s, '#9a6a44', 2, id); [-1, 1].forEach((sd) => b.ell(x + sd * 4 * s, y - 1 * s, 4.4 * s, 4.4 * s, '#e8d0a8', 4, id)); b.outline(id);
      B.eyes(b, x, y - 1 * s, 3.4 * s, 8 * s, ex, { iris: '#ff9a1a', look: lk, skin: '#e8d0a8', skinSh: 3, id, pupil: 0.5 }); b.poly([[x - 1.6 * s, y + 3 * s], [x + 1.6 * s, y + 3 * s], [x, y + 6 * s]], '#e8a02a', 3, id); }
    else if (kind === 'pig') { [-1, 1].forEach((sd) => b.poly([[x + sd * 3.5 * s, y - 6 * s], [x + sd * 8.5 * s, y - 10 * s], [x + sd * 8 * s, y - 3.5 * s]], '#f4a8b8', 2, id)); B.blob(b, x, y, 9 * s, 8.2 * s, '#f8b8c4', 2, id); b.ell(x, y + 2.6 * s, 3.8 * s, 2.8 * s, '#f090a4', 3, id); [-1, 1].forEach((sd) => b.ell(x + sd * 1.4 * s, y + 2.6 * s, 0.8 * s, 1.1 * s, '#a04a5a', 1, id)); b.outline(id);
      B.eyes(b, x, y - 3 * s, 1.8 * s, 8.6 * s, ex, { iris: '#3a2a2a', look: lk, skin: '#f8b8c4', skinSh: 2, id }); B.mouth(b, x, y + 6.8 * s, 5 * s, ex === 'calm' ? 'grin' : (B.EXPR[ex] || B.EXPR.calm).mouth, { id }); }
    else { [-1, 1].forEach((sd) => { b.ell(x + sd * 3.4 * s, y - 13 * s, 2.6 * s, 7.4 * s, '#e8e4ec', 3, id); b.ell(x + sd * 3.4 * s, y - 12.4 * s, 1.2 * s, 5.4 * s, '#f4b0c4', 3, id); }); B.blob(b, x, y, 8 * s, 7.6 * s, '#e8e4ec', 3, id); b.outline(id);
      B.eyes(b, x, y - 1.6 * s, 2.3 * s, 7.6 * s, ex, { iris: '#8a3a4a', look: lk, skin: '#e8e4ec', skinSh: 3, id }); b.ell(x, y + 2.6 * s, 1.2 * s, 0.9 * s, '#f07a9a', 4, id); b.rect(Math.round(x - 1.2 * s), Math.round(y + 4 * s), Math.max(2, Math.round(2.4 * s)), Math.max(2, Math.round(2 * s)), 'white', 5, id); }
  }
  // ---------- drawing: the wheel (X, Y: its hub on the screen) ----------
  function wheel(b, wh, X, Y, s, t, G, w) {
    const r = R * s, rot = wh.rot, idR = G.id();
    b.ell(X, Y, r, r, '#d8382e', (px, py, nx, ny) => { const d = nx * nx + ny * ny; return d < Math.pow((R - 7) / R, 2) ? -9 : (nx * 0.5 - ny * 0.7 > 0.3 ? 4 : 3) - (d < Math.pow((R - 5.5) / R, 2) ? 1 : 0); }, idR);
    for (let k = 0; k < 16; k += 2) { const a0 = rot + k * TAU / 16; for (let j = 0; j <= 10; j++) { const a = a0 + j / 10 * TAU / 16; for (let rr = R - 6.5; rr <= R - 0.5; rr += 1 / s) b.put(X + Math.cos(a) * rr * s, Y + Math.sin(a) * rr * s, 'white', 4, idR); } }
    b.ell(X, Y, r * 0.62, r * 0.62, '#e8b83a', (px, py, nx, ny) => (nx * nx + ny * ny < Math.pow((R * 0.62 - 2.4) / (R * 0.62), 2) ? -9 : 4), idR);
    for (let k = 0; k < 12; k++) { const a = rot + k * TAU / 12; b.line(X + Math.cos(a) * 10 * s, Y + Math.sin(a) * 10 * s, X + Math.cos(a) * (R - 6) * s, Y + Math.sin(a) * (R - 6) * s, '#f0ece0', k % 2 ? 3 : 4, Math.max(1, Math.round(1.8 * s)), idR); }
    for (let k = 0; k < 6; k++) { const a = rot + k * TAU / 6 + TAU / 12; b.line(X + Math.cos(a) * R * 0.62 * s, Y + Math.sin(a) * R * 0.62 * s, X + Math.cos(a + TAU / 6) * R * 0.62 * s, Y + Math.sin(a + TAU / 6) * R * 0.62 * s, '#e8b83a', 3, Math.max(1, Math.round(s)), idR); }
    B.blob(b, X, Y, 13 * s, 13 * s, '#e8b83a', 2, idR); b.ell(X, Y, 5 * s, 5 * s, '#8a5a2a', 2, idR);
    b.outline(idR);
    for (let k = 0; k < 24; k++) { const a = rot + k * TAU / 24 + 0.13, on = ((k + Math.floor(t * 6)) % 3) !== 0; b.ell(X + Math.cos(a) * (R - 3.5) * s, Y + Math.sin(a) * (R - 3.5) * s, 1.6 * s, 1.6 * s, on ? '#fff0a0' : '#c8a060', on ? 5 : 3, idR, on ? 1 : 0); }
    // the gondolas, hanging from the rim, each with its passenger
    const fast = Math.abs(wh.v) > 230 || !wh.ground || w.scared > 0, done = w.ended;
    for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6, px = X + Math.cos(a) * R * 0.56 * s, py = Y + Math.sin(a) * R * 0.56 * s, sw = wh.sw[i], id = G.id(), cx = px + Math.sin(sw) * 8 * s, cy = py + Math.cos(sw) * 8 * s;
      b.line(px, py, cx, cy - 4 * s, '#5a4a3a', 2, Math.max(1, Math.round(1.4 * s)), id);
      const lean = wh.lean, ex = done ? 'joy' : fast ? 'fear' : lean < -0.5 && wh.v > 40 ? 'worry' : lean > 0.5 ? 'focus' : 'calm';
      // the canopy, the back, the passenger, the tub in front
      b.poly([[cx - 21 * s, cy + 2 * s], [cx, cy - 9 * s], [cx + 21 * s, cy + 2 * s]], CAB[i], (px2) => (Math.floor((px2 - cx) / (5 * s)) & 1 ? 4 : 2), id);
      b.rect(Math.round(cx - 18 * s), Math.round(cy + 2 * s), Math.round(36 * s), Math.round(24 * s), CAB[i], (px2) => (px2 > cx + 10 * s ? 2 : 1), id);
      animal(b, WHO[i], cx + lean * 4 * s + sw * 6 * s, cy + 14 * s - (done ? Math.abs(Math.sin(t * 8 + i)) * 3 * s : 0), s, { id, expr: ex, look: [lean * 0.8 + 0.3, ex === 'fear' ? -0.3 : 0] });
      b.rect(Math.round(cx - 20 * s), Math.round(cy + 21 * s), Math.round(40 * s), Math.round(13 * s), CAB[i], (px2, py2) => (py2 < cy + 23 * s ? 5 : px2 > cx + 12 * s ? 4 : 3), id);
      b.rect(Math.round(cx - 20 * s), Math.round(cy + 27 * s), Math.round(40 * s), Math.max(1, Math.round(1.6 * s)), '#e8b83a', 4, id);
      b.outline(id); }
  }

  // ---------- the still world: the street, the houses, the fair, the stopping place ----------
  const WALLS = ['#f2dcb0', '#f0bc94', '#bcd4a4', '#acc8e4', '#f2c8c4', '#e8d0f0'], ROOFS = ['#c8643c', '#b04a32', '#d07a48', '#a85a3a'], SHUT = ['#3a9a9a', '#4a7ac8', '#5a9a4a', '#c85a5a'];
  function house(b, g, s, x, base, wd, ht, i) {
    const id = 200 + (i % 50), wall = WALLS[i % WALLS.length], roof = ROOFS[(i * 3) % ROOFS.length], sh = SHUT[(i * 7) % SHUT.length];
    g.rect(x, base - ht, wd, ht + 20, wall, (px, py) => { const u = (g.wx(px) - x) / wd; return u > 0.8 ? 4 : u < 0.08 ? 2 : 3; }, id);
    const cols = Math.max(2, Math.round(wd / 46)), rows = Math.max(2, Math.floor((ht - 60) / 56));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const wx = x + (c + 0.5) * wd / cols - 9, wy = base - ht + 26 + r * 56;
      g.rect(wx - 6, wy, 6, 30, sh, 2, id); g.rect(wx + 18, wy, 6, 30, sh, 3, id); g.rect(wx, wy, 18, 30, '#3a4a6a', (px, py) => (g.wx(px) - wx > 11 && g.wy(py) - wy < 12 ? 4 : 2), id); g.rect(wx - 1, wy - 3, 20, 3, wall, 4, id);
      if ((r + c + i) % 2 === 0) { g.rect(wx - 3, wy + 30, 24, 5, '#7a4a2a', 2, id); for (let f = 0; f < 4; f++) g.ell(wx + 1 + f * 5.4, wy + 28, 2.4, 2.4, f % 2 ? '#e83a4a' : '#ff6a8a', 4, id); } }
    const dx = x + wd * (i % 2 ? 0.66 : 0.2); g.rect(dx, base - 46, 20, 46, '#6a3a24', (px) => (g.wx(px) - dx > 13 ? 3 : 2), id); g.ell(dx + 10, base - 46, 10, 7, '#6a3a24', 2, id); g.rect(dx + 15, base - 22, 2, 2, 'gold', 4, id);
    if (i % 3 === 1) { const ax = x + 6; g.poly([[ax, base - 52], [ax + wd - 12, base - 52], [ax + wd - 4, base - 36], [ax - 8, base - 36]], i % 2 ? '#e84a3a' : '#3a8ac8', (px) => (Math.floor((g.wx(px) - ax) / 10) & 1 ? 4 : 2), id); }
    g.poly([[x - 10, base - ht], [x + wd / 2, base - ht - wd * 0.42], [x + wd + 10, base - ht]], roof, (px, py) => (Math.floor((g.wy(py) - (base - ht)) / 6) & 1 ? 2 : 3) + (g.wx(px) > x + wd / 2 ? 1 : 0), id);
    g.rect(x + wd * 0.7, base - ht - wd * 0.42 + 10, 12, wd * 0.2, '#9a5a3a', 2, id);
    b.outline(id);
  }
  function paint(G, w, b, g, s) {
    const L = w.L; if (!L) return; const P = L.t.pts, WW = L.t.W;
    // the houses along the far side of the street
    let i = 0; for (let x = 360; x < WW - 100; i++) { const wd = 110 + ((i * 37) % 60), base = Math.min(gY(L, x), gY(L, x + wd)) - 6, ht = 190 + ((i * 53) % 110);
      if (x > L.endX - 260 && x < L.endX + 60) { x += wd + 30; continue; } if (L.t.pits.some((p) => x + wd > p[0] - 20 && x < p[1] + 20)) { x += wd + 24; continue; }
      house(b, g, s, x, base, wd, ht, i); x += wd + 14 + ((i * 29) % 30); }
    // the fair on the hilltop: striped tents, pennants, the empty stand with its snapped bolts
    [[30, 120, '#e84a3a'], [250, 100, '#3a8ac8'], [-40, 90, '#f0b02a']].forEach(([tx, tw, tc], k) => { const ty = gY(L, tx + tw / 2) - 4, id = 250 + k; g.rect(tx, ty - 70, tw, 70, tc, (px) => (Math.floor((g.wx(px) - tx) / 12) & 1 ? 4 : 2), id); g.poly([[tx - 8, ty - 70], [tx + tw / 2, ty - 120], [tx + tw + 8, ty - 70]], tc, (px) => (Math.floor((g.wx(px) - tx) / 12) & 1 ? 3 : 5), id); g.line(tx + tw / 2, ty - 120, tx + tw / 2, ty - 136, 'ink', 1, 1.5, id); g.poly([[tx + tw / 2, ty - 136], [tx + tw / 2 + 14, ty - 131], [tx + tw / 2, ty - 126]], 'gold', 4, id); b.outline(id); });
    const sy = gY(L, 150); [-1, 1].forEach((sd) => g.tube(150 + sd * 70, sy, 150 + sd * 8, sy - R - 6, 5, 4, '#6a6a7a', 2, 253)); g.ell(150, sy - R - 6, 9, 9, '#6a6a7a', 2, 253); b.outline(253);
    for (let k = 0; k < 2; k++) { const x0 = 20 + k * 150, y0 = gY(L, x0) - 150; for (let u = 0; u <= 1.001; u += 0.1) { const x = x0 + u * 150, y = y0 + 22 * 4 * u * (1 - u); g.poly([[x - 4, y], [x + 4, y], [x, y + 10]], ['#e84a3a', '#f0d02a', '#3a8ac8', '#5ac85a'][Math.round(u * 10) % 4], 4, 0); } }
    // lampposts
    for (let x = 520; x < WW - 200; x += 260) { if (L.t.pits.some((p) => x > p[0] - 30 && x < p[1] + 30)) continue; const y = gY(L, x) - 2; g.rect(x - 2, y - 120, 4, 120, '#3a3a4a', 2, 254); g.ell(x, y - 124, 7, 8, '#ffe8a0', 5, 254, 1); g.rect(x - 8, y - 134, 16, 4, '#3a3a4a', 2, 254); b.outline(254); }
    // the street: cobbles from the ground line down, a lit curb
    for (let px = 0; px < b.W; px++) { const x = g.wx(px + 0.5), y0 = gY(L, x), top = Math.max(0, Math.round(g.Y(y0))); if (y0 > WH + 100) continue;
      for (let py = top; py < b.H; py++) { const d = g.wy(py + 0.5) - y0, i2 = py * b.W + px; let sh, ramp = '#9a8c84';
        if (d >= 34) continue; if (d < 3) sh = 4; else { const row = Math.floor(d / 8), off = row % 2 ? 7 : 0, ex = (x + off) % 14; sh = (Math.floor(d) % 8 === 0 || ex < 1.2) ? 1 : 3 - (row % 3 === 2 ? 1 : 0); }
        b.R[i2] = HD.RI[ramp]; b.S[i2] = sh; b.EM[i2] = 0; b.ID[i2] = 0; } }
    // below the street: a stone retaining wall, then the next terrace down, gabled houses with the valley showing between them
    const WL = ['#f2dcb0', '#f0bc94', '#bcd4a4', '#acc8e4', '#f2c8c4'], RF = ['#c8643c', '#b04a32', '#d07a48'];
    for (let px = 0; px < b.W; px++) { const x = g.wx(px + 0.5), y0 = gY(L, x); if (y0 > WH + 100) continue; const P2 = 128, k = Math.floor((x + 40) / P2), u = ((x + 40) % P2) / P2, base = y0 + 70;
      const gap = u < 0.06 || u > 0.94, roofTop = base + 8 + Math.abs(u - 0.5) * 2 * 40, eave = base + 50;
      for (let py = Math.max(0, Math.round(g.Y(y0 + 34))); py < b.H; py++) { const yy = g.wy(py + 0.5), i2 = py * b.W + px; let ramp = null, sh = 0;
        if (yy < base) { const row = Math.floor((yy - y0) / 12), ex = (x + (row % 2 ? 12 : 0)) % 24; ramp = '#c8b8a0'; sh = (Math.floor(yy - y0) % 12 < 1.2 || ex < 1.2) ? 2 : 3; if (yy > base - 3) sh = 1; }
        else if (gap) { if (yy > eave + 6) { ramp = '#6a4a4a'; sh = 1; } }
        else if (yy >= roofTop && yy < eave) { ramp = RF[k % 3]; const t2 = Math.floor((yy - roofTop) / 6); sh = (Math.floor(yy - roofTop) % 6 < 1.1 ? 1 : (u > 0.5 ? 3 : 2)) + (yy < roofTop + 2 ? 1 : 0); }
        else if (yy >= eave) { ramp = WL[(k * 3) % 5]; const wx2 = ((x + 40) % P2), wy2 = yy - eave; sh = u > 0.7 ? 4 : 3; if (yy < eave + 5) sh = 1;
          if (((wx2 > 24 && wx2 < 44) || (wx2 > 84 && wx2 < 104)) && wy2 > 18 && wy2 < 46) { ramp = '#3a4a6a'; sh = wx2 % 60 > 34 && wy2 < 28 ? 4 : 2; } }
        if (ramp) { b.R[i2] = HD.RI[ramp]; b.S[i2] = sh; b.EM[i2] = 0; b.ID[i2] = 0; } }
      if (!gap && Math.abs(u - 0.72) < 0.0045) { const cy = base + 8 + 0.44 * 40; g.rect(x, cy - 20, 12, 22, '#9a5a3a', 2, 0); g.rect(x - 2, cy - 22, 16, 4, '#7a3a24', 2, 0); } }
    // the stopping zone: a chequered band on the cobbles, and what waits beyond it
    const [z0, z1] = L.zone; for (let x = z0; x < z1; x += 8) { const y = gY(L, x); for (let r = 0; r < 3; r++) g.rect(x, y - 1 + r * 5, 8, 5, (Math.floor((x - z0) / 8) + r) % 2 ? 'white' : '#3ac85a', 4, 0); }
    { const mx = (z0 + z1) / 2, y = gY(L, mx); g.rect(mx - 6, y - 1, 12, 15, '#ffd23a', 4, 0); g.rect(mx - 2, y - 1, 4, 15, '#fff6a0', 4, 0); }      // the gold mark in its middle: stop with the hub over it
    { const zm = (z0 + z1) / 2, y = gY(L, zm); g.rect(zm - 2, y - 2, 4, 17, 'white', 5, 0); g.rect(zm - 30, y + 14, 60, 2, 'white', 4, 0); }
    [z0, z1].forEach((zx, i) => { const y = gY(L, zx); g.rect(zx - 2, y - 74, 4, 74, 'white', (px) => (px < zx ? 5 : 3), 255); g.poly([[zx + 2, y - 74], [zx + 30, y - 66], [zx + 2, y - 58]], '#3ac85a', (px, py) => (py < y - 66 ? 4 : 3), 255); });
    { const zm = (z0 + z1) / 2, y = gY(L, zm); g.rect(zm - 3, y - 236, 6, 236, '#8a8a96', (px) => (px < zm ? 4 : 2), 254); g.rect(zm - 40, y - 280, 80, 44, '#e8402a', (px, py) => (py < y - 276 ? 5 : 4), 254); g.rect(zm - 36, y - 276, 72, 36, '#e8402a', 3, 254); b.outline(254); HD.big(b, 'STOP', g.X(zm), g.Y(y - 271), Math.max(10, Math.round(24 * g.K)), 'white'); }
    b.outline(255);
    const ex = L.endX, ey = gY(L, ex - 1);
    if (L.end === 'fountain') { g.ell(ex + 40, ey - 18, 70, 20, '#c8c0b8', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), 240); g.ell(ex + 40, ey - 22, 60, 12, '#4a8ad8', (px, py, nx, ny) => (nx > 0.2 ? 4 : 3), 240); g.rect(ex + 34, ey - 90, 12, 70, '#c8c0b8', 3, 240); g.ell(ex + 40, ey - 94, 26, 8, '#c8c0b8', 4, 240); b.outline(240); }
    else if (L.end === 'wall' || L.end === 'townwall' || L.end === 'chapel') { const wc = L.end === 'chapel' ? '#e8dcc8' : L.end === 'wall' ? '#c86a4a' : '#9a9aa8';
      g.rect(ex, ey - 420, 260, 440, wc, (px, py) => { const yy = g.wy(py), xx = g.wx(px); return (Math.floor((yy) / 14) % 2 ? Math.floor(xx / 28) : Math.floor(xx / 28 + 0.5)) % 2 ? 3 : (Math.floor(yy) % 14 < 1.5 ? 1 : 2); }, 241);
      if (L.end === 'townwall') for (let k = 0; k < 6; k++) g.rect(ex + k * 46, ey - 444, 26, 26, wc, 3, 241);
      if (L.end === 'chapel') { g.poly([[ex - 10, ey - 420], [ex + 130, ey - 560], [ex + 270, ey - 420]], '#b04a32', 2, 241); g.ell(ex + 130, ey - 330, 34, 34, '#5a7ac8', (px, py, nx, ny) => (Math.abs(nx) < 0.1 || Math.abs(ny) < 0.1 ? 1 : 4), 241); }
      if (L.end === 'wall') { g.rect(ex + 40, ey - 120, 90, 70, '#ffd08a', 4, 241, 1); for (let k = 0; k < 5; k++) g.ell(ex + 55 + k * 15, ey - 70, 6, 5, '#c8843a', 3, 241); }
      b.outline(241); }
    else if (L.end === 'river') { const top = Math.round(g.Y(ey + 40)); for (let px = Math.round(g.X(ex)); px < b.W; px++) for (let py = top; py < b.H; py++) { const i2 = py * b.W + px, yy = g.wy(py) - (ey + 40), xx = g.wx(px);
        b.R[i2] = HD.RI['#3a7ac8']; b.S[i2] = yy < 3 ? 4 : (Math.abs(((xx * 0.7 + yy * 3) % 46)) < 7 && Math.floor(yy / 11) % 2 === 0 ? 4 : yy > 60 ? 1 : 2); b.EM[i2] = 0; b.ID[i2] = 0; }
      g.rect(ex - 10, ey - 6, 12, 50, '#9a8a78', (px) => (g.wx(px) > ex - 4 ? 4 : 3), 0); g.rect(ex - 14, ey - 10, 20, 5, '#b8a890', 4, 0);
      for (let k = 0; k < 3; k++) { const bx = ex + 80 + k * 90, by = ey + 46; g.ell(bx, by, 14, 4, '#e8e0d0', 4, 0); } }
  }
  // ---------- the far layer: golden sky, the sun, hills and the river valley, the town below ----------
  const SKYK = [[0, '#f8c890'], [0.25, '#f4b0a0'], [0.55, '#b8a8d0'], [1, '#7a9ad8']];
  const mix = (a, b, u) => { const A = HD.HEX(a), C = HD.HEX(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  const SK = []; for (let i = 0; i < 24; i++) { const u = i / 23; let j = 0; while (j < SKYK.length - 2 && u > SKYK[j + 1][0]) j++; SK.push(mix(SKYK[j][1], SKYK[j + 1][1], (u - SKYK[j][0]) / (SKYK[j + 1][0] - SKYK[j][0]))); }
  for (let r = 0; r < 4; r++) HD.addRamp('rwsky' + r, SK.slice(r * 6, r * 6 + 6));
  const HOUR = HD.hourKeys(0.72, 'day');
  function far(G, w, b, cam) {
    for (let y = 0; y < H; y++) { const i = clamp(Math.round((1 - y / H) * 23 + (cam.y - 600) * 0.004), 0, 23); b.rect(0, y, W, 1, 'rwsky' + Math.floor(i / 6), i % 6, 0, 1); }
    const sx = 300 - (cam.x * 0.02) % 40, sy = 200 + (cam.y - 600) * 0.15; [46, 34, 24].forEach((r, i) => b.ell(sx, sy, r, r, '#ffe0a8', 3 + i, 0, 1)); b.ell(sx, sy, 18, 18, '#fff4d0', 5, 0, 1);
    const hill = (par, base, amp, f, ramp, seed) => { for (let x = 0; x < W; x++) { const wx = x + cam.x * par, hh = amp * HD.fbm(wx * f, seed); b.rect(x, Math.round(base - hh - (cam.y - 600) * par * 0.4), 1, H, ramp, 2, 0); } };
    hill(0.08, 330, 90, 0.004, '#c8a0b0', 3); hill(0.18, 380, 70, 0.006, '#a890b8', 7);
    const ry = Math.round(420 - (cam.y - 600) * 0.1); b.rect(0, ry, W, 6, '#d8e8f8', 3, 0, 1);
    for (let x = 0; x < W; x += 1) { const wx = x + cam.x * 0.35, k = Math.floor(wx / 22), h = 30 + HD.hash(k, 4) * 50; b.rect(x, Math.round(470 - h - (cam.y - 600) * 0.2), 1, H, HD.hash(k, 5) > 0.5 ? '#b07a6a' : '#9a8aa0', 2, 0); }
  }

  // ---------- what moves ----------
  function draw(G, w, g, NB) {
    const s = g.K, t = w.t, L = w.L, wh = w.wh; if (!wh) return; G.mood.night = 0; G.mood.hour = HOUR;
    for (const f of w.folk) { if (f.gone) continue; const X = g.X(f.x), Y = g.Y(gY(L, f.x) - 2) - (f.run ? Math.abs(Math.sin(f.hop * 14)) * 6 * s : 0), id = G.id(), c = ['#b08a6a', '#9a9aaa', '#c8a07a'][f.kind];
      B.blob(NB, X, Y - 8 * s, 7 * s, 7 * s, c, 2, id); B.blob(NB, X + 4 * s, Y - 16 * s, 5 * s, 5 * s, c, 2, id); NB.outline(id); B.eyes(NB, X + 5 * s, Y - 17 * s, 1.4 * s, 4 * s, f.run ? 'fear' : 'calm', { iris: '#3a2a1a', skin: c, id, look: [-0.6, 0] }); }
    for (const sx of L.t.stalls) { if (w.smashed.includes(sx)) continue; const X = g.X(sx), Y = g.Y(gY(L, sx)), id = G.id();
      NB.rect(Math.round(X - 22 * s), Math.round(Y - 34 * s), Math.round(44 * s), Math.round(32 * s), '#a87a4a', (px) => (px > X + 12 * s ? 3 : 2), id); for (let k = 0; k < 6; k++) NB.ell(X + (-16 + k * 6.4) * s, Y - 37 * s, 3.2 * s, 3.2 * s, ['#e8402a', '#ffb02a', '#7ac83a'][k % 3], 4, id);
      NB.poly([[X - 28 * s, Y - 52 * s], [X + 28 * s, Y - 52 * s], [X + 32 * s, Y - 42 * s], [X - 32 * s, Y - 42 * s]], '#e84a3a', (px) => (Math.floor((px - X) / (7 * s)) & 1 ? 5 : 3), id); NB.outline(id); }
    // the marshal at the zone's end, waving his flag
    { const mx = L.zone[1] + 30, X = g.X(mx), Y = g.Y(gY(L, mx) - 2), id = G.id(), wv = Math.sin(t * 7) * (w.ended ? 1.4 : 0.6);
      B.blob(NB, X, Y - 12 * s, 9 * s, 11 * s, '#9a9aa8', 2, id); B.blob(NB, X, Y - 27 * s, 7 * s, 6.5 * s, '#9a9aa8', 2, id); NB.ell(X, Y - 27 * s, 2 * s, 5.6 * s, 'white', 4, id); NB.outline(id);
      B.eyes(NB, X, Y - 27.5 * s, 1.7 * s, 6.6 * s, w.ended ? 'joy' : 'calm', { iris: '#3a2a1a', skin: '#2a2a34', skinSh: 1, id, look: [-0.8, 0] });
      const hx = X - 10 * s, hy = Y - 18 * s, fx = hx - Math.sin(wv) * 20 * s, fy = hy - Math.cos(wv) * 20 * s; NB.line(hx, hy, fx, fy, '#5a4a3a', 2, Math.max(1, Math.round(s * 1.4)), id);
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) NB.rect(Math.round(fx - (k + 1) * 4 * s), Math.round(fy + j * 4 * s), Math.round(4 * s), Math.round(4 * s), (k + j) % 2 ? 'white' : 'ink', 4, id); }
    // dust, fruit, sparks
    for (const p of w.parts) NB.rect(Math.round(g.X(p.x)), Math.round(g.Y(p.y)), Math.max(1, Math.round((p.k === 'fruit' ? 3 : 2) * s)), Math.max(1, Math.round((p.k === 'fruit' ? 3 : 2) * s)), p.c, p.k === 'dust' ? (p.life > 0.3 ? 4 : 3) : p.k === 'spark' ? 5 : 4, 0, p.k === 'spark' ? 1 : 0);
    // the wheel's shadow on the street, then the wheel
    const shy = g.Y(gY(L, wh.x) - 1); for (let k = -1; k <= 1; k++) for (let px = Math.round(g.X(wh.x) - 60 * s); px < g.X(wh.x) + 60 * s; px++) { const i = Math.round(shy + k) * NB.W + px; if (i > 0 && i < NB.S.length && NB.ID[i] === 0 && NB.R[i] >= 0) NB.S[i] = Math.max(0, NB.S[i] - 2); }
    wheel(NB, wh, g.X(wh.x), g.Y(wh.y), s, t, G, w);
    if (G.mode === 'title') title(G, w, NB);
  }
  // the start picture: the logo, five fair tickets (the level picker)
  const TICK = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 590]);
  function title(G, w, NB) {
    HD.big(NB, 'RUNAWAY', 180, 30, 44, '#ff5a4a'); HD.big(NB, 'WHEEL', 180, 80, 54, '#ffcf4a');
    const sv = G.save; TICK.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, c = open ? (sv.lv[i] && sv.lv[i].stars ? '#ffd24a' : '#ff8a5a') : '#9a94aa', bob = Math.sin(w.t * 2 + i) * 1.5;
      NB.rect(x - 27, y - 21 + bob, 54, 38, c, (px, py) => (py < y - 15 + bob ? 4 : px > x + 18 ? 4 : 3), id); NB.rect(x - 25, y - 19 + bob, 50, 2, 'white', 5, id); NB.outline(id);
      for (let k = 0; k < 8; k++) NB.rect(x - 16, y - 17 + bob + k * 4, 1, 2, 'ink', 2, id); HD.digits(NB, String(i + 1), x + 6, y - 11 + bob, 3, open ? '#5a1a1a' : '#6a6a7a', 1);
      const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 21 + bob, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [tx, ty] = TICK[i]; if (Math.abs(x - tx) < 32 && Math.abs(y - ty) < 28) return i + 1; } return 0; }

  // ---------- the interface ----------
  const CABI = ['0011100', '0111110', '1111111', '1000001', '1111111'];
  function hud(G, w, ui) {
    const L = w.L, wh = w.wh; for (let i = 0; i < 3; i++) CABI.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(8 + i * 18 + k * 2, 8 + j * 2, 2, 2, i < G.lives ? CAB[i] : '#3a3450'); }));
    ui.text(String(G.score), 352, 8, '#ffd23a', 'r');
    { const x0 = 74, x1 = 290, end = L.endX + 60, X = (x) => Math.round(x0 + clamp(x / end, 0, 1) * (x1 - x0)); ui.px(x0, 11, x1 - x0, 2, '#f4e8d8');
      for (const st of L.t.steps) ui.px(X(st[0]), 10, Math.max(2, X(st[1]) - X(st[0])), 4, '#ff8a3a'); for (const pt of L.t.pits) ui.px(X(pt[0]), 9, Math.max(2, X(pt[1]) - X(pt[0])), 6, '#2a1a2a');
      ['hump', 'kick'].forEach((k) => { const m = L.t.marks[k]; if (m !== undefined) ui.px(X(m) - 1, 8, 3, 8, '#ffd23a'); });
      ui.px(X(L.zone[0]), 7, Math.max(3, X(L.zone[1]) - X(L.zone[0])), 10, '#3ac85a'); ui.px(X((L.zone[0] + L.zone[1]) / 2), 7, 1, 10, '#ffffff'); ui.px(X(L.endX), 7, 2, 10, '#e8402a'); const wx = X(wh.x); ui.px(wx - 3, 6, 7, 7, '#ffffff'); ui.px(wx - 2, 7, 5, 5, '#e84a5a'); }
    // the speed dial: needle on a half circle; red past the safe speed of the steps ahead, gold below what a jump or hump ahead needs
    const cx = 44, cy = 612, v = Math.abs(wh.v), st = L.t.steps.find((p) => wh.x < p[1] && wh.x > p[0] - 500), vmax = st ? st[2] : 400;
    for (let a = 0; a <= 40; a++) { const u = a / 40, ang = Math.PI + u * Math.PI, sp = u * 400; ui.px(Math.round(cx + Math.cos(ang) * 30), Math.round(cy + Math.sin(ang) * 30), 3, 3, sp > vmax ? '#ff5a4a' : '#7cf08a'); }
    const ua = Math.PI + clamp(v / 400, 0, 1) * Math.PI; for (let k = 0; k < 24; k++) ui.px(Math.round(cx + Math.cos(ua) * k), Math.round(cy + Math.sin(ua) * k), 2, 2, '#ffffff');
    ui.px(cx - 3, cy - 3, 6, 6, '#ffd23a');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 64, 220, 34, 'rgba(40, 20, 30, 0.84)', '#ff8a5a'); ui.text('STREET ' + G.level, 180, 70, '#ffd23a'); ui.text(L.name, 180, 84, '#ffffff'); }
    if (w.startT < 5 && G.level === 1 && G.mode === 'play') { ui.box(84, 104, 192, 30, 'rgba(40, 20, 30, 0.7)'); ui.text('DRAG RIGHT: FASTER', 180, 108, '#ffffff'); ui.text('DRAG LEFT: BRAKE', 180, 121, '#ffffff'); }
  }
  function clearPanel(G, w, ui) { const L = w.L; ui.box(50, 230, 260, 104, 'rgba(40, 20, 30, 0.86)', '#ff8a5a'); ui.text('STREET ' + G.level + ' SAFE', 180, 242, '#ffd23a'); ui.big(L.name, 180, 256, 20, '#fff4a8', '#ffb31a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 294, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 494, 300, 120, 'rgba(40, 20, 30, 0.86)', '#ff8a5a');
    if (G.won) { ui.big('SAFE BY', 180, 506, 22, '#fff4a8', '#ffb31a'); ui.big('THE RIVER!', 180, 532, 22, '#fff4a8', '#ffb31a'); } else { ui.big('THE WHEEL', 180, 506, 22, '#ffc0b4', '#ec5550'); ui.big('GOT AWAY', 180, 532, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 566, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 590, '#ffffff'); }

  // ---------- the intended player: a speed it wants at each point (humps, jumps, steps) and braking in time for the zone ----------
  const BRK = 230;      // the deceleration it plans on when braking (a little under what a full lean gives)
  function plan(L, x, v) {
    let vt = 400; const st = L.t.steps.find((p) => x < p[1] + 60 && x > p[0] - 420); if (st) vt = Math.min(vt, st[2] - 30 + Math.max(0, (st[0] - x) * 0.0));
    const zm = (L.zone[0] + L.zone[1]) / 2 + 10, d = zm - x; vt = Math.min(vt, d > 0 ? Math.sqrt(2 * BRK * d) : 0);
    let vmin = 0; ['hump', 'kick'].forEach((k) => { const m = L.t.marks[k]; if (m !== undefined && x < m && x > m - 520) vmin = Math.max(vmin, k === 'kick' ? 360 : 230); });
    if (st && x > st[0] - 420) vmin = 0; return { vt, vmin, onSteps: !!(st && x > st[0] - 60) };
  }
  function observe(G, w) { const wh = w.wh, L = w.L; HIST.push({ x: wh.x, v: wh.v }); if (HIST.length > 60) HIST.shift(); return { x: wh.x, y: wh.y, vy: wh.vy, v: wh.v, ground: wh.ground, lvl: G.level, plan: plan(L, wh.x, wh.v), stopped: w.ended, late: (n) => HIST[Math.max(0, HIST.length - 1 - n)], L }; }
  const HIST = [];
  function steer(lean) { return Math.abs(lean) < 0.08 ? { down: false } : { down: true, x: 180 + clamp(lean, -1, 1) * 60, y: 420 }; }
  let pressF = -9;
  const inZone = (o, x, v) => x > o.L.zone[0] + 15 && x < o.L.zone[1] - 15 && Math.abs(v) < 40;      // inside and slow: let go, the wheel settles by itself
  function intended(o, f) { if (o.stopped || inZone(o, o.x, o.v)) return hold({ down: false }, f); const p = o.plan; let lean = o.v < p.vmin ? 1 : (p.vt - o.v) / 40; if (o.v > p.vt + 2) lean = Math.min((p.vt - o.v) / 12, -0.4); if (p.onSteps && o.v > 30) lean = Math.min(lean, 0); return hold(steer(clamp(lean, -1, 1)), f); }
  // a press must start where the drag is measured from: hold the thumb down at 180 and slide it
  let held = false;
  function hold(inp, f) { if (f === 0) held = false; if (!inp.down) { held = false; return inp; } if (!held) { held = true; return { down: true, x: 180, y: 420 }; } return inp; }
  function person(delay, brk) { let hd = false; return (o, f) => { if (f === 0) { hd = false; HIST.length = 0; } const h = o.late(Math.round(delay * 60)) || { x: o.x, v: o.v }; if (o.stopped || inZone(o, h.x, h.v)) { hd = false; return { down: false }; } const p = plan(o.L, h.x + h.v * delay, h.v);
    const zm = (o.L.zone[0] + o.L.zone[1]) / 2, vt = Math.min(p.vt, Math.sqrt(Math.max(0, 2 * BRK * brk * (zm - h.x - h.v * delay)))); let lean = h.v < p.vmin ? 1 : (vt - h.v) / 40; if (h.v > vt + 2) lean = Math.min((vt - h.v) / 12, -0.4); if (p.onSteps && h.v > 30) lean = Math.min(lean, 0); lean = clamp(lean, -1, 1);
    if (Math.abs(lean) < 0.08) { hd = false; return { down: false }; } if (!hd) { hd = true; return { down: true, x: 180, y: 420 }; } return { down: true, x: 180 + lean * 60, y: 420 }; }; }

  window.Stage.run({
    slug: 'runaway-wheel', quickRetry: true, freshRuns: true, title: 'Runaway Wheel', world: { W: 4000, H: WH }, scales: [0.55, 0.85], night: false, lives: 3,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#ff8a5a', text: '#ffd23a', panel: 'rgba(40, 20, 30, 0.84)' },
    stars: (G, w) => 1 + (G.rt <= LV[G.level - 1].par ? 1 : 0) + (w.perfect ? 1 : 0),
    setup, level, update, idle, draw, far, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 16, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const wh = w.wh; return { x: wh.x + 70 + clamp(wh.v, 0, 400) * 0.3, y: wh.y - 70, k: 0.85 }; },
    establish: (G, w) => { const wh = w.wh; return G.mode === 'end' ? { x: wh.x + 30, y: wh.y + 70, k: 0.85 } : { x: wh ? wh.x + 150 : 300, y: wh ? wh.y - 230 : 300, k: 0.55 }; },
    hint: { type: 'swipe', x: 150, y: 420, x2: 230, y2: 420 },
    observe, intended, policies: { person25: person(0.25, 0.9), person40: person(0.4, 0.8), person60: person(0.6, 0.7) },
  });
})();
