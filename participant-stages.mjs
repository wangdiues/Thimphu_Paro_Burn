// The six stages of pages 2-5: 1 Understand, 2 Learn, 3 Execute, 4 Generate, 5 Verify, 6 Interpret.
// Everything here comes from the package: parameters from config/settings.json, functions from the scripts,
// implications and limitations from the manuscript's Discussion and Conclusions (docs/manuscript/manuscript.md).
// Also: the teaching notes of the two blocks added to every practical (Block 10 Generate, Block 11 Verify).

const checkFn = ["check <- function(what, yours, reference, tolerance = 1e-6) { ... }",
  "A small function that puts your value and the reference value side by side and writes MATCH when they differ by no more than the tolerance, otherwise DIFFERS."];
const rbindNote = (n) => ["verification <- rbind(...)", `rbind() stacks the ${n} one-row checks into one table, printed and saved as CSV.`];
const allMatch = ["message(\"All \", nrow(verification), \" checks match the reference results.\")",
  "all() is TRUE only when every row matches; the message tells you which case you are in, and otherwise how many rows differ."];
const figNote = ["tryCatch(draw_result(), finally = grDevices::dev.off())", "Draws the Block 09 figure into the PNG file; finally closes the file even if drawing fails."];
const xlsxNote = (sheets) => ["openxlsx::write.xlsx(list(...), workbook_file, overwrite = TRUE)",
  `Writes one Excel workbook with one sheet per table in the list (${sheets}); overwrite = TRUE replaces an earlier copy.`];

