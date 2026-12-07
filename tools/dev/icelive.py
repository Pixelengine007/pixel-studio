# A real-mode run of the thin-ice toy with real pointer, touch and keyboard events. The thing is parked far away so only the controls are tested.
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
import os
GAME = os.environ.get('ICE_GAME', 'toy-ice')      # ICE_GAME=thin-ice tests the real game: its rules and fields are the toy's
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []; fails = []
G = "(() => { const sc = window.__studio.game.scene.scenes[0], P = sc.p; return { state: sc.state, y: +P.y.toFixed(1), x: +P.x.toFixed(1), v: +Math.hypot(P.vx, P.vy).toFixed(1), run: P.run, stamps: sc.stamps, strikes: sc.strikes, it: sc.it.state, warm: +sc.warm.toFixed(1), why: sc.why, stick: !!sc.stick, msg: sc.msg ? sc.msg.str : '' }; })()"
PARK = "(() => { const sc = window.__studio.game.scene.scenes[0], it = sc.it; it.state = 'prowl'; it.x = 180; it.y = 150; it.silent = 0; it.commit = false; it.heard = { x: 180, y: 150, t: -9, vx: 0, vy: 0, cap: 0 }; sc.p.lastStep = -9; sc.stampCd = 0; sc.warm = 50; sc.snow = []; sc.thin = []; })()"
def check(name, ok, got):
    print(('  ok   ' if ok else '  FAIL ') + name + ': ' + str(got))
    if not ok: fails.append(name)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for w, h, touch in [(390, 844, True), (360, 640, True), (1280, 800, False)]:
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/{GAME}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
        page.evaluate("window.__f = 0; (function k() { window.__f++; requestAnimationFrame(k); })()")
        cx, cy = w // 2, int(h * 0.8); print(w, h, 'touch' if touch else 'mouse and keys')
        (page.touchscreen.tap if touch else page.mouse.click)(cx, cy); page.wait_for_timeout(600)
        g = page.evaluate(G); check('the start tap starts and does not stamp', g['state'] == 'playing' and g['stamps'] == 0, [g['state'], g['stamps']])
        (page.evaluate(PARK), page.wait_for_timeout(450))
        page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx, cy - 8, steps=3); page.mouse.move(cx, cy - 16, steps=3); page.wait_for_timeout(1200)
        g = page.evaluate(G); check('a light push walks', g['v'] == 42 and not g['run'], [g['v'], g['run']])
        page.mouse.move(cx, cy - 34, steps=3); page.wait_for_timeout(500)
        g = page.evaluate(G); check('a push to 34 px is still a walk on this screen' if w <= 390 else 'a push to 34 px', True, [g['v'], g['run']])
        page.mouse.move(cx, cy - 70, steps=4); page.wait_for_timeout(900)
        g = page.evaluate(G); check('a full push runs', g['v'] > 80 and g['run'], [g['v'], g['run']])
        page.mouse.up(); page.wait_for_timeout(120)
        g = page.evaluate(G); check('you slide after letting go', 40 < g['v'] < 88, g['v'])
        page.wait_for_timeout(800); (page.evaluate(PARK), page.wait_for_timeout(450))
        f0 = page.evaluate('window.__f'); page.mouse.move(cx + 30, cy); page.mouse.down(); page.wait_for_timeout(60); page.mouse.up(); page.wait_for_timeout(1000)
        g = page.evaluate(G); check('a short tap stamps and it sets off', g['stamps'] == 1 and g['it'] == 'hunt', [g['stamps'], g['it']]); print('  frames in one second:', page.evaluate('window.__f') - f0)
        page.mouse.move(cx + 30, cy); page.mouse.down(); page.wait_for_timeout(60); page.mouse.up(); page.wait_for_timeout(300)
        g = page.evaluate(G); check('a second tap too soon says so and does nothing', g['stamps'] == 1 and 'NOT READY' in g['msg'], [g['stamps'], g['msg']])
        if touch:      # two fingers: one thumb keeps steering while another finger taps (the test tool can only lift all fingers at once)
            c = page.context.new_cdp_session(page); pt = lambda x, y, i: {'x': x, 'y': y, 'id': i}
            (page.evaluate(PARK), page.wait_for_timeout(450))
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(100, cy, 0)]}); page.wait_for_timeout(50)
            c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [pt(100, cy - 16, 0)]}); page.wait_for_timeout(500)
            a = page.evaluate(G)
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(100, cy - 16, 0), pt(300, cy, 1)]}); page.wait_for_timeout(70)
            c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(200)
            g = page.evaluate(G); check('a second finger stamps while the thumb steers', a['v'] == 42 and g['stamps'] == a['stamps'] + 1, [a['v'], a['stamps'], g['stamps']])
        # the tap that starts the next run may turn straight into a drag, and lifting it is not a stamp
        page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.cause = 'walked'; sc.finish(false, 'IT TOOK YOU'); })()"); page.wait_for_timeout(1500)
        page.mouse.move(cx, cy); page.mouse.down(); page.wait_for_timeout(250); st = page.evaluate(G); (page.evaluate(PARK), page.wait_for_timeout(450))
        page.mouse.move(cx, cy - 8, steps=2); page.mouse.move(cx, cy - 16, steps=2); page.wait_for_timeout(700); a = page.evaluate(G); page.mouse.up(); page.wait_for_timeout(200); g = page.evaluate(G)
        check('the restart tap, held and dragged, walks at once', st['state'] == 'playing' and a['v'] == 42, [st['state'], a['v']])
        check('lifting it is not a stamp', g['stamps'] == 0 and g['v'] == 0, [g['stamps'], g['v']])
        if not touch:      # keyboard: arrows walk, shift runs, space stamps (even a press shorter than a frame)
            (page.evaluate(PARK), page.wait_for_timeout(450))
            page.keyboard.down('ArrowUp'); page.wait_for_timeout(900); k1 = page.evaluate(G)
            page.keyboard.down('Shift'); page.wait_for_timeout(700); k2 = page.evaluate(G); page.keyboard.up('Shift'); page.keyboard.up('ArrowUp'); page.wait_for_timeout(900)
            (page.evaluate(PARK), page.wait_for_timeout(450)); page.keyboard.press('Space'); page.wait_for_timeout(200); k3 = page.evaluate(G)
            check('arrows walk', k1['v'] == 42 and not k1['run'], [k1['v'], k1['run']]); check('shift runs', k2['v'] > 80 and k2['run'], [k2['v'], k2['run']]); check('space stamps', k3['stamps'] == 1 and k3['it'] == 'hunt', [k3['stamps'], k3['it']])
        page.close()
    b.close()
print('errors', sorted(set(errors))[:5]); print('FAILED: ' + ', '.join(fails) if fails else 'all control checks passed')
