# Part 4 (the case against) for tanglefoot-toy3

## Causes, measures, thresholds (written BEFORE computing)
1. No challenge: a competent player never loses, so there is no reason to retry.
   Measure A: loss rate of the noisy bot (strong with a wrong move in 1 of 8 decisions) over its 200 rounds.
   Confirms if loss rate < 5% (a game a competent, slightly sloppy player almost never loses has no stakes).
2. Rounds are all the same: no variety between rounds, so nothing new on a retry.
   Measure B: for the strong bot, the share of seeds whose move-label sequence (labels only) is identical to the most common sequence.
   Confirms if > 50% (more than half of the rounds are the same round).
3. Dominant strategy: a trivial plan scores as well as the skilled play, so skill is not rewarded.
   Measure C: mean score of the best trivial bot (calm, atOnce, greedy, safe) divided by the strong bot's mean score.
   Confirms if >= 0.8 (a simple plan reaches 80% of the best play).

## Results
A noisy loss rate = 0.005 (threshold <0.05): CONFIRMED
B strong identical-sequence share = 1.000, distinct sequences 1 (threshold >0.5): CONFIRMED
C best trivial calm 280.0 / strong 470.0 = 0.596 (threshold >=0.8): not confirmed

PART 4: FAIL