export const stages = {
  p1: {
    verifyConcept: "10",
    // The page outline (Severity): each Understand heading lists the concept-note sections it shows (participant-data/concepts.md).
    outline: {
      understand: [
        ["Background and objectives", ["1-1", "1-3"]],
        ["Forest fire and spectral response", ["1-2", "2-1"]],
        ["Satellite remote sensing concepts", ["2-2"]],
        ["NBR and NDVI", ["2-4"]],
        ["dNBR, RBR and RdNBR", ["2-5", "2-7", "2-8"]],
        ["Background change and reference rings", ["2-6"]],
        ["Vegetation and terrain masks", ["2-9"]],
        ["Image compositing and time windows", ["2-3", "2-10"]],
        ["Burned-patch detection principles", ["3-1"]],
        ["Detection thresholds and placebo testing", ["3-2", "3-3"]],
        ["Statistical concepts and assumptions", ["3-4", "3-5", "3-6"]],
      ],
      sources: ["4-1", "4-2", "4-4", "4-5"],
      settings: ["4-7"],
      formats: [
        ["DoFPS fire records", "CSV table", "points (longitude, latitude)", "one row per reported fire"],
        ["Satellite composites", "GeoTIFF raster", "20 m Sentinel-2 (0.04 ha), 30 m Landsat (0.09 ha)", "bands NBR and NDVI (× 10,000) and the number of valid observations"],
        ["Composite metadata", "JSON", "–", "window dates, number of images, the date and ID of every image used"],
        ["Incident–sensor metrics", "CSV table", "–", "91 rows: one per fire and sensor"],
        ["Result summary and settings", "JSON", "–", "the detection rule, placebo rates, coverage counts; all analysis settings"],
        ["Spectral-change class maps", "GeoTIFF raster", "same as the composite", "one per detected fire and sensor; four classes"],
      ],
      crs: [
        "The DoFPS records give each fire as longitude and latitude in degrees (WGS 84, EPSG:4326), the system used by GPS receivers.",
        "Every raster and every distance calculation uses <b>DRUKREF 03 / Bhutan National Grid (EPSG:5266)</b>, a projected system in metres. Distances such as the 500 m search radius and the 2–5 km reference ring, and areas in hectares, are only correct in metres.",
        "The fire points are therefore projected from EPSG:4326 to EPSG:5266 before they meet the rasters. The setting is <code>crs</code> in <code>config/settings.json</code>; the project notes that it is the parent project's working CRS, not an institutionally approved one.",
      ],
      workflow: ["DoFPS fire point", "Before and after composites", "NBR and dNBR", "Masks", "Remove ring offset", "RBR", "Threshold", "Patches ≥ 1 ha within 500 m", "Spectral-change classes", "Placebo and thermal checks"],
      partA: [
        ["Load packages and project", ["01", "02"]],
        ["Examine the fire record", ["03"]],
        ["Prepare satellite composites", ["04"]],
        ["Calculate NBR and dNBR", ["05"]],
        ["Apply masks", ["06"]],
        ["Correct background offset and calculate RBR", ["07"]],
        ["Apply detection threshold", ["08"]],
        ["Map the detected fire", ["09"]],
      ],
      partB: [
        ["Load the prepared datasets", ["01", "02", "03", "04", "05", "06"]],
        ["Examine the data", ["07"]],
        ["Calculate detection rates", ["08"]],
        ["Compare Landsat and Sentinel-2", ["xA"]],
        ["Examine fire-size relationships", ["xB"]],
        ["Visualise the results", ["09"]],
      ],
      extras: {
        xA: {
          number: "A", title: "Compare Landsat and Sentinel-2 on the same fires",
          concept: "Most fires were analysed with both satellites. Putting the two results for each fire side by side shows whether the sensors agree that there was a fire, and whether they map it at the same size. Disagreement is information: it shows how much the result depends on the sensor.",
          what: "Joins the Landsat and Sentinel-2 rows of each fire, counts where the two sensors agree, and lists the mapped area of the fires both detected.",
          why: "The manuscript reports the two sensors separately because they delineate the same fires differently.",
          code: "# Extra A: Compare Landsat and Sentinel-2 on the same fires\nlandsat <- pairs[pairs$sensor == \"landsat\", c(\"event_id\", \"detected\", \"mapped_area_ha\")]\nsentinel <- pairs[pairs$sensor == \"sentinel\", c(\"event_id\", \"detected\", \"mapped_area_ha\")]\nboth_sensors <- merge(landsat, sentinel, by = \"event_id\", suffixes = c(\"_landsat\", \"_sentinel\"))\nprint(table(landsat = both_sensors$detected_landsat, sentinel = both_sensors$detected_sentinel))\nmapped_by_both <- subset(both_sensors, detected_landsat & detected_sentinel)\nprint(mapped_by_both[, c(\"event_id\", \"mapped_area_ha_landsat\", \"mapped_area_ha_sentinel\")], row.names = FALSE)",
          lines: [
            ["pairs[pairs$sensor == \"landsat\", c(...)]", "Square brackets pick rows (here, the Landsat rows) and columns (three of them) from the table."],
            ["merge(landsat, sentinel, by = \"event_id\", suffixes = ...)", "Joins the two tables on the fire ID, giving one row per fire with a Landsat and a Sentinel-2 column for each variable."],
            ["table(landsat = ..., sentinel = ...)", "A 2 × 2 cross-table: the diagonal counts fires where the sensors agree."],
            ["subset(both_sensors, detected_landsat & detected_sentinel)", "Keeps the fires both sensors detected; & means AND."],
          ],
          see: "a 2 × 2 table (24 neither, 17 both, 4 only one sensor), then 17 fires with their Landsat and Sentinel-2 areas.",
          console: "       sentinel\nlandsat FALSE TRUE\n  FALSE    24    3\n  TRUE      1   17\n          event_id mapped_area_ha_landsat mapped_area_ha_sentinel\n DOFPS_2019_R00015                 307.53                  297.24\n DOFPS_2021_R00022                   9.63                   10.04\n DOFPS_2021_R00032                  35.55                    8.12\n DOFPS_2021_R00034                 217.08                  217.04\n DOFPS_2022_R00035                   1.53                    1.48\n  DOFPS_2023_ID209                   9.45                    9.72\n   DOFPS_2023_ID87                 111.06                  121.84\n  DOFPS_2024_ID184                  12.60                   13.48\n  DOFPS_2024_ID258                  35.55                   36.04\n  DOFPS_2024_ID260                  20.07                   33.36\n  DOFPS_2025_ID289                   1.71                    1.48\n  DOFPS_2025_ID295                  32.76                   31.64\n  DOFPS_2025_ID317                 144.36                  153.24\n  DOFPS_2025_ID341                  12.51                   14.16\n  DOFPS_2025_ID351                  31.59                   92.20\n  DOFPS_2025_ID359                  77.04                   95.00\n  DOFPS_2025_ID372                   6.57                    7.44",
          out: "The sensors agree on 41 of the 45 fires imaged by both (91%): 24 neither detected and 17 both detected. For most of the 17, the two areas are close, but DOFPS_2021_R00032 (35.6 vs 8.1 ha) and DOFPS_2025_ID351 (31.6 vs 92.2 ha) differ several-fold. The full analysis also compares the patch outlines: their median overlap (Jaccard) is 0.77, shown in the figure below.",
          fig: ["p01_fig_08_area_agreement.png", "01-severity/08"],
        },
        xB: {
          number: "B", title: "Detection rate by reported fire size",
          concept: "A 20 m pixel covers 0.04 ha and the detection rule needs a patch of at least 1 ha, so small fires are hard to see from space. Grouping the fires by their reported area shows how strongly detection depends on fire size.",
          what: "Puts every fire into one of three size classes by its DoFPS reported area and calculates the detection rate for each class and sensor.",
          why: "Fire size is the strongest control on detection; it tells managers which fires satellite maps can and cannot replace field reports for.",
          code: "# Extra B: Detection rate by reported fire size\npairs$size_class <- cut(pairs$reported_area_ha, breaks = c(0, 1, 10, Inf), right = FALSE,\n  labels = c(\"under 1 ha\", \"1-10 ha\", \"10 ha or more\"))\nprint(table(size = pairs$size_class, sensor = pairs$sensor))\nsize_rates <- aggregate(detected ~ size_class + sensor, data = pairs, FUN = function(x) round(100 * mean(x), 1))\nprint(size_rates, row.names = FALSE)",
          lines: [
            ["cut(pairs$reported_area_ha, breaks = c(0, 1, 10, Inf), right = FALSE, labels = ...)", "cut() turns a number into a class. breaks are the class limits; right = FALSE puts exactly 1 ha and 10 ha in the larger class; Inf is infinity."],
            ["table(size = ..., sensor = ...)", "How many fire–sensor pairs fall in each size class: check the group sizes before reading the rates."],
            ["aggregate(detected ~ size_class + sensor, ..., FUN = function(x) round(100 * mean(x), 1))", "The detection rate in per cent for every combination of size class and sensor."],
          ],
          see: "a table of pairs per size class, then the detection rate: about 13–17% under 1 ha and 92% at 10 ha or more.",
          console: "               sensor\nsize            landsat sentinel\n  under 1 ha         24       24\n  1-10 ha             9        8\n  10 ha or more      13       13\n    size_class   sensor detected\n    under 1 ha  landsat     12.5\n       1-10 ha  landsat     33.3\n 10 ha or more  landsat     92.3\n    under 1 ha sentinel     16.7\n       1-10 ha sentinel     50.0\n 10 ha or more sentinel     92.3",
          out: "Detection rises steeply with fire size: 12.5% (Landsat) and 16.7% (Sentinel-2) of fires reported under 1 ha, 33–50% at 1–10 ha, and 92.3% for both sensors at 10 ha or more. Half of the pairs are fires under 1 ha, which is why the overall rate is only about 42%. The class sizes are small (8–24 pairs), so treat the middle class with care.",
          fig: null,   // figure 5 is shown under Interpret, Detection performance
        },
      },
      generate: [
        ["Calculate mapped area", "mapped_ha <- sum(...)", "the area of all classes except No detected change"],
        ["Calculate area by spectral-change class", "terra::freq(change_map) × pixel_ha", "the area_by_class table"],
        ["Generate statistics and tables", "results, area_by_class", "detection rate by sensor; area by class"],
        ["Produce maps and figures", "draw_result()", "the class map of the training fire"],
        ["Export CSV and Excel files", "write.csv(), openxlsx::write.xlsx()", "01-severity.csv, 01-severity.xlsx"],
        ["Save GeoTIFF and PNG outputs", "terra::writeRaster(), grDevices::png()", "01-severity_map.tif, 01-severity.png"],
      ],
      verify: [
        ["Check mapped area", "Training fire, mapped area (ha)"],
        ["Check individual spectral-change classes", "Training fire, low / moderate / high spectral change (ha)"],
        ["Check detection rates", "Detection rate, all 91 pairs (%)"],
      ],
    },
    assumptions: [
      "The season-matched before composite (the same 90 days one year earlier) differs from the after composite only through the fire and background change.",
      "The unburned ring 2–5 km from the reported point had the same background change (season, moisture, imaging) as the fire area, so its median dNBR is the offset to remove.",
      "Pixels that were not vegetated before the fire (NDVI below 0.2) or lay in deep terrain shadow (cos i below 0.15) cannot be trusted and are masked.",
      "Placebo zones near reported fires had no fire; in reality some may hold unreported burns, so their rate is background detection, not a false-positive rate.",
      "The RBR class breaks from western North American forests (Parks et al. 2018) are used provisionally; they are not calibrated for Bhutan.",
    ],
    parameters: [
      ["Before window", "same 90 days, one year before the fire", "season-matched composite (preM)"],
      ["After window", "90 days after the fire", "main post-fire composite (p90); 30 and 60 days and an extended window as sensitivity"],
      ["Reference ring", "2,000–5,000 m", "unburned background around the reported point; its median dNBR is the offset"],
      ["Search radius", "500 m", "a kept patch must touch this zone around the reported point"],
      ["Candidate threshold", "99.5th percentile of ring RBR", "chosen from 95, 97.5, 99 and 99.5"],
      ["Minimum patch", "1 ha", "chosen from 0.1, 0.25, 0.5, 1 and 2 ha"],
      ["Rule constraint", "≤ 10% background detection", "in the selection placebo zones"],
      ["Patch growth", "dNBR_c ≥ 0.100 and RBR ≥ ring 95th percentile", "hysteresis: connected pixels added to a detected patch"],
      ["Vegetation mask", "pre-fire NDVI ≥ 0.2", "keeps pixels that were vegetated"],
      ["Terrain mask", "cos i ≥ 0.15", "removes deep shadow at the 10:30 overpass"],
      ["Class breaks", "RBR 116 and 283", "low / moderate / high spectral change (Parks et al. 2018)"],
      ["Placebo bands", "1.5–2.5, 2.5–3.5, 3.5–4.5 km; 8 zones each", "rule chosen on half of the third band, judged on the rest"],
      ["Thermal evidence", "≤ 1,000 m; 10 days before to 30 after", "FIRMS or MCD64A1 near the point"],
      ["Pixel size", "20 m Sentinel-2, 30 m Landsat", "0.04 ha and 0.09 ha per pixel"],
    ],
    functions: [
      ["read.csv(), jsonlite::read_json()", "base R, jsonlite", "read the tables, the settings and the result summaries"],
      ["terra::rast()", "terra", "opens a GeoTIFF (composite or class map) as a raster with its projection"],
      ["terra::crop(), terra::ext()", "terra", "cut the rasters to the area around the fire"],
      ["median(), IQR(), quantile()", "base R", "the ring offset, its spread, and the 99.5th-percentile threshold"],
      ["detect()", "project helper (r_studio_run/00_setup.R)", "candidate pixels → patches ≥ minimum area touching the search zone, optionally grown; the same steps as scripts/02"],
      ["aggregate(), table()", "base R", "detection rate per sensor; counts of pairs"],
      ["terra::freq(), terra::res()", "terra", "pixels per class and pixel size, giving area in hectares"],
      ["terra::plot()", "terra", "draws the class map"],
      ["terra::writeRaster(), openxlsx::write.xlsx(), write.csv(), grDevices::png()", "terra, openxlsx, base R", "save the map, workbook, table and figure"],
    ],
    files: [
      ["teaching_outputs/concepts/*.png", "PNG", "the Step 1 pictures of the training fire: NBR before and after, masks, threshold, detection steps"],
      ["teaching_outputs/01-severity.csv", "CSV", "detection rate by sensor"],
      ["teaching_outputs/01-severity.xlsx", "Excel", "sheets detection_by_sensor and area_by_class"],
      ["teaching_outputs/01-severity_map.tif", "GeoTIFF", "spectral-change classes of the training fire, Bhutan National Grid, 20 m"],
      ["teaching_outputs/01-severity.png", "PNG", "your map of the training fire"],
      ["teaching_outputs/01-severity_verify.csv", "CSV", "your checks against the reference results (Block 11)"],
    ],
    implications: [
      "Compare fires between years only with season-matched composites; other windows change the mapped patches substantially.",
      "Report Landsat and Sentinel-2 estimates separately instead of one combined total; the two sensors delineate the same fires differently.",
      "Satellite totals undercount small surface fires: most fires reported under 1 ha are not detected, so field reports remain the record for them.",
      "Record GPS perimeters for fires above about 1 ha: a single coordinate error removed the largest reported fire (405 ha) from this test.",
      "Use the Low, Moderate and High classes as spectral change for planning field visits, not as ecological severity, until Bhutan CBI plots calibrate them.",
    ],
    limitations: [
      "Detection is not field-validated: placebo zones may hold unreported burns and thermal products miss small surface fires; event-level accuracy against field perimeters is the missing test.",
      "The nearby-zone evaluation does not establish how the rule performs on new incidents.",
      "Mapped area depends on the analysis choices: 851–1,485 ha across alternatives, and no error-adjusted estimate until the accuracy sample is measured.",
      "The detection rate of 42% is conditional on fires that entered the DoFPS record with usable coordinates, which may favour accessible fires.",
    ],
  },
  p3: {
    verifyConcept: null,
    assumptions: [
      "A calibration plot in a homogeneous neighbourhood represents its pixel's class, even with GPS and pixel misalignment.",
      "The CBI measured at the visit reflects the fire's effects; this weakens as time since fire grows.",
      "Sample B is a stratified random sample with a known inclusion probability for every point.",
      "Points within 2 hours' walk and on slopes up to 40° can be reached safely.",
    ],
    parameters: [
      ["Calibration plots per class", "20 primary + 5 reserve (25%)", "sample A: 100 plots in four classes"],
      ["Accuracy points per class", "50", "sample B: 200 points, stratified random"],
      ["Maximum walking time", "2 h", "from the nearest road"],
      ["Maximum slope", "40°", "safety"],
      ["Minimum spacing", "90 m", "between plots"],
      ["Same-class neighbours", "≥ 7 of 8 (≥ 5 for Low)", "homogeneous neighbourhood for calibration plots"],
      ["Unburned buffer", "100–500 m", "No-change stratum around the patches"],
      ["Priority fire year", "2025", "recent fires first"],
      ["Field season start", "15 January 2027", "used for months from fire to field"],
    ],
    functions: [
      ["terra::rast(), terra::focal()", "terra", "the class map and, for each pixel, how many neighbours share its class (Step 1)"],
      ["read.csv(), jsonlite::read_json()", "base R, jsonlite", "read the two samples and the design summary"],
      ["table(), merge(), unique()", "base R", "points per class and role; one row per stratum"],
      ["1 / inclusion_probability, tapply()", "base R", "design weights and their sum within each class"],
      ["sf::st_as_sf(), sf::st_write()", "sf", "turn coordinates into map points and save them as a GeoPackage"],
      ["barplot()", "base R", "the two samples side by side"],
      ["openxlsx::write.xlsx(), write.csv(), grDevices::png()", "openxlsx, base R", "save the workbook, table and figure"],
    ],
    files: [
      ["teaching_outputs/concepts/*.png", "PNG", "the Step 1 picture of the calibration plots on one fire's class map"],
      ["teaching_outputs/03-cbi-plan.csv", "CSV", "design weight of each class"],
      ["teaching_outputs/03-cbi-plan.xlsx", "Excel", "sheets design_weights and points_per_class"],
      ["teaching_outputs/03-cbi-plan_points.gpkg", "GeoPackage", "all 300 planned points with sample, class and walking time (opens in QGIS or a field app)"],
      ["teaching_outputs/03-cbi-plan.png", "PNG", "your chart of the two samples"],
      ["teaching_outputs/03-cbi-plan_verify.csv", "CSV", "your checks against the reference design (Block 11)"],
    ],
    implications: [
      "Keep the two samples apart: calibration plots set Bhutan-specific class breaks; only the probability sample can give map accuracy and an error-adjusted burned area.",
      "Visit the most recent fires first: at a January 2027 visit, calibration plots are 13–24 months and accuracy points up to 95 months after fire.",
      "For new fires, record CBI at a fixed time after the fire, so that initial effects are not confused with current condition.",
    ],
    limitations: [
      "The accuracy frame joins incident pixels, including repeated locations and mixed 20 m and 30 m cells, rather than unique land units; a common-grid frame is needed before unique-area accuracy estimation.",
      "One accuracy point coincides with a calibration plot and seven lie within 30 m of one.",
      "Current condition at the visit cannot supply unqualified labels of initial fire effects for older fires.",
    ],
  },
  p4: {
    verifyConcept: null,
    assumptions: [
      "FIRMS detections within 1.5 km and 2 days of each other belong to one fire event.",
      "A DoFPS record within 3 km and within its reported dates is the same fire as the FIRMS event.",
      "Smoke in true colour and flames in SWIR, judged by eye, show a fire burning.",
      "A FIRMS-only event is a possible unrecorded fire; not every one is a vegetation fire.",
    ],
    parameters: [
      ["FIRMS period", "2017–2026", "MODIS (1 km) and VIIRS (375 m) detections"],
      ["Event grouping", "≤ 1.5 km and ≤ 2 days", "detections chained into one event"],
      ["Record matching", "≤ 3 km, within the reported dates", "FIRMS event ↔ DoFPS record"],
      ["Images searched", "Sentinel-2 L1C, Landsat 8/9 TOA", "every overpass during the largest events"],
      ["SWIR screen", "Schroeder et al. (2016) test", "flags possible flame pixels before visual checking"],
      ["Rule for keeping a fire", "an image shows smoke or flames", "otherwise skipped and the next largest tried"],
    ],
    functions: [
      ["read.csv(), jsonlite::read_json()", "base R, jsonlite", "read the events, the image catalogue and the counts"],
      ["sf::st_read(), sf::st_as_sf(), sf::st_transform()", "sf", "detections as map points in the right projection (Step 1)"],
      ["table(), aggregate()", "base R", "events by record; detections per event"],
      ["png::readPNG(), rasterImage()", "png, base R", "show the satellite image of the fire burning (Step 1)"],
      ["barplot()", "base R", "total fire radiative power per fire"],
      ["sf::st_write(), openxlsx::write.xlsx(), write.csv(), grDevices::png()", "sf, openxlsx, base R", "save the map layer, workbook, table and figure"],
    ],
    files: [
      ["teaching_outputs/concepts/*.png", "PNG", "the Step 1 map of one event's detections and the DoFPS report"],
      ["teaching_outputs/04-active-fire.csv", "CSV", "the images of fires seen burning"],
      ["teaching_outputs/04-active-fire.xlsx", "Excel", "sheets fires_seen_burning and events_by_record"],
      ["teaching_outputs/04-active-fire_events.gpkg", "GeoPackage", "the 172 located events with their record (opens in QGIS)"],
      ["teaching_outputs/04-active-fire.png", "PNG", "your FRP chart"],
      ["teaching_outputs/04-active-fire_verify.csv", "CSV", "your checks against the reference results (Block 11)"],
    ],
    implications: [
      "Cross-check DoFPS records against FIRMS each fire season and correct coordinates before analysis.",
      "Record GPS perimeters for fires above about 1 ha, so that a satellite map can be matched to the right record.",
      "Use FIRMS-only events as a list of places to check: three of the eight largest fires seen burning had no DoFPS record, and remote fires such as the Soe valley fire may be missed.",
    ],
    limitations: [
      "The images were judged by one interpreter, and only fires with a usable overpass during burning could be shown.",
      "Not every FIRMS-only event is a vegetation fire, and the size of the unrecorded fraction is not estimated.",
      "Thermal products miss small surface fires, so the DoFPS-only records are not all errors.",
    ],
  },
};

