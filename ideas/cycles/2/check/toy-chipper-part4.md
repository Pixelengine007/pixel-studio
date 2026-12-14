# Part 4 (case against): toy-chipper v2

## Causes (written before computing)
C1. The round is over before it has become interesting: a round is too short to give the player anything to enjoy.
C2. Losing is the common outcome, so a player's first round most likely ends in a loss they cannot learn from.
C3. Nothing to decide: the player's moves are all one kind (same action repeated), so the round is monotone.

## Measures and thresholds (written before computing)
M1 (C1): median round length in seconds (frames/60) of the noisy bot's rounds. Confirms if < 15 s. Standard: a round under 15 s cannot hold a 3-act shape and is below a typical short-round floor on phones.
M2 (C2): share of the noisy bot's rounds that are lost (not won). Confirms if > 0.5. Standard: a first round that is lost more often than won is a coin flip against the player.
M3 (C3): over the noisy bot's moves, share of the most common move kind (label before the colon). Confirms if > 0.90. Standard: one action making up over nine in ten decisions is one repeated gesture.
Known-pass rule: a measure may fail the toy only if it passes (does not confirm) on all three known-pass builds, computed the same way (bot "noisy" where present, else the build's closest bot noted in output).

## Values (noisy bot, 200 rounds each; script /tmp/p4.py, python3 -I)
| measure | threshold | toy-chipper | fistfight-v8 | nighttrain-toy2 | tanglefoot-toy3 | known-pass would also confirm? | toy confirms? |
|---|---|---|---|---|---|---|---|
| M1 median round seconds | < 15 | 45.75 | 166.0 | 33.4 | 69.3 | no (all pass) | NO |
| M2 lost share | > 0.5 | 0.275 | 1.000 | 0.035 | 0.005 | yes (fistfight-v8 would confirm), so note-only | NO |
| M3 top move-kind share | > 0.90 | 0.801 (feed 5514, cut 761, rest lift) | 0.543 | 0.607 | 0.333 | no | NO |

Notes: M3 at 0.80 is the closest to its line: the play is mostly feeding, but cutting and lifting are present; below threshold. No measure confirms any cause.

PART 4: PASS
