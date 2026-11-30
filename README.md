# Burn severity mapping workshop, Paro and Thimphu

A five-page site for the RStudio workshop on mapping forest fires in Paro and Thimphu:

1. **Setup** (`index.html`): download, install, routine blocks, timetable, background, data, group-work rules, troubleshooting, glossary, references
2. **Severity** (`severity.html`): Practical 1
3. **Recovery** (`recovery.html`): Practical 2
4. **CBI** (`cbi.html`): Practical 3
5. **Active fire** (`active-fire.html`): Practical 4, then the wrap-up (progress, record of completion, feedback)

Pages 2-5 each follow six stages: **1 Understand** (concepts, equations, worked examples, assumptions), **2 Learn** (inputs, method, parameters, R functions, every block explained), **3 Execute** (copy the complete script and run it), **4 Generate** (Block 10: the participant's own CSV, Excel, figure and map files), **5 Verify** (Block 11: MATCH / DIFFERS against the reference results, plus the figure comparison), **6 Interpret** (results, key findings, management implications, limitations, questions, quick check, group task). Stage content: `participant-stages.mjs`.

`participant-guide.html` only redirects to page 1 (the old address printed in the ZIP).

## Build

```sh
npm ci
npm run build
npm test
```

Pushing to `main` builds, tests and publishes the site with GitHub Actions.

`npm test` fails on any page other than the five, on any link other than the five pages, same-page anchors, figure enlargements, the release ZIP and the R / RStudio installers, on scripts that differ from the ZIP, and on missing accessibility basics.

## Where the content comes from

- Scripts, Console output, captions and figures: synced from the package with `node tools/sync-participant.mjs <package or extracted project>` (after `Rscript scripts/capture_block_outputs.R <extracted project>` in the package).
- Concepts: `participant-data/concepts.md`, cut into its numbered sections; `participant-config.mjs` (`PAGES`, `SETUP`) says which section goes on which page, and the build fails if a section is on no page.
- Block notes: `participant.mjs` and `participant-notes.mjs`. Outcomes, quick checks, recaps, glossary and feedback questions: `participant-learning.mjs` (set `feedback.url` to use an online form).
- Colours and themes: `src/assets/tokens.css`; theme switch `src/assets/theme.js`.

## Offline copy and release

1. `node tools/make-offline-guide.mjs ../guide` (the five pages for the ZIP), then `node tools/check-site.mjs ../guide --offline`.
2. In the package: `python -I scripts/make_participant_zip.py --guide-dir web/guide --version X.Y.Z`.
3. Upload the ZIP to the GitHub Release `workshop-vX.Y.Z` and set `release` in `participant.mjs`.
