# Fist Fight, version 14 on ("the same moves, rules and strength for both"; version 15: a punch on a guard just stops there): many fights by test players (rules only, nothing drawn)
# and what happened in them, per fight number: who won, how long it took, health left, and what each man did to the other.
# usage: python3 tools/dev/fighteq.py <player,player> <fights> [levels, e.g. 1,2,3] [detail]
#   players: the game's own (intended, person30, turtle ...) and people made here from the game's own mind (S.api.mind):
#     h25, h35, h50 ...  : sees what he does after about 0.25 / 0.35 / 0.50 s (a new draw for every change, spread 0.07 s)
#     add letters: d = steps back from the big punch instead of hitting it first, s = taps slowly, i = impatient (has a go at his guard),
#                  b = uses the big punch, h = rests a tired guard where he stands, l = forgets his guard now and then, m = one tap more
#   env TUNE='{ react: 0.4 }' tries other numbers for his mind in every fight (L: fight - 1, K: his mind as the game made it); OFF = another family of seeds
import sys, os, json, statistics
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); levels = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '1').split(',')]; DETAIL = len(sys.argv) > 4
RUN = """([pol, seeds, tune]) => {
  const S = window.__studio, out = [];
  const mk = (name, seed) => { const m = /^h(\\d+)([a-z]*)$/.exec(name); if (!m) return null; const o = {}; for (const c of m[2]) o[c] = true; return S.api.mind(+m[1] / 100, o, seed); };
  for (const seed of seeds) {
    S.api.reset(seed); S.setInput({}); S.step(1);
    const sc = S.game.scene.scenes[0], A = S.api, P = sc.p, E = sc.e;
    if (tune) Object.assign(sc.k, (new Function('L', 'K', 'return (' + tune + ')'))(sc.level - 1, sc.k));
    const pf = mk(pol, seed) || A.policies[pol];
    const R = { hisLanded: 0, yourLanded: 0, hisBlocked: 0, yourBlocked: 0, hisBig: 0, yourBig: 0, hisBreaks: 0, hisClean: 0, yourBreaks: 0, yourClean: 0, hisCut: 0, yourCut: 0, hisMiss: 0, yourMiss: 0, spentYou: 0, spentHim: 0, guardYou: 0, n: 0 };
    let pS = P.st, eS = E.st, php = P.hp, ehp = E.hp, f = 0, pSp = false, eSp = false, pW = false, eW = false, pG = P.guardT, eG = E.guardT;
    while (A.status().state === 'playing' && f < 60 * 180) {
      S.setInput(pf(A.observe(), f)); S.step(1); f++;
      if (P.hp < php) R.hisLanded++; if (E.hp < ehp) R.yourLanded++;
      if (E.guardT !== eG) R.yourBlocked++; if (P.guardT !== pG) R.hisBlocked++;      // (a punch stopped on a guard)
      if (P.st === 'miss' && pS !== 'miss') R.yourMiss++; if (E.st === 'miss' && eS !== 'miss') R.hisMiss++;
      if (E.st === 'windup' && eS !== 'windup') R.hisBig++; if (P.st === 'windup' && pS !== 'windup') R.yourBig++;
      if (P.spent && !pSp) R.spentYou++; if (E.spent && !eSp) R.spentHim++;
      R.guardYou += P.st === 'guard' && P.block ? 1 : 0; R.n++;
      pS = P.st; eS = E.st; php = P.hp; ehp = E.hp; pSp = P.spent; eSp = E.spent; pG = P.guardT; eG = E.guardT;
    }
    R.hisBreaks = sc.broken; R.yourBreaks = sc.breaks; R.hisCut = sc.cutYou; R.yourCut = sc.cuts; R.downHits = sc.downHits; R.inPunch = sc.inPunch || 0; R.eInPunch = sc.eInPunch || 0;
    out.push({ seed, state: A.status().state, t: sc.t, php: P.hp, ehp: E.hp, R });
  }
  return out;
}"""
off = int(os.environ.get('OFF', '0')); tune = os.environ.get('TUNE', '')
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for lv in levels:
        page = open_game(b, base, 'fist-fight', 'bot', 1, errors, 'level=%d' % lv)
        for pol in pols:
            res = page.evaluate(RUN, [pol, [1000 * off + 100 * lv + i + 1 for i in range(runs)], tune])
            won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in res)
            med = lambda k: statistics.median(r['R'][k] for r in res)
            mean = lambda k: sum(r['R'][k] for r in res) / len(res)
            hp = sorted(r['php'] for r in won)
            print(f"fight {lv:2d} {pol:9s} won {len(won):3d}/{runs}  time {ts[len(ts)//2]:5.1f}s  left {hp[len(hp)//2] if hp else '-':>3}  "
                  f"blows you/him {mean('yourLanded'):4.1f}/{mean('hisLanded'):4.1f}  blocked by him/you {mean('yourBlocked'):3.1f}/{mean('hisBlocked'):3.1f}  "
                  f"big you/him {mean('yourBig'):3.1f}/{mean('hisBig'):3.1f}  cut you/him {mean('hisCut'):3.1f}/{mean('yourCut'):3.1f}  breaks of you/him {mean('hisBreaks'):3.1f}/{mean('yourBreaks'):3.1f}  "
                  f"miss you/him {mean('yourMiss'):3.1f}/{mean('hisMiss'):3.1f}  spent you/him {mean('spentYou'):3.1f}/{mean('spentHim'):3.1f}  hit guard-down {mean('downHits'):3.1f}  hit mid-punch you/him {mean('inPunch'):3.1f}/{mean('eInPunch'):3.1f}  guard up {100 * sum(r['R']['guardYou'] for r in res) / max(1, sum(r['R']['n'] for r in res)):3.0f}%", flush=True)
            if DETAIL:
                for r in res: print('   ', r['seed'], r['state'], round(r['t'], 1), r['php'], r['ehp'], json.dumps(r['R']))
        page.close()
    b.close()
if errors: print('PAGE ERRORS', errors[:5])
