#!/usr/bin/env python3
"""Inputs for the fresh judge contexts of a cycle, and collecting what they write back (plan rules 2 and 3).

Judges never see a card, a persona, an author or another verdict: every pitch they see has a blind id (P001 ...), drawn
once per cycle with a seed and kept in ideas/cycles/CYCLE/blind.json.

  judging.py CYCLE blind                     give every pitch of raw.jsonl a blind id
  judging.py CYCLE cleanup-in  [--per 15]    batches for the clean-up judges (pitches that passed form and dupes)
  judging.py CYCLE cleanup-out               read the judges' answers into cleanup.json (rules D, E, L)
  judging.py CYCLE web-in      [--per 3]     batches for the web checkers (pitches that passed clean-up)
  judging.py CYCLE web-out                   read checks/*.json into checks.md, checks-games.jsonl and cleanup.json
  judging.py CYCLE skeptic-in                one input per pitch kept by the web check, with its closest game
  judging.py CYCLE skeptic-out               read the skeptics' answers into idea-check.json
  judging.py CYCLE pairs-in   [--per 12]     the comparison schedule (both orders, persona judges)
  judging.py CYCLE pairs-out                 count wins (both orders must agree), rank, write idea-check.md
"""
import argparse
import csv
import json
import random
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
FIELDS = [("name", "Name"), ("one_line", "One line"), ("you_do", "You do"), ("you_decide", "You decide"),
          ("escalates", "It escalates"), ("late_vs_early", "Late vs early"), ("clip_moment", "Clip moment")]


def cdir(c):
    return REPO / "ideas" / "cycles" / str(c)


def jl(p):
    p = Path(p)
    return [json.loads(l) for l in p.read_text().splitlines() if l.strip()] if p.exists() else []


def jload(p, default):
    p = Path(p)
    return json.loads(p.read_text()) if p.exists() else default


def jsave(p, d):
    Path(p).write_text(json.dumps(d, ensure_ascii=False, indent=1))


def pitches(c):
    return {p["id"]: p for p in jl(cdir(c) / "raw.jsonl")}


def blind(c):
    return jload(cdir(c) / "blind.json", {})


def text_of(p, bid):
    return "\n".join([f"[{bid}]"] + [f"{lab}: {p.get(k, '')}" for k, lab in FIELDS])


def results(c):
    return jload(cdir(c) / "cleanup.json", {})


def passed(r, *checks):
    return all(r.get(k, {}).get("pass") for k in checks)


def log_judgment(c, rows):
    with open(REPO / "ideas" / "judgments.csv", "a", newline="") as f:
        csv.writer(f).writerows([[c, *r] for r in rows])


def cmd_blind(a):
    d = cdir(a.cycle)
    ids = sorted(pitches(a.cycle))
    rnd = random.Random(7000 + a.cycle)
    nums = list(range(1, len(ids) + 1))
    rnd.shuffle(nums)
    m = {pid: f"P{n:03d}" for pid, n in zip(ids, nums)}
    jsave(d / "blind.json", m)
    print(f"{len(m)} blind ids -> {d / 'blind.json'}")


def batches(items, per):
    return [items[i:i + per] for i in range(0, len(items), per)]


def cmd_cleanup_in(a):
    d, P, B, R = cdir(a.cycle), pitches(a.cycle), blind(a.cycle), results(a.cycle)
    todo = [pid for pid in sorted(P, key=lambda x: B[x]) if passed(R.get(pid, {}), "form", "dupes")]
    out = d / "judges" / "cleanup"
    out.mkdir(parents=True, exist_ok=True)
    for i, b in enumerate(batches(todo, a.per), 1):
        (out / f"in-{i}.md").write_text("\n\n".join(text_of(P[pid], B[pid]) for pid in b) + "\n")
    print(f"{len(todo)} pitches in {len(batches(todo, a.per))} batches -> {out}")


