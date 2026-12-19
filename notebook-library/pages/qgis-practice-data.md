# Get the data for the QGIS guide

**Task.** Find the files for [Burn severity with QGIS](burn-severity-in-qgis.html), or download images for a second fire.

## Data required

| What | File in the toolkit | Use |
|---|---|---|
| Image before the fire, 3 February 2023 | `fires/MEWANG_2023/raw/MEWANG_2023_pre_20230203_masked.tif` | NBR before |
| Image after the fire, 13 February 2023 | `fires/MEWANG_2023/raw/MEWANG_2023_post_20230213_masked.tif` | NBR after |
| Provisional outline of the burn | `qgis/results/outline.gpkg` | cut out the burned area |
| Colours and map page | `qgis/styles/`, `qgis/layouts/` | optional |
| QGIS 3 | from [qgis.org](https://qgis.org/download/) | all steps |

The files are in the [toolkit](toolkit.html). Keep its folders as they are. The images are Sentinel-2 Level-2A with pixels of 10 m, in the projection EPSG:32645.

**Next.** [Burn severity with QGIS, step by step](burn-severity-in-qgis.html).

## Practise with a second fire

When you have finished the guide, repeat it with the Gidakom fire of 22 to 25 February 2019, also in Mewang gewog. This time you download the images yourself, from Landsat 8.

@figure qgis_practice_images

### Download the Landsat images

1. Open [EarthExplorer](https://earthexplorer.usgs.gov/) and sign in. A free account is needed.
2. Under **Search Criteria**, enter the coordinates 27.4143 north, 89.5655 east, and the dates 1 January to 31 March 2019.
3. Under **Data Sets**, choose **Landsat → Landsat Collection 2 Level-2 → Landsat 8-9 OLI/TIRS C2 L2**.
4. Under **Results**, find these two images. Both have path 138 and row 41.

| Image | Date | Name |
|---|---|---|
| Before | 30 January 2019, 23 days before the fire | `LC08_L2SP_138041_20190130_…_02_T1` |
| After | 3 March 2019, 6 days after it ended | `LC08_L2SP_138041_20190303_…_02_T1` |

5. In the download options, open the list of single files. Take **three files for each of the two dates, six in all**:

| File | Before, 30 January | After, 3 March |
|---|---|---|
| NIR | `LC08_L2SP_138041_20190130_20200829_02_T1_SR_B5.TIF` | `LC08_L2SP_138041_20190303_20200829_02_T1_SR_B5.TIF` |
| SWIR2 | `LC08_L2SP_138041_20190130_20200829_02_T1_SR_B7.TIF` | `LC08_L2SP_138041_20190303_20200829_02_T1_SR_B7.TIF` |
| Quality | `LC08_L2SP_138041_20190130_20200829_02_T1_QA_PIXEL.TIF` | `LC08_L2SP_138041_20190303_20200829_02_T1_QA_PIXEL.TIF` |

The first date in a name is the day of the image. Check it before you download: NBR needs B5 and B7 from the **same** day.

The image of 15 February is closer to the fire, but it has more cloud.

> **Choose Level-2.** Level-2 images are surface reflectance, ready to use. Level-1 images must be corrected first.

### Download the boundary

1. Open [geoBoundaries](https://www.geoboundaries.org/) and find **Bhutan**, level **ADM2** (gewogs).
2. Download it and unzip it.
3. In QGIS, add the shapefile, right-click the layer and choose **Filter**. Enter:

```text
"shapeName" = 'Mewang'
```

4. Right-click the layer again, choose **Export → Save Features As**, and save it as `mewang.shp`.

If you have an official boundary from your office, use that one. This open boundary is for practice and is not an authority on where a gewog ends.

### Put the files in one folder

```text
gidakom/
  pre_B5.TIF     pre_B7.TIF     pre_QA.TIF
  post_B5.TIF    post_B7.TIF    post_QA.TIF
  mewang.shp     (with .dbf, .shx and .prj)
```

Keep a note of the original names.

### What is different with Landsat

Work through the guide with these changes:

| Step | Change |
|---|---|
| 1 | add the six image files; each holds one band |
| 3 | use the formulas below |
| 4 | use the formula below, which also removes cloud |
| 5 | clip with `mewang.shp`, then draw a polygon around the burn and clip again |

NBR before the fire, as `nbr_pre.tif`. For `nbr_post.tif`, write `post` in place of `pre`:

```text
("pre_B5@1" - "pre_B7@1") / ("pre_B5@1" + "pre_B7@1" - 14545.45)
```

Landsat Level-2 files hold whole numbers, and reflectance is `number × 0.0000275 - 0.2`. The number 14545.45 puts this right. Without it, every NBR is too close to zero.

dNBR, only where the quality band says *clear land* on both dates:

```text
("nbr_pre@1" - "nbr_post@1") / (("pre_QA@1" = 21824) AND ("post_QA@1" = 21824))
```

Where a date is not clear, the formula divides by 0, and QGIS writes *no data*.

@figure qgis_practice_nbr

### Compare your result

| Class | Around the burn (ha) | Whole gewog (ha) |
|---|---|---|
| Low | {{practice.burn.classes.1:1}} | {{practice.gewog.classes.1:1}} |
| Moderate-low | {{practice.burn.classes.2:1}} | {{practice.gewog.classes.2:1}} |
| Moderate-high | {{practice.burn.classes.3:1}} | {{practice.gewog.classes.3:1}} |
| High | {{practice.burn.classes.4:1}} | {{practice.gewog.classes.4:1}} |
| **All four classes** | **{{practice.burn.changed_ha:1}}** | **{{practice.gewog.changed_ha:1}}** |

These numbers and pictures were made in Python with the same images and limits. Your polygon will differ a little, so your numbers will too. The reported area is {{gidakom.reported_ha}} ha. Without the polygon, the burned area would be about twice as large.

@figure qgis_practice_severity

## For another fire in Bhutan

Keep the same steps and change the coordinates, the dates and the gewog. Thimphu and Paro are on Landsat path 138, row 41. [Select suitable dates](choose-image-dates.html) explains how to choose.

**Credit.** Landsat images: U.S. Geological Survey. Boundary: geoBoundaries, from OCHA, CC BY 3.0 IGO. Contains modified Copernicus Sentinel data 2023.
