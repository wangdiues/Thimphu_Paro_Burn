"""Builds fire_toolkit/qgis: results, styles, models, print layout and the project. Run it with the Python of QGIS:

    python-qgis-ltr qgis_toolkit.py <fire_toolkit> build|check <copy of the toolkit for the check>
GRASS must be found (start it as qgis-ltr.bat does), because the outline uses r.neighbors.
"""
import json, os, sys
from pathlib import Path
from qgis.core import *
from qgis.PyQt.QtCore import QRectF, Qt
from qgis.PyQt.QtGui import QColor, QFont
QgsApplication.setPrefixPath(os.environ["QGIS_PREFIX_PATH"], True)
app = QgsApplication([], True); app.initQgis()
sys.path.append(os.path.join(QgsApplication.prefixPath(), "python", "plugins"))
import processing
from processing.core.Processing import Processing
Processing.initialize()
TK, MODE = Path(sys.argv[1]).resolve(), sys.argv[2]
Q, FIRE = TK / "qgis", "MEWANG_2023"
RAW = TK / "fires" / FIRE / "raw"; RES = Q / "results"; MODELS = Q / "models"; STYLES = Q / "styles"
PRE, POST = RAW / f"{FIRE}_pre_20230203_masked.tif", RAW / f"{FIRE}_post_20230213_masked.tif"
HOT = TK / "fires" / FIRE / "outputs/gis" / f"{FIRE}_hotspots.gpkg"
run = lambda name, **k: processing.run(name, k)
BREAKS = [-10, .1, 0, .1, .27, 1, .27, .44, 2, .44, .66, 3, .66, 10, 4]
E_NBR, E_NDVI = '("{0}@4" - "{0}@6") / ("{0}@4" + "{0}@6")', '("{0}@4" - "{0}@3") / ("{0}@4" + "{0}@3")'
E_DNBR = '"{0}@1" - "{1}@1"'; E_RDNBR = '"{0}@1" / sqrt(abs("{1}@1") + 0.000001) / (abs("{1}@1") >= 0.05)'; E_RBR = '"{0}@1" / ("{1}@1" + 1.001)'
EXPR = [("nbr_pre", E_NBR.format("pre")), ("nbr_post", E_NBR.format("post")), ("ndvi_pre", E_NDVI.format("pre")), ("ndvi_post", E_NDVI.format("post")),
        ("dnbr", E_DNBR.format("nbr_pre", "nbr_post")), ("rdnbr", E_RDNBR.format("dnbr", "nbr_pre")), ("rbr", E_RBR.format("dnbr", "nbr_pre"))]
COL = ["#1a9850", "#ffffbf", "#fdae61", "#f46d43", "#a50026"]; CLASS = ["Unburned", "Low", "Moderate-low", "Moderate-high", "High"]


# ---- models: the same tools a learner clicks, joined together ---------------------------------------------------------
def model(name, title, help_text, inputs, steps):
    """inputs: parameter definitions; steps: (id, algorithm, {parameter: value}, {output: (name, text)}); values: 'in:x', 'out:step.OUTPUT' or constants"""
    m = QgsProcessingModelAlgorithm(title, "Burn severity", name); m.setHelpContent({"ALG_DESC": help_text, "ALG_CREATOR": "Bhutan Fire Toolkit"})
    S = QgsProcessingModelChildParameterSource
    for i, p in enumerate(inputs):
        c = QgsProcessingModelParameter(p.name()); c.setPosition(__import__("qgis.PyQt.QtCore", fromlist=["QPointF"]).QPointF(150, 100 + 110 * i)); m.addModelParameter(p, c)
    from qgis.PyQt.QtCore import QPointF

    def src(v):
        if isinstance(v, list) and v and isinstance(v[0], str) and v[0][:3] in ("in:", "out"): return [src(x)[0] for x in v]
        if isinstance(v, str) and v.startswith("in:"): return [S.fromModelParameter(v[3:])]
        if isinstance(v, str) and v.startswith("out:"): return [S.fromChildOutput(*v[4:].split("."))]
        return [S.fromStaticValue(v)]
    for i, (cid, alg, params, outs) in enumerate(steps):
        c = QgsProcessingModelChildAlgorithm(alg); c.setChildId(cid); c.setDescription(cid.replace("_", " ")); c.setPosition(QPointF(430 + 250 * (i % 3), 100 + 110 * i))
        for k, v in params.items(): c.addParameterSources(k, src(v))
        mo = {}
        for o, (n, t) in outs.items():
            x = QgsProcessingModelOutput(n, t); x.setChildId(cid); x.setChildOutputName(o); x.setPosition(QPointF(1250, 100 + 110 * i)); mo[n] = x
        c.setModelOutputs(mo); m.addChildAlgorithm(c)
    m.updateDestinationParameters()
    ok = m.toFile(str(MODELS / f"{name}.model3")); bad = [c for c in m.childAlgorithms() if not m.childAlgorithm(c).algorithm()]
    if not ok or bad: raise SystemExit(f"model {name}: {ok} {bad}")


