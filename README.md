# Forest Fire Burn Severity, Bhutan

**Site:** https://wangdiues.github.io/Thimphu_Paro_Burn/

Seven notebooks that map one forest fire, Mewang 2023 in Thimphu, from the first satellite image to the final report, in Python, R and QGIS. With beginner lessons, data pages, how-to guides and interactive apps. All maps are provisional: nobody has checked them on the ground. Author: Wangdi, Senior Forestry Officer, Department of Forests and Park Services (DoFPS), Bhutan. Licence: [MIT](LICENSE) for the code and text of the notebook library and the toolkit, not yet for the archived workshop, which has a second contributor; data keep the terms of their providers.

**Toolkit:** [fire_toolkit_v2.0.0.zip](https://github.com/wangdiues/Thimphu_Paro_Burn/releases/download/toolkit-v2.0.0/fire_toolkit_v2.0.0.zip)

## Archived workshop

The earlier five-page RStudio workshop on many fires in Paro and Thimphu is kept on the same site:

1. **Setup** (`setup.html`): download, install, routine blocks, timetable, background, data, group-work rules, troubleshooting, glossary, references
2. **Severity** (`severity.html`): Practical 1
3. **Recovery** (`recovery.html`): Practical 2
4. **CBI** (`cbi.html`): Practical 3
5. **Active fire** (`active-fire.html`): Practical 4, then the wrap-up (progress, record of completion, feedback)

The practicals use five stages. **Understand** introduces the science. **Learn** covers methods and inputs. **Execute** presents Blocks 01–09 in order. **Generate** covers saving and checking outputs in Blocks 10 and 11. **Interpret** links results to figures, tables, and management questions. Each complete script is at the end.

`participant-guide.html` only redirects to page 1 (the old address printed in the ZIP).

## Reading the satellite results

From the [workshop background and theory](participant-data/concepts.md)

> Satellites measure **spectral change**: how much the light reflected from the land changed.

## Build

```sh
npm ci
npm run build
npm test
```

Pushing to `main` builds, tests and publishes the site with GitHub Actions.

`npm test` fails on any page other than the five, on any link other than the five pages, same-page anchors, figure enlargements, the release ZIP and the R / RStudio installers, on scripts that differ from the ZIP, and on missing accessibility basics.

To test CBI and Active Fire, use `node tools/check-site.mjs _site --field-fire-payload <file>` to export the exact **Copy block** payloads. Copy `scripts/test_field_fire_blocks.R` into `scripts/` in a disposable workshop project with the Practical 01 prerequisites. From that project, run `Rscript scripts/test_field_fire_blocks.R <file> <cbi|active-fire> fresh` with each topic’s generated outputs absent. Run again with `cached` to check result reuse. A fixture with the Severity GeoPackage absent can use `missing` to check the prerequisite error.

For an end-to-end run, check the guide extracted from the workshop ZIP with `node tools/check-site.mjs <extracted-guide> --offline --workshop-payload <workshop.json> --recovery-payload <recovery.json> --field-fire-payload <field-fire.json>`. In the disposable extraction, move the three result summaries for Severity, CBI, and Active Fire and their output folders out of the project to trigger fresh runs. Run `Rscript scripts/test_severity_blocks.R <workshop.json> fresh`, then `Rscript scripts/test_recovery_blocks.R <recovery.json>`, then the CBI and Active Fire tests in `fresh` mode.

`npm test` also runs `tools/check-notebooks.mjs` for the notebook library below.

## Notebook library

`notebooks/` is the second part of this site, a library, *Forest Fire Burn Severity*, with 61 pages. It is online only: the offline guide leaves out its links. It uses the workshop colours and the same theme setting. `pages/workshop-and-notebooks.md` explains why the two parts map fires differently; update it when either method changes.

- Page order and menu: `notebook-library/nav.mjs`. Text: `notebook-library/pages/*.md`. Builder and the `@` lines used in the text: `notebook-library/render.mjs`. Design: `notebook-library/assets/`.
- `notebook-library/source`, `generated` and `figures` are made by scripts. Do not edit them by hand.

To update them after the toolkit changes:

1. Run notebooks 01–04 and 06 (Mewang) and the beginner notebook (Gidakom) in Python with `jupyter nbconvert --execute`, and in R with `tools/notebooks/knit_md.R`. Notebooks 00 and 05 need Earth Engine, so their saved Python runs are used. Set `buildings` to `null` in `layers.json` first: homes must not appear on the website.
2. `python tools/notebooks/extract.py <toolkit> <python runs> <R runs>` copies text, code and output. It stops if the code that ran differs from the notebook, or if it finds private text.
3. `python tools/notebooks/make_figures.py <toolkit>` draws the remaining figures. `qgis_practice.py` does the same for the QGIS practice and needs the internet.
4. `npm run build`, then `npm test`.

Numbers written by hand in `pages/*.md` are not updated by these steps. Read the notebook and example pages again after a new run.

## Where the content comes from

- Scripts, Console output, captions and figures: synced from the package with `node tools/sync-participant.mjs <package or extracted project>` (after `Rscript scripts/capture_block_outputs.R <extracted project>` in the package).
- Concepts: `participant-data/concepts.md`, cut into its numbered sections; `participant-config.mjs` (`PAGES`, `SETUP`) says which section goes on which page, and the build fails if a section is on no page.
- Block notes: `participant.mjs` and `participant-notes.mjs`. Outcomes, quick checks, recaps, glossary and feedback questions: `participant-learning.mjs` (set `feedback.url` to use an online form).
- Colours and themes: `src/assets/tokens.css`; theme switch `src/assets/theme.js`.
- CBI and Active Fire result tables: run `Rscript web/site/tools/export-field-fire-tables.R` from the analysis project after both analyses complete.

## Offline copy and release

1. `node tools/make-offline-guide.mjs <staging-folder> --version X.Y.Z`, then `node tools/check-site.mjs <staging-folder> --offline`.
2. From the analysis project, build the archive with `python -I scripts/make_participant_zip.py --guide-dir <staging-folder> --version X.Y.Z`.
3. Upload the ZIP to the GitHub Release `workshop-vX.Y.Z` and set `release` in `participant.mjs`.

## Contributors

Workshop development by [Jigme Wangchuk (@jygcen05)](https://github.com/jygcen05) and [Wangdi (@wangdiues)](https://github.com/wangdiues).

### The QGIS tab (notebook 01)

`@steps … @qgis … @end` in a page makes the Python, R and QGIS tabs. The formulas and areas come from `generated/qgis.json`, which QGIS itself writes:

1. `tools/notebooks/qgis_toolkit.py <fire_toolkit> build`, run with the Python of QGIS, makes `fire_toolkit/qgis/` (project, styles, models, layout, results). `check` opens a copy in another folder and runs the models again.
2. `tools/notebooks/qgis_screens.py`, run inside QGIS, takes the pictures of the windows.
3. `tools/notebooks/qgis_figures.py <pictures> <fire_toolkit>` numbers the fields and writes the figures.
4. `tools/notebooks/explore.py <fire_toolkit>` makes the data of the slider, the calculator and the threshold tool.

The pictures of the guide `burn-severity-in-qgis` come from `tools/notebooks/qgis_guide_screens.py`, run inside QGIS in two parts (`QGIS_PART=1`, then `2`). It does the whole exercise from an empty project. Check new pictures for names of disks or folders before you publish them.

### QGIS steps of the analysis notebooks

`tools/notebooks/qgis_lessons.py`, run inside QGIS, does the QGIS steps of notebooks 00 and 02 to 06 for Mewang. It writes the numbers to `notebook-library/generated/qgis_lessons.json`, which the pages read, and `check-notebooks.mjs` compares them with the toolkit.

### Addresses of the workshop pages

The first workshop page is now `setup.html`. `index.html` opens the main site. The offline guide in the ZIP still starts with `index.html`.
