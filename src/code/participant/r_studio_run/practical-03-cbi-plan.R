# Practical 03 | Design the CBI field sample | official results in outputs/03-cbi-plan/
# Open forest_fire_thimphu_paro.Rproj first and start a fresh R session (Session > Restart R).
# Run the blocks in order: put the cursor in a block and press Ctrl+Alt+T (Mac: Cmd+Option+T), Run current section.
# From Block 02 on, each block is one section of scripts/04_cbi_field_plan.R, unchanged.
# Read the "What you should see" line of each block and check your Console before moving on.
# This file is written by scripts/make_practical_scripts.py from R/workshop_steps.csv.

# Block 01: Prepare the practical and load the helpers ----
# What this does: checks the packages and the project folder, then runs the first lines of the stage script: it loads the shared helpers and fixes the random seed used to draw the samples.
# Code: R/burn_workshop.R, then scripts/04_cbi_field_plan.R, first lines
# What you should see: "Ready. Official results: outputs/03-cbi-plan".
# How to read it: The seed makes the random samples in Blocks 04 and 05 the same on every laptop.
if (!file.exists("R/burn_workshop.R")) stop("Open forest_fire_thimphu_paro.Rproj first, then run Block 01 again.", call. = FALSE)
source("R/burn_workshop.R")
burn_run <- burn_start(3)
source(if (file.exists("thimphu_paro_burn_severity/R/tp_common.R")) "thimphu_paro_burn_severity/R/tp_common.R" else "R/tp_common.R")
source(tp("R/sci_figure.R")); suppressPackageStartupMessages({ library(patchwork) })
set.seed(20261124)
# Workshop: each figure that save_fig() writes also opens in the Plots pane (the saved PNG, exactly as in outputs/).
save_fig_to_file <- save_fig
save_fig <- function(run, plot, n, slug, ...) {
  base <- save_fig_to_file(run, plot, n, slug, ...)
  png_file <- file.path(run$dir, "figures", "png", paste0(base, ".png"))
  if (interactive() && file.exists(png_file)) { grid::grid.newpage(); grid::grid.raster(png::readPNG(png_file)) }
  invisible(base)
}

# Block 02: Read the mapped fires, slope and walking time ----
# What this does: reads the field-plan settings, empties the output folders, and reads the mapped fires, slope and walking time to the nearest road.
# Code: scripts/04_cbi_field_plan.R, section "CONFIGURATION"
# What you should see: Outputs: ./outputs/03-cbi-plan; ip, slope_all and walk appear in the Environment pane.
# How to read it: Only fires mapped in Practical 01 can be sampled.
# CONFIGURATION
FP <- CFG$field_plan
SLUG <- "03-cbi-plan"
TITLE <- "Field design: CBI calibration plots and independent accuracy sample, Paro and Thimphu"
GP <- tp("data/derived/burn_severity_paro_thimphu.gpkg"); OUT <- tp("data/derived/field_plan")
N_TOTAL <- ceiling(FP$plots_per_class * (1 + FP$reserve_fraction)); SEASON <- as.Date(FP$field_season_start)
unlink(file.path(SCI_OUT_ROOT, SLUG), recursive = TRUE)
run <- sci_run(SLUG, TITLE, inputs = c(GP, tp("data/inputs/x")))
unlink(OUT, recursive = TRUE); dir.create(OUT, showWarnings = FALSE, recursive = TRUE)
ip <- st_read(GP, "incident_points", quiet = TRUE); ip <- ip[ip$map_status == "Mapped", ]; ip$year <- as.integer(substr(ip$start_date_local, 1, 4))
dem <- rast(tp("data/inputs/dem_30m.tif")); slope_all <- terrain(dem, "slope", unit = "degrees"); walk <- rast(tp("data/inputs/walk_time_to_road_h_100m.tif"))
tier <- function(y) ifelse(y %in% FP$priority_years, "1 priority", ifelse(y >= min(FP$priority_years) - 1, "2 acceptable", "3 fallback (older fire)"))
months_since <- function(fd) round(as.numeric(SEASON - as.Date(fd)) / 30.44, 1)

