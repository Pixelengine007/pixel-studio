Part 1 (bots) for fist-fight-v8: PASS  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 2422.4, noisy 944.8, random 9.6 (strong/noisy 2.56, noisy/random 98.16); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 944.8; calm 609.5, sameSide 0, sameRhythm 0, atOnce 0, alwaysWait 0
  pass  it_gets_harder: noisy lost 1.000 of rounds (need 0.0); failure rate earlier half 0.073, later half 0.453 (need later >= 1.0 x earlier); per step 0: 2/200, 1: 3/198, 2: 18/195, 3: 33/177, 4: 67/144, 5: 31/77, 6: 24/46, 7: 9/22
  pass  start_is_fair: noisy reached step 1 in 0.99 of rounds (need 0.5)
  warn  rounds_differ: move mix step 0 vs step 11: 0.04 (need 0.2); distinct openings in 10 seeded rounds: 1 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 2422.4 vs safe None; survived greedy 1.00 vs safe 0.00
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 2422.4 won 200 lost 0 timeout 0; calm mean 609.5 won 0 lost 200 timeout 0; sameSide mean 0 won 0 lost 200 timeout 0; sameRhythm mean 0 won 0 lost 200 timeout 0; atOnce mean 0 won 0 lost 200 timeout 0; alwaysWait mean 0 won 0 lost 200 timeout 0; greedy mean 2422.4 won 200 lost 0 timeout 0; safe mean 1000.6 won 0 lost 200 timeout 0; random mean 9.6 won 0 lost 200 timeout 0; noisy mean 944.8 won 0 lost 200 timeout 0
