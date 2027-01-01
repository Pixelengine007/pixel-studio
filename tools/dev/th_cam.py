"""Top Heavy, chapter one (look 2): how the view moves. Plays whole nights of the test players in clip mode, a frame at a time, and
reads the view's corner and the thief's place on the screen in every frame. Reports what a hand-held eye would call jerky:
  - jumps: the view moving more than 12 px in one frame
  - shakes: the view going one way and straight back the next frame (1 px jitter)
  - thief jitter: the thief going one way, back and the first way again on the screen within four frames, while he walks on or stands on a ledge
  - hard starts: the view's speed changing by more than 3 px per frame from one frame to the next, sideways and up-down
  - how long the view takes to come to rest after he lands on another ledge, how far he is from the screen's edges at worst,
    and how much of the screen lies ahead of him while he walks
Last line: the picture keeps a clean copy of the view and shifts it as the view moves (pixel.js, winClean); it is compared with a
copy fetched afresh on 3,000 random moves and must not differ in one pixel.
Usage: python3 tools/dev/th_cam.py [player ...]      (default: person thumb intended novice)
"""
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
players = sys.argv[1:] or ['person', 'thumb', 'intended', 'novice']
JS = """([player, seed, frames]) => { const S = window.__studio; S.api.reset(seed); S.step(1); const out = []; const P = window.THPixel;      // the new night begins with the next step
  for (let f = 0; f < frames; f++) { const sc = S.api.scene(), s = S.api.sim(); if (s.over && sc.endT > 1.5) break; S.setInput(S.api.policies[player]()); S.step(1);
    const p = S.api.sim().p, sim = S.api.sim(); out.push([P.cam.x, P.cam.y, Math.round(p.x * 2) - P.cam.x, Math.round(p.y * 2) - P.cam.y, +p.vx.toFixed(1), p.on || '', Math.round((p.y - 26 - sim.height()) * 2) - P.cam.y, sim.awake ? 1 : 0]); }
  return out; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for W, H in ((360, 640),):
        page = b.new_page(viewport={'width': W, 'height': H}); errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto(f'{base}/games/top-heavy/index.html?mode=clip&seed=1'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
        for player in players:
            tot = dict(frames=0, jumps=0, shakes=0, tj=0, hx=0, hy=0, settle=[], low=0, high=0, left=0, right=0, worst=[])
            for seed in (1, 2, 3):
                fr = page.evaluate(JS, [player, seed, 60 * 130]); tot['frames'] += len(fr)
                dx = [fr[i][0] - fr[i - 1][0] for i in range(1, len(fr))]; dy = [fr[i][1] - fr[i - 1][1] for i in range(1, len(fr))]
                for i in range(1, len(dx)):
                    if max(abs(dx[i]), abs(dy[i])) > 12: tot['jumps'] += 1; tot['worst'].append((seed, i, dx[i], dy[i]))
                    if dx[i] * dx[i - 1] < 0 or dy[i] * dy[i - 1] < 0: tot['shakes'] += 1
                    if abs(dx[i] - dx[i - 1]) > 3: tot['hx'] += 1
                    if abs(dy[i] - dy[i - 1]) > 3: tot['hy'] += 1
                for i in range(3, len(fr)):      # the thief on the screen: one way, back, and the first way again within four frames (a wobble), while his speed keeps its sign
                    a, c, e = fr[i - 2][2] - fr[i - 3][2], fr[i - 1][2] - fr[i - 2][2], fr[i][2] - fr[i - 1][2]
                    if a * c < 0 and c * e < 0 and fr[i][4] * fr[i - 3][4] > 0 and abs(fr[i][4]) > 20: tot['tj'] += 1
                    a, c, e = fr[i - 2][3] - fr[i - 3][3], fr[i - 1][3] - fr[i - 2][3], fr[i][3] - fr[i - 1][3]      # and up-down while he stands on a ledge
                    if a * c < 0 and c * e < 0 and fr[i][5] and fr[i - 3][5] == fr[i][5] and fr[i][5] != 'rope': tot['tj'] += 1
                on = fr[0][5]; t0 = None
                for i in range(1, len(fr)):      # after he lands on another ledge: frames until the view stands still for 6 frames
                    if fr[i][5] and fr[i][5] != on: on = fr[i][5]; t0 = i
                    if t0 is not None and i - t0 > 6 and all(fr[j][1] == fr[i][1] for j in range(i - 6, i)): tot['settle'].append(i - 6 - t0); t0 = None
                tot.setdefault('ahead', []).extend((W - f[2]) if f[4] > 0 else f[2] for f in fr if abs(f[4]) > 20 and not (f[0] == 0 and f[4] < 0) and not (f[0] == 360 and f[4] > 0))      # how much of the screen lies ahead of him while he walks (not where the room ends)
                tot['low'] = max(tot['low'], max(f[3] for f in fr)); tot['high'] = min(tot['high'] or 999, min(f[6] for f in fr)); tot['left'] = min(tot['left'] or 999, min(f[2] for f in fr)); tot['right'] = max(tot['right'], max(f[2] for f in fr))
            st = sorted(tot['settle']) or [0]
            print(f"{player:9s} {tot['frames']} frames | jumps {tot['jumps']} | shakes {tot['shakes']} | thief jitter {tot['tj']} | hard starts sideways {tot['hx']}, up-down {tot['hy']} | settles in median {st[len(st) // 2]} max {st[-1]} frames ({len(st)} landings) | his feet lowest at y {tot['low']} of {H}, tower top highest at y {tot['high']}, he is between x {tot['left']} and {tot['right']}")
            ah = sorted(tot['ahead']) or [0]; print(f"          ahead of him while he walks: median {ah[len(ah) // 2]} px, worst twentieth under {ah[len(ah) // 20]} px, under 100 px in {100 * sum(1 for v in ah if v < 100) // len(ah)}% of walking frames")
            if tot['worst']: print('   jumps (seed, frame, dx, dy):', tot['worst'][:6])
        print('the kept copy of the view against one fetched afresh, 3000 random moves of the view: pixels that differ', page.evaluate('window.THPixel.winCheck(3000)'))
        print('errors', errs[:2]); page.close()
    b.close()