# Block 03: Find suitable pixels in every fire ----
# What this does: checks every pixel of every mapped fire: its class, how many cells of its 3 x 3 window share its class, slope, walking time and distance to the burned area.
# Code: scripts/04_cbi_field_plan.R, from the line cand <- list()
# What you should see: nothing printed; CA (calibration candidates) and AP (accuracy population) appear in the Environment pane.
# How to read it: Calibration plots need near-pure neighbourhoods; the accuracy sample uses every accessible pixel.
cand <- list(); acc_pop <- list()
for (i in seq_len(nrow(ip))) {
  key <- paste(ip$event_id[i], ip$sensor_used[i], sep = "_")
  cl <- rast(tp("data/derived/severity_rasters", paste0(key, "_severity.tif"))); levels(cl) <- NULL; v <- values(cl, mat = FALSE)
  hom <- focal(cl, 3, fun = function(x) if (is.na(x[5])) NA else sum(x == x[5], na.rm = TRUE), expand = FALSE)
  burned <- cl; burned[burned == 0] <- NA; dist_b <- distance(burned)
  sl <- resample(crop(slope_all, ext(cl) + 100), cl, "bilinear"); wk <- resample(crop(walk, ext(cl) + 200), cl, "bilinear")
  d <- data.frame(cell = seq_len(ncell(cl)), cls = v, hom = values(hom, mat = FALSE), dist_burn = values(dist_b, mat = FALSE), slope = values(sl, mat = FALSE), walk_h = values(wk, mat = FALSE))
  xy <- xyFromCell(cl, d$cell); d$x <- xy[, 1]; d$y <- xy[, 2]
  base <- data.frame(event_id = ip$event_id[i], sensor = ip$sensor_used[i], fire_date = ip$start_date_local[i], year = ip$year[i], dzongkhag = ip$dzongkhag[i])
  # (B) accuracy population: every mapped pixel + unburned pixels <= 500 m from patches, accessible (walk <= 2 h)
  a <- d[which(!is.na(d$cls) & d$walk_h <= FP$max_walk_time_h & (d$cls > 0 | d$dist_burn <= FP$unburned_buffer_m[2])), ]
  if (nrow(a)) acc_pop[[key]] <- cbind(base[rep(1, nrow(a)), ], stratum = SEV_LEVELS[a$cls + 1], x = a$x, y = a$y, walk_time_h = a$walk_h, px_ha = prod(res(cl)) / 1e4)
  # (A) calibration candidates
  need <- ifelse(d$cls == 1, FP$min_same_neighbours_low, FP$min_same_neighbours)
  c1 <- d[which(!is.na(d$cls) & d$hom >= need & d$slope <= FP$max_slope_deg & d$walk_h <= FP$max_walk_time_h), ]
  c1 <- c1[which(c1$cls > 0 | (c1$dist_burn >= FP$unburned_buffer_m[1] & c1$dist_burn <= FP$unburned_buffer_m[2])), ]
  if (nrow(c1)) cand[[key]] <- cbind(base[rep(1, nrow(c1)), ], stratum = SEV_LEVELS[c1$cls + 1], x = c1$x, y = c1$y, slope_deg = c1$slope, walk_time_h = c1$walk_h,
                                     neighbourhood_purity = c1$hom / 9, tier = tier(ip$year[i]))
}
CA <- do.call(rbind, cand); AP <- do.call(rbind, acc_pop)
CA$elevation_m <- extract(dem, as.matrix(CA[, c("x", "y")]))[, 1]

