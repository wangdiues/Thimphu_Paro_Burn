# Practical 04 | Find satellite images of fires while burning | official results in outputs/04-active-fire/
# Open forest_fire_thimphu_paro.Rproj first and start a fresh R session (Session > Restart R).
# Run the blocks in order: put the cursor in a block and press Ctrl+Alt+T (Mac: Cmd+Option+T), Run current section.
# From Block 02 on, each block is one section of scripts/15_top6_active_fire.R and scripts/16_active_fire_results.R, unchanged.
# Read the "What you should see" line of each block and check your Console before moving on.
# This file is written by scripts/make_practical_scripts.py from R/workshop_steps.csv.

# Block 01: Prepare the practical and load the helpers ----
# What this does: checks the packages and the project folder, then runs the first lines of the stage script: it loads the shared helpers.
# Code: R/burn_workshop.R, then scripts/15_top6_active_fire.R, first lines
# What you should see: "Ready. Official results: outputs/04-active-fire".
# How to read it: The satellite scenes are already in data/raw/afire/scenes/; nothing is downloaded.
if (!file.exists("R/burn_workshop.R")) stop("Open forest_fire_thimphu_paro.Rproj first, then run Block 01 again.", call. = FALSE)
source("R/burn_workshop.R")
burn_run <- burn_start(4)
source(if (file.exists("thimphu_paro_burn_severity/R/tp_common.R")) "thimphu_paro_burn_severity/R/tp_common.R" else "R/tp_common.R")
source(tp("R/sci_figure.R"))
suppressPackageStartupMessages({ library(patchwork) })
# Workshop: each figure that save_fig() writes also opens in the Plots pane (the saved PNG, exactly as in outputs/).
save_fig_to_file <- save_fig
save_fig <- function(run, plot, n, slug, ...) {
  base <- save_fig_to_file(run, plot, n, slug, ...)
  png_file <- file.path(run$dir, "figures", "png", paste0(base, ".png"))
  if (interactive() && file.exists(png_file)) { grid::grid.newpage(); grid::grid.raster(png::readPNG(png_file)) }
  invisible(base)
}

# Block 02: Read the image review, fire events and burned patches ----
# What this does: lists the fires, empties outputs/04-active-fire, and reads the visual image review (images with smoke or flames only), the FIRMS events, the DoFPS incidents, the burned patches and the place names.
# Code: scripts/15_top6_active_fire.R, section "CONFIGURATION"
# What you should see: Outputs: ./outputs/04-active-fire; chk (one row per image) and fi (one row per fire) appear in the Environment pane.
# How to read it: The evidence class of every image was decided by eye and recorded in config/afire_visual_check.csv.
# CONFIGURATION
SLUG <- "04-active-fire"
TITLE <- "Satellite images of the largest Paro-Thimphu fires while burning"
# FIRMS event -> DoFPS incident ("" = no DoFPS record matched); order = total FIRMS FRP, largest first
TOP6 <- c(AF2019_01 = "DOFPS_2019_R00015", AF2023_08 = "", AF2025_22 = "DOFPS_2025_ID353", AF2025_08 = "DOFPS_2025_ID351",
          AF2025_02 = "", AF2018_08 = "", AF2021_09 = "DOFPS_2021_R00034", AF2025_19 = "DOFPS_2025_ID359")
MATCH_NOTE <- c(AF2025_22 = "DoFPS 2025_ID353 (Lateykha, Shaba, 405 ha, 4-17 Apr 2025) matched by gewog and start date only; its reported coordinate is flagged as wrong (axes swapped, outside the reported dzongkhag)")
BAD_DOFPS_XY <- "DOFPS_2025_ID353"
SC <- tp("data/raw/afire/scenes"); AFD <- tp("data/derived/afire")
CROP_MARGIN_M <- 1500   # keep: user tested a 3 km (500 m scale bar) crop on 2026-11-30 and found it too blurry
EV_COL <- c("Smoke and active burning" = "#D55E00", "Smoke" = "#E69F00", "Active burning (SWIR)" = "#CC79A7",
            "Post-fire" = "#555555", "Pre-fire reference" = "#bbbbbb")
unlink(file.path(SCI_OUT_ROOT, SLUG), recursive = TRUE)
run <- sci_run(SLUG, TITLE, inputs = c(file.path(SC, "x"), file.path(AFD, "x")))
img_dir <- file.path(run$dir, "images"); dir.create(img_dir, showWarnings = FALSE)

chk <- read.csv(tp("config/afire_visual_check.csv"))
chk <- chk[chk$download == "yes" & file.exists(file.path(SC, paste0(chk$tag, ".tif"))), ]
chk$evidence <- with(chk, ifelse(smoke == "yes" & flames == "yes", "Smoke and active burning",
                          ifelse(smoke == "yes", "Smoke",
                          ifelse(flames == "yes", "Active burning (SWIR)",
                          ifelse(scar == "yes", "Post-fire", "Pre-fire reference")))))
# user (2026-11-30): show only images in which fire is visible; pre-fire and post-fire scenes stay in the check table only
chk <- chk[chk$evidence %in% c("Smoke and active burning", "Smoke", "Active burning (SWIR)"), ]
ev <- read.csv(file.path(AFD, "fire_events.csv")); ev <- ev[match(names(TOP6), ev$event_id), ]
inc <- read.csv(tp("data/inputs/dofps_incidents_paro_thimphu.csv")); inc <- inc[match(TOP6, inc$event_id), ]
fi <- data.frame(event_id = names(TOP6), dofps = unname(TOP6),
                 dzongkhag = ifelse(is.na(inc$dzongkhag), ev$dzongkhag, inc$dzongkhag),
                 gewog = ifelse(is.na(inc$gewog), ev$gewog, inc$gewog),
                 locality = ifelse(is.na(inc$locality), "no DoFPS record matched", inc$locality),
                 start = ifelse(is.na(inc$start_date_local), ev$first_date_utc, inc$start_date_local),
                 suppression = inc$suppression_date_local, reported_area_ha = inc$reported_area_ha,
                 dofps_lat = ifelse(TOP6 %in% BAD_DOFPS_XY, NA, inc$latitude), dofps_lon = ifelse(TOP6 %in% BAD_DOFPS_XY, NA, inc$longitude),
                 match_note = ifelse(names(TOP6) %in% names(MATCH_NOTE), MATCH_NOTE[names(TOP6)],
                              ifelse(TOP6 == "", "FIRMS event only; no DoFPS record within 3 km and the fire dates", "DoFPS point within 3 km of the FIRMS detections (script 12)")),
                 row.names = NULL)
