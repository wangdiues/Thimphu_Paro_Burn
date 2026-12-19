# Every step of the guide "Burn severity with QGIS", done in QGIS from an empty project and photographed.
#   qgis-ltr --code qgis_guide_screens.py      QGIS_SHOTS = folder for the pictures, QGIS_WORK = folder for the results, FIRE_TOOLKIT = the toolkit
import os, traceback
from qgis.core import *
from qgis.gui import QgsFileWidget, QgsCollapsibleGroupBoxBasic, QgsFilterLineEdit
from qgis.utils import iface
from qgis.PyQt.QtCore import QTimer, QPoint, QRect, Qt, QItemSelectionModel
from qgis.PyQt.QtGui import QPainter, QPen, QColor, QPixmap
from qgis.PyQt.QtWidgets import QApplication, QDialog, QDockWidget, QPlainTextEdit, QTextEdit, QTreeView, QWidget, QLineEdit, QToolButton, QAction, QMenu, QTableView, QAbstractButton, QPushButton
import processing
OUT, WORK, TK = os.environ["QGIS_SHOTS"], os.environ["QGIS_WORK"], os.environ["FIRE_TOOLKIT"]
RAW = os.path.join(TK, "fires", "MEWANG_2023", "raw"); P = QgsProject.instance(); win = iface.mainWindow()
log = open(os.path.join(OUT, f"log{os.environ.get('QGIS_PART', '1')}.txt"), "w"); say = lambda *a: (log.write(" ".join(map(str, a)) + "\n"), log.flush())
L = lambda n: P.mapLayersByName(n)[0]; F = lambda n: os.path.join(WORK, n)
NBR = '("{0}@4" - "{0}@6") / ("{0}@4" + "{0}@6")'
BREAKS = [-10, .1, 0, .1, .27, 1, .27, .44, 2, .44, .66, 3, .66, 10, 4]
CLASSES = [("#1a9850", "Unburned"), ("#ffffbf", "Low"), ("#fdae61", "Moderate-low"), ("#f46d43", "Moderate-high"), ("#a50026", "High")]


def save(base, name, boxes=(), over=()):
    """base: widget; over: (pixmap, position) drawn on top; boxes: red rectangles in the coordinates of base"""
    QApplication.processEvents(); pm = base.grab(); q = QPainter(pm)
    for m, at in over: q.drawPixmap(at, m)
    q.setPen(QPen(QColor("#e3001b"), 3)); q.setBrush(Qt.NoBrush)
    for r in boxes: q.drawRect(r.adjusted(1, 1, -2, -2))
    q.end(); pm.save(os.path.join(OUT, name + ".png")); say("saved", name, pm.width(), pm.height())


rect = lambda w, base: QRect(w.mapTo(base, QPoint(0, 0)), w.size())
dock = lambda n: next(d for d in win.findChildren(QDockWidget) if d.objectName() == n)


def menu(path, name):
    """The main window with a menu open, e.g. ["Layer", "Add Layer", "Add Raster Layer"]"""
    clean = lambda a: a.text().replace("&", "").rstrip(".…"); bar = win.menuBar(); a = next(x for x in bar.actions() if clean(x) == path[0]); g = bar.actionGeometry(a)
    boxes, over = [QRect(bar.mapTo(win, g.topLeft()), g.size())], []; at = QPoint(boxes[0].left(), boxes[0].bottom() + 1); m = a.menu()
    for want in path[1:]:
        m.aboutToShow.emit(); m.ensurePolished(); m.resize(m.sizeHint()); x = next((y for y in m.actions() if clean(y).startswith(want)), None)
        if x is None: say("no item", want, [clean(y) for y in m.actions()]); return
        m.setActiveAction(x); r = m.actionGeometry(x); over.append((m.grab(), at)); boxes.append(QRect(at + r.topLeft(), r.size())); at = QPoint(at.x() + m.width() - 3, at.y() + r.top() - 4); m = x.menu()
    save(win, name, boxes, over); [w.close() for w in QApplication.topLevelWidgets() if isinstance(w, QMenu)]


def show(*names, zoom=None):
    for n in P.layerTreeRoot().findLayers(): n.setItemVisibilityChecked(n.name() in names); n.setExpanded(n.name() in names)
    if zoom:
        e = L(zoom).extent(); e.scale(1.15); iface.mapCanvas().setExtent(e)
    iface.mapCanvas().refresh()


def modal(open_it, then, wait=1500):
    def act():
        d = QApplication.activeModalWidget() or next((w for w in QApplication.topLevelWidgets() if isinstance(w, QDialog) and w.isVisible()), None)
        try: then(d)
        except Exception: say(traceback.format_exc())
        finally:
            if d: d.reject()
    QTimer.singleShot(wait, act); open_it()


