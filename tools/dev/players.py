# Test players on a game: python3 players.py <game> <policy,policy> <runs> [check]
# With "check" every frame is tested against the rules of the carriage (invariants).
import sys, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
game, pols, runs = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3]); check = len(sys.argv) > 4
RUN = """([pol, check]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, bad = []; let f = 0, prev = null;
  let wa = 0, wm = 0; const wild = (o, f) => { if (f % 24 === 0) { wa = Math.sin(f * 12.9898) * 43758.5453 % 6.283; wm = (Math.abs(Math.sin(f * 78.233) * 43758.5453) % 1) < 0.25 ? 0 : (Math.abs(Math.sin(f * 39.3) * 9999) % 1) < 0.5 ? 16 : 40; } return wm ? { down: true, x: 180 + Math.cos(wa) * wm, y: 400 + Math.sin(wa) * wm } : { down: true, x: 180, y: 400 }; };
  const basic = { idle: () => ({ down: false }), hold: () => ({ down: true, x: 300, y: 500 }), wild };
  while (A.status().state === 'playing' && f < 60 * 240) {
    const inp = (basic[pol] || A.policies[pol])(A.observe(), f); S.setInput(inp); S.step(1); f++;
    if (check) {
      const P = sc.p, inA = P.x >= 164 && P.x <= 196, i = Math.floor((P.y - 158) / 50), y0 = 158 + i * 50;
      if (P.x < 75.5 || P.x > 284.5) bad.push('x ' + P.x.toFixed(1));
      if (inA ? (P.y < 123.5 || P.y > 584.5) : (i < 0 || i > 7 || P.y < y0 + 7.5 || P.y > y0 + 42.5)) bad.push('y ' + P.x.toFixed(1) + ',' + P.y.toFixed(1));
      if (sc.nerve < 0 || sc.nerve > 100 || !isFinite(P.x + P.y + sc.nerve + sc.left)) bad.push('nerve');
      if (sc.searching && sc.dark) bad.push('search in dark');
      if (sc.hidden) { const st = sc.seated, m = st && sc.seats.find((q) => q !== st && q.i === st.i && q.side === st.side); if (!sc.dark || !st || st.who || !m || !m.who || m.who.wrong || m.who.state !== 'sit') bad.push('hidden without cause'); }
      if (sc.seated && Math.hypot(sc.seated.x - P.x, sc.seated.y - P.y) > 13.5) bad.push('seated far from seat');
      if (sc.pass.some((q) => !isFinite(q.x + q.y))) bad.push('passenger NaN');
      const seats = sc.pass.filter((q) => q.state === 'sit').map((q) => q.seat); if (new Set(seats).size !== seats.length) bad.push('two on one seat');
      if (!sc.dark && sc.pass.some((q) => q.state !== 'sit')) bad.push('up in the light');
      if (sc.pass.filter((q) => q.holding).length && !sc.dark) bad.push('held in the light');
      if (sc.pass.some((q) => q.wrong && q.state !== 'sit' && (q.x < 75 || q.x > 285 || q.y < 120 || q.y > 590))) bad.push('riser out of bounds');
      if (bad.length > 5) break;
    }
  }
  const st = A.status(); return { state: st.state, t: +sc.t.toFixed(0), tunnels: sc.tunnels, grabs: sc.grabs, nerve: Math.round(sc.nerve), searched: sc.searched, bad: bad.slice(0, 3) };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(__import__('os').environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = open_game(b, base, game, 'bot', seed, errors)
            res.append(page.evaluate(RUN, [pol, check])); page.close()
        won = [r for r in res if r['state'] == 'won']; lost = [r for r in res if r['state'] == 'lost']
        ts = sorted(r['t'] for r in won); tl = sorted(r['t'] for r in lost)
        print(f"{pol:9s} won {len(won):2d}/{runs}  win time {ts[0] if ts else '-'}-{ts[-1] if ts else '-'}s  tunnels {min([r['tunnels'] for r in won], default='-')}-{max([r['tunnels'] for r in won], default='-')}  lost at {tl[0] if tl else '-'}-{tl[-1] if tl else '-'}s  unfinished {runs - len(won) - len(lost)}  bad {[r['bad'] for r in res if r['bad']][:3]}")
    b.close()
print('errors', sorted(set(errors))[:5])
