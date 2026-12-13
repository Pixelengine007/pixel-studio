// BRICK TOSS (arcade #137): builders throw bricks up the scaffold. Swipe up: a longer swipe throws harder.
// The brick must stop right at the catcher's hands: too hard and it flies over the roof, too soft and it drops on the foreman.
(function () {
  'use strict';
  const PX = 180, PY = 572, GR = 560, LEVELS = [470, 380, 290, 200];
  const RD = [
    { goal: 5, time: 28, lv: [0, 1], move: 0 }, { goal: 6, time: 28, lv: [0, 1, 2], move: 0 }, { goal: 6, time: 30, lv: [1, 2, 3], move: 40 },
    { goal: 7, time: 30, lv: [1, 2, 3], move: 55 }, { goal: 7, time: 30, lv: [2, 3], move: 70 },
  ];
  const vOf = (L) => Math.max(0, Math.min(820, 220 + L * 3.2));
  let plan = null;
  Arcade.run({
    slug: 'brick-toss', title: 'BRICK TOSS', sub: 'SWIPE UP TO TOSS A BRICK TO THE BUILDER ABOVE. LONGER SWIPE, HARDER TOSS. TOO SOFT AND IT DROPS ON THE FOREMAN!', lives: 3,
    hint: { type: 'swipe', x: 200, y: 560, x2: 200, y2: 470 },
    setup(G) { return { br: null, c: null }; },
    round(G, w, r) { const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.br = null; this.newCatcher(G, w); },
    newCatcher(G, w) { const lv = G.pick(w.d.lv); w.c = { lv, y: LEVELS[lv], x: w.d.move ? G.rnd(120, 240) : PX, dir: G.rand() < 0.5 ? -1 : 1, catchT: 0 }; },
    bg(G, w, b, P) {
      P.sky(b, 40, 560, ['#6ab8e8', '#78c0ea', '#88c8ee', '#98d0f0', '#a8d8f2']); P.cloud(b, 70, 110, 60); P.cloud(b, 300, 70, 50);
      b.rect(40, 150, 280, 410, '#c8644a', (px, py) => ((py % 12) < 1 ? 2 : 3)); for (let y = 150; y < 560; y += 12) for (let x = 40 + ((y / 12) % 2) * 12; x < 320; x += 24) b.rect(x, y, 1, 12, '#a84a3a', 2);
      for (let i = 0; i < 4; i++) { const y = 170 + i * 92; b.rect(80, y, 40, 50, '#3a4a6a', 2); b.rect(240, y, 40, 50, '#3a4a6a', 2); }
      LEVELS.forEach((y) => { b.rect(20, y, 320, 6, '#b88a5a', (px, py) => (py < 2 ? 4 : 3)); }); [24, 334].forEach((x) => b.rect(x, 190, 4, 380, '#8a8a9a', 3));
      for (let y = 210; y < 560; y += 90) b.line(28, y, 334, y + 80, '#8a8a9a', 2, 1);
      P.ground(b, 560, 640, '#8a7a5a', 2, 10); b.rect(250, 548, 50, 14, '#c86a4a', 3); b.rect(256, 538, 38, 10, '#c86a4a', 4);
    },
    update(G, w, dt) {
      const d = w.d, I = G.in, c = w.c;
      if (d.move) { c.x += c.dir * d.move * dt; if (c.x < 110) c.dir = 1; if (c.x > 250) c.dir = -1; }
      if (c.catchT > 0) { c.catchT -= dt; if (c.catchT <= 0) this.newCatcher(G, w); }
      if (!w.br && I.released && I.swipe && I.swipe.dy < -18) { w.br = { x: PX, y: PY - 50, vy: -vOf(-I.swipe.dy), spin: 0 }; G.sfx('whoosh'); }
      const b2 = w.br; if (!b2) return;
      b2.vy += 900 * dt; b2.y += b2.vy * dt; b2.spin += dt * 10;
      const hands = c.y - 50;
      if (b2.vy > -60 && !b2.judged && b2.y < hands + 30) {                                // the brick stops near the top of its flight
        if (Math.abs(b2.y - hands) < 18 && Math.abs(c.x - PX) < 26 && c.catchT <= 0) { b2.judged = true; w.br = null; c.catchT = 0.6; G.add((20 - Math.round(Math.abs(b2.y - hands))) * G.round, c.x, hands - 20); G.gain(1); G.sfx('good'); G.float(Math.abs(b2.y - hands) < 6 ? 'PERFECT!' : 'GOT IT!', c.x, hands - 34, '#9ad0ff'); return; }
      }
      if (b2.y < 40) { w.br = null; G.callout('TOO HARD!', '#ffb07a'); G.sfx('fail'); return; }
      if (b2.vy > 0 && b2.y > PY - 50) { w.br = null; G.burst(PX + 30, PY - 60, 14, ['#c8644a', '#e8a080'], 90); G.hurt('ON THE FOREMAN!', PX + 30, PY - 60); G.sfx('thud'); }
    },
    draw(G, w, b, P) {
      const c = w.c, I = G.in;
      P.person(b, c.x, c.y, { h: 54, top: '#f08a2a', bot: '#3a4a6a', skin: '#e0a878', hair: '#3a2418', dir: c.x < PX ? 1 : -1, expr: c.catchT > 0 ? 'happy' : 'calm', id: G.id(),
        arms: { l: [2.7, 0.2], r: [2.7, 0.2] }, hat: (bb, hx, hy, r, id) => { bb.ell(hx, hy - r * 0.7, r * 1.1, r * 0.6, '#ffd030', undefined, id); bb.rect(hx - r * 1.3, hy - r * 0.55, r * 2.6, 2, '#ffd030', 3, id); } });
      if (c.catchT > 0) { b.rect(c.x - 8, c.y - 66, 16, 8, '#c8644a', 4); }
      P.person(b, PX + 32, PY, { h: 58, top: '#ffffff', bot: '#3a3a5a', skin: '#c88a5a', hair: '#1e1a20', dir: -1, expr: w.br && w.br.vy > 0 ? 'shock' : 'calm', id: G.id(),
        hat: (bb, hx, hy, r, id) => { bb.ell(hx, hy - r * 0.7, r * 1.1, r * 0.6, '#ffffff', undefined, id); bb.rect(hx - r * 1.3, hy - r * 0.55, r * 2.6, 2, '#ffffff', 4, id); } });
      P.person(b, PX - 4, PY, { h: 60, top: '#3a7ac8', bot: '#5a4a3a', skin: '#e8b48a', hair: '#8a4a1e', dir: 1, expr: 'happy', id: G.id(), arms: w.br ? { l: [0.3, 0.3], r: [3.0, 0] } : { l: [0.3, 0.4], r: [1.2, 1.2] },
        hat: (bb, hx, hy, r, id) => { bb.ell(hx, hy - r * 0.7, r * 1.1, r * 0.6, '#ffd030', undefined, id); bb.rect(hx - r * 1.3, hy - r * 0.55, r * 2.6, 2, '#ffd030', 3, id); } });
      if (w.br) { const k = w.br; b.rect(k.x - 8, k.y - 4, 16, 8, '#c8644a', (px, py) => (py < 2 ? 4 : 3)); b.rect(k.x - 8, k.y + 3, 16, 1, '#8a3a2a', 2); }
      else if (I.down && I.dy < -10) { const v = vOf(-I.dy), apex = PY - 50 - v * v / 1800; for (let y = PY - 60; y > apex; y -= 8) b.rect(PX - 1, y, 2, 3, '#ffffff', 5, 0, 1); b.rect(PX - 6, Math.max(44, apex), 12, 2, '#ffffff', 5, 0, 1); }
      Arcade.ring(b, c.x, c.y - 50, 9, '#ffffff');
    },
    observe(G, w) { return { why: G.callT > 0.9 ? G.callTxt : '', cx: w.c.x, cy: w.c.y, dir: w.c.dir, move: w.d.move, busy: !!w.br || w.c.catchT > 0 }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: PX, y: p.y1 }; } return { down: true, x: PX, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (o.busy) return { down: false };
      const h = (PY - 50) - (o.cy - 50), v = Math.sqrt(1800 * h), L = (v - 220) / 3.2, tA = v / 900 + 4 / 60;
      let x = o.cx, dir = o.dir; for (let t = 0; t < tA; t += 1 / 60) { x += dir * o.move / 60; if (x < 110) dir = 1; if (x > 250) dir = -1; }
      if (Math.abs(x - PX) > 8) return { down: false };
      plan = { y0: 560, y1: 560 - L, f0: f }; return { down: true, x: PX, y: 560 };
    },
  });
})();
