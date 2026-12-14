# One fix: toy-chipper (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy failed part 1 of the gameplay check on **skill_shows** (200 seeded rounds a bot):
- Mean scores strong 1081.1, noisy 1078.7, **random 674.7** — strong/noisy 1.00 and noisy/random **1.60**, and the
  gate needs noisy/random >= 2.0 with means strictly rising.
- The cause, measured: a bot that taps options at random still scores 62% of a skilled player's mean. Feeds score
  points no matter how carelessly they are chosen; jams cost only a flat 30 and some time; random dies of fuel or
  the clock, but by then most of its taps have already banked points. Judgment (which tangle, when to cut, when to
  gamble) barely moves the mean: noisy equals strong because a slip to the next-best option costs nothing.

**Your one fix, aimed at that one cause, rules and numbers only (do not touch the look, the controls or the api
shape, and keep status()/observe() fields as they are):**
- Make careless feeding cost score, not just time: for example, bank a load's feed points only when that load is
  cleared (a jam, or the truck leaving mid-load, forfeits a real share of the unbanked points), and/or scale feed
  points by fuel efficiency so burning the tank on one-stick feeds and blind taps earns far less.
- Make judgment pay: the gap between a well-chosen feed and a careless one should be big enough that a random
  tapper's mean falls under half of a noisy player's mean. Widening the jam cost (spilled points, longer stall at
  later loads) and sharpening the bulk-vs-mouth reward curve are in scope; new mechanics are not.
- Mind the neighbour gates: calm (feed biggest fitting tangle, never gamble) sits at 1032 against noisy 1079, and
  no_simple_plan_wins needs every simple plan below noisy. Your change must not lift calm above a player with
  judgment; tie real score to the choices calm does not make (cuts that pay, gambles timed to fuel and clock).

Measure before you hand back (the check re-runs in full afterwards; these are your own targets):
- random's mean under half of noisy's mean over at least 60 rounds with the existing adapter
  (`python3 tools/gameplay_check/run.py toy-chipper --rounds 60 --out /tmp/chipfix.json` then
  `python3 tools/gameplay_check/tests.py /tmp/chipfix.json`); skill_shows passing there;
- calm still below noisy; it_gets_harder and start_is_fair still passing;
- `python3 tools/bot_test.py toy-chipper --runs 8` still passes (trivial strategies 0 wins, intended wins most).
Do not change the adapter (`tools/gameplay_check/adapters/toy-chipper.js`); if a score field it reads changes
meaning, say so in your reply instead of editing it.

Keep every change inside games/toy-chipper/. Bump the VERSION comment at the top of game.js to 2 with one line on
what changed. Reply with: what you changed (each number old -> new), and your measured results.
