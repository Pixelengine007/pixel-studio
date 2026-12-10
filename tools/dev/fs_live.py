# First Sight (grey toy): the real page in play mode, with real touches (phones) and clicks (desktop).
# Usage:  python3 tools/dev/fs_live.py [site]     (site: test the bundle in dist/toy-first-sight-site instead of the repo files)
# Checks on each screen: the yard waits for the first tap; a tap throws bread and starts the clock; a won yard leads to the next;
# RETRY restarts; a gate shuts and opens; a lost yard is tried again; no page errors. Pictures in /home/claude/shots/fs/live_*.png.
import sys, os, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch

SITE = len(sys.argv) > 1 and sys.argv[1] == 'site'
root = '/home/claude/pixel-studio/dist/toy-first-sight-site' if SITE else '/home/claude/pixel-studio'
url = '/index.html' if SITE else '/games/toy-first-sight/index.html'
out = '/home/claude/shots/fs'
os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
SC = "window.__studio.game.scene.scenes[0]"
STATE = f"(() => {{ const sc = {SC}, s = sc.sim; return {{ li: sc.li, state: sc.state, armed: sc.armed, t: s.t, phase: s.phase, OY: sc.OY, H: sc.H, bread: s.mom.bread, gates: s.gates.map(g => g.open), count: s.count(), mom: [s.mom.x, s.mom.y] }}; }})()"
errors, fails = [], []
def ok(cond, what, tag):
    if not cond: fails.append(f'{tag}: {what}')
    return 'ok' if cond else 'FAIL'
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=root)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for w, h in [(390, 844), (360, 640), (412, 915), (1280, 800)]:
            tag = f'{w}x{h}'
            phone = w < 600
            page = b.new_page(viewport={'width': w, 'height': h}, has_touch=phone, is_mobile=phone, device_scale_factor=2 if phone else 1)
            page.on('pageerror', lambda e: errors.append(f'page error: {e}')); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}{url}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(700)
            box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
            sx = box[2] / 360.0
            st = page.evaluate(STATE); OY = st['OY']
            def css(x, y, field=True): return (box[0] + x * sx, box[1] + (y + (OY if field else 0)) * sx)
            tap = (lambda x, y, field=True: page.touchscreen.tap(*css(x, y, field))) if phone else (lambda x, y, field=True: page.mouse.click(*css(x, y, field)))
            res = []
            # 1. the yard waits
            page.wait_for_timeout(900); st = page.evaluate(STATE)
            res.append(('waits', ok(st['li'] == 0 and not st['armed'] and st['t'] == 0, 'yard 1 should wait for the first tap', tag)))
            page.screenshot(path=f'{out}/live_{tag}_start.png')
            # 2. a tap throws bread and starts the clock; the duckling chooses the mother; the yard is won
            tap(200, 372); page.wait_for_timeout(400); st = page.evaluate(STATE)
            res.append(('bread', ok(st['armed'] and st['bread'] is not None and st['t'] > 0.1, 'tap should throw bread and start the clock', tag)))
            page.wait_for_timeout(5200); page.screenshot(path=f'{out}/live_{tag}_play.png')
            page.wait_for_function(f"{SC}.state !== 'playing'", timeout=20000); page.wait_for_timeout(1200); st = page.evaluate(STATE)
            res.append(('won', ok(st['state'] == 'won' and st['count']['good'] == 1, 'yard 1 should be won', tag)))
            page.screenshot(path=f'{out}/live_{tag}_won.png')
            # 3. a tap goes to yard 2, which waits
            tap(180, 400); page.wait_for_timeout(600); st = page.evaluate(STATE)
            res.append(('next', ok(st['li'] == 1 and not st['armed'] and st['state'] == 'playing', 'tap should open yard 2, waiting', tag)))
            # 4. the gate shuts and opens; the tap starts the clock
            tap(120, 175); page.wait_for_timeout(300); st = page.evaluate(STATE)
            res.append(('gate', ok(st['gates'] == [False] and st['armed'], 'tap on the gate should shut it', tag)))
            tap(120, 175); page.wait_for_timeout(300); st = page.evaluate(STATE)
            res.append(('gate2', ok(st['gates'] == [True], 'second tap should open it', tag)))
            page.screenshot(path=f'{out}/live_{tag}_yard2.png')
            # 5. RETRY restarts the yard
            tap(317, 23, False); page.wait_for_timeout(500); st = page.evaluate(STATE)
            res.append(('retry', ok(st['li'] == 1 and not st['armed'] and st['t'] == 0 and st['gates'] == [True], 'RETRY should restart yard 2', tag)))
            # 6. lose it (bread far away, gate left open), then a tap tries again
            tap(60, 560); page.wait_for_function(f"{SC}.state !== 'playing'", timeout=30000); page.wait_for_timeout(1200); st = page.evaluate(STATE)
            res.append(('lost', ok(st['state'] == 'lost', 'yard 2 should be lost', tag)))
            page.screenshot(path=f'{out}/live_{tag}_lost.png')
            tap(180, 400); page.wait_for_timeout(600); st = page.evaluate(STATE)
            res.append(('again', ok(st['li'] == 1 and st['state'] == 'playing' and not st['armed'], 'tap should restart yard 2', tag)))
            print(tag, 'scale', round(sx, 3), 'H', st['H'], 'OY', OY, '|', ' '.join(f'{k}:{v}' for k, v in res))
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:5])
print('FAILS', fails if fails else 'none')
