// Checks the five workshop pages (the notebook library in notebooks/ has its own check, check-notebooks.mjs): 1 Setup, 2 Severity, 3 Recovery, 4 CBI, 5 Active fire (+ the old address as a
// redirect). Fails on anything outside the burn-mapping workshop, on any link that is not allowed, on scripts that differ
// from the ZIP, and on missing accessibility basics.
//   node tools/check-site.mjs [built folder]       (default _site)
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { dataSources } from "../participant-sources.mjs";

const root = resolve(process.argv[2] || "_site");
const offline = process.argv.includes("--offline");
const scriptsDir = resolve(import.meta.dirname, "../src/code/participant/r_studio_run");
const files = readdirSync(root, { recursive: true }).filter((f) => statSync(resolve(root, f)).isFile()).map((f) => f.replaceAll("\\", "/"));
const SETUP = offline ? "index.html" : "setup.html";                  // page 1; in the offline copy it is the start page
const PAGES = [SETUP, "severity.html", "recovery.html", "cbi.html", "active-fire.html"];
const inLibrary = (f) => !offline && f.startsWith("notebooks/");
const html = files.filter((f) => f.endsWith(".html") && !inLibrary(f));
const expected = offline ? PAGES : [...PAGES, "participant-guide.html", "index.html"];
if (html.length !== expected.length || !expected.every((p) => html.includes(p)))
  throw new Error(`Expected exactly ${expected.join(", ")}. Found: ${html.join(", ")}`);
const text = (name) => readFileSync(resolve(root, name), "utf8");
if (!offline && !/url=setup\.html/.test(text("participant-guide.html"))) throw new Error("participant-guide.html must redirect to setup.html");
if (!offline && !/url=notebooks\/index\.html/.test(text("index.html"))) throw new Error("index.html must open the main site");

// Only workshop files are published.
const DOWNLOAD = /^assets\/participant\/downloads\/p0[1-4]\/[A-Za-z0-9_.-]+\.(xlsx|pdf|gpkg|json|md|csv|gpx|kml)$/;
for (const f of files) {
  if (PAGES.includes(f) || f === "participant-guide.html" || f === "index.html" || inLibrary(f)) continue;
  if (/^assets\/(tokens|participant)\.css$/.test(f) || /^assets\/(theme|participant|stars|abbr)\.js$/.test(f)) continue;
  if (/^assets\/participant\/[a-z0-9_]+\.(png|jpg)$/.test(f)) continue;
  if (DOWNLOAD.test(f) && statSync(resolve(root, f)).size < 100 * 1024 * 1024) continue;   // teaching-card downloads (GitHub limit 100 MB)
  throw new Error("Unexpected published file: " + f);
}

// Links: the five pages, anchors on the same page, figure enlargements, the ZIP, the R / RStudio installers, and on
// page 1 the official data sources listed in participant-sources.mjs.
const dataSourceLinks = dataSources.flatMap((g) => g.items.flatMap((d) => (d.links ?? []).map(([, u]) => u)));
const ALLOWED_EXTERNAL = [/^https:\/\/github\.com\/wangdiues\/Thimphu_Paro_Burn\/releases\/download\/workshop-v[\d.]+\/forest_fire_thimphu_paro_v[\d.]+\.zip$/,
  /^https:\/\/cran\.r-project\.org\/bin\/windows\/base\/old\/4\.4\.3\/R-4\.4\.3-win\.exe$/, /^https:\/\/cran\.r-project\.org\/bin\/macosx\/big-sur-(arm64|x86_64)\/base\/R-4\.4\.3-(arm64|x86_64)\.pkg$/, /^https:\/\/docs\.posit\.co\/ide\/user\/download\.html$/,
  /^https:\/\/wangdiues\.github\.io\/Thimphu-WUI-Workshop\/$/];   // the companion WUI workshop (linked from every page since 2026-12-09)
