# the bundle on a phone held sideways: start screen and play
import sys, http.server, threading, socketserver
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = launch(p)
    for W, H in [(844, 390), (915, 412)]:
        ctx = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=2); page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)[:100]))
        page.goto(f'http://127.0.0.1:{port}/index.html'); page.wait_for_timeout(2500)
        cv = page.evaluate("() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }")
        page.screenshot(path=f'/home/claude/shots/bb/land_{W}_ready.png'); page.touchscreen.tap(W / 2, H * 0.8); page.wait_for_timeout(2500); page.screenshot(path=f'/home/claude/shots/bb/land_{W}_play.png')
        print(W, H, 'canvas', cv, 'CSS px per game px %.2f' % (cv[2] / 360), 'errors', errs); ctx.close()
    b.close()
srv.shutdown()
