#!/usr/bin/env python3
"""Part 1 of the gameplay check: the six measured tests, from the rounds run.py saved.

usage: tests.py RESULTS.json [--md OUT.md] [--json OUT.json] [--set key=value ...]
The starred numbers and the test rules come from ideas/check-settings.json ("gameplay"); --set overrides one for a trial.
ideas/calibration.md says why each has its value (set in setup on the builds with a known verdict, 13 Dec 2026).

  Skill shows          mean scores: strong >= skill_strong x noisy, noisy >= skill_random x random, strictly
                       rising (means, not medians: a median sits on the win score when most rounds are won)   catches: no real decision
  No simple plan wins  calm and every one-trick bot score below the noisy bot (means)                      catches: too easy
  It gets harder       the noisy bot loses at least harder_min_lost of its rounds, and its failure rate over
                       the later half of the steps (pooled, steps reached by min_reach rounds) is at least
                       harder_factor x the rate over the earlier half                                         catches: no escalation
  The start is fair    the noisy bot reaches step 1 in at least start_fair of its rounds                     catches: too hard at the start
  Rounds differ        the strong bot's mix of move kinds at the last step with min_moves moves differs from
                       step 0's by at least mix_change (total variation); if openings_gate, no two of
                       opening_rounds seeded rounds open with the same opening_moves                          catches: the same after a while
  Risk pays            greedy outscores safe in the rounds each survives and survives fewer                  catches: no risk-or-reward choice
  Risk choice exists   (with risk_choice_gate) some decision offered a risky option at all                   catches: no risk-or-reward choice
A test listed in "warn_only" is measured and reported but does not fail the toy (see calibration.md for why).
A move's kind is its label up to the first ':' (adapters write 'kind:detail').
"""
import argparse
import json
import statistics
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DEFAULTS = {"skill_strong": 2.0, "skill_random": 2.0, "start_fair": 0.5, "mix_change": 0.2, "opening_moves": 5,
            "opening_rounds": 10, "openings_gate": True, "min_reach": 20, "min_moves": 20, "harder_min_lost": 0.0,
            "harder_factor": 1.0, "warn_only": [], "risk_choice_gate": False}
SIMPLE = ["calm", "sameSide", "sameRhythm", "atOnce", "alwaysWait"]


def mean(xs):
    return statistics.mean(xs) if xs else None


def tv(a, b):
    keys = set(a) | set(b)
    na, nb = sum(a.values()) or 1, sum(b.values()) or 1
    return 0.5 * sum(abs(a.get(k, 0) / na - b.get(k, 0) / nb) for k in keys)


def r1(x):
    return None if x is None else round(x, 1)


