# toy-depot: defect review (from start.png, mid.png, end.png only)

Frames in the strips are 240x426 (two thirds of 360x640, if that is the game's size). Faults in small text may come partly from that shrinking; marked where so.

| Row | Verdict |
| --- | --- |
| D1 Sliding | DEFECT (start, all four rows): the trams on the side tracks tilt 10-20 degrees and keep travelling straight up or down their line, so they crab sideways to their own heading; they also sit angled across the rails. The blue and teal trams in the square drift in much the same loose way (weaker case). |
| D2 Seams | DEFECT, minor (all three): a hard-edged oval shading boundary cuts across ground, sleepers and rails at the sides and bottom and reads as a seam; sleeper runs stop abruptly partway while the rail lines carry on. |
| D3 Path / collision mismatch | DEFECT (end, all frames from row 1): the orange tram at the right, about (200,200) in a frame, rests on top of a street lamp post. Rails are drawn as paths, but trams stand and travel well off them (start: the two trams in the square; mid and end: trams lying across the square), so the rails suggest a constraint that is not there. |
| D4 Mixed pixel sizes | CLEAR for the world (sprites, rotated trams and light rings share one grid). Note: text comes in three sizes (HUD, banner, end title). |
| D5 Placeholder / debug art | DEFECT: thin dotted white circles drawn over the scene (mid rows 3-4, around the small person at bottom right; end rows 1-2, around the top-right tram); a long cyan dotted line with no art down the right track (end, all frames) and a yellow one down the left for a single frame (end row 2, frame 3); some tan trams carry a flat lilac rectangle that looks like an unfinished block (mid left edge; end centre). |
| D6 Unclear goal | DEFECT: the goal itself reads ("LEAD THE TRAMS INTO THE DEPOT", DEPOT label, HOME x/5), but end row 1 shows the banner "HOME! 4/5" while the HUD says HOME 3/5 and SCORE 300, and the end panel then says 3 trams home. The player is told two different counts. The six squares top right and their label cannot be understood from the frames (label unreadable, possibly shrinking). |
| D7 Expensive retry | CLEAR: the end panel offers TAP TO RETRY (it blinks), one tap, shown by 1.5 s. The restart not happening is the harness. |
| D8 Floating / shadows off | DEFECT, minor (start and mid, clearest on the upright blue tram): the tram shadows are wide ovals that do not turn with the body, sticking out to the sides of upright trams and looking detached. |
| D9 Words over words / unreadable | DEFECT: (a) start, all 24 frames: the first (white) line of the hint box cannot be read at all; (b) end row 1 frame 6 (and row 2 frame 1): an orange square is drawn over the "/" of "HOME! 4/5"; (c) all strips: the label under the six squares and the small HUD and end-panel lines are broken ("HOME" reads "HOIE"). (a) and (c) may be the strip's shrinking: check at native size. Also, start: the hint box covers the top tram. |
| D10 Animation speed | CLEAR: no walk or cycle seen running too fast or slow (the person is only a few pixels, so this is weakly tested). |

Defects found: D1 (trams crab and tilt off the rails), D2 (minor: oval shading edge, broken sleeper runs), D3 (tram on a lamp post; rails do not constrain trams), D5 (dotted circles and dotted lines, flat lilac blocks), D6 (banner 4/5 against HUD 3/5), D8 (minor: shadows do not follow the trams), D9 (unreadable hint line and small text, to confirm at native size; square over banner text).

---
# Ruling after verification (loop runner, 22 Dec)
- D1 OVERTURNED: the tilt is the designed inertia - the body turns toward the travel heading at a limited rate (game.js:168), and rail-captured trams snap exactly along the rail (game.js:199). A tram is its own animation; nothing slides without motion.
- D2 OVERTURNED: the hard-edged oval is the clean-stepped night vignette of the house style (no dithering, clean light steps); not a tile seam.
- D3 OVERTURNED in substance: rails are a hazard that captures strays, not a constraint - trams roam by design; the fountain and buildings do collide (push(), game.js:67). Residue on the fix list: the 5 px lamp posts have no collision, so a tram can rest over one.
- D5 OVERTURNED for the dotted circles and lines: whistle earshot ring, turntable ring and rail telegraph are meaning-bearing UI. The lilac rectangle is a roof marker; fix list to make it read as a roof.
- D6 OVERTURNED: the banner is an event snapshot ('HOME! penned+1') and the HUD is live (recomputed each frame); between them a penned tram broke out - the designed setback made visible. Fix list: fade the banner when the count it names changes.
- D8 DOES NOT FAIL by its own row text ("contact with the ground in consecutive frames"): every shadow keeps contact under its hull. The real fault is orientation - HD.shadow is axis-aligned and never rotates with the body (game.js:375), so a vertical tram carries a wide sideways oval. Shape fault, fix list.
- D9 fix-list as defined; the 'unreadable at all' hint line reads fine at native size (part 2's v53 quoted it).

Part 3 verdict: PASS. Fix list: rotate tram shadows with the body; lamp-post collision or draw lamps over trams; fade a stale HOME! banner; roof marker legibility; check hint contrast at native size.
