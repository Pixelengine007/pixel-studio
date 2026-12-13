// Gameplay-check adapter: FLOOR THIRTEEN (chapter one, games/floor-thirteen), old build of 11 Dec 2026 (check-builds/floor13-dec11).
// NOTE (setup calibration, 13-14 Dec 2026): the noisy bot is set by gc.js and ideas/check-settings.json, not by the
// line about it below: a wrong move in 1 of 8 decisions, and the wrong move is the next-best option. Nothing else changed.
// Decided before running anything; not changed afterwards to get a verdict.
//
// ROUND: one night as a player meets it: from the first bell to a win (six guests home by dawn, then the lift back in the lobby)
//   or a loss (it opens the gate / steps in, two guests walk off, or dawn). Reason: that is one go from start to win or loss.
// ESCALATION STEPS: the rules escalate on nothing (patience, speed and spawn gaps are constant; the dawn clock only runs out; the
//   other caller exists from the first delivery on, and then stays). So: equal parts of the round's progress = guests delivered,
//   step 0..6 (0 before the first delivery, 6 = all six home and the lift on its way to the lobby). A lost round fails at the number
//   delivered when it ended. Reason: the guest count is the game's own measure of progress and the rules give nothing finer.
// SCORE: the game's own, status().score (20 per guest delivered, +100 for the won night).
// RISKY OPTION: none is marked. The game offers no choice with a higher reward that raises the chance of losing: score is the same
//   for every won night; skipping the look at a caller only saves seconds, which the score does not pay. So greedy and safe are
//   the strong bot, and "Risk pays" is meant to fail here.
// MOVE KINDS (GC.decide decisions, label kind:floor): pickup (go and open the gate for a caller judged a guest), inspect (go to the
//   floor next to a caller and watch it before deciding), deliver (take the rider to their floor), lobby (final run), dodge (leave the
//   gate of a caller judged to be it), wait (stay put), goto (any other floor: only noisy/random make these on purpose).
// BOTS:
//   strong     reads the board (which floors rang, and how the lights changed: a light that jumps while no guest was picked up or
//              walked off is the other caller), watches callers from the next floor (shadow, wet, long fingers, breathing, glances,
//              a look already carried), estimates how likely each ringing floor is it, picks up only the ones judged guests, looks
//              again before every decision, and leaves a gate it is level with when the caller there may be it.
//   noisy      strong, with a wrong choice (another floor) in 1 of 4 decisions, carried out to its end.
//   calm       rule of thumb: answer the bell that has rung longest, take the rider where they ask; no looking at the callers.
//   sameSide   always the highest ringing floor (and the top of the shaft when nothing rings); takes riders where they ask.
//   sameRhythm drags up 2 s, taps, drags down 2 s, taps, forever, whatever is on screen.
//   atOnce     drives at once to the nearest bell and opens the gate the moment it is level; never looks.
//   alwaysWait never touches the lever.
//   greedy/safe  strong (no risky option exists).   random: a random option at every decision (any floor).
// WHAT BOTS SEE (view): the car's position and speed, the call board (lit floors), what is drawn of each caller when it is within one
//   floor of the car (its look, shadow, wet, finger length, whether it is breathing or glancing away in this frame), the rider and where
//   they asked to go, guests delivered/walked off, time. The bits drawn on the figure of the other caller come from the game's own
//   oddity for that caller, but nothing says which caller that is: the bot has to infer it from what it sees. It never reads it.*.
(function () {
  'use strict';
  const GAME_FOLDER = 'floor-thirteen';
  const S = window.__studio;
  const sc = () => S.game.scene.scenes[0];
  const FLOORS = 12, FH = 40, Y0 = 580, BRAKE = 300, DRAG = 6;
  const fy = (f) => Y0 - f * FH;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const breathOf = (k, t) => ((t * 0.42 + k * 0.29) % 1) < 0.45;
  const blinkOf = (k, t) => ((t * 0.31 + k * 0.173) % 1) < 0.035;

  // what a player can see on the screen
  function view() {
    const s = sc(), it = s.it, t = s.t, C = s.car;
    const lit = s.board.map((b, f) => (b ? f : -1)).filter((f) => f >= 0);
    const figs = lit.map((f) => {
      const g = s.waiting().find((q) => q.floor === f), isIt = !g && it.ringing && it.floor === f, id = g ? g.id : 4;
      const sight = Math.abs(C.y - fy(f)) <= FH * 1.1;
      const o = { floor: f, sight, fret: !!(g && g.wait > g.patience - 7) };
      if (sight) {
        o.look = g ? g.look : it.look;
        o.shadow = !(isIt && it.odd === 'shadow'); o.wet = isIt && it.odd === 'wet'; o.claw = isIt && it.odd === 'hands';
        o.breathing = !(isIt && it.odd === 'still') && breathOf(id, t);
        o.glance = !(isIt && it.odd === 'stare') && Math.sin(t * 0.9 + id * 2.3) > 0.8;
      }
      return o;
    });
    return { state: s.state, t, car: { y: C.y, v: C.v, open: C.open, floor: s.level() }, lit, figs, served: s.served, walked: s.walked,
      rider: s.rider ? { look: s.rider.look, dest: s.rider.dest } : null };
  }

  // ---------- tracking what the screen showed over time (a player's memory) ----------
  function track(V, m) {
    if (!m.L) { m.L = {}; m.prevLit = []; m.prevRider = null; m.prevWalked = 0; m.itKnown = false; m.ridden = new Set(); m.lastT = V.t; m.phase = 'rest'; m.lastTap = -9; }
    const dt = Math.max(0, V.t - m.lastT); m.lastT = V.t;
    const lit = V.lit, prev = m.prevLit;
    const N = lit.filter((f) => !prev.includes(f)), D = prev.filter((f) => !lit.includes(f));
    const boarded = V.rider && !m.prevRider;
    if (boarded) { m.ridden.add(V.rider.look); const i = D.indexOf(V.car.floor); if (i >= 0) D.splice(i, 1); }
    if (V.walked > m.prevWalked && D.length) { const g = D.find((f) => m.L[f] && m.L[f].lab !== 'it') ; const i = D.indexOf(g === undefined ? D[0] : g); D.splice(i, 1); }
    D.forEach((f) => { if (m.L[f] && m.L[f].lab === 'it') { /* it moved */ } });
    const itWas = D.some((f) => m.L[f] && m.L[f].lab === 'it') || (D.length && N.length);
    const had2 = prev.length === 2 && (boarded || V.walked > m.prevWalked);
    D.forEach((f) => delete m.L[f]);
    prev.filter((f) => !lit.includes(f)).forEach((f) => delete m.L[f]);
    if (had2 && !N.length) { const o = lit.find((f) => m.L[f]); if (o !== undefined) { m.L[o].lab = 'it'; m.itKnown = true; } }
    N.forEach((f) => {
      let p0, lab = '?';
      if (itWas && N.length === 1) { p0 = 0.97; lab = 'it'; m.itKnown = true; }
      else if (V.served === 0) p0 = 0;
      else if (m.itKnown) { p0 = 0.03; lab = 'guest'; }
      else p0 = 0.5;
      m.L[f] = { since: V.t, p0, lab, expo: 0, sawBreath: false, sawGlance: false, sawOdd: false, look: null };
    });
    if (m.itKnown) { const hasIt = Object.values(m.L).some((l) => l.lab === 'it'); if (!hasIt) m.itKnown = false; }
    V.figs.forEach((q) => {
      const L = m.L[q.floor]; if (!L || !q.sight || V.t - L.since < 1.2) return;
      L.expo += dt; L.look = q.look;
      if (q.breathing) L.sawBreath = true; if (q.glance) L.sawGlance = true;
      if (!q.shadow || q.wet || q.claw) L.sawOdd = true;
    });
    m.prevLit = lit.slice(); m.prevRider = V.rider; m.prevWalked = V.walked;
  }
  // likelihood of what has been seen at a ringing floor if it is the other caller (tl) or a guest (gl)
  function ev(m, L) {
    const odd = L.sawOdd || (L.look !== null && m.ridden.has(L.look)), noBreath = L.expo >= 2.6 && !L.sawBreath;
    if (odd || noBreath) return { tl: 1, gl: 0 };
    if (L.expo < 0.3) return { tl: 1, gl: 1 };
    // nothing odd seen after expo seconds: the other caller could still be one that never breathes (until a breath is seen) or whose eyes
    // never leave you (until a glance away is seen); a guest glances away for 1.4 s in every 7, so within 5.6 s a guest always has
    return { tl: 0.2 * (L.sawBreath ? 0 : 1) + 0.2 * (L.sawGlance ? 0 : 1), gl: L.sawGlance ? 1 : Math.max(0, (5.6 - L.expo) / 7) };
  }
  const prior = (L) => (L.lab === 'it' ? 0.97 : L.lab === 'guest' ? 0.03 : L.p0);
  function prob(m, f) {
    const L = m.L[f]; if (!L) return 0;
    const lits = Object.keys(m.L), e = ev(m, L);
    if (lits.length === 2) {      // one guest waits at a time, and once it has rung it stays lit: of two lights one is a guest, one is it
      const O = m.L[lits.find((k) => +k !== f)], eo = ev(m, O), pa = Math.max(0.03, prior(L)), pb = Math.max(0.03, prior(O));
      const wa = pa * (1 - pb) * e.tl * eo.gl, wb = pb * (1 - pa) * eo.tl * e.gl;
      return wa + wb > 0 ? wa / (wa + wb) : 0.5;
    }
    const p0 = prior(L);
    const den = p0 * e.tl + (1 - p0) * e.gl;
    return den > 0 ? p0 * e.tl / den : 0.5;
  }

  // ---------- the lever, like the game's own test players (a thumb at the lever's centre; a tap is one frame down, one frame up) ----------
  const rest = (m) => { m.phase = 'rest'; return { down: false, x: 180, y: 400 }; };
  function steer(V, m, T, wantTap) {
    const C = V.car;
    if (m.tapRel) { m.tapRel = false; return { r: rest(m) }; }
    if (C.floor === T) {
      if (!wantTap || m.phase !== 'rest' || C.open > 0 || V.t - m.lastTap <= 0.5) return { r: rest(m), at: true };
      m.lastTap = V.t; m.tapRel = true; m.phase = 'down'; return { r: { down: true, x: 180, y: 400 }, at: true, tapped: true };
    }
    const dy = fy(T) - C.y, dir = Math.sign(dy), stopD = C.v * C.v / (2 * BRAKE), same = Math.sign(C.v) === dir || C.v === 0;
    if (m.phase !== 'origin' && same && Math.abs(C.v) > 0 && stopD >= Math.abs(dy) - 2) return { r: rest(m) };
    if (m.phase === 'rest') { m.phase = 'origin'; return { r: { down: true, x: 180, y: 400 } }; }
    m.phase = 'drag';
    const push = clamp(Math.abs(dy) / 60, 0.35, 1);
    return { r: { down: true, x: 180, y: 400 + dir * (DRAG + 60 * push + 6) } };
  }
  const nearFloor = (V) => clamp(Math.round((Y0 - V.car.y) / FH), 0, FLOORS);
  function approach(V, m, f) {
    const c = [f - 1, f + 1].filter((a) => a >= 0 && a <= FLOORS && !V.lit.includes(a));
    if (!c.length) return f;
    return c.reduce((a, b) => (Math.abs(a - nearFloor(V)) <= Math.abs(b - nearFloor(V)) ? a : b));
  }

  // ---------- the strong policy's options at a decision ----------
  function optionsStrong(V, m) {
    const near = nearFloor(V), out = [];
    for (let f = 0; f <= FLOORS; f++) {
      const L = m.L[f], d = Math.abs(f - near);
      if (V.rider) { out.push(f === V.rider.dest ? { label: 'deliver:' + f, kind: 'deliver', f, value: 100 } : { label: 'goto:' + f, kind: 'goto', f, value: -5 }); continue; }
      if (V.served >= 6) { out.push(f === 0 ? { label: 'lobby:0', kind: 'lobby', f, value: 100 } : { label: 'goto:' + f, kind: 'goto', f, value: -5 }); continue; }
      if (L) {
        const p = prob(m, f), fret = (V.figs.find((q) => q.floor === f) || {}).fret ? 20 : 0;
        if (p < 0.05) out.push({ label: 'pickup:' + f, kind: 'pickup', f, value: 80 - d + fret });
        else if (p < 0.88) out.push({ label: 'inspect:' + f, kind: 'inspect', f, value: 50 - d });
        else out.push({ label: 'dodge:' + f, kind: 'dodge', f, value: V.car.floor === f ? 70 : -20 });
      } else out.push({ label: 'goto:' + f, kind: 'goto', f, value: 0 });
    }
    const here = V.car.floor >= 0 && m.L[V.car.floor] && prob(m, V.car.floor) >= 0.05;
    out.push({ label: 'wait', kind: 'wait', f: -1, value: here ? -50 : 0.5 });
    return out;
  }
  function optionsCalm(V, m) {
    if (V.rider) return [{ label: 'deliver:' + V.rider.dest, kind: 'deliver', f: V.rider.dest, value: 1, calm: 100 }];
    if (V.served >= 6) return [{ label: 'lobby:0', kind: 'lobby', f: 0, value: 1, calm: 100 }];
    const o = V.lit.map((f) => ({ label: 'pickup:' + f, kind: 'pickup', f, value: 1, calm: V.t - m.L[f].since }));
    return o.length ? o : [{ label: 'wait', kind: 'wait', f: -1, value: 1, calm: 0 }];
  }

  function validTgt(V, m, tg, careful) {
    if (tg.kind === 'pickup') return !!m.L[tg.f] && (!careful || prob(m, tg.f) < 0.05) && !V.rider;
    if (tg.kind === 'deliver') return !!V.rider && V.rider.dest === tg.f;
    if (tg.kind === 'lobby') return !V.rider && V.served >= 6;
    if (tg.kind === 'inspect') return !!m.L[tg.f];
    if (tg.kind === 'wait') return V.t < tg.until && V.lit.join() === tg.lit && !V.rider === !tg.rider;
    return true;
  }

  // run the chosen target; returns the lever input
  function exec(V, m, ctx) {
    const tg = m.tgt, bot = ctx.bot;
    const finish = () => { m.tgt = null; return rest(m); };
    switch (tg.kind) {
      case 'wait': return rest(m);
      case 'inspect': {
        const a = tg.a;
        if (V.car.floor === a) { const L = m.L[tg.f]; if (!L) return finish(); const p = prob(m, tg.f); if (p >= 0.88 || p < 0.05 || V.t - tg.t0 > 10) return finish(); return rest(m); }
        return steer(V, m, a, false).r;
      }
      case 'dodge': {
        if (V.car.floor === tg.a) return finish();
        return steer(V, m, tg.a, false).r;
      }
      default: {      // pickup, deliver, lobby, goto: drive there and open the gate
        const st = steer(V, m, tg.f, true);
        if (st.tapped && tg.tapped === undefined) tg.tapped = V.t;
        if (tg.tapped !== undefined && V.t - tg.tapped > 0.9 && !m.tapRel) { m.tgt = null; return rest(m); }
        return st.r;
      }
    }
  }

  const STRONG = ['strong', 'noisy', 'greedy', 'safe'];
  function planned(V, m, ctx) {
    track(V, m);
    const bot = ctx.bot;
    if (m.tgt && m.tapRel) return exec(V, m, ctx);      // finish a tap first
    if (m.tgt && STRONG.includes(bot) && !m.tgt.wrong) {
      const lvl = V.car.floor, danger = lvl >= 0 && m.L[lvl] && prob(m, lvl) >= 0.05 && !(m.tgt.kind === 'pickup' && m.tgt.f === lvl);
      if (danger || !validTgt(V, m, m.tgt, true)) m.tgt = null;
    } else if (m.tgt && !validTgt(V, m, m.tgt, false) && bot !== 'random') m.tgt = null;
    if (m.tgt && m.tgt.kind === 'wait' && !validTgt(V, m, m.tgt, false)) m.tgt = null;
    if (!m.tgt) {
      const opts = bot === 'calm' ? optionsCalm(V, m) : optionsStrong(V, m);
      const best = opts.reduce((a, b) => (b.value > a.value ? b : a));
      const pick = GC.decide(ctx, opts);
      const tg = { kind: pick.kind, f: pick.f, t0: V.t, wrong: STRONG.includes(bot) && pick !== best && bot === 'noisy' };
      if (tg.kind === 'inspect' || tg.kind === 'dodge') tg.a = approach(V, m, tg.f);
      if (tg.kind === 'wait') { tg.until = V.t + 5; tg.lit = V.lit.join(); tg.rider = !!V.rider; }
      m.tgt = tg;
    }
    return exec(V, m, ctx);
  }

  // ---------- the one-trick bots ----------
  function trick(V, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (!m.L) track(V, m); else track(V, m);
    if (bot === 'alwaysWait') return rest(m);
    if (bot === 'sameRhythm') {      // 2 s up, tap, 2 s down, tap: whatever happens
      const k = (m.n = (m.n === undefined ? 0 : m.n + 1)) % 300;
      if (k === 0) ctx.rec.move('drag-up'); if (k === 150) ctx.rec.move('drag-down');
      if (k === 121 || k === 271) ctx.rec.move('tap');
      if (k === 0 || k === 150) return { down: true, x: 180, y: 400 };
      if (k < 120) return { down: true, x: 180, y: 334 };
      if (k > 150 && k < 270) return { down: true, x: 180, y: 466 };
      if (k === 121 || k === 271) return { down: true, x: 180, y: 400 };
      return { down: false, x: 180, y: 400 };
    }
    if (m.tapRel) { const st = steer(V, m, -1, false); return st.r; }
    if (!m.tg || (m.tg.kind === 'pickup' && (!V.lit.includes(m.tg.f) || V.rider)) || (m.tg.kind === 'deliver' && !V.rider)) {
      m.tg = null;
      let f = null, kind = 'pickup';
      if (V.rider) { f = V.rider.dest; kind = 'deliver'; }
      else if (V.served >= 6) { f = 0; kind = 'lobby'; }
      else if (V.lit.length) {
        if (bot === 'atOnce') f = V.lit.reduce((a, b) => (Math.abs(fy(a) - V.car.y) <= Math.abs(fy(b) - V.car.y) ? a : b));
        else f = Math.max(...V.lit);      // sameSide
      } else if (bot === 'sameSide') { f = FLOORS; kind = 'goto'; }
      if (f === null) return rest(m);
      m.tg = { f, kind, t0: V.t }; ctx.rec.move(kind + ':' + (bot === 'sameSide' ? 'up' : f));
    }
    const tg = m.tg, st = steer(V, m, tg.f, true);
    if (st.tapped && tg.tapped === undefined) tg.tapped = V.t;
    if (tg.tapped !== undefined && V.t - tg.tapped > 0.9 && !m.tapRel) m.tg = null;
    return st.r;
  }

  window.GC_ADAPTER = {
    name: 'floor-thirteen', maxFrames: 60 * 200,
    reset(seed) {
      S.setInput({ down: false, x: 180, y: 400 });      // let go of the lever left from the last round
      S.api.reset(seed);
      let i = 0; while ((sc().state !== 'playing' || sc().t > 0.05) && i++ < 30) S.step(1);
    },
    view,
    input(V, ctx) {
      if (V.state !== 'playing') return { down: false };
      const bot = ctx.bot;
      if (['sameSide', 'sameRhythm', 'atOnce', 'alwaysWait'].includes(bot)) return trick(V, ctx);
      return planned(V, ctx.mem, ctx);
    },
    status() { const s = sc(); return { over: s.state !== 'playing', won: s.state === 'won' }; },
    score() { return S.api.status().score; },
    step() { return sc().served; },
    extra() { const s = sc(); return { served: s.served, walked: s.walked, why: s.why || '', t: +s.t.toFixed(1) }; },
  };
})();
