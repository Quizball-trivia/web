"use client";

/**
 * A Panini sticker: art with number, title, fact line and caption drawn in HTML over it (so every locale shares one
 * image), in three finishes: base (white edge), shiny (foil edge + holo sheen) and Extra · Gold. Sizes come from the
 * container width, so one component serves the 300 px detail, the album grid and the 40 px VS-card chip.
 */

import { useCallback, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { artUrl, type Finish, type PaniniSticker, type StickerFamily, type StyleKey } from "./proto/panini/data";
import s from "./sticker.module.css";

export type StickerDetail = "full" | "card" | "thumb" | "mini";

export const FAMILY: Record<StickerFamily, { label: string; color: string }> = {
  moment: { label: "Moments", color: "#1CB0F6" },
  stadium: { label: "Stadiums", color: "#FF9600" },
  qb: { label: "Quizball", color: "#CE82FF" },
};

const FINISH_LABEL: Record<Finish, string> = { base: "Base", shiny: "Shiny", extra: "Extra · Gold" };

const TEXT: Record<StickerDetail, { num: string; title: string; fact: string; cap: string; band: string; tag: string }> = {
  full: { num: "text-[4cqw]", title: "text-[6.4cqw]", fact: "text-[3.3cqw]", cap: "text-[3.7cqw]", band: "px-[4.5cqw] pb-[4cqw] pt-[16cqw]", tag: "text-[3.2cqw]" },
  card: { num: "text-[5.2cqw]", title: "text-[8cqw]", fact: "text-[4.6cqw]", cap: "", band: "px-[5cqw] pb-[5cqw] pt-[18cqw]", tag: "text-[4.4cqw]" },
  thumb: { num: "text-[8cqw]", title: "text-[9.6cqw]", fact: "", cap: "", band: "px-[6cqw] pb-[6cqw] pt-[22cqw]", tag: "text-[6.6cqw]" },
  mini: { num: "", title: "", fact: "", cap: "", band: "", tag: "" },
};

/* One observer for every moving sticker: pauses the idle sweep off screen without re-rendering. */
let pauseObserver: IntersectionObserver | null = null;
function observePause(el: HTMLElement) {
  if (typeof IntersectionObserver === "undefined") return () => undefined;
  pauseObserver ??= new IntersectionObserver((entries) => {
    for (const e of entries) (e.target as HTMLElement).dataset.paused = e.isIntersecting ? "false" : "true";
  });
  const io = pauseObserver;
  el.dataset.paused = "true";
  io.observe(el);
  return () => io.unobserve(el);
}

/** Art-less stickers (art not made yet, or the invented fallback): the family colour, pitch lines, the number. */
function Placeholder({ num, accent, detail }: { num: string; accent: string; detail: StickerDetail }) {
  return (
    <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${accent}66 0%, #0d1b21 62%, #071013 100%)` }} aria-hidden>
      <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full opacity-25" preserveAspectRatio="none">
        <g fill="none" stroke="#fff" strokeWidth="2">
          <rect x="30" y="40" width="240" height="320" />
          <line x1="30" y1="200" x2="270" y2="200" />
          <circle cx="150" cy="200" r="38" />
          <rect x="95" y="40" width="110" height="52" />
          <rect x="95" y="308" width="110" height="52" />
        </g>
      </svg>
      {detail !== "mini" && (
        <div className="absolute inset-x-0 top-[30%] text-center font-poppins text-[17cqw] font-extrabold leading-none tracking-tight text-white/15">{num.split(" ")[1] ?? num}</div>
      )}
      {(detail === "full" || detail === "card") && (
        <div className="absolute inset-x-0 top-[50%] text-center font-poppins text-[3.6cqw] font-semibold uppercase tracking-[0.18em] text-white/35">Art to come</div>
      )}
    </div>
  );
}

export function Sticker({
  sticker,
  finish = sticker.rarity,
  detail,
  artStyle,
  accent = "#1CB0F6",
  place,
  interactive = false,
  animate = true,
  className,
  style,
  onOpen,
  label,
  hiRes = false,
}: {
  sticker: PaniniSticker;
  finish?: Finish;
  detail: StickerDetail;
  artStyle?: StyleKey;
  /** Page colour, used by art-less placeholders. */
  accent?: string;
  /** Page name for the full detail's family line ("Moments · {page}"). */
  place?: string;
  /** Tilt and sheen follow the pointer (only when `animate`). */
  interactive?: boolean;
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
  onOpen?: () => void;
  label?: string;
  /** Offer the 600 px art to dense screens (showcase cards); grids stay on the 300 px thumbnail. */
  hiRes?: boolean;
}) {
  const src = artUrl(sticker, detail === "full" ? "art" : "thumb", artStyle);
  const big = detail === "card" && hiRes ? artUrl(sticker, "art", artStyle) : null;
  const fam = FAMILY[sticker.family];
  const t = TEXT[detail];
  const holo = finish !== "base";
  const live = interactive && animate;
  const sweep = holo && animate && detail !== "mini";

  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const pos = useRef({ x: 0.5, y: 0.5 });

  const rootRef = useCallback((el: HTMLDivElement | null) => (el && sweep ? observePause(el) : undefined), [sweep]);

  const paint = () => {
    frame.current = 0;
    const { x, y } = pos.current;
    if (tiltRef.current) tiltRef.current.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 14).toFixed(2)}deg) rotateY(${((x - 0.5) * 16).toFixed(2)}deg) scale(1.02)`;
    if (sheenRef.current) sheenRef.current.style.transform = `translate3d(${((x - 0.5) * 50).toFixed(1)}%, ${((y - 0.5) * 36).toFixed(1)}%, 0)`;
    if (glareRef.current) glareRef.current.style.transform = `translate3d(${((x - 0.5) * 80).toFixed(1)}%, ${((y - 0.5) * 80).toFixed(1)}%, 0)`;
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!live) return;
    const r = e.currentTarget.getBoundingClientRect();
    pos.current = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    e.currentTarget.dataset.live = "true";
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  };

  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (!live) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    e.currentTarget.dataset.live = "false";
    if (tiltRef.current) tiltRef.current.style.transform = "";
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (onOpen && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onOpen();
    }
  };

  const name = label ?? `${sticker.num}, ${sticker.title}${finish === "base" ? "" : `, ${FINISH_LABEL[finish]}`}`;

  return (
    <div
      ref={rootRef}
      className={cn(s.sticker, onOpen && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page rounded-[12px]", className)}
      style={{ ...style, touchAction: live ? "pan-y" : undefined }}
      data-sticker={sticker.num}
      data-finish={finish}
      data-detail={detail}
      data-live="false"
      onPointerMove={live ? onMove : undefined}
      onPointerLeave={live ? onLeave : undefined}
      onPointerCancel={live ? onLeave : undefined}
      onClick={onOpen}
      onKeyDown={onOpen ? onKey : undefined}
      role={onOpen ? "button" : "img"}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={name}
    >
      <div ref={tiltRef} className={s.tilt} style={detail === "mini" ? { padding: "5cqw", borderRadius: "9cqw" } : undefined}>
        <div className={s.inner} style={detail === "mini" ? { borderRadius: "6cqw" } : undefined}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element -- local dev-data art, outside the image optimiser
            <img src={src} srcSet={big ? `${src} 300w, ${big} 600w` : undefined} sizes={big ? "220px" : undefined} alt="" className={s.art} loading="lazy" decoding="async" draggable={false} />
          ) : (
            <Placeholder num={sticker.num} accent={accent} detail={detail} />
          )}

          {holo && <div className={cn(s.layer, s.foil, sweep && s.sweep)} aria-hidden />}
          {live && holo && <div ref={sheenRef} className={cn(s.layer, s.foil, s.sheen)} aria-hidden />}
          {live && <div ref={glareRef} className={cn(s.layer, s.glare)} aria-hidden />}

          {detail !== "mini" && (
            <>
              <span
                className={cn("absolute left-[3.5cqw] top-[3.5cqw] rounded-[1.4cqw] px-[2.2cqw] py-[0.6cqw] font-poppins font-extrabold leading-tight tracking-[0.06em]", t.num, finish === "extra" ? "bg-[#f5d77a] text-[#2a1d00]" : "bg-[#f6f4ef] text-[#111]")}
                data-sticker-num
              >
                {sticker.num}
              </span>
              {finish === "shiny" && detail !== "thumb" && (
                <span
                  className={cn("absolute right-[3.5cqw] top-[3.5cqw] rounded-[1.4cqw] px-[2.2cqw] py-[0.8cqw] font-poppins font-extrabold uppercase leading-none tracking-[0.08em] text-[#0a0d12]", t.tag)}
                  style={{ background: "linear-gradient(90deg,#ff5fa2,#ffd75e,#5fffc8,#5fb4ff)" }}
                  data-sticker-finish
                >
                  Shiny
                </span>
              )}
              {finish === "extra" && detail === "thumb" && (
                <span className="absolute right-[3cqw] top-[3cqw] size-[9cqw] rounded-full border-[1.2cqw] border-[#fff1a8] bg-[#d4a017]" aria-hidden />
              )}
              {holo && detail === "thumb" && finish === "shiny" && (
                <span className="absolute right-[3.5cqw] top-[4cqw] size-[7cqw] rounded-full" style={{ background: "conic-gradient(#ff5fa2,#ffd75e,#5fffc8,#5fb4ff,#ff5fa2)" }} aria-hidden />
              )}

              <div className={cn("absolute inset-x-0 bottom-0", t.band)} style={{ background: "linear-gradient(180deg, rgba(8,10,14,0) 0%, rgba(8,10,14,0.82) 36%, rgba(8,10,14,0.96) 100%)" }}>
                <div className="mb-[1.6cqw] h-[0.9cqw] w-[14cqw] rounded-full" style={{ background: fam.color }} data-family={sticker.family} />
                <div className={cn("font-poppins font-extrabold leading-[1.1] text-white", t.title, detail === "thumb" ? "line-clamp-2" : "line-clamp-2")}>{sticker.title}</div>
                {t.fact && <div className={cn("mt-[1.2cqw] line-clamp-2 font-poppins font-semibold uppercase leading-snug tracking-[0.05em] text-[#f2c94c]", t.fact)}>{sticker.fact}</div>}
                {t.cap && <div className={cn("mt-[1.4cqw] font-poppins leading-[1.4] text-[#cdd5db]", t.cap)}>{sticker.caption}</div>}
                {detail === "full" && (
                  <div className="mt-[2.4cqw] flex items-center justify-between gap-2 font-poppins text-[2.9cqw] font-semibold uppercase tracking-[0.1em] text-white/50">
                    <span className="inline-flex items-center gap-[1.4cqw]"><i className="inline-block size-[2.2cqw] rounded-full" style={{ background: fam.color }} />{fam.label}{place ? ` · ${place}` : ""}</span>
                    {src && <span data-illustration>Illustration</span>}
                  </div>
                )}
              </div>
            </>
          )}
          {finish === "extra" && detail !== "mini" && detail !== "thumb" && (
            <div className="pointer-events-none absolute right-[-14cqw] top-[14cqw] w-[56cqw] rotate-45 bg-gradient-to-r from-[#b8860b] via-[#ffe27a] to-[#b8860b] py-[0.8cqw] text-center font-poppins text-[3.2cqw] font-extrabold uppercase tracking-[0.2em] text-[#2a1d00] shadow-md" aria-hidden>
              Extra
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** An empty album slot: what you're looking for, on the printed page. Slot 5 carries the shiny tint. */
export function AlbumSlot({ sticker, compact = false, className }: { sticker: PaniniSticker; compact?: boolean; className?: string }) {
  const shiny = sticker.rarity === "shiny";
  return (
    <div
      className={cn(
        "@container relative aspect-[3/4] rounded-[8px] border-2 border-dashed text-center",
        shiny ? "border-[#c9a227]" : "border-[#c9c0ae] bg-[#ebe5d8]",
        className,
      )}
      style={shiny ? { background: "linear-gradient(135deg,#efe3f0,#f6ecc9,#dcf2ea,#dde9f6)" } : undefined}
      data-slot={sticker.num}
      data-empty
      aria-label={`${sticker.num}, ${sticker.title}, missing`}
      role="img"
    >
      {shiny && (
        <span className="absolute right-[5cqw] top-[5cqw] rounded-[3px] px-[3cqw] py-[1cqw] font-poppins text-[6cqw] font-extrabold leading-none tracking-[0.08em] text-[#0a0d12]" style={{ background: "linear-gradient(90deg,#ff5fa2,#ffd75e,#5fffc8,#5fb4ff)" }}>
          SHINY
        </span>
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-[7cqw]">
        <div className="font-poppins text-[14cqw] font-extrabold leading-none tracking-[0.03em] text-[#b3a990]">{sticker.num}</div>
        <div className={cn("mt-[4cqw] line-clamp-3 font-poppins font-semibold leading-tight text-[#3a372f]", compact ? "text-[9cqw]" : "text-[7.4cqw]")}>{sticker.title}</div>
        {!compact && <div className="mt-[3cqw] line-clamp-2 font-poppins text-[5.6cqw] leading-snug text-[#857d6c]">{sticker.fact}</div>}
      </div>
    </div>
  );
}

/** The back of a sticker in a pack: our crest pattern, no information. */
export function StickerBack() {
  return (
    <div className="@container relative h-full w-full" aria-hidden>
     <div className="absolute inset-0 overflow-hidden rounded-[5cqw] border-[2.6cqw] border-[#f6f4ef] bg-[#0d1b21]">
      <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(45deg, rgba(255,229,0,0.08) 0 6cqw, transparent 6cqw 12cqw)" }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[2cqw]">
        <div className="flex size-[30cqw] items-center justify-center rounded-full border-[1.6cqw] border-brand-yellow bg-surface-page font-poppins text-[11cqw] font-extrabold text-brand-yellow">S3</div>
        <div className="font-poppins text-[6cqw] font-extrabold uppercase tracking-[0.2em] text-white/70">Quizball</div>
      </div>
     </div>
    </div>
  );
}