fi$label <- ifelse(fi$dofps == "", fi$event_id, sub("DOFPS_", "", fi$dofps))
FI <- function(e, col) fi[[col]][match(e, fi$event_id)]
det <- st_transform(st_read(file.path(AFD, "firms_detections.gpkg"), quiet = TRUE), 32645)
det <- det[det$event_id %in% names(TOP6), ]
det$dt <- as.POSIXct(paste(det$acq_date, det$acq_time), format = "%Y-%m-%d %H%M", tz = "UTC")
pat <- st_transform(st_read(tp("data/derived/burn_severity_paro_thimphu.gpkg"), "burned_patches_selected", quiet = TRUE), 32645)
pat <- pat[pat$event_id %in% TOP6, ]
dpt <- st_transform(st_as_sf(fi[is.finite(fi$dofps_lat), ], coords = c("dofps_lon", "dofps_lat"), crs = 4326, remove = FALSE), 32645)
dpt$event_id <- dpt$dofps
# place names: national Village Points + Major Villages layers of the parent project (data/_ags_*.zip), clipped once
# to the Paro-Thimphu context buffer and kept in the package
PLACES <- tp("data/inputs/places_paro_thimphu.gpkg")
if (!file.exists(PLACES)) {
  vp <- st_read(paste0("/vsizip/", normalizePath(file.path(TP, "..", "data/_ags_Village Points.zip")), "/Village Points.shp"), quiet = TRUE)
  mv <- st_read(paste0("/vsizip/", normalizePath(file.path(TP, "..", "data/_ags_Major Villages.zip")), "/Major Villages.shp"), quiet = TRUE)
  pl <- rbind(st_sf(name = vp$village, class = "Village point", geometry = st_geometry(vp)),
              st_sf(name = mv$name, class = mv$class, geometry = st_geometry(mv)))
  pl <- st_transform(pl[!is.na(pl$name) & nzchar(trimws(pl$name)), ], CRS)
  pl <- pl[lengths(st_intersects(pl, st_transform(study_buffer(), CRS))) > 0, ]
  st_write(pl, PLACES, "places", delete_dsn = file.exists(PLACES), quiet = TRUE)
}
places <- st_transform(st_read(PLACES, "places", quiet = TRUE), 32645)
places <- places[!duplicated(cbind(tolower(trimws(places$name)), round(st_coordinates(places) / 300))), ]

# Block 03: Record the details of every image ----
# What this does: reads the metadata of every image: satellite, acquisition time and official product record.
# Code: scripts/15_top6_active_fire.R, section "per-image metadata"
# What you should see: nothing printed; meta appears in the Environment pane.
# How to read it: The acquisition time shows how long after the reported start the image was taken.
# ---- per-image metadata, official product records
meta <- do.call(rbind, lapply(seq_len(nrow(chk)), function(i) {
  m <- fromJSON(file.path(SC, paste0(chk$tag[i], ".json")))
  s2 <- grepl("_S2_", chk$tag[i])
  t0 <- as.POSIXct(min(m$time_start_ms) / 1000, origin = "1970-01-01", tz = "UTC")
  pid <- m$product_id[1]
  if (s2) {
    key <- sub("^(S2[ABCD]_MSIL1C_\\d{8}T\\d{6})_N\\d{4}_(R\\d{3})_(T\\w{5})_.*$", "\\1|\\2|\\3", pid); k <- strsplit(key, "\\|")[[1]]
    q <- sprintf("https://catalogue.dataspace.copernicus.eu/odata/v1/Products?$filter=%s&$select=Id,Name",
                 URLencode(sprintf("contains(Name,'%s') and contains(Name,'%s') and contains(Name,'%s')", k[1], k[2], k[3]), reserved = TRUE))
    # Saved Copernicus records (data/raw/afire/copernicus_products.csv) make the run offline; only a scene missing
    # from that table is looked up online (the catalogue sometimes times out once, so up to 4 tries) and then added.
    saved_file <- file.path(tp("data/raw/afire"), "copernicus_products.csv")
    saved <- if (file.exists(saved_file)) read.csv(saved_file, colClasses = "character") else data.frame(tag = character(), Id = character(), Name = character())
    r <- saved[saved$tag == chk$tag[i], c("Id", "Name")]
    if (!nrow(r)) {
      for (attempt in 1:4) { r <- tryCatch(fromJSON(q)$value, error = function(e) NULL); if (length(r) && NROW(r)) break; Sys.sleep(2) }
      if (length(r) && NROW(r)) {
        r1 <- r[order(r$Name, decreasing = TRUE), ][1, ]
        write.csv(rbind(saved, data.frame(tag = chk$tag[i], Id = r1$Id, Name = sub("\\.SAFE$", "", r1$Name))), saved_file, row.names = FALSE)
      } else warning("Copernicus catalogue lookup failed for ", chk$tag[i], ": product ID and download link left empty.")
    }
    cur <- if (length(r) && nrow(r)) r[order(r$Name, decreasing = TRUE), ][1, ] else data.frame(Id = NA, Name = NA)
    data.frame(tag = chk$tag[i], platform = paste0("Sentinel-", substr(pid, 2, 3), " MSI"), product_level = "Level-1C TOA reflectance",
               resolution = "10 m (B2 B3 B4 B8); 20 m (B8A B11 B12)", acquisition_utc = format(t0, "%Y-%m-%d %H:%M"),
               product_id_original = pid, product_id_archive = sub("\\.SAFE$", "", cur$Name),
               download_link = if (is.na(cur$Id)) NA else sprintf("https://download.dataspace.copernicus.eu/odata/v1/Products(%s)/$value", cur$Id),
               archive = "Copernicus Data Space Ecosystem (ESA); free login required to download",
               browse_link = sprintf("https://browser.dataspace.copernicus.eu/?zoom=14&lat=%.5f&lng=%.5f&datasetId=S2_L1C_CDAS&fromTime=%sT00:00:00.000Z&toTime=%sT23:59:59.999Z&layerId=1_TRUE_COLOR",
                                     ev$lat_peak[match(chk$event_id[i], ev$event_id)], ev$lon_peak[match(chk$event_id[i], ev$event_id)], chk$date_utc[i], chk$date_utc[i]))
  } else {
    data.frame(tag = chk$tag[i], platform = paste0("Landsat ", as.integer(substr(pid, 3, 4)), " OLI"),
               product_level = paste("Collection 2 Level-1 TOA reflectance, tier", m$tier[1]), resolution = "30 m",
               acquisition_utc = format(t0, "%Y-%m-%d %H:%M"), product_id_original = pid, product_id_archive = pid,
               download_link = sprintf("https://landsatlook.usgs.gov/stac-server/collections/landsat-c2l1/items/%s", pid),
               archive = "USGS EarthExplorer / LandsatLook (STAC item lists the band files); free login required to download",
               browse_link = sprintf("https://earthexplorer.usgs.gov/ (dataset Landsat 8-9 OLI/TIRS C2 L1, entity ID %s)", m$scene_id[1]))
  }
}))
chk <- merge(chk, meta, by = "tag")
chk$acquisition_btt <- format(as.POSIXct(chk$acquisition_utc, tz = "UTC") + 6 * 3600, "%Y-%m-%d %H:%M")

