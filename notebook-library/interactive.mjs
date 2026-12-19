// The interactive parts of a lesson. Each one has a plain version that works without scripts.
import { readFileSync } from "node:fs";
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const x = read("generated/explore.json"), quizzes = read("quizzes.json");
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
export const exploreFigures = ["natural", "infrared", "burn"].flatMap((k) => [`explore_${k}_before`, `explore_${k}_after`]).concat("explore_dnbr");

const VIEWS = [["natural", "Natural colour", "Red, green and blue, as the eye sees it. The burn is the dark patch in the middle."],
  ["infrared", "Near-infrared", "NIR, red and green. Green plants are bright red, and burned ground is dark."],
  ["burn", "Burn view", "SWIR2, NIR and green. Green plants are green, and burned ground is dark red."]];
const compare = () => `<figure class="tool" data-compare>
<div class="seg" role="group" aria-label="Bands shown">${VIEWS.map(([k, t, d], i) => `<button type="button" data-view="${k}" data-about="${attr(d)}" aria-pressed="${!i}">${t}</button>`).join("")}</div>
<div class="pair"><img data-when="after" src="figures/explore_natural_after.webp" alt="Mewang after the fire, 13 February 2023: a dark burned patch in the middle of the valley slopes" width="800" height="800"><img data-when="before" src="figures/explore_natural_before.webp" alt="Mewang before the fire, 3 February 2023: the same slopes without the dark patch" width="800" height="800"><span class="tag l" aria-hidden="true">Before</span><span class="tag r" aria-hidden="true">After</span></div>
<label class="slide">Move between before and after<input type="range" min="0" max="100" value="50" data-slide></label>
<figcaption><span data-about-now>${VIEWS[0][2]}</span> Left: 3 February 2023. Right: 13 February 2023. The fire was on 12 February. The box is 8 km wide. Contains modified Copernicus Sentinel data 2023.</figcaption></figure>\n`;

const field = (when, k, t) => `<label>${t}<input type="number" step="0.0001" min="0.0001" max="1" value="${x.pixel[when][k].toFixed(4)}" data-in="${when}.${k}"></label>`;
const set = (when, t) => `<fieldset><legend>${t}</legend>${field(when, "red", "Red")}${field(when, "nir", "NIR")}${field(when, "swir2", "SWIR2")}</fieldset>`;
const calculator = () => {
  const n = (a, b) => (a - b) / (a + b), p = x.pixel, nb = n(p.before.nir, p.before.swir2), na = n(p.after.nir, p.after.swir2), d = nb - na;
  const out = [["ndvi0", "NDVI before", n(p.before.nir, p.before.red)], ["ndvi1", "NDVI after", n(p.after.nir, p.after.red)], ["nbr0", "NBR before", nb], ["nbr1", "NBR after", na], ["dnbr", "dNBR", d], ["rdnbr", "RdNBR", d / Math.sqrt(Math.abs(nb) + 1e-6)], ["rbr", "RBR", d / (nb + 1.001)]];
  return `<form class="tool calc" data-calc aria-label="Index calculator">
<div class="sets">${set("before", "Before the fire")}${set("after", "After the fire")}</div>
<dl>${out.map(([k, t, v]) => `<div><dt>${t}</dt><dd data-out="${k}">${v.toFixed(3)}</dd></div>`).join("")}</dl>
<p class="say" role="status" data-say></p><button type="reset">Back to the Mewang pixel</button>
</form>\n`;
};

const threshold = () => `<figure class="tool" data-threshold>
<label class="slide">Lowest dNBR that counts as burned: <output data-cut>0.10</output><input type="range" min="0" max="0.7" step="0.01" value="0.1" data-limit></label>
<div class="pair"><img src="figures/explore_burn_after.webp" alt="Mewang after the fire with the pixels above the chosen limit in orange" width="800" height="800" loading="lazy"><canvas width="800" height="800" aria-hidden="true"></canvas></div>
<p class="say" role="status" data-say>At a limit of 0.10, ${x.box_ha["0.10"].toFixed(1)} ha in the whole box pass, and ${x.outline_ha.toFixed(1)} ha of them lie inside the outline.</p>
<figcaption>Orange: dNBR at or above the limit. Yellow line: the provisional outline, made with a limit of 0.10. Pale blue: not seen clearly on both dates.</figcaption></figure>\n`;

