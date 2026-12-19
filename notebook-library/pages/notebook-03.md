# Validation and uncertainty

## Background

### Agreement is not accuracy

Two maps made from the same two images can agree perfectly and both be wrong. **Accuracy** needs a *reference* that had no part in making the map: plots on the ground, or much sharper images.

## Description

Ask how far a burn map can be trusted, and what you must do to find out.

You will learn to:

- tell **agreement** from **accuracy**
- compare two maps with a confusion matrix, F1 and overlap
- find the places where the maps disagree
- plan a field check with the Composite Burn Index (CBI)

The notebook contains the following steps:

1. [Compare the area of ten maps](#compare-the-area-of-ten-maps)
2. [Compare two maps](#compare-two-maps)
3. [Compare with other perimeters](#compare-with-other-perimeters)
4. [Map the uncertainty](#map-the-uncertainty)
5. [Check the map in the field](#check-the-map-in-the-field)
6. [Save the results](#save-the-results)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

Finish Notebooks [01](notebook-01.html) and [02](notebook-02.html) for the same fire.

> The status of the Mewang map is **not validated**. No field points exist yet.

### Load packages and data

@steps
@cell 03 py=c01,c02 r=setup,maps
@qgis
Add these layers. Finished copies of the first three are in `qgis/results`.

| File | Name in QGIS |
|---|---|
| `dnbr.tif` | `dnbr` |
| `rbr.tif` | `rbr` |
| `outline.gpkg` | `outline` |
| `fires/MEWANG_2023/outputs/maps/MEWANG_2023_ml_burned_rf.tif` | `rf_map` |
@end

## Compare the area of ten maps

@steps
@cell 03 py=c03 r=areas
@qgis
Make two burned-or-not maps in the **Raster Calculator**. Save them as `dnbr_map.tif` and `rbr_map.tif`:

```qgis
{{lessons.expressions.dnbr_map}}
```

```qgis
{{lessons.expressions.rbr_map}}
```

Run **Raster layer unique values report** on each. The areas are for the whole box, so they are much larger than the outline. Python and R keep only the patches near the fire.
@end

Ten maps of the same fire range from about 75 to 223 ha. The reported {{mewang.reported_ha}} ha lies just outside that range. The spread comes from our **choices**. It is not a confidence interval.

## Compare two maps

Lay one map over the other and count the pixels. This table compares the provisional outline with the Random Forest map of Python:

| | Forest map: burned | Forest map: unburned |
|---|---|---|
| **Outline: burned** | {{lessons.compare.both:1}} ha | {{lessons.compare.outline_only:1}} ha |
| **Outline: unburned** | {{lessons.compare.rf_only:1}} ha | {{lessons.compare.neither:1}} ha |

Two scores come from these numbers:

<p class="eq">Overlap (IoU) = both ÷ (both + only one)<br>= 129.6 ÷ (129.6 + 23.3 + 45.9) = 0.65</p>

<p class="eq">F1 = 2 × both ÷ (2 × both + only one)<br>= 259.2 ÷ (259.2 + 23.3 + 45.9) = 0.79</p>

Do not use *overall agreement* for a fire. Almost all land is unburned in both maps, so it is close to 1 for nearly any map.

@steps
@cell 03 py=c04 r=agreement
@qgis
1. Run **Rasterize (vector to raster)** on `outline`: burn value 1, size units **Georeferenced units**, width and height 10, extent from `dnbr`. Under the advanced settings, pre-initialise the image with 0. Save it as `outline_map.tif`.
2. In the **Raster Calculator**, join the two maps in one code:

```qgis
{{lessons.expressions.compare}}
```

3. Run **Raster layer unique values report** on the result. 11 means burned in both, 10 only in the outline, 1 only in the forest map, and 0 in neither.
4. Put the areas into the two equations above.

@figure q03_compare
@end

@quiz nb03_scores

## Compare with other perimeters

A second outline of this fire exists, of 121.9 ha. It was made from Sentinel-2 as well, so it is **not independent**. It can only show agreement.

@steps
@cell 03 py=c05 r=perimeters
@qgis
If your office has a perimeter, add it as a vector layer, rasterize it as in the [last step](#compare-two-maps) and compare it with your map. Ask first how it was made: by walking with a GPS, or from an image?
@end

## Map the uncertainty

@steps
@cell 03 py=c06 r=uncertainty
@qgis
Add the three maps. Every pixel gets the number of maps that call it burned:

```qgis
{{lessons.expressions.votes}}
```

Run **Buffer** on `hotspots` with 1000 m and **Dissolve result**. Clip the votes with it and measure the classes:

| Maps that say burned | Area (ha) |
|---|---|
| all three | {{lessons.votes_zone.3:1}} |
| two | {{lessons.votes_zone.2:1}} |
| one | {{lessons.votes_zone.1:1}} |

Python and R do the same with ten maps.
@end

Most methods agree on the centre of the burn. They disagree on the edges and the separate patches. Send your field team there first.

## Check the map in the field

**What to measure.** The Composite Burn Index, or CBI, describes a plot of about 30 m across. The observer gives each layer a score from 0, unchanged, to 3, strongly burned:

1. litter, wood and soil
2. herbs, low shrubs and small trees
3. tall shrubs and young trees
4. trees below the top of the canopy
5. the tallest trees

The mean is the CBI of the plot. With enough plots you can see which dNBR belongs to which CBI in **Bhutan’s** forests, and set your own class limits.

**Where to measure.** Draw the points at random inside groups, such as burned, unburned and *maps disagree*. If you choose easy places beside the road, the result describes only the roadside.

**How to measure.** The observer must not know what the map says.

@steps
@cell 03 py=c07 r=accuracy
@qgis
1. Run notebook 03 in Python or R first: it makes `outputs/gis/MEWANG_2023_validation_points_CREW.gpkg`. Add this file. It does not tell the observer what the map says.
2. Switch on editing (the pencil) and fill in `label`, `confidence`, `observer` and `date` for each point you visit.
3. For a new fire, run **Random points in polygons** on your outline, and again on the land around it.

> These points are planned places and not results. Do not publish them.
@end

The notebook prints an accuracy only when checked points exist. Today it prints that the accuracy is **unknown**, which is the honest answer.

## Save the results

@steps
@cell 03 py=c08 r=save
@qgis
Write this on every map you export: *provisional, not checked in the field*.
@end

## Try it yourself

Two maps have 40 ha in common. Map A has 10 ha more and map B has 30 ha more. Calculate the overlap and F1.

*Answer: overlap = 40 ÷ 80 = 0.50, and F1 = 80 ÷ 120 = 0.67.*

## Common mistakes

| What you read | What is wrong |
|---|---|
| “The map is 98 % accurate” | overall agreement, mostly from unburned land |
| “F1 of 1.00 for dNBR” | the outline was made from that same map |
| “The area is 153 ha ± 5 ha” | nobody has measured an error for this fire |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- The comparison outline was derived from satellite images too.
- A range of areas from different settings is not a confidence interval.
- One fire says nothing about other fires in Bhutan.

### References

Olofsson, P. and others (2014), *Remote Sensing of Environment* 148, 42–57. Key, C. H. and Benson, N. C. (2006), *Landscape Assessment*, USDA Forest Service. The archived workshop has a page on [CBI](../cbi.html). More in [Accuracy assessment](method-accuracy-uncertainty.html).

**Next.** [Notebook 04](notebook-04.html) asks what stood on the burned land.
