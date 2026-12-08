# Hearsay chapter one: film strips of the moving beats (frames every few steps, side by side), to judge motion as motion.
# usage: hs_strip.py [seed]  -> /home/claude/shots/hs/strip_<beat>.png
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 8
errors = []
def strip(frames, name, scale=1):
    w, h = frames[0].size; cols = min(len(frames), 8); rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGB', (cols * (w * scale + 3), rows * (h * scale + 3)), (30, 30, 36))
    for i, f in enumerate(frames): out.paste(f.resize((w * scale, h * scale), Image.NEAREST), ((i % cols) * (w * scale + 3), (i // cols) * (h * scale + 3)))
    out.save(f'/home/claude/shots/hs/strip_{name}.png'); print(name, out.size, len(frames), 'frames')
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', seed, errors, '')
    page.set_viewport_size({'width': 360, 'height': 640})
    def grab(box=None):
        img = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
        return img.crop(box) if box else img
    def step(n): page.evaluate(f"() => window.__studio.step({n})")
    def run(cond, pol='intended', cap=30000):
        page.evaluate("""([cond, pol, cap]) => { const S=window.__studio; const f=S.api.policies[pol]; let i=0; while(!eval(cond) && i<cap && S.api.status().state==='playing'){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } S.setInput({down:false}); S.step(1); }""", [cond, pol, cap])
    ev = lambda js: page.evaluate(js)
    ev("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; S.step(3); }")
    # 1. pick a villager in the top row and send them to the bottom house: the hop, the step out of the door, the walk along lane and corridor
    info = ev("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; const p=sc.alive().find(v=>v.state==='home' && sc.houses[v.house].row===0); const h=sc.houses[9]; sc.tap(p.x, p.y); return [p.id, p.x, p.y, h.x, h.y]; }")
    fr = []
    for i in range(6): fr.append(grab((int(info[1]) - 40, int(info[2]) - 40, int(info[1]) + 40, int(info[2]) + 30))); step(2)
    ev(f"() => {{ const S=window.__studio, sc=S.game.scene.scenes[0]; sc.tap({info[3]}, {info[4]}); }}")
    for i in range(16):
        pos = ev(f"() => {{ const p=window.__studio.game.scene.scenes[0].v[{info[0]}]; return [p.x, p.y, p.state]; }}")
        x, y = int(pos[0]), int(pos[1]); fr.append(grab((max(0, x - 40), max(0, y - 40), min(360, x + 40), min(640, y + 30))).resize((80, 70))); step(5)
    strip(fr, 'walk', 3)
    # 2. a door shut in someone's face: the jolt and the snow off the roof
    ev("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; const full=sc.houses.find(h=>h.occ.length===2 && h.row>0) || sc.houses.find(h=>h.occ.length===2); const o=sc.alive().filter(v=>v.house!==full.id && v.state!=='walk').sort((a,c)=>Math.hypot(a.x-full.x,a.y-full.y)-Math.hypot(c.x-full.x,c.y-full.y))[0]; sc.sel=null; sc.send(o, full); let i=0; while(o.state==='walk' && i<900){ S.step(1); i++; } window.__full = full.id; }")
    hid = ev("() => window.__full"); hx, hy = ev(f"() => [window.__studio.game.scene.scenes[0].houses[{hid}].x, window.__studio.game.scene.scenes[0].houses[{hid}].y]")
    fr = []
    for i in range(16): fr.append(grab((int(hx) - 60, int(hy) - 55, int(hx) + 60, int(hy) + 60))); step(2)
    strip(fr, 'refused', 2)
    # 3. the colour script of a day: frames at even steps of the clock to dusk
    run("S.game.scene.scenes[0].phase==='day' && S.game.scene.scenes[0].night===1", 'intended')
    fr = []
    for i in range(10):
        fr.append(grab().resize((180, 320))); run(f"S.game.scene.scenes[0].left < {16.5 - (i + 1) * 1.65} || S.game.scene.scenes[0].phase!=='day'", 'intended')
    strip(fr, 'day', 1)
    # 4. night: dusk falling, the knock, the taken
    fr = []
    for i in range(16): fr.append(grab().resize((180, 320))); step(21)
    strip(fr, 'night', 1)
    # 5. the knock up close, every 2 frames around the moment it is heard
    run("S.game.scene.scenes[0].phase==='day'", 'intended'); run("S.game.scene.scenes[0].phase==='night' && S.game.scene.scenes[0].knock && S.game.scene.scenes[0].left < S.game.scene.scenes[0].knock.at + 1.5", 'intended')
    kh = ev("() => { const sc=window.__studio.game.scene.scenes[0]; const h=sc.houses[sc.knock.house]; return [h.x, h.y]; }")
    fr = []
    for i in range(24): fr.append(grab((max(0, int(kh[0]) - 90), max(0, int(kh[1]) - 110), min(360, int(kh[0]) + 90), min(640, int(kh[1]) + 70)))); step(5)
    strip(fr, 'knock', 1)
    # 6. morning into day
    run("S.game.scene.scenes[0].phase==='morning'", 'naive')
    fr = []
    for i in range(12): fr.append(grab().resize((180, 320))); step(30) if i < 6 else (ev("() => { const S=window.__studio; S.setInput({down:true, x:180, y:600}); S.step(1); S.setInput({down:false}); S.step(1); }") if i == 6 else step(30))
    strip(fr, 'dawn', 1)
    # 7. a night where the lonely are taken: a trail to each of their doors, each arriving as it takes them; then the morning with the prints
    page2 = open_game(b, base, 'hearsay', 'clip', seed + 1, errors, ''); page2.set_viewport_size({'width': 360, 'height': 640}); page = page2
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; let i=0; while(sc.phase!=='night' && i<4000){ S.setInput({down:false}); S.step(1); i++; } }")
    fr = []
    for i in range(12): fr.append(grab().resize((180, 320))); step(28)
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; let i=0; while(sc.phase!=='morning' && i<4000){ S.step(1); i++; } S.step(60); }")
    fr.append(grab().resize((180, 320)))
    page.evaluate("() => { const S=window.__studio; S.setInput({down:true,x:180,y:600}); S.step(1); S.setInput({down:false}); S.step(40); }"); fr.append(grab().resize((180, 320)))
    page.evaluate("() => { const S=window.__studio; S.step(200); }"); fr.append(grab().resize((180, 320)))
    strip(fr, 'lonely', 1)
    b.close()
print('errors', errors[:3])
