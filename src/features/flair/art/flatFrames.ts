/**
 * The flat vector frames (round 3): store frames that each tell one country's football story through its own visual
 * culture, two Starter frames, the club-colour direction and the earned (metal plate + stamp) frames. Every frame is
 * built as an SVG string on the 200×320 card and served as a data-URI image, so a card costs one cached image and
 * no ids can collide. Flags, colours and folk motifs only: no crests, logos, mascots or real faces.
 *
 * Zones (view-box units): the figure stands at x 56–144 from the top; rank text and the match card's name + title
 * sit between y 185 and 248; the match card's RP sits top left (x 25–62, y 45–95). So each story lives in the band,
 * the two shoulders (top corners) and the foot (y 252 down to the tip).
 */

import { EARNED_FOOT } from "../playerLayout";
import { CARD_PATH } from "../cardShape";
import { BAND_LEN, alongBand, bandAt, insetTransform, place, stations } from "./band";

export const INK = "#0A1620";
/** The fine gold of the country frames' rim and flag plate. */
const RIM = "#E9C85B";

const uri = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="320" viewBox="0 0 200 320" preserveAspectRatio="none">${body}</svg>`)}`;

const r1 = (n: number) => Math.round(n * 10) / 10;
const HALF = BAND_LEN / 2;

export function starPath(cx: number, cy: number, r: number, inner = 0.45, rot = -90) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * inner : r;
    pts.push(`${r1(cx + rr * Math.cos(a))} ${r1(cy + rr * Math.sin(a))}`);
  }
  return `M${pts.join("L")}Z`;
}

const innerPath = (d: number) => `<path d="${CARD_PATH}" transform="${insetTransform(d)}"`;
const ringAt = (d: number, color: string, w: number, extra = "") => `${innerPath(d)} fill="none" stroke="${color}" stroke-width="${w}"${extra}/>`;

/** Build options: `moving` leaves out what a motion layer draws; `row` is the 44 px image (wider band, no fine detail). */
interface O {
  moving: boolean;
  row: boolean;
}
/** The border band at row size (the row figure stands inside it: features/flair FrameWindowFigure). */
export const ROW_BAND = 27;
const bandW = (o: O) => (o.row ? ROW_BAND : 21);

interface ShellOpts {
  o: O;
  /** Painted under the whole card (only the band shows). */
  border: string;
  /** The calm field inside the opening; omit for a see-through opening (season frames). */
  field?: string;
  /** Drawn over everything (emblems that cross the band). */
  over?: string;
  defs?: string;
  inset?: number;
  edge?: string;
  edgeW?: number;
  keyline?: string;
  keyW?: number;
  /** A fine metal rim (owner 12-04 "polish them"): thin dark edge, a gold line just inside it and a gold keyline. */
  rim?: string;
}

function shell({ o, border, field, over = "", defs = "", inset = bandW(o), edge = INK, edgeW = 3, keyline = INK, keyW = 2, rim }: ShellOpts) {
  const ringMask = field ? "" : `<mask id="ring"><path d="${CARD_PATH}" fill="#fff"/>${innerPath(inset)} fill="#000"/></mask>`;
  return (
    `<defs><clipPath id="o"><path d="${CARD_PATH}"/></clipPath><clipPath id="i">${innerPath(inset)}/></clipPath>${ringMask}${defs}</defs>` +
    `<g clip-path="url(#o)"${field ? "" : ` mask="url(#ring)"`}>${border}</g>` +
    (field ? `<g clip-path="url(#i)">${field}</g>` : "") +
    (rim
      ? ringAt(inset + 0.9, INK, 1, ` opacity="0.55"`) + ringAt(inset, rim, o.row ? 2 : 1.3) +
        `<path d="${CARD_PATH}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` + ringAt(1.9, rim, o.row ? 1.6 : 1.1)
      : (keyW > 0 ? ringAt(inset, keyline, keyW) : "") +
        `<path d="${CARD_PATH}" fill="none" stroke="${edge}" stroke-width="${edgeW}" stroke-linejoin="round"/>`) +
    over
  );
}

/** A calm field: a soft light behind the figure, then the foot scene. */
const field = (base: string, lift: string, extra = "") =>
  `<defs><radialGradient id="fl" cx="50%" cy="36%" r="64%"><stop offset="0" stop-color="${lift}"/><stop offset="1" stop-color="${base}"/></radialGradient></defs><rect width="200" height="320" fill="url(#fl)"/>${extra}`;

const fill = (c: string) => `<rect width="200" height="320" fill="${c}"/>`;

/** Points of a sine wave in band coords (u 0..1 along one repeat). */
const sine = (c: number, a: number, phase = 0, steps = 12): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => [i / steps, c + a * Math.sin(((i / steps) * 2 + phase) * Math.PI)] as [number, number]);

/** A horizontal wave line across the card at height y. */
const hwave = (y: number, amp: number, len: number, x0 = -10, x1 = 210) => {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x1; x += len) d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  return d;
};

const ball = (x: number, y: number, r: number, sw = 1.8) =>
  `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${INK}" stroke-width="${sw}"/><path d="M0 ${-r * 0.42} L${r * 0.4} ${-r * 0.13} L${r * 0.25} ${r * 0.34} H${-r * 0.25} L${-r * 0.4} ${-r * 0.13}Z" fill="${INK}"/><path d="M0 ${-r * 0.42} V${-r} M${r * 0.4} ${-r * 0.13} L${r * 0.95} ${-r * 0.3} M${r * 0.25} ${r * 0.34} L${r * 0.58} ${r * 0.8} M${-r * 0.25} ${r * 0.34} L${-r * 0.58} ${r * 0.8} M${-r * 0.4} ${-r * 0.13} L${-r * 0.95} ${-r * 0.3}" stroke="${INK}" stroke-width="${sw * 0.6}"/></g>`;

/** The y of the opening's lower edge at x (the V under the text), for a band `B` wide. */
function openingBottom(x: number, B = 21) {
  let best = { d: Infinity, y: 292 };
  for (let s = 0; s < BAND_LEN * 0.25; s += 1) {
    for (const t of [s, BAND_LEN - s]) {
      const p = bandAt(t, B);
      const d = Math.abs(p.x - x);
      if (d < best.d && p.y > 200) best = { d, y: p.y };
    }
  }
  return best.y;
}

/** The flag at the tip (no pole, no shield: a flag, not a crest), a straight plate with a fine gold rim. `body` is drawn
 * in a 40×26 box. */
const wavingFlag = (x: number, y: number, s: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${s * 0.92})"><rect x="-21" y="-11.5" width="42" height="27" rx="3.2" fill="${INK}" opacity="0.45" transform="translate(0 1.6)"/>` +
  `<clipPath id="wf"><rect x="-20" y="-13" width="40" height="26" rx="2.6"/></clipPath><g clip-path="url(#wf)">${body}</g>` +
  `<rect x="-20" y="-13" width="40" height="26" rx="2.6" fill="none" stroke="${RIM}" stroke-width="1.5"/><rect x="-21.2" y="-14.2" width="42.4" height="28.4" rx="3.4" fill="none" stroke="${INK}" stroke-width="1"/></g>`;

