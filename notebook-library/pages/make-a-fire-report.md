# Make a fire report

**Task.** Put all results of a fire into one report that other people can read.

## Before you start

Run at least notebook 01 for the fire. Every other notebook fills more sections. A section without results says why it is missing.

## Run it

- **Python:** the notebook writes the report as HTML, PDF and Excel to `fires/<FIRE_ID>/outputs/reports`.
- **R:** the notebook *is* the report. Choose **Knit** in RStudio. The code below makes its first section, and the others follow the same pattern.

@code 06 py=c02 r=summary

You can also make the Python report without opening a notebook:

```bash
python python/run_fire.py MEWANG_2023 --steps 06
```

The PDF needs Google Chrome or Microsoft Edge.

## Write numbers that cannot be misread

| Weak | Better |
|---|---|
| Burned area: 153 ha | Provisional outline: {{mewang.outline_ha}} ha; other methods give 75 to 223 ha |
| High severity: 0.4 ha | High dNBR class (0.66 and above): 0.4 ha, not checked in the field |

## Check before you share it

- Does a yellow box say that results were made with other settings? Run the steps it names again.
- Are there homes or planned field points in the maps, tables or file lists? Take them out of a public report.
- Does the report still say *provisional* and *not validated*?
- Add the name of the person who checked it, and the date.

To make a single map page instead, use [QGIS](burn-severity-in-qgis.html#additional-make-the-map).
