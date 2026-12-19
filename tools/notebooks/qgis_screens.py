# Pictures of the real QGIS windows for the lessons. Runs inside QGIS:  qgis-ltr --code qgis_screens.py <project>
# The folder for the pictures is in the environment variable QGIS_SHOTS.
import os, json, traceback
from qgis.core import *
from qgis.gui import QgsCollapsibleGroupBox, QgsCollapsibleGroupBoxBasic, QgsFileWidget
from qgis.utils import iface
from qgis.PyQt.QtCore import QTimer, QPoint, Qt
from qgis.PyQt.QtWidgets import QApplication, QDialog, QDockWidget, QPlainTextEdit, QTextEdit, QListWidget, QLineEdit, QComboBox, QTreeView, QPushButton, QWidget, QAbstractButton
import processing
OUT = os.environ["QGIS_SHOTS"]; log = open(os.path.join(OUT, "log.txt"), "w"); marks = {}
P = QgsProject.instance(); win = iface.mainWindow(); L = lambda n: P.mapLayersByName(n)[0]
say = lambda *a: (log.write(" ".join(map(str, a)) + "\n"), log.flush())


def grab(w, name, spots=()):
    QApplication.processEvents(); w.grab().save(os.path.join(OUT, name + ".png")); r = w.devicePixelRatioF()
    marks[name] = [[int((c.mapTo(w, QPoint(0, 0)).x()) * r), int(c.mapTo(w, QPoint(0, 0)).y() * r), int(c.width() * r), int(c.height() * r)] for c in spots if c is not None]
    json.dump(marks, open(os.path.join(OUT, "marks.json"), "w")); say("saved", name, w.width(), w.height(), type(w).__name__)


def only(*names):
    for n in P.layerTreeRoot().findLayers(): n.setItemVisibilityChecked(n.name() in names)
    e = L("outline").extent(); e.scale(1.35); iface.mapCanvas().setExtent(e); iface.mapCanvas().refresh()


def modal(open_it, then):
    def act():
        d = QApplication.activeModalWidget() or next((w for w in QApplication.topLevelWidgets() if isinstance(w, QDialog) and w.isVisible()), None)
        try: then(d)
        except Exception: say(traceback.format_exc())
        finally:
            if d: d.reject()
    QTimer.singleShot(1800, act); open_it()


def start():
    win.resize(1400, 860)
    for d in win.findChildren(QDockWidget): d.setVisible(d.objectName() in ("Layers", "ProcessingToolbox"))
    only("post")


def overview():
    d = {x.objectName(): x for x in win.findChildren(QDockWidget)}; grab(win, "qgis_window", [d.get("Layers"), iface.mapCanvas(), d.get("ProcessingToolbox")])


def calculator():
    def then(d):
        d.resize(980, 700); t = next(c for c in d.findChildren(QTextEdit) + d.findChildren(QPlainTextEdit) if c.isVisible())
        t.setPlainText('("pre@4" - "pre@6") / ("pre@4" + "pre@6")')
        f = [c for c in d.findChildren(QgsFileWidget) if c.isVisible()]; f[0].lineEdit().setText("nbr_pre.tif")
        bands = next(iter([c for c in d.findChildren(QWidget) if c.objectName() == "mRasterBandsListWidget"]), None) or next((c for c in d.findChildren(QListWidget) if c.isVisible()), None); grab(d, "qgis_calculator", [bands, t, f[0]])
    iface.layerTreeView().setCurrentLayer(L("pre")); modal(lambda: iface.mainWindow().findChild(type(iface.actionAbout()), "mActionShowRasterCalculator").trigger(), then)


def symbology():
    def then(d):
        d.resize(1000, 700); QApplication.processEvents(); c = {x.objectName(): x for x in d.findChildren(QComboBox) if x.isVisible()}; say(list(c))
        grab(d, "qgis_symbology", [c.get("mRenderTypeComboBox"), next((c[k] for k in c if "Red" in k), None)])
    L("post").styleManager().setCurrentStyle("Burn view"); modal(lambda: iface.showLayerProperties(L("post"), "mOptsPage_Style"), then); L("post").styleManager().setCurrentStyle("Natural colour")


def tool(alg, params, name, size=(900, 620)):
    def f():
        if "input" in params and not P.mapLayersByName("burned_0"): P.addMapLayer(QgsRasterLayer(L("severity").source(), "burned_0"), False)      # only for the picture
        if "input" in params: params["input"] = L("burned_0").id()
        d = processing.createAlgorithmDialog(alg, params); d.resize(*size); d.show()
        def then(): [g.setCollapsed(False) for g in d.findChildren(QgsCollapsibleGroupBoxBasic)]; QTimer.singleShot(400, lambda: (grab(d, name), d.close()))
        QTimer.singleShot(1300, then)
    return f


def layout():
    x = P.layoutManager().layouts()[0]; d = iface.openLayoutDesigner(x); w = d.window(); w.resize(1300, 820); d.view().zoomFull()
    def then(): d.view().zoomFull(); QTimer.singleShot(900, lambda: (grab(w, "qgis_layout"), w.close()))
    QTimer.singleShot(1500, then)


def views(names, shot):
    def f():
        only(*names); QTimer.singleShot(1600, lambda: grab(iface.mapCanvas(), shot))
    return f


def finish():
    say("done"); P.setDirty(False); os._exit(0)


R = "native:reclassifybytable"; res = "qgis/results/"
def jobs():
    return [(start, 2500), (overview, 700), (calculator, 2600), (symbology, 2800), (views(["pre"], "view_pre"), 2000),
            (tool(R, {"INPUT_RASTER": L("dnbr").id(), "RASTER_BAND": 1, "TABLE": [-10, .1, 0, .1, .27, 1, .27, .44, 2, .44, .66, 3, .66, 10, 4], "NO_DATA": 255, "RANGE_BOUNDARIES": 1, "NODATA_FOR_MISSING": True, "DATA_TYPE": 0}, "qgis_reclassify"), 2200),
            (tool("grass:r.neighbors", {"input": L("severity").id(), "method": 3, "size": 3, "-c": True}, "qgis_neighbors"), 2200),
        (tool("native:rasterlayeruniquevaluesreport", {"INPUT": L("severity_outline").id(), "BAND": 1}, "qgis_report", (900, 420)), 2200),
        (views(["nbr_pre"], "view_nbr_pre"), 2000), (views(["nbr_post"], "view_nbr_post"), 2000), (views(["dnbr", "outline"], "view_dnbr"), 2000), (views(["rbr", "outline"], "view_rbr"), 2000), (views(["rdnbr", "outline"], "view_rdnbr"), 2000), (views(["severity"], "view_severity"), 2000), (layout, 4200), (finish, 0)]


JOBS = []


def nxt(i=0):
    if len(P.mapLayers()) < 13 or not P.mapLayersByName("pre"): say("waiting", len(P.mapLayers())); return QTimer.singleShot(1000, nxt)
    if not JOBS:
        try: JOBS.extend(jobs())
        except Exception: say(traceback.format_exc()); return finish()
    if i >= len(JOBS): return
    f, wait = JOBS[i]
    try: f()
    except Exception: say("JOB", i, traceback.format_exc())
    QTimer.singleShot(wait, lambda: nxt(i + 1))


QTimer.singleShot(3000, nxt); QTimer.singleShot(70000, finish)
