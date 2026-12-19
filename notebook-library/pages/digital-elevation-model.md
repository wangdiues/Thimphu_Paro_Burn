# Digital elevation model

A digital elevation model, or DEM, gives the height of the ground for every pixel. Slope and aspect are calculated from it.

| | |
|---|---|
| Source | Copernicus DEM, GLO-30 |
| Pixel | about 30 m, resampled to the grid of the images |
| File | `raw/<FIRE_ID>_terrain.tif` |

@figure data_terrain

## Key variables

| Layer | Unit | Meaning |
|---|---|---|
| `elevation_m` | metres | height above sea level |
| `slope_deg` | degrees | steepness; 0 is flat |
| `aspect_deg` | degrees | direction the slope faces; 0 is north and 180 is south |

## How the notebooks use it

- **Terrain shadow.** With the position of the sun at the time of the image, the DEM shows which slopes lay in shadow. These pixels are masked.
- **Background correction.** Burned ground is compared with unburned ground of similar elevation, slope and aspect.
- **Machine learning.** One set of predictors includes terrain.

Notebook 00 also tests whether correcting the images for sunlight on the slopes would help. It reports the result and never applies a correction by itself.

## Limitations

- The Copernicus DEM describes the surface, including the tops of trees, not the bare soil.
- At 30 m it misses narrow gullies and ridges, so some shadow is not found.
- It shows one period. Landslides and new roads are not in it.
