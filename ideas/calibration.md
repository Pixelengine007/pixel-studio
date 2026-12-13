# Calibration: the checks against games with a known verdict

Setup of the idea loop (plan: Claude Project doc `claude/2026-12-13-idea-plan.md`, "Setup, once", steps 2 and 4), done
13-14 Dec 2026. These records only test the checks: they do not steer which ideas are written (plan rule 7).

**Result in one line:** the gameplay check as the plan wrote it failed all five builds, including the three Thomas approved.
After the changes below it gets all five right, but it has been fitted to five builds. Only two of its gates separate them,
and by the bots the approved toys are as forgiving as Hearsay v20, which he called too easy. See "What this can and cannot show".

## 1. The known verdicts

| Build | Commit (folder) | Thomas, by playing | The check must |
| --- | --- | --- | --- |
| Hearsay v20 | b657fe6 (games/hearsay) | "Now it's to easy" (10 Dec, 23:01) | fail |
| Floor Thirteen, after the passes of 11 Dec | 1e4c1f5 (games/floor-thirteen) | "i want that the game is feels new for the first 10 minutes you play it. Now it is to much the same" (12 Dec, 11:03) | fail |
| Fist Fight v8 | 0f34e0a (games/fist-fight) | "great, again, improve picture and motion" (8 Dec, 16:39) | pass |
| The Night Train toy 2 | 95f2e45 (games/toy-train) | "Ja dit moet het spel worden." (4 Dec) | pass |
| Tanglefoot toy 3 (with keys) | 28b14b1 (games/toy-giants) | "great, contineu, only the use of the tree trunks is not clear" (23 Nov) | pass |
| Outrun the Flock | gone | his benchmark for fun | skipped: the build predates this repository (its history starts 23 Nov 2026) and is in no repository this session can reach |

Quotes from `logs/taste-log.md`. The builds were exported with their own `shared/` and `vendor/` by
`tools/gameplay_check/build.py` (outside the repo). No build threw a page error in any run.

## 2. Near-duplicate cut-off (setup step 2)

- Model: all-MiniLM-L6-v2, fp32 ONNX, mean pooling, L2-normalised (`tools/ideas/dupes.py`). The file's sha256 equals the
  official Hugging Face file's, and its output differs from sentence-transformers' documented output by at most 4.5e-08.
- Text embedded: "one line + you do + you decide". Avoid-list items have only a one line (the Sheets have no other fields), so
  in setup the cut-off was read on one-liner pairs inside the avoid list. 48 log entries that name an idea without describing it
  ("PocketForge concept, rejected.", "Dropped 10 Dec because it exists.") are checked by exact name only; 16 of them were found
  in the final check, when all 23 pairs above 0.90 turned out to be such placeholder lines.
- Hand reads: 64 idea pairs (banks, pitches, studio games) in three reads, around 0.80, 0.77 and 0.70. Pairs I would call the
  same idea: Red Dot / Laser cats 0.833; Campfire in the snow / Firewood 0.772; Tug Harbour / Harbour tug 0.739; Bubble Ride /
  Bubble Drift 0.727; Weather Witch / Weather Office 0.725; Moon Cradle / Lullaby 0.724; Possessed / Portrait Ghost 0.723; Glow
  Sticks / Glow Stones 0.722; Tanglefoot / Tie up giants with a rope 0.705; borderline Skywriter / Stunt Kite 0.697. Similar but
  not the same idea: Just Right / Goldilocks 0.839, Bubble Dome / Bubble City 0.769, Night Ferry / River Run 0.746, Bin Lorry /
  Bin Run 0.746.
- **Cut-off set to 0.70** (the plan's 0.80 moved down, because same-idea pairs fell below it again and again). The price: pairs
  with the same premise and a different rule above 0.70 are dropped too, like the four above.
- Inside the avoid list's idea texts, 42 pairs are at or above 0.70 (36 at 0.70-0.75, 3 at 0.75-0.80, 2 at 0.80-0.85, 1 at
  0.85-0.90, none above).
- **To re-check in cycle 1:** real pitches have three fields and are compared against one-liners, which lowers the cosine. Read
  20 pitch-to-avoid pairs near 0.70 and move the cut-off again if needed.

## 3. The gameplay check

### How it was built
- **Part 1 harness:** `tools/gameplay_check/`. `gc.js` holds the bots' shared rules, plus `run.py`, `tests.py` and `README.md`
  (the spec). I wrote Hearsay's adapter. The other four were written by fresh contexts (Claude Sonnet) that were not told the
  verdicts, and each wrote its round, steps, score, risky option and move kinds before its first run (top of
  `adapters/<name>.js`). The score is always the game's own `status().score`.