def cmd_cleanup_out(a):
    d, B, R = cdir(a.cycle), blind(a.cycle), results(a.cycle)
    back = {v: k for k, v in B.items()}
    got = 0
    rows = []
    for f in sorted((d / "judges" / "cleanup").glob("out-*.jsonl")):
        for j in jl(f):
            pid = back[j["id"]]
            r = R.setdefault(pid, {})
            fails = [k for k in ("D", "E", "L") if not j[k]["pass"]]
            r["rules"] = {"pass": not fails, "reason": "; ".join(f"{k}: {j[k]['reason']}" for k in ("D", "E", "L") if not j[k]["pass"])
                          or "D, E and L pass", "case_against": j.get("case_against", ""),
                          **{k: j[k] for k in ("D", "E", "L")}}
            got += 1
    jsave(d / "cleanup.json", R)
    print(f"read {got} clean-up verdicts")


def cmd_web_in(a):
    d, P, B, R = cdir(a.cycle), pitches(a.cycle), blind(a.cycle), results(a.cycle)
    todo = [pid for pid in sorted(P, key=lambda x: B[x]) if passed(R.get(pid, {}), "form", "dupes", "rules")]
    out = d / "judges" / "web"
    out.mkdir(parents=True, exist_ok=True)
    (d / "checks").mkdir(exist_ok=True)
    for i, b in enumerate(batches(todo, a.per), 1):
        (out / f"in-{i}.md").write_text("\n\n".join(text_of(P[pid], B[pid]) for pid in b) + "\n")
    print(f"{len(todo)} pitches in {len(batches(todo, a.per))} batches -> {out}")


def cmd_web_out(a):
    d, P, B, R = cdir(a.cycle), pitches(a.cycle), blind(a.cycle), results(a.cycle)
    back = {v: k for k, v in B.items()}
    lines, games = ["# Cycle %d: web checks\n" % a.cycle,
                    "One entry per pitch that passed clean-up (plan step 4). Label and verdict by the checker; every game found is "
                    "added to the avoid list.\n",
                    "| Pitch | Name | Searches | Label | Verdict | Closest game found | How ours differs |",
                    "| --- | --- | --- | --- | --- | --- | --- |"], []
    for f in sorted((d / "checks").glob("P*.json")):
        j = json.loads(f.read_text())
        pid = back[j["id"]]
        cg = j.get("closest_game") or {}
        keep = str(j.get("verdict", "")).lower().startswith("keep")
        R.setdefault(pid, {})["web"] = {"pass": keep, "reason": j.get("label", ""), "closest_game": cg,
                                        "searches": len(j.get("searches", []))}
        diff = (cg.get("how_ours_differs") or "").replace("|", "/").replace("\n", " ")
        lines.append(f"| {pid} ({j['id']}) | {P[pid]['name']} | {len(j.get('searches', []))} | {j.get('label', '')} | "
                     f"{'keep' if keep else 'drop'} | [{cg.get('name', '')}]({cg.get('link', '')}) | {diff} |")
        for g in j.get("games_found", []) + [{"name": x.get("name"), "link": x.get("link"), "one_line_rule": x.get("core_rule")}
                                             for x in j.get("closest", [])]:
            if g.get("name"):
                games.append({"name": g["name"], "link": g.get("link"), "one_line_rule": g.get("one_line_rule"),
                              "why_named": f"close to {P[pid]['name']} ({pid})"})
    (d / "checks.md").write_text("\n".join(lines) + "\n")
    with open(d / "checks-games.jsonl", "w", encoding="utf-8") as fh:
        for g in games:
            fh.write(json.dumps(g, ensure_ascii=False) + "\n")
    jsave(d / "cleanup.json", R)
    print(f"{len(lines) - 4} checks; {len(games)} games found")


def kept_by_web(c):
    R = results(c)
    return [pid for pid in pitches(c) if passed(R.get(pid, {}), "form", "dupes", "rules", "web")]


def cmd_skeptic_in(a):
    d, P, B, R = cdir(a.cycle), pitches(a.cycle), blind(a.cycle), results(a.cycle)
    out = d / "judges" / "skeptic"
    out.mkdir(parents=True, exist_ok=True)
    todo = sorted(kept_by_web(a.cycle), key=lambda x: B[x])
    for pid in todo:
        cg = R[pid]["web"].get("closest_game") or {}
        (out / f"{B[pid]}.md").write_text(text_of(P[pid], B[pid]) + "\n\nClosest existing game found by the web check: "
                                          f"{cg.get('name', 'none')} ({cg.get('link', '')}). How the pitch differs, as the "
                                          f"checker saw it: {cg.get('how_ours_differs', '')}\n")
    print(f"{len(todo)} skeptic inputs -> {out}")