// Teaching notes of the new Blocks 10 and 11 (merged into each practical's block notes).
export const newBlocks = {
  p1: {
    "10": { concept: "Generating your own outputs means producing the data, statistics and map yourself, not reading them. You measure the training fire's area from its map: every pixel is 20 × 20 m = 0.04 ha, so area = pixels × 0.04. Then you save each result in the format people use: CSV and Excel for tables, PNG for the figure and GeoTIFF for the map, which opens in QGIS with its projection.",
      lines: [
        ["pixel_ha <- prod(terra::res(change_map)) / 10000", "res() gives the pixel size in metres (20 × 20); prod() multiplies them (400 m²) and / 10000 turns m² into hectares (0.04 ha)."],
        ["class_counts <- terra::freq(change_map)", "Counts the pixels in each class of the map."],
        ["area_by_class <- data.frame(...)", "A table with each class, its pixel count and its area in hectares, rounded to two decimals."],
        ["mapped_ha <- sum(...)", "Adds up the three change classes, leaving out \"No detected change\"."],
        xlsxNote("detection_by_sensor and area_by_class"),
        ["terra::writeRaster(change_map, map_out, overwrite = TRUE)", "Saves the class map as a GeoTIFF with its projection (Bhutan National Grid) and class labels."],
        figNote,
      ] },
    "11": { concept: "Verification compares what you produced with the published reference results. Your areas come from counting pixels in the map you generated; your detection rate from the 91 TRUE/FALSE flags your own run of the analysis wrote. The reference values are the published results of the same analysis, written into the script. Agreement within rounding (0.01 ha) is a MATCH: your laptop has reproduced the published result.",
      lines: [checkFn,
        ["reference <- list(mapped_area_ha = 153.24, ...)", "The published values: the training fire's mapped area and its three classes in hectares, and the detection rate of all 91 pairs in per cent."],
        rbindNote(5), allMatch] },
  },
  p3: {
    "10": { concept: "A field plan is useful only if it can go to the field. Besides the tables, you save all 300 planned points as a GeoPackage, a single-file map layer that QGIS and most field apps open, with each point's id, sample, class and walking time.",
      lines: [
        ["plan_counts <- merge(...)", "Counts the points per class in each sample and joins the two counts by class."],
        xlsxNote("design_weights and points_per_class"),
        ["field_points <- sf::st_as_sf(...)", "Turns the table of longitudes and latitudes into map points; crs = 4326 says the coordinates are WGS 84 degrees."],
        ["sf::st_write(field_points, map_out, delete_dsn = TRUE, quiet = TRUE)", "Writes the points to a GeoPackage, replacing an older copy."],
        figNote,
      ] },
    "11": { concept: "Two kinds of check. Sample sizes are counted from your tables and compared with the saved design (results_field_plan.json) and the reference workbook. The weights check is a property of every probability sample: the design weights of the points in a class (1 ÷ inclusion probability each) must add up to the number of pixels in that class. When they do, an area estimated from the sample is unbiased.",
      lines: [checkFn,
        ["weight_sum <- tapply(1 / accuracy$inclusion_probability, accuracy$stratum, sum)", "tapply() splits the design weights by class and adds them up within each class."],
        ["class_pixels <- tapply(accuracy$stratum_pixels, accuracy$stratum, max)", "The number of pixels of each class, stored on every point of that class; max() takes that one value."],
        rbindNote(9), allMatch] },
  },
  p4: {
    "10": { concept: "Comparing two records starts with counting: how many events are in one record only, and how many in both. Saving the located events as a GeoPackage lets you map the two records together in QGIS.",
      lines: [
        ["record_counts <- as.data.frame(table(event_source = events$event_source), responseName = \"events\")", "Counts the events of each kind: FIRMS only, FIRMS + DoFPS, DoFPS only."],
        xlsxNote("fires_seen_burning and events_by_record"),
        ["located <- events[...]", "Keeps the events that have coordinates, with the columns worth mapping."],
        ["event_points <- sf::st_as_sf(...)", "Turns the centroid longitudes and latitudes into map points in WGS 84."],
        ["sf::st_write(event_points, map_out, delete_dsn = TRUE, quiet = TRUE)", "Writes the events to a GeoPackage, replacing an older copy."],
        figNote,
      ] },
    "11": { concept: "Your counts come from the events table and the image catalogue; the references are the summary the analysis wrote (results_active_fire.json) and its catalogue workbook. Counts must agree exactly; the total fire radiative power within 0.01 MW.",
      lines: [checkFn,
        ["firms <- events[events$event_source != \"DoFPS only\", ]", "Keeps the thermal events: those found by FIRMS, alone or together with DoFPS."],
        ["reference_catalogue <- openxlsx::read.xlsx(...)", "Reads the reference image catalogue written by the full analysis."],
        rbindNote(8), allMatch] },
  },
};

