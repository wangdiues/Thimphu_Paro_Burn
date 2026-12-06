# Practical 02 | Follow the spectral trajectory after fire | official results in outputs/02-recovery/
# Open forest_fire_thimphu_paro.Rproj first and start a fresh R session (Session > Restart R).
# Run the blocks in order: put the cursor in a block and press Ctrl+Alt+T (Mac: Cmd+Option+T), Run current section.
# From Block 02 on, each block is one section of scripts/03_post_fire_recovery.R, unchanged.
# Read the "What you should see" line of each block and check your Console before moving on.
# This file is written by scripts/make_practical_scripts.py from R/workshop_steps.csv.

# Block 01: Prepare the practical and load the helpers ----
# What this does: checks the packages and the project folder, then runs the first lines of the stage script: it loads the shared and recovery helpers, the model packages, and fixes the random seed.
# Code: R/burn_workshop.R, then scripts/03_post_fire_recovery.R, first lines
# What you should see: "Ready. Official results: outputs/02-recovery".
# How to read it: R/recovery.R holds the extraction functions used in Blocks 02 and 03.
if (!file.exists("R/burn_workshop.R")) stop("Open forest_fire_thimphu_paro.Rproj first, then run Block 01 again.", call. = FALSE)
source("R/burn_workshop.R")
burn_run <- burn_start(2)
source(if (file.exists("R/tp_common.R")) "R/tp_common.R" else "thimphu_paro_burn_severity/R/tp_common.R", local = TRUE)
source(tp("R/recovery.R"), local = TRUE)
source(tp("R/sci_figure.R"), local = TRUE)
suppressPackageStartupMessages({ library(exactextractr); library(lme4); library(emmeans); library(patchwork) })
if (!requireNamespace("pbkrtest", quietly = TRUE)) {
  stop("Install pbkrtest with r_studio_run/00_install_packages.R for Kenward–Roger confidence intervals.", call. = FALSE)
}
set.seed(20261124)
# Workshop: each figure that save_fig() writes also opens in the Plots pane (the saved PNG, exactly as in outputs/).
save_fig_to_file <- save_fig
save_fig <- function(run, plot, n, slug, ...) {
  base <- save_fig_to_file(run, plot, n, slug, ...)
  png_file <- file.path(run$dir, "figures", "png", paste0(base, ".png"))
  if (interactive() && file.exists(png_file)) { grid::grid.newpage(); grid::grid.raster(png::readPNG(png_file)) }
  invisible(base)
}

# Block 02: Read the patches, points and annual NBR ----
# What this does: reads the settings, the burned patches and incident points mapped in Practical 01 and the annual Landsat NBR composites, and builds the zone to exclude from the reference rings.
# Code: scripts/03_post_fire_recovery.R, section "CONFIGURATION"
# What you should see: nothing printed; pat, ip and nbr appear in the Environment pane.
# How to read it: Each fire is compared with a 2-5 km ring around it, outside every mapped patch.
# CONFIGURATION
RC <- CFG$recovery
SLUG <- "02-recovery"
TITLE <- "Post-fire spectral trajectories of mapped burned patches, Paro and Thimphu"
MIN_N <- RC$min_patches_per_point
BAL_MIN_POST <- 3
FLAT <- 0.02
inputs <- recovery_inputs(TP)
geometry <- recovery_geometry(inputs$gpkg)
pat <- geometry$patches
ip <- geometry$points
nbr <- recovery_read_nbr(inputs$annual)
excl <- recovery_exclusion(pat)

