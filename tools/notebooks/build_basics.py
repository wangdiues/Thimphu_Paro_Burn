"""Write notebook_basics.ipynb and notebook_basics.Rmd from one source, so the text is the same in both.

    python tools/notebooks/build_basics.py <fire_toolkit>/notebooks
"""
import json, sys
from pathlib import Path

L = []                                        # (kind, ...) in reading order
md = lambda t: L.append(("md", t.strip()))
code = lambda name, py, r, fig="fig.width=11, fig.height=5": L.append(("code", name, py.strip(), r.strip(), fig))

md("""
This exercise maps the burn severity of one real fire, step by step: the Mewang fire in Thimphu, 12 February 2023.
It uses two Sentinel-2 images that come with the toolkit, so no account and no internet connection are needed.

The Python notebook (`notebook_basics.ipynb`) and the R Markdown notebook (`notebook_basics.Rmd`) read the same images and do the same
calculations. Run the steps in order, from top to bottom.
""")

md("""
## Loading and displaying satellite imagery

**Objective.** Open two satellite images, read the value of one pixel, and draw natural-colour and false-colour pictures.

**Inputs.** Two GeoTIFF files in `fires/MEWANG_2023/raw/`:

| File | What it is |
|---|---|
| `MEWANG_2023_pre_20230203_masked.tif` | before the fire, 3 February 2023 |
| `MEWANG_2023_post_20230213_masked.tif` | after the fire, 13 February 2023 |

Cloud, shadow and water are already removed from these files. Each file holds six bands: blue, green, red, near-infrared (NIR) and two
shortwave-infrared bands (SWIR1 and SWIR2).

### Step 1: find the files

The first cell loads the packages and finds the toolkit folder.
""")
code("setup", """
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt
import rasterio

# Find the fire_toolkit folder: this one, or a folder above it
root = Path.cwd()
while not (root / "fires" / "MEWANG_2023").exists():
    if root == root.parent:
        raise FileNotFoundError("Open this notebook from fire_toolkit/notebooks")
    root = root.parent

raw = root / "fires" / "MEWANG_2023" / "raw"
pre_file = raw / "MEWANG_2023_pre_20230203_masked.tif"
post_file = raw / "MEWANG_2023_post_20230213_masked.tif"
print(pre_file.name, "found:", pre_file.exists())
print(post_file.name, "found:", post_file.exists())
""", """
library(terra)

# Find the fire_toolkit folder: this one, or a folder above it
root <- normalizePath(getwd(), winslash = "/")
while (!dir.exists(file.path(root, "fires", "MEWANG_2023"))) {
  if (dirname(root) == root) stop("Open this notebook from fire_toolkit/notebooks")
  root <- dirname(root)
}

raw <- file.path(root, "fires", "MEWANG_2023", "raw")
pre_file <- file.path(raw, "MEWANG_2023_pre_20230203_masked.tif")
post_file <- file.path(raw, "MEWANG_2023_post_20230213_masked.tif")
cat(basename(pre_file), "found:", file.exists(pre_file), "\\n")
cat(basename(post_file), "found:", file.exists(post_file), "\\n")
""")
md("""
**Expected output.** Both files are reported as found. If one is not, open the notebook from the `notebooks` folder of the toolkit.

### Step 2: open the images

The files store reflectance multiplied by 10,000, because whole numbers take less space. Dividing by 10,000 gives reflectance: the share of
sunlight the ground sent back, from 0 to 1. A stored value of 0 means *no data*, so it becomes a missing value.
""")
code("load", """
def read_image(path):
    with rasterio.open(path) as src:
        image = src.read().astype("float32")
        info = src.meta
    image[:, (image == 0).all(axis=0)] = np.nan     # no data
    return image / 10000, info

pre, info = read_image(pre_file)
post, _ = read_image(post_file)
BLUE, GREEN, RED, NIR, SWIR1, SWIR2 = range(6)       # the order of the bands

pixel_size = info["transform"].a
print("bands, rows, columns:", pre.shape)
print("pixel size:", pixel_size, "m")
print("map projection:", info["crs"])
""", """
read_image <- function(path) {
  image <- rast(path)
  names(image) <- c("BLUE", "GREEN", "RED", "NIR", "SWIR1", "SWIR2")   # the order of the bands
  image / 10000                                     # no data (0) is read as NA
}

pre <- read_image(pre_file)
post <- read_image(post_file)

pixel_size <- res(pre)[1]
cat("bands, rows, columns:", nlyr(pre), nrow(pre), ncol(pre), "\\n")
cat("pixel size:", pixel_size, "m\\n")
cat("map projection: EPSG:", crs(pre, describe = TRUE)$code, "\\n", sep = "")
""")
md("""
**Expected output.** Six bands of 800 rows and 800 columns. Each pixel is 10 m wide, so the picture covers about 8 km by 8 km.

### Step 3: look at one pixel

An image is a table of numbers. Here are the six numbers of one pixel inside the burn, before and after the fire.
Python counts rows and columns from 0 and R counts from 1, so the same pixel has different numbers in the two languages.
""")
code("pixel", """
row, col = 471, 335                                  # a pixel inside the burn
print("band    before  after")
for i, name in enumerate(["BLUE", "GREEN", "RED", "NIR", "SWIR1", "SWIR2"]):
    print(f"{name:6s} {pre[i, row, col]:7.3f} {post[i, row, col]:6.3f}")
""", """
row <- 472; col <- 336                               # a pixel inside the burn
before <- unlist(pre[row, col]); after <- unlist(post[row, col])
cat("band    before  after\\n")
for (name in names(pre))
  cat(sprintf("%-6s %7.3f %6.3f\\n", name, before[name], after[name]))
""")
md("""
**Interpretation.** Near-infrared fell from 0.187 to 0.110 and SWIR2 rose from 0.103 to 0.176. Blue, green and red changed far less.
Healthy leaves reflect near-infrared strongly, and the moisture in them absorbs shortwave infrared. After a fire both effects disappear.

### Step 4: draw the pictures

A screen shows red, green and blue. Giving it the red, green and blue bands makes a **natural-colour** picture.
Giving it SWIR2, NIR and green makes a **false-colour** picture in which the burn stands out.
""")
code("display", """
def picture(image, bands):
    rgb = np.dstack([image[b] for b in bands])
    low, high = np.nanpercentile(rgb, (2, 98), axis=(0, 1))     # brighten: 2-98 % of the values
    rgb = np.clip((rgb - low) / (high - low), 0, 1)
    rgb[~np.isfinite(rgb)] = 1                                  # missing pixels are white
    return rgb

fig, axes = plt.subplots(2, 2, figsize=(11, 11))
axes[0, 0].imshow(picture(pre, (RED, GREEN, BLUE)));   axes[0, 0].set_title("Before: natural colour")
axes[0, 1].imshow(picture(post, (RED, GREEN, BLUE)));  axes[0, 1].set_title("After: natural colour")
axes[1, 0].imshow(picture(pre, (SWIR2, NIR, GREEN)));  axes[1, 0].set_title("Before: SWIR2, NIR, green")
axes[1, 1].imshow(picture(post, (SWIR2, NIR, GREEN))); axes[1, 1].set_title("After: SWIR2, NIR, green")
for ax in axes.flat:
    ax.axis("off")
plt.tight_layout()
plt.show()
""", """
picture <- function(image, bands, title) {
  rgb <- image[[bands]]
  for (b in bands) {                                            # brighten: 2-98 % of the values
    limits <- quantile(values(rgb[[b]], mat = FALSE), c(.02, .98), na.rm = TRUE)
    rgb[[b]] <- clamp((rgb[[b]] - limits[1]) / diff(limits), 0, 1)
  }
  plotRGB(rgb * 255, mar = c(1, 1, 2, 1), main = title)         # missing pixels are white
}

par(mfrow = c(2, 2))
picture(pre, c("RED", "GREEN", "BLUE"), "Before: natural colour")
picture(post, c("RED", "GREEN", "BLUE"), "After: natural colour")
picture(pre, c("SWIR2", "NIR", "GREEN"), "Before: SWIR2, NIR, green")
picture(post, c("SWIR2", "NIR", "GREEN"), "After: SWIR2, NIR, green")
""", "fig.width=11, fig.height=11")
md("""
**Expected output.** Four pictures of the same valley.

**Interpretation.** In natural colour the burn is a dull brown patch that is easy to miss. In false colour healthy forest is green and the burn
is dark red to magenta. White areas have no data, because cloud or cloud shadow was removed there.

**Try it.** Replace `SWIR2` by `SWIR1` in the last two pictures. Is the burn easier or harder to see?
""")

