# One fix: toy-teadance (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy failed part 1 on **skill_shows** and **no_simple_plan_wins** (200 seeded rounds a bot):
- strong 134.6, noisy 133.6, RANDOM 131.7 (noisy/random 1.01; the gate needs 2.0) — a bot that pairs dancers at
  RANDOM wins 177 of 200 nights; calm (135) and atOnce (136) sit ABOVE the skilled player.
- The cause, measured: any pair that reaches the floor scores about the same, pairs rarely fail, mood almost
  never bites (noisy lost 4 of 200), and the round ends at 130 points, so every bot that keeps the floor busy
  reaches 130. WHO you pair barely matters; only THAT you pair.

**Your one fix, aimed at that one cause, rules and numbers only (do not touch the look, the controls or the
api shape; the adapter at tools/gameplay_check/adapters/toy-teadance.js must keep working unchanged):**
- Make the pairing CHOICE carry the score: a well-matched pair (the current dance's demands: compatibility,
  tall-short for the tango, the right line for the conga) scores several times a careless one, and a BAD pair
  must cost — they stumble, sour the hall's mood, and block a floor spot for the full dance with little or no
  score. Random pairing must lose on mood or starve on points well before 130.
- Keep the two risky options real (star pairs and congas pay more when timed right), and keep the fun
  structures: mood/score falls and recovers, the caller acts on its own clock.
- Mind the gates: every simple plan (calm, pair-anything-fast, leftmost, fixed rhythm) must end below the
  noisy player's mean; it_gets_harder and start_is_fair must stay passing; trivial bot_test strategies stay 0.

Measure before you hand back:
- `python3 tools/gameplay_check/run.py toy-teadance --rounds 60 --out /tmp/tdfix.json` then
  `python3 tools/gameplay_check/tests.py /tmp/tdfix.json`: skill_shows and no_simple_plan_wins passing (random
  mean under half of noisy's, calm and atOnce below noisy);
- `python3 tools/bot_test.py toy-teadance --runs 8` still passes (trivial 0 wins, intended wins most).
Bump the VERSION comment in game.js to 2 with one line on what changed. Reply with: each number old -> new,
and your measured results.
