# Test players on the fist fight: python3 fight.py <policy,policy> <runs> [level]   (env OFF = another family of seeds; TUNE='{ back: 0.5 }' other numbers for his mind)
# (version 14 on: the same rules for both men, so every rule check is made for both; version 15: a punch on a guard stops there and tires it)
# Every run starts again under our own stepping. Every frame is checked for bad numbers and impossible states.
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); level = sys.argv[3] if len(sys.argv) > 3 else '1'
RUN = """(pol) => {
  const S = window.__studio; S.api.reset(S.seed); S.setInput({ down: false }); S.step(1);
  if (window.__ffTune) { const sc0 = S.game.scene.scenes[0]; Object.assign(sc0.k, (new Function('L', 'K', 'return (' + window.__ffTune + ')'))(sc0.level - 1, sc0.k)); }      // TUNE: other numbers for his mind
  const sc = S.game.scene.scenes[0], A = S.api, bad = []; let f = 0;
  const r = S.rng(S.seed * 7919 + 13);
  const basic = { idle: () => ({ down: false }), hold: () => ({ down: true }), spam: (o, f) => ({ down: f % 2 === 0 }), random: () => ({ down: r() < 0.08, left: r() < 0.3, right: r() < 0.3 }),
    mashguard: (o, f) => ({ block: true, punch: f % 12 === 0 }), slowmash: (o, f) => ({ punch: f % 40 === 0, block: true }),
    wild: (o, f) => { const m = Math.floor(f / (80 + S.seed % 70)) % 4; const w = Math.floor(f / (23 + S.seed % 31)) % 5; return { block: m === 0 ? true : m === 1 ? false : m === 2 ? Math.floor(f / (9 + S.seed % 17)) % 2 === 0 : r() < 0.5, mx: w === 1 ? -1 : w === 3 ? 1 : 0, punch: r() < [0.008, 0.004, 0.03, 0.2][m] }; } };
  const ST = ['guard', 'punch', 'miss', 'hit', 'stun', 'reel', 'windup', 'swing', 'floored', 'ko', 'win'];
  let was = null, holdUntil = 0; const wound = [-1, -1];
  basic.holdmash = (o, f) => { if (f >= holdUntil) holdUntil = f + 1 + Math.floor(r() * 90); return { hold: (holdUntil - f) % 97 > 20 && r() < 0.98, block: r() < 0.6, mx: r() < 0.1 ? -1 : r() < 0.1 ? 1 : 0 }; };
  // Since version 14 the same rules hold for both men, so every check is made for both (a: the man hurt, b: the other).
  const cov = (f) => (f.st === 'guard' && f.block) || f.st === 'reel' || f.st === 'floored';
  while (A.status().state === 'playing' && f < 60 * 240) {
    const inp = (basic[pol] || A.policies[pol])(A.observe(), f); S.setInput(inp); S.step(1); f++;
    const P = sc.p, E = sc.e, men = [P, E];
    if (was) {
      men.forEach((a, i) => {
        const b = men[1 - i], wa = was.m[i], wb = was.m[1 - i], who = i ? 'he' : 'you';
        if (a.hp > wa.hp) bad.push('health went up');
        if (a.hp < wa.hp) {
          // a blow comes only from a punch or a big punch of the other man that was on its way
          if (wb.st !== 'punch' && wb.st !== 'swing') bad.push(who + ' hurt while the other was ' + wb.st);
          // through a guard only the big punch (it breaks it), or a punch thrown while the man was still open (he covered up as it came)
          if (wa.cov && wb.st === 'punch' && !wb.saw) bad.push('a quick punch went through ' + (i ? 'his' : 'your') + ' guard (' + wa.st + ')');
          if (wa.gap > 95.5) bad.push('a blow landed from ' + wa.gap.toFixed(1) + ' away');
        }
        if (a.block && a.st !== 'guard') bad.push(who + ': guard up while ' + a.st);
        if (a.spent && a.block) bad.push(who + ': a spent guard is up');
        if (!(a.g >= 0 && a.g <= 1)) bad.push(who + ': guard ' + a.g);
        // version 15: a punch stopped on a guard tires it (by 0.12, less what a moment's rest gives back) and leaves the man who threw it in his punch
        if (a.guardT !== wa.guardT && wa.st === 'guard' && wa.block) {
          if (!(a.spent || wa.g - a.g >= 0.11)) bad.push(who + ': a punch on the guard did not tire it (' + wa.g.toFixed(2) + ' -> ' + a.g.toFixed(2) + ')');
          if (wb.st === 'punch' && b.st !== 'punch' && b.st !== 'guard' && b.st !== 'hit' && b.st !== 'reel' && b.st !== 'stun') bad.push('a punch on a guard left the puncher ' + b.st);
        }
        if (a.st === 'windup' && wa.st !== 'windup') wound[i] = sc.t;
        if (a.st === 'swing' && wa.st === 'windup' && sc.t - wound[i] < 0.4 - 0.02) bad.push(who + ': a big punch let go after only ' + (sc.t - wound[i]).toFixed(2) + ' s');
      });
    }
    was = { m: men.map((a) => ({ hp: a.hp, st: a.st, t: a.t, saw: a.saw, block: a.block, cov: cov(a), gap: E.pos - P.pos, guardT: a.guardT, g: a.g })) };
    if (!isFinite(P.pos + P.vel + E.pos + E.vel + P.hp + E.hp + sc.t + P.t + E.t + P.g + E.g)) bad.push('NaN');
    if (ST.indexOf(P.st) < 0 || ST.indexOf(E.st) < 0) bad.push('state ' + P.st + '/' + E.st);
    if (Math.abs(P.pos) > 96.01 || Math.abs(E.pos) > 96.01) bad.push('off the screen ' + P.pos.toFixed(1) + ' ' + E.pos.toFixed(1));
    if (E.pos - P.pos < 69.9 && sc.state === 'playing') bad.push('inside each other ' + (E.pos - P.pos).toFixed(1));
    if (sc.fx.length > 30) bad.push('fx grow');
    if (bad.length > 5) break;
  }
  return { state: A.status().state, t: +sc.t.toFixed(1), hp: sc.p.hp, ehp: sc.e.hp, blocks: sc.blocks, bounced: sc.bounced, cuts: sc.cuts, broken: sc.broken, cutYou: sc.cutYou, breaks: sc.breaks, dodged: sc.dodged, air: sc.air, bad: bad.slice(0, 3) };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = open_game(b, base, 'fist-fight', 'bot', seed, errors, 'level=' + level)
            if os.environ.get('TUNE'): page.evaluate('(t) => { window.__ffTune = t; }', os.environ['TUNE'])
            res.append(page.evaluate(RUN, pol)); page.close()
        won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in res); hp = sorted(r['hp'] for r in won) or [0]
        med = lambda k: sorted(r[k] for r in res)[len(res) // 2]
        print(f"{pol:10s} won {len(won):3d}/{runs}  time {ts[0]}-{ts[len(ts)//2]}-{ts[-1]}s  health left {hp[0]}-{hp[len(hp)//2]}-{hp[-1]}  his (median) {med('ehp')}  blocks {med('blocks')} bounced {med('bounced')} cut off {med('cuts')} broken {med('broken')} his cut {med('cutYou')} your breaks {med('breaks')} he missed {med('dodged')} you missed {med('air')}  other: {set(r['state'] for r in res) - {'won'}}  bad: {[r['bad'] for r in res if r['bad']][:2]}")
    b.close()
print('errors', sorted(set(errors))[:5])
