import { readFileSync } from "node:fs";
import { participantConfig } from "./participant-config.mjs";

// Five-page burn-severity mapping workshop site: 1 Setup, 2 Severity, 3 Recovery, 4 CBI, 5 Active fire.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

export default function (config) {
  participantConfig(config, read);
  config.addPassthroughCopy("src/assets");
  config.ignores.add("src/assets/**");   // downloads such as 00_data_health.md are copied, never rendered as pages
  return { dir: { input: "src", output: "_site" } };
}
