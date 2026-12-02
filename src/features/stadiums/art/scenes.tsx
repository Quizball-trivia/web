/**
 * One drawing per ground. Each reads its real-world inspiration through the architecture only (the roof, the towers,
 * the arches, the seat colours and the city behind it): no names, crests, sponsors or lettering anywhere.
 */

import type { ReactNode } from "react";

import {
  Bowl,
  CX,
  FOOT,
  Footprint,
  HZ,
  Haze,
  INK,
  LampHead,
  Lights,
  Mast,
  RoofRing,
  Ridge,
  WallGrad,
  arc,
  facade,
  farHalf,
  loop,
  nearHalf,
  nearLine,
  pick,
  poly,
  ribs,
  wallAt,
  type Mode,
} from "./kit";

export type Scene = (m: Mode, hazeClass: string) => ReactNode;

type Pt = [number, number];
const rd = (n: number) => Math.round(n * 10) / 10;
const land = (m: Mode) => pick(m, "#8DB8D2", "#0F1C38");
const landFar = (m: Mode) => pick(m, "#A9CBE0", "#0C1730");
const nightWall = (m: Mode, day: string, night = "#283149") => pick(m, day, night);

/** City blocks on the horizon: [x, width, height]. */
function Blocks({ m, items, fill }: { m: Mode; items: [number, number, number][]; fill: string }) {
  return (
    <g>
      {items.map(([x, w, h], i) => (
        <g key={i}>
          <rect x={x} y={HZ - h} width={w} height={h + 2} fill={fill} />
          {m.night && <path d={`M${x + 2.5} ${HZ - h + 6}V${HZ - 4}M${x + w - 2.5} ${HZ - h + 10}V${HZ - 4}`} stroke="#FFE3A0" strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray="1.2 3.4" />}
        </g>
      ))}
    </g>
  );
}

/* ───────── Madrid White Stadium: a wide steel-ribbon box under a closed roof ───────── */
// Inspiration: Estadio Santiago Bernabéu after the 2024 rebuild (stainless-steel louvre skin, retractable roof, ring screen).
const madrid: Scene = (m, hz) => {
  const top = 100, rx = 160, ry = 30, n = 8, b = FOOT - ry;
  const wall = m.id("mw");
  const clip = m.id("mc");
  const slot = m.id("ms");
  // Fewer, wider steel ribbons sweeping up across the skin and round one shoulder; the gaps open and close.
  const ribbons = Array.from({ length: 9 }, (_, k) => {
    const pts = nearHalf(CX, top + 10 + k * 11, rx, ry, n).map(([x, y]): Pt => {
      const u = (x - CX) / rx;
      return [x, rd(y - u * 16 - 7 * Math.sin(u * 2.6 + k * 0.5))];
    });
    return poly(pts);
  });
  const towers: [number, number, number, string][] = [[300, 13, 140, "notch"], [318, 15, 158, "flat"], [338, 14, 150, "taper"], [357, 13, 144, "flat"]];
  const glass = pick(m, "#5E7A92", "#1A2A48");
  const slats = Array.from({ length: 18 }, (_, i) => `M${rd(CX - rx * 0.5 + i * ((rx * 1.0) / 17))} ${top - ry}V${top + ry}`).join("");
  return (
    <g>
      {towers.map(([x, w, h, kind]) => (
        <g key={x}>
          <path d={kind === "notch" ? `M${x} ${HZ}V${HZ - h}H${x + w}V${HZ}ZM${x + 4} ${HZ - h}V${HZ - h + 10}H${x + w - 4}V${HZ - h}Z` : kind === "taper" ? `M${x} ${HZ}V${HZ - h + 12}L${x + w / 2} ${HZ - h}L${x + w} ${HZ - h + 12}V${HZ}Z` : `M${x} ${HZ}V${HZ - h}H${x + w}V${HZ}Z`} fill={glass} fillRule="evenodd" stroke={pick(m, "#3E5468", "#0E1830")} strokeWidth={0.9} />
          {m.night && <path d={`M${x + 3} ${HZ - h + 14}V${HZ - 4}M${x + w - 3} ${HZ - h + 18}V${HZ - 4}`} stroke="#FFE3A0" strokeOpacity={0.6} strokeWidth={1.2} strokeDasharray="1.2 3" />}
        </g>
      ))}
      <Blocks m={m} fill={landFar(m)} items={[[-40, 30, 30], [-6, 22, 22]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={pick(m, "#59636E", "#1C2436")} edge={pick(m, "#3E4650", "#0E1422")} />
        <clipPath id={clip}><path d={facade(CX, top, b - 8, rx, ry, n)} /></clipPath>
        <clipPath id={slot}><path d={loop(CX, top - 1, rx * 0.62, ry * 0.5, 9)} /></clipPath>
      </defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} />
      <g clipPath={`url(#${clip})`}>
        {ribbons.map((d, k) => (
          <g key={k}>
            <path d={d} fill="none" stroke={pick(m, "#38414B", "#04070E")} strokeWidth={2} transform="translate(0 4)" />
            <path d={d} fill="none" stroke={pick(m, "#EEF2F5", "#CFE2FF")} strokeWidth={4.4 + (k % 3) * 1.4} strokeLinecap="round" />
          </g>
        ))}
      </g>
      <path d={facade(CX, b - 8, b, rx, ry, n)} fill={pick(m, "#1E2630", "#0B101B")} />
      <Lights m={m} d={nearLine(CX, b - 4, rx * 0.97, ry, n)} width={3} dash="6 5" />
      <path d={facade(CX, top, b, rx, ry, n)} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      {/* The roof: a dark outer ring and, recessed inside it, the light retractable panel with its slats. */}
      <path d={loop(CX, top, rx, ry, n)} fill={pick(m, "#3E4752", "#1E2636")} stroke={INK} strokeWidth={1.6} />
      <path d={loop(CX, top - 1, rx * 0.62, ry * 0.5, 9)} fill={pick(m, "#E4E9ED", "#3A4660")} stroke={INK} strokeWidth={1.1} />
      <path d={slats} clipPath={`url(#${slot})`} stroke={INK} strokeOpacity={0.3} strokeWidth={0.8} />
      <Haze m={m} cy={top} rx={rx * 0.7} ry={ry * 1.4} className={hz} />
    </g>
  );
};

/* ───────── Barcelona Grand Stadium: a vast open bowl, blue below and garnet above, one flat roof ───────── */
// Inspiration: Camp Nou (open three-tier bowl, blaugrana seat mosaic, the new thin roof ring).
const barcelona: Scene = (m, hz) => {
  const top = 128, rx = 194, ry = 50, n = 2.3, b = FOOT - ry;
  const wall = m.id("bw");
  const gallery = (o: number) => <path key={o} d={facade(CX, top + o, top + o + 6, rx, ry, n)} fill={pick(m, "#3C3D46", "#F2C46C")} opacity={pick(m, 1, 0.85)} />;
  // The one flat roof, over the main stand on the far side only.
  const canopy = `${poly([...farHalf(CX, top - 12, rx * 0.84, ry * 1.0, n).slice(14, 43), ...farHalf(CX, top - 3, rx * 0.62, ry * 0.56, n).slice(14, 43).reverse()])}Z`;
  const canopyRibs = farHalf(CX, top - 12, rx * 0.84, ry * 1.0, n).slice(15, 43).filter((_, i) => i % 3 === 0).map(([x, y]) => `M${x} ${y}L${rd(CX + (x - CX) * 0.74)} ${rd(top - 3 - (top - 12 - y) * 0.56)}`).join("");
  return (
    <g>
      <Ridge fill={landFar(m)} pts={[[-80, 136], [30, 128], [110, 140], [220, 122], [300, 130], [380, 120], [480, 138]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs><WallGrad id={wall} base={nightWall(m, "#C9C6BE", "#2C3142")} edge={pick(m, "#8E8A80", "#141824")} /></defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      {[8, 22, 36].map(gallery)}
      {/* Open concrete bays between the columns. */}
      <path d={ribs(CX, top + 42, b, rx, ry, n, 40)} stroke={pick(m, "#4A4B55", "#0E1119")} strokeWidth={4.5} />
      <path d={ribs(CX, top + 42, b, rx, ry, n, 40)} stroke={pick(m, "#E3DFD5", "#3A4050")} strokeWidth={1.6} transform="translate(5 0)" />
      {/* Stair blocks at the corners. */}
      {[-1, 1].map((sx) => (
        <g key={sx}>
          <rect x={CX + sx * rx * 0.86 - 12} y={top + 8} width={24} height={b + ry * 0.5 - top - 8} rx={4} fill={pick(m, "#B3AEA4", "#262B38")} stroke={INK} strokeWidth={1.2} />
          <path d={Array.from({ length: 6 }, (_, k) => `M${CX + sx * rx * 0.86 - 10} ${top + 14 + k * 10}L${CX + sx * rx * 0.86 + 10} ${top + 19 + k * 10}`).join("")} stroke={pick(m, "#5A5850", "#FFE3A0")} strokeOpacity={pick(m, 0.9, 0.5)} strokeWidth={1.6} />
        </g>
      ))}
      {/* Blue lower tier, garnet upper tier, blue wedges at both ends. */}
      {/* Three tiers split by dark concourse bands: garnet and blue blocks up top, blue below, a small pitch far down. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#A3194E", "#1E4AA1", "#24242E", "#1E4AA1", "#24242E", "#1E4AA1"]} />
      {[-1, 1].map((s) => (
        <path key={s} d={`M${CX + s * rx * 0.98} ${top}L${CX + s * rx * 0.62} ${top - ry * 0.16}L${CX + s * rx * 0.62} ${top + ry * 0.2}Z`} fill="#1E4AA1" opacity={0.9} />
      ))}
      {/* Radial aisles break the rings into seating blocks. */}
      <path d={Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        const o = wallAt(CX, rx * 0.99, ry * 0.99, n, a);
        const q = wallAt(CX, rx * 0.6, ry * 0.6, n, a);
        const sg = Math.sin(a) < 0 ? -1 : 1;
        return `M${o.x} ${rd(top + sg * o.dy)}L${q.x} ${rd(top + 4 + sg * q.dy)}`;
      }).join("")} stroke={pick(m, "#E8E2D4", "#5A6070")} strokeOpacity={0.8} strokeWidth={1.4} />
      <path d={loop(CX, top, rx, ry, n)} fill="none" stroke={INK} strokeWidth={1.6} />
      <path d={canopy} fill={pick(m, "#C9CED3", "#4A5470")} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
      <path d={canopyRibs} stroke={pick(m, "#FFFFFF", "#7E8AA6")} strokeWidth={1.4} />
      <path d={poly(farHalf(CX, top - 12, rx * 0.84, ry * 1.0, n).slice(14, 43))} fill="none" stroke={INK} strokeWidth={3.2} />
      <Haze m={m} cy={top - 4} rx={rx * 0.85} ry={ry * 1.5} className={hz} />
    </g>
  );
};

/* ───────── London Arch Stadium: white lattice arch over a round bowl ───────── */
// Inspiration: Wembley Stadium (133 m lattice arch).
const london: Scene = (m, hz) => {
  const top = 108, rx = 150, ry = 36, n = 2.6, b = FOOT - ry;
  const wall = m.id("lw");
  const a0: Pt = [44, 172], c: Pt = [206, -150], a1: Pt = [362, 160];
  const at = (t: number): Pt => [
    (1 - t) ** 2 * a0[0] + 2 * (1 - t) * t * c[0] + t * t * a1[0],
    (1 - t) ** 2 * a0[1] + 2 * (1 - t) * t * c[1] + t * t * a1[1],
  ];
  const arch = `M${a0[0]} ${a0[1]}Q${c[0]} ${c[1]} ${a1[0]} ${a1[1]}`;
  const behind = m.id("lb");
  const cables = [0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74]
    .map((t) => {
      const [x, y] = at(t);
      const far = top - 4 - ry * 0.62;
      return `M${rd(x)} ${rd(y)}L${rd(x)} ${rd(far)}M${rd(x)} ${rd(y)}L${rd(CX + (x - CX) * 0.9)} ${rd(top - 4 + ry * 0.5)}`;
    })
    .join("");
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-60, 30, 24], [-20, 24, 34], [12, 26, 20], [330, 22, 26], [358, 28, 18], [392, 30, 30]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={nightWall(m, "#CBD5DE", "#25314B")} edge={pick(m, "#8494A4", "#111829")} />
        <clipPath id={behind}><path d={`M-200 -200H600V400H-200Z${facade(CX, top, b, rx, ry, n)}`} clipRule="evenodd" /></clipPath>
      </defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 6, b, rx, ry, n, 44)} stroke={pick(m, "#8A99A8", "#0B1120")} strokeWidth={0.9} />
      <path d={facade(CX, top + 34, top + 40, rx, ry, n)} fill={pick(m, "#7D8C9B", "#FFE3A0")} opacity={pick(m, 1, 0.7)} />
      <Lights m={m} d={nearLine(CX, top + 62, rx * 0.97, ry, n)} />
      <Bowl m={m} top={top - 3} rx={rx} ry={ry} n={n} tiers={["#C8102E", "#A80D26", "#C8102E"]} />
      <RoofRing y={top - 4} rx={rx * 1.02} ry={ry * 1.04} n={n} inner={0.68} fill={pick(m, "#F3F5F7", "#3B4762")} />
      <path d={cables} stroke={INK} strokeOpacity={0.45} strokeWidth={0.6} />
      {/* The arch stands behind the wall: its feet are outside the far side of the bowl. */}
      <g clipPath={`url(#${behind})`}>
        {m.night && <path d={arch} fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={16} />}
        <path d={arch} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d={arch} fill="none" stroke={pick(m, "#FFFFFF", "#F4F7FF")} strokeWidth={6.4} strokeLinecap="round" />
        <path d={arch} fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={0.8} strokeDasharray="2.4 2.4" />
      </g>
      <Haze m={m} cy={top - 6} rx={rx * 0.8} ry={ry * 1.5} className={hz} />
    </g>
  );
};

