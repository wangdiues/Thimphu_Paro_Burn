import { readFileSync } from "node:fs";
import { participantConfig } from "./participant-config.mjs";
import { addImageDims } from "./tools/image-dims.mjs";

// Five-page burn-severity mapping workshop site: 1 Setup, 2 Severity, 3 Recovery, 4 CBI, 5 Active fire.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

export default function (config) {
  participantConfig(config, read);
  config.addPassthroughCopy("src/assets");
  config.ignores.add("src/assets/**");   // downloads such as 00_data_health.md are copied, never rendered as pages
  // Reserve each image's space (width/height from the file) so same-page links land on their target.
  const srcRoot = new URL("./src/", import.meta.url);
  config.addTransform("image-dims", (content, outputPath) => (outputPath?.endsWith(".html") ? addImageDims(content, srcRoot) : content));
  return { dir: { input: "src", output: "_site" } };
}
