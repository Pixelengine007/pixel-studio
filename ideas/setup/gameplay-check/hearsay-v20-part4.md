# Part 4 (the case against) for hearsay-v20

## Causes, measures and thresholds (written before any measure was computed)

1. Cause: there is no tension, because a player who errs now and then (the noisy bot, a wrong move in 1 of 8 decisions) wins nearly every round, so a first win teaches nothing worth replaying.
   Measure A: win rate of the noisy bot over its rounds.
   Threshold: confirmed if >= 0.95. Standard: a game a fallible player wins at least 19 times in 20 offers no real chance of losing.
2. Cause: every round plays out the same, because the strong bot's results barely vary between seeds, so there is nothing new to see on a retry.
   Measure B: coefficient of variation (stdev/mean) of the strong bot's score, and share of strong rounds with exactly the modal score.
   Threshold: confirmed if CV < 0.05 (scores within about 5% of each other).
3. Cause: the player's choices do not matter, because a spread of different skill levels all reach the same outcome.
   Measure C: the fraction of the non-random bots that reach the final step (reached = 7) in at least 95% of their rounds, counted among strong, noisy, greedy and safe (the four skilled or skilled-like bots); also whether the strong and noisy mean scores differ by less than 2%.
   Threshold: confirmed if the strong and noisy mean scores differ by less than 2% AND noisy reaches the last step in >= 95% of rounds. Standard: if a mistake costs nothing measurable, choices do not matter.

## Measures computed
A: noisy win rate 1.000 (n=200) -> confirmed: YES
B: strong score mean 225.7, stdev 5.7, CV 0.025, min 187, max 227, modal score 227 in 189/200 rounds -> confirmed: YES
C: strong mean 225.7 vs noisy mean 223.7, difference 0.91%; noisy reached step 7 in 1.000 of rounds -> confirmed: YES
(context, not a measure) strong round length mean 147 s

PART 4: FAIL (all three measures confirm their causes)
