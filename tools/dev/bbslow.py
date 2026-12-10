# the bundle on a slow connection: what the page shows while the engine loads, and after
import sys, http.server, threading, socketserver, time
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = launch(p); ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); page = ctx.new_page()
    cdp = ctx.new_cdp_session(page); cdp.send('Network.enable'); cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 200 * 1024, 'uploadThroughput': 50 * 1024})
    t0 = time.time(); page.goto(f'http://127.0.0.1:{port}/index.html', wait_until='commit'); page.wait_for_timeout(1500)
    page.screenshot(path='/home/claude/shots/bb/slow_1.png'); vis = page.evaluate("() => { const d = document.getElementById('boot'); return [d.textContent, getComputedStyle(d).display, document.elementFromPoint(195, 380).id || document.elementFromPoint(195, 380).tagName]; }")
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000); t1 = time.time() - t0; page.wait_for_timeout(500)
    page.screenshot(path='/home/claude/shots/bb/slow_2.png'); vis2 = page.evaluate("() => getComputedStyle(document.getElementById('boot')).display")
    print('at 1.5 s:', vis, '| ready after %.1f s at 200 KB/s' % t1, '| loading line then:', vis2); b.close()
srv.shutdown()