def models():
    R, V = QgsProcessingParameterRasterLayer, QgsProcessingParameterVectorLayer
    calc = "native:modelerrastercalc"
    model("calculate_indices", "1 Calculate NBR and NDVI", "NBR and NDVI before and after the fire, from two prepared six-band images (band 3 red, 4 NIR, 6 SWIR2).",
          [R("pre", "Image before the fire"), R("post", "Image after the fire")],
          [(n, calc, {"LAYERS": [f"in:{w}"], "EXPRESSION": e.format("A")}, {"OUTPUT": (t, t)}) for n, w, e, t in
           (("nbr_pre", "pre", E_NBR, "NBR before"), ("nbr_post", "post", E_NBR, "NBR after"), ("ndvi_pre", "pre", E_NDVI, "NDVI before"), ("ndvi_post", "post", E_NDVI, "NDVI after"))])
    model("calculate_dnbr", "2 Calculate dNBR, RdNBR and RBR", "The change in NBR, and the two indices that compare it with the vegetation before the fire.",
          [R("nbr_pre", "NBR before the fire"), R("nbr_post", "NBR after the fire")],
          [("dnbr", calc, {"LAYERS": ["in:nbr_pre", "in:nbr_post"], "EXPRESSION": E_DNBR.format("A", "B")}, {"OUTPUT": ("dNBR", "dNBR")}),
           ("rdnbr", calc, {"LAYERS": ["out:dnbr.OUTPUT", "in:nbr_pre"], "EXPRESSION": E_RDNBR.format("A", "B")}, {"OUTPUT": ("RdNBR", "RdNBR")}),
           ("rbr", calc, {"LAYERS": ["out:dnbr.OUTPUT", "in:nbr_pre"], "EXPRESSION": E_RBR.format("A", "B")}, {"OUTPUT": ("RBR", "RBR")})])
    table = dict(RASTER_BAND=1, RANGE_BOUNDARIES=1, NODATA_FOR_MISSING=True, DATA_TYPE=0, NO_DATA=255)
    model("classify_severity", "3 Classify burn severity", "Five provisional dNBR classes: 0 unburned, 1 low, 2 moderate-low, 3 moderate-high, 4 high. Not calibrated for Bhutan.",
          [R("dnbr", "dNBR")], [("classes", "native:reclassifybytable", {"INPUT_RASTER": "in:dnbr", "TABLE": BREAKS, **table}, {"OUTPUT": ("Severity", "Severity")})])
    near = {"size": 3, "-c": True, "GRASS_REGION_CELLSIZE_PARAMETER": 0}
    model("outline_burned_area", "4 Outline the burned area", "A provisional outline: dNBR of 0.10 or more, single pixels removed, patches of at least 1 ha with half their area within 1 km of a fire detection. Needs the GRASS tools that come with QGIS.",
          [R("dnbr", "dNBR"), V("hotspots", "Fire detections (points)", [QgsProcessing.SourceType.VectorPoint])],
          [("burned_or_not", "native:reclassifybytable", {"INPUT_RASTER": "in:dnbr", "TABLE": [-10, .1, 0, .1, 10, 1], **table}, {}),
           ("no_data_is_0", "native:fillnodata", {"INPUT": "out:burned_or_not.OUTPUT", "BAND": 1, "FILL_VALUE": 0}, {}),
           ("shrink", "grass:r.neighbors", {"input": "out:no_data_is_0.OUTPUT", "method": 3, **near}, {}),
           ("grow", "grass:r.neighbors", {"input": "out:shrink.output", "method": 4, **near}, {}),
           ("polygons", "gdal:polygonize", {"INPUT": "out:grow.output", "BAND": 1, "FIELD": "DN", "EIGHT_CONNECTEDNESS": True}, {}),
           ("repair", "native:fixgeometries", {"INPUT": "out:polygons.OUTPUT", "METHOD": 1}, {}),
           ("large_patches", "native:extractbyexpression", {"INPUT": "out:repair.OUTPUT", "EXPRESSION": '"DN" = 1 AND area(@geometry) >= 9999'}, {}),
           ("zone", "native:buffer", {"INPUT": "in:hotspots", "DISTANCE": 1000, "SEGMENTS": 30, "DISSOLVE": True}, {}),
           ("overlap", "native:calculatevectoroverlaps", {"INPUT": "out:large_patches.OUTPUT", "LAYERS": ["out:zone.OUTPUT"]}, {}),
           ("near_the_fire", "native:extractbyexpression", {"INPUT": "out:overlap.OUTPUT", "EXPRESSION": "attribute(array_first(array_filter(map_akeys(attributes()), right(@element, 3) = '_pc'))) >= 50"}, {"OUTPUT": ("Outline", "Outline")})])


