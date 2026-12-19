# Apply burn severity thresholds

**Task.** Turn dNBR into severity classes and draw the map.

| dNBR | Class |
|---|---|
| below 0.10 | Unburned |
| 0.10 to below 0.27 | Low |
| 0.27 to below 0.44 | Moderate-low |
| 0.44 to below 0.66 | Moderate-high |
| 0.66 and above | High |

@code 01 py=c10|sev = >> save(fig r=severity|severity <- >> legend(

@figure case_mewang_severity

## Use other limits

The limits are in the fire’s `config.json`. Change them there, so that every notebook uses the same ones:

```json
{"severity_breaks": [0.10, 0.27, 0.44, 0.66]}
```

## Check

> These limits are provisional. They come from North American forests. In Bhutan they show classes of spectral change until field plots confirm what they mean. See [Severity classes](method-severity-classes.html).

- Keep missing pixels apart from the unburned class, on the map and in the legend.
- Write the limits and the two image dates next to every severity map you share.
