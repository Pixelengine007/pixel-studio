#!/usr/bin/env python3
"""Build ideas/avoid-list.jsonl: every idea the studio already has and every existing game it has found.

One line per item: id, name, one_line, rule, source, cycle, status (plus kind and link where known).
Sources, all under ideas/sources/ unless named:
  sheet-real-life.jsonl, sheet-invented.jsonl  the two 1000-idea Sheets (read with tools/ideas/sheet_rows.py)
  arcade/games.json, arcade/worlds/worlds.json which bank ideas were built, parked or skipped
  STUDIO_GAMES below                           the studio's own games in games/ that are not from the banks
  doc-pitches.jsonl, project-doc-pitches.jsonl pitches in the logs and the Project's idea docs
  existing-games.jsonl, project-doc-games.jsonl third-party games those docs name
  ideas/setup/fantasy/*.json, pass2/*.json      games found by the setup's web checks
  ideas/cycles/*/checks-games.jsonl             games found by later cycles' web checks (if any)
  ideas/cycles/*/raw.jsonl                      every pitch the loop's writers wrote, with its fate in the cycle
Ids: r<n> and w<n> are Sheet idea numbers (real-life, invented worlds); g-, p- and x- are studio games,
pitches and existing games; c<cycle>-<card>-p<n> are the loop's own pitches. The script is deterministic: running it again gives the same file.
Usage: avoid_build.py [--out ideas/avoid-list.jsonl]
"""
import argparse
import glob
import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SRC = REPO / "ideas" / "sources"

# The studio's own games in games/ that do not come from the two banks (folder -> name, one line, rule).
STUDIO_GAMES = {
    "night-train": ("The Night Train", "A closed train carriage with false passengers; in each tunnel's dark they get up and come for you; find the key and unlock the door.", "Search luggage in the light; in the dark walk softly or sit beside a real passenger."),
    "toy-train": ("The Night Train (grey toy)", "Grey toy of The Night Train: one carriage, tunnels, false passengers.", "Search in the light; hide or keep still in the dark."),
    "floor-thirteen": ("Floor Thirteen", "A night porter drives a hotel lift by hand; one caller who rings is not a guest but looks like one.", "Drive the lift to callers and decide whom to let in by looking."),
    "toy-thirteen": ("Floor Thirteen (grey toy)", "Grey toy of Floor Thirteen: drive the lift, read the call board against the corridor lamps.", "Pick up callers; refuse the one ringing from the dark."),
    "hearsay": ("Hearsay", "Village horror: the thing takes whoever sleeps alone; pair villagers into houses while feuds grow each night.", "Pair people into houses so nobody sleeps alone; foes won't share a roof."),
    "toy-hearsay": ("Hearsay (grey toy)", "Grey toy of Hearsay: pair villagers into houses before night; feuds grow.", "Pair people so nobody sleeps alone."),
    "black-box": ("Black Box", "A crashed cabin seen from above; only the seatbelt signs give light; something moves between rows while its sign is off.", "Move through lit rows, light a row by tapping, reach the cockpit before the smoke."),
    "toy-blackbox": ("Black Box (grey toy)", "Grey toy of Black Box: seatbelt signs on their own clocks are the only light.", "Cross the cabin while it moves only in dark rows."),
    "thin-ice": ("Thin Ice", "Cross a frozen lake; something under the ice hears your steps and comes up where it thinks you will be.", "Walk softly or stamp to send it to the sound."),
    "toy-ice": ("Thin Ice (grey toy)", "Grey toy of Thin Ice: something under the ice follows your steps.", "Misdirect it with stamps while crossing."),
    "fist-fight": ("Fist Fight", "A plain 1 vs 1 side-view fist fight against a computer opponent.", "Guard, step and punch when he is open."),
    "toy-first-sight": ("First Sight (grey toy)", "Ducklings follow the first thing they see; stage what each newborn sees.", "Throw bread and work gates so each hatchling sees its mother first."),
    "tanglefoot": ("Tanglefoot", "Run rings round stone giants with a rope and pull them over, toppling them like dominoes, in one night.", "Lure giants, ring them with the rope, pull so they fall into each other."),
    "toy-giants": ("Tanglefoot (grey toy)", "Grey toy of Tanglefoot: rope and giants; ring, then pull.", "Ring a giant with the rope and pull it over."),
    "night-ferry": ("Night Ferry", "Side view: balance a ferry of spirits as they slide.", "Shift to balance a tipping boat."),
    "night-ferry-river": ("River Run", "Steer a ferry down a night river; sharp turns make spirits slide off.", "Steer and dodge; rescue spirits that drift away."),
    "red-dot": ("Red Dot", "Cats and a laser pointer: lure cats into a carrier.", "Lead cats with a dot they chase."),
    "shell-swap": ("Shell Swap", "Hermit crab vacancy chains: place shells so crabs swap in a chain.", "Place shells to trigger a size-ordered swap chain."),
    "sky-stack": ("Sky Stack", "One-tap stacking with real physics sway; the tower reacts to wind.", "Drop blocks at the right moment to keep a swaying tower up."),
    "look-figure": (None, None, None),  # a proof sheet of Night Train figures, not a game
}


