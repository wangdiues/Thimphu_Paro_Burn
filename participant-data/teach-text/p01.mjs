// Card text for Practical 01 (Severity): A Concept, B Functions used, F What it means, G Check.
// Every number comes from v = scripts/block_looks/p01/values.json, read from outputs/01-severity by
// scripts/export_teach_values.R. Never type a result here.
const w = (v, name) => v.window_jaccard_pct[v.window_names.indexOf(name)];
const wd = (v, name) => v.window_detection_pct[v.window_names.indexOf(name)];

export default {
  blocks: {
    "01": {
      concept: "<p>Before any analysis, R needs three things: the packages that do the work, the project folder that every file path starts from, and the settings of the method. This block checks the packages and the folder, then runs the first lines of the official severity script. Those lines load the shared helpers, send terra's temporary files to the project drive and fix the random seed, so every laptop gets the same result.</p>",
      functions: [
        ["source()", "Runs another R file. Here it loads <code>R/burn_workshop.R</code>, then the shared helpers <code>tp_common.R</code> and <code>sci_figure.R</code>."],
        ["burn_start()", "Checks the packages and the project folder, and that the files from earlier practicals exist. Prints <code>Ready.</code> when all is well."],
        ["terraOptions()", "Tells the raster package <b>terra</b> where to write temporary files and how much memory it may use."],
        ["set.seed()", "Fixes R's random-number generator, so the random placebo zones are the same on every run."],
      ],
      meaning: "<p>Nothing is calculated yet. After this block the Environment pane holds <code>CFG</code> (all settings from <code>config/settings.json</code>) and the helper functions such as <code>tp()</code>, which builds a file path from the project folder.</p>",
      check: "<p>The Console ends with <code>Ready. Official results: outputs/01-severity</code> and shows no error. If you see a note about objects from an earlier run, choose <b>Session → Restart R</b> and run Block 01 again.</p>",
    },
    "02": {
      concept: "<p>The analysis starts from three kinds of input. The <b>DoFPS incident records</b> say where and when each fire was reported. The <b>image composites</b> are cloud-free satellite pictures before and after each fire, one set for Landsat (30 m) and one for Sentinel-2 (20 m). The <b>thermal records</b> (FIRMS hotspots and MODIS burned pixels) come from other satellites and are used later as independent evidence. One incident imaged by one sensor is called a <i>pair</i>.</p>",
      functions: [
        ["read.csv()", "Reads a table (CSV) into a data frame: one row per record, one column per variable."],
        ["rast()", "Opens a raster (a grid of pixels) such as the DEM or the forest-type map."],
        ["st_as_sf()", "Turns a table with longitude and latitude into map points that can be measured in metres after <code>st_transform()</code>."],
        ["sci_run()", "Starts the output folder <code>outputs/01-severity</code>, where every figure, table and the report will be saved."],
      ],
      meaning: (v) => `<p>DoFPS recorded <b>${v.incidents_total}</b> fires in Paro and Thimphu. <b>${v.incidents_imaged}</b> of them have image composites; <b>${v.no_imagery}</b> have none. Because many fires were seen by both satellites, there are <b>${v.pairs}</b> incident-sensor pairs: ${v.pairs_landsat} Landsat and ${v.pairs_sentinel} Sentinel-2. Every later step works through these ${v.pairs} pairs.</p>`,
      check: (v) => `<p>No error. <code>pairs</code> in the Environment pane has <b>${v.pairs}</b> rows; the look command counts ${v.pairs_landsat} Landsat and ${v.pairs_sentinel} Sentinel-2 pairs.</p>`,
    },
    "03": {
      concept: "<p>This block writes the recipe for one pair but does not cook yet: it only <b>defines functions</b>. For a pair, <code>prep()</code> reads the pre- and post-fire Normalized Burn Ratio (NBR), masks pixels that were not vegetated or lay in terrain shadow, and computes dNBR = NBR<sub>pre</sub> − NBR<sub>post</sub>. A ring 2–5 km from the fire gives the <b>offset</b>: the change that happened everywhere, for example from season or haze. Subtracting it leaves the change caused by the fire. RBR then scales the change by the pre-fire vegetation.</p>",
      functions: [
        ["function()", "Creates a new function. <code>prep</code>, <code>candidates</code>, <code>apply_rule</code> and <code>main_cfg</code> are all made here and used in Blocks 04–08."],
        ["terrain()", "Calculates slope and aspect from the DEM, needed for the terrain-shadow mask."],
        ["distance()", "Gives every pixel its distance from the reported fire point, to find the 2–5 km ring and the 500 m search zone."],
        ["quantile()", "Finds the value that a given share of ring pixels stays under, such as the 99.5th percentile of RBR."],
        ["patches()", "Joins neighbouring candidate pixels into connected patches (8 neighbours)."],
      ],
      meaning: (v) => `<p>The look command runs <code>prep()</code> on the training fire DOFPS_2025_ID317 (Sentinel-2). Its ring offset is <b>${v.example_offset}</b>: the whole landscape darkened a little in NBR, and that part is removed before the fire is judged. Within 500 m of the reported point, <b>${v.example_usable_pct}%</b> of pixels are usable (<code>usable_within_500m</code>); ${v.example_shadow_pct}% lie in terrain shadow. Over the whole image window the usable share is lower (<code>usable_whole_window</code>): the masked pixels, white in the maps, lie mostly away from the fire. In the four maps, the burned area stands out as dark in post-fire NBR and bright in dNBR and RBR.</p>`,
      check: "<p>The Console shows nothing for the block itself. In the Environment pane, under <b>Functions</b>, you see <code>prep</code>, <code>candidates</code>, <code>apply_rule</code> and <code>main_cfg</code>. The look command draws four maps of the training fire.</p>",
    },
    "04": {
      concept: "<p>A pixel counts as burned when its change is larger than the normal noise around the fire. Two settings decide this: the <b>ring percentile</b> q (how unusual the change must be) and the <b>minimum patch area</b>. To choose them fairly, the script also looks at <b>placebo zones</b>: circles at set distances from the reported point, in three distance bands, where no fire was reported. A good rule finds many reported fires but few changes in placebo zones. Only half of the placebo zones (the <i>selection</i> zones) are used here; the other half are kept back to test the rule in Block 08.</p>",
      functions: [
        ["expand.grid()", "Makes every combination of the tested percentiles and minimum areas: one row per candidate rule."],
        ["candidates()", "For one pair and one percentile, finds the pixels whose RBR is above the ring threshold and groups them into patches."],
        ["apply_rule()", "Keeps the patches that are large enough and touch the 500 m search zone, and checks every placebo zone the same way."],
        ["do.call(rbind, ...)", "Stacks the many small result tables into one table."],
      ],
      meaning: (v) => `<p>${v.rules_tested} rules were tested; <b>${v.rules_eligible}</b> stay under the ceiling for placebo detections. Among those, the rule that detects most fires is chosen: ring percentile <b>${v.rule_q_pct}%</b> and minimum patch area <b>${v.rule_min_ha} ha</b>. It detects <b>${v.detection_pct}%</b> of the ${v.pairs} pairs while finding change in only ${v.placebo_selection_pct}% of the selection placebo zones. Figure 3 (Block 12) draws this choice.</p>`,
      check: (v) => `<p>One Console line starts with <code>Rule (selection zones): q ${(v.rule_q_pct / 100).toFixed(3)}, min ${v.rule_min_ha.toFixed(2)} ha</code>. If your numbers differ, restart R and run the practical again from Block 01.</p>`,
    },
    "05": {
      concept: "<p>Now the chosen rule maps every pair. Detected patches are <b>grown</b> into neighbouring pixels that also changed, so a patch is not cut off at an arbitrary threshold. Each burned pixel gets a <b>spectral-change class</b> from its RBR: Low, Moderate or High. These are provisional classes of spectral change, not field-measured burn severity. The same loop records thermal evidence, the placebo zones and how detection changes when the search radius goes from 100 to 1,000 m.</p>",
      functions: [
        ["main_cfg()", "Prepares one pair with the season-matched windows, or the adjacent 90-day windows when no season-matched image exists."],
        ["apply_rule(..., grow = TRUE)", "Applies the chosen rule and grows the detected patches."],
        ["cut()", "Puts each RBR value into a class using the breaks 116 and 283 (Low / Moderate / High)."],
        ["as.polygons()", "Turns the patch pixels into polygons with their area, class areas and terrain."],
        ["writeRaster()", "Saves one class map per pair as a GeoTIFF in <code>data/derived/severity_rasters/</code>."],
      ],
      meaning: (v) => `<p><b>${v.detected_pairs}</b> of ${v.pairs} pairs have a detected patch: ${v.detect_landsat_pct}% of Landsat pairs and ${v.detect_sentinel_pct}% of Sentinel-2 pairs. The training fire DOFPS_2025_ID317 maps to <b>${v.example_mapped_ha} ha</b> with Sentinel-2. Detection depends on the search radius: ${v.radius_first_pct}% of pairs at 100 m and ${v.radius_last_pct}% at 1,000 m, so the position of the reported point matters.</p>`,
      check: (v) => `<p>The Console shows one line per pair (${v.pairs} lines) with its window, offset, number of patches and mapped area; the reported area is in brackets. The look command prints the same detection counts by sensor as above.</p>`,
    },
    "06": {
      concept: "<p>Satellite composites depend on which dates go into them. This block repeats the whole mapping with other <b>image windows</b> (30 and 60 days after the fire, the old v1.0 adjacent windows and an extended window one year later) and compares each map with the main map. The overlap is measured with the <b>Jaccard index</b>: shared burned pixels divided by all pixels burned in either map. 100% means the same map.</p>",
      functions: [
        ["prep()", "Prepares one pair with a given window configuration."],
        ["candidates() / apply_rule()", "The same rule as in Block 05, so only the windows change."],
        ["rm() and gc()", "Remove the large per-pixel tables that no later block needs and free the memory (a workshop addition)."],
      ],
      functionsFromLook: true,
      meaning: (v) => `<p>The 30- and 60-day season-matched windows share ${w(v, "season-matched, 30 d")}% and ${w(v, "season-matched, 60 d")}% of the main map's burned pixels; the old adjacent windows ${w(v, "v1.0 (adjacent 90 d)")}%. The extended window one year later keeps only <b>${w(v, "extended (+1 yr, same season)")}%</b> and detects ${wd(v, "extended (+1 yr, same season)")}% of pairs, because regrowth and later changes blur the fire signal. Window choice changes the mapped area, so the windows are reported with the results.</p>`,
      check: "<p>The Console prints <code>window sensitivity:</code> once for each of the five window configurations. The look command prints the table <code>WSUM</code> and a bar chart of the overlap.</p>",
    },
    "07": {
      concept: "<p>Many fires were mapped by both satellites. To count each fire once, the script picks <b>one map per fire</b>: season-matched windows first, then Sentinel-2 before Landsat, and a detected map before an empty one. The chosen maps are then combined on a common 20 m grid into an <b>atlas</b>: for each pixel the highest class, how many times it burned and the first and latest fire year. Where fires overlap, the area is counted once.</p>",
      functions: [
        ["split() and order()", "Group the pairs by fire and sort them by the preference rules, then keep the first."],
        ["st_intersection()", "Finds the area shared by the Landsat and Sentinel-2 patches of the same fire."],
        ["project()", "Moves each fire map onto the common 20 m atlas grid."],
        ["mosaic()", "Combines the fire maps; <code>max</code> keeps the highest class, <code>sum</code> counts repeat burns."],
        ["freq()", "Counts the atlas pixels in each class, to turn pixels into hectares."],
      ],
      meaning: (v) => `<p><b>${v.incidents_mapped}</b> of ${v.incidents_imaged} imaged fires are mapped. Together they cover <b>${v.unique_ha} ha</b> of unique burned area: ${v.low_ha} ha low, ${v.moderate_ha} ha moderate and ${v.high_ha} ha high spectral change; ${v.repeat_ha} ha burned more than once. ${v.dz_names[0]} has ${v.dz_unique_ha[0]} ha and ${v.dz_names[1]} ${v.dz_unique_ha[1]} ha. Where both satellites imaged a fire, they agree on detection for ${v.sensor_agreement_pct}% of the ${v.n_both} fires.</p>`,
      check: "<p>Nothing is printed. Four atlas GeoTIFFs appear in <code>data/derived/</code>, and the look command prints the map status of the fires and the atlas area by dzongkhag.</p>",
    },
    "08": {
      concept: "<p>Two questions. First, <b>how sure is the total area?</b> The total is recalculated under every reasonable choice: each eligible rule, search radius and image window. The spread is the provisional area range. Second, <b>does the rule work on data it has not seen?</b> The held-out placebo zones, not used in Block 04, give an honest background-detection rate with a 95% confidence interval. Fires with independent thermal evidence (FIRMS or MODIS) show how often a confirmed fire is detected.</p>",
      functions: [
        ["main_cfg() / apply_rule()", "Repeat the mapping with each eligible rule, to see how much the area depends on the rule."],
        ["aggregate()", "Sums the mapped area for each search radius."],
        ["wilson_ci()", "The Wilson 95% confidence interval of a proportion, such as a detection rate."],
      ],
      meaning: (v) => `<p>The total mapped area lies between <b>${v.range_min} and ${v.range_max} ha</b> across ${v.range_choices} analysis choices, so a single number would hide real uncertainty. In the ${v.heldout_zones} held-out placebo zones, change is found in <b>${v.placebo_heldout_pct}%</b> (95% CI ${v.heldout_low_pct}–${v.heldout_high_pct}%), close to the ${v.placebo_selection_pct}% of the selection zones, so the rule was not tuned to the zones that chose it. Fires with thermal evidence are detected in <b>${v.thermal_rate_pct}%</b> of ${v.thermal_pairs} pairs; fires without it in ${v.no_thermal_rate_pct}% of ${v.no_thermal_pairs}.</p>`,
      check: "<p>Nothing is printed. The look command prints <code>RANGE</code>, the held-out rates by distance band (<code>ZS</code>) and the thermal evaluation (<code>TV</code>).</p>",
    },
    "09": {
      concept: "<p>Many burned pixels fall in land that the DoFPS forest-type map calls <b>Non Forest</b>. Two other land-cover maps (Dynamic World and ESA WorldCover) show what that land really was before the fire. Then <b>mixed models</b> ask whether patches with more fuel or on steeper, north-facing slopes changed more. A mixed model treats patches of the same fire as related (a <i>random effect</i> for the fire), so one large fire cannot dominate.</p>",
      functions: [
        ["extract()", "Reads the land-cover value under each burned pixel."],
        ["prop.table()", "Turns counts into shares."],
        ["exactextractr::exact_extract()", "Averages each fuel layer inside each burned patch, weighting pixels by how much of them lies inside."],
        ["lmer()", "Fits a linear mixed model (package lme4) with fire as random effect."],
        ["moran.test()", "Tests whether model residuals of nearby patches are more alike than chance (spatial autocorrelation)."],
      ],
      meaning: (v) => `<p><b>${v.nonforest_pct}%</b> of the mapped burned pixels are labelled Non Forest. Before the fires, ${v.nf_grass_shrub_pct}% of those were grass or shrub, ${v.nf_trees_pct}% trees and ${v.nf_crops_built_pct}% crops, built-up or bare: the label hides mostly open wildland. Shrub cover has a standardised effect of ${v.shrub_coef} on patch RBR (95% CI ${v.shrub_low} to ${v.shrub_high}, adjusted p = ${v.shrub_p_bh}, ${v.fuel_patches} patches from ${v.fuel_fires} fires): the interval includes zero, so the data do not show a clear fuel effect.</p>`,
      check: "<p>Nothing is printed when the fuel layer is present. The look command prints the Non Forest share, the land-cover table and the fuel and terrain model tables.</p>",
    },
    "10": {
      concept: "<p>The results now leave R's memory and become files that others can open. The burned patches, incident points and placebo zones go into one <b>GeoPackage</b> (a single file that holds several map layers, opened directly in QGIS or ArcGIS). The per-pair tables go into CSV files. The <b>data-health note</b> records counts, assumptions and limitations next to the results.</p>",
      functions: [
        ["st_write()", "Writes a map layer into the GeoPackage; <code>append = TRUE</code> adds a further layer to the same file."],
        ["write.csv()", "Writes a table as CSV."],
        ["data_health() / write_health()", "Summarise each table and write <code>00_data_health.md</code>."],
      ],
      meaning: (v) => `<p>The GeoPackage holds <b>${v.patches_selected}</b> burned patches of the selected maps, every patch of both sensors, the ${v.incidents_total} incident points and all placebo zones. Practicals 02, 03 and 04 read this file, so it links the whole workshop.</p>`,
      check: "<p>Nothing is printed. <code>data/derived/burn_severity_paro_thimphu.gpkg</code> and <code>outputs/01-severity/00_data_health.md</code> exist; the look command lists the four layers.</p>",
    },
    "11": {
      concept: "<p>From here on every block saves results. Each figure answers one question and is saved three times (PNG for screens, PDF for print, JPG for slides), with its caption and an Excel workbook of the plotted data, so a reader can check every bar and point. The first two figures show <b>where</b>: all reported incidents with their map status, and the spectral-change maps of the six largest mapped fires.</p>",
      functions: [
        ["study_dzongkhags()", "Reads the dzongkhag boundaries of Paro and Thimphu for the map frame."],
        ["ggplot()", "Builds a figure layer by layer: data, mapping to axes, geometry and theme."],
        ["wrap_plots()", "Arranges the six small fire maps into one figure (package <b>patchwork</b>)."],
        ["save_fig()", "Saves the figure in three formats with its caption and data workbook."],
      ],
      meaning: (v) => `<p>Figure 1 places all <b>${v.incidents_total}</b> reported incidents and shows which ${v.incidents_mapped} were mapped. Figure 2 shows the class maps of the six largest, with the reported point marked by a cross.</p>`,
      check: "<p>Nothing is printed. The list of files written shows <code>fig_01</code> and <code>fig_02</code> in <code>png/</code>, <code>pdf/</code> and <code>jpg/</code>, and their data workbooks.</p>",
    },
    "12": {
      concept: "<p>These two figures show <b>how the rule was chosen and tested</b>. Figure 3 plots every tested rule: detection at the reported fires against detection in the selection placebo zones. Figure 4 shows the independent test: background detection in the held-out zones, by distance band, and detection with and without thermal evidence.</p>",
      functions: [
        ["ggplot()", "Draws each panel."],
        ["plot_annotation()", "Labels the two panels (a) and (b) (package <b>patchwork</b>)."],
        ["save_fig()", "Saves the figure in three formats with its caption and data workbook."],
      ],
      meaning: (v) => `<p>Of ${v.rules_tested} rules, ${v.rules_eligible} stay under the placebo ceiling (Figure 3). In the held-out zones, background detection is <b>${v.placebo_heldout_pct}%</b> (95% CI ${v.heldout_low_pct}–${v.heldout_high_pct}%), and fires with thermal evidence are detected in ${v.thermal_rate_pct}% of pairs against ${v.no_thermal_rate_pct}% without (Figure 4).</p>`,
      check: "<p>Nothing is printed. <code>fig_03</code> and <code>fig_04</code> appear in the figure folders.</p>",
    },
    "13": {
      concept: "<p>Which fires can the satellites see? Figure 5 shows detection by reported fire size and sensor; a <b>logistic regression</b> measures how the chance of detection rises with area. Figure 6 repeats the mapping with different search radii around the reported point, to show how much the result depends on where the point was recorded.</p>",
      functions: [
        ["wilson_ci()", "Confidence interval for a proportion (Wilson), used for each bar."],
        ["glm(..., binomial)", "Logistic regression: how the chance of detection changes with reported area and sensor."],
        ["ggplot()", "Draws each panel."],
        ["save_fig()", "Saves the figure in three formats with its caption and data workbook."],
      ],
      meaning: (v) => `<p>Detection rises from <b>${v.detection_lt1_pct}%</b> for fires reported under 1 ha to <b>${v.detection_ge10_pct}%</b> for fires of 10 ha or more (Figure 5): 20–30 m composites are dependable for the larger fires only. With the search radius, detection moves from ${v.radius_first_pct}% to ${v.radius_last_pct}% and the area from ${v.radius_first_ha} to ${v.radius_last_ha} ha (Figure 6).</p>`,
      check: "<p>Nothing is printed. <code>fig_05</code> and <code>fig_06</code> appear in the figure folders.</p>",
    },
    "14": {
      concept: "<p>Two comparisons show how much the mapped area depends on choices. Figure 7 compares the five image windows of Block 06 with the main map. Figure 8 compares mapped with reported area (a <b>Spearman</b> rank correlation) and Landsat with Sentinel-2 for the fires both imaged.</p>",
      functions: [
        ["cor.test(..., method = \"spearman\")", "Rank correlation between mapped and reported area."],
        ["ggplot()", "Draws each panel."],
        ["save_fig()", "Saves the figure in three formats with its caption and data workbook."],
      ],
      meaning: (v) => `<p>The extended window overlaps the main map with a Jaccard index of only ${w(v, "extended (+1 yr, same season)")}% (Figure 7). Where both sensors imaged a fire, they agree on detection for <b>${v.sensor_agreement_pct}%</b> of the ${v.n_both} fires, but their areas for the same fire can differ a lot (Figure 8).</p>`,
      check: "<p>Nothing is printed. <code>fig_07</code> and <code>fig_08</code> appear in the figure folders.</p>",
    },
    "15": {
      concept: "<p>The last three figures describe <b>what burned</b> and <b>why RBR</b>. Figure 9 shows what the Non-Forest label hides. Figure 10 compares RBR with RdNBR across pre-fire NBR: an index whose spread explodes on sparse vegetation would give unstable classes. Figure 11 shows the fuel models of Block 09.</p>",
      functions: [
        ["aggregate()", "Summarises the spread (median and IQR) of each index in each pre-fire NBR bin."],
        ["ggplot()", "Draws each figure."],
        ["save_fig()", "Saves the figure in three formats with its caption and data workbook."],
      ],
      meaning: (v) => `<p>${v.nonforest_pct}% of the burned pixels are labelled Non Forest, mostly grass and shrub (${v.nf_grass_shrub_pct}%) (Figure 9). Below pre-fire NBR 0.1 the spread of RdNBR is <b>${v.rdnbr_rbr_ratio} times</b> that of RBR, which is why RBR is used (Figure 10). None of the ${v.fuel_descriptors} fuel descriptors has a clear effect: every adjusted p-value is 0.38 or more (Figure 11).</p>`,
      check: (v) => `<p>Nothing is printed. <code>fig_09</code> to <code>fig_11</code> appear; <code>figures/png/</code> now holds all ${v.figures} figures.</p>`,
    },
    "16": {
      concept: "<p>The <b>process data</b> are every table behind the report, saved as numbered Excel workbooks: anyone can open them and check a number before quoting it. The numbers follow the order in which the tables are saved.</p>",
      functions: [
        ["write_process()", "Saves a table as a numbered Excel workbook in <code>process_data/</code>."],
      ],
      meaning: (v) => `<p>${v.process_workbooks - v.figures} numbered workbooks are saved, from <code>01_rule_selection_and_heldout</code> to <code>15_parameters</code>. Together with the ${v.figures} figure workbooks, <code>process_data/</code> now holds ${v.process_workbooks} workbooks.</p>`,
      check: "<p>Nothing is printed. The files written are the workbooks <code>01_</code> to <code>15_</code>.</p>",
    },
    "17": {
      concept: "<p>The last analysis step writes one results summary (<code>results_severity.json</code>) that holds every number quoted in the report, builds the PDF report and removes terra's temporary folder. The three tables printed at the end are the window sensitivity, the thermal evaluation and the placebo rates by band.</p>",
      functions: [
        ["write_json_pretty()", "Saves the list of key results as readable JSON."],
        ["build_report()", "Combines the figures, captions and data-health note into <code>report.pdf</code>."],
        ["unlink()", "Deletes a file or folder: here terra's temporary folder."],
      ],
      meaning: (v) => `<p>The practical has now written all <b>${v.files_total}</b> official files of <code>outputs/01-severity</code>. The headline: ${v.incidents_mapped} of ${v.incidents_imaged} imaged fires mapped, a provisional unique burned area of ${v.unique_ha} ha (range ${v.range_min}–${v.range_max} ha), with ${v.placebo_heldout_pct}% held-out background detection.</p>`,
      check: "<p>The Console ends with the three printed tables. <code>outputs/01-severity/report.pdf</code> opens and shows the figures.</p>",
    },
    "18": {
      concept: "<p>A result you can reproduce is a result you can trust. This block reopens the files written in this session and compares the key numbers with the reference results of the workshop. It also checks that every official output file exists, is not empty and was written during this session, not left over from an earlier run.</p>",
      functions: [
        ["burn_verify()", "Compares each key number with <code>R/workshop_benchmarks.csv</code> and checks every file listed in <code>R/workshop_outputs.txt</code>."],
      ],
      meaning: (v) => `<p>Every row says PASS: your laptop has reproduced the official results, including the training fire's ${v.example_mapped_ha} ha and the ${v.detection_pct}% detection rate, and all ${v.files_total} files of <code>outputs/01-severity</code>.</p>`,
      check: (v) => `<p>The last Console line reads <code>All 9 checks and ${v.files_total} official files PASS.</code> A FAIL row names the number or file to look at; restart R and run the practical again from Block 01.</p>`,
    },
  },
  figures: {
    "11": ["fig_01_incident_overview", "fig_02_change_maps_top6"],
    "12": ["fig_03_rule_selection", "fig_04_independent_evaluation"],
    "13": ["fig_05_detection_by_area_sensor", "fig_06_search_radius_sensitivity"],
    "14": ["fig_07_window_sensitivity", "fig_08_area_agreement"],
    "15": ["fig_09_nonforest_composition", "fig_10_rbr_vs_rdnbr", "fig_11_fuel_models"],
  },
  downloads: {
    "10": [["data/derived/burn_severity_paro_thimphu.gpkg", "burned patches, incident points and placebo zones (GeoPackage)"],
      ["outputs/01-severity/00_data_health.md", "data-health note"]],
    "16": ["01_rule_selection_and_heldout", "02_placebo_by_band_and_set", "03_thermal_evaluation", "04_composites_masks_by_incident",
      "05_incident_summary", "06_burned_patches_selected", "07_sensor_comparison", "08_sensor_specific_atlas_totals",
      "09_atlas_by_dzongkhag", "10_provisional_area_range", "11_window_sensitivity", "12_nonforest_composition",
      "13_fuel_mixed_models", "14_terrain_mixed_model", "15_parameters"].map((f) => [`outputs/01-severity/process_data/${f}.xlsx`, "process data"]),
    "17": [["outputs/01-severity/report.pdf", "the report"],
      ["data/derived/results_severity.json", "every number quoted in the report"]],
  },
};
