# Undertow (the real game): what a real hand does that a test player does not. Real touches (several fingers) on a phone-size page.
# Usage:  python3 tools/dev/ud_touch.py [site]      `site` tests the bundle in dist/undertow-deep-site/ (bundle first)
# Checks (13): a finger that rests on the glass first does not stop the thumb from playing; a second finger that only taps changes nothing;
# a second thumb that drags takes over without a jump, and the first one's lifting then changes nothing; lifting the playing thumb
# lets go although another finger still rests; a touch the system cancels lets go; leaving the page lets go.
# (The browser's console line about a touchcancel that cannot be cancelled comes from the engine and is left out of the error count.)
import sys, os, time, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

SITE = len(sys.argv) > 1 and sys.argv[1] == 'site'
GAME = os.environ.get('UT_GAME', 'undertow-deep')
fails, errors, n_ok = [], [], 0

def ok(cond, what, extra=''):
    global n_ok
    if cond: n_ok += 1
    else: fails.append(f'{what} {extra}')
    print(f"  {'ok  ' if cond else 'FAIL'} {what} {extra}")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve_site():
    h = functools.partial(Quiet, directory=f'/home/claude/pixel-studio/dist/{GAME}-site')
    httpd = socketserver.TCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}/index.html'

STATE = """() => { const S = window.__studio, s = S.api.sim(), a = s.arm, c = S.game.canvas.getBoundingClientRect(), sc = S.game.scene.scenes[0];
  return { t: s.t, x: a.x, y: a.y, out: a.trail.length, held: a.held.length, over: s.over, state: sc.state, down: S.input.down, thumb: s.thumb.down, box: [c.left, c.top, c.width, c.height], OY: sc.OY, sea: 268 }; }"""

def fresh(p, base):
    b = launch(p)
    page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=3)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(base if SITE else f'{base}/games/{GAME}/index.html?level=1')
    page.wait_for_function('window.__studio && window.__studio.ready && window.__studio.api', timeout=20000)
    page.wait_for_timeout(400)
    cdp = page.context.new_cdp_session(page); st = lambda: page.evaluate(STATE); s0 = st(); k = s0['box'][2] / 360.0
    css = lambda x, y: {'x': s0['box'][0] + x * k, 'y': s0['box'][1] + (y + s0['OY']) * k}
    fingers = {}      # id -> field position; every event names all fingers that are on the glass, as a phone does
    def send(kind):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [dict(css(*v), id=i) for i, v in fingers.items()]})
    def down(i, x, y): fingers[i] = (x, y); send('touchStart'); page.wait_for_timeout(40)
    def move(i, x, y, steps=10, ms=16):
        x0, y0 = fingers[i]
        for n in range(1, steps + 1): fingers[i] = (x0 + (x - x0) * n / steps, y0 + (y - y0) * n / steps); send('touchMove'); page.wait_for_timeout(ms)
    def up(i):
        # the browser's test door lifts one finger of several by an end that names that finger (found by trying: tools log of 26 Dec)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': [dict(css(*fingers[i]), id=i)]}); del fingers[i]; page.wait_for_timeout(40)
    def cancel(): fingers.clear(); cdp.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []}); page.wait_for_timeout(40)
    return b, page, st, down, move, up, cancel

