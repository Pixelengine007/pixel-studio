// PIE FIGHT (arcade #150): a pie fight in a bakery. Tap where your pie should land; it flies for a moment, so lead a walker.
// Hit a rival and he is out. Miss, and the pie splats whoever stands nearest: that bystander joins the fight against you.
// A rival raising his pie (!) throws it at you unless your pie reaches him first.
(function () {
  'use strict';
  const PX = 180, PY = 590, ROWS = [268, 362, 456], SIZE = [54, 60, 66];
  const SKINS = ['#e8b48a', '#c88a5a', '#8a5a3a', '#f0c8a0', '#a8704a'], HAIRS = ['#3a2418', '#c89a4a', '#1e1a20', '#8a3a1e', '#d8d0c0'];
  const TOPS = ['#3a7ac8', '#c83a4a', '#3aa86a', '#e0a83a', '#8a4ac8', '#2ab0b8', '#e86aa0'], BOTS = ['#3a3a5a', '#5a3a2a', '#2a4a3a', '#4a4a4a'];
  const RD = [  // per round: rivals kept, bystanders kept, throw gap, wind-up, walking speed, goal, time
    { riv: 2, bys: 4, gap: 4.2, wind: 1.5, walk: 0, goal: 5, time: 30 },
    { riv: 2, bys: 5, gap: 3.8, wind: 1.4, walk: 8, goal: 7, time: 30 },
    { riv: 3, bys: 5, gap: 3.6, wind: 1.3, walk: 14, goal: 9, time: 32 },
    { riv: 3, bys: 6, gap: 3.3, wind: 1.2, walk: 20, goal: 11, time: 32 },
    { riv: 4, bys: 6, gap: 3.1, wind: 1.1, walk: 24, goal: 13, time: 34 },
  ];
  function newGuest(G, w, row, x, rival) {
    const p = { row, x, y: ROWS[row], h: SIZE[row], dir: G.rand() < 0.5 ? -1 : 1, skin: G.pick(SKINS), hair: G.pick(HAIRS), top: G.pick(TOPS), bot: G.pick(BOTS),
      hs: G.pick(['short', 'long', 'bun', 'short', 'cap', 'bald']), rival: !!rival, state: 'idle', t: 0, cd: G.rnd(1.2, 2.6), vx: 0, enter: 0, cream: 0, ph: G.rand() * 6 };
    return p;
  }
  function crowd(G, w) { return w.guests.filter((p) => p.state !== 'gone' && p.state !== 'out'); }
  Arcade.run({
    slug: 'pie-fight', lives: 4, title: 'PIE FIGHT', sub: 'TAP WHERE YOUR PIE SHOULD LAND. EVERY MISS JOINS THE FIGHT. HIT THE ONES WITH A PIE UP FIRST!',
    hint: { type: 'tap', x: 240, y: 300 },
    setup(G) { return { guests: [], pies: [], splats: [], cd: 0, throwT: 0, aim: null, door: 0 }; },
    round(G, w, r) {
      const d = RD[r - 1]; G.goal = d.goal; G.limit = d.time; w.d = d; w.pies = []; w.splats = [];
      w.guests = []; const n = d.riv + d.bys, per = [0, 0, 0], spots = [];
      for (let i = 0; i < n; i++) per[i % 3]++;
      per.forEach((k, row) => { for (let j = 0; j < k; j++) spots.push([row, 40 + (j + 0.5) * (280 / k) + G.rnd(-12, 12)]); });
      for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(G.rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
      spots.forEach((sp, i) => w.guests.push(newGuest(G, w, sp[0], sp[1], i < d.riv)));
    },
    retry(G, w, r) { this.round(G, w, r); },
    bg(G, w, b, P) {
      // the bakery: striped wallpaper, shelves of cakes, a big window, a tiled floor, the counter
      for (let x = 0; x < 360; x += 24) b.rect(x, 0, 24, 300, x % 48 ? '#f0d8b0' : '#e8c89a', 3);
      b.rect(0, 40, 360, 6, '#a86a4a', 3); b.rect(20, 52, 130, 96, '#9ad0e8', 4); b.rect(20, 52, 130, 4, '#ffffff', 4);
      P.house(b, 30, 148, 40, 40, { wall: '#c8a080', roof: '#7a4a6a' }); P.house(b, 90, 148, 50, 52, { wall: '#d8c0a0', roof: '#4a6a9a' });
      b.rect(16, 48, 138, 4, '#7a4a32', 3); b.rect(16, 148, 138, 5, '#7a4a32', 3); b.rect(14, 48, 4, 105, '#7a4a32', 3); b.rect(150, 48, 4, 105, '#7a4a32', 3); b.rect(84, 52, 3, 96, '#7a4a32', 3);
      for (const sy of [78, 128, 178]) {
        b.rect(176, sy, 170, 5, '#8a5a3a', (px, py) => (py === 0 ? 4 : 2));
        for (let i = 0; i < 6; i++) { const cx = 192 + i * 27, cy = sy - 1, c = ['#f4c8d8', '#f8e8c0', '#c87a4a', '#f4f0e8', '#e88aa0', '#f0d080'][(i + sy) % 6]; b.ell(cx, cy - 7, 10, 8, c, (px, py, nx, ny) => (ny < -0.4 ? 5 : ny < 0.3 ? 4 : 2)); b.rect(cx - 10, cy - 7, 21, 7, c, (px, py) => (py < 2 ? 4 : 3)); b.put(cx, cy - 16, P.ramp('#e83a4a'), 4); b.put(cx + 1, cy - 16, P.ramp('#e83a4a'), 3); }
      }
      b.rect(0, 210, 360, 300, '#c8b090', 3);
      for (let y = 214; y < 510; y += 20) for (let x = (y / 20) % 2 ? 0 : 20; x < 360; x += 40) b.rect(x, y, 20, 20, '#a89070', 3);
      b.rect(0, 210, 360, 4, '#8a6a4a', 2);
      b.rect(0, 520, 360, 120, '#8a5a3a', (px, py) => (py < 4 ? 5 : py < 10 ? 4 : 3)); b.rect(0, 540, 360, 3, '#6a4030', 2);
      for (let x = 10; x < 360; x += 70) b.rect(x, 560, 50, 60, '#7a4a32', (px, py) => (px < 2 || py < 2 ? 4 : 3));
    },
    update(G, w, dt) {
      const d = w.d, I = G.in; w.cd -= dt; w.throwT -= dt;
      // aim and throw: the pie goes where the finger is lifted
      w.aim = I.down ? [I.x, I.y] : null;
      if (I.released && w.cd <= 0 && I.y > 60 && I.y < 520) {
        const tx = I.x, ty = I.y, dist = Math.hypot(tx - PX, ty - (PY - 40)), T = 0.32 + dist / 1100;
        w.pies.push({ x0: PX + 10, y0: PY - 46, tx, ty, t: 0, T, mine: true }); w.cd = 0.3; w.throwT = 0.25; G.sfx('whoosh');
      }
      // guests
      const live = crowd(G, w); let rivals = live.filter((p) => p.rival && p.state !== 'splat').length;
      live.forEach((p) => {
        p.t += dt; p.ph += dt * 6;
        if (p.state === 'splat') { p.cream -= dt; if (p.t > 1.1) { p.state = 'leave'; p.dir = p.x < 180 ? -1 : 1; } return; }
        if (p.state === 'leave') { p.x += p.dir * 70 * dt; if (p.x < -30 || p.x > 390) p.state = 'gone'; return; }
        if (p.enter > 0) { p.enter -= dt; p.x += p.dir * 60 * dt; return; }
        const sp = p.rival ? d.walk : 10;
        if (sp > 0) { p.x += p.dir * sp * dt; if (p.x < 26) p.dir = 1; if (p.x > 334) p.dir = -1; p.walking = true; } else p.walking = false;
        if (p.rival) {
          if (p.state === 'idle') { p.cd -= dt; if (p.cd <= 0) { p.state = 'wind'; p.t = 0; G.sfx('tick'); } }
          else if (p.state === 'wind' && p.t >= d.wind) {
            p.state = 'idle'; p.cd = d.gap * (0.8 + G.rand() * 0.4); p.t = 0;
            w.pies.push({ x0: p.x, y0: p.y - p.h * 0.8, tx: PX + G.rnd(-6, 6), ty: PY - 40, t: 0, T: 0.6, mine: false }); G.sfx('whoosh', 0.8);
          }
        }
      });
      // pies in the air
      w.pies.forEach((pie) => {
        pie.t += dt; if (pie.t < pie.T) return; pie.done = true;
        if (!pie.mine) { G.hurt('SPLAT!', PX, PY - 40); w.splats.push({ x: PX, y: PY - 48, t: 0, big: 1 }); G.sfx('splat'); return; }
        let best = null, bd = 30;
        crowd(G, w).forEach((p) => { if (p.state === 'splat' || p.state === 'leave' || p.enter > 0) return; const dd = Math.hypot(p.x - pie.tx, (p.y - p.h * 0.55) - pie.ty) * (pie.ty > p.y + 6 ? 2 : 1); if (dd < bd) { bd = dd; best = p; } });
        G.sfx('splat');
        if (!best) { w.splats.push({ x: pie.tx, y: pie.ty, t: 0 }); G.burst(pie.tx, pie.ty, 8, ['#fff6ea', '#f4c8d8'], 60); return; }
        best.cream = 1.2; G.burst(best.x, best.y - best.h * 0.8, 14, ['#fff6ea', '#f4c8d8', '#ffe0a0'], 90);
        if (best.rival) {
          best.state = 'splat'; best.t = 0; G.add(10 * G.round, best.x, best.y - best.h - 6); G.gain(1); G.shake(2, 0.12);
        } else { best.rival = true; best.state = 'idle'; best.cd = 0.6 + G.rand(); G.float('JOINS!', best.x, best.y - best.h - 6, '#ff8a6a'); G.sfx('alarm'); }
      });
      w.pies = w.pies.filter((p) => !p.done);
      w.splats.forEach((s) => (s.t += dt)); w.splats = w.splats.filter((s) => s.t < 1.4);
      // keep the room full: an angry bystander takes a side, new guests come in at the doors
      w.door -= dt; rivals = crowd(G, w).filter((p) => p.rival && p.state !== 'splat' && p.state !== 'leave').length;
      if (rivals < d.riv && w.door <= 0) { const bys = crowd(G, w).filter((p) => !p.rival && p.enter <= 0); if (bys.length) { const p = G.pick(bys); p.rival = true; p.cd = 1 + G.rand(); G.float('GRR!', p.x, p.y - p.h - 6, '#ff8a6a'); } w.door = 1.2; }
      if (crowd(G, w).filter((p) => !p.rival).length < d.bys && w.door <= 0) { const row = Math.floor(G.rand() * 3), left = G.rand() < 0.5, p = newGuest(G, w, row, left ? -20 : 380, false); p.dir = left ? 1 : -1; p.enter = 0.9; w.guests.push(p); w.door = 0.8; }
      w.guests = w.guests.filter((p) => p.state !== 'gone');
    },
    draw(G, w, b, P) {
      const sorted = crowd(G, w).slice().sort((a, c) => a.y - c.y);
      sorted.forEach((p) => {
        b.shadow(p.x, p.y, p.h * 0.28, 3);
        const wind = p.state === 'wind', splat = p.state === 'splat', id = G.id();
        const arms = wind ? { l: [0.3, 0.3], r: [Math.PI * 0.95, 0.4] } : splat ? { l: [2.4, 0.4], r: [2.4, 0.4] } : undefined;
        const r = P.person(b, p.x, p.y, { h: p.h, skin: p.skin, hair: p.hair, hairStyle: p.hs, top: p.top, bot: p.bot, dir: p.state === 'leave' ? p.dir : p.x < PX ? 1 : -1,
          expr: splat ? 'shock' : p.rival ? 'angry' : 'happy', walk: p.walking || p.enter > 0 || p.state === 'leave' ? p.ph : null, arms, id, blink: Math.sin(p.ph * 0.7) > 0.97, lean: splat ? -0.4 : 0 });
        if (p.rival && !splat && p.state !== 'leave') {                     // the pie in his hand
          const hx = wind ? r.hand[0] : r.hand[0], hy = wind ? r.hand[1] - 3 : r.hand[1];
          b.ell(hx, hy, 6, 2.5, '#c8c8d0', 3); b.ell(hx, hy - 2, 5, 2.5, '#fff6ea', (px, py, nx, ny) => (ny < 0 ? 5 : 4));
          if (wind) { P.big(b, '!', p.x, p.y - p.h - 26, 18, '#ff4a3a'); }
        }
        if (p.cream > 0) { const [hx, hy] = r.head; b.ell(hx, hy + 1, r.r * 1.05, r.r * 0.9, '#fff6ea', (px, py, nx, ny) => (ny < -0.3 ? 5 : 4)); b.disc(hx + 3, hy + r.r, 2.5, '#fff6ea', 4); b.disc(hx - 4, hy + r.r * 1.3, 2, '#fff6ea', 4); }
      });
      // splats on the floor and walls
      w.splats.forEach((s) => { const k = s.big ? 10 : 6; b.ell(s.x, s.y, k + 2, k * 0.5, '#fff6ea', 4); b.disc(s.x - k, s.y - 1, 2, '#fff6ea', 4); b.disc(s.x + k + 1, s.y + 1, 2, '#f4c8d8', 4); });
      // the baker behind the counter
      const throwing = w.throwT > 0, id = G.id();
      const me = P.person(b, PX, PY, { h: 62, skin: '#f0c8a0', hair: '#5a3a24', top: '#f6f2ea', bot: '#3a3a5a', dir: 1, expr: G.lives < 2 ? 'shock' : 'happy', id,
        arms: throwing ? { l: [0.4, 0.3], r: [Math.PI * 0.82, -0.2] } : { l: [0.3, 0.5], r: [0.5, 1.4] },
        hat: (bb, hx, hy, rr, iid) => { bb.ell(hx, hy - rr * 1.1, rr * 1.05, rr * 0.75, '#ffffff', undefined, iid); bb.rect(hx - rr * 0.8, hy - rr * 0.85, rr * 1.6, rr * 0.5, '#ffffff', 4, iid); } });
      b.rect(0, PY - 12, 360, 3, '#6a4030', 2);
      if (!throwing && w.cd <= 0) { b.ell(me.hand[0] + 4, me.hand[1] - 2, 6, 2.5, '#c8c8d0', 3); b.ell(me.hand[0] + 4, me.hand[1] - 4, 5, 2.5, '#fff6ea', 5); }
      // pies in flight: an arc with a shadow on the floor
      w.pies.forEach((pie) => {
        const k = pie.t / pie.T, x = pie.x0 + (pie.tx - pie.x0) * k, yl = pie.y0 + (pie.ty - pie.y0) * k, y = yl - Math.sin(k * Math.PI) * (pie.mine ? 60 : 50);
        b.shadow(x, yl + 18, 5, 2); b.ell(x, y, 6, 3, '#c8c8d0', 3); b.ell(x, y - 2, 5, 2.5, '#fff6ea', 5);
      });
      if (w.aim) { P.Buf && Arcade.ring(b, w.aim[0], w.aim[1], 7, '#ffffff'); }
    },
    observe(G, w) {
      return { cd: w.cd, guests: crowd(G, w).filter((p) => p.state !== 'splat' && p.state !== 'leave' && p.enter <= 0).map((p) => ({ x: p.x, y: p.y - p.h * 0.55, vx: (p.rival ? w.d.walk : 10) * p.dir, rival: p.rival, wind: p.state === 'wind' ? p.t : -1 })) };
    },
    intended(o, f) {
      const rivals = o.guests.filter((g) => g.rival); if (!rivals.length || o.cd > 0) return { down: false };
      rivals.sort((a, c) => (c.wind - a.wind) || (c.y - a.y)); const g = rivals[0];
      const T = 0.32 + Math.hypot(g.x - PX, g.y - (PY - 40)) / 1100; let x = g.x + g.vx * T; if (x < 26 || x > 334) x = g.x - g.vx * T * 0.3;
      return { down: f % 2 === 0, x, y: g.y };
    },
  });
})();