/** A fat round tower wrapped in a shallow spiral ramp. */
function SpiralTower({ m, x, y1, y2, w }: { m: Mode; x: number; y1: number; y2: number; w: number }) {
  const clip = m.id(`st${Math.round(x)}${Math.round(y2)}`);
  const lines = Array.from({ length: Math.ceil((y1 - y2) / 6) + 4 }, (_, i) => `M${x - w / 2 - 2} ${rd(y2 + i * 6)}L${x + w / 2 + 2} ${rd(y2 + i * 6 - w * 0.45)}`).join("");
  return (
    <g>
      <defs><clipPath id={clip}><rect x={x - w / 2} y={y2} width={w} height={y1 - y2} /></clipPath></defs>
      <rect x={x - w / 2} y={y2} width={w} height={y1 - y2} fill={pick(m, "#E2DDD2", "#3A4052")} />
      <path d={lines} clipPath={`url(#${clip})`} stroke={pick(m, "#8E877A", "#FFE09A")} strokeOpacity={pick(m, 1, 0.75)} strokeWidth={1.8} />
      <rect x={x - w / 2} y={y2} width={w * 0.3} height={y1 - y2} fill="#000" opacity={0.12} />
      <rect x={x - w / 2} y={y2} width={w} height={y1 - y2} fill="none" stroke={INK} strokeWidth={1.3} />
      <ellipse cx={x} cy={y2} rx={w / 2} ry={w * 0.16} fill={pick(m, "#CFC9BC", "#2E3445")} stroke={INK} strokeWidth={1.2} />
    </g>
  );
}

/* ───────── Milan Towers Stadium: spiral ramp towers, a ramp lattice and red girders like horns ───────── */
// Inspiration: San Siro / Stadio Giuseppe Meazza (eleven spiral towers, red roof girders on the four corner towers).
const milan: Scene = (m, hz) => {
  const top = 106, rx = 150, ry = 32, n = 3.2, b = FOOT - ry;
  const roofY = top - 20;
  const wall = m.id("sw");
  const wclip = m.id("swc");
  // The ramps wrap the whole outside as a criss-cross lattice.
  const lattice = Array.from({ length: 30 }, (_, i) => `M${-40 + i * 16} ${top - 10}l40 ${b + ry - top + 20}M${-40 + i * 16} ${b + ry + 10}l40 ${-(b + ry - top + 20)}`).join("");
  const red = "#D4202C";
  const tx = rx * 0.9;
  const nearY = roofY + ry * 0.7;
  const farY = roofY - ry * 0.7;
  const gy = (y: number) => y - 14;
  // Long straight red box girders round the roof edge, crossing at the corner towers and running on past them, rising.
  const beams = [
    `M${CX - tx} ${gy(nearY)}H${CX + tx}`,
    `M${CX - tx * 0.92} ${gy(farY)}H${CX + tx * 0.92}`,
    `M${CX - tx * 0.92} ${gy(farY)}L${CX - tx} ${gy(nearY)}`,
    `M${CX + tx * 0.92} ${gy(farY)}L${CX + tx} ${gy(nearY)}`,
  ].join("");
  // Each corner's girders run on past the tower and taper as they rise.
  const horn = (x: number, y: number, s: number, len: number) => `M${rd(x)} ${rd(y - 5)}L${rd(x + s * len)} ${rd(y - len * 0.62)}L${rd(x + s * len)} ${rd(y - len * 0.62 + 4)}L${rd(x)} ${rd(y + 5)}Z`;
  const horns = [-1, 1].map((s) => `${horn(CX + s * tx, gy(nearY), s, 58)}${horn(CX + s * tx * 0.92, gy(farY), s, 48)}`).join("");
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-50, 28, 26], [-14, 20, 18], [350, 26, 22], [380, 22, 30]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <SpiralTower m={m} x={CX - tx * 0.92} y1={top} y2={gy(farY) - 16} w={30} />
      <SpiralTower m={m} x={CX + tx * 0.92} y1={top} y2={gy(farY) - 16} w={30} />
      <defs>
        <WallGrad id={wall} base={nightWall(m, "#D8D1C2", "#2C3142")} edge={pick(m, "#9C9382", "#151923")} />
        <clipPath id={wclip}><path d={facade(CX, top, b, rx, ry, n)} /></clipPath>
      </defs>
      <path d={facade(CX, top - 12, top, rx, ry, n)} fill={pick(m, "#A89F8E", "#1B1F2B")} stroke={INK} strokeWidth={1.2} />
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} />
      <path d={lattice} clipPath={`url(#${wclip})`} stroke={pick(m, "#8A8170", "#F5D58C")} strokeOpacity={pick(m, 0.55, 0.35)} strokeWidth={2.2} />
      <path d={facade(CX, top, b, rx, ry, n)} fill="none" stroke={INK} strokeWidth={1.6} />
      <Bowl m={m} top={top - 12} rx={rx} ry={ry} n={n} tiers={["#B23A3A", "#2E4E8F", "#B23A3A", "#2E4E8F"]} />
      <path d={`${loop(CX, roofY + 4, rx * 0.98, ry * 0.98, 6)}${loop(CX, roofY + 6, rx * 0.62, ry * 0.58, 6)}`} fill={pick(m, "#C9CED3", "#384057")} fillOpacity={0.88} fillRule="evenodd" stroke={INK} strokeWidth={1.2} />
      {[-0.62, -0.31, 0, 0.31, 0.62].map((k) => <SpiralTower key={k} m={m} x={CX + rx * k} y1={b + ry + 2} y2={top + ry + 6} w={18} />)}
      {/* Massive flat box girders: a grid over the roof, crossing at the corner towers. */}
      <path d={beams} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="square" strokeLinejoin="round" />
      <path d={beams} fill="none" stroke={red} strokeWidth={10.4} strokeLinecap="square" strokeLinejoin="round" />
      <path d={beams} fill="none" stroke="#8E1018" strokeWidth={0.8} strokeDasharray="4 3" />
      <path d={horns} fill={red} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      {[-1, 1].map((k) => <SpiralTower key={k} m={m} x={CX + k * tx} y1={b + ry * 0.86} y2={gy(nearY) - 20} w={34} />)}
      <Haze m={m} cy={roofY} rx={rx * 0.8} ry={ry * 1.5} className={hz} />
    </g>
  );
};

