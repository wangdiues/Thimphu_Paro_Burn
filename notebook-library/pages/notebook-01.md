# Forest fire burn severity

## Background

### What burns in a forest fire

| Fire | What burns | What a satellite sees |
|---|---|---|
| Ground fire | roots and organic soil, below the surface | very little |
| Surface fire | litter, grass and shrubs | a change where the canopy is open; little under dense crowns |
| Crown fire | the crowns of the trees | a strong change |

Most forest fires around Thimphu and Paro are surface fires. They often leave the pine crowns green, so a real burn can look weak from above.

### Intensity and severity

**Fire intensity** is the energy a fire releases while it burns. **Fire severity** is the change it leaves in plants and soil. **Burn severity** often also includes the first response afterwards, such as trees that die later.

@figure concept_intensity

This lesson measures **spectral change**: how much the reflected light changed. Only field plots can turn that into true severity. Until then, the class names are provisional.

### What fire does to light

Healthy leaves reflect much near-infrared light (NIR) and little shortwave infrared (SWIR2). Fire removes leaves and water and leaves char. NIR falls and SWIR2 rises.

@figure concept_reflectance

| Sentinel-2 band | Light | After a fire |
|---|---|---|
| B4 | red | often a little higher |
| B8 | near-infrared (NIR) | falls |
| B12 | shortwave infrared (SWIR2) | rises |

@quiz nb01_bands

## Description

Measure how strongly one forest fire changed the land, from two satellite images. Work in Python, in R or in QGIS: the images, the rules and the results are the same.

You will learn to:

- tell fire intensity, fire severity and burn severity apart
- explain why a satellite can see a burn that the eye can miss
- calculate NDVI, NBR, dNBR, RdNBR and RBR
- draw a provisional outline, map severity classes and measure their area
- say what the map cannot prove

The notebook contains the following steps:

1. [Load the images and compare them](#load-the-images-and-compare-them)
2. [Calculate NDVI](#calculate-ndvi)
3. [Calculate NBR](#calculate-nbr)
4. [Why one image is not enough](#why-one-image-is-not-enough)
5. [Calculate dNBR](#calculate-dnbr)
6. [Choose a threshold](#choose-a-threshold)
7. [Draw the burned area](#draw-the-burned-area)
8. [Classify burn severity](#classify-burn-severity)
9. [Calculate RdNBR and RBR](#calculate-rdnbr-and-rbr)
10. [Export the results](#export-the-results)
11. [Test other settings](#test-other-settings)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

### Study area

| | |
|---|---|
| Fire | Mewang gewog, Thimphu, 12 February 2023 |
| Before | Sentinel-2, 3 February 2023 |
| During | no Sentinel-2 image was taken while it burned |
| After | Sentinel-2, 13 February 2023 |
| Pixel | 10 m, so one pixel is 0.01 ha |
| Status | **provisional**: nobody has checked the map on the ground |

The images come prepared with the toolkit: cut to a box of 8 km, on one grid, with cloud, shadow and water removed. [Notebook 00](notebook-00.html) shows how to prepare another fire.

## Load the images and compare them

Move the line across the picture. Then change the bands and look again.

@compare

Now open the same images yourself.

@steps
@cell 01 py=c01,c02,c03,c04,c05 r=setup,scenes,reference,before-after,during
@qgis
You need QGIS 3 from [qgis.org](https://qgis.org/download/). The steps were tested with version {{qgis.version}}.

1. Open QGIS and start a new project.
2. Choose **Layer → Add Layer → Add Raster Layer**. In `fires/MEWANG_2023/raw/`, select `MEWANG_2023_pre_20230203_masked.tif` and `MEWANG_2023_post_20230213_masked.tif`.
3. In the **Layers** panel, rename them to `pre` and `post` (right-click, **Rename Layer**). The formulas below use these names.
4. Choose **Layer → Add Layer → Add Vector Layer** and add `outputs/gis/MEWANG_2023_hotspots.gpkg`. These are the 18 places where a satellite felt heat on the day of the fire. Rename the layer to `hotspots`.
5. Double-click `pre` and open **Symbology**. Choose **Multiband color** (1) and set the bands (2) as below. Do the same for `post`.

| Picture | Red | Green | Blue |
|---|---|---|---|
| Natural colour | 3 | 2 | 1 |
| Near-infrared | 4 | 3 | 2 |
| Burn view | 6 | 4 | 2 |

@figure qgis_symbology

The main window has three parts: the layers (1), the map (2) and the Processing Toolbox (3). If the toolbox is not open, choose **Processing → Toolbox**.

@figure qgis_window

**Check the grid.** Right-click each image and open **Properties → Information**. Both must say EPSG:32645, 800 × 800 pixels and a pixel size of 10.

> **To compare with a finished example**, open `qgis/Forest_Fire_Burn_Severity.qgz` from the toolkit. It holds all the results of this lesson.
@end

## Calculate NDVI

NDVI compares near-infrared with red light. Green plants have high values.

<p class="eq">NDVI = (NIR − Red) ÷ (NIR + Red)</p>

For one Mewang pixel before the fire: ({{explore.pixel.before.nir:4}} − {{explore.pixel.before.red:4}}) ÷ ({{explore.pixel.before.nir:4}} + {{explore.pixel.before.red:4}}) = **0.578**. After the fire it is **0.169**.

NDVI falls after a fire, but it also falls when leaves drop or grass dries.

## Calculate NBR

NBR uses the two bands that fire moves in opposite directions.

<p class="eq">NBR = (NIR − SWIR2) ÷ (NIR + SWIR2)</p>

For the same pixel, NBR is **0.289** before the fire and **−0.230** after it.

@steps
@cell 01 py=c06 r=indices
@qgis
1. Choose **Raster → Raster Calculator**.
2. The list (1) shows every band. `pre@4` is band 4 (NIR) of the image before the fire, and `pre@6` is band 6 (SWIR2).
3. Type the formula on one line (2):

```qgis
{{qgis.expressions.nbr_pre}}
```

4. Give the result the name `nbr_pre.tif` (3), and click **OK**.
5. Do the same for the image after the fire, and save it as `nbr_post.tif`:

```qgis
{{qgis.expressions.nbr_post}}
```

@figure qgis_calculator

For NDVI, use band 3 (red) in place of band 6:

```qgis
{{qgis.expressions.ndvi_pre}}
```

The images hold reflectance × 10,000. In these formulas the factor cancels out, so you need not divide. Masked pixels are *no data* and stay *no data*.

To see the colours below, right-click the layer and choose **Properties → Style → Load Style**, then `qgis/styles/nbr.qml`.

@figure qgis_nbr
@end

## Why one image is not enough

Bare fields, dark rock and dry slopes also have a low NBR. A limit on the image after the fire marks far too much.

@steps
@cell 01 py=c07 r=thresholds
@qgis
1. In the Raster Calculator, enter `"nbr_post@1" < 0.15`. The result is 1 where it is true and 0 where it is not.
2. Compare it with the dark patch in the natural-colour image.

Most of the marked land did not burn. You can delete this layer.
@end

## Calculate dNBR

dNBR compares the same place on two dates. What was already bare before the fire drops out.

<p class="eq">dNBR = NBR before − NBR after</p>

For our pixel: 0.289 − (−0.230) = **0.518**. A positive value means that NBR fell.

@steps
@cell 01 py=c08 r=dnbr
@qgis
1. Open the **Raster Calculator**, enter this formula and save the result as `dnbr.tif`:

```qgis
{{qgis.expressions.dnbr}}
```

2. Load the style `qgis/styles/dnbr.qml`. Bright colours show a strong change.

@figure qgis_dnbr

**Measure the background change.**

1. Run **Buffer** from the Processing Toolbox on `hotspots`: distance 2000 m, and tick **Dissolve result**.
2. Run **Extract layer extent** on `pre`, then **Difference** with the buffer as overlay. What is left is land far from the fire.
3. Run **Zonal statistics** on that layer with `dnbr` as the raster, and choose **Median**.

The median is {{qgis.background:3}}.
@end

### Change that fire did not cause

Moisture, season and sun angle also change between two dates. In Mewang, land far from the fire has a median dNBR of {{qgis.background:3}}. That is large compared with the lowest class limit of 0.10.

This lesson reports the number and does **not** subtract it. [Compare corrected and uncorrected dNBR](correct-dnbr-background.html) shows how much the area would shrink.

### Try it yourself

Change the numbers. What happens to dNBR if only NIR falls? What if the forest was sparse before the fire?

@calculator

@quiz nb01_change

## Choose a threshold

Where does *burned* begin? The fire does not tell us. We choose a limit, and the area depends on it.

@threshold

At 0.10, {{explore.box_ha.0.10:0}} ha in the box pass, and most of them are far from the fire. A limit alone cannot find a burn.

## Draw the burned area

No one has mapped this fire on the ground. The toolkit builds a **provisional outline** with four rules:

1. Keep pixels with dNBR of at least 0.10.
2. Remove single pixels and thin lines.
3. Keep patches of at least 1 ha.
4. Keep a patch only if at least half of it lies within 1 km of the fire point or a heat detection.

@steps
@cell 01 py=c09 r=outline
@qgis
**The quick way.** Open **Processing Toolbox → Models → Open Existing Model**, choose `qgis/models/outline_burned_area.model3`, and run it with `dnbr` and `hotspots`.

**Step by step**, with tools from the Processing Toolbox:

| | Tool | Settings |
|---|---|---|
| 1 | **Reclassify by table** | layer `dnbr`; rows `-10, 0.10, 0` and `0.10, 10, 1`; boundaries `min <= value < max`; no data 255; type Byte |
| 2 | **Fill NoData cells** | fill value 0, so that hidden pixels count as *not burned*; name it `burned_0` |
| 3 | **r.neighbors** (GRASS) | operation *minimum*, size 3, tick **Use circular neighborhood** |
| 4 | **r.neighbors** again, on the new layer | operation *maximum*, size 3, tick **Use circular neighborhood** |
| 5 | **Polygonize** | field `DN`; tick **Use 8-connectedness** |
| 6 | **Fix geometries** | method *Structure* |
| 7 | **Extract by expression** | `"DN" = 1 AND area(@geometry) >= 9999` |
| 8 | **Buffer** | layer `hotspots`, 1000 m, 30 segments, **Dissolve result**; name it `zone` |
| 9 | **Overlap analysis** | the patches of step 7 with `zone` |
| 10 | **Extract by expression** | `"zone_pc" >= 50`; save as `outline.gpkg` |

@figure qgis_neighbors

Steps 3 and 4 shrink the burn by one pixel and let it grow again. Single pixels disappear. If you leave them out, the area is 179 ha and not {{qgis.outline_ha:1}} ha.

The limit in step 7 is 9,999 m² and not 10,000, so that rounding does not drop a patch of exactly 1 ha.
@end

All three ways give **{{qgis.patches}} patches and {{qgis.outline_ha:1}} ha**. The reported area is {{mewang.reported_ha}} ha. Neither number is proven.

## Classify burn severity

Five classes divide the dNBR values. The limits come from forests in North America (Key and Benson 2006) and have **not been calibrated for Bhutan**.

| Value | Class | dNBR |
|---|---|---|
| 0 | Unburned | below 0.10 |
| 1 | Low | 0.10 to below 0.27 |
| 2 | Moderate-low | 0.27 to below 0.44 |
| 3 | Moderate-high | 0.44 to below 0.66 |
| 4 | High | 0.66 and above |

@steps
@cell 01 py=c10 r=severity
@qgis
1. Run **Reclassify by table** on `dnbr`. Open the table with the **…** button and enter these rows:

| Minimum | Maximum | Value |
|---|---|---|
| -10 | 0.10 | 0 |
| 0.10 | 0.27 | 1 |
| 0.27 | 0.44 | 2 |
| 0.44 | 0.66 | 3 |
| 0.66 | 10 | 4 |

2. Open **Advanced Parameters**. Set the no-data value to 255, the boundaries to `min <= value < max` and the type to Byte, and tick **Use NoData when no range matches value**.
3. Save the result as `severity.tif` and load the style `qgis/styles/burn_severity.qml`.

@figure qgis_reclassify

**Measure the area.**

1. Choose **Raster → Extraction → Clip Raster by Mask Layer**. Input `severity`, mask `outline`, no data 255, and tick **Keep resolution of input raster**. Save it as `severity_outline.tif`.
2. Run **Raster layer unique values report** on it. The report gives square metres. Divide by 10,000 to get hectares.

@figure qgis_report
@end

### Check your result

| Class | Area inside the outline (ha) |
|---|---|
| Low | {{qgis.classes_ha.1:1}} |
| Moderate-low | {{qgis.classes_ha.2:1}} |
| Moderate-high | {{qgis.classes_ha.3:1}} |
| High | {{qgis.classes_ha.4:1}} |
| **All** | **{{qgis.outline_ha:1}}** |

Your numbers should agree within 0.1 ha, in Python, R and QGIS.

## Calculate RdNBR and RBR

Dense forest has more to lose than a thin one, so the same fire gives it a larger dNBR. Two indices compare the change with the state before the fire.

<p class="eq">RdNBR = dNBR ÷ √|NBR before|<br>RBR = dNBR ÷ (NBR before + 1.001)</p>

For our pixel, RdNBR is **0.965** and RBR is **0.402**. The toolkit leaves RdNBR empty where NBR before the fire is within 0.05 of zero, because it becomes unstable there.

These indices have their own limits. Never use the dNBR classes for them.

@steps
@cell 01 py=c11 r=relative
@qgis
In the Raster Calculator, make `rdnbr.tif` and `rbr.tif`:

```qgis
{{qgis.expressions.rdnbr}}
```

```qgis
{{qgis.expressions.rbr}}
```

The last part of the first formula divides by 1 where the value is safe and by 0 where it is not. QGIS writes *no data* for a division by 0.

@figure qgis_relative

The white areas in RdNBR are the unstable pixels. RBR has almost none, which is one reason to prefer it on mixed land.
@end

In this table, dNBR ≥ 0.10 has a perfect score. That proves nothing, because the outline was made from the same map.

## Export the results

@steps
@cell 01 py=c12 r=save
@qgis
Your files are already saved. Now make a map that others can read.

1. Choose **Project → New Print Layout**.
2. Choose **Layout → Add Items from Template** and select `qgis/layouts/burn_severity_map.qpt`.
3. Click the map, and under **Item Properties** set it to the extent of your project. Check that the legend shows your layers.
4. Change the title, the dates and the sources if you map another fire. Keep the word **provisional**.
5. Choose **Layout → Export as PDF** or **Export as Image**.

@figure qgis_layout
@figure qgis_map
@end

## Test other settings

Every step contained a choice: the limit, the search distance, the smallest patch, the mask and the images. The next cells repeat the mapping with many combinations.

@steps
@cell 01 py=c13,c14 r=v2-tables,v2-sensitivity,v2-save
@qgis
QGIS has no single tool for this. Repeat the work by hand with one change at a time, and write down the areas:

| Change | What to expect |
|---|---|
| limit 0.27 in place of 0.10 | a much smaller area |
| leave out steps 3 and 4 of the outline | a larger area with rough edges |
| smallest patch 5 ha | the small patches away from the burn disappear |

For hundreds of combinations, use the Python or the R tab.
@end

The spread shows how much our **choices** matter. It is not a confidence interval.

## Read the map

- Most of the outline, {{qgis.classes_ha.1:0}} of {{qgis.outline_ha:0}} ha, is in the low class. This does not prove that the fire was harmless: a surface fire can burn the ground under green crowns.
- The strongest change runs along the middle of the main burn.
- The small patches to the west and the southeast may not be fire at all. Visit them first.

@quiz nb01_map

## Common mistakes

| What you see | Likely cause |
|---|---|
| The burn is dark in dNBR and other land is bright | the two dates are swapped |
| The whole box looks burned | the images are from different seasons, or one has snow |
| The area is far too large | you counted the box and not the outline |
| White dots in the maps | masked pixels: cloud, shadow or water; they are *unknown*, not *unburned* |
| QGIS says the expression is not valid | a layer has another name than in the formula |
| `r.neighbors` is missing in QGIS | open **Plugins → Manage and Install Plugins** and switch on *GRASS GIS provider* |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- The class limits are provisional and have not been tested in Bhutan.
- The outline comes from dNBR. Agreement with dNBR is expected and is not accuracy.
- The background change of {{qgis.background:3}} was not subtracted.
- QGIS and the notebooks agree to about 0.00001 in NBR, dNBR and RBR. Five of 640,000 pixels fall in another class, because they lie exactly on a limit.

### References

Key, C. H. and Benson, N. C. (2006), *Landscape Assessment*, USDA Forest Service. Miller, J. D. and Thode, A. E. (2007), *Remote Sensing of Environment* 109, 66–80. Parks, S. A., Dillon, G. K. and Miller, C. (2014), *Remote Sensing* 6, 1827–1844. More in [References](references.html).

**Next.** [Notebook 02](notebook-02.html) lets a computer learn the difference between burned and unburned land. [Notebook 03](notebook-03.html) explains how to check a map.
