# Loading and displaying imagery

@lesson Loading and displaying satellite imagery

@inqgis
**Objective.** Open two satellite images, read the value of one pixel, and show them in natural and false colour.

## Step 1: open the images

1. Choose **Project → New**.
2. Choose **Layer → Add Layer → Add Raster Layer**. In `fires/MEWANG_2023/raw`, select `MEWANG_2023_pre_20230203_masked.tif` (before the fire) and `MEWANG_2023_post_20230213_masked.tif` (after it).
3. Right-click each layer, choose **Rename Layer**, and type `pre` and `post`.

@figure g_layers

## Step 2: look at one pixel

Choose **View → Identify Features**. Click on `pre` in the **Layers** panel, then on the map. You see six numbers, one for each band: blue, green, red, NIR, SWIR1 and SWIR2. They are reflectance × 10,000.

Do the same with `post`. One burned pixel of this fire has these values:

| Band | Before | After |
|---|---|---|
| 4 NIR | 1872 | 1104 |
| 6 SWIR2 | 1033 | 1762 |

**Interpretation.** Near-infrared fell and SWIR2 rose. Healthy leaves reflect near-infrared, and the water in them absorbs SWIR2. After a fire both effects are gone.

## Step 3: show them in colour

Double-click `post` and open **Symbology**. Choose **Multiband color**:

| Picture | Red | Green | Blue |
|---|---|---|---|
| Natural colour | 3 | 2 | 1 |
| False colour | 6 | 4 | 2 |

@figure g_burnview

**Expected output.** In false colour, forest is green and the burn is a dark red patch in the middle. White dots have no data.

**Try it.** Use band 5 for red in place of 6. Is the burn easier or harder to see?
@end
