// People (13 Dec 2026): the studio's figure construction, shared by the arcade games. Each game designs its own cast with it (clothes,
// colours, builds, hair, hats, props), so the construction is shared but no two games' people need look alike.
// Technique from Floor Thirteen's figures: cloth over a body, every round part lit from its light's side (lit edge, light, middle, shadow),
// heads 1.45 times life with HD.head's eyes (whites, iris, pupil, catchlight), brows, nose and cheeks; arms that the game can pose.
// People.draw(b, x, y, spec, o): feet at (x, y) in pixels, about 26 units tall, o.K pixels a unit. Returns { head:[x,y], r, hands:[[x,y],[x,y]], top }.
//  spec: { skin, hair:[ramp,shade], hairStyle: short|bob|long|bun|curls|pigtails|bald|slick, top: shirt|tee|jacket|whites|waistcoat|dress|uniform|blouse,
//          c:[ramp,shade] (top), c2:[ramp,shade] (trim, waistcoat, lapels), sleeves: long|short|rolled, bottom: trousers|shorts|skirt, bc:[ramp,shade],
//          apron:[ramp,shade], apronKind: full|waist, hat: chef|boater|flatcap|bowler|bigHat|helmet|scarf|none, hc:[ramp,shade], band:ramp,
//          shoes:[ramp,shade], bw, bh, belly, iris, tache, neck: tie|bow|kerchief|collar, acc: ramp }
//  o: { K, id, expr: calm|smile|hope|worry|fear|angry|splat, look, blink, breath, walk (phase), arms: [[angle, bend], [angle, bend]], side, lean, back, cream (0..1) }
(function () {
  'use strict';
  const HD = window.HD, HS = HD.HS, clamp = HD.clamp;
  const lit = (q) => (q > 0.72 ? 2 : q > 0.28 ? 1 : q < -0.55 ? -1 : 0);
  function draw(b, x, y, c, o) {
    const K = o.K, KX = K * (c.bw || 1), KY = K * (c.bh || 1), g = HD.kit(b, x, y, KX, KY), id = o.id || 0, det = K >= 2.1, side = o.side || 1, lean = o.lean || 0, back = !!o.back;
    const f = o.walk !== undefined && o.walk !== null ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [2, 0, -2, 0][f], lift = f === 1 || f === 3 ? 1 : 0, br = o.breath ? 0.5 : 0;
    const top = -20 - lift - br, hem = -8 - lift, hy = top - 4.2, cr = (c.c || ['white', 3])[0], cl = (c.c || ['white', 3])[1], sk = c.skin || 'skin', belly = c.belly || 0;
    const tr = c.c2 ? c.c2[0] : cr, tl = c.c2 ? c.c2[1] : Math.max(0, cl - 1), bcr = c.bc ? c.bc[0] : 'ink', bcl = c.bc ? c.bc[1] : 1, dress = c.top === 'dress';
    const rows = (y0, y1, fn) => { for (let py = Math.round(y + y0 * KY); py < Math.round(y + y1 * KY); py++) fn(py, (py + 0.5 - y) / KY); };
    const span = (py, x0, x1, fn) => { for (let px = Math.round(x + x0 * KX); px < Math.round(x + x1 * KX); px++) fn(px, (px + 0.5 - x) / KX); };
    const P = (px, py, ramp, sh) => b.put(px, py, ramp, clamp(sh, 0, 5), id);
    const lx = (yy) => lean * (hem - yy) / (hem - top);      // the body leans from the hips
    const limb = (x0, y0, x1, y1, w0, w1, ramp, base) => HD.tube(b, x + x0 * KX, y + y0 * KY, x + x1 * KX, y + y1 * KY, w0 * KX, w1 * KX, ramp, base, id);
    // long hair behind the shoulders
    if (c.hairStyle === 'long' || (back && c.hairStyle === 'bob')) { const hk0 = HD.kit(b, x + (lean + 0.4) * KX, y + (hy - (HS - 1) * 3.3) * KY, K * HS); hk0.ell(0, 1.6, 3.3, 4.2, c.hair[0], (px, py, nx, ny) => clamp(c.hair[1] + lit(nx * side * 0.8 - ny * 0.3), 0, 5), id); }
    // legs: trousers, shorts or bare under a skirt; shoes with a toe and a shine
    const legC = c.bottom === 'shorts' || c.bottom === 'skirt' || dress ? sk : bcr, legL = c.bottom === 'shorts' || c.bottom === 'skirt' || dress ? 2 : bcl;
    for (let s2 = 0; s2 < 2; s2++) { const sd = s2 ? 1 : -1, hx = sd * 1.6, fx = hx + (s2 ? sw : -sw) * 0.8, ky = (hem - 2.2) / 2, kx = (hx + fx) / 2, base = sd === side ? legL + 1 : legL;
      if (c.bottom === 'shorts') { limb(hx, hem - 0.4, kx, ky + 0.4, 1.85, 1.7, bcr, sd === side ? bcl + 1 : bcl); limb(kx, ky + 0.2, fx, -2.0, 1.05, 0.95, sk, base); }
      else if (c.bottom === 'skirt' || dress) limb(hx * 0.75, ky, fx * 0.8, -2.0, 0.95, 0.85, sk, base);
      else { limb(hx, hem - 0.4, kx, ky, 1.75, 1.55, bcr, base); limb(kx, ky, fx, -2.1, 1.55, 1.3, bcr, base); if (det) g.line(kx + side * 0.5, ky - 1, fx + side * 0.45, -2.5, bcr, Math.min(5, bcl + 2), 0.26, id); }
      const tx = fx + (back ? 0 : side * 0.45), shc = c.shoes || ['ink', 1]; g.ell(tx, -1.0, det ? 2.0 : 1.8, 1.05, shc[0], (px, py, nx, ny) => (ny > 0.5 ? Math.max(0, shc[1] - 1) : ny < -0.2 && nx * side > 0.05 ? shc[1] + 2 : shc[1]), id); if (det && !back) g.rect(tx + side * 0.7 - 0.3, -1.75, 0.6, 0.36, shc[0], Math.min(5, shc[1] + 3), id); }
    // a skirt or a dress's skirt: flaring from the waist, folds that open to the hem, a lit hem
    if (c.bottom === 'skirt' || dress) { const wT = dress ? top + 8.2 : hem - 0.6, wB = -4.6 - lift * 0.3, sc = dress ? cr : bcr, sl = dress ? cl : bcl;
      rows(wT, wB, (py, wy) => { const r = (wy - wT) / (wB - wT), w = 3.9 + r * 2.5 + belly * 0.8 + (f >= 0 ? sw * 0.25 * r : 0), l0 = lx(wy) * (1 - r);
        span(py, -w + l0, w + l0, (px, wx) => { const u = (wx - l0) / w; let s = sl + lit(u * side); if (det && [-0.5, 0.05, 0.55].some((u0) => Math.abs(u - u0 * (0.35 + 0.65 * r)) < 0.035 + 0.035 * r)) s -= 1; if (r > 0.92) s += 1; P(px, py, sc, s); }); }); }
    // the torso: rounded shoulders, a chest, a waist (and a belly), lit edge, light, middle, shadow
    const tEnd = dress ? top + 8.2 : hem + (c.top === 'tee' || c.top === 'shirt' || c.top === 'blouse' || c.top === 'waistcoat' ? 0 : 0.8);
    rows(top, tEnd, (py, wy) => { const r = wy - top, prof = r < 1.3 ? 2.6 + 2.0 * Math.sqrt(Math.max(0, r) / 1.3) : r < 7.5 ? 4.6 - 0.45 * Math.pow((r - 1.3) / 6.2, 1.5) : 4.15 + 0.5 * Math.min(1, (r - 7.5) / 4.5), w = prof + belly * Math.max(0, Math.sin(Math.min(1, Math.max(0, (r - 4) / 8)) * Math.PI)) * 1.6, l0 = lx(wy);
      const shirtUnder = c.top === 'waistcoat' && !back;
      span(py, -w + l0, w + l0, (px, wx) => { const u = (wx - l0) * side / w; let ramp = cr, s = cl + lit(u); if (r < 0.9) s += 1; if (r > tEnd - top - 0.6) s -= 1;
        if (shirtUnder && Math.abs(wx - l0) > w - 1.1 && r < 9) { ramp = 'white'; s = 3 + lit(u); }      // the waistcoat over shirt sleeves at the shoulders
        P(px, py, ramp, s); }); });
    if (det && !back) {      // what each top has on its front
      const t0 = top, L = (yy) => lx(yy);
      if (c.top === 'jacket' || c.top === 'uniform') { g.poly([[-2.3 + L(t0), t0], [2.3 + L(t0), t0], [L(t0), t0 + 5.4]], 'white', 3, id); g.poly([[-2.3 + L(t0), t0], [-0.2 + L(t0), t0 + 5.4], [-1.4 + L(t0), t0 + 6.1], [-3.4 + L(t0), t0 + 1]], tr, Math.min(5, tl + (side < 0 ? 2 : 1)), id); g.poly([[2.3 + L(t0), t0], [0.2 + L(t0), t0 + 5.4], [1.4 + L(t0), t0 + 6.1], [3.4 + L(t0), t0 + 1]], tr, Math.min(5, tl + (side > 0 ? 2 : 1)), id); [t0 + 7.3, t0 + 9.6].forEach((yy) => g.rect(-0.4 + L(yy), yy, 0.8, 0.8, c.top === 'uniform' ? 'gold' : 'ink', c.top === 'uniform' ? 4 : 2, id)); }
      else if (c.top === 'whites') { [-1, 1].forEach((sd) => [t0 + 2.5, t0 + 5, t0 + 7.5].forEach((yy) => { g.rect(sd * 1.6 - 0.35 + L(yy), yy, 0.7, 0.7, 'cream', 2, id); g.rect(sd * 1.6 - 0.35 + L(yy), yy, 0.35, 0.35, 'white', 5, id); })); g.rect(-2.2 + L(t0), t0 - 0.3, 4.4, 1.1, cr, Math.min(5, cl + 1), id); }
      else if (c.top === 'waistcoat') { g.poly([[-1.6 + L(t0), t0], [1.6 + L(t0), t0], [L(t0), t0 + 4.4]], 'white', 4, id); [t0 + 5.2, t0 + 7.2, t0 + 9.2].forEach((yy) => g.rect(-0.35 + L(yy), yy, 0.7, 0.7, 'gold', 4, id)); }
      else if (c.top === 'shirt' || c.top === 'blouse') { [-1, 1].forEach((sd) => g.poly([[sd * 0.15 + L(t0), t0 - 0.2], [sd * 1.7 + L(t0), t0], [sd * 0.6 + L(t0), t0 + 1.4]], c.top === 'blouse' ? cr : 'white', sd === side ? 5 : 4, id)); if (c.top === 'shirt') [t0 + 3, t0 + 5.5, t0 + 8].forEach((yy) => g.rect(-0.25 + L(yy), yy, 0.5, 0.5, cr, Math.max(0, cl - 1), id)); }
      else if (c.top === 'tee') g.ell(L(t0), t0 + 0.2, 1.6, 0.9, sk, 2, id);
      if (!dress) g.rect(-4.2 + L(hem), hem - 0.6, 8.4, 0.7, bcr, Math.max(0, bcl - 1), id);      // the waistband
    }
    // an apron: a bib or from the waist, its strings round the back (from behind: the bow)
    if (c.apron) { const aT = c.apronKind === 'waist' ? hem - 1 : top + 1.6, aB = c.bottom === 'skirt' || dress ? -5 : -4.2, ac = c.apron[0], al = c.apron[1];
      if (back) { g.line(-3.6, hem - 1.2, 3.6, hem - 1.2, ac, al, 0.4, id); g.ell(0, hem - 1.2, 1.1, 0.6, ac, al + 1, id); g.line(0, hem - 1.2, -0.8, hem + 1.6, ac, al, 0.35, id); g.line(0, hem - 1.2, 0.9, hem + 1.5, ac, al, 0.35, id); }
      else rows(aT, aB, (py, wy) => { const r = (wy - aT) / (aB - aT), bib = c.apronKind !== 'waist' && wy < hem - 1, w = bib ? 2.4 : 3.3 + r * 1.1 + belly * 0.7, l0 = lx(wy);
        span(py, -w + l0, w + l0, (px, wx) => { const u = (wx - l0) / w; P(px, py, ac, al + lit(u * side) - (det && Math.abs(u - 0.35) < 0.06 && !bib ? 1 : 0) + (r > 0.94 ? 1 : 0)); }); }); }
    // what is at the neck
    if (det && !back && c.neck) { const t0 = top, L = lx(t0), ac = c.acc || 'red';
      if (c.neck === 'tie') { g.rect(-0.5 + L, t0 + 0.5, 1, 0.8, ac, 4, id); g.rect(-0.35 + L, t0 + 1.2, 0.7, 3.8, ac, 3, id); }
      else if (c.neck === 'bow') { g.poly([[L, t0 + 0.9], [-1.5 + L, t0 + 0.2], [-1.5 + L, t0 + 1.7]], ac, 3, id); g.poly([[L, t0 + 0.9], [1.5 + L, t0 + 0.2], [1.5 + L, t0 + 1.7]], ac, 4, id); g.ell(L, t0 + 0.9, 0.45, 0.45, ac, 2, id); }
      else if (c.neck === 'kerchief') { g.poly([[-2.4 + L, t0 - 0.1], [2.4 + L, t0 - 0.1], [L + side * 0.4, t0 + 2.6]], ac, (px) => (g.wx(px) * side > 0.3 ? 4 : 3), id); g.ell(L - side * 1.6, t0 + 0.3, 0.7, 0.6, ac, 2, id); }
      else if (c.neck === 'collar') g.rect(-0.8 + L, t0 - 0.2, 1.6, 0.9, 'white', 5, id); }
    // arms: posed by the game, or hanging with a swing in the walk; sleeves long, short or rolled
    const HANDS = [null, null], slv = c.sleeves || 'long', armC = c.top === 'waistcoat' ? 'white' : cr, armL = c.top === 'waistcoat' ? 3 : cl;
    [-1, 1].forEach((sd) => { const P2 = o.arms && o.arms[sd < 0 ? 0 : 1], ax = sd * (det ? 4.3 : 5.0) + lean * 0.9, ay = top + 1.5, base = armL + (sd === side ? 1 : 0);
      let a, bd; if (P2) { a = P2[0]; bd = P2[1] || 0; } else { const swing = f >= 0 ? (sd > 0 ? -sw : sw) * 0.09 : 0; a = 0.12 + swing; bd = -0.18 * sd * sd; }
      const ex = ax + sd * Math.sin(a) * 4.7, ey = ay + Math.cos(a) * 4.7, a2 = a + bd, dx2 = sd * Math.sin(a2), dy2 = Math.cos(a2), hx = ex + dx2 * 4.5, hyA = ey + dy2 * 4.5;
      limb(ax, ay, ex, ey, 1.4, 1.2, slv === 'short' && det ? (c.top === 'tee' ? cr : armC) : armC, base);
      if (slv === 'long') limb(ex, ey, hx, hyA, 1.2, 1.0, armC, base); else { limb(ex, ey, hx, hyA, 1.0, 0.85, sk, sd === side ? 3 : 2); if (slv === 'rolled' && det) g.ell(ex, ey, 1.35, 0.9, armC, Math.min(5, base + 1), id); }
      if (det && slv === 'long' && c.top !== 'waistcoat' && c.top !== 'tee') g.ell(hx - dx2 * 0.15, hyA - dy2 * 0.15, 1.0, 0.95, 'white', 4, id);
      const hpx = hx + dx2 * 0.95, hpy = hyA + dy2 * 0.95; g.ell(hpx, hpy, 1.12, 1.15, sk, sd === side ? 3 : 2, id); if (det) g.ell(hpx - sd * 0.7 * (back ? -1 : 1), hpy - dy2 * 0.2, 0.42, 0.55, sk, sd === side ? 4 : 2, id);
      HANDS[sd < 0 ? 0 : 1] = [x + (hpx + dx2 * 0.4) * KX, y + (hpy + dy2 * 0.4) * KY]; });
    // the head: HD.head's face from the front; from behind, hair over the skull
    const hyN = hy - (HS - 1) * 3.3, hk = HD.kit(b, x + (lean + 0.4) * KX - 0.4 * K * HS, y + hyN * KY - hy * K * HS, K * HS), hcx = x + (lean + 0.4) * KX, hcy = y + hyN * KY;
    if (det) { g.rect(-0.6 + lean, top - 1.5, 1.6, 1.7, sk, 2, id); }      // the neck
    const expr = o.expr === 'angry' || o.expr === 'splat' ? 'calm' : (o.expr || 'calm'), hs0 = c.hairStyle || 'short';
    if (back) { hk.ell(0.4, hy, 2.95, 3.35, sk, 2, id); [-1, 1].forEach((sd) => hk.ell(0.4 + sd * 2.85, hy + 0.35, 0.6, 0.9, sk, 2, id));
      if (hs0 !== 'bald') hk.ell(0.4, hy - 0.15, 3.25, 3.4, c.hair[0], (px, py, nx, ny) => clamp(c.hair[1] + lit(nx * side * 0.7 - ny * 0.4) - (ny > 0.7 ? 1 : 0), 0, 5), id); }
    else HD.head(b, hk, hy, id, { sk, hair: c.hair || ['ink', 1], style: hs0 === 'bob' || hs0 === 'long' ? 'bob' : hs0 === 'bald' ? 'none' : 'short', side, look: o.look || 0, blink: o.blink || o.expr === 'splat', expr, det, iris: c.iris || 'wood', tache: c.tache, brim: c.hat === 'flatcap' || c.hat === 'bowler' || c.hat === 'boater' ? hy - 1.2 : undefined });
    if (!back && det && o.expr === 'angry') { [-1, 1].forEach((sd) => hk.line(0.4 + sd * 0.45, hy - 0.85, 0.4 + sd * 2.05, hy - 1.7, c.hair[0], Math.max(0, c.hair[1] - 1), 0.42, id)); for (let k = -3; k <= 3; k++) { const u = k / 3; hk.rect(0.4 + u * 0.85 - 0.15, hy + 2.0 + u * u * 0.32, 0.3, 0.24, 'wine', 1, id); } }
    // hair beyond the short cut: a bun, curls, pigtails
    const hairSh = (nx, ny) => clamp(c.hair[1] + lit(nx * side * 0.7 - ny * 0.5), 0, 5);
    if (hs0 === 'bun') hk.ell(0.4, hy - 3.6, 1.6, 1.3, c.hair[0], (px, py, nx, ny) => hairSh(nx, ny), id);
    else if (hs0 === 'curls') for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.15); hk.ell(0.4 + Math.cos(a) * 2.9, hy - 0.3 + Math.sin(a) * 3.0, 1.15, 1.05, c.hair[0], (px, py, nx, ny) => hairSh(nx, ny), id); }
    else if (hs0 === 'pigtails') [-1, 1].forEach((sd) => { hk.ell(0.4 + sd * 3.6, hy + 1.2, 1.1, 1.7, c.hair[0], (px, py, nx, ny) => hairSh(nx, ny), id); hk.rect(0.4 + sd * 3.3 - 0.45, hy - 0.4, 0.9, 0.6, c.acc || 'red', 4, id); });
    // hats, each shaded as a shape
    const hc = c.hc || ['white', 4], hcr = hc[0], hcl = hc[1], shp = (q, base) => clamp(base + (q > 0.25 ? 2 : q > -0.3 ? 1 : 0), 0, 5);
    if (c.hat === 'chef') { hk.rect(-2.3, hy - 3.6, 5.4, 1.6, hcr, (px) => shp((hk.wx(px) - 0.4) / 2.7 * side, hcl - 1), id); [[-1.4, -5.6, 2.1], [1.0, -6.4, 2.4], [2.4, -5.2, 1.8], [0.2, -4.9, 2.2]].forEach(([dx, dy, r]) => hk.ell(0.4 + dx, hy + dy, r, r * 0.9, hcr, (px, py, nx, ny) => shp(nx * side * 0.7 - ny * 0.6, hcl - 1), id)); }
    else if (c.hat === 'boater') { hk.ell(0.4, hy - 2.1, 4.8, 0.8, hcr, (px, py, nx, ny) => shp(-ny, hcl - 1), id); hk.rect(-2.2, hy - 4.1, 5.2, 2.1, hcr, (px) => shp((hk.wx(px) - 0.4) / 2.6 * side, hcl - 1), id); hk.rect(-2.2, hy - 2.9, 5.2, 0.7, c.band || 'red', 3, id); hk.ell(0.4, hy - 4.1, 2.6, 0.45, hcr, hcl + 1, id); }
    else if (c.hat === 'flatcap') { hk.ell(0.4 - side * 0.2, hy - 2.9, 3.5, 1.8, hcr, (px, py, nx, ny) => shp(nx * side * 0.6 - ny * 0.5, hcl - 1), id); hk.ell(0.4 + side * 1.4, hy - 1.75, 2.6, 0.75, hcr, Math.max(0, hcl - 1), id); }
    else if (c.hat === 'bowler') { hk.ell(0.4, hy - 2.0, 4.2, 0.75, hcr, (px, py, nx, ny) => shp(-ny, hcl - 1), id); hk.ell(0.4, hy - 3.4, 2.8, 2.1, hcr, (px, py, nx, ny) => shp(nx * side * 0.6 - ny * 0.5, hcl - 1), id); hk.rect(-2.35, hy - 2.6, 5.5, 0.55, c.band || 'ink', 1, id); }
    else if (c.hat === 'bigHat') { hk.ell(0.4, hy - 2.2, 5.8, 1.2, hcr, (px, py, nx, ny) => shp(-ny * 0.8 + nx * side * 0.3, hcl - 1), id); hk.ell(0.4, hy - 3.6, 3.0, 1.8, hcr, (px, py, nx, ny) => shp(nx * side * 0.6 - ny * 0.5, hcl), id);
      for (let k = 0; k < 9; k++) { const u = k / 8; hk.ell(0.4 - side * (1.2 + u * 3.2), hy - 4.6 - Math.sin(u * Math.PI) * 2.6, 1.0 - u * 0.4, 0.8, c.band || 'sp2', 4 - (k % 2), id); } }
    else if (c.hat === 'hardhat') { hk.ell(0.4, hy - 2.4, 3.4, 2.9, hcr, (px, py, nx, ny) => (hk.wy(py) > hy - 2.0 ? -9 : shp(nx * side * 0.6 - ny * 0.5, hcl - 1)), id); hk.rect(-3.3, hy - 2.4, 7.4, 0.9, hcr, Math.max(0, hcl - 1), id); hk.rect(0.0, hy - 5.2, 0.8, 2.8, hcr, Math.min(5, hcl + 1), id); }      // a builder's hard hat: a dome, a brim, a ridge
    else if (c.hat === 'top') { hk.ell(0.4, hy - 2.0, 4.4, 0.75, hcr, (px, py, nx, ny) => shp(-ny, hcl - 1), id); hk.rect(-2.2, hy - 8.4, 5.2, 6.5, hcr, (px) => shp((hk.wx(px) - 0.4) / 2.6 * side, hcl - 1), id); hk.ell(0.4, hy - 8.4, 2.6, 0.5, hcr, Math.min(5, hcl + 2), id); hk.rect(-2.2, hy - 3.3, 5.2, 0.8, c.band || 'ink', 1, id); }
    else if (c.hat === 'helmet') { hk.ell(0.4, hy - 3.2, 3.1, 3.3, hcr, (px, py, nx, ny) => shp(nx * side * 0.6 - ny * 0.4, hcl - 1), id); hk.ell(0.4, hy - 6.4, 0.7, 0.6, hcr, hcl + 1, id); hk.rect(-2.8, hy - 1.4, 6.4, 0.7, hcr, hcl - 1, id); hk.ell(0.4, hy - 3.3, 0.9, 1.0, 'gold', 4, id); }
    else if (c.hat === 'scarf') { hk.ell(0.4, hy - 1.9, 3.35, 2.2, hcr, (px, py, nx, ny) => shp(nx * side * 0.6 - ny * 0.4, hcl - 1), id); hk.ell(0.4 - side * 2.9, hy + 0.2, 0.9, 1.5, hcr, Math.max(0, hcl - 1), id); hk.ell(0.4 + side * 3.0, hy - 1.0, 0.9, 0.7, hcr, hcl, id); }
    // cream on the face: a pie has landed. A dollop over the face with drips, the tin still on the brow for a moment, two eyes blinking through
    if (o.cream > 0 && !back) { const k2 = Math.min(1, o.cream);
      hk.ell(0.4, hy + 0.5, 3.0, 2.6 + (1 - k2) * 0.4, 'cream', (px, py, nx, ny) => (ny < -0.5 ? 5 : nx * side > 0.35 ? 5 : ny > 0.55 ? 3 : 4), id);
      [[-1.9, 2.5, 0.55, 1.6], [0.6, 3.2, 0.5, 2.2], [2.3, 2.2, 0.45, 1.3]].forEach(([dx, dy, r, l]) => { hk.ell(0.4 + dx, hy + dy + (1 - k2) * l, r, r * 1.8, 'cream', 4, id); });
      [-1, 1].forEach((sd) => { hk.ell(0.4 + sd * 1.25, hy + 0.15, 0.78, 0.62, 'white', 5, id); if (Math.sin(o.cream * 23) > -0.7) hk.ell(0.4 + sd * 1.25 + (o.look || 0) * 0.2, hy + 0.2, 0.36, 0.42, 'ink', 0, id); else hk.line(0.4 + sd * 1.25 - 0.6, hy + 0.2, 0.4 + sd * 1.25 + 0.6, hy + 0.2, 'ink', 1, 0.3, id); });
      if (o.cream > 0.8) { const tilt = (1.3 - o.cream) * 2.2; hk.poly([[-2.6, hy - 2.6 + tilt], [3.6, hy - 3.4 - tilt * 0.4], [3.2, hy - 2.2 - tilt * 0.4], [-2.2, hy - 1.5 + tilt]], '#b8b8c8', (px, py) => (hk.wy(py) < hy - 2.6 ? 4 : 2), id); }
      g.ell(-2.6 + lean, top + 0.6, 1.4, 0.8, 'cream', 4, id); g.ell(2.9 + lean, top + 1.2, 1.1, 0.7, 'cream', 4, id); }
    b.outline(id, true);
    return { head: [hcx, hcy], r: 2.9 * K * HS, hands: HANDS, top: y + top * KY, K };
  }
  window.People = { draw };
})();
