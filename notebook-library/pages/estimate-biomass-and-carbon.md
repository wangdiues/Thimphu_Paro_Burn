# Estimate biomass and carbon

**Task.** Find out how much plant material stood on the burned land before the fire, and how sure that number is.

## The rule

`biomass in Mg = mean biomass in Mg per hectare × area in hectares`

`carbon = biomass × 0.47`

Use a biomass map from the year **before** the fire. The toolkit does not include one. Write the path of yours in `layers.json` under `biomass`.

## Run it

@code 04 py=c04 r=biomass

## Result for Mewang 2023

| | Value |
|---|---|
| Mean above-ground biomass | 48.5 Mg per hectare |
| Biomass inside the outline | 7,411 Mg |
| Uncertainty, if the errors of all cells go the same way | 3,998 Mg |
| Uncertainty, if the errors are independent | 286 Mg |
| Carbon in that biomass | 3,483 Mg |

The two uncertainties are limits. The real one lies somewhere between them. Report the larger one, because errors of neighbouring cells are usually alike.

## Check

- This is what **stood** there. It is not what burned.
- The notebook does not calculate loss or emissions. That needs loss fractions tested in these forests, and none exist yet.
- The biomass map has cells of 1 ha. Only about 150 of them fit into this burn, so the edge matters.
