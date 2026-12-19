"""Runs the QGIS steps of notebooks 00 and 02 to 06, and writes their numbers and maps. Run it with the Python of QGIS:
    python qgis_lessons.py <fire_toolkit> <work folder> <folder for maps> [forest type layer]
The forest type layer is the map of notebook 04 (layers.json); it stays outside the toolkit."""
import json, os, sys, csv
from pathlib import Path
from qgis.core import *
from qgis.PyQt.QtCore import QSize
from qgis.PyQt.QtGui import QColor
QgsApplication.setPrefixPath(os.environ["QGIS_PREFIX_PATH"], True); app = QgsApplication([], True); app.initQgis()
sys.path.append(os.path.join(QgsApplication.prefixPath(), "python", "plugins"))
import processing
from processing.core.Processing import Processing
Processing.initialize()
TK, W, M = (Path(x).resolve() for x in sys.argv[1:4]); W.mkdir(exist_ok=True, parents=True); M.mkdir(exist_ok=True, parents=True)
F = TK / "fires/MEWANG_2023"; ID = "MEWANG_2023_"; RES = TK / "qgis/results"; MAPS = F / "outputs/maps"; CRS = QgsCoordinateReferenceSystem("EPSG:32645")
run = lambda n, **k: processing.run(n, {a: str(b) if isinstance(b, Path) else b for a, b in k.items()})["OUTPUT"]
R = lambda p, n: QgsRasterLayer(str(p), n); V = lambda p, n="v": QgsVectorLayer(str(p), n)
EX = {}; N = {}


def calc(name, expr, layers):
    EX[name] = expr; run("native:rastercalc", LAYERS=layers, EXPRESSION=expr, OUTPUT=W / f"{name}.tif"); return R(W / f"{name}.tif", name)


def ha(layer):
    t = processing.run("native:rasterlayeruniquevaluesreport", {"INPUT": layer, "BAND": 1, "OUTPUT_TABLE": "memory:"})["OUTPUT_TABLE"]
    return {f"{x['value']:g}": round(x["m2"] / 1e4, 2) for x in t.getFeatures()}


def clip(layer, name, mask=None):
    run("gdal:cliprasterbymasklayer", INPUT=layer, MASK=mask or RES / "outline.gpkg", NODATA=-9999, KEEP_RESOLUTION=True, CROP_TO_CUTLINE=True, DATA_TYPE=6, OUTPUT=W / f"{name}.tif"); return R(W / f"{name}.tif", name)


def reclass(layer, name, rows, band=1):
    run("native:reclassifybytable", INPUT_RASTER=layer, RASTER_BAND=band, TABLE=[x for r in rows for x in r], NO_DATA=255, RANGE_BOUNDARIES=1, NODATA_FOR_MISSING=True, DATA_TYPE=0, OUTPUT=W / f"{name}.tif"); return R(W / f"{name}.tif", name)


def zonal(poly, raster, stats, band=1):
    f = next(run("native:zonalstatisticsfb", INPUT=poly, INPUT_RASTER=raster, RASTER_BAND=band, COLUMN_PREFIX="z_", STATISTICS=stats, OUTPUT="memory:").getFeatures()); return {a: f[a] for a in f.fields().names() if a.startswith("z_")}


out = V(RES / "outline.gpkg", "outline"); out.renderer().setSymbol(QgsFillSymbol.createSimple({"style": "no", "outline_color": "#111111", "outline_width": "0.5"}))
post = R(F / f"raw/{ID}post_20230213_masked.tif", "post"); post.loadNamedStyle(str(TK / "qgis/styles/natural_colour.qml")); pre = R(F / f"raw/{ID}pre_20230203_masked.tif", "pre"); dnbr = R(RES / "dnbr.tif", "dnbr")
full = pre.extent(); near = out.extent(); near.scale(1.15)


def picture(name, layers, ext, w=1100):
    s = QgsMapSettings(); s.setLayers(layers); s.setDestinationCrs(CRS); s.setExtent(ext); s.setOutputSize(QSize(w, int(w * ext.height() / ext.width()))); s.setBackgroundColor(QColor("#ffffff")); s.setOutputDpi(130)
    j = QgsMapRendererParallelJob(s); j.start(); j.waitForFinished(); j.renderedImage().save(str(M / f"{name}.png"))