// What the output of the new blocks means (numbers from the reference run).
export const newOutputs = {
  p1: {
    "10": "The training fire has 3,831 changed pixels: 36 low (1.44 ha), 861 moderate (34.44 ha) and 2,934 high (117.36 ha), 153.24 ha in all; 19,248 pixels show no detected change. Four files are written to teaching_outputs/: the CSV, the Excel workbook with two sheets, the GeoTIFF map and the PNG figure.",
    "11": "All five checks match: your pixel-count areas equal the published areas of DOFPS_2025_ID317 (Sentinel-2), and 38 of 91 pairs detected gives 41.8%, the published detection rate. The check table is saved as 01-severity_verify.csv.",
  },
  p3: {
    "10": "Each of the four classes has 25 calibration plots (sample A) and 50 accuracy points (sample B). Four files are written: the CSV of design weights, the Excel workbook, the GeoPackage with all 300 points and the PNG chart.",
    "11": "All nine checks match: 100 calibration plots (80 primary, 20 reserve), 200 accuracy points, and design weights that add up to 8,023 High, 2,726 Low, 10,376 Moderate and 98,771 No-change pixels. The check table is saved as 03-cbi-plan_verify.csv.",
  },
  p4: {
    "10": "117 events are FIRMS only, 13 are in both records and 42 are DoFPS only. Four files are written: the CSV and Excel tables, a GeoPackage with all 172 located events and the PNG chart.",
    "11": "All eight checks match: 637 FIRMS detections in 130 thermal events, 13 matched to DoFPS, 42 DoFPS records without a thermal event, and 9 images of 8 fires with a total FRP of 15,397.5 MW, as in the reference catalogue. The check table is saved as 04-active-fire_verify.csv.",
  },
};
