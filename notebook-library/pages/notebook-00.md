# Find and prepare satellite imagery

## Background

### Light the eye cannot see

Sunlight holds more than the colours we see. A satellite measures it in separate parts, called **bands**.

@figure lesson_spectra

| Band | Wavelength | Useful for |
|---|---|---|
| Blue, green, red | 490 to 665 nm | natural-colour pictures |
| Near-infrared (NIR) | 842 nm | living leaves |
| Shortwave infrared (SWIR1, SWIR2) | 1,610 and 2,190 nm | water in plants, dry soil, char |
| Thermal infrared | about 4,000 and 11,000 nm | heat of a burning fire |

NBR needs NIR and SWIR2. A satellite without SWIR2 cannot give you NBR.

### Pixel size and time between images

| Satellite | Pixel | Returns | Use it for |
|---|---|---|---|
| Sentinel-2 | 10 and 20 m | about 5 days, with two satellites | burned area and severity |
| Landsat 8 and 9 | 30 m | 8 days, with both | the same, and older fires |
| VIIRS | 375 m | a few times a day | active fire |
| MODIS | 1 km | a few times a day | active fire since 2000 |

None of these is both sharp and daily, so we combine them. VIIRS tells us **when**, and Sentinel-2 shows **where** and **how much**.

> **Worked example.** Mewang’s outline of {{mewang.outline_ha}} ha holds 15,287 pixels of 10 m. The same area has about 1,700 Landsat pixels, and about 11 VIIRS pixels.

@quiz nb00_sensors

## Description

Turn a place and a date into two clean images that can be compared. Work in Python, in R or in QGIS.

You will learn to:

- describe a fire by its place and its dates
- explain which light a satellite measures, how small its pixels are and how often it returns
- choose an image from before and one from after the fire
- remove cloud, shadow and water, and check that the images line up
- read active-fire detections without taking them for a burned area

The notebook contains the following steps:

1. [Find and choose the images](#find-and-choose-the-images)
2. [Download and prepare the images](#download-and-prepare-the-images)
3. [Mask cloud, shadow and water](#mask-cloud-shadow-and-water)
4. [Check the alignment of the images](#check-the-alignment-of-the-images)
5. [Display natural and false colour](#display-natural-and-false-colour)
6. [Add active-fire detections](#add-active-fire-detections)
7. [Open daily images](#open-daily-images)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

The Mewang images come with the toolkit, so you can follow this page without downloading images. To search images for **another** fire, you need Python and a Google Earth Engine project: see [Download and installation](installation.html#set-up-google-earth-engine).

> The Python output below is from a saved run for Mewang, because a new search needs an account.

### Select the fire

Three facts are enough to start: the place, the first day and the last day.

| | |
|---|---|
| Place | Mewang gewog, Thimphu: 27.4034 north, 89.5874 east |
| Start and end | 12 February 2023 |
| Reported area | {{mewang.reported_ha}} ha |

Satellites record time in UTC. Bhutan is six hours ahead, so a fire seen at 08:02 UTC was seen at 14:02 in Bhutan.

@steps
@cell 00 py=c01,c02 r=setup,fire
@qgis
1. Start a new project. Click the code at the bottom right of the window, for example **EPSG:4326**, and choose **EPSG:32645** (WGS 84 / UTM zone 45N). Its unit is the metre, which you need for areas.
2. Choose **Layer → Add Layer → Add Raster Layer** and add `fires/MEWANG_2023/raw/MEWANG_2023_post_20230213_masked.tif`. Name it `post`.
3. Move the pointer over the map. The box **Coordinate** at the bottom of the window shows its position in metres.

@figure g_interface
@end

## Find and choose the images

The rules are simple:

- **Before:** the *latest* clear image before the fire.
- **After:** the *earliest* clear image after it ended.
- **During:** an image from a day when it burned, if one exists.

A short gap between the dates leaves less time for growth, harvest and new shadow.

In the table, `coverage` is the share of the box inside the image. `cloud`, `cloud_shadow`, `snow`, `terrain_shadow` and `water` are the shares that are hidden. `valid` is what remains. All are in percent.

@steps
@cell 00 py=c03,c04,c05 r=download,inventory
@qgis
QGIS does not search the archive here. It can read the finished list of images.

1. Choose **Layer → Add Layer → Add Delimited Text Layer**. Select `outputs/tables/MEWANG_2023_image_inventory.csv` in the folder of the fire.
2. Under **Geometry Definition**, choose **No geometry**. Click **Add**.
3. Right-click the table, choose **Filter**, and enter this for clear images before the fire:

```text
{{lessons.filters.before}}
```

4. Open the attribute table and sort by `date`. {{lessons.images.before}} of the 12 images before the fire pass. The latest is 3 February 2023.
5. Change `before` to `after` in the filter. {{lessons.images.after}} of 12 images pass. The earliest is 13 February 2023.

To download images without code, see [Get the data](qgis-practice-data.html#practise-with-a-second-fire).
@end

Twelve images came before the fire and twelve after it. The chosen two are ten days apart. **There is no image during the fire**: Sentinel-2 passed on 8 and 13 February, and the fire burned on the 12th.

## Download and prepare the images

Every image is cut to the same box of 8 km and put on the same grid. The toolkit saves:

| File in `raw/` | Content |
|---|---|
| `…_pre_20230203.tif`, `…_post_20230213.tif` | six bands, reflectance × 10,000 |
| `…_mask.tif` | why a pixel cannot be used |
| `…_masked.tif` | the six bands with those pixels removed |
| `…_terrain.tif` | elevation, slope and aspect |

@steps
@cell 00 py=c06,c07 r=
@qgis
The files are already in `fires/MEWANG_2023/raw`. Open the folder in the **Browser** panel and compare the names with the table above.

Add `MEWANG_2023_pre_20230203_masked.tif` and name it `pre`. Right-click it and choose **Properties → Information**. Check these values, and do the same for `post`:

| | Expected |
|---|---|
| Coordinate system | EPSG:32645 |
| Width and height | 800 and 800 |
| Pixel size | 10, -10 |
| Bands | 6 |
@end

## Mask cloud, shadow and water

A hidden pixel tells us nothing about the fire. It is removed from every calculation.

| Code | Meaning | Before (ha) | After (ha) |
|---|---|---|---|
| 0 | clear | {{lessons.mask_ha.pre.0:1}} | {{lessons.mask_ha.post.0:1}} |
| 1, 2 | cloud and cloud shadow | 0 | 0 |
| 3 | snow | 0 | 0 |
| 4 | terrain shadow | {{lessons.mask_ha.pre.4:1}} | {{lessons.mask_ha.post.4:1}} |
| 5 | water | 0 | 0 |

In winter the sun is low, and steep slopes that face away from it lie in shadow. In Mewang this is the only thing that the mask removes.

@steps
@cell 00 py=c08 r=pictures,during,masks
@qgis
1. Add `MEWANG_2023_pre_20230203.tif` and name it `pre_raw`. Add `MEWANG_2023_pre_20230203_mask.tif` and name it `pre_mask`.
2. Open the **Raster Calculator** and keep only the clear pixels of band 4:

```qgis
{{lessons.expressions.nir_clear}}
```

The last part is 1 where the code is 0, and 0 elsewhere. Dividing by 0 gives *no data*.

3. Compare the result with band 4 of `pre`, the prepared file. All 640,000 pixels are the same.
4. Run **Raster layer unique values report** on `pre_mask` to get the areas in the table above.

@figure q00_mask
@end

> Masked means **unknown**. It does not mean *unburned*.

## Check the alignment of the images

If one image is shifted, every road and field edge looks like change. [Check image alignment](check-image-alignment.html) measures the shift in Python and R. For Mewang it is 0.0 pixels.

@steps
@cell 00 py=c09,c10 r=
@qgis
1. Put `post` above `pre`, and zoom to a road junction outside the burn, at a scale of about 1:5,000.
2. Switch `post` on and off in the **Layers** panel.
3. The junction must stay in place. If it jumps, do not subtract the images.
@end

The Python cells compare three cloud masks and test whether the images need a correction for sunlight on slopes. They report the result and change nothing by themselves.

## Display natural and false colour

A screen shows three colours. You choose which band goes to each.

@compare

| Picture | Red | Green | Blue | The burn looks |
|---|---|---|---|---|
| Natural colour | red | green | blue | dark, and easy to miss |
| Near-infrared | NIR | red | green | dark between red plants |
| Burn view | SWIR2 | NIR | green | dark red between green plants |

[Make image composites](make-composites-in-qgis.html) shows this in QGIS, and [Display composites](display-composites.html) in Python and R.

## Add active-fire detections

VIIRS measures heat. Where a pixel is much hotter than its surroundings, NASA FIRMS reports a **detection** with its time and its power in megawatts (`frp`).

@steps
@cell 00 py= r=hotspots
@qgis
1. Choose **Layer → Add Layer → Add Delimited Text Layer** and add `outputs/tables/MEWANG_2023_hotspots.csv`, with **No geometry**. Name it `detections`.
2. In the Processing Toolbox, run **Create points layer from table**: X field `longitude`, Y field `latitude`, coordinate system EPSG:4326.

@figure l_points

3. Run **Reproject layer** to EPSG:32645. There are {{lessons.detections}} points.
4. A point is the centre of a pixel of about 375 m. To see the real size, run **Rectangles, ovals, diamonds** with a width and height of 375.

@figure q00_hotspots
@end

The squares cover {{lessons.pixels_ha:0}} ha, and the outline made from Sentinel-2 covers {{lessons.outline_ha:0}} ha. Some squares lie outside the outline, and some parts of the outline have no square. **Never draw a fire boundary around detections.**

@quiz nb00_masks

## Open daily images

These links open the same place and dates in free viewers on the internet.

@steps
@cell 00 py=c11 r=links
@qgis
Daily images help you to see smoke, but their pixels of 250 m and more are too large for NBR. You do not need them in QGIS for this course. Open the links in the Python or R tab instead.
@end

## Try it yourself

1. Find the image of 8 February 2023 in the table. Why was it not chosen?
2. What would change if you used 24 January as the image before the fire?

*Answers: 1. Cloud and its shadow hide almost a fifth of the box. 2. The image is clear, but ten days older, so more change that is not fire could enter the result.*

## Common mistakes

| What you see | Likely cause |
|---|---|
| The fire seems to start six hours too early | the time is in UTC and not in Bhutan time |
| The images have different numbers of rows | they were not put on one grid |
| Reflectance is 1,872 and not 0.1872 | the files hold reflectance × 10,000 |
| White holes in the burn | dark ash was taken for shadow or water; look at the mask |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- The automatic choice looks at cloud and dates. It cannot see smoke, or snow that melted between the images. Look at the pictures.
- Earth Engine holds VIIRS detections only from September 2023. For an earlier fire you need a file from the FIRMS archive.
- Short fires often have no image while they burned.

### References

Images: [Sentinel-2](sentinel-2.html) and [Landsat](landsat.html). Detections: [MODIS and VIIRS](modis-viirs-firms.html). Masks: [Image quality](quality-masks.html). More in [References](references.html).

**Next.** With two clean images you can measure the burn in [Notebook 01](notebook-01.html).
