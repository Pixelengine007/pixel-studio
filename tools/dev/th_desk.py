"""Top Heavy on a computer (no touch): keys, the mouse, the words for keys, and how sharp the picture is in a window.
Usage: [GAME=top-heavy] python3 tools/dev/th_desk.py [W H dpr]   -> PASS/FAIL lines; a picture /home/claude/shots/th/desk_<GAME>_<W>.png
"""
import os
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch, serve_repo  # noqa: E402

GAME = os.environ.get('GAME', 'top-heavy')
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1280, 800)
dpr = float(sys.argv[3]) if len(sys.argv) > 3 else 1
errors, results = [], []


def expect(name, ok, detail=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name, detail)


with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=dpr)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.goto(f'{base}/games/{GAME}/index.html?intro=0'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(600)
    st = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0], q = s.sim.p; return { state: s.state, x: +q.x.toFixed(1), y: +q.y.toFixed(1), vx: Math.round(q.vx), on: q.on, line: s.line ? s.line() : (s.msg && s.msg.text), carry: s.sim.st.items.length, t: +s.sim.t.toFixed(1) }; })()")
    info = page.evaluate("(() => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); return { css: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], canvas: [c.width, c.height], rendering: c.style.imageRendering || 'auto' }; })()")
    print('canvas', info)
    page.screenshot(path=f'/home/claude/shots/th/desk_{GAME}_{W}.png')
    box = info['css']; cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.8; k = box[2] / 360
    s = st(); expect('the first line names the keys', 'ARROW' in (s['line'] or ''), str(s['line']))
    page.mouse.click(cx, cy); page.wait_for_timeout(100)      # a click gives the game the keyboard
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(700); s = st(); expect('the right arrow walks right', s['vx'] > 60, str(s))
    page.keyboard.up('ArrowRight'); page.wait_for_timeout(500); s = st(); expect('letting the key go stops', s['vx'] == 0, str(s))
    y0 = s['y']; page.keyboard.press('Space'); page.wait_for_timeout(200); s = st(); expect('space jumps', s['on'] is None and s['y'] < y0 - 20, str(s))
    page.wait_for_timeout(700)
    page.keyboard.down('ArrowLeft'); page.wait_for_timeout(300); page.evaluate("window.dispatchEvent(new Event('blur'))"); page.wait_for_timeout(600); s = st()
    expect('the window losing focus lets the key go (he does not walk on by himself)', s['vx'] == 0, str(s))
    page.keyboard.up('ArrowLeft'); page.wait_for_timeout(100)
    # the mouse: press, slide right, let go
    page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx + 30 * k, cy, steps=4); page.wait_for_timeout(600); s = st(); expect('a drag with the mouse walks', s['vx'] > 30, str(s))
    page.mouse.up(); page.wait_for_timeout(500); s = st(); expect('letting the mouse go stops', s['vx'] == 0, str(s))
    # walk to the pillow with the keys (slowly with shift) and stand on it: the lesson changes from walking to taking to jumping
    for _ in range(80):
        s = st(); d = 150 - s['x']
        if abs(d) < 3 and s['vx'] == 0: break
        key = 'ArrowRight' if d > 0 else 'ArrowLeft'; page.keyboard.down('Shift'); page.keyboard.down(key); page.wait_for_timeout(60 if abs(d) < 20 else 200); page.keyboard.up(key); page.keyboard.up('Shift'); page.wait_for_timeout(150)
    page.wait_for_timeout(600); s = st(); expect('standing on the pillow takes it, with the keys', s['carry'] == 1, str(s))
    page.wait_for_timeout(2800); s = st(); expect('after the first thing no lesson is left (walking, taking and the jump are done)', s['line'] is None, str(s['line']))
    page.screenshot(path=f'/home/claude/shots/th/desk_{GAME}_{W}_play.png')
    # the opening of a first visit: any key starts the slide from the giant's face to the thief
    page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=dpr); page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.goto(f'{base}/games/{GAME}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(600)
    pan = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; return { pan: +s.pan.toFixed(2), t: +s.sim.t.toFixed(2), line: s.line() }; })()")
    a = pan(); page.screenshot(path=f'/home/claude/shots/th/desk_{GAME}_{W}_intro.png'); page.mouse.click(cx, cy); page.wait_for_timeout(2000); c = pan()
    expect('a first visit waits on his face; a click starts the slide and it ends with the keys named', a['pan'] == 0 and c['pan'] == 1 and c['t'] == 0 and 'ARROW' in (c['line'] or ''), f'{a} -> {c}')
    b.close()
for e in errors[:5]: print('ERROR', e)
print(f"{sum(results)} of {len(results)} pass" + (f", {len(errors)} page errors" if errors else ''))
