"""Winter sounds for the Auction pack opening. Deterministic synthesis, Python stdlib; no sampled content.
Run: python3 scripts/generate-pack-sounds.py   (needs ffmpeg on PATH for the MP3 step)
Writes public/sounds/packs/*.mp3 (mono 44.1 kHz).
"""
from pathlib import Path
import math, random, shutil, struct, subprocess, tempfile, wave

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/sounds/packs"
SR = 44100
TAU = math.tau


def silence(seconds):
    return [0.0] * int(SR * seconds)


def add(buf, start, clip, gain=1.0):
    offset = int(start * SR)
    for i, v in enumerate(clip):
        if offset + i < len(buf):
            buf[offset + i] += v * gain


def bandpass(samples, center, q):
    w = TAU * center / SR
    alpha = math.sin(w) / (2 * q)
    b0, b2 = alpha, -alpha
    a0, a1, a2 = 1 + alpha, -2 * math.cos(w), 1 - alpha
    x1 = x2 = y1 = y2 = 0.0
    out = []
    for x in samples:
        y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x, y1, y
        out.append(y)
    return out


def lowpass(samples, cutoff):
    k = 1 - math.exp(-TAU * cutoff / SR)
    y, out = 0.0, []
    for x in samples:
        y += k * (x - y)
        out.append(y)
    return out


def noise(rng, seconds):
    return [rng.uniform(-1, 1) for _ in range(int(SR * seconds))]


def bell(freq, seconds, partials=((1, 1.0, 1.0), (2.76, 0.42, 1.8), (5.4, 0.2, 3.2), (8.93, 0.08, 5.0)), decay=6.0):
    """Inharmonic struck metal: (ratio, level, extra decay) partials."""
    partials = [p for p in partials if freq * p[0] < 15000]  # anything higher would alias
    out = []
    for j in range(int(SR * seconds)):
        t = j / SR
        attack = min(1.0, t / 0.002)
        v = sum(level * math.sin(TAU * freq * ratio * t) * math.exp(-t * decay * damp) for ratio, level, damp in partials)
        out.append(v * attack)
    return out


def celesta(freq, seconds, decay=3.2):
    """Soft keyboard bell: mostly harmonic, a little shimmer."""
    out = []
    for j in range(int(SR * seconds)):
        t = j / SR
        attack = min(1.0, t / 0.004)
        v = (math.sin(TAU * freq * t) + 0.35 * math.sin(TAU * freq * 2.001 * t) * math.exp(-t * 3)
             + 0.12 * math.sin(TAU * freq * 3.98 * t) * math.exp(-t * 6))
        out.append(v * attack * math.exp(-t * decay))
    return out


def finish(name, buf, peak=0.6):
    fade = int(SR * 0.03)
    for i in range(min(fade, len(buf))):
        buf[-1 - i] *= i / fade
    top = max(abs(v) for v in buf) or 1
    gain = peak / top
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / f"{name}.wav"
        with wave.open(str(wav), "wb") as w:
            w.setparams((1, 2, SR, 0, "NONE", "not compressed"))
            w.writeframes(b"".join(struct.pack("<h", round(v * gain * 32767)) for v in buf))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-b:a", "96k", str(OUT / f"{name}.mp3")], check=True)
    print("wrote", OUT / f"{name}.mp3")


def shake():
    """Sleigh bells shaken harder and harder as the snow comes off."""
    rng = random.Random(1216)
    buf = silence(1.15)
    for s in range(7):
        at = s * 0.125
        strength = 0.45 + 0.55 * s / 6
        for _ in range(9):
            add(buf, at + rng.uniform(0, 0.03), bell(rng.uniform(2600, 4600), 0.22, decay=rng.uniform(14, 22)), 0.12 * strength)
        rattle = bandpass(noise(rng, 0.07), 7000, 1.2)
        add(buf, at, [v * math.exp(-j / SR * 60) for j, v in enumerate(rattle)], 0.5 * strength)
    return buf


