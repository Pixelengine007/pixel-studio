# One fix: toy-hoses (plan rule 11: one fix aimed at the failed tests, then the whole check again)

The toy passed part 1 but failed part 4, the case against (`../check/toy-hoses-part4.md`). The two confirmed causes,
measured on 200-round runs:

1. **A no-skill plan wins:** the sameSide bot, whose whole trick is "stand on her hose forever and never go back", won
   198 of 200 rounds (mean 581.6 against the skilled bot's 620.3). Two things make it work: a blast costs only 10 points
   and never the race, and re-tapping the hose you stand on resets the 4-second buck timer, so standing forever is
   possible at all (the skilled bots exploit the same re-tap).
2. **Long idle stretches:** the median longest gap between a skilled player's inputs in a round is 47.6 seconds (the
   approved toys sit at 1.7-7 s). Once the right stand is made, there is nothing to do but wait.

**Your one fix, aimed at those two causes, rules and numbers only (do not touch the look, the controls or the api shape):**
- Kill the stand-forever plan: re-tapping the hose you already stand on must not reset the buck timer (the buck always
  comes after ~4 s), and being bucked or blasted must cost real race time (you are stunned and your own nozzle whips
  loose meanwhile). Camping her hose should mean being bucked again and again while your own pool falls behind; standing
  stays strong as a timed raid, not as a home.
- Shorten the idle: while you hold your nozzle at your pool, the game should keep asking for input often (the whipping
  nozzle drifts and needs re-aiming every few seconds, the dog or a kink threatens your own hose and wants a quick tap),
  so that more than ~10 s without a touch costs fill rate. Tuning numbers (buck time, stun, blast cost, drift rate, dog)
  is in scope; new mechanics are not.

Measure before you hand back (the gameplay check will re-run in full afterwards; these are your own targets):
- stand-forever wins well under half of rounds against the game's own intended player still winning most;
- in a skilled round, the longest stretch without an input is well under 20 s as a median;
- `python3 tools/bot_test.py toy-hoses --runs 8` still passes.

Keep every change inside games/toy-hoses/. Bump the VERSION comment at the top of game.js to 2 with one line on what
changed. Reply with: what you changed (each number old -> new), and your measured results.
