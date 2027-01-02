import type { Face, ToyClub } from "./clubs";
import { BALL, bootAt, facing, goalHeight, HEAD, headAt, headSize, PITCH, SIDES, SLIPPER_FLIGHT_MS, swingOf, WIDTH, type ItemKind, type Match, type Side } from "./headRules";

/** The drawing of head football: one canvas, seen from the side. Knows nothing of cups, points or buttons. */
export const ART = "/assets/head-toy/";
const THINGS = "/assets/keeper-toy/";
export type Mood = "ready" | "joy" | "hit";
export const headPicture = (face: Face, mood: Mood) => `${ART}head-${face}-${mood}.webp`;
const ITEM_PICTURE: Record<ItemKind, string> = { tea: `${THINGS}teapot.webp`, simit: `${THINGS}simit.webp`, slipper: `${THINGS}slipper.webp`, melon: `${THINGS}watermelon.webp` };
/** The turf the view shows below the grass line. */
const TURF = 1.05;
/** Where the grass begins in the backdrop, as a share of its height. */
const GROUND_IN_PICTURE = 0.8;

export interface Team { club: ToyClub; face: Face }
interface Bit { x: number; y: number; vx: number; vy: number; size: number; color: string; born: number; life: number; turn: number }
interface Ring { x: number; y: number; born: number; color: string }

export class HeadScene {
  private readonly g: CanvasRenderingContext2D;
  private readonly pictures = new Map<string, HTMLImageElement>();
  private readonly boots = new Map<string, HTMLCanvasElement>();
  private w = 1;
  private h = 1;
  /** Pixels for one unit, and where unit 0 lies. */
  private k = 1;
  private left = 0;
  /** The pitch of the match on show, in units. */
  private width: number = WIDTH.wide;
  private ground = 0;
  /** Backdrop and lines never move: painted once per size, then laid down whole. Kinder to a slow board. */
  private still: HTMLCanvasElement | null = null;
  private bits: Bit[] = [];
  private rings: Ring[] = [];
  private trail: Array<{ x: number; y: number }> = [];
  private shakeUntil = 0;
  private net: { side: Side; until: number } | null = null;

  /** `taken`: how much of the view's top the scoreboard covers; the ball never goes there. */
  constructor(private readonly canvas: HTMLCanvasElement, private readonly calm: boolean, private readonly taken: () => number = () => 0) {
    this.g = canvas.getContext("2d")!;
    for (const src of [`${ART}stadium.webp`, `${ART}boot.webp`, `${THINGS}ball.webp`, ...Object.values(ITEM_PICTURE)]) this.picture(src);
    this.resize();
  }
  resize(): void {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || 1;
    this.h = this.canvas.clientHeight || 1;
    this.canvas.width = Math.round(this.w * ratio);
    this.canvas.height = Math.round(this.h * ratio);
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.fit();
  }
  private fit(): void {
    this.still = null;
    this.k = Math.min(this.w / this.width, (this.h - this.taken()) / (PITCH.ceiling + TURF));
    this.left = (this.w - this.width * this.k) / 2;
    this.ground = this.h - TURF * this.k;
  }
  /** Asked for once; drawn from the moment it is here. */
  private picture(src: string): HTMLImageElement | null {
    let image = this.pictures.get(src);
    if (!image) { image = new Image(); image.src = src; this.pictures.set(src, image); }
    return image.complete && image.naturalWidth > 0 ? image : null;
  }
  /** The heads of both teams, before the match needs them. */
  ready(teams: Record<Side, Team>): void { for (const side of SIDES) for (const mood of ["ready", "joy", "hit"] as const) this.picture(headPicture(teams[side].face, mood)); }
  private x(units: number): number { return this.left + units * this.k; }
  private y(units: number): number { return this.ground - units * this.k; }

  goal(side: Side, teams: Record<Side, Team>, now: number): void {
    this.net = { side: side === "left" ? "right" : "left", until: now + 900 };
    if (this.calm) return;
    this.shakeUntil = now + 320;
    const { a, b } = teams[side].club, colors = [a, b, "#ffe500", "#ffffff"];
    for (let i = 0; i < 70; i += 1) {
      const fromLeft = i % 2 === 0, far = Math.random();
      this.bits.push({ x: this.w * (fromLeft ? 0.02 : 0.98), y: this.h * 0.55, vx: (fromLeft ? 1 : -1) * this.w * (0.08 + far * 0.55), vy: -this.h * (0.4 + Math.random() * 0.75), size: this.k * (0.16 + (i % 3) * 0.06), color: colors[i % 4]!, born: now, life: 1300 + Math.random() * 600, turn: i });
    }
  }
  burst(x: number, y: number, color: string, now: number): void { if (!this.calm) this.rings.push({ x, y, born: now, color }); }

