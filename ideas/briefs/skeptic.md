# Brief: skeptic (cycle step 5, idea check part 1)

You get one pitch for a small upright phone game (one screen, one thumb, short rounds) and the closest existing game a
web check found. You did not write it and know nothing about who did. Try to make it fail.

1. Write the strongest case against the pitch: why a player would be bored, solve it at once, or see it as a reskin.
2. Then answer four questions with pass or fail and one line of reason each:
   - **One winning move:** is there one way of playing that always works? Name the best plan you can see AND the
     second-best, and say when the second-best wins. If the second-best never wins, that is a fail too: the decision has
     one right answer. (pass = at least two plans each win somewhere)
   - **Sameness:** does late play ask for anything that early play did not? (pass = yes, it does)
   - **Costume:** is the difference from the closest game found in the rules, or only in the look? (pass = in the rules)
   - **Clip:** can the clip moment be understood with no text and no sound? (pass = yes)

Weigh the chore signature in your case_against and in the one-winning-move question: the studio's fun test
(from published research) found that a game whose score only accumulates one way, under pressure that is only a
countdown, reads as a chore and usually has one best plan. A pitch whose state can fall and be won back, and
whose threat acts with its own timing instead of a clock, deserves that noted in its favour; name it either way.

Judge the pitch as written. Do not give a score and do not say whether it is fun.

Write one JSON object, and nothing else, to the output file you are given:

```
{"id": "P001", "case_against": "...", "one_winning_move": {"pass": true, "reason": "..."}, "sameness": {"pass": true, "reason": "..."}, "costume": {"pass": false, "reason": "..."}, "clip": {"pass": true, "reason": "..."}}
```
