# Classify burned areas using Random Forest

**Task.** Train a classifier on one fire and map the probability that each pixel burned.

## 1. Draw training pixels

Burned pixels come from well inside the outline and unburned pixels from well outside it. The uncertain edge is left out.

@code 02 py=c04|changed = >> outside = r=sample|changed <- >> outside <-

@figure nb_02_py_01

## 2. Train and tune

The notebook tries 108 combinations of settings and keeps the one with the best score in five-fold cross-validation.

@code 02 py=c06|X_train >> search.fit r=search|grid_rf <- >> oob.error

## 3. Map the probability

@code 02 py=c08|valid = >> burned = r=map|valid <- >> burned <-

@figure nb_02_py_03

## Check

- The scores of this test are **too high**, because neighbouring pixels are in both the training and the test set. The last step of [notebook 02](notebook-02.html#compare-models-fairly) repeats the test with whole blocks of ground held back.
- With a provisional outline the model learns to repeat dNBR. That is agreement, not accuracy.
- Do not use dNBR as a predictor if the labels were made from dNBR.
- For another fire, train again.
