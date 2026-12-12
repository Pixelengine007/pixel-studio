// DUST BUNNIES (arcade #8): swipe to sweep dust bunnies under the bed. Bunnies that touch merge into a bigger one,
// and a big one is too fat for the gap: it rolls back at you over the clean floor. A long swipe through a big one puffs it apart.
(function () {
  'use strict';
  const BED_Y = 128, BOT = 612;
  const RD = [
    { goal: 8, time: 30, gap: 1.05, drift: 11 }, { goal: 9, time: 30, gap: 0.95, drift: 13 }, { goal: 10, time: 30, gap: 0.85, drift: 15 },
    { goal: 11, time: 30, gap: 0.78, drift: 17 }, { goal: 12, time: 30, gap: 0.72, drift: 19 },
  ];
  const rad = (s) => 8 + s * 4;
  let plan = null;
  Arcade.run({
    slug: 'dust-bunnies', title: 'DUST BUNNIES', sub: 'SWIPE TO SWEEP THEM UNDER THE BED. TWO THAT TOUCH BECOME ONE BIG ONE THAT ROLLS AT YOU. SWIPE THROUGH IT HARD!', lives: 3,
    hint: { type: 'swipe', x: 180, y: 420, x2: 180, y2: 300 },
    setup(G) { return { bs: [], spawn: 0, strokes: [], dust: [] }; },
    round(G, w, r) { const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.bs = []; w.dust = []; w.spawn = 0.2; for (let i = 0; i < 3; i++) w.bs.push(this.mk(G, 80 + i * 100, 300 + G.rnd(-40, 80), 1)); },
    mk(G, x, y, s) { return { x, y, s, vx: 0, vy: 0, ph: G.rand() * 6, blink: 0, wx: G.rnd(-1, 1), wy: G.rnd(-1, 1) }; },
    bg(G, w, b, P) {
      for (let y = 40; y < 640; y += 22) b.rect(0, y, 360, 22, (y / 22) % 2 ? '#c89060' : '#c08658', (px, py) => (py === 0 ? 2 : py === 1 ? 4 : 3));
      for (let y = 40; y < 640; y += 22) for (let x = ((y / 22) % 3) * 70; x < 360; x += 210) b.rect(x, y, 1, 22, '#8a5a3a', 2);
      b.ell(180, 400, 120, 70, '#7a5ab0', (px, py, nx, ny) => (nx * nx + ny * ny > 0.8 ? 2 : 3)); b.ell(180, 400, 96, 52, '#8a6ac0', 3);
      b.rect(30, 40, 300, 70, '#e8e4f0', (px, py) => (py < 4 ? 5 : py < 50 ? 4 : 3)); b.rect(30, 40, 300, 10, '#c8b0e8', 4);
      b.rect(30, 108, 300, 22, '#2a1e30', (px, py) => (py < 3 ? 1 : 0)); b.rect(22, 40, 10, 96, '#8a5a3a', 3); b.rect(328, 40, 10, 96, '#8a5a3a', 3);
      b.ell(120, 64, 34, 14, '#ffffff', 4); b.ell(240, 64, 34, 14, '#ffffff', 4);
      b.ell(52, 560, 14, 7, '#e86a8a', 3); b.ell(70, 570, 14, 7, '#e86a8a', 3); b.rect(300, 540, 30, 60, '#5aa0d0', (px) => (px > 24 ? 2 : 3));
    },
    update(G, w, dt) {
      const d = w.d, I = G.in;
      w.spawn -= dt; if (w.spawn <= 0) { const left = G.rand() < 0.5; w.bs.push(this.mk(G, left ? 16 : 344, G.rnd(220, 540), 1)); w.bs[w.bs.length - 1].vx = left ? 50 : -50; w.spawn = d.gap * G.rnd(0.8, 1.2); }
      if (I.released && I.swipe && I.swipe.len > 12) {
        const s = I.swipe, x0 = I.sx, y0 = I.sy, L = s.len, ux = s.dx / L, uy = s.dy / L, pw = Math.min(150, 40 + L * 0.9);
        const add = [];
        w.bs.forEach((bn) => {
          const t = Math.max(0, Math.min(1, ((bn.x - x0) * ux + (bn.y - y0) * uy) / L)), dd = Math.hypot(bn.x - (x0 + ux * L * t), bn.y - (y0 + uy * L * t));
          if (dd < rad(bn.s) + 26) {
            if (bn.s >= 2 && L > 70 && dd < rad(bn.s) + 6) { bn.gone = true; for (let k = 0; k < bn.s; k++) { const n = this.mk(G, bn.x + G.rnd(-8, 8), bn.y + G.rnd(-8, 8), 1); const a = G.rand() * 6.28; n.vx = Math.cos(a) * 90 + ux * 60; n.vy = Math.sin(a) * 90 + uy * 60; add.push(n); } G.burst(bn.x, bn.y, 16, ['#b8b0c0', '#e0dce8'], 90); G.float('POOF!', bn.x, bn.y - 20, '#e0dce8'); G.sfx('pop'); }
            else { const f = 1 - dd / (rad(bn.s) + 26); bn.vx += ux * pw * f / bn.s; bn.vy += uy * pw * f / bn.s; }
          }
        });
        w.bs = w.bs.filter((bn) => !bn.gone).concat(add); w.strokes.push({ x0, y0, x1: I.x, y1: I.y, t: 0 }); G.sfx('whoosh');
      }
      w.strokes.forEach((s) => (s.t += dt)); w.strokes = w.strokes.filter((s) => s.t < 0.4);
      w.bs.forEach((bn) => {
        bn.ph += dt * 5; if (G.rand() < dt * 0.5) { bn.wx = G.rnd(-1, 1); bn.wy = G.rnd(-1, 1); }
        if (bn.s >= 3) { bn.vy += (14 + bn.s * 6 - bn.vy) * dt * 1.5; if (G.rand() < dt * 8) w.dust.push({ x: bn.x + G.rnd(-6, 6), y: bn.y + rad(bn.s) - 2, t: 0 }); }
        else { bn.vx += bn.wx * d.drift * dt; bn.vy += bn.wy * d.drift * dt; }
        bn.vx *= Math.pow(0.3, dt); bn.vy *= Math.pow(0.3, dt); bn.x += bn.vx * dt; bn.y += bn.vy * dt;
        const r = rad(bn.s); if (bn.x < r + 4) { bn.x = r + 4; bn.vx = Math.abs(bn.vx) * 0.5; } if (bn.x > 356 - r) { bn.x = 356 - r; bn.vx = -Math.abs(bn.vx) * 0.5; }
        if (bn.y < BED_Y) { if (bn.s <= 2 && bn.x > 40 && bn.x < 320) { bn.home = true; G.add(10 * bn.s * G.round, bn.x, BED_Y + 10); G.gain(bn.s); G.sfx('good'); } else { bn.y = BED_Y; bn.vy = Math.abs(bn.vy) * 0.6; if (bn.s > 2) G.float('TOO BIG!', bn.x, bn.y + 10, '#ff8a6a'); } }
        if (bn.y > BOT - r) { if (bn.s >= 3) { bn.gone = true; G.hurt('DUSTY!', bn.x, BOT - 10); } else { bn.y = BOT - r; bn.vy = -Math.abs(bn.vy); } }
      });
      for (let i = 0; i < w.bs.length; i++) for (let j = i + 1; j < w.bs.length; j++) { const a = w.bs[i], c = w.bs[j]; if (a.gone || c.gone || a.home || c.home) continue; if (Math.hypot(a.x - c.x, a.y - c.y) < rad(a.s) + rad(c.s) - 7) { a.x = (a.x * a.s + c.x * c.s) / (a.s + c.s); a.y = (a.y * a.s + c.y * c.s) / (a.s + c.s); a.s = Math.min(4, a.s + c.s); a.vx = (a.vx + c.vx) / 2; a.vy = (a.vy + c.vy) / 2; c.gone = true; G.float(a.s >= 3 ? 'UH OH!' : 'MERGE!', a.x, a.y - rad(a.s) - 8, '#ffb07a'); G.sfx('boing'); } }
      w.bs = w.bs.filter((bn) => !bn.gone && !bn.home);
      w.dust.forEach((p) => (p.t += dt)); w.dust = w.dust.filter((p) => p.t < 3);
    },
    draw(G, w, b, P) {
      w.dust.forEach((p) => b.shade(p.x, p.y, -1));
      w.strokes.forEach((s) => { for (let i = 0; i <= 10; i++) { const x = s.x0 + (s.x1 - s.x0) * i / 10, y = s.y0 + (s.y1 - s.y0) * i / 10; b.line(x - 4, y + 3, x + 4, y - 3, '#f4e8c8', 5, 1, 0, 1); } });
      w.bs.slice().sort((a, c) => a.y - c.y).forEach((bn) => {
        const r = rad(bn.s), id = G.id(), roll = bn.s >= 3;
        b.shadow(bn.x, bn.y + r * 0.8, r, r * 0.35);
        for (let k = 0; k < 9; k++) { const a = k / 9 * P.TAU + (roll ? bn.ph * 0.6 : 0), wob = 1 + Math.sin(bn.ph + k) * 0.08; b.disc(bn.x + Math.cos(a) * r * 0.62 * wob, bn.y + Math.sin(a) * r * 0.55 * wob, r * 0.45, '#a8a0b4', undefined, id); }
        b.ell(bn.x, bn.y, r * 0.75, r * 0.68, '#b8b0c4', undefined, id);
        const ey = bn.y - r * 0.15, es = Math.max(2, r * 0.22), bl = Math.sin(bn.ph * 0.8) > 0.96;
        for (const sx of [-1, 1]) { const ex = bn.x + sx * r * 0.32; if (bl) b.line(ex - es, ey, ex + es, ey, '#241a2e', 1, 1, id); else { b.disc(ex, ey, es, '#f6f2ea', 4, id); b.disc(ex + (roll ? 0 : 0.5), ey + 0.5, es * 0.5, '#241a2e', 1, id); } }
        if (roll) b.line(bn.x - r * 0.25, bn.y + r * 0.3, bn.x + r * 0.25, bn.y + r * 0.3, '#5a3a4a', 1, 1, id);
        b.outline(id, false);
      });
    },
    observe(G, w) { return { bs: w.bs.map((bn) => ({ x: bn.x, y: bn.y, s: bn.s })) }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (f % 4) return { down: false };
      const big = o.bs.filter((b) => b.s >= 3).sort((a, c) => c.y - a.y)[0];
      if (big) { plan = { x0: big.x - 50, y0: big.y, x1: big.x + 50, y1: big.y, f0: f }; return { down: true, x: plan.x0, y: plan.y0 }; }
      let best = null, bd = 1e9;
      o.bs.forEach((b) => { const near = Math.min(...o.bs.filter((c) => c !== b).map((c) => Math.hypot(c.x - b.x, c.y - b.y)), 999); const sc = b.y - (near < 40 ? 300 : 0); if (sc < bd) { bd = sc; best = b; } });
      if (!best) return { down: false };
      const tx = Math.max(60, Math.min(300, best.x)); plan = { x0: best.x + (best.x - tx) * 0.2, y0: best.y + 36, x1: tx, y1: best.y - 40, f0: f };
      return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
})();
