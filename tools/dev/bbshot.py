# Pictures of the Black Box toy at staged moments: python3 bbshot.py [W H] -> /home/claude/shots/bb/
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
out = '/home/claude/shots/bb'; os.makedirs(out, exist_ok=True)
GAME = os.environ.get('BB_GAME', 'toy-blackbox'); RS = 1 if GAME == 'black-box' else 2; TAG = 'ch1_' if GAME == 'black-box' else ''      # BB_GAME=black-box for chapter one
STEP = """([pol, until]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api; let f = 0;
  while (A.status().state === 'playing' && sc.t < until && f < 60 * 120) { S.setInput(A.policies[pol](A.observe(), f)); S.step(1); f++; }
  S.game.renderer.preRender(); S.game.scene.scenes[0].sys.queueDepthSort(); return [A.status().state, +sc.t.toFixed(1), sc.it.frozen, sc.passed];
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    def page_for(mode, seed):
        page = b.new_page(viewport={'width': W if mode == 'play' else 360 * RS, 'height': H if mode == 'play' else 640 * RS}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/{GAME}/index.html?mode={mode}&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        return page
    page = page_for('play', 5); page.wait_for_timeout(900); page.screenshot(path=f'{out}/{TAG}{W}_ready.png'); page.close()
    for name, pol, until, seed in [('start', 'fair', 1.0, 112648), ('loose', 'naive', 3.4, 112648), ('call', 'person', 5.2, 112648), ('sat', 'fair', 3.7, 112648), ('pass', 'intended', 8.1, 112648), ('chase', 'intended', 9.6, 112648), ('lost', 'intended', 99, 112648), ('won', 'fair', 99, 120567)]:
        page = page_for('clip', seed)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        r = page.evaluate(STEP, [pol, until]); page.evaluate('() => window.__studio.step(1)'); page.wait_for_timeout(100)
        page.screenshot(path=f'{out}/{TAG}{W}_{name}.png'); print(name, r); page.close()
    b.close()
print('errors', errors[:3])
