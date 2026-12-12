// LAWN STRIPES (arcade #94): mow stripes into the stadium pitch before kick-off. The mower drives itself up and down the lanes;
// hold and slide your thumb to steer it. Wet patches push it sideways. A lane counts when the stripe stays straight; the TV sees every wobble.
(function () {
  'use strict';
  const X0 = 40, LW = 40, LANES = 7, TOP = 96, BOT = 604;
  const RD = [
    { goal: 3, time: 30, sp: 80, wet: 3, push: 36, wob: 26 }, { goal: 3, time: 28, sp: 88, wet: 4, push: 42, wob: 30 }, { goal: 4, time: 32, sp: 96, wet: 4, push: 48, wob: 34 },
    { goal: 4, time: 30, sp: 104, wet: 5, push: 54, wob: 38 }, { goal: 5, time: 34, sp: 110, wet: 6, push: 60, wob: 42 },
  ];
  const laneX = (k) => X0 + LW / 2 + k * LW;
  Arcade.run({
    slug: 'lawn-stripes', title: 'LAWN STRIPES', sub: 'HOLD AND SLIDE TO STEER THE MOWER. KEEP EACH STRIPE STRAIGHT IN ITS LANE. WET GRASS PUSHES YOU OFF LINE!', lives: 3,
    hint: { type: 'drag', x: 150, y: 420, x2: 210, y2: 420 },
    setup(G) { return {}; },
    round(G, w, r) {
      const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.lane = 0; w.dirUp = true; w.m = { x: laneX(0), y: BOT, vx: 0 }; w.inside = 0; w.total = 0; w.turn = 0; w.marks = [];
      w.wet = []; for (let i = 0; i < d.wet; i++) w.wet.push({ x: G.rnd(X0 + 20, X0 + LANES * LW - 20), y: G.rnd(TOP + 40, BOT - 40), r: G.rnd(18, 28), f: (G.rand() < 0.5 ? -1 : 1) * d.push * G.rnd(0.7, 1.2) });
    },
    bg(G, w, b, P) {
      b.rect(0, 40, 360, 50, '#5a5a78', 3); for (let i = 0; i < 70; i++) { const x = 4 + (i * 5.1) % 352, y = 50 + (i % 4) * 9; b.disc(x, y, 2.2, ['#e85a5a', '#5a9ae8', '#f0d04a', '#f4f4f4', '#e88ac8'][i % 5], 4); }
      b.rect(0, 88, 360, 552, '#3e8a3a', 3);
      b.rect(X0, TOP, LANES * LW, BOT - TOP, '#5aa64a', 3);
      for (let k = 0; k <= LANES; k++) b.rect(X0 + k * LW, TOP, 1, BOT - TOP, '#4e9842', 3);
      w.wet.forEach((p) => { b.ell(p.x, p.y, p.r, p.r * 0.7, '#4a9a6a', 2); b.ell(p.x - p.r * 0.3, p.y - p.r * 0.2, p.r * 0.3, p.r * 0.15, '#8ad0c0', 4); });
      b.rect(X0 - 2, TOP - 2, LANES * LW + 4, 2, '#f4f4ec', 4); b.rect(X0 - 2, BOT, LANES * LW + 4, 2, '#f4f4ec', 4); b.rect(X0 - 2, TOP, 2, BOT - TOP, '#f4f4ec', 4); b.rect(X0 + LANES * LW, TOP, 2, BOT - TOP, '#f4f4ec', 4);
      b.rect(326, 600, 26, 18, '#3a3a48', 3); b.rect(338, 592, 16, 10, '#2a2a34', 2); b.disc(330, 604, 3, '#ff3a3a', 5, 0, 1); P.text(b, 'ON AIR', 306, 624, '#ff6a5a');
    },
    update(G, w, dt) {
      const d = w.d, I = G.in, m = w.m;
      if (w.turn > 0) { w.turn -= dt; if (w.turn <= 0) { w.lane = (w.lane + 1) % LANES; w.dirUp = !w.dirUp; m.x = laneX(w.lane); m.vx = 0; w.inside = 0; w.total = 0; } return; }
      let push = 0; w.wet.forEach((p) => { if (Math.hypot(m.x - p.x, (m.y - p.y) * 1.4) < p.r) push += p.f; });
      const steer = I.down ? Math.max(-120, Math.min(120, (I.x - m.x) * 3)) : 0, wob = d.wob * Math.sin(G.t * 1.7 + w.lane * 2.1) + d.wob * 0.5 * Math.sin(G.t * 4.3 + w.lane);
      m.vx = steer + push + wob; m.x += m.vx * dt; w.wob = wob;
      m.y += (w.dirUp ? -1 : 1) * d.sp * dt;
      const c = laneX(w.lane); w.total += dt; if (Math.abs(m.x - c) < 12) w.inside += dt;
      const shade = w.dirUp ? 4 : 2; G.bgBuf.rect(m.x - 17, m.y - 2, 34, 5, '#5aa64a', shade);
      if (m.x < X0 - 4 || m.x > X0 + LANES * LW + 4) { G.hurt('OFF THE PITCH!', m.x, m.y); m.x = c; m.vx = 0; }
      if ((w.dirUp && m.y <= TOP + 6) || (!w.dirUp && m.y >= BOT - 6)) {
        const f = w.inside / Math.max(0.01, w.total);
        if (f >= 0.85) { G.add(Math.round(f * 40) * G.round, m.x, m.y + (w.dirUp ? 30 : -30)); G.gain(1); G.callout(f > 0.97 ? 'PERFECT!' : 'STRAIGHT!', '#7cf08a'); G.sfx(f > 0.97 ? 'great' : 'good'); }
        else { G.callout('WOBBLY!', '#ffb07a'); G.sfx('fail'); w.marks.push({ x: m.x, y: m.y, t: 0 }); }
        w.turn = 0.5;
      }
      w.marks.forEach((k) => (k.t += dt)); w.marks = w.marks.filter((k) => k.t < 1);
    },
    draw(G, w, b, P) {
      const m = w.m, c = laneX(w.lane);
      if (w.turn <= 0) { for (let y = TOP + 4; y < BOT; y += 14) b.rect(c - 12, y, 1, 6, '#f4f4ec', 3, 0, 0); for (let y = TOP + 4; y < BOT; y += 14) b.rect(c + 12, y, 1, 6, '#f4f4ec', 3, 0, 0); }
      const id = G.id(), up = w.dirUp ? -1 : 1;
      b.shadow(m.x + 2, m.y + 3, 14, 6);
      b.rect(m.x - 12, m.y - 13, 24, 26, '#e04040', (px, py) => (px < 3 ? 5 : px > 20 ? 2 : 3), id);
      b.rect(m.x - 14, m.y + up * 13 - (up > 0 ? 0 : 8), 28, 8, '#3a3a48', 2, id);
      for (const [ox, oy] of [[-14, -10], [10, -10], [-14, 6], [10, 6]]) b.rect(m.x + ox, m.y + oy, 4, 6, '#1e1e26', 1, id);
      b.ell(m.x, m.y - up * 2, 7, 5, '#3a7ac8', undefined, id); b.disc(m.x, m.y - up * 3, 4, '#5a3a24', undefined, id);
      b.outline(id);
      if (Math.abs(m.x - c) > 11 && w.turn <= 0) P.text(b, '!', m.x + 16, m.y - 20, '#ff6a3a');
      w.marks.forEach((k) => Arcade.ring(b, k.x, k.y, 6 + k.t * 20, '#ffb07a'));
    },
    observe(G, w) { return { mx: w.m.x, my: w.m.y, c: laneX(w.lane), turn: w.turn, wet: w.wet, up: w.dirUp, wob: w.wob || 0 }; },
    intended(o) { if (o.turn > 0) return { down: false }; let push = 0; o.wet.forEach((p) => { if (Math.hypot(o.mx - p.x, (o.my - p.y) * 1.4) < p.r + 20) push += p.f; }); return { down: true, x: o.c - (push + o.wob) / 3, y: 400 }; },
  });
})();
