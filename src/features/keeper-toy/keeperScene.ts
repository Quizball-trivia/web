import { sizeAt, wayAt, type Shot, type ThingKind } from "./keeperRules";

/** The drawing of the goalkeeper toy: one canvas, seen from the goal line. Knows nothing of money or rules. */
export const ART = "/assets/keeper-toy/";
const FILES = {
  pitch: "pitch.webp", "glove-open": "glove-open.webp", "glove-fist": "glove-fist.webp",
  ball: "ball.webp", gold: "gold-ball.webp", slipper: "slipper.webp", simit: "simit.webp", watermelon: "watermelon.webp", teapot: "teapot.webp", cat: "cat.webp",
  "kid-stand": "kid-stand.webp", "kid-kick": "kid-kick.webp", "uncle-stand": "uncle-stand.webp", "uncle-kick": "uncle-kick.webp", "granny-stand": "granny-stand.webp", "granny-kick": "granny-kick.webp",
} as const;
type Art = Record<keyof typeof FILES, HTMLImageElement>;

export async function loadArt(): Promise<Art> {
  const entries = await Promise.all(Object.entries(FILES).map(async ([name, file]) => {
    const image = new Image();
    image.src = ART + file;
    // One that hangs must not keep the game waiting: it appears when it gets here.
    await Promise.race([image.decode().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 5_000))]);
    return [name, image] as const;
  }));
  return Object.fromEntries(entries) as Art;
}

/** Size at the goal line, as a share of the view's width. */
const SIZE: Record<ThingKind, number> = { ball: 0.25, gold: 0.25, slipper: 0.33, simit: 0.28, watermelon: 0.36, teapot: 0.36, cat: 0.42 };
/** Turns on the way. A cat does not spin. */
const TURNS: Record<ThingKind, number> = { ball: 1.6, gold: 2.4, slipper: 3, simit: 1.4, watermelon: 0.7, teapot: 1.2, cat: 0 };
const JUICE: Record<ThingKind, readonly string[]> = {
  ball: ["#fdeec2", "#ffffff", "#ffe500"], gold: ["#ffe500", "#fff4b0", "#ffb800"], slipper: ["#9cc2ff", "#ffffff", "#1645ff"], simit: ["#d98a2b", "#fdeec2", "#a8611a"],
  watermelon: ["#dc3e41", "#ff6b6d", "#38b60e", "#101d39"], teapot: ["#b5541c", "#dc3e41", "#fdeec2"], cat: ["#f08a24", "#fdeec2"],
};
const SHOOTERS = ["kid", "uncle", "granny"] as const;
/** Where they stand: shares of the view, and their height as a share of its height. */
const SPOTS = [{ x: 0.2, y: 0.565, h: 0.13 }, { x: 0.5, y: 0.55, h: 0.145 }, { x: 0.8, y: 0.565, h: 0.125 }];

interface Bit { x: number; y: number; vx: number; vy: number; size: number; color: string; born: number; life: number; turn: number }
interface Flying { kind: ThingKind; x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; born: number; in: boolean }

export class KeeperScene {
  private readonly g: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private bits: Bit[] = [];
  private gone: Flying[] = [];
  private fistUntil = 0;
  private shakeUntil = 0;
  private netUntil = 0;
  private netAt = { x: 0.5, y: 0.5 };
  /** Where the gloves are drawn, a breath behind the finger; shares of the view. */
  gloves = { x: 0.5, y: 0.66 };

