# Part 4 measures run on the builds Thomas approved

Setup rule (14 Dec 2026): a judge's measure may fail a toy only if it would not also fail any build with a known "pass"
(Fist Fight v8, The Night Train toy 2, Tanglefoot toy 3). Each measure a judge confirmed was run, with the judge's own
threshold, on the stored rounds in `results/*.json.gz` (the same runs the judges used). A cell marked **fails** means the
approved build would have been failed by that measure.

| Measure, threshold (judge's build) | Fist Fight v8 | Night Train toy 2 | Tanglefoot toy 3 | Can fail a toy? |
| --- | --- | --- | --- | --- |
| Noisy bot wins >= 95% of rounds (Hearsay A) | 0% | 96.5% **fails** | 99.5% **fails** | no, a note |
| Strong bot's score CV < 0.05 (Hearsay B) | 0.002 **fails** | 0.075 | 0.000 **fails** | no, a note |
| Strong and noisy means < 2% apart, and the noisy bot finishes >= 95% of rounds (Hearsay C) | 61% apart | 1.98% apart, wins 96.5% **fails** | 26.6% apart | no, a note (see below) |
| Noisy bot loses < 5% of rounds (Floor Thirteen 2, Tanglefoot A) | 100% | 3.5% **fails** | 0.5% **fails** | no, a note |
| Distinct strong move-kind sequences < half of 200 (Floor Thirteen 3) | 200 of 200 | 27 of 200 **fails** | 1 of 200 **fails** | no, a note |
| A step where more than half of the noisy bot's arrivals fail, steps with 30+ arrivals (Fist Fight M3) | 0.522 **fails** | 0.035 | 0.005 | no, a note |
| Strong move sequence identical to the most common in > 50% of rounds (Tanglefoot B) | 0.5% | 1.5% | 100% **fails** | no, a note |

Every confirmed measure would also have failed an approved build, so under the rule Part 4 passes all five builds and fails
nothing. The measures that would have failed Hearsay or Floor Thirteen ("a fallible player nearly never loses", "mistakes cost
almost nothing", "rounds look alike") fail the approved toys just as well. This is the stage mismatch in `../../calibration.md`
§5, not a fault of the judges.

**Hearsay C is close and depends on a reading.** The judge wrote "noisy reaches the last step (reached = 7)". In Hearsay the last
step is the won week, so on another build it was read as "wins". Read instead as "reaches the build's highest step", the approved
Night Train toy would pass (its runs end at different steps, so the noisy bot never reaches step 10) and the measure would stand
and fail Hearsay. The cost of a mistake there is 1.98%, against a threshold of 2%. Hearsay fails Part 1 either way.

Kinds of move for Floor Thirteen 3 are the label before its ':' (pickup, inspect, deliver ...), the same on every build.

Computed with (rounds of one build, as the runner wrote them):

```python
import gzip, json
d = json.load(gzip.open('ideas/setup/gameplay-check/results/nighttrain-toy2.json.gz'))
noisy = [r for r in d['results'] if r['bot'] == 'noisy']   # each round: score, won, survived, reached, failedAt, moves, extra
```

The stored rounds keep every move of the strong, greedy and safe bots, and the first 12 moves of the others.
