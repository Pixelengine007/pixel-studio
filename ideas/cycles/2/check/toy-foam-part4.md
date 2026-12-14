# Part 4 (the case against): toy-foam VERSION 2

Written before any measure was computed. Population for every measure: the "noisy" bot rounds (the stand-in for a typical human), 200 rounds.

## Causes (why a player stops after round 1)
1. The round is over before it feels like a game (too short).
2. Long stretches with nothing to do: the player waits, watches and stops caring.
3. The first round is lost fast: the player is out in seconds without having understood why.

## Measures and thresholds
- M1 median round length of noisy rounds in seconds (frames/60). Confirms C1 if < 15 s. Standard: a round shorter than 15 seconds is a gesture, not a game.
- M2 median over noisy rounds of the longest gap between two real actions (moves whose label does not start with "wait"; gap from round start and to round end counted too), in seconds. Confirms C2 if > 8 s. Standard: 8 s with no input on a phone reads as stalled.
- M3 share of noisy rounds lost (not won) before frame 1200 (20 s). Confirms C3 if > 20 % of rounds. Standard: more than one in five first tries ending in the first 20 s is an abrupt, unreadable failure.

Known-pass rule: a measure can fail the toy only if it passes (does not confirm) on fistfight-v8, nighttrain-toy2 and tanglefoot-toy3, computed the same way on their noisy rounds. Otherwise it is note-only.

## Values (noisy rounds, 200 each)
| measure | threshold | toy-foam v2 | fistfight-v8 | nighttrain-toy2 | tanglefoot-toy3 | confirmed |
|---|---|---|---|---|---|---|
| M1 median round length | < 15 s | 38.8 s | 166.0 s | 33.4 s | 69.3 s | no |
| M2 median longest gap between real actions | > 8 s | 5.03 s | 160.5 s | 7.02 s | 40.9 s | no |
| M3 share lost before 20 s | > 20 % | 4.5 % | 0 % | 0 % | 0 % | no |

Known-pass check: no measure confirmed on the toy, so none needed to be demoted. (M2 would already confirm on fistfight and tanglefoot, whose moves are logged differently, so M2 would be note-only anyway.)

## PART 4: PASS
