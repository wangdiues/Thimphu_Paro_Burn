# Data health report: Satellite detection and provisional spectral-change mapping of DoFPS fire incidents, Paro and Thimphu, 2018-2025

Generated 2026-11-30 14:57. Produced before any figure was drawn.

## Analyst notes

- 53 incidents in Paro and Thimphu have valid coordinates and dates (fires 2017-02-12 to 2025-12-14); 46 have composites (91 incident-sensor pairs); 7 lack imagery (excluded from the parent download for quality flags).
- Main windows: season-matched pre-fire (same 90 days one year earlier) vs 90-day post-fire; 1 pairs fell back to the adjacent 90-day pre window because no season-matched composite exists (Sentinel-2 before 2017-03-28 or no clear image).
- Detection rule chosen on 349 selection placebo zones; 1766 held-out zones in three distance bands evaluate it.
- Spectral-change classes use Parks et al. (2018) RBR breaks 116/283; FIREMON dNBR 100 corresponds to RBR 78 at the median pre-fire NBR (0.28). Classes are provisional and not ecological severity.
- 18 incident-sensor pairs have a later DoFPS incident within 5.5 km inside their post-fire window (possible contamination; listed in process data).
- Statistical units: incident-sensor pairs for detection, placebo zones for background detection, burned patches with fire identity as random effect for fuel and terrain models; pixel distributions are descriptive only.
- Session time zone is set to Asia/Thimphu (UTC+6).

## Dataset: Incident x sensor metrics (main configuration)

- Rows: 91
- Columns: 13
- Memory: 0.02 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| sensor | character | 0 | 0 | 2 |
| window_config | character | 0 | 0 | 2 |
| resolution_m | numeric | 0 | 0 | 2 |
| pre_images | integer | 0 | 0 | 17 |
| post_images | integer | 0 | 0 | 20 |
| ring_offset_dnbr | numeric | 0 | 0 | 91 |
| ring_iqr_dnbr | numeric | 0 | 0 | 91 |
| inner_usable_share | numeric | 0 | 0 | 71 |
| inner_shadow_share | numeric | 0 | 0 | 11 |
| thermal_evidence | logical | 0 | 0 | 2 |
| detected | logical | 0 | 0 | 2 |
| mapped_area_ha | numeric | 0 | 0 | 37 |
| reported_area_ha | numeric | 0 | 0 | 43 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| resolution_m | 91 | 25.055 | 5.027 | 20.000 | 20.000 | 30.000 | 30.000 | 30.000 | -0.022 |
| pre_images | 91 | 14.956 | 4.582 | 2.000 | 11.000 | 18.000 | 18.000 | 29.000 | -0.378 |
| post_images | 91 | 15.330 | 5.112 | 5.000 | 11.000 | 18.000 | 18.000 | 26.000 | -0.445 |
| ring_offset_dnbr | 91 | -0.001 | 0.038 | -0.138 | -0.018 | 0.002 | 0.021 | 0.066 | -1.209 |
| ring_iqr_dnbr | 91 | 0.074 | 0.028 | 0.038 | 0.054 | 0.068 | 0.083 | 0.188 | 1.615 |
| inner_usable_share | 91 | 0.951 | 0.070 | 0.674 | 0.925 | 0.979 | 0.998 | 1.000 | -1.973 |
| inner_shadow_share | 91 | 0.001 | 0.005 | 0.000 | 0.000 | 0.000 | 0.000 | 0.036 | 4.783 |
| mapped_area_ha | 91 | 24.528 | 60.299 | 0.000 | 0.000 | 0.000 | 12.555 | 307.530 | 3.136 |
| reported_area_ha | 91 | 33.594 | 82.759 | 0.020 | 0.280 | 0.970 | 11.010 | 323.200 | 2.582 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| resolution_m | n/a | NA | insufficient |
| pre_images | Shapiro-Wilk | 0 | not normal |
| post_images | Shapiro-Wilk | 0 | not normal |
| ring_offset_dnbr | Shapiro-Wilk | 0 | not normal |
| ring_iqr_dnbr | Shapiro-Wilk | 0 | not normal |
| inner_usable_share | Shapiro-Wilk | 0 | not normal |
| inner_shadow_share | Shapiro-Wilk | 0 | not normal |
| mapped_area_ha | Shapiro-Wilk | 0 | not normal |
| reported_area_ha | Shapiro-Wilk | 0 | not normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| resolution_m | 0 | 0.00 |
| pre_images | 1 | 1.10 |
| post_images | 0 | 0.00 |
| ring_offset_dnbr | 4 | 4.40 |
| ring_iqr_dnbr | 5 | 5.49 |
| inner_usable_share | 4 | 4.40 |
| inner_shadow_share | 10 | 10.99 |
| mapped_area_ha | 18 | 19.78 |
| reported_area_ha | 14 | 15.38 |

