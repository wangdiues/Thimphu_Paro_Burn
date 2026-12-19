# Calculate NBR and dNBR

**Task.** Turn two images into one map of change.

`NBR = (NIR - SWIR2) / (NIR + SWIR2)` and `dNBR = NBR before - NBR after`. The [method page](method-nbr-dnbr.html) explains both.

## In a few lines

The beginner notebook does it with plain code. The whole exercise is in [lesson 4](calculating-nbr.html) and [lesson 5](calculating-dnbr.html).

@code basics py=c05|def nbr >> nbr_post = r=nbr|nbr <- >> nbr_post <-

@code basics py=c06|dnbr = r=dnbr|dnbr <-

## In the notebooks

Notebook 01 uses one shared function, so every notebook gets the same dNBR. It also measures the background offset.

@code 01 py=c08|ch = >> offset subtracted r=dnbr|ch <- >> cat(

@figure nb_01_py_05

## Check

- The median dNBR of land far from the fire should lie between about -0.05 and +0.05.
- If it does not, read [Compare corrected and uncorrected dNBR](correct-dnbr-background.html).
- Subtract in the right order. If the burn is dark and the rest is bright, you calculated after minus before.
