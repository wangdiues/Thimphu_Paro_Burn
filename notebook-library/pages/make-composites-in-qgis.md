# Make image composites in QGIS

**Task.** Combine three bands into one colour picture without writing code.

A screen has three colours: red, green and blue. A **composite** gives one band of the image to each of them. The choice of bands decides what stands out.

@figure g_burnview

## 1. Open the image

Choose **Layer → Add Layer → Add Raster Layer** and select the image. For the Mewang fire:

- before the fire: `fires/MEWANG_2023/raw/MEWANG_2023_pre_20230203_masked.tif`
- after the fire: `fires/MEWANG_2023/raw/MEWANG_2023_post_20230213_masked.tif`

Each file already holds six bands in this order: 1 blue, 2 green, 3 red, 4 NIR, 5 SWIR1, 6 SWIR2. Go to step 3.

## 2. Join separate bands into one file

Skip this step for the example files. Landsat and Sentinel-2 downloads have one file per band, which must be joined first.

1. Choose **Raster → Miscellaneous → Build Virtual Raster**.
2. Select the band files of **one date**, in the order blue, green, red, NIR, SWIR1, SWIR2.
3. Tick **Place each input file into a separate band**, and run it.

| Band in the new file | Landsat 8 and 9 | Sentinel-2 |
|---|---|---|
| 1 Blue | B2 | B2 |
| 2 Green | B3 | B3 |
| 3 Red | B4 | B4 |
| 4 NIR | B5 | B8 |
| 5 SWIR1 | B6 | B11 |
| 6 SWIR2 | B7 | B12 |

## 3. Choose the three bands

Right-click the layer, open **Properties → Symbology**, and set the render type to **Multiband color**. Then choose one row:

| Composite | Red band | Green band | Blue band | What you see |
|---|---|---|---|---|
| Natural colour | 3 | 2 | 1 | the landscape as the eye sees it |
| Colour infrared | 4 | 3 | 2 | healthy plants are red; the burn is dark blue-green |
| Burned area | 6 | 4 | 2 | forest is green; the burn is dark red |
| Active fire | 6 | 5 | 4 | sees through thin smoke; flames are bright orange, and burned ground is duller orange-brown |

## 4. Set the brightness

Under **Min / Max Value Settings**, choose **Cumulative count cut** with 2 to 98 %. Set **Contrast enhancement** to **Stretch to MinMax**, then click **Apply**.

## 5. Compare before and after

Repeat steps 3 and 4 for the other date, with the same bands. Put one layer above the other and switch the upper one on and off. The burn appears and disappears; the roads and rivers should not move.

To keep the picture, use **Project → Import/Export → Export Map to Image**.

## 6. Continue to dNBR

A composite shows *where* to look. It does not measure the change. With both images open, choose **Raster → Raster Calculator** and enter this on one line, with your own layer names:

```text
("pre@4" - "pre@6") / ("pre@4" + "pre@6") - ("post@4" - "post@6") / ("post@4" + "post@6")
```

Here `pre` and `post` are the names of the two layers, and the number after `@` is the band.

## The UN-SPIDER guide

[Burn severity with QGIS, step 1](https://un-spider.org/advisory-support/recommended-practices/recommended-practice-burn-severity/Step-by-Step/QGIS#Step1) is an illustrated guide to the rest of the work: opening Landsat 8 bands, correcting them, NBR, dNBR, clipping, classes and area. Three things to know before you follow it:

- It opens only the NIR and SWIR2 bands. For the composites above, add the blue, green, red and SWIR1 bands too.
- It was written for QGIS 2.18. Menus and plugins look different in QGIS 3.
- Its classes come from the USGS. They are not calibrated for Bhutan.

## Check

- Are all bands in a composite from the same date?
- Is the order right? If forest is not green in the *burned area* composite, two bands are swapped.
- Orange in the *active fire* composite is not always flame. Burned ground can be orange-brown after the fire is out.
- Do not compare brightness between two dates. Each picture is stretched by itself.
- White or empty areas are masked pixels. They are not unburned.

**With code.** [Display natural-colour and false-colour composites](display-composites.html) makes the same pictures in Python and R.