/* ───────── Munich Glow Stadium: inflated diamond cushions that glow at night ───────── */
// Inspiration: Allianz Arena (ETFE cushion skin lit red / blue / white).
const munich: Scene = (m, hz) => {
  const top = 108, rt = 136, ryt = 30, rb = 122, ryb = 26, b = FOOT - ryb;
  const body = `M${CX + rt} ${top}A${rt} ${ryt} 0 0 1 ${CX - rt} ${top}C${CX - 170} ${top + 22} ${CX - 172} ${b - 34} ${CX - rb} ${b}A${rb} ${ryb} 0 0 0 ${CX + rb} ${b}C${CX + 172} ${b - 34} ${CX + 170} ${top + 22} ${CX + rt} ${top}Z`;
  const grad = m.id("ag");
  const pat = m.id("ap");
  const clip = m.id("ac");
  const glow = m.id("agl");
  const line = pick(m, "#8C9BAA", "#FF9DAA");
  return (
    <g>
      <Ridge fill={landFar(m)} pts={[[-120, 150], [-40, 128], [10, 140], [60, 116], [110, 136], [170, 124], [250, 138], [310, 112], [360, 132], [420, 118], [500, 146]]} />
      <path d="M50 122L60 116L70 124L64 122L58 126ZM300 118L310 112L321 120L314 118L307 122Z" fill={pick(m, "#FFFFFF", "#C9D6EC")} opacity={0.9} />
      <defs>
        <radialGradient id={grad} cx="50%" cy="45%" r="62%">
          <stop offset="0" stopColor={pick(m, "#FBFCFD", "#FF5468")} />
          <stop offset="0.7" stopColor={pick(m, "#E2E7EC", "#E3223A")} />
          <stop offset="1" stopColor={pick(m, "#AAB5C0", "#86101F")} />
        </radialGradient>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#FF2E48" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FF2E48" stopOpacity={0} />
        </radialGradient>
        <pattern id={pat} width={15} height={11} patternUnits="userSpaceOnUse">
          <path d="M7.5 0.6L14.4 5.5L7.5 10.4L0.6 5.5Z" fill="#fff" fillOpacity={pick(m, 0.35, 0.12)} stroke={line} strokeWidth={0.9} />
        </pattern>
        <clipPath id={clip}><path d={body} /></clipPath>
      </defs>
      {m.night && <ellipse cx={CX} cy={top + 40} rx={250} ry={110} fill={`url(#${glow})`} />}
      <Footprint m={m} rx={rb + 10} ry={ryb} />
      <path d={body} fill={`url(#${grad})`} />
      <rect x={CX - 180} y={top - 10} width={360} height={b + ryb - top + 14} fill={`url(#${pat})`} clipPath={`url(#${clip})`} />
      <path d={body} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <ellipse cx={CX} cy={top} rx={rt} ry={ryt} fill={pick(m, "#E3E8EC", "#C21D33")} stroke={INK} strokeWidth={1.6} />
      <path d={`${loop(CX, top, rt, ryt)}`} fill={`url(#${pat})`} opacity={0.7} />
      <Bowl m={m} top={top + 1} rx={rt * 0.64} ry={ryt * 0.6} tiers={["#C23A44", "#8E99A6", "#C23A44"]} />
      <Haze m={m} cy={top + 30} rx={210} ry={90} color="#FF4B60" className={hz} />
    </g>
  );
};

/* ───────── Dortmund Pylons Stadium: a pale box hung from eight yellow A-frame masts ───────── */
// Inspiration: Westfalenstadion / Signal Iduna Park (eight yellow pylons, the big south terrace).
/** A yellow lattice A-frame mast leaning out from the ground, its top at (tx, ty). */
function AFrame({ x, y, tx, ty, spread }: { x: number; y: number; tx: number; ty: number; spread: number }) {
  const legs = `M${x - spread} ${y}L${tx} ${ty}L${x + spread} ${y}`;
  const zig = Array.from({ length: 9 }, (_, i) => {
    const t0 = i / 9;
    const t1 = (i + 1) / 9;
    const L = (t: number): Pt => [rd(x - spread + (tx - x + spread) * t), rd(y + (ty - y) * t)];
    const R = (t: number): Pt => [rd(x + spread + (tx - x - spread) * t), rd(y + (ty - y) * t)];
    const [a, c] = i % 2 ? [L(t0), R(t1)] : [R(t0), L(t1)];
    return `M${a[0]} ${a[1]}L${c[0]} ${c[1]}`;
  }).join("");
  return (
    <g>
      <path d={legs} fill="none" stroke={INK} strokeWidth={4.6} strokeLinejoin="round" />
      <path d={legs} fill="none" stroke="#FFCC00" strokeWidth={2.8} strokeLinejoin="round" />
      <path d={zig} stroke="#C99A00" strokeWidth={0.9} />
    </g>
  );
}

const dortmund: Scene = (m, hz) => {
  const top = 128, rx = 150, ry = 42, n = 9, b = FOOT - ry;
  const blocks = m.id("dbk");
  const yellow = "#FFCC00";
  const wall = m.id("dw");
  const rim = m.id("dr");
  // Two masts per side near the corners, standing outside the stands and leaning out.
  const nearM = [-1, 1].map((s) => ({ x: CX + s * rx * 0.66, y: FOOT + 6, tx: CX + s * (rx * 0.66 + 16), ty: 34 }));
  const farM = [-1, 1].map((s) => ({ x: CX + s * rx * 0.6, y: top - ry, tx: CX + s * (rx * 0.6 + 12), ty: 26 }));
  const endM = [-1, 1].flatMap((s) => [{ x: CX + s * (rx + 10), y: top + 34, tx: CX + s * (rx + 34), ty: 40 }, { x: CX + s * (rx + 4), y: top - 6, tx: CX + s * (rx + 26), ty: 30 }]);
  const lip = (x: number, z: -1 | 1) => `${x} ${top + z * ry * 0.64}`;
  const cables = [...nearM.map((p) => `M${p.tx} ${p.ty}L${lip(p.tx - Math.sign(p.tx - CX) * 50, 1)}`), ...farM.map((p) => `M${p.tx} ${p.ty}L${lip(p.tx - Math.sign(p.tx - CX) * 46, -1)}`), ...endM.map((p) => `M${p.tx} ${p.ty}L${CX + Math.sign(p.tx - CX) * rx * 0.72} ${top}`)].join("");
  return (
    <g>
      <g fill={landFar(m)}>
        <path d={`M8 ${HZ}L22 104H34L48 ${HZ}Z`} />
        <circle cx={28} cy={102} r={8} fill="none" stroke={landFar(m)} strokeWidth={3} />
        <rect x={360} y={96} width={7} height={HZ - 96} />
        <rect x={376} y={112} width={6} height={HZ - 112} />
      </g>
      {farM.map((p) => <AFrame key={p.x} {...p} spread={9} />)}
      {endM.map((p) => <AFrame key={`${p.x}-${p.y}`} {...p} spread={9} />)}
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={nightWall(m, "#E3E6E9", "#232A38")} edge={pick(m, "#A6AEB6", "#10141C")} />
        <clipPath id={rim}><path d={loop(CX, top, rx * 0.98, ry * 0.98, n)} /></clipPath>
        <pattern id={blocks} width={24} height={6} patternUnits="userSpaceOnUse">
          <rect width={24} height={6} fill={yellow} />
          <rect width={12} height={6} fill="#1B1B1B" />
        </pattern>
      </defs>
      {/* A boxy pale outside with filled corners and a yellow fascia. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 12, b, rx, ry, n, 40)} stroke={pick(m, "#B4BBC2", "#0A0D12")} strokeWidth={1} />
      {/* Open concourse levels across the outside. */}
      {[16, 32].map((o) => <path key={o} d={facade(CX, top + o, top + o + 5, rx, ry, n)} fill={pick(m, "#4A525C", "#FFE3A0")} opacity={pick(m, 0.85, 0.6)} />)}
      <path d={facade(CX, top, top + 7, rx, ry, n)} fill={yellow} stroke={INK} strokeWidth={1.1} />
      <Lights m={m} d={nearLine(CX, top + 40, rx * 0.97, ry, n)} />
      <Bowl m={m} top={top} rx={rx * 0.98} ry={ry * 0.98} n={n} tiers={[`url(#${blocks})`, yellow, `url(#${blocks})`, "#1B1B1B"]} />
      {/* The south end: one huge steep yellow terrace. */}
      <g clipPath={`url(#${rim})`}>
        <path d={`M${CX - rx} ${top - ry}H${CX - rx * 0.5}L${CX - rx * 0.42} ${top}L${CX - rx * 0.5} ${top + ry}H${CX - rx}Z`} fill={yellow} />
        <path d={`M${CX - rx * 0.5} ${top - ry}L${CX - rx * 0.42} ${top}L${CX - rx * 0.5} ${top + ry}`} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={1} />
      </g>
      <RoofRing y={top - 2} rx={rx} ry={ry} n={n} inner={0.7} innerY={0.94} fill={pick(m, "#EEF0F2", "#2B3243")} />
      {/* The yellow truss along the roof's inner edge, all four sides. */}
      <path d={loop(CX, top - 1, rx * 0.71, ry * 0.68, n)} fill="none" stroke={INK} strokeWidth={5.2} />
      <path d={loop(CX, top - 1, rx * 0.71, ry * 0.68, n)} fill="none" stroke={yellow} strokeWidth={3.6} />
      <path d={loop(CX, top - 1, rx * 0.71, ry * 0.68, n)} fill="none" stroke={INK} strokeWidth={0.7} strokeDasharray="3 2.5" />
      <path d={cables} stroke={INK} strokeOpacity={0.55} strokeWidth={0.7} />
      {nearM.map((p) => <AFrame key={p.x} {...p} spread={14} />)}
      <Haze m={m} cy={top - 4} rx={rx * 0.8} ry={ry * 1.6} className={hz} />
    </g>
  );
};

