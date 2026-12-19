"""The QGIS practice (Gidakom fire, Mewang gewog, Bhutan, 2019): the same calculation as in the guide, on the same Landsat 8 scenes.

    python tools/notebooks/qgis_practice.py <fire_toolkit> <work folder>

Writes figures/qgis_practice_*.webp and generated/practice.json. Reads only the part of each scene that is needed.
"""
import json, sys, urllib.request
from pathlib import Path
import geopandas as gpd, matplotlib, matplotlib.pyplot as plt, numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from matplotlib.colors import ListedColormap
from matplotlib.patches import Patch, Rectangle
from PIL import Image
from rasterio.features import geometry_mask
from rasterio.windows import from_bounds
matplotlib.use("Agg")
plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans"], "font.size": 11, "axes.titlesize": 12, "axes.titleweight": "bold", "axes.titlecolor": "#0B2E3D"})
LIB = Path(__file__).resolve().parents[2] / "notebook-library"; TK = Path(sys.argv[1]); WORK = Path(sys.argv[2]); WORK.mkdir(exist_ok=True)
API = "https://planetarycomputer.microsoft.com/api"
SCENES = {"pre": "LC08_L2SP_138041_20190130_02_T1", "post": "LC08_L2SP_138041_20190303_02_T1"}
BOUNDARY = WORK / "boundary.geojson"    # geoBoundaries, Bhutan ADM2 (gbOpen), from github.com/wmgeolab/geoBoundaries
get = lambda u: json.loads(urllib.request.urlopen(u, timeout=60).read())

f = WORK / "mewang.gpkg"
if not f.exists():
    g = gpd.read_file(BOUNDARY, where="shapeName = 'Mewang'"); assert len(g) == 1; g.to_file(f)
area = gpd.read_file(f)
token = get(f"{API}/sas/v1/token/landsat-c2-l2")["token"]
items = {k: get(f"{API}/stac/v1/collections/landsat-c2-l2/items/{v}")["assets"] for k, v in SCENES.items()}

def read(job):
    role, band = job; out = WORK / f"{role}_{band}.tif"
    if not out.exists():
        with rasterio.open(items[role][band]["href"] + "?" + token) as s:
            b = area.to_crs(s.crs).total_bounds; w = from_bounds(b[0] - 600, b[1] - 600, b[2] + 600, b[3] + 600, s.transform).round_offsets().round_lengths()
            p = dict(driver="GTiff", width=int(w.width), height=int(w.height), count=1, dtype=s.dtypes[0], crs=s.crs, transform=s.window_transform(w), nodata=s.nodata, compress="deflate"); a = s.read(1, window=w)
        with rasterio.open(out, "w", **p) as d: d.write(a, 1)
    with rasterio.open(out) as d: return d.read(1), d.transform, d.crs

jobs = [(r, b) for r in SCENES for b in ("nir08", "swir22", "qa_pixel", "green")]
with ThreadPoolExecutor(4) as ex: D = dict(zip(jobs, ex.map(read, jobs)))
assert len({d[0].shape for d in D.values()}) == 1 and len({d[1] for d in D.values()}) == 1
_, t, crs = D["pre", "nir08"]
inside = ~geometry_mask(area.to_crs(crs).geometry, D["pre", "nir08"][0].shape, t)
raw = lambda r, b: D[r, b][0].astype(float)
refl = lambda r, b: np.where(raw(r, b) == 0, np.nan, raw(r, b) * 0.0000275 - 0.2)
nbr = {r: (raw(r, "nir08") - raw(r, "swir22")) * 0.0000275 / ((raw(r, "nir08") + raw(r, "swir22")) * 0.0000275 - 0.4) for r in SCENES}   # the formula in the guide
assert np.nanmax(np.abs(nbr["pre"] - (refl("pre", "nir08") - refl("pre", "swir22")) / (refl("pre", "nir08") + refl("pre", "swir22")))) < 1e-6
clear = (D["pre", "qa_pixel"][0] == 21824) & (D["post", "qa_pixel"][0] == 21824)
dnbr = np.where(clear & inside, nbr["pre"] - nbr["post"], np.nan)
cls = np.where(np.isfinite(dnbr), np.digitize(dnbr, [.10, .27, .44, .66]), np.nan)
# A rough polygon around the burn, like one drawn by hand: the hull of the fire outline with 100 m to spare
ref = gpd.read_file(TK / "fires/GIDAKOM_2019/reference/gidakom_2019_landsat_patch.gpkg").to_crs(crs)
hull = ref.union_all().convex_hull.buffer(100).simplify(60)
burn = ~geometry_mask([hull], inside.shape, t)
HA = .09; names = ["Unburned", "Low", "Moderate-low", "Moderate-high", "High"]
def stats(m):
    k = m & np.isfinite(dnbr); c = [round(float((cls[m] == i).sum() * HA), 1) for i in range(5)]
    return {"area_ha": round(float(m.sum() * HA), 1), "nodata_ha": round(float((m & ~k).sum() * HA), 1), "classes": c, "changed_ha": round(sum(c[1:]), 1),
            "nbr_pre": round(float(np.nanmedian(nbr["pre"][k])), 2), "nbr_post": round(float(np.nanmedian(nbr["post"][k])), 2), "clear_pct": round(100 * k.sum() / m.sum(), 1)}
