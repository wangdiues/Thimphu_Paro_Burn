# Concepts 02 | Build one fire's spectral trajectory by hand, then compare simple averages with the model
# Run before practical 02. Open forest_fire_thimphu_paro.Rproj first, then run one block at a time (Ctrl+Enter).
# The fire is the project's trajectory example (config/training_examples.json); all data are the project's own
# annual Landsat NBR composites and the saved results of scripts/03_post_fire_recovery.R. Nothing is downloaded.

# Block 01: Check the packages ----
# What this does: checks that R can load the packages this walk-through uses.
# Why: terra reads the annual images, sf the fire patch, openxlsx and jsonlite the saved results.
# What you should see: "Packages are ready."
packages <- c("jsonlite", "terra", "sf", "openxlsx")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Install the missing packages first: install.packages(c(\"",
    paste(packages[!ready], collapse = "\", \""), "\"))", call. = FALSE)
}
message("Packages are ready.")

# Block 02: Find the project and load the analysis helpers ----
# What this does: finds the project folder, loads the shared helpers and names the trajectory example fire.
# Why: every path is built from the project folder, so this runs on any laptop.
# What you should see: "Project folder: ..." and "Trajectory fire: DOFPS_2021_R00034".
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
traj_fire <- training_example("trajectory_event")
message("Trajectory fire: ", traj_fire)

# Block 03: The burned patch and year 0 ----
# What this does: reads the mapped patch of the fire and its reported point, and decides which annual composite is year 0.
# Why: a fire in January-June shows in that year's composite; a later fire first shows in the next year's.
# What you should see: the fire date, the mapped area in ha and the calendar year used as year 0.
gpkg <- tp("data/derived/burn_severity_paro_thimphu.gpkg")
patches_all <- st_read(gpkg, "burned_patches_selected", quiet = TRUE)
points_all <- st_read(gpkg, "incident_points", quiet = TRUE)
patch <- patches_all[patches_all$event_id == traj_fire, ]
point <- points_all[points_all$event_id == traj_fire, ]
fire_date <- as.Date(patch$fire_date[1])
year0 <- as.integer(format(fire_date, "%Y")) + as.integer(as.integer(format(fire_date, "%m")) > 6)
cat(sprintf("Fire %s on %s, mapped %.1f ha; year 0 = %d\n", traj_fire, fire_date, sum(patch$area_ha), year0))

# Block 04: The unburned reference ring ----
# What this does: draws a ring 2-5 km around the reported point and removes every mapped burned patch (plus 100 m).
# Why: the ring shows how unburned forest nearby changed from year to year (rainfall, season, sensor),
#      so that change can be removed from the burned patch.
# What you should see: the area of the patch and of the ring in hectares.
ring <- suppressWarnings(st_difference(st_difference(st_buffer(point, 5000), st_buffer(point, 2000)),
  st_union(st_buffer(patches_all, 100))))
cat(sprintf("Patch: %.1f ha   Ring: %.0f ha\n", as.numeric(sum(st_area(patch))) / 1e4, as.numeric(st_area(ring)) / 1e4))

# Block 05: NBR of the patch and the ring in every year ----
# What this does: opens the annual Landsat NBR composites 2016-2025 and takes the mean NBR inside the patch and
#                 the median NBR in the ring for each year.
# Why: one number per year for each area is the raw material of a trajectory.
# What you should see: a table with year, t (years since fire), patch_nbr and ring_nbr.
years <- 2016:2025
nbr <- rast(lapply(years, function(y) {
  r <- rast(tp("data/raw/landsat_annual_nbr", sprintf("landsat_nbr_%d.tif", y)))
  v <- r[["nbr_x10000"]] / 1e4; v[r[["valid_observations"]] < 1] <- NA; v
}))
patch_nbr <- vapply(seq_along(years), function(i)
  global(mask(crop(nbr[[i]], vect(patch)), vect(st_union(patch))), "mean", na.rm = TRUE)[1, 1], 0)
ring_nbr <- vapply(seq_along(years), function(i)
  global(mask(crop(nbr[[i]], vect(ring)), vect(ring)), fun = function(x) median(x, na.rm = TRUE))[1, 1], 0)
trajectory_by_hand <- data.frame(year = years, t = years - year0, patch_nbr = round(patch_nbr, 3), ring_nbr = round(ring_nbr, 3))
print(trajectory_by_hand, row.names = FALSE)