# Block 04: Select the CBI calibration plots (A) ----
# What this does: selects the CBI calibration plots (A) class by class: priority fires first, one fire after another, at least the minimum distance apart, primary plots then reserves.
# Code: scripts/04_cbi_field_plan.R, section "(A) calibration"
# What you should see: nothing printed; sel holds the calibration plots.
# How to read it: These plots fit the RBR-CBI relationship; they are not used for accuracy.
# ---- (A) calibration plots: priority tier first, round robin across fires, >= min spacing
sel <- CA[0, ]
far <- function(S, x, y, d) !nrow(S) || all(sqrt((S$x - x)^2 + (S$y - y)^2) >= d)
for (st in SEV_LEVELS) { pool <- CA[CA$stratum == st, ]; pool <- pool[sample(nrow(pool)), ]
  pool <- pool[order(pool$tier, ave(seq_len(nrow(pool)), pool$event_id, FUN = seq_along)), ]; n <- 0
  for (j in seq_len(nrow(pool))) { if (n >= N_TOTAL) break; if (!far(sel, pool$x[j], pool$y[j], FP$min_spacing_m)) next; sel <- rbind(sel, pool[j, ]); n <- n + 1 } }
sel$stratum <- factor(sel$stratum, SEV_LEVELS); sel <- sel[order(sel$stratum, sel$tier), ]
sel$role <- ave(seq_len(nrow(sel)), sel$stratum, FUN = function(i) ifelse(seq_along(i) <= FP$plots_per_class, "primary", "reserve"))
sel$plot_id <- sprintf("CAL-%s-%02d", SEV_SHORT[as.integer(sel$stratum)], ave(seq_len(nrow(sel)), sel$stratum, FUN = seq_along))
sel$months_fire_to_field <- months_since(sel$fire_date); sel$component <- "A calibration"

# Block 05: Draw the accuracy sample (B) ----
# What this does: draws the accuracy sample (B): a stratified random sample with a fixed number per class, and records each point's inclusion probability.
# Code: scripts/04_cbi_field_plan.R, section "(B) probability"
# What you should see: nothing printed; acc holds the accuracy points.
# How to read it: The inclusion probabilities let the accuracy and area estimates be weighted correctly.
# ---- (B) probability accuracy sample: stratified random, fixed n per stratum, inclusion probabilities
NH <- table(factor(AP$stratum, SEV_LEVELS))
acc <- do.call(rbind, lapply(SEV_LEVELS, function(st) { pool <- AP[AP$stratum == st, ]; n <- min(FP$accuracy_sample_per_class, nrow(pool))
  if (!n) return(NULL); s <- pool[sample(nrow(pool), n), ]; s$inclusion_probability <- n / nrow(pool); s$stratum_pixels <- nrow(pool); s$stratum_area_ha <- sum(pool$px_ha); s }))
acc$stratum <- factor(acc$stratum, SEV_LEVELS); acc <- acc[order(acc$stratum), ]
acc$plot_id <- sprintf("ACC-%s-%02d", SEV_SHORT[as.integer(acc$stratum)], ave(seq_len(nrow(acc)), acc$stratum, FUN = seq_along))
acc$months_fire_to_field <- months_since(acc$fire_date); acc$component <- "B accuracy (probability sample)"
acc$too_close_to_other_point_m <- vapply(seq_len(nrow(acc)), function(i) min(sqrt((acc$x[-i] - acc$x[i])^2 + (acc$y[-i] - acc$y[i])^2)), 0)

