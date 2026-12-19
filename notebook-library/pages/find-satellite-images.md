# Find satellite images for a forest fire

**Task.** List every image over a fire and see how clear each one is.

You need the place and dates of the fire, and a Google Earth Engine project ([set-up](installation.html#set-up-google-earth-engine)).

## 1. Describe the fire

In notebook 00, give the fire a name, a point inside the burn, and its first and last day. If you are unsure of the last day, choose one a day or two later.

@code 00 py=c02|FIRE_ID >> SENSOR r=fire

In R these values are the parameters at the top of the notebook.

## 2. Search

The search covers 60 days before and after the fire. For each date it measures the share of the box under cloud, cloud shadow, snow, terrain shadow and water.

@code 00 py=c04|cand = >> display(cand r=download

## 3. Read the list

@figure nb_00_py_04

Tall bars are clear dates. For the Mewang fire nearly every image in January was clear, and cloud returned in March.

## Check

- Is there at least one clear image on each side of the fire?
- If not, raise `days_before` or `days_after` in `config.json`, or use [Landsat](landsat.html).

**Next.** [Select suitable pre-fire and post-fire dates](choose-image-dates.html).
