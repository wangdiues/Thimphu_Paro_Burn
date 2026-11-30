# Concepts 03 | Why calibration plots go in "pure" neighbourhoods, shown on one real fire
# Run before practical 03. Open forest_fire_thimphu_paro.Rproj first, then run one block at a time (Ctrl+Enter).
# Uses the spectral-change map of fire DOFPS_2025_ID351 (made by script 02) and the field plan saved by script 04.
# This fire is used because it carries the most calibration plots (29, in all four classes).

# Block 01: Check the packages ----
# What this does: checks that R can load terra, sf and jsonlite.
# Why: terra reads the class map; sf reads the plot coordinates.
# What you should see: "Packages are ready."
packages <- c("jsonlite", "terra", "sf")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Install the missing packages first: install.packages(c(\"",
    paste(packages[!ready], collapse = "\", \""), "\"))", call. = FALSE)
}
message("Packages are ready.")

# Block 02: Find the project and load the analysis helpers ----
# What this does: finds the project folder and loads the shared helpers and settings.
# Why: every path is built from the project folder, so this runs on any laptop.
# What you should see: "Project folder: ..." and "Field example: DOFPS_2025_ID351 (sentinel)".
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
source(file.path(project_folder, "r_studio_run", "00_setup.R"))
picture_folder <- file.path(project_folder, "teaching_outputs", "concepts")
dir.create(picture_folder, recursive = TRUE, showWarnings = FALSE)
save_picture <- function(name, draw, width = 1600, height = 800) {
  file <- file.path(picture_folder, paste0(name, ".png"))
  grDevices::png(file, width = width, height = height, res = 150)
  tryCatch(draw(), finally = grDevices::dev.off())
  if (interactive()) draw()
  message("Picture saved: teaching_outputs/concepts/", basename(file))
}
field_fire <- "DOFPS_2025_ID351"; field_sensor <- "sentinel"
message("Field example: ", field_fire, " (", field_sensor, ")")

# Block 03: The class map of the fire ----
# What this does: opens the spectral-change map that script 02 saved for this fire and counts its pixels.
# Why: the field plots are drawn from maps like this one, class by class.
# What you should see: pixel counts for no change, low, moderate and high spectral change.
class_map <- rast(tp("data/derived/severity_rasters", paste0(field_fire, "_", field_sensor, "_severity.tif")))
levels(class_map) <- NULL
print(table(class = factor(SEV_SHORT[values(class_map, mat = FALSE) + 1], levels = SEV_SHORT)))

# Block 04: How pure is each pixel's neighbourhood? ----
# What this does: for every mapped pixel, counts how many of the 9 pixels in its 3 x 3 neighbourhood have the same class.
# Why: a GPS point can be one pixel off, and a CBI plot covers more than one pixel. A plot centred in a pure
#      neighbourhood measures the class the map says; one on a class boundary may not.
# What you should see: for each class, the number of pixels and how many are pure enough (7 of 9, or 5 of 9 for Low).
purity <- focal(class_map, 3, fun = function(x) if (is.na(x[5])) NA else sum(x == x[5], na.rm = TRUE), expand = FALSE)
d <- data.frame(cls = values(class_map, mat = FALSE), same = values(purity, mat = FALSE))
d <- d[!is.na(d$cls) & d$cls > 0, ]
need <- ifelse(d$cls == 1, CFG$field_plan$min_same_neighbours_low, CFG$field_plan$min_same_neighbours)
pure_table <- do.call(rbind, lapply(1:3, function(k) data.frame(class = SEV_SHORT[k + 1],
  pixels = sum(d$cls == k), pure_enough = sum(d$cls == k & d$same >= need), same_needed = unique(need[d$cls == k]))))
print(pure_table, row.names = FALSE)

# Block 05: Where the calibration plots of this fire were placed ----
# What this does: selects the sample A plots that script 04 placed on this fire and draws them on the class map
#                 and on the purity map.
# Why: you can see that the plots avoid class edges and sit inside homogeneous areas.
# What you should see: a short table of this fire's plots and two maps with the plots as circles.
plots_a <- read.csv(tp("data/derived/field_plan/A_calibration_plots.csv"))
mine <- plots_a[plots_a$event_id == field_fire, c("plot_id", "stratum", "role", "elevation_m", "slope_deg", "walk_time_h", "neighbourhood_purity")]
mine$walk_time_h <- round(mine$walk_time_h, 2); mine$elevation_m <- round(mine$elevation_m); mine$slope_deg <- round(mine$slope_deg, 1)
mine$neighbourhood_purity <- round(mine$neighbourhood_purity, 2)
print(mine[order(mine$stratum, mine$role), ], row.names = FALSE)
plot_points <- vect(st_transform(st_as_sf(plots_a[plots_a$event_id == field_fire, ], coords = c("longitude", "latitude"), crs = 4326), CRS))
save_picture("c03_05_plots_on_map", function() {
  old <- par(mfrow = c(1, 2)); on.exit(par(old))
  shown <- class_map; levels(shown) <- data.frame(id = 0:3, class = SEV_SHORT)
  plot(shown, col = unname(SEV_COLS), main = "Spectral-change classes and plots")
  plot(plot_points, add = TRUE, pch = 21, bg = "white", cex = 1.3)
  plot(purity, main = "Same-class neighbours (of 9)", col = grey.colors(9, start = 0.95, end = 0.1))
  plot(plot_points, add = TRUE, pch = 21, bg = "white", cex = 1.3)
})
