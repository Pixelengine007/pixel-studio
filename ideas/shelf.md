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