def add(f, n):
    l = QgsVectorLayer(f, n) if f.endswith("gpkg") else QgsRasterLayer(f, n); assert l.isValid(), f; P.addMapLayer(l); return l


def calculator(expr, out, name):
    def then(d):
        d.resize(960, 690); t = next(c for c in d.findChildren(QTextEdit) + d.findChildren(QPlainTextEdit) if c.isVisible()); t.setPlainText(expr)
        f = next(c for c in d.findChildren(QgsFileWidget) if c.isVisible()); f.lineEdit().setText(out); ok = next((b for b in d.findChildren(QAbstractButton) if b.text().replace("&", "") == "OK"), None)
        save(d, name, [rect(x, d) for x in (f, t, ok) if x])
    return lambda: modal(lambda: win.findChild(QAction, "mActionShowRasterCalculator").trigger(), then)


def calculate(expr, out, *layers):
    processing.run("native:rastercalc", {"LAYERS": [L(x) for x in layers], "EXPRESSION": expr, "OUTPUT": F(out + ".tif")}); add(F(out + ".tif"), out); show(out)


def tool(alg, params, name, size=(880, 640), more=False, boxes=None):
    def f():
        d = processing.createAlgorithmDialog(alg, params() if callable(params) else params); d.resize(*size); d.show()
        def then():
            if more: [(g.setProperty("collapsed", False), g.adjustSize()) for g in d.findChildren(QWidget) if g.property("collapsed") and g.isVisible()]; QApplication.processEvents(); d.resize(*size); QApplication.processEvents()
            b = next((x for x in d.findChildren(QPushButton) if x.text().replace("&", "") == "Run"), None); save(d, name, [rect(b, d)] if b else []); d.close()
        QTimer.singleShot(900, then)
    return f


def table():
    """The window behind the … button of Reclassify by table"""
    d = processing.createAlgorithmDialog("native:reclassifybytable", {"INPUT_RASTER": L("dnbr_burn").id(), "TABLE": BREAKS}); d.resize(880, 640); d.show()
    def then():
        b = [x for x in d.findChildren(QToolButton) + d.findChildren(QPushButton) if x.isVisible() and x.text() in ("…", "...") and "able" in type(x.parent()).__name__ + x.parent().objectName() + type(x.parent().parent()).__name__]
        b = b or sorted([x for x in d.findChildren(QAbstractButton) if x.isVisible() and x.text() in ("…", "...")], key=lambda x: x.mapTo(d, QPoint(0, 0)).y())[1:2]
        if not b: say("no table button"); return d.close()
        b[0].click()
        def shot():
            w = QApplication.activeModalWidget() or d; v = [t for t in w.findChildren(QTableView) if t.isVisible()]
            if v: v[0].resizeColumnsToContents()
            save(w, "g_table", [rect(v[0], w)] if v else []); 
            if w is not d: w.reject()
            d.close()
        QTimer.singleShot(900, shot)
    QTimer.singleShot(900, then)


def search(text, name):
    def f():
        t = dock("ProcessingToolbox"); e = next(x for x in t.findChildren(QLineEdit) if x.isVisible()); e.setText(text)
        QTimer.singleShot(900, lambda: (save(win, name, [rect(e, win)]), e.clear()))
    return f


def start():
    win.showNormal(); win.resize(1280, 800); P.setCrs(QgsCoordinateReferenceSystem("EPSG:32645")); P.setDirty(False)
    for d in win.findChildren(QDockWidget): d.setVisible(d.objectName() in ("Layers", "Browser"))
    win.resizeDocks([dock("Browser"), dock("Layers")], [300, 300], Qt.Horizontal)
    if PART == "1": iface.browserModel().addFavoriteDirectory(RAW, "raw")


def hide_drives():
    """The names of the disks of this computer do not belong in a public picture."""
    from qgis.PyQt.QtCore import QModelIndex
    v = next(x for x in dock("Browser").findChildren(QTreeView)); m = v.model()
    for i in range(m.rowCount()):
        if ":" in str(m.index(i, 0).data()) or str(m.index(i, 0).data()) == "Home": v.setRowHidden(i, QModelIndex(), True)


def interface():
    win.findChild(QAction, "mActionNewProject"); iface.newProject(); P.setCrs(QgsCoordinateReferenceSystem("EPSG:32645"))
    QTimer.singleShot(700, lambda: hide_drives() or save(win, "g_interface", [rect(dock("Browser"), win), rect(dock("Layers"), win), rect(iface.mapCanvas(), win)]))