  draw(now: number, step: number, match: Match, teams: Record<Side, Team>, moods: Record<Side, Mood>): void {
    if (match.width !== this.width) { this.width = match.width; this.fit(); }
    const { g, h, k } = this;
    g.save();
    if (now < this.shakeUntil) { const s = (this.shakeUntil - now) / 320; g.translate(Math.sin(now / 13) * 8 * s, Math.cos(now / 11) * 6 * s); }
    this.floor();
    for (const side of SIDES) this.goalBack(match, side, now);
    if (match.item) this.item(match, now);
    for (const side of SIDES) this.player(match, side, teams[side], moods[side], now);
    this.ball(match);
    if (match.gust > 0) this.wind(match, now);
    for (const side of SIDES) { this.goalFront(match, side); this.slipper(match, side); }

    this.rings = this.rings.filter((ring) => now - ring.born < 260);
    for (const ring of this.rings) {
      const age = (now - ring.born) / 260;
      g.globalAlpha = 1 - age; g.strokeStyle = ring.color; g.lineWidth = k * 0.1;
      g.beginPath(); g.arc(this.x(ring.x), this.y(ring.y), k * (0.45 + age * 0.9), 0, Math.PI * 2); g.stroke();
    }
    this.bits = this.bits.filter((bit) => now - bit.born < bit.life);
    for (const bit of this.bits) {
      const s = step / 1000;
      bit.vy += h * 1.1 * s; bit.x += bit.vx * s; bit.y += bit.vy * s;
      g.globalAlpha = 1 - ((now - bit.born) / bit.life) ** 3; g.fillStyle = bit.color;
      g.save(); g.translate(bit.x, bit.y); g.rotate(bit.turn + (now - bit.born) / 130); g.fillRect(-bit.size / 2, -bit.size / 3, bit.size, bit.size * 0.66); g.restore();
    }
    g.globalAlpha = 1;
    g.restore();
  }

