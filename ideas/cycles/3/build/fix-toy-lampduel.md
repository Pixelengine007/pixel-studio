# One fix: toy-lampduel (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy failed part 1 on **no_simple_plan_wins** (200 seeded rounds a bot):
- A bot that stands at MID distance, strikes whenever the foe is in reach, never dodges and never changes
  stance won 200 of 200 (mean 190.3, above the noisy skilled player's 150.4). The safe variant of the strong
  bot (never picks giant) also won 200 of 200.
- So the whole stance game — giant vs small, ducking, the lamp — is unnecessary: one fixed middle stance beats
  everything. risk_pays warns the same from the other side: picking giant only loses (greedy survived 0.68 vs
  safe 1.00).

**Your one fix, aimed at that one cause, rules and numbers only (do not touch the look, the controls, the api
shape or the adapter at tools/gameplay_check/adapters/toy-lampduel.js — it must keep working unchanged):**
- A fixed middle stance must be PUNISHABLE. Make moments and matchups where mid is the wrong size: blows or
  reaches that only a small shadow ducks under, and guards or distances that only a giant's reach breaks, so
  standing mid eats hits from both. The foes you have (brawler, skirmisher, shifter, stalker) can divide this
  work between them.
- The right stance at the right moment must PAY: the existing stance-vs-foe spread (giant beats small foes,
  small ducks the brawler) should stay and sharpen, so the strong player's switching is what wins.
- Keep: trivial bot_test strategies at 0 (idle/spam/hold/random), skill_shows passing, it_gets_harder and
  start_is_fair passing, the fun structures (health swings both ways; foe and lamp on their own seeded clocks).

Measure before you hand back:
- `python3 tools/gameplay_check/run.py toy-lampduel --rounds 60 --out /tmp/ldfix.json` then
  `python3 tools/gameplay_check/tests.py /tmp/ldfix.json`: no_simple_plan_wins passing (calm and the fixed-mid
  plan below noisy), skill_shows still passing;
- `python3 tools/bot_test.py toy-lampduel --runs 8`: trivial 0 wins, intended wins most;
- the lazy giant rhythm the builder measured (stand centre as giant, swing every 1.25 s) should also fall well
  under 38% wins — report its number.
Bump the VERSION comment in game.js with one line on what changed. Reply with: each number old -> new, and
your measured results.