/* ───────── Rio Ring Stadium: a white oval on slender pylons under a tensile roof ring, the sugarloaf behind ───────── */
// Inspiration: Maracanã (inclined pillars, membrane roof ring after 2013; Sugarloaf Mountain on the skyline).
const rio: Scene = (m, hz) => {
  const top = 138, rx = 166, ry = 38, n = 2, b = FOOT - ry;
  const rock = pick(m, "#5E8FA8", "#1D2F58");
  const face = pick(m, "#7FAAC0", "#26396A");
  const seams = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const o = wallAt(CX, rx * 1.05, ry * 1.08, n, a);
    const q = wallAt(CX, rx * 0.62, ry * 0.62, n, a);
    const s = Math.sin(a) < 0 ? -1 : 1;
    return `M${o.x} ${rd(top - 6 + s * o.dy)}L${q.x} ${rd(top - 4 + s * q.dy)}`;
  }).join("");
  return (
    <g>
      <rect x={-1600} y={152} width={3600} height={HZ - 152} fill={pick(m, "#4F8FC0", "#0D1D3A")} />
      <Ridge fill={landFar(m)} pts={[[-100, 150], [0, 142], [90, 150], [180, 134], [260, 144], [330, 128], [420, 146]]} />
      {/* The sugarloaf: a tall leaning rock dome, its small neighbour, the cable car between them. */}
      <path d={`M-58 ${HZ}C-56 128 -40 116 -26 122C-18 128 -16 150 -14 ${HZ}Z`} fill={rock} />
      <path d={`M-10 ${HZ}C-8 120 0 58 26 32C40 20 56 26 62 60C68 96 70 140 74 ${HZ}Z`} fill={rock} />
      <path d="M26 32C40 20 56 26 62 60C66 84 58 70 46 52C38 40 32 36 26 32Z" fill={face} />
      <path d={`M-10 ${HZ - 6}C10 ${HZ - 10} 50 ${HZ - 12} 74 ${HZ - 6}V${HZ}H-10Z`} fill={pick(m, "#4D8A5A", "#163024")} />
      <path d="M-26 122L30 36" stroke={pick(m, "#38546A", "#7A8CB0")} strokeWidth={0.8} />
      <rect x={-6} y={84} width={6} height={5} rx={1} fill={pick(m, "#E04A3A", "#FFD27A")} stroke={INK} strokeWidth={0.6} />
      <rect x={14} y={54} width={6} height={5} rx={1} fill={pick(m, "#E04A3A", "#FFD27A")} stroke={INK} strokeWidth={0.6} />
      <g transform="translate(30 0)">
        <Footprint m={m} rx={rx} ry={ry} />
        <path d={facade(CX, top, b, rx, ry, n)} fill={pick(m, "#3A4250", "#111829")} stroke={INK} strokeWidth={1.6} />
        {/* A dark recessed concourse behind inclined white pillars, and the long access ramps on one side. */}
        <path d={Array.from({ length: 30 }, (_, i) => {
          const { x, dy } = wallAt(CX, rx, ry, n, Math.PI * (0.03 + (0.94 * i) / 29));
          const lean = (x - CX) * 0.05;
          return `M${rd(x - 2)} ${rd(b + dy)}L${rd(x + lean - 3.2)} ${rd(top + 8 + dy)}H${rd(x + lean + 3.2)}L${rd(x + 2)} ${rd(b + dy)}Z`;
        }).join("")} fill={pick(m, "#FAFAF8", "#3A4560")} stroke={INK} strokeWidth={0.7} />
        <path d={facade(CX, top + 30, top + 35, rx, ry, n)} fill={pick(m, "#FAFAF8", "#3E4966")} stroke={INK} strokeWidth={0.8} />
        <path d={`M${CX - rx * 0.92} ${top + 42}L${CX - rx * 0.5} ${b + ry * 0.9}L${CX - rx * 0.42} ${b + ry * 0.9}L${CX - rx * 0.84} ${top + 42}Z`} fill={pick(m, "#F1F1EE", "#2E3852")} stroke={INK} strokeWidth={1} />
        <path d={`M${CX - rx * 0.72} ${top + 50}L${CX - rx * 0.3} ${b + ry * 0.98}L${CX - rx * 0.22} ${b + ry * 0.98}L${CX - rx * 0.64} ${top + 50}Z`} fill={pick(m, "#F1F1EE", "#2E3852")} stroke={INK} strokeWidth={1} />
        <Lights m={m} d={nearLine(CX, top + 56, rx * 0.96, ry, n)} dash="1.5 6" />
        <path d={facade(CX, top, top + 7, rx, ry, n)} fill={pick(m, "#FAFAF8", "#3E4966")} stroke={INK} strokeWidth={1.1} />
        <Bowl m={m} top={top} rx={rx} ry={ry} tiers={["#1F55B5", "#F4C51B", "#FFFFFF", "#1F55B5"]} />
        {/* The white tensile roof over nearly every seat, a clean oval left open over the pitch. */}
        <path d={`${loop(CX, top - 6, rx * 1.05, ry * 1.08)}${loop(CX, top - 4, rx * 0.62, ry * 0.62)}`} fill={pick(m, "#FBFBFB", "#4A5573")} fillRule="evenodd" stroke={INK} strokeWidth={1.4} />
        <path d={seams} stroke={INK} strokeOpacity={0.22} strokeWidth={0.7} />
        <Haze m={m} cy={top - 6} rx={rx * 0.7} ry={ry * 1.3} className={hz} />
      </g>
    </g>
  );
};

/* ───────── Mexico City Volcano Stadium: a vast bowl behind tall pylons, a red-edged roof ring, the volcano behind ───────── */
// Inspiration: Estadio Azteca (concrete fins and ramps, cantilever roof ring; Popocatépetl on the skyline).
const mexico: Scene = (m, hz) => {
  const top = 112, rx = 180, ry = 44, n = 2.4, b = FOOT - ry;
  const wall = m.id("xw");
  const roofBays = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const o = wallAt(CX, rx * 1.02, ry * 1.04, n, a);
    const q = wallAt(CX, rx * 0.82, ry * 0.76, n, a);
    const s = Math.sin(a) < 0 ? -1 : 1;
    return `M${o.x} ${rd(top - 8 + s * o.dy)}L${q.x} ${rd(top - 7 + s * q.dy)}`;
  }).join("");
  return (
    <g>
      <path d={`M120 ${HZ}L170 96L192 90L214 98L238 86L262 100L300 ${HZ}Z`} fill={pick(m, "#93B8D4", "#16264A")} />
      <path d="M164 104L170 96L192 90L214 98L238 86L254 96L240 94L226 100L212 96L194 98L180 96Z" fill={pick(m, "#FFFFFF", "#C9D6EC")} opacity={0.9} />
      {/* The volcano, snow-capped and smoking. */}
      <path d={`M230 ${HZ}L358 30Q372 22 386 30L540 ${HZ}Z`} fill={pick(m, "#7FAACB", "#1A2B50")} />
      <path d="M332 56L358 30Q372 22 386 30L412 56L400 52L390 60L378 51L366 59L354 51L342 58Z" fill={pick(m, "#FFFFFF", "#C9D6EC")} />
      <path d="M372 20q-4 -8 4 -12q2 -9 12 -6q8 -6 14 2q9 0 8 9" fill="none" stroke={pick(m, "#FFFFFF", "#9AA8C4")} strokeOpacity={0.75} strokeWidth={4.5} strokeLinecap="round" />
      <Ridge fill={land(m)} pts={[[-100, 150], [10, 142], [80, 152], [150, 168]]} />
      <path d="M16 168V70M11 168H21" stroke={pick(m, "#E9E4D8", "#3A4560")} strokeWidth={3.2} />
      <path d="M16 70L8 58L15 64L16 56L17 64L24 58Z" fill="#F2C230" stroke={INK} strokeWidth={0.7} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs><WallGrad id={wall} base={nightWall(m, "#3E434B", "#1B1F2A")} edge={pick(m, "#2A2E35", "#0D1018")} /></defs>
      {/* Deep dark galleries behind chunky concrete supports that splay outwards; a shadowed concourse at mid-height. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      {[20, 40].map((o) => <path key={o} d={facade(CX, top + o, top + o + 5, rx, ry, n)} fill={pick(m, "#C6CBD0", "#3A4255")} stroke={INK} strokeWidth={0.8} />)}
      <Lights m={m} d={nearLine(CX, top + 22, rx * 0.97, ry, n)} />
      <path d={Array.from({ length: 20 }, (_, i) => {
        const { x, dy } = wallAt(CX, rx, ry, n, Math.PI * (0.04 + (0.92 * i) / 19));
        const lean = (x - CX) * 0.07;
        return `M${rd(x - 5)} ${rd(b + dy)}L${rd(x + lean - 3)} ${rd(top - 6 + dy)}H${rd(x + lean + 3)}L${rd(x + 5)} ${rd(b + dy)}Z`;
      }).join("")} fill={pick(m, "#D5D9DD", "#3A4255")} stroke={INK} strokeWidth={0.9} />
      {/* Ramp towers at both ends. */}
      {[-1, 1].map((s) => <rect key={s} x={CX + s * rx * 0.97 - 10} y={top + 8} width={20} height={b - top} rx={6} fill={pick(m, "#BFC4C9", "#2E3546")} stroke={INK} strokeWidth={1.2} />)}
      {/* Long touchline stands with rounded ends: a grey upper tier over a red lower one. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#B9BEC5", "#C8323C", "#2A2E35", "#B9BEC5", "#C8323C", "#9FA6AE"]} />
      {/* The light cantilever roof over the upper tier, in radial steel bays, its outer edge a tall red band. */}
      <RoofRing y={top - 8} rx={rx * 1.02} ry={ry * 1.04} n={n} inner={0.82} innerY={0.9} fill={pick(m, "#9CA4AC", "#2E3546")} />
      <path d={roofBays} stroke={INK} strokeOpacity={0.3} strokeWidth={0.7} />
      <path d={facade(CX, top - 10, top, rx * 1.02, ry * 1.04, n)} fill="#D2232A" stroke={INK} strokeWidth={1} />
      <Haze m={m} cy={top - 4} rx={rx * 0.85} ry={ry * 1.4} className={hz} />
    </g>
  );
};

/** A painted tin house: [x, width, height, colour]. */
function TinHouses({ m, items }: { m: Mode; items: [number, number, number, string][] }) {
  return (
    <g>
      {items.map(([x, w, h, c], i) => {
        const y = 230 - h;
        return (
          <g key={i}>
            <path d={`M${x} ${y + 4}L${x + w / 2} ${y - 3}L${x + w} ${y + 4}V230H${x}Z`} fill={c} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
            <path d={Array.from({ length: Math.floor(w / 4) }, (_, k) => `M${x + 2 + k * 4} ${y + 6}V229`).join("")} stroke={INK} strokeOpacity={0.18} strokeWidth={0.8} />
            <rect x={x + w * 0.25} y={y + 9} width={w * 0.22} height={8} fill={m.night ? "#FFD98A" : INK} opacity={m.night ? 0.95 : 0.75} />
            <rect x={x + w * 0.58} y={y + 9} width={w * 0.22} height={8} fill={m.night ? "#FFD98A" : INK} opacity={m.night ? 0.6 : 0.75} />
          </g>
        );
      })}
    </g>
  );
}

