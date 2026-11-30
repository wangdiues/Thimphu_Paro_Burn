# Concepts 01 | Follow one real fire through the detection steps of scripts/02_severity_mapping.R
# Run before practical 01. Open forest_fire_thimphu_paro.Rproj first, then run one block at a time (Ctrl+Enter).
# Every number and picture comes from the project's own data, prepared with the same code as script 02
# (the helper functions in r_studio_run/00_setup.R are copied from that script). Nothing is downloaded or changed.

# Block 01: Check the packages ----
# What this does: checks that R can load terra, sf and jsonlite.
# Why: these three read the satellite rasters, the fire locations and the settings.
# What you should see: "Packages are ready."
packages <- c("jsonlite", "terra", "sf")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Install the missing packages first: install.packages(c(\"",
    paste(packages[!ready], collapse = "\", \""), "\"))", call. = FALSE)
}
message("Packages are ready.")

# Block 02: Find the project and load the analysis helpers ----
# What this does: finds the project folder and loads the helper functions that prepare one fire exactly as script 02 does.
# Why: you will look inside the analysis step by step without running the whole 15-minute script.
# What you should see: "Project folder: ...", then "Training fire: DOFPS_2025_ID317 (sentinel)".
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
save_picture <- function(name, draw, width = 1800, height = 700) {
  file <- file.path(picture_folder, paste0(name, ".png"))
  grDevices::png(file, width = width, height = height, res = 150)
  tryCatch(draw(), finally = grDevices::dev.off())
  if (interactive()) draw()
  message("Picture saved: teaching_outputs/concepts/", basename(file))
}
message("Training fire: ", EXAMPLE, " (", SENSOR, ")")

# Block 03: The fire record ----
# What this does: prints what DoFPS reported for the training fire.
# Why: the reported point, date and area are the starting point of the whole analysis.
# What you should see: one row with dzongkhag Thimphu, the start date in January 2025 and the reported area in ha.
incidents <- read.csv(tp("data/inputs/dofps_incidents_paro_thimphu.csv"), stringsAsFactors = FALSE)
fire <- incidents[incidents$event_id == EXAMPLE, ]
print(fire[, c("event_id", "dzongkhag", "gewog", "forest_type", "fire_cause", "start_date_local",
  "reported_area_ha", "longitude", "latitude")], row.names = FALSE)

# Block 04: Prepare the before and after composites ----
# What this does: reads the season-matched "before" composite and the 90-day "after" composite for this fire
#                 and puts both on the same 20 m grid, exactly as script 02 does.
# Why: change can only be measured when both images cover the same pixels.
# What you should see: the dates and number of images in each window, and the grid size in pixels.
P <- example()
cat(sprintf("Before: %s to %s (%d images)\nAfter:  %s to %s (%d images)\n",
  P$pre$start, P$pre$end, P$pre$n_images, P$post$start, P$post$end, P$post$n_images))
cat(sprintf("Grid: %d rows x %d columns of %g m pixels (%.2f ha each)\n",
  nrow(P$g), ncol(P$g), res(P$g)[1], P$px_ha))

# Block 05: NBR before, after and the change ----
# What this does: compares NBR near the reported point with NBR in the unburned ring, before and after the fire,
#                 and maps NBR before, NBR after and dNBR = before - after.
# Why: burning lowers NBR; dNBR shows where it dropped. The ring shows how much it changed without fire.
# What you should see: NBR near the point falls much more than in the ring, and a bright dNBR area around the cross.
near <- P$V$dist <= 500
ring_zone <- P$V$dist >= 2000 & P$V$dist <= 5000
nbr_table <- data.frame(
  zone = c("within 500 m of the reported point", "ring 2-5 km away"),
  nbr_before = round(c(median(P$V$pre[near], na.rm = TRUE), median(P$V$pre[ring_zone], na.rm = TRUE)), 3),
  nbr_after = round(c(median(P$V$post[near], na.rm = TRUE), median(P$V$post[ring_zone], na.rm = TRUE)), 3))
