// Builds the pages of the notebook library from Markdown (pages/*.md) and the extracted notebooks (generated/*.json).
// Lines that start with @ in a page are replaced:
//   @notebook 01                      the complete notebook, with a Python and an R view
//   @lesson <heading>                 one lesson of notebook_basics; then @inqgis ... @end for the same lesson in QGIS
//   @code 01 py=c08 r=dnbr            the code of one cell / chunk; add |from >> to after a name for part of it
//   @steps ... @end                   Python, R and QGIS tabs: @cell 01 py=c08 r=dnbr (whole cells with output), then @qgis and Markdown
//   @compare / @calculator / @threshold / @map / @quiz name   the interactive parts (interactive.mjs)
//   @snippet check_alignment          a script of notebook-library/snippets with its output
//   @figure name                      a figure with its caption from captions.json
//   @list slug                        the child pages of a section; @list guides / notebooks; @badges the line under the title of the Readme
//   @areas / @severity / @methods / @offsets <fire>   result tables of a case study
import { readFileSync, readdirSync } from "node:fs";
import MarkdownIt from "markdown-it";
import { imageSize } from "../tools/image-dims.mjs";
import { exploreFigures, interactive, mapFigures } from "./interactive.mjs";
import { nav, pages, groups, facts } from "./nav.mjs";

