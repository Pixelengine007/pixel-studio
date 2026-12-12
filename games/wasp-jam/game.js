// WASP JAM (arcade #21): wasps fly from their nest to the picnic. Tap the grass to set out a jam jar: wasps go to the nearest sweet thing.
// Tap a jar to put the lid on and trap the wasps inside. But a jar left to fill up calls the whole nest. Three wasps on the picnic: stung!
(function () {
  'use strict';
  const NEST = [46, 84], PIC = [200, 540], CAP = 8;
  const RD = [
    { goal: 12, time: 30, gap: 0.5, sp: 48, jars: 2, pull: 0.85, cap: 8 }, { goal: 16, time: 30, gap: 0.4, sp: 54, jars: 2, pull: 0.9, cap: 8 }, { goal: 20, time: 30, gap: 0.33, sp: 60, jars: 3, pull: 0.95, cap: 7 },
    { goal: 24, time: 30, gap: 0.28, sp: 66, jars: 3, pull: 1.0, cap: 7 }, { goal: 28, time: 32, gap: 0.25, sp: 72, jars: 3, pull: 1.05, cap: 6 },
  ];
  let lastTap = -99;
  Arcade.run({
    slug: 'wasp-jam', title: 'WASP JAM', sub: 'TAP THE GRASS TO SET OUT A JAM JAR. TAP A JAR TO PUT THE LID ON. A FULL JAR CALLS THE WHOLE NEST!', lives: 3,
    hint: { type: 'tap', x: 140, y: 300 },
    setup(G) { return { ws: [], jars: [], spawn: 0, sting: 0, swarm: 0 }; },
    round(G, w, r) { const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.ws = []; w.jars = []; w.spawn = 0.5; w.atPic = 0; },
    bg(G, w, b, P) {
      P.sky(b, 40, 150, ['#8ad0f0', '#9ad8f2', '#aee0f4']); P.cloud(b, 250, 80, 70); P.ridge(b, 160, 30, 3, '#6ab05a', 3, 0.02);
      P.ground(b, 150, 640, '#62b04e', 7, 30);
      P.tree(b, 46, 190, 140, { leaf: '#3a8a3a' }); b.ell(NEST[0], NEST[1] + 14, 13, 16, '#c8a870', (px, py, nx, ny) => ((py % 5) < 2 ? 2 : 3)); b.disc(NEST[0], NEST[1] + 22, 3, '#2a1e1a', 0);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) b.rect(130 + x * 20, 500 + y * 16, 20, 16, (x + y) % 2 ? '#f4f0e8' : '#e04a4a', (px, py) => (py === 0 ? 4 : 3));
      b.ell(176, 530, 16, 9, '#3aa04a'); b.ell(176, 528, 13, 6, '#e8485a', 4); b.ell(226, 548, 14, 9, '#f0d8a0'); b.rect(214, 536, 26, 6, '#f8c870', 4); b.disc(250, 520, 8, '#c86a3a'); b.ell(160, 562, 9, 5, '#e8c84a');
    },
    update(G, w, dt) {
      const d = w.d, I = G.in;
      w.spawn -= dt; if (w.spawn <= 0) { w.ws.push({ x: NEST[0] + G.rnd(-6, 6), y: NEST[1] + 24, t: G.rand() * 6, tgt: null, jar: null }); w.spawn = d.gap * G.rnd(0.7, 1.3) * (w.swarm > 0 ? 0.25 : 1); }
      w.swarm -= dt;
      if (I.released) {
        const hit = w.jars.find((j) => Math.hypot(j.x - I.x, j.y - 6 - I.y) < 26);
        if (hit) { const n = hit.n; hit.closed = true; G.add(n * 5 * G.round, hit.x, hit.y - 30); if (n) G.gain(n); G.sfx(n >= 5 ? 'great' : 'good'); w.ws = w.ws.filter((x) => x.jar !== hit); }
        else if (I.y > 170 && I.y < 600 && w.jars.length < d.jars && Math.hypot(I.x - PIC[0], I.y - PIC[1]) > 70) { w.jars.push({ x: I.x, y: I.y, n: 0, t: 0 }); G.sfx('tap'); }
      }
      w.jars = w.jars.filter((j) => !j.closed);
      const sweets = w.jars.map((j) => ({ x: j.x, y: j.y - 10, j })).concat([{ x: PIC[0], y: PIC[1] - 10, j: null }]);
      let atPic = 0;
      w.ws.forEach((wsp) => {
        wsp.t += dt;
        if (wsp.jar) { wsp.x = wsp.jar.x + Math.cos(wsp.t * 7) * 5; wsp.y = wsp.jar.y - 12 + Math.sin(wsp.t * 9) * 3; return; }
        let best = null, bd = 1e9; sweets.forEach((s) => { const dd = Math.hypot(s.x - wsp.x, s.y - wsp.y) * (s.j ? d.pull : 1); if (dd < bd) { bd = dd; best = s; } });
        const dx = best.x - wsp.x, dy = best.y - wsp.y, dd = Math.hypot(dx, dy) || 1;
        wsp.x += (dx / dd * d.sp + Math.cos(wsp.t * 5) * 30) * dt; wsp.y += (dy / dd * d.sp + Math.sin(wsp.t * 6.3) * 30) * dt;
        if (dd < 12) { if (best.j) { if (best.j.n < d.cap) { wsp.jar = best.j; best.j.n++; if (best.j.n >= d.cap) { G.callout('THE NEST IS COMING!', '#ffb02a'); w.swarm = 3; G.sfx('alarm'); best.j.closed = true; G.burst(best.j.x, best.j.y - 10, 20, ['#ffd030', '#2a2020'], 100); w.ws = w.ws.filter((x) => x.jar !== best.j); for (let k = 0; k < d.cap; k++) w.ws.push({ x: best.j.x, y: best.j.y - 10, t: G.rand() * 6, tgt: null, jar: null }); } } } else atPic++; }
      });
      w.atPic = atPic;
      if (atPic >= 3) { w.sting += dt; if (w.sting > 0.8) { w.sting = 0; G.hurt('STUNG!', PIC[0], PIC[1] - 20); w.ws = w.ws.filter((x) => x.jar || Math.hypot(x.x - PIC[0], x.y - PIC[1]) > 40); } } else w.sting = Math.max(0, w.sting - dt);
      if (G.rand() < dt * 3 && w.ws.length) G.sfx('chirp', 0.25);
    },
    draw(G, w, b, P) {
      w.jars.forEach((j) => {
        const id = G.id(), f = j.n / w.d.cap; b.shadow(j.x, j.y + 1, 11, 3);
        b.rect(j.x - 10, j.y - 26, 20, 26, '#d8eef8', (px, py) => (px < 3 ? 5 : px > 16 ? 3 : 4), id); b.rect(j.x - 9, j.y - 12, 18, 12, '#c8304a', (px, py) => (py < 2 ? 4 : 3), id);
        b.rect(j.x - 11, j.y - 29, 22, 4, '#e8e4f0', 4, id); b.rect(j.x - 6, j.y - 22, 12, 7, '#f6f0d8', 4, id); P.text(b, 'JAM', j.x, j.y - 22, '#c8304a', 'c', 3); b.outline(id, false);
        P.bar(b, j.x - 12, j.y + 4, 24, 3, f, f > 0.7 ? '#ff6a3a' : '#ffd84a');
      });
      w.ws.forEach((wsp) => {
        const fl = Math.sin(wsp.t * 40) > 0, x = wsp.x, y = wsp.y;
        b.ell(x - 1, y - 3 - (fl ? 1 : 0), 3, 2, '#e8f4ff', 5, 0, 1); b.ell(x + 2, y - 3 - (fl ? 0 : 1), 3, 2, '#e8f4ff', 5, 0, 1);
        b.ell(x, y, 4, 2.5, '#ffd030'); b.rect(x - 1, y - 2, 1, 5, '#2a2020', 1); b.rect(x + 1, y - 2, 1, 5, '#2a2020', 1); b.disc(x + 4, y - 1, 1.6, '#2a2020', 1);
      });
      if (w.atPic >= 2) P.text(b, '!', PIC[0], PIC[1] - 60, '#ff4a3a', 'c');
    },
    observe(G, w) { return { jars: w.jars.map((j) => ({ x: j.x, y: j.y, n: j.n })), ws: w.ws.filter((x) => !x.jar).map((x) => ({ x: x.x, y: x.y })), max: w.d.jars }; },
    intended(o, f) {
      if (f - lastTap < 8) return { down: false };
      if (f % 2) return { down: false };
      const full = o.jars.find((j) => j.n >= 5); if (full) { lastTap = f; return { down: true, x: full.x, y: full.y - 8 }; }
      if (o.jars.length < Math.min(2, o.max)) { lastTap = f; const k = o.jars.length; return { down: true, x: k ? 260 : 110, y: k ? 330 : 250 }; }
      const late = o.ws.filter((x) => Math.hypot(x.x - PIC[0], x.y - PIC[1]) < 60).length; if (late >= 2 && o.jars.length) { const j = o.jars.slice().sort((a, c) => c.n - a.n)[0]; if (j.n >= 2) { lastTap = f; return { down: true, x: j.x, y: j.y - 8 }; } }
      return { down: false };
    },
  });
})();
