# Part 3 (defects): the rows a toy is reviewed against

Taken from the project's `ESCAPED_DEFECT_CHECKLIST.md` (most of its rows are about the earlier project's level foundry and
generated sprite sheets, and do not apply to a phone toy) and from the plan's examples. Motion is judged from runs of
consecutive frames, never from one still.

| # | Row | How it is checked here |
| --- | --- | --- |
| D1 | Objects slide over the ground | consecutive frames: do feet or objects move without the ground or a walk matching? |
| D2 | Seams or separator lines between surfaces | the joins between ground, walls and background in every sheet |
| D3 | Art that suggests a path the collision blocks, or a visible barrier with no collision | what the frames show of movement against walls, seats, houses, edges |
| D4 | Mixed pixel sizes | pixels of different sizes in one frame |
| D5 | Placeholder or debug art (code-drawn lines over the art, test labels) | every sheet |
| D6 | Unclear goal | can the goal be read from the frames? |
| D7 | Expensive retry | the end sheet and the restart: does trying again cost more than a tap and a moment? |
| D8 | Floating objects or shadows off the feet | contact with the ground in consecutive frames |
| D9 | Words over words, unreadable text | every sheet |
| D10 | A walk or animation cycling far too fast or too slow for the speed it moves at | consecutive frames |