const quiz = (name) => {
  if (!quizzes[name]) throw new Error("No quiz " + name);
  return `<div class="quiz">${quizzes[name].map((q, i) => `<fieldset data-q><legend>${i + 1}. ${q.q}</legend>${q.a.map((a, j) => `<label><input type="radio" name="${name}-${i}" value="${j}"${j === q.right ? " data-right" : ""}> ${a}</label>`).join("")}<details><summary>Show the answer</summary><p><b>${q.a[q.right]}.</b> ${q.why}</p></details><p class="say" role="status" data-say data-why="${attr(q.why)}"></p></fieldset>`).join("\n")}</div>\n`;
};
const LAYERS = [["severity", "Severity classes", 1], ["outline", "Provisional outline", 1], ["hotspots", "VIIRS detections", 0], ["probability", "Random Forest, over 50 %", 0], ["recovery", "Recovery after 3 years", 0]];
export const mapFigures = ["map_before", "map_after", ...LAYERS.map(([k]) => "map_" + k)];
const ALT = {
  severity: "Severity layer: most of the burn is in the low class, with moderate classes along its middle",
  outline: "Outline layer: one large burned area with a few small patches beside it",
  hotspots: "Detection layer: triangles over and around the burn, some of them outside the outline",
  probability: "Probability layer: high inside the burn, with some higher values along the river",
  recovery: "Recovery layer: the middle of the burn has regained least, the lower part and the edges most",
};
const key = (items) => items.map(([c, t]) => `<li><i style="background:${c}"></i>${t}</li>`).join("");
const map = () => `<figure class="tool" data-map>
<div class="seg" role="group" aria-label="Background image"><button type="button" data-base="map_after" aria-pressed="true">After the fire</button><button type="button" data-base="map_before" aria-pressed="false">Before the fire</button></div>
<div class="layers">${LAYERS.map(([k, t, on]) => `<label><input type="checkbox" data-layer="${k}"${on ? " checked" : ""}> ${t}</label>`).join("")}</div>
<div class="view" tabindex="0" role="group" aria-label="Map of the Mewang fire. Arrow keys move it, plus and minus zoom."><div class="sheet"><img src="figures/map_after.webp" alt="Natural-colour image of the valley after the fire, with a dark burn in the middle" width="1000" height="1000" data-ground>${LAYERS.map(([k, t, on]) => `<img src="figures/map_${k}.webp" alt="${ALT[k]}" width="1000" height="1000" data-over="${k}"${on ? "" : " hidden"}>`).join("")}</div></div>
<div class="seg zoomers"><button type="button" data-by="1.5">Zoom in</button><button type="button" data-by="0.667">Zoom out</button><button type="button" data-by="0">Go to the burn</button></div>
<ul class="key"><li><b>Severity</b></li>${key([["#ffffbf", "low"], ["#fdae61", "moderate-low"], ["#f46d43", "moderate-high"], ["#a50026", "high"]])}</ul>
<ul class="key"><li><b>Recovery of NBR</b></li>${key([["#a6611a", "below 50 %"], ["#dfc27d", "50 to 80 %"], ["#80cdc1", "80 to 100 %"], ["#018571", "over 100 %"]])}</ul>
<figcaption>Yellow line: provisional outline. Red triangles: centres of VIIRS pixels. Bright red areas: Random Forest probability over 50 %. All layers are provisional and were made before this page was built. Drag the map to move it. Contains modified Copernicus Sentinel data 2023 to 2026.</figcaption></figure>\n`;
export const interactive = { compare, calculator, threshold, quiz, map };