### Categorical columns

#### `sensor`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| landsat | 46 |
| sentinel | 45 |

#### `window_config`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| season-matched | 90 |
| fallback: adjacent 90 d | 1 |

#### `thermal_evidence`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| FALSE | 65 |
| TRUE | 26 |

#### `detected`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| FALSE | 53 |
| TRUE | 38 |

### Multicollinearity

Spearman correlation matrix:

| column | resolution_m | pre_images | post_images | ring_offset_dnbr | ring_iqr_dnbr | inner_usable_share | inner_shadow_share | mapped_area_ha | reported_area_ha |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| resolution_m | 1.00 | -0.61 | -0.67 | -0.07 | 0.07 | 0.20 | -0.07 | -0.04 | 0.00 |
| pre_images | -0.61 | 1.00 | 0.68 | 0.07 | -0.05 | -0.15 | 0.11 | 0.02 | 0.01 |
| post_images | -0.67 | 0.68 | 1.00 | -0.10 | -0.19 | 0.01 | 0.19 | 0.02 | 0.05 |
| ring_offset_dnbr | -0.07 | 0.07 | -0.10 | 1.00 | -0.13 | -0.07 | -0.08 | 0.20 | 0.18 |
| ring_iqr_dnbr | 0.07 | -0.05 | -0.19 | -0.13 | 1.00 | 0.04 | -0.08 | -0.02 | 0.07 |
| inner_usable_share | 0.20 | -0.15 | 0.01 | -0.07 | 0.04 | 1.00 | -0.07 | 0.21 | 0.19 |
| inner_shadow_share | -0.07 | 0.11 | 0.19 | -0.08 | -0.08 | -0.07 | 1.00 | 0.01 | -0.08 |
| mapped_area_ha | -0.04 | 0.02 | 0.02 | 0.20 | -0.02 | 0.21 | 0.01 | 1.00 | 0.72 |
| reported_area_ha | 0.00 | 0.01 | 0.05 | 0.18 | 0.07 | 0.19 | -0.08 | 0.72 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| resolution_m | 2.34 |  |
| pre_images | 2.14 |  |
| post_images | 3.27 |  |
| ring_offset_dnbr | 1.42 |  |
| ring_iqr_dnbr | 1.39 |  |
| inner_usable_share | 1.14 |  |
| inner_shadow_share | 1.14 |  |
| mapped_area_ha | 3.71 |  |
| reported_area_ha | 4.19 |  |

## Dataset: Burned patches (selected sensor per incident)

- Rows: 23
- Columns: 6
- Memory: 0.00 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| area_ha | numeric | 0 | 0 | 22 |
| mean_rbr | numeric | 0 | 0 | 23 |
| dominant_class | character | 0 | 0 | 2 |
| mean_slope_deg | numeric | 0 | 0 | 23 |
| northness | numeric | 0 | 0 | 23 |
| dominant_forest_type | character | 0 | 0 | 4 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| area_ha | 23 | 51.120 | 79.892 | 1.480 | 5.700 | 13.140 | 62.620 | 307.530 | 1.851 |
| mean_rbr | 23 | 223.936 | 67.328 | 138.923 | 181.985 | 200.360 | 265.544 | 408.124 | 0.948 |
| mean_slope_deg | 23 | 24.379 | 6.772 | 6.192 | 22.836 | 26.104 | 27.893 | 34.589 | -0.958 |
| northness | 23 | -0.283 | 0.475 | -0.951 | -0.737 | -0.327 | 0.140 | 0.700 | 0.234 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| area_ha | Shapiro-Wilk | 0.0000 | not normal |
| mean_rbr | Shapiro-Wilk | 0.0361 | not normal |
| mean_slope_deg | Shapiro-Wilk | 0.0470 | not normal |
| northness | Shapiro-Wilk | 0.1149 | normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| area_ha | 3 | 13.04 |
| mean_rbr | 1 | 4.35 |
| mean_slope_deg | 3 | 13.04 |
| northness | 0 | 0.00 |