def browser():
    v = next(x for x in dock("Browser").findChildren(QTreeView)); m = v.model(); fav = next((m.index(i, 0) for i in range(m.rowCount()) if "avorite" in str(m.index(i, 0).data())), None)
    hide_drives(); v.expand(fav); QApplication.processEvents(); raw = next(m.index(i, 0, fav) for i in range(m.rowCount(fav)) if m.index(i, 0, fav).data() == "raw"); v.expand(raw)
    def then():
        boxes = []
        for i in range(m.rowCount(raw)):
            k = m.index(i, 0, raw)
            if str(k.data()).endswith("_masked.tif"): r = v.visualRect(k); boxes.append(QRect(v.viewport().mapTo(win, r.topLeft()), r.size()))
        save(win, "g_browser", boxes); v.collapse(fav)
    QTimer.singleShot(1500, then)


def opened():
    add(os.path.join(RAW, "MEWANG_2023_post_20230213_masked.tif"), "post"); add(os.path.join(RAW, "MEWANG_2023_pre_20230203_masked.tif"), "pre"); iface.mapCanvas().setExtent(L("pre").extent()); dock("Browser").setVisible(False)


def bands(l):
    s = {3: (160, 1928), 2: (204, 1520), 1: (111, 1128), 6: (339, 2869), 4: (955, 3111)}; l = L(l); use = (6, 4, 2); r = QgsMultiBandColorRenderer(l.dataProvider(), *use)
    for b, put in zip(use, (r.setRedContrastEnhancement, r.setGreenContrastEnhancement, r.setBlueContrastEnhancement)):
        c = QgsContrastEnhancement(l.dataProvider().dataType(b)); c.setMinimumValue(s[b][0]); c.setMaximumValue(s[b][1]); c.setContrastEnhancementAlgorithm(QgsContrastEnhancement.StretchToMinimumMaximum); put(c)
    l.setRenderer(r); l.triggerRepaint()


def symbology(layer, name):
    def then(d): d.resize(960, 660); save(d, name)
    return lambda: modal(lambda: iface.showLayerProperties(L(layer), "mOptsPage_Style"), then, 1600)


def outline():
    o = add(os.path.join(TK, "qgis", "results", "outline.gpkg"), "outline"); o.renderer().setSymbol(QgsFillSymbol.createSimple({"style": "no", "outline_color": "#ffe600", "outline_width": "0.4"})); show("dnbr", "outline", zoom="outline")


def clip():
    processing.run("gdal:cliprasterbymasklayer", {"INPUT": L("dnbr"), "MASK": L("outline"), "NODATA": -9999, "KEEP_RESOLUTION": True, "CROP_TO_CUTLINE": True, "OUTPUT": F("dnbr_burn.tif")}); add(F("dnbr_burn.tif"), "dnbr_burn"); show("dnbr_burn", "outline", zoom="outline")


def classify():
    processing.run("native:reclassifybytable", {"INPUT_RASTER": L("dnbr_burn"), "RASTER_BAND": 1, "TABLE": BREAKS, "NO_DATA": 255, "RANGE_BOUNDARIES": 1, "NODATA_FOR_MISSING": True, "DATA_TYPE": 0, "OUTPUT": F("severity_burn.tif")}); l = add(F("severity_burn.tif"), "severity_burn")
    l.setRenderer(QgsPalettedRasterRenderer(l.dataProvider(), 1, [QgsPalettedRasterRenderer.Class(i, QColor(c), t) for i, (c, t) in enumerate(CLASSES) if i])); show("severity_burn", "post", zoom="outline")


def areas():
    t = processing.run("native:rasterlayeruniquevaluesreport", {"INPUT": L("severity_burn"), "BAND": 1, "OUTPUT_TABLE": F("areas.gpkg")}); l = add(F("areas.gpkg"), "areas"); say("areas m2", [(f["value"], f["count"], f["m2"]) for f in l.getFeatures()])
    iface.showAttributeTable(l)
    def then():
        w = next((x for x in QApplication.topLevelWidgets() + win.findChildren(QDialog) if x.isVisible() and isinstance(x, QDialog) and x.findChildren(QTableView)), None)
        if w: w.resize(640, 330); QTimer.singleShot(300, lambda: (save(w, "g_areas"), w.close()))
        else: say("no table window", [type(x).__name__ + ":" + x.objectName() for x in QApplication.topLevelWidgets() if x.isVisible()])
    QTimer.singleShot(1000, then)


def toolbox(): dock("ProcessingToolbox").setVisible(True); win.resizeDocks([dock("ProcessingToolbox")], [330], Qt.Horizontal)
def finish(): say("done"); P.setDirty(False); os._exit(0)
def picture(name, *which): return lambda: save(win, name, [rect(dock(w), win) for w in which])


