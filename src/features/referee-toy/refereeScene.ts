import type { Call, Scene, Team } from "./refereeRules";
import { BALL, FRONT, LINE_WIDTH, LINE_X, playOf, SIZE, stageAt, type Body, type Figure } from "./refereeStage";

/** The drawing of the referee toy: one canvas, seen from the side. Knows nothing of marks or time limits. */
export const ART = "/assets/referee-toy/";
const TEAMS = ["run-a", "run-b", "kick", "fall", "down", "slide", "arms-back", "arm-out", "shirt-off", "dance"] as const;
const OTHERS = ["keeper", "granny-ball", "granny-walk", "cat-run", "cat-ball", "whistle-hand", "yellow-card"] as const;
const inTeam = new Set<string>(TEAMS);
const fileOf = (figure: Figure, team?: Team) => (inTeam.has(figure) && team === "blue" ? `${figure}-blue` : figure);
type Art = Map<string, HTMLImageElement>;

/** A picture must come, or fail, within this time. */
const PATIENCE_MS = 12_000;
const late = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error("late")), PATIENCE_MS));

/** `wanted`: false once the game is closed, then nothing more is asked for. */
export async function loadArt(wide: boolean, wanted: () => boolean = () => true): Promise<Art> {
  const names = [...TEAMS, ...TEAMS.map((name) => `${name}-blue`), ...OTHERS];
  const files: Array<[string, string]> = [["side", `${ART}${wide ? "side-wide" : "side"}.webp`], ["ball", "/assets/keeper-toy/ball.webp"], ...names.map((name): [string, string] => [name, `${ART}${name}.webp`])];
  const art: Art = new Map();
  // All of them, or no match: nobody can judge a player who is not there.
  await Promise.all(files.map(async ([name, src]) => {
    const image = new Image();
    image.src = src;
    await Promise.race([image.decode(), late()]).catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1_200));
      if (!wanted()) throw new Error("closed");
      image.src = `${src}?again`;
      await Promise.race([image.decode(), late()]);
    });
    art.set(name, image);
  }));
  return art;
}

/** Where the grass begins in the background picture, from its top. */
const HORIZON = { side: 0.58, wide: 0.6 };
/** How close the video goes at most; on a low screen less, so that the heads stay in it. */
const ZOOM = { from: 1.25, to: 1.75, tall: 1.55 };
const DEEP = 0.17;

export interface View {
  t: number;
  /** 0: the whole scene, 1: the video's close look. */
  close: number;
  /** The lines that show what was decisive. */
  lines: boolean;
  /** The referee's own arm, 0 to 1 up. */
  arm: { call: Call; up: number } | null;
}

