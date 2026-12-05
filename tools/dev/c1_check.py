# chapter one: the picture is drawn in every state (clip mode draws), page errors are counted, and the cost of a frame is measured
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol, seed in [('intended', 3), ('naive', 4), ('slower', 5), ('wild', 6)]:
        page = open_game(b, base, 'hearsay', 'clip', seed, errors, '')
        r = page.evaluate("""(pol) => { const S=window.__studio, sc=S.game.scene.scenes[0]; const r=S.rng(99+S.seed); const f=S.api.policies[pol]||null; let i=0; const t0=performance.now(); let frames=0;
          while(S.api.status().state==='playing' && i<60*240){ let inp={down:false}; if(pol==='wild'){ if(i%4===0){ if(r()<0.5){ const q=sc.v[Math.floor(r()*12)]; inp={down:true,x:q.x,y:q.y}; } else { const h=sc.houses[Math.floor(r()*10)]; inp={down:true,x:h.x,y:h.y}; } } } else inp=f(S.api.observe(),i); S.setInput(inp); S.step(1); i++; frames++; }
          for(let k=0;k<90;k++){ S.setInput({down:false}); S.step(1); frames++; }
          const ms=(performance.now()-t0)/frames; return {state:S.api.status().state, alive:sc.alive().length, night:sc.night, msPerFrame: Math.round(ms*100)/100, frames}; }""", pol)
        print(pol, r)
        page.close()
    b.close()
print('errors', errors[:5])
