# Calculating NBR

@lesson Calculating NBR

@inqgis
**Objective.** Turn two bands into one number that is high for healthy plants and low for burned ground.

<p class="eq">NBR = (NIR − SWIR2) ÷ (NIR + SWIR2)</p>

## Step 4: calculate NBR before and after

1. Choose **Raster → Raster Calculator**.
2. Enter the formula, name the file `nbr_pre.tif` and click **OK**:

```qgis
{{qgis.expressions.nbr_pre}}
```

3. Do the same for the image after the fire, as `nbr_post.tif`:

```qgis
{{qgis.expressions.nbr_post}}
```

@figure g_calc_pre

**Expected output.** Two grey images. For the pixel of the last lesson, NBR falls from 0.29 to -0.23.

@figure g_nbr_post

**Interpretation.** The burn is now dark. River beds and bare slopes are dark in *both* images. They did not burn, so one image is not enough.
@end