/* ───────────── Country frames ───────────── */

const VINE_LEAF =
  "M0 13 C-11 11 -17 2 -15 -7 C-11 -5 -8 -7 -8 -11 C-4 -9 -2 -13 0 -17 C2 -13 4 -9 8 -11 C8 -7 11 -5 15 -7 C17 2 11 11 0 13Z";

const grapes = (x: number, y: number, s: number, flip = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="M0 -4 q2 -6 8 -7" fill="none" stroke="#F2C14E" stroke-width="1.8" stroke-linecap="round"/><path d="M3 -6 q6 -6 12 -1 q-6 5 -12 1Z" fill="#F2C14E" stroke="${INK}" stroke-width="0.9"/>` +
  [[0, 0], [-3.4, 4.6], [3.4, 4.6], [0, 9.2], [-6.6, 0.4], [6.4, 0.4]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3.2" fill="#B4235A" stroke="${INK}" stroke-width="1.1"/>`).join("") +
  `</g>`;

export const GE_GRAPES: [number, number][] = [
  [19, 29],
  [181, 29],
];

function georgia(o: O) {
  const B = bandW(o);
  const k = B / 16;
  const red = "#D4122C";
  const vine = alongBand([sine(B / 2, 3.4 * k, 0, 10)], o.row ? 18 : 26);
  const leaves = o.row
    ? ""
    : stations(26, 0, { skipTip: 30 })
        .map((p, i) => `<g transform="${place(p, 0, k)}"><path d="M0 ${i % 2 ? 4.6 : 11.4} q3.6 ${i % 2 ? -3.4 : 3.4} 7 0 q-3.6 ${i % 2 ? 3.4 : -3.4} -7 0Z" fill="${red}"/></g>`)
        .join("");
  const crest = wavingFlag(
    100,
    292,
    o.row ? 1.4 : 1.2,
    `<rect x="-20" y="-16" width="40" height="32" fill="#fff"/><path d="M-3 -16 h6 v32 h-6Z M-20 -3 h40 v6 h-40Z" fill="#E8112D"/>` +
      [[-11.5, -9], [11.5, -9], [-11.5, 9], [11.5, 9]].map(([x, y]) => `<path d="M${x - 1.1} ${y - 3.4}h2.2v2.3h2.3v2.2h-2.3v2.3h-2.2v-2.3h-2.3v-2.2h2.3Z" fill="#E8112D"/>`).join(""),
  );
  const foot = `<g fill="#5A1A31"><path d="${VINE_LEAF}" transform="translate(44 282) rotate(-24) scale(1.9)"/><path d="${VINE_LEAF}" transform="translate(156 282) rotate(24) scale(1.9)"/></g>` +
    `<path d="M20 262 C50 250 70 276 100 262 C130 250 150 276 180 262" fill="none" stroke="#6B2340" stroke-width="2.4"/>`;
  return shell({
    o,
    rim: RIM,
    border: fill("#F6F2EA") + `<path d="${vine}" fill="none" stroke="${red}" stroke-width="${o.row ? 3 : 1.6}" stroke-linecap="round"/>` + leaves,
    field: field("#220812", "#47162C", o.row ? "" : foot),
    keyline: red,
    keyW: 2.2,
    over: (o.row ? "" : GE_GRAPES.map(([x, y], i) => grapes(x, y, 1.05, i ? -1 : 1)).join("")) + crest,
  });
}

const TULIP =
  `<path d="M0 14.5 V9" stroke="#fff" stroke-width="1.3"/><path d="M0 12.5 q-3.4 -0.4 -4.4 -3 q3 0 4.4 3Z M0 12.5 q3.4 -0.4 4.4 -3 q-3 0 -4.4 3Z" fill="#fff"/><path d="M-3.6 9.2 C-4.4 5.4 -3.4 3 -2.2 1.8 L-1 4.6 L0 1.2 L1 4.6 L2.2 1.8 C3.4 3 4.4 5.4 3.6 9.2Z" fill="#fff"/>`;

function turkey(o: O) {
  const B = bandW(o);
  const k = B / 16;
  const tulips = stations(o.row ? 14 : 18, 0, { skipTip: 30 }).map((p) => `<g transform="${place(p, 0, k * 0.9)}">${TULIP}</g>`).join("");
  const moon = wavingFlag(
    100,
    292,
    o.row ? 1.4 : 1.2,
    `<rect x="-20" y="-16" width="40" height="32" fill="#E30A17"/><circle cx="-5" r="8.4" fill="#fff"/><circle cx="-2.9" r="6.7" fill="#E30A17"/><path d="${starPath(5.6, 0, 4.4, 0.42, 180)}" fill="#fff"/>`,
  );
  const watch =
    `<g transform="translate(19 27) rotate(-18) scale(0.85)"><rect x="-2.2" y="-14" width="4.4" height="4" rx="1" fill="#fff" stroke="${INK}" stroke-width="1.3"/><circle r="10" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M0 -10 A10 10 0 0 1 6.4 -7.7 L0 0Z" fill="#E30A17" opacity="0.4"/><path d="M0 0 V-6.5 M0 0 L4 2.5" stroke="#E30A17" stroke-width="2" stroke-linecap="round"/></g>`;
  const foot = [56, 78, 122, 144]
    .map((x, i) => `<g transform="translate(${x} ${i % 3 ? 262 : 270}) scale(2.3)" opacity="0.16">${TULIP}</g>`)
    .join("");
  return shell({
    o,
    rim: RIM,
    border: fill("#E30A17"),
    field: field("#33060E", "#5E0E1B", o.row ? "" : foot),
    keyline: "#fff",
    keyW: 1.8,
    over: tulips + (o.row ? "" : watch) + moon,
  });
}

function greece(o: O) {
  const B = bandW(o);
  const a = B * 0.2;
  const b = B * 0.8;
  const t = (b - a) / 3;
  const key = alongBand(
    [
      [[0, b], [1, b]],
      [[0, b], [0, a], [0.72, a], [0.72, b - t], [0.3, b - t], [0.3, a + t], [0.5, a + t]],
    ],
    o.row ? 28 : 40,
  );
  const ship =
    `<g transform="translate(100 ${o.row ? 286 : 293}) scale(${o.row ? 1.35 : 0.95})" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">` +
    `<path d="M-22 -2 H24 L17 9 H-17Z" fill="#8A4B22"/><rect x="-14" y="1" width="4" height="3" fill="#F2C14E" stroke="none"/><rect x="-4" y="1" width="4" height="3" fill="#F2C14E" stroke="none"/><rect x="6" y="1" width="4" height="3" fill="#F2C14E" stroke="none"/>` +
    `<path d="M-1 -2 V-36" fill="none"/><path d="M-1 -33 L-19 -6 H-1Z" fill="#fff"/><path d="M1 -30 L19 -6 H1Z" fill="#fff"/>` +
    `<path d="M-1 -37 h13 v8 h-13Z" fill="${INK}" stroke="none"/>${ball(5.5, -33, 2.6, 0.6)}` +
    `</g>`;
  const sea =
    `<path d="${hwave(282, 3, 16)}" fill="none" stroke="#2F6FC0" stroke-width="2.2"/><path d="${hwave(292, 3, 16, -2)}" fill="none" stroke="#4E8DDA" stroke-width="2.2"/><path d="${hwave(302, 3, 16)}" fill="none" stroke="#7FB6F0" stroke-width="2.2"/>`;
  return shell({
    o,
    rim: RIM,
    border: fill("#0D5EAF") + `<path d="${key}" fill="none" stroke="#fff" stroke-width="${o.row ? 3 : 2.1}" stroke-linecap="square" stroke-linejoin="miter"/>`,
    field: field("#072248", "#104079", o.row ? "" : sea),
    keyline: "#fff",
    keyW: 1.8,
    over: ship,
  });
}

