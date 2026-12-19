from pathlib import Path
import numpy as np
import rasterio

raw = Path("fires/MEWANG_2023/raw")                 # run from the fire_toolkit folder

def read_band(name, band):
    with rasterio.open(raw / name) as src:
        x = src.read(band).astype("float64")
    x[x == 0] = np.nan                               # no data
    return x

before = read_band("MEWANG_2023_pre_20230203_masked.tif", 3)     # band 3 = red
after = read_band("MEWANG_2023_post_20230213_masked.tif", 3)

def match(down, right):
    """Correlation of the two images after moving the second one by whole pixels."""
    moved = np.roll(after, (down, right), axis=(0, 1))[5:-5, 5:-5]
    fixed = before[5:-5, 5:-5]
    ok = np.isfinite(moved) & np.isfinite(fixed)
    return np.corrcoef(fixed[ok], moved[ok])[0, 1]

steps = range(-3, 4)
score = np.array([[match(d, r) for r in steps] for d in steps])
i, j = np.unravel_index(score.argmax(), score.shape)

def peak(left, middle, right):                       # top of a parabola through three scores
    return (left - right) / (2 * (left - 2 * middle + right))

down = steps[i] + peak(*score[i - 1:i + 2, j])
right = steps[j] + peak(*score[i, j - 1:j + 2])
print(f"best match: move the second image {down:+.1f} pixels down and {right:+.1f} pixels right")
print(f"correlation there: {score.max():.2f}")
