# Staged pictures of the real (play) mode on a given screen size: python3 check.py W H prefix [stage,...]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
w, h, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
want = sys.argv[4].split(',') if len(sys.argv) > 4 else None
game = sys.argv[5] if len(sys.argv) > 5 else 'night-train'
out = Path('/home/claude/shots/nt'); errors = []
SC = "const sc = window.__studio.game.scene.scenes[0], P = sc.p, up = (k, x, y, st) => { const q = sc.pass.filter((q) => q.wrong)[k]; q.state = st || 'hunt'; q.x = x; q.y = y; q.tx = P.x; q.ty = P.y; q.seat.who = null; q.from = q.seat; return q; };"
STAGES = {
  'light': "P.x = 250; P.y = 283; sc.left = 9; sc.searched = 2; sc.cases[0].open = true; sc.cases[1].open = true;",
  'dark': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 3.3; sc.tunnels = 2; sc.left = 5; up(0, 180, 420); up(1, 224, 283);",
  'near': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 3.3; sc.tunnels = 2; sc.left = 5; up(0, 180, 372); up(1, 224, 283);",
  'strobe': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 0.96 * 3 + 0.02 - 0.93; sc.darkT = 1.92; sc.tunnels = 2; sc.left = 5; up(0, 180, 420); up(1, 224, 283);",
  'hold': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 3.3; sc.tunnels = 2; sc.left = 5; const q = up(0, 180, 346); q.holding = true; P.held = 0.15; sc.nerve = 40; sc.fear = 1; sc.msg = { str: 'IT HAS YOU. PULL AWAY!', col: '#ff7a6a', t: 2 };",
  'lost': "P.x = 180; P.y = 330; up(0, 180, 346); up(1, 224, 283); sc.state = 'lost'; sc.endT = 2; sc.nerve = 0; sc.tunnels = 3;",
  'won': "P.x = 180; P.y = 124; sc.hasKey = true; sc.searched = 5; sc.state = 'won'; sc.endT = 2; sc.tunnels = 3;",
  'wc': "P.x = 120; P.y = 533; P.still = 1; sc.dark = true; sc.darkT = 3.3; sc.tunnels = 2; sc.left = 5; sc.cub.bolted = true; sc.cub.hp = 35; up(0, 177, 533);",
  'front': "P.x = 180; P.y = 126; P.still = 1; sc.hasKey = true; sc.unlock = 1.4; sc.searched = 5; sc.left = 6;",
  'left': "P.x = 120; P.y = 283; P.wx = -1; P.wy = 0; P.run = true; sc.left = 8; const C = window.NTPixel.cache(); C.snap = true; C.dir = 2; C.ph = 1.2;",
  'up': "P.x = 180; P.y = 300; P.wx = 0; P.wy = -0.5; sc.left = 0.8; const C = window.NTPixel.cache(); C.snap = true; C.dir = 1; C.ph = 2.2; sc.rings.push({ x: 180, y: 300, a: 0.2, r: 26 });",
  'dying': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 0.12; sc.tunnels = 1; sc.left = 6.8; up(0, 136, 283, 'rise').wait = 0.6;",
  'broken': "P.x = 110; P.y = 540; P.still = 1; sc.dark = true; sc.darkT = 1.92; sc.tunnels = 3; sc.left = 5; sc.cub.broken = true; sc.cub.hp = 0; up(0, 140, 533).holding = true; P.held = 0.1;",
  'rise': "P.x = 250; P.y = 283; sc.dark = true; sc.darkT = 1.92; sc.tunnels = 1; sc.left = 5; up(0, 224, 283, 'rise').wait = 0.45; up(1, 268, 283, 'rise').wait = 0.9;",
  'cubl': "P.x = 161; P.y = 533; P.still = 0; sc.left = 8;",
  'key': "const c = sc.cases[1]; P.x = c.side ? 262 : 98; P.y = c.y + 4; P.still = 1; c.open = true; sc.hasKey = true; sc.searched = 5; sc.left = 8; sc.msg = { str: 'THE KEY! GO TO THE FRONT', col: '#ffd23a', t: 2 };",
  'hid': "const s = sc.seats.find((s) => !s.who && s.i > 1 && s.i < 6 && sc.seats.some((m) => m !== s && m.i === s.i && m.side === s.side && m.who && !m.who.wrong)); P.x = s.x; P.y = s.y; P.still = 1; sc.dark = true; sc.tunnels = 2; sc.left = 5; sc.seen = { x: 180, y: s.y + 80 }; sc.seated = s; sc.hidden = true; sc.stared = 0.2; up(0, s.x + (s.win === (s.x < 180) ? 30 : -30), s.y + 6); sc.darkT = 3.3;",
  'hidS': "const s = sc.seats.find((s) => !s.who && s.i > 1 && s.i < 6 && sc.seats.some((m) => m !== s && m.i === s.i && m.side === s.side && m.who && !m.who.wrong)); P.x = s.x; P.y = s.y; P.still = 1; sc.dark = true; sc.tunnels = 2; sc.left = 5; sc.seen = { x: 180, y: s.y + 80 }; sc.seated = s; sc.hidden = true; sc.stared = 0.2; up(0, s.x + (s.win === (s.x < 180) ? 30 : -30), s.y + 6); sc.darkT = 1.92;",
  'aisle': "P.x = 180; P.y = 330; sc.left = 9;",
  'rear': "P.x = 180; P.y = 572; sc.left = 9;",
  'win': "P.x = 92; P.y = 383; P.still = 1; sc.left = 9;",
  'walk4': "P.x = 180; P.y = 300; P.wx = 0; P.wy = 0.5; sc.dark = true; sc.darkT = 1.92; sc.tunnels = 4; sc.left = 5; [[104, 0], [134, 0.5], [226, 1], [258, 1.5]].forEach(([x, fw], k) => { up(k, x, 283)._fw = fw; }); const C = window.NTPixel.cache(); C.dir = 0; C.ph = 0.5;",
  'wave': "P.x = 180; P.y = 330; sc.dark = true; sc.darkT = 0.24; sc.tunnels = 2; sc.left = 6.7;",
  'search': "const c = sc.cases[0]; P.x = c.side ? 268 : 92; P.y = c.y; P.still = 1; c.prog = 1.2; sc.searching = c; sc.left = 8;",
}
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 600, is_mobile=w < 600)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
    page.goto(f'{base}/games/{game}/index.html?seed=5')
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.wait_for_timeout(900)
    if not want or 'ready' in want: page.screenshot(path=str(out / f'{prefix}_ready.png'))
    for name, js in STAGES.items():
        if want and name not in want: continue
        page.evaluate("() => { const sc = window.__studio.game.scene.scenes[0]; sc.scene.restart(); }")
        page.wait_for_timeout(250)
        page.evaluate("() => { const sc = window.__studio.game.scene.scenes[0]; sc.state = 'playing'; }")
        page.wait_for_timeout(120)
        page.evaluate("() => { " + SC + js + " window.NTPixel.cache().snap = true; sc.scene.pause(); }")
        page.wait_for_timeout(200)
        page.screenshot(path=str(out / f'{prefix}_{name}.png'))
    print('H', page.evaluate('window.__studio.game.scene.scenes[0].H'), 'errors', errors)
    b.close()
