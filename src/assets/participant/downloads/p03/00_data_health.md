# Data health report: Field design: CBI calibration plots and independent accuracy sample, Paro and Thimphu

Generated 2026-12-06 19:28.

## Analyst notes

- (A) 100 calibration plots: 80 primary + 20 reserve on 7 fires; candidates per stratum: High spectral change 5470, Low spectral change 714, Moderate spectral change 4820, No detected change 76300.
- (B) 200 accuracy points drawn from a population of 21 mapped incidents; 20 incidents represented in the sample; accessible population per stratum (pixels): No detected change 98771, Low spectral change 2726, Moderate spectral change 10376, High spectral change 8023.
- Field season assumed to start 2027-01-15; months from fire to field visit range 13.0-24.3 (A) and 13.0-94.7 (B).
- Calibration plots are chosen in near-pure neighbourhoods and are NOT used for accuracy; accuracy uses only the probability sample, weighted by inclusion probability (Olofsson et al. 2014).

## Dataset: (A) calibration plots

- Rows: 100
- Columns: 7
- Memory: 0.02 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| stratum | factor | 0 | 0 | 4 |
| role | character | 0 | 0 | 2 |
| tier | character | 0 | 0 | 1 |
| months_fire_to_field | numeric | 0 | 0 | 7 |
| slope_deg | numeric | 0 | 0 | 100 |
| walk_time_h | numeric | 0 | 0 | 98 |
| neighbourhood_purity | numeric | 0 | 0 | 5 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| months_fire_to_field | 100 | 21.656 | 2.877 | 13.000 | 21.500 | 22.800 | 22.800 | 24.300 | -2.336 |
| slope_deg | 100 | 25.916 | 7.816 | 6.079 | 19.659 | 26.874 | 32.168 | 39.034 | -0.380 |
| walk_time_h | 100 | 0.403 | 0.375 | 0.000 | 0.138 | 0.332 | 0.534 | 1.959 | 1.836 |
| neighbourhood_purity | 100 | 0.844 | 0.152 | 0.556 | 0.778 | 0.889 | 1.000 | 1.000 | -0.662 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| months_fire_to_field | Shapiro-Wilk | 0.0000 | not normal |
| slope_deg | Shapiro-Wilk | 0.0267 | not normal |
| walk_time_h | Shapiro-Wilk | 0.0000 | not normal |
| neighbourhood_purity | Shapiro-Wilk | 0.0000 | not normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| months_fire_to_field | 9 | 9 |
| slope_deg | 0 | 0 |
| walk_time_h | 4 | 4 |
| neighbourhood_purity | 0 | 0 |

### Categorical columns

#### `stratum`
- Unique categories: 4
- Whitespace issues: no

| value | count |
| --- | --- |
| High spectral change | 25 |
| Low spectral change | 25 |
| Moderate spectral change | 25 |
| No detected change | 25 |

#### `role`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| primary | 80 |
| reserve | 20 |

#### `tier`
- Unique categories: 1
- Whitespace issues: no

| value | count |
| --- | --- |
| 1 priority | 100 |

### Multicollinearity

Spearman correlation matrix:

| column | months_fire_to_field | slope_deg | walk_time_h | neighbourhood_purity |
| --- | --- | --- | --- | --- |
| months_fire_to_field | 1.00 | 0.11 | 0.30 | 0.13 |
| slope_deg | 0.11 | 1.00 | 0.37 | 0.04 |
| walk_time_h | 0.30 | 0.37 | 1.00 | -0.05 |
| neighbourhood_purity | 0.13 | 0.04 | -0.05 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| months_fire_to_field | 1.19 |  |
| slope_deg | 1.15 |  |
| walk_time_h | 1.34 |  |
| neighbourhood_purity | 1.00 |  |

## Dataset: (B) accuracy sample

- Rows: 200
- Columns: 4
- Memory: 0.03 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| stratum | factor | 0 | 0 | 4 |
| months_fire_to_field | numeric | 0 | 0 | 20 |
| walk_time_h | numeric | 0 | 0 | 197 |
| inclusion_probability | numeric | 0 | 0 | 4 |

### Duplicate rows

- Fully duplicated rows: 1

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| months_fire_to_field | 200 | 45.636 | 23.875 | 13.000 | 22.800 | 47.100 | 60.800 | 94.700 | 0.645 |
| walk_time_h | 200 | 0.393 | 0.335 | 0.000 | 0.109 | 0.334 | 0.600 | 1.952 | 1.143 |
| inclusion_probability | 200 | 0.007 | 0.007 | 0.001 | 0.004 | 0.006 | 0.009 | 0.018 | 0.791 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| months_fire_to_field | Shapiro-Wilk | 0 | not normal |
| walk_time_h | Shapiro-Wilk | 0 | not normal |
| inclusion_probability | Shapiro-Wilk | 0 | not normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| months_fire_to_field | 0 | 0.0 |
| walk_time_h | 3 | 1.5 |
| inclusion_probability | 50 | 25.0 |

### Categorical columns

#### `stratum`
- Unique categories: 4
- Whitespace issues: no

| value | count |
| --- | --- |
| High spectral change | 50 |
| Low spectral change | 50 |
| Moderate spectral change | 50 |
| No detected change | 50 |

### Multicollinearity

Spearman correlation matrix:

| column | months_fire_to_field | walk_time_h | inclusion_probability |
| --- | --- | --- | --- |
| months_fire_to_field | 1.00 | -0.13 | -0.15 |
| walk_time_h | -0.13 | 1.00 | 0.01 |
| inclusion_probability | -0.15 | 0.01 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| months_fire_to_field | 1.09 |  |
| walk_time_h | 1.04 |  |
| inclusion_probability | 1.08 |  |