const decode = (t) => t?.replace(/<[^>]+>/g, "").replace(/&(amp|quot|lt|gt|#\d+);/g, (_, e) =>
  e.startsWith("#") ? String.fromCodePoint(Number(e.slice(1))) : ({ amp: "&", quot: '"', lt: "<", gt: ">" })[e]);
for (const page of PAGES) {
  const content = text(page);
  const ids = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
  for (const [, link] of content.matchAll(/\bhref="([^"]+)"/g)) {
    if (link.startsWith("#")) { if (link.length > 1 && !ids.has(link.slice(1))) throw new Error(`Broken in-page link in ${page}: ${link}`); continue; }
    if (link.startsWith("https://")) { if (!ALLOWED_EXTERNAL.some((re) => re.test(link)) && !(page === SETUP && dataSourceLinks.includes(link))) throw new Error(`Link not allowed in ${page}: ${link}`); continue; }
    if (link.startsWith("assets/")) { if (!(/^assets\/(tokens|participant)\.css\?v=[\d.]+$|^assets\/participant\/[a-z0-9_]+\.(png|jpg)$/.test(link) || DOWNLOAD.test(link)) || !existsSync(resolve(root, link.split("?")[0]))) throw new Error(`Bad asset link in ${page}: ${link}`); continue; }
    if (/^notebooks\/[a-z0-9-]+\.html$/.test(link) && !offline && existsSync(resolve(root, link))) continue;   // links to the notebook library
    if (!PAGES.includes(link)) throw new Error(`Link not allowed in ${page}: ${link}`);
  }
  for (const [, src] of content.matchAll(/\bsrc="([^"]+)"/g))
    if (!existsSync(resolve(root, src.split("?")[0]))) throw new Error(`Missing file in ${page}: ${src}`);
  // Accessibility basics.
  if (!/<html lang="en">/.test(content) || !/<title>[^<]+<\/title>/.test(content) || !content.includes('class="skip"') ||
      !content.includes("data-theme-toggle") || !content.includes("assets/tokens.css"))
    throw new Error("Page needs lang, title, skip link, tokens and the theme switch: " + page);
  for (const [img] of content.matchAll(/<img[^>]*>/g)) if (!/\salt="/.test(img)) throw new Error(`Image without alt in ${page}`);
  if (/[A-Z]:[\\/](?:Users|20\d{2})/i.test(content)) throw new Error("Machine path in " + page);
  if (/FACILITATOR_ANSWERS/.test(content)) throw new Error("Facilitator material must not be published: " + page);
}

// Page 1: getting started.
const setup = text(SETUP);
for (const id of ["get", "sources"])
  if (!setup.includes(`id="${id}"`)) throw new Error("Missing section on page 1: " + id);

const same = (a, b) => a?.replaceAll("\r\n", "\n") === b.replaceAll("\r\n", "\n");
const scripts = readdirSync(scriptsDir);
const payloads = {};
const extras = {};
const images = [
  ["own_concepts__c01_05_nbr_before_after.png", "own_concepts__c01_09_detection_steps.png"],
  ["p02_individual_trajectory.png", "p02_recovery_workflow.png"],
  ["own_concepts__c03_05_plots_on_map.png", "p03_cbi_workflow.png"],
  ["p04_fig_03_af2019_01_s2_20190224.jpg", "p04_active_fire_workflow.png"],
];
const headings = ["UNDERSTAND — Scientific foundation", "LEARN — Data and analytical methods", "EXECUTE — Perform the analysis",
  "GENERATE — Produce your outputs", "INTERPRET — Understand the findings"];
const parsePayload = (block) => {
  const copy = [...block.matchAll(/\bdata-copy-text="([^"]*)"/g)];
  return copy.length === 1 ? decode(copy[0][1])?.replaceAll("\r\n", "\n") : undefined;
};

PAGES.slice(1).forEach((page, i) => {
  const n = i + 1;
  const content = text(page);
  const id = `practical-${n}`;
  const practical = scripts.find((f) => f.startsWith(`practical-0${n}-`));
  const code = readFileSync(resolve(scriptsDir, practical), "utf8").replaceAll("\r\n", "\n");
  const packaged = resolve(scriptsDir, "../../../../../../r_studio_run", practical);
  if (existsSync(packaged) && !same(readFileSync(packaged, "utf8"), code))
    throw new Error(`${page} differs from the workshop script`);
  const panel = `full-${id}`;
  const shown = decode(content.match(new RegExp(`<code id="${panel}">([\\s\\S]*?)</code>`))?.[1]);
  if (!same(shown, code) || content.split(`id="${panel}"`).length !== 2 ||
      content.indexOf(`id="${panel}"`) < content.indexOf(`id="${id}-think"`))
    throw new Error(`${page} must show one complete script after Interpret`);
  const stage = ["understand","learn","execute","generate","interpret"].map((s) => content.indexOf(`id="${id}-${s}"`));
  const actual = [...content.matchAll(/<h2><span class="sr">0[1-5]\. <\/span>([^<]+)<\/h2>/g)].map(([, heading]) => heading);
  if (stage.some((offset, k) => offset < 0 || (k && offset <= stage[k-1])) || JSON.stringify(actual) !== JSON.stringify(headings) ||
      ['verify','concepts'].some(s => content.includes(`id="${id}-${s}"`)) || content.includes(`id="${panel}-concepts"`))
    throw new Error(`${page} needs the five-stage, all-analysis workflow`);
  for (const s of ["step2","think","recap"])
    if (!content.includes(`id="${id}-${s}"`)) throw new Error(`${page} is missing ${s}`);
  for (let k=0;k<2;k++)
    if (!content.slice(stage[k],stage[k+1]).includes(`src="assets/participant/${images[i][k]}"`))
      throw new Error(`${page} needs its teaching figure in ${headings[k]}`);
  const blocks = [...content.matchAll(/<article class="blk[^"]*"[\s\S]*?<\/article>/g)].map(([block])=>block);
  const exercises = blocks.filter(block=>!block.includes('class="blk is-extra"'));
  const expected = code.split(/(?=^# Block \d{2}:)/m).slice(1).map((block) => block.trimEnd() + "\n");
  // Stepwise practicals: one seven-part teaching card per block; the last (Verify) sits in Generate, the others in Execute.
  if (blocks.some((block) => block.startsWith('<article class="blk teach"'))) {
    if (exercises.length !== expected.length) throw new Error(`${page} needs one teaching card per block (${expected.length})`);
    payloads[practical] = exercises.map((block, k) => {
      const number = String(k + 1).padStart(2, "0");
      const pos = content.indexOf(block);
      const start = k < exercises.length - 1 ? 2 : 3;
      if (parsePayload(block) !== expected[k] || !block.includes(`id="${id}-b${number}"`) || pos <= stage[start] || pos >= stage[start + 1])
        throw new Error(`${page} card ${number} has an incorrect clipboard payload or placement`);
      const parts = [...block.matchAll(/<li class="st st-\d">(?:<div class="code-head">)?<p class="st-h"><span class="st-n">([A-G])<\/span> ([^<]+)<\/p>/g)];
      if (parts.map((m) => m[1]).join("") !== "ABCDEFG" ||
          parts.map((m) => m[2].trim()).join("|") !== "Concept|Functions used|Run the code|Console|Look at the result|What it means|Check")
        throw new Error(`${page} card ${number} needs the seven parts A Concept to G Check`);
      if (/<div class="meaning">\s*<\/div>|<dl class="fn">\s*<\/dl>/.test(block)) throw new Error(`${page} card ${number} has an empty part`);
      return expected[k];
    });
    return;
  }
  if (exercises.length !== 11 || expected.length !== 11) throw new Error(`${page} needs 11 exercise cards`);
  payloads[practical] = exercises.map((block, k) => {
    const anchor = `${id}-b${String(k+1).padStart(2,"0")}${n===2?"-run":""}`;
    const pos = content.indexOf(block);
    const start = k<9?2:3;
    const copy = parsePayload(block);
    if (copy !== expected[k] || !block.includes("data-copy-fallback") || !block.includes(`id="${anchor}"`) ||
        pos <= stage[start] || pos >= stage[start+1])
      throw new Error(`${page} block ${k+1} has an incorrect clipboard payload or placement`);
    return copy;
  });
  if (n === 1) {
    for (const key of ["A","B","C"]) {
      const block = blocks.find(block=>block.includes(`id="${id}-x${key}"`));
      const copy = block && parsePayload(block);
      if (!copy) throw new Error(`Severity extra ${key} needs its clipboard payload`);
      extras[key] = copy;
    }
  }
  if (n===4 && (content.indexOf('id="wrap-up"')<content.indexOf(`id="${panel}"`) || !content.includes("data-count-ids")))
    throw new Error("Active Fire needs the workshop wrap-up after its complete script");
});
function exportPayload(flag, data) {
  const index = process.argv.indexOf(flag);
  if (index !== -1) writeFileSync(process.argv[index+1], JSON.stringify(data));
}
exportPayload("--workshop-payload", {payloads, extras});
exportPayload("--recovery-payload", payloads["practical-02-recovery.R"]);
exportPayload("--field-fire-payload", Object.fromEntries(Object.entries(payloads).slice(2)));
console.log(`Verified ${html.length} pages (${PAGES.length} workshop pages), the scripts against the ZIP, the links and accessibility basics.`);