# Block 06: The relative value ----
# What this does: computes diff = patch - ring, then rel = diff minus the same difference in the year before the fire.
# Why: rel removes both the yearly change of the whole landscape (via the ring) and the patch's own starting
#      difference (via the year before), leaving only the change caused by the fire.
# What you should see: rel = 0 at t = -1, a clear drop at t = 0, then the path over the following years; two plots.
trajectory_by_hand$diff <- trajectory_by_hand$patch_nbr - trajectory_by_hand$ring_nbr
trajectory_by_hand$rel <- round(trajectory_by_hand$diff - trajectory_by_hand$diff[trajectory_by_hand$t == -1], 3)
print(trajectory_by_hand[, c("year", "t", "diff", "rel")], row.names = FALSE)
save_picture("c02_06_trajectory_by_hand", function() {
  old <- par(mfrow = c(1, 2)); on.exit(par(old))
  with(trajectory_by_hand, {
    plot(t, patch_nbr, type = "b", pch = 16, ylim = range(c(patch_nbr, ring_nbr)), xlab = "Years since fire", ylab = "NBR",
      main = "Burned patch and unburned ring")
    lines(t, ring_nbr, type = "b", pch = 1, lty = 2)
    abline(v = 0, col = "grey50", lty = 3)
    legend("bottomleft", c("patch (mean)", "ring (median)"), pch = c(16, 1), lty = 1:2, bty = "n")
    plot(t, rel, type = "b", pch = 16, xlab = "Years since fire", ylab = "Relative NBR (rel)", main = "Patch relative to ring and pre-fire year")
    abline(h = 0, lty = 2); abline(v = 0, col = "grey50", lty = 3)
  })
})

# Block 07: Compare with the saved trajectory ----
# What this does: puts your values next to the ones script 03 saved for the same fire.
# Why: it checks your understanding. Small differences are expected: script 03 weights each 30 m pixel by the
#      exact share of it inside the patch, while this walk-through uses whole pixels.
# What you should see: the two rel columns close to each other in every year.
saved <- openxlsx::read.xlsx(tp("outputs/02-recovery/process_data/02_incident_year_trajectory.xlsx"))
saved <- saved[saved$event_id == traj_fire, c("year", "t", "rel")]
comparison <- merge(trajectory_by_hand[, c("year", "t", "rel")], saved, by = c("year", "t"), suffixes = c("_by_hand", "_script_03"))
comparison$rel_script_03 <- round(comparison$rel_script_03, 3)
print(comparison, row.names = FALSE)

# Block 08: Simple averages versus the model ----
# What this does: averages rel over all mapped fires for each year, and sets it beside the model estimate saved
#                 by script 03 (a mixed-effects model with each fire as its own group).
# Why: later years contain fewer and different fires, so a simple average mixes "time since fire" with "which
#      fires happen to be in that year". The model compares every fire with itself.
# What you should see: the number of fires per year falling with t, and the two means side by side.
all_fires <- openxlsx::read.xlsx(tp("outputs/02-recovery/process_data/02_incident_year_trajectory.xlsx"))
model <- jsonlite::read_json(tp("data/derived/results_recovery.json"), simplifyVector = TRUE)$emm
simple <- aggregate(rel ~ t, data = all_fires[all_fires$t %in% model$t, ], FUN = mean)
fires_per_year <- aggregate(rel ~ t, data = all_fires[all_fires$t %in% model$t, ], FUN = length)
means <- data.frame(t = simple$t, fires = fires_per_year$rel, simple_mean = round(simple$rel, 3),
  model_mean = round(model$emmean[match(simple$t, model$t)], 3))
print(means, row.names = FALSE)
save_picture("c02_08_simple_vs_model", function() {
  plot(means$t, means$simple_mean, type = "b", pch = 1, ylim = range(means[, c("simple_mean", "model_mean")]),
    xlab = "Years since fire", ylab = "Relative NBR", main = "Simple average and model estimate")
  lines(means$t, means$model_mean, type = "b", pch = 16, lty = 2)
  abline(h = 0, lty = 3)
  legend("bottomleft", c("simple average", "mixed-model estimate"), pch = c(1, 16), lty = 1:2, bty = "n")
}, width = 1300, height = 900)
