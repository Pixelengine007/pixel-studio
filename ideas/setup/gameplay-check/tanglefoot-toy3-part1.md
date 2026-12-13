Part 1 (bots) for toy-giants: PASS  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 470, noisy 344.9, random 126.0 (strong/noisy 1.36, noisy/random 2.74); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 344.9; calm 280, sameSide 0, sameRhythm 0, atOnce 280, alwaysWait 0
  pass  it_gets_harder: noisy lost 0.005 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.002 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 1/200, 4: 0/200, 5: 0/200
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 5: 0.50 (need 0.2); distinct openings in 10 seeded rounds: 1 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 230 vs safe 200; survived greedy 1.00 vs safe 1.00
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 470 won 200 lost 0 timeout 0; calm mean 280 won 200 lost 0 timeout 0; sameSide mean 0 won 0 lost 200 timeout 0; sameRhythm mean 0 won 0 lost 200 timeout 0; atOnce mean 280 won 200 lost 0 timeout 0; alwaysWait mean 0 won 0 lost 200 timeout 0; greedy mean 230 won 200 lost 0 timeout 0; safe mean 200 won 200 lost 0 timeout 0; random mean 126.0 won 49 lost 146 timeout 5; noisy mean 344.9 won 199 lost 1 timeout 0