# Block 06: Save the GPS points, tables and blank forms ----
# What this does: saves both samples as GeoPackage, CSV and GPX, and writes the blank field forms.
# Code: scripts/04_cbi_field_plan.R, section "outputs"
# What you should see: nothing printed; the files appear in data/derived/field_plan/.
# How to read it: The GPX file goes on the GPS; the forms go to the field team.
# ---- outputs
to_sf <- function(d) { s <- st_as_sf(d, coords = c("x", "y"), crs = CRS, remove = FALSE); ll <- st_coordinates(st_transform(s, 4326)); s$longitude <- round(ll[, 1], 6); s$latitude <- round(ll[, 2], 6); s }
sA <- to_sf(sel); sB <- to_sf(acc)
colsA <- c("plot_id", "component", "role", "stratum", "event_id", "fire_date", "months_fire_to_field", "dzongkhag", "sensor", "tier", "longitude", "latitude", "elevation_m", "slope_deg", "walk_time_h", "neighbourhood_purity")
colsB <- c("plot_id", "component", "stratum", "event_id", "fire_date", "months_fire_to_field", "dzongkhag", "sensor", "longitude", "latitude", "walk_time_h", "inclusion_probability", "stratum_pixels", "stratum_area_ha")
gp <- file.path(OUT, "field_design_paro_thimphu.gpkg")
st_write(sA[, colsA], gp, "A_calibration_plots", quiet = TRUE); st_write(sB[, colsB], gp, "B_accuracy_sample", quiet = TRUE, append = TRUE)
write.csv(st_drop_geometry(sA)[, colsA], file.path(OUT, "A_calibration_plots.csv"), row.names = FALSE)
write.csv(st_drop_geometry(sB)[, colsB], file.path(OUT, "B_accuracy_sample.csv"), row.names = FALSE)
gpx <- rbind(st_transform(sA, 4326)[, "plot_id"], st_transform(sB, 4326)[, "plot_id"]); names(gpx)[names(gpx) == "plot_id"] <- "name"
st_write(gpx, file.path(OUT, "field_design_paro_thimphu.gpx"), driver = "GPX", layer = "waypoints", quiet = TRUE, dataset_options = "GPX_USE_EXTENSIONS=NO")
ecol <- c("tree_count_in_plot", "trees_alive", "trees_dead_fire", "crown_scorch_pct", "bark_char_height_m", "regeneration_seedlings_per_m2", "ground_layer_cover_pct",
          "litter_consumed_pct", "duff_consumed_pct", "dominant_species", "stand_structure", "evidence_type_current_or_reconstructed")
formA <- data.frame(observation_id = sA$plot_id, event_id = sA$event_id, sample_date = "", longitude = sA$longitude, latitude = sA$latitude, cbi = "", reference_class = "", observer = "",
                    source_id = "paro_thimphu_cbi_2027", quality_flag = "", planned_stratum = sA$stratum, role = sA$role, months_fire_to_field = sA$months_fire_to_field, gps_error_m = "",
                    A_substrate = "", B_lt1m = "", B_cover_pct = "", C_1to5m = "", C_cover_pct = "", D_5to20m = "", D_cover_pct = "", E_gt20m = "", E_cover_pct = "",
                    understorey_cbi = "", overstorey_cbi = "", photos = "", notes = "")
for (k in ecol) formA[[k]] <- ""
write.csv(formA, file.path(OUT, "A_calibration_form_blank.csv"), row.names = FALSE, na = "")
formB <- data.frame(observation_id = sB$plot_id, longitude = sB$longitude, latitude = sB$latitude, sample_date = "", observer = "", gps_error_m = "",
                    burned_yes_no = "", observed_class_none_low_moderate_high = "", cbi_if_measured = "", confidence_1to3 = "", photos = "", notes = "")
write.csv(formB, file.path(OUT, "B_accuracy_form_blank.csv"), row.names = FALSE, na = "")