# Block 04: Render the images ----
# What this does: defines the colour stretches and map panels, and crops every scene around its fire.
# Code: scripts/15_top6_active_fire.R, section "image rendering"
# What you should see: nothing printed; rasters holds one cropped scene per image.
# How to read it: True colour shows smoke; the SWIR composite shows flames as bright orange-white pixels.
# ---- image rendering
stretch <- function(m, lo, hi, gamma = 1) { v <- pmin(pmax((m - lo) / (hi - lo), 0), 1); v^(1 / gamma) }
rgb_df <- function(r, idx, mode) {
  a <- terra::values(r[[idx]], mat = TRUE) / 10000
  if (mode == "tc") { q <- quantile(a[a < 0.25], c(0.01, 0.995), na.rm = TRUE); a <- stretch(a, q[1], q[2], 1.3) }  # cloud and dense smoke excluded from the stretch
  if (mode == "sw") a <- stretch(a, 0, 0.55, 1.1)
  if (mode == "fc") { q <- quantile(a, c(0.01, 0.995), na.rm = TRUE); a <- stretch(a, q[1], q[2], 1.2) }
  xy <- terra::xyFromCell(r, seq_len(terra::ncell(r)))
  ok <- stats::complete.cases(a)
  data.frame(x = xy[ok, 1], y = xy[ok, 2], col = grDevices::rgb(a[ok, 1], a[ok, 2], a[ok, 3]))
}
crop_ext <- function(r, eid) {
  g <- c(st_geometry(pat[pat$event_id == TOP6[eid], ]), st_geometry(det[det$event_id == eid, ]), st_geometry(dpt[dpt$event_id == TOP6[eid], ]))
  b <- st_bbox(g); cx <- mean(b[c(1, 3)]); cy <- mean(b[c(2, 4)])
  h <- max(diff(b[c(1, 3)]), diff(b[c(2, 4)])) / 2 + CROP_MARGIN_M + if (any(pat$event_id == TOP6[eid])) 0 else 1000
  terra::intersect(terra::ext(cx - h, cx + h, cy - h, cy + h), terra::ext(r))
}
panel <- function(r, idx, mode, eid, date, label, overlay) {
  d <- rgb_df(r, idx, mode)
  p <- ggplot() + geom_raster(data = d, aes(x, y, fill = col)) + scale_fill_identity()
  same <- det[det$event_id == eid & abs(as.numeric(difftime(det$dt, as.POSIXct(paste(date, "05:00"), tz = "UTC"), units = "hours"))) <= 18, ]
  if (overlay == "perim") {
    p <- p + geom_sf(data = pat[pat$event_id == TOP6[eid], ], fill = NA, colour = "#56B4E9", linewidth = 0.35)
    if (nrow(same)) p <- p + geom_sf(data = same, shape = 21, size = 1.6, stroke = 0.5, colour = "#F0E442", fill = NA)
    p <- p + geom_sf(data = dpt[dpt$event_id == TOP6[eid], ], shape = 3, size = 2.5, stroke = 0.7, colour = "white")
  }
  if (overlay == "names") {   # place names (Village Points / Major Villages) inside the panel
    e0 <- terra::ext(r); m <- 0.06 * (e0$xmax - e0$xmin); xy <- st_coordinates(places)
    k <- which(xy[, 1] > e0$xmin + m & xy[, 1] < e0$xmax - m & xy[, 2] > e0$ymin + 2 * m & xy[, 2] < e0$ymax - m)
    if (length(k) > 10) k <- k[round(seq(1, length(k), length.out = 10))]
    if (length(k)) {
      nd <- data.frame(x = xy[k, 1], y = xy[k, 2], name = places$name[k])
      p <- p + geom_point(data = nd, aes(x, y), shape = 21, size = 0.9, fill = "white", colour = "black", stroke = 0.3) +
        ggrepel::geom_text_repel(data = nd, aes(x, y, label = name), size = 2.1, colour = "white", bg.colour = "black", bg.r = 0.15,
                                 family = SCI$font, min.segment.length = 0.3, segment.colour = "white", segment.size = 0.2,
                                 box.padding = 0.2, max.overlaps = Inf, seed = 1)
    }
  }
  e <- terra::ext(r)
  # fixed 1000 m scale bar on every panel (user, 2026-11-30), drawn in map units: 0-500 m white, 500-1000 m black
  w <- e$xmax - e$xmin; h <- e$ymax - e$ymin
  x0 <- e$xmin + 0.05 * w; y0 <- e$ymin + 0.05 * h; bh <- 0.022 * h
  sb <- data.frame(xmin = unname(x0 + c(0, 500)), xmax = unname(x0 + c(500, 1000)), ymin = unname(y0), ymax = unname(y0 + bh), fill = c("white", "black"))
  p + geom_rect(data = sb, aes(xmin = xmin, xmax = xmax, ymin = ymin, ymax = ymax), fill = sb$fill, colour = "white", linewidth = 0.3) +
    annotate("text", x = x0 + 1000 + 0.025 * w, y = y0 + bh / 2, label = "1000 m", hjust = 0, vjust = 0.5,
             colour = "white", size = 2.3, family = SCI$font) +
    coord_sf(crs = 32645, xlim = c(e$xmin, e$xmax), ylim = c(e$ymin, e$ymax), expand = FALSE, datum = NA) +
    ggspatial::annotation_north_arrow(location = "tr", height = unit(0.55, "cm"), width = unit(0.4, "cm"),
                                      style = ggspatial::north_arrow_minimal(line_col = "white", text_col = "white", text_size = 6)) +
    labs(title = label) + theme_sci_map(8) +
    theme(plot.title = element_text(size = 7.5, family = SCI$font, hjust = 0, margin = margin(0, 0, 2, 0)))
}
bands_for <- function(tag) if (grepl("_S2_", tag)) list(tc = 3:1, sw = c(7, 6, 5), fc = c(4, 3, 2), tcl = "B4-B3-B2", swl = "B12-B11-B8A", fcl = "B8-B4-B3") else
  list(tc = 3:1, sw = c(6, 5, 4), fc = c(4, 3, 2), tcl = "B4-B3-B2", swl = "B7-B6-B5", fcl = "B5-B4-B3")
