// Make the offline copy of the participant guide that ships in the ZIP: a guide/ folder with the nine pages,
// the stylesheet, the script and the figures. Links to the scripts and group-work files point to their place in the
// extracted project (one folder up); links to other website pages point to the website.
//   node tools/make-offline-guide.mjs <output folder>      (after npm run build; the folder is replaced)
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const out = process.argv[2];
if (!out) throw new Error("Pass the output folder.");
const SITE = "https://wangdiues.github.io/bhutan-fire-workshops/";
const root = resolve("_site");
const pages = ["participant-guide.html", "pg-concepts.html", "pg-practical-1.html", "pg-practical-2.html", "pg-practical-3.html",
  "pg-practical-4.html", "pg-group-work.html", "pg-finish.html", "pg-reference.html"];
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "assets", "participant"), { recursive: true });
for (const file of ["tokens.css", "theme.js", "participant.css", "participant.js"]) copyFileSync(join(root, "assets", file), join(out, "assets", file));
for (const file of readdirSync(join(root, "assets", "participant")).filter((f) => /\.(png|jpg)$/.test(f)))
  copyFileSync(join(root, "assets", "participant", file), join(out, "assets", "participant", file));
for (const page of pages) {
  let html = readFileSync(join(root, page), "utf8");
  html = html.replaceAll('href="code/participant/r_studio_run/', 'href="../r_studio_run/')
    .replaceAll('href="code/participant/powershell/', 'href="../powershell/')
    .replaceAll('href="assets/participant/docs/manuscript.pdf"', 'href="../docs/manuscript/manuscript.pdf"')
    .replaceAll('href="assets/participant/docs/', 'href="../group_work/');
  html = html.replace(/href="((?:index|setup|wui|burn|downloads|facilitator)\.html)"/g, `href="${SITE}$1"`);
  html = html.replace('<main id="main" class="doc">',
    `<main id="main" class="doc">\n<p class="aside">Offline copy of the participant guide, opened from the project folder. Online: <a href="${SITE}${page}">${SITE}${page}</a></p>`);
  for (const [, link] of html.matchAll(/\b(?:href|src)="([^"#?]+)/g))
    if (!/^(https?:|\.\.\/|mailto:)/.test(link) && !existsSync(join(out, link)) && !pages.includes(link))
      throw new Error(`Offline link not found in ${page}: ${link}`);
  writeFileSync(join(out, page), html);
}
console.log(`Wrote the offline guide to ${out} (${pages.length} pages)`);
