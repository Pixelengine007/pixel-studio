# Cycle 1: result (closed 14 Dec 2026)

15 cards -> 120 pitches -> clean-up 115 -> web checks 60 (thin; see below; the other 55 were never checked) -> skeptics 44 -> 203 blind comparisons -> 3
built: Two Hoses (rank 1), Crocodile Line (rank 2), Ride Out (wildcard). **All three toys were killed by the gameplay
check** (one fix each, then the whole check again; a second fail is a kill, plan rule 11). The shelf stays empty and no
reel was made (rule 13: never pad).

| Toy | Round 1 | The one fix | Round 2 | Verdict |
| --- | --- | --- | --- | --- |
| Two Hoses | parts 1-3 pass; part 4 FAIL: stand-forever wins 99% of rounds, 47.6 s median idle gap | camping and idling now cost (no re-tap buck reset, stun and blast up, nozzle drifts) | part 1 FAIL: calm play outscores a fallible attacker (313 > 269), noisy only 1.36x random | killed |
| Crocodile Line | part 1 FAIL: a wiggler farms the close-shave bonus (1198 > 851), random wins 55% | bonus once per obstacle and only with progress; careless gap choices cost | part 1 FAIL: noisy 1.10x random (random still wins 26%) | killed |
| Ride Out | part 1 FAIL: block-everything wins 115/200; a slipped swipe unrecoverable | wasted blockers rejoin tired; a car hits at most one rider | parts 1-3 pass; part 4 FAIL: the risky option is dominated (safe/greedy wins 5.87x, line 3.0) | killed |

Everything is in `judgments.csv` (cycle 1 rows), `check/` (part 1 summaries, part 4 reports, first-look answers, defect
reviews), `build/` (the briefs and fixes) and `../../kill-notes.md` (two lines each). The killed toys stay in
`games/toy-hoses`, `games/toy-crocodile`, `games/toy-rideout` (VERSION 2, bot tests passing) for the record; nothing was
published.

## Patterns worth carrying (also in the kill notes)
- The comparison ranking did not predict the gameplay check: rank 1 and rank 2 died like the wildcard. One cycle is no
  sample, but it is the wildcard's question, and after cycle 4 the plan compares them properly.
- All three deaths are one disease: the pitched decision had one right answer (camp / pick-any-gap / never-run). The
  skeptic flagged exactly this risk ("one winning move") on all three, the builders designed against the named move, and
  a neighbouring plan dominated instead. The generation prompt and skeptic should ask: what is the SECOND-best answer,
  and when does it win?
- The check is doing its job (rule 12 is not triggered: nothing passed), and the "risk choice exists / risk pays"
  family did the killing twice. Audience data would still beat all of it.

## Caveats
- The web checks ran at ~4 searches per pitch (the shared search budget ran out), against the brief's 10-17; every
  checks/P*.json says so. The three built pitches got no deeper re-check: originality evidence for them is thin.
- **Correction (14 Dec):** only 60 of the 115 clean pitches were ever web-checked: 20 checker batches of the 39 were run
  before the search budget was spent, and the remaining 55 pitches (the later blind ids) silently never advanced. They
  were not judged and not dropped: they are unexamined, and stay on the avoid list as plain cycle pitches. Cycle 2 checks
  every pitch, in waves.
- Part 2 keeps passing because every toy writes its controls on screen (15/15 and 5/5 viewers right); it has still never
  failed anything.
- The hoses adapter was rewritten for VERSION 2 by a fresh context; its strong bot is likely weaker than a practised
  person, which flatters "calm beats noisy" a little.
