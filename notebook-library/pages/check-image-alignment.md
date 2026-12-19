# Check image alignment

**Task.** Make sure that the same pixel shows the same place in both images.

## Why it matters

If one image is shifted, every edge in the landscape shows a false change: roads, rivers, the borders of fields. A shift of one pixel can already draw thin lines of high dNBR.

The notebooks put both images on one grid, but they do **not** measure whether the landscape lines up within that grid. Check it yourself in one of two ways.

## Look

Open both images in QGIS, zoom to a road junction or a river bend away from the burn, and switch the upper image on and off. The junction should not jump.

## Measure

This script moves the second image by a few pixels in every direction and finds where the two match best. It is a separate check and not part of the notebooks. Run it from the `fire_toolkit` folder.

@snippet check_alignment

## Read the result

For the Mewang images the best match is at 0.0 pixels, so nothing needs to be moved. For the Gidakom images of 2019 the same check gave about 0.4 of a 10 m pixel, or 4 m, which is still less than half a pixel.

| Shift | What to do |
|---|---|
| below half a pixel | continue |
| half to one pixel | continue, but do not trust thin lines of change |
| more than one pixel | choose another date, or shift the image before you use it |

These limits are practical advice and not a standard.
