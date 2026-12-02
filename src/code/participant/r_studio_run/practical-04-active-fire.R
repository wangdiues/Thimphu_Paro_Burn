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

# Block 03: Run the active-fire analysis ----
# What this does: re-runs scripts/15_top6_active_fire.R (which also runs 16), rebuilding outputs/04-active-fire.
# Why: it proves the figures and catalogue can be reproduced from the saved satellite scenes, offline.
#      It takes 5-10 minutes.
# What you should see: Block 03 runs the analysis if any required result is missing. Otherwise it reports that existing results are available.
result_paths <- c(
  "outputs/04-active-fire/afire_largest_catalogue.csv",
  "data/derived/afire/fire_events.csv",
  "data/derived/results_active_fire.json",
  "outputs/04-active-fire/process_data/01_afire_largest_catalogue.xlsx"
)
rebuild <- !all(file.exists(file.path(project_folder, result_paths)))
if (identical(Sys.getenv("FIRE_REBUILD"), "1")) rebuild <- TRUE   # set by the PowerShell runner
if (rebuild) {
  scene_search <- "data/raw/afire/scene_search_top6.csv"
  if (!file.exists(file.path(project_folder, scene_search))) {
    scene_search <- "data/derived/afire/scene_search_top6.csv"
  }
  prerequisites <- c(
    "data/derived/burn_severity_paro_thimphu.gpkg",
    "data/derived/incident_severity_summary.csv",
    "data/derived/afire/fire_events.csv",
    "data/derived/afire/dofps_events.csv",
    "data/derived/afire/firms_detections.gpkg",
    scene_search,
    "data/raw/afire/copernicus_products.csv",
    "data/inputs/dofps_incidents_paro_thimphu.csv",
    "data/inputs/places_paro_thimphu.gpkg",
    "data/inputs/dem_30m.tif",
    "data/inputs/study_area.gpkg",
    "config/afire_visual_check.csv"
  )
  missing <- prerequisites[!file.exists(file.path(project_folder, prerequisites))]
  if (length(missing))
    stop("Missing inputs for active-fire: complete Practical 01 and check the workshop files.\n",
         paste(missing, collapse = "\n"), call. = FALSE)
  severity <- file.path(project_folder, prerequisites[[1]])
  if (!"burned_patches_selected" %in% sf::st_layers(severity)$name)
    stop("Active Fire needs the burned_patches_selected layer from Practical 01.", call. = FALSE)
  review <- read.csv(file.path(project_folder, "config/afire_visual_check.csv"))
  tags <- with(review, tag[download == "yes" & (smoke == "yes" | flames == "yes")])
  if (!length(tags)) stop("Active Fire needs the saved review of scenes showing smoke or flames.", call. = FALSE)
  scenes <- paste0("data/raw/afire/scenes/", rep(tags, each = 2L), c(".tif", ".json"))
  missing <- scenes[!file.exists(file.path(project_folder, scenes))]
  if (length(missing))
    stop("Active Fire needs these packaged satellite scene files:\n", paste(missing, collapse = "\n"), call. = FALSE)
  records <- read.csv(file.path(project_folder, "data/raw/afire/copernicus_products.csv"))
  missing_records <- setdiff(tags[grepl("_S2_", tags)], records$tag[!is.na(records$Id) & nzchar(records$Id)])
  if (length(missing_records))
    stop("Active Fire needs saved Copernicus product records for: ", paste(missing_records, collapse = ", "), call. = FALSE)
}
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
  message("Existing results are available. Set rebuild <- TRUE or FIRE_REBUILD=1 to run the analysis again.")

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

# Block 10: Generate your own outputs ----
# What this does: counts the fire events in each of the two records, then saves your tables (CSV and an Excel
#                 workbook), your figure (PNG) and the located events as a map layer (GeoPackage) in teaching_outputs/.
# Why: this comparison of the two records is your own processed data; the map layer opens in QGIS.
# What you should see: 42 DoFPS only, 13 FIRMS + DoFPS and 117 FIRMS only, then four "Saved:" lines.
answer_folder <- file.path(project_folder, "teaching_outputs")
dir.create(answer_folder, showWarnings = FALSE)
record_counts <- as.data.frame(table(event_source = events$event_source), responseName = "events")
print(record_counts, row.names = FALSE)
answer_file <- file.path(answer_folder, "04-active-fire.csv")
write.csv(results, answer_file, row.names = FALSE)
message("Saved: ", answer_file)
workbook_file <- file.path(answer_folder, "04-active-fire.xlsx")
openxlsx::write.xlsx(list(fires_seen_burning = results, events_by_record = record_counts), workbook_file, overwrite = TRUE)
message("Saved: ", workbook_file)
located <- events[!is.na(events$lon_centroid) & !is.na(events$lat_centroid),
  c("event_id", "event_source", "dzongkhag", "gewog", "n_detections", "frp_sum_mw", "lon_centroid", "lat_centroid")]
event_points <- sf::st_as_sf(located, coords = c("lon_centroid", "lat_centroid"), crs = 4326)
map_out <- file.path(answer_folder, "04-active-fire_events.gpkg")
sf::st_write(event_points, map_out, delete_dsn = TRUE, quiet = TRUE)
message("Saved: ", map_out, " (", nrow(located), " located events)")
figure_file <- file.path(answer_folder, "04-active-fire.png")
grDevices::png(figure_file, width = 1500, height = 1000, res = 150)
tryCatch(draw_result(), finally = grDevices::dev.off())
message("Saved: ", figure_file)

# Block 11: Verify against the reference results ----
# What this does: compares your counts of detections, events and images with the counts the full analysis saved.
# Why: a result you can reproduce is a result you can trust; a DIFFERS row shows exactly where to look again.
# What you should see: a table in which every row says MATCH, then "All 8 checks match the reference results."
check <- function(what, yours, reference, tolerance = 1e-6) {
  data.frame(check = what, yours = as.character(round(yours, 6)), reference = as.character(round(reference, 6)),
    status = ifelse(!is.na(yours) & !is.na(reference) & abs(yours - reference) <= tolerance, "MATCH", "DIFFERS"))
}
reference_catalogue <- openxlsx::read.xlsx(file.path(project_folder, "outputs/04-active-fire/process_data/01_afire_largest_catalogue.xlsx"))
by_record <- setNames(record_counts$events, record_counts$event_source)
firms <- events[events$event_source != "DoFPS only", ]
verification <- rbind(
  check("FIRMS detections", sum(firms$n_detections), review$firms_detections),
  check("FIRMS thermal events", nrow(firms), review$firms_events),
  check("Events in both records", by_record[["FIRMS + DoFPS"]], review$events_matched),
  check("DoFPS records without a thermal event", by_record[["DoFPS only"]], review$dofps_only),
  check("Fires seen burning", length(unique(results$label)), review$fires_kept),
  check("Images of burning fires", nrow(results), review$images_shown),
  check("Images in the reference workbook", nrow(results), nrow(reference_catalogue)),
  check("Total FRP of the fires seen burning (MW)", sum(results$firms_frp_sum_mw, na.rm = TRUE),
    sum(reference_catalogue$firms_frp_sum_mw, na.rm = TRUE), 0.01))
print(verification, row.names = FALSE)
verify_file <- file.path(answer_folder, "04-active-fire_verify.csv")
write.csv(verification, verify_file, row.names = FALSE)
if (all(verification$status == "MATCH")) {
  message("All ", nrow(verification), " checks match the reference results.")
} else {
  message(sum(verification$status != "MATCH"), " check(s) differ: repeat the blocks above and compare again.")
}
message("Saved: ", verify_file)
