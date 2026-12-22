// Sock Monster (Invented Worlds, rank #11, built ninth, 22 Dec 2026): under the bed at night lives the sock monster, and you are the
// house mouse who feeds it. Drag a sock towards its mouth and let go: the sock flies to where you aimed, so aim ahead of the waddling
// mouth. It eats socks in pairs: the second sock must match the one in its mouth. An odd one makes it sneeze everything back.
// Card and look: games/sock-monster/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, SLOTS = [[78, 556], [180, 540], [282, 556]], AMP = 2.6, FX0 = 24, FX1 = 336, FY0 = 170, BASKET = [40, 452], BR = 34, PAWY = 404, HOP = 0.35;

  // ---------- the five nights: each adds one thing ----------
  const LV = [
    { name: 'FIRST PAIRS', par: 24, kinds: 2, goal: 6, speed: 36, seg: [1.8, 3.4], hunger: 26 },
    { name: 'LAUNDRY DAY', par: 32, kinds: 3, goal: 8, speed: 58, seg: [1.3, 2.8], hunger: 17 },
    { name: 'THE CAT', par: 38, kinds: 3, goal: 9, speed: 62, seg: [1.3, 2.8], hunger: 12, cat: true },
    { name: 'THE LITTLE ONE', par: 40, kinds: 3, goal: 10, speed: 62, seg: [1.3, 2.8], hunger: 9.5, baby: true },
    { name: 'MIDNIGHT FEAST', par: 50, kinds: 4, goal: 12, speed: 72, seg: [1.2, 2.6], hunger: 8.8, cat: true, baby: true },
  ];
  const KIND = [{ c: '#e8483a', n: 'plain' }, { c: '#4a8ae8', n: 'stripes' }, { c: '#f0c83a', n: 'dots' }, { c: '#4ac86a', n: 'zigzag' }];
  const FT = (sx, sy, tx, ty) => 0.38 + Math.hypot(tx - sx, ty - sy) / 1100;      // how long a sock flies
  // where a monster's mouth will be T seconds from now, if its walk goes on one way for st more seconds and then turns
  function ahead(m, T, st) { let x = m.x, dir = m.dir; for (let t = Math.max(0, m.sneeze || 0); t < T; t += 1 / 60) { st -= 1 / 60; if (st <= 0) { dir = -dir; st = 99; } x += dir * m.speed / 60; if (x < m.x0) { x = m.x0; dir = 1; } if (x > m.x1) { x = m.x1; dir = -1; } } return x; }
  // the cat's paw: where it is `a` seconds from now (null while it is away). It waits, shows its shadow for 0.8 s, then sweeps across in 0.9 s
  function pawX(p, a) { let st = p.st, t = p.t + a; if (st === 'wait') { if (t < p.wait) return null; t -= p.wait; st = 'warn'; } if (st === 'warn') { if (t < 0.8) return null; t -= 0.8; st = 'sweep'; } if (t > 0.9) return null; const u = t / 0.9; return p.dir > 0 ? -50 + u * 460 : 410 - u * 460; }

  // ---------- sounds (all above 300 Hz, for a phone speaker) ----------
  S.defineSfx('toss', [{ type: 'noise', at: 0, dur: 0.09, vol: 0.07, bp: 2400, q: 1 }, { type: 'triangle', f0: 620, f1: 980, at: 0, dur: 0.09, vol: 0.05 }]);
  S.defineSfx('nom', [{ type: 'square', f0: 520, f1: 380, at: 0, dur: 0.07, vol: 0.06 }]);
  S.defineSfx('pair', [{ type: 'triangle', f0: 1047, f1: 1047, at: 0, dur: 0.08, vol: 0.07 }, { type: 'triangle', f0: 1568, f1: 1568, at: 0.08, dur: 0.12, vol: 0.07 }, { type: 'square', f0: 480, f1: 360, at: 0, dur: 0.08, vol: 0.05 }]);
  S.defineSfx('burp', [{ type: 'sawtooth', f0: 340, f1: 520, at: 0, dur: 0.22, vol: 0.07 }, { type: 'square', f0: 420, f1: 320, at: 0.2, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('achoo', [{ type: 'triangle', f0: 700, f1: 1500, at: 0, dur: 0.22, vol: 0.06 }, { type: 'noise', at: 0.22, dur: 0.3, vol: 0.16, bp: 1800, q: 0.7 }, { type: 'square', f0: 900, f1: 420, at: 0.22, dur: 0.2, vol: 0.06 }]);
  S.defineSfx('flop', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.06, bp: 900, q: 1 }]);
  S.defineSfx('growl', [{ type: 'sawtooth', f0: 420, f1: 330, at: 0, dur: 0.4, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.4, vol: 0.1, bp: 700, q: 0.8 }]);
  S.defineSfx('meow', [{ type: 'triangle', f0: 760, f1: 1180, at: 0, dur: 0.12, vol: 0.06 }, { type: 'triangle', f0: 1180, f1: 820, at: 0.12, dur: 0.18, vol: 0.06 }]);
  S.defineSfx('swat', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.12, bp: 1500, q: 0.8 }, { type: 'square', f0: 600, f1: 380, at: 0, dur: 0.1, vol: 0.05 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, hand: [-1, -1, -1], refill: [0, 0, 0], air: [], floor: [], spray: [], parts: [], mons: [], paw: null, hunger: 1, combo: 0, stun: 0, sel: -1, aim: null, fed: 0, sneezes: 0, demoOver: false, startT: 0, dry: 0, roar: 0, px: 0, py: 0 }; }
  function kind(G, w) { const K = w.L.kinds; let k = Math.min(K - 1, Math.floor(G.rnd(0, K))); const need = w.mons.map((m) => m.odd).filter((o) => o >= 0);
    // mercy: when a mouth waits for a sock that is nowhere in the hand, the second new sock at the latest is the one it waits for
    if (need.length && !need.some((o) => w.hand.includes(o) || w.air.some((s) => s.k === o))) { if (need.includes(k)) w.dry = 0; else if (++w.dry >= 2) { k = need[0]; w.dry = 0; } } else w.dry = 0;
    return k; }
  function level(G, w, n) {
    const L = LV[n - 1]; w.L = L; G.goal = L.goal; G.limit = 90; w.startT = 0; w.air = []; w.floor = []; w.spray = []; w.parts = []; w.hunger = 1; w.combo = 0; w.stun = 0; w.sel = -1; w.aim = null; w.fed = 0; w.sneezes = 0; w.demoOver = false; w.dry = 0; w.roar = 0;
    w.mons = [{ big: true, x: 180, y: 236, dir: G.rnd(0, 1) < 0.5 ? -1 : 1, speed: L.speed, segT: G.rnd(L.seg[0], L.seg[1]), x0: 66, x1: 294, R: 30, odd: -1, belly: 0, pts: 0, sneeze: 0, chew: 0, burp: 0 }];
    if (L.baby) w.mons.push({ big: false, x: 110, y: 322, dir: 1, speed: Math.round(L.speed * 1.3), segT: G.rnd(1, 2), x0: 50, x1: 310, R: 23, odd: -1, belly: 0, pts: 0, sneeze: 0, chew: 0, burp: 0 });
    w.paw = L.cat ? { st: 'wait', t: 0, wait: G.rnd(3, 4.5), dir: G.rnd(0, 1) < 0.5 ? -1 : 1 } : null;
    w.hand = [-1, -1, -1]; for (let i = 0; i < 3; i++) { w.hand[i] = kind(G, w); w.refill[i] = 0; }
    if (w.hand[0] !== w.hand[1] && w.hand[1] !== w.hand[2] && w.hand[0] !== w.hand[2]) w.hand[2] = w.hand[0];      // the first hand always holds a pair
    G.repaint();
  }
  function puff(G, w, x, y, c, n) { for (let i = 0; i < (n || 10); i++) { const a = G.rnd(0, TAU), v = G.rnd(30, 110); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.3, 0.6), c }); } }
  // the aim: the sock flies to the sock's place plus the drag, 2.6 times as far
  function target(w, x, y) { const dx = x - w.px, dy = y - w.py; if (Math.hypot(dx, dy) < 10 || dy > -6) return null; const [sx, sy] = SLOTS[w.sel]; return { x: clamp(sx + dx * AMP, FX0, FX1), y: clamp(sy + dy * AMP, FY0, sy - 30) }; }
  function throwSock(G, w, i, a) { const [sx, sy] = SLOTS[i]; w.air.push({ k: w.hand[i], x0: sx, y0: sy, x1: a.x, y1: a.y, t: 0, T: FT(sx, sy, a.x, a.y), gx: sx, gy: sy }); w.hand[i] = -1; w.refill[i] = 0.45; w.tossT = 0.25; G.sfx('toss'); }
  function miss(G, w, x, y) { if (w.combo > 1 && G.mode === 'play') G.float('COMBO LOST', x, y - 14, 'red'); w.combo = 0; }
  function land(G, w, s) { s.done = true;
    if (Math.hypot(s.x1 - BASKET[0], s.y1 - BASKET[1]) < BR) { puff(G, w, BASKET[0], BASKET[1] - 8, '#e8d8b8', 5); w.basketT = 0.3; G.sfx('flop'); return; }      // into the laundry basket: put away, nothing lost
    let best = null, bd = 1e9; for (const m of w.mons) { if (m.sneeze > 0) continue; const dx = Math.abs(s.x1 - m.x), dy = Math.abs(s.y1 - m.y); if (dx <= m.R && dy <= m.R + 12 && dx < bd) { bd = dx; best = m; } }
    if (!best) { w.floor.push({ x: s.x1, y: s.y1, k: s.k, life: 1.4 }); miss(G, w, s.x1, s.y1); G.sfx('flop'); return; }
    feed(G, w, best, s.k); }
  function endPay(G, w) { const sp = Math.max(0, Math.round((w.L.par * 2 - G.rt) * 10)); G.add(sp); if (sp) G.float('FAST +' + sp, 180, 512, 'cream'); if (G.hurtLv === 0) { G.add(100); G.float('NEVER HUNGRY +100', 180, 488, 'gold'); } }
  function feed(G, w, m, k) { const play = G.mode === 'play';
    if (m.odd < 0) { m.odd = k; m.chew = 0.25; G.sfx('nom'); return; }      // the first sock of a pair: it waits for its twin
    if (m.odd !== k) { sneeze(G, w, m, k); return; }
    m.odd = -1; m.belly += 1; m.chew = 0.5; w.fed += 1; w.combo = Math.min(5, w.combo + 1); w.hunger = Math.min(1, w.hunger + 0.3); const pts = 100 * w.combo; m.pts += pts; G.sfx('pair'); puff(G, w, m.x, m.y, '#ffe86a');
    if (play) { G.add(pts, m.x, m.y - 50); G.callout(w.combo > 1 ? 'PAIR X' + w.combo + '!' : 'PAIR!', w.combo > 2 ? 'gold' : 'green'); }
    if (m.belly >= 3) { m.belly = 0; m.pts = 0; m.burp = 0.7; w.hunger = Math.min(1, w.hunger + 0.25); G.sfx('burp'); if (play) G.float('BURP! SAFE', m.x, m.y - 74, 'gold'); }      // three pairs go down for good
    if (play) { if (G.got + 1 >= G.goal) endPay(G, w); G.gain(1); } else if (w.fed >= w.L.goal) w.demoOver = true; }
  // an odd sock: it sneezes back every pair it has not swallowed for good, and their points go with them
  function sneeze(G, w, m, k) { const play = G.mode === 'play', lost = m.belly, n = lost * 2 + 2; w.sneezes += 1; w.fed -= lost; m.belly = 0; m.sneeze = 0.9; w.stun = 0.7; w.combo = 0; G.shake(4, 0.3); G.sfx('achoo');
    for (let i = 0; i < n; i++) w.spray.push({ x: m.x, y: m.y, vx: G.rnd(-110, 110), vy: G.rnd(160, 330), k: i === 0 ? k : i === 1 ? m.odd : Math.min(w.L.kinds - 1, Math.floor(G.rnd(0, w.L.kinds))), life: 1.2, r: G.rnd(0, TAU), vr: G.rnd(-9, 9) });
    puff(G, w, m.x, m.y + 6, '#e8f4ff', 16); m.odd = -1;
    if (play) { G.got = Math.max(0, G.got - lost); if (m.pts) { G.score = Math.max(0, G.score - m.pts); G.float('-' + m.pts, m.x, m.y - 50, 'red'); } G.callout('ODD SOCK! ACHOO!', 'red'); } m.pts = 0; }
  function stepBits(G, w, dt) {
    for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    for (const q of w.spray) { q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.life -= dt; if (q.x < 10 || q.x > 350) q.vx = -q.vx; } w.spray = w.spray.filter((q) => q.life > 0 && q.y < 640);
    for (const q of w.floor) q.life -= dt; w.floor = w.floor.filter((q) => q.life > 0);
    for (const m of w.mons) { m.chew = Math.max(0, m.chew - dt); m.burp = Math.max(0, m.burp - dt); }
    w.stun = Math.max(0, w.stun - dt); w.roar = Math.max(0, w.roar - dt); w.tossT = Math.max(0, (w.tossT || 0) - dt); w.basketT = Math.max(0, (w.basketT || 0) - dt);
  }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; w.startT += dt; if (!L) return; stepBits(G, w, dt); const play = G.mode === 'play';
    // its hunger: every pair feeds it; when it runs out it takes a life
    w.hunger -= dt / L.hunger; if (w.hunger <= 0) { w.hunger = 0.6; w.roar = 0.9; G.sfx('growl'); G.shake(5, 0.4); if (play) G.hurt('STARVING!'); }
    // the waddle: one way for a while, a hop (the tell), then the other way; it stands still while it sneezes
    for (const m of w.mons) { if (m.sneeze > 0) { m.sneeze -= dt; continue; } m.segT -= dt; if (m.segT <= 0) { m.dir = -m.dir; m.segT = G.rnd(L.seg[0], L.seg[1]); } m.x += m.dir * m.speed * dt; if (m.x < m.x0) { m.x = m.x0; m.dir = 1; } if (m.x > m.x1) { m.x = m.x1; m.dir = -1; } }
    const p = w.paw; if (p) { p.t += dt; if (p.st === 'wait' && p.t >= p.wait) { p.st = 'warn'; p.t = 0; G.sfx('meow'); } else if (p.st === 'warn' && p.t >= 0.8) { p.st = 'sweep'; p.t = 0; } else if (p.st === 'sweep' && p.t >= 0.9) { p.st = 'wait'; p.t = 0; p.wait = G.rnd(2.6, 4.4); p.dir = G.rnd(0, 1) < 0.5 ? -1 : 1; } }
    for (let i = 0; i < 3; i++) if (w.hand[i] < 0 && (w.refill[i] -= dt) <= 0) w.hand[i] = kind(G, w);
    // the thumb: press on (or near) a sock, drag towards the mouth, let go
    if (w.stun > 0) { w.sel = -1; w.aim = null; }
    else { if (I.pressed) { w.sel = -1; if (I.y > 430) { let bd = 1e9; SLOTS.forEach(([sx, sy], i) => { const d = Math.hypot(I.x - sx, I.y - sy); if (w.hand[i] >= 0 && d < bd) { bd = d; w.sel = i; } }); } w.px = I.x; w.py = I.y; }
      if (w.sel >= 0 && I.down) w.aim = target(w, I.x, I.y);
      if (I.released && w.sel >= 0) { const a = target(w, I.x, I.y); if (a && w.hand[w.sel] >= 0) throwSock(G, w, w.sel, a); w.sel = -1; w.aim = null; } }
    // socks in the air; the cat's paw bats away what crosses its lane while it sweeps
    const px = p && p.st === 'sweep' ? pawX(p, 0) : null;
    for (const s of w.air) { s.t += dt; const u = Math.min(1, s.t / s.T); s.gx = s.x0 + (s.x1 - s.x0) * u; s.gy = s.y0 + (s.y1 - s.y0) * u;
      if (px !== null && Math.abs(s.gx - px) < 36 && Math.abs(s.gy - PAWY) < 30) { s.done = true; w.spray.push({ x: s.gx, y: s.gy - 30, vx: p.dir * 260, vy: -60, k: s.k, life: 0.8, r: 0, vr: 14 }); miss(G, w, s.gx, s.gy - 30); G.sfx('swat'); if (play) G.float('SWIPED!', s.gx, s.gy - 44, 'red'); continue; }
      if (s.t >= s.T) land(G, w, s); }
    w.air = w.air.filter((s) => !s.done);
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; stepBits(G, w, dt); }

  // ---------- drawing ----------
  // a sock: cuff, leg, heel, toe and foot, with its kind's pattern (plain, stripes, dots, zigzag), so colour is never the only cue
  function sock(NB, x, y, k, s, id, em) { const c = KIND[k].c, R = Math.round, e = em ? 1 : 0;
    NB.rect(R(x - 5 * s), R(y - 10 * s), R(9 * s), R(14 * s), c, (px) => (px > x + s ? 4 : 3), id, e);
    NB.ell(x + 3 * s, y + 6 * s, 8.5 * s, 4.6 * s, c, (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id, e);
    NB.rect(R(x - 6 * s), R(y - 12 * s), R(11 * s), Math.max(2, R(3 * s)), 'white', 4, id, e);
    NB.ell(x + 9.4 * s, y + 6.4 * s, 2.8 * s, 3.4 * s, 'white', 4, id, e); NB.ell(x - 3.6 * s, y + 5 * s, 2.6 * s, 2.6 * s, 'white', 4, id, e);
    if (k === 1) for (let j = 0; j < 3; j++) NB.rect(R(x - 5 * s), R(y - 7 * s + j * 4 * s), R(9 * s), Math.max(1, R(1.6 * s)), '#e8f0ff', 5, id, e);
    if (k === 2) [[-3, -6], [1, -3], [-2, 0], [4, 5], [0, 7]].forEach(([a, c2]) => NB.ell(x + a * s, y + c2 * s, 1.5 * s, 1.5 * s, '#8a4a10', 2, id, e));
    if (k === 3) for (let j = 0; j < 4; j++) NB.line(x - 4 * s, y - 7 * s + j * 3.4 * s + (j % 2 ? 0 : 1.6 * s), x + 3 * s, y - 7 * s + j * 3.4 * s + (j % 2 ? 1.6 * s : 0), '#16502a', 2, Math.max(1, R(1.3 * s)), id, e);
    NB.outline(id); }
  // under the bed: the slats and the hanging blanket above, the far wall with its night-light, floorboards running to the wall, lost things
  function paint(G, w, b, g, s) { if (!w.L) return;
    g.rect(0, 0, W, 196, '#2e2a52', (px, py) => (py > 120 && py < 150 ? 3 : 2), 0);
    g.rect(0, 150, W, 46, '#5a4a6a', (px, py) => (py < 154 ? 5 : py > 190 ? 1 : py > 182 ? 2 : 3), 0);      // the skirting board
    let y = 196, hgt = 8, r = 0; while (y < H) { const y0 = y, off = (r * 53) % 96, rr = r; g.rect(0, y0, W, hgt, '#7a563e', (px, py) => (py === y0 ? 1 : ((px + off) % 96) < 2 ? 1 : HD.hash(px * 0.21 + rr * 9.7, 5) > 0.93 ? 2 : (rr % 3 === 1 ? 4 : 3)), 0); y += hgt; hgt = Math.round(hgt * 1.15 + 1); r++; }
    g.rect(0, 0, W, 92, '#4a3020', (px, py) => (Math.floor(px / 40) % 2 ? (py > 84 ? 1 : 2) : (px % 40 < 2 ? 1 : py > 84 ? 2 : 3)), 0);      // the bed's slats from below
    for (let x = -10; x < W; x += 36) g.ell(x + 18, 92, 20, 26, '#b8485e', (px, py, nx, ny) => (py < 92 ? -9 : ny > 0.72 ? 5 : (Math.floor((px + 400) / 6) % 2 ? 3 : 4)), 0);      // the blanket hanging over the edge
    g.rect(0, 86, W, 8, '#d86a7e', (px, py) => (py < 88 ? 5 : 4), 0);
    [[0, 22], [338, 22]].forEach(([x, wd], j) => { g.rect(x, 40, wd, 250, '#5a3a26', (px) => (px - x < 4 ? 4 : px - x > wd - 5 ? 1 : 3), 20 + j); g.rect(x - 2 + j * 0, 284, wd + 2, 10, '#3a2416', 2, 20 + j); b.outline(20 + j); });      // the bed's legs
    { const x = 180, yy = 134; g.rect(x - 9, yy - 4, 18, 22, '#e8e0d0', (px) => (px > x + 4 ? 3 : 4), 3); b.outline(3); g.poly([[x, yy - 9], [x + 3, yy], [x + 10, yy + 1], [x + 4, yy + 6], [x + 6, yy + 14], [x, yy + 9], [x - 6, yy + 14], [x - 4, yy + 6], [x - 10, yy + 1], [x - 3, yy]], '#ffe89a', 5, 0, 1); }      // the night-light: a star
    { const [x, yy] = BASKET; g.ell(x, yy + 14, 30, 9, '#2a1a14', 1, 0); g.rect(x - 26, yy - 14, 52, 30, '#c89a5a', (px, py) => ((Math.floor(px / 5) + Math.floor(py / 5)) % 2 ? 3 : 4), 4); g.ell(x, yy - 14, 26, 8, '#8a6030', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.74 ? 4 : 1), 4); b.outline(4); g.rect(x + 12, yy - 20, 8, 16, '#4a8ae8', (px, py) => (py % 4 < 1 ? 5 : 3), 5); g.rect(x + 11, yy - 22, 10, 3, 'white', 4, 5); b.outline(5); }      // the laundry basket
    { const x = 318, yy = 474; g.ell(x, yy + 6, 26, 8, '#2a1a14', 1, 0); g.ell(x, yy, 24, 11, '#e88aa8', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), 6); g.ell(x + 8, yy - 4, 14, 8, '#f4b8c8', (px, py, nx, ny) => (ny < 0 ? 5 : 4), 6); b.outline(6); g.ell(x - 10, yy + 1, 8, 5, '#5a2a3a', 1, 0); }      // a lost slipper
    { const x = 26, yy = 322; g.rect(x - 9, yy - 9, 18, 18, '#4ac8b8', (px, py) => (py < yy - 6 ? 5 : px > x + 5 ? 2 : 3), 7); b.outline(7); g.rect(x - 3, yy - 5, 6, 2, 'white', 5, 0); g.rect(x - 3, yy - 5, 2, 9, 'white', 5, 0); g.rect(x + 1, yy - 5, 2, 9, 'white', 5, 0); g.rect(x - 3, yy - 1, 6, 2, 'white', 5, 0); }      // a toy block
    g.ell(340, 244, 5, 5, '#6ad8ff', (px, py, nx, ny) => (nx - ny > 0.5 ? 5 : 3), 8); b.outline(8);      // a marble
    { const x = 236, yy = 618; g.ell(x, yy + 6, 14, 5, '#e8e0d0', (px, py, nx, ny) => (ny < 0 ? 5 : 3), 9); g.rect(x - 4, yy - 10, 8, 16, '#fff4d8', (px) => (px > x + 1 ? 3 : 4), 9); b.outline(9); }      // the mouse's candle stub
  }
  const HOUR = HD.hourKeys(0.2, 'night');
  function monster(NB, G, w, m, t, asleep, ate) { const k = m.big ? 1 : 0.68, R = Math.round, id = G.id(), sneezing = m.sneeze > 0, hungry = w.hunger < 0.25 && G.mode === 'play', col = hungry ? (m.big ? '#b85a9a' : '#b8887a') : (m.big ? '#8a5ad0' : '#3ab8a8');
    const hop = m.segT < HOP && !sneezing && !asleep ? Math.sin((HOP - m.segT) / HOP * Math.PI) * 9 * k : 0, bob = asleep ? Math.sin(t * 1.6) * 1.5 : Math.abs(Math.sin(t * 7 + m.x * 0.05)) * 2 * k, lean = sneezing ? (m.sneeze > 0.6 ? -7 : 5) * k : 0;
    const x = m.x, y = m.y - hop - bob + lean, wide = (sneezing && m.sneeze < 0.6) || m.burp > 0, open = asleep ? 3 * k : (wide ? 17 : m.chew > 0 ? 4 + Math.abs(Math.sin(t * 30)) * 7 : 11) * k;
    NB.ell(x, m.y + 54 * k, 44 * k, 8 * k, '#1a1224', 1, 0);
    [-1, 1].forEach((sd) => NB.ell(x + sd * 21 * k, m.y + 50 * k - (!asleep && !sneezing && Math.sin(t * 7 + (sd > 0 ? 0 : Math.PI)) > 0.3 ? 3 * k : 0), 13 * k, 6.5 * k, col, 2, id));
    NB.ell(x, y + 6 * k, 46 * k, 46 * k, col, (px, py, nx, ny) => { const row = Math.floor(py / Math.max(2, R(4 * k))) % 2; return ny < -0.55 ? (row ? 4 : 5) : nx * 0.4 - ny * 0.5 > 0.4 ? 4 : ny > 0.62 ? 2 : (row ? 3 : 4); }, id);      // a ball of knitted wool
    NB.outline(id);
    [-1, 1].forEach((sd, j) => sock(NB, x + sd * 37 * k, y - 30 * k, m.big ? j : 2 + j, 1.15 * k, G.id()));      // its ears are socks
    const mid = G.id(); NB.ell(x, y, m.R * 0.98, open, '#3a0a1c', (px, py, nx, ny) => (ny > 0.25 ? 2 : 1), mid); if (open > 6 * k) { NB.ell(x, y + open * 0.52, m.R * 0.6, open * 0.44, '#e8607a', 4, mid); [-1, 1].forEach((sd) => NB.rect(R(x + sd * m.R * 0.46 - 3 * k), R(y - open + 1), R(6 * k), R(Math.min(7 * k, open * 0.7)), 'white', 5, mid)); } NB.outline(mid);
    if (asleep) B.eyes(NB, x, y - 26 * k, 7 * k, 30 * k, 'calm', { blink: true, skin: col, skinSh: 3, id }); else B.eyes(NB, x, y - 26 * k, 7 * k, 30 * k, sneezing ? 'dizzy' : m.burp > 0 || ate ? 'joy' : hungry ? 'angry' : m.chew > 0 ? 'joy' : 'happy', { iris: '#2a1a3a', look: [m.dir * 0.6, 0.1], skin: col, skinSh: 3, id });
    for (let i = 0; i < 2; i++) NB.ell(x - 9 * k + i * 18 * k, y + 30 * k, 5 * k, 5 * k, i < m.belly ? '#ffd84a' : '#4a2a6a', i < m.belly ? 5 : 2, 0, i < m.belly ? 1 : 0);      // two buttons light up for the pairs it has not swallowed yet
    const lx = x + m.dir * 12 * k + Math.sin(t * 3) * 3, ly = y - 62 * k + Math.cos(t * 3) * 2; NB.line(x, y - 38 * k, lx, ly, col, 2, Math.max(1, R(2 * k)), 0); NB.ell(lx, ly, 4.5 * k, 4.5 * k, '#fff2a8', 5, 0, 1); NB.light(lx, ly + 40 * k, 100 * k, asleep ? 1.2 : 2.2);      // its glowing lure
    if (hungry && !sneezing) { const rr = 26 * k + (t * 30 % 14); NB.ell(x, y + 34 * k, rr, rr * 0.5, '#ff8a6a', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.86 ? 5 : -9), 0, 1); }      // a rumbling tummy
    if (ate && m.big) { const sid = G.id(); NB.ell(x + 16, y + 6, 22, 9, '#e88aa8', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), sid, 1); NB.ell(x + 26, y + 3, 11, 6, '#f4b8c8', 5, sid, 1); NB.outline(sid); }      // a lost game: your slipper in its mouth
    if (m.odd >= 0 && !ate) sock(NB, x + m.R * 0.7, y + 8 * k, m.odd, 1.5 * k, G.id(), 1);      // the sock it holds, waiting for its twin
    if (m.burp > 0) { const rr = 10 + (0.7 - m.burp) * 60; NB.ell(x, y - 6, rr, rr * 0.7, '#a8f08a', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.8 ? 5 : -9), 0, 1); }
    if (asleep) for (let j = 0; j < 3; j++) { const u = (t * 0.5 + j / 3) % 1; HD.big(NB, 'Z', x + 30 * k + u * 22, y - 40 * k - u * 40, 8 + u * 8, '#e8d8ff'); }
  }
  function mouse(NB, G, w, t, sad) { const x = 180, y = 606, id = G.id(), stun = w.stun > 0, aim = w.aim, lookx = aim ? clamp((aim.x - x) / 120, -1, 1) : Math.sin(t * 0.7) * 0.4, toss = (w.tossT || 0) > 0, grey = '#a8a8ba';
    NB.line(x + 12, y + 22, x + 34, y + 20, '#f0a0b0', 3, 2, id);
    NB.ell(x, y + 6, 17, 20, grey, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : ny > 0.5 ? 2 : 3), id); NB.ell(x, y + 10, 10, 13, '#ece6e6', 4, id);
    [-1, 1].forEach((sd) => { NB.ell(x + sd * 15, y - 28, 10, 10, grey, 3, id); NB.ell(x + sd * 15, y - 28, 6, 6, '#f0a0b0', 4, id); });
    NB.ell(x, y - 16, 15, 13, grey, (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 4 : 3), id);
    [-1, 1].forEach((sd) => NB.line(x + sd * 13, y + 1, x + sd * 22, y + (toss ? -16 : 9), grey, 3, 4, id));
    NB.outline(id);
    B.eyes(NB, x, y - 18, 3.4, 13, stun ? 'dizzy' : sad ? 'sad' : toss ? 'joy' : 'focus', { iris: '#1a1a2a', look: [lookx, -0.7], skin: grey, skinSh: 3, id }); NB.ell(x, y - 11, 2, 1.6, '#f0a0b0', 4, id); B.mouth(NB, x, y - 7, 6, stun || sad ? 'frown' : 'smile', { id });
    [-1, 1].forEach((sd) => { NB.line(x + sd * 4, y - 10, x + sd * 17, y - 12, 'white', 5, 1, 0); NB.line(x + sd * 4, y - 9, x + sd * 16, y - 6, 'white', 5, 1, 0); });
    if (stun) for (let j = 0; j < 3; j++) { const a = t * 6 + j * TAU / 3; NB.rect(Math.round(x + Math.cos(a) * 16), Math.round(y - 38 + Math.sin(a) * 5), 3, 3, '#ffe86a', 5, 0, 1); }
  }
  function catPaw(NB, G, p) {
    if (p.st === 'warn') { const x = p.dir > 0 ? 12 : W - 12, e = p.dir > 0 ? 4 : W - 20; NB.ell(x, PAWY, 30, 34, '#0e0a18', 1, 0); [0, 14].forEach((o) => { NB.ell(e + o, PAWY - 8, 4.5, 4, '#c8ff6a', 5, 0, 1); NB.rect(Math.round(e + o), PAWY - 11, 1, 6, '#101018', 1, 0); }); return; }
    if (p.st !== 'sweep') return; const x = pawX(p, 0); if (x === null) return; const id = G.id(), d = p.dir;
    NB.rect(Math.round(d > 0 ? x - 200 : x + 10), PAWY - 15, 190, 30, '#e8944a', (px, py) => (py < PAWY - 8 ? 4 : py > PAWY + 8 ? 2 : (Math.floor(px / 14) % 2 ? 3 : 2)), id);
    NB.ell(x, PAWY, 27, 22, '#f6eee2', (px, py, nx, ny) => (ny < -0.3 ? 5 : ny > 0.5 ? 3 : 4), id); NB.outline(id);
    for (let j = -1; j <= 1; j++) { NB.ell(x + d * 15, PAWY + j * 11, 6, 5, '#f6eee2', 5, id); NB.poly([[x + d * 19, PAWY + j * 11 - 2], [x + d * 30, PAWY + j * 11], [x + d * 19, PAWY + j * 11 + 2]], 'white', 5, 0, 1); }
    NB.light(x, PAWY, 60, 1.4);
  }
  function draw(G, w, g, NB) {
    const L = w.L; if (!L) return; const t = w.t, end = G.mode !== 'play' && G.mode !== 'title' && G.mode !== 'clear', asleep = (end && G.won) || G.mode === 'clear'; G.mood.night = 1; G.mood.hour = HOUR;
    NB.light(180, 250, 820, 1.7); NB.light(200, 592, 250, 2.0);      // the night-light on the wall lights the whole floor, the candle by the mouse the socks
    NB.ell(236, 604 + Math.sin(t * 9) * 0.6, 3, 5 + Math.sin(t * 13) * 0.8, '#ffd86a', 5, 0, 1); NB.ell(236, 606, 1.6, 2.6, '#fff8d8', 5, 0, 1);
    const p = w.paw; if (p && p.st === 'warn') catPaw(NB, G, p);
    for (const m of [...w.mons].sort((a, b2) => a.y - b2.y)) monster(NB, G, w, m, t, asleep, end && !G.won);
    for (const q of w.floor) sock(NB, q.x, q.y, q.k, 1.1, G.id(), q.life > 0.4 ? 1 : 0);
    if (p && p.st === 'sweep') catPaw(NB, G, p);
    if (w.basketT > 0) NB.ell(BASKET[0], BASKET[1] - 14, 28, 9, '#fff2a8', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.8 ? 5 : -9), 0, 1);
    SLOTS.forEach(([sx, sy], i) => { if (w.hand[i] < 0) return; const match = w.mons.some((m) => m.odd === w.hand[i]), up = w.sel === i ? 7 : Math.sin(t * 3 + i * 2) * 1.2;
      NB.ell(sx, sy + 18, 17, 5, '#1a1224', 1, 0); if (match) NB.ell(sx, sy + 17, 21, 8, '#7cf08a', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.72 ? (Math.sin(t * 6) > -0.3 ? 5 : 4) : -9), 0, 1);
      sock(NB, sx - 3, sy - up, w.hand[i], 1.7, G.id(), 1); });
    mouse(NB, G, w, t, end && !G.won);
    if (w.aim && w.sel >= 0) { const [sx, sy] = SLOTS[w.sel], hgt = 40 + Math.hypot(w.aim.x - sx, w.aim.y - sy) * 0.14; for (let q = 1; q < 10; q++) { const u = q / 10; NB.rect(Math.round(sx + (w.aim.x - sx) * u - 1), Math.round(sy + (w.aim.y - sy) * u - Math.sin(u * Math.PI) * hgt - 1), 3, 3, 'white', 5, 0, 1); }
      NB.ell(w.aim.x, w.aim.y, 12, 8, 'white', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.66 ? 5 : -9), 0, 1); NB.rect(Math.round(w.aim.x - 1), Math.round(w.aim.y - 1), 3, 3, '#ffe86a', 5, 0, 1); }
    for (const s of w.air) { const u = Math.min(1, s.t / s.T), yy = s.gy - Math.sin(u * Math.PI) * (40 + Math.hypot(s.x1 - s.x0, s.y1 - s.y0) * 0.14); NB.ell(s.gx, s.gy + 6, 8, 3, '#1a1224', 1, 0); sock(NB, s.gx, yy, s.k, 1.5 - u * 0.3, G.id(), 1); }
    for (const q of w.spray) sock(NB, q.x, q.y, Math.max(0, q.k), 1.2, G.id(), 1);
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    if (w.roar > 0) for (const m of w.mons) { const rr = 40 + (0.9 - w.roar) * 120; NB.ell(m.x, m.y, rr, rr * 0.7, '#ff6a5a', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.9 ? 5 : -9), 0, 1); }
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: the name over the game playing itself, five nights to pick ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 392]);
  function title(G, w, NB) {
    NB.rect(30, 98, 300, 62, '#141024', (px, py) => (py < 101 || py > 156 ? 3 : 1), 0); HD.big(NB, 'SOCK', 180, 101, 30, '#ff8a6a'); HD.big(NB, 'MONSTER', 180, 130, 26, '#c8a0ff');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 3 : 4), id, 1); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 18, 3, open ? '#3a2a5a' : '#5a5470', 1); if (open) sock(NB, x - 2, y + 2, i % 4, 0.8, G.id(), 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 17, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface: slippers for lives, its hunger, the pairs fed ----------
  function hud(G, w, ui) {
    ui.box(0, 0, W, 22, 'rgba(16, 12, 30, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 8 + i * 17; ui.px(x, 9, 13, 7, on ? '#e88aa8' : '#3a3048'); ui.px(x + 5, 5, 8, 6, on ? '#f4b8c8' : '#3a3048'); }
    const hz = clamp(w.hunger, 0, 1), low = hz < 0.25 && G.mode === 'play', blink = low && Math.floor(G.t * 6) % 2 === 0;
    ui.px(98, 7, 124, 8, '#1a1428'); ui.px(100, 9, 120, 4, '#3a3048'); ui.px(100, 9, Math.round(120 * hz), 4, low ? (blink ? '#ffffff' : '#ff5a4a') : '#7cf08a'); ui.px(86, 6, 9, 10, '#8a5ad0'); ui.px(88, 10, 5, 4, '#3a0a1c');
    if (low) ui.text('HUNGRY!', 160, 27, blink ? '#ffffff' : '#ff6a5a'); else if (w.combo > 1) ui.text('COMBO X' + w.combo, 160, 27, '#ffd23a');
    ui.text(G.got + ' OF ' + G.goal + ' PAIRS', 344, 8, '#ffe8c0', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 300, 220, 36, 'rgba(16, 12, 30, 0.86)', '#b88aff'); ui.text('NIGHT ' + G.level, 180, 307, '#ffd23a'); ui.text(w.L.name, 180, 321, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 11) { ui.box(40, 458, 280, 30, 'rgba(16, 12, 30, 0.72)'); ui.text('DRAG A SOCK TOWARDS ITS MOUTH', 180, 462, '#ffffff'); ui.text('IT EATS PAIRS: TWO THE SAME', 180, 475, '#7cf08a'); }
    if (G.level === 3 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(60, 458, 240, 18, 'rgba(16, 12, 30, 0.72)'); ui.text('THE CAT SWIPES: WAIT FOR ITS PAW', 180, 463, '#ffffff'); }
    if (G.level === 4 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(60, 458, 240, 18, 'rgba(16, 12, 30, 0.72)'); ui.text('TWO MOUTHS, TWO PAIRS AT ONCE', 180, 463, '#ffffff'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 334, 260, 104, 'rgba(16, 12, 30, 0.88)', '#b88aff'); ui.text('NIGHT ' + G.level + ' FED', 180, 346, '#ffd23a'); ui.big(w.L.name, 180, 360, 16, '#e8d8ff', '#b88aff');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 396, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 422, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 440, 300, 124, 'rgba(16, 12, 30, 0.9)', '#b88aff');
    if (G.won) { ui.big('FULL AND', 180, 452, 22, '#e8d8ff', '#b88aff'); ui.big('FAST ASLEEP', 180, 478, 22, '#fff4a8', '#ffb31a'); } else { ui.big('IT ATE', 180, 452, 22, '#ffc0b4', '#ec5550'); ui.big('YOUR SLIPPERS', 180, 478, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 514, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 538, '#ffffff'); }

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {}; return { L: w.L, hand: w.hand.slice(), stun: w.stun, air: w.air.length, hunger: w.hunger, sneezes: w.sneezes, demo: G.mode === 'title', seed: S.seed || 1, paw: w.paw ? { st: w.paw.st, t: w.paw.t, wait: w.paw.wait, dir: w.paw.dir } : null,
    mons: w.mons.map((m) => ({ x: m.x, y: m.y, dir: m.dir, speed: m.speed, segT: m.segT, x0: m.x0, x1: m.x1, R: m.R, odd: m.odd, belly: m.belly, sneeze: m.sneeze })) }; }
  // where to aim sock i so that it lands in mouth m: lead the mouth by the flight time (and by how late the thrower is)
  function aimAt(i, m, lead, knows) { const [sx, sy] = SLOTS[i], st = knows || m.segT < HOP ? m.segT : 99; let x = m.x, T = FT(sx, sy, x, m.y); for (let q = 0; q < 2; q++) { x = ahead(m, T + lead, st); T = FT(sx, sy, x, m.y); } return { x, y: m.y, T }; }
  function pawSafe(o, i, a, lead) { const p = o.paw; if (!p) return true; const [sx, sy] = SLOTS[i]; for (let t = 0; t <= a.T; t += 1 / 60) { const u = t / a.T, y = sy + (a.y - sy) * u; if (Math.abs(y - PAWY) > 36) continue; const x = sx + (a.x - sx) * u, px = pawX(p, lead + t); if (px !== null && Math.abs(x - px) < 46) return false; } return true; }
  // what to throw: finish a pair first; else open one, with a sock whose twin is in the hand; with nothing to do and a full hand, put a useless sock in the basket
  function pick(o, lead, knows) {
    const cnt = [0, 0, 0, 0]; o.hand.forEach((k) => { if (k >= 0) cnt[k]++; }); let best = null, any = false;
    if (o.demo && o.sneezes === 0) for (const m of o.mons) if (m.belly >= 2 && m.odd >= 0) { const i = o.hand.findIndex((k) => k >= 0 && k !== m.odd); if (i >= 0) { const a = aimAt(i, m, lead, knows); return { i, x: a.x, y: a.y }; } }      // the start screen shows one sneeze
    o.hand.forEach((k, i) => { if (k < 0) return; for (const m of o.mons) { let v; if (m.odd === k) v = 100 + m.belly; else if (m.odd < 0) v = 20 + (cnt[k] > 1 ? 30 : 0) - (o.mons.some((q) => q !== m && q.odd === k) ? 40 : 0); else continue; any = true;
      const a = aimAt(i, m, lead, knows); if (m.sneeze > a.T + lead || !pawSafe(o, i, a, lead)) continue; if (!best || v > best.v) best = { v, i, x: a.x, y: a.y }; } });
    if (best) return best; if (any || o.hand.some((k) => k < 0)) return null;
    const i = o.hand.findIndex((k) => !o.mons.some((m) => m.odd === k)); return { i: Math.max(0, i), x: BASKET[0], y: BASKET[1] };
  }
  // a player: sees, decides, and throws `delay` seconds later with a drag of three frames; a person also aims a little off and does not see a turn coming before the hop
  function player(delay, err, knows) { const me = { g: null, at: 0, ph: 0 }; return (o, f) => { if (!o.L) return { down: false };
    if (me.g) { const g = me.g, [sx, sy] = SLOTS[g.i]; if (o.hand[g.i] < 0 && me.ph === 0) { me.g = null; return { down: false }; } if (f < me.at) return { down: false }; const dx = (g.x - sx) / AMP, dy = (g.y - sy) / AMP; me.ph += 1;
      if (me.ph === 1) return { down: true, x: sx, y: sy }; if (me.ph === 2) return { down: true, x: sx + dx, y: sy + dy }; me.g = null; me.ph = 0; return { down: false, x: sx + dx, y: sy + dy }; }
    if (o.stun > 0 || o.air > 0) return { down: false };
    const wob = delay ? Math.sin(f * 0.29 + o.seed * 2.7) * delay * 0.5 : 0, p = pick(o, delay + wob + 2 / 60, knows); if (!p) return { down: false };
    me.g = { i: p.i, x: p.x + (err ? Math.sin(f * 0.37 + o.seed * 4.1) * err : 0), y: p.y }; me.at = f + Math.round(delay * 60); me.ph = 0; return { down: false }; }; }
  const intended = player(0, 0, true);

  window.Stage.run({
    slug: 'sock-monster', quickRetry: true, freshRuns: true, title: 'Sock Monster', world: { W, H }, scales: [1], night: true, lives: 3, vig: true,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#b88aff', text: '#ffd23a', panel: 'rgba(16, 12, 30, 0.86)' }, timeMsg: 'MORNING!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 34, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'drag', x: 180, y: 540, x2: 180, y2: 440 },
    observe, intended, policies: { person25: player(0.25, 7, false), person40: player(0.4, 11, false), person60: player(0.6, 15, false) },
  });
})();
