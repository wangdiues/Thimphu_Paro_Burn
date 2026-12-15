# Burn severity mapping workshop, Paro and Thimphu

A five-page site for the RStudio workshop on mapping forest fires in Paro and Thimphu:

1. **Setup** (`index.html`): download, install, routine blocks, timetable, background, data, group-work rules, troubleshooting, glossary, references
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