/** The five stars on the tip pill (x, y, r in view-box units). */
export const BR_STARS: [number, number, number][] = [-24, -12, 0, 12, 24].map((dx) => [100 + dx, 299, 4.4]);

function brazil(o: O) {
  const B = bandW(o);
  const w1 = alongBand([sine(B * 0.32, 2.4 * (B / 16), 0, 12)], o.row ? 24 : 34);
  const w2 = alongBand([sine(B * 0.7, 2.4 * (B / 16), 0, 12)], o.row ? 24 : 34);
  const promenade = [258, 270, 282, 294].map((y) => `<path d="${hwave(y, 4.2, 30)}" fill="none" stroke="#0E6B3A" stroke-width="4"/>`).join("");
  const pill =
    `<rect x="68" y="290" width="64" height="18" rx="9" fill="#009C3B" stroke="${INK}" stroke-width="2"/>` +
    (o.moving ? "" : BR_STARS.map(([x, y, r]) => `<path d="${starPath(x, y, r)}" fill="#FFDF00"/>`).join(""));
  return shell({
    o,
    rim: RIM,
    border: fill("#F6F1E4") + `<path d="${w1}${w2}" fill="none" stroke="#111" stroke-width="${o.row ? 3.6 : 2.8}" stroke-linecap="round"/>`,
    field: field("#04361D", "#0C5C33", o.row ? "" : promenade),
    edge: "#009C3B",
    edgeW: 4,
    keyline: "#FFDF00",
    keyW: 2.6,
    over: o.row ? `<rect x="74" y="292" width="52" height="16" rx="8" fill="#FFDF00" stroke="${INK}" stroke-width="2"/>` : pill,
  });
}

/** Sol de Mayo rays (32: straight and wavy in turn), centred on 0 0. */
export function sunRays(r0: number, r1x: number, color = "#F6B40E") {
  let d = "";
  for (let i = 0; i < 32; i++) {
    const a = (i * 360) / 32;
    if (i % 2 === 0) d += `<path d="M-1.8 ${-r0} L0 ${-r1x} L1.8 ${-r0}Z" transform="rotate(${a})"/>`;
    else d += `<path d="M0 ${-r0} q2.4 ${-(r1x - r0) / 3} 0 ${-(r1x - r0) / 1.6} q-2.4 ${-(r1x - r0) / 4} 0 ${-(r1x - r0) / 1.3}" fill="none" stroke="${color}" stroke-width="1.6" transform="rotate(${a})"/>`;
  }
  return `<g fill="${color}">${d}</g>`;
}

export const AR_SUN = { x: 100, y: 292, r: 13, rays: 31 };

function argentina(o: O) {
  const B = bandW(o);
  const { x, y, r, rays } = AR_SUN;
  const sun =
    `<g transform="translate(${x} ${y})">${o.moving ? "" : sunRays(r + 1, rays)}<circle r="${r}" fill="#F6B40E" stroke="#85340A" stroke-width="1.6"/>` +
    (o.row ? "" : `<circle cx="-4.2" cy="-2" r="1.4" fill="#85340A"/><circle cx="4.2" cy="-2" r="1.4" fill="#85340A"/><path d="M-4.4 4 q4.4 3.2 8.8 0" fill="none" stroke="#85340A" stroke-width="1.5" stroke-linecap="round"/>`) +
    `</g>`;
  const curl = (flip: number) =>
    `<g transform="translate(${flip > 0 ? 18 : 182} 30) scale(${flip} 1)" fill="none" stroke-linecap="round">` +
    `<path d="M-4 10 C-6 0 2 -8 10 -5 C16 -3 15 5 9 5 C5 5 5 0 8 0" stroke="${INK}" stroke-width="4.4"/><path d="M-4 10 C-6 0 2 -8 10 -5 C16 -3 15 5 9 5 C5 5 5 0 8 0" stroke="#fff" stroke-width="2.2"/>` +
    `<path d="M-1 -2 q3 -8 10 -9 q-2 7 -10 9Z" fill="#F6B40E" stroke="${INK}" stroke-width="1"/><circle cx="14" cy="9" r="1.8" fill="#F6B40E" stroke="${INK}" stroke-width="0.8"/></g>`;
  const stars = [-34, 34].map((dx) => `<path d="${starPath(100 + dx, 276, 4.6)}" fill="#F6B40E" stroke="${INK}" stroke-width="1.1"/>`).join("") + `<path d="${starPath(100, 254, 4.6)}" fill="#F6B40E" stroke="${INK}" stroke-width="1.1"/>`;
  return shell({
    o,
    rim: RIM,
    border: fill("#74ACDF") + ringAt(B / 2, "#fff", B * 0.36),
    field: field("#0A2946", "#164A74", o.row ? "" : stars),
    keyline: "#fff",
    keyW: 1.4,
    edge: "#1F4E7A",
    over: (o.row ? "" : curl(1) + curl(-1)) + sun,
  });
}

const MX_COLORS = ["#FF3EA5", "#FF8A00", "#00B3A4", "#FFD100", "#8E44E0"];
const mxFlags = (o: O, which: "all" | 0 | 1) => {
  const k = bandW(o) / 16;
  return stations(o.row ? 18 : 24, 0, { skipTip: 34 })
    .map((p, i) => {
      if (which !== "all" && i % 2 !== which) return "";
      const c = MX_COLORS[i % MX_COLORS.length];
      return `<g transform="${place(p, 0, k)}"><path d="M-5.8 2 H5.8 V12.6 L4.35 14 L2.9 12.6 L1.45 14 L0 12.6 L-1.45 14 L-2.9 12.6 L-4.35 14 L-5.8 12.6Z" fill="${c}"/>${o.row ? "" : `<path d="M-2.6 5.4 h5.2 M-1.2 8.2 h2.4 M-3 10.6 h1.4 M1.6 10.6 h1.4" stroke="#00553A" stroke-width="1.2" stroke-linecap="round"/>`}</g>`;
    })
    .join("");
};

