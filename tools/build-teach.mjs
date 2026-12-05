// Build the seven-part teaching cards of a stepwise practical.
//   node tools/build-teach.mjs "<package folder>" p01 [p02 ...]      (also called at the end of sync-participant.mjs)
// Reads, from the package:
//   r_studio_run/practical-0N-*.R                     the block code (exactly what participants copy)
//   scripts/block_looks/p0N/look_NN.R                 the look command of each block
//   scripts/block_looks/p0N/console.json              Console of every block and look, recorded by scripts/record_block_looks.R
//   scripts/block_looks/p0N/png/bNN_k.png             the look plots (blank plots under 5 KB are left out)
//   scripts/block_looks/p0N/timing.json               seconds per block in the recorded run
//   scripts/block_looks/p0N/values.json               numbers read from outputs/ by scripts/export_teach_values.R
//   outputs/<folder>/...                              official figures (web copies <= 1400 px) and downloads
// and from the site: participant-data/teach-text/p0N.mjs (concept, functions, meaning, check per block).
// Writes participant-data/teach_p0N.json and copies images and downloads to src/assets/participant/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPTS = { p01: "practical-01-severity.R", p02: "practical-02-recovery.R", p03: "practical-03-cbi-plan.R", p04: "practical-04-active-fire.R" };
const FOLDERS = { p01: "01-severity", p02: "02-recovery", p03: "03-cbi-plan", p04: "04-active-fire" };
const MAX_DOWNLOAD = 95 * 1024 * 1024;   // GitHub refuses files over 100 MB
const site = fileURLToPath(new URL("..", import.meta.url));
const assets = join(site, "src/assets/participant");
const lf = (s) => s.replace(/\r\n/g, "\n");