# ---- results, made by running the models -------------------------------------------------------------------------------
def alg(name):
    m = QgsProcessingModelAlgorithm(); assert m.fromFile(str(MODELS / f"{name}.model3")), name; return m


def go(name, res, **inputs):
    m = alg(name); p = {k: str(v) for k, v in inputs.items()}; names = {"NBR before": "nbr_pre", "NBR after": "nbr_post", "NDVI before": "ndvi_pre", "NDVI after": "ndvi_post"}
    for d in m.destinationParameterDefinitions():
        k = names.get(d.description(), d.description().lower()); p[d.name()] = str(res / (k + (".gpkg" if k == "outline" else ".tif")))
    return processing.run(m, p)


def results(res):
    res.mkdir(exist_ok=True)
    go("calculate_indices", res, pre=PRE, post=POST); go("calculate_dnbr", res, nbr_pre=res / "nbr_pre.tif", nbr_post=res / "nbr_post.tif")
    go("classify_severity", res, dnbr=res / "dnbr.tif"); go("outline_burned_area", res, dnbr=res / "dnbr.tif", hotspots=HOT)
    run("gdal:cliprasterbymasklayer", INPUT=str(res / "severity.tif"), MASK=str(res / "outline.gpkg"), NODATA=255, KEEP_RESOLUTION=True, CROP_TO_CUTLINE=True, OUTPUT=str(res / "severity_outline.tif"))


def numbers(res):
    def classes(f):
        t = run("native:rasterlayeruniquevaluesreport", INPUT=str(res / f), BAND=1, OUTPUT_TABLE="memory:")["OUTPUT_TABLE"]
        a = {int(x["value"]): x["m2"] / 1e4 for x in t.getFeatures()}; return [round(a.get(k, 0), 2) for k in range(5)]
    g = QgsVectorLayer(str(res / "outline.gpkg")); far = run("native:buffer", INPUT=str(HOT), DISTANCE=2000, SEGMENTS=30, DISSOLVE=True, OUTPUT="memory:")["OUTPUT"]
    box = run("native:extenttolayer", INPUT="751830,759830,3029780,3037780 [EPSG:32645]", OUTPUT="memory:")["OUTPUT"]
    away = run("native:difference", INPUT=box, OVERLAY=far, OUTPUT="memory:")["OUTPUT"]
    z = next(run("native:zonalstatisticsfb", INPUT=away, INPUT_RASTER=str(res / "dnbr.tif"), RASTER_BAND=1, COLUMN_PREFIX="d_", STATISTICS=[0, 3], OUTPUT="memory:")["OUTPUT"].getFeatures())
    return {"version": Qgis.version().split("-")[0], "outline_ha": round(sum(f.geometry().area() for f in g.getFeatures()) / 1e4, 2), "patches": g.featureCount(), "box_ha": classes("severity.tif"), "classes_ha": classes("severity_outline.tif"), "background": round(z["d_median"], 4)}


# ---- styles, project, layout -----------------------------------------------------------------------------------------------
def rgb(layer, bands, limits):
    r = QgsMultiBandColorRenderer(layer.dataProvider(), *bands)
    for b, (lo, hi), put in zip(bands, limits, (r.setRedContrastEnhancement, r.setGreenContrastEnhancement, r.setBlueContrastEnhancement)):
        c = QgsContrastEnhancement(layer.dataProvider().dataType(b)); c.setMinimumValue(lo); c.setMaximumValue(hi); c.setContrastEnhancementAlgorithm(QgsContrastEnhancement.StretchToMinimumMaximum); put(c)
    layer.setRenderer(r)


