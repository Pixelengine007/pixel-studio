# Undertow (grey toy): the real page in play mode, driven by real touches (two phone sizes) and a real mouse (a desktop window).
# Usage:  python3 tools/dev/ut_live.py [site]      `site` tests the bundle in dist/<game>-site/ (bundle first)
#   UT_GAME=undertow-deep in front tests the real game (same rules, same checks); pictures then go to /home/claude/shots/ud/
# Checks per screen: it loads without errors and the loading line goes; nothing runs before the first touch; a drag raises the arm;
# letting go takes it back under; a reach to a sailor holds him and eats him; circles on the mast are coils and letting go pulls her under;
# the end card comes and a tap brings the next ship; the RETRY corner starts the ship again.
import sys, os, math, time, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

SITE = len(sys.argv) > 1 and sys.argv[1] == 'site'
GAME = os.environ.get('UT_GAME', 'toy-undertow')
out = '/home/claude/shots/' + ('ut' if GAME == 'toy-undertow' else 'ud')
os.makedirs(out, exist_ok=True)
fails, errors, n_ok = [], [], 0

def ok(cond, what, tag, extra=''):
    global n_ok
    if cond: n_ok += 1
    else: fails.append(f'{tag}: {what} {extra}')
    print(f"  {'ok  ' if cond else 'FAIL'} {what} {extra}")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve_site():
    h = functools.partial(Quiet, directory=f'/home/claude/pixel-studio/dist/{GAME}-site')
    httpd = socketserver.TCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}/index.html'

STATE = """() => { const S = window.__studio, s = S.api.sim(), a = s.arm, c = S.game.canvas.getBoundingClientRect(), sc = S.game.scene.scenes[0];
  const man = s.crew.filter((q) => q.kind === 'sailor' && q.state === 'walk').sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
  return { t: s.t, x: a.x, y: a.y, out: a.trail.length, held: a.held.length, eaten: s.eaten, len: a.len, need: s.need, coils: a.wrap ? a.wrap.coils : -1, over: s.over, won: s.won, state: sc.state, level: sc.li + 1,
    man: man ? [man.x, man.y] : null, band: s.lv.band, box: [c.left, c.top, c.width, c.height], H: S.view.height, OY: sc.OY, boot: getComputedStyle(document.getElementById('boot')).display }; }"""