PART = os.environ.get("QGIS_PART", "1")
A = [(start, 1500), (interface, 1500), (browser, 2000), (lambda: hide_drives() or menu(["Layer", "Add Layer", "Add Raster Layer"], "g_menu_raster"), 600), (opened, 2000), (picture("g_layers", "Layers"), 500),
     (lambda: (bands("pre"), bands("post"), show("post")), 1700), (picture("g_burnview"), 400), (symbology("post", "g_symbology"), 2400), (lambda: menu(["Raster", "Raster Calculator"], "g_menu_calc"), 500), (calculator(NBR.format("pre"), "nbr_pre.tif", "g_calc_pre"), 2300), (calculator(NBR.format("post"), "nbr_post.tif", "g_calc_post"), 2300),
     (lambda: (calculate(NBR.format("post"), "nbr_post", "pre", "post"), calculate(NBR.format("pre"), "nbr_pre", "pre", "post")), 1800), (picture("g_nbr_pre"), 300), (lambda: show("nbr_post"), 1500), (picture("g_nbr_post"), 300), (finish, 0)]
B = [(start, 1200), (opened, 1500), (lambda: (bands("pre"), bands("post"), add(F("nbr_post.tif"), "nbr_post"), add(F("nbr_pre.tif"), "nbr_pre")), 700), (calculator('"nbr_pre@1" - "nbr_post@1"', "dnbr.tif", "g_calc_dnbr"), 2300), (lambda: calculate('"nbr_pre@1" - "nbr_post@1"', "dnbr", "nbr_pre", "nbr_post"), 1700), (picture("g_dnbr"), 300),
     (outline, 1700), (picture("g_outline"), 300), (lambda: menu(["Raster", "Extraction", "Clip Raster by Mask"], "g_menu_clip"), 500), (tool("gdal:cliprasterbymasklayer", lambda: {"INPUT": L("dnbr").id(), "MASK": L("outline").id(), "NODATA": -9999, "KEEP_RESOLUTION": True, "CROP_TO_CUTLINE": True}, "g_clip", (880, 720)), 1600), (clip, 1700), (picture("g_clipped"), 300),
     (toolbox, 500), (search("reclassify by table", "g_toolbox"), 1700), (table, 3000), (tool("native:reclassifybytable", lambda: {"INPUT_RASTER": L("dnbr_burn").id(), "TABLE": BREAKS, "NO_DATA": 255, "RANGE_BOUNDARIES": 1, "NODATA_FOR_MISSING": True, "DATA_TYPE": 0}, "g_reclassify", (880, 760), True), 1600), (classify, 1600), (lambda: (dock("ProcessingToolbox").setVisible(False), show("severity_burn", "post", zoom="outline")), 1600), (symbology("severity_burn", "g_palette"), 2400), (picture("g_severity"), 300),
     (tool("native:rasterlayeruniquevaluesreport", lambda: {"INPUT": L("severity_burn").id(), "BAND": 1}, "g_report", (880, 440)), 1600), (areas, 2300), (lambda: menu(["Project", "New Print Layout"], "g_menu_layout"), 500), (finish, 0)]
def lessons():
    """Layers for the tool windows of notebooks 00, 04 and 05"""
    opened(); P.addMapLayer(QgsVectorLayer((__import__("pathlib").Path(TK) / "fires/MEWANG_2023/outputs/tables/MEWANG_2023_hotspots.csv").as_uri() + "?delimiter=,&detectTypes=yes&geomType=none", "detections", "delimitedtext"))
    add(os.path.join(TK, "qgis", "results", "outline.gpkg"), "outline"); add(os.path.join(RAW, "MEWANG_2023_terrain.tif"), "terrain")


C = [(start, 1200), (lessons, 1500), (tool("native:createpointslayerfromtable", lambda: {"INPUT": L("detections").id(), "XFIELD": "longitude", "YFIELD": "latitude", "TARGET_CRS": "EPSG:4326"}, "l_points", (880, 620)), 1700),
     (tool("native:zonalstatisticsfb", lambda: {"INPUT": L("outline").id(), "INPUT_RASTER": L("terrain").id(), "RASTER_BAND": 1, "STATISTICS": [2, 5, 6]}, "l_zonal", (880, 560)), 1700), (tool("native:intersection", lambda: {"INPUT": L("outline").id(), "OVERLAY": L("outline").id()}, "l_intersection", (880, 560)), 1700), (finish, 0)]
JOBS = {"1": A, "2": B, "3": C}[PART]


def nxt(i=0):
    f, wait = JOBS[i]
    try: f()
    except Exception: say("JOB", i, traceback.format_exc())
    if i + 1 < len(JOBS): QTimer.singleShot(wait, lambda: nxt(i + 1))


QTimer.singleShot(2500, nxt); QTimer.singleShot(60000, finish)
