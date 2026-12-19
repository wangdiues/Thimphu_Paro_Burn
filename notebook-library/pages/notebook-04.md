# Post-fire impact assessment

## Background

### Lay one map over another

This notebook puts the outline on top of other maps and counts what lies inside. This is called an **overlay**.

A road inside the outline is **exposed**. It may be untouched. Only a visit can show damage.

## Description

Find out what stood on the burned land: which forest, on which slopes, and which roads are near.

You will learn to:

- divide a burned area by forest type, land cover, elevation and slope
- read a biomass estimate together with its uncertainty
- tell **exposure** from **damage**
- order places for a field visit

The notebook contains the following steps:

1. [Calculate area by forest, land cover and terrain](#calculate-area-by-forest-land-cover-and-terrain)
2. [Estimate biomass and carbon](#estimate-biomass-and-carbon)
3. [Find roads and farmland](#find-roads-and-farmland)
4. [Rank places for a field visit](#rank-places-for-a-field-visit)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

- Finish [Notebook 01](notebook-01.html) for the same fire.
- The terrain comes with the toolkit. The maps of forest, land cover and roads are **not** included. List your own in `layers.json`. A missing layer only skips its own table.

> The output below uses the **provisional** outline of Mewang. The building layer was switched off, so that no homes appear on a public website. The notebook then reports it as *not available*.

### Load packages and data

@steps
@cell 04 py=c01,c02 r=setup,fire
@qgis
1. Add `qgis/results/outline.gpkg` and name it `outline`.
2. Add `fires/MEWANG_2023/raw/MEWANG_2023_terrain.tif` and name it `terrain`. Band 1 is elevation in metres. Bands 2 and 3 are slope and aspect in degrees.
3. Run **Dissolve** on `outline`, so that its {{qgis.patches}} patches become one. Name the result `burn`.
@end

## Calculate area by forest, land cover and terrain

@steps
@cell 04 py=c03 r=layers,terrain
@qgis
**Average elevation and slope.** Run **Zonal statistics** with `burn` as input and `terrain` as raster: band 1 for elevation, then band 2 for slope.

@figure l_zonal

| | Result |
|---|---|
| Lowest, mean and highest point | 2,196, 2,546 and 2,885 m |
| Mean slope | 26° |

**Area by elevation.**

1. Run **Reclassify by table** on `terrain`, band 1, with the rows `2000, 2200, 20`, `2200, 2400, 22`, `2400, 2600, 24`, `2600, 2800, 26` and `2800, 3000, 28`. Set the boundaries to `min <= value < max`.
2. Clip the result with `outline`, as in [Notebook 01](notebook-01.html#classify-burn-severity).
3. Run **Raster layer unique values report**.

| Elevation | Area (ha) |
|---|---|
| 2,200 to 2,400 m | {{lessons.elevation.22:1}} |
| 2,400 to 2,600 m | {{lessons.elevation.24:1}} |
| 2,600 to 2,800 m | {{lessons.elevation.26:1}} |
| 2,800 to 3,000 m | {{lessons.elevation.28:1}} |

@figure q04_elevation

Do the same with band 2 for slope: {{lessons.slope.2:1}} ha are at 5 to 15°, {{lessons.slope.3:1}} ha at 15 to 30° and {{lessons.slope.4:1}} ha at 30 to 45°.

**Forest type**, if you have a forest map:

1. Run **Reproject layer** on it, to EPSG:32645.
2. Run **Intersection** with `burn` as input and the forest map as overlay.
3. Open the **Field Calculator** and make a decimal field `ha` with `area(@geometry) / 10000`.
4. Run **Statistics by categories** with the field `ha` and the forest type as category.

With the forest type map of DoFPS this gives 109.2 ha of *non forest* and 43.7 ha of *blue pine*.
@end

QGIS and the notebooks agree on elevation and slope within 0.1 ha. For forest type they differ by about 0.4 ha: QGIS cuts exact polygons, and the notebooks count pixels.

**Two maps, two answers.** The forest type map calls 71 % of the outline *non forest*. The land cover map calls 39 % of it *forest* and 52 % *shrubs*. They were made at different times with different definitions. Always name the map.

@quiz nb04_exposure

## Estimate biomass and carbon

@steps
@cell 04 py=c04 r=biomass
@qgis
If you have a biomass raster in Mg per hectare, run **Zonal statistics** on `burn` and choose **Mean**. Multiply the mean by the area in hectares.

The raster used in the notebooks has pixels of 100 m, or 1 ha. Only about 150 of them fit into the burn, so the edge matters. The notebooks also calculate the uncertainty of the sum, which QGIS does not do for you.
@end

Some 7,400 Mg of above-ground biomass stood inside the outline in the year before the fire. The cautious uncertainty is about 4,000 Mg, more than half of the value. This is what **stood** there and not what burned. The loss and the emissions are not calculated, because no tested loss fractions exist for these forests.

## Find roads and farmland

@steps
@cell 04 py=c05 r=exposure
@qgis
1. Add your road layer, reproject it to EPSG:32645, and run **Clip** with `burn` as overlay.
2. Run **Add geometry attributes** on the result. The new field `length` is in metres.
3. Choose **View → Statistical Summary**, the new layer and the field `length`. With the national road layer the sum is {{lessons.roads_km:2}} km.
4. For roads *near* the fire, run **Buffer** on `burn` with 100 m, and clip the roads with that.
@end

## Rank places for a field visit

The notebook gives each place a score from five simple criteria: severity, slope, distance to a stream, forest and protected land. Every criterion has the same weight.

@steps
@cell 04 py=c06 r=restoration
@qgis
Add `fires/MEWANG_2023/outputs/maps/MEWANG_2023_restoration_priority.tif` and look for the highest class. Put it over `post` and plan a route.
@end

The score orders visits. It does **not** predict erosion or landslides.

## Read the result

- About 53 % of the outline lies between 2,400 and 2,600 m.
- 64 % faces west, and 22 % faces south.
- About a third is steeper than 30°. Look there for loose soil before the monsoon.

## Try it yourself

How much of the *moderate-high* and *high* classes is steeper than 30°? In QGIS, multiply your severity map by 10, add the slope class, and run the report on the result.

## Common mistakes

| What you see | Likely cause |
|---|---|
| The area is a tiny number such as 0.00014 | the layer is in degrees; reproject it to EPSG:32645 |
| The intersection is empty | the layers do not overlap, or one has the wrong coordinate system |
| The parts add up to more than the whole | the forest map has overlapping polygons |
| “The fire destroyed 0.5 km of road” | exposure was read as damage |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- All results inherit the errors of the outline and of each map.
- The road layer has no survey date, so new roads may be missing.
- The terrain model has pixels of 30 m and misses narrow gullies.

### References

Copernicus DEM GLO-30. IPCC (2006), *Guidelines for National Greenhouse Gas Inventories*. More in [Digital elevation model](digital-elevation-model.html) and [References](references.html).

**Next.** [Notebook 05](notebook-05.html) follows the burn for three years.