nbr_table$dnbr <- nbr_table$nbr_before - nbr_table$nbr_after
print(nbr_table, row.names = FALSE)
save_picture("c01_05_nbr_before_after", function() {
  old <- par(mfrow = c(1, 3)); on.exit(par(old))
  plot(P$pre$nbr, main = "NBR before", range = c(-0.3, 0.7), fill_range = TRUE); plot(P$pt, add = TRUE, pch = 3, cex = 2)
  plot(P$post$nbr, main = "NBR after", range = c(-0.3, 0.7), fill_range = TRUE); plot(P$pt, add = TRUE, pch = 3, cex = 2)
  plot(P$g - P$post$nbr, main = "dNBR = before - after", range = c(-0.3, 0.6), fill_range = TRUE); plot(P$pt, add = TRUE, pch = 3, cex = 2)
})

# Block 06: Masks for non-vegetated ground and terrain shadow ----
# What this does: computes the sun position at the satellite overpass, the illumination of every slope (cos i),
#                 and which pixels are usable (vegetated before the fire and not in deep shadow).
# Why: bare ground cannot burn and deep shadow distorts reflectance, so these pixels would give false signals.
# What you should see: the sun elevation, the share of masked pixels among those with data, and two maps.
cat(sprintf("Sun at the overpass (10:30): elevation %.1f deg, azimuth %.0f deg\n", P$sun[["elevation"]], P$sun[["azimuth"]]))
has_data <- is.finite(P$V$dnbr) & is.finite(P$V$pre)   # pixels inside the image footprint (the corners are empty)
cat(sprintf("Pixels with data: %s. Of these: not vegetated %.0f%%, deep shadow %.0f%%, usable %.0f%%\n",
  format(sum(has_data), big.mark = ","), 100 * mean(!(P$V$veg[has_data] %in% TRUE)),
  100 * mean(!(P$V$lit[has_data] %in% TRUE)), 100 * mean(P$usable[has_data])))
cat(sprintf("Within 500 m: usable %.0f%%\n", 100 * mean(P$usable[near])))
save_picture("c01_06_masks", function() {
  old <- par(mfrow = c(1, 2)); on.exit(par(old))
  plot(P$cosi, main = "Illumination cos(i): sunlit high, shadow low")
  plot(setValues(P$g, ifelse(P$usable, 1, 0)), main = "Usable pixels", col = c("grey80", "darkgreen"), type = "classes",
    levels = c("masked", "usable"))
}, width = 1500)

# Block 07: Remove the offset and compute RBR ----
# What this does: takes the median dNBR of usable ring pixels as the offset, subtracts it, and computes RBR.
# Why: weather, season and image quality shift the whole scene a little; the unburned ring measures that shift.
# What you should see: the number of ring pixels, the offset, and median dNBR, corrected dNBR and RBR within 500 m.
inside <- near & P$usable
cat(sprintf("Usable ring pixels: %s\n", format(sum(P$ring), big.mark = ",")))
cat(sprintf("Offset (median ring dNBR): %.3f   spread (IQR): %.3f\n", P$off, IQR(P$V$dnbr[P$ring])))
cat(sprintf("Within 500 m: median dNBR %.3f -> corrected %.3f -> RBR %.0f\n",
  median(P$V$dnbr[inside]), median(P$V$dnbr_c[inside]), median(P$V$rbr[inside])))

# Block 08: The detection threshold ----
# What this does: sets the threshold at the 99.5th percentile of ring RBR (the rule chosen with placebo zones)
#                 and counts candidate pixels above it; draws ring RBR and RBR near the point as histograms.
# Why: only 0.5% of unburned ring pixels exceed this value by chance, so pixels above it are unlikely to be noise.
# What you should see: the threshold, the number of candidate pixels, and two histograms with the threshold line.
rule <- RES()
threshold <- unname(quantile(P$V$rbr[P$ring], rule$rule_q))
candidate <- P$usable & P$V$dnbr_c >= SV$unburned_low_dnbr_x1000 / 1000 & P$V$rbr >= threshold
cat(sprintf("Rule: %.1f percentile of ring RBR, patches of at least %g ha\n", 100 * rule$rule_q, rule$rule_min_ha))
cat(sprintf("Threshold RBR: %.0f   candidate pixels: %s\n", threshold, format(sum(candidate), big.mark = ",")))
save_picture("c01_08_threshold", function() {
  old <- par(mfrow = c(1, 2)); on.exit(par(old))
  hist(P$V$rbr[P$ring], breaks = 80, main = "RBR in the unburned ring", xlab = "RBR", col = "grey75", border = NA)
  abline(v = threshold, lwd = 2, lty = 2)
  hist(P$V$rbr[inside], breaks = 80, main = "RBR within 500 m of the point", xlab = "RBR", col = "grey45", border = NA)
  abline(v = threshold, lwd = 2, lty = 2)
}, width = 1600)

