# Calculate burned area by forest type and terrain

**Task.** Divide the burned area by forest type, land cover, elevation, slope and aspect.

## How the notebook does it

1. Take the burned outline from notebook 01.
2. Put each map on the grid of the images, so that every pixel has one class.
3. Count the burned pixels of each class and turn them into hectares.

The terrain comes with the toolkit. For forest type and land cover you need your own maps. Write their paths in `layers.json`:

```json
{"forest_type": {"file": "C:/gis/forest.shp", "field": "TYPE"}}
```

A map you do not have is skipped, and only its own table is missing.

## Make the tables

@code 04 py=c02 r=fire
@code 04 py=c03 r=layers

In R, the terrain has its own step. In Python it is part of the code above.

@code 04 py=c03|for k >> display(t) r=terrain

## Result for Mewang 2023

| Slope | Burned (ha) | Share |
|---|---|---|
| 0 to 5° | 0.2 | 0.1 % |
| 5 to 15° | 6.8 | 4.5 % |
| 15 to 30° | 96.2 | 62.9 % |
| 30 to 45° | 49.3 | 32.2 % |
| over 45° | 0.4 | 0.3 % |

By forest type, 108.8 ha are *non forest* and 44.0 ha are *blue pine*.

## Check

- The parts must add up to the area of the outline. If they do not, the map has gaps or overlaps.
- Compare with the last column, `class_in_box_ha`. A class can burn much only because there is much of it.
- Always name the map and its year. For Mewang, the forest type map calls 71 % of the outline *non forest*, while the land cover map calls 39 % of it *forest*.
