# Hearsay: the forgiving taps, through the browser's own touch path on the bundle (390 x 844 phone).
# 1. one of a pair is chosen, a tap on the other one chooses them instead (it used to let go of the first and do nothing);
# 2. someone stands outside a door and another villager is chosen: a tap on the head of the one outside chooses them
#    (it used to send the chosen one into that house); 3. a tap on the room of that house still sends the chosen one in;
# 4. a tap on a house's roof with nobody chosen picks the person in it nearest the tap.
import sys, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pixel-studio/dist/hearsay-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors, results = [], []
SC = "window.__studio.game.scene.scenes[0]"
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)[:120]))
        page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=30000); page.wait_for_timeout(400)
        box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width]; })()")
        k = box[2] / 360.0
        tap = lambda x, y: (page.touchscreen.tap(box[0] + x * k, box[1] + y * k), page.wait_for_timeout(220))
        tap(180, 400); page.wait_for_timeout(600)
        page.evaluate(f"() => {{ const sc = {SC}; sc.intro = false; sc.left = 60; }}")      # a long day, so nothing ends mid-test
        pair = page.evaluate(f"() => {{ const sc = {SC}; const h = sc.houses.find((q) => q.occ.length === 2); return [h.id, h.x, h.y, h.occ.map((q) => [q.id, q.x, q.y])]; }}")
        hid, hx, hy, occ = pair
        # 1
        tap(occ[0][1], occ[0][2] - 5); a = page.evaluate(f"{SC}.sel")
        tap(occ[1][1], occ[1][2] - 5); c = page.evaluate(f"{SC}.sel")
        results.append(('a tap on the other one of a pair switches the choice', a == occ[0][0] and c == occ[1][0], [a, c]))
        tap(occ[1][1], occ[1][2] - 5); results.append(('a tap on the chosen one lets go', page.evaluate(f"{SC}.sel") is None, None))
        # 2: put the second one of that pair outside the door, choose someone in another house, tap the head of the one outside
        page.evaluate(f"() => {{ const sc = {SC}; const h = sc.houses[{hid}]; const q = sc.v[{occ[1][0]}]; sc.leave(q); sc.standOut(q, h); }}")
        out = page.evaluate(f"() => {{ const q = {SC}.v[{occ[1][0]}]; return [q.x, q.y, q.state]; }}")
        other = page.evaluate(f"() => {{ const sc = {SC}; const h = sc.houses.find((q) => q.occ.length && q.id !== {hid}); const q = h.occ[0]; return [q.id, q.x, q.y]; }}")
        tap(other[1], other[2] - 5)
        tap(out[0], out[1] - 14)          # the head of the one outside, inside the house's old tap area
        st = page.evaluate(f"() => {{ const sc = {SC}; return [sc.sel, sc.v[{other[0]}].state]; }}")
        results.append(('a tap on the head of someone outside a door chooses them, nobody is sent', st[0] == occ[1][0] and st[1] == 'home', st))
        # 3: let go of the one outside (a tap on the chosen one lets go), choose the other again, tap the room: they are sent into that house
        tap(out[0], out[1] - 14)
        tap(other[1], other[2] - 5)
        tap(hx, hy - 5)
        st = page.evaluate(f"() => {{ const sc = {SC}; const q = sc.v[{other[0]}]; return [q.state, q.target]; }}")
        results.append(('a tap on the room still sends the chosen one in', st[0] == 'walk' and st[1] == hid, st))
        # 4: nobody chosen, a tap on the right end of a full house's roof picks the one standing on the right
        page.wait_for_timeout(300)
        full = page.evaluate(f"() => {{ const sc = {SC}; const h = sc.houses.find((q) => q.occ.length === 2 && q.occ.every((v) => v.state === 'home')); const r = h.occ.reduce((a, v) => (v.x > a.x ? v : a)); return [h.x, h.y, r.id]; }}")
        page.evaluate(f"() => {{ {SC}.sel = null; }}")
        pre = page.evaluate(f"() => {{ const sc = {SC}; const a = sc.tapAction({full[0] + 34}, {full[1] - 40}); return [sc.sel, sc.phase, sc.state, a[0], a[1] && a[1].id]; }}")
        tap(full[0] + 34, full[1] - 40)
        got = page.evaluate(f"{SC}.sel")
        results.append(('a tap on the right of a roof picks the one standing on the right', got == full[2], [pre, got, full]))
        b.close()
    httpd.shutdown()
for name, ok, info in results: print(('OK  ' if ok else 'FAIL'), name, info if info is not None and not ok else '')
print('page errors:', errors[:3])