export async function buildTeach(pkg, id) {
  const look = join(pkg, "scripts/block_looks", id);
  const textFile = join(site, "participant-data/teach-text", `${id}.mjs`);
  if (!existsSync(textFile) || !existsSync(join(look, "console.json"))) return false;
  const text = (await import(pathToFileURL(textFile).href + `?t=${Date.now()}`)).default;
  const values = JSON.parse(readFileSync(join(look, "values.json"), "utf8"));
  const consoleRec = JSON.parse(readFileSync(join(look, "console.json"), "utf8"));
  const timing = existsSync(join(look, "timing.json")) ? JSON.parse(readFileSync(join(look, "timing.json"), "utf8")) : {};
  const captions = {};
  for (const [, n, c] of lf(readFileSync(join(pkg, "outputs", FOLDERS[id], "captions.md"), "utf8")).matchAll(/^Figure (\d+)\. (.+)$/gm)) captions[Number(n)] = c.trim();
  const file = SCRIPTS[id];
  const code = lf(readFileSync(join(pkg, "r_studio_run", file), "utf8"));
  const lines = code.split("\n");
  const starts = lines.flatMap((l, i) => (/^# Block \d{2}: .+ ----$/.test(l) ? [i] : []));
  mkdirSync(assets, { recursive: true });
  const shrink = (from, to, width) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-vf",
    `scale='min(${width},iw)':-2:flags=lanczos`, ...(to.endsWith(".jpg") ? ["-q:v", "3"] : ["-compression_level", "9"]), to]);
  const joined = (v) => (Array.isArray(v) ? v.join("\n") : (v ?? "")).replace(/\s+$/, "");
  const minutes = (s) => (s < 60 ? `under a minute` : `about ${Math.round(s / 60)} minute${Math.round(s / 60) === 1 ? "" : "s"}`);

  const blocks = starts.map((start, k) => {
    const body = lines.slice(start, k + 1 < starts.length ? starts[k + 1] : lines.length);
    while (body.length && !body[body.length - 1].trim()) body.pop();
    const [, number, title] = /^# Block (\d{2}): (.+) ----$/.exec(body[0]);
    let i = 1;
    while (i < body.length && body[i].startsWith("#")) i++;
    const shown = body.slice(i).join("\n");
    const t = text.blocks[number];
    if (!t?.concept || !t?.functions?.length || !t?.meaning || !t?.check) throw new Error(`${id} Block ${number}: concept, functions, meaning and check are all required`);
    for (const [fn] of t.functions) {
      const probe = fn.replace(/\(.*$/, "");
      if (!shown.includes(probe) && !t.functionsFromLook) throw new Error(`${id} Block ${number}: function ${fn} is not in the block code`);
    }
    const lookFile = join(look, `look_${number}.R`);
    let lookOut = null;
    if (existsSync(lookFile)) {
      const plots = [];
      for (let n = 1; existsSync(join(look, "png", `b${number}_${n}.png`)); n++) {
        const from = join(look, "png", `b${number}_${n}.png`);
        if (statSync(from).size < 5000) continue;   // blank plot
        const name = `teach_${id}_b${number}_${n}.png`;
        shrink(from, join(assets, name), 1100);
        plots.push(name);
      }
      lookOut = { code: lf(readFileSync(lookFile, "utf8")).replace(/\s+$/, ""), output: joined(consoleRec[`look_${number}`]) || null, plots };
    }
    const figures = (text.figures?.[number] ?? []).map((fig) => {
      const src = join(pkg, "outputs", FOLDERS[id], "figures/png", `${fig}.png`);
      const n = Number(/^fig_(\d+)_/.exec(fig)[1]);
      const caption = captions[n];
      if (!caption) throw new Error(`${id}: no caption for ${fig} in captions.md`);
      const img = `teach_${id}_${fig}.png`;
      shrink(src, join(assets, img), 1400);
      return { img, caption: `Figure ${n}. ${caption}`, source: `outputs/${FOLDERS[id]}/figures/png/${fig}.png` };
    });
    const downloads = (text.downloads?.[number] ?? []).map(([rel, note]) => {
      const src = join(pkg, rel);
      const size = statSync(src).size;
      const mb = size / 1048576;
      const label = rel;
      if (size > MAX_DOWNLOAD) return { label, href: null, note: `${note} (${mb.toFixed(0)} MB: too large for the website; it is in your own outputs folder)` };
      const dir = join(assets, "downloads", id);
      mkdirSync(dir, { recursive: true });
      const name = rel.replace(/^outputs\/[^/]+\//, "").replace(/[\\/]/g, "__");
      copyFileSync(src, join(dir, name));
      return { label, href: `assets/participant/downloads/${id}/${name}`, note: `${note} (${mb < 1 ? Math.max(1, Math.round(size / 1024)) + " KB" : mb.toFixed(1) + " MB"})` };
    });
    const html = (v) => (typeof v === "function" ? v(values) : v);
    // Files this block created or rewrote in the recorded run (scripts/record_block_looks.R, files_NN); a folder with
    // more than 4 new files is shown once, with its count.
    const rec = consoleRec[`files_${number}`];
    let written = null;
    if (rec !== undefined) {
      const byDir = new Map();
      for (const f of [].concat(rec ?? [])) { const d = f.replace(/\/[^/]+$/, ""); byDir.set(d, [...(byDir.get(d) ?? []), f]); }
      written = { count: [].concat(rec ?? []).length, items: [...byDir].flatMap(([d, fs]) => (fs.length > 4 ? [`${d}/ (${fs.length} files)`] : fs)) };
    }
    return {
      number, title, file, rows: shown.split("\n").length, code: shown,
      copyText: body.join("\n") + "\n",
      console: joined(consoleRec[number]) || null,
      minutes: timing[number] != null && timing[number] >= 20 ? minutes(timing[number]) : null,
      concept: html(t.concept), functions: t.functions, meaning: html(t.meaning), check: html(t.check),
      look: lookOut, figures, downloads, written,
    };
  });
  writeFileSync(join(site, "participant-data", `teach_${id}.json`), JSON.stringify({ id, file, source: text.source, outputs: text.outputs ?? [], totalSeconds: Object.values(timing).reduce((x, y) => x + y, 0) || null, blocks }, null, 1).replace(/\r\n/g, "\n") + "\n");
  console.log(`teach_${id}.json: ${blocks.length} cards`);
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pkg = resolve(process.argv[2] || "");
  if (!existsSync(join(pkg, "config", "settings.json"))) throw new Error("Pass the package folder as the first argument.");
  for (const id of process.argv.slice(3)) if (!(await buildTeach(pkg, id))) console.log(`${id}: no teach text or console yet, skipped`);
}