md("""
## Calculating NBR

**Objective.** Turn two bands into one number that is high for healthy vegetation and low for burned ground.

**Inputs.** The NIR and SWIR2 bands of both images, from the previous lesson.

The **Normalised Burn Ratio** compares the two bands that fire changes most:

`NBR = (NIR - SWIR2) / (NIR + SWIR2)`

Dividing by the sum keeps the result between -1 and 1 and removes part of the difference between sunny and shaded slopes.

### Step 5: calculate NBR before and after
""")
code("nbr", """
def nbr(image):
    return (image[NIR] - image[SWIR2]) / (image[NIR] + image[SWIR2])

nbr_pre = nbr(pre)
nbr_post = nbr(post)
print(f"burned pixel: NBR before {nbr_pre[row, col]:.2f}, after {nbr_post[row, col]:.2f}")

fig, axes = plt.subplots(1, 2, figsize=(11, 5))
for ax, layer, title in [(axes[0], nbr_pre, "NBR before the fire"), (axes[1], nbr_post, "NBR after the fire")]:
    drawn = ax.imshow(layer, cmap="RdYlGn", vmin=-0.5, vmax=0.8)
    ax.set_title(title)
    ax.axis("off")
fig.colorbar(drawn, ax=axes, shrink=0.8, label="NBR")
plt.show()
""", """
nbr <- function(image) (image$NIR - image$SWIR2) / (image$NIR + image$SWIR2)

nbr_pre <- nbr(pre)
nbr_post <- nbr(post)
cat(sprintf("burned pixel: NBR before %.2f, after %.2f\\n", nbr_pre[row, col][[1]], nbr_post[row, col][[1]]))

par(mfrow = c(1, 2))
colours <- hcl.colors(100, "RdYlGn")
plot(nbr_pre, col = colours, range = c(-.5, .8), fill_range = TRUE, axes = FALSE, main = "NBR before the fire")
plot(nbr_post, col = colours, range = c(-.5, .8), fill_range = TRUE, axes = FALSE, main = "NBR after the fire")
""")
md("""
**Expected output.** For the burned pixel, NBR falls from 0.29 to -0.23. On the maps, green is high NBR and red is low NBR.

**Interpretation.** The burn turns red in the second map. Other places are red in *both* maps: bare fields, rock and roads. They have
low NBR without having burned, so one image after the fire is not enough. The next lesson compares the two dates.
""")

