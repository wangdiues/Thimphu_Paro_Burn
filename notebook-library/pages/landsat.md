# Landsat

Landsat images have larger pixels than Sentinel-2 but reach much further back. Use Landsat for fires before Sentinel-2, or when no clear Sentinel-2 image exists.

| | |
|---|---|
| Provider | United States Geological Survey and NASA |
| Read from | Google Earth Engine, Collection 2 Level-2 surface reflectance |
| Landsat 8 and 9 | from 2013; about every 8 days with both satellites |
| Landsat 5 and 7 | older fires, from the 1980s |
| Pixel | 30 m |

## Bands used

| Name in the notebooks | Landsat 8 and 9 | Landsat 5 and 7 |
|---|---|---|
| BLUE | SR_B2 | SR_B1 |
| GREEN | SR_B3 | SR_B2 |
| RED | SR_B4 | SR_B3 |
| NIR | SR_B5 | SR_B4 |
| SWIR1 | SR_B6 | SR_B5 |
| SWIR2 | SR_B7 | SR_B7 |

## Compared with Sentinel-2

| | Landsat | Sentinel-2 |
|---|---|---|
| Pixel for NBR | 30 m, 0.09 ha | 20 m, 0.04 ha |
| History | decades | since 2015 |
| Repeat | 8 days with two satellites | 5 days with two satellites |

The bands of the two are similar but not identical. Use the same sensor for the image before and the image after the fire.

## Choosing Landsat

Set `"sensor": "L89"` for Landsat 8 and 9, or `"L57"` for Landsat 5 and 7, in the fire’s `config.json`. Then run notebook 00. Its other rules do not change.

## Limitations

- A small burn covers few 30 m pixels, so its edge is coarse.
- Landsat 7 images after May 2003 have stripes without data.
- The example fires use Sentinel-2. No Landsat run is shown in this library.
