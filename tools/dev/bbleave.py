# Black Box (from hs_leave.py): leave the app mid-run, in the close-up, and come back. Checks the clock (the run and the smoke must wait while you are away),
# the picture (it must move again), and the sound (a phone stops it when you switch apps; the next touch must wake it).
# Real taps on the bundle, play mode, real clock. usage: hs_leave.py [site folder]
import sys, time, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
# remember every sound context the page makes, so the test can stop one the way a phone does
INIT = """(() => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; window.__acs = [];
  const Wrap = function (...a) { const c = new A(...a); window.__acs.push(c); return c; }; Wrap.prototype = A.prototype;
  window.AudioContext = Wrap; window.webkitAudioContext = Wrap; })();"""
S = "() => { const sc = window.__studio.game.scene.scenes[0]; return { state: sc.state, phase: window.BBPixel.cache().view.K, night: Math.round(sc.smokeY), left: -sc.t }; }"
PIC = "() => { const c = document.querySelector('canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((s, v, i) => (i % 97 ? s : s + v), 0); }"
def vis(hidden):
    return ("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => %s }); "
            "Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => '%s' }); "
            "document.dispatchEvent(new Event('visibilitychange')); }") % ('true' if hidden else 'false', 'hidden' if hidden else 'visible')
errors, bad = [], []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)[:120]))
        page.add_init_script(INIT)
        page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=30000); page.wait_for_timeout(400)
        page.touchscreen.tap(195, 700); page.wait_for_timeout(500)
        cdp = page.context.new_cdp_session(page); cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': 600}]})
        for k in range(1, 5): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': 600 - 6 * k}]})
        page.wait_for_timeout(250); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(900)
        a = page.evaluate(S)
        # a phone that hides the page stops its animation frames (the page's clock) and sends 'hidden'; on return it sends
        # 'visible' and the frames run again with a timestamp far ahead. This does the same: hold every frame, then let them go.
        page.evaluate("""() => { const raf0 = window.requestAnimationFrame.bind(window), q = [];
          window.__hold = (on) => { window.__held = on; if (!on) q.splice(0).forEach((cb) => raf0(cb)); };
          window.requestAnimationFrame = (cb) => { if (window.__held) { q.push(cb); return 0; } return raf0(cb); }; }""")
        for secs in (3, 20):
            a = page.evaluate(S)
            page.evaluate(vis(True)); page.evaluate("() => window.__hold(true)"); time.sleep(secs); h = page.evaluate(S)
            page.evaluate("() => window.__hold(false)"); page.evaluate(vis(False)); page.wait_for_timeout(150); r1 = page.evaluate(S)
            page.wait_for_timeout(850); r = page.evaluate(S)
            away, first, back = a['left'] - h['left'], h['left'] - r1['left'], h['left'] - r['left']
            print(f"away {secs} s: the run's clock moved {away:.2f} s while away, {first:.2f} s in the first 0.15 s back, {back:.2f} s in the first second back | view {a['phase']}x, smoke at {a['night']} -> {r['phase']}x, smoke at {r['night']}, {r['state']}")
            if away > 0.1 or first > 0.3 or not (0.6 < back < 1.2) or r['state'] != 'playing': bad.append(f'clock after {secs} s away')
        p1 = page.evaluate(PIC); page.wait_for_timeout(500); p2 = page.evaluate(PIC)
        print('picture moving after coming back:', p1 != p2)
        if p1 == p2: bad.append('picture')
        # 3. the sound: stop it the way a phone does, then one touch on the snow
        st0 = page.evaluate("() => (window.__acs || []).map((c) => c.state)")
        page.evaluate("() => Promise.all((window.__acs || []).map((c) => c.suspend()))"); page.wait_for_timeout(200)
        st1 = page.evaluate("() => (window.__acs || []).map((c) => c.state)")
        page.touchscreen.tap(20, 600); page.wait_for_timeout(400)      # a tap in the cabin's edge: no row there to call
        st2 = page.evaluate("() => (window.__acs || []).map((c) => c.state)")
        print('sound:', st0, '-> stopped by the phone', st1, '-> after one touch', st2)
        if not st2 or st2[-1] != 'running': bad.append('sound')
        b.close()
    httpd.shutdown()
print('page errors:', errors[:3], '| problems:', bad or 'none')
