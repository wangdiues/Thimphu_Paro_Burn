// Card text for Practical 04 (Active fire): A Concept, B Functions used, F What it means, G Check.
// Every number comes from v = scripts/block_looks/p04/values.json, read from outputs/04-active-fire and
// data/derived/results_active_fire.json by scripts/export_teach_values.R. Never type a result here.

export default {
  source: "scripts/15_top6_active_fire.R",
  outputs: [
    ["outputs/04-active-fire/qgis/", "Block 05", "Display-ready true-colour, SWIR and false-colour GeoTIFFs, the original bands and fire_layers.gpkg"],
    ["outputs/04-active-fire/images/", "Blocks 06–07", "One three-panel plate per image and the best image of each fire"],
    ["outputs/04-active-fire/figures/", "Blocks 06–08", "One figure per image (from fig_03), Figure 1 (best image per fire) and Figure 2 (location map)"],
    ["outputs/04-active-fire/afire_largest_catalogue.csv", "Block 09", "The catalogue: one row per image with place, timing, evidence and links"],
    ["outputs/04-active-fire/afire_largest.gpkg, .kml", "Block 09", "The catalogue for GIS and Google Earth"],
    ["outputs/04-active-fire/report.pdf", "Block 10", "The report, with captions and the data-health note"],
    ["data/derived/results_active_fire.json", "Block 11", "The active-fire counts quoted in the report (written by scripts/16_active_fire_results.R)"],
  ],
  blocks: {
    "01": {
      concept: "<p>This practical looks at fires <b>while they burned</b>. The satellite scenes, the FIRMS active-fire detections grouped into fire events, and the visual review of every scene are already in the project, so nothing is downloaded. This block checks the packages and the project folder, then loads the shared helpers.</p>",
      functions: [
        ["source()", "Runs another R file. Here it loads <code>R/burn_workshop.R</code> and the shared helpers."],
        ["burn_start()", "Checks the packages, the project folder and the input files: the Practical 01 GeoPackage, the FIRMS events and the scenes."],
        ["library()", "Loads <b>patchwork</b>, which places image panels side by side."],
      ],
      meaning: "<p>Nothing is calculated yet. The look command counts the satellite scenes (GeoTIFFs) in <code>data/raw/afire/scenes/</code>: every scene used in this practical is already on your laptop.</p>",
      check: "<p>The Console ends with <code>Ready. Official results: outputs/04-active-fire</code> and shows no error.</p>",
    },
    "02": {
      concept: "<p>NASA's <b>FIRMS</b> service records hot pixels seen by the MODIS and VIIRS sensors while a fire burns. Detections close in space and time were grouped into <b>fire events</b> beforehand, and the largest events, ranked by total fire radiative power (FRP), were matched with DoFPS incident reports. For each of these fires every Sentinel-2 and Landsat scene taken during the fire was <b>inspected by eye</b>, and the result (smoke, flames, burn scar) is recorded in <code>config/afire_visual_check.csv</code>. Only scenes in which the fire is visible are kept.</p>",
      functions: [
        ["read.csv()", "Reads the visual review, the FIRMS events and the DoFPS incidents."],
        ["st_read()", "Reads the FIRMS detections, the Practical 01 burned patches and the place names."],
        ["st_transform()", "Puts all layers in UTM zone 45N (EPSG:32645), so that distances are in metres."],
        ["sci_run()", "Starts the output folder <code>outputs/04-active-fire</code>."],
      ],
      meaning: (v) => `<p>The table <code>fi</code> lists the <b>${v.fires_kept}</b> fires, largest FRP first; ${v.fires_no_dofps} of them (in ${v.fires_no_dofps_gewog} gewogs) have no matching DoFPS record and are labelled by their FIRMS event. The table of evidence classes counts the <b>${v.images_shown}</b> images in which the fire is visible.</p>`,
      check: (v) => `<p>No error. The look command prints ${v.fires_kept} rows of <code>fi</code>, the evidence table with ${v.images_shown} images in all, and the number of FIRMS detections of these fires.</p>`,
    },
    "03": {
      concept: "<p>A useful image record says exactly <b>which</b> product was used and <b>when</b> it was taken. For every image the script reads the satellite, the processing level, the acquisition time (converted to Bhutan time, BTT = UTC + 6 h) and the official product name with its download link. Sentinel-2 records come from the Copernicus catalogue, saved in the project so that the run works offline.</p>",
      functions: [
        ["fromJSON()", "Reads the metadata file saved next to each scene."],
        ["as.POSIXct()", "Turns the acquisition time into a date-time, from which Bhutan time is computed."],
        ["merge()", "Adds the metadata to the review table <code>chk</code>."],
      ],
      meaning: (v) => `<p>Each of the ${v.images_shown} images now has its satellite and acquisition time in Bhutan time. Images of the kept fires were taken <b>${v.day_min} to ${v.day_max} days</b> after the reported start, while the fires were still burning.</p>`,
      check: (v) => `<p>No error. The look command prints ${v.images_shown} rows with platform, acquisition time and evidence class.</p>`,
    },
    "04": {
      concept: "<p>Each scene is shown in three band combinations. <b>True colour</b> (red, green, blue) shows smoke as a white-grey haze. The <b>SWIR composite</b> uses short-wave infrared, which passes through smoke and responds to heat: active flames appear as bright orange-white pixels. <b>False colour infrared</b> shows healthy vegetation in red and the burn scar in dark brown. Every scene is cropped around its fire, with a margin of 1.5 km.</p>",
      functions: [
        ["quantile()", "Finds the stretch limits of true colour, ignoring cloud and dense smoke so they do not darken the rest of the image."],
        ["ggplot()", "Builds each map panel; <code>panel()</code>, defined in this block, adds the overlays, scale bar and north arrow."],
        ["rast()", "Opens each scene GeoTIFF."],
        ["crop()", "Cuts each scene to the area around its fire."],
      ],
      functionsFromLook: false,
      meaning: "<p>No map is saved yet: this block defines the drawing functions and crops the scenes into <code>rasters</code>. The look command shows the first image in true colour and SWIR with a plain linear stretch. Compare the two: the haze in true colour, the bright spots in SWIR.</p>",
      check: "<p>No error. The look command prints the tag of the first image and draws it in true colour and SWIR side by side.</p>",
    },
    "05": {
      concept: "<p>The figures are fixed pictures; in <b>QGIS</b> you can explore the same images at full resolution, switch layers and measure. This block saves, for every image, the three band combinations as 8-bit RGB GeoTIFFs with the same colour stretch as the figures, the original bands for your own combinations, and a GeoPackage with the place names, FIRMS detections, mapped burn scars and DoFPS points.</p>",
      functions: [
        ["writeRaster()", "Writes each display-ready image and the original bands as a compressed GeoTIFF."],
        ["col2rgb()", "Turns the colours of the figure back into red, green and blue values for the GeoTIFF."],
        ["st_write()", "Writes the vector layers to <code>fire_layers.gpkg</code>."],
        ["writeLines()", "Writes <code>README.txt</code>, which explains the file names."],
      ],
      meaning: (v) => `<p>The folder <code>outputs/04-active-fire/qgis/</code> now holds <b>${v.qgis_files}</b> files: for each image three display GeoTIFFs and one with the original bands, plus the GeoPackage and the README.</p>`,
      check: (v) => `<p>No error. The look command counts ${v.qgis_files} files and lists the first eight.</p>`,
    },
    "06": {
      concept: "<p>From here the results appear image by image. Each image becomes a <b>plate</b> of three panels: true colour with place names, SWIR, and false colour with the burn scar of Practical 01 (blue outline), the FIRMS detections of the same day (yellow circles) and the DoFPS point (white cross). Every plate is saved in <code>images/</code> and as a numbered figure (from <code>fig_03</code>) with its caption and data.</p>",
      functions: [
        ["ggsave()", "Saves each plate as a PNG in <code>images/</code>."],
        ["save_fig()", "Saves each plate as a numbered figure in PNG, PDF and JPG with its data and caption."],
      ],
      meaning: (v) => `<p>${v.images_shown} plates are saved, one per image. Compare the panels of one plate: smoke is clearest in true colour, flames in SWIR, and the false colour shows whether the FIRMS points fall on the mapped scar.</p>`,
      check: "<p>Nothing is printed by the block; the look command lists the plates in <code>images/</code>.</p>",
    },
    "07": {
      concept: "<p>Figure 1 keeps the <b>best image of each fire</b>: smoke and flames first, then smoke only, then flames only. The best images are also copied under readable names, such as <code>Figure_01_Mewang_ Sentinel-2, 24 Feb 2019.png</code>.</p>",
      functions: [
        ["wrap_plots()", "Arranges the best images of all fires into Figure 1 (package <b>patchwork</b>)."],
        ["save_fig()", "Saves Figure 1 as PNG, PDF and JPG with its data and caption."],
        ["file.copy()", "Copies the best images under readable names."],
      ],
      meaning: (v) => `<p>For the ${v.fires_kept} fires, the best image shows smoke and active burning in <b>${v.ev_smoke_burning}</b>, smoke only in ${v.ev_smoke} and flames only in SWIR in ${v.ev_swir}. The largest fire, ${v.top_fire} (${v.top_gewog}), was photographed while burning; Practical 01 mapped ${v.top_mapped_ha} ha of it, against ${v.top_reported_ha} ha reported.</p>`,
      check: (v) => `<p>No error. The look command prints the best image of each of the ${v.fires_kept} fires and lists ${v.fires_kept} files named <code>Figure_01</code> to <code>Figure_0${v.fires_kept}</code>.</p>`,
    },
    "08": {
      concept: "<p>The location map places the kept fires (triangles, coloured by their best evidence) among <b>all</b> FIRMS fire events in Paro and Thimphu (grey dots), over a shaded relief made from the DEM, with gewog and dzongkhag boundaries.</p>",
      functions: [
        ["terrain()", "Computes slope and aspect from the DEM."],
        ["shade()", "Turns slope and aspect into a shaded relief, lit from the north-west."],
        ["ggplot()", "Draws the relief, the boundaries, all events and the kept fires."],
        ["save_fig()", "Saves Figure 2 with its data and caption."],
      ],
      meaning: (v) => `<p>Figure 2 shows the ${v.fires_kept} imaged fires among all <b>${v.firms_events}</b> FIRMS events of ${v.firms_years}.</p>`,
      check: (v) => `<p>No error. The look command prints the ${v.fires_kept} fires with their labels, gewogs and evidence.</p>`,
    },
    "09": {
      concept: "<p>The <b>catalogue</b> is the main product: one row per image, with the place, the reported and mapped areas, the FIRMS detections, the satellite and time, the evidence seen, and links to the original product, FIRMS and NASA Worldview. It is saved as CSV, as a workbook, as a GeoPackage for GIS and as KML for Google Earth.</p>",
      functions: [
        ["write.csv()", "Writes the catalogue as CSV, in the outputs and in <code>data/derived/afire/</code>."],
        ["write_process()", "Saves the catalogue as a workbook in <code>process_data/</code>."],
        ["st_write()", "Writes the GeoPackage (images, detections, mapped scars) and the KML file."],
      ],
      meaning: (v) => `<p>The catalogue has <b>${v.images_shown}</b> rows, one per image. ${v.excluded_area_ha} ha were reported for 2025_ID353, but its DoFPS coordinate is wrong (the axes are swapped), so it was matched by gewog and date only and its point is not drawn.</p>`,
      check: "<p>Nothing is printed. The files written are the catalogue CSV, workbook, GeoPackage and KML.</p>",
    },
    "10": {
      concept: "<p>The data-health note records how many scenes were screened, checked by eye, downloaded and shown, and that the evidence classes are visual judgements. The report then gathers every figure with its caption.</p>",
      functions: [
        ["write_health()", "Writes <code>00_data_health.md</code>."],
        ["build_report()", "Builds <code>report.pdf</code>."],
      ],
      meaning: (v) => `<p>${v.dates_inspected} dates were inspected, ${v.mosaics_checked} mosaics checked and ${v.scenes_downloaded} scenes downloaded; ${v.images_shown} images are shown. The table counts the kept fires by evidence class.</p>`,
      check: (v) => `<p>The Console prints <code>Done: ${v.images_shown} images, ${v.images_shown} with active-fire evidence</code> and a table of the fires by evidence class.</p>`,
    },
    "11": {
      concept: "<p>This block is the whole script <code>scripts/16_active_fire_results.R</code>. It counts what the two fire records say together: how many FIRMS events there are, how many match a DoFPS report, and how many fires appear in only one record. These counts show how complete each record is.</p>",
      functions: [
        ["read.csv()", "Reads the events, the DoFPS records, the catalogue and the severity summary."],
        ["median()", "Compares the reported area of matched and unmatched DoFPS records."],
        ["write_json_pretty()", "Writes <code>results_active_fire.json</code>."],
      ],
      meaning: (v) => `<p>FIRMS recorded <b>${v.firms_detections}</b> detections (${v.modis} MODIS, ${v.viirs} VIIRS), grouped into <b>${v.firms_events}</b> events. Only ${v.events_matched} events (${v.share_firms_matched_pct}%) match a DoFPS report; <b>${v.events_firms_only}</b> appear in FIRMS only. Of the ${v.dofps_records} DoFPS records, ${v.records_matched} (${v.share_dofps_matched_pct}%) were seen by FIRMS: their median reported area is ${v.median_area_matched_ha} ha, against ${v.median_area_unmatched_ha} ha for those not seen. Small fires escape the thermal sensors, and many FIRMS events have no report: each record misses fires the other one catches.</p>`,
      check: (v) => `<p>The Console prints <code>results_active_fire.json: ${v.firms_events} events, ${v.events_matched} matched, ${v.events_firms_only} FIRMS-only, ${v.fires_kept} fires kept</code> and the table of the kept fires.</p>`,
    },
    "12": {
      concept: "<p>The last block proves that your run reproduced the official results. It reopens the result files written in this session, compares the key numbers with the reference values in <code>R/workshop_benchmarks.csv</code>, and checks that every official output file exists and was written now.</p>",
      functions: [
        ["burn_verify()", "Compares your results with the reference and checks every official file; prints PASS or FAIL for each check."],
      ],
      meaning: (v) => `<p>Every row says PASS: your laptop has reproduced the ${v.firms_detections} detections, ${v.firms_events} events, ${v.events_matched} matches and the catalogue of ${v.fires_kept} fires, and all ${v.files_total} files of <code>outputs/04-active-fire</code>.</p>`,
      check: (v) => `<p>The Console ends with <code>All 5 checks and ${v.files_total} official files PASS.</code> If a row says FAIL, restart R and run the practical again from Block 01.</p>`,
    },
  },
  figures: {
    "07": ["fig_01_best_image_per_fire"],
    "08": ["fig_02_location_map"],
  },
  downloads: {
    "09": [["outputs/04-active-fire/afire_largest_catalogue.csv", "the catalogue"],
      ["outputs/04-active-fire/afire_largest.kml", "the fires for Google Earth"],
      ["outputs/04-active-fire/afire_largest.gpkg", "the catalogue, detections and scars (GeoPackage)"]],
    "10": [["outputs/04-active-fire/report.pdf", "the report"],
      ["outputs/04-active-fire/00_data_health.md", "data-health note"]],
    "11": [["data/derived/results_active_fire.json", "the active-fire counts quoted in the report"]],
  },
};
