// Night Depot (toy, cycle 3): at night the trams leave their rails to graze; round them up on foot.
// You walk with a lantern (trams back away from it) and whistle (trams drift toward you). Eight trams, one depot, one night until dawn.
// The tram-ness is rules, not sprites: a tram is double-ended and can only drive along its own axis, it cannot stop or turn like an animal
// (momentum, a wide swing, a drift), its pole sparks and the sparks wake sleepers (noise costs), a waking rail captures a wandering tram and
// carries it the wrong way, and the old tram charges your lantern on its own timing. Escalation (status().step): 0 trams only, 1 buses
// join and honk, 2 the old tram wakes and charges, 3 the rails wake.
// VERSION 2: the whistle carries to the houses (much further and louder when no loose tram answers it), and sleeping houses score only on a won night.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, W = 360, H = 640, DT = 1 / 60, TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
  const angdiff = (a, b) => { let d = a - b; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  const F = { x0: 10, y0: 46, x1: 350, y1: 626 };           // the playfield: everything drawn is clipped to it
  const DAWN = 84, QUOTA = 5, NTRAM = 8, PENY = 552;
  const LANE = [40, 180, 320];                               // left alley, main street, right alley
  const LR = 84;                                              // the lantern's reach
  const WHISTLE_ANSWER = 230;                                 // a whistle is answered if a loose tram is this near
  const WH_HEARD = { r: 240, amt: 0.08 }, WH_BLIND = { r: 600, amt: 0.55 };      // how far it carries to the houses, and how much it stirs them
  const RECTS = [
    { x0: 70, y0: 46, x1: 148, y1: 296 }, { x0: 212, y0: 46, x1: 290, y1: 296 },
    { x0: 70, y0: 436, x1: 148, y1: 536 }, { x0: 212, y0: 436, x1: 290, y1: 536 },
    { x0: 70, y0: 536, x1: 148, y1: 544 }, { x0: 212, y0: 536, x1: 290, y1: 544 },
  ];
  const FOUNT = { x: 180, y: 368, r: 26 };
  const HOUSE_DEF = [
    { x0: 100, y0: 52, x1: 148, y1: 150, roof: 'wine', side: 1 }, { x0: 100, y0: 164, x1: 148, y1: 262, roof: 'rose', side: 1 },
    { x0: 212, y0: 52, x1: 260, y1: 150, roof: 'tent', side: -1 }, { x0: 212, y0: 164, x1: 260, y1: 262, roof: 'wood', side: -1 },
    { x0: 90, y0: 446, x1: 148, y1: 526, roof: 'paper', side: 1 }, { x0: 212, y0: 446, x1: 270, y1: 526, roof: 'wine', side: -1 },
  ];
  const LAMPS = [[148, 300], [212, 300], [148, 432], [212, 432], [66, 300], [294, 300], [66, 520], [294, 520], [180, 536]];
  const SPOTS = [[40, 110, PI / 2], [40, 230, PI / 2], [320, 140, PI / 2], [320, 250, PI / 2], [180, 90, PI / 2], [180, 215, PI / 2], [112, 350, 0], [250, 345, 0], [120, 412, 0], [290, 350, 0]];
  const KIND = {
    tram: { len: 34, wid: 14, r: 8, off: [-11, 0, 11], m: 1, lr: LR },
    old: { len: 38, wid: 15, r: 8.5, off: [-13, 0, 13], m: 1.7, lr: 46 },
    bus: { len: 40, wid: 18, r: 9.5, off: [-12, 0, 12], m: 2.2, lr: 70 },
  };
  const TRAMCOL = ['sp1', 'gold', 'sp3', 'sp4', 'sp2', 'red', 'toad', 'sp5'];

  // ---------- sounds (every one has energy above 400 Hz, so a phone speaker plays it) ----------
  const dsx = S.defineSfx;
  dsx('whistle', [{ type: 'sine', f0: 1100, f1: 2300, at: 0, dur: 0.32, vol: 0.08 }]);
  dsx('spark', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.07, bp: 3200, q: 2 }]);
  dsx('bang', [{ type: 'noise', at: 0, dur: 0.25, vol: 0.3, bp: 900, q: 0.6 }, { type: 'triangle', f0: 520, f1: 240, at: 0, dur: 0.2, vol: 0.14 }]);
  dsx('honk', [{ type: 'square', f0: 440, f1: 440, at: 0, dur: 0.22, vol: 0.09 }, { type: 'square', f0: 554, f1: 554, at: 0, dur: 0.22, vol: 0.07 }]);
  dsx('bell', [{ type: 'triangle', f0: 1318, f1: 1318, at: 0, dur: 0.3, vol: 0.12 }, { type: 'triangle', f0: 1760, f1: 1760, at: 0.02, dur: 0.26, vol: 0.06 }]);
  dsx('charge', [{ type: 'sawtooth', f0: 420, f1: 900, at: 0, dur: 0.5, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.5, vol: 0.12, bp: 1400, q: 0.7, att: 0.1 }]);
  dsx('shout', [{ type: 'sawtooth', f0: 700, f1: 520, at: 0, dur: 0.22, vol: 0.06 }]);
  dsx('rail', [{ type: 'sine', f0: 1480, f1: 1980, at: 0, dur: 0.4, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.06, bp: 4000, q: 1.5 }]);
  dsx('pen', [{ type: 'square', f0: 784, f1: 784, at: 0, dur: 0.07, vol: 0.08 }, { type: 'square', f0: 1175, f1: 1175, at: 0.07, dur: 0.1, vol: 0.08 }]);
  dsx('out', [{ type: 'square', f0: 660, f1: 440, at: 0, dur: 0.12, vol: 0.08 }, { type: 'square', f0: 440, f1: 330, at: 0.12, dur: 0.16, vol: 0.08 }]);
  dsx('stun', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.28, bp: 700, q: 0.6 }, { type: 'sawtooth', f0: 300, f1: 90, at: 0, dur: 0.3, vol: 0.12 }]);
  dsx('dawn', [523, 659, 784, 1047, 1319].map((f, i) => ({ type: 'square', f0: f, f1: f, at: i * 0.1, dur: 0.14, vol: 0.09 })));
  dsx('lose', [{ type: 'square', f0: 523, f1: 494, at: 0, dur: 0.2, vol: 0.1 }, { type: 'square', f0: 392, f1: 330, at: 0.22, dur: 0.22, vol: 0.1 }, { type: 'square', f0: 262, f1: 196, at: 0.46, dur: 0.5, vol: 0.1 }]);

  // ---------- geometry helpers ----------
  function rectDist(x, y, r) { const px = clamp(x, r.x0, r.x1), py = clamp(y, r.y0, r.y1); return hyp(x - px, y - py); }
  function push(cx, cy, rad, r) {      // circle against a rectangle: the push-out, or null
    const px = clamp(cx, r.x0, r.x1), py = clamp(cy, r.y0, r.y1); let dx = cx - px, dy = cy - py; const d2 = dx * dx + dy * dy;
    if (d2 >= rad * rad) return null;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); return { nx: dx / d, ny: dy / d, pen: rad - d }; }
    const l = cx - r.x0, rr = r.x1 - cx, t = cy - r.y0, b = r.y1 - cy, m = Math.min(l, rr, t, b);
    if (m === l) return { nx: -1, ny: 0, pen: l + rad }; if (m === rr) return { nx: 1, ny: 0, pen: rr + rad }; if (m === t) return { nx: 0, ny: -1, pen: t + rad }; return { nx: 0, ny: 1, pen: b + rad };
  }
  function pushAll(cx, cy, rad) {      // against every solid thing: the field edge, the blocks and the fountain; the strongest push
    let best = null; const cand = [];
    for (const r of RECTS) { const p = push(cx, cy, rad, r); if (p) cand.push(p); }
    const fd = hyp(cx - FOUNT.x, cy - FOUNT.y); if (fd < FOUNT.r + rad) { const d = fd || 1; cand.push({ nx: (cx - FOUNT.x) / d, ny: (cy - FOUNT.y) / d, pen: FOUNT.r + rad - fd }); }
    if (cx < F.x0 + rad) cand.push({ nx: 1, ny: 0, pen: F.x0 + rad - cx }); if (cx > F.x1 - rad) cand.push({ nx: -1, ny: 0, pen: cx - (F.x1 - rad) });
    if (cy < F.y0 + rad) cand.push({ nx: 0, ny: 1, pen: F.y0 + rad - cy }); if (cy > F.y1 - rad) cand.push({ nx: 0, ny: -1, pen: cy - (F.y1 - rad) });
    for (const c of cand) if (!best || c.pen > best.pen) best = c;
    return best;
  }
  function openDist(x, y) {      // distance from a point to the nearest solid thing (for steering clear)
    let d = 1e9; for (const r of RECTS) d = Math.min(d, rectDist(x, y, r)); d = Math.min(d, hyp(x - FOUNT.x, y - FOUNT.y) - FOUNT.r);
    d = Math.min(d, x - F.x0, F.x1 - x, y - F.y0, F.y1 - y); return d;
  }

  // ---------- the round ----------
  let g = null, rnd = null, inp = null;
  function circles(t) { const c = Math.cos(t.a), s = Math.sin(t.a); return t.K.off.map((o) => [t.x + c * o, t.y + s * o]); }
  function mkTram(kind, x, y, a, col, id) {
    return { id, kind, K: KIND[kind], x, y, a, vx: 0, vy: 0, v: 0, col, st: 'graze', wT: 0, wA: a, wS: 12, panic: 0, px: 0, py: 0, lure: 0, lx: 0, ly: 0, penT: 0, rs: 0, bonus: 0,
      cs: 'dorm', cT: 0, hT: 0, sT: 0.5 + rnd(), bangCd: 0, rail: -1, ru: 0, ringT: 0, outT: 0, lamp: 0, lastV: 0 };
  }
  function reset(seed) {
    if (seed !== undefined) S.seed = seed;
    rnd = S.rng(S.seed);
    const spots = SPOTS.slice(); for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const q = spots[i]; spots[i] = spots[j]; spots[j] = q; }
    const trams = []; let ci = 0;
    for (let i = 0; i < NTRAM; i++) { const sp = spots[i], old = i === NTRAM - 1; const t = mkTram(old ? 'old' : 'tram', sp[0], sp[1], sp[2] + (rnd() < 0.5 ? 0 : PI), old ? 'wine' : TRAMCOL[ci++ % TRAMCOL.length], i + 1); trams.push(t); }
    const rails = [{ id: 0, x0: 40, y0: 290, x1: 40, y1: 60 }, { id: 1, x0: 320, y0: 290, x1: 320, y1: 60 }, rnd() < 0.5 ? { id: 2, x0: 70, y0: 330, x1: 290, y1: 330 } : { id: 2, x0: 290, y0: 330, x1: 70, y1: 330 }];
    rails.forEach((r) => { r.aw = false; r.warn = false; r.tt = 0; r.len = hyp(r.x1 - r.x0, r.y1 - r.y0); });
    const houses = HOUSE_DEF.map((d, i) => ({ id: i, d, cx: (d.x0 + d.x1) / 2, cy: (d.y0 + d.y1) / 2, rest: 0, awake: false, quiet: 0, shout: 0 }));
    g = { mode: S.fixed ? 'play' : (g && g.mode === 'end' ? 'play' : (g ? 'play' : 'title')), t: 0, step: 0, trams, rails, houses, parts: [], rings: [], p: { x: 180, y: 322, fx: 0, fy: -1, stun: 0, imm: 0, wh: 0, whT: 0, moving: 0 },
      busDue: [16, 50], buses: 0, nextId: NTRAM + 1, over: false, won: false, reason: '', score: 0, endT: 0, call: '', callT: 0, penned: 0, awake: 0, allT: 0, hintT: 9, flash: 0, bangs: 0, outs: 0, stuns: 0, shake: 0 };
    inp = { sx: 0, sy: 0, held: 0, walk: false, tx: 0, ty: 0, prevDown: false };
    pol = { ph: 0 };
  }
  const callout = (txt) => { g.call = txt; g.callT = 2.2; };
  function parts(x, y, n, col, sp, life) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, v = sp * (0.3 + rnd() * 0.7); g.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: (life || 0.4) * (0.6 + rnd() * 0.8), col: col || 'fire' }); } }

  // ---------- noise: what the sparks cost ----------
  function noise(x, y, amt, loud, skip) {
    const muffle = x < 68 || x > 292 ? 0.45 : 1;      // the alley walls swallow some of it
    for (const h of g.houses) {
      if (h === skip) continue;
      const f = Math.max(0, 1 - rectDist(x, y, h.d) / 125) * muffle; if (f <= 0) continue;
      h.rest += amt * f; if (h.awake) h.quiet = 0;
    }
    if (loud) for (const t of g.trams) if (t.st === 'pen') { const d = hyp(t.x - x, t.y - y); if (d < 170) t.rs += amt * 3 * (1 - d / 170); }
  }
  function whistleNoise(x, y) {      // answered, the trams' bells soak it up; unanswered, it rings out over the whole street
    const answered = g.trams.some((t) => t.kind !== 'bus' && (t.st === 'graze' || t.st === 'escape') && hyp(t.x - x, t.y - y) < WHISTLE_ANSWER);
    const w = answered ? WH_HEARD : WH_BLIND, muffle = x < 68 || x > 292 ? 0.45 : 1;
    for (const h of g.houses) {
      const f = Math.max(0, 1 - rectDist(x, y, h.d) / w.r) * muffle; if (f <= 0) continue;
      h.rest += w.amt * f; if (h.awake) h.quiet = 0;
    }
  }
  function spook(x, y, R, skip) { for (const t of g.trams) { if (t === skip || t.st === 'rail') continue; const d = hyp(t.x - x, t.y - y); if (d < R) { t.panic = 1.3; t.px = x; t.py = y; } } }

  // ---------- input ----------
  function readInput() {
    S.input.update(); const s = S.input; let pressed = s.pressed, released = s.released; const down = !!s.down;
    if (pressed && !down) released = true;
    inp.tap = false; inp.tx = s.x; inp.ty = s.y;
    if (pressed) { inp.held = 0; inp.walk = false; inp.sx = s.x; inp.sy = s.y; }
    if (down) { inp.held += DT; if (inp.held > 0.15) inp.walk = true; }
    inp.down = down; inp.pressed = pressed;
    if (released) { if (!inp.walk && inp.held < 0.3) inp.tap = true; inp.walk = false; }
  }

  function updatePlayer() {
    const p = g.p; p.imm = Math.max(0, p.imm - DT); p.wh = Math.max(0, p.wh - DT);
    if (p.stun > 0) { p.stun -= DT; if (p.stun <= 0) p.imm = 1; p.moving = 0; return; }
    if (inp.walk && inp.down) { const dx = inp.tx - p.x, dy = inp.ty - p.y, d = hyp(dx, dy); if (d > 3) { const sp = 78 * Math.min(1, d / 14); p.x += dx / d * sp * DT; p.y += dy / d * sp * DT; p.fx = dx / d; p.fy = dy / d; p.moving += DT; g.hintT = Math.min(g.hintT, 3); } else p.moving = 0; } else p.moving = 0;
    if (inp.tap && p.wh <= 0) { p.wh = 1.0; p.whT = 0.001; S.sfx('whistle'); whistleNoise(p.x, p.y); g.hintT = Math.min(g.hintT, 3); for (const t of g.trams) { const d = hyp(t.x - p.x, t.y - p.y); if (d < 240 && t.st !== 'rail' && (t.kind !== 'bus' || rnd() < 0.5) && !(t.kind === 'old' && t.cs !== 'idle' && t.cs !== 'dorm')) { t.lure = 2.6; t.lx = p.x; t.ly = p.y; } } }
    if (p.whT > 0) { p.whT += DT; if (p.whT > 0.7) p.whT = 0; }
    for (let k = 0; k < 2; k++) { const q = pushAll(p.x, p.y, 5); if (q) { p.x += q.nx * q.pen; p.y += q.ny * q.pen; } }
  }

  // ---------- the rails ----------
  function updateRails() {
    if (g.step < 3) return;
    for (const r of g.rails) {
      if (r.tt <= 0 && !r.aw && !r.init) { r.init = true; r.tt = 3 + rnd() * 10; }
      r.tt -= DT;
      if (!r.aw && r.tt <= 0) { r.aw = true; r.tt = 8; S.sfx('rail'); }
      else if (r.aw && r.tt <= 0) { r.aw = false; r.tt = 7 + rnd() * 5; }
      r.warn = !r.aw && r.tt < 2.5;
    }
    for (const t of g.trams) {
      if (t.st === 'rail' || t.st === 'pen') continue;
      for (const r of g.rails) {
        if (!r.aw) continue;
        const dx = r.x1 - r.x0, dy = r.y1 - r.y0, l2 = dx * dx + dy * dy, u = ((t.x - r.x0) * dx + (t.y - r.y0) * dy) / l2, qx = r.x0 + dx * clamp(u, 0, 1), qy = r.y0 + dy * clamp(u, 0, 1);
        if (u > -0.02 && u < 0.98 && hyp(t.x - qx, t.y - qy) < 15) { t.st = 'rail'; t.rail = r.id; t.ru = clamp(u, 0, 1); t.vx = t.vy = 0; S.sfx('bell', 1.4); parts(t.x, t.y, 12, 'sp1', 120, 0.5); if (t.kind !== 'bus') callout('CAUGHT BY A RAIL!'); break; }
      }
    }
  }

  // ---------- one tram ----------
  function drive(t, D, sp, turn, accel, brake) {
    const c0 = Math.cos(t.a), s0 = Math.sin(t.a);
    let v = t.vx * c0 + t.vy * s0, lat = -t.vx * s0 + t.vy * c0, vt = 0, ad = t.a;
    if (D && sp > 0) { const c = D[0] * c0 + D[1] * s0, sg = c >= 0 ? 1 : -1; vt = sg * sp * Math.max(0.3, Math.abs(c)); ad = Math.atan2(D[1], D[0]) + (sg < 0 ? PI : 0); }
    const om = turn * clamp(Math.abs(v) / 45, 0.15, 1);      // a tram turns only while it moves
    t.a += clamp(angdiff(ad, t.a), -om * DT, om * DT);
    const braking = Math.abs(vt) < Math.abs(v) || vt * v < 0, lim = (braking ? brake : accel) * DT;
    v += clamp(vt - v, -lim, lim); lat *= Math.exp(-2.0 * DT);      // the drift: the sideways part of the old motion dies slowly, so it swings wide
    t.vx = c0 * v - s0 * lat; t.vy = s0 * v + c0 * lat; t.v = v;
  }
  function desire(t) {
    const K = t.K, p = g.p; let dx = 0, dy = 0, sp = 0; const dl = hyp(p.x - t.x, p.y - t.y) || 1, light = p.stun <= 0;
    if (t.st === 'graze' || t.st === 'pen') {
      t.wT -= DT;
      if (t.wT <= 0) { t.wT = 2 + rnd() * 3; if (t.st === 'pen') { t.wS = 4 + rnd() * 7; t.wA = PI / 2 + (rnd() - 0.5) * 2.6; } else { t.wS = (8 + rnd() * 14) * (1 + 0.45 * g.step); t.wA = rnd() < 0.3 ? rnd() * TAU : t.a + (rnd() - 0.5) * 1.6 + (rnd() < 0.5 ? 0 : PI); if (t.y > 480) t.wA = -PI / 2 + (rnd() - 0.5) * 1.4; } }
      dx += Math.cos(t.wA) * 0.5; dy += Math.sin(t.wA) * 0.5; sp = t.wS;
    }
    if (t.st === 'escape') { const gx = LANE[t.gate], ty = t.y > 530 ? 500 : 480; dx += (gx - t.x) * 0.02 + 0; dy += (ty - t.y) > 0 ? 0.2 : -1.4; const m = hyp(dx, dy) || 1; dx /= m; dy /= m; sp = 85; }
    if (light && dl < K.lr) { const k = 1 - dl / K.lr; dx += (t.x - p.x) / dl * 3 * k; dy += (t.y - p.y) / dl * 3 * k; sp = Math.max(sp, 20 + 100 * k); }
    if (t.panic > 0) { const d = hyp(t.x - t.px, t.y - t.py) || 1; dx += (t.x - t.px) / d * 2.5; dy += (t.y - t.py) / d * 2.5; sp = Math.max(sp, 125); }
    if (t.lure > 0 && dl > K.lr * 0.85 && t.st !== 'pen' && t.st !== 'escape') { const d = hyp(t.lx - t.x, t.ly - t.y) || 1; if (d > 30) { dx += (t.lx - t.x) / d * 1.4; dy += (t.ly - t.y) / d * 1.4; sp = Math.max(sp, 62); } }
    // steer clear of walls: look a little ahead along the way it moves
    const sgn = t.v >= 0 ? 1 : -1, ah = K.len / 2 + 10, qx = t.x + Math.cos(t.a) * sgn * ah, qy = t.y + Math.sin(t.a) * sgn * ah, od = openDist(qx, qy);
    if (od < 18 && sp > 0) { const e = 2; const gx = openDist(qx + e, qy) - openDist(qx - e, qy), gy = openDist(qx, qy + e) - openDist(qx, qy - e), m = hyp(gx, gy) || 1; const k = (1 - od / 18) * 3.2; dx += gx / m * k; dy += gy / m * k; }
    const m = hyp(dx, dy); if (m < 1e-3) return { D: null, sp: 0 };
    return { D: [dx / m, dy / m], sp };
  }
  function bump(t, cx, cy, q, label) {      // an impact: the tram gives up most of its speed; loud ones wake the street
    const vn = t.vx * q.nx + t.vy * q.ny; if (vn >= -22) { t.vx -= vn * q.nx * 1.0; t.vy -= vn * q.ny * 1.0; return; }
    const iv = -vn; t.vx -= 1.15 * vn * q.nx; t.vy -= 1.15 * vn * q.ny; t.vx *= 0.8; t.vy *= 0.8;
    if (t.bangCd <= 0 && iv > 40) { t.bangCd = 0.4; const amt = Math.min(0.5, 0.04 + 0.0035 * (iv - 40)); noise(cx, cy, amt, iv > 75); parts(cx, cy, 6 + Math.floor(iv / 25), iv > 90 ? 'fire' : 'sp1', 70 + iv, 0.45); S.sfx('bang', 0.8 + Math.min(0.5, iv / 300)); if (iv > 95) { spook(cx, cy, 90, t); g.shake = Math.max(g.shake, 0.18); } g.bangs++; }
    return iv;
  }
  function updateTram(t) {
    const K = t.K, p = g.p; t.bangCd -= DT; t.panic -= DT; t.lure -= DT;
    if (t.st === 'rail') {
      const r = g.rails[t.rail], dx = r.x1 - r.x0, dy = r.y1 - r.y0; t.ru += 85 / r.len * DT; t.a = Math.atan2(dy, dx); t.x = r.x0 + dx * t.ru; t.y = r.y0 + dy * t.ru; t.v = 85;
      t.sT -= DT; if (t.sT <= 0) { t.sT = 0.15; parts(t.x - Math.cos(t.a) * 16, t.y - Math.sin(t.a) * 16, 2, 'sp1', 60, 0.3); }
      if (t.ru >= 1) { t.st = 'graze'; t.vx = Math.cos(t.a) * 24; t.vy = Math.sin(t.a) * 24; t.wT = 1; t.panic = 0; t.lure = 0; }
      return;
    }
    let D = null, sp = 0, turn = 1.25, accel = 55, brake = 75;
    // the old tram: a bull with its own timing
    if (t.kind === 'old' && g.step >= 2) {
      const dl = hyp(p.x - t.x, p.y - t.y) || 1;
      if (t.cs === 'dorm') { t.cs = 'idle'; t.cT = 3 + rnd() * 4; }
      if (t.cs === 'idle') { t.cT -= DT; if (t.cT <= 0 && p.stun <= 0 && dl < 330 && t.st !== 'rail') { t.cs = 'tele'; t.cT = 1.1; if (t.st === 'pen' || t.st === 'escape') { t.st = 'graze'; g.outs++; } t.penT = 0; S.sfx('bell'); } }
      else if (t.cs === 'tele') { const want = Math.atan2(p.y - t.y, p.x - t.x), s2 = Math.abs(angdiff(want, t.a)) < PI / 2 ? 0 : PI; t.a += clamp(angdiff(want, t.a), -2.8 * DT, 2.8 * DT); t.cT -= DT; drive(t, null, 0, 0, 0, 160); t.lamp = 1;
        if (t.cT <= 0) { t.cs = 'charge'; t.cT = 2.4; S.sfx('charge'); } else { stepBody(t); return; } }
      if (t.cs === 'charge') { t.cT -= DT; t.lamp = 1; const want = Math.atan2(p.y - t.y, p.x - t.x); t.a += clamp(angdiff(want, t.a), -0.55 * DT, 0.55 * DT);
        const c0 = Math.cos(t.a), s0 = Math.sin(t.a); let v = t.vx * c0 + t.vy * s0; v = Math.min(215, v + 280 * DT); t.vx = c0 * v; t.vy = s0 * v; t.v = v;
        if (t.cT <= 0) { t.cs = 'wind'; t.cT = 2.2; } stepBody(t); return; }
      if (t.cs === 'wind') { t.cT -= DT; t.lamp = 0; drive(t, null, 0, 0, 0, 90); if (t.cT <= 0) { t.cs = 'idle'; t.cT = 5 + rnd() * 6; } stepBody(t); return; }
    }
    if (t.kind === 'bus' && t.st !== 'pen') { t.hT -= DT; if (t.hT <= 0) { t.hT = 3.5 + rnd() * 4.5; S.sfx('honk'); noise(t.x, t.y, 0.24, true); spook(t.x, t.y, 135, t); t.ringT = 0.5; callout('HONK!'); } }
    if (t.st === 'pen') { t.rs += DT * 0.012; if (t.rs >= 1) { t.st = 'escape'; t.gate = Math.abs(t.x - 180) < 55 ? 1 : t.x < 180 ? 0 : 2; t.outT = 0; g.outs++; S.sfx('out'); if (t.kind !== 'bus') callout('A TRAM BROKE OUT!'); } }
    const d = desire(t); D = d.D; sp = d.sp;
    drive(t, D, sp, turn, accel, brake); stepBody(t);
  }
  function stepBody(t) {      // move, collide with the town, spark, count the depot
    const K = t.K; t.x += t.vx * DT; t.y += t.vy * DT;
    for (let k = 0; k < 2; k++) for (const c of circles(t)) { const q = pushAll(c[0], c[1], K.r); if (q) { t.x += q.nx * q.pen; t.y += q.ny * q.pen; const iv = bump(t, c[0], c[1], q); if (iv && t.kind === 'old' && t.cs === 'charge' && iv > 60) { t.cs = 'wind'; t.cT = 2.4; } } }
    const sv = hyp(t.vx, t.vy);
    if (sv > 35 && t.st !== 'pen') { t.sT -= DT * (0.6 + 2.2 * (sv / 60)); if (t.sT <= 0) { t.sT = 0.6 + rnd() * 0.8; noise(t.x, t.y, 0.04 * Math.pow(sv / 60, 1.8) + 0.006, false); S.sfx('spark', 0.8 + rnd() * 0.5); const a = t.a + (t.v >= 0 ? PI : 0); parts(t.x + Math.cos(a) * 9, t.y + Math.sin(a) * 9, 3, 'sp1', 50 + sv * 0.5, 0.3); t.lamp = 0.12; } }
    t.lamp = Math.max(0, t.lamp - DT * (t.kind === 'old' && (t.cs === 'tele' || t.cs === 'charge') ? 0 : 1));
    if (t.kind === 'bus') t.ringT = Math.max(0, t.ringT - DT);
    if (t.st === 'graze' || t.st === 'escape') { if (t.y > PENY) { t.penT += DT; if (t.penT > 0.7) { t.st = 'pen'; t.rs = 0.1 + rnd() * 0.25; t.bonus = sv > 85 ? 60 : 0; t.wT = 0; S.sfx('pen'); parts(t.x, t.y, 8, 'gold', 90, 0.5); if (t.kind !== 'bus') callout('HOME! ' + (g.penned + 1) + '/' + QUOTA); } } else { t.penT = 0; if (t.st === 'escape' && t.y < 520) { t.st = 'graze'; t.panic = 0; } } }
    else if (t.st === 'pen' && t.y < 546) { t.st = 'graze'; t.penT = 0; }
  }
  function collideTrams() {
    const T = g.trams;
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const a = T[i], b = T[j]; if (a.st === 'rail' || b.st === 'rail') continue; if (hyp(a.x - b.x, a.y - b.y) > 46) continue;
      const ca = circles(a), cb = circles(b);
      for (const p of ca) for (const q of cb) {
        const dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy), rr = a.K.r + b.K.r; if (d >= rr || d < 1e-4) continue;
        const nx = dx / d, ny = dy / d, pen = rr - d, ma = a.K.m, mb = b.K.m, tot = ma + mb;
        a.x -= nx * pen * mb / tot; a.y -= ny * pen * mb / tot; b.x += nx * pen * ma / tot; b.y += ny * pen * ma / tot;
        const vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vr < 0) { const j2 = -(1.3) * vr / (1 / ma + 1 / mb); a.vx -= j2 * nx / ma; a.vy -= j2 * ny / ma; b.vx += j2 * nx / mb; b.vy += j2 * ny / mb;
          if (-vr > 55 && a.bangCd <= 0) { a.bangCd = b.bangCd = 0.4; noise(p[0], p[1], 0.04 + 0.002 * (-vr - 55), true); parts(p[0], p[1], 6, 'sp1', 90, 0.4); S.sfx('bang', 1.1); if (-vr > 80) { a.panic = b.panic = 1.0; a.px = b.x; a.py = b.y; b.px = a.x; b.py = a.y; } if (a.st === 'pen') a.rs += 0.12; if (b.st === 'pen') b.rs += 0.12; } }
      }
    }
    const p = g.p;
    for (const t of T) {
      if (t.st === 'rail') continue;
      for (const c of circles(t)) {
        const dx = p.x - c[0], dy = p.y - c[1], d = hyp(dx, dy), rr = t.K.r + 5; if (d >= rr || d < 1e-4) continue;
        const nx = dx / d, ny = dy / d, sv = (t.vx * nx + t.vy * ny), charge = t.kind === 'old' && t.cs === 'charge';
        if ((sv > 42 || charge) && p.stun <= 0 && p.imm <= 0) { p.stun = charge ? 2.4 : 1.4; g.stuns++; p.x += nx * 16; p.y += ny * 16; S.sfx('stun'); noise(p.x, p.y, 0.06, false); parts(p.x, p.y, 10, 'gold', 100, 0.5); g.shake = 0.3; callout(charge ? 'RUN OVER!' : 'KNOCKED DOWN!'); if (charge) { t.cs = 'wind'; t.cT = 2.0; } }
        else { p.x += nx * (rr - d); p.y += ny * (rr - d); }
      }
    }
  }
  function updateHouses() {
    let aw = 0;
    for (const h of g.houses) {
      if (!h.awake) { h.rest = Math.max(0, h.rest - 0.045 * DT); if (h.rest >= 1) { h.awake = true; h.quiet = 0; h.shout = 1.0; S.sfx('shout'); callout('A LIGHT CAME ON!'); } }
      else { h.quiet += DT; h.shout -= DT; if (h.shout <= 0) { h.shout = 2.2 + rnd() * 1.4; S.sfx('shout', 0.9 + rnd() * 0.3); noise(h.cx, h.cy, 0.14, true, h); spook(h.cx, h.cy, 105); g.rings.push({ x: h.cx, y: h.cy, t: 0 }); } if (h.quiet > 6.5) { h.awake = false; h.rest = 0.35; } }
      if (h.awake) aw++;
    }
    g.awake = aw;
  }
  function spawnBus() {
    const spots = [[180, 62, PI / 2], [320, 62, PI / 2], [40, 62, PI / 2]]; const s = spots[Math.floor(rnd() * spots.length)];
    for (const t of g.trams) if (hyp(t.x - s[0], t.y - s[1]) < 50) return false;
    const b = mkTram('bus', s[0], s[1], s[2], 'sp5', g.nextId++); b.hT = 2 + rnd() * 3; g.trams.push(b); g.buses++; S.sfx('honk'); callout('A BUS JOINS THE HERD'); return true;
  }

  function tick() {
    readInput();
    if (g.mode === 'title') { if (inp.pressed) { g.mode = 'play'; } return; }
    if (g.mode === 'end') { g.endT += DT; if (!S.fixed && g.endT > 1.2 && inp.pressed) { reset(S.seed + 1); g.mode = 'play'; } return; }
    g.t += DT; g.hintT -= DT; g.callT -= DT; g.shake = Math.max(0, g.shake - DT);
    const ns = g.t >= 50 ? 3 : g.t >= 34 ? 2 : g.t >= 16 ? 1 : 0;
    if (ns > g.step) { g.step = ns; if (ns === 2) { callout('THE OLD TRAM WAKES!'); S.sfx('bell'); } if (ns === 3) { callout('THE RAILS ARE WAKING!'); S.sfx('rail'); } }
    while (g.buses < 2 && g.busDue.length && g.t >= g.busDue[0]) { if (spawnBus()) g.busDue.shift(); else break; }
    updatePlayer(); updateRails(); updateHouses();
    for (const t of g.trams) updateTram(t);
    collideTrams();
    for (const t of g.trams) if (t.st !== 'rail') { for (const c of circles(t)) { const q = pushAll(c[0], c[1], t.K.r); if (q) { t.x += q.nx * q.pen; t.y += q.ny * q.pen; } } }
    for (const q of g.parts) { q.x += q.vx * DT; q.y += q.vy * DT; q.vx *= 0.96; q.vy *= 0.96; q.life -= DT; } g.parts = g.parts.filter((q) => q.life > 0);
    for (const r of g.rings) r.t += DT; g.rings = g.rings.filter((r) => r.t < 0.7);
    // the count, the score, the end
    let pn = 0, pb = 0, bonus = 0; for (const t of g.trams) if (t.st === 'pen') { if (t.kind === 'bus') pb++; else { pn++; bonus += t.bonus; } }
    g.penned = pn; g.score = pn * 100 + bonus + pb * 30;
    if (pn === NTRAM) g.allT += DT; else g.allT = 0;
    if (g.awake >= 3) finish(false, 'THE TOWN WOKE UP');
    else if (g.allT > 3) finish(true, 'ALL EIGHT TUCKED IN');
    else if (g.t >= DAWN) finish(pn >= QUOTA, pn >= QUOTA ? 'DAWN: ENOUGH TRAMS HOME' : 'DAWN: TRAMS STILL LOOSE');
  }
  function finish(won, reason) { if (won) g.score += g.houses.filter((h) => !h.awake).length * 20; g.over = true; g.won = won; g.reason = reason; g.mode = 'end'; g.endT = 0; S.sfx(won ? 'dawn' : 'lose'); }

  // ---------- the test player ----------
  let pol = { ph: 0 };
  function intended(o) {
    const P = o.player; pol.ph = (pol.ph + 1) % 100000;
    // dodge the old tram's charge
    for (const t of o.trams) if (t.kind === 'old' && (t.cs === 'tele' || t.cs === 'charge')) {
      const d = hyp(t.x - P.x, t.y - P.y); if (d < 300) { const hx = Math.cos(t.a), hy = Math.sin(t.a), side = (P.x - t.x) * -hy + (P.y - t.y) * hx >= 0 ? 1 : -1; return { down: true, x: P.x - hy * side * 90 + hx * 0, y: P.y + hx * side * 90 }; }
    }
    if (pol.tap) { pol.tap = false; return { down: false }; }
    const loose = o.trams.filter((t) => t.kind !== 'bus' && (t.st === 'graze' || t.st === 'escape'));
    if (!loose.length) return { down: false, x: P.x, y: P.y };
    // the one nearest the depot, unless a rail is about to take it
    const hot = (t) => o.rails.some((r) => (r.aw || r.warn) && Math.abs(r.x0 - r.x1) < 1 && Math.abs(t.x - r.x0) < 30 && t.y < 300);
    let best = null, bs = 1e9;
    for (const t of loose) { const s = (560 - t.y) * 0.6 + hyp(t.x - P.x, t.y - P.y) * 0.5 + (hot(t) ? 400 : 0) + (t.kind === 'old' ? 80 : 0); if (s < bs) { bs = s; best = t; } }
    const t = best; const lane = Math.abs(t.x - 180) < 80 && !(t.y < 300 && Math.abs(t.x - 180) > 40) ? 1 : (t.x < 180 ? 0 : 2);
    const lx = LANE[lane === 1 && (Math.abs(t.x - 180) > 45 && t.y < 296) ? (t.x < 180 ? 0 : 2) : lane];
    let wx = lx, wy = 570; if (t.y < 440 && Math.abs(t.x - lx) > 30) { wx = lx; wy = t.y < 300 && lx !== 180 ? t.y + 120 : 460; }
    if (lx === 180 && t.y < 436 && t.y > 296) { wx = 180; wy = 470; }
    let dx = wx - t.x, dy = wy - t.y; const dl = hyp(dx, dy) || 1; dx /= dl; dy /= dl;
    const gap = o.t > 52 ? 38 : 46;
    let tx = t.x - dx * gap, ty = t.y - dy * gap;
    const ahead = (P.x - t.x) * dx + (P.y - t.y) * dy;
    if (ahead > -10) { tx = t.x - dx * gap * 0.8 - dy * 70 * (((P.x - t.x) * -dy + (P.y - t.y) * dx) >= 0 ? -1 : 1); ty = t.y - dy * gap * 0.8 + dx * 70 * (((P.x - t.x) * -dy + (P.y - t.y) * dx) >= 0 ? -1 : 1); }
    tx = clamp(tx, 16, 344); ty = clamp(ty, 52, 620);
    const pd = hyp(t.x - P.x, t.y - P.y);
    if (o.whistleReady && pd > 130 && pd < 230 && !pol.tap) { pol.tap = true; return { down: true, x: P.x, y: P.y }; }
    if (hyp(tx - P.x, ty - P.y) < 4) return { down: false, x: P.x, y: P.y };
    return { down: true, x: tx, y: ty };
  }

  // ---------- drawing ----------
  const NB = HD.Buf(W, H), BG = HD.Buf(W, H, true);
  function quad(b, cx, cy, a, len, wid, ramp, sh, id, em) {
    const c = Math.cos(a), s = Math.sin(a), l = len / 2, w = wid / 2;
    b.poly([[cx + c * l - s * w, cy + s * l + c * w], [cx + c * l + s * w, cy + s * l - c * w], [cx - c * l + s * w, cy - s * l - c * w], [cx - c * l - s * w, cy - s * l + c * w]], ramp, sh, id, em);
  }
  function oq(b, cx, cy, a, dl, dw, len, wid, ramp, sh, id, em) { const c = Math.cos(a), s = Math.sin(a); quad(b, cx + c * dl - s * dw, cy + s * dl + c * dw, a, len, wid, ramp, sh, id, em); }
  function paintBg(b) {
    b.rect(0, 0, W, H, 'ink', 1);
    b.rect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0, 'stone', 2);
    const road = (x0, y0, x1, y1, sh) => { b.rect(x0, y0, x1 - x0, y1 - y0, 'rock', sh || 2); };
    road(10, 46, 70, 544); road(290, 46, 350, 544); road(148, 46, 212, 544); road(10, 296, 350, 436);
    // kerbs along the lanes and the plaza
    [[70, 46, 1, 250], [148, 46, 1, 250], [212, 46, 1, 250], [289, 46, 1, 250], [70, 436, 1, 108], [148, 436, 1, 108], [212, 436, 1, 108], [289, 436, 1, 108]].forEach((k) => b.rect(k[0], k[1], k[2], k[3], 'rock', 4));
    b.rect(10, 296, 340, 1, 'rock', 4); b.rect(10, 435, 340, 1, 'rock', 1);
    // paving bands: whole steps, no speckle
    for (let y = 56; y < 544; y += 16) { [[10, 70], [148, 212], [290, 350]].forEach((r) => { if (y < 296 || y > 436) b.rect(r[0], y, r[1] - r[0], 1, 'rock', 1); }); }
    // the tram tracks along the lane middles, with sleepers
    LANE.forEach((lx) => { for (let y = 50; y < 544; y += 9) { if (y > 290 && y < 440 && lx !== 180) continue; b.rect(lx - 9, y, 18, 2, 'wood', 2); } b.rect(lx - 6, 46, 1, 498, 'rock', 5); b.rect(lx + 5, 46, 1, 498, 'rock', 5); });
    for (let x = 70; x < 291; x += 9) { b.rect(x, 328, 2, 5, 'wood', 2); } b.rect(70, 329, 220, 1, 'rock', 5); b.rect(70, 332, 220, 1, 'rock', 5);
    // the blocks: low walls and roofs
    RECTS.forEach((r, i) => { if (i >= 4) return; b.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, 'rock', 3); b.rect(r.x0, r.y0, r.x1 - r.x0, 2, 'rock', 4); b.rect(r.x1 - 2, r.y0, 2, r.y1 - r.y0, 'rock', 4); b.rect(r.x0, r.y1 - 2, r.x1 - r.x0, 2, 'rock', 1); b.rect(r.x0, r.y0, 2, r.y1 - r.y0, 'rock', 2); });
    HOUSE_DEF.forEach((d) => { const w = d.x1 - d.x0, hh = d.y1 - d.y0, mid = d.x0 + w / 2;
      b.rect(d.x0, d.y0, w, hh, d.roof, (px) => (px < mid - 1 ? 2 : px > mid + 1 ? 4 : 5), 0);
      b.rect(d.x0, d.y0, w, 2, d.roof, 5); b.rect(d.x0, d.y1 - 2, w, 2, d.roof, 1); b.rect(d.x0, d.y0, 2, hh, d.roof, 1); b.rect(d.x1 - 2, d.y0, 2, hh, d.roof, 3);
      for (let y = d.y0 + 8; y < d.y1 - 4; y += 8) b.rect(d.x0 + 2, y, w - 4, 1, d.roof, 1);      // roof tiles, in rows
      const cx = d.side === 1 ? d.x0 + 6 : d.x1 - 12; b.rect(cx, d.y0 + 12, 6, 7, 'stone', 3); b.rect(cx, d.y0 + 12, 6, 1, 'stone', 5);      // chimney
      const dx = d.side === 1 ? d.x1 - 4 : d.x0; b.rect(dx, Math.round((d.y0 + d.y1) / 2) - 5, 4, 10, 'ink', 2);      // the door on the street side
    });
    // the depot: a yard with bay lines, a fence with three gates, the sign
    b.rect(F.x0, 544, F.x1 - F.x0, F.y1 - 544, 'dirt', 3); b.rect(F.x0, 544, F.x1 - F.x0, 2, 'dirt', 1); b.rect(F.x0, F.y1 - 3, F.x1 - F.x0, 3, 'dirt', 1);
    for (let x = 70; x <= 290; x += 36) b.rect(x, 560, 2, 52, 'dirt', 4);
    LANE.forEach((lx) => { for (let y = 546; y < 626; y += 9) b.rect(lx - 9, y, 18, 2, 'wood', 2); b.rect(lx - 6, 546, 1, 80, 'rock', 5); b.rect(lx + 5, 546, 1, 80, 'rock', 5); });
    [[70, 536, 148, 544], [212, 536, 290, 544]].forEach((r) => { b.rect(r[0], r[1], r[2] - r[0], 8, 'wood', 3); b.rect(r[0], r[1], r[2] - r[0], 2, 'wood', 5); for (let x = r[0]; x < r[2]; x += 12) b.rect(x, r[1], 3, 8, 'wood', 1); });
    [[70, 544], [148, 544], [212, 544], [290, 544]].forEach((p) => { b.rect(p[0] - 2, 531, 5, 14, 'wood', 4); b.rect(p[0] - 2, 531, 5, 2, 'wood', 5); });
    HD.btext(b, 'DEPOT', 180, 606, 'cream', 4, 'c');
    // the fountain
    b.ell(FOUNT.x, FOUNT.y, FOUNT.r + 2, FOUNT.r + 2, 'rock', 3); b.ell(FOUNT.x, FOUNT.y, FOUNT.r, FOUNT.r, 'rock', (px, py, nx, ny) => HD.lit3(nx, ny) + 1);
    b.ell(FOUNT.x, FOUNT.y, FOUNT.r - 4, FOUNT.r - 4, 'water', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.35 ? 4 : 3));
    HD.ring(b, FOUNT.x, FOUNT.y, 14, 'water', 5); b.ell(FOUNT.x, FOUNT.y, 5, 5, 'rock', (px, py, nx, ny) => HD.lit3(nx, ny) + 1); b.ell(FOUNT.x - 1, FOUNT.y - 1, 2, 2, 'white', 5, 0, 1);
    LAMPS.forEach((l) => { b.rect(l[0] - 2, l[1] - 2, 5, 5, 'ink', 2); b.rect(l[0] - 1, l[1] - 1, 3, 3, 'fire', 5, 0, 1); });
  }
  paintBg(BG);

  function drawTram(b, t) {
    const K = t.K, a = t.a, c = Math.cos(a), s = Math.sin(a); let x = t.x, y = t.y;
    if (t.st === 'pen' && t.rs > 0.6) { x += Math.round(Math.sin(g.t * 40 + t.id) * 1.2); }
    const id = t.id, fwd = (t.vx * c + t.vy * s) >= -2 ? 1 : -1;
    HD.shadow(b, x + 3, y + 4, K.len * 0.5, K.wid * 0.55);
    const nL = -0.6 * s - 0.8 * c, w2 = K.wid / 2, l2 = K.len / 2;
    quad(b, x, y, a, K.len, K.wid, t.col, (px, py) => { const u = ((px + 0.5 - x) * -s + (py + 0.5 - y) * c) / w2, p = ((px + 0.5 - x) * c + (py + 0.5 - y) * s) / l2; const lit = u * nL; return Math.abs(p) > 0.86 ? 2 : lit > 0.45 ? 4 : lit < -0.45 ? 2 : 3; }, id);
    quad(b, x, y, a, K.len * 0.72, K.wid * 0.46, t.col, (px, py) => { const u = ((px + 0.5 - x) * -s + (py + 0.5 - y) * c) / (w2 * 0.46); return u * nL > 0.2 ? 5 : 4; }, id);
    b.outline(id);
    // windows glowing along both sides, a door gap in the middle
    for (const sd of [-1, 1]) for (const o of [-10, -4, 4, 10].map((v) => v * K.len / 34)) oq(b, x, y, a, o, sd * (w2 - 2.2), 4, 1.6, 'gold', 4, 0, 1);
    // the two ends: the one it travels toward shows a white lamp, the other a red one
    oq(b, x, y, a, fwd * (l2 - 1.5), 0, 2.6, 4.2, 'white', 5, 0, 1); oq(b, x, y, a, -fwd * (l2 - 1.5), 0, 2.6, 3.2, 'red', 4, 0, 1);
    // the pole on the roof, trailing behind, its tip flaring when it sparks
    const px = x - c * fwd * 9, py = y - s * fwd * 9; b.line(x, y, px, py - 0.5, 'ink', 4, 1, 0, 0); b.put(px, py - 0.5, t.lamp > 0 ? 'white' : 'ink', t.lamp > 0 ? 5 : 3, 0, t.lamp > 0 ? 1 : 0);
    if (t.kind === 'old') { oq(b, x, y, a, 0, 0, 14, 2, 'gold', 4, 0, 0); if (t.cs === 'tele' || t.cs === 'charge') { const on = t.cs === 'charge' || Math.floor(g.t * 10) % 2 === 0; if (on) { oq(b, x, y, a, l2 + 5, 0, 8, 6, 'gold', 5, 0, 1); b.light(x + c * (l2 + 12), y + s * (l2 + 12), 46, 2.2); } } }
    if (t.kind === 'bus') { oq(b, x, y, a, 0, 0, K.len * 0.5, K.wid * 0.7, 'cream', 4, 0, 0); if (t.ringT > 0) HD.ring(b, x, y, 14 + (0.5 - t.ringT) * 70, 'gold', 5); }
    if (t.st === 'pen' && t.rs > 0.55 && Math.floor(g.t * 6) % 2 === 0) { b.rect(x - 2, y - 12, 4, 5, 'red', 4, 0, 1); b.rect(x - 1, y - 6, 2, 2, 'red', 4, 0, 1); }
    if (t.st === 'rail') { if (Math.floor(g.t * 8) % 2 === 0) HD.ring(b, x, y, K.len / 2 + 4, 'sp1', 5); }
  }
  function drawPlayer(b) {
    const p = g.p, x = p.x, y = p.y; HD.shadow(b, x + 2, y + 3, 6, 4);
    if (p.stun > 0) { b.ell(x, y, 6, 4, 'sp3', 3, 250); b.ell(x - 4, y - 2, 3, 3, 'skin', 4, 250); b.outline(250); for (let i = 0; i < 3; i++) { const an = g.t * 6 + i * 2.1; b.put(x - 4 + Math.cos(an) * 6, y - 8 + Math.sin(an) * 2, 'gold', 5, 0, 1); } return; }
    b.ell(x, y + 1, 4, 5, 'sp3', (px, py, nx) => (nx > 0.2 ? 4 : 3), 250); b.ell(x, y - 3, 3, 3, 'skin', (px, py, nx) => (nx > 0 ? 5 : 4), 250); b.rect(x - 3, y - 6, 7, 2, 'ink', 3, 250); b.outline(250);
    const lx = x + p.fx * 7, ly = y + p.fy * 4 + 1; b.rect(lx - 1, ly - 1, 3, 4, 'fire', 4, 0, 1); b.put(lx, ly, 'white', 5, 0, 1);
    if (p.moving > 0) { const step = Math.floor(g.t * 8) % 2; b.rect(x - 3 + step * 2, y + 5, 2, 2, 'ink', 2, 250); b.rect(x + 1 - step * 2, y + 5, 2, 2, 'ink', 2, 250); }
    if (p.whT > 0) HD.ring(b, x, y, 6 + p.whT * 90, 'white', 5);
  }
  function drawRails(b) {
    for (const r of g.rails) {
      if (g.step < 3 && !r.aw) continue;
      const on = r.aw, warn = r.warn && Math.floor(g.t * 8) % 2 === 0; if (!on && !warn) continue;
      const n = Math.ceil(r.len / 6); for (let i = 0; i <= n; i++) { const u = i / n, x = r.x0 + (r.x1 - r.x0) * u, y = r.y0 + (r.y1 - r.y0) * u, ph = (g.t * 3 - u * 4) % 1; b.rect(x - 2, y - 2, 4, 4, on ? 'sp1' : 'gold', on ? (ph < 0.5 ? 5 : 4) : 4, 0, 1); }
      if (on) for (let i = 0; i < 2; i++) { const u = (g.t * 0.9 + i * 0.5) % 1, x = r.x0 + (r.x1 - r.x0) * u, y = r.y0 + (r.y1 - r.y0) * u; b.light(x, y, 30, 1.6); }
    }
  }
  function drawHouses(b) {
    for (const h of g.houses) {
      const d = h.d, w = d.x1 - d.x0, wx = d.side === 1 ? d.x1 - 14 : d.x0 + 5;
      const blink = h.rest > 0.55 && !h.awake && Math.floor(g.t * 5) % 2 === 0;
      if (h.awake || blink) { for (const yy of [d.y0 + 14, d.y0 + 36, d.y0 + 58]) { if (yy + 8 < d.y1) b.rect(wx, yy, 9, 6, 'gold', h.awake ? 5 : 3, 0, 1); } }
      if (h.awake) b.light(wx + 4, h.cy, 62, 2.4);
    }
    for (const r of g.rings) HD.ring(b, r.x, r.y, 10 + r.t * 120, 'white', 4);
  }
  function maskMargins(nb) {
    for (let y = 0; y < H; y++) {
      const o = y * W;
      if (y < F.y0 || y >= F.y1) { nb.R.set(BG.R.subarray(o, o + W), o); nb.S.set(BG.S.subarray(o, o + W), o); nb.EM.set(BG.EM.subarray(o, o + W), o); nb.ID.fill(0, o, o + W); nb.L.fill(0, o, o + W); continue; }
      for (let x = 0; x < F.x0; x++) { nb.R[o + x] = BG.R[o + x]; nb.S[o + x] = BG.S[o + x]; nb.EM[o + x] = BG.EM[o + x]; nb.ID[o + x] = 0; nb.L[o + x] = 0; }
      for (let x = F.x1; x < W; x++) { nb.R[o + x] = BG.R[o + x]; nb.S[o + x] = BG.S[o + x]; nb.EM[o + x] = BG.EM[o + x]; nb.ID[o + x] = 0; nb.L[o + x] = 0; }
    }
  }

  const root = document.getElementById('game'); root.innerHTML = '';
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); root.appendChild(cv);
  const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'), img = octx.createImageData(W, H), o32 = new Uint32Array(img.data.buffer);
  let K = 3;
  function layout() { const vw = window.innerWidth || W, vh = window.innerHeight || H, sc = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * sc), cssH = Math.floor(H * sc);
    K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
    const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none'; }
  layout(); window.addEventListener('resize', layout);
  if (!S.fixed) {
    const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
    cv.addEventListener('pointermove', (e) => pos(e));
    const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { S.input.down = true; S.input._tap = true; } S.unlockAudio(); });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') S.input.down = false; });
  }
  const txt = (str, x, y, col, align, k, outline) => HD.text(ctx, str, x * K, y * K, (k || 1) * K, col || '#fff4e0', outline === undefined ? '#06040c' : outline, align === 'l' ? 'left' : align === 'r' ? 'right' : 'center');
  const box = (x, y, w, h, col) => { ctx.fillStyle = col || 'rgba(8, 6, 16, 0.86)'; ctx.fillRect(x * K, y * K, w * K, h * K); };
  function render() {
    NB.R.set(BG.R); NB.S.set(BG.S); NB.EM.set(BG.EM); NB.ID.fill(0); NB.L.fill(0); NB.box = {}; NB.top = F.y0; NB.clip = F.y1;
    LAMPS.forEach((l) => NB.light(l[0], l[1], 40, 1.5));
    drawRails(NB); drawHouses(NB);
    const order = g.trams.slice().sort((a, b) => a.y - b.y); for (const t of order) drawTram(NB, t);
    drawPlayer(NB);
    if (g.p.stun <= 0) NB.light(g.p.x + g.p.fx * 6, g.p.y + g.p.fy * 3, LR + 6, 2.7); else NB.light(g.p.x, g.p.y, 20, 1.2);
    for (const q of g.parts) NB.rect(q.x - 1, q.y - 1, 2, 2, q.col, q.life > 0.2 ? 5 : 3, 0, 1);
    maskMargins(NB);
    const hr = HD.hourKeys(Math.min(1, g.t / DAWN), 'night');
    HD.resolve(NB, null, o32, { night: 1, vig: true, bg: 0xff141018, hour: hr, flash: 0 });
    octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, cv.width, cv.height);
    let sx = 0, sy = 0; if (g.shake > 0) { sx = Math.round((Math.sin(g.t * 90)) * 2) * K; sy = Math.round((Math.cos(g.t * 77)) * 2) * K; }
    ctx.drawImage(off, 0, 0, W, H, sx, sy, W * K, H * K);
    hud();
  }
  function hud() {
    box(0, 0, W, 44, 'rgba(8, 6, 16, 0.94)');
    txt('HOME ' + g.penned + '/' + QUOTA, 8, 6, g.penned >= QUOTA ? '#7cf08a' : '#ffd23a', 'l');
    txt('SCORE ' + g.score, 8, 18, '#cfe8ff', 'l');
    const f = clamp(g.t / DAWN, 0, 1), bw = 120, bx = 120; ctx.fillStyle = '#1a1428'; ctx.fillRect(bx * K, 8 * K, bw * K, 6 * K); ctx.fillStyle = f < 0.7 ? '#4a62b8' : f < 0.9 ? '#b0609a' : '#ffb04a'; ctx.fillRect(bx * K, 8 * K, Math.round(bw * f) * K, 6 * K);
    txt('DAWN', bx + bw / 2, 18, '#e8dcc4', 'c');
    txt(['TRAMS', 'BUSES', 'OLD NO.9', 'RAILS'][g.step], 180, 30, '#ff9a6a', 'c');
    for (let i = 0; i < 6; i++) { const hx = 262 + i * 14, h = g.houses[i]; ctx.fillStyle = h.awake ? '#ffd23a' : h.rest > 0.5 ? '#a8803a' : '#2a2a48'; ctx.fillRect(hx * K, 8 * K, 10 * K, 8 * K); ctx.fillStyle = '#06040c'; ctx.fillRect(hx * K, 8 * K, 10 * K, K); }
    txt('TOWN ' + g.awake + '/3', 302, 22, g.awake ? '#ffd23a' : '#8a96b8', 'c');
    if (g.mode === 'title') { box(24, 150, 312, 290); txt('NIGHT DEPOT', 180, 166, '#ffd23a', 'c', 3); txt('THE TRAMS LEFT THEIR RAILS', 180, 204, '#e8dcc4', 'c', 1); txt('LEAD 5 OF 8 INTO THE DEPOT', 180, 220, '#ffffff', 'c', 1); txt('BEFORE DAWN', 180, 234, '#ffffff', 'c', 1);
      txt('DRAG: WALK', 180, 266, '#7cf08a', 'c', 2); txt('TRAMS BACK OFF THE LAMP', 180, 288, '#cfe8ff', 'c', 1); txt('TAP: WHISTLE', 180, 312, '#7cf08a', 'c', 2); txt('TRAMS DRIFT TO YOU', 180, 334, '#cfe8ff', 'c', 1);
      txt('SPARKS WAKE THE TOWN', 180, 366, '#ff9a6a', 'c', 1); txt('3 LIGHTS ON AND YOU LOSE', 180, 380, '#ff9a6a', 'c', 1); if (Math.floor(performance.now() / 500) % 2 === 0) txt('TAP TO START', 180, 408, '#ffffff', 'c', 2); }
    else if (g.mode === 'play') {
      if (g.hintT > 0) { box(40, 52, 280, 36); txt('DRAG TO WALK  TAP TO WHISTLE', 180, 58, '#ffffff', 'c', 1); txt('LEAD THE TRAMS INTO THE DEPOT', 180, 72, '#ffd23a', 'c', 1); }
      if (g.callT > 0) { const k = Math.min(1, g.callT * 3); ctx.globalAlpha = k; txt(g.call, 180, hintBoxY(), '#ffd23a', 'c', 2); ctx.globalAlpha = 1; }
    } else if (g.mode === 'end') {
      const sl = g.houses.filter((h) => !h.awake).length;
      box(30, 220, 300, 200); txt(g.won ? 'YOU WON THE NIGHT' : 'THE NIGHT IS LOST', 180, 234, g.won ? '#7cf08a' : '#ff8a7a', 'c', 2); txt(g.reason, 180, 262, '#e8dcc4', 'c', 1);
      txt(g.penned + '/' + NTRAM + ' TRAMS HOME  (NEED ' + QUOTA + ')', 180, 286, '#ffffff', 'c', 1); txt(sl + ' OF 6 HOUSES ASLEEP', 180, 302, '#cfe8ff', 'c', 1); txt('SCORE ' + g.score, 180, 326, '#ffd23a', 'c', 2);
      txt('TIME ' + Math.floor(g.t) + ' S', 180, 352, '#8a96b8', 'c', 1); if (g.endT > 1.2 && Math.floor(performance.now() / 500) % 2 === 0) txt('TAP TO RETRY', 180, 384, '#ffffff', 'c', 2);
    }
  }
  const hintBoxY = () => (g.hintT > 0 ? 100 : 62);

  // ---------- the API ----------
  function observe() {
    const p = g.p;
    return { t: g.t, step: g.step, mode: g.mode, whistleReady: p.wh <= 0 && p.stun <= 0,
      player: { x: p.x, y: p.y, stun: p.stun > 0 },
      trams: g.trams.map((t) => ({ id: t.id, kind: t.kind, x: t.x, y: t.y, a: t.a, v: t.v, st: t.st, cs: t.kind === 'old' ? (t.cs === 'tele' || t.cs === 'charge' ? t.cs : 'idle') : '' })),
      houses: g.houses.map((h) => ({ x: h.cx, y: h.cy, awake: h.awake })),
      rails: g.rails.map((r) => ({ id: r.id, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, aw: r.aw, warn: r.warn })), penned: g.penned, quota: QUOTA };
  }
  S.registerApi({
    observe,
    status: () => ({ state: g.over ? (g.won ? 'won' : 'lost') : 'playing', over: g.over, won: g.won, score: g.score, step: g.step, time: g.t, penned: g.penned, awake: g.awake, reason: g.reason, bangs: g.bangs, outs: g.outs, stuns: g.stuns }),
    reset: (seed) => { reset(seed); g.mode = 'play'; },
    policies: { intended: (o) => intended(o) },
  });
  reset(S.seed);
  if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
  else { let acc = 0, last = performance.now(); const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DT * 1000 && n < 6) { S.frameIndex += 1; tick(); acc -= DT * 1000; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
    S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame); }
})();
