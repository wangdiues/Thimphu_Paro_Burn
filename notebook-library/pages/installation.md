# Download and installation

You can read every page without installing anything. To do the work yourself, choose **one** program: Python, R or QGIS.

## What you need to run the notebooks

| | Needed for | Notes |
|---|---|---|
| Computer | everything | Windows, macOS or Linux |
| Python 3.10 or newer | the `.ipynb` notebooks, and downloading images | free |
| R and RStudio | the `.Rmd` notebooks | free; the pages here were made with R 4.4.3 |
| QGIS 3 | the QGIS tabs | free; the lessons were made with version {{qgis.version}} |
| Google Earth Engine account | only notebook 00, which searches and downloads images | you need your own project |
| Internet connection | only notebook 00 | the two example fires already include their images |

The images of both example fires come with the toolkit, so the beginner exercise and notebooks 01 to 04 and 06 run without an account. Notebook 05 also runs for Mewang, and needs an account for any other fire.

## Install QGIS

Get the long-term release from [qgis.org](https://qgis.org/download/). Nothing else is needed. [Introduction to QGIS](introduction-to-qgis.html) shows the first steps.

## Install Python

In a terminal, in the `fire_toolkit` folder:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m ipykernel install --user --name burn-severity --display-name "Python (burn severity)"
```

On Linux and macOS the second line is `source .venv/bin/activate`. In the notebook, choose the kernel named *Python (burn severity)*.

Check the installation:

```bash
python python/check_setup.py
```

XGBoost and LightGBM are optional. Without them, the models that need them are skipped with a message.

## Install R

Install R and RStudio, open `install_R_packages.R` from the toolkit folder, and run it once. Notebook 00 in R also needs the Python installation above, because Google’s download library is written for Python.

## Set up Google Earth Engine

You need this only to download images of a new fire.

1. Register a project at <https://code.earthengine.google.com/register>.
2. In a terminal, run `earthengine authenticate` once and sign in.
3. Create a file named `local_settings.json` in the `fire_toolkit` folder, with your own project name:

```json
{"earthengine_project": "ee-yourname"}
```

> Keep `local_settings.json` on your computer. Do not put a project name or a key in a notebook, and do not send that file to anyone.

## The folders

[Understanding the project folders](project-folders.html) explains where everything is.

## Get and run the toolkit

Download the package from [Toolkit download](toolkit.html) and extract it to a short folder, such as `C:\fire_toolkit`.

To run a notebook in Python, open it in Jupyter or VS Code, choose the kernel and select *Run All*. In R, open the `.Rmd` file in RStudio and select *Knit*. Change only `FIRE_ID` (Python) or `fire_id` (R) to use another fire.
