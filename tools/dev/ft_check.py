"""Floor Thirteen toy: open the real play mode on phone sizes, tap to start, drive with real drags, screenshot moments.
Usage: python3 tools/dev/ft_check.py [W H]   -> /home/claude/shots/ft/
"""
import sys, time
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
OUT = '/home/claude/shots/ft'
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/toy-thirteen/index.html')
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(600)
    page.screenshot(path=f'{OUT}/{W}_ready.png')
    box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
    cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.75
    page.touchscreen.tap(cx, cy); page.wait_for_timeout(3200)      # started; first bell has rung
    page.screenshot(path=f'{OUT}/{W}_bell.png')
    sc = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; return { st: s.state, y: Math.round(s.car.y), v: Math.round(s.car.v), lv: s.level(), wait: s.waiting().map(g => g.floor), served: s.served, it: s.it.floor }; })()")
    print('after start', sc())
    # a real drag upwards, held, then released: the car should climb and brake
    cdp = page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy}]})
    for k in range(1, 9):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx, 'y': cy - 8 * k}]}); page.wait_for_timeout(30)
    page.wait_for_timeout(900)
    page.screenshot(path=f'{OUT}/{W}_drive.png'); print('driving', sc())
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    page.wait_for_timeout(1200); print('braked', sc())
    page.screenshot(path=f'{OUT}/{W}_stopped.png')
    page.touchscreen.tap(cx, cy); page.wait_for_timeout(500); print('tapped', sc())
    page.screenshot(path=f'{OUT}/{W}_tap.png')
    # staged: the other caller rings, then the car waits at its gate until it opens; then the end panel
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.served = 1; s.it.active = true; s.it.moveT = 0; })()"); page.wait_for_timeout(400)
    print('it rings', sc()); page.screenshot(path=f'{OUT}/{W}_it.png')
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.car.y = 580 - s.it.floor * 40; s.car.v = 0; })()"); page.wait_for_timeout(1500)
    print('at its gate', sc()); page.screenshot(path=f'{OUT}/{W}_gate.png')
    page.wait_for_timeout(1500); print('end', sc()); page.screenshot(path=f'{OUT}/{W}_lost.png')
    b.close()
print('errors', errors[:4])
