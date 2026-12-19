"""Data for the interactive parts of notebook 01: image pairs for the slider, dNBR for the threshold tool, one worked pixel.

    python tools/notebooks/explore.py <fire_toolkit>
"""
import json, sys
from pathlib import Path
import geopandas as gpd, numpy as np, rasterio
from PIL import Image
from rasterio.features import rasterize
TK = Path(sys.argv[1]); LIB = Path(__file__).resolve().parents[2] / "notebook-library"; FIG = LIB / "figures"
B, G, R, N, S1, S2 = range(6); FIRE = "MEWANG_2023"; RAW = TK / "fires" / FIRE / "raw"


def read(name):
    with rasterio.open(RAW / f"{FIRE}_{name}.tif") as s: return s.read().astype("float64"), s.transform, s.crs


pre, t, crs = read("pre_20230203_masked"); post, _, _ = read("post_20230213_masked")
whole = {"before": read("pre_20230203")[0] / 1e4, "after": read("post_20230213")[0] / 1e4}        # nothing masked, for looking only
pre[:, (pre == 0).all(0)] = np.nan; post[:, (post == 0).all(0)] = np.nan
nbr = lambda a: (a[N] - a[S2]) / (a[N] + a[S2])
d = nbr(pre) - nbr(post)
out = gpd.read_file(TK / "fires" / FIRE / "outputs/py" / f"{FIRE}_provisional_outline.gpkg").to_crs(crs)
ref = rasterize(out.geometry, out_shape=d.shape, transform=t).astype(bool)

# The same stretch for both dates, so that the colours can be compared
for kind, bands in {"natural": (R, G, B), "infrared": (N, R, G), "burn": (S2, N, G)}.items():
    lo, hi = np.nanpercentile(np.concatenate([a[list(bands)].reshape(3, -1) for a in whole.values()], 1), (2, 98), axis=1)
    for when, a in whole.items():
        z = np.clip((np.dstack([a[b] for b in bands]) - lo) / (hi - lo), 0, 1)
        Image.fromarray((z * 255).astype("uint8")).save(FIG / f"explore_{kind}_{when}.webp", quality=80, method=6)

# Red = dNBR in steps of 0.01 (value - 100), 0 = no data; green = inside the provisional outline
edges = np.round(np.arange(-99, 155) / 100, 2)
code = np.clip(np.digitize(np.nan_to_num(d, nan=-9), edges), 1, 254).astype("uint8"); code[~np.isfinite(d)] = 0
z = np.dstack([code, np.where(ref, 255, 0).astype("uint8"), np.zeros_like(code)])
Image.fromarray(z).save(FIG / "explore_dnbr.webp", lossless=True, quality=100, method=6)
back = np.asarray(Image.open(FIG / "explore_dnbr.webp").convert("RGB")); assert (back == z).all()
for k in (10, 27, 44, 66): assert (code >= k + 100).sum() == (np.nan_to_num(d, nan=-9) >= k / 100).sum(), k

# One pixel of the moderate-high class whose neighbours look the same
best = None
for r, c in zip(*np.where(ref & (d >= .46) & (d < .62))):
    w = d[r - 1:r + 2, c - 1:c + 2]
    if np.isfinite(w).all() and (best is None or w.std() < best[0]): best = (w.std(), r, c)
_, r, c = best
px = {w: {k: round(float(a[b, r, c]) / 1e4, 4) for k, b in (("red", R), ("nir", N), ("swir2", S2))} for w, a in (("before", pre), ("after", post))}
far = json.loads((TK / "fires" / FIRE / "outputs/py" / f"{FIRE}_01_summary.json").read_text())["dnbr_offset"]
info = {"pixel": px, "offset": far, "box_ha": {f"{k/100:.2f}": round(float((np.nan_to_num(d, nan=-9) >= k / 100).sum()) / 100, 1) for k in (5, 10, 27, 44, 66)}, "outline_ha": round(ref.sum() / 100, 1)}
(LIB / "generated/explore.json").write_text(json.dumps(info, indent=1)); print(json.dumps(info))
