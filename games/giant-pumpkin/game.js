// GIANT PUMPKIN (arcade #30), new 13 Dec 2026 at the arcade quality bar. Grow the county's biggest pumpkin before the weigh-in. Every
// tap is a can of water and feed: the pumpkin swells and its skin strains. The strain eases as it settles, but the closer to the goal
// the harder each can pulls (and twice as hard in the heat); push too fast and it splits wide open (a life and a fresh seedling).
// Rounds: first pumpkin, heatwave, thunderstorm (showers feed and strain it by themselves), frosty night (brittle skin), county fair.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60;
  const PX0 = 84, PG = 262, W0 = 50, DECAY = 0.21;
  const LV = [
    { name: 'FIRST PUMPKIN', line: 'FEED IT FAST, BUT WATCH THE CRACKS', goal: 300, time: 26, heat: false, rain: false, frost: false, fair: false, sky: 0 },
    { name: 'HEATWAVE', line: 'A CAN IN THE MIDDAY SUN STRAINS IT TWICE AS HARD', goal: 400, time: 30, heat: true, rain: false, frost: false, fair: false, sky: 1 },
    { name: 'THUNDERSTORM', line: 'THE RAIN FEEDS IT, AND STRAINS IT', goal: 450, time: 30, heat: false, rain: true, frost: false, fair: false, sky: 2 },
    { name: 'FROSTY NIGHT', line: 'COLD SKIN CRACKS SOONER', goal: 500, time: 30, heat: false, rain: false, frost: true, fair: false, sky: 3 },
    { name: 'THE COUNTY FAIR', line: 'SUN AND SHOWERS, AND THE BIGGEST GOAL', goal: 600, time: 34, heat: true, rain: true, frost: false, fair: true, sky: 4 },
  ];
  LV.forEach((L) => { L.step = (L.goal - W0) / 24; L.limit = L.frost ? 0.78 : 1; });
  S.defineSfx('pour', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.07, bp: 1800, q: 0.8, att: 0.03 }]);
  S.defineSfx('swell', [{ type: 'triangle', f0: 120, f1: 160, at: 0.05, dur: 0.18, vol: 0.07 }]);
  S.defineSfx('creak', [{ type: 'sawtooth', f0: 90, f1: 70, at: 0, dur: 0.22, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.04, bp: 700, q: 2 }]);
  S.defineSfx('split', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.22, bp: 500, q: 0.6, att: 0.005 }, { type: 'triangle', f0: 180, f1: 60, at: 0, dur: 0.4, vol: 0.12 }]);
  S.defineSfx('rain', [{ type: 'noise', at: 0, dur: 1.0, vol: 0.05, bp: 4500, q: 0.5, att: 0.2 }]);
  S.defineSfx('thunder', [{ type: 'noise', at: 0, dur: 1.2, vol: 0.12, bp: 160, q: 0.7, att: 0.02 }]);
  S.defineSfx('prize', [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 659, f1: 659, at: 0.12, dur: 0.12, vol: 0.07 }, { type: 'triangle', f0: 784, f1: 784, at: 0.24, dur: 0.3, vol: 0.08 }]);
  const GARD = { skin: '#e8b08a', hair: ['wood', 2], hairStyle: 'short', top: 'shirt', c: ['#f0e8d0', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#3a5aa0', 3], apron: ['#3a5aa0', 3], apronKind: 'full', hat: 'flatcap', hc: ['#7a5a3a', 2], tache: true, iris: 'wood', shoes: ['#5a3a22', 2] };

  // ---------- the growing as plain steps, shared by the game and the bot ----------
  const hot = (L, t) => L.heat && ((t % 8) > 4.2);                       // the midday sun, 3.8 s of every 8
  const rainAt = (L, t) => { if (!L.rain) return 0; const p = t % 9; return p > 7.2 ? 2 : p > 5.6 ? 1 : 0; };   // 1 = clouds coming, 2 = raining
  const tapStrain = (L, w, t) => (0.09 + 0.13 * Math.min(1, (w - W0) / (L.goal - W0))) * (hot(L, t) ? 1.8 : 1) / L.limit;
  function fresh() { return { w: W0, st: 0, t: 0, r: rad(W0), wob: 0, split: -1, won: -1, pour: 0, cracks: 0 }; }
  function rad(w) { return 9 + 4.4 * Math.cbrt(w); }

  // ---------- painting ----------
  const SKY = [['#4a8ae0', '#7ab0ee', '#a8d4f4', '#d8eef8'], ['#3a7ad8', '#6aa8ec', '#b0d8f4', '#fff2c8'], ['#3a4a6a', '#56688a', '#7a8aa6', '#a8b4c4'], ['#0e1430', '#1a2448', '#26345e', '#3a4a76'], ['#4a7ad8', '#80b0ec', '#c0dcf4', '#ffe4c0']];
  function paintAll(G, w, b, g) {
    const L = w.d, sk = SKY[L.sky], night = L.frost;
    for (let k = 0; k < 16; k++) { const u = k / 15, col = sk[Math.min(3, Math.floor(u * 4))]; g.rect(0, k * 10, WW, 11, col, 3, 0, 1); }
    if (night) { for (let k = 0; k < 40; k++) { const x = HD.hash(k, 3) * 180, y = HD.hash(k, 5) * 120; g.rect(x, y, 0.8, 0.8, 'white', 5, 0, 1); } g.ell(140, 40, 11, 11, '#f4f0d8', 5, 0, 1); g.ell(144, 37, 9, 9, sk[0], 3, 0, 1); }
    else if (!L.rain || L.fair) { g.ell(34, 42, 15, 15, L.heat ? '#fff0a0' : sk[3], 4, 0, 1); g.ell(34, 42, 9, 9, 'white', 5, 0, 1); }
    if (L.fair) { // a Ferris wheel and a striped tent beyond the hills
      const fx = 142, fy = 104, fr = 26; g.ell(fx, fy, fr, fr, '#e8303e', 3); g.ell(fx, fy, fr - 1.6, fr - 1.6, sk[2], 3, 0, 1); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.line(fx, fy, fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, '#c8c8d8', 4, 0.6); g.rect(fx + Math.cos(a) * fr - 2, fy + Math.sin(a) * fr, 4, 3, ['#f4c020', '#3a8ae8', '#2ab05a'][k % 3], 4); }
      g.line(fx - 10, fy + fr + 16, fx, fy, '#9a9ab0', 3, 1); g.line(fx + 10, fy + fr + 16, fx, fy, '#9a9ab0', 3, 1);
      g.poly([[100, 146], [124, 146], [112, 128]], '#e8303e', (px) => ((Math.floor(g.wx(px) / 3) % 2) ? 5 : 3)); }
    // hills, fields, the village with its spire
    g.poly([[-10, 170], [-10, 132], [30, 120], [70, 130], [110, 116], [150, 126], [190, 118], [190, 170]], night ? '#2a4a5a' : '#6ab05a', (px, py) => (g.wy(py) < 128 ? 4 : 3));
    g.poly([[-10, 176], [-10, 146], [40, 138], [90, 148], [140, 136], [190, 144], [190, 176]], night ? '#24423e' : '#4a9a4a', (px, py) => { const x = g.wx(px), y = g.wy(py); return ((x * 0.4 + y) % 9 < 1 ? 2 : 3); });
    [[22, 150], [36, 152], [54, 148], [118, 146], [132, 150]].forEach(([x, y], k) => { g.rect(x - 5, y - 5, 10, 7, '#f0e0c0', night ? 2 : 4); g.poly([[x - 6.5, y - 5], [x + 6.5, y - 5], [x, y - 11]], '#c8503a', night ? 2 : 3); g.rect(x - 1, y - 2, 2, 3, night ? '#ffd27a' : '#5a3a2a', night ? 5 : 2, 0, night ? 1 : 0); });
    g.rect(76, 120, 6, 26, '#e8e0d0', night ? 2 : 4); g.poly([[75, 120], [83, 120], [79, 104]], '#7a8aa0', 3);
    // the shed, the fence and the sunflowers, the garden
    g.rect(0, 160, 38, 50, '#8a5a32', (px, py) => ((Math.floor(g.wx(px) / 4) % 2) ? 3 : 4)); g.poly([[-4, 162], [42, 162], [36, 148], [2, 148]], '#5a3a2a', 3); g.rect(10, 178, 10, 32, '#5a3218', 2); g.rect(25, 172, 8, 8, night ? '#ffd27a' : '#8ac4e8', night ? 5 : 4, 0, night ? 1 : 0);
    for (let k = 0; k < 15; k++) { const x = 40 + k * 10; g.rect(x - 2, 182, 4, 26, 'white', night ? 2 : (k % 2 ? 4 : 5)); g.poly([[x - 2, 182], [x + 2, 182], [x, 179]], 'white', night ? 2 : 5); } g.rect(36, 188, 150, 2.4, 'white', night ? 2 : 4); g.rect(36, 200, 150, 2.4, 'white', night ? 2 : 4);
    if (!night) [[48, 164], [62, 158], [150, 160], [166, 166]].forEach(([x, y]) => { g.line(x, y, x, 206, '#3a8a3a', 3, 1); g.ell(x - 3, y + 14, 3, 1.6, '#3a8a3a', 4); for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; g.ell(x + Math.cos(a) * 4.2, y + Math.sin(a) * 4.2, 2.2, 1.4, '#f4c020', 4); } g.ell(x, y, 3, 3, '#6a3a1a', 3); });
    g.rect(0, 206, WW, WH - 206, night ? '#2a4a3a' : '#5aa04a', (px, py) => { const y = g.wy(py), x = g.wx(px); return y < 210 ? 2 : (HD.hash(Math.floor(x / 2) + Math.floor(y / 2) * 97, 3) < 0.16 ? 4 : 3); });
    g.ell(PX0, PG + 2, 66, 12, '#7a4a2a', (px, py) => (g.wy(py) < PG ? 3 : 2)); for (let k = 0; k < 40; k++) { const a = HD.hash(k, 9) * TAU, d = HD.hash(k, 11); g.line(PX0 + Math.cos(a) * d * 60, PG + 2 + Math.sin(a) * d * 10, PX0 + Math.cos(a) * d * 60 + 4, PG + 1 + Math.sin(a) * d * 10, '#f4d27a', 4, 0.5); }
    // the vine and big leaves curling in at the bottom corners
    [[-6, 300, 1], [186, 304, -1], [150, 236, -1]].forEach(([x, y, sd], k) => { const r = k === 2 ? 12 : 22; for (let q = 0; q < 5; q++) { const a = -0.6 + q * 0.36; g.ell(x + sd * Math.cos(a) * r * 0.7, y - Math.sin(a + 0.6) * r * 0.5, r * 0.5, r * 0.36, '#3a8a3a', (px, py, nx, ny) => (nx * sd < -0.2 ? 4 : 3)); } g.line(x, y, x + sd * r * 0.9, y - r * 0.5, '#2a6a2a', 2, 0.8); });
    if (night) for (let k = 0; k < 60; k++) { const x = HD.hash(k, 13) * 180, y = 206 + HD.hash(k, 15) * 110; g.rect(x, y, 1, 0.8, 'white', 4, 0, 1); }
  }

  // ---------- the pumpkin ----------
  function pumpkin(g, b, cx, gy, r, st, t, crk, half) {
    const rx = r * 1.16, ry = r * 0.88, cy = gy - ry * 0.98, lob = 7;
    g.ell(cx + r * 0.1, gy + 1, rx * 1.05, r * 0.16, '#5a3a1a', 2);
    for (let q = 0; q < lob; q++) { const k = [0, 6, 1, 5, 2, 4, 3][q], u = (k - (lob - 1) / 2) / ((lob - 1) / 2), lx = cx + u * rx * 0.66, lw = rx * (0.38 - Math.abs(u) * 0.05), lh = ry * (1 - u * u * 0.12);
      if (half && ((half < 0) !== (u < 0.01)) && Math.abs(u) > 0.01) continue;
      g.ell(lx, cy, lw, lh, '#e8650f', (px, py, nx, ny) => { const L = -nx * 0.5 - ny * 0.55 - u * 0.3; return L > 0.8 ? 5 : L > 0.22 ? 4 : L > -0.42 ? 3 : 2; }); }
    for (let k = 1; k < lob; k++) { const u = (k - lob / 2) / (lob / 2), x = cx + u * rx * 0.62; if (half && (half < 0) !== (u < 0)) continue; for (let q = -6; q <= 6; q++) { const v = q / 7, yy = cy + v * ry * 0.92; g.rect(x + u * Math.sqrt(Math.max(0, 1 - v * v)) * 1.4 - 0.4, yy, 0.8, ry * 0.15, '#b04a0a', 2); } }
    if (!half) { g.line(cx, cy - ry * 0.9, cx + r * 0.08, cy - ry * 1.12, '#5a7a2a', 3, Math.max(1.6, r * 0.11)); g.line(cx + r * 0.08, cy - ry * 1.12, cx + r * 0.22, cy - ry * 1.18, '#5a7a2a', 4, Math.max(1.2, r * 0.07)); for (let q = 0; q < 8; q++) { const a = q * 0.8; g.rect(cx + r * 0.26 + Math.cos(a) * (2 + q * 0.4), cy - ry * 1.2 + Math.sin(a) * (2 + q * 0.4) * 0.6, 0.8, 0.8, '#3a8a3a', 4); } }
    // cracks running across the ribs as the skin strains
    if (crk > 0 && !half) for (let k = 0; k < 6; k++) { const a0 = HD.hash(k, 21) * 2.4 - 1.2 + (k % 2 ? Math.PI : 0), n = Math.floor(crk * (3 + k % 3) * 3); if (n < 1) continue; let x = cx + Math.cos(a0) * rx * 0.34, y = cy + Math.sin(a0) * ry * 0.34;
      for (let q = 0; q < n; q++) { const a = a0 + (q % 2 ? 0.7 : -0.7) * (HD.hash(k * 13 + q, 23) + 0.3), nx = x + Math.cos(a) * r * 0.09, ny = y + Math.sin(a) * r * 0.09; if (((nx - cx) / rx) ** 2 + ((ny - cy) / ry) ** 2 > 0.92) break; g.line(x, y, nx, ny, '#5a1a04', 1, 1.1); g.line(x + 0.4, y + 0.4, nx + 0.4, ny + 0.4, '#ffe08a', 4, 0.5); x = nx; y = ny; } }
    return { cy, rx, ry };
  }

  Stage.run({
    slug: 'giant-pumpkin', title: 'GIANT PUMPKIN', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'WEIGH-IN OVER',
    hint: { type: 'tap', x: 180, y: 470 }, uiColors: { edge: '#ff8a1a', text: '#ffffff', panel: 'rgba(60, 34, 14, 0.92)', dim: '#a8886a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { p: fresh(), parts: [], drops: [], rainDrops: [] }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = 1; G.limit = L.time; w.p = fresh(); w.splits = 0; w.seeds = []; w.drops = []; w.rd = [];
      G.mood.night = L.frost ? 1 : 0; G.mood.hour = HD.hourKeys(L.frost ? 0.5 : L.heat ? 0.52 : 0.4, L.frost ? 'night' : 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.rt < G.limit * 0.7 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in, p = w.p; if (G.punch) return;
      p.t += DT; p.wob *= 0.9; p.pour -= DT; p.r += (rad(p.w) - p.r) * Math.min(1, DT * 8);
      w.seeds.forEach((s2) => { s2.vy += 260 * DT; s2.x += s2.vx * DT; s2.y += s2.vy * DT; if (s2.y > s2.gy) { s2.y = s2.gy; s2.vx *= 0.5; s2.vy *= -0.2; } s2.life -= DT; }); w.seeds = w.seeds.filter((s2) => s2.life > 0);
      w.drops.forEach((d) => { d.vy += 300 * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.life -= DT; }); w.drops = w.drops.filter((d) => d.life > 0 && d.y < PG);
      if (p.split >= 0) { p.split += DT; if (p.split > 1.6) { w.p = fresh(); G.rt = 0; } return; }
      if (p.won >= 0) { p.won += DT; return; }
      // a tap: a can of water and feed
      if (G.mode === 'play' && I.pressed) { const s2 = tapStrain(L, p.w, p.t); p.st += s2; p.w += L.step; p.wob = 1; p.pour = 0.45; G.sfx('pour'); G.sfx('swell');
        for (let k = 0; k < 10; k++) w.drops.push({ x: 132 - k * 0.6, y: 228 - k * 0.3, vx: -60 - G.rand() * 30, vy: -20 + G.rand() * 30, life: 0.8 }); if (p.st > 0.6) G.sfx('creak'); }
      // the rain feeds and strains it by itself; the skin settles
      const rn = rainAt(L, p.t); if (rn === 2) { p.w += 5 * DT; p.st += 0.34 * DT / L.limit; if (Math.floor(p.t * 3) !== Math.floor((p.t - DT) * 3)) G.sfx('rain'); }
      if (rn === 1 && rainAt(L, p.t - DT) === 0) G.sfx('thunder');
      p.st = Math.max(0, p.st - DECAY * DT);
      if (p.st >= 1) { p.split = 0; w.splits += 1; G.sfx('split'); G.shake(6, 0.4); const r = p.r; for (let k = 0; k < 40; k++) { const a = -Math.PI * (0.1 + 0.8 * G.rand()); w.seeds.push({ x: PX0 + (G.rand() - 0.5) * r, y: PG - r * 0.9, vx: Math.cos(a) * (60 + G.rand() * 90), vy: Math.sin(a) * (80 + G.rand() * 110), gy: PG + 6 + G.rand() * 40, life: 1.6 + G.rand(), k: G.rand() < 0.5 }); } G.hurt('SPLAT!'); return; }
      if (p.w >= L.goal) { p.won = 0; G.sfx('prize'); G.callout('FIRST PRIZE!', 'gold'); G.add(Math.round(500 * G.level + 400 * Math.max(0, 1 - G.rt / G.limit) * G.level), PX0, PG - p.r * 2); G.gain(1); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, p = w.p, t = G.t, rn = rainAt(L, p.t), ht = hot(L, p.t);
      // the weather: the heat swelling the sun, clouds rolling in, the rain
      if (ht) { for (let k = 0; k < 3; k++) { const rr = 18 + k * 6 + Math.sin(t * 4 + k) * 1.5; g.ell(34, 42, rr, rr, '#fff4c0', 4 - k, 0, 1); } g.ell(34, 42, 14, 14, '#fff8d8', 5, 0, 1); for (let k = 0; k < 6; k++) { const x = 30 + k * 22, y = 200 + Math.sin(t * 3 + k) * 2; g.rect(x, y, 12, 0.6, '#fff0c0', 4, 0, 1); } }
      if (rn) { const k0 = rn === 2 ? 1 : Math.min(1, (p.t % 9 - 5.6) / 1.6); for (let k = 0; k < 7; k++) { const x = -20 + k * 34 + Math.sin(t * 0.3 + k) * 4, y = 18 + (k % 3) * 9; for (let q = 0; q < 4; q++) g.ell(x + q * 9 * k0 + 4, y - (q % 2) * 4, 12 * k0 + 2, 7 * k0 + 1, '#5a6478', q % 2 ? 2 : 3, 0, 1); }
        if (rn === 2) { for (let k = 0; k < 70; k++) { const x = (HD.hash(k, 31) * 200 + t * 30) % 190 - 5, y = (HD.hash(k, 33) * 320 + t * 260) % 300; g.line(x, y, x - 1.2, y + 5, '#c8d8f0', 4, 0.5, 0, 1); } if ((p.t % 9) > 7.25 && (p.t % 9) < 7.32) g.rect(0, 0, WW, 120, 'white', 5, 0, 1); } }
      // the pumpkin, whole and straining, or split in two
      const crk = Math.max(0, (p.st * L.limit - 0.45 * L.limit) / (0.55 * L.limit)) * (p.st > 0.45 ? 1 : 0), sq = 1 + p.wob * 0.06 * Math.sin(p.t * 30), shake = p.st > 0.8 ? Math.sin(t * 60) * 0.6 : 0;
      if (p.split < 0) { pumpkin(g, b, PX0 + shake, PG, p.r * sq, p.st, p.t, Math.min(1, crk), 0); if (L.frost) { const rr = p.r; for (let k = 0; k < 9; k++) g.rect(PX0 - rr + HD.hash(k, 41) * rr * 2, PG - rr * 1.6 + HD.hash(k, 43) * rr * 0.6, 1.6, 0.8, 'white', 5, 0, 1); } }
      else { const e = Math.min(1, p.split * 3), r = p.r, a = e * 0.5;
        [-1, 1].forEach((sd) => { const ox = PX0 + sd * (e * r * 0.55), oy = PG; pumpkin(g, b, ox, oy, r, 1, p.t, 0, sd); const fx = PX0 + sd * (e * r * 0.55 - r * 0.02); g.poly([[fx, PG - r * 1.72], [fx + sd * r * 0.12, PG - r * 0.9], [fx, PG - 2]], '#ffc040', 4); for (let k = 0; k < 6; k++) g.ell(fx + sd * r * 0.06, PG - r * (0.3 + k * 0.22), 1.4, 0.9, '#fff0c0', 5); }); }
      w.seeds.forEach((s2) => { if (s2.k) g.ell(s2.x, s2.y, 1.4, 0.9, '#fff0c0', 5); else g.ell(s2.x, s2.y, 2.4, 1.8, '#ff9a2a', 4); });
      // the rosette on a winner
      if (p.won >= 0) { const e = Math.min(1, p.won * 3), cx = PX0 - p.r * 0.3, cy = PG - p.r * 1.0; g.poly([[cx - 3, cy + 4], [cx - 6, cy + 16], [cx - 1, cy + 13], [cx + 1, cy + 4]], '#2a5ae8', 4); g.poly([[cx + 3, cy + 4], [cx + 6, cy + 16], [cx + 1, cy + 13], [cx - 1, cy + 4]], '#2a5ae8', 3);
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.ell(cx + Math.cos(a) * 6 * e, cy + Math.sin(a) * 6 * e, 2.6 * e, 2.6 * e, '#2a5ae8', k % 2 ? 4 : 3); } g.ell(cx, cy, 4 * e, 4 * e, 'gold', 5); HD.btext(b, '1', g.X(cx), g.Y(cy) - 3, '#2a5ae8', 1, 'c'); }
      // the gardener with the can
      { const md = p.split >= 0 ? 'splat' : p.won >= 0 ? 'smile' : p.st > 0.7 ? 'fear' : p.st > 0.45 ? 'worry' : 'calm', pouring = p.pour > 0, gx = 146, gy = 286, k = 2.7;
        const arms = p.won >= 0 ? [[2.8, 0.3 + Math.abs(Math.sin(t * 10)) * 0.4], [2.8, 0.3 + Math.abs(Math.sin(t * 10 + 1)) * 0.4]] : p.split >= 0 ? [[2.6, 2.6], [2.6, 2.6]] : pouring ? [[1.9, 0.4], [0.5, 0.6]] : [[0.9, 0.9], [0.4, 0.5]];
        const r = PP.draw(b, g.X(gx), g.Y(gy), GARD, { K: k, id: G.id(), expr: md, look: -0.6, side: -1, arms, walk: undefined });
        if (p.won < 0 && p.split < 0) { const hx = (r.hands[0][0] - g.X(0)) / g.K, hy = (r.hands[0][1] - g.Y(0)) / g.K, tilt = pouring ? 0.6 : 0; g.poly([[hx - 4, hy + 6], [hx + 4, hy + 6], [hx + 3.4, hy - 1], [hx - 3.4, hy - 1]], '#3aa86a', (px) => (g.wx(px) < hx - 1 ? 4 : 3)); g.ell(hx, hy - 1, 3.4, 1.2, '#3aa86a', 4); g.line(hx - 3.4, hy + 3, hx - 12 - tilt * 2, hy - 3 + tilt * 7, '#3aa86a', 3, 1.3); g.ell(hx - 13 - tilt * 2, hy - 3.6 + tilt * 7, 2, 1.6, '#3aa86a', 4); g.line(hx + 2, hy - 2, hx + 4.6, hy + 3, '#2a7a4a', 2, 0.9); }
        if (p.split >= 0) for (let k2 = 0; k2 < 7; k2++) { const hx = (r.head[0] - g.X(0)) / g.K, hy = (r.head[1] - g.Y(0)) / g.K; g.ell(hx - 4 + HD.hash(k2, 51) * 8, hy - 3 + HD.hash(k2, 53) * 8, 1.6, 1.2, '#ffa030', 4); } }
      w.drops.forEach((d) => g.ell(d.x, d.y, 1, 1, '#8ad0ff', 5, 0, 1));
      if (L.frost) { const lx = 18, ly = 236, fl = 0.9 + Math.sin(t * 9) * 0.06; g.rect(lx - 0.8, ly, 1.6, 50, '#5a3a22', 2); g.rect(lx - 3.4, ly - 7, 6.8, 8, '#2a2a3a', 2); g.rect(lx - 2.4, ly - 6, 4.8, 6, '#ffd27a', 5, 0, 1); g.light(lx, ly - 3, 90 * fl, 1.8); g.light(PX0, PG - p.r, p.r * 1.6, 1.2); g.light(26, 176, 26, 1.4); }
    },
    hud(G, w, ui) {
      const L = w.d, p = w.p; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffd8a0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a3a2a'); })); }
      ui.box(108, 26, 144, 48, 'rgba(60, 34, 14, 0.88)', '#ff8a1a'); ui.big(Math.floor(p.w) + ' KG', 180, 30, 20, '#ffffff', '#ffb050'); ui.text('GOAL ' + L.goal + ' KG', 180, 58, '#ffe0b0');
      // the skin: how close it is to splitting
      ui.box(20, 560, 200, 36, 'rgba(60, 34, 14, 0.88)', '#ff8a1a'); ui.text('SKIN', 46, 568, '#ffe0b0'); const st = Math.min(1, p.st); ui.px(70, 566, 140, 10, '#1a0e08'); ui.px(71, 567, 138 * st, 8, st > 0.8 ? '#ff2a1a' : st > 0.45 ? '#ff9a2a' : '#7ad04a');
      if (L.limit < 1) ui.text('BRITTLE', 140, 582, '#bcd8ff'); else if (hot(L, p.t)) ui.text('HOT: TWICE THE STRAIN', 140, 582, '#ffe060'); else if (rainAt(L, p.t)) ui.text(rainAt(L, p.t) === 2 ? 'RAIN: IT IS DRINKING' : 'RAIN COMING', 140, 582, '#bcd8ff');
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0e08'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#ff8a1a'); ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 8) { ui.box(30, 92, 300, 34, 'rgba(60, 34, 14, 0.92)', '#ff8a1a'); ui.text('TAP TO FEED IT. EACH CAN STRAINS THE SKIN', 180, 98, '#ffffff'); ui.text('LET IT SETTLE OR IT SPLITS', 180, 112, '#ffe0b0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(60, 34, 14, 0.92)', '#ff8a1a');
      ui.text('FIRST PRIZE!', 180, 244, '#ffb050'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0b0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#ff8a1a'); ui.text(d.line, 180, 352, '#ffe0b0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 200, 'rgba(60, 34, 14, 0.9)', '#ff8a1a');
      ui.big('GIANT PUMPKIN', 180, 168, 26, '#ffffff', '#ff8a1a'); ui.text('GROW THE COUNTY\'S BIGGEST', 180, 204, '#ffe0b0');
      ui.text('TAP TO FEED IT. EVERY CAN STRAINS', 180, 226, '#ffffff'); ui.text('THE SKIN: TOO FAST AND IT SPLITS', 180, 240, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 292, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 310, '#ffe0b0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(60, 34, 14, 0.92)', '#ff8a1a');
      ui.big(G.won ? 'COUNTY CHAMPION' : 'SPLAT', 180, 220, 22, '#ffffff', G.won ? '#ff8a1a' : '#c8a080'); ui.text(G.won ? 'THE BIGGEST AT EVERY FAIR' : 'TOO MUCH, TOO FAST', 180, 264, '#ffe0b0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ff8a1a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const p = w.p; return { lv: G.level, punch: !!G.punch, w: p.w, st: p.st, t: p.t, busy: p.split >= 0 || p.won >= 0 }; },
    intended(o, f) {
      if (o.punch || o.busy || f % 2) return { down: false };
      const L = LV[o.lv - 1], next = tapStrain(L, o.w, o.t), rn = Math.max(rainAt(L, o.t), rainAt(L, o.t + 2.2)), cap = rn ? 0.42 : 0.9;
      return { down: o.st + next <= cap, x: 180, y: 470 };
    },
  });
})();
