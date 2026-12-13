// LANTERN RIVER (arcade #1), rebuilt 13 Dec 2026 to the arcade quality bar. Wish Night: paper lanterns ride the river to the sea.
// You are the river keeper on her jetty. Swipe across the water: her long pole sweeps it and parts the lanterns. Lanterns that stay
// touching catch fire, and a burning lantern lights every lantern it touches. Five stretches of river, from the village steps to the sea gate,
// through one night that turns to dawn: the steps; the mill race (its wheel pulls lanterns under); the bridge of three arches (they crowd);
// the reed beds (they stick); the sea gate (everything at once).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, SH = 284, NS = 5, WH = SH * NS, KP = 2.25, R = 4.9, TOUCH = 11.6, GOALY = 262;
  const LV = [
    { name: 'THE VILLAGE STEPS', line: 'KEEP THE LANTERNS APART', gap: 1.15, cur: 20, goal: 8, time: 30, par: 24, pair: 0.28, rocks: [[62, 130, 6]] },
    { name: 'THE MILL RACE', line: 'THE WHEEL PULLS THEM UNDER', gap: 0.95, cur: 22, goal: 9, time: 30, par: 25, pair: 0.45, mill: true, rocks: [[52, 96, 5.5], [92, 206, 6]] },
    { name: 'THE THREE ARCHES', line: 'THEY CROWD AT THE BRIDGE', gap: 0.85, cur: 23, goal: 10, time: 30, par: 26, pair: 0.5, bridge: true, rocks: [[104, 80, 5]] },
    { name: 'THE REED BEDS', line: 'THE REEDS HOLD THEM BACK', gap: 0.78, cur: 25, goal: 11, time: 30, par: 27, pair: 0.55, reeds: true, rocks: [[70, 110, 6], [96, 190, 5]] },
    { name: 'THE SEA GATE', line: 'EVERY WISH TO THE SEA BY DAWN', gap: 0.7, cur: 27, goal: 13, time: 32, par: 29, pair: 0.6, gate: true, rocks: [[58, 100, 5.5], [104, 150, 6]] },
  ];
  const COLS = ['#ff9ab8', '#ffb070', '#ffd84a', '#c8f070', '#fff2c8'];
  S.defineSfx('fire', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.26, bp: 1500, q: 0.6 }, { type: 'sawtooth', f0: 520, f1: 180, at: 0, dur: 0.4, vol: 0.08 }]);
  S.defineSfx('stroke', [{ type: 'noise', at: 0, dur: 0.28, vol: 0.16, bp: 1300, q: 0.9 }, { type: 'noise', at: 0.08, dur: 0.2, vol: 0.08, bp: 2600, q: 1.2 }]);
  S.defineSfx('home', [{ type: 'sine', f0: 880, f1: 880, at: 0, dur: 0.12, vol: 0.07 }, { type: 'sine', f0: 1320, f1: 1320, at: 0.08, dur: 0.18, vol: 0.06 }]);
  S.defineSfx('soak', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.2, bp: 700, q: 0.8 }, { type: 'sine', f0: 600, f1: 200, at: 0, dur: 0.3, vol: 0.06 }]);
  function banks(y) { const s = Math.max(0, Math.min(NS - 1, Math.floor(y / SH))), ly = y - s * SH; let a = 22 + Math.sin(y / 40) * 4, c = 138 + Math.sin(y / 47 + 1) * 4;
    if (s === 4 && ly > 214) { const k = Math.min(1, (ly - 214) / 26); a += (46 - a) * k; c += (114 - c) * k; } return [a, c]; }
  const KEEPER = { skin: 'skin', hair: ['ink', 1], hairStyle: 'bob', top: 'jacket', c: ['#3a4a8a', 2], c2: ['#3a4a8a', 3], bottom: 'trousers', bc: ['#2a3060', 2], hat: 'boater', hc: ['straw', 3], band: 'red', neck: 'kerchief', acc: 'red', iris: 'wood' };
  const FOLK = [
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#6a4a7a', 2], c2: ['#6a4a7a', 3], bottom: 'trousers', bc: ['#3a3048', 2], iris: 'wood' },
    { skin: 'skinB', hair: ['ink', 1], hairStyle: 'bun', top: 'dress', c: ['#c84a5a', 2], shoes: ['wood', 2], iris: 'wood' },
    { skin: '#e8b48a', hair: ['ink', 1], hairStyle: 'pigtails', top: 'tee', c: ['#4aa07a', 3], sleeves: 'short', bottom: 'skirt', bc: ['#e8a040', 3], acc: 'gold', bw: 0.82, bh: 0.72, iris: 'wood' },
    { skin: 'skin', hair: ['white', 3], hairStyle: 'bald', top: 'shirt', c: ['#d8c8a0', 3], bottom: 'trousers', bc: ['#5a4a3a', 2], tache: true, iris: 'rock' },
    { skin: '#c88a5a', hair: ['wood', 2], hairStyle: 'curls', top: 'blouse', c: ['#e8d070', 3], bottom: 'skirt', bc: ['#5a6ab0', 2], iris: 'sp1' },
  ];
  const secY = (n) => (n - 1) * SH;
  let plan = null;

  Stage.run({
    slug: 'lantern-river', title: 'LANTERN RIVER', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV, night: true,
    hint: { type: 'swipe', x: 150, y: 250, x2: 210, y2: 330 }, uiColors: { edge: '#ffb070', text: '#fff2c8', panel: 'rgba(8, 18, 32, 0.88)', dim: '#4a5a70' },
    camera: (G) => ({ x: WW / 2, y: secY(G.level) + SH / 2, k: KP }), establish: (G) => ({ x: WW / 2, y: secY(G.level) + SH / 2, k: KP }),
    setup(G) { const fl = []; for (let i = 0; i < 16; i++) fl.push({ x: G.rnd(0, WW), y: G.rnd(0, SH), p: G.rand() * 9 }); return { ls: [], strokes: [], fireT: 0, spawn: 0, fl, joyT: 0, fearT: 0, firstFire: false, pole: 0, poleTo: [80, 140], wheel: 0, beam: 0 }; },
    level(G, w, n) {
      const d = LV[n - 1], sy = secY(n); w.d = d; w.sy = sy; G.goal = d.goal; G.limit = d.time; w.ls = []; w.strokes = []; w.spawn = 0.6; w.firstFire = false; w.burnt = 0;
      w.rocks = d.rocks.map(([x, y, r]) => ({ x, y: sy + y, r })); if (d.bridge) [[61, 150], [99, 150]].forEach(([x, y]) => w.rocks.push({ x, y: sy + y, r: 5.5, pillar: true }));
      for (let i = 0; i < 4; i++) { const y = sy + 62 + i * 46, [a, c] = banks(y); w.ls.push(lantern(G, G.rnd(a + R + 3, c - R - 3), y)); }
      w.folk = [0, 1, 2].map((i) => ({ spec: FOLK[(n + i) % FOLK.length], x: i === 0 ? 8 : 150 + (i % 2) * 4, y: sy + 70 + i * 70, col: COLS[(n + i) % 5], ph: G.rand() * 6, blink: G.rnd(1, 4) }));
      setHour(G, (n - 1) / 4.4);
    },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 && w.burnt === 0 ? 1 : 0); },

    // ---------- the river, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const W0 = Math.ceil(WW * s), H0 = Math.ceil(WH * s), RWa = HD.RI['#2272a8'], RBk = HD.RI['#4a8a5a'], RSt = HD.RI['#7a7a8a'], RPa = HD.RI['#8a7a5a'];
      for (let py = 0; py < H0; py++) { const wy = (py + 0.5) / s, [a, c] = banks(wy), sec = Math.floor(wy / SH), ly = wy - sec * SH;
        for (let px = 0; px < W0; px++) { const wx = (px + 0.5) / s;
          if (wx > a && wx < c) { const rip = Math.sin(wy * 0.85 + Math.sin(wx * 0.11 + wy * 0.02) * 2.4), edge = wx - a < 1.6 || c - wx < 1.6; b.put(px, py, RWa, edge ? 5 : rip > 0.86 ? 4 : rip < -0.9 ? 2 : 3); }
          else { const dB = wx <= a ? a - wx : wx - c; if (dB < 3) b.put(px, py, RSt, (Math.floor(wy / 2.2) + Math.floor(wx / 3)) & 1 ? 4 : 3);      // stone embankment
            else { const path = Math.abs(dB - 9) < 2.2; b.put(px, py, path ? RPa : RBk, path ? 4 : ((Math.sin(wx * 0.7) + Math.sin(wy * 0.5)) > 1.2 ? 4 : 3)); } } } }
      // the moon's road on the water, the first stretch
      for (let k = 0; k < 14; k++) g.rect(104 + Math.sin(k * 2.1) * 3, 30 + k * 7, 8 - (k % 3) * 2, 1, '#fff2c8', 4, 0, 1);
      // houses on both banks, each with warm paper windows
      for (let sec = 0; sec < NS; sec++) for (let i = 0; i < 3; i++) [0, 1].forEach((side) => { const y = sec * SH + 40 + i * 86 + side * 34, [a, c] = banks(y), x = side ? c + 6 : 1, ww = side ? WW - c - 7 : a - 7; if (ww < 8) return;
        g.rect(x, y, ww, 22, '#4a2e22', (px, py) => (g.wy(py) < y + 1 ? 4 : 2)); g.rect(x - 1, y - 5, ww + 2, 6, '#2a2a3a', (px, py) => (g.wy(py) < y - 3.5 ? 4 : 3));
        for (let wx2 = x + 3; wx2 < x + ww - 4; wx2 += 7) { g.rect(wx2, y + 6, 4, 6, '#ffd890', 4, 0, 1); g.rect(wx2 + 1.8, y + 6, 0.5, 6, '#4a2e22', 2); g.rect(wx2, y + 8.8, 4, 0.5, '#4a2e22', 2); } });
      // pines on the far banks
      for (let i = 0; i < 26; i++) { const y = 20 + i * 54.4, [a, c] = banks(y), x = i % 2 ? Math.min(WW - 4, c + 14) : Math.max(4, a - 14); for (let t = 0; t < 4; t++) g.poly([[x - 6 + t, y + 6 - t * 4], [x + 6 - t, y + 6 - t * 4], [x, y - 2 - t * 4]], '#244a3a', (px) => (g.wx(px) > x ? 3 : 2)); g.rect(x - 0.7, y + 6, 1.4, 3, 'wood', 2); }
      // a string of small lanterns across the top of every stretch
      for (let sec = 0; sec < NS; sec++) { const y0 = sec * SH + 26; for (let x = 0; x <= WW; x += 1) g.rect(x, y0 + Math.sin(x / WW * Math.PI) * 6, 1, 0.5, 'ink', 2); for (let x = 8; x < WW; x += 12) g.ell(x, y0 + 1.6 + Math.sin(x / WW * Math.PI) * 6, 1.3, 1.6, COLS[(x / 12 | 0) % 5], 4, 0, 1); }
      // 1: the village steps
      for (let k = 0; k < 6; k++) g.rect(2, 4 + k * 4, 22 - k * 0.6, 4, '#8a8a98', (px, py) => (g.wy(py) < 5 + k * 4 ? 4 : 2));
      // 2: the mill house beside its wheel
      g.rect(150, SH + 126, 10, 48, '#5a3a2a', 3); g.rect(148, SH + 120, 12, 6, '#2a2a3a', 3); g.rect(152, SH + 136, 5, 6, '#ffd890', 4, 0, 1);
      // 3: the bridge's piers in the water (the deck is drawn over the lanterns)
      [61, 99].forEach((x) => { g.ell(x, 2 * SH + 150, 6.2, 5.5, '#7a7a8a', undefined); g.ell(x, 2 * SH + 156, 7, 2, '#1e5277', 4); });
      // 4: reed beds along both banks
      for (let y = 3 * SH + 40; y < 3 * SH + 240; y += 3.2) { const [a, c] = banks(y); for (let k = 0; k < 6; k++) { const xa = a + 1 + k * 3.1 + Math.sin(y * 3 + k) * 0.8, xc = c - 1 - k * 3.1 + Math.cos(y * 2 + k) * 0.8; g.rect(xa, y, 0.7, 3, '#5a7a3a', k % 2 ? 3 : 2); g.rect(xc, y, 0.7, 3, '#5a7a3a', k % 2 ? 2 : 3); } }
      // 5: the sea gate: pier heads, a lighthouse, the sea beyond
      [[46, -1], [114, 1]].forEach(([x, sd]) => { g.rect(sd < 0 ? 0 : x, 4 * SH + 230, sd < 0 ? x : WW - x, 36, '#7a7a8a', (px, py) => (g.wy(py) < 4 * SH + 231 ? 4 : 2)); });
      g.rect(18, 4 * SH + 196, 10, 34, 'white', (px) => (g.wx(px) > 24 ? 4 : 3)); [0, 1, 2].forEach((k) => g.rect(18, 4 * SH + 202 + k * 10, 10, 3, 'red', 3)); g.rect(17, 4 * SH + 190, 12, 6, '#2a2a3a', 3); g.rect(20, 4 * SH + 191, 6, 4, '#fff2c8', 5, 0, 1);
      for (let y = 4 * SH + 266; y < WH; y += 2) for (let x = 0; x < WW; x += 1) g.rect(x, y, 1, 2, '#1e5277', Math.sin(x * 0.4 + y * 0.9) > 0.8 ? 3 : 2);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, sy = w.sy; w.pole = Math.max(0, w.pole - dt); w.joyT -= dt; w.fearT -= dt; w.wheel += dt * 1.8; w.beam += dt * 1.2;
      setHour(G, ((G.level - 1) + Math.min(1, G.rt / G.limit) * 0.9) / 4.4);
      flies(G, w, dt); w.folk.forEach((f) => { f.ph += dt * 4; f.blink -= dt; if (f.blink < -0.12) f.blink = G.rnd(1.5, 4.5); });
      if (G.punch) { w.ls.forEach((l) => { if (l.fire > 0) l.fire += dt * 0.5; }); return; }      // a close-up holds the moment
      w.spawn -= dt; if (w.spawn <= 0) { const y = sy + 14, [a, c] = banks(y), x = G.rnd(a + R + 8, c - R - 8), two = G.rand() < d.pair; w.ls.push(lantern(G, two ? x - 5 : x, y)); if (two) w.ls.push(lantern(G, x + 5, y)); w.spawn = d.gap * G.rnd(0.7, 1.3) * (two ? 1.6 : 1); }
      if (I.released && I.swipe && I.swipe.len > 10) {      // the keeper's pole sweeps the water along the stroke and pushes every lantern near it away from its line
        const p0 = G.toWorld(I.sx, I.sy), p1 = [I.wx, I.wy], dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.max(1, Math.hypot(dx, dy)), ux = dx / L, uy = dy / L, pw = Math.min(71, 22 + L * 1.2);
        w.ls.forEach((l) => { const t = Math.max(0, Math.min(1, ((l.x - p0[0]) * ux + (l.y - p0[1]) * uy) / L)), qx = p0[0] + ux * L * t, qy = p0[1] + uy * L * t, dd = Math.hypot(l.x - qx, l.y - qy);
          if (dd < 20.4) { const f = 1 - dd / 20.4, side = ((l.x - p0[0]) * uy - (l.y - p0[1]) * ux) >= 0 ? 1 : -1, nx = dd > 0.2 ? (l.x - qx) / dd : uy * side, ny = dd > 0.2 ? (l.y - qy) / dd : -ux * side; l.vx += (nx * 0.9 + ux * 0.25) * pw * f; l.vy += (ny * 0.9 + uy * 0.25) * pw * f * 0.6; } });
        w.strokes.push({ x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1], t: 0 }); w.pole = 0.35; w.poleTo = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; G.sfx('stroke');
      }
      w.strokes.forEach((s) => (s.t += dt)); w.strokes = w.strokes.filter((s) => s.t < 0.7);
      w.ls.forEach((l) => {
        const [a, c] = banks(l.y), mid = (a + c) / 2, ly = l.y - sy, inReed = d.reeds && ly > 40 && ly < 240 && (l.x < a + 19 || l.x > c - 19);
        let cur = d.cur * (1 - Math.pow((l.x - mid) / ((c - a) / 2), 2) * 0.5); if (inReed) { cur *= 0.18; l.vx *= Math.pow(0.05, dt); }
        if (d.mill && l.x > 112 && Math.abs(ly - 150) < 30) { l.vx += 26 * dt; if (l.x > 127 && Math.abs(ly - 150) < 13 && l.fire === 0) { l.soaked = true; G.burst(l.x, l.y, 10, ['#9ad0f0', 'white'], 40); G.sfx('soak'); G.float('SOAKED', l.x, l.y - 8, 'cream'); } }
        l.vx *= Math.pow(0.25, dt); l.vy *= Math.pow(0.25, dt); l.x += l.vx * dt; l.y += (cur + l.vy) * dt; l.ph += dt * 3;
        if (l.x < a + R) { l.x = a + R; l.vx = Math.abs(l.vx) * 0.5; } if (l.x > c - R) { l.x = c - R; l.vx = -Math.abs(l.vx) * 0.5; }
        w.rocks.forEach((k) => { const ex = l.x - k.x, ey = l.y - k.y, dd = Math.hypot(ex, ey); if (dd < k.r + R) { const o = (k.r + R - dd) / (dd || 1); l.x += ex * o; l.y += ey * o * 0.6; if (ey < 0) l.y -= cur * dt; } });
        if (l.fire > 0) l.fire += dt;
      });
      // touching lanterns push apart, and catch fire if they stay touching; fire jumps to every lantern that touches a burning one
      for (let i = 0; i < w.ls.length; i++) { const p = w.ls[i]; let t = false;
        for (let j = 0; j < w.ls.length; j++) { if (i === j) continue; const q = w.ls[j], dx = p.x - q.x, dy = p.y - q.y, dd = Math.hypot(dx, dy) || 1;
          if (dd < TOUCH) { t = true; if (j > i) { const o = Math.max(0, 2 * R + 0.4 - dd) / dd * 0.25; p.x += dx * o; p.y += dy * o; q.x -= dx * o; q.y -= dy * o; } if (q.fire > 0 && q.fire < 1.6 && p.fire === 0) { p.fire = 0.01; w.burnt++; G.sfx('fire', 1.2); } } }
        p.touch = t ? p.touch + dt : Math.max(0, p.touch - dt * 2);
        if (p.touch > 1.25 && p.fire === 0) { p.fire = 0.01; w.burnt++; w.fearT = 2; if (w.fireT <= 0) { G.hurt('FIRE!', p.x, p.y); w.fireT = 2.2; } G.sfx('fire');
          if (!w.firstFire && !S.fixed && G.mode === 'play') { w.firstFire = true; G.closeUp(p.x, p.y, 3.0, 0.8); } }
      }
      w.fireT -= dt;
      w.ls.forEach((l) => { if (l.fire > 0 && l.fire < 1.6 && G.rand() < 0.6) G.parts.push({ x: l.x + G.rnd(-2, 2), y: l.y - 4, vx: G.rnd(-5, 5), vy: -18, r: G.pick(['gold', 'fire', 'red']), life: 0.45, s: 1.2, g: -10 }); });
      w.ls.forEach((l) => { if (l.y > sy + GOALY && l.fire === 0 && !l.soaked) { l.home = true; G.add(5 * G.level, l.x, sy + GOALY - 8); w.joyT = 1.2; G.sfx('home'); G.gain(1); } });
      w.ls = w.ls.filter((l) => !l.home && !l.soaked && l.y < sy + SH + 6 && !(l.fire > 1.8));
    },
    idle(G, w, dt) { flies(G, w, dt); w.wheel += dt * 1.8; w.beam += dt * 1.2; if (w.folk) w.folk.forEach((f) => { f.ph += dt * 4; f.blink -= dt; if (f.blink < -0.12) f.blink = G.rnd(1.5, 4.5); }); w.ls.forEach((l) => { l.ph += dt * 3; }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d, sy = w.sy;
      // wakes of the strokes
      w.strokes.forEach((st) => { const k = st.t / 0.7, L = Math.hypot(st.x1 - st.x0, st.y1 - st.y0) || 1, nx = -(st.y1 - st.y0) / L, ny = (st.x1 - st.x0) / L, off = 1.5 + k * 5; for (let i = 0; i <= 12; i++) { const x = st.x0 + (st.x1 - st.x0) * i / 12, y = st.y0 + (st.y1 - st.y0) * i / 12; [-1, 1].forEach((sd) => g.rect(x + nx * off * sd - 0.5, y + ny * off * sd - 0.4, 1.2, 0.8, 'white', k < 0.5 ? 5 : 4, 0, 1)); } });
      // the mill wheel turning in the race
      if (d.mill) { const cx = 146, cy = sy + 150, id = G.id(); g.ell(cx, cy, 15, 15, 'wood', (px, py, nx, ny) => (nx * nx + ny * ny > 0.8 ? 3 : -1 < 0 ? 1 : 1), id);
        for (let k = 0; k < 10; k++) { const a = w.wheel + k / 10 * HD.TAU; g.line(cx, cy, cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 'wood', 3, 1.2, id); g.rect(cx + Math.cos(a) * 14 - 1.4, cy + Math.sin(a) * 14 - 1.4, 2.8, 2.8, 'wood', 4, id); }
        g.ell(cx, cy, 3, 3, 'ink', 2, id); b.outline(id); const fz = Math.floor(G.t * 8); for (let k = 0; k < 6; k++) g.ell(130 + (HD.hash(k + fz, 3) * 6 - 2), cy + (HD.hash(k + fz, 7) * 24 - 12), 1.4, 0.7, 'white', 4); }
      // the lanterns: a paper lantern on a wooden float, its light on the water, its reflection below
      w.ls.slice().sort((a, c) => a.y - c.y).forEach((l) => { const bob = Math.sin(l.ph) * 0.5, x = l.x, y = l.y + bob;
        if (l.fire > 0) { const k = Math.min(1, l.fire / 1.6); g.ell(x, y + 1, 4.4, 2, k > 0.7 ? '#3a2a2a' : 'wood', 2); if (k < 0.95) { for (let t = 0; t < 3; t++) g.ell(x + (t - 1) * 1.6, y - 2 - t % 2 - Math.sin(G.t * 20 + t) * 0.6, 1.3, 3.4 - k * 1.4, t === 1 ? 'gold' : 'fire', 4, 0, 1); g.light(x, y, 30, 1.8); } return; }
        const id = G.id(), warm = l.touch > 0.3;
        g.ell(x, y + 6.5, 3.6, 1.1, l.col, 3, 0, 1); g.rect(x - 0.6, y + 7.4, 1.2, 2.6, l.col, 2, 0, 1);                       // its reflection
        g.rect(x - 4.4, y + 1.2, 8.8, 2.2, 'wood', (px, py) => (g.wy(py) < y + 1.8 ? 4 : 2), id);                                // the float
        g.rect(x - 3.4, y - 6, 6.8, 7.4, warm ? '#ff8a4a' : l.col, (px, py) => { const u = (g.wx(px) - x) / 3.4; return u > 0.45 ? 5 : u < -0.55 ? 3 : 4; }, id, 1);
        g.rect(x - 3.6, y - 6.6, 7.2, 1, 'wood', 3, id); g.rect(x - 0.3, y - 5.5, 0.6, 6.4, 'wood', 3, id); b.outline(id, false);
        g.light(x, y - 2, 26, 1.5); for (let k = 0; k < 4; k++) { const a = l.ph * 0.6 + k * 1.7; g.rect(x + Math.cos(a) * (5 + k * 1.6) - 1, y + 3 + Math.abs(Math.sin(a)) * 3 + k * 0.6, 2.2, 0.5, 'gold', 4, 0, 1); }      // the lantern's light glittering on the water
        if (warm) { const k = Math.min(1, (l.touch - 0.3) / 0.95); for (let t = 0; t < 3; t++) g.ell(x + Math.sin(G.t * 6 + t) * 1.2, y - 8 - t * 2.4 - k * 2, 0.9 + t * 0.3, 0.9, '#8a8a9a', 3, 0, 1); }      // the tell: smoke curls from a lantern getting too hot
      });
      // the bridge's deck over the arches, drawn over the lanterns passing under it
      if (d.bridge) { const by = sy + 141, id = G.id(); g.rect(0, by, WW, 14, '#8a8a98', (px, py) => { const y = g.wy(py) - by; return y < 1.2 ? 5 : y > 12 ? 2 : (Math.floor(g.wx(px) / 4) + Math.floor(y / 2.5)) & 1 ? 3 : 4; }, id);
        [[22, 61], [61, 99], [99, 138]].forEach(([x0, x1]) => g.ell((x0 + x1) / 2, by + 14, (x1 - x0) / 2 - 4, 6, '#1e3a5a', 1, id)); for (let x = 6; x < WW; x += 14) { g.rect(x, by - 5, 1.4, 5, '#5a5a6a', 3, id); g.ell(x + 0.7, by - 6, 1.6, 1.8, COLS[(x / 14 | 0) % 5], 4, id, 1); g.light(x + 0.7, by - 6, 14, 1); } b.outline(id, false); }
      // the reeds' tips sway over whatever is caught in them
      if (d.reeds) for (let y = sy + 42; y < sy + 240; y += 6.4) { const [a, c] = banks(y); [a + 4, a + 11, c - 4, c - 11].forEach((x, k) => { const sw = Math.sin(G.t * 1.6 + y * 0.2 + k) * 1.4; g.line(x, y + 3, x + sw, y - 4, '#6a8a3a', 3, 0.5); g.ell(x + sw, y - 4.6, 0.6, 1.4, '#8a5a2a', 3); }); }
      // the lighthouse beam sweeps the sea gate
      if (d.gate) { const a = Math.sin(w.beam) * 0.9 + 0.6; for (let k = 4; k < 60; k += 6) g.light(23 + Math.cos(a) * k, sy + 193 + Math.sin(a) * k * 0.6, 8 + k * 0.2, 0.9); }
      // townsfolk with their own lanterns
      (w.folk || []).forEach((f) => { const id = G.id(), K = s * 0.95, expr = w.fearT > 0 ? 'fear' : w.joyT > 0 ? 'smile' : 'calm';
        const r = PP.draw(b, g.X(f.x), g.Y(f.y), f.spec, { K, id, expr, look: f.x < 80 ? 0.6 : -0.6, blink: f.blink < 0, breath: Math.sin(f.ph * 0.4) > 0, arms: [[0.25, 0.3], [0.9, 1.1]], side: f.x < 80 ? 1 : -1 });
        const [hx, hy] = r.hands[1]; b.line(hx, hy, hx, hy + 2 * K, 'ink', 1, 1); b.ell(hx, hy + 4 * K, 1.8 * K, 2.2 * K, f.col, 4, 0, 1); b.light(hx, hy + 4 * K, 70, 1.8); });
      // the keeper on her jetty, with her long pole
      { const [a] = banks(sy + 232), jx = a - 10, jy = sy + 236, id = G.id(), K = s * 1.05; g.rect(jx - 8, jy - 6, 22, 7, 'wood', (px, py) => (Math.floor(g.wx(px) / 2.5) & 1 ? 3 : 4)); g.rect(jx - 7, jy + 1, 1.4, 5, 'wood', 1); g.rect(jx + 11, jy + 1, 1.4, 5, 'wood', 1);
        const reach = w.pole > 0, me = PP.draw(b, g.X(jx), g.Y(jy), KEEPER, { K, id, expr: w.fearT > 0 ? 'fear' : 'calm', look: 0.6, breath: Math.sin(G.t * 2.5) > 0, arms: reach ? [[1.2, 0.4], [1.5, 0.2]] : [[0.5, 0.9], [0.9, 1.0]], side: 1, lean: reach ? 0.6 : 0 });
        const [hx, hy] = me.hands[1], tx = reach ? g.X(w.poleTo[0]) : hx + 30 * K / 2.25, ty = reach ? g.Y(w.poleTo[1]) : hy - 46 * K / 2.25; b.line(hx, hy, tx, ty, '#c8b060', 3, Math.max(1, Math.round(K * 0.55))); if (reach) g.ell(w.poleTo[0], w.poleTo[1], 3, 1.2, 'white', 4); }
      // fireflies
      w.fl.forEach((f) => { const x = f.x, y = sy + f.y, [a, c] = banks(y); if (x > a - 2 && x < c + 2 && (f.p | 0) % 2) return; if (Math.sin(f.p * 2) > -0.2) { g.rect(x, y, 0.6, 0.6, '#e8ff9a', 5, 0, 1); g.light(x, y, 6, 0.8); } });
    },
    hud(G, w, ui) {
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 6 + i * 12, on = i < G.got; ui.px(x - 2, 8, 5, 6, on ? COLS[i % 5] : '#26324a'); ui.px(x - 3, 7, 7, 1, '#4a3a2a'); ui.px(x - 3, 14, 7, 1, '#4a3a2a'); }
      for (let i = 0; i < 3; i++) { const x = 330 + i * 9, on = i < G.lives; ui.px(x, 10, 4, 5, on ? '#ff8a2a' : '#26324a'); ui.px(x + 1, 7, 2, 3, on ? '#ffd84a' : '#26324a'); }
      ui.text(String(G.score), 12, 10, '#fff2c8', 'l');
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(8, 18, 32, 0.9)', '#ffb070');
      ui.text('STRETCH ' + G.level + ' DONE', 180, 244, '#ffb070'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('DOWN THE RIVER TO', 180, 300, '#c8d8f0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff2c8', '#ffb070'); ui.text(d.line, 180, 352, '#c8d8f0'); },
    titlePanel(G, w, ui) { ui.box(30, 160, 300, 220, 'rgba(8, 18, 32, 0.86)', '#ffb070');
      ui.big('LANTERN RIVER', 180, 182, 30, '#fff2c8', '#ffb070'); ui.text('WISH NIGHT ON THE RIVER', 180, 228, '#c8d8f0');
      ui.text('SWIPE ACROSS THE WATER TO PART THEM', 180, 258, '#fff2c8'); ui.text('LANTERNS THAT STAY TOUCHING', 180, 272, '#fff2c8'); ui.text('CATCH FIRE', 180, 286, '#ff9a6a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 330, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 348, '#c8d8f0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 220, 280, 170, 'rgba(8, 18, 32, 0.9)', '#ffb070');
      ui.big(G.won ? 'DAWN' : 'THE FIRE WON', 180, 240, 28, '#fff2c8', G.won ? '#ffb070' : '#ff7a5a'); ui.text(G.won ? 'EVERY WISH REACHED THE SEA' : 'AT ' + LV[G.level - 1].name, 180, 290, '#c8d8f0'); ui.text('SCORE ' + G.score, 180, 310, '#fff2c8');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 326, '#ffb070'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 362, '#ffffff'); },
    observe(G, w) { return { why: G.callT > 1.0 ? G.callTxt : '', punch: !!G.punch, ls: w.ls.map((l) => { const p = G.toScreen(l.x, l.y); return { x: p[0], y: p[1], touch: l.touch, fire: l.fire }; }),
      rocks: w.rocks.map((k) => { const p = G.toScreen(k.x, k.y); return { x: p[0], y: p[1], r: k.r * G.cam.k }; }), mill: !!w.d.mill, reeds: !!w.d.reeds, k: G.cam.k, sy: G.toScreen(0, w.sy)[1] }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (f % 3 || o.punch) return { down: false };
      const ls = o.ls.filter((l) => !l.fire && l.y > 30 && l.y < 600);
      if (o.mill) { const m = ls.find((l) => l.x > 255 && Math.abs(l.y - (o.sy + 150 * o.k)) < 80); if (m) { plan = { x0: m.x + 18, y0: m.y - 30, x1: m.x + 18, y1: m.y + 30, f0: f }; return { down: true, x: plan.x0, y: plan.y0 }; } }
      if (o.reeds) { const m = ls.find((l) => (l.x < 100 || l.x > 260) && l.y > o.sy + 40 * o.k && l.y < o.sy + 240 * o.k); if (m && f % 9 === 0) { const sd = m.x < 180 ? -1 : 1; plan = { x0: m.x + sd * 14, y0: m.y - 26, x1: m.x + sd * 14, y1: m.y + 26, f0: f }; return { down: true, x: plan.x0, y: plan.y0 }; } }
      let best = null, bs = 0;
      ls.forEach((l) => { let near = 99, nx = 0, ny = 0; ls.forEach((q) => { if (q === l) return; const dd = Math.hypot(l.x - q.x, l.y - q.y); if (dd < near) { near = dd; nx = q.x; ny = q.y; } }); o.rocks.forEach((k) => { const dd = Math.hypot(l.x - k.x, l.y - k.y) - k.r + 9; if (dd < near && l.y < k.y) { near = dd; nx = k.x; ny = k.y; } }); const sc = (40 - near) + l.touch * 40; if (sc > bs) { bs = sc; best = { l, nx, ny }; } });
      if (!best || bs < 8) return { down: false };
      const mx = (best.l.x + best.nx) / 2, my = (best.l.y + best.ny) / 2, dx = best.l.x - best.nx, dy = best.l.y - best.ny, dl = Math.hypot(dx, dy) || 1, px = -dy / dl, py = dx / dl; plan = { x0: mx - px * 26, y0: my - py * 26, x1: mx + px * 26, y1: my + py * 26, f0: f };
      return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
  function setHour(G, k) { const h = HD.hourKeys(k, 'night'); h.cold = h.cold.slice(0, 4).concat([0.3]); G.mood.hour = h; G.mood.dim = -1; G.mood.warmLut = 'normal'; }
  function lantern(G, x, y) { return { x, y, vx: 0, vy: 0, touch: 0, fire: 0, ph: G.rand() * 6, col: G.pick(COLS) }; }
  function flies(G, w, dt) { w.fl.forEach((f) => { f.p += dt; f.x += Math.sin(f.p * 1.3) * 6 * dt; f.y += Math.cos(f.p * 0.9) * 5 * dt; if (f.x < 0) f.x += WW; if (f.x > WW) f.x -= WW; if (f.y < 0) f.y += SH; if (f.y > SH) f.y -= SH; }); }
})();