const here = new URL("./", import.meta.url);
const read = (p) => readFileSync(new URL(p, here), "utf8").replaceAll("\r\n", "\n");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = (s) => s.toLowerCase().replace(/<[^>]+>|&[a-z]+;|[`’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
const LANG = { py: "Python", r: "R", qgis: "QGIS" };

// ---- code colours: comments, strings, numbers, keywords, function names -----------------------------------------------
const KEYWORDS = {
  py: "and as assert break class continue def elif else except False finally for from if import in is lambda None not or pass raise return True try while with yield",
  r: "break else FALSE for function if in Inf library NA NA_real_ next NULL repeat return TRUE while",
};
const token = {
  py: /(?<c>#[^\n]*|^%[^\n]*)|(?<s>[frbFRB]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(?<n>(?<![\w.])\d*\.?\d+(?:e-?\d+)?\b)|(?<w>[A-Za-z_]\w*)(?=(?<f>\s*\()?)/gm,
  r: /(?<c>#[^\n]*)|(?<s>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`\n]*`)|(?<n>(?<![\w.])\d*\.?\d+(?:e-?\d+)?L?\b)|(?<w>[A-Za-z.][\w.]*)(?=(?<f>\s*\()?)/gm,
};
export function colour(code, lang) {
  const words = new Set(KEYWORDS[lang]?.split(" "));
  if (!token[lang]) return esc(code);
  let out = "", pos = 0;
  for (const m of code.matchAll(token[lang])) {
    const g = m.groups, kind = g.c ? "c" : g.s ? "s" : g.n ? "n" : words.has(g.w) ? "k" : g.f ? "f" : null;
    out += esc(code.slice(pos, m.index)) + (kind ? `<span class="t-${kind}">${esc(m[0])}</span>` : esc(m[0]));
    pos = m.index + m[0].length;
  }
  return out + esc(code.slice(pos));
}
export const codeBox = (code, lang, label = LANG[lang] ?? "Text", id = "") =>
  `<div class="code"${id ? ` id="${id}"` : ""}><div class="code-h"><span>${label}</span><button type="button" data-copy>Copy</button></div><pre tabindex="0"><code>${colour(code, lang)}</code></pre></div>\n`;

const md = new MarkdownIt({ html: true });
md.renderer.rules.fence = (t, i) => codeBox(t[i].content.replace(/\n$/, ""), { python: "py", r: "r" }[t[i].info.trim()] ?? "", { python: "Python", r: "R", "": "Text", text: "Text", qgis: "Raster Calculator", bash: "Terminal", json: "JSON" }[t[i].info.trim()] ?? t[i].info);
md.renderer.rules.table_open = () => '<div class="tbl" tabindex="0" role="region" aria-label="Table"><table>\n';
md.renderer.rules.table_close = () => "</table></div>\n";
md.renderer.rules.th_open = (t, i, o, e, self) => { t[i].attrSet("scope", "col"); return self.renderToken(t, i, o); };

// ---- figures ------------------------------------------------------------------------------------------------------------
const captions = JSON.parse(read("captions.json"));
export const figureFiles = readdirSync(new URL("figures/", here)).filter((f) => f.endsWith(".webp"));
export const usedFigures = new Set();
export function figure(name) {
  const c = captions[name];
  if (!c) throw new Error(`No caption for figure ${name} in notebook-library/captions.json`);
  const [w, h] = imageSize(new URL(`figures/${name}.webp`, here));
  usedFigures.add(name);
  return `<figure><button type="button" class="zoom" data-zoom aria-label="Enlarge figure: ${esc(c.caption)}"><img src="figures/${name}.webp" alt="${esc(c.alt)}" width="${w}" height="${h}" loading="lazy"></button><figcaption>${md.renderInline(c.caption)}</figcaption></figure>\n`;
}

// ---- notebooks ------------------------------------------------------------------------------------------------------------
export const books = Object.fromEntries(["00", "01", "02", "03", "04", "05", "06", "basics"].map((id) => [id, JSON.parse(read(`generated/nb_${id}.json`))]));
const output = (o) => o.type === "figure" ? figure(o.name)
  : o.type === "table" ? `<div class="tbl out-t" tabindex="0" role="region" aria-label="Output table">${o.html}</div>\n`
  : o.type === "text" ? `<div class="out-md">${md.render(o.md)}</div>\n`
  : o.text.trim() ? `<div class="out"><span class="out-h">Output</span><pre tabindex="0">${esc(o.text.replace(/\s+$/, ""))}</pre></div>\n` : "";
const block = (b, lang) => b.type === "text" ? md.render(b.md.replace(/^# .*\n?/, ""))
  : codeBox(b.code, lang, LANG[lang], `${lang}-${b.id}`) + b.out.map(output).join("");
const find = (nb, lang, id) => {
  const b = books[nb]?.[lang].find((x) => x.type === "code" && x.id === id);
  if (!b) throw new Error(`No ${lang} cell ${id} in notebook ${nb}`);
  return b;
};
const pane = (lang, html) => `<div data-l="${lang}">\n<h2 class="sr">${LANG[lang]}</h2>\n${html}</div>\n`.replace(/<h2 class="sr">.*<\/h2>\n/, "");
const switcher = `<div class="lang" role="group" aria-label="Code language"><button type="button" data-lang-btn="py" aria-pressed="true">Python</button><button type="button" data-lang-btn="r" aria-pressed="false">R</button></div>\n`;

function notebook(id) {
  return switcher + ["py", "r"].map((l) => pane(l, books[id][l].map((b) => block(b, l)).join(""))).join("");
}
function lesson(title) {
  const part = (lang) => {
    const out = []; let on = false;
    for (const b of books.basics[lang]) {
      if (b.type === "code") { if (on) out.push(b); continue; }
      for (const t of b.md.split(/^(?=## )/m)) {
        if (t.startsWith("## ")) on = t.startsWith(`## ${title}\n`);
        if (on) out.push({ type: "text", md: t.replace(/^## .*\n/, "").replace(/^### /gm, "## ") });
      }
    }
    if (!out.length) throw new Error("No lesson " + title);
    return out;
  };
  const py = part("py"), r = part("r");
  if (py.length !== r.length) throw new Error("The two beginner notebooks differ in lesson " + title);
  const both = py.map((b, i) => {
    if (b.type !== r[i].type || (b.type === "text" && b.md.trim() !== r[i].md.trim())) throw new Error("The two beginner notebooks differ in lesson " + title);
    return b.type === "text" ? md.render(b.md) : pane("py", block(b, "py")) + pane("r", block(r[i], "r"));
  }).join("");
  return { tabs, both };
}
export function part(nb, lang, spec) {
  const [id, range] = spec.split("|"), b = find(nb, lang, id);
  if (!range) return { id, code: b.code };
  const lines = b.code.split("\n"), [from, to] = range.split(">>").map((x) => x.trim());
  const a = lines.findIndex((x) => x.includes(from)), z = to === undefined ? a : lines.findIndex((x, i) => i >= a && x.includes(to));
  if (a < 0 || z < 0) throw new Error(`Notebook ${nb}, ${lang} ${id}: cannot find "${range}"`);
  return { id, code: lines.slice(a, z + 1).join("\n") };
}
function code(arg) {
  const m = arg.match(/^(\S+) py=(.*?) r=(.*)$/);
  if (!m) throw new Error("Bad @code " + arg);
  return ["py", "r"].map((l, i) => {
    const p = part(m[1], l, m[i + 2]);
    return pane(l, codeBox(p.code, l) + (m[1] === "basics" ? "" : `<p class="from">From <a href="notebook-${m[1]}.html#${l}-${p.id}">notebook ${m[1]}, ${LANG[l]}</a>.</p>\n`));
  }).join("");
}
const snippet = (name) => pane("py", codeBox(read(`snippets/${name}.py`).trimEnd(), "py") + output({ type: "console", text: read(`snippets/${name}.py.txt`) })) +
  pane("r", codeBox(read(`snippets/${name}.R`).trimEnd(), "r") + output({ type: "console", text: read(`snippets/${name}.R.txt`) }));

