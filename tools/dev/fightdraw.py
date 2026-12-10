# Draws every frame of whole fights (the test players normally run without the picture) to find mistakes in the drawing code,
# times the frames, and can save a film strip:  python3 fightdraw.py <policy,policy> <runs> [strip-from-frame strip-step]
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import sys, os, collections, base64
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); errors = []; seen = collections.Counter(); times = []
s0 = int(sys.argv[3]) if len(sys.argv) > 3 else -1; step = int(sys.argv[4]) if len(sys.argv) > 4 else 2
JS = """([pol, s0, step]) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({ down: false }); S.step(1); const A = S.api;
  let f = 0, err = null, drawn = 0, ms = 0, worst = 0, worstAt = ''; const tags = {}, shots = [];   // a first frame of -2 starts the strip at the first broken guard, -3 at the knockout
  const r = S.rng(S.seed * 7919 + 13), basic = { idle: () => ({ down: false }), spam: (o, f) => ({ down: f % 2 === 0 }), random: () => ({ down: r() < 0.08, left: r() < 0.3 }) };
  let holdUntil = 0; basic.holdmash = (o, f) => { if (f >= holdUntil) holdUntil = f + 1 + Math.floor(r() * 90); return { hold: (holdUntil - f) % 97 > 20 && r() < 0.98, block: r() < 0.6, mx: r() < 0.1 ? -1 : r() < 0.1 ? 1 : 0 }; };      // (version 14: big punches thrown at random)
  const draw = () => { const sc = S.game.scene.scenes[0], m = S.mode, t0 = performance.now(); S.mode = 'play'; try { sc.draw(); drawn++; const d = performance.now() - t0; ms += d; if (d > worst && drawn > 2) { worst = d; worstAt = sc.state + ' you ' + sc.p.st + ' he ' + sc.e.st + ' t ' + sc.t.toFixed(2) + ' fx ' + sc.fx.map((q) => q.type).join('+'); } } catch (e) { err = err || (String(e) + ' @' + sc.state + ' ' + sc.p.st + '/' + sc.e.st); } S.mode = m;
    tags['you ' + sc.p.st + (sc.p.st === 'punch' ? ' ' + sc.p.kind : '')] = 1; tags['he ' + sc.e.st + (sc.e.st === 'punch' ? ' ' + sc.e.kind : '')] = 1; sc.fx.forEach((q) => { tags['spark ' + q.type + (q.big ? ' big' : '')] = 1; }); tags['end ' + sc.state] = 1;
    if (s0 === -9 && Math.min(sc.p.hp, sc.e.hp) <= 30) s0 = f;      // -9: the first frame a man is worn out
    if (s0 === -10 && sc.p.st === 'floored') s0 = f;      // -10: his big punch landing on you without a guard
    if (s0 === -7 && sc.p.st === 'punch' && sc.p.kind === 'cross') s0 = f; if (s0 === -8 && sc.e.st === 'swing') s0 = f - 0;      // -7: your cross and hook, -8: his big punch
    if (s0 === -4 && sc.e.st === 'windup') s0 = f + 20; if (s0 === -5 && Math.abs(sc.p.walk) > 1) s0 = f; if (s0 === -6 && Math.abs(sc.e.walk) > 1) s0 = f;      // -4: the big punch, -5: your first step, -6: his first step
    if ((s0 === -2 || s0 === -3) && sc.fx.some((q) => q.type === (s0 === -2 ? 'crack' : 'ko'))) s0 = f;      // -2: a broken guard, -3: the knockout (only those two)
    if (s0 >= 0 && f >= s0 && (f - s0) % step === 0 && shots.length < 24) shots.push(S.game.canvas.toDataURL('image/png')); };
  while (A.status().state === 'playing' && f < 9000) { S.setInput((basic[pol] || A.policies[pol])(null, f)); S.step(1); f++; draw(); }
  for (let k = 0; k < 300; k++) { S.setInput({ down: false }); S.step(1); f++; draw(); }
  return { err, drawn, ms: ms / Math.max(1, drawn), worst, worstAt, state: A.status().state, tags: Object.keys(tags), shots, f }; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        n = 0
        for k in range(1, runs + 1):
            page = open_game(b, base, 'fist-fight', 'bot', (k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003, errors, 'level=' + os.environ.get('LEVEL', '1')); r = page.evaluate(JS, [pol, s0 if k == 1 else -1, step]); page.close(); times.append((r['ms'], r['worst'])); print('   worst %.1f ms at %s' % (r['worst'], r['worstAt'])) if r['worst'] > 12 else None
            n += r['drawn']
            for t in r['tags']: seen[t] += 1
            if r['err']: print('  ERROR', pol, k, r['err'])
            if r['shots']:
                out = Path('/home/claude/shots/fight/strip'); out.mkdir(parents=True, exist_ok=True)
                for i, d in enumerate(r['shots']): (out / f'{pol}_{i:02d}.png').write_bytes(base64.b64decode(d.split(',')[1]))
        print(f'{pol:10s} {runs} fights, {n} frames drawn')
    b.close()
print('page errors', sorted(set(errors))[:5])
print('milliseconds per drawn frame: average %.2f, worst single frame after the first two %.1f' % (sum(t[0] for t in times) / len(times), max(t[1] for t in times)))
print('reached:', ', '.join(f'{k} ({v})' for k, v in sorted(seen.items())))