### Categorical columns

#### `dominant_class`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| Moderate | 18 |
| High | 5 |

#### `dominant_forest_type`
- Unique categories: 4
- Whitespace issues: no

| value | count |
| --- | --- |
| Blue Pine Forest | 12 |
| Non Forest | 9 |
| Fir Forest | 1 |
| Spruce Forest | 1 |

### Multicollinearity

Spearman correlation matrix:

| column | area_ha | mean_rbr | mean_slope_deg | northness |
| --- | --- | --- | --- | --- |
| area_ha | 1.00 | 0.62 | 0.28 | -0.04 |
| mean_rbr | 0.62 | 1.00 | 0.56 | -0.22 |
| mean_slope_deg | 0.28 | 0.56 | 1.00 | -0.51 |
| northness | -0.04 | -0.22 | -0.51 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| area_ha | 1.47 |  |
| mean_rbr | 2.05 |  |
| mean_slope_deg | 2.00 |  |
| northness | 1.36 |  |

## Dataset: Window-configuration sensitivity summary

- Rows: 5
- Columns: 7
- Memory: 0.00 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| config | character | 0 | 0 | 5 |
| pairs_available | integer | 0 | 0 | 4 |
| detection | numeric | 0 | 0 | 5 |
| area_ha_sum | numeric | 0 | 0 | 5 |
| high_share | numeric | 0 | 0 | 5 |
| jaccard_vs_main | numeric | 0 | 0 | 5 |
| class_agreement_vs_main | numeric | 0 | 0 | 5 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pairs_available | 5 | 89.600 | 1.140 | 88.000 | 89.000 | 90.000 | 90.000 | 91.000 | -0.194 |
| detection | 5 | 0.390 | 0.064 | 0.295 | 0.360 | 0.411 | 0.422 | 0.462 | -0.351 |
| area_ha_sum | 5 | 2,026.834 | 229.673 | 1,730.290 | 1,934.810 | 1,975.100 | 2,160.430 | 2,333.540 | 0.070 |
| high_share | 5 | 0.222 | 0.036 | 0.164 | 0.213 | 0.232 | 0.240 | 0.260 | -0.541 |
| jaccard_vs_main | 5 | 0.725 | 0.198 | 0.441 | 0.718 | 0.732 | 0.734 | 1.000 | -0.054 |
| class_agreement_vs_main | 5 | 0.831 | 0.154 | 0.587 | 0.812 | 0.842 | 0.912 | 1.000 | -0.498 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| pairs_available | Shapiro-Wilk | 0.8140 | normal |
| detection | Shapiro-Wilk | 0.7843 | normal |
| area_ha_sum | Shapiro-Wilk | 0.9494 | normal |
| high_share | Shapiro-Wilk | 0.6006 | normal |
| jaccard_vs_main | Shapiro-Wilk | 0.4146 | normal |
| class_agreement_vs_main | Shapiro-Wilk | 0.6420 | normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| pairs_available | 0 | 0 |
| detection | 0 | 0 |
| area_ha_sum | 0 | 0 |
| high_share | 1 | 20 |
| jaccard_vs_main | 2 | 40 |
| class_agreement_vs_main | 1 | 20 |

### Categorical columns

#### `config`
- Unique categories: 5
- Whitespace issues: no

| value | count |
| --- | --- |
| extended (+1 yr, same season) | 1 |
| season-matched, 30 d | 1 |
| season-matched, 60 d | 1 |
| season-matched, 90 d (main) | 1 |
| v1.0 (adjacent 90 d) | 1 |

### Multicollinearity

Spearman correlation matrix:

| column | pairs_available | detection | area_ha_sum | high_share | jaccard_vs_main | class_agreement_vs_main |
| --- | --- | --- | --- | --- | --- | --- |
| pairs_available | 1.00 | 0.97 | 0.36 | 0.05 | 0.67 | 0.82 |
| detection | 0.97 | 1.00 | 0.40 | 0.00 | 0.60 | 0.70 |
| area_ha_sum | 0.36 | 0.40 | 1.00 | -0.90 | -0.20 | 0.00 |
| high_share | 0.05 | 0.00 | -0.90 | 1.00 | 0.40 | 0.30 |
| jaccard_vs_main | 0.67 | 0.60 | -0.20 | 0.40 | 1.00 | 0.90 |
| class_agreement_vs_main | 0.82 | 0.70 | 0.00 | 0.30 | 0.90 | 1.00 |

