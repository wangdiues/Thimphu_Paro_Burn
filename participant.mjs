// Text of the participant guide. The code itself, the block headers (What / Why / What you should see) and the
// Console output come from the scripts and participant-data/, so the page cannot drift from the ZIP.
// Here: for every block, the concept behind it and a line-by-line explanation of its code.
export const release = {
  version: "1.2.0",
  tag: "workshop-v1.2.0",
  file: "forest_fire_thimphu_paro_v1.2.0.zip",
  sizeLabel: "about 1 GB",
  repo: "https://github.com/wangdiues/Thimphu_Paro_Burn",
};
release.latest = `${release.repo}/releases/latest`;
release.direct = `${release.repo}/releases/download/${release.tag}/${release.file}`;

// ---- Blocks that work the same way in every practical --------------------------------------------------------
const b01 = (extra) => ({
  concept: "R does its work through packages: add-on libraries that others have written and tested. A script can only run when every package it needs is installed. Checking first gives one clear message instead of a confusing error half-way through. " + (extra || ""),
  lines: [
    ["packages <- c(...)", "c() combines values into a vector. Here it is the list of package names this practical needs; <- stores the result under the name packages."],
    ["vapply(packages, requireNamespace, logical(1), quietly = TRUE)", "Tries to load each package quietly and returns TRUE or FALSE for each one. vapply applies a function to every element and checks that each answer is one logical value."],
    ["if (!all(ready)) { stop(...) }", "! means NOT. If not all packages are ready, stop() halts the script and prints the install.packages() command for exactly the missing ones."],
    ["message(\"Packages are ready.\")", "Prints a note in the Console. message() is for progress notes; print() is for results."],
  ],
});
const b02 = {
  concept: "A reproducible script never contains a path to a personal folder such as your Desktop or Documents. Instead it finds the project folder at run time and builds every other path from it. The project folder is recognised by its config/settings.json, which names the package. This works on any laptop and any drive.",
  lines: [
    ["is_project <- function(folder) { ... }", "Defines a small function that answers one question: is this folder the workshop project? It checks that config/settings.json exists and that its package field is thimphu_paro_burn_severity."],
    ["candidates <- c(getwd(), dirname(getwd()))", "getwd() is R's current working folder. When you open the .Rproj, RStudio sets it to the project folder. dirname() is the folder one level up, in case you are inside r_studio_run."],
    ["rstudioapi::getActiveProject()", "Asks RStudio which project is open. The :: means 'use this function from this package' without loading the whole package."],
    ["sys.frames() ... frame$ofile", "When the script is run with Source or Rscript, R knows the script's own file path. Two folders up from the script is the project."],
    ["found <- Filter(is_project, unique(candidates))", "Keeps only the candidate folders that pass is_project()."],
    ["project_folder <- normalizePath(found[[1]], winslash = \"/\")", "Takes the first match and writes it as a full path with forward slashes, which R uses on every system."],
  ],
};
const b03 = (script, minutes) => ({
  concept: `Reproducibility means anyone can repeat the analysis and get the same results. This block can repeat the complete analysis by running ${script}, the same script that made the reference results. It is switched off because it takes ${minutes}. The reference results are already in the project, so the later blocks work either way.`,
  lines: [
    ["rebuild <- FALSE", "A switch. FALSE skips the long analysis; change it to TRUE and run the block to repeat it."],
    ["Sys.getenv(\"FIRE_REBUILD\")", "Reads a Windows environment variable. The PowerShell runner sets it to 1 when you use -Rebuild, so the same script works both ways."],
    ["run_stage <- function(script) { ... }", "A helper that runs an analysis script safely: it moves into the project folder, runs the script in a fresh environment, measures the time and restores your settings afterwards."],
    ["on.exit({ ... }, add = TRUE)", "Whatever happens, even an error, R runs this clean-up when the function ends: it restores the folder, time zone and terra settings."],
    ["source(script, local = new.env(parent = globalenv()))", "Runs every line of the analysis script. new.env() gives it its own workspace, so its objects do not clutter yours."],
    [`if (rebuild) run_stage("${script}") else message(...)`, "Runs the analysis only when the switch is TRUE; otherwise prints that it was skipped."],
  ],
});
const b05 = {
  concept: "Defensive programming: check the inputs before using them. If a file is missing (for example because the ZIP was only partly extracted), the script stops with a list of exactly which files, instead of a cryptic read error.",
  lines: [
    ["missing_files <- required_files[!file.exists(required_files)]", "file.exists() gives TRUE or FALSE for each path. The square brackets keep only the paths where it is FALSE (! is NOT)."],
    ["if (length(missing_files) > 0) stop(...)", "length() counts them. If any are missing, stop with their names, one per line (\"\\n\" is a new line)."],
  ],
};
const b10 = (csv) => ({
  concept: "Results you cannot trace are not results. Saving your table and figure to files gives you a record of exactly what you produced, which you can open later in Excel or Word and cite by file name.",
  lines: [
    ["answer_folder <- file.path(project_folder, \"teaching_outputs\")", "Builds the path of your own output folder inside the project."],
    ["dir.create(answer_folder, showWarnings = FALSE)", "Creates the folder; showWarnings = FALSE stays silent if it already exists."],
    [`write.csv(results, answer_file, row.names = FALSE)`, `Writes the results table to ${csv} as a CSV file that opens in Excel. row.names = FALSE leaves out R's row numbers.`],
    ["grDevices::png(figure_file, width = 1500, height = 1000, res = 150)", "Opens a PNG image file 1500 × 1000 pixels at 150 dots per inch (10 × 6.7 inches). Plots now go to the file, not the screen."],
    ["tryCatch(draw_result(), finally = grDevices::dev.off())", "Draws the same figure as Block 09 into the file. finally makes sure dev.off() closes the file even if drawing fails."],
  ],
});

