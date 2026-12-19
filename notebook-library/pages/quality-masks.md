# Image quality and preprocessing

A mask marks the pixels that do not show the ground clearly. Those pixels are left out of every calculation.

@figure data_masks

## Mask codes

| Code | Meaning | Sentinel-2 source | Removed in new fires |
|---|---|---|---|
| 0 | clear | | no |
| 1 | cloud or cirrus | scene classification 8, 9 and 10 | yes, widened by 3 pixels |
| 2 | cloud shadow | scene classification 3 | yes, widened by 3 pixels |
| 3 | snow or ice | scene classification 11 | yes |
| 4 | terrain shadow | elevation model and sun position | yes |
| 5 | water | scene classification 6 | yes |
| 6 | saturated | band quality | yes |
| 255 | no data | outside the image | always |

Landsat masks come from its `QA_PIXEL` band and use the same codes.

## Preparation

A pixel enters the change calculation only if it is **clear on both dates**. Cloud edges are thin and easily missed, so cloud and cloud shadow are widened by three pixels. You can switch each rule on or off in `config.json`.

The Gidakom example keeps the rules of an earlier study: it removes only cloud and cloud shadow. The Mewang example uses all of them.

## Limitations

- No cloud mask is perfect. Bright roofs and bare rock can be called cloud, and thin cloud can be missed.
- Fresh burns are dark and are sometimes called shadow or water. Look at the mask over the burn before you trust the area.
- Masked ground is **not observed**. It may have burned. The notebooks report how much ground near the fire was not seen.
