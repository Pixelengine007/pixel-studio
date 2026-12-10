# (VERSION 13 ONLY: its people press version 13's buttons. From version 14 on use tools/dev/fighteq.py; run this one with GAME=<a folder under games/ holding version 13's files>.)
# Fist Fight: how does the fighting play? Many fights by person-like test players (rules only, nothing drawn), and what happened in them:
# who won, how the time was spent (waiting, defending, attacking), what he did and how often, every opening and what it paid, every punch of
# yours that bounced or hit air and why, and every blow you took and whether you could have stopped it.
# usage: python3 tools/dev/fightfeel.py <player,player> <fights> [levels, e.g. 1,2,3] [detail]
#   players: the game's own (intended, person30, turtle ...) and people who react late at random, made here:
#     h35, h45, h60 ...  : sees each thing he does after about 0.35 / 0.45 / 0.60 s (a new draw each time, spread 0.07 s), taps 4-6 times a second
#     add letters: s = taps slowly (2.2-3 a second), m = taps a fourth time after a combo, i = impatient (now and then punches his guard),
#                  d = steps back from the big punch instead of hitting him first.   e.g. h45s, h45m, h60i
#   detail: also prints the lists behind the numbers (bounces by cause, blows taken by cause, openings by kind).
#   env OFF = another family of seeds; BRIEF=1 one line per player and fight; TUNE='{ wind: 0.8 - 0.04 * L }' tries other numbers for
#   the fight's table `k` in game.js (L: fight - 1, K: the table as the game made it), e.g. TUNE='{ lenient: false }' for the rule before 10 Dec.
import sys, os, json, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); levels = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '1').split(',')]; DETAIL = len(sys.argv) > 4
RUN = """([pol, seeds, tune]) => {
  const S = window.__studio, out = [];
  // a random number source of our own (the game's must not be disturbed)
  let rs = 1; const rnd = () => { rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  // A person: answers what he does about `mean` seconds after it happens (a new draw each time, spread 0.07 s). The mind is made up
  // 0.12 s before the thumb comes down, and then the tap comes whatever has happened since. A combo is one burst of taps.
  const human = (mean, o) => (sc) => {
    const P = sc.p, E = sc.e, st = human.st, REACH = sc.num.reach, t = sc.t, D = E.pos - P.pos;
    st.since += 1 / 60; st.idle += 1 / 60;
    const isOpen = ['recoil', 'miss', 'stun', 'hit', 'windup'].includes(E.st);
    if (E.st !== st.was) {
      if (!(st.was === 'windup' && E.st === 'swing')) st.away = false;
      st.was = E.st; st.seenAt = t; st.d = Math.max(0.16, mean + 0.07 * gauss());
      st.pend = E.st === 'recoil' || E.st === 'miss' || E.st === 'windup' || (E.st === 'stun' && st.burst === 0);
    }
    let punch = false, mx = 0, block = true;
    if (st.pend && t - st.seenAt >= st.d - 0.12) {
      st.pend = false;
      if (!(E.st === 'windup' && o.d)) { st.burst = o.m && rnd() < 0.5 ? 4 : 3; st.extra = st.burst === 4; st.nextAt = st.seenAt + st.d; st.first = true; }
    }
    if (st.burst > 0 && t >= st.nextAt) {
      if (P.st !== 'guard' && P.st !== 'punch') st.burst = 0;      // thrown back, or hit: he stops
      else if (st.since >= st.tap) {      // time for the next tap: by now he has seen what the last one did
        if (!st.first && !isOpen && !(st.extra && st.burst === 1)) st.burst = 0;
        else if (D > REACH - 1 && isOpen && !o.nostep) { mx = 1; block = false; }
        else { punch = true; st.burst -= 1; st.first = false; }
      }
    }
    // stepping back: the thumb needs a moment more to slide (0.08 s), and keeps going until the big punch has come
    if (o.d && ((t - st.seenAt >= st.d + 0.08 && E.st === 'windup') || (st.away && E.st === 'swing' && !E.done))) { st.away = true; mx = -1; block = false; punch = false; }
    if (o.i && E.st === 'guard' && P.st === 'guard' && st.idle > 1.2 && rnd() < 0.02) punch = true;      // impatient: has a go at his guard
    if (punch) { st.since = 0; st.idle = 0; st.tap = o.s ? 0.33 + rnd() * 0.12 : 0.16 + rnd() * 0.09; }
    return { block, punch, mx };
  };
  const mk = (name) => { const m = /^h(\\d+)([a-z]*)$/.exec(name); if (!m) return null; const o = {}; for (const c of m[2]) o[c] = true; if (o.n) o.nostep = true; return human(+m[1] / 100, o); };
  const OPEN = { recoil: 1, miss: 1, stun: 1, hit: 1, windup: 1 };
  for (const seed of seeds) {
    S.api.reset(seed); S.setInput({}); S.step(1);
    const sc = S.game.scene.scenes[0], A = S.api, P = sc.p, E = sc.e; rs = seed * 31 + 7;
    human.st = { was: '', seenAt: 0, d: 0.3, pend: false, burst: 0, extra: false, nextAt: 0, first: false, since: 9, idle: 0, tap: 0.2, away: false };
    if (tune) Object.assign(sc.k, (new Function('L', 'K', 'return (' + tune + ')'))(sc.level - 1, sc.k));      // try other numbers: TUNE='{ wind: 0.7 }' (L: fight - 1, K: the fight's own numbers)
    const h = mk(pol), pf = h ? () => h(sc) : (o, f) => A.policies[pol](o, f);
    const R = { share: {}, acts: [], opens: [], bounces: [], airs: [], taken: [], thrown: 0, landed: 0, taps: [] };
    let tapNow = null, pend = [];      // the tap the buffer holds; punches thrown and not yet settled
    let f = 0, php = P.hp, ehp = E.hp, pst = P.st, est = E.st, prevEst = '', estT = 0, bounced = 0, air = 0, cur = null, lastAct = -1, ctl = 0, hisStart = -1, hisCtl = 0, pstAtHis = '';
    let comboBefore = 0, eLeft = 0;
    while (A.status().state === 'playing' && f < 60 * 240) {
      const inp = pf(A.observe(), f); comboBefore = P.combo; const eT = E.t, eS = E.st, gap0 = E.pos - P.pos, pS = P.st, pT = P.t;
      if (inp.punch && sc.wait <= 0 && sc.state === 'playing') { if (tapNow && !tapNow.punch) tapNow.fate = 'overwritten'; tapNow = { t: sc.t, open: OPEN[E.st] ? 1 : 0, est: E.st, pst: P.st, fate: '' }; R.taps.push(tapNow); }
      const bnc0 = sc.bounced, air0 = sc.air, eh0 = E.hp;
      S.setInput(inp); S.step(1); f++;
      if (sc.wait > 0) continue;
      // a punch begins: it belongs to the tap the buffer held
      if (P.st === 'punch' && (pS !== 'punch' || P.t < pT)) { const tp = tapNow && !tapNow.fate ? tapNow : null; if (tp) { tp.fate = 'thrown'; tp.delay = sc.t - tp.t; tp.estAtThrow = E.st; } pend.push({ tap: tp, saw: !!P.saw }); tapNow = null; }
      // a punch is settled: landed, bounced or hit air (one of them happens in the frame P.done turns true)
      if (P.done && pend.length && (sc.bounced > bnc0 || sc.air > air0 || E.hp < eh0 || P.st !== 'punch')) { const q = pend.shift(); if (q.tap) q.tap.out = sc.bounced > bnc0 ? 'bounced' : sc.air > air0 ? 'air' : E.hp < eh0 ? 'landed' : 'other'; }
      if (tapNow && !tapNow.fate && (sc.buf <= 0 || sc.t - tapNow.t > 0.25)) { tapNow.fate = 'dropped'; tapNow.why = P.st; tapNow = null; }
      // how the time is spent
      const cat = P.st === 'hit' || P.st === 'stun' || P.st === 'floored' || P.st === 'recoil' ? 'you hurt or thrown back' : E.st === 'punch' || E.st === 'windup' || E.st === 'swing' ? 'he attacks' : OPEN[E.st] || P.st === 'punch' ? 'you attack' : E.st === 'reel' ? 'he reels away' : 'both wait';
      R.share[cat] = (R.share[cat] || 0) + 1;
      if (P.st === 'punch' && (pS !== 'punch' || P.t < pT)) R.thrown += 1;
      // what he does: a string of n, or the big punch
      if (E.st !== eS || (E.st === 'punch' && E.t < eT)) {
        if (E.st === 'punch' && eS !== 'punch') { R.acts.push({ k: E.chase ? 'answer' : 'string' + (E.left + 1), at: sc.t, since: lastAct < 0 ? -1 : sc.t - lastAct }); lastAct = sc.t; }
        if (E.st === 'windup') { R.acts.push({ k: 'big', at: sc.t, since: lastAct < 0 ? -1 : sc.t - lastAct }); lastAct = sc.t; }
        if (E.st === 'punch' || E.st === 'swing') { hisStart = sc.t; hisCtl = 0; pstAtHis = P.st; }
        // an opening begins (recoil: his last punch bounced off your guard; miss; windup) or ends
        if ((E.st === 'recoil' || E.st === 'miss' || E.st === 'windup') ) { cur = { k: E.st + (E.st === 'miss' && E.kind === 'big' ? ' big' : ''), dur: E.dur, gap: E.pos - P.pos, dmg: 0, far: (E.pos - P.pos) > sc.num.reach, t0: sc.t, first: -1 }; R.opens.push(cur); }
        else if (!OPEN[E.st] && E.st !== 'reel') { if (cur && !cur.closed) cur.closed = sc.t; }
        if (E.st !== eS) { prevEst = eS; }
      }
      if ((E.st === 'punch' || E.st === 'swing' || E.st === 'windup') && P.st === 'guard') hisCtl += 1;
      if (cur && cur.closed && sc.t - cur.closed > 0.13 && !OPEN[E.st] && E.st !== 'reel') cur = null;
      if (E.hp < ehp) { R.landed += 1; if (cur) { if (cur.closed && cur.dmg === 0) cur.late = true; cur.closed = 0; cur.dmg += ehp - E.hp; if (cur.first < 0) cur.first = sc.t - cur.t0; } ehp = E.hp; }
      if (sc.bounced > bounced) { bounced = sc.bounced; R.bounces.push({ est: eS, et: +eT.toFixed(3), prev: prevEst, combo: comboBefore, hp: E.hp }); }
      if (sc.air > air) { air = sc.air; R.airs.push({ est: eS, gap: +gap0.toFixed(1), open: !!OPEN[eS], combo: comboBefore }); }
      if (P.hp < php) {
        // could you have stopped it? Only if you stood in your guard (able to block or step) at some moment while it came
        R.taken.push({ dmg: php - P.hp, big: eS === 'swing', ctl: hisCtl, at: pstAtHis, chase: !!E.chase, blockHeld: !!inp.block, pst: pS }); php = P.hp;
      }
    }
    const st = A.status();
    out.push({ state: st.state, t: sc.t, hp: P.hp, ehp: E.hp, f, R });
  }
  return out;
}"""
errors = []
def pct(a, b): return f'{100 * a / b:.0f}%' if b else '-'
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for level in levels:
        for pol in pols:
            seeds = [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]
            page = open_game(b, base, os.environ.get('GAME', 'fist-fight'), 'bot', seeds[0], errors, 'level=' + str(level)); res = page.evaluate(RUN, [pol, seeds, os.environ.get('TUNE', '')]); page.close()
            won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in res); n = len(res)
            share = collections.Counter(); frames = 0
            for r in res:
                for k, v in r['R']['share'].items(): share[k] += v; frames += v
            acts = [a for r in res for a in r['R']['acts']]; opens = [o for r in res for o in r['R']['opens']]; bn = [x for r in res for x in r['R']['bounces']]; airs = [x for r in res for x in r['R']['airs']]; tk = [x for r in res for x in r['R']['taken']]
            thrown = sum(r['R']['thrown'] for r in res); landed = sum(r['R']['landed'] for r in res)
            hpw = sorted(r['hp'] for r in won) or [0]
            if os.environ.get('BRIEF'):
                un = [x for x in tk if x['ctl'] == 0]
                print(f"fight {level}  {pol:9s} won {len(won):3d}/{n}  length {ts[n // 2]:4.0f} s  health left {hpw[len(hpw) // 2]:3d}  untouched {sum(1 for r in won if r['hp'] == 100):3d}  bounced {len(bn) / n:4.1f}  blows {len(tk) / n:4.1f} (unstoppable {len(un) / n:4.1f})  he acts every {sorted(a['since'] for a in acts if a['since'] >= 0)[len(acts) // 2 - 1]:.1f} s  wait {pct(share['both wait'], frames)}")
                continue
            print(f"\nfight {level}  {pol:9s} won {len(won):3d}/{n}   length {ts[0]:.0f}-{ts[n // 2]:.0f}-{ts[-1]:.0f} s   health left when winning (median) {hpw[len(hpw) // 2]}   untouched wins {sum(1 for r in won if r['hp'] == 100)}")
            print('  time: ' + ', '.join(f'{k} {pct(v, frames)}' for k, v in share.most_common()))
            kinds = collections.Counter(a['k'] for a in acts); gaps = sorted(a['since'] for a in acts if a['since'] >= 0)
            print(f"  he: {len(acts) / n:.1f} actions a fight ({', '.join(f'{k} {pct(v, len(acts))}' for k, v in sorted(kinds.items()))}); one every {gaps[len(gaps) // 10]:.1f}-{gaps[len(gaps) // 2]:.1f}-{gaps[len(gaps) * 9 // 10]:.1f} s (10%-median-90%)" if gaps else '  he: -')
            ok = collections.defaultdict(list)
            for o in opens: ok[o['k']].append(o)
            print('  openings a fight: ' + ', '.join(f"{k} {len(v) / n:.1f} (used {pct(sum(1 for o in v if o['dmg'] > 0), len(v))}, of those in the last tenth of a second {pct(sum(1 for o in v if o.get('late')), max(1, sum(1 for o in v if o['dmg'] > 0)))}, pays {sum(o['dmg'] for o in v) / len(v):.1f}, out of reach at the start {pct(sum(1 for o in v if o['far']), len(v))})" for k, v in sorted(ok.items())))
            print(f"  your punches: {thrown / n:.1f} a fight, landed {pct(landed, thrown)}, bounced off his guard {len(bn) / n:.2f} a fight, hit air {len(airs) / n:.2f} a fight")
            late = [x for x in bn if x['est'] == 'guard' and x['prev'] in ('recoil', 'miss', 'hit', 'stun') and x['et'] < 0.2]
            mid = [x for x in late if x['combo'] > 0]
            print(f"     bounced because he had just covered up again (under 0.2 s before): {len(late) / n:.2f} a fight, of those in the middle of your own combo {len(mid) / n:.2f}; while he reeled {sum(1 for x in bn if x['est'] == 'reel') / n:.2f}; on a standing guard {sum(1 for x in bn if x['est'] == 'guard' and x not in late) / n:.2f}; into his punch {sum(1 for x in bn if x['est'] in ('punch', 'swing')) / n:.2f}")
            print(f"     hit air at an open man {sum(1 for x in airs if x['open']) / n:.2f} a fight, at a reeling man {sum(1 for x in airs if x['est'] == 'reel') / n:.2f}, other {sum(1 for x in airs if not x['open'] and x['est'] != 'reel') / n:.2f}")
            un = [x for x in tk if x['ctl'] == 0]
            why = collections.Counter(('the big punch' if x['big'] else 'his answer to your punch on his guard' if x['chase'] else 'a quick punch') + ' while you were ' + (x['at'] if x['ctl'] == 0 else 'able to guard') for x in tk)
            print(f"  blows you took: {len(tk) / n:.1f} a fight, {sum(x['dmg'] for x in tk) / n:.0f} damage; with no moment to stop them {len(un) / n:.2f} a fight ({sum(x['dmg'] for x in un) / n:.0f} damage)")
            if DETAIL:
                for k, v in why.most_common(8): print(f'       {v / n:.2f} a fight: {k}')
                first = sorted(o['first'] for o in opens if o['first'] >= 0)
                if first: print(f"       first punch lands {first[len(first) // 10]:.2f}-{first[len(first) // 2]:.2f}-{first[len(first) * 9 // 10]:.2f} s into an opening (10%-median-90%)")
                bc = collections.Counter((x['est'], x['prev'], 'combo' if x['combo'] else 'first') for x in bn)
                for k, v in bc.most_common(6): print(f'       bounce {v / n:.2f} a fight: he was {k[0]} (before that {k[1]}), your {k[2]} punch')
                taps = [x for r in res for x in r['R']['taps']]
                if taps:
                    fate = collections.Counter(x['fate'] or 'pending' for x in taps)
                    print(f"       taps {len(taps) / n:.1f} a fight: " + ', '.join(f'{k} {pct(v, len(taps))}' for k, v in fate.most_common()))
                    dr = collections.Counter(x.get('why', '?') for x in taps if x['fate'] == 'dropped')
                    if dr: print('         dropped while you were: ' + ', '.join(f'{k} {v / n:.2f}' for k, v in dr.most_common()))
                    th = [x for x in taps if x['fate'] == 'thrown']; dl = sorted(x['delay'] for x in th)
                    if dl: print(f"         tap to punch: {dl[len(dl) // 2]:.3f} s median, {pct(sum(1 for d in dl if d > 0.05), len(dl))} later than 0.05 s, {pct(sum(1 for d in dl if d > 0.12), len(dl))} later than 0.12 s")
                    op = [x for x in th if x['open']]; oc = collections.Counter(x.get('out', '?') for x in op)
                    if op: print(f"         taps made while he was open ({len(op) / n:.1f} a fight): " + ', '.join(f'{k} {pct(v, len(op))}' for k, v in oc.most_common()))
                    late = [x for x in op if x.get('out') == 'bounced']
                    if late: print(f"           of those that bounced: thrown {sorted(x['delay'] for x in late)[len(late) // 2]:.2f} s after the tap (median), he was {collections.Counter(x['estAtThrow'] for x in late).most_common(3)} when it was thrown")
                    cl = [x for x in th if not x['open']]; cc = collections.Counter(x.get('out', '?') for x in cl)
                    if cl: print(f"         taps made while he was not open ({len(cl) / n:.1f} a fight): " + ', '.join(f'{k} {pct(v, len(cl))}' for k, v in cc.most_common()) + '; he was ' + str(collections.Counter(x['est'] for x in cl).most_common(4)))
    b.close()
print('\nerrors', sorted(set(errors))[:5])