def ramp(layer, name, lo, hi):
    c = QgsStyle.defaultStyle().colorRamp(name); f = QgsColorRampShader(lo, hi, c); f.setColorRampType(QgsColorRampShader.Interpolated)
    n = 6; f.setColorRampItemList([QgsColorRampShader.ColorRampItem(lo + (hi - lo) * i / n, c.color(i / n), f"{lo + (hi - lo) * i / n:.2f}") for i in range(n + 1)])
    s = QgsRasterShader(); s.setRasterShaderFunction(f); r = QgsSingleBandPseudoColorRenderer(layer.dataProvider(), 1, s); r.setClassificationMin(lo); r.setClassificationMax(hi); layer.setRenderer(r)


def keep(layer, name):
    _, ok = layer.saveNamedStyle(str(STYLES / f"{name}.qml")); assert ok, name


def project():
    import numpy as np
    p = QgsProject.instance(); p.clear(); p.setTitle("Forest Fire Burn Severity: Mewang 2023"); p.setCrs(QgsCoordinateReferenceSystem("EPSG:32645")); p.setFilePathStorage(Qgis.FilePathType.Relative)
    root = p.layerTreeRoot(); G = {k: root.addGroup(k) for k in ("Results", "Images")}
    def add(path, name, group, show=False, vector=False):
        l = QgsVectorLayer(str(path), name) if vector else QgsRasterLayer(str(path), name); assert l.isValid(), path
        p.addMapLayer(l, False); G[group].addLayer(l).setItemVisibilityChecked(show); return l
    o = add(RES / "outline.gpkg", "outline", "Results", True, True); o.renderer().setSymbol(QgsFillSymbol.createSimple({"color": "0,0,0,0", "style": "no", "outline_color": "#111111", "outline_width": "0.25"})); keep(o, "outline")
    h = add(HOT, "hotspots", "Results", False, True); h.renderer().setSymbol(QgsMarkerSymbol.createSimple({"name": "triangle", "color": "#e31a1c", "outline_color": "#ffffff", "size": "3"})); keep(h, "hotspots")
    s = add(RES / "severity_outline.tif", "severity_outline", "Results", True); s2 = add(RES / "severity.tif", "severity", "Results")
    for l in (s, s2): l.setRenderer(QgsPalettedRasterRenderer(l.dataProvider(), 1, [QgsPalettedRasterRenderer.Class(i, QColor(c), t) for i, (c, t) in enumerate(zip(COL, CLASS)) if i or l is s2]))
    keep(s2, "burn_severity")
    for n, style, name, lo, hi in (("rbr", "rbr", "Inferno", 0, .4), ("rdnbr", "rdnbr", "Inferno", 0, 1), ("dnbr", "dnbr", "Inferno", 0, .6), ("nbr_post", "nbr", "RdYlGn", -.5, .8), ("nbr_pre", "nbr", "RdYlGn", -.5, .8), ("ndvi_post", "ndvi", "RdYlGn", 0, .9), ("ndvi_pre", "ndvi", "RdYlGn", 0, .9)):
        l = add(RES / f"{n}.tif", n, "Results"); ramp(l, name, lo, hi); keep(l, style)
    img = [add(POST, "post", "Images", True), add(PRE, "pre", "Images")]
    from osgeo import gdal
    a = np.concatenate([gdal.Open(str(f)).ReadAsArray().reshape(6, -1) for f in (PRE, POST)], 1).astype(float); a[a == 0] = np.nan; cut = [tuple(map(float, np.nanpercentile(a[b], (2, 98)))) for b in range(6)]
    for l in img:
        for style, name, bands in (("Infrared", "infrared", (4, 3, 2)), ("Burn view", "false_colour", (6, 4, 2)), ("Natural colour", "natural_colour", (3, 2, 1))):
            rgb(l, bands, [cut[b - 1] for b in bands]); l.styleManager().addStyleFromLayer(style); keep(l, name)
        l.styleManager().setCurrentStyle("Natural colour"); l.styleManager().removeStyle("default")
    e = img[0].extent(); p.viewSettings().setDefaultViewExtent(QgsReferencedRectangle(e, p.crs()))

    lay = QgsPrintLayout(p); lay.initializeDefaults(); lay.setName("Burn severity map"); p.layoutManager().addLayout(lay)
    def put(i, x, y, w, hh): lay.addLayoutItem(i); i.attemptMove(QgsLayoutPoint(x, y)); i.attemptResize(QgsLayoutSize(w, hh)); return i
    def text(t, x, y, w, hh, size, bold=False):
        i = QgsLayoutItemLabel(lay); i.setText(t); f = QgsTextFormat(); q = QFont("Arial"); q.setBold(bold); f.setFont(q); f.setSize(size); i.setTextFormat(f); return put(i, x, y, w, hh)
    m = QgsLayoutItemMap(lay); m.setId("Map"); put(m, 10, 26, 172, 172); m.setLayers([o, s, img[0]]); m.setKeepLayerSet(True); m.setKeepLayerStyles(True); z = o.extent(); z.scale(1.12); m.zoomToExtent(z); m.setFrameEnabled(True)
    text("Burn severity of the Mewang fire, Thimphu, 12 February 2023", 10, 9, 277, 10, 18, True); text("PROVISIONAL: not checked in the field", 10, 18, 277, 7, 11, True)
    g = QgsLayoutItemLegend(lay); g.setTitle("Legend"); g.setLinkedMap(m); g.setAutoUpdateModel(False); t = g.model().rootGroup(); t.clear()
    for l, n in ((o, "Provisional outline"), (s, "Severity class (dNBR)")): t.addLayer(l); t.findLayer(l.id()).setCustomProperty("legend/title-label", n)
    n = t.findLayer(s.id()); QgsMapLayerLegendUtils.setLegendNodeOrder(n, [1, 2, 3, 4]); g.model().refreshLayerLegend(n)          # without the line "Band 1"
    put(g, 188, 26, 95, 70); b = QgsLayoutItemScaleBar(lay); b.setLinkedMap(m); b.setStyle("Single Box"); b.setUnits(Qgis.DistanceUnit.Meters); b.setUnitLabel("m"); b.setUnitsPerSegment(500); b.setNumberOfSegments(3); b.setNumberOfSegmentsLeft(0); put(b, 190, 118, 90, 15)
    nth = QgsLayoutItemPicture(lay); nth.setPicturePath(":/images/north_arrows/layout_default_north_arrow.svg"); put(nth, 262, 136, 20, 20)
    text("Images: Sentinel-2 L2A, 3 and 13 February 2023, 10 m pixels.\nIndex: dNBR. Limits 0.10, 0.27, 0.44 and 0.66 (Key and Benson 2006), not calibrated for Bhutan.\nCoordinate system: WGS 84 / UTM zone 45N.\nContains modified Copernicus Sentinel data 2023.", 188, 160, 99, 38, 9)
    lay.saveAsTemplate(str(Q / "layouts/burn_severity_map.qpt"), QgsReadWriteContext()); x = QgsLayoutExporter(lay); st = QgsLayoutExporter.ImageExportSettings(); st.dpi = 130; st.exportMetadata = False
    print("layout export", x.exportToImage(str(RES / "burn_severity_map.png"), st))
    assert p.write(str(Q / "Forest_Fire_Burn_Severity.qgz"))