  constructor(private readonly canvas: HTMLCanvasElement, private readonly art: Art, private readonly calm: boolean) {
    this.g = canvas.getContext("2d")!;
    this.resize();
  }
  resize(): void {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || 1;
    this.h = this.canvas.clientHeight || 1;
    this.canvas.width = Math.round(this.w * ratio);
    this.canvas.height = Math.round(this.h * ratio);
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  get aspect(): number { return this.h / this.w; }

  save(shot: Shot, now: number): void {
    const x = shot.x * this.w, y = shot.y * this.h;
    this.fistUntil = now + 190;
    this.splash(shot.kind, x, y, now, 16);
    const side = Math.sign(shot.x - this.gloves.x) || (shot.id % 2 ? 1 : -1);
    this.gone.push({ kind: shot.kind, x, y, vx: side * this.w * (0.9 + (shot.id % 3) * 0.3), vy: -this.h * 0.75, size: SIZE[shot.kind] * this.w, turn: 0, spin: side * 9, born: now, in: false });
  }
  concede(shot: Shot, now: number): void {
    this.shakeUntil = this.calm ? 0 : now + 260;
    this.netUntil = now + 420;
    this.netAt = { x: shot.x, y: shot.y };
    this.gone.push({ kind: shot.kind, x: shot.x * this.w, y: shot.y * this.h, vx: 0, vy: 0, size: SIZE[shot.kind] * this.w, turn: 0, spin: 0, born: now, in: true });
  }
  private splash(kind: ThingKind, x: number, y: number, now: number, count: number): void {
    if (this.calm) return;
    const colors = JUICE[kind];
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + (i % 3) * 0.3, speed = this.w * (0.5 + (i % 4) * 0.24);
      this.bits.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - this.h * 0.12, size: this.w * (0.014 + (i % 3) * 0.008), color: colors[i % colors.length]!, born: now, life: 480 + (i % 4) * 90, turn: i });
    }
  }

  /** Before the shots are judged: what counts is where the gloves are seen. */
  follow(step: number, target: { x: number; y: number }): void {
    const k = 1 - Math.exp(-step / 34);
    this.gloves.x += (target.x - this.gloves.x) * k;
    this.gloves.y += (target.y - this.gloves.y) * k;
  }
  /** `at`: the round's own time, which shots are in the air follows from it. `target`: the finger. */
  draw(now: number, step: number, at: number, shots: readonly Shot[], target: { x: number; y: number }): void {
    const { g, w, h } = this;
    g.save();
    if (now < this.shakeUntil) { const k = (this.shakeUntil - now) / 260; g.translate(Math.sin(now / 13) * 9 * k, Math.cos(now / 11) * 7 * k); }
    this.cover(this.art.pitch, -8, -8, w + 16, h + 16);

    SPOTS.forEach((spot, i) => {
      const last = shots.reduce<Shot | null>((found, shot) => (shot.shooter === i && shot.at - 230 <= at ? shot : found), null);
      const since = last ? at - last.at : Infinity;
      const kicking = since < 260;
      const lean = since < 0 ? (since + 230) / 230 : 0;
      const hop = kicking ? Math.sin((Math.max(0, since) / 260) * Math.PI) * 0.01 : Math.abs(Math.sin(now / 430 + i * 2)) * 0.0035;
      this.stand(this.art[`${SHOOTERS[i]!}-${kicking ? "kick" : "stand"}`], spot.x * w, (spot.y - hop) * h, spot.h * h * (1 + lean * 0.06));
    });

    for (const shot of shots) {
      const progress = (at - shot.at) / shot.flight;
      if (progress < 0 || progress >= 1) continue;
      const spot = SPOTS[shot.shooter]!;
      const way = wayAt(progress), size = SIZE[shot.kind] * w * sizeAt(progress);
      const bend = Math.sin(way * Math.PI) * shot.bend * w;
      const x = (spot.x + (shot.x - spot.x) * way) * w + bend;
      const from = spot.y - 0.01;
      const y = (from + (shot.y - from) * way - Math.sin(progress * Math.PI) * 0.05) * h;
      // Its shadow runs along the ground: that is how the eye tells a high one from a low one.
      g.fillStyle = "rgb(3 16 31 / 0.28)";
      g.beginPath();
      g.ellipse(x, (from + (0.98 - from) * way) * h, size * 0.38, size * 0.1, 0, 0, Math.PI * 2);
      g.fill();
      if (shot.kind === "gold") this.glow(x, y, size);
      this.sprite(this.art[shot.kind], x, y, size, progress * TURNS[shot.kind] * Math.PI * 2 * (shot.id % 2 ? 1 : -1));
      // Where it is going, in its last third.
      if (progress > 0.62) this.ring(shot.x * w, shot.y * h, w * (0.1 + (1 - progress) * 0.3), (progress - 0.62) / 0.38, shot.kind === "cat");
    }

    if (now < this.netUntil) this.net((this.netUntil - now) / 420);
    this.gone = this.gone.filter((one) => now - one.born < (one.in ? 420 : 900));
    for (const one of this.gone) {
      const s = step / 1000, age = (now - one.born) / 420;
      one.vy += h * 2.6 * s; one.turn += one.spin * s;
      if (one.in) { g.globalAlpha = Math.max(0, 1 - age); this.sprite(this.art[one.kind], one.x, one.y, one.size * (1 - age * 0.35), 0); g.globalAlpha = 1; continue; }
      one.x += one.vx * s; one.y += one.vy * s;
      this.sprite(this.art[one.kind], one.x, one.y, one.size, one.turn);
    }
    this.bits = this.bits.filter((bit) => now - bit.born < bit.life);
    for (const bit of this.bits) {
      const s = step / 1000;
      bit.vy += h * 1.9 * s; bit.x += bit.vx * s; bit.y += bit.vy * s;
      g.globalAlpha = 1 - ((now - bit.born) / bit.life) ** 2;
      g.fillStyle = bit.color;
      g.save(); g.translate(bit.x, bit.y); g.rotate(bit.turn + (now - bit.born) / 120); g.fillRect(-bit.size / 2, -bit.size / 2, bit.size, bit.size * 0.7); g.restore();
    }
    g.globalAlpha = 1;

    const fist = now < this.fistUntil;
    const gx = this.gloves.x * w, gy = this.gloves.y * h, size = w * (fist ? 0.25 : 0.27), apart = w * (fist ? 0.085 : 0.115);
    const tilt = (target.x - this.gloves.x) * 1.4;
    const glove = this.art[fist ? "glove-fist" : "glove-open"];
    this.sprite(glove, gx - apart, gy, size, -0.16 + tilt);
    this.sprite(glove, gx + apart, gy, size, 0.16 + tilt, true);
    g.restore();
  }

  private cover(image: HTMLImageElement, x: number, y: number, w: number, h: number): void {
    if (!image.naturalWidth) { this.g.fillStyle = "#0d3b24"; this.g.fillRect(x, y, w, h); return; }
    const k = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = image.naturalWidth * k, ih = image.naturalHeight * k;
    this.g.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  private sprite(image: HTMLImageElement, x: number, y: number, size: number, turn: number, mirrored = false): void {
    const { g } = this;
    g.save(); g.translate(x, y); g.rotate(turn); if (mirrored) g.scale(-1, 1);
    if (image.naturalWidth) g.drawImage(image, -size / 2, -size / 2, size, size);
    else { g.fillStyle = "#fdeec2"; g.beginPath(); g.arc(0, 0, size / 3, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  private stand(image: HTMLImageElement, x: number, y: number, height: number): void {
    if (!image.naturalWidth) return;
    const { g } = this;
    g.fillStyle = "rgb(3 16 31 / 0.3)";
    g.beginPath(); g.ellipse(x, y, height * 0.24, height * 0.05, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(image, x - height / 2, y - height * 0.955, height, height);
  }
  private glow(x: number, y: number, size: number): void {
    this.g.fillStyle = "rgb(255 229 0 / 0.22)";
    this.g.beginPath(); this.g.arc(x, y, size * 0.72, 0, Math.PI * 2); this.g.fill();
  }
  private ring(x: number, y: number, radius: number, alpha: number, cat: boolean): void {
    const { g } = this;
    g.globalAlpha = alpha * 0.9;
    g.strokeStyle = cat ? "#ff7d80" : "#ffe500"; g.lineWidth = 3;
    g.setLineDash(cat ? [7, 7] : []);
    g.beginPath(); g.arc(x, y, radius, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1;
  }
  /** A goal: the net bulges around it. */
  private net(k: number): void {
    const { g, w, h } = this;
    const cx = this.netAt.x * w, cy = this.netAt.y * h, mesh = w / 11;
    g.globalAlpha = 0.55 * k; g.strokeStyle = "#fdeec2"; g.lineWidth = 1.6;
    const pull = (x: number, y: number) => { const d = Math.hypot(x - cx, y - cy), m = Math.exp(-((d / (w * 0.28)) ** 2)) * 0.45 * k; return [x + (cx - x) * m, y + (cy - y) * m] as const; };
    for (let x = 0; x <= w + mesh; x += mesh) { g.beginPath(); for (let y = 0; y <= h; y += 18) g.lineTo(...pull(x, y)); g.stroke(); }
    for (let y = 0; y <= h + mesh; y += mesh) { g.beginPath(); for (let x = 0; x <= w; x += 18) g.lineTo(...pull(x, y)); g.stroke(); }
    g.globalAlpha = 1;
  }
}
