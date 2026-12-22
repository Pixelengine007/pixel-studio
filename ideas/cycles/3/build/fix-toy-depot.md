# One fix: toy-depot (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy failed part 1 on **skill_shows** (200 seeded rounds a bot): strong 742.1, noisy 690.1, random 372.1 -
noisy/random is 1.85 against a gate of 2.0. The near-miss hides the real disease: **sameRhythm**, a bot that
stands at the depot mouth and whistles on a blind clock, scored 682.9 and won 155 of 200 nights - within 1% of
the skilled noisy player. So the strongest play is a trick that needs no judgement: park at the depot, call on
a rhythm, and the trams come home by themselves.

**Your one fix, aimed at that one cause, rules and numbers only (do not touch the look, the controls or the
api shape; the adapter at tools/gameplay_check/adapters/toy-depot.js must keep working unchanged):**
- Make BLIND calling cost: the whistle is a sound in a sleeping town, so it should carry - sleeper houses in
  earshot of the whistle creep toward waking the way spark noise already does (alleys can muffle it the same
  45%). A caller who whistles on a clock, with no eye on which houses are lit and no tram near enough to be
  worth it, must lose nights to awake houses. A watched call - when a loose tram is in earshot and the nearby
  houses are dark - stays strong.
- Keep the judged play strong: the skilled player (watches houses, times calls, goes out and pushes when
  calling is unsafe) should still win most nights. The gates to beat: noisy/random >= 2.0, and noisy clearly
  above sameRhythm (not a 1% edge).
- Keep passing: it_gets_harder, start_is_fair, trivial bot_test strategies at 0, the setbacks and per-seed
  idle endings (fun-test structures M2/M4).
- Worth a look while you are in the numbers (warn-only, not required): rush is currently a pure loss (greedy
  survived 0.31 vs safe 0.90) - if a cheap retune makes a well-timed rush pay sometimes, take it.

Measure before you hand back:
- `python3 tools/gameplay_check/run.py toy-depot --rounds 60 --out /tmp/dpfix.json` then
  `python3 tools/gameplay_check/tests.py /tmp/dpfix.json`: skill_shows passing, sameRhythm well under noisy;
- `python3 tools/bot_test.py toy-depot --runs 8`: trivial 0 wins, intended wins a solid share (it was 38%).
Bump the VERSION comment in game.js to 2 with one line on what changed. Reply with: each number old -> new,
and your measured results.
