#!/usr/bin/env python3
"""Export an old build of a game, with the shared engine and Phaser of the same commit, to serve as a site root.

usage: build.py NAME COMMIT FOLDER [--dest /home/claude/check-builds]
Writes DEST/NAME/{games/FOLDER, shared, vendor} from `git archive COMMIT`. The game then runs exactly as it did at that
commit (run.py --root DEST/NAME). The export is outside the repository and is never committed.
"""
import argparse
import shutil
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("commit")
    ap.add_argument("folder")
    ap.add_argument("--dest", default="/home/claude/check-builds")
    a = ap.parse_args()
    out = Path(a.dest) / a.name
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    tar = subprocess.run(["git", "-C", str(REPO), "archive", a.commit, f"games/{a.folder}", "shared", "vendor"],
                         check=True, capture_output=True).stdout
    subprocess.run(["tar", "-x", "-C", str(out)], input=tar, check=True)
    print(f"{out}: games/{a.folder} at {a.commit}, with shared/ and vendor/ of the same commit")


if __name__ == "__main__":
    main()
