/** Football Chess engine types. Squares are (file 0–8, row 0–10); row 0 is the home side's goal line. */

export type Role = "GK" | "DF" | "PM" | "WG" | "ST";
export type Side = 0 | 1;
export type SetPieceKind = "ko" | "corner" | "free" | "throw" | "pen" | "gk";
export type FormationId = "balanced" | "fortress" | "counter" | "control" | "pair" | "allout";

export interface Formation {
  id: FormationId;
  name: string;
  shape: string;
  /** The six outfield roles, in squad order (index k is player k + 1 of the side). */
  roles: Role[];
  /** Start squares [file, row from your own goal line]. */
  pos: Array<[number, number]>;
  nums: number[];
}

/** One side's line-up as the match uses it. */
export interface Lineup {
  id: FormationId;
  roles: Role[];
  pos: Array<[number, number]>;
  nums: number[];
}

/** Both squads: shared by every state of one match (never mutated after the kick-off). */
export interface Squads {
  type: Role[];
  nums: number[];
  form: [Lineup, Lineup];
}

export interface SetPiece {
  t: SetPieceKind;
  i: number;
}

export interface MatchState {
  pf: Int8Array;
  pr: Int8Array;
  grid: Int8Array;
  alive: number;
  yel: number;
  down: number;
  /** Players who have used their dribble this round (bit mask). */
  drb: number;
  /** Ball holder, or -1 for a loose ball at (bf, br). */
  bh: number;
  bf: number;
  br: number;
  rs: SetPiece | null;
  turn: number;
  ply: number;
  sc: [number, number];
  half: number;
  kick: number;
  goal: number;
  /** The ball winner who can't be tackled straight back. */
  prot: number;
  /** Each side's answer time this round (s). */
  tA: number[];
  sq: Squads;
}

export interface Volley {
  gf: number;
  lv: number;
}

interface MoveBase {
  i: number;
  /** Search scratch: move ordering and the last search value. */
  o?: number;
  sv?: number;
}
export interface RunMove extends MoveBase { k: "M"; f: number; r: number; grab?: 1 }
export interface DribbleMove extends MoveBase { k: "D"; f: number; r: number }
export interface PassMove extends MoveBase { k: "P"; j: number; f: number; r: number; x: number; lf: number; v?: Volley }
export interface ShotMove extends MoveBase { k: "S"; gf: number; x: number; pen: number; lv: number }
export interface TackleMove extends MoveBase { k: "K"; j: number }
export interface FoulMove extends MoveBase { k: "F"; j: number }
export interface ClearMove extends MoveBase { k: "CL" }
export type Move = RunMove | DribbleMove | PassMove | ShotMove | TackleMove | FoulMove | ClearMove;

export type EventType =
  | "grab" | "int" | "header" | "volley" | "goal" | "wide" | "parry" | "save" | "block" | "tackle" | "foul" | "yellow" | "red"
  | "clear" | "gkick" | "auto" | "penmiss" | SetPieceKind;

export interface MatchEvent {
  t: EventType;
  side?: number;
  i: number;
  j?: number;
  lv?: number;
  long?: number;
  need?: number;
  set?: SetPieceKind | "keeper";
}

export interface Plan {
  moves: Move[];
}

export interface Answer {
  ok: boolean;
  t: number;
}

export type StepKind = "move" | "cut" | "cut3" | "fizzle" | "auto";
export interface RoundStep {
  side: number;
  beat: number;
  kind: StepKind;
  move: Move | null;
  ev?: MatchEvent[];
  state?: MatchState;
}

export type Rng = () => number;
export type Clock = () => number;

export type Tactics = "basic" | "solid" | "smart" | "master";
export type Knowledge = "rookie" | "pro" | "legend" | "mirror";

/** What the computer plans with: its tactics, its own answer accuracy and speed, and its read of the rival. */
export interface BotOptions {
  tact: Tactics;
  acc: number;
  t: number;
  oppAcc?: number;
  oppT?: number;
}
