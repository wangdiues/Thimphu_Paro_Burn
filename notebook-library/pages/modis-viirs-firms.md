# MODIS and VIIRS fire detections

Fire detections tell you when and roughly where something was burning. The notebooks use them to separate the fire from other change in the picture, not to measure its area.

| | MODIS | VIIRS |
|---|---|---|
| Satellites | Terra and Aqua | Suomi NPP, NOAA-20 and NOAA-21 |
| Pixel at the centre of the view | 1 km | 375 m |
| Since | 2000 | 2012 |
| Distributed by | NASA FIRMS | NASA FIRMS |

## Key variables

| Column | Meaning |
|---|---|
| `latitude`, `longitude` | centre of the pixel where heat was detected |
| `acq_date`, `acq_time` | date and time of the pass, in UTC; Bhutan is 6 hours ahead |
| `frp` | fire radiative power, in megawatts |
| `confidence` | how sure the detection is |

@figure nb_00_py_05

## Preparation

Earth Engine holds VIIRS detections only from September 2023. For an earlier fire, download a CSV file from the [FIRMS archive](https://firms.modaps.eosdis.nasa.gov/download/) and put it in the fire’s `hotspots` folder. The times are converted to Bhutan time on the maps.

## How the notebooks use them

A patch of change is kept as part of the fire only if at least half of it lies within 1 km of the fire point or a detection.

## Limitations

- A point is the **centre of a large pixel**. The flames may have been anywhere inside it.
- The satellites pass a few times a day. A short fire between two passes leaves no detection.
- Cloud, thick smoke and steep terrain hide fires.
- Do not draw a boundary around the points and call it the burned area.
