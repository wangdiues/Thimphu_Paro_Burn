// The pages of the notebook library, in reading order. `file` is the Markdown source in notebook-library/pages.
const lessons = [
  ["satellite-images-and-pixels", "Satellite imagery and pixels", "What a pixel is, and what its numbers mean."],
  ["near-infrared-and-shortwave-infrared", "Near-infrared and shortwave infrared", "Why fire shows best in light the eye cannot see."],
  ["loading-and-displaying-imagery", "Loading and displaying imagery", "Open two images and draw them.", "Loading and displaying satellite imagery"],
  ["calculating-nbr", "Calculating NBR", "Turn two bands into the Normalised Burn Ratio.", "Calculating NBR"],
  ["calculating-dnbr", "Calculating dNBR", "Measure the change between the two dates.", "Calculating dNBR"],
  ["making-a-burn-severity-map", "Making a burn severity map", "Classify dNBR, draw the map and measure the area.", "Creating and interpreting a burn severity map"],
].map(([slug, title, text, basics], i) => ({ slug, title: `${i + 1}. ${title}`, text, basics }));

// The short guides: [address, title, the notebook and the step (heading) they explain], in the order of the steps.
// The menu, the how-to page, the link in the notebook and the link in the guide all come from this list.
const guides = [
  ["find-satellite-images", "Find satellite images for a forest fire", "00", "find-and-choose-the-images"],
  ["choose-image-dates", "Select suitable pre-fire and post-fire dates", "00", "find-and-choose-the-images"],
  ["apply-masks", "Apply cloud and shadow masks", "00", "mask-cloud-shadow-and-water"],
  ["check-image-alignment", "Check image alignment", "00", "check-the-alignment-of-the-images"],
  ["display-composites", "Display natural-colour and false-colour composites", "00", "display-natural-and-false-colour"],
  ["calculate-nbr-and-dnbr", "Calculate NBR and dNBR", "01", "calculate-dnbr"],
  ["delineate-a-perimeter", "Delineate a burned-area perimeter", "01", "draw-the-burned-area"],
  ["apply-severity-thresholds", "Apply burn severity thresholds", "01", "classify-burn-severity"],
  ["calculate-area-in-hectares", "Calculate burned area in hectares", "01", "classify-burn-severity"],
  ["calculate-rdnbr-and-rbr", "Calculate RdNBR and RBR", "01", "calculate-rdnbr-and-rbr"],
  ["export-results", "Export GeoTIFFs, GeoPackages and summary tables", "01", "export-the-results"],
  ["correct-dnbr-background", "Compare corrected and uncorrected dNBR", "01", "test-other-settings"],
  ["classify-with-random-forest", "Classify burned areas using Random Forest", "02", "train-the-random-forest"],
  ["compare-mapping-methods", "Compare mapping methods", "03", "compare-the-area-of-ten-maps"],
  ["assess-uncertainty", "Assess uncertainty and map agreement", "03", "map-the-uncertainty"],
  ["area-by-forest-and-terrain", "Calculate burned area by forest type and terrain", "04", "calculate-area-by-forest-land-cover-and-terrain"],
  ["estimate-biomass-and-carbon", "Estimate biomass and carbon", "04", "estimate-biomass-and-carbon"],
  ["find-roads-and-farmland", "Find roads and farmland near a fire", "04", "find-roads-and-farmland"],
  ["rank-places-to-visit", "Rank places for a field visit", "04", "rank-places-for-a-field-visit"],
  ["compare-with-unburned-land", "Compare a burn with unburned land", "05", "compare-with-unburned-land"],
  ["measure-vegetation-recovery", "Measure vegetation recovery", "05", "calculate-the-recovery"],
  ["map-vegetation-recovery", "Map vegetation recovery", "05", "map-the-recovery"],
  ["make-a-fire-report", "Make a fire report", "06", "make-the-map-and-the-report"],
].map(([slug, title, of, step]) => ({ slug, title, of, step }));

const qgis = [
  ["qgis-practice-data", "Get the data", "The files for the guide, and a second fire to download yourself."],
  ["burn-severity-in-qgis", "Burn severity, step by step", "Seven steps with a picture for every click."],
  ["make-composites-in-qgis", "Make image composites", "Natural colour, infrared and burn view."],
].map(([slug, title, text]) => ({ slug, title, text }));

