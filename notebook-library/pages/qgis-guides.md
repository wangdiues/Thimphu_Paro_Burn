# QGIS guides

Map a burn with menus and without code. If you have not used QGIS before, read [Introduction to QGIS](introduction-to-qgis.html) first.

@list qgis

## QGIS in the notebooks

Every analysis notebook also has a QGIS tab.

| Notebook | What you do in QGIS |
|---|---|
| [00 Imagery](notebook-00.html) | choose dates, apply a mask, check the grid, show fire detections |
| [01 Burn severity](notebook-01.html) | the complete calculation, from two images to a map with areas |
| [02 Classification](notebook-02.html) | look at samples and turn a probability into a map; the training itself runs in Python or R |
| [03 Validation](notebook-03.html) | compare two maps, count votes, prepare a field check |
| [04 Impact](notebook-04.html) | overlay forest, terrain and roads |
| [05 Recovery](notebook-05.html) | compare five springs with unburned land |
| [06 Reporting](notebook-06.html) | make and export a map page |

## Ready-made files

The folder `qgis` of the toolkit holds:

- `Forest_Fire_Burn_Severity.qgz`, the finished project of Notebook 01
- `styles`, colours for every layer
- `models`, four tools that repeat several steps in one click
- `expressions`, the formulas for the Raster Calculator
- `layouts`, the map page