def run(p, base, name, w, h, phone):
    tag = f'{name} {w}x{h}'
    print(f'== {tag}' + (' (bundle)' if SITE else ''))
    b = launch(p)
    page = b.new_page(viewport={'width': w, 'height': h}, has_touch=phone, is_mobile=phone, device_scale_factor=3 if phone else 1)
    page.on('pageerror', lambda e: errors.append(f'{tag}: {e}'))
    page.on('console', lambda m: errors.append(f'{tag}: {m.text}') if m.type == 'error' else None)
    page.goto(base if SITE else f'{base}/games/{GAME}/index.html')
    page.wait_for_function('window.__studio && window.__studio.ready && window.__studio.api', timeout=20000)
    page.wait_for_timeout(500)
    cdp = page.context.new_cdp_session(page)
    st = lambda: page.evaluate(STATE)
    s0 = st()
    k = s0['box'][2] / 360.0      # css px per field px
    css = lambda x, y: (s0['box'][0] + x * k, s0['box'][1] + (y + s0['OY']) * k)
    pos = [180.0, 500.0]
    def down(x, y):
        pos[0], pos[1] = x, y; cx, cy = css(x, y)
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy}]})
        else: page.mouse.move(cx, cy); page.mouse.down()
    def move(x, y):
        pos[0], pos[1] = x, y; cx, cy = css(x, y)
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx, 'y': cy}]})
        else: page.mouse.move(cx, cy)
    def up():
        if phone: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else: page.mouse.up()
    def tip_to(tx, ty, steps=8, pause=25):      # move the thumb so that the tip's goal becomes this field point
        s = st(); dx, dy = (tx - s['x']) / 1.3, (ty - s['y']) / 1.3
        x0, y0 = pos
        for i in range(1, steps + 1): move(x0 + dx * i / steps, y0 + dy * i / steps); page.wait_for_timeout(pause)
    ok(s0['boot'] == 'none', 'the loading line is gone once the toy is up', tag, f"[{s0['boot']}]")
    page.wait_for_timeout(700); s1 = st()
    ok(s1['t'] == 0 and s1['out'] == 0, 'nothing runs before the first touch', tag, f"[t {s1['t']:.2f}]")
    # a drag raises the arm, letting go takes it back
    down(180, 500); page.wait_for_timeout(60); tip_to(s1['x'], 230, 6); page.wait_for_timeout(120); s2 = st()
    ok(s2['out'] > 0 and s2['t'] > 0, 'a drag up raises the arm out of the water and starts the clock', tag, f"[tip {s2['x']:.0f},{s2['y']:.0f}]")
    up(); page.wait_for_timeout(350); s3 = st()
    ok(s3['out'] == 0 and s3['y'] > 268, 'letting go takes it back under', tag, f"[tip y {s3['y']:.0f}]")
    # a reach to the nearest sailor: held, then eaten
    got = False
    for attempt in range(6):
        s = st()
        if not s['man']: page.wait_for_timeout(600); continue
        down(180, 500); page.wait_for_timeout(40)
        tip_to(s['man'][0], 290, 4, 15); s = st()
        if s['man']: tip_to(s['man'][0], s['man'][1], 3, 15)
        page.wait_for_timeout(60); held = st()['held']; up(); page.wait_for_timeout(450)
        if held and st()['eaten'] > 0: got = True; break
    s4 = st()
    ok(got, 'a reach to a sailor holds him, and letting go eats him', tag, f"[eaten {s4['eaten']}, arm {s4['len']:.0f}]")
    ok(s4['len'] >= 459, 'the arm is longer for it', tag, f"[{s4['len']:.0f}]")
    # give it the length (the rules for eating were shown above), then: touch the mast, draw circles, let go
    page.evaluate('() => { const s = window.__studio.api.sim(); s.arm.len = s.need + 40; s.guards.forEach((g) => { g.gone = true; g.c.state = "gone"; }); }')
    s = st(); band_y = s['band'][1] - 6
    down(180, 520); page.wait_for_timeout(40)
    tip_to(171, 290, 4, 15); tip_to(171, band_y, 5, 25); page.wait_for_timeout(150); s5 = st()
    ok(s5['coils'] >= 0, 'the tip resting on the mast takes hold of it', tag, f"[tip {s5['x']:.0f},{s5['y']:.0f}]")
    cx, cy = pos[0] - 24, pos[1]
    for i in range(1, 16 * 5 + 1):
        a = i * math.tau / 16; move(cx + 24 * math.cos(a), cy + 24 * math.sin(a)); page.wait_for_timeout(12)
        if i % 16 == 0 and st()['coils'] >= 4: break
    s6 = st()
    ok(s6['coils'] >= 2, 'circles of the thumb are coils', tag, f"[{s6['coils']} coils]")
    up(); page.wait_for_timeout(300); s7 = st()
    ok(s7['won'], 'letting go with the coils on pulls her under', tag, f"[state {s7['state']}]")
    page.wait_for_timeout(3200)
    page.screenshot(path=f'{out}/live_{name}_end.png')
    down(180, 400); page.wait_for_timeout(60); up(); page.wait_for_timeout(500); s8 = st()
    ok(s8['level'] == 2 and s8['state'] == 'playing' and s8['t'] == 0, 'a tap on the end card brings the next ship, and its clock waits for a touch', tag, f"[ship {s8['level']}, t {s8['t']:.2f}]")
    # the RETRY corner
    down(180, 500); page.wait_for_timeout(50); tip_to(s8['x'], 240, 5); up(); page.wait_for_timeout(400); t9 = st()['t']
    down(330, 12); page.wait_for_timeout(60); up(); page.wait_for_timeout(400); s10 = st()
    ok(t9 > 0 and s10['t'] == 0 and s10['level'] == 2, 'the RETRY corner starts the same ship again', tag, f"[t {t9:.2f} -> {s10['t']:.2f}]")
    page.screenshot(path=f'{out}/live_{name}.png')
    b.close()

httpd = None
with serve_repo() as repo, sync_playwright() as p:
    base = repo
    if SITE: httpd, base = serve_site()
    run(p, base, 'phone', 390, 844, True)
    run(p, base, 'small', 360, 640, True)
    run(p, base, 'desk', 1280, 800, False)
if httpd: httpd.shutdown()
print(f'passed {n_ok}, failed {len(fails)}: {fails}')
print('page errors:', errors)