/* ───────── Buenos Aires Steep Stadium: three steep sides and one flat wall of boxes ───────── */
// Inspiration: La Bombonera (D-shaped, near-vertical flat side of stacked boxes; painted tin houses of the port quarter).
const buenosaires: Scene = (m, hz) => {
  const top = 82, rx = 150, ry = 46, b = FOOT - ry, n = 6;
  const blue = "#163C96";
  const gold = "#F6C21C";
  const wall = m.id("bw2");
  const d = `${poly(nearHalf(CX, top, rx, ry, n))}Z`;
  const dclip = m.id("bd");
  const sx = rx * 0.94;
  const standTop = top - 30;
  // The flat side: a sheer wall of narrow stacked boxes.
  const slits = Array.from({ length: 4 }, (_, i) => standTop + 6 + i * 6);
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-60, 26, 26], [-26, 18, 34], [330, 24, 30], [362, 30, 22], [400, 22, 36]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <rect x={CX - sx} y={standTop} width={sx * 2} height={top - standTop} fill={pick(m, blue, "#132E6E")} stroke={INK} strokeWidth={1.6} />
      {slits.map((y, i) => (
        <g key={y}>
          <rect x={CX - sx + 5} y={y} width={sx * 2 - 10} height={3} fill={pick(m, "#141C2C", "#0E1526")} />
          <Lights m={m} d={`M${CX - sx + 8} ${y + 1.5}H${CX + sx - 8}`} width={2.2} dash={i % 2 ? "4 3" : "6 2"} />
          <rect x={CX - sx + 4} y={y + 3.4} width={sx * 2 - 8} height={1.2} fill={gold} opacity={0.85} />
        </g>
      ))}
      <path d={`M${CX - sx - 6} ${standTop}L${CX - sx + 4} ${standTop - 8}H${CX + sx - 4}L${CX + sx + 6} ${standTop}Z`} fill={pick(m, "#E8EDF2", "#3A4560")} stroke={INK} strokeWidth={1.3} />
      <defs>
        <WallGrad id={wall} base={pick(m, "#2353BC", "#1A3478")} edge={pick(m, "#13317A", "#0B1838")} />
        <clipPath id={dclip}><path d={d} /></clipPath>
      </defs>
      {/* Three steep tiers of blue seats, a yellow band on each, packed tight to the pitch. */}
      <g clipPath={`url(#${dclip})`}>
        {[blue, gold, blue, gold, blue, gold, blue].map((c, i) => (
          <path key={i} d={loop(CX, top - 6 + i * 1.6, rx * (1 - i * 0.06), ry * (1 - i * 0.085), n)} fill={c} />
        ))}
        <rect x={CX - rx * 0.5} y={top - 6} width={rx} height={ry * 0.62} fill={pick(m, "#45A355", "#2F8A45")} />
        <g fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={0.8}>
          <rect x={CX - rx * 0.46} y={top - 4} width={rx * 0.92} height={ry * 0.56} />
          <path d={`M${CX - rx * 0.46 + 16} ${top + ry * 0.06}H${CX - rx * 0.46}M${CX - rx * 0.46 + 16} ${top + ry * 0.06}V${top + ry * 0.4}H${CX - rx * 0.46}M${CX + rx * 0.46 - 16} ${top + ry * 0.06}H${CX + rx * 0.46}M${CX + rx * 0.46 - 16} ${top + ry * 0.06}V${top + ry * 0.4}H${CX + rx * 0.46}`} />
          <ellipse cx={CX} cy={top + ry * 0.24} rx={10} ry={5} />
        </g>
        <path d={`M${CX} ${top - 4}V${top + ry * 0.52}`} stroke="#fff" strokeOpacity={0.85} strokeWidth={0.8} />
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={1.6} />
      {/* The outside: blue, three bold yellow stripes. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      {[22, 64].map((o) => <path key={o} d={facade(CX, top + o, top + o + 16, rx, ry, n)} fill={gold} />)}
      <path d={ribs(CX, top + 4, b, rx, ry, n, 22)} stroke={pick(m, "#0E2460", "#08112A")} strokeWidth={2} />
      <Lights m={m} d={nearLine(CX, top + 30, rx * 0.95, ry, n)} />
      <TinHouses m={m} items={[[-30, 24, 40, "#E0413A"], [-8, 20, 32, "#2E9E5B"], [10, 22, 44, "#F2C12E"], [30, 20, 30, "#2F6FCF"], [48, 22, 36, "#F08A2C"], [330, 22, 34, "#2F6FCF"], [350, 20, 44, "#E0413A"], [368, 24, 30, "#2E9E5B"], [390, 22, 38, "#8E44AD"], [410, 22, 30, "#F2C12E"]]} />
      <Haze m={m} cy={top - 20} rx={rx * 0.85} ry={60} className={hz} />
    </g>
  );
};

/* ───────── Tbilisi Mountain Stadium: a stone arcade, a mosaic bowl round a track, the TV tower on the ridge ───────── */
// Inspiration: Boris Paichadze Dinamo Arena (two-tier oval, roof over the west stand; Mtatsminda and its TV tower behind).
const tbilisi: Scene = (m, hz) => {
  const top = 122, rx = 168, ry = 42, n = 2.2, b = FOOT - ry;
  const wall = m.id("tw");
  const mosaic = m.id("tm");
  const tx = 318, ty = 92;
  // The roof over the whole far side, wrapping into both bends: a thin leading edge and its dark underside.
  const outerR = farHalf(CX, top - 10, rx * 1.0, ry * 1.02, n).slice(4, 53);
  const innerR = farHalf(CX, top - 5, rx * 0.84, ry * 0.7, n).slice(4, 53);
  const canopy = `${poly([...outerR, ...innerR.reverse()])}Z`;
  const church = pick(m, "#D9C9A6", "#2F3B5C");
  return (
    <g>
      <Ridge fill={pick(m, "#6E9C66", "#162A2A")} pts={[[-120, 140], [-20, 122], [60, 112], [140, 118], [220, 104], [280, 98], [tx, ty], [360, 100], [440, 124], [520, 140]]} />
      {/* A Georgian church: a tall drum under a cone dome, on the far hill. */}
      <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round" fill={church}>
        <rect x={0} y={100} width={34} height={14} />
        <path d="M-2 100L17 93L36 100Z" />
        <rect x={11} y={78} width={12} height={16} />
        <path d="M10 78L17 62L24 78Z" />
      </g>
      <path d="M17 62V55M15 57H19" stroke={INK} strokeWidth={0.9} />
      <Mast x={tx} y1={ty + 2} y2={10} b={12} t={1.6} fill={pick(m, "#EEF0F2", "#3B4660")} />
      <path d={`M${tx - 1.4} 10V2`} stroke={INK} strokeWidth={1.2} />
      {[24, 42, 58].map((y, i) => <rect key={y} x={tx - 7 + i} y={y} width={14 - 2 * i} height={4} fill={i === 1 ? "#E0413A" : pick(m, "#FFFFFF", "#FFE3A0")} stroke={INK} strokeWidth={0.8} />)}
      {m.night && <circle cx={tx - 1.4} cy={2} r={1.8} fill="#FF5A4A" />}
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={nightWall(m, "#B9BEC3", "#29324A")} edge={pick(m, "#7E858C", "#141A2A")} />
        <pattern id={mosaic} width={23} height={7} patternUnits="userSpaceOnUse">
          <rect width={23} height={7} fill="#1F5FBF" />
          <rect x={0} y={0} width={4} height={3} fill="#EEF2F7" />
          <rect x={9} y={1} width={6} height={2} fill="#EEF2F7" />
          <rect x={17} y={4} width={4} height={3} fill="#8C9AAE" />
          <rect x={4} y={4} width={7} height={2} fill="#EEF2F7" />
          <rect x={13} y={5} width={3} height={2} fill="#8C9AAE" />
          <rect x={20} y={0} width={3} height={2} fill="#EEF2F7" />
        </pattern>
      </defs>
      {/* Modern grey concrete: two rings of the bowl, a concourse band between them. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 4, top + 30, rx, ry, n, 56)} stroke={pick(m, "#8E959C", "#121828")} strokeWidth={1.4} />
      <path d={facade(CX, top + 30, top + 38, rx, ry, n)} fill={pick(m, "#3A424C", "#FFE3A0")} opacity={pick(m, 1, 0.65)} />
      <path d={ribs(CX, top + 40, b, rx, ry, n, 30)} stroke={pick(m, "#6E757C", "#0E1420")} strokeWidth={3.2} />
      {/* Two decks of blue-and-white mosaic seats with a clear aisle between, round a track. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={[`url(#${mosaic})`, `url(#${mosaic})`, "#2A3344", `url(#${mosaic})`, `url(#${mosaic})`]} track="#B5543C" pitchScale={0.95} />
      <path d={poly(innerR.slice().reverse())} fill="none" stroke={pick(m, "#1A1F27", "#0B0E14")} strokeWidth={4} />
      <path d={canopy} fill={pick(m, "#E4E7EA", "#3C4762")} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <Haze m={m} cy={top - 6} rx={rx * 0.85} ry={ry * 1.4} className={hz} />
    </g>
  );
};

/* ───────── Istanbul Cauldron Stadium: steep walls under a space-frame roof, across the water from domes and minarets ───────── */
// Inspiration: Istanbul's steep club grounds generally (closed bowl, flares); skyline of the Bosphorus. No one club.
function Mosque({ x, s: k, fill }: { x: number; s: number; fill: string }) {
  const y = HZ - 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill={fill}>
      <rect x={-26} y={-16} width={52} height={16} />
      <path d="M-18 -16A18 16 0 0 1 18 -16Z" />
      <path d="M-26 -12A9 8 0 0 1 -10 -12ZM10 -12A9 8 0 0 1 26 -12Z" />
      <rect x={-1} y={-36} width={2} height={6} />
      {[-36, -30, 28, 34].map((mx) => (
        <g key={mx}>
          <rect x={mx} y={-74} width={2} height={74} />
          <path d={`M${mx - 0.4} -74L${mx + 1} -88L${mx + 2.4} -74Z`} />
          <rect x={mx - 1} y={-50} width={4} height={1.6} />
          <rect x={mx - 1} y={-64} width={4} height={1.6} />
        </g>
      ))}
    </g>
  );
}

const istanbul: Scene = (m, hz) => {
  const top = 120, rx = 146, ry = 44, n = 5, b = FOOT - ry;
  const wall = m.id("iw");
  const flare = m.id("fl");
  const roofClip = m.id("ir");
  // A heavy dark truss roof over every side, a narrow opening over the pitch.
  const roof = `${loop(CX, top - 3, rx * 1.02, ry * 1.03, n)}${loop(CX, top - 1, rx * 0.7, ry * 0.56, 8)}`;
  // Triangular steel trusses framing the opening.
  const truss = arc(CX, top - 1, rx * 0.7, ry * 0.56, 8, 0, Math.PI * 2, 48).map(([x, y], i) => {
    const o: Pt = [rd(CX + (x - CX) * 1.3), rd(top - 3 + (y - top + 1) * 1.55)];
    return i % 2 ? `M${x} ${y}L${o[0]} ${o[1]}` : `M${o[0]} ${o[1]}L${x} ${y}`;
  }).join("");
  const dark = pick(m, "#1B2D52", "#0F1A34");
  // Stair aisles down the steep red stands.
  const aisles = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const o = wallAt(CX, rx * 0.7, ry * 0.56, 8, a);
    const q = wallAt(CX, rx * 0.5, ry * 0.36, 8, a);
    const s = Math.sin(a) < 0 ? -1 : 1;
    return `M${o.x} ${rd(top + s * o.dy)}L${q.x} ${rd(top + 2 + s * q.dy)}`;
  }).join("");
  return (
    <g>
      <rect x={-1600} y={146} width={3600} height={HZ - 146} fill={pick(m, "#4F8FC0", "#0D1D3A")} />
      <Ridge fill={landFar(m)} y={146} pts={[[-160, 134], [-40, 126], [60, 132], [180, 122], [300, 130], [420, 124], [520, 136]]} />
      <g transform="translate(0 -22)"><Mosque x={30} s={1.1} fill={dark} /><Mosque x={372} s={1} fill={dark} /></g>
      {/* The suspension bridge across the strait. */}
      <path d="M70 146V84M330 146V84M24 146Q70 82 70 84Q200 138 330 84Q330 82 376 146M70 116H330" fill="none" stroke={dark} strokeWidth={2.6} />
      <defs>
        <WallGrad id={wall} base={nightWall(m, "#59626E", "#1F2A40")} edge={pick(m, "#3A424C", "#10172A")} />
        <radialGradient id={flare}>
          <stop offset="0" stopColor="#FF7A3D" stopOpacity={0.95} />
          <stop offset="1" stopColor="#FF6A3D" stopOpacity={0} />
        </radialGradient>
        <clipPath id={roofClip}><path d={roof} clipRule="evenodd" /></clipPath>
      </defs>
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      {/* A solid, closed outside with two glazed bands. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={facade(CX, top + 8, top + 20, rx, ry, n)} fill={pick(m, "#8FB1CC", "#2A3D66")} />
      <path d={facade(CX, top + 34, top + 42, rx, ry, n)} fill={pick(m, "#8FB1CC", "#2A3D66")} />
      <Lights m={m} d={nearLine(CX, top + 14, rx * 0.98, ry, n)} color={pick(m, "#FFFFFF", "#BFD8FF")} width={2.4} dash="8 3" />
      <path d={facade(CX, top + 24, top + 27, rx, ry, n)} fill="#D7262E" />
      {/* Two steep red tiers rising straight from the touchlines, a dark balcony between them. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#C8102E", "#B00E28", "#9E0C24", "#1A0E14", "#C8102E", "#B00E28"]} pitchScale={1.25} />
      <path d={aisles} stroke="#F2C230" strokeOpacity={0.75} strokeWidth={1} />
      {[[-0.4, -0.22], [0.42, 0.18], [-0.05, 0.32]].map(([kx, ky]) => (
        <g key={`${kx}${ky}`}>
          <circle cx={CX + rx * kx} cy={top + ry * ky} r={7} fill={`url(#${flare})`} />
          <circle cx={CX + rx * kx} cy={top + ry * ky} r={1.8} fill="#FFE2A0" />
        </g>
      ))}
      <path d={roof} fill={pick(m, "#2E3440", "#1A1F2B")} fillRule="evenodd" />
      <path d={truss} clipPath={`url(#${roofClip})`} stroke={pick(m, "#9AA4B2", "#5A6680")} strokeWidth={1.4} />
      <path d={roof} fill="none" stroke={INK} strokeWidth={1.4} fillRule="evenodd" />
      <path d={loop(CX, top - 3, rx * 1.02, ry * 1.03, n)} fill="none" stroke={pick(m, "#C9D0D8", "#4A5570")} strokeWidth={2.4} />
      {[[-62, top - 18, 6], [-56, top - 30, 9], [-46, top - 44, 12], [-30, top - 56, 14]].map(([dx, y, r]) => (
        <circle key={dx} cx={CX + dx} cy={y} r={r} fill={pick(m, "#E8A49A", "#A0607A")} opacity={0.5} />
      ))}
      <Haze m={m} cy={top - 4} rx={rx * 0.8} ry={ry * 1.4} color="#FFD2B0" className={hz} />
    </g>
  );
};

/* ───────── Lisbon Arches Stadium: four red arches holding a light canopy ───────── */
// Inspiration: Estádio da Luz (four steel arches carrying a polycarbonate roof, red seating).
const lisbon: Scene = (m, hz) => {
  const top = 132, rx = 156, ry = 42, n = 5, b = FOOT - ry;
  const wall = m.id("pw");
  const red = "#D3202A";
  // The four roof corners (where the arches meet), on the rim's rounded corners.
  const cx = rx * 0.88, cy = ry * 0.86;
  const FL: Pt = [CX - cx, top + cy], FR: Pt = [CX + cx, top + cy], BL: Pt = [CX - cx, top - cy], BR: Pt = [CX + cx, top - cy];
  const quad = (p: Pt, q: Pt, lift: number, dx = 0) => `M${rd(p[0])} ${rd(p[1])}Q${rd((p[0] + q[0]) / 2 + dx)} ${rd((p[1] + q[1]) / 2 - lift * 2)} ${rd(q[0])} ${rd(q[1])}`;
  const at = (p: Pt, q: Pt, lift: number, dx: number, t: number): Pt => {
    const c: Pt = [(p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 - lift * 2];
    return [(1 - t) ** 2 * p[0] + 2 * (1 - t) * t * c[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * (1 - t) * t * c[1] + t * t * q[1]];
  };
  // Each side's arch, lifted over its own roof section; the end arches lean outwards so all four read apart.
  const arches: [Pt, Pt, number, number][] = [[BL, BR, 44, 0], [BL, FL, 30, -34], [BR, FR, 30, 34], [FL, FR, 38, 0]];
  // A light canopy hung from the arches: lowest at the corners, highest mid-side.
  const sway = (pts: Pt[], k: number) =>
    pts.map(([x, y], i): Pt => {
      const t = (i / (pts.length - 1)) * Math.PI * 2;
      return [x, rd(y - k * Math.cos(2 * t) ** 2)];
    });
  const canopy = `${poly(sway(arc(CX, top - 2, rx * 1.0, ry * 1.02, n, 0, Math.PI * 2, 96), 12), true)}${poly(sway(arc(CX, top - 1, rx * 0.7, ry * 0.64, n, 0, Math.PI * 2, 96), 8), true)}`;
  const hangers = arches.flatMap(([p, q, lift, dx]) => [0.25, 0.4, 0.6, 0.75].map((t) => {
    const [x, y] = at(p, q, lift, dx, t);
    return `M${rd(x)} ${rd(y)}V${rd(y + Math.max(6, lift * 0.9))}`;
  })).join("");
  const archLine = (d: string) => (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={6.2} strokeLinecap="round" />
      <path d={d} fill="none" stroke={red} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <Ridge fill={landFar(m)} pts={[[-100, 146], [0, 136], [70, 148], [150, 138], [240, 146], [320, 132], [420, 148]]} />
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs><WallGrad id={wall} base={nightWall(m, "#C9D1D8", "#212B44")} edge={pick(m, "#8C99A6", "#10172A")} /></defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={facade(CX, top + 4, top + 10, rx, ry, n)} fill={red} />
      <path d={ribs(CX, top + 12, b, rx, ry, n, 40)} stroke={pick(m, "#8696A4", "#0B1120")} strokeWidth={1} />
      <Lights m={m} d={nearLine(CX, top + 34, rx * 0.97, ry, n)} />
      {/* Three red tiers with thin white edges. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={[red, "#B81A24", "#F2F2F2", red, "#B81A24"]} />
      <path d={canopy} fill={pick(m, "#DCEFE2", "#3A4A5E")} fillOpacity={0.82} fillRule="evenodd" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      <path d={hangers} stroke={INK} strokeOpacity={0.45} strokeWidth={0.6} />
      {archLine(arches.slice(0, 3).map(([p, q, lift, dx]) => quad(p, q, lift, dx)).join(""))}
      {archLine(quad(FL, FR, 38))}
      {/* The arches' feet: a concrete support at each corner. */}
      {[FL, FR, BL, BR].map(([x, y]) => <rect key={`${x}-${y}`} x={x - 4} y={y - 3} width={8} height={8} fill={pick(m, "#C9C4BA", "#2C3346")} stroke={INK} strokeWidth={0.9} />)}
      <Haze m={m} cy={top - 6} rx={rx * 0.8} ry={ry * 1.4} className={hz} />
    </g>
  );
};

const hwave = (y: number) => {
  let d = `M-400 ${y}`;
  for (let x = -400; x < 800; x += 16) d += `q4 -2 8 0t8 0`;
  return d;
};

/* ───────── Piraeus Harbour Stadium: a compact red box by the port ───────── */
// Inspiration: Karaiskakis Stadium (compact rectangular red ground next to Piraeus harbour).
const piraeus: Scene = (m, hz) => {
  const top = 132, rx = 148, ry = 44, n = 12, b = FOOT - ry;
  const red = "#C62633";
  const wall = m.id("kw");
  const sea = pick(m, "#4F8FC0", "#0D1D3A");
  const crane = (x: number, s: number) => `M${x} ${HZ}V${HZ - 56 * s}M${x + 22 * s} ${HZ}V${HZ - 56 * s}M${x} ${HZ - 40 * s}H${x + 22 * s}M${x} ${HZ - 56 * s}H${x + 22 * s}M${x} ${HZ - 56 * s}L${x + 22 * s} ${HZ - 40 * s}M${x - 50 * s} ${HZ - 62 * s}H${x + 34 * s}M${x - 50 * s} ${HZ - 62 * s}L${x} ${HZ - 74 * s}L${x + 22 * s} ${HZ - 62 * s}M${x} ${HZ - 74 * s}V${HZ - 56 * s}`;
  const inner = { rx: rx * 0.84, ry: ry * 0.8 };
  const lip = arc(CX, top - 1, inner.rx, inner.ry, n, 0, Math.PI * 2, 60);
  // Straight stair aisles: four separate banks, each cut by two aisles.
  const aisles = [-0.5, 0.5].flatMap((k) => [
    `M${rd(CX + k * rx * 0.86)} ${rd(top - ry * 0.98)}L${rd(CX + k * rx * 0.6)} ${rd(top - ry * 0.55)}`,
    `M${rd(CX + k * rx * 0.86)} ${rd(top + ry * 0.98)}L${rd(CX + k * rx * 0.6)} ${rd(top + ry * 0.55)}`,
  ]).concat([-1, 1].flatMap((sx) => [-1, 1].map((sy) => `M${rd(CX + sx * rx * 0.97)} ${rd(top + sy * ry * 0.95)}L${rd(CX + sx * rx * 0.62)} ${rd(top + sy * ry * 0.55)}`))).join("");
  const truss = lip.map(([x, y], i) => `M${x} ${y}L${rd(CX + (x - CX) * 1.08)} ${rd(top + (y - top) * 1.1 + (i % 2 ? -2 : 2))}`).join("");
  return (
    <g>
      <rect x={-1600} y={124} width={3600} height={HZ - 124} fill={sea} />
      <path d={hwave(130)} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={0.8} />
      <path d={hwave(146)} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={0.8} />
      <path d={`${crane(350, 1.3)}${crane(398, 1.1)}`} fill="none" stroke={pick(m, "#4E5A68", "#5A6B8C")} strokeWidth={3} strokeLinejoin="round" />
      <g transform="translate(-16 2)">
        <path d="M-30 150H70L60 164H-20Z" fill={pick(m, "#F4F6F8", "#2E3A55")} stroke={INK} strokeWidth={1} />
        <rect x={-6} y={136} width={52} height={14} fill={pick(m, "#F4F6F8", "#2E3A55")} stroke={INK} strokeWidth={1} />
        <rect x={0} y={128} width={30} height={8} fill={pick(m, "#F4F6F8", "#2E3A55")} stroke={INK} strokeWidth={1} />
        <Lights m={m} d="M-2 143H42" width={2} dash="2 3" />
        <rect x={18} y={118} width={7} height={10} fill="#2F6FCF" stroke={INK} strokeWidth={0.8} />
      </g>
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs><WallGrad id={wall} base={pick(m, red, "#4A1622")} edge={pick(m, "#8E1824", "#22090F")} /></defs>
      {/* A boxy red outside of tall panels under one white band and a glazed band. */}
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={facade(CX, top + 3, top + 12, rx, ry, n)} fill={pick(m, "#8FA6BA", "#FFE3A0")} opacity={pick(m, 1, 0.75)} />
      <path d={facade(CX, top + 14, top + 18, rx, ry, n)} fill="#FFFFFF" />
      <path d={Array.from({ length: 30 }, (_, i) => `M${rd(CX - rx + 6 + i * ((2 * rx - 12) / 29))} ${top + 20}V${b + ry - 2}`).join("")} stroke={pick(m, "#8A1622", "#12050A")} strokeWidth={1.6} />
      <Lights m={m} d={nearLine(CX, top + 8, rx * 0.97, ry, n)} />
      {/* One steep all-red tier tight to a big pitch. */}
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={[red, "#A81E2A", red, "#A81E2A"]} pitchScale={1.22} />
      <path d={aisles} stroke={pick(m, "#F3D9DB", "#5A2028")} strokeWidth={1.5} />
      {/* A flat roof over all four stands: a thin white rim, dark steel trusses and floodlights along the inner edge. */}
      <path d={`${loop(CX, top - 3, rx * 1.01, ry * 1.02, n)}${loop(CX, top - 1, inner.rx, inner.ry, n)}`} fill={pick(m, "#3A4250", "#1E2433")} fillRule="evenodd" stroke={INK} strokeWidth={1.3} />
      <path d={truss} stroke={pick(m, "#8A94A2", "#4A5570")} strokeWidth={1} />
      <path d={loop(CX, top - 3, rx * 1.01, ry * 1.02, n)} fill="none" stroke={pick(m, "#F4F4F2", "#6E7A96")} strokeWidth={3} />
      {lip.filter((_, i) => i % 2 === 0).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y - 1.5} r={2} fill={pick(m, "#FFFFFF", "#FFF4C2")} stroke={INK} strokeWidth={0.5} />)}
      <Haze m={m} cy={top - 4} rx={rx * 0.8} ry={ry * 1.4} className={hz} />
    </g>
  );
};

/* ───────── Marseille Wave Stadium: a white saddle roof that rolls like the sea ───────── */
// Inspiration: Stade Vélodrome (undulating white roof after 2014; the hilltop basilica over the city).
const marseille: Scene = (m, hz) => {
  const top = 130, rx = 160, ry = 40, n = 2.4, b = FOOT - ry;
  const wall = m.id("vw");
  // Linked waves: crests over the long stands, the ends a little lower, the corners lowest.
  // A strong saddle: a crest over each long stand, swooping down low behind both goals.
  const wave = (a: number) => Math.sin(a) ** 2;
  const outer = arc(CX, top - 2, rx * 1.05, ry * 1.08, n, 0, Math.PI * 2, 120).map(([x, y], i): Pt => [x, rd(y - 40 * wave((i / 120) * Math.PI * 2))]);
  const inner = arc(CX, top - 1, rx * 0.72, ry * 0.62, n, 0, Math.PI * 2, 120).map(([x, y], i): Pt => [x, rd(y - 24 * wave((i / 120) * Math.PI * 2))]);
  const membraneRibs = outer.filter((_, i) => i % 4 === 0).map(([x, y], k) => `M${x} ${y}L${inner[k * 4][0]} ${inner[k * 4][1]}`).join("");
  const roof = `${poly(outer, true)}${poly(inner, true)}`;
  const nearLip = outer.slice(0, 61);
  // The dark lattice under the near crest, between the roof's lip and the wall top.
  const lattice = nearLip.filter((_, i) => i % 3 === 0).map(([x, y], k) => `M${x} ${y + 3}L${x + (k % 2 ? 6 : -6)} ${rd(top + ry * Math.sin(((k * 3) / 60) * Math.PI) * 0.98)}`).join("");
  const stone = pick(m, "#EDE6D6", "#3A4560");
  const seatAisles = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const o = wallAt(CX, rx * 0.98, ry * 0.98, n, a);
    const q = wallAt(CX, rx * 0.6, ry * 0.6, n, a);
    const s = Math.sin(a) < 0 ? -1 : 1;
    return `M${o.x} ${rd(top + s * o.dy)}L${q.x} ${rd(top + 3 + s * q.dy)}`;
  }).join("");
  return (
    <g>
      <rect x={-1600} y={150} width={1700} height={HZ - 150} fill={pick(m, "#4F8FC0", "#0D1D3A")} />
      <path d={`M-170 ${HZ}L-140 118L-122 132L-96 96L-74 126L-52 102L-30 124L-10 90L8 118L30 106L64 ${HZ}Z`} fill={pick(m, "#D4D8DB", "#22304E")} stroke={pick(m, "#AEB6BC", "#1A2640")} strokeWidth={1} />
      {/* The hilltop basilica: a rocky hill, the nave and the bell tower. */}
      <path d={`M232 ${HZ}C262 138 286 104 330 98C372 94 396 132 432 ${HZ}Z`} fill={pick(m, "#9BA6A0", "#1D2A44")} />
      <g stroke={INK} strokeWidth={1} strokeLinejoin="round" fill={stone}>
        <rect x={312} y={84} width={44} height={16} />
        <path d="M312 84L334 76L356 84Z" />
        <rect x={326} y={46} width={14} height={40} />
        <rect x={329} y={36} width={8} height={10} />
      </g>
      {/* The bell tower's lantern top (no statue: religious figures stay out, as with Rio). */}
      <path d="M329 36L333 26L337 36Z" fill={pick(m, "#C9B48F", "#3A4560")} stroke={INK} strokeWidth={0.8} />
      {m.night && <circle cx={333} cy={40} r={10} fill="#FFE08A" opacity={0.2} />}
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs><WallGrad id={wall} base={nightWall(m, "#E6EAED", "#263048")} edge={pick(m, "#A8B0B8", "#121829")} /></defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={ribs(CX, top + 4, b, rx, ry, n, 84)} stroke={pick(m, "#FFFFFF", "#3E4966")} strokeWidth={1.6} />
      <path d={ribs(CX, top + 4, b, rx, ry, n, 84)} stroke={pick(m, "#9AA3AC", "#0F1525")} strokeWidth={0.5} transform="translate(1.6 0)" />
      <Lights m={m} d={nearLine(CX, top + 36, rx * 0.97, ry, n)} />
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#F2F5F8", "#8FC3E8", "#F2F5F8", "#8FC3E8"]} />
      <path d={seatAisles} stroke={pick(m, "#FFFFFF", "#9FB4CC")} strokeOpacity={0.85} strokeWidth={1.2} />
      <path d={lattice} stroke={pick(m, "#3A4250", "#7E8AA6")} strokeWidth={1.1} />
      {/* A dark lattice band under the far crest. */}
      <path d={poly(inner.slice(60))} fill="none" stroke={pick(m, "#3A4250", "#7E8AA6")} strokeWidth={4} strokeDasharray="2 2" />
      <path d={roof} fill={pick(m, "#FDFDFC", "#48536F")} fillOpacity={0.92} fillRule="evenodd" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
      <path d={membraneRibs} stroke={INK} strokeOpacity={0.16} strokeWidth={0.7} />
      {/* The thick curled lip along the near crest. */}
      <path d={poly(nearLip)} fill="none" stroke={INK} strokeWidth={4.6} strokeLinecap="round" />
      <path d={poly(nearLip)} fill="none" stroke={pick(m, "#FFFFFF", "#6E7A96")} strokeWidth={3} strokeLinecap="round" />
      <Haze m={m} cy={top - 12} rx={rx * 0.85} ry={ry * 1.5} className={hz} />
    </g>
  );
};

/* ───────── Paris Ribs Stadium: a crown of hooked concrete ribs round a closed box ───────── */
// Inspiration: Parc des Princes (fifty cantilevered concrete consoles of varying height round the roof).
const paris: Scene = (m, hz) => {
  const top = 128, rx = 152, ry = 38, n = 3, b = FOOT - ry;
  const wall = m.id("prw");
  const stone = pick(m, "#DCD9D2", "#3A4258");
  const yAt = (x: number, far: boolean) => {
    const u = Math.min(1, Math.abs((x - CX) / rx));
    const dy = ry * (1 - u ** n) ** (1 / n);
    return far ? top - dy : top + dy;
  };
  // A thick concrete fin: narrow at its foot, broad at the shoulder over the wall top, tapering in across the roof.
  // Highest at mid-side, lowest at the corners (the crown's wave).
  const fin = (x: number, far: boolean) => {
    const u = (x - CX) / rx;
    const yTop = yAt(x, far);
    const rise = 8 + 10 * (1 - Math.abs(u) ** 2);
    const dir = far ? 1 : -1;
    const foot = far ? yTop + 6 : b + (yTop - top) - 4;
    const sx = x + u * 5;
    const sy = yTop - rise;
    const ex = CX + (x - CX) * 0.8;
    const ey = top + (yTop - top) * 0.74 - rise * 0.35 + dir * -2;
    return `M${rd(x - 1.8)} ${rd(foot)}L${rd(sx - 4)} ${rd(sy + 2)}L${rd(ex)} ${rd(ey)}L${rd(sx + 4)} ${rd(sy - 2)}L${rd(x + 1.8)} ${rd(foot)}Z`;
  };
  const near = Array.from({ length: 26 }, (_, i) => fin(CX - rx * 0.95 + (i * rx * 1.9) / 25, false)).join("");
  const farR = Array.from({ length: 20 }, (_, i) => fin(CX - rx * 0.88 + (i * rx * 1.76) / 19, true)).join("");
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-60, 34, 30], [-20, 26, 38], [12, 22, 26], [336, 26, 34], [366, 30, 26], [400, 26, 40]]} />
      {/* The iron tower far off on the horizon (unlit at night). */}
      <g fill={pick(m, "#7E93A8", "#13203A")}>
        <path d="M20 168L30 124L33.5 92L35 62L36.5 92L40 124L50 168H44L38.5 146H31.5L26 168Z" />
        <rect x={28} y={122} width={14} height={2.4} />
      </g>
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <path d={farR} fill={stone} stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
      <defs><WallGrad id={wall} base={nightWall(m, "#9DA6AF", "#1B2234")} edge={pick(m, "#5F6973", "#0D1220")} /></defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={facade(CX, b - 12, b, rx, ry, n)} fill={pick(m, "#2E3A48", "#FFE3A0")} opacity={pick(m, 1, 0.6)} />
      <Lights m={m} d={nearLine(CX, top + 26, rx * 0.97, ry, n)} dash="1.5 3.5" />
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#1F3F8F", "#1F3F8F", "#C8303C", "#1F3F8F"]} pitchScale={1.08} />
      {/* The thin dark roof band the ribs carry. */}
      <RoofRing y={top - 2} rx={rx * 1.01} ry={ry * 1.02} n={n} inner={0.8} fill={pick(m, "#59636E", "#2A3247")} />
      <path d={near} fill={stone} stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <Haze m={m} cy={top - 6} rx={rx * 0.8} ry={ry * 1.5} className={hz} />
    </g>
  );
};

