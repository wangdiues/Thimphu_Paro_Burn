# Making a burn severity map

@lesson Creating and interpreting a burn severity map

@inqgis
**Objective.** Group dNBR into classes, draw the map, and measure the area of each class.

| Value | Class | dNBR |
|---|---|---|
| 0 | Unburned | below 0.10 |
| 1 | Low | 0.10 to below 0.27 |
| 2 | Moderate-low | 0.27 to below 0.44 |
| 3 | Moderate-high | 0.44 to below 0.66 |
| 4 | High | 0.66 and above |

These limits are **provisional**. They come from forests in North America.

## Step 6: cut out the fire

1. Add the outline `qgis/results/outline.gpkg` with **Layer → Add Layer → Add Vector Layer**.
2. Choose **Raster → Extraction → Clip Raster by Mask Layer**: input `dnbr`, mask `outline`, NoData value `-9999`, and tick **Keep resolution of input raster**. Name the result `dnbr_burn`.

## Step 7: classify

1. In the **Processing Toolbox**, open **Reclassify by table** and choose `dnbr_burn`.
2. Open the table with **…** and enter the five rows.

@figure g_table

3. Under **Advanced Parameters**, set the boundaries to `min <= value < max`, NoData to 255 and the type to Byte. Name the result `severity_burn`.
4. In **Symbology**, choose **Paletted/Unique values** and click **Classify**, or load `qgis/styles/burn_severity.qml`.

@figure g_severity

## Step 8: measure the area

Run **Raster layer unique values report** on `severity_burn`, and divide `m2` by 10,000.

| Class | Area (ha) |
|---|---|
| Low | {{qgis.classes_ha.1:1}} |
| Moderate-low | {{qgis.classes_ha.2:1}} |
| Moderate-high | {{qgis.classes_ha.3:1}} |
| High | {{qgis.classes_ha.4:1}} |

**Interpretation.**

- *Low* is the largest class. A surface fire often looks weak from above, because pine crowns stay green.
- *No data* is not *unburned*. Nothing is known about those pixels.
- The outline was drawn from the same images, and nobody has checked the classes on the ground.

Every click of this exercise has its own picture in [Burn severity with QGIS, step by step](burn-severity-in-qgis.html).
@end
