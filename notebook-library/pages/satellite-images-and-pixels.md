# Satellite imagery and pixels

**Objective.** Understand what a pixel is and what its numbers mean.

## An image is a grid of numbers

A satellite image is a grid of small squares called **pixels**. In this exercise each pixel covers 10 m by 10 m on the ground. One pixel is therefore 100 m², and 100 pixels make one hectare.

@figure lesson_pixels

Zoom in and the picture turns into squares. Anything smaller than a pixel is mixed into its value. A single tree cannot be seen, but a burned slope can.

## Bands

The satellite measures several colours of light separately. Each measurement is a **band**. This exercise uses six:

| Band | Light | Seen by the eye |
|---|---|---|
| Blue, green, red | visible light | yes |
| NIR | near-infrared | no |
| SWIR1, SWIR2 | shortwave infrared | no |

So a pixel is not one number but six, one for each band.

## Reflectance

The numbers are **reflectance**: the share of sunlight that the ground sent back. A value of 0 means none and 1 means all of it. Forest has low values in visible light, often 0.03 to 0.08, which is why it looks dark from above.

The files store reflectance multiplied by 10,000, so a stored value of 1,872 means 0.1872.

## Where the pixel is

Each image carries its position and its map projection. The computer can then lay two images from different dates over each other, pixel by pixel. Both dates must use the same grid, or the comparison is wrong.

## Missing pixels

Some pixels hide the ground under cloud or shadow. They are removed and marked as *no data*. Remember the difference: **no data does not mean unburned**.

## Check yourself

A burned area has 15,287 pixels of 10 m. How many hectares is that?

*Answer: 15,287 × 0.01 = 152.87 ha, the size of the Mewang outline.*
