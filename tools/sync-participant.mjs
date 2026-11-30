// Copy the participant-guide material from the burn-severity package into the site.
//   node tools/sync-participant.mjs "<path to thimphu_paro_burn_severity or the extracted ZIP>"
// Copies the RStudio scripts and the PowerShell runner (published in full on the page), the per-block Console
// output captured by scripts/capture_block_outputs.R, the figure captions, the group-work documents and
// resized copies of the reference figures (ffmpeg). Run it whenever a script or output changes, then build.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";

const pkg = resolve(process.argv[2] || "");
if (!existsSync(join(pkg, "config", "settings.json"))) throw new Error("Pass the package folder as the first argument.");
const site = resolve(new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1"));
const out = (...p) => join(site, ...p);
const fresh = (dir) => { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); };

// 1. Scripts, exactly as shipped in the ZIP.
fresh(out("src/code/participant"));
mkdirSync(out("src/code/participant/r_studio_run"), { recursive: true });
mkdirSync(out("src/code/participant/powershell"), { recursive: true });
const scripts = ["00_install_packages.R", "00_check_project.R",
  "concepts-01-one-fire.R", "practical-01-severity.R", "concepts-02-trajectory.R", "practical-02-recovery.R",
  "concepts-03-field.R", "practical-03-cbi-plan.R", "concepts-04-active-fire.R", "practical-04-active-fire.R"];
for (const file of scripts) copyFileSync(join(pkg, "r_studio_run", file), out("src/code/participant/r_studio_run", file));
copyFileSync(join(pkg, "powershell", "run_practicals.ps1"), out("src/code/participant/powershell/run_practicals.ps1"));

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
  ["01-severity", "fig_05_detection_by_area_sensor"], ["01-severity", "fig_07_window_sensitivity"],
  ["02-recovery", "fig_01_spectral_trajectory"], ["02-recovery", "fig_02_trajectory_by_class"],
  ["03-cbi-plan", "fig_01_field_design_map"], ["03-cbi-plan", "fig_02_months_fire_to_field"],
  ["04-active-fire", "fig_01_best_image_per_fire"], ["04-active-fire", "fig_02_location_map"],
  ["04-active-fire", "fig_03_af2019_01_s2_20190224"]];
fresh(out("src/assets/participant"));
const shrink = (from, to, width) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-vf",
  `scale='min(${width},iw)':-2:flags=lanczos`, ...(to.endsWith(".jpg") ? ["-q:v", "3"] : ["-compression_level", "9"]), to]);
// Satellite images and maps on imagery are stored as JPEG; charts stay PNG.
for (const [folder, name] of figures) {
  const ext = folder === "04-active-fire" ? ".jpg" : ".png";
  shrink(join(pkg, "outputs", folder, "figures/png", name + ".png"), out("src/assets/participant", `p${folder.slice(0, 2)}_${name}${ext}`), 1400);
}
const own = join(pkg, "docs/participant_guide/figures");
for (const file of readdirSync(own).filter((f) => f.endsWith(".png"))) {
  const name = "own_" + file.replace(/^group_\d__DOFPS_\d{4}_[A-Z0-9]+_/, (m) => m.slice(0, 9)).replace(/[^a-z0-9_.]/gi, "_").toLowerCase();
  shrink(join(own, file), out("src/assets/participant", name), 1100);
}

// 4. Group-work documents for direct download.
mkdirSync(out("src/assets/participant/docs"), { recursive: true });
for (const file of ["GROUP_WORK.pdf", "REFINEMENT_TEMPLATE.docx"])
  copyFileSync(join(pkg, "group_work", file), out("src/assets/participant/docs", file));
copyFileSync(join(pkg, "docs/manuscript/manuscript.pdf"), out("src/assets/participant/docs/manuscript.pdf"));
console.log("Synced participant material from", pkg);
console.log(readdirSync(out("src/assets/participant")).join("\n"));
