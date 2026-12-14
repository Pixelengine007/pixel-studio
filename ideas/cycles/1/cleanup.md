# Cycle 1: clean-up (step 3)

120 pitches from 15 writers (one fresh context per card, Claude Opus). **115 left**, 5 dropped:

| Pitch | Name | Dropped by | Reason |
| --- | --- | --- | --- |
| c1-03-p3 | Mirror Check | near-duplicate | 0.711 against r83 Snow Plough |
| c1-03-p8 | Frost Crumbs | rules D, E, L | L: Dusk rush is more birds at once and the hawk is present from the start, so nothing new is named. |
| c1-04-p7 | Heatwave Dough | rules D, E, L | L: Cubes turning to slush is the same bucket weakening, not a new thing met late. |
| c1-05-p6 | Lock Flight | rules D, E, L | L: The reservoir existed from the start; it merely runs low, which is a depleted state and not something new met late. |
| c1-11-p3 | Hot Hay | rules D, E, L | E: A second trailer of mostly damp bales is a higher proportion of the existing thing, no new element or rule. |

- **Form:** all 120 keep the word limits (the writers were given the clean-up's form rules with the plan's prompt).
- **Near-duplicates** (all-MiniLM-L6-v2, cut 0.70, against 2,642 avoid-list items and the pitches of this cycle kept before): one dropped. The closest pair kept is Teabag Lantern / Teapot Balloon (0.697). Lost Property has the same name as an existing bank idea (r410) and a different idea (0.457): kept, rename before it is shown.
- **The cut-off, re-read on real pitches** (the 20 pitch-to-avoid pairs nearest 0.70, read by hand): none of the 20 is the same idea. The two above 0.68 share a premise with a different rule (Mirror Check / Snow Plough 0.711, dropped by the rule; Jingle Van / Ice Cream Van 0.684); Teabag Lantern / Teapot Balloon (0.697) shares the hold-to-heat, release-to-sink rule but its fuel is its own balloon. No same-idea pair fell below the cut, so it stays at 0.70. Three-field pitches against one-line avoid items score lower than one-liners against each other: the highest of 120 was 0.711.
- **Rules D, E and L** were judged by 8 fresh contexts (Claude Sonnet, 15 pitches each, blind ids, no cards): 4 fail, 3 of them on late vs early.

Every verdict is in `../../judgments.csv`; the judges' own words in `judges/cleanup/out-*.jsonl`.
