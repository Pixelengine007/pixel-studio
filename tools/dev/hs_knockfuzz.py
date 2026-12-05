# the knock's invariants, checked every frame over whole runs with the planner and with random taps
import sys, os
GAME = os.environ.get('HS_GAME', 'toy-hearsay')
RESV = int(os.environ.get('HS_RES', '2'))      # 2 for the grey toy, 1 for chapter one
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
errors=[]
JS = """([pol, cap, RESV]) => { const S=window.__studio, sc=S.game.scene.scenes[0]; const r=S.rng(777+S.seed); const f=S.api.policies[pol]; let i=0; const faults={}; const add=(k)=>{faults[k]=(faults[k]||0)+1;};
  let lastNight=0, refusals=0, knocks=0, stills=0, opened=0;
  while(S.api.status().state==='playing' && i<cap){
    let inp = {down:false};
    if (pol==='wild') { if(i%4===0){ if(r()<0.5){ const q=sc.v[Math.floor(r()*12)]; inp={down:true,x:q.x*RESV,y:q.y*RESV}; } else { const h=sc.houses[Math.floor(r()*10)]; inp={down:true,x:h.x*RESV,y:h.y*RESV}; } } }
    else inp = f(S.api.observe(), i);
    S.setInput(inp); S.step(1); i++;
    // at the moment of dusk: the knock only when nobody is alone, at the nearest occupied house, victim from that house, never an old pair
    if (sc.phase==='night' && sc.night!==lastNight) { lastNight=sc.night; const alone=sc.alive().filter(p=>p.state!=='home'||sc.houses[p.house].occ.length<2);
      if (sc.knock) { knocks++; if (alone.length) add('knock while someone alone'); const t=sc.knockTarget(); if (t.id!==sc.knock.house) add('knock not at nearest');
        const h=sc.houses[sc.knock.house]; const old=(sc.slept[sc.key(h.occ[0].id,h.occ[1].id)]||0)>0; if (old!==sc.knock.settled) add('settled flag wrong'); if (old && sc.knock.victim) add('old pair loses'); if (!old && !sc.knock.victim) add('new pair spared'); if (sc.knock.victim && !h.occ.includes(sc.knock.victim)) add('victim not in house'); if (sc.knock.settled) stills++; else opened++; }
      else if (!alone.length && sc.alive().length) add('no knock though nobody alone'); }
    if (sc.log.length && (sc.log[sc.log.length-1][0]==='full'||sc.log[sc.log.length-1][0]==='refused')) { refusals++; sc.log.pop(); }
    sc.houses.forEach(h=>{ if(h.occ.length>2) add('occ>2'); if(h.occ.length===2 && sc.hasFeud(h.occ[0].id,h.occ[1].id) && sc.phase==='day') add('feud pair sharing'); });
    sc.v.forEach(q=>{ if(!q.alive) return; if(q.state==='home' && (q.house===null||!sc.houses[q.house].occ.includes(q))) add('home mismatch'); if(q.state!=='home' && q.house!==null) add('out with house'); });
  }
  return {state:S.api.status().state, alive: sc.alive().length, night: sc.night, faults, refusals, knocks, stills, opened}; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol, runs in [('intended', 48), ('slow', 12), ('wild', 12)]:
        tot = {'faults': {}, 'refusals': 0, 'knocks': 0, 'stills': 0, 'opened': 0, 'wins': 0, 'alive': []}
        for seed in range(1, runs+1):
            page = open_game(b, base, GAME, 'bot', seed, errors, '')
            r = page.evaluate(JS, [pol, 60*240, RESV])
            for k, v in r['faults'].items(): tot['faults'][k] = tot['faults'].get(k, 0) + v
            tot['refusals'] += r['refusals']; tot['knocks'] += r['knocks']; tot['stills'] += r['stills']; tot['opened'] += r['opened']; tot['wins'] += r['state']=='won'; tot['alive'].append(r['alive'])
            page.close()
        print(pol, runs, 'runs | wins', tot['wins'], '| faults', tot['faults'], '| refusals', tot['refusals'], '| knocks', tot['knocks'], 'kept still', tot['stills'], 'opened', tot['opened'], '| alive', sorted(tot['alive']))
    b.close()
print('errors', errors[:3])
