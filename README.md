# Bhutan forest fire workshops

This repository builds the public teaching pages, annotated R scripts and synthetic examples for the two FIRE–BHUTAN workshops.

## Build and preview

```sh
npm ci
npm run build
npm test
```

Open `_site/index.html` to preview the offline site. For GitHub Pages, set **Settings → Pages → Source** to **GitHub Actions** and push to `main`. The workflow builds and checks the HTML before publishing.

## Participant materials

The organizer uploads the combined project ZIP to Google Drive and grants Viewer access to approved participants. Set `combined.url` in `src/drive-links.json` and deploy. The site and public scripts work before the restricted link is supplied.

The detailed HTML guides adapt the workshop PDFs. In the analysis workspace, regenerate their Markdown with `node scripts/prepare_workshop_guides.mjs`. Edit `practicals.mjs` for the beginner method notes and code. Run `node scripts/prepare_beginner_practicals.mjs` to write the eight complete scripts to the workshop folders, then `node scripts/prepare_training_release.mjs --combined` to sync public scripts and assemble the participant project. Include the verified site build as `lessons/` in that project when archiving for offline training.

The public repository carries teaching content, R source and reviewed figures appropriate for public use. Workshop datasets, incident identifiers and example configuration stay in the organizer’s participant package. The scientific stage scripts and reviewed results remain the baseline. The combined package also contains the approved derived NFI fuel input used by the burn fuel models. WUI fire-management figures use the existing participant-package hillshade setting for offline rendering.

## Participant guide (Paro–Thimphu forest fire mapping workshop)

`participant-guide.html` is the participant guide. It is built from the burn-severity package, so the page shows exactly the scripts and Console output that ship in the release ZIP.

1. In the package, after any change to `r_studio_run/` or the outputs, capture the block outputs from a clean copy of the ZIP:
   `Rscript scripts/capture_block_outputs.R <extracted project folder>`
2. Sync into this repo: `node tools/sync-participant.mjs "<package or extracted project folder>"`. This copies the scripts, block outputs, captions, figures and group-work files.
3. Run `npm run build` and `npm test`.
4. Make the offline copy for the ZIP: `node tools/make-offline-guide.mjs <path>/GUIDE.html`. Then build the ZIP in the package with `python -I scripts/make_participant_zip.py --guide <path>/GUIDE.html --version X.Y.Z`.
5. Publish the ZIP as a GitHub Release (tag `workshop-vX.Y.Z`) and update `release` in `participant.mjs`.

Page text that is not taken from the scripts lives in `participant.mjs` and `src/participant-guide.njk`.

## Design system and learning layer

- `src/assets/tokens.css` holds the colours, fonts and light/dark themes for every page; `src/assets/theme.js` is the Auto / Light / Dark switch in both page bars.
- `participant-learning.mjs` holds each practical's outcomes, quick-check questions (one right answer each, with the reason), five-minute recap, the glossary (Reference page and pop-up definitions) and the feedback settings. Set `feedback.url` to the organisers' form before a workshop.
- `pg-finish.html` shows each reader's progress, a printable record of completion and the feedback questions. `facilitator.html` is the organisers' page (no model answers).
- `npm test` also checks the quick checks, the Finish page, and lang, title, skip link, theme switch and alt text on every page.
