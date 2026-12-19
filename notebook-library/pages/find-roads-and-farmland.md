# Find roads and farmland near a fire

**Task.** Measure how much road and farmland lies inside the burn and close to it.

## How the notebook does it

1. Draw zones around the outline: 100, 250, 500 and 1,000 m.
2. Cut the road map with each zone and add up the lengths.
3. Count the farmland inside the outline from the land cover map.

You need your own maps of roads and land cover. Write their paths in `layers.json`. The distances are in `config.json`, under `impact`, `distances_m`.

## Run it

@code 04 py=c05 r=exposure

## Result for Mewang 2023

| Zone | Roads (km) |
|---|---|
| inside the outline | 0.48 |
| 0 to 100 m away | 3.87 |
| 100 to 250 m | 7.00 |
| 250 to 500 m | 14.70 |
| 500 to 1,000 m | 19.15 |

Inside the outline there are also 0.3 ha of farmland.

## Check

- **Exposure is not damage.** A road inside the outline was near the fire. Nobody has checked its condition.
- Each zone is a ring. To get everything within 250 m, add the rows above it.
- New roads may be missing. The road map has no survey date.

> The notebook can also count buildings. Do not publish maps or tables that show where people live.
