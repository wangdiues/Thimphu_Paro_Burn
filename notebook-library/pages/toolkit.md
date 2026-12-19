# Toolkit download

The toolkit holds the notebooks shown in this library, the functions they call, and the two example fires with their images.

**[Download fire_toolkit_v2.0.0.zip](https://github.com/wangdiues/Thimphu_Paro_Burn/releases/download/toolkit-v2.0.0/fire_toolkit_v2.0.0.zip)** (134 MB, version 2.0.0, 19 December 2026)

1. Right-click the file, choose **Extract All** and use a short folder such as `C:\`. You then have `C:\fire_toolkit`.
2. [Install](installation.html) Python, R or QGIS.
3. Open `notebooks/notebook_basics` for the first exercise, or `qgis/Forest_Fire_Burn_Severity.qgz` in QGIS.

The notebooks have the same titles and step names as the pages here. The licence is MIT, see [Citation and licence](citation.html).

## What is not in the package

- Maps of forest type, land cover, buildings, roads and biomass. Notebook 04 skips the tables it has no map for. Add your own maps in `layers.json`.
- A Google Earth Engine account. Only notebook 00 needs one, and notebook 05 for a new fire.

## Notebooks in this library

| Notebook | Python | R | Needs Earth Engine |
|---|---|---|---|
| Beginner exercise | `notebook_basics.ipynb` | `notebook_basics.Rmd` | no |
| [00 Find and download fire scenes](notebook-00.html) | `.ipynb` | `.Rmd` | yes |
| [01 Burned area and burn severity](notebook-01.html) | `.ipynb` | `.Rmd` | no |
| [02 Random Forest classification](notebook-02.html) | `.ipynb` | `.Rmd` | no |
| [03 Validation and uncertainty](notebook-03.html) | `.ipynb` | `.Rmd` | no |
| [04 Post-fire impact assessment](notebook-04.html) | `.ipynb` | `.Rmd` | no, but it needs map layers |
| [05 Vegetation recovery](notebook-05.html) | `.ipynb` | `.Rmd` | not for Mewang; yes for a new fire |
| [06 Fire assessment report](notebook-06.html) | `.ipynb` | `.Rmd` | no |

## The QGIS folder

The folder `qgis` holds a finished project for Mewang, styles for every layer, four models, the formulas and a map page. It was made and tested with QGIS {{qgis.version}}. The [QGIS guides](qgis-guides.html) show how to use it.

## Python and R

Both versions follow the same rules. For the example fires they give the same dNBR, outline and class areas. The machine-learning models draw different random samples and differ slightly.

The notebooks are short because the repeated work sits in shared functions: `ft.` in Python and `ft_` in R. The [beginner exercise](loading-and-displaying-imagery.html) uses plain code without them.

## How these pages were made

1. The notebooks were run for the Mewang fire, and so was the beginner exercise.
2. A script copied the text, code, tables and figures into this site. It stops if the code that ran is not the code in the notebook.
3. The site test compares every code block with the notebook source again.

Notebooks 00 and 05 are exceptions. Their output in Python is from earlier saved runs, because the download needs an Earth Engine account. For notebooks 04 and 06 the building layer was switched off.

## Workshop package

The [workshop](../setup.html) has its own package for RStudio, with other scripts and exercises. The two are separate.
