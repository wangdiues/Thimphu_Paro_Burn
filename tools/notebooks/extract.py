"""Turn the toolkit notebooks into the content the website shows.

    python tools/notebooks/extract.py <fire_toolkit> <executed .ipynb folder> <knitted .md folder>

Reads the sources (.ipynb, .Rmd) and clean example runs of them, and writes to notebook-library/:
    source/            the notebooks without outputs (the website test compares the pages with these)
    generated/*.json   text, code and outputs of every notebook, in Python and R
    figures/*.webp     the figures of the runs
It stops if the code that was run is not the code in the source, or if an output holds a private path, name or key.
"""
import base64, io, json, re, shutil, sys
from pathlib import Path
from bs4 import BeautifulSoup
from PIL import Image

TK, RUNS, KNITS = map(Path, sys.argv[1:4])
ONLY = sys.argv[4:]                               # some notebooks only, e.g. basics; without names: all
LIB = Path(__file__).resolve().parents[2] / "notebook-library"
BOOKS = {"00": "00_Find_and_Download_Fire_Scenes", "01": "01_Burned_Area_Indices_Change_Detection",
         "02": "02_Random_Forest_Burned_Area", "03": "03_Validation_and_Uncertainty", "04": "04_Post_Fire_Impact",
         "05": "05_Vegetation_Recovery", "06": "06_Fire_Assessment_Report", "basics": "notebook_basics"}
BOOKS = {k: v for k, v in BOOKS.items() if not ONLY or k in ONLY}
FIRE = "MEWANG_2023"                              # the fire whose outputs the pages show (the notebooks' own default)
settings = TK / "local_settings.json"
secret = [v for v in (json.loads(settings.read_text(encoding="utf8")).values() if settings.exists() else []) if isinstance(v, str) and len(v) > 5]
PRIVATE = re.compile(r"[A-Z]:[\\/](?!/)|/Users/|/home/|\\\\Users|OFFICE_ONLY\.gpkg'|ee-(?!yourname)[a-z0-9]{3,}|[\w.]+@[\w-]+\.\w+" +
                     "".join("|" + re.escape(s) for s in secret))
# Cells that draw a figure another cell of the notebook shows too: the page shows it once.
REPEATED = {"nb_00_py_06", "nb_00_py_07", "nb_01_py_10", "nb_02_py_07", "nb_02_py_08", "nb_02_py_09", "nb_03_py_01",
            "nb_04_py_02", "nb_05_py_01", "nb_05_py_02"}
NOTE = "*This cell also draws a figure that this page shows once, in the section it belongs to.*"
figures = LIB / "figures"; generated = LIB / "generated"; source = LIB / "source"
for d in (figures, generated, source): d.mkdir(parents=True, exist_ok=True)
for k in BOOKS:
    for f in list(figures.glob(f"nb_{k}_*.webp")) + list(generated.glob(f"nb_{k}.json")): f.unlink()


def clean(text, where):
    m = PRIVATE.search(re.sub(r"C:/path/to/python\.exe", "", text))
    if m: raise SystemExit(f"Private text in {where}: ...{text[max(0, m.start() - 40):m.end() + 20]!r}")
    return text


def figure(data, name):
    if name in REPEATED: return {"type": "text", "md": NOTE}
    im = Image.open(io.BytesIO(data)).convert("RGB")
    if im.width > 1500: im = im.resize((1500, round(im.height * 1500 / im.width)), Image.LANCZOS)
    im.save(figures / f"{name}.webp", quality=80, method=5)
    return {"type": "figure", "name": name, "w": im.width, "h": im.height}


def table(html):
    s = BeautifulSoup(html, "html.parser")
    t = s.find("table")
    if t is None: return None
    for x in t.find_all(True): x.attrs = {k: v for k, v in x.attrs.items() if k in ("colspan", "rowspan")}
    t.attrs = {}
    for th in t.find_all("th"): th["scope"] = "row" if th.find_parent("tbody") else "col"
    return str(t)