out = {"scenes": SCENES, "gewog": stats(inside), "burn": stats(burn)}
far = inside & ~burn; out["background"] = round(float(np.nanmedian(dnbr[far])), 3)
(LIB / "generated/practice.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf8", newline="\n"); print(json.dumps(out), crs, len(hull.exterior.coords))

def save(fig, name):
    fig.savefig(LIB / "tmp.png", dpi=130, bbox_inches="tight", facecolor="white", pad_inches=.12); plt.close(fig)
    Image.open(LIB / "tmp.png").convert("RGB").save(LIB / "figures" / f"{name}.webp", quality=84, method=5); (LIB / "tmp.png").unlink()
def rgb(r):
    z = np.dstack([refl(r, b) for b in ("swir22", "nir08", "green")]); lo, hi = (0, 0, 0), (.3, .4, .15); return np.nan_to_num(np.clip((z - lo) / (np.array(hi) - lo), 0, 1), nan=1)
rr, cc = np.where(burn); pad = 25; H, W = inside.shape
win = (slice(max(rr.min() - pad, 0), min(rr.max() + pad, H)), slice(max(cc.min() - pad, 0), min(cc.max() + pad, W)))
def frame(ax, title, zoom, km):
    w = win if zoom else (slice(None), slice(None)); h, wd = inside[w].shape
    if not zoom: ax.contour(inside.astype(float), [.5], colors="#111", linewidths=1)
    ax.contour(burn[w].astype(float), [.5], colors="#0b5cad" if zoom != "dark" else "#ffe14d", linewidths=1.6); ax.set_title(title); ax.set_xticks([]); ax.set_yticks([])
    ax.add_patch(Rectangle((wd * .04, h * .95), km * 1000 / 30, h * .01, color="white", ec="black", lw=.6)); ax.text(wd * .04, h * .94, f"{km} km", fontsize=9, fontweight="bold", va="bottom", bbox=dict(fc="white", ec="none", pad=1, alpha=.75))
COL = ["#e8ece6", "#f6d86b", "#f2a03d", "#d9552b", "#7a1a1a"]; ND = "#9db7c9"
fig, ax = plt.subplots(1, 2, figsize=(12, 6.4), layout="constrained")
for a, r, d in zip(ax, SCENES, ("Before, 30 January 2019", "After, 3 March 2019")): a.imshow(rgb(r)[win], interpolation="nearest"); frame(a, d + ": SWIR2, NIR, green", "dark", 1)
save(fig, "qgis_practice_images")
fig, ax = plt.subplots(1, 3, figsize=(14, 5), layout="constrained")
for a, (z, l, cm, lo, hi) in zip(ax, ((nbr["pre"], "NBR before", "RdYlGn", -.3, .8), (nbr["post"], "NBR after", "RdYlGn", -.3, .8), (nbr["pre"] - nbr["post"], "dNBR", "inferno", -.1, .8))):
    im = a.imshow(z[win], cmap=cm, vmin=lo, vmax=hi, interpolation="nearest"); frame(a, l, "dark" if l == "dNBR" else True, 1); fig.colorbar(im, ax=a, shrink=.7)
save(fig, "qgis_practice_nbr")
fig, ax = plt.subplots(1, 2, figsize=(13, 6.6), layout="constrained")
for a, w, zoom, l, km in ((ax[0], (slice(None), slice(None)), False, "Mewang gewog", 5), (ax[1], win, True, "Around the burn", 1)):
    a.imshow(np.where(inside & ~np.isfinite(dnbr), 0, np.nan)[w], cmap=ListedColormap([ND]), interpolation="nearest"); a.imshow(cls[w], cmap=ListedColormap(COL), vmin=-.5, vmax=4.5, interpolation="nearest"); frame(a, l, zoom, km)
fig.legend(handles=[Patch(fc=c, ec="#777", label=l) for c, l in zip(COL + [ND], names + ["No data (masked)"])] + [plt.Line2D([], [], color="#0b5cad", label="Polygon around the burn")], loc="outside lower center", ncols=7, frameon=False); save(fig, "qgis_practice_severity")
