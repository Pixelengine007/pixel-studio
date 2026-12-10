# Hearsay difficulty: the same week played under other numbers (version 21, 10 Dec). Copies games/hearsay to games/_hstune (removed
# at the end; never commit it), rewrites the numbers in game.js, and plays test players over seeds 1..runs.
# usage: hs_tune.py runs variant,variant,... [player,player,...]
#   variants: 'base' is game.js as it is; the others (V below) replace QUARRELS, FEUDS0 or DAY_LEN in today's game.js with their own
#   numbers ('mid' is what version 21 chose, so on today's file it plays the same as 'base'). Add a variant to try other numbers.
#   players: intended, p30, p36, slow, slower (the game's own planner, taps every 30/36/45/70 frames), quick, expert, careful (the
#   planner played like a person: reading time each morning, time between taps and between moves; HUMANS below), edgey, newbie (greedy
#   person-like players from hs_person.py, 1.6 s a move). Prints wins, survivors at the end, and the night of the lost weeks.
import sys, os, shutil, re, collections, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
REPO = '/home/claude/pixel-studio'; SRC = REPO + '/games/hearsay'; DST = REPO + '/games/_hstune'
runs = int(sys.argv[1]); names = sys.argv[2].split(',')
PLAYERS = sys.argv[3].split(',') if len(sys.argv) > 3 else ['intended', 'p36', 'slower', 'edgey', 'newbie']
V = {
  'base':  {},
  'q1':    {'QUARRELS': '[0, 2, 2, 3, 3, 4, 4, 5]'},
  'q2':    {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4'},
  'd14':   {'DAY': '15 - night'},
  'd12':   {'DAY': '13 - night * 0.8'},
  'q1d14': {'QUARRELS': '[0, 2, 2, 3, 3, 4, 4, 5]', 'DAY': '15 - night'},
  'q2d14': {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '15 - night'},
  'q2d12': {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '13 - night * 0.8'},
  'q2d16': {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '16 - night'},
  'q2d17': {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '17 - night'},
  'q3':    {'QUARRELS': '[0, 2, 3, 4, 4, 5, 5, 6]', 'FEUDS0': '5'},
  'q3d16': {'QUARRELS': '[0, 2, 3, 4, 4, 5, 5, 6]', 'FEUDS0': '5', 'DAY': '16 - night'},
  'q3d17': {'QUARRELS': '[0, 2, 3, 4, 4, 5, 5, 6]', 'FEUDS0': '5', 'DAY': '17 - night'},
  'd16':   {'DAY': '16 - night'},
  'm1':    {'QUARRELS': '[0, 2, 2, 3, 3, 4, 4, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 17, 15, 14, 13, 12, 11][Math.min(7, night)]'},
  'm2':    {'QUARRELS': '[0, 1, 2, 3, 3, 4, 4, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 17, 16, 14, 13, 12, 11][Math.min(7, night)]'},
  'm4':    {'QUARRELS': '[0, 2, 2, 3, 3, 4, 4, 5]', 'FEUDS0': '4'},
  'ls':    {'QUARRELS': '[0, 1, 2, 3, 4, 4, 5, 5]', 'DAY': '[0, 18, 17, 16, 14, 12, 11, 10][Math.min(7, night)]'},
  'ls2':   {'QUARRELS': '[0, 1, 2, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 17, 16, 14, 12, 11, 10][Math.min(7, night)]'},
  'ls3':   {'QUARRELS': '[0, 1, 2, 3, 4, 5, 5, 6]', 'DAY': '[0, 18, 17, 16, 14, 12, 11, 10][Math.min(7, night)]'},
  'mid':   {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 17, 16, 15, 13, 12, 11][Math.min(7, night)]'},
  'mid2':  {'QUARRELS': '[0, 1, 2, 3, 4, 4, 5, 5]', 'DAY': '[0, 18, 17, 16, 15, 13, 12, 11][Math.min(7, night)]'},
  'r1':    {'QUARRELS': '[0, 2, 2, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 16, 14, 12, 11, 10, 9][Math.min(7, night)]'},
  'r2':    {'QUARRELS': '[0, 2, 3, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 16, 14, 13, 12, 11, 10][Math.min(7, night)]'},
  'r3':    {'QUARRELS': '[0, 1, 2, 3, 4, 4, 5, 5]', 'FEUDS0': '4', 'DAY': '[0, 18, 17, 15, 13, 11, 10, 9][Math.min(7, night)]'},
}
def make(v):
    if os.path.exists(DST): shutil.rmtree(DST)
    shutil.copytree(SRC, DST)
    g = open(DST + '/game.js').read()
    if 'QUARRELS' in v: g, n = re.subn(r"const QUARRELS = \[[^\]]*\];", f"const QUARRELS = {v['QUARRELS']};", g); assert n == 1
    if 'FEUDS0' in v: g, n = re.subn(r"FEUDS0 = \d+;", f"FEUDS0 = {v['FEUDS0']};", g); assert n == 1
    if 'DAY' in v: g, n = re.subn(r"const DAY_LEN = \(night\) => [^;]*;", f"const DAY_LEN = (night) => {v['DAY']};", g); assert n == 1
    open(DST + '/game.js', 'w').write(g)
PLAN = """(pol) => { const S = window.__studio, sc = S.game.scene.scenes[0], f = S.api.policies[pol]; let i = 0;
  while (i < 60 * 300 && S.api.status().state === 'playing') { S.setInput(f(S.api.observe(), i)); S.step(1); i++; }
  const why = {}; sc.log.forEach(() => 0);
  return { state: S.api.status().state, alive: sc.alive().length, night: sc.night }; }"""
HUMAN = """([think0, pace, extra]) => { const S = window.__studio, sc = S.game.scene.scenes[0]; let i = 0, plan = null, day = -1, step = 0, cool = 0;
  // the planner's moves, made by a person: think0 frames to read the village each morning, pace frames between the two taps of a move,
  // extra frames more before the next move
  while (i < 60 * 300 && S.api.status().state === 'playing') {
    let inp = { down: false };
    if (sc.phase === 'morning') { if (i % 20 === 0) inp = { down: true, x: 180, y: 20 }; }
    else if (sc.phase === 'day') {
      if (day !== sc.night) { day = sc.night; plan = sc.plan(); step = 0; cool = think0; }
      if (cool > 0) cool--;
      else { const cmd = plan[step];
        if (cmd) { const p = sc.v[cmd[0]], h = sc.houses[cmd[1]];
          if (!p.alive || p.target === h.id || (p.house === h.id && p.state === 'home')) step++;
          else if (sc.sel !== p.id) { inp = { down: true, x: p.x, y: p.y }; cool = pace; }
          else { inp = { down: true, x: h.x, y: h.y }; step++; cool = pace + extra; } } }
    }
    S.setInput(inp); S.step(1); i++;
  }
  return { state: S.api.status().state, alive: sc.alive().length, night: sc.night }; }"""
HUMANS = { 'expert': [120, 36, 24], 'careful': [180, 45, 36], 'quick': [60, 30, 12] }
PERSON = open(REPO + '/tools/dev/hs_person.py').read().split('JS = """', 1)[1].split('"""', 1)[0]
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for name in names:
        make(V[name]); out = []
        for pl in PLAYERS:
            wins = 0; alive = []; lostOn = []
            for seed in range(1, runs + 1):
                page = open_game(b, base, '_hstune', 'bot', seed, errors, '')
                r = page.evaluate(HUMAN, HUMANS[pl]) if pl in HUMANS else page.evaluate(PLAN, pl) if pl not in ('newbie', 'edgey') else page.evaluate(PERSON, [pl, 1.6, 1])
                page.close(); wins += r['state'] == 'won'; alive.append(r['alive'])
                if r['state'] != 'won': lostOn.append(r['night'])
            out.append(f"{pl}: {wins}/{runs} won, {sum(alive)/len(alive):.1f} alive" + (f", lost on night {sum(lostOn)/len(lostOn):.1f}" if lostOn else ''))
        print(f"{name:6s} | " + ' | '.join(out), flush=True)
    b.close()
shutil.rmtree(DST, ignore_errors=True)
print('errors', errors[:3])
