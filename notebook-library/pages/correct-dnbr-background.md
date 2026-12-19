# Compare corrected and uncorrected dNBR

**Task.** Find out how much of the change has nothing to do with the fire, and decide whether to remove it.

## The background offset

Between two dates the sun moves, grass dries and leaves open. Unburned land then also has a small dNBR. The **offset** is the median dNBR of clear land far from the fire. Subtracting it is called background correction.

Notebook 01 compares three versions: no correction, the median of all distant pixels, and the median of distant pixels with similar elevation, slope, aspect and greenness.

@code 01 py=c13|import ftk_common >> offset_comparison r=v2-tables|F <- >> offset_comparison

## What it changes

**Gidakom 2019**

@offsets gidakom

**Mewang 2023**

@offsets mewang

The offset is almost the same in both fires. Its effect is not. The Gidakom burn has strong change, and its outline shrinks by about a tenth. Much of the Mewang burn lies just above the limit of 0.10, and the outline loses about a third of its area.

## Apply the correction

The notebooks report the offset and leave dNBR unchanged. To subtract it, set this in `config.json` and run the notebooks again:

```json
{"apply_dnbr_offset": true}
```

## Which version to report

- If the offset is within ±0.05, report the uncorrected area and state the offset.
- If it is larger, choose image dates closer together, or apply the correction and say so.
- If the two areas differ as much as they do for Mewang, report both.

The workshop always subtracts an offset. This is one reason why its areas differ from the ones here.
