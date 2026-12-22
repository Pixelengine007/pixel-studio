// Death's Arm Wrestle (Invented Worlds, rank #95, built thirteenth, 23 Dec 2026): an old tomcat on his last life arm-wrestles Death for
// one more. Tap to push; every tap costs strength, and resting wins it back. Death pushes hard, then tires for a moment: that is when
// to push. He also pretends to tire, and now and then he looks at your arm: if it shakes, he goes wild.
// Card and look: games/deaths-arm-wrestle/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, KY = 0.5, KD = 0.18, TAP = 0.45, DECAY = 1.5, COST = 0.06, REST = 0.3, IDLE = 0.06, CRAMP = 1.6, WEAK = 0.22;

  // ---------- the five lives: each adds one thing ----------
  const LV = [
    { name: 'A SLOW HAND', par: 24, pins: 2, str: 1.2, push: [2.0, 3.0], tire: [2.0, 2.8] },
    { name: 'HE PRETENDS', par: 28, pins: 2, str: 1.25, push: [2.0, 3.0], tire: [1.9, 2.6], feint: 0.3 },
    { name: 'HE WATCHES', par: 30, pins: 2, str: 1.25, push: [2.0, 3.0], tire: [1.8, 2.5], feint: 0.25, glance: true },
    { name: 'SHORT BREATHS', par: 34, pins: 2, str: 1.3, push: [1.9, 2.8], tire: [1.7, 2.4], feint: 0.3, glance: true },
    { name: 'THE LAST LIFE', par: 52, pins: 3, str: 1.32, push: [1.9, 2.8], tire: [1.7, 2.4], feint: 0.35, glance: true },
  ];
  // how hard Death pushes: little while he is tired, a lot when he saw you shake, and all he has when your arm cramps
  const force = (w) => { const d = w.d; return w.cramp > 0 ? 2.5 : d.st === 'tire' ? 0.2 : d.st === 'rage' ? 1.9 : w.L.str; };
  // what Death shows: a droop before he tires or pretends to (his eyes dim only when it is real), a flare before he pushes again
  const tell = (w) => { const d = w.d; return d.st === 'push' && d.t < 0.45 ? 'droop' : d.st === 'tire' && d.t < 0.4 ? 'flare' : null; };
  const dim = (w) => { const d = w.d; return d.st === 'tire' || (d.st === 'push' && d.t < 0.45 && d.next === 'tire'); };

  // ---------- sounds (all above 300 Hz, for a phone speaker) ----------
  S.defineSfx('push', [{ type: 'square', f0: 340, f1: 420, at: 0, dur: 0.05, vol: 0.05 }]);
  S.defineSfx('creak', [{ type: 'sawtooth', f0: 520, f1: 380, at: 0, dur: 0.16, vol: 0.04 }]);
  S.defineSfx('slam', [{ type: 'noise', at: 0, dur: 0.22, vol: 0.18, bp: 900, q: 0.7 }, { type: 'triangle', f0: 784, f1: 1568, at: 0.05, dur: 0.14, vol: 0.07 }, { type: 'triangle', f0: 1568, f1: 2093, at: 0.19, dur: 0.16, vol: 0.06 }]);
  S.defineSfx('lost', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.16, bp: 700, q: 0.7 }, { type: 'sawtooth', f0: 520, f1: 330, at: 0, dur: 0.4, vol: 0.07 }]);
  S.defineSfx('rage', [{ type: 'sawtooth', f0: 380, f1: 760, at: 0, dur: 0.3, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.08, bp: 1400, q: 0.6 }]);
  S.defineSfx('cramp', [{ type: 'square', f0: 620, f1: 360, at: 0, dur: 0.25, vol: 0.06 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, pos: 0, p: 0, sta: 1, cramp: 0, d: { st: 'push', t: 2, next: 'tire', ev: 0 }, g: null, roundT: 0, low: 0, startT: 0, parts: [], joy: 0, hurtT: 0, pins: 0, demoOver: false, shake: 0 }; }
  function push(G, w) { const L = w.L, d = w.d, after = d.st === 'feint'; d.st = 'push'; d.t = after ? G.rnd(0.5, 0.9) : G.rnd(L.push[0], L.push[1]); d.next = !after && L.feint && G.rnd(0, 1) < L.feint ? 'feint' : 'tire'; d.ev += 1; }
  function round(G, w, sta) { w.pos = 0; w.p = 0; w.sta = sta; w.cramp = 0; w.roundT = 0; w.low = 0; w.d.last = null; push(G, w); w.d.t = Math.max(w.d.t, 2); if (w.g) { w.g.t = G.rnd(6, 9); w.g.on = 0; } }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; G.goal = L.pins; G.limit = 100; w.g = L.glance ? { t: 5, on: 0 } : null; w.parts = []; w.startT = 0; w.pins = 0; w.demoOver = false; w.joy = 0; w.hurtT = 0; round(G, w, 1); G.repaint(); }
  function puff(G, w, x, y, c, n) { for (let i = 0; i < (n || 8); i++) { const a = G.rnd(0, TAU), v = G.rnd(30, 130); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.3, 0.6), c }); } }
  function endPay(G, w) { if (G.hurtLv === 0) { G.add(100); G.float('NEVER PINNED +100', 180, 300, 'gold'); } }
  function update(G, w, dt) {
    const L = w.L, I = G.in, d = w.d; w.t += dt; w.startT += dt; if (!L) return; const play = G.mode === 'play';
    for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); w.joy = Math.max(0, w.joy - dt); w.hurtT = Math.max(0, w.hurtT - dt);
    if (w.startT < 1.2) return;      // a breath before the grip
    w.roundT += dt;
    // Death: pushes, droops, tires (or only pretends to), flares, pushes again
    d.t -= dt; if (d.t <= 0) { if (d.st === 'push') { d.last = d.next; if (d.next === 'tire') { d.st = 'tire'; d.t = G.rnd(L.tire[0], L.tire[1]); G.sfx('creak'); } else { d.st = 'feint'; d.t = 0.9; } } else push(G, w); }
    // his look at your arm: if it shakes, he goes wild
    const g = w.g; if (g) { if (g.on > 0) { g.on -= dt; if (w.sta < WEAK && d.st !== 'rage') { d.st = 'rage'; d.t = 1.2; g.on = 0; G.sfx('rage'); G.shake(4, 0.3); if (play) G.callout('HE SAW YOU SHAKE!', 'red'); } if (g.on <= 0) g.t = G.rnd(6, 9); } else { g.t -= dt; if (g.t <= 0) g.on = 0.8; } }
    // the cat: a tap is a push and costs strength; resting wins it back; out of strength the arm cramps
    if (w.cramp > 0) { w.cramp -= dt; w.p = 0; if (w.cramp <= 0) w.sta = 0.25; }
    else { if (I.pressed) { w.p = Math.min(1.5, w.p + TAP); w.sta -= COST; G.sfx('push'); if (w.sta <= 0) { w.sta = 0; w.cramp = CRAMP; G.sfx('cramp'); if (play) G.float('CRAMP!', 150, 380, 'red'); } }
      w.p = Math.max(0, w.p - DECAY * dt); w.sta = Math.min(1, w.sta + (w.p < 0.15 ? REST : IDLE) * dt); }
    { const dv = w.p - force(w); w.pos = clamp(w.pos + (dv > 0 ? KY : KD) * dv * dt, -1, 1); }      // he is stronger but slow; the cat is quick when it gets the chance
    w.low = Math.min(w.low, w.pos);
    if (w.pos >= 1) { const pts = Math.max(100, Math.round(400 - 15 * w.roundT)) + Math.round(w.sta * 100) + (w.low > -0.6 ? 100 : 0); w.pins += 1; w.joy = 1; G.sfx('slam'); G.shake(5, 0.3); puff(G, w, 262, 426, '#ffe86a', 16);
      if (play) { G.add(pts, 250, 380); G.callout(w.roundT < 10 ? 'QUICK PIN!' : w.low > -0.6 ? 'NEVER IN DANGER!' : 'PINNED HIM!', 'gold'); if (G.got + 1 >= G.goal) endPay(G, w); G.gain(1); } else if (w.pins >= L.pins) w.demoOver = true; round(G, w, w.sta); }
    else if (w.pos <= -1) { w.hurtT = 1; G.sfx('lost'); G.shake(6, 0.4); puff(G, w, 98, 426, '#c8c8d8', 14); if (play) G.hurt('PINNED!'); round(G, w, 0.8); }
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); }

  // ---------- drawing ----------
  // a dark room, an arched window with a thin moon, and the table they wrestle on
  function paint(G, w, b, g, s) { if (!w.L) return;
    g.rect(0, 0, W, 440, '#1a1430', (px, py) => (py < 120 ? 2 : py < 300 ? 3 : 2), 0);
    g.rect(140, 70, 80, 150, '#0e1430', 2, 1); g.ell(180, 70, 40, 34, '#0e1430', 2, 1); b.outline(1); g.ell(196, 100, 12, 12, '#e8e4c8', 5, 0, 1); g.ell(201, 97, 11, 11, '#0e1430', 2, 0, 1); g.rect(178, 40, 3, 180, '#2a2244', 2, 0); g.rect(140, 140, 80, 3, '#2a2244', 2, 0);
    g.rect(0, 432, W, 208, '#5a3a26', (px, py) => (py < 438 ? 5 : py < 444 ? 4 : (HD.hash(px * 0.07 + Math.floor(py / 9) * 3.1, 4) > 0.86 ? 2 : 3)), 0); g.rect(0, 432, W, 2, '#8a5a36', 5, 0);
  }
  const FIST = (pos) => { const a = pos * 1.25; return [180 + Math.sin(a) * 78, 436 - Math.cos(a) * 78]; };
  function death(NB, G, w, t, lost) { const d = w.d, tl = tell(w), sag = d.st === 'tire' || d.st === 'feint' ? 9 : tl === 'droop' ? 5 : 0, rage = d.st === 'rage', shk = rage ? Math.sin(t * 60) * 2 : tl === 'droop' ? Math.sin(t * 50) * 1 : 0, x = 282 + shk, y = 300 + sag, id = G.id(), look = w.g && (w.g.on > 0 || w.g.t < 0.6);
    NB.poly([[x - 70, 440], [x - 54, y - 20], [x - 22, y - 78], [x + 26, y - 80], [x + 62, y - 30], [x + 78, 440]], '#141020', (px, py) => (px < x - 30 ? 3 : 2), id, 1); NB.ell(x, y - 44, 40, 46, '#141020', (px, py, nx, ny) => (nx < -0.5 ? 3 : 2), id, 1); NB.outline(id);
    const sid = G.id(); NB.ell(x - 6, y - 36, 26, 30, '#e8e4d4', (px, py, nx, ny) => (nx > 0.4 ? 3 : ny < -0.5 ? 5 : 4), sid, 1); NB.rect(Math.round(x - 20), Math.round(y - 12), 28, 12, '#e8e4d4', 4, sid, 1); NB.outline(sid);
    for (let j = 0; j < 5; j++) NB.rect(Math.round(x - 18 + j * 6), Math.round(y - 8), 1, 8, '#3a3428', 1, 0, 1);      // his teeth
    NB.poly([[x - 8, y - 26], [x - 4, y - 26], [x - 6, y - 19]], '#2a2420', 1, 0, 1);
    const ec = rage ? '#ff3a2a' : tl === 'flare' ? (Math.floor(t * 16) % 2 ? '#ff8a3a' : '#ffe86a') : dim(w) ? '#5a5a78' : '#ffd84a', lx = look ? -3 : lost ? 0 : -1, ly = look ? 3 : 0;      // his eyes: gold while he has strength, dim when he is truly tired, red in a rage
    [-17, 5].forEach((dx) => { NB.ell(x + dx, y - 40, 8, look && w.g.on <= 0 ? 4 : 8, '#0e0a14', 1, 0, 1); NB.ell(x + dx + lx, y - 40 + ly, 3.4, look && w.g.on <= 0 ? 2 : 3.4, ec, 5, 0, 1); });
    if (w.g && w.g.on > 0) for (let j = 1; j < 9; j++) NB.rect(Math.round(x - 20 - j * 13), Math.round(y - 36 + j * 9), 2, 2, '#ff5a4a', 5, 0, 1);      // his look falls on your arm
    if (d.st === 'tire') { const u = (t * 0.7) % 1; NB.ell(x + 36, y - 70 - u * 26, 5 + u * 5, 4 + u * 4, '#8a90c0', 3, 0, 1); } }
  function cat(NB, G, w, t, mood) { const x = 80, y = 352 + (w.cramp > 0 ? 6 : 0), id = G.id(), c = '#e89a4a', weak = w.sta < WEAK && w.cramp <= 0;
    NB.poly([[x - 60, 440], [x - 44, y + 30], [x + 30, y + 26], [x + 52, 440]], c, (px, py) => (Math.floor(px / 9) % 3 === 0 ? 2 : 3), id, 1); NB.ell(x, y, 34, 30, c, (px, py, nx, ny) => (ny < -0.5 ? 4 : Math.abs(nx) > 0.5 && Math.floor(py / 6) % 2 ? 2 : 3), id, 1);
    [-1, 1].forEach((sd) => NB.poly([[x + sd * 30, y - 14], [x + sd * 26, y - 44], [x + sd * 8, y - 26]], c, 3, id, 1)); NB.outline(id); [-1, 1].forEach((sd) => NB.poly([[x + sd * 25, y - 18], [x + sd * 23, y - 36], [x + sd * 13, y - 25]], '#f0a8b0', 4, 0, 1));
    NB.ell(x + 6, y + 10, 16, 11, '#f4e4d0', 5, 0, 1); NB.poly([[x + 2, y + 3], [x + 10, y + 3], [x + 6, y + 8]], '#e8707a', 4, 0, 1);
    if (mood === 'joy' || mood === 'dizzy' || mood === 'sad' || mood === 'fear') B.eyes(NB, x + 6, y - 7, 5, 20, mood, { skin: c, skinSh: 3, id }); else [-1, 1].forEach((sd) => { NB.ell(x + 6 + sd * 11, y - 7, 6, mood === 'strain' ? 3 : 6.5, '#e8f08a', 5, 0, 1); NB.ell(x + 8 + sd * 11, y - 7, 2, mood === 'strain' ? 2.6 : 5.5, 'ink', 1, 0, 1); if (mood === 'strain') NB.line(x + 6 + sd * 5, y - 15, x + 6 + sd * 17, y - 12, '#7a4a1a', 2, 2, 0, 1); });
    [-1, 1].forEach((sd) => { NB.line(x + 6 + sd * 10, y + 9, x + 6 + sd * 34, y + 6, 'white', 5, 1, 0, 1); NB.line(x + 6 + sd * 10, y + 12, x + 6 + sd * 32, y + 15, 'white', 5, 1, 0, 1); });
    if (weak) for (let j = 0; j < 2; j++) { const u = (t * 1.4 + j * 0.5) % 1; NB.ell(x + 40 + j * 9, y - 20 + u * 26, 2, 3, '#9adcff', 5, 0, 1); } }
  function draw(G, w, g, NB) { const L = w.L; if (!L) return; const t = w.t, end = G.mode !== 'play' && G.mode !== 'title' && G.mode !== 'clear', lost = end && !G.won, weak = w.sta < WEAK; G.mood.night = 0;
    // the candle on the table burns down with the time that is left
    const left = clamp(1 - G.rt / Math.max(1, G.limit), 0, 1), ch = 10 + left * 46; NB.rect(172, Math.round(434 - ch), 16, Math.round(ch), '#f4ecd8', (px) => (px > 182 ? 3 : 4), G.id(), 1); if (!lost) { NB.ell(180, 434 - ch - 8 + Math.sin(t * 11) * 0.6, 4, 8 + Math.sin(t * 17) * 1, '#ffb03a', 5, 0, 1); NB.ell(180, 434 - ch - 6, 2, 4, '#fff8d0', 5, 0, 1); }
    death(NB, G, w, t, lost); cat(NB, G, w, t, lost ? 'sad' : w.cramp > 0 ? 'dizzy' : w.joy > 0 || (end && G.won) ? 'joy' : w.hurtT > 0 ? 'fear' : w.p > 0.6 ? 'strain' : null);
    // the two arms and the grip: the cat's from the left, Death's bones from the right; the cat's arm shakes when it is weak, which is what he looks for
    const jit = weak && w.cramp <= 0 ? Math.sin(t * 70) * 2.5 : 0, [fx, fy0] = FIST(w.pos), fy = fy0 + jit, aid = G.id();
    NB.line(120, 430, fx - 4, fy + 4, '#e89a4a', 3, 15, aid, 1); NB.outline(aid); NB.line(246, 430, fx + 6, fy + 2, '#e8e4d4', 4, 5, 0, 1); NB.line(250, 432, fx + 9, fy + 6, '#e8e4d4', 3, 4, 0, 1); NB.ell(246, 430, 6, 5, '#e8e4d4', 4, 0, 1);
    const hid = G.id(); NB.ell(fx - 3, fy, 13, 11, '#e89a4a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), hid, 1); NB.outline(hid); for (let j = 0; j < 4; j++) NB.rect(Math.round(fx + 4), Math.round(fy - 9 + j * 5), 10, 3, '#e8e4d4', j % 2 ? 4 : 5, 0, 1);
    if (w.p > 0.9 && w.cramp <= 0) for (let j = 0; j < 3; j++) NB.rect(Math.round(fx - 18 - j * 6 + Math.sin(t * 30 + j) * 2), Math.round(fy - 4 + j * 5), 5, 1, 'white', 5, 0, 1);
    [[106, 1], [254, -1]].forEach(([mx, sd]) => { NB.rect(mx - 14, 424, 28, 8, sd > 0 ? '#7a2a2a' : '#3a5a3a', 3, 0, 1); NB.rect(mx - 12, 422, 24, 3, sd > 0 ? '#c84a4a' : '#6ab86a', 5, 0, 1); });      // where a hand ends up: red is yours, green is his
    // your strength: the red end is where the arm shakes
    NB.rect(58, 590, 244, 16, '#100c1c', 1, 0, 1); NB.rect(60, 592, Math.round(240 * WEAK), 12, '#4a1a1a', 2, 0, 1); NB.rect(60, 592, Math.round(240 * clamp(w.sta, 0, 1)), 12, w.cramp > 0 ? '#8a8a9a' : weak ? (Math.floor(t * 10) % 2 ? '#ffffff' : '#ff4a3a') : '#7cf08a', 4, 0, 1);
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: the name over the game playing itself, five lives to pick ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 150]);
  function title(G, w, NB) { NB.rect(14, 44, 332, 58, '#100c1c', (px, py) => (py < 47 || py > 98 ? 3 : 1), 0, 1); HD.big(NB, "DEATH'S", 180, 50, 22, '#c8a0ff'); HD.big(NB, 'ARM WRESTLE', 180, 74, 22, '#ffe86a');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 3 : 4), id, 1); NB.outline(id);
      HD.digits(NB, String(i + 5), x, y - 18, 3, open ? '#2a2a3a' : '#5a5470', 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 17, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); }); }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface: paws for tries, pins won ----------
  function hud(G, w, ui) { ui.box(0, 0, W, 22, 'rgba(14, 10, 26, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 8 + i * 17, c = on ? '#e89a4a' : '#3a3048'; ui.px(x + 2, 10, 8, 7, c); ui.px(x, 6, 3, 3, c); ui.px(x + 4, 4, 3, 3, c); ui.px(x + 8, 6, 3, 3, c); }
    ui.text('LIFE ' + (G.level + 4) + ': ' + G.got + ' OF ' + G.goal + ' PINS', 352, 8, '#ffe8c0', 'r'); ui.text('YOUR STRENGTH', 180, 610, w.sta < WEAK ? '#ff6a5a' : '#c8d8c0');
    if (w.startT < 2.2 && G.mode === 'play') { ui.box(70, 236, 220, 36, 'rgba(14, 10, 26, 0.86)', '#c8a0ff'); ui.text('FOR LIFE ' + (G.level + 4), 180, 243, '#ffd23a'); ui.text(w.L.name, 180, 257, '#ffffff'); }
    const line = (a, b2, c) => { ui.box(20, 500, 320, b2 ? 32 : 18, 'rgba(14, 10, 26, 0.82)'); ui.text(a, 180, 505, '#ffffff'); if (b2) ui.text(b2, 180, 518, c); };
    if (G.mode === 'play' && w.startT > 2.2 && w.startT < 13) { if (G.level === 1) line('TAP TO PUSH. EVERY TAP COSTS STRENGTH', 'REST WHILE HE PUSHES. PUSH WHEN HE SAGS', '#7cf08a'); if (G.level === 2) line('HE PRETENDS TO SAG. WATCH HIS EYES:', 'DIM EYES ARE REAL, GOLD EYES ARE A TRICK', '#ffd84a'); if (G.level === 3) line('WHEN HE LOOKS AT YOUR ARM', 'IT MUST NOT SHAKE: KEEP SOME STRENGTH', '#ff8a7a'); } }
  function clearPanel(G, w, ui) { ui.box(50, 116, 260, 104, 'rgba(14, 10, 26, 0.88)', '#c8a0ff'); ui.text('LIFE ' + (G.level + 4) + ' WON BACK', 180, 128, '#ffd23a'); ui.big(w.L.name, 180, 142, 16, '#e8d8ff', '#b88aff');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 178, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 204, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 100, 300, 124, 'rgba(14, 10, 26, 0.9)', '#c8a0ff');
    if (G.won) { ui.big('NINE LIVES', 180, 112, 22, '#fff4c8', '#ffb31a'); ui.big('AGAIN', 180, 138, 22, '#fff4c8', '#ffb31a'); } else { ui.big('DEATH WINS', 180, 112, 22, '#ffc0b4', '#ec5550'); ui.big('THIS TIME', 180, 138, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 174, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 198, '#ffffff'); }

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {}; const g = w.g; return { L: w.L, pos: w.pos, p: w.p, sta: w.sta, cramp: w.cramp, st: w.d.st, t: w.d.t, ev: w.d.ev, tell: tell(w), dim: dim(w), ready: w.startT >= 1.2, seed: S.seed || 1, gl: { tell: !!g && g.on <= 0 && g.t < 0.6, on: !!g && g.on > 0 } }; }
  // a player: sees Death `delay` seconds late and takes a share of his pretending for the real thing; pushes hard while he is tired, holds while he pushes
  // (less when its own strength is low), rests before he looks, and cannot tap faster than once every `gap` frames
  function player(delay, fooled, gap) { const me = { hist: [], last: -99, tap: false }; return (o, f) => { if (!o.L) return { down: false }; me.hist.push(o); if (me.hist.length > 60) me.hist.shift();
    if (me.tap) { me.tap = false; return { down: false, x: 180, y: 560 }; } if (!o.ready || o.cramp > 0) return { down: false };
    const s = me.hist[Math.max(0, me.hist.length - 1 - Math.round(delay * 60))]; let st = s.st; if (st === 'feint') st = fooled && HD.hash(s.ev * 5.3 + o.seed * 2.1, 7) < fooled && s.t > 0.4 ? 'tire' : 'push';
    // rest while he pushes (hold a little only when nearly pinned), push for all it is worth while he is tired, and never tap the last strength away
    let want = st === 'tire' ? 1.4 : o.pos < -0.55 && o.sta > 0.3 ? 1.0 : 0;
    if ((s.gl.tell || s.gl.on) && o.sta < 0.3 && o.pos > -0.7) want = 0;
    if (o.sta < 0.09) want = 0;
    if (o.p >= want - 0.2 || f - me.last < gap) return { down: false };
    me.last = f; me.tap = true; return { down: true, x: 180, y: 560 }; }; }
  const intended = player(0, 0, 4);

  window.Stage.run({
    slug: 'deaths-arm-wrestle', quickRetry: true, freshRuns: true, title: "Death's Arm Wrestle", world: { W, H }, scales: [1], night: true, lives: 3, vig: false,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#c8a0ff', text: '#ffd23a', panel: 'rgba(14, 10, 26, 0.86)' }, timeMsg: 'THE CANDLE IS OUT!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 34, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'tap', x: 180, y: 570 },
    observe, intended, policies: { person25: player(0.25, 0.15, 7), person40: player(0.4, 0.4, 8), person60: player(0.6, 0.7, 9) },
  });
})();
