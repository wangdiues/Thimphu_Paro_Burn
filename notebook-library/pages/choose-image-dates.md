# Select suitable pre-fire and post-fire dates

**Task.** Choose one image from before the fire and one from after it.

## The rules in the notebook

| Image | Rule |
|---|---|
| Before | the **latest** image before the fire with at least 90 % coverage and at most 10 % masked |
| After | the **earliest** such image after the fire ended |
| During | an image taken while the fire burned, if there is one |

A short gap between the two images leaves less time for growth, harvest and new shadow.

@code 00 py=c05 r=inventory|inv <- >> is.null(inv)) cat

## Choose another date

Change the date if the suggested image has smoke, fresh snow or cloud over the burn. In Python, set `cfg['post_date']` as in the comment above. In R, write `pre_date` or `post_date` in `config.json` and knit with `download: "yes"`.

## Soon after the fire, or a year later?

| | Soon after | About one year later, same season |
|---|---|---|
| Shows | the first effect | what survived and what died later |
| Good for | a quick map of the burned area | severity in forest |
| Watch out for | ash washed away by the first rain | regrowth that hides the burn |

This library uses the first image after the fire.

## Check

- Do both images have the same sensor and level?
- Are they close in season, so that the sun stands at a similar height?
- Is the burn itself free of cloud and shadow on both?
