# Build: Night Depot (toy-depot)

Your game folder: `games/toy-depot/` (a grey-box toy, cycle 3 of the idea loop).

## The pitch
- Name: Night Depot
- One line: At night the trams leave their rails to graze; round them up on foot.
- You do: Walk among them; trams back away from your lantern and follow your whistle.
- You decide: Drive the herd fast down main street past sleepers, or slow through alleys that trap them.
- It escalates: Buses join the herd and spook trams; one old tram charges your lantern like a bull.
- Late vs early: Late, the rails wake up and pull wandering trams onto the wrong lines.
- Clip moment: Six trams stampeding round a fountain, sparks flying from their poles.
- Flavour from the card: the writer was a tram driver; kind of play herd and lead; twist: reverse who chases
  whom; source: playground games; premise impossible.

## The risk to design against first
The skeptic FAILED this pitch on costume: lantern-repel plus whistle-lure herding is Cat'le Herdin's loop. The
tram-ness must be real rules, not heavy sprites: a tram has MOMENTUM and MASS (it cannot stop or turn like an
animal; it drifts, swings wide, crushes what it hits), its pole sparks and wakes sleepers (noise has a cost),
a rail that a wandering tram crosses CAPTURES it and carries it the wrong way, and the old charger hunts your
lantern on its own timing. If the toy plays like a generic herder, part 4's case against should kill it —
build so it cannot.
Also: main street must truly punish speed (sleepers wake, stampedes scatter the herd) so slow-alleys wins
somewhere; fast must win somewhere too (the clock, or rails waking later in the night).

## Fun-test structures (required; ideas/setup/fun-test/design.md)
- The herd count must FALL and RECOVER: penned trams can break out, captured trams ride rails away and can be
  chased down. Setbacks are built in, not just a timer draining.
- Pressure acts on its own timing: the charger, buses that spook, rails that wake. When the player does
  nothing, when and how the night ends should differ by seed.

## Closest existing games (deep web check)
Come Bye: A Sheepdog Simulator, Hard to Herd, plain herding jam toys. Nothing herds vehicles on foot with
lantern+whistle, recapturing rails, or a charging tram. The rule gap is yours to make real.

## Scope notes
- A TOY: plain readable shapes in the house pixel style (no grey boxes, no placeholder labels, no look rounds).
  One town square/screen, rounds of 60-90 seconds, the decision made again and again.
- Escalation steps must be real steps the api reports (status().step).
- Riskier play worth more when it comes off; rounds differ by seed (where trams graze, which rails wake).
- Clip all drawing to the playfield rectangle and check margins in your screenshots.
