# Practical 02 | Read the spectral signal in the years after fire | results in outputs/02-recovery
# Open forest_fire_thimphu_paro.Rproj first. Then run this script one block at a time:
# put the cursor in a block and press Ctrl+Enter line by line, or select the block and press Ctrl+Enter.
# Read the "What you should see" line of each block and check your Console before moving on.

# Block 01: Check the packages ----
# What this does: checks that R can load every package this practical uses.
# Why: a missing package stops the script half-way; it is better to find out now.
# What you should see: "Packages are ready." If not, run r_studio_run/00_install_packages.R once.
packages <- c("jsonlite", "openxlsx", "terra", "sf", "ggplot2", "patchwork", "lme4", "emmeans",
  "exactextractr", "ragg", "png", "systemfonts")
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

# Block 03: (Optional) Repeat the full trajectory analysis ----
# What this does: re-runs scripts/03_post_fire_recovery.R, which rebuilds outputs/02-recovery.
# Why: it proves the reference results can be reproduced. Under a minute; it reads the maps from practical 01.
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
if (rebuild) run_stage("scripts/03_post_fire_recovery.R") else
  message("Rebuild skipped: using the reference results already in the project.")

# Block 04: Name the data files ----
# What this does: builds the full path of every file this practical reads, starting from the project folder.
# Why: relative paths keep the script independent of your computer.
# What you should see: nothing printed; table_file and model_file appear in the Environment pane.
# Year-by-year NBR of each mapped fire patch and of its unburned reference ring.
table_file <- file.path(project_folder, "outputs/02-recovery/process_data/02_incident_year_trajectory.xlsx")
# Mixed-model estimates, confidence intervals and coverage counts.
model_file <- file.path(project_folder, "data/derived/results_recovery.json")
required_files <- c(table_file, model_file)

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
# What this does: reads the year-by-year table (Excel) and the model summary (JSON).
# Why: the table holds one row per fire and year; the summary holds the fitted model.
# What you should see: trajectory (103 obs. of 12 variables) and review in the Environment pane.
trajectory <- openxlsx::read.xlsx(table_file)
review <- jsonlite::read_json(model_file, simplifyVector = TRUE)

# Block 07: Examine the data ----
# What this does: counts the rows for each year relative to the fire (t = 0 is the fire year)
#                 and prints how many fires have each length of follow-up.
# Why: later years rest on fewer fires, so their estimates are less certain.
# What you should see: counts falling as t increases, and the follow-up table.
print(table(trajectory$t))
print(review$followup, row.names = FALSE)

# Block 08: Work through the result ----
# What this does: extracts the model's adjusted relative NBR for each year since fire, with 95% CI.
# Why: a negative value means the burned patch is still spectrally darker than its unburned ring.
# What you should see: emmean about -0.145 at t = 0 (first post-fire composite), still about -0.085 at t = 4,
#                      and confidence intervals that do not include zero after the fire.
results <- review$emm[, c("t", "emmean", "lower.CL", "upper.CL")]
results <- results[order(results$t), ]
results[, -1] <- round(results[, -1], 3)
print(results, row.names = FALSE)
cat("Incidents in the model:", review$n_incidents, "\n")

# Block 09: Visualise the result ----
# What this does: plots the estimate for each year with its confidence interval.
# Why: the shape of the curve, not one number, tells the story of the years after fire.
# What you should see: points joined by a line, vertical CI bars and a dashed zero line.
draw_result <- function() {
  plot(results$t, results$emmean, type = "b", xlab = "Years since fire",
    ylab = "Adjusted relative NBR", ylim = range(results$lower.CL, results$upper.CL))
  segments(results$t, results$lower.CL, results$t, results$upper.CL)
  abline(h = 0, lty = 2)
}
if (interactive()) draw_result()

# Block 10: Generate your own outputs ----
# What this does: counts how many fires were followed in each year since fire, then saves your tables
#                 (CSV and an Excel workbook) and your figure (PNG) in teaching_outputs/.
# Why: the follow-up count is your own processed data; it shows how many fires each year's estimate rests on.
# What you should see: fires per year (21 two years before the fire, 6 in year 4, 1 in year 6), then three "Saved:" lines.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
followup <- as.data.frame(table(t = trajectory$t), responseName = "incidents")
followup$t <- as.integer(as.character(followup$t))
print(followup, row.names = FALSE)
answer_file <- file.path(answer_folder, "02-recovery.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
workbook_file <- file.path(answer_folder, "02-recovery.xlsx")
openxlsx::write.xlsx(list(model_estimates = results, followup_by_year = followup), workbook_file, overwrite = TRUE)
message("Saved: ", workbook_file)
figure_file <- file.path(answer_folder, "02-recovery.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)

# Block 11: Verify against the reference results ----
# What this does: compares your model estimates and your follow-up counts with the workbooks the full analysis saved.
# Why: a result you can reproduce is a result you can trust; a DIFFERS row shows exactly where to look again.
# What you should see: a table in which every row says MATCH, then "All 16 checks match the reference results."
check <- function(what, yours, reference, tolerance = 1e-6) {
  data.frame(check = what, yours = as.character(round(yours, 6)), reference = as.character(round(reference, 6)),
    status = ifelse(!is.na(yours) & !is.na(reference) & abs(yours - reference) <= tolerance, "MATCH", "DIFFERS"))
}
reference_emm <- openxlsx::read.xlsx(file.path(project_folder, "outputs/02-recovery/process_data/03_emm_trajectory.xlsx"))
reference_followup <- openxlsx::read.xlsx(file.path(project_folder, "outputs/02-recovery/process_data/07_followup_by_year.xlsx"))
verification <- rbind(
  check(paste("Adjusted relative NBR, year", results$t), results$emmean,
    round(reference_emm$emmean[match(results$t, reference_emm$t)], 3), 0.0005),
  check(paste("Fires followed, year", followup$t), followup$incidents,
    reference_followup$incidents[match(followup$t, reference_followup$t)]))
print(verification, row.names = FALSE)
verify_file <- file.path(answer_folder, "02-recovery_verify.csv")
write.csv(verification, verify_file, row.names = FALSE)
if (all(verification$status == "MATCH")) {
  message("All ", nrow(verification), " checks match the reference results.")
} else {
  message(sum(verification$status != "MATCH"), " check(s) differ: repeat the blocks above and compare again.")
}
message("Saved: ", verify_file)
