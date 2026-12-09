# Floor Thirteen — the look (art-direction sheet, 8 Dec 2026)

Mood: an old grand hotel at three in the morning. The lift is the one warm thing in a cold, dark stairwell; its light falls through ironwork (film noir: hard-edged light and bar shadows).

- **Focal light**: the bulb in the cage. Its light reaches the wall only where a ray passes through the cage's open ironwork (`open2` in the light pass): warm stripes and cold bar shadows below, a sunburst through the fan above. Nothing else on screen may be as bright.
- **Value bands**: the lit cage and its light are the only light mass; corridors and the stairwell are mid-dark and cold; the near layer (chains at the right edge) is black with a warm rim near the lamp.
- **Colour**: warm amber (fire, gold) against cold blue (the COLD32 twin of every ramp). Accent: the porter's red; the thing's pale face and eyes.
- **Shape language**: the cage is vertical bars under a half-moon fan, with a brass scissor gate. The thing is too tall and too still.
- **Far layer** (look 2): three tall arched windows at the back of the stairwell, each two floors high. Pale moonlit glass, a city skyline along the sill that sinks a little as you ride up, lit windows here and there, the moon in the top one. Stairs (solid flights with a dark stringer), mullions and the chandelier chain stand in front as black silhouettes. Moonbeams fall down-left from each window as clean pale bands (one or two steps, cold). With the cage in front of a window it is backlit rather than lamplit; that is the intended variety between floors.
- **Variety**: every floor's corridor end is its own (window, arched window, boarded window, oval mirror, portrait, door ajar, tall clock); no slab crosses the stairwell, which is one tall space with landings.
- **Interface**: an indicator panel. Black lacquer, brass rules, round enamel buttons that glow amber when a floor rings, a brass pointer under the cage's floor.
- **Figures**: about 50 px tall in the close-up; eyes on skin, never covered by hair; one accent colour each.
- **Rules for any change**: the near layer never hides a corridor, a sconce (the tell) or the standing cage. Nothing of the world draws over the board.
- **Check**: `tools/dev/look.py` plus the squint panel. Its "focal cell" line favours small point lights (a corridor sconce at the edge); judge the focal point by the blurred panel, where the lit cage must be the one bright mass.

## Motion (look 3, 8 Dec 2026)
- **The bulb hangs on a cord** and swings: a kick on every stop (harder stop, bigger swing), on the gate, a judder while the cage runs; damped over a few seconds. The light comes from where the bulb is, so the bars' shadows sweep across the stairwell as it swings.
- **Weight**: the cage settles on its cables after a stop (a small damped bounce) and shakes dust off its canopy and skirt; the pulley turns with the cable; the counterweight slides the other way.
- **The storm**: now and then lightning (a double flash that dies away; worked out from the clock): the windows burn white, the cold dark steps up, the stairs stand black against the glass; the bolt shows against the dark between the flashes. Rain runs down the tall glass; cloud bands drift past the moon.
- **Life**: moths circle the bulb and every lit corridor lamp (which also draws the eye to the tell); waiting guests shift their weight; the thing's head tilts when the cage comes near; a brass bell over each landing gate shakes when its floor rings.
- **The camera** leads the cage a little in the direction it travels.
- **The scare** (both losses to the thing): the bulb flickers and dies, it stands in the cage with you (red eyes in the dark), the light snaps back on it reaching for you while you shrink back, dark again; the end panel waits until the view has stepped out.
- **Cost**: frame time unchanged (measured in alternating order; medians equal). Keep per-pixel work column-wise where it depends only on the column.

## Look 4 (8 Dec 2026): the close view on the gate
- **Camera**: the close-up is 3.6x (was 2.5x), centred on the gate (world x 168), where the game happens: the corridor end of your floor and two floors either side on the left, the cage filling the right (its far edge out of frame). Figures about 85 px. The corridor lamp sits on the pilaster by the landing, so the tell stays in view. No near layer.
- **Figures close**: faces with whites and pupils, brows, a nose's shadow, a mouth, ears; hands with cuffs; shoes with a highlight; coats with lapels, shirt and tie; the porter's braid, epaulettes and cap badge. Each figure is lit from its light's side (the bulb in the cage, the lamp on the pilaster in a corridor). The thing close up: eyes too big and empty, a smile with teeth.
- **The frame**: a rounded vignette, two clean steps darker at the edges.
- **Danger**: when it stands at your gate the cold dark turns blood-red (a third colour twin, COLR32) and the frame closes in on a heartbeat; it comes nearer the gate in sudden lurches.
- **Cost**: the fan is a lookup table (drawing and its light); the lamp falloff uses squared distance; moonbeams per row; window roofs per column. Draw time about 1.5 ms over look 2 on the test machine.

