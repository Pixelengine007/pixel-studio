# Idea loop: state

**Cycle:** 2. **Current step:** 8 part 1 (adapter writers launched, 14 Dec ~15:20). Step 7 done: all three toys
built and verified by me (bot_test, folder name without games/ prefix): toy-driftprobe (intended 75%),
toy-chipper (88%), toy-foam (100%); trivial strategies 0% everywhere; committed. Deep web re-check: all 3 keep.
When adapters land: run part 1 (`python3 tools/gameplay_check/run.py <adapter> --rounds 200` then `tests.py`),
part 2 (first_look.py, 5 fresh viewers per toy, truth.md BEFORE answers, viewer ids continue from v20), part 3
(defect_strips.py + reviewer on setup/defects/rows.md), part 4 (part4-brief.md, judge gets rounds file + part 1
summary; a measure may fail a toy only if it passes every known-pass build in setup/gameplay-check/results/).
One fix aimed at the failed test, then kill on a second fail. Log every verdict in judgments.csv.
- Picks (in `cycles/2/picks.md`, logged in judgments.csv): 1. **Drift Probe** c2-10-p2/P034 (seeking, 0.818) →
  `games/toy-driftprobe`; 2. **Chipper Tangle** c2-03-p8/P032 (shape-shift and merge, 0.700) → `games/toy-chipper`;
  wildcard **Soap Foam** c2-15-p7/P111 (exerting, 0.429) → `games/toy-foam`.
- Steps 1-5 done and committed: 120 pitches, 108 clean, all 108 web-checked (719 games on the avoid list),
  skeptic kept 30 of 108 (the second-best question fails 105 of 108 on one-winning-move; all three picks carry
  that one fail), 165 blind pairs in both orders, 106 agreed. Avoid list rebuilt: 3,560 items.
- Pause of 14 Dec 12:11 lifted by Thomas's "contineu" at 14:32.
- Next after the deep re-check: build briefs in `cycles/2/build/` (pitch block from picks.md + design against the
  skeptic risk first + closest game + scope notes: status().step real steps, risky play pays, rounds differ by
  seed), 3 builders (sonnet, `briefs/toy-builder.md`), verify bot tests myself, commit; then step 8 parts 1-4,
  one fix then kill; reels only for passers; shelf, kill notes, results, state, report.



How a cycle is run with the scripts (judges are fresh contexts that read `ideas/briefs/*.md`):
1. `tools/ideas/deal.py N --write`; avoid samples and prompts as in `cycles/1/gen/prompt-*.txt` (the plan's prompt plus
   the clean-up's form rules).
2. One writer per card (a fresh context) saves `cycles/N/gen/<card>.md`; `tools/ideas/cleanup.py N parse`.
3. `cleanup.py N form`, `cleanup.py N dupes`, `judging.py N blind`, `judging.py N cleanup-in`, judges, `cleanup-out`.
4. `judging.py N web-in`, web checkers write `cycles/N/checks/P###.json`, `judging.py N web-out`.
5. `judging.py N skeptic-in`, one skeptic per pitch, `skeptic-out`; `judging.py N pairs-in`, comparison judges,
   `pairs-out`.
6. Picks per `cycles/1/picks.md`; builders get `briefs/toy-builder.md` + a build brief; adapters by fresh contexts per
   `briefs/adapter-writer.md`; part 1 `run.py`/`tests.py`; part 2 `first_look.py` + 5 viewers graded against a truth
   file written first; part 3 `defect_strips.py` + a reviewer on `setup/defects/rows.md`; part 4 per
   `setup/gameplay-check/part4-brief.md` with the known-pass rule. One fix, then the whole check again; a second fail
   is a kill with a note.

Carry from cycle 1 (`cycles/1/results.md`): all three picks died of one-right-answer decisions that the skeptic had
flagged; in cycle 2 pass the skeptic's exact risk line to the builder (done in cycle 1 too) AND ask the skeptic "what is
the second-best answer and when does it win?" as part of the one-winning-move question. Web checks must re-run deeper on
the 3 picks before building if the shared search budget allows. Part 2 has never failed anything (toys print their
controls); the covered-words variant from calibration.md stays worth trying.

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
