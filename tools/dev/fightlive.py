# The fist fight in real play mode with real touches, mouse and keys, on three screens. The other man is held still so only the buttons are tested.
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []; fails = []
G = "(() => { const sc = window.__studio.game.scene.scenes[0], P = sc.p, E = sc.e; return { state: sc.state, st: P.st, kind: P.kind, block: P.block, est: E.st, ehp: E.hp, hp: P.hp, bounced: sc.bounced, level: sc.level, wait: sc.wait, H: sc.H, pos: +P.pos.toFixed(1), epos: +E.pos.toFixed(1), air: sc.air, move: sc.ctl.move }; })()"
STILL = "(() => { const sc = window.__studio.game.scene.scenes[0]; sc.wait = 0; sc.e.gap = 999; sc.e.counter = 0; sc.set(sc.e, 'guard'); sc.set(sc.p, 'guard'); sc.buf = 0; sc.p.pos = -42; sc.e.pos = 42; sc.p.vel = sc.e.vel = 0; })()"
OPEN = "(() => { const sc = window.__studio.game.scene.scenes[0]; sc.e.gap = 999; sc.set(sc.e, 'stun', 30); })()"
def check(name, ok, got):
    print(('  ok   ' if ok else '  FAIL ') + name + ': ' + str(got))
    if not ok: fails.append(name)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for w, h, touch in [(390, 844, True), (360, 640, True), (1280, 800, False)]:
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/fist-fight/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
        page.evaluate("window.__f = 0; (function k() { window.__f++; requestAnimationFrame(k); })()")
        box = page.evaluate("(() => { const r = window.__studio.game.canvas.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
        L = (box[0] + box[2] * 0.2, box[1] + box[3] * 0.9); R = (box[0] + box[2] * 0.8, box[1] + box[3] * 0.9); print(w, h, 'touch' if touch else 'mouse and keys', 'canvas', [round(v) for v in box])
        g = page.evaluate(G); check('it waits on the start screen', g['state'] == 'ready', g['state'])
        (page.touchscreen.tap if touch else page.mouse.click)(*R); page.wait_for_timeout(300)
        g = page.evaluate(G); check('the start tap starts and throws no punch', g['state'] == 'playing' and g['st'] == 'guard' and g['wait'] > 0, [g['state'], g['st'], round(g['wait'], 2)])
        f0 = page.evaluate('window.__f'); page.wait_for_timeout(1000); print('  frames in one second:', page.evaluate('window.__f') - f0)
        page.evaluate(STILL); page.wait_for_timeout(80)
        page.mouse.move(*L); page.mouse.down(); page.wait_for_timeout(200)
        g = page.evaluate(G); check('holding the left side raises the guard', g['block'] and g['st'] == 'guard', [g['block'], g['st']])
        # slide the same thumb: step back, then step in; he follows
        sx = box[2] / 360.0
        page.mouse.move(L[0] - 30 * sx, L[1], steps=4); page.wait_for_timeout(500)
        g = page.evaluate(G); check('sliding the thumb left steps back, guard down', g['pos'] < -60 and not g['block'] and g['move'] == -1, [g['pos'], g['block'], g['move']])
        check('he follows you', g['epos'] < 40, g['epos'])
        page.mouse.move(L[0] + 30 * sx, L[1], steps=6); page.wait_for_timeout(700)
        g2 = page.evaluate(G); check('sliding it right steps in, never closer than 70', g2['pos'] > g['pos'] + 15 and g2['epos'] - g2['pos'] >= 69.9, [g2['pos'], g2['epos']])
        page.mouse.move(L[0] + 4 * sx, L[1], steps=3); page.wait_for_timeout(700)
        g = page.evaluate(G); check('back near where it came down: guard again', g['block'] and g['move'] == 0, [g['block'], g['move']])
        page.mouse.up(); page.wait_for_timeout(120)
        g = page.evaluate(G); check('letting go drops it', not g['block'], g['block'])
        page.evaluate(STILL); page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.p.pos = -70; sc.set(sc.e, 'stun', 30); })()")
        page.mouse.move(*R); page.mouse.down(); page.wait_for_timeout(40); page.mouse.up(); page.wait_for_timeout(200)
        g = page.evaluate(G); check('a punch from too far away hits air', g['air'] == 1 and g['ehp'] == 100, [g['air'], g['ehp']])
        page.wait_for_timeout(300); page.evaluate(STILL); page.wait_for_timeout(60)
        page.evaluate(OPEN); page.wait_for_timeout(60)
        page.mouse.move(*R); page.mouse.down(); page.wait_for_timeout(40); page.mouse.up(); page.wait_for_timeout(60)
        g = page.evaluate(G); check('a tap on the right throws a jab', g['st'] == 'punch' and g['kind'] == 'jab', [g['st'], g['kind']])
        page.wait_for_timeout(130); g = page.evaluate(G); check('it lands on an open man', g['ehp'] == 98, g['ehp'])
        for i in range(2): page.mouse.down(); page.wait_for_timeout(30); page.mouse.up(); page.wait_for_timeout(190)
        page.wait_for_timeout(150); g = page.evaluate(G); check('three taps: jab, cross, hook', g['ehp'] == 89 and g['est'] == 'reel', [g['ehp'], g['est']])
        page.wait_for_timeout(900); page.evaluate(STILL); page.wait_for_timeout(60)
        page.mouse.down(); page.wait_for_timeout(30); page.mouse.up(); page.wait_for_timeout(160)
        g = page.evaluate(G); check('a punch on his guard bounces off', g['st'] == 'recoil' and g['bounced'] >= 1, [g['st'], g['bounced']])
        page.wait_for_timeout(700); page.evaluate(STILL); page.wait_for_timeout(60)
        if touch:      # two thumbs: the left one holds the guard while the right one taps
            c = page.context.new_cdp_session(page); pt = lambda xy, i: {'x': xy[0], 'y': xy[1], 'id': i}
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(L, 0)]}); page.wait_for_timeout(200)
            a = page.evaluate(G); page.evaluate(OPEN)
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [pt(L, 0), pt(R, 1)]}); page.wait_for_timeout(60)
            m = page.evaluate(G)
            page.wait_for_timeout(420)      # (the test tool can only lift all fingers at once, so the right thumb stays down: a held right thumb must not punch again)
            g = page.evaluate(G); check('left thumb guards, right thumb punches, the guard comes back up', a['block'] and m['st'] == 'punch' and g['block'] and g['st'] == 'guard', [a['block'], m['st'], g['block'], g['st']])
            c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(150)
            g = page.evaluate(G); check('both thumbs off: guard down', not g['block'], g['block'])
        else:
            page.evaluate(STILL); page.keyboard.down('ArrowDown'); page.wait_for_timeout(150); a = page.evaluate(G); page.evaluate(OPEN); page.keyboard.press('Space'); page.wait_for_timeout(60); m = page.evaluate(G); page.keyboard.up('ArrowDown'); page.wait_for_timeout(100)
            check('keys: down guards, space punches', a['block'] and m['st'] == 'punch', [a['block'], m['st']])
            page.wait_for_timeout(400); page.evaluate(STILL); page.keyboard.down('ArrowLeft'); page.wait_for_timeout(400); a = page.evaluate(G); page.keyboard.up('ArrowLeft'); page.keyboard.down('d'); page.wait_for_timeout(300); m = page.evaluate(G); page.keyboard.up('d')
            check('keys: left arrow steps back, D steps in', a['pos'] < -55 and m['pos'] > a['pos'] + 8, [a['pos'], m['pos']])
            page.evaluate(STILL); page.keyboard.down('s'); page.wait_for_timeout(150); a = page.evaluate(G); page.keyboard.up('s'); check('keys: S guards', a['block'], a['block'])
        # the end: a knockout, then the next fight
        page.wait_for_timeout(500); page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.set(sc.e, 'stun', 30); sc.e.hp = 1; })()")
        page.mouse.move(*R); page.mouse.down(); page.wait_for_timeout(30); page.mouse.up(); page.wait_for_timeout(600)
        g = page.evaluate(G); check('the last punch knocks him out', g['state'] == 'won' and g['est'] == 'ko', [g['state'], g['est']])
        page.mouse.down(); page.wait_for_timeout(30); page.mouse.up(); page.wait_for_timeout(300)
        g = page.evaluate(G); check('a tap during the fall does not skip the ending', g['state'] == 'won', g['state'])
        page.wait_for_timeout(2600); page.screenshot(path=f'/home/claude/shots/fight/live_{w}_won.png')
        (page.touchscreen.tap if touch else page.mouse.click)(*R); page.wait_for_timeout(500)
        g = page.evaluate(G); check('a tap after it starts fight 2', g['state'] == 'playing' and g['level'] == 2 and g['hp'] == 100, [g['state'], g['level'], g['hp']])
        page.wait_for_timeout(1300); page.screenshot(path=f'/home/claude/shots/fight/live_{w}_play.png')
        page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.p.hp = 1; sc.e.gap = 0; })()"); page.wait_for_timeout(5000)
        g = page.evaluate(G); check('left alone you are knocked out', g['state'] == 'lost', g['state'])
        (page.touchscreen.tap if touch else page.mouse.click)(*R); page.wait_for_timeout(500)
        g = page.evaluate(G); check('a tap tries the same fight again', g['state'] == 'playing' and g['level'] == 2, [g['state'], g['level']])
        page.close()
    b.close()
print('failed:', fails); print('errors', sorted(set(errors))[:4])