/** Papel picado for the motion layers: one half of the flags each. */
export const mexicoFlagsUri = (half: 0 | 1) => uri(mxFlags({ moving: true, row: false }, half));

function mexico(o: O) {
  const B = bandW(o);
  const string = alongBand([[[0, 2], [1, 2]]], 1);
  const bowl =
    `<g transform="translate(100 292) scale(${o.row ? 1.4 : 1.15})">` +
    `<path d="M-30 0 v6 c0 7 13 12 30 12 c17 0 30 -5 30 -12 v-6" fill="#AEB5BF" stroke="${INK}" stroke-width="2"/>` +
    `<ellipse rx="30" ry="14" fill="#C9CED6" stroke="${INK}" stroke-width="2"/>` +
    `<ellipse rx="22" ry="9" fill="#9BA3AF"/><ellipse rx="15" ry="5.6" cy="0.6" fill="#2FA84F" stroke="${INK}" stroke-width="1.2"/><path d="M0 -5 V6.2" stroke="#fff" stroke-width="0.9"/>` +
    `</g>`;
  return shell({
    o,
    rim: RIM,
    border: fill("#00553A") + `<path d="${string}" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.8"/>` + (o.moving ? "" : mxFlags(o, "all")),
    field: field("#052A20", "#0C4836"),
    keyline: "#CE1126",
    keyW: 2.4,
    edge: INK,
    over: bowl,
    inset: B,
  });
}

function spain(o: O) {
  const B = bandW(o);
  const k = B / 16;
  const tiles = stations(o.row ? 34 : 46, 0, { skipTip: 24 })
    .map(
      (p) =>
        `<g transform="${place(p, 0, k)}"><rect x="-7" y="1.4" width="14" height="13.2" rx="1" fill="#FFF3D6"/><path d="M0 3.2 L6 8 L0 12.8 L-6 8Z" fill="#1C4FA0"/><circle cy="8" r="2.4" fill="#F4B400"/>${o.row ? "" : `<path d="M-7 1.4 l2.8 0 l-2.8 2.8Z M7 1.4 l-2.8 0 l2.8 2.8Z M-7 14.6 l2.8 0 l-2.8 -2.8Z M7 14.6 l-2.8 0 l2.8 -2.8Z" fill="#F4B400"/>`}</g>`,
    )
    .join("");
  const fan =
    `<g transform="translate(100 301) scale(${o.row ? 1.35 : 1.15})"><path d="M0 0 L-27 -16 A31 31 0 0 1 27 -16Z" fill="#C60B1E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M0 0 L-19 -10.7 A22 22 0 0 1 19 -10.7Z" fill="#FFC400"/>` +
    [-58, -38, -19, 0, 19, 38, 58].map((a) => `<path d="M0 0 V-30" transform="rotate(${a})" stroke="${INK}" stroke-width="1" opacity="0.55"/>`).join("") +
    `<circle r="3.2" fill="${INK}"/></g>`;
  const floor = Array.from({ length: 9 }, (_, i) => i)
    .map((i) => `<path d="M${i * 24 - 4} 258 l12 12 l-12 12 l-12 -12Z M${i * 24 + 8} 282 l12 12 l-12 12 l-12 -12Z" fill="none" stroke="#2B4F98" stroke-width="1.6"/>`)
    .join("");
  return shell({
    o,
    rim: RIM,
    border: fill("#1C4FA0") + tiles,
    field: field("#0C2048", "#183B82", o.row ? "" : floor),
    edge: "#C60B1E",
    edgeW: 4,
    keyline: "#C60B1E",
    keyW: 2.2,
    over: fan,
  });
}