/* ───────── Desert Lantern Stadium: a golden lantern-bowl on a podium and moat ───────── */
// Inspiration: Lusail Stadium (gold shell patterned like a lantern / bowl; Showpiece season drop).
const desert: Scene = (m, hz) => {
  const top = 100, rt = 156, ryt = 32, rb = 108, ryb = 22, b = FOOT - ryb - 4;
  // The walls flare out towards the top like a bowl.
  const body = `M${CX + rt} ${top}A${rt} ${ryt} 0 0 1 ${CX - rt} ${top}C${CX - 152} ${top + 34} ${CX - 122} ${b - 10} ${CX - rb} ${b}A${rb} ${ryb} 0 0 0 ${CX + rb} ${b}C${CX + 122} ${b - 10} ${CX + 152} ${top + 34} ${CX + rt} ${top}Z`;
  const grad = m.id("dg");
  const pat = m.id("dp");
  const clip = m.id("dc");
  const glow = m.id("dgl");
  const palm = (x: number, h: number) =>
    `M${x} ${HZ + 4}q2 ${-h / 2} 0 ${-h}M${x} ${HZ + 4 - h}q-9 -2 -14 5M${x} ${HZ + 4 - h}q9 -2 14 5M${x} ${HZ + 4 - h}q-6 -7 -12 -6M${x} ${HZ + 4 - h}q6 -7 12 -6`;
  // One band of big triangular openings, alternating up and down.
  const band = top + 46;
  const tris = Array.from({ length: 16 }, (_, i) => {
    const x = CX - 150 + i * 20;
    return i % 2 ? `M${x - 9} ${band}L${x + 9} ${band}L${x} ${band + 18}Z` : `M${x - 9} ${band + 18}L${x + 9} ${band + 18}L${x} ${band}Z`;
  }).join("");
  const net = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    const o = wallAt(CX, rt * 1.0, ryt, 2, a);
    const q = wallAt(CX, rt * 0.74, ryt * 0.7, 2, a);
    const s = Math.sin(a) < 0 ? -1 : 1;
    return `M${o.x} ${rd(top - 2 + s * o.dy)}L${q.x} ${rd(top - 1 + s * q.dy)}`;
  }).join("");
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-60, 24, 40], [-30, 18, 56], [-8, 22, 30], [330, 20, 48], [354, 26, 34], [384, 18, 60], [406, 24, 38]]} />
      <path d={`${palm(-4, 26)}${palm(24, 34)}${palm(372, 30)}${palm(398, 22)}`} fill="none" stroke={pick(m, "#3F7A4A", "#18243D")} strokeWidth={2.4} strokeLinecap="round" />
      <defs>
        <linearGradient id={grad} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={pick(m, "#A8782A", "#7A4A0E")} />
          <stop offset="0.4" stopColor={pick(m, "#EDC25A", "#FFC24A")} />
          <stop offset="0.6" stopColor={pick(m, "#F4D172", "#FFD36B")} />
          <stop offset="1" stopColor={pick(m, "#A8782A", "#7A4A0E")} />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#FFC24A" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFC24A" stopOpacity={0} />
        </radialGradient>
        <pattern id={pat} width={8} height={10} patternUnits="userSpaceOnUse">
          <path d="M4 0.5L7.5 5L4 9.5L0.5 5Z" fill="none" stroke={pick(m, "#FFF3CF", "#FFF0C2")} strokeOpacity={pick(m, 0.75, 0.6)} strokeWidth={0.6} />
        </pattern>
        <clipPath id={clip}><path d={body} /></clipPath>
      </defs>
      {m.night && <ellipse cx={CX} cy={top + 40} rx={240} ry={110} fill={`url(#${glow})`} />}
      {/* A dark podium ringed by a shallow moat. */}
      <ellipse cx={CX} cy={FOOT - ryb} rx={rb + 70} ry={ryb + 22} fill={pick(m, "#7FB6D8", "#173252")} />
      <ellipse cx={CX} cy={FOOT - ryb} rx={rb + 40} ry={ryb + 12} fill={pick(m, "#4A4F58", "#1A1E28")} />
      <path d={body} fill={`url(#${grad})`} />
      <rect x={CX - 170} y={top - 6} width={340} height={b + ryb - top + 10} fill={`url(#${pat})`} clipPath={`url(#${clip})`} />
      <path d={tris} fill={pick(m, "#5A4218", "#FFE9A8")} opacity={pick(m, 0.55, 0.8)} clipPath={`url(#${clip})`} />
      <path d={body} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <Bowl m={m} top={top} rx={rt} ry={ryt} tiers={["#EFE9DC", "#7A1E3A", "#EFE9DC", "#EFE9DC"]} />
      {/* A thin white cable-net roof ring, its edge a fine gold line. */}
      <path d={`${loop(CX, top - 2, rt, ryt)}${loop(CX, top - 1, rt * 0.74, ryt * 0.7)}`} fill={pick(m, "#FBFAF6", "#4A4A5E")} fillRule="evenodd" stroke={INK} strokeWidth={1.2} />
      <path d={net} stroke={INK} strokeOpacity={0.2} strokeWidth={0.6} />
      <path d={loop(CX, top - 2, rt, ryt)} fill="none" stroke="#D9A733" strokeWidth={1.4} />
      <Haze m={m} cy={top - 4} rx={rt * 0.85} ry={ryt * 1.6} color="#FFE2A0" className={hz} />
    </g>
  );
};

