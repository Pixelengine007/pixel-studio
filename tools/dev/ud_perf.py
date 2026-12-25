# Undertow: draw time of a frame of the real page (ship, player), at full speed and on a processor slowed four times.
# Usage:  python3 tools/dev/ud_perf.py [game folder] [ship] [player]
import sys, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
game = sys.argv[1] if len(sys.argv) > 1 else 'undertow-deep'; ship = sys.argv[2] if len(sys.argv) > 2 else '3'; pol = sys.argv[3] if len(sys.argv) > 3 else 'person60'
errors = []
JS = """([pol, n]) => { const S = window.__studio, P = S.api.policies[pol], ts = []; for (let i = 0; i < n; i++) { S.setInput(P(S.api.observe(), i)); const t0 = performance.now(); S.step(1); ts.push(performance.now() - t0); if (S.api.status().state !== 'playing' && i > 60) { } }
  ts.sort((a, b) => a - b); return { mean: ts.reduce((a, b) => a + b, 0) / n, med: ts[n >> 1], p95: ts[Math.floor(n * 0.95)], max: ts[n - 1], state: S.api.status().state, t: S.api.observe().t }; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for rate in (1, 4):
        page = b.new_page(viewport={'width': 360, 'height': 640}); page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/games/{game}/index.html?mode=clip&seed=5&level={ship}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        page.evaluate(JS, [pol, 60])      # warm up
        cdp = page.context.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        r = page.evaluate(JS, [pol, 480])
        print(f"slowed {rate}x: mean {r['mean']:.1f} ms, median {r['med']:.1f}, 95% {r['p95']:.1f}, worst {r['max']:.1f}  (ended {r['state']} at {r['t']:.1f} s)")
        page.close()
    b.close()
print('errors:', errors[:3])
