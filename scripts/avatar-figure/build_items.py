"""Cut the GPT item masters (side-view boot, sock pair) into shapes for the store and editor item pictures.

python3 build_items.py boot-master.png boot-collar-master.png socks-master.png out_dir
Each master is drawn in flat zone colours on a green screen: boot upper yellow, heel red, sole and studs blue,
laces white, ankle lining grey, knit ankle collar magenta; socks yellow with a blue cuff. The collar boot is
lined up on the plain one by its sole, so both share coordinates and the same side designs. Writes out_dir/<item>-<piece>.png masks for
trace_figure.mjs, cropped to the item, and prints each crop box.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

boot_src, collar_src, socks_src, out = sys.argv[1:5]


def classes(path, warp=None):
    img = Image.open(path).convert("RGB")
    if warp:
        img = img.transform(img.size, Image.AFFINE, warp, Image.BICUBIC, fillcolor=(0, 255, 0))
    im = np.asarray(img).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx, mn = im.max(-1), im.min(-1)
    v, s = mx / 255, np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, (60 * ((g - b) / d)) % 360, np.where(mx == g, 60 * ((b - r) / d) + 120, 60 * ((r - g) / d) + 240))
    bg = (g > 150) & (r < 140) & (b < 140) & (h > 90) & (h < 150)
    fig = ndi.binary_fill_holes(~bg)
    return {
        "fig": fig,
        "yellow": fig & (h >= 36) & (h < 66) & (s > 0.5) & (v > 0.5),
        "red": fig & ((h < 14) | (h > 340)) & (s > 0.5) & (v > 0.4),
        "blue": fig & (h > 205) & (h < 255) & (s > 0.5) & (v > 0.4),
        "white": fig & (s < 0.15) & (v > 0.8),
        "grey": fig & (s < 0.2) & (v > 0.25) & (v < 0.6),
        "magenta": fig & (h > 280) & (h < 330) & (s > 0.5) & (v > 0.5),
        "dark": fig & (v < 0.3),
    }


def grow(m, px, within):
    return ndi.binary_dilation(m, iterations=px) & within


def clean(m, min_px=300):
    """Drop specks and fill pinholes, so every traced piece is one solid shape."""
    lab, k = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, k + 1))
    return ndi.binary_fill_holes(np.isin(lab, [i + 1 for i, n in enumerate(sizes) if n >= min_px]))


def interior_lines(c, main, others):
    """Dark strokes drawn inside the main zone (tongue edge, lace line, sock heel crease), not zone edges."""
    away = ~grow(sum(others).astype(bool), 14, c["fig"])
    seed = clean(c["dark"] & ndi.binary_erosion(c["fig"], iterations=10) & away & grow(main, 7, c["fig"]), 80)
    # Grow back along the stroke to where it meets the outline.
    return ndi.binary_dilation(seed, iterations=8, mask=c["dark"] & away)


def save(name, m, box):
    x0, y0, x1, y1 = box
    crop = m[y0:y1, x0:x1]
    img = Image.fromarray(np.where(crop, 255, 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    Image.eval(img, lambda p: 0 if p > 127 else 255).save(f"{out}/{name}.png")


def box_of(m, pad=16):
    ys, xs = np.where(m)
    return int(xs.min() - pad), int(ys.min() - pad), int(xs.max() + pad), int(ys.max() + pad)


import os
os.makedirs(out, exist_ok=True)



def boot_pieces(c):
    """Pieces are grown to the middle of GPT's outline, which the stroke redraws."""
    fig = c["fig"]
    zones = {k: clean(c[k]) for k in ("yellow", "red", "blue", "white", "grey", "magenta")}
    pieces = {
        "boot": clean(ndi.binary_erosion(fig, iterations=4)),
        "heel": grow(zones["red"], 4, fig),
        "sole": grow(zones["blue"], 4, fig),
        "lining": grow(zones["grey"], 4, fig),
        "laces": grow(zones["white"], 3, fig),
        "line": interior_lines(c, zones["yellow"], [zones["red"], zones["blue"], zones["grey"], zones["magenta"]]),
    }
    if zones["magenta"].any():
        pieces["collar"] = grow(zones["magenta"], 4, fig)
    return {k: m & pieces["boot"] if k != "boot" else m for k, m in pieces.items()}


plain = classes(boot_src)
# Line the collar boot up on the plain one: scale and shift so the soles' boxes match.
raw = classes(collar_src)
(px0, py0, px1, py1), (cx0, cy0, cx1, cy1) = box_of(clean(plain["blue"]), 0), box_of(clean(raw["blue"]), 0)
k = (cx1 - cx0) / (px1 - px0)
collar = classes(collar_src, (k, 0, cx0 - px0 * k, 0, k, cy1 - py1 * k))
low, high = boot_pieces(plain), boot_pieces(collar)
px, py, px2, py2 = box_of(plain["fig"])
box = (min(px, box_of(collar["fig"])[0]), min(py, box_of(collar["fig"])[1]), max(px2, box_of(collar["fig"])[2]), py2)
for name, m in low.items():
    save(f"boot-{name}", m, box)
for name, m in high.items():
    save(f"collar-{name}", m, box)
print("boot box", box, "plain boot starts at y", py - box[1], "x", px - box[0], "ends", px2 - box[0], py2 - box[1])

c = classes(socks_src)
fig = c["fig"]
zones = {k: clean(c[k]) for k in ("yellow", "blue")}
socks = {
    "socks": clean(ndi.binary_erosion(fig, iterations=3)),
    "cuff": grow(zones["blue"], 3, fig),
    "line": interior_lines(c, zones["yellow"], [zones["blue"]]),
}
box = box_of(fig)
for k, m in socks.items():
    save(f"socks-{k}", m & socks["socks"] if k != "socks" else m, box)
print("socks box", box)