def classes(l, items): l.setRenderer(QgsPalettedRasterRenderer(l.dataProvider(), 1, [QgsPalettedRasterRenderer.Class(v, QColor(c), t) for v, c, t in items])); return l


def ramp(l, lo, hi, cs):
    f = QgsColorRampShader(lo, hi); f.setColorRampType(QgsColorRampShader.Interpolated); f.setColorRampItemList([QgsColorRampShader.ColorRampItem(lo + (hi - lo) * i / (len(cs) - 1), QColor(c)) for i, c in enumerate(cs)])
    s = QgsRasterShader(); s.setRasterShaderFunction(f); r = QgsSingleBandPseudoColorRenderer(l.dataProvider(), 1, s); r.setClassificationMin(lo); r.setClassificationMax(hi); l.setRenderer(r); return l


# 00: the image table, the mask, the detections ---------------------------------------------------------------------------
rows = list(csv.DictReader(open(F / f"outputs/tables/{ID}image_inventory.csv", encoding="utf8"))); t = QgsVectorLayer((F / f"outputs/tables/{ID}image_inventory.csv").as_uri() + "?delimiter=,&detectTypes=yes&geomType=none", "images", "delimitedtext")
E0 = {p: f"\"phase\" = '{p}' AND \"valid\" >= 90" for p in ("before", "after")}
N["images"] = {"all": t.featureCount(), **{p: len(list(t.getFeatures(e))) for p, e in E0.items()}}
N["mask_ha"] = {w: ha(R(F / f"raw/{ID}{w}_{d}_mask.tif", "m")) for w, d in (("pre", "20230203"), ("post", "20230213"))}
raw = R(F / f"raw/{ID}pre_20230203.tif", "pre_raw"); mask = R(F / f"raw/{ID}pre_20230203_mask.tif", "pre_mask"); nir = calc("nir_clear", '"pre_raw@4" / ("pre_mask@1" = 0)', [raw, mask])
from osgeo import gdal
import numpy as np
a = nir.source(); x = gdal.Open(a); y = x.ReadAsArray().astype(float); y[y == x.GetRasterBand(1).GetNoDataValue()] = 0; pd = gdal.Open(pre.source()); z = pd.GetRasterBand(4).ReadAsArray().astype(float); N["mask_check_pixels_different"] = int((np.abs(y - z) > .5).sum())
pts = run("native:createpointslayerfromtable", INPUT=str(F / f"outputs/tables/{ID}hotspots.csv"), XFIELD="longitude", YFIELD="latitude", TARGET_CRS=QgsCoordinateReferenceSystem("EPSG:4326"), OUTPUT="memory:"); ptm = run("native:reprojectlayer", INPUT=pts, TARGET_CRS=CRS, OUTPUT="memory:")
box = run("native:rectanglesovalsdiamonds", INPUT=ptm, SHAPE=0, WIDTH=375, HEIGHT=375, SEGMENTS=5, OUTPUT="memory:"); N["detections"] = ptm.featureCount()
boxd = run("native:dissolve", INPUT=box, FIELD=[], OUTPUT="memory:"); N["pixels_ha"] = round(sum(f.geometry().area() for f in boxd.getFeatures()) / 1e4, 1); N["outline_ha"] = round(sum(f.geometry().area() for f in out.getFeatures()) / 1e4, 2)
box.renderer().setSymbol(QgsFillSymbol.createSimple({"color": "255,140,0,45", "outline_color": "#ff8c00", "outline_width": "0.4"})); ptm.renderer().setSymbol(QgsMarkerSymbol.createSimple({"name": "triangle", "color": "#e31a1c", "outline_color": "#ffffff", "size": "3.2"}))
yl = out.clone(); yl.renderer().setSymbol(QgsFillSymbol.createSimple({"style": "no", "outline_color": "#ffe600", "outline_width": "0.6"})); picture("q00_hotspots", [ptm, yl, box, post], near)
classes(mask, [(1, "#8c8c8c", "cloud"), (2, "#4d4d4d", "cloud shadow"), (3, "#7fd3ff", "snow"), (4, "#e6007e", "terrain shadow"), (5, "#0050ff", "water"), (6, "#ffcc00", "saturated")]); pr = pre.clone(); rp = raw; rp.loadNamedStyle(str(TK / "qgis/styles/natural_colour.qml")); picture("q00_mask", [mask, rp], full)

