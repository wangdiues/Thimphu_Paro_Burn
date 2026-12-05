// Card text for Practical 02 (Recovery): A Concept, B Functions used, F What it means, G Check.
// Every number comes from v = scripts/block_looks/p02/values.json, read from outputs/02-recovery by
// scripts/export_teach_values.R. Never type a result here.
const fu = (v, t) => v.followup_n[v.followup_t.indexOf(t)];

export default {
  source: "scripts/03_post_fire_recovery.R",
  outputs: [
    ["outputs/02-recovery/00_data_health.md", "Block 07", "Data-health note: fires, follow-up and what the method can say"],
    ["outputs/02-recovery/figures/", "Blocks 08–09", "Figures 1 to 3 as PNG, PDF and JPG"],
    ["outputs/02-recovery/process_data/", "Blocks 07–11", "The per-fire summary, the data behind every figure, the numbered workbooks and results_recovery.json"],
    ["outputs/02-recovery/report.pdf", "Block 11", "The report, with captions and the data-health note"],
    ["data/derived/results_recovery.json", "Block 11", "Copy of the results for the reporting scripts"],
  ],
  blocks: {
    "01": {
      concept: "<p>This practical follows the burned patches of Practical 01 through the years after the fire. It needs the model packages (<b>lme4</b> for mixed models, <b>emmeans</b> for the yearly means, <b>pbkrtest</b> for their confidence intervals) and the recovery helpers. This block checks them and the project folder, then runs the first lines of the official recovery script.</p>",
      functions: [
        ["source()", "Runs another R file. Here it loads <code>R/burn_workshop.R</code>, the shared helpers and <code>R/recovery.R</code>, which holds the extraction functions."],
        ["burn_start()", "Checks the packages, the project folder and that Practical 01 has written its GeoPackage. Prints <code>Ready.</code> when all is well."],
        ["library()", "Loads a package so its functions can be used: <b>exactextractr</b>, <b>lme4</b>, <b>emmeans</b> and <b>patchwork</b>."],
        ["set.seed()", "Fixes R's random-number generator so that every laptop gets the same result."],
      ],
      meaning: (v) => `<p>Nothing is calculated yet. The look command shows the years of annual NBR the practical will use, ${v.first_year} to ${v.last_nbr_year}, and the eight <code>recovery_</code> helper functions now in memory.</p>`,
      check: "<p>The Console ends with <code>Ready. Official results: outputs/02-recovery</code> and shows no error. If it says the Practical 01 GeoPackage is missing, run Practical 01 first.</p>",
    },
    "02": {
      concept: "<p>Each burned patch is compared with a <b>reference ring</b>: the land 2 to 5 km around the reported fire point, minus every mapped patch (with a 100 m margin). Weather, haze and the season change the patch and the ring alike, so the <i>difference</i> patch minus ring shows what the fire changed. The NBR comes from <b>annual Landsat composites</b>: one cloud-free median value per pixel and year.</p>",
      functions: [
        ["recovery_inputs()", "Lists the input files: the Practical 01 GeoPackage and one annual NBR raster per year, and stops if one is missing."],
        ["recovery_geometry()", "Reads the selected burned patches and the incident points of the mapped fires from the GeoPackage."],
        ["recovery_read_nbr()", "Opens the annual NBR rasters as one multi-layer raster, one layer per year."],
        ["recovery_exclusion()", "Joins all patches, each widened by 100 m, into the zone that the reference rings must avoid."],
      ],
      meaning: (v) => `<p>Practical 01 mapped <b>${v.fires}</b> fires with <b>${v.patches}</b> burned patches; each fire has one incident point. The NBR raster has <b>${v.last_nbr_year - v.first_year + 1}</b> layers, one per year from ${v.first_year} to ${v.last_nbr_year}. In the map, the red outlines are the patches whose NBR will be followed.</p>`,
      check: (v) => `<p>No error. The look command prints <code>fires ${v.fires}</code> and <code>nbr_years ${v.last_nbr_year - v.first_year + 1}</code>, and the map shows the red patches inside the study area.</p>`,
    },
    "03": {
      concept: "<p>For every fire and every year, the script averages the NBR inside the patch and takes the median NBR of the ring. Their difference is compared with the same difference in the <b>year before the fire</b> (year −1). The result, <i>relative NBR</i>, is 0 before the fire; a negative value means the patch is still darker than its surroundings than it was before the fire. Year 0 is the first annual composite after the fire: fires after June count to the next year.</p>",
      functions: [
        ["recovery_year_zero()", "Finds year 0 from the fire date: the same year, or the next year for fires after June."],
        ["recovery_ring()", "Builds the 2–5 km ring around the incident point and removes the excluded zone."],
        ["recovery_extract()", "Extracts the mean patch NBR and the median ring NBR of every year with <b>exactextractr</b>."],
        ["recovery_relative()", "Subtracts the ring from the patch and then the pre-fire difference, giving relative NBR."],
        ["aggregate()", "Counts the fires observed in each year since the fire (<code>FU</code>)."],
      ],
      meaning: (v) => `<p>All ${v.fires} fires have a pre-fire year, but the follow-up shrinks: <b>${fu(v, 0)}</b> fires in year 0, ${fu(v, 2)} in year 2, ${fu(v, 4)} in year 4 and only ${fu(v, v.max_follow)} in year ${v.max_follow}, because recent fires have had less time. Only years with enough fires enter the models: <code>TS</code> holds ${v.years_modelled.join(", ")}. In the plot, nearly every fire drops below 0 in year 0, and the spread stays wide afterwards.</p>`,
      check: (v) => `<p>No error. The look command prints <code>FU</code> with ${v.followup_t.length} rows and <code>TS</code> = ${v.years_modelled.join(" ")}.</p>`,
    },
    "04": {
      concept: "<p>A plain average of each year would be misleading: different fires contribute to different years, so year 4 would be the average of a few old fires only. A <b>linear mixed model</b> gives each fire its own baseline (a <i>random intercept</i>) and estimates one mean per year from all fires together. Each year is then tested against the pre-fire year, with the <b>Holm</b> correction because several years are tested. A second model uses only the fires followed for at least three years (the <i>balanced subset</i>), as a check.</p>",
      functions: [
        ["lmer()", "Fits the linear mixed model <code>rel ~ year + (1 | fire)</code> (package <b>lme4</b>)."],
        ["emmeans()", "Estimates the mean relative NBR of each year with its 95% confidence interval."],
        ["contrast()", "Compares every year with the pre-fire year; <code>adjust = \"holm\"</code> corrects the p-values."],
      ],
      meaning: (v) => `<p>In year 0 the patches fall by <b>${v.drop_year0}</b> in relative NBR (Holm p = ${v.drop_year0_p}). The fall shrinks slowly: ${v.year1_change} in year 1, ${v.year2_change} in year 2 and <b>${v.change_last}</b> in year ${v.last_year} (p = ${v.change_last_p}, ${v.fires_last} fires). The spectral signal of these fires therefore lasts several years. The balanced subset has <b>${v.balanced_n}</b> fires; its means appear as open circles in Figure 1 (Block 07).</p>`,
      check: (v) => `<p>The look command prints the year means with the year-0 mean about −${v.drop_year0}, and <code>length(bal_ids)</code> = ${v.balanced_n}. In the plot the line drops at year 0 and rises slowly, with every interval after the fire below 0.</p>`,
    },
    "05": {
      concept: "<p>Each fire is labelled by its <b>dominant spectral-change class</b>, the class covering most of its area. If the class means something, fires of high spectral change should drop further and stay darker than fires of moderate change. The same model gets a <i>year × class</i> interaction; it runs only if each class has at least three fires, and only up to year 3, where enough fires of both classes remain.</p>",
      functions: [
        ["tapply()", "Counts the fires in each class (<code>ng</code>)."],
        ["lmer()", "Fits the model with a year × class interaction and a random intercept per fire."],
        ["emmeans()", "Estimates the mean of each class in each year."],
        ["contrast()", "Computes high minus moderate in each year, with Holm-adjusted p-values."],
      ],
      meaning: (v) => `<p>${v.moderate_n} fires are mostly moderate and only <b>${v.high_n}</b> mostly high. In year 0 the high-change fires fall <b>${v.class_diff_year0}</b> further than the moderate ones (Holm p = ${v.class_diff_year0_p}). RBR and the annual NBR come from the same kind of measurement, so this shows that the spectral signal is consistent over time; it does not confirm ecological severity independently, which needs field plots (Practical 03).</p>`,
      check: (v) => `<p>No error. The look command prints <code>Moderate ${v.moderate_n}</code> and <code>High ${v.high_n}</code>, then the high-minus-moderate difference for each year.</p>`,
    },
    "06": {
      concept: "<p>The method assumes the reference rings stay stable: if the rings themselves changed a lot, the patch-minus-ring difference would mix fire and regional change. This block measures the ring's own change in each year. It also summarises each fire: its year-0 change, its latest change and whether it first declined at all.</p>",
      functions: [
        ["split()", "Splits the table by year (for the rings) or by fire (for the fire summaries)."],
        ["sd()", "The standard deviation, used for the 95% interval of the ring change."],
        ["do.call()", "Binds the yearly or per-fire results back into one table (<code>RS</code>, <code>INC</code>)."],
      ],
      meaning: (v) => `<p>The rings change by at most <b>${v.ring_max}</b> in any year, small against the ${v.drop_year0} drop of the patches, so the reference is stable. <b>${v.decline_fires}</b> fires declined in year 0; ${v.flat_initial} did not (flat, or no year-0 value). At their latest year, <b>${v.within_latest}</b> fires are back within 0.02 of their pre-fire level.</p>`,
      check: "<p>No error. In the look output every <code>ring_change</code> is close to 0, and the table of <code>initial_change_type</code> is dominated by <code>decline</code>.</p>",
    },
    "07": {
      concept: "<p>From here on every block saves results. Before any figure is drawn, the script starts the output folder and writes a <b>data-health note</b>: how many fires, how long they were followed, and what the method can and cannot say. It also saves the per-fire summary as CSV.</p>",
      functions: [
        ["sci_run()", "Starts the output folder <code>outputs/02-recovery</code>."],
        ["write.csv()", "Saves the per-fire summary as <code>incident_spectral_trajectory_summary.csv</code>."],
        ["data_health()", "Summarises the input tables in the data-health note."],
        ["write_health()", "Writes <code>00_data_health.md</code> with the analyst notes."],
      ],
      meaning: (v) => `<p>The note records the ${v.fires} mapped fires with a pre-fire composite and states plainly that annual NBR describes <b>spectral</b> change only: it says nothing directly about canopy mortality or regeneration.</p>`,
      check: "<p>The Console prints <code>Outputs: ./outputs/02-recovery</code>; the look command prints the first lines of the note.</p>",
    },
    "08": {
      concept: "<p>Figure 1 is the main result: the individual fires as grey lines and the model mean of Block 04 with its 95% interval. Figure 2 shows the class model of Block 05: moderate against high spectral change. Each figure is saved as PNG, PDF and JPG, with its caption and a workbook of the plotted data.</p>",
      functions: [
        ["ggplot()", "Builds each figure layer by layer (package <b>ggplot2</b>)."],
        ["save_fig()", "Saves a figure as PNG, PDF and JPG, its data as a workbook and its caption."],
      ],
      meaning: (v) => `<p>In Figure 1 the mean falls by ${v.drop_year0} in year 0 and is still ${v.change_last} below the pre-fire level in year ${v.last_year}. In Figure 2 the high class drops ${v.class_diff_year0} more than the moderate class in year 0 (Holm p = ${v.class_diff_year0_p}).</p>`,
      check: "<p>Nothing is printed. <code>fig_01</code> and <code>fig_02</code> appear in <code>figures/png/</code>, <code>pdf/</code> and <code>jpg/</code>, with their data workbooks.</p>",
    },
    "09": {
      concept: "<p>Figure 3 shows the two checks on the trajectory: (a) the reference rings' own change from the pre-fire year, which should stay near zero, and (b) how many fires contribute to each year, which shrinks with time since fire.</p>",
      functions: [
        ["ggplot()", "Draws each panel."],
        ["plot_annotation()", "Labels the panels (a) and (b) (package <b>patchwork</b>)."],
        ["save_fig()", "Saves the figure with its caption and data workbook."],
      ],
      meaning: (v) => `<p>The rings change by at most ${v.ring_max} in NBR, so the patch change is not a regional change. The last years rest on few fires (${v.fires_last} in year ${v.last_year}), so their estimates are the least certain.</p>`,
      check: (v) => `<p>Nothing is printed. <code>fig_03</code> appears; <code>figures/png/</code> now holds all ${v.figures} figures.</p>`,
    },
    "10": {
      concept: "<p>The <b>process data</b> are every table behind the figures and the report, saved as numbered Excel workbooks, so anyone can check a number before quoting it.</p>",
      functions: [
        ["write_process()", "Saves a table as a numbered workbook in <code>process_data/</code>."],
      ],
      meaning: (v) => `<p>Eight workbooks are saved, from <code>01_incident_summary</code> to <code>08_reference_ring_stability</code>; with the ${v.figures} figure workbooks, <code>process_data/</code> now holds ${v.process_workbooks} workbooks.</p>`,
      check: "<p>Nothing is printed. The files written are the workbooks <code>01_</code> to <code>08_</code>.</p>",
    },
    "11": {
      concept: "<p>The last analysis step writes the results summary used by later scripts (also copied to <code>data/derived/</code>) and builds the PDF report. It ends by printing the two key tables: the mean of each year and the tests against the pre-fire year.</p>",
      functions: [
        ["write_json_pretty()", "Writes <code>results_recovery.json</code>, every number quoted in the report."],
        ["file.copy()", "Copies the summary and the results to <code>data/derived/</code> for the reporting scripts."],
        ["build_report()", "Builds <code>report.pdf</code> from the figures, captions and data-health note."],
      ],
      meaning: (v) => `<p>The printed tests repeat the headline: a drop of ${v.drop_year0} in year 0 (p &lt; 0.0001) that is still ${v.change_last} in year ${v.last_year} (p = ${v.change_last_p}). These are <b>spectral</b> trajectories: whether canopy or understorey have recovered cannot be judged from NBR alone.</p>`,
      check: "<p>The Console shows the two tables, ending with <code>P value adjustment: holm method</code>. The look command prints the headline numbers from <code>results_recovery.json</code>.</p>",
    },
    "12": {
      concept: "<p>The last block proves that your run reproduced the official results. It reopens the result files written in this session, compares the key numbers with the reference values in <code>R/workshop_benchmarks.csv</code>, and checks that every official output file exists, is not empty and was written now.</p>",
      functions: [
        ["burn_verify()", "Compares your results with the reference and checks every official file; prints PASS or FAIL for each check."],
      ],
      meaning: (v) => `<p>Every row says PASS: your laptop has reproduced the official results, including the ${v.fires} fires, the ${v.balanced_n}-fire balanced subset and the year-0 drop of ${v.drop_year0}.</p>`,
      check: (v) => `<p>The Console ends with <code>All 5 checks and ${v.files_total} official files PASS.</code> If a row says FAIL, restart R and run the practical again from Block 01.</p>`,
    },
  },
  figures: {
    "08": ["fig_01_spectral_trajectory", "fig_02_trajectory_by_class"],
    "09": ["fig_03_reference_and_followup"],
  },
  downloads: {
    "07": [["outputs/02-recovery/00_data_health.md", "data-health note"]],
    "10": ["01_incident_summary", "02_incident_year_trajectory", "03_emm_trajectory", "04_tests_vs_prefire_holm", "05_emm_by_class",
      "06_high_minus_moderate_holm", "07_followup_by_year", "08_reference_ring_stability"].map((f) => [`outputs/02-recovery/process_data/${f}.xlsx`, "process data"]),
    "11": [["outputs/02-recovery/report.pdf", "the report"],
      ["outputs/02-recovery/process_data/results_recovery.json", "every number quoted in the report"]],
  },
};
