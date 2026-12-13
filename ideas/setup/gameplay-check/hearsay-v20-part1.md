Part 1 (bots) for hearsay: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 225.7, noisy 223.7, random 28.2 (strong/noisy 1.01, noisy/random 7.92); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 223.7; calm 50.3, sameSide 35.7, sameRhythm 17.6, atOnce 32.1, alwaysWait 23
  FAIL  it_gets_harder: noisy lost 0.000 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.000 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 0/200, 4: 0/200, 5: 0/200, 6: 0/200, 7: 0/200
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 6: 0.31 (need 0.2); distinct openings in 10 seeded rounds: 10 (openings reported, not gated)
  warn  risk_pays: no decision with a risky option was recorded; mean score in survived rounds greedy 225.7 vs safe 225.7; survived greedy 1.00 vs safe 1.00
  FAIL  risk_choice_exists: no decision with a risky option was recorded: the adapter found no risk-or-reward choice in the game
  bots: strong mean 225.7 won 200 lost 0 timeout 0; calm mean 50.3 won 6 lost 194 timeout 0; sameSide mean 35.7 won 0 lost 200 timeout 0; sameRhythm mean 17.6 won 0 lost 200 timeout 0; atOnce mean 32.1 won 0 lost 200 timeout 0; alwaysWait mean 23 won 0 lost 200 timeout 0; greedy mean 225.7 won 200 lost 0 timeout 0; safe mean 225.7 won 200 lost 0 timeout 0; random mean 28.2 won 0 lost 200 timeout 0; noisy mean 223.7 won 200 lost 0 timeout 0
