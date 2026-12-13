// HUMAN CANNONBALL (arcade #140): you are fired from a circus cannon. Drag back and let go: the pull sets the angle and the powder.
// Two clowns carry the net, and they keep getting distracted. Land in the net; miss and it is a face full of sawdust.
(function () {
  'use strict';
  const CX = 54, CY = 540, NY = 548, GRV = 500, K = 4.0;
  const RD = [
    { goal: 2, time: 26, sp: 30, net: 64, dis: 0.15 }, { goal: 3, time: 30, sp: 40, net: 60, dis: 0.25 }, { goal: 3, time: 28, sp: 50, net: 56, dis: 0.35 },
    { goal: 4, time: 32, sp: 58, net: 52, dis: 0.45 }, { goal: 4, time: 30, sp: 66, net: 48, dis: 0.55 },
  ];
  let plan = null;
  Arcade.run({
    slug: 'human-cannonball', title: 'HUMAN CANNONBALL', sub: 'DRAG BACK AND LET GO TO FIRE YOURSELF. THE PULL IS THE ANGLE AND THE POWDER. LAND IN THE NET THE CLOWNS CARRY!', lives: 3,
    hint: { type: 'drag', x: 200, y: 420, x2: 130, y2: 500 },
    setup(G) { return { me: null, net: null }; },
    round(G, w, r) { const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.me = null; w.net = { x: 250, dir: 1, sp: d.sp, distract: 0, look: 0 }; w.bounce = 0; },
    bg(G, w, b, P) {
      for (let x = 0; x < 360; x += 30) b.rect(x, 40, 30, 470, (x / 30) % 2 ? '#e84a4a' : '#f4ece0', (px, py) => (py < 60 ? 2 : 3));
      b.poly([[0, 40], [360, 40], [180, 120]], '#c83a3a', 2); b.disc(180, 80, 8, '#ffd84a', 5, 0, 1);
      b.rect(0, 440, 360, 70, '#3a2a4a', 2); for (let row = 0; row < 3; row++) b.rect(0, 452 + row * 18, 360, 3, '#2a1e38', 2);
      const skins = ['#e8b48a', '#c88a5a', '#8a5a3a', '#f0c8a0'], hairs = ['#2a1e18', '#6a3a1e', '#d8a040', '#1a1a22'], tops = ['#3a7ac8', '#c84a4a', '#4ab07a', '#d8a030', '#8a5ac8'];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 24; i++) { const x = 8 + i * 15 + (row % 2) * 7, y = 450 + row * 18, k = (i * 7 + row * 3) % 20; b.rect(x - 5, y + 2, 10, 8, tops[k % 5], 2); b.disc(x, y - 1, 4, skins[k % 4], 3); b.ell(x, y - 4, 4, 2, hairs[(k >> 1) % 4], 3); if (k === 3) b.line(x + 4, y + 2, x + 8, y - 8, skins[k % 4], 3, 2); }
      b.rect(0, 510, 360, 130, '#e8c890', (px, py) => (py < 3 ? 4 : 3)); b.ell(200, 575, 170, 40, '#d8b070', 3); b.ell(200, 575, 150, 30, '#e8c890', 3);
      for (let k = 0; k < 2; k++) { const y0 = 150 + k * 90; for (let x = 0; x <= 360; x += 4) { const y = y0 + Math.sin(x / 360 * Math.PI) * 34; b.rect(x, y, 4, 1, '#3a2a2a', 2); } for (let x = 10; x < 360; x += 20) { const y = y0 + Math.sin(x / 360 * Math.PI) * 34; b.disc(x, y + 4, 3, ['#ffe070', '#ff7a5a', '#8ad8ff'][(x / 20 + k) % 3 | 0], 4, 0, 1); } }
      for (let x = 8; x < 360; x += 24) { const y = 330 + Math.sin(x / 360 * Math.PI) * 26; b.poly([[x - 9, y], [x + 9, y], [x, y + 16]], ['#4ab0e8', '#ffd84a', '#7cd06a'][(x / 24 | 0) % 3], 3); }
      b.rect(300, 210, 6, 300, '#8a8a9a', 3); b.rect(282, 210, 42, 6, '#b88a5a', 4); b.line(306, 120, 303, 210, '#d8d0c0', 3, 1);
    },
    update(G, w, dt) {
      const d = w.d, I = G.in, n = w.net;
      n.distract -= dt; if (n.distract <= 0 && G.rand() < dt * d.dis) { n.distract = G.rnd(0.6, 1.4); n.dir = G.rand() < 0.5 ? -1 : 1; n.look = n.distract; }
      const sp = n.distract > 0 ? n.sp * 1.6 : n.sp; n.x += n.dir * sp * dt; if (n.x < 150) n.dir = 1; if (n.x > 290) n.dir = -1; if (n.look > 0) n.look -= dt;
      w.bounce = Math.max(0, w.bounce - dt);
      if (!w.me && I.released && I.swipe && I.swipe.len > 20) {
        const vx = (I.sx - I.x) * K, vy = (I.sy - I.y) * K, v = Math.hypot(vx, vy), k = Math.min(1, 620 / v);
        if (vx > 20) { w.me = { x: CX + 20, y: CY - 30, vx: vx * k, vy: vy * k, t: 0 }; G.sfx('crash', 1.6); G.shake(3, 0.2); G.burst(CX + 24, CY - 34, 18, ['#f4f0e8', '#c8c0b0', '#ffd84a'], 140); }
      }
      const m = w.me; if (!m) return;
      m.t += dt; m.vy += GRV * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.vy > 0 && m.y >= NY - 10) {
        if (Math.abs(m.x - n.x) < d.net / 2) { w.me = null; w.bounce = 0.6; G.add(Math.round(30 + (1 - Math.abs(m.x - n.x) / (d.net / 2)) * 30) * G.round, n.x, NY - 60); G.gain(1); G.sfx('boing'); G.sfx('cheer'); G.callout(Math.abs(m.x - n.x) < d.net / 6 ? 'BULLSEYE!' : 'IN THE NET!', '#7cf08a'); }
        else { w.me = null; G.burst(m.x, NY, 20, ['#e8c890', '#c8a060'], 120); G.hurt('SAWDUST!', m.x, NY - 20); G.sfx('thud'); }
      } else if (m.x > 380 || m.x < -20) { w.me = null; G.hurt('OUT OF THE RING!'); }
    },
    draw(G, w, b, P) {
      const d = w.d, n = w.net, I = G.in;
      // the clowns and their net
      const hx = n.x - d.net / 2 - 8, hx2 = n.x + d.net / 2 + 8, sag = w.bounce > 0 ? Math.sin(w.bounce * 20) * 4 + 4 : 0;
      const clown = (x, dir, top) => P.person(b, x, 560, { h: 54, top, bot: '#3a3ac8', skin: '#f6eee4', hair: n.look > 0 ? '#ff4ab0' : '#ffb030', hairStyle: 'long', dir: n.look > 0 ? -dir : dir, expr: n.look > 0 ? 'happy' : 'calm', id: G.id(), arms: { l: [1.2, 0.3], r: [1.2, 0.3] } });
      const c1 = clown(hx, 1, '#4ab04a'), c2 = clown(hx2, -1, '#e0a02a');
      b.disc(c1.head[0] + 5, c1.head[1] + 1, 2, '#ff2a2a', 4); b.disc(c2.head[0] - 5, c2.head[1] + 1, 2, '#ff2a2a', 4);
      b.rect(n.x - d.net / 2, NY - 6 + sag, d.net, 4, '#f4f4ec', 4); for (let x = n.x - d.net / 2; x < n.x + d.net / 2; x += 6) b.line(x, NY - 6 + sag, x + 3, NY + 2 + sag, '#d8d8e0', 3, 1);
      b.line(c1.hand[0], c1.hand[1], n.x - d.net / 2, NY - 5 + sag, '#a88a5a', 3, 2); b.line(c2.hand[0], c2.hand[1], n.x + d.net / 2, NY - 5 + sag, '#a88a5a', 3, 2);
      if (n.look > 0) P.text(b, '?', n.x, NY - 80, '#ffffff', 'c');
      // the cannon, aimed by the pull
      let ang = -0.7; if (I.down && I.swipe === null && Math.hypot(I.dx, I.dy) > 10 && !w.me) ang = Math.atan2(-I.dy, -I.dx); ang = Math.max(-1.45, Math.min(-0.05, ang));
      const id = G.id(); b.ell(CX - 8, CY + 6, 22, 10, '#6a3a2a', 3, id); b.disc(CX - 20, CY + 8, 10, '#3a2a2a', undefined, id); b.disc(CX + 6, CY + 8, 10, '#3a2a2a', undefined, id);
      for (let i = 0; i < 30; i++) { const x = CX + Math.cos(ang) * i, y = CY - 8 + Math.sin(ang) * i; b.disc(x, y, 9 - i * 0.08, '#4a4a64', undefined, id); }
      b.disc(CX + Math.cos(ang) * 30, CY - 8 + Math.sin(ang) * 30, 7, '#ffd84a', 4, id); if (!w.me) { b.disc(CX + Math.cos(ang) * 33, CY - 8 + Math.sin(ang) * 33, 5, '#f4f4f8', undefined, id); b.rect(CX + Math.cos(ang) * 33 - 4, CY - 9 + Math.sin(ang) * 33, 8, 2, '#3a3ac8', 3, id); } b.outline(id);
      if (I.down && !w.me && Math.hypot(I.dx, I.dy) > 10) { const vx = -I.dx * K, vy = -I.dy * K, v = Math.hypot(vx, vy), k = Math.min(1, 620 / v); let x = CX + 20, y = CY - 30, ux = vx * k, uy = vy * k; for (let i = 0; i < 9; i++) { for (let s = 0; s < 4; s++) { uy += GRV / 60; x += ux / 60; y += uy / 60; } b.rect(x, y, 2, 2, '#ffffff', 5, 0, 1); } }
      // the cannonball: helmet, cape and limbs spread like a star
      const m = w.me; if (m) { const a = Math.atan2(m.vy, m.vx), mid = G.id(); b.tube(m.x - Math.cos(a) * 14, m.y - Math.sin(a) * 14, m.x, m.y, 2, 6, '#e83a6a', mid); b.disc(m.x, m.y, 7, '#f4f4f8', undefined, mid); b.disc(m.x + Math.cos(a) * 7, m.y + Math.sin(a) * 7 - 2, 5, '#c8c8d8', undefined, mid);
        b.line(m.x - 6, m.y, m.x - 12, m.y + 6, '#f0c8a0', 3, 2, mid); b.line(m.x + 6, m.y, m.x + 12, m.y - 6, '#f0c8a0', 3, 2, mid); b.outline(mid); }
    },
    observe(G, w) { return { busy: !!w.me, nx: w.net.x, dir: w.net.dir, sp: w.net.distract > 0 ? w.net.sp * 1.6 : w.net.sp, distract: w.net.distract }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (o.busy || o.distract > 0) return { down: false };
      const th = 0.9; let tx = o.nx;
      for (let it = 0; it < 4; it++) { const dx = tx - (CX + 20), dy = (NY - 10) - (CY - 30), v2 = GRV * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) + dy)); if (v2 <= 0) return { down: false }; const v = Math.sqrt(v2), T = dx / (v * Math.cos(th)) + 5 / 60; let x = o.nx, dir = o.dir; for (let t = 0; t < T; t += 1 / 60) { x += dir * o.sp / 60; if (x < 150) dir = 1; if (x > 290) dir = -1; } tx = x; }
      const dx = tx - (CX + 20), dy = (NY - 10) - (CY - 30), v = Math.sqrt(GRV * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) + dy)));
      if (!(v < 620)) return { down: false };
      const vx = v * Math.cos(th), vy = -v * Math.sin(th); plan = { x0: 200, y0: 420, x1: 200 - vx / K, y1: 420 - vy / K, f0: f };
      return { down: true, x: 200, y: 420 };
    },
  });
})();