// One task in three tabs. The code cells are whole, so the page can be checked against the notebook.
const tabs = `<div class="tabs" role="group" aria-label="Software">${["py", "r", "qgis"].map((l) => `<button type="button" data-lang-btn="${l}" aria-pressed="${l === "py"}">${LANG[l]}</button>`).join("")}</div>\n`;
function steps(lines) {
  const at = lines.findIndex((x) => x.startsWith("@qgis")), cells = { py: "", r: "" };
  if (at < 0) throw new Error("@steps needs a @qgis part");
  for (const line of lines.slice(0, at)) {
    if (!line.trim()) continue;
    const m = line.match(/^@cell (\S+) py=(\S*) r=(\S*)$/);
    if (!m) throw new Error("Only @cell lines before @qgis: " + line);
    ["py", "r"].forEach((l, i) => m[i + 2].split(",").filter(Boolean).forEach((id) => { cells[l] += block(find(m[1], l, id), l); }));
  }
  return `<div class="steps">${tabs}${pane("py", cells.py || "<p>Nothing to run here in Python.</p>")}${pane("r", cells.r || "<p>Nothing to run here in R.</p>")}${pane("qgis", body(lines.slice(at + 1).join("\n")))}</div>\n`;
}

// ---- lists, cards, result tables ---------------------------------------------------------------------------------------------
const linkList = (items) => `<ul class="links">${items.map((p) => `<li><a href="${p.slug}.html">${esc(p.title)}</a>${p.text ? `<span>${esc(p.text)}</span>` : ""}</li>`).join("")}</ul>\n`;
const list = (what) => linkList(groups[what] ?? pages.find((p) => p.slug === what).children);
const badges = () => { usedFigures.add("banner"); return `<ul class="badges">${[["Status", "provisional", "warn"], ["Python", "3.10+", ""], ["R", "4.4", ""], ["QGIS", cases.qgis.version, "ok"], ["Licence", "MIT", "ok"]].map(([a, b, c]) => `<li><span>${a}</span><b class="${c}">${b}</b></li>`).join("")}</ul>
`; };

