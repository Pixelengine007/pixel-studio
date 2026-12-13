// BOOMERANG (arcade #124): swipe up to throw a boomerang into the orchard; it knocks down every fruit on its loop and curves back.
// Tap when it comes back to catch it, or it bonks you. Leave the rotten brown fruit alone, and watch for the birds.
(function () {
  'use strict';
  const PX = 180, PY = 560, FLY = 1.7;
  const RD = [
    { goal: 5, time: 26, fruit: 10, rot: 0, birds: 0 }, { goal: 6, time: 26, fruit: 11, rot: 2, birds: 0 }, { goal: 7, time: 26, fruit: 12, rot: 3, birds: 1 },
    { goal: 8, time: 26, fruit: 13, rot: 4, birds: 2 }, { goal: 9, time: 28, fruit: 14, rot: 5, birds: 2 },
  ];
  const TREES = [[70, 250], [180, 200], [290, 250]];
  let plan = null, waitCatch = false;
  function boomAt(b, t) { const k = Math.sin(Math.PI * t), s = Math.sin(2 * Math.PI * t) * 0.38; return [PX + b.D * (k * b.ux + s * -b.uy), PY - 30 + b.D * (k * b.uy + s * b.ux)]; }
  Arcade.run({
    slug: 'boomerang', lives: 3, title: 'BOOMERANG', sub: 'SWIPE UP TO THROW. IT KNOCKS DOWN FRUIT ON ITS LOOP AND COMES BACK: TAP TO CATCH IT! SKIP THE ROTTEN ONES.',
    hint: { type: 'swipe', x: 180, y: 520, x2: 150, y2: 380 },
    setup(G) { return { fruit: [], falling: [], birds: [], b: null }; },
    round(G, w, r) {
      const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.b = null; w.falling = []; w.fruit = []; w.birds = [];
      for (let i = 0; i < d.fruit; i++) this.addFruit(G, w, i < d.rot);
      for (let i = 0; i < d.birds; i++) w.birds.push({ x: G.rnd(0, 360), y: G.rnd(280, 380), dir: G.rand() < 0.5 ? -1 : 1, sp: G.rnd(40, 70), t: G.rand() * 6 });
    },
    addFruit(G, w, rot) { const tr = G.pick(TREES), a = G.rand() * 6.28, r = G.rnd(10, 46); w.fruit.push({ x: tr[0] + Math.cos(a) * r * 1.2, y: tr[1] - 30 + Math.sin(a) * r * 0.7, rot, kind: G.pick(['apple', 'orange', 'pear']), sw: G.rand() * 6 }); },
    bg(G, w, b, P) {
      P.sky(b, 40, 330, ['#7ac8f0', '#8ad0f2', '#9ad8f4', '#b0e0f4']); P.cloud(b, 90, 90, 60); P.cloud(b, 280, 130, 50);
      P.ridge(b, 330, 40, 11, '#7ab86a', 3, 0.015); P.ground(b, 330, 640, '#6ab450', 4, 26);
      TREES.forEach(([x, y]) => { b.tube(x, y + 110, x, y + 20, 7, 5, '#7a5034'); b.disc(x - 34, y - 20, 34, '#3e8a3a'); b.disc(x + 34, y - 22, 32, '#3e8a3a'); b.disc(x, y - 50, 40, '#4a9a42'); b.disc(x, y - 10, 36, '#448e3e'); });
      b.rect(40, 600, 280, 6, '#8a6a4a', 3);
    },
    update(G, w, dt) {
      const d = w.d, I = G.in;
      w.birds.forEach((bd) => { bd.t += dt; bd.x += bd.dir * bd.sp * dt; bd.y += Math.sin(bd.t * 2) * 10 * dt; if (bd.x < -20) { bd.x = 380; } if (bd.x > 380) bd.x = -20; });
      if (!w.b && I.released && I.swipe && I.swipe.len > 30 && I.swipe.dy < -10) {
        const s = I.swipe, L = s.len; w.b = { ux: s.dx / L, uy: s.dy / L, D: Math.max(160, Math.min(420, L * 2.4)), t: 0, hit: new Set(), caught: false }; G.sfx('whoosh');
      } else if (w.b && I.pressed && w.b.t > 0.6) {
        const [bx, by] = boomAt(w.b, w.b.t); if (Math.hypot(bx - PX, by - (PY - 30)) < 76) { G.add(5 * G.round, PX, PY - 70); G.float('CATCH!', PX, PY - 84, '#9ad0ff'); G.sfx('pop'); w.b = null; }
      }
      if (w.b) {
        const bm = w.b; bm.t += dt / FLY; const [bx, by] = boomAt(bm, Math.min(1, bm.t));
        if (G.rand() < 0.6) G.parts.push({ x: bx, y: by, vx: 0, vy: 0, c: '#fff4c0', life: 0.25, s: 1, g: 0 });
        w.fruit.forEach((f) => { if (!f.down && Math.hypot(f.x - bx, f.y - by) < (f.rot ? 13 : 18)) { f.down = true; w.falling.push({ x: f.x, y: f.y, vy: -30, vx: G.rnd(-20, 20), f }); if (f.rot) { G.float('YUCK!', f.x, f.y - 10, '#b08a5a'); G.sfx('splat'); G.hurt('ROTTEN!', f.x, f.y); } else { G.add(10 * G.round, f.x, f.y - 10); G.gain(1); G.sfx('good'); } } });
        w.birds.forEach((bd) => { if (Math.hypot(bd.x - bx, bd.y - by) < 16 && !bd.hit) { bd.hit = 0.6; bd.dir *= -1; bm.t = Math.max(bm.t, 0.5); G.burst(bd.x, bd.y, 10, ['#ffffff', '#c8c8d0'], 80); G.float('SQUAWK!', bd.x, bd.y - 12, '#ffffff'); G.sfx('chirp'); } });
        if (bm.t >= 1) { w.b = null; G.hurt('BONK!', PX, PY - 50); G.sfx('thud'); }
      }
      w.birds.forEach((bd) => { if (bd.hit) { bd.hit -= dt; if (bd.hit <= 0) bd.hit = 0; } });
      w.fruit = w.fruit.filter((f) => !f.down);
      while (!w.b && w.fruit.length < d.fruit) this.addFruit(G, w, w.fruit.filter((f) => f.rot).length < d.rot && G.rand() < 0.5);
      w.falling.forEach((fl) => { fl.vy += 500 * dt; fl.x += fl.vx * dt; fl.y += fl.vy * dt; if (fl.y > 590) { fl.y = 590; fl.vy *= -0.35; fl.vx *= 0.6; fl.rest = (fl.rest || 0) + dt; } }); w.falling = w.falling.filter((fl) => !(fl.rest > 1.5));
    },
    draw(G, w, b, P) {
      const fruitDraw = (x, y, f) => { const c = f.rot ? '#8a6a3a' : f.kind === 'apple' ? '#e03a3a' : f.kind === 'orange' ? '#f08a2a' : '#c8d84a'; b.line(x, y - 7, x + 1, y - 11, '#5a3a24', 2, 1); b.disc(x, y, 6, c); if (f.rot) { b.put(x - 2, y - 1, P.ramp('#4a3a2a'), 1); b.put(x + 2, y + 2, P.ramp('#4a3a2a'), 1); } else b.ell(x + 3, y - 4, 2, 1.4, '#3a8a3a', 3); };
      w.fruit.forEach((f) => { f.sw += 0.03; fruitDraw(f.x + Math.sin(f.sw) * 1.2, f.y, f); });
      w.falling.forEach((fl) => fruitDraw(fl.x, fl.y, fl.f));
      w.birds.forEach((bd) => P.bird(b, bd.x, bd.y, { dir: bd.dir, flap: bd.t * 14, body: '#4a4a5a', wing: '#2a2a34', head: '#4a4a5a', beak: '#f0b030', id: G.id() }));
      const coming = w.b && w.b.t > 0.6;
      const me = P.person(b, PX, PY, { h: 60, top: '#e0a02a', bot: '#3a5a8a', skin: '#c88a5a', hair: '#2a1e18', dir: 1, expr: coming ? 'shock' : 'happy', id: G.id(), arms: w.b ? { l: [0.4, 0.3], r: coming ? [2.6, 0.3] : [0.3, 0.4] } : { l: [0.3, 0.4], r: [2.2, 0.6] } });
      const boom = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); b.line(x - c * 9 - s * 4, y - s * 9 + c * 4, x, y, '#c8843a', 4, 3); b.line(x, y, x + c * 9 - s * 4, y + s * 9 + c * 4, '#a8682a', 3, 3); };
      if (w.b) { const [bx, by] = boomAt(w.b, Math.min(1, w.b.t)); boom(bx, by, w.b.t * 40); if (coming) Arcade.ring(b, PX, PY - 30, 30 + Math.sin(G.t * 20) * 3, '#9ad0ff'); }
      else boom(me.hand[0], me.hand[1] - 4, 0.6);
    },
    observe(G, w) { let dist = 999; if (w.b) { const [bx, by] = boomAt(w.b, Math.min(1, w.b.t)); dist = Math.hypot(bx - PX, by - (PY - 30)); } return { why: G.callT > 0.9 ? G.callTxt : '', b: w.b ? { t: w.b.t, dist } : null, fruit: w.fruit.filter((f) => !f.rot).map((f) => ({ x: f.x, y: f.y })), rot: w.fruit.filter((f) => f.rot).map((f) => ({ x: f.x, y: f.y })) }; },
    intended(o, f) {
      if (o.b) { plan = null; if (o.b.t > 0.6 && o.b.dist < 56 && !waitCatch) { waitCatch = true; return { down: true, x: PX, y: PY }; } if (waitCatch) { waitCatch = false; return { down: false }; } return { down: false }; }
      waitCatch = false;
      if (plan) { const k = (f - plan.f0) / 6; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      let best = null, bs = -1;
      for (let a = -1.25; a <= 1.25; a += 0.05) for (const D of [180, 240, 300, 360, 420]) {
        const bb = { ux: Math.sin(a), uy: -Math.cos(a), D }; let sc = 0, bad = 0;
        for (let i = 1; i < 40; i++) { const [x, y] = boomAt(bb, i / 40); o.fruit.forEach((fr) => { if (Math.hypot(fr.x - x, fr.y - y) < 14) sc++; }); o.rot.forEach((fr) => { if (Math.hypot(fr.x - x, fr.y - y) < 20) bad++; }); }
        if (!bad && sc > bs) { bs = sc; best = { a, D }; }
      }
      if (!best) best = { a: 0, D: 160 };
      const L = best.D / 2.4; plan = { x0: PX, y0: 540, x1: PX + Math.sin(best.a) * L, y1: 540 - Math.cos(best.a) * L, f0: f };
      return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
})();
