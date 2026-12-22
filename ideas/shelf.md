# The shelf

Every toy that passed every part of the gameplay check: name, link, kind of play, premise type, closest game found, the result
of every test, the reel, and whether it was a wildcard. Ordered by first-look result, then by the size of the skill gap (both
numbers printed). The order is not a ranking of fun, and a place on the shelf means "passed the checks", never "fun".
A toy that closely resembles an existing game carries the note: a Dutch IP lawyer should look at it before it is sold.

## 1. Soap Foam (cycle 2, WILDCARD) — first look 5/5 and 5/5, skill gap noisy/random 213.8
- Game: `games/toy-foam` (VERSION 2). Pitch c2-15-p7: someone poured washing-up liquid in the pool; find the
  swimmers hidden in the foam. Swipe to blow foam aside (hard is fast but spreads it and costs breath, gentle is
  slow), tap a head to haul the swimmer out. Kind of play: exerting. Premise: impossible.
- Closest games found (deep check, none the same rule): Foamageddon (tap-pop bubbles), Bubble Spy, Lifeguard
  Duty, Pool Rescue. Push-aside-and-reveal with a spread cost and rescue targets was not found.
- Part 1 (200 rounds a bot): PASS. strong 1120.3, noisy 513.2, random 2.4; every fixed plan 0 wins; harder late
  (0.120 -> 0.635); start fair 0.88; risk_pays warn-only (safe never survives).
- Part 2: PASS 5 of 5 (v22-v34 round 1) and 5 of 5 (v41-v45 round 2).
- Part 3: round 1 FAIL (D2 seams, D4 mixed pixel sizes) -> the one fix; round 2 PASS (D9 wording, fixed).
- Part 4: PASS (median round 38.8 s; longest action gap 5.03 s; 4.5% lost before 20 s; no measure confirms).
- Reel ready: `clips/ready/soap-foam-prototype.mp4` + caption in the .md beside it. NOT posted.

## 2. Chipper Tangle (cycle 2, ranked pick 2) — first look 5/5, skill gap noisy/random 2.99
- Game: `games/toy-chipper` (VERSION 2). Pitch c2-03-p8: pick-up sticks, but the stick you pull drags every
  branch hooked to it; feed the brash pile into the chipper before the truck leaves. Bulk badges against the
  mouth size make every feed a readable gamble. Kind of play: shape-shift and merge. Premise: real-world.
- Closest games found (deep check, none the same rule): Pick-up Sticks apps (avoid disturbing the pile — here
  disturbing is the lever), a toddler chipper toy, Tangle Master, Dead Sticks.
- Part 1: round 1 FAIL (skill_shows: random scored 62% of strong) -> the one fix (feed points unbanked until the
  yard clears, a jam spills 25%, a lost round forfeits 60%, feed points scaled by fuel efficiency); round 2 PASS
  (strong 1021.7, noisy 1017.0, random 340.4; calm 932.9 below noisy; risk_pays greedy 1257.5 vs safe 1127.5).
- Part 2: PASS 5 of 5 (v21-v35 round; one noted misread: four viewers say "drag" where the game is tap).
- Part 3: PASS (D9 end-panel text and D5 bin label on the fix list, both fixed in the polish pass).
- Part 4: PASS (median round 45.75 s; lost 0.275; top move-kind share 0.801; no measure confirms).
- Reel ready: `clips/ready/chipper-tangle-prototype.mp4` + caption in the .md beside it. NOT posted.

Nothing here is posted (plan rule 6). Thomas decides what, if anything, goes out.

## Played on pages (21 Dec 2026)
On Thomas's "where can i play the passed games" the two shelf toys were put on their own private artifact pages
(the studio's usual delivery): Chipper Tangle https://claude.ai/artifact/JH5GDVm7yFVjAkmiX4rAYG and Soap Foam
https://claude.ai/artifact/WigvNAqPYXDwgiasx5edtH (index + game.js + studio.js + hd.js, script paths rewritten;
the repo files are unchanged). His verdicts by play, if any, are new data for the loop.

## Night Depot (games/toy-depot/, cycle 3, shelved 22 Dec 2026)
- **Pitch (c3-07-p8/P006, herd-and-lead / tram-driver-impossible):** you are the night lantern-bearer of a tram depot; eight runaway trams drift the yard. Drag to walk, push trams from behind, whistle to lure what is in earshot; rushing close behind makes them fast but sparky. Home >= 5 by dawn; three lit houses and the night is lost.
- **Tests:** bot_test trivial 0%, intended 50% (after fix). Part 1 PASS after one fix (unanswered whistles wake houses; sleeping-house points paid only on a won night - under old scoring skill_shows recomputes 1.78, fixer's honest note). skill 1.05/2.29 rising; sameRhythm 70/200 wins vs noisy 152/200. Part 2 PASS 5/5 (all viewers got drag/whistle/trams-home; NONE understood the TOWN counter). Part 3 PASS after verification (reviewer's D1/D2/D3/D6 overturned - inertia, style vignette, rails-as-hazard, breakout snapshot). Part 4: judge said FAIL on C1 (night settled at median 0.445 left) but the known-pass rule bars the measure (untestable on approved builds) and C2/C3 unconfirmed - PASS. Fun test (report): 3/5 - M1 0.76, M2 0.845 (FIRST M2 pass in the studio), M5 pass; M3 modeShare 0.69 and M4 cvW 0.161 fail.
- **Fix list (not yet done):** rotate tram shadows with the body; lamp posts have no collision; fade a stale HOME! banner after a breakout; nothing on screen teaches that noise wakes houses; rush never pays as played; late night can be slack once the quota is penned.
- **Closest games (deep re-check, kept):** herding games exist (sheep, cats); a night tram-yard with noise-as-threat and a hand-held lantern was not found on phones.
- **Reel:** clips/ready/night-depot-prototype.mp4 + .md (READY, NOT POSTED).
- **Play (private page for Thomas):** https://claude.ai/artifact/NQAVfdHWpui6Fb5issLhie
