# Black Box bundle: two thumbs at once (CDP touch events), cases tap,quick,long,drag,below,aup (CASES=...); dbg prints Phaser's finger slots. Needs dist/black-box-site (bundle first).
# two thumbs on the bundle, five cases; prints what the rules saw
import sys, http.server, threading, socketserver
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
W, Hh = 390, 844
ST = "() => { const sc = window.__studio.game.scene.scenes[0]; return { state: sc.state, y: Math.round(sc.p.y), calls: sc.calls, th: +sc.p.th.toFixed(2), lit: sc.lights.map((l) => l.call > 0 ? 1 : 0).join('') }; }"
def run(case):
    with sync_playwright() as p:
        b = launch(p); ctx = b.new_context(viewport={'width': W, 'height': Hh}, has_touch=True, is_mobile=True, device_scale_factor=2)
        page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)[:100]))
        page.goto(f'http://127.0.0.1:{port}/index.html'); page.wait_for_timeout(2500)
        cdp = ctx.new_cdp_session(page)
        T = lambda kind, pts: cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
        st = lambda: page.evaluate(ST)
        T('touchStart', [(0, 195, 600)]); page.wait_for_timeout(80); T('touchEnd', []); page.wait_for_timeout(1500)
        T('touchStart', [(0, 120, 700)]); page.wait_for_timeout(50)
        for k in range(1, 8): T('touchMove', [(0, 120, 700 - k * 10)]); page.wait_for_timeout(30)
        page.wait_for_timeout(300); a = st()
        if case == 'dbg':
            PT = "() => { const m = window.__studio.game.input; return { total: m.pointersTotal, n: m.pointers.length, p: m.pointers.map((q) => [q.id, q.isDown, Math.round(q.downTime), Math.round(q.x), Math.round(q.y)]) }; }"
            print('A only', page.evaluate(PT))
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); page.wait_for_timeout(90); print('A+B', page.evaluate(PT))
            T('touchEnd', [(1, 80, 300)]); page.wait_for_timeout(90); print('B up', page.evaluate(PT))
        if case == 'tap':      # B taps a row while A walks
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); page.wait_for_timeout(90); T('touchEnd', [(1, 80, 300)]); page.wait_for_timeout(200)
        elif case == 'quick':  # B down and up within one frame
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); T('touchEnd', [(1, 80, 300)]); page.wait_for_timeout(200)
        elif case == 'long':   # B held 0.6 s: no call
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); page.wait_for_timeout(600); T('touchEnd', [(1, 80, 300)]); page.wait_for_timeout(200)
        elif case == 'drag':   # B slides 40 px: no call
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); page.wait_for_timeout(40)
            for k in range(1, 5): T('touchMove', [(0, 120, 630), (1, 80, 300 + k * 10)]); page.wait_for_timeout(20)
            T('touchEnd', [(1, 80, 340)]); page.wait_for_timeout(200)
        elif case == 'below':  # B taps below the walking thumb
            T('touchStart', [(0, 120, 630), (1, 300, 780)]); page.wait_for_timeout(90); print('  B held below:', st()); T('touchEnd', [(1, 300, 780)]); page.wait_for_timeout(200)
        elif case == 'aup':    # A lifts while B is held, then B lifts late: no call, walking stops
            T('touchStart', [(0, 120, 630), (1, 80, 300)]); page.wait_for_timeout(60); T('touchEnd', [(0, 120, 630)]); page.wait_for_timeout(500)
        b2 = st(); page.wait_for_timeout(300); c = st(); T('touchEnd', [(0, 120, 630), (1, 80, 300)]) if case != 'aup' else T('touchEnd', [(1, 80, 300)]); page.wait_for_timeout(200)
        print(f'{case:6} walking {a["th"]} -> {b2["th"]} -> {c["th"]}  y {a["y"]} -> {b2["y"]} -> {c["y"]}  calls {a["calls"]} -> {c["calls"]}  lit-by-call {c["lit"]}  errors {errs}')
        b.close()
import os
for case in os.environ.get('CASES', 'dbg,tap,quick,long,drag,below,aup').split(','): run(case)
srv.shutdown()
