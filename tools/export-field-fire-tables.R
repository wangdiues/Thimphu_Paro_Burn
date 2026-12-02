# Run from the analysis project folder to refresh the tables on the workshop pages.
counts <- openxlsx::read.xlsx("outputs/03-cbi-plan/process_data/fig_01_data.xlsx")
field_timing <- openxlsx::read.xlsx("outputs/03-cbi-plan/process_data/fig_02_data.xlsx")
timing <- do.call(rbind, lapply(split(field_timing$months, field_timing$component), function(x) {
  c(n = length(x), min = min(x), median = median(x), max = max(x))
}))
timing <- data.frame(component = rownames(timing), timing, row.names = NULL)

catalogue <- read.csv("outputs/04-active-fire/afire_largest_catalogue.csv")
catalogue <- catalogue[c("label", "gewog", "dofps_incident", "satellite",
                         "acquisition_btt", "evidence_class", "firms_frp_sum_mw")]
summary <- jsonlite::read_json("data/derived/results_active_fire.json")
active <- summary[c("events_firms_only", "events_matched", "dofps_only", "records_matched",
                    "dofps_records", "firms_events", "fires_kept", "images_shown")]
jsonlite::write_json(list(counts = counts, timing = timing, active = active, catalogue = catalogue),
                     "web/site/src/_data/fieldFireResults.json", auto_unbox = TRUE, pretty = TRUE)
