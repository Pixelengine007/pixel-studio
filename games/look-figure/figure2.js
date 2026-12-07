// Figure, second construction (7 Dec 2026): the same passengers as games/night-train/pixel.js, drawn with volume instead of bands.
// What is different from person(): the head is an oval with a jaw and a neck, shaded as a sphere; the body is shaded as a
// cylinder with sloped shoulders and a chest, so the light bands curve; the head and the arms throw a shadow on the coat;
// the coat has a hem underside and creases; the eyes are small and shaped; there is a side view and a four-frame walk.
// Same call as person(): (b, x, y, c, o) with (x, y) the middle of the feet. Returns the row of the eyes.
(function () {
  'use strict';
  const F = window.NTPixel.fig, { tube, RI } = F, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // light from the upper right and a little in front: one direction for everything
  const LX = 0.52, LY = -0.46, LZ = 0.72;
  const lam = (nx, ny, nz) => nx * LX + ny * LY + nz * LZ;
  // the head's half width, row by row: a cranium that is an oval, a jaw that narrows to the chin
  const HW = []; for (let r = 0; r < 23; r++) { const v = (r - 10) / 10.6; HW.push(r <= 13 ? Math.max(3, Math.round(Math.sqrt(Math.max(0, 1 - v * v)) * 11.2)) : Math.round(11 - (r - 13) * 0.8)); }
  HW[20] = 7; HW[21] = 6; HW[22] = 6;      // a rounder chin
  // the face side of a head seen in profile: how far forward of the centre the skin reaches, row by row (brow, the eye's hollow, the nose, the lips, the chin)
  const FW = [2, 5, 7, 8, 9, 10, 10, 10, 10, 10, 9, 8, 9, 11, 12, 11, 9, 9, 10, 9, 8, 6, 4];

  function person2(b, x, y, c, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, sit = o.sit ? 1 : 0, dir = o.dir | 0, side = dir >= 2, f = dir === 2 ? -1 : 1;      // dir: 0 towards us, 2 facing left, 3 facing right
    const sm = c.small ? 7 : 0, wd = c.wide ? 2 : 0, leg = sit ? 7 : 14, cr = c.coat[0], cl = c.coat[1], sk = c.skin, hr = c.hair, hc = c.hc, hat = c.hat;
    const fr = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, pass = fr === 1 || fr === 3;      // four frames: contact, passing, contact, passing
    const hem = y - 4 - leg, top = hem - (sit ? 24 : 27) + sm - (pass ? 2 : 0) - (o.breath ? 1 : 0), tb = hem - top, hy = top - 15 + (o.nod | 0), lk = o.look | 0;
    const hw = (side ? 7 : 12) + wd, dk = Math.max(0, cl - 1);
    const R = (x0, y0, w, h, ramp, sh, em) => b.rect(x0, y0, w, h, ramp, sh, id, em), P = (px, py, ramp, sh) => b.put(px, py, ramp, sh, id);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id);
    const shoe = (bx, by, d) => { bx = Math.round(bx); R(bx - 4 + d, by, 9, 4, 'ink', (px, py) => (py === by ? 3 : py === by + 3 ? 0 : 1)); R(bx - 4 + d + (d >= 0 ? 6 : 1), by, 2, 1, 'ink', 5); R(bx - 4 + d + (d >= 0 ? 0 : 7), by + 1, 2, 2, 'ink', 0); };      // sole, toe-cap glint, heel
    // ---- legs and feet ----
    if (c.long) {      // a skirt or a habit: a bell, shaded as a cone, with two folds that swing with the step
      const sway = fr < 0 ? 0 : [-1, 0, 1, 0][fr], bw = side ? 8 : 12;
      for (let r = 0; r < leg + 3; r++) { const w = bw + Math.round(r * (side ? 0.2 : 0.3)), py = hem - 3 + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w, l = lam(u, 0.12, Math.sqrt(Math.max(0, 1 - u * u))), fold = Math.sin(u * 7.5 + 0.6 + sway * r * 0.12); P(px, py, cr, cl + (l > 0.7 ? 2 : l > 0.25 ? 1 : 0) - (fold < -0.75 ? 1 : 0) - (r >= leg + 1 ? 1 : 0)); } }
      if (side) shoe(x + 2 * f, y - 4, f); else { [x - 8, x + 2].forEach((sx) => { R(sx, y - 4, 7, 4, 'ink', (px, py) => (py === y - 4 ? 3 : py === y - 1 ? 0 : 1)); R(sx + 4, y - 4, 2, 1, 'ink', 5); }); }
    } else if (side) {
      const sw = fr < 0 ? 0 : [6, 0, -6, 0][fr], lift = pass ? 3 : 0;
      T(x - 1, hem + 1, x - 1 - sw * f, y - 5 - lift, 4, 3.3, c.legs[0], Math.max(0, c.legs[1] - 1)); shoe(x - 1 - sw * f, y - 4 - lift, f);      // the far leg, a shade darker
      T(x, hem + 1, x + sw * f, y - 5, 4.2, 3.4, c.legs[0], c.legs[1]); shoe(x + sw * f, y - 4, f);
    } else for (let s = 0; s < 2; s++) {
      const up = (fr < 0 ? 0 : (s ? [4, 2, 0, 0] : [0, 0, 4, 2])[fr]) + (sit && o.swing === s ? 2 : 0), lx = s ? x + 5.5 : x - 5.5, fy0 = y - 4 - up;
      T(lx, hem + 1, lx, fy0 - 1, 4.2, 3.5, c.legs[0], Math.max(0, c.legs[1] - (s ? 0 : 1))); shoe(lx, fy0, s ? 1 : -1);
    }
    // ---- the body: a cylinder with sloped shoulders and a chest, lit from the upper right ----
    const wid = (r) => (r < 1 ? hw - 6 : r < 2 ? hw - 4 : r < 3 ? hw - 2 : r < 4 ? hw - 1 : (!c.long && !wd && r > 14 && r < 20 ? hw - 1 : hw));
    for (let r = 0; r < tb; r++) {
      const w = wid(r), py = top + r, term = (side ? -0.1 * f : -0.1) + Math.sin(r / tb * Math.PI) * 0.22;      // where light turns to shadow: it bows out round the chest and belly
      for (let px = x - w; px < x + w; px++) {
        const u = (px - x + 0.5) / w * (side ? f : 1);
        let sh = u > term ? (r < 3 && u > term + 0.1 ? cl + 2 : u > term + 0.55 ? cl + 2 : cl + 1) : u > term - 0.3 ? dk : u < -0.86 ? cl : cl;      // light, mid, the core shadow, then the far edge
        if (u < -0.86 && r > 2 && r < tb - 2) sh = cl;      // a little light comes back round the far edge
        if (r < 1) sh = dk;      // the top edge of the shoulders, under the collar
        if (!side && r >= 1 && r <= 3 && Math.abs(u) < 0.62 - r * 0.1) sh = Math.min(sh, cl);      // the head's shadow: one crescent on the chest
        if (!side && r > 4 && r < tb - 6 && Math.abs(px - x) >= w - 1) sh = Math.min(sh, dk);      // the arms shade the sides of the coat
        if (r >= tb - 2) sh = dk;      // the underside of the hem
        P(px, py, cr, sh);
      }
    }
    if (!c.long && !side) { R(x - hw, hem, hw * 2, 1, 'ink', 1); for (let k = 0; k < 2; k++) R(x - hw + 1, hem + 1 + k, hw * 2 - 2, 1, c.legs[0], Math.max(0, c.legs[1] - 1)); }      // the hem's shadow falls on the legs
    if (!side && !c.long) {      // the closing of the coat and two creases on the shadow side; pocket flaps
      R(x, top + 4, 1, tb - 6, cr, dk); R(x + 1, top + 4, 1, tb - 6, cr, cl + 2);
      for (let k = 0; k < 6; k++) P(x - 5 - (k >> 1), top + 15 + k, cr, dk);
      R(x - hw + 3, top + 17, 6, 1, cr, dk); R(x - hw + 3, top + 18, 6, 1, cr, cl + 1); R(x + hw - 9, top + 17, 6, 1, cr, dk); R(x + hw - 9, top + 18, 6, 1, cr, cl + 2);
    }
    if (side && !c.long) { R(x + f * 5, hem - 2, 2, 2, cr, dk); for (let k = 0; k < 5; k++) P(x - f * 2 - (k >> 1) * f, top + 14 + k * 2, cr, dk); }
    if (!side) {
      if (c.vee) for (let k = 0; k < 11; k++) { const h2 = k >> 1; if (9 - 2 * h2 > 0) R(x - 4 + h2, top + k, 9 - 2 * h2, 1, c.vee, k < 2 ? 3 : 4); P(x - 5 + h2, top + k, cr, cl + 2); P(x - 6 + h2, top + k, cr, dk); P(x + 5 - h2, top + k, cr, cl + 2); P(x + 6 - h2, top + k, cr, dk); }      // lapels: a light fold edge and a dark inner line over a shirt front
      if (c.buttons) for (let k = 0; k < 3; k++) { R(x + (c.vee ? 2 : -1), top + 13 + k * 5 - (c.vee ? 0 : 8), 2, 2, 'gold', 4); P(x + (c.vee ? 2 : -1), top + 13 + k * 5 - (c.vee ? 0 : 8), 'gold', 5); }
      if (c.belt) { R(x - hw, top + 17, hw * 2, 2, 'ink', 1); R(x - hw, top + 19, hw * 2, 1, cr, dk); R(x - 2, top + 16, 4, 4, 'gold', 3); P(x - 2, top + 16, 'gold', 5); }
      if (c.collar) { R(x - 6, top, 12, 2, 'white', 4); R(x - 1, top + 2, 2, 3, 'white', 4); R(x - 6, top + 2, 5, 1, 'white', 2); R(x + 1, top + 2, 5, 1, 'white', 2); }
      if (c.bow) { R(x - 6, top + 1, 5, 4, 'red', 3); R(x + 1, top + 1, 5, 4, 'red', 3); R(x - 1, top + 2, 2, 2, 'red', 1); R(x - 6, top + 4, 5, 1, 'red', 1); R(x + 1, top + 4, 5, 1, 'red', 1); }
      if (c.necklace) for (let k = -4; k <= 4; k += 2) P(x + k, top + 3 - Math.abs(k) / 2, 'white', 5);
      if (c.cross) { R(x - 1, top + 6, 2, 9, 'gold', 4); R(x - 3, top + 8, 6, 2, 'gold', 4); P(x, top + 6, 'gold', 5); }
      if (c.epaul) { R(x - hw, top + 3, 5, 2, 'gold', 3); R(x + hw - 5, top + 3, 5, 2, 'gold', 4); }
      if (c.tie) { R(x - 2, top + 1, 4, 2, c.tie, 2); R(x - 1, top + 3, 2, 8, c.tie, 3); P(x, top + 4, c.tie, 4); }
      if (c.sailor) { R(x - 8, top, 16, 4, 'white', (px, py) => (py === top + 3 ? 3 : 4)); R(x - 2, top + 4, 4, 5, 'red', 3); }
      if (c.sash) R(x - hw, top + 15, hw * 2, 3, c.sash, (px, py) => (py === top + 15 ? 4 : py === top + 17 ? 2 : 3));
      if (c.apron) { R(x - 7, top + 10, 14, tb - 10 + (sit ? 0 : leg - 3), 'cream', (px) => (px > x + 3 ? 4 : 3)); R(x - 7, top + 10, 14, 1, 'cream', 2); R(x - 7, top + 11, 1, tb - 11, 'cream', 2); }
    }
    if (sit) { b.ell(x, hem - 3, hw + 1, 4.5, c.long ? cr : c.legs[0], (px, py, nx, ny) => (c.long ? cl : c.legs[1]) + (ny < -0.3 ? 2 : ny < 0.4 ? 1 : 0), id); R(x - hw - 1, hem + 1, hw * 2 + 2, 1, 'ink', 1); }      // the lap, lit on top, and the seat edge under the knees
    // ---- arms: shoulder, elbow, wrist, a cuff, a hand with a thumb; the near arm lighter, the far arm darker ----
    const al = (sit ? 14 : 19) - (sm ? 4 : 0), swA = fr < 0 ? 0 : [-2, 0, 2, 0][fr];
    const arm = (sd, a, li, front) => {
      const sx0 = x + sd * (hw + 1), ex = x + sd * (hw + 3), base = clamp(cl - 1 + li, 0, 3);
      if (o.reach) { T(sx0, top + 4, x + sd * (hw + 2), top + 9, 3.2, 3, cr, base); b.ell(x + sd * (hw - 1), top + 14, 4.4, 4.8, sk, (px, py, nx, ny) => (ny > 0.3 && px % 2 === 0 ? 1 : li ? 4 : 3), id); return; }
      const wxp = sit ? x + sd * (hw - 3) : ex - sd * 0.5, wyp = top + 4 + a - (sit ? 2 : 0);
      T(sx0, top + 4, ex, top + 12, 3.2, 3, cr, base); T(ex, top + 12, wxp, wyp, 2.9, 2.5, cr, base);
      R(Math.round(wxp) - 3, Math.round(wyp) - 1, 6, 1, cr, Math.max(0, base - 1)); R(Math.round(wxp) - 3, Math.round(wyp), 6, 1, cr, base + 2);      // cuff: a dark fold and its light edge
      b.ell(wxp, wyp + 2.5, 2.9, 3, sk, (px, py, nx, ny) => (lam(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) > 0.55 ? 4 : 3) - (li ? 0 : 1), id); P(Math.round(wxp - sd * 3), Math.round(wyp + 2), sk, li ? 3 : 2);
    };
    if (side) { arm(f, al - swA * f, 1, true); }      // one arm shows, hanging over the coat, and swings against the legs
    else { arm(-1, al + swA, 0); arm(1, al - swA, 1); }
    // ---- neck, head, hair ----
    const nw = side ? 4 : 5;
    for (let py = hy + 9; py <= hy + 13; py++) for (let px = x - nw + (side ? f : 0); px < x + nw + (side ? f : 0); px++) P(px, py, sk, px > x + 1 ? 3 : 2);      // the neck, in the chin's shadow
    const headRows = (fn) => { for (let r = 0; r < 23; r++) { const w = HW[r], py = hy - 11 + r; if (side) { const bk = HW[r], fw = FW[r]; for (let k = -bk; k < fw; k++) { const px = x + f * k + (f < 0 ? -1 : 0), u = (k + 0.5) / Math.max(bk, fw); fn(px, py, r, u, w); } } else for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w; fn(px, py, r, u, w); } } };
    if (hat !== 'wimple') {
      const dark = (c.veil ? 1 : 0) + (o.up ? 1 : 0);
      headRows((px, py, r, u) => {      // the skin: a lit side and a shadow side split along a curve, the sockets and the jaw's underside darker, one highlight on the cheekbone
        const v = (r - 11) / 11.5, term = -0.18 + Math.sin((r + 2) / 26 * Math.PI) * 0.2;
        let sh = (side ? u * (f > 0 ? 1 : -1) * 0.8 + 0.25 : u) > term ? 3 : 2;
        if (!side && u > term + 0.5 && r > 9 && r < 16) sh = 4;      // the lit cheek
        if (r > 19 && Math.abs(u) > 0.6) sh = 2; if (r > 21) sh = 2;      // under the jaw
        if (!side && r === 9 && Math.abs(u) > 0.25 && Math.abs(u) < 0.85) sh = Math.min(sh, 2);      // the shadow of the brow
        P(px, py, sk, sh - dark);
      });
      if (!side) { P(x + 6, hy + 2, sk, 5); P(x + 7, hy + 2, sk, 5); R(x - 13, hy, 2, 5, sk, 2); R(x + 12, hy, 2, 5, sk, 3); P(x - 12, hy + 1, sk, 1); P(x + 12, hy + 1, sk, 2); }      // a glint on the cheekbone; ears with their hollow
      else { P(x + f * (FW[13] + 0) + (f < 0 ? -1 : 0), hy + 2, sk, 4); P(x - f * 3 + (f < 0 ? -1 : 0), hy + 1, sk, 2); P(x - f * 3 + (f < 0 ? -1 : 0), hy + 2, sk, 2); P(x - f * 2 + (f < 0 ? -1 : 0), hy + 3, sk, 1); }      // the bridge of the nose catches light; the ear
    }
    const hairCap = (ramp, base, low) => headRows((px, py, r, u) => {      // hair: a cap over the cranium, down to the ears at the sides, with its own volume
      const edge = r <= 8 + (Math.abs(u) > 0.72 ? low : 0) - (r > 7 && Math.abs(u) < 0.2 && ((px - x) % 3 === 0) ? 1 : 0);
      if (r > edge) return; const ny = (r - 9) / 10, nx = side ? u * 0.7 - f * 0.3 : u, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = lam(nx, ny, nz);
      P(px, py, ramp, base + (l > 0.72 ? 2 : l > 0.2 ? 1 : 0));
    });
    const cap = (cyo, rx, ry, r1, ramp, sh, r0) => { for (let py = r0 !== undefined ? hy + r0 : Math.floor(hy + cyo - ry); py <= hy + r1; py++) for (let px = x - 22; px <= x + 22; px++) { const nx = (px - x) / rx, ny = (py - hy - cyo) / ry; if (nx * nx + ny * ny <= 1) P(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh); } };
    const hl = (s) => (px) => s + (px > x + 3 ? 1 : 0);
    const fy = hat === 'wimple' ? hy + 2 : hy + 1;
    if (hat === 'wimple') { cap(0, 15, 14, 12, 'ink', hl(1)); cap(0, 12.4, 11.8, 10, 'white', hl(3)); R(x - 8, hy + 10, 17, 5, 'white', (px, py) => (py > hy + 12 ? 3 : 4)); b.ell(x + 0.5, hy + 1.5, 9.2, 8.6, sk, (px, py, nx, ny) => (lam(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) > 0.75 ? 4 : lam(nx, ny, 0.6) > 0.1 ? 3 : 2) - (ny < -0.55 ? 1 : 0), id); }
    else if (hr && hat !== 'bald') hairCap(hr[0], hr[1], side ? 10 : 5);
    if (hat === 'bald') { R(x - 12, hy - 4, 3, 8, hr[0], hr[1]); R(x + 10, hy - 4, 3, 8, hr[0], hr[1] + 1); P(x + 3, hy - 9, sk, 5); P(x + 4, hy - 9, sk, 5); }
    else if (hat === 'bowler') { cap(-9, 12, 9.2, -9, hc[0], hl(hc[1])); R(x - 11, hy - 10, 23, 2, 'ink', 0); R(x - 15, hy - 8, 31, 3, hc[0], (px, py) => (py === hy - 8 ? hc[1] + 2 : hc[1] + 1)); P(x + 4, hy - 16, hc[0], hc[1] + 2); P(x + 5, hy - 15, hc[0], hc[1] + 2); }
    else if (hat === 'cloche') { cap(-2, 13.4, 12.2, -3, hc[0], hl(hc[1] + 1)); R(x - 12, hy - 6, 25, 3, 'gold', 2); R(x + 6, hy - 9, 5, 5, 'red', 3); P(x + 8, hy - 7, 'gold', 5); R(x - 12, hy - 2, 3, 9, hr[0], hr[1]); R(x + 10, hy - 2, 3, 9, hr[0], hr[1] + 1); }
    else if (hat === 'peak') { R(x - 10, hy - 20, 21, 2, hc[0], hc[1] + 2); R(x - 12, hy - 18, 25, 7, hc[0], hl(hc[1] + 1)); R(x - 11, hy - 11, 23, 3, 'ink', 1); R(x - 10, hy - 8, 21, 3, 'ink', (px, py) => (py === hy - 8 ? 4 : 2)); R(x - 2, hy - 17, 5, 5, 'gold', (px, py) => (py < hy - 15 ? 5 : 3)); }
    else if (hat === 'flat') { cap(-8, 13.8, 7, -8, hc[0], hl(hc[1])); R(x - 9, hy - 7, 19, 2, hc[0], hc[1] - 1); R(x - 2, hy - 14, 4, 1, hc[0], hc[1] + 2); }
    else if (hat === 'wide') { R(x - 19, hy - 9, 39, 4, hc[0], (px, py) => (py < hy - 7 ? hc[1] + 2 : hc[1])); R(x - 9, hy - 18, 19, 9, hc[0], hl(hc[1] + 1)); R(x - 9, hy - 12, 19, 3, 'tent', 3); R(x - 10, hy + 7, 21, 1, 'ink', 2); }
    else if (hat === 'boater') { R(x - 10, hy - 16, 21, 6, hc[0], hl(hc[1] - 1)); R(x - 10, hy - 13, 21, 3, 'red', 3); R(x - 17, hy - 10, 35, 2, hc[0], hc[1]); R(x - 17, hy - 8, 35, 1, hc[0], hc[1] - 2); }
    else if (hat === 'scarf') { cap(0, 13.4, 12.6, -4, hc[0], hl(hc[1])); R(x - 13, hy - 4, 4, 14, hc[0], hc[1] - 1); R(x + 10, hy - 4, 4, 14, hc[0], hc[1]); R(x - 9, hy - 5, 19, 1, hc[0], hc[1] - 1); R(x - 3, hy + 11, 7, 4, hc[0], hc[1]); }
    else if (hat === 'fedora') { R(x - 10, hy - 18, 21, 8, hc[0], hl(hc[1])); R(x - 1, hy - 18, 3, 4, hc[0], hc[1] - 1); R(x - 10, hy - 12, 21, 3, 'ink', 1); R(x - 17, hy - 9, 35, 3, hc[0], (px, py) => (py === hy - 9 ? hc[1] + 1 : hc[1] - 1)); }
    else if (hat === 'bob') { cap(0, 13, 12.2, -5, hr[0], hl(hr[1])); R(x - 12, hy - 5, 4, 14, hr[0], hr[1]); R(x + 9, hy - 5, 4, 14, hr[0], hr[1] + 1); R(x - 9, hy - 5, 19, 2, hr[0], hr[1]); R(x + 3, hy - 10, 5, 1, hr[0], hr[1] + 2); }
    if (c.beard) headRows((px, py, r, u) => { if (r >= 16 - (Math.abs(u) > 0.6 ? 3 : 0)) P(px, py, hr[0], hr[1] + (u > 0.3 ? 1 : 0)); });
    // ---- the face ----
    if (side) {      // one eye, a brow, the mouth's corner
      const ex = x + f * 5 + (f < 0 ? -2 : 0); if (!o.up) { if (o.blink) R(ex, fy + 2, 3, 1, 'ink', 1); else { R(ex, fy + 1, 3, 2, 'white', 4); R(ex + (f > 0 ? 2 : 0), fy + 1, 1, 2, 'ink', 1); P(ex + (f > 0 ? 2 : 0), fy + 1, 'ink', 2); } R(ex, fy, 3, 1, 'ink', 1); if (hr) R(ex - (f > 0 ? 1 : 0), fy - 2, 4, 1, hr[0], Math.max(0, hr[1] - 1)); }
      else { R(ex, fy, 3, 3, 'ink', 0); }
      { const mx = x + f * (FW[17] - 3) + (f < 0 ? -1 : 0); R(f > 0 ? mx : mx - 2, fy + 6, 3, 1, 'red', 2); }      // the lips, at the face's edge
    } else if (o.up) {      // risen: hollow sockets, sunken cheeks, the mouth hanging open on its teeth
      R(x - 8, fy - 1, 5, 5, 'ink', 0); R(x + 3, fy - 1, 5, 5, 'ink', 0); R(x - 7, fy + 1, 1, 1, 'white', 2); R(x + 4, fy + 1, 1, 1, 'white', 2);
      R(x - 8, fy + 5, 3, 1, sk, 1); R(x + 5, fy + 5, 3, 1, sk, 1); R(x - 1, fy + 3, 2, 3, sk, 1);
      R(x - 3, fy + 7, 7, 4, 'ink', 0); R(x - 2, fy + 7, 5, 1, 'white', 4); R(x - 2, fy + 10, 5, 1, 'white', 3);
    } else {
      const eye = (ex) => { if (o.blink) { R(ex, fy + 2, 4, 1, 'ink', 1); return; } R(ex, fy + 1, 4, 3, 'white', 4); R(ex + 1 + lk, fy + 1, 2, 3, 'ink', 1); P(ex + 2 + lk, fy + 1, 'white', 5); R(ex, fy, 4, 1, 'ink', 1); P(ex + 1, fy + 4, sk, 2); P(ex + 2, fy + 4, sk, 2); };      // white, a two-wide pupil with a glint, the lid, a shadow under the eye
      if (c.glasses) { [x - 8, x + 2].forEach((gx) => { R(gx, fy - 1, 6, 6, 'gold', 3); R(gx + 1, fy, 4, 4, 'water', 4); P(gx + 2, fy + 1, 'white', 5); R(gx + 1, fy + 3, 4, 1, 'water', 3); }); R(x - 2, fy + 1, 4, 1, 'gold', 3); }
      else { eye(x - 8); eye(x + 4); }
      const brow = c.veil || hat === 'peak' || hat === 'fedora' || hat === 'wide' || hat === 'cloche' ? null : hr ? [hr[0], Math.max(0, hr[1] - 1)] : ['ink', 1];
      if (brow) { R(x - 8, fy - 3, 4, 1, brow[0], brow[1]); R(x + 4, fy - 3, 4, 1, brow[0], brow[1]); P(x - 9, fy - 2, brow[0], brow[1]); P(x + 8, fy - 2, brow[0], brow[1]); }
      P(x - 1, fy + 2, sk, 2); P(x - 1, fy + 3, sk, 2); P(x - 1, fy + 4, sk, 2); P(x, fy + 4, sk, 2); P(x + 1, fy + 3, sk, 5);      // the nose: a shadow down one side, a glint on the other
      const blush = (c.long && !c.veil && hat !== 'wimple') || c.small;
      if (blush) { R(x - 9, fy + 5, 2, 1, 'red', 5); R(x + 7, fy + 5, 2, 1, 'red', 5); }
      if (c.moust) { R(x - 5, fy + 6, 10, 2, hr[0], hr[1]); R(x - 6, fy + 7, 2, 2, hr[0], hr[1]); R(x + 4, fy + 7, 2, 2, hr[0], hr[1]); R(x - 2, fy + 6, 4, 1, hr[0], hr[1] + 1); }
      else if (c.beard) R(x - 2, fy + 7, 5, 1, sk, 1);
      else { R(x - 2, fy + 7, 5, 1, 'red', 2); P(x - 3, fy + 7, sk, 1); P(x + 3, fy + 7, sk, 1); R(x - 1, fy + 8, 3, 1, sk, 2); }      // the mouth, its corners, the shadow under the lip
    }
    b.outline(id, true);
    return fy;
  }
  window.Figure2 = { person2, HW };
})();