export const practicals = [
  {
    id: "p1", file: "practical-01-severity.R", folder: "01-severity",
    title: "Detect spectral change after a forest fire",
    time: "Step 1 about 75 min, Step 2 about 45 min (optional rebuild 15–30 min)",
    purpose: "Find out how often 20–30 m satellite composites detect the fires reported by DoFPS, and map where the land surface changed after each detected fire.",
    method: [
      "For each fire and each sensor (Landsat 30 m, Sentinel-2 20 m), compare a cloud-free composite from 90 days after the fire with one from the same season a year earlier.",
      "Compute dNBR and RBR for every pixel and remove the regional offset measured in an unburned ring 2–5 km from the reported point.",
      "Mask out pixels that were not vegetated before the fire or lay in deep terrain shadow.",
      "Call a pixel a candidate when its RBR exceeds the 99.5th percentile of the ring. Group candidates into patches and keep patches of at least 1 ha within 500 m of the reported point.",
      "Grow kept patches into connected pixels above a lower threshold, then label each pixel Low, Moderate or High spectral change.",
    ],
    files: [
      ["data/derived/incident_sensor_metrics.csv", "One row per fire and sensor (91 rows): image dates, ring statistics, thermal evidence, detection flag and mapped area by class."],
      ["data/derived/results_severity.json", "The detection rule, its background-detection rate in placebo zones and the coverage counts."],
      ["data/derived/severity_rasters/*_severity.tif", "Spectral-change class maps, one per detected fire and sensor."],
    ],
    figures: [["p01_fig_05_detection_by_area_sensor.png", "01-severity/05"]], reference09: ["p01_fig_02_change_maps_top6.png", "01-severity/02"],
    own: ["own_01_severity.png", "Your Block 09 map: spectral-change classes of the training fire."],
    questions: [
      "Sentinel-2 detects slightly more pairs than Landsat. Is that difference large compared with the number of pairs?",
      "Fires under 1 ha are rarely detected (outputs/01-severity, figure 5). Give two physical reasons why.",
      "Why is the background-detection rate in placebo zones not the same as a false-positive rate?",
    ],
    blocks: {
      "01": b01("Block 03 needs all of these; Blocks 04–10 only need jsonlite and terra."),
      "02": b02,
      "03": {
        concept: "Reproducibility means anyone can repeat the analysis and get the same results. The project ships with raw inputs only: the fire records, satellite composites and maps. This block runs scripts/02_severity_mapping.R, the same script that made the published results, so every number in the next blocks is made on your laptop. The first run takes about 15 minutes; after that the block skips it, because the results are already in data/derived.",
        lines: [
          ["rebuild <- !file.exists(file.path(project_folder, \"data/derived/results_severity.json\"))", "A switch that sets itself: TRUE when the results file does not exist yet (the first time), FALSE afterwards. ! means NOT. Set it to TRUE yourself to run the analysis again."],
          ["Sys.getenv(\"FIRE_REBUILD\")", "Reads a Windows environment variable. The PowerShell runner sets it to 1 when you use -Rebuild, so the same script works both ways."],
          ["run_stage <- function(script) { ... }", "A helper that runs an analysis script safely: it moves into the project folder, runs the script in a fresh environment, measures the time and restores your settings afterwards."],
          ["on.exit({ ... }, add = TRUE)", "Whatever happens, even an error, R runs this clean-up when the function ends: it restores the folder, time zone and terra settings."],
          ["source(script, local = new.env(parent = globalenv()))", "Runs every line of the analysis script. new.env() gives it its own workspace, so its objects do not clutter yours."],
          ["if (rebuild) run_stage(\"scripts/02_severity_mapping.R\") else message(...)", "Runs the analysis when the switch is TRUE; otherwise prints that it was skipped."],
        ],
        console: "Running scripts/02_severity_mapping.R ...\nOutputs: ./outputs/01-severity\nRule (selection zones): q 0.995, min 1.00 ha -> detection 42%, selection-zone rate 6.3%, held-out rate 7.0%\nDOFPS_2018_R00008_landsat    season-matched offset +0.021  patches  0  mapped   0.00 ha (reported 1.2)\nDOFPS_2019_R00008_landsat    season-matched offset -0.022  patches  0  mapped   0.00 ha (reported 2.3)\nDOFPS_2019_R00008_sentinel   season-matched offset +0.044  patches  0  mapped   0.00 ha (reported 2.3)\nDOFPS_2019_R00015_landsat    season-matched offset -0.016  patches  1  mapped 307.53 ha (reported 323.2)\n…  one line for each fire and sensor, 91 in all  …\nDOFPS_2025_ID317_landsat     season-matched offset +0.029  patches  1  mapped 144.36 ha (reported 240.62)\nDOFPS_2025_ID317_sentinel    season-matched offset +0.052  patches  1  mapped 153.24 ha (reported 240.62)\n…\nwindow sensitivity: v1.0 (adjacent 90 d)\nwindow sensitivity: season-matched, 30 d\nwindow sensitivity: season-matched, 60 d\nwindow sensitivity: season-matched, 90 d (main)\n…  tables of the placebo and thermal evaluation  …\nFinished scripts/02_severity_mapping.R in 16.8 min",
        out: "The analysis first prints the detection rule it selected (99.5th percentile, 1 ha, 7.0% held-out background detection), then one line per fire and sensor with its mapped area next to the area DoFPS reported; the training fire DOFPS_2025_ID317 maps 153.24 ha with Sentinel-2. It ends with the window-sensitivity runs and \"Finished … in\" 13–17 minutes, depending on the laptop. data/derived and outputs/01-severity now hold your results. Run the block again and it prints \"Analysis skipped\" instead. The output above is shortened (…).",
      },
      "04": {
        concept: "Every input is named once, at the top, as a full path built from the project folder. If a file moves, you change one line. The training fire is not typed into the script: it is read from config/training_examples.json, so every participant works on the same real fire.",
        lines: [
          ["file.path(project_folder, \"data/derived/incident_sensor_metrics.csv\")", "file.path() joins folder and file names with the correct separator. The result is a complete path such as D:/forest_fire_thimphu_paro/data/derived/…"],
          ["example_settings <- jsonlite::read_json(example_file)", "Reads the small JSON settings file into an R list (a container of named values)."],
          ["paste0(example_settings$mapping_event, \"_\", example_settings$mapping_sensor, \"_severity.tif\")", "paste0() glues text together without spaces. $ takes one named value from the list. The result is the map's file name, e.g. DOFPS_2025_ID317_sentinel_severity.tif."],
          ["required_files <- c(pairs_file, summary_file, example_file, map_file)", "Collects the four paths so Block 05 can check them in one go."],
        ],
      },
      "05": b05,
      "06": {
        concept: "Three common formats in spatial analysis. A CSV is a plain table (rows and columns). A JSON file holds structured settings and summary numbers. A GeoTIFF is a raster: a grid of pixels with a map projection, here Bhutan National Grid (EPSG:5266) at 20 m, where each pixel holds a spectral-change class.",
        lines: [
          ["pairs <- read.csv(pairs_file)", "Reads the table into a data frame: R's table object, one row per fire and sensor, one column per variable."],
          ["jsonlite::read_json(summary_file, simplifyVector = TRUE)", "Reads the JSON summary. simplifyVector = TRUE turns lists of numbers into ordinary R vectors and tables."],
          ["change_map <- terra::rast(map_file)", "Opens the GeoTIFF as a SpatRaster, terra's raster object. It knows its extent, pixel size, projection and class labels."],
        ],
      },
      "07": {
        concept: "Before calculating, look. A cross-table shows how the data are distributed: here, how many fire–sensor pairs each sensor has, and how many were detected. The detection rule and its background-detection rates come from the placebo-zone test explained in the Concepts.",
        lines: [
          ["with(pairs, table(sensor, detected, useNA = \"ifany\"))", "with() lets you name columns of pairs directly. table() counts every combination of sensor and detected; useNA = \"ifany\" also shows missing values if there are any."],
          ["review[c(\"rule_q\", \"rule_min_ha\", \"placebo_selection\", \"placebo_heldout\")]", "Picks four named values from the summary: the percentile threshold (0.995), the minimum patch area (1 ha), and the background-detection rates in the selection and held-out placebo zones."],
        ],
      },
      "08": {
        concept: "The detection rate is the share of fire–sensor pairs in which the rule found a burned patch. Because detected is TRUE/FALSE, and R counts TRUE as 1 and FALSE as 0, the mean of detected is exactly that share.",
        lines: [
          ["aggregate(detected ~ sensor, data = pairs, FUN = mean)", "Splits the table by sensor and takes the mean of detected in each group. The formula detected ~ sensor reads 'detected, grouped by sensor'."],
          ["results$detection_pct <- round(100 * results$detected, 1)", "Adds a new column with the share as a percentage, rounded to one decimal."],
          ["print(review[c(\"pairs\", \"incidents_imaged\", \"incidents_mapped\")])", "Prints the coverage counts: fire–sensor pairs analysed, incidents with imagery and incidents with a mapped patch."],
        ],
      },
      "09": {
        concept: "A map turns the numbers into a place. Each pixel shows one of four classes: no detected change, or low, moderate or high spectral change (RBR breaks 116 and 283). The classes describe change in reflectance, not yet field-measured burn severity.",
        lines: [
          ["draw_result <- function() { terra::plot(change_map, ...) }", "Wraps the plot in a function so the same figure can be drawn on screen now and saved to a file in Block 10."],
          ["plg = list(cex = 0.8)", "Plot-legend settings: cex = 0.8 makes the legend text 80% of normal size."],
          ["if (interactive()) draw_result()", "interactive() is TRUE in RStudio and FALSE under Rscript, so the plot is drawn only when someone is watching."],
        ],
      },
      "10": b10("teaching_outputs/01-severity.csv"),
    },
  },
  {
    id: "p2", file: "practical-02-recovery.R", folder: "02-recovery",
    title: "Read the spectral signal in the years after fire",
    time: "Step 1 about 45 min, Step 2 about 30 min",
    purpose: "Follow each mapped fire patch through the annual Landsat composites and measure how long it stays spectrally different from the unburned ring around it.",
    method: [
      "For each mapped fire, take the mean NBR of the burned patch and of its unburned ring in every year from two years before to six years after the fire.",
      "Express the patch relative to the ring and to the year before the fire, so regional differences in rainfall or season cancel out.",
      "Fit a mixed-effects model with year-since-fire as a fixed effect and the fire as a random effect, so each fire counts once however many years it has.",
      "Report the model's adjusted mean for each year with a 95% confidence interval (emmeans).",
    ],
    files: [
      ["outputs/02-recovery/process_data/02_incident_year_trajectory.xlsx", "One row per fire and year: patch NBR, ring NBR, their difference and the relative value used in the model."],
      ["data/derived/results_recovery.json", "Model estimates by year, confidence intervals, follow-up counts and tests."],
    ],
    figures: [["p02_fig_02_trajectory_by_class.png", "02-recovery/02"]], reference09: ["p02_fig_01_spectral_trajectory.png", "02-recovery/01"],
    own: ["own_02_recovery.png", "Your Block 09 plot: adjusted relative NBR by years since fire, with 95% confidence intervals."],
    questions: [
      "In which year is the difference between burned patch and ring largest, and is it still clearly below zero in year 4?",
      "Only 6 fires have four years of follow-up. How should that change the way you write about year 4?",
      "Name two things a returning NBR cannot tell you about the forest.",
    ],
    blocks: {
      "01": b01("Block 03 needs all of these; Blocks 04–10 only need jsonlite and openxlsx."),
      "02": b02,
      "03": b03("scripts/03_post_fire_recovery.R", "under a minute but needs the maps from practical 1"),
      "04": {
        concept: "This practical reads two results of the trajectory analysis: the year-by-year table behind the figures (an Excel file in process_data) and the model summary (JSON).",
        lines: [
          ["file.path(project_folder, \"outputs/02-recovery/process_data/02_incident_year_trajectory.xlsx\")", "The process_data folder holds the exact table behind each figure, so every number in a figure can be checked."],
          ["model_file <- file.path(project_folder, \"data/derived/results_recovery.json\")", "The fitted model's estimates, confidence intervals and counts."],
        ],
      },
      "05": b05,
      "06": {
        concept: "The table is in long format: one row per fire and per year, rather than one column per year. Long format is what statistical models and plotting functions expect.",
        lines: [
          ["trajectory <- openxlsx::read.xlsx(table_file)", "Reads the first sheet of the Excel file into a data frame. openxlsx needs no Excel installation."],
          ["review <- jsonlite::read_json(model_file, simplifyVector = TRUE)", "Reads the model summary; tables inside it become data frames."],
        ],
      },
      "07": {
        concept: "t is the year relative to the fire: t = −1 is the last year before the fire (the reference, set to zero), t = 0 the first post-fire composite. The further from the fire, the fewer fires have data, because recent fires have not yet been followed for long.",
        lines: [
          ["print(table(trajectory$t))", "Counts how many rows (fires) there are for each value of t."],
          ["print(review$followup, row.names = FALSE)", "Prints the follow-up table from the model summary: number of incidents per year since fire."],
        ],
      },
      "08": {
        concept: "A mixed-effects model estimates one average trajectory while allowing each fire its own starting level (a random intercept). Its estimated marginal means (emmeans) are the model-adjusted mean for each year, each with a 95% confidence interval: the range that would contain the true mean in 95% of repeated samples.",
        lines: [
          ["results <- review$emm[, c(\"t\", \"emmean\", \"lower.CL\", \"upper.CL\")]", "From the emm table, keeps four columns: the year, the estimated mean and the lower and upper confidence limits. [rows, columns] with an empty rows part keeps all rows."],
          ["results <- results[order(results$t), ]", "order() gives the row order that sorts t from smallest to largest."],
          ["results[, -1] <- round(results[, -1], 3)", "Rounds every column except the first (t) to three decimals, so tiny values print as 0 instead of 4.2e-17."],
          ["cat(\"Incidents in the model:\", review$n_incidents, \"\\n\")", "cat() prints text and numbers side by side; \"\\n\" ends the line."],
        ],
      },
      "09": {
        concept: "A trajectory plot shows the mean for each year with its uncertainty. The dashed line at zero is 'no difference from the year before the fire'. A confidence interval that stays below zero means the patch is still darker than its ring in the infrared.",
        lines: [
          ["plot(results$t, results$emmean, type = \"b\", ...)", "Draws points joined by lines (type = \"b\" for both). xlab and ylab set the axis labels; ylim makes room for the whole interval."],
          ["segments(results$t, results$lower.CL, results$t, results$upper.CL)", "Draws a vertical line from the lower to the upper confidence limit at each year."],
          ["abline(h = 0, lty = 2)", "A horizontal line at zero; lty = 2 makes it dashed."],
        ],
      },
      "10": b10("teaching_outputs/02-recovery.csv"),
    },
  },
  {
    id: "p3", file: "practical-03-cbi-plan.R", folder: "03-cbi-plan",
    title: "Design field checks for the map",
    time: "Step 1 about 30 min, Step 2 about 30 min",
    purpose: "Understand the two field samples needed before the spectral-change classes can be called burn severity, and before the mapped area can be reported with a known error.",
    method: [
      "Sample A (calibration): 100 Composite Burn Index (CBI) plots, 25 in each class (20 primary, 5 reserve), placed in homogeneous neighbourhoods that can be reached on foot. CBI scores will be related to RBR to set Bhutan-specific class breaks.",
      "Sample B (accuracy): an independent stratified random sample of 200 points, 50 per class. Each point has a known inclusion probability, so the map's accuracy and an error-adjusted burned area can be estimated without bias.",
      "Both samples record walking time from the nearest road and months from fire to field visit.",
    ],
    files: [
      ["data/derived/field_plan/A_calibration_plots.csv", "Sample A: plot id, class stratum, role, coordinates, elevation, slope, walking time and months since fire."],
      ["data/derived/field_plan/B_accuracy_sample.csv", "Sample B: point id, stratum, coordinates, inclusion probability and stratum area."],
      ["data/derived/results_field_plan.json", "Sample sizes of both designs."],
    ],
    figures: [["p03_fig_02_months_fire_to_field.png", "03-cbi-plan/02"]], reference09: ["p03_fig_01_field_design_map.png", "03-cbi-plan/01"],
    own: ["own_03_cbi_plan.png", "Your Block 09 chart: planned points in the two samples."],
    questions: [
      "Why must the accuracy sample be independent of the calibration plots?",
      "One accuracy point in the No-change stratum stands for about 1,975 pixels; one in the Low stratum for about 55. Why?",
      "Which plots are at risk because much time will have passed since the fire (outputs/03-cbi-plan, figure 2)?",
    ],
    blocks: {
      "01": b01("Block 03 needs all of these; Blocks 04–10 only need jsonlite."),
      "02": b02,
      "03": b03("scripts/04_cbi_field_plan.R", "under a minute but needs the maps from practical 1"),
      "04": {
        concept: "The field design has two independent parts, kept in two files: sample A for calibrating the classes against field CBI, and sample B for measuring the map's accuracy. A third file holds their sizes.",
        lines: [
          ["calibration_file <- file.path(project_folder, \"data/derived/field_plan/A_calibration_plots.csv\")", "Sample A, the calibration plots."],
          ["accuracy_file <- file.path(project_folder, \"data/derived/field_plan/B_accuracy_sample.csv\")", "Sample B, the probability sample."],
          ["summary_file <- file.path(project_folder, \"data/derived/results_field_plan.json\")", "The planned sample sizes."],
        ],
      },
      "05": b05,
      "06": {
        concept: "Each row of sample A is a planned plot and each row of sample B a planned point, with coordinates that can be loaded into a GPS or QGIS.",
        lines: [
          ["calibration <- read.csv(calibration_file)", "100 rows: one per calibration plot."],
          ["accuracy <- read.csv(accuracy_file)", "200 rows: one per accuracy point."],
          ["review <- jsonlite::read_json(summary_file, simplifyVector = TRUE)", "The sample-size summary."],
        ],
      },
      "07": {
        concept: "A stratified design divides the map into strata (here the four spectral-change classes) and samples each one separately, so even a rare class gets enough plots. Primary plots are visited first; reserve plots replace any primary plot that cannot be reached.",
        lines: [
          ["with(calibration, table(stratum, role))", "Counts sample A plots by class and by role (primary or reserve)."],
          ["table(accuracy$stratum)", "Counts sample B points by class."],
        ],
      },
      "08": {
        concept: "In a probability sample every pixel has a known chance of being drawn: its inclusion probability. Its inverse, the design weight, is the number of pixels a point stands for. A large class with 50 points has large weights; a small class with 50 points has small ones. The weights are what make an unbiased, error-adjusted area estimate possible later.",
        lines: [
          ["unique(accuracy[, c(\"stratum\", \"inclusion_probability\", \"stratum_area_ha\")])", "Keeps three columns and removes duplicate rows, leaving one row per stratum."],
          ["results$design_weight <- 1 / results$inclusion_probability", "Adds the design weight: 1 divided by the inclusion probability."],
          ["print(review[c(\"n_A\", \"n_A_primary\", \"n_A_reserve\", \"n_B\")])", "Prints the planned sizes: all of sample A, its primary and reserve plots, and sample B."],
        ],
      },
      "09": {
        concept: "A simple bar chart checks at a glance that the field budget is split as designed between the two samples.",
        lines: [
          ["barplot(c(Calibration = nrow(calibration), Accuracy = nrow(accuracy)), ...)", "nrow() counts rows. The named vector gives two bars labelled Calibration and Accuracy; col sets their colours."],
        ],
      },
      "10": b10("teaching_outputs/03-cbi-plan.csv"),
    },
  },
  {
    id: "p4", file: "practical-04-active-fire.R", folder: "04-active-fire",
    title: "See the largest fires while they burned",
    time: "Step 1 about 30 min, Step 2 about 30 min (optional rebuild 5–10 min)",
    purpose: "Compare two independent fire records, the satellites' thermal detections and the DoFPS reports, and look at the few fires that a satellite photographed while they were burning.",
    method: [
      "Group FIRMS MODIS and VIIRS active-fire detections (2017–2026) into fire events: detections within 1.5 km and 2 days of each other belong to one event.",
      "Match each event to a DoFPS record within 3 km and within the reported fire dates. Events without a match are FIRMS only; records without an event are DoFPS only.",
      "For the largest events, search every Sentinel-2 and Landsat 8/9 overpass during the fire and keep only images where an interpreter sees smoke or flames.",
      "Show each image in true colour (smoke) and in SWIR false colour, where active flames glow orange-red.",
    ],
    files: [
      ["data/derived/afire/fire_events.csv", "All 172 events: 130 FIRMS events (13 matched to DoFPS) and 42 DoFPS-only records, with dates, detections and fire radiative power."],
      ["outputs/04-active-fire/afire_largest_catalogue.csv", "The 9 images of 8 fires seen burning, with evidence class, observation, product ID and download link."],
      ["data/derived/results_active_fire.json", "Counts for the active-fire analysis."],
    ],
    figures: [["p04_fig_02_location_map.jpg", "04-active-fire/02"]], reference09: ["p04_fig_01_best_image_per_fire.jpg", "04-active-fire/01"],
    own: ["own_04_active_fire.png", "Your Block 09 chart: total FIRMS fire radiative power of each fire seen burning."],
    questions: [
      "Of 130 thermal events, how many have a DoFPS record? What could explain the gap in both directions?",
      "Why are metal roofs in Thimphu a problem for detecting flames in SWIR?",
      "What does one image of a burning fire prove, and what can it not prove about the fire's size or severity?",
    ],
    blocks: {
      "01": b01("Block 03 needs all of these; Blocks 04–10 only need jsonlite."),
      "02": b02,
      "03": b03("scripts/15_top6_active_fire.R (which also runs 16)", "5–10 minutes"),
      "04": {
        concept: "Three results of the active-fire analysis: the catalogue of images of fires while burning, the full list of fire events from both records, and the summary counts.",
        lines: [
          ["catalogue_file <- file.path(project_folder, \"outputs/04-active-fire/afire_largest_catalogue.csv\")", "One row per image that shows a fire burning."],
          ["events_file <- file.path(project_folder, \"data/derived/afire/fire_events.csv\")", "Every FIRMS event and every DoFPS-only record, 2017–2026."],
          ["summary_file <- file.path(project_folder, \"data/derived/results_active_fire.json\")", "The counts behind the inventory-completeness result."],
        ],
      },
      "05": b05,
      "06": {
        concept: "The events table joins two independent records of the same fires. Its event_source column says whether an event was seen by FIRMS only, by both, or reported by DoFPS only.",
        lines: [
          ["catalogue <- read.csv(catalogue_file)", "9 rows: one per image."],
          ["events <- read.csv(events_file)", "172 rows: one per fire event or DoFPS-only record."],
          ["review <- jsonlite::read_json(summary_file, simplifyVector = TRUE)", "The counts."],
        ],
      },
      "07": {
        concept: "Inventory completeness asks how much of the real fire activity each record captures. Neither record is the truth: FIRMS misses small and short fires and those under cloud; field reports miss fires nobody attended. Comparing them shows the gaps in both.",
        lines: [
          ["table(events$event_source)", "Counts events by source: DoFPS only, FIRMS + DoFPS (matched) and FIRMS only."],
          ["review[c(\"firms_detections\", \"firms_events\", \"events_matched\", \"dofps_only\")]", "The FIRMS detections, the events they form, the matched events and the DoFPS-only records."],
          ["table(catalogue$evidence_class)", "Counts images by what the interpreter saw: smoke, active burning in SWIR, or both."],
        ],
      },
      "08": {
        concept: "Each image of a burning fire is direct visual evidence, but only for that moment. Fire radiative power (FRP) measures the heat released, in megawatts; summed over all detections of an event it helps rank fires by intensity.",
        lines: [
          ["results <- catalogue[, c(\"label\", \"dzongkhag\", ...)]", "Keeps the columns that describe each image: fire label, place, satellite, time (Bhutan time), days after the fire started, evidence class and total FRP."],
          ["cat(\"Fires kept:\", review$fires_kept, ...)", "Prints how many fires were kept, how many images are shown and how many candidate fires were skipped because no image showed smoke or flames."],
          ["length(review$fires_skipped)", "length() counts the skipped fires listed in the summary."],
        ],
      },
      "09": {
        concept: "A ranked bar chart compares the fires seen burning by their total FRP. One fire can have two images, so each fire is drawn once.",
        lines: [
          ["fires <- results[!duplicated(results$label), ]", "duplicated() marks repeats of a fire label; ! keeps only the first image of each fire."],
          ["fires[order(fires$firms_frp_sum_mw, decreasing = TRUE), ]", "Sorts the fires from the largest total FRP to the smallest."],
          ["old_par <- par(mar = c(8, 5, 3, 1)); on.exit(par(old_par))", "Widens the bottom margin for the long labels, and restores the old margins afterwards."],
          ["barplot(..., names.arg = fires$label, las = 2, ...)", "One bar per fire; las = 2 turns the labels vertical so they fit."],
        ],
      },
      "10": b10("teaching_outputs/04-active-fire.csv"),
    },
  },
];

