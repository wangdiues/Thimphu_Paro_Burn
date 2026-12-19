"""Turns the pictures of qgis_screens.py into figures of the library, with numbers on the fields to fill in.

    python tools/notebooks/qgis_figures.py <folder with the pictures> <fire_toolkit>
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
S, TK = Path(sys.argv[1]), Path(sys.argv[2]); LIB = Path(__file__).resolve().parents[2] / "notebook-library"; FIG = LIB / "figures"
marks = json.loads((S / "marks.json").read_text()); bold = ImageFont.truetype("arialbd.ttf", 22); plain = ImageFont.truetype("arial.ttf", 22)
EXTRA = {"qgis_reclassify": [(8, 42, 398, 30), (8, 108, 398, 22)], "qgis_layout": []}


def save(im, name): im.convert("RGB").save(FIG / f"{name}.webp", quality=88, method=6)


def numbered(name, corner="right"):
    im = Image.open(S / f"{name}.png").convert("RGB"); d = ImageDraw.Draw(im)
    for i, (x, y, w, h) in enumerate(marks.get(name, []), 1):
        d.rectangle((x, y, x + w - 1, y + h - 1), outline="#c2185b", width=3); cx, cy = x + w - 18, y + 18
        d.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill="#c2185b", outline="white", width=2); d.text((cx, cy), str(i), font=bold, fill="white", anchor="mm")
    save(im, name)


def pair(name, parts):
    a = [(Image.open(S / f"{f}.png").convert("RGB"), t) for f, t in parts]; w, h = a[0][0].size; out = Image.new("RGB", (len(a) * (w + 12) - 12, h + 36), "white"); d = ImageDraw.Draw(out)
    for i, (im, t) in enumerate(a): out.paste(im, (i * (w + 12), 36)); d.text((i * (w + 12) + w / 2, 17), t, font=plain, fill="#172e13", anchor="mm")
    save(out, name)


for n in ("qgis_window", "qgis_calculator", "qgis_symbology", "qgis_reclassify", "qgis_neighbors", "qgis_report", "qgis_layout"): numbered(n)
pair("qgis_nbr", [("view_nbr_pre", "nbr_pre"), ("view_nbr_post", "nbr_post")]); pair("qgis_dnbr", [("view_dnbr", "dnbr"), ("view_severity", "severity")]); pair("qgis_relative", [("view_rdnbr", "rdnbr"), ("view_rbr", "rbr")])
save(Image.open(TK / "qgis/results/burn_severity_map.png"), "qgis_map")
(LIB / "generated/qgis.json").write_text((TK / "qgis/results/numbers.json").read_text())
