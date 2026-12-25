# Undertow (the real game): the upright ship has a quick drawing path. This draws the same frames by both paths and counts pixels that differ.
# Usage:  python3 tools/dev/ud_exact.py [ships, e.g. 1,2,3] [player]     (every 7th frame of a whole hunt, both paths, in one page call)
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
ships = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1,2,3').split(',')]; pol = sys.argv[2] if len(sys.argv) > 2 else 'person60'
JS = """([pol]) => { const S = window.__studio, P = S.api.policies[pol], sc = S.game.scene.scenes[0], ctx = S.game.context, cv = S.game.canvas, T = window.UDPixel.test; let frames = 0, bad = 0, worst = 0, n = 0;
  const grab = () => new Uint32Array(ctx.getImageData(0, 0, cv.width, cv.height).data.buffer);
  while (n < 60 * 200 && (S.api.status().state === 'playing' || sc.endT < 3.2)) { S.setInput(S.api.status().state === 'playing' ? P(S.api.observe(), n) : { down: false }); S.step(1); n++;
    if (n % 7) continue; T.slowShip = false; window.UDPixel.frame(sc, ctx); const a = grab(); T.slowShip = true; window.UDPixel.frame(sc, ctx); const b = grab(); T.slowShip = false;
    let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; frames++; if (d) { bad++; if (d > worst) worst = d; } }
  return [frames, bad, worst, S.api.status().state, n]; }"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for ship in ships:
        page = b.new_page(viewport={'width': 360, 'height': 640}); page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/games/undertow-deep/index.html?mode=clip&seed={3 + ship}&level={ship}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        frames, bad, worst, state, n = page.evaluate(JS, [pol]); print(f'ship {ship} {pol}: {bad} of {frames} frames differ' + (f' (worst {worst} pixels)' if bad else '') + f'; the hunt ended {state} after {n} steps'); page.close()
    b.close()
print('page errors:', errors)
