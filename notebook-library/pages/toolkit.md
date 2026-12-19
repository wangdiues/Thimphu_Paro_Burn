# Toolkit download

The toolkit holds the notebooks shown in this library, the functions they call, and the two example fires with their images.

> **Not released yet.** There is no download at present. The link to the checked package will be placed here when it is released.

## Notebooks in this library

| Notebook | Python | R | Needs Earth Engine |
|---|---|---|---|
| Beginner exercise | `notebook_basics.ipynb` | `notebook_basics.Rmd` | no |
| [00 Find and download fire scenes](notebook-00.html) | `.ipynb` | `.Rmd` | yes |
| [01 Burned area and burn severity](notebook-01.html) | `.ipynb` | `.Rmd` | no |
| [02 Random Forest classification](notebook-02.html) | `.ipynb` | `.Rmd` | no |
| [03 Validation and uncertainty](notebook-03.html) | `.ipynb` | `.Rmd` | no |
| [04 Post-fire impact assessment](notebook-04.html) | `.ipynb` | `.Rmd` | no, but it needs map layers |
| [05 Vegetation recovery](notebook-05.html) | `.ipynb` | `.Rmd` | for the first download |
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
