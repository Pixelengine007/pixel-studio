# Undertow (the real game): does a change to the picture's code change the picture? The same hunt is played in two pages, one with
# pixel.js as it was at a commit (default HEAD) and one with the working copy, and frames are compared pixel for pixel.
# For a change that is meant to draw the same picture faster. (The pages' own loop is put to sleep, so both hunts are the same to the frame.)
# Usage:  python3 tools/dev/ud_exact.py [ships, e.g. 1,2,3] [player] [commit]      every 5th frame of a whole hunt and its end
import sys, os, subprocess, hashlib
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
REPO = '/home/claude/pixel-studio'
ships = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1,2,3').split(',')]; pol = sys.argv[2] if len(sys.argv) > 2 else 'person60'; ref = sys.argv[3] if len(sys.argv) > 3 else 'HEAD'
os.makedirs(f'{REPO}/games/_udref', exist_ok=True)      # a scratch folder (not committed): the old picture with today's page and rules
open(f'{REPO}/games/_udref/pixel.js', 'wb').write(subprocess.check_output(['git', '-C', REPO, 'show', f'{ref}:games/undertow-deep/pixel.js']))
for f in ('game.js', 'index.html'): open(f'{REPO}/games/_udref/{f}', 'wb').write(open(f'{REPO}/games/undertow-deep/{f}', 'rb').read())
JS = """([pol, every]) => { const S = window.__studio, P = S.api.policies[pol], sc = S.game.scene.scenes[0], cv = S.game.canvas, ctx = S.game.context, out = []; let n = 0;
  const sum = () => { const d = new Uint32Array(ctx.getImageData(0, 0, cv.width, cv.height).data.buffer); let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
  while (n < 60 * 200 && (S.api.status().state === 'playing' || sc.endT < 3.4)) { S.setInput(S.api.status().state === 'playing' ? P(S.api.observe(), n) : { down: false }); S.step(1); n++; if (n % every === 0) out.push(sum()); }
  return { sums: out, state: S.api.status().state, n, t: S.api.sim().t }; }"""
errors = []; bad_all = 0
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for ship in ships:
        res = []
        for folder in ('_udref', 'undertow-deep'):
            page = b.new_page(viewport={'width': 360, 'height': 640}); page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'{base}/games/{folder}/index.html?mode=clip&seed={3 + ship}&level={ship}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
            # the page's own loop has run a few frames by now, a different number in each page: put it to sleep and start the ship again, so both begin alike
            page.evaluate('(seed) => { const S = window.__studio; S.game.loop.sleep(); let i = 0; while (!S.api && i < 120) { S.step(1); i++; } S.api.reset(seed); S.step(2); }', 3 + ship)
            res.append(page.evaluate(JS, [pol, 5])); page.close()
        a, c = res; same_hunt = a['n'] == c['n'] and a['state'] == c['state'] and abs(a['t'] - c['t']) < 1e-9
        bad = sum(1 for x, y in zip(a['sums'], c['sums']) if x != y) + abs(len(a['sums']) - len(c['sums'])); bad_all += bad
        first = next((i for i, (x, y) in enumerate(zip(a['sums'], c['sums'])) if x != y), None)
        print(f"ship {ship} {pol}: {bad} of {len(a['sums'])} frames differ" + (f' (the first at step {(first + 1) * 5})' if first is not None else '') + f"; the hunt ended {c['state']} after {c['n']} steps" + ('' if same_hunt else f"  BUT the two hunts were not the same ({a['n']} and {c['n']} steps)"))
    b.close()
print('page errors:', errors, '| frames that differ in all:', bad_all)
