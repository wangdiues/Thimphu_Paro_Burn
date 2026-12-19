# Accuracy and uncertainty

Three different questions are often mixed up. This page keeps them apart.

| Question | Word | What it needs |
|---|---|---|
| Do two maps say the same? | agreement | two maps |
| How much does the result depend on my choices? | sensitivity | the same method with other settings |
| Is the map right? | accuracy | independent reference data |

## Agreement

F1 and intersection over union (IoU) compare two maps.

- `IoU = area both maps call burned / area that at least one calls burned`
- `F1 = 2 × area both call burned / (area of map 1 + area of map 2)`

Both run from 0 to 1. High agreement between maps from the same images is easy to reach and proves little.

## Sensitivity

Notebook 01 repeats the outline with many settings. A wide range means that the number depends on the settings, so you should name them. The range is **not** a confidence interval.

## Accuracy

Accuracy needs points whose true state is known from the field or from better images.

- The points must be drawn at random. Places that are easy to reach are not a fair sample.
- They must not have been used to make the map.
- The observer should not know what the map says.

From such points come:

| Measure | Meaning |
|---|---|
| User’s accuracy | of the area mapped as burned, the share that did burn |
| Producer’s accuracy | of the area that burned, the share that was mapped |
| Error-adjusted area | the burned area corrected for both kinds of error, with a 95 % interval |

## Where this library stands

Neither example fire has independent reference points. Every score here is agreement, and every map is **not validated**.

**Source.** Olofsson and others (2014), in [References](references.html).
