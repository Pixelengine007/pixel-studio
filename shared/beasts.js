// Beasts (13 Dec 2026): the studio's shared creature construction for the Invented Worlds series, where no character is human.
// Shared parts only: each game designs its own cast (body plan, colours, props) and builds it from these.
// Everything is in screen pixels on an HD buffer (b), so faces stay crisp at any scale: pass sizes already multiplied by the scale.
// Light comes from the upper right, as in every studio picture. Shades run 0 (darkest) to 5 (lightest) on a ramp.
//
//   Beasts.blob(b, x, y, rx, ry, ramp, base, id, o)   a round body part, shaded in four steps; o.flat lowers contrast, o.soft keeps the rim
//   Beasts.limb(b, x0, y0, x1, y1, w0, w1, ramp, base, id)   a tapering limb (HD.tube)
//   Beasts.eye(b, x, y, r, o)                         one eye: white, iris, pupil, catchlight, lids that close and slant
//   Beasts.eyes(b, x, y, r, gap, expr, o)             a pair set by an expression (calm, happy, joy, worry, fear, angry, focus, sleepy, sad, dizzy)
//   Beasts.mouth(b, x, y, w, kind, o)                 smile, grin, open, o, frown, flat, wavy, teeth, tongue
//   Beasts.brows(b, x, y, gap, len, expr, ramp, sh, id, t)   two brows set by the expression
//   Beasts.face(b, x, y, s, o)                        eyes, brows, mouth and cheeks from one expression: o.expr, o.look, o.blink, o.iris, o.skin
//   Beasts.EXPR                                       what each expression does to lids, pupils, brows and mouth
(function () {
  'use strict';
  const HD = window.HD, clamp = HD.clamp;

  // four shade steps across a round part lit from the upper right
  const lit = (nx, ny, base) => { const l = nx * 0.55 - ny * 0.72; return clamp(base + (l > 0.62 ? 2 : l > 0.02 ? 1 : l > -0.6 ? 0 : -1), 0, 5); };
  function blob(b, x, y, rx, ry, ramp, base, id, o) {
    o = o || {}; const fl = o.flat ? 0.5 : 1;
    b.ell(x, y, rx, ry, ramp, (px, py, nx, ny) => { const l = (nx * 0.55 - ny * 0.72) * fl; return clamp(base + (l > 0.62 ? 2 : l > 0.02 ? 1 : l > -0.6 ? 0 : -1), 0, 5); }, id || 0);
  }
  const limb = (b, x0, y0, x1, y1, w0, w1, ramp, base, id) => HD.tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id || 0);

  // what each expression does: upper lid closure and slant (+ angry: inner ends down), lower lid, pupil size, brow lift and tilt, mouth
  const EXPR = {
    calm: { lid: 0.16, slant: 0, low: 0, pupil: 0.4, brow: 0, tilt: 0, mouth: 'smile', mw: 0.8 },
    happy: { lid: 0.08, slant: 0, low: 0.32, pupil: 0.42, brow: 0.2, tilt: -0.1, mouth: 'grin', mw: 1 },
    joy: { arc: true, brow: 0.45, tilt: -0.15, mouth: 'open', mw: 1.1 },
    worry: { lid: 0.2, slant: -0.35, low: 0, pupil: 0.36, brow: 0.35, tilt: -0.55, mouth: 'wavy', mw: 0.8 },
    fear: { lid: 0, slant: -0.15, low: 0, pupil: 0.24, iris: 0.5, tall: 1.18, brow: 0.6, tilt: -0.45, mouth: 'o', mw: 0.6 },
    angry: { lid: 0.42, slant: 0.55, low: 0.1, pupil: 0.42, brow: -0.25, tilt: 0.7, mouth: 'frown', mw: 0.8 },
    focus: { lid: 0.36, slant: 0.25, low: 0.18, pupil: 0.44, brow: -0.1, tilt: 0.35, mouth: 'flat', mw: 0.6 },
    sleepy: { lid: 0.62, slant: -0.1, low: 0.1, pupil: 0.4, brow: -0.05, tilt: -0.1, mouth: 'flat', mw: 0.5 },
    sad: { lid: 0.3, slant: -0.45, low: 0, pupil: 0.38, brow: 0.3, tilt: -0.7, mouth: 'frown', mw: 0.7 },
    dizzy: { spiral: true, brow: 0.2, tilt: -0.2, mouth: 'wavy', mw: 0.9 },
  };

  // one eye. o: { iris, irisR (0..1 of r), pupil (0..1 of r), look:[-1..1, -1..1], lid (0..1), low (0..1), slant (-1..1, sign by side), skin, skinSh, white, tall, id, shine }
  function eye(b, x, y, r, o) {
    o = o || {}; const id = o.id || 0, tall = o.tall || 1.08, ry = r * tall, lk = o.look || [0, 0], ir = r * (o.irisR || 0.64), pr = r * (o.pupil || 0.4);
    const skin = o.skin || 'ink', ss = o.skinSh === undefined ? 2 : o.skinSh;
    b.ell(x, y, r, ry, o.white || 'white', (px, py, nx, ny) => (ny < -0.5 ? 3 : 4), id);
    const ix = x + lk[0] * (r - ir) * 0.85, iy = y + lk[1] * (ry - ir) * 0.8 + r * 0.06;
    b.ell(ix, iy, ir, ir * 1.04, o.iris || 'wood', (px, py, nx, ny) => (ny < -0.35 ? 2 : ny > 0.45 ? 4 : 3), id);
    b.ell(ix, iy + r * 0.02, pr, pr * 1.08, 'ink', 0, id);
    if (o.shine !== false) { const cs = Math.max(1, Math.round(r * 0.26)); b.rect(Math.round(ix - ir * 0.5), Math.round(iy - ir * 0.62), cs, cs, 'white', 5, id, 1); if (r >= 5) b.put(Math.round(ix + ir * 0.45), Math.round(iy + ir * 0.4), 'white', 5, id, 1); }
    // the lids: the upper one closes down to a line that can slant, the lower one rises; a dark lash along the upper edge
    const lid = clamp(o.lid || 0, 0, 1), low = clamp(o.low || 0, 0, 1), sl = o.slant || 0;
    const lidY = (nx) => -1 + 2 * lid + sl * nx * 0.55;
    if (lid > 0.02) {
      b.ell(x, y, r + 0.6, ry + 0.6, skin, (px, py, nx, ny) => (ny < lidY(nx) ? ss : -9), id);
      for (let px = Math.floor(x - r); px <= Math.ceil(x + r); px++) { const nx = (px + 0.5 - x) / r; if (Math.abs(nx) > 1) continue; const ly = y + lidY(nx) * ry, h = Math.sqrt(Math.max(0, 1 - nx * nx)) * ry; if (ly > y - h && ly < y + h) b.put(px, Math.round(ly), 'ink', 1, id); }
    } else { for (let px = Math.floor(x - r * 0.8); px <= Math.ceil(x + r * 0.8); px++) { const nx = (px + 0.5 - x) / r; b.put(px, Math.round(y - Math.sqrt(Math.max(0, 1 - nx * nx)) * ry), 'ink', 1, id); } }
    if (low > 0.02) b.ell(x, y, r + 0.6, ry + 0.6, skin, (px, py, nx, ny) => (ny > 1 - 2 * low ? ss + 1 : -9), id);
  }
  // a closed happy eye: an upturned arc; a dizzy eye: a little spiral
  function arcEye(b, x, y, r, id, up) { for (let k = -6; k <= 6; k++) { const u = k / 6, xx = x + u * r, yy = y + (up ? 1 : -1) * (u * u - 0.6) * r * 0.55; b.rect(Math.round(xx), Math.round(yy), Math.max(1, Math.round(r * 0.28)), Math.max(1, Math.round(r * 0.28)), 'ink', 1, id); } }
  function spiralEye(b, x, y, r, id) { for (let k = 0; k < 40; k++) { const a = k * 0.42, rr = r * k / 40; b.put(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), 'ink', 1, id); } }
  function eyes(b, x, y, r, gap, expr, o) {
    o = o || {}; const E = EXPR[expr] || EXPR.calm, id = o.id || 0;
    [-1, 1].forEach((sd) => { const ex = x + sd * gap / 2;
      if (o.blink && !E.arc && !E.spiral) { b.ell(ex, y, r + 0.6, r * 1.1 + 0.6, o.skin || 'ink', o.skinSh === undefined ? 2 : o.skinSh, id); arcEye(b, ex, y + r * 0.2, r * 0.9, id, false); return; }
      if (E.arc) { arcEye(b, ex, y, r * 0.9, id, true); return; }
      if (E.spiral) { b.ell(ex, y, r, r * 1.08, 'white', 4, id); spiralEye(b, ex, y, r * 0.85, id); return; }
      eye(b, ex, y, r, { iris: o.iris, irisR: E.iris || o.irisR, pupil: o.pupil || E.pupil, look: o.look, lid: Math.max(E.lid, o.lid || 0), low: E.low, slant: E.slant * sd, tall: E.tall || o.tall, skin: o.skin, skinSh: o.skinSh, white: o.white, id }); });
  }
  // two brows set by the expression: lift raises both, tilt raises the inner ends (worry) or drops them (anger)
  function brows(b, x, y, gap, len, expr, ramp, sh, id, t) {
    const E = EXPR[expr] || EXPR.calm, lift = (E.brow || 0) * len * 0.5, tl = (E.tilt || 0) * len * 0.35; t = t || Math.max(1, Math.round(len * 0.22));
    [-1, 1].forEach((sd) => { const ix = x + sd * gap * 0.22, ox = x + sd * (gap * 0.22 + len); b.line(ix, y - lift + tl, ox, y - lift - tl * 0.3, ramp || 'ink', sh === undefined ? 1 : sh, t, id || 0); });
  }
  // the mouth, centred at (x, y), w pixels wide
  function mouth(b, x, y, w, kind, o) {
    o = o || {}; const id = o.id || 0, ink = o.ink || 'wine', inkSh = o.inkSh === undefined ? 1 : o.inkSh, t = Math.max(1, Math.round(w * 0.12));
    const arc = (curve, w0) => { for (let k = -8; k <= 8; k++) { const u = k / 8; b.rect(Math.round(x + u * w0 / 2), Math.round(y - u * u * curve + curve * 0.4), t, t, ink, inkSh, id); } };
    if (kind === 'smile') arc(w * 0.22, w);
    else if (kind === 'grin') { arc(w * 0.32, w); b.rect(Math.round(x - w * 0.18), Math.round(y + w * 0.06), Math.max(1, Math.round(w * 0.36)), t, o.tongue || 'blush', 4, id); }
    else if (kind === 'frown') arc(-w * 0.22, w * 0.8);
    else if (kind === 'flat') b.rect(Math.round(x - w * 0.3), Math.round(y), Math.max(2, Math.round(w * 0.6)), t, ink, inkSh, id);
    else if (kind === 'wavy') { for (let k = -6; k <= 6; k++) { const u = k / 6; b.rect(Math.round(x + u * w * 0.42), Math.round(y + Math.sin(u * 7) * w * 0.07), t, t, ink, inkSh, id); } }
    else if (kind === 'o') { b.ell(x, y + w * 0.1, w * 0.26, w * 0.32, ink, 0, id); b.ell(x, y + w * 0.22, w * 0.14, w * 0.12, o.tongue || 'blush', 3, id); }
    else if (kind === 'open' || kind === 'teeth' || kind === 'tongue') {      // a wide open mouth: flat top, round bottom, tongue (or teeth)
      const hw = w / 2, hh = w * 0.42;
      b.ell(x, y, hw, hh, ink, (px, py, nx, ny) => (ny < -0.05 ? -9 : ny > 0.35 && Math.abs(nx) < 0.6 && kind !== 'teeth' ? -9 : 0), id);
      if (kind !== 'teeth') b.ell(x, y + hh * 0.62, hw * 0.55, hh * 0.38, o.tongue || 'blush', (px, py, nx, ny) => (ny < -0.2 ? 3 : 4), id);
      if (kind === 'teeth' || o.teeth) b.rect(Math.round(x - hw * 0.62), Math.round(y), Math.max(2, Math.round(hw * 1.24)), Math.max(1, Math.round(hh * 0.25)), 'white', 4, id);
    }
  }
  // a whole face: s = pixels per face unit (an eye is 3 units across by default); returns where things went
  function face(b, x, y, s, o) {
    o = o || {}; const expr = o.expr || 'calm', E = EXPR[expr] || EXPR.calm, r = (o.eyeR || 1.6) * s, gap = (o.gap || 4.2) * s, id = o.id || 0, lk = o.look || [0, 0];
    eyes(b, x + lk[0] * s * 0.4, y, r, gap, expr, { iris: o.iris, look: lk, blink: o.blink, skin: o.skin, skinSh: o.skinSh, id, pupil: o.pupil, white: o.white });
    if (o.brows !== false) brows(b, x + lk[0] * s * 0.4, y - r * 1.25 - s * 0.3, gap, r * 1.1, expr, o.browRamp || o.skin, o.browSh === undefined ? 1 : o.browSh, id);
    const my = y + (o.mouthY || 2.6) * s;
    mouth(b, x + lk[0] * s * 0.5, my, (o.mouthW || 2.6) * s * (E.mw || 1), o.mouth || E.mouth, { id, ink: o.ink, tongue: o.tongue, teeth: o.teeth });
    if (o.cheeks !== false && o.cheek) [-1, 1].forEach((sd) => b.ell(x + sd * gap * 0.72 + lk[0] * s * 0.3, y + r * 1.15, s * 0.9, s * 0.5, o.cheek, 4, id));
    return { eyeY: y, mouthY: my, r, gap };
  }
  window.Beasts = { blob, limb, eye, eyes, brows, mouth, face, EXPR, lit, arcEye };
})();
