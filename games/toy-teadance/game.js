// VERSION 2: the choice carries the score: only equals, or a pair with six gems or more between them, dance well; any other stumbles (points and mood lost, a long hold on a floor place).
// Tea Dance (toy, cycle 3): pair partners at the village tea dance; every good pair leaves the floor.
// Plain Canvas 2D on shared/hd.js (360 x 640, one pixel size, ramps, no dithering, no blend modes). The rules are fixed-step and run without drawing (?mode=bot).
// Risk designed against first: no single pairing policy may win. "Pair the best" and "split the best" trade off through the floor (3 slots, long dances for great pairs,
// short for weak ones), the waiting dancers' patience (storm-outs cost points and the hall's mood), surges and lulls in who arrives, and a caller who changes which
// pairings are legal on his own clock (tango: tall + short; conga: a line of five; the late widower: only someone who has danced).
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, W = 360, H = 640, DT = 1 / 60, DTMS = 1000 / 60, TAU = Math.PI * 2;
  const TOP = 66, BOT = 600, WALLB = 186;       // the playfield is the hall between y 66 and y 600; everything in it is clipped to those rows
  const QP = new URLSearchParams(window.location.search), P = (k, d) => (QP.has(k) ? +QP.get(k) : d);       // numbers the tuning runs can override from the address (dev only)
  const GOAL = P('goal', 140), ROUND = 80, PATMAX = 25;
  const ARR = [P('a0', 2), P('a1', 1.3), P('a2', 1.36), P('a3', 1)], PAT0 = P('pat0', 24), PAT1 = P('pat1', 12), WDUR0 = P('wd0', 3.2), WDUR1 = P('wd1', 0.45), TDUR0 = P('td0', 3.6), TDUR1 = P('td1', 0.3);
  const STORM_M0 = P('sm0', 7), STORM_M1 = P('sm1', 2.2), DECAY = P('decay', 1.2), BUSY = P('busy', 1), AWAY = P('away', 4), STORM_S = P('ss', 2), CONT = P('cont', 1.5), AMP = P('amp', 0.45), BURSTP = P('burstp', 0.1), TBONUS = P('tb', 4), CBONUS = P('cb', 8), BRILL = P('brill', 3), LIFTB = P('liftb', 2), MOOD0 = P('mood0', 70), RETURN_AT = P('ret', 3), SLOTN = P('slots', 3);
  const NEED = P('need', 6), CLASH_M = P('cm', 24), CLASH_D = P('cd', 6), CLASH_S = P('cs', 20);      // a careless pair: the mood and points it costs, and how long it holds a floor place
  const PAY = P('pm', 1.6), CPAY = P('cpm', 1), INIT = P('init', 7);      // what a good pair and a full conga line pay (times the dancers' gems), and how many wait at the start
  const DOOR = { x: 50, y: 192 };
  const SLOTX = 180, SLOTY = [272, 412, 552];
  const SPOTS = []; [240, 315, 390, 465, 540].forEach((y) => { SPOTS.push({ x: 46, y, side: 1 }); SPOTS.push({ x: 314, y, side: -1 }); });
  const KF = 1.5;       // the figures' scale
  const DANCES = { waltz: { name: 'WALTZ', rule: 'SIX GEMS, OR EQUAL' }, tango: { name: 'TANGO', rule: 'TALL WITH SHORT' }, conga: { name: 'CONGA', rule: 'A LINE OF FIVE' } };

  // ---------- sounds (every one has energy above 400 Hz, so a phone speaker plays it) ----------
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  S.defineSfx('pick', [sq(660, 880, 0, 0.05, 0.07, 'triangle')]);
  S.defineSfx('pair', [sq(784, 784, 0, 0.07, 0.09, 'triangle'), sq(988, 988, 0.07, 0.07, 0.09, 'triangle'), sq(1319, 1319, 0.14, 0.14, 0.09, 'triangle')]);
  S.defineSfx('spin', [523, 659, 784, 1047, 1319, 1568].map((f, i) => sq(f, f, i * 0.06, 0.1, 0.08, 'triangle')).concat([{ type: 'noise', at: 0.1, dur: 0.6, vol: 0.08, bp: 3000, q: 0.6, att: 0.1 }]));
  S.defineSfx('nope', [sq(300, 220, 0, 0.1, 0.1, 'sawtooth'), sq(260, 180, 0.1, 0.12, 0.1, 'sawtooth')]);
  S.defineSfx('storm', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.22, bp: 900, q: 0.8 }, sq(440, 180, 0, 0.25, 0.1, 'sawtooth')]);
  S.defineSfx('call', [sq(523, 523, 0, 0.1, 0.1), sq(784, 784, 0.12, 0.1, 0.1), sq(1047, 1047, 0.24, 0.22, 0.1)]);
  S.defineSfx('warn', [sq(988, 988, 0, 0.06, 0.07), sq(988, 988, 0.12, 0.06, 0.07)]);
  S.defineSfx('conga', [sq(698, 698, 0, 0.06, 0.08, 'triangle'), sq(880, 880, 0.07, 0.08, 0.08, 'triangle')]);
  S.defineSfx('bell', [sq(1319, 1319, 0, 0.3, 0.08, 'triangle'), sq(1976, 1976, 0, 0.3, 0.04, 'triangle')]);
  S.defineSfx('cheer2', [{ type: 'noise', at: 0, dur: 0.7, vol: 0.1, bp: 3000, q: 0.6, att: 0.1 }, sq(1047, 1568, 0, 0.3, 0.05)]);
  S.defineSfx('fin', [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.09, 0.14, 0.1)));
  S.defineSfx('out', [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)]);

  // ---------- the people: the studio's cast, with a height each (tall and short are what the tango asks for) ----------
  const LOOKS = [0, 1, 2, 4, 5, 6, 7];
  const WIDOWER_LOOK = 3;
  function castFor(look, tall, widower) {
    const c = Object.assign({}, HD.CAST[look], { bag: widower ? 'cane' : null });
    c.bh = widower ? 1.18 : (tall ? 1.22 : 0.8);
    return c;
  }
  const CALLER = Object.assign({}, HD.CAST[0], { bag: null, bh: 1.05, coat: ['wine', 3], hat: 'top', hc: ['ink', 1], acc: 'gold' });
  const SKILL_W = [0.22, 0.26, 0.24, 0.18, 0.10];

  // ---------- state ----------
  let G = null;
  const rint = (r, n) => Math.floor(r() * n);
  function newState(seed) {
    seed = (seed >>> 0) || 1;
    const rA = S.rng(seed * 2654435 + 11), rC = S.rng(seed * 40503 + 7), rF = S.rng(seed * 977 + 3);
    G = {
      seed, rA, rC, rF, t: 0, state: S.fixed ? 'play' : 'title', won: false, why: '', score: 0, mood: MOOD0, step: 0,
      dancers: [], pairs: [], line: null, spots: Array(SPOTS.length).fill(null), slots: Array(SLOTN).fill(null), nid: 1,
      arriveT: 0.6, burst: 0, phase: rA() * TAU, dance: 'waltz', nextDance: 'waltz', callT: 0, callDur: 9 + rC() * 4, callAge: 0, warned: false,
      tangoAt: 9, congaAt: P('cga', 26) + rC() * 5, widowerAt: P('wid', 32) + rC() * 8, widowerIn: false,
      floats: [], parts: [], spot: null, dimT: 0, selected: null, held: null, px: 0, py: 0, moved: 0, msg: '', msgT: 0, endT: 0, flashT: 0, callFlash: 0,
      stats: { stumbles: 0, pairs: 0, storms: 0, lifts: 0, congas: 0, away: 0, widower: 0 },
    };
    G.nextDance = planNext();
    // the hall opens with a few guests already waiting, some already a while
    for (let i = 0; i < INIT; i++) { const d = makeDancer(false); if (d) { seat(d, true); d.pat = d.patMax * (0.55 + rA() * 0.45); } }
    return G;
  }
  function makeDancer(widower) {
    const r = G.rA; let u = r(), skill = 1;
    for (let i = 0; i < 5; i++) { u -= SKILL_W[i]; if (u <= 0) { skill = i + 1; break; } skill = 5; }
    const tall = r() < 0.5, look = LOOKS[rint(r, LOOKS.length)], patMax = widower ? 40 : PAT0 + r() * PAT1;
    if (widower) { skill = 4; }
    const d = { id: G.nid++, skill, tall: widower ? true : tall, widower: !!widower, cast: castFor(widower ? WIDOWER_LOOK : look, tall, widower), st: 'enter', x: DOOR.x, y: DOOR.y, tx: 0, ty: 0, side: 1, walk: 0,
      pat: patMax, patMax, danced: false, returned: false, spot: -1, pair: null, shake: 0, held: false };
    d.fid = 1 + (d.id % 200);
    return d;
  }
  function freeSpots() { const a = []; for (let i = 0; i < G.spots.length; i++) if (G.spots[i] === null) a.push(i); return a; }
  function seat(d, instant) {       // give a new arrival a spot; false if the hall is full
    const f = freeSpots(); if (!f.length) return false;
    const i = f[rint(G.rA, f.length)]; G.spots[i] = d.id; d.spot = i; G.dancers.push(d);
    if (instant) { d.x = SPOTS[i].x; d.y = SPOTS[i].y; d.side = SPOTS[i].side; d.st = 'wait'; }
    return true;
  }
  function planNext() {      // the caller's next call, chosen when a call begins (so the warning can show it)
    const r = G.rC, cur = G.dance, end = G.t + G.callDur;
    if (G.step < 1) return end >= G.tangoAt ? 'tango' : 'waltz';
    if (G.step < 2 && end >= G.congaAt) return 'conga';
    const opts = G.step >= 2 ? [['waltz', 0.36], ['tango', 0.32], ['conga', 0.32]] : [['waltz', 0.55], ['tango', 0.45]];
    const f = opts.filter((o) => o[0] !== cur); let u = r() * f.reduce((s, o) => s + o[1], 0);
    for (const o of f) { u -= o[1]; if (u <= 0) return o[0]; }
    return f[f.length - 1][0];
  }
  function startCall(dance) {
    if (G.dance === 'conga' && dance !== 'conga' && G.line && !G.line.complete) breakLine();
    G.dance = dance; G.callT = 0; G.callAge = 0; G.warned = false; G.callFlash = 1.0;
    if (dance === 'tango' && G.step < 1) G.step = 1;
    if (dance === 'conga' && G.step < 2) G.step = 2;
    G.callDur = (dance === 'waltz' ? 9 : 8) + G.rC() * 4.5;
    G.nextDance = planNext();
    S.sfx('call');
  }

  // ---------- helpers ----------
  const slotFree = () => G.slots.findIndex((s) => s === null);
  function lineSlots() { if (G.slots[0] === null && G.slots[1] === null) return [0, 1]; if (G.slots[1] === null && G.slots[2] === null) return [1, 2]; return null; }
  function say(txt, ramp, x, y) { G.floats.push({ txt, x: Math.max(40, Math.min(320, x)), y: Math.max(TOP + 12, Math.min(BOT - 10, y)), t: 0, r: ramp || 'gold' }); }
  function addScore(n) { G.score = Math.max(0, G.score + n); }
  function addMood(n) { G.mood = Math.max(0, Math.min(100, G.mood + n)); }
  const matched = (a, b) => a.widower || b.widower || a.skill === b.skill || a.skill + b.skill >= NEED;      // equals, or six gems between them: a strong dancer can carry a weak one
  function pairValue(a, b, dance) {      // what a pair would score, and how long it dances
    const sa = a.skill, sb = b.skill;
    if (a.widower || b.widower) { const o = a.widower ? b : a; return { score: 22 + o.skill, dur: 8, kind: 'widower', brill: true, lift: false }; }
    if (!matched(a, b)) return { score: 0, dur: CLASH_D, kind: 'clash', brill: false, lift: false };
    const brill = sa >= 4 && sb >= 4, lift = Math.min(sa, sb) <= 2 && Math.max(sa, sb) >= 4;
    if (dance === 'tango') return { score: Math.round(PAY * (sa + sb + TBONUS)), dur: TDUR0 + TDUR1 * (sa + sb), kind: 'tango', brill, lift };
    return { score: Math.round(PAY * (sa + sb + (brill ? BRILL : 0) + (lift ? LIFTB : 0))), dur: WDUR0 + WDUR1 * (sa + sb), kind: 'waltz', brill, lift };
  }
  function illegalPair(a, b) {
    if (slotFree() < 0) return 'FLOOR FULL';
    if (G.dance === 'tango' && a.tall === b.tall) return 'TANGO: TALL WITH SHORT';
    if ((a.widower && !b.danced) || (b.widower && !a.danced)) return 'HE WANTS SOMEONE WHO HAS DANCED';
    return '';
  }
  function moveTo(d, tx, ty, sp, dt) {
    const dx = tx - d.x, dy = ty - d.y, l = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) d.side = dx > 0 ? 1 : -1;
    if (l <= sp * dt + 0.01) { d.x = tx; d.y = ty; return true; }
    d.x += dx / l * sp * dt; d.y += dy / l * sp * dt; d.walk += sp * dt / 22; return false;
  }
  function spotPos(d) { return SPOTS[d.spot]; }
  function removeDancer(d) { if (d.spot >= 0 && G.spots[d.spot] === d.id) G.spots[d.spot] = null; d.gone = true; if (G.selected === d) G.selected = null; if (G.held === d) { G.held = null; d.held = false; } }

  // ---------- the player's moves ----------
  function attempt(a, b) {
    if (!a || !b || a === b) return;
    if (G.dance === 'conga') return congaDrop(a, b);
    const why = illegalPair(a, b);
    if (why) return reject(a, b, why);
    makePair(a, b);
  }
  function reject(a, b, why) {
    S.sfx('nope'); a.shake = 0.35; b.shake = 0.35; a.pat = Math.max(1, a.pat - 1.2); b.pat = Math.max(1, b.pat - 1.2);
    G.msg = why; G.msgT = 2.2; say(why === 'FLOOR FULL' ? 'FLOOR FULL!' : 'NOT THAT PAIR', 'red', (a.x + b.x) / 2, Math.min(a.y, b.y) - 70);
  }
  function makePair(a, b) {
    const i = slotFree(), v = pairValue(a, b, G.dance);
    const p = { a, b, slot: i, t: 0, ph: G.rF() * TAU, arr: false, score: v.score, dur: v.dur, kind: v.kind, brill: v.brill, lift: v.lift };
    G.slots[i] = p; G.pairs.push(p);
    [a, b].forEach((d) => { if (d.spot >= 0 && G.spots[d.spot] === d.id) G.spots[d.spot] = null; d.spot = -1; d.st = 'go'; d.pair = p; d.held = false; });
    if (G.selected === a || G.selected === b) G.selected = null;
    S.sfx('pair');
  }
  function congaDrop(a, b) {
    if (a.widower || b.widower) return reject(a, b, 'HE WILL NOT CONGA');
    const L = G.line;
    if (!L) {
      if (b.st !== 'wait') return;
      const sl = lineSlots(); if (!sl) return reject(a, b, 'FLOOR FULL');
      G.line = { members: [b, a], slots: sl, complete: false, t: 0, dur: 4.6 }; sl.forEach((k) => { G.slots[k] = G.line; });
      a.st = 'conga'; b.st = 'conga'; a.held = false; b.held = false; G.selected = null; S.sfx('conga'); return;
    }
    if (L.complete || L.members.length >= 5) return reject(a, b, 'THE LINE IS FULL');
    if (b.st !== 'conga') return reject(a, b, 'JOIN THE LINE');
    a.st = 'conga'; a.held = false; L.members.push(a); G.selected = null; S.sfx('conga', 1 + 0.12 * L.members.length);
    if (L.members.length >= 5) { L.complete = true; L.t = 0; S.sfx('spin'); say('FIVE!', 'gold', SLOTX, (SLOTY[L.slots[0]] + SLOTY[L.slots[1]]) / 2 - 90); }
  }
  function breakLine() {
    const L = G.line; if (!L) return;
    L.members.forEach((d) => { d.st = 'return'; d.pat = Math.max(2, d.pat - 4); });
    L.slots.forEach((k) => { G.slots[k] = null; }); G.line = null; addMood(-8); S.sfx('nope'); say('LINE BROKEN!', 'red', SLOTX, SLOTY[1]);
  }

  // ---------- the hall ----------
  function stormOut(d) {
    const widower = d.widower, cost = widower ? 25 : STORM_S + d.skill;
    addScore(-cost); addMood(-(widower ? 35 : STORM_M0 + STORM_M1 * d.skill)); G.stats.storms++;
    G.dancers.forEach((o) => { if ((o.st === 'wait' || o.st === 'conga') && o !== d) o.pat = Math.max(0.5, o.pat - CONT); });
    say('-' + cost, 'red', d.x, d.y - 66); G.flashT = 0.25; S.sfx('storm');
    if (G.line && G.line.members.includes(d)) { G.line.members.splice(G.line.members.indexOf(d), 1); if (G.line.members.length < 2) breakLine(); }
    if (d.spot >= 0 && G.spots[d.spot] === d.id) G.spots[d.spot] = null;
    d.spot = -1; d.st = 'storm'; if (G.selected === d) G.selected = null; if (G.held === d) { G.held = null; d.held = false; }
  }
  function afterDance(d) {      // the good dancers come back once for another turn; the rest go home
    if (d.skill >= RETURN_AT && !d.returned && !d.widower) {
      const f = freeSpots();
      if (f.length) { const i = f[rint(G.rF, f.length)]; G.spots[i] = d.id; d.spot = i; d.st = 'return'; d.danced = true; d.returned = true; d.patMax = 16 + G.rF() * 8; d.pat = d.patMax * 0.9; d.pair = null; return; }
    }
    d.st = 'leave'; d.pair = null; d.danced = true;
  }
  function finishPair(p) {
    G.slots[p.slot] = null; G.pairs.splice(G.pairs.indexOf(p), 1);
    if (p.kind === 'clash') { afterStumble(p.a); afterStumble(p.b); return; }
    addScore(p.score); G.stats.pairs++;
    const sum = p.a.skill + p.b.skill, big = p.brill || p.lift || p.kind === 'widower';
    addMood(1 + sum * 0.6 + (big ? 5 : 0) + (p.kind === 'widower' ? 20 : 0));
    G.dancers.forEach((o) => { if (o.st === 'wait') o.pat = Math.min(o.patMax, o.pat + (big ? 2.5 : 0.5)); });
    if (p.lift) G.stats.lifts++; if (p.kind === 'widower') G.stats.widower++;
    say('+' + p.score, p.kind === 'widower' ? 'gold' : big ? 'gold' : 'cream', SLOTX, SLOTY[p.slot] - 66);
    confetti(SLOTX, SLOTY[p.slot] - 30, big ? 26 : 12);
    S.sfx(big ? 'spin' : 'bell');
    afterDance(p.a); afterDance(p.b);
  }
  function afterStumble(d) { d.st = 'leave'; d.pair = null; d.danced = true; }      // they go home after it: no second turn
  function finishLine(L) {
    let sum = 0; L.members.forEach((d) => { sum += d.skill; });
    G.slots[L.slots[0]] = null; G.slots[L.slots[1]] = null; G.line = null;
    const pts = Math.round(CPAY * (sum + CBONUS)); addScore(pts); G.stats.congas++; addMood(12);
    G.dancers.forEach((o) => { if (o.st === 'wait') o.pat = Math.min(o.patMax, o.pat + 2); });
    const my = (SLOTY[L.slots[0]] + SLOTY[L.slots[1]]) / 2;
    say('+' + pts, 'gold', SLOTX, my - 100); confetti(SLOTX, my, 34); S.sfx('cheer2');
    L.members.forEach((d) => afterDance(d));
  }
  function confetti(x, y, n) {
    const cols = ['sp1', 'sp2', 'sp3', 'sp4', 'sp5', 'gold'];
    for (let i = 0; i < n; i++) { const a = G.rF() * TAU, v = 40 + G.rF() * 90; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, life: 0.8 + G.rF() * 0.7, r: cols[i % 6] }); }
  }

  // ---------- one fixed step of the rules ----------
  function stepRules(dt) {
    G.t += dt; G.callT += dt; G.callAge += dt;
    if (G.msgT > 0) G.msgT -= dt; if (G.flashT > 0) G.flashT -= dt; if (G.callFlash > 0) G.callFlash -= dt; if (G.dimT > 0) G.dimT -= dt;
    // the caller
    if (!G.warned && G.callDur - G.callT <= 3 && G.nextDance !== G.dance) { G.warned = true; S.sfx('warn'); }
    if (G.callT >= G.callDur) startCall(G.nextDance);
    // arrivals: surges and lulls, a coach party now and then
    if (!G.widowerIn && G.t >= G.widowerAt) {
      G.widowerIn = true; if (G.step < 3) G.step = 3;
      const w = makeDancer(true); if (!seat(w, false)) { /* a full hall turns even him away */ w.gone = true; }
      else { say('A WIDOWER ARRIVES', 'gold', 180, 215); S.sfx('bell'); }
    }
    G.arriveT -= dt;
    if (G.arriveT <= 0) {
      const d = makeDancer(false);
      if (G.rA() < BURSTP && G.burst <= 0) G.burst = 2 + rint(G.rA, 3);
      const base = ARR[G.step] * (1 + AMP * Math.sin(G.t * 0.4 + G.phase)) * (0.55 + G.rA() * 0.9);
      G.arriveT = G.burst > 0 ? 0.5 + G.rA() * 0.4 : base; if (G.burst > 0) G.burst--;
      if (!seat(d, false)) { addMood(-AWAY); G.stats.away++; say('HALL FULL!', 'red', DOOR.x + 40, DOOR.y + 20); S.sfx('nope'); }
    }
    // the dancers
    for (const d of G.dancers) {
      if (d.shake > 0) d.shake -= dt;
      if (d.st === 'enter') { const sp = SPOTS[d.spot]; if (moveTo(d, sp.x, sp.y, 90, dt)) { d.st = 'wait'; d.side = sp.side; } }
      else if (d.st === 'return') { const sp = SPOTS[d.spot]; if (moveTo(d, sp.x, sp.y, 90, dt)) { d.st = 'wait'; d.side = sp.side; } }
      else if (d.st === 'wait') { d.pat -= dt; if (d.pat <= 0) stormOut(d); }
      else if (d.st === 'conga') { if (!(G.line && G.line.complete)) { d.pat -= dt; if (d.pat <= 0) stormOut(d); } }
      else if (d.st === 'leave') { if (moveTo(d, DOOR.x, DOOR.y, 90, dt)) d.gone = true; }
      else if (d.st === 'storm') { if (moveTo(d, DOOR.x, DOOR.y, 150, dt)) d.gone = true; }
    }
    // pairs on the floor
    for (const p of G.pairs.slice()) {
      const sy = SLOTY[p.slot];
      if (!p.arr) {
        const ra = moveTo(p.a, SLOTX - 13, sy, 150, dt), rb = moveTo(p.b, SLOTX + 13, sy, 150, dt);
        if (ra && rb) { p.arr = true; p.a.st = p.b.st = 'dance';
          if (p.kind === 'clash') { addMood(-CLASH_M); G.stats.stumbles++; addScore(-CLASH_S); p.a.shake = p.b.shake = 0.6; say('THEY STUMBLE!', 'red', SLOTX, sy - 70); S.sfx('nope'); }
          if (p.brill || p.lift || p.kind === 'widower') { G.spot = { x: SLOTX, y: sy - 20, t: 0, life: Math.min(p.dur, 3.4) }; G.dimT = G.spot.life; say(p.kind === 'widower' ? 'THE WIDOWER DANCES!' : 'ALL EYES ON THEM!', 'gold', SLOTX, sy - 90); S.sfx('spin'); } }
      } else {
        p.t += dt; p.ph += dt * 2.4;
        const c = Math.cos(p.ph), s = Math.sin(p.ph);
        p.a.x = SLOTX + c * 13; p.a.y = sy + s * 4; p.b.x = SLOTX - c * 13; p.b.y = sy - s * 4;
        p.a.side = p.b.x > p.a.x ? 1 : -1; p.b.side = -p.a.side; p.a.walk += dt * 4; p.b.walk += dt * 4;
        if (p.t >= p.dur) finishPair(p);
      }
    }
    // the conga line
    const L = G.line;
    if (L) {
      L.t += dt;
      const my = (SLOTY[L.slots[0]] + SLOTY[L.slots[1]]) / 2;
      L.members.forEach((d, k) => {
        const tx = SLOTX + Math.sin(k * 1.1 + L.t * 3) * 14, ty = my - 100 + k * 50;
        const arrived = moveTo(d, tx, ty, 170, dt); if (arrived) { d.walk += dt * 3.5; }
      });
      if (L.complete && L.t >= L.dur) finishLine(L);
    }
    G.dancers = G.dancers.filter((d) => !d.gone);
    // the hall's mood: it drains, a busy floor refills it
    let busy = G.pairs.filter((p) => p.arr && p.kind !== 'clash').length; if (G.line && G.line.complete) busy += 2;
    addMood((busy * BUSY - DECAY) * dt);
    if (G.spot) { G.spot.t += dt; if (G.spot.t >= G.spot.life) G.spot = null; }
    // the end
    if (G.mood <= 0) endGame(false, 'THE HALL EMPTIED');
    else if (G.score >= GOAL) endGame(true, 'THE HALL APPLAUDS');
    else if (G.t >= ROUND) endGame(false, 'THE BAND PACKED UP');
  }
  function endGame(won, why) {
    G.state = 'end'; G.won = won; G.why = why; G.endT = 0; G.held = null; G.dancers.forEach((d) => { d.held = false; });
    S.sfx(won ? 'fin' : 'out'); if (won) { confetti(180, 200, 40); confetti(100, 260, 20); confetti(260, 260, 20); }
  }

  // ---------- input ----------
  function bodyDist(d, x, y) {      // distance from a point to a dancer's body, or 1e9 when outside it
    const h = d.tall ? 60 : 48, dx = Math.abs(x - d.x), dy = y - d.y;
    if (dx > 24 || dy < -h || dy > 10) return 1e9;
    return dx + Math.abs(dy + 24) * 0.5;
  }
  function hitDancer(x, y, wantConga, skip) {
    let best = null, bd = 1e9;
    for (const d of G.dancers) { if (d === skip || d.held) continue; if (!(d.st === 'wait' || (wantConga && d.st === 'conga'))) continue; const v = bodyDist(d, x, y); if (v < bd) { bd = v; best = d; } }
    return best;
  }
  function onPress(x, y) {
    if (G.state === 'title') { G.state = 'play'; S.sfx('call'); return; }
    if (G.state === 'end') { if (G.endT > 0.8) { S.seed = (S.seed || 1) + 1; newState(S.seed); G.state = 'play'; } return; }
    const d = hitDancer(x, y, false);
    if (!d) { G.selected = null; return; }
    if (G.selected && G.selected !== d && G.selected.st === 'wait') { const a = G.selected; G.selected = null; attempt(a, d); return; }
    G.held = d; d.held = true; G.px = x; G.py = y; G.moved = 0; S.sfx('pick');
  }
  function onRelease(x, y) {
    const d = G.held; if (!d) return; G.held = null; d.held = false;
    const t = hitDancer(x, y, G.dance === 'conga', d);
    if (t && d.st === 'wait') { attempt(d, t); return; }
    if (G.moved < 12 && d.st === 'wait') G.selected = d;
  }
  function handleInput() {
    const I = S.input; I.update();
    const x = I.x, y = I.y;
    if (I.pressed) {
      onPress(x, y);
      if (!I.down && G.held) onRelease(x, y);      // a quick tap: pressed and let go between two frames
    }
    if (G.held) { G.moved += Math.hypot(x - G.px, y - G.py); G.px = x; G.py = y; if (I.released) onRelease(x, y); }
  }

  function tick() {
    if (G.state === 'title') { handleInput(); G.t0 = (G.t0 || 0) + DT; return; }
    handleInput();
    if (G.state === 'play') stepRules(DT);
    else { G.endT += DT; }
    for (const f of G.floats) { f.t += DT; f.y -= 22 * DT; } G.floats = G.floats.filter((f) => f.t < 1.1);
    for (const p of G.parts) { p.vy += 160 * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.life -= DT; } G.parts = G.parts.filter((p) => p.life > 0);
    G.anim = (G.anim || 0) + DT;
  }

  // ---------- what a player can see (for the test players) ----------
  function visible(d) { return { id: d.id, x: d.x, y: d.y, skill: d.skill, tall: d.tall, pat: Math.max(0, d.pat / d.patMax), danced: d.danced, widower: d.widower }; }
  function observe() {
    const L = G.line;
    return {
      t: G.t, step: G.step, dance: G.dance, next: G.callDur - G.callT <= 3 ? G.nextDance : null, callAge: G.callAge, mood: G.mood, score: G.score, goal: GOAL, timeLeft: ROUND - G.t,
      freeSlot: slotFree() >= 0, freeLine: !!lineSlots(), held: G.held ? G.held.id : null,
      waiting: G.dancers.filter((d) => d.st === 'wait' && !d.held).map(visible),
      line: L ? { n: L.members.length, done: L.complete, members: L.members.map(visible) } : null,
      widower: G.dancers.some((d) => d.widower && d.st === 'wait'),
    };
  }

  // ---------- test players: the intended one, and four fixed ones (the risk: no single policy may win) ----------
  function legalO(o, a, b) {
    if (a.id === b.id) return false;
    if (o.dance === 'tango' && a.tall === b.tall) return false;
    if ((a.widower && !b.danced) || (b.widower && !a.danced)) return false;
    return true;
  }
  let CD = 48;
  function driver(pick) {
    let q = [], cd = 0, last = 1e9;
    return (o) => {
      if (o.t < last) { q = []; cd = 0; } last = o.t;
      if (q.length) return q.shift();
      if (cd > 0) { cd--; return { down: false }; }
      const m = pick(o); if (!m) return { down: false };
      const ay = m.a.y - 24, by = m.b.y - 24;
      q = [{ down: true, x: m.a.x, y: ay }, { down: true, x: (m.a.x + m.b.x) / 2, y: (ay + by) / 2 }, { down: true, x: m.b.x, y: by }, { down: false, x: m.b.x, y: by }];
      cd = CD; return q.shift();
    };
  }
  function congaPick(o, mode) {
    const w = o.waiting.filter((d) => !d.widower); if (!w.length) return null;
    const rank = (d) => (mode === 'greedy' ? -d.skill : mode === 'split' ? d.skill : d.pat);
    w.sort((a, b) => rank(a) - rank(b));
    if (o.line) { if (o.line.done || o.line.n >= 5) return null; return { a: w[0], b: o.line.members[0] }; }
    if (!o.freeLine || w.length < 4 || o.callAge > 4.5 || w.length < 2) return null;
    return { a: w[0], b: w[1] };
  }
  function pickBy(mode) {
    return (o) => {
      if (o.dance === 'conga') return congaPick(o, mode);
      if (!o.freeSlot || o.waiting.length < 2) return null;
      const w = o.waiting.slice(); let best = null, bv = -1e9;
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
        const a = w[i], b = w[j]; if (!legalO(o, a, b) || (mode === 'intended' && !matched(a, b))) continue;      // the intended player holds rather than make them stumble
        let v;
        if (mode === 'greedy') v = (a.skill + b.skill) * 10 + (a.widower || b.widower ? 100 : 0);
        else if (mode === 'split') v = -Math.abs(Math.max(a.skill, b.skill) - 5) * 3 + (5 - Math.min(a.skill, b.skill)) * 3 + Math.abs(a.skill - b.skill) * 2;
        else if (mode === 'urgent') v = -(Math.min(a.pat, b.pat)) * 100 - Math.max(a.pat, b.pat) * 10 + (a.skill + b.skill) * 0.1;
        else { // intended: what the pair scores, the storm-outs it avoids, and what its dance costs the floor when the hall is crowded
          const pv = pairValue(a, b, o.dance); v = pv.score;
          [a, b].forEach((d) => { const secs = d.pat * PATMAX, loss = STORM_S + d.skill + 0.4 * (STORM_M0 + STORM_M1 * d.skill); if (secs < 7) v += loss; else if (secs < 12) v += loss * 0.4; });
          if (a.widower || b.widower) v += 30; else if (o.widower && (a.danced || b.danced)) v -= 8;
          v = v / Math.pow(pv.dur, o.waiting.length >= 4 ? 1 : 0.4);      // when the floor is the bottleneck, what a pair earns for each second it holds a place
        }
        if (v > bv) { bv = v; best = { a, b }; }
      }
      return best;
    };
  }

  // ---------- the picture ----------
  let NB = null, BG = null, ctx = null, cv = null, octx = null, img = null, o32 = null, K = 3;
  const gem = (b, x, y, on) => { b.rect(x + 2, y, 1, 1, on ? 'gold' : 'ink', on ? 5 : 2, 0, 1); b.rect(x + 1, y + 1, 3, 1, on ? 'gold' : 'ink', on ? 4 : 2, 0, 1); b.rect(x, y + 2, 5, 1, on ? 'gold' : 'ink', on ? 4 : 2, 0, 1); b.rect(x + 1, y + 3, 3, 1, on ? 'gold' : 'ink', on ? 3 : 1, 0, 1); b.rect(x + 2, y + 4, 1, 1, on ? 'gold' : 'ink', on ? 2 : 1, 0, 1); };
  const T = (b, str, x, y, ramp, k, align, sh) => HD.btext(b, str, x, y, ramp, sh === undefined ? 5 : sh, align || 'c', k || 1);
  function ellRing(b, cx, cy, rx, ry, ramp, sh, n) { n = n || Math.round(rx * 3); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.put(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, ramp, sh, 0, 1); } }

  function paintBG(b) {
    // the HUD's backing
    b.rect(0, 0, W, TOP, 'ink', (px, py) => (py < TOP - 4 ? 1 : 2));
    b.rect(0, TOP - 4, W, 1, 'gold', 2, 0, 1); b.rect(0, TOP - 3, W, 3, 'ink', 0);
    [[8, 6, 112], [126, 6, 108], [240, 6, 112]].forEach(([x, y, w]) => { b.rect(x, y, w, 54, 'ink', 2); b.rect(x, y, w, 1, 'gold', 2, 0, 1); b.rect(x, y + 53, w, 1, 'gold', 1, 0, 1); b.rect(x + 1, y + 1, w - 2, 52, 'ink', 1); });
    // the wall: wide stripes of rose paper, a panelled dado, a rail
    b.rect(0, TOP, W, WALLB - TOP, 'rose', (px) => (((px / 16) | 0) & 1 ? 2 : 3));
    b.rect(0, TOP, W, 2, 'wood', 1);
    b.rect(0, 150, W, WALLB - 150, 'wood', (px, py) => (py < 153 ? 4 : ((px % 60) < 2 || (px % 60) > 57 || py > WALLB - 4 ? 1 : 3)));
    b.rect(0, 148, W, 3, 'gold', 3, 0, 1);
    // windows with a dusk sky
    [[96, 40], [224, 40], [292, 40]].forEach(([x, w]) => {
      b.rect(x - 3, 106, w + 6, 46, 'cream', 3); b.ell(x + w / 2, 108, w / 2 + 3, 12, 'cream', 3);
      b.rect(x, 112, w, 38, 'moonsky', (px, py) => (py < 124 ? 1 : py < 134 ? 2 : py < 144 ? 3 : 4)); b.ell(x + w / 2, 112, w / 2, 9, 'moonsky', 1);
      b.rect(x + w / 2 - 1, 100, 2, 50, 'cream', 4); b.rect(x, 130, w, 2, 'cream', 4); b.rect(x - 4, 150, w + 8, 3, 'cream', 4);
    });
    // bunting
    for (let i = 0; i <= 56; i++) { const u = i / 56, x = 4 + u * 352, y = 82 + Math.sin(u * Math.PI) * 14; b.put(x, y, 'rope', 3, 0, 1); b.put(x + 1, y, 'rope', 3, 0, 1); }
    const bc = ['sp1', 'sp2', 'sp3', 'sp4', 'sp5']; for (let i = 0; i < 20; i++) { const u = (i + 0.5) / 20, x = 4 + u * 352, y = 82 + Math.sin(u * Math.PI) * 14; b.poly([[x - 7, y], [x + 7, y], [x, y + 13]], bc[i % 5], (px, py) => (py > y + 9 ? 3 : 4)); }
    // the door the dancers come in by and go home by
    b.rect(24, 112, 52, 74, 'wood', 1); b.ell(50, 114, 26, 14, 'wood', 1);
    b.rect(28, 116, 44, 70, 'wood', (px, py) => (px < 48 ? 3 : 2)); b.ell(50, 118, 22, 12, 'wood', 3);
    b.rect(49, 106, 2, 80, 'wood', 1); b.rect(34, 130, 12, 20, 'wood', 4, 0, 0); b.rect(54, 130, 12, 20, 'wood', 3); b.rect(34, 158, 12, 20, 'wood', 4); b.rect(54, 158, 12, 20, 'wood', 3);
    b.rect(44, 150, 3, 3, 'gold', 5, 0, 1); b.rect(53, 150, 3, 3, 'gold', 5, 0, 1);
    b.ell(50, 100, 6, 6, 'gold', 4, 0, 1); b.rect(48, 106, 4, 3, 'gold', 2);
    // the floor: boards with their own seams
    b.rect(0, WALLB, W, BOT - WALLB, 'plank', (px, py) => { const row = ((py - WALLB) / 12) | 0, ry = (py - WALLB) % 12; if (ry === 0) return 1; if (((px + row * 41) % 96) === 0) return 1; return 2 + (row % 3 === 0 ? 1 : 0); });
    b.rect(0, WALLB, W, 3, 'wood', 1);
    // the dance floor's inlay: straw boards in a wine border, a ring at each slot
    b.rect(90, WALLB + 8, 180, BOT - WALLB - 10, 'wine', 2); b.rect(92, WALLB + 10, 176, BOT - WALLB - 14, 'wine', 3); b.rect(94, WALLB + 12, 172, BOT - WALLB - 18, 'wine', 1);
    b.rect(98, WALLB + 16, 164, BOT - WALLB - 26, 'straw', (px, py) => { const col = ((px - 98) / 14) | 0, rx = (px - 98) % 14; if (rx === 0) return 2; if (((py + col * 53) % 140) === 0) return 2; return 3 + (col % 2 === 0 ? 1 : 0); });
    SLOTY.forEach((y) => { ellRing(b, SLOTX, y + 2, 46, 14, 'wine', 3, 150); ellRing(b, SLOTX, y + 2, 44, 13, 'gold', 2, 140); });
    // a mat to stand on at every waiting place
    SPOTS.forEach((s) => { b.ell(s.x, s.y + 1, 24, 7, 'wine', (px, py, nx, ny) => (nx * nx + ny * ny > 0.7 ? 4 : 2)); });
    // curtains down both walls
    [[0, 11], [349, 11]].forEach(([x, w]) => { b.rect(x, TOP + 2, w, BOT - TOP - 2, 'wine', (px) => ((px - x) % 5 < 2 ? 4 : (px - x) % 5 < 4 ? 3 : 2)); });
    [[0, 11], [349, 11]].forEach(([x, w]) => { for (let i = 0; i < 3; i++) b.ell(x + w / 2 - 0.5 + 0, TOP + 12 + i * 0, w / 2 + 2, 7, 'wine', 4); });
    b.rect(0, TOP + 2, W, 3, 'gold', 3, 0, 1);
    // the tea trolley and the cake stand, in the lower corners
    const trolley = (x, y) => { b.rect(x, y, 56, 3, 'wood', 4); b.rect(x + 2, y + 3, 52, 14, 'cream', (px, py) => (py < y + 5 ? 5 : 3)); b.rect(x, y + 17, 56, 3, 'wood', 3); b.rect(x + 2, y + 20, 2, 8, 'wood', 2); b.rect(x + 52, y + 20, 2, 8, 'wood', 2);
      b.ell(x + 10, y - 6, 7, 5, 'white', undefined); b.rect(x + 17, y - 8, 4, 2, 'white', 4); b.rect(x + 8, y - 14, 4, 3, 'white', 3);
      [28, 38, 48].forEach((cx) => { b.ell(x + cx, y - 3, 4, 3, 'sp1', undefined); b.rect(x + cx - 3, y - 1, 7, 1, 'white', 4); }); };
    trolley(18, 566); trolley(286, 566);
  }

  function floatText() { for (const f of G.floats) { const a = f.t < 0.15 ? 1 : 0; T(NB, f.txt, f.x, f.y, f.r, 2 * 0 + 1, 'c'); void a; } }
  function pos(d) {
    if (d.held) return { x: Math.max(16, Math.min(344, G.px)), y: Math.max(TOP + 58, Math.min(BOT - 8, G.py + 24)) };
    const sh = d.shake > 0 ? Math.round(Math.sin(d.shake * 60) * 2) : 0; return { x: Math.round(d.x) + sh, y: Math.round(d.y) };
  }
  function exprOf(d) {
    if (d.held) return 'hope';
    if (d.st === 'dance' || d.st === 'go' || d.st === 'leave') return 'smile';
    if (d.st === 'storm') return 'worry';
    if (G.spot && d.st === 'wait') return 'smile';
    const f = d.pat / d.patMax; return f > 0.55 ? 'calm' : f > 0.3 ? 'worry' : 'fear';
  }
  function drawDancer(b, d, t) {
    const p = pos(d), walking = d.st === 'enter' || d.st === 'return' || d.st === 'leave' || d.st === 'storm' || d.st === 'go' || d.st === 'dance' || d.st === 'conga';
    const sideOf = G.spot && d.st === 'wait' ? (SLOTX > p.x ? 1 : -1) : d.side;
    HD.shadow(b, p.x, p.y, 11, 3);
    const r = HD.mini(b, p.x, p.y, d.cast, { K: KF, id: d.fid, side: sideOf, walk: walking ? d.walk : undefined, breath: Math.sin(t * 2 + d.id) > 0, expr: exprOf(d), blink: ((t * 3 + d.id * 1.7) % 7) < 0.25, lean: d.st === 'dance' ? 0.4 : 0 });
    if (d.st === 'wait' || d.st === 'conga' || d.st === 'enter' || d.st === 'return') {
      const hy = r.y - 20 - (d.widower ? 14 : 0), f = Math.max(0, d.pat / d.patMax), w = 28, x0 = p.x - w / 2;
      b.rect(x0 - 1, hy - 1, w + 2, 5, 'ink', 1, 0, 1); b.rect(x0, hy, w, 3, 'ink', 3, 0, 1);
      if (f > 0) b.rect(x0, hy, Math.max(1, Math.round(w * f)), 3, f > 0.5 ? 'sp3' : f > 0.25 ? 'gold' : 'red', 4, 0, 1);
      if (f <= 0.25) b.rect(x0, hy, Math.max(1, Math.round(w * f)), 1, 'white', 5, 0, 1);
      if (d.widower) T(b, 'WIDOWER', p.x, hy - 10, 'white', 1, 'c');
    }
    // skill: gems under the feet; the pink flower says "has danced"
    const gx = p.x - 17, gy = p.y + 6;
    for (let i = 0; i < 5; i++) gem(b, gx + i * 6, gy, i < d.skill);
    if (d.danced && d.st !== 'dance') { b.ell(p.x + 22, gy + 2, 3, 3, 'sp2', undefined, 0, 1); b.rect(p.x + 22, gy + 2, 1, 1, 'gold', 5, 0, 1); }
    if (d.skill >= 4 && !d.widower) { b.rect(p.x - 5 * (d.side), p.y - 21, 3, 3, 'gold', 5, 0, 1); }
    return r;
  }

  function render() {
    const t = G.anim || (G.t0 || 0), b = NB;
    HD.copyWin(b, BG, 0, 0); b.top = TOP; b.clip = BOT;
    // slot highlight while holding something: free places glow
    const holding = G.held || G.selected;
    G.slots.forEach((s, i) => { if (s === null && holding && G.dance !== 'conga') ellRing(b, SLOTX, SLOTY[i] + 2, 45, 13, 'gold', 5, 150); });
    if (G.spot) b.light(G.spot.x, G.spot.y + 18, 90, 3.6);
    // legal partners glow while a dancer is held or selected
    if (holding) for (const d of G.dancers) {
      if (d === holding || !(d.st === 'wait' || (d.st === 'conga' && G.dance === 'conga'))) continue;
      let ok;
      if (G.dance === 'conga') ok = !(d.widower || holding.widower) && (G.line ? d.st === 'conga' && !G.line.complete && G.line.members.length < 5 : d.st === 'wait');
      else ok = !illegalPair(holding, d) && matched(holding, d);
      ellRing(b, d.x, d.y + 1, 22, 6, ok ? 'sp3' : 'red', ok ? 5 : 3, 60);
    }
    if (G.selected && G.selected.st === 'wait') { ellRing(b, G.selected.x, G.selected.y + 1, 24, 7, 'white', 5, 70); }
    // the caller on his riser
    b.rect(126, WALLB - 14, 108, 16, 'wood', (px, py) => (py < WALLB - 11 ? 4 : 2)); b.rect(126, WALLB - 14, 108, 1, 'gold', 4, 0, 1);
    const up = G.callFlash > 0 || (G.callDur - G.callT <= 3 && G.state === 'play');
    const cr = HD.mini(b, 180, WALLB - 12, CALLER, { K: KF, id: 230, side: 1, breath: Math.sin(t * 2) > 0, expr: 'smile', blink: (t * 3 % 7) < 0.25, arms: [[up ? 2.6 + Math.sin(t * 9) * 0.25 : 0.5 + Math.sin(t * 3) * 0.2, 0.3], [0.5, 0.2]] });
    void cr;
    // everybody, back to front
    const all = G.dancers.slice().sort((p, q) => pos(p).y - pos(q).y);
    all.forEach((d) => { drawDancer(b, d, t); });
    for (const p of G.parts) b.rect(p.x - 1, p.y - 1, 3, 3, p.r, p.life > 0.3 ? 5 : 3, 0, 1);
    floatText();
    // the HUD, bottom strip, overlays
    b.top = 0; b.clip = 0;
    drawHUD(b, t);
    HD.resolve(b, null, o32, { night: 0, dim: G.dimT > 0 ? 1 : 0, bg: 0xff140c10 });
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(octx.canvas, 0, 0, W * K, H * K);
  }
  function bar(b, x, y, w, h, f, ramp) { b.rect(x - 1, y - 1, w + 2, h + 2, 'ink', 0, 0, 1); b.rect(x, y, w, h, 'ink', 2, 0, 1); if (f > 0) b.rect(x, y, Math.max(1, Math.round(w * f)), h, ramp, 4, 0, 1); if (f > 0) b.rect(x, y, Math.max(1, Math.round(w * f)), 1, ramp, 5, 0, 1); }
  function drawHUD(b, t) {
    // score
    T(b, 'SCORE', 14, 10, 'gold', 1, 'l', 4); T(b, String(G.score), 14, 21, 'cream', 3, 'l'); T(b, '/' + GOAL, 114, 33, 'cream', 1, 'r', 3);
    bar(b, 14, 48, 100, 6, Math.min(1, G.score / GOAL), 'gold');
    // the caller's board
    const dn = DANCES[G.dance], flash = G.callFlash > 0 && Math.floor(G.callFlash * 10) % 2 === 0;
    T(b, 'THE CALLER', 180, 10, 'gold', 1, 'c', 4); T(b, dn.name, 180, 22, flash ? 'white' : 'cream', 2, 'c'); T(b, dn.rule, 180, 40, 'sp3', 1, 'c', 4);
    if (G.state === 'play' && G.callDur - G.callT <= 3 && G.nextDance !== G.dance && Math.floor(t * 4) % 2 === 0) T(b, 'NEXT ' + DANCES[G.nextDance].name, 180, 50, 'red', 1, 'c', 4);
    // mood and time
    T(b, 'HALL', 246, 10, 'gold', 1, 'l', 4); bar(b, 246, 20, 100, 8, G.mood / 100, G.mood > 50 ? 'sp3' : G.mood > 25 ? 'gold' : 'red');
    T(b, 'NIGHT', 246, 36, 'gold', 1, 'l', 4); T(b, Math.max(0, Math.ceil(ROUND - G.t)) + 'S', 346, 36, 'cream', 1, 'r', 4); bar(b, 246, 47, 100, 5, Math.max(0, 1 - G.t / ROUND), 'sp1');
    // the bottom strip
    b.rect(0, BOT, W, H - BOT, 'ink', (px, py) => (py < BOT + 3 ? 2 : 1)); b.rect(0, BOT, W, 1, 'gold', 2, 0, 1);
    const l1 = G.dance === 'waltz' ? 'WALTZ: EQUAL GEMS, OR SIX OR MORE BETWEEN THEM' : G.dance === 'tango' ? 'TANGO: TALL WITH SHORT, EQUAL OR SIX GEMS' : 'CONGA: DRAG DANCERS ONTO THE LINE, FIVE IN ALL';
    let l2 = '';
    if (G.msgT > 0) l2 = G.msg; else if (G.line) l2 = 'CONGA LINE ' + G.line.members.length + ' OF 5'; else if (G.t < 9) l2 = 'GEMS ARE SKILL. A CARELESS PAIR STUMBLES.';
    else if (G.dancers.some((d) => d.widower && d.st === 'wait')) l2 = 'THE WIDOWER ONLY DANCES WITH A DANCER WHO HAS DANCED';
    else l2 = 'THOSE WHO WAIT TOO LONG STORM OUT AND TAKE POINTS';
    T(b, l1, 180, BOT + 8, 'cream', 1, 'c', 4); T(b, l2, 180, BOT + 22, G.msgT > 0 ? 'red' : 'sp3', 1, 'c', 4);
    if (G.state === 'title') {
      b.rect(30, 220, 300, 190, 'ink', 1, 0, 1); b.rect(30, 220, 300, 2, 'gold', 4, 0, 1); b.rect(30, 408, 300, 2, 'gold', 3, 0, 1);
      HD.big(b, 'TEA DANCE', 180, 240, 34, 'gold', 'c');
      T(b, 'DRAG A DANCER ONTO A PARTNER', 180, 300, 'cream', 1, 'c', 5); T(b, 'PAIR EQUALS, OR SIX GEMS BETWEEN THEM', 180, 316, 'cream', 1, 'c', 4);
      T(b, 'WAIT TOO LONG AND THEY STORM OUT', 180, 340, 'red', 1, 'c', 4); T(b, 'FOLLOW THE CALLER', 180, 356, 'sp3', 1, 'c', 4);
      if (Math.floor(t * 2) % 2 === 0) T(b, 'TAP TO START', 180, 384, 'white', 2, 'c');
    } else if (G.state === 'end') {
      b.rect(30, 230, 300, 170, 'ink', 1, 0, 1); b.rect(30, 230, 300, 2, 'gold', 4, 0, 1); b.rect(30, 398, 300, 2, 'gold', 3, 0, 1);
      T(b, G.why, 180, 246, G.won ? 'gold' : 'red', 2, 'c'); T(b, 'SCORE ' + G.score + ' OF ' + GOAL, 180, 280, 'cream', 2, 'c');
      T(b, 'PAIRS ' + G.stats.pairs + '  LIFTS ' + G.stats.lifts + '  CONGAS ' + G.stats.congas, 180, 316, 'sp3', 1, 'c', 4);
      T(b, 'STORMED OUT ' + G.stats.storms + '  STUMBLES ' + G.stats.stumbles + '  TURNED AWAY ' + G.stats.away, 180, 332, 'sp3', 1, 'c', 4);
      if (G.endT > 0.8 && Math.floor(G.endT * 2) % 2 === 0) T(b, 'TAP TO DANCE AGAIN', 180, 366, 'white', 1, 'c');
    }
  }

  // ---------- start ----------
  function boot() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    cv = document.createElement('canvas'); ctx = cv.getContext('2d'); root.appendChild(cv);
    const off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d'); img = octx.createImageData(W, H); o32 = new Uint32Array(img.data.buffer);
    NB = HD.Buf(W, H); BG = HD.Buf(W, H, true);
    const layout = () => { const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none'; };
    layout(); window.addEventListener('resize', layout);
    paintBG(BG);
    if (!S.fixed) {
      const pos2 = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos2(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => pos2(e));
      const up = (e) => { pos2(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    newState(S.seed);
    S.registerApi({
      observe, status: () => ({ state: G.state === 'end' ? (G.won ? 'won' : 'lost') : 'playing', over: G.state === 'end', won: G.won, score: G.score, step: G.step, time: G.t, mood: G.mood, stats: G.stats, why: G.why }),
      reset: (seed) => { S.seed = seed; newState(seed); G.state = 'play'; },
      policies: { intended: driver(pickBy('intended')), greedy: driver(pickBy('greedy')), split: driver(pickBy('split')), urgent: driver(pickBy('urgent')) },
    });
    if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
    else {
      let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; tick(); acc -= DTMS; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame);
    }
  }
  boot();
})();
