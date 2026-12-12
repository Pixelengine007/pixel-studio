// KID SOCCER (arcade #29): five-year-olds chase the ball in one big blob. Tap the pitch to call your nearest kid to that spot.
// A kid who stands where he was told takes a loose ball cleanly and shoots; the blob kicks wherever. Score before their blob does.
(function () {
  'use strict';
  const GX0 = 128, GX1 = 232, TOPY = 70, BOTY = 616, LX = 22, RX = 338;
  const RD = [
    { goal: 2, time: 32, them: 1.0, ours: 4, theirs: 4 },
    { goal: 2, time: 30, them: 1.06, ours: 5, theirs: 5 },
    { goal: 2, time: 28, them: 1.12, ours: 5, theirs: 5 },
    { goal: 3, time: 34, them: 1.16, ours: 5, theirs: 6 },
    { goal: 3, time: 34, them: 1.2, ours: 5, theirs: 6 },
  ];
  const HAIRS = ['#3a2418', '#e0b860', '#1e1a20', '#a84a1e', '#6a4a2a'], SKINS = ['#f0c8a0', '#e0a878', '#a8704a', '#7a4a32', '#f4d8b8'];
  function kid(G, team, i) { return { team, x: 100 + G.rand() * 160, y: team ? 260 + G.rand() * 60 : 420 + G.rand() * 60, sp: (team ? 54 : 56) * (0.9 + G.rand() * 0.2), hair: G.pick(HAIRS), skin: G.pick(SKINS), hs: G.pick(['short', 'long', 'bun', 'short']), spot: null, hold: 0, ph: G.rand() * 6, kickT: 0, jx: G.rnd(-14, 14), jy: G.rnd(-14, 14) }; }
  let last = -99;
  Arcade.run({
    slug: 'kid-soccer', title: 'KID SOCCER', sub: 'TAP THE PITCH TO CALL A KID TO THAT SPOT. A KID IN PLACE SHOOTS STRAIGHT. THE BLOB KICKS ANYWHERE.', lives: 3,
    hint: { type: 'tap', x: 250, y: 250 },
    setup(G) { return { kids: [], ball: null, calls: [], cheer: 0, pause: 0 }; },
    round(G, w, r) {
      const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.kids = []; w.calls = [];
      for (let i = 0; i < d.ours; i++) w.kids.push(kid(G, 0, i)); for (let i = 0; i < d.theirs; i++) { const k = kid(G, 1, i); k.sp *= d.them; w.kids.push(k); }
      w.ball = { x: 180, y: 340, vx: 0, vy: 0 }; w.pause = 0.8;
    },
    bg(G, w, b, P) {
      for (let y = 40; y < 640; y += 40) b.rect(0, y, 360, 40, (y / 40) % 2 ? '#5ab04a' : '#52a442', 3);
      b.rect(0, 38, 360, 4, '#3a2a2a', 2);
      const line = (x, y, ww, hh) => b.rect(x, y, ww, hh, '#f4f4ec', 4);
      line(LX, TOPY, RX - LX, 2); line(LX, BOTY, RX - LX, 2); line(LX, TOPY, 2, BOTY - TOPY); line(RX - 2, TOPY, 2, BOTY - TOPY); line(LX, 342, RX - LX, 2);
      for (let a = 0; a < 64; a++) { const t = a / 64 * P.TAU; b.put(180 + Math.cos(t) * 34, 343 + Math.sin(t) * 34, P.ramp('#f4f4ec'), 4); }
      line(110, TOPY, 2, 50); line(250, TOPY, 2, 50); line(110, TOPY + 50, 142, 2); line(110, BOTY - 48, 2, 50); line(250, BOTY - 48, 2, 50); line(110, BOTY - 48, 142, 2);
      for (const [gy, dir] of [[TOPY, -1], [BOTY, 1]]) { b.rect(GX0, gy + (dir < 0 ? -14 : 2), GX1 - GX0, 14, '#e8e8f0', 2); for (let x = GX0; x <= GX1; x += 6) b.rect(x, gy + (dir < 0 ? -14 : 2), 1, 14, '#ffffff', 4); b.rect(GX0 - 3, gy - (dir < 0 ? 16 : 0), 4, 16, '#ffffff', 4); b.rect(GX1, gy - (dir < 0 ? 16 : 0), 4, 16, '#ffffff', 4); }
      for (let i = 0; i < 9; i++) P.person(b, 6 + (i % 2) * 6, 140 + i * 52, { h: 30, top: G.pick(['#c83a4a', '#3a7ac8', '#e0a83a', '#8a4ac8']), dir: 1, expr: 'happy', skin: G.pick(SKINS), hair: G.pick(HAIRS) });
    },
    update(G, w, dt) {
      const d = w.d, I = G.in, bl = w.ball;
      w.cheer -= dt; w.pause -= dt;
      if (I.released && I.y > TOPY && I.y < BOTY) {            // call the nearest free kid of ours to the spot
        const mine = w.kids.filter((k) => k.team === 0); let best = null, bd = 1e9;
        mine.forEach((k) => { const dd = Math.hypot(k.x - I.x, k.y - I.y) + (k.spot ? 60 : 0); if (dd < bd) { bd = dd; best = k; } });
        if (best) { best.spot = [I.x, I.y]; best.hold = 4.5; w.calls.push({ x: I.x, y: I.y, t: 0 }); G.sfx('tap'); }
      }
      w.calls.forEach((c) => (c.t += dt)); w.calls = w.calls.filter((c) => c.t < 0.5);
      if (w.pause > 0) return;
      w.kids.forEach((k) => {
        k.ph += dt * 9; k.kickT -= dt;
        let tx, ty, sp = k.sp;
        if (k.spot) { k.hold -= dt; tx = k.spot[0]; ty = k.spot[1]; sp = 92; if (k.hold <= 0) k.spot = null; const db = Math.hypot(bl.x - k.x, bl.y - k.y); if (db < 46) { tx = bl.x; ty = bl.y; } }
        else { tx = bl.x + k.jx; ty = bl.y + k.jy; if (G.rand() < dt * 0.8) { k.jx = G.rnd(-16, 16); k.jy = G.rnd(-16, 16); } }
        const dx = tx - k.x, dy = ty - k.y, dd = Math.hypot(dx, dy); k.moving = dd > 3;
        if (dd > 2) { k.x += dx / dd * Math.min(dd, sp * dt); k.y += dy / dd * Math.min(dd, sp * dt); }
        k.dir = dx >= 0 ? 1 : -1;
        if (Math.hypot(bl.x - k.x, bl.y - (k.y - 2)) < 9 && k.kickT <= 0) {           // kick
          const goalY = k.team === 0 ? TOPY - 10 : BOTY + 10, aimX = 180 + G.rnd(-30, 30), base = Math.atan2(goalY - bl.y, aimX - bl.x), clean = k.team === 0 && k.spot;
          const ang = base + (clean ? G.rnd(-0.12, 0.12) : G.rnd(-1.4, 1.4)), v = clean ? 280 : G.rnd(110, 190);
          bl.vx = Math.cos(ang) * v; bl.vy = Math.sin(ang) * v; k.kickT = 0.35; G.sfx(clean ? 'pop' : 'thud', clean ? 1 : 1.3);
          if (clean) { k.spot = null; G.float('SHOT!', k.x, k.y - 40, '#9ad0ff'); }
        }
      });
      // kids do not stand inside each other
      for (let i = 0; i < w.kids.length; i++) for (let j = i + 1; j < w.kids.length; j++) { const a = w.kids[i], c = w.kids[j], dx = a.x - c.x, dy = a.y - c.y, dd = Math.hypot(dx, dy) || 1; if (dd < 11) { const o = (11 - dd) / dd * 0.5; a.x += dx * o; a.y += dy * o; c.x -= dx * o; c.y -= dy * o; } }
      bl.vx *= Math.pow(0.45, dt); bl.vy *= Math.pow(0.45, dt); bl.x += bl.vx * dt; bl.y += bl.vy * dt;
      if (bl.x < LX + 4) { bl.x = LX + 4; bl.vx = Math.abs(bl.vx); } if (bl.x > RX - 4) { bl.x = RX - 4; bl.vx = -Math.abs(bl.vx); }
      const inGoal = bl.x > GX0 && bl.x < GX1;
      if (bl.y < TOPY) { if (inGoal) { G.add(50 * G.round, bl.x, TOPY + 20); G.callout('GOAL!', '#7cf08a'); G.sfx('cheer'); G.burst(bl.x, TOPY, 20, ['#ffd84a', '#7cf08a', '#ffffff'], 120); w.cheer = 1.5; G.gain(1); restart(G, w); } else { bl.y = TOPY; bl.vy = Math.abs(bl.vy); } }
      if (bl.y > BOTY) { if (inGoal) { G.hurt('THEY SCORE!', bl.x, BOTY - 10); restart(G, w); } else { bl.y = BOTY; bl.vy = -Math.abs(bl.vy); } }
      function restart(G2, w2) { w2.ball = { x: 180, y: 343, vx: 0, vy: 0 }; w2.pause = 1.0; w2.kids.forEach((k) => { k.spot = null; k.y += (k.team ? -1 : 1) * 30; }); }
    },
    draw(G, w, b, P) {
      w.calls.forEach((c) => Arcade.ring(b, c.x, c.y, 4 + c.t * 24, '#ffffff'));
      w.kids.forEach((k) => { if (k.spot) { b.shadow(k.spot[0], k.spot[1], 7, 3); P.text(b, '!', k.spot[0] - 2, k.spot[1] - 6, '#ffffff'); } });
      const bl = w.ball;
      const all = w.kids.slice().sort((a, c) => a.y - c.y); let ballDrawn = false;
      const drawBall = () => { b.shadow(bl.x + 2, bl.y + 2, 4, 2); b.disc(bl.x, bl.y - 3, 4, '#f6f6f0', undefined, 0); b.put(bl.x - 1, bl.y - 4, P.ramp('#2a2a34'), 1); b.put(bl.x + 1, bl.y - 2, P.ramp('#2a2a34'), 1); ballDrawn = true; };
      all.forEach((k) => {
        if (!ballDrawn && bl.y < k.y) drawBall();
        b.shadow(k.x, k.y, 7, 2.5);
        P.person(b, k.x, k.y, { h: 36, top: k.team ? '#e04848' : '#3a8ae0', bot: '#f4f4f4', skin: k.skin, hair: k.hair, hairStyle: k.hs, dir: k.dir, walk: k.moving ? k.ph : null, expr: w.cheer > 0 && k.team === 0 ? 'happy' : k.spot ? 'calm' : 'shock', id: G.id(), look: k.dir });
      });
      if (!ballDrawn) drawBall();
    },
    observe(G, w) { return { ball: { x: w.ball.x, y: w.ball.y, vx: w.ball.vx, vy: w.ball.vy }, kids: w.kids.map((k) => ({ x: k.x, y: k.y, team: k.team, spot: !!k.spot })) }; },
    intended(o, f) {
      if (f - last < 50) return { down: false };
      if (f - last === 50) { return { down: false }; }
      const bl = o.ball, mine = o.kids.filter((k) => k.team === 0), spotted = mine.filter((k) => k.spot).length;
      if (spotted >= 2 || f % 2) return { down: false };
      last = f;
      let x, y;
      if (bl.y > 430 && !mine.some((k) => k.spot && k.y > bl.y)) { x = Math.max(130, Math.min(230, bl.x)); y = Math.min(600, bl.y + 50); }        // a keeper between the ball and our goal
      else { x = Math.max(60, Math.min(300, bl.x + (bl.x < 180 ? 30 : -30))); y = Math.max(90, bl.y - 60); }   // an outlet just ahead of the ball
      return { down: true, x, y };
    },
  });
})();
