import { library } from "./notebook-library/render.mjs";

// The notebook library in notebooks/, the start page, and short pages that forward old addresses.
export default function (config) {
  config.addPassthroughCopy("src/assets");
  config.addGlobalData("lib", () => library());
  config.addGlobalData("redirects", () => redirects);
  config.addPassthroughCopy({ "notebook-library/assets": "notebooks/assets", "notebook-library/figures": "notebooks/figures", "notebook-library/files": "notebooks/files" });
  return { dir: { input: "src", output: "_site" } };
}

// old address -> page that covers the subject now
export const redirects = [
  ["index.html", "notebooks/index.html"],
  ["participant-guide.html", "notebooks/index.html"],
  ["setup.html", "notebooks/installation.html"],
  ["severity.html", "notebooks/notebook-01.html"],
  ["recovery.html", "notebooks/notebook-05.html"],
  ["cbi.html", "notebooks/notebook-03.html"],
  ["active-fire.html", "notebooks/modis-viirs-firms.html"],
  ["notebooks/notebooks.html", "how-to-guides.html"],
  ["notebooks/workshop-and-notebooks.html", "index.html"],
].map(([from, to]) => ({ from, to }));
