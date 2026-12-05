# Staged pictures of the thin-ice toy in real play mode: python3 iceshot.py W H prefix [stage,...]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
w, h, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
want = sys.argv[4].split(',') if len(sys.argv) > 4 else None
out = Path('/home/claude/shots/ice'); out.mkdir(parents=True, exist_ok=True); errors = []
SC = "const sc = window.__studio.game.scene.scenes[0], P = sc.p, it = sc.it, H = sc.H; const at = (x, y) => { P.x = x; P.y = y; P.vx = P.vy = 0; sc.cam = Math.max(-40, Math.min(1800 - H, y - H * 0.6)); }; sc.islands = [{x:100,y:1380,r:30},{x:260,y:960,r:32},{x:110,y:520,r:28}]; sc.snow = [{x:250,y:1560,r:50},{x:90,y:1150,r:44}]; sc.thin = [{x:210,y:1330,r:40,lines:[[0,1,1],[2,0.8,3],[4,0.6,5],[1,0.9,2]]}];"
STAGES = {
  'ready': None,
  'shore': "at(180, 1772);",
  'hunt': "at(180, 1500); it.state = 'hunt'; it.x = 120; it.y = 1440; it.tx = 180; it.ty = 1460; it.ang = 0.3; sc.strikes = 0; sc.rings.push({x:180,y:1510,a:0.15,life:0.5,max:46,kind:'walk'}); P.wy = -0.4; P.fy = -1;",
  'tele': "at(180, 1500); it.state = 'tele'; it.t = 0.35; it.tele = 0.8; it.sx = 180; it.sy = 1462; sc.strikes = 1;",
  'up': "at(214, 1490); sc.holes.push({x:180,y:1462,r:22,born:0,jag:[1,0.9,1.1,0.85,1,1.15,0.9,1,1.1,0.9,1,0.95]}); it.state = 'up'; it.t = 1.85; it.sx = 180; it.sy = 1462; sc.strikes = 1; sc.shake = 0;",
  'stamp': "at(150, 1250); sc.stamps = 1; sc.strikes = 2; it.state = 'hunt'; it.commit = true; it.x = 250; it.y = 1300; it.tx = 150; it.ty = 1262; it.ang = 3.4; sc.rings.push({x:150,y:1262,a:0.3,life:0.9,max:190,kind:'stamp'}); sc.holes.push({x:240,y:1420,r:22,born:0,jag:[1,0.9,1.1,0.85,1,1.15,0.9,1,1.1,0.9,1,0.95]});",
  'thin': "at(205, 1340); P.crack = 0.6; sc.strikes = 2; sc.stamps = 1; it.x = 60; it.y = 1700;",
  'top': "at(170, 150); sc.warm = 11; sc.strikes = 6; sc.stamps = 3; it.x = 200; it.y = 240; it.ang = -1.2; sc.holes.push({x:120,y:260,r:22,born:0,jag:[1,0.9,1.1,0.85,1,1.15,0.9,1,1.1,0.9,1,0.95]});",
  'lost': "at(180, 1500); sc.holes.push({x:182,y:1498,r:22,born:0,jag:[1,0.9,1.1,0.85,1,1.15,0.9,1,1.1,0.9,1,0.95]}); it.state = 'up'; it.t = 1.9; it.sx = 182; it.sy = 1498; sc.strikes = 3; sc.near = 1; sc.state = 'lost'; sc.why = 'IT TOOK YOU'; sc.endT = 2;",
  'won': "at(180, 60); sc.warm = 14; sc.strikes = 7; sc.near = 2; sc.state = 'won'; sc.endT = 2;",
}
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for name, js in STAGES.items():
        if want and name not in want: continue
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/games/toy-ice/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
        if js is not None:
            page.touchscreen.tap(w // 2, h // 2); page.wait_for_timeout(300)
            st = page.evaluate('window.__studio.game.scene.scenes[0].state')
            if st != 'playing': errors.append(name + ': tap did not start the toy, state ' + st)
            page.evaluate('() => { ' + SC + js + ' }'); page.wait_for_timeout(60)
        page.screenshot(path=str(out / f'{prefix}_{name}.png')); page.close()
    b.close()
print('errors', errors[:3])