function england(o: O) {
  const B = bandW(o);
  const c1 = B / 3;
  const courses = alongBand([[[0, c1], [1, c1]], [[0, 2 * c1], [1, 2 * c1]]], 1);
  const joints = alongBand([[[0, 0], [0, c1]], [[0.5, c1], [0.5, 2 * c1]], [[0, 2 * c1], [0, B]]], o.row ? 40 : 56);
  const lamp = (x: number, y: number, rot: number) =>
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(0.95)"><rect x="-10" y="-6.5" width="20" height="13" rx="1.6" fill="#3B4654" stroke="${INK}" stroke-width="1.8"/>` +
    [[-6, -2.6], [0, -2.6], [6, -2.6], [-6, 2.6], [0, 2.6], [6, 2.6]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.1" fill="#FFF6C8"/>`).join("") +
    `</g>`;
  const beams = `<path d="M30 40 L120 150 L70 175Z" fill="#FFF3B0" opacity="0.07"/><path d="M170 40 L80 150 L130 175Z" fill="#FFF3B0" opacity="0.07"/>`;
  const house = (x: number, base: number, h: number, door: string, flag = false) => {
    const top = base - h * 1.3;
    return (
      `<g transform="translate(${r1(x)} ${r1(top)}) scale(1.3)"><path d="M0 10 L9 1 L18 10 V${h + 6} H0Z" fill="#B5543A" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M-1 10 L9 0 L19 10" fill="none" stroke="#3B4654" stroke-width="3.4" stroke-linejoin="round"/>` +
      `<rect x="12" y="-2" width="3.4" height="7" fill="#3B4654" stroke="${INK}" stroke-width="1"/>` +
      `<rect x="3" y="13" width="5" height="5" fill="#FFD866"/><rect x="11" y="13" width="4" height="${h - 7}" fill="${door}"/>` +
      (flag ? `<path d="M13.7 -2 v-11" stroke="${INK}" stroke-width="1"/><rect x="13.7" y="-13" width="9" height="6" fill="#fff" stroke="${INK}" stroke-width="0.8"/><path d="M17.3 -13 v6 M13.7 -10 h9" stroke="#CE1124" stroke-width="1.5"/>` : "") +
      `</g>`
    );
  };
  const doors = ["#1F6FB2", "#2E8B57", "#CE1124", "#F2B53A"];
  const houses = [-2, -1, 0, 1, 2]
    .map((i, n) => {
      const x = 100 + i * 24 - 12;
      const base = openingBottom(x + 12) + 3;
      const h = Math.min(20, (base - 262) / 1.3);
      return h < 9 ? "" : house(x, base, h, doors[n % 4]);
    })
    .join("");
  return shell({
    o,
    rim: RIM,
    border: fill("#9E3B26") + `<path d="${courses}${joints}" fill="none" stroke="#6A2516" stroke-width="${o.row ? 1.6 : 1.1}"/>`,
    field: field("#0A1930", "#16335E", o.row ? "" : beams + houses),
    keyline: "#E9DCC2",
    keyW: 1.8,
    over: o.row ? "" : lamp(20, 29, -38) + lamp(180, 29, 38),
  });
}

function france(o: O) {
  const B = bandW(o);
  const burst = (x: number, y: number, r: number, c: string, n = 12) =>
    `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="1.8" stroke-linecap="round">` +
    Array.from({ length: n }, (_, i) => `<path d="M0 ${-r * 0.45} V${-r}" transform="rotate(${(i * 360) / n})"/>`).join("") +
    `<circle r="2" fill="${c}" stroke="none"/></g>`;
  const sparks = stations(o.row ? 20 : 34, B / 2, { skipTip: 30 })
    .map((p, i) => (i % 3 === 0 ? `<path d="${starPath(p.x, p.y, o.row ? 3.4 : 2.6, 0.4)}" fill="#FFE8A3"/>` : o.row ? "" : `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="1" fill="#fff" opacity="0.7"/>`))
    .join("");
  const ring =
    `<g transform="translate(100 289) scale(${o.row ? 1.35 : 1.05})"><path d="M-6 8 L-13 26 L-7 22 L-3 27 L1 12Z" fill="#E1001A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 8 L13 26 L7 22 L3 27 L-1 12Z" fill="#1D3C9E" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<circle r="16" fill="#1D3C9E" stroke="${INK}" stroke-width="2"/><circle r="10.6" fill="#fff"/><circle r="5.4" fill="#E1001A"/>` +
    Array.from({ length: 16 }, (_, i) => `<path d="M0 -11 V-15" transform="rotate(${i * 22.5})" stroke="#fff" stroke-width="0.9" opacity="0.5"/>`).join("") +
    `</g>`;
  const sky = o.row ? "" : burst(46, 268, 11, "#FFD54A", 10) + burst(154, 266, 10, "#FF5A6E", 10) + burst(70, 40, 9, "#fff", 10);
  return shell({
    o,
    rim: RIM,
    border: fill("#1D3C9E") + sparks,
    field: field("#090F3A", "#18246F", sky),
    edge: "#E1001A",
    edgeW: 4.4,
    keyline: "#fff",
    keyW: 2.4,
    over: (o.row ? "" : burst(20, 29, 13, "#FFD54A") + burst(180, 29, 13, "#FFD54A")) + ring,
  });
}

function world(o: O) {
  const B = bandW(o);
  const k = B / 16;
  const seams = alongBand([[[0, B / 2], [1, B / 2]]], 1);
  const stitches = o.row
    ? ""
    : stations(50, 0, { skipTip: 24 })
        .map((p) => `<g transform="${place(p, 0, k)}"><path d="M-1.8 5.6 L1.8 10.4 M1.8 5.6 L-1.8 10.4" stroke="#F4E4C1" stroke-width="1.2" stroke-linecap="round"/></g>`)
        .join("");
  const panels = stations(o.row ? 10 : 14, 0, { skipTip: 10 })
    .map((p) => `<g transform="${place(p, 0, k)}"><path d="M0 0.5 V15.5" stroke="#7A4A20" stroke-width="1.4"/></g>`)
    .join("");
  const globe =
    `<g transform="translate(100 289) scale(${o.row ? 1.4 : 1.15})"><circle r="17" fill="#5DADE2" stroke="${INK}" stroke-width="2.2"/>` +
    `<path d="M-6 -12 q6 2 5 7 q-4 3 -2 7 q4 1 3 6 q-3 4 -1 8 M5 -14 q4 4 9 3 M8 4 q3 2 7 0" fill="none" stroke="#2E8B57" stroke-width="3" stroke-linecap="round"/>` +
    `<ellipse rx="17" ry="6.2" fill="none" stroke="${INK}" stroke-width="1" opacity="0.5"/><ellipse rx="7" ry="17" fill="none" stroke="${INK}" stroke-width="1" opacity="0.5"/></g>`;
  const lines = `<g fill="none" stroke="#1D5A61" stroke-width="1.6"><circle cx="100" cy="350" r="96"/><ellipse cx="100" cy="350" rx="44" ry="96"/><path d="M4 300 Q100 270 196 300 M4 328 Q100 300 196 328"/></g>`;
  return shell({
    o,
    rim: RIM,
    border: fill("#C98B4E") + panels + `<path d="${seams}" fill="none" stroke="#7A4A20" stroke-width="0.8" opacity="0.6"/>` + stitches,
    field: field("#0A2629", "#13474E", o.row ? "" : lines),
    edge: "#4A2A10",
    keyline: "#F4E4C1",
    keyW: 1.8,
    over: globe,
  });
}

/* ───────────── Home Kit series (12-01): the national shirt as a thin band ───────────── */

/**
 * One series, one recipe: a thin band in the shirt's colour, the kit's trim as fine piping just inside it, the collar at
 * the crown, and a match pennant hanging at the tip with the one thing that country's shirt is known for. A calm,
 * empty field. No crest, no lettering. `extra` draws on the band (stripes, the sash, a star, small crosses).
 */
interface KitSpec {
  shirt: string;
  /** Piping, outermost first (each a fine line just inside the band). */
  trims: string[];
  collar: "crew" | "v" | "polo" | "lace";
  collarColor: string;
  field: [base: string, lift: string];
  edge?: string;
  /** The pennant's face, drawn in a 40 × 44 box (x −20..20, y 0..44, the point at the bottom). */
  pennant: string;
  pennantColor: string;
  extra?: (o: O, B: number) => string;
}

const KIT_B = { card: 15, row: ROW_BAND };
const kitB = (o: O) => (o.row ? KIT_B.row : KIT_B.card);

/** The pennant's outline: a rod across the top, a long triangle down to a point (tassel). */
const PENNANT_PATH = "M-18 0 H18 L0 40Z";

/** The pennant hanging at the tip; `body` is clipped to its triangle. Exported for the motion layer. */
export function kitPennant(spec: Pick<KitSpec, "pennant" | "pennantColor">, row: boolean, id: string) {
  const s = row ? 1.45 : 1.22;
  return (
    `<g transform="translate(100 ${row ? 262 : 263}) scale(${s})"><clipPath id="pn${id}"><path d="${PENNANT_PATH}"/></clipPath>` +
    `<path d="${PENNANT_PATH}" fill="${spec.pennantColor}"/><g clip-path="url(#pn${id})">${spec.pennant}</g>` +
    `<path d="${PENNANT_PATH}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<rect x="-22" y="-3" width="44" height="4.4" rx="2.2" fill="#E9E2CF" stroke="${INK}" stroke-width="1.4"/>` +
    `<path d="M0 40 v4" stroke="${INK}" stroke-width="1.6"/><circle cy="46" r="2.4" fill="#E9E2CF" stroke="${INK}" stroke-width="1.2"/></g>`
  );
}

function kitCollar(spec: KitSpec, o: O) {
  const top = bandAt(HALF, 0).y;
  const c = spec.collarColor;
  const w = o.row ? 3.6 : 3.2;
  const y0 = top + 6.5;
  switch (spec.collar) {
    case "v":
      return `<path d="M82 ${y0} L100 ${y0 + 12} L118 ${y0}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
    case "polo":
      return (
        `<path d="M80 ${y0} Q100 ${y0 + 12} 120 ${y0}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
        `<path d="M100 ${y0 + 4.5} L91 ${y0 + 9} L93 ${y0 + 1}Z M100 ${y0 + 4.5} L109 ${y0 + 9} L107 ${y0 + 1}Z" fill="${c}" stroke="${INK}" stroke-width="0.8" stroke-linejoin="round"/>`
      );
    case "lace":
      return (
        `<path d="M80 ${y0} Q100 ${y0 + 12} 120 ${y0}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
        (o.row ? "" : `<path d="M100 ${y0 + 4.5} V${y0 + 12} M97.4 ${y0 + 6.6} L102.6 ${y0 + 9} M102.6 ${y0 + 6.6} L97.4 ${y0 + 9}" stroke="${c}" stroke-width="1.1" stroke-linecap="round"/>`)
      );
    default:
      return `<path d="M80 ${y0} Q100 ${y0 + 12} 120 ${y0}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
}

function kitFrame(o: O, spec: KitSpec, id: string) {
  const B = kitB(o);
  const lw = o.row ? 2.2 : 1.3;
  const gap = o.row ? 3.4 : 2.4;
  const piping = spec.trims.map((c, i) => ringAt(B - 3 - i * gap, c, lw)).join("");
  return shell({
    o,
    border: fill(spec.shirt) + (spec.extra?.(o, B) ?? "") + piping,
    field: field(spec.field[0], spec.field[1]),
    edge: spec.edge ?? INK,
    edgeW: 3,
    keyline: INK,
    keyW: o.row ? 0 : 1,
    inset: B,
    over: kitCollar(spec, o) + (o.moving ? "" : kitPennant(spec, o.row, id)),
  });
}

/** Vertical stripes (the band shows them as stripes along the shoulders and across the crown and foot). */
const vStripes = (c: string, w = 13) => Array.from({ length: Math.ceil(200 / (2 * w)) }, (_, i) => `<rect x="${i * 2 * w + w / 2}" width="${w}" height="320" fill="${c}"/>`).join("");
const pennantStars = (pts: [number, number][], r: number, c: string) => pts.map(([x, y]) => `<path d="${starPath(x, y, r)}" fill="${c}"/>`).join("");
/** Small crosses round the band (Georgia): a dotted line of tiny crosses, skipping the crown and the tip. */
const crossRow = (o: O, B: number, c: string) =>
  stations(o.row ? 0 : 30, B / 2 - 1.5, { skipTip: 40, skipCrown: 30 })
    .map((p) => `<path d="M${r1(p.x - 2.3)} ${r1(p.y)}h4.6M${r1(p.x)} ${r1(p.y - 2.3)}v4.6" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`)
    .join("");

export const KIT_SPECS = {
  kit_ge: {
    shirt: "#F7F4EE", trims: ["#D4122C"], collar: "crew", collarColor: "#D4122C", field: ["#1E0A10", "#3E1422"], edge: "#8E0E20",
    pennantColor: "#F7F4EE",
    pennant:
      `<path d="M-2.6 0h5.2v40h-5.2Z M-20 9.4h40v5.2h-40Z" fill="#D4122C"/>` +
      [[-9.5, 4.2], [9.5, 4.2], [-6.5, 21], [6.5, 21]].map(([x, y]) => `<path d="M${x - 1} ${y - 3}h2v2h2v2h-2v2h-2v-2h-2v-2h2Z" fill="#D4122C"/>`).join(""),
    extra: (o: O, B: number) => crossRow(o, B, "#D4122C"),
  },
  kit_ar: {
    shirt: "#F4F8FC", trims: ["#1B2A3A"], collar: "crew", collarColor: "#1B2A3A", field: ["#0A2238", "#163E62"], edge: "#1B2A3A",
    pennantColor: "#F4F8FC", pennant: `<rect x="-15" width="10" height="44" fill="#74ACDF"/><rect x="5" width="10" height="44" fill="#74ACDF"/>` + pennantStars([[-8, 8], [0, 6], [8, 8]], 3.2, "#F6B40E"),
    extra: () => vStripes("#74ACDF"),
  },
  kit_br: {
    shirt: "#FFD91A", trims: ["#009C3B", "#1E3FA8"], collar: "crew", collarColor: "#009C3B", field: ["#05301A", "#0C5A31"], edge: "#0A6B33",
    pennantColor: "#009C3B", pennant: pennantStars([[-12, 6], [-6, 6], [0, 6], [6, 6], [12, 6]], 2.9, "#FFD91A") + `<path d="M-11 14 H11 L0 30Z" fill="#FFD91A"/>`,
  },
  kit_es: {
    shirt: "#C60B1E", trims: ["#16245A"], collar: "polo", collarColor: "#FFC400", field: ["#2A060B", "#4E0E17"],
    extra: (o: O, B: number) => ringAt(B * 0.42, "#FFC400", B * 0.3),
    pennantColor: "#C60B1E", pennant: `<rect x="-20" y="10" width="40" height="11" fill="#FFC400"/>` + pennantStars([[0, 28]], 3.6, "#FFC400"),
  },
  kit_pe: {
    shirt: "#F7F4EE", trims: ["#D91023"], collar: "crew", collarColor: "#D91023", field: ["#250A0E", "#47131B"], edge: "#8E0E1A",
    pennantColor: "#F7F4EE", pennant: `<path d="M-24 -4 L-10 -4 L24 36 L10 36Z" fill="#D91023"/>`,
    // The sash: from his right shoulder (viewer's top left) down to the left hip (bottom right), across the whole shirt.
    extra: () => `<path d="M-30 30 L10 -10 L240 260 L200 300Z" fill="#D91023"/>`,
  },
  kit_uy: {
    shirt: "#6FC3EA", trims: ["#F7F4EE", "#14202C"], collar: "lace", collarColor: "#F7F4EE", field: ["#08243A", "#11415F"], edge: "#14202C",
    pennantColor: "#6FC3EA", pennant: pennantStars([[-6, 7], [6, 7], [-6, 17], [6, 17]], 3.6, "#F6C343"),
  },
  kit_it: {
    shirt: "#1F5FBF", trims: ["#009246", "#F4F5F0", "#CE2B37"], collar: "crew", collarColor: "#F4F5F0", field: ["#081A38", "#123266"],
    pennantColor: "#1F5FBF", pennant: `<rect x="-6" width="4" height="44" fill="#009246"/><rect x="-2" width="4" height="44" fill="#F4F5F0"/><rect x="2" width="4" height="44" fill="#CE2B37"/>`,
  },
  kit_pt: {
    shirt: "#A3121C", trims: ["#E8B931"], collar: "crew", collarColor: "#0B6B2E", field: ["#22070A", "#431015"],
    // The green half of the shirt's trim, as a broad inner band.
    extra: (o: O, B: number) => ringAt(B * 0.62, "#0B6B2E", B * 0.42),
    pennantColor: "#A3121C", pennant: `<path d="M-20 0 H0 V44 H-20Z" fill="#0B6B2E"/><path d="M0 0 V44" stroke="#E8B931" stroke-width="2"/>`,
  },
  kit_mx: {
    shirt: "#0A6B45", trims: ["#F4F5F0", "#CE1126"], collar: "v", collarColor: "#F4F5F0", field: ["#04261A", "#0B4630"],
    pennantColor: "#0A6B45", pennant: `<rect x="-6" width="12" height="44" fill="#F4F5F0"/><rect x="6" width="14" height="44" fill="#CE1126"/>`,
  },
  kit_tr: {
    shirt: "#E30A17", trims: ["#F7F4EE", "#F7F4EE"], collar: "crew", collarColor: "#F7F4EE", field: ["#2C060C", "#550D18"],
    pennantColor: "#E30A17", pennant: `<circle cx="-2.5" cy="12" r="7.4" fill="#F7F4EE"/><circle cx="-0.6" cy="12" r="5.9" fill="#E30A17"/><path d="${starPath(7, 12, 3.6, 0.42, 180)}" fill="#F7F4EE"/>`,
  },
  kit_co: {
    shirt: "#FCD116", trims: ["#003893", "#CE1126"], collar: "v", collarColor: "#003893", field: ["#05173A", "#0D2A5E"], edge: "#003893",
    pennantColor: "#FCD116", pennant: `<rect x="-20" y="14" width="40" height="8" fill="#003893"/><rect x="-20" y="22" width="40" height="8" fill="#CE1126"/>`,
  },
  kit_cl: {
    shirt: "#D52B1E", trims: ["#F4F5F0"], collar: "crew", collarColor: "#F4F5F0", field: ["#0B1736", "#16285A"],
    pennantColor: "#D52B1E", pennant: pennantStars([[0, 11]], 6, "#F4F5F0"),
    // Red shirt, blue shorts: the band turns blue below the waist. The flag's lone star sits over the heart.
    extra: (o: O, B: number) => {
      const p = bandAt(HALF + 64, B / 2);
      return `<rect y="168" width="200" height="160" fill="#0039A6"/><path d="${starPath(p.x, p.y, o.row ? 8 : 5)}" fill="#F4F5F0"/>`;
    },
  },
} satisfies Record<string, KitSpec>;

export type KitKey = keyof typeof KIT_SPECS;
export const KIT_KEYS = Object.keys(KIT_SPECS) as KitKey[];
/** The pennant alone, for the Epic frames' swaying motion layer (the still image leaves it out). */
export const kitPennantUri = (key: KitKey) => uri(kitPennant(KIT_SPECS[key], false, key));

/* ───────────── Starter ───────────── */

function chalk(o: O) {
  const B = bandW(o);
  const mown = Array.from({ length: 16 }, (_, i) => (i % 2 ? `<rect y="${i * 20}" width="200" height="20" fill="#3BAA4F"/>` : "")).join("");
  const box = `<g fill="none" stroke="#fff" stroke-width="1.6" opacity="0.22"><path d="M40 330 V262 H160 V330"/><path d="M72 262 A30 30 0 0 1 128 262"/></g><circle cx="100" cy="288" r="2.4" fill="#fff" opacity="0.4"/>`;
  return shell({
    o,
    border: fill("#2F9444") + mown + ringAt(B * 0.45, "#fff", o.row ? 2.4 : 1.8),
    field: field("#0A2715", "#134423", o.row ? "" : box),
    keyline: "#fff",
    keyW: 1.2,
    over: o.row ? "" : `<path d="M8 62 A18 18 0 0 0 24 48" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M192 62 A18 18 0 0 1 176 48" fill="none" stroke="#fff" stroke-width="1.8"/>`,
  });
}

function kickabout(o: O) {
  const B = bandW(o);
  const jumper = (x: number, c: string, flip: number) =>
    `<g transform="translate(${x} 295) scale(${flip * 1.25} 1.25)"><path d="M-11 -6 q4 -5 8 -5 q3 3 6 0 q4 0 8 5 l2 4 l-4 2 v12 h-16 v-12 l-4 -2Z" fill="${c}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-6 4 h12" stroke="${INK}" stroke-width="1" opacity="0.4"/></g>`;
  return shell({
    o,
    border: fill("#22466E") + ringAt(B / 2, "#fff", 1.4, ` stroke-dasharray="4 3" opacity="0.6"`),
    field: field("#0C1D30", "#173250"),
    keyline: "#FFE500",
    keyW: 1.8,
    over: jumper(64, "#E63946", 1) + jumper(136, "#FFB703", -1) + ball(100, 298, 8.5, 1.6),
  });
}

/* ───────────── Club colours (direction) ───────────── */

export type ClubPattern = "stripes" | "hoops" | "halves";

export function clubFrame(o: O, pattern: ClubPattern, a: string, b: string, fieldBase: string, fieldLift: string) {
  const bands =
    pattern === "stripes"
      ? Array.from({ length: 10 }, (_, i) => (i % 2 ? `<rect x="${i * 20}" width="20" height="320" fill="${b}"/>` : "")).join("")
      : pattern === "hoops"
        ? Array.from({ length: 12 }, (_, i) => (i % 2 ? `<rect y="${i * 28}" width="200" height="28" fill="${b}"/>` : "")).join("")
        : `<rect x="100" width="100" height="320" fill="${b}"/>`;
  return shell({
    o,
    border: fill(a) + bands,
    field: field(fieldBase, fieldLift),
    keyline: "#fff",
    keyW: 1.8,
    over: ball(100, 296, o.row ? 15 : 12.5, 2.2) + (o.row ? "" : `<path d="${starPath(20, 30, 6)}" fill="#fff" stroke="${INK}" stroke-width="1.4"/><path d="${starPath(180, 30, 6)}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`),
  });
}

/* ───────────── Earned (metal plate + stamp) ───────────── */

export type MetalName = "gold" | "silver" | "bronze";
export const METAL: Record<MetalName, { base: string; light: string; dark: string }> = {
  gold: { base: "#F2B533", light: "#FFE08A", dark: "#9C6508" },
  silver: { base: "#BAC5D3", light: "#EEF2F7", dark: "#5F6C7E" },
  bronze: { base: "#C97A40", light: "#EDB283", dark: "#76401C" },
};

const PLATE_NAVY = "#0F1E36";
type Metal = (typeof METAL)[MetalName];

/** The swallowtail plate and the medallion, at the positions StampWords / MedalText expect. */
function plateAndMedal(m: Metal, plate: { top: number; height: number; inset: number }, medal: { cy: number; d: number }) {
  const y = plate.top * 320;
  const h = plate.height * 320;
  const x0 = plate.inset * 200;
  const x1 = 200 - x0;
  const tail = 13;
  const ribbon = (side: 1 | -1) => {
    const xe = side === 1 ? x1 : x0;
    const xo = xe + side * tail;
    return `<path d="M${xe - side * 4} ${y + 4} H${xo} L${xo - side * 6} ${y + h / 2 + 2} L${xo} ${y + h + 4} H${xe - side * 4}Z" fill="${m.dark}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  };
  const cy = medal.cy * 320;
  const r = (medal.d * 200) / 2;
  return (
    ribbon(-1) +
    ribbon(1) +
    `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" rx="2.5" fill="${PLATE_NAVY}" stroke="${m.base}" stroke-width="2.8"/>` +
    `<rect x="${x0 + 3.2}" y="${y + 3.2}" width="${x1 - x0 - 6.4}" height="${h - 6.4}" rx="1.5" fill="none" stroke="${m.light}" stroke-width="0.7" opacity="0.55"/>` +
    `<circle cx="100" cy="${cy}" r="${r}" fill="${m.base}" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="${cy}" r="${r - 4}" fill="${PLATE_NAVY}" stroke="${m.light}" stroke-width="1"/>`
  );
}

function laurels(m: Metal, B: number) {
  return stations(34, B / 2, { skipTip: 70, skipCrown: 64 })
    .map((p) => {
      const left = p.s < HALF;
      const leaf = (dy: number, deg: number) => `<ellipse cx="3" cy="${dy}" rx="5.4" ry="2.4" transform="rotate(${deg} 0 ${dy})" fill="${m.light}" stroke="${m.dark}" stroke-width="0.9"/>`;
      return `<g transform="${place(p, 0, 1)}${left ? "" : " scale(-1 1)"}">${leaf(-1.6, -32)}${leaf(1.6, 32)}</g>`;
    })
    .join("");
}

const EARNED_FIELD = field("#0B1830", "#15294C");

/** Rows: the medallion only. The stamp plate is words-only, and at row size the player needs that room more. */
function earnedRowMedal(m: Metal, cy: number) {
  return `<circle cx="100" cy="${cy * 320}" r="18" fill="${m.base}" stroke="${INK}" stroke-width="2.6"/><circle cx="100" cy="${cy * 320}" r="9" fill="${PLATE_NAVY}"/>`;
}

export function wlFrame(metal: MetalName, row: boolean) {
  const m = METAL[metal];
  const o = { moving: false, row };
  const B = bandW(o);
  const stem = alongBand([[[0, B / 2], [1, B / 2]]], 1);
  return shell({
    o,
    border: fill(m.base) + ringAt(3, m.light, 2.6) + (row ? "" : `<path d="${stem}" fill="none" stroke="${m.dark}" stroke-width="1" opacity="0.6"/>` + laurels(m, B)),
    field: EARNED_FIELD,
    keyline: m.dark,
    keyW: 2.4,
    over: row
      ? earnedRowMedal(m, 0.877)
      : `<path d="${starPath(100, 10, 7.4)}" fill="${m.light}" stroke="${INK}" stroke-width="1.4"/>` + plateAndMedal(m, EARNED_FOOT.wl.plate, EARNED_FOOT.wl.medal),
  });
}

/** The season frame has a see-through opening; the tier card is drawn under it in HTML, masked by SEASON_OPENING. */
export function seasonFrame(metal: MetalName, row: boolean) {
  const m = METAL[metal];
  const o = { moving: false, row };
  const B = bandW(o);
  const flutes = row
    ? ""
    : [6.5, 10.5, 14.5].map((x) => `<path d="M${x} 66 V246 M${200 - x} 66 V246" stroke="${m.dark}" stroke-width="1.3" opacity="0.75"/>`).join("") +
      [[2, 58], [180, 58], [2, 247], [180, 247]].map(([x, y]) => `<rect x="${x}" y="${y}" width="18" height="6" rx="1" fill="${m.light}" stroke="${INK}" stroke-width="1"/>`).join("");
  const stars = [bandAt(HALF - 36, B / 2), bandAt(HALF + 36, B / 2)]
    .map((p) => `<path d="${starPath(p.x, p.y, 6)}" fill="${m.light}" stroke="${INK}" stroke-width="1.2"/>`)
    .join("");
  return shell({
    o,
    border: fill(m.base) + ringAt(3, m.light, 2.6) + flutes,
    keyline: m.dark,
    keyW: 2.6,
    over: row
      ? earnedRowMedal(m, 0.889)
      : stars + `<path d="${starPath(100, 9, 7.6)}" fill="${m.light}" stroke="${INK}" stroke-width="1.4"/>` + plateAndMedal(m, EARNED_FOOT.season.plate, EARNED_FOOT.season.medal),
  });
}

/** The season opening as a CSS mask (white inside the arch), slightly bigger than the band's inner edge. */
const openingMask = (row: boolean) => `url("${uri(`<path d="${CARD_PATH}" transform="${insetTransform(bandW({ moving: false, row }) - 1)}" fill="#fff"/>`)}")`;
const OPENING = { card: openingMask(false), row: openingMask(true) };
export const seasonOpeningMask = (row: boolean) => (row ? OPENING.row : OPENING.card);

/** The band only (ring), for masking motion layers to the border. */
export const RING_MASK = `url("${uri(`<path d="${CARD_PATH}" fill="#fff"/><path d="${CARD_PATH}" transform="${insetTransform(bandW({ moving: false, row: false }))}" fill="#000"/>`)}")`;

/* ───────────── Registry ───────────── */

export type FlatFrameKey =
  | "ge" | "tr" | "gr" | "br" | "ar" | "mx" | "es" | "en" | "fr" | "world"
  | "chalk" | "kickabout" | "club_stripes" | "club_hoops" | "club_halves"
  | KitKey;

const KIT_BUILDERS = Object.fromEntries(KIT_KEYS.map((k) => [k, (o: O) => kitFrame(o, KIT_SPECS[k], k)])) as Record<KitKey, (o: O) => string>;

const BUILDERS: Record<FlatFrameKey, (o: O) => string> = {
  ...KIT_BUILDERS,
  ge: georgia,
  tr: turkey,
  gr: greece,
  br: brazil,
  ar: argentina,
  mx: mexico,
  es: spain,
  en: england,
  fr: france,
  world,
  chalk,
  kickabout,
  club_stripes: (o) => clubFrame(o, "stripes", "#E63946", "#1D3557", "#160C18", "#2A1630"),
  club_hoops: (o) => clubFrame(o, "hoops", "#2A9D8F", "#F1FAEE", "#062421", "#0D3B36"),
  club_halves: (o) => clubFrame(o, "halves", "#FFB703", "#6A4C93", "#17112A", "#2A2048"),
};

const cache = new Map<string, string>();
function cached(key: string, build: () => string) {
  let v = cache.get(key);
  if (!v) {
    v = uri(build());
    cache.set(key, v);
  }
  return v;
}

/** The frame as an image URI. `moving`: the still parts only (the motion layer draws the rest). */
export const flatFrameUri = (key: FlatFrameKey, size: "card" | "row", moving = false) =>
  cached(`${key}:${size}:${moving}`, () => BUILDERS[key]({ moving: moving && size === "card", row: size === "row" }));
export const wlFrameUri = (metal: MetalName, size: "card" | "row") => cached(`wl:${metal}:${size}`, () => wlFrame(metal, size === "row"));
export const seasonFrameUri = (metal: MetalName, size: "card" | "row") => cached(`season:${metal}:${size}`, () => seasonFrame(metal, size === "row"));
