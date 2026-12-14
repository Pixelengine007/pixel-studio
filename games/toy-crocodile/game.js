// VERSION 2: close-shave bonus paid once per obstacle and only while the teacher has made progress toward the van (no farming); careless gap choices now cost.
// Crocodile Line (toy, cycle 1): lead a hand-holding line of schoolkids through the park to the school van before the bell.
// You drag the teacher at the front; the kids follow hand in hand, the line stretching on straights and swinging on turns.
// The decision at every turn: cut it tight (the tail clips hedge ends, benches and lamp posts, and a kid who is bumped lets go)
// or swing wide (the ducks and the pond pull kids away). Strays have to be walked back to, one by one, against the bell.
// Escalation (status().step): 0 hedges and ponds; 1 a loose dog the kids swerve from; 2 puddles and a kid who sits down;
// 3 another school's line crosses the lawn, hands swap, and you can arrive with the wrong kids.
// Look: house style at toy level (shared/hd.js, 360 x 640, one pixel size). Logic in fixed 1/60 steps, all randomness from Studio.rng.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, TAU = Math.PI * 2;
  const W = 360, H = 640, DT = 1 / 60;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CUT = 0.35, NK = 8, LL = 17, VL = 42, VK = 54, GAIN = 6, NEED = 6, BELL = 56, KR = 5, LR = 6, HT = 7;
  const WALLY = [500, 400, 300, 200];
  const LANEC = [573, 450, 350, 250, 140];
  const DOOR = { x: 180, y: 94, r: 28 };
  const BAND = 124;              // the footpath the other school walks along
  const SIT_T = 3.0;

  // ---------- sounds (all above 400 Hz so a phone speaker plays them) ----------
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  S.defineSfx('pop', [sq(980, 520, 0, 0.09, 0.12)]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.22, bp: 2000, q: 0.7 }, sq(500, 900, 0, 0.1, 0.05, 'triangle')]);
  S.defineSfx('bump', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.2, bp: 900, q: 0.9 }, sq(420, 220, 0, 0.12, 0.1, 'triangle')]);
  S.defineSfx('quack', [sq(760, 560, 0, 0.07, 0.08), sq(700, 520, 0.1, 0.07, 0.07)]);
  S.defineSfx('bell', [sq(1320, 1320, 0, 0.45, 0.09, 'sine'), sq(1760, 1760, 0, 0.45, 0.06, 'sine'), sq(1320, 1320, 0.28, 0.4, 0.07, 'sine')]);
  S.defineSfx('pick', [sq(660, 1100, 0, 0.1, 0.1, 'triangle'), sq(1100, 1100, 0.1, 0.07, 0.06)]);
  S.defineSfx('swap', [sq(1100, 700, 0, 0.1, 0.1), sq(700, 1100, 0.1, 0.1, 0.1)]);
  S.defineSfx('bark', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.16, bp: 1100, q: 1.2 }, sq(620, 380, 0, 0.1, 0.08, 'sawtooth')]);
  S.defineSfx('lose', [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)]);
  S.defineSfx('sit', [sq(900, 600, 0, 0.12, 0.07, 'triangle')]);
  S.defineSfx('tick2', [sq(1500, 1500, 0, 0.03, 0.07)]);

  // ---------- ramps ----------
  const R = {};
  [['lawn', '#63b250'], ['sand', '#d6c08c'], ['hedge', '#2f7a3a'], ['water', '#3d94d6'], ['jm', '#d8362e'], ['jt', '#2e6ee0'], ['vest', '#f2c230'],
    ['pants', '#44507a'], ['dog', '#b2723c'], ['bark', '#7a5232'], ['vanY', '#f4c430'], ['duck', '#f6f0d0'], ['puddle', '#7ac0ea'], ['hair1', '#5a3a22'],
    ['hair2', '#1c1820'], ['hair3', '#d8b050'], ['hair4', '#b8582a'], ['pole', '#4a4a58'], ['glass', '#8ad0f0'], ['tyre', '#22222e']].forEach(([k, h]) => { R[k] = HD.RI[h]; });
  const SKINS = ['skin', 'skinB'], HAIRS = ['hair1', 'hair2', 'hair3', 'hair4'];

  // ---------- state ----------
  let G = null, ctx2 = null;
  const fixed = S.fixed;

  function makeLevel(seed) {
    const r = S.rng(seed * 7919 + 17);
    const rnd = (a, b) => a + (b - a) * r();
    const flip = r() < 0.5 ? 1 : -1;
    const g = { seed, r, rnd, hedges: [], gaps: [], benches: [], lamps: [], ponds: [], puddles: [], flip };
    for (let k = 0; k < 4; k++) {
      const s = flip * (k % 2 === 0 ? 1 : -1), gw = Math.round(rnd(72, 86)), y = WALLY[k] + Math.round(rnd(-4, 4));
      const xin = s > 0 ? W - gw : gw, xedge = s > 0 ? W : 0;
      g.hedges.push(s > 0 ? { x0: 0, y0: y - HT, x1: xin, y1: y + HT, k } : { x0: xin, y0: y - HT, x1: W, y1: y + HT, k });
      g.gaps.push({ k, y, s, gw, xin, xedge });
      g.ponds.push({ x: xedge - s * 15, y: y + 31, r: 11, lure: 40, edge: true });       // the duck pond in the outer corner: the wide way is its way
      g.benches.push({ x0: Math.min(xin + s * 5, xin - s * 34), y0: y - HT - 10, x1: Math.max(xin + s * 5, xin - s * 34), y1: y - HT - 1 });    // a bench at the inner corner: the tight way is its way
    }
    for (let lane = 1; lane <= 3; lane++) {
      const cy = LANEC[lane], gs = g.gaps[lane - 1].s;       // the bench of the gap below stands on the gap's side, so the lamp stands on the other
      if (lane !== 1) g.lamps.push({ x: 180 - gs * rnd(30, 70), y: cy + rnd(-8, 8), r: 4 });
      if (lane !== 2) g.ponds.push({ x: 180 + gs * rnd(10, 45), y: cy + rnd(-8, 4), r: 13, lure: 26, edge: false });
    }
    for (let i = 0; i < 4; i++) { const lane = 2 + (i % 3 === 2 ? 1 : i % 2); g.puddles.push({ x: rnd(70, 290), y: LANEC[lane] + rnd(-22, 22), r: rnd(12, 16), on: 0, hit: 0 }); }
    g.puddles.forEach((p, i) => { if (i >= 2) p.lane = 3; });
    return g;
  }

  function reset(seed) {
    if (seed === undefined) seed = S.seed;
    S.seed = seed;
    const L = makeLevel(seed), r = L.r, rnd = L.rnd, s0 = L.gaps[0].s;
    G = Object.assign(L, {
      t: 0, frame: 0, bell: BELL, over: false, won: false, why: '', score: 0, bonus: 0, shaved: new Set(), bonusY: 1e9, step: 0, crossed: 0, mode: fixed ? 'play' : (G && G.mode === 'end' ? 'play' : 'title'), modeT: 0, msg: '', msgT: 0,
      lead: { x: s0 > 0 ? 150 : 210, y: 580, vx: 0, vy: 0, fd: 0, ph: 0, slow: 0 },
      kids: [], chain: [], dog: null, dogLane: -1, other: null, sitAt: -1, bellRang: false, parts: [], finger: null, lastLane: 0, aboard: 0, wrong: 0, quacks: 0, lossBy: {}, lossLog: [], intro: 0,
    });
    for (let i = 0; i < NK; i++) {
      const k = { id: i, x: G.lead.x - s0 * LL * (i + 1), y: 580, vx: 0, vy: 0, own: true, st: 'chain', t: 0, strain: 0, distract: 0, ph: r() * 2, fd: s0, wet: 0, pin: 0, catchUp: 0, cool: 0, near: 0, skin: SKINS[Math.floor(r() * 2)], hair: HAIRS[i % 4], ax: 0, ay: 0, wt: 0, tx: 0, ty: 0, swapT: 0 };
      G.kids.push(k); G.chain.push(k);
    }
    const back = (e, i) => { e.tr = []; for (let j = 60; j >= 1; j--) e.tr.push([e.x - s0 * 2.5 * j, 580]); };
    back(G.lead); G.kids.forEach(back);
    G.ground = paintGround();
    return G;
  }

  // ---------- geometry helpers ----------
  // push a circle out of a rect; returns true when it was touching
  function pushRect(p, rad, b) {
    const qx = clamp(p.x, b.x0, b.x1), qy = clamp(p.y, b.y0, b.y1);
    let dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy);
    if (d >= rad) return false;
    if (d < 0.001) { const l = p.x - b.x0, rr = b.x1 - p.x, t = p.y - b.y0, bt = b.y1 - p.y, m = Math.min(l, rr, t, bt); if (m === l) p.x = b.x0 - rad; else if (m === rr) p.x = b.x1 + rad; else if (m === t) p.y = b.y0 - rad; else p.y = b.y1 + rad; return true; }
    p.x = qx + dx / d * rad; p.y = qy + dy / d * rad; return true;
  }
  function pushCirc(p, rad, c) {
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), m = rad + c.r;
    if (d >= m) return false;
    if (d < 0.001) { p.x = c.x + m; return true; }
    p.x = c.x + dx / d * m; p.y = c.y + dy / d * m; return true;
  }
  // distance from a point to the surface of the nearest solid, and what it is
  function nearest(p) {
    let best = 1e9, what = null, obj = null;
    const rect = (b, nm) => { const d = Math.hypot(p.x - clamp(p.x, b.x0, b.x1), p.y - clamp(p.y, b.y0, b.y1)); if (d < best) { best = d; what = nm; obj = b; } };
    const circ = (c, nm) => { const d = Math.hypot(p.x - c.x, p.y - c.y) - c.r; if (d < best) { best = d; what = nm; obj = c; } };
    G.hedges.forEach((b) => rect(b, 'hedge')); G.benches.forEach((b) => rect(b, 'bench')); G.lamps.forEach((c) => circ(c, 'lamp')); G.ponds.forEach((c) => circ(c, 'pond'));
    return { d: best, what, obj };
  }
  function slideAll(p, rad) {      // hedges, benches, lamps, ponds are all solid for the leader, the dog and strays
    for (let i = 0; i < 2; i++) { G.hedges.forEach((b) => pushRect(p, rad, b)); G.benches.forEach((b) => pushRect(p, rad, b)); G.lamps.forEach((c) => pushCirc(p, rad, c)); G.ponds.forEach((c) => pushCirc(p, rad, c)); }
    p.x = clamp(p.x, rad, W - rad); p.y = clamp(p.y, 26, H - rad);
  }
  function say(txt) { G.msg = txt; G.msgT = 1.4; }
  function burst(x, y, n, ramp) { if (fixed && S.mode !== 'clip') return; for (let i = 0; i < n; i++) { const a = G.r() * TAU, v = 20 + G.r() * 50; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, life: 0.4 + G.r() * 0.3, ramp }); } }

  // ---------- one kid lets go ----------
  function letGo(k, why, from) {
    const i = G.chain.indexOf(k); if (i < 0) return;
    G.chain.splice(i, 1); k.strain = 0; k.distract = 0; k.v = 0; k.vx = 0; k.vy = 0; k.wt = 0; k.ax = k.x; k.ay = k.y;
    if (why === 'bump') { k.st = 'sit'; k.t = 4.2; say('BUMP! HANDS OFF'); S.sfx('bump'); burst(k.x, k.y - 6, 6, 'sand'); }
    else if (why === 'wet') { k.st = 'sit'; k.t = 3.2; k.wet = 1; say('SPLASH! SOAKED'); S.sfx('splash'); burst(k.x, k.y - 4, 10, 'water'); }
    else if (why === 'lure') { k.st = 'run'; k.t = 5; k.tx = from.x; k.ty = from.y; say('THE DUCKS! OFF HE GOES'); S.sfx('quack'); G.quacks++; }
    else { k.st = 'sit'; k.t = 1.6; say('HANDS SLIPPED'); S.sfx('pop'); }
    k.lost = (k.lost || 0) + 1; k.noCatch = why === 'bump' ? 1.6 : 0.9; (G.lossBy[why] = (G.lossBy[why] || 0) + 1); G.lossLog.push([why, Math.round(G.t * 10) / 10, Math.round(k.x), Math.round(k.y), G.crossed, i, G.dog ? Math.round(Math.hypot(G.dog.x - k.x, G.dog.y - k.y)) : -1, Math.round(nearest(k).d), nearest(k).what, k.pin > 0 ? 'pin' : '', (function(){ const pv = i > 0 ? G.chain[i - 1] : G.lead; return [Math.round(Math.hypot(pv.x - k.x, pv.y - k.y)), pv.pin > 0 ? 'ppin' : '', pv.st || 'lead', Math.round(Math.hypot(pv.vx || 0, pv.vy || 0)), Math.round(Math.hypot(k.vx, k.vy))]; })()]);
  }

  // every walker leaves a trail; the one behind follows the trail of the one in front, so a line goes round corners the way its teacher went
  function trailPoint(prev, dist) {
    let px = prev.x, py = prev.y, rem = dist; const tr = prev.tr;
    for (let j = tr.length - 1; j >= 0; j--) { const q = tr[j], sd = Math.hypot(q[0] - px, q[1] - py); if (sd >= rem && sd > 0) { const f = rem / sd; return [px + (q[0] - px) * f, py + (q[1] - py) * f, j]; } rem -= sd; px = q[0]; py = q[1]; }
    return [px, py, 0];
  }
  // can a walker of radius KR go straight from (ax, ay) to (bx, by) without touching a hedge?
  function clearTo(ax, ay, bx, by) {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 4)), m = KR - 2;
    for (let i = 2; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; for (const h of G.hedges) if (x > h.x0 - m && x < h.x1 + m && y > h.y0 - m && y < h.y1 + m) return false; }
    return true;
  }
  // where a kid walks to: the spot on the trail ahead of it, or, if a hedge is in the way, the nearest older spot it can see (the way the line really went)
  function aimFor(k, prev) {
    const T2 = trailPoint(prev, LL);
    if (clearTo(k.x, k.y, T2[0], T2[1])) {
      // a line cuts corners: the kid heads partly straight for the hand in front, so a tight turn drags the tail across the inside of it
      const sx = prev.x - k.x, sy = prev.y - k.y, sd = Math.hypot(sx, sy) || 1, bx = prev.x - sx / sd * LL, by = prev.y - sy / sd * LL, cx = T2[0] * (1 - CUT) + bx * CUT, cy = T2[1] * (1 - CUT) + by * CUT;
      if (clearTo(k.x, k.y, cx, cy)) return [cx, cy, T2[2]];
      return T2;
    }
    const tr = prev.tr;
    for (let j = T2[2]; j >= 0; j--) if (clearTo(k.x, k.y, tr[j][0], tr[j][1])) return tr[j];
    return T2;
  }
  function leaveTrail(e) { const tr = e.tr, l = tr[tr.length - 1]; if (!l || Math.hypot(l[0] - e.x, l[1] - e.y) > 2.5) { tr.push([e.x, e.y]); if (tr.length > 70) tr.shift(); } }

  // ---------- the round ----------
  function finish(kind) {
    if (G.over) return; G.over = true; G.mode = 'end'; G.modeT = 0; G.msg = ''; G.msgT = 0;
    const own = G.chain.filter((k) => k.own).length;
    G.aboard = kind === 'van' ? own : 0; G.wrong = kind === 'van' ? G.chain.length - own : 0;
    G.timeLeft = Math.max(0, G.bell - G.t);
    if (kind === 'van') { G.won = G.aboard >= NEED; G.why = G.won ? 'ALL ABOARD!' : G.wrong > 1 ? 'WRONG KIDS ON THE VAN' : 'TOO MANY LEFT BEHIND'; G.score = G.aboard * 100 + Math.floor(G.timeLeft) * 3 + G.bonus; S.sfx(G.won ? 'win' : 'lose'); }
    else { G.won = false; G.why = 'THE VAN HAS GONE'; G.score = G.chain.filter((k) => k.own).length * 20 + G.bonus; S.sfx('lose'); }
  }

  function stepGame(dt) {
    G.frame++;
    if (G.mode === 'title') { G.t0 = (G.t0 || 0) + dt; if (S.input.pressed) { G.mode = 'play'; G.modeT = 0; } else return; }
    G.modeT += dt;
    if (G.msgT > 0) G.msgT -= dt;
    const live = !G.over, inp = S.input, ld = G.lead, rnd = G.rnd, r = G.r;
    if (live) { G.t += dt; const left = G.bell - G.t; if (left <= 10 && !G.bellRang) { G.bellRang = true; S.sfx('bell'); say('THE BELL! HURRY'); } if (left <= 0) { finish('bell'); } }

    // the leader: walks to where the finger is; slower when not far from it; puddles slow
    let tvx = 0, tvy = 0; G.finger = null;
    if (live && inp.down) {
      const dx = inp.x - ld.x, dy = inp.y - ld.y, d = Math.hypot(dx, dy); G.finger = { x: inp.x, y: inp.y };
      if (d > 1) { const sp = VL * clamp(d / 26, 0, 1) * (ld.slow > 0 ? 0.55 : 1); tvx = dx / d * sp; tvy = dy / d * sp; }
    }
    const a = 1 - Math.exp(-dt / 0.07); ld.vx += (tvx - ld.vx) * a; ld.vy += (tvy - ld.vy) * a;
    ld.x += ld.vx * dt; ld.y += ld.vy * dt; slideAll(ld, LR);
    if (ld.slow > 0) ld.slow -= dt;
    // a sitting kid holds the line: the teacher cannot go further than the line reaches
    if (live) { const si = G.chain.findIndex((k) => k.st === 'sit'); if (si >= 0) { const k = G.chain[si], reach = (si + 1) * LL + 10, dx = ld.x - k.x, dy = ld.y - k.y, d = Math.hypot(dx, dy); if (d > reach) { ld.x = k.x + dx / d * reach; ld.y = k.y + dy / d * reach; ld.vx *= 0.5; ld.vy *= 0.5; } } }
    const sp = Math.hypot(ld.vx, ld.vy); if (sp > 4) { ld.ph += sp * dt * 0.16; ld.fd = Math.abs(ld.vx) > 8 ? Math.sign(ld.vx) : ld.fd; ld.up = ld.vy < -6; }

    // escalation: the number of hedges the leader has passed
    if (live) {
      let c = 0; G.hedges.forEach((b) => { if (ld.y < b.y0 - 4) c++; }); G.crossed = c;
      const stp = Math.min(3, c);
      if (stp > G.step) {
        G.step = stp;
        if (stp === 2) { G.puddles.forEach((p) => { p.live = true; }); G.sitAt = G.t + 3 + r() * 4; say('RAIN! PUDDLES'); }
        if (stp === 3) { const d = r() < 0.5 ? 1 : -1; G.other = { on: true, d, x: d > 0 ? -150 : W + 150, speed: 40 + r() * 8, wait: 0, kids: [], nextX: 0 }; for (let i = 0; i < 6; i++) G.other.kids.push({ own: false, hair: HAIRS[(i + 2) % 4], skin: SKINS[i % 2], swapT: 0 }); say('ANOTHER SCHOOL!'); }
      }
      // the dog: a new run in every lane from step 1
      if (G.step >= 1) {
        const lane = clamp(Math.floor((ld.y > WALLY[0] + HT ? 0 : ld.y > WALLY[1] + HT ? 1 : ld.y > WALLY[2] + HT ? 2 : ld.y > WALLY[3] + HT ? 3 : 4)), 0, 4);
        if (lane !== G.dogLane && lane >= 1) { G.dogLane = lane; const side = r() < 0.5 ? -1 : 1; G.dog = { x: side < 0 ? 6 : W - 6, y: LANEC[lane] + (r() - 0.5) * 30, vx: 0, vy: 0, tx: 180, ty: LANEC[lane], t: 0, fd: -side, ph: 0, barkT: 0.5 }; }
      }
      if (G.sitAt > 0 && G.t >= G.sitAt) {
        const cand = G.chain.filter((k, i) => i >= 1 && k.st === 'chain' && k.pin <= 0); if (cand.length) { const k = cand[Math.floor(r() * cand.length)]; k.st = 'sit'; k.t = SIT_T; k.vx = 0; k.vy = 0; say('SOMEONE SAT DOWN'); S.sfx('sit'); }
        G.sitAt = G.t + 9 + r() * 5;
      }
      // the van: the leader at its door ends the round
      if (Math.hypot(ld.x - DOOR.x, ld.y - DOOR.y) < DOOR.r) finish('van');
    }

    // the dog
    const dg = G.dog;
    if (dg) {
      dg.t -= dt; if (dg.t <= 0) { const lane = G.dogLane; dg.t = 1 + r() * 1.2; dg.tx = 30 + r() * 300; dg.ty = LANEC[lane] + (r() - 0.5) * 60; }
      const dx = dg.tx - dg.x, dy = dg.ty - dg.y, d = Math.hypot(dx, dy) || 1, sp2 = Math.min(80, d * 3); dg.vx += (dx / d * sp2 - dg.vx) * (1 - Math.exp(-dt / 0.15)); dg.vy += (dy / d * sp2 - dg.vy) * (1 - Math.exp(-dt / 0.15));
      dg.x += dg.vx * dt; dg.y += dg.vy * dt; slideAll(dg, 6); if (Math.abs(dg.vx) > 6) dg.fd = Math.sign(dg.vx); dg.ph += Math.hypot(dg.vx, dg.vy) * dt * 0.2;
      dg.barkT -= dt; if (dg.barkT <= 0 && live) { const near = G.kids.some((k) => Math.hypot(k.x - dg.x, k.y - dg.y) < 50); if (near) { S.sfx('bark'); dg.barkT = 1.6 + r(); } else dg.barkT = 0.5; }
    }
    // the other school's line, with the teacher at its head: hands swap where lines touch
    const ot = G.other;
    if (ot && ot.on) {
      if (ot.wait > 0) ot.wait -= dt; else {
        ot.x += ot.d * ot.speed * dt;
        if ((ot.d > 0 && ot.x - 6 * LL * ot.d > W + 20) || (ot.d < 0 && ot.x - 6 * LL * ot.d < -20)) { ot.wait = 2 + r() * 3; ot.d = -ot.d; ot.x = ot.d > 0 ? -20 : W + 20; }
      }
      ot.nodes = [{ x: ot.x, y: BAND, teacher: true }]; for (let i = 0; i < 6; i++) ot.nodes.push({ x: ot.x - ot.d * (i + 1) * LL, y: BAND + Math.sin(ot.x * 0.05 + i) * 1.5, k: ot.kids[i] });
      if (live && ot.wait <= 0) G.chain.forEach((k) => {
        if (k.swapT > 0) { k.swapT -= dt; return; }
        for (const n of ot.nodes) { if (!n.k) continue; if (Math.hypot(n.x - k.x, n.y - k.y) < 9 && n.k.swapT <= 0) { const o = k.own; k.own = n.k.own; n.k.own = o; k.swapT = 1.8; n.k.swapT = 1.8; S.sfx('swap'); say(k.own ? 'SWAPPED BACK' : 'HANDS SWAPPED!'); burst(k.x, k.y - 8, 6, 'white'); break; } }
      }); else ot.nodes.forEach((n) => { if (n.k && n.k.swapT > 0) n.k.swapT -= dt; });
    }

    // puddles grow in
    G.puddles.forEach((p) => { if (p.live && p.on < 1) p.on = Math.min(1, p.on + dt * 0.5); });

    // the chain
    const chain = G.chain, cap = VK;
    for (let i = 0; i < chain.length; i++) {
      const k = chain[i], prev = i ? chain[i - 1] : ld;
      const T2 = aimFor(k, prev);
      let dx = T2[0] - k.x, dy = T2[1] - k.y, d = Math.hypot(dx, dy) || 0.001;
      if (k.pin > 0) { k.pin -= dt; k.vx = 0; k.vy = 0; }
      else if (k.st === 'sit') { k.t -= dt; k.vx = 0; k.vy = 0; if (k.t <= 0) k.st = 'chain'; }
      else {
        const c = k.catchUp > 0 ? 1.45 : 1; if (k.catchUp > 0) k.catchUp -= dt;
        const spd = d > 0.8 ? Math.min((cap + Math.max(0, d - 30) * 3) * c, d * GAIN * c) : 0, tau = 0.12 + 0.012 * i;
        const e = 1 - Math.exp(-dt / tau); k.vx += (dx / d * spd - k.vx) * e; k.vy += (dy / d * spd - k.vy) * e;
      }
      // the dog scares: the kid swerves away from it
      if (dg) { const ex = k.x - dg.x, ey = k.y - dg.y, ed = Math.hypot(ex, ey); if (ed < 38 && ed > 0.1) { const f = (1 - ed / 38) * 170 * dt; k.vx += ex / ed * f; k.vy += ey / ed * f; } }
      k.x += k.vx * dt; k.y += k.vy * dt;
      const sp3 = Math.hypot(k.vx, k.vy); if (sp3 > 3) { k.ph += sp3 * dt * 0.16; if (Math.abs(k.vx) > 6) k.fd = Math.sign(k.vx); k.up = k.vy < -6; }
      if (!live) { slideAll(k, KR); continue; }
      // hedges are walls; benches and lamp posts trip the kid; the pond takes the kid in
      G.hedges.forEach((b) => pushRect(k, KR, b));
      let bumped = false;
      G.benches.forEach((b) => { if (pushRect(k, KR, b)) bumped = true; }); G.lamps.forEach((c2) => { if (pushCirc(k, KR, c2)) bumped = true; });
      let wet = false; G.ponds.forEach((c2) => { if (Math.hypot(k.x - c2.x, k.y - c2.y) < c2.r + 2) { wet = true; pushCirc(k, KR + 1, c2); } });
      k.x = clamp(k.x, KR, W - KR); k.y = clamp(k.y, 28, H - KR);
      if (wet) { letGo(k, 'wet'); i--; continue; }
      if (bumped && sp3 > 14 && k.catchUp <= 0) { letGo(k, 'bump'); i--; continue; }
      // puddles: a kid who steps in stops to look
      if (G.step >= 2 && k.pin <= 0) G.puddles.forEach((p) => { if (p.live && p.on > 0.7 && Math.hypot(k.x - p.x, k.y - p.y) < p.r - 2 && k.cool <= 0) { k.pin = 0.35; k.cool = 2.5; p.hit = 1; S.sfx('splash'); burst(k.x, k.y - 2, 5, 'water'); } });
      if (k.cool > 0) k.cool -= dt;
      // ducks: a kid near a pond starts to look, and goes
      let lure = null, lr = 0; G.ponds.forEach((c2) => { const dd = Math.hypot(k.x - c2.x, k.y - c2.y); if (dd < c2.lure && dd < (lure ? lr : 1e9)) { lure = c2; lr = dd; } });
      if (lure && k.st === 'chain') { k.distract += dt * (lure.edge ? 5.5 : 3.5) * (1 - lr / lure.lure); if (k.distract >= 1) { letGo(k, 'lure', lure); i--; continue; } } else k.distract = Math.max(0, k.distract - dt * 0.6);
      // the strain on the hands
      const nd = Math.hypot(prev.x - k.x, prev.y - k.y);
      if (nd > LL * 2.7 && k.st !== 'sit' && prev.st !== 'sit') k.strain += dt / 0.9; else k.strain = Math.max(0, k.strain - dt * 2.2);
      if (k.strain >= 1) { letGo(k, 'strain'); i--; continue; }
      // a close shave is worth points: past a hedge end, bench or post without touching it
      if (k.near > 0) k.near -= dt; else if (sp3 > 30) { const nr = nearest(k); if (nr.d >= KR + 0.4 && nr.d < KR + 3.4 && nr.what !== 'pond' && (nr.what !== 'hedge' || k.y < 520)) { k.near = 1.5; if (G.chain.length > 2 && !G.shaved.has(nr.obj) && ld.y < G.bonusY - 25) { G.shaved.add(nr.obj); G.bonusY = ld.y; G.bonus += 10; if (!fixed) G.parts.push({ txt: '+10', x: k.x, y: k.y - 20, vx: 0, vy: -16, life: 0.8 }); } } }
    }

    leaveTrail(ld); for (const k of G.chain) leaveTrail(k);
    // strays
    for (const k of G.kids) {
      if (G.chain.indexOf(k) >= 0) continue;
      if (k.st === 'sit') { k.t -= dt; if (k.t <= 0) { k.st = 'wander'; k.ax = k.x; k.ay = k.y; k.wt = 0; } }
      else if (k.st === 'run') { const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy); k.t -= dt; if (d > 14 && k.t > 0) { k.x += dx / d * 60 * dt; k.y += dy / d * 60 * dt; k.fd = Math.sign(dx) || k.fd; k.ph += dt * 6; } else { k.st = 'wander'; k.ax = k.tx; k.ay = k.ty; k.wt = 0; } }
      else if (k.st === 'wander') {
        k.wt -= dt; if (k.wt <= 0) { k.wt = 1.2 + r() * 2.2; const a2 = r() * TAU, rr = 10 + r() * 28; k.tx = k.ax + Math.cos(a2) * rr; k.ty = k.ay + Math.sin(a2) * rr * 0.7; if (r() < 0.3) { k.tx = k.x; k.ty = k.y; } }
        const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy); if (d > 2) { k.x += dx / d * 28 * dt; k.y += dy / d * 28 * dt; k.fd = Math.sign(dx) || k.fd; k.ph += dt * 4; }
      }
      if (dg) { const ex = k.x - dg.x, ey = k.y - dg.y, ed = Math.hypot(ex, ey); if (ed < 30 && ed > 0.1) { k.x += ex / ed * 40 * dt; k.y += ey / ed * 40 * dt; } }
      slideAll(k, KR);
      if (k.wet > 0 && k.st !== 'sit') k.wet = Math.max(0.4, k.wet - dt * 0.05);
      if (k.noCatch > 0) k.noCatch -= dt;
      if (live && k.noCatch <= 0 && Math.hypot(ld.x - k.x, ld.y - k.y) < 14) { k.st = 'chain'; k.strain = 0; k.distract = 0; k.vx = 0; k.vy = 0; k.catchUp = 2.5; k.tr = [[k.x, k.y]]; k.cool = 1; G.chain.push(k); S.sfx('pick'); say('GOT ' + (G.chain.filter((q) => q.own).length) + ' OF ' + NK); if (G.chain.length >= NK) G.msg = 'ALL TOGETHER AGAIN'; }
    }
    if (ld.slow <= 0 && G.step >= 2) G.puddles.forEach((p) => { if (p.live && p.on > 0.7 && Math.hypot(ld.x - p.x, ld.y - p.y) < p.r) ld.slow = 0.5; });
    // particles
    for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += 120 * dt; }
    G.puddles.forEach((p) => { if (p.hit > 0) p.hit -= dt * 1.5; });
  }

  // ---------- ground (drawn once per round) ----------
  function g2(h) { return h.k === 3 ? R.lawn : R.sand; }
  function paintGround() {
    const b = HD.Buf(W, H, true), seed = G.seed;
    const h2 = (ix, iy) => HD.hash(ix + iy * 57.3, seed * 1.7);
    const n2 = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = h2(ix, iy), c = h2(ix + 1, iy), d = h2(ix, iy + 1), e = h2(ix + 1, iy + 1); return a + (c - a) * u + (d - a) * v + (a - c - d + e) * u * v; };
    const fb = (x, y) => n2(x / 40 + 3, y / 32) * 0.85 + n2(x / 19, y / 15) * 0.15;
    b.rect(0, 0, W, H, R.lawn, (px, py) => (fb(px, py) > 0.6 ? 4 : 3));
    for (let k = 0; k < 3; k++) { const y0 = G.gaps[k + 1].y + HT, y1 = G.gaps[k].y - HT; b.rect(0, y0, W, y1 - y0, R.sand, (px, py) => (fb(px + 90, py) > 0.6 ? 4 : 3)); }
    // the start lawn's path and the van's lawn with its crossing footpath
    b.rect(0, G.gaps[0].y + HT + 40, W, 36, R.sand, (px, py) => (py < G.gaps[0].y + HT + 42 || py >= G.gaps[0].y + HT + 74 ? 2 : fb(px + 30, py) > 0.6 ? 4 : 3));
    b.rect(0, BAND - 16, W, 32, R.sand, (px, py) => (py < BAND - 14 || py >= BAND + 14 ? 2 : fb(px + 50, py) > 0.6 ? 4 : 3));
    b.rect(DOOR.x - 20, 70, 40, BAND - 70, R.sand, (px, py) => (px < DOOR.x - 18 || px >= DOOR.x + 18 ? 2 : 3));
    // the shade of every hedge on the ground behind and in front
    G.gaps.forEach((g) => { const x0 = g.s > 0 ? g.xin : 0, x1 = g.s > 0 ? W : g.xin, y0 = g.y - HT, y1 = g.y + HT; b.rect(x0, y0, x1 - x0, y1 - y0, g.k === 3 ? R.lawn : R.sand, (px, py) => (fb(px + 90, py) > 0.6 ? 4 : 3)); });
    G.hedges.forEach((h) => { b.rect(h.x0, h.y1, h.x1 - h.x0, 5, g2(h), 2); });
    return b;
  }

  // ---------- drawing ----------
  let nb = null, off = null, octx = null, img = null, o32 = null, cv = null, mctx = null, Kscale = 3;
  const items = [];

  function skinR(n) { return R[n] === undefined ? HD.RI[n] : R[n]; }
  function kidSprite(b, id, x, y, o) {
    x = Math.round(x); y = Math.round(y);
    HD.shadow(b, x, y, 6, 2.2);
    const jc = o.jacket, sk = HD.RI[o.skin], hr = R[o.hair], dim = o.wet ? 1 : 0;
    if (o.sit) {
      b.rect(x - 4, y - 3, 3, 3, R.pants, 2, id); b.rect(x + 1, y - 3, 3, 3, R.pants, 2, id);
      b.ell(x, y - 7, 4, 4.2, jc, (px, py, nx, ny) => Math.max(0, HD.lit3(nx, ny) - dim), id);
      b.ell(x, y - 12.5, 3.4, 3.5, sk, undefined, id); b.ell(x, y - 14.2, 3.7, 2.6, hr, undefined, id);
    } else {
      const a = o.ph > 0.5 && Math.floor(o.ph * 2) % 2 === 0 ? 1 : 0;
      b.rect(x - 3, y - 5, 2, 5 - a, R.pants, 2, id); b.rect(x + 1, y - 5, 2, 4 + a, R.pants, 2, id);
      b.ell(x, y - 9, 4, 4.6, jc, (px, py, nx, ny) => Math.max(0, HD.lit3(nx, ny) - dim), id);
      b.ell(x, y - 15.6, 3.5, 3.6, sk, undefined, id);
      if (o.up) b.ell(x, y - 15.4, 3.6, 3.3, hr, undefined, id); else b.ell(x, y - 17.2, 3.7, 2.5, hr, undefined, id);
    }
    b.outline(id);
    if (!o.up) { const ey = o.sit ? y - 12.5 : y - 15.4, fd = o.fd > 0 ? 1 : o.fd < 0 ? -1 : 0; b.put(x - 1 + (fd > 0 ? 1 : 0), ey, 'ink', 0, 0, 1); b.put(x + 1 + (fd < 0 ? -1 : 0), ey, 'ink', 0, 0, 1); }
  }
  function teacherSprite(b, id, x, y, o) {
    x = Math.round(x); y = Math.round(y);
    HD.shadow(b, x, y, 7, 2.6);
    const a = o.ph > 0.5 && Math.floor(o.ph * 2) % 2 === 0 ? 1 : 0, sk = HD.RI['skin'];
    b.rect(x - 3, y - 6, 3, 6 - a, R.pants, 2, id); b.rect(x + 1, y - 6, 3, 5 + a, R.pants, 2, id);
    b.ell(x, y - 11.5, 5, 5.8, o.vest, (px, py, nx, ny) => HD.lit3(nx, ny), id);
    b.rect(x - 4, y - 11, 9, 1, 'white', 4, id);
    b.ell(x, y - 19, 3.9, 4, sk, undefined, id);
    b.ell(x, y - 21.2, 4.4, 2.8, o.hat, undefined, id); b.rect(x - 4, y - 20, 9, 1, o.hat, 2, id);
    b.outline(id);
    if (!o.up) { b.put(x - 1, y - 18.6, 'ink', 0, 0, 1); b.put(x + 1, y - 18.6, 'ink', 0, 0, 1); }
  }
  function dogSprite(b, id, d) {
    const x = Math.round(d.x), y = Math.round(d.y), f = d.fd || 1, ph = Math.floor(d.ph * 2) % 2;
    HD.shadow(b, x, y, 8, 2.4);
    b.rect(x - 5, y - 4, 2, 4 - ph, R.bark, 1, id); b.rect(x + 3, y - 4, 2, 3 + ph, R.bark, 1, id); b.rect(x - 2, y - 4, 2, 3 + ph, R.bark, 2, id); b.rect(x + 1, y - 4, 2, 4 - ph, R.bark, 2, id);
    b.ell(x, y - 7, 7, 3.6, R.dog, undefined, id);
    b.line(x - f * 7, y - 8, x - f * 10, y - 12 + ph * 2, R.dog, 3, 2, id);
    b.ell(x + f * 7, y - 10, 3.6, 3.2, R.dog, undefined, id); b.ell(x + f * 5, y - 13, 1.6, 2.3, R.bark, 2, id); b.ell(x + f * 10, y - 9, 1.8, 1.4, R.bark, 1, id);
    b.outline(id);
    b.put(x + f * 8, y - 11, 'ink', 0, 0, 1);
  }
  function hedgeDraw(b, h) {
    const w = h.x1 - h.x0, id = 100 + h.k;
    b.rect(h.x0, h.y0, w, h.y1 - h.y0, R.hedge, 2, id);
    b.rect(h.x0, h.y0 - 3, w, 9, R.hedge, 3, id);
    for (let x = h.x0 + 6, n = 0; x < h.x1 - 2; x += 12, n++) b.ell(clamp(x + (n % 2) * 2, h.x0 + 7, h.x1 - 7), h.y0 + 1 - (n % 2), 7, 5, R.hedge, (px, py, nx, ny) => (ny < -0.2 ? 5 : ny < 0.3 ? 4 : 3), id);
    b.rect(h.x0, h.y1 - 3, w, 3, R.hedge, 1, id);
    b.rect(h.x0, h.y0 - 3, 1, 1, R.hedge, 3, id);
    // the cut end of a hedge facing the gap
    const endx = h.x0 === 0 ? h.x1 : h.x0; b.rect(endx - 1, h.y0 - 3, 2, h.y1 - h.y0 + 3, R.hedge, 1, id);
  }
  function benchDraw(b, c, i) {
    const id = 110 + i, x0 = Math.round(c.x0), x1 = Math.round(c.x1), y0 = Math.round(c.y0), w = x1 - x0;
    HD.shadow(b, (x0 + x1) / 2, c.y1 + 1, w / 2 + 2, 2.5);
    b.rect(x0, y0 - 5, w, 4, 'plank', 4, id); b.rect(x0, y0 - 5, w, 1, 'plank', 5, id);
    b.rect(x0, y0 - 1, w, 4, 'plank', 3, id); b.rect(x0, y0 + 3, w, 1, 'plank', 2, id);
    b.rect(x0 + 1, y0 + 4, 2, 5, 'ink', 2, id); b.rect(x1 - 3, y0 + 4, 2, 5, 'ink', 2, id);
    b.outline(id, false);
  }
  function lampDraw(b, c, i) {
    const id = 120 + i, x = Math.round(c.x), y = Math.round(c.y);
    HD.shadow(b, x, y, 6, 2);
    b.rect(x - 1, y - 34, 3, 34, R.pole, (px) => (px >= x ? 3 : 2), id); b.rect(x - 4, y - 3, 9, 3, R.pole, 3, id);
    b.rect(x - 5, y - 40, 11, 6, R.pole, 2, id); b.rect(x - 4, y - 34, 9, 7, 'gold', (px, py) => (py > y - 31 ? 5 : 4), id, 1);
    b.rect(x - 6, y - 42, 13, 3, R.pole, 3, id);
    b.outline(id, false);
  }
  const DUCK = ['....ww..', '...wwww.', '...wwkwo', '.wwwwww.', 'wwwwwww.', '.wwwww..'];
  function duck(b, x, y, f, id) {
    for (let j = 0; j < DUCK.length; j++) for (let i = 0; i < 8; i++) {
      const ch = DUCK[j][i]; if (ch === '.') continue; const px = f > 0 ? x + i - 4 : x + 3 - i;
      if (ch === 'w') b.put(px, y + j - 5, R.duck, j < 2 ? 5 : j < 4 ? 4 : 3, id); else if (ch === 'o') b.put(px, y + j - 5, 'gold', 4, id, 1); else b.put(px, y + j - 5, 'ink', 0, id, 1);
    }
    b.outline(id, false);
  }
  function pondDraw(b, p, i, t) {
    const id = 130 + i, x = Math.round(p.x), y = Math.round(p.y);
    b.ell(x, y, p.r + 2, p.r + 2, 'stone', (px, py, nx, ny) => (ny < -0.2 && nx > -0.4 ? 4 : 3), id);
    b.ell(x, y, p.r, p.r, R.water, (px, py, nx, ny) => (ny > 0.55 ? 2 : (ny + nx * 0.4) < -0.62 ? 4 : 3), id);
    // two ducks that drift round the pond
    for (let d = 0; d < 2; d++) { const a = t * (0.5 + d * 0.2) + d * 3.1, dx = Math.round(x + Math.cos(a) * p.r * 0.45), dy = Math.round(y + Math.sin(a) * p.r * 0.3 + 3), f = -Math.sin(a) * (d ? -1 : 1) > 0 ? 1 : -1; duck(b, dx, dy, f, 140 + i * 2 + d); }
  }
  function puddleDraw(b, p, t) {
    if (!p.live || p.on <= 0) return; const rr = p.r * p.on, x = Math.round(p.x), y = Math.round(p.y);
    b.ell(x, y, rr, rr * 0.7, R.puddle, (px, py, nx, ny) => (ny < -0.3 && nx > -0.3 ? 5 : ny < 0.4 ? 4 : 3), 0);
    if (p.hit > 0) { const q = 1 - p.hit, ra = 4 + q * 9; for (let a = 0; a < 20; a++) b.put(x + Math.cos(a / 20 * TAU) * ra, y + Math.sin(a / 20 * TAU) * ra * 0.7, 'white', 5, 0, 1); }
  }
  function vanDraw(b, t) {
    const id = 150, x0 = 140, x1 = 220;
    HD.shadow(b, 180, 80, 44, 4);
    b.rect(x0, 34, x1 - x0, 40, R.vanY, (px, py) => (py < 38 ? 5 : py > 68 ? 2 : 4), id); b.rect(x0 + 2, 30, x1 - x0 - 4, 6, R.vanY, 5, id);
    for (let i = 0; i < 5; i++) { const wx = x0 + 6 + i * 15; if (i === 2) continue; b.rect(wx, 40, 11, 9, R.glass, (px, py) => (py < 43 ? 5 : 4), id); }
    b.rect(166, 40, 28, 33, 'ink', 1, id); b.rect(168, 42, 24, 31, 'wood', 2, id);     // the open sliding door: seats inside
    b.rect(170, 56, 8, 8, 'wine', 3, id); b.rect(182, 56, 8, 8, 'wine', 3, id); b.rect(170, 44, 8, 8, 'wine', 2, id); b.rect(182, 44, 8, 8, 'wine', 2, id);
    b.rect(x0, 58, 26, 2, 'ink', 2, id); b.rect(x1 - 26, 58, 26, 2, 'ink', 2, id);
    b.ell(156, 74, 7, 5, R.tyre, 1, id); b.ell(204, 74, 7, 5, R.tyre, 1, id); b.rect(x0, 70, x1 - x0, 3, 'rock', 4, id);
    b.rect(x0 + 4, 52, 6, 4, 'red', 4, id, 1);
    b.outline(id);
  }

  function addItem(y, fn) { items.push({ y, fn }); }
  function linkDraw(b, ax, ay, bx, by, strain, own) {
    const sh = strain > 0.45 ? 'red' : 'skin', s2 = strain > 0.45 ? 5 : 4;
    b.line(Math.round(ax), Math.round(ay), Math.round(bx), Math.round(by), sh, s2, 2, 0, 1);
  }

  function render() {
    const b = nb; HD.copyWin(b, G.ground, 0, 0);
    const t = G.t0 !== undefined && G.mode === 'title' ? G.t0 : G.t + (G.over ? G.modeT : 0);
    items.length = 0;
    G.hedges.forEach((h) => addItem(h.y1 - 3, () => hedgeDraw(b, h)));
    G.benches.forEach((c, i) => addItem(c.y1, () => benchDraw(b, c, i)));
    G.lamps.forEach((c, i) => addItem(c.y, () => lampDraw(b, c, i)));
    G.ponds.forEach((c, i) => addItem(c.y - c.r + 1, () => pondDraw(b, c, i, t)));
    addItem(70, () => vanDraw(b, t));
    G.puddles.forEach((p) => addItem(p.y - 30, () => puddleDraw(b, p, t)));
    // the teacher and the line
    const ld = G.lead, chain = G.chain, pts = [ld].concat(chain);
    for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i], st = chain[i - 1].strain; addItem(Math.max(p0.y, p1.y) - 0.4, () => linkDraw(b, p0.x, p0.y - (i === 1 ? 10 : 9), p1.x, p1.y - 9, st, true)); }
    addItem(ld.y, () => teacherSprite(b, 30, ld.x, ld.y, { ph: ld.ph, up: ld.up, vest: R.vest, hat: 'sp1' }));
    G.kids.forEach((k) => {
      const inChain = chain.indexOf(k) >= 0;
      addItem(k.y, () => {
        kidSprite(b, 1 + k.id, k.x, k.y, { jacket: k.own ? R.jm : R.jt, skin: k.skin, hair: k.hair, ph: k.ph, fd: k.fd, up: k.up, sit: k.st === 'sit', wet: k.wet });
        if (k.distract > 0.12 && inChain) { const w2 = Math.round(8 * Math.min(1, k.distract)); b.rect(Math.round(k.x) - 4, Math.round(k.y) - 26, 8, 2, 'ink', 1, 0, 1); b.rect(Math.round(k.x) - 4, Math.round(k.y) - 26, Math.max(1, w2), 2, 'gold', 4, 0, 1); }
        if (!inChain && (k.st === 'run' || k.st === 'wander') && k.id >= 0) { const bob = Math.floor(G.t * 3 + k.id) % 2; b.put(Math.round(k.x), Math.round(k.y) - 24 - bob, 'red', 4, 0, 1); b.put(Math.round(k.x), Math.round(k.y) - 23 - bob, 'red', 4, 0, 1); b.put(Math.round(k.x), Math.round(k.y) - 21 - bob, 'red', 4, 0, 1); }
        if (k.st === 'sit') { b.put(Math.round(k.x) + 5, Math.round(k.y) - 20, 'sp1', 5, 0, 1); b.put(Math.round(k.x) + 6, Math.round(k.y) - 21, 'sp1', 5, 0, 1); b.put(Math.round(k.x) + 5, Math.round(k.y) - 22, 'sp1', 5, 0, 1); }
      });
    });
    if (G.dog) addItem(G.dog.y, () => dogSprite(b, 32, G.dog));
    if (G.other && G.other.nodes) {
      const nd = G.other.nodes;
      for (let i = 1; i < nd.length; i++) addItem(Math.max(nd[i].y, nd[i - 1].y) - 0.4, () => linkDraw(b, nd[i - 1].x, nd[i - 1].y - 9, nd[i].x, nd[i].y - 9, 0, false));
      nd.forEach((n, i) => addItem(n.y, () => { if (n.teacher) teacherSprite(b, 31, n.x, n.y, { ph: n.x * 0.05, up: false, vest: R.jt, hat: 'wine' }); else kidSprite(b, 20 + i, n.x, n.y, { jacket: n.k.own ? R.jm : R.jt, skin: n.k.skin, hair: n.k.hair, ph: n.x * 0.05, fd: G.other.d, up: false, sit: false, wet: 0 }); }));
    }
    items.sort((a, c) => a.y - c.y);
    for (const it of items) it.fn();
    // particles
    G.parts.forEach((p) => { if (p.txt) return; b.rect(Math.round(p.x), Math.round(p.y), 2, 2, p.ramp, p.ramp === 'white' ? 5 : 4, 0, 1); });
    // the finger
    if (G.finger && G.mode === 'play') { const fx = Math.round(G.finger.x), fy = Math.round(G.finger.y); for (let a = 0; a < 24; a++) b.put(fx + Math.cos(a / 24 * TAU) * 6, fy + Math.sin(a / 24 * TAU) * 6, 'white', 5, 0, 1); }
    // the last pass: ramp and shade become colour
    HD.resolve(b, null, o32, { night: 0, bg: 0xff1a1010 });
    octx.putImageData(img, 0, 0);
    hud(octx);
    mctx.imageSmoothingEnabled = false; mctx.drawImage(off, 0, 0, W * Kscale, H * Kscale);
  }

  function T(c, str, x, y, k, col, al) { HD.text(c, str, x, y, k || 1, col || '#fff4d8', '#04030a', al || 'center'); }
  function hud(c) {
    // the top strip: kids with you, the bell's clock, the score
    c.fillStyle = 'rgba(4, 3, 10, 0.78)'; c.fillRect(0, 0, W, 22);
    const mine = G.chain.filter((k) => k.own).length, wrong = G.chain.length - mine;
    for (let i = 0; i < NK; i++) { const x = 8 + i * 9; c.fillStyle = i < mine ? '#d8362e' : i < mine + wrong ? '#2e6ee0' : '#3a3450'; c.fillRect(x, 8, 7, 7); c.fillStyle = '#f2b48e'; if (i < mine + wrong) c.fillRect(x + 2, 5, 3, 3); }
    const left = Math.max(0, G.over && G.timeLeft !== undefined ? G.timeLeft : G.bell - G.t), f = left / BELL, bx = 100, bw = 150;
    c.fillStyle = '#1a1428'; c.fillRect(bx, 8, bw, 7); c.fillStyle = left < 12 ? '#ff6a5a' : '#ffd23a'; c.fillRect(bx, 8, Math.round(bw * f), 7);
    c.fillStyle = '#ffd23a'; c.fillRect(bx - 11, 7, 7, 8); c.fillRect(bx - 9, 5, 3, 2); c.fillStyle = '#fff4a8'; c.fillRect(bx - 10, 9, 2, 4);
    T(c, String(G.over ? G.score : G.bonus + mine * 100), W - 8, 8, 1, '#ffd23a', 'right');
    if (G.msgT > 0 && G.mode === 'play') { const m = G.msg; c.fillStyle = 'rgba(4, 3, 10, 0.7)'; const w = m.length * 6 + 10; c.fillRect(Math.round(W / 2 - w / 2), 26, w, 13); T(c, m, W / 2, 29, 1, '#fff4d8'); }
    if (G.mode === 'play' && !G.over && G.modeT < 6 && G.crossed === 0) { c.fillStyle = 'rgba(4, 3, 10, 0.7)'; c.fillRect(30, 604, 300, 24); T(c, 'DRAG TO WALK THE LINE TO THE VAN', W / 2, 608, 1); T(c, 'BEFORE THE BELL', W / 2, 618, 1, '#ffd23a'); }
    if (G.mode === 'title') {
      c.fillStyle = 'rgba(4, 3, 10, 0.84)'; c.fillRect(24, 210, 312, 168); c.fillStyle = '#6e360a'; c.fillRect(32, 210, 296, 1); c.fillRect(32, 377, 296, 1);
      T(c, 'CROCODILE LINE', W / 2, 224, 3, '#ffd23a');
      T(c, 'DRAG TO WALK THE TEACHER', W / 2, 262, 1); T(c, 'THE KIDS FOLLOW HAND IN HAND', W / 2, 276, 1);
      T(c, 'TIGHT TURNS BUMP THE TAIL', W / 2, 296, 1, '#ff9284'); T(c, 'WIDE TURNS TEMPT THE DUCKS', W / 2, 310, 1, '#8ad0f0');
      T(c, 'GET 6 OF 8 TO THE VAN', W / 2, 330, 1); T(c, 'BEFORE THE BELL', W / 2, 344, 1);
      if (Math.floor((G.t0 || 0) * 2) % 2 === 0) T(c, 'TAP TO START', W / 2, 362, 1, '#ffffff');
    }
    if (G.mode === 'end' && G.modeT > 0.9) {
      c.fillStyle = 'rgba(4, 3, 10, 0.86)'; c.fillRect(30, 250, 300, 150); c.fillStyle = '#6e360a'; c.fillRect(38, 250, 284, 1); c.fillRect(38, 399, 284, 1);
      const col = G.won ? '#bff7c0' : '#ffc0b4';
      T(c, G.why, W / 2, 264, G.why.length > 14 ? 1 : 2, col);
      T(c, G.aboard + ' OF ' + NK + ' KIDS ON THE VAN', W / 2, 292, 1);
      if (G.wrong > 0) T(c, G.wrong + ' WRONG KIDS AMONG THEM', W / 2, 306, 1, '#8ab4ff');
      T(c, 'SCORE ' + G.score, W / 2, 326, 2, '#ffd23a');
      if (Math.floor(G.modeT * 2) % 2 === 0) T(c, 'TAP TO TRY AGAIN', W / 2, 372, 1, '#ffffff');
    }
    G.parts.forEach((p) => { if (p.txt) T(c, p.txt, p.x, p.y, 1, '#bff7c0'); });
  }

  // ---------- the player: tests and the start-screen-free bot ----------
  function lineHitsHedge(ax, ay, bx, by) {
    for (const h of G.hedges) { const n = 8; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; if (x > h.x0 - 4 && x < h.x1 + 4 && y > h.y0 - 4 && y < h.y1 + 4) return true; } }
    return false;
  }
  function observe() {
    return {
      t: G.t, timeLeft: Math.max(0, G.bell - G.t), step: G.step, mode: G.mode, lead: { x: G.lead.x, y: G.lead.y }, finger: G.finger ? { x: G.finger.x, y: G.finger.y } : null,
      kids: G.kids.map((k) => ({ id: k.id, x: k.x, y: k.y, own: k.own, st: k.st, strain: k.strain, distract: k.distract, inChain: G.chain.indexOf(k) >= 0 })),
      hedges: G.hedges.map((h) => ({ x0: h.x0, y0: h.y0, x1: h.x1, y1: h.y1 })), gaps: G.gaps.map((g) => ({ y: g.y, side: g.s, gw: g.gw, xin: g.xin, xedge: g.xedge })),
      benches: G.benches.map((c) => ({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 })), lamps: G.lamps.map((c) => ({ x: c.x, y: c.y, r: c.r })), ponds: G.ponds.map((c) => ({ x: c.x, y: c.y, r: c.r, lure: c.lure })),
      puddles: G.puddles.filter((p) => p.live && p.on > 0.5).map((p) => ({ x: p.x, y: p.y, r: p.r })), dog: G.dog ? { x: G.dog.x, y: G.dog.y } : null,
      other: G.other && G.other.nodes && G.other.wait <= 0 ? G.other.nodes.map((n) => ({ x: n.x, y: n.y })) : null, door: { x: DOOR.x, y: DOOR.y },
    };
  }
  let lastSide = 0, escape = 0, escapeDir = 1, stuckT = 0; const stuckHist = [];
  let styleBias = 0;      // test hook: -1 always tight, 1 always wide
  function intended(o) {
    const L = o.lead, stop = { down: true, x: L.x, y: L.y };
    const chainKids = o.kids.filter((k) => k.inChain);
    if (chainKids.some((k) => k.st === 'sit') || chainKids.some((k) => k.strain > 0.4)) return stop;
    stuckHist.push(L.x * 1000 + L.y); if (stuckHist.length > 200) stuckHist.shift();
    if (escape > 0) { escape--; const lane = [573, 450, 350, 250, 140].reduce((q, c) => (Math.abs(c - L.y) < Math.abs(q - L.y) ? c : q), 573); return { down: true, x: L.x + (escapeDir || 1) * 30, y: lane }; }
    // which wall is next
    let k = 0; while (k < o.hedges.length && L.y < o.hedges[k].y0 - 4) k++;
    const secs = o.timeLeft;
    const rem = Math.max(0, L.y - o.door.y) * 1.0 + (4 - k) * 260;
    const slack = secs - rem / 52;
    let tx, ty;
    if (k >= o.hedges.length) {
      tx = o.door.x; ty = o.door.y;
      if (o.other && L.y > 130 && L.y < 195) {      // another school's line is crossing: wait until it has passed our way to the van or is still well off
        const dir = Math.sign(o.other[0].x - o.other[1].x), tx0 = o.other[0].x, free = dir > 0 ? (o.other.every((n) => n.x > 250) || tx0 < -45) : (o.other.every((n) => n.x < 110) || tx0 > 405);
        if (!free) return stop;
      }
    } else {
      const g = o.gaps[k], frac = styleBias > 0 ? 0.8 : styleBias < 0 ? 0.12 : slack > 22 ? 0.5 : slack > 10 ? 0.34 : 0.16;
      const xp = g.xin + g.side * g.gw * frac;
      if (L.y > g.y + 8) { if (Math.abs(L.x - xp) > 16 && L.y > g.y + 26) { tx = xp; ty = g.y + 34; } else { tx = xp; ty = g.y - 46; } }
      else { tx = xp; ty = g.y - 46; }
      if (L.y < g.y + 8 && L.y > g.y - 44) { tx = xp; ty = g.y - 50; }
    }
    // a stray the clock allows: close by on this stretch of the walk (the more the line has lost, the further it will go back)
    const have = chainKids.length, hungry = have < 7;
    let best = null, bd = 1e9;
    o.kids.forEach((s2) => { if (s2.inChain) return; const d = Math.hypot(s2.x - L.x, s2.y - L.y); if (d < bd && d < (hungry ? 150 : 70) && !lineHitsHedge(L.x, L.y, s2.x, s2.y)) { bd = d; best = s2; } });
    if (best && slack > (hungry ? 0 : 8) && secs > bd / 30 + 8) { tx = best.x; ty = best.y; }
    // steer: head for the wanted spot, pushed away from what the line would catch on, and round anything standing straight ahead
    stuckT = (o.t < 0.5) ? 0 : stuckT; if (o.t < 0.2) { stuckHist.length = 0; escape = 0; }
    if (stuckHist.length >= 200) { const q = stuckHist[0], qx = Math.floor(q / 1000), qy = q - qx * 1000; if (Math.hypot(qx - L.x, qy - L.y) < 8) { escape = 60; escapeDir = (tx - L.x) >= 0 ? 1 : -1; stuckHist.length = 0; } }
    let dx = tx - L.x, dy = ty - L.y, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const hx = dx, hy = dy;
    const push = (px, py, R2, w) => { const ex = L.x - px, ey = L.y - py, ed = Math.hypot(ex, ey); if (ed < R2 && ed > 0.1) { dx += ex / ed * (1 - ed / R2) * w; dy += ey / ed * (1 - ed / R2) * w; } };
    const round = (cx, cy, R2, w) => {
      const ox = cx - L.x, oy = cy - L.y, od = Math.hypot(ox, oy); if (od > R2 || od < 0.1 || ox * hx + oy * hy < 0) return;
      const cr = hx * oy - hy * ox, side = Math.abs(cr) < 5 ? (lastSide || 1) : (cr > 0 ? -1 : 1); lastSide = side; const k2 = (1 - od / R2) * w;
      dx += -hy * side * -1 * k2 * -1; dy += hx * side * -1 * k2 * -1;
    };
    o.lamps.forEach((c) => { push(c.x, c.y, 34, 1.4); round(c.x, c.y, 40, 2.2); }); o.ponds.forEach((c) => { push(c.x, c.y, c.r + 30, 1.4); round(c.x, c.y, c.r + 34, 2.2); });
    o.benches.forEach((c) => push(clamp(L.x, c.x0, c.x1), clamp(L.y, c.y0, c.y1), 24, 1.6));
    o.hedges.forEach((h) => push(clamp(L.x, h.x0, h.x1), clamp(L.y, h.y0, h.y1), 14, 0.9));
    o.puddles.forEach((c) => push(c.x, c.y, c.r + 12, 1.2));
    if (o.dog) push(o.dog.x, o.dog.y, 30, 0.6);
    const m = Math.hypot(dx, dy) || 1;
    return { down: true, x: L.x + dx / m * 40, y: L.y + dy / m * 40 };
  }

  // ---------- start up ----------
  function boot() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    cv = document.createElement('canvas'); root.appendChild(cv); mctx = cv.getContext('2d');
    off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d'); img = octx.createImageData(W, H); o32 = new Uint32Array(img.data.buffer);
    nb = HD.Buf(W, H);
    function layout() {
      const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      Kscale = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * Kscale; cv.height = H * Kscale; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
    }
    layout(); window.addEventListener('resize', layout);
    if (!fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => pos(e));
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    reset(S.seed);
    const tick = () => {
      S.input.update();
      if (G.mode === 'end' && G.modeT > 1.2 && S.input.pressed && !fixed) { reset(S.seed + 1); G.mode = 'play'; return; }
      stepGame(DT);
    };
    S.registerApi({
      observe,
      status: () => ({ state: G.over ? (G.won ? 'won' : 'lost') : 'playing', over: G.over, won: G.won, score: G.over ? G.score : G.bonus, step: G.step, time: G.t, aboard: G.aboard, wrong: G.wrong, why: G.why, lost: G.kids.reduce((n, k) => n + (k.lost || 0), 0), kidsWithYou: G.chain.length, lossBy: G.lossBy }),
      reset: (seed) => { reset(seed === undefined ? S.seed : seed); G.mode = 'play'; },
      policies: { intended, tight: (o) => { styleBias = -1; const r = intended(o); styleBias = 0; return r; }, wide: (o) => { styleBias = 1; const r = intended(o); styleBias = 0; return r; } },
    });
    window.__croc = () => G;
    if (fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
    else {
      let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 1000 / 60 && n < 6) { S.frameIndex += 1; tick(); acc -= 1000 / 60; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame);
    }
  }
  boot();
})();
