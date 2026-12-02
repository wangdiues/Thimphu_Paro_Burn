// Checks the built five-page site: 1 Setup, 2 Severity, 3 Recovery, 4 CBI, 5 Active fire (+ the old address as a
// redirect). Fails on anything outside the burn-mapping workshop, on any link that is not allowed, on scripts that differ
// from the ZIP, and on missing accessibility basics.
//   node tools/check-site.mjs [built folder]       (default _site)
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, resolve } from "node:path";

const root = resolve(process.argv[2] || "_site");
const offline = process.argv.includes("--offline");
const scriptsDir = resolve(import.meta.dirname, "../src/code/participant/r_studio_run");
const files = readdirSync(root, { recursive: true }).filter((f) => statSync(resolve(root, f)).isFile()).map((f) => f.replaceAll("\\", "/"));
const PAGES = ["index.html", "severity.html", "recovery.html", "cbi.html", "active-fire.html"];
const html = files.filter((f) => f.endsWith(".html"));
const expected = offline ? PAGES : [...PAGES, "participant-guide.html"];
if (html.length !== expected.length || !expected.every((p) => html.includes(p)))
  throw new Error(`Expected exactly ${expected.join(", ")}. Found: ${html.join(", ")}`);
const text = (name) => readFileSync(resolve(root, name), "utf8");
if (!offline && !/url=index\.html/.test(text("participant-guide.html"))) throw new Error("participant-guide.html must redirect to index.html");

// Only workshop files are published.
for (const f of files) {
  if (PAGES.includes(f) || f === "participant-guide.html") continue;
  if (/^assets\/(tokens|participant)\.css$/.test(f) || /^assets\/(theme|participant)\.js$/.test(f)) continue;
  if (/^assets\/participant\/[a-z0-9_]+\.(png|jpg)$/.test(f)) continue;
  throw new Error("Unexpected published file: " + f);
}

// Links: the five pages, anchors on the same page, figure enlargements, the ZIP, and the R / RStudio installers.
const ALLOWED_EXTERNAL = [/^https:\/\/github\.com\/wangdiues\/Thimphu_Paro_Burn\/releases\/download\/workshop-v[\d.]+\/forest_fire_thimphu_paro_v[\d.]+\.zip$/,
  /^https:\/\/cran\.r-project\.org\/bin\/windows\/base\/old\/4\.4\.3\/R-4\.4\.3-win\.exe$/, /^https:\/\/docs\.posit\.co\/ide\/user\/download\.html$/];
