# Hearsay chapter one: the first day's warning and the mornings (the hearsay), shot at 360x640.
# usage: hs_morn.py [tag] [frames-into-the-morning]  -> /home/claude/shots/hs/<tag>_morn.png (sheet) and <tag>_m<i>.png
# intended player: first day, mornings 1, 4 and 6 (knock, more quarrels); naive player: mornings 1 and 2 (people taken)
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
tag = sys.argv[1] if len(sys.argv) > 1 else 'm'; into = int(sys.argv[2]) if len(sys.argv) > 2 else 110
errors = []; OUT = '/home/claude/shots/hs/'; shots = []
PLAY = """([pol, n]) => { const S=window.__studio, sc=S.game.scene.scenes[0]; const f=S.api.policies[pol]; let i=0;
  while(i<90000 && S.api.status().state==='playing' && !(sc.phase==='morning' && sc.night===n)){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; }
  S.setInput({down:false}); return [sc.phase, sc.night, S.api.status().state, sc.news]; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    def grab(page): return Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    page = open_game(b, base, 'hearsay', 'clip', 8, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
    page.evaluate("() => { const S=window.__studio; S.setInput({down:false}); S.step(150); }"); shots.append(grab(page))
    for n in (1, 4, 6):
        print('intended', page.evaluate(PLAY, ['intended', n])); page.evaluate(f"() => window.__studio.step({into})"); shots.append(grab(page))
    page = open_game(b, base, 'hearsay', 'clip', 11, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
    page.evaluate("() => { window.__studio.game.scene.scenes[0].intro = false; }")
    for n in (1, 2):
        print('naive', page.evaluate(PLAY, ['naive', n])); page.evaluate(f"() => window.__studio.step({into})"); shots.append(grab(page))
    o = Image.new('RGB', (len(shots) * 363, 640), (30, 30, 36))
    for i, s in enumerate(shots): o.paste(s, (i * 363, 0)); s.save(OUT + f'{tag}_m{i}.png')
    o.save(OUT + f'{tag}_morn.png'); b.close()
print('errors', errors[:3])
