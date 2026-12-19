# Otsu thresholding

Otsu’s method chooses a threshold from the image itself. Nobody has to decide on a number.

## How it works

1. Count how many pixels have each value. This is the histogram.
2. Try every possible threshold. Each one divides the pixels into two groups.
3. Keep the threshold for which the averages of the two groups differ most, weighted by the size of the groups.

It works best when the histogram has two clear humps, such as burned and unburned, of similar size.

## When it fails

A fire is usually a small part of the picture, and then there is only one large hump: unburned land. Otsu divides this hump instead.

| Fire | Otsu value of dNBR, whole picture |
|---|---|
| Gidakom 2019 | {{gidakom.methods.2.threshold:2}} |
| Mewang 2023 | {{mewang.methods.2.threshold:2}} |

For Mewang the value is close to the normal change of unburned land. Used alone, it would call a large part of the picture burned.

## Use in this library

The provisional outline uses the **higher** of 0.10 and the Otsu value. A low Otsu value therefore cannot enlarge the outline.

**Source.** Otsu (1979), in [References](references.html).
