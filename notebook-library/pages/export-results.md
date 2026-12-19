# Export GeoTIFFs, GeoPackages and summary tables

**Task.** Save results that open in QGIS, ArcGIS or a spreadsheet.

## Maps and tables

@code 01 py=c12|for name, arr >> sev_table r=save|ft_export(dnbr >> write.csv(sev_table

## The burned area as a polygon

@code 02 py=c10|ft.mask_to_polygons r=save|ft_polygons >> method

## What the files hold

| File | Format | Values |
|---|---|---|
| `_dnbr.tif`, `_rdnbr.tif`, `_rbr.tif` | GeoTIFF | index values; -9999 is missing |
| `_severity_dnbr_classes.tif` | GeoTIFF | 0 unburned, 1 low, 2 moderate-low, 3 moderate-high, 4 high; 255 is missing |
| `_RF_probability.tif` | GeoTIFF | 0 to 1; -9999 is missing |
| `_provisional_outline.gpkg`, `_RF_burned_area.gpkg` | GeoPackage | polygons with their area |
| `_01_severity_areas.csv`, `_01_comparison.csv` | table | areas and agreement |
| `_01_summary.json` | text | dates, settings and main numbers |

Every file name begins with the name of the fire. Python writes to `outputs/py` and R to `outputs/R`.

## Check

- Open the GeoTIFF over a base map and see that it lies in the right valley.
- Make sure that your program treats -9999 and 255 as missing. Otherwise averages and areas will be wrong.
- Send the summary file with the map, so that the reader knows the dates and settings.