def python_blocks(nb, stem):
    src = json.loads((TK / "notebooks" / f"{stem}.ipynb").read_text(encoding="utf8"))
    # Notebooks 00 and 05 download from Earth Engine, so their saved runs are used; the others come from a clean run.
    run = src if nb in ("00", "05") else json.loads((RUNS / ("basics.ipynb" if nb == "basics" else f"{FIRE}_{nb}.ipynb")).read_text(encoding="utf8"))
    if [(c["cell_type"], "".join(c["source"])) for c in src["cells"]] != [(c["cell_type"], "".join(c["source"])) for c in run["cells"]]:
        raise SystemExit(f"{stem}.ipynb: the run and the source differ")
    blocks, k, n = [], 0, 0
    for c in run["cells"]:
        text = "".join(c["source"]).strip("\n")
        if c["cell_type"] == "markdown":
            blocks.append({"type": "text", "md": clean(text, stem)}); continue
        if not text.strip(): continue
        k += 1; out = []
        for o in c["outputs"]:
            if o["output_type"] == "error": raise SystemExit(f"{stem}.ipynb cell {k} failed")
            if o["output_type"] == "stream":
                if o["name"] == "stderr": continue
                t = "".join(o["text"])
                if out and out[-1]["type"] == "console": out[-1]["text"] += t
                else: out.append({"type": "console", "text": t})
                continue
            d = o["data"]; img = next((d[m] for m in ("image/jpeg", "image/png") if m in d), None)
            if img: n += 1; out.append(figure(base64.b64decode("".join(img)), f"nb_{nb}_py_{n:02d}"))
            elif "text/html" in d and table("".join(d["text/html"])): out.append({"type": "table", "html": table("".join(d["text/html"]))})
            elif "text/markdown" in d: out.append({"type": "text", "md": "".join(d["text/markdown"])})
            elif "text/plain" in d:
                t = "".join(d["text/plain"])
                out.append({"type": "console", "text": re.split(r"[\\/]", t)[-1] + "\n" if re.fullmatch(r"\S+\.html", t) else t})      # a link to a file: its name only
        for o in out: clean(json.dumps(o, ensure_ascii=False).replace("\\\\", "/").replace("\\n", "\n"), f"{stem}.ipynb cell {k}")
        blocks.append({"type": "code", "id": f"c{k:02d}", "code": clean(text, stem), "out": out})
    for c in src["cells"]:
        if c["cell_type"] == "code": c["outputs"], c["execution_count"] = [], None
    (source / f"{stem}.ipynb").write_text(json.dumps(src, indent=1, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
    return blocks


CHUNK = re.compile(r"<!--CHUNK (\S+)-->\n(.*?)\n<!--END-->", re.S)


def r_blocks(nb, stem):
    rmd = (TK / "notebooks" / f"{stem}.Rmd").read_text(encoding="utf8").replace("\r\n", "\n")
    folder = KNITS / ("basics" if nb == "basics" else f"m{nb}")
    md = (folder / f"{stem}.md").read_text(encoding="utf8").replace("\r\n", "\n")
    md = re.sub(r"\A---\n.*?\n---\n", "", md, flags=re.S)
    wanted = {re.split(r"[ ,}]", h.strip())[0]: b.strip("\n") for h, b in re.findall(r"^```\{r([^}\n]*(?:\}[^\n]*)?)\n(.*?)^```$", rmd, re.S | re.M)}
    blocks, n, pos = [], 0, 0

    if nb == "06":                                        # the report: its figures are those of notebooks 00 to 05
        md = re.sub(r"<style>.*?</style>|<!--\nRun notebooks.*?-->", "", md, count=2, flags=re.S)
        def tidy(t):
            t = re.sub(r'<img alt="([^"]*)" src="data:[^"]*"[^>]*><p class="cap">[^<]*</p>', r"*Figure in the report: \1*", t)
            t = re.sub(r'<p class="warn">(.*?)</p>', r"> \1", t, flags=re.S); t = re.sub(r'<p class="[^"]*">(.*?)</p>', r"\1", t, flags=re.S)
            return re.sub(r"^# (?=[A-Z])", "## ", t, flags=re.M)
        parts = re.split(r"(^`{3,} r\n.*?^`{3,}$)", md, flags=re.S | re.M)      # the code itself is left alone
        md = "".join(x if i % 2 else tidy(x) for i, x in enumerate(parts))

    def add_text(t):
        if t.strip(): blocks.append({"type": "text", "md": clean(t.strip("\n"), stem)})
    for m in CHUNK.finditer(md):
        add_text(md[pos:m.start()]); pos = m.end()
        label, body = m.group(1), m.group(2)
        code, out, rest = [], [], body
        while rest.strip():
            f = re.match(r"\s*?^(`{3,})( r)?\n(.*?)\n?^\1$", rest.lstrip("\n"), re.S | re.M)
            if f:
                rest = rest.lstrip("\n")[f.end():]
                if f.group(2): code.append(f.group(3))
                elif out and out[-1]["type"] == "console": out[-1]["text"] += "\n" + f.group(3)
                else: out.append({"type": "console", "text": f.group(3)})
                continue
            rest = rest.lstrip("\n")
            end = re.search(r"^`{3,}|<img |!\[", rest, re.M)
            cut = end.start() if end else len(rest)
            if cut == 0:
                i = re.match(r'<img src="([^"]+)"[^>]*>|!\[[^\]]*\]\(([^)]+)\)', rest)
                if not i: raise SystemExit(f"{stem}.Rmd chunk {label}: cannot read {rest[:80]!r}")
                n += 1; out.append(figure((folder / (i.group(1) or i.group(2))).read_bytes(), f"nb_{nb}_r_{n:02d}"))
                rest = rest[i.end():]; continue
            t = rest[:cut].strip("\n")
            if t.strip(): out.append({"type": "text", "md": t})
            rest = rest[cut:]
        code = "\n".join(code).strip("\n")
        if code.split() != wanted[label].split(): raise SystemExit(f"{stem}.Rmd chunk {label}: the run and the source differ")
        for o in out: clean(json.dumps(o, ensure_ascii=False).replace("\\\\", "/").replace("\\n", "\n"), f"{stem}.Rmd chunk {label}")
        blocks.append({"type": "code", "id": label, "code": clean(wanted[label], stem), "out": out})
    add_text(md[pos:])
    if [b["id"] for b in blocks if b["type"] == "code"] != list(wanted): raise SystemExit(f"{stem}.Rmd: chunks are missing")
    (source / f"{stem}.Rmd").write_text(rmd, encoding="utf8", newline="\n")
    return blocks


for nb, stem in BOOKS.items():
    d = {"id": nb, "file": stem, "fire": FIRE, "py": python_blocks(nb, stem), "r": r_blocks(nb, stem)}
    (generated / f"nb_{nb}.json").write_text(json.dumps(d, indent=1, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
    print(nb, {l: (sum(b["type"] == "code" for b in d[l]), sum(o["type"] == "figure" for b in d[l] for o in b.get("out", []))) for l in ("py", "r")})
print("figures:", len(list(figures.glob("nb_*.webp"))), "files,", round(sum(f.stat().st_size for f in figures.glob("nb_*.webp")) / 1e6, 1), "MB")
