import { useId } from "react";

/** How a pack looks: its tile colour and emblem. A pack this build does not know gets a neutral look. */
export interface PackLook {
  color: string;
  emblem: (clip: string) => React.ReactNode;
}

const STAR = "m0-15 4.5 9.5 10.5 1.5-7.6 7.3 1.9 10.4L0 8.6l-9.3 5.1 1.9-10.4L-15-4l10.5-1.5z";
const star = (x: number, y: number, s: number, fill: string, key?: number) => (
  <path key={key} d={STAR} fill={fill} transform={`translate(${x} ${y}) scale(${s})`} />
);

const stars = () => <g>{star(50, 46, 1.9, "#FFE500")}{star(18, 66, 0.8, "#FFE500")}{star(82, 66, 0.8, "#FFE500")}</g>;
const ring = () => <g>{Array.from({ length: 8 }, (_, i) => star(50 + 30 * Math.sin(i * 0.7854), 50 - 30 * Math.cos(i * 0.7854), 0.62, "#fff", i))}</g>;
const vertical = (colors: string[]) => function Vertical() {
  return <g>{colors.map((c, i) => <path key={i} fill={c} d={`M${14 + i * 24} 16h24v68h-24z`} />)}</g>;
};
const horizontal = (colors: string[]) => function Horizontal() {
  return <g>{colors.map((c, i) => <path key={i} fill={c} d={`M14 ${18 + i * 21.3}h72v21.5H14z`} />)}</g>;
};
const englandCross = () => <g><path fill="#fff" d="M14 18h72v64H14z" /><path fill="#E0122C" d="M43 18h14v64H43zM14 43h72v14H14z" /></g>;
const georgiaFlag = () => (
  <g>
    <path fill="#fff" d="M10 18h80v64H10z" />
    <path fill="#E0122C" d="M44 18h12v64H44zM10 44h80v12H10zM24 25h5v5h5v5h-5v5h-5v-5h-5v-5h5zM71 25h5v5h5v5h-5v5h-5v-5h-5v-5h5zM24 60h5v5h5v5h-5v5h-5v-5h-5v-5h5zM71 60h5v5h5v5h-5v5h-5v-5h-5v-5h5z" />
  </g>
);
const cup = () => (
  <g>
    <path fill="#FFD23F" d="M30 16h40v20a20 20 0 0 1-14 19v13h12v14H32V68h12V55a20 20 0 0 1-14-19z" />
    <path d="M30 22H18c0 16 5 22 14 23M70 22h12c0 16-5 22-14 23" fill="none" stroke="#FFD23F" strokeWidth="6" />
  </g>
);

const SHIRT = "M33 14 45 9h10l12 5 19 15-10 13-9-6v49H33V36l-9 6-10-13z";
/** A national-team shirt: the nation packs read as "players from", the league packs as a flag. */
const shirt = (body: React.ReactNode) => function Shirt(clip: string) {
  return (
    <g>
      <defs><clipPath id={clip}><path d={SHIRT} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>{body}</g>
      <path d={SHIRT} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="2.5" />
      <path d="M45 9q5 7 10 0" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2.5" />
    </g>
  );
};

const LOOKS: Record<string, PackLook> = {
  "all-stars": { color: "#1645FF", emblem: stars },
  "champions-league": { color: "#101B52", emblem: ring },
  "premier-league": { color: "#5B1A86", emblem: englandCross },
  "la-liga": { color: "#EF6A3A", emblem: horizontal(["#C8102E", "#FFD23F", "#C8102E"]) },
  "serie-a": { color: "#0B6FB8", emblem: vertical(["#16A34A", "#fff", "#E0122C"]) },
  bundesliga: { color: "#A3122A", emblem: horizontal(["#111", "#E0122C", "#FFD23F"]) },
  "ligue-1": { color: "#0D8A7A", emblem: vertical(["#1D4ED8", "#fff", "#E0122C"]) },
  "world-cup": { color: "#7A1238", emblem: cup },
  georgians: { color: "#8F1220", emblem: georgiaFlag },
  argentinians: {
    color: "#2B78B8",
    emblem: shirt(<g><path fill="#fff" d="M0 0h100v100H0z" /><path fill="#75C7F0" d="M38 0h8v100h-8zM54 0h8v100h-8zM22 0h8v100h-8zM70 0h8v100h-8z" /></g>),
  },
  brazilians: {
    color: "#0F7A3A",
    emblem: shirt(<g><path fill="#FFD23F" d="M0 0h100v100H0z" /><path fill="#16A34A" d="M0 0h100v12H0zM0 0h24v100H0zM76 0h24v100H76z" /></g>),
  },
  british: {
    color: "#1D2F6F",
    emblem: shirt(<g><path fill="#fff" d="M0 0h100v100H0z" /><path fill="#1D2F6F" d="M0 0h100v14H0zM0 0h26v100H0zM74 0h26v100H74z" /><path fill="#E0122C" d="M46 14h8v86h-8z" /></g>),
  },
  germans: {
    color: "#2A2A2E",
    emblem: shirt(<g><path fill="#fff" d="M0 0h100v100H0z" /><path fill="#111" d="M0 38h100v7H0z" /><path fill="#E0122C" d="M0 45h100v7H0z" /><path fill="#FFD23F" d="M0 52h100v7H0z" /></g>),
  },
  spaniards: {
    color: "#C8102E",
    emblem: shirt(<g><path fill="#C8102E" d="M0 0h100v100H0z" /><path fill="#FFD23F" d="M0 0h100v12H0zM0 0h25v100H0zM75 0h25v100H75z" /></g>),
  },
  turks: {
    color: "#B40A14",
    emblem: shirt(
      <g>
        <path fill="#E30A17" d="M0 0h100v100H0z" />
        <circle cx="47" cy="50" r="13" fill="#fff" />
        <circle cx="51" cy="50" r="10.5" fill="#E30A17" />
        {star(64, 50, 0.38, "#fff")}
      </g>,
    ),
  },
};

const FALLBACK: PackLook = { color: "#243B44", emblem: stars };

export function packLook(slug: string): PackLook {
  return LOOKS[slug] ?? FALLBACK;
}

export function PackEmblem({ slug, className }: { slug: string; className?: string }) {
  const clip = `pk${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {packLook(slug).emblem(clip)}
    </svg>
  );
}

/** The pack's tile: its colour with the emblem centred. */
export function PackArt({ slug, className, style, emblemClassName = "h-[62%] w-[62%]" }: { slug: string; className?: string; style?: React.CSSProperties; emblemClassName?: string }) {
  return (
    <span className={`flex items-center justify-center ${className ?? ""}`} style={{ backgroundColor: packLook(slug).color, ...style }}>
      <PackEmblem slug={slug} className={emblemClassName} />
    </span>
  );
}
