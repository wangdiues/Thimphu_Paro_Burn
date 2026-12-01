# Practical 02 | Part A. Open the supplied .Rproj and run each block with Ctrl+Enter.
# Continue in the same R session with r_studio_run/practical-02-recovery.R.

# Block 01: Check the packages ----
# What this does: checks the R packages for Parts A to C.
# Why: spatial extraction, modelling, plots and Excel export use different packages.
# What you should see: Packages are ready.
# Check your work: If a package is missing, run 00_install_packages.R, then repeat this block.
packages <- c("jsonlite", "terra", "sf", "exactextractr", "ggplot2", "openxlsx",
  "lme4", "emmeans", "pbkrtest", "patchwork", "systemfonts", "ragg", "png")
ready <- vapply(packages, requireNamespace, logical(1), quietly = TRUE)
if (!all(ready)) {
  stop("Run r_studio_run/00_install_packages.R. Missing: ",
    paste(packages[!ready], collapse = ", "), call. = FALSE)
}
message("Packages are ready.")

# Block 02: Open the project and load the helpers ----
# What this does: loads the recovery functions and reads the configured fire ID.
# Why: the single-fire exercise and the full analysis need the same extraction rules.
# What you should see: The project folder and the configured fire ID.
# Check your work: The project folder contains the .Rproj, config/, R/ and data/.
if (!file.exists("config/settings.json") || !file.exists("R/recovery.R")) {
  stop("Open the supplied .Rproj in RStudio and run from the project root.", call. = FALSE)
}
source("R/recovery.R", local = TRUE)
training <- jsonlite::read_json("config/training_examples.json")
fire_id <- training$trajectory_event
message("Project folder: ", getwd(), "\nTrajectory fire: ", fire_id)

# Block 03: Examine the reported fire ----
# What this does: finds the training fire in the original DoFPS incident records.
# Why: the report supplies the location and date used to align the annual observations.
# What you should see: One row for DOFPS_2021_R00034, reported on 20 December 2021.
# Check your work: Year 0 is 2022 under the July–December rule.
records_file <- "data/inputs/dofps_incidents_paro_thimphu.csv"
if (!file.exists(records_file)) stop("Re-extract the supplied incident records: ", records_file, call. = FALSE)
records <- read.csv(records_file)
fire <- records[records$event_id == fire_id, ]
if (nrow(fire) != 1L) stop("Expected one DoFPS incident record for ", fire_id, call. = FALSE)
fire_date <- as.Date(fire$start_date_local)
year0 <- recovery_year_zero(fire_date)
print(fire[c("event_id", "dzongkhag", "start_date_local", "reported_area_ha")])
message("Year 0: ", year0)

# Block 04: Extract the mapped burned patch ----
# What this does: reads the Practical 01 GeoPackage and combines all patch polygons for this fire.
# Why: the mapped footprint defines where to calculate patch NBR.
# What you should see: A patch area in hectares.
# Check your work: The patch area is positive and the GeoPackage has both required layers.
inputs <- recovery_inputs()
geometry <- recovery_geometry(inputs$gpkg)
patches <- geometry$patches[geometry$patches$event_id == fire_id, ]
point <- geometry$points[geometry$points$event_id == fire_id, ]
if (!nrow(patches) || nrow(point) != 1L) {
  stop("Training fire missing from Practical 01 maps. Run full scripts/02_severity_mapping.R.", call. = FALSE)
}
stopifnot(all(as.Date(patches$fire_date) == fire_date))
patch <- sf::st_union(patches)
message("Mapped area (ha): ", round(sum(patches$area_ha), 1))

# Block 05: Construct the unburned reference ring ----
# What this does: draws the 2–5 km ring and removes all mapped patches plus 100 m.
# Why: the nearby ring provides a context for annual changes in the imagery.
# What you should see: Positive ring area and a plot showing the patch, point and ring.
# Check your work: The ring surrounds the reported point and lies outside the exclusion.
exclusion <- recovery_exclusion(geometry$patches)
ring <- recovery_ring(point, exclusion)
stopifnot(!all(sf::st_is_empty(ring)))
message("Ring area (ha): ", round(sum(as.numeric(sf::st_area(ring))) / 1e4))
if (interactive()) {
  plot(ring, col = "grey85", main = "Reference ring and mapped fire")
  plot(patch, add = TRUE, col = "firebrick")
  plot(sf::st_geometry(point), add = TRUE, pch = 16)
}

# Block 06: Extract annual Landsat NBR ----
# What this does: reads and rescales the annual rasters and extracts the patch mean and ring median.
# Why: the same calendar-year imagery measures both parts of the landscape.
# What you should see: A table with one row per annual composite from 2012 through 2025.
# Check your work: Finite NBR values are between −1 and 1. Missing observations can appear as NA or NaN.
nbr <- recovery_read_nbr(inputs$annual)
annual <- recovery_extract(nbr, patch, ring, fire_id)
print(annual, row.names = FALSE)

# Block 07: Calculate relative NBR ----
# What this does: subtracts the ring each year, then subtracts the baseline-year difference.
# Why: this expresses each year's patch-to-ring contrast relative to its starting value.
# What you should see: The columns t, diff and rel. The row at t = −1 has rel = 0.
# Check your work: Work out patch minus ring minus baseline difference for one year before proceeding.
individual <- recovery_relative(annual, year0)
if (is.null(individual)) stop("Training fire has no valid baseline extraction.", call. = FALSE)
print(individual[c("year", "t", "diff", "rel")], row.names = FALSE)

# Block 08: Plot the individual fire trajectory ----
# What this does: draws annual patch and ring NBR alongside relative NBR.
# Why: the two panels show where the relative trajectory comes from.
# What you should see: Two panels in the Plots pane, with year 0 marked.
# Check your work: Find the zero baseline and trace the first post-fire observations.
patch_plot <- ggplot2::ggplot(individual, ggplot2::aes(t)) +
  ggplot2::geom_vline(xintercept = 0, linetype = "dotted") +
  ggplot2::geom_line(ggplot2::aes(y = patch_nbr, linetype = "Patch mean")) +
  ggplot2::geom_line(ggplot2::aes(y = ring_nbr, linetype = "Ring median")) +
  ggplot2::labs(x = "Years since fire", y = "NBR", linetype = NULL) +
  ggplot2::theme_bw() + ggplot2::theme(legend.position = "bottom")
relative_plot <- ggplot2::ggplot(individual, ggplot2::aes(t, rel)) +
  ggplot2::geom_hline(yintercept = 0, linetype = "dashed") +
  ggplot2::geom_vline(xintercept = 0, linetype = "dotted") +
  ggplot2::geom_line() + ggplot2::geom_point() +
  ggplot2::labs(x = "Years since fire", y = "Relative NBR") + ggplot2::theme_bw()
individual_plot <- patchwork::wrap_plots(patch_plot, relative_plot)
if (interactive()) print(individual_plot)
