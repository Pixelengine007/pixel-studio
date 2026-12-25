# Undertow (the real game, or the toy with its folder as the argument): every test player plays every ship to its end in the real page,
# every frame drawn; page errors are counted. About four minutes. Usage:  python3 tools/dev/ud_all.py [game folder]
import sys, time
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
game = sys.argv[1] if len(sys.argv) > 1 else 'undertow-deep'; errors = []; total = 0
JS = """([pol]) => { const S = window.__studio, P = pol === 'idle' ? (() => ({ down: false })) : S.api.policies[pol]; let n = 0; while (S.api.status().state === 'playing' && n < 60 * 300) { S.setInput(P(S.api.observe(), n)); S.step(1); n++; }
  const st = S.api.status().state; for (let i = 0; i < 240; i++) { S.setInput({ down: false }); S.step(1); } return [n + 240, st, S.api.observe().t]; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for ship in (1, 2, 3):
        for pol in ('idle', 'wild', 'novice', 'person60', 'person40', 'person25', 'intended'):
            page = b.new_page(viewport={'width': 360, 'height': 640}); page.on('pageerror', lambda e: errors.append(f'{ship} {pol}: {e}')); page.on('console', lambda m: errors.append(f'{ship} {pol}: {m.text}') if m.type == 'error' else None)
            page.goto(f'{base}/games/{game}/index.html?mode=clip&seed={7 + ship}&level={ship}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
            page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
            n, st, t = page.evaluate(JS, [pol]); total += n; print(f'ship {ship} {pol:9s} {st:5s} after {t:6.1f} s, {n} frames drawn'); page.close()
    b.close()
print(f'{total} frames drawn in all; page errors: {len(errors)}', errors[:5])