/* ───────── Floodlit Classic Stadium: an old four-stand ground under four tall pylons ───────── */
const floodlit: Scene = (m, hz) => {
  const top = 132, rx = 140, ry = 30, n = 12, b = FOOT - ry;
  const wall = m.id("fw");
  const brick = m.id("fb");
  const pylon = (x: number, y1: number, y2: number, lean: number) => (
    <g key={x}>
      <Mast x={x} y1={y1} y2={y2} b={4} t={1.8} fill={pick(m, "#C3CAD1", "#3A4560")} />
      <g transform={`translate(${x} ${y2 - 8}) rotate(${lean})`}>
        {m.night && <ellipse rx={26} ry={18} fill="#FFF6D6" opacity={0.22} />}
        <rect x={-13} y={-9} width={26} height={18} rx={1.5} fill={pick(m, "#DDE3E8", "#FFF4C2")} stroke={INK} strokeWidth={1.2} />
        <path d="M-13 -3H13M-13 3H13M-6.5 -9V9M0 -9V9M6.5 -9V9" stroke={INK} strokeOpacity={0.45} strokeWidth={0.6} />
      </g>
    </g>
  );
  return (
    <g>
      <Blocks m={m} fill={landFar(m)} items={[[-60, 20, 20], [-38, 20, 24], [-16, 20, 20], [6, 20, 24], [334, 20, 22], [356, 20, 26], [378, 20, 22], [400, 20, 26]]} />
      {pylon(CX - rx * 0.92, top - 6, 30, -8)}
      {pylon(CX + rx * 0.92, top - 6, 30, 8)}
      <Footprint m={m} rx={rx} ry={ry} n={n} />
      <defs>
        <WallGrad id={wall} base={pick(m, "#A44A3A", "#4A1E1E")} edge={pick(m, "#6E2C22", "#250E0E")} />
        <pattern id={brick} width={10} height={5} patternUnits="userSpaceOnUse">
          <path d="M0 4.5H10M5 0V4.5" stroke="#000" strokeOpacity={0.18} strokeWidth={0.6} />
        </pattern>
      </defs>
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${wall})`} stroke={INK} strokeWidth={1.6} />
      <path d={facade(CX, top, b, rx, ry, n)} fill={`url(#${brick})`} />
      <path d={facade(CX, top + 6, top + 16, rx, ry, n)} fill={pick(m, "#F2EFE8", "#FFE3A0")} opacity={pick(m, 1, 0.8)} />
      <Bowl m={m} top={top} rx={rx} ry={ry} n={n} tiers={["#7A1E2A", "#5C1620", "#7A1E2A"]} />
      <RoofRing y={top - 2} rx={rx} ry={ry} n={n} inner={0.8} fill={pick(m, "#4A5866", "#2B3243")} />
      {pylon(CX - rx * 1.02, FOOT + 2, 42, -10)}
      {pylon(CX + rx * 1.02, FOOT + 2, 42, 10)}
      <Haze m={m} cy={top - 8} rx={rx * 0.9} ry={ry * 1.8} className={hz} />
    </g>
  );
};

