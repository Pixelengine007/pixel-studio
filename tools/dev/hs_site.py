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
        for w, h in [(390, 844), (360, 640), (1280, 800)]:
            page = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 600, is_mobile=w < 600)
            page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(700)
            s0 = page.evaluate("window.__studio.game.scene.scenes[0].state")
            box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
            (page.touchscreen.tap if w < 600 else page.mouse.click)(box[0] + box[2] / 2, box[1] + box[3] * 0.7); page.wait_for_timeout(1200)
            print(w, h, 'before tap:', s0, '| after:', page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.state, sc.H, window.__studio.seed]; })()"), 'canvas', [round(v) for v in box])
            if w == 390: page.screenshot(path='/home/claude/shots/hs/site_phone.png')
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:4])