def tear():
    """Foil rips open, then a whoosh of snow and a soft poof, with a few sparkles."""
    rng = random.Random(2026)
    buf = silence(1.0)
    crackle = silence(0.3)
    t = 0.0
    while t < 0.26:
        click = [rng.uniform(-1, 1) * math.exp(-j / SR * 900) for j in range(int(SR * 0.006))]
        add(crackle, t, click, rng.uniform(0.4, 1.0) * (0.5 + t * 2.5))
        t += rng.uniform(0.0015, 0.007)
    add(buf, 0, bandpass(crackle, 3800, 0.7), 1.1)
    raw = noise(rng, 0.7)
    whoosh, y1, y2, x1, x2 = [], 0.0, 0.0, 0.0, 0.0
    for j, x in enumerate(raw):
        tt = j / SR
        center = 500 * (3500 / 500) ** min(1.0, tt / 0.45)
        w = TAU * center / SR
        alpha = math.sin(w) / 1.6
        a0, a1, a2 = 1 + alpha, -2 * math.cos(w), 1 - alpha
        y = (alpha * x - alpha * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x, y1, y
        whoosh.append(y * math.sin(math.pi * min(1.0, tt / 0.7)) ** 1.5)
    add(buf, 0.08, whoosh, 0.9)
    poof = lowpass(noise(rng, 0.25), 180)
    add(buf, 0.12, [v * min(1, j / (SR * 0.02)) * math.exp(-j / SR * 14) for j, v in enumerate(poof)], 3.0)
    for k in range(5):
        add(buf, 0.3 + k * 0.08 + rng.uniform(0, 0.03), bell(rng.uniform(5200, 7800), 0.3, decay=12), 0.05)
    return buf


def flip(freq):
    """A card flicked over and a small frosty chime."""
    rng = random.Random(int(freq))
    buf = silence(0.55)
    flick = bandpass(noise(rng, 0.03), 2600, 0.9)
    add(buf, 0, [v * math.exp(-j / SR * 140) for j, v in enumerate(flick)], 0.9)
    add(buf, 0.02, bell(freq, 0.5, partials=((1, 1.0, 1.0), (2.0, 0.25, 1.6), (3.0, 0.1, 2.6)), decay=7), 0.32)
    add(buf, 0.02, bell(freq * 2, 0.3, decay=14), 0.06)
    return buf


def cascade():
    """Bundle burst: every pack pops with its own little bell, climbing."""
    rng = random.Random(14)
    scale = [523.25, 587.33, 659.25, 783.99, 880.0]
    notes = [scale[i % 5] * (2 ** (i // 5)) for i in range(14)]
    buf = silence(1.3)
    for i, f in enumerate(notes):
        at = i * 0.04
        add(buf, at, celesta(f, 0.6, decay=6), 0.16)
        pop = lowpass(noise(rng, 0.03), 900)
        add(buf, at, [v * math.exp(-j / SR * 120) for j, v in enumerate(pop)], 0.8)
    return buf


def reveal():
    """Unlocked: a bright bell arpeggio over a soft, shimmering winter chord."""
    rng = random.Random(1225)
    buf = silence(2.2)
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]):
        add(buf, i * 0.07, celesta(f, 1.8, decay=2.4), 0.22)
    for f in (261.63, 329.63, 392.0, 523.25):
        pad = []
        for j in range(int(SR * 1.9)):
            t = j / SR
            env = min(1.0, t / 0.25) * math.exp(-t * 1.6)
            pad.append(env * math.sin(TAU * f * t + 0.004 * f * math.sin(TAU * 5 * t)))
        add(buf, 0.3, pad, 0.06)
    for _ in range(9):
        add(buf, 0.45 + rng.uniform(0, 1.0), bell(rng.uniform(4200, 8000), 0.35, decay=11), 0.035)
    return buf


if __name__ == "__main__":
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg is needed for the MP3 step")
    finish("shake", shake())
    finish("tear", tear())
    for n, f in enumerate([1046.5, 1174.66, 1318.51, 1567.98, 1760.0], start=1):
        finish(f"flip-{n}", flip(f), peak=0.5)
    finish("cascade", cascade())
    finish("reveal", reveal())
