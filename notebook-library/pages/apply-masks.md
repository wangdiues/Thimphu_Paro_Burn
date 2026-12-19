# Apply cloud and shadow masks

**Task.** Remove the pixels that do not show the ground.

## Read the images with their masks

The reading function removes the pixels whose [mask codes](quality-masks.html) are switched on, and widens cloud and cloud shadow by three pixels. A pixel is kept only if it is clear on both dates.

@code 01 py=c03|pre, bad_pre >> clear = r=scenes|A <- >> clear <-

@figure data_masks

## Change the rules

Each mask has a switch in the fire’s `config.json`:

```json
{"mask_cloud": true, "mask_cloud_shadow": true, "mask_snow": true, "mask_terrain_shadow": true, "mask_water": true, "mask_dilate_px": 3}
```

## Check

- Look at the mask over the burn. If the fresh burn is masked as shadow or water, switch off that rule for this fire, and say so in your report.
- Read the share that is clear on both dates. For the examples it is {{gidakom.clear_pct}} % (Gidakom) and {{mewang.clear_pct}} % (Mewang).
- Report the masked ground near the fire as *not observed*. Never count it as unburned.
