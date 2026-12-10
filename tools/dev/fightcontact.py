# Fist Fight: does the picture agree with what the rules decided? For every punch in whole fights (the real rules, every frame
# drawn) it measures, in the frames around the moment the rules settle it, how far the striking fist is from the other man's
# head and from his fists: a punch that lands should touch the face, one on a guard should stop on the fists in front of it,
# and one that misses should stop clearly short. Can also save pictures of the moments (crops around the fists, 3x).
# usage: python3 tools/dev/fightcontact.py <policy,policy> <runs> [pictures-per-kind]
#   players: the game's own test players, and xdrop (guards, but drops it while he winds up: his big punch lands).
#   SHOWKEY='your punch landed/jab' [SHOWBELOW=0] [SHOWN=6]: print the frames of the first few of that kind (below that many units off the face).
#   Columns: head (< 0: the fist is over his head by that much), guard (< 0: it touches one of his fists), between (one of his fists
#   lies between the fist and his face), step-in (how far the puncher stepped in behind it: 1 is a full step, see STEP in pixel.js).
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import sys, os, math, collections, base64
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); PICS = int(sys.argv[3]) if len(sys.argv) > 3 else 0; errors = []
JS = """([pol, pics]) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({}); S.step(1); const A = S.api, sc = S.game.scene.scenes[0];
  window.__ffTrack = []; const ev = [], fr = []; let f = 0, note = sc.note, b4 = {};      // b4: the states and punches before this step (the rules change them as they settle a punch)
  const sp = sc.spark; sc.spark = function (type, who, big) { ev.push({ f, type, side: who.side, big: !!big, pk: b4.pk, ek: b4.ek, pst: b4.ps, est: b4.es }); return sp.call(this, type, who, big); };
  const ring = {}, shots = [], want = {}, took = {};
  const draw = () => { const m = S.mode, n = window.__ffTrack.length; S.mode = 'play'; sc.draw(); S.mode = m; const q = window.__ffTrack.length > n ? window.__ffTrack[window.__ffTrack.length - 1] : null;
    const mem = window.FFPixel.memory();
    fr.push(q && !q.replay ? { Z: q.Z, P: q.P.r, E: q.E.r, ps: q.P.st, es: q.E.st, pt: q.P.t, et: q.E.t, lw: [mem.man[0].lw || 0, mem.man[1].lw || 0] } : null);
    if (!pics) return; ring[f] = S.game.canvas.toDataURL('image/png'); delete ring[f - 8];
    for (const e of ev) { if (e.pic === undefined) { const key = e.type + (e.side > 0 ? 'Y' : 'H') + (e.side > 0 ? b4.es : b4.ps) + (e.type === 'miss' ? '' : (e.side > 0 ? e.pk : e.ek)); e.pic = (took[key] = (took[key] || 0) + 1) <= pics ? 1 : 0; e.key = key; }
      if (e.pic === 1 && f === e.f + 3) { const fs = []; for (let i = e.f - 2; i <= e.f + 3; i++) fs.push(ring[i] || null); shots.push({ key: e.key, f: e.f, fs }); e.pic = 2; } } };
  const r = S.rng(S.seed * 7919 + 13); let holdUntil = 0;
  const extra = { xdrop: () => ({ block: sc.e.st !== 'windup' && sc.e.st !== 'swing' }),      // guards, but drops it while he winds up: his big punch lands
    holdmash: (o, f) => { if (f >= holdUntil) holdUntil = f + 1 + Math.floor(r() * 90); return { hold: (holdUntil - f) % 97 > 20 && r() < 0.98, block: r() < 0.6, mx: r() < 0.1 ? -1 : r() < 0.1 ? 1 : 0 }; } };      // your big punches thrown at random
  while (A.status().state === 'playing' && f < 9000) { S.setInput((extra[pol] || A.policies[pol])(null, f)); b4 = { pk: sc.p.kind, ek: sc.e.kind, ps: sc.p.st, es: sc.e.st }; S.step(1);
    if (sc.note !== note) { note = sc.note; if (note) ev.push({ f, type: 'miss', side: -note.who, big: b4.es === 'swing', pk: b4.pk, ek: b4.ek, pst: b4.ps, est: b4.es }); }
    f++; draw(); }
  return { ev, fr, shots }; }"""
# kinds: who struck, and what the rules said
def kind(e):
    you = e['side'] > 0      # the spark is on the man who was struck: side +1 is him, so you struck
    if e['type'] == 'miss': return ('you' if you else 'he') + ' missed', you
    if e['type'] == 'ko': return 'knockout', you
    if e['type'] == 'crack': return ('you broke his guard' if you else 'he broke your guard'), you      # (version 14: both men have the big punch)
    if e['type'] == 'guard': return ('your punch on his guard' if you else 'his punch on your guard'), you
    return ('your punch landed' if you else 'his punch landed'), you
def arm(e, you):
    k = e['pk'] if you else e['ek']
    if (e['pst'] if you else e['est']) == 'swing': return 'fistN', 'big'
    return ('fistF' if k == 'jab' else 'fistN'), k
