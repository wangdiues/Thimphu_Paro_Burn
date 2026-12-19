# Reference perimeters

A reference perimeter is an outline of the fire that maps are compared with. What the comparison proves depends on where the outline came from.

## Three kinds

| Kind | Where it comes from | What a comparison shows |
|---|---|---|
| Independent | a field survey, or images that were not used for the map | accuracy |
| Mapped from satellite images | drawn or calculated from similar images | agreement |
| Provisional | made by the notebook from dNBR and fire detections | how well a method repeats dNBR |

## Outlines in the examples

| Fire | Outline | Kind | Area |
|---|---|---|---|
| Gidakom 2019 | project patch derived from Landsat | mapped from satellite images | {{gidakom.outline_ha}} ha |
| Mewang 2023 | made in notebook 01 | provisional | {{mewang.outline_ha}} ha |

Neither outline is independent. The scores in this library therefore show **agreement, not accuracy**.

## Key variables

The notebooks read a GeoPackage, shapefile or KML file with one or more polygons. If the file holds several fires, name the column and the value that pick the right one. The file goes in the fire’s `reference` folder, and its name in `config.json`:

```json
{"reference": {"file": "reference/your_file.gpkg", "layer": null, "field": null, "value": null}}
```

## Preparation

- Check the date. The outline must belong to this fire and not to an earlier one.
- Open it over the false-colour image and see if it follows the burn.
- Write down who made it, from what, and when.

## Limitations

- Outlines often include unburned islands, so their area can be larger than the burned area.
- An outline drawn from 30 m images has a stepped, approximate edge.
- Reported areas are often estimated in the field. A difference from the map does not say which of them is wrong.
