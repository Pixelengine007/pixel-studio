# Fun test: first blind scoring (21 Dec 2026)

The test was designed by a fresh context from published research alone (`design.md`), with thresholds written
before any build was scored, and implemented word for word (`tools/gameplay_check/fun_test.py`). It was then run
on seven builds (200 seeded rounds a bot, with per-second score timelines; runs in `runs/`). Nothing was tuned
afterwards. Verdict rule: M1 mandatory plus 3 of M2-M5.

| Build | M1 suspense | M2 seesaw | M3 diversity | M4 active opposition | M5 close calls | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Night Train toy 2 | FAIL (w=0.965) | FAIL (0.00) | FAIL (cvD 0.175, cvS 0.142) | **pass** (cvW 0.291, endMode 0.53) | FAIL (flip 0.025) | FAIL 1/5 |
| Tanglefoot toy 3 | FAIL (w=0.995) | FAIL (0.00) | pass (cvS 0.318) | FAIL (cvW 0) | FAIL (flip 0.005) | FAIL 1/5 |
| Fist Fight v8 | FAIL (w=0.0) | FAIL (0.00) | pass (cvD 0.333) | FAIL (cvW 0.125) | FAIL (near 0.105) | FAIL 1/5 |
| Hearsay v20 | FAIL (w=1.0) | FAIL (0.11) | FAIL (mode 0.98) | FAIL (cvW 0) | FAIL (no losses) | FAIL 0/5 |
| Floor 13 (dec11) | FAIL (w=0.97) | FAIL (0.00) | FAIL | FAIL (cvW 0) | FAIL (flip 0.03) | FAIL 0/5 |
| Chipper Tangle v2 | FAIL (w=0.725, AUC 0.918) | FAIL (0.015) | FAIL | FAIL (cvW 0) | FAIL (flip 0.062) | FAIL 0/5 |
| Soap Foam v2 | FAIL (w=0.15) | FAIL (0.26) | pass (cvD 0.412) | FAIL (cvW 0.036) | FAIL (near 0.088) | FAIL 1/5 |

## The honest reading

1. **As a verdict, the test separates nothing**: it fails all seven builds, the three Thomas approved by play
   included. It cannot currently tell a game he enjoyed from one he rejected, so its verdict line must not
   kill or pass toys on its own.
2. **Why M1 and M5 fail everywhere**: they assume the noisy bot stands in for a decent human. It does not: the
   bots are far more consistent than people, so their win rates sit at the extremes (0.0 to 1.0) whatever the
   game. These two measures test our bots, not the games. (This was known: setup already recorded that by the
   bots, the approved toys are as forgiving as Hearsay v20.)
3. **The two measures about the GAME rather than the player carry real signal**:
   - **M2 seesaw is 0 in every build**: no studio game has a score that falls and recovers. All our scoring is
     monotone accumulation, the chore signature the literature (Iida) warns about.
   - **M4 active opposition is passed by exactly one build in seven: Night Train toy 2** — the one toy Thomas
     accepted at first play ("Ja dit moet het spel worden"). Everywhere else, an idle player dies on a fixed
     clock (cvW = 0). Pressure in our games is almost always a timer, not a hunter.
   This was not fitted: the designer never saw a build or a verdict.

## What changes (adopted into the loop at the next resume)

- `fun_test.py` runs on every toy as **part 5 of the gameplay check, as a REPORT**: all five values are logged
  per toy, no kill on the verdict line (point 1 above).
- **M2 and M4 become design requirements** in the toy-builder brief and the skeptic's lens: a pitch's score
  must be able to fall and come back (setbacks, not only accumulation), and its pressure must come from
  something that acts with its own variable timing, not only a clock. These are theory-pure, computable, and
  the only measures that do not lean on the bot-as-human assumption.
- M1/M5 stay in the report; making them meaningful needs either human-like test players or audience numbers.

## The limit, stated once

The test reaches challenge-structure only. Fantasy, theme, feel, sound and humour are invisible to it
(`design.md`, "What this test cannot see"). A test that can SEE fun does not exist; this one sees the
structures fun games tend to have. The only full test of fun the plan has ever named is people playing:
the reels in clips/ready/ exist for exactly that.
