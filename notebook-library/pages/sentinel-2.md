# Sentinel-2

Sentinel-2 is the main image source of this library. It is free, has the bands needed for NBR, and passes often enough to catch most fires.

| | |
|---|---|
| Provider | European Union, Copernicus programme; European Space Agency |
| Read from | Google Earth Engine, harmonised collections |
| Since | 2015, and with two satellites from 2017 |
| Repeat | about every 5 days with two satellites |
| Used here for | images before, during and after a fire |

## Bands used

| Name in the notebooks | Sentinel-2 band | Centre (nm) | Pixel |
|---|---|---|---|
| BLUE | B2 | 490 | 10 m |
| GREEN | B3 | 560 | 10 m |
| RED | B4 | 665 | 10 m |
| NIR | B8 | 842 | 10 m |
| SWIR1 | B11 | 1610 | 20 m |
| SWIR2 | B12 | 2190 | 20 m |

NBR needs SWIR2, which has 20 m pixels. New fires are therefore mapped on a 20 m grid. The two example fires use a 10 m grid, where the SWIR bands are repeated and not sharper.

## Reflectance levels

- **Level-2A** is surface reflectance: the effect of the atmosphere has been removed. Mewang uses it.
- **Level-1C** is measured at the top of the atmosphere. The toolkit uses it when Level-2A is missing for a place and date. The second example, Gidakom 2019, uses it.

Both dates must have the same level. Mixing them creates change that never happened.

## Preparation

1. List every image from 60 days before to 60 days after the fire.
2. Mask cloud, cloud shadow, snow, terrain shadow and water.
3. Choose one clear image before and one after the fire.
4. Put both on the same grid.

[Find satellite images](find-satellite-images.html) shows the code.

## Limitations

- Cloud hides the ground, above all from June to September.
- Steep north-facing slopes lie in shadow in winter.
- Five days between images is long for a fast fire, and grass can recover or be grazed before the next clear image.
