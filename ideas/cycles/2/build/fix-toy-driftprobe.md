# One fix: toy-driftprobe (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy passed part 1 (bots) but FAILED part 2, the first look: 0 of 5 fresh viewers, shown the first 8 seconds
of play as frames, understood the goal. All five named the control (tap to walk, the crook pokes) and the save-7
pen, but every one of them read the game as HERDING: they think the yellow breath-holes are hazards that swallow
sheep ("keep the sheep away from them"), when the game wants the player to probe exactly there. The premise —
sheep are BURIED under the snow and you probe to FIND them — never shows in the first seconds.

**Your one fix, aimed only at first-seconds readability (picture and staging; do not change the rules, the
scoring, the timings, the controls or the api shape):**
- Make "sheep under the snow" visible in the opening seconds without text walls: for example, start the round
  with one half-buried sheep near the shepherd (a patch of wool and a kicking leg showing through the snow) that
  the first tap digs free, so the first thing a viewer sees is a sheep coming OUT of the snow, not sheep walking
  about; and/or a 1-2 s opening beat where a last sheep visibly sinks into a drift as the blizzard ends.
- Make the breath-holes read as "something alive is breathing DOWN there", not as pits: rhythmic breath puffs
  rising from the hole, a faint wool-coloured shape or bulge under the snow at the hole, the shepherd's probe
  near a hole showing a wool flash. A hole must look like a place to investigate, not a place sheep fall into.
- One short teaching line in the opening seconds is allowed (the house style uses them), e.g. "THE FLOCK IS
  BURIED - PROBE THE SNOW", shown once, not over other text.
- Keep every change inside games/toy-driftprobe/. The look may change at these spots; everything else stays.

Measure before you hand back (the whole check re-runs afterwards; these are your own targets):
- Regenerate the first-look frames (`python3 tools/gameplay_check/first_look.py toy-driftprobe --out /tmp/fl-dp
  --seed 3`) and look at the six frames yourself, enlarged: within the first three frames a stranger must be able
  to see a sheep emerging from under the snow and a breathing hole that reads as a buried animal.
- `python3 tools/bot_test.py toy-driftprobe --runs 8` still passes unchanged (trivial 0, intended wins most).
- `python3 tools/gameplay_check/run.py toy-driftprobe --rounds 60 --out /tmp/dpfix.json` then
  `python3 tools/gameplay_check/tests.py /tmp/dpfix.json`: part 1 still passes (the adapter must keep working
  without edits; if you add an opening beat, it must not break `?mode=bot` or shift the escalation clock).

Bump the VERSION comment at the top of game.js to 2 with one line on what changed. Reply with: what you changed,
and your measured results (bot test table, tests.py lines, and what the new first three frames show).