def cmd_skeptic_out(a):
    d, P, B = cdir(a.cycle), pitches(a.cycle), blind(a.cycle)
    back = {v: k for k, v in B.items()}
    ic = jload(d / "idea-check.json", {})
    rows = []
    for f in sorted((d / "judges" / "skeptic").glob("P*.json")):
        j = json.loads(f.read_text())
        pid = back[j["id"]]
        qs = ["one_winning_move", "sameness", "costume", "clip"]
        fails = [q for q in qs if not j[q]["pass"]]
        verdict = "drop" if len(fails) >= 2 else ("keep, risk passed on" if fails else "keep")
        ic[pid] = {"blind": j["id"], "skeptic": j, "fails": fails, "verdict": verdict}
        for q in qs:
            rows.append([pid, "idea check: skeptic", q, "pass" if j[q]["pass"] else "fail", "", j[q]["reason"]])
        rows.append([pid, "idea check: skeptic", "verdict", verdict, f"{len(fails)} of 4 fail", "; ".join(fails)])
    jsave(d / "idea-check.json", ic)
    log_judgment(a.cycle, rows)
    print(f"{len(ic)} skeptic verdicts; kept {sum(1 for v in ic.values() if v['verdict'] != 'drop')}")


def cmd_pairs_in(a):
    """Every kept pitch meets at least 6 others; each pair is judged in both orders by two contexts that speak as the same
    persona; every pitch is judged by at least 3 personas."""
    d, P, B = cdir(a.cycle), pitches(a.cycle), blind(a.cycle)
    ic = jload(d / "idea-check.json", {})
    kept = sorted([pid for pid, v in ic.items() if v["verdict"] != "drop"], key=lambda x: B[x])
    rnd = random.Random(9000 + a.cycle)
    deck = json.loads((REPO / "ideas" / "seed-deck.json").read_text())
    personas = [p["name"] if isinstance(p, dict) else p for p in deck["personas"]]
    rounds = max(6, a.rounds)
    pairs, seen = [], set()
    n = len(kept)
    for r in range(rounds):
        order = kept[:]
        rnd.shuffle(order)
        for i in range(0, n - 1, 2):
            x, y = order[i], order[i + 1]
            key = tuple(sorted((x, y)))
            if key in seen:
                continue
            seen.add(key)
            pairs.append(list(key))
        if n % 2:
            x, y = order[-1], order[0]
            key = tuple(sorted((x, y)))
            if key not in seen:
                seen.add(key)
                pairs.append(list(key))
    rnd.shuffle(pairs)
    groups = batches(pairs, a.per)
    out = d / "judges" / "compare"
    out.mkdir(parents=True, exist_ok=True)
    sched = []
    for gi, g in enumerate(groups, 1):
        persona = personas[rnd.randrange(len(personas))]
        for side, flip in (("ab", False), ("ba", True)):
            items = g[:]
            if flip:
                items = items[::-1]
            txt = []
            for k, (x, y) in enumerate(items, 1):
                A, Bp = (y, x) if flip else (x, y)
                txt.append(f"## Pair {k}\n\nA:\n" + text_of(P[A], "A") + "\n\nB:\n" + text_of(P[Bp], "B"))
                sched.append({"file": f"{gi}{side}", "pair": k, "A": A, "B": Bp, "persona": persona})
            (out / f"in-{gi}{side}.md").write_text(f"Persona: {persona}\n\n" + "\n\n".join(txt) + "\n")
    jsave(out / "schedule.json", sched)
    cnt = {}
    for x, y in pairs:
        cnt[x] = cnt.get(x, 0) + 1
        cnt[y] = cnt.get(y, 0) + 1
    print(f"{len(kept)} pitches, {len(pairs)} pairs in {len(groups)} groups x 2 orders = {2 * len(groups)} judge files; "
          f"comparisons per pitch {min(cnt.values()) if cnt else 0}-{max(cnt.values()) if cnt else 0}")


