# Display natural-colour and false-colour composites

**Task.** Draw images in which the burn is easy to see.

## Band combinations

| Picture | Red, green, blue on the screen | Use |
|---|---|---|
| Natural colour | RED, GREEN, BLUE | what the eye would see |
| False colour after a fire | SWIR2, NIR, GREEN | forest is green, the burn is dark red |
| During a fire | SWIR2, SWIR1, NIR | sees through smoke; flames are orange |

## Before and after

@code 01 py=c05|fig, axs >> save(fig, 'fig01 r=before-after

@figure case_mewang_images

## During the fire

This needs an image from a day when the fire was burning. Mewang has none, so the picture shows another fire, Gidakom 2019. The images are shown without a mask, because smoke would be removed as cloud.

@code 01 py=c05|if during >> save(fig, 'fig02 r=during

@figure case_gidakom_during

## Without code

[Make image composites in QGIS](make-composites-in-qgis.html) shows the same band combinations with menus.

## Check

- Each picture is brightened by itself. Do not compare brightness between two pictures; compare index values instead.
- Dark red is not always fire. Compare with the image from before.
