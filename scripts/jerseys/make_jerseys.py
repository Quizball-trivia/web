"""
Draws store jerseys in the house style from two approved pictures (templates), so every new shirt has the exact
outline, collar, cuffs and side shading of the current collection and sits on the avatar and the 3D player the same way.

  crew: public/assets/store/collection/jersey_boca_juniors.webp (round neck; its chest band is painted over)
  polo: public/assets/store/collection/jersey_chelsea.webp (polo collar)

Each pixel of a template is read as a mix of two of its colours (body, side shade, trim), and the new picture keeps that
mix with the new design's colours: edges stay as smooth as the original. Designs: jerseys.json beside this script.

  python3 scripts/jerseys/make_jerseys.py [out_dir] [id ...]
"""

import json
import math
import os
import sys
from collections import Counter

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
TEMPLATES = {
    "crew": os.path.join(ROOT, "public/assets/store/collection/jersey_boca_juniors.webp"),
    "polo": os.path.join(ROOT, "public/assets/store/collection/jersey_chelsea.webp"),
}


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def dist2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


class Template:
    def __init__(self, path, kind):
        self.kind = kind
        im = Image.open(path).convert("RGBA")
        self.W, self.H = im.size
        px = im.load()
        counts = Counter()
        for y in range(0, self.H, 2):
            for x in range(0, self.W, 2):
                r, g, b, a = px[x, y]
                if a > 250:
                    counts[(r, g, b)] += 1
        # The three flat colours: body, its side shade, the trim (the most common colour far from both).
        common = [c for c, _ in counts.most_common(60)]
        body = common[0]
        shade = next(c for c in common if 600 < dist2(c, body) < 9000 and sum(c) < sum(body))
        trim = next(c for c in common if dist2(c, body) > 20000 and dist2(c, shade) > 20000)
        self.colors = [body, shade, trim]
        self.alpha = [[0] * self.W for _ in range(self.H)]
        self.cls = [[None] * self.W for _ in range(self.H)]
        for y in range(self.H):
            for x in range(self.W):
                r, g, b, a = px[x, y]
                self.alpha[y][x] = a
                if a == 0:
                    continue
                self.cls[y][x] = self.decompose((r, g, b))
        self.find_geometry()

    def decompose(self, p):
        """(i, j, t): p ≈ colors[i] mixed towards colors[j] by t."""
        best = None
        cs = self.colors
        for i in range(3):
            for j in range(3):
                if i == j:
                    continue
                a, b = cs[i], cs[j]
                ab = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
                den = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2
                t = 0.0 if den == 0 else max(0.0, min(1.0, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / den))
                d = dist2(p, mix(a, b, t))
                if best is None or d < best[0]:
                    best = (d, i, j, t)
        _, i, j, t = best
        if t > 0.5:
            i, j, t = j, i, 1 - t
        return (i, j, t)

    def is_trim(self, x, y):
        c = self.cls[y][x]
        return c is not None and c[0] == 2

    def find_geometry(self):
        W, H = self.W, self.H
        # Trunk: the opaque run under the armpits.
        rows = []
        for y in range(int(H * 0.6), int(H * 0.85)):
            xs = [x for x in range(W) if self.alpha[y][x] > 128]
            rows.append((min(xs), max(xs)))
        self.trunk_l = sorted(r[0] for r in rows)[len(rows) // 2]
        self.trunk_r = sorted(r[1] for r in rows)[len(rows) // 2]
        self.cx = (self.trunk_l + self.trunk_r) / 2
        # Armpit: the lowest row where the shirt is still wider than the trunk by a sleeve.
        self.armpit = int(H * 0.5)
        for y in range(int(H * 0.3), int(H * 0.7)):
            xs = [x for x in range(W) if self.alpha[y][x] > 128]
            if xs and min(xs) < self.trunk_l - 25:
                self.armpit = y
        # Collar: trim pixels joined to the neck, kept to the top of the shirt.
        self.collar = set()
        limit = int(H * (0.24 if self.kind == "polo" else 0.2))
        seeds = [(x, y) for y in range(0, limit) for x in range(int(self.cx - 140), int(self.cx + 140)) if self.is_trim(x, y) and y < 40]
        stack = list(seeds)
        while stack:
            x, y = stack.pop()
            if (x, y) in self.collar or y >= limit or not (0 <= x < W) or not self.is_trim(x, y):
                continue
            # The shoulder stripes leave the collar sideways: stop where the run turns into a thin line far from the neck.
            if abs(x - self.cx) > (150 if self.kind == "polo" else 98):
                continue
            self.collar.add((x, y))
            stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
        # Crew template: Boca's chest band (trim inside the trunk, low on the chest) is body, not trim.
        self.band = set()
        if self.kind == "crew":
            for y in range(int(H * 0.3), int(H * 0.7)):
                for x in range(self.trunk_l + 4, self.trunk_r - 4):
                    if self.is_trim(x, y):
                        self.band.add((x, y))
            # Where the band covered the shirt, take the shade from just above it. The band is a box: its edge pixels
            # (half trim, half body) are body too.
            self.band_top = min(y for _, y in self.band) - 7
            self.band_bottom = max(y for _, y in self.band) + 7
            self.band = {(x, y) for y in range(self.band_top, self.band_bottom + 1) for x in range(self.trunk_l, self.trunk_r + 1)}

    def in_sleeve(self, x, y):
        """Outside the seam that runs from the armpit up to the shoulder."""
        if y > self.armpit + 6:
            return False
        top_y, top_dx = 40, 95 if self.kind == "crew" else 90
        t = max(0.0, min(1.0, (y - top_y) / max(1, self.armpit - top_y)))
        half = (self.trunk_r - self.trunk_l) / 2
        edge = top_dx + (half - top_dx) * t
        return abs(x - self.cx) > edge + 4


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def shade_of(c):
    k = 0.8 + 0.1 * (lum(c) / 255)
    return tuple(v * k for v in c)


def pattern_color(spec, tpl, x, y):
    """The design's colour at a point of the shirt (before shading)."""
    W, H = tpl.W, tpl.H
    span = tpl.trunk_r - tpl.trunk_l
    u = (x - tpl.trunk_l) / span  # 0..1 across the trunk (sleeves outside)
    v = y / H
    sleeve = tpl.in_sleeve(x, y)
    c = hexrgb(spec["base"])
    if sleeve and spec.get("sleeves"):
        return hexrgb(spec["sleeves"])
    p = spec.get("pattern") or {}
    kind = p.get("type", "solid")
    cols = [hexrgb(h) for h in p.get("colors", [])]
    if kind == "stripes":
        n = p.get("n", 7)
        k = math.floor(u * n + p.get("phase", 0))
        c = cols[k % len(cols)]
    elif kind == "pinstripes":
        n = p.get("n", 14)
        w = p.get("w", 0.12)
        f = (u * n + p.get("phase", 0.5)) % 1
        if f < w and not (sleeve and p.get("trunkOnly")):
            c = cols[0]
    elif kind == "hoops":
        n = p.get("n", 6)
        top = p.get("top", 0.18)
        k = math.floor((v - top) / ((1 - top) / n))
        if v >= top:
            c = cols[k % len(cols)]
    elif kind == "band":
        if p["v0"] <= v <= p["v1"] and (not sleeve or p.get("sleeves", False)):
            c = cols[0]
    elif kind == "chest":
        # A few thin horizontal stripes across the chest.
        for i, (v0, v1) in enumerate(p["bands"]):
            if v0 <= v <= v1 and not sleeve:
                c = cols[i % len(cols)]
    elif kind == "sash":
        # From the wearer's right shoulder (picture's left) down to the left hip, unless flipped.
        x0, y0 = (tpl.trunk_l + span * 0.05, H * 0.05) if not p.get("flip") else (tpl.trunk_r - span * 0.05, H * 0.05)
        x1, y1 = (tpl.trunk_r, H * 0.95) if not p.get("flip") else (tpl.trunk_l, H * 0.95)
        dx, dy = x1 - x0, y1 - y0
        d = abs(dy * (x - x0) - dx * (y - y0)) / math.hypot(dx, dy)
        w = p.get("w", 0.085) * W
        if d < w and not sleeve:
            c = cols[0]
        elif len(cols) > 1 and d < w + p.get("edge", 0.012) * W and not sleeve:
            c = cols[1]
    elif kind == "halves":
        c = cols[0] if x < tpl.cx else cols[1]
    elif kind == "centre":
        w = p.get("w", 0.16)
        e = p.get("edge", 0.0)
        d = abs(u - 0.5)
        if d < w / 2 and not sleeve:
            c = cols[0]
        elif e and d < w / 2 + e and not sleeve and len(cols) > 1:
            c = cols[1]
    elif kind == "chevron":
        # A V across the chest from the shoulders, like the old German shirts.
        d = (v - p.get("v0", 0.22)) - abs(u - 0.5) * p.get("slope", 0.55)
        widths = p.get("widths", [0.035, 0.035, 0.035])
        acc = 0
        for i, w in enumerate(widths):
            if acc <= d < acc + w:
                c = cols[i % len(cols)]
            acc += w
    elif kind == "quarters":
        left = x < tpl.cx
        top = v < p.get("v", 0.45)
        c = cols[(0 if left else 1) if top else (1 if left else 0)]
    elif kind == "side":
        if (u < p.get("w", 0.12) or u > 1 - p.get("w", 0.12)) and not sleeve:
            c = cols[0]
    # Extra layers, drawn over the main pattern.
    for layer in spec.get("layers", []):
        c = pattern_color({"base": "#%02x%02x%02x" % tuple(int(v) for v in c), "pattern": layer}, tpl, x, y)
    if not sleeve:
        for m in spec.get("marks", []):
            if m["type"] == "img":
                px_, a = img_pixel(m, tpl, x, y)
                if a > 0:
                    c = mix(c, px_, a)
                continue
            if m["type"] == "text":
                a = text_alpha(m, tpl, x, y)
                if a > 0:
                    c = mix(c, hexrgb(m["color"]), a)
                continue
            got = mark_color(m, tpl, x, y)
            if got is not None:
                c = got
    return c


FONTS = {
    "black": "/System/Library/Fonts/Supplemental/Arial Black.ttf",
    "bold": "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "round": "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf",
    "din": "/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf",
    "condensed": "/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf",
    "impact": "/System/Library/Fonts/Supplemental/Impact.ttf",
    "trebuchet": "/System/Library/Fonts/Supplemental/Trebuchet MS Bold.ttf",
    "italic": "/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf",
}
_TEXT = {}


def _text_mask(m, tpl):
    """The made-up sponsor word as an alpha mask the size it is drawn on the shirt, and its top-left pixel."""
    key = (json.dumps(m, sort_keys=True), tpl.kind)
    if key in _TEXT:
        return _TEXT[key]
    span = tpl.trunk_r - tpl.trunk_l
    lines = m["text"].split("\n")
    font = ImageFont.truetype(FONTS[m.get("font", "black")], 200)
    big = []
    for line in lines:
        l, t, r, b = font.getbbox(line)
        img = Image.new("L", (r - l + 8, b - t + 8), 0)
        ImageDraw.Draw(img).text((4 - l, 4 - t), line, font=font, fill=255)
        big.append(img)
    gap = 40
    W = max(i.width for i in big)
    H = sum(i.height for i in big) + gap * (len(big) - 1)
    canvas = Image.new("L", (W, H), 0)
    yy = 0
    for img in big:
        canvas.paste(img, ((W - img.width) // 2, yy))
        yy += img.height + gap
    # Fit inside w x h trunk widths, keeping the shape.
    tw, th = m.get("w", 0.46) * span, m.get("h", 0.09) * span
    k = min(tw / W, th / H)
    size = (max(1, int(W * k)), max(1, int(H * k)))
    mask = canvas.resize(size, Image.LANCZOS)
    cx = tpl.trunk_l + m.get("u", 0.5) * span
    cy = m.get("v", 0.43) * tpl.H
    _TEXT[key] = (mask, int(cx - size[0] / 2), int(cy - size[1] / 2))
    return _TEXT[key]


_IMG = {}


def img_pixel(m, tpl, x, y):
    """A crest picture (scripts/jerseys/crests/<file>.png), `size` trunk widths tall, centred on (u, v)."""
    key = (m["file"], m.get("size"), m.get("u"), m.get("v"), tpl.kind)
    if key not in _IMG:
        span = tpl.trunk_r - tpl.trunk_l
        im = Image.open(os.path.join(HERE, "crests", m["file"] + ".png")).convert("RGBA")
        h = max(1, int(m.get("size", 0.12) * span))
        w = max(1, int(im.width * h / im.height))
        im = im.resize((w, h), Image.LANCZOS)
        cx = tpl.trunk_l + m.get("u", 0.72) * span
        cy = m.get("v", 0.3) * tpl.H
        _IMG[key] = (im, int(cx - w / 2), int(cy - h / 2))
    im, x0, y0 = _IMG[key]
    ix, iy = int(x) - x0, int(y) - y0
    if 0 <= ix < im.width and 0 <= iy < im.height:
        r, g, b, a = im.getpixel((ix, iy))
        return (r, g, b), a / 255
    return (0, 0, 0), 0.0


def text_alpha(m, tpl, x, y):
    mask, x0, y0 = _text_mask(m, tpl)
    ix, iy = int(x) - x0, int(y) - y0
    if 0 <= ix < mask.width and 0 <= iy < mask.height:
        return mask.getpixel((ix, iy)) / 255
    return 0.0


def _rrect(dx, dy, hw, hh, r):
    """Inside a rounded rectangle centred on 0 (half sizes hw, hh, corner radius r)?"""
    qx, qy = abs(dx) - (hw - r), abs(dy) - (hh - r)
    if qx <= 0 or qy <= 0:
        return abs(dx) <= hw and abs(dy) <= hh
    return qx * qx + qy * qy <= r * r


def _word_blocks(seed, n):
    """A made-up word: block widths and 'letter' heights (1 = capital, 0.72 = lower case), never real letters."""
    out, h = [], seed * 2654435761 % 4294967296
    for i in range(n):
        h = (h * 1103515245 + 12345) % 2147483648
        w = 0.7 + (h % 1000) / 1000 * 0.7
        tall = 1.0 if i == 0 or (h >> 11) % 3 == 0 else 0.72
        out.append((w, tall))
    return out


def mark_color(m, tpl, x, y):
    """A chest detail (crest, maker mark, sponsor hint, stars) at this point, or None. Sizes are trunk widths."""
    span = tpl.trunk_r - tpl.trunk_l
    cx = tpl.trunk_l + m.get("u", 0.5) * span
    cy = m.get("v", 0.43) * tpl.H
    dx, dy = (x - cx) / span, (y - cy) / span
    kind = m["type"]
    col = lambda k="color": hexrgb(m[k])
    if kind == "ring":
        r = m.get("r", 0.13)
        d = math.hypot(dx, dy)
        return col() if r - m.get("w", 0.045) <= d <= r else None
    if kind == "disk":
        return col() if math.hypot(dx, dy) <= m.get("r", 0.05) else None
    if kind == "box":
        return col() if _rrect(dx, dy, m.get("w", 0.4) / 2, m.get("h", 0.1) / 2, m.get("radius", 0.02)) else None
    if kind == "word":
        # One or two lines of block 'letters', centred.
        lines = m.get("lines", [m.get("letters", 6)])
        lh = m.get("h", 0.055)
        gap = m.get("gap", 0.35)
        total_h = lh * len(lines) + lh * 0.45 * (len(lines) - 1)
        for li, n in enumerate(lines):
            blocks = _word_blocks(m.get("seed", 1) + li * 7, n)
            unit = m.get("unit", 0.042)
            width = sum(w for w, _ in blocks) * unit + gap * unit * (n - 1)
            top = -total_h / 2 + li * lh * 1.45
            if not (top <= dy <= top + lh):
                continue
            xx = -width / 2
            for w, tall in blocks:
                bw = w * unit
                if xx <= dx <= xx + bw and dy >= top + lh * (1 - tall):
                    return col()
                xx += bw + gap * unit
        return None
    if kind == "shield":
        # A plain crest shape (never a club's real crest): flat top, straight sides, a point at the bottom.
        s = m.get("size", 0.085)
        hw, top, mid, bot = s * 0.5, -s * 0.55, s * 0.1, s * 0.62
        if dy < top or dy > bot:
            return None
        lim = hw if dy <= mid else hw * (1 - ((dy - mid) / (bot - mid)) ** 1.4)
        if abs(dx) > lim:
            return None
        edge = s * 0.11
        inner_lim = (hw - edge) if dy <= mid else (hw - edge) * max(0.0, 1 - ((dy - mid) / (bot - mid - edge)) ** 1.4)
        if abs(dx) > inner_lim or dy < top + edge or dy > bot - edge:
            return col("edge") if "edge" in m else col()
        if "stripe" in m and abs(dx) < s * 0.13:
            return col("stripe")
        if "band" in m and abs(dy - (top + s * 0.4)) < s * 0.12:
            return col("band")
        return col()
    if kind == "maker":
        # A small made-up maker mark: two short chevrons.
        s = m.get("size", 0.045)
        for off in (-0.28, 0.28):
            ax = dx - off * s
            if abs(ax) <= s * 0.42 and abs(dy - (abs(ax) * 0.9 - s * 0.18)) <= s * 0.13:
                return col()
        return None
    if kind == "placket":
        # The button strip under a retro polo collar: a thin band in the collar colour and its buttons.
        hw = m.get("w", 0.032) / 2
        top, bot = m.get("v0", 0.165) * tpl.H, m.get("v1", 0.27) * tpl.H
        if abs(dx) <= hw and top <= y <= bot:
            for i in range(m.get("buttons", 2)):
                by = top + (bot - top) * (i + 1) / (m.get("buttons", 2) + 1)
                if math.hypot(dx * span, y - by) <= hw * span * 0.55:
                    return col("button")
            return col()
        return None
    if kind == "stars":
        n, r, gap = m.get("n", 1), m.get("r", 0.018), m.get("gap", 0.045)
        for i in range(n):
            sx = (i - (n - 1) / 2) * gap
            ax, ay = dx - sx, dy
            d = math.hypot(ax, ay)
            if d > r:
                continue
            ang = math.atan2(ay, ax) + math.pi / 2
            k = (ang % (2 * math.pi / 5)) / (2 * math.pi / 5)
            # Star outline: radius swings between r and 0.45 r five times round.
            lim = r * (0.45 + 0.55 * abs(1 - 2 * k))
            if d <= lim:
                return col()
        return None
    return None


def render(spec, tpl):
    W, H = tpl.W, tpl.H
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    op = out.load()
    collar = hexrgb(spec.get("collar", spec["base"]))
    piping = spec.get("piping")

    def design(x, y):
        # 2x2 samples where the pattern changes inside the pixel, else one.
        a = pattern_color(spec, tpl, x + 0.5, y + 0.5)
        b = pattern_color(spec, tpl, x + 0.1, y + 0.1)
        c = pattern_color(spec, tpl, x + 0.9, y + 0.9)
        if a == b == c:
            return a
        d = pattern_color(spec, tpl, x + 0.9, y + 0.1)
        e = pattern_color(spec, tpl, x + 0.1, y + 0.9)
        return tuple((a[i] + b[i] + c[i] + d[i] + e[i]) / 5 for i in range(3))

    for y in range(H):
        for x in range(W):
            a = tpl.alpha[y][x]
            if a == 0:
                continue
            i, j, t = tpl.cls[y][x]
            base = None
            if (x, y) in tpl.band:
                # Boca's band and its thin shadow: plain shirt, shaded as just above the band.
                above = tpl.cls[max(0, tpl.band_top - 4)][x]
                c = design(x, y)
                c = shade_of(c) if above and above[0] == 1 else c
                op[x, y] = (int(round(c[0])), int(round(c[1])), int(round(c[2])), a)
                continue

            def colour_of(k):
                nonlocal base
                if k == 2:
                    if (x, y) in tpl.collar:
                        return collar
                    if (x, y) in tpl.band:
                        base = base or design(x, y)
                        shaded_above = tpl.cls[max(0, tpl.band_top - 4)][x]
                        return shade_of(base) if shaded_above and shaded_above[0] == 1 else base
                    if piping:
                        return hexrgb(piping)
                    base = base or design(x, y)
                    return base
                base = base or design(x, y)
                return shade_of(base) if k == 1 else base

            c = mix(colour_of(i), colour_of(j), t)
            op[x, y] = (int(round(c[0])), int(round(c[1])), int(round(c[2])), a)
    return out


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "public/assets/store/collection")
    only = set(sys.argv[2:])
    specs = json.load(open(os.path.join(HERE, "jerseys.json")))
    tpls = {}
    os.makedirs(out_dir, exist_ok=True)
    for spec in specs:
        if only and spec["id"] not in only:
            continue
        kind = spec.get("template", "crew")
        if kind not in tpls:
            tpls[kind] = Template(TEMPLATES[kind], kind)
        img = render(spec, tpls[kind])
        # A redrawn jersey keeps its item's id; the new picture gets its own file, the old one stays for older app versions.
        old = spec.get("replaces")
        path = os.path.join(out_dir, f"{old}_v2.webp" if old else f"jersey_{spec['id']}.webp")
        img.save(path, "WEBP", quality=92, method=6)
        print("wrote", path)


if __name__ == "__main__":
    main()
