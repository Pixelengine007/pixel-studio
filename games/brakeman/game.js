// BRAKEMAN (arcade #8), new 13 Dec 2026 at the arcade quality bar. The Switchback Railway on the pier, summer 1904.
// You are the brakeman riding at the back of the car. Hold anywhere to pull the brake lever. Tight crests carry a speed sign: take one
// faster than its limit and the car leaves the rails; just under it and the passengers float out of their seats (airtime!). But every
// pull of the brake throws away speed you will need for the big hills: brake too much and you stall on the next climb.
// Five days: the first ride; the camel backs; the big drop; sea spray (wet rails, the brake grips less); the grand opening at dusk.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 1200, WH = 300, GY = 270, GR = 90, FR = 2, CHAIN = 26, MPH = 2.6;
  const LV = [
    { name: 'THE FIRST RIDE', line: 'BRAKE BEFORE THE TIGHT CRESTS', H0: 170, secs: [['S', 'T'], ['S', 'M']], time: 44, par: 30, B: 40 },
    { name: 'THE CAMEL BACKS', line: 'KEEP SPEED FOR THE BIG HILLS', H0: 180, secs: [['S', 'T', 'S'], ['M', 'T']], time: 46, par: 32, B: 40 },
    { name: 'THE BIG DROP', line: 'THE HIGHEST LIFT ON THE PIER', H0: 205, secs: [['S', 'S', 'T'], ['S', 'T']], time: 46, par: 33, B: 40 },
    { name: 'SEA SPRAY', line: 'WET RAILS: THE BRAKE GRIPS LESS', H0: 185, secs: [['S', 'T', 'S'], ['S', 'M', 'T']], time: 50, par: 36, B: 28, wet: true },
    { name: 'THE GRAND OPENING', line: 'THE MAYOR RIDES IN THE FRONT', H0: 200, secs: [['S', 'T', 'S'], ['S', 'S', 'T']], time: 50, par: 36, B: 40, dusk: true },
  ];
  S.defineSfx('clank', [{ type: 'square', f0: 1400, f1: 1300, at: 0, dur: 0.025, vol: 0.05 }]);
  S.defineSfx('screech', [{ type: 'sawtooth', f0: 2600, f1: 2400, at: 0, dur: 0.14, vol: 0.035 }, { type: 'noise', at: 0, dur: 0.14, vol: 0.05, bp: 4000, q: 2 }]);
  S.defineSfx('wheee', [{ type: 'sine', f0: 700, f1: 1500, at: 0, dur: 0.3, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.4, vol: 0.06, bp: 3000, q: 0.7 }]);
  S.defineSfx('derail', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.3, bp: 900, q: 0.5 }, { type: 'sawtooth', f0: 400, f1: 90, at: 0, dur: 0.5, vol: 0.1 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 1568, f1: 1568, at: 0, dur: 0.3, vol: 0.07 }, { type: 'triangle', f0: 2093, f1: 2093, at: 0.12, dur: 0.3, vol: 0.05 }]);
  const BRAKEMAN = { skin: 'skin', hair: ['wood', 2], hairStyle: 'short', top: 'jacket', c: ['#e8423c', 3], c2: ['white', 4], bottom: 'trousers', bc: ['#2a2a3a', 2], hat: 'flatcap', hc: ['#2a2a3a', 2], tache: true, iris: 'wood' };
  const RIDERS = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'bun', top: 'blouse', c: ['#f4c0d0', 3], bottom: 'skirt', bc: ['#f4c0d0', 2], hat: 'bigHat', hc: ['#f8f0e0', 4], band: '#e86a8a', iris: 'sp1' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#7ab8d8', 2], c2: ['#7ab8d8', 3], bottom: 'trousers', bc: ['cream', 3], hat: 'boater', hc: ['straw', 4], band: '#3a4a8a', neck: 'tie', acc: 'red', iris: 'wood' },
    { skin: 'skinB', hair: ['ink', 1], hairStyle: 'bob', top: 'blouse', c: ['#a8d8a0', 3], bottom: 'skirt', bc: ['#a8d8a0', 2], hat: 'boater', hc: ['straw', 4], band: '#4aa07a', iris: 'wood' },
    { skin: 'skin', hair: ['white', 3], hairStyle: 'short', top: 'jacket', c: ['ink', 2], c2: ['ink', 3], bottom: 'trousers', bc: ['ink', 1], hat: 'top', hc: ['ink', 1], band: 'gold', tache: true, neck: 'bow', acc: 'red', iris: 'rock' },
  ];
  let trk = null;
  const hAt = (x) => { const H = trk.H, i = Math.max(0, Math.min(H.length - 2, Math.floor(x))), f = x - i; return H[i] + (H[i + 1] - H[i]) * f; };
  const slopeAt = (x) => (hAt(x + 1) - hAt(x - 1)) / 2;
  // the track for one day: a chain lift and then crests whose heights are worked out from the energy a careful brakeman keeps
  function buildTrack(G, d) {
    const H = new Float32Array(WW + 2).fill(20), crests = [], lifts = []; let x = 0, h = 20;
    const seg = (x1, h1) => { for (let xx = Math.ceil(x); xx < x1 && xx <= WW; xx++) { const t = (xx - x) / (x1 - x); H[xx] = h1 + (h - h1) * (1 + Math.cos(Math.PI * t)) / 2; } x = x1; h = h1; };
    const flat = (len) => { for (let xx = Math.ceil(x); xx < x + len && xx <= WW; xx++) H[xx] = h; x += len; };
    flat(30);
    d.secs.forEach((sec) => {
      const lx0 = x; seg(x + 104, d.H0); lifts.push([lx0, x]); flat(8);
      let E = GR * d.H0 + 0.5 * 26 * 26, Elo = E, prev = d.H0;
      sec.forEach((type) => { let L = 0, w, hc;
        if (type === 'S') { L = G.rnd(80, 90); w = G.rnd(38, 44); hc = (E - 340 - 0.5 * (1.35 * L) ** 2) / GR; }
        else if (type === 'M') { L = G.rnd(104, 114); w = G.rnd(48, 54); hc = (E - 340 - 0.5 * (1.12 * L) ** 2) / GR; }
        else { w = G.rnd(58, 64); hc = (Elo - 560 - 0.5 * 22 * 22) / GR; }
        hc = Math.max(42, Math.min(d.H0 - 10, hc)); const valley = Math.max(12, Math.min(prev, hc) - G.rnd(42, 58));
        seg(x + w, valley); seg(x + w, hc); crests.push({ x, h: hc, lim: L, type, w, passed: false }); flat(2);
        if (L) { E = Math.min(E - 380, GR * hc + 0.5 * (0.92 * L) ** 2); Elo = GR * hc + 0.5 * (0.8 * L) ** 2; } else { E -= 460; Elo = E - 500; }
        prev = hc; });
      seg(x + 52, 14);
    });
    seg(x + 40, 20); const station = x; flat(160);
    return { H, crests, lifts, station, len: x };
  }
  // the ride photo: the car and its riders close up at the top of an airtime, framed like the pier photographer's print
  function photo(G, w) {
    const PW = 128, PH = 84, b = HD.Buf(PW, PH); HD.clear(b);
    for (let y = 0; y < PH; y++) b.rect(0, y, PW, 1, 'sky', y < 20 ? 3 : y < 46 ? 4 : 5); b.ell(100, 18, 14, 4, 'white', 5); b.ell(30, 26, 18, 4, 'white', 5);
    b.rect(0, 74, PW, 3, '#c8302a', 4); for (let x = 0; x < PW; x += 6) b.rect(x, 77, 2, 7, 'white', 4);
    const riders = [RIDERS[0], RIDERS[1], w.d.dusk ? RIDERS[3] : RIDERS[2]];
    riders.forEach((r, i) => PP.draw(b, 24 + i * 34, 86, r, { K: 2.3, id: 10 + i, expr: 'smile', look: 0, side: 1, arms: [[2.8, 0.2], [2.8, 0.2]] }));
    PP.draw(b, 118, 90, BRAKEMAN, { K: 2.3, id: 20, expr: 'smile', look: -0.5, side: 1, arms: [[1.0, 0.4], [1.1, 0.3]] });
    b.rect(0, 62, 112, 14, '#c8302a', (px, py) => (py < 64 ? 5 : py < 67 ? 4 : 3), 30); b.rect(0, 66, 112, 2, 'gold', 5, 30); b.outline(30);
    const o = new Uint32Array(PW * PH); HD.resolve(b, null, o, { night: 0, hour: G.mood.hour });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const cx = cv.getContext('2d'), im = cx.createImageData(PW, PH); new Uint32Array(im.data.buffer).set(o); cx.putImageData(im, 0, 0);
    w.photoCv = cv; w.photoT = 2.4; G.sfx('pop');
  }

  Stage.run({
    slug: 'brakeman', title: 'BRAKEMAN', lives: 3, world: { W: WW, H: WH }, scales: [2.0, 2.25, 2.6], levels: LV, far: true,
    hint: { type: 'hold', x: 180, y: 430 }, uiColors: { edge: '#e8c050', text: '#fff6e0', panel: 'rgba(16, 30, 44, 0.88)', dim: '#4a5a6a' },
    camera: (G, w) => { const c = w.car; if (!c) return { x: 120, y: 150, k: 2.25 }; const v = c.mode === 'run' ? c.v : CHAIN, k = v < 45 ? 2.6 : v < 105 ? 2.25 : 2.0; return { x: c.x + 36, y: (c.fly ? c.fy : GY - hAt(c.x)) - 8, k }; },
    establish: (G, w) => ({ x: w.car ? w.car.x + 60 : 120, y: 150, k: 2.0 }),
    setup(G) { return { car: null, gulls: [{ x: 0, y: 40, p: 0 }, { x: 90, y: 60, p: 2 }, { x: 200, y: 30, p: 4 }], joyT: 0, fearT: 0, brakeT: 0, clankT: 0, airT: 0, wheel: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; trk = buildTrack(G, d); w.trk = trk; G.goal = trk.crests.length + 1; G.limit = d.time; G.mood.hour = HD.hourKeys(d.dusk ? 0.9 : 0.42, 'day');
      w.photoDay = false; w.car = { x: trk.lifts[0][0] + 1, v: CHAIN, E: 0, mode: 'lift', fly: false, t: 0, next: 0, home: false }; w.lift = 0; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the pier, its trestles and the track, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const T = w.trk || trk; if (!T) return;
      g.rect(0, GY, WW, WH - GY, '#b88a5a', (px, py) => { const y = g.wy(py) - GY, x = g.wx(px); return y < 1 ? 4 : (x % 7) < 0.5 ? 2 : (Math.floor(x / 7) % 3 === 1 ? 4 : 3); });      // the pier's deck
      for (let x = 0; x < WW; x += 6) g.poly([[x, GY - 10], [x + 5, GY - 10], [x + 2.5, GY - 6]], ['#e8423c', '#ffd02a', '#3a8ee8', '#4cc070'][(x / 6 | 0) % 4], 4);      // bunting along the railing
      for (let x = 0; x < WW; x += 12) { g.rect(x, GY - 10, 1, 10, 'white', 4); } g.rect(0, GY - 10, WW, 1, 'white', 4); g.rect(0, GY - 5, WW, 0.8, 'white', 3);      // the railing along the far edge of the deck
      // trestles: white posts under the track and braces between them; their shadow falls on the deck
      for (let x = 2; x < T.len; x += 9) { const y0 = GY - hAt(x) + 2; g.rect(x - 0.5, y0, 1.1, GY - y0, 'white', (px) => (g.wx(px) > x ? 4 : 3)); g.rect(x - 2, GY + 1.5, 3, 0.8, '#8a6a4a', 2); }
      for (let x = 2; x + 9 < T.len; x += 9) { const ya = GY - hAt(x) + 2, yb = GY - hAt(x + 9) + 2; for (let k = 0; k < 9; k++) { const y1 = ya + k * 18, y2 = yb + k * 18 + 18; if (Math.max(y1, y2) > GY) break; g.line(x, y1, x + 9, Math.min(GY, y2), '#e8e4dc', 3, 0.5); g.line(x, Math.min(GY, ya + k * 18 + 18), x + 9, yb + k * 18, '#e8e4dc', 3, 0.5); } }
      // the track: ties and two red rails
      for (let x = 0; x < T.len; x += 0.5) { const y = GY - hAt(x); g.rect(x, y - 1.6, 0.6, 1.2, '#c8302a', 4); g.rect(x, y - 0.4, 0.6, 1.6, '#8a2a2a', 2); }
      for (let x = 1; x < T.len; x += 3) { const y = GY - hAt(x); g.rect(x - 0.6, y + 1, 1.4, 1.2, '#5a3a2a', 2); }
      // the chain up each lift, and the speed signs at the tight crests
      T.lifts.forEach(([x0, x1]) => { for (let x = x0; x < x1; x += 2) { const y = GY - hAt(x); g.rect(x, y - 2.4, 1.2, 0.6, 'ink', 2); } });
      T.crests.forEach((c) => { if (!c.lim) return; const sx = c.x + 7, sy = GY - c.h - 4; g.rect(sx - 0.4, sy, 0.8, 16, '#8a8a9a', 3); g.rect(sx - 5, sy - 7, 10, 7, 'white', 5); g.rect(sx - 5, sy - 7, 10, 0.8, 'red', 4); g.rect(sx - 5, sy - 1, 10, 0.8, 'red', 4); HD.btext(b, String(Math.round(c.lim / MPH)), g.X(sx), g.Y(sy - 5.6), 'red', 3, 'c'); });
      // the stations at either end, with striped awnings and flags
      [[4, 26], [T.station + 8, T.station + 70]].forEach(([x0, x1]) => { g.rect(x0, GY - 36, x1 - x0, 2, '#c8302a', 4); for (let x = x0; x < x1; x += 6) g.poly([[x, GY - 34], [x + 6, GY - 34], [x + 3, GY - 30]], (x / 6 | 0) % 2 ? 'white' : '#c8302a', 4); g.rect(x0, GY - 34, 1.2, 34, 'wood', 3); g.rect(x1 - 1.2, GY - 34, 1.2, 34, 'wood', 3); g.rect(x0, GY - 22, x1 - x0, 22, '#d8b888', (px, py) => (g.wy(py) < GY - 21 ? 4 : 3)); g.line(x0 + 4, GY - 36, x0 + 4, GY - 46, 'ink', 1, 0.4); g.poly([[x0 + 4.4, GY - 46], [x0 + 12, GY - 43], [x0 + 4.4, GY - 40]], '#3a8ee8', 4); });
    },
    // the far layer, moving at a quarter of the speed: sky, sea, the fair at the end of the pier, clouds and gulls
    far(G, w, b, cam, s) {
      const k = cam.k, hz = Math.round(320 + (GY - 40 - cam.y) * k * 0.35 - 60);
      for (let y = 0; y < Math.min(640, hz); y += 2) b.rect(0, y, 360, 2, 'sky', y < hz * 0.35 ? 3 : y < hz * 0.7 ? 4 : 5);
      for (let y = Math.max(0, hz); y < 640; y += 2) b.rect(0, y, 360, 2, '#1a8ad0', y < hz + 6 ? 4 : 3);
      for (let i = 0; i < 40; i++) { const x = ((i * 47.3 - cam.x * 0.25 * k) % 380 + 380) % 380 - 10, y = hz + 6 + (i * 13.7) % 60; b.rect(x, y, 6, 1, 'white', 5); }
      const fx = (wx) => 180 + (wx - cam.x * 0.25) * k * 0.55;
      for (let g0 = 0; g0 < 5; g0++) { const cx = fx(g0 * 300 + 120), cy = hz - 34 * k * 0.55, r = 24 * k * 0.55; if (cx < -80 || cx > 440) continue;
        b.rect(cx - 70, hz - 4, 140, 4, '#b88a5a', 3); for (let t = 0; t < 3; t++) { const tx = cx - 60 + t * 40; b.poly([[tx, hz - 4], [tx + 30, hz - 4], [tx + 15, hz - 26]], t % 2 ? '#e8423c' : '#f4e8d0', 4); }
        b.ell(cx, cy, r, r, 'ink', 1); b.ell(cx, cy, r - 1.5, r - 1.5, 'sky', 4); for (let q = 0; q < 8; q++) { const a = w.wheel + q / 8 * HD.TAU; b.line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'ink', 1, 1); b.rect(cx + Math.cos(a) * r - 2, cy + Math.sin(a) * r, 4, 3, ['#e8423c', '#ffd02a', '#3a8ee8'][q % 3], 4); } b.line(cx - r * 0.6, hz - 4, cx, cy, 'ink', 1, 1.4); b.line(cx + r * 0.6, hz - 4, cx, cy, 'ink', 1, 1.4); }
      for (let i = 0; i < 5; i++) { const x = ((i * 97 - cam.x * 0.1 * k) % 420 + 420) % 420 - 30, y = 40 + (i * 31) % 90; b.ell(x, y, 22, 6, 'white', 5); b.ell(x + 10, y - 4, 12, 5, 'white', 5); }
      w.gulls.forEach((gl) => { const x = ((gl.x - cam.x * 0.3 * k) % 400 + 400) % 400 - 20, y = gl.y + Math.sin(gl.p) * 6, fl = Math.sin(gl.p * 4) > 0; b.line(x - 4, y - (fl ? 2 : 0), x, y, 'white', 5, 1); b.line(x, y, x + 4, y - (fl ? 2 : 0), 'white', 5, 1); });
    },

    // ---------- the ride ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, c = w.car, T = trk; w.joyT -= dt; w.fearT -= dt; w.airT -= dt; w.wheel += dt * 0.3; w.gulls.forEach((gl) => { gl.p += dt * 2; gl.x += 14 * dt; });
      if (G.punch) return;
      const braking = I.down && c.mode === 'run'; w.braking = braking;
      if (c.mode === 'fly') { c.t += dt; c.fvy += GR * 1.6 * dt; c.fx += c.fvx * dt; c.fy += c.fvy * dt; c.spin += dt * 8; if (c.t > 1.2) { const cr = T.crests[c.next]; c.mode = 'run'; c.fly = false; c.x = cr.x + 1.5; c.E = GR * hAt(c.x) + 0.5 * 20 * 20; c.next++; G.gain(1); } return; }
      if (c.mode === 'stall') { c.t += dt; c.x -= 6 * dt * Math.max(0, 1 - c.t); if (c.t > 1.2) { const cr = T.crests[c.next]; c.mode = 'run'; c.x = cr.x + 1.5; c.E = GR * hAt(c.x) + 0.5 * 18 * 18; c.next++; G.gain(1); } return; }
      if (c.mode === 'station') { c.v = Math.max(0, c.v - 60 * dt); c.x += c.v * dt; return; }
      if (c.mode === 'lift') { const L = T.lifts[w.lift]; c.v = CHAIN; c.x += 70 * dt / Math.sqrt(1 + slopeAt(c.x) ** 2);      // the chain hauls the car up the lift at a steady clip w.clankT -= dt; if (w.clankT <= 0) { G.sfx('clank'); w.clankT = 0.08; }
        if (c.x >= L[1] + 3) { c.mode = 'run'; c.E = GR * hAt(c.x) + 0.5 * 26 * 26; } return; }
      // running free: speed from height and the energy left; the brake and the wheels take energy away
      const h = hAt(c.x), sl = slopeAt(c.x), vv = 2 * (c.E - GR * h); c.v = vv > 0 ? Math.sqrt(vv) : 0;
      if (c.v < 2.5 && sl > 0.02) { c.mode = 'stall'; c.t = 0; w.fearT = 1.4; G.hurt('STALLED!', c.x, GY - h - 10); return; }
      c.x += Math.max(c.v, 3) * dt / Math.sqrt(1 + sl * sl); c.E -= (FR + (braking ? d.B : 0)) * Math.max(c.v, 3) * dt;
      if (braking) { w.brakeT = 0.2; if (G.rand() < 0.7) G.parts.push({ x: c.x - 9, y: GY - h + 1, vx: -G.rnd(10, 30), vy: -G.rnd(5, 25), r: G.pick(['gold', 'fire', 'white']), life: 0.3, s: 0.8, g: 90 }); if (G.rand() < dt * 6) G.sfx('screech'); } else w.brakeT -= dt;
      if (c.v > 90) w.fearT = Math.max(w.fearT, 0.3);
      // a crest passed: too fast for its limit and the car leaves the rails; just under and everyone floats
      const cr = T.crests[c.next];
      if (cr && c.x >= cr.x) { const vc = Math.sqrt(Math.max(0, 2 * (c.E - GR * cr.h)));
        if (cr.lim && vc > cr.lim) { c.mode = 'fly'; c.fly = true; c.t = 0; c.fx = cr.x; c.fy = GY - cr.h - 3; c.fvx = vc * 0.9; c.fvy = -vc * 0.35; c.spin = 0; w.fearT = 2; G.hurt('OFF THE RAILS!', cr.x, GY - cr.h); G.sfx('derail'); G.shake(4, 0.4); if (!w.flewOnce && !S.fixed) { w.flewOnce = true; } return; }
        cr.passed = true; c.next++;
        if (cr.lim && vc >= 0.85 * cr.lim) { if (!w.photoDay && !S.fixed) { w.photoDay = true; photo(G, w); } w.airT = 0.7; w.joyT = 1.2; G.add(40 * G.level, cr.x, GY - cr.h - 24); G.float('AIRTIME!', cr.x, GY - cr.h - 30, 'gold'); G.sfx('wheee'); }
        else { G.add(10 * G.level, cr.x, GY - cr.h - 20); w.joyT = 0.6; }
        G.gain(1); }
      // the next lift catches the car; the station at the end of the day
      if (T.lifts[w.lift + 1] && c.x >= T.lifts[w.lift + 1][0]) { w.lift++; c.mode = 'lift'; }
      if (c.x >= T.station && !c.home) { c.home = true; c.mode = 'station'; G.sfx('bell'); G.add(50 * G.level, c.x, GY - 40); G.float('STATION!', c.x, GY - 46, 'white'); G.gain(1); }
    },
    idle(G, w, dt) { w.wheel += dt * 0.3; w.gulls.forEach((gl) => { gl.p += dt * 2; gl.x += 14 * dt; }); },

    // ---------- the car, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, c = w.car; if (!c) return; const T = trk;
      // the chain moving up the lift
      if (c.mode === 'lift') { const L = T.lifts[w.lift]; for (let x = L[0] + ((G.t * 40) % 4); x < L[1]; x += 4) { const y = GY - hAt(x); g.rect(x, y - 2.6, 1.6, 0.9, '#c8c8d0', 5); } }
      // the car: tilted with the track (or tumbling off it), four passengers, the brakeman at the back with his lever
      const x = c.fly ? c.fx : c.x, y = c.fly ? c.fy : GY - hAt(c.x) - 2.6, a = c.fly ? c.spin : Math.max(-0.96, Math.min(0.96, Math.atan(-slopeAt(c.x)))), ca = Math.cos(a), sa = Math.sin(a);
      const P = (lx, ly) => [x + lx * ca - ly * sa, y + lx * sa + ly * ca], id = G.id(), K = s * 0.5, lift = w.airT > 0 ? -2.4 : 0, fear = w.fearT > 0;
      const seat = [[8, 1], [1, 1], [-6, 1]], riders = [RIDERS[0], RIDERS[1], w.d.dusk ? RIDERS[3] : RIDERS[2]];
      seat.forEach(([lx, ly], i) => { const [sx, sy] = P(lx, ly + lift); PP.draw(b, g.X(sx), g.Y(sy), riders[i], { K, id: G.id(), lean: c.fly ? 0 : Math.sin(a) * 9, expr: c.mode === 'lift' ? 'hope' : w.airT > 0 ? 'smile' : fear ? 'fear' : 'smile', look: 0.6, blink: Math.sin(G.t * 1.4 + i) > 0.97, side: 1, arms: w.airT > 0 || (c.v > 70 && !fear) ? [[2.8, 0.2], [2.8, 0.2]] : fear ? [[1.6, 1.4], [1.6, 1.4]] : undefined }); });
      const [bx, by] = P(-13, 0); const br = w.braking, me = PP.draw(b, g.X(bx), g.Y(by), BRAKEMAN, { K: s * 0.55, id: G.id(), expr: fear ? 'fear' : w.airT > 0 ? 'smile' : 'calm', look: 0.8, side: 1, lean: (c.fly ? 0 : Math.sin(a) * 9) + (br ? -2.4 : 0.4), arms: br ? [[1.0, 0.4], [1.1, 0.3]] : [[0.6, 0.9], [0.7, 1.0]] });
      const lv0 = P(-10, 0), lvTop = br ? P(-15, -9) : P(-9, -10); b.line(g.X(lv0[0]), g.Y(lv0[1]), g.X(lvTop[0]), g.Y(lvTop[1]), '#8a8a9a', 4, Math.max(1, Math.round(s * 0.5))); b.ell(g.X(lvTop[0]), g.Y(lvTop[1]), s * 0.9, s * 0.9, 'red', 4);
      const body = [P(-11, -4.5), P(13, -4.5), P(14, 1.5), P(-11, 1.5)].map(([px, py]) => [px, py]); g.poly(body, '#c8302a', (px, py) => { const ly = (g.wx(px) - x) * -sa + (g.wy(py) - y) * ca; return ly < -3.6 ? 5 : ly < -2 ? 4 : 3; }, id);
      const trim = [P(-11, -2.6), P(13.6, -2.6), P(13.6, -1.8), P(-11, -1.8)]; g.poly(trim, 'gold', 5, id); [[-7, 2.4], [8, 2.4]].forEach(([lx, ly]) => { const [wx, wy] = P(lx, ly); g.ell(wx, wy, 1.6, 1.6, 'ink', 1, id); g.ell(wx, wy, 0.6, 0.6, '#c8c8d0', 4, id); }); b.outline(id);
    },
    hud(G, w, ui) {
      const c = w.car; if (!c) return; ui.text(String(G.score), 12, 10, '#fff6e0', 'l'); for (let i = 0; i < 3; i++) { const x = 322 + i * 11, on = i < G.lives; ui.px(x, 9, 9, 5, on ? '#c8302a' : '#1e2a3a'); ui.px(x + 1, 14, 2, 2, on ? '#1a1a22' : '#1e2a3a'); ui.px(x + 6, 14, 2, 2, on ? '#1a1a22' : '#1e2a3a'); }
      // the brass speedometer: the needle is the speed now, the red zone the next tight crest, the white mark how fast you will crest it if you let go
      const cx = 180, cy = 64, R = 30, vmax = 180, v = c.mode === 'run' ? c.v : c.mode === 'lift' ? CHAIN : 0, cr = trk.crests[c.next];
      for (let a = 0; a <= 60; a++) { const t = Math.PI * (1 + a / 60), vv = a / 60 * vmax, red = cr && cr.lim && vv > cr.lim, amber = cr && cr.lim && vv > cr.lim * 0.85 && !red; ui.px(cx + Math.cos(t) * R, cy + Math.sin(t) * R, 2, 2, red ? '#ff5a4a' : amber ? '#ffd02a' : '#e8c050'); }
      for (let q = 0; q <= 6; q++) { const t = Math.PI * (1 + q / 6); ui.px(cx + Math.cos(t) * (R - 4), cy + Math.sin(t) * (R - 4), 2, 2, '#fff6e0'); }
      const tn = Math.PI * (1 + Math.min(1, v / vmax)); for (let r = 0; r < R - 4; r += 1.5) ui.px(cx + Math.cos(tn) * r, cy + Math.sin(tn) * r, 2, 2, '#ff5a4a'); ui.px(cx - 2, cy - 2, 4, 4, '#e8c050');
      if (cr && c.mode === 'run') { const vp = Math.sqrt(Math.max(0, 2 * (c.E - FR * (cr.x - c.x) * 1.1 - GR * cr.h))), tp = Math.PI * (1 + Math.min(1, vp / vmax)); ui.px(cx + Math.cos(tp) * (R + 4) - 1, cy + Math.sin(tp) * (R + 4) - 1, 3, 3, vp < 8 ? '#8a8a9a' : '#ffffff'); }
      ui.text(Math.round(v / MPH) + ' MPH', cx, cy + 4, '#fff6e0'); ui.text(cr ? (cr.lim ? 'NEXT: MAX ' + Math.round(cr.lim / MPH) : 'NEXT: BIG HILL, KEEP SPEED') : 'STATION AHEAD', cx, cy + 14, cr && cr.lim ? '#ffb0a0' : '#c8e0ff');
    },
    overlay(G, w, ui) { if (w.photoT > 0 && w.photoCv && G.mode === 'play') { w.photoT -= 1 / 60; const k = Math.min(1, (2.4 - w.photoT) / 0.2); ui.px(110, 96, 140, 104, '#f8f4ec'); ui.image(w.photoCv, 116, 102); ui.text('RIDE PHOTO', 180, 190, '#5a4a3a'); if (k < 1) ui.px(0, 0, 360, 640, 'rgba(255, 255, 255, ' + (1 - k).toFixed(2) + ')'); } },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(16, 30, 44, 0.92)', '#e8c050');
      ui.text('ALL PASSENGERS SAFE', 180, 244, '#e8c050'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('TOMORROW ON THE PIER', 180, 300, '#c8d8e8'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff6e0', '#e8c050'); ui.text(d.line, 180, 352, '#c8d8e8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(16, 30, 44, 0.88)', '#e8c050');
      ui.big('BRAKEMAN', 180, 170, 36, '#fff6e0', '#e8c050'); ui.text('THE SWITCHBACK RAILWAY, 1904', 180, 216, '#c8d8e8');
      ui.text('HOLD ANYWHERE TO PULL THE BRAKE', 180, 246, '#fff6e0'); ui.text('TOO FAST OVER A TIGHT CREST: OFF!', 180, 260, '#ffb0a0'); ui.text('TOO SLOW UP A BIG HILL: STALLED', 180, 274, '#c8e0ff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#c8d8e8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; if (w.photoCv) { ui.px(110, 70, 140, 104, '#f8f4ec'); ui.image(w.photoCv, 116, 76); ui.text('THE RIDE PHOTO', 180, 164, '#5a4a3a'); } ui.box(40, 200, 280, 170, 'rgba(16, 30, 44, 0.92)', '#e8c050');
      ui.big(G.won ? 'WHAT A RIDE!' : 'RIDE CLOSED', 180, 220, 28, '#fff6e0', G.won ? '#e8c050' : '#ec7060'); ui.text(G.won ? 'THE MAYOR SHAKES YOUR HAND' : 'THE INSPECTOR SHUTS THE RAILWAY', 180, 264, '#c8d8e8'); ui.text('SCORE ' + G.score, 180, 284, '#fff6e0');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#e8c050'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const c = w.car, cr = trk.crests[c.next]; return { why: G.callT > 1.0 ? G.callTxt : '', mode: c.mode, x: c.x, E: c.E, v: c.v, cx: cr ? cr.x : 0, ch: cr ? cr.h : 0, lim: cr ? cr.lim : 0, punch: !!G.punch }; },
    intended(o) { if (o.mode !== 'run' || !o.cx || o.punch) return { down: false }; const vp = Math.sqrt(Math.max(0, 2 * (o.E - FR * (o.cx - o.x) * 1.15 - GR * o.ch))); return { down: !!(o.lim && vp > 0.93 * o.lim && o.v > 35), x: 180, y: 430 }; },      // brake on the way down, where it is quick
  });
})();
