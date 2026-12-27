"""Top Heavy (grey toy): the published bundle (dist/toy-top-heavy-site) on three screens: it loads, a drag walks, no page errors.
Usage: python3 tools/dev/th_site.py   -> pictures /home/claude/shots/th/site_<w>.png
"""
import functools
import http.server
import socketserver
import sys
import threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch  # noqa: E402

import os
d = '/home/claude/pixel-studio/dist/' + os.environ.get('GAME', 'toy-top-heavy') + '-site'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


errors, fails = [], []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for w, h in [(390, 844), (360, 640), (1280, 800)]:
            touch = w < 600
            page = b.new_page(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
            page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html?intro=0')
            page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(500)
            boot = page.evaluate("getComputedStyle(document.getElementById('boot')).display")
            box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
            x0 = page.evaluate("window.__studio.game.scene.scenes[0].sim.p.x")
            cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.85
            if touch:
                cdp = page.context.new_cdp_session(page)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy}]})
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + 30, 'y': cy}]})
                page.wait_for_timeout(900)
                page.screenshot(path=f'/home/claude/shots/th/site_{w}.png')
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else:
                page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 30, cy, steps=4); page.wait_for_timeout(900)
                page.screenshot(path=f'/home/claude/shots/th/site_{w}.png'); page.mouse.up()
            x1 = page.evaluate("window.__studio.game.scene.scenes[0].sim.p.x")
            H = page.evaluate("window.__studio.game.scene.scenes[0].H")
            ok = x1 > x0 + 20 and boot == 'none'
            print(('PASS' if ok else 'FAIL'), w, h, f'loading line hidden: {boot == "none"}, field height {H}, walked {x0:.0f} -> {x1:.0f}, canvas {box[2]:.0f}x{box[3]:.0f}')
            if not ok: fails.append(w)
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:4])
print('ALL PASS' if not fails and not errors else 'SOMETHING FAILED')
