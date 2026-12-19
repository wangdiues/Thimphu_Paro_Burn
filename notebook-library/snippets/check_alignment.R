library(terra)

raw <- "fires/MEWANG_2023/raw"                      # run from the fire_toolkit folder

read_band <- function(name, band) as.matrix(rast(file.path(raw, name))[[band]], wide = TRUE)   # no data is NA

before <- read_band("MEWANG_2023_pre_20230203_masked.tif", 3)     # band 3 = red
after <- read_band("MEWANG_2023_post_20230213_masked.tif", 3)
rows <- 6:(nrow(before) - 5); cols <- 6:(ncol(before) - 5)

# Correlation of the two images after moving the second one by whole pixels
match_at <- function(down, right)
  cor(c(before[rows, cols]), c(after[rows - down, cols - right]), use = "complete.obs")

steps <- -3:3
score <- outer(steps, steps, Vectorize(match_at))
best <- which(score == max(score), arr.ind = TRUE)[1, ]

peak <- function(s) (s[1] - s[3]) / (2 * (s[1] - 2 * s[2] + s[3]))   # top of a parabola through three scores

down <- steps[best[1]] + peak(score[best[1] + -1:1, best[2]])
right <- steps[best[2]] + peak(score[best[1], best[2] + -1:1])
cat(sprintf("best match: move the second image %+.1f pixels down and %+.1f pixels right\n", down, right))
cat(sprintf("correlation there: %.2f\n", max(score)))
