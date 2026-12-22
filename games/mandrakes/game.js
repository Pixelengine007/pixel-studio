// Mandrakes (Invented Worlds, rank #66, built eleventh, 22 Dec 2026): a night garden, three beds of sleeping mandrakes, and you are
// the mole who pulls them for the apothecary. Press on a bed and drag up to pull. A mandrake in deep sleep may be pulled fast, one in
// light sleep only slowly, one that is awake not at all. Pull too hard and it screams, and the village wakes. So you work three beds:
// pull the deep sleeper, ease off when it stirs, move to the next. Card and look: games/mandrakes/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, BEDS = [70, 180, 290], GY = 452, FAST = 120, SLOW = 36, LEN = 300, OLD = 460;

  // ---------- the five nights: each adds one thing ----------
  const LV = [
    { name: 'SOUND ASLEEP', par: 20, goal: 5, limit: 32, deep: [2.6, 4.2], light: [0.9, 1.5], wake: 0.25, tell: 0.5 },
    { name: 'LIGHT SLEEPERS', par: 26, goal: 6, limit: 34, deep: [1.6, 3.0], light: [1.0, 1.8], wake: 0.35, tell: 0.42 },
    { name: 'THE OWL', par: 34, goal: 7, limit: 44, deep: [1.4, 2.6], light: [1.0, 1.8], wake: 0.4, tell: 0.36, owl: true },
    { name: 'OLD ROOTS', par: 36, goal: 7, limit: 44, deep: [1.3, 2.4], light: [1.0, 1.8], wake: 0.45, tell: 0.26, old: 0.4 },
    { name: 'FULL MOON', par: 54, goal: 8, limit: 70, deep: [1.2, 2.2], light: [1.0, 1.8], wake: 0.45, tell: 0.24, owl: true, old: 0.4, moon: true },
  ];
  // how fast a mandrake may be pulled right now
  const vmax = (w, m) => (m.ph === 'awake' ? 0 : m.ph === 'deep' && w.lightAll <= 0 ? FAST : SLOW);
  const telling = (w, m) => (m.ph === 'deep' && m.t < w.L.tell) || (m.ph === 'light' && m.wake && m.t < 0.3);

  // ---------- sounds (all above 300 Hz, for a phone speaker) ----------
  S.defineSfx('tug', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.035, bp: 1800, q: 1.2 }]);
  S.defineSfx('grumble', [{ type: 'square', f0: 380, f1: 330, at: 0, dur: 0.16, vol: 0.06 }, { type: 'square', f0: 360, f1: 420, at: 0.16, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('scream', [{ type: 'sawtooth', f0: 900, f1: 1700, at: 0, dur: 0.12, vol: 0.09 }, { type: 'sawtooth', f0: 1700, f1: 1250, at: 0.12, dur: 0.5, vol: 0.1 }, { type: 'square', f0: 1320, f1: 1180, at: 0.1, dur: 0.5, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.5, vol: 0.07, bp: 2600, q: 0.8 }]);
  S.defineSfx('pop', [{ type: 'triangle', f0: 520, f1: 1040, at: 0, dur: 0.09, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.07, bp: 1200, q: 1 }, { type: 'triangle', f0: 1568, f1: 1568, at: 0.1, dur: 0.1, vol: 0.05 }]);
  S.defineSfx('hoot', [{ type: 'triangle', f0: 620, f1: 560, at: 0, dur: 0.22, vol: 0.08 }, { type: 'triangle', f0: 560, f1: 500, at: 0.3, dur: 0.3, vol: 0.08 }]);
  S.defineSfx('snore', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.02, bp: 600, q: 1.5, att: 0.15 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, beds: [null, null, null], regrow: [0, 0, 0], grip: -1, py: 0, v: 0, combo: 0, lightAll: 0, owl: null, moon: null, parts: [], startT: 0, lit: 0, fed: 0, demoOver: false, joy: 0, tugT: 0 }; }
  function sprout(G, w, i) { const L = w.L, old = !!L.old && G.rnd(0, 1) < L.old; w.beds[i] = { ph: 'deep', t: G.rnd(L.deep[0], L.deep[1]), wake: false, p: 0, stir: 0, old, len: old ? OLD : LEN, grum: false, zone: 0, dist: 0, born: 0.5, out: 0, scr: 0, look: G.rnd(0, TAU) }; }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; G.goal = L.goal; G.limit = L.limit; w.grip = -1; w.v = 0; w.combo = 0; w.lightAll = 0; w.parts = []; w.startT = 0; w.lit = 0; w.fed = 0; w.demoOver = false;
    w.owl = L.owl ? { t: G.rnd(5, 8) } : null; w.moon = L.moon ? { t: G.rnd(6, 9), on: 0 } : null; for (let i = 0; i < 3; i++) { sprout(G, w, i); w.beds[i].born = 0; w.beds[i].t += i * 0.7; w.regrow[i] = 0; } G.repaint(); }
  function puff(G, w, x, y, c, n) { for (let i = 0; i < (n || 8); i++) { const a = G.rnd(0, TAU), v = G.rnd(20, 90); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: G.rnd(0.3, 0.6), c }); } }
  // the sleep of a mandrake: deep, then light, then deep again; now and then it wakes for a moment out of light sleep
  function turn(G, w, m) { const L = w.L; if (m.ph === 'deep') { m.ph = 'light'; m.t = G.rnd(L.light[0], L.light[1]); m.wake = G.rnd(0, 1) < L.wake * (m.old ? 1.4 : 1); } else if (m.ph === 'light' && m.wake) { m.ph = 'awake'; m.t = G.rnd(1.0, 1.8); m.wake = false; } else if (m.ph === 'light') { m.ph = 'deep'; m.t = G.rnd(L.deep[0], L.deep[1]); } else { m.ph = 'light'; m.t = 0.6; m.wake = false; } }
  function endPay(G, w) { const sp = Math.max(0, Math.round((w.L.par * 2 - G.rt) * 10)); G.add(sp); if (sp) G.float('BEFORE DAWN +' + sp, 180, 262, 'cream'); if (G.hurtLv === 0) { G.add(100); G.float('NOBODY WOKE +100', 180, 240, 'gold'); } }
  function scream(G, w, m, i) { m.stir = 0; m.p *= 0.5; m.ph = 'awake'; m.t = 1.6; m.wake = false; m.scr = 0.9; w.combo = 0; w.grip = -1; w.v = 0; w.lit = 2.4; w.lightAll = Math.max(w.lightAll, 1); G.shake(5, 0.4); G.sfx('scream'); puff(G, w, BEDS[i], GY - 60, '#ffffff', 14); if (G.mode === 'play') G.hurt('IT SCREAMED!'); }
  function pop(G, w, m, i) { const play = G.mode === 'play'; m.out = 0.9; m.p = 1; w.grip = -1; w.v = 0; w.fed += 1; w.joy = 0.7; const share = m.zone / Math.max(1, m.dist), pts = (m.old ? 200 : 100) + Math.round(200 * share) + (m.grum ? 0 : 50); w.last = share; G.sfx('pop'); puff(G, w, BEDS[i], GY, '#8a6a4a', 12);
    if (play) { G.add(pts, BEDS[i], GY - 110); G.callout(share >= 0.85 && !m.grum ? 'PERFECT PULL!' : share >= 0.55 ? 'SMOOTH!' : 'OUT!', share >= 0.85 && !m.grum ? 'gold' : 'green'); if (G.got + 1 >= G.goal) endPay(G, w); G.gain(1); } else if (w.fed >= w.L.goal) w.demoOver = true; }
  function stepBits(G, w, dt) { for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); w.lit = Math.max(0, w.lit - dt); w.joy = Math.max(0, w.joy - dt); for (const m of w.beds) if (m) { m.scr = Math.max(0, m.scr - dt); m.born = Math.max(0, m.born - dt); } }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; w.startT += dt; if (!L) return; stepBits(G, w, dt); const play = G.mode === 'play';
    // what lightens everyone's sleep: the owl's hoot, the moon coming out
    w.lightAll = Math.max(0, w.lightAll - dt);
    if (w.owl) { w.owl.t -= dt; if (w.owl.t <= 0) { w.owl.t = G.rnd(6, 9); w.lightAll = Math.max(w.lightAll, 1.4); G.sfx('hoot'); } }
    if (w.moon) { if (w.moon.on > 0) { w.moon.on -= dt; w.lightAll = Math.max(w.lightAll, 0.05); } else { w.moon.t -= dt; if (w.moon.t <= 0) { w.moon.t = G.rnd(8, 11); w.moon.on = 2.6; } } }
    // the beds: sleep turns, popped ones leave, new ones sprout
    for (let i = 0; i < 3; i++) { const m = w.beds[i]; if (!m) { if ((w.regrow[i] -= dt) <= 0) sprout(G, w, i); continue; } if (m.out > 0) { m.out -= dt; if (m.out <= 0) { w.beds[i] = null; w.regrow[i] = 0.9; } continue; } m.t -= dt; if (m.t <= 0) turn(G, w, m); m.stir = Math.max(0, m.stir - 0.35 * dt); }
    // the thumb: press on a bed, drag up to pull (down again and up again is fine), let go to leave it
    if (I.pressed) { w.grip = -1; if (I.y > 300) { let bd = 64; BEDS.forEach((bx, i) => { const m = w.beds[i], d = Math.abs(I.x - bx); if (m && !(m.out > 0) && !(m.born > 0) && d < bd) { bd = d; w.grip = i; } }); } w.py = I.y; w.v = 0; }
    if (I.released) { w.grip = -1; w.v = 0; }
    if (I.down && w.grip >= 0) { const i = w.grip, m = w.beds[i]; if (!m || m.out > 0) { w.grip = -1; return; } const v = Math.min(300, Math.max(0, w.py - I.y) / dt); w.py = I.y; w.v += (v - w.v) * 0.5; const vm = vmax(w, m);
      if (w.v > 3) { const d = w.v * dt; m.dist += d; if (vm > 0 && w.v <= vm && w.v >= 0.8 * vm) m.zone += d; m.p += w.v * dt / m.len; if (vm <= 0) m.stir += 2.6 * dt; else if (w.v > vm) m.stir += Math.min(1.6, w.v / vm - 1) * 1.3 * dt; w.tugT -= dt; if (w.tugT <= 0) { w.tugT = 0.16; G.sfx('tug'); } }
      if (m.stir > 0.5 && !m.grum) { m.grum = true; G.sfx('grumble'); if (play) G.float('MM?', BEDS[i], GY - 96, 'red'); }
      if (m.stir >= 1) scream(G, w, m, i); else if (m.p >= 1) pop(G, w, m, i); }
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; stepBits(G, w, dt); }

  // ---------- drawing ----------
  const VIL = [[40, 150, 30], [84, 138, 26], [128, 146, 34], [178, 132, 28], [222, 142, 32], [270, 136, 26], [312, 148, 30]];
  // the night garden: sky, the village asleep on its hill, the garden wall, soil, three wooden beds, the basket, the lantern
  function paint(G, w, b, g, s) { if (!w.L) return;
    [[0, '#0e1430'], [90, '#141c3c'], [190, '#1a2646']].forEach(([y, c], i, a) => g.rect(0, y, W, (i < 2 ? a[i + 1][0] : 300) - y, c, 3, 0));
    for (let i = 0; i < 46; i++) g.rect(Math.floor(HD.hash(i * 3.3, 4) * W), Math.floor(HD.hash(i * 7.1, 6) * 120), 1, 1, '#c8d0ff', i % 3 ? 3 : 5, 0, 1);
    g.ell(180, 300, 260, 130, '#18223a', 2, 0);
    VIL.forEach(([x, y, wd], i) => { g.rect(x - wd / 2, y, wd, 60, '#232c48', (px) => (px < x ? 3 : 2), 30 + i); g.poly([[x - wd / 2 - 3, y], [x, y - 16 - (i % 2) * 5], [x + wd / 2 + 3, y]], '#1a2038', 2, 30 + i); b.outline(30 + i); });
    g.rect(0, 286, W, 40, '#4a4a5e', (px, py) => (py < 290 ? 5 : ((Math.floor(px / 22) + Math.floor((py - 286) / 12)) % 2 ? 3 : 4)), 0); g.rect(0, 324, W, 3, '#2a2a3a', 1, 0);
    g.rect(0, 327, W, H - 327, '#3a2c24', (px, py) => (HD.hash(px * 0.31 + py * 1.7, 2) > 0.94 ? 4 : py > 520 ? 2 : 3), 0);
    g.ell(40, 470, 120, 56, '#5a4630', (px, py, nx, ny) => (Math.hypot(nx, ny) < 0.55 ? 4 : 3), 0);      // the lantern's pool of light on the soil
    { const x = 22; g.rect(x - 2, 392, 4, 78, '#2a2018', 2, 1); g.rect(x - 8, 372, 16, 22, '#3a2c1c', 2, 1); b.outline(1); g.rect(x - 5, 376, 10, 14, '#ffd86a', (px, py) => (py > 384 ? 4 : 5), 0, 1); }
    BEDS.forEach((x, i) => { g.rect(x - 44, GY - 8, 88, 44, '#6a4a2c', (px, py) => (py < GY - 4 ? 5 : (px - x + 44) % 22 < 2 ? 2 : 3), 2 + i); b.outline(2 + i); g.ell(x, GY - 6, 40, 9, '#3a281c', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), 0); });
    { const x = 322, y = 560; g.ell(x, y + 22, 34, 9, '#241a14', 1, 0); g.rect(x - 28, y - 10, 56, 34, '#b88a4a', (px, py) => ((Math.floor(px / 5) + Math.floor(py / 5)) % 2 ? 3 : 4), 8); g.ell(x, y - 10, 28, 8, '#7a5628', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.74 ? 4 : 1), 8); b.outline(8); }
  }
  const HOUR = HD.hourKeys(0.2, 'night');
  // a mandrake: a root with a face under a tuft of leaves; only what is out of the soil shows
  function root(NB, G, w, m, x, t, grip) { const k = m.old ? 1.25 : 1, h = (26 + m.p * 84) * k, lift = m.out > 0 ? (0.9 - m.out) * 140 : 0, top = GY - h - lift, id = G.id(), scr = m.scr > 0, tel = telling(w, m), wob = grip && w.v > 3 ? Math.sin(t * 40) * 1 : 0, c = m.old ? '#b89a78' : '#d8b078';
    NB.poly([[x - 15 * k + wob, top + 10], [x + 15 * k + wob, top + 10], [x + 12 * k, top + h * 0.7], [x + 3 * k, top + h + 6], [x - 3 * k, top + h + 6], [x - 12 * k, top + h * 0.7]], c, 3, id); NB.ell(x + wob, top + 12, 16 * k, 13 * k, c, (px, py, nx, ny) => (nx * 0.4 - ny * 0.5 > 0.35 ? 4 : 3), id);
    if (m.p > 0.45) [-1, 1].forEach((sd) => NB.line(x + sd * 12 * k, top + 30 * k, x + sd * 22 * k, top + (scr ? 18 : 40) * k, c, 3, 4, id));      // its little arms come out later
    NB.outline(id); for (let j = -2; j <= 2; j++) { const lid = G.id(); NB.poly([[x + j * 4 + wob, top + 2], [x + j * 11 + wob + Math.sin(t * 2 + j) * 1.5, top - 20 - (2 - Math.abs(j)) * 5], [x + j * 4 + 5 + wob, top + 3]], '#5ab84a', j % 2 ? 3 : 4, lid); NB.outline(lid); }
    if (m.old) NB.poly([[x - 7, top + 22], [x + 7, top + 22], [x, top + 42]], '#e8e4dc', 4, 0);      // an old root has a beard
    const ey = top + 11, mood = scr ? 'fear' : m.ph === 'awake' ? 'angry' : m.stir > 0.5 ? 'worry' : null;
    if (mood) B.eyes(NB, x + wob, ey, 3.6 * k, 13 * k, mood, { iris: '#3a2a1a', look: [Math.sin(t * 3 + m.look) * 0.8, 0], skin: c, skinSh: 3, id }); else B.eyes(NB, x + wob, ey, 3.6 * k, 13 * k, 'calm', { blink: !(tel && Math.floor(t * 9) % 2), skin: c, skinSh: 3, id });
    if (scr) { NB.ell(x, ey + 10 * k, 6 * k, 7 * k, '#3a0a1c', 1, 0); for (let j = 0; j < 3; j++) { const rr = 24 + ((t * 90 + j * 22) % 66); NB.ell(x, top + 8, rr, rr * 0.7, 'white', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.9 ? 5 : -9), 0, 1); } } else NB.ell(x + wob, ey + 9 * k, 2.4 * k, (m.ph === 'awake' ? 1.2 : 2 + Math.sin(t * 2.4 + m.look) * 1) * k, '#5a2a1a', 1, 0);
    if (!scr && m.ph !== 'awake' && !(m.out > 0)) { const deep = m.ph === 'deep' && w.lightAll <= 0 && !tel, u = (t * 0.6 + m.look) % 1; HD.big(NB, deep ? 'Z' : 'z', x + 18 + u * 12, top - 6 - u * 24, deep ? 12 + u * 6 : 8, deep ? '#c8d8ff' : '#ffd86a'); if (tel) HD.big(NB, '?', x - 22, top - 12, 12, '#ffb04a'); }
    if (m.stir > 0.05) { NB.rect(Math.round(x - 20), Math.round(top - 34), 40, 5, '#1a1020', 1, 0, 1); NB.rect(Math.round(x - 19), Math.round(top - 33), Math.round(38 * clamp(m.stir, 0, 1)), 3, m.stir > 0.5 ? '#ff4a3a' : '#ffb04a', 5, 0, 1); }
  }
  function mole(NB, G, w, x, y, t, mood, pull, dir) { const id = G.id(), c = '#4a4860';
    NB.ell(x, y, 17, 22, c, (px, py, nx, ny) => (nx * 0.4 - ny * 0.5 > 0.35 ? 4 : ny > 0.6 ? 2 : 3), id); NB.ell(x, y + 6, 12, 14, '#5a9a5a', (px, py) => (py % 6 < 1 ? 4 : 3), id); NB.ell(x + dir * 4, y - 20, 13, 11, c, 3, id); NB.ell(x + dir * 14, y - 18, 6, 4.5, '#e8a0a8', 4, id);
    [-1, 1].forEach((sd) => NB.line(x + sd * 12, y - 2, x + (pull ? dir * 20 : sd * 20), y + (pull ? -14 + Math.sin(t * 30) * 2 : 10), '#e8a0a8', 3, 5, id)); NB.outline(id); NB.ell(x + dir * 19, y - 19, 2, 2, '#3a1a20', 1, 0);
    if (mood === 'joy' || mood === 'fear' || mood === 'sad') B.eyes(NB, x + dir * 4, y - 23, 2.6, 9, mood, { skin: c, skinSh: 3, id }); else [-1, 1].forEach((sd) => { NB.ell(x + dir * 4 + sd * 4.5, y - 23, 3.4, 3.4, '#e8f0ff', 5, 0); NB.ell(x + dir * 5 + sd * 4.5, y - 23, 1.4, 1.4, 'ink', 1, 0); });      // little round glasses
  }
  function draw(G, w, g, NB) { const L = w.L; if (!L) return; const t = w.t, end = G.mode !== 'play' && G.mode !== 'title' && G.mode !== 'clear', lost = end && !G.won; G.mood.night = 0;
    // the moon behind its cloud, the village windows (they light up when a scream wakes someone), the owl on the wall
    if (L.moon) { const on = w.moon.on > 0, tel = !on && w.moon.t < 0.6, cx = on ? 60 : tel ? 30 * (w.moon.t / 0.6) : 0; NB.ell(290, 60, 24, 24, on ? '#fff8d8' : '#b8b8a8', 5, 0, 1); const id = G.id(); [[0, 0, 34, 14], [-24, 6, 22, 10], [24, 6, 24, 11]].forEach(([dx, dy, rx, ry]) => NB.ell(290 + cx + dx, 62 + dy, rx, ry, '#4a5478', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id, 1)); NB.outline(id); if (on) NB.rect(0, 327, W, 2, '#fff8d8', 5, 0, 1); }
    const awake = lost ? 99 : (3 - G.lives) * 2 + (w.lit > 0 ? 3 : 0); VIL.forEach(([x, y, wd], i) => { const on = i < awake || (w.lit > 0 && i % 2 === 0); NB.rect(Math.round(x - 4), y + 14, 8, 10, on ? '#ffd86a' : '#141a30', on ? 5 : 2, 0, on ? 1 : 0); });
    if (L.owl) { const tel = w.owl.t < 0.5, id = G.id(), x = 300, y = 268; NB.ell(x, y, 13, 17, '#8a6a4a', (px, py, nx, ny) => (ny > 0.3 ? 4 : 3), id); [-1, 1].forEach((sd) => NB.poly([[x + sd * 5, y - 13], [x + sd * 12, y - 22], [x + sd * 11, y - 9]], '#8a6a4a', 2, id)); if (tel) [-1, 1].forEach((sd) => NB.poly([[x + sd * 10, y - 4], [x + sd * 26, y - 16], [x + sd * 22, y + 6]], '#8a6a4a', 3, id)); NB.outline(id);
      [-1, 1].forEach((sd) => { NB.ell(x + sd * 5, y - 6, 4.6, tel ? 4.6 : 1.2, tel ? '#ffe86a' : '#3a2a1a', 5, 0, tel ? 1 : 0); if (tel) NB.ell(x + sd * 5, y - 6, 1.8, 1.8, 'ink', 1, 0); }); NB.poly([[x - 2, y - 2], [x + 2, y - 2], [x, y + 3]], '#f0a030', 4, 0); if (w.lightAll > 0.9 && !tel) HD.big(NB, 'HOO!', x - 44, y - 30, 14, '#ffe86a'); }
    // the mole, the three beds
    const gi = w.grip, gm = gi >= 0 ? w.beds[gi] : null, scr = w.beds.some((m) => m && m.scr > 0), mood = lost ? 'sad' : scr ? 'fear' : w.joy > 0 || (end && G.won) ? 'joy' : 'focus';
    if (gm) mole(NB, G, w, BEDS[gi] + (gi === 2 ? -46 : 46), GY - 26, t, mood, true, gi === 2 ? 1 : -1); else mole(NB, G, w, 276, 566 + Math.sin(t * 2) * 1, t, mood, false, 1);
    w.beds.forEach((m, i) => { if (!m) return; const x = BEDS[i]; if (m.born > 0) { NB.poly([[x - 3, GY - 6], [x, GY - 6 - (0.5 - m.born) * 30], [x + 3, GY - 6]], '#5ab84a', 4, 0); return; } root(NB, G, w, m, x, t, gi === i);
      if (!(m.out > 0)) { NB.ell(x, GY - 2, 34, 8, '#3a281c', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), 0); NB.rect(x - 43, GY + 4, 86, 31, '#6a4a2c', (px, py) => ((px - x + 43) % 22 < 2 ? 2 : 3), 0); NB.rect(x - 43, GY + 34, 86, 2, '#2a1a10', 1, 0); }
      if (gi === i) { const gx = x + (i === 2 ? 52 : -52), vm = vmax(w, m), gy = GY - 4;      // the speed gauge beside the root: stay in the green band
        NB.rect(Math.round(gx - 5), gy - 96, 10, 96, '#141020', 1, 0, 1); if (vm > 0) NB.rect(Math.round(gx - 4), Math.round(gy - vm * 0.6), 8, Math.max(3, Math.round(vm * 0.12)), '#4ae06a', 4, 0, 1); else NB.rect(Math.round(gx - 4), gy - 94, 8, 92, '#7a1a1a', 2, 0, 1);
        const mv = Math.min(155, w.v) * 0.6; NB.rect(Math.round(gx - 8), Math.round(gy - mv - 1), 16, 3, w.v > vm ? '#ff4a3a' : 'white', 5, 0, 1); } });
    if (end && G.won) for (let j = 0; j < 4; j++) NB.poly([[306 + j * 10, 548], [310 + j * 10, 528 - (j % 2) * 6], [314 + j * 10, 548]], '#5ab84a', 3 + (j % 2), 0);
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: the name over the game playing itself, five nights to pick ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 232]);
  function title(G, w, NB) { NB.rect(30, 110, 300, 56, '#0e1228', (px, py) => (py < 113 || py > 162 ? 3 : 1), 0, 1); HD.big(NB, 'MANDRAKES', 180, 120, 34, '#a8e06a');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 3 : 4), id, 1); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 18, 3, open ? '#2a3a2a' : '#5a5470', 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 17, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); }); }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface: sleeping houses for lives, roots pulled, the time until dawn ----------
  function hud(G, w, ui) { ui.box(0, 0, W, 22, 'rgba(14, 16, 34, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 8 + i * 17; ui.px(x, 10, 12, 8, on ? '#4a5a8a' : '#c8a04a'); ui.px(x + 2, 7, 8, 3, on ? '#3a466e' : '#8a6a2a'); ui.px(x + 5, 13, 3, 3, on ? '#141a30' : '#fff2a8'); }
    ui.text(G.got + ' OF ' + G.goal + ' ROOTS', 250, 8, '#ffe8c0', 'r'); const left = Math.max(0, Math.ceil(G.limit - G.rt)); ui.text('DAWN IN ' + left, 352, 8, left < 10 ? '#ff6a5a' : '#c8d8ff', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 200, 220, 36, 'rgba(14, 16, 34, 0.86)', '#a8e06a'); ui.text('NIGHT ' + G.level, 180, 207, '#ffd23a'); ui.text(w.L.name, 180, 221, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 14) { ui.box(24, 500, 240, 44, 'rgba(14, 16, 34, 0.8)'); ui.text('PRESS A BED AND DRAG UP TO PULL', 144, 504, '#ffffff'); ui.text('BIG Z: PULL FAST. SMALL Z: SLOWLY', 144, 517, '#c8d8ff'); ui.text('EYES OPEN: LET GO, TAKE ANOTHER', 144, 530, '#ffb08a'); }
    if (G.level === 3 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(24, 500, 240, 18, 'rgba(14, 16, 34, 0.8)'); ui.text('WHEN THE OWL OPENS ITS EYES, EASE OFF', 144, 505, '#ffe86a'); }
    if (G.level === 5 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(24, 500, 240, 18, 'rgba(14, 16, 34, 0.8)'); ui.text('MOONLIGHT MAKES THEM ALL SLEEP LIGHTLY', 144, 505, '#fff8d8'); } }
  function clearPanel(G, w, ui) { ui.box(50, 110, 260, 104, 'rgba(14, 16, 34, 0.88)', '#a8e06a'); ui.text('NIGHT ' + G.level + ' DONE', 180, 122, '#ffd23a'); ui.big(w.L.name, 180, 136, 16, '#e8ffd0', '#7ac84a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 172, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 198, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 176, 300, 124, 'rgba(14, 16, 34, 0.9)', '#a8e06a');
    if (G.won) { ui.big('A FULL BASKET', 180, 188, 20, '#e8ffd0', '#7ac84a'); ui.big('AND NOT A SOUND', 180, 214, 18, '#fff4a8', '#ffb31a'); } else { ui.big('THE VILLAGE', 180, 188, 22, '#ffc0b4', '#ec5550'); ui.big('IS AWAKE', 180, 214, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 250, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 274, '#ffffff'); }

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {}; const warn = Math.min(w.owl && w.owl.t < 0.5 ? w.owl.t : 99, w.moon && w.moon.on <= 0 && w.moon.t < 0.6 ? w.moon.t : 99);
    return { L: w.L, grip: w.grip, lightAll: w.lightAll, warn, seed: S.seed || 1, beds: w.beds.map((m) => (m && !(m.out > 0) && !(m.born > 0) ? { p: m.p, ph: m.ph, t: m.t, tell: telling(w, m), stir: m.stir } : null)) }; }
  // a player: sees the beds `delay` seconds late, pulls the bed that may be pulled fastest (staying with its own when in doubt) at a share of the
  // speed it thinks is allowed, in strokes from low on the screen upwards. The perfect one knows to the moment when a sleeper turns; a person goes by the tells.
  function player(delay, slack, knows, wob) { const me = { hist: [], bed: -1, y: 600, was: false }; return (o, f) => { if (!o.L) return { down: false };
    me.hist.push(o); if (me.hist.length > 60) me.hist.shift(); const seen = me.hist[Math.max(0, me.hist.length - 1 - Math.round(delay * 60))], far = knows ? seen : me.hist[Math.max(0, me.hist.length - 1 - Math.round((delay + 0.25) * 60))];
    const lim = (i) => { const b = seen.beds[i]; if (!b || !o.beds[i]) return -1; if (b.ph === 'awake') return 0; const calm = far.lightAll <= 0 && (knows ? far.warn > 0.05 : far.warn > 5);
      if (b.ph === 'deep' && calm && (knows ? b.t > 0.05 : !b.tell)) return FAST; if (b.ph === 'light' && (knows ? b.t < 0.05 : b.tell)) return 0; return SLOW; };
    let best = -1, bv = -1; for (let i = 0; i < 3; i++) { const l = lim(i); if (l < 0) continue; const v = l + (i === me.bed ? 14 : 0) + o.beds[i].p * 20; if (v > bv) { bv = v; best = i; } }
    if (best < 0) { me.bed = -1; me.was = false; return { down: false, x: 180, y: 600 }; }
    if (o.grip !== best) { if (me.was) { me.was = false; return { down: false, x: BEDS[best], y: 600 }; } me.bed = best; me.y = 600; me.was = true; return { down: true, x: BEDS[best], y: 600 }; }      // let go, then take hold of the other bed
    const v = lim(best) * slack * (1 + (knows ? 0 : Math.sin(f * 0.23 + o.seed * 3.3) * wob)); me.y -= v / 60;
    if (me.y < 380) { me.was = false; return { down: false, x: BEDS[best], y: 600 }; }      // the top of a stroke: let go and take hold again lower down
    me.was = true; return { down: true, x: BEDS[best], y: me.y }; }; }
  const intended = player(0, 0.94, true);

  window.Stage.run({
    slug: 'mandrakes', quickRetry: true, freshRuns: true, title: 'Mandrakes', world: { W, H }, scales: [1], night: true, lives: 3, vig: false,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#a8e06a', text: '#ffd23a', panel: 'rgba(14, 16, 34, 0.86)' }, timeMsg: 'DAWN!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 34, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'drag', x: 180, y: 590, x2: 180, y2: 480 },
    observe, intended, policies: { person25: player(0.25, 0.88, false, 0.06), person40: player(0.4, 0.85, false, 0.09), person60: player(0.6, 0.82, false, 0.12) },
  });
})();
