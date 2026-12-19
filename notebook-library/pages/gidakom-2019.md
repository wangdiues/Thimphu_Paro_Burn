# Gidakom 2019

A second fire to practise on after the main lessons. It has an outline from an earlier mapping, so several methods can be compared with the same line.

## Location and fire

The fire burned from 22 to 25 February 2019 in the Gidakom valley, Mewang gewog, Thimphu. The reported area is {{gidakom.reported_ha}} ha.

## Image selection

| Image | Date | Why |
|---|---|---|
| Before | 4 February 2019 | clear, 18 days before the fire |
| During | 24 February 2019 | taken while the fire burned |
| After | 16 March 2019 | 19 days after the fire ended, with some cloud south-west of the burn |

All three are Sentinel-2 Level-1C images. {{gidakom.clear_pct}} % of the picture is clear on both dates, and the burn itself is free of cloud.

## Before and after

@figure case_gidakom_images

## Four band combinations

@figure composites_gidakom

## While it burned

@figure case_gidakom_during

## Burn severity

@figure case_gidakom_severity

@severity gidakom

The change is strong. Moderate-low is the largest class, and about a third of the outline is moderate-high or high.

## Comparing methods

@methods gidakom

Three simple methods agree with the outline about equally well: dNBR of at least 0.10, the adaptive threshold, and RBR of at least 0.10. Methods with a higher threshold find the centre and miss the edges. The machine-learning models give {{gidakom.areas.10.area_ha}} to {{gidakom.areas.8.area_ha}} ha.

**Compared with the reported area**

@areas gidakom

## Effect of background correction

@offsets gidakom

## Limitations

- The outline was derived from Landsat images. It is not a field survey, so the F1 values show agreement between satellite products.
- Its stepped edge comes from the 30 m pixels.
- The images are top-of-atmosphere reflectance. Both dates have the same level, but values are not the same as surface reflectance.
- Only cloud and cloud shadow are masked here. Terrain shadow and snow remain in the picture outside the burn.
- The severity classes have not been compared with field plots.

## Run it yourself

Set `FIRE_ID` to `GIDAKOM_2019` in [Notebook 01](notebook-01.html). To practise in QGIS with Landsat images of this fire, see [Get the data](qgis-practice-data.html#practise-with-a-second-fire).
