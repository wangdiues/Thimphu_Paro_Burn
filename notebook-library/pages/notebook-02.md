# Machine learning classification

## Background

### Why use more than one number?

dNBR gives one number for each pixel and uses one limit for all. A [Random Forest](method-random-forest.html) looks at many numbers together: all bands, and indices made from them.

It needs examples with a known answer. Its result can be no better than those answers.

## Description

Let a computer learn from examples what burned land looks like, and then test it fairly.

You will learn to:

- choose training samples, and leave out the uncertain edge
- explain what a Random Forest does with several bands
- read a map of burn probability
- tell a fair test from an unfair one

The notebook contains the following steps:

1. [Choose training samples](#choose-training-samples)
2. [Calculate predictors](#calculate-predictors)
3. [Train the Random Forest](#train-the-random-forest)
4. [Test the model](#test-the-model)
5. [Map the burn probability](#map-the-burn-probability)
6. [Export the results](#export-the-results)
7. [Compare models fairly](#compare-models-fairly)

---

## Getting started

Choose your software below. In Python and R, run the cells from top to bottom. In QGIS, follow the numbered instructions.

- Finish [Notebook 01](notebook-01.html) for the same fire.
- XGBoost is optional in the last step.

> **The labels come from the provisional outline**, which was made from dNBR. The scores on this page show how well the model repeats that outline. They are **not** accuracy.

### Load packages and data

@steps
@cell 02 py=c01,c02,c03 r=setup,inputs
@qgis
**QGIS has no Random Forest of its own.** Plugins can add one, but they need extra software, and we have not tested them for this course. In this lesson the model is trained in Python or R. You use QGIS to look at the samples and to work with the finished probability map. Both files come with the toolkit.

1. Add `fires/MEWANG_2023/outputs/py/MEWANG_2023_RF_probability.tif` and name it `probability`.
2. Add `fires/MEWANG_2023/outputs/gis/MEWANG_2023_ml_samples.gpkg` and name it `samples`.
3. Add `qgis/results/outline.gpkg` as `outline`, and the image after the fire as `post`.
@end

## Choose training samples

| Class | Where the pixels come from | Number |
|---|---|---|
| Burned | at least 2 pixels inside the outline, with dNBR of 0.10 or more | {{lessons.samples.1}} |
| Unburned | more than 20 pixels outside the outline, with dNBR below 0.10 | {{lessons.samples.0}} |

The edge is left out, because nobody can say what a mixed pixel is.

@steps
@cell 02 py=c04 r=sample,sample-draw
@qgis
1. Double-click `samples` and open **Symbology**. Choose **Categorized** and the field `burned`. Click **Classify**.
2. Give 1 a red and 0 a white colour.
3. Right-click the layer and choose **Show Feature Count**: {{lessons.samples.1}} burned and {{lessons.samples.0}} unburned.

@figure q02_samples

Do the red points cover all parts of the burn? Do any lie in small patches that may not be fire?

*These are the samples of the [fair comparison](#compare-models-fairly). The steps before it use another set of the same size.*
@end

## Calculate predictors

A **predictor** is a number the model may look at. Here they are the six bands after the fire, and indices made from them.

@steps
@cell 02 py=c05 r=features
@qgis
Choose **View → Identify Features** and click on `post`, first inside the burn and then in the forest. Compare the values of the six bands. The model receives these numbers.
@end

Predictors from *before* the fire are possible too. Together with those from after it they hold dNBR, and the labels were made from dNBR. The model would then only copy the rule. The notebook calls this **circular**.

## Train the Random Forest

A decision tree asks simple questions, such as *is NIR below 0.12?* A forest grows many trees, each from a different random part of the samples. Their combined answer is the **probability** of *burned*.

Settings such as the depth of the trees are tried out on parts of the training data. This is called *cross-validation*.

@steps
@cell 02 py=c06 r=search
@qgis
This step runs in Python or R. Open one of these tabs to see the settings that were tried.
@end

## Test the model

The model is tested with samples it has not seen. Four things can happen:

| | Map says burned | Map says unburned |
|---|---|---|
| **Reference says burned** | correct | missed (omission error) |
| **Reference says unburned** | false alarm (commission error) | correct |

@steps
@cell 02 py=c07 r=metrics
@qgis
Look for both errors on the map of the [next step](#map-the-burn-probability). There are false alarms along the river and on dry slopes. Some of the small patches are missed.
@end

These scores look excellent and are **too high**. Neighbouring pixels are almost the same, and a random test pixel often lies next to a training pixel. The [last step](#compare-models-fairly) tests more fairly.

@quiz nb02_test

## Map the burn probability

The model gives every clear pixel a probability from 0 to 1. A limit turns it into *burned* or *unburned*.

@steps
@cell 02 py=c08,c09 r=map,comparison
@qgis
1. Open the **Raster Calculator** and mark every pixel above 50 %:

```qgis
{{lessons.expressions.rf_50}}
```

2. Save it as `rf_50.tif`, and run **Raster layer unique values report** to get its area.
3. Repeat with 0.3 and 0.7. Then clip each result with `outline` and compare:

| Limit | Whole box (ha) | Inside the outline (ha) |
|---|---|---|
| 30 % | {{lessons.rf.30.box:1}} | {{lessons.rf.30.outline:1}} |
| 50 % | {{lessons.rf.50.box:1}} | {{lessons.rf.50.outline:1}} |
| 70 % | {{lessons.rf.70.box:1}} | {{lessons.rf.70.outline:1}} |

@figure q02_probability
@end

At 50 % the Python model marks {{lessons.rf.50.box:0}} ha in the whole box. Some of it is far from the fire, such as the river bed. Only patches close to the fire are kept, which leaves 154 ha.

## Export the results

@steps
@cell 02 py=c10 r=save
@qgis
Right-click a layer and choose **Export → Save As** to keep a copy. Write the limit in the file name, for example `burned_rf_50.tif`.
@end

## Compare models fairly

Here the land is divided into blocks of 500 m. Whole blocks are kept for the test, so the model is asked about ground it has never seen.

@steps
@cell 02 py=c11,c12 r=v2-train,v2-evaluation,v2-map
@qgis
1. Open **Symbology** of `samples` again and choose the field `part`. You see which points trained the model and which tested it.
2. Compare the three finished maps in `outputs/maps`: `…_ml_burned_logistic.tif`, `…_ml_burned_rf.tif` and `…_ml_burned_xgb.tif`.
@end

Rows marked *circular* use dNBR to predict labels that were made from dNBR. Their perfect scores mean nothing, and the notebook never selects them.

## Read the result

- The burned areas from Python are 162 to 184 ha and those from R are 144 to 162 ha, around an outline of {{mewang.outline_ha}} ha. Python and R draw different random samples, so the numbers differ.
- All models find the main burn. They disagree about the small patches and the edges.
- A more complex model is not clearly better here: the test scores are almost the same.

## Try it yourself

Set `rf_n_burned` to 200 in the fire’s `config.json` and run the notebook again in a copy of the toolkit. How much does the area change? If it changes a lot, the model depends on a few samples.

## Common mistakes

| What you see | Likely cause |
|---|---|
| A score of 1.00 | the predictors contain the answer, or test and training pixels are neighbours |
| The river looks burned | dark wet ground; keep only patches near the fire |
| The area changes with every run | the random seed is not fixed, or there are few samples |

## Additional information

**Licence:** MIT for the code and text. Data keep the terms of their providers, see [Citation and licence](citation.html).

### Limitations

- Training and test pixels come from one fire. The scores do not tell you how the model works elsewhere.
- This is **not** a burned-area model for Bhutan.
- Only points checked on the ground, or in better images, would give a real test.

### References

Breiman, L. (2001), *Machine Learning* 45, 5–32. More in [Random Forest](method-random-forest.html) and [References](references.html).

**Next.** [Notebook 03](notebook-03.html) compares all maps and asks how far they can be trusted.