const notebooks = [
  ["notebook-00", "00", "Find and prepare satellite imagery", "Search every image around a fire, choose the dates, and download images, masks, terrain and fire detections."],
  ["notebook-01", "01", "Forest fire burn severity", "The central lesson: from two images to a severity map with areas."],
  ["notebook-02", "02", "Machine learning classification", "Train and test a classifier, map burn probability and compare models fairly."],
  ["notebook-03", "03", "Validation and uncertainty", "Compare maps, show where they disagree and prepare a field check."],
  ["notebook-04", "04", "Post-fire impact assessment", "Forest, terrain, biomass and roads inside and near the burned area."],
  ["notebook-05", "05", "Vegetation recovery", "Follow NDVI and NBR for years and compare them with unburned land."],
  ["notebook-06", "06", "Mapping and reporting", "Put all results into one report, as HTML, PDF and Excel."],
].map(([slug, nb, title, text]) => ({ slug, nb, title: `${nb} ${title}`, text, children: guides.some((g) => g.of === nb) ? guides.filter((g) => g.of === nb) : undefined }));

const start = [
  { slug: "introduction-to-burn-severity", title: "Introduction", text: "What burn severity is, and how a satellite can see it." },
  { slug: "installation", title: "Download and installation", text: "Set up Python, R or QGIS." },
  { slug: "project-folders", title: "Understanding the project folders", text: "Where the images, notebooks and results are." },
  { slug: "introduction-to-jupyter", title: "Introduction to Jupyter notebooks", text: "Open, run and save a Python notebook." },
  { slug: "introduction-to-r-markdown", title: "Introduction to R Markdown", text: "Open, run and knit an R Markdown notebook." },
  { slug: "introduction-to-qgis", title: "Introduction to QGIS", text: "The window, layers, coordinates, the Raster Calculator and maps." },
];
const data = [
  { slug: "mewang-2023", title: "Study area: Mewang 2023", text: "The fire used in every lesson, with an interactive map." },
  { slug: "sentinel-2", title: "Sentinel-2", text: "The main image source: 10 and 20 m bands, every five days." },
  { slug: "landsat", title: "Landsat", text: "30 m images, and the only source for older fires." },
  { slug: "modis-viirs-firms", title: "MODIS and VIIRS", text: "When and roughly where a fire was burning." },
  { slug: "digital-elevation-model", title: "Digital elevation model", text: "Elevation, slope, aspect and terrain shadow." },
  { slug: "quality-masks", title: "Image quality and preprocessing", text: "Cloud, shadow, snow, water and invalid pixels." },
  { slug: "reference-perimeters", title: "Reference perimeters", text: "Mapped and provisional outlines, and what they can prove." },
];
const methods = [
  { slug: "spectral-indices", title: "Spectral indices", text: "NBR, dNBR, RdNBR and RBR.", children: [
    { slug: "method-nbr-dnbr", title: "NBR and dNBR", text: "The index and the change in it." },
    { slug: "method-rdnbr-rbr", title: "RdNBR and RBR", text: "Change relative to the vegetation before the fire." },
    { slug: "method-background-correction", title: "Background correction", text: "Removing change that has nothing to do with fire." },
  ] },
  { slug: "classification", title: "Classification", text: "Fixed classes, Otsu and Random Forest.", children: [
    { slug: "method-severity-classes", title: "Severity classes", text: "The provisional limits, and why they need calibration in Bhutan." },
    { slug: "method-otsu", title: "Otsu thresholding", text: "A threshold chosen by the image itself." },
    { slug: "method-random-forest", title: "Random Forest", text: "Many decision trees that vote." },
  ] },
  { slug: "method-accuracy-uncertainty", title: "Accuracy assessment", text: "Agreement, accuracy and how to measure them." },
  { slug: "method-comparison", title: "Method comparison", text: "How much the area depends on the method." },
];
const apps = [
  ["app-map", "Interactive map of Mewang", "Severity, outline, fire detections, burn probability and recovery."],
  ["app-compare", "Compare images before and after", "Move a line across the burn and change the bands."],
  ["app-calculator", "Burn index calculator", "NBR, dNBR, RdNBR and RBR from your own numbers."],
  ["app-threshold", "Explore the dNBR threshold", "See how the limit changes the burned area."],
].map(([slug, title, text]) => ({ slug, title, text }));
const second = [{ slug: "gidakom-2019", title: "Second example: Gidakom 2019", text: "A stronger fire with an outline from an earlier mapping." }];