# Block 03: Extract the patch-minus-ring NBR of every fire ----
# What this does: extracts, for every mapped fire and year, the patch NBR and the ring NBR and their change from the pre-fire year, then counts the fires observed in each year since the fire.
# Code: scripts/03_post_fire_recovery.R, from the line rows <- list()
# What you should see: nothing printed; D (one row per fire and year) and FU (fires per year) appear in the Environment pane.
# How to read it: Only years with enough fires enter the models (TS).
rows <- list()
for (e in unique(pat$event_id)) {
  pe <- pat[pat$event_id == e, ]
  pt <- ip[ip$event_id == e, ]
  fd <- as.Date(pe$fire_date[1])
  t0 <- recovery_year_zero(fd)
  ring <- recovery_ring(pt, excl)
  annual <- recovery_extract(nbr, st_union(pe), ring, e)
  d <- recovery_relative(annual, t0)
  if (is.null(d)) next
  cls <- c("Low", "Moderate", "High")[which.max(c(sum(pe$low_ha), sum(pe$moderate_ha), sum(pe$high_ha)))]
  d$class <- cls
  d$area_ha <- sum(pe$area_ha)
  d$fire_date <- as.character(fd)
  d$post_years <- max(RECOVERY_YEARS) - t0
  rows[[e]] <- d
}
D <- do.call(rbind, rows)
D <- D[is.finite(D$rel) & D$t >= -RC$years_before & D$t <= RC$years_after, ]
if (length(unique(D$event_id)) < max(2, MIN_N)) {
  stop(sprintf("Only %d mapped incident(s) with usable trajectories. Need at least %d. Run full Practical 01 (without TP_MAX_PAIRS) and check the annual Landsat inputs.",
    length(unique(D$event_id)), max(2, MIN_N)), call. = FALSE)
}
FU <- aggregate(event_id ~ t, D, function(x) length(unique(x))); names(FU)[2] <- "incidents"
TS <- FU$t[FU$incidents >= MIN_N & FU$t != -1]
if (!length(TS)) stop("No comparison year meets the configured minimum number of fires.", call. = FALSE)
Dm <- D[D$t %in% c(-1, TS), ]; Dm$tf <- relevel(factor(Dm$t), ref = "-1")

# Block 04: Model the average trajectory ----
# What this does: fits a linear mixed model of relative NBR by year since fire, with fire as random effect, estimates the mean of each year and tests each year against the pre-fire year (Holm); repeats it on a balanced subset.
# Code: scripts/03_post_fire_recovery.R, section "model 1"
# What you should see: nothing printed; em1 (year means) and ct1 (tests) appear in the Environment pane.
# How to read it: The random effect lets fires with different follow-up lengths enter the same model.
# ---- model 1: trajectory
m1 <- lmer(rel ~ tf + (1 | event_id), data = Dm, REML = TRUE)
year_means <- emmeans(m1, ~ tf, lmer.df = "kenward-roger")
em1 <- as.data.frame(summary(year_means, infer = c(TRUE, FALSE)))
ct1 <- as.data.frame(summary(contrast(year_means, "trt.vs.ctrl", ref = 1), adjust = "holm", infer = c(TRUE, TRUE)))
em1$t <- as.integer(as.character(em1$tf)); ct1$t <- as.integer(levels(Dm$tf)[-1])   # trt.vs.ctrl rows follow the non-reference levels
# balanced subset: incidents with at least BAL_MIN_POST post-fire years, years 0..BAL_MIN_POST-1
bal_ids <- unique(D$event_id[D$post_years >= BAL_MIN_POST])
Db <- D[D$event_id %in% bal_ids & D$t %in% c(-1, 0:(BAL_MIN_POST - 1)), ]; Db$tf <- relevel(factor(Db$t), ref = "-1")
mb <- if (length(bal_ids) >= MIN_N) lmer(rel ~ tf + (1 | event_id), data = Db) else NULL
emb <- if (!is.null(mb)) { x <- as.data.frame(summary(emmeans(mb, ~ tf, lmer.df = "kenward-roger"), infer = c(TRUE, FALSE))); x$t <- as.integer(as.character(x$tf)); x } else NULL

# Block 05: Compare moderate and high spectral change ----
# What this does: fits the same model with a year x class interaction for fires dominated by moderate or high spectral change.
# Code: scripts/03_post_fire_recovery.R, section "model 2"
# What you should see: nothing printed; em2 and ct2 appear in the Environment pane.
# How to read it: The class model runs only when each class has at least three fires.
# ---- model 2: by dominant spectral-change class (moderate vs high)
Dg <- Dm[Dm$class %in% c("Moderate", "High") & Dm$t %in% c(-1, TS[TS <= 3]), ]; Dg$class <- factor(Dg$class, c("Moderate", "High"))
ng <- tapply(Dg$event_id, Dg$class, function(x) length(unique(x)))
m2 <- if (all(!is.na(ng) & ng >= 3)) lmer(rel ~ tf * class + (1 | event_id), data = droplevels(Dg)) else NULL
em2 <- if (!is.null(m2)) { x <- as.data.frame(summary(emmeans(m2, ~ class | tf, lmer.df = "kenward-roger"), infer = c(TRUE, FALSE))); x$t <- as.integer(as.character(x$tf)); x } else NULL
ct2 <- if (!is.null(m2)) as.data.frame(summary(contrast(emmeans(m2, ~ class | tf, lmer.df = "kenward-roger"), "revpairwise"), adjust = "holm", by = NULL, infer = c(TRUE, TRUE))) else NULL

