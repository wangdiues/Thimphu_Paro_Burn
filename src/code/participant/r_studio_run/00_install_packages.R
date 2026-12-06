# Install the R packages for the four practicals | run once on each laptop, before the workshop
# Open forest_fire_thimphu_paro.Rproj, open this file and click Source. Needs internet; 5-15 minutes the first time.
# Works on Windows and macOS (Intel and Apple silicon): packages come ready-made from CRAN, no compiler needed.

# Block 01: List the packages ----
# What this does: lists the required packages and the versions used to make the reference results.
# Why: the same versions give the same numbers; the list is compared with your laptop in Block 03.
# What you should see: nothing printed; "reference" appears in the Environment pane.
# Reference laptop: R 4.4.0 on Windows 11, GDAL 3.10.1, PROJ 9.5.1, GEOS 3.13.0 (2026-11-30).
reference <- c(
  jsonlite = "2.0.0", terra = "1.8.93", sf = "1.0.24", ggplot2 = "4.0.3",
  openxlsx = "4.2.8.1", patchwork = "1.3.1", ggspatial = "1.1.10", ggrepel = "0.9.6",
  scales = "1.4.0", lme4 = "1.1.37", emmeans = "1.11.2", pbkrtest = "0.5.5", spdep = "1.3.13",
  exactextractr = "0.10.0", ragg = "1.4.0", png = "0.1.8", systemfonts = "1.3.2",
  rstudioapi = "0.17.1")

# Block 02: Install the missing packages ----
# What this does: checks R, makes sure you have a personal package folder you can write to, then installs the
#   packages that are missing or older than the reference, as ready-made binaries from CRAN (Windows and macOS).
# Why: binaries install in minutes and need no compiler (no Rtools on Windows, no Xcode tools on a Mac).
# What you should see: "Installing: ..." and download progress, or "All packages are already installed."
#   If the Wi-Fi drops, "Trying again (attempt 2 of 3) ..." and the failed packages download again.
if (getRversion() < "4.3.0") {
  stop("This is ", R.version.string, ". The practicals need R 4.3 or newer: install the current R from ",
    "https://cloud.r-project.org, restart RStudio and run this file again.", call. = FALSE)
}
if (.Platform$pkgType == "source") {   # R from Homebrew, conda or Linux: CRAN has no ready-made packages for it
  stop("This R installs packages from source code, which needs compilers and the GDAL, GEOS and PROJ libraries. ",
    "Install R from https://cloud.r-project.org (the official Windows or macOS installer), then run this file again.",
    call. = FALSE)
}
# A fresh R cannot always write to its own library (for example C:/Program Files/R): use the personal folder instead.
user_lib <- Sys.getenv("R_LIBS_USER")
if (nzchar(user_lib) && file.access(.libPaths()[1], 2) != 0) {
  dir.create(user_lib, recursive = TRUE, showWarnings = FALSE)
  .libPaths(c(user_lib, .libPaths()))
  message("Packages go to your personal folder: ", normalizePath(user_lib, winslash = "/"))
}
options(timeout = max(600, getOption("timeout")),   # 10 min per download: sf and terra are large on slow Wi-Fi
  install.packages.compile.from.source = "never")    # never compile, even if a newer source version exists
outdated <- function() {   # packages that are missing or older than the reference version
  Filter(function(p) {
    have <- tryCatch(packageVersion(p), error = function(e) NULL)
    is.null(have) || have < package_version(reference[[p]])
  }, names(reference))
}
missing <- outdated()
if (!length(missing)) message("All packages are already installed.")
for (attempt in 1:3) {   # a dropped connection fails some downloads: try those again, up to 3 times
  if (!length(missing)) break
  if (attempt > 1) { message("Trying again (attempt ", attempt, " of 3) for: ", paste(missing, collapse = ", ")); Sys.sleep(10) }
  else message("Installing: ", paste(missing, collapse = ", "))
  try(install.packages(missing, lib = .libPaths()[1], repos = "https://cloud.r-project.org", type = "binary",
    dependencies = c("Depends", "Imports", "LinkingTo")))
  still <- outdated()
  # On an older R, CRAN may have no newer binary: the older version is kept (it works); retry only missing packages.
  missing <- if (identical(still, missing)) setdiff(still, rownames(installed.packages())) else still
}

# Block 03: Compare with the reference versions ----
# What this does: prints your R, GDAL and package versions next to the reference versions.
# Why: newer versions normally give the same tables; tiny differences in figures or last decimals are possible.
# What you should see: a table with status "same" or "different version" (both fine), then "Ready."
installed <- vapply(names(reference), function(p) {
  if (requireNamespace(p, quietly = TRUE)) as.character(packageVersion(p)) else NA_character_
}, "")
check <- data.frame(package = names(reference), reference = reference, installed = installed,
  status = ifelse(is.na(installed), "MISSING", ifelse(installed == reference, "same", "different version")),
  row.names = NULL)
cat("\n", R.version.string, "(reference: R version 4.4.0)\n")
if (requireNamespace("sf", quietly = TRUE)) {
  v <- sf::sf_extSoftVersion()
  cat("GDAL", v[["GDAL"]], "| PROJ", v[["PROJ"]], "| GEOS", v[["GEOS"]],
    "(reference: GDAL 3.10.1 | PROJ 9.5.1 | GEOS 3.13.0)\n\n")
}
print(check, row.names = FALSE)
if (any(check$status == "MISSING")) {
  stop("Some packages did not install: ", paste(check$package[check$status == "MISSING"], collapse = ", "),
    ". Check the internet connection and run this file again.", call. = FALSE)
}
message("Ready. Open r_studio_run/00_check_project.R next.")
