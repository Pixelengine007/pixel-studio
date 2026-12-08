# Hearsay chapter one: it, seen at night (version 14). Full-size frames of a night where some sleep alone, and of a knock night,
# plus crops around it at 3x, to judge the figure as a drawing and at thumbnail size.
# usage: hs_it.py [seed] [tag]  -> /home/claude/shots/hs/it_<tag>_*.png
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 9
tag = sys.argv[2] if len(sys.argv) > 2 else 'new'
errors = []
OUT = '/home/claude/shots/hs/'
def sheet(frames, name, scale=1):
    w, h = frames[0].size; cols = min(len(frames), 6); rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGB', (cols * (w * scale + 3), rows * (h * scale + 3)), (30, 30, 36))
    for i, f in enumerate(frames): out.paste(f.resize((w * scale, h * scale), Image.NEAREST), ((i % cols) * (w * scale + 3), (i // cols) * (h * scale + 3)))
    out.save(OUT + f'it_{tag}_{name}.png'); print(name, out.size)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', seed, errors, '')
    page.set_viewport_size({'width': 360, 'height': 640})
    grab = lambda: Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    ev = lambda js: page.evaluate(js)
    # a night with people alone: the first night, nobody moved
    ev("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; let i=0; while(sc.phase!=='night' && i<4000){ S.setInput({down:false}); S.step(1); i++; } }")
    full = []
    for i in range(12): full.append(grab()); ev("() => window.__studio.step(24)")
    sheet([f.resize((180, 320)) for f in full], 'alone_half')
    sheet(full[1:7], 'alone_full')
    # the start screen and a lost week
    page2 = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page2.set_viewport_size({'width': 360, 'height': 640}); page = page2
    grab = lambda: Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    ev = lambda js: page.evaluate(js)
    ev("() => window.__studio.step(30)"); title = grab()
    ev("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; let i=0; while(sc.state==='playing' && i<30000){ S.setInput({down:false}); S.step(1); i++; } S.step(200); }")
    lost = grab()
    sheet([title, lost], 'title_lost')
    # a knock night: the intended policy pairs everyone; wait for a night with a knock
    page3 = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page3.set_viewport_size({'width': 360, 'height': 640}); page = page3
    grab = lambda: Image.open(io.BytesIO(page.screenshot())).convert('RGB')
    ev = lambda js: page.evaluate(js)
    ok = ev("""() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; const f=S.api.policies.intended; let i=0;
      while(!(sc.phase==='night' && sc.knock) && i<60000 && S.api.status().state==='playing'){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } S.setInput({down:false}); return !!sc.knock; }""")
    print('knock night', ok)
    kn = []
    for i in range(14): kn.append(grab()); ev("() => window.__studio.step(20)")
    sheet([f.resize((180, 320)) for f in kn], 'knock_half')
    kh = ev("() => { const sc=window.__studio.game.scene.scenes[0]; return null; }")
    sheet(kn[2:8], 'knock_full')
    b.close()
print('errors', errors[:3])
