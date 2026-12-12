# Black Box bundle: walking freely with real touch and with keys: a sideways drag takes you into the gap beside you and back across;
# the arrow keys left and right do the same. Needs dist/black-box-site (bundle first).
import sys, http.server, threading, socketserver
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
ST = "() => { const sc = window.__studio.game.scene.scenes[0]; return { state: sc.state, x: +sc.p.x.toFixed(1), y: +sc.p.y.toFixed(1), calls: sc.calls }; }"
ok = []
with sync_playwright() as p:
    b = launch(p)
    for W, H in [(390, 844), (360, 640)]:
        ctx = b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True, device_scale_factor=2); page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)[:100]))
        page.goto(f'http://127.0.0.1:{port}/index.html'); page.wait_for_timeout(2500)
        cdp = ctx.new_cdp_session(page); T = lambda kind, pts: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
        T('touchStart', [(0, W / 2, H * 0.7)]); page.wait_for_timeout(80); T('touchEnd', []); page.wait_for_timeout(1500)
        s0 = page.evaluate(ST)
        T('touchStart', [(0, W / 2, H * 0.7)]); page.wait_for_timeout(40)
        for k in range(1, 9): T('touchMove', [(0, W / 2 - k * 7, H * 0.7)]); page.wait_for_timeout(25)
        page.wait_for_timeout(900); s1 = page.evaluate(ST)
        for k in range(1, 17): T('touchMove', [(0, W / 2 - 56 + k * 7, H * 0.7)]); page.wait_for_timeout(25)
        page.wait_for_timeout(1400); s2 = page.evaluate(ST); T('touchEnd', [(0, W / 2 + 56, H * 0.7)]); page.wait_for_timeout(200); s3 = page.evaluate(ST)
        r = [s1['x'] < 160, s2['x'] > 200, s3['calls'] == s0['calls'], not errs]
        print(f'{W}x{H} touch: start x {s0["x"]}, drag left -> x {s1["x"]} y {s1["y"]}, drag right -> x {s2["x"]} y {s2["y"]}, calls {s0["calls"]}->{s3["calls"]}, errors {errs} ->', 'ok' if all(r) else 'FAIL'); ok.append(all(r)); ctx.close()
    page = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []; page.on('pageerror', lambda e: errs.append(str(e)[:100]))
    page.goto(f'http://127.0.0.1:{port}/index.html'); page.wait_for_timeout(2500)
    page.keyboard.down('Enter'); page.wait_for_timeout(120); page.keyboard.up('Enter'); page.wait_for_timeout(1500); k0 = page.evaluate(ST)
    page.keyboard.down('ArrowLeft'); page.wait_for_timeout(900); page.keyboard.up('ArrowLeft'); k1 = page.evaluate(ST)
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(1500); page.keyboard.up('ArrowRight'); k2 = page.evaluate(ST)
    page.keyboard.down('ArrowUp'); page.keyboard.down('ArrowRight'); page.wait_for_timeout(500); page.keyboard.up('ArrowUp'); page.keyboard.up('ArrowRight'); k3 = page.evaluate(ST)
    r = [k1['x'] < 160, k2['x'] > 200, k3['calls'] == k0['calls'], not errs]
    print(f'keys: start x {k0["x"]} ({k0["state"]}), left -> {k1["x"]}, right -> {k2["x"]}, up+right -> {k3["x"]},{k3["y"]}, calls {k0["calls"]}->{k3["calls"]}, errors {errs} ->', 'ok' if all(r) else 'FAIL'); ok.append(all(r))
    b.close()
srv.shutdown(); print('all ok' if all(ok) else 'PROBLEMS')
