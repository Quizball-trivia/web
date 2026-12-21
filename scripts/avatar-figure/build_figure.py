"""Cut the GPT master figure into recolourable layers for the full-body avatar.

python3 build_figure.py master.png our_white_body.webp out_dir
Outputs (canvas W x H, master pixels shifted by X0/Y0):
  body-<skin>.webp     skin and outlines, recoloured per skin tone (AvatarFigure shows only the legs)
  trace/<part>.png     shorts, socks and boots shapes at double size, for trace_figure.mjs
  figure.json          canvas, head transform
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

src, ours_path, out = sys.argv[1:4]
X0, Y0, W, H = 140, -100, 744, 1520  # canvas = master x 140..884, y -100..1420

im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1)
v = mx / 255
s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
d = np.maximum(mx - mn, 1e-6)
h = np.where(mx == r, (60 * ((g - b) / d)) % 360, np.where(mx == g, 60 * ((b - r) / d) + 120, 60 * ((r - g) / d) + 240))
L = (0.299 * r + 0.587 * g + 0.114 * b) / 255

bg = (g > 150) & (r < 120) & (b < 120) & (h > 90) & (h < 150)
fig = ~bg
skin = fig & (h >= 10) & (h < 36) & (s > 0.2) & (s < 0.62) & (v > 0.6)
yellow = fig & (h >= 36) & (h < 62) & (s >= 0.55) & (v > 0.55)
red = fig & ((h < 12) | (h > 340)) & (s > 0.5) & (v > 0.35)
navy = fig & (h > 195) & (h < 265) & (s > 0.35) & (v > 0.12)
dark = fig & ~skin & ~yellow & ~red & ~navy & (v < 0.32)
HH, WW = bg.shape
yy, xx = np.mgrid[0:HH, 0:WW]


def flood(cls, seeds):
    """Connected component(s) of `cls` containing the seed points."""
    img = Image.fromarray((cls * 255).astype(np.uint8)).copy()
    for x, y in seeds:
        assert cls[y, x], f"seed {x},{y} not in class"
        ImageDraw.floodfill(img, (x, y), 128)
    return np.array(img) == 128


def fill_holes(m):
    img = Image.fromarray(np.where(m, 0, 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(img, (0, 0), 128)
    return np.array(img) != 128


def grow(m, px, within):
    img = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(px * 2 + 1))
    return (np.asarray(img) > 0) & within


shirt_core = flood(yellow | red, [(x, 700) for x in range(362, 646, 4) if (yellow | red)[700, x]])
collar = flood(navy, [(440, 425), (570, 425)])
cuffs = flood(navy, [(290, 540), (712, 540)])
number = navy & (xx > 450) & (xx < 556) & (yy > 540) & (yy < 640)
shirt_raw = shirt_core | collar | cuffs | number
# Close the hairline edges of the pinstripes, which otherwise split the shirt into strips.
shirt = fill_holes(np.asarray(Image.fromarray((shirt_raw * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))) > 0) & fig
shorts_navy = flood(navy, [(500, 900)])
stripes = flood(yellow, [(368, 900), (632, 900)])
socks = flood(yellow, [(400, 1180), (585, 1180), (400, 1092), (583, 1088)])  # leg and the fold above the band
band = flood(navy, [(400, 1104), (583, 1100)])
boot_zone = yy > 1215
boots = fill_holes(flood(dark | (fig & (v < 0.4) & (s < 0.35)), [(350, 1300), (640, 1300)])) & boot_zone
sole = yellow & (yy > 1290)


def erode(m, px):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(px * 2 + 1))) > 0


# Vector shapes: each garment grown to the middle of GPT's outline, which the stroke redraws.
shirt_v = grow(shirt, 2, fig)
boots_v = grow(boots, 2, fig)
sole_v = grow(sole, 1, fig)
shorts_v = grow(shorts_navy | stripes, 2, fig)
# The waistband hides under the shirt hem; square it off so the shorts read whole on their own.
rows = np.where(shorts_v.any(1))[0]
ref = next(y for y in rows if shorts_v[y].sum() >= 0.9 * shorts_v.sum(1).max())
xs = np.where(shorts_v[ref])[0]
shorts_v[ref - 40:ref, xs.min():xs.max() + 1] = True
stripes_v = grow(stripes, 1, fig) & shorts_v
for y in range(ref - 40, ref):
    stripes_v[y] = stripes_v[ref]
# Socks carry on under the boots as a foot, so a lone pair looks like socks.
socks_v = ndi.binary_opening(grow(socks | band, 2, fig), iterations=4) | (boots_v & ~grow(sole_v, 2, fig))
band_v = grow(band, 1, fig) & socks_v

# The shirt is the waist-up avatar's own jersey; only shorts, socks and boots are traced.
vec = {
    "shorts": shorts_v, "shorts-stripe": stripes_v,
    "socks": socks_v, "socks-band": band_v,
    "boots": boots_v, "sole": sole_v,
}
cloth = shirt_v | shorts_v | grow(socks | band, 2, fig) | boots_v | sole_v


boot_base = float(np.median(L[boots & dark]))
smooth_L = np.asarray(Image.fromarray((L * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))) / 255
boots_core_upper = erode(boots_v, 4) & ~grow(sole, 4, fig)
laces = (boot_base - smooth_L - 0.02) * 14 > 0.5
vec["laces"] = laces & boots_core_upper


def canvas(rgba):
    c = np.zeros((H, W, 4), np.uint8)
    sy0, sy1 = max(0, Y0), min(HH, Y0 + H)
    sx0, sx1 = max(0, X0), min(WW, X0 + W)
    c[sy0 - Y0:sy1 - Y0, sx0 - X0:sx1 - X0] = rgba[sy0:sy1, sx0:sx1]
    return Image.fromarray(c)


def alpha_img(a, rgb):
    rgba = np.zeros((HH, WW, 4), np.uint8)
    rgba[..., :3] = rgb
    rgba[..., 3] = np.clip(a * 255, 0, 255).astype(np.uint8)
    return canvas(rgba)


import os
os.makedirs(f"{out}/trace", exist_ok=True)
for name, m in vec.items():
    # Traced at double size from a softened mask, for smooth curves instead of pixel steps.
    big = alpha_img(m.astype(np.float32), 255).getchannel("A").resize((W * 2, H * 2), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.5))
    Image.eval(big, lambda p: 0 if p > 127 else 255).save(f"{out}/trace/{name}.png")

# Body: skin, face and their outlines. Alpha comes from the green screen and the green spill is
# taken back out, so the edge carries no fringe.
TONES = {
    "skin_male_white": (252, 179, 122),
    "skin_male_white_alt": (216, 136, 81),
    "skin_male_dark": (188, 96, 34),
    "skin_male_dark_alt": (97, 52, 19),
}
screen = np.median(im[bg], axis=0)
greenness = g - np.maximum(r, b)
alpha = np.clip(1 - (greenness - 30) / (screen[1] - max(screen[0], screen[2]) - 60), 0, 1)
alpha[~grow(fig, 2, np.ones_like(fig))] = 0
fg = (im - (1 - alpha[..., None]) * screen) / np.maximum(alpha[..., None], 0.05)
fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]))
fg = fg.clip(0, 255)
base = np.array([253, 180, 119], np.float32)
skinish = fig & ~cloth & ~dark
# GPT's outlines around the clothes go too: each garment draws its own, and a second one shows as a double edge.
body_a = alpha * ~(cloth | (grow(cloth, 12, fig) & (v < 0.45)))
for skin_id, tone in TONES.items():
    rgb = fg.copy()
    ratio = (fg / base).clip(0, 1.6)
    rgb[skinish] = np.array(tone, np.float32) * ratio[skinish]
    rgba = np.zeros((HH, WW, 4), np.uint8)
    rgba[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    rgba[..., 3] = (body_a * 255).astype(np.uint8)
    canvas(rgba).save(f"{out}/body-{skin_id}.webp", quality=92, alpha_quality=100)

# Head transform: our 495.25 x 543.03 canvas onto this one, matched on the head's box.
ours = np.asarray(Image.open(ours_path).convert("RGBA"))
oa = ours[..., 3] > 40
oy, ox = np.where(oa[:226, 100:400])
our_box = (ox.min() + 100, oy.min(), ox.max() + 100, oy.max())
head = skin | dark | (fig & (h < 36) & ~yellow)
gy, gx = np.where(head[60:378, 330:700])
gpt_box = (gx.min() + 330, gy.min() + 60, gx.max() + 330, gy.max() + 60)
scale = (gpt_box[2] - gpt_box[0]) / (our_box[2] - our_box[0])
ty = gpt_box[1] - our_box[1] * scale - Y0
tx = gpt_box[0] - our_box[0] * scale - X0
meta = {
    "width": W, "height": H,
    "head": {"left": tx / W * 100, "top": ty / H * 100, "width": 496 * scale / W * 100},
    "ourBox": [int(v) for v in our_box], "gptBox": [int(v) for v in gpt_box], "scale": scale,
}
json.dump(meta, open(f"{out}/figure.json", "w"), indent=1)
print(json.dumps(meta, indent=1))
for name, m in vec.items():
    print(name, int(m.sum()))