def norm(name):
    s = re.sub(r"\(.*?\)", "", name or "").lower()
    s = s.replace("&", "and")
    return re.sub(r"[^a-z0-9]+", "", s)


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", (name or "").lower()).strip("-")[:48]


def jl(path):
    p = Path(path)
    if not p.exists():
        return []
    with open(p, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


WEAK = ("no description", "not stated", "dropped:", "listed 5 dec", "pitched with", "horror pitch", "one of my",
        "pocketforge concept", "concept ranked", "not picked at", "dropped 10 dec")


def weak_text(line):
    """Some log entries name an idea without describing it (e.g. "Horror idea listed 5 Dec; no description in
    notes.", "Dropped: crowded.", "PocketForge concept, rejected."). Their text says nothing about the idea, so they are kept by name only."""
    return any(k in (line or "").lower() for k in WEAK)


def rule_of_pitch(pitch, kind):
    """The Sheets have no rule column: take the clause after the first ';' (most pitches are 'premise; rule'),
    else the idea's type."""
    if ";" in pitch:
        return pitch.split(";", 1)[1].strip().rstrip(".")
    return kind


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "ideas" / "avoid-list.jsonl"))
    args = ap.parse_args()
    items, by_norm = [], {}

    def add(item, key=None):
        key = key or norm(item["name"])
        if key in by_norm:
            return by_norm[key]
        item.setdefault("cycle", 0)
        items.append(item)
        by_norm[key] = item
        return item

    built = {}
    for f, prefix in ((REPO / "arcade" / "games.json", "r"), (REPO / "arcade" / "worlds" / "worlds.json", "w")):
        for g in json.loads(f.read_text()):
            built[(prefix, g["n"])] = (g.get("status"), g.get("slug"))

    for fname, prefix, label in (("sheet-real-life.jsonl", "r", "Sheet 1000 game ideas (real life)"),
                                 ("sheet-invented.jsonl", "w", "Sheet 1000 invented-world ideas")):
        for r in jl(SRC / fname):
            status = "bank-pass" if r["verdict"] == "Pass" else "bank-reject"
            st, sl = built.get((prefix, r["num"]), (None, None))
            if st in ("built", "parked", "skipped"):
                status = st
            add({"id": f"{prefix}{r['num']}", "name": r["name"], "one_line": r["pitch"],
                 "rule": rule_of_pitch(r["pitch"], r["type"]), "kind": r["type"],
                 "source": f"{label}, row {r['sheet_row']}", "cycle": 0, "status": status,
                 **({"folder": f"games/{sl}"} if sl and st == "built" else {})}, key=f"{prefix}:{norm(r['name'])}")

    # The studio's own games. A name already in a bank stays under its bank id.
    bank_names = {norm(i["name"]) for i in items}
    for folder, (name, line, rule) in STUDIO_GAMES.items():
        if not name:
            continue
        add({"id": f"g-{folder}", "name": name, "one_line": line, "rule": rule,
             "source": f"games/{folder}", "status": "built"}, key=f"g:{norm(name)}")

    studio_names = {norm(v[0]) for v in STUDIO_GAMES.values() if v[0]}
    for fname in ("doc-pitches.jsonl", "project-doc-pitches.jsonl"):
        for p in jl(SRC / fname):
            n = norm(p["name"])
            if n in bank_names or n in studio_names:
                continue  # already in under its bank or game id
            line = p.get("one_line") or p["name"]
            item = {"id": f"p-{slug(p['name'])}", "name": p["name"], "one_line": line,
                    "rule": p.get("rule") or "", "source": p.get("source", fname), "status": p.get("status", "pitched")}
            if weak_text(line):
                item["note"], item["one_line"], item["name_only"] = line, p["name"], True
                if "not stated" in item["rule"].lower():
                    item["rule"] = ""
            add(item, key=f"p:{n}")

    taken_ids = set()

    def add_game(name, rule, link, named_in, why):
        if not name:
            return
        key = f"x:{norm(name)}"
        if key in by_norm:
            it = by_norm[key]
            if link and not it.get("link"):
                it["link"] = link
            return
        line = f"{name}: {rule}" if rule else f"{name} (an existing game; {why})"
        xid = f"x-{slug(name)}"
        if xid in taken_ids:                       # two different names can slug alike (Duck Duck Goose (Steam) / !)
            n2 = 2
            while f"{xid}-{n2}" in taken_ids:
                n2 += 1
            xid = f"{xid}-{n2}"
        taken_ids.add(xid)
        add({"id": xid, "name": name, "one_line": line, "rule": rule or "",
             "source": f"{named_in} ({why})" if why else named_in, "status": "existing", "link": link}, key=key)

    for fname in ("existing-games.jsonl", "project-doc-games.jsonl"):
        for g in jl(SRC / fname):
            add_game(g["name"], g.get("one_line_rule"), g.get("link"), g.get("named_in", fname), g.get("why_named", ""))
    for f in sorted(glob.glob(str(REPO / "ideas" / "setup" / "fantasy" / "*.json")) +
                    glob.glob(str(REPO / "ideas" / "setup" / "fantasy" / "pass2" / "*.json"))):
        d = json.loads(Path(f).read_text())
        for g in d.get("games_found", []) + d.get("closest", []):
            add_game(g.get("name"), g.get("one_line_rule") or g.get("core_rule"), g.get("link"),
                     "setup fantasy web check", f"close to {d['name']}")
    for f in sorted(glob.glob(str(REPO / "ideas" / "cycles" / "*" / "checks-games.jsonl"))):
        cyc = int(Path(f).parent.name)
        for g in jl(f):
            add_game(g.get("name"), g.get("one_line_rule"), g.get("link"), f"cycle {cyc} web check", g.get("why_named", ""))
            by_norm[f"x:{norm(g.get('name'))}"].setdefault("cycle", cyc)

    # the loop's own pitches: every idea already written stays on the list, with how far it got
    for f in sorted(glob.glob(str(REPO / "ideas" / "cycles" / "*" / "raw.jsonl"))):
        cdir = Path(f).parent
        cyc = int(cdir.name)
        res = json.loads((cdir / "cleanup.json").read_text()) if (cdir / "cleanup.json").exists() else {}
        ic = json.loads((cdir / "idea-check.json").read_text()) if (cdir / "idea-check.json").exists() else {}
        picks = (cdir / "picks.md").read_text() if (cdir / "picks.md").exists() else ""
        for p in jl(f):
            r = res.get(p["id"], {})
            status = "cycle-pitch"
            for check, label in (("form", "cycle-dropped-form"), ("dupes", "cycle-dropped-duplicate"),
                                 ("rules", "cycle-dropped-rules"), ("web", "cycle-dropped-exists")):
                if check in r and not r[check].get("pass"):
                    status = label
                    break
            else:
                if ic.get(p["id"], {}).get("verdict") == "drop":
                    status = "cycle-dropped-skeptic"
                elif p["id"] in picks:
                    status = "cycle-picked"
                elif p["id"] in ic:
                    status = "cycle-kept"
            add({"id": p["id"], "name": p["name"], "one_line": p["one_line"], "rule": p.get("you_decide", ""),
                 "you_do": p.get("you_do", ""), "you_decide": p.get("you_decide", ""),
                 "source": f"cycle {cyc} writer, card {p['card']}", "status": status, "cycle": cyc, "kind": "pitch"},
                key=f"pitch:{p['id']}")

    with open(args.out, "w", encoding="utf-8") as f:
        for it in items:
            out = {k: it.get(k) for k in ("id", "name", "one_line", "rule", "source", "cycle", "status")}
            for extra in ("kind", "link", "folder", "note", "name_only", "you_do", "you_decide"):
                if it.get(extra):
                    out[extra] = it[extra]
            f.write(json.dumps(out, ensure_ascii=False) + "\n")
    from collections import Counter
    c = Counter(it["status"] for it in items)
    ids = [it["id"] for it in items]
    assert len(ids) == len(set(ids)), "ids repeat"
    print(f"{args.out}: {len(items)} items; " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())))


if __name__ == "__main__":
    main()
