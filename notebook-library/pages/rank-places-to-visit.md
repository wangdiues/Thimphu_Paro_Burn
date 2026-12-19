# Rank places for a field visit

**Task.** Decide where a field team should go first.

## How the notebook does it

Each burned pixel gets a score from 0 to 1 for five criteria. The result is their mean, and every criterion has the same weight.

| Criterion | 0 | 1 |
|---|---|---|
| Severity | dNBR 0.10 | dNBR 0.66 |
| Slope | 10° | 40° |
| Distance to a stream | 200 m or more | at the stream |
| Forest | not mapped as forest | mapped as forest |
| Protected land | outside | inside a protected area or corridor |

The pixels are then divided into three equal parts: low, middle and high priority.

## Run it

@code 04 py=c06 r=restoration

@figure nb_04_py_01

## Does the weight matter?

The last column of the table doubles one weight at a time. It shows how much of the top third stays the same. For Mewang this is 79 % for slope and 86 % for severity, and 98 % or more for the others. So the choice of these two weights moves some places in or out of the list.

To use other weights, change `restoration_weights` in `config.json`.

## Check

- The score orders visits. It does **not** predict erosion, landslides or regrowth.
- Compare the list with what local staff know about access, grazing and water sources.
