# Build: Ride Out (toy-rideout)

Your game folder: `games/toy-rideout/` (a grey-box toy, cycle 1 of the idea loop).

## The pitch
- Name: Ride Out
- One line: Lead a Sunday bike ride-out through town; blocking junctions costs you riders.
- You do: Swipe to turn at junctions, tap to leave riders blocking traffic, hold to slow so they catch up.
- You decide: Drop one blocker and risk a car splitting the pack, or three and arrive thinner unless you wait.
- It escalates: Buses that won't stop, a police car picking off stragglers, and a rival crew luring riders away.
- Late vs early: Late, a roundabout with five exits needs blockers on every one at once.
- Clip moment: Sixty kids wheelie past a stopped tram while three blockers hold back the whole city.
- Flavour from the card: the writer was a teenager at a skate park; kind of play herd and lead; twist: make the score cost something.

## The risk to design against first
One winning move: if waiting costs only time, always-slow-with-minimum-blockers wins. Design against it: the rival crew and the police thin a pack that dawdles, and the score pays for arriving big AND fast, so slow play loses riders another way.

## Closest existing game (web check)
Crowd Run! (https://apps.apple.com/us/app/crowd-run/id1452183037): Crowd Run! has you steer one swarm and collect more people, with nobody left behind. Ride Out spends followers on purpose as traffic blockers, so every junction is a trade between pack size and safe passage. That choice does not exist in the crowd runners. Do not copy its look or exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels, but no
  look rounds either). One room/screen, rounds of about 60-90 seconds, the pitch's decision made again and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed.
