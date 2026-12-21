import { cn } from "@/lib/utils";
import { GameArt } from "../GameArt";

/*
 * Each game gets its own colour + a simple football pattern behind its art, so games are told
 * apart at a glance (PlayFootball.games style). Colours avoid the art's own green/blue.
 */
type Pattern = "rays" | "stripes" | "hoops" | "sash" | "checks" | "dots" | "rings" | "pitch" | "net";

const PANEL: Record<string, { bg: string; pattern: Pattern }> = {
  match: { bg: "#F7B32B", pattern: "rays" },
  friendly: { bg: "#FFD670", pattern: "hoops" },
  "football-draft": { bg: "#FF6F61", pattern: "stripes" },
  "football-darts-501": { bg: "#8E44AD", pattern: "rings" },
  "mini-football-grid": { bg: "#FFD23F", pattern: "checks" },
  "conexiones-futboleras": { bg: "#F28AB2", pattern: "dots" },
  auction: { bg: "#E76F51", pattern: "sash" },
  "football-codenames": { bg: "#2A9D8F", pattern: "checks" },
  tenable: { bg: "#9B5DE5", pattern: "hoops" },
  minuto: { bg: "#F15BB5", pattern: "rings" },
  "shared-player": { bg: "#00A6E0", pattern: "sash" },
  "name-chain": { bg: "#FEE440", pattern: "dots" },
  "football-horserace": { bg: "#C77DFF", pattern: "hoops" },
  "dato-falso-futbolero": { bg: "#EF476F", pattern: "checks" },
  buscaminas: { bg: "#F4A261", pattern: "rays" },
  pistas: { bg: "#7209B7", pattern: "dots" },
  "daily-careerPath": { bg: "#FF9F1C", pattern: "pitch" },
  "daily-cardDetective": { bg: "#06D6A0", pattern: "stripes" },
  "lab-missing-xi": { bg: "#FB5607", pattern: "pitch" },
  "daily-passChain": { bg: "#FFBE0B", pattern: "sash" },
  "mini-guess-the-goal": { bg: "#8338EC", pattern: "net" },
  "daily-statSniper": { bg: "#E63946", pattern: "rings" },
  "daily-moneyDrop": { bg: "#2EC4B6", pattern: "dots" },
  "daily-countdown": { bg: "#FF70A6", pattern: "rays" },
  "daily-trueFalse": { bg: "#70D6FF", pattern: "checks" },
  "mini-final-third": { bg: "#FFD670", pattern: "pitch" },
  "mini-squad-spin": { bg: "#B5179E", pattern: "stripes" },
  "football-treble": { bg: "#00B4D8", pattern: "rays" },
  "football-chess": { bg: "#E85D75", pattern: "checks" },
};

const W = "rgba(255,255,255,0.18)";
const PATTERN: Record<Exclude<Pattern, "pitch">, React.CSSProperties> = {
  rays: { backgroundImage: `repeating-conic-gradient(from 0deg at 50% 62%, ${W} 0 9deg, transparent 9deg 18deg)` },
  stripes: { backgroundImage: `repeating-linear-gradient(90deg, ${W} 0 16px, transparent 16px 32px)` },
  hoops: { backgroundImage: `repeating-linear-gradient(0deg, ${W} 0 14px, transparent 14px 28px)` },
  sash: { backgroundImage: `linear-gradient(125deg, transparent 36%, rgba(255,255,255,0.26) 36% 56%, transparent 56%)` },
  checks: { backgroundImage: "conic-gradient(rgba(0,0,0,0.08) 25%, transparent 0 50%, rgba(0,0,0,0.08) 0 75%, transparent 0)", backgroundSize: "30px 30px" },
  dots: { backgroundImage: "radial-gradient(rgba(255,255,255,0.32) 2.5px, transparent 3px)", backgroundSize: "16px 16px" },
  rings: { backgroundImage: `repeating-radial-gradient(circle at 50% 60%, ${W} 0 9px, transparent 9px 20px)` },
  net: { backgroundImage: "linear-gradient(rgba(255,255,255,0.22) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(255,255,255,0.22) 1.5px, transparent 1.5px)", backgroundSize: "14px 14px" },
};

function Pitch() {
  return (
    <svg viewBox="0 0 200 125" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full text-white/30" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2.5">
        <line x1="100" y1="0" x2="100" y2="125" /><circle cx="100" cy="62" r="24" />
        <rect x="-2" y="28" width="34" height="68" /><rect x="168" y="28" width="34" height="68" />
      </g>
    </svg>
  );
}

export function panelOf(slug: string) {
  return PANEL[slug] ?? { bg: "#F7B32B", pattern: "rays" as Pattern };
}

/** Coloured, patterned panel with the game art on it. */
export function ArtPanel({ slug, className, artClassName, sizes, priority }: { slug: string; className?: string; artClassName?: string; sizes?: string; priority?: boolean }) {
  const { bg, pattern } = panelOf(slug);
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ backgroundColor: bg }}>
      {pattern === "pitch" ? <Pitch /> : <div className="pointer-events-none absolute inset-0" style={PATTERN[pattern]} aria-hidden />}
      {/* light behind the art + soft shade at the bottom edge */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.28),transparent_55%)]" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" aria-hidden />
      <GameArt slug={slug} sizes={sizes} priority={priority} className={cn("absolute inset-0 m-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]", artClassName)} />
    </div>
  );
}
