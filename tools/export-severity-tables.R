# Export the Practical 1 result tables shown on the Severity page (Interpret) to src/_data/severityResults.json.
# Reads outputs/01-severity/process_data from the package, the same files a participant's Block 03 run writes.
#   Rscript tools/export-severity-tables.R "<path to thimphu_paro_burn_severity>"
args <- commandArgs(TRUE)
pkg <- if (length(args)) args[1] else "../.."
pd <- file.path(pkg, "outputs/01-severity/process_data")
if (!dir.exists(pd)) stop("No outputs/01-severity/process_data in ", pkg)
rd <- function(f) openxlsx::read.xlsx(file.path(pd, f))
pct <- function(x, d = 1) sprintf(paste0("%.", d, "f%%"), 100 * x)
ci <- function(lo, hi) sprintf("%.1f–%.1f%%", 100 * lo, 100 * hi)
num <- function(x, d = 2) formatC(x, format = "f", digits = d, big.mark = ",")
tab <- function(df, file, cols = names(df)) list(file = file, cols = cols, rows = unname(lapply(seq_len(nrow(df)), function(i) unname(as.character(unlist(df[i, ]))))))

out <- list()

# Figure 1: detection outcome of the 53 incidents, by dzongkhag.
f1 <- rd("fig_01_data.xlsx")
st <- table(factor(f1$map_status, c("Mapped", "Not detected", "No imagery")), f1$dzongkhag)
out$fig01 <- tab(data.frame(status = rownames(st), Paro = st[, "Paro"], Thimphu = st[, "Thimphu"], total = rowSums(st)),
  "fig_01_data.xlsx", c("Outcome", "Paro", "Thimphu", "Total"))

# Figure 2: the six largest mapped incidents.
f2 <- rd("fig_02_data.xlsx")
out$fig02 <- tab(data.frame(f2$event_id, f2$sensor, num(f2$reported_area_ha), num(f2$mapped_area_ha), num(f2$low_ha), num(f2$moderate_ha), num(f2$high_ha),
  pct(f2$high_ha / f2$mapped_area_ha, 0)), "fig_02_data.xlsx",
  c("Incident", "Sensor", "Reported (ha)", "Mapped (ha)", "Low (ha)", "Moderate (ha)", "High (ha)", "High share"))

# Mapped area by sensor and by dzongkhag.
t8 <- rd("08_sensor_specific_atlas_totals.xlsx")
out$atlas <- tab(data.frame(t8$map, t8$incidents_mapped, num(t8$unique_ha), num(t8$low_ha), num(t8$moderate_ha), num(t8$high_ha)),
  "08_sensor_specific_atlas_totals.xlsx", c("Map", "Incidents mapped", "Area (ha)", "Low (ha)", "Moderate (ha)", "High (ha)"))
t9 <- rd("09_atlas_by_dzongkhag.xlsx")
out$dzongkhag <- tab(data.frame(t9$dzongkhag, num(t9$unique_ha), num(t9$low_ha), num(t9$moderate_ha), num(t9$high_ha), pct(t9$high_ha / t9$unique_ha, 0)),
  "09_atlas_by_dzongkhag.xlsx", c("Dzongkhag", "Area (ha)", "Low (ha)", "Moderate (ha)", "High (ha)", "High share"))

# Figure 3: candidate rules; those within the 10% ceiling in the selection zones.
f3 <- rd("fig_03_data.xlsx")
f3 <- f3[f3$placebo_selection <= 0.10, ]
f3 <- f3[order(-f3$detection), ]
out$fig03 <- tab(data.frame(sprintf("%.1f", 100 * f3$q), num(f3$min_ha), pct(f3$detection), pct(f3$placebo_selection), pct(f3$placebo_heldout),
  ifelse(f3$q == 0.995 & f3$min_ha == 1, "selected", "")), "fig_03_data.xlsx",
  c("Ring percentile", "Min patch (ha)", "Detection", "Background, selection zones", "Background, held-out zones", ""))

# Figure 4: held-out background detection and thermal evidence.
f4 <- rd("fig_04_data.xlsx")
out$fig04 <- tab(data.frame(ifelse(f4$panel == "a", "Held-out placebo zones", "Incident-sensor pairs"), f4$group, f4$n, f4$k, pct(f4$rate), ci(f4$low, f4$high)),
  "fig_04_data.xlsx", c("Panel", "Group", "n", "Detected", "Rate", "95% CI (Wilson)"))

