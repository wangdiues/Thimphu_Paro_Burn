# Calculate burned area in hectares

**Task.** Count pixels and turn them into hectares.

## The rule

`area in hectares = number of pixels × pixel width × pixel width / 10,000`, with the width in metres.

| Pixel | Area of one pixel |
|---|---|
| 10 m | 0.01 ha |
| 20 m | 0.04 ha |
| 30 m | 0.09 ha |

## Area of each severity class

@code 01 py=c10|area = >> display(sev_table r=severity|area <- >> sev_table

[Lesson 6](making-a-burn-severity-map.html#step-8-measure-the-area) shows the same calculation in plain code.

**Mewang 2023, inside the outline**

@severity mewang

## Check

- Measure **inside the outline** of the fire. The whole picture always contains change that is not fire.
- The map projection must use metres. In degrees, pixels do not have one size.
- The area is measured on the map, as seen from above. The surface of a steep slope is larger.
- State how much ground near the fire was masked. It is missing from the area.
