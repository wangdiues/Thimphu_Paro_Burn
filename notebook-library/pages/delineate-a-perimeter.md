# Delineate a burned-area perimeter

**Task.** Draw the outline of a fire when nobody has mapped it.

## How the notebook does it

1. Keep clear pixels with dNBR of at least 0.10, or the [Otsu](method-otsu.html) value if that is higher.
2. Remove single pixels.
3. Keep patches of at least 1 ha that lie at least half within 1 km of the fire point or a detection.
4. Leave holes open, so that unburned islands stay unburned.

@code 01 py=c09|if ref is None >> prov = None r=outline|prov <- >> validated

@figure nb_01_py_06

## Adjust it

Compare the outline with the false-colour image. The settings are in `config.json`, under `provisional_reference`.

| Problem | Change |
|---|---|
| Part of the burn is missing | raise `search_km` or lower `min_dnbr` |
| Fields or landslides are included | lower `search_km` or raise `min_dnbr` |
| Many tiny patches | raise `min_patch_ha` |

## Use a better outline

If you have a mapped perimeter, put it in the fire’s `reference` folder and name it in `config.json`. See [Reference perimeters](reference-perimeters.html).

## Check

> An outline made this way is **provisional**. Do not use it to test dNBR: it was made from dNBR, so they will agree.
