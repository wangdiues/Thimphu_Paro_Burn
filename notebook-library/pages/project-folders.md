# Understanding the project folders

**Objective.** Know where the images, the notebooks and the results are, and which files you may change.

## The main folder

```text
fire_toolkit/
  notebooks/      the lessons: .ipynb for Python, .Rmd for R
  qgis/           the QGIS project, styles, models and map page
  fires/          one folder for each fire
  python/  R/     the functions that the notebooks call
  docs/           detailed guides
  layers.json     the list of your own maps, for Notebook 04
```

## The folder of a fire

```text
fires/MEWANG_2023/
  config.json     place, dates and settings
  raw/            images, masks and terrain
  hotspots/       active-fire detections
  processed/      images prepared for the recovery lesson
  reference/      outlines made by others, for comparison
  outputs/        everything the notebooks make
    maps/  gis/   rasters and vector layers
    tables/       results as .csv
    figures/      pictures
    reports/      the report of Notebook 06
```

## File names

A name tells you what is inside: `MEWANG_2023_pre_20230203_masked.tif`

| Part | Meaning |
|---|---|
| `MEWANG_2023` | the fire |
| `pre` | before the fire; `post` is after it |
| `20230203` | date of the image: 3 February 2023 |
| `masked` | hidden pixels are removed |
| `.tif` | GeoTIFF, an image that knows its place on the Earth |

| Ending | What it is | Opens in |
|---|---|---|
| `.ipynb` | Jupyter notebook | Jupyter, VS Code |
| `.Rmd` | R Markdown notebook | RStudio |
| `.qgz` | QGIS project | QGIS |
| `.tif` | raster | QGIS, Python, R |
| `.gpkg` | vector layers | QGIS, Python, R |
| `.csv` | table | any program for tables |
| `.json` | settings | a text editor |

## The bands in an image

Every prepared image holds six bands in this order. The numbers are reflectance × 10,000, and 0 means *no data*.

| Band | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Light | blue | green | red | NIR | SWIR1 | SWIR2 |

## What you may change

| Folder | Rule |
|---|---|
| `raw/` | never change these files; they are the evidence |
| `config.json` | change settings here, and write down why |
| `outputs/` | the notebooks write here again at every run; copy what you want to keep |
| your own folder | save your QGIS results here |

> Do not share `local_settings.json`, planned field points, or maps that show homes.

## Use another fire

Copy `fires/_TEMPLATE`, give it a new name, and fill in `config.json`. Then change only `FIRE_ID` in Python or `fire_id` in R. [Notebook 00](notebook-00.html) fetches the images.

**Next.** Open your tool: [Jupyter](introduction-to-jupyter.html), [R Markdown](introduction-to-r-markdown.html) or [QGIS](introduction-to-qgis.html).
