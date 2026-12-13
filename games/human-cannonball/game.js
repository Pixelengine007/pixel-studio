// HUMAN CANNONBALL (arcade #12), rebuilt 13 Dec 2026 to the arcade quality bar. Night shows at the Great Galvani Circus.
// You are Carla, the cannonball. Drag back and let go: the pull sets the angle and the powder. Two clowns carry the net across the ring,
// and they keep getting distracted. Land in the net; miss it and it's a face full of sawdust. Five nights: opening night; the juggler;
// the trapeze (it knocks you off course); the wind machine; the grand gala (through the ring of fire, if you dare).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.25, CX = 24, CY = 240, NY = 243.6, GRAV = 222, KV = 4.0 / 2.25;
  const LV = [
    { name: 'OPENING NIGHT', line: 'AIM FOR THE NET', goal: 2, time: 26, par: 16, sp: 13, net: 28, dis: 0.15 },
    { name: 'THE JUGGLER', line: 'THE CLOWNS GET DISTRACTED', goal: 3, time: 30, par: 20, sp: 18, net: 27, dis: 0.32 },
    { name: 'THE TRAPEZE', line: 'MIND THE SWINGING BAR', goal: 3, time: 30, par: 21, sp: 20, net: 26, dis: 0.3, trapeze: true },
    { name: 'THE WIND MACHINE', line: 'IT BLOWS YOU OFF COURSE', goal: 3, time: 30, par: 22, sp: 24, net: 24, dis: 0.4, fan: true },
    { name: 'THE GRAND GALA', line: 'THROUGH THE RING OF FIRE', goal: 4, time: 32, par: 25, sp: 28, net: 22, dis: 0.5, hoop: true, trapeze: true },
  ];
  S.defineSfx('boom', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.32, bp: 400, q: 0.6 }, { type: 'triangle', f0: 180, f1: 60, at: 0, dur: 0.35, vol: 0.14 }]);
  S.defineSfx('net', [{ type: 'triangle', f0: 300, f1: 900, at: 0, dur: 0.14, vol: 0.1 }, { type: 'triangle', f0: 900, f1: 600, at: 0.14, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('honkhonk', [{ type: 'square', f0: 520, f1: 500, at: 0, dur: 0.09, vol: 0.07 }, { type: 'square', f0: 520, f1: 500, at: 0.14, dur: 0.09, vol: 0.07 }]);
  S.defineSfx('fan', [{ type: 'noise', at: 0, dur: 0.8, vol: 0.1, bp: 700, q: 0.4, att: 0.3 }]);
  S.defineSfx('fwoosh', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.2, bp: 1600, q: 0.6 }]);
  const CARLA = { skin: 'skin', hair: ['ink', 1], hairStyle: 'bob', top: 'uniform', c: ['#c8c8d8', 4], bottom: 'trousers', bc: ['#c8c8d8', 3], hat: 'hardhat', hc: ['#e8423c', 3], shoes: ['#e8423c', 3], iris: 'sp1' };
  const CLOWNS = [{ skin: '#f6eee4', hair: ['#ff5ab0', 3], hairStyle: 'curls', top: 'shirt', c: ['#4ab04a', 3], sleeves: 'long', bottom: 'trousers', bc: ['#3a3ac8', 3], shoes: ['#e8423c', 3], neck: 'bow', acc: 'gold', bw: 1.08, iris: 'sp1' },
    { skin: '#f6eee4', hair: ['#40b0ff', 3], hairStyle: 'curls', top: 'shirt', c: ['#ffb030', 3], sleeves: 'long', bottom: 'trousers', bc: ['#c83a8a', 3], shoes: ['#3a8ee8', 3], neck: 'bow', acc: 'red', bw: 1.08, iris: 'wood' }];
  const RINGMASTER = { skin: 'skin', hair: ['ink', 1], hairStyle: 'short', top: 'jacket', c: ['#c8202a', 3], c2: ['#c8202a', 4], bottom: 'trousers', bc: ['white', 4], hat: 'top', hc: ['ink', 1], band: 'gold', tache: true, neck: 'bow', acc: 'ink', iris: 'wood' };
  let plan = null;

  Stage.run({
    slug: 'human-cannonball', title: 'HUMAN CANNONBALL', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.2], levels: LV, night: true,
    hint: { type: 'drag', x: 200, y: 420, x2: 130, y2: 500 }, uiColors: { edge: '#ffc23a', text: '#fff2dc', panel: 'rgba(30, 10, 24, 0.9)', dim: '#6a4a5a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { const aud = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 18; i++) aud.push({ x: 4 + i * 9 + (r % 2) * 4, y: 120 + r * 10, c: ['#e8423c', '#3a8ee8', '#ffd02a', '#4cc070', '#c86ad8'][(i * 3 + r) % 5], p: (i * 13 + r * 7) % 10 }); return { me: null, net: null, bounce: 0, trail: [], aud, joyT: 0, sadT: 0, swing: 0, fan: 0, fanT: 4, hoopHit: false, closeOnce: { miss: false, hit: false } }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.me = null; w.net = { x: 112, dir: 1, distract: 0, look: 0 }; w.bounce = 0; w.trail = []; w.fan = 0; w.fanT = 4; w.closeOnce = { miss: false, hit: false }; setNight(G); G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the big top at night, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 0, WW, 118, '#3a3478', (px, py) => { const x = g.wx(px), y = g.wy(py), st = Math.floor((x - 80) / Math.max(4, (y + 10) * 0.14)) & 1; return st ? 2 : 3; });      // the canvas of the big top, stripes running to the peak
      for (let px = 0; px < Math.ceil(WW * s); px++) for (let py = 0; py < Math.ceil(118 * s); py++) { const x = px / s, y = py / s, st = Math.floor((x - 80) / Math.max(4, (y + 10) * 0.14)) & 1; if (st) b.put(px, py, '#e0302a', y < 20 ? 2 : 3); }
      g.rect(78, 0, 4, 118, '#8a6a4a', (px) => (g.wx(px) > 80 ? 3 : 2));      // the king pole
      for (let k = 0; k < 2; k++) for (let x = 0; x <= WW; x += 1) g.rect(x, 30 + k * 28 + Math.sin(x / WW * Math.PI) * 12, 1, 0.5, 'ink', 2);      // strings of lights (the bulbs glow every frame)
      g.rect(0, 110, WW, 50, '#2a1838', 1);      // the audience's tiers in the dark (they are drawn with the play)
      g.rect(0, 158, WW, 4, '#e8c050', (px, py) => (g.wy(py) < 159 ? 4 : 3)); g.rect(0, 162, WW, 122, '#c89a5a', (px, py) => { const x = g.wx(px), y = g.wy(py); return (Math.sin(x * 0.9 + y * 0.4) + Math.sin(y * 1.3 - x * 0.2)) > 1.4 ? 4 : 3; });      // the ring's kerb and the sawdust floor
      g.ell(80, 236, 74, 30, '#c89a5a', (px, py, nx, ny) => { const r = nx * nx + ny * ny; return r > 0.9 ? 2 : r > 0.82 ? 4 : 3; });      // the painted ring
      g.rect(130, 96, 26, 14, '#5a2a1a', 2); g.rect(132, 98, 22, 10, '#c8302a', 3); HD.btext(b, 'GALVANI', g.X(143), g.Y(100), 'gold', 5, 'c');      // the bandstand's banner
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, n = w.net; w.joyT -= dt; w.sadT -= dt; w.swing += dt * 1.4; if (w.bounce > 0) w.bounce = Math.max(0, w.bounce - dt); setNight(G);
      if (G.punch) return;
      if (d.fan) { w.fanT -= dt; if (w.fanT <= 0) { w.fan = w.fan ? 0 : 1; w.fanT = w.fan ? 3 : G.rnd(3, 5); if (w.fan) G.sfx('fan'); } }
      n.distract -= dt; if (n.distract <= 0 && G.rand() < dt * d.dis) { n.distract = G.rnd(0.6, 1.4); n.dir = G.rand() < 0.5 ? -1 : 1; n.look = n.distract; G.sfx('honkhonk', 0.6); }
      const sp = n.distract > 0 ? d.sp * 1.6 : d.sp; n.x += n.dir * sp * dt; if (n.x < 67) n.dir = 1; if (n.x > 129) n.dir = -1; if (n.look > 0) n.look -= dt;
      if (!w.me && I.released && I.swipe && I.swipe.len > 20) { const vx = (I.sx - I.x) * KV, vy = (I.sy - I.y) * KV, v = Math.hypot(vx, vy), k = Math.min(1, 276 / v);
        if (vx > 9) { w.me = { x: CX + 9, y: CY - 13, vx: vx * k, vy: vy * k, t: 0, hoop: false }; w.trail = []; G.sfx('boom'); G.shake(3, 0.2); G.burst(CX + 11, CY - 15, 18, ['white', 'cream', 'gold'], 60); } }
      const m = w.me; if (!m) return;
      m.t += dt; m.vy += GRAV * dt; if (w.fan) m.vx -= 36 * dt; m.x += m.vx * dt; m.y += m.vy * dt; w.trail.push([m.x, m.y]); if (w.trail.length > 14) w.trail.shift();
      if (d.trapeze) { const bx = 80 + Math.sin(w.swing) * 34, by = 62 + Math.cos(w.swing * 2) * 2; if (Math.abs(m.x - bx) < 9 && Math.abs(m.y - by) < 3.5) { m.vy = Math.abs(m.vy) * 0.5 + 20; m.vx *= 0.6; G.sfx('thud'); G.float('CLANG!', bx, by - 6, 'white'); } }
      if (d.hoop && !m.hoop && Math.hypot(m.x - 96, m.y - 80) < 7) { m.hoop = true; G.add(30 * G.level, 96, 70); G.float('THROUGH THE FIRE!', 96, 68, 'gold'); G.sfx('fwoosh'); }
      if (m.vy > 0 && m.y >= NY - 4.4) {
        const off = Math.abs(m.x - n.x);
        if (off < d.net / 2) { w.me = null; w.bounce = 0.6; w.joyT = 1.6; const bull = off < d.net / 6; G.add(Math.round(30 + (1 - off / (d.net / 2)) * 30) * G.level, n.x, NY - 27); G.sfx('net'); G.sfx('cheer'); G.callout(bull ? 'BULLSEYE!' : 'IN THE NET!', 'green');
          if (bull && !w.closeOnce.hit && !S.fixed) { w.closeOnce.hit = true; G.closeUp(n.x, NY - 14, 3.2, 0.6); } G.gain(1); }
        else { w.me = null; w.sadT = 1.4; G.burst(m.x, NY, 20, ['#e8c890', '#c8a060'], 50); G.sfx('thud'); if (!w.closeOnce.miss && !S.fixed) { w.closeOnce.miss = true; G.closeUp(m.x, NY - 10, 3.2, 0.6); } w.splat = { x: m.x, t: 1.6 }; G.hurt('SAWDUST!', m.x, NY - 9); }
      } else if (m.x > WW + 9 || m.x < -9) { w.me = null; w.sadT = 1.4; G.hurt('OUT OF THE RING!'); }
    },
    idle(G, w, dt) { w.swing += dt * 1.4; setNight(G); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d, n = w.net, I = G.in; if (w.splat) { w.splat.t -= 1 / 60; if (w.splat.t <= 0) w.splat = null; }
      // the light bulbs on their strings, the spotlights on the ring
      for (let k = 0; k < 2; k++) for (let x = 6; x < WW; x += 10) { const y = 31 + k * 28 + Math.sin(x / WW * Math.PI) * 12, on = ((x / 10 | 0) + k + Math.floor(G.t * 2)) % 3 !== 0; g.ell(x, y + 1.2, 1.2, 1.4, ['#ffe070', '#ff7a5a', '#8ad8ff'][((x / 10 | 0) + k) % 3], on ? 5 : 3, 0, on ? 1 : 0); }
      g.light(80, 232, 64, 1.05); g.light(n.x, NY - 10, 26, 1.0); g.light(CX + 4, CY - 6, 20, 0.9); if (w.me) g.light(w.me.x, w.me.y, 22, 1.2);      // one spotlight on the ring, one on the net, one on the cannon, one on Carla
      // the audience in the dark: faces catch the light, a hand goes up at a good landing
      w.aud.forEach((a) => { const bob = w.joyT > 0 ? Math.abs(Math.sin(G.t * 10 + a.p)) * 1.4 : 0; g.ell(a.x, a.y + 4 - bob, 3, 3, a.c, 2); g.ell(a.x, a.y - bob, 2, 2, 'skin', 3); if (w.joyT > 0 && a.p < 4) g.line(a.x + 2, a.y + 2 - bob, a.x + 3.5, a.y - 4 - bob, 'skin', 3, 0.8); if (w.sadT > 0 && a.p < 3) g.rect(a.x - 1.5, a.y - 1, 3, 1, 'skin', 4); });
      // the trapeze swinging under the peak; the ring of fire at the gala
      if (d.trapeze) { const bx = 80 + Math.sin(w.swing) * 34, by = 62 + Math.cos(w.swing * 2) * 2; g.line(bx - 6, by, 80 - 6, 0, 'cream', 3, 0.5); g.line(bx + 6, by, 80 + 6, 0, 'cream', 3, 0.5); g.rect(bx - 7, by - 0.7, 14, 1.4, '#c8c8d8', 4); }
      if (d.hoop) { g.line(96, 0, 96, 72, 'ink', 2, 0.5); for (let k = 0; k < 28; k++) { const a = k / 28 * HD.TAU, x = 96 + Math.cos(a) * 7, y = 80 + Math.sin(a) * 7; g.rect(x - 0.6, y - 0.6, 1.2, 1.2, '#8a8a9a', 3); if (k % 2) g.ell(x, y - 1.4 - Math.abs(Math.sin(G.t * 12 + k)) * 1.4, 0.8, 1.6, k % 4 === 1 ? 'gold' : 'fire', 4, 0, 1); } g.light(96, 80, 26, 1.5); }
      // the wind machine on its stand
      if (d.fan) { const id = G.id(); g.rect(146, 150, 2, 14, 'ink', 2, id); g.ell(147, 146, 8, 8, '#5a5a6a', 2, id); for (let k = 0; k < 4; k++) { const a = G.t * (w.fan ? 30 : 2) + k * HD.TAU / 4; g.line(147, 146, 147 + Math.cos(a) * 7, 146 + Math.sin(a) * 7, '#c8c8d8', 4, 1.6, id); } b.outline(id); if (w.fan) for (let k = 0; k < 6; k++) { const x = 140 - ((G.t * 90 + k * 30) % 130); g.rect(x, 130 + k * 14, 8, 0.5, 'white', 5, 0, 1); } }
      // the clowns and their net (a "?" when something else has their attention)
      const hx = n.x - d.net / 2 - 3.5, hx2 = n.x + d.net / 2 + 3.5, sag = w.bounce > 0 ? Math.sin(w.bounce * 20) * 1.8 + 1.8 : 0;
      const clown = (x, sd, spec) => { const id = G.id(); g.shadow(x - 2, 249.3, 4, 1.3); const r = PP.draw(b, g.X(x), g.Y(249), spec, { K: s * 1.0, id, expr: n.look > 0 ? 'smile' : w.sadT > 0 ? 'worry' : w.joyT > 0 ? 'smile' : 'calm', look: n.look > 0 ? -sd * 0.8 : sd * 0.8, breath: Math.sin(G.t * 2.5) > 0, walk: G.t * 2.4, side: 1, arms: [[1.3, 0.3], [1.3, 0.3]] }); b.ell(r.head[0] + r.r * 0.2 * sd, r.head[1] + r.r * 0.25, Math.max(2, r.r * 0.32), Math.max(2, r.r * 0.3), 'red', 4); return r; };      // a red nose on each
      const c1 = clown(hx, 1, CLOWNS[0]), c2 = clown(hx2, -1, CLOWNS[1]);
      g.rect(n.x - d.net / 2, NY - 2.7 + sag, d.net, 1.8, 'white', 4); for (let x = n.x - d.net / 2; x < n.x + d.net / 2; x += 2.7) g.line(x, NY - 2.7 + sag, x + 1.3, NY + 0.9 + sag, '#d8d8e0', 3, 0.4);
      b.line(c1.hands[1][0], c1.hands[1][1], g.X(n.x - d.net / 2), g.Y(NY - 2.2 + sag), 'wood', 3, Math.max(1, Math.round(s * 0.6))); b.line(c2.hands[1][0], c2.hands[1][1], g.X(n.x + d.net / 2), g.Y(NY - 2.2 + sag), 'wood', 3, Math.max(1, Math.round(s * 0.6)));
      if (n.look > 0) HD.big(b, '?', g.X(n.x), g.Y(NY - 36), 16, 'white');
      // the ringmaster announcing from the kerb
      PP.draw(b, g.X(148), g.Y(172), RINGMASTER, { K: s * 0.95, id: G.id(), expr: w.joyT > 0 ? 'smile' : w.sadT > 0 ? 'worry' : 'hope', look: -0.7, breath: Math.sin(G.t * 2) > 0, side: -1, arms: w.joyT > 0 ? [[2.7, 0.3], [2.7, 0.3]] : [[0.4, 1.2], [1.6, 0.4]] });
      // the cannon, aimed by the pull; Carla's helmet in its mouth until she flies
      let ang = -0.7; if (I.down && !w.me && Math.hypot(I.dx, I.dy) > 10) ang = Math.atan2(-I.dy, -I.dx); ang = Math.max(-1.45, Math.min(-0.05, ang));
      { const id = G.id(); g.ell(CX - 3.6, CY + 2.7, 9.8, 4.4, '#6a2a2a', 3, id); g.ell(CX - 9, CY + 3.6, 4.4, 4.4, '#3a2a2a', undefined, id); g.ell(CX + 2.7, CY + 3.6, 4.4, 4.4, '#3a2a2a', undefined, id);
        for (let i = 0; i < 14; i++) g.ell(CX + Math.cos(ang) * i, CY - 3.6 + Math.sin(ang) * i, 4 - i * 0.04, 4 - i * 0.04, '#4a4a64', undefined, id); g.ell(CX + Math.cos(ang) * 14, CY - 3.6 + Math.sin(ang) * 14, 3.1, 3.1, 'gold', 4, id);
        if (!w.me) { g.ell(CX + Math.cos(ang) * 15, CY - 3.6 + Math.sin(ang) * 15, 2.2, 2.2, 'red', undefined, id); } b.outline(id); }
      if (I.down && !w.me && Math.hypot(I.dx, I.dy) > 10) { const vx = -I.dx * KV, vy = -I.dy * KV, v = Math.hypot(vx, vy), k = Math.min(1, 276 / v); let x = CX + 9, y = CY - 13, ux = vx * k, uy = vy * k; for (let i = 0; i < 9; i++) { for (let q = 0; q < 4; q++) { uy += GRAV / 60; x += ux / 60; y += uy / 60; } g.rect(x - 0.4, y - 0.4, 0.9, 0.9, 'white', 5, 0, 1); } }
      // Carla in flight: silver suit, red helmet, a trail of sparks
      const m = w.me; if (m) { w.trail.forEach(([tx, ty], i) => g.rect(tx - 0.4, ty - 0.4, 0.9, 0.9, i % 2 ? 'gold' : 'cream', 5, 0, 1)); const a = Math.atan2(m.vy, m.vx), id = G.id();
        PP.draw(b, g.X(m.x), g.Y(m.y + 10), CARLA, { K: s * 0.8, id, expr: 'hope', side: 1, lean: Math.cos(a) * 3, arms: [[2.9, 0.1], [2.9, 0.1]] }); }
      if (w.splat) { const id = G.id(); g.ell(w.splat.x, NY + 1, 6, 1.8, '#c8a060', 2, id); PP.draw(b, g.X(w.splat.x), g.Y(NY + 3), CARLA, { K: s * 0.8, id: G.id(), expr: 'worry', side: 1, lean: -4, arms: [[2.4, 0.4], [2.4, 0.4]] }); }
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff2dc', 'l'); for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 8 + i * 16, on = i < G.got; ui.px(x - 5, 8, 10, 3, on ? '#ffffff' : '#3a2a3a'); ui.px(x - 4, 11, 8, 2, on ? '#d8d8e0' : '#3a2a3a'); }
      for (let i = 0; i < 3; i++) { const x = 322 + i * 11, on = i < G.lives; ui.px(x, 8, 7, 6, on ? '#e8423c' : '#3a2a3a'); ui.px(x + 1, 6, 5, 2, on ? '#e8423c' : '#3a2a3a'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(30, 10, 24, 0.92)', '#ffc23a');
      ui.text('A STANDING OVATION', 180, 244, '#ffc23a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('TOMORROW NIGHT', 180, 300, '#e8d0d8'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff2dc', '#ffc23a'); ui.text(d.line, 180, 352, '#e8d0d8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(30, 10, 24, 0.88)', '#ffc23a');
      ui.big('HUMAN CANNONBALL', 180, 170, 26, '#fff2dc', '#ffc23a'); ui.text('THE GREAT GALVANI CIRCUS', 180, 208, '#e8d0d8');
      ui.text('DRAG BACK AND LET GO TO FIRE', 180, 240, '#fff2dc'); ui.text('THE PULL IS THE ANGLE AND THE POWDER', 180, 254, '#fff2dc'); ui.text('LAND IN THE NET THE CLOWNS CARRY', 180, 268, '#fff2dc');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#e8d0d8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(30, 10, 24, 0.92)', '#ffc23a');
      ui.big(G.won ? 'BRAVISSIMA!' : 'SAWDUST', 180, 220, 28, '#fff2dc', G.won ? '#ffc23a' : '#ec7060'); ui.text(G.won ? 'CARLA, STAR OF THE GALA' : 'THE SHOW GOES ON TOMORROW', 180, 264, '#e8d0d8'); ui.text('SCORE ' + G.score, 180, 284, '#fff2dc');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffc23a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const n = w.net, d = w.d; return { busy: !!w.me || !!G.punch, nx: n.x, dir: n.dir, sp: n.distract > 0 ? d.sp * 1.6 : d.sp, distract: n.distract, fan: w.fan, fanT: w.fanT, trapeze: !!d.trapeze, swing: w.swing }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 5; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (o.busy || o.distract > 0 || (o.fan && o.fanT > 0.3) || (!o.fan && o.fanT < 1.6 && o.fanT > 0 && o.fanT < 4.5 && false)) return { down: false };
      const th = 0.9; let tx = o.nx, T = 0;
      for (let it = 0; it < 4; it++) { const dx = tx - (CX + 9), dy = (NY - 4.4) - (CY - 13), v2 = GRAV * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) + dy)); if (v2 <= 0) return { down: false }; const v = Math.sqrt(v2); T = dx / (v * Math.cos(th)) + 5 / 60; let x = o.nx, dir = o.dir; for (let t = 0; t < T; t += 1 / 60) { x += dir * o.sp / 60; if (x < 67) dir = 1; if (x > 129) dir = -1; } tx = x; }
      if (o.trapeze) { for (let t = 0; t < T; t += 0.05) { const sw = o.swing + (t + 5 / 60) * 1.4, bx = 80 + Math.sin(sw) * 34; const dx0 = tx - (CX + 9), v0 = Math.sqrt(GRAV * dx0 * dx0 / (2 * Math.cos(th) ** 2 * (dx0 * Math.tan(th) + ((NY - 4.4) - (CY - 13))))), x = CX + 9 + v0 * Math.cos(th) * t, y = CY - 13 - v0 * Math.sin(th) * t + GRAV * t * t / 2; if (Math.abs(x - bx) < 11 && Math.abs(y - 62) < 6) return { down: false }; } }
      const dx = tx - (CX + 9), dy = (NY - 4.4) - (CY - 13), v = Math.sqrt(GRAV * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) + dy))); if (!(v < 276)) return { down: false };
      const vx = v * Math.cos(th), vy = -v * Math.sin(th); plan = { x0: 200, y0: 420, x1: 200 - vx / KV, y1: 420 - vy / KV, f0: f };
      return { down: true, x: 200, y: 420 };
    },
  });
  function setNight(G) { const h = HD.hourKeys(0.05, 'night'); h.cold = h.cold.slice(0, 4).concat([0.22]); G.mood.hour = h; G.mood.dim = -1; G.mood.warmLut = 'normal'; }
})();
