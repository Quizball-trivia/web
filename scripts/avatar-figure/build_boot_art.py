"""Cut the famous-boot pictures (GPT redraws of our boot in each real boot's colourway) off their green screen.

python3 build_boot_art.py <dir of <id>.png> public/assets/store/boots
Every boot lands on the same canvas, scaled to the same width and standing on the same line, so the store
cards line up. Alpha comes from the green screen with the spill taken back out, as for the figure's skin.
"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, out = sys.argv[1:3]
CW, CH, BOOT_W, PAD = 960, 600, 920, 20
os.makedirs(out, exist_ok=True)
for path in sorted(glob.glob(f"{src}/*.png")):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    green = g - np.maximum(r, b)
    bg = (green > 60) & (g > 150)
    screen = np.median(im[bg], axis=0)
    span = screen[1] - max(screen[0], screen[2])
    alpha = np.clip(1 - (green - 30) / (span - 60), 0, 1)
    # Keep the boot (largest piece) and fill pinholes; drop stray specks GPT leaves on the screen.
    solid = alpha > 0.5
    lab, k = ndi.label(solid)
    keep = lab == (np.argmax(ndi.sum(solid, lab, range(1, k + 1))) + 1)
    keep = ndi.binary_fill_holes(keep)
    alpha = np.where(ndi.binary_dilation(keep, iterations=3), alpha, 0)
    alpha[keep] = 1
    fg = (im - (1 - alpha[..., None]) * screen) / np.maximum(alpha[..., None], 0.05)
    fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]))
    rgba = np.dstack([fg.clip(0, 255), alpha * 255]).astype(np.uint8)
    ys, xs = np.where(keep)
    crop = Image.fromarray(rgba).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    scale = min(BOOT_W / crop.width, (CH - 2 * PAD) / crop.height)
    crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (CW, CH))
    canvas.paste(crop, ((CW - crop.width) // 2, CH - PAD - crop.height), crop)
    name = os.path.basename(path)[:-4]
    canvas.save(f"{out}/{name}.webp", quality=90, alpha_quality=100, method=6)
    print(name, crop.size, os.path.getsize(f"{out}/{name}.webp") // 1024, "KB")
