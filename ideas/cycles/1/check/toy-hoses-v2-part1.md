# toy-hoses VERSION 2, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-hoses: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  FAIL  skill_shows: mean scores strong 424.2, noisy 268.6, random 197.2 (strong/noisy 1.58, noisy/random 1.36); need >= 1.0 and >= 2.0, strictly rising
  FAIL  no_simple_plan_wins: noisy mean 268.6; calm 312.7, sameSide 286.9, sameRhythm 145.5, atOnce 88.3, alwaysWait 44.2
  pass  it_gets_harder: noisy lost 0.730 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.365 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 146/200
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  warn  rounds_differ: move mix step 0 vs step 3: 0.09 (need 0.2); distinct openings in 10 seeded rounds: 2 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 234 vs safe 433.0; survived greedy 0.01 vs safe 0.32
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 424.2 won 110 lost 90 timeout 0; noisy mean 268.6 won 54 lost 146 timeout 0; calm mean 312.7 won 15 lost 185 timeout 0; sameSide mean 286.9 won 15 lost 185 timeout 0; sameRhythm mean 145.5 won 0 lost 200 timeout 0; atOnce mean 88.3 won 0 lost 200 timeout 0; alwaysWait mean 44.2 won 0 lost 200 timeout 0; greedy mean 119.2 won 2 lost 198 timeout 0; safe mean 324.3 won 64 lost 136 timeout 0; random mean 197.2 won 7 lost 193 timeout 0
```
