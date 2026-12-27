"""Top Heavy (grey toy): the real play mode on a phone size, driven with real touch events.
Usage: python3 tools/dev/th_touch.py [W H]   -> checks printed as PASS/FAIL, pictures in /home/claude/shots/th/
Checks: a drag walks and further is faster; letting go stops; a flick up jumps, a slow drift up does not;
a second finger jumps while the first walks; a flick down drops through a shelf; standing on the pillow takes it;
pushing into the hole with something on your back leaves; the end card restarts on a tap; RETRY restarts.
"""
import os
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch, serve_repo  # noqa: E402
GAME = os.environ.get('GAME', 'toy-top-heavy')      # GAME=top-heavy for chapter one

W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
OUT = '/home/claude/shots/th'; os.makedirs(OUT, exist_ok=True)
errors, fails = [], []


def expect(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name, detail)
    if not ok: fails.append(name)


with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/{GAME}/index.html?intro=0')
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(500)
    sc = lambda: page.evaluate("""(() => { const s = window.__studio.game.scene.scenes[0], m = s.sim, q = m.p;
      return { st: s.state, x: +q.x.toFixed(1), y: +q.y.toFixed(1), vx: Math.round(q.vx), on: q.on, carry: m.st.items.map((i) => i.id).join(','), t: +m.t.toFixed(2), plays: s.sim === s.sim ? 0 : 0, jumps: s.jumps || 0, over: m.over }; })()""")
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.sim.ev.push = ((orig) => function (e) { if (e.k === 'jump') s.jumps = (s.jumps || 0) + 1; return orig.call(this, e); })(s.sim.ev.push); })()")
    box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
    k = box[2] / 360      # css px per field px
    cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.6
    cdp = page.context.new_cdp_session(page)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    down = lambda x, y: touch('touchStart', [(0, x, y)])
    move = lambda x, y: touch('touchMove', [(0, x, y)])
    up = lambda: touch('touchEnd', [])

    # 1. a drag to the right walks; further is faster; letting go stops
    down(cx, cy); move(cx + 10 * k, cy); page.wait_for_timeout(500); s1 = sc()
    move(cx + 40 * k, cy); page.wait_for_timeout(600); s2 = sc()
    expect('a small drag walks slowly', 5 < s1['vx'] < 45, str(s1))
    expect('a longer drag walks faster', s2['vx'] > s1['vx'] + 30, f"{s1['vx']} -> {s2['vx']}")
    up(); page.wait_for_timeout(600); s3 = sc()
    expect('letting go stops', s3['vx'] == 0, str(s3))
    # 2. a slow drift up does not jump; a flick up does
    j0 = sc()['jumps']; down(cx, cy)
    for i in range(1, 16): move(cx, cy - 2 * k * i); page.wait_for_timeout(80)
    page.wait_for_timeout(200); up(); page.wait_for_timeout(300)
    expect('a slow drift up does not jump', sc()['jumps'] == j0, str(sc()))
    down(cx, cy); move(cx, cy - 12 * k); page.wait_for_timeout(16); move(cx, cy - 30 * k); page.wait_for_timeout(60); s4 = sc(); up()
    page.wait_for_timeout(700)
    expect('a flick up jumps', sc()['jumps'] == j0 + 1, str(s4))
    # 3. a second finger jumps while the first walks
    down(cx, cy); move(cx - 25 * k, cy); page.wait_for_timeout(300)
    touch('touchStart', [(0, cx - 25 * k, cy), (1, cx + 80 * k, cy - 120 * k)]); page.wait_for_timeout(50)
    touch('touchEnd', [(1, cx + 80 * k, cy - 120 * k)]); page.wait_for_timeout(80); s5 = sc()      # touchEnd lists the fingers that lift: the tapping one
    expect('a second finger jumps while walking', s5['jumps'] == j0 + 2 and s5['vx'] < -10, str(s5))
    up(); page.wait_for_timeout(900)
    page.screenshot(path=f'{OUT}/touch_{GAME}_{W}_walk.png')

    # 4. walk to the pillow (on the floor at x = 150) and stand on it: it is taken
    def walk_to(xt, tol=3, secs=6):
        t = 0
        while t < secs * 1000:
            s = sc(); d = xt - s['x']
            if abs(d) < tol and abs(s['vx']) < 5: return s
            down(cx, cy); move(cx + max(-30, min(30, d * 0.6)) * k, cy); page.wait_for_timeout(60); up(); page.wait_for_timeout(40); t += 100
        return sc()
    walk_to(150)
    page.wait_for_timeout(700); s6 = sc()
    expect('standing on the pillow takes it', s6['carry'] == 'pillow', str(s6))
    # 5. into the hole: pushing left with something on your back leaves; the end card restarts on a tap
    walk_to(20, tol=6, secs=8)
    down(cx, cy); move(cx - 40 * k, cy); page.wait_for_timeout(1300); up(); page.wait_for_timeout(500); s7 = sc()
    expect('pushing into the hole leaves', s7['st'] == 'won' or s7['st'] == 'lost', str(s7))
    page.screenshot(path=f'{OUT}/touch_{GAME}_{W}_home.png')
    page.wait_for_timeout(1000); down(cx, cy); up(); page.wait_for_timeout(400); s8 = sc()
    expect('a tap on the end card starts again', s8['st'] == 'playing' and s8['carry'] == '' and s8['x'] == 44, str(s8))
    # 6. RETRY (top right) starts again mid-run
    down(cx, cy); move(cx + 30 * k, cy); page.wait_for_timeout(700); up(); page.wait_for_timeout(200)
    rx, ry = box[0] + 330 * k, box[1] + 14 * k
    down(rx, ry); up(); page.wait_for_timeout(300); s9 = sc()
    expect('RETRY starts again', s9['x'] == 44 and s9['st'] == 'playing', str(s9))
    page.screenshot(path=f'{OUT}/touch_{GAME}_{W}_ready.png')
    b.close()

for e in errors[:8]: print('ERROR', e)
print('ALL PASS' if not fails and not errors else f'{len(fails)} FAIL, {len(errors)} page errors')
