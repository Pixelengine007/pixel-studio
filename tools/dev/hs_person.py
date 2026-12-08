# Hearsay: person-like test players that drive the game through real taps, without touching game.js.
#  newbie : looks at the village like a newcomer: takes the first villager without a roof (top-left first), sends them to the nearest
#           house where one person sleeps alone and there is no feud (else an empty house); never plans swaps, never minds the forest edge.
#           Thinks THINK seconds between moves, taps the house half a second after the villager.
#  edgey  : newbie who also keeps a new pair out of the house nearest the forest when there is another choice.
# usage: hs_person.py players runs [think seconds]   -> wins, survivors, and why people died (alone / outside / opened the door)
import sys, os, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
GAME = os.environ.get('HS_GAME', 'hearsay'); RESV = int(os.environ.get('HS_RES', '1'))
players = sys.argv[1].split(','); runs = int(sys.argv[2]); think = float(sys.argv[3]) if len(sys.argv) > 3 else 1.6
JS = """([kind, think, RESV]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0]; let i = 0, wait = 30, step = 0, cur = null; const why = { ALONE: 0, OUTSIDE: 0, OPENED: 0 }; let moves = 0, refusals = 0;
  const loose = () => sc.alive().filter((p) => p.state === 'out' || (p.state === 'home' && sc.houses[p.house].occ.length < 2));
  const choose = () => {
    for (const p of loose().sort((a, c) => a.y - c.y || a.x - c.x)) {
      const cands = sc.houses.filter((h) => h.id !== p.house && h.occ.length === 1 && !sc.hasFeud(p.id, h.occ[0].id) && !sc.v.some((q) => q.state === 'walk' && q.target === h.id));
      let pool = cands.length ? cands : sc.houses.filter((h) => h.occ.length === 0 && !sc.v.some((q) => q.state === 'walk' && q.target === h.id));
      if (!pool.length) continue;
      pool = pool.slice().sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y));
      // edgey: a new pair is not made in the house the knock would go to, if any other house will do
      if (kind === 'edgey' && pool.length > 1) { const edge = sc.knockTarget(); if (edge && pool[0].id === edge.id) pool.push(pool.shift()); }
      const h = pool[0];
      if (p.state === 'home' && sc.houses[p.house].occ.length === 1 && h.occ.length === 0) continue;   // moving a lone sleeper into an empty house changes nothing
      return [p, h];
    }
    return null;
  };
  let lastLog = 0, lastNight = 0;
  while (S.api.status().state === 'playing' && i < 60 * 260) {
    let inp = { down: false };
    if (sc.phase === 'morning') { if (i % 20 === 0) inp = { down: true, x: 180 * RESV, y: 30 * RESV }; }
    else if (sc.phase === 'day') {
      if (wait > 0) wait--;
      else if (step === 0) { cur = choose(); if (cur) { inp = { down: true, x: cur[0].x * RESV, y: cur[0].y * RESV }; step = 1; wait = 30; } else wait = 20; }
      else { inp = { down: true, x: cur[1].x * RESV, y: cur[1].y * RESV }; step = 0; moves++; wait = Math.round(think * 60); }
    }
    if (sc.phase === 'night' && sc.night !== lastNight) { lastNight = sc.night; sc.takenNow.forEach((p) => { why[p.why || 'OPENED']++; }); step = 0; }
    S.setInput(inp); S.step(1); i++;
    for (; lastLog < sc.log.length; lastLog++) if (sc.log[lastLog][0] === 'full' || sc.log[lastLog][0] === 'refused') refusals++;
  }
  return { state: S.api.status().state, alive: sc.alive().length, night: sc.night, why, moves, refusals };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for kind in players:
        tot = collections.Counter(); alive = []; wins = 0; mv = 0; rf = 0; nights = []
        for seed in range(1, runs + 1):
            page = open_game(b, base, GAME, 'bot', seed, errors, '')
            r = page.evaluate(JS, [kind, think, RESV]); page.close()
            wins += r['state'] == 'won'; alive.append(r['alive']); tot.update(r['why']); mv += r['moves']; rf += r['refusals']
            if r['state'] != 'won': nights.append(r['night'])
        print(f"{kind:7s} think {think}s: wins {wins}/{runs}  survivors {sorted(alive)}  died: {dict(tot)}  lost on night {sorted(nights)}  moves/run {mv / runs:.1f}  refused/run {rf / runs:.2f}")
    b.close()
print('errors', errors[:3])
