// Pixel Studio arcade shell (13 Dec 2026): everything the arcade games share, so each game only writes its own rules and pictures.
// No Phaser: a plain canvas at 360 x 640 painted with shared/paint.js, driven by shared/studio.js's bot and clip hooks.
// A run: title -> 5 rounds that get harder (a goal and a clock each) -> win, or game over when the lives run out; best score kept.
// A game calls Arcade.run({ slug, title, sub, hint, rounds, lives, setup, round, bg, update, draw, observe, intended }).
(function () {
  'use strict';
  const S = window.Studio, P = window.Paint;
  const W = 360, H = 640, DTMS = 1000 / 60, DT = 1 / 60;

  // ---------- sounds (every one with energy above 400 Hz so a phone speaker plays it) ----------
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  S.defineSfx('tap', [sq(880, 760, 0, 0.05, 0.06)]);
  S.defineSfx('pop', [sq(520, 1240, 0, 0.08, 0.09, 'triangle'), sq(1240, 900, 0.05, 0.05, 0.05)]);
  S.defineSfx('good', [sq(784, 784, 0, 0.07, 0.08), sq(1175, 1175, 0.07, 0.11, 0.08)]);
  S.defineSfx('great', [sq(659, 659, 0, 0.06, 0.08), sq(988, 988, 0.06, 0.06, 0.08), sq(1319, 1319, 0.12, 0.14, 0.08)]);
  S.defineSfx('splat', [{ type: 'noise', at: 0, dur: 0.16, vol: 0.28, bp: 900, q: 0.8 }, sq(300, 120, 0, 0.14, 0.12, 'sawtooth')]);
  S.defineSfx('whoosh', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.14, bp: 1800, q: 1.2 }]);
  S.defineSfx('thud', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.25, bp: 500, q: 1 }, sq(220, 90, 0, 0.12, 0.14, 'triangle')]);
  S.defineSfx('crash', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.3, bp: 1400, q: 0.5 }, sq(420, 80, 0, 0.3, 0.12, 'sawtooth')]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.22, bp: 2400, q: 0.7 }, { type: 'noise', at: 0.05, dur: 0.2, vol: 0.12, bp: 900, q: 1 }]);
  S.defineSfx('boing', [sq(300, 900, 0, 0.12, 0.1, 'triangle'), sq(900, 500, 0.12, 0.1, 0.06, 'triangle')]);
  S.defineSfx('fail', [sq(440, 330, 0, 0.12, 0.1), sq(330, 196, 0.12, 0.22, 0.1)]);
  S.defineSfx('round', [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.07, 0.12, 0.08)));
  S.defineSfx('lose', [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)]);
  S.defineSfx('cheer', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.1, bp: 3000, q: 0.6, att: 0.1 }, sq(1047, 1568, 0, 0.3, 0.04)]);
  S.defineSfx('tick', [sq(1760, 1760, 0, 0.02, 0.05)]);
  S.defineSfx('alarm', [sq(988, 988, 0, 0.08, 0.07), sq(740, 740, 0.1, 0.08, 0.07)]);
  S.defineSfx('bark', [sq(620, 420, 0, 0.09, 0.12, 'sawtooth'), { type: 'noise', at: 0, dur: 0.06, vol: 0.12, bp: 1200, q: 1 }]);
  S.defineSfx('chirp', [sq(2200, 3200, 0, 0.05, 0.05, 'sine'), sq(2600, 3600, 0.07, 0.05, 0.05, 'sine')]);

  // ---------- the pointing hand that teaches the move in the first seconds ----------
  function hand(b, x, y, press) {
    const skin = '#f4d2b0', id = 250;
    b.ell(x + 4, y + 13, 7, 8, skin, undefined, id); b.tube(x, y + 1 + press, x + 1, y + 10, 2.6, 2.8, skin, id);
    b.tube(x + 6, y + 7, x + 6, y + 12, 2.2, 2.2, skin, id); b.tube(x + 9, y + 9, x + 9, y + 13, 2, 2, skin, id); b.outline(id);
    b.rect(x - 2, y + 20, 13, 6, '#3a7ac8', 3, id);
  }
  function ring(b, x, y, r, hex) { const rp = P.ramp(hex || '#ffffff'); for (let a = 0; a < 48; a++) { const t = a / 48 * P.TAU; b.put(x + Math.cos(t) * r, y + Math.sin(t) * r, rp, 5, 0, 1); } }
  function drawHint(b, hint, t) {
    if (!hint) return; const k = (t % 1.6) / 1.6;
    if (hint.type === 'tap') { const p = k < 0.3 ? 0 : k < 0.45 ? 3 : 0; if (k > 0.3 && k < 0.7) ring(b, hint.x, hint.y, 4 + (k - 0.3) * 30); hand(b, hint.x, hint.y + 2 - p, p); }
    else if (hint.type === 'hold') { const p = k < 0.15 ? 0 : 3; if (k > 0.15) ring(b, hint.x, hint.y, 3 + Math.min(1, (k - 0.15) / 0.7) * 10, '#ffd84a'); hand(b, hint.x, hint.y + 2 - p, p); }
    else { const e = k < 0.15 ? 0 : k > 0.75 ? 1 : (k - 0.15) / 0.6, ee = e * e * (3 - 2 * e); const x = hint.x + (hint.x2 - hint.x) * ee, y = hint.y + (hint.y2 - hint.y) * ee; if (k > 0.15 && k < 0.8) b.line(hint.x, hint.y, x, y, '#ffffff', 4, 2, 0, 1); hand(b, x, y, k > 0.12 && k < 0.8 ? 3 : 0); }
  }

  // ---------- run a game ----------
  function run(def) {
    const rounds = def.rounds || 5, LIVES = def.lives || 3;
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'), img = octx.createImageData(W, H);
    root.appendChild(cv);
    const buf = P.Buf(W, H), bgBuf = P.Buf(W, H);
    let scaleK = 3;
    function layout() {
      const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1;
      const cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      scaleK = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W)));
      cv.width = W * scaleK; cv.height = H * scaleK; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
      cv.style.imageRendering = scaleK * W >= cssW * dpr ? 'auto' : 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
    }
    layout(); window.addEventListener('resize', layout);

    // ---------- the game's world and the context it gets ----------
    const best = { v: 0 }; try { best.v = parseInt(localStorage.getItem('pxa-best-' + def.slug) || '0', 10) || 0; } catch (e) { /* storage blocked */ }
    const G = { W, H, P, S, def, rounds, round: 1, score: 0, lives: LIVES, t: 0, rt: 0, time: 0, mode: S.fixed ? 'play' : 'title', modeT: 0, won: false,
      goal: 10, got: 0, limit: 0, ambient: 0, flash: 0, shakeT: 0, shakeA: 0, parts: [], floats: [], callT: 0, callTxt: '', nextId: 1, best: 0, newBest: false, hintShown: false };
    G.bgBuf = bgBuf;                                       // the static picture: a game may paint lasting marks into it (mowed grass, splats)
    G.in = { down: false, pressed: false, released: false, x: W / 2, y: H / 2, sx: 0, sy: 0, held: 0, dx: 0, dy: 0, swipe: null, tap: false };
    G.rand = S.rng(S.seed);
    G.rnd = (a, b) => a + (b - a) * G.rand();
    G.pick = (arr) => arr[Math.floor(G.rand() * arr.length) % arr.length];
    G.sfx = (n, p) => S.sfx(n, p);
    G.id = () => { G.nextId = G.nextId % 240 + 1; return G.nextId; };
    G.shake = (a, t) => { G.shakeA = Math.max(G.shakeA, a || 3); G.shakeT = Math.max(G.shakeT, t || 0.25); };
    G.burst = (x, y, n, hexes, sp, grav) => { for (let i = 0; i < (n || 10); i++) { const a = G.rand() * P.TAU, v = (sp || 80) * (0.3 + G.rand() * 0.7); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (sp || 80) * 0.3, c: hexes ? hexes[i % hexes.length] : '#ffffff', life: 0.5 + G.rand() * 0.5, s: 1 + Math.floor(G.rand() * 2), g: grav === undefined ? 260 : grav }); } };
    G.float = (txt, x, y, hex) => G.floats.push({ txt: String(txt), x, y, t: 0, c: hex || '#ffe27a' });
    G.callout = (txt, hex) => { G.callTxt = txt; G.callC = hex || '#ffd84a'; G.callT = 1.1; };
    G.add = (pts, x, y) => { G.score += pts; if (x !== undefined) G.float('+' + pts, x, y); };
    G.gain = (k, x, y) => { if (G.mode !== 'play') return; G.got = Math.min(G.goal, G.got + (k === undefined ? 1 : k)); if (G.got >= G.goal) clearRound(); };
    G.hurt = (msg, x, y) => {
      if (G.mode !== 'play') return; G.lives -= 1; G.flash = -1; G.flashT = 0.18; G.shake(5, 0.35); G.sfx('fail');
      if (msg) G.callout(msg, '#ff6a5a'); if (x !== undefined) G.burst(x, y, 12, ['#ff6a5a', '#ffd0a0'], 90);
      if (G.lives <= 0) end(false);
    };
    G.win = () => end(true); G.lose = () => end(false);
    G.redrawBg = () => { bgBuf.reset(); if (def.bg) def.bg(G, G.w, bgBuf, P); };
    G.hurtTime = def.timeMsg || 'TIME!';

    function startRound(r) {
      G.round = r; G.got = 0; G.rt = 0; G.goal = 10; G.limit = 30;
      if (def.round) def.round(G, G.w, r);
      G.redrawBg();
    }
    function reset(seed) {
      if (seed !== undefined) S.seed = seed;
      G.rand = S.rng(S.seed); G.score = 0; G.lives = LIVES; G.t = 0; G.time = 0; G.won = false; G.parts = []; G.floats = []; G.callT = 0; G.newBest = false;
      G.w = def.setup ? def.setup(G) : {};
      startRound(1);
    }
    function clearRound() {
      G.add(Math.max(0, Math.ceil((G.limit - G.rt) * 2)), W / 2, 120);          // time bonus
      if (G.round >= rounds) { G.sfx('round'); end(true); return; }
      G.sfx('round'); G.callout('ROUND ' + G.round + ' CLEAR!', '#7cf08a'); G.mode = 'card'; G.modeT = 0;
    }
    function end(won) {
      if (G.mode === 'end') return;
      G.won = won; G.mode = 'end'; G.modeT = 0; G.sfx(won ? 'cheer' : 'lose');
      if (won) G.callout('YOU WIN!', '#7cf08a');
      if (G.score > best.v) { best.v = G.score; G.newBest = true; try { localStorage.setItem('pxa-best-' + def.slug, String(best.v)); } catch (e) { /* storage blocked */ } }
    }

    // ---------- input ----------
    if (!S.fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; S.input.touch = e.pointerType === 'touch'; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => { pos(e); });
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      window.addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') { S.input.down = true; S.input._tap = true; } if (e.code === 'ArrowLeft') S.input.left = true; if (e.code === 'ArrowRight') S.input.right = true; S.unlockAudio(); });
      window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') S.input.down = false; if (e.code === 'ArrowLeft') S.input.left = false; if (e.code === 'ArrowRight') S.input.right = false; });
    }
    function readInput() {
      S.input.update();
      const I = G.in, s = S.input; I.down = !!s.down; I.pressed = !!s.pressed; I.released = !!s.released; I.left = !!s.left; I.right = !!s.right;
      I.x = s.x; I.y = s.y; I.swipe = null; I.tap = false;
      if (I.pressed) { I.sx = I.x; I.sy = I.y; I.held = 0; }
      if (I.down) { I.held += DT; I.dx = I.x - I.sx; I.dy = I.y - I.sy; }
      if (I.released) { const len = Math.hypot(I.x - I.sx, I.y - I.sy); I.swipe = { dx: I.x - I.sx, dy: I.y - I.sy, len, dt: Math.max(DT, I.held) }; I.tap = I.held < 0.35 && len < 14; }
      if (I.pressed && I.released) { I.tap = true; }
    }

    // ---------- one fixed step ----------
    function tick() {
      readInput(); G.t += DT; G.modeT += DT;
      const I = G.in;
      if (G.shakeT > 0) G.shakeT -= DT; if (G.flashT > 0) { G.flashT -= DT; if (G.flashT <= 0) G.flash = 0; } if (G.callT > 0) G.callT -= DT;
      G.parts.forEach((p) => { p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.life -= DT; }); G.parts = G.parts.filter((p) => p.life > 0 && p.y < H + 10);
      G.floats.forEach((f) => { f.t += DT; f.y -= 28 * DT; }); G.floats = G.floats.filter((f) => f.t < 0.9);
      if (G.mode === 'title') { if (def.idle) def.idle(G, G.w, DT); if (I.tap && I.y < 24 && I.x < 60 && !S.fixed) { location.href = '../../index.html'; return; } if (I.released && G.modeT > 0.3) { G.mode = 'play'; G.modeT = 0; G.sfx('tap'); } return; }
      if (G.mode === 'card') { if (G.modeT > 1.2) { startRound(G.round + 1); G.mode = 'play'; G.modeT = 0; G.callout('ROUND ' + G.round, '#ffd84a'); } return; }
      if (G.mode === 'end') { if (def.idle) def.idle(G, G.w, DT); if (!S.fixed && G.modeT > 1.0 && I.tap && I.y < 24 && I.x < 60) { location.href = '../../index.html'; return; } if (!S.fixed && G.modeT > 1.0 && I.released) { reset(); G.mode = 'play'; G.modeT = 0; G.sfx('tap'); } return; }
      // play
      if (I.pressed) G.hintShown = true;
      G.rt += DT; G.time += DT;
      def.update(G, G.w, DT);
      if (G.mode === 'play' && G.limit > 0 && G.rt >= G.limit) { G.hurt(G.hurtTime); if (G.mode === 'play') { G.rt = 0; if (def.retry) def.retry(G, G.w, G.round); else startRound(G.round); } }
    }

    // ---------- drawing ----------
    function hud(b) {
      b.rect(0, 0, W, 22, '#1e1830', 2); b.rect(0, 22, W, 1, P.OUT, 1, 0, 2);
      P.text(b, String(G.score), 8, 8, '#ffe27a', 'l');
      if (!def.endless) P.text(b, 'ROUND ' + G.round + '/' + rounds, W / 2, 8, '#fff4e0', 'c');
      for (let i = 0; i < LIVES; i++) P.heart(b, W - 12 - i * 13, 9, i < G.lives);
      if (!def.endless) {
        const gw = 150; P.bar(b, W / 2 - gw / 2, 27, gw, 5, G.got / G.goal, '#7cf08a'); P.text(b, G.got + '/' + G.goal, W / 2 + gw / 2 + 6, 26, '#cfe8ff', 'l');
        if (G.limit > 0) { const f = 1 - G.rt / G.limit; P.bar(b, W / 2 - gw / 2, 35, gw, 2, f, f < 0.25 ? '#ff6a5a' : '#8ac8ff'); }
      }
    }
    function wrap(str, n) { const words = String(str).split(' '), lines = []; let cur = ''; words.forEach((w) => { if ((cur + ' ' + w).trim().length > n) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }); if (cur.trim()) lines.push(cur.trim()); return lines; }
    function render() {
      buf.copy(bgBuf);
      if (def.draw) def.draw(G, G.w, buf, P);
      G.parts.forEach((p) => { const rp = P.ramp(p.c); for (let a = 0; a < p.s; a++) for (let c = 0; c < p.s; c++) buf.put(p.x + a, p.y + c, rp, p.life > 0.3 ? 5 : 3, 0, 1); });
      G.floats.forEach((f) => P.text(buf, f.txt, f.x, f.y, f.c, 'c'));
      if (G.mode !== 'title') hud(buf);
      if (G.callT > 0 && G.mode !== 'title') { const k = 1.1 - G.callT, dy = k < 0.12 ? (0.12 - k) * 120 : 0; P.big(buf, G.callTxt, W / 2, 200 - dy, 30, G.callC); }
      if (G.mode === 'play' && !G.hintShown && G.round === 1 && !S.fixed) drawHint(buf, def.hint, G.t);
      if (G.mode === 'title') {
        P.panel(buf, 20, 300, 320, 250, '#231c3c');
        P.big(buf, def.title, W / 2, 322, def.title.length > 12 ? 30 : 38, '#ffd84a');
        wrap(def.sub || '', 46).forEach((l, i) => P.text(buf, l, W / 2, 378 + i * 11, '#e8e0ff', 'c'));
        if (Math.floor(G.t * 2) % 2 === 0) P.text(buf, 'TAP TO PLAY', W / 2, 500, '#ffffff', 'c');
        if (best.v > 0) P.text(buf, 'BEST ' + best.v, W / 2, 520, '#ffe27a', 'c');
        drawHint(buf, def.hint, G.t);
        P.panel(buf, 4, 4, 52, 16, '#231c3c'); P.text(buf, '< MENU', 8, 8, '#cfe8ff', 'l');
      }
      if (G.mode === 'end' && G.modeT > 0.6) {
        P.panel(buf, 30, 250, 300, 200, '#231c3c');
        P.big(buf, G.won ? 'YOU WIN!' : 'GAME OVER', W / 2, 270, 34, G.won ? '#7cf08a' : '#ff6a5a');
        P.text(buf, 'SCORE ' + G.score, W / 2, 330, '#ffe27a', 'c');
        P.text(buf, G.newBest ? 'NEW BEST!' : 'BEST ' + best.v, W / 2, 346, G.newBest ? '#7cf08a' : '#e8e0ff', 'c');
        if (!G.won) P.text(buf, 'ROUND ' + G.round + ' OF ' + rounds, W / 2, 362, '#e8e0ff', 'c');
        if (G.modeT > 1.0 && Math.floor(G.t * 2) % 2 === 0) P.text(buf, 'TAP TO PLAY AGAIN', W / 2, 410, '#ffffff', 'c');
        P.panel(buf, 4, 26, 52, 16, '#231c3c'); P.text(buf, '< MENU', 8, 30, '#cfe8ff', 'l');
      }
      P.resolve(buf, img, G.ambient + (G.flash || 0));
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      let sx = 0, sy = 0; if (G.shakeT > 0) { sx = Math.round((G.rand() - 0.5) * 2 * G.shakeA) * scaleK; sy = Math.round((G.rand() - 0.5) * 2 * G.shakeA) * scaleK; }
      ctx.fillStyle = '#100c1c'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(off, sx, sy, W * scaleK, H * scaleK);
    }

    // ---------- tools API ----------
    S.registerApi({
      observe: () => Object.assign({ round: G.round, got: G.got, goal: G.goal, lives: G.lives, rt: G.rt, limit: G.limit }, def.observe ? def.observe(G, G.w) : {}),
      status: () => ({ state: G.mode === 'end' ? (G.won ? 'won' : 'lost') : 'playing', score: G.score, time: G.time, endless: !!def.endless }),
      reset: (seed) => { reset(seed); G.mode = 'play'; G.modeT = 0; },
      policies: { intended: (o, f) => { const a = def.intended ? def.intended(o, f) : { down: false }; return a; } },
    });

    // ---------- loop ----------
    reset();
    if (S.fixed) {
      S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } };
      S.ready = true; render();
    } else {
      let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; tick(); acc -= DTMS; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } };
      S.ready = true; requestAnimationFrame(frame);
    }
    return G;
  }

  window.Arcade = { run, W, H, hand, ring, drawHint };
})();
