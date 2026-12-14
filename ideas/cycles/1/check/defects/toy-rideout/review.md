# Defect review: toy-rideout

Defects found: 1

- D9 (unreadable text), end panel, end.png rows 3-4 (the whole end-screen run, every frame): the stat labels are drawn at 1x in the small pixel font with glyph pixels missing. The warm-coloured rows (RIDERS HOME, CRASHES, BLOCKS; colours #fff / #ff9a8a / #ffd23a) are mostly dark smears, and the cyan rows read wrong ("TIME BONUS" looks like "TIPE ECHLS"). The same small text shows in the HUD ("RIDERS 21" reads as "PIEEPS 21", start.png and mid.png) and in the bottom hint line (SWIPE: TURN / TAP A ROAD: BLOCK / HOLD: SLOW), which is garbled in start.png rows 1-4. This is the text path at drawOverlay and drawHud in game.js (`HD.btext(..., 5, ...)` with no size).

Checked, not defects:
- D1/D8/D10: the convoy stays screen-centred while the map scrolls steadily (start.png, 24 frames); the roundabout frames (end.png rows 1-2) show the convoy and cars moving together with their rings. Frames 4 apart are too coarse to prove walk-cycle rate, nothing odd seen.
- D2/D4: roads, kerbs, blocks and grass join cleanly; one pixel size throughout.
- D3: buses, cars and the convoy stay on roads.
- D5: nothing debug-like.
- D6: the goal reads from the bottom line (REACH THE PARK WITH 10 RIDERS), the red PARK pointer and the minimap.
- D7: the end screen shows TAP TO RIDE AGAIN after 1 s; restart is one tap (game.js line 398). The panel still showing in the last 11 strip frames is the harness's fixed mode, which does not restart by tap.