place <- function(i) { e <- chk$event_id[i]
  sprintf("%s%s gewog, %s", if (FI(e, "dofps") == "") "" else paste0(FI(e, "locality"), ", "), FI(e, "gewog"), FI(e, "dzongkhag")) }
rasters <- lapply(chk$tag, function(t) { r <- rast(file.path(SC, paste0(t, ".tif"))); crop(r, crop_ext(r, chk$event_id[chk$tag == t])) })
names(rasters) <- chk$tag

# Block 05: Save the images for QGIS ----
# What this does: saves display-ready RGB GeoTIFFs, the original bands and the vector layers for QGIS.
# Code: scripts/15_top6_active_fire.R, section "QGIS package"
# What you should see: nothing printed; the files appear in outputs/04-active-fire/qgis/.
# How to read it: Open these files in QGIS to explore the images at full resolution.
# ---- QGIS package: display-ready 8-bit RGB GeoTIFFs (same stretch as the figures) + vector layers
rgb_rast <- function(r, idx, mode) {
  d <- rgb_df(r, idx, mode); out <- rast(r[[1:3]]); cells <- cellFromXY(out, as.matrix(d[c("x", "y")]))
  m <- col2rgb(d$col)
  for (b in 1:3) { v <- rep(NA_real_, ncell(out)); v[cells] <- m[b, ]; out[[b]] <- v }
  names(out) <- c("red", "green", "blue"); out
}
qg <- file.path(run$dir, "qgis"); dir.create(qg, showWarnings = FALSE)
fire_no <- function(e) match(e, names(TOP6))
qtag <- function(i) sprintf("F%02d_%s_%s_%s", fire_no(chk$event_id[i]), FI(chk$event_id[i], "gewog"),
                            if (grepl("_S2_", chk$tag[i])) "S2" else "LS", gsub("-", "", chk$date_utc[i]))
for (i in seq_len(nrow(chk))) {
  b <- bands_for(chk$tag[i]); r <- rasters[[chk$tag[i]]]
  for (mode in c("tc", "sw", "fc"))
    writeRaster(rgb_rast(r, b[[mode]], mode), file.path(qg, sprintf("%s_%s.tif", qtag(i), toupper(mode))), datatype = "INT1U",
                NAflag = 0, gdal = c("COMPRESS=DEFLATE", "PHOTOMETRIC=RGB"), overwrite = TRUE)
  writeRaster(r, file.path(qg, sprintf("%s_bands.tif", qtag(i))), datatype = "INT2U", gdal = "COMPRESS=DEFLATE", overwrite = TRUE)
}
qgp <- file.path(qg, "fire_layers.gpkg")
st_write(st_transform(places, 4326), qgp, "place_names", delete_dsn = file.exists(qgp), quiet = TRUE)
st_write(st_transform(det, 4326)[c("detection_id", "event_id", "sensor", "acq_date", "acq_time", "frp", "confidence")], qgp, "firms_detections", append = TRUE, quiet = TRUE)
st_write(st_transform(pat, 4326)[c("patch_id", "event_id", "area_ha")], qgp, "mapped_burn_scars", append = TRUE, quiet = TRUE)
st_write(st_transform(dpt, 4326)[c("dofps", "locality", "gewog")], qgp, "dofps_points", append = TRUE, quiet = TRUE)
writeLines(c("QGIS layers for the active-fire images (open the .tif files and fire_layers.gpkg; CRS EPSG:32645 for rasters).",
             "F<nn>_<gewog>_<S2|LS>_<yyyymmdd>_TC.tif  true colour, 8-bit, same stretch as the figures",
             "F<nn>_..._SW.tif  SWIR composite (S2 B12-B11-B8A, Landsat B7-B6-B5): flames saturate orange-white",
             "F<nn>_..._FC.tif  false colour infrared (S2 B8-B4-B3, Landsat B5-B4-B3)",
             "F<nn>_..._bands.tif  original TOA reflectance x 10000 (S2: B2 B3 B4 B8 B8A B11 B12; Landsat: B2-B7), for your own band combinations",
             "fire_layers.gpkg: place_names, firms_detections, mapped_burn_scars, dofps_points (EPSG:4326)",
             "F<nn> = fire number in fig_01 and the Figure_<nn>_... file names."), file.path(qg, "README.txt"))