# Block 07: Write the data-health note ----
# What this does: writes the data-health note of both samples, before any figure is drawn.
# Code: scripts/04_cbi_field_plan.R, section "DATA HEALTH, FIGURES"
# What you should see: nothing printed; outputs/03-cbi-plan/00_data_health.md appears.
# How to read it: The note lists the plots per class and the months from fire to fieldwork.
# DATA HEALTH, FIGURES
data_health(run, st_drop_geometry(sA)[, c("stratum", "role", "tier", "months_fire_to_field", "slope_deg", "walk_time_h", "neighbourhood_purity")], "(A) calibration plots")
data_health(run, st_drop_geometry(sB)[, c("stratum", "months_fire_to_field", "walk_time_h", "inclusion_probability")], "(B) accuracy sample")
short <- names(which(table(sel$stratum[sel$role == "primary"]) < FP$plots_per_class))
write_health(run, notes = c(
  sprintf("(A) %d calibration plots: %d primary + %d reserve on %d fires; candidates per stratum: %s.", nrow(sel), sum(sel$role == "primary"), sum(sel$role == "reserve"),
          length(unique(sel$event_id)), paste(names(table(CA$stratum)), as.integer(table(CA$stratum)), collapse = ", ")),
  sprintf("(B) %d accuracy points drawn from a population of %d mapped incidents; %d incidents represented in the sample; accessible population per stratum (pixels): %s.", nrow(acc), length(unique(AP$event_id)), length(unique(acc$event_id)), paste(names(NH), as.integer(NH), collapse = ", ")),
  sprintf("Field season assumed to start %s; months from fire to field visit range %.1f-%.1f (A) and %.1f-%.1f (B).", SEASON, min(sel$months_fire_to_field), max(sel$months_fire_to_field),
          min(acc$months_fire_to_field), max(acc$months_fire_to_field)),
  "Calibration plots are chosen in near-pure neighbourhoods and are NOT used for accuracy; accuracy uses only the probability sample, weighted by inclusion probability (Olofsson et al. 2014)."))

# Block 08: Draw the field-design map (Figure 1) ----
# What this does: draws figure 01: the map of the calibration plots and the accuracy points.
# Code: scripts/04_cbi_field_plan.R, from the line dz <- study_dzongkhags()
# What you should see: nothing printed; fig_01 appears in outputs/03-cbi-plan/figures/; each figure also opens in the RStudio Plots pane.
# How to read it: The two samples are kept separate: calibration fits the model, the accuracy sample tests the map.
dz <- study_dzongkhags()
both <- rbind(data.frame(st_drop_geometry(sA)[, c("x", "y", "stratum")], component = paste0("A calibration (", sel$role, ")")), data.frame(st_drop_geometry(sB)[, c("x", "y", "stratum")], component = "B accuracy"))
p1 <- ggplot() + geom_sf(data = dz, fill = NA, colour = "black", linewidth = 0.5) +
  geom_point(data = both, aes(x, y, colour = stratum, shape = component), size = 1.3) +
  scale_colour_manual(values = SEV_COLS |> replace(1, "#555555"), name = "Stratum", guide = guide_legend(order = 1)) +   # fixed legend order (else ggplot2 may swap them between sessions)
  scale_shape_manual(values = c(`A calibration (primary)` = 16, `A calibration (reserve)` = 1, `B accuracy` = 4), name = NULL, guide = guide_legend(order = 2)) +
  ggspatial::annotation_scale(location = "bl", text_family = SCI$font, height = unit(0.15, "cm")) + theme_sci_map() + theme(legend.position = "right")
save_fig(run, p1, 1, "field_design_map", as.data.frame(table(component = both$component, stratum = both$stratum)), c(
  sprintf("Field design for Paro and Thimphu: (A) %d CBI calibration plots (%d primary, %d reserve) and (B) %d points of an independent probability sample for map accuracy.",
          nrow(sel), sum(sel$role == "primary"), sum(sel$role == "reserve"), nrow(acc)),
  sprintf("(A) stratified by provisional spectral-change class in near-pure neighbourhoods, slope <= %d deg, walk <= %g h, >= %d m apart, priority fires first; (B) stratified random over all mapped incident windows within %g h walk, no purity filter, inclusion probabilities recorded.",
          FP$max_slope_deg, FP$max_walk_time_h, FP$min_spacing_m, FP$max_walk_time_h),
  "Keeping the two samples separate lets the RBR-CBI thresholds be fitted on (A) and their map accuracy and error-adjusted area be estimated without bias from (B)."), size = c(6.5, 5.6))

