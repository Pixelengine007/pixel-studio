# Pictures of Black Box at staged moments: python3 bbshot.py [W H] -> /home/claude/shots/bb/
# BB_GAME=black-box draws chapter one at the given screen size (W x H, any phone shape); the toy always draws at 360x640 x2.
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
out = '/home/claude/shots/bb'; os.makedirs(out, exist_ok=True)
GAME = os.environ.get('BB_GAME', 'toy-blackbox'); RS = 1 if GAME == 'black-box' else 2; TAG = 'ch1_' if GAME == 'black-box' else ''      # BB_GAME=black-box for chapter one
STEP = """([pol, until]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api; let f = 0;
  const stop = typeof until === 'string' ? new Function('sc', 'return ' + until) : (sc) => sc.t >= until;      // a time, or a moment described in code
  const idle = () => ({ down: false }), pick = pol === 'idle' ? idle : A.policies[pol];
  while (!stop(sc) && f < 60 * 120) { if (A.status().state === 'playing') S.setInput(pick(A.observe(), f)); else S.setInput({ down: false }); S.step(1); f++; if (A.status().state !== 'playing' && typeof until !== 'string') break; }
  S.game.renderer.preRender(); S.game.scene.scenes[0].sys.queueDepthSort(); return [A.status().state, +sc.t.toFixed(1), sc.it.frozen, sc.passed];
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    def page_for(mode, seed):
        page = b.new_page(viewport={'width': W if (mode == 'play' or RS == 1) else 360 * RS, 'height': H if (mode == 'play' or RS == 1) else 640 * RS}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/{GAME}/index.html?mode={mode}&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        return page
    page = page_for('play', 5); page.wait_for_timeout(900); page.screenshot(path=f'{out}/{TAG}{W}_ready.png'); page.close()
    for name, pol, until, seed in [('start', 'fair', 1.0, 112648), ('loose', 'naive', 3.4, 112648), ('call', 'person', 5.2, 112648), ('sat', 'fair', 3.7, 112648), ('pass', 'intended', 8.1, 112648), ('chase', 'intended', 9.6, 112648), ('lost', 'intended', 99, 112648), ('won', 'fair', 99, 120567)] + ([('door', 'fair', 'sc.open > 1.2', 120567), ('caught', 'naive', "sc.state === 'lost' && sc.endT > 0.15", 120567), ('caughtend', 'naive', "sc.state === 'lost' && sc.endT > 1.4", 120567), ('smoke', 'idle', "sc.state === 'lost' && sc.endT > 1.4", 5), ('called', 'person', 'sc.called > 0 && sc.lights.some((L) => L.call > 1.6)', 112648), ('wonend', 'fair', "sc.state === 'won' && sc.endT > 1.4", 120567)] if RS == 1 else []):
        page = page_for('clip', seed)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        r = page.evaluate(STEP, [pol, until]); page.evaluate('() => window.__studio.step(1)'); page.wait_for_timeout(100)
        page.screenshot(path=f'{out}/{TAG}{W}_{name}.png'); print(name, r); page.close()
    b.close()
print('errors', errors[:3])
