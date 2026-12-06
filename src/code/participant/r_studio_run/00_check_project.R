# Check the project | run once after 00_install_packages.R, before practical 01
# Open forest_fire_thimphu_paro.Rproj first, then open this file and click Source (Ctrl+Shift+S; on a Mac Cmd+Shift+S).

# Block 01: R and the spatial libraries ----
# What this does: prints the R version and the GDAL/PROJ/GEOS libraries used by terra and sf.
# Why: the reference results were made with R 4.4.0; very different versions can change the last decimals.
# What you should see: "R version 4.4.x" (4.3 to 4.5 also work) and a GDAL line.
cat(R.version.string, "\n")
if (requireNamespace("sf", quietly = TRUE)) {
  v <- sf::sf_extSoftVersion()
  cat("GDAL", v[["GDAL"]], "| PROJ", v[["PROJ"]], "| GEOS", v[["GEOS"]], "\n")
} else {
  stop("Package sf is missing: run r_studio_run/00_install_packages.R first.", call. = FALSE)
}

# Block 02: Find the project folder ----
# What this does: finds the extracted project folder, exactly as the practicals do.
# Why: if this fails, the practicals will fail too; fix it now.
# What you should see: "Project folder: D:/forest_fire_thimphu_paro" (Windows) or "/Users/<you>/forest_fire_thimphu_paro" (Mac).
is_project <- function(folder) {
  settings <- file.path(folder, "config", "settings.json")
  length(folder) == 1L && !is.na(folder) && nzchar(folder) && file.exists(settings) &&
    identical(jsonlite::read_json(settings)$package, "thimphu_paro_burn_severity")
}
candidates <- c(getwd(), dirname(getwd()))
if (requireNamespace("rstudioapi", quietly = TRUE) && rstudioapi::isAvailable()) {
  candidates <- c(rstudioapi::getActiveProject(), candidates)
}
script_path <- c(unlist(lapply(sys.frames(), function(frame) frame$ofile)),
  sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)))
if (length(script_path)) {
  candidates <- c(dirname(dirname(normalizePath(script_path[1], mustWork = FALSE))), candidates)
}
found <- Filter(is_project, unique(candidates))
if (!length(found)) {
  nested <- Filter(is_project, file.path(unique(candidates), "forest_fire_thimphu_paro"))
  if (length(nested)) {
    stop("The ZIP was extracted into a folder inside a folder: ", nested[[1]], "\n",
      "Move the contents of the inner folder up one level, or open the .Rproj inside it.", call. = FALSE)
  }
  stop("Project folder not found. In RStudio choose File > Open Project, open ",
    "forest_fire_thimphu_paro.Rproj, then run this file again.", call. = FALSE)
}
project_folder <- normalizePath(found[[1]], winslash = "/")
message("Project folder: ", project_folder)

# Block 03: Path length and free space ----
# What this does: checks that the folder path is short and that the drive has room for temporary files.
# Why: Windows refuses paths over 260 characters; a full rebuild needs about 3 GB of free space (on any system).
# What you should see: "Path length OK" and the free space in GB.
longest <- max(nchar(list.files(project_folder, recursive = TRUE, full.names = TRUE)))
if (longest > 250) {
  warning("Some paths are ", longest, " characters long: move the project to a shorter folder such as D:/forest_fire_thimphu_paro (Windows) or ~/forest_fire_thimphu_paro (Mac).")
} else {
  message("Path length OK (longest file path: ", longest, " characters)")
}
if (.Platform$OS.type == "windows") {
  drive <- substr(project_folder, 1, 2)
  free <- tryCatch({
    out <- system2("powershell", c("-NoProfile", "-Command",
      shQuote(sprintf("(Get-PSDrive %s).Free", substr(drive, 1, 1)))), stdout = TRUE)
    as.numeric(out[length(out)]) / 1024^3
  }, error = function(e) NA_real_, warning = function(w) NA_real_)
  if (length(free) == 1L && is.finite(free)) message(sprintf("Free space on %s %.1f GB%s", drive, free, if (free < 3) "  <- less than 3 GB: free some space before a rebuild" else ""))
} else {   # macOS and Linux: df reports free space in 1-KB blocks
  free <- tryCatch({
    out <- system2("df", c("-k", shQuote(project_folder)), stdout = TRUE)
    as.numeric(strsplit(trimws(out[length(out)]), "[[:space:]]+")[[1]][4]) / 1024^2
  }, error = function(e) NA_real_, warning = function(w) NA_real_)
  if (length(free) == 1L && is.finite(free)) message(sprintf("Free space on this disk %.1f GB%s", free, if (free < 10) "  <- less than 10 GB: free some space before Practical 01" else ""))
}

# Block 04: The key files ----
# What this does: checks supplied inputs and scripts before the workshop.
# Why: a missing file means the ZIP was not fully extracted.
# What you should see: a table where every row says TRUE, then "Ready for practical 01".
key_files <- c(
  "config/settings.json", "config/training_examples.json", "R/tp_common.R", "R/sci_figure.R",
  "R/recovery.R", "R/recovery_verify.R",
  "scripts/02_severity_mapping.R", "scripts/03_post_fire_recovery.R", "scripts/04_cbi_field_plan.R",
  "scripts/15_top6_active_fire.R", "scripts/16_active_fire_results.R",
  "data/inputs/dofps_incidents_paro_thimphu.csv", "data/inputs/event_imagery_inventory.csv",
  "data/inputs/study_area.gpkg", "data/inputs/dem_30m.tif", "data/inputs/forest_type_50m.tif",
  "data/inputs/validation/firms_points.csv", "data/inputs/validation/mcd64a1_burned_pixels.csv",
  sprintf("data/raw/landsat_annual_nbr/landsat_nbr_%d.tif", 2012:2025))
check <- data.frame(file = key_files, present = file.exists(file.path(project_folder, key_files)))
print(check, row.names = FALSE)
n_files <- length(list.files(project_folder, recursive = TRUE))
message("Files in the project: ", n_files)
if (!all(check$present)) stop("Some files are missing: extract the whole ZIP again.", call. = FALSE)
message("Ready for practical 01.")