- **Part 2:** six frames from seconds 1-8 of a round. Five fresh viewers per build (different ordinary personas, neutral folder
  names) were graded against `setup/first-look/truth.md`, which was written before the answers came in.
- **Part 3:** runs of consecutive frames at phone size. One fresh reviewer per build used the rows in `setup/defects/rows.md`.
- **Part 4:** one fresh judge per build, with the brief in `setup/gameplay-check/part4-brief.md`.

| Build | Round | Escalation steps | Risky option (the adapter author's reading) |
| --- | --- | --- | --- |
| Hearsay v20 | a week | the nights (more quarrels, shorter days) | none: the knock is a danger with nothing to win |
| Floor Thirteen | a night | none in the rules, so guests delivered (0-6) are used as equal parts | none: skipping the look at a caller only saves seconds, which the score does not pay |
| Fist Fight v8 | a ladder: fight 1, 2 ... until one is lost (at most 12) | the fights | cutting his big punch (punching into the wind-up) instead of stepping out of it |
| Night Train toy 2 | one run | light-and-tunnel pairs (more passengers rise each time) | running in the dark (faster, but heard) |
| Tanglefoot toy 3 | a night | the six waves of giants | adding another giant to the rope before pulling (a bigger combo) |

### Part 1 as the plan wrote it: FAIL on all five
First run: a wrong move in 1 of 4 decisions, any option, medians.

| Build (must) | Skill | No simple plan | Harder | Start fair | Rounds differ | Risk pays |
| --- | --- | --- | --- | --- | --- | --- |
| Hearsay v20 (fail) | F | p | F | p | p | F |
| Floor Thirteen (fail) | F | p | F | p | p | F |
| Fist Fight v8 (pass) | p | F | p | p | F | F |
| Night Train toy 2 (pass) | F | F | F | p | p | F |
| Tanglefoot toy 3 (pass) | F | F | F | p | F | F |

Two tests pointed the wrong way: "No simple plan wins" and "Rounds differ" passed both rejected builds and failed approved ones.

### Changes, in the order made (plan: "If the check gets a game wrong, change the check, never the record")

1. **A slip is the next-best option, not any option** (`gc.js`). Most uniformly random moves are ones that no person who otherwise
   plays like the strong bot would make. At 1 in 4, Tanglefoot's noisy bot lost 32% of nights with random slips and 3.5% with
   next-best slips.
2. **In polling adapters, a decision counts only when the situation changes** (`decisions: 'poll'`, used by Fist Fight only).
   That bot looks again every 0.3 s. With slips at 1 in 4 it made about 144 decisions and 36 slips per fight; counted only on
   a change, about 78 and 19. The rule was first tried for every adapter. In adapters that give commands, a slip then repeats
   until the situation changes: Hearsay's noisy bot lost 38% of weeks and Floor Thirteen's 92.5% of nights. So the rule is
   limited to adapters that poll a choice that stays in force.
3. **Means, not medians.** When most rounds are won, every bot's median sits on the win score and hides real differences.
   In Night Train the strong, noisy and calm medians were all 160, while their wins were 198, 193 and 165.
4. **Noise 1 in 4 → 1 in 8** (a starred number). At 1 in 4 the calm bot (guard, punch when he is open) outscored the noisy bot
   in the approved Fist Fight v8 (610 against 393): the noisy bot played worse than a calm person. At 1 in 8 it scores above
   every simple plan in every approved build, and slips about 8 times a fight.
5. **Skill shows: strong at least 2 x noisy → strong above noisy** (starred; noisy at least 2 x random is kept). In the approved
   Night Train toy 2, a player who slips one move in eight scores 98% of the strong player (155.6 against 158.7).
6. **It gets harder: "the failure rate rises at every step" → "the failure rate over the later half of the steps is above 0
   and at least that of the earlier half".** The approved builds failed the strict rule on small numbers. Night Train's last
   step was reached by 63 rounds and none failed there. Tanglefoot's noisy bot failed once in 200 nights, at step 3 of 6.
   Hearsay still fails the new rule, because its noisy bot never loses a week.
7. **Rounds differ: reported, not gated.** Tanglefoot toy 3 ignores its seed, so every night is the same and every round opens the
   same way (1 distinct opening in 10). Fist Fight's mix of move kinds in fight 12 is nearly that of fight 1 (a change of 0.04),
   also with 1 distinct opening. Thomas approved both. Floor Thirteen, which he called the same after a while, passes both
   parts anyway (mix change 1.00, 10 openings in 10). On these builds, this test never caught what it is for.
8. **Risk: "greedy outscores safe and survives less often" is reported, not gated. Gated instead: a risk-or-reward choice
   exists** (some decision offered a risky option). In the approved builds the plan's comparison fails three ways:
   - In Night Train, running changes nothing (159.0 against 159.9, both survive 99%).
   - In Fist Fight, the risky cut is also the safer move: greedy survives every ladder, safe none.
   - In Tanglefoot, greedy scores more (230 against 200), but both survive every night.

   Hearsay and Floor Thirteen offer no risky option at all.

### Part 1 after the changes
Noise 1 in 8, every bot 200 seeded rounds; `setup/gameplay-check/<build>-part1.md`.

| Build (must) | Skill (strong/noisy, noisy/random) | Simple plans below noisy | Harder (noisy lost; failure rate earlier → later half) | Start | Risk choice | Part 1 |
| --- | --- | --- | --- | --- | --- | --- |
| Hearsay v20 (fail) | 1.01, 7.9 | yes | **0%; 0 → 0** | 1.00 | **none** | **FAIL** |
| Floor Thirteen (fail) | 1.02, 11.8 | yes | 3%; 0.003 → 0.005 | 1.00 | **none** | **FAIL** |
| Fist Fight v8 (pass) | 2.56, 98 | yes (calm 610 < 945) | 100%; 0.073 → 0.453 | 0.99 | yes | PASS |
| Night Train toy 2 (pass) | 1.02, 2.5 | yes (calm 140 < 156) | 3.5%; 0 → 0.027 | 1.00 | yes | PASS |
| Tanglefoot toy 3 (pass) | 1.36, 2.7 | yes (calm 280 < 345) | 0.5%; 0 → 0.002 | 1.00 | yes | PASS |

The margins are thin. Tanglefoot passes "it gets harder" on one lost night out of 200, and Night Train passes "skill shows" at 1.02.

### Part 2 (first look): 25 of 25 viewers named the control and the goal
The threshold of 4 of 5 is kept but not calibrated. Every build writes its rules on screen ("TAP SOMEONE, THEN A HOUSE", "FIND
THE KEY IN THE LUGGAGE"), and every viewer read them (`setup/first-look/answers.md`). So the test passes any toy that writes its
rules on screen. A suggested tightening, not yet applied: also show the six frames with the words covered, and count only answers
that do not quote them.

### Part 3 (defects): placeholder art and words over words go on the fix list
Found (`setup/defects/reviews.md`):
- Floor Thirteen, 3: a hard-edged pale patch round the moving cage, mixed pixel sizes during the zoom, labels colliding.
- Fist Fight, 1: callouts overlapping.
- Night Train, 1: grey-box shapes.
- Tanglefoot, 2: a "NO ART YET" label, and end text over the giants.
- Hearsay: none.

**Change:** placeholder art (D5) and words over words (D9) must be fixed before a reel is made, but they do not fail a toy,
because Thomas approved three builds that had them. Every other row still fails a toy. Floor Thirteen fails on the other two.

### Part 4 (the case against): a measure can fail a toy only if it passes every build with a known "pass"
As run (`setup/gameplay-check/<build>-part4.md`):
- Hearsay FAIL (the noisy bot wins 100%).
- Floor Thirteen FAIL (the noisy bot loses 3%, under 5%).
- Fist Fight FAIL (in one fight, 52% of the noisy runs lose; the threshold was 50%).
- Tanglefoot FAIL (the noisy bot loses 0.5%; every night is identical).
- Night Train PASS.

The judges choose their own causes, so the verdict depends on which causes a judge picks. Night Train's noisy bot also loses
under 5% (3.5%), but its judge did not pick that measure.

**Change:** a judge's measure is first run on the stored rounds of every known-pass build
(`setup/gameplay-check/results/*.json.gz`). A measure that would fail one of them is recorded as a note and cannot fail the toy.
Run that way (`setup/gameplay-check/part4-against-known.md`), every measure a judge confirmed would also have failed an approved
build, so Part 4 now fails none of the five. The closest is Hearsay's "a mistake costs almost nothing": on the approved Night
Train toy, strong and noisy are 1.98% apart against a threshold of 2%, and it stands or falls on how "finishes the round" is read.

### The whole check against the record

| Build | Part 1 | Part 2 | Part 3 | Part 4 | Check | Record | Right? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hearsay v20 | FAIL | pass | pass | pass (notes) | FAIL | fail | yes |
| Floor Thirteen | FAIL | pass | FAIL | pass (notes) | FAIL | fail | yes |
| Fist Fight v8 | pass | pass | pass (fix list) | pass (notes) | PASS | pass | yes |
| Night Train toy 2 | pass | pass | pass (fix list) | pass | PASS | pass | yes |
| Tanglefoot toy 3 | pass | pass | pass (fix list) | pass (notes) | PASS | pass | yes |

## 4. The starred numbers

| Number | Plan's start | Set | Why |
| --- | --- | --- | --- |
| Rounds per bot | 200 | 200 | kept; a build's 2,000 rounds take 35 s to 2.5 minutes here |
| Noisy bot's wrong moves | 1 in 4 | **1 in 8**, and a slip is the next-best move | changes 1 and 4 above |
| Strong vs noisy | 2 x | **more than 1 x** (means) | change 5 |
| Noisy vs random | 2 x | 2 x (means) | kept; every build clears it |
| The start is fair | half | half | kept; every build clears it (lowest 0.99) |
| Move mix change | a fifth | a fifth, reported only | change 7 |
| First look | 4 of 5 | 4 of 5 | kept, untested: every build scored 5 of 5 |
| Near-duplicate cut-off | 0.80 | **0.70** | section 2 |

All values are in `check-settings.json`, which the scripts read.

## 5. What this can and cannot show

- **It is fitted to five builds, two of them failures.** With six tests and free choices, almost any rule set can be made to
  agree with five verdicts. Every change above has a reason that is not "to get the verdict", but each was found because a
  verdict came out wrong.
- **The verdicts were given at different stages.** The three approvals came from short first plays of grey toys (Fist Fight's
  "great" was about picture and motion). The two failures came after long play of polished chapters: Floor Thirteen's verdict
  asks for a game that "feels new for the first 10 minutes". By the bots, the approved toys are as forgiving as Hearsay v20. A
  player who slips one move in eight loses 0.5% of rounds in Tanglefoot, 3.5% in Night Train and 0% in Hearsay. A check that must
  pass those toys cannot firmly fail "too easy" or "the same after a while", and this one does not. Part 4 shows the same:
  every measure that caught the two failures also catches an approved toy.
- **Only two gates separate the five builds.** One is "it gets harder" (a fallible player never loses: Hearsay). The other is
  "a risk-or-reward choice exists" (Hearsay, Floor Thirteen). The second rests on the adapter author's reading of the rules:
  - Floor Thirteen's author saw that skipping a look is risky but did not mark it, because the score does not pay for time.
  - Night Train's author marked running as risky, though its only reward is time too.

  Floor Thirteen also fails Part 3 on defects, which is not what Thomas complained about.
- **Expect most toys to pass.** By plan rule 12, if every toy passes three cycles in a row, the check is tightened and the change
  said. The first candidates are a minimum share of noisy losses in "it gets harder", and "rounds differ" back in the gate.
- **Bots are not people.** The strong bots read the game's state without a person's hesitation, so they may play better than
  any player. Sound and real thumbs are never modelled.
- **Better known verdicts would fix most of this.** One source is Thomas's verdicts after ten minutes of play on toys the loop
  builds. Another is audience wins and misses once reels are posted: the plan adds those here as new known verdicts, and they
  outrank the checks.

## 6. Re-running

```
python3 tools/gameplay_check/build.py hearsay-v20 b657fe6 hearsay      # likewise floor13-dec11 1e4c1f5 floor-thirteen,
                                                                        # fistfight-v8 0f34e0a fist-fight, nighttrain-toy2 95f2e45 toy-train,
                                                                        # tanglefoot-toy3 28b14b1 toy-giants
python3 tools/gameplay_check/run.py hearsay --root /home/claude/check-builds/hearsay-v20 --rounds 200
python3 tools/gameplay_check/tests.py /home/claude/gc-results/hearsay.json
python3 tools/gameplay_check/first_look.py hearsay --root /home/claude/check-builds/hearsay-v20 --out /tmp/fl
python3 tools/gameplay_check/defect_strips.py hearsay --root /home/claude/check-builds/hearsay-v20 --out /tmp/ds
```
The seeds are fixed, so a re-run gives the same rounds. The stored rounds are in `setup/gameplay-check/results/`.
