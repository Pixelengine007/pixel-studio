# Part 4 (case against) for fistfight-v8

## Written before computing anything

Case: a player stops after the first round because...
1. C1 Sameness: the fights play out the same way every time, so a second round holds nothing new.
   Measure M1: share of the strong bot's rounds whose first 40 move labels equal the most common sequence. Threshold: confirmed if >= 0.90 (standard: rounds identical in nearly every seed).
2. C2 Too short: a typical failed round is over before the player feels anything happen.
   Measure M2: median round length in seconds (frames/60) of the noisy bot's rounds. Threshold: confirmed if < 15 s (standard: a round shorter than 15 seconds).
3. C3 A wall: the round ends at a step where losing is more likely than not, so the player feels cheated rather than beaten.
   Measure M3: highest per-step failure rate among noisy rounds, over steps with at least 30 arrivals (arrivals = rounds with reached >= step). Threshold: confirmed if > 0.50 (standard: worse than a coin flip).

## Computed (python3 -I over /home/claude/gc-results/final/fistfight-v8.json)
- M1 = 0.325 (65 of 200 strong rounds share the commonest sequence; 36 distinct). Threshold 0.90. Confirmed: NO.
- M2 = 166.0 s median noisy round (shortest 28.8 s). Threshold < 15 s. Confirmed: NO.
- M3 = 0.522 (step 6: 24 of 46 arrivals failed; step 4 0.465, step 5 0.403, others lower). Threshold > 0.50. Confirmed: YES.

Note: Part 3's defect (two callouts drawn over each other for a few frames) was not part of the measures.

PART 4: FAIL (C3 confirmed)
