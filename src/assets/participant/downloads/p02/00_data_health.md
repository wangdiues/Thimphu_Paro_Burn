# Data health report: Post-fire spectral trajectories of mapped burned patches, Paro and Thimphu

Generated 2026-12-01 17:27. Produced before any figure was drawn.

## Analyst notes

- 21 mapped incidents with a pre-fire annual composite; follow-up ranges from 0 to 7 post-fire years (incidents per year in process data).
- Annual Landsat composites are full-year medians that mix seasons; the trajectories describe spectral change only and say nothing directly about canopy mortality, regeneration or structure.
- Repeated observations per incident are handled with an incident random intercept; tests against the pre-fire year are Holm-adjusted.
- The v1.0 'recovery percentage' is not reported: it is unstable when the year-0 change is near zero and values above 100% do not mean restoration beyond the pre-fire state.

## Dataset: Incident-year spectral trajectories

- Rows: 103
- Columns: 6
- Memory: 0.01 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| t | integer | 0 | 0 | 9 |
| patch_nbr | numeric | 0 | 0 | 103 |
| ring_nbr | numeric | 0 | 0 | 103 |
| rel | numeric | 0 | 0 | 83 |
| ring_rel | numeric | 0 | 0 | 83 |
| class | character | 0 | 0 | 2 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| t | 103 | 0.340 | 1.983 | -2.000 | -1.000 | 0.000 | 2.000 | 6.000 | 0.695 |
| patch_nbr | 103 | 0.248 | 0.155 | -0.090 | 0.151 | 0.252 | 0.363 | 0.587 | -0.059 |
| ring_nbr | 103 | 0.505 | 0.085 | 0.065 | 0.472 | 0.522 | 0.553 | 0.617 | -2.672 |
| rel | 103 | -0.069 | 0.102 | -0.370 | -0.130 | -0.025 | 0.000 | 0.146 | -0.799 |
| ring_rel | 103 | -0.002 | 0.025 | -0.102 | -0.017 | 0.000 | 0.017 | 0.059 | -0.673 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| t | Shapiro-Wilk | 0.0000 | not normal |
| patch_nbr | Shapiro-Wilk | 0.3751 | normal |
| ring_nbr | Shapiro-Wilk | 0.0000 | not normal |
| rel | Shapiro-Wilk | 0.0000 | not normal |
| ring_rel | Shapiro-Wilk | 0.0042 | not normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| t | 0 | 0.00 |
| patch_nbr | 0 | 0.00 |
| ring_nbr | 3 | 2.91 |
| rel | 2 | 1.94 |
| ring_rel | 1 | 0.97 |

### Categorical columns

#### `class`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| Moderate | 78 |
| High | 25 |

### Multicollinearity

Spearman correlation matrix:

| column | t | patch_nbr | ring_nbr | rel | ring_rel |
| --- | --- | --- | --- | --- | --- |
| t | 1.00 | -0.45 | -0.11 | -0.59 | -0.13 |
| patch_nbr | -0.45 | 1.00 | 0.29 | 0.42 | 0.18 |
| ring_nbr | -0.11 | 0.29 | 1.00 | 0.02 | 0.47 |
| rel | -0.59 | 0.42 | 0.02 | 1.00 | -0.04 |
| ring_rel | -0.13 | 0.18 | 0.47 | -0.04 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| t | 1.35 |  |
| patch_nbr | 1.32 |  |
| ring_nbr | 1.43 |  |
| rel | 1.37 |  |
| ring_rel | 1.46 |  |

## Dataset: Incident summaries

- Rows: 21
- Columns: 6
- Memory: 0.00 MB

### Per-column inventory

| column | type | missing | missing_pct | n_unique |
| --- | --- | --- | --- | --- |
| dominant_class | character | 0 | 0.00 | 2 |
| area_ha | numeric | 0 | 0.00 | 20 |
| post_years_observed | integer | 0 | 0.00 | 8 |
| change_year0 | numeric | 1 | 4.76 | 21 |
| change_latest | numeric | 1 | 4.76 | 21 |
| initial_change_type | character | 0 | 0.00 | 3 |

### Duplicate rows

- Fully duplicated rows: 0

### Numeric columns

| column | n | mean | sd | min | q25 | median | q75 | max | skew |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| area_ha | 21 | 55.988 | 82.469 | 1.48 | 7.440 | 13.480 | 92.200 | 307.530 | 1.694 |
| post_years_observed | 21 | 2.905 | 1.998 | 0.00 | 1.000 | 2.000 | 5.000 | 7.000 | 0.411 |
| change_year0 | 20 | -0.146 | 0.084 | -0.37 | -0.194 | -0.135 | -0.096 | 0.008 | -0.655 |
| change_latest | 20 | -0.116 | 0.126 | -0.37 | -0.181 | -0.126 | -0.021 | 0.146 | -0.214 |

#### Normality

| column | test | p_value | verdict |
| --- | --- | --- | --- |
| area_ha | Shapiro-Wilk | 0.0000 | not normal |
| post_years_observed | Shapiro-Wilk | 0.0635 | normal |
| change_year0 | Shapiro-Wilk | 0.4227 | normal |
| change_latest | Shapiro-Wilk | 0.6313 | normal |

#### Outliers (IQR rule)

| column | n_outliers | pct |
| --- | --- | --- |
| area_ha | 1 | 4.76 |
| post_years_observed | 0 | 0.00 |
| change_year0 | 1 | 5.00 |
| change_latest | 0 | 0.00 |

### Categorical columns

#### `dominant_class`
- Unique categories: 2
- Whitespace issues: no

| value | count |
| --- | --- |
| Moderate | 16 |
| High | 5 |

#### `initial_change_type`
- Unique categories: 3
- Whitespace issues: no

| value | count |
| --- | --- |
| decline | 19 |
| flat (|change| <= 0.02) | 1 |
| no year-0 value | 1 |

### Multicollinearity

Spearman correlation matrix:

| column | area_ha | post_years_observed | change_year0 | change_latest |
| --- | --- | --- | --- | --- |
| area_ha | 1.00 | -0.21 | -0.55 | -0.32 |
| post_years_observed | -0.21 | 1.00 | 0.17 | 0.37 |
| change_year0 | -0.55 | 0.17 | 1.00 | 0.63 |
| change_latest | -0.32 | 0.37 | 0.63 | 1.00 |

Variance inflation factor (VIF > 5 moderate, > 10 severe):

| column | VIF | flag |
| --- | --- | --- |
| area_ha | 1.45 |  |
| post_years_observed | 1.21 |  |
| change_year0 | 3.59 |  |
| change_latest | 3.23 |  |