# Block 06: Check the reference rings and follow-up ----
# What this does: checks that the reference rings stay stable and summarises each fire: first-year change and latest change.
# Code: scripts/03_post_fire_recovery.R, section "checks"
# What you should see: nothing printed; RS and INC appear in the Environment pane.
# How to read it: A stable ring shows that the patch change is not a regional change.
# ---- checks
RS <- do.call(rbind, lapply(split(D[D$t %in% c(-1, TS), ], D$t[D$t %in% c(-1, TS)]), function(d) { m <- mean(d$ring_rel, na.rm = TRUE); s <- sd(d$ring_rel, na.rm = TRUE) / sqrt(sum(is.finite(d$ring_rel)))
  data.frame(t = d$t[1], ring_change = m, low = m - 1.96 * s, high = m + 1.96 * s, n = nrow(d)) }))
INC <- do.call(rbind, lapply(split(D, D$event_id), function(d) { p <- d[d$t >= 0, ]; r0 <- p$rel[p$t == 0]; rl <- tail(p$rel, 1)
  data.frame(event_id = d$event_id[1], fire_date = d$fire_date[1], dominant_class = d$class[1], area_ha = d$area_ha[1], post_years_observed = nrow(p),
             change_year0 = if (length(r0)) r0 else NA, latest_year = if (nrow(p)) max(p$year) else NA, change_latest = if (nrow(p)) rl else NA,
             initial_change_type = if (!length(r0)) "no year-0 value" else if (r0 < -FLAT) "decline" else if (r0 > FLAT) "increase" else "flat (|change| <= 0.02)",
             within_0.02_of_prefire_at_latest = if (nrow(p)) abs(rl) <= FLAT else NA) }))

# Block 07: Write the data-health note ----
# What this does: starts the output folder and writes the data-health note, before any figure is drawn.
# Code: scripts/03_post_fire_recovery.R, section "DATA HEALTH"
# What you should see: Outputs: ./outputs/02-recovery; 00_data_health.md and the per-fire summary CSV appear.
# How to read it: The data-health note records how many fires were followed and what the method can say.
# DATA HEALTH
run <- sci_run(SLUG, TITLE, inputs = c(inputs$gpkg, inputs$annual))
summary_file <- file.path(run$dir, "process_data", "incident_spectral_trajectory_summary.csv")
write.csv(INC, summary_file, row.names = FALSE)
data_health(run, D[, c("t", "patch_nbr", "ring_nbr", "rel", "ring_rel", "class")], "Incident-year spectral trajectories")
data_health(run, INC[, c("dominant_class", "area_ha", "post_years_observed", "change_year0", "change_latest", "initial_change_type")], "Incident summaries")
write_health(run, notes = c(
  sprintf("%d mapped incidents with a pre-fire annual composite; follow-up ranges from %d to %d post-fire years (incidents per year in process data).", length(unique(D$event_id)), min(INC$post_years_observed), max(INC$post_years_observed)),
  "Annual Landsat composites are full-year medians that mix seasons; the trajectories describe spectral change only and say nothing directly about canopy mortality, regeneration or structure.",
  "Repeated observations per incident are handled with an incident random intercept; tests against the pre-fire year are Holm-adjusted.",
  "The v1.0 'recovery percentage' is not reported: it is unstable when the year-0 change is near zero and values above 100% do not mean restoration beyond the pre-fire state."))

# Block 08: Draw the trajectory figures (Figures 1-2) ----
# What this does: draws figure 01 (the mean trajectory with its 95% CI) and figure 02 (moderate versus high spectral change).
# Code: scripts/03_post_fire_recovery.R, section "FIGURES"
# What you should see: nothing printed; fig_01 and fig_02 appear in outputs/02-recovery/figures/; each figure also opens in the RStudio Plots pane.
# How to read it: Figure 01 is the main result.
# FIGURES
p1 <- ggplot() + geom_hline(yintercept = 0, linetype = "dashed") +
  geom_line(data = D, aes(t, rel, group = event_id), colour = "#cccccc", linewidth = 0.3) +
  geom_ribbon(data = em1, aes(t, ymin = lower.CL, ymax = upper.CL), fill = "#888888", alpha = 0.35) +
  geom_line(data = em1, aes(t, emmean), linewidth = 0.7) + geom_point(data = em1, aes(t, emmean), size = 1.8) +
  { if (!is.null(emb)) geom_point(data = emb, aes(t + 0.15, emmean), shape = 1, size = 2) } +
  scale_x_continuous(breaks = -RC$years_before:RC$years_after) + labs(x = "Years since fire (0 = first post-fire annual composite)", y = "Change in patch-minus-ring NBR from pre-fire year") + theme_sci()
