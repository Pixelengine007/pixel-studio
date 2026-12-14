# One fix: toy-rideout (plan rule 11: one fix aimed at the failed tests, then the whole check again)

The toy failed gameplay-check part 1 (`../check/toy-rideout-part1.md`). The two failed tests, and what the 200-round
runs showed:

1. **No simple plan wins:** the atOnce bot, whose whole trick is "turn toward the park and block every road the moment a
   junction shows", won 115 of 200 rounds and outscored the noisy bot (126 vs 88). Blocking everything at once is nearly
   free: blockers rejoin and still count at the park, so spamming them is a winning plan with no decisions.
2. **Skill shows:** the noisy bot's mean is only 1.55 x the random bot's (need 2 x), and the noisy bot wins just 48 of
   200 against the strong bot's 163. One slipped swipe at a junction sends the pack the wrong way with no way back, so a
   fallible player is crushed while a blind one is not much worse.

**Your one fix, aimed at those two tests, rules and numbers only (do not touch the look, the controls or the api shape):**
- Make blanket blocking cost: a rider standing as a blocker when nothing crosses is wasted time for him (he rejoins at
  the back, tired: slower to catch up, and catchable by the police), and more riders off the pack means the rival crew
  lures stragglers more easily. Blocking every arm of every junction should reliably arrive under the 10-rider win line
  or far behind a picked block, while picking the one arm with a real car stays as strong as now.
- Make one wrong swipe recoverable: a missed or slipped turn can be corrected at the next junction without losing the
  round (the route can bend back), so a player who slips one move in eight still wins a fair share while blind play does
  not. Tuning numbers (police speed, rival lure range, catch-up speed, time limit, map) is in scope; new mechanics are not.

Measure before you hand back (the gameplay check will re-run in full afterwards; these are your own targets):
- block-everything-at-once wins clearly less often than a player who picks blocks;
- a one-slip-in-eight player wins a clear multiple of what blind random play wins;
- the game's own intended player still wins most rounds;
- `python3 tools/bot_test.py toy-rideout --runs 8` still passes.

Keep every change inside games/toy-rideout/. Bump the VERSION comment at the top of game.js to 2 with one line on what
changed. Reply with: what you changed (each number old -> new), and your measured results.
