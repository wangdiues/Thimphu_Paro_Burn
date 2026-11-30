# Concepts 04 | From FIRMS hot spots to a fire event, a DoFPS match and an image of the fire burning
# Run before practical 04. Open forest_fire_thimphu_paro.Rproj first, then run one block at a time (Ctrl+Enter).
# Follows the largest fire seen burning (thermal event AF2019_01, Gidakom, February 2019) through the files saved
# by scripts 12, 15 and 16. Nothing is downloaded or recalculated.

# Block 01: Check the packages ----
# What this does: checks that R can load sf, jsonlite and png.
# Why: sf reads the detection points, png shows the satellite image.
# What you should see: "Packages are ready."
packages <- c("jsonlite", "sf", "png")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Install the missing packages first: install.packages(c(\"",
    paste(packages[!ready], collapse = "\", \""), "\"))", call. = FALSE)
}
message("Packages are ready.")

# Block 02: Find the project ----
# What this does: finds the project folder and prepares a folder for the pictures.
# Why: every path is built from the project folder, so this runs on any laptop.
# What you should see: "Project folder: ...".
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
picture_folder <- file.path(project_folder, "teaching_outputs", "concepts")
dir.create(picture_folder, recursive = TRUE, showWarnings = FALSE)
save_picture <- function(name, draw, width = 1300, height = 1000) {
  file <- file.path(picture_folder, paste0(name, ".png"))
  grDevices::png(file, width = width, height = height, res = 150)
  tryCatch(draw(), finally = grDevices::dev.off())
  if (interactive()) draw()
  message("Picture saved: teaching_outputs/concepts/", basename(file))
}
fire_event <- "AF2019_01"

# Block 03: The hot-spot detections of one fire event ----
# What this does: reads every FIRMS detection that script 12 grouped into event AF2019_01.
# Why: one fire produces many detections, from different satellites and overpasses; grouping them
#      (within 1.5 km and 2 days of each other) turns hot spots into one fire event.
# What you should see: the number of detections, and a table by date and sensor with the summed fire radiative power.
detections <- sf::st_read(file.path(project_folder, "data/derived/afire/firms_detections.gpkg"), quiet = TRUE)
mine <- detections[detections$event_id == fire_event, ]
cat(sprintf("Detections in %s: %d\n", fire_event, nrow(mine)))
by_day <- aggregate(frp ~ acq_date + sensor, data = sf::st_drop_geometry(mine), FUN = function(x) c(n = length(x), frp_mw = round(sum(x), 1)))
by_day <- do.call(data.frame, by_day)
names(by_day) <- c("date", "sensor", "detections", "frp_sum_mw")
print(by_day[order(by_day$date, by_day$sensor), ], row.names = FALSE)

# Block 04: Where the detections fell, and the DoFPS report ----
# What this does: maps the detections by date and adds the point that DoFPS reported for this fire.
# Why: a DoFPS record is matched to an event when its point lies within 3 km of a detection and its dates overlap.
# What you should see: the matched DoFPS record with its distance to the nearest detection, and a map.
dofps <- read.csv(file.path(project_folder, "data/derived/afire/dofps_events.csv"))
record <- dofps[!is.na(dofps$matched_event) & dofps$matched_event == fire_event,
  c("event_id", "locality", "gewog", "start_date_local", "suppression_date_local", "reported_area_ha", "match_dist_m")]
print(record, row.names = FALSE)
report_point <- sf::st_transform(sf::st_as_sf(dofps[dofps$event_id == record$event_id[1], ], coords = c("longitude", "latitude"), crs = 4326), sf::st_crs(mine))
save_picture("c04_04_detections_map", function() {
  days <- sort(unique(mine$acq_date))
  cols <- grey.colors(length(days), start = 0.75, end = 0.05)
  plot(sf::st_geometry(mine), pch = 16, col = cols[match(mine$acq_date, days)], cex = 1 + mine$frp / max(mine$frp) * 2,
    main = paste("FIRMS detections of", fire_event, "and the DoFPS point"), axes = TRUE)
  plot(sf::st_geometry(report_point), add = TRUE, pch = 4, cex = 2.5, lwd = 3, col = "#a14b27")
  legend("topright", c(days, "DoFPS reported point"), pch = c(rep(16, length(days)), 4),
    col = c(cols, "#a14b27"), bty = "n", title = "Date (symbol size = FRP)")
})

# Block 05: The event in the comparison of the two records ----
# What this does: shows the event's line in the table of all fire events (script 12) and its place among them.
# Why: this event was found by both records; most FIRMS events were not reported, and some reports have no event.
# What you should see: the event's summary row and the count of events by source.
events <- read.csv(file.path(project_folder, "data/derived/afire/fire_events.csv"))
print(events[events$event_id == fire_event, c("event_id", "first_date_utc", "last_date_utc", "duration_days",
  "n_detections", "n_modis", "n_viirs", "frp_max_mw", "frp_sum_mw", "event_source")], row.names = FALSE)
print(table(events$event_source))

# Block 06: The satellite image of the fire burning ----
# What this does: shows the Sentinel-2 image of this fire taken while it burned, with the interpreter's note.
# Why: this is direct visual evidence: smoke in true colour, flames in the shortwave-infrared view.
# What you should see: the satellite, the time in Bhutan, the evidence class, the observation and the image.
catalogue <- read.csv(file.path(project_folder, "outputs/04-active-fire/afire_largest_catalogue.csv"))
image_row <- catalogue[catalogue$fire_event == fire_event, ][1, ]
cat(sprintf("%s, %s (%d days after the fire started): %s\n", image_row$satellite, image_row$acquisition_btt,
  image_row$days_after_fire_start, image_row$evidence_class))
cat(strwrap(image_row$observation, 100), sep = "\n")
picture <- png::readPNG(file.path(project_folder, image_row$image_preview))
if (interactive()) {
  plot.new(); plot.window(c(0, dim(picture)[2]), c(0, dim(picture)[1]), asp = 1)
  rasterImage(picture, 0, 0, dim(picture)[2], dim(picture)[1])
}
cat("Image file:", image_row$image_preview, "\n")
