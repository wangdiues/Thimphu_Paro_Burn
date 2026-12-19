# About the archived workshop

The earlier workshop maps **many fires** in Paro and Thimphu together, in RStudio. Its five pages are kept as they were, with their scripts, results and downloads. The current lessons follow **one fire**, Mewang 2023, and do not need the workshop.

| Page | Subject |
|---|---|
| [1. Setup](../setup.html) | install R, download and check the project |
| [2. Severity](../severity.html) | burn severity of many fires |
| [3. Recovery](../recovery.html) | regrowth after many fires |
| [4. CBI](../cbi.html) | field plots |
| [5. Active fire](../active-fire.html) | images while a fire burns |

## Which part do I need?

| You want to | Go to |
|---|---|
| attend the workshop and work through the practicals in RStudio | [Workshop](../setup.html) |
| learn the basic ideas first | [Your first calculation](beginners-guide.html) |
| map **one fire** in Python or R, step by step | [Notebook 01](notebook-01.html) |
| map a fire **without code** | [QGIS guide](burn-severity-in-qgis.html) |
| map **many fires** in Paro and Thimphu together | [Workshop: Severity](../severity.html) |

## Follow both together

| Workshop page | Read first | Go further |
|---|---|---|
| [1. Setup](../setup.html) | [Introduction to burn severity](introduction-to-burn-severity.html) | [Introduction to R Markdown](introduction-to-r-markdown.html) |
| [2. Severity](../severity.html) | [Calculating dNBR](calculating-dnbr.html) | [RdNBR and RBR](method-rdnbr-rbr.html) and [notebook 01](notebook-01.html) |
| [3. Recovery](../recovery.html) | [Calculating NBR](calculating-nbr.html) | [Notebook 05, vegetation recovery](notebook-05.html) |
| [4. CBI](../cbi.html) | [Severity classes](method-severity-classes.html) | [Accuracy and uncertainty](method-accuracy-uncertainty.html) |
| [5. Active fire](../active-fire.html) | [MODIS and VIIRS fire detections](modis-viirs-firms.html) | [Display composites](display-composites.html) |

## Why the areas differ

The two parts can give a different burned area for the same fire. Neither is a mistake. They follow different rules:

| | Workshop | Notebooks |
|---|---|---|
| Purpose | find and compare many fires | study one fire closely |
| Images | a cloud-free composite of 90 days, before and after | one image before and one after |
| “Before” | the same season one year earlier | the last clear image before the fire |
| Main index | RBR | dNBR |
| Background change | subtracted | measured, and subtracted only if you ask for it |
| Pixel | 30 m Landsat or 20 m Sentinel-2 | 10 m for the two example fires |
| Finding the burn | threshold taken from the land around the fire | dNBR of at least 0.10, or a mapped outline |
| Severity classes | 3 | 5, with *unburned* |

## The two sets of classes

| Workshop, RBR × 1,000 | Class | | Notebooks, dNBR | Class |
|---|---|---|---|---|
| below 116 | Low | | below 0.10 | Unburned |
| 116 to below 283 | Moderate | | 0.10 to below 0.27 | Low |
| 283 and above | High | | 0.27 to below 0.44 | Moderate-low |
| | | | 0.44 to below 0.66 | Moderate-high |
| | | | 0.66 and above | High |

The rows do not match each other. RBR and dNBR are different indices, so *High* in one part is not *High* in the other. The workshop also multiplies its index by 1,000.

> Both sets are **provisional**. They come from studies in other countries and have not been tested with field plots in Bhutan.

## When you report a result

- Say which part you used, with the index, the dates and the class limits.
- Do not put areas from both parts in one table without a note.
- Do not convert one set of classes into the other.
