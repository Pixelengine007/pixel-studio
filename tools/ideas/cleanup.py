#!/usr/bin/env python3
"""Cycle step 3 helpers (plan: "Clean up").

  cleanup.py CYCLE parse   read ideas/cycles/CYCLE/gen/<card>.md (the writers' answers) into raw.jsonl, 8 pitches a card
  cleanup.py CYCLE form    the measurable pitch rules: every field filled, name <= 2 words, one line <= 15, others <= 20
  cleanup.py CYCLE dupes   near-duplicates above the cut-off (ideas/check-settings.json) against the avoid list, and against
                           pitches of this cycle that were kept before (the first of a pair stays)

The rules that need reading (a real decision, an escalation that adds something, a late-vs-early difference) are judged
by fresh contexts, not here. Results go to ideas/cycles/CYCLE/cleanup.json, one entry per pitch.
"""
import argparse
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
FIELDS = [("name", "Name"), ("one_line", "One line"), ("you_do", "You do"), ("you_decide", "You decide"),
          ("escalates", "It escalates"), ("late_vs_early", "Late vs early"), ("clip_moment", "Clip moment")]
LIMITS = {"name": 2, "one_line": 15}
OTHER_LIMIT = 20


def cdir(cycle):
    return REPO / "ideas" / "cycles" / str(cycle)


def words(s):
    return len([w for w in re.split(r"\s+", s.strip()) if w])


def parse_answer(text):
    """The write-ups under '## Step 4': blocks that start with 'Name:'."""
    m = re.search(r"^#+\s*Step 4\b.*$", text, re.M | re.I)
    if not m:
        raise ValueError("no '## Step 4' heading")
    body = text[m.end():]
    nxt = re.search(r"^#+\s", body, re.M)
    if nxt:
        body = body[: nxt.start()]
    labels = "|".join(re.escape(lab) for _, lab in FIELDS)
    pitches, cur = [], None
    for raw in body.splitlines():
        line = raw.strip().strip("*_ ").replace("**", "")
        line = re.sub(r"^[-•]\s*", "", line)
        mm = re.match(rf"^({labels})\s*:\s*(.*)$", line, re.I)
        if not mm:
            continue
        lab, val = mm.group(1).lower(), mm.group(2).strip().strip("*_ ")
        key = next(k for k, l in FIELDS if l.lower() == lab)
        if key == "name":
            cur = {}
            pitches.append(cur)
        if cur is not None:
            cur[key] = val
    return pitches


def cmd_parse(a):
    d = cdir(a.cycle)
    cards = json.loads((d / "cards.json").read_text())
    cards = cards["cards"] if isinstance(cards, dict) else cards
    out, problems = [], []
    for c in cards:
        f = d / "gen" / f"{c['id']}.md"
        if not f.exists():
            problems.append(f"{c['id']}: no answer file")
            continue
        ps = parse_answer(f.read_text())
        if len(ps) != 8:
            problems.append(f"{c['id']}: {len(ps)} write-ups, not 8")
        for i, p in enumerate(ps, 1):
            rec = {"id": f"{c['id']}-p{i}", "card": c["id"]}
            rec.update({k: p.get(k, "") for k, _ in FIELDS})
            out.append(rec)
    with open(d / "raw.jsonl", "w", encoding="utf-8") as fh:
        for r in out:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"{len(out)} pitches from {len(cards)} cards -> {d / 'raw.jsonl'}")
    for p in problems:
        print("PROBLEM", p)


def load(d):
    return [json.loads(l) for l in (d / "raw.jsonl").read_text().splitlines() if l.strip()]


def load_results(d):
    f = d / "cleanup.json"
    return json.loads(f.read_text()) if f.exists() else {}


def save_results(d, res):
    (d / "cleanup.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))


def cmd_form(a):
    d = cdir(a.cycle)
    res = load_results(d)
    bad = 0
    for p in load(d):
        fails = []
        for k, lab in FIELDS:
            v = (p.get(k) or "").strip()
            if not v:
                fails.append(f"{lab} empty")
                continue
            lim = LIMITS.get(k, OTHER_LIMIT)
            if words(v) > lim:
                fails.append(f"{lab} {words(v)} words > {lim}")
        r = res.setdefault(p["id"], {})
        r["form"] = {"pass": not fails, "reason": "; ".join(fails) or "all fields filled, within the word limits"}
        bad += bool(fails)
    save_results(d, res)
    print(f"form: {bad} of {len(res)} fail")


def cmd_dupes(a):
    sys.path.insert(0, str(Path(__file__).parent))
    import dupes  # noqa: E402
    import numpy as np
    d = cdir(a.cycle)
    res = load_results(d)
    cut = json.loads((REPO / "ideas" / "check-settings.json").read_text())["dupe_cut"]
    pitches = load(d)
    own = f"c{a.cycle}-"
    all_avoid = [x for x in dupes.load_jsonl(dupes.AVOID) if not x["id"].startswith(own)]   # never this cycle's own pitches
    names = {dupes.norm_name(x["name"]): x for x in all_avoid}
    avoid = dupes.compared(all_avoid)
    emb = dupes.Embedder()
    P = emb.embed([dupes.pitch_text(p) for p in pitches])
    A = emb.embed([dupes.pitch_text(x) for x in avoid])
    sa, sp = P @ A.T, P @ P.T
    kept = []
    for i, p in enumerate(pitches):
        j = int(sa[i].argmax())
        near = {"avoid_max": round(float(sa[i, j]), 3), "avoid_nearest": f"{avoid[j]['id']} {avoid[j]['name']}"}
        same = names.get(dupes.norm_name(p["name"]))
        prev = max(kept, key=lambda k: sp[i, k]) if kept else None
        if prev is not None:
            near["cycle_max"] = round(float(sp[i, prev]), 3)
            near["cycle_nearest"] = f"{pitches[prev]['id']} {pitches[prev]['name']}"
        fails = []
        if near["avoid_max"] > cut:
            fails.append(f"{near['avoid_max']} against {near['avoid_nearest']}")
        if prev is not None and near["cycle_max"] > cut:
            fails.append(f"{near['cycle_max']} against {near['cycle_nearest']} of this cycle")
        if same:
            near["same_name"] = f"{same['id']} {same['name']}"
        r = res.setdefault(p["id"], {})
        r["dupes"] = {"pass": not fails, "reason": "; ".join(fails) or f"nearest {near['avoid_max']} ({near['avoid_nearest']})", **near}
        if not fails:
            kept.append(i)
    save_results(d, res)
    nd = sum(1 for r in res.values() if not r.get("dupes", {}).get("pass", True))
    print(f"dupes at cut {cut}: {nd} of {len(pitches)} dropped; same name as an avoid-list item: "
          f"{sum(1 for r in res.values() if r.get('dupes', {}).get('same_name'))}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cycle", type=int)
    ap.add_argument("cmd", choices=["parse", "form", "dupes"])
    a = ap.parse_args()
    {"parse": cmd_parse, "form": cmd_form, "dupes": cmd_dupes}[a.cmd](a)


if __name__ == "__main__":
    main()