rows = collections.defaultdict(list)
def save(shots, fr, pol):      # each moment as a strip: 2 frames before the rules decide to 3 after, a crop around the meeting point, 3x
    from PIL import Image; import io
    out = Path('/home/claude/shots/fight/contact'); out.mkdir(parents=True, exist_ok=True)
    for s in shots:
        q = fr[s['f']] or fr[s['f'] - 1]
        if not q: continue
        cx = (q['P']['head'][0] + q['E']['head'][0]) / 2; cy = (q['P']['head'][1] + q['E']['head'][1]) / 2 + 10
        box = (int(cx - 90), int(cy - 70), int(cx + 90), int(cy + 70)); ims = []
        for d in s['fs']:
            if not d: continue
            im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').crop(box); ims.append(im.resize((im.width * 3, im.height * 3), Image.NEAREST))
        if not ims: continue
        strip = Image.new('RGB', (sum(i.width for i in ims) + 6 * (len(ims) - 1), ims[0].height), (255, 0, 255)); x = 0
        for i in ims: strip.paste(i, (x, 0)); x += i.width + 6
        strip.save(out / f"{pol}_{s['key']}_{s['f']}.png")
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        for k in range(1, runs + 1):
            seed = (k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003
            page = open_game(b, base, 'fist-fight', 'bot', seed, errors, 'level=' + os.environ.get('LEVEL', '1')); r = page.evaluate(JS, [pol, PICS if k == 1 else 0]); page.close()
            if r.get('shots'): save(r['shots'], r['fr'], pol)
            ev, fr = r['ev'], r['fr']
            for e in ev:
                name, you = kind(e)
                if name == 'knockout': continue
                a, ak = arm(e, you)
                # the closest the striking fist comes to the other man's face, in the frames from 3 before to 6 after the rules decide
                best = None
                for i in range(max(0, e['f'] - 3), min(len(fr), e['f'] + 7)):
                    q = fr[i]
                    if not q: continue
                    Z = q['Z']; S, T = (q['P'], q['E']) if you else (q['E'], q['P']); kS, kT, hT = (1, 1.13, 1.07) if you else (1.13, 1, 1)
                    fi = S[a]; rf = 5.46 * kS * Z; rh = 10 * hT * Z
                    dh = math.hypot(fi[0] - T['head'][0], fi[1] - T['head'][1]) - rh - rf      # < 0: the fist is over the head
                    dg = min(math.hypot(fi[0] - T[g][0], fi[1] - T[g][1]) for g in ('fistN', 'fistF')) - rf - 5.46 * kT * Z      # < 0: it touches one of his fists
                    # is one of his fists between the striking fist and his face (along the line from the fist to the head)?
                    hx, hy = T['head']; vx, vy = hx - fi[0], hy - fi[1]; L = math.hypot(vx, vy) or 1
                    cover = any(0 < ((T[g][0] - fi[0]) * vx + (T[g][1] - fi[1]) * vy) / L < L and abs((T[g][0] - fi[0]) * vy - (T[g][1] - fi[1]) * vx) / L < 5.46 * kT * Z for g in ('fistN', 'fistF'))
                    if best is None or dh / Z < best[0]: best = (dh / Z, dg / Z, i - e['f'], cover, q['ps'] + '/' + q['es'], round(q['lw'][0 if you else 1], 2))      # lw: how far the puncher stepped in (1 = a full step)
                if best: rows[(name, ak, e['est'] if you else e['pst'])].append(best + (pol, k, e['f']))
                if os.environ.get('SHOWKEY') == name + '/' + ak and best and (best[0] < float(os.environ.get('SHOWBELOW', '1e9'))) and len(rows[(name, ak, e['est'] if you else e['pst'])]) <= int(os.environ.get('SHOWN', '6')):      # the frames of the first few, to see what happened
                    print('   ', pol, k, e, [(i - e['f'], fr[i]['ps'], fr[i]['es'], round(math.hypot((fr[i]['E'] if not you else fr[i]['P'])[a][0] - (fr[i]['P'] if not you else fr[i]['E'])['head'][0], (fr[i]['E'] if not you else fr[i]['P'])[a][1] - (fr[i]['P'] if not you else fr[i]['E'])['head'][1]) / fr[i]['Z'], 1)) for i in range(max(0, e['f'] - 3), min(len(fr), e['f'] + 7)) if fr[i]])
        print(f'{pol:10s} {runs} fights')
    b.close()
print('page errors', sorted(set(errors))[:4])
print('\nthe striking fist at its closest to the other man\'s face (units of the floor; < 0 = drawn over his head by that much;')
print('guard: distance to the nearest of his fists, < 0 = touching; between: one of his fists lies between the fist and his face):')
for key in sorted(rows):
    v = rows[key]; dh = sorted(x[0] for x in v); dg = sorted(x[1] for x in v); cov = sum(1 for x in v if x[3]); at = collections.Counter(x[2] for x in v)
    q = lambda s, f: s[min(len(s) - 1, int(f * len(s)))]
    lw = sorted(x[5] for x in v)
    print(f'  {key[0]:24s} {key[1]:5s} on {key[2]:8s} n {len(v):4d} | head: min {dh[0]:6.1f} median {q(dh, 0.5):6.1f} max {dh[-1]:6.1f} | guard: median {q(dg, 0.5):6.1f} | his fist between {cov}/{len(v)} | closest at frame {at.most_common(3)} | step-in median {q(lw, 0.5):.2f} 90% {q(lw, 0.9):.2f} max {lw[-1]:.2f}')
