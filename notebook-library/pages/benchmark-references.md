# Benchmark references

Ten resources for mapping burned areas, aligning images and learning with notebooks. For a first exercise, start with the teaching notebooks.

## Mapping methods

1. **UN-SPIDER:** [Burn severity mapping](https://github.com/UN-SPIDER/burn-severity-mapping-EO). Compare dNBR classes with the Bhutan toolkit and inspect how cloud masking changes the usable area. See also the [Python notebook](https://github.com/UN-SPIDER/burn-severity-mapping-EO/blob/master/burn_severity.ipynb), [workflow image](https://github.com/UN-SPIDER/burn-severity-mapping-EO/blob/master/Burn_severity_overview.JPG) and [Python script](https://github.com/UN-SPIDER/burn-severity-mapping-EO/blob/master/burn_severity1.py).
2. **Government of British Columbia:** [Burn Severity Map](https://github.com/bcgov/burn-severity-map). Explore the BARC workflow and how a mapping service presents fire perimeters and severity classes.
3. **Spatial Informatics Group:** [RdNBR in Google Earth Engine](https://github.com/sig-gis/burn-severity-gee). Compare composite windows and see how a relative index responds when vegetation cover was sparse before the fire.
4. **Schmidt DSE / NPS:** [Automatic burn delineation](https://github.com/SchmidtDSE/burn-severity-mapping-poc). Review the use of dNBR, RdNBR and RBR to identify a burn boundary. The saved reference marks this repository as archived.
5. **Geoscience Australia:** [BurnCube time-series mapping](https://github.com/GeoscienceAustralia/burn-mapping). Explore how a series of observations can distinguish abrupt change from seasonal variation. This approach needs more than one image pair.
6. **RSPaW:** [BurnSeverity-Sentinel](https://github.com/RSPaW/BurnSeverity-Sentinel). Inspect the Sentinel workflow and follow proposed code changes in its [pull requests](https://github.com/RSPaW/BurnSeverity-Sentinel/pulls). This source was outside the original comparison.

## Image alignment

7. **USGS, Western Geographic Science Center:** [Drone and satellite image alignment](https://code.usgs.gov/western-geographic-science-center-public/burn-severity/-/blob/1.0.0/UAS_satellite_coregister.ipynb). Check whether the same landscape features occupy the same pixels before interpreting a change map. The link opens the notebook in version 1.0.0.

## Teaching notebooks

8. **Digital Earth Australia:** [Introduction to Jupyter notebooks](https://knowledge.dea.ga.gov.au/notebooks/Beginners_guide/01_Jupyter_notebooks/). Learn how to run a cell, edit text, restart a kernel and save a notebook. See also the [Beginner’s guide](https://knowledge.dea.ga.gov.au/notebooks/Beginners_guide/README/).
9. **Climatematch Academy:** [Wildfires and burnt areas](https://github.com/ClimateMatchAcademy/course-content/blob/main/projects/project-notebooks/Wildfires_and_burnt_areas.ipynb). Follow a wildfire project in Jupyter, or [open it in Google Colab](https://colab.research.google.com/github/ClimateMatchAcademy/course-content/blob/main/projects/project-notebooks/Wildfires_and_burnt_areas.ipynb).
10. **ESA EarthCODE:** [Delta NBR wildfire workflow](https://opensciencedata.esa.int/workflows/delta-nbr-workflow-example/record). Examine a Sentinel-2 training workflow and compare its 0.27 cutoff with the toolkit’s 0.10 cutoff below. See also the [tutorial repository](https://github.com/ESA-EarthCODE/bids2025-tutorial).

## Mapping rules compared

The benchmark applied selected rules to the same images and used a common cleanup step. These figures describe those tests, not full runs of the external software.

| Mapping rule | Gidakom 2019, area (ha) | Gidakom F1 | Mewang 2023, area (ha) | Mewang F1 |
|---|---|---|---|---|
| Toolkit / UN-SPIDER: dNBR ≥ 0.10 | 328.5 | 0.93 | 152.9 | 0.60 |
| BC Government | 334.4 | 0.93 | 161.7 | 0.60 |
| Schmidt DSE: automatic RBR | 245.8 | 0.88 | 237.4 | 0.51 |
| SIG: RdNBR > 69 | 588.8 | 0.65 | 179.0 | 0.46 |
| Toolkit: RBR ≥ 0.10 | 295.2 | 0.94 | 117.1 | 0.66 |
| Toolkit: corrected dNBR | 298.7 | 0.94 | 98.0 | 0.65 |
| ESA: dNBR > 0.27 | 203.9 | 0.80 | 22.9 | 0.32 |

The threshold matters. In Mewang the mapped area fell from 152.9 to 22.9 ha when the dNBR cutoff changed from ≥ 0.10 to > 0.27.

F1 measures agreement with satellite-derived outlines. A score of 1 means that the maps agree perfectly. Independent field observations are still needed to assess accuracy. The Mewang comparison outline was itself derived from RBR, which can favour methods that use that index.

A higher dNBR cutoff leaves out low-severity pixels, so a smaller area alone does not show which map is better.

> **Provisional results.** Two fires cannot establish a national threshold for Bhutan. The figures come from the benchmark of 19 December 2026 and were not rerun for this page.


## Design reference

The structure of this library follows the [notebook section of the Digital Earth Australia Knowledge Hub](https://knowledge.dea.ga.gov.au/dea-notebooks/). The text, code, images and examples here are the project’s own.

## Further reading

- [UN-SPIDER: burn severity with QGIS and Landsat 8](https://un-spider.org/advisory-support/recommended-practices/recommended-practice-burn-severity/Step-by-Step/QGIS#Step1)
- [UN-SPIDER: burn severity with Sentinel-2 in Python](https://un-spider.org/advisory-support/recommended-practices/recommended-practice-burn-severity/burn-severity-earth-engine)
- [Digital Earth Australia: burnt area mapping](https://knowledge.dea.ga.gov.au/notebooks/Real_world_examples/Burnt_area_mapping/)
