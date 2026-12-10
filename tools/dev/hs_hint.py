# Hearsay chapter one: the hand on the first day (version 19), with real taps. usage: hs_hint.py [tag] [seed]
#   -> /home/claude/shots/hs/<tag>_hint.png (sheet) and <tag>_hint<i>.png. Frames: the hand showing the first move (5 frames),
#   the chosen one tapped (the hand at the house), the house tapped (walking), 3.6 s later with no tap (the next move shown).
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
tag = sys.argv[1] if len(sys.argv) > 1 else 'h'; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 8
OUT = '/home/claude/shots/hs/'; errors = []; shots = []; notes = []
TAP = """([x, y]) => { const S = window.__studio; S.setInput({ down: true, x, y }); S.step(1); S.setInput({ down: false }); S.step(1); }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
    page.evaluate("() => { window.__studio.setInput({ down: false }); }")
    grab = lambda: shots.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
    m = page.evaluate("() => window.HSPixel.teach(window.__studio.game.scene.scenes[0])"); notes.append(('teach', m))
    for st in (12, 24, 24, 24, 24):
        page.evaluate(f"() => window.__studio.step({st})"); grab()
    sc = "window.__studio.game.scene.scenes[0]"
    xy = page.evaluate(f"() => {{ const p = {sc}.v[{m['s']}]; return [p.x, p.y]; }}")
    page.evaluate(TAP, xy); page.evaluate("() => window.__studio.step(20)"); grab()
    notes.append(('sel', page.evaluate(f"() => {sc}.sel")))
    page.evaluate(TAP, [m['tip'][0], m['tip'][1]]); page.evaluate("() => window.__studio.step(30)"); grab()
    notes.append(('log', page.evaluate(f"() => {sc}.log.slice(-2)")))
    page.evaluate("() => window.__studio.step(150)"); grab()
    page.evaluate("() => window.__studio.step(40)"); grab()
    notes.append(('next', page.evaluate(f"() => window.HSPixel.teach({sc})")))
    o = Image.new('RGB', (len(shots) * 183, 320), (30, 30, 36))
    for i, s in enumerate(shots): s.save(OUT + f'{tag}_hint{i}.png'); o.paste(s.resize((180, 320), Image.LANCZOS), (i * 183, 0))
    o.save(OUT + f'{tag}_hint.png'); b.close()
print(notes, 'errors', errors[:3])
