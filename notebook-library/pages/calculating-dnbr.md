# Calculating dNBR

@lesson Calculating dNBR

@inqgis
**Objective.** Measure how much NBR fell between the two dates.

<p class="eq">dNBR = NBR before − NBR after</p>

## Step 5: calculate dNBR

Open the **Raster Calculator**, enter this formula and name the file `dnbr.tif`:

```qgis
{{qgis.expressions.dnbr}}
```

@figure g_dnbr

**Expected output.** The burn is bright. The pixel of the last lesson has a dNBR of 0.52. Most of the land is close to 0.

**Interpretation.** Other bright spots are change too, but not always fire: fields, dry grass or new shadow. A map of change is not yet a map of fire.

**Try it by hand.** A forest pixel has NIR 0.30 and SWIR2 0.08 before a fire, and NIR 0.12 and SWIR2 0.17 after it. What is its dNBR?
*Answer: NBR falls from 0.58 to -0.17, so dNBR is 0.75.*
@end
