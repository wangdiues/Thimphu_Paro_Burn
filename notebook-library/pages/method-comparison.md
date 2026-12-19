# Method comparison

Different methods give different areas for the same fire. This page shows by how much, for Mewang, and how to choose.

## One fire, many areas

@methods mewang

The first row scores 1.00 because the provisional outline *is* that map. The other rows show how far each method moves away from it.

**Compared with the reported area**

@areas mewang

## Why they differ

| Choice | Effect |
|---|---|
| Index | RBR and RdNBR lower the change where the forest was thick |
| Limit | a higher limit finds the centre and misses the edge |
| Background | subtracting it removes weak change, burned or not |
| Patch rules | a small minimum size keeps more doubtful patches |
| Training data | a model repeats the outline it learned from |

## How to choose

1. Decide **before** you look at the areas. Do not pick the method that comes closest to the reported number.
2. Use the same method for all fires that you want to compare.
3. Report the method, the limit and the range of the others.
4. Trust no ranking until field points exist.

In the notebooks dNBR of at least 0.10 is the standard, because it is simple and can be repeated in all three programs. It has not been shown to be the best rule for Bhutan.

## More

- [Compare mapping methods](compare-mapping-methods.html), with the code and a second fire
- [Benchmark references](benchmark-references.html#mapping-rules-compared), with the rules of other organisations
- [Notebook 03](notebook-03.html), for the overlap between maps
