# Introduction to R Markdown

**Objective.** Open an R Markdown notebook in RStudio, run its chunks, and turn it into a web page.

## What an R Markdown file is

An R Markdown file holds text and R code in one document. The file name ends in `.Rmd`. The code sits in **chunks**. A chunk starts with three backticks and `{r}`, and ends with three backticks. RStudio shows it with a grey background.

## The RStudio window

| Panel | What it is for |
|---|---|
| Source | the file you are editing |
| Console | where R runs the code and prints results |
| Environment | the objects R remembers |
| Files, Plots, Help | your folders, pictures and help pages |

## Open the exercise

1. Install R, RStudio and the packages, as described in [Download and installation](installation.html#install-r).
2. In RStudio choose *File*, then *Open File*, and open `fire_toolkit/notebooks/notebook_basics.Rmd`.

## Run a chunk

Click the green arrow at the top right of the chunk, or press **Ctrl + Shift + Enter**. Try it with this code:

```r
cat("Hello, Mewang\n")
hectares <- 250 * 0.01
cat(hectares, "ha\n")
```

**Expected output.**

```text
Hello, Mewang
2.5 ha
```

In R, `<-` gives a name to a value. Text after a `#` is a comment, which R ignores.

## Knit the whole document

Click **Knit**. R runs every chunk from top to bottom in a fresh session and writes one web page with the text, code, results and pictures. A document that knits without an error can be repeated by someone else.

## Common problems

| What you see | What to do |
|---|---|
| `there is no package called ...` | Run `install_R_packages.R` once. |
| `object ... not found` | An earlier chunk was not run. Choose *Run*, then *Run All*. |
| `cannot open file` | Open the notebook from the toolkit’s `notebooks` folder. |
