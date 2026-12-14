# Idea loop: state

**Cycle:** 2. **Current step:** 8 (gameplay check running).
- **toy-chipper: PASSED THE CHECKS** (part 1 failed skill_shows round 1, one fix: unbanked feed points + jam
  spill + loss forfeit + fuel-efficiency scaling; round 2 all parts pass; part 4: no measure confirms). A polish
  pass for the recorded fix-list flaws (D9 end-panel text, hint overlap, D5 bin label) is in flight; then step 9,
  its reel (clips/ready/, NEVER posted).
- **toy-driftprobe: KILLED** (round 1 failed part 2, 0 of 5 viewers understood the buried-sheep premise; one fix
  made it 5 of 5; round 2 failed part 3 on D2 art past the wall, D3 minor — second fail, plan rule 11, applied as
  in cycle 1). Kill note to write at close: parts 1-2 were strong, the kill is on picture polish, not the idea.
- **toy-foam:** parts 1-2 passed (part 2: 5 of 5), part 3 FAILED (D2 seams, D4 mixed pixel sizes; D5/D9 on the
  same visual fix); the one fix is in flight. After it: re-run everything (part 1 at 200 by me, part 2 with NEW
  viewers v41-v45 against the same truth.md, part 3 fresh strips + fresh reviewer, part 4). Any fail = KILL.
- Viewer ids used so far: v21-v40 (next: v41). Rounds files in cycles/2/check/. Defect reviews in
  cycles/2/check/defects/. Part-4 write-up: check/toy-chipper-part4.md.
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
