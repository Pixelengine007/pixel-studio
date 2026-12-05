# A real-mode run of the thin-ice toy with real pointer events: start tap, light drag (walk), full drag (run and slide), short tap (stamp), frames per second.
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []
G = "(() => { const sc = window.__studio.game.scene.scenes[0], P = sc.p; return { state: sc.state, y: +P.y.toFixed(1), x: +P.x.toFixed(1), v: +Math.hypot(P.vx, P.vy).toFixed(1), run: P.run, stamps: sc.stamps, strikes: sc.strikes, it: sc.it.state, warm: +sc.warm.toFixed(1), why: sc.why }; })()"
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for w, h, touch in [(390, 844, True), (360, 640, True), (1280, 800, False)]:
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/toy-ice/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
        page.evaluate("window.__f = 0; (function k() { window.__f++; requestAnimationFrame(k); })()")
        cx, cy = w // 2, int(h * 0.8)
        (page.touchscreen.tap if touch else page.mouse.click)(cx, cy); page.wait_for_timeout(600)
        print(w, h, 'after start tap', page.evaluate(G))
        page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx, cy - 8, steps=3); page.mouse.move(cx, cy - 16, steps=3); page.wait_for_timeout(1500)
        print('  light push 1.5 s', page.evaluate(G))
        page.mouse.move(cx, cy - 60, steps=4); page.wait_for_timeout(1000)
        print('  full push 1 s  ', page.evaluate(G))
        page.mouse.up(); page.wait_for_timeout(120)
        print('  released 0.12 s', page.evaluate(G))
        page.wait_for_timeout(700)
        f0 = page.evaluate('window.__f'); page.mouse.move(cx + 30, cy); page.mouse.down(); page.wait_for_timeout(60); page.mouse.up(); page.wait_for_timeout(1000)
        print('  after a short tap', page.evaluate(G), 'fps', page.evaluate('window.__f') - f0)
        if touch:      # two fingers: one thumb keeps steering while another finger taps
            c = page.context.new_cdp_session(page); pt = lambda x, y, i: {'x': x, 'y': y, 'id': i}
            page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.stampCd = 0; sc.p.x = 180; sc.p.y = 1700; sc.warm = 40; })()")
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(100, cy, 0)]}); page.wait_for_timeout(50)
            c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [pt(100, cy - 16, 0)]}); page.wait_for_timeout(500)
            a = page.evaluate(G)
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(100, cy - 16, 0), pt(300, cy, 1)]}); page.wait_for_timeout(70)
            # (the test tool can only lift all fingers at once, so both lift here; the second finger was down for 70 ms)
            c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(200)
            bb = page.evaluate(G)
            print('  two fingers: walking', a['v'], 'y', a['y'], 'stamps', a['stamps'], '-> after a tap with a second finger: stamps', bb['stamps'], 'still walking', bb['v'], 'y', bb['y'], '| lifted:', page.evaluate(G)['v'])
        page.close()
    b.close()
print('errors', sorted(set(errors))[:5])
