import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from record_clip import BATCH_JS
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for game, pol, secs in [('night-ferry', 'showcase', [3]), ('tanglefoot', 'showcase', [6]), ('night-train', 'intended', [3, 14])]:
        page = open_game(b, base, game, 'clip', 3, errors)
        cur = 0
        for s in secs:
            n = s * 60 - cur; page.evaluate(BATCH_JS, [pol, n, False]); cur += n
            ms = page.evaluate("() => { const g = window.__studio.game; for (let i = 0; i < 20; i++) g.events.emit('postrender'); const t0 = performance.now(); for (let i = 0; i < 120; i++) g.events.emit('postrender'); return (performance.now() - t0) / 120; }")
            print(game, 'at', s, 's:', round(ms, 2), 'ms per frame')
        page.close()
    b.close()
print(errors[:3])
