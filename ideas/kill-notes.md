# Kill notes

Two lines per killed toy (plan, step 11): what we learned, and what to try next. Read them all after every 4th cycle and name the patterns.

No toy has been killed yet.

## Cycle 1

**Two Hoses (c1-05-p2, pick 1, games/toy-hoses, killed 14 Dec 2026 after 2 fails).**
Learned: a tug-of-war over one shared resource collapses into camping the opponent's supply; when camping was made costly, waiting calmly became the best plan instead, and a fallible attacker scored below a passive one (noisy 269 vs calm 313). The fun idea (whipping hoses, the knot) never became the decision; the decision was only "harass or wait".
Try next: shared-supply fights need a third thing to spend attention on that both sides race for (not two static pools), so that denial is a detour, not a home; and a comparison-winning premise says nothing about whether the second-by-second choice has two good answers.

**Crocodile Line (c1-08-p7, pick 2, games/toy-crocodile, killed 14 Dec 2026 after 2 fails).**
Learned: in a follow-the-leader chain, the gap choice (tight/wide) is made a few times a round and the rest is steering, so a random chooser wins too often (random mean 389 vs noisy 428, 1.10x; need 2x); and a per-obstacle "close shave" bonus was farmable in place until fixed. Punishing careless choices harder mostly added losses at the last step for everyone, not separation between players.
Try next: a route-choice game needs many choices per round with visible, immediate consequences (each gap should cost or pay within a second), or the decision must be continuous (the whip itself), not a three-way pick; score only what the player caused.

**Ride Out (c1-10-p7, the wildcard, games/toy-rideout, killed 14 Dec 2026 after 2 fails).**
Learned: the fix made blanket blocking costly and slips recoverable, and part 1 passed, but the case-against judge showed the risk never became a choice: crossing a junction unguarded loses 5 of 6 tries (safe wins 5.9x greedy, far past the 3x line), and holding alone wins as much as blocking, so the one named decision has one right answer.
Try next: price risk so it pays off about half the time it is taken (a close call must usually succeed), or the "risky" option is just a trap; and when a fix tunes costs, re-check that the opposite plan (pure patience) has not become dominant instead.

## Cycle 2 — Drift Probe (c2-10-p2, games/toy-driftprobe, killed 14 Dec 2026)
- Round 1: failed part 2 (first look): 0 of 5 viewers understood that the sheep are buried; all five read the
  breath-holes as hazards and the game as herding. One fix (opening beat of a sheep sinking into a drift, wool
  bulges under holes, one teaching line) took it to 5 of 5.
- Round 2: failed part 3 (defects): D2, the stream band and snow patches spill past the left wall into the
  margin; D3 minor, the stream reads as a barrier but is walked over. Second fail = kill (rule 11).
- **Learned:** the play was never the problem: part 1 passed twice with the widest skill spread of the cycle
  (noisy/random 4.9) and the fixed first look was clean. The kill is on edge-of-playfield art discipline, a
  class of flaw a builder can check mechanically (does anything draw outside the walls?).
- **Try next:** add one line to the toy-builder brief: clip all playfield drawing to the field rectangle and
  check the margins in the self-screenshots. A rebuilt Drift Probe would likely pass; the pitch stays strong
  by every measured part and could be re-pitched in a later cycle as its own card.

## Lamp Duel (toy-lampduel, cycle 3, killed 22 Dec 2026)
- **How it died:** part 1 FAIL round 1 (a fixed mid-distance stance won 200/200; the stance game was unnecessary). One fix: half stance punished (x1.6 taken, x0.5 dealt), counter stance pays (small-on-giant x1.8), shifter starts near-giant — after which part 1 PASSED cleanly (calm 1/200, skill 1.32/3.21 rising). Then part 3 found two fail rows: **D1** (figures slide in a frozen pose, no walk animation) and **D2-class** (the giant's punch arm drawn over the right frame border — the exact clip-to-playfield rule added after Drift Probe). Second fail = kill.
- **What was good — worth keeping:** it is the ONLY studio build to pass the theory-only fun test (M1 suspense w=0.52; M4 active opposition cvW=0.933, clockShare=0; M5 nearShare=0.979, flip=0.453). The duel foe genuinely acts on its own timing and rounds flip. First look passed 4/5 — "shadow size as a fighting mechanic feels fresh" (v50).
- **Learned:** (1) The fun test and the craft rows measure different things, and both bite: the first fun-test passer died on craft. (2) A builder cut off mid-work and a finisher focused on rules = nobody owned the look; the clip rule was in the brief and still missed. (3) A near-dominant fixed answer remained (always-small won 183/200 vs strong's 179) — the stance game still had a best stance, just no longer mid.
- **Try next:** the mechanic deserves a re-pitch in a later cycle: stance-size duel vs an acting foe, built with walk cycles and clipped drawing from frame one, and with no fixed stance dominant (foes must force switching within a round, not just between matchups).

## Tea Dance (toy-teadance, cycle 3, killed 22 Dec 2026)
- **How it died:** part 1 FAIL round 1 (random structured pairing won 177/200 - any pair worked). One fix: careless pairs stumble and cost (mood -24, points -20, 6 s of floor held), good pairs pay x1.6 - after which random collapsed (36.7, 13/200) and every simple plan fell far below. But the re-run failed **skill_shows** (noisy 147.2 above strong 146.5 - equal play, sampling noise) and **it_gets_harder** (noisy lost 0 of 200). Second fail = kill.
- **The real disease:** once a player knows the pairing rule, the game cannot touch them: strong, noisy, greedy and safe all won 200/200. The caller is a clock, not an opponent; nothing in the hall acts against you. The fun test read 0 of 5 on the fixed build (M1 w=1.0, M4 cvW=0.078, endModeShare=1.0) - the purest chore signature yet measured.
- **Learned:** (1) A matching rule without an acting threat gives an all-or-nothing skill cliff: random loses everything, a knowing player never loses, and nothing in between - the M4 design requirement (pressure from something that ACTS) was in the builder brief, and the builder met it on paper with restless guests and the widower, but none of it can defeat a competent player, which is what M4 is actually for. (2) The skeptic's chore-signature lens flagged sort-and-match pitches this cycle; this kill confirms it with numbers. (3) First look never ran - the part-1 structure fails faster than the look does.
- **Try next:** nothing from this build; the lesson goes to briefs - an acting opposition must be able to beat a player who knows every rule, measured, before a sort-and-match pitch is built again.