def main():
    # every drag here keeps the tip under water, where it follows the thumb freely (1.3 px for each px) and no harpooner can see it:
    # so what is measured is the page's reading of the fingers, not the hunt
    with serve_repo() as rbase, sync_playwright() as p:
        httpd = None; base = rbase
        if SITE: httpd, base = serve_site()
        print('== a finger rests on the glass first, then the thumb plays' + (' (bundle)' if SITE else ''))
        b, page, st, down, move, up, cancel = fresh(p, base)
        down(1, 6, 600); page.wait_for_timeout(300); a = st()
        down(2, 180, 560); move(2, 180, 640, 12); page.wait_for_timeout(250); s = st()
        ok(s['y'] > a['y'] + 70 and s['thumb'], 'the arm follows the thumb although another finger rests on the glass', f"(tip y {a['y']:.0f} to {s['y']:.0f})")
        up(2); page.wait_for_timeout(700); c = st()
        ok(not c['thumb'] and not c['down'], 'lifting the thumb lets go although the other finger still rests', f"(thumb down {c['thumb']})")
        down(2, 200, 560); move(2, 200, 630, 12); page.wait_for_timeout(250); d = st()
        ok(d['thumb'] and d['y'] > c['y'] + 60, 'and the thumb plays again on its next touch', f"(tip y {c['y']:.0f} to {d['y']:.0f})")
        up(2); up(1); page.wait_for_timeout(300); b.close()

        print('== a second finger only taps while the thumb holds the arm')
        b, page, st, down, move, up, cancel = fresh(p, base)
        down(1, 180, 560); move(1, 180, 640, 12); page.wait_for_timeout(300); a = st()
        down(2, 320, 700); page.wait_for_timeout(60); up(2); page.wait_for_timeout(200); c = st()
        ok(c['thumb'] and abs(c['x'] - a['x']) < 4 and abs(c['y'] - a['y']) < 4, 'a tap of a second finger moves nothing and lets nothing go', f"(tip moved {abs(c['x'] - a['x']):.1f}, {abs(c['y'] - a['y']):.1f}; thumb down {c['thumb']})")
        move(1, 140, 640, 8); page.wait_for_timeout(200); d = st()
        ok(d['thumb'] and 35 < c['x'] - d['x'] < 70, 'the first thumb still plays after it', f"(tip x {c['x']:.0f} to {d['x']:.0f} for 40 px of thumb)")
        up(1); page.wait_for_timeout(300); b.close()

        print('== the other thumb takes over by dragging')
        b, page, st, down, move, up, cancel = fresh(p, base)
        down(1, 120, 560); move(1, 120, 640, 12); page.wait_for_timeout(300); a = st()
        down(2, 300, 620); page.wait_for_timeout(120); c = st()
        ok(abs(c['x'] - a['x']) < 4 and abs(c['y'] - a['y']) < 4, 'a second thumb set down does not make the tip jump', f"(moved {abs(c['x'] - a['x']):.1f}, {abs(c['y'] - a['y']):.1f})")
        move(2, 340, 620, 10); page.wait_for_timeout(200); d = st()
        ok(15 < d['x'] - c['x'] < 56 and abs(d['y'] - c['y']) < 6, 'when it drags, the arm follows it from where it was, with no jump', f"(tip x {c['x']:.0f} to {d['x']:.0f} for 40 px of thumb, y {c['y']:.0f} to {d['y']:.0f})")
        up(1); page.wait_for_timeout(300); e = st()
        ok(e['thumb'] and abs(e['x'] - d['x']) < 4 and abs(e['y'] - d['y']) < 4, 'the first thumb can lift then: nothing changes', f"(thumb down {e['thumb']}, tip moved {abs(e['x'] - d['x']):.1f}, {abs(e['y'] - d['y']):.1f})")
        move(2, 340, 580, 8); page.wait_for_timeout(200); f = st()
        ok(35 < e['y'] - f['y'] < 70, 'and the second thumb plays on', f"(tip y {e['y']:.0f} to {f['y']:.0f} for 40 px of thumb)")
        up(2); page.wait_for_timeout(400); g = st()
        ok(not g['thumb'], 'lifting the thumb that plays lets go', f"(thumb down {g['thumb']})")
        b.close()

        print('== the system takes the touch away (a swipe from the edge, a call), or the page is left')
        b, page, st, down, move, up, cancel = fresh(p, base)
        down(1, 180, 560); move(1, 180, 640, 12); page.wait_for_timeout(200); a = st()
        cancel(); page.wait_for_timeout(400); c = st()
        ok(a['thumb'] and not c['thumb'] and not c['down'], 'a cancelled touch lets go', f"(thumb down {a['thumb']} then {c['thumb']})")
        down(1, 180, 560); move(1, 180, 640, 12); page.wait_for_timeout(200); a = st()
        page.evaluate("() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); }")
        page.wait_for_timeout(300)
        page.evaluate("() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); }")
        page.wait_for_timeout(600); c = st()
        ok(a['thumb'] and not c['thumb'] and not c['down'], 'leaving the page lets go, also when no end of the touch is ever reported (a mouse let go outside the window)', f"(thumb down {a['thumb']} then {c['thumb']}, input down {c['down']})")
        down(3, 200, 560); move(3, 200, 640, 12); page.wait_for_timeout(250); d = st()
        ok(d['thumb'] and d['y'] > c['y'] + 60, 'and play goes on at the next touch', f"(tip y {c['y']:.0f} to {d['y']:.0f})")
        b.close()
        if httpd: httpd.shutdown()
    print(f'passed {n_ok}, failed {len(fails)}: {fails}')
    print('page errors:', [e for e in errors if 'touchcancel' not in e][:4])

main()
