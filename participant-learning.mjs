// Learning layer of the participant guide: outcomes, quick checks, five-minute recaps, the glossary (shown on the
// Reference page and as pop-up definitions on every page) and the feedback settings.
// Every number here is taken from the package's results (README "Key results", results_*.json); do not add new
// analyses. The quick checks test concepts; they do not give away the "Interpret" questions, whose model answers are
// kept for facilitators only (docs/FACILITATOR_ANSWERS.md, never published).

// Each quiz item: q, options (exactly one with ok: true), why (shown after answering and in print).
export const learning = {
  p1: {
    outcomes: [
      "Turn a before and an after composite into NBR, dNBR and offset-corrected RBR for one real fire.",
      "Explain how the detection rule was chosen on placebo zones and judged on held-out zones.",
      "Read the detection rate by sensor and by fire size, and map the provisional spectral-change classes.",
    ],
    quiz: [
      { q: "What does RBR measure?",
        options: [
          { t: "The change in NBR from before to after the fire, scaled by the pre-fire NBR", ok: true },
          { t: "The temperature of the fire when the satellite passed" },
          { t: "The burned area measured on the ground" },
        ],
        why: "RBR is dNBR (pre-fire NBR minus post-fire NBR) relativised by the pre-fire value. It records a change in reflectance, nothing about heat, and it is not a field measurement." },
      { q: "Why is the offset measured in the unburned 2–5 km ring removed from every pixel?",
        options: [
          { t: "To cancel changes between the two composites that are not caused by the fire, such as season, moisture or sensor", ok: true },
          { t: "To remove clouds from the after-fire image" },
          { t: "To make small fires look larger" },
        ],
        why: "The ring did not burn, so whatever change it shows is background. Subtracting it leaves the change that belongs to the fire." },
      { q: "In held-out placebo zones the rule found a patch 7.0% of the time. What is the best reading of that number?",
        options: [
          { t: "7% of the reported fires were missed" },
          { t: "How often the rule flags change where no fire was reported: close to, but not exactly, a false-positive rate", ok: true },
          { t: "7% of the mapped area is wrong" },
        ],
        why: "Placebo zones are places with no reported fire. They may still hold unreported fires, so the background-detection rate approximates a false-positive rate without being one." },
    ],
    recap: [
      "Of 91 fire–sensor pairs, the rule detected 42%, with 7.0% background detection in held-out placebo zones (95% CI 5.9%–8.2%).",
      "Size matters most: 15% of fires reported under 1 ha were detected, against 92% of fires of 10 ha or more.",
      "The provisional mapped area is 1,135 ha. Its classes are spectral change, not burn severity, until field plots calibrate them.",
    ],
  },
  p2: {
    outcomes: [
      "Build one fire's spectral trajectory by hand, relative to its ring and to the year before the fire.",
      "Explain why a mixed-effects model with each fire as a random effect is used for all fires together.",
      "Read model-adjusted means (emmeans) and their confidence intervals year by year.",
    ],
    quiz: [
      { q: "Why is the burned patch compared with its own unburned ring in every year?",
        options: [
          { t: "Because the ring usually burns a year later" },
          { t: "So that year-to-year differences in rainfall, season or imagery affect both and cancel out", ok: true },
          { t: "To count how many pixels burned" },
        ],
        why: "Patch and ring share the same weather and the same images. Their difference isolates what is special about the burned patch." },
      { q: "Why is each fire a random effect in the model?",
        options: [
          { t: "So each fire has its own baseline and a fire with many years of data does not dominate the result", ok: true },
          { t: "Because the fires were chosen at random" },
          { t: "To make the p-values smaller" },
        ],
        why: "Years of the same fire are not independent. The random effect lets every fire count once, however many years it was followed." },
      { q: "What does the emmeans value for year 2 represent?",
        options: [
          { t: "The value for the largest fire in year 2" },
          { t: "The raw average of all pixels two years after fire" },
          { t: "The model-adjusted mean relative NBR two years after fire, across fires, with a 95% confidence interval", ok: true },
        ],
        why: "Estimated marginal means are averages predicted by the model, adjusted for the fire effect, one per year since fire." },
    ],
    recap: [
      "Relative NBR falls by 0.145 in the first post-fire year (Holm p < 0.001) and is still 0.085 lower in year 4.",
      "Few fires have long follow-up, so late years rest on fewer fires and wider intervals.",
      "This is spectral change only: a returning NBR is not proof that trees, understorey or soils have recovered.",
    ],
  },
  p3: {
    outcomes: [
      "Explain the different jobs of the calibration plots (sample A) and the accuracy sample (sample B).",
      "Find pure neighbourhoods where a field plot represents its satellite pixels.",
      "Read inclusion probabilities, design weights and the time from fire to field visit.",
    ],
    quiz: [
      { q: "What is sample A (100 CBI plots) for?",
        options: [
          { t: "Relating field CBI scores to RBR, so Bhutan-specific class breaks can replace the North American ones", ok: true },
          { t: "Estimating the accuracy of the final map" },
          { t: "Counting how many fires happened" },
        ],
        why: "Sample A calibrates. Plots go where they are informative and reachable, which is why they cannot also be used to judge accuracy." },
      { q: "Why are the 200 points of sample B drawn at random, each with a known inclusion probability?",
        options: [
          { t: "So they can all be reached from a road" },
          { t: "So map accuracy and an error-adjusted burned area can be estimated without bias", ok: true },
          { t: "So the field work takes less time" },
        ],
        why: "Only a probability sample lets every point be weighted by the area it stands for. That is what makes an unbiased accuracy and area estimate possible." },
      { q: "Why are calibration plots placed in homogeneous neighbourhoods?",
        options: [
          { t: "Because homogeneous places burn more" },
          { t: "Because they are closer to settlements" },
          { t: "So a small location error still lands on the same spectral-change class, and the plot truly represents its pixels", ok: true },
        ],
        why: "A 20–30 m pixel and a GPS position never match exactly. In a pure neighbourhood the mismatch does not change the class being calibrated." },
    ],
    recap: [
      "Sample A: 100 CBI calibration plots (80 primary and 20 reserve), 25 per class, for Bhutan-specific severity breaks.",
      "Sample B: an independent stratified random sample of 200 points, 50 per class, for accuracy and error-adjusted area.",
      "Both record walking time and months since fire: the older the fire, the less the field still shows.",
    ],
  },
  p4: {
    outcomes: [
      "Group FIRMS hot spots into fire events and match them to DoFPS records.",
      "Read a true-colour and a SWIR false-colour image of a fire while it burned.",
      "Describe what the two fire records agree on, and where each misses fires the other has.",
    ],
    quiz: [
      { q: "When do two FIRMS detections belong to the same fire event in this analysis?",
        options: [
          { t: "When they are on the same day" },
          { t: "When they are within 1.5 km and 2 days of each other", ok: true },
          { t: "When they are in the same gewog" },
        ],
        why: "The grouping rule is distance and time: detections within 1.5 km and 2 days of each other are chained into one event." },
      { q: "Why do active flames glow orange-red in the SWIR false-colour image?",
        options: [
          { t: "Very hot surfaces emit strongly at shortwave-infrared wavelengths, so burning pixels are bright in the SWIR bands", ok: true },
          { t: "Smoke reflects red light" },
          { t: "The images were coloured by hand" },
        ],
        why: "A flaming front is hot enough to emit its own shortwave-infrared light. Smoke, by contrast, shows in true colour and is nearly transparent in SWIR." },
      { q: "Why was the largest reported fire (2025_ID353, 405 ha) missing from the detection analysis of Practical 1?",
        options: [
          { t: "It was too small to see" },
          { t: "Its coordinate was wrong (the axes were swapped), so it fell outside its dzongkhag", ok: true },
          { t: "Every image of it was cloudy" },
        ],
        why: "A single coordinate error removed the biggest fire from the test. It was matched to its FIRMS event by gewog and date instead, which is why GPS perimeters matter." },
    ],
    recap: [
      "FIRMS recorded 130 thermal events in Paro and Thimphu in 2017–2026; only 13 matched a DoFPS record.",
      "42 of 56 DoFPS records had no thermal event: thermal products miss many small surface fires.",
      "8 fires were imaged while burning. 3 of them have no DoFPS record, so neither record is complete on its own.",
    ],
  },
};

