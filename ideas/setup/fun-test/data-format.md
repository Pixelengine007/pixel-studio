# The rounds file (what a fun-test measure may compute on)

A rounds file is JSON: {"game": ..., "results": [round, ...]} with ~200 rounds per bot. Bots include
"strong" (plays well), "noisy" (strong with a wrong move in 1 of 8 decisions), "alwaysWait" (never acts),
"random", "calm", "greedy", "safe" and others. Rounds are seeded: round n of one bot is the same world as
round n of another.

Each round object:
- bot, seed, frames (60 per second of play), won, over, survived, timedOut, score (final), reached (last
  escalation step), failedAt (step a lost round failed at, else null)
- moves: [{l: "kind:detail", s: step, f: frame, r: risky|null}, ...] — every decision the bot took
- timeline: one sample per second of play plus one final sample: {f: frame, score: number, ...any other
  numeric fields the game's status() exposes}. The score at a sample is the game's own score at that moment
  (it can fall as well as rise).

Constraints for measures:
- A measure must be computable from this file alone, for ANY game of this shape, with no game-specific field
  names beyond "score" and the fields listed above.
- A measure must name its bot(s). Use "noisy" for play-quality questions (it stands in for a decent human),
  "alwaysWait" for questions about what the world does on its own.
- Each measure needs a pass/fail threshold justified by a general standard from the research notes, never by
  any particular game's numbers.
