# Practical 03 | Design field checks for the spectral-change map | results in outputs/03-cbi-plan
# Open forest_fire_thimphu_paro.Rproj first. Then run this script one block at a time:
# put the cursor in a block and press Ctrl+Enter line by line, or select the block and press Ctrl+Enter.
# Read the "What you should see" line of each block and check your Console before moving on.

# Block 01: Check the packages ----
# What this does: checks that R can load every package this practical uses.
# Why: a missing package stops the script half-way; it is better to find out now.
# What you should see: "Packages are ready." If not, run r_studio_run/00_install_packages.R once.
packages <- c("jsonlite", "terra", "sf", "ggplot2", "openxlsx", "patchwork", "ggspatial",
  "ragg", "png", "systemfonts")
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

# Block 03: (Optional) Repeat the field-design analysis ----
# What this does: re-runs scripts/04_cbi_field_plan.R, which rebuilds outputs/03-cbi-plan and data/derived/field_plan.
# Why: it proves the plan can be reproduced. Under a minute; it reads the maps from practical 01.
# What you should see: with rebuild <- FALSE, "Rebuild skipped". With TRUE, "Finished ... in x min".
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
  started <- Sys.time()
  message("Running ", script, " ...")
  source(script, local = new.env(parent = globalenv()))
  message(sprintf("Finished %s in %.1f min", script,
    as.numeric(difftime(Sys.time(), started, units = "mins"))))
  invisible(TRUE)
}
if (rebuild) run_stage("scripts/04_cbi_field_plan.R") else
  message("Rebuild skipped: using the reference results already in the project.")

# Block 04: Name the data files ----
# What this does: builds the full path of every file this practical reads, starting from the project folder.
# Why: relative paths keep the script independent of your computer.
# What you should see: nothing printed; three file names appear in the Environment pane.
# Sample A: plots for calibrating the classes against field CBI (primary and reserve).
calibration_file <- file.path(project_folder, "data/derived/field_plan/A_calibration_plots.csv")
# Sample B: an independent probability sample for map accuracy, with inclusion probabilities.
accuracy_file <- file.path(project_folder, "data/derived/field_plan/B_accuracy_sample.csv")
# Sample sizes for both designs.
summary_file <- file.path(project_folder, "data/derived/results_field_plan.json")
required_files <- c(calibration_file, accuracy_file, summary_file)

# Block 05: Check the files ----
# What this does: confirms that every file named in Block 04 exists.
# Why: a clear "Missing" list is easier to fix than a read error later.
# What you should see: "All required data files are available."
missing_files <- required_files[!file.exists(required_files)]
if (length(missing_files) > 0) {
  stop("Missing data files:\n", paste(missing_files, collapse = "\n"), call. = FALSE)
}
message("All required data files are available.")

# Block 06: Import the data ----
# What this does: reads the two field samples and the summary.
# Why: sample A and sample B answer different questions, so they are kept apart.
# What you should see: calibration (100 obs.), accuracy (200 obs.) and review in the Environment pane.
calibration <- read.csv(calibration_file)
accuracy <- read.csv(accuracy_file)
review <- jsonlite::read_json(summary_file, simplifyVector = TRUE)

# Block 07: Examine the data ----
# What this does: counts calibration plots by stratum and role, and accuracy points by stratum.
# Why: you need to know how many plots fall in each class before judging the design.
# What you should see: a stratum x role table (primary/reserve) and the accuracy counts per stratum.
print(with(calibration, table(stratum, role)))
print(table(accuracy$stratum))

# Block 08: Work through the result ----
# What this does: lists each accuracy stratum with its area, inclusion probability and design weight.
# Why: in a probability sample each point stands for 1 / inclusion probability pixels; this is how
#      an unbiased, error-adjusted area will later be estimated.
# What you should see: one row per stratum with stratum_area_ha and a large design_weight.
results <- unique(accuracy[, c("stratum", "inclusion_probability", "stratum_area_ha")])
results$design_weight <- 1 / results$inclusion_probability
print(results, row.names = FALSE)
print(review[c("n_A", "n_A_primary", "n_A_reserve", "n_B")])

# Block 09: Visualise the result ----
# What this does: compares the size of the two field samples.
# Why: a quick check that the field budget is split as designed.
# What you should see: two bars, Calibration (100) and Accuracy (200).
draw_result <- function() {
  barplot(c(Calibration = nrow(calibration), Accuracy = nrow(accuracy)),
    ylab = "Planned points", col = c("#176451", "#a14b27"), main = "Two field samples")
}
if (interactive()) draw_result()

# Block 10: Save your table and figure ----
# What this does: writes your table (CSV) and figure (PNG) to teaching_outputs/.
# Why: your own copies let you check numbers later and point to the exact file each number came from.
# What you should see: two "Saved:" lines with the full paths.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
answer_file <- file.path(answer_folder, "03-cbi-plan.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
figure_file <- file.path(answer_folder, "03-cbi-plan.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)
