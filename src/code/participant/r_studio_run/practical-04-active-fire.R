# Practical 04 | See the largest fires while they burned, and test the fire record | results in outputs/04-active-fire
# Open forest_fire_thimphu_paro.Rproj first. Then run this script one block at a time:
# put the cursor in a block and press Ctrl+Enter line by line, or select the block and press Ctrl+Enter.
# Read the "What you should see" line of each block and check your Console before moving on.

# Block 01: Check the packages ----
# What this does: checks that R can load every package this practical uses.
# Why: a missing package stops the script half-way; it is better to find out now.
# What you should see: "Packages are ready." If not, run r_studio_run/00_install_packages.R once.
packages <- c("jsonlite", "terra", "sf", "ggplot2", "openxlsx", "patchwork", "ggspatial",
  "ggrepel", "ragg", "png", "systemfonts")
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

# Block 03: (Optional) Repeat the active-fire analysis ----
# What this does: re-runs scripts/15_top6_active_fire.R (which also runs 16), rebuilding outputs/04-active-fire.
# Why: it proves the figures and catalogue can be reproduced from the saved satellite scenes, offline.
#      It takes 5-10 minutes.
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
if (rebuild) run_stage("scripts/15_top6_active_fire.R") else
  message("Rebuild skipped: using the reference results already in the project.")

# Block 04: Name the data files ----
# What this does: builds the full path of every file this practical reads, starting from the project folder.
# Why: relative paths keep the script independent of your computer.
# What you should see: nothing printed; three file names appear in the Environment pane.
# One row for each satellite image that shows a fire burning (smoke or flames).
catalogue_file <- file.path(project_folder, "outputs/04-active-fire/afire_largest_catalogue.csv")
# Every FIRMS thermal event and every DoFPS-only record in Paro and Thimphu, 2017-2026.
events_file <- file.path(project_folder, "data/derived/afire/fire_events.csv")
# Counts for the active-fire analysis.
summary_file <- file.path(project_folder, "data/derived/results_active_fire.json")
required_files <- c(catalogue_file, events_file, summary_file)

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
# What this does: reads the image catalogue, the list of fire events and the summary.
# Why: the events table compares two independent fire records: satellites (FIRMS) and DoFPS reports.
# What you should see: catalogue (9 obs.), events (172 obs.) and review in the Environment pane.
catalogue <- read.csv(catalogue_file)
events <- read.csv(events_file)
review <- jsonlite::read_json(summary_file, simplifyVector = TRUE)

# Block 07: Examine the data ----
# What this does: counts events by source (FIRMS only, matched, DoFPS only) and images by evidence class.
# Why: the event_source column is the heart of the inventory-completeness question.
# What you should see: three event-source counts, the FIRMS totals and the evidence classes of the images.
print(table(events$event_source))
print(review[c("firms_detections", "firms_events", "events_matched", "dofps_only")])
print(table(catalogue$evidence_class))

# Block 08: Work through the result ----
# What this does: lists each image of a burning fire with place, satellite, date and fire power.
# Why: these are the few fires where a satellite caught smoke or flames: direct visual evidence.
# What you should see: one row per image; "Fires kept: 8".
results <- catalogue[, c("label", "dzongkhag", "gewog", "satellite", "acquisition_btt",
  "days_after_fire_start", "evidence_class", "firms_frp_sum_mw")]
print(results, row.names = FALSE)
cat("Fires kept:", review$fires_kept, "| images shown:", review$images_shown,
  "| fires skipped:", length(review$fires_skipped), "\n")

# Block 09: Visualise the result ----
# What this does: ranks the imaged fires by their total FIRMS fire radiative power (FRP).
# Why: FRP is a satellite measure of how much heat a fire released; it helps compare fires.
# What you should see: a bar chart with one bar per fire, largest first.
draw_result <- function() {
  fires <- results[!duplicated(results$label), ]
  fires <- fires[order(fires$firms_frp_sum_mw, decreasing = TRUE), ]
  old_par <- par(mar = c(8, 5, 3, 1))
  on.exit(par(old_par))
  barplot(fires$firms_frp_sum_mw, names.arg = fires$label, las = 2, col = "#a14b27",
    ylab = "Total FIRMS fire radiative power (MW)", main = "Fires seen burning from space")
}
if (interactive()) draw_result()

# Block 10: Save your table and figure ----
# What this does: writes your table (CSV) and figure (PNG) to teaching_outputs/.
# Why: your own copies let you check numbers later and point to the exact file each number came from.
# What you should see: two "Saved:" lines with the full paths.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
answer_file <- file.path(answer_folder, "04-active-fire.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
figure_file <- file.path(answer_folder, "04-active-fire.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)