md("""
## Calculating dNBR

**Objective.** Measure how much NBR fell between the two dates.

**Inputs.** `nbr_pre` and `nbr_post` from the previous lesson.

The **differenced Normalised Burn Ratio** is the value before minus the value after:

`dNBR = NBR before - NBR after`

A fall in NBR gives a *positive* dNBR. Ground that did not change is close to 0.

### Step 6: calculate and draw dNBR
""")
code("dnbr", """
dnbr = nbr_pre - nbr_post
print(f"burned pixel: dNBR {dnbr[row, col]:.2f}")
print(f"middle (median) dNBR of the whole picture: {np.nanmedian(dnbr):.2f}")

plt.figure(figsize=(8, 7))
plt.imshow(dnbr, cmap="inferno", vmin=0, vmax=0.8)
plt.colorbar(shrink=0.8, label="dNBR")
plt.title("dNBR: bright means a larger change")
plt.axis("off")
plt.show()
""", """
dnbr <- nbr_pre - nbr_post
cat(sprintf("burned pixel: dNBR %.2f\\n", dnbr[row, col][[1]]))
cat(sprintf("middle (median) dNBR of the whole picture: %.2f\\n", median(values(dnbr), na.rm = TRUE)))

plot(dnbr, col = hcl.colors(100, "Inferno"), range = c(0, .8), fill_range = TRUE, axes = FALSE,
     main = "dNBR: bright means a larger change")
""", "fig.width=8, fig.height=7")
md("""
**Expected output.** The burned pixel has a dNBR of 0.52. The middle value of the whole picture is close to 0, because most of the land did not burn.

**Interpretation.** The burn is the large bright patch. Smaller bright spots elsewhere are also change, but not necessarily fire: harvested
fields, drying grass and new shadow all lower NBR. A map of change is not yet a map of fire.

**Try it by hand.** A forest pixel has NIR 0.30 and SWIR2 0.08 before a fire, and NIR 0.12 and SWIR2 0.17 after it. What is its dNBR?
*Answer: NBR falls from 0.58 to -0.17, so dNBR is 0.75.*
""")

