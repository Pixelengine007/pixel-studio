# Hearsay chapter one: the last seconds of a day into the night, as a strip of frames at 360x640 (and the frames themselves).
# usage: hs_dusk.py [tag] [day] [policy] -> /home/claude/shots/hs/<tag>_dusk.png, <tag>_d<i>.png
# The player plays until dusk, then stops (so some are still out or alone); frames every 0.4 s from 4.4 s before night.
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
tag = sys.argv[1] if len(sys.argv) > 1 else 'd'; day = int(sys.argv[2]) if len(sys.argv) > 2 else 2; pol = sys.argv[3] if len(sys.argv) > 3 else 'naive'
errors = []; OUT = '/home/claude/shots/hs/'; shots = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = open_game(b, base, 'hearsay', 'clip', 8, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
    r = page.evaluate("""([pol, day]) => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; const f=S.api.policies[pol]; let i=0;
      while(i<90000 && S.api.status().state==='playing' && !(sc.phase==='day' && sc.night===day-1 && sc.left < 4.4)){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; }
      S.setInput({down:false}); return [sc.phase, sc.night, sc.left]; }""", [pol, day])
    print('at', r)
    for k in range(13):
        shots.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB')); page.evaluate("() => window.__studio.step(24)")
    o = Image.new('RGB', (len(shots) * 183, 323), (30, 30, 36))
    for i, s in enumerate(shots): o.paste(s.resize((180, 320)), (i * 183, 0)); s.save(OUT + f'{tag}_d{i}.png')
    o.save(OUT + f'{tag}_dusk.png'); b.close()
print('errors', errors[:3])
