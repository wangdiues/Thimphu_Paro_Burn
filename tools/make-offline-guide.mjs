// Make the offline copy of the five workshop pages that ships in the ZIP: a guide/ folder with the pages, the
// stylesheets, the scripts and the figures.
//   node tools/make-offline-guide.mjs <output folder> [--version X.Y.Z]
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const out = process.argv[2];
if (!out) throw new Error("Pass the output folder.");
const versionFlag = process.argv.indexOf("--version");
const version = versionFlag === -1 ? null : process.argv[versionFlag + 1];
if (versionFlag !== -1 && !/^\d+\.\d+\.\d+$/.test(version ?? "")) throw new Error("Pass a workshop version such as 1.2.1.");
const root = resolve("_site");
const pages = ["index.html", "severity.html", "recovery.html", "cbi.html", "active-fire.html"];
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "assets", "participant"), { recursive: true });
for (const file of ["tokens.css", "theme.js", "participant.css", "participant.js", "stars.js", "abbr.js"])
  copyFileSync(join(root, "assets", file), join(out, "assets", file));
for (const file of readdirSync(join(root, "assets", "participant")).filter((f) => /\.(png|jpg)$/.test(f)))
  copyFileSync(join(root, "assets", "participant", file), join(out, "assets", "participant", file));
// The result downloads (tables, maps, reports) that the pages link to.
if (existsSync(join(root, "assets", "participant", "downloads")))
  cpSync(join(root, "assets", "participant", "downloads"), join(out, "assets", "participant", "downloads"), { recursive: true });
for (const page of pages) {
  // The notebook library is online only, so its link is left out.
  let html = readFileSync(join(root, page === "index.html" ? "setup.html" : page), "utf8").replace(/href="setup\.html/g, 'href="index.html').replace(/<a [^>]*data-online-only[^>]*>.*?<\/a>/g, "").replace(/<aside aria-label="About these pages"><\/aside>/, "").replace('<main id="main" class="doc">',
    '<main id="main" class="doc">\n<p class="aside">Offline copy of the workshop pages, opened from the project folder.</p>');
  if (version) {
    html = html.replace(/(RStudio practicals v)\d+\.\d+\.\d+/g, (_, prefix) => prefix + version)
      .replace(/(RStudio practicals of the workshop \(v)\d+\.\d+\.\d+/g, (_, prefix) => prefix + version);
    if (page === "index.html") {
      html = html.replace(/<li>Download <a href="https:\/\/[^"]+\/releases\/download\/[^"]+">forest_fire_thimphu_paro_v[\d.]+\.zip<\/a>\.<\/li>/,
        `<li>Use the files from your workshop package, <code>forest_fire_thimphu_paro_v${version}.zip</code>.</li>`);
    }
  }
  for (const [, link] of html.matchAll(/\b(?:href|src)="([^"#?]+)/g))
    if (!/^https:/.test(link) && !existsSync(join(out, link)) && !pages.includes(link))
      throw new Error(`Offline link not found in ${page}: ${link}`);
  writeFileSync(join(out, page), html);
}
console.log(`Wrote the offline guide to ${out} (${pages.length} pages)`);