# Block 09: Draw the time from fire to fieldwork (Figure 2) ----
# What this does: draws figure 02: the months between each sampled fire and the field season.
# Code: scripts/04_cbi_field_plan.R, from the line mt <- rbind(
# What you should see: nothing printed; fig_02 appears in outputs/03-cbi-plan/figures/; each figure also opens in the RStudio Plots pane.
# How to read it: CBI is best measured in the season after the fire; the elapsed time is recorded for every plot.
mt <- rbind(data.frame(component = "A calibration", months = sel$months_fire_to_field), data.frame(component = "B accuracy", months = acc$months_fire_to_field))
p2 <- ggplot(mt, aes(months)) + geom_histogram(binwidth = 3, fill = "#bbbbbb", colour = "black", linewidth = 0.25, boundary = 0) + facet_wrap(~ component, ncol = 1, scales = "free_y") +
  geom_vline(xintercept = c(9, 12), linetype = "dashed") + labs(x = sprintf("Months from fire to field season start (%s)", format(SEASON, "%d %b %Y")), y = "Plots (count)") + theme_sci()
save_fig(run, p2, 2, "months_fire_to_field", mt, c(
  "Elapsed time between each sampled fire and the planned field season, by sample component.",
  "Months from the DoFPS reported start date to the assumed start of fieldwork; dashed lines mark the 9-12 month extended-assessment window of Key & Benson (2006).",
  sprintf("Calibration plots fall %.1f-%.1f months after their fires, so %s; the elapsed time of every plot is recorded and will enter the RBR-CBI model as a covariate.",
          min(sel$months_fire_to_field), max(sel$months_fire_to_field),
          ifelse(max(sel$months_fire_to_field) > 15 | min(sel$months_fire_to_field) < 6, "not all match the ideal extended-assessment timing", "they match the extended-assessment timing"))), size = c(5.5, 4))

# Block 10: Save the tables, results and report ----
# What this does: saves the plot lists as workbooks, the results summary and the PDF report.
# Code: scripts/04_cbi_field_plan.R, from the line write_process(run, st_drop
# What you should see: two tables: calibration plots by class and role, then accuracy points by class.
# How to read it: Each class should have its full number of primary plots; a short class is listed in the results summary.
write_process(run, st_drop_geometry(sA)[, colsA], "A_calibration_plots"); write_process(run, st_drop_geometry(sB)[, colsB], "B_accuracy_sample")
write_process(run, as.data.frame(table(event_id = sel$event_id, stratum = sel$stratum, role = sel$role)) |> subset(Freq > 0), "A_plots_per_fire")
write_json_pretty(list(n_A = nrow(sel), n_A_primary = sum(sel$role == "primary"), n_A_reserve = sum(sel$role == "reserve"), n_A_fires = length(unique(sel$event_id)),
                       A_per_stratum = as.list(table(sel$stratum)), A_fire_years = sort(unique(sel$year)), A_months = range(sel$months_fire_to_field),
                       n_B = nrow(acc), n_B_incidents = length(unique(acc$event_id)), B_per_stratum = as.list(table(acc$stratum)), B_months = range(acc$months_fire_to_field),
                       field_season_start = as.character(SEASON), short_strata = short), tp("data/derived/results_field_plan.json"))
build_report(run, intro = c(
  sprintf("Two-component field design: (A) %d CBI calibration plots (%d primary + %d reserve, %d fires) and (B) %d-point independent probability sample for map accuracy and error-adjusted area.",
          nrow(sel), sum(sel$role == "primary"), sum(sel$role == "reserve"), length(unique(sel$event_id)), nrow(acc)),
  "See docs/CBI_FIELD_PROTOCOL.md for objectives, measurements and analysis."))
print(table(sel$stratum, sel$role)); print(table(acc$stratum))

# Block 11: Verify the official outputs ----
# What this does: reopens the result files written in this session and compares the key numbers with the
#   reference results in R/workshop_benchmarks.csv; then checks that every official output file was written now.
# What you should see: one PASS row per check, then "All ... checks and ... official files PASS".
# If a row FAILs: restart R and run the practical again from Block 01.
burn_verify(burn_run)
