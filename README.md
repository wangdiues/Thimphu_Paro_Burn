# Forest Fire Burn Severity Mapping, Bhutan

**Site:** https://wangdiues.github.io/forest_fire_burn_severity/

Seven notebooks that map one forest fire, Mewang 2023 in Thimphu, from the first satellite image to the final report, in Python, R and QGIS. With beginner lessons, data pages, how-to guides and interactive apps. All maps are provisional: nobody has checked them on the ground. Author: Wangdi, Senior Forestry Officer, Department of Forests and Park Services (DoFPS), Bhutan. Licence: [MIT](LICENSE) for code and text; data keep the terms of their providers.

**Toolkit:** [fire_toolkit_v2.0.1.zip](https://github.com/wangdiues/forest_fire_burn_severity/releases/download/toolkit-v2.0.1/fire_toolkit_v2.0.1.zip)

## Build

```sh
npm ci
npm run build
npm test
```

Pushing to `main` builds, tests and publishes the site with GitHub Actions. `npm test` fails on broken links, code that differs from the notebooks, private text and missing accessibility basics.

## Notebook library

The site has one part, the library in `notebooks/`. Old addresses forward to a page in it: see `redirects` in `eleventy.config.mjs`.

- Page order and menu: `notebook-library/nav.mjs`. Text: `notebook-library/pages/*.md`. Builder and the `@` lines used in the text: `notebook-library/render.mjs`. Design: `notebook-library/assets/`.
- `notebook-library/files` holds the notebooks that people download from the how-to guides. Copy them from the released toolkit, without outputs that show homes.
- `notebook-library/source`, `generated` and `figures` are made by scripts. Do not edit them by hand.

To update them after the toolkit changes:

1. Run notebooks 01–04 and 06 (Mewang) and the beginner notebook (Gidakom) in Python with `jupyter nbconvert --execute`, and in R with `tools/notebooks/knit_md.R`. Notebooks 00 and 05 need Earth Engine, so their saved Python runs are used. Set `buildings` to `null` in `layers.json` first: homes must not appear on the website.
2. `python tools/notebooks/extract.py <toolkit> <python runs> <R runs>` copies text, code and output. It stops if the code that ran differs from the notebook, or if it finds private text.
3. `python tools/notebooks/make_figures.py <toolkit>` draws the remaining figures. `qgis_practice.py` does the same for the QGIS practice and needs the internet.
4. `npm run build`, then `npm test`.

Numbers written by hand in `pages/*.md` are not updated by these steps. Read the notebook and example pages again after a new run.

### The QGIS tab (notebook 01)

`@steps … @qgis … @end` in a page makes the Python, R and QGIS tabs. The formulas and areas come from `generated/qgis.json`, which QGIS itself writes:

1. `tools/notebooks/qgis_toolkit.py <fire_toolkit> build`, run with the Python of QGIS, makes `fire_toolkit/qgis/` (project, styles, models, layout, results). `check` opens a copy in another folder and runs the models again.
2. `tools/notebooks/qgis_screens.py`, run inside QGIS, takes the pictures of the windows.
3. `tools/notebooks/qgis_figures.py <pictures> <fire_toolkit>` numbers the fields and writes the figures.
4. `tools/notebooks/explore.py <fire_toolkit>` makes the data of the slider, the calculator and the threshold tool.

The pictures of the guide `burn-severity-in-qgis` come from `tools/notebooks/qgis_guide_screens.py`, run inside QGIS in two parts (`QGIS_PART=1`, then `2`). It does the whole exercise from an empty project. Check new pictures for names of disks or folders before you publish them.

### QGIS steps of the analysis notebooks

`tools/notebooks/qgis_lessons.py`, run inside QGIS, does the QGIS steps of notebooks 00 and 02 to 06 for Mewang. It writes the numbers to `notebook-library/generated/qgis_lessons.json`, which the pages read, and `check-notebooks.mjs` compares them with the toolkit.

## Credits

Two drawings (fire intensity, and reflectance) come from an earlier workshop by [Jigme Wangchuk (@jygcen05)](https://github.com/jygcen05) and [Wangdi (@wangdiues)](https://github.com/wangdiues). The MIT licence does not cover them yet. The workshop itself is no longer on this site; its packages are still under Releases.
