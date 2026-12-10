# desktop keys with the mouse resting over the cabin: does UP (or W, SPACE) spend a call?
import sys, http.server, threading, socketserver
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
ST = "() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.state, Math.round(sc.p.y), sc.calls]; }"
with sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []; page.on('pageerror', lambda e: errs.append(str(e)[:100]))
    page.goto(f'http://127.0.0.1:{port}/index.html'); page.wait_for_timeout(2500)
    cv = page.evaluate("() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }")
    page.mouse.move(cv[0] + cv[2] * 0.3, cv[1] + cv[3] * 0.5)      # the mouse rests over the cabin
    page.keyboard.press('Enter'); page.wait_for_timeout(1500); out = ['start', page.evaluate(ST)]
    for k in range(3): page.keyboard.down('ArrowUp'); page.wait_for_timeout(300); page.keyboard.up('ArrowUp'); page.wait_for_timeout(200); out += [f'up{k+1}', page.evaluate(ST)]
    page.keyboard.down('Space'); page.wait_for_timeout(100); page.keyboard.up('Space'); page.wait_for_timeout(200); out += ['space held 0.1 s', page.evaluate(ST)]
    print(*out, 'errors', errs); b.close()
srv.shutdown()
