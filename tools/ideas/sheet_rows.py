#!/usr/bin/env python3
"""Turn saved Claude Docs `readCells` results of an idea Sheet into one JSONL file.

The two 1000-idea Sheets can only be read through the Claude Docs connector, in
blocks of a few hundred rows. Each block's result is saved to a file by the
client. This script reads those files (either the raw JSON text, or the client's
[{"type":"text","text": ...}] wrapper), checks that every row from 2 to the last
is there exactly once, and writes one line per idea.

Usage: sheet_rows.py OUT.jsonl SHEET_URL REVISION FILE [FILE ...]
"""
import json
import sys

COLS = ["num", "name", "pitch", "verdict", "your_pick", "score", "reel", "build",
        "why", "claude_pick", "type", "feel", "controls", "clip"]


def load(path):
    raw = open(path, encoding="utf-8").read().strip()
    data = json.loads(raw)
    if isinstance(data, list):  # the client's wrapper
        data = json.loads("".join(part["text"] for part in data if part.get("type") == "text"))
    return data["value"]


def cell(v):
    if isinstance(v, dict) and "value" in v:  # a formula: keep its value
        v = v["value"]
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return v


def main():
    out, url, revision, files = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4:]
    rows = {}
    for f in files:
        val = load(f)
        if val["revision"] != revision:
            sys.exit(f"{f}: revision {val['revision']}, expected {revision}")
        for k, r in val["rows"].items():
            k = int(k)
            if k == 1:
                assert r[:3] == ["#", "Idea", "Pitch"], r
                continue
            if k in rows:
                sys.exit(f"row {k} twice")
            rows[k] = [cell(x) for x in r] + [None] * (len(COLS) - len(r))
    last = max(rows)
    missing = [k for k in range(2, last + 1) if k not in rows]
    if missing:
        sys.exit(f"missing rows: {missing[:10]}")
    nums = [r[0] for r in rows.values()]
    if len(set(nums)) != len(nums):
        sys.exit("an idea number repeats")
    with open(out, "w", encoding="utf-8") as fh:
        for k in sorted(rows):
            d = dict(zip(COLS, rows[k]))
            d["sheet_row"] = k
            d["sheet"] = url
            fh.write(json.dumps(d, ensure_ascii=False) + "\n")
    print(f"{out}: {len(rows)} ideas (rows 2-{last}), revision {revision}")


if __name__ == "__main__":
    main()
