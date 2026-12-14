# toy-rideout VERSION 2, part 4 (the case against) - PRE-REGISTRATION, written before any measure was computed

Case: a player stops after the first round.

Causes, measures, thresholds (not to be changed after computing):

1. Cause "loss": a reasonable player loses more often than wins, so the first round ends in a loss and discourages a retry.
   Measure M1 = share of the noisy bot's 200 rounds that are lost (won == false). Confirms if M1 >= 0.50 (general standard: a player who loses more than half of rounds sees a loss as the usual outcome).
2. Cause "core action unnecessary": the plan that skips the game's core action (blocking) wins almost as often as the plan that uses it, so there is nothing to learn.
   Measure M2 = calm bot's win rate / noisy bot's win rate. Confirms if M2 >= 0.80 AND calm win rate >= 0.25 (general standard: a strategy omitting the core action that gets within 80% of the skilled strategy's results makes that action optional; the 0.25 floor stops two near-zero rates counting).
3. Cause "risk is not a real choice": the risky option is so much worse than the safe one that there is no decision.
   Measure M3 = safe bot's win rate / greedy bot's win rate. Confirms if M3 >= 3.0 (general standard: an option that is worse by a factor of three is dominated, not a trade-off).

Calibration rule: each measure is also run on fistfight-v8, nighttrain-toy2 and tanglefoot-toy3 (Thomas-approved builds). A measure that would also confirm on any of them is a note and cannot fail this toy.

---

# Computed values (python3 -I over /home/claude/gc-results/cycle1/toy-rideout-v2.json, 200 rounds per bot; thresholds unchanged)

Win rates: noisy 0.570 (114/200), calm 0.625 (125/200), safe 0.940, greedy 0.160.

| Measure | Threshold | Value on rideout v2 | Confirms? |
|---|---|---|---|
| M1 noisy loss share | >= 0.50 | 0.430 | no |
| M2 calm win rate / noisy win rate (calm >= 0.25) | >= 0.80 | 1.096 (calm 0.625) | yes on raw value, but see calibration |
| M3 safe win rate / greedy win rate | >= 3.0 | 5.87 | yes |

# Known-pass check (the same measures on the stored rounds of approved builds)

| Build | noisy / calm / safe / greedy win rate | M1 | M2 | M3 |
|---|---|---|---|---|
| fistfight-v8 | 0.000 / 0.000 / 0.000 / 1.000 | 1.000 (would confirm) | n/a (noisy 0) , no | 0.00, no |
| nighttrain-toy2 | 0.965 / 0.825 / 0.990 / 0.995 | 0.035 no | 0.855 (would confirm) | 0.99 no |
| tanglefoot-toy3 | 0.995 / 1.000 / 1.000 / 1.000 | 0.005 no | 1.005 (would confirm) | 1.00 no |

- M2 would also confirm on nighttrain-toy2 and tanglefoot-toy3, both approved. NOTE ONLY: M2 cannot fail this toy. (Worth knowing for the fixer anyway: the calm bot wins 125 of 200 against the noisy bot's 114, so holding alone is about as good as blocking in the current rules.)
- M1 is not confirmed on this toy (it would on fistfight-v8, which is a note on the measure, not a result here).
- M3 is confirmed on no approved build (values 0.00, 0.99, 1.00), so it is allowed to fail this toy. It does: safe wins 94% of rounds, greedy 16% (safe 188 won, greedy 32 won), a factor of 5.87.

# Reading

The strongest surviving case: the risky option (greedy: cross junctions unguarded) is dominated. A player who tries risk loses about 5 rounds in 6 and learns that the only real play is the safe one, which is also the same as the strong bot (192.6 mean). That matches Part 1's risk_pays warning (greedy survives 16% of rounds against safe's 94%) and makes it a failing measure under the approved-build calibration. Loss share (M1) is fine: a noisy player wins 57% and the losses sit at steps 3-4 only, so the first round is not discouraging by itself.

PART 4: FAIL (M3 confirmed: risk is not a real choice, safe/greedy win ratio 5.87 vs threshold 3.0; M2 confirmed on the raw value but is a note only because approved builds nighttrain-toy2 and tanglefoot-toy3 also confirm it; M1 not confirmed)
