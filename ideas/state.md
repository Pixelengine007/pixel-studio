# Idea loop: state

**Cycle:** 1. **Current step:** 7, build the 3 toys of `cycles/1/picks.md` (Two Hoses, Crocodile Line, Ride Out the wildcard); builders are fresh contexts with `ideas/briefs/toy-builder.md`. Then step 8, the gameplay check.
`python3 tools/ideas/judging.py 1 web-in`, checkers per `ideas/briefs/web-check.md`, then `judging.py 1 web-out`.
Done: step 1 (`cycles/1/cards.json`), step 2 (`cycles/1/raw.jsonl`, 120 pitches), step 3 (115 left).

How a cycle is run with the scripts (judges are fresh contexts that read `ideas/briefs/*.md`):
1. `tools/ideas/deal.py N --write`; avoid samples and prompts as in `cycles/1/gen/prompt-*.txt` (the plan's prompt plus
   the clean-up's form rules).
2. One writer per card (a fresh context) saves `cycles/N/gen/<card>.md`; `tools/ideas/cleanup.py N parse`.
3. `cleanup.py N form`, `cleanup.py N dupes`, `judging.py N blind`, `judging.py N cleanup-in`, judges, `cleanup-out`.
4. `judging.py N web-in`, web checkers write `cycles/N/checks/P###.json`, `judging.py N web-out`.
5. `judging.py N skeptic-in`, one skeptic per pitch, `skeptic-out`; `judging.py N pairs-in`, comparison judges,
   `pairs-out`.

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