# 02: probability to burned area, and the samples -----------------------------------------------------------------------------
prob = R(F / f"outputs/py/{ID}RF_probability.tif", "probability"); N["rf"] = {}
for c in (30, 50, 70):
    l = calc(f"rf_{c}", f'"probability@1" > {c / 100}', [prob]); N["rf"][str(c)] = {"box": ha(l).get("1"), "outline": ha(clip(l, f"rf_{c}_in")).get("1")}
smp = V(F / f"outputs/gis/{ID}ml_samples.gpkg", "samples"); N["samples"] = {str(int(v)): sum(1 for f in smp.getFeatures(f'"burned" = {int(v)}')) for v in smp.uniqueValues(smp.fields().indexOf("burned"))}
smp.setRenderer(QgsCategorizedSymbolRenderer("burned", [QgsRendererCategory(v, QgsMarkerSymbol.createSimple({"name": "circle", "color": c, "outline_color": "#222222", "outline_width": "0.1", "size": "1.5"}), n) for v, c, n in ((1, "#e31a1c", "burned"), (0, "#ffffff", "unburned"))])); picture("q02_samples", [yl, smp, post], full)
picture("q02_probability", [out, ramp(prob, 0, 1, ["#f7f7f7", "#fee08b", "#f46d43", "#a50026"])], full)

# 03: agreement of two maps ------------------------------------------------------------------------------------------------------
d10 = calc("dnbr_map", '"dnbr@1" >= 0.1', [dnbr]); rbr = calc("rbr_map", '"rbr@1" >= 0.1', [R(RES / "rbr.tif", "rbr")]); ml = R(F / f"outputs/maps/{ID}ml_burned_rf.tif", "rf_map")
run("gdal:rasterize", INPUT=RES / "outline.gpkg", BURN=1, UNITS=1, WIDTH=10, HEIGHT=10, EXTENT=pre.extent(), NODATA=-9999, INIT=0, DATA_TYPE=0, OUTPUT=W / "outline_map.tif"); om = R(W / "outline_map.tif", "outline_map")
c = calc("compare", '"outline_map@1" * 10 + "rf_map@1"', [om, ml]); k = ha(c); tp, fn, fp, tn = (k.get(x, 0) for x in ("11", "10", "1", "0")); N["compare"] = {"both": tp, "outline_only": fn, "rf_only": fp, "neither": tn, "iou": round(tp / (tp + fn + fp), 3), "f1": round(2 * tp / (2 * tp + fn + fp), 3), "precision": round(tp / (tp + fp), 3), "recall": round(tp / (tp + fn), 3)}
v = calc("votes", '"dnbr_map@1" + "rbr_map@1" + "rf_map@1"', [d10, rbr, ml]); N["votes_box"] = ha(v); zone = run("native:buffer", INPUT=F / f"outputs/gis/{ID}hotspots.gpkg", DISTANCE=1000, SEGMENTS=30, DISSOLVE=True, OUTPUT=W / "zone.gpkg"); vz = clip(v, "votes_zone", W / "zone.gpkg"); N["votes_zone"] = ha(vz)
classes(c, [(11, "#7a1a1a", "both"), (10, "#f2a03d", "outline only"), (1, "#3b6fb6", "forest only"), (0, "#eeeeea", "neither")]); picture("q03_compare", [out, c], near)

