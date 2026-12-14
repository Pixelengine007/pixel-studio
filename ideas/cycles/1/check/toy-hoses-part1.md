# toy-hoses, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-hoses: PASS  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 620.3, noisy 604.4, random 189.6 (strong/noisy 1.03, noisy/random 3.19); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 604.4; calm 301.1, sameSide 581.6, sameRhythm 139.0, atOnce 42, alwaysWait 87.7
  pass  it_gets_harder: noisy lost 0.005 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.003 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 1/158
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 3: 0.42 (need 0.2); distinct openings in 10 seeded rounds: 4 (openings reported, not gated)
  pass  risk_pays: mean score in survived rounds greedy 619.4 vs safe 612.0; survived greedy 0.99 vs safe 0.99
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 620.3 won 200 lost 0 timeout 0; noisy mean 604.4 won 199 lost 1 timeout 0; calm mean 301.1 won 28 lost 172 timeout 0; sameSide mean 581.6 won 198 lost 2 timeout 0; sameRhythm mean 139.0 won 0 lost 200 timeout 0; atOnce mean 42 won 0 lost 200 timeout 0; alwaysWait mean 87.7 won 0 lost 200 timeout 0; greedy mean 615.6 won 198 lost 2 timeout 0; safe mean 609.9 won 199 lost 1 timeout 0; random mean 189.6 won 0 lost 200 timeout 0
```