export class RefereeScene {
  private readonly g: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private unit = 1;
  private ground = 1;
  private middle = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly art: Art, private readonly wide: boolean) {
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
  /** As large as the scene allows; the people of the crowd keep their size. */
  private frame(middle: number, span: number): void {
    this.unit = Math.min(this.w / span, this.h / 1.95);
    this.ground = Math.min(this.h * 0.87, this.h * 0.57 + this.unit * 0.72);
    this.middle = this.w / span <= this.h / 1.95 ? middle : 0;
  }
  private x(x: number): number { return this.w / 2 + (x - this.middle) * this.unit; }
  private y(y: number, z = 0): number { return this.ground - (y + z * DEEP) * this.unit; }

  draw(scene: Scene, { t, close, lines, arm }: View): void {
    const { g, w, h } = this;
    const { focus, middle, span } = playOf(scene);
    this.frame(middle, span);
    g.save();
    if (close > 0) {
      const zoom = 1 + (Math.min(ZOOM.to, Math.max(ZOOM.from, h / (this.unit * ZOOM.tall))) - 1) * close, fx = this.x(focus.x), fy = this.y(focus.y);
      // Never past the edge of the picture.
      const inside = (at: number, size: number) => Math.min(0, Math.max(size - size * zoom, at));
      g.translate(inside(fx + (w / 2 - fx) * close - fx * zoom, w), inside(fy + (h * 0.64 - fy) * close - fy * zoom, h));
      g.scale(zoom, zoom);
    }
    this.back();
    if (scene.kind === "line") this.goal();
    if (scene.kind === "tackle" || scene.kind === "hand") this.box();
    const stage = stageAt(scene, t);
    const bodies = stage.bodies.map((body, i) => ({ body, i })).sort((a, b) => b.body.z - a.body.z || a.i - b.i).map(({ body }) => body);
    for (const body of bodies) this.shadow(body.x, body.z, SIZE[body.figure][0] * 0.42);
    const ball = stage.ball;
    if (ball) this.shadow(ball.x, ball.z, BALL * 1.1);
    // The ball lies before everybody who is not nearer to the viewer than it.
    let rest = ball;
    for (const body of bodies) {
      if (rest && body.z < rest.z) { this.ball(rest.x, rest.y, rest.z, rest.turn); rest = null; }
      this.body(body);
    }
    if (rest) this.ball(rest.x, rest.y, rest.z, rest.turn);
    if (lines) this.lines(scene, ball);
    g.restore();
    if (arm) this.arm(arm.call, arm.up);
  }

  private back(): void {
    const { g, w, h } = this;
    const image = this.art.get("side"), at = this.wide ? HORIZON.wide : HORIZON.side, line = this.ground - this.unit * 0.74;
    g.fillStyle = "#051a32"; g.fillRect(-w, -h, w * 3, h * 2);
    if (image?.naturalWidth) {
      const k = Math.max(w * 1.02 / image.naturalWidth, line / (image.naturalHeight * at)), iw = image.naturalWidth * k, ih = image.naturalHeight * k;
      g.drawImage(image, (w - iw) / 2, line - ih * at, iw, ih);
      // More grass below where the picture ends: its last rows, drawn out.
      const end = line - ih * at + ih;
      if (end < h) g.drawImage(image, 0, image.naturalHeight - 3, image.naturalWidth, 2, (w - iw) / 2, end - 1, iw, h - end + 2);
    } else { g.fillStyle = "#38a81a"; g.fillRect(-w, line, w * 3, h * 2); }
    // The street steps back behind the match.
    g.fillStyle = "rgb(5 26 50 / 0.38)"; g.fillRect(-w, -h, w * 3, h + line);
  }
  /** The edge line of the penalty area runs behind: everything before it is inside. */
  private box(): void {
    const { g, w } = this;
    g.fillStyle = "#fdeec2";
    g.fillRect(-w, this.y(0, 3.4), w * 3, Math.max(3, this.unit * 0.03));
  }
  /** The goal cut open along its middle: the far post on the line, the net behind it. */
  private goal(): void {
    const { g, unit } = this;
    const left = this.x(LINE_X - LINE_WIDTH), width = LINE_WIDTH * unit, top = this.y(1.38, 1.6), foot = this.y(0, 1.6), deep = this.x(LINE_X + 1);
    g.fillStyle = "#fdeec2";
    g.fillRect(left, this.y(0, 1.7), width, this.y(0, -1.2) - this.y(0, 1.7));
    g.strokeStyle = "rgb(253 238 194 / 0.5)"; g.lineWidth = Math.max(1, unit * 0.008);
    g.beginPath();
    for (let i = 1; i <= 10; i += 1) { const x = left + width + ((deep - left - width) * i) / 10; g.moveTo(x, top + (foot - top) * 0.35 * (i / 10) ** 2); g.lineTo(x, foot); }
    for (let i = 0; i <= 9; i += 1) { const y = foot + ((top - foot) * i) / 9; g.moveTo(left, y); g.lineTo(deep, Math.min(foot, y + (foot - top) * 0.35 * (i / 9))); }
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(left, top, width, foot - top);
    g.fillRect(left - unit * 0.01, top - width * 0.5, width + unit * 0.02, width);
  }

  private shadow(x: number, z: number, half: number): void {
    const { g, unit } = this;
    g.fillStyle = "rgb(3 16 31 / 0.25)";
    g.beginPath(); g.ellipse(this.x(x), this.y(0, z), half * unit, half * unit * 0.16, 0, 0, Math.PI * 2); g.fill();
  }
  private body({ figure, team, x, y, z, left, turn = 0 }: Body): void {
    const image = this.art.get(fileOf(figure, team));
    if (!image?.naturalWidth) return;
    const { g, unit } = this, [width, height] = SIZE[figure], k = unit * (1 - z * 0.05);
    g.save();
    g.translate(this.x(x), this.y(y, z) - (height * k) / 2);
    g.rotate(turn);
    if (left) g.scale(-1, 1);
    g.drawImage(image, (-width * k) / 2, (-height * k) / 2, width * k, height * k);
    g.restore();
  }
  private ball(x: number, y: number, z: number, turn: number): void {
    const { g, unit } = this, image = this.art.get("ball"), r = BALL * unit;
    g.save(); g.translate(this.x(x), this.y(y, z)); g.rotate(turn);
    // The picture has a small margin around the ball.
    if (image?.naturalWidth) g.drawImage(image, -r * 1.04, -r * 1.04, r * 2.08, r * 2.08);
    else { g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  private upright(x: number, color: string, from: number, to: number): void {
    const { g, unit } = this;
    g.strokeStyle = color; g.lineWidth = Math.max(2, unit * 0.014);
    g.beginPath(); g.moveTo(this.x(x), this.y(0, from)); g.lineTo(this.x(x), this.y(to, from)); g.stroke();
  }
  private lines(scene: Scene, ball: { x: number; y: number; z: number } | null): void {
    const { g, unit } = this;
    if (scene.kind === "offside") {
      // Both stand at their foremost point; the drawing makes the one further away a little smaller.
      const { bodies } = stageAt(scene, playOf(scene).key), last = bodies[0]!, man = bodies[2]!;
      const a = last.x + FRONT * (1 - last.z * 0.05), b = man.x + FRONT;
      g.fillStyle = b > a ? "rgb(220 62 65 / 0.35)" : "rgb(255 255 255 / 0.18)";
      g.fillRect(this.x(Math.min(a, b)), this.y(1.35), Math.abs(b - a) * unit, this.y(0, -0.5) - this.y(1.35));
      g.strokeStyle = "#1645ff"; g.lineWidth = Math.max(3, unit * 0.022);
      g.beginPath(); g.moveTo(this.x(a), this.y(1.35)); g.lineTo(this.x(a), this.y(0, -0.5)); g.stroke();
      g.strokeStyle = "#ffe500";
      g.beginPath(); g.moveTo(this.x(b), this.y(1.35)); g.lineTo(this.x(b), this.y(0, -0.5)); g.stroke();
      return;
    }
    if (scene.kind === "line" && ball) {
      g.setLineDash([unit * 0.05, unit * 0.04]);
      this.upright(LINE_X, "#ffe500", -0.6, 1.1);
      g.setLineDash([]);
    }
    const spot = scene.kind === "tackle" ? (scene.meets === "ball" ? ball : { x: playOf(scene).focus.x - 0.15 + (scene.meets === "none" ? 0.12 + scene.gap / 2 : 0), y: 0.14, z: 0 }) : scene.kind === "hand" || scene.kind === "line" ? ball : null;
    if (!spot) return;
    const r = unit * (scene.kind === "tackle" && scene.meets === "none" ? 0.05 + scene.gap / 2 : scene.kind === "line" ? BALL * 1.12 : 0.19);
    g.strokeStyle = "#ffe500"; g.lineWidth = Math.max(3, unit * 0.022);
    g.beginPath(); g.arc(this.x(spot.x), this.y(spot.y, spot.z), r, 0, Math.PI * 2); g.stroke();
  }

  /** His own arm from below: the card, or the whistle. */
  private arm(call: Call, up: number): void {
    const image = this.art.get(call === "card" || call === "dive" ? "yellow-card" : "whistle-hand");
    if (!image?.naturalWidth || up <= 0) return;
    const { g, w, h } = this, height = Math.min(h * 0.5, w * 0.62), width = (height * image.naturalWidth) / image.naturalHeight;
    g.drawImage(image, Math.min(w * 0.8, w / 2 + this.unit * 1.2) - width / 2, h - height * 0.94 * up, width, height);
  }
}
