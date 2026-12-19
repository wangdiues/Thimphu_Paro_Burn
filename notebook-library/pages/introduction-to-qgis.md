# Introduction to QGIS

**Objective.** Find your way around QGIS, open two images, calculate with them, measure an area and export a map.

QGIS is a free program for maps. You work with menus and not with code. This page gives each skill you need for the lessons, in the order in which you will use them.

## Install QGIS

1. Open [qgis.org](https://qgis.org/download/) and choose the **long-term release**. It changes less often, so the pictures in this course stay right for longer.
2. Run the installer and accept the suggested settings.
3. Start **QGIS Desktop**.

The lessons were made with QGIS {{qgis.version}}. Small differences in other versions of QGIS 3 do not matter. No plugin is needed.

## The window

@figure g_interface

| Part | What it is for |
|---|---|
| **Browser** panel | find files on your computer |
| **Layers** panel | everything in your map; the upper layer covers the lower one |
| Map | move with the hand, zoom with the mouse wheel |
| Status bar, at the bottom | position, scale and coordinate system |
| **Processing Toolbox** | all tools, with a search box |

If a panel is missing, open **View → Panels**.

## Create a project

A **project** remembers which layers you opened and how they look. It does not hold the data.

1. Choose **Project → New**.
2. Choose **Project → Save As**, and save it in your own folder.

Keep the project and the data in the same main folder. If you move only one of them, QGIS asks you where the files are.

## Load a raster

A **raster** is a picture made of pixels, such as a satellite image. Choose **Layer → Add Layer → Add Raster Layer**, click **…**, and select the file.

@figure g_menu_raster

Try it with the two Mewang images in `fires/MEWANG_2023/raw`:

| File | Name in QGIS |
|---|---|
| `MEWANG_2023_pre_20230203_masked.tif` | `pre` |
| `MEWANG_2023_post_20230213_masked.tif` | `post` |

To rename a layer, right-click it and choose **Rename Layer**.

## Load a vector

A **vector** layer holds points, lines or areas, such as fire detections, roads or a boundary. Choose **Layer → Add Layer → Add Vector Layer**, and add `qgis/results/outline.gpkg`.

Right-click the layer and choose **Open Attribute Table** to see the information behind the shapes.

## Coordinate systems

A **coordinate system** says how places on the Earth become positions on a flat map. Each has a code.

| Code | Name | Unit | Use |
|---|---|---|---|
| EPSG:4326 | WGS 84 | degrees | GPS points, fire detections |
| EPSG:32645 | UTM zone 45N | metres | areas and distances in western Bhutan |

QGIS draws layers with different systems in the right place. Many **tools** do not do this for you. Before you measure or combine layers, run **Reproject layer** so that all have the same system in metres.

The project’s own system stands at the bottom right of the window. Click it to change it.

## Explore the bands

1. Double-click `post` and open **Symbology**.
2. Set the render type to **Multiband color**, and choose band 6 for red, 4 for green and 2 for blue.

@figure g_symbology

To read the value of one pixel, choose **View → Identify Features** and click on the map.

## Calculate with bands

Choose **Raster → Raster Calculator**. A band is written as `"layer@band"`. This formula gives NBR before the fire:

```qgis
{{qgis.expressions.nbr_pre}}
```

@figure g_calc_pre

Give the result a file name and click **OK**. The text *Expression valid* must appear below the formula.

## Colours and legend

Double-click a layer and open **Symbology**:

| Render type | Use it for |
|---|---|
| Multiband color | satellite images |
| Singleband pseudocolor | one value that changes smoothly, such as dNBR |
| Paletted/Unique values | classes, such as severity |

To reuse colours, choose **Style → Load Style** and select a file from `qgis/styles`.

## Measure an area

| You have | Use |
|---|---|
| a raster with classes | **Raster layer unique values report** in the Processing Toolbox |
| areas in a vector layer | **Field Calculator** with `area(@geometry) / 10000` |

Both need a coordinate system in metres. 10,000 m² are 1 hectare.

## Create and export a map

1. Choose **Project → New Print Layout** and give it a name.
2. Choose **Add Item → Add Map** and draw a box on the page. Add a legend, a scale bar, a north arrow and a title.
3. Choose **Layout → Export as PDF** or **Export as Image**.

## Common problems

| What you see | What to do |
|---|---|
| The layer is in the list but not on the map | right-click it and choose **Zoom to Layer(s)** |
| The image is grey or black | set the bands and the brightness in **Symbology** |
| *Expression invalid* | check the layer names and the quotation marks |
| A tool is not in the toolbox | clear the search box; check that *Processing* is switched on under **Plugins → Manage and Install Plugins** |
| Two layers do not meet | one has no coordinate system, or the wrong one |

**Next.** Make [your first burn severity calculation](beginners-guide.html), and choose the QGIS tab.
