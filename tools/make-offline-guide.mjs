// Make the offline copy of the five workshop pages that ships in the ZIP: a guide/ folder with the pages, the
// stylesheets, the scripts and the figures.
//   node tools/make-offline-guide.mjs <output folder>      (after npm run build; the folder is replaced)
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const out = process.argv[2];
if (!out) throw new Error("Pass the output folder.");
const root = resolve("_site");
const pages = ["index.html", "severity.html", "recovery.html", "cbi.html", "active-fire.html"];
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "assets", "participant"), { recursive: true });
for (const file of ["tokens.css", "theme.js", "participant.css", "participant.js"])
  copyFileSync(join(root, "assets", file), join(out, "assets", file));
for (const file of readdirSync(join(root, "assets", "participant")).filter((f) => /\.(png|jpg)$/.test(f)))
  copyFileSync(join(root, "assets", "participant", file), join(out, "assets", "participant", file));
for (const page of pages) {
  const html = readFileSync(join(root, page), "utf8").replace('<main id="main" class="doc">',
    '<main id="main" class="doc">\n<p class="aside">Offline copy of the workshop pages, opened from the project folder.</p>');
  for (const [, link] of html.matchAll(/\b(?:href|src)="([^"#?]+)/g))
    if (!/^https:/.test(link) && !existsSync(join(out, link)) && !pages.includes(link))
      throw new Error(`Offline link not found in ${page}: ${link}`);
  writeFileSync(join(out, page), html);
}
console.log(`Wrote the offline guide to ${out} (${pages.length} pages)`);
