# Fist Fight: a left thumb meant to hold the guard, resting on the glass the way a real thumb does: its touch point wanders
# (a slow drift plus a tremor) and jumps a little each time the other thumb taps (the phone moves in the hand). Real touches
# on the bundle, play mode, real clock. Counts the moments the game read a step instead of a guard.
# usage: python3 tools/dev/fightthumb.py [mm,mm,...] [seconds]   (a phone 390 px wide is taken as 66 mm)
import sys, random, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
MMS = [float(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '0.5,1,2,3').split(',')]; SECS = float(sys.argv[2]) if len(sys.argv) > 2 else 8
PX = 390 / 66.0      # px per mm
d = '/home/claude/pixel-studio/dist/fist-fight-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for mm in MMS:
            rnd = random.Random(int(mm * 1000) + 7); errors = []
            page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            page.on('pageerror', lambda e: errors.append(str(e)[:100]))
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=30000)
            page.touchscreen.tap(195, 700); page.wait_for_timeout(1700)
            # count what the game read on every frame
            rd = {'guard': 0, 'step': 0, 'none': 0}
            cdp = page.context.new_cdp_session(page); x0, y0 = 90.0, 760.0; x, y = x0, y0
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]})
            n = int(SECS * 30); vx = vy = 0.0
            for i in range(n):
                # drift: a slow random walk pulled back toward where the thumb rests; tremor: small and quick
                vx = vx * 0.9 + rnd.gauss(0, mm * PX * 0.12); vy = vy * 0.9 + rnd.gauss(0, mm * PX * 0.12)
                x += vx - (x - x0) * 0.05; y += vy - (y - y0) * 0.05
                tx, ty = x + rnd.gauss(0, mm * PX * 0.15), y + rnd.gauss(0, mm * PX * 0.15)
                if i % 12 == 6:      # the other thumb taps: the phone shifts in the hand, the resting thumb's point jumps a little
                    x += rnd.gauss(0, mm * PX * 0.8)
                    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': tx, 'y': ty, 'id': 1}, {'x': 300, 'y': 760, 'id': 2}]})
                    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [{'x': tx, 'y': ty, 'id': 1}]})
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': tx, 'y': ty, 'id': 1}]})
                page.wait_for_timeout(33)
                if i > 3: c = page.evaluate('() => window.__studio.game.scene.scenes[0].ctl'); rd['step' if c['move'] else 'guard' if c['guard'] else 'none'] += 1
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            r = rd; tot = sum(r.values()) or 1
            print(f"thumb wandering about {mm} mm: frames read as guard {r['guard'] / tot:.1%}, as a step {r['step'] / tot:.1%}, as nothing {r['none'] / tot:.1%} | errors {errors[:2]}")
            page.close()
        b.close()
    httpd.shutdown()
