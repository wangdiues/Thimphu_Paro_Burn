import { readFileSync } from "node:fs";
import { participantConfig } from "./participant-config.mjs";
import { addImageDims } from "./tools/image-dims.mjs";
import { library } from "./notebook-library/render.mjs";

// Five-page burn-severity mapping workshop site: 1 Setup, 2 Severity, 3 Recovery, 4 CBI, 5 Active fire.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

export default function (config) {
  participantConfig(config, read);
  config.addPassthroughCopy("src/assets");
  config.ignores.add("src/assets/**");   // downloads such as 00_data_health.md are copied, never rendered as pages
  // The notebook library (notebooks/): its own layout, styles, figures and search index.
  config.addGlobalData("lib", () => library());
  config.addPassthroughCopy({ "notebook-library/assets": "notebooks/assets", "notebook-library/figures": "notebooks/figures" });
  // "Your plot" captions: what the look command drew. Uses the plot title(s) in the look code; otherwise
  // the "# Look: ..." comment at the top of the look command.
  config.addFilter("plotCaption", (look, i, n) => {
    const code = look?.code || "";
    const titles = [...code.matchAll(/\b(?:main|title)\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
    let what = n === 1 && titles.length > 1 ? titles.join(" and ") : titles[i];
    if (!what) what = (code.match(/^#\s*Look:\s*(.+)$/m)?.[1] || "").replace(/[.:]\s*$/, "");
    if (!what) return "";
    // Look comments written as instructions: say what the plot shows instead.
    what = what.replace(/^run the per-fire preparation on (the training fire .*) and map its indices$/i, "Spectral index maps of $1");
    return what.charAt(0).toUpperCase() + what.slice(1);
  });
  // Reserve each image's space (width/height from the file) so same-page links land on their target.
  const srcRoot = new URL("./src/", import.meta.url);
  config.addTransform("image-dims", (content, outputPath) => (outputPath?.endsWith(".html") ? addImageDims(content, srcRoot) : content));
  return { dir: { input: "src", output: "_site" } };
}
