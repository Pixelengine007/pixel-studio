# Staged pictures of the thin-ice toy in real play mode: python3 iceshot.py W H prefix [stage,...]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
import os
GAME = os.environ.get('ICE_GAME', 'toy-ice')      # ICE_GAME=thin-ice tests the real game: its rules and fields are the toy's
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
w, h, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
want = sys.argv[4].split(',') if len(sys.argv) > 4 else None
out = Path('/home/claude/shots/' + ('ice' if GAME == 'toy-ice' else 'lake')); out.mkdir(parents=True, exist_ok=True); errors = []
SC = "const sc = window.__studio.game.scene.scenes[0], P = sc.p, it = sc.it, H = sc.H; const at = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; sc.cam = Math.max(-40, Math.min(1800 - H, y - H * 0.6)); if (window.TIPixel) window.TIPixel.snap(); }; sc.islands = [{x:100,y:1380,r:30},{x:260,y:960,r:32},{x:110,y:520,r:28}]; sc.snow = [{x:250,y:1560,r:50},{x:90,y:1150,r:44}]; sc.thin = [{x:210,y:1330,r:40,lines:[[0,1,1],[2,0.8,3],[4,0.6,5],[1,0.9,2]]}];"
J = "jag:[1,0.9,1.1,0.85,1,1.15,0.9,1,1.1,0.9,1,0.95]"
STAGES = {
  'ready': None,
  'shore': "at(180, 1772);",
  'hunt': "at(180, 1500); it.state = 'hunt'; it.x = 120; it.y = 1440; it.tx = 180; it.ty = 1460; it.ang = 0.3; sc.strikes = 0; sc.rings.push({x:180,y:1510,a:0.15,life:0.5,max:46,kind:'walk'}); P.wy = -0.4; P.fy = -1;",
  'tele': "at(180, 1500); it.state = 'tele'; it.t = 0.55; it.tele = 1.2; it.sx = 180; it.sy = 1450; sc.strikes = 0;",
  'up': "at(214, 1490); sc.holes.push({x:180,y:1462,r:22,born:sc.t-0.45," + J + "}); it.state = 'up'; it.t = 1.75; it.sx = 180; it.sy = 1462; sc.strikes = 1; sc.shake = 0; sc.pops.push({x:214,y:1476,str:'CLOSE!',a:0.2});",
  'cracked': "at(250, 1470); sc.holes.push({x:180,y:1462,r:22,born:sc.t-5," + J + "}); sc.strikes = 3; sc.stamps = 1; sc.stampCd = 3; it.x = 80; it.y = 1600; it.ang = -0.6;",
  'stamp': "at(150, 1250); sc.stamps = 1; sc.strikes = 2; sc.stampCd = 5.4; it.state = 'hunt'; it.commit = true; it.x = 250; it.y = 1300; it.tx = 150; it.ty = 1262; it.ang = 3.4; sc.rings.push({x:150,y:1262,a:0.3,life:0.9,max:190,kind:'stamp'}); sc.holes.push({x:240,y:1420,r:22,born:sc.t-6," + J + "});",
  'thin': "at(205, 1340); P.crack = 0.6; sc.strikes = 3; sc.stamps = 1; it.x = 60; it.y = 1700;",
  'top': "at(170, 150); sc.warm = 11; sc.strikes = 6; sc.stamps = 3; it.x = 200; it.y = 240; it.ang = -1.2; sc.holes.push({x:120,y:260,r:22,born:sc.t-9," + J + "});",
  'lost': "at(180, 1500); sc.holes.push({x:182,y:1498,r:22,born:sc.t-0.1," + J + "}); it.state = 'up'; it.t = 2.1; it.sx = 182; it.sy = 1498; sc.strikes = 3; sc.near = 1; sc.cause = 'walked'; sc.finish(false, 'IT TOOK YOU'); sc.endT = 2;",
  'lostnow': "at(180, 1500); sc.holes.push({x:182,y:1498,r:22,born:sc.t-0.1," + J + "}); it.state = 'up'; it.t = 2.1; it.sx = 182; it.sy = 1498; sc.strikes = 3; sc.near = 1; sc.cause = 'ran'; sc.finish(false, 'IT TOOK YOU');",
  'cold': "at(120, 700); sc.strikes = 9; sc.warm = 0.01;",
  'won': "at(180, 60); sc.warm = 14.3; sc.strikes = 7; sc.near = 2; sc.finish(true); sc.endT = 2;",
  'undersnow': "at(180, 1250); it.x = 110; it.y = 1168; it.ang = 0.5; sc.strikes = 3; sc.stamps = 1;",
  'underrock': "at(170, 1010); it.x = 240; it.y = 978; it.ang = 2.9; sc.strikes = 3; sc.stamps = 1;",
  'underthin': "at(150, 1390); it.x = 205; it.y = 1335; it.ang = 2.4; sc.strikes = 3; sc.stamps = 1;",
  'edge': "at(180, 1500); it.x = 180; it.y = 1368; it.ang = 1.57; sc.strikes = 3; sc.stamps = 1;",
  'bankhole': "at(120, 1480); sc.strikes = 4; sc.stamps = 1; it.x = 300; it.y = 1700; sc.holes.push({x:46,y:1440,r:22,born:sc.t-5," + J + "}); sc.holes.push({x:156,y:1380,r:22,born:sc.t-5," + J + "}); sc.holes.push({x:46,y:1560,r:22,born:sc.t-0.5," + J + "});",
  'poses': "at(180, 1500); sc.strikes = 3; sc.stamps = 1; it.x = 60; it.y = 1900;",
  'stick': "at(180, 1600); sc.strikes = 0;",
  'stickrun': "at(180, 1600); sc.strikes = 4; sc.stamps = 2;",
}
DRAG = {'stick': 22, 'stickrun': 75}
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for name, js in STAGES.items():
        if want and name not in want: continue
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/games/{GAME}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
        if js is not None:
            page.touchscreen.tap(w // 2, h // 2); page.wait_for_timeout(300)
            st = page.evaluate('window.__studio.game.scene.scenes[0].state')
            if st != 'playing': errors.append(name + ': tap did not start the toy, state ' + st)
            page.evaluate('() => { ' + SC + js + ' }'); page.wait_for_timeout(60)
            if name in DRAG:
                page.mouse.move(w // 2, int(h * 0.82)); page.mouse.down(); page.mouse.move(w // 2 + 4, int(h * 0.82) - DRAG[name] // 2, steps=3); page.mouse.move(w // 2 + 8, int(h * 0.82) - DRAG[name], steps=3); page.wait_for_timeout(350)
            if name == 'poses': page.evaluate("() => { const g = window.__studio.game; g.loop.sleep(); window.TIPixel.poses(g.context); }"); page.wait_for_timeout(80)
            if name == 'cold': page.wait_for_timeout(1400)
            if name == 'lostnow': page.wait_for_timeout(240)
        page.screenshot(path=str(out / f'{prefix}_{name}.png')); page.close()
    b.close()
print('errors', errors[:3])