y0 <- ct1[ct1$t == 0, ]; last_t <- max(TS); yl <- ct1[ct1$t == last_t, ]
save_fig(run, p1, 1, "spectral_trajectory", merge(em1, FU, by = "t"), c(
  sprintf("Post-fire spectral trajectories of mapped burned patches relative to their 2-5 km reference rings, Paro and Thimphu (%d incidents, annual Landsat NBR 2012-2025).", length(unique(D$event_id))),
  sprintf("Grey lines: incidents; black line and band: estimated marginal means with 95%% CI from a linear mixed model with incident random intercept, years with >= %d incidents; open circles: balanced subset of %d incidents with >= %d post-fire years; Holm-adjusted tests against the pre-fire year in process data.",
          MIN_N, length(bal_ids), BAL_MIN_POST),
  sprintf("Relative NBR falls by %.3f in the first post-fire year (Holm %s) and is still %.3f below the pre-fire level in year %d (Holm %s, %d incidents), so the spectral signal of these fires persists for several years; whether canopy or understorey have recovered cannot be judged from NBR alone.",
          abs(y0$estimate), format_p(y0$p.value), abs(yl$estimate), last_t, format_p(yl$p.value), FU$incidents[FU$t == last_t])), size = c(6, 4))

if (!is.null(em2)) {
  p2 <- ggplot(em2, aes(t, emmean, shape = class, linetype = class)) + geom_hline(yintercept = 0, linetype = "dashed", colour = "#888888") +
    geom_errorbar(aes(ymin = lower.CL, ymax = upper.CL), width = 0.15, linewidth = 0.35, position = position_dodge(0.3)) +
    geom_line(linewidth = 0.6, position = position_dodge(0.3)) + geom_point(size = 2, position = position_dodge(0.3)) +
    scale_shape_manual(values = c(Moderate = 1, High = 16), name = "Dominant spectral-change class") + scale_linetype_manual(values = c(Moderate = "dashed", High = "solid"), name = "Dominant spectral-change class") +
    scale_x_continuous(breaks = -1:3) + labs(x = "Years since fire", y = "Change in patch-minus-ring NBR (EMM, 95% CI)") + theme_sci() + theme(legend.position = "bottom")
  c0 <- ct2[ct2$tf == "0", ]
  save_fig(run, p2, 2, "trajectory_by_class", em2, c(
    sprintf("Spectral trajectories of incidents dominated by moderate (n = %d) or high (n = %d) spectral change, Paro and Thimphu.", ng[["Moderate"]], ng[["High"]]),
    "Estimated marginal means and 95% CI from a linear mixed model with year x class interaction and incident random intercept; Holm-adjusted high-minus-moderate contrasts per year in process data.",
    sprintf("In the first post-fire year high-change incidents fall %.3f further than moderate ones (Holm %s); because RBR and the annual NBR share the same spectral basis, this shows temporal consistency of the spectral signal, not independent confirmation of ecological severity.",
            abs(c0$estimate), format_p(c0$p.value))), size = c(6, 4))
}

# Block 09: Draw the reference-ring and follow-up figure (Figure 3) ----
# What this does: draws figure 03: the reference rings' own change and the number of fires contributing each year.
# Code: scripts/03_post_fire_recovery.R, from the line pa <- ggplot(RS
# What you should see: nothing printed; fig_03 appears in outputs/02-recovery/figures/; each figure also opens in the RStudio Plots pane.
# How to read it: A stable ring and shrinking follow-up are the two checks on the trajectory.
pa <- ggplot(RS, aes(t, ring_change)) + geom_hline(yintercept = 0, linetype = "dashed") + geom_errorbar(aes(ymin = low, ymax = high), width = 0.15, linewidth = 0.35) + geom_point(size = 1.8) +
  scale_x_continuous(breaks = RS$t) + labs(x = "Years since fire", y = "Reference-ring NBR change from pre-fire year") + theme_sci()
