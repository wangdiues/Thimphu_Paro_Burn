# Practical 02 | Run from the open RStudio project after completing Practical 01.
# Block 01 runs the training-fire analysis when needed.

# Block 01: Check the inputs for all fires ----
# What this does: prepares the training-fire results if needed and checks the annual imagery and Practical 01 layers.
# Why: the full analysis needs the reported points and mapped patches for every eligible incident.
# What you should see: The number of annual composites and the GeoPackage path.
# Check your work: Complete full Practical 01 if the GeoPackage is missing or came from a demonstration run.
if (!exists("individual_plot")) source("r_studio_run/concepts-02-trajectory.R", local = TRUE)
inputs <- recovery_inputs()
message(length(inputs$annual), " annual rasters and ", inputs$gpkg)

# Block 02: Run the complete recovery analysis ----
# What this does: runs script 03 from imagery and Practical 01 geometry in a separate R environment.
# Why: the trajectories, model fits and statistical outputs must come from this run.
# What you should see: Progress, followed by the model estimates and Holm-adjusted tests.
# Check your work: Wait for "Full recovery analysis complete." Record any model warnings.
analysis <- new.env()
source("scripts/03_post_fire_recovery.R", local = analysis)
message("Full recovery analysis complete.")

# Block 03: Examine the multi-fire trajectories ----
# What this does: inspects incident-year observations and counts the distinct fires contributing each year.
# Why: available observations vary with incident date and imagery coverage.
# What you should see: A sample of the incident-year table and an annual count table.
# Check your work: Each incident-year pair is unique. Compare the counts at t = 0 and the latest years.
trajectory <- analysis$D
followup <- analysis$FU
print(head(trajectory[c("event_id", "year", "t", "patch_nbr", "ring_nbr", "rel")]))
print(followup, row.names = FALSE)

# Block 04: Examine the mixed-effects model ----
# What this does: shows the overall fit with year as a factor and a random intercept per incident.
# Why: repeated observations from the same fire are statistically related.
# What you should see: The fixed effects, variance components and model sample size.
# Check your work: Find event_id under random effects and check whether the fit reports convergence or singularity warnings.
model <- analysis$m1
print(summary(model))

# Block 05: Examine estimated marginal means and tests ----
# What this does: retrieves the estimates and Holm contrasts produced with emmeans in script 03.
# Why: the model gives an estimated mean and uncertainty for each supported year.
# What you should see: Model estimates with confidence bounds and a separate table of tests against t = −1.
# Check your work: Check that the reported year levels are supported by the counts from Block 03.
estimates <- analysis$em1
tests <- analysis$ct1
print(estimates, row.names = FALSE)
print(tests, row.names = FALSE)

# Block 06: Display the overall recovery trajectories ----
# What this does: displays the full analysis figure.
# Why: individual paths and the model interval show different aspects of the variation.
# What you should see: Grey fire trajectories, a fitted mean with a 95% band, and open circles if the balanced fit is available.
# Check your work: Find the zero line and the last year with a fitted mean. Some grey lines may extend farther.
overall_plot <- analysis$p1
if (interactive()) print(overall_plot)

# Block 07: Compare the training fire with the full analysis ----
# What this does: lines up the training fire's values for the years included in the multi-fire table.
# Why: this checks consistency between the two runs and shows the effect of the reporting window.
# What you should see: One row per shared calendar year and a difference close to zero.
# Check your work: Account for extra years in Part A using the time window and valid-data rules from Learn.
training_rows <- trajectory[trajectory$event_id == fire_id, c("year", "rel")]
comparison <- merge(individual[c("year", "t", "rel")], training_rows, by = "year",
  suffixes = c("_individual", "_full"))
comparison$delta <- comparison$rel_individual - comparison$rel_full
print(comparison, row.names = FALSE)

# Block 08: Compare simple averages with model estimates ----
# What this does: places the arithmetic annual average beside the model estimate.
# Why: an arithmetic mean simply averages the fires available in that year, and the mix can change.
# What you should see: Year, number of fires, simple mean and model mean. Unsupported model years show NA.
# Check your work: Compare a well-sampled year with a later one. Explain the role of the random intercept.
simple <- aggregate(rel ~ t, trajectory, mean)
names(simple)[2] <- "simple_mean"
mean_comparison <- merge(followup, simple, by = "t")
mean_comparison$model_mean <- estimates$emmean[match(mean_comparison$t, estimates$t)]
print(mean_comparison, row.names = FALSE)

# Block 09: Examine differences among fires ----
# What this does: summarises the first post-fire change and length of follow-up for individual fires.
# Why: the average trajectory can hide fires with different responses or incomplete records.
# What you should see: Counts of initial response types and a table of incidents with different follow-up.
# Check your work: Find a fire with a different initial response from the training example and compare its grey line.
incident_summary <- analysis$INC
print(table(incident_summary$initial_change_type))
print(head(incident_summary[order(incident_summary$post_years_observed),
  c("event_id", "change_year0", "change_latest", "post_years_observed")]))

# Block 10: Generate your own outputs ----
# What this does: saves the data, estimates, sample sizes, workbook and figures from this session.
# Why: each plot and conclusion should be traceable to its own data and model output.
# What you should see: The paths to outputs/02-recovery/process_data and outputs/02-recovery/figures.
# Check your work: Open both PNGs and check the names of the workbook sheets.
output_dir <- analysis$run$dir
process_dir <- file.path(output_dir, "process_data")
figure_dir <- file.path(output_dir, "figures")
dir.create(process_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(figure_dir, recursive = TRUE, showWarnings = FALSE)
write.csv(individual, file.path(process_dir, "individual_trajectory.csv"), row.names = FALSE)
write.csv(trajectory, file.path(process_dir, "multi_fire_trajectory.csv"), row.names = FALSE)
tables <- list(model_estimates = estimates, followup_by_year = followup,
  holm_tests = tests, ring_stability = analysis$RS)
for (name in names(tables)) {
  write.csv(tables[[name]], file.path(process_dir, paste0(name, ".csv")), row.names = FALSE)
}
figure_files <- file.path(figure_dir, c("individual_trajectory.png", "overall_trajectory.png"))
ggplot2::ggsave(figure_files[1], individual_plot, width = 10, height = 4, dpi = 180, device = ragg::agg_png)
ggplot2::ggsave(figure_files[2], overall_plot, width = 8, height = 5, dpi = 180, device = ragg::agg_png)
openxlsx::write.xlsx(c(list(individual = individual, multi_fire = trajectory), tables,
  list(incident_summary = incident_summary, means_comparison = mean_comparison)),
  file.path(process_dir, "recovery_results.xlsx"), overwrite = TRUE)
message("Tables and workbook: ", process_dir, "\nFigures: ", figure_dir)

# Block 11: Verify your results ----
# What this does: checks raw-data calculations, follow-up counts, intervals and any frozen benchmarks supplied.
# Why: internal consistency and comparison with a separately archived run answer different questions.
# What you should see: A report marking each check PASS, DIFFERS or UNAVAILABLE.
# Check your work: Investigate flagged rows. Read the two PNGs and match year 0 and the final fitted year to the tables.
source("R/recovery_verify.R", local = TRUE)
verification <- verify_recovery(individual, patch, ring, nbr, exclusion, point,
  trajectory, followup, estimates, comparison, figure_files)
print(verification, row.names = FALSE)
verification_file <- file.path(process_dir, "verification.csv")
write.csv(verification, verification_file, row.names = FALSE)
if (any(verification$status == "DIFFERS")) warning("Some recovery checks differ. Inspect ", verification_file, ".", call. = FALSE)
