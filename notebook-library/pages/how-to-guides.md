# How-to guides

Start with the complete notebooks, which analyse one fire from the first image to the final report. Below them are short guides for one task each, with the same code.

Choose Python or R on any page with code. The choice stays when you open another page.

## Complete notebooks

Select a title to read the notebook here, with explanations and the steps in QGIS. Select a file to download it.

| Notebook | What it does | Python | R |
|---|---|---|---|
| [00 Find and prepare satellite imagery](notebook-00.html) | Search images around a fire, choose the dates, download images and masks | [.ipynb](files/00_Find_and_Download_Fire_Scenes.ipynb) | [.Rmd](files/00_Find_and_Download_Fire_Scenes.Rmd) |
| [01 Forest fire burn severity](notebook-01.html) | Map the burned area and the severity classes | [.ipynb](files/01_Burned_Area_Indices_Change_Detection.ipynb) | [.Rmd](files/01_Burned_Area_Indices_Change_Detection.Rmd) |
| [02 Machine learning classification](notebook-02.html) | Map the burn with Random Forest and test the model | [.ipynb](files/02_Random_Forest_Burned_Area.ipynb) | [.Rmd](files/02_Random_Forest_Burned_Area.Rmd) |
| [03 Validation and uncertainty](notebook-03.html) | Compare the maps and prepare a field check | [.ipynb](files/03_Validation_and_Uncertainty.ipynb) | [.Rmd](files/03_Validation_and_Uncertainty.Rmd) |
| [04 Post-fire impact assessment](notebook-04.html) | Forest, terrain, biomass and roads in the burn | [.ipynb](files/04_Post_Fire_Impact.ipynb) | [.Rmd](files/04_Post_Fire_Impact.Rmd) |
| [05 Vegetation recovery](notebook-05.html) | Follow the regrowth for several years | [.ipynb](files/05_Vegetation_Recovery.ipynb) | [.Rmd](files/05_Vegetation_Recovery.Rmd) |
| [06 Mapping and reporting](notebook-06.html) | Put all results into one report | [.ipynb](files/06_Fire_Assessment_Report.ipynb) | [.Rmd](files/06_Fire_Assessment_Report.Rmd) |

> To **run** a notebook you need the whole [toolkit](toolkit.html), because the notebooks use its functions and images. Put a downloaded file in the folder `fire_toolkit/notebooks`.

A second fire to practise on: [Gidakom 2019](gidakom-2019.html).

## Find and prepare images

- [Find satellite images for a forest fire](find-satellite-images.html)
- [Select suitable pre-fire and post-fire dates](choose-image-dates.html)
- [Apply cloud and shadow masks](apply-masks.html)
- [Check image alignment](check-image-alignment.html)
- [Display natural-colour and false-colour composites](display-composites.html)

## Measure change

- [Calculate NBR and dNBR](calculate-nbr-and-dnbr.html)
- [Calculate RdNBR and RBR](calculate-rdnbr-and-rbr.html)
- [Compare corrected and uncorrected dNBR](correct-dnbr-background.html)
- [Apply burn severity thresholds](apply-severity-thresholds.html)

## Map the burned area

- [Delineate a burned-area perimeter](delineate-a-perimeter.html)
- [Classify burned areas using Random Forest](classify-with-random-forest.html)
- [Calculate burned area in hectares](calculate-area-in-hectares.html)

## Judge and share the result

- [Compare mapping methods](compare-mapping-methods.html)
- [Assess uncertainty and map agreement](assess-uncertainty.html)
- [Export GeoTIFFs, GeoPackages and summary tables](export-results.html)

## Without code

The same tasks with menus are in the [QGIS guides](qgis-guides.html).
