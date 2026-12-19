"""Pictures and result tables of the library that are not notebook outputs: cards, case studies, lesson pictures.

    python tools/notebooks/make_figures.py <fire_toolkit>

Everything is drawn from the example images and the result tables of the toolkit; no number is typed here.
"""
import json, sys, warnings
from pathlib import Path
import geopandas as gpd, matplotlib, matplotlib.pyplot as plt, numpy as np, pandas as pd, rasterio
from matplotlib.colors import ListedColormap, LightSource
from matplotlib.patches import Patch, Rectangle
from PIL import Image
from rasterio.features import rasterize
matplotlib.use("Agg"); warnings.filterwarnings("ignore")
plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans"], "font.size": 11, "axes.titlesize": 12, "axes.titleweight": "bold", "axes.titlecolor": "#0B2E3D"})

TK = Path(sys.argv[1]); LIB = Path(__file__).resolve().parents[2] / "notebook-library"
FIG = LIB / "figures"; FIG.mkdir(exist_ok=True)
B, G, R, N, S1, S2 = range(6)
COL = ["#e8ece6", "#f6d86b", "#f2a03d", "#d9552b", "#7a1a1a"]; NODATA = "#9db7c9"
CLASS = ["Unburned", "Low", "Moderate-low", "Moderate-high", "High"]
BREAKS = [.10, .27, .44, .66]
FIRES = {"gidakom": ("GIDAKOM_2019", "20190204", "20190316", "4 February 2019", "16 March 2019"),
         "mewang": ("MEWANG_2023", "20230203", "20230213", "3 February 2023", "13 February 2023")}


def read(fire, role, date, masked=True):
    with rasterio.open(TK / "fires" / fire / "raw" / f"{fire}_{role}_{date}{'_masked' if masked else ''}.tif") as s:
        a = s.read().astype("float32"); t, crs = s.transform, s.crs
    a[:, (a == 0).all(0)] = np.nan
    return a / 10000, t, crs


def rgb(a, bands, top=None):
    z = np.dstack([a[b] for b in bands])
    lo, hi = (0, np.array(top)) if top is not None else np.nanpercentile(z, (2, 98), axis=(0, 1))
    z = np.clip((z - lo) / (hi - lo), 0, 1); z[~np.isfinite(z)] = 1
    return z


