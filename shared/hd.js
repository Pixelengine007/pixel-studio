// HD — the studio's shared pixel engine (13 Dec 2026), taken from Floor Thirteen's renderer (games/floor-thirteen/pixel.js) so every game
// is drawn the same way: 360 pixels wide, real pixels at every scale, each pixel a colour ramp and a shade step, no dithering, no blend modes.
// What it holds: Floor Thirteen's palette (and any colour as a ramp), the pixel buffer with selective outlines and rim light, light that falls
// off in clean rings, the colour twins (cold for the unlit dark, warm for the lit, haze for the far layer, red for danger), the hours of a
// night or a day, the people (heads 1.45 times life, eyes with whites, irises and catchlights, five expressions, hats, cloth over a body,
// a build per person; arm poses added for games that throw, catch and hold), the 5x7 font for the interface and big letters for titles.
(function () {
  'use strict';
  const TAU = Math.PI * 2;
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
  RAMP.sky = RAMP.moonsky.slice();      // the sky: recoloured by the hour in the last pass
  const NAMES = [], RIo = {};
  const RI = new Proxy(RIo, { get(t, k) { const v = t[k]; if (v !== undefined) return v; if (typeof k === 'string' && k[0] === '#') return addRamp(k); return undefined; } });      // a ramp by name, or by any colour (made on first use)
  // the phone lift (research, 8 Dec 2026: players report dark games unreadable on phones): every dark tone rises toward a night blue, so nothing that matters sinks into black; mid-tones and lights are untouched
  const LIFT = (r, g, b) => { const l = 0.299 * r + 0.587 * g + 0.114 * b, k = Math.max(0, 64 - l) * 0.36; return [Math.min(255, Math.round(r + k * 0.7)), Math.min(255, Math.round(g + k * 0.82)), Math.min(255, Math.round(b + k * 1.25))]; };
  const PACK = (r, g, b) => { const q = LIFT(r, g, b); return ((255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0; };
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
    const b = { W, H, R: new Int16Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: lite ? null : new Float32Array(N), box: {} };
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
        const nx = (px + 0.5 - cx) / rx; if (nx * nx + ny2 > 1) continue; const i = py * W + px, fv = fn ? sh(px, py, nx, ny) : 0; if (fv < -5) continue;      // a shade function may leave a pixel out (any value below -5)
        R[i] = ri; S[i] = und ? clamp(lit3(nx, ny), 0, 5) : fn ? clamp(fv, 0, 5) : sv; E[i] = ev; D[i] = iv; if (iv) { if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py; } } }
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
    const HANDS = [null, null];      // where each hand ends up, in pixels (for what the game puts in it)
    const pose = (sd, PZ) => {      // an arm posed by the game: PZ = [shoulder angle (0 down, PI/2 out to its side, PI up), elbow bend]
      const a = PZ[0], bd = PZ[1] || 0, ax = sd * (det ? 4.35 : 5.2) + lean * 0.9, ay = top + 1.5, base = cl + (sd === side ? 1 : 0), u1 = 4.7 + off * 2, u2 = 4.5 + off * 2;
      const ex = ax + sd * Math.sin(a) * u1, ey = ay + Math.cos(a) * u1, a2 = a + bd, dx2 = sd * Math.sin(a2), dy2 = Math.cos(a2), hx = ex + dx2 * u2, hyA = ey + dy2 * u2;
      if (det) { limb(ax, ay, ex, ey, 1.45, 1.25, cr, base); limb(ex, ey, hx, hyA, 1.25, 1.05, cr, base); if (!off) g.ell(hx - dx2 * 0.2, hyA - dy2 * 0.2, 1.0, 1.0, 'white', 4, id); g.ell(hx + dx2 * 0.95, hyA + dy2 * 0.95, 1.15, 1.15, sk, sd === side ? 3 : 2, id); g.ell(hx + dx2 * 0.6 - sd * 0.75, hyA + dy2 * 0.6, 0.42, 0.55, sk, sd === side ? 4 : 2, id); }
      else { g.tube(ax, ay, ex, ey, 1.4, 1.25, cr, base, id); g.tube(ex, ey, hx, hyA, 1.25, 1.1, cr, base, id); g.ell(hx + dx2 * 0.8, hyA + dy2 * 0.8, 1.0, 1.0, sk, 2, id); }
      HANDS[sd < 0 ? 0 : 1] = [x + (hx + dx2 * 1.1) * KX, y + (hyA + dy2 * 1.1) * KY]; };
    [[-1, 0], [1, 1]].forEach(([sd, li]) => { if (o.arms && o.arms[sd < 0 ? 0 : 1]) { pose(sd, o.arms[sd < 0 ? 0 : 1]); return; } if (o.wave !== undefined && sd === -1 && det) { const ax0 = -4.4 + lean * 0.9, wv = Math.sin(o.wave), ex1 = ax0 - 2.1, ey1 = top - 0.8, hx = ax0 - 2 + wv * 1.7, hy2 = top - 7.2; limb(ax0, top + 1.6, ex1, ey1, 1.45, 1.25, cr, cl + (sd === side ? 1 : 0)); limb(ex1, ey1, hx, hy2 + 1.2, 1.25, 1.1, cr, cl + (sd === side ? 1 : 0)); R(hx - 1.1, hy2 + 0.7, 2.2, 0.7, cr, Math.min(5, cl + 2)); g.ell(hx, hy2 - 0.2, 1.2, 1.25, sk, sd === side ? 3 : 2, id); g.ell(hx + sd * 0.9, hy2 + 0.1, 0.4, 0.55, sk, 2, id); return; }      // hailing the lift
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
    [[0, -1], [1, 1]].forEach(([i, sd]) => { if (!HANDS[i]) HANDS[i] = [x + (sd * 4.6 + lean * 0.9) * KX, y + (top + 11.2) * KY]; });
    return { x: x + (0.4 + lean) * KX, y: y + hyN * KY, k: K * HS, look: o.look || 0, hands: HANDS, top: y + top * KY };
  }

  // ---------- shared additions (13 Dec 2026): ramps from any colour, the colour twins as tables, the hours, the last pass ----------
  // a six-shade ramp from one colour (shade 3 = the colour): darks cooler, lights warmer, as the painted ramps are
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function hsl2rgb(h, s, l) { h = ((h % 1) + 1) % 1; if (s === 0) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
  function towards(h, target, amt) { let d = target - h; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; return h + d * amt; }
  const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function rampOf(hex) {
    const [r, g, b] = hex2rgb(hex), [h, s, l] = rgb2hsl(r, g, b), Ls = [l * 0.3, l * 0.52, l * 0.76, l, l + (1 - l) * 0.3, l + (1 - l) * 0.58], hs = [0.16, 0.11, 0.05, 0, -0.04, -0.07];
    return Ls.map((L, i) => toHex(hsl2rgb(hs[i] >= 0 ? towards(h, 0.7, hs[i]) : towards(h, 0.13, -hs[i]), clamp(s * (i < 3 ? 1.05 + (2 - i) * 0.04 : 1 - (i - 3) * 0.12), 0, 1), clamp(L, 0, 1))));
  }
  const HEX = (h) => hex2rgb(h);
  function addRamp(name, hexes) { if (RIo[name] === undefined) { RIo[name] = NAMES.length; NAMES.push(name); } RAMP[name] = hexes || rampOf(name); dirty = true; return RIo[name]; }
  let COL32 = null, COLW32 = null, COLR32 = null, dirty = true; const MEMO = new Map();
  function tables() {
    if (!dirty) return; dirty = false; MEMO.clear(); const n = NAMES.length * 6; COL32 = new Uint32Array(n); COLW32 = new Uint32Array(n); COLR32 = new Uint32Array(n);
    NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const [r, g, b] = HEX(h), l = 0.3 * r + 0.59 * g + 0.11 * b, m = 0.8; COL32[i * 6 + s] = PACK(r, g, b);
      COLW32[i * 6 + s] = PACK(Math.min(255, Math.round(r * 1.02 + 4)), Math.round(g * 0.88), Math.round(b * 0.66));      // the warm light: every colour turned towards gold
      COLR32[i * 6 + s] = PACK(Math.round(r * (1 - m) + Math.min(255, l * 0.95 + 4) * m), Math.round(g * (1 - m) + l * 0.2 * m), Math.round(b * (1 - m) + l * 0.3 * m)); }));      // danger: drained and red
  }
  // the cold twin (what your eyes make of the dark: every colour drained toward the hour's tint) and the haze twin (the far layer, half lost in the air)
  function lutCold(c) { tables(); const key = 'c' + c.join(','); let T = MEMO.get(key); if (T) return T; T = new Uint32Array(NAMES.length * 6); const m = c[4] === undefined ? 0.55 : c[4];
    NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const [r, g, b] = HEX(h), l = 0.3 * r + 0.59 * g + 0.11 * b; T[i * 6 + s] = PACK(Math.round(r * (1 - m) + l * c[0] * m), Math.round(g * (1 - m) + l * c[1] * m), Math.round(b * (1 - m) + Math.min(255, l * c[2] + c[3]) * m)); }));
    MEMO.set(key, T); return T; }
  function lutHaze(c, hz) { tables(); const key = 'h' + c.join(',') + '|' + hz.join(','); let T = MEMO.get(key); if (T) return T; T = new Uint32Array(NAMES.length * 6); const m = c[4] === undefined ? 0.55 : c[4], q = hz[3];
    NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const [r, g, b] = HEX(h), l = 0.3 * r + 0.59 * g + 0.11 * b, R0 = r * (1 - m) + l * c[0] * m, G0 = g * (1 - m) + l * c[1] * m, B0 = b * (1 - m) + Math.min(255, l * c[2] + c[3]) * m;
      T[i * 6 + s] = PACK(Math.round(R0 * (1 - q) + hz[0] * q), Math.round(G0 * (1 - q) + hz[1] * q), Math.round(B0 * (1 - q) + hz[2] * q)); }));
    MEMO.set(key, T); return T; }
  // the hours: key moments of a night (moonlit hour to first light, Floor Thirteen's) or of a day (dawn, morning, noon, golden hour, dusk, after Flock's journey)
  const HOURS = {
    night: { t: [0, 0.3, 0.55, 0.8, 1], cold: [[0.46, 0.62, 0.98, 8], [0.5, 0.6, 0.98, 8], [0.6, 0.58, 0.94, 8], [0.74, 0.58, 0.84, 8], [0.9, 0.64, 0.76, 10]],
      haze: [[72, 88, 134, 0.42], [84, 84, 140, 0.42], [112, 86, 138, 0.44], [158, 102, 128, 0.46], [206, 140, 120, 0.5]],
      sky: [['#1a2350', '#243066', '#30407a', '#45588e', '#5e72a4', '#8296be'], ['#1c1f52', '#2a2a6a', '#3a3a84', '#544e98', '#7a68ac', '#a898c8'], ['#241c50', '#36286c', '#4e3688', '#784a98', '#b0649c', '#d69ab4'], ['#2e2050', '#4a2c68', '#74407c', '#b05a84', '#e08478', '#f4b48c'], ['#3a2a58', '#643a70', '#a05280', '#de7676', '#f6a868', '#ffd88c']] },
    day: { t: [0, 0.25, 0.5, 0.75, 1], cold: [[0.9, 0.7, 0.9, 6, 0.25], [0.8, 0.8, 1, 4, 0.2], [0.8, 0.8, 1, 4, 0.18], [1, 0.75, 0.7, 4, 0.22], [0.62, 0.6, 0.98, 8, 0.45]],
      haze: [[214, 176, 196, 0.34], [182, 206, 232, 0.3], [170, 204, 236, 0.28], [236, 190, 140, 0.34], [120, 110, 170, 0.42]],
      sky: [['#6a5a8a', '#8a6a9a', '#b47ea0', '#e09aa0', '#f4c0a8', '#fde4c4'], ['#4a86c8', '#5a98d4', '#6eaade', '#86bce6', '#a4d0ee', '#c8e4f6'], ['#3a7ccc', '#4a8ed8', '#5ea2e2', '#78b6ea', '#9ccaf2', '#c4e0f8'], ['#5a5a9a', '#8a6a9a', '#c47a86', '#ec9a70', '#f8c070', '#ffe2a0'], ['#1e2450', '#2c2c62', '#463874', '#6a4682', '#985a8a', '#c4789a']] },
  };
  // the keys of an hour k (0..1), worked out in 24 steps so the tables are made once each
  function hourKeys(k, which) { const H0 = HOURS[which || 'night'], T = H0.t, q = Math.round(clamp(k, 0, 1) * 23) / 23; let j = 0; while (j < T.length - 2 && q > T[j + 1]) j++; const u = clamp((q - T[j]) / (T[j + 1] - T[j]), 0, 1);
    const mix = (a, b) => a.map((v, i) => +(v + (b[i] - v) * u).toFixed(3)); const sa = H0.sky[j].map(HEX), sb = H0.sky[j + 1].map(HEX);
    return { cold: mix(H0.cold[j], H0.cold[j + 1]), haze: mix(H0.haze[j], H0.haze[j + 1]), sky: sa.map((c, s) => PACK(...c.map((v, i) => Math.round(v + (sb[s][i] - v) * u)))), k: q }; }
  // a round vignette, two clean steps darker towards the edges (Floor Thirteen look 4): made once per size
  const VIGS = {};
  function vig(W0, H0) { const key = W0 + 'x' + H0; if (VIGS[key]) return VIGS[key]; const V = new Uint8Array(W0 * H0); for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const nx = (x + 0.5 - W0 / 2) / (W0 / 2), ny = (y + 0.5 - H0 / 2) / (H0 / 2), d = Math.pow(Math.abs(nx), 3) + Math.pow(Math.abs(ny), 3); V[y * W0 + x] = d > 1.25 ? 2 : d > 0.9 ? 1 : 0; } return (VIGS[key] = V); }
  // the last pass: ramp and shade become colour under the light of the moment.
  //  nb: the near picture; fb: the far layer (or null), used where nothing near was drawn; o32: the output pixels.
  //  M: { night: 1 for a night scene (unlit = cold twin, lit = warm twin), 0 by day; dim: shade steps off everything; hour: hourKeys(..);
  //       danger: the warm light turns red; vig: true for the vignette; bg: packed colour where nothing is drawn; flash: 0..1 lightning }
  function resolve(nb, fb, o32, M) {
    tables(); const N = nb.W * nb.H, R = nb.R, S = nb.S, EM = nb.EM, L = nb.L, ID = nb.ID, W0 = nb.W, hr = M.hour || hourKeys(0, M.night ? 'night' : 'day');
    const cold = M.night ? lutCold(hr.cold) : COL32, haze = lutHaze(hr.cold, hr.haze), warm = M.danger ? COLR32 : M.warmLut === 'normal' ? COL32 : COLW32, dim = M.dim || 0, V = M.vig ? vig(W0, nb.H) : null, sky = hr.sky, SKY = RIo.sky, bg = M.bg || 0xff1a1010, fl = M.flash || 0;
    const fR = fb ? fb.R : null, fS = fb ? fb.S : null, fE = fb ? fb.EM : null, fL = fb ? fb.L : null;
    for (let i = 0; i < N; i++) {
      let r = R[i], s, lut, em, lv;
      if (r < 0) { if (!fR || fR[i] < 0) { o32[i] = bg; continue; } r = fR[i]; s = fS[i]; em = fE[i];      // the far layer
        if (r === SKY) { o32[i] = sky[s] !== undefined ? sky[s] : COL32[r * 6 + s]; if (fl > 0.3) o32[i] = COL32[RIo.white * 6 + 5]; continue; }
        if (em === 1) { o32[i] = COL32[r * 6 + s]; continue; }
        lv = fL ? (fL[i] + 0.3) | 0 : 0; s = s - 1 - dim + (lv > 0 ? Math.min(2, lv) : 0) + (fl > 0.3 ? 2 : 0); lut = lv >= 2 ? COLW32 : haze;
        if (V) s -= V[i]; o32[i] = lut[r * 6 + (s < 0 ? 0 : s > 5 ? 5 : s)]; continue; }
      s = S[i]; em = EM[i];
      if (r === SKY) { o32[i] = sky[s] !== undefined ? sky[s] : COL32[r * 6 + s]; continue; }
      if (em === 1) { s -= V ? Math.min(1, V[i]) : 0; o32[i] = COL32[r * 6 + (s < 0 ? 0 : s)]; continue; }      // what gives light keeps its colour
      lv = L ? (L[i] + 0.3) | 0 : 0;
      if (em === 2) {      // the outline: dark, but lit from the side the light comes from (a rim, as pixel artists draw it)
        s = 0; lut = M.night ? cold : COL32; const id = ID[i];
        if (id && lv >= 2 && ((i % W0) + 1 < W0 && ID[i + 1] !== id || (i % W0) > 0 && ID[i - 1] !== id)) { s = lv >= 3 ? 4 : 3; lut = warm; }
        o32[i] = lut[r * 6 + s]; continue; }
      if (M.night) { if (lv >= 1) { s = s - 1 + Math.min(3, lv) - dim; lut = warm; } else { s = s - 1 - dim; lut = cold; } }
      else { s = s - dim + (lv >= 2 ? 1 : 0); lut = lv >= 3 ? warm : COL32; }
      if (fl > 0.1 && lut === cold) s += fl > 0.6 ? 2 : 1;
      if (V) s -= V[i];
      o32[i] = lut[r * 6 + (s < 0 ? 0 : s > 5 ? 5 : s)];
    }
  }
  // a window of a big picture copied into a frame-sized one (the world is drawn once per scale; the view moves over it)
  function copyWin(dst, src, sx, sy) {
    const W0 = dst.W, H0 = dst.H; dst.box = {}; if (dst.L) dst.L.fill(0);
    for (let y = 0; y < H0; y++) { const yy = y + sy, o = y * W0; if (yy < 0 || yy >= src.H) { dst.R.fill(-1, o, o + W0); continue; }
      const x0 = Math.max(0, -sx), x1 = Math.min(W0, src.W - sx); if (x0 > 0) dst.R.fill(-1, o, o + x0); if (x1 < W0) dst.R.fill(-1, o + Math.max(x0, x1), o + W0); if (x1 <= x0) continue;
      const so = yy * src.W + sx; dst.R.set(src.R.subarray(so + x0, so + x1), o + x0); dst.S.set(src.S.subarray(so + x0, so + x1), o + x0); dst.EM.set(src.EM.subarray(so + x0, so + x1), o + x0); dst.ID.set(src.ID.subarray(so + x0, so + x1), o + x0); }
  }
  function clear(b) { b.R.fill(-1); b.S.fill(0); b.EM.fill(0); b.ID.fill(0); if (b.L) b.L.fill(0); b.box = {}; }
  // big letters drawn at their own size: a heavy face rasterised once, outlined in ink, shaded top to bottom (no enlarged pixels)
  const bigCache = {};
  function bigMask(str, size) { const key = size + '|' + str; if (bigCache[key]) return bigCache[key];
    const c = document.createElement('canvas'), x = c.getContext('2d'), font = `900 ${size}px "Arial Black", "Arial Bold", Impact, sans-serif`; x.font = font; const w = Math.ceil(x.measureText(str).width) + 4, h = Math.ceil(size * 1.25);
    c.width = w; c.height = h; x.font = font; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.fillText(str, 2, Math.round(size * 0.08));
    const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); let top = h, bot = 0; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 110) { m[i] = 1; const yy = (i / w) | 0; if (yy < top) top = yy; if (yy > bot) bot = yy; }
    return (bigCache[key] = { w, h, m, top, bot }); }
  function big(b, str, x, y, size, ramp, align) { if (typeof document === 'undefined') return { w: 0, h: 0 }; str = String(str); const k = bigMask(str, size), rp = RI[ramp || 'gold'];
    const x0 = Math.round(align === 'l' ? x : align === 'r' ? x - k.w : x - k.w / 2), y0 = Math.round(y - k.top), span = Math.max(1, k.bot - k.top), nb = (a, c) => a >= 0 && c >= 0 && a < k.w && c < k.h && k.m[c * k.w + a];
    for (let yy = 0; yy < k.h; yy++) for (let xx = 0; xx < k.w; xx++) { if (!k.m[yy * k.w + xx]) continue; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2], [1, 2], [-1, 2]]) if (!nb(xx + dx, yy + dy)) b.put(x0 + xx + dx, y0 + yy + dy, 'ink', 0, 0, 1); }
    for (let yy = 0; yy < k.h; yy++) for (let xx = 0; xx < k.w; xx++) if (k.m[yy * k.w + xx]) { const f = (yy - k.top) / span; b.put(x0 + xx, y0 + yy, rp, f < 0.22 ? 5 : f < 0.55 ? 4 : f < 0.85 ? 3 : 2, 0, 1); }
    return { w: k.w, h: k.bot - k.top + 1 }; }


  // the 5x7 font drawn into a buffer (so it sits on the pixel grid and can be part of the picture): em 1 keeps it out of the light
  function btext(b, str, x, y, ramp, sh, align, k) { str = String(str).toUpperCase(); k = k || 1; const w = str.length * 6 * k - k; let x0 = Math.round(align === 'l' ? x : align === 'r' ? x - w : x - w / 2); y = Math.round(y);
    const ri = typeof ramp === 'number' ? ramp : RI[ramp]; [...str].forEach((ch, n) => { const gl = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (gl[r * 5 + q] === '1') { const px = x0 + (n * 6 + q) * k, py = y + r * k; b.rect(px - 1, py - 1, k + 2, k + 2, 'ink', 0, 0, 1); } });
    [...str].forEach((ch, n) => { const gl = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (gl[r * 5 + q] === '1') b.rect(x0 + (n * 6 + q) * k, y + r * k, k, k, ri, sh === undefined ? 5 : sh, 0, 1); }); return w; }
  Object.keys(RAMP).forEach((k) => addRamp(k, RAMP[k]));
  window.HD = { RAMP, RI, NAMES, addRamp, rampOf, tables, PACK, HEX, Buf, clear, copyWin, resolve, lutCold, lutHaze, hourKeys, HOURS, vig, lit3, blit, lantern, text, btext, F5, bigMask, panel, digits, ring, shadow, tube, kit, head, mini, CAST, HS, big, hash, noise1, fbm, clamp, TAU,
    cols: () => { tables(); return { COL32, COLW32, COLR32 }; } };
})();
