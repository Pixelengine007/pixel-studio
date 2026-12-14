# Build: Soap Foam (toy-foam)

Your game folder: `games/toy-foam/` (a grey-box toy, cycle 2 of the idea loop; the cycle's wildcard).

## The pitch
- Name: Soap Foam
- One line: Someone poured washing-up liquid in the pool; find the swimmers hidden in the foam.
- You do: Swipe to blow foam aside and spot heads; tap a head to haul that swimmer out.
- You decide: Blow hard to clear a big patch fast but spread bubbles elsewhere, or blow gently, slow but contained.
- It escalates: Each swimmer you pull out shakes soap off, feeding the foam; later, the pool jets switch on.
- Late vs early: Late, a toddler with a bubble wand adds floating bubbles that hide heads above the foam.
- Clip moment: A wall of foam taller than the lifeguard chair, one snorkel poking through.
- Flavour from the card: the writer was a lifeguard; kind of play exerting; twist: make the score cost something;
  premise impossible.

## The risk to design against first
One winning move: gentle systematic sweeping nearly always beats hard blowing, because nothing makes speed
matter. Design against it: the clock must bite — swimmers tire on their own and slip under if not found in time,
and the foam regrows — so hard clearing wins when heads are clustered or someone is about to go under, and gentle
wins when the foam is near other swimmers or the pool edge. Neither force setting may be right everywhere.

## Closest existing games (deep web check)
Bubble-poppers (Foamageddon: tap growing bubbles against an overflow meter), reveal-a-picture quizzes (Bubble
Spy), lifeguard arcades (Lifeguard Duty), bubble-burst rescues (Bubble Pond Rescue). Push-foam-aside with a
force trade-off, spread as the cost, and hidden swimmers to haul out was not found. Do not copy their look or
exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels,
  but no look rounds either). One pool/screen, rounds of about 60-90 seconds, the pitch's decision made again
  and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed (where the
  swimmers float, where the foam starts thick, when the jets turn on).
