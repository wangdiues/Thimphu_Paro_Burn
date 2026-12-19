# Compare mapping methods

**Task.** See how the burned area depends on the method.

@code 03 py=c02|import >> s, maps r=maps|F <- >> maps <-

@code 03 py=c03 r=areas

## Gidakom 2019

Here the outline was mapped from satellite images beforehand.

@methods gidakom

## Mewang 2023

Here the outline was made from dNBR of at least 0.10, so that row agrees with itself perfectly. Read the others as distance from that choice.

@methods mewang

## Read the tables

- **F1** is 1 when two maps are the same and 0 when they share nothing. It measures agreement.
- For Gidakom, most methods stay close to each other, because the burn is strong.
- For Mewang the area runs from {{mewang.methods.1.area_ha}} to {{mewang.methods.2.area_ha}} ha, because much of the burn is close to every threshold.
- An Otsu threshold taken from the whole box depends on what else is in the box. For Mewang it fell to 0.04, which is inside the normal change of unburned land.

## Rules used by other projects

The [benchmark table](benchmark-references.html#mapping-rules-compared) applies the rules of other organisations to the same images. Its F1 values for Mewang are lower than the ones above, because it compares with another satellite-derived patch and not with the provisional outline.

## Report it

Name the method and its threshold, and give the range of the other methods beside your number. One number without its method cannot be compared with anything.
