// Moon Batter (Invented Worlds, rank #69, built twelfth, 22 Dec 2026): the moon rabbit stands in front of its burrow with a bat, and
// meteors come in from all over the sky. Tap to swing. When you swing decides everything: on the gold ring the meteor flies straight
// back out and through anything behind it; a little early or late and it flies off to one side, which is how you aim it at another
// meteor; far too early and you only nudge it back. A meteor that gets through leaves a crater. Card and look: games/moon-batter/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, OX = 180, OY = 470, FAR = 110, EARLY = 80, HI = 67, SWEET = 60, LO = 53, NEAR = 44, HOME = 30, BALL = 520, START = 520;

  // ---------- the five nights: each adds one thing ----------
  const LV = [
    { name: 'FIRST METEORS', par: 30, n: 12, gap: [1.3, 1.9], v: 150 },
    { name: 'TWINS', par: 32, n: 16, gap: [1.2, 1.8], v: 165, twin: 0.45 },
    { name: 'FAST ONES', par: 34, n: 18, gap: [1.1, 1.6], v: 175, twin: 0.3, fast: 0.28 },
    { name: 'BIG ROCKS', par: 38, n: 18, gap: [1.1, 1.6], v: 180, twin: 0.3, fast: 0.2, big: 0.22 },
    { name: 'THE SWARM', par: 42, n: 26, gap: [1.0, 1.5], v: 190, twin: 0.3, fast: 0.25, big: 0.15, train: 0.3 },
  ];
  const pos = (m) => [OX + m.r * Math.sin(m.a), OY - m.r * Math.cos(m.a)];
  const speed = (L, kind) => (kind === 1 ? L.v * 1.5 : kind === 2 ? L.v * 0.7 : L.v);
  const bend = (r) => clamp((r - SWEET) * 0.038, -0.6, 0.76);      // how far off straight a hit flies: early to one side, late to the other
  const arrive = (m) => (m.r - SWEET) / m.v;

  // ---------- sounds (all above 300 Hz, for a phone speaker) ----------
  S.defineSfx('whiff', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.06, bp: 2600, q: 0.8 }]);
  S.defineSfx('bunt', [{ type: 'square', f0: 420, f1: 360, at: 0, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('hit', [{ type: 'square', f0: 520, f1: 760, at: 0, dur: 0.07, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.08, bp: 1800, q: 1 }]);
  S.defineSfx('crack', [{ type: 'noise', at: 0, dur: 0.07, vol: 0.16, bp: 2400, q: 0.8 }, { type: 'triangle', f0: 880, f1: 1760, at: 0, dur: 0.12, vol: 0.08 }, { type: 'triangle', f0: 1760, f1: 2349, at: 0.1, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('boom', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.12, bp: 1100, q: 0.7 }, { type: 'triangle', f0: 1319, f1: 1976, at: 0, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('crater', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.18, bp: 700, q: 0.7 }, { type: 'sawtooth', f0: 440, f1: 320, at: 0, dur: 0.3, vol: 0.07 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, mets: [], balls: [], parts: [], craters: [], left: 0, spawnT: 1, cool: 0, swingT: 0, whiff: 0, face: 0, ids: 1, grace: 0, startT: 0, joy: 0, demoOver: false }; }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; G.goal = L.n; G.limit = 75; w.mets = []; w.balls = []; w.parts = []; w.craters = []; w.left = L.n; w.spawnT = 1; w.cool = 0; w.swingT = 0; w.whiff = 0; w.grace = 0; w.startT = 0; w.joy = 0; w.demoOver = false; G.repaint(); }
  function puff(G, w, x, y, c, n) { for (let i = 0; i < (n || 8); i++) { const a = G.rnd(0, TAU), v = G.rnd(30, 130); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.25, 0.55), c }); } }
  function add(G, w, a, kind, late) { const v = speed(w.L, kind); w.mets.push({ a, r: START + late * v, v, kind, hp: kind === 2 ? 2 : 1, id: w.ids++, spin: G.rnd(0, TAU) }); w.left -= 1; }
  // a new meteor, alone or with company; never two that reach the ring within 0.42 s of each other, so a batter who never misses can always answer
  function spawn(G, w) { const L = w.L, q = G.rnd(0, 1), a = G.rnd(-1.15, 1.15); let kind = 0; if (L.big && q < L.big) kind = 2; else if (L.fast && q < (L.big || 0) + L.fast) kind = 1;
    const t0 = (START - SWEET) / speed(L, kind), free = (t) => w.mets.every((m) => Math.abs(arrive(m) - t) >= 0.42); if (!free(t0)) { w.spawnT = 0.12; return; }
    add(G, w, a, kind, 0); const c = G.rnd(0, 1);
    if (kind === 0 && L.train && c < L.train && w.left >= 2 && free(t0 + 0.5) && free(t0 + 1)) { add(G, w, a, 0, 0.5); add(G, w, a, 0, 1); }      // three in a row on one path
    else if (kind === 0 && L.twin && c < (L.train || 0) + L.twin && w.left >= 1) { const late = G.rnd(0.45, 0.62); if (free(t0 + late)) add(G, w, clamp(a + (a > 0 ? -1 : 1) * G.rnd(0.5, 1.0), -1.15, 1.15), 0, late); }      // a second one from another side, just behind
    w.spawnT = G.rnd(L.gap[0], L.gap[1]); }
  function endPay(G, w) { if (G.hurtLv === 0) { G.add(100); G.float('NOT A CRATER +100', 180, 340, 'gold'); } }
  function gone(G, w, pts, x, y) { if (G.mode !== 'play') return; G.add(pts, x, y - 16); if (G.got + 1 >= G.goal) endPay(G, w); G.gain(1); }
  // the swing: it meets the meteor nearest the burrow inside the swing's reach, and where that meteor is decides what happens
  function swing(G, w) { const play = G.mode === 'play'; w.swingT = 0.2; let m = null; for (const q of w.mets) if (!q.done && q.r <= FAR && q.r >= NEAR && (!m || q.r < m.r)) m = q;
    if (!m) { w.cool = 0.5; w.whiff = 0.5; G.sfx('whiff'); return; }
    const g = m.r > EARLY ? 'early' : m.r >= LO && m.r <= HI ? 'perfect' : 'good', [x, y] = pos(m); w.cool = 0.3; w.face = m.a;
    if (g === 'early' || (m.kind === 2 && g === 'good' && m.hp > 1)) { if (g !== 'early') m.hp -= 1; m.r += g === 'early' ? 90 : 150; G.sfx('bunt'); puff(G, w, x, y, '#c8c8d8', 5); if (play) G.float(g === 'early' ? 'TOO EARLY' : 'CRACKED!', x, y - 14, 'cream'); return; }
    m.done = true; const b = m.a + (g === 'perfect' ? 0 : bend(m.r)), k = g === 'perfect' ? 1.25 : 1; w.balls.push({ x, y, vx: Math.sin(b) * BALL * k, vy: -Math.cos(b) * BALL * k, pierce: g === 'perfect', chain: 0, kind: m.kind, life: 1.6 });
    w.joy = g === 'perfect' ? 0.5 : 0.2; G.sfx(g === 'perfect' ? 'crack' : 'hit'); G.shake(g === 'perfect' ? 3 : 1.5, 0.15); puff(G, w, x, y, g === 'perfect' ? '#ffe86a' : '#ffffff', g === 'perfect' ? 12 : 6);
    if (play && g === 'perfect') G.callout('PERFECT!', 'gold'); gone(G, w, g === 'perfect' ? (m.kind === 2 ? 200 : 100) : 40, x, y); }
  function stepBits(G, w, dt) { for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); w.cool = Math.max(0, w.cool - dt); w.swingT = Math.max(0, w.swingT - dt); w.whiff = Math.max(0, w.whiff - dt); w.grace = Math.max(0, w.grace - dt); w.joy = Math.max(0, w.joy - dt); }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; w.startT += dt; if (!L) return; stepBits(G, w, dt); const play = G.mode === 'play';
    if (I.pressed && w.cool <= 0) swing(G, w);
    if (w.left > 0) { w.spawnT -= dt; if (w.spawnT <= 0) spawn(G, w); }
    for (const m of w.mets) { if (m.done) continue; m.r -= m.v * dt; m.spin += dt * 3; if (m.r <= HOME) { m.done = true; const [x, y] = pos(m); w.craters.push({ x: OX + G.rnd(-46, 46), y: OY + G.rnd(18, 40), t: 0 }); puff(G, w, x, y, '#ff8a4a', 16); G.sfx('crater'); G.shake(5, 0.35); if (play) { if (w.grace <= 0) { w.grace = 1; G.hurt('A CRATER!'); } if (G.mode === 'play') { G.goal -= 1; G.gain(0); } } } }
    // a meteor hit back out takes with it what it meets: one more, or everything in its way after a perfect hit
    for (const b of w.balls) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; for (const m of w.mets) { if (m.done || b.life <= 0) continue; const [mx, my] = pos(m); if (Math.hypot(mx - b.x, my - b.y) > 18 + (m.kind === 2 ? 8 : 0)) continue;
      if (m.kind === 2 && m.hp > 1 && !b.pierce) { m.hp -= 1; m.r += 60; b.life = 0; G.sfx('bunt'); continue; }
      m.done = true; b.chain += 1; puff(G, w, mx, my, '#ffb04a', 14); G.sfx('boom'); G.shake(3, 0.2); if (play) G.callout(b.chain === 1 ? 'DOUBLE!' : b.chain === 2 ? 'TRIPLE!' : 'HOME RUN!', 'gold'); gone(G, w, 100 * b.chain, mx, my); if (!b.pierce) b.life = 0; } }
    w.balls = w.balls.filter((b) => b.life > 0 && b.y > -40 && b.x > -40 && b.x < 400); w.mets = w.mets.filter((m) => !m.done);
    if (!play && w.left <= 0 && !w.mets.length) w.demoOver = true;
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; stepBits(G, w, dt); }

  // ---------- drawing ----------
  // space in bands, the Earth far off, and the moon: the rabbit's burrow sits on top of it
  function paint(G, w, b, g, s) { if (!w.L) return;
    [[0, '#0a0c26'], [150, '#0e1232'], [320, '#141a40']].forEach(([y, c], i, a) => g.rect(0, y, W, (i < 2 ? a[i + 1][0] : H) - y, c, 3, 0));
    for (let i = 0; i < 90; i++) g.rect(Math.floor(HD.hash(i * 3.7, 3) * W), Math.floor(HD.hash(i * 6.1, 8) * 470), 1, 1, i % 7 ? '#c8d0ff' : '#ffe8a0', i % 3 ? 3 : 5, 0, 1);
    g.ell(48, 78, 46, 46, '#3a78d8', (px, py, nx, ny) => (nx * 0.6 + ny * 0.5 > 0.5 ? 2 : nx * 0.6 + ny * 0.5 > 0 ? 3 : 4), 0, 1); [[36, 62, 16, 9], [58, 90, 14, 8], [30, 96, 9, 5]].forEach(([x, y, rx, ry]) => g.ell(x, y, rx, ry, '#4ab86a', 3, 0, 1)); g.ell(60, 60, 12, 4, 'white', 5, 0, 1);
    g.ell(180, 792, 352, 322, '#b8b4c4', (px, py, nx, ny) => (ny < -0.93 ? 5 : 4), 0, 1);
    [[70, 560, 30, 12], [286, 540, 24, 10], [200, 606, 40, 14], [120, 520, 14, 6], [258, 598, 18, 7], [38, 620, 20, 8], [324, 612, 16, 6]].forEach(([x, y, rx, ry]) => { g.ell(x, y, rx, ry, '#8a8698', (px, py, nx, ny) => (ny < -0.3 ? 2 : 3), 0, 1); g.ell(x, y + ry * 0.5, rx * 0.8, ry * 0.4, '#c8c4d4', 5, 0, 1); });
  }
  function arc(NB, r, c, step, t) { for (let a = -1.3 + ((t || 0) % step); a <= 1.3; a += step) NB.rect(Math.round(OX + r * Math.sin(a) - 1), Math.round(OY - r * Math.cos(a) - 1), 2, 2, c, 5, 0, 1); }
  function meteor(NB, G, m, t) { const [x, y] = pos(m), sx = Math.sin(m.a), sy = -Math.cos(m.a), r = m.kind === 2 ? 15 : m.kind === 1 ? 6 : 9, id = G.id(), tail = m.kind === 1 ? ['#e8f4ff', '#9adcff', '#4a8ae8'] : ['#ffe86a', '#ffa03a', '#e8503a'];
    [2, 1, 0].forEach((j) => { const d = r * (0.6 + j * 0.8) + Math.sin(t * 30 + j + m.id) * 1.5, k = r * (1.05 - j * 0.26); NB.ell(x + sx * d, y + sy * d, k, k, tail[2 - j === 2 ? 2 : 2 - j], 4, 0, 1); }); NB.ell(x + sx * r * 0.5, y + sy * r * 0.5, r * 0.9, r * 0.9, tail[0], 5, 0, 1);
    NB.ell(x, y, r, r, m.kind === 2 ? '#8a6a5a' : m.kind === 1 ? '#c8e4ff' : '#a8785a', (px, py, nx, ny) => (nx * sx + ny * sy > 0.3 ? 4 : nx * sx + ny * sy < -0.4 ? 2 : 3), id, 1); NB.outline(id);
    [0, 2.4].forEach((o2) => NB.rect(Math.round(x + Math.cos(m.spin + o2) * r * 0.45), Math.round(y + Math.sin(m.spin + o2) * r * 0.45), 2, 2, '#5a3a2a', 2, 0, 1)); if (m.kind === 2 && m.hp < 2) { NB.line(x - 8, y - 6, x + 2, y + 1, '#2a1a14', 1, 2, 0, 1); NB.line(x + 2, y + 1, x - 2, y + 10, '#2a1a14', 1, 2, 0, 1); } }
  function rabbit(NB, G, w, t, lost, won) { const x = OX, y = OY + 6, id = G.id(), c = '#f4f0e8', spin = w.whiff > 0, mood = lost ? 'sad' : spin ? 'dizzy' : w.joy > 0 || won ? 'joy' : null;
    // the burrow behind it: a dome with a round door, and carrot tops beside it
    const hid = G.id(); NB.ell(x, y + 22, 44, 26, '#9a96aa', (px, py, nx, ny) => (py > y + 24 ? -9 : ny < -0.5 ? 5 : nx > 0.4 ? 3 : 4), hid, 1); NB.outline(hid); NB.ell(x - 26, y + 16, 7, 8, '#4a3a5a', 2, 0, 1); NB.ell(x + 27, y + 14, 5, 5, '#ffd86a', 5, 0, 1);
    [-58, 60, 74].forEach((dx, j) => { NB.poly([[x + dx - 4, y + 22], [x + dx, y + 8 - j * 2], [x + dx + 4, y + 22]], '#5ab84a', 4, 0, 1); NB.rect(x + dx - 2, y + 21, 4, 3, '#ff8a3a', 4, 0, 1); });
    // the rabbit: long ears, round body, and the bat that swings towards the meteor it met
    const sw = w.swingT > 0 ? 1 - w.swingT / 0.2 : 1, rest = -2.3, to = spin ? rest + TAU * (1 - w.whiff / 0.5) : w.swingT > 0 ? rest + (w.face - rest + 0.5) * sw : rest, bx = x + 7, by = y - 10, ex = bx + Math.sin(to) * 30, ey = by - Math.cos(to) * 30;
    NB.ell(x, y + 6, 13, 16, c, (px, py, nx, ny) => (nx * 0.5 - ny * 0.4 > 0.4 ? 5 : ny > 0.6 ? 3 : 4), id, 1); [-1, 1].forEach((sd) => { NB.ell(x + sd * 5 - (sd > 0 ? 0 : 1), y - 34 + Math.sin(t * 3 + sd) * 1, 3.6, 13, c, 4, id, 1); NB.ell(x + sd * 5, y - 33, 1.6, 9, '#f0a8b0', 4, id, 1); });
    NB.ell(x, y - 14, 12, 10.5, c, (px, py, nx, ny) => (ny < -0.3 ? 5 : 4), id, 1); [-1, 1].forEach((sd) => NB.ell(x + sd * 7, y + 21, 6, 3.5, c, 3, id, 1)); NB.outline(id);
    if (mood) B.eyes(NB, x, y - 16, 3, 10, mood, { skin: c, skinSh: 4, id }); else [-1, 1].forEach((sd) => { NB.ell(x + sd * 5, y - 16, 2.2, 2.6, 'ink', 1, 0, 1); NB.rect(Math.round(x + sd * 5 - 1), Math.round(y - 18), 1, 1, 'white', 5, 0, 1); });
    NB.ell(x, y - 11, 1.6, 1.2, '#f0a8b0', 4, 0, 1); NB.line(bx, by, ex, ey, '#b8783a', 3, 4, 0, 1); NB.line(bx + (ex - bx) * 0.55, by + (ey - by) * 0.55, ex, ey, '#d89a4a', 4, 6, 0, 1); NB.line(x + 6, y + 2, bx, by, c, 4, 4, 0, 1);
    if (w.swingT > 0 && !spin) for (let j = 1; j < 4; j++) { const a2 = rest + (w.face - rest + 0.5) * Math.max(0, sw - j * 0.16); NB.rect(Math.round(bx + Math.sin(a2) * 30 - 1), Math.round(by - Math.cos(a2) * 30 - 1), 3, 3, 'white', 5 - j, 0, 1); } }
  function draw(G, w, g, NB) { const L = w.L; if (!L) return; const t = w.t, end = G.mode !== 'play' && G.mode !== 'title' && G.mode !== 'clear', lost = end && !G.won; G.mood.night = 0;
    arc(NB, FAR, '#4a5488', 0.14, 0); arc(NB, SWEET, '#ffd84a', 0.09, t * 0.2);      // how far the bat reaches, and the gold ring: meet a meteor there and it flies straight back
    for (const q of w.craters) { q.t += 1 / 60; const hot = q.t < 2; NB.ell(q.x, q.y, 20, 8, hot ? '#e8603a' : '#7a7688', hot ? 4 : 2, 0, 1); NB.ell(q.x, q.y + 2, 15, 5, '#3a3444', 2, 0, 1); }
    rabbit(NB, G, w, t, lost, end && G.won);
    // the line of the next meteor: where it would fly if the bat met it now
    let nx = null; for (const m of w.mets) if (m.r <= FAR && m.r >= NEAR && (!nx || m.r < nx.r)) nx = m;
    if (nx && nx.r <= EARLY && w.cool <= 0 && G.mode !== 'clear') { const pf = nx.r >= LO && nx.r <= HI, b = nx.a + (pf ? 0 : bend(nx.r)), [x, y] = pos(nx); for (let j = 2; j < 15; j++) NB.rect(Math.round(x + Math.sin(b) * j * 16 - 1), Math.round(y - Math.cos(b) * j * 16 - 1), pf ? 3 : 2, pf ? 3 : 2, pf ? '#ffe86a' : 'white', 5, 0, 1); }
    for (const m of w.mets) meteor(NB, G, m, t);
    for (const b of w.balls) { NB.line(b.x - b.vx * 0.06, b.y - b.vy * 0.06, b.x, b.y, b.pierce ? '#ffe86a' : '#e8f0ff', 5, b.pierce ? 5 : 3, 0, 1); NB.ell(b.x, b.y, b.pierce ? 8 : 6, b.pierce ? 8 : 6, b.pierce ? '#fff8d0' : 'white', 5, 0, 1); }
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    if (lost) for (let j = 0; j < 3; j++) { const u = (t * 0.5 + j / 3) % 1; NB.ell(OX + 18 - u * 14, OY + 10 - u * 70, 6 + u * 10, 5 + u * 8, '#6a6678', 3, 0, 1); }
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: the name over the game playing itself, five nights to pick ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 232]);
  function title(G, w, NB) { NB.rect(30, 114, 300, 56, '#0a0c26', (px, py) => (py < 117 || py > 166 ? 3 : 1), 0, 1); HD.big(NB, 'MOON BATTER', 180, 126, 30, '#ffe86a');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 3 : 4), id, 1); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 18, 3, open ? '#2a2a5a' : '#5a5470', 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 17, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); }); }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface: carrots for lives, meteors still to come ----------
  function hud(G, w, ui) { ui.box(0, 0, W, 22, 'rgba(10, 12, 38, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 8 + i * 15; ui.px(x + 3, 4, 2, 4, on ? '#5ab84a' : '#3a3048'); ui.px(x + 1, 8, 7, 4, on ? '#ff8a3a' : '#3a3048'); ui.px(x + 2, 12, 5, 3, on ? '#ff8a3a' : '#3a3048'); ui.px(x + 3, 15, 3, 3, on ? '#e8702a' : '#3a3048'); }
    ui.text((G.goal - G.got) + ' METEORS TO GO', 352, 8, '#ffe8c0', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 250, 220, 36, 'rgba(10, 12, 38, 0.86)', '#ffe86a'); ui.text('NIGHT ' + G.level, 180, 257, '#ffd23a'); ui.text(w.L.name, 180, 271, '#ffffff'); }
    const line = (a, b2, c) => { ui.box(30, 566, 300, b2 ? 32 : 18, 'rgba(10, 12, 38, 0.8)'); ui.text(a, 180, 571, '#ffffff'); if (b2) ui.text(b2, 180, 584, c); };
    if (G.mode === 'play' && w.startT > 2.4 && w.startT < 11) { if (G.level === 1) line('TAP TO SWING THE BAT', 'MEET THE METEOR ON THE GOLD RING', '#ffe86a'); if (G.level === 2) line('A LITTLE EARLY OR LATE SENDS IT SIDEWAYS', 'AIM IT INTO THE OTHER ONE', '#ffe86a'); if (G.level === 4) line('A BIG ROCK NEEDS THE RING, OR TWO HITS'); } }
  function clearPanel(G, w, ui) { ui.box(50, 150, 260, 104, 'rgba(10, 12, 38, 0.88)', '#ffe86a'); ui.text('NIGHT ' + G.level + ' HELD', 180, 162, '#ffd23a'); ui.big(w.L.name, 180, 176, 16, '#fff4c8', '#ffb31a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 212, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 238, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 190, 300, 124, 'rgba(10, 12, 38, 0.9)', '#ffe86a');
    if (G.won) { ui.big('THE MOON', 180, 202, 22, '#fff4c8', '#ffb31a'); ui.big('IS SAFE', 180, 228, 22, '#fff4c8', '#ffb31a'); } else { ui.big('ONE CRATER', 180, 202, 22, '#ffc0b4', '#ec5550'); ui.big('TOO MANY', 180, 228, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 264, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 288, '#ffffff'); }

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {}; return { L: w.L, cool: w.cool, seed: S.seed || 1, mets: w.mets.filter((m) => !m.done).map((m) => ({ a: m.a, r: m.r, v: m.v, kind: m.kind, hp: m.hp, id: m.id })) }; }
  // where on its way in to meet a meteor: on the ring, unless a little early or late sends it into others (only the perfect player aims like this)
  function plan(o, m) { if (m.kind === 2) return SWEET; let best = SWEET, bv = -1;
    for (let rT = Math.min(78, Math.floor(m.r)); rT >= NEAR + 2; rT -= 2) { const perfect = rT >= LO && rT <= HI, tc = (m.r - rT) / m.v, b = m.a + (perfect ? 0 : bend(rT)), sp = BALL * (perfect ? 1.25 : 1), x = OX + rT * Math.sin(m.a), y = OY - rT * Math.cos(m.a), dead = {}; let kills = 0, stop = false;
      for (let tau = 0; tau < 1.1 && !stop; tau += 1 / 40) { const bx = x + Math.sin(b) * sp * tau, by = y - Math.cos(b) * sp * tau; for (const q of o.mets) { if (q.id === m.id || dead[q.id] || q.kind === 2) continue; const qr = q.r - q.v * (tc + tau); if (qr < HOME) continue; if (Math.hypot(OX + qr * Math.sin(q.a) - bx, OY - qr * Math.cos(q.a) - by) < 15) { dead[q.id] = 1; kills += 1; if (!perfect) { stop = true; break; } } } }
      const val = (perfect ? 100 : 40) + 50 * kills * (kills + 1) - Math.abs(rT - SWEET) * 0.01; if (val > bv) { bv = val; best = rT; } }
    return best; }
  // a player: swings at the meteor that comes in first, aiming for the ring; a person's swing is off by up to `jit` seconds, differently for every meteor
  function player(jit, aims) { const me = { tap: false }; return (o, f) => { if (!o.L) return { down: false }; if (me.tap) { me.tap = false; return { down: false, x: 180, y: 560 }; } if (o.cool > 0) return { down: false };
    const m = o.mets.filter((q) => q.r >= NEAR).sort((a, b) => a.r / a.v - b.r / b.v)[0]; if (!m) return { down: false };
    const rT = aims ? plan(o, m) : SWEET, e = jit ? (HD.hash(m.id * 7.13 + o.seed * 3.7, 11) * 2 - 1) * jit : 0;
    if ((m.r - rT) / m.v <= e + 1 / 120) { me.tap = true; return { down: true, x: 180, y: 560 }; } return { down: false }; }; }
  const intended = player(0, true);

  window.Stage.run({
    slug: 'moon-batter', quickRetry: true, freshRuns: true, title: 'Moon Batter', world: { W, H }, scales: [1], night: true, lives: 3, vig: false,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#ffe86a', text: '#ffd23a', panel: 'rgba(12, 14, 40, 0.86)' }, timeMsg: 'TOO SLOW!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 34, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'tap', x: 180, y: 570 },
    observe, intended, policies: { person25: player(0.05, false), person40: player(0.068, false), person60: player(0.092, false) },
  });
})();
