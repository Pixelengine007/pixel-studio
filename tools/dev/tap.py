import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/night-train/index.html?seed=5'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
    page.touchscreen.tap(195, 700); page.wait_for_timeout(900)
    # find a seated passenger on screen and tap its chest
    pos = page.evaluate("""() => { const sc = window.__studio.game.scene.scenes[0], C = window.NTPixel.cache(), k = document.querySelector('canvas').getBoundingClientRect().width / 360; const out = []; sc.pass.forEach((q) => { const sx = (q.seat.x - 30) * 2.5 - C.camX, sy = (q.seat.y - 12 - 56) * 2.5 - C.camY + C.D1 - 30; if (sx > 20 && sx < 340 && sy > C.D1 + 20 && sy < sc.H - 20) out.push([q.id, sx * k, sy * k, q.wrong]); }); return out; }""")
    print('on screen', [(a, round(x), round(y), w) for a, x, y, w in pos][:4])
    qid, x, y, w = pos[0]
    tap = lambda: (page.mouse.move(x, y), page.mouse.down(), page.wait_for_timeout(90), page.mouse.up(), page.wait_for_timeout(250))
    tap()
    m1 = page.evaluate("(id) => window.__studio.game.scene.scenes[0].pass.find((q) => q.id === id).mark", qid)
    page.screenshot(path='/home/claude/shots/nt/tap.png')
    tap()
    m2 = page.evaluate("(id) => window.__studio.game.scene.scenes[0].pass.find((q) => q.id === id).mark", qid)
    st = page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.state, Math.round(sc.p.x), Math.round(sc.p.y)]; })()")
    print('marked after first tap:', m1, '| after second tap:', m2, '| hero did not move:', st, '| errors', errors[:3])
    b.close()
