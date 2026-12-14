# Build: Two Hoses (toy-hoses)

Your game folder: `games/toy-hoses/` (a grey-box toy, cycle 1 of the idea loop).

## The pitch
- Name: Two Hoses
- One line: Race your sister to fill a paddling pool; both hoses run off one tap.
- You do: Tap a loop of her hose to stand on it: hers stops, yours gushes double and whips.
- You decide: Stand on her hose for double flow, or run back and hold your whipping nozzle in your pool.
- It escalates: Dad joins on a third hose to wash the car; then the dog drags loops about.
- Late vs early: Late, the hoses cross and knot, so one foot can stop two hoses at once.
- Clip moment: Both kids stand on each other's hose; the splitter blasts off the tap and soaks mum.
- Flavour from the card: the writer was a plumber; kind of play racing; twist: one action does two things.

## The risk to design against first
One winning move: standing on her hose both stops her and doubles your flow, so it could dominate running back. Design against it: an unheld nozzle wastes most of its double flow (it whips out of the pool), standing costs real time away from aiming, and the knotted late hoses make standing stop your own flow too.

## Closest existing game (web check)
Hose Woes (https://duriavenator.itch.io/hosewoes): Hose Woes is a 3D twin-stick shooter where the hose is a weapon; ours is a 2D contest over shared flow where stepping on loops kinks the rival's hose. Do not copy its look or exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels, but no
  look rounds either). One room/screen, rounds of about 60-90 seconds, the pitch's decision made again and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed.
