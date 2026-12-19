# Vegetation recovery

## Background

### How plants come back

After a fire, grass and herbs usually return first. Some shrubs sprout from their roots. Trees can need decades. A satellite sees **green cover**, so a slope full of grass can look *recovered* while the forest is still gone.

Plants also change with the seasons. One image per year can mislead, so the notebook uses the middle value (median) of all clear images in each period of two months.

## Description

Follow the burn for several years, and ask how much of the lost greenness has returned.

You will learn to:

- read a time series of NDVI and NBR
- explain why you need **unburned land** for comparison
- say how much of the first drop was regained after one, two and three years
- explain why green is not the same as forest

The notebook contains the following steps:

1. [Compare with unburned land](#compare-with-unburned-land)
2. [Calculate the recovery](#calculate-the-recovery)
3. [Map the recovery](#map-the-recovery)
4. [Compare forest type, slope and aspect](#compare-forest-type-slope-and-aspect)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

- Finish [Notebook 01](notebook-01.html) for the same fire.
- For another fire, the notebook needs a Google Earth Engine project for its first download: see [Download and installation](installation.html#set-up-google-earth-engine).

> The output below ends in December 2026. The Python output is from a saved run. The R output is from a new run with the same images.

### Load packages and data

@steps
@cell 05 py=c01,c02 r=setup,images,groups,windows
@qgis
The folder `fires/MEWANG_2023/processed/recovery` holds one file for every two months. Add the five files for **February to April**, so that the season is the same:

| File begins with | Name in QGIS | |
|---|---|---|
| `2022-02-11` | `r2022` | one year before the fire |
| `2023-02-13` | `r2023` | just after it |
| `2024-02-14` | `r2024` | one year after |
| `2025-02-14` | `r2025` | two years after |
| `2026-02-15` | `r2026` | three years after |

Each file has four bands: 1 NDVI, 2 EVI, 3 **NBR** and 4 NDMI.
@end

## Compare with unburned land

A dry winter lowers NBR everywhere. To see the effect of the fire alone, we compare the burn with unburned land nearby, the **reference area**. A dry year affects both and mostly drops out.

<p class="eq">Gap = NBR of the burn − NBR of the reference area</p>

@steps
@cell 05 py=c03 r=series
@qgis
1. Add `qgis/results/outline.gpkg`, run **Dissolve** on it, and name the result `burn`.
2. Run **Buffer** on `burn` twice, with 300 m and with 1000 m. Run **Difference**: the large one minus the small one. Name this ring `reference`.
3. Run **Zonal statistics** on `burn` and on `reference` for each of the five files: band 3, and choose **Median**. The files hold NBR × 10,000, so divide the results by 10,000.

| February to April | NBR of the burn | NBR of the ring | Gap |
|---|---|---|---|
| 2022 | {{lessons.recovery.0.burn:3}} | {{lessons.recovery.0.ring:3}} | {{lessons.recovery.0.gap:3}} |
| **2023, after the fire** | {{lessons.recovery.1.burn:3}} | {{lessons.recovery.1.ring:3}} | {{lessons.recovery.1.gap:3}} |
| 2024 | {{lessons.recovery.2.burn:3}} | {{lessons.recovery.2.ring:3}} | {{lessons.recovery.2.gap:3}} |
| 2025 | {{lessons.recovery.3.burn:3}} | {{lessons.recovery.3.ring:3}} | {{lessons.recovery.3.gap:3}} |
| 2026 | {{lessons.recovery.4.burn:3}} | {{lessons.recovery.4.ring:3}} | {{lessons.recovery.4.gap:3}} |
@end

## Calculate the recovery

<p class="eq">Regained = 1 − (gap now − gap before the fire) ÷ (gap just after it − gap before it)</p>

0 % means as just after the fire. 100 % means that the burn differs from the unburned land only as much as it did before.

@steps
@cell 05 py=c04 r=summary
@qgis
Put your gaps into the equation:

| | 2024 | 2025 | 2026 |
|---|---|---|---|
| Regained, whole burn | {{lessons.recovery.2.regained_pct:0}} % | {{lessons.recovery.3.regained_pct:0}} % | {{lessons.recovery.4.regained_pct:0}} % |

Python and R choose their unburned land more carefully and treat each severity class separately. Their numbers therefore differ from yours: for NBR in the *low* class they are 39, 74 and 68 %. The pattern is the same: a rise for two years, then a small step back.
@end

In the table, `recovered_1yr_pct` is the share regained one year after the fire, and `years_to_80pct` is the time until four fifths had returned.

@quiz nb05_green

## Map the recovery

@steps
@cell 05 py=c05 r=maps
@qgis
1. Add `fires/MEWANG_2023/outputs/maps/MEWANG_2023_recovery_3yr_pct.tif`.
2. Run **Reclassify by table** with the rows `-10000, 50, 1`, `50, 80, 2`, `80, 100, 3` and `100, 10000, 4`.
3. Measure the classes:

| Regained after 3 years | Area (ha) |
|---|---|
| below 50 % | {{lessons.recovery_map_ha.1:1}} |
| 50 to 80 % | {{lessons.recovery_map_ha.2:1}} |
| 80 to 100 % | {{lessons.recovery_map_ha.3:1}} |
| over 100 % | {{lessons.recovery_map_ha.4:1}} |

@figure q05_recovery
@end

About 28 of the 131 ha mapped have regained less than half. Visit them first. They may be slow forest, or they may not be fire at all.

## Compare forest type, slope and aspect

@steps
@cell 05 py=c06 r=site
@qgis
Join the recovery classes with the slope classes of [Notebook 04](notebook-04.html#calculate-area-by-forest-land-cover-and-terrain): multiply the first by 10, add the second, and run the report.
@end

This table describes and does not explain. Forest type, slope and severity go together, so you cannot say that one of them *caused* the difference.

## Read the result

- The *low* class reached 80 % after about 15 months. The two moderate classes have not reached it.
- The value can fall again, because the comparison also depends on the weather of each year.
- Every dry season the burn is still less green than the unburned land. In the monsoon the difference almost disappears. Grass can explain this: it is green in the rain and dry in winter.

## Try it yourself

Use the file that begins with `2024-08-15` and compare the burn with the ring in the monsoon. Is the gap larger or smaller than in spring? What does that tell you about the plants?

## Common mistakes

| What you see | Likely cause |
|---|---|
| Recovery of 100 % after six months | a monsoon image was compared with a winter image |
| The burn recovers, and so does everything else | there is no reference area |
| “The forest has recovered” | green cover was taken for trees |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- NDVI and NBR cannot tell grass from young trees.
- The classes come from the provisional outline. *Moderate-high* covers less than 6 ha, and *high* is too small to follow.
- The ring in the QGIS exercise was not checked for other fires or cut forest.

### References

The archived workshop follows many fires with Landsat on its page [Recovery](../recovery.html). Its method and numbers are different. More in [References](references.html).

**Next.** [Notebook 06](notebook-06.html) brings all results together in a map and a report.
