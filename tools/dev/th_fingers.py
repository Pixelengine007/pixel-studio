"""Top Heavy: what real fingers do on the glass, sent as real touch events to the play mode at a phone size.
Usage: [GAME=top-heavy] python3 tools/dev/th_fingers.py [W H]   -> one PASS/FAIL line per situation, a count at the end
Chrome's touch events through the DevTools protocol: touchStart and touchMove list every finger that is down; touchEnd lists the fingers
that LIFT (an empty list lifts them all). Checked 26 Dec 2026 by logging which pointer the page saw go up.
Situations: a finger that rests on the glass while the thumb plays; the walking thumb lifting while another finger is down;
two flicks up in a row without bringing the thumb back; a flick that comes back; a fast slanting slide (the arc a thumb draws);
a slow drift; a flick down on a shelf; the touch being cancelled (a call, a swipe to another app); the thumb sliding off the glass.
"""
import os
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch, serve_repo  # noqa: E402

GAME = os.environ.get('GAME', 'top-heavy')
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
errors, results = [], []


def expect(name, ok, detail=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name, detail)


with serve_repo() as base, sync_playwright() as p:
    b = launch(p)

    def fresh(intro=False):      # intro: with the opening of a first visit (the view on the giant's face until the first tap); the other checks skip it
        INTRO = '' if intro else '?intro=0'
        page = b.new_page(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
        page.goto(f'{base}/games/{GAME}/index.html' + INTRO)
        page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(400)
        page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; window.__jumps = 0; window.__drops = 0; const hook = () => { const sc = window.__studio.game.scene.scenes[0]; if (sc.sim.__h) return; sc.sim.__h = 1; const o = sc.sim.ev.push; sc.sim.ev.push = function (e) { if (e.k === 'jump') window.__jumps++; if (e.k === 'drop') window.__drops++; return o.call(this, e); }; }; hook(); setInterval(hook, 50); })()")
        box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
        cdp = page.context.new_cdp_session(page)
        return page, cdp, box

    def tools(page, cdp, box):
        k = box[2] / 360
        cx, cy = box[0] + box[2] * 0.6, box[1] + box[3] * 0.8
        st = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0], q = s.sim.p; return { state: s.state, x: +q.x.toFixed(1), y: +q.y.toFixed(1), vx: Math.round(q.vx), on: q.on, jumps: window.__jumps, drops: window.__drops, stick: !!s.stick }; })()")
        def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
        def grounded(ms=1500):
            t = 0
            while t < ms and st()['on'] is None: page.wait_for_timeout(40); t += 40
        return k, cx, cy, st, touch, grounded

    # 1. a finger rests on the glass (the hand that holds the phone); the thumb then goes down and slides: the thief must walk, and not jump
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    rx, ry = box[0] + 20, box[1] + box[3] * 0.9
    touch('touchStart', [(0, rx, ry)]); page.wait_for_timeout(700)
    touch('touchStart', [(0, rx, ry), (1, cx, cy)]); page.wait_for_timeout(60)
    touch('touchMove', [(0, rx, ry), (1, cx + 30 * k, cy)]); page.wait_for_timeout(700); s = st()
    expect('a resting finger does not keep the thumb from walking', s['vx'] > 30, str(s))
    expect('the thumb going down beside a resting finger does not jump', s['jumps'] == 0, str(s))
    # ... and its flick still jumps
    touch('touchMove', [(0, rx, ry), (1, cx + 30 * k, cy - 14 * k)]); page.wait_for_timeout(16); touch('touchMove', [(0, rx, ry), (1, cx + 30 * k, cy - 30 * k)]); page.wait_for_timeout(120); s = st()
    expect('with a finger resting, a flick up still jumps', s['jumps'] == 1, str(s))
    touch('touchEnd', [(1, cx + 30 * k, cy - 30 * k)]); grounded(); page.wait_for_timeout(500); s = st()
    expect('the thief stops when the thumb lifts (the resting finger stays)', s['vx'] == 0 and s['stick'], str(s))
    # ... and a quick tap of the thumb beside the resting finger is a jump
    j0 = s['jumps']; touch('touchStart', [(0, rx, ry), (1, cx, cy)]); page.wait_for_timeout(90); touch('touchEnd', [(1, cx, cy)]); page.wait_for_timeout(150); s = st()
    expect('with a finger resting, a quick tap of the thumb jumps', s['jumps'] == j0 + 1, str(s))
    touch('touchEnd', []); page.close()

    # 2. the walking thumb lifts while a second finger is down: the second finger carries on as the thumb
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx + 30 * k, cy)]); page.wait_for_timeout(400)
    j0 = st()['jumps']
    touch('touchStart', [(0, cx + 30 * k, cy), (1, cx - 60 * k, cy + 20 * k)]); page.wait_for_timeout(120)      # a second finger: a jump
    s = st(); expect('a second finger jumps while the thumb walks', s['jumps'] == j0 + 1 and s['vx'] > 20, str(s))
    touch('touchEnd', [(0, cx + 30 * k, cy)]); grounded(); page.wait_for_timeout(500); s0 = st()      # the first thumb lifts, the second stays where it is
    touch('touchMove', [(1, cx - 90 * k, cy + 20 * k)]); page.wait_for_timeout(500); s = st()
    expect('when the thumb lifts, a finger still down takes over (still: the thief stops; slid left: he walks left)', s0['vx'] == 0 and s['vx'] < -20, f"{s0['vx']} then {s}")
    touch('touchEnd', []); page.close()

    # 3. flicks
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    def flick(x0, y0, dx, dy, ms=90, steps=2, idn=0):
        # two events: each call through the DevTools protocol takes about 70 ms here, so more steps would make every flick a slow push
        for i in range(1, steps + 1): touch('touchMove', [(idn, x0 + dx * k * i / steps, y0 + dy * k * i / steps)]); page.wait_for_timeout(max(1, ms // (steps * 4)))
    touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, 0, -28); page.wait_for_timeout(100); a = st(); grounded(); page.wait_for_timeout(200)
    flick(cx, cy - 28 * k, 0, -28); page.wait_for_timeout(100); c = st(); grounded(); page.wait_for_timeout(200)
    flick(cx, cy - 56 * k, 0, -28); page.wait_for_timeout(100); d = st(); grounded()
    expect('three flicks up in a row, the thumb never coming back down: three jumps', (a['jumps'], c['jumps'], d['jumps']) == (1, 2, 3), f"{a['jumps']}, {c['jumps']}, {d['jumps']}")
    touch('touchEnd', []); page.wait_for_timeout(200)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, 0, -28); flick(cx, cy - 28 * k, 0, 28, 160); grounded(); page.wait_for_timeout(150); flick(cx, cy, 0, -28); page.wait_for_timeout(100); s = st(); grounded()
    expect('a flick up, back down, and up again: two jumps (coming back does not drop or jump)', s['jumps'] == j0 + 2 and s['drops'] == 0, str(s))
    touch('touchEnd', []); page.wait_for_timeout(200)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, 40, -22, 120); page.wait_for_timeout(200); s = st()
    expect('a fast slanting slide (40 across, 22 up: the arc of a thumb) walks and does not jump', s['jumps'] == j0 and s['vx'] > 40, str(s))
    touch('touchEnd', []); page.wait_for_timeout(500)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, -40, 20, 120); page.wait_for_timeout(200); s = st()
    expect('a fast slanting slide down and left walks and does not drop or jump', s['jumps'] == j0 and s['drops'] == 0 and s['vx'] < -40, str(s))
    touch('touchEnd', []); page.wait_for_timeout(500)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, 12, -30, 80); page.wait_for_timeout(150); s = st(); grounded()
    expect('a flick up that leans a little (12 across, 30 up) jumps', s['jumps'] == j0 + 1, str(s))
    touch('touchEnd', []); page.wait_for_timeout(300)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(100)
    flick(cx, cy, 26, -22, 90); page.wait_for_timeout(150); s = st(); grounded()
    expect('a flick up and across at 40 degrees (26 across, 22 up) jumps, and walks', s['jumps'] == j0 + 1 and s['vx'] > 20, str(s))
    touch('touchEnd', []); page.wait_for_timeout(400)
    j0 = st()['jumps']; touch('touchStart', [(0, cx, cy)])
    for i in range(1, 21): touch('touchMove', [(0, cx, cy - 2 * k * i)]); page.wait_for_timeout(90)
    s = st(); expect('a slow drift up (40 px in 1.8 s) does not jump', s['jumps'] == j0, str(s))
    touch('touchEnd', []); page.wait_for_timeout(200)
    page.close()
    # a walking flick: sliding right at full speed, then a flick up: jumps and keeps walking
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    j0 = st()['jumps']; touch('touchStart', [(0, cx - 60 * k, cy)]); flick(cx - 60 * k, cy, 40, 0, 100); page.wait_for_timeout(250)
    flick(cx - 20 * k, cy, 4, -28, 80); page.wait_for_timeout(120); s = st()
    expect('walking right, a flick up jumps and the walk goes on', s['jumps'] == j0 + 1 and s['vx'] > 30, str(s))
    touch('touchEnd', []); page.close()

    # 4. a flick down on the chair drops through it
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    def walk_to(xt, tol=3, secs=8):
        t = 0
        while t < secs * 1000:
            s = st(); dx = xt - s['x']
            if abs(dx) < tol and abs(s['vx']) < 5: return s
            touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx + max(-30, min(30, dx * 0.6)) * k, cy)]); page.wait_for_timeout(60); touch('touchEnd', []); page.wait_for_timeout(40); t += 100
        return st()
    walk_to(66); touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(60); flick(cx, cy, 0, -30); page.wait_for_timeout(900); s = st()
    on_chair = s['on'] == 'chair'
    flick(cx, cy - 30 * k, 0, 30, 80); page.wait_for_timeout(700); s2 = st()
    expect('a flick down on the chair drops through it', on_chair and s2['drops'] == 1 and s2['on'] == 'floor', f"on the chair: {on_chair}, then {s2}")
    touch('touchEnd', []); page.close()

    # 5. the touch is cancelled (a call comes in, a swipe to another app), or the page loses focus: the thief must not walk on by himself
    page, cdp, box = fresh(); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx + 36 * k, cy)]); page.wait_for_timeout(400); a = st()
    touch('touchCancel', []); page.wait_for_timeout(600); s = st()
    expect('a cancelled touch stops the thief', a['vx'] > 30 and s['vx'] == 0 and not s['stick'], f"{a['vx']} -> {s}")
    touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx - 36 * k, cy)]); page.wait_for_timeout(400); a = st()
    page.evaluate("window.dispatchEvent(new Event('blur'))"); page.wait_for_timeout(600); s = st()
    expect('the page losing focus stops the thief', a['vx'] < -30 and s['vx'] == 0 and not s['stick'], f"{a['vx']} -> {s}")
    touch('touchEnd', []); page.wait_for_timeout(200)
    touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx + 36 * k, cy)]); page.wait_for_timeout(500); s = st()
    expect('and the next touch walks again', s['vx'] > 30, str(s))
    touch('touchEnd', []); page.close()

    # the opening of a first visit (look 2, 27 Dec 2026): the view is on the giant's face; the first tap slides it to the thief; nothing is played before it is there
    page, cdp, box = fresh(True); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    pan = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; return { pan: +s.pan.toFixed(2), t: +s.sim.t.toFixed(2), x: +s.sim.p.x.toFixed(1), line: s.line(), armed: s.armed }; })()")
    page.wait_for_timeout(600); a = pan(); expect('a first visit waits on his face: nothing runs, no line', a['pan'] == 0 and a['t'] == 0 and a['line'] is None, str(a))
    touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(60); touch('touchEnd', []); page.wait_for_timeout(500); c = pan()
    expect('a tap starts the slide to the thief, and nothing is played during it', 0 < c['pan'] < 1 and c['t'] == 0 and c['x'] == a['x'], str(c))
    page.wait_for_timeout(1500); d = pan(); expect('the slide ends on the thief, with the first lesson', d['pan'] == 1 and d['t'] == 0 and 'WALK' in (d['line'] or ''), str(d))
    touch('touchStart', [(0, cx, cy)]); touch('touchMove', [(0, cx + 36 * k, cy)]); page.wait_for_timeout(500); s = st(); expect('then the thumb walks him', s['vx'] > 30, str(s))
    touch('touchEnd', []); page.close()
    page, cdp, box = fresh(True); k, cx, cy, st, touch, grounded = tools(page, cdp, box)
    pan = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; return { pan: +s.pan.toFixed(2), t: +s.sim.t.toFixed(2), x: +s.sim.p.x.toFixed(1), vx: Math.round(s.sim.p.vx) }; })()")
    page.wait_for_timeout(400); touch('touchStart', [(0, cx, cy)]); page.wait_for_timeout(500); touch('touchMove', [(0, cx + 40 * k, cy)]); page.wait_for_timeout(1600); a = pan()
    expect('a finger held and slid during the slide does not walk him when it ends (the thumb starts afresh where it is)', a['pan'] == 1 and a['vx'] == 0, str(a))
    touch('touchMove', [(0, cx + 76 * k, cy)]); page.wait_for_timeout(500); c = pan(); expect('and sliding on from there walks him', c['vx'] > 30, str(c))
    touch('touchEnd', []); page.close()
    b.close()

for e in errors[:6]: print('ERROR', e)
print(f"{sum(results)} of {len(results)} pass" + (f", {len(errors)} page errors" if errors else ''))
