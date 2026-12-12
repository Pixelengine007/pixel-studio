// LANTERN RIVER (arcade #18): paper lanterns drift down a night river. Swipe on the water to paddle them apart.
// Lanterns that stay touching catch fire, and a burning lantern lights every lantern it touches. Bring lanterns home to the shrine steps.
(function () {
  'use strict';
  const R = 11, TOP = 46, BOT = 600;
  const RD = [
    { gap: 1.0, cur: 46, rocks: 1, goal: 6, time: 28, narrow: 0, pair: 0.4 },
    { gap: 0.9, cur: 50, rocks: 2, goal: 8, time: 28, narrow: 10, pair: 0.45 },
    { gap: 0.8, cur: 54, rocks: 2, goal: 9, time: 28, narrow: 22, pair: 0.5 },
    { gap: 0.72, cur: 58, rocks: 3, goal: 10, time: 28, narrow: 30, pair: 0.55 },
    { gap: 0.66, cur: 62, rocks: 3, goal: 12, time: 30, narrow: 38, pair: 0.6 },
  ];
  const banks = (w, y) => { const n = w.d.narrow, k = Math.sin(y / 90) * 8; return [40 + n + k, 320 - n + k]; };
  let plan = null;
  Arcade.run({
    slug: 'lantern-river', title: 'LANTERN RIVER', sub: 'SWIPE BETWEEN LANTERNS TO PART THE WATER. LANTERNS THAT STAY TOUCHING CATCH FIRE!', lives: 3,
    hint: { type: 'swipe', x: 180, y: 250, x2: 180, y2: 340 },
    setup(G) { return { ls: [], spawn: 0, strokes: [], fireT: 0 }; },
    round(G, w, r) {
      const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.ls = []; w.strokes = []; w.spawn = 0.6; for (let i = 0; i < 4; i++) { const y = 140 + i * 105, [a, c] = banks(w, y); w.ls.push({ x: G.rnd(a + R + 6, c - R - 6), y, vx: 0, vy: 0, touch: 0, fire: 0, ph: G.rand() * 6 }); }
      w.rocks = []; for (let i = 0; i < d.rocks; i++) { const y = 220 + i * 120 + G.rnd(-20, 20), [a, c] = banks(w, y); w.rocks.push({ x: G.rnd(a + 40, c - 40), y, r: G.rnd(12, 17) }); }
    },
    bg(G, w, b, P) {
      P.sky(b, 0, 70, ['#1a2050', '#22285e', '#2c3270']); b.disc(300, 40, 12, '#f8f0c8', 5, 0, 1); b.light(300, 40, 40, 0.8);
      for (let y = 0; y < 640; y++) { const [a, c] = banks(w, y); b.rect(0, y, a, 1, '#2e5a3e', 3); b.rect(c, y, 360 - c, 1, '#2e5a3e', 3); b.rect(a, y, c - a, 1, '#1c3c6e', 3); b.put(a, y, P.ramp('#2e5a3e'), 4); b.put(c - 1, y, P.ramp('#2e5a3e'), 4); }
      for (let i = 0; i < 12; i++) { const y = 70 + i * 50, [a, c] = banks(w, y); P.tree(b, (a - 22) * 0.6 + 6, y + 14, 34, { kind: 'pine', leaf: '#244a3a', trunk: '#3a2a2a' }); P.tree(b, c + 14 + (i % 2) * 10, y + 30, 30, { kind: 'pine', leaf: '#244a3a', trunk: '#3a2a2a' }); }
      for (let i = 0; i < 70; i++) { const y = 60 + (i * 53.7) % 560, [a, c] = banks(w, y), x = a + 10 + (i * 97.3) % Math.max(1, c - a - 30); b.rect(x, y, 6 + (i % 4) * 3, 1, '#1c3c6e', 4); }
      w.rocks.forEach((k) => { b.ell(k.x, k.y + 3, k.r + 3, k.r * 0.6, '#16305a', 2); b.ell(k.x, k.y, k.r, k.r * 0.8, '#6a6e84'); });
      b.rect(96, BOT, 168, 40, '#a88a6a', (px, py) => (py % 10 < 2 ? 2 : 4)); b.rect(80, BOT - 40, 10, 40, '#c83a3a', 3); b.rect(270, BOT - 40, 10, 40, '#c83a3a', 3); b.rect(70, BOT - 46, 220, 7, '#c83a3a', 4); b.rect(76, BOT - 36, 208, 4, '#a82a2a', 3);
      G.ambient = -1;
    },
    update(G, w, dt) {
      const d = w.d, I = G.in;
      w.spawn -= dt; if (w.spawn <= 0) { const [a, c] = banks(w, TOP); const x = G.rnd(a + R + 14, c - R - 14), two = G.rand() < d.pair; w.ls.push({ x: two ? x - 10 : x, y: TOP - 10, vx: 0, vy: 0, touch: 0, fire: 0, ph: G.rand() * 6 }); if (two) w.ls.push({ x: x + 10, y: TOP - 10, vx: 0, vy: 0, touch: 0, fire: 0, ph: G.rand() * 6 }); w.spawn = d.gap * G.rnd(0.7, 1.3) * (two ? 1.6 : 1); }
      if (I.released && I.swipe && I.swipe.len > 10) {          // a paddle stroke pushes every lantern near its path along it
        const s = I.swipe, x0 = I.sx, y0 = I.sy, x1 = I.x, y1 = I.y, L = Math.max(1, s.len), ux = s.dx / L, uy = s.dy / L, pw = Math.min(160, 50 + L * 1.2);
        w.ls.forEach((l) => { const t = Math.max(0, Math.min(1, ((l.x - x0) * ux + (l.y - y0) * uy) / L)), qx = x0 + ux * L * t, qy = y0 + uy * L * t, dd = Math.hypot(l.x - qx, l.y - qy); if (dd < 46) { const f = 1 - dd / 46, side = ((l.x - x0) * uy - (l.y - y0) * ux) >= 0 ? 1 : -1, nx = dd > 0.5 ? (l.x - qx) / dd : uy * side, ny = dd > 0.5 ? (l.y - qy) / dd : -ux * side; l.vx += (nx * 0.9 + ux * 0.25) * pw * f; l.vy += (ny * 0.9 + uy * 0.25) * pw * f * 0.6; } });
        w.strokes.push({ x0, y0, x1, y1, t: 0 }); G.sfx('splash');
      }
      w.strokes.forEach((s) => (s.t += dt)); w.strokes = w.strokes.filter((s) => s.t < 0.6);
      w.ls.forEach((l) => {
        const [a, c] = banks(w, l.y), mid = (a + c) / 2, cur = d.cur * (1 - Math.pow((l.x - mid) / ((c - a) / 2), 2) * 0.5);
        l.vx *= Math.pow(0.25, dt); l.vy *= Math.pow(0.25, dt); l.x += l.vx * dt; l.y += (cur + l.vy) * dt; l.ph += dt * 3;
        if (l.x < a + R) { l.x = a + R; l.vx = Math.abs(l.vx) * 0.5; } if (l.x > c - R) { l.x = c - R; l.vx = -Math.abs(l.vx) * 0.5; }
        w.rocks.forEach((k) => { const dx = l.x - k.x, dy = l.y - k.y, dd = Math.hypot(dx, dy); if (dd < k.r + R) { const o = (k.r + R - dd) / (dd || 1); l.x += dx * o; l.y += dy * o * 0.6; if (dy < 0) l.y -= cur * dt; } });
        if (l.fire > 0) l.fire += dt;
      });
      // touching lanterns push apart, and catch fire if they stay touching
      for (let i = 0; i < w.ls.length; i++) { const p = w.ls[i]; let t = false;
        for (let j = 0; j < w.ls.length; j++) { if (i === j) continue; const q = w.ls[j], dx = p.x - q.x, dy = p.y - q.y, dd = Math.hypot(dx, dy) || 1;
          if (dd < 2 * R + 4) { t = true; if (j > i) { const o = Math.max(0, 2 * R + 1 - dd) / dd * 0.25; p.x += dx * o; p.y += dy * o; q.x -= dx * o; q.y -= dy * o; } if (q.fire > 0 && q.fire < 1.6 && p.fire === 0) { p.fire = 0.01; G.sfx('crash', 1.3); } } }
        p.touch = t ? p.touch + dt : Math.max(0, p.touch - dt * 2);
        if (p.touch > 1.25 && p.fire === 0) { p.fire = 0.01; if (w.fireT <= 0) { G.hurt('FIRE!', p.x, p.y); w.fireT = 2.2; } G.sfx('crash'); }
      }
      w.fireT -= dt;
      w.ls.forEach((l) => { if (l.fire > 0 && G.rand() < 0.5) G.parts.push({ x: l.x + G.rnd(-4, 4), y: l.y - 8, vx: G.rnd(-10, 10), vy: -40, c: G.pick(['#ffd84a', '#ff8a2a', '#ff4a2a']), life: 0.4, s: 2, g: -20 }); });
      w.ls.forEach((l) => { if (l.y > BOT - 4 && l.fire === 0) { l.home = true; G.add(5 * G.round, l.x, BOT - 14); G.gain(1); G.sfx('good'); } });
      w.ls = w.ls.filter((l) => !l.home && l.y < 650 && !(l.fire > 1.6));
    },
    draw(G, w, b, P) {
      w.strokes.forEach((s) => { const k = s.t / 0.6; for (let i = 0; i <= 8; i++) { const x = s.x0 + (s.x1 - s.x0) * i / 8, y = s.y0 + (s.y1 - s.y0) * i / 8; b.ell(x, y, 5 + k * 6, 2 + k * 2, '#5a8ad0', k < 0.5 ? 5 : 4); } });
      w.ls.forEach((l) => {
        const bob = Math.sin(l.ph) * 1.2, x = l.x, y = l.y + bob;
        b.ell(x, y + 10, 10, 3, '#4a6aaa', 4); b.rect(x - 1, y + 13, 3, 6, '#ffcf7a', 3, 0, 1);                                          // its reflection
        if (l.fire > 0) { const k = Math.min(1, l.fire / 1.6); b.ell(x, y, 8 - k * 3, 9 - k * 4, k > 0.7 ? '#4a3a3a' : '#ff6a2a', 4, 0, 1); b.ell(x, y - 6, 4, 7, '#ffd84a', 5, 0, 1); b.light(x, y, 34, 1.4); return; }
        const id = G.id(); b.rect(x - 8, y - 13, 16, 3, '#7a2a2a', 3, id); b.ell(x, y - 1, 10, 11, l.touch > 0.3 ? '#ffb070' : '#ffcf7a', (px, py, nx, ny) => (ny < -0.55 ? 5 : ny < 0.45 ? 4 : 3), id, 1);
        b.rect(x - 8, y + 9, 16, 3, '#7a2a2a', 3, id); b.rect(x - 1, y - 5, 3, 8, '#e8702a', 4, id, 1); b.line(x - 6, y - 1, x + 6, y - 1, '#e8a050', 3, 1, id, 1); b.outline(id, false); b.light(x, y, 22, 1.3);
        if (l.touch > 0.3) P.text(b, '!', x + 8, y - 16, '#ff6a3a');
      });
    },
    observe(G, w) { return { ls: w.ls.map((l) => ({ x: l.x, y: l.y, touch: l.touch, fire: l.fire })), rocks: w.rocks }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (f % 3) return { down: false };
      let best = null, bs = 0; const ls = o.ls.filter((l) => !l.fire && l.y > 50 && l.y < 590);
      ls.forEach((l) => { let near = 99, nx = 0, ny = 0; ls.forEach((q) => { if (q === l) return; const d = Math.hypot(l.x - q.x, l.y - q.y); if (d < near) { near = d; nx = q.x; ny = q.y; } }); o.rocks.forEach((k) => { const d = Math.hypot(l.x - k.x, l.y - k.y) - k.r + 9; if (d < near && l.y < k.y) { near = d; nx = k.x; ny = k.y; } }); const s = (40 - near) + l.touch * 40; if (s > bs) { bs = s; best = { l, nx, ny }; } });
      if (!best || bs < 8) return { down: false };
      const mx = (best.l.x + best.nx) / 2, my = (best.l.y + best.ny) / 2, dx = best.l.x - best.nx, dy = best.l.y - best.ny, dl = Math.hypot(dx, dy) || 1, px = -dy / dl, py = dx / dl; plan = { x0: mx - px * 26, y0: my - py * 26, x1: mx + px * 26, y1: my + py * 26, f0: f };
      return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
})();
