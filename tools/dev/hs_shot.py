# Hearsay chapter one: staged pictures at a screen size. usage: hs_shot.py W H prefix [stages]
# stages: start, day, sel, paired, evening, night, knock, morning, end
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
W, H, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
stages = sys.argv[4].split(',') if len(sys.argv) > 4 else ['start', 'day', 'sel', 'paired', 'evening', 'night', 'knock', 'morning', 'end']
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', 8, errors, f'&w={W}&h={H}')
    page.set_viewport_size({'width': W, 'height': H})
    def run(cond, pol='intended', cap=30000):
        page.evaluate("""([cond, pol, cap]) => { const S=window.__studio; const f=S.api.policies[pol]; let i=0; while(!eval(cond) && i<cap && S.api.status().state==='playing'){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } S.setInput({down:false}); S.step(1); }""", [cond, pol, cap])
    def shot(name): page.screenshot(path=f'/home/claude/shots/hs/{prefix}_{name}.png')
    for st in stages:
        if st == 'start': page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.state='ready'; S.step(2); }"); shot(st); page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.state='playing'; S.step(2); }")
        elif st == 'day': page.evaluate("() => { const S=window.__studio; for(let i=0;i<12;i++) S.step(1); }"); shot(st)
        elif st == 'sel': page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.intro=false; sc.sel = sc.alive().find(v=>v.state==='home' && sc.houses[v.house].occ.length<2).id; S.step(1); }"); shot(st); page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.sel=null; S.step(1); }")
        elif st == 'paired': run("S.game.scene.scenes[0].left < 11", 'intended'); shot(st)
        elif st == 'evening': run("S.game.scene.scenes[0].left < 2.5", 'intended'); shot(st)
        elif st == 'night': run("S.game.scene.scenes[0].phase==='night' && S.game.scene.scenes[0].left < 4.6", 'intended'); shot(st)
        elif st == 'knock': run("S.game.scene.scenes[0].phase==='night' && S.game.scene.scenes[0].knock && S.game.scene.scenes[0].knock.heard && S.game.scene.scenes[0].left > S.game.scene.scenes[0].knock.at - 0.25", 'intended'); shot(st)
        elif st == 'morning': run("S.game.scene.scenes[0].phase==='morning'", 'intended'); page.evaluate("() => { const S=window.__studio; for(let i=0;i<50;i++) S.step(1); }"); shot(st)
        elif st == 'end': page.evaluate("""() => { const S=window.__studio, sc=S.game.scene.scenes[0]; sc.dead=['HENDRIK','GERRIT','MARTA']; sc.v.forEach((v,i)=>{ if(i<3) v.alive=false; }); sc.finish(false); sc.endT=2; S.step(1); }"""); shot(st)
    b.close()
print('errors', errors[:4])
