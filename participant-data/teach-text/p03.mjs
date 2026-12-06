// Card text for Practical 03 (CBI field plan): A Concept, B Functions used, F What it means, G Check.
// Every number comes from v = scripts/block_looks/p03/values.json, read from outputs/03-cbi-plan, data/derived and
// config/settings.json by scripts/export_teach_values.R. Never type a result here.

export default {
  source: "scripts/04_cbi_field_plan.R",
  outputs: [
    ["data/derived/field_plan/", "Block 06", "Both samples as GeoPackage, CSV and GPX, and the two blank field forms"],
    ["outputs/03-cbi-plan/00_data_health.md", "Block 07", "Data-health note: plots per class, months from fire to field, design notes"],
    ["outputs/03-cbi-plan/figures/", "Blocks 08–09", "Figures 1 and 2 as PNG, PDF and JPG"],
    ["outputs/03-cbi-plan/process_data/", "Blocks 08–10", "The two plot lists, plots per fire and the data behind each figure"],
    ["outputs/03-cbi-plan/report.pdf", "Block 10", "The report"],
    ["data/derived/results_field_plan.json", "Block 10", "Every number quoted in the report"],
  ],
  blocks: {
    "01": {
      concept: "<p>This practical designs fieldwork; it does not analyse field data yet. It needs the shared helpers and one fixed <b>random seed</b>: the plots are drawn at random, and the seed makes every laptop draw exactly the same plots, so everyone gets the same GPS points.</p>",
      functions: [
        ["source()", "Runs another R file. Here it loads <code>R/burn_workshop.R</code> and the shared helpers."],
        ["burn_start()", "Checks the packages, the project folder and that Practical 01 has written its GeoPackage and maps."],
        ["library()", "Loads <b>patchwork</b>, which places figure panels side by side."],
        ["set.seed()", "Fixes the random-number generator, so the random samples of Blocks 04 and 05 are the same on every laptop."],
      ],
      meaning: (v) => `<p>Nothing is calculated yet. The look command prints the field-plan settings: <b>${v.cfg_per_class}</b> calibration plots per class plus ${v.cfg_reserve_pct}% reserves, slopes up to ${v.cfg_slope}°, at most ${v.cfg_walk_h} h walk from a road, plots at least ${v.cfg_spacing} m apart, and <b>${v.cfg_acc_per_class}</b> accuracy points per class.</p>`,
      check: "<p>The Console ends with <code>Ready. Official results: outputs/03-cbi-plan</code> and shows no error. If you see a note about objects from an earlier run, choose <b>Session → Restart R</b> and run Block 01 again.</p>",
    },
    "02": {
      concept: "<p>Only fires that Practical 01 <b>mapped</b> can be sampled, because each plot is placed in a mapped spectral-change class. Two layers decide whether a place can be reached: <b>slope</b>, computed from the 30 m DEM, and the modelled <b>walking time</b> to the nearest road. The block also empties the output folders, so that only plots from this run remain.</p>",
      functions: [
        ["st_read()", "Reads the incident points from the Practical 01 GeoPackage; only the mapped ones are kept."],
        ["rast()", "Opens the DEM and the walking-time raster."],
        ["terrain()", "Computes slope in degrees from the DEM."],
        ["sci_run()", "Starts the output folder <code>outputs/03-cbi-plan</code>."],
      ],
      meaning: (v) => `<p>The plan starts from the fires mapped in Practical 01. One calibration class needs <b>${v.cfg_per_class}</b> primary plots plus reserves, ${Math.ceil(v.cfg_per_class * (1 + v.cfg_reserve_pct / 100))} in all (<code>plots_per_class_with_reserve</code>). In the map, the white crosses are the mapped fires and the colours show how many hours they lie from a road. A few remote cells are thousands of hours from a road, so the map shows every time above 20 h as 20 h; this changes only the display, not <code>walk</code>.</p>`,
      check: "<p>No error. The look command prints the number of mapped fires and their years, then the walking-time map (capped at 20 h) with the fires as white crosses.</p>",
    },
    "03": {
      concept: "<p>Every pixel of every mapped fire is checked. For <b>calibration (A)</b> a pixel must sit in a near-<i>pure</i> neighbourhood: most of its 8 neighbours have the same class, so a GPS error of a few metres will not move the plot into another class. It must also be on a slope the team can work on and within walking time. For <b>accuracy (B)</b> there is no purity filter: every reachable mapped pixel, plus unburned land near the patches, belongs to the population, because the accuracy sample must represent the whole map.</p>",
      functions: [
        ["focal()", "Looks at each pixel with its 8 neighbours and counts how many share its class."],
        ["distance()", "Gives every pixel its distance to the nearest burned pixel, to find unburned land 100–500 m away."],
        ["resample()", "Puts slope and walking time on the same grid as the class map."],
        ["xyFromCell()", "Gives the map coordinates of each pixel."],
        ["extract()", "Reads the elevation of every candidate from the DEM."],
      ],
      meaning: (v) => `<p>A calibration pixel needs at least ${v.cfg_neigh} of its 9 cells (${v.cfg_neigh_low} for the low class) in its own class, a slope up to ${v.cfg_slope}° and a walk up to ${v.cfg_walk_h} h. Unburned candidates lie ${v.cfg_buffer_min}–${v.cfg_buffer_max} m from a patch. The look command counts the candidates (<code>CA</code>) and the accuracy population (<code>AP</code>) per class; the accuracy population ranges from <b>${v.stratum_min_px.toLocaleString("en")}</b> to <b>${v.stratum_max_px.toLocaleString("en")}</b> pixels per class.</p>`,
      check: "<p>No error. The look command prints two tables with four classes each, and the bar chart shows candidates in every class.</p>",
    },
    "04": {
      concept: "<p>The <b>calibration plots (A)</b> will be used to fit the relationship between RBR and field CBI. They are chosen class by class: plots from the <b>priority fire year</b> first, one fire after another so that no single fire dominates, and only if a plot is far enough from every plot already chosen. The first plots of each class are <i>primary</i>; the rest are <i>reserves</i> for plots the team cannot reach.</p>",
      functions: [
        ["sample()", "Shuffles the candidates at random (reproducible because of the seed)."],
        ["far()", "Defined in this block: checks that a candidate is at least the minimum spacing from every plot already chosen."],
        ["ave()", "Numbers the candidates within each fire, so that the selection takes turns between fires."],
      ],
      meaning: (v) => `<p><b>${v.n_A}</b> calibration plots were chosen: ${v.n_A_primary} primary and ${v.n_A_reserve} reserves, ${v.A_per_stratum} per class, on <b>${v.n_A_fires}</b> fires, all from the priority year ${v.A_years}. They will be visited ${v.A_months_min} to ${v.A_months_max} months after their fires. These plots are chosen for purity, not at random, so they are <b>not</b> used to measure accuracy.</p>`,
      check: (v) => `<p>No error. The look command prints ${v.n_A_primary / 4} primary and ${v.n_A_reserve / 4} reserve plots in each of the four classes, and ${v.n_A_fires} fires.</p>`,
    },
    "05": {
      concept: "<p>The <b>accuracy sample (B)</b> is a <i>stratified random sample</i>: the same number of points is drawn at random from each mapped class. A point in a small class therefore stands for fewer pixels than a point in a large class. Its <b>inclusion probability</b>, points drawn divided by pixels in the class, is recorded, so that accuracy and the error-adjusted area can later be weighted correctly (Olofsson et al. 2014).</p>",
      functions: [
        ["table()", "Counts the accuracy population in each class (<code>NH</code>)."],
        ["sample()", "Draws the points at random within each class."],
        ["vapply()", "Records for each point the distance to the nearest other point."],
      ],
      meaning: (v) => `<p><b>${v.n_B}</b> accuracy points were drawn, ${v.B_per_stratum} per class, over ${v.n_B_incidents} mapped fires. Because the classes differ in size, the inclusion probability ranges from <b>${v.incl_min_pct}%</b> in the largest class to <b>${v.incl_max_pct}%</b> in the smallest: a point in the largest class stands for many more pixels.</p>`,
      check: (v) => `<p>No error. The look command prints ${v.B_per_stratum} points in each class and one inclusion probability per class.</p>`,
    },
    "06": {
      concept: "<p>The plan becomes files the field team can use: a <b>GeoPackage</b> for GIS, <b>CSV</b> tables, a <b>GPX</b> file for the GPS and two <b>blank forms</b>. The calibration form has the CBI strata (substrate, under 1 m, 1–5 m, 5–20 m, over 20 m) and ecological notes; the accuracy form records only whether the point burned and its class.</p>",
      functions: [
        ["st_as_sf()", "Turns the tables of plots into map points."],
        ["st_transform()", "Converts the points to longitude and latitude (WGS 84) for the GPS."],
        ["st_write()", "Writes the GeoPackage layers and the GPX file."],
        ["write.csv()", "Writes the plot tables and the blank forms."],
      ],
      meaning: (v) => `<p>${v.field_files} files are now in <code>data/derived/field_plan/</code>. The GPX file holds all ${v.n_A + v.n_B} points (${v.n_A} calibration and ${v.n_B} accuracy) and goes on the GPS; the two blank forms go to the field team.</p>`,
      check: (v) => `<p>No error. The look command lists ${v.field_files} files, including <code>field_design_paro_thimphu.gpx</code> and the two <code>_form_blank.csv</code> files.</p>`,
    },
    "07": {
      concept: "<p>From here on every block saves results. Before any figure is drawn, the script writes the <b>data-health note</b> of both samples: how many plots, on how many fires, how many candidates each class had, and how long after each fire the field visit will be.</p>",
      functions: [
        ["data_health()", "Summarises both samples in the data-health note."],
        ["write_health()", "Writes <code>00_data_health.md</code> with the design notes."],
      ],
      meaning: (v) => `<p>The note records ${v.n_A} calibration plots (${v.n_A_primary} primary + ${v.n_A_reserve} reserve) on ${v.n_A_fires} fires and ${v.n_B} accuracy points over ${v.n_B_incidents} fires; ${v.short_strata ? `${v.short_strata} class is short` : "no class is short of primary plots"}.</p>`,
      check: "<p>Nothing is printed by the block; the look command prints the first lines of <code>00_data_health.md</code>.</p>",
    },
    "08": {
      concept: "<p>Figure 1 maps the two samples together: the calibration plots (A) as filled and open circles for primary and reserve, the accuracy points (B) as crosses, coloured by class. Keeping the two samples apart lets the RBR–CBI thresholds be fitted on (A) and tested without bias on (B).</p>",
      functions: [
        ["study_dzongkhags()", "Reads the dzongkhag boundaries for the map frame."],
        ["ggplot() + geom_sf()", "Draws the boundaries and the points (packages <b>ggplot2</b> and <b>sf</b>)."],
        ["save_fig()", "Saves the figure as PNG, PDF and JPG, its data as a workbook and its caption."],
      ],
      meaning: (v) => `<p>The calibration plots cluster on the ${v.n_A_fires} chosen fires, while the accuracy points spread over ${v.n_B_incidents} fires: the probability sample covers the whole map, not only the convenient fires.</p>`,
      check: "<p>Nothing is printed. <code>fig_01</code> appears in <code>figures/png/</code>, <code>pdf/</code> and <code>jpg/</code>, with its data workbook.</p>",
    },
    "09": {
      concept: "<p>The time since the fire matters: CBI is best measured in the season after the fire (9–12 months, Key &amp; Benson 2006). Figure 2 shows the months between each sampled fire and the start of the field season, for both samples.</p>",
      functions: [
        ["geom_histogram()", "Counts plots in 3-month bins."],
        ["facet_wrap()", "Draws one panel per sample."],
        ["save_fig()", "Saves the figure with its caption and data workbook."],
      ],
      meaning: (v) => `<p>Calibration plots fall ${v.A_months_min} to ${v.A_months_max} months after their fires, so not all match the ideal timing; the elapsed time of every plot is recorded and will enter the CBI model. Accuracy points lie ${v.B_months_min} to ${v.B_months_max} months after, since they cover older fires too.</p>`,
      check: (v) => `<p>Nothing is printed. <code>fig_02</code> appears; <code>figures/png/</code> now holds both figures (${v.figures}).</p>`,
    },
    "10": {
      concept: "<p>The last analysis step saves the plot lists as numbered workbooks, writes the results summary and builds the PDF report. It ends by printing two tables: calibration plots by class and role, and accuracy points by class.</p>",
      functions: [
        ["write_process()", "Saves a table as a numbered workbook in <code>process_data/</code>."],
        ["write_json_pretty()", "Writes <code>results_field_plan.json</code>."],
        ["build_report()", "Builds <code>report.pdf</code>."],
      ],
      meaning: (v) => `<p>The printed tables confirm the design: ${v.n_A_primary / 4} primary and ${v.n_A_reserve / 4} reserve calibration plots and ${v.B_per_stratum} accuracy points in every class. The practical has now written all ${v.files_total} files of <code>outputs/03-cbi-plan</code>.</p>`,
      check: "<p>The Console prints the calibration table (class by role) and the accuracy table (class). The look command shows <code>short_strata</code> empty.</p>",
    },
    "11": {
      concept: "<p>The last block proves that your run reproduced the official field plan. It reopens the result files written in this session, compares the key numbers with the reference values in <code>R/workshop_benchmarks.csv</code>, and checks that every official output file exists and was written now.</p>",
      functions: [
        ["burn_verify()", "Compares your results with the reference and checks every official file; prints PASS or FAIL for each check."],
      ],
      meaning: (v) => `<p>Every row says PASS: with the same seed your laptop drew the same ${v.n_A} calibration plots and ${v.n_B} accuracy points as the official plan.</p>`,
      check: (v) => `<p>The Console ends with <code>All 6 checks and ${v.files_total} official files PASS.</code> If a row says FAIL, restart R and run the practical again from Block 01.</p>`,
    },
  },
  figures: {
    "08": ["fig_01_field_design_map"],
    "09": ["fig_02_months_fire_to_field"],
  },
  downloads: {
    "06": [["data/derived/field_plan/field_design_paro_thimphu.gpx", "all plots for the GPS"],
      ["data/derived/field_plan/A_calibration_form_blank.csv", "blank CBI calibration form"],
      ["data/derived/field_plan/B_accuracy_form_blank.csv", "blank accuracy form"],
      ["data/derived/field_plan/field_design_paro_thimphu.gpkg", "both samples (GeoPackage)"]],
    "07": [["outputs/03-cbi-plan/00_data_health.md", "data-health note"]],
    "10": [["outputs/03-cbi-plan/report.pdf", "the report"],
      ["data/derived/results_field_plan.json", "every number quoted in the report"],
      ...["01_A_calibration_plots", "02_B_accuracy_sample", "03_A_plots_per_fire"].map((f) => [`outputs/03-cbi-plan/process_data/${f}.xlsx`, "process data"])],
  },
};