nbr = lambda a: (a[N] - a[S2]) / (a[N] + a[S2])
F = {}
for key, (fire, d0, d1, t0, t1) in FIRES.items():
    pre, t, crs = read(fire, "pre", d0); post, _, _ = read(fire, "post", d1)
    src = TK / "fires" / fire / ("reference/gidakom_2019_landsat_patch.gpkg" if key == "gidakom" else f"outputs/py/{fire}_provisional_outline.gpkg")
    g = gpd.read_file(src).to_crs(crs)
    ref = rasterize(g.geometry, out_shape=pre.shape[1:], transform=t).astype(bool)
    r, c = np.where(ref); half = max(np.ptp(r), np.ptp(c)) // 2 + 40
    cr = int(np.clip((r.min() + r.max()) // 2, half, ref.shape[0] - half)); cc = int(np.clip((c.min() + c.max()) // 2, half, ref.shape[1] - half))
    F[key] = dict(fire=fire, pre=pre, post=post, dnbr=nbr(pre) - nbr(post), ref=ref, win=(slice(cr - half, cr + half), slice(cc - half, cc + half)), t0=t0, t1=t1)


def save(fig, name):
    fig.savefig(LIB / "tmp.png", dpi=130, bbox_inches="tight", facecolor="white", pad_inches=.12); plt.close(fig)
    im = Image.open(LIB / "tmp.png").convert("RGB"); im.save(FIG / f"{name}.webp", quality=84, method=5); (LIB / "tmp.png").unlink()


def panel(ax, img, title, f=None, outline=None, scale=True, **kw):
    w = f["win"] if f else (slice(None), slice(None))
    im = ax.imshow(img[w], interpolation="nearest", **kw)
    if outline: ax.contour(f["ref"][w].astype(float), [.5], colors=outline, linewidths=1.1)
    ax.set_title(title); ax.set_xticks([]); ax.set_yticks([])
    if scale:
        h, wd = img[w].shape[:2]
        ax.add_patch(Rectangle((wd * .04, h * .94), 100, h * .012, color="white", ec="black", lw=.6))
        ax.text(wd * .04, h * .925, "1 km", color="white", fontsize=9, fontweight="bold", va="bottom", path_effects=[matplotlib.patheffects.withStroke(linewidth=2, foreground="black")])
    return im


import matplotlib.patheffects
severity = lambda d: np.where(np.isfinite(d), np.digitize(d, BREAKS), np.nan)
for key, f in F.items():
    fig, ax = plt.subplots(2, 2, figsize=(10, 10.4), layout="constrained")
    panel(ax[0, 0], rgb(f["pre"], (R, G, B)), f"Before, {f['t0']}: natural colour", f)
    panel(ax[0, 1], rgb(f["post"], (R, G, B)), f"After, {f['t1']}: natural colour", f)
    panel(ax[1, 0], rgb(f["pre"], (S2, N, G)), "Before: SWIR2, NIR, green", f)
    panel(ax[1, 1], rgb(f["post"], (S2, N, G)), "After: SWIR2, NIR, green", f, "#ffe14d")
    save(fig, f"case_{key}_images")
    fig, ax = plt.subplots(figsize=(8.6, 7.4), layout="constrained"); ax.set_facecolor(NODATA)
    panel(ax, severity(f["dnbr"]), f"Provisional burn severity (dNBR classes), {f['t0']} to {f['t1']}", f, "#14323f", cmap=ListedColormap(COL), vmin=-.5, vmax=4.5)
    ax.legend(handles=[Patch(fc=c, ec="#777", label=l) for c, l in zip(COL + [NODATA], CLASS + ["No data (masked)"])] +
              [plt.Line2D([], [], color="#14323f", label="Fire outline")], loc="center left", bbox_to_anchor=(1.01, .5), frameon=False)
    save(fig, f"case_{key}_severity")
d, _, _ = read("GIDAKOM_2019", "during", "20190224", masked=False)
g = F["gidakom"]
fig, ax = plt.subplots(1, 2, figsize=(10, 5.3), layout="constrained")
panel(ax[0], rgb(d, (R, G, B), (.2, .2, .2)), "During, 24 February 2019: natural colour", g)
panel(ax[1], rgb(d, (S2, S1, N), (.55, .55, .55)), "During: SWIR2, SWIR1, NIR", g)
save(fig, "case_gidakom_during")

# Composites for the QGIS guide: each band stretched from 2 to 98 %, as in "Cumulative count cut"
fig, ax = plt.subplots(2, 4, figsize=(15, 7.9), layout="constrained")
for j, (name, bands) in enumerate([("Natural colour", (R, G, B)), ("Colour infrared", (N, R, G)), ("Burned area", (S2, N, G)), ("Active fire", (S2, S1, N))]):
    for i, (role, date) in enumerate((("pre", "Before"), ("post", "After"))):
        panel(ax[i, j], rgb(g[role], bands), f"{date}: {name.lower()} ({'-'.join(str(b + 1) for b in bands)})", g)
save(fig, "composites_gidakom")

m = F["mewang"]
# Lesson: what a pixel is
fig, ax = plt.subplots(1, 3, figsize=(12, 4.5), layout="constrained")
pic = rgb(m["post"], (S2, N, G)); w = m["win"]; row, col = 470, 335
panel(ax[0], pic, "About 4 km across", m, scale=False)
ax[0].add_patch(Rectangle((col - w[1].start - 30, row - w[0].start - 30), 60, 60, fill=False, ec="white", lw=1.6))
ax[1].imshow(pic[row - 30:row + 30, col - 30:col + 30], interpolation="nearest"); ax[1].set_title("600 m across"); ax[1].add_patch(Rectangle((24.5, 24.5), 10, 10, fill=False, ec="white", lw=1.6))
ax[2].imshow(pic[row - 5:row + 5, col - 5:col + 5], interpolation="nearest"); ax[2].set_title("100 m across: 10 by 10 pixels")
v = m["post"][N, row - 5:row + 5, col - 5:col + 5]
for i in range(10):
    for j in range(10): ax[2].text(j, i, f"{v[i, j] * 100:.0f}", ha="center", va="center", fontsize=8, color="white", path_effects=[matplotlib.patheffects.withStroke(linewidth=1.8, foreground="black")])
for a in ax: a.set_xticks([]); a.set_yticks([])
ax[0].set_title(f"{(w[1].stop - w[1].start) * 10 / 1000:.1f} km across")
save(fig, "lesson_pixels")

# Lesson: reflectance of a burned and an unburned pixel, before and after
fig, ax = plt.subplots(1, 2, figsize=(10.5, 4.2), sharey=True, layout="constrained")
for a, (rr, cc_, title) in zip(ax, [(471, 335, "A burned pixel"), (474, 89, "A forest pixel outside the fire")]):
    for img, c, l in ((m["pre"], "#2a78d6", "before"), (m["post"], "#eb6834", "after")):
        y = img[:, rr, cc_]; a.plot(range(6), y, "-o", color=c, lw=2, ms=8, mec="white", mew=1.5, label=l)
        if rr == 471: a.text(5.15, y[5], l, va="center", color="#333")
    a.axvspan(2.6, 3.4, color="#0B2E3D", alpha=.07, lw=0); a.axvspan(4.6, 5.4, color="#0B2E3D", alpha=.07, lw=0)
    a.set_xticks(range(6), ["Blue", "Green", "Red", "NIR", "SWIR1", "SWIR2"]); a.set_title(title); a.set_xlim(-.3, 5.9); a.set_ylim(0, .28)
    a.spines[["top", "right"]].set_visible(False); a.spines[["left", "bottom"]].set_color("#aaa"); a.grid(axis="y", color="#e6e6e6", lw=.8); a.set_axisbelow(True); a.tick_params(length=0)
ax[0].set_ylabel("Reflectance"); ax[1].legend(frameon=False, loc="upper left")
save(fig, "lesson_spectra")

# Data pages: terrain, masks, hotspots
with rasterio.open(TK / "fires/MEWANG_2023/raw/MEWANG_2023_terrain.tif") as s: ter = np.where(s.read() == -9999, np.nan, s.read())
shade = LightSource(315, 45).hillshade(ter[0], vert_exag=1, dx=10, dy=10)
fig, ax = plt.subplots(1, 3, figsize=(13, 4.6), layout="constrained")
ax[0].imshow(shade, cmap="gray"); e = ax[0].imshow(ter[0], cmap="YlGnBu_r", alpha=.45); fig.colorbar(e, ax=ax[0], shrink=.75, label="metres"); ax[0].set_title("Elevation")
e = ax[1].imshow(ter[1], cmap="Oranges", vmin=0, vmax=50); fig.colorbar(e, ax=ax[1], shrink=.75, label="degrees"); ax[1].set_title("Slope")
e = ax[2].imshow(ter[2], cmap="twilight", vmin=0, vmax=360); cb = fig.colorbar(e, ax=ax[2], shrink=.75, ticks=[0, 90, 180, 270, 360]); cb.ax.set_yticklabels(["N", "E", "S", "W", "N"]); ax[2].set_title("Aspect")
for a in ax: a.set_xticks([]); a.set_yticks([])
save(fig, "data_terrain")
with rasterio.open(TK / "fires/GIDAKOM_2019/raw/GIDAKOM_2019_post_20190316_mask.tif") as s: code = s.read(1)
raw_post, _, _ = read("GIDAKOM_2019", "post", "20190316", masked=False)
kept = np.isfinite(g["post"][0])
fig, ax = plt.subplots(1, 3, figsize=(13, 4.7), layout="constrained")
panel(ax[0], rgb(raw_post, (R, G, B), (.25, .25, .25)), "The image, 16 March 2019", scale=False)
codes = {0: ("#eef1ee", "clear"), 1: ("#2a78d6", "cloud or cirrus"), 2: ("#4a3aa7", "cloud shadow"), 3: ("#1baf7a", "snow or ice"), 4: ("#8a8a8a", "terrain shadow"), 5: ("#e87ba4", "water")}
pic = np.zeros((*code.shape, 3)); present = []
for k, (c, l) in codes.items():
    if (code == k).sum() > 50: pic[code == k] = matplotlib.colors.to_rgb(c); present.append(Patch(fc=c, ec="#777", label=l))
panel(ax[1], pic, "The mask codes", scale=False); ax[1].legend(handles=present, loc="lower right", fontsize=9, framealpha=1)
panel(ax[2], rgb(g["post"], (R, G, B)), "The masked image (white = removed)", scale=False)
save(fig, "data_masks")

# Banner of the Readme: the burn in three views, joined with slanted edges
m = F["mewang"]; sev = severity(m["dnbr"]); z = ListedColormap(COL)(np.nan_to_num(sev, nan=0).astype(int))[..., :3]; z[~np.isfinite(sev)] = matplotlib.colors.to_rgb(NODATA)
views = [rgb(m["post"], (R, G, B)), rgb(m["post"], (S2, N, G)), z]
H, W = 248, 1856; part = W // 3 + 60; out = np.ones((H, W, 3)); xx, yy = np.meshgrid(np.arange(W), np.arange(H))
for k, v in enumerate(views):
    h = 250; w_ = int(h * part / H); y0, x0 = 430 - h // 2, min(max(int(340 - w_ * .45), 0), v.shape[1] - w_)
    im = np.asarray(Image.fromarray((v[y0:y0 + h, x0:x0 + w_] * 255).astype("uint8")).resize((part, H), Image.LANCZOS)) / 255
    left = k * (W - part) // 2; edge = k * W / 3 + (H / 2 - yy) * .35 if k else np.zeros((H, W)) - 1
    layer = np.ones((H, W, 3)); layer[:, left:left + part] = im; ok = (xx > edge) & (xx >= left); out[ok] = layer[ok]
    if k: out[np.abs(xx - edge) < 3] = 1
Image.fromarray((out * 255).astype("uint8")).save(FIG / "banner.webp", quality=86, method=5)

# Result tables for the case-study pages, straight from the toolkit's own files
cases = {}
for key, f in F.items():
    T = TK / "fires" / f["fire"] / "outputs" / "tables"; tab = lambda n: pd.read_csv(T / f"{f['fire']}_{n}.csv")
    s = json.loads((TK / "fires" / f["fire"] / "outputs/py" / f"{f['fire']}_01_summary.json").read_text(encoding="utf8"))
    q = tab("sensitivity")["area_ha"].quantile([0, .05, .5, .95, 1]).round(1).tolist()
    iou = tab("map_agreement_iou"); v = iou.select_dtypes("number").values
    cases[key] = {"fire_id": f["fire"], "outline_ha": s["reference_ha"], "reported_ha": s["reported_ha"], "clear_pct": s["clear_both_pct"], "offset": s["dnbr_offset"],
                  "severity": [{"class": r["class"], "ha": r.inside_outline_ha} for _, r in tab("severity_areas").iterrows()],
                  "areas": tab("area_comparison").replace({np.nan: None}).to_dict("records"),
                  "methods": tab("burned_area_methods").replace({np.nan: None}).to_dict("records"),
                  "offsets": tab("offset_comparison").replace({np.nan: None})[["method", "offset", "outline_ha"]].to_dict("records"),
                  "sensitivity": q, "settings": len(tab("sensitivity")), "iou": [round(float(np.nanmin(v)), 2), round(float(np.nanmedian(v[~np.eye(len(v), dtype=bool)])), 2)]}
cases = json.loads(json.dumps(cases, default=float).replace("NaN", "null"))
(LIB / "generated/cases.json").write_text(json.dumps(cases, indent=1, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
print(len(list(FIG.glob("*.webp"))), "figures"); print(json.dumps({k: {x: v[x] for x in ("outline_ha", "reported_ha", "clear_pct", "offset", "sensitivity", "settings", "iou")} for k, v in cases.items()}))
