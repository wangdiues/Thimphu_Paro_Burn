# Assess uncertainty and map agreement

**Task.** Show how sure the map is, and where it is not.

## 1. Where do the maps disagree?

@code 03 py=c06 r=uncertainty|share <- >> passed <-

@figure nb_03_py_02

Places that every map calls burned are the most certain. Places that only a few call burned need a visit.

## 2. How much do the settings matter?

Notebook 01 repeats the outline with every combination of threshold, search radius, smallest patch, mask buffer, offset and image.

@figure nb_01_py_09

Half of the {{mewang.settings}} combinations for Mewang give less than {{mewang.sensitivity.2:0}} ha and half give more. The middle value for Gidakom is {{gidakom.sensitivity.2:0}} ha. The extremes are very wide, because they include settings nobody would choose. This range shows the effect of **choices**. It is not a confidence interval.

## 3. How well do the maps agree?

@code 03 py=c04 r=agreement|iou <-

Intersection over union (IoU) divides the area that two maps share by the area that either of them covers. Most maps use the same two images, so they can agree and all be wrong.

## 4. Measure accuracy

Accuracy needs points that were checked on the ground or in better, independent images.

1. Notebook 03 draws at least 200 random points. The crew file does not show what the map says, so the observer is not influenced.
2. Each point is labelled *burned*, *unburned* or *uncertain*.
3. Save the form as `reference/validation_points.csv` and run the notebook again. It then reports accuracy and area with 95 % intervals.

No such points exist yet for the example fires. Until they do, write **not validated** on the map.
