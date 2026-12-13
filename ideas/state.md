# Idea loop: state

**Cycle:** 0 (setup). **Next step:** cycle 1, step 1: deal 15 seed cards (`python3 tools/ideas/deal.py 1 --write`), then
step 2: one fresh context per card with the plan's generation prompt (the 30 avoid-list items nearest each card:
`python3 tools/ideas/dupes.py similar "<card as one line>" -k 30`).

Plan: Claude Project doc `claude/2026-12-13-idea-plan.md` (read it whole at the start of every run).

## Setup, once: done 13-14 Dec 2026

| Step | Status | Where |
| --- | --- | --- |
| 1. Avoid list | done: 2,642 items (2,000 bank ideas, 13 studio games, 211 pitches incl. 63 premises dropped as taken, 418 existing games) | `avoid-list.jsonl`, built by `tools/ideas/avoid_build.py` from `sources/` |
| 2. Near-duplicate script | done: all-MiniLM-L6-v2 (verified), cut-off moved 0.80 → 0.70 after reading 64 pairs | `tools/ideas/dupes.py`, `calibration.md` §2 |
| 3. Seed deck | done; 40 personas added to the plan's 20 so that "no persona twice within 4 cycles" can be met (it cannot with 20 and 15 cards a cycle) | `seed-deck.json`, `tools/ideas/deal.py` |
| 4. Gameplay check | done: all four parts built and run on the five builds with a known verdict; gets all five right after the changes in `calibration.md` §3. Outrun the Flock skipped (build gone) | `tools/gameplay_check/`, `calibration.md`, `setup/` |
| 5. Fantasy test | done: 5 of 12 new at the rule level (two web-check passes) | `setup/fantasy-test.md` |

## Carry into the next runs

- The gameplay check is fitted to five builds and weak on "too easy" and "the same after a while" (`calibration.md` §5).
  Watch plan rule 12: if every toy passes three cycles in a row, tighten (first: a minimum share of noisy losses in "it gets
  harder"; "rounds differ" back in the gate) and say so.
- Cycle 1: read 20 real pitch-to-avoid pairs near the 0.70 cut-off and move it if needed (§2).
- Web checks must be as thorough as the fantasy test's second pass (every site, several phrasings, three closest opened): a
  single quick pass called 9 of 12 ideas new where the thorough one found same-rule games for 4 of them.
- Part 2 passes any toy that writes its rules on screen; consider showing a second set of frames with the words covered.
- At most 20 fresh contexts can run at once in this harness; 15 generation contexts and the comparison judges fit in batches.
- Every build's adapter must be written by a context that did not build the toy (rule 2); `tools/gameplay_check/README.md` is
  the spec, `adapters/hearsay.js` the reference.
- Thomas's decisions go in the Project doc `claude/creative-log-part-2.md` (rule 14).
