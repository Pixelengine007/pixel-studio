# Hearsay chapter one: the five beats of a night at phone size (390x844 css, 1x), for look.py. usage: hs_beats.py prefix [seed]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
prefix = sys.argv[1]; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 8
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', seed, errors, '')
    page.set_viewport_size({'width': 360, 'height': 640})
    def run(cond, pol='intended', cap=30000):
        page.evaluate("""([cond, pol, cap]) => { const S=window.__studio; const f=S.api.policies[pol]; let i=0; while(!eval(cond) && i<cap && S.api.status().state==='playing'){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } S.setInput({down:false}); S.step(1); }""", [cond, pol, cap])
    def shot(n): page.screenshot(path=f'/home/claude/shots/hs/{prefix}_{n}.png')
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.state='ready'; S.step(2); }"); shot('start')
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.state='playing'; sc.intro=false; S.step(2); }")
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.sel = sc.alive().find(v=>v.state==='home' && sc.houses[v.house].occ.length<2).id; for(let i=0;i<6;i++) S.step(1); }"); shot('day')
    page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.sel=null; S.step(1); }")
    run("S.game.scene.scenes[0].night===1 && S.game.scene.scenes[0].phase==='day' && S.game.scene.scenes[0].left < 2.4", 'intended'); shot('dusk')
    run("S.game.scene.scenes[0].phase==='night' && S.game.scene.scenes[0].knock && S.game.scene.scenes[0].knock.heard && S.game.scene.scenes[0].left > S.game.scene.scenes[0].knock.at - 0.3", 'intended'); shot('knock')
    run("S.game.scene.scenes[0].phase==='morning'", 'intended'); page.evaluate("() => { const S=window.__studio; for(let i=0;i<50;i++) S.step(1); }"); shot('morning')
    print(page.evaluate("() => { const sc=window.__studio.game.scene.scenes[0]; return {H: sc.H, OY: sc.OY, laneY: sc.laneY, houses: sc.houses.slice(0,3).map(h=>[h.x,h.y])}; }"))
    b.close()
print('errors', errors[:3])
