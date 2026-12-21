// VERSION 2: a half-size shadow is caught (takes x1.6, deals x0.5 to small or giant), small on giant x1.8, shifter starts giant.
// Lamp Duel (toy, cycle 3). Two shadows fight on a wall; whoever stands nearer the lamp casts the giant.
// You drag your fighter on the floor strip: left and right is along the wall, up toward the lamp makes the shadow huge, slow and
// heavy, back makes it small, quick and hard to hit. You strike when you let go. The foe is a bot with its own temperament and timing.
// Rules: a giant's blow aimed from outside goes over a small shadow that slips in close with its hands down; a swing thrown before the
// breath line is full is blocked by an opponent whose hands are free; one foe in four is a heavyweight (125 health).
// Rules run in fixed steps with Studio.rng and no drawing (bot mode skips drawing). The look: shared/hd.js on 360 x 640.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, DT = 1 / 60, DTMS = 1000 / 60;

  // ---------- the room ----------
  const FX0 = 14, FX1 = 346, WT = 50, FLOOR = 446, WB = 456;      // the wall field: walls at 14 and 346, ceiling line 50, shadows stand on y 446, skirting to 456
  const SY0 = 482, SY1 = 596;                                       // the floor strip: finger y for full stance (near the lamp) and none
  const DUEL = 90, STEPT = [0, 7, 15, 23], HP0 = 100, HEAVY = 125, BREATH = 0.6, PARRY_STUN = 0.75, SLEW = 1.3, ACT = 0.12, MID = 180;
  const LW = [1, 0.7];                                              // how much a lamp's shadow counts (the second lamp's is fainter)

  // ---------- what the stance does (n: 0 far and small .. 1 near the lamp and huge) ----------
  const KK = (n) => 0.6 + 0.9 * n;                // how far the lamp's swing shifts the shadow (1 - KK)
  const HW = (n) => 11 + 34 * n;                  // half width of the body: the target a strike must meet
  const HT = (n) => 64 + 190 * n;                 // height of the shadow
  const SPD = (n) => 270 - 150 * n;               // walking speed along the wall
  const REACH = (n) => 36 + 130 * n;              // how far from the body a strike reaches
  const WIND = (n) => 0.14 + 0.56 * n;            // wind-up before the strike lands
  const REC = (n) => 0.18 + 0.40 * n;             // recovery after it
  const DMG = (n) => 5 + 7 * n;
  const UNDER = 0.55;                           // a giant's blow goes over a small shadow that has slipped in close (this share of the reach)
  const ducks = (an, dn) => an > 0.6 && dn < 0.35;      // a high blow (aimed at someone outside) goes over a small shadow that slips in after
  // the half shadow (neither small nor giant) is the wrong size against either: it is caught square and its own blows glance off
  const HALF = (n) => n >= 0.35 && n <= 0.65;
  const CAUGHT = 1.6, GLANCE = 0.5, UNDERCUT = 1.8;      // taken by a half shadow; dealt by one; a small shadow's blow on a giant
  const match = (an, dn) => (HALF(an) && HALF(dn) ? 1 : HALF(dn) ? CAUGHT : HALF(an) ? GLANCE : an < 0.35 && dn > 0.65 ? UNDERCUT : 1);
  const SHOVE = (n) => 3 + 30 * n;
  const STAG = (n) => 0.10 + 0.25 * n;
  const ny = (n) => SY1 - n * (SY1 - SY0);
  const BACK = (reach) => reach * 0.3;      // a strike also sweeps a little behind the one who throws it
  // low: how close to the striker the blow passes overhead (0 for a blow that nothing can slip under)
  const zoneHits = (ax, dir, reach, dx, hw, low) => { if (low && Math.abs(dx - ax) < low) return false; const a = ax - dir * BACK(reach), b = ax + dir * reach, lo = Math.min(a, b), hi = Math.max(a, b); return lo <= dx + hw && hi >= dx - hw; };

  // ---------- sounds (energy above 400 Hz) ----------
  S.defineSfx('ld_swing', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.12, bp: 1800, q: 1 }]);
  S.defineSfx('ld_swingbig', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.18, bp: 900, q: 0.8 }, { type: 'triangle', f0: 420, f1: 240, at: 0, dur: 0.28, vol: 0.08 }]);
  S.defineSfx('ld_hit', [{ type: 'noise', at: 0, dur: 0.09, vol: 0.22, bp: 1500, q: 0.9 }, { type: 'square', f0: 520, f1: 300, at: 0, dur: 0.08, vol: 0.08 }]);
  S.defineSfx('ld_boom', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.34, bp: 700, q: 0.6 }, { type: 'sawtooth', f0: 400, f1: 110, at: 0, dur: 0.3, vol: 0.14 }]);
  S.defineSfx('ld_block', [{ type: 'square', f0: 1250, f1: 1180, at: 0, dur: 0.07, vol: 0.1 }, { type: 'triangle', f0: 830, f1: 800, at: 0.02, dur: 0.12, vol: 0.1 }]);
  S.defineSfx('ld_moth', [{ type: 'sine', f0: 1800, f1: 2400, at: 0, dur: 0.08, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.08, bp: 3000, q: 1.5 }]);
  S.defineSfx('ld_lamp', [{ type: 'square', f0: 660, f1: 990, at: 0, dur: 0.07, vol: 0.07 }, { type: 'square', f0: 990, f1: 1320, at: 0.07, dur: 0.1, vol: 0.07 }]);
  S.defineSfx('ld_win', [523, 659, 784, 1047].map((f, i) => ({ type: 'square', f0: f, f1: f, at: i * 0.09, dur: 0.14, vol: 0.1 })));
  S.defineSfx('ld_lose', [{ type: 'square', f0: 494, f1: 466, at: 0, dur: 0.2, vol: 0.1 }, { type: 'square', f0: 392, f1: 262, at: 0.22, dur: 0.5, vol: 0.1 }]);

  // ---------- one round ----------
  const TEMPER = ['BRAWLER', 'SKIRMISHER', 'SHIFTER', 'STALKER'];
  function newFighter(wb, n) { return { wb, n, hp: HP0, max: HP0, st: 'idle', t: 0, L: null, hit: false, open: false, buf: 0, calm: 9, inv: 0, hurtDur: 0, nHit: 0, dmgDone: 0, flash: 0 }; }
  function create(seed) {
    const r = S.rng(seed * 2654435761 + 7), rnd = (a, b) => a + (b - a) * r();
    const G = { seed, r, rnd, t: 0, step: 0, over: false, won: false, why: '', score: 0, leadChanges: 0, lead: 0, plActed: 0, effects: [], fx: 0, firstStrike: false };
    const side = r() < 0.5 ? 1 : -1;
    G.f = [newFighter(MID - side * rnd(70, 105), rnd(0.3, 0.6)), newFighter(MID + side * rnd(70, 105), 0.5)];
    G.lamps = [
      { x: MID + rnd(-22, 22), base: 0, amp: 0, per: rnd(3.2, 4.6), ph: rnd(0, TAU), on: true, ampT: rnd(46, 70), swing: false },
      { x: 0, base: (r() < 0.5 ? -1 : 1) * rnd(70, 96), amp: 0, per: rnd(3.6, 5.4), ph: rnd(0, TAU), on: false, ampT: rnd(10, 26), swing: true },
    ];
    G.lamps[0].base = G.lamps[0].x; G.lamps[1].x = MID + G.lamps[1].base;
    G.moth = { on: false, x: MID, y: 380, st: 'orbit', tm: 2, tx: MID, a1: rnd(90, 130), w1: rnd(1.6, 2.4), p1: rnd(0, TAU), w2: rnd(3.5, 5.5), p2: rnd(0, TAU), w3: rnd(2.4, 3.6), p3: rnd(0, TAU), hitCd: [0, 0] };
    // the foe: a temperament and a pace drawn from the seed; none of it is shown
    const tp = Math.floor(r() * 4) % 4;
    if (tp === 0) G.f[1].hp = G.f[1].max = HEAVY;      // the brawler is a heavyweight: giant against giant it outlasts you
    G.ai = { tp, name: TEMPER[tp], react: rnd(0.16, 0.34), skill: rnd(0.3, 0.65), aggr: rnd(0.7, 1.5), think: rnd(0.3, 1.0), tmin: rnd(0.05, 0.08), tmax: rnd(0.1, 0.16), shiftAt: 0, jit: 0, dodgeUntil: 0, dodgeX: 0, wantX: G.f[1].wb, wantN: [0.95, 0.12, 0.95, 0.95][tp], strike: false,
      flip: rnd(1, 3), rush: 0, lastDmg: 0, dodged: -1, atk: 0, lastAtkSeen: 0, hesitate: rnd(0.4, 2.4) };
    G.hist = [];
    return G;
  }

  // where a fighter's shadow falls from a lamp: its place on the wall, moved by the lamp's swing, never past the walls
  const sx = (G, f, i) => clamp(f.wb + (G.lamps[i].x - MID) * (1 - KK(f.n)), FX0 + HW(f.n), FX1 - HW(f.n));
  const lampsOn = (G) => (G.lamps[1].on ? 2 : 1);

  function startStrike(G, f, o) {
    const n = f.n, ox = sx(G, o, 0), mx = sx(G, f, 0);
    f.L = { n, reach: REACH(n), wind: WIND(n), rec: REC(n), rushed: f.calm < BREATH, dmg: DMG(n), shove: SHOVE(n), stag: STAG(n), dir: Math.sign(ox - mx) || (mx < MID ? 1 : -1), high: n > 0.6 && Math.abs(ox - mx) >= REACH(n) * UNDER };      // aimed as it starts
    f.st = 'wind'; f.t = 0; f.hit = false; f.buf = 0; f.id = (f.id || 0) + 1;
    S.sfx(n > 0.6 ? 'ld_swingbig' : 'ld_swing', 1.3 - n * 0.5);
  }
  function hurt(G, d, a, dmg, shove, stag, dirFrom) {
    const armor = d.st === 'wind' && d.L && d.L.n > 0.6 && a.L.n <= 0.65;      // a winding giant does not flinch at a small or half blow
    const inside = a.L.n < 0.4 && d.n > 0.6;
    const mult = d.st === 'recover' && d.open ? (inside ? 2.2 : 1.5) : 1;
    const real = dmg * mult * match(a.L.n, d.n);
    d.hp -= real; a.dmgDone += real; a.nHit++; d.flash = 0.25; G.ai.lastDmg = G.t;
    if (!armor && d.st !== 'strike') { d.st = 'hurt'; d.t = 0; d.hurtDur = stag * mult; d.L = null; }
    d.wb = clamp(d.wb + dirFrom * shove, FX0 + HW(d.n), FX1 - HW(d.n)); d.inv = 0.22;
    G.effects.push({ x: sx(G, d, 0), y: FLOOR - HT(d.n) * 0.62, t: 0, big: real >= 10, txt: String(Math.round(real)) });
    S.sfx(real >= 10 ? 'ld_boom' : 'ld_hit', 1.1 - real * 0.01);
  }

  // a swing thrown before the breath is back is read by an opponent with its hands free: caught, and the thrower reels
  function parry(G, d, a) {
    a.hit = true; a.st = 'hurt'; a.t = 0; a.hurtDur = PARRY_STUN; a.L = null; d.calm = 9; G.ai.lastDmg = G.t;
    G.effects.push({ x: sx(G, d, 0), y: FLOOR - HT(d.n) * 0.62, t: 0, big: false, txt: 'BLOCK' });
    S.sfx('ld_block');
  }
  function updateFighter(G, f, o, cmd, dt) {
    f.t += dt; if (f.inv > 0) f.inv -= dt; if (f.flash > 0) f.flash -= dt;
    f.n = clamp(f.n + clamp(cmd.n - f.n, -SLEW * dt, SLEW * dt), 0, 1);
    if (f.st === 'idle') f.calm += dt;
    if (cmd.strike) f.buf = 0.12; else if (f.buf > 0) f.buf -= dt;
    const move = (mult) => { const v = SPD(f.n) * mult * dt; f.wb += clamp(cmd.x - f.wb, -v, v); };
    if (f.st === 'idle') { move(1); if (f.buf > 0) startStrike(G, f, o); }
    else if (f.st === 'wind') { move(0.4); if (f.t >= f.L.wind) { f.st = 'strike'; f.t = 0; f.hit = false; } }
    else if (f.st === 'strike') { if (f.t >= ACT) { f.open = !f.hit; f.st = 'recover'; f.t = 0; } }
    else if (f.st === 'recover') { if (f.t >= f.L.rec * (f.open ? 1.5 : 1)) { f.calm = 0; f.st = 'idle'; f.t = 0; f.open = false; } }
    else if (f.st === 'hurt') { if (f.t >= f.hurtDur) { f.st = 'idle'; f.t = 0; f.calm = 0; } }
    f.wb = clamp(f.wb, FX0 + HW(f.n), FX1 - HW(f.n));
  }

  function resolve(G, a, d) {      // a strike in its active moments against the other fighter's shadows, every pair of lamp shadows
    if (a.st !== 'strike' || a.hit || d.inv > 0) return;
    let best = 0;
    for (let i = 0; i < lampsOn(G); i++) for (let j = 0; j < lampsOn(G); j++) if (zoneHits(sx(G, a, i), a.L.dir, a.L.reach, sx(G, d, j), HW(d.n), a.L.high && ducks(a.L.n, d.n) ? a.L.reach * UNDER : 0)) best = Math.max(best, LW[i] * LW[j]);
    if (best > 0 && a.L.rushed && d.st === 'idle') parry(G, d, a);
    else if (best > 0) { a.hit = true; a.open = false; hurt(G, d, a, a.L.dmg * best, a.L.shove * best, a.L.stag, a.L.dir); }
  }

  // ---------- the foe ----------
  function snap(G, f, o) { return { x: sx(G, f, 0), n: f.n, st: f.st, t: f.t, dir: f.L ? f.L.dir : 0, reach: f.L ? f.L.reach : REACH(f.n), wind: f.L ? f.L.wind : 0, high: !!(f.L && f.L.high), id: f.id || 0 }; }
  function dodgeTo(ax, dir, reach, hw, mx, low) {      // where to stand to be out of a strike's zone: past its far end, or behind the one who throws it
    const lo = FX0 + hw, hi = FX1 - hw;
    const m = reach > 80 ? 40 : 10;      // a big shadow walks on while it winds up: leave room
    const a = clamp(ax + dir * (reach + hw + m), lo, hi), b = clamp(ax - dir * (BACK(reach) + hw + m), lo, hi);
    const opts = [a, b].filter((x) => !zoneHits(ax, dir, reach, x, hw, low));
    if (low) opts.push(clamp(ax + (Math.sign(mx - ax) || dir) * low * 0.6, lo, hi));      // or duck in under the blow
    const all = opts.length ? opts : [a, b];
    return all.reduce((p, q) => (Math.abs(q - mx) < Math.abs(p - mx) ? q : p));
  }
  // where a small shadow stands: out of the other's reach and ready, closing in only when the other is open
  function smallSpot(mx, hwMe, px, plN, open, press) {
    const toP = Math.sign(px - mx) || 1, side = -toP;
    if (open || press) return px + side * (REACH(0) * 0.75 + (plN > 0.5 ? HW(plN) * 0.5 : 0));
    const hold = plN > 0.5 ? 150 : REACH(plN) + hwMe + 12;
    return clamp(px + side * hold, FX0 + hwMe, FX1 - hwMe);
  }
  function aiThink(G, dt) {
    const ai = G.ai, me = G.f[1], pl = G.f[0], d = G.hist[Math.max(0, G.hist.length - 1 - Math.round(ai.react * 60))] || snap(G, pl, me);
    const mx = sx(G, me, 0), px = sx(G, pl, 0), toP = Math.sign(px - mx) || 1, rate = (r) => 1 - Math.exp(-r * ai.aggr * dt);
    if (ai.tp === 3 && G.t > ai.flip) { ai.flip = G.t + G.rnd(1.2, 3.5); ai.wantN = (G.r() < 0.5 ? 0.12 : 0.95); }
    if (ai.tp === 2 && me.st === 'idle' && G.t > ai.shiftAt) { const want = d.n > 0.55 ? 0.1 : 0.95; if (want !== ai.wantN) { ai.wantN = want; ai.shiftAt = G.t + G.rnd(0.8, 2.2); } }
    const big = ai.wantN > 0.5, hwMe = HW(me.n), hwP = HW(pl.n);
    if (G.t - ai.lastDmg > 11 && ai.rush <= 0) { ai.rush = G.rnd(2.5, 4.5); ai.lastDmg = G.t; }      // nobody has landed anything for a while: it presses
    let strike = false, tx = ai.wantX;
    // a strike coming at me that I saw (after my reaction time): maybe step out of it
    const low = d.high && ducks(d.n, me.n) ? d.reach * UNDER : 0;
    const threat = (d.st === 'wind' || d.st === 'strike') && zoneHits(d.x, d.dir, d.reach, mx, hwMe, low);
    if (threat && ai.dodged !== d.id) {
      ai.dodged = d.id;
      if (G.r() < ai.skill + (low ? 0.15 : 0)) {      ai.dodgeX = dodgeTo(d.x, d.dir, d.reach, hwMe, mx, low); ai.dodgeUntil = G.t + 0.55; }      // a small shadow is good at ducking a giant
    }
    if (ai.dodgeUntil > G.t) { ai.wantX = ai.dodgeX; return; }
    const open = (pl.st === 'recover' && pl.open) || pl.st === 'hurt';
    const reachMe = REACH(me.n), ready = Math.abs(me.n - ai.wantN) < 0.15, inReach = ready && zoneHits(mx, toP, reachMe, px, hwP);
    if (me.st === 'idle' && me.calm >= BREATH && inReach) {
      if (open || G.t - G.plActed > 1.2 || (big && pl.n > 0.6)) strike = true;      // hit at once: an open or sleeping opponent, or a giant that cannot get away
      else if (pl.st === 'wind' && !threat) strike = G.r() < rate(4);      // it interrupts a wind-up it is not in the way of
      else if (G.t > ai.hesitate && (big || pl.n < 0.6)) strike = G.r() < rate((big ? 3.5 : 3.0) + (ai.rush > 0 ? 1.5 : 0));
    }
    if (big) tx = px - toP * REACH(0.95) * (ai.rush > 0 ? 0.6 : 0.72) + ai.jit;
    else tx = smallSpot(mx, hwMe, px, pl.n, open, ai.rush > 0) + ai.jit;
    ai.wantX = clamp(tx, FX0 + hwMe, FX1 - hwMe); ai.strike = strike;
  }
  function aiCmd(G, dt) {
    const ai = G.ai; if (ai.rush > 0) ai.rush -= dt;
    ai.think -= dt; ai.strike = false;
    if (ai.think <= 0) { ai.think = G.rnd(ai.tmin, ai.tmax); ai.jit = G.rnd(-12, 12); aiThink(G, ai.think + dt); }
    else if (ai.strikeHold > 0) ai.strikeHold -= dt;
    return { x: ai.wantX, n: ai.wantN, strike: ai.strike };
  }

  // ---------- the lamps and the moth ----------
  function updateLamps(G, dt) {
    const t = G.t;
    if (G.step >= 1) { const l = G.lamps[0]; l.amp = Math.min(l.ampT, l.amp + 12 * dt); l.x = l.base + l.amp * Math.sin(t / l.per * TAU + l.ph); }
    if (G.step >= 2) { const l = G.lamps[1]; l.on = true; l.amp = Math.min(l.ampT, l.amp + 8 * dt); l.x = MID + l.base + l.amp * Math.sin(t / l.per * TAU + l.ph); }
    if (G.step >= 3) G.moth.on = true;
  }
  function updateMoth(G, dt) {
    const m = G.moth; if (!m.on) return;
    m.tm -= dt; const l = G.lamps[0];
    if (m.st === 'orbit') {
      m.x = clamp(l.x + m.a1 * Math.sin(m.w1 * G.t + m.p1) + 26 * Math.sin(m.w2 * G.t + m.p2), FX0 + 14, FX1 - 14); m.y += (400 + 34 * Math.sin(m.w3 * G.t + m.p3) - m.y) * Math.min(1, dt * 6);
      if (m.tm <= 0) { m.st = 'dive'; m.tm = 0.8; const f = G.f[G.r() < 0.5 ? 0 : 1]; m.tx = sx(G, f, 0); m.dy = FLOOR - HT(f.n) * 0.5; S.sfx('ld_moth'); }
    } else if (m.st === 'dive') {
      m.x += clamp(m.tx - m.x, -300 * dt, 300 * dt); m.y += clamp(m.dy - m.y, -200 * dt, 200 * dt);
      if (m.tm <= 0) { m.st = 'orbit'; m.tm = G.rnd(1.6, 4.2); }
    }
    for (let k = 0; k < 2; k++) {
      const f = G.f[k]; if (m.hitCd[k] > 0) m.hitCd[k] -= dt;
      if (m.hitCd[k] <= 0) for (let i = 0; i < lampsOn(G); i++) { const fxp = sx(G, f, i);
        if (Math.abs(fxp - m.x) < HW(f.n) + 15 && m.y > FLOOR - HT(f.n) - 12 && m.y < FLOOR + 4) { f.hp = Math.max(1, f.hp - 4 * LW[i]); f.flash = 0.2; m.hitCd[k] = 1.1; G.ai.lastDmg = G.t; G.effects.push({ x: m.x, y: m.y, t: 0, big: false, txt: '4' }); S.sfx('ld_moth', 0.7); break; } }      // the moth wears a fighter down but never finishes one
    }
  }

  // ---------- the tick ----------
  function tick(G, cmdP) {
    if (G.over) return;
    G.t += DT;
    const st = STEPT.reduce((a, v, i) => (G.t >= v ? i : a), 0);
    if (st > G.step) { G.step = st; S.sfx('ld_lamp', 0.8 + st * 0.15); }
    updateLamps(G, DT);
    const cmdO = aiCmd(G, DT), p = G.f[0], o = G.f[1];
    G.hist.push(snap(G, p, o)); if (G.hist.length > 40) G.hist.shift();
    if (p.st !== 'idle' && p.st !== 'hurt') G.plActed = G.t;
    updateFighter(G, p, o, cmdP, DT); updateFighter(G, o, p, cmdO, DT);
    resolve(G, p, o); resolve(G, o, p);
    updateMoth(G, DT);
    G.effects.forEach((e) => { e.t += DT; }); G.effects = G.effects.filter((e) => e.t < 0.7);
    const lead = Math.sign(Math.round(p.hp) - Math.round(o.hp)); if (lead && G.lead && lead !== G.lead) G.leadChanges++; if (lead) G.lead = lead;
    if (p.hp <= 0 || o.hp <= 0) finish(G, o.hp <= 0 && p.hp > 0, p.hp <= 0 && o.hp <= 0 ? 'BOTH FELL' : 'KNOCKED OUT');
    else if (G.t >= DUEL) { const ahead = p.hp > o.hp + 0.5 && p.dmgDone >= 35; finish(G, ahead, ahead ? 'AHEAD AT THE BELL' : p.hp > o.hp + 0.5 ? 'TOO FEW BLOWS LANDED' : 'BEHIND AT THE BELL'); }
  }
  function finish(G, won, why) { G.over = true; G.won = won; G.why = why; G.score = Math.round(G.f[0].dmgDone + Math.max(0, G.f[0].hp) * 0.5 + (won ? 50 : 0)); S.sfx(won ? 'ld_win' : 'ld_lose'); }

  // ---------- the player's thumb ----------
  const cmdFromInput = (I, prevDown) => ({ x: clamp(I.x, FX0, FX1), n: clamp((SY1 - I.y) / (SY1 - SY0), 0, 1), strike: !!I.released });

  // ---------- observation and test players ----------
  function view(G, f, o) { return { wx: [sx(G, f, 0), sx(G, f, 1)], wb: f.wb, n: f.n, st: f.st, calm: f.calm, prog: f.L ? (f.st === 'wind' ? f.t / f.L.wind : f.st === 'strike' ? 1 : 0) : 0, hp: f.hp, reach: f.L ? f.L.reach : REACH(f.n), dir: f.L ? f.L.dir : 0, open: f.open, low: f.L && f.L.high ? f.L.reach * UNDER : 0, hw: HW(f.n), id: f.id || 0, windLeft: f.st === 'wind' ? f.L.wind - f.t : 0 }; }
  function observe(G) { return { t: G.t, step: G.step, lampX: [G.lamps[0].x, G.lamps[1].on ? G.lamps[1].x : null], moth: G.moth.on ? { x: G.moth.x, y: G.moth.y } : null, me: view(G, G.f[0]), foe: view(G, G.f[1]), over: G.over }; }

  function policy(kind) {      // test players: close (always the giant), far (always small), intended (the one that answers the foe's stance); each sees the foe 0.18 s late
    let prevDown = false, hist = [], dodgeX = null, dodgeUntil = 0, dodged = -1;
    const r = S.rng(9917 + S.seed);
    return (o) => {
      const me = o.me, fo = o.foe, mx = me.wx[0], fx = fo.wx[0], dir = Math.sign(fx - mx) || 1;
      hist.push(fo); if (hist.length > 12) hist.shift(); const lag = hist[0];
      const style = kind === 'smart' ? (fo.n > 0.55 ? 'far' : 'close') : kind;
      let wantN = style === 'close' ? 1 : 0, wantX = mx, strike = false;
      const open = (fo.st === 'recover' && fo.open) || fo.st === 'hurt';
      const low = me.n < 0.35 ? lag.low : 0;
      if (kind !== 'close' && (lag.st === 'wind' || lag.st === 'strike') && lag.id !== dodged && zoneHits(fx, lag.dir, lag.reach, mx, me.hw, low)) {
        dodged = lag.id; dodgeX = dodgeTo(fx, lag.dir, lag.reach, me.hw, mx, low); dodgeUntil = o.t + 0.55;
      }
      if (style === 'close') {
        wantX = fx - dir * REACH(1) * (fo.n < 0.35 ? 0.4 : 0.72);      // walk in on a small one: a blow aimed low cannot be ducked
        if (me.st === 'idle' && me.calm >= BREATH && me.n > 0.85 && zoneHits(mx, dir, REACH(me.n), fx, fo.hw) && (fo.st !== 'idle' || fo.n > 0.35 || Math.abs(fx - mx) < REACH(me.n) * UNDER)) strike = true;      // not at a small shadow with its hands free: it ducks
      } else {
        wantX = smallSpot(mx, me.hw, fx, fo.n, open, false);
        if (fo.n > 0.6 && (fo.st === 'wind' || fo.st === 'recover')) wantX = fx - dir * REACH(0);      // step inside the giant
        if (me.st === 'idle' && me.calm >= BREATH && me.n < 0.3 && zoneHits(mx, dir, REACH(me.n), fx, fo.hw) && (open || fo.st === 'recover' || (fo.n < 0.6 && (fo.st === 'wind' || r() < 0.05)) || (fo.n >= 0.6 && fo.st === 'idle' && r() < 0.01))) strike = true;
      }
      if (dodgeX !== null && o.t < dodgeUntil) { wantX = dodgeX; if (!(open && zoneHits(mx, dir, REACH(me.n), fx, fo.hw))) strike = false; }
      const y = ny(wantN);
      if (strike && prevDown) { prevDown = false; return { down: false, x: wantX, y }; }
      prevDown = true; return { down: true, x: wantX, y };
    };
  }

  // ---------- drawing ----------
  const RAMPS = { you: 'sp4', foe: 'red' };
  const BG = HD.Buf(W, H, true);
  function paintBG() {
    const b = BG; HD.clear(b);
    b.rect(0, 0, W, H, 'stone', 1);
    b.rect(FX0, WT, FX1 - FX0, FLOOR - WT, 'cream', (px) => (Math.floor((px - FX0) / 28) % 2 ? 2 : 3));      // wallpaper in wide plain stripes
    b.rect(FX0, FLOOR, FX1 - FX0, WB - FLOOR, 'plank', 3); b.rect(FX0, FLOOR, FX1 - FX0, 1, 'plank', 4); b.rect(FX0, WB - 1, FX1 - FX0, 1, 'plank', 1);
    b.rect(FX0, WT, FX1 - FX0, 3, 'wood', 3);
    // the floor strip
    b.rect(FX0, WB, FX1 - FX0, H - WB, 'plank', (px, py) => ((Math.floor((py - WB) / 16) + (Math.floor((px - FX0) / 90) % 2 ? 1 : 0)) % 2 ? 2 : 3));
    for (let y = WB + 16; y < H; y += 16) b.rect(FX0, y, FX1 - FX0, 1, 'plank', 1);
    b.rect(FX0, WB, FX1 - FX0, 2, 'wood', 1);
    b.rect(0, 0, FX0, H, 'wood', 2); b.rect(FX1, 0, W - FX1, H, 'wood', 2);      // the walls of the room
    b.rect(FX0 - 2, 0, 2, H, 'wood', 1); b.rect(FX1, 0, 2, H, 'wood', 1);
  }
  const NB = HD.Buf(W, H);
  const MOOD = { night: 1, hour: HD.hourKeys(0.12, 'night'), dim: 0, vig: false, danger: false, flash: 0, bg: 0xff141018 };

  function shadowFig(b, x, G, f, ramp, sh, id, ghost) {
    const n = f.n, h = HT(n), hw = HW(n), base = FLOOR, L = f.L;
    const d = L ? L.dir : (Math.sign(sx(G, G.f[f === G.f[0] ? 1 : 0], 0) - sx(G, f, 0)) || 1);
    let lean = 0, ext = h * 0.22, raise = 0;      // the striking arm: where the fist is along the wall, and how high
    if (f.st === 'wind') { const p = clamp(f.t / L.wind, 0, 1); ext = h * (0.22 - 0.42 * p); raise = 0.05 * p; lean = -d * h * 0.04 * p; }
    else if (f.st === 'strike') { ext = L.reach; lean = d * h * 0.05; }
    else if (f.st === 'recover') { const p = clamp(f.t / L.rec, 0, 1); ext = L.reach * (1 - p) + h * 0.22 * p; lean = d * h * 0.04 * (1 - p); }
    else if (f.st === 'hurt') { lean = -d * h * 0.1; ext = h * 0.1; }
    const hipY = base - h * 0.42, shY = base - h * 0.74, hdY = base - h * 0.87, u = h / 100;
    const em = 1, S1 = sh;
    b.line(x - hw * 0.15, hipY, x - hw * 0.28 - d * h * 0.04, base, ramp, S1, Math.max(2, Math.round(h * 0.075)), id, em);      // legs
    b.line(x + hw * 0.15, hipY, x + hw * 0.28 + d * h * 0.1, base, ramp, S1, Math.max(2, Math.round(h * 0.075)), id, em);
    b.poly([[x - hw * 0.34 + lean, shY], [x + hw * 0.34 + lean, shY], [x + hw * 0.24, hipY], [x - hw * 0.24, hipY]], ramp, S1, id, em);      // body
    b.ell(x + lean * 1.4, hdY, Math.max(3, h * 0.105), Math.max(3.5, h * 0.12), ramp, S1, id, em);      // head
    b.line(x + lean, shY + h * 0.03, x - d * h * 0.12 + lean, hipY - h * 0.1, ramp, S1, Math.max(2, Math.round(h * 0.07)), id, em);      // the guard arm, held back
    const fy = shY + h * 0.06 - raise * h * 0 - (f.st === 'strike' ? 0 : h * 0.03);
    b.line(x + lean, shY + h * 0.03, x + d * ext + lean, fy, ramp, S1, Math.max(2, Math.round(h * 0.075)), id, em);      // the striking arm
    b.ell(x + d * ext + lean, fy, Math.max(2.5, h * 0.058), Math.max(2.5, h * 0.058), ramp, S1, id, em);      // fist
  }

  function littleFig(b, x, y, f, ramp, id, d) {      // the fighter on the floor strip (feet at y)
    const hh = 20;
    b.ell(x, y + 1, 8, 3, 'ink', 1, 0);
    b.rect(x - 4, y - 8, 3, 8, 'ink', 2, id); b.rect(x + 1, y - 8, 3, 8, 'ink', 2, id);
    b.rect(x - 5, y - 16, 10, 9, ramp, (px, py) => (px > x + 1 ? 4 : px < x - 2 ? 2 : 3), id);
    b.ell(x, y - 19, 4, 4.4, 'skinB', undefined, id);
    let ext = 5; if (f.st === 'wind') ext = -4; else if (f.st === 'strike') ext = 12; else if (f.st === 'recover') ext = 6;
    b.line(x, y - 14, x + d * ext, y - 13, ramp, 4, 3, id); b.ell(x + d * ext, y - 13, 2, 2, 'skinB', 4, id);
    b.outline(id);
  }

  function drawWorld(G, title) {
    HD.copyWin(NB, BG, 0, 0); const b = NB; b.top = 0; b.clip = 0;
    // light: the lamps over the wall, a glow on the floor strip
    b.top = WT; b.clip = WB;
    const l1 = G.lamps[0]; b.light(l1.x, 100, 360, 3.5); if (G.lamps[1].on) b.light(G.lamps[1].x, 100, 300, 2.2);
    b.top = WB; b.clip = H; b.light(l1.x, WB + 4, 200, 1.6); if (G.lamps[1].on) b.light(G.lamps[1].x, WB + 4, 150, 1.0);
    // shadows on the wall (clipped to the field in y; the walls of the room are painted over afterwards)
    b.top = WT; b.clip = FLOOR + 1;
    for (let i = lampsOn(G) - 1; i >= 0; i--) for (const k of [0, 1]) { const f = G.f[k], ramp = k === 0 ? RAMPS.you : RAMPS.foe; shadowFig(b, sx(G, f, i), G, f, ramp, i === 0 ? 1 : 2, 0, i); }
    // strike zones, shown on the skirting as the strike comes
    b.top = FLOOR + 1; b.clip = WB;
    for (let k = 0; k < 2; k++) { const f = G.f[k]; if ((f.st === 'wind' || f.st === 'strike') && f.L) { const x0 = sx(G, f, 0), x1 = x0 + f.L.dir * f.L.reach, a = Math.min(x0, x1), w = Math.abs(x1 - x0), live = f.st === 'strike' || Math.floor(f.t * 14) % 2 === 0;
        b.rect(a, FLOOR + 2, w, 4, k === 0 ? 'sp4' : 'red', live ? (f.st === 'strike' ? 5 : 4) : 2, 0, 1);
        if (f.L.high && ducks(f.L.n, G.f[1 - k].n)) { const u = f.L.reach * UNDER; b.rect(f.L.dir > 0 ? x0 : x0 - u, FLOOR + 2, u, 4, 'plank', 1, 0, 1); }      // overhead here: slip in
        b.rect(x1 - 1, FLOOR + 1, 3, 7, 'white', 5, 0, 1); } }
    // the moth's shadow
    b.top = WT; b.clip = FLOOR + 1;
    if (G.moth.on) { const m = G.moth, fl = Math.sin(G.t * 38) * 0.6 + 0.4, wy = 7 * fl + 3;
      b.poly([[m.x, m.y], [m.x - 16, m.y - wy], [m.x - 11, m.y + 5], [m.x, m.y + 2]], 'ink', 1, 0, 1); b.poly([[m.x, m.y], [m.x + 16, m.y - wy], [m.x + 11, m.y + 5], [m.x, m.y + 2]], 'ink', 1, 0, 1); b.rect(m.x - 1, m.y - 3, 3, 9, 'ink', 0, 0, 1); }
    // the lamps
    b.top = 0; b.clip = 0;
    for (let i = 0; i < lampsOn(G); i++) { const l = G.lamps[i], ly = 96 + (i ? 8 : 0), sc = i ? 0.8 : 1;
      b.rect(l.x, WT + 3, 1, ly - WT - 3 - 10, 'ink', 3, 0, 1);
      b.poly([[l.x - 3, ly - 10], [l.x + 3, ly - 10], [l.x + 12 * sc, ly], [l.x - 12 * sc, ly]], 'ink', 3, 0, 1);
      b.ell(l.x, ly + 2, 6 * sc, 5.5 * sc, 'fire', (px, py, nx, ny2) => (ny2 > 0.3 ? 4 : 5), 0, 1);
      if (i) b.ell(l.x, ly + 2, 6 * sc, 5.5 * sc, 'sp5', 4, 0, 1); }
    // floor strip: the lamp marks, the fighters
    b.top = WB; b.clip = H;
    for (let i = 0; i < lampsOn(G); i++) { const l = G.lamps[i]; b.ell(l.x, WB + 16, 9, 4, 'fire', 4, 0, 1); b.ell(l.x, WB + 16, 4, 2, 'fire', 5, 0, 1); }
    const figs = [0, 1].map((k) => ({ k, y: ny(G.f[k].n) + 10 })).sort((p, q) => p.y - q.y);
    for (const { k, y } of figs) { const f = G.f[k]; littleFig(b, f.wb, y, f, k === 0 ? 'sp4' : 'red', 10 + k, Math.sign(G.f[1 - k].wb - f.wb) || 1); }
    // impact flashes
    b.top = WT; b.clip = WB;
    G.effects.forEach((e) => { const r = 4 + e.t * (e.big ? 90 : 50); HD.ring(b, e.x, e.y, r, e.big ? 'gold' : 'white', 5); if (e.big) HD.ring(b, e.x, e.y, r * 0.6, 'fire', 5); });
    b.top = 0; b.clip = 0;
    // the walls of the room and the top bar: painted over anything that reached them
    b.rect(0, 0, FX0, H, 'wood', 2, 0, 1); b.rect(FX1, 0, W - FX1, H, 'wood', 2, 0, 1); b.rect(FX0 - 2, 0, 2, H, 'wood', 1, 0, 1); b.rect(FX1, 0, 2, H, 'wood', 1, 0, 1);
    b.rect(0, 0, W, WT - 3, 'stone', 1, 0, 1); b.rect(0, WT - 3, W, 3, 'wood', 2, 0, 1);
    b.rect(0, H - 1, W, 1, 'wood', 1, 0, 1);
    HD.resolve(NB, null, o32, MOOD);
  }

  let cv, ctx, off, octx, img, o32, K = 3, G = null, mode = 'play', modeT = 0, best = 0, hintT = 0;
  function layout() {
    const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
    K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
    const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
  }
  const T = (str, x, y, col, align, k) => HD.text(ctx, str, x * K, y * K, (k || 1) * K, col || '#fff4e0', '#06040c', align === 'l' ? 'left' : align === 'r' ? 'right' : 'center');
  const BX = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * K, Math.round(y) * K, Math.round(w) * K, Math.round(h) * K); };
  function bar(x, y, w, hp, max, col, flash) { BX(x - 1, y - 1, w + 2, 10, '#06040c'); BX(x, y, w, 8, '#2a2236'); const v = Math.max(0, hp / max); BX(x, y, w * v, 8, flash > 0 ? '#ffffff' : col); }
  const STEPNAME = ['STILL LAMP', 'SWINGING LAMP', 'TWO LAMPS', 'A MOTH'];

  function render() {
    drawWorld(G); octx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(off, 0, 0, W * K, H * K);
    // the top bar: two bars, the clock, the step
    T('YOU', FX0 + 2, 6, '#beb2f4', 'l'); T(G.f[1].max > HP0 ? 'HEAVY FOE' : 'FOE', FX1 - 2, 6, '#ff9284', 'r');
    bar(FX0 + 2, 18, 130, G.f[0].hp, G.f[0].max, '#8a7ad8', G.f[0].flash); bar(FX1 - 2 - 130, 18, 130, G.f[1].hp, G.f[1].max, '#ec5550', G.f[1].flash);
    // breath: the thin line under each bar. A swing before it is full is caught by an opponent with its hands free.
    [[FX0 + 2, G.f[0]], [FX1 - 2 - 130, G.f[1]]].forEach(([x, f]) => { const v = f.st === 'idle' ? clamp(f.calm / BREATH, 0, 1) : 0; BX(x, 29, 130, 2, '#2a2236'); BX(x, 29, 130 * v, 2, v >= 1 ? '#bff7c0' : '#8a8298'); });
    G.effects.forEach((e) => { if (e.txt === 'BLOCK') T('BLOCKED!', clamp(e.x, FX0 + 24, FX1 - 24), clamp(e.y - 20 - e.t * 20, WT + 60, FLOOR - 20), '#ffffff', 'c'); });
    const left = Math.max(0, Math.ceil(DUEL - G.t)); T(String(left), W / 2, 12, '#fff4a8', 'c', 2);
    T(STEPNAME[G.step], W / 2, 34, '#e8dcc4', 'c');
    // the strip: labels at its two ends, where the fighters never stand
    T('NEAR THE LAMP: GIANT, SLOW, HEAVY', W / 2, WB + 6, '#fff4a8', 'c'); T('FAR: SMALL, QUICK, HARD TO HIT', W / 2, SY1 + 18, '#cfe8ff', 'c');
    if (mode === 'play' && (!G.firstStrike || G.t < 4)) T('DRAG TO MOVE  LET GO TO STRIKE', W / 2, H - 14, '#ffffff', 'c');
    if (mode === 'title') { BX(FX0 + 20, 190, FX1 - FX0 - 40, 150, 'rgba(8, 6, 16, 0.86)'); T('LAMP DUEL', W / 2, 206, '#ffd23a', 'c', 3); T('THE ONE NEARER THE LAMP', W / 2, 244, '#fff4e0', 'c'); T('CASTS THE GIANT', W / 2, 258, '#fff4e0', 'c'); T('DRAG ON THE FLOOR. LET GO TO STRIKE.', W / 2, 278, '#cfe8ff', 'c'); T('CATCH YOUR BREATH OR BE BLOCKED.', W / 2, 294, '#cfe8ff', 'c'); if (Math.floor(modeT * 2) % 2 === 0) T('TAP TO PLAY', W / 2, 320, '#ffffff', 'c'); }
    if (mode === 'end' && modeT > 0.4) { BX(FX0 + 20, 190, FX1 - FX0 - 40, 150, 'rgba(8, 6, 16, 0.88)'); T(G.won ? 'YOU WIN' : 'YOU LOSE', W / 2, 202, G.won ? '#bff7c0' : '#ffc0b4', 'c', 3); T(G.why, W / 2, 238, '#e8dcc4', 'c'); T('SCORE ' + G.score + '  BEST ' + best, W / 2, 260, '#ffd23a', 'c'); T('IT WAS A ' + G.ai.name, W / 2, 282, '#cfe8ff', 'c'); if (modeT > 1 && Math.floor(modeT * 2) % 2 === 0) T('TAP TO RETRY', W / 2, 312, '#ffffff', 'c'); }
  }

  // ---------- the run ----------
  let seedNo = 0;
  function start(seed) { G = create(seed); mode = 'play'; modeT = 0; hintT = 0; }
  function frame() {
    S.input.update(); const I = S.input;
    if (mode === 'title') { modeT += DT; if (I.pressed && modeT > 0.3) { seedNo += 1; start(S.seed + seedNo * 17); } return; }
    if (mode === 'end') { modeT += DT; if (!S.fixed && modeT > 1 && I.pressed) { seedNo += 1; start(S.seed + seedNo * 17); } return; }
    modeT += DT;
    const cmd = cmdFromInput(I); if (I.released) G.firstStrike = true;
    if (I.down || I.released) tick(G, cmd); else tick(G, { x: G.f[0].wb, n: G.f[0].n, strike: false });
    if (G.over) { best = Math.max(best, G.score); mode = 'end'; modeT = 0; }
  }

  function boot() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    cv = document.createElement('canvas'); ctx = cv.getContext('2d'); root.appendChild(cv);
    off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d'); img = octx.createImageData(W, H); o32 = new Uint32Array(img.data.buffer);
    layout(); window.addEventListener('resize', layout); paintBG();
    if (!S.fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => pos(e));
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    S.input.x = MID; S.input.y = SY1;
    start(S.seed); if (!S.fixed) mode = 'title';
    S.registerApi({
      observe: () => observe(G),
      status: () => ({ state: G.over ? (G.won ? 'won' : 'lost') : 'playing', over: G.over, won: G.won, score: G.score, time: G.t, step: G.step, foe: G.ai.name, hpMe: Math.round(G.f[0].hp), hpFoe: Math.round(G.f[1].hp), leadChanges: G.leadChanges, why: G.why }),
      reset: (seed) => { if (seed !== undefined) S.seed = seed; seedNo = 0; start(S.seed); S.input.x = MID; S.input.y = SY1; },
      policies: { intended: policy('smart'), close: policy('close'), far: policy('far') },
    });
    if (S.fixed) { S.game = { canvas: cv, step: () => { frame(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
    else { let acc = 0, last = performance.now(); const loop = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; frame(); acc -= DTMS; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(loop); };
      S.game = { canvas: cv, step: () => { frame(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(loop); }
  }
  boot();
})();