pb <- ggplot(FU, aes(t, incidents)) + geom_col(fill = "#bbbbbb", colour = "black", linewidth = 0.25, width = 0.7) + geom_hline(yintercept = MIN_N, linetype = "dashed") +
  scale_x_continuous(breaks = FU$t) + labs(x = "Years since fire", y = "Incidents contributing (count)") + theme_sci()
p3 <- pa + pb + plot_annotation(tag_levels = "a", tag_prefix = "(", tag_suffix = ")") & theme(plot.tag = element_text(family = SCI$font, size = 10))
save_fig(run, p3, 3, "reference_and_followup", merge(RS, FU, by = "t", all = TRUE), c(
  "Checks on the trajectory analysis: (a) NBR change of the reference rings themselves; (b) number of incidents contributing in each year since fire.",
  sprintf("(a) mean and 95%% CI of ring NBR change from the pre-fire year; (b) dashed line: minimum of %d incidents for a year to enter the model.", MIN_N),
  sprintf("Ring NBR changes by at most %.3f in any year, small against the %.3f patch decline, so the reference is stable; follow-up falls from %d incidents in year 0 to %d in year %d, which is why the mixed model, not raw yearly means, is used.",
          max(abs(RS$ring_change)), abs(y0$estimate), FU$incidents[FU$t == 0], FU$incidents[FU$t == last_t], last_t)), size = c(7.2, 3.6))

# Block 10: Save the process-data tables ----
# What this does: saves the numbered process-data workbooks: per-fire summary, trajectories, year means, tests, class model, follow-up and ring stability.
# Code: scripts/03_post_fire_recovery.R, from the line write_process(run, INC, "incident_summary")
# What you should see: nothing printed; 01_ to 08_ workbooks appear in outputs/02-recovery/process_data/.
# How to read it: A negative estimate means the burned patch is still darker in NBR than its ring, compared with before the fire.
write_process(run, INC, "incident_summary")
write_process(run, D, "incident_year_trajectory")
write_process(run, em1, "emm_trajectory"); write_process(run, ct1, "tests_vs_prefire_holm")
if (!is.null(em2)) { write_process(run, em2, "emm_by_class"); write_process(run, ct2, "high_minus_moderate_holm") }
write_process(run, FU, "followup_by_year"); write_process(run, RS, "reference_ring_stability")

# Block 11: Save the results summary and the report ----
# What this does: saves the results summary (also copied to data/derived/) and the PDF report, then prints the key tables.
# Code: scripts/03_post_fire_recovery.R, from the line results_file <- file.path
# What you should see: the year means (em1) and the tests against the pre-fire year (ct1).
# How to read it: results_recovery.json holds every number quoted in the report.
results_file <- file.path(run$dir, "process_data", "results_recovery.json")
write_json_pretty(list(n_incidents = length(unique(D$event_id)), years_modelled = TS, followup = FU, emm = em1, tests = ct1, balanced_n = length(bal_ids), emm_balanced = emb,
                       class_n = as.list(ng), emm_class = em2, class_tests = ct2, ring = RS, drop_year0 = y0$estimate, drop_year0_p = y0$p.value,
                       last_year = last_t, change_last = yl$estimate, change_last_p = yl$p.value, flat_initial = sum(INC$initial_change_type != "decline"),
                       within_0.02_latest = sum(INC$within_0.02_of_prefire_at_latest, na.rm = TRUE)), results_file)
if (!all(file.copy(c(summary_file, results_file), tp("data/derived"), overwrite = TRUE))) {
  stop("Could not refresh the recovery files used by reporting scripts in data/derived/.", call. = FALSE)
}
build_report(run, intro = c(
  sprintf("Post-fire spectral trajectories (annual Landsat NBR, patch minus reference ring) of %d mapped incidents in Paro and Thimphu, modelled with incident random effects.", length(unique(D$event_id))),
  "These are spectral trajectories, not measurements of ecological recovery; the class comparison shows temporal consistency of the spectral signal, not independent validation of severity."))
print(em1); print(ct1)

# Block 12: Verify the official outputs ----
# What this does: reopens the result files written in this session and compares the key numbers with the
#   reference results in R/workshop_benchmarks.csv; then checks that every official output file was written now.
# What you should see: one PASS row per check, then "All ... checks and ... official files PASS".
# If a row FAILs: restart R and run the practical again from Block 01.
burn_verify(burn_run)