  private floor(): void {
    const { g, w, h } = this, ratio = this.canvas.width / w;
    if (!this.still && this.picture(`${ART}stadium.webp`)) {
      const still = document.createElement("canvas"), paint = still.getContext("2d");
      still.width = Math.round((w + 20) * ratio); still.height = Math.round((h + 20) * ratio);
      if (paint) { paint.scale(ratio, ratio); paint.translate(10, 10); this.backdrop(paint); this.lines(paint); this.still = still; }
    }
    if (this.still) g.drawImage(this.still, -10, -10, w + 20, h + 20); else { this.backdrop(g); this.lines(g); }
  }
  private backdrop(g: CanvasRenderingContext2D): void {
    const { w, h } = this, image = this.picture(`${ART}stadium.webp`);
    g.fillStyle = "#051a32"; g.fillRect(-10, -10, w + 20, h + 20);
    if (!image) { g.fillStyle = "#2f9a2a"; g.fillRect(-10, this.ground, w + 20, h); return; }
    // Its grass edge lies on the grass of the game, a little behind the players; what is missing above is sky.
    const edge = this.ground - this.k * 0.55;
    const size = Math.max((w + 20) / image.naturalWidth, edge / (image.naturalHeight * GROUND_IN_PICTURE) * 0.9), iw = image.naturalWidth * size, ih = image.naturalHeight * size;
    const top = edge - ih * GROUND_IN_PICTURE;
    if (top > 0) { g.fillStyle = "#051a32"; g.fillRect(-10, -10, w + 20, top + 12); }
    g.drawImage(image, (w - iw) / 2, top, iw, ih);
    if (top + ih < h + 10) { g.fillStyle = "#2c8f2b"; g.fillRect(-10, top + ih - 1, w + 20, h - top - ih + 12); }
    g.fillStyle = "rgb(3 16 31 / 0.22)"; g.fillRect(-10, -10, w + 20, edge + 10);
  }
  private lines(g: CanvasRenderingContext2D): void {
    const { k } = this, y = this.y(-0.02);
    g.strokeStyle = "rgb(255 255 255 / 0.75)"; g.lineWidth = Math.max(2, k * 0.07);
    g.beginPath(); g.moveTo(this.x(0), y + k * 0.34); g.lineTo(this.x(this.width), y + k * 0.34); g.stroke();
    g.beginPath(); g.ellipse(this.x(this.width / 2), y + k * 0.1, k * 1.9, k * 0.24, 0, 0, Math.PI * 2); g.stroke();
  }
  private goalBack(match: Match, side: Side, now: number): void {
    const { g, k } = this, height = goalHeight(match), at = (x: number) => this.x(side === "left" ? x : this.width - x);
    const pull = this.net?.side === side && now < this.net.until ? Math.sin(((this.net.until - now) / 900) * Math.PI * 5) * 0.16 * ((this.net.until - now) / 900) : 0;
    const back = -0.05 - pull, front = PITCH.goalDepth, top = height + PITCH.roofRise;
    g.fillStyle = "rgb(253 238 194 / 0.1)";
    g.beginPath(); g.moveTo(at(back), this.y(0)); g.lineTo(at(back), this.y(top)); g.lineTo(at(front), this.y(height)); g.lineTo(at(front), this.y(0)); g.closePath(); g.fill();
    g.strokeStyle = "rgb(255 255 255 / 0.5)"; g.lineWidth = Math.max(1, k * 0.03);
    g.beginPath();
    for (let i = 0; i <= 5; i += 1) { const x = back + ((front - back) * i) / 5, roof = top + ((height - top) * i) / 5; g.moveTo(at(x), this.y(0)); g.lineTo(at(x - pull * Math.sin(i)), this.y(roof)); }
    for (let i = 1; i < 9; i += 1) { const y = (top * i) / 9; if (y < height) { g.moveTo(at(back), this.y(y)); g.lineTo(at(front), this.y(y * (height / top))); } }
    g.stroke();
  }
  private goalFront(match: Match, side: Side): void {
    const { g, k } = this, height = goalHeight(match), at = (x: number) => this.x(side === "left" ? x : this.width - x);
    g.lineCap = "round"; g.lineJoin = "round";
    for (const [color, width] of [["#03101f", 0.3], [match.golden ? "#ffe500" : "#ffffff", 0.19]] as const) {
      g.strokeStyle = color; g.lineWidth = k * width;
      g.beginPath(); g.moveTo(at(-0.05), this.y(height + PITCH.roofRise)); g.lineTo(at(PITCH.goalDepth), this.y(height)); g.lineTo(at(PITCH.goalDepth), this.y(-0.1)); g.stroke();
    }
    g.lineCap = "butt";
  }

