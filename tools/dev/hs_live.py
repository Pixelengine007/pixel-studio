# Real taps on the Hearsay bundle: select a villager, send them to a house, through the browser's own pointer path.
import sys, os, functools, http.server, socketserver, threading
GAME = os.environ.get('HS_GAME', 'toy-hearsay')
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = f'/home/claude/pixel-studio/dist/{GAME}-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for w, h in [(390, 844), (360, 640), (1280, 800), (412, 915)]:
            page = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 600, is_mobile=w < 600)
            page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(500)
            box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
            tap = page.touchscreen.tap if w < 600 else page.mouse.click
            sx = box[2] / 360.0  # css px per logical unit (width is always 360 logical)
            def css(x, y): return (box[0] + x * sx, box[1] + y * sx)
            tap(*css(180, 400)); page.wait_for_timeout(400)
            st = page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return {state: sc.state, H: sc.H, v: sc.v.map(p => [p.name, p.x, p.y, p.house]), houses: sc.houses.map(h => [h.id, h.x, h.y, h.occ.length])}; })()")
            # an occupied house and an empty one
            empty = next(hh for hh in st['houses'] if hh[3] == 0)
            vill = st['v'][0]
            tap(*css(vill[1], vill[2])); page.wait_for_timeout(250)
            sel = page.evaluate("window.__studio.game.scene.scenes[0].sel")
            tap(*css(empty[1], empty[2])); page.wait_for_timeout(250)
            r = page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; const p = sc.v[0]; return [p.state, p.target, sc.sel, sc.log.slice(-1)]; })()")
            # a tap beside the hearsay panel, where nothing is: should not throw
            tap(*css(180, min(st['H'] - 10, 620))); page.wait_for_timeout(200)
            print(w, h, 'state', st['state'], 'H', st['H'], 'scale', round(sx, 3), '| tapped', vill[0], '-> sel', sel, '| sent to', empty[0], '->', r)
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:4])
