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
