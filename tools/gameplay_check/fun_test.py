"""Fun test (part 5): implements ideas/setup/fun-test/design.md exactly.

Usage: python3 tools/gameplay_check/fun_test.py ROUNDS.json [...more]
The design was written blind, from research notes alone; this script adds nothing to it.
"""
import json
import math
import sys


def sd(xs):
    if not xs:
        return 0.0
    m = sum(xs) / len(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / len(xs))


def median(xs):
    s = sorted(xs)
    n = len(s)
    if n == 0:
        return None
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def cv(xs):
    if not xs:
        return 0.0
    m = sum(abs(x) for x in xs) / len(xs)
    return sd(xs) / m if m else 0.0


def fin(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def duration(r):
    if fin(r.get("frames")) and r["frames"] > 0:
        return r["frames"]
    tl = usable_tl(r)
    if tl and tl[-1]["f"] > 0:
        return tl[-1]["f"]
    return None


def usable_tl(r):
    tl = [s for s in (r.get("timeline") or []) if fin(s.get("f")) and fin(s.get("score"))]
    tl.sort(key=lambda s: s["f"])
    return tl if len(tl) >= 2 else None


def s_at(tl, D, p):
    F = p * D
    last = None
    for s in tl:
        if s["f"] <= F:
            last = s
    return (last or tl[0])["score"]


def rounds_of(res, bot):
    return [r for r in res if r.get("bot") == bot]


def m1(res):
    noisy = rounds_of(res, "noisy")
    if len(noisy) < 30:
        return dict(name="M1 suspense", ok=False, note="unmeasurable: under 30 noisy rounds")
    w = sum(1 for r in noisy if r.get("won") is True) / len(noisy)
    if w < 0.20 or w > 0.85:
        return dict(name="M1 suspense", ok=False, w=round(w, 3), note="result predictable before the round starts (win rate outside 0.20-0.85)")
    hs = []
    for r in noisy:
        tl, D = usable_tl(r), duration(r)
        if tl and D:
            hs.append((s_at(tl, D, 0.5), r.get("won") is True))
    if len(hs) < len(noisy) / 2:
        return dict(name="M1 suspense", ok=False, w=round(w, 3), note="unmeasurable: over half the rounds lack timeline or duration")
    wins = [h for h, won in hs if won]
    losses = [h for h, won in hs if not won]
    if not wins or not losses:
        return dict(name="M1 suspense", ok=False, w=round(w, 3), note="unmeasurable: no win/loss pair")
    num = n = 0
    for a in wins:
        for b in losses:
            num += 1 if a > b else (0.5 if a == b else 0)
            n += 1
    auc = num / n
    auc_s = max(auc, 1 - auc)
    return dict(name="M1 suspense", ok=0.20 <= w <= 0.85 and auc_s <= 0.80, w=round(w, 3), auc=round(auc_s, 3))


def m2(res):
    noisy = rounds_of(res, "noisy")
    if len(noisy) < 30:
        return dict(name="M2 seesaw", ok=False, note="unmeasurable: under 30 noisy rounds")
    usable = swings = 0
    for r in noisy:
        tl = usable_tl(r)
        if not tl:
            continue
        usable += 1
        s = [x["score"] for x in tl]
        R = max(s) - min(s)
        if R == 0:
            continue
        h = 0.10 * R
        P, in_draw, L = s[0], False, math.inf
        for v in s:
            if in_draw and v >= L + h:
                swings += 1
                break
            P = max(P, v)
            if v <= P - h:
                in_draw = True
                L = min(L, v)
            elif in_draw:
                L = min(L, v)
    if usable < len(noisy) / 2:
        return dict(name="M2 seesaw", ok=False, note="unmeasurable: over half the rounds lack a usable timeline")
    share = swings / usable
    return dict(name="M2 seesaw", ok=share >= 0.50, share=round(share, 3))


def m3(res):
    noisy = rounds_of(res, "noisy")
    if len(noisy) < 30:
        return dict(name="M3 diversity", ok=False, note="unmeasurable: under 30 noisy rounds")
    durs = [duration(r) for r in noisy]
    durs = [d for d in durs if d]
    if len(durs) < len(noisy) / 2:
        return dict(name="M3 diversity", ok=False, note="unmeasurable: over half the rounds lack a duration")
    cvD = cv(durs)
    scores = [r["score"] for r in noisy if fin(r.get("score"))]
    cvS = cv(scores) if len(scores) >= 30 else 0.0
    counts = {}
    for d in durs:
        counts[d] = counts.get(d, 0) + 1
    mode_share = max(counts.values()) / len(durs)
    ok = (cvD >= 0.20 or cvS >= 0.20) and mode_share <= 0.50
    return dict(name="M3 diversity", ok=ok, cvD=round(cvD, 3), cvS=round(cvS, 3), modeShare=round(mode_share, 3))


def m4(res):
    aw = rounds_of(res, "alwaysWait")
    if len(aw) < 30:
        return dict(name="M4 active opposition", ok=False, note="unmeasurable: under 30 alwaysWait rounds")
    durs = [duration(r) for r in aw]
    durs = [d for d in durs if d]
    if len(durs) < len(aw) / 2:
        return dict(name="M4 active opposition", ok=False, note="unmeasurable: durations missing")
    cvW = cv(durs)
    clock = sum(1 for r in aw if r.get("timedOut") is True) / len(aw)
    cats = {}
    for r in aw:
        c = "timeout" if r.get("timedOut") is True else ("won" if r.get("won") is True else "lost@" + str(r.get("failedAt")))
        cats[c] = cats.get(c, 0) + 1
    end_mode = max(cats.values()) / len(aw)
    ok = cvW >= 0.20 and clock <= 0.50 and end_mode <= 0.90
    return dict(name="M4 active opposition", ok=ok, cvW=round(cvW, 3), clockShare=round(clock, 3), endModeShare=round(end_mode, 3))


def m5(res):
    noisy, strong = rounds_of(res, "noisy"), rounds_of(res, "strong")
    if len(noisy) < 30 or len(strong) < 30:
        return dict(name="M5 close calls", ok=False, note="unmeasurable: under 30 rounds of noisy or strong")
    won_d = [duration(r) for r in noisy if r.get("won") is True]
    won_d = [d for d in won_d if d]
    if not won_d:
        won_d = [duration(r) for r in strong if r.get("won") is True]
        won_d = [d for d in won_d if d]
    if not won_d:
        return dict(name="M5 close calls", ok=False, note="fails: hopeless (no won rounds at all)")
    dwin = median(won_d)
    lost = [(duration(r)) for r in noisy if r.get("won") is not True]
    lost = [d for d in lost if d]
    if not lost:
        return dict(name="M5 close calls", ok=False, note="fails: no losses, so no close calls")
    near = sum(1 for d in lost if min(1, d / dwin) >= 0.75) / len(lost)
    nwin = {r["seed"]: r for r in noisy}
    seeds = [r["seed"] for r in strong if r.get("won") is True and r["seed"] in nwin]
    if not seeds:
        return dict(name="M5 close calls", ok=False, note="fails: no strong-won seed shared with noisy")
    flip = sum(1 for s in seeds if nwin[s].get("won") is not True) / len(seeds)
    return dict(name="M5 close calls", ok=near >= 0.30 and flip >= 0.15, nearShare=round(near, 3), flip=round(flip, 3))


def main():
    for path in sys.argv[1:]:
        d = json.load(open(path))
        res = d.get("results", d if isinstance(d, list) else [])
        ms = [m1(res), m2(res), m3(res), m4(res), m5(res)]
        passed = sum(1 for m in ms if m["ok"])
        verdict = ms[0]["ok"] and passed >= 4
        print(f"Fun test for {d.get('game', path)}: {'PASS' if verdict else 'FAIL'}  ({passed} of 5; M1 mandatory)")
        for m in ms:
            bits = ", ".join(f"{k}={v}" for k, v in m.items() if k not in ("name", "ok", "note"))
            note = f"  [{m['note']}]" if m.get("note") else ""
            print(f"  {'pass' if m['ok'] else 'FAIL'}  {m['name']}: {bits}{note}")


if __name__ == "__main__":
    main()
