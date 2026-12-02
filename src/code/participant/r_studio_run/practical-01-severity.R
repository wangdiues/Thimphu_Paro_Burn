# Practical 01 | Detect spectral change after a forest fire | results in outputs/01-severity
# Open forest_fire_thimphu_paro.Rproj first. Then run this script one block at a time:
# put the cursor in a block and press Ctrl+Enter line by line, or select the block and press Ctrl+Enter.
# Read the "What you should see" line of each block and check your Console before moving on.

# Block 01: Check the packages ----
# What this does: checks that R can load every package this practical uses.
# Why: a missing package stops the script half-way; it is better to find out now.
# What you should see: "Packages are ready." If not, run r_studio_run/00_install_packages.R once.
packages <- c("jsonlite", "terra", "sf", "ggplot2", "openxlsx", "patchwork", "ggspatial", "ggrepel",
  "scales", "lme4", "spdep", "exactextractr", "ragg", "png", "systemfonts")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Install the missing packages first: install.packages(c(\"",
    paste(packages[!ready], collapse = "\", \""), "\"))", call. = FALSE)
}
message("Packages are ready.")

# Block 02: Find the project folder ----
# What this does: finds the extracted project folder (the folder that holds forest_fire_thimphu_paro.Rproj).
# Why: every file path below starts from this folder, so the script works on any laptop and any drive.
# What you should see: "Project folder: D:/forest_fire_thimphu_paro" (or wherever you extracted the ZIP).
is_project <- function(folder) {
  settings <- file.path(folder, "config", "settings.json")
  length(folder) == 1L && !is.na(folder) && nzchar(folder) && file.exists(settings) &&
    identical(jsonlite::read_json(settings)$package, "thimphu_paro_burn_severity")
}
candidates <- c(getwd(), dirname(getwd()))
if (requireNamespace("rstudioapi", quietly = TRUE) && rstudioapi::isAvailable()) {
  candidates <- c(rstudioapi::getActiveProject(), candidates)
}
script_path <- c(unlist(lapply(sys.frames(), function(frame) frame$ofile)),
  sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)))
if (length(script_path)) {
  candidates <- c(dirname(dirname(normalizePath(script_path[1], mustWork = FALSE))), candidates)
}
found <- Filter(is_project, unique(candidates))
if (!length(found)) {
  stop("Project folder not found. In RStudio choose File > Open Project, open ",
    "forest_fire_thimphu_paro.Rproj, then run this block again.", call. = FALSE)
}
project_folder <- normalizePath(found[[1]], winslash = "/")
message("Project folder: ", project_folder)

# Block 03: Run the full detection analysis ----
# What this does: runs scripts/02_severity_mapping.R on the raw inputs, which writes data/derived and outputs/01-severity.
# Why: the project ships with raw inputs only; every result you read in the next blocks is made here, on your laptop.
#      The first run takes about 15 minutes; after that the block skips it unless you set rebuild <- TRUE.
# What you should see: "Running scripts/02_severity_mapping.R ...", the progress of each fire, then "Finished ... in xx min".
rebuild <- !file.exists(file.path(project_folder, "data/derived/results_severity.json"))   # TRUE the first time
if (identical(Sys.getenv("FIRE_REBUILD"), "1")) rebuild <- TRUE   # set by the PowerShell runner
run_stage <- function(script) {
  old_dir <- setwd(project_folder)
  old_tz <- Sys.getenv("TZ", unset = NA_character_)
  old_terra <- terra::terraOptions(print = FALSE)[c("memfrac", "tempdir", "progress")]
  on.exit({
    do.call(terra::terraOptions, old_terra)
    if (is.na(old_tz)) Sys.unsetenv("TZ") else Sys.setenv(TZ = old_tz)
    setwd(old_dir)
  }, add = TRUE)
  Sys.unsetenv("TP_MAX_PAIRS")   # full analysis
  started <- Sys.time()
  message("Running ", script, " ...")
  source(script, local = new.env(parent = globalenv()))
  message(sprintf("Finished %s in %.1f min", script,
    as.numeric(difftime(Sys.time(), started, units = "mins"))))
  invisible(TRUE)
}
if (rebuild) run_stage("scripts/02_severity_mapping.R") else
  message("Analysis skipped: its results are already in data/derived. Set rebuild <- TRUE to run it again.")

# Block 04: Name the data files ----
# What this does: builds the full path of every file this practical reads, starting from the project folder.
# Why: relative paths keep the script independent of your computer: no personal folder paths anywhere.
# What you should see: nothing printed; four new names (pairs_file, summary_file, ...) in the Environment pane.
# One row for each analysed incident and sensor, with the detection flag and the mapped area.
pairs_file <- file.path(project_folder, "data/derived/incident_sensor_metrics.csv")
# Coverage, the chosen detection rule and its independent evaluation.
summary_file <- file.path(project_folder, "data/derived/results_severity.json")
# The training example: the same real fire for every participant.
example_file <- file.path(project_folder, "config/training_examples.json")
example_settings <- jsonlite::read_json(example_file)
map_name <- paste0(example_settings$mapping_event, "_", example_settings$mapping_sensor, "_severity.tif")
map_file <- file.path(project_folder, "data/derived/severity_rasters", map_name)
required_files <- c(pairs_file, summary_file, example_file, map_file)

# Block 05: Check the files ----
# What this does: confirms that every file named in Block 04 exists before anything is read.
# Why: a clear "Missing" list is easier to fix than a cryptic read error later.
# What you should see: "All required data files are available."
missing_files <- required_files[!file.exists(required_files)]
if (length(missing_files) > 0) {
  stop("Missing data files:\n", paste(missing_files, collapse = "\n"), call. = FALSE)
}
message("All required data files are available.")