def clean():
    """No user name and no path of this computer in the files: they are shared."""
    import re, shutil, zipfile
    here = [str(TK), str(TK).replace("\\", "/")]
    def tidy(t, up):
        t = re.sub(r' saveUser(Full)?="[^"]*"', "", t); t = re.sub(r"<author>[^<]*</author>", "<author></author>", t)
        for h in here: t = re.sub(re.escape(h) + r'[^"<|&]*', lambda m: up + m[0][len(h):].replace("\\", "/"), t)
        return t
    z = Q / "Forest_Fire_Burn_Severity.qgz"; parts = {i: zipfile.ZipFile(z).read(i) for i in zipfile.ZipFile(z).namelist()}
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as o:
        for n, b in parts.items(): o.writestr(n, tidy(b.decode("utf8"), "..") if n.endswith(".qgs") else b)
    f = Q / "layouts/burn_severity_map.qpt"; f.write_text(tidy(f.read_text("utf8"), "../.."), "utf8")
    for f in RES.glob("*.aux.xml"): f.unlink()


if MODE == "build":
    for f in (RES, MODELS, STYLES, Q / "layouts", Q / "expressions"): f.mkdir(parents=True, exist_ok=True)
    models(); results(RES); print(json.dumps(n := numbers(RES))); (RES / "numbers.json").write_text(json.dumps({**n, "expressions": dict(EXPR)}, indent=1)); project(); clean()
else:                                   # open the project in a copy of the toolkit, run every model there
    p = QgsProject.instance(); assert p.read(str(Q / "Forest_Fire_Burn_Severity.qgz")); L = p.mapLayers().values()
    print("layers", len(L), "broken", [l.name() for l in L if not l.isValid()], "outside the copy", [l.name() for l in L if TK.name not in l.source()], "layouts", [x.name() for x in p.layoutManager().layouts()])
    t = TK / "qgis" / "again"; results(t); print(json.dumps(numbers(t)))