  private shadow(x: number, height: number, size: number): void {
    const { g, k } = this, far = Math.min(1, height / 6);
    g.fillStyle = `rgb(3 16 31 / ${0.42 - far * 0.26})`;
    g.beginPath(); g.ellipse(this.x(x), this.y(-0.04), k * size * (1 - far * 0.35), k * size * 0.2, 0, 0, Math.PI * 2); g.fill();
  }
  private bootIn(color: string): HTMLCanvasElement | null {
    const done = this.boots.get(color);
    if (done) return done;
    const image = this.picture(`${ART}boot.webp`);
    if (!image) return null;
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const g = canvas.getContext("2d")!;
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = "multiply"; g.fillStyle = color; g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = "destination-in"; g.drawImage(image, 0, 0);
    this.boots.set(color, canvas);
    return canvas;
  }
  private player(match: Match, side: Side, team: Team, mood: Mood, now: number): void {
    const { g, k } = this, player = match.players[side], way = facing(side), head = headAt(player), size = headSize(player);
    const run = Math.abs(player.vx) > 0.8 && player.y <= 0, bob = this.calm ? 0 : run ? Math.abs(Math.sin(now / 75)) * 0.08 : Math.sin(now / 380 + (side === "left" ? 0 : 1.7)) * 0.025;
    const face: Mood = player.dizzy > 0 ? "hit" : mood;
    this.shadow(player.x, player.y, 0.95 * (size / HEAD));
    if (player.tea > 0 && !this.calm) {
      g.fillStyle = "rgb(255 255 255 / 0.28)";
      for (let i = 1; i <= 3; i += 1) { g.beginPath(); g.ellipse(this.x(player.x - Math.sign(player.vx || way) * (0.7 + i * 0.35)), this.y(head.y - 0.5 + i * 0.3), k * 0.4, k * 0.06, 0, 0, Math.PI * 2); g.fill(); }
    }
    this.scarf(player.x, head.y - size * 0.8 + bob, size, way, team.club, player.vx, now);
    const image = this.picture(headPicture(team.face, face));
    g.save(); g.translate(this.x(player.x), this.y(head.y + bob)); g.scale(way, 1);
    g.rotate(player.dizzy > 0 && !this.calm ? Math.sin(now / 70) * 0.16 : (player.vx * way) * 0.012 - (player.y > 0 ? player.vy * 0.008 : 0));
    if (image) { const k2 = (k * size * 2.24) / Math.max(image.naturalWidth, image.naturalHeight), iw = image.naturalWidth * k2, ih = image.naturalHeight * k2; g.drawImage(image, -iw / 2, -ih / 2, iw, ih); }
    else { g.fillStyle = "#f3c9a0"; g.beginPath(); g.arc(0, 0, k * size, 0, Math.PI * 2); g.fill(); }
    g.restore();
    // The boot: small steps while running, a full swing for a kick.
    const boot = bootAt(player, side), swing = swingOf(player), stride = run && swing === 0 && !this.calm ? Math.sin(now / 75) * 0.24 : 0;
    const shoe = this.bootIn(team.club.a === "#16181c" ? "#3b3f47" : team.club.a);
    g.save(); g.translate(this.x(boot.x + stride), this.y(boot.y + Math.abs(stride) * 0.3)); g.scale(way, 1); g.rotate(-swing * 0.95);
    if (shoe) { const width = k * 1.5, height = (width * shoe.height) / shoe.width; g.drawImage(shoe, -width * 0.5, -height * 0.62, width, height); }
    else { g.fillStyle = team.club.a; g.beginPath(); g.ellipse(0, 0, k * 0.55, k * 0.26, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
    if (player.dizzy > 0) this.stars(player.x, head.y + size + 0.25, now);
  }
  /** A fan's scarf in the club's two colours: it says who plays, without a crest. */
  private scarf(x: number, y: number, size: number, way: number, { a, b }: ToyClub, speed: number, now: number): void {
    const { g, k } = this, s = (size / HEAD) * k;
    g.save(); g.translate(this.x(x), this.y(y)); g.scale(way, 1);
    const wave = this.calm ? 0 : Math.sin(now / 120) * 0.05, trail = Math.max(-0.2, Math.min(0.75, speed * way * 0.09)) + wave;
    const band = (points: ReadonlyArray<readonly [number, number]>, color: string) => { g.fillStyle = color; g.beginPath(); points.forEach(([px, py], i) => (i ? g.lineTo(px * s, py * s) : g.moveTo(px * s, py * s))); g.closePath(); g.fill(); };
    // The loose end, behind.
    for (let i = 0; i < 5; i += 1) {
      const t = i / 5, u = (i + 1) / 5, at = (v: number, low: boolean) => [-0.42 - v * (0.38 + trail), (low ? 0.2 : -0.08) + v * (0.62 - trail * 0.6)] as const;
      band([at(t, false), at(u, false), at(u, true), at(t, true)], i % 2 ? b : a);
    }
    for (let i = 0; i < 6; i += 1) {
      const t = -0.66 + (i * 1.32) / 6, u = t + 1.32 / 6, dip = (v: number) => 0.16 * (1 - (v / 0.66) ** 2);
      band([[t, -0.1 + dip(t)], [u, -0.1 + dip(u)], [u, 0.17 + dip(u)], [t, 0.17 + dip(t)]], i % 2 ? b : a);
    }
    g.restore();
  }
  private stars(x: number, y: number, now: number): void {
    const { g, k } = this;
    g.fillStyle = "#ffe500";
    for (let i = 0; i < 4; i += 1) {
      const a = now / 260 + (i * Math.PI) / 2, px = this.x(x) + Math.cos(a) * k * 0.75, py = this.y(y) + Math.sin(a) * k * 0.2, r = k * 0.16;
      g.beginPath(); for (let j = 0; j < 10; j += 1) { const q = (j * Math.PI) / 5 - Math.PI / 2, l = j % 2 ? r * 0.45 : r; g.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l); } g.closePath(); g.fill();
    }
  }
  private ball(match: Match): void {
    const { g, k } = this, { ball } = match, melon = ball.melon > 0, speed = Math.hypot(ball.vx, ball.vy);
    this.trail = match.phase === "play" && speed > 9 && !this.calm ? [...this.trail.slice(-7), { x: ball.x, y: ball.y }] : this.trail.slice(1);
    this.trail.forEach((one, i) => { g.fillStyle = `rgb(255 255 255 / ${0.05 + i * 0.035})`; g.beginPath(); g.arc(this.x(one.x), this.y(one.y), k * BALL * (0.45 + i * 0.07), 0, Math.PI * 2); g.fill(); });
    this.shadow(ball.x, ball.y, 0.5);
    const image = this.picture(melon ? ITEM_PICTURE.melon : `${THINGS}ball.webp`), size = k * BALL * (melon ? 2.75 : 2.3);
    g.save(); g.translate(this.x(ball.x), this.y(ball.y)); g.rotate(ball.turn);
    if (image) g.drawImage(image, -size / 2, -size / 2, size, size);
    else { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(0, 0, k * BALL, 0, Math.PI * 2); g.fill(); }
    g.restore();
    // Above the view: an arrow says where it comes down.
    if (this.y(ball.y) < -k * 0.2) { g.fillStyle = "#ffe500"; const x = this.x(ball.x), r = k * 0.28; g.beginPath(); g.moveTo(x, 6); g.lineTo(x + r, 6 + r * 1.3); g.lineTo(x - r, 6 + r * 1.3); g.closePath(); g.fill(); }
  }
  private wind(match: Match, now: number): void {
    const { g, k } = this, way = match.wind, long = this.width + 4;
    g.strokeStyle = "rgb(255 255 255 / 0.6)"; g.lineWidth = k * 0.07; g.lineCap = "round";
    for (let i = 0; i < 9; i += 1) {
      const at = this.calm ? (i * 2.3) % long : (((i * 3.7 + now / 45) % long) + long) % long, x = way > 0 ? at - 2 : this.width + 2 - at, y = 1.4 + (i * 1.9) % 5.6;
      g.beginPath(); g.moveTo(this.x(x - way * (1 + (i % 3) * 0.5)), this.y(y)); g.quadraticCurveTo(this.x(x - way * 0.4), this.y(y + 0.22), this.x(x), this.y(y)); g.stroke();
    }
    g.lineCap = "butt";
  }
  private item(match: Match, now: number): void {
    const { g, k } = this, item = match.item!, float = this.calm ? 0 : Math.sin(now / 300) * 0.12;
    // About to go: it blinks.
    if (item.left < 1600 && !this.calm && Math.floor(item.left / 160) % 2) return;
    const x = this.x(item.x), y = this.y(item.y + float);
    g.fillStyle = "rgb(255 229 0 / 0.9)"; g.beginPath(); g.arc(x, y, k * 0.68, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#051a32"; g.beginPath(); g.arc(x, y, k * 0.58, 0, Math.PI * 2); g.fill();
    const image = this.picture(ITEM_PICTURE[item.kind]);
    if (image) g.drawImage(image, x - k * 0.52, y - k * 0.52, k * 1.04, k * 1.04);
  }
  /** Thrown from the other side, over the pitch, onto this player's head. */
  private slipper(match: Match, side: Side): void {
    const player = match.players[side];
    if (player.incoming <= 0) return;
    const { g, k } = this, image = this.picture(ITEM_PICTURE.slipper), t = 1 - player.incoming / SLIPPER_FLIGHT_MS;
    const from = match.players[side === "left" ? "right" : "left"], to = headAt(player), x = from.x + (to.x - from.x) * t, y = 2.4 + (to.y + 0.6 - 2.4) * t + Math.sin(t * Math.PI) * 1.6;
    if (!image) return;
    g.save(); g.translate(this.x(x), this.y(y)); g.rotate(t * 11); g.drawImage(image, -k * 0.75, -k * 0.75, k * 1.5, k * 1.5); g.restore();
  }
}
