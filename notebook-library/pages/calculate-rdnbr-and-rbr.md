# Calculate RdNBR and RBR

**Task.** Measure change relative to the vegetation that was there before.

dNBR can only be large where there was much green vegetation to lose. In sparse forest even a severe fire gives a small dNBR. Two indices correct for this:

- `RdNBR = dNBR / square root of |NBR before|`
- `RBR = dNBR / (NBR before + 1.001)`

Notebook 01 calculates them together with dNBR. This part draws the three side by side.

@code 01 py=c11|rdnbr, rbr >> save(fig r=relative|rdnbr <- >> }

@figure nb_01_py_08

## Which one to use

| Index | Good | Watch out for |
|---|---|---|
| dNBR | simple; the severity limits here are for dNBR | low values in sparse forest |
| RdNBR | compares sparse and dense forest | unstable where NBR before is near zero; those pixels are dropped |
| RBR | relative and stable everywhere | has its own limits; do not use those of dNBR |

The white gaps in the RdNBR map are the dropped pixels. In Bhutan’s dry season many fields and grass slopes are among them.

## Check

Never apply the dNBR limits 0.10, 0.27, 0.44 and 0.66 to RdNBR or RBR. Each index has its own scale.
