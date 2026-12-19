# Measure vegetation recovery

**Task.** Say how much of the lost greenness has returned after one, two and three years.

## The rule

`regained = 1 − (gap now − gap before the fire) ÷ (gap just after the fire − gap before it)`

0 % means as just after the fire. 100 % means that the burn differs from unburned land only as much as it did before. [Compare a burn with unburned land](compare-with-unburned-land.html) explains the gap.

## Run it

First calculate the change compared with unburned land:

@code 05 py=c02|s, tab r=series|s <- >> rel <-

Then show the share regained for each class and index:

@code 05 py=c04 r=summary

## Result for Mewang 2023, with NBR

| Class | After 1 year | After 2 years | After 3 years |
|---|---|---|---|
| Low | 39 % | 74 % | 68 % |
| Moderate-low | 27 % | 57 % | 53 % |
| Moderate-high | 27 % | 59 % | 55 % |

The *low* class reached 80 % after about 15 months. The two moderate classes have not reached it yet.

## Check

- **Green is not forest.** Grass and shrubs raise NBR long before trees return. Write *spectral recovery*.
- A value can fall again, as it did here in the third year. The weather of each year still plays a part.
- Name the index. NDVI, NBR and NDMI give different percentages for the same land.
- *Moderate-high* covers less than 6 ha here, so its numbers rest on few pixels.