# Block 09: From candidate pixels to a mapped fire ----
# What this does: groups candidates into patches, keeps patches of at least 1 ha that touch the 500 m search zone,
#                 grows them into connected pixels above a lower threshold, and labels the spectral-change classes.
# Why: single noisy pixels are dropped, while a real burn scar forms a large connected patch near the reported point.
# What you should see: each step's count or area, the class areas in ha, and three maps from candidates to classes.
before_growth <- detect(P, rule$rule_q, rule$rule_min_ha, grow = FALSE)
after_growth <- detect(P, rule$rule_q, rule$rule_min_ha, grow = TRUE)
grow_threshold <- unname(quantile(P$V$rbr[P$ring], SV$grow_quantile))
cat(sprintf("Patches of candidates: %d, of which at least %g ha: %d\n",
  length(unique(na.omit(before_growth$pv))), rule$rule_min_ha, length(before_growth$big)))
cat(sprintf("Kept (touching the 500 m zone): %d patch(es), %.1f ha\n", length(before_growth$keep), sum(before_growth$inpatch) * P$px_ha))
cat(sprintf("After growth above RBR %.0f: %.1f ha\n", grow_threshold, sum(after_growth$inpatch) * P$px_ha))
classes <- cut(P$V$rbr[after_growth$inpatch], c(-Inf, SV$rbr_low_moderate, SV$rbr_moderate_high, Inf),
  labels = SEV_SHORT[-1], right = FALSE)
print(round(table(classes) * P$px_ha, 1))
class_map <- rep(NA_integer_, nrow(P$V)); class_map[P$usable] <- 0L; class_map[after_growth$inpatch] <- as.integer(classes)
zoom <- ext(crds(P$pt)[1] - 2500, crds(P$pt)[1] + 2500, crds(P$pt)[2] - 2500, crds(P$pt)[2] + 2500)   # 5 x 5 km around the point
save_picture("c01_09_detection_steps", function() {
  old <- par(mfrow = c(1, 3)); on.exit(par(old))
  plot(crop(setValues(P$g, ifelse(candidate, 1, 0)), zoom), main = "Candidate pixels", col = c("white", "black"), legend = FALSE)
  plot(P$pt, add = TRUE, pch = 3, cex = 2, col = "red")
  plot(crop(setValues(P$g, ifelse(before_growth$inpatch, 1, 0)), zoom), main = "Kept patch (before growth)",
    col = c("white", "darkred"), legend = FALSE)
  plot(P$pt, add = TRUE, pch = 3, cex = 2)
  plot(crop(setValues(P$g, class_map), zoom), main = "Classes after growth", col = unname(SEV_COLS), type = "classes",
    levels = SEV_SHORT, legend = "bottomright")
  plot(P$pt, add = TRUE, pch = 3, cex = 2)
})

# Block 10: Check against the saved result and the thermal evidence ----
# What this does: reads the area script 02 saved for this fire and counts independent thermal evidence
#                 (FIRMS active fire, MODIS burned area) within 1 km, 10 days before to 30 days after the fire.
# Why: your step-by-step result should match the full analysis, and a second independent source should agree.
# What you should see: the saved mapped area (close to the area after growth in Block 09) and the thermal counts.
metrics <- read.csv(tp("data/derived/incident_sensor_metrics.csv"))
saved <- metrics[metrics$event_id == EXAMPLE & metrics$sensor == SENSOR,
  c("event_id", "sensor", "detected", "mapped_area_ha", "low_ha", "moderate_ha", "high_ha", "reported_area_ha")]
print(saved, row.names = FALSE)
fire_date <- as.Date(fire$start_date_local)
xy <- crds(P$pt)
firms <- read.csv(tp("data/inputs/validation/firms_points.csv")); firms$date <- as.Date(firms$date)
mcd <- read.csv(tp("data/inputs/validation/mcd64a1_burned_pixels.csv")); mcd$date <- as.Date(mcd$date)
nearby <- function(d) d$date >= fire_date - TH$days_before & d$date <= fire_date + TH$days_after &
  sqrt((d$x - xy[1])^2 + (d$y - xy[2])^2) <= TH$radius_m
cat(sprintf("FIRMS active-fire detections: %d   MODIS MCD64A1 burned pixels: %d\n", sum(nearby(firms)), sum(nearby(mcd))))
