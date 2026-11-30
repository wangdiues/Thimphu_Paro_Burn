# Part 1. Background and theory

## 1.1 Forest fires in Paro and Thimphu

Most forest fires in Paro and Thimphu are small surface fires in the dry season, roughly November to May. They are mostly started by people. They burn through blue pine, chir pine, broadleaf and mixed conifer forest, and through the open grass and scrub slopes between them.

The Department of Forests and Park Services (DoFPS) records each fire with a date, a location, an estimated area and, where known, a cause. Nobody had yet tested how well free satellite images can confirm and map these fires, or how strongly the burned land changed.

[[fig 01-severity/01 p01_fig_01_incident_overview.png]]

## 1.2 Fire intensity, fire severity and burn severity

Three terms are often mixed up:

| Term | Meaning | How it is measured |
|---|---|---|
| **Fire intensity** | how much energy the fire releases while burning | flame length, heat (for example the fire radiative power seen by thermal satellites) |
| **Fire severity** | how much the fire changed the vegetation and soil right after burning | field scores such as the **Composite Burn Index (CBI)**, satellite change indices |
| **Burn severity** | fire severity plus the first response afterwards (tree death, resprouting) | the same, usually measured about a year after the fire |

Satellites measure **spectral change**: how much the light reflected from the land changed. Spectral change becomes "severity" only after it is matched to field measurements such as CBI plots. This has not been done yet, so the classes are called **spectral-change classes**, not severity classes.

## 1.3 The questions, in order of the evidence available

1. **Detection.** Can 20–30 m satellite images (Sentinel-2 and Landsat) detect the fires DoFPS recorded? And how do we know a detection is real and not noise?
2. **Spectral change.** For detected fires, how strongly did the vegetation signal change, and how sensitive are the maps to the analysis choices?
3. **Trajectories.** How does the satellite signal of burned areas develop in the years after the fire?
4. **Inventory completeness.** How much of the fire activity seen by thermal satellites appears in the DoFPS record, and what do images of the largest fires while burning show?

A further task prepares the next phase: **design the fieldwork** that will turn spectral change into measured severity and test the map's accuracy.

| Question | Analysis script | Result folder | Practical |
|---|---|---|---|
| Detection and spectral change | `02_severity_mapping.R` | `outputs/01-severity` | [Practical 1](pg-practical-1.html) |
| Trajectories | `03_post_fire_recovery.R` | `outputs/02-recovery` | [Practical 2](pg-practical-2.html) |
| Field design | `04_cbi_field_plan.R` | `outputs/03-cbi-plan` | [Practical 3](pg-practical-3.html) |
| Inventory completeness and active fire | `12_active_fire_events.R`, `15_top6_active_fire.R`, `16_active_fire_results.R` | `outputs/04-active-fire` | [Practical 4](pg-practical-4.html) |

## 1.4 The main answers (you will see every number in the practicals)

1. **Detection works for larger fires.** Of 53 recorded fires, 46 have satellite images and 21 were mapped. 92% of fires reported at 10 ha or more were detected, but only 15% of those under 1 ha.
2. **The detection rule holds up on data it was not tuned on.**
   - In 1,766 held-out "placebo" zones with no reported fire, it fired in 7.0% (95% interval 5.9–8.2%).
   - It detected 88% of fires that satellite thermal sensors also saw, against 23% of those they did not see.
3. **The choice of images matters.** Changing the before/after image periods changes roughly a quarter or more of the mapped patch area.
4. **Landsat and Sentinel-2 map the same fire differently.** Their median patch overlap (Jaccard) is 0.77, so both are reported.
5. **Mapped area is provisional.** About 1,135 ha of unique burned area, with a range of 851–1,485 ha depending on the analysis choices. The classes are spectral, not field-verified.
6. **Burned patches stay spectrally changed for years.** The signal drops by 0.145 NBR in the first post-fire year and is still 0.085 lower four years later.
7. **The fire record is incomplete.** FIRMS recorded 130 thermal events in 2017–2026; only 13 matched a DoFPS record, and 42 DoFPS records had no thermal event.
8. **Some fires were photographed while burning.** Eight of the largest fires show smoke or flames in a Sentinel-2 or Landsat image; three of them have no DoFPS record.

# Part 2. How satellites see fire

## 2.1 Reflectance and spectral bands

Sunlight is a mix of wavelengths. Leaves, soil, ash and water reflect each wavelength differently. A satellite sensor measures the share of sunlight reflected in several wavelength ranges, called **bands**. Each band is a raster: a grid of **pixels**, each holding a number called **reflectance**, between 0 and 1.

