# Random Forest classification

A Random Forest is a large set of decision trees that vote.

## How it works

1. You give it examples: pixels known to be burned or unburned, with their band values and indices.
2. Each tree learns from a random part of the examples and looks at a random part of the predictors at each step.
3. For a new pixel every tree gives its answer. The share that says *burned* is the burn probability.

Because the trees differ, their errors partly cancel out.

## What it needs

- **Labels.** The notebooks take them from inside and outside the outline. Wrong labels give a wrong model.
- **Predictors.** Six bands and five indices from the image after the fire. Terrain and change indices can be added.
- **A fair test.**

## A fair test

Neighbouring pixels look alike. If one is used for training and its neighbour for testing, the test is too easy. Notebook 02 first shows this common mistake and then repeats the test with whole blocks of 500 m held back.

## Circular scores

If the labels were made from dNBR, a model that sees dNBR only has to find the same threshold again. Its score is almost perfect and tells you nothing. The notebook marks such models as *circular* and never selects them.

## What the result means

With a satellite-derived outline the score shows agreement with that outline. A model trained on one fire describes that fire.

**Source.** Breiman (2001), in [References](references.html).
