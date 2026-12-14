// VERSION 2: blocking everything is no longer free (a blocker that stopped no car rejoins tired: 3 s stall, slower catch-up) and a slip is recoverable (a car hurts at most one rider, then the rest ride round it).
// RIDE OUT (toy 1, cycle 1). You lead a Sunday bike ride-out across town to the park. Swipe to turn at junctions, tap a road to leave a rider
// standing across it (cars stop for them, buses need two), hold to ride slowly so the riders left behind can catch up. Every rider you leave
// is one fewer in the pack; every junction you cross unguarded risks a car through the middle of it.
// Escalation (status().step): 0 cars, 1 buses that ignore one blocker, 2 a police car that picks off stragglers, 3 a rival crew that lures riders
// who dawdle, 4 the roundabout with five exits (every arm needs a blocker at once).
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD;
  const W = 360, H = 640, DT = 1 / 60;
  const SP = 170, ROADW = 38, COLS = 6, ROWS = 16, BS = SP - ROADW;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];              // N E S W
  const CRUISE = 54, SLOWF = 0.38, ACC = 170, RT = 14;
  const START_RIDERS = 26, MIN_WIN = 10, MIN_ALIVE = 6, TIME_LIMIT = 120, PAR = 78;
  const TIRED_STALL = 3.0, TIRED_SPEED = 1.1;   // a blocker that stopped nothing rejoins tired
  const MAXHIT = 1;   // a car that has hit two riders is stopped dead and the rest ride round it
  const RR = 62, ISL = 40, TAU = Math.PI * 2;
  const RING_ARMS = [0, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 1.75];       // E S W N NE, in the order a car goes round the ring
  const ARM_OF_DIR = [3, 0, 1, 2];                           // the ring arm that a road going N, E, S, W leaves from
  const JERSEY = ['#e84a3a', '#3a8ae8', '#f0c030', '#38b860', '#d85ab8', '#f08a28', '#7a5ae0', '#30c8c8'];
  const CARCOL = ['#c83a3a', '#3a6ad0', '#e8e8f0', '#2a9a5a', '#e89a2a', '#7a4ac0', '#3ac0c0', '#d8d040'];
  const C = { grass: '#5aae48', grass2: '#4a9a3c', walk: '#cfc8b4', road: '#5b6274', line: '#f2e6a8', white: '#f4f4f8', roofR: '#c85a44', roofB: '#5a7cc0', roofO: '#d89a4c', roofG: '#7a9a58', wall: '#e8dcc0', tree: '#3c9a3c', tree2: '#2f8a46', skin: '#f2b48e', water: '#5ac0e8', stone: '#a8a8b8', dark: '#1c2236', police: '#eef0f6', bus: '#e8c030', rival: '#5a3aa8', ink: '#1a1426' };
  Object.keys(C).forEach((k) => { HD.RI[C[k]]; });
  JERSEY.concat(CARCOL, ['#9fd4ee', '#2a3550', '#ff6a5a', '#4a8aff', '#fff4c0', '#8a8a96', '#7a5a3a']).forEach((h) => { HD.RI[h]; });

  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  S.defineSfx('ro_tap', [sq(900, 700, 0, 0.05, 0.07)]);
  S.defineSfx('ro_bell', [sq(1760, 1760, 0, 0.05, 0.06, 'sine'), sq(2200, 2200, 0.06, 0.12, 0.05, 'sine')]);
  S.defineSfx('ro_horn', [sq(440, 440, 0, 0.16, 0.08, 'sawtooth'), sq(554, 554, 0, 0.16, 0.06, 'sawtooth')]);
  S.defineSfx('ro_crash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.28, bp: 1400, q: 0.6 }, sq(500, 90, 0, 0.25, 0.1, 'sawtooth')]);
  S.defineSfx('ro_siren', [sq(700, 1000, 0, 0.25, 0.06), sq(1000, 700, 0.25, 0.25, 0.06)]);
  S.defineSfx('ro_stage', [sq(523, 523, 0, 0.08, 0.08), sq(784, 784, 0.09, 0.14, 0.08)]);
  S.defineSfx('ro_close', [sq(1200, 1800, 0, 0.08, 0.06, 'triangle')]);
  S.defineSfx('ro_win', [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.08, 0.14, 0.09)));
  S.defineSfx('ro_lose', [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)]);
  S.defineSfx('ro_lure', [sq(1300, 700, 0, 0.14, 0.07, 'triangle')]);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const jx = (c) => c * SP, jy = (r) => r * SP;
  const key = (c, r, a) => c + ',' + r + ',' + a;
  const inGrid = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;

  let g = null;           // the whole game state

  // ---------- paths (cars and the like follow a polyline) ----------
  function mkPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return { pts, cum, total: cum[cum.length - 1] }; }
  function pathAt(p, s, o) {
    const n = p.pts.length; let i = 1; while (i < n - 1 && p.cum[i] < s) i++;
    const a = p.pts[i - 1], b = p.pts[i], l = (p.cum[i] - p.cum[i - 1]) || 1, f = clamp((s - p.cum[i - 1]) / l, 0, 1);
    o.x = a.x + (b.x - a.x) * f; o.y = a.y + (b.y - a.y) * f; o.dx = (b.x - a.x) / l; o.dy = (b.y - a.y) / l; return o;
  }
  // the lane a car comes down on a plain street (right-hand traffic) and the place a blocker stands in it
  function armPath(c, r, d) {
    const t = (d + 2) % 4, cx = jx(c), cy = jy(r), rx = -DY[t], ry = DX[t], o = 9;
    const p = mkPath([{ x: cx + DX[d] * 260 + rx * o, y: cy + DY[d] * 260 + ry * o }, { x: cx + DX[t] * 260 + rx * o, y: cy + DY[t] * 260 + ry * o }]);
    p.sc = 260; p.sb = 220; p.spot = { x: cx + DX[d] * 40 + rx * o, y: cy + DY[d] * 40 + ry * o }; return p;
  }
  function ringSpot(i) { const a = RING_ARMS[i]; return { x: jx(g.gc) + Math.cos(a) * (RR + 40), y: jy(g.gr) + Math.sin(a) * (RR + 40) }; }
  function ringPath(i, k) {
    const cx = jx(g.gc), cy = jy(g.gr), a0 = RING_ARMS[i], j = (i + k) % 5; let a1 = RING_ARMS[j]; while (a1 <= a0 + 0.01) a1 += TAU;
    const pts = [{ x: cx + Math.cos(a0) * 230, y: cy + Math.sin(a0) * 230 }, { x: cx + Math.cos(a0) * RR, y: cy + Math.sin(a0) * RR }];
    const n = Math.ceil((a1 - a0) / 0.12);
    for (let q = 1; q <= n; q++) { const th = a0 + (a1 - a0) * q / n; pts.push({ x: cx + Math.cos(th) * RR, y: cy + Math.sin(th) * RR }); }
    pts.push({ x: cx + Math.cos(a1) * 230, y: cy + Math.sin(a1) * 230 });
    const p = mkPath(pts); p.sc = 230 - RR; p.sb = 230 - (RR + 40); p.spot = ringSpot(i); return p;
  }

  // ---------- trail (the pack follows the leader's path) ----------
  function trailAt(u, o) {
    const n = g.TX.length; let f = u - g.tbase; if (f < 0) f = 0; if (f > n - 1) f = n - 1;
    const i = Math.floor(f), j = Math.min(n - 1, i + 1), k = f - i;
    o.x = g.TX[i] + (g.TX[j] - g.TX[i]) * k; o.y = g.TY[i] + (g.TY[j] - g.TY[i]) * k;
    const i2 = Math.min(n - 1, Math.max(0, Math.round(f) + 1)), i1 = Math.max(0, Math.round(f) - 1);
    let tx = g.TX[i2] - g.TX[i1], ty = g.TY[i2] - g.TY[i1]; const l = Math.hypot(tx, ty) || 1; o.dx = tx / l; o.dy = ty / l; return o;
  }
  function pushTrail(x, y) { g.TX.push(x); g.TY.push(y); if (g.TX.length > 1400) { g.TX.splice(0, 400); g.TY.splice(0, 400); g.tbase += 400; } }
  const Uof = () => g.tbase + g.TX.length - 1 + Math.hypot(g.L.x - g.TX[g.TX.length - 1], g.L.y - g.TY[g.TY.length - 1]) / 2;

  // ---------- starting a round ----------
  function reset(seed) {
    if (seed !== undefined) S.seed = seed;
    const rnd = S.rng(S.seed * 2654435 + 11);
    const pick = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    g = Object.assign(g || {}, {
      seed: S.seed, rand: S.rng(S.seed), t: 0, step: 0, stepAt: [0, 0, 0, 0, 0], won: false, over: false, mode: S.fixed ? 'play' : (g && g.mode) || 'title', modeT: 0,
      sc: pick(0, 2), gc: pick(2, 4), gr: pick(1, 2), want: -1, held: false, holdT: 0,
      pack: [], blockers: [], backs: [], cars: [], crashed: [], floats: [], cop: null, crews: [], parts: [],
      stats: { crashes: 0, tickets: 0, lured: 0, blocks: 0, close: 0, lost: 0 }, bonus: 0, score: 0, carT: 0.6, crewT: 99, crewOn: false, callT: 0, callTxt: '', callSub: '', shakeT: 0, hint: 0, best: g ? g.best : 0,
      cam: { x: 0, y: 0 }, passAt: {}, ringOpen: false, endNote: '', lastNear: 0,
    });
    g.D0 = Math.abs(jx(g.sc) - jx(g.gc)) + Math.abs(jy(ROWS - 1) + 110 - jy(g.gr));
    const x0 = jx(g.sc), y0 = jy(ROWS - 1) + 110;
    g.L = { x: x0, y: y0, h: 0, dx: 0, dy: -1, v: 0, mode: 'road', t: 0, decided: '', bez: null, th: 0, th0: 0, stall: 0, id: 1 };
    g.TX = []; g.TY = []; g.tbase = 0;
    for (let i = 160; i >= 0; i--) pushTrail(x0, y0 + i * 2);
    for (let k = 0; k < START_RIDERS - 1; k++) g.pack.push(mkRider(k));
    g.cam.x = x0; g.cam.y = y0 - 70;
    g.crewT = 0;
    g.camX = Math.round(g.cam.x - W / 2); g.camY = Math.round(g.cam.y - H / 2);
    updatePack(0);
  }
  function mkRider(k) { return { u: 0, col: JERSEY[(k * 3 + (g.seed % 5)) % JERSEY.length], lat: 0, stall: 0, x: 0, y: 0, dx: 0, dy: -1, id: 2 + (g.nextRid = ((g.nextRid || 0) + 1) % 200) }; }
  const total = () => 1 + g.pack.length + g.blockers.length + g.backs.length;

  // ---------- input ----------
  const IN = { down: false, pressed: false, released: false, x: 0, y: 0, sx: 0, sy: 0, held: 0, used: false, tap: null, hold: false };
  function readInput() {
    const s = S.input; s.update();
    IN.pressed = !!s.pressed; IN.released = !!s.released; IN.down = !!s.down; IN.x = s.x; IN.y = s.y; IN.tap = null;
    if (IN.pressed) { IN.sx = IN.x; IN.sy = IN.y; IN.held = 0; IN.used = false; }
    if (IN.down) IN.held += DT;
    const dx = IN.x - IN.sx, dy = IN.y - IN.sy, dist = Math.hypot(dx, dy);
    IN.hold = false;
    if (IN.down && !IN.used && dist > 26 && IN.held < 0.6) { IN.used = true; g.want = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); S.sfx('ro_tap'); }
    else if (IN.down && !IN.used && dist <= 20 && IN.held >= 0.26) IN.hold = true;
    if (IN.released && !IN.used && IN.held < 0.26 && dist <= 20) IN.tap = { x: IN.x, y: IN.y };
    if (IN.pressed && !IN.down && !IN.used) IN.tap = { x: IN.x, y: IN.y };      // a tap that began and ended inside one frame
    if (s.left) g.want = 3; if (s.right) g.want = 1;
  }

  // ---------- the leader ----------
  function nextJunction() {
    const L = g.L;
    if (L.mode === 'ring') return { c: g.gc, r: g.gr, dist: 0, ring: true, key: 'R' };
    let c, r;
    if (L.h === 0) { c = Math.round(L.x / SP); r = Math.floor((L.y - 1e-6) / SP); }
    else if (L.h === 2) { c = Math.round(L.x / SP); r = Math.ceil((L.y + 1e-6) / SP); }
    else if (L.h === 1) { r = Math.round(L.y / SP); c = Math.ceil((L.x + 1e-6) / SP); }
    else { r = Math.round(L.y / SP); c = Math.floor((L.x - 1e-6) / SP); }
    if (!inGrid(c, r)) return null;
    const dist = (jx(c) - L.x) * DX[L.h] + (jy(r) - L.y) * DY[L.h];
    return { c, r, dist, ring: c === g.gc && r === g.gr, key: c + ',' + r };
  }
  function after(J) {      // the junction after J along the heading
    const L = g.L, c = J.c + DX[L.h], r = J.r + DY[L.h]; if (!inGrid(c, r)) return null;
    return { c, r, dist: J.dist + SP, ring: c === g.gc && r === g.gr, key: c + ',' + r };
  }
  function chooseHeading(J) {
    const L = g.L, ok = [];
    for (let d = 0; d < 4; d++) { if (d === (L.h + 2) % 4) continue; if (inGrid(J.c + DX[d], J.r + DY[d])) ok.push(d); }
    let nh;
    if (g.want >= 0 && ok.includes(g.want)) nh = g.want; else if (ok.includes(L.h)) nh = L.h;
    else { let best = ok[0], bd = 1e9; ok.forEach((d) => { const dd = Math.abs(J.c + DX[d] - g.gc) + Math.abs(J.r + DY[d] - g.gr); if (dd < bd) { bd = dd; best = d; } }); nh = best; }
    g.want = -1; return nh;
  }
  function stepLeader() {
    const L = g.L;
    const target = L.stall > 0 ? 0 : CRUISE * (g.held ? SLOWF : 1);
    L.v += clamp(target - L.v, -ACC * 1.6 * DT, ACC * DT);
    if (L.stall > 0) L.stall -= DT; if (L.inv > 0) L.inv -= DT;
    let rem = L.v * DT;
    if (L.mode === 'ring') {
      L.th += rem / RR; const cx = jx(g.gc), cy = jy(g.gr);
      L.x = cx + Math.cos(L.th) * RR; L.y = cy + Math.sin(L.th) * RR; L.dx = -Math.sin(L.th); L.dy = Math.cos(L.th);
      if (L.th - L.th0 >= TAU - 0.2) finish();
    } else if (L.mode === 'turn') {
      const b = L.bez; L.t = Math.min(1, L.t + rem / (RT * 1.5)); const t = L.t, u = 1 - t;
      L.x = u * u * b.p0.x + 2 * u * t * b.p1.x + t * t * b.p2.x; L.y = u * u * b.p0.y + 2 * u * t * b.p1.y + t * t * b.p2.y;
      const tx = 2 * u * (b.p1.x - b.p0.x) + 2 * t * (b.p2.x - b.p1.x), ty = 2 * u * (b.p1.y - b.p0.y) + 2 * t * (b.p2.y - b.p1.y), l = Math.hypot(tx, ty) || 1; L.dx = tx / l; L.dy = ty / l;
      if (L.t >= 1) { L.mode = 'road'; L.h = b.nh; L.dx = DX[L.h]; L.dy = DY[L.h]; }
    } else {
      let J = nextJunction();
      if (J && J.key !== L.decided) {
        const trig = J.ring ? RR : RT;
        if (J.dist - rem <= trig) {
          const mv = Math.max(0, J.dist - trig); L.x += DX[L.h] * mv; L.y += DY[L.h] * mv; L.decided = J.key; g.passAt[J.key] = Uof() + (J.ring ? 0 : RT / 2);
          if (J.ring) { L.mode = 'ring'; L.th = Math.atan2(L.y - jy(g.gr), L.x - jx(g.gc)); if (L.th < 0) L.th += TAU; L.th0 = L.th; g.ringIn = (L.h + 2) % 4; }
          else {
            const nh = chooseHeading(J);
            if (nh !== L.h) { const cx = jx(J.c), cy = jy(J.r); L.mode = 'turn'; L.t = 0; L.bez = { p0: { x: L.x, y: L.y }, p1: { x: cx, y: cy }, p2: { x: cx + DX[nh] * RT, y: cy + DY[nh] * RT }, nh }; }
            else { L.x += DX[L.h] * (rem - mv); L.y += DY[L.h] * (rem - mv); }
          }
          rem = 0;
        }
      }
      if (rem > 0 && L.mode === 'road') { L.x += DX[L.h] * rem; L.y += DY[L.h] * rem; L.dx = DX[L.h]; L.dy = DY[L.h]; }
    }
    const lx = g.TX[g.TX.length - 1], ly = g.TY[g.TY.length - 1];
    if (Math.hypot(L.x - lx, L.y - ly) >= 2) pushTrail(L.x, L.y);
  }

  // ---------- the pack ----------
  const GAPU = 3.6;
  function updatePack(dt) {
    const U = Uof(), L = g.L, tmp = {};
    g.pack.forEach((r, k) => {
      const target = U - (1 + (k >> 1)) * GAPU;
      if (r.stall > 0) r.stall -= dt; else r.u = Math.min(target, Math.max(r.u, target - 40) + CRUISE * 1.7 / 2 * dt);
      if (dt === 0) r.u = target;
      trailAt(r.u, tmp); const lat = (k & 1 ? 4.6 : -4.6);
      r.x = tmp.x - tmp.dy * lat; r.y = tmp.y + tmp.dx * lat; r.dx = tmp.dx; r.dy = tmp.dy; r.gap = target - r.u;
    });
    // riders coming back from a blocking job ride up the trail faster than the pack
    for (let i = 0; i < g.backs.length; i++) {
      const r = g.backs[i], target = U - (1 + ((g.pack.length + i) >> 1)) * GAPU;
      if (r.stall > 0) r.stall -= dt; else r.u += CRUISE * (r.tired ? TIRED_SPEED : 1.5) / 2 * dt;
      trailAt(r.u, tmp); r.x = tmp.x; r.y = tmp.y; r.dx = tmp.dx; r.dy = tmp.dy; r.gap = target - r.u;
      if (r.gap <= 0.3 && i === 0) { g.backs.shift(); r.u = target; g.pack.push(r); i--; S.sfx('ro_bell'); }
      else if (r.gap * 2 > 340) { g.backs.splice(i, 1); i--; g.stats.lost++; floatText('LOST', r.x, r.y, '#ff9a8a'); }
    }
  }
  function removeRider(r, why) {
    let k = g.pack.indexOf(r);
    if (k >= 0) { g.pack.splice(k, 1); for (let q = k; q < g.pack.length; q++) g.pack[q].stall = Math.max(g.pack[q].stall, why === 'crash' ? 0.9 : 0); return; }
    k = g.backs.indexOf(r); if (k >= 0) { g.backs.splice(k, 1); return; }
    k = g.blockers.indexOf(r); if (k >= 0) g.blockers.splice(k, 1);
  }
  function floatText(txt, x, y, hex) { g.floats.push({ txt, x, y, t: 0, c: hex || '#ffe27a' }); }

  // ---------- tapping a road: one rider leaves the pack and stands across it ----------
  function candidates() {
    const L = g.L, out = [];
    const cxr = jx(g.gc), cyr = jy(g.gr);
    if (Math.hypot(cxr - L.x, cyr - L.y) < 460) for (let i = 0; i < 5; i++) out.push({ key: key(g.gc, g.gr, i), ring: true, i, spot: ringSpot(i), c: g.gc, r: g.gr });
    if (L.mode === 'ring') return out;
    const c0 = Math.round(L.x / SP), r0 = Math.round(L.y / SP);
    for (let c = c0 - 3; c <= c0 + 3; c++) for (let r = r0 - 3; r <= r0 + 3; r++) {
      if (!inGrid(c, r) || (c === g.gc && r === g.gr)) continue;
      const al = (jx(c) - L.x) * L.dx + (jy(r) - L.y) * L.dy, ac = Math.abs((jx(c) - L.x) * -L.dy + (jy(r) - L.y) * L.dx);
      if (al < -50 || al > 340 || ac > 30) continue;
      const h = L.mode === 'turn' ? L.bez.nh : L.h;
      [(h + 1) % 4, (h + 3) % 4].forEach((d) => { out.push({ key: key(c, r, d), ring: false, d, c, r, spot: armPath(c, r, d).spot }); });
    }
    return out;
  }
  const holders = (k) => g.blockers.filter((b) => b.armKey === k && b.state === 'hold').length;
  const assigned = (k) => g.blockers.filter((b) => b.armKey === k).length;
  function tapAt(sx, sy) {
    const wx = sx + g.camX, wy = sy + g.camY; let best = null, bd = 110;
    candidates().forEach((c) => { const d = Math.hypot(c.spot.x - wx, c.spot.y - wy); if (d < bd && assigned(c.key) < 3) { bd = d; best = c; } });
    if (!best || g.pack.length < 6) return false;
    let who = null, wd = 1e9;
    g.pack.forEach((r) => { const d = Math.hypot(r.x - best.spot.x, r.y - best.spot.y); if (d < wd) { wd = d; who = r; } });
    const k = g.pack.indexOf(who); g.pack.splice(k, 1); for (let q = k; q < g.pack.length; q++) g.pack[q].stall = 0;
    const way = [{ x: who.x, y: who.y }];
    if (best.ring) way.push({ x: jx(g.gc) + Math.cos(RING_ARMS[best.i]) * RR, y: jy(g.gr) + Math.sin(RING_ARMS[best.i]) * RR });
    else way.push({ x: jx(best.c), y: jy(best.r) });
    way.push(best.spot);
    who.state = 'go'; who.served = false; who.tired = false; who.way = way; who.wi = 1; who.armKey = best.key; who.arm = best; who.wait = 0; who.dir = best.ring ? { x: -Math.sin(RING_ARMS[best.i]), y: Math.cos(RING_ARMS[best.i]) } : { x: -DY[best.d], y: DX[best.d] };
    who.fx = best.ring ? -Math.cos(RING_ARMS[best.i]) : -DX[best.d]; who.fy = best.ring ? -Math.sin(RING_ARMS[best.i]) : -DY[best.d];
    g.blockers.push(who); g.stats.blocks++; S.sfx('ro_bell'); return true;
  }
  function updateBlockers(dt) {
    const U = Uof(), tmp = {};
    for (let i = g.blockers.length - 1; i >= 0; i--) {
      const b = g.blockers[i];
      if (b.state === 'go') {
        let mv = 240 * dt;
        while (mv > 0 && b.wi < b.way.length) { const t = b.way[b.wi], d = Math.hypot(t.x - b.x, t.y - b.y); if (d <= mv) { b.x = t.x; b.y = t.y; mv -= d; b.wi++; } else { b.dx = (t.x - b.x) / d; b.dy = (t.y - b.y) / d; b.x += b.dx * mv; b.y += b.dy * mv; mv = 0; } }
        if (b.wi >= b.way.length) { b.state = 'hold'; b.wait = 0; }
      } else if (b.state === 'hold') {
        b.wait += dt;
        let free = false; const a = b.arm;
        if (!a.ring) { const pa = g.passAt[a.c + ',' + a.r]; if (pa !== undefined) { const tail = g.pack.length ? g.pack[g.pack.length - 1].u : U; if (tail > pa + 8 && U > pa + 10) free = true; } else if (b.wait > 14) free = true; }
        else if (g.won || g.over) free = false;
        if (free) {
          const pa = g.passAt[a.c + ',' + a.r];
          if (pa === undefined) { g.blockers.splice(i, 1); g.stats.lost++; continue; }
          b.state = 'home'; b.tired = !b.served; b.u = pa; trailAt(pa, tmp); b.way = [{ x: tmp.x, y: tmp.y }]; b.wi = 0;
        }
      } else if (b.state === 'home') {
        const t = b.way[0], d = Math.hypot(t.x - b.x, t.y - b.y), mv = 200 * dt;
        if (d <= mv) { b.x = t.x; b.y = t.y; g.blockers.splice(i, 1); b.state = 'back'; b.stall = b.tired ? TIRED_STALL : 0; g.backs.push(b); } else { b.dx = (t.x - b.x) / d; b.dy = (t.y - b.y) / d; b.x += b.dx * mv; b.y += b.dy * mv; }
      }
    }
  }

  // ---------- traffic ----------
  function addCar(path, armKey, type, k) {
    const bus = type === 'bus';
    g.cars.push({ path, s: 0, v: 0, vc: bus ? 44 : 58 + g.rand() * 14, type, l: bus ? 46 : 26, w: bus ? 17 : 14, col: CARCOL[Math.floor(g.rand() * CARCOL.length)], armKey, need: bus ? 2 : 1, stop: 0, hits: 0, minD: 99, near: false, hit: false, x: 0, y: 0, dx: 0, dy: 1, id: 201 + (g.nextCid = ((g.nextCid || 0) + 1) % 28), honked: false });
    const c = g.cars[g.cars.length - 1]; pathAt(path, 0, c); c.v = c.vc * 0.8;
  }
  function spawnCars(dt) {
    g.carT -= dt; if (g.carT > 0) return;
    const L = g.L, ivl = [2.5, 2.1, 1.8, 1.6, 1.25][g.step];
    if (L.mode === 'ring' || g.step === 4) { if (L.mode === 'ring' || Math.hypot(L.x - jx(g.gc), L.y - jy(g.gr)) < 170) spawnRing(); g.carT = ivl * 0.9; return; }
    if (L.mode !== 'road') { g.carT = 0.2; return; }
    let J = nextJunction(); if (!J) { g.carT = 0.5; return; }
    if (J.ring || J.dist > 300 || J.dist < 130) { g.carT = 0.25; return; }
    const exit = g.want;
    const arms = [(L.h + 1) % 4, (L.h + 3) % 4].filter((d) => d !== exit && inGrid(J.c + DX[d], J.r + DY[d]));
    if (!arms.length) { g.carT = 0.5; return; }
    const d = arms[Math.floor(g.rand() * arms.length) % arms.length], k = key(J.c, J.r, d);
    if (g.cars.some((c) => c.armKey === k && c.s < 120)) { g.carT = 0.3; return; }
    addCar(armPath(J.c, J.r, d), k, g.step >= 1 && g.rand() < 0.32 ? 'bus' : 'car');
    if (g.step >= 2 && arms.length > 1 && g.rand() < 0.3) { const d2 = arms.find((a) => a !== d), k2 = key(J.c, J.r, d2); if (!g.cars.some((c) => c.armKey === k2 && c.s < 120)) addCar(armPath(J.c, J.r, d2), k2, 'car'); }
    g.carT = ivl * (0.75 + g.rand() * 0.5);
  }
  function spawnRing() {
    const L = g.L; const entry = ARM_OF_DIR[g.ringIn === undefined ? (L.h + 2) % 4 : g.ringIn];
    const open = L.mode === 'ring' && L.th - L.th0 > 0.8;
    const arms = [0, 1, 2, 3, 4].filter((i) => (i !== entry || open) && !g.cars.some((c) => c.armKey === key(g.gc, g.gr, i) && c.s < 70));
    if (!arms.length) return;
    const i = arms[Math.floor(g.rand() * arms.length) % arms.length];
    addCar(ringPath(i, 1 + Math.floor(g.rand() * 3)), key(g.gc, g.gr, i), g.rand() < 0.15 ? 'bus' : 'car');
  }
  function updateCars(dt) {
    const riders = allRiders();
    for (let i = g.cars.length - 1; i >= 0; i--) {
      const c = g.cars[i], p = c.path;
      // what is in the way: a blocker standing across the lane, or the car in front
      let vt = c.vc;
      const hl = holders(c.armKey);
      if (hl >= c.need && c.s < p.sb) { const gap = p.sb - 14 - c.l / 2 - c.s; vt = gap <= 0 ? 0 : Math.min(vt, Math.sqrt(2 * 220 * gap)); g.blockers.forEach((b) => { if (b.armKey === c.armKey && gap < 90) b.served = true; });
        if (gap < 60 && !c.honked && c.v < 30) { c.honked = true; S.sfx('ro_horn'); } }
      for (let q = 0; q < g.cars.length; q++) { const o = g.cars[q]; if (o !== c && o.armKey === c.armKey && o.s > c.s) { const gap = o.s - c.s - (o.l + c.l) / 2 - 8; vt = Math.min(vt, gap <= 0 ? 0 : Math.sqrt(2 * 220 * gap)); } }
      if (c.stop > 0) { c.stop -= dt; vt = 0; } if (c.cool > 0) c.cool -= dt;
      c.v += clamp(vt - c.v, -220 * dt, 90 * dt); c.s += c.v * dt; pathAt(p, c.s, c);
      if (c.s >= p.total) { g.cars.splice(i, 1); continue; }
      // collisions with riders
      const hx = c.dx, hy = c.dy; let md = 99;
      for (let q = riders.length - 1; q >= 0; q--) {
        const r = riders[q], ax = (r.x - c.x) * hx + (r.y - c.y) * hy, ac = (r.x - c.x) * -hy + (r.y - c.y) * hx;
        if (Math.abs(ax) <= c.l / 2 + 3 && Math.abs(ac) <= c.w / 2 + 3) { if (c.v > 12 && !(c.cool > 0) && c.hits < MAXHIT && !(r.state === 'leader' && g.L.inv > 0)) { c.hits++; hitRider(r, c); c.cool = 0.3; } riders.splice(q, 1); }
        else if (r.state !== 'hold') md = Math.min(md, Math.hypot(Math.max(0, Math.abs(ax) - c.l / 2), Math.max(0, Math.abs(ac) - c.w / 2)));
      }
      if (Math.abs(c.s - p.sc) < 40) c.minD = Math.min(c.minD, md);
      if (!c.near && c.s > p.sc + 42 && !c.hit && c.minD < 15 && c.v > 40) { c.near = true; g.stats.close++; g.bonus += 8; floatText('CLOSE! +8', c.x, c.y - 14, '#9af0ff'); S.sfx('ro_close'); }
    }
  }
  function allRiders() { const a = g.pack.slice(); g.backs.forEach((r) => a.push(r)); g.blockers.forEach((r) => a.push(r)); a.push(Object.assign(g.L, { state: 'leader' })); return a; }
  function hitRider(r, c) {
    c.hit = true; c.stop = 0.7;
    if (r.state === 'leader') {
      g.L.stall = 1.0; g.L.inv = 1.4; g.shakeT = 0.35; S.sfx('ro_crash');
      for (let n = 0; n < 2 && g.pack.length > 2; n++) crashRider(g.pack[0]);
      g.pack.forEach((q) => { q.stall = Math.max(q.stall, 0.9); }); return;
    }
    crashRider(r);
  }
  function crashRider(r) {
    g.crashed.push({ x: r.x, y: r.y, dx: r.dx || 0, dy: r.dy || -1, t: 0, col: r.col }); removeRider(r, 'crash');
    g.stats.crashes++; g.shakeT = 0.25; S.sfx('ro_crash'); floatText('CRASH!', r.x, r.y - 12, '#ff8a7a');
  }

  // ---------- police and the rival crew ----------
  function updateCop(dt) {
    if (g.step < 2) return;
    const U = Uof();
    if (!g.cop) { g.cop = { u: U - 36 - (g.pack.length >> 1) * GAPU, pause: 0, x: 0, y: 0, dx: 0, dy: 1, flash: 0 }; S.sfx('ro_siren'); }
    const c = g.cop; c.flash += dt; const tmp = {};
    if (c.pause > 0) c.pause -= dt; else c.u += 29 * dt;
    trailAt(c.u, tmp); c.x = tmp.x; c.y = tmp.y; c.dx = tmp.dx; c.dy = tmp.dy;
    let rear = null; g.pack.forEach((r) => { if (!rear || r.u < rear.u) rear = r; }); g.backs.forEach((r) => { if (!rear || r.u < rear.u) rear = r; });
    if (rear && c.pause <= 0 && (rear.u - c.u) * 2 < 26) { g.stats.tickets++; floatText('TICKET!', rear.x, rear.y - 12, '#8ab8ff'); S.sfx('ro_siren'); removeRider(rear, 'ticket'); c.pause = 1.5; c.u -= 26; }
  }
  function updateCrews(dt) {
    if (g.step >= 3) { g.crewT -= dt; if (g.crewT <= 0) { spawnCrew(); g.crewT = 15; } }
    const tmp = {};
    for (let i = g.crews.length - 1; i >= 0; i--) {
      const w = g.crews[i]; w.s += 66 * dt; w.chk -= dt;
      w.rid.forEach((r, k) => { pathAt(w.path, w.s - k * 13, tmp); r.x = tmp.x; r.y = tmp.y; r.dx = tmp.dx; r.dy = tmp.dy; });
      if (w.chk <= 0) {
        w.chk = 0.5; let did = 0; const slow = g.held || g.L.v < CRUISE * 0.6;
        const lure = (r) => { if (did) return; did = 1; removeRider(r, 'lure'); g.stats.lured++; floatText('LURED!', r.x, r.y - 12, '#d0a0ff'); S.sfx('ro_lure'); w.rid.push({ x: r.x, y: r.y, dx: r.dx || 0, dy: r.dy || 1, col: r.col || '#e8e8f0' }); };
        const near = (r) => w.rid.some((q) => Math.hypot(q.x - r.x, q.y - r.y) < 44 && w.s - 0 > 0);
        g.blockers.slice().forEach((b) => { if (b.state === 'hold' && near(b)) lure(b); });
        g.backs.slice().forEach((b) => { if (near(b)) lure(b); });
        g.pack.slice().forEach((r) => { if (g.pack.length > 4 && (slow || r.gap > 5) && near(r)) lure(r); });
      }
      if (w.s - (w.rid.length) * 13 > w.path.total + 20) g.crews.splice(i, 1);
    }
  }
  function spawnCrew() {
    const L = g.L; if (L.mode !== 'road') return; let J = nextJunction(); if (!J) return;
    if (J.dist < 140 || J.ring) J = after(J); if (!J || J.ring) return;
    const h = L.h, side = g.rand() < 0.5 ? 1 : 3, d = (h + side) % 4, t = (d + 2) % 4, cx = jx(J.c), cy = jy(J.r);
    const path = mkPath([{ x: cx + DX[d] * 270, y: cy + DY[d] * 270 }, { x: cx + DX[t] * 270, y: cy + DY[t] * 270 }]);
    const rid = []; for (let k = 0; k < 9; k++) rid.push({ x: 0, y: 0, dx: DX[t], dy: DY[t], col: '#6a44c0' });
    // timed so the front of the crew reaches the junction a little before the pack's tail does
    const eta = J.dist / CRUISE; g.crews.push({ path, s: Math.max(0, 270 - 66 * (eta - 0.6)), rid, chk: 0.4 });
  }

  // ---------- the round ----------
  function progress() { const L = g.L; return clamp(1 - (Math.abs(L.x - jx(g.gc)) + Math.abs(L.y - jy(g.gr))) / g.D0, 0, 1); }
  function updateStep() {
    const p = progress(), L = g.L, t = g.t; let s = g.step;
    const near = L.mode === 'ring' || Math.hypot(L.x - jx(g.gc), L.y - jy(g.gr)) < 340;
    if (s < 1 && (t >= 15 || p >= 0.2)) s = 1;
    if (s < 2 && s >= 1 && (t >= 32 || p >= 0.45)) s = 2;
    if (s < 3 && s >= 2 && (t >= 48 || p >= 0.65)) s = 3;
    if (s < 4 && s >= 3 && near) s = 4;
    if (s !== g.step) {
      g.step = s; g.stepAt[s] = g.t; S.sfx('ro_stage'); g.callT = 2.4;
      g.callTxt = ['', 'BUSES!', 'POLICE!', 'RIVAL CREW!', 'ROUNDABOUT!'][s]; g.callSub = ['', 'ONE BLOCKER WONT STOP A BUS', 'THEY PICK OFF STRAGGLERS', 'DONT DAWDLE NEAR THEM', 'FIVE EXITS. BLOCK THEM ALL'][s];
      if (s === 3) g.crewT = 3;
    }
  }
  function finish() {
    if (g.over) return; g.over = true; g.mode = 'end'; g.modeT = 0;
    const n = total();
    if (n >= MIN_WIN) { g.won = true; const tb = Math.max(0, Math.round((PAR - g.t) * 2)); g.timeBonus = tb; g.bonus += tb; g.endNote = 'ALL HOME TOGETHER'; S.sfx('ro_win'); }
    else { g.won = false; g.endNote = 'TOO FEW LEFT TO CHEER'; S.sfx('ro_lose'); }
    g.score = n * 10 + g.bonus; if (g.score > g.best) g.best = g.score;
  }
  function lose(note) { if (g.over) return; g.over = true; g.won = false; g.mode = 'end'; g.modeT = 0; g.endNote = note; g.score = total() * 10 + g.bonus; S.sfx('ro_lose'); }

  function tick() {
    readInput(); g.modeT += DT;
    if (g.mode === 'title') { g.hint += DT; if ((IN.released || IN.tap) && g.modeT > 0.3 && !S.fixed) { const k = g.best; reset(S.seed + 0); g.best = k; g.mode = 'play'; g.modeT = 0; } return; }
    if (g.mode === 'end') { g.crashed.forEach((q) => { q.t += DT; }); if (!S.fixed && g.modeT > 1.0 && (IN.released || IN.tap)) { const k = g.best; reset(g.seed + 1); g.best = k; g.mode = 'play'; g.modeT = 0; } return; }
    g.t += DT; g.hint += DT;
    g.held = IN.hold && !g.over;
    if (IN.tap) tapAt(IN.tap.x, IN.tap.y);
    updateStep();
    stepLeader();
    updatePack(DT);
    updateBlockers(DT);
    spawnCars(DT);
    updateCars(DT);
    updateCop(DT);
    updateCrews(DT);
    g.crashed.forEach((q) => { q.t += DT; }); g.crashed = g.crashed.filter((q) => q.t < 1.4);
    g.floats.forEach((f) => { f.t += DT; f.y -= 16 * DT; }); g.floats = g.floats.filter((f) => f.t < 1.1);
    if (g.callT > 0) g.callT -= DT; if (g.shakeT > 0) g.shakeT -= DT;
    // the camera looks ahead of the leader
    const L = g.L, k = Math.min(1, 5 * DT);
    g.cam.x += (L.x + L.dx * 70 - g.cam.x) * k; g.cam.y += (L.y + L.dy * 70 - g.cam.y) * k;
    g.camX = Math.round(g.cam.x - W / 2); g.camY = Math.round(g.cam.y - H / 2);
    g.score = total() * 10 + g.bonus;
    if (!g.over) { if (total() < MIN_ALIVE) lose('THE RIDE FELL APART'); else if (g.t >= TIME_LIMIT) lose('THE SUN HAS SET'); }
  }

  // ================= drawing =================
  const hsh = (a, b) => HD.hash(a, b + S.seed * 0.37);
  const RP = (hex) => HD.RI[hex];
  let NB = null;
  function treeAt(b, x, y, r, id) {
    HD.shadow(b, x - r * 0.4, y + r * 0.6, r * 1.05, r * 0.6);
    b.ell(x, y, r, r, RP(C.tree), undefined, id); b.ell(x + r * 0.28, y - r * 0.3, r * 0.42, r * 0.36, RP('#7ed05a'), 4, id);
    b.ell(x - r * 0.35, y + r * 0.3, r * 0.34, r * 0.28, RP(C.tree2), 2, id);
  }
  function houseAt(b, x, y, w, h, roof, horiz, k) {
    b.rect(x, y + h - 1, w, 6, RP(C.wall), 3); b.rect(x, y + h + 4, w, 1, RP('#8a7a60'), 2);
    for (let wx = x + 4; wx < x + w - 5; wx += 9) b.rect(wx, y + h + 1, 4, 3, RP('#3a5a80'), 3);
    b.rect(x + (k % 2 ? 6 : w - 12), y + h + 1, 4, 4, RP('#7a4a2e'), 2);
    b.rect(x, y, w, h, RP(roof), 3);
    if (horiz) { b.rect(x, y, w, h >> 1, RP(roof), 4); b.rect(x, (y + (h >> 1)) - 1, w, 1, RP(roof), 5); }
    else { b.rect(x + (w >> 1), y, w - (w >> 1), h, RP(roof), 4); b.rect(x + (w >> 1) - 1, y, 1, h, RP(roof), 5); }
    b.rect(x, y + h - 1, w, 1, RP(roof), 1); b.rect(x + w - 1, y, 1, h, RP(roof), 2); b.rect(x, y, 1, h, RP(roof), 2);
    b.rect(x + w - 11, y + 4, 5, 6, RP('#8a5a4a'), 3); b.rect(x + w - 11, y + 4, 5, 2, RP('#8a5a4a'), 5);
  }
  function isPlaza(i, j) { return (i === g.gc - 1 || i === g.gc) && (j === g.gr - 1 || j === g.gr); }
  function drawBlock(b, i, j, bx, by) {
    b.rect(bx, by, BS, BS, RP(C.walk), 2); b.rect(bx + 1, by + 1, BS - 2, BS - 2, RP(C.walk), 4);
    const lx = bx + 5, ly = by + 5, ls = BS - 10;
    b.rect(lx, ly, ls, ls, RP(C.grass), 3);
    if (isPlaza(i, j)) {
      for (let q = 0; q < ls; q += 14) b.rect(lx + q, ly, 7, ls, RP(C.grass), 4);
      for (let q = 0; q < 3; q++) treeAt(b, lx + 12 + hsh(i * 3 + q, j) * (ls - 24), ly + 12 + hsh(j * 5 + q, i + 3) * (ls - 24), 8, 0);
      return;
    }
    const k = hsh(i, j);
    if (k < 0.12) {      // a small park block
      for (let q = 0; q < ls; q += 14) b.rect(lx + q, ly, 7, ls, RP(C.grass), 4);
      b.rect(lx + ls / 2 - 10, ly + ls / 2 - 3, 20, 6, RP('#a87a4a'), 3);
      for (let q = 0; q < 5; q++) treeAt(b, lx + 14 + hsh(i + q, j * 2) * (ls - 28), ly + 14 + hsh(j + q * 2, i) * (ls - 28), 8, 0);
      return;
    }
    const roofs = [C.roofR, C.roofB, C.roofO, C.roofG];
    for (let q = 0; q < 4; q++) {
      const h0 = hsh(i * 4 + q, j * 3 + 1), qx = lx + 6 + (q % 2) * 56, qy = ly + 5 + (q >> 1) * 56;
      if (h0 < 0.18) { treeAt(b, qx + 22, qy + 18, 9, 0); continue; }
      b.rect(qx - 2, qy + 38, 52, 14, RP(C.grass2), 3);            // the garden in front of the house
      houseAt(b, qx + 3, qy + 2, 40 + Math.floor(h0 * 8), 26, roofs[Math.floor(h0 * 7) % 4], h0 > 0.55, q);
      if (h0 > 0.6) treeAt(b, qx + 2, qy + 48, 5, 0);
    }
  }
  function drawWorld(b) {
    const X0 = g.camX, Y0 = g.camY;
    b.rect(0, 0, W, H, RP(C.grass), 3);
    // trees outside the town
    const gx1 = jx(COLS - 1) + 290, gy1 = jy(ROWS - 1) + 290;
    for (let cx = Math.floor((X0 - 20) / 46); cx <= Math.floor((X0 + W + 20) / 46); cx++) for (let cy = Math.floor((Y0 - 20) / 46); cy <= Math.floor((Y0 + H + 20) / 46); cy++) {
      const wx = cx * 46 + hsh(cx, cy) * 30, wy = cy * 46 + hsh(cy, cx + 5) * 30;
      if ((wx > -290 && wx < gx1 && wy > -290 && wy < gy1) || hsh(cx + 9, cy) < 0.4) continue;
      treeAt(b, wx - X0, wy - Y0, 9 + hsh(cx, cy + 3) * 4, 0);
    }
    // streets
    for (let c = 0; c < COLS; c++) b.rect(jx(c) - ROADW / 2 - X0, jy(0) - 280 - Y0, ROADW, jy(ROWS - 1) + 560 - jy(0), RP(C.road), 3);
    for (let r = 0; r < ROWS; r++) b.rect(-280 - X0, jy(r) - ROADW / 2 - Y0, jx(COLS - 1) + 560, ROADW, RP(C.road), 3);
    for (let c = 0; c < COLS; c++) { b.rect(jx(c) - ROADW / 2 - X0, jy(0) - 280 - Y0, 1, jy(ROWS - 1) + 560 - jy(0), RP(C.road), 4); b.rect(jx(c) + ROADW / 2 - 1 - X0, jy(0) - 280 - Y0, 1, jy(ROWS - 1) + 560 - jy(0), RP(C.road), 2); }
    // blocks
    for (let i = 0; i < COLS - 1; i++) for (let j = 0; j < ROWS - 1; j++) {
      const bx = jx(i) + ROADW / 2 - X0, by = jy(j) + ROADW / 2 - Y0;
      if (bx > W || by > H || bx + BS < 0 || by + BS < 0) continue; drawBlock(b, i, j, bx, by);
    }
    // centre lines
    const dash = RP(C.line);
    for (let c = 0; c < COLS; c++) { const sx = jx(c) - X0; if (sx < -4 || sx > W + 4) continue;
      for (let wy = Math.floor((Y0 - 12) / 24) * 24; wy < Y0 + H; wy += 24) { const nr = Math.round((wy + 6) / SP) * SP; if (Math.abs(wy + 6 - nr) < 36 || wy < -270 || wy > jy(ROWS - 1) + 270) continue; b.rect(sx - 1, wy - Y0, 2, 12, dash, 4); } }
    for (let r = 0; r < ROWS; r++) { const sy = jy(r) - Y0; if (sy < -4 || sy > H + 4) continue;
      for (let wx = Math.floor((X0 - 12) / 24) * 24; wx < X0 + W; wx += 24) { const nc = Math.round((wx + 6) / SP) * SP; if (Math.abs(wx + 6 - nc) < 36 || wx < -270 || wx > jx(COLS - 1) + 270) continue; b.rect(wx - X0, sy - 1, 12, 2, dash, 4); } }
    // crossings
    const wh = RP(C.white);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const sx = jx(c) - X0, sy = jy(r) - Y0; if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60 || (c === g.gc && r === g.gr)) continue;
      for (let q = 0; q < 5; q++) { const o = -15 + q * 7.5; b.rect(sx + o, sy - 29, 4, 8, wh, 4); b.rect(sx + o, sy + 21, 4, 8, wh, 4); b.rect(sx - 29, sy + o, 8, 4, wh, 4); b.rect(sx + 21, sy + o, 8, 4, wh, 4); }
    }
    drawRingRoad(b);
  }
  function drawRingRoad(b) {
    const X0 = g.camX, Y0 = g.camY, cx = jx(g.gc) - X0, cy = jy(g.gr) - Y0;
    if (cx < -130 || cx > W + 130 || cy < -130 || cy > H + 130) return;
    const road = RP(C.road);
    b.ell(cx, cy, 87, 87, RP(C.walk), 2); b.ell(cx, cy, 85, 85, RP(C.walk), 4);
    // the fifth road, a diagonal one
    const s = Math.SQRT1_2, ax = s, ay = -s, px = -ay, py = ax;
    b.poly([[cx + ax * 60 + px * 19, cy + ay * 60 + py * 19], [cx + ax * 240 + px * 19, cy + ay * 240 + py * 19], [cx + ax * 240 - px * 19, cy + ay * 240 - py * 19], [cx + ax * 60 - px * 19, cy + ay * 60 - py * 19]], RP(C.walk), 2);
    b.poly([[cx + ax * 60 + px * 17, cy + ay * 60 + py * 17], [cx + ax * 240 + px * 17, cy + ay * 240 + py * 17], [cx + ax * 240 - px * 17, cy + ay * 240 - py * 17], [cx + ax * 60 - px * 17, cy + ay * 60 - py * 17]], road, 3);
    for (let t = 90; t < 230; t += 18) b.line(cx + ax * t, cy + ay * t, cx + ax * (t + 9), cy + ay * (t + 9), RP(C.line), 4, 2);
    b.ell(cx, cy, 83, 83, road, 3);
    for (let d = 0; d < 4; d++) b.rect(cx + DX[d] * 120 - (d % 2 ? 40 : ROADW / 2), cy + DY[d] * 120 - (d % 2 ? ROADW / 2 : 40), d % 2 ? 80 : ROADW, d % 2 ? ROADW : 80, road, 3);
    for (let a = 0; a < TAU; a += 0.2) b.line(cx + Math.cos(a) * RR, cy + Math.sin(a) * RR, cx + Math.cos(a + 0.09) * RR, cy + Math.sin(a + 0.09) * RR, RP(C.line), 4, 2);
    b.ell(cx, cy, ISL + 3, ISL + 3, RP(C.walk), 3); b.ell(cx, cy, ISL, ISL, RP(C.grass), 3);
    for (let q = -ISL; q < ISL; q += 12) b.rect(cx + q, cy - ISL, 6, ISL * 2, RP(C.grass), 4);
    b.ell(cx, cy, ISL, ISL, RP(C.grass), (px2, py2, nx, ny) => (nx * nx + ny * ny > 0.86 ? 2 : Math.floor((px2 - cx + 200) / 6) % 2 ? 4 : 3));
    b.ell(cx, cy, 15, 15, RP(C.stone), 3); b.ell(cx, cy, 12, 12, RP(C.water), undefined, 0, 0);
    b.rect(cx - 1, cy - 8, 2, 8, RP('#e8fcff'), 5); b.rect(cx - 3, cy - 5, 6, 1, RP('#e8fcff'), 4);
    b.rect(cx + 20, cy - 24, 2, 14, RP('#8a6a4a'), 3); b.poly([[cx + 22, cy - 24], [cx + 34, cy - 20], [cx + 22, cy - 16]], RP('#e84a3a'), 4);
    [[-26, 18], [24, 22], [-22, -22]].forEach((p) => treeAt(b, cx + p[0], cy + p[1], 6, 0));
  }

  // ---- vehicles and riders ----
  function drawCar(b, c, kind) {
    const X0 = g.camX, Y0 = g.camY, sx = c.x - X0, sy = c.y - Y0, hx = c.dx, hy = c.dy, hl = c.l / 2, hw = c.w / 2, id = c.id;
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) return;
    HD.shadow(b, sx - 3, sy + 3, Math.abs(hx) * hl + Math.abs(hy) * hw, Math.abs(hy) * hl + Math.abs(hx) * hw);
    const body = RP(kind === 'police' ? C.police : c.type === 'bus' ? C.bus : c.col), glass = RP('#9fd4ee'), dark = RP('#2a3550'), lamp = RP('#fff4c0'), blue = RP('#3a6ad0'), red = RP('#ff4a3a');
    const rad = Math.ceil(hl + 3), flash = kind === 'police' ? Math.floor(g.cop.flash * 6) % 2 : 0;
    for (let py = Math.floor(sy - rad); py <= Math.ceil(sy + rad); py++) for (let px = Math.floor(sx - rad); px <= Math.ceil(sx + rad); px++) {
      const rx = px + 0.5 - sx, ry = py + 0.5 - sy, a = rx * hx + ry * hy, q = rx * -hy + ry * hx;
      if (Math.abs(a) > hl || Math.abs(q) > hw) continue;
      if (Math.abs(a) > hl - 1.5 && Math.abs(q) > hw - 1.5) continue;
      const lit = (rx * 0.5 - ry * 0.8) / (hl + hw);
      let ri = body, sh = 3 + (lit > 0.22 ? 1 : lit < -0.22 ? -1 : 0), em = 0;
      if (c.type === 'bus') {
        if (Math.abs(q) > hw - 4 && Math.abs(a) < hl - 4 && Math.floor((a + 100) / 5) % 2 === 0) { ri = dark; sh = 2; }
        else if (Math.abs(q) < hw - 5) sh = Math.min(5, sh + 1);
        if (Math.abs(a) < 1.2) { ri = RP('#e84a3a'); sh = 3; }
        if (a > hl - 4) { ri = glass; sh = 4; }
      } else {
        if (a > hl * 0.18 && a < hl * 0.55 && Math.abs(q) < hw - 2.5) { ri = glass; sh = lit > 0 ? 5 : 4; }
        else if (a < -hl * 0.38 && a > -hl * 0.65 && Math.abs(q) < hw - 3) { ri = glass; sh = 3; }
        else if (a > -hl * 0.4 && a < hl * 0.2 && Math.abs(q) < hw - 2) sh = Math.min(5, sh + 1);
        if (kind === 'police') { if (Math.abs(a - hl * 0.0) < 1.6) { ri = blue; sh = 3; } if (Math.abs(a + hl * 0.05) < 1.1 && Math.abs(q) < 4) { ri = (q > 0) === (flash === 1) ? red : blue; sh = 5; em = 1; } }
      }
      if (a > hl - 2.2 && Math.abs(q) > hw - 4) { ri = lamp; sh = 5; em = 1; }
      if (a < -hl + 1.6 && Math.abs(q) > hw - 3.5) { ri = red; sh = 3; }
      b.put(px, py, ri, sh, id, em);
    }
    b.outline(id);
    if (c.stop > 0 || (c.v < 5 && holders(c.armKey) >= c.need && kind !== 'police')) { /* stopped: brake lights already show at the rear */ }
  }
  function drawRider(b, r, col, o) {
    o = o || {}; const X0 = g.camX, Y0 = g.camY, x = r.x - X0, y = r.y - Y0; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
    const dx = o.fx !== undefined ? o.fx : r.dx, dy = o.fy !== undefined ? o.fy : r.dy, id = r.id || 5, ri = RP(col), tire = RP('#262a38'), skin = RP(C.skin), bw = Math.abs(dx) > Math.abs(dy);
    const bx = o.bikeX !== undefined ? o.bikeX : dx, by = o.bikeY !== undefined ? o.bikeY : dy;
    HD.shadow(b, x - 2, y + 3, 6.5, 3.6);
    b.line(x - bx * 6.5, y - by * 6.5, x - bx * 3, y - by * 3, tire, 1, 2, id); b.line(x + bx * 3, y + by * 3, x + bx * 6.5, y + by * 6.5, tire, 1, 2, id);
    b.line(x - bx * 3, y - by * 3, x + bx * 3, y + by * 3, RP('#9a9aae'), 3, 1, id);
    b.ell(x - bx * 0.6, y - by * 0.6, bw ? 2.7 : 3.7, bw ? 3.7 : 2.7, ri, undefined, id);
    b.line(x - dy * 2.8, y + dx * 2.8, x + dx * 3.4 - dy * 2.4, y + dy * 3.4 + dx * 2.4, skin, 3, 1, id); b.line(x + dy * 2.8, y - dx * 2.8, x + dx * 3.4 + dy * 2.4, y + dy * 3.4 - dx * 2.4, skin, 3, 1, id);
    b.ell(x + dx * 1.8, y + dy * 1.8, 2.2, 2.2, RP(o.helmet || '#f0f0f8'), undefined, id);
    b.outline(id);
    if (o.stop) { b.ell(x + o.fx * 7, y + o.fy * 7, 2.4, 2.4, RP('#ff4a3a'), 4, 0, 1); }
  }
  function drawCrashed(b, q) {
    if (q.t > 1 && Math.floor(q.t * 12) % 2) return; const x = q.x - g.camX, y = q.y - g.camY;
    HD.shadow(b, x - 2, y + 3, 7, 3.5);
    b.line(x - 6, y + 2, x + 5, y - 3, RP('#262a38'), 1, 2, 0); b.line(x - 2, y - 4, x + 3, y + 5, RP('#262a38'), 1, 2, 0);
    b.ell(x, y, 3.6, 2.6, RP(q.col), undefined, 0); b.ell(x + 4, y - 2, 2, 2, RP(C.skin), undefined, 0); b.ell(x - 3, y + 3, 1.6, 1.6, RP(C.skin), undefined, 0);
  }
  function drawEntities(b) {
    const X0 = g.camX, Y0 = g.camY, list = [];
    g.crashed.forEach((q) => list.push({ y: q.y - 8, f: () => drawCrashed(b, q) }));
    g.pack.forEach((r) => list.push({ y: r.y, f: () => drawRider(b, r, r.col) }));
    g.backs.forEach((r) => list.push({ y: r.y, f: () => drawRider(b, r, r.col) }));
    g.blockers.forEach((r) => list.push({ y: r.y, f: () => drawRider(b, r, r.col, { fx: r.fx, fy: r.fy, bikeX: r.dir ? r.dir.x : r.dx, bikeY: r.dir ? r.dir.y : r.dy, stop: r.state === 'hold' }) }));
    g.crews.forEach((w) => w.rid.forEach((r) => list.push({ y: r.y, f: () => { r.id = 230 + (w.rid.indexOf(r) % 20); drawRider(b, r, r.col, { helmet: '#f08a28' }); } })));
    g.cars.forEach((c) => list.push({ y: c.y, f: () => drawCar(b, c, 'car') }));
    if (g.cop) list.push({ y: g.cop.y, f: () => drawCar(b, Object.assign(g.cop, { l: 28, w: 14, type: 'car', id: 232, col: C.police, armKey: '-', need: 9 }), 'police') });
    list.push({ y: g.L.y, f: () => { drawRider(b, Object.assign(g.L, { id: 1 }), '#f0c030', { helmet: '#ffd23a' }); } });
    list.sort((a, c) => a.y - c.y); list.forEach((e) => e.f());
    const L = g.L, x = L.x - X0, y = L.y - Y0;
    const bob = Math.sin(g.t * 6) * 1.5; b.poly([[x - 4, y - 17 + bob], [x + 4, y - 17 + bob], [x, y - 11 + bob]], RP('#ffd23a'), 5, 0, 1);
    if (g.want >= 0 && g.want !== L.h) { const ax = x + DX[g.want] * 16, ay = y + DY[g.want] * 16; b.poly([[ax + DX[g.want] * 5, ay + DY[g.want] * 5], [ax - DY[g.want] * 4, ay + DX[g.want] * 4], [ax + DY[g.want] * 4, ay - DX[g.want] * 4]], RP('#9af0ff'), 5, 0, 1); }
    // a ring round the blockers' road so you can see which ones are held
    g.blockers.forEach((r) => { if (r.state === 'hold') HD.ring(b, r.x - X0, r.y - Y0, 11 + Math.sin(g.t * 5) * 1, RP('#ff4a3a'), 4); });
    g.floats.forEach((f) => HD.btext(b, f.txt, f.x - X0, f.y - Y0, f.c, 5, 'c'));
  }
  function panel(b, x, y, w, h) { b.rect(x, y, w, h, RP(C.dark), 2); b.rect(x, y, w, 1, RP('#8ab8ff'), 3); b.rect(x, y + h - 1, w, 1, RP('#8ab8ff'), 2); b.rect(x, y, 1, h, RP('#8ab8ff'), 3); b.rect(x + w - 1, y, 1, h, RP('#8ab8ff'), 2); }
  function drawHud(b) {
    const T = (s, x, y, col, al, k) => HD.btext(b, s, x, y, col, 5, al || 'l', k);
    b.rect(0, 0, W, 24, RP(C.dark), 2); b.rect(0, 24, W, 1, RP('#8ab8ff'), 2);
    T('RIDERS ' + total(), 6, 8, '#fff4c0'); const sec = Math.floor(g.t); T('TIME ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), 150, 8, '#ffffff');
    T(['TOWN', 'BUSES', 'POLICE', 'RIVALS', 'ROUNDABOUT'][g.step], W - 6, 8, ['#9af0ff', '#ffd23a', '#8ab8ff', '#d0a0ff', '#ff9a8a'][g.step], 'r');
    // map
    const mx = W - 46, my = 30, cs = 6; panel(b, mx - 3, my - 3, COLS * cs + 5, ROWS * cs + 5);
    for (let c = 0; c < COLS; c++) b.rect(mx + c * cs + 1, my, 1, ROWS * cs - cs + 3, RP('#6a7490'), 3);
    for (let r = 0; r < ROWS; r++) b.rect(mx, my + r * cs + 1, COLS * cs - cs + 3, 1, RP('#6a7490'), 3);
    const gxm = mx + g.gc * cs + 1, gym = my + g.gr * cs + 1; b.rect(gxm - 2, gym - 2, 5, 5, RP('#ff4a3a'), 4, 0, 1);
    const lx = mx + (g.L.x / SP) * cs + 1, ly = my + (g.L.y / SP) * cs + 1; if (Math.floor(g.t * 4) % 2 === 0) b.rect(lx - 1, ly - 1, 3, 3, RP('#ffd23a'), 5, 0, 1); else b.rect(lx - 1, ly - 1, 3, 3, RP('#ffffff'), 5, 0, 1);
    // pointer to the park when it is off the screen
    const gx = jx(g.gc) - g.camX, gy = jy(g.gr) - g.camY;
    if (gx < 30 || gx > W - 30 || gy < 60 || gy > H - 50) {
      const ang = Math.atan2(gy - 320, gx - 180), ex = clamp(180 + Math.cos(ang) * 400, 24, W - 24), ey = clamp(320 + Math.sin(ang) * 600, 64, H - 52);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      b.poly([[ex + ca * 10, ey + sa * 10], [ex - ca * 5 - sa * 7, ey - sa * 5 + ca * 7], [ex - ca * 5 + sa * 7, ey - sa * 5 - ca * 7]], RP('#ff4a3a'), 4, 0, 1);
      T('PARK', Math.min(clamp(ex, 20, W - 20), 262), ey + (ey > 330 ? -22 : 14), '#ffffff', 'c');
    }
    // bottom line
    b.rect(0, H - 22, W, 22, RP(C.dark), 2); b.rect(0, H - 22, W, 1, RP('#8ab8ff'), 2);
    const line = g.hint < 14 ? 'SWIPE: TURN   TAP A ROAD: BLOCK   HOLD: SLOW' : g.backs.length ? 'HOLD: LET THE BLOCKERS CATCH UP' : 'REACH THE PARK WITH ' + MIN_WIN + ' RIDERS';
    T(line, W / 2, H - 15, '#e8f0ff', 'c');
    if (g.callT > 0) { HD.big(b, g.callTxt, W / 2, 150 + (g.callT > 2.1 ? (g.callT - 2.1) * 80 : 0), 30, g.step === 4 ? 'red' : 'gold'); T(g.callSub, W / 2, 190, '#ffffff', 'c'); }
  }
  function drawOverlay(b) {
    const T = (s, x, y, col, al, k) => HD.btext(b, s, x, y, col, 5, al || 'c', k);
    if (g.mode === 'title') {
      panel(b, 24, 190, 312, 250);
      HD.big(b, 'RIDE OUT', W / 2, 206, 44, 'gold');
      T('LEAD THE SUNDAY RIDE-OUT TO THE PARK', W / 2, 262, '#e8f0ff'); T('BLOCKING A ROAD COSTS YOU A RIDER', W / 2, 276, '#ff9a8a');
      T('SWIPE      TURN AT A JUNCTION', 52, 306, '#9af0ff', 'l'); T('TAP A ROAD  LEAVE A RIDER ACROSS IT', 52, 324, '#ffd23a', 'l'); T('HOLD       RIDE SLOW, LET THEM CATCH UP', 52, 342, '#8ab8ff', 'l');
      T('ARRIVE WITH 10 RIDERS OR MORE', W / 2, 376, '#ffffff'); if (Math.floor(g.t * 2 + g.hint * 2) % 2 === 0) T('TAP TO RIDE', W / 2, 410, '#ffd23a', 'c', 2);
    } else if (g.mode === 'end' && g.modeT > 0.5) {
      panel(b, 24, 150, 312, 304);
      HD.big(b, g.won ? 'YOU MADE IT' : 'RIDE OVER', W / 2, 166, 32, g.won ? 'gold' : 'red'); T(g.endNote, W / 2, 214, g.won ? '#fff4c0' : '#ff9a8a');
      const rows = [['RIDERS HOME', String(total()), '#ffffff'], ['TIME BONUS', '+' + (g.timeBonus || 0), '#9af0ff'], ['CLOSE CALLS', String(g.stats.close), '#9af0ff'], ['CRASHES', String(g.stats.crashes), '#ff9a8a'], ['TICKETS', String(g.stats.tickets), '#8ab8ff'], ['LURED AWAY', String(g.stats.lured), '#d0a0ff'], ['BLOCKS', String(g.stats.blocks), '#ffd23a']];
      rows.forEach((r, i) => { T(r[0], 60, 246 + i * 16, r[2], 'l'); T(r[1], 300, 246 + i * 16, r[2], 'r'); });
      T('SCORE ' + g.score, W / 2, 372, '#ffd23a', 'c', 2); T('BEST ' + g.best, W / 2, 398, '#e8f0ff');
      if (g.modeT > 1.0 && Math.floor(g.modeT * 2) % 2 === 0) T('TAP TO RIDE AGAIN', W / 2, 426, '#ffffff');
    }
  }
  function render() {
    if (!NB) return;
    HD.clear(NB); drawWorld(NB); drawEntities(NB);
    if (g.mode !== 'title') drawHud(NB); drawOverlay(NB);
    HD.resolve(NB, null, view.o32, { night: 0, bg: 0xff3a8a3a });
    view.octx.putImageData(view.img, 0, 0);
    const k = view.k, ctx = view.ctx; ctx.imageSmoothingEnabled = false;
    const sx = g.shakeT > 0 ? Math.round((Math.sin(g.t * 90) * 2)) * k : 0, sy = g.shakeT > 0 ? Math.round((Math.cos(g.t * 77) * 2)) * k : 0;
    ctx.fillStyle = '#100c1c'; ctx.fillRect(0, 0, view.cv.width, view.cv.height); ctx.drawImage(view.off, sx, sy, W * k, H * k);
  }

  // ================= the observation and the test player =================
  function armInfo(k, spot, ringKey) {
    const cars = g.cars.filter((c) => c.armKey === k).map((c) => {
      const stopped = holders(k) >= c.need && c.s < c.path.sb + 2;
      return { eta: c.s < c.path.sc ? (stopped ? 99 : (c.path.sc - c.s) / Math.max(30, c.v > 8 ? c.v : c.vc)) : -1, type: c.type, stopped, sx: Math.round(c.x - g.camX), sy: Math.round(c.y - g.camY) };
    });
    return { key: k, sx: Math.round(spot.x - g.camX), sy: Math.round(spot.y - g.camY), blockers: assigned(k), holding: holders(k), cars };
  }
  function observe() {
    const L = g.L, J = nextJunction(); let junc = null;
    if (J) {
      const h = L.mode === 'turn' ? L.bez.nh : L.h;
      if (J.ring) junc = { id: J.key, ring: true, c: J.c, r: J.r, dist: Math.max(0, J.dist), arms: [0, 1, 2, 3, 4].map((i) => Object.assign(armInfo(key(g.gc, g.gr, i), ringSpot(i)), { i })) };
      else junc = { id: J.key, ring: false, c: J.c, r: J.r, dist: J.dist, arms: [(h + 1) % 4, (h + 3) % 4].map((d) => Object.assign(armInfo(key(J.c, J.r, d), armPath(J.c, J.r, d).spot), { d })) };
    }
    let rival = false; g.crews.forEach((w) => w.rid.forEach((r) => { if (Math.hypot(r.x - L.x, r.y - L.y) < 230) rival = true; }));
    const copGap = g.cop ? Math.round((Uof() - g.cop.u) * 2) : 999;
    return { state: g.over ? (g.won ? 'won' : 'lost') : 'playing', t: g.t, step: g.step, riders: total(), spare: g.pack.length, packLen: ((g.pack.length >> 1) + 1) * GAPU * 2, heading: L.mode === 'turn' ? L.bez.nh : L.h, mode: L.mode, want: g.want, speed: L.v, held: g.held, backs: g.backs.length,
      goal: { c: g.gc, r: g.gr }, junc, rival, copGap, leader: { x: Math.round(L.x - g.camX), y: Math.round(L.y - g.camY) } };
  }
  function status() { return { state: g.over ? (g.won ? 'won' : 'lost') : 'playing', over: g.over, won: g.won, score: g.score, time: g.t, step: g.step, endless: false, riders: total(), note: g.endNote, stats: g.stats }; }

  function makeIntended() {
    let script = [], lastTurn = '', lastBlock = {}, holdOn = false, plan = { id: '', want: -1 };
    const swipe = (d) => { const x = 180, y = 400, m = 54; script = [{ down: true, x, y }, { down: true, x: x + DX[d] * m, y: y + DY[d] * m }, { down: false, x, y }]; };
    const tapScript = (x, y) => { script = [{ down: true, x, y }, { down: false, x, y }, { down: false, x, y }]; };
    return function intended(o) {
      if (o.t < 0.05) { script = []; lastTurn = ''; lastBlock = {}; }
      if (script.length) return script.shift();
      if (o.state !== 'playing' || !o.junc) return { down: false };
      const j = o.junc, v = CRUISE, hold = { down: true, x: 180, y: 300 };
      // 1. turn towards the park
      if (!j.ring && j.dist < 440 && j.dist > 22 && j.id !== lastTurn) {
        lastTurn = j.id; plan = { id: j.id, want: -1 };
        const dc = o.goal.c - j.c, dr = o.goal.r - j.r, h = o.heading; let want = h;
        const vert = h === 0 || h === 2;
        if (vert) { if (dr === 0 && dc !== 0) want = dc > 0 ? 1 : 3; else if (dr !== 0 && ((dr < 0) !== (h === 0))) want = dr < 0 ? 0 : 2; }
        else { if (dc === 0 && dr !== 0) want = dr > 0 ? 2 : 0; else if (dc !== 0 && ((dc > 0) !== (h === 1))) want = dc > 0 ? 1 : 3; }
        if (want === (h + 2) % 4) want = (h + 1) % 4;
        plan.want = want;
        if (want !== h) { swipe(want); return script.shift(); }
      }
      // 2. the roundabout: a rider on every arm
      if (j.ring) {
        if (j.dist < 330 || o.mode === 'ring') for (const a of j.arms) { const need = a.cars.some((c) => c.type === 'bus') ? 2 : 1; if (a.blockers < need && o.spare > 7 && (lastBlock[a.key] || 0) < o.t - 0.5) { lastBlock[a.key] = o.t; tapScript(a.sx, a.sy); return script.shift(); } }
        return { down: false };
      }
      // 3. cars at the junction ahead
      const vv = o.speed > 30 ? o.speed : v, tEnter = Math.max(0, (j.dist - 24) / vv), tClear = tEnter + (o.packLen + 46) / vv;
      let hazard = null;
      for (const a of j.arms) for (const c of a.cars) {
        if (plan.id === j.id && a.d === plan.want) continue;
        if (c.stopped || c.eta < 0) continue;
        const need = c.type === 'bus' ? 2 : 1, w0 = c.eta - 0.7, w1 = c.eta + (c.type === 'bus' ? 1.5 : 0.9);
        if (w0 < tClear && w1 > tEnter && j.dist < 340) { if (!hazard || c.eta < hazard.c.eta) hazard = { a, c, need }; }
      }
      if (!hazard) { holdOn = false; return { down: false }; }
      const { a, c, need } = hazard;
      const carFirst = c.eta < tEnter + 0.5;
      if (carFirst && !o.rival && c.eta < 3.2 && (c.type === 'bus' || c.eta < 1.9)) { holdOn = true; return hold; }
      if (a.blockers < need && o.spare > 8 && c.eta - (j.dist + 50) / 240 > 1.0 && (lastBlock[a.key] || 0) < o.t - 0.45) { lastBlock[a.key] = o.t; tapScript(a.sx, a.sy); return script.shift(); }
      if (carFirst && c.eta < 3.2 && !o.rival) return hold;
      return { down: false };
    };
  }

  // ================= start =================
  function start() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), off = document.createElement('canvas'); off.width = W; off.height = H;
    const octx = off.getContext('2d'), img = octx.createImageData(W, H);
    window.view = null;
    root.appendChild(cv);
    view = { cv, ctx, off, octx, img, o32: new Uint32Array(img.data.buffer), k: 3 };
    function layout() {
      const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      view.k = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W)));
      cv.width = W * view.k; cv.height = H * view.k; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
    }
    layout(); window.addEventListener('resize', layout);
    NB = HD.Buf(W, H);
    reset();
    if (!S.fixed) {
      g.mode = 'title';
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => { pos(e); });
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      window.addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { S.input.down = true; S.input._tap = true; S.input.x = 180; S.input.y = 320; } if (e.code === 'ArrowUp') g.want = 0; if (e.code === 'ArrowDown') g.want = 2; if (e.code === 'ArrowLeft') g.want = 3; if (e.code === 'ArrowRight') g.want = 1; S.unlockAudio(); });
      window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') S.input.down = false; });
    }
    S.registerApi({ observe, status, reset: (seed) => { const b = g.best; reset(seed); g.best = b; g.mode = 'play'; }, policies: { intended: makeIntended() } });
    if (S.fixed) {
      S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } };
      S.ready = true; render();
    } else {
      let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DT * 1000 && n < 6) { S.frameIndex += 1; tick(); acc -= DT * 1000; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } };
      S.ready = true; requestAnimationFrame(frame);
    }
  }
  let view = null;
  start();
})();