# Figure 5: detection by reported area and sensor.
f5 <- rd("fig_05_data.xlsx")
out$fig05 <- tab(data.frame(f5$area_class, f5$sensor, f5$n, f5$detected, pct(f5$share), ci(f5$low, f5$high)),
  "fig_05_data.xlsx", c("Reported area", "Sensor", "Pairs", "Detected", "Rate", "95% CI (Wilson)"))

# Figure 6: search radius.
f6 <- rd("fig_06_data.xlsx")
out$fig06 <- tab(data.frame(paste(f6$radius_m, "m"), pct(f6$detection), num(f6$area_ha)), "fig_06_data.xlsx", c("Search radius", "Detection", "Mapped area (ha)"))

# Figure 7: compositing windows.
f7 <- rd("fig_07_data.xlsx")
out$fig07 <- tab(data.frame(f7$config, f7$pairs_available, pct(f7$detection), num(f7$area_ha_sum), pct(f7$high_share, 0), num(f7$jaccard_vs_main), pct(f7$class_agreement_vs_main, 0)),
  "fig_07_data.xlsx", c("Windows", "Pairs", "Detection", "Area (ha)", "High share", "Jaccard vs main", "Same class"))

# Figure 8: Landsat and Sentinel-2 on the incidents both detected.
t7 <- rd("07_sensor_comparison.xlsx")
both <- t7[t7$landsat_detected & t7$sentinel_detected, ]
both <- both[order(-both$jaccard), ]
out$sensors <- tab(data.frame(both$event_id, num(both$landsat_ha), num(both$sentinel_ha), num(both$jaccard)),
  "07_sensor_comparison.xlsx", c("Incident", "Landsat (ha)", "Sentinel-2 (ha)", "Jaccard"))
out$sensors$summary <- list(both = nrow(both), agree = sum(t7$landsat_detected == t7$sentinel_detected), imaged = nrow(t7),
  median_jaccard = sprintf("%.2f", median(both$jaccard)), min_jaccard = sprintf("%.2f", min(both$jaccard)))

# Provisional area under each analysis choice.
t10 <- rd("10_provisional_area_range.xlsx")
out$area_range <- tab(data.frame(t10$choice, num(t10$sum_ha)), "10_provisional_area_range.xlsx", c("Analysis choice", "Mapped area (ha)"))

# Figure 9: land cover of burned 'Non Forest' pixels.
f9 <- rd("fig_09_data.xlsx")
f9 <- f9[order(f9$source, -f9$Freq), ]
out$fig09 <- tab(data.frame(f9$source, f9$class, pct(f9$Freq)), "fig_09_data.xlsx", c("Source", "Class", "Share of pixels"))

# Figure 10: RBR and RdNBR relative to their moderate/high break, by pre-fire NBR.
f10 <- rd("fig_10_data.xlsx")
w <- reshape(f10[, c("pre_bin", "index", "rel.med")], idvar = "pre_bin", timevar = "index", direction = "wide")
out$fig10 <- tab(data.frame(w$pre_bin, sprintf("%.2f", w$rel.med.RBR), sprintf("%.2f", w$rel.med.RdNBR)), "fig_10_data.xlsx",
  c("Pre-fire NBR", "RBR / 283 (median)", "RdNBR / 512 (median)"))

# Figure 11 and the terrain model.
f11 <- rd("fig_11_data.xlsx")
out$fig11 <- tab(data.frame(gsub("_", " ", f11$descriptor), sprintf("%.2f", f11$std_coef), sprintf("%.2f to %.2f", f11$ci_low, f11$ci_high),
  sprintf("%.3f", f11$p_wald), sprintf("%.2f", f11$p_bh)), "fig_11_data.xlsx",
  c("Fuel descriptor", "Standardised coefficient", "95% CI", "p", "p (Benjamini–Hochberg)"))
t14 <- rd("14_terrain_mixed_model.xlsx")
out$terrain <- tab(data.frame(t14$term, sprintf("%.3f", t14$Estimate), sprintf("%.3f", t14[[3]]), sprintf("%.2f", t14$t.value)),
  "14_terrain_mixed_model.xlsx", c("Term", "Estimate", "Std. error", "t"))

dir.create("src/_data", showWarnings = FALSE)
jsonlite::write_json(out, "src/_data/severityResults.json", auto_unbox = TRUE, pretty = TRUE)
message("Wrote src/_data/severityResults.json (", length(out), " tables)")
