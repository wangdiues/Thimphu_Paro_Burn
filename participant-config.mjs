// Eleventy set-up for the participant guide (participant-guide.html).
import { existsSync } from "node:fs";
// Each script is split into its "# Block NN: Title ----" sections. The What / Why / What-you-should-see header of a
// block becomes prose on the page; the rest is shown as code. Console output comes from the reference run
// (participant-data/block_outputs.json, made by scripts/capture_block_outputs.R in the package).
import { practicals, groups, release, manuscript } from "./participant.mjs";
import { concepts, practicalOutputs, recoveryNotes } from "./participant-notes.mjs";
import { conceptSections, onlyHere, teachingImages } from "./participant-concepts.mjs";
import { learning, glossary, feedback } from "./participant-learning.mjs";
import { stages, newBlocks, newOutputs } from "./participant-stages.mjs";
import { dataSources } from "./participant-sources.mjs";

const HEADER = /^# (What this does|Why|What you should see|Check your work): (.*)$/;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const KEYS = { "What this does": "what", "Why": "why", "What you should see": "see", "Check your work": "check" };

export function participantConfig(config, read) {
  const outputs = JSON.parse(read("./participant-data/block_outputs.json"));
  const captions = JSON.parse(read("./participant-data/captions.json"));

  const parseScript = (file, requireNotes = true) => {
    const path = `code/participant/r_studio_run/${file}`;
    const code = read(`./src/${path}`).replace(/\r\n/g, "\n");
    const lines = code.split("\n");
    const starts = lines.flatMap((line, i) => (/^# Block \d{2}: .+ ----$/.test(line) ? [i] : []));
    const blocks = starts.map((start, k) => {
      const body = lines.slice(start, k + 1 < starts.length ? starts[k + 1] : lines.length);
      const [, number, rawTitle] = /^# Block (\d{2}): (.+) ----$/.exec(body[0]);
      const notes = { what: [], why: [], see: [], check: [] };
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
        what: cap(notes.what.join(" ")), why: cap(notes.why.join(" ")), see: cap(notes.see.join(" ")), check: cap(notes.check.join(" ")),
        code: body.slice(i).join("\n").replace(/\s+$/, ""),
        console: output.trim() ? output.replace(/\s+$/, "") : null,
      };
    });
    if (!blocks.length) throw new Error("No blocks in " + path);
    if (requireNotes) for (const b of blocks)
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
    // notes.console replaces the captured output where the reference run cannot show it (Block 03's first full run).
    return { ...b, console: notes.console ?? b.console, concept: notes.concept, lines: notes.lines, out, img, alt };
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
  // Severity-style pages: the outline of the six stages (participant-stages.mjs, outline).
  const buildOutline = (o, sections, page, anchor, fig, blocks, conceptBlocks) => {
    const demote = (html) => html.replace(/<h3 id="([^"]+)">([\s\S]*?)<\/h3>/g, '<h4 id="$1">$2</h4>');
    const section = (k, group) => {
      if (!sections[k]) throw new Error(`No concept section ${k}`);
      let html = onlyHere(sections[k].html, page);
      if (group && sections[k].title.replace(/^\d+\.\d+ /, "") === group) html = html.replace(/<h3 id="[^"]+">[\s\S]*?<\/h3>\n?/, "");
      return demote(html);
    };
    const extras = Object.fromEntries(Object.entries(o.extras).map(([key, x]) => [key, {
      ...x, extra: true, routine: false, optional: false, fullGuide: true, copyText: x.code + "\n",
      figure: x.fig ? fig(x.fig) : null,
    }]));
    const steps = (list, pool, pid) => list.map(([title, ids], i) => ({ title, id: `${pid}-s${i + 1}`,
      blocks: ids.map((n) => {
        const b = n.startsWith("x") ? extras[n] : pool.find((x) => x.number === n);
        if (!b) throw new Error(`Outline step '${title}' names unknown block ${n}`);
        return b;
      }) }));
    return {
      understand: o.understand.map(([title, keys], i) => ({ title, id: `${anchor}-u${i + 1}`, html: keys.map((k) => section(k, keys.length === 1 ? title : null)).join("\n") })),
      sources: o.sources.map((k) => section(k)).join("\n"),
      settings: o.settings.map((k) => section(k)).join("\n"),
      formats: o.formats, crs: o.crs, workflow: o.workflow, generate: o.generate, verify: o.verify,
      partA: steps(o.partA, conceptBlocks, `${anchor}-concepts`),
      partB: steps(o.partB, blocks, anchor),
      keys: [...o.understand.flatMap(([, k]) => k), ...o.sources, ...o.settings],
    };
  };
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

  // The five pages and the concept-note sections each one shows (participant-data/concepts.md, "## N.M").
  const teach = teachingImages(JSON.parse(read("./participant-data/images.json")));
  config.addFilter("teach", teach);
  const sections = conceptSections(read("./participant-data/concepts.md"), caption, teach);
  const PAGES = {
    p1: { slug: "severity", short: "Severity", sections: ["2-4", "2-5", "2-6", "2-7", "2-8", "2-9", "2-10", "3-1", "3-2", "3-3", "3-4", "3-5", "3-6", "3-9", "4-4", "4-5"] },
    p2: { slug: "recovery", short: "Recovery", sections: ["3-7", "3-8", "4-3"] },
    p3: { slug: "cbi", short: "CBI", sections: ["3-10"] },
    p4: { slug: "active-fire", short: "Active fire", sections: ["3-11", "4-6"] },
  };
  const SETUP = { background: ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3"], data: ["4-1", "4-2", "4-7"] };
  const used = new Set([...Object.values(PAGES).flatMap((x) => x.sections), ...SETUP.background, ...SETUP.data]);
  for (const k of Object.keys(sections)) if (!used.has(k)) throw new Error(`Concept section ${k} is on no page`);
  const setupHtml = (keys) => keys.map((k) => onlyHere(sections[k].html, "index.html")).join("\n");
  config.addGlobalData("setupConcepts", { background: setupHtml(SETUP.background), data: setupHtml(SETUP.data) });
  config.addGlobalData("participant", {
    release,
    groups,
    manuscript,
    install: (() => { const s = parseScript("00_install_packages.R"); return { ...s, blocks: finish(s.blocks, "install", "none", s.code) }; })(),
    check: (() => { const s = parseScript("00_check_project.R"); return { ...s, blocks: finish(s.blocks, "check", "none", s.code) }; })(),
    captions,
    practicals: practicals.map((p, index) => {
      const anchor = `practical-${index + 1}`;
      // Stepwise practicals: seven-part teaching cards from participant-data/teach_pNN.json (tools/build-teach.mjs).
      const teachFile = `./participant-data/teach_p0${index + 1}.json`;
      const teach = existsSync(new URL(teachFile, import.meta.url)) ? JSON.parse(read(teachFile)) : null;
      const script = parseScript(p.file, !teach);
      if (!teach && script.blocks.length !== 11) throw new Error(`${p.file} must have 11 blocks (10 Generate, 11 Verify)`);
      const recovery = p.id === "p2";
      const fullGuide = p.id === "p3" || p.id === "p4";
      let blocks;
      if (teach) {
        if (teach.blocks.length !== script.blocks.length) throw new Error(`${teachFile} is out of date: run tools/sync-participant.mjs`);
        blocks = teach.blocks.map((b, i) => {
          if (b.copyText !== blockText(script.code, b.number)) throw new Error(`${teachFile} Block ${b.number} differs from ${p.file}: run tools/sync-participant.mjs`);
          return { ...b, teach: true, prev: i > 0 ? `${anchor}-b${teach.blocks[i - 1].number}` : null,
            next: i < teach.blocks.length - 1 ? `${anchor}-b${teach.blocks[i + 1].number}` : null };
        });
      } else {
        const annotated = recovery
          ? withNotes(script, p.file, recoveryNotes)
          : withNotes(script, p.file, { ...p.blocks, ...newBlocks[p.id] }, { ...practicalOutputs[p.id], ...newOutputs[p.id] });
        blocks = finish(annotated, anchor, "practical", script.code).map((block) => recovery ? block : { ...block, fullGuide: true });
      }
      const c = concepts[p.id];
      const cscript = parseScript(c.file);
      const conceptBlocks = recovery || fullGuide ? [] : finish(withNotes(cscript, c.file, c.blocks), `${anchor}-concepts`, "concept", cscript.code);
      if (recovery && blocks.some((block) => !block.check)) {
        throw new Error("Every Recovery block needs a Check your work note");
      }
      const fig = ([img, key]) => ({ img, caption: caption(key), source: `outputs/${key.split("/")[0]}/figures` });
      const learn = learning[p.id];
      if (!learn?.outcomes?.length || !learn?.recap?.length || (!recovery && !learn?.quiz?.length)) throw new Error(`No outcomes, quiz or recap for ${p.id}`);
      const quiz = (learn.quiz ?? []).map((item, k) => {
        if (item.options.filter((o) => o.ok).length !== 1 || !item.why) throw new Error(`Quiz ${p.id} item ${k + 1} needs exactly one correct option and a reason`);
        return { ...item, id: `${anchor}-q${k + 1}` };
      });
      const site = PAGES[p.id];
      const sectionHtml = (k) => {
        if (!sections[k]) throw new Error(`No concept section ${k} for ${p.id}`);
        return onlyHere(sections[k].html, `pg-practical-${index + 1}.html`);
      };
      const conceptHtml = site.sections.filter((k) => k !== "4-6").map(sectionHtml).join("\n");
      const outline = stages[p.id]?.outline ? buildOutline(stages[p.id].outline, sections, `${site.slug}.html`, anchor, fig, blocks, conceptBlocks) : null;
      return {
        ...p, ...script, blocks, recovery, fullGuide, teach: !!teach, teachSource: teach?.source, teachOutputs: teach?.outputs ?? [], folder: p.folder ?? ({ p1: "01-severity", p2: "02-recovery", p3: "03-cbi-plan", p4: "04-active-fire" })[p.id], teachMinutes: teach?.totalSeconds ? Math.round(teach.totalSeconds / 60) : null, number: index + 1, outline, anchor, page: site.slug + ".html", pageNo: index + 2, short: site.short,
        concepts: conceptHtml,
        sourceDetails: p.id === "p4" ? sectionHtml("4-6") : "",
        group: groups.find((g) => g.practical === p.id),
        outcomes: learn.outcomes, recap: learn.recap, quiz: stages[p.id]?.outline ? [] : quiz,   // Severity has no quiz
        stage: stages[p.id],
        concept: { ...c, ...cscript, blocks: conceptBlocks, anchor: `${anchor}-concepts` },
        figures: p.figures.map(fig),
        reference09: fig(p.reference09),
      };
    }),
  });
  for (const g of glossary) if (!g.id || !g.term || !g.def || !g.match?.length) throw new Error("Incomplete glossary entry " + g.id);
  config.addGlobalData("dataSources", dataSources);
  config.addGlobalData("glossary", glossary);
  config.addGlobalData("feedback", feedback);
  config.addFilter("caption", caption);
  config.addWatchTarget("participant-data/concepts.md");
  config.addWatchTarget("participant-data/images.json");
  // The guide pages, in reading order (used by the contents rail and the previous / next links).
  config.addGlobalData("guidePages", [
    { url: "index.html", n: 1, title: "Setup", sub: "Install R, download and check the project" },
    ...practicals.map((p, i) => ({ url: PAGES[p.id].slug + ".html", n: i + 2, title: PAGES[p.id].short, sub: p.title })),
  ]);
  config.addFilter("pageIndex", (pages, url) => pages.findIndex((g) => url.endsWith("/" + g.url) || url === g.url || (g.url === "index.html" && url === "/")));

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
      // A short probe such as "if" would match the first "if" in the block: use a longer piece of the snippet instead.
      const tries = probe.length > 3 ? [probe] : [snippet.slice(0, 30), snippet.split("(").slice(0, 2).join("("), snippet.split("(")[0].trim()];
      const at = tries.map((t) => code.indexOf(t)).find((i) => i >= 0) ?? -1;
      if (at < 0) return;
      const line = code.slice(0, at).split("\n").length - 1;
      marks.set(line, [...(marks.get(line) || []), i + 1]);
    });
    return lines.map((l, i) => `<span class="ln${marks.has(i) ? " has-mk" : ""}">${marks.has(i) ? marks.get(i).map((n) => `<span class="mk" aria-label="explanation ${n}">${n}</span>`).join("") : ""}${l || " "}</span>`).join("");
  });
  config.addFilter("pscode", colour(PS_TOKENS, ["c", "s", "f", "k"]));
  config.addFilter("plain", esc);

  config.addWatchTarget("participant.mjs");
  config.addWatchTarget("participant-learning.mjs");
  config.addWatchTarget("participant-stages.mjs");
  config.addWatchTarget("participant-sources.mjs");
  config.addWatchTarget("participant-data/*.json");
}
