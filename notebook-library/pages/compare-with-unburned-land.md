# Compare a burn with unburned land

**Task.** Separate the effect of the fire from the effect of the season and the weather.

## Why you need it

A dry winter lowers NBR everywhere, with or without a fire. Unburned land nearby shows what the weather did. The difference between the two is the effect of the fire.

`gap = NBR of the burn − NBR of the unburned land`

## How the notebook does it

1. Make one cloud-free image for every two months, from one year before the fire until today.
2. Choose unburned control land, and follow each severity class and the control land through time.
3. Subtract the control land, and then the same season before the fire.

@code 05 py=c02 r=images

Without an Earth Engine account, the notebook uses the Mewang images that come with the toolkit. Another fire needs an account once, to download its images.

@code 05 py=c03 r=series

@figure nb_05_py_03

The upper row shows the index itself, and the lower row shows it after steps 1 to 3. Read the lower row.

## Check

- Before the fire, the lines in the lower row should lie close to zero. If they do not, the control land is not similar enough.
- Never compare a monsoon image with a winter image.
- Make sure that the control land did not burn and was not cut in the same years.