# Block 06: Draw one plate per image ----
# What this does: draws one three-panel plate per image: true colour with place names, SWIR, and false colour with the burn scar and FIRMS points.
# Code: scripts/15_top6_active_fire.R, section "per-image plates"
# What you should see: nothing printed; one plate per image appears in outputs/04-active-fire/images/ and figures/; each figure also opens in the RStudio Plots pane.
# How to read it: Compare the panels: smoke in true colour, flames in SWIR, burn scar and FIRMS points in false colour.
# How long: about 2-6 min, depending on the laptop. While it runs, the Console shows a red Stop button;
#   wait until the > prompt comes back before you run the next block.
# ---- per-image plates (fig_03 ...)
ord <- order(match(chk$event_id, names(TOP6)), chk$date_utc); chk <- chk[ord, ]
n_fig <- 2
for (i in seq_len(nrow(chk))) {
  t <- chk$tag[i]; b <- bands_for(t); r <- rasters[[t]]
  p <- panel(r, b$tc, "tc", chk$event_id[i], chk$date_utc[i], sprintf("(a) True colour %s, place names", b$tcl), "names") +
       panel(r, b$sw, "sw", chk$event_id[i], chk$date_utc[i], sprintf("(b) SWIR %s", b$swl), "none") +
       panel(r, b$fc, "fc", chk$event_id[i], chk$date_utc[i], sprintf("(c) False colour %s + overlays", b$fcl), "perim") +
       plot_layout(nrow = 1)
  ggsave(file.path(img_dir, paste0(t, ".png")), p, width = 7.2, height = 2.7, dpi = 300, device = ragg::agg_png)
  n_fig <- n_fig + 1
  save_fig(run, p, n_fig, sub("_8k$", "", tolower(t)), data = chk[i, c("tag", "event_id", "platform", "acquisition_btt", "evidence", "note")],
           caption = c(sprintf("%s, %s, %s %s BTT: %s.", place(i), FI(chk$event_id[i], "label"), chk$platform[i], chk$acquisition_btt[i], tolower(chk$evidence[i])),
                       sprintf("Original %s %s; (a) true colour with a 1-99.5 %% stretch of pixels below 0.25 reflectance (cloud and dense smoke saturate white), (b) SWIR composite with a fixed 0-0.55 reflectance stretch so that flaming pixels saturate orange-white (no overlay), (c) false colour with the mapped burned-area perimeter (blue, outputs/01-severity), FIRMS detections within 18 h of the overpass (yellow circles) and the DoFPS reported point (white cross) where these exist. Observation: %s.",
                               chk$product_level[i], chk$product_id_archive[i], chk$note[i]),
                       "Image evidence was judged by eye; the SWIR test only screened candidates."),
           size = c(7.2, 2.75))
}

