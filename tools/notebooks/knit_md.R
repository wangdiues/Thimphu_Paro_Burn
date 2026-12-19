# Knit one R Markdown notebook to Markdown with a marker around every chunk, for tools/notebooks/extract.py.
#   Rscript knit_md.R <notebook.Rmd> <output folder> [FIRE_ID]
a <- commandArgs(TRUE)
src <- normalizePath(a[1], "/"); dir.create(a[2], recursive = TRUE, showWarnings = FALSE); out <- normalizePath(a[2], "/")
if (length(a) > 2) { Sys.setenv(FIRETK_FIRE = a[3]) }
params <- rmarkdown::yaml_front_matter(src)$params
if (length(a) > 2 && !is.null(params)) params$fire_id <- a[3]
library(knitr)
render_markdown()
opts_knit$set(root.dir = dirname(src), base.dir = out, rmarkdown.pandoc.to = "html", unnamed.chunk.label = "chunk")
opts_chunk$set(fig.path = "figure/", dev = "png", comment = NA, error = FALSE, results = "hold", fig.show = "hold")
options(knitr.table.format = "pipe", width = 100, digits = 4)
opts_hooks$set(echo = function(options) { options$echo <- TRUE; options })      # notebook 06 hides its code in the report; the website shows it
old <- knit_hooks$get("chunk")
knit_hooks$set(chunk = function(x, options) paste0("\n\n<!--CHUNK ", options$label, "-->\n\n", old(x, options), "\n\n<!--END-->\n\n"))
e <- new.env(); assign("params", params, e)
knit(src, file.path(out, sub("[.]Rmd$", ".md", basename(src))), envir = e, quiet = TRUE, encoding = "UTF-8")
cat("knitted", basename(src), "\n")
