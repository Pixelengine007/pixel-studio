# Cycle 3: picks (step 6)

The 2 highest-ranked pitches that differ in kind of play, plus 1 wildcard drawn at random (seed 11003) from the
other 38 kept pitches. Rank: share of comparisons won, a win counted only when both orders agree
(`idea-check.md`). This cycle ran with the fun-test design requirements in force (score that can fall and
recover; pressure from something that acts, not only a clock).

| Pick | Pitch | Name | Won | Kind of play | Wildcard | Toy folder |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | c3-03-p7 (P030) | Tea Dance | 7 of 9 = 0.778 | sort and match | | `games/toy-teadance` |
| 2 | c3-07-p8 (P006) | Night Depot | 6 of 8 = 0.750 | herd and lead | | `games/toy-depot` |
| 3 | c3-04-p1 (P037) | Lamp Duel | 7 of 12 = 0.583 | fight and duel | yes | `games/toy-lampduel` |

Passed over: Puddle Run and Guest Driver (both 0.727) ranked above the wildcard but the plan takes only the
top 2 by rank; they stay cycle-kept on the avoid list.

## What the builders get (pitch + the skeptic's risk, plan: "design against that risk first")

**Tea Dance** (card c3-03: sort and match; make the score cost something; board game mechanisms; a grandmother
who knits; real-world). Pair partners at the village tea dance; every good pair leaves the floor. Drag a
waiting dancer onto a partner; matched pairs waltz, score, and go home. You decide: pair two great dancers for
a big score, or split them to lift weaker pairs and keep the floor full. New dances get called: the tango
needs tall-short pairs, the conga needs a line of five. Late, a widower arrives who only dances with someone
who has danced already.
Clip moment: a wallflower finally gets matched and the whole hall turns to watch them spin.
- Skeptic's risk (one winning move, passed conditionally): pair-the-best versus split-the-best only trades off
  if the floor is tight and the scores are tuned; the pitch gives no numbers. Tune so each plan wins somewhere:
  a crowded floor punishes greedy pairing, a thin floor punishes splitting.
- Fun-test structures: the score must be able to fall (dancers who wait too long storm out and cost points;
  the floor emptying is a visible setback to claw back) and pressure must act (the caller changes the dance on
  its own clock; the widower and latecomers arrive and press).
- Web check: Matchmaker3000 (itch) shares drag-to-pair with compatibility; the limited floor that good pairs
  LEAVE, split-or-pair-the-best, and calls that change legal groupings are the rule gap. Keep, but mind it.

**Night Depot** (card c3-07: herd and lead; reverse who chases whom; playground games; a tram driver;
impossible). At night the trams leave their rails to graze; round them up on foot. Trams back away from your
lantern and follow your whistle. You decide: drive the herd fast down main street past sleepers, or slow
through alleys that trap them. Buses join the herd and spook trams; one old tram charges your lantern like a
bull. Late, the rails wake up and pull wandering trams onto the wrong lines.
Clip moment: six trams stampeding round a fountain, sparks flying from their poles.
- Skeptic's risk (costume FAILED: the lantern/whistle herding loop is Cat'le Herdin's): the build must make the
  tram-ness real rules, not dressing — momentum and mass (a tram cannot stop or turn like a cat), poles that
  spark and wake sleepers, rails that capture a tram that crosses them, the charger. If it plays like a generic
  herder with heavy sprites, part 4's case against should kill it.
- Also (one winning move, passed conditionally): main street must really punish speed (sleepers wake, stampede
  risk) so slow-alleys wins somewhere.
- Fun-test structures: trams ESCAPE again (herd count falls and recovers — the setback built in), and the
  charger and waking rails act on their own timing.
- Web check: Cat'le Herdin' (repel/attract herding), Herd 'em Up. The momentum/rails/charger must carry the gap.

**Lamp Duel** (wildcard; card c3-04: fight and duel; let one rule change during play; old and forgotten games;
a librarian; impossible). Two shadows fight on a wall; whoever stands nearer the lamp casts the giant. Drag
your fighter toward or away from the hanging lamp; your shadow strikes when you release. You decide: step close
for a huge, slow shadow that hits hard, or back off for a small, quick, hard-to-hit one. The lamp starts
swinging, then a second lamp lights, giving each fighter two shadows. Late, a moth circles the lamp and throws
a third shadow that hits both sides.
Clip moment: a tiny shadow ducks under a giant's punch, steps into the light and towers over it.
- Skeptic's risk (one winning move FAILED): small-and-quick may dominate. Design against it first: the big
  shadow must reliably win somewhere — e.g. a giant's hit breaks guard and corners, the wall is finite so a
  quick shadow can be cornered, and a whiffed quick strike leaves you open to the giant's reach. Both stances
  must beat each other somewhere or the toy dies in part 1/part 4.
- Fun-test structures: health that swings both ways is native to a duel; the opponent acts with its own timing
  (and the swinging lamp moves the sweet spot on ITS clock).
- Web check: Shadow Boxer (light tints stats, no distance rule), Silhouette Showdown. The position-is-size rule
  is the gap. Keep.

The context that builds a toy never judges it (rule 2); each builder gets `ideas/briefs/toy-builder.md`, its
pitch block above, and nothing else from this cycle.

## Deep web re-check (fresh contexts, 8-10 searches and 3-8 opened pages each)

All three picks **keep** (`checks/deep-P030.json`, `deep-P006.json`, `deep-P037.json`). Tea Dance: only jam
games share drag-to-pair (Matchmaker 3000 nearest); nothing polished with the leaving floor and escalating
dances. Night Depot: herding itself is common; trams with lantern+whistle, recapturing rails and the charger
not found — the rules must carry it. Lamp Duel: distance-to-light scaling exists as a puzzle (Shadowcast);
no duel with the size/speed/power trade-off.