// Three groups with folded sections, as in the DEA Knowledge Hub
export const nav = [
  { group: "Getting started", items: [
    { slug: "beginners-guide", title: "Beginner’s guide", children: [...start, ...lessons] },
  ] },
  { group: "Explore the notebooks", items: [
    { slug: "data-products", title: "Data products", children: [...data, ...second] },
    { slug: "how-to-guides", title: "How-to guides", children: notebooks },
    { slug: "qgis-guides", title: "QGIS guides", children: qgis },
    { slug: "interactive-apps", title: "Interactive apps", children: apps },
  ] },
  { group: "Reference", items: [
    { slug: "scientific-methods", title: "Scientific methods", children: methods },
    { slug: "toolkit", title: "Toolkit download" },
    { slug: "benchmark-references", title: "Benchmark references" },
    { slug: "references", title: "Scientific references" },
    { slug: "glossary", title: "Glossary" },
    { slug: "citation", title: "Citation and licence" },
  ] },
];
export const groups = { "beginner-start": start, lessons, notebooks, second, guides, qgis, "data-products": data, "interactive-apps": apps, "scientific-methods": methods };

// The lines under the title and the tags at the end of a page: [products used, tags]
const S2 = '<a href="sentinel-2.html">Sentinel-2 Level-2A</a>', V = '<a href="modis-viirs-firms.html">VIIRS active fire</a>', D = '<a href="digital-elevation-model.html">Copernicus DEM</a>';
export const facts = {
  "notebook-00": [[S2, V, D], "satellite images, cloud mask, false colour, active fire"],
  "notebook-01": [[S2, V], "NDVI, NBR, dNBR, RdNBR, RBR, burn severity, burned area"],
  "notebook-02": [[S2], "machine learning, Random Forest, classification, burned area"],
  "notebook-03": [[S2], "validation, agreement, uncertainty, Composite Burn Index"],
  "notebook-04": [[S2, D, "forest, land cover, biomass and road maps"], "overlay, exposure, forest type, biomass, terrain"],
  "notebook-05": [[S2], "recovery, time series, NBR, NDVI"],
  "notebook-06": [["results of notebooks 00 to 05"], "map design, report, cartography"],
  "find-satellite-images": [[S2], "satellite images, search"], "choose-image-dates": [[S2], "satellite images, dates"], "apply-masks": [[S2], "cloud mask, shadow"],
  "check-image-alignment": [[S2], "alignment, quality"], "display-composites": [[S2], "false colour, natural colour"], "calculate-nbr-and-dnbr": [[S2], "NBR, dNBR"],
  "calculate-rdnbr-and-rbr": [[S2], "RdNBR, RBR"], "apply-severity-thresholds": [[S2], "burn severity, threshold"], "correct-dnbr-background": [[S2], "dNBR, offset"],
  "delineate-a-perimeter": [[S2, V], "burned area, outline"], "classify-with-random-forest": [[S2], "Random Forest, machine learning"], "calculate-area-in-hectares": [[S2], "burned area, hectares"],
  "compare-mapping-methods": [[S2], "threshold, agreement"], "assess-uncertainty": [[S2], "uncertainty, agreement"], "export-results": [[S2], "GeoTIFF, GeoPackage, CSV"],
  "area-by-forest-and-terrain": [[S2, D, "forest and land cover maps"], "forest type, slope, burned area"], "estimate-biomass-and-carbon": [[S2, "biomass map"], "biomass, carbon"], "find-roads-and-farmland": [[S2, "road and land cover maps"], "exposure, roads"], "rank-places-to-visit": [[S2, D, "forest, stream and protected area maps"], "field visit, restoration"], "compare-with-unburned-land": [[S2], "recovery, time series"], "measure-vegetation-recovery": [[S2], "recovery, NBR"], "map-vegetation-recovery": [[S2], "recovery, map"], "make-a-fire-report": [["results of notebooks 00 to 05"], "report"],
  "loading-and-displaying-imagery": [[S2], "beginner, satellite images"], "calculating-nbr": [[S2], "beginner, NBR"], "calculating-dnbr": [[S2], "beginner, dNBR"], "making-a-burn-severity-map": [[S2], "beginner, burn severity, burned area"],
};

// Every page with its trail of parents and its neighbours.
export const pages = [];
const add = (p, trail, group) => { pages.push({ ...p, url: `${p.slug}.html`, trail, group }); (p.children ?? []).forEach((c) => add(c, [...trail, p], group)); };
nav.forEach((g) => g.items.forEach((p) => add(p, [], g.group)));
pages.forEach((p, i) => { p.prev = pages[i - 1]; p.next = pages[i + 1]; });
