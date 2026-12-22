// Frog Spell (Invented Worlds, rank #9, built seventh, 13 Dec 2026): a palace ball, and you are Madame Newt, the court magician. Tonight
// everyone in a green hat is to become a frog. Tap where to throw (or swipe): the spell flies, bounces off the walls up to three times,
// and turns the first dancer it touches into a frog. Hit a wrong hat, or the king, and that is a life. Look: games/frog-spell/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, X0 = 22, X1 = 338, Y0 = 102, Y1 = 540, LX = 180, LY = 560, SPEED = 330, GR = 12, BOUNCES = 3, GS = 1.4;

  // ---------- the five dances ----------
  const LV = [
    { name: 'THE FIRST WALTZ', par: 22, couples: 4, greens: [0, 3, 6], speed: 0.2, spin: 1.2, pillars: [], king: 'throne' },
    { name: 'THE QUICKSTEP', par: 26, couples: 5, greens: [1, 4, 6, 9], speed: 0.32, spin: 1.9, pillars: [], king: 'throne' },
    { name: 'THE PILLARS', par: 30, couples: 6, greens: [0, 3, 5, 8, 10], speed: 0.3, spin: 2.0, pillars: [[96, 250], [264, 250], [96, 420], [264, 420]], king: 'throne' },
    { name: 'THE KING DANCES', par: 32, couples: 6, greens: [1, 2, 5, 7, 8, 11], speed: 0.32, spin: 2.1, pillars: [], king: 'dance' },
    { name: 'THE GRAND BALL', par: 38, couples: 7, greens: [0, 3, 5, 6, 9, 12], speed: 0.34, spin: 2.3, pillars: [[180, 210], [100, 400], [260, 400]], king: 'throne', inner: true },
  ];
  const SPECIES = ['badger', 'fox', 'hare', 'hog'], HATS = ['#e8483a', '#4a7ae8', '#9a5ad8', '#f0c83a'], GREEN = '#4ade3a', GOWNS = ['#e8608a', '#6a8ae8', '#f0b84a', '#5ac8b0', '#c86ae0', '#f08a5a', '#8ae06a'];
  // where each dancer is at time t: couples go round the floor while they turn (an inner ring turns the other way in the grand ball)
  function dancers(L, t) {
    const out = [], n = L.couples;
    for (let i = 0; i < n; i++) { const inner = L.inner && i >= 4, m = inner ? n - 4 : Math.min(n, 4 + (L.inner ? 0 : n - 4)), k = inner ? i - 4 : i, nn = L.inner ? (inner ? n - 4 : 4) : n;
      const ph = k / nn * TAU + (inner ? 0.5 : 0) + (inner ? -1 : 1) * L.speed * t * (inner ? 1.3 : 1), rx = inner ? 56 : 106, ry = inner ? 80 : 150, cx = 180 + Math.cos(ph) * rx, cy = 328 + Math.sin(ph) * ry, a = L.spin * t + i * 1.7;
      for (let s = 0; s < 2; s++) { const sg = s ? 1 : -1; out.push({ id: i * 2 + s, x: cx + Math.cos(a) * 15 * sg, y: cy + Math.sin(a) * 10 * sg, cx, cy, a }); } }
    return out;
  }
  const kingAt = (L, t) => (L.king === 'dance' ? { x: 180 + Math.cos(-0.3 * t + 2) * 70, y: 330 + Math.sin(-0.3 * t + 2) * 100 } : { x: 180, y: 124 });

  // ---------- sounds ----------
  S.defineSfx('cast', [{ type: 'triangle', f0: 880, f1: 1760, at: 0, dur: 0.12, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.06, bp: 3000, q: 1 }]);
  S.defineSfx('ping', [{ type: 'triangle', f0: 2093, f1: 2093, at: 0, dur: 0.05, vol: 0.05 }]);
  S.defineSfx('ribbit', [{ type: 'square', f0: 420, f1: 320, at: 0, dur: 0.08, vol: 0.07 }, { type: 'square', f0: 460, f1: 340, at: 0.1, dur: 0.1, vol: 0.07 }, { type: 'triangle', f0: 1568, f1: 2093, at: 0, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('oops', [{ type: 'square', f0: 520, f1: 300, at: 0, dur: 0.18, vol: 0.07 }, { type: 'square', f0: 300, f1: 200, at: 0.18, dur: 0.2, vol: 0.07 }]);
  S.defineSfx('roar', [{ type: 'sawtooth', f0: 500, f1: 420, at: 0, dur: 0.3, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.4, vol: 0.14, bp: 900, q: 0.8 }, { type: 'square', f0: 460, f1: 340, at: 0.35, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('fizz', [{ type: 'noise', at: 0, dur: 0.25, vol: 0.08, bp: 3800, q: 1.4, att: 0.05 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, guests: [], spell: null, parts: [], cool: 0, startT: 0, kingFrog: false, demoOver: false, shots: 0 }; }
  function level(G, w, n) {
    if (w.lvN === n) G.score = w.score0; else { w.lvN = n; w.score0 = G.score; }
    w.streak = 0;
    const L = LV[n - 1]; w.L = L; G.goal = L.greens.length; G.limit = 45; w.spells = L.greens.length + 2; w.startT = 0; w.spell = null; w.parts = []; w.cool = 0.4; w.kingFrog = false; w.dt0 = w.t; w.shots = 0;
    w.guests = []; for (let i = 0; i < L.couples * 2; i++) w.guests.push({ id: i, sp: SPECIES[(i * 3 + n) % 4], hat: L.greens.includes(i) ? GREEN : HATS[(i * 5 + n) % 4], gown: GOWNS[(i * 3 + n) % GOWNS.length], frog: 0 });
    G.repaint();
  }
  const T = (w) => w.t - w.dt0;      // the dance's own clock
  function throwAt(G, w, ang) { if (w.spell || w.cool > 0 || w.spells <= 0) return; w.spells -= 1; w.spell = { x: LX, y: LY, vx: Math.cos(ang) * SPEED, vy: -Math.sin(ang) * SPEED, b: 0, trail: [] }; w.shots += 1; G.sfx('cast'); }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; w.startT += dt; if (!L) return; stepBits(G, w, dt); w.cool = Math.max(0, w.cool - dt);
    // aim: a tap throws towards where you tapped, a swipe throws along the swipe
    if (I.released && !w.spell && w.cool <= 0) { let dx = 0, dy = 0; if (I.swipe && I.swipe.len > 22) { dx = I.swipe.dx; dy = I.swipe.dy; } else { dx = I.x - LX; dy = I.y - LY; }
      if (dy < -6) throwAt(G, w, clamp(Math.atan2(-dy, dx), 0.22, Math.PI - 0.22)); }
    const sp = w.spell; if (!sp) return;
    const D = dancers(L, T(w)), K = kingAt(L, T(w));
    for (let k = 0; k < 3; k++) { sp.x += sp.vx * dt / 3; sp.y += sp.vy * dt / 3;
      if (sp.x < X0 + 4) { sp.x = X0 + 4; sp.vx = Math.abs(sp.vx); bounce(G, w); } if (sp.x > X1 - 4) { sp.x = X1 - 4; sp.vx = -Math.abs(sp.vx); bounce(G, w); } if (sp.y < Y0 + 4) { sp.y = Y0 + 4; sp.vy = Math.abs(sp.vy); bounce(G, w); }
      for (const [px, py] of L.pillars) { const dx = sp.x - px, dy = sp.y - py, d = Math.hypot(dx, dy); if (d < 18) { const nx = dx / d, ny = dy / d, vn = sp.vx * nx + sp.vy * ny; if (vn < 0) { sp.vx -= 2 * vn * nx; sp.vy -= 2 * vn * ny; bounce(G, w); } sp.x = px + nx * 18; sp.y = py + ny * 18; } }
      if (!w.spell) return;
      if (sp.y > LY + 10) { fizzle(G, w); return; }
      if (!w.kingFrog && Math.hypot(sp.x - K.x, sp.y - K.y) < 19) { hitKing(G, w); return; }
      for (const d of D) { const gq = w.guests[d.id]; if (gq.frog) continue; if (Math.hypot(sp.x - d.x, sp.y - d.y) < GR + 3) { hitGuest(G, w, gq, d); return; } } }
    sp.trail.push({ x: sp.x, y: sp.y }); if (sp.trail.length > 14) sp.trail.shift();
  }
  function bounce(G, w) { const sp = w.spell; sp.b += 1; G.sfx('ping'); for (let i = 0; i < 5; i++) w.parts.push({ x: sp.x, y: sp.y, vx: G.rnd(-50, 50), vy: G.rnd(-50, 50), life: 0.3, c: '#b8ff9a' }); if (sp.b > BOUNCES) fizzle(G, w); }
  function outOf(G, w) { if (w.spells > 0 || w.spell || G.got >= G.goal) return; if (G.mode === 'play') { G.hurt('NO SPELLS!'); if (G.mode === 'play') { const h = G.hurtLv, g0 = G.got; level(G, w, G.level); G.hurtLv = h; G.got = 0; } } else w.demoOver = true; }
  function fizzle(G, w) { const sp = w.spell; if (!sp) return; for (let i = 0; i < 8; i++) w.parts.push({ x: sp.x, y: sp.y, vx: G.rnd(-40, 40), vy: G.rnd(-40, 40), life: 0.4, c: '#8ae07a' }); w.spell = null; w.cool = 0.25; w.streak = 0; G.sfx('fizz'); outOf(G, w); }
  function poof(G, w, x, y) { for (let i = 0; i < 18; i++) { const a = G.rnd(0, TAU), v = G.rnd(30, 110); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, c: G.pick(['#9aff7a', '#e8ffd0', '#5ae05a']) }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; w.parts.push({ x: x + Math.cos(a) * 6, y: y - 8 + Math.sin(a) * 4, vx: Math.cos(a) * 22, vy: Math.sin(a) * 14 - 10, life: 0.7, c: i % 2 ? '#c8f4b8' : '#9ad88a', puff: 1 }); }
    w.parts.push({ x, y: y - 6, vx: 0, vy: 0, life: 0.3, c: '#e8ffd0', ring: 1 }); G.shake(2, 0.15); }
  function hitGuest(G, w, gq, d) { const play = G.mode === 'play'; w.spell = null; w.cool = 0.35; gq.frog = 1; poof(G, w, d.x, d.y); G.sfx('ribbit');
    if (gq.hat === GREEN) { w.kingMood = ['joy', 1.4]; w.streak = (w.streak || 0) + 1; if (play) { const k = Math.min(3, w.streak); G.add(50 + 50 * k, d.x, d.y - 16); G.callout(k === 1 ? 'RIBBIT!' : k === 2 ? 'DOUBLE!' : 'TRIPLE!', k === 1 ? 'green' : 'gold'); if (G.got + 1 >= G.goal && w.spells > 0) G.add(50 * w.spells); G.gain(1); } else if (w.guests.filter((q) => q.hat === GREEN && !q.frog).length === 0) w.demoOver = true; }
    else { G.sfx('oops'); gq.wrong = true; w.streak = 0; w.kingMood = ['angry', 1.6]; if (play) { G.score = Math.max(0, G.score - 50); G.rt += 3; G.callout('WRONG HAT!', 'red'); } outOf(G, w); } }      // a wrong frog croaks, costs a spell, time and points, and turns back
  function hitKing(G, w) { const K = kingAt(w.L, T(w)); w.spell = null; w.cool = 0.5; w.kingFrog = true; w.kingT = 0; poof(G, w, K.x, K.y); G.sfx('roar'); G.shake(5, 0.4); if (G.mode === 'play') G.hurt('THE KING!'); else w.demoOver = true; }
  function stepBits(G, w, dt) { if (w.kingMood) { w.kingMood[1] -= dt; if (w.kingMood[1] <= 0) w.kingMood = null; } for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); for (const gq of w.guests) if (gq.frog) { gq.frog += dt; if (gq.wrong && gq.frog > 4) { gq.frog = 0; gq.wrong = false; } } if (w.kingFrog) { w.kingT = (w.kingT || 0) + dt; if (w.kingT > 4) w.kingFrog = false; } }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; stepBits(G, w, dt); }

  // ---------- drawing ----------
  function guest(b, x, y, sp, hat, gown, k, id, t, frog, dir) {      // a dancer seen from the gallery: gown, head, ears, hat
    if (frog) { const hop = Math.abs(Math.sin(t * 6 + x)) * 4 * k; b.ell(x, y - 3 * k - hop, 7 * k, 5.5 * k, '#5ab83a', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); [-1, 1].forEach((sd) => b.ell(x + sd * 3 * k, y - 8 * k - hop, 2.4 * k, 2.4 * k, '#5ab83a', 4, id)); b.outline(id);
      [-1, 1].forEach((sd) => { b.ell(x + sd * 3 * k, y - 8.4 * k - hop, 1.4 * k, 1.4 * k, 'white', 5, id); b.put(x + sd * 3 * k, y - 8.4 * k - hop, 'ink', 1, id); }); b.rect(Math.round(x - 3 * k), Math.round(y - 14 * k - hop), Math.round(6 * k), Math.round(3.4 * k), hat, 4, id); b.rect(Math.round(x - 4.4 * k), Math.round(y - 11 * k - hop), Math.round(8.8 * k), Math.max(1, Math.round(1.2 * k)), hat, 3, id); return; }
    b.ell(x, y, 8 * k, 6 * k, gown, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.35 ? 4 : ny > 0.4 ? 2 : 3), id);
    const fur = { badger: '#b8b8c4', fox: '#e8843a', hare: '#c8a87a', hog: '#9a7a5a' }[sp], hx = x + dir * 1.2 * k, hy = y - 9 * k;
    if (sp === 'hare') [-1, 1].forEach((sd) => b.ell(hx + sd * 2.2 * k, hy - 8 * k, 1.6 * k, 5 * k, fur, 3, id));
    if (sp === 'fox') [-1, 1].forEach((sd) => b.poly([[hx + sd * 1.4 * k, hy - 3 * k], [hx + sd * 5 * k, hy - 8 * k], [hx + sd * 5 * k, hy - 2 * k]], fur, 3, id));
    if (sp === 'hog') for (let j = -2; j <= 2; j++) b.poly([[hx + j * 2 * k, hy - 3 * k], [hx + j * 2.6 * k, hy - 8 * k], [hx + (j + 0.8) * 2 * k, hy - 3 * k]], '#6a4a3a', 2, id);
    b.ell(hx, hy, 5 * k, 4.6 * k, fur, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3), id);
    if (sp === 'badger') { b.ell(hx, hy, 1.4 * k, 4.4 * k, 'white', 5, id); [-1, 1].forEach((sd) => b.ell(hx + sd * 2.6 * k, hy, 1.2 * k, 3.6 * k, '#2a2a34', 1, id)); }
    if (sp === 'fox') b.ell(hx + dir * 1.6 * k, hy + 1.8 * k, 2.4 * k, 1.6 * k, '#fff0e0', 5, id);
    b.rect(Math.round(hx - 4.4 * k), Math.round(hy - 6 * k), Math.round(8.8 * k), Math.max(1, Math.round(1.6 * k)), hat, 3, id); b.rect(Math.round(hx - 3 * k), Math.round(hy - 10.4 * k), Math.round(6 * k), Math.round(4.6 * k), hat, (px) => (px > hx + k ? 4 : 3), id);
    if (hat === GREEN) { b.rect(Math.round(hx - 3 * k), Math.round(hy - 13.4 * k), Math.round(6 * k), Math.round(3.4 * k), hat, (px) => (px > hx + k ? 4 : 3), id); b.rect(Math.round(hx - 3 * k), Math.round(hy - 7.6 * k), Math.round(6 * k), Math.max(1, Math.round(k)), '#e8ffd0', 5, id); }
    b.outline(id); [-1, 1].forEach((sd) => b.put(hx + sd * 1.8 * k + dir * 0.6 * k, hy - 0.6 * k, 'ink', 1, id));
  }
  function king(b, x, y, k, id, t, frog, mood) {
    if (frog) { guest(b, x, y, 'hare', '#ffd23a', '#e8b830', k * 1.5, id, t, true, 1); return; }
    b.ell(x, y, 12 * k, 9 * k, '#c83a4a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.35 ? 4 : 3), id); b.ell(x, y - 13 * k, 10 * k, 9.4 * k, '#a8582a', (px, py, nx, ny) => ((Math.floor(Math.atan2(ny, nx) * 4) % 2) ? 3 : 2), id);
    b.ell(x, y - 12 * k, 6 * k, 5.6 * k, '#e8b060', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3), id); b.ell(x, y - 9.6 * k, 2.4 * k, 1.6 * k, '#f4d8b0', 4, id);
    b.poly([[x - 6 * k, y - 19 * k], [x - 6 * k, y - 25 * k], [x - 3 * k, y - 22 * k], [x, y - 26 * k], [x + 3 * k, y - 22 * k], [x + 6 * k, y - 25 * k], [x + 6 * k, y - 19 * k]], '#ffd23a', 4, id); b.outline(id);
    B.eyes(b, x, y - 13 * k, 1.5 * k, 5 * k, mood || 'focus', { iris: '#3a2a1a', look: [0, 0.6], skin: '#e8b060', skinSh: 3, id }); if (mood === 'joy') B.mouth(b, x, y - 9 * k, 4 * k, 'open', { id }); else if (mood === 'angry') B.mouth(b, x, y - 9 * k, 4 * k, 'frown', { id });
  }
  function paint(G, w, b, g, s) {
    const L = w.L; if (!L) return;
    // the hall: wine-red walls with gold trim, the marble floor, the gallery rail at the foot
    g.rect(0, 0, W, H, '#5a1a2a', (px, py) => ((Math.floor(px / 30) % 2) && py < 96 ? 2 : 1), 0);
    for (let x = 30; x < W; x += 60) { g.rect(x, 14, 22, 70, '#7a2a3a', 2, 0); g.rect(x, 14, 22, 3, '#e8b830', 4, 0); }
    g.rect(X0 - 6, Y0 - 6, X1 - X0 + 12, Y1 - Y0 + 12, '#e8b830', (px, py) => (py < Y0 - 3 || px < X0 - 3 ? 5 : 3), 0);
    g.rect(X0, Y0, X1 - X0, Y1 - Y0, '#e8d0c0', (px, py) => { const i = Math.floor((px - X0) / 24), j = Math.floor((py - Y0) / 24); return (i + j) % 2 ? 4 : (HD.hash(px * 0.37 + py * 1.3, 2) > 0.92 ? 2 : 3); }, 0);
    g.ell(180, 328, 70, 70, '#c8a0a0', (px, py, nx, ny) => { const r = Math.hypot(nx, ny); return Math.abs(r - 0.9) < 0.05 || Math.abs(r - 0.6) < 0.04 ? 5 : -9; }, 0);
    // the throne and its dais, the band in the corners
    g.rect(140, Y0 - 2, 80, 26, '#7a2a3a', 2, 0); g.rect(150, Y0 - 20, 60, 30, '#c83a4a', (px) => (px > 196 ? 4 : 3), 1); g.rect(146, Y0 - 24, 68, 6, '#e8b830', 4, 1); b.outline(1);
    [[44, 124], [316, 124]].forEach(([x, y], j) => { g.ell(x, y, 10, 8, j ? '#4a6ab8' : '#6a8a4a', 3, 2 + j); g.ell(x, y - 9, 6, 5.6, j ? '#b8b8c4' : '#9a7a5a', 3, 2 + j); b.outline(2 + j); });
    g.rect(0, Y1 + 6, W, H - Y1 - 6, '#3a1420', 1, 0); g.rect(0, Y1 + 6, W, 6, '#e8b830', (px, py) => (py < Y1 + 8 ? 5 : 3), 0); for (let x = 6; x < W; x += 16) g.rect(x, Y1 + 12, 5, 24, '#c89a30', (px) => (px % 5 > 2 ? 4 : 3), 0);
    for (const [px, py] of L.pillars) { g.ell(px, py + 4, 16, 10, '#3a1420', 1, 0); g.ell(px, py, 14, 14, '#f0e8e0', (px2, py2, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : nx < -0.4 ? 3 : 4), 4); g.ell(px, py, 9, 9, '#e8b830', (px2, py2, nx, ny) => (Math.hypot(nx, ny) > 0.8 ? 4 : -9), 4); b.outline(4); }
  }
  const HOUR = HD.hourKeys(0.2, 'night');
  function draw(G, w, g, NB) {
    const L = w.L; if (!L) return; const k = g.K, t = w.t, tt = T(w); G.mood.night = 1; G.mood.hour = HOUR;
    // chandeliers: warm pools of light on the floor
    [[96, 210], [264, 210], [96, 440], [264, 440], [180, 328]].forEach(([x, y], i) => { NB.light(x, y, 60, 2.5); NB.ell(x, y, 5, 4, '#fff0b0', 5, 0, 1); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + t * 0.3; NB.put(x + Math.cos(a) * 9, y + Math.sin(a) * 6, '#ffe070', 5, 0, 1); } });
    NB.light(LX, LY + 30, 60, 1.4);
    // the dancers, back to front, and the king
    const D = dancers(L, tt), K = kingAt(L, tt), list = D.map((d) => ({ y: d.y, f: () => { const gq = w.guests[d.id], id = G.id(); if (gq.hat === GREEN && !(gq.frog > 0) && !gq.wrong) { const ks = k * GS, on = Math.sin(t * 6 + d.id) > -0.3; NB.ell(d.x, d.y + 4 * ks, 11 * ks, 4.4 * ks, GREEN, (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.74 ? (on ? 5 : 4) : -9), 0, 1); }
      guest(NB, d.x, d.y, gq.sp, gq.hat, gq.gown, k * GS, id, t, gq.frog > 0, Math.cos(d.a) > 0 ? 1 : -1); } }));
    list.push({ y: K.y, f: () => king(NB, K.x, K.y, k * 1.5, G.id(), t, w.kingFrog, w.kingMood && w.kingMood[0]) }); list.sort((a, b) => a.y - b.y).forEach((q) => q.f());
    // the spell: a green star with a sparkling trail, lighting what it passes
    const sp = w.spell; if (sp) { sp.trail.forEach((q, i) => NB.rect(Math.round(q.x - 1), Math.round(q.y - 1), 2, 2, i % 2 ? '#d8ffc0' : '#7ae05a', 5, 0, 1)); NB.ell(sp.x, sp.y, 5, 5, '#9aff7a', (px, py, nx, ny) => (Math.hypot(nx, ny) < 0.5 ? 5 : 4), 0, 1); NB.light(sp.x, sp.y, 50, 2); }
    for (const p of w.parts) { if (p.puff) { const r = 3 + (0.7 - p.life) * 12; NB.ell(p.x, p.y, r, r * 0.85, p.c, p.life > 0.3 ? 4 : 3, 0); continue; } if (p.ring) { const r = 6 + (0.3 - p.life) * 80; NB.ell(p.x, p.y, r, r * 0.6, p.c, (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.84 ? 5 : -9), 0, 1); continue; } NB.rect(Math.round(p.x), Math.round(p.y), 2, 2, p.c, 5, 0, 1); }
    // Madame Newt at the gallery rail, with her wand
    { const x = LX, y = LY + 52, id = G.id(), aim = sp ? Math.atan2(sp.vy, sp.vx) : -Math.PI / 2 + Math.sin(t) * 0.3;
      NB.ell(x, y, 30, 22, '#3a2a6a', (px, py) => ((Math.floor(px / 5) + Math.floor(py / 5)) % 7 === 0 ? 5 : 3), id); NB.ell(x, y - 26, 15, 13, '#f08a3a', (px, py, nx, ny) => (HD.hash(Math.floor(px / 3) * 7 + Math.floor(py / 3), 3) > 0.85 ? 2 : nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3), id);
      NB.poly([[x - 20, y - 34], [x + 20, y - 34], [x + 4, y - 66], [x + 12, y - 60]], '#3a2a6a', 3, id); NB.ell(x, y - 35, 24, 5, '#3a2a6a', 2, id); NB.rect(x - 3, y - 54, 4, 4, '#ffd23a', 5, id, 1); NB.outline(id);
      B.eyes(NB, x, y - 28, 4, 13, sp ? 'focus' : 'happy', { iris: '#2a1a1a', look: [Math.cos(aim) * 0.8, -0.6], skin: '#f08a3a', skinSh: 3, id }); B.mouth(NB, x, y - 18, 8, 'smile', { id });
      const hx = x + 18, hy = y - 12; NB.line(hx, hy, hx + Math.cos(aim) * 24, hy + Math.sin(aim) * 24, '#5a3a2a', 2, 2, id); NB.ell(hx + Math.cos(aim) * 26, hy + Math.sin(aim) * 26, 3, 3, '#ffe86a', 5, 0, 1); }
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: five dance cards ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 392]);
  function title(G, w, NB) {
    NB.rect(40, 150, 280, 108, '#2a0a14', 1, 0); HD.big(NB, 'FROG', 180, 156, 56, '#5ae03a'); HD.big(NB, 'SPELL', 180, 206, 44, '#ffd23a');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#a8a0b0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 4 : 3), id); NB.rect(x - 20, y - 26, 40, 2, '#e8b830', 4, id); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 16, 3, open ? '#5a1a2a' : '#7a7488', 1); NB.rect(x - 8, y + 4, 16, 3, open ? GREEN : '#7a7488', 4, 0); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 14, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface ----------
  function hud(G, w, ui) {
    ui.box(0, 0, W, 22, 'rgba(30, 8, 16, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives; ui.px(10 + i * 14, 5, 2, 13, on ? '#c8a060' : '#3a2a30'); ui.px(8 + i * 14, 4, 6, 3, on ? '#ffe86a' : '#3a2a30'); }
    for (let i = 0; i < w.spells; i++) ui.px(140 + (i % 8) * 8 - Math.min(8, w.spells) * 4 + 40, 610 + Math.floor(i / 8) * 8, 5, 5, '#9aff7a');
    for (let i = 0; i < G.goal; i++) { const on = i < G.got, x = 200 + i * 14; ui.px(x, 8, 10, 3, on ? '#3a5a3a' : GREEN); ui.px(x + 2, 4, 6, 5, on ? '#3a5a3a' : GREEN); }
    ui.text(String(Math.max(0, Math.ceil(G.limit - G.rt))), 352, 8, G.limit - G.rt < 10 ? '#ff6a5a' : '#ffe8c0', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 230, 220, 36, 'rgba(30, 8, 16, 0.86)', '#e8b830'); ui.text('DANCE ' + G.level, 180, 237, '#ffd23a'); ui.text(w.L.name, 180, 251, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 9) { ui.box(50, 270, 260, 30, 'rgba(30, 8, 16, 0.72)'); ui.text('TAP WHERE TO THROW THE SPELL', 180, 274, '#ffffff'); ui.text('ONLY THE GREEN HATS. NOT THE KING!', 180, 287, '#7cf08a'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 104, 'rgba(30, 8, 16, 0.88)', '#e8b830'); ui.text('DANCE ' + G.level + ' DONE', 180, 242, '#ffd23a'); ui.big(w.L.name, 180, 256, 16, '#d8ffc0', '#4ade3a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 470, 300, 124, 'rgba(30, 8, 16, 0.9)', '#e8b830');
    if (G.won) { ui.big('A BALL', 180, 482, 22, '#d8ffc0', '#4ade3a'); ui.big('OF FROGS!', 180, 508, 22, '#fff4a8', '#ffb31a'); } else { ui.big('BANISHED', 180, 482, 22, '#ffc0b4', '#ec5550'); ui.big('FROM COURT', 180, 508, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 544, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 568, '#ffffff'); }

  // ---------- the planner: for every angle, the spell's flight with its bounces against the dance as it will be; take a throw whose first touch is a green hat ----------
  function flight(o, ang, t0) {
    const L = o.L; let x = LX, y = LY, vx = Math.cos(ang) * SPEED, vy = -Math.sin(ang) * SPEED, b = 0; const dt = 1 / 60;
    for (let f = 0; f < 300; f++) { const t = t0 + f * dt; const D = dancers(L, t), K = kingAt(L, t);
      for (let s = 0; s < 3; s++) { x += vx * dt / 3; y += vy * dt / 3;
        if (x < X0 + 4) { x = X0 + 4; vx = Math.abs(vx); b++; } if (x > X1 - 4) { x = X1 - 4; vx = -Math.abs(vx); b++; } if (y < Y0 + 4) { y = Y0 + 4; vy = Math.abs(vy); b++; }
        for (const [px, py] of L.pillars) { const dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d < 18) { const nx = dx / d, ny = dy / d, vn = vx * nx + vy * ny; if (vn < 0) { vx -= 2 * vn * nx; vy -= 2 * vn * ny; b++; } x = px + nx * 18; y = py + ny * 18; } }
        if (b > BOUNCES || y > LY + 10) return { what: 'none' };
        if (!o.kingFrog && Math.hypot(x - K.x, y - K.y) < 21) return { what: 'king' };
        for (const d of D) { if (o.frogs[d.id]) continue; if (Math.hypot(x - d.x, y - d.y) < GR + 5) return { what: o.green[d.id] ? 'green' : 'wrong', b, t: f * dt }; } } }
    return { what: 'none' };
  }
  // the planner takes the quickest throw that still lands on a green hat when it goes a hair to either side (a throw on a knife's edge is no plan)
  function choose(o, t0, err) { const R = []; for (let a = 0.24; a < Math.PI - 0.24; a += 0.012) R.push([a, flight(o, a + err, t0)]);
    let best = null, any = null; for (let i = 0; i < R.length; i++) { const [a, r] = R[i]; if (r.what !== 'green') continue; const v = -r.b * 0.5 - r.t; if (!any || v > any.v) any = { a, v };
      if (i > 0 && i < R.length - 1 && R[i - 1][1].what === 'green' && R[i + 1][1].what === 'green' && (!best || v > best.v)) best = { a, v }; }
    return best || any; }
  function observe(G, w) { if (!w.L) return {}; return { L: w.L, t: T(w), ready: !w.spell && w.cool <= 0, frogs: w.guests.map((q) => q.frog > 0), green: w.guests.map((q) => q.hat === GREEN), kingFrog: w.kingFrog, seed: S.seed || 1 }; }
  function tapToward(a) { return { down: true, x: LX + Math.cos(a) * 180, y: LY - Math.sin(a) * 180 }; }
  const M0 = { step: 0, a: 0, wait: 0 };
  function intended(o, f) { if (!o.L) return { down: false }; if (M0.step === 1) { M0.step = 0; return { down: false, x: LX + Math.cos(M0.a) * 180, y: LY - Math.sin(M0.a) * 180 }; }
    if (!o.ready || M0.wait-- > 0) return { down: false }; const c = choose(o, o.t + 1 / 60, 0); if (!c) { M0.wait = 6; return { down: false }; } M0.step = 1; M0.a = c.a; return tapToward(c.a); }
  // a person: plans for the moment the throw will go, misjudges the dance's turning a little, and aims a little off
  function person(delay, err) { const me = { step: 0, a: 0, at: -1, wait: 0 }; return (o, f) => { if (!o.L) return { down: false };
    if (me.step === 1) { me.step = 0; return { down: false, x: LX + Math.cos(me.a) * 180, y: LY - Math.sin(me.a) * 180 }; }
    if (me.at === f) { me.at = -1; me.step = 1; return tapToward(me.a + Math.sin(f * 0.37 + o.seed * 4.1) * err); } if (me.at > f || !o.ready || me.wait-- > 0) return { down: false };
    const c = choose(o, o.t + delay + Math.sin(f * 0.29 + o.seed * 2.7) * delay * 0.6, 0); if (!c) { me.wait = 8; return { down: false }; } me.a = c.a; me.at = f + Math.round(delay * 60); return { down: false }; }; }

  window.Stage.run({
    slug: 'frog-spell', quickRetry: true, freshRuns: true, title: 'Frog Spell', world: { W, H }, scales: [1], night: true, lives: 3, vig: true,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#e8b830', text: '#ffd23a', panel: 'rgba(30, 8, 16, 0.86)' }, timeMsg: 'LAST DANCE!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 30, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'tap', x: 180, y: 300 },
    observe, intended, policies: { person25: person(0.25, 0.05), person40: person(0.4, 0.075), person60: person(0.6, 0.1) },
  });
})();