// ---- Group work: one group per result folder; the manuscript is the base they refine ------------------------
export const manuscript = {
  pdf: "docs/manuscript/manuscript.pdf",
  docx: "docs/manuscript/manuscript.docx",
};
export const groups = [
  { n: 1, folder: "01-severity", practical: "p1", theme: "Satellite detection and spectral-change mapping",
    methods: "Fire inventory and imagery; Spectral indices and masks; Detection rule selection and background assessment; Sensitivity analyses and area",
    results: "Detection and background assessment; Sensitivity to radius, windows and sensor; Provisional mapped area and spectral-change classes (Figures 1–9, Tables 1–2)" },
  { n: 2, folder: "02-recovery", practical: "p2", theme: "Post-fire spectral trajectories",
    methods: "Post-fire spectral trajectories; Statistical units",
    results: "Post-fire spectral trajectories (Figures 10–11)" },
  { n: 3, folder: "03-cbi-plan", practical: "p3", theme: "Field calibration and accuracy design",
    methods: "No subsection yet: the field design appears only in the Discussion. Draft a new Methods subsection 'Field calibration and accuracy design'.",
    results: "No subsection yet: draft a short Results subsection on the planned samples, their strata, design weights and timing." },
  { n: 4, folder: "04-active-fire", practical: "p4", theme: "Active fire and completeness of the fire record",
    methods: "Thermal events and images of active burning",
    results: "Inventory completeness and images of active burning (Figures 12–14, Table 3)" },
];
