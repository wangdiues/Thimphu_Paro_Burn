# NBR and dNBR

The Normalised Burn Ratio compares the two bands that fire changes most. Its difference between two dates is the basis of every severity map in this library.

## Formula

`NBR = (NIR - SWIR2) / (NIR + SWIR2)`

`dNBR = NBR before - NBR after`

NBR lies between -1 and 1. Healthy forest is usually above 0.4, and fresh burns are near or below zero. A fall in NBR gives a positive dNBR.

## Worked example

| | NIR | SWIR2 | NBR |
|---|---|---|---|
| Before | 0.30 | 0.08 | 0.58 |
| After | 0.12 | 0.17 | -0.17 |

dNBR is 0.58 - (-0.17) = 0.75.

## Strengths

- Two bands and two images are enough.
- The ratio removes part of the effect of slope and sunlight.
- It has been used and tested in many countries, so results can be compared.

## Weaknesses

- It measures change in reflectance, not damage.
- Where there was little vegetation, dNBR stays small even after a severe fire. [RdNBR and RBR](method-rdnbr-rbr.html) address this.
- Harvest, drying grass, snow and shadow also change NBR.
- Fire under a closed canopy changes it little.

## In practice

See [Calculate NBR and dNBR](calculate-nbr-and-dnbr.html).

**Source.** Key and Benson (2006), in [References](references.html).
