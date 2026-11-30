// Eleventy set-up for the participant guide (participant-guide.html).
// Each script is split into its "# Block NN: Title ----" sections. The What / Why / What-you-should-see header of a
// block becomes prose on the page; the rest is shown as code. Console output comes from the reference run
// (participant-data/block_outputs.json, made by scripts/capture_block_outputs.R in the package).
import { practicals, groups, release, manuscript } from "./participant.mjs";
import { concepts, practicalOutputs } from "./participant-notes.mjs";
import { conceptsGuide } from "./participant-concepts.mjs";
import { learning, glossary, feedback } from "./participant-learning.mjs";

const HEADER = /^# (What this does|Why|What you should see): (.*)$/;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const KEYS = { "What this does": "what", "Why": "why", "What you should see": "see" };

export function participantConfig(config, read) {
  const outputs = JSON.parse(read("./participant-data/block_outputs.json"));
  const captions = JSON.parse(read("./participant-data/captions.json"));

  const parseScript = (file) => {
    const path = `code/participant/r_studio_run/${file}`;
    const code = read(`./src/${path}`).replace(/\r\n/g, "\n");
    const lines = code.split("\n");
    const starts = lines.flatMap((line, i) => (/^# Block \d{2}: .+ ----$/.test(line) ? [i] : []));
    const blocks = starts.map((start, k) => {
      const body = lines.slice(start, k + 1 < starts.length ? starts[k + 1] : lines.length);
      const [, number, rawTitle] = /^# Block (\d{2}): (.+) ----$/.exec(body[0]);
      const notes = { what: [], why: [], see: [] };
      let key = null;
      let i = 1;
      for (; i < body.length; i++) {
        const head = HEADER.exec(body[i]);
        if (head) { key = KEYS[head[1]]; notes[key].push(head[2]); continue; }
        const cont = /^#\s{2,}(\S.*)$/.exec(body[i]);
        if (key && cont) { notes[key].push(cont[1]); continue; }
        break;
      }
      const output = (outputs[file]?.[number] ?? "")
        // R's harmless "package was built under R 4.4.x" warnings depend on the laptop; leave them out.
        .replace(/Warning messages?:\n(?:(?:\d+: )?package '[^']+' was built under R version [\d.]+ *\n?)+/g, "");
      return {
        number,
        title: rawTitle.replace(/^\(Optional\) /, ""),
        optional: rawTitle.startsWith("(Optional)"),
        group: /^Group \d/.test(rawTitle),
        what: cap(notes.what.join(" ")), why: cap(notes.why.join(" ")), see: cap(notes.see.join(" ")),
        code: body.slice(i).join("\n").replace(/\s+$/, ""),
        console: output.trim() ? output.replace(/\s+$/, "") : null,
      };
    });
    if (!blocks.length) throw new Error("No blocks in " + path);
    for (const b of blocks)
      if (!b.what || !b.why || !b.see) throw new Error(`Block ${b.number} of ${file} lacks What / Why / What you should see`);
    return { path, code, blocks };
  };

  // Attach the teaching notes to each block and check that every explained code line exists in that block.
  const withNotes = (script, file, notesByBlock, outByBlock = {}) => script.blocks.map((b) => {
    const notes = notesByBlock[b.number];
    if (!notes?.concept || !notes?.lines?.length) throw new Error(`No concept / code notes for block ${b.number} of ${file}`);
    for (const [snippet] of notes.lines) {
      const probe = snippet.replace(/\.\.\..*$/, "").replace(/[;(].*$/, "").trim();
      if (probe.length > 3 && !b.code.includes(probe)) throw new Error(`Code note '${snippet}' not found in block ${b.number} of ${file}`);
    }
    const out = notes.out ?? outByBlock[b.number] ?? null;
    if (b.console && !out) throw new Error(`Block ${b.number} of ${file} prints output but has no output explanation`);
    let img = notes.img ?? null;
    if (img && !/\.(png|jpg)$/.test(img)) img = `own_concepts__${img}.png`;
    if (img === null) {
      const saved = /teaching_outputs\/concepts\/([\w]+)\.png/.exec(b.console ?? "");
      if (saved) throw new Error(`Block ${b.number} of ${file} saves ${saved[1]} but the notes do not show it`);
    }
    const alt = img ? (out ? out.split(/(?<=\.)\s/)[0] : b.what) : null;
    return { ...b, concept: notes.concept, lines: notes.lines, out, img, alt };
  });

  // Routine blocks (the same in every script) are shown compactly; every block gets links to its neighbours
  // and the exact text its Copy button copies (the block header line plus its code).
  const ROUTINE = { practical: ["01", "02", "03", "05"], concept: ["01", "02"] };
  const finish = (blocks, anchor, kind, scriptCode) => blocks.map((b, i) => ({
    ...b,
    routine: (ROUTINE[kind] || []).includes(b.number),
    prev: i > 0 ? `${anchor}-b${blocks[i - 1].number}` : null,
    next: i < blocks.length - 1 ? `${anchor}-b${blocks[i + 1].number}` : null,
    copyText: blockText(scriptCode, b.number),
  }));
  const blockText = (code, number) => {
    const lines = code.split("\n");
    const start = lines.findIndex((l) => l.startsWith(`# Block ${number}:`));
    let end = lines.findIndex((l, i) => i > start && /^# Block \d{2}:/.test(l));
    if (end < 0) end = lines.length;
    return lines.slice(start, end).join("\n").replace(/\s+$/, "") + "\n";
  };

  const caption = (key) => {
    if (!captions[key]) throw new Error("No caption for " + key);
    return captions[key];
  };

  config.addGlobalData("participant", {
    release,
    groups,
    manuscript,
    install: (() => { const s = parseScript("00_install_packages.R"); return { ...s, blocks: finish(s.blocks, "install", "none", s.code) }; })(),
    check: (() => { const s = parseScript("00_check_project.R"); return { ...s, blocks: finish(s.blocks, "check", "none", s.code) }; })(),
    powershell: read("./src/code/participant/powershell/run_practicals.ps1").replace(/\r\n/g, "\n"),
    captions,
    practicals: practicals.map((p, index) => {
      const script = parseScript(p.file);
      if (script.blocks.length !== 10) throw new Error(`${p.file} must have 10 blocks`);
      const anchor = `practical-${index + 1}`;
      const blocks = finish(withNotes(script, p.file, p.blocks, practicalOutputs[p.id]), anchor, "practical", script.code);
      const c = concepts[p.id];
      const cscript = parseScript(c.file);
      const conceptBlocks = finish(withNotes(cscript, c.file, c.blocks), `${anchor}-concepts`, "concept", cscript.code);
      const fig = ([img, key]) => ({ img, caption: caption(key), source: `outputs/${key.split("/")[0]}/figures` });
      const learn = learning[p.id];
      if (!learn?.outcomes?.length || !learn?.recap?.length || !learn?.quiz?.length) throw new Error(`No outcomes, quiz or recap for ${p.id}`);
      learn.quiz.forEach((item, k) => {
        if (item.options.filter((o) => o.ok).length !== 1 || !item.why) throw new Error(`Quiz ${p.id} item ${k + 1} needs exactly one correct option and a reason`);
      });
      const quiz = learn.quiz.map((item, k) => ({ ...item, id: `${anchor}-q${k + 1}` }));
      return {
        ...p, ...script, blocks, number: index + 1, anchor, page: `pg-practical-${index + 1}.html`,
        outcomes: learn.outcomes, recap: learn.recap, quiz,
        concept: { ...c, ...cscript, blocks: conceptBlocks, anchor: `${anchor}-concepts` },
        figures: p.figures.map(fig),
        reference09: fig(p.reference09),
      };
    }),
  });
  for (const g of glossary) if (!g.id || !g.term || !g.def || !g.match?.length) throw new Error("Incomplete glossary entry " + g.id);
  config.addGlobalData("glossary", glossary);
  config.addGlobalData("feedback", feedback);
  config.addFilter("caption", caption);
  config.addGlobalData("conceptsGuide", conceptsGuide(read("./participant-data/concepts.md"), caption));
  config.addWatchTarget("participant-data/concepts.md");
  // The guide pages, in reading order (used by the contents rail and the previous / next links).
  config.addGlobalData("guidePages", [
    { url: "participant-guide.html", title: "Start", sub: "Download, set up, timetable" },
    { url: "pg-concepts.html", title: "Concepts and data", sub: "Theory, statistics and data" },
    ...practicals.map((p, i) => ({ url: `pg-practical-${i + 1}.html`, title: `Practical ${i + 1}`, sub: p.title })),
    { url: "pg-group-work.html", title: "Group work", sub: "After all practicals" },
    { url: "pg-finish.html", title: "Finish", sub: "Your progress, feedback, record" },
    { url: "pg-reference.html", title: "Reference", sub: "Outputs, limits, help, PowerShell, glossary" },
  ]);
  config.addFilter("pageIndex", (pages, url) => pages.findIndex((g) => url.endsWith("/" + g.url) || url === g.url));

  // Light syntax colouring at build time: works offline, no script needed.
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const colour = (pattern, classes) => (code) => {
    let html = "";
    let last = 0;
    for (const m of code.matchAll(pattern)) {
      html += esc(code.slice(last, m.index));
      const group = m.slice(1).findIndex((g) => g !== undefined);
      html += `<span class="t-${classes[group]}">${esc(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return html + esc(code.slice(last));
  };
  const R_TOKENS = new RegExp([
    /(#[^\n]*)/.source,
    /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/.source,
    /\b(function|if|else|for|in|while|return|TRUE|FALSE|NULL|NA|NA_character_|NA_real_|Inf)\b/.source,
    /([A-Za-z.][\w.]*(?:::[A-Za-z.][\w.]*)?)(?=\()/.source,
    /\b(\d+(?:\.\d+)?(?:e-?\d+)?L?)\b/.source,
    /(<-|\|>)/.source,
  ].join("|"), "g");
  const PS_TOKENS = new RegExp([
    /(<#[\s\S]*?#>|#[^\n]*)/.source,
    /("(?:[^"`\n]|`.)*"|'[^'\n]*')/.source,
    /(\$[A-Za-z_][\w:]*)/.source,
    /\b(param|if|else|foreach|in|function|throw|return|try|finally)\b/.source,
  ].join("|"), "g");
  const rcode = colour(R_TOKENS, ["c", "s", "k", "f", "n", "o"]);
  config.addFilter("rcode", rcode);
  // Code with numbered markers: marker n sits on the first line of the code that explanation n describes.
  config.addFilter("rcodeMarked", (code, notes) => {
    const lines = rcode(code).split("\n");
    const marks = new Map();
    (notes || []).forEach(([snippet], i) => {
      const probe = snippet.replace(/\.\.\..*$/, "").replace(/[;(].*$/, "").trim();
      const at = probe.length > 3 ? code.indexOf(probe) : code.indexOf(snippet.split("(")[0].trim());
      if (at < 0) return;
      const line = code.slice(0, at).split("\n").length - 1;
      marks.set(line, [...(marks.get(line) || []), i + 1]);
    });
    return lines.map((l, i) => `<span class="ln${marks.has(i) ? " has-mk" : ""}">${marks.has(i) ? marks.get(i).map((n) => `<span class="mk" aria-label="explanation ${n}">${n}</span>`).join("") : ""}${l || " "}</span>`).join("");
  });
  config.addFilter("pscode", colour(PS_TOKENS, ["c", "s", "f", "k"]));
  config.addFilter("plain", esc);

  config.addPassthroughCopy("src/code/**/*.ps1");
  config.addWatchTarget("participant.mjs");
  config.addWatchTarget("participant-learning.mjs");
  config.addWatchTarget("participant-data/*.json");
}
