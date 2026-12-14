// VERSION 2: camping her hose no longer resets the buck timer; buck stun 0.9->3.5 s, hose lock 3->5 s, loose nozzle 0.4->0.3, blast stun 1.8->3.0 s / no flow 1.3->2.5 s / blast score cost 10->25; your nozzle drifts off the pool over 7 s (re-aim by tapping your pool).
// TWO HOSES (toy, cycle 1): race your sister to fill a paddling pool; both hoses run off one tap.
// Tap a hose to stand on it: that hose stops, the other gushes. A loose nozzle whips and wastes most of its water, so every stand costs you.
// Rules in fixed steps, all randomness from Studio.rng (logic) and a second stream for looks only, so bots play the same game without drawing.
(function () {
  'use strict';
  const S = window.Studio, P = window.Paint, TAU = Math.PI * 2;
  const W = 360, H = 640, DT = 1 / 60;
  const SUPPLY = 6.5, CAP = 100, LOOSE = 0.3, REACH = 11, SPEED = 165, LIMIT = 120, BUCK = 4.0, LOCK = 5.0, STEPS = [18, 36, 54];
  const SPLIT = { x: 180, y: 96 };
  const POOLS = [{ cx: 86, cy: 560, rx: 58, ry: 34 }, { cx: 274, cy: 560, rx: 58, ry: 34 }];
  const HOLD = [{ x: 86, y: 520 }, { x: 274, y: 520 }];
  const NOZ = [{ x: 97, y: 506 }, { x: 263, y: 506 }, { x: 266, y: 352 }];
  const COLS = ['#34c46a', '#ff8c2a', '#f0c828'];
  const CAR = { x: 296, y: 345 };
  const DADSPOT = { x: 246, y: 384 };

  // ---------- sounds (all above 400 Hz so a phone speaker plays them) ----------
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  S.defineSfx('h_tap', [sq(880, 760, 0, 0.05, 0.06)]);
  S.defineSfx('h_kink', [sq(700, 420, 0, 0.09, 0.09, 'sawtooth'), { type: 'noise', at: 0, dur: 0.08, vol: 0.12, bp: 1500, q: 1 }]);
  S.defineSfx('h_free', [sq(420, 900, 0, 0.1, 0.08, 'triangle'), { type: 'noise', at: 0, dur: 0.18, vol: 0.12, bp: 2600, q: 0.8 }]);
  S.defineSfx('h_pool', [{ type: 'noise', at: 0, dur: 0.14, vol: 0.1, bp: 2400, q: 0.7 }, sq(1100, 1500, 0, 0.06, 0.04, 'sine')]);
  S.defineSfx('h_blast', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.4, bp: 900, q: 0.5 }, sq(500, 90, 0, 0.35, 0.14, 'sawtooth'), { type: 'noise', at: 0.1, dur: 0.7, vol: 0.14, bp: 3000, q: 0.7, att: 0.05 }]);
  S.defineSfx('h_bark', [sq(620, 420, 0, 0.09, 0.12, 'sawtooth'), { type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 1200, q: 1 }, sq(660, 440, 0.16, 0.09, 0.1, 'sawtooth')]);
  S.defineSfx('h_dad', [sq(523, 523, 0, 0.08, 0.08), sq(659, 659, 0.09, 0.08, 0.08), sq(523, 523, 0.18, 0.12, 0.08)]);
  S.defineSfx('h_knot', [sq(988, 740, 0, 0.1, 0.08), sq(740, 988, 0.1, 0.1, 0.08), sq(988, 1319, 0.2, 0.14, 0.08)]);
  S.defineSfx('h_win', [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.08, 0.14, 0.1)));
  S.defineSfx('h_lose', [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)]);

  // ---------- geometry ----------
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = ax + dx * t, y = ay + dy * t; return { d: Math.hypot(px - x, py - y), x, y };
  }
  function nearest(pts, px, py) {      // the nearest point on a path, as a distance, a point and a segment number
    let best = { d: 1e9, x: 0, y: 0, i: 0 };
    for (let i = 0; i + 1 < pts.length; i++) { const r = segDist(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y); if (r.d < best.d) best = { d: r.d, x: r.x, y: r.y, i }; }
    return best;
  }
  const standable = (x, y) => y >= 128 && y <= 596 && x >= 14 && x <= 346;
  function pathOf(h) {      // a smooth curve that really passes through the loop: tap point, drawing and foot reach all use it
    const mid = (a, b, off) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: (a.x + b.x) / 2 - dy / d * off, y: (a.y + b.y) / 2 + dx / d * off }; };
    const pts = [h.S0, mid(h.S0, h.L, h.offA), h.L, mid(h.L, h.N, h.offB), h.N], out = [], n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      for (let s = 0; s < 8; s++) {
        const t = s / 8, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
      }
    }
    out.push({ x: h.N.x, y: h.N.y }); return out;
  }
  // how good is it for kid `who` to stand at c: it must stop the rival's hose; the dad's hose stopped too is a bonus, your own hose stopped is a big cost
  function evalStand(hoses, who, c, from) {
    let rival = false, own = false, dad = false;
    for (const h of hoses) {
      if (!h.on) continue;
      let d = 1e9; for (let i = 0; i + 1 < h.pts.length; i++) d = Math.min(d, segDist(c.x, c.y, h.pts[i].x, h.pts[i].y, h.pts[i + 1].x, h.pts[i + 1].y).d);
      if (d <= REACH - 1) { if (h.id === 1 - who) rival = true; else if (h.id === who) own = true; else dad = true; }
    }
    if (!rival) return -1;
    return 10 + (dad ? 6 : 0) - (own ? 14 : 0) - Math.hypot(c.x - from.x, c.y - from.y) / 35;
  }
  function bestStand(hoses, who, from, noise) {
    let best = null;
    for (const h of hoses) {
      if (!h.on || h.id !== 1 - who && h.id !== 2 || (Array.isArray(h.lock) ? h.lock[who] : who === 0 ? h.lock : 0) > 0) continue;      // candidate points lie on the rival's hose or the dad's, unless that hose has just bucked you off
      for (const p of h.pts) {
        if (!standable(p.x, p.y)) continue;
        const v = evalStand(hoses, who, p, from) + (noise ? noise() * 2 : 0);
        if (!best || v > best.v) best = { x: p.x, y: p.y, v };
      }
    }
    return best && best.v > 0 ? best : null;
  }

  // ---------- the world ----------
  let w = null, mode = 'play', modeT = 0, best = 0;
  function newKid(id) { const s = HOLD[id]; return { id, x: s.x, y: s.y, state: 'hold', tgt: null, after: 'hold', dir: id === 0 ? 1 : -1, ph: 0, standT: 0, stunT: 0, blink: 0, aim: 0 }; }
  function mkHose(id, r, vr) {
    const S0 = { x: SPLIT.x + (id - 1) * 7, y: SPLIT.y + 8 };
    const L = id === 0 ? { x: 112 + r(-22, 22), y: 290 + r(-30, 30) } : id === 1 ? { x: 248 + r(-22, 22), y: 290 + r(-30, 30) } : { x: 300 + r(-12, 12), y: 210 + r(-20, 20) };
    const sgn = r(0, 1) < 0.5 ? -1 : 1;
    const h = { id, S0, L, N: { x: NOZ[id].x, y: NOZ[id].y }, offA: sgn * r(10, 26), offB: -sgn * r(10, 26), on: id < 2, pts: [], kinkBy: [false, false], kinked: false, kinkPt: null, flow: 0, lock: [0, 0] };
    h.pts = pathOf(h); return h;
  }
  function makeWorld(seed) {
    const r = S.rng(seed), vr = S.rng(seed * 31 + 7), R = (a, b) => a + (b - a) * r();
    const o = {
      seed, r, vr, R, t: 0, step: 0, hoses: [], kids: [newKid(0), newKid(1)], fill: [0, 0], gush: [0, 0], denied: [0, 0], pressure: 0, blastT: 0, blasts: 0, over: false, won: false,
      dad: { x: 400, y: DADSPOT.y, state: 'away', ph: 0 }, dog: { on: false, x: -30, y: 260, state: 'idle', wait: 1, hose: null, tx: 0, ty: 0, dir: 1, ph: 0 },
      parts: [], call: null, wash: 0, mumWet: 0, tapped: false, ripple: 0, anim: 0, flash: 0, shake: 0, loopHint: 0,
      ai: { rt: R(0.3, 0.6), aggr: R(0.8, 1), dur: R(3, 5), coolMin: R(2.2, 3.8), panic: R(0.7, 1.3), cool: R(3, 6), blockedT: 0, retaliated: false, standT: 0, goal: null, emit: [0, 0, 0] },
      emit: [0, 0, 0], score: 0,
    };
    o.hoses = [mkHose(0, R, vr), mkHose(1, R, vr), mkHose(2, R, vr)];
    return o;
  }
  const sfx = (n, p) => S.sfx(n, p);
  const say = (txt, col) => { w.call = { txt, col: col || '#ffd84a', t: 1.5 }; };

  function sendKid(k, tgt, kind) {
    if (k.state === 'stun' || w.over) return;
    if (kind === 'pool' && k.state === 'hold') { k.aim = 0; return; }      // a tap on your pool while you hold the nozzle re-aims it
    const was = k.state; if (was === 'hold') k.standT = 0;
    if (was === 'stand' && k.id === 0) sfx('h_free');
    k.state = 'walk'; k.tgt = tgt; k.after = kind === 'pool' ? 'hold' : 'stand';
  }
  function tapTo(x, y) {      // the player's tap: a hose (nearest point), your pool, or a spot on the grass
    const k = w.kids[0]; if (w.over || k.state === 'stun') return;
    const pz = POOLS[0];
    if (Math.abs(x - pz.cx) < pz.rx + 16 && y > 500 && y < pz.cy + pz.ry + 16) { sendKid(k, { x: HOLD[0].x, y: HOLD[0].y }, 'pool'); return; }
    let bestP = null;
    for (const h of w.hoses) {
      if (!h.on || h.lock[0] > 0) continue;
      const c = nearest(h.pts, x, y);
      if (c.d <= 32 && standable(c.x, c.y) && (!bestP || c.d < bestP.d)) bestP = c;
    }
    if (bestP) { w.tapped = true; sendKid(k, { x: bestP.x, y: bestP.y }, 'stand'); return; }
    sendKid(k, { x: Math.max(20, Math.min(340, x)), y: Math.max(130, Math.min(596, y)) }, 'stand');
  }

  // ---------- the sister ----------
  function aiTick(dt) {
    const a = w.ai, k = w.kids[1], mine = w.hoses[1], theirs = w.hoses[0];
    if (k.state === 'stun' || k.state === 'walk') return;
    const blocked = mine.kinkBy[0];
    a.blockedT = blocked ? a.blockedT + dt : 0; if (!blocked) a.retaliated = false;
    if (k.state === 'hold') {
      a.cool -= dt;
      let go = false;
      if (blocked && a.blockedT > a.rt && !a.retaliated) { a.retaliated = true; if (w.r() < a.aggr) go = true; }
      else if (a.cool <= 0 && w.kids[0].state === 'hold' && (w.fill[0] >= w.fill[1] - 8 || w.r() < 0.6)) go = true;
      if (go) { const b = bestStand(w.hoses, 1, k, w.r); if (b) { sendKid(k, { x: b.x, y: b.y }, 'stand'); a.standT = a.dur * (0.7 + 0.6 * w.r()); } else a.cool = 0.8; }
    } else if (k.state === 'stand') {
      a.standT -= dt;
      if (!theirs.kinkBy[1] || a.standT <= 0 || w.pressure > a.panic) { sendKid(k, { x: HOLD[1].x, y: HOLD[1].y }, 'pool'); a.cool = a.coolMin + 2 * w.r(); }
    }
  }

  // ---------- the dad and the dog ----------
  function onStep(n) {
    if (n === 1) { w.dad.state = 'in'; say('DAD IS WASHING THE CAR!', '#f0c828'); sfx('h_dad'); }
    if (n === 2) { w.dog.on = true; w.dog.x = -30; w.dog.y = 250; w.dog.state = 'idle'; w.dog.wait = 1.0; say('THE DOG IS LOOSE!', '#ffb06a'); sfx('h_bark'); }
    if (n === 3) { say('THE HOSES ARE KNOTTING!', '#ff7a8a'); sfx('h_knot'); }
  }
  function dadTick(dt) {
    const d = w.dad;
    if (d.state === 'in') { d.x -= 90 * dt; d.ph += dt * 10; if (d.x <= DADSPOT.x) { d.x = DADSPOT.x; d.state = 'wash'; w.hoses[2].on = true; } }
    else if (d.state === 'wash' && w.hoses[2].on) w.wash = Math.min(1, w.wash + dt / 70);
  }
  function dogTick(dt) {
    const g = w.dog; if (!g.on) return;
    const toward = (tx, ty, sp) => { const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), st = sp * dt; g.ph += dt * 16; if (Math.abs(dx) > 2) g.dir = dx > 0 ? 1 : -1; if (d <= st) { g.x = tx; g.y = ty; return true; } g.x += dx / d * st; g.y += dy / d * st; return false; };
    if (g.state === 'idle') {
      g.wait -= dt; if (g.wait <= 0) {
        const list = w.hoses.filter((h) => h.on); const wt = list.map((h) => (h.id === 2 ? 1 : 2)); let t = w.r() * wt.reduce((s, v) => s + v, 0), pick = list[0];
        for (let i = 0; i < list.length; i++) { t -= wt[i]; if (t <= 0) { pick = list[i]; break; } }
        g.hose = pick; g.state = 'run';
      }
    } else if (g.state === 'run') {
      if (toward(g.hose.L.x, g.hose.L.y, 125)) { g.state = 'grab'; g.wait = 0.5; sfx('h_bark', 1.2); }
    } else if (g.state === 'grab') {
      g.wait -= dt; if (g.wait <= 0) {
        let tx = w.R(40, 320), ty = w.R(160, 470);
        if (w.step >= 3 && w.r() < 0.85) {      // late: drag it across another hose, so one foot can stop two
          const others = w.hoses.filter((h) => h.on && h !== g.hose), o = others[Math.floor(w.r() * others.length) % others.length];
          const p = o.pts[Math.floor(8 + w.r() * 16)]; if (p && p.y > 150 && p.y < 480 && p.x > 30 && p.x < 330) { tx = p.x; ty = p.y; }
        }
        g.tx = tx; g.ty = ty; g.state = 'drag';
      }
    } else if (g.state === 'drag') {
      const done = toward(g.tx, g.ty, 85); g.hose.L.x = g.x; g.hose.L.y = g.y;
      if (done) { g.state = 'drop'; g.wait = 0.5; }
    } else if (g.state === 'drop') {
      g.wait -= dt; if (g.wait <= 0) { g.state = 'idle'; g.wait = w.step >= 3 ? w.R(1.6, 3.0) : w.R(2.5, 4.5); g.hose = null; }
    }
  }

  // ---------- one fixed step of the rules ----------
  function blast() {
    w.blastT = 2.5; w.blasts++; w.pressure = 0.1; w.mumWet = 6; w.flash = 0.35; w.shake = 0.6;
    w.kids.forEach((k) => { k.state = 'stun'; k.stunT = 3.0; k.tgt = null; });
    say('THE SPLITTER BLEW! MUM IS SOAKED!', '#8ad0ff'); sfx('h_blast');
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (w.vr() - 0.5) * 1.6, v = 90 + w.vr() * 180; w.parts.push({ x: SPLIT.x, y: SPLIT.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + w.vr() * 0.6, c: w.vr() < 0.4 ? '#ffffff' : '#7cc8ff', s: 2, g: 320 }); }
  }
  function endRound(won) {
    if (w.over) return; w.over = true; w.won = won; w.score = scoreOf(); mode = 'end'; modeT = 0;
    if (w.score > best) { best = w.score; w.newBest = true; try { localStorage.setItem('toyhoses-best', String(best)); } catch (e) { /* storage blocked */ } }
    sfx(won ? 'h_win' : 'h_lose');
  }
  function scoreOf() { return Math.round(w.fill[0]) + 2 * Math.round(w.gush[0]) + Math.round(5 * w.denied[0]) + (w.won ? 100 + Math.max(0, Math.round(LIMIT - w.t)) : 0) - 25 * w.blasts; }

  function update(dt) {
    w.t += dt;
    while (w.step < 3 && w.t >= STEPS[w.step]) { w.step++; onStep(w.step); }
    if (w.blastT > 0) w.blastT -= dt;
    dadTick(dt); dogTick(dt);
    aiTick(dt);
    w.kids.forEach((k) => {
      if (k.state === 'stun') { k.stunT -= dt; if (k.stunT <= 0) { k.state = 'stand'; } }
      else if (k.state === 'walk') {
        const dx = k.tgt.x - k.x, dy = k.tgt.y - k.y, d = Math.hypot(dx, dy), st = SPEED * dt;
        if (d <= st) { k.x = k.tgt.x; k.y = k.tgt.y; k.state = k.after; if (k.after === 'hold') { k.standT = 0; k.aim = 0; } k.dir = k.after === 'hold' ? (k.id === 0 ? 1 : -1) : k.dir; if (k.after === 'stand') sfx('h_kink', k.id === 0 ? 1 : 0.8); else if (k.id === 0) sfx('h_pool'); }
        else { k.x += dx / d * st; k.y += dy / d * st; if (Math.abs(dx) > 1) k.dir = dx > 0 ? 1 : -1; k.ph += dt * 14; }
      } else if (k.state === 'hold') { k.aim = Math.min(1, k.aim + dt / 7);
      } else if (k.state === 'stand') {
        k.standT += dt;
        if (k.standT > BUCK) {      // a kinked hose bucks you off: you tumble clear of it, and it is too jumpy to stand on again for a while
          let kicked = null; w.hoses.forEach((h) => { if (h.on) { const c = nearest(h.pts, k.x, k.y); if (c.d <= REACH) { h.lock[k.id] = LOCK; if (!kicked || c.d < kicked.d) kicked = c; } } });
          if (kicked) {
            let dx = k.x - kicked.x, dy = k.y - kicked.y; const d = Math.hypot(dx, dy); if (d < 0.5) { dx = k.id === 0 ? 1 : -1; dy = 0.3; } else { dx /= d; dy /= d; }
            k.x = Math.max(16, Math.min(344, k.x + dx * 30)); k.y = Math.max(130, Math.min(596, k.y + dy * 30)); k.state = 'stun'; k.stunT = 3.5; k.tgt = null; k.bucked = true; sfx('h_free', 1.3);
          }
          k.standT = 0;
        }
      }
    });
    w.hoses.forEach((h) => { h.lock[0] = Math.max(0, h.lock[0] - dt); h.lock[1] = Math.max(0, h.lock[1] - dt); });
    w.hoses.forEach((h) => { h.pts = pathOf(h); h.kinkBy = [false, false]; h.kinkPt = null; });
    w.kids.forEach((k) => {
      if (k.state !== 'stand') return;
      w.hoses.forEach((h) => { if (!h.on) return; const c = nearest(h.pts, k.x, k.y); if (c.d <= REACH) { h.kinkBy[k.id] = true; h.kinkPt = c; } });
    });
    w.hoses.forEach((h) => { h.kinked = h.kinkBy[0] || h.kinkBy[1]; });
    const act = w.hoses.filter((h) => h.on && !h.kinked), share = w.blastT > 0 ? 0 : SUPPLY / Math.max(1, act.length);
    w.hoses.forEach((h) => { h.flow = h.on && !h.kinked ? share : 0; });
    for (let i = 0; i < 2; i++) {
      const gain = w.hoses[i].flow * (w.kids[i].state === 'hold' ? 1 - (1 - LOOSE) * w.kids[i].aim : LOOSE) * dt;
      w.fill[i] = Math.min(CAP, w.fill[i] + gain); if (w.hoses[i].flow > SUPPLY / 2 + 0.01) w.gush[i] += gain;
      if (w.hoses[1 - i].kinkBy[i]) w.denied[i] += dt;
    }
    const anyOn = w.hoses.some((h) => h.on);
    const bothKinked = w.hoses[0].kinked && w.hoses[1].kinked;      // with the dad's hose open the pressure builds more slowly
    if (anyOn && bothKinked && w.blastT <= 0) w.pressure += (act.length === 0 ? 0.55 : 0.35) * dt; else w.pressure = Math.max(0, w.pressure - 0.4 * dt);
    if (w.pressure >= 1) blast();
    if (w.fill[0] >= CAP) endRound(true); else if (w.fill[1] >= CAP) endRound(false); else if (w.t >= LIMIT) endRound(w.fill[0] > w.fill[1]);
    w.score = scoreOf();
  }

  // ---------- looks: animation and spray, never feeding back into the rules ----------
  function visuals(dt) {
    w.anim += dt; if (w.flash > 0) w.flash -= dt; if (w.shake > 0) w.shake -= dt; if (w.mumWet > 0) w.mumWet -= dt; if (w.call) { w.call.t -= dt; if (w.call.t <= 0) w.call = null; }
    w.parts.forEach((p) => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); w.parts = w.parts.filter((p) => p.life > 0 && p.y < H + 8);
    if (w.dad.state === 'wash') w.dad.ph += dt * 3;
    if (S.mode === 'bot' || w.over) return;
    const add = (x, y, vx, vy, life, c, g) => { if (w.parts.length < 260) w.parts.push({ x, y, vx, vy, life, c, s: 2, g: g === undefined ? 200 : g }); };
    for (let i = 0; i < 3; i++) {
      const h = w.hoses[i]; if (!h.on || h.flow <= 0) continue;
      w.emit[i] += h.flow * 0.55 * dt * 60 * 0.5; const n = Math.floor(w.emit[i]); w.emit[i] -= n;
      for (let j = 0; j < n; j++) {
        const nz = nozzlePos(i), c = w.vr() < 0.35 ? '#ffffff' : w.vr() < 0.5 ? '#bfe8ff' : '#6ab8f0';
        if (i < 2 && w.kids[i].state === 'hold') { const pz = POOLS[i], tx = pz.cx + (w.vr() - 0.5) * 30, ty = pz.cy - 6 + (w.vr() - 0.5) * 8, T = 0.45; add(nz.x, nz.y, (tx - nz.x) / T, (ty - nz.y - 0.5 * 200 * T * T) / T, T, c); }
        else if (i === 2) { const T = 0.5, tx = CAR.x + (w.vr() - 0.5) * 24, ty = CAR.y + (w.vr() - 0.5) * 40; add(nz.x, nz.y, (tx - nz.x) / T, (ty - nz.y - 0.5 * 200 * T * T) / T, T, c); }
        else { const a = w.vr() * TAU, v = 70 + w.vr() * 90; add(nz.x, nz.y, Math.cos(a) * v, Math.sin(a) * v - 40, 0.55, c, 260); }
      }
    }
  }
  function nozzlePos(i) {
    const h = w.hoses[i]; if (i === 2) return h.N;
    if (w.kids[i].state === 'hold') { const q = w.kids[i].aim; return { x: h.N.x + Math.sin(w.anim * 5 + i) * q * 6, y: h.N.y }; }
    const a = w.anim * 13 + i * 2.1, m = h.flow > 0 ? 13 : 3;      // a loose nozzle thrashes about in proportion to the flow
    return { x: h.N.x + (i === 0 ? 8 : -8) + Math.cos(a) * m, y: h.N.y + 22 + Math.sin(a * 1.3) * m * 0.7 };
  }

  // ---------- drawing ----------
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const octx = off.getContext('2d'), img = octx.createImageData(W, H);
  const buf = P.Buf(W, H), bg = P.Buf(W, H);
  let scaleK = 3;
  function layout() {
    const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1;
    const cssW = Math.floor(W * s), cssH = Math.floor(H * s);
    scaleK = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W)));
    cv.width = W * scaleK; cv.height = H * scaleK; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    cv.style.imageRendering = 'pixelated';
    const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
  }
  function paintBg() {
    const b = bg; b.reset(); const rv = S.rng(5);
    // lawn in mown stripes
    for (let i = 0, y = 124; y < H; i++, y += 30) b.rect(0, y, W, 30, '#4c9a44', i % 2 ? 3 : 2);
    for (let i = 0; i < 70; i++) { const x = rv() * W, y = 130 + rv() * 500; b.line(x, y, x - 1, y - 3, '#4c9a44', 4, 1); b.line(x + 2, y, x + 3, y - 2, '#4c9a44', 2, 1); }
    // brick wall of the house, with window, door, eave
    b.rect(0, 0, W, 88, '#b5573c', 3);
    for (let y = 0, r = 0; y < 88; y += 6, r++) { b.rect(0, y + 5, W, 1, '#7a3626', 2); for (let x = (r % 2) * 8; x < W; x += 16) b.rect(x, y, 1, 5, '#7a3626', 2); }
    b.rect(0, 84, W, 4, '#6a3a2a', 3); b.rect(0, 88, W, 3, '#3a2218', 1);
    b.rect(34, 14, 78, 58, '#e8e0d0', 4); b.rect(38, 18, 70, 50, '#8ac0e0', 4); b.rect(72, 18, 2, 50, '#e8e0d0', 4); b.rect(38, 42, 70, 2, '#e8e0d0', 4); b.rect(30, 72, 86, 5, '#d8cfc0', 3);
    b.rect(282, 20, 52, 66, '#6a3a2a', 3); b.rect(286, 24, 44, 58, '#8a5236', 3); b.disc(324, 56, 2, '#f0d060', 5);
    // patio
    b.rect(0, 91, W, 33, '#b9b1a2', 3); for (let x = 0; x < W; x += 36) b.rect(x, 91, 1, 33, '#8a8274', 2); for (let y = 91; y < 124; y += 16) b.rect(0, y, W, 1, '#8a8274', 2);
    b.rect(0, 124, W, 3, '#8a8274', 2);
    // hedges
    for (let y = 150; y < 640; y += 46) { P.bush(b, 8, y, 40, '#2f7a3a'); P.bush(b, 352, y + 20, 40, '#2f7a3a'); }
    // the car (dad's), seen from above
    const cx = CAR.x, cy = CAR.y; b.ell(cx + 3, cy + 6, 36, 56, '#2a5a2a', 1);
    b.rect(cx - 26, cy - 60, 52, 120, '#d04a4a', (px, py, ww) => (px > ww - 8 ? 3 : px < 7 ? 4 : 3), 90);
    b.rect(cx - 22, cy - 66, 44, 8, '#d04a4a', 4, 90); b.rect(cx - 22, cy + 60, 44, 8, '#d04a4a', 2, 90);
    b.rect(cx - 20, cy - 30, 40, 22, '#a8d8f0', (px, py) => (py < 6 ? 5 : 4), 90); b.rect(cx - 20, cy + 22, 40, 14, '#a8d8f0', 3, 90); b.rect(cx - 18, cy - 4, 36, 26, '#e06a6a', 4, 90);
    b.rect(cx - 30, cy - 46, 5, 18, '#22202c', 2, 90); b.rect(cx + 25, cy - 46, 5, 18, '#22202c', 2, 90); b.rect(cx - 30, cy + 28, 5, 18, '#22202c', 2, 90); b.rect(cx + 25, cy + 28, 5, 18, '#22202c', 2, 90);
    b.rect(cx - 18, cy - 64, 8, 4, '#fff4b0', 5, 90); b.rect(cx + 10, cy - 64, 8, 4, '#fff4b0', 5, 90);
    b.outline(90, false);
    // the tap on the wall, and its pipe
    b.rect(SPLIT.x - 3, 66, 7, 26, '#8a8a98', (px) => (px < 2 ? 5 : px > 4 ? 2 : 3)); b.rect(SPLIT.x - 12, 70, 9, 4, '#d84040', 4);
  }
  const darkOf = (hex) => P.shadeHex(P.shadeHex(hex));
  function ringPts(b, cx, cy, rx, ry, hex, sh, t) { const n = 28; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; b.line(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, hex, sh, t); } }
  function drawHose(b, h) {
    if (!h.on) return;
    const i = h.id, col = COLS[i], pts = h.pts.slice(), nz = nozzlePos(i); pts[pts.length - 1] = nz;
    const ik = h.kinkPt ? h.kinkPt.i : -1, flat = (j) => ik >= 0 && Math.abs(j - ik) <= 2;
    for (let j = 0; j + 1 < pts.length; j++) b.line(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y, col, 1, flat(j) ? 5 : 7);
    for (let j = 0; j + 1 < pts.length; j++) b.line(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y, col, flat(j) ? 2 : 3, flat(j) ? 2 : 5);
    for (let j = 0; j + 1 < pts.length; j++) if (!flat(j)) b.line(pts[j].x + 1, pts[j].y - 1, pts[j + 1].x + 1, pts[j + 1].y - 1, col, 5, 1);
    // the coil: the loop you tap
    ringPts(b, h.L.x, h.L.y, 14, 8, col, 1, 7); ringPts(b, h.L.x, h.L.y, 14, 8, col, 3, 5); ringPts(b, h.L.x + 1, h.L.y - 1, 14, 8, col, 5, 1);
    // water running down the hose, up to the kink
    if (h.flow > 0 || ik >= 0) {
      const lim = ik >= 0 ? ik : pts.length - 1, sp = h.flow > 2.2 ? 120 : 80;
      let acc = 0; const gap = h.flow > 2.2 ? 12 : 20, ph = (w.anim * sp) % gap;
      for (let j = 0; j + 1 < pts.length && j < lim; j++) { const sl = Math.hypot(pts[j + 1].x - pts[j].x, pts[j + 1].y - pts[j].y); for (let s = 0; s < sl; s += 1) { acc += 1; if (Math.abs(acc % gap - ph) < 1) b.put(pts[j].x + (pts[j + 1].x - pts[j].x) * s / sl, pts[j].y + (pts[j + 1].y - pts[j].y) * s / sl, P.ramp('#bfe8ff'), 5, 0, 1); } }
      if (ik >= 6) { const p = pts[ik - 4]; b.ell(p.x, p.y, 5, 4, col, 5); }
    }
    // the nozzle
    const e = pts[pts.length - 1]; b.rect(e.x - 3, e.y - 3, 6, 6, '#c8c8d4', (px) => (px < 2 ? 5 : 3)); b.rect(e.x - 2, e.y - 1, 4, 2, '#4a4a5a', 2);
  }
  function drawPool(b, i) {
    const pz = POOLS[i], col = COLS[i], f = Math.sqrt(w.fill[i] / CAP);
    b.ell(pz.cx + 3, pz.cy + 6, pz.rx + 5, pz.ry + 5, '#2a5a2a', 1);
    b.ell(pz.cx, pz.cy, pz.rx + 5, pz.ry + 4, col, (px, py, nx, ny) => (ny > 0.55 ? 2 : ny < -0.5 ? 5 : 4));
    b.ell(pz.cx, pz.cy + 1, pz.rx - 1, pz.ry - 2, '#bfe8f4', (px, py, nx, ny) => (ny < -0.4 ? 2 : 3));
    if (f > 0.01) {
      b.ell(pz.cx, pz.cy + 1, (pz.rx - 3) * f, (pz.ry - 4) * f, '#2f8fe0', (px, py, nx, ny) => (nx * 0.5 - ny * 0.8 > 0.55 ? 5 : nx * 0.5 - ny * 0.8 > -0.1 ? 4 : 3));
      const rp = P.ramp('#e8f8ff'); for (let r = 0; r < 3; r++) { const t = ((w.anim * 0.8 + r * 0.33) % 1); if (f > 0.15 && w.kids[i].state === 'hold') for (let a = 0; a < 20; a++) b.put(pz.cx + Math.cos(a / 20 * TAU) * (4 + t * 24 * f), pz.cy - 5 + Math.sin(a / 20 * TAU) * (2 + t * 10 * f), rp, t < 0.6 ? 5 : 4, 0, 1); }
      b.ell(pz.cx - pz.rx * 0.45, pz.cy + 4, 6, 3, '#f4d23a', 4); b.ell(pz.cx - pz.rx * 0.45 + 5, pz.cy + 1, 3, 3, '#f4d23a', 5); b.rect(pz.cx - pz.rx * 0.45 + 7, pz.cy + 1, 3, 2, '#ff8c2a', 3);      // a rubber duck
    }
    ringPts(b, pz.cx, pz.cy, pz.rx + 5, pz.ry + 4, '#16231a', 1, 1);
  }
  function drawKid(b, k) {
    const col = COLS[k.id], moving = k.state === 'walk', holding = k.state === 'hold', standing = k.state === 'stand', stun = k.state === 'stun';
    const front = k.dir > 0 ? 'r' : 'l', arms = {};
    arms.l = [0.25, 0.35]; arms.r = [0.25, 0.35];
    if (holding) arms[front] = [1.35, 0.1];
    if (stun) { arms.l = [2.6, 0.2]; arms.r = [2.6, 0.2]; }
    const lookStand = standing && k.id === 0 ? 'angry' : 'happy';
    P.person(b, Math.round(k.x), Math.round(k.y), { h: 36, dir: k.dir, walk: moving ? k.ph : null, top: col, bot: k.id === 0 ? '#3a4a7a' : '#7a3a6a', hair: k.id === 0 ? '#5a3418' : '#e0a030', hairStyle: k.id === 0 ? 'cap' : 'long', capc: '#2a8a50',
      skin: k.id === 0 ? '#e8b48a' : '#f2c09a', expr: stun ? 'shock' : standing ? lookStand : holding ? 'happy' : 'calm', arms, blink: Math.floor(w.anim * 2 + k.id) % 7 === 0, id: 11 + k.id });
  }
  function drawDad(b) {
    const d = w.dad; if (d.state === 'away') return;
    const wash = d.state === 'wash', arms = { l: [0.3, 0.3], r: [wash ? 1.5 + Math.sin(d.ph) * 0.15 : 0.3, 0.1] };
    P.person(b, Math.round(d.x), DADSPOT.y, { h: 46, dir: 1, walk: d.state === 'in' ? d.ph : null, top: '#f0c828', bot: '#3a4a7a', hair: '#3a2a20', skin: '#d8a078', expr: 'happy', arms, id: 13 });
  }
  function drawDog(b) {
    const g = w.dog; if (!g.on) return;
    P.quad(b, Math.round(g.x), Math.round(g.y), { kind: 'dog', dir: g.dir, walk: g.state === 'idle' || g.state === 'grab' || g.state === 'drop' ? undefined : g.ph, scale: 1.2, t: w.anim, id: 14 });
  }
  function drawMum(b) {
    const wet = w.mumWet > 0;
    b.ell(73, 66, 20, 12, wet ? '#6a8ad0' : '#c8508a', 3); b.disc(73, 40, 9, '#f2c09a', undefined); b.ell(73, 34, 10, 7, wet ? '#3a2418' : '#6a3a20', 3); b.rect(63, 36, 3, wet ? 20 : 8, wet ? '#3a2418' : '#6a3a20', 2);
    b.rect(69, 40, 2, 2, '#241a2e', 1); b.rect(76, 40, 2, 2, '#241a2e', 1); if (wet) b.ell(73, 48, 2, 2.5, '#7a2a36', 1); else b.rect(70, 47, 6, 1, '#7a2a36', 1);
    if (wet) for (let i = 0; i < 4; i++) b.put(66 + i * 5, 54 + ((w.anim * 30 + i * 9) % 12), P.ramp('#8ad0ff'), 5);
    b.rect(34, 14, 78, 4, '#e8e0d0', 4); b.rect(34, 68, 78, 4, '#e8e0d0', 4); b.rect(34, 14, 4, 58, '#e8e0d0', 4); b.rect(108, 14, 4, 58, '#e8e0d0', 4);
    b.rect(72, 18, 2, 50, '#e8e0d0', 4); b.rect(38, 42, 70, 2, '#e8e0d0', 4);
  }
  function drawSplitter(b) {
    const sh = w.pressure > 0.5 ? Math.round(Math.sin(w.anim * 70) * Math.min(2, (w.pressure - 0.4) * 4)) : 0, x = SPLIT.x + sh, y = SPLIT.y;
    if (w.blastT <= 0 || w.blastT < 0.4) {
      b.rect(x - 14, y - 6, 28, 10, '#d4a03a', (px, py) => (py < 3 ? 5 : py > 7 ? 2 : 4), 91); for (let j = -1; j <= 1; j++) b.rect(x + j * 8 - 2, y + 4, 5, 5, '#a87a28', 3, 91); b.outline(91, false);
    }
    // the pressure gauge: green, then red
    const gx = 236, gy = 66; b.disc(gx, gy, 13, '#e8e0d0', 4); b.disc(gx, gy, 10, '#f8f4ea', 5);
    for (let i = 0; i <= 10; i++) { const a = -2.3 + i / 10 * 4.6 - Math.PI / 2, red = i >= 7; b.rect(gx + Math.cos(a) * 8, gy + Math.sin(a) * 8, 1, 1, red ? '#d83a3a' : '#2a8a4a', 3); }
    const a = -2.3 + Math.min(1, w.pressure) * 4.6 - Math.PI / 2; b.line(gx, gy, gx + Math.cos(a) * 8, gy + Math.sin(a) * 8, '#241a2e', 1, 1); b.disc(gx, gy, 1.5, '#241a2e', 1);
    ringPts(b, gx, gy, 13, 13, '#1a1426', 1, 1);
  }
  function drawHud(b) {
    for (let i = 0; i < 2; i++) { const pz = POOLS[i]; P.bar(b, pz.cx - 46, 472, 92, 7, w.fill[i] / CAP, COLS[i]); P.text(b, (i === 0 ? 'YOU ' : 'SIS ') + Math.floor(w.fill[i]), pz.cx, 460, i === 0 ? '#9af0b8' : '#ffc890', 'c'); }
    P.text(b, 'SCORE ' + w.score, 350, 6, '#ffe27a', 'r'); P.text(b, Math.floor(w.t / 60) + ':' + String(Math.floor(w.t % 60)).padStart(2, '0'), 350, 18, '#ffffff', 'r');
    if (w.call) { const k = 1.5 - w.call.t, tw = P.textW(w.call.txt) + 16; P.panel(b, 180 - tw / 2, 128, tw, 20, '#231c3c'); P.text(b, w.call.txt, 180, 132 - (k < 0.12 ? (0.12 - k) * 8 : 0), w.call.col, 'c'); }
    const me = w.kids[0]; let hint = '';
    if (me.state === 'hold' && !w.tapped && w.t < 25) hint = 'TAP HER HOSE TO STAND ON IT';
    else if (me.state === 'stand' || me.state === 'walk') hint = w.hoses[1].kinkBy[0] ? 'HER HOSE IS STOPPED. TAP YOUR POOL TO GO BACK' : 'A LOOSE NOZZLE WASTES WATER. TAP YOUR POOL';
    if (hint && !w.over && mode !== 'title') { P.panel(b, 20, 606, 320, 22, '#231c3c'); P.text(b, hint, 180, 611, '#ffffff', 'c'); }
  }
  function drawScene(b) {
    const rp = P.ramp;
    drawMum(b); drawSplitter(b);
    for (let i = 0; i < 2; i++) drawPool(b, i);
    // foam on the car as dad washes
    for (let i = 0; i < Math.floor(w.wash * 14); i++) { const fx = CAR.x - 18 + (i * 37 % 36), fy = CAR.y - 52 + (i * 53 % 100); b.ell(fx, fy, 6, 4, '#ffffff', (px, py, nx, ny) => (ny < -0.2 ? 5 : 4)); }
    w.hoses.forEach((h) => drawHose(b, h));
    // the pulsing ring on her loop at the very start
    if (!w.tapped && w.t < 25 && w.kids[0].state === 'hold') { const pr = 16 + (w.anim * 14) % 8; ringPts(b, w.hoses[1].L.x, w.hoses[1].L.y, pr, pr * 0.6, '#ffffff', 5, 1); }
    const things = [{ y: w.kids[0].y, f: () => drawKid(b, w.kids[0]) }, { y: w.kids[1].y, f: () => drawKid(b, w.kids[1]) }, { y: DADSPOT.y, f: () => drawDad(b) }, { y: w.dog.y, f: () => drawDog(b) }].sort((a, c) => a.y - c.y);
    things.forEach((t) => t.f());
    w.parts.forEach((p) => { const r = rp(p.c); for (let a = 0; a < p.s; a++) for (let c = 0; c < p.s; c++) b.put(p.x + a, p.y + c, r, p.life > 0.2 ? 5 : 3, 0, 1); });
    drawHud(b);
  }
  function wrap(str, n) { const words = String(str).split(' '), lines = []; let cur = ''; words.forEach((x) => { if ((cur + ' ' + x).trim().length > n) { lines.push(cur.trim()); cur = x; } else cur += ' ' + x; }); if (cur.trim()) lines.push(cur.trim()); return lines; }
  function render() {
    buf.copy(bg); drawScene(buf);
    if (mode === 'title') {
      P.panel(buf, 20, 196, 320, 160, '#231c3c'); P.big(buf, 'TWO HOSES', 180, 212, 38, '#6ad8ff');
      wrap('FILL YOUR POOL BEFORE YOUR SISTER FILLS HERS. BOTH HOSES RUN OFF ONE TAP. TAP A HOSE TO STAND ON IT: THAT HOSE STOPS AND YOURS GUSHES. YOUR NOZZLE ONLY FILLS THE POOL WHILE YOU HOLD IT THERE.', 46).forEach((l, i) => P.text(buf, l, 180, 262 + i * 11, '#e8e0ff', 'c'));
      if (Math.floor(w.anim * 2) % 2 === 0) P.text(buf, 'TAP TO PLAY', 180, 332, '#ffffff', 'c');
    }
    if (mode === 'end') {
      P.panel(buf, 30, 190, 300, 200, '#231c3c'); P.big(buf, w.won ? 'YOU WIN!' : 'SHE WINS!', 180, 204, 34, w.won ? '#7cf08a' : '#ff6a5a');
      P.text(buf, 'YOUR POOL ' + Math.floor(w.fill[0]) + '   HER POOL ' + Math.floor(w.fill[1]), 180, 254, '#e8e0ff', 'c');
      P.text(buf, 'GUSH LITRES ' + Math.round(w.gush[0]) + '  HER STOPPED ' + Math.round(w.denied[0]) + 'S', 180, 268, '#e8e0ff', 'c');
      P.text(buf, 'SPLITTER BLASTS ' + w.blasts + (w.won ? '  TIME ' + Math.round(w.t) + 'S' : ''), 180, 282, '#e8e0ff', 'c');
      P.text(buf, 'SCORE ' + w.score, 180, 306, '#ffe27a', 'c'); P.text(buf, w.newBest ? 'NEW BEST!' : 'BEST ' + best, 180, 320, w.newBest ? '#7cf08a' : '#e8e0ff', 'c');
      if (modeT > 1.0 && Math.floor(w.anim * 2) % 2 === 0) P.text(buf, 'TAP TO PLAY AGAIN', 180, 352, '#ffffff', 'c');
    }
    P.resolve(buf, img, 0); octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#100c1c'; ctx.fillRect(0, 0, cv.width, cv.height);
    let sx = 0, sy = 0; if (w.shake > 0) { sx = Math.round(Math.sin(w.anim * 90) * 3) * scaleK; sy = Math.round(Math.cos(w.anim * 80) * 2) * scaleK; }
    ctx.drawImage(off, sx, sy, W * scaleK, H * scaleK);
    if (w.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.6, w.flash * 1.5) + ')'; ctx.fillRect(0, 0, cv.width, cv.height); }
  }

  // ---------- run ----------
  function reset(seed) {
    if (seed !== undefined) S.seed = seed;
    w = makeWorld(S.seed); w.newBest = false; mode = S.fixed ? 'play' : mode; modeT = 0; pol.lastDown = false; pol.cool = 0; pol.standStart = null;
    paintBg();
  }
  function tick() {
    S.input.update(); const I = S.input; modeT += DT;
    if (mode === 'title') { w.anim += DT; if (I.pressed) { mode = 'play'; modeT = 0; sfx('h_tap'); } return; }
    if (mode === 'end') { visuals(DT); if (!S.fixed && modeT > 1.0 && I.pressed) { reset(); mode = 'play'; modeT = 0; sfx('h_tap'); } return; }
    if (I.pressed) tapTo(I.x, I.y);
    update(DT); visuals(DT);
  }

  // ---------- the tools' view of the game, and the test player ----------
  const pol = { lastDown: false, cool: 0, standStart: null, lastTap: -9 };
  function observe() {
    const k0 = w.kids[0], k1 = w.kids[1];
    return {
      t: w.t, step: w.step, over: w.over, fill: [w.fill[0], w.fill[1]], pressure: w.pressure, blast: w.blastT > 0,
      me: { x: k0.x, y: k0.y, state: k0.state, aim: k0.aim }, her: { x: k1.x, y: k1.y, state: k1.state },
      hoses: w.hoses.filter((h) => h.on).map((h) => ({ id: h.id, on: true, pts: h.pts.filter((p, i) => i % 2 === 0 || i === h.pts.length - 1).map((p) => ({ x: p.x, y: p.y })), kinked: h.kinked, kinkBy: h.kinkBy.slice(), flow: h.flow, lock: h.lock[0] })),
      dog: w.dog.on ? { x: w.dog.x, y: w.dog.y, state: w.dog.state } : null,
    };
  }
  function makePolicy(dur, cool, panic, smart) {
    return function (o, f) {
      if (pol.lastDown) { pol.lastDown = false; return { down: false }; }
      if (o.t < 0.05) { pol.cool = 4; pol.standStart = null; }
      if (o.over || o.blast || f % 8 !== 0) return { down: false };
      const tap = (x, y) => { pol.lastDown = true; return { down: true, x, y }; };
      const me = o.me, pool = { x: HOLD[0].x + 40, y: HOLD[0].y + 30 };
      if (me.state === 'stun' || me.state === 'walk') return { down: false };
      const hers = o.hoses.find((h) => h.id === 1), mine = o.hoses.find((h) => h.id === 0);
      if (me.state === 'hold') {
        const blocked = mine && mine.kinkBy[1];
        if ((o.t >= pol.cool && (!smart || o.her.state === 'hold')) || blocked) { const b = bestStand(o.hoses, 0, me, null); if (b && o.pressure < 0.4) { pol.standStart = null; return tap(b.x, b.y); } }
        if (me.aim > 0.45 && (!smart || o.t - pol.lastTap > 2)) { pol.lastTap = o.t; return tap(pool.x, pool.y); }
        return { down: false };
      }
      if (pol.standStart === null) pol.standStart = o.t;
      const stopped = hers && hers.kinkBy[0];
      if (!stopped || o.t - pol.standStart > dur || o.pressure > panic) { pol.cool = o.t + cool; pol.standStart = null; return tap(pool.x, pool.y); }
      return { down: false };
    };
  }
  const intended = makePolicy(5.5, 2.5, 0.55, true);
  const status = () => ({ state: !w.over ? 'playing' : w.won ? 'won' : 'lost', over: w.over, won: w.won, score: w.score, step: w.step, time: w.t, blasts: w.blasts, endless: false });
  S.registerApi({ observe, status, reset: (seed) => { reset(seed); mode = 'play'; }, policies: { intended, stander: makePolicy(99, 0, 0.8), twitchy: makePolicy(2, 0.5, 0.55), patient: makePolicy(9, 4, 0.55), shortcool: makePolicy(5.5, 0.3, 0.55), nerve: makePolicy(99, 0, 2) } });

  const root = document.getElementById('game') || document.body; root.innerHTML = ''; root.appendChild(cv);
  try { best = parseInt(localStorage.getItem('toyhoses-best') || '0', 10) || 0; } catch (e) { best = 0; }
  layout(); window.addEventListener('resize', layout);
  if (!S.fixed) {
    const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
    cv.addEventListener('pointermove', pos);
    const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  mode = S.fixed ? 'play' : 'title';
  reset();
  if (!S.fixed) mode = 'title';
  if (S.fixed) {
    S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } };
    S.ready = true; render();
  } else {
    let acc = 0, last = performance.now();
    const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 1000 / 60 && n < 6) { S.frameIndex += 1; tick(); acc -= 1000 / 60; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
    S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } };
    S.ready = true; requestAnimationFrame(frame);
  }
})();
