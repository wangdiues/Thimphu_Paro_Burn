# Background correction

Background correction removes the change that unburned land also shows between two dates.

## Why unburned land changes

The sun stands at a different height, grass dries, leaves open, the soil is wetter. All of this changes NBR a little, everywhere. The fire comes on top of it.

## How the offset is measured

| Version | Offset |
|---|---|
| Distant land | median dNBR of all clear pixels far from the fire |
| Matched land | the same, using only pixels with similar elevation, slope, aspect and greenness as the fire |

The corrected value is `dNBR - offset`.

## When it matters

In the two examples the offset is about {{gidakom.offset:2}}. This matters little where dNBR is 0.5 and a great deal where it is 0.12. Fires with weak change therefore depend most on the correction.

## Use in this library

The notebooks measure and report the offset but do not subtract it unless you set `apply_dnbr_offset`. The workshop does subtract it. Neither is wrong, but areas from the two must not be mixed in one table.

One number for the whole picture is a simplification. Grassland may change far more than forest, so the correction can be right on average and wrong for a particular slope.

See [Compare corrected and uncorrected dNBR](correct-dnbr-background.html).

**Source.** Miller and Thode (2007), in [References](references.html).
