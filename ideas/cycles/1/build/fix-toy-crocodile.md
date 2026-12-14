# One fix: toy-crocodile (plan rule 11: one fix aimed at the failed tests, then the whole check again)

The toy failed gameplay-check part 1 (`../check/toy-crocodile-part1.md`). The two failed tests, and what the 200-round
runs showed:

1. **No simple plan wins:** the sameRhythm bot (wiggle up-right / up-left near the start, never reaching the first
   hedge) scored a mean of 1198 against the noisy bot's 851, because the close-shave bonus (+10) keeps paying while it
   wiggles beside the first hedge and bench. The score can be farmed without playing.
2. **Skill shows:** the random bot's mean score equals the noisy bot's (855 vs 851; need noisy >= 2 x random), and random
   WINS 110 of 200 rounds. The gap choice (tight/mid/wide) barely matters: a random choice at every gap still delivers
   6 of 8 kids more often than not.

**Your one fix, aimed at those two tests, score and rules only (do not touch the look, the controls or the api shape):**
- Make the close-shave bonus unfarmable: pay it at most once per obstacle per passage, and only while the line is making
  progress toward the van (for example, only when the teacher has moved forward since the last bonus).
- Make careless gap choices cost: the wrong way through a gap (against where the hazards sit this seed) should lose a
  kid often enough that random gap choices win clearly less than half of rounds, while a player who looks and picks the
  tight way when it is clear still wins most. Tuning numbers (bump radii, pond pull, stray walk-off time, bell) is in
  scope; new mechanics are not.

Measure before you hand back (the gameplay check will re-run in full afterwards; these are your own targets):
- a wiggling-in-place player scores far below a playing one;
- random gap choices win well under half of rounds;
- the game's own intended player still wins most rounds;
- `python3 tools/bot_test.py toy-crocodile --runs 8` still passes.

Keep every change inside games/toy-crocodile/. Bump the VERSION comment at the top of game.js to 2 with one line on what
changed. Reply with: what you changed (each number old -> new), and your measured results.