Three bands matter here:

| Band | Wavelength | Healthy vegetation | Burned surface |
|---|---|---|---|
| Red | about 0.66 µm | low (chlorophyll absorbs red light) | higher |
| Near-infrared (NIR) | about 0.86 µm | **high** (leaf cell structure scatters it) | **low** |
| Shortwave infrared 2 (SWIR2) | about 2.2 µm | **low** (water in leaves absorbs it) | **high** (dry ash, char, bare soil) |

Fire **lowers NIR and raises SWIR2**. That opposite movement is what the burn indices use.

## 2.2 The two satellites

| | Landsat 8 and 9 (earlier 5 and 7) | Sentinel-2A and 2B |
|---|---|---|
| Operator | USGS and NASA | European Space Agency |
| Pixel size used here | 30 m (0.09 ha) | 20 m (0.04 ha) |
| NIR / SWIR2 bands | B5 / B7 (Landsat 5 and 7: B4 / B7) | B8A / B12 |
| Images of the same place | about every 8 days (two satellites) | about every 5 days (two satellites) |
| Archive | since 1984 (Landsat 8 since 2013) | since 2015 (both satellites since 2017) |

Each fire is analysed separately with both satellites, so most fires have two **incident–sensor pairs**.

## 2.3 Clouds and composites

In Bhutan, many images are cloudy, especially from June to September. Instead of choosing one image, the analysis uses a **composite**: for each pixel, the **median** of all cloud-free values in a time window. For example, a 90-day window with 18 images gives each pixel the middle value of its clear observations. The median ignores the occasional missed cloud or shadow better than the mean.