# 04: overlays ---------------------------------------------------------------------------------------------------------------------
ter = R(F / f"raw/{ID}terrain.tif", "terrain"); el = reclass(ter, "elevation_band", [(a, a + 200, a // 100) for a in range(1800, 4200, 200)]); sl = reclass(ter, "slope_class", [(0, 5, 1), (5, 15, 2), (15, 30, 3), (30, 45, 4), (45, 90, 5)], 2)
N["elevation"] = ha(clip(el, "el_in")); N["slope"] = ha(clip(sl, "sl_in")); one = run("native:dissolve", INPUT=RES / "outline.gpkg", FIELD=[], OUTPUT="memory:"); N["terrain"] = {"elevation": zonal(one, ter, [2, 5, 6]), "slope": zonal(one, ter, [2], 2)}
rd = V(F / f"outputs/gis/{ID}roads_inside.gpkg", "roads"); N["roads_km"] = round(sum(f.geometry().length() for f in rd.getFeatures()) / 1000, 2)
if len(sys.argv) > 4:
    ft = run("native:extractbyextent", INPUT=sys.argv[4], EXTENT="751830,759830,3029780,3037780 [EPSG:32645]", CLIP=False, OUTPUT="memory:"); ft = run("native:reprojectlayer", INPUT=run("native:fixgeometries", INPUT=ft, OUTPUT="memory:"), TARGET_CRS=CRS, OUTPUT="memory:"); g = run("native:intersection", INPUT=ft, OVERLAY=one, OUTPUT="memory:"); N["forest"] = {}
    for f in g.getFeatures(): N["forest"][f["ForTyp"]] = round(N["forest"].get(f["ForTyp"], 0) + f.geometry().area() / 1e4, 2)
cols = ["#2c7bb6", "#abd9e9", "#ffffbf", "#fdae61", "#d7191c", "#7a1a1a"]; classes(el, [(v, cols[i], f"{v}00") for i, v in enumerate((20, 22, 24, 26, 28, 30))]); picture("q04_elevation", [out, el], full)

# 05: the same season in five years, burn against a ring of land around it ------------------------------------------------------------
S = [("2022", "2022-02-11_2022-04-13"), ("2023", "2023-02-13_2023-04-15"), ("2024", "2024-02-14_2024-04-15"), ("2025", "2025-02-14_2025-04-16"), ("2026", "2026-02-15_2026-04-17")]
b1 = run("native:buffer", INPUT=one, DISTANCE=300, SEGMENTS=20, DISSOLVE=True, OUTPUT="memory:"); b2 = run("native:buffer", INPUT=one, DISTANCE=1000, SEGMENTS=20, DISSOLVE=True, OUTPUT="memory:"); ring = run("native:difference", INPUT=b2, OVERLAY=b1, OUTPUT="memory:"); N["recovery"] = []
for yr, f in S:
    l = R(F / f"processed/recovery/{f}.tif", "r" + yr); bn, rg = zonal(one, l, [3], 3)["z_median"], zonal(ring, l, [3], 3)["z_median"]; N["recovery"].append({"year": yr, "burn": bn, "ring": rg, "gap": bn - rg})
sc = 1 if abs(N["recovery"][0]["burn"]) < 2 else 1e4
g0 = N["recovery"][0]["gap"]; drop = N["recovery"][1]["gap"] - g0
for x in N["recovery"]: x["regained_pct"] = round(100 * (1 - (x["gap"] - g0) / drop), 0); [x.__setitem__(q, round(x[q] / sc, 3)) for q in ("burn", "ring", "gap")]
r3 = R(MAPS / f"{ID}recovery_3yr_pct.tif", "recovery"); cl = reclass(r3, "recovery_class", [(-10000, 50, 1), (50, 80, 2), (80, 100, 3), (100, 10000, 4)]); N["recovery_map_ha"] = ha(cl); classes(cl, [(1, "#a6611a", "below 50 %"), (2, "#dfc27d", "50 to 80 %"), (3, "#80cdc1", "80 to 100 %"), (4, "#018571", "over 100 %")]); picture("q05_recovery", [out, cl, post], near)

# Layers of the interactive map: the whole box, 1000 x 1000, transparent where there is nothing
def overlay(name, layers):
    s = QgsMapSettings(); s.setLayers(layers); s.setDestinationCrs(CRS); s.setExtent(full); s.setOutputSize(QSize(1000, 1000)); s.setBackgroundColor(QColor(0, 0, 0, 0)); s.setOutputDpi(96)
    j = QgsMapRendererParallelJob(s); j.start(); j.waitForFinished(); j.renderedImage().save(str(M / f"{name}.png"))
sv = classes(R(RES / "severity_outline.tif", "sv"), [(1, "#ffffbf", "Low"), (2, "#fdae61", "Moderate-low"), (3, "#f46d43", "Moderate-high"), (4, "#a50026", "High")])
for n, l in (("map_after", [post]), ("map_before", [pre]), ("map_severity", [sv]), ("map_outline", [yl]), ("map_hotspots", [ptm]), ("map_recovery", [cl]), ("map_probability", [classes(R(W / "rf_50.tif", "rf"), [(1, "#d7191c", "burned")])])): overlay(n, l)
N["expressions"] = EX; N["filters"] = E0; (W / "qgis_lessons.json").write_text(json.dumps(N, indent=1)); print(json.dumps(N, indent=0))
