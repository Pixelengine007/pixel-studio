// FRISBEE DOG (arcade #16), new 13 Dec 2026 at the arcade quality bar. A big city park, side on. Swipe up and out to throw the frisbee;
// Biscuit works out where it will come down, runs there, hops the hedges on his own and leaps to snatch it out of the air. Only catches
// in the air count, so throw it where he can get under it in time. Five rounds: the meadow; the hedges; the pond; Flash the greyhound; sunset.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 640, WH = 410, KP = 2.25, GY = 300, HAND = [50, 277], GRAV = 120, CL = 0.0062, CD = 0.0022, GD = 420, DVMAX = 92, DACC = 300, KS = 2.0, DT = 1 / 60, HW = 14, HH = 16, HOME = 62;
  const LV = [
    { name: 'THE MEADOW', line: 'SWIPE UP AND OUT TO THROW', goal: 3, time: 36, par: 18, hedges: [], hour: 0.38 },
    { name: 'THE HEDGES', line: 'HE JUMPS THEM ON HIS OWN', goal: 4, time: 44, par: 26, hedges: [170, 290, 420], hour: 0.42 },
    { name: 'THE POND', line: 'NOT IN THE WATER', goal: 4, time: 46, par: 28, hedges: [140], pond: [220, 320], hour: 0.46 },
    { name: 'FLASH', line: 'THE GREYHOUND WANTS IT TOO', goal: 4, time: 48, par: 30, hedges: [200], rival: true, hour: 0.5 },
    { name: 'SUNSET', line: 'MIND THE TREES', goal: 5, time: 54, par: 36, hedges: [160, 430], pond: [260, 340], trees: [[220, 64], [500, 60]], hour: 0.74 },
  ];
  S.defineSfx('throw', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.07, bp: 1800, q: 0.7 }]);
  S.defineSfx('bark', [{ type: 'sawtooth', f0: 420, f1: 260, at: 0, dur: 0.09, vol: 0.12, bp: 1200 }, { type: 'sawtooth', f0: 400, f1: 240, at: 0.14, dur: 0.09, vol: 0.1, bp: 1200 }]);
  S.defineSfx('snap', [{ type: 'square', f0: 900, f1: 1300, at: 0, dur: 0.05, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.08, bp: 2500, q: 1 }]);
  S.defineSfx('cheer', [{ type: 'noise', at: 0, dur: 0.7, vol: 0.12, bp: 1600, q: 0.4, att: 0.1 }, { type: 'triangle', f0: 660, f1: 880, at: 0.05, dur: 0.3, vol: 0.05 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.45, vol: 0.18, bp: 1200, q: 0.5 }, { type: 'sine', f0: 260, f1: 120, at: 0, dur: 0.2, vol: 0.08 }]);
  S.defineSfx('rustle', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.1, bp: 3000, q: 0.6 }]);
  S.defineSfx('whine', [{ type: 'sine', f0: 900, f1: 600, at: 0, dur: 0.35, vol: 0.06 }]);
  const JUNO = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'pigtails', top: 'tee', c: ['#ffd02a', 4], c2: ['#2ab0b0', 3], sleeves: 'short', bottom: 'shorts', bc: ['#2a4a8a', 3], iris: 'wood', bh: 0.92 };
  const FOLK = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'long', top: 'dress', c: ['#ff7a9a', 3], iris: 'sp1' }, { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['#3a8ad0', 3], bottom: 'trousers', bc: ['#e8d8b0', 4], iris: 'wood' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'curls', top: 'tee', c: ['#7ad05a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#5a4a8a', 2], iris: 'wood', bh: 0.75 }, { skin: '#e0b088', hair: ['white', 3], hairStyle: 'bun', top: 'blouse', c: ['#c86aff', 3], iris: 'wood' },
  ];
  const hsh = (a, c) => { let h = (a * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  let plan = null;

  // ---------- the rules, as plain steps the bot can run ahead exactly as the game runs them ----------
  function discStep(d, dt) { const v = Math.hypot(d.vx, d.vy); d.vy += (GRAV - CL * d.vx * Math.abs(d.vx)) * dt; d.vx -= CD * d.vx * v * dt; d.vy -= CD * d.vy * v * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += dt * 16; }
  function landing(d0) { const d = Object.assign({}, d0); for (let k = 0; k < 900 && d.y < GY - 1.5; k++) discStep(d, DT); return d.x; }
  const inPond = (L, x) => L.pond && x > L.pond[0] && x < L.pond[1];
  const inTree = (L, x, y) => (L.trees || []).some(([tx, tb]) => { const cy = GY - tb - 30; return ((x - tx) / 34) ** 2 + ((y - cy) / 30) ** 2 < 1; });
  function throwIt(st, L, vx, vy) { st.disc = { st: 'fly', x: HAND[0], y: HAND[1], vx, vy, r: 0 }; const dg = st.dog; dg.st = 'run'; dg.tx = Math.max(HOME, Math.min(WW - 20, landing(st.disc))); dg.waitT = 0;
    if (st.riv) { st.riv.st = 'wait'; st.riv.delay = 0.45; st.riv.tx = dg.tx; } }
  function hedgeAhead(L, x, dir) { for (const h of L.hedges) { if (dir > 0 && h - x > 3 && h - x < 13) return true; if (dir < 0 && x - (h + HW) > 3 && x - (h + HW) < 13) return true; } return false; }
  function sim(st, L, dt, ev) {
    const d = st.disc, dg = st.dog, rv = st.riv; st.t += dt;
    if (d && d.st === 'fly') { discStep(d, dt);
      if (inTree(L, d.x, d.y)) { d.st = 'tree'; d.tx = d.x; ev && ev.push('tree'); }
      else if (d.y >= GY - 1.5) { d.y = GY - 1.5; if (inPond(L, d.x)) { d.st = 'pond'; d.y = GY + 2; ev && ev.push('pond'); } else { d.st = 'ground'; ev && ev.push('ground'); } }
      if (d.x > WW - 8) { d.x = WW - 8; d.vx = -Math.abs(d.vx) * 0.2; } if (d.x < 4) { d.x = 4; d.vx = Math.abs(d.vx) * 0.2; } }
    // Biscuit
    const air = dg.st === 'air', dir = dg.vx >= 0 ? 1 : -1, mx = dg.x + 9 * (dg.face || 1), my = dg.y - 15;
    if (d && d.st === 'fly' && !dg.has && Math.hypot(d.x - mx, d.y - my) < 7.5) { d.st = 'held'; dg.has = true; ev && ev.push(air ? (dg.hop ? 'hedge' : 'air') : 'run'); }
    if (air) { dg.vy += GD * dt; dg.x += dg.vx * dt; dg.y += dg.vy * dt; if (dg.y >= GY) { dg.y = GY; dg.vy = 0; dg.st = dg.has ? 'back' : 'run'; dg.hop = false; } }
    else if (dg.st === 'run') {
      const tgt = d && (d.st === 'ground' || d.st === 'pond' || d.st === 'tree') ? d.x : dg.tx, dx = tgt - dg.x, want = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * DVMAX;
      dg.vx += Math.max(-DACC * dt, Math.min(DACC * dt, want - dg.vx)); if (Math.abs(dg.vx) > 2) dg.face = Math.sign(dg.vx);
      let nx = dg.x + dg.vx * dt; if (L.pond && !(d && d.st === 'pond')) { if (dg.x <= L.pond[0] && nx > L.pond[0] - 2) { nx = L.pond[0] - 2; dg.vx = 0; } if (dg.x >= L.pond[1] && nx < L.pond[1] + 2) { nx = L.pond[1] + 2; dg.vx = 0; } }
      dg.x = nx; if (hedgeAhead(L, dg.x, dg.face || 1)) { dg.st = 'air'; dg.hop = true; dg.vy = -Math.sqrt(2 * GD * (HH + 6)); dg.vx = (dg.face || 1) * Math.max(Math.abs(dg.vx), 62); }
      // leap for it: if it is coming down within reach, jump to where it will be
      if (dg.st === 'run' && d && d.st === 'fly' && Math.abs(d.x - dg.x) < 34 && GY - d.y > 10 && GY - d.y < 54 && d.vy > -20) {
        for (const T of [0.26, 0.34, 0.42]) { const p = Object.assign({}, d); for (let k = 0; k < Math.round(T / DT); k++) discStep(p, DT); const fdir = p.x >= dg.x ? 1 : -1, vxl = (p.x - 9 * fdir - dg.x) / T, vyl = (p.y + 15 - dg.y - 0.5 * GD * T * T) / T;
          if (Math.abs(vxl) < 150 && vyl > -330 && vyl < -40 && !inPond(L, dg.x + vxl * T)) { dg.st = 'air'; dg.hop = false; dg.vx = vxl; dg.vy = vyl; dg.face = fdir; break; } } }
      if (d && (d.st === 'ground') && Math.abs(d.x - dg.x) < 5 && !dg.has) { d.st = 'held'; dg.has = true; ev && ev.push('pickup'); dg.st = 'back'; }
      if (d && d.st === 'pond' && !dg.has && L.pond && dg.x >= L.pond[0] - 3 && dg.x <= L.pond[1] + 3) { dg.st = 'swim'; }
      if (d && d.st === 'tree' && Math.abs(d.x - dg.x) < 8) { dg.st = 'bark'; dg.barkT = 1.6; ev && ev.push('barkstart'); } }
    else if (dg.st === 'swim') { const sx = d ? d.x : dg.x; dg.y = GY + 3; if (!dg.has) { dg.x += Math.sign(sx - dg.x) * 34 * dt; dg.face = Math.sign(sx - dg.x) || 1; if (d && Math.abs(sx - dg.x) < 4) { d.st = 'held'; dg.has = true; ev && ev.push('fetch'); } } else { dg.face = -1; dg.x -= 34 * dt; if (dg.x <= L.pond[0] - 2) { dg.x = L.pond[0] - 2; dg.y = GY; dg.st = 'back'; } } }
    else if (dg.st === 'bark') { dg.barkT -= dt; if (dg.barkT <= 0) { dg.st = 'back'; st.disc = null; ev && ev.push('lost'); } }
    else if (dg.st === 'back') { dg.face = -1; dg.vx = -130; let nx = dg.x + dg.vx * dt; if (L.pond && dg.x >= L.pond[1] && nx < L.pond[1] + 2) { dg.st = 'swimback'; nx = L.pond[1] - 1; } dg.x = nx; if (hedgeAhead(L, dg.x, -1)) { dg.st = 'air'; dg.hop = true; dg.vy = -Math.sqrt(2 * GD * (HH + 6)); dg.vx = -90; }
      if (dg.x <= HOME) { dg.x = HOME; dg.vx = 0; dg.st = 'sit'; dg.has = false; st.disc = null; ev && ev.push('home'); } }
    else if (dg.st === 'swimback') { dg.y = GY + 3; dg.x -= 34 * dt; dg.face = -1; if (dg.x <= L.pond[0] - 2) { dg.x = L.pond[0] - 2; dg.y = GY; dg.st = 'back'; } }
    if (st.disc && st.disc.st === 'held') { st.disc.x = dg.x + 10 * (dg.face || 1); st.disc.y = dg.y - 14; }
    // Flash the greyhound, faster on the flat but slow off the mark, and he cannot leap
    if (rv && rv.st !== 'home') { if (rv.st === 'wait') { rv.delay -= dt; if (rv.delay <= 0 && d && (d.st === 'fly' || d.st === 'ground')) rv.st = 'run'; }
      else if (rv.st === 'run') { const tgt = d && d.st === 'ground' ? d.x : rv.tx, dx = tgt - rv.x; rv.vx = Math.abs(dx) < 3 ? 0 : Math.sign(dx) * 112; rv.x += rv.vx * dt; if (Math.abs(rv.vx) > 1) rv.face = Math.sign(rv.vx);
        if (d && !dg.has && (d.st === 'ground' || (d.st === 'fly' && GY - d.y < 13)) && Math.abs(d.x - (rv.x + 10 * (rv.face || -1))) < 7) { d.st = 'stolen'; rv.st = 'off'; rv.offT = 1.6; ev && ev.push('steal'); if (dg.st === 'run') { dg.st = 'back'; } } }
      else if (rv.st === 'off') { rv.x += 120 * dt; rv.face = 1; rv.offT -= dt; if (d) { d.x = rv.x + 10; d.y = GY - 13; } if (rv.offT <= 0) { rv.st = 'home'; rv.x = 600; if (dg.st === 'sit') st.disc = null; } } }
    if (rv && rv.st === 'home') { rv.x += (560 - rv.x) * Math.min(1, dt * 2); rv.face = -1; }
  }

  // ---------- Biscuit, drawn at any moment of a run or a leap ----------
  function dogArt(g, b, x, y, face, pose, ph, has, t, G, grey) {
    const id = G.id(), f = face || 1, k = grey ? 1.05 : 1, tan = grey ? '#a8acb8' : '#d8a060', wh = grey ? '#c8ccd8' : '#fff4e8', air = pose === 'air', swim = pose === 'swim', sit = pose === 'sit';
    const legY = swim ? 0 : air ? -2 : 0, ry = y - (sit ? 6 : 9) * k, st = Math.floor(ph * 2) % 4;
    if (!swim) { const legs = sit ? [[-5, 3, 0], [4, 0, 0]] : [[-6, 0, st === 0 ? 1.4 : -1.4], [-4, 0, st === 2 ? 1.4 : -1.4], [4, 0, st === 1 ? 1.4 : -1.4], [6, 0, st === 3 ? 1.4 : -1.4]];
      legs.forEach(([lx, , sw]) => { const bx = x + lx * f * k, by = ry + 3; if (air) g.line(bx, by, bx - f * (lx < 0 ? 5 : -5), by + 4, tan, 3, 1.6 * k, id); else g.line(bx, by, bx + sw * f, y + legY, tan, 3, 1.6 * k, id); }); }
    const tw = Math.sin(t * (has ? 18 : 12)) * 0.6; g.line(x - 8 * f * k, ry - 1, x - (12 + tw) * f * k, ry - 6 + (sit ? -2 : 0), tan, 4, 1.4 * k, id);
    g.ell(x, ry, (sit ? 7 : 9) * k, (grey ? 4 : 5) * k, tan, (px, py, nx, ny) => (ny < -0.4 ? 5 : ny > 0.4 ? 3 : 4), id); g.ell(x + 2 * f * k, ry + 2 * k, 5 * k, 2.6 * k, wh, 4, id);
    const hx = x + (sit ? 6 : 8.5) * f * k, hy = ry - (air ? 4 : 5) * k; g.ell(hx, hy, 4.2 * k, 3.8 * k, tan, (px, py, nx, ny) => (nx * f > 0.3 && ny > 0 ? 5 : ny < -0.4 ? 5 : 4), id); g.ell(hx + 3.4 * f * k, hy + 1.2 * k, (grey ? 3.4 : 2.6) * k, 1.6 * k, wh, 4, id); g.ell(hx + (grey ? 6.4 : 5.6) * f * k, hy + 0.6 * k, 0.9 * k, 0.8 * k, 'ink', 1, id);
    if (pose === 'air' || has || pose === 'bark') g.poly([[hx + 1.6 * f * k, hy + 2.4 * k], [hx + 5.6 * f * k, hy + 2.6 * k], [hx + 3 * f * k, hy + 4 * k]], '#c84a5a', 3, id);
    g.ell(hx + 1.2 * f * k, hy - 1.2 * k, 0.7 * k, 0.7 * k, 'ink', 0, id); g.rect(hx + 1.2 * f * k - 0.2, hy - 1.5 * k, 0.4, 0.4, 'white', 5, id);
    const flap = air ? -3 : swim ? 0 : Math.sin(ph * 3) * 0.8; g.poly([[hx - 2 * f * k, hy - 3 * k], [hx - 0.4 * f * k, hy - 3.4 * k], [hx - (3.4 - (air ? 4 : 0)) * f * k, hy + (air ? -6 : 2.6 + flap) * k]], grey ? '#8a8e9a' : '#9a6a3a', 3, id);
    g.rect(x + 5 * f * k - 1.2, ry - 4.6 * k, 2.4, 1.6 * k, '#e8302a', 4, id); b.outline(id);
    if (swim) { g.ell(x, y - 1, 10, 1.6, 'white', 5); }
  }
  function discArt(g, x, y, r, tilt) { g.ell(x, y, 5.6, 2 + Math.abs(Math.sin(tilt)) * 0.8, '#e8302a', (px, py, nx, ny) => (ny < -0.2 ? 5 : ny > 0.4 ? 2 : 3)); g.ell(x, y - 0.4, 3.2, 0.9, '#ff7a5a', 4); g.ell(x - 1.6, y - 0.8, 1, 0.4, 'white', 5); }

  Stage.run({
    slug: 'frisbee-dog', title: 'FRISBEE DOG', lives: 3, world: { W: WW, H: WH }, scales: [1.7, KP, 3.0], levels: LV, far: true,
    hint: { type: 'swipe', x: 120, y: 520, x2: 200, y2: 420 }, uiColors: { edge: '#ff7a5a', text: '#fffaf0', panel: 'rgba(24, 48, 40, 0.9)', dim: '#5a7a6a' },
    camera: (G, w) => { const st = w.st; if (!st) return { x: 110, y: GY - 62, k: KP }; const dg = st.dog, d = st.disc; let x0 = Math.min(dg.x, d && d.st !== 'held' ? d.x : dg.x, 40), x1 = Math.max(dg.x, d && d.st !== 'held' ? d.x : dg.x, 140); if (dg.st === 'sit') { x0 = 34; x1 = 140; }
      const k = x1 - x0 > 115 ? 1.7 : KP, top = d && d.st === 'fly' ? d.y : GY, cy = Math.min(GY - 140 / k, top + 320 / k - 30); return { x: (x0 + x1) / 2, y: cy, k }; },      // the ground low on the screen, rising to keep a high disc in view
    establish: () => ({ x: 120, y: GY - 82, k: 1.7 }),
    setup(G) { return { st: null, ducks: [0, 1, 2], cheerT: 0, throwT: 0, catchT: 0, msg: null }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = { t: 0, disc: null, dog: { x: HOME, y: GY, vx: 0, vy: 0, st: 'sit', face: 1, has: false }, riv: d.rival ? { x: 560, y: GY, vx: 0, st: 'home', face: -1 } : null }; w.cheerT = 0; plan = null;
      const h = HD.hourKeys(d.hour, 'day'); G.mood.night = 0; G.mood.hour = h; G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the park, drawn once per round: the meadow, trees and picnics behind, the hedges, the pond, the low trees ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], rG = HD.RI['#6ac04a'], rG2 = HD.RI['#5ab040'], rPath = HD.RI['#e0c89a'], W0 = b.W, H0 = b.H, R = b.R, Sh = b.S;
      for (let py = 0; py < H0; py++) { const y = (py + 0.5) / s; if (y < GY - 30) continue; for (let px = 0; px < W0; px++) { const x = (px + 0.5) / s, i = py * W0 + px; let r = -1, v = 0;
        if (y >= GY - 30 && y < GY) { const hill = GY - 30 + Math.sin(x * 0.018) * 4 + Math.sin(x * 0.045 + 1) * 2; if (y > hill) { r = rG2; v = y < hill + 1.5 ? 4 : 3; } }
        if (y >= GY) { r = rG; v = y < GY + 1.2 ? 5 : y < GY + 6 ? 4 : 3; if (y > GY + 18 && y < GY + 24) { r = rPath; v = y < GY + 19 ? 4 : hsh(Math.floor(x * 1.2), Math.floor(y * 1.2)) < 0.08 ? 2 : 3; } if (r === rG && hsh(Math.floor(x / 2.6), Math.floor(y / 2)) < 0.035) v = 4; }
        if (r >= 0) { R[i] = r; Sh[i] = v; b.EM[i] = 0; b.ID[i] = 0; } } }
      for (let k = 0; k < 40; k++) { const x = 8 + k * 16 + hsh(k, 21) * 10, y = GY + 30 + hsh(k, 22) * 70; if (y > WH - 4) continue; for (let q = 0; q < 6; q++) { const fx = x + (hsh(k, q) - 0.5) * 8, fy = y + (hsh(q, k) - 0.5) * 4; g.line(fx, fy, fx, fy + 3, '#3a8a3a', 3, 0.5); g.ell(fx, fy, 1, 0.9, ['#ffffff', '#ffd84a', '#ff7aa0', '#c8a0ff'][(k + q) % 4], 4); } }
      // trees behind the meadow and people picnicking under them
      for (let k = 0; k < 14; k++) { const x = 20 + k * 47 + hsh(k, 1) * 20, base = GY - 22 + hsh(k, 2) * 6, r = 16 + hsh(k, 3) * 8; if (d.trees && d.trees.some(([tx]) => Math.abs(tx - x) < 40)) continue; g.rect(x - 1.6, base - r, 3.2, r, 'wood', 2); [[0, -r * 1.1, 1], [-r * 0.6, -r * 0.8, 0.7], [r * 0.6, -r * 0.85, 0.72], [0, -r * 1.6, 0.6]].forEach(([ox, oy, sc]) => g.ell(x + ox, base + oy, r * sc, r * sc * 0.85, '#3a9a3a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.35 ? 4 : nx * 0.5 - ny * 0.7 < -0.5 ? 2 : 3))); }
      for (let k = 0; k < 5; k++) { const x = 90 + k * 118 + hsh(k, 5) * 30, y = GY - 4; if ((d.pond && x > d.pond[0] - 30 && x < d.pond[1] + 30) || d.hedges.some((h) => Math.abs(h - x) < 30)) continue; g.ell(x, y, 13, 2.6, k % 2 ? '#e84a4a' : '#3a8ad0', 4); for (let q = 0; q < 6; q++) g.rect(x - 11 + q * 4, y - 1.6, 2, 3.2, 'white', 5);
        PP.draw(b, g.X(x - 5), g.Y(y + 1), FOLK[k % 4], { K: s * 0.42, id: 0, expr: 'smile', look: -0.4, side: -1, arms: [[0.6, 1.2], [0.6, 1.2]] }); PP.draw(b, g.X(x + 5), g.Y(y + 1), FOLK[(k + 1) % 4], { K: s * 0.4, id: 0, expr: 'smile', look: -0.6, side: -1, arms: [[0.6, 1.2], [0.6, 1.2]] }); g.rect(x + 9, y - 4, 4, 3, '#c8783a', 3); }
      // the low trees on the sunset round: their crowns catch a high throw
      (d.trees || []).forEach(([tx, tb]) => { const cy = GY - tb - 30; g.rect(tx - 3, cy + 10, 6, GY - cy - 10, 'wood', (px) => (g.wx(px) > tx ? 3 : 2)); [[0, 0, 34, 30], [-20, 8, 18, 15], [22, 6, 18, 16], [0, -18, 22, 16]].forEach(([ox, oy, rx, ry]) => g.ell(tx + ox, cy + oy, rx, ry, '#3a9040', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.35 ? 4 : nx * 0.5 - ny * 0.7 < -0.5 ? 2 : 3))); });
      // the pond
      if (d.pond) { const [p0, p1] = d.pond; g.ell((p0 + p1) / 2, GY + 1, (p1 - p0) / 2 + 3, 5, '#8a7a5a', 3); g.ell((p0 + p1) / 2, GY + 0.6, (p1 - p0) / 2, 4, '#3a9ad0', (px, py, nx, ny) => (ny < -0.4 ? 5 : 4)); for (let k = 0; k < 8; k++) { const rx = p0 + 4 + k * (p1 - p0 - 8) / 7; g.line(rx, GY - 1, rx + 0.6, GY - 8 - hsh(k, 9) * 4, '#4a8a3a', 3, 0.6); g.ell(rx + 0.6, GY - 8 - hsh(k, 9) * 4, 0.6, 1.4, '#8a5a3a', 3); } }
      // hedges
      d.hedges.forEach((h) => { const id = G.id(); g.ell(h + HW / 2, GY - HH / 2 + 1, HW / 2 + 2, HH / 2 + 1, '#2e8a3a', (px, py, nx, ny) => (nx * 0.5 - ny * 0.8 > 0.4 ? 4 : ny > 0.5 ? 2 : 3), id); for (let k = 0; k < 4; k++) g.ell(h + 1 + k * 4, GY - HH + 2 + (k % 2), 3.4, 3, '#3a9a42', (px, py, nx, ny) => (ny < -0.3 ? 5 : 4), id); for (let k = 0; k < 5; k++) g.ell(h + 2 + hsh(h, k) * (HW - 4), GY - HH + 4 + hsh(k, h) * (HH - 6), 0.8, 0.8, k % 2 ? 'white' : '#ffd84a', 4, id); b.outline(id); });
    },
    far(G, w, b, cam, s) {
      const k = cam.k, hz = Math.round((GY - 34 - cam.y) * k + 320), sx = cam.x;
      for (let y = 0; y < hz + 40; y += 2) b.rect(0, y, 360, 2, 'sky', y < hz * 0.35 ? 2 : y < hz * 0.6 ? 3 : y < hz * 0.85 ? 4 : 5);
      const sunX = 300 - (G.level >= 5 ? 0 : 0), sunY = G.level >= 5 ? hz - 40 : 60; b.ell(sunX, sunY, 18, 18, G.level >= 5 ? '#ffb070' : '#fff4c0', 5, 0, 1); b.ell(sunX, sunY, 12, 12, 'white', 5, 0, 1);
      for (let i = 0; i < 7; i++) { const x = ((i * 89 - sx * 0.08 * k - G.t * 2.5) % 470 + 470) % 470 - 55, y = 30 + (i * 37) % 130, r = 14 + (i % 3) * 6; b.ell(x, y + 4, r * 1.6, r * 0.5, 'white', 4); b.ell(x - r * 0.6, y, r * 0.7, r * 0.6, 'white', 5); b.ell(x + r * 0.3, y - r * 0.3, r * 0.85, r * 0.75, 'white', 5); b.ell(x + r * 1.1, y + 1, r * 0.6, r * 0.5, 'white', 5); }
      for (let i = 0; i < 16; i++) { const x = ((i * 31 - sx * 0.2 * k) % 500 + 500) % 500 - 70, hgt = 20 + (i * 37) % 46, wd = 12 + (i % 3) * 6; b.rect(x, hz - hgt, wd, hgt + 40, '#a8b8d0', i % 2 ? 4 : 3); for (let q = 0; q < hgt / 7; q++) b.rect(x + 3, hz - hgt + 3 + q * 7, wd - 6, 2, '#c8d8ec', 4); }
      for (let x = 0; x < 360; x += 2) { const wx = x / k + sx * 0.4, top = hz + 6 - (Math.sin(wx * 0.05) * 0.5 + Math.sin(wx * 0.11 + 2) * 0.5) * 8; b.rect(x, Math.round(top), 2, 80, '#6aa86a', 4); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, st = w.st; w.throwT -= dt; w.cheerT -= dt; w.catchT -= dt;
      if (G.punch) return;
      if (st.dog.st === 'sit' && !st.disc && I.released && I.swipe && I.swipe.len > 20 && I.swipe.dy < -4 && I.swipe.dx > 4) { const ang = Math.max(0.05, Math.min(1.3, Math.atan2(-I.swipe.dy, I.swipe.dx))), sp = Math.max(50, Math.min(230, I.swipe.len / 2.25 * KS));
        throwIt(st, d, sp * Math.cos(ang), -sp * Math.sin(ang)); w.throwT = 0.3; G.sfx('throw'); G.sfx('bark'); }
      const ev = []; sim(st, d, dt, ev);
      ev.forEach((e) => { const dg = st.dog, x = dg.x, y = dg.y - 30;
        if (e === 'air' || e === 'hedge' || e === 'run') { const pts = (e === 'hedge' ? 60 : e === 'air' ? 40 : 25) * G.level; G.add(pts, x, y); G.float(e === 'hedge' ? 'HEDGE CATCH!' : e === 'air' ? 'AIR CATCH!' : 'CATCH!', x, y - 10, 'gold'); G.sfx('snap'); G.sfx('cheer'); w.cheerT = 1.4; w.catchT = 1.0; G.gain(1);
          if (e !== 'run' && G.mode === 'play') G.closeUp(x + 6, dg.y - 14, 3.0, 0.5); }
        else if (e === 'pickup') { G.float('ON THE GROUND...', x, y, 'white'); G.sfx('whine'); }
        else if (e === 'pond') { G.float('SPLASH!', st.disc.x, GY - 16, 'white'); G.sfx('splash'); G.burst(st.disc.x, GY - 2, 14, ['white', '#8ad0ff'], 50, 90, 1); }
        else if (e === 'tree') { G.float('STUCK!', st.disc.x, st.disc.y - 8, 'white'); G.sfx('rustle'); }
        else if (e === 'barkstart') { G.sfx('bark'); }
        else if (e === 'lost') { G.hurt('UP THE TREE!', x, GY - 50); }
        else if (e === 'steal') { G.float('STOLEN!', st.riv.x, GY - 30, 'white'); G.sfx('bark'); } });
      w.ducks.forEach((q, k) => (w.ducks[k] = q));
    },
    idle(G, w, dt) {},

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, dg = st.dog;
      // ducks on the pond
      if (d.pond) for (let k = 0; k < 3; k++) { const span = d.pond[1] - d.pond[0] - 16, x = d.pond[0] + 8 + ((t * 6 + k * span / 3) % span), y = GY - 0.5, id = G.id(); g.ell(x, y, 2.6, 1.6, k ? '#ffd84a' : '#8a6a4a', 4, id); g.ell(x + 2, y - 1.6, 1.2, 1.1, k ? '#ffe06a' : '#2a7a4a', 4, id); g.rect(x + 3, y - 1.8, 1.2, 0.6, '#ff8a2a', 4, id); b.outline(id); }
      // Juno, winding up and throwing; the cheering picnic crowd raises a cheer on a catch
      { const th = w.throwT > 0, ready = dg.st === 'sit' && !st.disc; PP.draw(b, g.X(40), g.Y(GY), JUNO, { K: g.s * 0.95, id: G.id(), expr: w.catchT > 0 ? 'smile' : st.disc && st.disc.st === 'fly' ? 'hope' : 'smile', look: 0.7, blink: (t % 3.6) < 0.1, side: 1, arms: th ? [[2.0, 0.2], [0.5, 0.6]] : ready ? [[1.2, 1.4], [0.5, 0.6]] : w.catchT > 0 ? [[2.8, 0.2], [2.8, 0.2]] : [[0.4, 0.5], [0.4, 0.5]] });
        if (ready) discArt(g, 47, GY - 17, 0, 0.2); }
      if (w.cheerT > 0) for (let k = 0; k < 5; k++) { const x = 90 + k * 118 + hsh(k, 5) * 30; if (Math.abs(x - G.cam.x) < 120 && !(d.pond && x > d.pond[0] - 30 && x < d.pond[1] + 30) && !d.hedges.some((h) => Math.abs(h - x) < 30)) HD.btext(b, 'YAY!', g.X(x), g.Y(GY - 26 - Math.abs(Math.sin(t * 8 + k)) * 3), '#ffd84a', 5, 'c'); }
      // Flash
      if (st.riv) { const rv = st.riv; dogArt(g, b, rv.x, rv.y, rv.face || -1, rv.st === 'run' || rv.st === 'off' ? 'run' : 'sit', t * (rv.st === 'run' || rv.st === 'off' ? 9 : 0), rv.st === 'off', t, G, true); }
      // Biscuit
      { const pose = dg.st === 'air' ? 'air' : dg.st === 'swim' || dg.st === 'swimback' ? 'swim' : dg.st === 'sit' ? 'sit' : dg.st === 'bark' ? 'bark' : 'run', run = Math.abs(dg.vx) > 4 || dg.st === 'back'; g.shadow(dg.x, GY + 0.6, 8, 1.6);
        dogArt(g, b, dg.x, dg.y, dg.face, pose, run ? t * 9 : 0, dg.has, t, G, false); if (dg.st === 'bark' && Math.floor(t * 4) % 2) HD.btext(b, 'WOOF!', g.X(dg.x), g.Y(dg.y - 34), 'white', 5, 'c'); }
      // the disc: in the air with a trail, on the ground, in his mouth, in a tree
      const ds = st.disc; if (ds) { if (ds.st === 'fly') { for (let k = 1; k <= 4; k++) g.rect(ds.x - ds.vx * 0.012 * k - 0.6, ds.y - ds.vy * 0.012 * k - 0.3, 1.2, 0.6, 'white', 5 - k, 0, 0); discArt(g, ds.x, ds.y, ds.r, ds.r); }
        else if (ds.st !== 'stolen') discArt(g, ds.x, ds.y, 0, 0.2); else discArt(g, ds.x, ds.y, 0, 0.2); }
      // while you aim: the start of the throw
      const I = G.in; if (dg.st === 'sit' && !st.disc && I.down && I.dy < -4 && I.dx > 2 && Math.hypot(I.dx, I.dy) > 14 && G.mode === 'play') { const ang = Math.max(0.05, Math.min(1.3, Math.atan2(-I.dy, I.dx))), sp = Math.max(50, Math.min(230, Math.hypot(I.dx, I.dy) / 2.25 * KS)), p = { x: HAND[0], y: HAND[1], vx: sp * Math.cos(ang), vy: -sp * Math.sin(ang), r: 0 };
        for (let k = 1; k <= 30; k++) { discStep(p, DT); if (k % 4 === 0) g.rect(p.x - 0.5, p.y - 0.5, 1, 1, 'white', 5, 0, 1); } }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#fffaf0', '#ffd8c0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got; ui.px(x - 7, 10, 14, 6, '#06040c'); ui.px(x - 6, 11, 12, 4, on ? '#e8302a' : '#2a4a3a'); ui.px(x - 3, 11, 6, 1, on ? '#ff8a6a' : '#3a5a4a'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#06040c'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ff9a5a'); ui.text(d.name, 180, 624, '#fffaf0');
      if (G.level === 1 && G.rt < 5 && G.mode === 'play') { ui.box(70, 150, 220, 30, 'rgba(24, 48, 40, 0.88)', '#ff7a5a'); ui.text('SWIPE UP AND OUT TO THROW', 180, 156, '#fffaf0'); ui.text('ONLY CATCHES IN THE AIR COUNT', 180, 168, '#ffd8c0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(24, 48, 40, 0.92)', '#ff7a5a');
      ui.text('GOOD BOY, BISCUIT!', 180, 244, '#ff7a5a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#c8e0d0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fffaf0', '#ff7a5a'); ui.text(d.line, 180, 352, '#c8e0d0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(24, 48, 40, 0.9)', '#ff7a5a');
      ui.big('FRISBEE', 180, 160, 30, '#fffaf0', '#ff7a5a'); ui.big('DOG', 180, 194, 30, '#fffaf0', '#ff7a5a'); ui.text('JUNO, BISCUIT AND A RED FRISBEE', 180, 236, '#c8e0d0');
      ui.text('SWIPE UP AND OUT TO THROW', 180, 260, '#fffaf0'); ui.text('BISCUIT RUNS AND LEAPS ON HIS OWN', 180, 274, '#fffaf0'); ui.text('ONLY CATCHES IN THE AIR COUNT', 180, 292, '#ffd8c0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 330, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 348, '#c8e0d0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(24, 48, 40, 0.92)', '#ff7a5a');
      ui.big(G.won ? 'BEST DOG EVER' : 'TIME FOR HOME', 180, 220, 24, '#fffaf0', G.won ? '#ff7a5a' : '#8ab0a0'); ui.text(G.won ? 'A WHOLE DAY OF CATCHES' : 'BISCUIT IS TIRED', 180, 264, '#c8e0d0'); ui.text('SCORE ' + G.score, 180, 284, '#fffaf0');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ff7a5a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, lives: G.lives, punch: !!G.punch }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      const st = o.st; if (!st || st.dog.st !== 'sit' || st.disc || o.punch) return { down: false };
      const L = LV[o.lv - 1]; let best = null;
      // try throws on a grid and play each one out with Biscuit (and Flash) exactly as the game would; keep the best catch
      for (let a = 0.2; a <= 1.0; a += 0.06) for (let sp = 70; sp <= 225; sp += 8) { const c = JSON.parse(JSON.stringify(st)); throwIt(c, L, sp * Math.cos(a), -sp * Math.sin(a)); const ev = []; let res = null;
        for (let k = 0; k < 420 && !res; k++) { sim(c, L, DT, ev); for (const e of ev) if (['air', 'hedge', 'run', 'pickup', 'pond', 'tree', 'steal'].includes(e)) { res = e; break; } ev.length = 0; }
        if (res === 'air' || res === 'hedge' || res === 'run') { const sc = (res === 'hedge' ? 3 : res === 'air' ? 2 : 1) - sp * 0.001 - a * 0.1; if (!best || sc > best.sc) best = { sc, a, sp }; } }
      if (!best) best = { a: 0.5, sp: 120 };
      const len = best.sp / KS * 2.25, dx = Math.cos(best.a) * len, dy = -Math.sin(best.a) * len; plan = { x0: 90, y0: 560, x1: 90 + dx, y1: 560 + dy, f0: f }; return { down: true, x: 90, y: 560 };
    },
  });
})();
