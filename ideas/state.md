# Idea loop: state

**Resumed by Thomas (21 Dec 2026, 18:03, "go on").**

**Fun test added (21 Dec, on Thomas's "make up a test that can look if a game is fun", no human data):**
design by a blind fresh context from published research in `setup/fun-test/design.md`, implementation
`tools/gameplay_check/fun_test.py`, first blind scoring and its honest reading in `setup/fun-test/results.md`.
At the next resume: (a) run fun_test.py as part 5 (report only, logged per toy, never a kill by itself);
(b) the toy-builder brief and the skeptic gain two design requirements from its only bot-independent measures:
the score must be able to fall and recover (M2 seesaw), and pressure must come from something that acts with
variable timing, not only a clock (M4 active opposition) — add both to briefs/toy-builder.md and the skeptic's
one-winning-move lens BEFORE cycle 3 step 5 runs.

**New known verdicts (21 Dec, logged in judgments.csv and logs/taste-log.md):** Thomas played both cycle-2 shelf
toys on their artifact pages and rejected them: "the thing is these games are not [fun]". Both passed all four
check parts, so the gameplay check has its first human-tested false positives. BEFORE cycle 3 builds anything
(step 7), rule 12 applies: tighten the check so it fails chipper-v2 and foam-v2 (rounds files are stored in
cycles/2/check/) while still passing the three known-pass builds and failing Hearsay v20 / Floor 13; record every
change and its reason in ideas/calibration.md. If no measure separates them, say so to Thomas rather than fitting
noise — the honest alternative is his one-line verdicts or posted-reel numbers as the judge.

**Cycle:** 3. **Current step:** 7 (three builders launched, 21 Dec ~18:3x). Steps 1-6 done: 91 clean,
all web-checked; skeptic kept 40 of 91 (chore-signature lens in force); 208 blind pairs, 139 agreed; picks
Tea Dance (0.778, sort and match), Night Depot (0.750, herd and lead, carries the costume FAIL answered in its
build brief), wildcard Lamp Duel (0.583, fight and duel, carries a one-winning-move FAIL answered in its build
brief); deep re-check all keep. Build briefs in cycles/3/build/ carry the fun-test requirements (score falls
and recovers; pressure acts with variable timing).
When builders hand back: verify bot tests myself, commit; adapters by fresh contexts; part 1 (run.py 200 +
tests.py); part 2 (viewers from v46); part 3 (strips + reviewer); part 4 (known-pass rule); PART 5 fun test
(fun_test.py on the 200-round file, REPORT only, logged per toy, never a kill by itself). One fix then kill.
Done: steps 1-3 (15 cards, no kind/persona repeat within 4 cycles; 120 pitches; clean-up kept 91: 14 form fails,
9 dupes at 0.70, the clean-up judges' D/E/L drops in cleanup.json; avoid list 3,680).
- Cycle 2 closed 14 Dec 2026: **Chipper Tangle and Soap Foam (the wildcard) are on the shelf**
  (`ideas/shelf.md`), both reels ready in `clips/ready/` (NOT posted); Drift Probe killed on a second fail
  (part 2 then part 3; kill note in `ideas/kill-notes.md`). Full funnel in `cycles/2/results.md`.
- Loop changes made at close: toy-builder brief now orders all playfield drawing clipped to the field rectangle
  (the driftprobe kill); the skeptic's second-best question (added after cycle 1) stays — it cut 108 to 30 and
  the three picks' risks were all fixable in the build.
- Carry notes: after cycle 4 close, read all kill notes for patterns and compare wildcards vs ranked picks
  (sample so far: c1 wildcard outlived the ranked picks, c2 wildcard shelved while the top pick died of art,
  ranking not yet shown to beat chance). Viewer ids used: v21-v45 (next v46). Budget: wave web checks across
  turns via send_later when >54 pitches need checking.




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

## Cycle 3 progress (21 Dec, after the rate-limit pause)
- toy-depot: part 1 FAIL round 1 (skill_shows 1.85 vs 2.0; sameRhythm blind depot-calling within 1% of noisy). Fix brief: blind calling must cost (whistle wakes houses in earshot); fixer running. Adapter strong bot has the depot-call tactic (writer updated it on request). NOTE: run.py stalls when detached - run it foreground only.
- toy-teadance: KILLED 22 Dec (second fail). Fix (careless pairs stumble) hit its target but the re-run failed skill_shows (noisy>strong, equal play) and it_gets_harder (noisy lost 0 of 200): a player who knows the rule can never lose. Fun test 0 of 5 - purest chore signature yet. Kill note written.
- toy-lampduel: KILLED 22 Dec (second fail). Path: finisher completed it (ducking, breath/block; trivial 0%, intended 88%, verified, committed) -> part 1 FAIL r1 (fixed mid stance won 200/200) -> one fix (half stance punished, counter pays; adapter strong bot updated by its writer to switch stances) -> part 1 PASS, part 2 PASS 4/5, fun test PASS 4/5 (FIRST EVER) -> part 3 FAIL (D1 sliding, D2-class arm over frame border; D6/D7 overturned by my verification). Kill note written; mechanic flagged for re-pitch.
- Next per toy: verify myself, commit, parts 1-5 (part 5 fun_test report-only), one fix then kill; reels for passers (--scale 1); close.
