# toy-hoses defect review (cycle 1)

Defects found: 1

- D9 (words unreadable): the bottom hint bar is an unreadable smear of tiny glyphs in every start, mid and end frame, and the small VOL/SCR labels and the end panel's body lines (YOUR POOL / HER POOL / litres / best) are only a few pixels tall; only the "SHE WINS!" headline reads. Where: start.png all 24 frames, mid.png all 24, end.png frames 1-12 (hint bar) and 13-24 (panel body). Evidence: game.js line 381-382 sets long hint sentences ("A LOOSE NOZZLE WASTES WATER. TAP YOUR POOL") drawn in the small pixel font into a narrow bar. Strips are shown downscaled, so confirm on a phone before calling it certain.

Checked, nothing found: D1 (kids stand or walk with feet matching their move across mid frames 19-24 and end frames 1-12), D2 (grass, pavement and wall joins clean), D3 (no barrier art contradicting play seen), D4 (one pixel size), D5 (no debug lines), D6 (two pools, two hoses, a bar each, goal readable), D8 (figures and the dog sit on the ground, pool rim contact fine), D10 (dog and kid cycles look in step with their movement).

Not verifiable: D7. The restart frames in end.png (13-24) still show the SHE WINS panel after 600 frames; the bot never tapped to restart, so the cost of retry was not seen. game.js line 431 shows one tap after 1.0 s restarts, which is cheap.