# Block 06: Import the data ----
# What this does: reads the table (CSV), the result summary (JSON) and the example map (GeoTIFF).
# Why: these three files hold the detection results you will interpret.
# What you should see: pairs (91 obs. of 34 variables), review and change_map in the Environment pane.
pairs <- read.csv(pairs_file)
review <- jsonlite::read_json(summary_file, simplifyVector = TRUE)
change_map <- terra::rast(map_file)
# Some GeoTIFF copies lack the category sidecar. The encoded classes are 0–3.
if (!is.factor(change_map)) {
  levels(change_map) <- data.frame(ID = 0:3, class = c(
    "No detected change", "Low spectral change", "Moderate spectral change", "High spectral change"))
}

# Block 07: Examine the data ----
# What this does: counts the incident-sensor pairs by sensor and by detection outcome,
#                 and prints the detection rule with its background-detection rates.
# Why: always look at the size and shape of the data before you calculate anything.
# What you should see: a 2 x 2 table (landsat/sentinel by FALSE/TRUE) and the rule: q = 0.995, min 1 ha,
#                      held-out background detection about 7%.
print(with(pairs, table(sensor, detected, useNA = "ifany")))
print(review[c("rule_q", "rule_min_ha", "placebo_selection", "placebo_heldout")])

# Block 08: Work through the result ----
# What this does: calculates the share of pairs detected for each sensor.
# Why: detection rate is the first key result: how often does a 20-30 m composite see a reported fire?
# What you should see: detection_pct for landsat and sentinel, then the pair and incident counts.
results <- aggregate(detected ~ sensor, data = pairs, FUN = mean)
results$detection_pct <- round(100 * results$detected, 1)
print(results[, c("sensor", "detection_pct")], row.names = FALSE)
print(review[c("pairs", "incidents_imaged", "incidents_mapped")])

# Block 09: Visualise the result ----
# What this does: plots the spectral-change classes of the training fire.
# Why: the map connects the numbers to a real place: where the signal changed and how strongly.
# What you should see: a map in the Plots pane with four classes from "No detected change" to "High".
draw_result <- function() {
  terra::plot(change_map, main = "Spectral change for the training fire", plg = list(cex = 0.8))
}
if (interactive()) draw_result()

# Block 10: Generate your own outputs ----
# What this does: measures the area of each spectral-change class of the training fire from its map, then saves
#                 your tables (CSV and an Excel workbook), your figure (PNG) and the map (GeoTIFF) in teaching_outputs/.
# Why: these are your own processed data, statistics and map; Block 11 checks them against the reference results.
# What you should see: the area of each class in hectares and 153.24 ha mapped in total, then four "Saved:" lines.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
pixel_ha <- prod(terra::res(change_map)) / 10000
class_counts <- terra::freq(change_map)
area_by_class <- data.frame(class = class_counts$value, pixels = class_counts$count,
  area_ha = round(class_counts$count * pixel_ha, 2))
print(area_by_class, row.names = FALSE)
mapped_ha <- sum(area_by_class$area_ha[area_by_class$class != "No detected change"])
cat("Mapped area of the training fire:", mapped_ha, "ha\n")
answer_file <- file.path(answer_folder, "01-severity.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
workbook_file <- file.path(answer_folder, "01-severity.xlsx")
openxlsx::write.xlsx(list(detection_by_sensor = results, area_by_class = area_by_class), workbook_file, overwrite = TRUE)
message("Saved: ", workbook_file)
map_out <- file.path(answer_folder, "01-severity_map.tif")
terra::writeRaster(change_map, map_out, overwrite = TRUE)
message("Saved: ", map_out)
figure_file <- file.path(answer_folder, "01-severity.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)

# Block 11: Verify against the reference results ----
# What this does: compares the numbers you produced with the published reference results, one row per check.
# Why: a result you can reproduce is a result you can trust; a DIFFERS row shows exactly where to look again.
# What you should see: a table in which every row says MATCH, then "All 5 checks match the reference results."
check <- function(what, yours, reference, tolerance = 1e-6) {
  data.frame(check = what, yours = as.character(round(yours, 6)), reference = as.character(round(reference, 6)),
    status = ifelse(!is.na(yours) & !is.na(reference) & abs(yours - reference) <= tolerance, "MATCH", "DIFFERS"))
}
# The published reference results (manuscript v1.2): the training fire DOFPS_2025_ID317, Sentinel-2, and all 91 pairs.
reference <- list(mapped_area_ha = 153.24, low_ha = 1.44, moderate_ha = 34.44, high_ha = 117.36, detection_pct = 41.8)
yours <- setNames(area_by_class$area_ha, area_by_class$class)
verification <- rbind(
  check("Training fire, mapped area (ha)", mapped_ha, reference$mapped_area_ha, 0.01),
  check("Training fire, low spectral change (ha)", yours[["Low spectral change"]], reference$low_ha, 0.01),
  check("Training fire, moderate spectral change (ha)", yours[["Moderate spectral change"]], reference$moderate_ha, 0.01),
  check("Training fire, high spectral change (ha)", yours[["High spectral change"]], reference$high_ha, 0.01),
  check("Detection rate, all 91 pairs (%)", round(100 * mean(pairs$detected), 1), reference$detection_pct))
print(verification, row.names = FALSE)
verify_file <- file.path(answer_folder, "01-severity_verify.csv")
write.csv(verification, verify_file, row.names = FALSE)
if (all(verification$status == "MATCH")) {
  message("All ", nrow(verification), " checks match the reference results.")
} else {
  message(sum(verification$status != "MATCH"), " check(s) differ: repeat the blocks above and compare again.")
}
message("Saved: ", verify_file)
