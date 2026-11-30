import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";

const root = resolve(process.argv[2] || "_site");
const files = readdirSync(root, { recursive: true }).filter((file) => statSync(resolve(root, file)).isFile());
const posix = (file) => file.replaceAll("\\", "/");
const html = files.filter((file) => file.endsWith(".html"));
const coursePages = ["wui.html", "burn.html"];
const guidePages = ["participant-guide.html", "pg-concepts.html", "pg-practical-1.html", "pg-practical-2.html",
  "pg-practical-3.html", "pg-practical-4.html", "pg-group-work.html", "pg-finish.html", "pg-reference.html"];
if (html.length !== 15 || !html.includes("facilitator.html") || !coursePages.every((page) => html.includes(page)) || !guidePages.every((page) => html.includes(page)))
  throw new Error(`Expected the home, setup, downloads, organisers, two workshop pages and nine participant-guide pages. Found ${html.length} pages.`);

const decode = (text) => text?.replace(/<[^>]+>/g, "").replace(/&(amp|quot|lt|gt|#\d+);/g, (_, entity) =>
  entity.startsWith("#") ? String.fromCodePoint(Number(entity.slice(1))) :
    ({ amp: "&", quot: '"', lt: "<", gt: ">" })[entity]);
const same = (shown, code) => shown?.replaceAll("\r\n", "\n") === code.replaceAll("\r\n", "\n");
const shownCode = (content, id) =>
  decode(content?.match(new RegExp(`<code id="${id}">([\\s\\S]*?)</code>`))?.[1]);

// Course pages: every practical script appears in full on its workshop page.
const practicals = files.filter((file) => /^code[\\/](wui|burn)[\\/].*practical-.*\.R$/.test(file));
if (practicals.length !== 8) throw new Error("Expected one practical per output folder.");
for (const path of practicals) {
  const [, course, name] = /code[\\/](wui|burn)[\\/]r_studio_run[\\/](practical-.*)\.R$/.exec(path);
  const content = readFileSync(resolve(root, `${course}.html`), "utf8");
  const code = readFileSync(resolve(root, path), "utf8");
  const id = "code-" + name;
  if (!same(shownCode(content, id), code) || !content.includes(`data-copy="${id}"`) ||
      (code.match(/^# Block \d{2}/gm) || []).length !== 10)
    throw new Error("The workshop page must contain the full, matching ten-block script: " + path);
}

// Participant guide: each practical page shows its concept walk-through and practical in full, identical to the ZIP
// copies, with every block, an output explanation for every block that prints, and navigation for every block.
const pageText = (name) => readFileSync(resolve(root, name), "utf8");
const guide = guidePages.map(pageText).join("\n");
const guideScripts = files.filter((file) => /^code[\\/]participant[\\/]r_studio_run[\\/]practical-0[1-4]-[a-z-]+\.R$/.test(file)).sort();
const conceptScripts = files.filter((file) => /^code[\\/]participant[\\/]r_studio_run[\\/]concepts-0[1-4]-[a-z-]+\.R$/.test(file)).sort();
if (guideScripts.length !== 4 || conceptScripts.length !== 4) throw new Error("Expected four practicals and four concept walk-throughs.");
guideScripts.forEach((path, index) => {
  const n = index + 1;
  const page = pageText(`pg-practical-${n}.html`);
  for (const [script, id] of [[path, `full-practical-${n}`], [conceptScripts[index], `full-practical-${n}-concepts`]]) {
    const code = readFileSync(resolve(root, script), "utf8");
    if (!same(shownCode(page, id), code) || !page.includes(`data-copy="${id}"`))
      throw new Error(`pg-practical-${n}.html must show the full, matching script: ${script}`);
  }
  const code = readFileSync(resolve(root, path), "utf8");
  if ((code.match(/^# Block \d{2}: .+ ----$/gm) || []).length !== 10) throw new Error("Expected 10 blocks in " + path);
  for (let b = 1; b <= 10; b++)
    if (!page.includes(`id="practical-${n}-b${String(b).padStart(2, "0")}"`)) throw new Error(`Missing block ${b} on pg-practical-${n}.html`);
  const blocks = (page.match(/<article class="blk/g) || []).length;
  if ((page.match(/class="blk-nav"/g) || []).length !== blocks) throw new Error(`Every block needs navigation on pg-practical-${n}.html`);
  if ((page.match(/data-copy-text=/g) || []).length !== blocks) throw new Error(`Every block needs a copy button on pg-practical-${n}.html`);
});
for (const path of files.filter((file) => /^code[\\/]participant[\\/]/.test(file))) {
  const code = readFileSync(resolve(root, path), "utf8");
  if (/[A-Z]:[\\/](?!forest_fire_thimphu_paro|Program Files|path)/.test(code.replace(/^#.*$/gm, "")))
    throw new Error("Absolute path in a participant script: " + path);
}
// Every block is taught in four stages: Concept, Code and explanation, Run it, Interpret the result.
for (let n = 1; n <= 4; n++) {
  const page = pageText(`pg-practical-${n}.html`);
  const blocks = (page.match(/<article class="blk/g) || []).length;
  for (const stage of [1, 2, 3, 4])
    if ((page.match(new RegExp(`class="st st-${stage}"`, "g")) || []).length !== blocks)
      throw new Error(`Every block on pg-practical-${n}.html needs stage ${stage}`);
}

// Learning layer: every practical opens with its figure and outcomes and ends with a quick check (one right answer per
// question, with a reason) and a recap.
for (let n = 1; n <= 4; n++) {
  const page = pageText(`pg-practical-${n}.html`);
  for (const id of [`practical-${n}-check`, `practical-${n}-recap`])
    if (!page.includes(`id="${id}"`)) throw new Error(`Missing ${id} on pg-practical-${n}.html`);
  if (!page.includes('class="p-hero"')) throw new Error(`Missing opening figure on pg-practical-${n}.html`);
  const items = [...page.matchAll(/<fieldset class="qz"[\s\S]*?<\/fieldset>/g)].map((m) => m[0]);
  if (items.length < 3) throw new Error(`Expected at least three quick-check questions on pg-practical-${n}.html`);
  for (const body of items)
    if ((body.match(/ data-ok/g) || []).length !== 1 || !body.includes('class="qz-why"')) throw new Error(`A quick-check question on pg-practical-${n}.html needs one right answer and a reason`);
}
if (!pageText("pg-finish.html").includes("data-count-ids")) throw new Error("The Finish page must show progress.");
if (/FACILITATOR_ANSWERS[\s\S]{0,40}(Q\d|Answer:)/.test(guide)) throw new Error("Facilitator answers must not be published.");
// Accessibility basics on every page: language, a title, a skip link, the theme switch, and alt text on every image.
for (const page of html) {
  const content = pageText(page);
  if (!/<html lang="en">/.test(content) || !/<title>[^<]+<\/title>/.test(content) || !content.includes('class="skip"'))
    throw new Error("Page needs lang, title and skip link: " + page);
  if (!content.includes("data-theme-toggle") || !content.includes("assets/tokens.css")) throw new Error("Page needs the shared tokens and theme switch: " + page);
  for (const [img] of content.matchAll(/<img[^>]*>/g)) if (!/\salt="/.test(img)) throw new Error(`Image without alt in ${page}: ${img.slice(0, 80)}`);
}
if (!/id="powershell"[^>]*>[\s\S]*?not used in the workshop sessions/.test(pageText("pg-reference.html")))
  throw new Error("The PowerShell section must say it is not used in the workshop sessions.");
if (!/https:\/\/github\.com\/wangdiues\/bhutan-fire-workshops\/releases\/(latest|download\/)/.test(pageText("participant-guide.html")))
  throw new Error("The Start page must link to the GitHub Release.");
for (const [page, id] of [["participant-guide.html", "get"], ["participant-guide.html", "setup"], ["participant-guide.html", "routine"],
  ["participant-guide.html", "timetable"], ["pg-concepts.html", "part-4"], ["pg-group-work.html", "example"], ["pg-reference.html", "help"],
  ["pg-reference.html", "glossary"]])
  if (!pageText(page).includes(`id="${id}"`)) throw new Error(`Missing section ${id} on ${page}`);
for (const page of guidePages)
  if (/href="(setup|downloads|wui|burn)\.html"/.test(pageText(page))) throw new Error("Guide pages must not link to the older workshop pages: " + page);

// Published scripts: setup and practicals of the two course pages, plus the participant guide's scripts.
const scripts = files.filter((file) => /\.(R|ps1)$/.test(file) && !/^examples[\\/]/.test(file));
for (const file of scripts)
  if (!/^code[\\/](wui|burn)[\\/]r_studio_run[\\/](00_setup|practical-\d{2}-[a-z-]+)\.R$/.test(file) &&
      !/^code[\\/]participant[\\/](r_studio_run[\\/](00_install_packages|00_check_project|practical-\d{2}-[a-z-]+|concepts-\d{2}-[a-z-]+)\.R|powershell[\\/]run_practicals\.ps1)$/.test(file))
    throw new Error("Unexpected published script: " + file);
if (scripts.length !== 21) throw new Error(`Expected 21 published scripts. Found ${scripts.length}.`);

for (const page of coursePages) {
  const content = readFileSync(resolve(root, page), "utf8");
  for (let part = 1; part <= 8; part++)
    if (!content.includes(`id="part-${part}"`)) throw new Error(`Missing part ${part} in ${page}`);
}

for (const file of files) {
  const path = resolve(root, file);
  const ext = extname(file);
  const p = posix(file);
  if (["assets/wui-demo.png", "assets/burn-demo.png"].includes(p)) continue;
  if (/^assets\/(wui|burn)\/fig_\d{2}_[a-z0-9_]+\.png$/.test(p)) continue;
  if (/^assets\/participant\/[a-z0-9_]+\.(png|jpg)$/.test(p)) continue;
  if (/^assets\/participant\/docs\/(GROUP_WORK\.pdf|REFINEMENT_TEMPLATE\.docx|manuscript\.pdf)$/.test(p)) continue;
  if (![".html", ".R", ".ps1", ".css", ".js"].includes(ext))
    throw new Error("Unexpected file in the public artifact: " + file);
  const content = readFileSync(path, "utf8");
  // Machine paths of the organiser's computer must never be published.
  if (/[A-Z]:[\\/](?:Users|20\d{2})/i.test(content)) throw new Error("Machine path: " + file);
  if (ext !== ".html") continue;
  const ids = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
  for (const [, link] of content.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (link.startsWith("https://")) continue;
    if (link.startsWith("#")) {
      if (link.length > 1 && !ids.has(link.slice(1))) throw new Error(`Broken in-page link: ${file} → ${link}`);
      continue;
    }
    const [target, anchor] = link.split(/[?#]/);
    if (link.startsWith("/") || !existsSync(resolve(dirname(path), target)))
      throw new Error(`Broken or absolute local link: ${file} → ${link}`);
    if (anchor && target.endsWith(".html") && !readFileSync(resolve(dirname(path), target), "utf8").includes(`id="${anchor}"`))
      throw new Error(`Broken link to a section: ${file} → ${link}`);
  }
}
console.log(`Verified ${html.length} pages, ${practicals.length} course practicals, ${guideScripts.length} participant practicals, ${scripts.length} scripts and all links.`);
