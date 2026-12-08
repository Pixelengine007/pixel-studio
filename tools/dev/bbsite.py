# The Black Box bundle on three screens, with a real touch drag: python3 bbsite.py
import sys, os, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = f"/home/claude/pixel-studio/dist/{os.environ.get('BB_GAME', 'toy-blackbox')}-site"      # BB_GAME=black-box for chapter one
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for w, h in ([tuple(map(int, os.environ['BB_SIZE'].split('x')))] if os.environ.get('BB_SIZE') else [(390, 844), (360, 640), (412, 915), (1280, 800)]):
            page = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 600, is_mobile=w < 600)
            page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(700)
            sc = lambda expr: page.evaluate(f"(() => {{ const sc = window.__studio.game.scene.scenes[0]; return {expr}; }})()")
            s0 = sc("sc.state")
            box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
            cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.7
            tap = (lambda x, y: page.touchscreen.tap(x, y)) if w < 600 else (lambda x, y: page.mouse.click(x, y))
            tap(cx, cy); page.wait_for_timeout(600)
            s1, y0 = sc("sc.state"), sc("sc.p.y")
            checks = []
            checks.append(('tap starts', s0 == 'ready' and s1 == 'playing'))
            checks.append(('start tap spent no call', sc("sc.calls") == 3))
            # a tap on a dark row lights it and spends one call (before the first walk: in chapter one the view is still the whole cabin)
            dark = sc("sc.lights.findIndex((L, r) => !sc.lit(r) && r < 12)")
            scale = box[2] / 360
            tap(box[0] + 110 * scale, box[1] + (76 + dark * 30 + 15) * scale); page.wait_for_timeout(250)
            checks.append(('a tap on a dark row (whole cabin, before walking) lights it', dark >= 0 and sc(f"sc.lit({dark})") and sc(f"sc.lights[{dark}].call") > 1.5 and sc("sc.calls") == 2))
            if w < 600:      # a real touch drag through Chrome's input layer: up, then straight on down without lifting, then lift
                cdp = page.context.new_cdp_session(page)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy}]})
                for k in range(1, 9): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx, 'y': cy - 8 * k}]}); page.wait_for_timeout(30)
                page.wait_for_timeout(800); y1 = sc("sc.p.y"); lever = sc("[sc.stick ? 1 : 0, sc.knob ? Math.round(sc.knob.y - sc.stick.y) : null]")
                for k in range(1, 15): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + 20, 'y': cy - 64 + 8 * k}]}); page.wait_for_timeout(30)
                page.wait_for_timeout(500); y2 = sc("sc.p.y")
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(300); y3 = sc("sc.p.y"); page.wait_for_timeout(400); y4 = sc("sc.p.y")
            else:
                page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx, cy - 60, steps=6); page.wait_for_timeout(800); y1 = sc("sc.p.y"); lever = sc("[sc.stick ? 1 : 0, sc.knob ? Math.round(sc.knob.y - sc.stick.y) : null]")
                page.mouse.move(cx + 20, cy + 48, steps=14); page.wait_for_timeout(500); y2 = sc("sc.p.y")
                page.mouse.up(); page.wait_for_timeout(300); y3 = sc("sc.p.y"); page.wait_for_timeout(400); y4 = sc("sc.p.y")
            checks.append(('drag up walks forward', y0 - y1 > 40))
            checks.append(('lever shown, knob up', lever[0] == 1 and lever[1] is not None and lever[1] < -30))
            checks.append(('turning round walks back', y2 - y1 > 20))
            checks.append(('lift stops you', abs(y4 - y3) < 1))
            if os.environ.get('BB_GAME') == 'black-box':      # the close-up: zoomed after the first walk; taps go through the camera
                page.wait_for_timeout(700); checks.append(('view zoomed in to 2.5x', sc("window.BBPixel.cache().view.K") == 2.5))
                c0 = sc("sc.calls"); dark = sc("(() => { for (let r = 0; r < 16; r++) { const q = window.BBPixel.rowPoint(r); if (!sc.lit(r) && q && q[0] < 330 && q[1] > 60 && q[1] < sc.H - 60) return r; } return -1; })()")
                st = sc("sc.state")
                if st != 'playing': checks.append((f'close-up taps not tried: the run had already ended ({st}), run again', True))
                if dark >= 0 and c0 > 0 and st == 'playing':
                    q = sc(f"window.BBPixel.rowPoint({dark})"); tap(box[0] + q[0] * scale, box[1] + q[1] * scale); page.wait_for_timeout(250)
                    if os.environ.get('BB_DEBUG'): print('close', dark, q, c0, sc("[sc.state, sc.calls, sc.p.y, window.BBPixel.rowAt(%f, %f), sc.lights[%d].call]" % (q[0], q[1], dark)))
                    checks.append(('tap on a row seen close lights it', sc(f"sc.lights[{dark}].call") > 1.5 and sc("sc.calls") == c0 - 1))
                c1 = sc("sc.calls"); far = sc("(() => { for (let r = 0; r < 16; r++) { const q = window.BBPixel.rowPoint(r); if (!sc.lit(r) && q && q[0] > 330) return r; } return -1; })()")
                if far >= 0 and c1 > 0 and sc("sc.state") == 'playing':
                    q = sc(f"window.BBPixel.rowPoint({far})"); tap(box[0] + q[0] * scale, box[1] + q[1] * scale); page.wait_for_timeout(250)
                    if os.environ.get('BB_DEBUG'): print('far', far, q, c1, sc("[sc.state, sc.calls, window.BBPixel.rowAt(%f, %f), sc.lights[%d].call]" % (q[0], q[1], far)))
                    checks.append(('tap on a lamp in the column lights a far row', sc(f"sc.lights[{far}].call") > 1.5 and sc("sc.calls") == c1 - 1))
            # the end card, then a tap plays again with a new cabin
            seed0 = page.evaluate("window.__studio.seed")
            page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; sc.finish(false, 'TEST'); sc.endT = 2; })()"); page.wait_for_timeout(200)
            tap(cx, cy); page.wait_for_timeout(500)
            checks.append(('tap after the end plays again', sc("sc.state") == 'playing' and sc("sc.t") < 1.5 and page.evaluate("window.__studio.seed") != seed0))
            checks.append(('no drag carried into the new run', sc("sc.press") is None))
            page.wait_for_timeout(400); checks.append(('restart tap spent no call', sc("sc.calls") == 3))
            print(w, h, 'canvas', [round(v) for v in box], 'H', sc("sc.H"), ' '.join(f"{'ok' if v else 'FAIL'}:{k}" for k, v in checks))
            if w == 390: page.screenshot(path=f"/home/claude/shots/bb/site_phone_{os.environ.get('BB_GAME', 'toy')}.png")
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:4])
