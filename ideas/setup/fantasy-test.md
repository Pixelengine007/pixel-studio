# Setup step 5: the fantasy test (13 Dec 2026)

The plan: take the top 12 ideas by score from the invented-world Sheet (the same choice as the 12 real-life ideas checked on 13 Dec, which all existed already), web-check each, and report how many are new at the rule level. The result changes nothing in the seed deck.

**Result: 5 of 12 are new at the rule level** (no game found with the same core rule in either pass): Firework Hop, Runaway Wheel, Lightning Run, Rocking Chair Pilot, Bone Fetch. Three of those five rest on thin evidence (see the notes column). 7 of 12 have a game with the same core rule.

## How it was checked

- **The 12:** rows 2-13 of the Sheet as it is sorted (score, then Reel). 128 ideas share the top score of 20, so rows 6-13 are the first of those in idea-number order, which means the first two families (Steer and fly, Throw and launch). It is the same rule the first bank's 12 were picked by, but it is not a random sample of the bank.
- **Pass 1:** one checker (a separate Claude Sonnet context per four ideas) followed the plan's web check: three descriptions (premise, core rule, genre), general searches, the three closest results opened. Two of the three checkers ran only 4-5 searches per idea and skipped the site-by-site searches; they marked 9 of 12 new.
- **Pass 2 (rule 3, try to make it fail):** the 9 marked new were checked again from scratch by fresh checkers who did not see pass 1's verdicts, with every site name searched (itch.io, Steam, Google Play, App Store, Poki, CrazyGames, Ludum Dare, Global Game Jam, Flashpoint, YouTube), at least two thorough searches per idea and 10-17 searches each. Pass 2 found a same-rule game for 4 of the 9.
- An idea counts as new at the rule level only if neither pass found a game with its core rule. Every file is in `ideas/setup/fantasy/` (pass 1) and `ideas/setup/fantasy/pass2/`; every game found is in the avoid list.

## The 12

| # | Idea | Built by the studio | Pass 1 | Pass 2 | New at rule level | Closest game | Notes |
|---|---|---|---|---|---|---|---|
| 51 | Firework Hop | yes | same premise, different core rule | nothing found | **yes** | [TIMING JUMP - Endless Rise](https://play.google.com/store/apps/details?id=com.hayble.timingjump) | Weakest evidence (pass 2): hopping between expiring platforms is a generic rule; store searches returned titles only. |
| 95 | Runaway Wheel | yes | same premise, different core rule | same premise, different core rule | **yes** | [Very Cool Ferris Wheel Game](https://taylorhooten.itch.io/very-cool-ferris-wheel-game) | Very Cool Ferris Wheel Game already steers a giant wheel through a city; how it steers could not be confirmed. |
| 137 | Avalanche Ball | no | same premise, different core rule | same rule, new premise, and a twist that changes the player's decisions | no | [Snowball Destroyer](https://www.gamepix.com/play/snowball-destroyer) | Snowball Destroyer, Avalanche (itch) and Snowball Evolution: growing snowball that wrecks a settlement. |
| 284 | China Shop | yes | same premise, different core rule | same rule, new premise, and a twist that changes the player's decisions | no | [Pole in a China Shop](https://hammyrrh.itch.io/pole-in-a-china-shop) | Pole in a China Shop and Bull In A China Shop (GMTK 2020) share the rule; invisibility is the only twist. |
| 53 | Rocket Snail | yes | same premise, different core rule | same rule, new premise, no twist that changes decisions | no | [Rocket Snail (Pearacidic)](https://pearacidic.itch.io/rocket-snail) | Same name and premise: rename the studio's built Rocket Snail before it is shown anywhere. |
| 58 | Lightning Run | yes | nothing found | same premise, different core rule | **yes** | [Thunder On (Ludum Dare 34)](https://ludum-dare.foon.uk/games/34/5860) | Thunder On (LD34) steers a falling lightning path left and right, without targets; close. |
| 60 | Rocking Chair Pilot | yes | same premise, different core rule | same premise, different core rule | **yes** | [Flying Chairs](https://apps.apple.com/gm/app/flying-chairs/id6444367663) | Flying Chairs (iOS) is a tap-to-launch flying chair; no rocking-amplitude rule found. |
| 83 | Golden Goose | no | same rule, new premise, and a twist that changes the player's decisions | (not rechecked) | no | [Cargo Drop](https://tarask8.itch.io/cargo-drop) | Cargo Drop: a plane gets heavier with loot and drops items to stay up; Pudgy Bird too. |
| 103 | Frog Spell | yes | nothing found | same rule, new premise, and a twist that changes the player's decisions | no | [Ricochet Kills](https://www.gamepix.com/play/ricochet-kills) | Ricochet shooters (Ricochet Kills, Mr Ricochet); the target-by-attribute crowd was not confirmed in them. |
| 104 | Hedgehog Bowling | yes | same rule, new premise, no twist that changes decisions | (not rechecked) | no | [DogBowling](https://elisenaps.itch.io/dogbowling) | DogBowling: roll a spherical dog at monsters; Bowling Monsters, Bowling Defense. |
| 106 | Sock Monster | no | same rule, new premise, no twist that changes decisions | (not rechecked) | no | [Feed the Fiend](https://bentu578.itch.io/feed-the-fiend) | Feed the Fiend: give a monster the item type it asks for; wrong ones are penalised. |
| 108 | Bone Fetch | no | nothing found | same premise, different core rule | **yes** | [Rest In Pieces](https://eddie31003.itch.io/rest-in-pieces) | Rest In Pieces: a dog gathers its master's scattered body parts; Reapair rebuilds a skeleton; no throw-and-collapse game found. |

## What this does and does not show

- It does not show that impossible premises are more original. The 12 real-life ideas were checked on 13 Dec at the level of the premise ("exists in some form"), not of the rule, so the two results are not measured the same way. At the rule level, a top-scoring invented-world idea is new about as often as a coin lands heads (5 of 12, and the second pass lowered it from 9).
- The first pass would have called 9 of 12 new. A single quick web check is too generous: every web check in the cycle should be as thorough as pass 2 (all sites, several phrasings, the closest three opened), or be run twice.
- 8 of these 12 are already built as studio games (games/). One of them, Rocket Snail, shares its name and premise with an existing itch.io game.
- As the plan says, this changes nothing in the seed deck.