/* ───────── Lower-League Stadium: one covered stand and four floodlights ───────── */
const local: Scene = (m, hz) => {
  const seats = ["#2E6FD6", "#2763C2", "#2E6FD6", "#2763C2"];
  const trees: [number, number, number][] = [[-30, 150, 16], [10, 146, 18], [52, 152, 14], [348, 150, 15], [380, 144, 18], [420, 152, 14]];
  return (
    <g>
      {trees.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={land(m)} />)}
      <rect x={-1600} y={HZ - 10} width={3600} height={10} fill={pick(m, "#7FA38A", "#122033")} />
      {[[44, 22], [356, 22]].map(([x, y]) => (
        <g key={x}>
          <Mast x={x} y1={HZ + 2} y2={y + 6} b={2.6} t={1.2} fill={pick(m, "#C5CCD3", "#3A4560")} lattice={false} />
          <LampHead m={m} x={x} y={y} w={16} h={8} />
        </g>
      ))}
      {/* The stand: seating rows under a cantilever roof. */}
      <rect x={104} y={124} width={192} height={44} fill={pick(m, "#C9CED4", "#232C42")} stroke={INK} strokeWidth={1.4} />
      {seats.map((c, i) => <rect key={i} x={110} y={130 + i * 8.6} width={180} height={7} fill={c} />)}
      <path d="M96 106H304L298 116H102Z" fill={pick(m, "#E9ECEF", "#3D4864")} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      {[112, 160, 240, 288].map((x) => <path key={x} d={`M${x} 116V124`} stroke={INK} strokeWidth={2} />)}
      <path d={`M-1600 ${HZ + 2}H2000`} stroke={pick(m, "#FFFFFF", "#9FB0C8")} strokeOpacity={0.7} strokeWidth={1.4} strokeDasharray="10 3" />
      {[[16, 30], [384, 30]].map(([x, y]) => (
        <g key={x}>
          <Mast x={x} y1={236} y2={y + 6} b={3.4} t={1.4} fill={pick(m, "#C5CCD3", "#3A4560")} lattice={false} />
          <LampHead m={m} x={x} y={y} w={20} h={10} />
        </g>
      ))}
      <path d="M-1600 214H2000" stroke="#fff" strokeOpacity={0.85} strokeWidth={1.6} />
      <Haze m={m} cy={110} rx={190} ry={70} className={hz} />
    </g>
  );
};

export const SCENES = { madrid, barcelona, london, milan, munich, dortmund, rio, mexico, buenosaires, tbilisi, istanbul, lisbon, piraeus, marseille, paris, desert, floodlit, local } satisfies Record<string, Scene>;
export type StadiumId = keyof typeof SCENES;
