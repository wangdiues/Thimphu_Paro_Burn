# Study area: Mewang 2023

All lessons use this fire. It has no mapped outline, which is the usual case after a fire in Bhutan. The notebooks make a provisional one, and you learn how uncertain its area is.

## Explore the map

@map

## Location and fire

The fire was detected on 12 February 2023 in Mewang gewog, Thimphu. One VIIRS pass at 14:02 Bhutan time recorded 18 detections. The reported area is {{mewang.reported_ha}} ha.

## Image selection

| Image | Date | Why |
|---|---|---|
| Before | 3 February 2023 | clear, nine days before the fire |
| During | none | no Sentinel-2 image was taken that day |
| After | 13 February 2023 | clear, one day after the fire |

Both are Sentinel-2 Level-2A images. {{mewang.clear_pct}} % of the picture is clear on both dates. Most of the rest is terrain shadow.

## Before and after

@figure case_mewang_images

The valley is dry and brown before the fire. This makes the burn hard to see in natural colour.

## Burn severity

@figure case_mewang_severity

@severity mewang

Nearly four fifths of the outline is in the low class. No pixel inside it is unburned, because the outline was drawn around pixels with dNBR of at least 0.10.

## Comparing methods

@methods mewang

The first row scores 1.00 because the outline *is* that map. The other rows show how far each method moves away from it.

**Compared with the reported area**

@areas mewang

## How uncertain is it?

@offsets mewang

- A background correction of 0.04 removes about a third of the area.
- The methods compared with the reported area range from 75 to 223 ha. A stricter threshold of 0.27 finds only {{mewang.methods.1.area_ha}} ha.
- Seven separate patches are in the outline. Some of the small ones may be other change.

An honest summary is: *a surface fire of roughly 100 to 220 ha, with its centre certain and its edges not*. These round numbers are a reading of the tables and not a confidence interval.

## Limitations

- No independent outline exists. Another satellite-derived patch of 121.9 ha is compared in [notebook 03](notebook-03.html); it was made from the same kind of data.
- One day after a fire, ash and scorched leaves are still in place. A later image could show more or less change.
- The low class does not prove a light fire. Fire under a closed canopy is hard to see from above.

## Run it yourself

`MEWANG_2023` is the fire that the notebooks use by default. Start with [Notebook 00](notebook-00.html).
