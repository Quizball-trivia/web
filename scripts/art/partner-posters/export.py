#!/usr/bin/env python3
# The site shows these in Freecroco's colours: public/assets/partner-croco (recoloured from this export by hand).
"""Writes public/assets/partner/<game>.webp (936x520): <folder of PNGs drawn from the SVGs here> plus sharper copies of the
Play page's 468-wide posters, enlarged and put back on their own few flat colours.
Usage: python3 scripts/art/partner-posters/export.py <png folder>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[3]
out = root / "public/assets/partner"
flat = root / "public/assets/play-redesign/matchday/flat"
NAVY, CREAM = (4, 26, 51), (255, 238, 198)
CORAL = (255, 106, 96)
COPIES = {
    "countdown": ("countdown", [CORAL]),
    "career-path": ("career-path", [CORAL]),
    "card-detective": ("card-detective", [(200, 165, 230)]),
    "fake-fact": ("dato-falso", [(255, 86, 146)]),
    "guess-the-goal": ("guess-the-goal", [(255, 220, 38)]),
}
out.mkdir(parents=True, exist_ok=True)
for png in sorted(Path(sys.argv[1]).glob("*.png")):
    Image.open(png).convert("RGB").resize((936, 520), Image.LANCZOS).save(out / f"{png.stem}.webp", quality=88, method=6)
for name, (source, accents) in COPIES.items():
    big = Image.open(flat / f"{source}.webp").convert("RGB").resize((468 * 8, 260 * 8), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
    pixels = np.asarray(big, dtype=np.int32)
    palette = np.array([NAVY, CREAM, *accents], dtype=np.int32)
    distance = np.stack([((pixels - colour) ** 2).sum(-1) for colour in palette])
    nearest = distance.argmin(0)
    # The blend between navy and cream passes close to the accent: drop accent lines thinner than a real shape.
    accent = Image.fromarray(((nearest == 2) * 255).astype(np.uint8))
    solid = np.asarray(accent.filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MaxFilter(21))) > 0
    nearest = np.where((nearest == 2) & ~solid, distance[:2].argmin(0), nearest)
    Image.fromarray(palette[nearest].astype(np.uint8)).resize((936, 520), Image.BOX).save(out / f"{name}.webp", quality=88, method=6)
