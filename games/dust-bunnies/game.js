// DUST BUNNIES (arcade #4), rebuilt 13 Dec 2026 to the arcade quality bar. Theo has until Mum comes up the stairs to get the dust
// bunnies under the bed. Swipe to sweep: the broom pushes every bunny near its stroke. Two bunnies that touch become one bigger bunny,
// and a big one rolls back over the clean floor at Theo; a long, hard stroke through a big one bursts it back into small ones.
// Five rooms of the house: Theo's room; the toy box (blocks in the way); the cat (it bats them about); the open window (gusts); spring cleaning.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, BED_Y = 57, BOT = 272, KP = 2.25, rad = (s) => 3.6 + s * 1.8;
  const LV = [
    { name: "THEO'S ROOM", line: 'SWEEP THEM UNDER THE BED', goal: 8, time: 32, par: 24, gap: 1.05, drift: 4.9, wall: '#f4d8a8', rug: '#5a8ad0' },
    { name: 'THE TOY BOX', line: 'BLOCKS ALL OVER THE FLOOR', goal: 9, time: 32, par: 25, gap: 0.95, drift: 5.8, blocks: true, wall: '#c8e0b0', rug: '#d0604a' },
    { name: 'THE CAT', line: 'SHE BATS THEM BACK OUT', goal: 10, time: 32, par: 26, gap: 0.85, drift: 6.7, cat: true, wall: '#f0c0c8', rug: '#4aa07a' },
    { name: 'THE OPEN WINDOW', line: 'WATCH THE CURTAINS', goal: 11, time: 32, par: 27, gap: 0.8, drift: 7.5, gust: true, wall: '#c0d0f0', rug: '#e0a040' },
    { name: 'SPRING CLEANING', line: 'MUM IS ON THE STAIRS', goal: 12, time: 34, par: 28, gap: 0.72, drift: 8.4, blocks: true, cat: true, gust: true, wall: '#f8e0b8', rug: '#8a5ac8' },
  ];
  S.defineSfx('sweep', [{ type: 'noise', at: 0, dur: 0.22, vol: 0.18, bp: 3200, q: 0.7 }, { type: 'noise', at: 0.06, dur: 0.14, vol: 0.08, bp: 1600, q: 0.9 }]);
  S.defineSfx('poof', [{ type: 'noise', at: 0, dur: 0.25, vol: 0.2, bp: 1100, q: 0.6 }, { type: 'sine', f0: 700, f1: 1400, at: 0, dur: 0.15, vol: 0.06 }]);
  S.defineSfx('meow', [{ type: 'triangle', f0: 700, f1: 980, at: 0, dur: 0.16, vol: 0.08 }, { type: 'triangle', f0: 980, f1: 620, at: 0.16, dur: 0.22, vol: 0.08 }]);
  S.defineSfx('gust', [{ type: 'noise', at: 0, dur: 0.9, vol: 0.14, bp: 900, q: 0.5, att: 0.3 }]);
  const THEO = { skin: 'skin', hair: ['straw', 3], hairStyle: 'curls', top: 'shirt', c: ['#7ab8e8', 3], sleeves: 'long', bottom: 'trousers', bc: ['#7ab8e8', 2], shoes: ['#e8423c', 3], bw: 0.86, bh: 0.78, iris: 'sp1' };
  const MUM = { skin: 'skin', hair: ['red', 2], hairStyle: 'bun', top: 'blouse', c: ['#4aa07a', 3], bottom: 'skirt', bc: ['#3a4a6a', 2], iris: 'sp3' };
  let plan = null;
  const mk = (G, x, y, s) => ({ x, y, s, vx: 0, vy: 0, ph: G.rand() * 6, wx: G.rnd(-1, 1), wy: G.rnd(-1, 1), blink: G.rnd(1, 3) });

  Stage.run({
    slug: 'dust-bunnies', title: 'DUST BUNNIES', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.2], levels: LV, timeMsg: "MUM'S HERE!",
    hint: { type: 'swipe', x: 180, y: 420, x2: 180, y2: 300 }, uiColors: { edge: '#e8a85a', text: '#fff2dc', panel: 'rgba(40, 26, 20, 0.88)', dim: '#6a5a4a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { const motes = []; for (let i = 0; i < 18; i++) motes.push({ u: G.rand(), v: G.rand(), p: G.rand() * 6 }); return { bs: [], spawn: 0, strokes: [], dust: [], motes, swing: 0, swingTo: [80, 200], cat: null, blocks: [], gustT: 4, gustK: 0, mumT: 0, bigOnce: false }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.bs = []; w.dust = []; w.strokes = []; w.spawn = 0.2; w.gustT = 5; w.gustK = 0; w.bigOnce = false;
      for (let i = 0; i < 3; i++) w.bs.push(mk(G, 36 + i * 44, 133 + G.rnd(-18, 35), 1));
      w.blocks = d.blocks ? [[42, 170, 5], [118, 150, 5.5], [84, 210, 5]].map(([x, y, r], i) => ({ x, y, r, c: ['#e8423c', '#3a8ee8', '#ffc93a'][i], ch: 'ABC'[i] })) : [];
      w.cat = d.cat ? { x: 130, y: 200, tx: 130, ty: 200, t: 0, swat: 0, dir: -1, ph: 0 } : null; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the room, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 0, WW, WH, '#d89a5a', (px, py) => { const y = g.wy(py), x = g.wx(px), row = Math.floor(y / 9.8), joint = ((x + row * 23) % 46 + 46) % 46; return y % 9.8 < 0.5 ? 2 : joint < 0.5 ? 2 : (row % 3 === 1 ? 4 : 3); });      // floorboards
      g.rect(0, 0, WW, 14, d.wall, (px, py) => (g.wy(py) > 13 ? 2 : 3)); for (let x = 5; x < WW; x += 11) for (let y = 3; y < 12; y += 6) g.rect(x + (y % 12 ? 5 : 0), y, 1.2, 1.2, 'white', 5);      // wallpaper with stars
      g.rect(0, 14, WW, 2, 'wood', 2);
      g.rect(0, 30, 4, 46, 'wood', 3); g.rect(0.8, 32, 2.4, 42, '#bfe2f4', 5, 0, 1);      // the window on the left wall, and its sunbeam across the floor
      for (let py = Math.round(30 * s); py < Math.round(200 * s); py++) { const y = py / s, x0 = 4 + (y - 30) * 0.9, x1 = x0 + 36 - (y - 30) * 0.08; for (let px = Math.max(0, Math.round(x0 * s)); px < Math.min(b.W, Math.round(x1 * s)); px++) { const i = py * b.W + px; if (b.R[i] >= 0 && b.S[i] < 5) b.S[i] += 1; } }
      g.ell(80, 172, 56, 34, d.rug, (px, py, nx, ny) => { const r = nx * nx + ny * ny; return r > 0.86 ? 2 : r > 0.7 ? 4 : r > 0.5 ? 3 : r > 0.3 ? 4 : 3; });      // the rug
      g.rect(14, 16, 132, 38, 'wood', (px, py) => (g.wy(py) < 17 ? 4 : 3)); g.rect(16, 18, 128, 32, '#f4f0e8', 4);      // the bed, its patchwork quilt and pillows
      for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) g.rect(18 + i * 15.6, 28 + j * 10.5, 15.2, 10.2, ['#e8783a', '#4aa07a', '#ffc93a', '#3a8ee8', '#e86a8a', '#8a5ac8'][(i + j * 3) % 6], (px, py) => (g.wy(py) < 29 + j * 10.5 ? 4 : 3));
      g.ell(48, 23, 16, 4.6, 'white', (px, py, nx, ny) => (ny < 0 ? 5 : 4)); g.ell(112, 23, 16, 4.6, 'white', (px, py, nx, ny) => (ny < 0 ? 5 : 4));
      g.rect(16, 50, 128, 8, '#2a1a22', (px, py) => (g.wy(py) < 51 ? 1 : 0)); g.rect(10, 16, 5, 44, 'wood', 3); g.rect(145, 16, 5, 44, 'wood', 3);      // the dark gap under it
      g.rect(150, 18, 9, 10, 'wood', 3); g.poly([[150.5, 18], [158.5, 18], [157, 12], [152, 12]], '#ffd890', 4, 0, 1);      // a bedside lamp
      g.ell(6, 70, 4, 4.6, '#b8783a', undefined); g.ell(6, 64, 3, 3, '#b8783a', undefined); g.ell(4.4, 61.6, 1, 1, '#b8783a', 3); g.ell(7.6, 61.6, 1, 1, '#b8783a', 3);      // a teddy
      g.rect(126, 262, 32, 22, '#3a2a22', 1); g.rect(124, 262, 2, 22, 'wood', 3); g.rect(158, 262, 2, 22, 'wood', 3);      // the doorway where Mum will appear
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; w.swing = Math.max(0, w.swing - dt); motes(w, dt); w.mumT = G.limit > 0 ? G.rt / G.limit : 0;
      if (G.punch) return;
      w.spawn -= dt; if (w.spawn <= 0) { const left = G.rand() < 0.5, nb = mk(G, left ? 7 : 153, G.rnd(98, 240), 1); nb.vx = left ? 22 : -22; w.bs.push(nb); w.spawn = d.gap * G.rnd(0.8, 1.2); }
      if (I.released && I.swipe && I.swipe.len > 12) {      // a sweep of the broom along the stroke
        const p0 = G.toWorld(I.sx, I.sy), p1 = [I.wx, I.wy], dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.max(1, Math.hypot(dx, dy)), ux = dx / L, uy = dy / L, pw = Math.min(67, 18 + L * 0.9), add = [];
        w.bs.forEach((bn) => { const t = Math.max(0, Math.min(1, ((bn.x - p0[0]) * ux + (bn.y - p0[1]) * uy) / L)), dd = Math.hypot(bn.x - (p0[0] + ux * L * t), bn.y - (p0[1] + uy * L * t));
          if (dd < rad(bn.s) + 11.6) {
            if (bn.s >= 2 && L > 31 && dd < rad(bn.s) + 2.7) { bn.gone = true; for (let k = 0; k < bn.s; k++) { const a = (k / bn.s + G.rand() * 0.2) * HD.TAU, n2 = mk(G, bn.x + Math.cos(a) * 6, bn.y + Math.sin(a) * 6, 1); n2.vx = Math.cos(a) * 40 + ux * 27; n2.vy = Math.sin(a) * 40 + uy * 27; n2.fresh = 0.7; add.push(n2); } G.burst(bn.x, bn.y, 16, ['#b8b0c0', '#e0dce8'], 40); G.float('POOF!', bn.x, bn.y - 9, 'white'); G.sfx('poof'); }
            else { const f = 1 - dd / (rad(bn.s) + 11.6); bn.vx += ux * pw * f / bn.s; bn.vy += uy * pw * f / bn.s; } } });
        w.bs = w.bs.filter((bn) => !bn.gone).concat(add); w.strokes.push({ x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1], t: 0 }); w.swing = 0.3; w.swingTo = p1; G.sfx('sweep');
      }
      w.strokes.forEach((st) => (st.t += dt)); w.strokes = w.strokes.filter((st) => st.t < 0.4);
      // the window's gusts: the curtains lift first (the tell), then the wind pushes everything away from the bed
      if (d.gust) { w.gustT -= dt; if (w.gustT <= 0) { if (w.gustK < 1) G.sfx('gust'); w.gustK = 1; if (w.gustT < -1.1) w.gustT = G.rnd(5, 8); } else if (w.gustT < 1.2) w.gustK = 0.35; else w.gustK = Math.max(0, w.gustK - dt * 2); }
      // the cat strolls to a bunny and bats it
      if (w.cat) { const c = w.cat; c.t -= dt; c.ph += dt * 6; c.swat = Math.max(0, c.swat - dt); if (c.t <= 0) { const tgt = w.bs.length ? G.pick(w.bs) : { x: 80, y: 180 }; c.tx = Math.max(20, Math.min(140, tgt.x)); c.ty = Math.max(80, Math.min(240, tgt.y + 6)); c.t = G.rnd(2.5, 4); }
        const dx = c.tx - c.x, dy = c.ty - c.y, dd = Math.hypot(dx, dy); c.walk = dd > 2; if (dd > 1) { c.x += dx / dd * Math.min(dd, 20 * dt); c.y += dy / dd * Math.min(dd, 20 * dt); c.dir = dx >= 0 ? 1 : -1; }
        w.bs.forEach((bn) => { if (Math.hypot(bn.x - c.x, bn.y - (c.y - 3)) < rad(bn.s) + 5 && c.swat <= 0) { const a = G.rnd(0.3, 2.8); bn.vx += Math.cos(a) * 34; bn.vy += Math.sin(a) * 34; c.swat = 0.9; G.sfx('meow'); } }); }
      w.bs.forEach((bn) => { bn.ph += dt * 5; if (bn.fresh) bn.fresh = Math.max(0, bn.fresh - dt); bn.blink -= dt; if (bn.blink < -0.12) bn.blink = G.rnd(1.5, 4); if (G.rand() < dt * 0.5) { bn.wx = G.rnd(-1, 1); bn.wy = G.rnd(-1, 1); }
        if (bn.s >= 3) { bn.vy += (6.2 + bn.s * 2.7 - bn.vy) * dt * 1.5; if (G.rand() < dt * 8) w.dust.push({ x: bn.x + G.rnd(-2.7, 2.7), y: bn.y + rad(bn.s) - 1, t: 0 }); if (!w.bigOnce && !S.fixed) { w.bigOnce = true; G.closeUp(bn.x, bn.y, 3.2, 0.7); } }
        else { bn.vx += bn.wx * d.drift * dt; bn.vy += bn.wy * d.drift * dt; }
        if (w.gustK >= 1) bn.vy += 30 * dt;
        bn.vx *= Math.pow(0.3, dt); bn.vy *= Math.pow(0.3, dt); bn.x += bn.vx * dt; bn.y += bn.vy * dt;
        const r = rad(bn.s); if (bn.x < r + 2) { bn.x = r + 2; bn.vx = Math.abs(bn.vx) * 0.5; } if (bn.x > WW - 2 - r) { bn.x = WW - 2 - r; bn.vx = -Math.abs(bn.vx) * 0.5; }
        w.blocks.forEach((k) => { const ex = bn.x - k.x, ey = bn.y - k.y, dd = Math.hypot(ex, ey); if (dd < k.r + r) { const o = (k.r + r - dd) / (dd || 1); bn.x += ex * o; bn.y += ey * o; bn.vx *= -0.4; bn.vy *= -0.4; } });
        if (bn.y < BED_Y) { if (bn.s <= 2 && bn.x > 18 && bn.x < 142) { bn.home = true; G.add(10 * bn.s * G.level, bn.x, BED_Y + 4); G.sfx('good'); G.gain(bn.s); } else { bn.y = BED_Y; bn.vy = Math.abs(bn.vy) * 0.6; if (bn.s > 2) G.float('TOO BIG!', bn.x, bn.y + 4, 'red'); } }
        if (bn.y > BOT - r) { if (bn.s >= 3) { bn.gone = true; G.hurt('DUSTY!', bn.x, BOT - 4); } else { bn.y = BOT - r; bn.vy = -Math.abs(bn.vy); } } });
      for (let i = 0; i < w.bs.length; i++) for (let j = i + 1; j < w.bs.length; j++) { const a = w.bs[i], c = w.bs[j]; if (a.gone || c.gone || a.home || c.home || a.fresh || c.fresh) continue;
        if (Math.hypot(a.x - c.x, a.y - c.y) < rad(a.s) + rad(c.s) - 3.1) { a.x = (a.x * a.s + c.x * c.s) / (a.s + c.s); a.y = (a.y * a.s + c.y * c.s) / (a.s + c.s); a.s = Math.min(4, a.s + c.s); a.vx = (a.vx + c.vx) / 2; a.vy = (a.vy + c.vy) / 2; c.gone = true; G.sfx('thud', 0.8); } }
      w.bs = w.bs.filter((bn) => !bn.gone && !bn.home); w.dust.forEach((p) => (p.t += dt)); w.dust = w.dust.filter((p) => p.t < 3);
    },
    idle(G, w, dt) { motes(w, dt); w.bs.forEach((bn) => { bn.ph += dt * 5; bn.blink -= dt; if (bn.blink < -0.12) bn.blink = G.rnd(1.5, 4); }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s;
      const lift = w.gustK || 0; [30, 64].forEach((y0, k) => g.poly([[4, y0], [4, y0 + 12], [8 + lift * 12, y0 + 12 + lift * 4 * (k ? 1 : -1)], [6 + lift * 8, y0]], '#e86a8a', (px) => (g.wx(px) > 6 ? 4 : 3)));      // the curtains, lifting before a gust
      w.motes.forEach((m) => { const y = 34 + m.v * 160, x = 6 + (y - 30) * 0.9 + m.u * 30; g.rect(x + Math.sin(m.p) * 2, y + Math.cos(m.p * 0.7) * 2, 0.6, 0.6, 'white', 5, 0, 1); });      // dust motes in the sunbeam
      w.dust.forEach((p) => g.shadow(p.x, p.y, 1.3, 0.8));
      w.blocks.forEach((k) => { const id = G.id(); g.shadow(k.x - 1, k.y + k.r * 0.6, k.r, k.r * 0.4); g.rect(k.x - k.r, k.y - k.r * 1.2, k.r * 2, k.r * 1.8, k.c, (px, py) => (g.wy(py) < k.y - k.r * 0.9 ? 5 : g.wx(px) > k.x + k.r * 0.5 ? 3 : 4), id); b.outline(id); HD.btext(b, k.ch, g.X(k.x), g.Y(k.y - k.r * 0.6), 'white', 5, 'c'); });
      w.strokes.forEach((st) => { for (let i = 0; i <= 10; i++) { const x = st.x0 + (st.x1 - st.x0) * i / 10, y = st.y0 + (st.y1 - st.y0) * i / 10; g.line(x - 1.8, y + 1.3, x + 1.8, y - 1.3, '#f4e8c8', 5, 0.4, 0, 1); } });      // the broom's sweep
      w.bs.slice().sort((a, c) => a.y - c.y).forEach((bn) => { const r = rad(bn.s), id = G.id(), roll = bn.s >= 3; g.shadow(bn.x, bn.y + r * 0.8, r, r * 0.35);      // fluffy bunnies with ears and eyes; a big one rolls and frowns
        for (let k = 0; k < 9; k++) { const a = k / 9 * HD.TAU + (roll ? bn.ph * 0.6 : 0), wob = 1 + Math.sin(bn.ph + k) * 0.08; g.ell(bn.x + Math.cos(a) * r * 0.62 * wob, bn.y + Math.sin(a) * r * 0.55 * wob, r * 0.45, r * 0.45, '#a8a0b4', undefined, id); }
        g.ell(bn.x, bn.y, r * 0.75, r * 0.7, '#b8b0c4', undefined, id); [-1, 1].forEach((sd) => g.ell(bn.x + sd * r * 0.4, bn.y - r * 0.95 + Math.sin(bn.ph + sd) * 0.4, r * 0.18, r * 0.42, '#b8b0c4', undefined, id)); b.outline(id);
        const ey = bn.y - r * 0.15; if (bn.blink < 0) [-1, 1].forEach((sd) => g.rect(bn.x + sd * r * 0.28 - 0.6, ey, 1.2, 0.35, 'ink', 0)); else [-1, 1].forEach((sd) => { g.ell(bn.x + sd * r * 0.28, ey, 0.75, 0.9, 'ink', 0); g.rect(bn.x + sd * r * 0.28 - 0.35, ey - 0.45, 0.35, 0.35, 'white', 5); });
        if (roll) [-1, 1].forEach((sd) => g.line(bn.x + sd * r * 0.12, ey - 1.5, bn.x + sd * r * 0.45, ey - 2.1, 'ink', 1, 0.4)); });
      if (w.cat) cat(b, g, w.cat, G.id());
      { const id = G.id(), K = s * 1.1, sw = w.swing > 0, me = PP.draw(b, g.X(80), g.Y(280), THEO, { K, id, back: true, breath: Math.sin(G.t * 3) > 0, arms: sw ? [[2.3, 0.3], [2.5, 0.2]] : [[0.4, 1.2], [0.5, 1.4]], side: 1 });      // Theo with his broom
        const [hx, hy] = me.hands[1], tx = sw ? g.X(w.swingTo[0]) : hx + 6 * K, ty = sw ? g.Y(w.swingTo[1]) : hy - 18 * K, ang = Math.atan2(ty - hy, tx - hx), L = sw ? Math.min(Math.hypot(tx - hx, ty - hy), 60 * K) : 18 * K, bx = hx + Math.cos(ang) * L, by = hy + Math.sin(ang) * L;
        b.line(hx, hy, bx, by, 'wood', 3, Math.max(1, Math.round(K * 0.5))); const nx2 = -Math.sin(ang), ny2 = Math.cos(ang), fx = Math.cos(ang), fy = Math.sin(ang); b.poly([[bx + nx2 * 1.6 * K, by + ny2 * 1.6 * K], [bx - nx2 * 1.6 * K, by - ny2 * 1.6 * K], [bx - nx2 * 4.2 * K + fx * 5 * K, by - ny2 * 4.2 * K + fy * 5 * K], [bx + nx2 * 4.2 * K + fx * 5 * K, by + ny2 * 4.2 * K + fy * 5 * K]], 'straw', (px, py) => ((px + py) % 3 === 0 ? 3 : 4)); b.line(bx + nx2 * 1.8 * K, by + ny2 * 1.8 * K, bx - nx2 * 1.8 * K, by - ny2 * 1.8 * K, 'red', 3, Math.max(1, Math.round(K * 0.5))); }
      if (w.mumT > 0.82 || G.mode === 'end') { const k = G.mode === 'end' ? 1 : Math.min(1, (w.mumT - 0.82) / 0.18); PP.draw(b, g.X(142 - (1 - k) * 12), g.Y(282), MUM, { K: s * 1.1, id: G.id(), expr: G.mode === 'end' ? (G.won ? 'smile' : 'worry') : 'hope', look: -0.6, side: -1, arms: [[0.4, 1.6], [0.4, 1.6]] }); }      // Mum at the door
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff2dc', 'l'); const lw = 120; ui.px(180 - lw / 2, 8, lw, 6, '#3a2a22'); ui.px(180 - lw / 2, 8, Math.round(lw * G.got / G.goal), 6, '#b8b0c4'); ui.text(G.got + '/' + G.goal, 180 + lw / 2 + 4, 8, '#fff2dc', 'l');
      for (let i = 0; i < 3; i++) { const x = 324 + i * 11, on = i < G.lives; ui.px(x, 7, 6, 8, on ? '#7ab8e8' : '#3a2a22'); ui.px(x + 1, 5, 4, 2, on ? '#ffd890' : '#3a2a22'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(40, 26, 20, 0.92)', '#e8a85a');
      ui.text('ALL UNDER THE BED', 180, 244, '#e8a85a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#e8d8c0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff2dc', '#e8a85a'); ui.text(d.line, 180, 352, '#e8d8c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(40, 26, 20, 0.88)', '#e8a85a');
      ui.big('DUST BUNNIES', 180, 170, 32, '#fff2dc', '#e8a85a'); ui.text('BEFORE MUM COMES UP THE STAIRS', 180, 214, '#e8d8c0');
      ui.text('SWIPE TO SWEEP THEM UNDER THE BED', 180, 244, '#fff2dc'); ui.text('TWO THAT TOUCH BECOME ONE BIG ONE', 180, 258, '#fff2dc'); ui.text('SWEEP HARD THROUGH A BIG ONE', 180, 272, '#fff2dc');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#e8d8c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(40, 26, 20, 0.92)', '#e8a85a');
      ui.big(G.won ? 'SPOTLESS!' : 'DUSTY!', 180, 220, 28, '#fff2dc', G.won ? '#e8a85a' : '#ec7060'); ui.text(G.won ? 'MUM SAYS: WELL DONE, THEO' : 'MUM FOUND THE DUST', 180, 266, '#e8d8c0'); ui.text('SCORE ' + G.score, 180, 286, '#fff2dc');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 302, '#e8a85a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { punch: !!G.punch, bs: w.bs.map((bn) => { const p = G.toScreen(bn.x, bn.y); return { x: p[0], y: p[1], s: bn.s, vy: bn.vy * G.cam.k }; }) }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (f % 4 || o.punch) return { down: false };
      const big = o.bs.filter((bn) => bn.s >= 3).sort((a, c) => c.y - a.y)[0];
      if (big) { plan = { x0: big.x - 50, y0: big.y + 30, x1: big.x + 50, y1: big.y - 30, f0: f }; return { down: true, x: plan.x0, y: plan.y0 }; }
      const small = o.bs.filter((bn) => bn.s <= 2).sort((a, c) => c.y - a.y)[0]; if (!small) return { down: false };
      plan = { x0: small.x, y0: small.y + 40, x1: small.x, y1: small.y - 70, f0: f }; return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
  function motes(w, dt) { w.motes.forEach((m) => { m.p += dt * 0.8; m.v -= dt * 0.01; if (m.v < 0) m.v += 1; }); }
  // the cat: a ginger tabby that strolls with a four-beat walk and lifts a paw to bat
  function cat(b, g, c, id) { const f = Math.floor(c.ph) & 3, sw = c.walk ? [1, 0.3, -1, -0.3][f] : 0, x = c.x, y = c.y, d = c.dir || 1; g.shadow(x - 1.5, y + 0.4, 5.5, 1.5);
    [[-2.8, 1], [2.6, -1]].forEach(([lx, s2]) => g.line(x + lx * d, y - 3, x + (lx + sw * s2) * d, y, '#e8903a', 3, 0.9, id));
    g.ell(x, y - 4, 5, 2.6, '#e8903a', undefined, id); for (let k = -1; k <= 1; k++) g.line(x + k * 1.6, y - 6.2, x + k * 1.6 + 0.6, y - 3.4, '#b8602a', 2, 0.4, id);
    g.ell(x + 4.6 * d, y - 6, 2.4, 2.2, '#e8903a', undefined, id); g.poly([[x + 3.4 * d, y - 7.6], [x + 4 * d, y - 9.6], [x + 4.8 * d, y - 7.8]], '#e8903a', 3, id); g.poly([[x + 5.2 * d, y - 7.8], [x + 6 * d, y - 9.6], [x + 6.4 * d, y - 7.4]], '#e8903a', 3, id);
    g.rect(x + 5.4 * d - 0.4, y - 6.4, 0.8, 0.8, '#4ac070', 4, id); g.rect(x + 5.6 * d - 0.15, y - 6.3, 0.3, 0.6, 'ink', 0, id); g.ell(x - 5 * d, y - 6.5, 0.8, 2.8, '#e8903a', 3, id);
    if (c.swat > 0.6) g.line(x + 4 * d, y - 3.5, x + 7.5 * d, y - 5.5, '#e8903a', 4, 0.9, id); b.outline(id); }
})();