export const cases = { ...JSON.parse(read("generated/cases.json")), practice: JSON.parse(read("generated/practice.json")), qgis: JSON.parse(read("generated/qgis.json")), explore: JSON.parse(read("generated/explore.json")), lessons: JSON.parse(read("generated/qgis_lessons.json")) };
const num = (x, d = 1) => x === null || x === undefined ? "" : Number(x).toFixed(d);
const table = (head, rows, label) => `<div class="tbl" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => i ? `<td class="num">${x}</td>` : `<th scope="row">${esc(x)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>\n`;
const results = {
  severity: (c) => table(["Class", "dNBR", "Area inside the outline (ha)", "Share"], c.severity.filter((s) => !/^Negative/.test(s.class)).map((s, i, a) =>
    [i ? s.class : "Unburned", ["below 0.10", "0.10 to below 0.27", "0.27 to below 0.44", "0.44 to below 0.66", "0.66 and above"][i], num(s.ha), num(100 * s.ha / a.reduce((t, x) => t + x.ha, 0), 0) + " %"]), "Area by severity class"),
  areas: (c) => table(["Method", "Area (ha)", "Difference from the reported area"], c.areas.map((a) => [a.method, num(a.area_ha), `${a.difference_ha > 0 ? "+" : ""}${num(a.difference_ha)} ha (${a.difference_pct > 0 ? "+" : ""}${num(a.difference_pct, 0)} %)`]), "Area by method"),
  methods: (c) => { const k = Object.keys(c.methods[0]).find((x) => x.startsWith("F1")); return table(["Method", "Threshold", "Area (ha)", "Patches", "F1 agreement with the outline"], c.methods.map((a) => [a.method, num(a.threshold, 2), num(a.area_ha), num(a.patches, 0), num(a[k], 2)]), "Threshold methods compared"); },
  offsets: (c) => table(["Correction", "Amount subtracted", "Outline area (ha)"], c.offsets.map((a) => [a.method, num(a.offset, 3), num(a.outline_ha)]), "Effect of background correction"),
};

// {{gidakom.outline_ha}} in a page is the toolkit's own number
const numbers = (t) => t.replace(/\{\{([\w.]+)(?::(\d))?\}\}/g, (_, path, d) => {
  const v = path.replace(/\.(\d+)\.(\d\d)$/, ".$1_$2").split(".").reduce((o, k) => o?.[k.replace("_", k.match(/^\d+_\d\d$/) ? "." : "_")], cases);
  if (v === undefined || v === null || typeof v === "object") throw new Error(`No number ${path}`);
  return d === undefined ? String(v) : Number(v).toFixed(Number(d));
});

function body(source) {
  const out = []; let text = [];
  let exercise = null;                                             // @lesson: the notebook text belongs to Python and R; QGIS has its own steps
  const flush = () => { if (text.length) out.push(md.render(text.join("\n"))); text = []; };
  let fence = false, group = null;
  for (const line of numbers(source).split("\n")) {
    if (group) { if (line === "@end") { out.push(group.alone ? pane("qgis", body(group.join("\n"))) : steps(group)); group = null; } else group.push(line); continue; }
    if (line === "@steps") { flush(); group = []; continue; }
    if (line.startsWith("@lesson ")) { flush(); exercise = lesson(line.slice(8).trim()); out.push(exercise.tabs.replace('class="tabs"', 'class="lang"'), `<div data-l="code">${exercise.both}</div>\n`); continue; }
    if (line === "@inqgis") { flush(); group = []; group.alone = true; continue; }
    if (/^```/.test(line)) fence = !fence;
    const m = !fence && line.match(/^@(\w+) ?(.*)$/);
    if (!m) { text.push(line); continue; }
    flush();
    const [, kind, arg] = m;
    if (kind === "map") mapFigures.forEach((f) => usedFigures.add(f));
    if (kind === "compare" || kind === "threshold") exploreFigures.forEach((f) => usedFigures.add(f));
    const make = { ...interactive, notebook, code, snippet, figure, list, badges };
    if (make[kind]) out.push(make[kind](arg.trim()));
    else if (results[kind]) out.push(results[kind](cases[arg.trim()]));
    else throw new Error("Unknown line " + line);
  }
  flush();
  if (group) throw new Error("@steps without @end");
  return out.join("");
}

