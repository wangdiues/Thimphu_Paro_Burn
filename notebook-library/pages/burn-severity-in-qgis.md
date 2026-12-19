# Step by step: burn severity with QGIS

This guide shows, click by click, how to make a burn severity map without writing code. You calculate the Normalised Burn Ratio (NBR) before and after a fire. The difference, dNBR, shows how strongly the land changed. You then divide dNBR into classes and measure the area of each class.

The example is the forest fire of 12 February 2023 in Mewang gewog, Thimphu.

**Data required during this practice:**

- Sentinel-2 image before the fire, 3 February 2023
- Sentinel-2 image after the fire, 13 February 2023
- Outline of the burned area, provisional
- QGIS software

To get the data, see [Get the data for the QGIS guide](qgis-practice-data.html). This procedure was made with QGIS {{qgis.version}}. QGIS is free and can be downloaded from [qgis.org](https://qgis.org/download/). No plugin is needed.

**Content**

- [QGIS basics](#qgis-basics)
- Data preparation
  - [Step 1: Open the images in QGIS](#step-1-open-the-images-in-qgis)
  - [Step 2: Check the images](#step-2-check-the-images)
- Processing steps
  - [Step 3: Calculate the Normalised Burn Ratio (NBR)](#step-3-calculate-the-normalised-burn-ratio-nbr)
  - [Step 4: Calculate delta NBR (dNBR)](#step-4-calculate-delta-nbr-dnbr)
  - [Step 5: Clip the image](#step-5-clip-the-image)
- Assessment
  - [Step 6: Set the severity classes](#step-6-set-the-severity-classes)
  - [Step 7: Calculate the area](#step-7-calculate-the-area)
- [Additional: make the map](#additional-make-the-map)

## QGIS basics

Open QGIS and choose **Project → New**. Figure 1 shows the three parts you will use. The **Browser** panel (top left) finds files on your computer. The **Layers** panel (below it) lists everything you have added. The map appears in the large area on the right.

If a panel is missing, switch it on under **View → Panels**.

@figure g_interface

Save the project now and then with **Project → Save**.

## Step 1: Open the images in QGIS

You need two files from the folder `fires/MEWANG_2023/raw`:

- `MEWANG_2023_pre_20230203_masked.tif`, before the fire
- `MEWANG_2023_post_20230213_masked.tif`, after the fire

There are two ways to open them.

### a. With the Browser panel

Find the folder in the Browser panel. Double-click each of the two files, or drag them to the map (Figure 2).

@figure g_browser

### b. With the menu

Choose **Layer → Add Layer → Add Raster Layer** (Figure 3). Click **…** next to the file name, select the two files, click **Add**, and then **Close**.

@figure g_menu_raster

### Rename the layers

Right-click each layer, choose **Rename Layer**, and type `pre` for the image before the fire and `post` for the image after it. The formulas in this guide use these names. Your Layers panel should now look like Figure 4. The colours look strange at first, because QGIS does not know which band is red, green or blue.

@figure g_layers

> **TIP:** Give every new layer exactly the name in this guide. Then you can copy the formulas.

## Step 2: Check the images

The UN-SPIDER guide corrects the images for the atmosphere at this point. You can skip that here: these images are Sentinel-2 **Level-2A**, which is already corrected, and cloud, shadow and water are already removed.

Each file holds six bands:

| Band | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Light | blue | green | red | **NIR** | SWIR1 | **SWIR2** |

To see the burn, double-click the layer `post`, open **Symbology** and set the bands as in Figure 5: red 6, green 4, blue 2. Do the same for `pre`.

@figure g_symbology

Click **OK**. Plants are now green, and the burn is the dark red area in the middle (Figure 6). Switch `post` on and off in the Layers panel to compare the two dates.

@figure g_burnview

## Step 3: Calculate the Normalised Burn Ratio (NBR)

NBR uses near-infrared (NIR, band 4) and shortwave infrared (SWIR2, band 6):

<p class="eq">NBR = (NIR − SWIR2) ÷ (NIR + SWIR2)</p>

Choose **Raster → Raster Calculator** (Figure 7).

@figure g_menu_calc

### 3.1. NBR before the fire

Enter this formula in the box **Raster Calculator Expression**:

```qgis
{{qgis.expressions.nbr_pre}}
```

> **TIP:** Double-click a band in the list on the left to add it to the formula.

Click **…** next to **Output layer**, choose your own folder and name the file `nbr_pre.tif`. Below the formula it must say *Expression valid*. Click **OK** (Figure 8).

@figure g_calc_pre

The new layer appears in the Layers panel (Figure 9). Bright land has a high NBR and is covered with healthy plants.

@figure g_nbr_pre

### 3.2. NBR after the fire

Open the Raster Calculator again, enter this formula and name the file `nbr_post.tif` (Figure 10):

```qgis
{{qgis.expressions.nbr_post}}
```

@figure g_calc_post

The burn is now dark in the middle of the image (Figure 11).

@figure g_nbr_post

## Step 4: Calculate delta NBR (dNBR)

Subtract the image after the fire from the image before it:

<p class="eq">dNBR = NBR before − NBR after</p>

Open the Raster Calculator, enter this formula and name the file `dnbr.tif` (Figure 12):

```qgis
{{qgis.expressions.dnbr}}
```

@figure g_calc_dnbr

In the result, bright land lost much of its NBR (Figure 13). White dots are pixels without data.

@figure g_dnbr

> **TIP:** If the burn is dark and not bright, you have swapped the two layers.

## Step 5: Clip the image

Land outside the burn also changed a little, for example where fields dried. Cut the image to the burned area, so that only the fire is measured.

Choose **Layer → Add Layer → Add Vector Layer** and add `qgis/results/outline.gpkg`. The layer is called `outline` (Figure 14; here drawn in yellow without a fill).

@figure g_outline

This outline is provisional. [Notebook 01](notebook-01.html#draw-the-burned-area) shows how it was made, and how to make one for another fire. If your office has a mapped perimeter, use that one.

Choose **Raster → Extraction → Clip Raster by Mask Layer** (Figure 15).

@figure g_menu_clip

Set the window as in Figure 16:

1. **Input layer:** `dnbr`
2. **Mask layer:** `outline`
3. **Assign a specified NoData value:** `-9999`
4. Tick **Match the extent of the clipped raster** and **Keep resolution of input raster**.
5. Scroll down and save the result as `dnbr_burn.tif`.

@figure g_clip

Click **Run**. If the new layer has another name, rename it to `dnbr_burn` (Figure 17).

@figure g_clipped

## Step 6: Set the severity classes

The United States Geological Survey (USGS) proposed these limits for dNBR:

| Value | Class | dNBR |
|---|---|---|
| 0 | Unburned | below 0.10 |
| 1 | Low | 0.10 to below 0.27 |
| 2 | Moderate-low | 0.27 to below 0.44 |
| 3 | Moderate-high | 0.44 to below 0.66 |
| 4 | High | 0.66 and above |

They come from forests in North America and are **not calibrated for Bhutan**.

### 6.1. Open the tool

Choose **Processing → Toolbox**, type `reclassify by table` in the search box and double-click the tool (Figure 18).

@figure g_toolbox

### 6.2. Enter the limits

Choose `dnbr_burn` as the raster layer. Click **…** next to **Reclassification table**. Click **Add Row** until you have five rows, type the numbers of Figure 19, and click **OK**.

@figure g_table

### 6.3. Run the tool

Open **Advanced Parameters** and set them as in Figure 20:

1. **Output NoData value:** `255`
2. **Range boundaries:** `min <= value < max`
3. Tick **Use NoData when no range matches value**.
4. **Output data type:** `Byte`
5. Save the result as `severity_burn.tif`.

@figure g_reclassify

Click **Run**, and rename the new layer to `severity_burn` if needed.

### 6.4. Colour the classes

Double-click `severity_burn` and open **Symbology**. Choose **Paletted/Unique values** and click **Classify**. Double-click each colour and label to change them as in Figure 21.

@figure g_palette

> **TIP:** For the same colours in one step, choose **Style → Load Style** at the bottom of the window and select `qgis/styles/burn_severity.qml`.

Switch on `post` below it. Your map should look like Figure 22.

@figure g_severity

## Step 7: Calculate the area

In the Processing Toolbox, open **Raster layer unique values report**. Choose `severity_burn` as the input layer (Figure 23). Under **Unique values table**, choose **Create Temporary Layer**, and click **Run**.

@figure g_report

Right-click the new table in the Layers panel and choose **Open Attribute Table** (Figure 24). The column `count` is the number of pixels, and `m2` is the area in square metres.

@figure g_areas

Divide `m2` by 10,000 to get hectares:

| Value | Class | Area (ha) | Share |
|---|---|---|---|
| 1 | Low | {{qgis.classes_ha.1:1}} | 78 % |
| 2 | Moderate-low | {{qgis.classes_ha.2:1}} | 18 % |
| 3 | Moderate-high | {{qgis.classes_ha.3:1}} | 4 % |
| 4 | High | {{qgis.classes_ha.4:1}} | less than 1 % |
| | **All** | **{{qgis.outline_ha:1}}** | |

Python and R give the same areas. The reported area of this fire is {{mewang.reported_ha}} ha.

## Additional: make the map

Choose **Project → New Print Layout** (Figure 25) and give it a name, for example *Mewang burn severity*.

@figure g_menu_layout

In the new window:

1. Choose **Add Item → Add Map** and draw a rectangle on the page.
2. Add a legend, a scale bar, a north arrow and a title from the same menu.
3. Select the legend. Under **Item Properties**, switch off **Auto update** and remove the layers you do not need.
4. Add a label with the dates of both images, the index, the class limits and the word **provisional**.
5. Choose **Layout → Export as PDF** or **Export as Image**.

> **TIP:** To save time, choose **Layout → Add Items from Template** and select `qgis/layouts/burn_severity_map.qpt`. Then set the map and the legend to your own layers.

Figure 26 shows the finished map.

@figure qgis_map_guide

## What the map does not tell you

- The classes are provisional. Nobody has checked this burn on the ground.
- A low class does not prove that the fire was harmless. A surface fire can burn the ground under green crowns.
- White dots are pixels the satellite did not see clearly. They are unknown and not unburned.

## If something goes wrong

| Problem | Likely cause |
|---|---|
| *Expression invalid* in the Raster Calculator | a layer has another name than in the formula |
| dNBR is empty | one NBR file is missing, or the images do not overlap |
| The burn is dark in dNBR | the two dates are swapped |
| The clipped image is empty | the outline is from another fire or in the wrong place |
| There is a class 0 inside the burn | the outline includes unburned land; this is normal with a mapped perimeter |
| The tool is not in the toolbox | clear the search box; switch on *Processing* under **Plugins → Manage and Install Plugins** |

**Next.** Make [image composites in QGIS](make-composites-in-qgis.html), or read the same analysis with explanations in [Notebook 01](notebook-01.html).

**Source.** The order of the steps follows the guide [Burn severity with QGIS (Landsat 8)](https://un-spider.org/advisory-support/recommended-practices/recommended-practice-burn-severity/Step-by-Step/QGIS) of UN-SPIDER. The text, the data and the pictures were made for Bhutan. Contains modified Copernicus Sentinel data 2023.