# Block 07: Draw the best image of each fire (Figure 1) ----
# What this does: picks the best image of each fire and draws figure 01 from them.
# Code: scripts/15_top6_active_fire.R, section "fig_01"
# What you should see: [1] TRUE TRUE ... (one TRUE per copied image); fig_01 and the Figure_NN_... images appear in outputs/04-active-fire/; each figure also opens in the RStudio Plots pane.
# How to read it: Smoke and flames rank first, then smoke only, then flames only.
# How long: about 1-4 min, depending on the laptop. While it runs, the Console shows a red Stop button;
#   wait until the > prompt comes back before you run the next block.
# ---- fig_01: best image per fire (true colour + SWIR)
rank_ev <- c("Smoke and active burning" = 1, "Smoke" = 2, "Active burning (SWIR)" = 3, "Post-fire" = 4, "Pre-fire reference" = 5)
best <- do.call(rbind, lapply(names(TOP6), function(e) { s <- chk[chk$event_id == e, ]; s[order(rank_ev[s$evidence], s$date_utc), ][1, ] }))
pl <- list()
for (i in seq_len(nrow(best))) {
  t <- best$tag[i]; b <- bands_for(t); r <- rasters[[t]]; j <- match(t, chk$tag)
  head <- sprintf("%s, %s", FI(best$event_id[i], "label"), format(as.Date(best$date_utc[i]), "%d %b %Y"))
  pl[[length(pl) + 1]] <- panel(r, b$tc, "tc", best$event_id[i], best$date_utc[i],
                                sprintf("%s
%s, %s, true colour", head, FI(best$event_id[i], "gewog"), sub(" (MSI|OLI)$", "", best$platform[i])), "names")
  pl[[length(pl) + 1]] <- panel(r, b$sw, "sw", best$event_id[i], best$date_utc[i], sprintf("%s
SWIR %s", best$evidence[i], b$swl), "none")
}
p1 <- wrap_plots(pl, ncol = 4)
save_fig(run, p1, 1, "best_image_per_fire", data = best[c("event_id", "tag", "platform", "acquisition_btt", "evidence")],
         caption = c("Best satellite image of each of the eight largest Paro-Thimphu fires 2017-2026 that were imaged while burning, true colour and SWIR side by side.",
                     "For each fire, every Sentinel-2 and Landsat 8/9 acquisition during the fire was inspected; the image shown is the one with the strongest visible evidence (smoke and flames > smoke > flames > post-fire). SWIR stretch fixed at 0-0.55 reflectance so flaming pixels saturate orange-white; no overlays.",
                     "Fires are ordered by total FIRMS FRP; labels give the DoFPS incident or, where no DoFPS record matched, the FIRMS event. Fires without an image of active burning (2025_ID317, 2023_ID87 and others) were skipped."),
         size = c(7.2, 8.4))
ggsave(file.path(img_dir, "best_image_per_fire.png"), p1, width = 7.2, height = 8.4, dpi = 300, device = ragg::agg_png)
# user naming (2026-11-30): "Figure_01_Mewang_ Sentinel-2, 24 Feb 2019" = number (fig_01 order), gewog, satellite, date
best$figure_name <- sprintf("Figure_%02d_%s_ %s, %s.png", seq_len(nrow(best)), FI(best$event_id, "gewog"),
                            sub("^(Sentinel-2|Landsat \\d).*$", "\\1", best$platform), format(as.Date(best$date_utc), "%d %b %Y"))
file.copy(file.path(img_dir, paste0(best$tag, ".png")), file.path(img_dir, best$figure_name), overwrite = TRUE)
# Release the per-scene plots and raster buffers before rendering the regional map.
rm(pl, p1, p, r, rasters)
invisible(gc())

# Block 08: Draw the location map (Figure 2) ----
# What this does: draws figure 02, the location map of the fires.
# Code: scripts/15_top6_active_fire.R, section "fig_02"
# What you should see: nothing printed; figure 02 appears in outputs/04-active-fire/figures/; each figure also opens in the RStudio Plots pane.
# How to read it: The map shows where the imaged fires lie in Paro and Thimphu.
# ---- fig_02: location map
dz <- st_transform(study_dzongkhags(), 32645); gw <- st_transform(study_gewogs(), 32645)
allev <- read.csv(file.path(AFD, "fire_events.csv"))
allev <- st_transform(st_as_sf(allev[allev$n_detections > 0, ], coords = c("lon_peak", "lat_peak"), crs = 4326), 32645)
ev6 <- st_transform(st_as_sf(transform(ev, evidence = best$evidence[match(ev$event_id, best$event_id)],
                                       lab = FI(ev$event_id, "label")), coords = c("lon_peak", "lat_peak"), crs = 4326), 32645)
dem <- rast(tp("data/inputs/dem_30m.tif")); dem <- aggregate(dem, 4)
hs <- shade(terrain(dem, "slope", unit = "radians"), terrain(dem, "aspect", unit = "radians"), 40, 315)
hs <- project(hs, "EPSG:32645"); hsd <- raster_df(hs, 1, "mean")
p2 <- ggplot() + geom_raster(data = hsd, aes(x, y, fill = value), show.legend = FALSE) + scale_fill_gradient(low = "#5a5a5a", high = "#f4f4f4") +
  geom_sf(data = gw, fill = NA, colour = "#888888", linewidth = 0.2) + geom_sf(data = dz, fill = NA, colour = "black", linewidth = 0.6) +
  geom_sf(data = allev, shape = 16, size = 0.9, colour = "#555555", alpha = 0.7) +
  geom_sf(data = ev6, aes(colour = evidence), shape = 17, size = 3) +
  ggrepel::geom_text_repel(data = cbind(st_drop_geometry(ev6), st_coordinates(ev6)), aes(X, Y, label = lab), size = 2.6,
                           family = SCI$font, min.segment.length = 0, box.padding = 0.5, bg.colour = "white", bg.r = 0.12, seed = 1) +   # fixed label layout
  scale_colour_manual(values = EV_COL, name = "Best image evidence") +
  coord_sf(crs = 32645, datum = NA, expand = FALSE) +
  ggspatial::annotation_scale(location = "bl", text_family = SCI$font, height = unit(0.15, "cm")) +
  ggspatial::annotation_north_arrow(location = "tr", height = unit(0.8, "cm"), width = unit(0.6, "cm"), style = ggspatial::north_arrow_minimal) +
  theme_sci_map() + theme(legend.position = "right")
save_fig(run, p2, 2, "location_map", data = st_drop_geometry(ev6)[c("event_id", "lab", "gewog", "evidence")],
         caption = c("Locations of the eight largest fires imaged while burning (triangles, coloured by the best image evidence) among all 130 FIRMS active-fire events in Paro and Thimphu, 2017-2026 (grey dots).",
                     "FIRMS MODIS and VIIRS detections (standard archive 2017-2025, LANCE near-real-time 2026) grouped into events at <= 1.5 km and <= 2 days; triangle = peak-FRP detection; gewog (grey) and dzongkhag (black) boundaries over a 120 m hillshade.",
                     "Most of the fires lie on forested slopes around Thimphu and the Paro valley; AF2025_02 burned in the upper Soe valley of Jigme Dorji National Park."),
         size = c(7.2, 6.4))
rm(p2, hsd, hs, dem)
invisible(gc())

# Block 09: Save the catalogue and GIS files ----
# What this does: saves the GIS-ready catalogue: CSV, workbook, GeoPackage and KML.
# Code: scripts/15_top6_active_fire.R, section "catalogue"
# What you should see: nothing printed; afire_largest_catalogue.csv, afire_largest.gpkg and afire_largest.kml appear in outputs/04-active-fire/.
# How to read it: The catalogue has one row per image, with links to the original product.
# ---- catalogue (GIS-ready)
E <- chk$event_id
cat6 <- data.frame(
  fire_event = E, label = FI(E, "label"), dofps_incident = FI(E, "dofps"), dofps_match = FI(E, "match_note"),
  dzongkhag = FI(E, "dzongkhag"), gewog = FI(E, "gewog"), locality = FI(E, "locality"),
  latitude = ev$lat_peak[match(E, ev$event_id)], longitude = ev$lon_peak[match(E, ev$event_id)],
  coordinate_source = "Peak-FRP FIRMS detection of the event",
  dofps_latitude = FI(E, "dofps_lat"), dofps_longitude = FI(E, "dofps_lon"),
  fire_date_reported = ifelse(FI(E, "dofps") == "", NA, FI(E, "start")), suppression_date_reported = FI(E, "suppression"),
  firms_detection_dates = ev$detection_dates[match(E, ev$event_id)],
  firms_detections = ev$n_detections[match(E, ev$event_id)], firms_frp_max_mw = ev$frp_max_mw[match(E, ev$event_id)],
  firms_frp_sum_mw = ev$frp_sum_mw[match(E, ev$event_id)],
  reported_area_ha = FI(E, "reported_area_ha"),
  mapped_area_ha = vapply(FI(E, "dofps"), function(x) if (x == "" || !any(pat$event_id == x)) NA_real_ else round(sum(pat$area_ha[pat$event_id == x]), 1), 0),
  satellite = chk$platform, product_level = chk$product_level, acquisition_utc = chk$acquisition_utc, acquisition_btt = chk$acquisition_btt,
  days_after_fire_start = as.numeric(as.Date(chk$date_utc) - as.Date(FI(E, "start"))),
  resolution = chk$resolution, cloud_note = ifelse(chk$obscured == "yes", "Partly cloud-covered over the fire", "Clear over the fire"),
  smoke_visible = chk$smoke, flames_visible_swir = chk$flames, burn_scar_visible = chk$scar, evidence_class = chk$evidence,
  observation = chk$note, image_preview = file.path("outputs", SLUG, "images", paste0(chk$tag, ".png")),
  original_geotiff = file.path("data/raw/afire/scenes", paste0(chk$tag, ".tif")),
  product_id = chk$product_id_archive, download_link = chk$download_link, browse_link = chk$browse_link, source = chk$archive,
  firms_link = sprintf("https://firms.modaps.eosdis.nasa.gov/map/#d:%s..%s;@%.4f,%.4f,13.0z", chk$date_utc, chk$date_utc,
                       ev$lon_peak[match(chk$event_id, ev$event_id)], ev$lat_peak[match(chk$event_id, ev$event_id)]),
  worldview_link = sprintf("https://worldview.earthdata.nasa.gov/?v=%.3f,%.3f,%.3f,%.3f&l=VIIRS_SNPP_Thermal_Anomalies_375m_All,MODIS_Terra_CorrectedReflectance_TrueColor&t=%sT06:00:00Z",
                           ev$lon_peak[match(chk$event_id, ev$event_id)] - 0.3, ev$lat_peak[match(chk$event_id, ev$event_id)] - 0.3,
                           ev$lon_peak[match(chk$event_id, ev$event_id)] + 0.3, ev$lat_peak[match(chk$event_id, ev$event_id)] + 0.3, chk$date_utc),
  row.names = NULL)
write.csv(cat6, file.path(run$dir, "afire_largest_catalogue.csv"), row.names = FALSE)
write.csv(cat6, file.path(AFD, "afire_largest_catalogue.csv"), row.names = FALSE)
write_process(run, cat6, "afire_largest_catalogue")
g6 <- st_as_sf(cat6, coords = c("longitude", "latitude"), crs = 4326, remove = FALSE)
st_write(g6, file.path(run$dir, "afire_largest.gpkg"), "images", delete_dsn = file.exists(file.path(run$dir, "afire_largest.gpkg")), quiet = TRUE)
st_write(st_transform(det, 4326)[c("detection_id", "event_id", "sensor", "acq_date", "acq_time", "frp", "confidence")],
         file.path(run$dir, "afire_largest.gpkg"), "firms_detections", append = TRUE, quiet = TRUE)
st_write(st_transform(pat, 4326)[c("patch_id", "event_id", "area_ha")], file.path(run$dir, "afire_largest.gpkg"), "mapped_scars", append = TRUE, quiet = TRUE)
kml <- g6[!duplicated(g6$fire_event), ]; kml$Name <- paste(kml$label, kml$gewog); kml$Description <- paste(kml$evidence_class, kml$acquisition_btt)
st_write(kml[c("Name", "Description")], file.path(run$dir, "afire_largest.kml"), driver = "KML",
         delete_dsn = file.exists(file.path(run$dir, "afire_largest.kml")), quiet = TRUE)

# Block 10: Write the data-health note and the report ----
# What this does: writes the data-health note and the PDF report.
# Code: scripts/15_top6_active_fire.R, from the line n_dl <- sum(
# What you should see: "Done: ... images ..." and a table of fires by evidence class.
# How to read it: The data-health note records how many scenes were screened, checked and shown.
n_dl <- sum(read.csv(tp("config/afire_visual_check.csv"))$download == "yes")
# The saved record of the online scene search (script 13) is a raw input of this script; older copies kept it in data/derived/afire.
scene_search_file <- tp("data/raw/afire/scene_search_top6.csv")
if (!file.exists(scene_search_file)) scene_search_file <- file.path(AFD, "scene_search_top6.csv")
run$health <- c("## Inputs", "", md_table(data.frame(item = c("acquisition dates screened (SWIR test)", "date-mosaics checked by eye",
                                                              "scenes downloaded (incl. pre-/post-fire references)", "images shown (fire visible)", "fires"),
                                                     n = c(nrow(read.csv(scene_search_file)), nrow(read.csv(tp("config/afire_visual_check.csv"))),
                                                           n_dl, nrow(chk), length(TOP6)))))
write_health(run, c("Evidence classes are visual judgements recorded in config/afire_visual_check.csv.",
                    "S2 products were reprocessed by ESA (baseline N0500); product_id gives the current archive name."))
build_report(run, c("Sentinel-2 and Landsat 8/9 images of the largest fires in Paro and Thimphu, 2017-2026, acquired while the fires were burning. Fires without such an image were skipped and the next largest fire was examined."))
message("Done: ", nrow(chk), " images, ", sum(chk$evidence %in% names(EV_COL)[1:3]), " with active-fire evidence")
print(table(best$event_id, best$evidence))

# Block 11: Count the active-fire results ----
# What this does: counts the active-fire results from the saved files: FIRMS detections and events, DoFPS matches and the images shown, and saves them to data/derived/results_active_fire.json.
# Code: scripts/16_active_fire_results.R, whole script
# What you should see: "results_active_fire.json: ... events ..." and one row per fire kept.
# How to read it: These counts are the numbers quoted in the manuscript.
AFD <- tp("data/derived/afire")
ev  <- read.csv(file.path(AFD, "fire_events.csv"))
dof <- read.csv(file.path(AFD, "dofps_events.csv"))
det <- sf::st_drop_geometry(sf::st_read(file.path(AFD, "firms_detections.gpkg"), quiet = TRUE))
cat6 <- read.csv(file.path(AFD, "afire_largest_catalogue.csv"))
chk <- read.csv(tp("config/afire_visual_check.csv"))
# The saved record of the online scene search (script 13) is a raw input; older copies kept it in data/derived/afire.
scene_search_file <- tp("data/raw/afire/scene_search_top6.csv")
if (!file.exists(scene_search_file)) scene_search_file <- file.path(AFD, "scene_search_top6.csv")
top <- read.csv(scene_search_file)
sev <- read.csv(tp("data/derived/incident_severity_summary.csv"))

firms <- ev[ev$event_source != "DoFPS only", ]
matched <- dof[!is.na(dof$matched_event), ]
rank_ev <- c("Smoke and active burning", "Smoke", "Active burning (SWIR)")
best <- do.call(rbind, lapply(split(cat6, cat6$fire_event), function(d) d[order(match(d$evidence_class, rank_ev), d$days_after_fire_start)[1], ]))
best <- best[order(-best$firms_frp_sum_mw), ]
best$severity_status <- ifelse(best$dofps_incident == "", "no DoFPS record",
                        ifelse(best$dofps_incident %in% sev$event_id, sev$map_status[match(best$dofps_incident, sev$event_id)], "not in severity analysis"))
first_firms <- as.Date(sapply(strsplit(best$firms_detection_dates, "; "), `[`, 1))

R <- list(
  firms_detections = nrow(det), firms_by_sensor = as.list(table(det$sensor)),
  firms_years = paste(range(substr(firms$first_date_utc, 1, 4)), collapse = "–"),
  firms_events = nrow(firms),
  events_matched = sum(ev$event_source == "FIRMS + DoFPS"), records_matched = nrow(matched),
  events_firms_only = sum(ev$event_source == "FIRMS only"),
  dofps_records = nrow(dof), dofps_supplemental_2026 = sum(grepl("supplemental_2026", dof$quality_flag)),
  dofps_only = sum(ev$event_source == "DoFPS only"),
  share_firms_matched = sum(ev$event_source == "FIRMS + DoFPS") / nrow(firms),
  share_dofps_matched = nrow(matched) / nrow(dof),
  median_area_matched_ha = median(matched$reported_area_ha), median_area_unmatched_ha = median(dof$reported_area_ha[is.na(dof$matched_event)]),
  firms_only_ge10_detections = sum(ev$event_source == "FIRMS only" & ev$n_detections >= 10),
  dates_inspected = nrow(top), mosaics_checked = nrow(chk), scenes_downloaded = sum(chk$download == "yes"),
  images_shown = nrow(cat6), fires_kept = nrow(best),
  fires_skipped = c("2025_ID317", "2023_ID87", "2024_ID258", "2024_ID260", "2025_ID295", "2025_ID341", "2024_ID184", "AF2025_04", "AF2023_01", "AF2019_12", "AF2025_09"),
  evidence_best = as.list(table(factor(best$evidence_class, rank_ev))),
  fires_no_dofps = best$fire_event[best$dofps_incident == ""],
  fires_no_dofps_gewog = best$gewog[best$dofps_incident == ""],
  fires_mapped = best$label[best$severity_status == "Mapped"],
  excluded_incident = "2025_ID353", excluded_area_ha = best$reported_area_ha[best$label == "2025_ID353"],
  timing_gap = local({ d <- cat6[cat6$label == "2025_ID351", ]; d <- d[order(d$acquisition_utc), ][1, ]; f <- as.Date(strsplit(d$firms_detection_dates, "; ")[[1]][1])
    list(label = d$label, image = substr(d$acquisition_utc, 1, 10), satellite = d$satellite, evidence = d$evidence_class,
         first_firms = as.character(f), days = as.numeric(f - as.Date(substr(d$acquisition_utc, 1, 10)))) }),
  days_after_start_range = range(best$days_after_fire_start),
  table = data.frame(fire = best$label, gewog = paste0(best$gewog, ", ", best$dzongkhag), dofps = ifelse(best$dofps_incident == "", "none", "yes"),
                     image = paste(best$satellite, substr(best$acquisition_btt, 1, 10)), day = best$days_after_fire_start,
                     evidence = best$evidence_class, frp_sum = best$firms_frp_sum_mw, reported_ha = best$reported_area_ha,
                     mapped_ha = best$mapped_area_ha, severity = best$severity_status))
write_json_pretty(R, tp("data/derived/results_active_fire.json"))
message(sprintf("results_active_fire.json: %d events, %d matched, %d FIRMS-only, %d fires kept", R$firms_events, R$events_matched, R$events_firms_only, R$fires_kept))
print(R$table)

# Block 12: Verify the official outputs ----
# What this does: reopens the result files written in this session and compares the key numbers with the
#   reference results in R/workshop_benchmarks.csv; then checks that every official output file was written now.
# What you should see: one PASS row per check, then "All ... checks and ... official files PASS".
# If a row FAILs: restart R and run the practical again from Block 01.
burn_verify(burn_run)