## Look 5 (8 Dec 2026): one stairwell, a colour for every floor, warm light in a cool night, judged by broad taste
- **Measure**: not Thomas's taste but what research says many people respond to (stop rule test 4 in `docs/good-looking-games-plan.md`): readable on a phone, colour, one clear subject, faces, life, craft.
- **Space**: the landings open onto one stairwell with zig-zag flights; each floor's landing has a moulded door beside the place where the guest waits, and a brass number plate on the wall over that place.
- **Camera**: 3.4x (figures nearly look 4's size), centred at world x 173.5: from the landing door to the cage's far upright, so the whole cage is in frame.
- **The tell as a scene**: a real guest's door swings open on a lit corridor and the guest steps out to the gate (0.7 s); where it rings, the door opens on the dark and it is simply there.
- **Colour**: each floor has its own colour on its door and its panels (claret, green, blue, violet); red carpet on every landing and a red runner on every flight; brass trim.
- **Light**: every colour has four twins: as it is, cold (moonlit dark; drains less than before so colours stay), warm gold (the bulb, a lit door, the chandelier) and red (danger). It never takes the light: pale in the gold and in the red.
- **Phone**: every dark tone is lifted toward night blue, so nothing sinks into black. Play area against look 4: near-black 34% to 7%, median luma 33 to 46, colourfulness 44 to 57 (`look.py`).
- **People**: one step brighter than the wall behind them; shaped torsos and bent arms; their shadows on the plaster swing with the bulb.
- **Kept from look 3 and 4**: the swinging bulb and its bar shadows, halo, moonbeams, storm, moths, bells, the scare, faces close up, the red danger state.

## Look 6 (8 Dec 2026): the lift in a moonlit atrium
- **Why**: look 5 changed light and colour but kept look 4's picture (his "again, be more strict the improvement needs to be bigger"). The busy zig-zag stairs behind the cage were the main noise; research says quiet backgrounds and the strongest colour on what the player acts on.
- **Depth**: the shaft is open. Behind it lies the far side of the atrium in its own layer, drawn 0.62 the size and moving 0.62 as fast as the view rides (parallax), in a light blue haze (its own colour twin, COLH32): galleries with panelled parapets and carpet edges, room doors, tall arched windows two storeys high with the city and the moon, velvet drapes, moonlight slanting down from the windows, rain on the glass. The stairs, cracks and ivy are gone.
- **Light**: the cage's gold reaches the far side only through its ironwork: a sunburst over the cage, the wave pattern under it. Everything else on the far side stays cool and hazy, and keeps its haze away from the cage (no bands).
- **The cage**: art-nouveau brass: interlaced waves over the floor, a lace of festoons under the top rail, twisted iron posts, rosettes at the joints, volutes at the dome, glints that wink; the light through it carries the same pattern (one lookup table for both).
- **People**: heads drawn 1.3 times larger (HS), bottoms where they were; bigger eyes with a catch-light, a little colour in the cheeks. It keeps its larger, paler head and never takes the light.
- **Landings**: silk wallpaper in each floor's colour (rose, green, blue, violet) with a damask, light enough to read in the dark; mahogany door and panels; brass number plates with dark numerals.
- **Life**: dust drifting down through the light; glints; rain on the far windows.
- **Numbers** (look.py) against look 5 on three play scenes: near-black 7–8% to 6–7%, median luma 43–46 to 52–56, colourfulness 51–57 to 54–59. Draw time on a 4x slowed processor: median 68 ms against 72–75 (the ironwork's pixels and the rain's columns worked out once).

## Look 7 (9 Dec 2026): the hotel's front, a closer view, doors people go through
- **Why**: his second "again, be more strict the improvement needs to be bigger". Look 6 kept the layout (landing, gate and cage side by side at the same distance) and look 5's start screen; this round changes the frame itself.
- **Start screen**: the hotel's front at night instead of the cut-away: red brick with stone quoins and a stone band every third floor, arched windows with keystones and sills, a middle bay with a wrought-iron balcony on every floor, lit rooms with curtains (now and then a figure at the glass), a slate mansard with chimneys whose middle dormer burns red (the floor that is not there), HOTEL in bulbs down the corner (the T's foot burnt out), a lit revolving door under a wine canopy, the bar and the lounge lit, two street lamps, the wet pavement, darker neighbours, the moon. On the tap the front splits down the middle and slides apart like a doll's house onto the cut-away, then the zoom.
- **Camera**: 4.6x (was 3.4x), figures about 1.35 times larger; the cage narrower (44 units); the view runs from the landing door to the cage's far side. One floor above and below are fully in view, the second only as a strip at the edge.
- **Doors**: every landing has a mahogany double door with glazed upper panels under a cornice; the floor's number on a brass plate over the lift gate. A lit room: the doors open on a warm corridor in perspective; where it rings they open on the dark.
- **People go through them**: a new guest comes down the lit corridor as the doors open, larger with every step, and steps out onto the landing; one you leave on their floor walks to their door, steps over the threshold, grows smaller down the corridor, and the doors close behind them; one who gives up goes back in the same way. The lobby keeps its walk off.
- **Behind the cage**: the far side is the atrium's end wall with three great arched windows (city, moon, mullions, a fan in the arch); the cage stands against a window, its own fan in front of the window's.
- **Rim light**: an outline turns to the light where a lit doorway is right behind the figure, and gold on the side that faces the bulb.
- **Fixes**: a guest no longer walks on air when you drive off as they step in (they are in) or out (they are on the landing); the case and the basket are held at the hand.
- **Numbers** (look.py) against look 6 on three play scenes: near-black 5–6% to 4–6%, median luma 52–56 to 56–58, colourfulness 54–59 to 61–69; the start screen: near-black 19% to 12%, median luma 37 to 40, colourfulness 39 to 55.
- **Cost**: drawn on the very same frames as look 6 (two copies side by side on one game, alternating), processor slowed 4x: median 49.0 against 50.8 ms, 90th percentile 58.6 against 59.7, 99th 98.7 against 116.5. Rectangles and ellipses write straight into the pixel arrays, and the light pass works out per column and per row what it used to work out per pixel (proven pixel-identical over 3,317 frames before the new drawings went in).
