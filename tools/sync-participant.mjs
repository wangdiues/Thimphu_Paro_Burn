// Copy the participant-guide material from the burn-severity package into the site.
//   node tools/sync-participant.mjs "<path to thimphu_paro_burn_severity or the extracted ZIP>"
// Copies the RStudio scripts (shown in full on the pages), the per-block Console output captured by
// scripts/capture_block_outputs.R, the figure captions and resized copies of the reference figures (ffmpeg). Run it whenever a script or output changes, then build.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildTeach } from "./build-teach.mjs";

const pkg = resolve(process.argv[2] || "");
if (!existsSync(join(pkg, "config", "settings.json"))) throw new Error("Pass the package folder as the first argument.");
const site = fileURLToPath(new URL("..", import.meta.url));   // decodes spaces (%20) in the path
const out = (...p) => join(site, ...p);
const fresh = (dir) => { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); };

// 1. Scripts, exactly as shipped in the ZIP.
// The concepts-0N scripts are no longer in the package folder; the site keeps its own tracked copies of them
// (used by the concepts pages), so only the files the package still has are replaced.
mkdirSync(out("src/code/participant/r_studio_run"), { recursive: true });
const scripts = ["00_install_packages.R", "00_check_project.R",
  "concepts-01-one-fire.R", "practical-01-severity.R", "concepts-02-trajectory.R", "practical-02-recovery.R",
  "concepts-03-field.R", "practical-03-cbi-plan.R", "concepts-04-active-fire.R", "practical-04-active-fire.R"];
for (const file of scripts) {
  const src = join(pkg, "r_studio_run", file);
  if (existsSync(src)) copyFileSync(src, out("src/code/participant/r_studio_run", file));
  else if (!file.startsWith("concepts-") || !existsSync(out("src/code/participant/r_studio_run", file))) throw new Error(`Missing script: ${src}`);
}

// 2. Console output of every block and the figure captions (build-time data, not published as files).
mkdirSync(out("participant-data"), { recursive: true });
copyFileSync(join(pkg, "docs/participant_guide/block_outputs.json"), out("participant-data/block_outputs.json"));
const captions = {};
for (const folder of ["01-severity", "02-recovery", "03-cbi-plan", "04-active-fire"]) {
  const text = readFileSync(join(pkg, "outputs", folder, "captions.md"), "utf8");
  for (const [, n, caption] of text.matchAll(/^Figure (\d+)\. (.+)$/gm)) captions[`${folder}/${n.padStart(2, "0")}`] = caption.trim();
}
writeFileSync(out("participant-data/captions.json"), JSON.stringify(captions, null, 2));

// 3. Figures, resized for the web.
const figures = [
  ["01-severity", "fig_01_incident_overview"], ["01-severity", "fig_02_change_maps_top6"],
  ["01-severity", "fig_03_rule_selection"], ["01-severity", "fig_04_independent_evaluation"],
  ["01-severity", "fig_05_detection_by_area_sensor"], ["01-severity", "fig_06_search_radius_sensitivity"],
  ["01-severity", "fig_07_window_sensitivity"], ["01-severity", "fig_08_area_agreement"],
  ["01-severity", "fig_09_nonforest_composition"], ["01-severity", "fig_10_rbr_vs_rdnbr"], ["01-severity", "fig_11_fuel_models"],
  ["02-recovery", "fig_01_spectral_trajectory"], ["02-recovery", "fig_02_trajectory_by_class"],
  ["02-recovery", "fig_03_reference_and_followup"],
  ["03-cbi-plan", "fig_01_field_design_map"], ["03-cbi-plan", "fig_02_months_fire_to_field"],
  ["04-active-fire", "fig_01_best_image_per_fire"], ["04-active-fire", "fig_02_location_map"],
  ["04-active-fire", "fig_03_af2019_01_s2_20190224"]];
// Remove only the files this step and buildTeach generate; the hand-made teaching, hero, guide and workflow
// images in the same folder are tracked in git and must stay.
mkdirSync(out("src/assets/participant"), { recursive: true });
for (const f of readdirSync(out("src/assets/participant"))) {
  if (/^(p0[1-4]_fig_|own_|teach_)/.test(f) || f === "p02_individual_trajectory.png" || f === "p02_overall_trajectory.png") {
    rmSync(out("src/assets/participant", f));
  }
}
const shrink = (from, to, width) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-vf",
  `scale='min(${width},iw)':-2:flags=lanczos`, ...(to.endsWith(".jpg") ? ["-q:v", "3"] : ["-compression_level", "9"]), to]);
// Satellite images and maps on imagery are stored as JPEG; charts stay PNG.
for (const [folder, name] of figures) {
  const ext = folder === "04-active-fire" ? ".jpg" : ".png";
  shrink(join(pkg, "outputs", folder, "figures/png", name + ".png"), out("src/assets/participant", `p${folder.slice(0, 2)}_${name}${ext}`), 1400);
}
for (const name of ["individual_trajectory", "overall_trajectory"]) {
  copyFileSync(join(pkg, "outputs/02-recovery/figures", name + ".png"), out("src/assets/participant", `p02_${name}.png`));
}
const own = join(pkg, "docs/participant_guide/figures");
for (const file of readdirSync(own).filter((f) => f.endsWith(".png"))) {
  const name = "own_" + file.replace(/^group_\d__DOFPS_\d{4}_[A-Z0-9]+_/, (m) => m.slice(0, 9)).replace(/[^a-z0-9_.]/gi, "_").toLowerCase();
  shrink(join(own, file), out("src/assets/participant", name), 1100);
}

// 4. Seven-part teaching cards of the stepwise practicals (after step 3, which empties src/assets/participant).
for (const id of ["p01", "p02", "p03", "p04"]) await buildTeach(pkg, id);

console.log("Synced participant material from", pkg);
console.log(readdirSync(out("src/assets/participant")).join("\n"));
