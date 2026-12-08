# Black Box chapter one: how forgiving the call taps are to a real finger. A finger lands a few millimetres from where it aims
# (about 5.6 canvas pixels are a millimetre on a phone 360 canvas pixels wide). In the close-up, aims at every row in view at
# points across the cabin, and at every lamp of the sign column, scatters taps around each aim (sigma in mm), and asks the
# game's own rowAt what each tap would call: the right row, a wrong row (a call spent on the wrong row), or nothing.
# usage: bbfinger.py [sigmas-mm, e.g. 1.5,2,3] [taps-per-aim]
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
SIG = [float(s) for s in (sys.argv[1] if len(sys.argv) > 1 else '1.5,2,3').split(',')]
N = int(sys.argv[2]) if len(sys.argv) > 2 else 200
JS = """([sigmas, n]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, P = window.BBPixel, f = A.policies.fair;
  let i = 0; while (i < 600 && !(P.cache() && P.cache().view.K === 2.5 && sc.state === 'playing' && i > 80)) { S.setInput(f(A.observe(), i)); S.step(1); i++; P.frame(sc, S.game.context); }
  const v = P.cache().view, H = P.cache().H, MM = 5.6;
  let r = 12345; const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  const gauss = () => { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  const aims = [];
  // rows in view: aim at the row's middle, at x across the seat blocks and the aisle (world x 70..290 seen through the camera)
  for (let row = 0; row < 16; row++) { const y = (76 + row * 30 + 15) * v.K - v.by0; if (y < 64 || y > H - 50) continue; for (const wx of [70, 110, 150, 180, 200, 215, 225, 232, 238]) { const x = wx * v.K - v.bx0; if (x < 8 || x > 352) continue; aims.push({ kind: x > 300 ? 'view, by the column' : 'view', row, x, y }); } }
  // the sign column's lamps (the column shows while the view is close)
  if (window.__dead != null && P.strip) P.strip.dead = window.__dead;
  const St = P.strip || { x: 340, y: 58, w: 16, h: 20 }; for (let row = 0; row < 16; row++) aims.push({ kind: 'column lamp', row, x: St.x + St.w / 2, y: St.y + row * St.h + St.h / 2 });
  const out = {};
  for (const s of sigmas) for (const a of aims) { const k = a.kind + ' @' + s + 'mm'; out[k] = out[k] || { right: 0, wrong: 0, none: 0, far: 0 };
    for (let j = 0; j < n; j++) { const x = a.x + gauss() * s * MM, y = a.y + gauss() * s * MM; const got = P.rowAt(x, y); const o = out[k];
      if (got === a.row) o.right++; else if (got < 0) o.none++; else { o.wrong++; if (Math.abs(got - a.row) > 1) o.far++; } } }
  return { K: v.K, out, aims: aims.length };
}"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 390, 'height': 844})
    page.goto(f'{base}/games/{os.environ.get("BB_GAME", "black-box")}/index.html?mode=clip&seed=4'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
    if os.environ.get('DEAD'): page.evaluate('(d) => { window.__dead = d; }', int(os.environ['DEAD']))
    r = page.evaluate(JS, [SIG, N]); b.close()
print(f"close-up {r['K']}x, {r['aims']} aims, {N} taps each")
for k, o in sorted(r['out'].items()):
    t = o['right'] + o['wrong'] + o['none']
    print(f"  {k:28s} right {100 * o['right'] / t:5.1f}%  wrong row {100 * o['wrong'] / t:5.1f}% (of which 2+ rows off {100 * o['far'] / t:4.1f}%)  nothing {100 * o['none'] / t:4.1f}%")
