# Part 4 (the case against) for floor13-dec11

Case: a player stops after round one because (written before any measure was computed):

1. Losing is over before it teaches anything: a lost round of a bot that plays on purpose ends in seconds, so the first failure feels random and instant.
   Measure: median length in seconds (frames/60) of lost rounds of the noisy bot (a competent player with slips; if it has under 5 lost rounds, all lost rounds of calm, sameSide, atOnce). Confirms if < 15 s (a round under 15 s gives no time to read cause and effect).
2. There is no stake: a competent player almost never loses, so winning means nothing and nothing pushes back.
   Measure: loss rate of the noisy bot over 200 rounds. Confirms if < 5% (a challenge a competent player fails fewer than 1 time in 20 is not felt as one).
3. Every round is the same: the strong bot's rounds repeat from seed to seed.
   Measure: share of distinct move-label sequences (labels with the floor detail removed, then with it) among the strong bot's 200 rounds. Confirms if the sequences without detail are identical in more than 50% of rounds (fewer than half distinct kinds-sequences... stated precisely: distinct kind-sequences / 200 < 0.5).

## Results (computed afterwards, thresholds unchanged)
1. Median lost-round length, noisy bot (6 lost rounds: 16, 45, 44, 27, 12, 50 s): 35.4 s. Threshold < 15 s. Confirmed: NO.
2. Noisy bot loss rate: 6/200 = 3.0%. Threshold < 5%. Confirmed: YES.
3. Distinct kind-sequences among strong rounds: 96/200 = 0.48 (with floor detail, 200/200 distinct). Threshold < 0.5 by the precise statement. Confirmed: YES by that statement. Note: my text was worded two ways; read the other way (identical in more than 50% of rounds), the most common sequence covers 9% of rounds, so it would be NO. The precise statement was the one written as the rule, so the verdict stays YES, but measure 3 is weak: kind-sequences are coarse, and rounds differ fully in floors and order.

PART 4: FAIL (measures 2 and 3 confirm their causes; measure 2 is the solid one, measure 3 is borderline by wording).
