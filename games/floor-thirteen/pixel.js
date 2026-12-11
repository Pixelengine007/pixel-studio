// FLOOR THIRTEEN — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine, palette and font are shared with games/night-ferry/pixel.js and games/night-train/pixel.js.
// Each pixel stores a colour ramp + shade step. The hotel is cut open like a doll's house: twelve corridors and the lobby on the left,
// the shaft up the middle with the cage in it, the brass floor plates and bells on the right. A corridor whose sconce is lit is warm;
// the others are cold and dark, and only the cage's own lamp reaches into them when you stand level. The hotel is drawn once at each
// of five scales (1x to 2x); the screen is a window on it that zooms onto the cage when the night starts and follows it; the cage,
// the people and the lamps are drawn each frame, and the last pass turns ramp and shade into colour under the light of that moment.
(function () {
  'use strict';
  const RAMP = {
    skyA: ['#04061a', '#070a22', '#0a0e2a', '#0d1332', '#11183a', '#151e44'],
    skyB: ['#1a244d', '#202b56', '#28335e', '#323b66', '#3e436c', '#4c4b70'],
    cloud: ['#141a36', '#1e2646', '#2a3458', '#3a466a', '#56628a', '#8a92b4'],
    hill: ['#0a0c1c', '#121628', '#1a2034', '#242a42', '#303652', '#404662'],
    pine: ['#03080a', '#07100f', '#0c1a17', '#132620', '#1c352b', '#28483a'],
    fog: ['#18223a', '#232f4a', '#30405a', '#41546c', '#56697e', '#70839a'],
    water: ['#050d18', '#081526', '#0c1f36', '#122c48', '#1b3d5e', '#2c5678'],
    deep: ['#010305', '#03070b', '#060d12', '#0a141a', '#101e26', '#182a34'],
    wood: ['#120808', '#26120f', '#3e1f18', '#5c3022', '#82472e', '#a8653e'],
    plank: ['#1a0c0a', '#341a12', '#52291a', '#743a24', '#9a5230', '#c0703e'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    toad: ['#0f1a0c', '#1e3016', '#30481e', '#466428', '#628434', '#8aa848'],
    belly: ['#36301e', '#5e5434', '#8c8050', '#b8ac72', '#dcd29a', '#f6f0c8'],
    straw: ['#2a1a08', '#523610', '#7e561a', '#ac7c2a', '#d4a444', '#f0cc74'],
    rope: ['#2a2014', '#4a3a24', '#6e5836', '#94784a', '#b89a62', '#dcc088'],
    reed: ['#040806', '#08120c', '#0e1c12', '#16281a', '#203622', '#2c462c'],
    lily: ['#061208', '#0c2210', '#163618', '#204c22', '#2e6630', '#448044'],
    stone: ['#0c0a12', '#16141e', '#22202c', '#302c3a', '#423c4c', '#58506a'],
    sp1: ['#0c3a4a', '#16627a', '#2a94b0', '#5ac8e0', '#a2ecf8', '#e8fcff'],
    sp2: ['#4a1a32', '#7a2a52', '#b84a80', '#e87aa8', '#ffb4d0', '#fff0f6'],
    sp3: ['#14321a', '#245a2c', '#3e8a44', '#6ec06a', '#aee6a0', '#effff0'],
    sp4: ['#26204a', '#3e3478', '#5e50aa', '#8a7ad8', '#beb2f4', '#f2eeff'],
    sp5: ['#4a300a', '#7a5212', '#b07c1e', '#e8b040', '#ffdc7a', '#fff8d8'],
    tent: ['#14081e', '#261034', '#3e1a50', '#5e2a6c', '#88428a', '#b46aa8'],
    grass: ['#060c0a', '#0a1610', '#102016', '#182c1c', '#223a24', '#2e4a2c'],
    dawnA: ['#10143a', '#181a44', '#24204e', '#342858', '#48305e', '#603a62'],
    dawnB: ['#7c4664', '#9a5466', '#b86866', '#d48262', '#eaa262', '#f8c878'],
    dust: ['#1a181c', '#2a272c', '#3e3a40', '#57525a', '#766f76', '#9a9296'],
    meadow: ['#0a1526', '#0e2030', '#142e3a', '#1c4040', '#2a5a40', '#447844'],
    leaf: ['#040c12', '#08181c', '#0e2826', '#163a30', '#22503a', '#34704a'],
    rock: ['#12121e', '#232434', '#383a4e', '#53566c', '#767a90', '#a4a8ba'],
    dirt: ['#0e0c12', '#1a1618', '#282022', '#382c2a', '#4c3c34', '#645040'],
    velvet: ['#04100c', '#0a2018', '#123326', '#1c4a36', '#2a6448', '#40825e'],
    wine: ['#14040a', '#280812', '#44101c', '#641826', '#882232', '#ac3842'],
    rose: ['#1e0c12', '#36161f', '#52242e', '#70343c', '#8e4a4c', '#ac6660'],
    paper: ['#1a160a', '#2e2812', '#463c1c', '#60542a', '#7c6e3c', '#9a8c54'],
    moonsky: ['#1a2350', '#243066', '#30407a', '#45588e', '#647aa6', '#97a7c6'],
    skin: ['#3a1e22', '#6e3a36', '#a85e4e', '#d88c6c', '#f2b48e', '#ffd8b8'],      // look 9: warm skin, so faces read first
    skinB: ['#241210', '#4a2418', '#7a4026', '#a8643a', '#cc8a52', '#e8b07a'],
    blush: ['#5a2028', '#8a3036', '#b84a48', '#e0706a', '#f49488', '#ffc0b0'],
  };
  const NAMES = Object.keys(RAMP), RI = {};
  NAMES.forEach((k, i) => { RI[k] = i; });
  // the phone lift (research, 8 Dec 2026: players report dark games unreadable on phones): every dark tone rises toward a night blue, so nothing that matters sinks into black; mid-tones and lights are untouched
  const LIFT = (r, g, b) => { const l = 0.299 * r + 0.587 * g + 0.114 * b, k = Math.max(0, 64 - l) * 0.36; return [Math.min(255, Math.round(r + k * 0.7)), Math.min(255, Math.round(g + k * 0.82)), Math.min(255, Math.round(b + k * 1.25))]; };
  const PACK = (r, g, b) => { const q = LIFT(r, g, b); return ((255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0; };
  const COL32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); COL32[i * 6 + s] = PACK(r, g, b); }));
  const SPR = ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'];
  function hash(x, s) { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; }
  function fbm(x, s) { return noise1(x, s) * 0.6 + noise1(x * 2.3, s + 7) * 0.28 + noise1(x * 5.1, s + 13) * 0.12; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);     // how light falls off from a lamp
  const FALLSQ = new Float32Array(1025); for (let i = 0; i <= 1024; i++) FALLSQ[i] = FALL[Math.min(255, (Math.sqrt(i / 1024) * 256) | 0)];
  // ---------- pixel buffer ----------
  function Buf(W, H, lite) {
    const N = W * H;
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: lite ? null : new Float32Array(N), box: {} };
    b.put = (x, y, ramp, sh, id = 0, em = 0) => {
      x = Math.round(x); y = Math.round(y); if (x < 0 || y < (b.top || 0) || x >= W || y >= H || (b.clip && y >= b.clip)) return;
      const i = y * W + x; b.R[i] = typeof ramp === 'number' ? ramp : RI[ramp]; b.S[i] = clamp(sh, 0, 5); b.EM[i] = em; b.ID[i] = id;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    const box = (iv, xa, ya, xb, yb) => { const bx = b.box[iv] || (b.box[iv] = [xa, ya, xb, yb]); if (xa < bx[0]) bx[0] = xa; if (ya < bx[1]) bx[1] = ya; if (xb > bx[2]) bx[2] = xb; if (yb > bx[3]) bx[3] = yb; };
    b.rect = (x, y, w, h, ramp, sh, id, em) => {      // the same pixels as a put for each, written straight into the arrays
      const ya = Math.max(Math.round(y), b.top || 0), yb = Math.min(Math.round(y + h), H, b.clip || H), xa = Math.max(Math.round(x), 0), xb = Math.min(Math.round(x + w), W); if (ya >= yb || xa >= xb) return;
      const ri = typeof ramp === 'number' ? ramp : RI[ramp], fn = typeof sh === 'function', sv = fn ? 0 : clamp(sh, 0, 5), iv = id || 0, ev = em || 0, R = b.R, S = b.S, E = b.EM, D = b.ID;
      for (let py = ya; py < yb; py++) for (let px = xa, i = py * W + xa; px < xb; px++, i++) { R[i] = ri; S[i] = fn ? clamp(sh(px, py), 0, 5) : sv; E[i] = ev; D[i] = iv; }
      if (iv) box(iv, xa, ya, xb - 1, yb - 1);
    };
    // ellipse; sh(px, py, nx, ny) gets the normalised position inside the shape
    b.ell = (cx, cy, rx, ry, ramp, sh, id, em) => {
      const ri = typeof ramp === 'number' ? ramp : RI[ramp], und = sh === undefined, fn = typeof sh === 'function', sv = und || fn ? 0 : clamp(sh, 0, 5), iv = id || 0, ev = em || 0, R = b.R, S = b.S, E = b.EM, D = b.ID;
      const ya = Math.max(Math.floor(cy - ry), b.top || 0), yb = Math.min(Math.ceil(cy + ry), H - 1, (b.clip || H) - 1), xa = Math.max(Math.floor(cx - rx), 0), xb = Math.min(Math.ceil(cx + rx), W - 1); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let py = ya; py <= yb; py++) { const ny = (py + 0.5 - cy) / ry, ny2 = ny * ny; for (let px = xa; px <= xb; px++) {
        const nx = (px + 0.5 - cx) / rx; if (nx * nx + ny2 > 1) continue; const i = py * W + px;
        R[i] = ri; S[i] = und ? clamp(lit3(nx, ny), 0, 5) : fn ? clamp(sh(px, py, nx, ny), 0, 5) : sv; E[i] = ev; D[i] = iv; if (iv) { if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py; } } }
      if (iv && x1 >= 0) box(iv, x0, y0, x1, y1);
    };
    b.poly = (pts, ramp, sh, id, em) => {      // written straight into the arrays, the same pixels as a put for each
      const ys = pts.map((p) => p[1]), ri = typeof ramp === 'number' ? ramp : RI[ramp], fn = typeof sh === 'function', sv = fn ? 0 : clamp(sh, 0, 5), iv = id || 0, ev = em || 0, R = b.R, S = b.S, E = b.EM, D = b.ID, ya = b.top || 0, yb = b.clip ? Math.min(H, b.clip) : H;
      let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;
      for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
        if (py < ya || py >= yb) continue;
        const Y = py + 0.5, hits = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y)) hits.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
        hits.sort((a, c) => a - c);
        for (let k = 0; k + 1 < hits.length; k += 2) for (let px = Math.max(0, Math.ceil(hits[k] - 0.5)), pe = Math.min(W - 1, Math.floor(hits[k + 1] - 0.5)); px <= pe; px++) { const q = py * W + px; R[q] = ri; S[q] = fn ? clamp(sh(px, py), 0, 5) : sv; E[q] = ev; D[q] = iv; if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py; }
      }
      if (iv && qx1 >= 0) box(iv, qx0, qy0, qx1, qy1);
    };
    b.line = (x0, y0, x1, y1, ramp, sh, t = 1, id, em) => {      // the same pixels, in the same order, as a put for each step and each pixel of its square; written straight into the arrays
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), ri = typeof ramp === 'number' ? ramp : RI[ramp], fn = typeof sh === 'function', sv = fn ? 0 : clamp(sh, 0, 5), iv = id || 0, ev = em || 0, R = b.R, S = b.S, E = b.EM, D = b.ID, ya = b.top || 0, yb = b.clip ? Math.min(H, b.clip) : H, h = t >> 1;
      let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, s = fn ? clamp(sh(i / n), 0, 5) : sv;
        for (let a = 0; a < t; a++) { const px = Math.round(x + a - h); if (px < 0 || px >= W) continue; for (let c = 0; c < t; c++) { const py = Math.round(y + c - h); if (py < ya || py >= yb) continue; const k = py * W + px; R[k] = ri; S[k] = s; E[k] = ev; D[k] = iv; if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py; } } }
      if (iv && qx1 >= 0) box(iv, qx0, qy0, qx1, qy1);
    };
    // edges: a dark selective outline, and a moonlit rim one pixel inside the upper-right edge
    b.outline = (id, rim = true) => {
      const bx = b.box[id]; if (!bx) return;
      const inside = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && b.ID[yy * W + xx] === id;
      const edge = [], rimPx = [];
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) edge.push([x, y]);
        else if (rim && (!inside(x + 2, y - 1) || !inside(x + 1, y - 2))) rimPx.push(y * W + x);
      }
      edge.forEach(([x, y]) => { const i = y * W + x; b.S[i] = 0; b.EM[i] = 2; });
      rimPx.forEach((i) => { if (b.EM[i] === 0) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light2 = (xa, ya, ra, sa, xb, yb, rb, sb) => {      // two lights at once: each pixel's sum read and written once, the first light added before the second as before
      const top = b.top || 0, y0 = Math.max(top, Math.floor(Math.min(ya - ra, yb - rb))), y1 = Math.min(H - 1, Math.ceil(Math.max(ya + ra, yb + rb))), x0 = Math.max(0, Math.floor(Math.min(xa - ra, xb - rb))), x1 = Math.min(W - 1, Math.ceil(Math.max(xa + ra, xb + rb)));
      const r2a = ra * ra, ia = 1024 / r2a, r2b = rb * rb, ib = 1024 / r2b, L = b.L, DA = b.dxa || (b.dxa = new Float64Array(W)), DB = b.dxb || (b.dxb = new Float64Array(W));
      for (let px = x0; px <= x1; px++) { DA[px] = (px - xa) * (px - xa); DB[px] = (px - xb) * (px - xb); }
      for (let py = y0; py <= y1; py++) { const ya2 = (py - ya) * (py - ya), yb2 = (py - yb) * (py - yb), inA = ya2 < r2a, inB = yb2 < r2b; if (!inA && !inB) continue; const o = py * W;
        for (let px = x0; px <= x1; px++) { const da = DA[px] + ya2, db = DB[px] + yb2; if (da >= r2a && db >= r2b) continue; let v = L[o + px];
          if (da < r2a) v = Math.fround(v + sa * FALLSQ[(da * ia) | 0]); if (db < r2b) v = Math.fround(v + sb * FALLSQ[(db * ib) | 0]); L[o + px] = v; } } };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(b.top || 0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      const r2 = r * r, inv = 1024 / r2; for (let py = y0; py <= y1; py++) { const dy2 = (py - y) * (py - y); if (dy2 >= r2) continue; const o = py * W; for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + dy2; if (d2 < r2) b.L[o + px] += s * FALLSQ[(d2 * inv) | 0]; } }      // the falloff by squared distance: no root per pixel
    };
    return b;
  }
  // 4-tone ball shading, light from the upper right (the moon)
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }
  function blit(dst, tile, off, y0) {
    const W = dst.W, tw = tile.W;
    for (let y = 0; y < tile.H; y++) {
      const dy = y + y0; if (dy < 0 || dy >= dst.H) continue;
      for (let x = 0; x < W; x++) { const sx = ((x + off) % tw + tw) % tw, si = y * tw + sx; if (tile.R[si] < 0) continue; const di = dy * W + x; dst.R[di] = tile.R[si]; dst.S[di] = tile.S[si]; dst.EM[di] = tile.EM[si]; dst.ID[di] = 0; }
    }
  }

  function lantern(b, x, y, id, power = 1) {
    b.line(x, y - 5, x, y, 'ink', 1, 1, id);
    b.rect(x - 6, y, 13, 3, 'ink', (px) => (px > x ? 3 : 2), id);
    b.rect(x - 5, y + 3, 11, 12, 'fire', (px, py) => (Math.abs(px - x) < 2 && py > y + 6 ? 5 : px < x - 2 ? 3 : 4), id, 1);
    b.rect(x - 5, y + 3, 1, 12, 'ink', 2, id); b.rect(x + 5, y + 3, 1, 12, 'ink', 3, id); b.rect(x - 1, y + 3, 1, 12, 'ink', 2, id);
    b.rect(x - 6, y + 15, 13, 3, 'ink', 2, id);
    b.light(x, y + 9, 56 + power * 16, 2.3 + power * 0.5);
  }
  // a little light spirit: a squashy glowing body, big eyes, rosy cheeks, a wisp of a tail
  function spirit(b, x, y, rad, ramp, mood, id, t, seed) {
    const sq = 1 + Math.sin(t * 5 + seed) * 0.05, rx = rad * sq, ry = rad * (2 - sq) * 0.9;
    for (let k = 0; k < 6; k++) { const a = Math.PI * 0.9 + Math.sin(t * 4 + seed + k) * 0.15; b.put(x + Math.cos(a) * (rx + k * 1.6), y + ry * 0.5 + Math.sin(a) * 2 + k * 0.6, ramp, 4 - Math.floor(k / 2), 0, 1); }
    b.ell(x, y, rx, ry, ramp, (px, py, nx, ny) => { const l = nx * 0.35 - ny * 0.8; return l > 0.6 ? 5 : l > 0.05 ? 4 : l > -0.5 ? 3 : 2; }, id, 1);
    b.outline(id, false);
    const ex = Math.round(rad * 0.36), ey = Math.round(y - ry * 0.05), mx = Math.round(x);
    if (mood === 'scared') {
      [-1, 1].forEach((s) => { b.rect(mx + s * ex - 2, ey - 3, 4, 5, 'white', 5, 0, 1); b.rect(mx + s * ex - 1, ey - 1, 2, 2, 'ink', 0, 0, 1); });
      b.rect(mx - 1, ey + 4, 3, 3, 'ink', 1, 0, 1);
      b.put(mx + ex + 4, ey - 5, 'sp1', 5, 0, 1); b.put(mx + ex + 4, ey - 4, 'sp1', 4, 0, 1);
    } else if (mood === 'happy') {
      [-1, 1].forEach((s) => { b.put(mx + s * ex - 2, ey, 'ink', 1, 0, 1); b.put(mx + s * ex - 1, ey - 1, 'ink', 1, 0, 1); b.put(mx + s * ex, ey - 1, 'ink', 1, 0, 1); b.put(mx + s * ex + 1, ey, 'ink', 1, 0, 1); });
      b.put(mx - 1, ey + 3, 'ink', 1, 0, 1); b.put(mx, ey + 4, 'ink', 1, 0, 1); b.put(mx + 1, ey + 3, 'ink', 1, 0, 1);
    } else {
      const big = mood === 'curious' ? 1 : 0, blink = Math.sin(t * 0.9 + seed * 3) > 0.985;
      [-1, 1].forEach((s) => { if (blink) b.rect(mx + s * ex - 2, ey, 4, 1, 'ink', 1, 0, 1); else { b.rect(mx + s * ex - 1 - big, ey - 2 - big, 3 + big, 4 + big, 'ink', 0, 0, 1); b.put(mx + s * ex, ey - 2 - big, 'white', 5, 0, 1); } });
      if (mood === 'curious') b.rect(mx - 1, ey + 4, 2, 2, 'ink', 1, 0, 1);
    }
    b.put(mx - ex - 3, ey + 3, 'red', 4, 0, 1); b.put(mx + ex + 3, ey + 3, 'red', 4, 0, 1);
    b.light(x, y, rad * 3, 1.4);
  }

  // ---------- the 5x7 font, with an outline and a drop shadow ----------
  const F5 = { '+': '00000001000010011111001000010000000', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', '!': '00100001000010000100001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', "'": '00100001000100000000000000000000000', '-': '00000000000000011111000000000000000', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000', '?': '01110100010000100010001000000000100', ' ': '00000000000000000000000000000000000' };
  function text(ctx, str, x, y, k, col, outline = '#04030a', align = 'center') {
    str = String(str).toUpperCase(); const w = str.length * 6 * k - k; if (align === 'center') x -= w / 2; if (align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
    const cells = [];
    [...str].forEach((ch, n) => { const g = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r * 5 + q] === '1') cells.push([x + (n * 6 + q) * k, y + r * k]); });
    if (outline) { ctx.fillStyle = outline; cells.forEach(([cx, cy]) => ctx.fillRect(cx - 1, cy - 1, k + 2, k + 2)); cells.forEach(([cx, cy]) => ctx.fillRect(cx + 1, cy + 1, k + 1, k + 1)); }
    ctx.fillStyle = col; cells.forEach(([cx, cy]) => ctx.fillRect(cx, cy, k, k));
  }
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(4, 3, 10, 0.82)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#6e360a'; ctx.fillRect(x + 8, y, w - 16, 1); ctx.fillRect(x + 8, y + h - 1, w - 16, 1);
  }

  // ---------- Floor Thirteen ----------
  // The hotel is one world, 360 wide, drawn in whole at several scales (1x to 2x); the screen is a window on the scale of the moment.
  // The start screen shows the whole hotel at 1x; when the night starts the window steps up through the scales onto the cage and then
  // follows it; when the night ends it steps back out. Every step is a real drawing at that size, never stretched pixels.
  const TAU = Math.PI * 2, W = 360;
  const NF = 12, FH = 40, Y0 = 580, fy = (f) => Y0 - f * FH;      // the same floors as game.js
  const BY = 72;                                                   // the call board, fixed along the top of the screen
  const WY0 = -100, WY1 = 740;                                     // the world's rows: sky over the roof line (72), street under the lobby (640)
  const CX0 = 18, LX0 = 111, GX = 154, SX0 = 160, SX1 = 232, IX0 = 238, WX0 = 316, WX1 = 352;      // corridor rooms, the landings (open to the stairwell, a door into each corridor), landing gate, shaft, indicator wall, windows
  const CARW = 44, CARX = 166, CABX = 174, LAMPX = 188, GUESTX = 143, DX = 135;          // the cage and where people stand; DX: the landing door's frame, beside the guest's place
  const SCALES = [1, 1.21, 1.46, 1.77, 2.14, 2.6, 3.14, 3.8, 4.6], ZT = 1.1, CAMX2 = 171.4, CAMY1 = 322;         // the hotel's drawings, each about a fifth larger than the last (11 Dec: "still not smooth very glitchy"); the zoom runs through every scale in between, a new one every frame, eased over ZT seconds; where the close-up looks; where the whole view looks
  const FARS = [1, 2.14, 4.6], KP = 6.9, PXC = 158, PXS = 179, PL = [[KP, 'P'], [6.1, 'P2'], [5.35, 'P1']];      // the far side is drawn at three scales and resampled to the exact one; the punch-in's own drawings of the hotel, 1.5 times closer and two in between, kept to what the close look can show
  const BQ = [];      // what is made after the first frame, a slice at a time: the hotel at every scale and the far side (the zoom in waits for these), then the punch-in's
  [8, 4, 2, 6, 1, 3, 5, 7].forEach((i) => BQ.push(['w', SCALES[i], SCALES[i]])); [4.6, 2.14].forEach((k) => BQ.push(['f', k])); PL.forEach(([k, key]) => BQ.push(['w', key, k, PXC, PXS]));
  const NEED = BQ.findIndex((q) => q[0] === 'w' && typeof q[1] === 'string');      // the zoom in waits until the queue has got this far
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.55;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = PACK(R, G, B);
  }));
  // the warm light of the bulb, a lit door or the chandelier: every colour again, turned towards gold (warm light against the cool night)
  const COLW32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16); COLW32[i * 6 + s] = PACK(Math.min(255, Math.round(r * 1.02 + 4)), Math.round(g * 0.88), Math.round(bl * 0.66)); }));
  // the far side of the atrium through the night air: the cold colour, half lost in a blue haze (atmospheric depth: less contrast, cooler)
  const COLH32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.55, R0 = r * (1 - m) + l * 0.46 * m, G0 = g * (1 - m) + l * 0.62 * m, B0 = bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m, q = 0.42; COLH32[i * 6 + s] = PACK(Math.round(R0 * (1 - q) + 72 * q), Math.round(G0 * (1 - q) + 88 * q), Math.round(B0 * (1 - q) + 134 * q)); }));
  // the same dark when it stands at your gate: drained and red
  const COLR32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.8;
    const R = Math.round(r * (1 - m) + Math.min(255, l * 0.95 + 4) * m), G = Math.round(g * (1 - m) + l * 0.2 * m), B = Math.round(bl * (1 - m) + l * 0.3 * m);
    COLR32[i * 6 + s] = PACK(R, G, B);
  }));
  // the night turns: twenty-four small steps from the moonlit hour to first light. Each step has its own sky in the great windows (violet over rose over gold by the end),
  // its own haze on the far side of the atrium, and its own colour for what stands unlit (blue at night, rose-grey towards dawn). Step 0 is the night as it was.
  const NPH = 24, HEX = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const KEYT = [0, 0.3, 0.55, 0.8, 1], keyAt = (arr, k) => { let j = 0; while (j < KEYT.length - 2 && k > KEYT[j + 1]) j++; const u = clamp((k - KEYT[j]) / (KEYT[j + 1] - KEYT[j]), 0, 1), a = arr[j], b = arr[j + 1]; return a.map((v, q) => (Array.isArray(v) ? v.map((w, c) => w + (b[q][c] - w) * u) : v + (b[q] - v) * u)); };
  const SKYK = [RAMP.moonsky, ['#1c1f52', '#2a2a6a', '#3a3a84', '#544e98', '#7a68ac', '#a898c8'], ['#241c50', '#36286c', '#4e3688', '#784a98', '#b0649c', '#d69ab4'], ['#2e2050', '#4a2c68', '#74407c', '#b05a84', '#e08478', '#f4b48c'], ['#3a2a58', '#643a70', '#a05280', '#de7676', '#f6a868', '#ffd88c']].map((r) => r.map(HEX));
  const CITYK = [RAMP.hill, ['#0c0c20', '#14162c', '#1c2038', '#262a46', '#323656', '#424666'], ['#100c22', '#1a1630', '#241e3e', '#30284c', '#3e345c', '#50446e'], ['#160e24', '#221834', '#302244', '#402e54', '#523c64', '#685076'], ['#1c1026', '#2c1c38', '#3e2a4a', '#52385c', '#68486c', '#825e7e']].map((r) => r.map(HEX));
  const HAZEK = [[72, 88, 134, 0.42], [84, 84, 140, 0.42], [112, 86, 138, 0.44], [158, 102, 128, 0.46], [206, 140, 120, 0.5]], COLDK = [[0.46, 0.62, 0.98, 8], [0.5, 0.6, 0.98, 8], [0.6, 0.58, 0.94, 8], [0.74, 0.58, 0.84, 8], [0.9, 0.64, 0.76, 10]];
  const SKYP = [], COLDP = [], COLHP = [];
  for (let p = 0; p < NPH; p++) { const k = p / (NPH - 1), sky = keyAt(SKYK, k), city = keyAt(CITYK, k), hz = keyAt(HAZEK, k), cd = keyAt(COLDK, k);
    const E = new Uint32Array(COL32); for (let q = 0; q < 6; q++) { E[RI.moonsky * 6 + q] = PACK(Math.round(sky[q][0]), Math.round(sky[q][1]), Math.round(sky[q][2])); E[RI.hill * 6 + q] = PACK(Math.round(city[q][0]), Math.round(city[q][1]), Math.round(city[q][2])); } SKYP.push(E);
    const D = new Uint32Array(NAMES.length * 6), Hh = new Uint32Array(NAMES.length * 6);
    NAMES.forEach((nm, i) => RAMP[nm].forEach((h, q) => { const c = HEX(h), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], m = 0.55, R0 = c[0] * (1 - m) + l * cd[0] * m, G0 = c[1] * (1 - m) + l * cd[1] * m, B0 = c[2] * (1 - m) + Math.min(255, l * cd[2] + cd[3]) * m, hq = hz[3];
      D[i * 6 + q] = PACK(Math.round(R0), Math.round(G0), Math.round(B0)); Hh[i * 6 + q] = PACK(Math.round(R0 * (1 - hq) + hz[0] * hq), Math.round(G0 * (1 - hq) + hz[1] * hq), Math.round(B0 * (1 - hq) + hz[2] * hq)); }));
    COLDP.push(D); COLHP.push(Hh); }
  // the cage's lamplight where it falls on the far side: the warm colour, a little lost in the air
  const COLHW32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((nm, i) => RAMP[nm].forEach((h, q) => { const c = HEX(h), qq = 0.3; COLHW32[i * 6 + q] = PACK(Math.round(Math.min(255, c[0] * 1.02 + 4) * (1 - qq) + 176 * qq), Math.round(c[1] * 0.88 * (1 - qq) + 128 * qq), Math.round(c[2] * 0.66 * (1 - qq) + 96 * qq)); }));
  let cache = null;
  const DIG = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], L: ['100', '100', '100', '100', '111'] };
  // digits in the picture itself (so they take the light): 3 x 5 glyphs, k pixels a cell, centred on x
  function digits(b, str, x, y, k, ramp, sh, em) { const n = str.length, w = n * 4 * k - k; let px = x - w / 2; [...str].forEach((ch) => { const g = DIG[ch]; if (g) g.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') b.rect(Math.round(px + i * k), Math.round(y + j * k), Math.max(1, Math.round(px + (i + 1) * k) - Math.round(px + i * k)), Math.max(1, Math.round(y + (j + 1) * k) - Math.round(y + j * k)), ramp, sh, 0, em); }); px += 4 * k; }); }
  function ring(b, x, y, r, ramp, sh) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  // a soft shadow on the floor under whatever stands there: one shade darker, never on other things standing
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px, d2 = nx * nx + ny * ny; if (d2 <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] = Math.max(0, b.S[i] - (d2 < 0.45 ? 2 : 1)); } } }      // two steps darker under the feet, one at the rim: a shadow you can miss only if it is not there
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1), W = b.W, H = b.H, ri = typeof ramp === 'number' ? ramp : RI[ramp], iv = id || 0, R = b.R, S = b.S, E = b.EM, D = b.ID, ya = b.top || 0, yb = b.clip ? Math.min(H, b.clip) : H;      // written straight into the arrays, the same pixels as a put for each
    let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      if (px < 0 || px >= W || py < ya || py >= yb) continue; const k = py * W + px; R[k] = ri; S[k] = clamp(base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), 0, 5); E[k] = 0; D[k] = iv; if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py;
    }
    if (iv && qx1 >= 0) { const bb = b.box[iv] || (b.box[iv] = [qx0, qy0, qx1, qy1]); if (qx0 < bb[0]) bb[0] = qx0; if (qy0 < bb[1]) bb[1] = qy0; if (qx1 > bb[2]) bb[2] = qx1; if (qy1 > bb[3]) bb[3] = qy1; }
  }
  // a drawing kit for one scale: world units in, pixels out. (x, y) is the pixel of world (0, 0); K pixels to a world unit
  function kit(b, ox, oy, K, KY = K) {      // KY: the scale for y, when a figure is drawn taller or shorter than its fellows
    const X = (x) => ox + x * K, Y = (y) => oy + y * KY, rx = (v) => Math.round(v);
    const rect = (x, y, w, h, ramp, sh, id, em) => { const x0 = rx(X(x)), y0 = rx(Y(y)); b.rect(x0, y0, Math.max(1, rx(X(x + w)) - x0), Math.max(1, rx(Y(y + h)) - y0), ramp, sh, id, em); };
    return {
      K, X, Y, rect,
      ell: (x, y, erx, ery, ramp, sh, id, em) => b.ell(X(x), Y(y), erx * K, ery * KY, ramp, sh, id, em),
      line: (x0, y0, x1, y1, ramp, sh, t, id, em) => b.line(X(x0), Y(y0), X(x1), Y(y1), ramp, sh, Math.max(1, t * K), id, em),
      tube: (x0, y0, x1, y1, w0, w1, ramp, base, id) => tube(b, X(x0), Y(y0), X(x1), Y(y1), w0 * K, w1 * K, ramp, base, id),
      poly: (pts, ramp, sh, id, em) => b.poly(pts.map(([x, y]) => [X(x), Y(y)]), ramp, sh, id, em),
      light: (x, y, r, s) => b.light(X(x), Y(y), r * K, s), light2: (x1, y1, r1, s1, x2, y2, r2, s2) => b.light2(X(x1), Y(y1), r1 * K, s1, X(x2), Y(y2), r2 * K, s2),
      digits: (str, x, y, k, ramp, sh, em) => digits(b, str, X(x), Y(y), k * K, ramp, sh, em),
      ring: (x, y, r, ramp, sh) => ring(b, X(x), Y(y), r * K, ramp, sh),
      shadow: (x, y, srx, sry) => shadow(b, X(x), Y(y), srx * K, sry * KY),
      // edge tests for shade functions, which see pixels: is this pixel within the first (or last) world unit of the rect's rows or columns?
      top: (py, y) => py < rx(Y(y + 1)), bot: (py, y, h) => py >= rx(Y(y + h - 1)), left: (px, x) => px < rx(X(x + 1)), right: (px, x, w) => px >= rx(X(x + w - 1)),
      wx: (px) => (px - ox) / K, wy: (py) => (py - oy) / KY,      // world coordinates of a pixel
    };
  }

  // ---------- people, a hotel's worth: small figures, feet at (x, y) in pixels, about 26 world units tall ----------
  const HS = 1.45;      // heads larger than life, so faces read on a phone (research, 8 Dec 2026: viewers read faces first)
  const CAST = [
    { coat: ['ink', 2], legs: ['ink', 1], skin: 'skin', hair: ['wood', 1], iris: 'wood', hat: 'bowler', bw: 1, bh: 1, hc: ['ink', 2], bag: 'case', vee: 1, acc: 'wine' },
    { coat: ['sp4', 1], long: 1, skin: 'skin', hair: ['straw', 3], iris: 'sp1', hat: 'cloche', bw: 0.9, bh: 0.95, hc: ['sp4', 0], bag: 'purse', acc: 'red' },
    { coat: ['dust', 2], legs: ['dust', 1], skin: 'skinB', hair: ['ink', 1], iris: 'wood', hat: 'cap', bw: 0.88, bh: 1.06, hc: ['dust', 1], bag: null, scarf: 1, acc: 'sp1' },
    { coat: ['ink', 1], legs: ['ink', 0], skin: 'skin', hair: ['white', 3], iris: 'rock', hat: 'top', bw: 1.06, bh: 0.93, hc: ['ink', 1], bag: 'cane', vee: 1, acc: 'red', tache: 1 },
    { coat: ['wine', 2], long: 1, skin: 'skin', hair: ['wood', 2], iris: 'velvet', hat: 'none', bw: 1.1, bh: 0.9, bag: 'basket', apron: 1 },
    { coat: ['rope', 2], legs: ['dirt', 1], skin: 'skin', hair: ['wood', 1], iris: 'wood', hat: 'fedora', bw: 1.2, bh: 1.05, hc: ['dirt', 3], bag: 'case', scarf: 1, acc: 'gold' },
    { coat: ['sp2', 1], long: 1, skin: 'skinB', hair: ['ink', 0], iris: 'wood', hat: 'none', bw: 0.92, bh: 1.05, bag: 'purse' },
    { coat: ['velvet', 2], legs: ['ink', 1], skin: 'skin', hair: ['straw', 2], iris: 'sp1', hat: 'bowler', bw: 1.14, bh: 0.92, hc: ['velvet', 1], bag: null, vee: 1, acc: 'gold' },
  ];
  // the head, close (look 9): a skull narrowing to the chin, lit from the side its light is on (side), the brim's shadow across the brow; hair with a lit band; ears;
  // eyes with whites, irises and a catchlight; brows, a nose and a mouth that show what they feel (expr: calm, hope, smile, fear, worry); the thing: hollow black eyes, a smile from ear to ear
  function head(b, hk, hy, id, E) {
    const L = E.side || 1, off = !!E.off, cx = 0.4, rx = off ? 3.25 : 2.9, ry = off ? 4.0 : 3.3, sk = E.sk, hr = E.hair[0], hs = E.hair[1], expr = E.expr || 'calm';
    const blob = (x0, y0, rx0, ry0, inside, shade, ramp) => {      // a shape given by a test on its own normalised coordinates, written straight into the arrays
      const W0 = b.W, H0 = b.H, X0 = Math.max(0, Math.floor(hk.X(x0 - rx0))), X1 = Math.min(W0, Math.ceil(hk.X(x0 + rx0))), Y0 = Math.max(b.top || 0, Math.floor(hk.Y(y0 - ry0))), Y1 = Math.min(H0, b.clip || H0, Math.ceil(hk.Y(y0 + ry0))), ri = RI[ramp], R0 = b.R, S0 = b.S, E0 = b.EM, D0 = b.ID, dnx = 1 / (hk.K * rx0);
      let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
      for (let py = Y0; py < Y1; py++) { const ny = (hk.wy(py + 0.5) - y0) / ry0; let nx = (hk.wx(X0 + 0.5) - x0) / rx0; for (let px = X0, i = py * W0 + X0; px < X1; px++, i++, nx += dnx) { if (!inside(nx, ny)) continue; R0[i] = ri; S0[i] = clamp(shade(nx, ny), 0, 5); E0[i] = 0; D0[i] = id; if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py; } }
      if (id && bx1 >= 0) { const bb = b.box[id] || (b.box[id] = [bx0, by0, bx1, by1]); if (bx0 < bb[0]) bb[0] = bx0; if (by0 < bb[1]) bb[1] = by0; if (bx1 > bb[2]) bb[2] = bx1; if (by1 > bb[3]) bb[3] = by1; } };
    const skull = (nx, ny) => { const w = ny > 0.25 ? 1 - (ny - 0.25) * (off ? 0.3 : 0.55) : 1; return (nx / w) * (nx / w) + ny * ny <= 1; };
    [-1, 1].forEach((sd) => hk.ell(cx + sd * (rx - 0.1), hy + 0.35, 0.62, 0.95, sk, (px, py, nx, ny) => (sd === L ? (nx * sd < 0 ? 2 : 3) : 1), id));      // ears, behind the skull's edge
    blob(cx, hy, rx, ry, skull, (nx, ny) => { const d = nx * L * 0.75 - ny * 0.45, yy = hy + ny * ry; let sh = off ? (d > 0.3 ? 5 : d > -0.4 ? 4 : 3) : d > 0.55 ? 5 : d > -0.1 ? 4 : d > -0.55 ? 3 : 2;      // faces are the lightest thing on a figure, so they read on a phone      // the thing's face is bone-pale, so it reads in the dark
      if (!off && d > 0.3 && ny > -0.78 && ny < -0.32 && nx * L > 0.05 && nx * L < 0.55) sh = 5;      // a highlight high on the forehead
      if (E.brim !== undefined && yy < E.brim + 0.9) sh = Math.max(1, sh - 1);      // the brim's shadow across the brow
      if (ny > 0.8) sh = Math.max(1, sh - 1);      // under the chin
      return sh; }, sk);
    if (E.style && E.style !== 'none') {      // hair: over the top, down at the temples; a bob also frames the face
      const bob = E.style === 'bob', hl = (nx) => hy - (bob ? 0.95 : 1.25) + nx * nx * 1.9;
      blob(cx, hy, rx + 0.45, ry + 0.25, (nx, ny) => { const yy = hy + ny * (ry + 0.25); if (nx * nx + ny * ny <= 1 && yy < hl(nx)) return true; return bob && Math.abs(nx) > 0.7 && Math.abs(nx) < 1.0 && ny > -0.62 && ny < 0.74; },
        (nx, ny) => { const d = nx * L * 0.6 - ny * 0.55; return clamp(hs + (d > 0.62 ? 2 : d > 0.12 ? 1 : 0) - (Math.abs(nx) > 0.8 && ny > 0 ? 1 : 0), 0, 5); }, hr); }
    const ey = hy + 0.1, lk = E.look || 0;
    if (!E.det) { if (!E.blink) { hk.rect(cx - 1.75 + lk * 0.3, ey - 0.4, 0.8, 0.9, 'ink', 0, id); hk.rect(cx + 0.95 + lk * 0.3, ey - 0.4, 0.8, 0.9, 'ink', 0, id); } return; }
    if (off) {      // the thing: it turns its face to the lift; eyes black from lid to lid, a smile too wide, hollow cheeks; never a blink
      const fx = cx + lk * 0.55;
      [-1, 1].forEach((sd) => { const ex = fx + sd * 1.45; hk.ell(ex, ey - 0.1, 1.2, 1.0, sk, 1, id); hk.ell(ex, ey, 0.98, 0.74, 'ink', 0, id); hk.rect(fx + sd * 2.0 - 0.45, hy + 0.95, 0.9, 1.0, sk, 2, id); });
      for (let k = -8; k <= 8; k++) { const u = k / 8, xx = fx + u * 2.8, yy = hy + 2.3 - u * u * 0.7; hk.rect(xx - 0.2, yy, 0.42, 0.3, 'ink', 1, id); }
      hk.rect(fx - 1.7, hy + 2.75, 3.4, 0.26, sk, 1, id);
      return; }
    const wide = expr === 'fear', happy = expr === 'smile' || expr === 'hope', fc = cx + lk * 0.3;      // fc: the face turned a little towards where they look (the lift, the gate); a face that looks at you is turned to you
    [-1, 1].forEach((sd) => { const ex = fc + sd * 1.32, ix = ex + lk * 0.3 + (wide ? 0 : 0.05 * L), sry = wide ? 0.9 : expr === 'smile' ? 0.52 : 0.74;
      const by = ey - 1.38 - (wide ? 0.3 : 0) - (expr === 'hope' ? 0.15 : 0), lift = expr === 'worry' || wide ? 0.5 : 0;
      hk.line(fc + sd * 0.6, by - lift, fc + sd * 2.0, by + 0.12, hr, Math.max(0, hs - 1), 0.36, id);      // the brow: its inner end up when they fear or worry
      if (E.blink) { hk.line(ex - 0.85, ey + 0.12, ex + 0.85, ey + 0.12, 'ink', 1, 0.34, id); return; }
      hk.ell(ex, ey, 0.88, sry, 'white', (px, py, nx, ny) => (ny < -0.35 ? 3 : 4), id);      // the white, shaded under the lid
      hk.ell(ix, ey + 0.06, wide ? 0.38 : 0.5, Math.min(sry, 0.62), E.iris || 'wood', (px, py, nx, ny) => (ny < -0.25 ? 2 : 3), id);      // the iris
      hk.ell(ix, ey + 0.08, wide ? 0.2 : 0.25, wide ? 0.22 : 0.3, 'ink', 0, id);      // the pupil
      hk.rect(ix - 0.34, ey - 0.3, 0.26, 0.26, 'white', 5, id);      // the catchlight
      hk.line(ex - 0.92, ey - sry + 0.06, ex + 0.92, ey - sry + 0.02, 'ink', 1, 0.24, id); hk.line(ex + sd * 0.8, ey - sry * 0.55, ex + sd * 1.12, ey - sry - 0.08, 'ink', 1, 0.22, id);      // the upper lid and its lashes
      if (expr === 'smile') hk.line(ex - 0.8, ey + sry + 0.05, ex + 0.8, ey + sry + 0.05, sk, 4, 0.3, id); });      // smiling eyes: the cheek pushes up
    hk.rect(fc - L * 0.45 - 0.22, hy + 0.55, 0.45, 1.0, sk, 1, id); hk.rect(fc + L * 0.12 - 0.2, hy + 1.28, 0.42, 0.3, sk, 5, id);      // the nose: its shadow away from the light, its tip in it
    [-1, 1].forEach((sd) => hk.ell(fc + sd * 1.95, hy + 1.25, 0.62, 0.34, 'blush', sd === L ? 4 : 3, id));      // cheeks
    if (E.tache) [-1, 1].forEach((sd) => { hk.ell(fc + sd * 0.6, hy + 1.55, 0.66, 0.3, hr, hs, id); hk.ell(fc + sd * 1.22, hy + 1.38, 0.26, 0.26, hr, Math.min(5, hs + 1), id); });      // a waxed moustache
    const my = hy + (E.tache ? 2.12 : 1.95);
    if (wide) { hk.ell(fc, my + 0.15, 0.55, 0.62, 'ink', 1, id); hk.rect(fc - 0.42, my - 0.42, 0.84, 0.22, 'white', 4, id); }      // open in fear: a dark O, the top teeth
    else if (happy) { const w = expr === 'smile' ? 1.15 : 0.85, cv = expr === 'smile' ? 0.4 : 0.22; for (let k = -4; k <= 4; k++) { const u = k / 4; hk.rect(fc + u * w - 0.15, my + 0.12 - u * u * cv, 0.3, 0.24, 'wine', 2, id); } hk.rect(fc - 0.35, my + 0.4, 0.7, 0.2, 'blush', 4, id); }
    else if (expr === 'worry') { hk.line(fc - 0.62, my + 0.22, fc + 0.62, my - 0.02, 'wine', 2, 0.3, id); }
    else { hk.rect(fc - 0.68, my, 1.36, 0.3, 'wine', 2, id); hk.rect(fc - 0.42, my + 0.3, 0.84, 0.24, 'blush', 4, id); }
  }
  function mini(b, x, y, c, o) {
    // a figure as a silhouette: a dark mass with one lit edge, a face turned half to shadow, one accent of colour. (x, y) is the middle of the feet.
    const K = o.K, KX = K * (c.bw || 1), KY = K * (c.bh || 1), g = kit(b, x, y, KX, KY), id = o.id, big = K >= 1.75, det = K >= 2.7, side = o.side || 1, off = o.off ? 1 : 0, reach = o.reach || 0, lean = o.lean || 0, gh = kit(b, x + lean * KX, y, KX, KY);      // det: drawn close enough for a face and hands; side: which side its light is on; off: the one that is not a guest, a little wrong in every measure; lean: the body leans this far (in units, at the head), the feet stay
    const f = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [2, 0, -2, 0][f], lift = f === 1 || f === 3 ? 1 : 0, br = o.breath ? 0.6 : 0;
    const cr = c.coat[0], cl = Math.max(0, c.coat[1] - 1), sk = c.skin, top = -20 - lift - br - off * 5, hem = -8 - lift - off * 3, hy = top - 4.2 - off * 0.8;      // hy: the middle of the head
    const R = (x0, y0, w, h, ramp, sh) => g.rect(x0, y0, w, h, ramp, sh, id);
    const rows = (y0, y1, fn) => { for (let py = Math.round(y + y0 * KY); py < Math.round(y + y1 * KY); py++) fn(py, (py + 0.5 - y) / KY); };
    const span = (py, x0, x1, fn) => { for (let px = Math.round(x + x0 * KX); px < Math.round(x + x1 * KX); px++) fn(px, (px + 0.5 - x) / KX); };
    const lg = c.legs ? c.legs[0] : cr, ll = c.legs ? Math.max(0, c.legs[1] - 1) : cl;
    // look 9: the body drawn as cloth over a body: every round part lit from the side its light is on and from above (lit edge, light, middle, shadow), folds where cloth folds, a walk that swings the arms
    const lit = (q) => (q > 0.72 ? 2 : q > 0.28 ? 1 : q < -0.55 ? -1 : 0), lxw = (yy) => lean * (hem - yy) / (hem - top);
    const RA = b.R, SA = b.S, EA = b.EM, DA = b.ID, BW0 = b.W, Y0c = b.top || 0, Y1c = Math.min(b.H, b.clip || b.H); let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;      // straight into the arrays (the figure's box is kept as it goes)
    const P = (px, py, ri, sh) => { if (px < 0 || px >= BW0 || py < Y0c || py >= Y1c) return; const i = py * BW0 + px; RA[i] = ri; SA[i] = sh < 0 ? 0 : sh > 5 ? 5 : sh; EA[i] = 0; DA[i] = id; if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py; };
    const commitBox = () => { if (qx1 < 0 || !id) return; const bb = b.box[id] || (b.box[id] = [qx0, qy0, qx1, qy1]); if (qx0 < bb[0]) bb[0] = qx0; if (qy0 < bb[1]) bb[1] = qy0; if (qx1 > bb[2]) bb[2] = qx1; if (qy1 > bb[3]) bb[3] = qy1; };
    const limb = (x0, y0, x1, y1, w0, w1, ramp, base) => { const X0 = x + x0 * KX, Y0 = y + y0 * KY, X1 = x + x1 * KX, Y1 = y + y1 * KY, dx = X1 - X0, dy = Y1 - Y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1) * KX, ri = RI[ramp];
      for (let py = Math.floor(Math.min(Y0, Y1) - m); py <= Math.ceil(Math.max(Y0, Y1) + m); py++) { const ry = py + 0.5 - Y0; for (let px = Math.floor(Math.min(X0, X1) - m); px <= Math.ceil(Math.max(X0, X1) + m); px++) {
        const rx = px + 0.5 - X0, q0 = (rx * dx + ry * dy) / l2, qq = q0 < 0 ? 0 : q0 > 1 ? 1 : q0, ex = rx - dx * qq, ey = ry - dy * qq, hh = (w0 + (w1 - w0) * qq) * KX; if (ex * ex + ey * ey > hh * hh) continue;
        const sv = (ex * side * 0.85 - ey * 0.45) / hh; P(px, py, ri, base + (sv > 0.55 ? 2 : sv > -0.2 ? 1 : 0)); } } };
    if (!c.long) for (let s2 = 0; s2 < 2; s2++) { const sd = s2 ? 1 : -1, hx = sd * 1.75, fx = hx + (s2 ? sw : -sw), ky = (hem - 2.2) / 2, kx = (hx + fx) / 2 + (f >= 0 ? side * 0.3 : 0), base = sd === side ? ll + 1 : ll;      // trousers: thigh and shin, a crease in the light; shoes with a toe, a sole and a shine
      limb(hx, hem - 0.4, kx, ky, det ? 1.8 : 1.6, 1.55, lg, base); limb(kx, ky, fx, -2.1, 1.55, det ? 1.3 : 1.35, lg, base);
      if (det) g.line(kx + side * 0.55, ky - 1.2, fx + side * 0.5, -2.6, lg, Math.min(5, ll + 2), 0.28, id);
      const tx = fx + side * 0.55; g.ell(tx, -1.05, det ? 2.15 : 1.9, 1.1, 'ink', (px, py, nx, ny) => (ny > 0.5 ? 0 : ny < -0.2 && nx * side > 0.05 ? 3 : 1), id); if (det) R(tx + side * 0.75 - 0.3, -1.85, 0.6, 0.38, 'ink', 5); }
    else { const wT = top + 8.2, wB = -3.1 - lift * 0.3;
      for (let s2 = 0; s2 < 2; s2++) { const sd = s2 ? 1 : -1, fx = sd * 1.25 + (s2 ? sw : -sw) * 0.55, st = sk === 'skinB' ? 'skinB' : 'ink'; limb(sd * 1.25, wB - 0.5, fx, -1.9, 0.78, 0.62, st, st === 'ink' ? 1 : 2);
        const tx = fx + side * 0.4; g.ell(tx, -0.95, 1.55, 0.92, c.acc || 'wine', (px, py, nx, ny) => (ny > 0.5 ? 0 : ny < -0.2 && nx * side > 0.05 ? 4 : 2), id); R(tx - side * 1.05 - 0.25, -1.25, 0.5, 1.25, c.acc || 'wine', 1); }      // stockings, shoes with a heel
      rows(wT, wB, (py, wy) => { const r = (wy - wT) / (wB - wT), w = 3.7 + r * 2.4 + (f >= 0 ? sw * 0.3 * r : 0), lx = lxw(wy) * (1 - r); span(py, -w + lx, w + lx, (px, wx) => { const uq = (wx - lx) / w; let sh2 = cl + lit(uq * side);      // the skirt: flaring, three folds that open towards the hem, a lit hem
        if (det && [-0.5, 0.06, 0.56].some((u0) => Math.abs(uq - u0 * (0.35 + 0.65 * r)) < 0.035 + 0.035 * r)) sh2 -= 1; if (r > 0.93) sh2 += 1; P(px, py, RI[cr], sh2); }); }); }
    const tEnd = c.long ? top + 8.2 : hem;      // the coat or the bodice: rounded shoulders, a chest, a waist, the coat flaring to its hem; lit edge, light, middle, shadow
    rows(top, tEnd, (py, wy) => { const r = wy - top, prof = r < 1.3 ? 2.6 + 2.0 * Math.sqrt(Math.max(0, r) / 1.3) : r < 7.5 ? 4.6 - 0.45 * Math.pow((r - 1.3) / 6.2, 1.5) : 4.15 + 0.6 * Math.min(1, (r - 7.5) / 4.5), w = (det ? prof : r < 1 ? 2.6 : r < 2.5 ? 3.8 : 4.6) + (f >= 0 && r > 7 ? sw * 0.25 : 0) + off * 0.25, lx = lxw(wy);
      const rc = RI[cr]; span(py, -w + lx, w + lx, (px, wx) => { const uq = (wx - lx) * side / w; let sh2 = cl + lit(uq); if (r < 0.9) sh2 += 1; if (r > tEnd - top - 0.6) sh2 -= 1; P(px, py, rc, sh2); }); });
    if (det) { [-1, 1].forEach((sd) => g.line(sd * 3.4 + lxw(top + 3), top + 3, sd * 1.8 + lxw(top + 7.2), top + 7.2, cr, Math.max(0, cl - (sd === side ? 0 : 1)), 0.3, id));      // folds from the armpits to the waist
      if (!c.long && !off) [-1, 1].forEach((sd) => { const py0 = top + 9.3, xa = sd * 1.3 + lxw(py0), xb = sd * 3.7 + lxw(py0); g.line(xa, py0, xb, py0, cr, Math.max(0, cl - 1), 0.3, id); g.line(xa, py0 - 0.32, xb, py0 - 0.32, cr, Math.min(5, cl + 1), 0.2, id); });      // pocket flaps
      if (c.long) { R(-3.95 + lxw(top + 7.5), top + 7.5, 7.9, 0.95, c.acc || 'wine', (px) => clamp(3 + lit((g.wx(px) - lxw(top + 7.5)) * side / 3.95), 0, 5)); R(-0.65 + lxw(top + 7.5), top + 7.4, 1.3, 1.15, 'gold', 4); R(-0.25 + lxw(top + 7.5), top + 7.7, 0.5, 0.55, 'gold', 2); } }      // a belt with a buckle
    if (c.vee) { if (det) { const lt = lean * 0.95; g.poly([[-2.4 + lt, top], [2.4 + lt, top], [0 + lt, top + 5.5]], 'white', 3, id); [-1, 1].forEach((sd) => g.poly([[sd * 0.15 + lt, top - 0.2], [sd * 1.5 + lt, top - 0.1], [sd * 0.5 + lt, top + 1.2]], 'white', sd === side ? 5 : 4, id));      // the shirt and its collar points
        g.poly([[-2.4 + lt, top], [-0.2 + lt, top + 5.5], [-1.4 + lt, top + 6.2], [-3.4 + lt, top + 1]], cr, Math.min(5, cl + (side < 0 ? 2 : 1)), id); g.poly([[2.4 + lt, top], [0.2 + lt, top + 5.5], [1.4 + lt, top + 6.2], [3.4 + lt, top + 1]], cr, Math.min(5, cl + (side > 0 ? 2 : 1)), id);      // the lapels, the one in the light lighter
        if (!off) { R(-0.55 + lt, top + 0.5, 1.1, 0.8, c.acc || 'wine', 4); R(-0.35 + lt, top + 1.2, 0.7, 4.0, c.acc || 'wine', 3); R(-0.15 + lt, top + 1.4, 0.3, 3.0, c.acc || 'wine', 4); R(2.2 + lean * 0.85, top + 3.4, 1.3, 0.7, 'white', 4); R(2.2 + lean * 0.85, top + 3.4, 0.5, 0.35, 'white', 5); }      // a tie with its knot; a pocket square
        g.line(lean * 0.6, top + 6.2, lean * 0.15, hem - 0.3, cr, Math.max(0, cl - 1), 0.28, id); g.line(lean * 0.6 + side * 0.32, top + 6.4, lean * 0.15 + side * 0.32, hem - 0.3, cr, Math.min(5, cl + 1), 0.2, id);      // the coat's front edge
        [top + 7.5, top + 10].forEach((yy) => { R(-0.4 + lean * 0.7, yy, 0.8, 0.8, 'ink', 3); R(-0.3 + lean * 0.7, yy, 0.3, 0.3, 'ink', 5); }); } else R(-1 + lean, top + 1, 2, 3.5, 'white', 2); }
    if (c.apron && det) { const aT = top + 8.6, aB = -3.8; rows(aT, aB, (py, wy) => { const r = (wy - aT) / (aB - aT), w = 2.3 + r * 0.9; span(py, -w, w, (px, wx) => b.put(px, py, 'cream', clamp(3 + lit(wx / w * side) - (Math.abs(wx - w * 0.3) < 0.12 ? 1 : 0) + (r > 0.9 ? 1 : 0), 0, 5), id)); }); R(-2.3, aT - 0.4, 4.6, 0.5, 'cream', 4); [-1, 1].forEach((sd) => g.line(sd * 2.3, aT - 0.2, sd * 3.6, aT - 0.9, 'cream', 3, 0.3, id)); }      // an apron, its strings round the back
    else if (c.apron) R(-3 + lean * 0.4, top + 6, 6, hem - top - 2, 'cream', 2);
    [[-1, 0], [1, 1]].forEach(([sd, li]) => { if (o.wave !== undefined && sd === -1 && det) { const ax0 = -4.4 + lean * 0.9, wv = Math.sin(o.wave), ex1 = ax0 - 2.1, ey1 = top - 0.8, hx = ax0 - 2 + wv * 1.7, hy2 = top - 7.2; limb(ax0, top + 1.6, ex1, ey1, 1.45, 1.25, cr, cl + (sd === side ? 1 : 0)); limb(ex1, ey1, hx, hy2 + 1.2, 1.25, 1.1, cr, cl + (sd === side ? 1 : 0)); R(hx - 1.1, hy2 + 0.7, 2.2, 0.7, cr, Math.min(5, cl + 2)); g.ell(hx, hy2 - 0.2, 1.2, 1.25, sk, sd === side ? 3 : 2, id); g.ell(hx + sd * 0.9, hy2 + 0.1, 0.4, 0.55, sk, 2, id); return; }      // hailing the lift
      const ax = sd * (det ? 4.35 : 5.2) + lean * 0.9, len = 9 + off * 6, swing = f >= 0 ? (sd > 0 ? -sw : sw) * 0.45 : 0, base = cl + (sd === side ? 1 : 0);
      if (det && reach < 0.3) { const elx = ax + sd * 0.6 + swing * 0.5, ely = top + 1.6 + len * 0.5, hx = ax + sd * 0.2 + swing, hyA = top + 1.6 + len;      // upper arm and forearm, a little bent; the coat's cuff, the shirt's cuff; a hand with a thumb and its fingers parted
        limb(ax, top + 1.5, elx, ely, 1.45, 1.25, cr, base); limb(elx, ely, hx, hyA - 0.5, 1.25, 1.05, cr, base); R(hx - 1.15, hyA - 1.15, 2.3, 0.65, cr, Math.min(5, base + 1)); if (!off) R(hx - 0.95, hyA - 0.55, 1.9, 0.35, 'white', 4);
        g.ell(hx, hyA + 0.55 + off * 0.6, 1.1, 1.15 + off * 0.8, sk, off ? (sd === side ? 4 : 3) : (sd === side ? 3 : 2), id);
        if (off) for (let k = -1; k <= 1; k++) g.line(hx + k * 0.55, hyA + 1.3, hx + k * 0.7, hyA + 3.3 - Math.abs(k) * 0.5, sk, 3, 0.36, id);
        else if (o.claw) for (let k = -1; k <= 1; k++) g.line(hx + k * 0.5, hyA + 1.1, hx + k * 0.62, hyA + 3.0 - Math.abs(k) * 0.45, sk, sd === side ? 3 : 2, 0.32, id);      // the 'hands' oddity: fingers a little too long, an ordinary hand otherwise
        else { g.ell(hx - sd * 0.85, hyA + 0.3, 0.42, 0.55, sk, sd === side ? 4 : 2, id); g.line(hx - 0.2, hyA + 1.05, hx - 0.2, hyA + 1.65, sk, 1, 0.2, id); g.line(hx + 0.35, hyA + 1.0, hx + 0.35, hyA + 1.6, sk, 1, 0.2, id); } }
      else { const ex = ax + sd * (0.3 + reach * 5) + (det ? sd * 0.3 : 0), ey = top + 2 + len * (1 - reach * 1.6); if (det) { limb(ax, top + 1.6, ex, ey, 1.4, 1.15, cr, base); R(ex - 1.1, ey - 0.6, 2.2, 0.7, cr, Math.min(5, base + 1)); g.ell(ex, ey + 0.9 + off * 0.6, 1.15, 1.1 + off * 0.8, sk, off ? (sd === side ? 4 : 3) : (sd === side ? 3 : 2), id); if (off) for (let k = -1; k <= 1; k++) g.line(ex + k * 0.55, ey + 1.6, ex + k * 0.7, ey + 3.6 - Math.abs(k) * 0.5, sk, 3, 0.36, id); }
        else { g.tube(ax, top + 2, ex, ey, 1.4, 1.2, cr, base, id); R(ex - 1, ey, 2, 1.8 + off + (o.claw ? 1.1 : 0), sk, off ? 5 : 2); } } });
    // what they carry: the one accent of colour, or a case, held at the right hand (x 4.55, y about -8.8)
    if (c.bag === 'case') { R(1.2, -7.6, 7, 5.6, 'wood', (px, py) => (g.top(py, -7.6) ? 3 : px > x + 6.8 * KX ? 2 : 1)); R(3.3, -8.6, 2.6, 1, 'wood', 1); R(1.2, -5.2, 7, 0.6, 'gold', 2); R(2.1, -7.6, 0.5, 5.6, 'gold', 1); R(6.4, -7.6, 0.5, 5.6, 'gold', 1); }      // a case: its handle in the fist, brass straps
    else if (c.bag === 'purse') { g.line(4.55, -8.6, 4.6, -6.9, 'gold', 3, 0.25, id); R(2.9, -7.0, 3.6, 3.0, c.acc || 'wine', (px, py) => (g.top(py, -7.0) ? 4 : 3)); R(4.3, -6.4, 0.6, 0.6, 'gold', 4); }
    else if (c.bag === 'basket') { R(1.4, -7.7, 6.4, 4.2, 'straw', (px, py) => (g.top(py, -7.7) ? 4 : (Math.floor(g.wy(py) * 2) % 2 ? 2 : 3))); R(3.4, -9.6, 2.4, 0.5, 'straw', 3); R(3.4, -9.6, 0.5, 2, 'straw', 3); R(5.3, -9.6, 0.5, 2, 'straw', 3); }
    else if (c.bag === 'cane') { R(4.15, -8.6, 0.9, 8.6, 'wood', (px) => (g.wx(px) > 4.6 ? 3 : 2)); R(3.4, -9.5, 2.8, 0.9, 'gold', 4); }
    const Rh = (x0, y0, w, h, ramp, sh) => gh.rect(x0, y0, w, h, ramp, sh, id);
    const hyN = hy - (HS - 1) * 3.3, hk = kit(b, x + (lean + 0.4) * KX - 0.4 * K * HS, y + hyN * KY - hy * K * HS, K * HS), RH = (x0, y0, w, h, ramp, sh) => hk.rect(x0, y0, w, h, ramp, sh, id);      // the head is drawn larger than life (HS), its bottom where it was
    // the head (look 9): drawn by head(); then the hat over it, shaded as a shape, its brim's shadow already on the brow
    const hc = c.hc || ['ink', 0], brim = { bowler: hy - 1.3, top: hy - 1.1, fedora: hy - 1.1, cap: hy - 1.2, cloche: hy - 0.5 }[c.hat];
    if (det && !off) { Rh(-0.6, top - 1.6, 2, 1.8, sk, 2); Rh(-0.6, top - 1.6, 2, 0.7, sk, 1); }      // a neck, in the chin's shadow
    head(b, hk, hy, id, { sk, hair: c.hair || ['ink', 1], style: c.hat === 'cloche' ? 'none' : c.long ? 'bob' : 'short', side, look: o.look, blink: o.blink, expr: o.expr || (o.worry ? 'worry' : 'calm'), iris: c.iris, off, brim, det, big, tache: c.tache });
    const cyl = (px, cxh, hw, base) => { const u = (hk.wx(px) - cxh) / hw * side; return clamp(base + (u > 0.42 ? 2 : u > -0.25 ? 1 : 0), 0, 5); }, rowTop = (py, yy) => py < Math.round(hk.Y(yy)) + 1;
    const brimOval = (rw, rh, yy) => hk.ell(0.5, yy, rw, rh, hc[0], (px, py, nx, ny) => clamp(hc[1] + (ny < -0.15 ? (nx * side > 0.2 ? 2 : 1) : 0) - (ny > 0.45 ? 1 : 0), 0, 5), id);      // a brim seen a little from above: its top in the light
    if (c.hat === 'bowler') { brimOval(4.3, 0.75, hy - 1.95); hk.ell(0.4, hy - 3.4, 2.8, 2.1, hc[0], (px, py, nx, ny) => clamp(hc[1] + (nx * side > 0.25 && ny < -0.05 ? 2 : nx * side > -0.3 ? 1 : 0), 0, 5), id); RH(-2.5, hy - 2.8, 6, 0.75, c.acc || 'wine', (px) => cyl(px, 0.5, 3, 2)); }
    else if (c.hat === 'cloche') { hk.ell(0.4, hy - 2.5, 3.55, 2.5, hc[0], (px, py, nx, ny) => clamp(hc[1] + (nx * side > 0.3 && ny < 0 ? 2 : nx * side > -0.2 ? 1 : 0), 0, 5), id); RH(-3.3, hy - 1.3, 7.4, 0.8, hc[0], (px, py) => (rowTop(py, hy - 1.3) ? hc[1] + 2 : hc[1] + 1)); RH(1.6, hy - 2.8, 1.8, 1.8, c.acc || 'red', 4); RH(2.1, hy - 2.4, 0.6, 0.6, c.acc || 'red', 5); }
    else if (c.hat === 'cap') { hk.ell(0.4 - side * 0.25, hy - 2.95, 3.55, 1.8, hc[0], (px, py, nx, ny) => clamp(hc[1] + (nx * side > 0.2 && ny < 0 ? 2 : nx * side > -0.35 ? 1 : 0) - (ny > 0.55 ? 1 : 0), 0, 5), id); hk.ell(0.4 + side * 1.7, hy - 1.7, 2.6, 0.55, hc[0], (px, py, nx, ny) => (ny < 0 ? Math.min(5, hc[1] + 1) : Math.max(0, hc[1] - 1)), id); RH(0.15, hy - 4.85, 0.6, 0.45, hc[0], Math.min(5, hc[1] + 2)); }      // a flat cap: a soft crown, a peak over the eyes, a button
    else if (c.hat === 'top') { brimOval(4.6, 0.75, hy - 1.95); RH(-2.6, hy - 8.5, 6.2, 6.6, hc[0], (px) => cyl(px, 0.5, 3.1, hc[1])); hk.ell(0.5, hy - 8.5, 3.1, 0.55, hc[0], Math.min(5, hc[1] + 3), id); RH(-2.6, hy - 3.3, 6.2, 0.8, c.acc || 'red', (px) => cyl(px, 0.5, 3.1, 2)); }
    else if (c.hat === 'fedora') { brimOval(5.0, 0.8, hy - 1.95); for (let py = Math.round(hk.Y(hy - 6.4)); py < Math.round(hk.Y(hy - 2.2)); py++) { const v = (hk.wy(py + 0.5) - (hy - 6.4)) / 4.2, hw = 2.55 + v * 0.55; for (let px = Math.round(hk.X(0.5 - hw)); px < Math.round(hk.X(0.5 + hw)); px++) { const ux = (hk.wx(px + 0.5) - 0.5) / hw; b.put(px, py, hc[0], clamp(hc[1] + (ux * side > 0.4 ? 2 : ux * side > -0.25 ? 1 : 0) - (v < 0.22 && Math.abs(ux) < 0.18 ? 2 : 0), 0, 5), id); } } RH(-2.6, hy - 3.0, 6.2, 0.8, c.acc || 'ink', (px) => cyl(px, 0.5, 3.1, 1)); }      // a fedora: a crown pinched at the top, a band, a wide brim
    if (c.scarf) { Rh(-3, top - 0.5, 6, 1.6, c.acc || 'red', (px) => (gh.wx(px) * side > 1 ? 4 : 3)); Rh(side * 1.2 - 0.6, top + 1, 1.2, 2.6, c.acc || 'red', 2); }      // a scarf, one end hanging
    commitBox(); b.outline(id, true);
    return { x: x + (0.4 + lean) * KX, y: y + hyN * KY, k: K * HS, look: o.look || 0 };
  }
  // the one that rings from the dark: dressed like a guest, and wrong in every measure: too tall, arms too long, head too big, face too pale, no pupils, a smile too wide, no shadow, and it never breathes or blinks
  const IT = { coat: ['ink', 2], legs: ['ink', 1], skin: 'white', hair: ['ink', 0], hat: 'bowler', hc: ['ink', 0], bag: null, vee: 1, bw: 0.84, bh: 1.06 };      // look 9: narrower and taller than any guest (now only on the end picture's front)
  const castOf = (q) => CAST[((q && q.look !== undefined) ? q.look : q.id) % CAST.length];      // tonight's look for a guest (the rules hand out six of the eight)
  const TRUE = {}; const trueOf = (lk) => TRUE[lk] || (TRUE[lk] = Object.assign({}, CAST[lk % CAST.length], { skin: 'white', bw: (CAST[lk % CAST.length].bw || 1) * 0.9, bh: (CAST[lk % CAST.length].bh || 1) * 1.04 }));      // once it is in: the clothes of the guest it wore, its own face, a little too tall
  // you, the night porter: a red jacket with brass buttons, a pillbox cap, a hand on the lever (lever: pixel position of the handle)
  function porter(b, x, y, o) {
    const K = o.K, g = kit(b, x, y, K), id = o.id, big = K >= 1.75, det = K >= 2.7, side = o.side || -1, br = o.breath ? 0.6 : 0, top = -20 - br, hem = -8, hy = top - 4.2, lean = o.lean || 0, gh = kit(b, x + lean * K, y, K);
    const R = (x0, y0, w, h, ramp, sh) => g.rect(x0, y0, w, h, ramp, sh, id), Rh = (x0, y0, w, h, ramp, sh) => gh.rect(x0, y0, w, h, ramp, sh, id);
    const rows = (y0, y1, fn) => { for (let py = Math.round(y + y0 * K); py < Math.round(y + y1 * K); py++) fn(py, (py + 0.5 - y) / K); }, span = (py, x0, x1, fn) => { for (let px = Math.round(x + x0 * K); px < Math.round(x + x1 * K); px++) fn(px, (px + 0.5 - x) / K); };
    // look 9: the uniform drawn as cloth: trousers with a red stripe, a fitted double-breasted jacket with gold piping and round buttons, epaulettes with a fringe, a standing collar; white gloves
    const lit = (q) => (q > 0.72 ? 2 : q > 0.28 ? 1 : q < -0.55 ? -1 : 0), lxw = (yy) => lean * (hem - yy) / (hem - top);
    const RA = b.R, SA = b.S, EA = b.EM, DA = b.ID, BW0 = b.W, Y0c = b.top || 0, Y1c = Math.min(b.H, b.clip || b.H); let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;      // straight into the arrays (the figure's box is kept as it goes)
    const P = (px, py, ri, sh) => { if (px < 0 || px >= BW0 || py < Y0c || py >= Y1c) return; const i = py * BW0 + px; RA[i] = ri; SA[i] = sh < 0 ? 0 : sh > 5 ? 5 : sh; EA[i] = 0; DA[i] = id; if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py; };
    const commitBox = () => { if (qx1 < 0 || !id) return; const bb = b.box[id] || (b.box[id] = [qx0, qy0, qx1, qy1]); if (qx0 < bb[0]) bb[0] = qx0; if (qy0 < bb[1]) bb[1] = qy0; if (qx1 > bb[2]) bb[2] = qx1; if (qy1 > bb[3]) bb[3] = qy1; };
    const limb = (x0, y0, x1, y1, w0, w1, ramp, base) => { const X0 = x + x0 * K, Y0 = y + y0 * K, X1 = x + x1 * K, Y1 = y + y1 * K, dx = X1 - X0, dy = Y1 - Y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1) * K, ri = RI[ramp];
      for (let py = Math.floor(Math.min(Y0, Y1) - m); py <= Math.ceil(Math.max(Y0, Y1) + m); py++) { const ry = py + 0.5 - Y0; for (let px = Math.floor(Math.min(X0, X1) - m); px <= Math.ceil(Math.max(X0, X1) + m); px++) {
        const rx = px + 0.5 - X0, q0 = (rx * dx + ry * dy) / l2, qq = q0 < 0 ? 0 : q0 > 1 ? 1 : q0, ex = rx - dx * qq, ey = ry - dy * qq, hh = (w0 + (w1 - w0) * qq) * K; if (ex * ex + ey * ey > hh * hh) continue;
        const sv = (ex * side * 0.85 - ey * 0.45) / hh; P(px, py, ri, base + (sv > 0.55 ? 2 : sv > -0.2 ? 1 : 0)); } } };
    for (let s2 = 0; s2 < 2; s2++) { const sd = s2 ? 1 : -1, hx = sd * 1.75, ky = (hem - 2.2) / 2, base = sd === side ? 2 : 1;
      limb(hx, hem - 0.4, hx, ky, det ? 1.8 : 1.6, 1.55, 'ink', base); limb(hx, ky, hx, -2.1, 1.55, det ? 1.3 : 1.35, 'ink', base);
      if (det) g.line(hx + sd * 1.15, hem - 0.2, hx + sd * 0.95, -2.5, 'red', 2, 0.32, id);      // the stripe down the trouser
      const tx = hx + side * 0.55; g.ell(tx, -1.05, det ? 2.15 : 1.9, 1.1, 'ink', (px, py, nx, ny) => (ny > 0.5 ? 0 : ny < -0.2 && nx * side > 0.05 ? 3 : 1), id); if (det) R(tx + side * 0.75 - 0.3, -1.85, 0.6, 0.38, 'ink', 5); }      // polished shoes
    rows(top, hem, (py, wy) => { const r = wy - top, prof = r < 1.3 ? 2.6 + 2.0 * Math.sqrt(Math.max(0, r) / 1.3) : r < 7.5 ? 4.6 - 0.5 * Math.pow((r - 1.3) / 6.2, 1.5) : 4.1 + 0.45 * Math.min(1, (r - 7.5) / 4.5), w = det ? prof : r < 1 ? 2.6 : r < 2.5 ? 3.8 : 4.6, lx = lxw(wy);
      span(py, -w + lx, w + lx, (px, wx) => { const uq = (wx - lx) * side / w; let sh2 = 2 + lit(uq); if (r < 0.9) sh2 += 1; if (r > hem - top - 0.6) sh2 -= 1; P(px, py, RI.red, sh2); }); });
    if (det) { [-1, 1].forEach((sd) => { g.line(sd * 1.3 + lxw(top + 1), top + 1, sd * 2.6 + lxw(hem - 1), hem - 1.1, 'gold', sd === side ? 4 : 3, 0.32, id); g.line(sd * 3.4 + lxw(top + 3), top + 3, sd * 2.2 + lxw(top + 7.2), top + 7.2, 'red', sd === side ? 2 : 1, 0.28, id); });      // the gold piping down the front; folds from the armpits
      [-1, 1].forEach((sd) => { const ex0 = sd * 4.4 + lean - 1.5; R(ex0, top + 0.2, 3, 1.2, 'gold', (px) => clamp(3 + lit((g.wx(px) - sd * 4.4 - lean) * side / 1.5), 0, 5)); for (let k = 0; k < 4; k++) R(ex0 + 0.3 + k * 0.75, top + 1.4, 0.35, 1.1, 'gold', sd === side ? 3 : 2); });      // epaulettes with a fringe
      R(-2.3 + lean, top - 0.7, 4.6, 1.4, 'red', (px) => clamp(3 + lit((g.wx(px) - lean) * side / 2.3), 0, 5)); R(-2.3 + lean, top + 0.3, 4.6, 0.4, 'gold', 4);      // the standing collar with its braid
      R(-4.3 + lxw(hem - 1.2), hem - 1.2, 8.6, 0.9, 'gold', (px) => clamp(2 + lit((g.wx(px) - lxw(hem - 1.2)) * side / 4.3), 0, 5)); }      // the braid round the hem
    [top + 3, top + 5.8, top + 8.6].forEach((yy) => { const lx = lxw(yy); [-1.55, 1.55].forEach((bx) => { g.ell(bx + lx, yy + 0.45, 0.5, 0.5, 'gold', (px, py, nx, ny) => (nx * side > 0 && ny < 0 ? 5 : 3), id); }); });      // two rows of brass buttons
    if (det && o.salute) { /* the left arm is drawn after the head: a hand to the cap */ }
    else if (det) { const ex = -4.95 + lean * 0.8, ey = top + 6.6, hx = -4.75 + lean * 0.5, hyA = top + 10.8; limb(-4.35 + lean, top + 1.5, ex, ey, 1.45, 1.25, 'red', side < 0 ? 3 : 2); limb(ex, ey, hx, hyA - 0.5, 1.25, 1.05, 'red', side < 0 ? 3 : 2); R(hx - 1.15, hyA - 1.15, 2.3, 0.7, 'gold', 3);
      g.ell(hx, hyA + 0.55, 1.15, 1.15, 'white', side < 0 ? 4 : 3, id); g.ell(hx + 0.85, hyA + 0.3, 0.42, 0.55, 'white', 3, id); g.line(hx - 0.25, hyA + 1.05, hx - 0.25, hyA + 1.65, 'white', 2, 0.2, id); g.line(hx + 0.3, hyA + 1.0, hx + 0.3, hyA + 1.6, 'white', 2, 0.2, id); }      // the left arm hangs, a white glove
    else { g.tube(-5.2 + lean, top + 2, -5.5 + lean * 0.5, top + 10.5, 1.4, 1.2, 'red', side < 0 ? 3 : 2, id); R(-6.5 + lean * 0.5, top + 10.5, 2, 1.8, 'white', 3); }
    { const lx = o.lever[0], ly = o.lever[1], sx0 = x + (4.35 + lean) * K, sy0 = y + (top + 1.6) * K, mx = (sx0 + lx) / 2 + 0.6 * K, my = Math.max(sy0, ly) + 1.6 * K;      // the right arm on the lever: shoulder, a bent elbow, the gloved hand round the handle
      tube(b, sx0, sy0, mx, my, 1.45 * K, 1.25 * K, 'red', side > 0 ? 3 : 2, id); tube(b, mx, my, lx, ly, 1.25 * K, 1.05 * K, 'red', side > 0 ? 3 : 2, id);
      b.rect(Math.round(lx - K), Math.round(ly - K), Math.max(1, Math.round(2.4 * K)), Math.max(1, Math.round(1.8 * K)), 'white', 4, id); b.rect(Math.round(lx - K), Math.round(ly + 0.4 * K), Math.max(1, Math.round(2.4 * K)), Math.max(1, Math.round(0.4 * K)), 'white', 2, id); b.rect(Math.round(lx - 1.2 * K), Math.round(ly - 1.4 * K), Math.max(1, Math.round(2.6 * K)), Math.max(1, Math.round(0.6 * K)), 'gold', 3, id); }
    Rh(-0.9, top - 0.3, 1.8, 1.1, 'white', 4);      // a white collar under the chin
    const hyN = hy - (HS - 1) * 3.3, hk = kit(b, x + lean * K + 0.4 * K * (1 - HS), y + hyN * K - hy * K * HS, K * HS), RH = (x0, y0, w, h, ramp, sh) => hk.rect(x0, y0, w, h, ramp, sh, id);      // the head larger than life, as the guests'
    if (det) { Rh(-0.6, top - 1.6, 2, 1.8, 'skin', 2); Rh(-0.6, top - 1.6, 2, 0.7, 'skin', 1); }      // a neck, in the chin's shadow
    head(b, hk, hy, id, { sk: 'skin', hair: ['wood', 2], style: 'short', side, look: o.look, blink: o.blink, expr: o.expr || (o.worry ? 'worry' : 'calm'), iris: 'sp1', brim: hy - 1.8, det, big, tache: 1 });
    { const cyl = (px, base) => { const u = (hk.wx(px) - 0.5) / 3.3 * side; return clamp(base + (u > 0.42 ? 2 : u > -0.25 ? 1 : 0), 0, 5); };      // the pillbox cap: a red drum lit on one side, its top catching the light, a gold band, the badge, the chin strap
      RH(-2.8, hy - 5.6, 6.6, 3.4, 'red', (px) => cyl(px, 1)); hk.ell(0.5, hy - 5.6, 3.3, 0.6, 'red', 4, id); RH(-2.8, hy - 2.6, 6.6, 0.8, 'gold', (px) => cyl(px, 2));
      if (det) { RH(-0.6, hy - 4.6, 2, 1.6, 'gold', 3); RH(-0.25, hy - 4.3, 0.7, 0.7, 'gold', 5); hk.line(-2.4, hy + 2.85, 3.2, hy + 2.85, 'ink', 2, 0.3, id); } }
    if (det && o.salute) { const ex1 = -7.2 + lean, ey1 = top + 0.4, hx = -4.4 + lean, hy2 = hyN - 2.6; g.tube(-4.6 + lean, top + 1.6, ex1, ey1, 1.5, 1.3, 'red', side < 0 ? 3 : 2, id); g.tube(ex1, ey1, hx - 0.6, hy2 + 0.6, 1.3, 1.15, 'red', side < 0 ? 3 : 2, id); g.rect(hx - 1.9 , hy2 - 0.1, 1.6, 1.3, 'gold', 3, id); g.ell(hx + 0.4, hy2, 1.2, 1.15, 'white', 4, id); }      // good night: a hand to the cap
    commitBox(); b.outline(id, true);
    if (o.flash) { const bx = b.box[id]; if (bx) for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }

  // ---------- every floor is its own room: what stands on the stretch of wall between the door and the landing window ----------
  function scene(g, f, y) {
    const R = (x, y0, w, h, ramp, sh, em) => g.rect(x, y0, w, h, ramp, sh, 0, em), fl = Math.floor, wx = g.wx, wy = g.wy;
    const x0 = 84, x1 = 122;      // the room's stretch of wall (what the close-up shows left of the landing window); its floor is y+11..y+17
    const cob = (cx, cy, r) => { for (let k = 0; k < 4; k++) g.line(cx, cy, cx + r * Math.cos(0.2 + k * 0.42), cy + r * Math.sin(0.2 + k * 0.42), 'white', 2, 0.5); for (let k = 1; k < 3; k++) g.line(cx + r * k / 3, cy + r * k / 8, cx + r * k / 4, cy + r * k / 2.2, 'white', 2, 0.5); };      // a cobweb in a corner
    if (f === 1) {      // the bar: a counter, bottles on a mirrored shelf, two stools
      R(x0 - 2, y - 14, x1 - x0 + 4, 12, 'cloud', (px, py) => (wy(py) < y - 11 ? 3 : 2)); R(x0 - 2, y - 14, x1 - x0 + 4, 1, 'wood', 4); R(x0 - 2, y - 2, x1 - x0 + 4, 1, 'wood', 4);
      ['sp1', 'wine', 'gold', 'sp2', 'lily', 'gold', 'wine'].forEach((rm, k) => { const bx = x0 + 3 + k * 6.5; R(bx, y - 10, 3, 8, rm, 3); R(bx + 1, y - 12, 1, 2, rm, 2); R(bx, y - 10, 1, 8, rm, 4); });
      R(x0 - 2, y - 1, x1 - x0 + 4, 12, 'wood', (px, py) => (g.top(py, y - 1) ? 4 : fl(wx(px)) % 8 === 0 ? 1 : 2)); R(x0 - 2, y - 2, x1 - x0 + 4, 1, 'gold', 3);
      [x0 + 8, x0 + 30].forEach((sx) => { R(sx, y + 4, 6, 2, 'wine', 2); R(sx + 2, y + 6, 2, 5, 'ink', 1); });
    } else if (f === 2) {      // furniture under dust sheets, and the webs of a floor nobody enters
      [[x0 + 2, 16, 13], [x0 + 20, 12, 9], [x0 + 34, 14, 15]].forEach(([sx, w, h], k) => { for (let r = 0; r < h; r++) { const t = r / h, hw = w * (0.35 + 0.65 * Math.sqrt(t)); R(sx + w / 2 - hw, y + 11 - h + r, hw * 2, 1, 'white', r < 2 ? 3 : ((fl(r * 1.7) + k) % 5 === 0 ? 1 : 2)); } });
      cob(x1, y - 17, 14); cob(x0 - 2, y - 17, 9);
    } else if (f === 3) {      // the flooded floor: water across the whole corridor, a chair adrift
      R(20, y + 8, 134, 9, 'water', (px, py) => (g.top(py, y + 8) ? 4 : wy(py) - y > 13 ? 1 : 2), 1);
      R(x0 + 10, y + 1, 8, 8, 'wood', (px, py) => (g.top(py, y + 1) ? 3 : 2)); R(x0 + 10, y - 5, 2, 6, 'wood', 2); R(x0 + 16, y - 5, 2, 6, 'wood', 2);
    } else if (f === 4) {      // the library: shelves of spines, a ladder, a fallen pile
      R(x0 - 2, y - 16, x1 - x0 + 4, 27, 'wood', (px, py) => (fl(wy(py) - y + 16) % 9 === 8 ? 4 : 1));
      for (let r = 0; r < 3; r++) for (let bx = x0; bx < x1 - 2; bx += 2.6) { const h = 5 + hash(bx * 3 + r * 7, 4) * 2.5, rm = ['wine', 'velvet', 'rope', 'sp4', 'gold', 'dust'][fl(hash(bx + r, 8) * 6)]; R(bx, y - 16 + r * 9 + 8 - h, 2.2, h, rm, (px) => (fl(wx(px) - bx) === 0 ? 3 : 2)); }
      R(x1 - 8, y - 14, 1.5, 25, 'wood', 3); R(x1 - 3, y - 14, 1.5, 25, 'wood', 3); for (let k = 0; k < 6; k++) R(x1 - 8, y - 12 + k * 4, 6.5, 1, 'wood', 3);
      [[x0 + 2, 5], [x0 + 6, 3], [x0 + 1, 1]].forEach(([bx, k]) => R(bx, y + 11 - k - 1.5, 9, 1.5, ['wine', 'sp4', 'rope'][k % 3], 3));
    } else if (f === 6) {      // the ballroom under this floor, open through two storeys: tall mirrors, a dead chandelier, a piano, and the gallery's balustrade on this floor
      const yb = y + FH;      // the ballroom's floor is the floor below
      R(44, y - 17, 78, FH + 28, 'rose', (px, py) => { const r = fl(wy(py) - y + 17); return r === 0 ? 4 : r === 1 ? 1 : fl(wx(px) - 44) % 26 < 2 ? 1 : 2; });
      [50, 76, 102].forEach((mx) => { R(mx, y - 10, 16, FH + 14, 'gold', (px, py) => (g.left(px, mx) || g.top(py, y - 10) ? 4 : 1)); R(mx + 2, y - 8, 12, FH + 10, 'cloud', (px, py) => (wy(py) < yb - 20 ? 3 : 2)); });
      R(44, yb + 11, 78, 6, 'plank', (px, py) => ((fl(wx(px)) + fl(wy(py) - yb) * 3) % 7 === 0 ? 1 : g.top(py, yb + 11) ? 4 : 3));
      R(82.5, y - 17, 1, 22, 'ink', 1); g.ell(83, y + 8, 9, 3, 'ink', 1); g.ell(83, y + 5, 5, 4, 'ink', 2); [-8, -4, 0, 4, 8].forEach((d) => R(82 + d, y + 2, 2, 4, 'cream', 2)); cob(90, y + 4, 8);      // the dead chandelier, webbed
      R(96, yb - 2, 22, 13, 'ink', (px, py) => (g.top(py, yb - 2) ? 3 : 1)); R(94, yb - 4, 26, 2, 'ink', 2); R(98, yb + 11, 2, 4, 'ink', 1); R(114, yb + 11, 2, 4, 'ink', 1); R(96, yb - 1, 22, 1, 'white', 4);      // the piano
      R(44, y + 9, 78, 2, 'wood', 4); for (let bx = 46; bx < 122; bx += 5) R(bx, y + 11, 1.5, 6, 'wood', 2);      // the gallery's rail and balusters
    } else if (f === 7) {      // open to the night: the far window broken, rain and leaves inside, a puddle; the rain itself moves each frame
      R(CX0 + 2, y - 12, 18, 20, 'cloud', (px, py) => (wy(py) - y < -6 ? 4 : 3), 1); g.poly([[CX0 + 4, y - 11], [CX0 + 12, y - 12], [CX0 + 9, y - 6], [CX0 + 15, y - 1], [CX0 + 7, y + 1], [CX0 + 3, y - 4]], 'cloud', 5, 0, 1);
      g.ell(CX0 + 14, y + 13, 12, 2.5, 'water', 2, 0, 1); [[x0 - 20, 2], [x0 - 12, 0], [x0 - 4, 1]].forEach(([lx, k]) => g.poly([[lx, y + 10], [lx + 3, y + 8 - k], [lx + 5, y + 11]], 'straw', 2));
    } else if (f === 8) {      // the nursery: a cot, striped paper, blocks; the horse and the mobile move each frame
      R(x0 - 2, y - 16, x1 - x0 + 4, 20, 'rose', (px, py) => (fl(wx(px) - x0) % 6 < 3 ? 3 : 2));
      R(x0 + 2, y - 2, 18, 13, 'white', (px, py) => (g.top(py, y - 2) ? 3 : fl(wx(px) - x0 - 2) % 3 === 0 ? 1 : 2)); R(x0 + 2, y + 4, 18, 1, 'white', 3);
      [['red', x0 + 24, 0], ['sp1', x0 + 28, 0], ['gold', x0 + 26, -4]].forEach(([rm, bx, dy]) => R(bx, y + 7 + dy, 4, 4, rm, 3));
    } else if (f === 9) {      // ivy has come in through the landing window and climbs the wall
      [[126, 3], [134, 5], [142, 2]].forEach(([vx, n]) => { for (let k = 0; k < 9; k++) { const px = vx - k * (1.2 + (vx % 3) * 0.6), py = y - 12 + k * 2.4; g.ell(px, py, 2, 1.4, 'lily', k % 2 ? 3 : 2); } });
      for (let k = 0; k < 14; k++) { const px = 122 - k * 3.6, py = y - 14 + Math.sin(k * 0.9) * 3 + k * 0.4; g.ell(px, py, 2.2, 1.5, k % 3 ? 'lily' : 'leaf', k % 2 ? 3 : 2); }
    } else if (f === 10) {      // the laundry: a mangle, a tub; the sheets on the line move each frame
      R(x0 + 30, y - 2, 14, 13, 'rock', (px, py) => (g.top(py, y - 2) ? 4 : 2)); g.ell(x0 + 37, y - 4, 6, 2.5, 'rock', 3); R(x0 + 2, y + 3, 14, 8, 'rock', (px, py) => (g.top(py, y + 3) ? 4 : 2)); g.ell(x0 + 9, y + 3, 7, 2, 'water', 3);
      g.line(x0 - 4, y - 13, x1 + 2, y - 11, 'ink', 1, 0.6);
    } else if (f === 11) {      // storage: trunks, a covered mirror, a dress form, webs
      [[x0, 14, 8], [x0 + 2, 10, 6], [x0 + 18, 16, 9]].forEach(([bx, w, h], k) => R(bx, y + 11 - h - (k === 1 ? 8 : 0), w, h, 'wood', (px, py) => (g.top(py, y + 11 - h - (k === 1 ? 8 : 0)) ? 4 : fl(wy(py)) % 4 === 0 ? 1 : 2)));
      R(x0 + 38, y - 12, 12, 23, 'white', (px, py) => (g.top(py, y - 12) ? 3 : fl(wx(px) - x0) % 5 === 0 ? 1 : 2));
      g.ell(x0 + 30, y - 6, 3.5, 5, 'dust', 3); R(x0 + 29, y - 1, 2, 12, 'dust', 2); g.ell(x0 + 30, y + 10, 4, 1.5, 'dust', 1);      // the dress form
      cob(x1, y - 17, 16);
    } else if (f === 12) {      // the top floor is a glasshouse: panes overhead, palms, the moon through the glass
      R(44, y - 17, 78, 7, 'cloud', (px, py) => (fl(wx(px) - 44) % 13 === 0 || g.bot(py, y - 17, 7) ? 1 : 3), 1);
      [[x0 + 4, 0], [x0 + 24, 1], [x0 + 42, 0]].forEach(([px, k]) => { R(px - 3, y + 5, 7, 6, 'wine', 2); R(px - 0.5, y - 4, 1, 9, 'wood', 1); [-6, -3, 0, 3, 6].forEach((d, j) => g.poly([[px + d * 0.3, y - 4], [px + d * 2.2, y - 10 - Math.abs(d) * 0.4 - k], [px + d * 2.6 + (d > 0 ? 2 : -2), y - 7]], 'lily', j % 2 ? 3 : 2)); });
    }
  }
  // what moves in the rooms, drawn each frame over the world
  function live(g, f, y, t) {
    const R = (x, y0, w, h, ramp, sh, em) => g.rect(x, y0, w, h, ramp, sh, 0, em);
    if (false) [[123, 1], [148, -1]].forEach(([cx, sd], k) => { const sw = Math.sin(t * 0.9 + f * 1.7 + k) * 1.2, tear = 3 + ((f * 5 + k * 3) % 6);      // the curtains: a torn hem that stirs in the draught
      g.poly([[cx, y - 15], [cx + 5, y - 15], [cx + 5 + sw, y + 10 - tear], [cx + 3.5 + sw, y + 4], [cx + 2 + sw * 0.6, y + 10], [cx + sw * 0.5, y + 7]], 'wine', 2); g.rect(cx + (sd > 0 ? 0 : 4), y - 15, 1, 20, 'wine', 1, 0); g.rect(cx, y - 15, 5, 1, 'wine', 3, 0); });
    if (false) { const a = Math.sin(t * 3.1) * 0.35; g.line(138, y - 2, 138 + Math.sin(a) * 6, y - 2 + Math.cos(a) * 6, 'gold', 2, 0.6); g.ell(138 + Math.sin(a) * 6.5, y - 2 + Math.cos(a) * 6.5, 1.5, 1.5, 'gold', 4); }
    if (f === 3) { for (let k = 0; k < 5; k++) { const x = 24 + ((t * (6 + k * 2) + k * 29) % 78); R(x, y + 9 + (k % 2), 4 + k, 0.6, 'water', 4); } }      // (they stay in the flooded room: they used to run on across the landing)      // ripples, the window's light on the water
    else if (f === 7) { for (let k = 0; k < 12; k++) { const x = CX0 + 4 + hash(k, 41) * 30 + Math.sin(t * 1.3 + k) * 2, yy = y - 12 + ((t * 70 + k * 23) % 26); g.line(x, yy, x - 0.8, yy + 3, 'cloud', 4, 0.5); } g.poly([[CX0 + 20, y - 15], [CX0 + 24, y - 15], [CX0 + 30 + Math.sin(t * 2.1) * 3, y - 4], [CX0 + 26 + Math.sin(t * 2.1 + 1) * 3, y + 6], [CX0 + 20, y + 9]], 'wine', 2); }      // rain blowing in, the curtain flapping
    else if (f === 8) { const a = Math.sin(t * 2.4) * 0.35, hx = 112, hy = y + 6; g.ell(hx + Math.sin(a) * 2, hy - 2 - Math.cos(a) * 1.5, 5, 2.6, 'rope', 3); R(hx + 2 + Math.sin(a) * 4, hy - 7 + Math.cos(a) * 1.2, 3, 4, 'rope', 3); R(hx - 5, hy + 1, 10, 1.2, 'wood', 2); R(hx - 4 - a * 3, hy + 2, 1.2, 3, 'wood', 2); R(hx + 3 - a * 3, hy + 2, 1.2, 3, 'wood', 2);      // the rocking horse
      const mx = 84, my = y - 15; R(mx - 0.5, my - 2, 1, 3, 'ink', 1); for (let k = 0; k < 3; k++) { const an = t * 0.8 + k * 2.09, px = mx + Math.cos(an) * 5, py = my + 2 + Math.sin(an) * 1.5; R(px - 1, my + 1, 0.5, py - my, 'ink', 1); g.ell(px, py + 1.5, 1.6, 1.6, ['red', 'sp1', 'gold'][k], 4); } }      // the mobile turning
    else if (f === 10) { [[76, 12], [94, 10], [110, 13]].forEach(([sx, w], k) => { const sw = Math.sin(t * 1.4 + k * 1.3) * 2.5; g.poly([[sx, y - 12], [sx + w, y - 12], [sx + w + sw, y + 4], [sx + w / 2 + sw * 1.3, y + 6], [sx + sw, y + 4]], 'white', k === 1 ? 2 : 3); }); }      // sheets on the line
  }

  // what stands at the end of each corridor, by the landing gate (the part the close-up shows): x 122..152
  // what stands on each landing between the guest and the gate, where no picture hangs: one thing with a clear shape
  const PROP = ['', 'palm', '', 'bench', 'umbrellas', 'vase', '', 'palm', '', 'bucket', 'chair', '', 'vase'];      // (no longer on the landings: the guest stands there)
  const FLOORC = ['rose', 'velvet', 'skyB', 'tent'];      // each floor's colour, on its landing's wallpaper
  function landingProp(g, f, y, R) {
    const kind = PROP[f], wy = g.wy, wx = g.wx;
    if (kind === 'palm') { R(143.5, y + 5, 7, 7, 'wine', (px, py) => (g.top(py, y + 5) ? 3 : wx(px) > 148.5 ? 2 : 1)); R(143, y + 4.2, 8, 1.2, 'wine', 3);      // a palm in a pot, its fronds dropping
      [[-7, -8, 3], [-4, -13, 2], [0, -15, 3], [4, -12, 2], [7, -7, 3]].forEach(([dx, dy, sh]) => { const tx = 147 + dx, ty = y + 4 + dy; g.poly([[147, y + 4], [tx - (dx >= 0 ? 1.5 : -1.5), ty + 2], [tx, ty], [tx + (dx >= 0 ? 1 : -1), ty + 3.5]], 'lily', sh); g.line(147, y + 4, tx, ty, 'lily', 1, 0.5); }); }
    else if (kind === 'bench') { R(139, y + 4.5, 14, 1.6, 'wood', (px, py) => (g.top(py, y + 4.5) ? 4 : 2)); R(140, y + 6, 1.4, 6, 'wood', 1); R(150.6, y + 6, 1.4, 6, 'wood', 1); R(139.5, y - 2.5, 13, 1.4, 'wood', 3); [141, 144.5, 148, 151.3].forEach((bx) => R(bx, y - 1.2, 0.9, 5.8, 'wood', 2)); R(139, y + 6, 14, 0.6, 'wood', 1); }      // a bench against the wall
    else if (kind === 'umbrellas') { g.line(145.5, y + 4, 143.5, y - 7, 'ink', 1, 0.7); g.line(148, y + 4, 149.5, y - 9, 'ink', 1, 0.7); R(142.5, y - 8.3, 2.2, 0.7, 'ink', 1); R(149.3, y - 10.2, 2, 0.7, 'ink', 1); R(144, y + 3, 6, 9, 'gold', (px, py) => (g.top(py, y + 3) ? 4 : wx(px) > 148 ? 3 : wx(px) < 145 ? 1 : 2)); R(144, y + 6.5, 6, 0.6, 'gold', 1); }      // an umbrella stand, two left behind
    else if (kind === 'vase') { R(144.5, y + 2, 5, 10, 'stone', (px, py) => (g.top(py, y + 2) ? 4 : wx(px) > 148 ? 3 : 2)); R(144, y + 1.2, 6, 1, 'stone', 4); g.ell(147, y - 1.5, 2.4, 3, 'sp1', (px, py, nx, ny) => (nx > 0.3 ? 3 : 2)); [[-2, -7], [0, -8.5], [2, -6.5]].forEach(([dx, dy]) => { g.line(147, y - 4, 147 + dx, y + dy, 'lily', 1, 0.5); g.ell(147 + dx, y + dy, 0.9, 0.9, 'wine', 2); }); }      // a vase on a pedestal, the flowers dead
    else if (kind === 'bucket') { R(146.5, y - 12, 1, 3, 'ink', 2); R(144.5, y - 9.5, 5, 5, 'red', (px, py) => (g.top(py, y - 9.5) ? 4 : wx(px) > 148 ? 3 : 2)); R(144.2, y - 9.7, 5.6, 0.7, 'ink', 2); R(143.5, y - 3.5, 7, 3, 'cream', 3); R(144.3, y - 2.6, 5.4, 0.5, 'red', 2); R(144.3, y - 1.6, 4, 0.5, 'ink', 2); }      // a fire bucket on its hook, a little sign
    else if (kind === 'chair') { g.poly([[139, y + 12], [149, y + 9], [150, y + 11], [140, y + 14]], 'wood', 2); g.line(141, y + 12, 139.5, y + 5, 'wood', 1, 0.8); g.line(147.5, y + 10, 146, y + 3.5, 'wood', 1, 0.8); R(139, y + 4, 8.5, 1.2, 'wood', 3); }      // a chair knocked over
  }
  const END = ['', 'window', 'mirror', 'window', 'boarded', 'arch', 'portrait', 'window', 'clock', 'arch', 'door', 'mirror', 'boarded'];
  function endWall(g, f, y, R) {
    const kind = END[f], fl = Math.floor, wx = g.wx, wy = g.wy, glass = (px, py) => (hash(fl(wx(px)) * 7 + fl(wy(py)) * 13, 9) > 0.985 ? 4 : wy(py) - y < -6 ? 3 : wy(py) - y < 0 ? 2 : 1);
    const frameW = (x0, y0, w, h) => R(x0, y0, w, h, 'wood', (px, py) => (g.left(px, x0) || g.top(py, y0) ? 1 : 3));
    if (kind === 'window' || kind === 'boarded') {
      R(124, y - 16, 28, 2, 'wood', (px, py) => (g.top(py, y - 16) ? 4 : 2)); frameW(124, y - 14, 28, 24);
      R(126, y - 12, 24, 20, 'cloud', glass, 1); R(126, y - 2, 24, 1, 'wood', 1); R(137, y - 12, 1, 20, 'wood', 1);
      R(122, y + 10, 32, 2, 'cream', (px, py) => (g.top(py, y + 10) ? 4 : 2));
      if (kind === 'boarded') [[y - 11, 1.5], [y - 4, -1.2], [y + 3, 0.8]].forEach(([by, sk]) => { g.poly([[124, by], [152, by - sk * 2], [152, by - sk * 2 + 4], [124, by + 4]], 'plank', (px, py) => (wy(py) < by + 0.8 - sk * (wx(px) - 124) / 14 ? 4 : 2)); R(126, by + 1.5, 1, 1, 'rock', 4); R(149, by + 1.5 - sk * 2, 1, 1, 'rock', 4); });
    } else if (kind === 'arch') {
      g.ell(138, y - 7, 14, 10, 'wood', 3); R(124, y - 7, 28, 17, 'wood', (px, py) => (g.left(px, 124) ? 1 : 3));
      g.ell(138, y - 7, 12, 8.5, 'cloud', glass, 0, 1); R(126, y - 7, 24, 15, 'cloud', glass, 1);
      R(137.5, y - 15.5, 1, 23, 'wood', 1); R(126, y - 1, 24, 1, 'wood', 1); [-1, 1].forEach((d) => g.line(138, y - 7, 138 + d * 11, y - 12, 'wood', 1, 0.6));
      R(122, y + 10, 32, 2, 'cream', (px, py) => (g.top(py, y + 10) ? 4 : 2));
    } else if (kind === 'mirror') {      // a gilt oval mirror that shows nothing of who stands before it; a console under it
      g.ell(138, y - 4, 10, 12.5, 'gold', (px, py, nx, ny) => (nx - ny > 0.5 ? 4 : nx - ny < -0.6 ? 1 : 2)); g.ell(138, y - 4, 8.2, 10.6, 'cloud', (px, py, nx, ny) => (Math.abs(nx * 0.8 + ny + 0.3) < 0.12 ? 5 : Math.abs(nx * 0.8 + ny + 0.6) < 0.06 ? 4 : ny < -0.3 ? 3 : 2));      // the glass: pale, empty
      g.ell(138, y - 16.5, 2.4, 1.6, 'gold', 3);
      R(127, y + 3, 22, 2, 'wood', (px, py) => (g.top(py, y + 3) ? 4 : 2)); R(129, y + 5, 1.5, 6, 'wood', 1); R(145.5, y + 5, 1.5, 6, 'wood', 1); R(135, y + 0.5, 3, 2.5, 'sp1', 2); R(136, y - 1.5, 1, 2, 'leaf', 3);
    } else if (kind === 'portrait') {      // a lady in oils, too pale, watching the landing
      R(125, y - 16, 26, 23, 'gold', (px, py) => (g.left(px, 125) || g.top(py, y - 16) ? 4 : g.right(px, 125, 26) || g.bot(py, y - 16, 23) ? 1 : 2)); R(127, y - 14, 22, 19, 'ink', (px, py) => (wy(py) < y - 8 ? 1 : 2));
      g.ell(138, y + 3, 9, 5, 'wine', 1); g.ell(138, y - 6, 6, 7, 'wood', 0); g.ell(138, y - 5, 3.6, 4.6, 'cream', (px, py, nx, ny) => (nx > 0.3 ? 3 : 2)); R(136, y - 6, 1, 1, 'ink', 0); R(139, y - 6, 1, 1, 'ink', 0); R(137, y - 2.5, 2.5, 0.6, 'red', 1);
      R(134, y + 9, 8, 2, 'gold', 3);
    } else if (kind === 'door') {      // a service door left ajar on the dark
      R(126, y - 16, 24, 27, 'wood', (px, py) => (g.top(py, y - 16) ? 4 : 2)); R(128, y - 14, 20, 25, 'deep', 0);
      R(128, y - 14, 15, 25, 'wood', (px, py) => (g.left(px, 128) || g.top(py, y - 14) ? 3 : g.right(px, 128, 15) ? 1 : 2)); R(130, y - 12, 11, 9, 'wood', (px, py) => (g.left(px, 130) || g.top(py, y - 12) ? 1 : 3)); R(130, y - 1, 11, 9, 'wood', (px, py) => (g.left(px, 130) || g.top(py, y - 1) ? 1 : 3));
      R(141, y - 1, 1.5, 1.5, 'gold', 4); R(132, y - 9, 7, 2.5, 'cream', 3); R(126, y + 11, 24, 1, 'wood', 4);
    } else if (kind === 'clock') {      // a tall case clock, stopped (its pendulum still swings)
      R(131, y - 13, 14, 24, 'wood', (px, py) => (g.left(px, 131) ? 4 : g.right(px, 131, 14) ? 1 : 2)); g.ell(138, y - 13, 8, 4, 'wood', 3); R(130, y + 9, 16, 2, 'wood', 3); g.ell(138, y - 17.5, 1.5, 1.5, 'gold', 4);
      g.ell(138, y - 9, 5, 5, 'gold', 3); g.ell(138, y - 9, 4, 4, 'cream', 4); g.line(138, y - 9, 140.5, y - 9, 'ink', 0, 0.6); g.line(138, y - 9, 138.5, y - 12, 'ink', 0, 0.6);
      R(134, y - 2, 8, 10, 'deep', 1);
    }
  }
  // ---------- the far side of the atrium: seen across the void through the open shaft, smaller and slower (parallax), hazy and cool ----------
  const FPF = 0.45, FX0 = 60, FX1 = 320, FY0 = WY0 - 620, FY1 = WY1 + 620;      // how much smaller and slower it is; its extent in world units
  const FARW = [[12, 10], [8, 6], [4, 2]].map(([ft, fb]) => ({ x0: 150, x1: 242, top: fy(ft) - 21, bot: fy(fb) + 13 }));      // the atrium's great windows, three storeys each      // its tall arched windows, two floors high
  function buildFar(Kb) {      // the end wall of the atrium, far behind the shaft: plaster and pilasters, and three great arched windows on the night
    const BW = Math.round((FX1 - FX0) * Kb), BH = Math.round((FY1 - FY0) * Kb), wb = Buf(BW, BH, true), g = kit(wb, -FX0 * Kb, -FY0 * Kb, Kb);
    const R = (x, y, w, h, ramp, sh, em) => g.rect(x, y, w, h, ramp, sh, 0, em), wx = g.wx, wy = g.wy, fl = Math.floor;
    R(FX0, FY0, FX1 - FX0, 77 - FY0, 'skyA', (px, py) => (wy(py) < 20 ? 1 : 2), 1);      // the night over the glass roof
    for (let k = 0; k < 60; k++) R(FX0 + hash(k, 161) * (FX1 - FX0), FY0 + 500 + hash(k, 162) * 180, 1, 1, 'white', hash(k, 163) > 0.6 ? 5 : 3, 1);
    { const top = fy(NF) - 23; for (let py = Math.round(g.Y(top - 40)); py < Math.round(g.Y(top)); py++) { const v = (wy(py) - (top - 40)) / 40; for (let px = 0; px < BW; px++) { const u = Math.abs(wx(px) - 196) / 130; if (v < u * u * 0.9) continue; const rib = fl(wx(px) - 196 + 400) % 16 === 0 || fl(wy(py)) % 10 === 0; wb.put(px, py, rib ? 'ink' : 'moonsky', rib ? 1 : v < 0.5 ? 3 : 4, 0, rib ? 0 : 1); } }      // the glass roof: a shallow vault of panes and iron ribs
      g.ell(232, top - 26, 6, 6, 'cream', (px, py, nx, ny) => (nx * 0.6 - ny * 0.6 > -0.2 ? 5 : 4), 0, 1); }      // the moon through the glass
    R(FX0, fy(NF) - 23, FX1 - FX0, fy(0) + 23 - (fy(NF) - 23), 'cream', 2);      // the end wall: plaster
    for (let f = 0; f <= NF; f += 2) { const y = fy(f) + 17; R(FX0, y, FX1 - FX0, 2.4, 'cream', (px, py) => (g.top(py, y) ? 3 : 1)); }      // a string course every second floor
    for (const bx of [86, 126, 266, 306]) R(bx - 4, fy(NF) - 23, 8, fy(0) + 23 - (fy(NF) - 23), 'cream', (px) => { const c = wx(px) - bx + 4; return c < 1.2 ? 3 : c > 6.8 ? 1 : c > 3.5 && c < 4.5 ? 1 : 2; });      // tall pilasters
    FARW.forEach((w, k) => { const cx = (w.x0 + w.x1) / 2, rr = (w.x1 - w.x0) / 2, sp = w.top + rr;      // the great windows: sky, the city's roofs and lit windows, the moon in the top one
      g.ell(cx, sp, rr + 3, rr + 3, 'cream', (px, py, nx, ny) => (ny < -0.3 && nx < 0 ? 3 : 1)); R(w.x0 - 3, sp, w.x1 - w.x0 + 6, w.bot - sp + 3, 'cream', (px) => (g.left(px, w.x0 - 3) ? 3 : g.right(px, w.x0 - 3, w.x1 - w.x0 + 6) ? 1 : 1));
      const sky = (px, py) => { const v = (wy(py) - w.top) / (w.bot - w.top); return hash(fl(wx(px)) * 7 + fl(wy(py)) * 13, 19 + k) > 0.985 && v < 0.4 ? 5 : v < 0.15 ? 2 : v < 0.45 ? 3 : 4; };
      g.ell(cx, sp, rr, rr, 'moonsky', sky, 0, 1); R(w.x0, sp, w.x1 - w.x0, w.bot - sp, 'moonsky', sky, 1);
      for (let px = Math.round(g.X(w.x0)); px < Math.round(g.X(w.x1)); px++) { const xx = wx(px), roof = 14 + fbm(xx * 0.06 + k * 5, 7) * 16 + (fl(xx / 9) % 3) * 3; for (let py = Math.round(g.Y(w.bot - roof)); py < Math.round(g.Y(w.bot)); py++) { const lit = fl(xx * 1.2) % 3 === 1 && fl(wy(py) * 0.6) % 3 === 1 && hash(fl(xx * 1.2) * 31 + fl(wy(py) * 0.6) * 7, 23 + k) > 0.7; wb.put(px, py, lit ? 'fire' : 'hill', lit ? 2 : 1, 0, 1); } }
      if (k === 0) { g.ell(cx + 22, sp - 6, 8, 8, 'cream', (px, py, nx, ny) => (nx * 0.6 - ny * 0.6 > -0.2 ? 5 : 4), 0, 1); g.ell(cx + 19.5, sp - 8, 2, 1.6, 'cream', 3, 0, 1); }
      for (let mx = w.x0 + rr / 3; mx < w.x1 - 1; mx += rr / 3) R(mx - 0.6, sp - Math.sqrt(Math.max(0, rr * rr - (mx - cx) * (mx - cx))), 1.2, w.bot - sp + Math.sqrt(Math.max(0, rr * rr - (mx - cx) * (mx - cx))), 'ink', 2);      // mullions (look 9: a step lighter, so the cage stands out)
      for (let ty = sp; ty < w.bot - 2; ty += 16) R(w.x0, ty, w.x1 - w.x0, 1.1, 'ink', 3);      // transoms
      for (let a = 0.26; a < 3; a += 0.52) g.line(cx, sp, cx + Math.cos(a) * rr, sp - Math.sin(a) * rr, 'ink', 3, 1);      // the fan of the arch
      g.ell(cx, sp, 4, 4, 'ink', 1);
      [[w.x0 - 15, 1], [w.x1 + 3, -1]].forEach(([dx, sd]) => { for (let py = Math.round(g.Y(w.top - 6)); py < Math.round(g.Y(w.bot + 8)); py++) { const v = (wy(py) - w.top + 6) / (w.bot - w.top + 14), bulge = Math.sin(v * Math.PI) * 3 * (v > 0.75 ? 1.6 : 1); for (let px = Math.round(g.X(dx - (sd < 0 ? 0 : bulge))); px < Math.round(g.X(dx + 12 + (sd > 0 ? 0 : bulge))); px++) { const u = (wx(px) - dx) / 12, fold = Math.sin(u * 11 + v * 2) > 0.35; wb.put(px, py, 'wine', fold ? 3 : (sd > 0 ? u > 0.5 : u < 0.5) ? 2 : 1); } } R(dx - 1, w.top - 8, 14, 2, 'gold', 3); }); });      // velvet drapes either side, gathered low
    // between and below the great windows the hotel lives on: a lit gallery on the ninth floor, the great clock on the fifth, the ballroom's tall doors at the foot of the atrium
    const arch = (cx, yt, yb, hw, s0) => { const sp = yt + hw; g.ell(cx, sp, hw + 1.8, hw + 1.8, 'cream', (px, py, nx, ny) => (nx < -0.2 && ny < 0 ? 3 : 1)); R(cx - hw - 1.8, sp, 2 * hw + 3.6, yb - sp, 'cream', (px) => (g.left(px, cx - hw - 1.8) ? 3 : 1));
      const gl = (px, py) => { const v = (wy(py) - yt) / (yb - yt); return v < 0.3 ? s0 : v < 0.72 ? s0 + 1 : s0 + 2; }; g.ell(cx, sp, hw, hw, 'dawnB', gl, 0, 1); R(cx - hw, sp, 2 * hw, yb - sp, 'dawnB', gl, 1);
      R(cx - 0.45, yt, 0.9, yb - yt, 'ink', 2, 1); R(cx - hw, sp, 2 * hw, 0.8, 'ink', 2, 1); for (let ty = sp + 9; ty < yb - 3; ty += 9) R(cx - hw, ty, 2 * hw, 0.7, 'ink', 2, 1); };
    const glow = (cx, cy, r1, r2) => { for (let py = Math.round(g.Y(cy - r2)); py < Math.round(g.Y(cy + r2)); py++) for (let px = Math.round(g.X(cx - r2)); px < Math.round(g.X(cx + r2)); px++) { if (px < 0 || px >= BW || py < 0 || py >= BH) continue; const i = py * BW + px, d = Math.hypot(wx(px) - cx, wy(py) - cy); if (d < r2 && !wb.EM[i] && wb.R[i] >= 0) wb.S[i] = Math.min(5, wb.S[i] + (d < r1 ? 2 : 1)); } };      // lamplight on the plaster, in two clean rings
    const wallLamp = (cx, cy) => { glow(cx, cy + 1, 5, 10); R(cx - 0.4, cy - 4, 0.8, 2.4, 'ink', 2, 1); R(cx - 1.8, cy - 1.8, 3.6, 0.8, 'gold', 3, 1); R(cx - 1.4, cy - 1, 2.8, 3.6, 'fire', (px) => (Math.abs(wx(px) - cx) < 0.6 ? 5 : 4), 1); R(cx - 1.8, cy + 2.6, 3.6, 0.8, 'gold', 2, 1); };
    { const yb = fy(9) + 15;      // the gallery: three lit doors behind a balustrade
      [166, 196, 226].forEach((cx) => arch(cx, yb - 31, yb, 7, 2)); [181, 211].forEach((cx) => wallLamp(cx, yb - 18));
      R(146, yb - 7, 100, 1.3, 'cream', 4); for (let bx = 147; bx < 246; bx += 3) R(bx, yb - 5.7, 1, 5.7, 'cream', 2); R(144, yb, 104, 2.4, 'cream', (px, py) => (g.top(py, yb) ? 4 : 1)); }
    { const cx = 196, cy = fy(5) - 3;      // the great clock (its hands are drawn each frame: they tell how much night is left)
      g.ell(cx, cy, 18, 18, 'cream', (px, py, nx, ny) => (nx + ny < -0.5 ? 4 : nx + ny > 0.6 ? 1 : 2)); g.ell(cx, cy, 15, 15, 'cream', (px, py, nx, ny) => (nx * nx + ny * ny > 0.86 ? 3 : 4), 0, 1);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r0 = k % 3 === 0 ? 10.5 : 12; g.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * 13.6, cy + Math.sin(a) * 13.6, 'ink', 2, k % 3 === 0 ? 1.1 : 0.6, 0, 1); }
      [166, 226].forEach((lx) => wallLamp(lx, cy)); }
    { const yb = fy(0) + 17;      // the ballroom at the foot of the atrium: three tall doors full of light, people behind the glass, palms between them
      [166, 196, 226].forEach((cx, k) => { arch(cx, yb - 58, yb, 10, 3);
        [[-5, 0], [1.5, 1], [5.5, 0]].forEach(([dx, q], j) => { if ((k + j) % 3 === 2) return; const hx = cx + dx + (k - 1), hh = 9 + ((k * 3 + j * 5) % 4); R(hx - 1.6, yb - hh, 3.2, hh, 'ink', 2, 1); g.ell(hx, yb - hh - 1.6, 1.5, 1.7, 'ink', 2, 0, 1); if (q) R(hx - 2.2, yb - hh - 3.4, 4.4, 0.8, 'ink', 2, 1); }); });      // (dark shapes against the light: guests who are not going to bed)
      [181, 211].forEach((cx) => { R(cx - 2.4, yb - 7, 4.8, 7, 'wood', (px) => (wx(px) < cx - 1.4 ? 3 : 1)); [-3, -1.5, 0, 1.5, 3].forEach((d, k) => g.poly([[cx, yb - 7], [cx + d * 2.6, yb - 20 - (2 - Math.abs(d)) * 3], [cx + d * 3.2 + (d >= 0 ? 2 : -2), yb - 13]], 'lily', k % 2 ? 3 : 2)); wallLamp(cx, yb - 36); });
      glow(196, yb - 20, 44, 66); }
    R(FX0, fy(0) + 23, FX1 - FX0, FY1 - fy(0) - 23, 'stone', (px, py) => (fl(wy(py)) % 9 === 0 ? 1 : 2));      // under the lobby: the foundations, in the haze
    FARW.forEach((w) => { const len = 120; for (let py = Math.round(g.Y(w.top + 20)); py < Math.round(g.Y(w.bot + len)); py++) { const d = wy(py) - (w.top + 20), x0 = w.x0 + 4 - d * 0.42, x1 = w.x1 - 4 - d * 0.42 + Math.min(d, 50) * 0.25; if (d < 0) continue; const fade = d > len * 0.6 ? 1 : 0;
      for (let px = Math.max(0, Math.round(g.X(x0))); px < Math.min(BW, Math.round(g.X(x1))); px++) { const i = py * BW + px; if (wb.EM[i] || wb.R[i] < 0) continue; const u = (wx(px) - x0) / (x1 - x0), edge = u < 0.1 || u > 0.9; wb.S[i] = Math.min(5, wb.S[i] + (edge || fade ? 1 : 2)); } } });      // moonlight slanting down from the windows (clean steps, no dither)
    return { Kb, BW, BH, wb };
  }
  // ---------- the start: the hotel's front at night in the rain (the title picture); when the night starts it opens down the middle like a doll's house ----------
  function buildFacade(H, mode) {      // drawn in screen space: the hotel's red-brick front between darker neighbours, the street above the words at the bottom. mode: 'night' (the title), 'dawn' (a night seen through to first light), 'dark' (it got in: every window dark but one)
    const fbF = Buf(W, H, true), g = kit(fbF, 0, 0, 1), R = (x, y, w, hh, ramp, sh) => g.rect(x, y, w, hh, ramp, sh, 0, 1), fl = Math.floor, dawnM = mode === 'dawn', darkM = mode === 'dark';
    const TOP = 200, ST = H - 168, GF = Math.round(Math.max(30, (ST - TOP) * 0.1)), SH = (ST - GF - TOP) / NF, X0 = 64, X1 = 296, BAY0 = 157, BAY1 = 203;      // roof line, street line, ground floor, storey height, the front's sides, the middle bay
    if (dawnM) {      // first light: violet overhead, rose, then gold at the roofs; long clouds lit from below; the sun coming up behind the house on the left
      R(0, BY, W, ST + 4 - BY, 'dawnB', (px, py) => { const d = ST - py; return d > 440 ? 0 : d > 390 ? 1 : d > 345 ? 2 : d > 305 ? 3 : d > 265 ? 4 : 5; }); R(0, BY, W, Math.max(0, ST - 500 - BY), 'dawnA', (px, py) => (ST - py > 560 ? 3 : 5));
      [[70, 505, 60, 3, 1], [250, 478, 80, 3.5, 2], [300, 452, 50, 2.5, 2], [120, 430, 70, 3, 3], [210, 520, 40, 2.5, 1]].forEach(([cx, d, rw, rh, sh]) => { g.ell(cx, ST - d, rw, rh, 'dawnB', sh + 1, 0, 1); g.ell(cx + 6, ST - d - 1.5, rw * 0.7, rh * 0.6, 'dawnA', 5, 0, 1); });
      { const sx = 30, sy = ST - 302; g.ell(sx, sy, 34, 34, 'dawnB', 5, 0, 1); g.ell(sx, sy, 22, 22, 'fire', 4, 0, 1); g.ell(sx, sy, 13, 13, 'fire', 5, 0, 1); }
    } else {
      R(0, BY, W, ST + 4 - BY, 'skyA', (px, py) => (py < BY + 60 ? 1 : py < ST - 200 ? 2 : 3));      // the night behind (the title's sky above stays the hotel's own)
      for (let k = 0; k < 70; k++) R(hash(k, 171) * W, BY + 4 + hash(k, 172) * 150, 1, 1, 'white', hash(k, 173) > 0.6 ? 5 : 3);
      g.ell(326, BY + 104, 15, 15, 'skyB', 1, 0, 1); g.ell(326, BY + 104, 11, 11, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); g.ell(322, BY + 101, 2.4, 2, 'cream', 3, 0, 1);      // the moon over the neighbours
    }
    // the neighbours: lower, darker, a few lit windows, water tanks on their roofs
    [[0, 58, ST - 300], [302, 360, ST - 250]].forEach(([a, b, top], k) => { const nr = dawnM ? 'dawnA' : 'hill';
      R(a, top, b - a, ST - top, nr, (px, py) => (dawnM ? (py < top + 2 ? 5 : k === 1 && px < a + 3 ? 5 : k === 0 ? 1 : 3) : py < top + 2 ? 3 : 1));
      for (let wx = a + 5; wx < b - 6; wx += 11) for (let wy = top + 10; wy < ST - 12; wy += 15) { const lit = hash(wx * 3 + wy, 175 + k) > (dawnM ? 0.95 : 0.88); R(wx, wy, 6, 8, lit ? 'fire' : nr, lit ? 3 : dawnM ? (k === 0 ? 2 : 4) : 2); }
      R(a + 14, top - 18, 14, 14, 'wood', 1); R(a + 15, top - 22, 12, 4, 'wood', 2); R(a + 16, top - 4, 2, 4, 'ink', 1); R(a + 24, top - 4, 2, 4, 'ink', 1); if (dawnM && k === 0) R(a, top, b - a, 1, 'fire', 4); });      // (at dawn the left one stands against the sun: a gold line along its roof)
    // the mansard: slate, a copper crest, two chimneys, dormers; the middle one, larger, on a floor that is not there, burns red
    const MH = 26; for (let py = TOP - MH; py < TOP; py++) { const v = (py - TOP + MH) / MH, inset = (1 - v) * 12; for (let px = Math.round(X0 + inset); px < Math.round(X1 - inset); px++) fbF.put(px, py, 'ink', px % 7 === 0 ? 1 : v < 0.1 ? 4 : px > X1 - 40 ? 3 : 2, 0, 1); }
    R(X0 + 10, TOP - MH - 2, X1 - X0 - 20, 2.5, 'sp1', (px, py) => (py < TOP - MH - 1 ? 2 : 1));
    [[100, 'rose'], [258, 'rose']].forEach(([cx]) => { R(cx - 5, TOP - MH - 10, 10, 12, 'rose', (px) => (px > cx + 2 ? 3 : 2)); R(cx - 6, TOP - MH - 12, 12, 2.5, 'cream', 2); R(cx - 3, TOP - MH - 14, 2, 2, 'ink', 2); R(cx + 1, TOP - MH - 14, 2, 2, 'ink', 2); });
    [87, 133.5, 180, 226.5, 273].forEach((dx, k) => { const mid = k === 2, red = mid && !dawnM, z = mid ? 1.6 : 1, wd = 7 * z, hh = 13 * z, gw = 3.5 * z, gr = red ? 'red' : mid ? 'skyB' : dawnM ? 'dawnB' : 'skyB';
      for (let py = Math.round(TOP - hh - 7 * z); py < TOP - hh; py++) { const hw = (py - (TOP - hh - 7 * z)) * 1.2 + 1; R(dx - hw, py, hw * 2, 1, 'ink', py < TOP - hh - 7 * z + 1 ? 4 : 3); }      // a gable, a box, an arched window
      R(dx - wd, TOP - hh, wd * 2, hh, 'cream', (px) => (px < dx - wd + 1.5 ? 3 : px > dx + wd - 1.5 ? 1 : 2)); R(dx - gw, TOP - hh + 4 * z, gw * 2, hh - 5 * z, gr, red ? (darkM ? 5 : 4) : mid ? 1 : dawnM ? 2 : 1); g.ell(dx, TOP - hh + 4 * z, gw, gw, gr, red ? 5 : mid ? 2 : dawnM ? 3 : 2, 0, 1); R(dx - 0.5, TOP - hh + 1, 1, hh - 2, 'ink', 1);
      if (mid && darkM) { R(dx - 3.2, TOP - 10, 6.4, 9, 'ink', 0); g.ell(dx, TOP - 12.8, 2.8, 2.9, 'ink', 0, 0, 1); R(dx - 4.2, TOP - 15.4, 8.4, 1.1, 'ink', 0); R(dx - 2.7, TOP - 18, 5.4, 2.7, 'ink', 0); }      // it stands at that window, in its bowler, looking down
      if (red) { const rr = darkM ? 40 : 24; for (let py = TOP - MH - 12; py < TOP; py++) for (let px = Math.round(dx - rr); px <= dx + rr; px++) { const i = py * W + px, d = Math.hypot(px - dx, (py - TOP + 11) * 1.4); if (fbF.R[i] === RI.ink && fbF.S[i] > 0 && d < rr) { fbF.R[i] = RI.red; fbF.S[i] = d < rr * 0.6 ? 1 : 0; } } }
      if (mid && darkM) { R(dx - 1.9, TOP - 13.2, 1.2, 1.2, 'white', 5); R(dx + 0.8, TOP - 13.2, 1.2, 1.2, 'white', 5); } });      // its glow on the slate, in two clean steps
    // the storeys: red brick, moonlit on the right edge; stone quoins; a stone band every third floor; the middle bay stands out, a balcony on every floor
    R(X0, TOP, X1 - X0, ST - GF - TOP, 'rose', (px, py) => (dawnM ? (px > X1 - 3 ? 1 : px < X0 + 3 ? 4 : px >= BAY0 && px < BAY1 ? 3 : 2) : px > X1 - 3 ? 4 : px < X0 + 2 ? 1 : px >= BAY0 && px < BAY1 ? 3 : 2));
    for (let py = TOP, k = 0; py < ST - GF; py += 7, k++) { const long = k % 2 === 0; R(X0, py, long ? 9 : 5, 6, 'cream', 2); R(X1 - (long ? 9 : 5), py, long ? 9 : 5, 6, 'cream', 3); R(BAY0 - 1, py, long ? 5 : 3, 6, 'cream', 2); R(BAY1 + 1 - (long ? 5 : 3), py, long ? 5 : 3, 6, 'cream', 3); }      // quoins at the corners and on the bay
    const WIN = [87, 133.5, 180, 226.5, 273], ww = Math.min(9.5, SH * 0.3), wh = SH * 0.62;
    for (let f = NF; f >= 1; f--) { const y0 = TOP + (NF - f) * SH, yb = y0 + SH;
      if (f % 3 === 1) { R(X0 - 2, yb - 4, X1 - X0 + 4, 3, 'cream', (px, py) => (py < yb - 3 ? 4 : 2)); R(X0, yb - 1, X1 - X0, 1, 'rose', 0); }      // the band
      WIN.forEach((cx, k) => { const lit = !darkM && hash(f * 7 + k, 141) > (dawnM ? 0.9 : 0.72), cur = hash(f * 7 + k, 142), wt = y0 + SH * 0.18, wb2 = wt + wh, bay = k === 2, glr = lit ? 'fire' : dawnM ? 'dawnB' : 'skyB';
        g.ell(cx, wt + ww, ww + 1.5, ww + 1.5, 'cream', bay ? 3 : 2, 0, 1); R(cx - 1, wt - 1.6, 2, 2.4, 'cream', 4);      // the arch and its keystone
        const gl = (px, py) => { const u = (px - cx + ww) / (2 * ww), v = (py - wt) / wh; if (lit) return v < 0.55 ? 4 : 3; if (dawnM) return u + v * 0.5 < 0.5 && u + v * 0.5 > 0.3 ? 4 : v < 0.4 ? 2 : 1; return u + v * 0.5 < 0.45 && u + v * 0.5 > 0.32 ? 3 : v < 0.3 ? 2 : 1; };      // (at dawn the panes give the sky back)
        g.ell(cx, wt + ww, ww, ww, glr, gl, 0, 1); R(cx - ww, wt + ww, 2 * ww, wb2 - wt - ww, glr, gl);
        if (lit) { R(cx - ww, wt + 2, 2 + cur * 2.5, wh - 2, 'wine', 2); R(cx + ww - 2 - cur * 2.5, wt + 2, 2 + cur * 2.5, wh - 2, 'wine', 2); if (cur > 0.6) { R(cx - 1 + cur * 2, wt + wh * 0.45, 3.5, wh * 0.55, 'ink', 1); g.ell(cx + 0.7 + cur * 2, wt + wh * 0.38, 1.9, 2.1, 'ink', 1, 0, 1); } }      // curtains; now and then a figure at the glass
        R(cx - 0.5, wt, 1, wh, 'ink', 1); R(cx - ww, wt + wh * 0.45, 2 * ww, 1, 'ink', 1); R(cx - ww - 2, wb2, 2 * ww + 4, 2, 'cream', (px, py) => (py < wb2 + 1 ? 4 : 2)); R(cx - ww - 1, wb2 + 2, 2 * ww + 2, 1, 'rose', 1);      // mullions, the sill and its shadow
        if (bay || f % 3 === 0) { R(cx - ww - 3, wb2 - 5, 2 * ww + 6, 1.2, 'ink', 3); for (let bx = cx - ww - 2.5; bx < cx + ww + 3; bx += 2.5) R(bx, wb2 - 4, 0.8, 4, 'ink', 2); R(cx - ww - 3, wb2 + 0.5, 2 * ww + 6, 1, 'ink', 2); } }); }      // wrought-iron balconies: the bay on every floor, the rest every third
    if (darkM) for (let py = TOP; py < TOP + SH * 3.2; py++) for (let px = 180 - 50; px <= 180 + 50; px++) { const i = py * W + px, d = Math.hypot((px - 180) * 0.9, (py - TOP) * 0.62); if (d < 44 && (fbF.R[i] === RI.rose || fbF.R[i] === RI.cream)) { fbF.R[i] = RI.red; fbF.S[i] = Math.min(4, (d < 24 ? 2 : 1) + (fbF.S[i] >= 3 ? 1 : 0)); } }      // its window's red on the brick beneath it, in two clean steps
    // the sign that runs down the corner: HOTEL in bulbs
    { const sx = X1 - 2, sy = TOP + 14, LET = { H: '1000110001100011111110001100011000110001', O: '0111010001100011000110001100011000101110', T: '1111100100001000010000100001000010000100', E: '1111110000100001111010000100001000011111', L: '1000010000100001000010000100001000011111' };
      R(sx, sy - 4, 18, 5 * 19 + 6, 'ink', (px, py) => (px < sx + 1 || py < sy - 3 ? 3 : 1)); R(sx - 4, sy + 10, 4, 2, 'ink', 2); R(sx - 4, sy + 80, 4, 2, 'ink', 2);
      'HOTEL'.split('').forEach((ch, k) => { const m = LET[ch]; for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) if (m[j * 5 + i] === '1') { const bx = sx + 3.5 + i * 2.4, by = sy + k * 19 + j * 2.1, dead = darkM || (ch === 'T' && j > 4); R(bx, by, 1.6, 1.6, 'gold', dead ? 1 : dawnM ? 3 : 5); } }); }      // (the T's foot has burnt out; by day the bulbs are off; when it is in, all are dead)
    // the ground floor: rusticated stone, the doors lit, a canopy, two lamps, the wet street below
    { const y0 = ST - GF, dr = darkM ? 'skyB' : 'fire'; R(X0 - 6, y0, X1 - X0 + 12, GF, 'cream', (px, py) => ((py - y0) % 6 === 0 ? 1 : (px + (fl((py - y0) / 6) % 2) * 12) % 24 === 0 ? 1 : 2));
      const dw = 28, dh = GF - 4; g.ell(180, ST - dh + dw / 2, dw / 2 + 3, dw / 2 + 3, 'cream', 3, 0, 1); g.ell(180, ST - dh + dw / 2, dw / 2, dw / 2, dr, darkM ? 2 : (px, py, nx, ny) => (ny < -0.2 ? 5 : 4), 0, 1); R(180 - dw / 2, ST - dh + dw / 2, dw, dh - dw / 2, dr, darkM ? 1 : (px, py) => (Math.abs(px - 180) < 1 ? 2 : py > ST - 6 ? 3 : 4));
      R(172, ST - dh + 6, 2, dh - 6, 'ink', 1); R(186, ST - dh + 6, 2, dh - 6, 'ink', 1); R(178.5, ST - dh + 9, 3, dh - 9, 'ink', 1);      // the revolving door's leaves against the light
      R(146, y0 - 6, 68, 7, 'wine', (px, py) => (py < y0 - 5 ? 4 : 2)); for (let cx = 148; cx < 213; cx += 3) R(cx, y0 + 1, 1.5, 2.2, 'gold', 4);      // the canopy and its fringe
      [[72, 136], [224, 288]].forEach(([a, b]) => { for (let cx = a; cx < b - 10; cx += 22) { R(cx, y0 + 6, 18, GF - 12, dr, darkM ? 1 : (px, py) => (py < y0 + 12 ? 4 : 3)); R(cx + 8.5, y0 + 6, 1, GF - 12, 'ink', 1); } });      // the bar and the lounge, lit
      [[124], [236]].forEach(([lx]) => { R(lx - 1, ST - 34, 2, 34, 'ink', 2); g.ell(lx, ST - 37, 3.4, 3.8, dawnM ? 'cream' : 'fire', dawnM ? 3 : (px, py, nx, ny) => (ny < 0 ? 5 : 4), 0, 1); R(lx - 3.5, ST - 42, 7, 1.5, 'ink', 2); }); }      // two street lamps (out by day)
    if (!dawnM) for (let py = ST - GF - Math.round(SH * 1.5); py < ST; py++) for (let px = X0 - 6; px < X1 + 6; px++) { const i = py * W + px; if (px < 0 || px >= W || fbF.R[i] < 0 || fbF.R[i] === RI.fire || fbF.R[i] === RI.skyB || fbF.R[i] === RI.gold) continue; const d = Math.min(Math.hypot(px - 124, (py - ST + 37) * 1.3), Math.hypot(px - 236, (py - ST + 37) * 1.3), darkM ? 1e9 : Math.hypot(px - 180, (py - ST + 10) * 0.9)); if (d < 46) fbF.S[i] = Math.min(5, fbF.S[i] + 1); }      // the lamps' and the doors' warm light on the stone: one clean step
    R(0, ST, W, H - ST, 'stone', (px, py) => (dawnM ? (py < ST + 2 ? 4 : 2) : py < ST + 2 ? 3 : 1));      // the pavement, wet
    for (const [cx, w2] of (darkM ? [[124, 8], [236, 8]] : [[180, 30], [124, 8], [236, 8], [104, 50], [256, 50]])) for (let k = 0; k < 6; k++) R(cx - w2 / 2 + hash(k, cx) * 3, ST + 4 + k * 4, w2 * (1 - k * 0.14), 1, 'fire', k < 2 ? 3 : 2);      // the lights' reflections broken in the wet
    if (darkM) for (let k = 0; k < 6; k++) R(180 - 5 + hash(k, 177) * 3, ST + 4 + k * 4, 10 * (1 - k * 0.12), 1, 'red', k < 2 ? 3 : 2);      // and one red one
    if (dawnM) for (let k = 0; k < 5; k++) R(20 + hash(k, 178) * 30, ST + 5 + k * 5, 300 - k * 30, 1, 'dawnB', k < 2 ? 3 : 2);      // the morning sky in the wet street
    fbF.TOP = TOP; fbF.ST = ST;
    return fbF;
  }
  // ---------- the hotel, built once per scale ----------
  function* buildWorldG(K, cxLo, cxHi) {      // the whole hotel at one scale; a generator that pauses after each floor
    const lo = cxLo === undefined ? Math.min(180, CAMX2) : cxLo, hi = cxHi === undefined ? Math.max(180, CAMX2) : cxHi;
    const OX = K > 1.5 ? Math.max(0, Math.floor(lo - 180 / K - 8)) : 0, XE = K > 1.5 ? Math.min(W, Math.ceil(hi + 180 / K + 8)) : W;      // the close scales keep only what the camera can reach
    const BW = Math.round((XE - OX) * K), BH = Math.round((WY1 - WY0) * K), wb = Buf(BW, BH, true), g = kit(wb, -OX * K, -WY0 * K, K);
    const R = (x, y, w, h, ramp, sh, em) => g.rect(x, y, w, h, ramp, sh, 0, em), wx = g.wx, wy = g.wy, fl = Math.floor;
    // the night above the roof line and the street below the lobby
    R(0, WY0, W, 72 - WY0, 'skyA', (px, py) => { const v = (wy(py) - WY0) / (72 - WY0); return v < 0.4 ? 1 : v < 0.7 ? 2 : 3; }, 1);
    for (let k = 0; k < 60; k++) { const x = hash(k, 61) * 359, y = WY0 + hash(k, 62) * (72 - WY0 - 8); if (y < 60) R(x, y, 1, 1, 'white', hash(k, 63) > 0.7 ? 5 : 3, 1); }
    { const mx = 300, my = WY0 + (72 - WY0) * 0.42; g.ell(mx, my, 13, 13, 'skyB', 1, 0, 1); g.ell(mx, my, 9, 9, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); g.ell(mx - 3, my - 2, 2, 1.6, 'cream', 3, 0, 1); }
    R(0, 640, W, WY1 - 640, 'stone', (px, py) => { const d = wy(py) - 640; return d < 2 ? 4 : d < 14 ? 2 : fl(d) % 9 === 0 ? 2 : 1; }, 1);
    R(0, 654, W, 2, 'rock', 3, 1); R(0, 700, W, WY1 - 700, 'deep', (px, py) => (fl(wy(py)) % 11 === 0 ? 2 : 1), 1);
    // the roof slab over the top corridor, and the ground under the lobby
    R(0, 72, W, fy(NF) - 17 - 72, 'stone', (px, py) => (fl(wy(py)) % 4 === 0 ? 1 : 2), 1);
    R(0, fy(0) + 17, W, 640 - fy(0) - 17, 'stone', (px, py) => (g.top(py, fy(0) + 17) ? 3 : fl(wy(py)) % 5 === 0 ? 1 : 2), 1);
    { const pt = fy(0) + 17; R(SX0, pt, SX1 - SX0, 22, 'deep', (px, py) => (wy(py) > pt + 20 ? 2 : 1), 1); R(SX0 - 2, pt, 2, 22, 'stone', 3, 1); R(SX1, pt, 2, 22, 'stone', 1, 1);      // the lift pit under the lobby: two buffer springs, oil on the floor
      [CARX + 12, CARX + CARW - 12].forEach((bx) => { R(bx - 4, pt + 19, 8, 2, 'rock', 2, 1); for (let k = 0; k < 6; k++) g.line(bx - 3, pt + 18 - k * 2.4, bx + 3, pt + 16.8 - k * 2.4, 'rock', k % 2 ? 2 : 3, 0.8, 0, 1); R(bx - 4, pt + 3, 8, 1.5, 'rock', 4, 1); });
      g.ell(SX0 + 36, pt + 20.5, 14, 1.2, 'ink', 2, 0, 1); }
    // the outer walls: brick
    const brick = (px, py) => { const yy = fl(wy(py)), r = yy % 6, c = (fl(wx(px)) + (fl(yy / 6) % 2) * 7) % 14; return r === 5 ? 0 : c === 13 ? 0 : wx(px) > 352 ? 2 : 1; };
    R(0, 72, 12, fy(0) + 17 - 72, 'wood', brick, 1); R(352, 72, 8, fy(0) + 17 - 72, 'wood', brick, 1);
    for (let f = 0; f <= NF; f++) {
      const y = fy(f), lobby = f === 0;
      // the slab between this floor and the one above: a stone edge, a dark underside
      const slab = (x0, x1) => R(x0, y - 23, x1 - x0, 6, 'ink', (px, py) => (g.top(py, y - 23) ? 1 : g.bot(py, y - 23, 6) ? 2 : 0), 1);
      if (f === 6) { slab(12, 44); slab(122, LX0); } else slab(12, f === 0 ? SX0 : LX0); slab(SX1, 352);
      // the corridor: wallpaper with a sparse motif, a dado rail, panelled wainscot, a carpet with a gold border
      const paperR = lobby ? 'rose' : f % 3 === 0 ? 'velvet' : f % 3 === 1 ? 'paper' : 'rose';
      R(CX0, y - 17, GX - CX0, 21, paperR, (px, py) => { const r = fl(wy(py) - (y - 17)), c = fl(wx(px) - CX0); if (r === 0) return 3; if (r === 1) return 1; const m = ((c + (fl(r / 8) % 2) * 8) % 16), q = r % 8; return (m === 4 && (q === 3 || q === 5)) || ((m === 3 || m === 5) && q === 4) ? 1 : 2; });
      R(CX0, y + 4, GX - CX0, 2, 'wood', (px, py) => (g.top(py, y + 4) ? 4 : 2));
      R(CX0, y + 6, GX - CX0, 5, 'wood', (px, py) => { const c = fl(wx(px) - CX0) % 12; return c === 0 ? 1 : c === 1 ? 3 : g.bot(py, y + 6, 5) ? 1 : 2; });
      R(CX0, y + 11, GX - CX0, 6, 'wine', (px, py) => { const r = fl(wy(py) - (y + 11)), e = Math.min(wx(px) - CX0, GX - wx(px)); return g.top(py, y + 11) ? 0 : e < 3 ? 1 : e >= 4 && e < 5 ? 3 : ((fl(wx(px)) + r * 3) % 9 === 0 && r > 1) ? 2 : 1; });
      if (lobby) {      // the lobby: marble underfoot, the desk, a palm, a chandelier
        R(CX0, y + 11, GX - CX0, 6, 'rock', (px, py) => (g.top(py, y + 11) ? 4 : g.bot(py, y + 11, 6) ? 2 : (fl(wx(px)) + fl(wy(py) - y - 11) * 7) % 31 === 0 ? 4 : 3));
        R(CX0, y + 11, 44, 6, 'wine', (px, py) => (g.top(py, y + 11) ? 2 : wx(px) < CX0 + 3 || wx(px) > CX0 + 41 ? 1 : 2));
        R(24, y - 2, 40, 13, 'wood', (px, py) => (g.top(py, y - 2) ? 4 : wx(px) > 58 ? 3 : fl(wx(px) - 24) % 10 === 0 ? 1 : 2)); R(26, y - 4, 36, 2, 'wood', 5); R(30, y - 10, 8, 6, 'gold', (px, py) => (wy(py) < y - 8 ? 4 : 2)); R(32, y - 12, 4, 2, 'gold', 3);      // the desk, with a little bell
        R(70, y - 6, 1, 17, 'wood', 1); [-6, -3, 0, 3, 6].forEach((d, k) => g.poly([[71 + d * 0.3, y - 6], [71 + d * 2.2, y - 12 - Math.abs(d) * 0.4], [71 + d * 2.6 + (d > 0 ? 2 : -2), y - 9]], 'lily', k % 2 ? 3 : 2));      // the palm
        R(118, y - 17, 1, 5, 'gold', 2); g.ell(118.5, y - 10, 6, 3, 'gold', 2); [-4, 0, 4].forEach((d) => R(117 + d, y - 12, 2, 2, 'gold', 4));      // the chandelier's arms (its light is drawn each frame)
        { const ax = 133, aw = 18, at = y - 15, sp = at + aw / 2;      // beside the lift: the archway to the front hall, full of light; through it the revolving door, small, and the night street
          g.ell(ax + aw / 2, sp, aw / 2 + 1.8, aw / 2 + 1.8, 'cream', (px, py, nx, ny) => (nx - ny > 0.3 ? 2 : 4)); R(ax - 1.8, sp, aw + 3.6, y + 11 - sp, 'cream', (px) => (g.left(px, ax - 1.8) ? 4 : g.right(px, ax - 1.8, aw + 3.6) ? 2 : 3)); R(ax + aw / 2 - 1.2, at - 2.6, 2.4, 2.6, 'cream', 5);
          const gl = (px, py) => { const u = (wx(px) - ax) / aw, v = (wy(py) - at) / (y + 11 - at);      // the hall in perspective, as the corridors are drawn: a bright far end, warm walls, a darker ceiling, a runner on the floor
            if (u >= 0.3 && u < 0.7 && v >= 0.34 && v < 0.76) return v < 0.5 ? 5 : 4;
            const tf = v > 0.76 ? (v - 0.76) / 0.24 : 0, tc = v < 0.34 ? (0.34 - v) / 0.34 : 0, lw = u < 0.3 ? (0.3 - u) / 0.3 : 0, rw = u > 0.7 ? (u - 0.7) / 0.3 : 0;
            if (tf >= Math.max(lw, rw, tc)) return Math.abs(u - 0.5) < 0.1 + tf * 0.22 ? 1 : 2; if (tc >= Math.max(lw, rw)) return 1; return lw > rw ? 3 : 2; };
          g.ell(ax + aw / 2, sp, aw / 2, aw / 2, 'fire', gl, 0, 1); R(ax, sp, aw, y + 11 - sp, 'fire', gl, 1);
          { const dx0 = ax + aw * 0.4, dw = aw * 0.2, dy0 = at + (y + 11 - at) * 0.46, dh = (y + 11 - at) * 0.3; R(dx0, dy0, dw, dh, 'skyB', 3, 1); R(dx0 + dw / 2 - 0.25, dy0, 0.5, dh, 'ink', 2, 1); R(dx0 - 0.5, dy0 - 0.6, dw + 1, 0.6, 'gold', 4, 1); }      // the revolving door at the end of the hall, the night street behind its glass
          g.ell(ax + aw / 2, at + (y + 11 - at) * 0.2, 1.1, 1.3, 'fire', 5, 0, 1); R(ax + aw / 2 - 0.2, at, 0.4, (y + 11 - at) * 0.16, 'ink', 2, 1);      // a lamp on its chain
          R(ax - 3, y + 11, GX + 2 - ax + 3, 6, 'wine', (px, py) => { const r = wy(py) - (y + 11); return r < 0.8 ? 4 : r > 5 ? 1 : (fl(wx(px)) % 6 === 0 ? 2 : 3); }); R(ax - 3, y + 11.8, GX + 2 - ax + 3, 0.5, 'gold', 3); }      // a runner from the hall to the lift
        R(GX - 0.6, y - 23, 7.2, 5.6, 'gold', (px, py) => (g.top(py, y - 23) || g.left(px, GX - 0.6) ? 4 : g.bot(py, y - 23, 5.6) || g.right(px, GX - 0.6, 7.2) ? 1 : 2)); R(GX, y - 22.4, 6, 4.4, 'ink', 1); g.digits('L', GX + 3, y - 22.1, 0.78, 'gold', 4, 0);      // L on the brass plate over the lift gate
      } else {      // the corridor's far end: a tall window on the night, curtains either side; then a room door, a framed picture, now and then a plant
        R(CX0, y - 16, 22, 2, 'wood', (px, py) => (g.top(py, y - 16) ? 4 : 2)); R(CX0, y - 14, 22, 24, 'wood', (px, py) => (g.left(px, CX0) || g.top(py, y - 14) ? 1 : 3));
        R(CX0 + 2, y - 12, 18, 20, 'cloud', (px, py) => (hash(fl(wx(px)) * 7 + fl(wy(py)) * 13, 9) > 0.985 ? 4 : wy(py) - y < -6 ? 3 : wy(py) - y < 0 ? 2 : 1), 1); R(CX0 + 2, y - 2, 18, 1, 'wood', 1); R(CX0 + 10, y - 12, 1, 20, 'wood', 1);
        [CX0 - 1, CX0 + 17].forEach((cx) => R(cx, y - 15, 6, 25, 'wine', (px, py) => (fl(wx(px) - cx) % 3 === 0 ? 1 : g.top(py, y - 15) ? 3 : 2)));
        R(CX0 - 2, y + 10, 26, 2, 'cream', (px, py) => (g.top(py, y + 10) ? 4 : 2));
        const dx = 48;
        R(dx, y - 13, 20, 24, 'wood', (px, py) => (g.left(px, dx) || g.top(py, y - 13) ? 4 : g.right(px, dx, 20) ? 1 : 2));
        R(dx + 3, y - 10, 14, 8, 'wood', (px, py) => (g.left(px, dx + 3) || g.top(py, y - 10) ? 1 : g.right(px, dx + 3, 14) || g.bot(py, y - 10, 8) ? 3 : 2)); R(dx + 3, y, 14, 9, 'wood', (px, py) => (g.left(px, dx + 3) || g.top(py, y) ? 1 : g.right(px, dx + 3, 14) || g.bot(py, y, 9) ? 3 : 2));
        R(dx + 15, y - 1, 2, 2, 'gold', 4); g.digits(String(f), dx + 10, y - 9, 1, 'gold', 4, 0);
        endWall(g, f, y, R);
        // damp stains under the ceiling and a crack or two in the plaster: the hotel is old
        g.ell(90 + hash(f, 23) * 24, y - 14, 6 + hash(f, 24) * 5, 2.5, paperR, 1); g.ell(104 + hash(f, 25) * 10, y - 11, 3, 1.6, paperR, 1);
        { let cx = 86 + hash(f, 26) * 30, cy = y - 17; for (let k = 0; k < 6; k++) { const nx = cx + (hash(f * 7 + k, 27) - 0.5) * 5, ny = cy + 2 + hash(f * 3 + k, 28) * 2.5; g.line(cx, cy, nx, ny, paperR, 0, 0.6); cx = nx; cy = ny; } }
        const px0 = dx + 26; if (f === 1 || f === 11) R(px0, y - 12, 16, 11, 'gold', (px, py) => (g.left(px, px0) || g.top(py, y - 12) ? 3 : 1)); R(px0 + 2, y - 10, 12, 7, 'skyB', (px, py) => (wy(py) > y - 6 ? 1 : 3)); R(px0 + 2, y - 6, 12, 1, 'hill', 2); g.ell(px0 + 10, y - 8, 1.5, 1.5, 'cream', 5);
        if (f === 4 || f === 12) { R(42, y + 4, 8, 7, 'wine', (px, py) => (g.top(py, y + 4) ? 3 : 1)); [-3, 0, 3].forEach((d, k) => g.poly([[46, y + 4], [46 + d * 2.5, y - 6 - (k === 1 ? 3 : 0)], [46 + d * 2.5 + (d >= 0 ? 2 : -2), y - 2]], 'lily', k === 1 ? 3 : 2)); }
      }
      if (!lobby) { scene(g, f, y);
        // the landing: open to the stairwell (its pale plaster runs on from the well), a slim landing floor, a door in the back wall into the corridor (its inside is drawn each frame: lit or dark)
        R(LX0, y - 23, GX - LX0, 40, FLOORC[f % 4], (px, py) => { const yy = wy(py), r = yy - (y - 23), c = fl(wx(px) - LX0), q = fl(r) % 9, m = (c + (fl(r / 9) % 2) * 5) % 10; return r < 1.2 ? 3 : r < 25 && m === 5 && q === 4 ? 5 : r < 25 && ((m === 5 && (q === 3 || q === 5)) || ((m === 4 || m === 6) && q === 4)) ? 3 : 4; });      // silk wallpaper in the floor's colour, a damask in it (light enough to read in the dark of a phone screen)
        R(LX0 - 8, y - 23, 8, 40, 'cream', (px, py) => { const c = g.wx(px) - (LX0 - 8); return c < 1 ? 1 : c > 7 ? 3 : 2; }); R(LX0 - 8, y + 12, 8, 5, 'stone', (px, py) => (g.top(py, y + 12) ? 3 : 1));      // the pier between the corridor's room and the landing
        const pc = 'wood';      // mahogany panels under the dado
        R(LX0 + 1.5, y + 2, GX - LX0 - 1.5, 10, pc, (px, py) => { const r = wy(py) - (y + 2), c = fl(wx(px) - LX0 - 1.5) % 11; return r < 0.8 ? 4 : r > 9 ? 2 : c === 0 ? 2 : c === 1 ? 4 : r < 1.8 || r > 8.2 ? 3 : (c === 2 || c === 10) ? 2 : 3; });      // the wainscot: panels under a dado rail
        R(LX0 + 1.5, y + 1.2, GX - LX0 - 1.5, 0.8, 'gold', 3);
        R(DX - 3, y - 23, 22, 1.6, 'wood', (px, py) => (g.top(py, y - 23) ? 4 : 2)); R(DX - 2.4, y - 21.4, 20.8, 1.9, 'wood', (px, py) => (g.top(py, y - 21.4) ? 3 : g.bot(py, y - 21.4, 1.9) ? 1 : 2)); for (let cx2 = DX - 1.6; cx2 < DX + 17.6; cx2 += 2.4) R(cx2, y - 21.1, 1, 1.1, 'wood', 4);      // a cornice with dentils over the double doors
        [[DX - 1.6, 1], [DX + 16, -1]].forEach(([jx, sd]) => R(jx, y - 19.5, 1.6, 32, 'wood', (px) => { const c = (g.wx(px) - jx) * sd; return sd > 0 ? (c < 0.5 ? 4 : 2) : (c > -0.5 ? 1 : 3); }));      // the jambs
        R(DX, y - 19.5, 16, 32, 'ink', 0, 1);      // the opening (drawn each frame)
        R(GX - 0.6, y - 23, 7.2, 5.6, 'gold', (px, py) => (g.top(py, y - 23) || g.left(px, GX - 0.6) ? 4 : g.bot(py, y - 23, 5.6) || g.right(px, GX - 0.6, 7.2) ? 1 : 2)); R(GX, y - 22.4, 6, 4.4, 'ink', 1); g.digits(String(f), GX + 3, y - 22.1, f >= 10 ? 0.6 : 0.78, 'gold', 4, 0);      // the floor's number on a brass plate over the lift gate
        R(LX0 - 1, y + 12, GX + 2 - LX0, 1.6, 'red', (px, py) => (g.top(py, y + 12) ? 4 : 2)); R(LX0 - 1, y + 13.6, GX + 2 - LX0, 3.4, 'stone', (px, py) => { const r = wy(py) - (y + 13.6); return r < 0.7 ? 2 : r > 2.4 ? 0 : 1; });      // the landing floor: a red carpet, a dark stone face
        R(LX0 - 1, y + 13.6, GX + 2 - LX0, 0.5, 'gold', 3); }
      R(GX, y - 23, 6, 40, 'stone', 1);      // behind the landing gate (the bars are drawn each frame)
      // the shaft: stone, two guide rails, the counterweight's rail
      R(SX0, y - 23, SX1 - SX0, 40, -2, 0);      // the shaft is open: through it, the far side of the atrium (its own layer, see buildFar)
      R(SX0, y - 23, 3, 40, 'ink', 0); R(SX1 - 3, y - 23, 3, 40, 'ink', 0); R(CARX + CARW + 1, y - 23, 2, 40, 'ink', (px) => (g.wx(px) < CARX + CARW + 1.6 ? 2 : 0)); R(SX1 - 10, y - 23, 1, 40, 'ink', 1);      // the guide rails and the counterweight's rail, black, in front of the well
      R(SX1, y - 17, IX0 - SX1, 34, 'stone', (px) => (g.left(px, SX1) ? 0 : g.right(px, SX1, IX0 - SX1) ? 3 : 2));
      // the indicator wall: wallpaper, a brass plate with the floor's number, the bell, and beyond it a window on the night
      R(IX0, y - 17, WX1 + 8 - IX0, 34, 'rose', (px, py) => { const r = wy(py) - (y - 17), c = fl(wx(px) - IX0) % 7; return g.top(py, y - 17) ? 3 : r < 2 ? 1 : r > 28 ? 1 : r > 27 ? 3 : c === 0 ? 1 : c === 3 ? 3 : 2; });
      R(IX0, y + 11, WX1 + 8 - IX0, 6, 'plank', (px, py) => (g.top(py, y + 11) ? 1 : (fl(wx(px)) + 3) % 14 === 0 ? 1 : 2));
      g.ell(249, y - 2, 11, 8, 'gold', (px, py, nx, ny) => (nx - ny > 0.5 ? 4 : nx - ny < -0.6 ? 1 : 2), 0, 3); g.ell(249, y - 2, 9.4, 6.4, 'ink', (px, py, nx, ny) => (ny < -0.6 ? 2 : 1), 0, 3);
      g.digits(f === 0 ? 'L' : String(f), 249, y - 7, 2, 'gold', 4, 3);
      g.ell(292, y - 3, 5, 4.5, 'gold', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.2 ? 4 : nx * 0.5 - ny * 0.6 > -0.4 ? 3 : 1)); R(290, y + 2, 5, 2, 'gold', 2); R(291, y + 4, 3, 1, 'ink', 1);
      R(WX0 - 3, y - 16, WX1 - WX0 + 6, 2, 'wood', (px, py) => (g.top(py, y - 16) ? 4 : 2));
      R(WX0, y - 14, WX1 - WX0, 24, 'wood', (px, py) => (g.left(px, WX0) || g.top(py, y - 14) ? 1 : 3));
      R(WX0 + 2, y - 12, WX1 - WX0 - 4, 20, 'cloud', (px, py) => (hash(fl(wx(px)) * 7 + fl(wy(py)) * 13, 9) > 0.985 ? 5 : wy(py) - y < -6 ? 4 : wy(py) - y < 0 ? 3 : 2), 1); R(WX0 + 2, y - 2, WX1 - WX0 - 4, 1, 'wood', 1); R(WX0 + 17, y - 12, 1, 20, 'wood', 1);
      [WX0 - 1, WX1 - 5].forEach((cx) => R(cx, y - 15, 6, 25, 'wine', (px, py) => (fl(wx(px) - cx) % 3 === 0 ? 1 : g.top(py, y - 15) ? 3 : 2)));
      R(WX0 - 2, y + 10, WX1 - WX0 + 4, 2, 'cream', (px, py) => (g.top(py, y + 10) ? 4 : 2));
      if (f === 9) g.ell(WX0 + 26, y - 6, 4, 4, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1);
      yield;      // one floor at a time, so a world can be built a slice a frame
    }
    // the stairwell's tall windows, two floors high, on the moonlit night; the city in them is drawn each frame (it slides as you ride)
    TALLW.forEach((w, k) => { const cx = (w.x0 + w.x1) / 2, rr = (w.x1 - w.x0) / 2, sp = w.top + rr;
      g.ell(cx, sp, rr + 2.5, rr + 2.5, 'stone', (px, py, nx, ny) => (nx - ny > 0.4 ? 3 : 1)); R(w.x0 - 2.5, sp, w.x1 - w.x0 + 5, w.bot - sp, 'stone', (px) => (g.left(px, w.x0 - 2.5) ? 1 : g.right(px, w.x0 - 2.5, w.x1 - w.x0 + 5) ? 3 : 2));
      const sky = (px, py) => { const v = (wy(py) - w.top) / (w.bot - w.top); return hash(fl(wx(px)) * 7 + fl(wy(py)) * 13, 9 + k) > 0.988 && v < 0.3 ? 5 : v < 0.12 ? 3 : v < 0.55 ? 4 : 5; };
      g.ell(cx, sp, rr, rr, 'moonsky', sky, 0, 1); R(w.x0, sp, w.x1 - w.x0, w.bot - sp, 'moonsky', sky, 1);
      if (k === TALLW.length - 1) { g.ell(cx + 6, sp - 3, 4.5, 4.5, 'cream', (px, py, nx, ny) => (nx * 0.6 - ny * 0.6 > -0.2 ? 5 : 4), 0, 1); g.ell(cx + 4.5, sp - 4, 1.2, 1, 'cream', 3, 0, 1); }      // the moon in the top one
      R(cx - 0.5, w.top, 1, w.bot - w.top, 'ink', 1); R(w.x0, sp, w.x1 - w.x0, 0.8, 'ink', 1); for (let ty = sp + 13; ty < w.bot - 3; ty += 13) R(w.x0, ty, w.x1 - w.x0, 0.8, 'ink', 1);
      [0.52, 1.05, 2.09, 2.62].forEach((a) => g.line(cx, sp, cx + Math.cos(a) * rr, sp - Math.sin(a) * rr, 'ink', 1, 0.7));
      R(w.x0 - 4, w.bot, w.x1 - w.x0 + 8, 2.5, 'stone', (px, py) => (g.top(py, w.bot) ? 4 : 1)); });
    { const cx = SX0 + 34, cy = fy(9) + 18, top = fy(NF) - 21;      // the chandelier: chain, brass arms, candles; its glow on the plaster is static, so it is drawn here
    }
    return { K, BW, BH, wb, OXp: Math.round(OX * K) };
  }
  function buildWorld(K, cxLo, cxHi) { const it = buildWorldG(K, cxLo, cxHi); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
  const BTX = (f) => 30 + (f - 1) * 27, BTY = 50.5;      // the board's buttons
  function hallLamp(g, y, on, sw) {      // the lantern that hangs over every landing's door: brass and glass on a short chain; lit, or dead where it stands
    const x = DX + 8 + sw, yt = y - 21.4, e = on ? 1 : 0;
    g.rect(DX + 7.7, yt, 0.6, 1.9, 'ink', 2, 0, 0); g.rect(x - 2, yt + 1.8, 4, 0.9, 'gold', on ? 4 : 1, 0, e); g.rect(x - 0.6, yt + 1.2, 1.2, 0.7, 'gold', on ? 3 : 1, 0, e);
    g.rect(x - 1.6, yt + 2.7, 3.2, 3.6, on ? 'fire' : 'rock', on ? (px) => (Math.abs(g.wx(px) - x) < 0.7 ? 5 : 4) : 1, 0, e);
    g.rect(x - 1.6, yt + 2.7, 0.5, 3.6, 'gold', on ? 3 : 1, 0, e); g.rect(x + 1.1, yt + 2.7, 0.5, 3.6, 'gold', on ? 2 : 1, 0, e);
    g.rect(x - 2, yt + 6.3, 4, 0.7, 'gold', on ? 3 : 1, 0, e); g.rect(x - 0.5, yt + 7, 1, 0.8, 'gold', on ? 2 : 1, 0, e);
  }
  function bulb(b, f, on) { const t0 = b.top; b.top = 0; b.ell(BTX(f), BTY, 8.4, 8.4, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.25 ? (on ? 5 : 4) : on ? 4 : 3), 0, 1); digits(b, String(f), BTX(f), BTY - 5, 2, 'wood', 0, 1); b.top = t0; }
  // the call board: a dark panel in a brass frame with twelve little windows, drawn once at screen scale
  function buildBoard() {
    const hb = Buf(W, BY);      // a lift's indicator panel: black lacquer between brass rules, twelve enamel buttons in brass rings
    hb.rect(0, 0, W, BY, 'ink', (px, py) => (py < 1 ? 2 : py < 30 ? 0 : 1), 0, 1); hb.rect(0, BY - 3, W, 3, 'gold', (px, py) => (py === BY - 3 ? 4 : py === BY - 2 ? 2 : 0), 0, 1); hb.rect(8, 31, W - 16, 1, 'gold', 1, 0, 1);
    for (let f = 1; f <= NF; f++) { const cx = BTX(f); hb.ell(cx, BTY, 10.5, 10.5, 'gold', (px, py, nx, ny) => (nx + ny < -0.6 ? 4 : nx + ny > 0.7 ? 1 : 2), 0, 1); hb.ell(cx, BTY, 8.4, 8.4, 'ink', (px, py, nx, ny) => (ny < -0.55 ? 3 : 2), 0, 1); digits(hb, String(f), cx, BTY - 5, 2, 'ink', 5, 1); }
    return hb;
  }

  // the near layer's beams: [world row, side (1 right, -1 left), length, chain links (0 none)]
  const NEAR = [];      // the near layer: none in the close close-up (anything at the edges would hide the lamps or the cage)
  function storm(t) { const k = Math.floor(t / 14), ts = k * 14 + 2.5 + hash(k, 72) * 8, d = t - ts; if (hash(k, 71) < 0.25 || d < 0 || d > 1.1) return { f: 0, k }; return { f: d < 0.07 ? 1 : d < 0.13 ? 0.12 : d < 0.24 ? 0.85 : Math.max(0, 0.85 * (1 - (d - 0.24) / 0.85)), k, d }; }
  const HW = CARW / 2, FW = HW * 20 + 1, FAN = (() => { const m = new Uint8Array(FW * 111); for (let j = 0; j <= 110; j++) for (let i = 0; i < FW; i++) { const dx = i / 10 - HW, dy = j / 10, d = (dx / HW) * (dx / HW) + (dy / 10) * (dy / 10); let v = 0;
      if (d <= 1) { if (d > 0.9) v = 4; else if (d > 0.8) v = 3; else { const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), k = Math.round(a / (Math.PI / 10)); v = r * Math.abs(Math.sin(a - k * Math.PI / 10)) < 0.6 ? 2 : 1; } }
      m[j * FW + i] = v; } return m; })();
  const fanAt = (dx, dy) => (dx < -HW || dx > HW || dy < 0 || dy > 11 ? 0 : FAN[Math.min(110, Math.round(dy * 10)) * FW + Math.round((dx + HW) * 10)]);
  const TALLW = [];      // (the tall windows moved to the far side of the atrium: FARW)      // the stairwell's tall windows
  // the near layer's chains: [world row of the hook, screen x, links]; at the right edge, over nothing but a plaque's rim
  // the cage's ironwork (u, v: units from the cage's left edge and its top rail): interlaced waves in the band over the floor, a lace of little festoons hanging from the top rail
  const WAVE = (u, v) => { if (v < 22.6 || v > 30.4) return false; const a = Math.sin((u - 6) * TAU / 5) * 2.6; return Math.abs(v - 26.5 - a) < 0.42 || Math.abs(v - 26.5 + a) < 0.42; };
  const LACE = (u, v) => { if (v <= 1 || v > 3.9) return false; const bu = ((((u - 6) % 5) + 5) % 5) - 2.5; return Math.abs(Math.hypot(bu, v - 1) - 2.5) < 0.42; };
  const IRON = (() => { const m = new Uint8Array(601 * 321); for (let j = 0; j <= 320; j++) for (let i = 0; i <= 600; i++) m[j * 601 + i] = WAVE(i / 10, j / 10) || LACE(i / 10, j / 10) ? 1 : 0; return m; })();      // both, as a lookup table at a tenth of a unit
  const ironAt = (u, v) => (u < 0 || u > 60 || v < 0 || v > 32 ? 0 : IRON[Math.round(v * 10) * 601 + Math.round(u * 10)]);
  // ---------- one frame ----------
  function rainCols() { return cache.rsp || (cache.rsp = (() => { const a = new Float32Array(W * 2); for (let x = 0; x < W; x++) { const col = x >> 1; a[x * 2] = hash(col, 181) > 0.55 ? 70 + hash(col, 182) * 40 : 0; a[x * 2 + 1] = hash(col, 183) * 60; } return a; })()); }      // the rain's columns: speed (0 = none) and offset, worked out once
  function frame(sc, ctx) {
    const H = sc.H;
    if (!cache || cache.H !== H) { const img = ctx.createImageData(W, H); cache = { H, worlds: {}, hb: buildBoard(), fb: Buf(W, H), img, out32: new Uint32Array(img.data.buffer), lastT: 0, walkers: [], prev: {}, level: 0, zoom: null, cam: { x: 180, y: CAMY1 }, built: 0, prevState: '' }; }
    const C = cache, fb = C.fb, t = sc.t, car = sc.car, it = sc.it, RU = window.FTRules, playing = sc.state === 'playing', end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won';
    const dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0;
    { const kNow = playing ? clamp(1 - (sc.dawnLeft === undefined ? RU.DAWN : sc.dawnLeft) / RU.DAWN, 0, 1) : sc.state === 'ready' ? 0 : won || /^DAWN/.test(sc.why || '') ? 1 : (C.kD || 0);      // how far the night has turned: with the DAWN gauge; a won night ends in first light
      C.kD = t < C.lastT ? kNow : won ? Math.min(1, (C.kD || 0) + dt * 0.45) : kNow; }
    const PH = Math.round(clamp(C.kD || 0, 0, 1) * (NPH - 1)), COLD32 = COLDP[PH], COLH32 = COLHP[PH], EML = SKYP[PH];      // this step's colours (inside the frame these names mean the hour's own tables)
    if (t < C.lastT) { C.pz = 0; C.pSpot = null; C.itKey = null; C.itQ = null; C.itLook = undefined; C.saluteT = -9; C.fromFront = C.close !== undefined && C.lastT >= C.close; C.close = undefined; if (C.lanA) C.lanA.fill(1); C.walkers = []; C.prev = {}; C.level = 0; C.zoom = null; C.cam = { x: 180, y: CAMY1 }; C.lead = 0; C.prevState = ''; C.vshakeT = -9; } C.lastT = t;
    if (sc.car.open > 0 && !C.wasOpen) C.vshakeT = t; C.wasOpen = sc.car.open > 0;
    // the drawings: the 1x world and far side at once; the rest a slice at a time (a floor of a world), a few milliseconds a frame, while the start screen stands or play is calm, never while the view moves (a frame that builds is a frame that stutters)
    const done = (w) => { w.wb.ID = null; if (w.OXp !== undefined) { const b = w.wb, SK = RI.cloud, cr = new Int16Array(w.BH * 2).fill(-1), ni = new Int32Array(w.BH + 1), nr = []; for (let y = 0; y < w.BH; y++) { const o = y * w.BW; let a = -1, z = -1; ni[y] = nr.length; for (let x = 0; x < w.BW; x++) { const r = b.R[o + x]; if (r === SK && b.EM[o + x] === 1) { if (a < 0) a = x; z = x; } if (r === -2 && (x === 0 || b.R[o + x - 1] !== -2)) nr.push(x); if (r === -2 && (x === w.BW - 1 || b.R[o + x + 1] !== -2)) nr.push(x + 1); } cr[y * 2] = a; cr[y * 2 + 1] = z; } ni[w.BH] = nr.length; w.cloudRows = cr; w.openIdx = ni; w.openRuns = Int32Array.from(nr); }
      else if (w.Kb !== undefined) { const b = w.wb, MS = RI.moonsky, mi = new Int32Array(w.BH + 1), mr = []; for (let y = 0; y < w.BH; y++) { const o = y * w.BW; mi[y] = mr.length; for (let x = 0; x < w.BW; x++) { const on = b.R[o + x] === MS && b.EM[o + x] === 1; if (on && (x === 0 || !(b.R[o + x - 1] === MS && b.EM[o + x - 1] === 1))) mr.push(x); if (on && (x === w.BW - 1 || !(b.R[o + x + 1] === MS && b.EM[o + x + 1] === 1))) mr.push(x + 1); } } mi[w.BH] = mr.length; w.skyIdx = mi; w.skyRuns = Int32Array.from(mr); } return w; };      // once drawn, a world's id array is never read again: let it go (a quarter of its memory); and note, row by row, where its windows show the sky and where it is open to the far side
    const world = (K) => C.worlds[K] || (C.worlds[K] = done(buildWorld(K)));
    const far = (K0) => { const fs = C.fars || (C.fars = {}); let best = 0; FARS.forEach((k) => { if (fs[k] && (!best || Math.abs(Math.log(k / K0)) < Math.abs(Math.log(best / K0)))) best = k; }); return best ? fs[best] : (fs[1] = done(buildFar(FPF))); };      // the nearest made
    world(1); far(1);
    { const st = storm(t); if (st.f > 0 && C.thK !== st.k) { C.thK = st.k; if (window.Studio && (sc.state === 'playing' || sc.state === 'ready')) window.Studio.sfx('thunder', 0.86 + hash(st.k, 77) * 0.28); } }      // every flash of lightning is followed by its thunder (heard once the first tap has woken the sound)
    { const hold = !!(C.zoom && C.zoom.dir > 0 && t >= C.zoom.t0 && C.built < NEED), calm = sc.state === 'ready' || (playing && !C.zoom && !(C.pz > 0 && C.pz < 1) && Math.abs(car.v) < 1 && !car.th), all = window.Studio.fixed;      // the tools draw every frame the same way: everything at once
      if (hold) C.zoom.t0 = t;      // a player who taps at once: the open doll's house holds still while the drawings the zoom needs are made
      if (C.built < BQ.length && (calm || hold || all)) { const t0 = performance.now();
        do { const q = BQ[C.built]; C.slices = (C.slices || 0) + 1;
          if (q[0] === 'f') { C.fars[q[1]] = done(buildFar(q[1] * FPF)); C.built += 1; }
          else { const gen = C.gen || (C.gen = buildWorldG(q[2], q[3], q[4])), r = gen.next(); if (r.done) { C.worlds[q[1]] = done(r.value); C.gen = null; C.built += 1; } }
        } while (C.built < BQ.length && (all || performance.now() - t0 < (hold ? 60 : sc.state === 'ready' ? 30 : 4))); } }      // (at least one slice a frame)
    // the start screen: the hotel's front covers the whole picture, so nothing behind it is drawn (the frame costs a fraction, and the drawings get the time)
    if (sc.state === 'ready' && !C.zoom) { const o32 = C.out32, hb = C.hb;
      for (let i = 0, n = BY * W; i < n; i++) { const r = hb.R[i]; o32[i] = r < 0 ? 0xff000000 : COL32[r * 6 + hb.S[i]]; }
      rainCols(); drawFront(storm(t).f, o32); C.zc = null; C.view = null; C.prevState = sc.state;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0); ui(sc, ctx, C); return; }
    // the zoom: in on the cage when the night starts, out to the whole hotel when it ends
    if (C.prevState !== sc.state) { if (sc.state === 'playing') { const fromStart = C.prevState === 'ready' || !!C.fromFront; C.fromFront = false; C.open = fromStart ? t : -9; C.close = undefined; C.zoom = { dir: 1, t0: t + (fromStart ? 0.65 : 0) }; } else if (end) { const hold = sc.state === 'lost' && /^IT /.test(sc.why || '') ? 2.2 : 0.9; C.zoom = { dir: -1, t0: t + hold }; C.close = t + hold + ZT + 0.15; C.frontMode = won || /^DAWN/.test(sc.why || '') ? 'dawn' : /^IT /.test(sc.why || '') ? 'dark' : 'night'; } C.prevState = sc.state; }      // the end closes the doll's house again: the front slides shut over the cut-away (first light on a night seen through; one red window when it got in)      // the end is seen close up for a moment before the view steps back out
    let KZ = 0;      // the view's own scale while the zoom runs: every frame a new one, evenly to the eye (equal steps of its logarithm), eased at both ends; drawn at the nearest drawing below it and enlarged the rest of the way on the canvas
    if (C.zoom) { const z = C.zoom, top = SCALES.length - 1, a = clamp((t - z.t0) / ZT, 0, 1), e = a * a * (3 - 2 * a); KZ = Math.pow(SCALES[top], z.dir > 0 ? e : 1 - e); let lv = 0; for (let i = 1; i <= top; i++) if (SCALES[i] <= KZ * 1.0001 && C.worlds[SCALES[i]]) lv = i; C.level = lv; if (a >= 1) { C.level = z.dir > 0 ? top : 0; C.zoom = null; KZ = 0; } }
    // the punch-in (look 9): at the moments that matter the view cuts in close on the gate (a guest stepping in, a guest going home while the lift stands, it at your gate, the scare), and cuts back the moment the lift moves
    let pf = -1, pScare = false, pX = PXC;      // pX: where the close-up looks (it follows a guest stepping in)
    if (C.worlds.P && C.level === SCALES.length - 1 && (!C.zoom || (C.zoom.dir < 0 && t < C.zoom.t0)) && sc.state !== 'ready') {
      const still = Math.abs(car.v) < 1.5 && !car.th, stS = sc.state === 'lost' && /^IT /.test(sc.why || '') && C.scareT0 !== undefined ? t - C.scareT0 : -1;
      if (stS >= 0.15 && stS < 2.1) { pf = car.floor >= 0 ? car.floor : clamp(Math.round((Y0 - car.y) / FH), 0, NF); pScare = true; }
      else if (playing && still) {
        { const w = C.walkers.find((v) => (v.kind === 'board' && t - v.t0 > 0.18) || (v.kind === 'leave' && v.f > 0 && v.walkT > 0 && t - v.t0 > 0.25 && t - v.t0 < 1.9));
          if (w) { pf = w.kind === 'board' ? w.g.floor : w.f; if (w.kind === 'board') { const e = clamp((t - w.t0 - 0.1) / 0.6, 0, 1); pX = PXC + (PXS - 5 - PXC) * e * e * (3 - 2 * e); } C.pHold = { f: pf, x: pX, until: t + (w.kind === 'board' ? 0.55 : 0.2) }; }
          else if (C.pHold && t < C.pHold.until) { pf = C.pHold.f; pX = C.pHold.x; }
          else if (car.floor > 0 && (sc.waiting().some((q) => q.floor === car.floor && q.wait >= 1.15) || (it.ringing && it.floor === car.floor && C.itQ && C.itQ.floor === car.floor && t - C.itQ.t0 >= 1.15))) pf = car.floor; }      // since 10 Dec: whoever waits at the gate you stand at is seen close, guest or not, so you can look before you open
        if (pf >= 0 && Math.abs(car.y - fy(pf)) > 2.5) pf = -1;      // only on the floor the lift stands at
      }
      if (!playing && !(stS >= 0)) C.pHold = null;
    }
    // the close look eases in and out through the drawings in between (10 Dec: "Make the zoom in more smooth"); the camera slides with it
    if (pf >= 0) C.pSpot = { x: pScare ? PXS : pX, y: fy(pf) - 2 };
    C.pz = C.level === SCALES.length - 1 && C.pSpot ? clamp((C.pz || 0) + (pf >= 0 ? dt / 0.34 : -dt / 0.2), 0, 1) : 0;
    const pe = C.pz * C.pz * (3 - 2 * C.pz), KN = SCALES[C.level], KV = pe > 0 ? KN * Math.pow(KP / KN, pe) : KZ || KN;      // KV: the scale the eye sees this frame
    let K = KN, Wd = world(KN); if (pe > 0) { const q = PL.find(([k, key]) => k <= KV * 1.0001 && C.worlds[key]); if (q) { K = q[0]; Wd = C.worlds[q[1]]; } }      // K: the drawing it is drawn at
    const wb = Wd.wb, h = H - BY, KM = KZ || KN, u = (KM - 1) / (SCALES[SCALES.length - 1] - 1);      // u: how far into the close-up (the punch-in counts as the close-up)
    // the camera: the whole hotel at 1x, the cage in the close-up; in between it slides from one to the other
    { C.lead = (C.lead || 0) + (clamp(car.v * 0.22, -30, 30) - (C.lead || 0)) * Math.min(1, 3 * dt); const tx = 180 + (CAMX2 - 180) * u, ty0 = CAMY1 + (car.y + C.lead * u - CAMY1) * u, ty = u > 0 ? Math.min(ty0, Math.max(CAMY1, fy(0) + 44 - h / 2 / KM)) : ty0, a = C.zoom ? 1 : Math.min(1, 7 * dt); const oy = C.cam.y; C.cam.x += (tx - C.cam.x) * a; C.cam.y += (ty - C.cam.y) * a; C.camV = dt > 0 ? (C.cam.y - oy) / dt : 0; }
    const CV = pe > 0 ? { x: C.cam.x + (C.pSpot.x - C.cam.x) * pe, y: C.cam.y + (C.pSpot.y - C.cam.y) * pe } : C.cam;      // where the view looks: on the way from the camera that follows the lift (it goes on following underneath) to the close look's own spot
    const OXp = Wd.OXp || 0, bx0 = clamp(Math.round(CV.x * K - 180), OXp, OXp + Wd.BW - W), by0 = clamp(Math.round((CV.y - WY0) * K - h / 2), 0, Wd.BH - h);      // bx0 counts from the hotel's left edge; the world buffer may start further right (OXp)
    const g = kit(fb, -bx0, BY - by0 - WY0 * K, K), X = g.X, Y = g.Y;
    { const f = KV / K; if (f > 1.0005) { const sw = W / f, shh = h / f, sx = clamp((CV.x - W / 2 / KV) * K - bx0, 0, W - sw), sy = clamp(BY + (CV.y - WY0 - h / 2 / KV) * K - by0, BY, H - shh); C.zc = { sx, sy, sw, sh: shh, f }; C.view = { K: KV, X: (v) => (g.X(v) - sx) * f, Y: (v) => BY + (g.Y(v) - sy) * f }; } else { C.zc = null; C.view = g; } }      // the frame is drawn at K; the part of it the eye's scale KV shows is enlarged onto the screen
    // the window on the world, under the fixed board
    fb.R.set(C.hb.R, 0); fb.S.set(C.hb.S, 0); fb.EM.set(C.hb.EM, 0);
    for (let sy = 0; sy < h; sy++) { const o = (by0 + sy) * Wd.BW + bx0 - OXp, d = (BY + sy) * W; fb.R.set(wb.R.subarray(o, o + W), d); fb.S.set(wb.S.subarray(o, o + W), d); fb.EM.set(wb.EM.subarray(o, o + W), d); }
    fb.ID.fill(0); fb.L.fill(0); fb.box = {};
    // through the open shaft: the far side of the atrium, smaller and moving slower than the hotel in front (depth); it rains on its windows
    const FARM = C.farm || (C.farm = new Uint8Array(W * H)); FARM.fill(0);
    const RSP = rainCols();
    { const Fd = far(KN), fw = Fd.wb, Kt = KN * FPF, rr0 = Fd.Kb / Kt, foxT = (CV.x - FX0) * Kt - 180, foyT = (CV.y - FY0) * Kt - h / 2 - BY, sxa = Math.max(0, Math.floor(X(SX0)) - 1), sxb = Math.min(W, Math.ceil(X(SX1)) + 1), MS = RI.moonsky;      // Kt: the scale the far side should have here; its drawing is Fd.Kb
      const FCM = C.fcm || (C.fcm = new Int32Array(W)); for (let x = sxa; x < sxb; x++) FCM[x] = Math.floor((x + 0.5 + foxT) * rr0);
      const FR = fb.R, FS = fb.S, FE = fb.EM, WR = fw.R, WS = fw.S, WE = fw.EM, fwW = fw.W;
      const NI = Wd.openIdx, NR = Wd.openRuns, SKI = Fd.skyIdx, SKR = Fd.skyRuns, off = bx0 - (Wd.OXp || 0), fo = sxa < sxb ? FCM[sxa] - sxa : 0; let exact = rr0 === 1 && !!NI; for (let x = sxa; exact && x < sxb; x++) if (FCM[x] !== x + fo) exact = false;      // at rest the far side is at its own scale, a pixel for a pixel: whole runs are copied at once
      for (let sy = BY; sy < H; sy++) { const fyp = Math.floor((sy + 0.5 + foyT) * rr0); if (fyp < 0 || fyp >= fw.H) continue; const ro = fyp * fw.W;
        if (exact) { const wr = by0 + sy - BY; for (let k = NI[wr], ke = NI[wr + 1]; k < ke; k += 2) { const xa = Math.max(sxa, NR[k] - off), xb = Math.min(sxb, NR[k + 1] - off); if (xa >= xb) continue;
            const ca = Math.max(xa, -fo), cb = Math.min(xb, fwW - fo), rw = sy * W;      // the part of the run the far side's drawing covers; the rest is nothing
            for (let x = xa; x < xb && x < ca; x++) FR[rw + x] = -1; for (let x = Math.max(xa, cb); x < xb; x++) FR[rw + x] = -1;
            if (ca < cb) { const i0 = rw + ca, j0 = ro + ca + fo, n = cb - ca; FR.set(WR.subarray(j0, j0 + n), i0); FS.set(WS.subarray(j0, j0 + n), i0); FE.set(WE.subarray(j0, j0 + n), i0); FARM.fill(1, i0, i0 + n);
              if (SKI) for (let k2 = SKI[fyp], ke2 = SKI[fyp + 1]; k2 < ke2; k2 += 2) { const xa2 = Math.max(ca, SKR[k2] - fo), xb2 = Math.min(cb, SKR[k2 + 1] - fo); for (let x = xa2, i = rw + xa2; x < xb2; x++, i++) { const sp = RSP[x * 2]; if (sp && ((sy + t * sp + RSP[x * 2 + 1]) % 14) < 1.4) FS[i] = Math.min(5, FS[i] + 1); } }
              else for (let x = ca, i = i0; x < cb; x++, i++) { if (FR[i] === MS && FE[i] === 1) { const sp = RSP[x * 2]; if (sp && ((sy + t * sp + RSP[x * 2 + 1]) % 14) < 1.4) FS[i] = Math.min(5, FS[i] + 1); } } } }      // rain down the far windows (only where its drawing has window sky)
          continue; }
        for (let x = sxa, i = sy * W + sxa; x < sxb; x++, i++) { if (FR[i] !== -2) continue; const fxp = FCM[x]; if (fxp < 0 || fxp >= fwW) { FR[i] = -1; continue; } const j = ro + fxp; let r = WR[j], sh = WS[j]; const em = WE[j];
          if (r === MS && em === 1) { const sp = RSP[x * 2]; if (sp && ((sy + t * sp + RSP[x * 2 + 1]) % 14) < 1.4) sh = Math.min(5, sh + 1); }
          FR[i] = r; FS[i] = sh; FE[i] = em; FARM[i] = 1; } }
      { const ccx = (196 - FX0) * Kt - Math.round(foxT), ccy = (fy(5) - 3 - FY0) * Kt - Math.round(foyT), rr = 15 * Kt; if (ccy > BY - rr && ccy < H + rr) { const hrs = 23.5 + clamp(C.kD || 0, 0, 1) * 6.5, th = Math.max(1, Math.round(Kt * 0.55));      // the great clock: half past eleven when the night starts, six when it is over
          [[(hrs % 12) / 12 * TAU - Math.PI / 2, 0.52, th + 1], [(hrs % 1) * TAU - Math.PI / 2, 0.82, th]].forEach(([a, len, tk]) => { const n = Math.ceil(rr * len); for (let q = 0; q <= n; q++) { const px = Math.round(ccx + Math.cos(a) * q), py = Math.round(ccy + Math.sin(a) * q); for (let oy = 0; oy < tk; oy++) for (let ox = 0; ox < tk; ox++) { const xx = px + ox - (tk >> 1), yy = py + oy - (tk >> 1); if (xx < 0 || xx >= W || yy < BY || yy >= H) continue; const i = yy * W + xx; if (FARM[i]) { fb.R[i] = RI.ink; fb.S[i] = 1; fb.EM[i] = 1; } } } }); } } }
    { const fc = clamp((Y0 - car.y) / FH, 0, NF), fn = Math.round(fc); if (fn >= 1 && sc.state !== 'ready') { const cx = BTX(fn), lvl = Math.abs(fc - fn) < 0.12; for (let py = 37; py <= 64; py++) for (let px = cx - 14; px <= cx + 14; px++) { const d = Math.hypot(px + 0.5 - cx, py + 0.5 - BTY); if (d >= 10.6 && d < 12.9) { const i = py * W + px; fb.R[i] = RI.cream; fb.S[i] = lvl ? 5 : 3; fb.EM[i] = 1; } } } }      // the board: a bright ring round the floor the lift is at (brighter when it stands level)
    { const fc = clamp((Y0 - car.y) / FH, 0, NF); if (fc >= 0.5) { const px = 30 + (fc - 1) * 27; for (let k = 0; k < 4; k++) fb.rect(Math.round(px - k), 62 + k, 2 * k + 1, 1, 'gold', k === 0 ? 5 : 3, 0, 1); } }
    fb.top = BY;
    // the cage's weight: a bulb on a cord that swings when the cage stops hard, judders while it runs, and when the gate bangs; the cage settles on its cables after a stop, dust shaken loose
    const B = C.bulb || (C.bulb = { a: 0, av: 0, bt: -9, bA: 0, pv: 0, dust: [] });
    if (t < (B.lt || 0)) { B.a = 0; B.av = 0; B.bt = -9; B.pv = 0; B.dust = []; } B.lt = t;
    if (dt > 0) {
      if (B.pv !== 0 && car.v === 0) { const k = Math.min(1, Math.abs(B.pv) / 40); B.av += (B.pv > 0 ? 1 : -1) * (1.3 + 2.6 * k); B.bt = t; B.bA = 0.35 + 0.9 * k; for (let j = 0; j < 6 + Math.round(10 * k); j++) B.dust.push({ x: CARX + 4 + hash(t * 13 + j, 41) * (CARW - 8), y: car.y + (j % 2 ? 21 : -26), vx: (hash(j, 42) - 0.5) * 3, t0: t }); }
      if (sc.car.open > 0 && !B.wo) B.av += 0.8 * (hash(Math.floor(t * 7), 43) > 0.5 ? 1 : -1); B.wo = sc.car.open > 0;
      if (car.v !== 0) B.av += (noise1(t * 2.6, 44) - 0.5) * 9 * dt * Math.min(1, Math.abs(car.v) / 25);
      B.av += (-16 * Math.sin(B.a) - 0.75 * B.av) * dt; B.a = clamp(B.a + B.av * dt, -1.1, 1.1); B.pv = car.v;
      B.dust = B.dust.filter((d) => t - d.t0 < 1.8);
    }
    const bounce = B.bt > -9 && t - B.bt < 0.8 ? B.bA * Math.sin((t - B.bt) * 26) * Math.exp(-(t - B.bt) * 7) : 0;
    const CORD = 4.2, bdx = Math.sin(B.a) * CORD, bdy = Math.cos(B.a) * CORD;      // the bulb, from the fan's hub
    // the scare: when it gets in, the bulb dies, it is in the cage with you, the light snaps back on, then dark again
    const itWhy = sc.state === 'lost' && /^IT /.test(sc.why || '');
    if (itWhy && C.scareT0 === undefined) C.scareT0 = t; if (!itWhy) C.scareT0 = undefined;
    const st = itWhy ? t - C.scareT0 : -1, scare = st >= 0 && st < 2.1, scareLit = scare && (st < 0.3 ? hash(Math.floor(st * 30), 45) > 0.45 : st >= 0.95 && st < 1.15), scareDark = scare && !scareLit;
    const cy = car.y + bounce, lv = car.floor, SF = (playing || sc.state === 'ready') ? storm(t) : { f: 0, k: 0 }, fl = SF.f;
    const DO = C.doorO || (C.doorO = new Float32Array(NF + 1)), DL = C.doorL || (C.doorL = new Float32Array(NF + 1)); if (dt === 0 && t < 0.05) { DO.fill(0); DL.fill(0); }      // how far each door stands open, and how much light is behind it
    const zOf = (w) => { if (!w.f && !w.hall) return -2; const tau = t - w.t0; if (tau < w.walkT) return -2; const u = clamp((tau - w.walkT) / (w.T - w.walkT), 0, 1); return u < 0.25 ? -1 + u / 0.25 : 0.85 * (u - 0.25) / 0.75; };      // a walk home: -2 crossing the landing, -1..0 from the landing to the threshold, 0..0.85 down the corridor
    // the other caller (rules: it.ringing, it.floor, it.look): a guest-shaped stand-in that arrives down its lit corridor and steps out like any guest; when it moves on, it goes back in
    if (playing && it.ringing) { const key = it.rings + ':' + it.floor + ':' + it.look; if (key !== C.itKey) { if (C.itQ && C.itQ.floor > 0) C.walkers.push({ g: C.itQ, kind: 'leave', t0: t, x0: GUESTX, x1: GUESTX, y: fy(C.itQ.floor) + 16, f: C.itQ.floor, T: 1.4, walkT: 0 }); C.itKey = key; C.itQ = { id: 8, fake: 1, look: it.look, floor: it.floor, t0: t, wait: 0, patience: 17, state: 'wait' }; } }
    if (C.itQ) { C.itQ.wait = t - C.itQ.t0; C.itLook = C.itQ.look; }
    const FQ = playing && it.ringing ? C.itQ : null;
    const ODDN = it.odd || '', isF = (q) => !!(q && q.fake), oddOf = (q, k) => isF(q) && ODDN === k;      // the other caller's one oddity tonight (rules: it.odd)
    const lamps = []; for (let f = 1; f <= NF; f++) lamps[f] = sc.waiting().some((q) => q.floor === f) || (FQ && FQ.floor === f) || C.walkers.some((w) => (w.kind === 'board' && w.g.floor === f && t - w.t0 < 0.7) || (w.kind === 'leave' && w.f === f && zOf(w) < 0.3));      // a room is lit while its caller waits, and while one goes home into it (the other caller's too: no dark door any more)
    const inCorr = (f, y) => {      // people inside a corridor, seen through its open doors: smaller with every step away (drawn before the leaves, so the doors close over them)
      const fig = (z, q, ph) => { const sz = 1 - 0.6 * z, fy2 = y + 12.5 - 9 * z; if (!(isF(q) && it.odd === 'shadow')) g.shadow(DX + 8, fy2 - 0.6, 6 * sz, 1.6 * sz); mini(fb, X(DX + 8), Y(fy2), castOf(q), { K: K * sz, id: isF(q) ? 28 : 20 + q.id, side: -1, walk: ph, claw: isF(q) && it.odd === 'hands' }); };
      C.walkers.forEach((w) => { if (w.kind === 'leave' && w.f === f) { const z = zOf(w); if (z >= 0) fig(z, w.g, (t - w.t0) * 3); } });
      sc.guests.forEach((q) => { if (q.state === 'wait' && q.floor === f && q.wait >= 0.15 && q.wait < 0.6) fig(0.75 * (1 - (q.wait - 0.15) / 0.45), q, q.wait * 3.2); });      // a new guest comes down the corridor as the doors open
      if (FQ && FQ.floor === f && FQ.wait >= 0.15 && FQ.wait < 0.6) fig(0.75 * (1 - (FQ.wait - 0.15) / 0.45), FQ, FQ.wait * 3.2);      // and so does the other caller
    };
    for (let f = 1; f <= NF; f++) { DO[f] = clamp(DO[f] + (lamps[f] ? 1 : -1) * dt / 0.55, 0, 1); DL[f] = clamp(DL[f] + (lamps[f] ? 1 : -1) * dt / 0.55, 0, 1); }      // the door swings in about half a second, on a lit corridor wherever someone rings
    const LA = C.lanA || (C.lanA = new Float32Array(NF + 1).fill(1)), LON = C.lanOn || (C.lanOn = new Uint8Array(NF + 1)); if (dt === 0 && t < 0.05) LA.fill(1);      // every landing's lantern: lit, except on the floor where it rings (the same moment its door opens on the dark: nothing new to read)
    for (let f = 1; f <= NF; f++) { LA[f] = clamp(LA[f] + dt / 0.5, 0, 1); const a = LA[f];      // every lantern stays lit (since 10 Dec: the lamp no longer tells)
      LON[f] = a > 0.9 ? 1 : a < 0.12 ? 0 : hash(Math.floor(t * 17) + f * 7, 61) > 0.55 ? 1 : 0; }
    const openK = car.open > 0 ? 1 : 0;      // its gate does not creep open: it is as still as a guest's until it is in
    const flick = scare ? (scareLit ? (st < 0.3 ? 1 : 1.3) : 0) : 1, LX = LAMPX + bdx, LY = cy - 16 + bdy + 2.6;
    // the sky over the roof turns towards dawn as the night runs out
    { const k = won ? 1 : clamp(1 - (sc.dawnLeft === undefined ? RU.DAWN : sc.dawnLeft) / RU.DAWN, 0, 1), R8 = fb.R, S8 = fb.S, top = Math.round(Y(WY0)), bot = Math.round(Y(72)); for (let sy = Math.max(BY, top); sy < Math.min(H, bot); sy++) { const v = (sy - top) / Math.max(1, bot - top); let r, sh; if (k < 0.7) { r = RI.skyA; sh = v < 0.4 ? 1 : v < 0.7 ? 2 : 3; } else if (k < 0.9) { r = RI.dawnA; sh = v < 0.3 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3; } else { r = v < 0.45 ? RI.dawnA : RI.dawnB; sh = v < 0.2 ? 2 : v < 0.45 ? 4 : v < 0.7 ? 0 : v < 0.9 ? 1 : 2; } if (k < 0.7 && r === RI.skyA) continue; for (let x = 0, i = sy * W; x < W; x++, i++) { if (R8[i] === RI.skyA || R8[i] === RI.dawnA || R8[i] === RI.dawnB || (k > 0.8 && R8[i] === RI.white)) { R8[i] = r; S8[i] = sh; } } } }
    // depth: the far city behind every window slides against the hotel as the view moves (parallax); mist drifts through the shaft; dust turns in the cage lamp
    { const R8 = fb.R, S8 = fb.S, EM8 = fb.EM, px0 = CV.x * 0.45, py0 = CV.y * 0.25, sky = RI.cloud, RCX = C.rcx || (C.rcx = new Float32Array(W)), RRF = C.rrf || (C.rrf = new Float32Array(W));
      for (let x = 0; x < W; x++) { const cx = (bx0 + x + 0.5) / K + px0; RCX[x] = cx; RRF[x] = 16 + fbm(cx * 0.012, 3) * 14 + (((cx / 23) | 0) % 3) * 4; }
      const CRW = Wd.cloudRows, cro = bx0 - (Wd.OXp || 0);
      for (let sy = BY; sy < H; sy++) { const wy = (by0 + sy - BY + 0.5) / K + WY0; if (wy > 640 || wy < 72) continue;
        let xa = 0, xb = W - 1; if (CRW) { const wr = by0 + sy - BY; xa = CRW[wr * 2] - cro; xb = CRW[wr * 2 + 1] - cro; if (CRW[wr * 2] < 0 || xb < 0 || xa >= W) continue; if (xa < 0) xa = 0; if (xb > W - 1) xb = W - 1; }      // only where this row of the drawing has window sky
        for (let x = xa, i = sy * W + xa; x <= xb; x++, i++) { if (R8[i] !== sky || EM8[i] !== 1) continue;
          const cx = RCX[x], roofs = RRF[x], f = Math.round((Y0 - wy) / FH), local = (wy - fy(f)) + 4 + py0 * 0.2;      // roof line in window rows, below which the city stands (worked out per column)
          if (local > roofs * 0.55 - 4) { if (Math.floor(cx) % 5 === 2 && Math.floor(local) % 4 === 1 && hash(((cx / 5) | 0) * 31 + ((local / 4) | 0) * 7, 21) > 0.93) { R8[i] = RI.fire; S8[i] = 2; } else { R8[i] = RI.hill; S8[i] = local > roofs * 0.55 + 4 ? 0 : 1; } }
          else if (local > roofs * 0.55 - 8) { R8[i] = RI.fog; S8[i] = 3; } } }
      TALLW.forEach((w) => { const y0 = Math.max(BY, Math.round(Y(w.top))), y1 = Math.min(H, Math.round(Y(w.bot))); if (y0 >= y1) return; const sink = (CV.y - w.bot) * 0.07;
        for (let x = Math.max(0, Math.round(X(w.x0))), x1 = Math.min(W, Math.round(X(w.x1))); x < x1; x++) {      // column by column: the roof line, the rain and the cloud bands depend on the column, not on every pixel
          const wx = (bx0 + x + 0.5) / K, cx = wx * 1.6 + 40, roof = 7 + fbm(cx * 0.03, 7) * 9 + ((((cx / 9) | 0) * 7) % 5) * 1.2, col = Math.floor(wx * 1.3), rain = hash(col, 81) > 0.45, rsp = 16 + hash(col, 82) * 12, roff = hash(col, 83) * 60 + t * rsp;
          let band = -1, cl = 0;
          for (let sy = y0; sy < y1; sy++) { const i = sy * W + x; if (R8[i] !== RI.moonsky || EM8[i] !== 1) continue; const wy = (by0 + sy - BY + 0.5) / K + WY0, local = w.bot - wy + sink;
            if (local < roof) { const lit = ((cx * 10) | 0) % 22 < 9 && ((local * 10) | 0) % 26 < 11 && hash(((cx / 2.2) | 0) * 31 + ((local / 2.6) | 0) * 7, 23) > 0.9; R8[i] = lit ? RI.fire : RI.hill; S8[i] = lit ? 2 : local > roof - 1 ? 2 : 1; }
            else if (local < roof + 2.5) S8[i] = 5;
            else { const bb = Math.floor(wy / 2.5); if (bb !== band) { band = bb; cl = noise1(wx * 0.07 + t * 0.06 + bb * 0.31, 93); } if (cl > 0.62) S8[i] = Math.max(2, S8[i] - (cl > 0.74 ? 2 : 1)); if (fl > 0.4) { R8[i] = RI.white; S8[i] = 5; } else if (fl > 0.1) S8[i] = Math.min(5, S8[i] + 1); }
            if (rain) { const ph = (((wy - roff) % 15) + 15) % 15; if (ph < 1.4) { if (R8[i] === RI.hill || R8[i] === RI.fire) { R8[i] = RI.moonsky; S8[i] = 2; } else S8[i] = Math.min(5, S8[i] + 1); } } } }
        if (fl > 0.05 && fl <= 0.4 && SF.d < 0.6) { let bxw = w.x0 + 5 + hash(SF.k, 74) * (w.x1 - w.x0 - 10), byw = w.top + 4;      // the bolt itself, white, down to the roofs
          for (let seg = 0; seg < 14 && byw < w.bot - 10; seg++) { const nx = clamp(bxw + (hash(SF.k * 17 + seg, 75) - 0.5) * 5, w.x0 + 1, w.x1 - 1), ny = byw + 2.5 + hash(SF.k * 13 + seg, 76) * 2;
            for (let q = 0; q <= 8; q++) { const px = Math.round(X(bxw + (nx - bxw) * q / 8)), py = Math.round(Y(byw + (ny - byw) * q / 8)); for (let d = -1; d <= Math.max(1, Math.round(K * 0.6)); d++) { const ii = py * W + px + d; if (py >= BY && py < H && px + d >= 0 && px + d < W && EM8[ii] === 1 && (R8[ii] === RI.white || R8[ii] === RI.moonsky)) { const core = d >= 0 && d < Math.max(1, Math.round(K * 0.6)); R8[ii] = core ? RI.white : RI.moonsky; S8[ii] = 5; } } }
            bxw = nx; byw = ny; } } });
      for (let k = 0; k < 2; k++) { const wyb = WY0 + ((t * (3 + k * 1.3) + k * 380) % (WY1 - WY0)), hb = 5 + k * 3;      // mist drifting up the stairwell: ragged ends, and it takes the light like the wall does (the lamp's stripes pass through it)
        for (let r = 0; r < hb; r++) { const sy0 = Math.round(Y(wyb + r)), sy1 = Math.round(Y(wyb + r + 1)), e = Math.min(r, hb - 1 - r);
          const lx = SX0 + 2 + (e < 1 ? 14 : e < 2 ? 6 : 0) + fbm(r * 0.7 + t * 0.2 + k * 9, 51) * 16, rx = SX1 - 2 - (e < 1 ? 14 : e < 2 ? 6 : 0) - fbm(r * 0.7 + t * 0.2 + k * 5, 52) * 16;
          for (let sy = Math.max(BY, sy0); sy < Math.min(H, sy1); sy++) for (let x = Math.max(0, Math.round(X(lx))), x1 = Math.min(W, Math.round(X(rx))); x < x1; x++) { const i = sy * W + x; if ((R8[i] === RI.cream || R8[i] === RI.wood) && EM8[i] === 0) { R8[i] = RI.fog; S8[i] = 3; } } } }
      for (let k = 0; k < 34; k++) { const sx2 = SX0 + 4 + hash(k, 191) * (SX1 - SX0 - 8), sy2 = cy - 70 + ((hash(k, 192) * 150 + t * (1.2 + hash(k, 193) * 2.4)) % 150), wob = Math.sin(t * (0.6 + hash(k, 194)) + k) * 2.5; g.rect(sx2 + wob, sy2, 0.45, 0.45, 'cream', hash(k, 195) > 0.5 ? 4 : 3, 0, 0); }      // dust drifting down through the light
      for (let k = 0; k < 14; k++) { const a = t * (0.15 + k * 0.021) + k * 1.7, dx = Math.cos(a) * 22 + Math.sin(a * 2.3) * 6, dy = Math.sin(a * 0.8) * 10 + ((t * 2 + k * 9) % 26) - 13; g.rect(LAMPX + dx, cy - 10 + dy, 0.5, 0.5, 'cream', 3, 0, 1); } }
    // the lamps: a sconce in every corridor, lit or not; the lobby's chandelier; the bells; the board's windows
    for (let f = 0; f <= NF; f++) {
      const y = fy(f), on = f === 0 || lamps[f];
      if (Y(y + 17) < BY || Y(y - 17) > H) { if (f > 0 && sc.board[f]) bulb(fb, f, Math.floor(t * 3) % 2 === 0); continue; }
      if (f === 0) { for (let k = -1; k <= 1; k++) g.ell(118.5 + k * 4, y - 9, 2, 2.6, 'fire', (px, py, nx, ny) => (ny < 0 ? 5 : 4), 0, 1); g.ring(118, y - 9, 9, 'fire', 3);
        C.walkers.forEach((w) => { if (w.hall) { const z = zOf(w); if (z >= 0) { const sz = 1 - 0.55 * z, fy2 = y + 15 - 7 * z; g.shadow(142, fy2 - 0.6, 6 * sz, 1.6 * sz); mini(fb, X(142), Y(fy2), castOf(w.g), { K: K * sz, id: 20 + w.g.id, side: -1, walk: (t - w.t0) * 3 }); } } }); }      // a guest going out through the hall, smaller with every step
      else { const x0 = DX, x1 = DX + 16, yt = y - 19.5, yb = y + 12.5;      // the double doorway into this floor's corridor
        const o = DO[f], ease = o * o * (3 - 2 * o), W2 = x1 - x0, H2 = yb - yt, leaf = 8 - 6.4 * ease;      // how far they stand open; each leaf narrows as it swings in on its hinge
        const lt = DL[f] > 0.02 || o === 0;      // a lit doorway, or one open on nothing
        if (o > 0) { const bx0 = x0 + W2 * 0.34, bx1 = x0 + W2 * 0.66, by0 = yt + H2 * 0.3, by1 = yt + H2 * 0.72;      // the corridor behind, in perspective: its far end lit (or not), walls, ceiling, a runner on the floor
          g.rect(x0 + leaf, yt, Math.max(0.1, W2 - 2 * leaf), H2, lt ? 'fire' : 'deep', (px, py) => { const wx2 = g.wx(px), wy2 = g.wy(py), u = (wx2 - x0) / W2, v = (wy2 - yt) / H2;
            if (wx2 >= bx0 && wx2 < bx1 && wy2 >= by0 && wy2 < by1) return lt ? ((wy2 - by0) / (by1 - by0) < 0.45 && Math.abs(u - 0.5) < 0.06 ? 5 : 4) : 0;
            const tf = v > 0.72 ? (v - 0.72) / 0.28 : 0, tc = v < 0.3 ? (0.3 - v) / 0.3 : 0, lw = u < 0.34 ? (0.34 - u) / 0.34 : 0, rw = u > 0.66 ? (u - 0.66) / 0.34 : 0;
            if (tf >= Math.max(lw, rw, tc)) return lt ? (Math.abs(u - 0.5) < 0.08 + tf * 0.2 ? 2 : 1) : 1;
            if (tc >= Math.max(lw, rw)) return lt ? 1 : 0;
            return lt ? (lw > rw ? 3 : 2) : 1; }, 0, 1); inCorr(f, y); }
        [[x0, 1], [x1, -1]].forEach(([hx, sd]) => { const lx0 = sd > 0 ? hx : hx - leaf;      // the leaves: mahogany, two panels each, a brass handle; lit on the edge when the room behind is lit
          { const cc = C.leafC || (C.leafC = new Int8Array(W)), rc = C.leafR || (C.leafR = new Int8Array(H)), xa = Math.max(Math.round(X(lx0)) - 1, 0), xb = Math.min(Math.round(X(lx0 + leaf)) + 1, W), ya = Math.max(Math.round(Y(yt)) - 1, 0), yb = Math.min(Math.round(Y(yt + H2)) + 1, H);      /* a pixel wider all round than the rectangle, so every pixel it paints has its classes */
            for (let px = xa; px < xb; px++) { const u = (g.wx(px) - lx0) / leaf; cc[px] = (sd > 0 ? u < 0.1 : u > 0.9) ? 4 : (sd > 0 ? u > 0.9 : u < 0.1) ? 1 : u > 0.2 && u < 0.8 ? 2 : 3; }      // 4 the lit edge, 1 the hinge, 2 the middle, 3 the rest
            for (let py = ya; py < yb; py++) { const v = g.wy(py) - yt; rc[py] = v < 0.8 ? 4 : v > 17 && v < 29.5 ? 2 : 3; }      // 4 the top, 2 the lower panel, 3 the rest
            g.rect(lx0, yt, leaf, H2, 'wood', (px, py) => { const c2 = cc[px], r2 = rc[py]; return c2 === 4 || r2 === 4 ? 4 : c2 === 1 ? 1 : r2 === 2 && c2 === 2 ? 2 : 3; }, 0, 0); }
          if (leaf > 2.5) { const gx0 = lx0 + leaf * 0.2, gw2 = leaf * 0.6; g.rect(gx0, yt + 2.5, gw2, 12, lt && DL[f] > 0.02 ? 'fire' : 'moonsky', (px, py) => { const v = (g.wy(py) - yt - 2.5) / 12, u = (g.wx(px) - gx0) / gw2; return lt && DL[f] > 0.02 ? (v < 0.5 ? 4 : 3) : (u + v * 0.6 < 0.45 ? 4 : v > 0.7 ? 2 : 3); }, 0, lt && DL[f] > 0.02 ? 1 : 0); g.rect(gx0 + gw2 / 2 - 0.3, yt + 2.5, 0.6, 12, 'wood', 2, 0, 0); g.rect(gx0, yt + 8.2, gw2, 0.6, 'wood', 2, 0, 0); }      // frosted glass in the upper panel, two by two panes
          if (o > 0.05 && lt) g.rect(sd > 0 ? hx + leaf - 0.6 : hx - leaf, yt, 0.6, H2, 'fire', 4, 0, 1);
          if (leaf > 4) g.rect(sd > 0 ? hx + leaf - 1.6 : hx - leaf + 0.8, y - 3, 0.8, 1.8, 'gold', 4, 0, 0); }); }
      if (f > 0) hallLamp(g, y, LON[f] === 1, 0);
      const bell = f > 0 && sc.board[f], blink = Math.floor(t * 3) % 2 === 0;
      g.ell(292, y - 3, 2.5, 2.5, 'red', bell ? (blink ? 5 : 4) : 1, 0, bell ? 1 : 0);
      if (f > 0 && bell) bulb(fb, f, blink);
      // the landing gate: closed bars on every floor; the one level with an open cage slides with it
      if (f > 0) live(g, f, y, t);
      { const here = f === lv && Math.abs(cy - y) < 3, kk = here ? openK : 0, lanG = f > 0 && LON[f] === 1, gw = 5.5 - 4 * kk, rm = here || lanG ? 'gold' : 'ink', s1 = here ? 1 : lanG ? 1 : 3; g.rect(GX, y - 16, 6, 32, lanG && !here ? 'wood' : 'rock', 1, 0, 3);
        for (let yy = y - 15; yy < y + 14; yy += 6) { g.line(GX + 0.3, yy, GX + 0.3 + gw, yy + 6, rm, s1, 0.7, 0, 3); g.line(GX + 0.3 + gw, yy, GX + 0.3, yy + 6, rm, s1 + 1, 0.7, 0, 3); }
        g.rect(GX, y - 16, 6, 1, 'gold', here ? 3 : 1, 0, 3); g.rect(GX, y + 15, 6, 1, 'gold', here ? 2 : 1, 0, 3); g.rect(GX + gw, y - 16, 0.8, 32, rm, s1 + 1, 0, 3); }
      { const s2 = f === 0 ? 'L' : String(f), two = s2.length > 1, k2 = two ? 0.88 : 1.15, x0 = 152.4, x1 = 161.6, y0 = y - 7, y1 = y + 0.6, mine = sc.rider && sc.rider.dest === f;      // the floor's number on a lit enamel sign hung on the middle of the gate, beside the cage when it stands level (10 Dec: "On the phone I don't see wich floor is wich number")
        g.rect(x0, y0, x1 - x0, y1 - y0, 'gold', (px, py) => (g.top(py, y0) ? 5 : g.bot(py, y0, y1 - y0) ? 2 : mine ? 4 : 3), 0, 1);
        g.rect(x0 + 0.7, y0 + 0.7, x1 - x0 - 1.4, y1 - y0 - 1.4, mine ? 'fire' : 'cream', mine ? 5 : 4, 0, 1);
        g.digits(s2, (x0 + x1) / 2, y0 + 0.7 + (y1 - y0 - 1.4 - 5 * k2) / 2, k2, 'ink', 0, 1); }      // the rider's floor glows gold
      if (f > 0 && u > 0.5) { const rg = !!sc.board[f], sw = rg ? Math.sin(t * 40) * 0.8 : 0, e = rg ? 1 : 0;      // the call bell over the landing gate: it shakes when this floor rings
        g.rect(156.7, y - 17, 0.6, 1.4, 'ink', 2); g.ell(157 + sw * 0.6, y - 14.2, 1.9, 1.9, 'gold', (px, py, nx, ny) => (rg ? (nx - ny > 0.3 ? 5 : 3) : (nx - ny > 0.3 ? 2 : 1)), 0, e); g.rect(154.9 + sw, y - 13.2, 4.2, 0.7, 'gold', rg ? 4 : 1, 0, e);
        if (rg) { g.rect(156.7 + sw * 1.6, y - 12.6, 0.7, 0.8, 'ink', 1, 0, 1); if (Math.floor(t * 6) % 2 === 0) { g.line(153.6, y - 16.2, 152.6, y - 14.6, 'gold', 4, 0.5, 0, 1); g.line(153.4, y - 13.4, 152.2, y - 12.6, 'gold', 4, 0.5, 0, 1); g.line(160.4, y - 16.2, 161.4, y - 14.6, 'gold', 4, 0.5, 0, 1); g.line(160.6, y - 13.4, 161.8, y - 12.6, 'gold', 4, 0.5, 0, 1); } } }
    }
    // the pulley over the shaft, the cable, the counterweight sliding the other way, and the cage
    { const py = fy(NF) - 21; g.rect(LAMPX - 14, py - 6, 28, 7, 'ink', (px, qy) => (g.top(qy, py - 6) ? 3 : 2)); g.ell(LAMPX, py, 6, 6, 'gold', (px, qy, nx, ny) => (nx * nx + ny * ny < 0.2 ? 1 : nx * 0.5 - ny * 0.6 > 0.2 ? 4 : 3)); g.ell(LAMPX, py, 2, 2, 'ink', 2); const ra = -car.y / 6; for (let k = 0; k < 3; k++) { const a = ra + k * Math.PI / 3; g.line(LAMPX - Math.cos(a) * 5, py - Math.sin(a) * 5, LAMPX + Math.cos(a) * 5, py + Math.sin(a) * 5, 'ink', 2, 0.8); } }
    const cwY = fy(NF) + fy(0) - cy;
    g.rect(SX1 - 9, fy(NF) - 17, 1, cwY - 14 - (fy(NF) - 17), 'rock', 3); g.rect(SX1 - 13, cwY - 14, 8, 28, 'rock', (px, py) => (g.left(px, SX1 - 13) ? 1 : g.right(px, SX1 - 13, 8) ? 3 : Math.floor(g.wy(py)) % 7 === 0 ? 1 : 2), 1);
    g.rect(LAMPX - 1, fy(NF) - 17, 2, cy - 28 - (fy(NF) - 17), 'rock', (px) => (g.wx(px) >= LAMPX ? 3 : 2));
    { const x = CARX, y0 = cy - 17, x1 = x + CARW, mx = LAMPX;      // the cage: an open birdcage of black iron with brass trim, a fan of iron rays over it, a bare bulb inside
      const IR = (x0, yy, w, h, sh) => g.rect(x0, yy, w, h, 'ink', sh, 1);
      // the fan: a half-moon of iron rays over the top rail, a brass rim, the floor dial at its hub; the cable meets it at a finial
      { const rx = CARW / 2, ry = 10;
        for (let py = Math.round(Y(y0 - ry - 1)); py < Math.round(Y(y0 - 1)); py++) for (let px = Math.round(X(x)); px < Math.round(X(x1)); px++) {
          const v = fanAt(g.wx(px + 0.5) - mx, y0 - 1 - g.wy(py + 0.5)); if (v >= 2) fb.put(px, py, v === 4 ? 'gold' : 'ink', v === 4 ? 3 : v === 3 ? 1 : 2, 1); }
        g.rect(mx - 1, y0 - ry - 4, 2, 4, 'gold', 2, 1); g.ell(mx, y0 - ry - 4.5, 1.6, 1.6, 'gold', (px, py, nx, ny) => (nx - ny > 0.3 ? 4 : 2), 1); }
      // the top rail and the floor dial on it: a brass half-moon, a cream face, a red needle that sweeps with the floors
      IR(x, y0 - 1, CARW, 2, 1); g.rect(x, y0 - 1, CARW, 1, 'gold', 3, 1);
      { const dx = mx, dy = y0 - 1; fb.clip = Math.round(Y(dy)); g.ell(dx, dy, 7, 6, 'gold', (px, py, nx, ny) => (ny < -0.6 ? 4 : 2), 1); g.ell(dx, dy, 5, 4.2, 'cream', 4, 1); fb.clip = 0; const a = Math.PI + clamp((Y0 - cy) / (FH * NF), 0, 1) * Math.PI; g.line(dx, dy - 0.5, dx + Math.cos(a) * 4.2, dy - 0.5 + Math.sin(a) * 3.4, 'red', 3, 0.8, 1); g.rect(dx - 0.8, dy - 1.4, 1.6, 1.6, 'ink', 1, 1); }
      // the back: tall iron bars and two rails; through them, the well
      for (let bx = x + 6; bx < x1 - 3; bx += 5) IR(bx, y0 + 1, 1, 30, 2);
      IR(x + 2, y0 + 10, CARW - 4, 1, 2); IR(x + 2, y0 + 21, CARW - 4, 1, 2);
      { const IW = C.iron && C.iron.K === K ? C.iron : (C.iron = (() => { const pts = []; for (let dy = Math.round(K); dy < Math.round(31 * K); dy++) { const v = (dy + 0.5) / K; if (v > 3.9 && v < 22.6) continue; for (let dx = Math.round(2 * K); dx < Math.round((CARW - 2) * K); dx++) { const u = (dx + 0.5) / K; if (ironAt(u, v)) pts.push(dx, dy, u > CARW / 2 ? 3 : 2); } } return { K, pts }; })()), ox = Math.round(X(x)), oy = Math.round(Y(y0)), P = IW.pts;      // brass ironwork: waves over the floor, festoons under the top rail (its pixels worked out once per scale)
        for (let k = 0; k < P.length; k += 3) fb.put(ox + P[k], oy + P[k + 1], 'gold', P[k + 2], 1); }
      // the uprights: black iron, a brass knob at the top and foot
      [x, x1 - 2].forEach((ux) => { IR(ux, y0, 2, 31, (px, py) => ((((g.wy(py) - g.wx(px)) * 1.25) % 2.5 + 2.5) % 2.5 < 1.1 ? 3 : 1)); g.rect(ux - 0.5, y0 - 2, 3, 1.5, 'gold', 3, 1); });      // twisted iron posts
      [[x + 3.5, 1], [x1 - 3.5, -1]].forEach(([vx, sd]) => { g.ring(vx, y0 - 3.4, 2.1, 'gold', 4); g.ring(vx + sd * 0.5, y0 - 3.1, 1, 'gold', 3); });      // brass volutes at the foot of the dome
      // the floor: planks with a brass edge; under it an iron skirt that hangs in a shallow arch, and a pendant
      g.rect(x, y0 + 31, CARW, 3, 'plank', (px, py) => (g.top(py, y0 + 31) ? 4 : 2), 1); g.rect(x, y0 + 31, CARW, 1, 'gold', 3, 1);
      for (let px = Math.round(X(x + 1)); px < Math.round(X(x1 - 1)); px++) { const u = (g.wx(px + 0.5) - mx) / (CARW / 2 - 1), dep = 1.5 + 2.5 * Math.sqrt(Math.max(0, 1 - u * u)); for (let py = Math.round(Y(y0 + 34)); py < Math.round(Y(y0 + 34 + dep)); py++) fb.put(px, py, 'ink', py >= Math.round(Y(y0 + 34 + dep)) - 1 ? 3 : 1, 1); }
      g.ell(mx, y0 + 37.8, 1.4, 1.8, 'gold', (px, py, nx, ny) => (nx - ny > 0.3 ? 4 : 2), 1);
      // the bare bulb under the hub
      { const hx = mx + bdx, hy = y0 + 1 + bdy, on = !scareDark; g.line(mx, y0 + 1, hx, hy, 'ink', 2, 0.6, 1); g.rect(hx - 1.5, hy - 0.4, 3, 1.4, 'gold', 3, 1, 1); g.ell(hx, hy + 2.6, 2.4, 2.8, on ? 'fire' : 'rock', on ? (px, py, nx, ny) => (nx * nx + ny * ny < 0.35 ? 5 : 4) : 1, 0, on ? 1 : 0); }
      // the lever: a brass quadrant on the right, the handle leaning with the throttle
      { const qx = x + CARW - 7, qy = y0 + 20; fb.clip = Math.round(Y(qy + 0.6)); g.ell(qx, qy, 5, 5, 'gold', 2, 1); g.ell(qx, qy, 4, 4, 'ink', (px, py, nx, ny) => (nx - ny > 0.6 ? 3 : 1), 1); fb.clip = 0; g.rect(qx - 5, qy, 10, 1, 'gold', 3, 1); const a = -Math.PI / 2 + car.th * 0.9; const hx = qx + Math.cos(a) * 9, hy = qy + Math.sin(a) * 9; g.line(qx, qy, hx, hy, 'gold', 3, 2, 1); g.rect(hx - 1, hy - 1, 3, 3, 'ink', 2, 1); C.lever = [X(hx), Y(hy)]; }
      // the cage's gate: a brass scissor gate that folds to the left as it opens
      { const gw = 8 - 6.5 * openK, gx0 = x + 1.5, gx1 = gx0 + gw, cell = 6;
        for (let yy = y0 + 1; yy < y0 + 30; yy += cell) { g.line(gx0, yy, gx1, yy + cell, 'gold', 2, 0.8, 1); g.line(gx1, yy, gx0, yy + cell, 'gold', 3, 0.8, 1); }
        g.rect(gx1 - 0.5, y0 + 1, 1, 30, 'gold', 3, 1); }
      [[x + 1, y0 + 10.5], [x1 - 1, y0 + 10.5], [x + 1, y0 + 21.5], [x1 - 1, y0 + 21.5]].forEach(([rx, ry]) => { g.ell(rx, ry, 1.6, 1.6, 'gold', (px, py, nx, ny) => (nx - ny > 0.4 ? 4 : nx - ny < -0.5 ? 1 : 3), 1); g.ell(rx, ry, 0.6, 0.6, 'gold', 5, 1); });      // brass rosettes where the rails meet the uprights
      for (let px = Math.round(X(x + 2)), k = 0; px < Math.round(X(x1 - 2)); px++) { const u = (g.wx(px + 0.5) - x - 2) / (CARW - 4); if (Math.abs(u - 0.5) > 0.46) continue; const s2 = Math.round(Y(y0 + 31)); if (fb.R[s2 * W + px] === RI.gold) { const sc2 = Math.abs(((u * 7 + bdx * 0.05) % 1) - 0.5) < 0.04; if (sc2) fb.S[s2 * W + px] = 5; } }      // the brass edge of the floor catches the bulb in moving glints
      fb.outline(1, false);
      [[mx - 6, y0 - 1], [x + 1, y0 + 31], [x1 - 1, y0 + 10.5], [mx + 4, y0 - 9]].forEach(([gx, gy], k) => { const ph = (t * 0.55 + k * 0.29 + bdx * 0.03) % 1; if (ph < 0.12) { const r = Math.round(K * (ph < 0.06 ? ph / 0.06 : (0.12 - ph) / 0.06) * 1.6), cxp = Math.round(X(gx)), cyp = Math.round(Y(gy)); for (let d = -r; d <= r; d++) { fb.put(cxp + d, cyp, 'gold', 5, 0, 1); fb.put(cxp, cyp + d, 'gold', 5, 0, 1); } } });      // a glint winks on the brass now and then
    }
    // people: guests waiting at their gates, the one riding with you, those walking in or away; and the other caller
    sc.guests.forEach((q) => {
      const pv = C.prev[q.id]; C.prev[q.id] = q.state;
      if (pv && pv !== q.state) {
        if (q.state === 'ride') C.walkers.push({ g: q, kind: 'board', t0: t, x0: GUESTX, x1: CABX + 5, y: cy + 15 });
        if (q.state === 'done') { C.saluteT = t; const f = lv >= 0 ? lv : q.dest; C.walkers.push(f > 0 ? { g: q, kind: 'leave', t0: t, x0: CABX + 5, x1: GUESTX, y: fy(f) + 16, f, T: 2.3, walkT: 0.95 } : { g: q, kind: 'leave', t0: t, x0: CABX + 5, x1: 142, y: fy(0) + 16, f: 0, hall: 1, T: 2.6, walkT: 1.05 }); }      // in the lobby they go out through the lit hall
        if (q.state === 'gone') C.walkers.push(q.floor > 0 ? { g: q, kind: 'leave', t0: t, x0: GUESTX, x1: GUESTX, y: fy(q.floor) + 16, f: q.floor, T: 1.4, walkT: 0 } : { g: q, kind: 'leave', t0: t, x0: GUESTX, x1: 28, y: fy(q.floor) + 16 });
      }
    });
    C.walkers = C.walkers.filter((w) => t - w.t0 < (w.kind === 'board' ? 0.7 : w.T || 2.6));
    const blinkOf = (k) => ((t * 0.31 + k * 0.173) % 1) < 0.035, breathOf = (k) => ((t * 0.42 + k * 0.29) % 1) < 0.45;
    const shadowQ = (q, x, y, rx, ry) => { if (!oddOf(q, 'shadow')) g.shadow(x, y, rx, ry); }, idQ = (q) => (isF(q) ? 28 : 20 + q.id);
    // the 'wet' oddity (since 11 Dec, "do something els than floating"): it has come in from the rain, and every guest comes from a dry room. Drops run off its fingers and its coat, and where it stands a puddle spreads on the carpet
    const puddleAt = (gk, x, yF, st, k = 1) => { const e = clamp(st / 6, 0, 1), rx = (3 + 6.5 * e * (2 - e)) * k, ry = rx * 0.22;
      gk.ell(x + 0.6, yF - 0.6, rx, ry, 'water', (px, py, nx, ny) => (ny > 0.5 ? 5 : ny > 0.1 ? 4 : 3)); return () => { gk.rect(x + 0.6 - rx * 0.62, yF - 0.6 - ry * 0.55, rx * 0.7, 0.32, 'fire', 4); gk.rect(x + 0.6 - rx * 0.4, yF - 0.6 - ry * 0.55 + 0.32, rx * 0.42, 0.26, 'white', 4); if (Math.sin(t * 3.1 + x) > -0.2) gk.rect(x + 0.6 + rx * 0.62, yF - 0.6 + ry * 0.15, 0.4, 0.3, 'white', 5); }; };      // the sheen goes on after the shadow: the lit doorway behind it, mirrored in the water, and a glint
    const puddleQ = (q, x, yF, st) => (!oddOf(q, 'wet') || st < 0 ? null : puddleAt(g, x, yF, st));
    const dripsAt = (gk, x, yF, lean, wave, c, seed) => { const bw = c.bw || 1, bh = c.bh || 1;
      [[-4.55, -7.6, 0.71, 0], [4.55, -7.6, 0.83, 0.45], [-1.6, -8.2, 0.97, 0.2]].forEach(([dx, dy, per, ph]) => { if (wave !== undefined && dx < -4) return;      // fingertips, the hem of the coat; not the hand that waves
        const p = (((t + ph * per + seed * 0.13) % per) + per) % per / per, xs = x + (dx + (dx * dx > 9 ? (lean || 0) * 0.9 : 0)) * bw, y0 = yF + dy * bh, yf = yF - 0.25;
        if (p < 0.85) { const a = p / 0.85, yy = y0 + (yf - y0) * a * a; gk.rect(xs - 0.15, yy - 0.95, 0.3, 0.6, 'white', 3); gk.rect(xs - 0.22, yy - 0.42, 0.44, 0.42, 'white', 5); } else gk.rect(xs - 0.75, yf - 0.24, 1.5, 0.24, 'white', 4); }); };      // a drop, a fall that quickens, a splash
    const dripsQ = (q, x, yF, lean, wave) => { if (oddOf(q, 'wet') && K >= 2.7) dripsAt(g, x, yF, lean, wave, castOf(q), q.id); };
    const wallShadow = (id, ox, oy) => { const bx = fb.box[id]; if (!bx) return; const dx = Math.round(ox * K), dy = Math.round(oy * K), S8 = fb.S, E8 = fb.EM, D8 = fb.ID, M = C.wsm || (C.wsm = new Uint8Array(W * H)), list = C.wsl || (C.wsl = []); list.length = 0;      // the caller's shadow thrown on the doorway behind it by the light from the shaft: everyone has one, or nearly everyone
      for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0], i = py * W + bx[0]; px <= bx[2]; px++, i++) { if (D8[i] !== id) continue; const tx = px - dx, ty = py + dy; if (tx < 0 || tx >= W || ty < BY || ty >= H) continue; const j = ty * W + tx; if (D8[j] !== 0 || M[j] || E8[j] === 2) continue; M[j] = 1; list.push(j); }
      for (let k = 0; k < list.length; k++) { const j = list[k]; M[j] = 0; S8[j] = Math.max(0, S8[j] - 2); } };
    const waitFig = (q, c) => { const y = fy(q.floor) + 16; if (!onScreen(y)) return; const fret = q.wait > q.patience - 7, still = oddOf(q, 'still'), look = oddOf(q, 'stare') ? 0 : Math.sin(t * 0.9 + q.id * 2.3) > 0.8 ? -0.6 : 1,      /* a guest watches the lift and now and then glances away; it never looks anywhere but at you */ claw = oddOf(q, 'hands');      // the oddities: no shadow; never a breath, a blink or a sway; eyes on you, not on the lift; wet from the rain; fingers too long
      if (q.wait < 1.15) { if (q.wait < 0.6) return; const out = (q.wait - 0.6) / 0.55, e = out * out * (3 - 2 * out), yy = y - 3.5 + 3.5 * e; shadowQ(q, GUESTX, yy - 1, 7, 2); mini(fb, X(GUESTX), Y(yy), c, { K, id: idQ(q), side: -1, walk: out < 0.92 ? q.wait * 3.2 : undefined, blink: still ? false : blinkOf(q.id), lean: Math.sin(out * Math.PI) * 0.5, look, claw }); if (!oddOf(q, 'shadow')) wallShadow(idQ(q), 2.6, 0.6); dripsQ(q, GUESTX, yy, Math.sin(out * Math.PI) * 0.5); return; }      // the doors swing open and the caller steps out of the lit room, towards us
      const dcar = Math.abs(cy - fy(q.floor)), hail = dcar > 6 && dcar < FH * 2.4 ? t * (fret ? 14 : 9) + q.id : undefined;      // the lift is near but not here: an arm goes up
      const lean = still ? 0 : fret ? Math.sin(t * 2.4 + q.id) * 1.1 : Math.sin(t * 0.8 + q.id * 1.7) * 0.35, sheen = puddleQ(q, GUESTX, y, q.wait - 1.15);
      shadowQ(q, GUESTX, y - 1, 7, 2); if (sheen) sheen(); mini(fb, X(GUESTX), Y(y), c, { K, id: idQ(q), side: -1, worry: fret, expr: fret ? 'worry' : hail !== undefined ? 'hope' : dcar <= 6 ? 'smile' : 'calm', look, wave: hail, blink: still ? false : blinkOf(q.id), breath: still ? false : breathOf(q.id), lean, claw }); if (!oddOf(q, 'shadow')) wallShadow(idQ(q), 2.6, 0.6); dripsQ(q, GUESTX, y, lean, hail); };
    const onScreen = (y) => Y(y) > BY - 40 * K && Y(y) < H + 10 * K;
    sc.guests.forEach((q) => {
      const c = castOf(q), w0 = C.walkers.find((v) => v.g === q), away = !!w0 && Math.abs(cy + 15 - w0.y) > 2; let w = w0;      // away: the cage has already left the floor this walk began on
      if (w && w.kind === 'board' && away) { C.walkers.splice(C.walkers.indexOf(w), 1); w = null; }      // driven off before they were in: they are in (never left walking on air)
      if (w && w.kind === 'leave' && (w.f > 0 || w.hall)) { const tau = t - w.t0; let x = w.x1, yy = w.y, lean = 0;
        if (tau < w.walkT) { const a = tau / w.walkT, e = a < 0.15 ? (a / 0.15) * (a / 0.15) * 0.15 : a; x = w.x0 + (w.x1 - w.x0) * e; lean = -1.2 * Math.min(1, a / 0.15); if (away && x > GX - 2) x = GX - 2; }
        else { const z = zOf(w); if (z >= 0) return; yy = w.y - 3.5 * (z + 1); }
        if (!onScreen(yy)) return; shadowQ(q, x, yy - 1, 7, 2); mini(fb, X(x), Y(yy), c, { K, id: idQ(q), side: -1, walk: (t - w.t0) * 3, blink: oddOf(q, 'still') ? false : blinkOf(q.id), lean, expr: 'smile', look: oddOf(q, 'stare') ? 0 : undefined, claw: oddOf(q, 'hands') }); dripsQ(q, x, yy, lean); return; }
      if (w) { const a = clamp((t - w.t0) / (w.kind === 'board' ? 0.7 : 2.4), 0, 1), dir = Math.sign(w.x1 - w.x0); let x, lean; if (w.kind === 'board') { const u = a < 0.2 ? 0 : (a - 0.2) / 0.8, e = u < 0.6 ? (u / 0.6) * (u / 0.6) * (3 - 2 * u / 0.6) * 1.06 : 1.06 - 0.06 * ((u - 0.6) / 0.4); x = w.x0 - dir * 1.5 * Math.sin(Math.min(1, a / 0.2) * Math.PI) + (w.x1 - w.x0) * e; lean = dir * (a < 0.2 ? -0.8 * Math.sin(a / 0.2 * Math.PI) : u < 0.8 ? 1.4 : 1.4 * (1 - u) / 0.2); } else { const e = a < 0.15 ? (a / 0.15) * (a / 0.15) * 0.15 : a; x = w.x0 + (w.x1 - w.x0) * e; lean = dir * (a < 0.15 ? 1.2 * a / 0.15 : a > 0.92 ? 1.2 * (1 - a) / 0.08 : 1.2); } if (w.kind !== 'board' && away && x > GX - 2) x = GX - 2; /* stepped out as the cage left: already on the landing */ if (!onScreen(w.y)) return; g.shadow(x, w.y - 1, 7, 2); mini(fb, X(x), Y(w.y), c, { K, id: 20 + q.id, walk: a > 0.1 && a < 0.97 ? (t - w.t0) * 3 : undefined, blink: blinkOf(q.id), lean, expr: w.kind === 'board' ? 'smile' : 'calm' }); return; }
      if (q.state === 'wait') waitFig(q, c);
      else if (q.state === 'ride' && q === sc.rider) { g.shadow(CABX + 5, cy + 14, 7, 2); mini(fb, X(CABX + 5), Y(cy + 15), c, { K, id: 20 + q.id, side: LX >= CABX + 5 ? 1 : -1, blink: blinkOf(q.id), breath: breathOf(q.id), expr: fl > 0.45 ? 'fear' : 'calm', look: 0, lean: clamp(B.a * 2.4, -1.3, 1.3) }); }      // no fear at any gate: nothing in the cage knows before you do
    });
    // the other caller, dressed as one of tonight's guests: drawn by the very code that draws them, with its one oddity; moving on, it goes back in through its door like a guest who gave up
    if (FQ) { if (FQ.wait >= 0.6) waitFig(FQ, castOf(FQ)); }
    C.walkers.forEach((w) => { if (isF(w.g) && w.kind === 'leave' && w.f > 0) { if (oddOf(w.g, 'wet') && t - w.t0 < w.T * 0.92 && onScreen(w.y)) puddleAt(g, GUESTX, w.y, 6, 1 - (t - w.t0) / w.T)();      /* the water it stood in stays behind a moment, shrinking, as it walks off */ const z = zOf(w); if (z >= 0) return; const yy = w.y - 3.5 * (z + 1); if (!onScreen(yy)) return; shadowQ(w.g, GUESTX, yy - 1, 7, 2); mini(fb, X(GUESTX), Y(yy), castOf(w.g), { K, id: 28, side: -1, walk: (t - w.t0) * 3, blink: false, expr: 'calm', look: oddOf(w.g, 'stare') ? 0 : undefined, claw: oddOf(w.g, 'hands') }); dripsQ(w.g, GUESTX, yy, 0); } });
    let eyes = null;
    if (scare && st >= 0.3) eyes = mini(fb, X(CABX + (sc.rider ? -3 : 8)), Y(cy + 15), trueOf(C.itLook === undefined ? it.look : C.itLook), { K, id: 19, off: true, reach: st >= 0.95 ? 0.7 : 0.25, lean: st >= 0.95 ? 2.6 : 1.2 });      // once it is in, the guest it wore has its own face
    // you, at the lever
    g.shadow(CABX + 21, cy + 14, 7, 2);
    porter(fb, X(CABX + 21), Y(cy + 15), { K, id: 2, side: LX >= CABX + 21 ? 1 : -1, worry: scare, expr: scare || fl > 0.45 ? 'fear' : !scare && (won || (playing && t - (C.saluteT === undefined ? -9 : C.saluteT) < 1.6)) ? 'smile' : 'calm', look: car.open > 0 || (lv > 0 && lamps[lv]) ? -1 : 0, salute: !scare && (won || (playing && t - (C.saluteT === undefined ? -9 : C.saluteT) < 0.95)), lean: scare && st >= 0.95 ? 1.8 : clamp(-car.v / 60, -1, 1) * 1.3 + (car.th ? 0.5 : 0), breath: Math.floor(t * 1.3) & 1, blink: ((t * 0.37) % 1) < 0.045, lever: C.lever, flash: !itWhy && sc.state === 'lost' && sc.endT < 1.2 && Math.floor(t * 12) % 2 === 0 });
    // moths round the bulb and round every lit corridor lamp; dust shaken off the cage by a hard stop
    if (u > 0.5) { const moth = (cx, cy2, k, r) => { const a = t * (2.3 + k * 0.41) + k * 2.1 + Math.sin(t * 4.7 + k) * 0.9, rr = r * (0.7 + 0.35 * Math.sin(t * 1.3 + k * 1.9)), x = cx + Math.cos(a) * rr * 1.4, y = cy2 + Math.sin(a) * rr * 0.75 + Math.sin(t * 9 + k) * 0.5;
        const px = Math.round(X(x)), py = Math.round(Y(y)), s = Math.max(1, Math.round(K * 0.45)), up = Math.floor(t * 22 + k * 5) % 2; fb.rect(px, py, s, s + 1, 'cream', 4, 0, 1); fb.rect(px - s, py - (up ? s : 0), s, s, 'cream', 3, 0, 1); fb.rect(px + s, py - (up ? s : 0), s, s, 'cream', 3, 0, 1); };
      if (flick > 0) for (let k = 0; k < 3; k++) moth(LX, LY, k, 4.5);
      for (let f = 1; f <= NF; f++) if (LON[f] && onScreen(fy(f))) for (let k = 0; k < 2; k++) moth(DX + 8, fy(f) - 16.5, 7 + f * 3 + k, 3.2);
      B.dust.forEach((d, j) => { const a = t - d.t0, x = d.x + d.vx * a + Math.sin(a * 3 + j) * 0.6, y = d.y + 5 * a + 3 * a * a; if (hash(j, 46) < a / 1.8) return; const near = Math.abs(y - LY) < 30; fb.rect(Math.round(X(x)), Math.round(Y(y)), Math.max(1, Math.round(K * 0.4)), Math.max(1, Math.round(K * 0.4)), near ? 'cream' : 'fog', near ? 3 : 2, 0, 1); }); }
    // the near layer: black iron beams and chains between the camera and the hotel; they slide past faster than the floors (parallax 1.35), only in the close-up
    if (C.level === SCALES.length - 1 && !C.zoom) {
      const P = 1.35, s1 = K * P / 2.5, mid = BY + h / 2, lampY = Y(cy - 12), put = (x, y, sh) => { if (x >= 0 && x < W && y >= BY && y < H) { const i = y * W + x, warm = sh >= 2 && Math.abs(y - lampY) < 130; fb.R[i] = warm ? RI.gold : sh >= 2 ? RI.fog : RI.ink; fb.S[i] = warm ? (Math.abs(y - lampY) < 60 ? 2 : 1) : sh >= 2 ? 1 : sh; fb.EM[i] = 1; fb.ID[i] = 0; } };
      NEAR.forEach(([wyb, sx, links], k) => {      // a chain from the dark above, ending in a hook, at the screen's right edge
        const link = Math.round(7 * s1), hy = Math.round(mid + (wyb - CV.y) * K * P), top = hy - links * link; if (top > H || hy + 20 < BY) return;
        const sw = Math.sin(t * 0.8 + k * 1.9) * 0.03 + clamp(-(C.camV || 0) * 0.0015, -0.12, 0.12), ax = sx;
        for (let j = 0; j < links; j++) { const ly = top + j * link, lx = Math.round(ax + Math.sin(sw) * (ly - top)); if (ly + link < BY) continue;
          if (j % 2 === 0) { for (let a = 0; a < 22; a++) { const an = a / 22 * TAU; for (let w = 0; w < 2; w++) put(Math.round(lx + Math.cos(an) * (2.4 - w * 0.5) * s1), Math.round(ly + 3.5 * s1 + Math.sin(an) * (4.4 - w * 0.5) * s1), w === 0 && an > Math.PI * 0.6 && an < Math.PI * 1.4 ? 2 : 0); } }
          else for (let q = -1; q < link + 1; q++) { put(lx - 1, ly + q, 2); put(lx, ly + q, 0); put(lx + 1, ly + q, 0); } }
        const hx = Math.round(ax + Math.sin(sw) * (hy - top)); for (let a = 0; a < 20; a++) { const an = -Math.PI * 0.15 + a / 19 * Math.PI * 1.3; for (let w = 0; w < 3; w++) put(Math.round(hx - 3 * s1 + Math.cos(an) * (5 - w * 0.6) * s1), Math.round(hy + 4 * s1 + Math.sin(an) * (5 - w * 0.6) * s1), w === 0 ? 1 : 0); }
        for (let w = 0; w < 3; w++) put(Math.round(hx - 3 * s1 - 5 * s1 * Math.cos(Math.PI * 0.15)) + w - 1, Math.round(hy + 4 * s1 - 5 * s1 * Math.sin(Math.PI * 0.15)) - 1, 0);
      });
    }
    // light: the cage's lamp, which flickers while it is at the gate; and its spill through the gate into whatever corridor you stand level with
    if (flick > 0) g.light2(LX, LY, 86, 4.2 * flick, CARX + 2, cy, 56 + 20 * openK, 2.9 * flick);
    // its eyes: pale when the cage is near, red when you are level; always at the end of a lost run
    if (eyes) { const show = end && !won; if (show) { const red = true; const ek = eyes.k || K, fx = 0.4 + (eyes.look || 0) * 0.55 - 0.4, gs = 0.2; [-1, 1].forEach((sd) => { if (red) { const ex = eyes.x + (fx + sd * 1.45) * ek, ey = eyes.y + 0.1 * ek; fb.ell(ex, ey, Math.max(1.2, 0.44 * ek), Math.max(1, 0.38 * ek), 'red', 3, 0, 1); fb.ell(ex, ey, Math.max(0.7, 0.22 * ek), Math.max(0.6, 0.2 * ek), 'red', 5, 0, 1); } else fb.rect(Math.round(eyes.x + (fx + sd * 1.45 - gs / 2) * ek), Math.round(eyes.y + (0.1 - gs / 2) * ek), Math.max(1, Math.round(gs * ek)), Math.max(1, Math.round(gs * ek)), 'white', 5, 0, 1); }); /* a pale pinpoint in each black eye, following the lift; red and glowing when it is at your gate or in with you */ if (end && !scare) ring(fb, eyes.x, eyes.y + 14 * K, 24 * K, 'red', 4); } }
    // the frame: its edges two clean steps darker (a rounded frame round the gate); when it stands at your gate, the dark turns red and the frame closes in on a heartbeat
    if (!C.vig || C.vig.length !== W * H) { C.vig = new Float32Array(W * H); const cxv = W / 2 + 10, cyv = BY + (H - BY) * 0.5; for (let yy = BY; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const uu = (xx - cxv) / (W * 0.56), vv = (yy - cyv) / ((H - BY) * 0.55); C.vig[yy * W + xx] = uu * uu * uu * uu + vv * vv * vv * vv; } }
    const danger = false, beat = danger ? ((t * 1.5) % 1 < 0.12 || ((t * 1.5) % 1 > 0.22 && (t * 1.5) % 1 < 0.32) ? 0.3 : 0.12) : 0, VIG = C.vig, vOn = false, v1 = 9, v2 = 9;
    const halo = flick > 0 && u > 0.5, hbx = X(LX), hby = Y(LY), hr1 = (7.5 * K) * (7.5 * K), hr2 = (4 * K) * (4 * K);      // the bulb's halo in the air: two clean rings
    // light in clean steps: where a pixel is in the hotel decides what the dark does to it
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, L = fb.L, ID = fb.ID, o32 = C.out32, RFI = RI.fire;
    const dim = scare ? (scareDark ? 1 : 0) : end ? Math.min(2, 1 + Math.floor(sc.endT * 4)) : 0, dawn = won ? 1 : 0;
    const colZ = C.colZ || (C.colZ = new Uint8Array(W)), colD = C.colD || (C.colD = new Float32Array(W)), colDL = C.colDL || (C.colDL = new Float32Array(W));
    const colX = C.colX || (C.colX = new Float32Array(W)), colM = C.colM || (C.colM = new Uint8Array(W)), colDM = C.colDM || (C.colDM = new Float32Array(W)), colCH = C.colCH || (C.colCH = new Float32Array(W)), CHY = -9999;      // (the well's chandelier is gone; its light with it)
    for (let sx = 0; sx < W; sx++) { const wx = (bx0 + sx + 0.5) / K; colX[sx] = wx; colZ[sx] = wx >= CX0 && wx < LX0 ? 1 : wx >= LX0 && wx < GX ? 4 : wx >= SX0 && wx < SX1 ? 2 : wx >= IX0 ? 3 : 0; colD[sx] = (wx - 122) * (wx - 122); colDL[sx] = (wx - 118) * (wx - 118); colM[sx] = wx < 44 ? 3 : wx < 66 ? 2 : wx < 84 ? 1 : 0; colDM[sx] = (wx - 138) * (wx - 138) * 0.45; colCH[sx] = (wx - (SX0 + 34)) * (wx - (SX0 + 34)) * 0.6; }
    // which points of the wall the bulb reaches through the cage: a ray from the bulb to the wall crosses the cage's plane at 1/PM of the way; open there means lit
    const BLO = new Float32Array(3), BHI = new Float32Array(3), BV = new Uint8Array(3), BIN = new Uint8Array(3); let BROW = -1e9;
    const beamRow = (wy) => { BROW = wy; TALLW.forEach((w, k) => { const sp = w.top + 15; if (wy <= sp || wy - w.bot > 118) { BV[k] = 0; return; } BLO[k] = w.x0 + 1 - 0.62 * (wy - sp); BHI[k] = w.x1 - 1 - 0.62 * Math.max(0, wy - w.bot); BV[k] = wy - w.bot < 40 ? 2 : 1; BIN[k] = wy < w.bot ? 1 : 0; }); };      // the moon's shafts run down-left across the well and onto the landings
    const beam = (wx, wy) => { if (wy !== BROW) beamRow(wy); let b = 0; for (let k = 0; k < 3; k++) { if (!BV[k] || wx < BLO[k] || wx > BHI[k]) continue; const w = TALLW[k]; if (BIN[k] && wx >= w.x0 - 2.5 && wx <= w.x1 + 2.5) continue; if (BV[k] > b) b = BV[k]; } return b; };
    const shadowOf = (wx, wy) => { const u2 = LX + (wx - LX) * (1 / 2.1), v2 = LY + (wy - LY) * (1 / 2.1), px = Math.round(u2 * K - bx0), py = Math.round((v2 - WY0) * K + BY - by0); if (px < 0 || px >= W || py < BY || py >= H) return false; const d = ID[py * W + px]; return d === 2 || d === 19 || d >= 20; };      // the people in the cage throw their shadows on the plaster, larger than life, swaying with the bulb
    const cy0 = cy - 17, LYc = LY, PM = 1 / 2.4, open2 = (wx, wy) => { const u = LX + (wx - LX) * PM, v = LYc + (wy - LYc) * PM;
      if (u < CARX + 2 || u > CARX + CARW - 2) return 0;
      if (v >= cy0 + 1 && v < cy0 + 31) { const bu = (((u - CARX - 6) % 5) + 5) % 5; if (bu < 1 && u < CARX + CARW - 3) return 0; if ((v >= cy0 + 10 && v < cy0 + 11) || (v >= cy0 + 21 && v < cy0 + 22)) return 0; if (ironAt(u - CARX, v - cy0)) return 0; return 1; }
      if (v < cy0 - 1 && v > cy0 - 11) { const dx = u - LAMPX, dy = cy0 - 1 - v; if ((dx / 7) * (dx / 7) + (dy / 6) * (dy / 6) < 1) return 0; return fanAt(dx, dy) === 1 ? 1 : 0; }
      return 0; };
    for (let sy = 0; sy < BY; sy++) for (let x = 0, i = sy * W; x < W; x++, i++) { const r = R8[i]; o32[i] = r < 0 ? 0xff000000 : COL32[r * 6 + S8[i]]; }
    const colU = C.colU || (C.colU = new Float64Array(W)), colUin = C.colUin || (C.colUin = new Uint8Array(W)), colBar = C.colBar || (C.colBar = new Uint8Array(W)), colSX = C.colSX || (C.colSX = new Int32Array(W)), colDW = C.colDW || (C.colDW = new Float64Array(W));
    for (let x = 0; x < W; x++) { const wx = colX[x], uu = LX + (wx - LX) * PM, bu = (((uu - CARX - 6) % 5) + 5) % 5; colU[x] = uu; colUin[x] = uu < CARX + 2 || uu > CARX + CARW - 2 ? 0 : 1; colBar[x] = bu < 1 && uu < CARX + CARW - 3 ? 1 : 0;
      colSX[x] = Math.round((LX + (wx - LX) * (1 / 2.1)) * K - bx0); colDW[x] = (wx - DX - 8) * (wx - DX - 8); }      // (colDW also serves the lantern, which hangs on the door's centre line)
    let rB = 0, rV = 0, rDy = 0, rSY = -1, rSok = false;      // this row: the band of the cage it looks through (0 none, 1 bars, 2 fan, 3 a cross rail), and where its shadow test lands
    const openX = (x) => { if (!colUin[x]) return 0; if (rB === 1) return colBar[x] || ironAt(colU[x] - CARX, rV - cy0) ? 0 : 1; if (rB === 2) { const dx = colU[x] - LAMPX, dy = rDy; if ((dx / 7) * (dx / 7) + (dy / 6) * (dy / 6) < 1) return 0; return fanAt(dx, dy) === 1 ? 1 : 0; } return 0; };      // = openX(x)
    const openXF = (x) => { if (!colUin[x]) return 0; if (rB === 1) return colBar[x] ? 0 : 1; if (rB === 2) { const dx = colU[x] - LAMPX, dy = rDy; if ((dx / 7) * (dx / 7) + (dy / 6) * (dy / 6) < 1) return 0; return fanAt(dx, dy) === 1 ? 1 : 0; } return 0; };      // across the atrium only the bars and the fan's rays carry: the fine ironwork is lost in the air (it read as noise on the far wall)
    const shadowX = (x) => { if (!rSok) return false; const px = colSX[x]; if (px < 0 || px >= W) return false; const d = ID[rSY * W + px]; return d === 2 || d === 19 || d >= 20; };      // = shadowX(x)
    for (let sy = BY; sy < H; sy++) {
      const hdy2 = (sy - hby) * (sy - hby), wy = (by0 + sy - BY + 0.5) / K + WY0, f = Math.round((Y0 - wy) / FH), inFloor = f >= 0 && f <= NF && Math.abs(wy - fy(f)) < 17, fdist = Math.abs(wy - cy) / FH, fog = Math.floor((fdist < 1.3 ? 0 : fdist < 2.3 ? 1 : fdist < 3.3 ? 2 : 3) * u + 0.001), ly = fy(f) - 10, dy2 = (wy - ly) * (wy - ly) * 1.6, dym = (wy - fy(f) + 2) * (wy - fy(f) + 2) * 0.7, lit = inFloor && f > 0 && lamps[f], lobby = inFloor && f === 0, nearCar = Math.abs(wy - cy) < 20, inWell = wy >= fy(NF) - 23 && wy < fy(0) + 17;      // the cage's lamp reaches into a corridor only through the gate on its own level
      { const v = LYc + (wy - LYc) * PM; rV = v; rB = v >= cy0 + 1 && v < cy0 + 31 ? ((v >= cy0 + 10 && v < cy0 + 11) || (v >= cy0 + 21 && v < cy0 + 22) ? 3 : 1) : v < cy0 - 1 && v > cy0 - 11 ? 2 : 0; rDy = cy0 - 1 - v;
        rSY = Math.round((LY + (wy - LY) * (1 / 2.1) - WY0) * K + BY - by0); rSok = rSY >= BY && rSY < H; }
      const fr4 = Math.round((Y0 - wy + 6) / FH), dop4 = fr4 > 0 && fr4 <= NF ? Math.min(DO[fr4], DL[fr4]) : 0, dyw4 = (wy - fy(fr4) - 1) * 1.15, dyw42 = dyw4 * dyw4, den4 = 0.15 + 0.85 * dop4 * dop4, lan4 = fr4 > 0 && fr4 <= NF && LON[fr4] === 1 && !scareDark, dyl4 = wy - fy(fr4) + 17, dl42 = dyl4 < 0 ? dyl4 * dyl4 * 4 : dyl4 * dyl4 * 0.38;      // the lit doorway's warm light, this row's part; and the lantern's, which falls mostly downward
      for (let x = 0, i = sy * W; x < W; x++, i++) {
        const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
        const em = EM[i], vg = vOn ? (VIG[i] > v2 ? 2 : VIG[i] > v1 ? 1 : 0) : 0; if (em === 1) { const s1 = S8[i] - (fl > 0.4 ? 0 : vg); o32[i] = fl > 0.4 && (r === RI.cloud || r === RI.moonsky) ? COL32[RI.white * 6 + 5] : EML[r * 6 + (s1 < 0 ? 0 : s1)]; continue; }
        const cz0 = colZ[x], cz = cz0 === 4 && f === 0 && inFloor ? 1 : cz0, z = cz === 2 || cz === 4 ? (inWell ? cz : 0) : inFloor ? cz : 0, s0 = em === 2 ? 0 : S8[i]; let sh, lut = COL32, lanP = 0;      // the well is one space from the lobby to the skylight
        if (z === 0 || em === 3) sh = s0 - dim;
        else if (z === 1) { const dm = colDM[x] + dym, mn = Math.max(colM[x], dm < 260 ? 2 : dm < 900 ? 1 : 0);      // moonlight from the windows, in rings
          if (lobby) { const d2 = colDL[x] + dy2; sh = s0 + (d2 < 500 ? 3 : d2 < 2400 ? 2 : d2 < 7200 ? 1 : 0) - 1 - dim + dawn; lut = COLW32; } else if (lit) { const d2 = colD[x] + dy2, warm = d2 < 500 ? 3 : d2 < 2400 ? 2 : d2 < 7200 ? 1 : 0; sh = s0 + warm - 1 - dim; if (warm === 0 && mn) { sh = s0 - 2 + (ID[i] ? 0 : mn) - dim; lut = COLD32; } else if (warm) lut = COLW32; } else { const lc = nearCar ? (L[i] + 0.4) | 0 : 0, moon = ID[i] ? 0 : mn; sh = s0 - (ID[i] ? 2 : 0) + Math.max(lc, moon) - 1 + (moon ? 1 : 0) - dim; lut = lc < 1 ? COLD32 : COLW32; } }
        else if (z === 4) { const lc = (L[i] + 0.3) | 0, dw = dop4 > 0 ? (colDW[x] + dyw42) / den4 : 1e9, wd = dw < 150 ? 3 : dw < 560 ? 2 : dw < 1300 ? 1 : 0, dl = lan4 ? colDW[x] + dl42 : 1e9, lan = dl < 46 ? 3 : dl < 300 ? 2 : dl < 720 ? 1 : 0, warm = wd > lan ? wd : lan; lanP = warm;
          if (ID[i] || em === 3) { const lv2 = Math.max(Math.min(3, lc), warm); sh = s0 - 1 + Math.min(2, lv2) - dim; lut = lv2 < 1 ? COLD32 : ID[i] === 19 ? COL32 : COLW32; }
          else if (warm) { sh = s0 - 1 + warm - dim; lut = COLW32; }
          else if (lc >= 1 && openX(x) && !(lc >= 2 && shadowX(x))) { sh = s0 - 1 + Math.min(3, lc) - dim; lut = COLW32; }
          else { sh = s0 - 1 - dim; lut = COLD32; } }
        else if (z === 2 && FARM[i] && !ID[i]) { const lc = (L[i] + 0.3) | 0, ray = lc >= 1 && openXF(x) && !(lc >= 2 && shadowX(x)); const lift = ray && lc >= 2 ? 1 : 0; sh = s0 - 1 + lift - dim; lut = ray && lc >= 3 ? COLW32 : ray && lc >= 2 ? COLHW32 : COLH32; }      // the far side: hazy and cool; the cage's light through its bars lifts the haze a step, gold only close to the cage
        else if (z === 2) { const lc = (L[i] + 0.3) | 0, chd = colCH[x] + (wy - CHY) * (wy - CHY); if (ID[i] || em === 3) { sh = s0 - 1 + Math.min(2, lc) - dim; lut = lc < 1 ? COLD32 : ID[i] === 19 ? COL32 : COLW32; } else if (lc >= 1 && openX(x) && !(lc >= 2 && shadowX(x))) { sh = s0 - 1 + Math.min(3, lc) - dim; lut = COLW32; } else if (chd < 320) { sh = s0 + (chd < 110 ? 1 : 0) - dim; lut = COLW32; } else { sh = s0 - 1 + (lc >= 3 ? 1 : 0) + beam(colX[x], wy) - dim; lut = COLD32; } }      // the chandelier's warm light on the plaster      // the cage and its people by the cage's own lamp; the well's wall pale under the skylight, warm only close to the lamp
        else { const lc = (L[i] + 0.3) | 0, on = lc >= 1 && (ID[i] || openX(x)); sh = s0 - 1 + (on ? Math.min(3, lc) : 0) - dim; lut = !on ? COLD32 : ID[i] === 19 ? COL32 : COLW32; }
        if (em === 2) { sh = 0; const id = ID[i];      // the outline: dark, except where light comes from behind the figure (a rim of light, as pixel artists draw it)
          if (id && id !== 19 && fl <= 0.4) { const FI = RFI; if ((EM[i - 1] === 1 && R8[i - 1] === FI) || (EM[i + 1] === 1 && R8[i + 1] === FI) || (EM[i - W] === 1 && R8[i - W] === FI)) { o32[i] = COL32[FI * 6 + 4]; continue; }      // a lit doorway right behind the silhouette
            if (halo) { const lcO = (L[i] + 0.3) | 0, dir = hbx > x ? 1 : -1, near = Math.abs(sy - hby) < 30 * K; if (near && lcO >= 2 && ID[i + dir] !== id) { sh = 4; lut = danger ? COLR32 : COLW32; } else if (near && lcO >= 1 && !danger && ID[i - dir] !== id) { sh = 3; lut = COLH32; } } } }      // the side facing the bulb: warm; the other side: a cool rim from the great windows behind
        else if (fog && FARM[i] && !ID[i]) { if (lut !== COLH32) { sh -= fog; lut = COLH32; } }      // the far side keeps its haze away from the cage (no bands); the rays fade back into it
        else if (fog && !lanP && !(z === 1 && (lit || lobby) && sh > s0)) { sh -= fog; if (fog >= 2 || !ID[i]) lut = COLD32; }      // (a landing under its own lantern keeps its warmth however far the cage is)
        if (fl > 0.1 && lut === COLD32 && em !== 2) sh += fl > 0.6 ? 2 : 1;
        if (halo && em !== 2) { const hdx = x - hbx, d2h = hdx * hdx + hdy2; if (d2h < hr2) { sh += 2; lut = ID[i] === 19 ? COL32 : COLW32; } else if (d2h < hr1) { sh += 1; lut = ID[i] === 19 ? COL32 : COLW32; } }
        if (fl <= 0.4) sh -= vg; if (danger && ID[i] !== 19 && (lut === COL32 || lut === COLW32) && (z === 2 || z === 4 || ID[i]) && !(z === 4 && lamps[Math.round((Y0 - wy + 6) / FH)])) lut = COLR32;      // danger: the bulb's light goes red (what it lights through the bars, its halo, the people in the cage)      // danger: the red is only in the frame's edges
        o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
      }
    }
    // the cage shudders against the buffers, and while it works at the gate
    const shk = Math.max(sc.shake || 0, scare && st >= 0.95 && st < 1.25 ? 2.6 : 0, 1.2 * Math.max(0, 1 - (t - (C.vshakeT === undefined ? -9 : C.vshakeT)) / 0.22));
    if (shk > 0.5) { const dx = Math.round(Math.sin(t * 61) * shk * 0.9 * K), dy = Math.round(Math.cos(t * 47) * shk * 0.9 * K); if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = BY; y < H; y++) { const sy = clamp(y - dy, BY, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[sy + clamp(x - dx, 0, W - 1)]; } } }
    drawFront(fl, o32);
    // what was off, shown (11 Dec, "review and improve"): above the end panel's line, a guest and it in the same clothes on a landing, as they stood at the gate; the one thing that differs is the only thing drawn differently
    function oddInset(o32) {
      if (!end || C.zc || !(it.rings > 0) || ['shadow', 'still', 'stare', 'wet', 'hands'].indexOf(it.odd) < 0 || !(sc.endT > (sc.state === 'lost' && /^IT /.test(sc.why || '') ? 2.5 : 0.5))) return null;
      const IW = 200, IH = 128, ix0 = (W - IW) >> 1, iy0 = H - 180 - IH; if (iy0 < BY + 8) return null;
      const B = C.inB || (C.inB = Buf(IW, IH, true)); B.R.fill(-1); B.S.fill(0); B.EM.fill(0); B.ID.fill(0); B.box = {};
      const KI = 3, gI = kit(B, IW / 2, IH - 9, KI), odd = it.odd, c = CAST[it.look % CAST.length];
      gI.rect(-34, -44, 68, 45, 'wood', 1);      // the landing: a panelled wall, a lit doorway behind each of them, the carpet
      [-16, 16].forEach((x) => { gI.rect(x - 6.5, -30, 13, 30, 'fire', 3); gI.rect(x - 7.5, -31, 15, 1, 'wood', 3); gI.rect(x - 7.5, -31, 1, 31, 'wood', 3); gI.rect(x + 6.5, -31, 1, 31, 'wood', 3); });
      gI.rect(-34, 0, 68, 3.2, 'red', 2); gI.rect(-34, 0, 68, 0.5, 'red', 4);
      [[-16, 1, false], [16, 2, true]].forEach(([x, id, isIt]) => { const has = (o) => isIt && odd === o, still = has('still'), lean = still ? 0 : Math.sin(t * 0.8 + id * 1.7) * 0.35;
        const sheen = has('wet') ? puddleAt(gI, x, 0, 6) : null; if (!has('shadow')) gI.shadow(x, -1, 7, 2); if (sheen) sheen();
        mini(B, gI.X(x), gI.Y(0), c, { K: KI, id, side: -1, blink: still ? false : ((t * 0.31 + id * 0.173) % 1) < 0.035, breath: still ? false : ((t * 0.42 + id * 0.29) % 1) < 0.45, lean, look: has('stare') ? 0 : Math.sin(t * 0.9 + id * 2.3) > 0.8 ? -0.6 : 1, claw: has('hands'), expr: 'calm' });
        if (!has('shadow')) { const bx = B.box[id]; if (bx) { const dx = Math.round(2.6 * KI), dy = Math.round(0.6 * KI), M = new Uint8Array(IW * IH);      // its shadow on the doorway behind, as at the gate
          for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { if (B.ID[py * IW + px] !== id) continue; const tx = px - dx, ty = py + dy; if (tx < 0 || tx >= IW || ty < 0 || ty >= IH) continue; const j = ty * IW + tx; if (B.ID[j] !== 0 || M[j] || B.EM[j] === 2) continue; M[j] = 1; B.S[j] = Math.max(0, B.S[j] - 2); } } }
        if (has('wet')) dripsAt(gI, x, 0, lean, undefined, c, 2); });
      const GD = COL32[RI.gold * 6 + 4];
      for (let y = -2; y < IH + 2; y++) for (let x = -2; x < IW + 2; x++) { const sx = ix0 + x, sy = iy0 + y; if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
        if (x < 0 || y < 0 || x >= IW || y >= IH) { o32[sy * W + sx] = GD; continue; } const k = y * IW + x, r = B.R[k]; if (r >= 0) o32[sy * W + sx] = COL32[r * 6 + (B.EM[k] === 2 ? 0 : B.S[k])]; }      // a gold frame round it
      return { ix0, iy0, IW, IH }; }
    function drawFront(fl, o32) { const opening = playing && C.open !== undefined && t - C.open < 0.65, closing = end && C.close !== undefined && t >= C.close, FS = C.facades || (C.facades = {}), front = (m) => (FS[m] && FS[m].H === H ? FS[m] : (FS[m] = buildFacade(H, m)));
      if (end && C.frontMode) front(C.frontMode);      // drawn during the close-up's last moment, so the closing never waits on it
      if (sc.state === 'ready' || opening || closing) { const mode = closing ? C.frontMode : 'night', Fc = front(mode), tc = closing ? t - C.close : 0, d = opening ? Math.round(Math.pow((t - C.open) / 0.65, 2) * 200) : closing ? Math.round(Math.pow(1 - Math.min(1, tc / 0.6), 2) * 200) : 0, RS = mode === 'dawn' ? null : C.rsp, MID = 180;      // the hotel's front: the title picture; it opens down the middle, and shuts again when the night is over
        const sunY = mode === 'dawn' ? Fc.TOP - 46 + Math.max(0, tc - 0.6) * 60 : -1, beatR = mode === 'dark' && ((t * 1.1) % 1 < 0.12 || ((t * 1.1) % 1 > 0.2 && (t * 1.1) % 1 < 0.3)) ? 1 : 0, DA = RI.dawnA, DB = RI.dawnB, FI = RI.fire, RD = RI.red;
        for (let sy = BY; sy < H; sy++) for (let x = 0; x < W; x++) { const src = x < MID ? x + d : x - d; if ((x < MID && src >= MID) || (x >= MID && src < MID) || src < 0 || src >= W) continue; const j = sy * W + src, r = Fc.R[j]; if (r < 0) continue; let sh = Fc.S[j], lut = COL32;
          if (RS && RS[src * 2] && ((sy + t * RS[src * 2] * 2.6 + RS[src * 2 + 1]) % 31) < 2) sh += 1; if (fl > 0.4) sh += 2; if (d && Math.abs(x - MID) < d + 6 && Math.abs(x - MID) > d - 2) sh -= 1;      // rain sliding down the stone, the lightning, the opening edge in shadow
          if (sunY > 0 && sy < sunY && src >= 58 && src < 316 && r !== DA && r !== DB && r !== FI) { sh += 1; lut = COLW32; }      // first light comes down the front from the roof, storey by storey
          if (beatR && r === RD) sh += 1;      // its window beats
          o32[sy * W + x] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)]; }
        if (mode === 'dawn' && !d) { const bc = COL32[DA * 6 + 1]; for (let k = 0; k < 5; k++) { const bx = Math.round(((t * (14 + k * 3) + k * 83) % 420) - 30), by = Math.round(BY + 26 + k * 19 + Math.sin(t * 1.1 + k * 2) * 5), up = Math.floor(t * 5 + k) % 2 ? -1 : 1;      // birds over the roofs
            [[-2, up], [-1, 0], [0, 0], [1, 0], [2, up]].forEach(([ox, oy]) => { const px = bx + ox, py = by + oy; if (px < 0 || px >= W || py < BY || py >= H) return; const rr = Fc.R[py * W + px]; if (rr === DA || rr === DB) o32[py * W + px] = bc; }); } } } }
    C.inset = oddInset(o32);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    if (C.zc) { const z = C.zc, oc = C.oc || (C.oc = document.createElement('canvas')); if (oc.width !== W || oc.height !== H) { oc.width = W; oc.height = H; C.ocx = oc.getContext('2d'); }
      C.ocx.putImageData(C.img, 0, 0); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(oc, z.sx, z.sy, z.sw, z.sh, 0, BY, W, H - BY); ctx.imageSmoothingEnabled = sm; }      // at most a fifth larger, for the frames of a zoom; at rest every pixel is a drawn pixel
    ui(sc, ctx, C);
  }

  // ---------- the interface: plain pixels over the picture ----------
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) {      // one or more short lines on a dark plate, the first on row y
    const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6);
    rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1] === '#ffd23a' ? '#e6b63a' : q[1] === '#eadcc4' ? '#c9bc9c' : q[1], null));
  }
  function ui(sc, ctx, C) {
    const H = sc.H, t = sc.t, playing = sc.state === 'playing', touch = sc.touch, it = sc.it, car = sc.car, lv = car.floor, RU = window.FTRules;
    const GOLD = '#e6b63a', RED = '#f07a6a', PALE = '#c9bc9c', DIMC = '#8a92b4', GREEN = '#9fd494';
    // the board: numbers on the windows, the night's gauges above them
    // the night at a glance, without words: six guests to see home (gold when home, pale while riding), two who may walk off (red when they have), and the night running from the moon to the sun
    { const bust = (x, col, hi) => { fill(ctx, '#04030a', x + 2, 6, 9, 9); fill(ctx, '#04030a', x - 1, 14, 15, 10); fill(ctx, col, x + 4, 7, 5, 1); fill(ctx, col, x + 3, 8, 7, 5); fill(ctx, col, x + 4, 13, 5, 1); fill(ctx, col, x + 2, 15, 9, 1); fill(ctx, col, x, 16, 13, 7); if (hi) { fill(ctx, hi, x + 4, 8, 2, 2); fill(ctx, hi, x + 1, 16, 2, 6); } };
      for (let k = 0; k < RU.GUESTS; k++) { const home = k < sc.served, riding = !home && k === sc.served && !!sc.rider; bust(12 + k * 17, home ? GOLD : riding ? (Math.floor(t * 3) % 2 ? PALE : '#8c8050') : '#46466a', home ? '#fff4a8' : null); }
      for (let k = 0; k < RU.WALKOFFS; k++) { const x = 126 + k * 17, gone = k < sc.walked; bust(x, gone ? '#c42636' : '#5a2634', null); if (gone) for (let q = 0; q < 9; q++) { fill(ctx, '#ffd0c8', x + 2 + q, 10 + q, 2, 2); fill(ctx, '#ffd0c8', x + 10 - q, 10 + q, 2, 2); } }
      const k = clamp(1 - (sc.dawnLeft === undefined ? RU.DAWN : sc.dawnLeft) / RU.DAWN, 0, 1), x0 = 196, x1 = 326, late = sc.dawnLeft < 30, ph = Math.round(k * (NPH - 1)), sky = SKYP[ph][RI.moonsky * 6 + 4], col = late && Math.floor(t * 4) % 2 ? '#ec5550' : `rgb(${sky & 255},${(sky >> 8) & 255},${(sky >> 16) & 255})`;
      for (let j = -6; j <= 6; j++) { const w = Math.round(Math.sqrt(42 - j * j)); fill(ctx, '#eadcc4', x0 - 14 - w, 15 + j, 2 * w + 1, 1); } for (let j = -5; j <= 4; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, '#04030a', x0 - 11 - w, 13 + j, 2 * w + 1, 1); }      // the moon, a crescent
      fill(ctx, '#04030a', x0 - 2, 10, x1 - x0 + 4, 11); fill(ctx, '#262038', x0, 12, x1 - x0, 7); fill(ctx, col, x0, 12, Math.round((x1 - x0) * k), 7); fill(ctx, '#fff4a8', x0 + Math.round((x1 - x0) * k) - 1, 10, 3, 11);
      for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, late ? '#ec5550' : '#e29a1c', x1 + 16 - w, 15 + j, 2 * w + 1, 1); } [[0, -9], [0, 8], [-9, 0], [8, 0], [-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([ox, oy]) => fill(ctx, late ? '#ec5550' : '#e29a1c', x1 + 15 + ox, 14 + oy, 3, 3)); }      // the sun
    if (sc.state === 'ready') {
      text(ctx, 'FLOOR', 180, 82, 3, PALE, '#04030a'); text(ctx, 'THIRTEEN', 180, 106, 6, GOLD, '#480c1c'); text(ctx, 'CHAPTER ONE', 180, 150, 2, '#c9bc9c', '#04030a');      // the title in the night sky over the roof, no box
      const y = H - 162; ctx.globalAlpha = 0.82; fill(ctx, '#04030a', 0, y - 6, 360, 94); ctx.globalAlpha = 1; fill(ctx, '#6e360a', 0, y - 7, 360, 1); fill(ctx, '#6e360a', 0, y + 88, 360, 1);
      text(ctx, 'THERE IS NO FLOOR THIRTEEN', 180, y + 2, 2, '#ec5550', null);
      ['YOU DRIVE THE LIFT TONIGHT.', 'ONE OF THEM IS NOT A GUEST.', 'LOOK CLOSELY BEFORE YOU OPEN.', 'SIX GUESTS HOME BEFORE DAWN.'].forEach((s, k) => text(ctx, s, 180, y + 22 + k * 17, 2, PALE, null));
      panel(ctx, 56, H - 62, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, H - 54, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
      return;
    }
    // the rider's floor, a gold arrow beside its plate when that plate is on screen
    if (sc.rider && C.view) { const y = Math.round(C.view.Y(fy(sc.rider.dest) - 3.2)), x = Math.round(C.view.X(161.8)) + 1; /* beside the floor's sign */ if (y > BY + 6 && y < H - 6 && x > 0 && x < W - 12) { for (let k = 0; k < 5; k++) fill(ctx, '#04030a', x + k * 2 - 1, y - k - 1, 4, 2 * k + 4); for (let k = 0; k < 5; k++) fill(ctx, GOLD, x + 1 + k * 2, y - k, 2, 2 * k + 2); } }
    // the lever: a line with a knob that follows your thumb
    if (sc.stick && playing && !window.Studio.fixed) { const s = sc.stick, k = sc.knob || s; ctx.globalAlpha = 0.45; fill(ctx, '#ffffff', s.x - 1, s.y - 66, 2, 132); dots(ctx, s.x, s.y - 66, 3, 8, 2, '#ffffff'); dots(ctx, s.x, s.y + 66, 3, 8, 2, '#ffffff'); ctx.globalAlpha = Math.abs(car.th) > 0.05 ? 0.8 : 0.5; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, car.th > 0.05 ? GREEN : car.th < -0.05 ? GOLD : '#ffffff', k.x - w, k.y + j, w * 2 + 1, 1); } ctx.globalAlpha = 1; }
    if (playing) {
      const w = sc.waiting(), rows = [];
      if (sc.msg && sc.msg.str) rows.push([sc.msg.str, sc.msg.col]);
      else if (sc.served === 0 && !sc.rider && !w.length) rows.push(['WAIT FOR A BELL', PALE]);
      else if (sc.served === 0 && !sc.rider) rows.push([`FLOOR ${w[0].floor} RANG. STOP LEVEL`, GOLD], ['LOOK AT THEM, THEN TAP TO OPEN', PALE], [touch ? 'DRAG DRIVES. LET GO BRAKES' : 'ARROWS DRIVE. SPACE OPENS', PALE]);
      else if (sc.served === 1 && !sc.rider) rows.push(['ONE OF THEM IS NOT A GUEST', RED], ['LOOK CLOSELY BEFORE YOU OPEN', PALE]);      // after the first guest, whether it rings yet or not (nothing to read from the timing)
      else if (sc.rider) rows.push([`TAKE ${sc.rider.name} TO ${sc.rider.dest === 0 ? 'THE LOBBY' : 'FLOOR ' + sc.rider.dest}`, PALE]);
      else if (sc.served >= RU.GUESTS) rows.push(['LOBBY. OPEN THE GATE THERE', GREEN]);
      else if (lv < 0 && Math.abs(car.v) < 3 && car.th === 0) rows.push(['NOT LEVEL. NUDGE UP OR DOWN', PALE]);
      if (rows.length) lines(ctx, rows, BY + 14);
    } else if (sc.endT > (sc.state === 'lost' && /^IT /.test(sc.why || '') ? 2.5 : 0.5)) {      // when it got in, the panel waits until the view has stepped out
      const won = sc.state === 'won', y = H - 150;
      panel(ctx, 14, y - 14, 332, 146);
      text(ctx, won ? 'ALL HOME BY DAWN' : 'THE NIGHT IS OVER', 180, y, 3, won ? GREEN : RED, null);      // (it said THE LIFT IS DOWN, which reads as broken)
      if (C.inset) { const q = C.inset; text(ctx, 'A GUEST', q.ix0 + q.IW / 2 - 48, q.iy0 + 6, 2, '#ffffff', null); text(ctx, 'IT', q.ix0 + q.IW / 2 + 48, q.iy0 + 6, 2, RED, null); }      // over the two of them
      text(ctx, won ? 'TOMORROW IT RINGS AGAIN' : sc.why, 180, y + 32, 2, '#ffffff', null);
      const ODDL = { shadow: 'IT HAD NO SHADOW', still: 'IT NEVER BREATHED OR BLINKED', stare: 'ITS EYES NEVER LEFT YOU', wet: 'IT WAS DRIPPING WET', hands: 'ITS FINGERS WERE TOO LONG' }[it.odd] || '';
      text(ctx, `GUESTS ${sc.served}/${RU.GUESTS}  LOST ${sc.walked}  TIME ${Math.round(sc.t)}S`, 180, y + 58, 2, PALE, null);
      if (it.rings > 0 && ODDL) text(ctx, /^IT /.test(sc.why || '') ? ODDL : 'TONIGHT ' + ODDL, 180, y + 80, 2, GOLD, null);      // what was off about it
      if (sc.endT > (sc.state === 'lost' && /^IT /.test(sc.why || '') ? 3 : 1.2)) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 108, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.FTPixel = { frame, cache: () => cache, _world: buildWorld, _far: buildFar };      // the last two for the tools (timing the drawings)
})();
