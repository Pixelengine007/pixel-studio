"""Undertow: how sloppy may the circle round a mast be? A scripted thumb takes nothing, waits for a sloop near the lair (tide 1, no harpoons) and circles its
mast; the number is the frames from the first touch to the grip (-1: never). One turn at 9 rad/s is 42 frames; the rest is the arm coming out of the water.

Usage: python3 tools/dev/undertow_circle.py
Read it as: every number should be a grip, except in the last line: circles beside the mast must not grip (-1)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo

# r: radius; off: the circle's middle this far beside the mast; om: rad/s; wob: the radius swells and shrinks by this share; jit: random pixels on every frame;
# oval: width over height; liftAt, liftN: at this angle the thumb is up for liftN frames
RUN = """([r, off, om, wob, jit, oval, liftAt, liftN]) => { const S = window.__studio; S.api.reset(3); let f = 0, a = 0, started = -1, grip = -1, lifted = 0, seed = 7;
  const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296 * 2 - 1; };
  while (f < 60 * 40) { const o = S.api.observe(); if (o.mode !== 'play') break; const sh = o.ships.find((s) => s.type === 1 && Math.abs(s.x - 180) < 40);
    let act = { down: false };
    if (o.grip >= 0) { grip = f - started; break; }
    if (sh) { if (started < 0) started = f; if (liftAt > 0 && a >= liftAt && lifted < liftN) lifted++; else { a += om / 60; const rr = r * (1 + wob * Math.sin(a * 2.3));
      act = { down: true, x: sh.cp[0] + off + Math.cos(a) * rr * oval + rnd() * jit, y: sh.cp[1] + 110 + Math.sin(a) * rr + rnd() * jit }; } }
    S.setInput(act); S.step(1); f++; }
  return grip; }"""
errs = []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p); pg = open_game(br, base, 'undertow', 'bot', 3, errs, 'level=1')
    ev = lambda r, off=0, om=9, wob=0, jit=0, oval=1, liftAt=0, liftN=0: pg.evaluate(RUN, [r, off, om, wob, jit, oval, liftAt, liftN])
    print('radius | centred  fast(14 rad/s)  12 px off  20 px off  wobbling 30%  12 off and wobbling')
    for r in (12, 20, 26, 36, 44, 52, 60):
        print(str(r).rjust(6), '|', ' '.join(str(v).rjust(5) for v in (ev(r), ev(r, om=14), ev(r, off=12), ev(r, off=20), ev(r, wob=0.3), ev(r, off=12, wob=0.3))))
    print('jitter of 4 px, radius 16/26/40:', [ev(r, jit=4) for r in (16, 26, 40)])
    print('jitter of 8 px, radius 16/26/40:', [ev(r, jit=8) for r in (16, 26, 40)])
    print('oval twice as wide as high, radius 14/20/26:', [ev(r, oval=2) for r in (14, 20, 26)])
    print('oval half as wide as high, radius 26/40:', [ev(r, oval=0.5) for r in (26, 40)])
    print('thumb up half-way round for 2/4/8/11 frames (turns kept) and 16/30 (begun again):', [ev(26, liftAt=3.6, liftN=n) for n in (2, 4, 8, 11, 16, 30)])
    print('slow 4 rad/s, fast 20 rad/s:', [ev(26, om=om) for om in (4, 20)])
    print('middle 30 px off, radius 26/40 (the mast is inside the circle):', [ev(r, off=30) for r in (26, 40)])
    print('BESIDE the mast, middle 45/60/80 px off, radius 20 -> must be -1:', [ev(20, off=off) for off in (45, 60, 80)])
    br.close()
print('errors', errs[:2])