def cmd_pairs_out(a):
    d, P, B = cdir(a.cycle), pitches(a.cycle), blind(a.cycle)
    out = d / "judges" / "compare"
    sched = jload(out / "schedule.json", [])
    ans = {}
    for f in out.glob("out-*.jsonl"):
        tag = f.stem[4:]
        for j in jl(f):
            ans[(tag, int(j["pair"]))] = j
    verdicts = {}
    for s in sched:
        j = ans.get((s["file"], s["pair"]))
        if not j:
            continue
        win = s["A"] if j["choice"].strip().upper().startswith("A") else s["B"]
        key = tuple(sorted((s["A"], s["B"])))
        verdicts.setdefault(key, []).append({"win": win, "persona": s["persona"], "why": j.get("why", ""), "file": s["file"]})
    ic = jload(d / "idea-check.json", {})
    stats = {pid: {"comparisons": 0, "wins": 0, "agreed": 0, "personas": set()} for pid, v in ic.items() if v["verdict"] != "drop"}
    rows = []
    for (x, y), vs in verdicts.items():
        for pid in (x, y):
            stats[pid]["comparisons"] += 1
            stats[pid]["personas"].update(v["persona"] for v in vs)
        if len(vs) == 2 and vs[0]["win"] == vs[1]["win"]:
            w = vs[0]["win"]
            stats[w]["wins"] += 1
            stats[x]["agreed"] += 1
            stats[y]["agreed"] += 1
            res = f"{w} wins"
        else:
            res = "orders disagree" if len(vs) == 2 else "missing an order"
        rows.append([f"{x} vs {y}", "idea check: comparison", "both orders", res, vs[0]["persona"] if vs else "",
                     " / ".join(v["why"] for v in vs)])
    for pid, s in stats.items():
        s["share"] = round(s["wins"] / s["comparisons"], 3) if s["comparisons"] else 0.0
        s["personas"] = sorted(s["personas"])
        ic[pid]["comparison"] = s
    jsave(d / "idea-check.json", ic)
    log_judgment(a.cycle, rows)
    ranked = sorted(stats, key=lambda p: (-stats[p]["share"], -stats[p]["wins"], B[p]))
    lines = [f"# Cycle {a.cycle}: idea check\n", "## Skeptic\n", "| Pitch | Name | One winning move | Sameness | Costume | Clip | Verdict |",
             "| --- | --- | --- | --- | --- | --- | --- |"]
    for pid in sorted(ic, key=lambda p: B[p]):
        sk = ic[pid]["skeptic"]
        cell = lambda q: ("pass" if sk[q]["pass"] else "**fail**") + ": " + sk[q]["reason"].replace("|", "/")
        lines.append(f"| {pid} | {P[pid]['name']} | {cell('one_winning_move')} | {cell('sameness')} | {cell('costume')} | "
                     f"{cell('clip')} | {ic[pid]['verdict']} |")
    lines += ["\n## Comparison (share of comparisons won, a win counted only when both orders agree)\n",
              "| Rank | Pitch | Name | Won | Compared | Share | Both orders agreed | Personas |", "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for i, pid in enumerate(ranked, 1):
        s = stats[pid]
        lines.append(f"| {i} | {pid} | {P[pid]['name']} | {s['wins']} | {s['comparisons']} | {s['share']} | {s['agreed']} | {len(s['personas'])} |")
    (d / "idea-check.md").write_text("\n".join(lines) + "\n")
    agree = sum(1 for vs in verdicts.values() if len(vs) == 2 and vs[0]["win"] == vs[1]["win"])
    print(f"{len(verdicts)} pairs; both orders agreed on {agree}; top: " + ", ".join(f"{P[p]['name']} {stats[p]['share']}" for p in ranked[:5]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cycle", type=int)
    ap.add_argument("cmd")
    ap.add_argument("--per", type=int, default=None)
    ap.add_argument("--rounds", type=int, default=6)
    a = ap.parse_args()
    defaults = {"cleanup-in": 15, "web-in": 3, "pairs-in": 12}
    if a.per is None:
        a.per = defaults.get(a.cmd, 10)
    fn = {"blind": cmd_blind, "cleanup-in": cmd_cleanup_in, "cleanup-out": cmd_cleanup_out, "web-in": cmd_web_in,
          "web-out": cmd_web_out, "skeptic-in": cmd_skeptic_in, "skeptic-out": cmd_skeptic_out, "pairs-in": cmd_pairs_in,
          "pairs-out": cmd_pairs_out}[a.cmd]
    fn(a)


if __name__ == "__main__":
    main()
