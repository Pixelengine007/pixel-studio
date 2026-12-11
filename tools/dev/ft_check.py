"""Floor Thirteen (toy or game): the real play mode on a phone size, driven with real touch events; screenshots of staged moments.
Usage: python3 tools/dev/ft_check.py [W H [game]]   -> pictures in /home/claude/shots/ft/ (toy) or /home/claude/shots/fh/ (game), checks printed as PASS/FAIL
Checks: a held start tap does not open the gate; a tap shorter than a frame opens it; a drag climbs and braking stops level;
pulling the lever back past its end reverses within 80 px; a tap while dragging is not a tap; the end panel appears.
"""
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
GAME = sys.argv[3] if len(sys.argv) > 3 else 'toy-thirteen'
OUT = '/home/claude/shots/ft' if GAME == 'toy-thirteen' else '/home/claude/shots/fh'
import os; os.makedirs(OUT, exist_ok=True)
errors, fails = [], []
def expect(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name, detail)
    if not ok: fails.append(name)

with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/{GAME}/index.html')
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(600)
    page.screenshot(path=f'{OUT}/{W}_ready.png')
    sc = lambda: page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; return { st: s.state, y: Math.round(s.car.y), v: Math.round(s.car.v), th: +s.car.th.toFixed(2), lv: s.level(), wait: s.waiting().map(g => g.floor), served: s.served, it: s.it.floor, opens: s.log.length }; })()")
    box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
    cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.75
    cdp = page.context.new_cdp_session(page)
    down = lambda x, y: cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    move = lambda x, y: cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
    up = lambda: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    # 1. a start tap held for a third of a second: the run starts, the gate stays shut
    down(cx, cy); page.wait_for_timeout(300); up(); page.wait_for_timeout(300)
    s = sc(); expect('held start tap does not open the gate', s['st'] == 'playing' and s['opens'] == 0, str(s))
    page.wait_for_timeout(2600); page.screenshot(path=f'{OUT}/{W}_bell.png'); print('first bell', sc())
    # 2. a tap shorter than one frame, at the lobby: the gate opens (NOBODY HERE), so the log gets an entry
    before = sc()['opens']; down(cx, cy); up(); page.wait_for_timeout(250)
    expect('a tap shorter than a frame opens the gate', sc()['opens'] == before + 1, str(sc()))
    page.wait_for_timeout(700)
    # 3. a drag upwards, held: the car climbs; let go: it brakes and ends level with a floor
    down(cx, cy)
    for k in range(1, 9): move(cx, cy - 8 * k); page.wait_for_timeout(30)
    page.wait_for_timeout(900); s = sc(); page.screenshot(path=f'{OUT}/{W}_drive.png')
    expect('a drag upwards climbs', s['v'] < -60, str(s))
    up(); page.wait_for_timeout(1300); s = sc()
    expect('letting go brakes to a stop', s['v'] == 0, str(s)); print('stopped', s)
    page.screenshot(path=f'{OUT}/{W}_stopped.png')
    # 4. the lever follows a thumb past its end: pull 150 px up, then back 80 px: the car must be asked to go down
    down(cx, cy)
    for k in range(1, 16): move(cx, cy - 10 * k); page.wait_for_timeout(16)
    page.wait_for_timeout(100); s1 = sc()
    for k in range(1, 9): move(cx, cy - 150 + 10 * k); page.wait_for_timeout(16)
    page.wait_for_timeout(60); s2 = sc()
    expect('lever follows past its end: 80 px back reverses', s1['th'] > 0.9 and s2['th'] < 0, f'{s1["th"]} -> {s2["th"]}')
    up(); page.wait_for_timeout(1500)
    # 5. a tap while a drag is in progress is not a tap: the gate log must not grow
    s = sc(); before = s['opens']
    down(cx, cy); move(cx, cy - 20); page.wait_for_timeout(100); up(); page.wait_for_timeout(300)
    expect('a short drag is not a tap', sc()['opens'] == before, str(sc()))
    # staged pictures: a rider aboard; the other caller ringing; the car at its gate until it opens; the end panel; a won panel
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; const g = s.waiting()[0]; if (g) { g.state = 'ride'; s.rider = g; } })()"); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/{W}_rider.png')
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.served = 1; s.it.active = true; s.it.moveT = 0; })()"); page.wait_for_timeout(400)
    print('it rings', sc()); page.screenshot(path=f'{OUT}/{W}_it.png')
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.car.y = 580 - s.it.floor * 40; s.car.v = 0; })()"); page.wait_for_timeout(1500)
    print('at its gate', sc()); page.screenshot(path=f'{OUT}/{W}_gate.png')
    door = page.evaluate('window.FTRules ? window.FTRules.DOOR : 2.2'); t0 = page.evaluate('window.__studio.game.scene.scenes[0].t')
    for _ in range(60):      # wait on the game's own clock (a slow page runs its clock slower than the wall's), at most 12 s
        page.wait_for_timeout(200); s = sc()
        if s['st'] != 'playing' or page.evaluate('window.__studio.game.scene.scenes[0].t') - t0 > door + 1.5: break
    expect('it opens the gate after %.1f s level with it' % door, s['st'] == 'lost', str(s)); page.screenshot(path=f'{OUT}/{W}_lost.png')      # DOOR: 2.2 s while the lamp told it, 3.0 s since 10 Dec (time to look)
    # restart with a tap, then stage the win: six served, at the lobby, tap
    page.wait_for_timeout(1400); down(cx, cy); up(); page.wait_for_timeout(700)
    s = sc(); expect('a tap restarts the run', s['st'] == 'playing' and s['opens'] == 0, str(s))
    page.evaluate("(() => { const s = window.__studio.game.scene.scenes[0]; s.served = 6; s.guests.forEach(g => { g.state = 'done'; }); s.rider = null; })()"); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/{W}_lobby.png')
    down(cx, cy); up(); page.wait_for_timeout(400); s = sc(); expect('opening at the lobby after six served wins', s['st'] == 'won', str(s))
    page.screenshot(path=f'{OUT}/{W}_won.png')
    b.close()
print('errors', errors[:4] or 'none'); print('FAILS', fails or 'none')