md("""
## Creating and interpreting a burn severity map

**Objective.** Group dNBR into severity classes, draw the map, and measure the area of each class.

**Inputs.** `dnbr` from the previous lesson, and the outline of the fire in `fires/MEWANG_2023/outputs/gis/`.

| dNBR | Class |
|---|---|
| below 0.10 | Unburned |
| 0.10 to below 0.27 | Low |
| 0.27 to below 0.44 | Moderate-low |
| 0.44 to below 0.66 | Moderate-high |
| 0.66 and above | High |

These limits are **provisional**. They come from North American forests and have not been calibrated in Bhutan.

### Step 7: classify and map
""")
code("classes", """
from matplotlib.colors import ListedColormap
from matplotlib.patches import Patch

limits = [0.10, 0.27, 0.44, 0.66]
names = ["Unburned", "Low", "Moderate-low", "Moderate-high", "High"]
colours = ["#e8ece6", "#f6d86b", "#f2a03d", "#d9552b", "#7a1a1a"]

severity = np.where(np.isfinite(dnbr), np.digitize(dnbr, limits), np.nan)      # 0 to 4; missing stays missing

ax = plt.figure(figsize=(8, 7)).gca()
ax.set_facecolor("#9db7c9")                                                    # missing pixels: blue-grey
ax.imshow(severity, cmap=ListedColormap(colours), vmin=-0.5, vmax=4.5, interpolation="nearest")
ax.set_title("Provisional burn severity, Mewang 2023")
ax.set_xticks([]); ax.set_yticks([])
keys = [Patch(facecolor=c, edgecolor="grey", label=n) for c, n in zip(colours + ["#9db7c9"], names + ["No data"])]
ax.legend(handles=keys, loc="lower left", framealpha=1)
plt.show()
""", """
limits <- c(0.10, 0.27, 0.44, 0.66)
names5 <- c("Unburned", "Low", "Moderate-low", "Moderate-high", "High")
colours <- c("#e8ece6", "#f6d86b", "#f2a03d", "#d9552b", "#7a1a1a")

severity <- classify(dnbr, cbind(c(-Inf, limits), c(limits, Inf), 0:4), right = FALSE)   # 0 to 4; missing stays missing

plot(severity, type = "classes", levels = names5, col = colours, colNA = "#9db7c9", axes = FALSE,
     mar = c(1, 1, 3, 9), main = "Provisional burn severity, Mewang 2023 (blue-grey = no data)")
""", "fig.width=8, fig.height=7")
md("""
### Step 8: measure the area

One pixel is 10 m by 10 m, which is 100 m² or 0.01 hectare. Count the pixels of a class, multiply by 0.01, and you have its area.

Change outside the fire must not be counted. The second column therefore counts only the pixels inside the fire outline.
""")
code("area", """
import geopandas as gpd
from rasterio.features import rasterize

outline = gpd.read_file(root / "fires/MEWANG_2023/outputs/gis/MEWANG_2023_burned_perimeter.gpkg").to_crs(info["crs"])
inside = rasterize(outline.geometry, out_shape=dnbr.shape, transform=info["transform"]) == 1
hectares = pixel_size ** 2 / 10000                  # area of one pixel

print(f"{'class':15s}{'whole picture':>15s}{'inside outline':>16s}")
for k, name in enumerate(names):
    print(f"{name:15s}{(severity == k).sum() * hectares:12.1f} ha{((severity == k) & inside).sum() * hectares:13.1f} ha")
print(f"{'No data':15s}{np.isnan(severity).sum() * hectares:12.1f} ha{(np.isnan(severity) & inside).sum() * hectares:13.1f} ha")
""", """
outline <- project(vect(file.path(root, "fires/MEWANG_2023/outputs/gis/MEWANG_2023_burned_perimeter.gpkg")), crs(dnbr))
inside <- values(rasterize(outline, dnbr, background = 0), mat = FALSE) == 1
class_of <- values(severity, mat = FALSE)
hectares <- pixel_size^2 / 10000                    # area of one pixel

cat(sprintf("%-15s%15s%16s\\n", "class", "whole picture", "inside outline"))
for (k in 0:4)
  cat(sprintf("%-15s%12.1f ha%13.1f ha\\n", names5[k + 1], sum(class_of == k, na.rm = TRUE) * hectares,
              sum(class_of == k & inside, na.rm = TRUE) * hectares))
cat(sprintf("%-15s%12.1f ha%13.1f ha\\n", "No data", sum(is.na(class_of)) * hectares, sum(is.na(class_of) & inside) * hectares))
""")
md("""
**Expected output.** Inside the outline: 119.1 ha low, 27.7 ha moderate-low, 5.8 ha moderate-high and 0.4 ha high.
Notebook 01 of the toolkit and QGIS give the same areas for this fire.

**Interpretation.**

* Low is the largest class, with nearly four fifths of the outline. A surface fire often looks weak from above, because pine crowns stay green.
* No pixel inside the outline is unburned. The outline was drawn around pixels with dNBR of 0.10 or more, so this proves nothing.
* The whole picture holds far more "low" pixels than the outline. Most of them are ordinary change outside the fire, so never report the area of
  the whole picture as burned area.
* *No data* is not *unburned*. Those pixels were hidden and nothing is known about them.
* The outline was itself drawn from satellite images, and nobody has checked these classes on the ground. The map is a **provisional** estimate.

**Next.** The complete notebooks add image search, automatic outlines, other indices, machine learning and uncertainty.
""")

