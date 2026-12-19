# Mapping and reporting

## Background

### What a burn map must show

| Part | Why |
|---|---|
| Title with place and date | without them the map cannot be used later |
| Status, here **provisional** | the reader must know that nobody has checked it |
| Legend with the class limits | *high* means nothing without its limit |
| Scale bar and north arrow | to judge size and direction |
| Sources and image dates | so that others can repeat the work |
| Coordinate system | to place the map on others |

**Colours.** Go from light to dark as severity rises. Do not let red and green be the only difference: some people cannot tell them apart. Show *no data* in a colour that is not a class.

## Description

Put the results into a map and a report that other people can read, trust and use.

@figure report_first_page

You will learn to:

- design a map with a clear legend, scale and sources
- write tables that cannot be misread
- connect the result with management, without saying more than you know
- make a report as HTML, PDF and Excel, or a map page in QGIS

The notebook contains the following steps:

1. [Make the map and the report](#make-the-map-and-the-report)
2. [Write clear tables](#write-clear-tables)
3. [Explain the result to managers](#explain-the-result-to-managers)
4. [Check before you share](#check-before-you-share)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

- Finish [Notebook 01](notebook-01.html) at least. The other notebooks fill further sections.
- Python and R need Google Chrome or Microsoft Edge to make the PDF.

### Load packages and data

@steps
@cell 06 py=c01 r=setup,stale
@qgis
1. Open `qgis/Forest_Fire_Burn_Severity.qgz`. It holds the images and all results of Notebook 01.
2. Switch on `outline`, `severity_outline` and `post`.
3. Open **Properties → Symbology** of `severity_outline` and check the colours. They are saved in `qgis/styles/burn_severity.qml`.

@figure g_severity
@end

## Make the map and the report

Python and R write one report from the saved results of all notebooks. A section without results says why it is missing. Nothing new is calculated.

@steps
@cell 06 py=c02,c03 r=summary,incident,images,before,hotspots,area,severity,ml,validation,forest,biomass,exposure,recovery,restoration,missing
@qgis
1. Choose **Project → Layout Manager**, select **Burn severity map** and click **Show**.
2. Click the map. Under **Item Properties** you can change its scale and extent.
3. Click the legend. Switch off **Auto update**, then rename or remove entries.
4. To add a table of areas, choose **Add Item → Add Attribute Table** and draw a box. Select the table you made with **Raster layer unique values report**.
5. Change the title, the dates and the sources for your fire. Keep the word *provisional*.
6. Choose **Layout → Export as PDF**.

@figure qgis_layout

@figure qgis_map

**Share the layers.** Run **Package layers** to put the outline and other vector layers into one GeoPackage. Send the class limits with them.
@end

> The Python notebook writes the report to a file and shows only the list of files. The R notebook *is* the report, so its tables appear here. Its figures are those of the other notebooks and are not repeated.

## Write clear tables

| Weak | Better |
|---|---|
| Burned area: 153 ha | Provisional outline: {{mewang.outline_ha}} ha; other methods give 75 to 223 ha |
| High severity: 0.4 ha | High dNBR class (0.66 and above): 0.4 ha, not checked in the field |
| Accuracy: 79 % | Agreement with a satellite-derived outline: F1 = 0.79 |

Give the unit, the method and the status in the same table as the number. People copy tables without the text around them.

@quiz nb06_words

## Explain the result to managers

| The map can help to | The map cannot |
|---|---|
| decide where a field team goes first | replace the field visit |
| show steep burned slopes above roads and streams | predict a landslide |
| plan where to follow regrowth | say that a forest has recovered |
| compare fires mapped with the **same** rules | settle a claim for damage or compensation |

For Mewang you could write:

> *The satellite images show a change that matches a fire on 12 February 2023 over about 153 ha in Mewang gewog. Most of the change was weak. The strongest change lies along the middle of the main burn. About a third of the area is steeper than 30°. We suggest visiting the strongly changed and the steep places first, before the monsoon. The map is provisional.*

## Check before you share

- Read the list of missing sections.
- Check the maps and tables for information that should not be public, such as homes or planned field points.
- Keep the word *provisional* and the validation status.
- Add the name of the person who checked the report, and the date.

## Read the report

For Mewang the summary says three things that belong together: the outline covers {{mewang.outline_ha}} ha, other methods give 75 to 223 ha, and the map is not validated.

The R report prints the outline as 153.0 ha, because it adds up class areas that were already rounded.

## Try it yourself

Show your map to someone who was not in the course. Ask: *Where did it burn most? How sure is this?* If they cannot answer within a minute, change the map.

## Common mistakes

| What you see | Likely cause |
|---|---|
| The legend shows every layer of the project | **Auto update** is still on |
| The scale bar has odd numbers | set a fixed width, for example 500 m |
| The report warns about old results | you changed a setting; run the earlier notebooks again |
| The PDF is missing | no Chrome or Edge was found; open the HTML report and print it |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- A tidy report does not make the results more certain.
- The building layer was switched off for this page, as in [Notebook 04](notebook-04.html).

### References

The map template and the styles are used in [Burn severity with QGIS](burn-severity-in-qgis.html#additional-make-the-map). For data credits see [Citation and licence](citation.html).

**You have reached the end of the analysis.** Try it on [a second fire](gidakom-2019.html), or look up a single task in the how-to guides for [Python and R](how-to-guides.html) or [QGIS](qgis-guides.html).