def run_tests(data, st):
    R = [r for r in data["results"] if "error" not in r]
    by = {}
    for r in R:
        by.setdefault(r["bot"], []).append(r)
    M = {b: mean([r["score"] for r in rs]) for b, rs in by.items()}
    out = {"bots": {}, "tests": {}}
    for b, rs in by.items():
        sc = [r["score"] for r in rs]
        out["bots"][b] = {"rounds": len(rs), "mean": r1(M[b]), "median": statistics.median(sc),
                          "won": sum(r["won"] for r in rs), "survived": sum(r["survived"] for r in rs),
                          "lost": sum(1 for r in rs if r["over"] and not r["won"]), "timed_out": sum(r["timedOut"] for r in rs),
                          "reached": dict(sorted(Counter(r["reached"] for r in rs).items())),
                          "moves_per_round": round(statistics.mean(len(r["moves"]) for r in rs), 1)}
    T = out["tests"]
    s, n, rnd = M.get("strong"), M.get("noisy"), M.get("random")
    a, b = st["skill_strong"], st["skill_random"]
    ok = None not in (s, n, rnd) and s >= a * n and n >= b * rnd and s > n > rnd
    T["skill_shows"] = {"pass": bool(ok), "measure": f"mean scores strong {r1(s)}, noisy {r1(n)}, random {r1(rnd)} "
                        f"(strong/noisy {s / n if n else float('inf'):.2f}, noisy/random {n / rnd if rnd else float('inf'):.2f}); need >= {a} and >= {b}, strictly rising"}

    worst = {k: M.get(k) for k in SIMPLE if k in M}
    ok = n is not None and all(v is not None and v < n for v in worst.values())
    T["no_simple_plan_wins"] = {"pass": bool(ok), "measure": f"noisy mean {r1(n)}; " + ", ".join(f"{k} {r1(v)}" for k, v in worst.items())}

    nz = by.get("noisy", [])
    lost = (sum(1 for r in nz if r["over"] and not r["won"]) / len(nz)) if nz else 0
    rows = []
    for step in range(0, 1 + max([r["reached"] for r in nz] or [0])):
        reached = [r for r in nz if r["reached"] >= step]
        if len(reached) < st["min_reach"]:
            break
        rows.append((step, len(reached), sum(1 for r in reached if r["failedAt"] == step)))
    k = len(rows) // 2
    pool = lambda xs: (sum(f for _, _, f in xs) / sum(m for _, m, _ in xs)) if xs and sum(m for _, m, _ in xs) else 0.0
    early, late = pool(rows[:k]), pool(rows[k:])
    ok = len(rows) >= 2 and lost >= st["harder_min_lost"] and late > 0 and late >= st["harder_factor"] * early
    T["it_gets_harder"] = {"pass": bool(ok), "measure": f"noisy lost {lost:.3f} of rounds (need {st['harder_min_lost']}); failure rate earlier half {early:.3f}, "
                           f"later half {late:.3f} (need later >= {st['harder_factor']} x earlier); per step "
                           + ", ".join(f"{s_}: {f_}/{m_}" for s_, m_, f_ in rows)}

    share = (sum(1 for r in nz if r["reached"] >= 1) / len(nz)) if nz else 0
    T["start_is_fair"] = {"pass": share >= st["start_fair"], "measure": f"noisy reached step 1 in {share:.2f} of rounds (need {st['start_fair']})"}

    sg = by.get("strong", [])
    mix = {}
    for r in sg:
        for m in r["moves"]:
            mix.setdefault(m["s"], Counter())[m["l"].split(":")[0]] += 1
    full = [s_ for s_ in sorted(mix) if sum(mix[s_].values()) >= st["min_moves"]]
    last = full[-1] if full else None
    d = tv(mix.get(0, Counter()), mix[last]) if last not in (None, 0) and 0 in mix else 0.0
    opens = {}
    for r in sorted(sg, key=lambda r: r["seed"])[: st["opening_rounds"]]:
        opens[r["seed"]] = tuple(m["l"] for m in r["moves"][: st["opening_moves"]])
    same = [(x, y) for i, x in enumerate(opens) for y in list(opens)[i + 1:] if opens[x] == opens[y]]
    ok = last not in (None, 0) and d >= st["mix_change"] and (not st["openings_gate"] or not same)
    T["rounds_differ"] = {"pass": bool(ok), "measure": f"move mix step 0 vs step {last}: {d:.2f} (need {st['mix_change']}); "
                          f"distinct openings in {len(opens)} seeded rounds: {len(set(opens.values()))}" + ("" if st["openings_gate"] else " (openings reported, not gated)")}

    g, sf = by.get("greedy", []), by.get("safe", [])
    risky_seen = any(m["r"] is not None for r in g + sf for m in r["moves"])
    gs = [r["score"] for r in g if r["survived"]]
    ss = [r["score"] for r in sf if r["survived"]]
    gsurv = len(gs) / len(g) if g else 0
    ssurv = len(ss) / len(sf) if sf else 0
    ok = risky_seen and gs and ss and statistics.mean(gs) > statistics.mean(ss) and gsurv < ssurv
    T["risk_pays"] = {"pass": bool(ok), "measure": ("no decision with a risky option was recorded; " if not risky_seen else "") +
                      f"mean score in survived rounds greedy {r1(mean(gs))} vs safe {r1(mean(ss))}; survived greedy {gsurv:.2f} vs safe {ssurv:.2f}"}
    # setup calibration: whether the game offers a risk-or-reward choice at all is gated on its own; whether taking it pays
    # (above) is only reported (see calibration.md)
    if st.get("risk_choice_gate"):
        T["risk_choice_exists"] = {"pass": bool(risky_seen), "measure": "a decision with a risky option was recorded" if risky_seen
                                   else "no decision with a risky option was recorded: the adapter found no risk-or-reward choice in the game"}
    for name, t in T.items():
        t["gates"] = name not in st["warn_only"]
    out["pass"] = all(t["pass"] for t in T.values() if t["gates"])
    return out


def settings(overrides=()):
    st = dict(DEFAULTS)
    st.update(json.loads((REPO / "ideas" / "check-settings.json").read_text()).get("gameplay", {}))
    for kv in overrides:
        key, val = kv.split("=", 1)
        st[key] = json.loads(val)
    return st


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("results")
    ap.add_argument("--md")
    ap.add_argument("--json")
    ap.add_argument("--set", action="append", default=[])
    a = ap.parse_args()
    data = json.loads(Path(a.results).read_text())
    st = settings(a.set)
    out = run_tests(data, st)
    out.update({"adapter": data["adapter"], "rounds": data["rounds"], "noise": data["noise"], "settings": st,
                "crashed": sum(1 for r in data["results"] if "error" in r), "page_errors": data.get("errors", [])[:5]})
    lines = [f"Part 1 (bots) for {data['adapter']}: {'PASS' if out['pass'] else 'FAIL'}  ({data['rounds']} seeded rounds a bot, noise {data['noise']}, {out['crashed']} crashed)"]
    for name, t in out["tests"].items():
        tag = ("pass" if t["pass"] else "FAIL") if t["gates"] else ("pass" if t["pass"] else "warn")
        lines.append(f"  {tag}  {name}: {t['measure']}")
    lines.append("  bots: " + "; ".join(f"{b} mean {v['mean']} won {v['won']} lost {v['lost']} timeout {v['timed_out']}" for b, v in out["bots"].items()))
    print("\n".join(lines))
    if a.md:
        Path(a.md).write_text("\n".join(lines) + "\n")
    if a.json:
        Path(a.json).write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