out = Path(sys.argv[1])
cells = []
TITLE = "Notebook basics: a first burn severity map"
PY_HOW = "**How to run:** click a cell and press **Shift + Enter**, or choose *Run All*. Python packages: `numpy`, `matplotlib`, `rasterio`, `geopandas`."
R_HOW = "**How to run:** in RStudio click the green arrow of a chunk, or **Knit** for the whole page. R package: `terra`."
for n, (kind, *x) in enumerate([("md", f"# {TITLE}\n\n{L[0][1]}\n\n{PY_HOW}")] + L[1:]):
    if kind == "md":
        cells.append({"cell_type": "markdown", "id": f"text-{n:02d}", "metadata": {}, "source": x[0].splitlines(True)})
    else:
        cells.append({"cell_type": "code", "id": x[0], "execution_count": None, "metadata": {}, "outputs": [], "source": x[1].splitlines(True)})
nb = {"cells": cells, "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                                   "language_info": {"name": "python"}}, "nbformat": 4, "nbformat_minor": 5}
(out / "notebook_basics.ipynb").write_text(json.dumps(nb, indent=1, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
rmd = [f'---\ntitle: "{TITLE}"\noutput:\n  html_document:\n    toc: true\n    toc_float: true\n    theme: readable\n---\n\n{L[0][1]}\n\n{R_HOW}']
for kind, *x in L[1:]:
    rmd.append(x[0] if kind == "md" else f"```{{r {x[0]}, {x[3]}, message=FALSE, warning=FALSE}}\n{x[2]}\n```")
(out / "notebook_basics.Rmd").write_text("\n\n".join(rmd) + "\n", encoding="utf8", newline="\n")
print("wrote notebook_basics.ipynb and notebook_basics.Rmd to", out)
