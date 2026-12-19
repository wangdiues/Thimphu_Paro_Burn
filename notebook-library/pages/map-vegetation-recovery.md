# Map vegetation recovery

**Task.** Find the places where the vegetation has not come back.

## How the notebook does it

1. Calculate the share regained for every burned pixel, as in [Measure vegetation recovery](measure-vegetation-recovery.html).
2. Draw one map for each year after the fire.
3. Mark the places that have regained less than half.

@code 05 py=c05 r=maps

@figure nb_05_py_04

For Mewang, 130.7 ha could be mapped. After three years, 27.8 ha have regained less than half.

## Compare forest type, slope and aspect

@code 05 py=c06 r=site

| Three years after the fire | Area (ha) | Regained, middle value |
|---|---|---|
| Blue pine | 21.4 | 68 % |
| Non forest | 109.3 | 85 % |
| Slope 15 to 30° | 78.4 | 75 % |
| Slope 30 to 45° | 46.1 | 100 % |

## Check

- Visit the slow places first. They may be slow forest, or they may not be fire at all.
- The table describes and does not explain. Forest type, slope and severity go together, so you cannot say which of them is the cause.
- Values over 100 % are possible. The land is then greener, compared with the unburned land, than before the fire.