// Give every heading an id; list them for "On this page" and the search.
function headings(html) {
  const toc = [], used = new Set(); let lang = "";
  const out = html.replace(/<div data-l="(py|r|qgis|code)">|<h([1-6])>([\s\S]*?)<\/h\2>/g, (m, l, n, t) => {
    if (l) { lang = l; return m; }
    const plain = t.replace(/<[^>]+>/g, "");
    let id = slug(plain); for (let k = 2; used.has(id); k++) id = `${slug(plain)}-${k}`;
    used.add(id); toc.push({ id, level: Number(n), title: plain, lang: null });
    return `<h${n} id="${id}">${t}</h${n}>`;
  });
  return { html: out, toc };
}
// Which language pane each heading sits in: panes are never nested, so track the open <div data-l>.
function paneOf(html) {
  const map = {}; let lang = null, depth = 0;
  for (const m of html.matchAll(/<div\b([^>]*)>|<\/div>|<h[1-6] id="([^"]+)"/g)) {
    if (m[2]) map[m[2]] = lang;
    else if (m[0] === "</div>") { if (lang && --depth === 0) lang = null; }
    else { const l = m[1].match(/data-l="(\w+)"/); if (l && !lang) { lang = l[1]; depth = 1; } else if (lang) depth++; }
  }
  return map;
}
const unescape = (t) => t.replace(/&(amp|lt|gt|quot);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"' })[e]);
const plain = (html) => unescape(html.replace(/<button[\s\S]*?<\/button>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function build(p) {
  const source = read(`pages/${p.slug}.md`);
  const m = source.match(/^# (.+)\n+([\s\S]*)$/);
  if (!m) throw new Error(`${p.slug}.md needs a # title`);
  const background = p.trail[0]?.slug === "data-products" || p.slug.startsWith("method-") ? "## Background\n\n" : "";
  let tables = 0, inner = body(background + m[2].replace(/^\*\*(Task|Objective)\.\*\* /, "## Description\n\n"))
    .replace(/<p><strong>Objective\.<\/strong> /g, "<h2>Description</h2>\n<p>");
  if (p.of) {
    const parent = p.trail.at(-1), name = read(`pages/${parent.slug}.md`).match(new RegExp(`^## (.+)$`, "gm")).map((t) => t.slice(3)).find((t) => slug(t) === p.step);
    if (!name) throw new Error(`${p.slug}: no step "${p.step}" in ${parent.slug}`);
    inner = `<p class="rel"><strong>Part of:</strong> <a href="${parent.slug}.html#${p.step}">Notebook ${esc(parent.title)}</a>, step <em>${esc(name)}</em></p>\n` + inner;
  }
  const about = facts[p.slug];
  if (about) {
    const has = (l) => inner.includes(`data-l="${l}"`), soft = [has("py") && "<code>Python 3.10+</code>", has("r") && "<code>R 4.4</code>", has("qgis") && "<code>QGIS 3.44</code>"].filter(Boolean);
    inner = `<ul class="facts"><li><a href="installation.html">Install the software</a> to run this ${p.nb ? "notebook" : "page"} on your computer</li><li><strong>Compatibility:</strong> ${soft.join(", ").replace(/, ([^,]*)$/, " and $1")}</li><li><strong>Products used:</strong> ${about[0].join(", ")}</li></ul>\n` + inner +
      `<h2>Tags</h2>\n<p class="tags"><strong>Tags:</strong> ${about[1]}</p>\n`;
  }
  if (inner.includes("data-l=") && !inner.includes("data-lang-btn")) inner = about ? inner.replace("</ul>\n", "</ul>\n" + switcher) : switcher + inner;                 // guides with code
  const content = inner.replace(/(role="region" aria-label="[^"]+)"/g, (_, t) => `${t} (${++tables})"`)      // each table region needs its own name
    .replace(/<th\b[^>]*>(?:\s|&nbsp;)*<\/th>/g, "<td></td>")
    .replace(/(<figcaption>|Enlarge figure: )Figure \d+\. /g, p.slug === "burn-severity-in-qgis" ? "$&" : "$1");     // the numbers belong to the QGIS guide
  const h = headings(content);
  if (p.nb) for (const step of new Set((p.children ?? []).map((g) => g.step))) {            // the guides of this notebook, at the step they explain
    const at = new RegExp(`(<h2 id="${step}">.*?</h2>\\n?)`);
    if (!at.test(h.html)) throw new Error(`${p.slug} has no step "${step}" for its guide`);
    const links = p.children.filter((g) => g.step === step).map((g) => `<a href="${g.slug}.html">${esc(g.title)}</a>`);
    h.html = h.html.replace(at, `$1<p class="rel"><strong>Short guide${links.length > 1 ? "s" : ""}:</strong> ${links.join(" · ")}</p>\n`);
  }
  const langs = paneOf(h.html);
  h.toc.forEach((t) => { t.lang = langs[t.id]; });
  const description = plain(md.render(numbers(m[2]).split(/\n\s*\n/).find((x) => /^[A-Z]/.test(x)) ?? m[1])).slice(0, 180);
  return { ...p, title: m[1], navTitle: p.title, parents: p.trail.map((t) => t.slug), html: h.html, toc: h.toc.filter((t) => t.level === 2 || t.level === 3), both: h.html.includes("data-l="), qgis: h.html.includes('data-l="qgis"'), description, langs };
}
export const home = { slug: "index", url: "index.html", trail: [] };
export function library() {
  const all = [build({ ...home, title: "Forest Fire Burn Severity Mapping" }), ...pages.map(build)];
  const search = all.flatMap((p) => {
    const parts = p.html.split(/(?=<h[23] id=")/);
    return parts.map((x) => {
      const h = x.match(/^<h[23] id="([^"]+)">([\s\S]*?)<\/h[23]>/);
      return { p: p.title, u: p.url + (h ? "#" + h[1] : ""), h: h ? plain(h[2]) : "", l: h ? (p.langs[h[1]] ?? "").replace("code", "") : "", x: plain(h ? x.slice(h[0].length) : x) };
    }).filter((e) => e.h || e.x);
  });
  const unused = figureFiles.filter((f) => !usedFigures.has(f.replace(".webp", "")));
  if (unused.length) throw new Error("Figures no page uses: " + unused.join(", "));
  return { pages: all, nav, search };
}