const decode = (t) => t?.replace(/<[^>]+>/g, "").replace(/&(amp|quot|lt|gt|#\d+);/g, (_, e) =>
  e.startsWith("#") ? String.fromCodePoint(Number(e.slice(1))) : ({ amp: "&", quot: '"', lt: "<", gt: ">" })[e]);
for (const page of PAGES) {
  const content = text(page);
  const ids = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
  for (const [, link] of content.matchAll(/\bhref="([^"]+)"/g)) {
    if (link.startsWith("#")) { if (link.length > 1 && !ids.has(link.slice(1))) throw new Error(`Broken in-page link in ${page}: ${link}`); continue; }
    if (link.startsWith("https://")) { if (!ALLOWED_EXTERNAL.some((re) => re.test(link))) throw new Error(`Link not allowed in ${page}: ${link}`); continue; }
    if (link.startsWith("assets/")) { if (!/^assets\/(tokens|participant)\.css\?v=[\d.]+$|^assets\/participant\/[a-z0-9_]+\.(png|jpg)$/.test(link) || !existsSync(resolve(root, link.split("?")[0]))) throw new Error(`Bad asset link in ${page}: ${link}`); continue; }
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
const setup = text("index.html");
for (const id of ["get"])
  if (!setup.includes(`id="${id}"`)) throw new Error("Missing section on page 1: " + id);

// Pages 2-5: concepts, both scripts in full and identical to the ZIP, every block in four stages with navigation and a
// copy button, interpret questions, quick check (one right answer each), recap and the group task.
const same = (a, b) => a?.replaceAll("\r\n", "\n") === b.replaceAll("\r\n", "\n");
const scripts = readdirSync(scriptsDir);
PAGES.slice(1).forEach((page, i) => {
  const n = i + 1;
  const content = text(page);
  const practical = scripts.find((f) => f.startsWith(`practical-0${n}-`));
  const concept = scripts.find((f) => f.startsWith(`concepts-0${n}-`));
  const showsConcept = page !== "severity.html" && page !== "recovery.html";
  for (const [file, id] of [[practical, `full-practical-${n}`], ...(showsConcept ? [[concept, `full-practical-${n}-concepts`]] : [])]) {
    const shown = decode(content.match(new RegExp(`<code id="${id}">([\\s\\S]*?)</code>`))?.[1]);
    const code = readFileSync(resolve(scriptsDir, file), "utf8");
    if (!same(shown, code)) throw new Error(`${page} must show the complete code from ${file} in the ZIP`);
  }
  for (const stage of ["understand", "learn", "execute", "generate", "verify", "interpret"].filter((x) => showsConcept || x !== "verify"))
    if (!content.includes(`id="practical-${n}-${stage}"`)) throw new Error(`Missing stage ${stage} on ${page}`);
  const sections = ["step2", "think", "recap"];
  if (showsConcept) sections.push("concepts", "check", "group");
  for (const section of sections)
    if (!content.includes(`id="practical-${n}-${section}"`)) throw new Error(`Missing practical-${n}-${section} on ${page}`);
  // Every block of both scripts is explained once (Learn) and run once (Execute, Generate or Verify).
  for (const [file, pid] of [[practical, `practical-${n}`], ...(showsConcept ? [[concept, `practical-${n}-concepts`]] : [])]) {
    const numbers = [...readFileSync(resolve(scriptsDir, file), "utf8").matchAll(/^# Block (\d{2}): /gm)].map((x) => x[1]);
    if (page === "severity.html") {
      if (file === practical && numbers.length !== 11) throw new Error(`${file} must have 11 blocks`);
      for (const nn of numbers.filter((x) => file !== practical || x !== "11"))   // Block 11 (Verify) is not shown
        if (content.split(`id="${pid}-b${nn}"`).length !== 2) throw new Error(`Block ${pid}-b${nn} must appear exactly once on ${page}`);
      continue;
    }
    if (page === "recovery.html") {
      for (const nn of numbers.filter((x) => x !== "11")) {
        const id = `${pid}-b${nn}-run`;
        if (content.split(`id="${id}"`).length !== 2) throw new Error(`Block ${id} must appear exactly once on ${page}`);
      }
      continue;
    }
    if (file === practical && numbers.length !== 11) throw new Error(`${file} must have 11 blocks`);
    for (const nn of numbers)
      for (const id of [`${pid}-b${nn}`, `${pid}-b${nn}-run`])
        if (content.split(`id="${id}"`).length !== 2) throw new Error(`Block ${id} must appear exactly once on ${page}`);
  }
  if (page === "severity.html") {
    const headings = [...content.matchAll(/<h2><span class="sr">0[1-6]\. <\/span>([^<]+)<\/h2>/g)].map(([, title]) => title);
    const expected = ["UNDERSTAND — Scientific foundation", "LEARN — Data and analytical methods", "EXECUTE — Perform the analysis",
      "GENERATE — Produce your outputs", "INTERPRET — Understand the findings"];
    if (JSON.stringify(headings) !== JSON.stringify(expected)) throw new Error("Severity needs the six ordered stage headings");
    const blocks = (content.match(/<article class="blk/g) || []).length;
    if (blocks !== (content.split("data-copy-text=").length - 1)) throw new Error("Every block on severity.html needs its copy button");
    if (content.includes("Rebuild skipped") || content.includes("rebuild &lt;- FALSE"))
      throw new Error("Severity must run the full analysis from the raw inputs");
  } else if (page === "recovery.html") {
    const headings = [...content.matchAll(/<h2><span class="sr">0[1-6]\. <\/span>([^<]+)<\/h2>/g)].map(([, title]) => title);
    const expected = ["UNDERSTAND — Scientific Foundation", "LEARN — Data and Analytical Methods", "EXECUTE — Perform the analysis",
      "GENERATE — Produce your outputs", "INTERPRET — Understand the findings"];
    if (JSON.stringify(headings) !== JSON.stringify(expected)) throw new Error("Recovery needs the five ordered stage headings");
    const blocks = [...content.matchAll(/<article class="blk run"[\s\S]*?<\/article>/g)].map(([block]) => block);
    if (blocks.length !== 10 || blocks.some((block) => !["What are we doing?", "Why are we doing it?",
      "Run the code", "Code notes", 'class="explain"', "Expected output", "How to read it", "Check your work", "data-copy-text="].every((label) => block.includes(label))))
      throw new Error("Recovery needs a single complete exercise with annotations for each block");
    if (content.includes('id="practical-2-verify"') || content.includes('id="practical-2-b11-run"'))
      throw new Error("Recovery should omit the Verify stage and its exercise");
    if (content.indexOf('id="full-practical-2"') < content.indexOf('id="practical-2-interpret"'))
      throw new Error("Recovery should show the complete script after Interpret");
    if (content.includes('id="full-practical-2-concepts"') || content.includes('id="practical-2-concepts"'))
      throw new Error("Recovery should omit the training-fire walkthrough and its script panel");
    if (content.includes("rebuild &lt;- FALSE") || content.includes("Rebuild skipped"))
      throw new Error("Recovery must always rebuild the full analysis");
  } else {
    const learn = (content.match(/<article class="blk learn/g) || []).length;
    const run = (content.match(/<article class="blk run"/g) || []).length;
    if (learn !== run || (content.split("data-copy-text=").length - 1) !== learn) throw new Error(`Every block on ${page} needs its explanation, copy button and run`);
    for (const stageText of ["Block 10: Generate your own outputs", "Block 11: Verify against the reference results"])
      if (!content.includes(stageText.split(": ")[1])) throw new Error(`Missing ${stageText} on ${page}`);
  }
  const items = [...content.matchAll(/<fieldset class="qz"[\s\S]*?<\/fieldset>/g)].map((m) => m[0]);
  if (page === "recovery.html" && (items.length || content.includes('id="practical-2-group"')))
    throw new Error("Recovery should end with interpretation questions");
  if (page !== "severity.html" && page !== "recovery.html" && (items.length < 3 || items.some((q) => (q.match(/ data-ok/g) || []).length !== 1 || !q.includes('class="qz-why"'))))
    throw new Error(`Quick check on ${page} needs at least three questions, one right answer each, with reasons`);
  if (!content.includes('class="p-hero"') && !content.includes('class="sev-cover"')) throw new Error(`Missing opening figure on ${page}`);
});
if (!text("active-fire.html").includes('id="wrap-up"') || !text("active-fire.html").includes("data-count-ids")) throw new Error("Page 5 needs the wrap-up");
console.log(`Verified ${html.length} pages (${PAGES.length} workshop pages), the scripts against the ZIP, the links and accessibility basics.`);
