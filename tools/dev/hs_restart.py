# Hearsay: play to the end, tap PLAY AGAIN, and check the second game draws (real taps on the bundle, play mode, real clock)
import sys, os, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pixel-studio/dist/hearsay-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for won in [False, True]:
            page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            page.on('pageerror', lambda e: errors.append(str(e)[:120]))
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=30000); page.wait_for_timeout(400)
            page.touchscreen.tap(195, 700); page.wait_for_timeout(1500)
            page.evaluate(f"() => {{ const sc = window.__studio.game.scene.scenes[0]; sc.night = {7 if won else 3}; sc.finish({'true' if won else 'false'}); }}")
            page.wait_for_timeout(1800)
            n0 = len(errors); page.touchscreen.tap(195, 700); page.wait_for_timeout(1500)
            st = page.evaluate("() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.state, sc.night, sc.phase, Math.round(sc.t * 10) / 10]; }")
            a = page.evaluate("() => { const c = document.querySelector('canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((s, v, i) => (i % 97 ? s : s + v), 0); }")
            page.wait_for_timeout(600)
            b2 = page.evaluate("() => { const c = document.querySelector('canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((s, v, i) => (i % 97 ? s : s + v), 0); }")
            print(('won' if won else 'lost'), '-> play again: state', st, '| picture still moving:', a != b2, '| page errors after the tap:', len(errors) - n0)
            page.close()
        b.close()
    httpd.shutdown()
print('first errors:', errors[:2])
