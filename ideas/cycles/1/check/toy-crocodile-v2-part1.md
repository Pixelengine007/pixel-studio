# toy-crocodile VERSION 2, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-crocodile: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  FAIL  skill_shows: mean scores strong 653.7, noisy 427.8, random 388.6 (strong/noisy 1.53, noisy/random 1.10); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 427.8; calm 78.7, sameSide 402.6, sameRhythm 170, atOnce 160, alwaysWait 160
  pass  it_gets_harder: noisy lost 0.530 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.265 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 106/200
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 3: 0.87 (need 0.2); distinct openings in 10 seeded rounds: 4 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 843.3 vs safe 789.6; survived greedy 0.79 vs safe 0.72
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 653.7 won 149 lost 51 timeout 0; noisy mean 427.8 won 94 lost 106 timeout 0; calm mean 78.7 won 0 lost 200 timeout 0; sameSide mean 402.6 won 26 lost 174 timeout 0; sameRhythm mean 170 won 0 lost 200 timeout 0; atOnce mean 160 won 0 lost 200 timeout 0; alwaysWait mean 160 won 0 lost 200 timeout 0; greedy mean 767.4 won 158 lost 42 timeout 0; safe mean 662.7 won 144 lost 56 timeout 0; random mean 388.6 won 52 lost 148 timeout 0
```
