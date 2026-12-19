// Checks the notebook library (notebooks/): its pages and files, every link and anchor, the code against the notebook
// sources, the numbers, private text, and accessibility basics. Also the addresses that forward to another page, and the notebook files to download.
//   node tools/check-notebooks.mjs [built folder]       (default _site)
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, posix, resolve } from "node:path";
import { pages } from "../notebook-library/nav.mjs";
import { redirects } from "../eleventy.config.mjs";

const root = resolve(process.argv[2] || "_site"), lib = resolve(import.meta.dirname, "../notebook-library");
const fail = (m) => { throw new Error(m); };
const read = (p) => readFileSync(p, "utf8").replaceAll("\r\n", "\n");
const decode = (t) => t.replace(/<[^>]+>/g, "").replace(/&(amp|quot|lt|gt|#\d+);/g, (_, e) => e[0] === "#" ? String.fromCodePoint(+e.slice(1)) : { amp: "&", quot: '"', lt: "<", gt: ">" }[e]);

// 1. Pages and files
const files = readdirSync(resolve(root, "notebooks"), { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => statSync(resolve(root, "notebooks", f)).isFile());
// 0. Outside the library there are only forwarding pages and the theme script
for (const r of redirects) {
  if (!read(resolve(root, r.from)).includes(`url=${r.to}"`) || !existsSync(resolve(root, r.from.startsWith("notebooks/") ? "notebooks" : ".", r.to))) fail("Forwarding page is wrong: " + r.from);
}
for (const f of readdirSync(root, { recursive: true }).map((f) => f.replaceAll("\\", "/")).filter((f) => statSync(resolve(root, f)).isFile() && !f.startsWith("notebooks/")))
  if (f !== "assets/theme.js" && !redirects.some((r) => r.from === f)) fail("Unexpected published file: " + f);
const wanted = ["index.html", ...pages.map((p) => p.url)];
const html = files.filter((f) => f.endsWith(".html") && !redirects.some((r) => r.from === "notebooks/" + f));
if (new Set(wanted).size !== wanted.length || html.length !== wanted.length || !wanted.every((p) => html.includes(p))) fail("The library pages do not match notebook-library/nav.mjs");
for (const f of files)
  if (!html.includes(f) && !redirects.some((r) => r.from === "notebooks/" + f) && !/^assets\/(notebooks\.(css|js)|search-index\.js|symbol\.svg)$/.test(f) && !/^figures\/[a-z0-9_]+\.webp$/.test(f) && !/^files\/0[0-6]_[A-Za-z_]+\.(ipynb|Rmd)$/.test(f)) fail("Unexpected file in notebooks/: " + f);

// 2. Links, anchors, images, accessibility, private text
const EXTERNAL = [/^https:\/\/code\.earthengine\.google\.com\/(register)?$/, /^https:\/\/firms\.modaps\.eosdis\.nasa\.gov\//, /^https:\/\/knowledge\.dea\.ga\.gov\.au\//, /^https:\/\/un-spider\.org\//, /^https:\/\/(qgis\.org\/download|earthexplorer\.usgs\.gov|www\.geoboundaries\.org)\/$/, /^https:\/\/opensciencedata\.esa\.int\//, /^https:\/\/code\.usgs\.gov\/western-geographic-science-center-public\//,
  /^https:\/\/(colab\.research\.google\.com\/)?(github\.com|github)\/(UN-SPIDER|bcgov|sig-gis|SchmidtDSE|GeoscienceAustralia|RSPaW|ClimateMatchAcademy|ESA-EarthCODE)\//,
  /^https:\/\/worldview\.earthdata\.nasa\.gov\//, /^https:\/\/browser\.dataspace\.copernicus\.eu\//,
  /^https:\/\/github\.com\/wangdiues\/forest_fire_burn_severity\/(releases\/download\/toolkit-v[\d.]+\/fire_toolkit_v[\d.]+\.zip|blob\/main\/LICENSE)$/, /^https:\/\/wangdiues\.github\.io\/$/];
const PRIVATE = [[/[A-Z]:[\\/](?:Users|20\d\d|fire_release|Program)/i, "machine path"], [/\/(?:Users|home)\/[a-z]/i, "machine path"], [/[\w.]+@[\w-]+\.(?:com|org|bt|edu)\b/, "e-mail address"],
  [/\bee-(?!yourname)[a-z0-9]{3,}/, "Earth Engine project"], [/AIza[\w-]{20,}|map_key["'\s:=]+[0-9a-f]{20,}/i, "key"], [/buildings?_exposed|buildings \(number\)\s*\||validation_design_OFFICE_ONLY/, "restricted file"]];
const content = Object.fromEntries(html.map((p) => [p, read(resolve(root, "notebooks", p))]));
const ids = Object.fromEntries(html.map((p) => [p, [...content[p].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])]));
const titles = new Set();
for (const p of html) {
  const c = content[p];
  if (new Set(ids[p]).size !== ids[p].length) fail(`Repeated id in ${p}: ${ids[p].find((x, i) => ids[p].indexOf(x) !== i)}`);
  for (const [, link] of c.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    if (/^https:/.test(link)) { if (!EXTERNAL.some((r) => r.test(link.replaceAll("&amp;", "&")))) fail(`Link not allowed in ${p}: ${link}`); continue; }
    const [path, hash] = link.split("#"), file = path.split("?")[0];
    const target = file ? posix.normalize("notebooks/" + file) : "notebooks/" + p;
    if (target.startsWith("..") || !existsSync(resolve(root, target))) fail(`Broken link in ${p}: ${link}`);
    if (hash !== undefined) {
      const there = target.startsWith("notebooks/") ? ids[target.slice(10)] : [...read(resolve(root, target)).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      if (!there?.includes(hash)) fail(`Broken anchor in ${p}: ${link}`);
    }
  }
  const title = c.match(/<title>([^<]+)<\/title>/)?.[1];
  if (!title || titles.has(title)) fail("Missing or repeated title: " + p); titles.add(title);
  if (!/<html lang="en"/.test(c) || !c.includes('class="skip"') || !c.includes("data-theme-toggle") || !/<main id="main"/.test(c)) fail("Page needs lang, skip link, main and the theme switch: " + p);
  for (const [img] of c.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(img)) fail("Image without alt in " + p);
  for (const [, , alt] of c.matchAll(/<img src="figures\/(?!card_)([^"]+)" alt="([^"]*)"/g)) if (alt.length < 20) fail("Figure without a real description in " + p);
  const levels = [...c.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  if (levels.filter((l) => l === 1).length !== 1 || levels.some((l, i) => i && l > levels[i - 1] + 1)) fail("Heading levels are not in order in " + p);
  for (const [, attrs, inner] of c.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) if (!/aria-label=/.test(attrs) && !decode(inner).trim()) fail("Button without a name in " + p);
  if (/\{\{|\}\}|undefined<|>NaN<|\[object/.test(c.replace(/<pre[\s\S]*?<\/pre>|<div class="tbl out-t"[\s\S]*?<\/table>/g, ""))) fail("Unfinished text in " + p);
  for (const [re, what] of PRIVATE) { const m = c.match(re); if (m) fail(`Private text (${what}) in ${p}: ${m[0]}`); }
}
for (const [re, what] of PRIVATE) for (const f of readdirSync(lib, { recursive: true }).map((f) => resolve(lib, f)).filter((f) => /\.(json|ipynb|Rmd|md|py|R|mjs|js)$/.test(f)))
  if (re.test(read(f).replace(/"image\/(?:png|jpeg)": "[A-Za-z0-9+\/=\\n]+"/g, ""))) fail(`Private text (${what}) in ${f}`);   // not the picture data, which is random letters

// 3. The code on the pages is the code in the notebooks
const norm = (s) => s.replace(/^\n+|\s+$/g, "");
const source = {};
for (const f of readdirSync(resolve(lib, "source"))) {
  const t = read(resolve(lib, "source", f)), nb = f.slice(0, 2).replace("no", "basics");
  if (f.endsWith(".ipynb")) {
    const cells = JSON.parse(t).cells;
    if (cells.some((c) => c.outputs?.length)) fail("Outputs left in source " + f);
    (source[nb] ??= {}).py = cells.filter((c) => c.cell_type === "code" && c.source.join("").trim()).map((c) => norm(c.source.join("")));
  } else (source[nb] ??= {}).r = [...t.matchAll(/^```\{r[^\n]*\n([\s\S]*?)^```$/gm)].map((m) => norm(m[1]));
}
// The files to download hold the same code as the sources
for (const f of readdirSync(resolve(lib, "source")).filter((f) => /^0/.test(f))) {
  const a = read(resolve(lib, "source", f)), b = read(resolve(root, "notebooks/files", f));
  const code = (t) => f.endsWith(".Rmd") ? t : JSON.stringify(JSON.parse(t).cells.filter((c) => c.cell_type === "code").map((c) => c.source.join("")));
  if (code(a) !== code(b)) fail("The download differs from the source: " + f);
}
const boxes = (c) => [...c.matchAll(/<div class="code"(?: id="((py|r)-[^"]+)")?><div class="code-h"><span>(Python|R)<\/span>[\s\S]*?<code>([\s\S]*?)<\/code>/g)].map((m) => ({ id: m[1], lang: m[3] === "R" ? "r" : "py", code: norm(decode(m[4])) }));
let blocks = 0;
const same = (what, shown, lang, nb) => {
  if (JSON.stringify(shown) !== JSON.stringify(source[nb][lang])) fail(`${what}: the ${lang} code differs from the notebook source`);
  blocks += shown.length;
};
for (const p of pages.filter((p) => p.nb)) for (const l of ["py", "r"]) same(p.url, boxes(content[p.url]).filter((b) => b.id && b.lang === l).map((b) => b.code), l, p.nb);
const lessons = pages.filter((p) => p.basics);
for (const l of ["py", "r"]) same("The lessons", lessons.flatMap((p) => boxes(content[p.url]).filter((b) => b.id && b.lang === l).map((b) => b.code)), l, "basics");
const all = { py: Object.values(source).flatMap((s) => s.py).join("\n\n"), r: Object.values(source).flatMap((s) => s.r).join("\n\n") };
const scripts = readdirSync(resolve(lib, "snippets")).filter((f) => /\.(py|R)$/.test(f)).map((f) => norm(read(resolve(lib, "snippets", f))));
for (const p of pages.filter((p) => !p.nb && !p.basics)) for (const b of boxes(content[p.url])) {
  if (p.slug.startsWith("introduction-to-")) continue;                  // two-line examples written for the lesson
  if (!all[b.lang].includes(b.code) && !scripts.includes(b.code)) fail(`${p.url}: a ${b.lang} code block is not in any notebook`);
  blocks++;
}

// 4. The same areas everywhere: beginner exercise in Python, in R, and the toolkit's own table
const cases = JSON.parse(read(resolve(lib, "generated/cases.json"))), basics = JSON.parse(read(resolve(lib, "generated/nb_basics.json")));
const outside = (l) => basics[l].filter((b) => b.type === "code").at(-1).out.map((o) => o.text ?? "").join("").match(/^(?:Unburned|Low|Moderate|High).*$/gm).map((x) => x.match(/([\d.]+) ha$/)[1]);
const toolkit = cases.mewang.severity.filter((s) => !s.class.startsWith("Negative")).map((s) => s.ha.toFixed(1));
if (outside("py").join() !== toolkit.join() || outside("r").join() !== toolkit.join()) fail("The beginner exercise and the toolkit give different areas");
// QGIS: the same areas as Python and R for Mewang, and every formula on a page is one that was run in QGIS
const qgis = JSON.parse(read(resolve(lib, "generated/qgis.json"))), mewang = cases.mewang.severity.filter((s) => !s.class.startsWith("Negative"));
if (mewang.some((s, i) => i && Math.abs(s.ha - qgis.classes_ha[i]) > 0.1) || Math.abs(cases.mewang.outline_ha - qgis.outline_ha) > 0.1) fail("QGIS and the notebooks give different areas for Mewang");
// QGIS steps of notebooks 00 and 02 to 04: the same numbers as the toolkit, within rounding
const lessonsQ = JSON.parse(read(resolve(lib, "generated/qgis_lessons.json")));
for (const [what, a, b, tolerance] of [["masked pixels", lessonsQ.mask_check_pixels_different, 0, 0], ["Random Forest, whole box", lessonsQ.rf["50"].box, 232.8, .06], ["overlap with the outline", lessonsQ.compare.iou, .65, .005], ["2400 to 2600 m", lessonsQ.elevation["24"], 80.8, .06], ["15 to 30 degrees", lessonsQ.slope["3"], 96.2, .06], ["roads", lessonsQ.roads_km, .48, .006]])
  if (Math.abs(a - b) > tolerance) fail(`QGIS and the toolkit differ: ${what}, ${a} and ${b}`);
for (const p of html) for (const [, t] of content[p].matchAll(/<span>Raster Calculator<\/span>[\s\S]*?<code>([\s\S]*?)<\/code>/g)) if (![...Object.values(qgis.expressions), ...Object.values(lessonsQ.expressions)].includes(decode(t).trim())) fail(`${p}: a QGIS formula was not run in QGIS: ${decode(t)}`);
const limits = content["method-severity-classes.html"];
for (const t of ["Below 0.10", "0.10 to below 0.27", "0.27 to below 0.44", "0.44 to below 0.66", "0.66 and above"]) if (!limits.includes(t)) fail("Severity table is incomplete");

// 5. Every search result opens a real section, and common words find something useful
const window = {}; new Function("window", read(resolve(root, "notebooks/assets/search-index.js")))(window);
for (const e of window.NOTEBOOK_SEARCH) { const [f, h] = e.u.split("#"); if (!content[f] || (h && !ids[f].includes(h))) fail("Search points nowhere: " + e.u); }
for (const [word, page] of [["hectares", "calculate-area-in-hectares.html"], ["cloud mask", "quality-masks.html"], ["random forest", "notebook-02.html"], ["otsu", "method-otsu.html"], ["alignment", "check-image-alignment.html"], ["knit", "introduction-to-r-markdown.html"]])
  if (!window.NOTEBOOK_SEARCH.some((e) => e.u.startsWith(page) && word.split(" ").every((w) => (e.p + e.h + e.x).toLowerCase().includes(w)))) fail(`Search for "${word}" misses ${page}`);
console.log(`Verified ${html.length} library pages, ${blocks} code blocks against the notebooks, ${window.NOTEBOOK_SEARCH.length} search entries, the links, the numbers and accessibility basics.`);
