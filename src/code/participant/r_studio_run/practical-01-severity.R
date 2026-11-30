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

# Block 03: (Optional) Repeat the full detection analysis ----
# What this does: re-runs scripts/02_severity_mapping.R, which rebuilds outputs/01-severity and data/derived.
# Why: it proves the reference results can be reproduced on your laptop. It takes 15-30 minutes,
#      so in the workshop we skip it: the reference results are already in the project.
# What you should see: with rebuild <- FALSE, "Rebuild skipped". With TRUE, "Finished ... in xx min".
rebuild <- FALSE   # change to TRUE to repeat the full analysis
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
  message("Rebuild skipped: using the reference results already in the project.")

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

# Block 10: Save your table and figure ----
# What this does: writes your table (CSV) and figure (PNG) to teaching_outputs/.
# Why: your own copies let you check numbers later and point to the exact file each number came from.
# What you should see: two "Saved:" lines with the full paths.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
answer_file <- file.path(answer_folder, "01-severity.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
figure_file <- file.path(answer_folder, "01-severity.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)
