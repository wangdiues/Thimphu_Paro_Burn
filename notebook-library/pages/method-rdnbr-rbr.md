# RdNBR and RBR

Both indices divide dNBR by a measure of the vegetation before the fire. A fire that removes all leaves then gets a similar value in dense and in sparse forest.

## Formulas

`RdNBR = dNBR / square root of |NBR before|`

`RBR = dNBR / (NBR before + 1.001)`

In the original publications dNBR is multiplied by 1,000. Here all indices are on the plain scale, so a published RBR or dNBR limit of 270 is 0.27. For RdNBR the original formula also divides NBR by 1,000 under the root. The scales differ by 1,000 in the same way.

## Differences

| | RdNBR | RBR |
|---|---|---|
| When NBR before is near zero | becomes very large; pixels with \|NBR\| below 0.05 are dropped | stays stable |
| Negative NBR before | uses its absolute value | works without a change |
| Size of the values | larger than dNBR | smaller than dNBR over vegetation |

## Use in this library

Notebook 01 calculates both and compares them with dNBR. The severity classes use dNBR only. Neither RdNBR nor RBR has limits for Bhutan.

The [workshop](../setup.html) uses RBR with a background correction as its main index.

**Sources.** Miller and Thode (2007); Parks, Dillon and Miller (2014), in [References](references.html).
