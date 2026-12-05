# error hunt: random taps on villagers and houses, every few frames, for whole runs; the rules are checked every frame
import sys, os
GAME = os.environ.get('HS_GAME', 'toy-hearsay')
RESV = int(os.environ.get('HS_RES', '2'))      # 2 for the grey toy, 1 for chapter one
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
errors=[]
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    bad = 0
    for seed in range(1, 13):
        page = open_game(b, base, GAME, 'bot', seed, errors, '')
        r = page.evaluate("""(RESV) => { const S=window.__studio, sc=S.game.scene.scenes[0]; const r=S.rng(999+S.seed); let i=0; const faults=[]; let sends=0, refusals=0;
          const check=()=>{ sc.houses.forEach(h=>{ if(h.occ.length>2) faults.push('occ>2 '+h.id); h.occ.forEach(q=>{ if(q.house!==h.id||q.state!=='home') faults.push('occ mismatch '+q.letter); }); if(h.occ.length===2 && sc.hasFeud(h.occ[0].id,h.occ[1].id) && sc.phase==='day') faults.push('feud pair sharing '+h.occ[0].letter+h.occ[1].letter); });
            sc.v.forEach(q=>{ if(!q.alive) return; if(q.state==='home'){ if(q.house===null||!sc.houses[q.house].occ.includes(q)) faults.push('home but not in house '+q.letter);} else if(q.house!==null) faults.push('out/walk with house '+q.letter); if(q.state==='walk' && !q.path.length) faults.push('walker without path '+q.letter); if(!(q.x>=0&&q.x<=360&&q.y>=0&&q.y<=sc.H)) faults.push('off screen '+q.letter+' '+q.x+','+q.y); }); };
          while(S.api.status().state==='playing' && i<60*240){ let inp={down:false}; if(i%4===0){ if(r()<0.5){ const q=sc.v[Math.floor(r()*12)]; inp={down:true,x:q.x*RESV,y:q.y*RESV}; } else { const h=sc.houses[Math.floor(r()*10)]; inp={down:true,x:h.x*RESV,y:h.y*RESV}; } } S.setInput(inp); S.step(1); i++; check(); if(faults.length>20) break; }
          const nf={}; faults.forEach(f=>nf[f.split(' ').slice(0,3).join(' ')]=(nf[f.split(' ').slice(0,3).join(' ')]||0)+1);
          return {state:S.api.status().state, alive:sc.alive().length, night:sc.night, faults:nf, sends: sc.log.filter(l=>l[0]==='send').length, refused: sc.log.filter(l=>l[0]==='refused'||l[0]==='full').length}; }""", RESV)
        if r['faults']: bad += 1
        print(seed, r)
        page.close()
    b.close()
print('errors', errors[:3], 'runs with faults', bad)