// Glossary: id, term as shown, definition, and the words in the text that link to it (first use on each page).
export const glossary = [
  { id: "g-background-detection", term: "Background detection", def: "The share of placebo zones where the detection rule finds a patch. It approximates, but is not, a false-positive rate.", match: ["background-detection rate", "background detection"] },
  { id: "g-cbi", term: "CBI", def: "Composite Burn Index: a field score from 0 (unburned) to 3 (highest severity) for damage to soil, understorey and canopy in a plot.", match: ["Composite Burn Index", "CBI"] },
  { id: "g-composite", term: "Composite", def: "An image built from every clear observation in a time window, pixel by pixel.", match: ["composites", "composite"] },
  { id: "g-design-weight", term: "Design weight", def: "1 ÷ inclusion probability: the area (in pixels) that one sample point represents.", match: ["design weight", "design weights"] },
  { id: "g-dnbr-rbr", term: "dNBR, RBR", def: "Change in NBR before minus after fire; RBR scales it by the pre-fire NBR.", match: ["dNBR", "RBR"] },
  { id: "g-emmeans", term: "emmeans", def: "Estimated marginal means: model-adjusted averages, here one per year since fire.", match: ["emmeans"] },
  { id: "g-firms-frp", term: "FIRMS, FRP", def: "NASA's active-fire system (MODIS 1 km, VIIRS 375 m); fire radiative power, the heat a fire releases, in MW.", match: ["FIRMS", "FRP"] },
  { id: "g-hysteresis-growth", term: "Hysteresis growth", def: "Growing a detected patch into connected pixels that pass a weaker threshold.", match: ["hysteresis"] },
  { id: "g-inclusion-probability", term: "Inclusion probability", def: "The chance that a pixel is drawn into a probability sample.", match: ["inclusion probability", "inclusion probabilities"] },
  { id: "g-mcd64a1", term: "MCD64A1", def: "MODIS monthly burned-area product (500 m).", match: ["MCD64A1"] },
  { id: "g-mixed-effects-model", term: "Mixed-effects model", def: "A regression with fixed effects (here, year since fire) and random effects (here, each fire's own baseline).", match: ["mixed-effects model", "mixed model"] },
  { id: "g-nbr-ndvi", term: "NBR, NDVI", def: "Normalized Burn Ratio (NIR and SWIR), Normalized Difference Vegetation Index (NIR and red).", match: ["NBR", "NDVI"] },
  { id: "g-placebo-zone", term: "Placebo zone", def: "An area near a reported fire where no fire was reported, used to test the detection rule.", match: ["placebo zones", "placebo zone"] },
  { id: "g-spectral-change", term: "Spectral change", def: "The change in reflectance after fire, classed Low, Moderate or High. Not burn severity until field-calibrated.", match: ["spectral change"] },
  { id: "g-swir-nir", term: "SWIR, NIR", def: "Shortwave infrared (about 1.6 and 2.2 µm) and near infrared (about 0.85 µm).", match: ["SWIR", "NIR"] },
];

// Feedback: set url to the organisers' form (for example a Google Form) before the workshop. While it is empty the
// Finish page offers the same questions to fill in and copy, which also works offline.
export const feedback = {
  url: "",
  questions: [
    { id: "useful", q: "How useful was the workshop for your work?", scale: true },
    { id: "pace", q: "Was the pace right?", options: ["Too slow", "About right", "Too fast"] },
    { id: "best", q: "Which practical helped you most, and why?" },
    { id: "stuck", q: "Where did you get stuck?" },
    { id: "next", q: "What would you like to learn next (for example field CBI plots, fire lines, WUI)?" },
  ],
};