Every composite comes with the number of valid observations per pixel and, in its `.json` file, the date of every image used. For the training fire, the before composite combines 18 Sentinel-2 images and the after composite 20 ([Practical 1, Step 1, Block 04](pg-practical-1.html#practical-1-concepts-b04)).

## 2.4 NBR and NDVI

**Normalized Burn Ratio:**

NBR = (NIR − SWIR2) / (NIR + SWIR2)

**Normalized Difference Vegetation Index:**

NDVI = (NIR − Red) / (NIR + Red)

Both run from −1 to +1. To see how the formula behaves, here it is with round illustrative reflectances (arithmetic only, not measured values):

| Surface | NIR | SWIR2 | NBR |
|---|---|---|---|
| Dense forest | 0.30 | 0.08 | (0.30 − 0.08) / (0.30 + 0.08) = **0.579** |
| Grass slope | 0.22 | 0.15 | **0.189** |
| Freshly burned | 0.12 | 0.20 | **−0.250** |

Dense green forest has NBR of about 0.4–0.7, and burned ground is near 0 or negative. The composites store NBR and NDVI multiplied by 10,000 as whole numbers to save space, so 5,790 means 0.579. In the real data, the median NBR within 500 m of the training fire's reported point fell from 0.467 before the fire to 0.335 after it ([Practical 1, Step 1, Block 05](pg-practical-1.html#practical-1-concepts-b05)).

## 2.5 dNBR: the change

**dNBR = NBR before − NBR after.**

A positive dNBR means the vegetation signal dropped. For the illustrative forest pixel above, if it burns to the "freshly burned" values, dNBR = 0.579 − (−0.250) = 0.829.

The classic US field guide (Key & Benson 2006) treats dNBR below about 0.100 as unburned. That 0.100 is used here as the minimum change for a burned pixel.

## 2.6 The problem of background change, and the reference ring

NBR also changes for reasons other than fire: season (dry grass in March, green grass in July), snow, soil moisture, sun angle and differences between images. So even unburned land shows some dNBR.

The solution is a **reference ring**. Around each reported fire, take a ring 2–5 km away: outside the fire, but in the same landscape, season and images. The median dNBR of its usable pixels is the **background change**, or **offset**:

**dNBR_c = dNBR − median dNBR of the ring**

For the training fire, the ring's median dNBR is +0.052, so 0.052 is subtracted from every pixel's dNBR ([Practical 1, Step 1, Block 07](pg-practical-1.html#practical-1-concepts-b07)).

## 2.7 RBR and RdNBR: scaling the change by the vegetation present

A change of 0.20 means more in sparse grass than in dense forest, because sparse grass had less to lose. Two indices scale for this.

**Relativized Burn Ratio** (Parks et al. 2014):

RBR = 1000 × dNBR_c / (NBR before + 1.001)

**Relative dNBR** (Miller & Thode 2007):

RdNBR = 1000 × dNBR_c / √|NBR before|

The factor 1,000 puts values on the scale used in the literature. Here are both formulas for the same change, dNBR_c = 0.20, at three starting values (arithmetic only):

| NBR before | RBR | RdNBR |
|---|---|---|
| 0.60 (forest) | 125 | 258 |
| 0.30 | 154 | 365 |
| 0.05 (sparse grass) | 190 | **894** |

RdNBR shoots up when NBR before is near zero, because it divides by a very small number. Paro and Thimphu have many sparse grass slopes, so **RBR is the main index**.

## 2.8 Spectral-change classes

Inside detected burned patches, RBR is grouped with published thresholds (Parks et al. 2018):

| Class | RBR |
|---|---|
| Low spectral change | below 116 |
| Moderate spectral change | 116 to below 283 |
| High spectral change | 283 and above |

These thresholds were fitted to field CBI plots in North American conifer forests. Whether they suit Bhutan is unknown until local CBI plots are measured ([Practical 3](pg-practical-3.html) shows the plots designed for this).

[[fig 01-severity/02 p01_fig_02_change_maps_top6.png]]

## 2.9 Masks: pixels that cannot be trusted

Three kinds of pixel are excluded:

1. **Not vegetated before the fire:** NDVI before below 0.2. This removes rock, buildings, roads, water and snow; you cannot burn what is not vegetation.
2. **Deep terrain shadow:** in steep mountains, slopes facing away from the sun get little direct light, and their reflectance is unreliable. The analysis calculates the sun's position for the middle of the after window at 10:30 local time (the satellites' overpass). With the slope and aspect from the elevation model, it gets **cos(i)**, the cosine of the angle between the sun and the slope's face: 1 = facing the sun directly, 0 = grazing light, negative = in shadow. Pixels with cos(i) below 0.15 are masked.

   With the real sun position of the training fire (elevation 44°, from the south-east), flat ground has cos(i) = 0.70, a 35° north-facing slope 0.24 and a 35° south-facing slope 0.90. See the real illumination map in [Practical 1, Step 1, Block 06](pg-practical-1.html#practical-1-concepts-b06).
3. **Missing data:** pixels with no clear image in a window.

## 2.10 Windows: which "before" and "after"?

The choice of time window strongly affects the result.

| Window | Dates relative to the fire | Use |
|---|---|---|
| **preM** (season-matched before) | the same 90 days, one year earlier | **main** before image |
| pre90 (adjacent before) | the 90 days just before the fire | method of version 1.0; now a sensitivity test |
| **p90** (after) | the 90 days after the fire | **main** after image |
| p30, p60 | 30 or 60 days after | shorter after windows (sensitivity) |
| ext (extended) | the same 90 days one year after | includes delayed tree death and regrowth |

**Why season-matched?** Most fires burn in winter and spring. An adjacent before image (December) compared with an after image (March) mixes fire with seasonal change: snow melt, drying grass. Comparing January–April 2025 with January–April 2024 keeps the season the same.

Only one pair, DOFPS_2019_R00015 with Sentinel-2, has no usable season-matched composite. It falls back to the adjacent window and is flagged. For that fire, the Landsat pair (season-matched) is the one used in the main map.

[[fig 01-severity/07 p01_fig_07_window_sensitivity.png]]

# Part 3. Detection and statistics in simple language

## 3.1 From pixels to a detected burned patch

The detection rule has five parts ([Practical 1, Step 1, Blocks 08–09](pg-practical-1.html#practical-1-concepts-b08) shows each one on the training fire):

1. **Candidate pixels.** A pixel is a candidate if dNBR_c ≥ 0.100 *and* its RBR is above the **99.5th percentile** of RBR in the reference ring. Only 0.5% of the ring's unburned pixels reach that value, so it is "unusually high for this landscape and season".
2. **Patches.** Candidate pixels that touch each other, including corners (**8-connectivity**), form numbered patches.
3. **Minimum size.** A patch must be at least **1 ha**: 25 Sentinel-2 pixels or 12 Landsat pixels. Smaller groups are too easily noise.
4. **Search zone.** A fire is **detected** if a large patch touches the **500 m circle** around the reported point. DoFPS coordinates are often approximate, so the patch need not cover the point itself.
5. **Hysteresis growth.** The strict threshold finds the fire's core but cuts off its lightly burned edges. The detected patch is therefore grown into connected pixels above a gentler threshold, the ring's 95th percentile. Training fire: 96.6 ha before growth, 153.2 ha after. The name comes from physics: a strict threshold to switch on and a looser one to stay on.

The 99.5th percentile and the 1 ha minimum were **chosen** from 20 combinations, as described next.

## 3.2 Placebo zones: how do we know detection is not noise?

A rule that "finds" a fire near every report might simply be finding noise. To test this, the same rule is applied to **placebo zones**: random 500 m circles 1.5–4.5 km from each reported fire, where no fire was reported. If the rule "detects" a fire there, that counts as **background detection**.

- There are 24 zones per incident–sensor pair: 3 distance bands × 8 zones.
- **Selection zones** (half of the farthest band) are used to **choose** the rule. The best rule is the one that finds the most reported fires while keeping background detection at or below 10%.
- **Held-out zones** (all others: 1,766 usable zones) are used only to **test** the chosen rule. This is like a school exam: you cannot grade students with the same questions you used to teach them.
- A placebo detection is not proven to be a false alarm, because some fires are never reported. That is why it is called a **background-detection rate**, not a false-positive rate.

[[fig 01-severity/03 p01_fig_03_rule_selection.png]]

## 3.3 Independent thermal evidence

Two satellite fire products from completely different sensors act as an outside check:

- **FIRMS active fire.** NASA's MODIS (1 km) and VIIRS (375 m) thermal sensors detect pixels much hotter than their surroundings while a fire burns.
- **MODIS MCD64A1 burned area.** A monthly 500 m map of burned pixels.

A fire has **thermal evidence** if either product shows fire within 1 km of the reported point, from 10 days before to 30 days after the reported date. These products miss most small surface fires, so they only partly confirm the result. Still, a rule that finds 88% of thermally confirmed fires but only 23% of unconfirmed ones is clearly responding to real fire.

[[fig 01-severity/04 p01_fig_04_independent_evaluation.png]]

## 3.4 Proportions and their uncertainty: the Wilson interval

When 23 of 26 fire–sensor pairs with thermal evidence are detected, the rate is 88%. With only 26 pairs, though, the true rate could be lower or higher. The **Wilson 95% confidence interval** (here 71–96%) gives the plausible range. It works well for small numbers and for rates near 0% or 100%.

## 3.5 Logistic regression and the odds ratio

Does detection depend on fire size? **Logistic regression** models the chance of detection (between 0 and 1) from predictors such as log10(reported area) and sensor. Its results are **odds ratios**:

- **Odds** = chance of detection ÷ chance of no detection.
- Fitted to the 91 pairs in `data/derived/incident_sensor_metrics.csv`, the odds ratio is **9.5 per tenfold area**: a 10 ha fire has 9.5 times the odds of detection of a 1 ha fire. The sensor makes little difference (p = 0.48).

[[fig 01-severity/05 p01_fig_05_detection_by_area_sensor.png]]

## 3.6 Comparing two maps: the Jaccard index

Jaccard = area mapped by both ÷ area mapped by either.

It is 1 for identical maps and 0 for maps with no overlap. Training fire: Landsat 144.4 ha and Sentinel-2 153.2 ha, both 137.6 ha, either 160.1 ha, so Jaccard = 137.6 / 160.1 = 0.86. The median over all fires detected by both sensors is 0.77.

## 3.7 Repeated measurements: mixed models

For the trajectories, each fire is measured every year: −1 (before), 0, 1, 2 and so on. Measurements of the same fire are related, and the number of fires differs from year to year: 20 fires are observed in year 0 but only 6 in year 4. A simple average for year 4 would describe only the 6 fires that happen to be old enough.

A **linear mixed model** gives each fire its own starting level (a **random effect**) and estimates the average change in each year since fire (the **fixed effects**). Each fire is compared with itself. The analysis uses the R package `lme4` and reports **estimated marginal means** (the model's average per year, from `emmeans`). [Practical 2, Step 1, Block 08](pg-practical-2.html#practical-2-concepts-b08) sets the simple averages beside the model estimates.

The same idea is used for the fuel and terrain models, with burned patches nested in fires.

## 3.8 Many tests: Holm and Benjamini–Hochberg

Run 20 tests at p < 0.05 and, on average, one will look "significant" by chance. Adjustments correct this:

- **Holm:** sorts p-values and multiplies the smallest by the number of tests, the next by one fewer, and so on. It is strict and used for the year-by-year trajectory tests.
- **Benjamini–Hochberg (BH):** controls the share of false discoveries. It is less strict and used for the many fuel descriptors.

## 3.9 Spatial autocorrelation: Moran's I

Nearby burned patches tend to be similar. If a model's leftover errors (**residuals**) are still similar for neighbouring patches, the model's p-values are too optimistic. **Moran's I** tests this. Here p = 0.80 (`data/derived/results_severity.json`), so there is no sign of leftover spatial pattern.

## 3.10 Field sampling: calibration and accuracy need different samples

The field design has two separate samples:

- **Sample A, calibration.** CBI plots placed where the mapped class is **uniform**, so that the plot surely represents its class. They are used to fit the relationship between RBR and field CBI, which gives local class thresholds.
- **Sample B, accuracy.** Points drawn at **random** within each mapped class (a **stratified random sample**), with no uniformity filter, so that hard, mixed places are included as often as they occur. Each point has a known **inclusion probability**: its chance of being picked. With these, map accuracy and an **error-adjusted area** with confidence intervals can be estimated (Olofsson et al. 2014).

Using the uniform calibration plots to measure accuracy would make the map look better than it is, because they avoid exactly the places where maps are most often wrong. [Practical 3, Step 1](pg-practical-3.html#practical-3-concepts) shows the uniformity test on a real fire.

## 3.11 Fire events and the completeness of the record

A FIRMS detection is one hot pixel seen by one satellite pass. Detections within 1.5 km and 2 days of each other are grouped into one **fire event**, and a DoFPS record whose point lies within 3 km of an event's detections, with overlapping dates, is a **match**. Events without a match are "FIRMS only"; records without an event are "DoFPS only". Each detection also carries a **fire radiative power (FRP)** in megawatts, a measure of the heat released.

For the largest events, every Sentinel-2 and Landsat overpass during the fire was checked by eye: smoke shows in true colour, flames glow orange-red in shortwave-infrared false colour. Bright metal roofs can glow the same way, so each image was judged by an interpreter, not by a threshold. [Practical 4, Step 1](pg-practical-4.html#practical-4-concepts) follows one fire from its hot spots to its image.

[[fig 04-active-fire/02 p04_fig_02_location_map.jpg]]

# Part 4. The data in detail

All inputs were taken from data already in the FIRE-BHUTAN project. The only exceptions are the season-matched composites and the active-fire scenes, which were downloaded once after checking that the project had nothing equivalent. Every file below is in the project you extracted; the scripts run offline.

## 4.1 DoFPS fire records

| Item | Detail |
|---|---|
| File | `data/inputs/dofps_incidents_paro_thimphu.csv` |
| Content | 100 records in Paro and Thimphu, 2017–2025: event ID, dzongkhag, gewog, village, forest type, cause, start and suppression dates, coordinates, reported area, quality flags |
| Cleaning | Coordinates were checked and fixed in the parent project (swapped latitude and longitude, degree–minute–second formats). Dates were checked. Possible duplicates were flagged. |
| Used | **53** records with valid coordinates and dates inside the study area (`in_study_area = TRUE`); reported areas 0.02–323 ha, median 0.88 ha |
| Imagery | 46 of the 53 have composites. The other 7 were left out of the image download because of quality flags. |
| Limitation | The coordinates mark where a fire was reported, not its perimeter. Areas are estimates. Small fires may be missing. |

## 4.2 Satellite composites

| Item | Detail |
|---|---|
| Adjacent windows (v1.0) | `data/raw/events/<event>_<sensor>_pre.tif` and `_post.tif` (+ `.json`): 90 days before and 90 days after the fire; bands `nbr_x10000`, `ndvi_x10000`, `valid_observations` |
| Season-matched (v1.1) | `data/raw/events_seasonal/<event>_<sensor>.tif` (+ `.json`): 12 bands, NBR, NDVI and observation count for each of the windows preM, p30, p60 and ext |
| Area | a circle of 5.5 km radius around each reported point, so the 2–5 km reference ring fits inside |
| Source | Landsat Collection 2 Level 2 and Sentinel-2 Level 2A surface reflectance, cloud-masked and composited in Google Earth Engine |
| `.json` files | window dates, number of images, the date and ID of every image used, and a checksum |
| Example | `DOFPS_2025_ID317_sentinel.tif`: 550 × 549 pixels of 20 m. The preM window (2024-01-05 to 2024-04-04) has 18 images and the ext window 24. |

## 4.3 Annual Landsat NBR (for trajectories)

`data/raw/landsat_annual_nbr/landsat_nbr_<year>.tif`, 2012–2025: the median NBR of all clear Landsat images in each calendar year, with a count of valid observations.

## 4.4 Independent evidence and land cover

| Data | File | Source |
|---|---|---|
| Active fire | `data/inputs/validation/firms_points.csv` (1,369 points) | NASA FIRMS MODIS and VIIRS, nominal or high confidence |
| Burned area | `data/inputs/validation/mcd64a1_burned_pixels.csv` (297 pixels) | MODIS MCD64A1 Collection 6.1, with burn dates |
| Annual land cover | `data/inputs/validation/dw_label_30m_<year>.tif` | Google Dynamic World annual most frequent label |
| Land cover 2021 | `data/inputs/validation/worldcover2021_30m.tif` | ESA WorldCover 2021 |

## 4.5 Terrain, forest type, access and fuel

| Data | File | Source and use |
|---|---|---|
| Elevation | `data/inputs/dem_30m.tif` | Copernicus GLO-30 elevation model: slope, aspect and the shadow mask |
| Forest type | `data/inputs/forest_type_50m.tif` | DoFPS forest-type map: forest type of burned pixels |
| Walking time | `data/inputs/walk_time_to_road_h_100m.tif` | parent project model: field plot accessibility |
| Study area | `data/inputs/study_area.gpkg` | dzongkhags, gewogs, 5 km context buffer |
| Fuel descriptors | `data/inputs/RESTRICTED/...` (historical folder name) | derived from National Forest Inventory 2022 plots; included in the package by DoFPS; used for the exploratory fuel models |

Every raster is in **EPSG:5266 (DRUKREF 03 / Bhutan National Grid)**, in metres. Latitudes and longitudes in CSV files are WGS84.

## 4.6 Active-fire data

| Data | File | Content |
|---|---|---|
| FIRMS detections | `data/derived/afire/firms_detections.gpkg` | 637 detections in Paro and Thimphu, 2017–2026, each with its fire event, sensor, date, time and FRP |
| Fire events | `data/derived/afire/fire_events.csv` | 130 FIRMS events and 42 DoFPS-only records, with the source of each |
| DoFPS matching | `data/derived/afire/dofps_events.csv` | each DoFPS record with its matched event and distance |
| Scenes | `data/raw/afire/scenes/*.tif` (+ `.json`) | the original top-of-atmosphere bands of the retained Sentinel-2 and Landsat images |

## 4.7 The settings file `config/settings.json`

Every analysis choice is in one text file. Open it in RStudio from the **Files** pane (`config/settings.json`); read it, but do not change it during the workshop. The `severity` section holds:

| Setting | Value | Meaning |
|---|---|---|
| `reference_ring_m` | [2000, 5000] | reference ring 2–5 km from the reported point |
| `search_radius_m` | 500 | search zone radius |
| `noise_quantile_grid` | 0.95, 0.975, 0.99, 0.995 | candidate ring percentiles tried |
| `min_patch_ha_grid` | 0.1, 0.25, 0.5, 1, 2 | candidate minimum patch sizes tried |
| `max_placebo_rate` | 0.10 | maximum background detection allowed when choosing the rule |
| `grow_quantile` | 0.95 | gentler threshold for hysteresis growth |
| `min_pre_ndvi_vegetated` | 0.2 | vegetation mask |
| `unburned_low_dnbr_x1000` | 100 | minimum dNBR_c × 1000 for a burned pixel |
| `rbr_low_moderate`, `rbr_moderate_high` | 116, 283 | class thresholds |
| `min_cos_illumination`, `overpass_local_time_h` | 0.15, 10.5 | shadow mask |
| `windows` | main [preM, p90]; fallback [pre90, p90]; five sensitivity configurations | time windows |
| `placebo` | 3 bands (1.5–2.5, 2.5–3.5, 3.5–4.5 km), 8 zones each, selection = band 3 zones 1–4 | placebo design |
| `search_radius_test_m` | 100, 250, 500, 1000 | radius sensitivity |
| `thermal` | 1,000 m, 10 days before, 30 days after | thermal evidence window |

The `recovery` section sets the trajectory years. The `field_plan` section sets the field design: 20 plots per class plus 25% reserve, walk ≤ 2 h, slope ≤ 40°, spacing ≥ 90 m, priority year 2025, field season start 15 January 2027, 50 accuracy points per class.
