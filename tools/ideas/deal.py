#!/usr/bin/env python3
"""Deal the seed cards of one cycle of the idea loop (plan: "The seed deck", dealing rule).

usage: deal.py CYCLE [--write] [--extra 5]
  15 cards: one kind of play, one twist move, one source, one persona and one premise type each.
  - 8 real-world and 7 impossible premises in odd cycles, 7 and 8 in even cycles.
  - No kind of play twice in a cycle; no persona used in the 3 cycles before (so none twice within 4 cycles).
  - Least recently used first, ties broken at random (the random source is seeded by the cycle, so a deal can be repeated).
  - Once 20 toys have a verdict (seed-deck.json: dealing_rule.toys_with_verdict), kinds of play whose toys pass the gameplay
    check most often are dealt twice as often, but at least 30% of cards stay fully random.
  - --extra N deals N more cards (the clean-up step's one extra deal) that use no kind or persona of this cycle's first deal.
Without --write it prints the cards. With --write it writes ideas/cycles/<CYCLE>/cards.json (or adds the extra cards to it)
and updates last_used in ideas/seed-deck.json.
"""
import argparse
import json
import random
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DECK = REPO / "ideas" / "seed-deck.json"


def lru(items, rng, k, ok=lambda x: True):
    pool = [x for x in items if ok(x)]
    rng.shuffle(pool)
    pool.sort(key=lambda x: -1 if x.get("last_used") is None else x["last_used"])
    return pool[:k]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cycle", type=int)
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--extra", type=int, default=0)
    a = ap.parse_args()
    deck = json.loads(DECK.read_text())
    rule = deck["dealing_rule"]
    n = a.extra or rule["cards_per_cycle"]
    rng = random.Random(1000 + a.cycle * 7 + (a.extra and 99))
    out_dir = REPO / "ideas" / "cycles" / str(a.cycle)
    existing = json.loads((out_dir / "cards.json").read_text())["cards"] if a.extra and (out_dir / "cards.json").exists() else []
    used_kinds = {c["kind"] for c in existing}
    used_personas = {c["persona"] for c in existing}

    # premise types: 8/7 in odd cycles, 7/8 in even ones; extra cards alternate
    if a.extra:
        premises = [("real-world", "impossible")[i % 2] for i in range(n)]
    else:
        real = 8 if a.cycle % 2 == 1 else 7
        premises = ["real-world"] * real + ["impossible"] * (n - real)
    rng.shuffle(premises)

    # kinds of play: none twice in a cycle; weighted by gameplay-check results once 20 toys have a verdict
    kinds_ok = lambda k: k["name"] not in used_kinds
    if rule.get("toys_with_verdict", 0) >= 20 and deck.get("kind_results"):
        res = deck["kind_results"]
        rate = {k: (v["passed"] + 1) / (v["total"] + 2) for k, v in res.items()}
        good = {k for k, r in rate.items() if r >= sorted(rate.values())[len(rate) // 2]}
        n_random = max(round(0.3 * n + 0.49), 1)
        pool = [k for k in deck["kinds_of_play"] if kinds_ok(k)]
        weights = [2 if k["name"] in good else 1 for k in pool]
        kinds = []
        rand_part = lru(pool, rng, n_random)
        kinds += rand_part
        rest = [k for k in pool if k not in kinds]
        rw = [w for k, w in zip(pool, weights) if k in rest]
        while len(kinds) < n and rest:
            k = rng.choices(rest, weights=rw)[0]
            i = rest.index(k); rest.pop(i); rw.pop(i)
            kinds.append(k)
    else:
        kinds = lru(deck["kinds_of_play"], rng, n, kinds_ok)
    if len(kinds) < n:
        raise SystemExit("not enough kinds of play left for this deal")

    # personas: none used in the last 3 cycles, none twice in this cycle
    def persona_ok(p):
        lu = p.get("last_used")
        return p["name"] not in used_personas and (lu is None or lu <= a.cycle - 4)
    personas = lru(deck["personas"], rng, n, persona_ok)
    if len(personas) < n:
        raise SystemExit(f"only {len(personas)} personas are free under the 4-cycle rule")

    twists = (lru(deck["twist_moves"], rng, len(deck["twist_moves"])) * 3)[:n]
    sources = [s for s in deck["sources"] if s.get("available", True)]
    sources = (lru(sources, rng, len(sources)) * 4)[:n]
    rng.shuffle(twists)
    rng.shuffle(sources)

    start = len(existing)
    cards = [{"id": f"c{a.cycle}-{start + i + 1:02d}", "kind": kinds[i]["name"], "kind_group": kinds[i]["group"],
              "twist": twists[i]["name"], "source": sources[i]["name"], "persona": personas[i]["name"],
              "premise": premises[i]} for i in range(n)]
    for c in cards:
        print(json.dumps(c, ensure_ascii=False))
    if a.write:
        out_dir.mkdir(parents=True, exist_ok=True)
        all_cards = existing + cards
        (out_dir / "cards.json").write_text(json.dumps({"cycle": a.cycle, "cards": all_cards}, indent=1, ensure_ascii=False) + "\n")
        names = {"kinds_of_play": {c["kind"] for c in cards}, "twist_moves": {c["twist"] for c in cards},
                 "sources": {c["source"] for c in cards}, "personas": {c["persona"] for c in cards}}
        for key, used in names.items():
            for item in deck[key]:
                if item["name"] in used:
                    item["last_used"] = a.cycle
        DECK.write_text(json.dumps(deck, indent=2, ensure_ascii=False) + "\n")
        print(f"wrote {out_dir / 'cards.json'} ({len(all_cards)} cards) and updated {DECK}")


if __name__ == "__main__":
    main()
