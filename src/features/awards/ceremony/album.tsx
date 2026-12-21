'use client';

/**
 * The album family's beats (Page Complete, Collector, Holo Me), drawn with the real Shmanini stickers (StickerFace).
 * Sticker content loads at runtime (usePaniniData: the gitignored local album in real-data mode, else its invented
 * pages); none of it is in code.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PackFront } from '@/features/stickers/PackFront';
import { AvatarPreview } from '@/components/AvatarPreview';
import { StickerFace } from '@/features/stickers/opening/StickerFace';
import type { ArtKind, PackSticker } from '@/features/stickers/opening/fixtures';
import { FALLBACK as INVENTED_ALBUM, artUrl, usePaniniData, type PaniniPage, type StickerFamily } from '@/features/flair/proto/panini/data';
import { AlbumFrame, HoloSticker, PageCrest } from '@/features/awards/art/completion';
import { AlbumCover, GOLD } from './art';
import type { You } from './figure';
import { MomentCard, STAGE_CARD_W, useSteps, useTween } from './kit';

/**
 * Fills the box it's in at a fixed aspect ratio (width / height), centred both ways. Measured, not CSS-only: an
 * aspect-ratio box can't be both "as big as fits" and centred when either side may be the limit.
 */
export function Fit({ ratio, children, className }: { ratio: number; children: ReactNode; className?: string }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <div
      className="flex size-full items-center justify-center"
      ref={(el) => {
        if (!el) return;
        const ro = new ResizeObserver(([e]) => {
          const { width, height } = e!.contentRect;
          const w = Math.floor(Math.min(width, height * ratio));
          setSize((s) => (s?.w === w ? s : { w, h: Math.floor(w / ratio) }));
        });
        ro.observe(el);
        return () => ro.disconnect();
      }}
    >
      {size && (
        <div className={className ?? 'relative shrink-0'} style={{ width: size.w, height: size.h }}>
          {children}
        </div>
      )}
    </div>
  );
}

const ART_OF: Record<StickerFamily, ArtKind> = { moment: 'moment', stadium: 'stadium', qb: 'trophy' };

export interface AlbumPage {
  code: string;
  name: string;
  accent: string;
  stickers: PackSticker[];
}

const toPage = (p: PaniniPage): AlbumPage => ({
  code: p.code,
  name: p.name,
  accent: p.accent,
  stickers: p.stickers.slice(0, 9).map((s) => ({ code: s.num, name: s.title, page: p.name, art: ART_OF[s.family], accent: p.accent, finish: s.rarity, isNew: false, img: artUrl(s, 'thumb') })),
});

/** The album's pages as StickerFace stickers; null while loading (so the page never fills twice). */
export function useAlbumPages(): AlbumPage[] | null {
  const { source, data } = usePaniniData();
  return source === 'loading' ? null : data.pages.map(toPage);
}

/** How long the album may take to load before the invented album stands in. */
const ALBUM_WAIT_MS = 500;

/**
 * The completed page (the album's first page): the loaded album's, or the invented album's if it is not in within
 * ALBUM_WAIT_MS; null until then. Once chosen it never changes, so a late load can't swap the page mid-moment. The
 * profile reads the same page, so both show the same code.
 */
export function useCompletedPage(): AlbumPage | null {
  const { source, data } = usePaniniData();
  const [late, setLate] = useState(false);
  const [page, setPage] = useState<AlbumPage | null>(null);
  useEffect(() => {
    if (source !== 'loading') return;
    const id = window.setTimeout(() => setLate(true), ALBUM_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [source]);
  const ready = source !== 'loading' ? data.pages[0] : late ? INVENTED_ALBUM.pages[0] : undefined;
  if (!page && ready) {
    const next = toPage(ready);
    setPage(next);
    return next;
  }
  return page;
}

/** The completed page's crest. */
export function PageCrestFor({ page, compact, className }: { page: AlbumPage | null; compact?: boolean; className?: string }) {
  if (!page) return null;
  return <PageCrest code={page.code} name={page.name} accent={page.accent} compact={compact} className={className} />;
}

function Center({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 flex flex-col items-center justify-center px-4">{children}</div>;
}

function Caption({ top, bottom }: { top: string; bottom?: string }) {
  return (
    <motion.div className="mt-4 text-center" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.25 }}>
      <p className="text-[18px] font-extrabold uppercase leading-tight">{top}</p>
      {bottom && <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">{bottom}</p>}
    </motion.div>
  );
}

/* ── Page Complete: the 9th sticker slaps in, the nine flip in turn, the crest is stitched on, the pack appears ── */

/** Starts only once the page is in (its steps count from then), so the stickers never fill in twice. */
export function PageCompleteBeat({ page }: { page: AlbumPage | null }) {
  return page ? <PageComplete page={page} /> : null;
}

function PageComplete({ page }: { page: AlbumPage }) {
  const step = useSteps([80, 1550, 1900]);
  const last = page.stickers.length - 1;
  return (
    <Center>
      <div className="rounded-[12px] bg-[#F4EFE2] px-[6%] pb-[6%] pt-[4%]" style={{ width: 'min(72vw, 300px, calc((100dvh - 370px) * 0.66))' }} data-album-page={page.code}>
        <div className="flex items-baseline justify-between font-poppins text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#0E1B3D]/70">
          <span className="truncate">{page.name}</span>
          <span className="shrink-0 pl-1">{page.code} 01–09</span>
        </div>
        <div className="mt-[4%] grid grid-cols-3 gap-[4%] [perspective:700px]">
          {page.stickers.map((s, i) => (
            <div key={s.code} className="relative aspect-[3/4] rounded-[5px] bg-[#0E1B3D]/10">
              {(i !== last || step >= 1) && (
                <motion.div
                  className="absolute inset-0"
                  initial={i === last ? { y: -120, rotate: -14, scale: 1.25, opacity: 0 } : false}
                  animate={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 20, opacity: { duration: 0.05 } }}
                >
                  <motion.div className="relative size-full [transform-style:preserve-3d]" animate={{ rotateY: [0, 180, 360] }} transition={{ delay: 0.55 + i * 0.09, duration: 0.5, ease: 'easeInOut' }}>
                    <div className="absolute inset-0 [backface-visibility:hidden]">
                      <StickerFace s={s} />
                    </div>
                    <div className="absolute inset-0 grid place-items-center rounded-[5px] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ backgroundColor: page.accent }}>
                      <svg viewBox="0 0 20 20" className="w-[46%]" aria-hidden>
                        <path d="M4 10.5 L8.5 15 L16 5.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex h-[92px] items-center gap-5">
        {step >= 2 && (
          <div className="relative w-[78px]" data-crest-stitch>
            <motion.div initial={{ scale: 1.5, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
              <PageCrest code={page.code} name={page.name} accent={page.accent} className="w-full" />
            </motion.div>
            <svg viewBox="0 0 64 76" className="pointer-events-none absolute inset-0 size-full -rotate-3 overflow-visible" aria-hidden>
              <motion.path d="M3 3 H61 V38 C61 57.5 47 68 32 74.5 C17 68 3 57.5 3 38 Z" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ delay: 0.25, duration: 0.6, ease: 'linear', opacity: { delay: 0.25, duration: 0.95, times: [0, 0.7, 1] } }} />
            </svg>
          </div>
        )}
        {step >= 3 && (
          <motion.div initial={{ y: 40, rotate: 14, opacity: 0 }} animate={{ y: 0, rotate: 6, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
            <PackFront className="aspect-[5/7] h-[88px]" />
          </motion.div>
        )}
      </div>
    </Center>
  );
}

/* ── Collector: the 12 page edges riffle, the cover closes and wipes to gold, the page folds round your card ──── */

const RIFFLE_MS = 85;
const FALLBACK = ['#1645FF', '#FB3101', '#38B60E', '#F2B705', '#0E9A97', '#CE82FF', '#D7262E', '#1CB0F6', '#B07A4E', '#2D7A3E', '#FF9EC7', '#13234F'];

export function CollectorBeat({ you }: { you: You }) {
  const pages = useAlbumPages();
  const leaves = (pages ?? []).slice(0, 12);
  const list = leaves.length ? leaves.map((p) => ({ code: p.code, accent: p.accent })) : FALLBACK.map((accent, i) => ({ code: String(i + 1).padStart(2, '0'), accent }));
  const n = list.length;
  const flips = list.map((_, i) => 60 + i * RIFFLE_MS);
  const end = flips[n - 1]! + 300;
  const step = useSteps([...flips, end, end + 450, end + 850]);
  const flipped = Math.min(step, n);
  const closed = step > n;
  const gold = step > n + 1;
  const card = step > n + 2;
  return (
    <Center>
      <AnimatePresence mode="wait">
        {!card ? (
          <motion.div key="book" className="flex flex-col items-center" exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18 }}>
            <motion.div className="relative aspect-[1.6] [perspective:1200px]" style={{ width: 'min(86vw, 420px, calc((100dvh - 330px) * 1.3))' }} animate={{ x: closed ? '-25%' : '0%' }} transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }} data-collector-book>
              {/* The page block on the right, under the leaves. */}
              <div className="absolute inset-y-[2%] left-1/2 right-[1%] rounded-r-[6px] bg-[#E6DECB]" />
              {list.map((p, i) => {
                const done = i < flipped;
                return (
                  <motion.div key={p.code} className="absolute inset-y-[2%] left-1/2 right-[1%] origin-left [transform-style:preserve-3d]" style={{ zIndex: done && !closed ? 20 + i : 20 + n - i }} initial={false} animate={{ rotateY: done && !closed ? -180 : 0 }} transition={{ duration: closed ? 0.4 : 0.3, ease: [0.4, 0, 0.3, 1] }}>
                    <Leaf accent={p.accent} code={p.code} />
                  </motion.div>
                );
              })}
              {/* The cover: open on the left, then closed over the pages; its outside is the plain album cover. */}
              <motion.div className="absolute inset-y-0 left-1/2 right-0 origin-left [transform-style:preserve-3d]" style={{ zIndex: 80 }} initial={{ rotateY: -180 }} animate={{ rotateY: closed ? 0 : -180 }} transition={{ duration: 0.4, ease: [0.5, 0, 0.3, 1] }}>
                <div className="absolute inset-0 overflow-hidden rounded-r-[10px] [backface-visibility:hidden]">
                  <PlainCover />
                  {gold && (
                    <motion.div className="absolute inset-0" initial={{ clipPath: 'inset(0% 100% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }} data-gold-wipe>
                      <AlbumCover owner={you.nick} className="size-full" />
                    </motion.div>
                  )}
                </div>
                <div className="absolute inset-0 rounded-l-[10px] bg-[#B81C24] [backface-visibility:hidden] [transform:rotateY(180deg)]" />
              </motion.div>
            </motion.div>
            <p className="mt-4 text-[13px] font-extrabold uppercase tabular-nums tracking-[0.14em] text-white/70">
              {closed ? 'Album complete' : `${Math.max(1, flipped) * 9} / ${n * 9}`}
            </p>
          </motion.div>
        ) : (
          <motion.div key="card" className="flex flex-col items-center" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18 }}>
            <div className="@container relative aspect-[200/320]" style={{ width: STAGE_CARD_W }}>
              <MomentCard kind="album" you={you} tag={0} scene frameLayer={<FoldingAlbumFrame />} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Center>
  );
}

/** The album frame's two halves fold round the card from behind; under them the gold page fades out. */
function FoldingAlbumFrame() {
  return (
    <div className="absolute inset-0 [perspective:900px]">
      <motion.div className="absolute inset-0 rounded-[6px]" style={{ backgroundColor: GOLD.base }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.15, duration: 0.45 }} />
      {(['left', 'right'] as const).map((side) => (
        <motion.div
          key={side}
          className="absolute inset-0"
          style={{ clipPath: side === 'left' ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)', transformOrigin: side === 'left' ? 'left center' : 'right center' }}
          initial={{ rotateY: side === 'left' ? 178 : -178 }}
          animate={{ rotateY: 0 }}
          transition={{ delay: 0.05, duration: 0.6, ease: [0.45, 0, 0.2, 1] }}
        >
          <AlbumFrame tagProgress={0} backdrop={false} />
        </motion.div>
      ))}
    </div>
  );
}

function Leaf({ accent, code }: { accent: string; code: string }) {
  const grid = (
    <div className="absolute inset-[10%] grid grid-cols-3 gap-[6%]">
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="rounded-[2px]" style={{ backgroundColor: accent, opacity: 0.22 }} />
      ))}
    </div>
  );
  return (
    <>
      <div className="absolute inset-0 overflow-hidden rounded-r-[6px] bg-[#F4EFE2] [backface-visibility:hidden]">
        {grid}
        <div className="absolute inset-y-[8%] right-0 w-[6%] rounded-l-[2px]" style={{ backgroundColor: accent }} />
        <span className="absolute bottom-[3%] right-[10%] font-poppins text-[9px] font-extrabold text-[#0E1B3D]/55">{code}</span>
      </div>
      <div className="absolute inset-0 overflow-hidden rounded-l-[6px] bg-[#EFE8D6] [backface-visibility:hidden] [transform:rotateY(180deg)]">{grid}</div>
    </>
  );
}

/** The album's everyday cover (before the gold wipe): Shmanini red and cream. */
function PlainCover() {
  return (
    <div className="absolute inset-0 bg-[#D7262E] font-poppins">
      <div className="absolute inset-y-0 left-0 w-[10%] bg-[#B81C24]" />
      <div className="absolute inset-[7%] left-[16%] rounded-[6px] border-2 border-[#F3EBD6]/70" />
      <div className="absolute inset-x-0 top-[24%] pl-[10%] text-center font-extrabold uppercase text-[#F3EBD6]">
        <div className="text-[11px] tracking-[0.24em]">Shmanini</div>
        <div className="mt-1 text-[30px] leading-none">S3</div>
      </div>
    </div>
  );
}

/* ── Holo Me: a pack tears, a sticker slides out face down, flips to you as No. 00, one sweep of holo bands ──── */

export function HoloMeBeat({ you }: { you: You }) {
  const step = useSteps([450, 750, 1250, 1500, 2550]);
  const sweep = useTween(850, 1900);
  const torn = step >= 1;
  const out = step >= 2;
  const free = step >= 3;
  const face = step >= 4;
  return (
    <Center>
      <div className="relative aspect-[3/4]" style={{ width: 'min(50vw, 210px, calc((100dvh - 360px) * 0.6))' }}>
        <AnimatePresence>
          {!free && (
            <motion.div key="pack" className="absolute -left-[8%] -top-[12%] aspect-[5/7] w-[116%]" style={{ zIndex: 2 }} animate={torn ? { x: 0 } : { x: [0, -4, 4, -3, 3, 0] }} exit={{ y: '120%', opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } }} transition={{ duration: 0.4 }}>
              <PackFront kind="legends" className="absolute inset-0" style={torn ? { clipPath: 'inset(15% 0 0 0)' } : undefined} />
              {torn && (
                <motion.div className="absolute inset-0" style={{ clipPath: 'inset(0 0 85% 0)', transformOrigin: '90% 10%' }} initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: '40%', y: '-40%', rotate: 28, opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
                  <PackFront kind="legends" className="absolute inset-0" />
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div className="absolute inset-0 [perspective:900px]" style={{ zIndex: free ? 3 : 1 }} initial={{ y: '0%' }} animate={{ y: free ? '0%' : out ? '-64%' : '0%' }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
          <motion.div className="relative size-full [transform-style:preserve-3d]" initial={{ rotateY: 180 }} animate={{ rotateY: face ? 0 : 180 }} transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}>
            <div className="absolute inset-0 [backface-visibility:hidden]" style={{ containerType: 'inline-size' }}>
              <HoloSticker look={you.look} name={you.nick} tilt={-1 + 2 * sweep} className="!w-full" />
            </div>
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <StickerBack />
            </div>
          </motion.div>
        </motion.div>
      </div>
      <div className="h-16">{step >= 5 && <Caption top="No. 00 · You" bottom="Page 13 of your album" />}</div>
    </Center>
  );
}

function StickerBack() {
  return (
    <div className="grid size-full place-items-center rounded-[6px] border-[3px] border-white bg-[#F3EBD6] font-poppins">
      <div className="flex flex-col items-center">
        <div className="grid size-12 place-items-center rounded-full bg-[#D7262E] text-[22px] font-black text-[#F3EBD6]">S</div>
        <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#D7262E]">Shmanini</p>
      </div>
    </div>
  );
}

/**
 * Your own sticker, as the album draws it (StickerFace, its edge and name band) with your avatar in the picture.
 * `finish` extra: an Extra (gold edge, the Extra ribbon); shiny: Legends of S3 (next season's album).
 */
export function YouSticker({ you, finish, code, page }: { you: You; finish: 'extra' | 'shiny'; code: string; page: string }) {
  const s: PackSticker = { code, name: you.nick, page, art: 'stadium', accent: finish === 'extra' ? '#C99A1E' : '#1CB0F6', finish, isNew: true };
  return (
    <Fit ratio={3 / 4}>
      <div className="absolute inset-0" data-award-sticker={finish}>
        <StickerFace s={s} />
        {/* The picture area is the inner box's top 72%: the edge is 3.2% of the width on each side. */}
        <div className="pointer-events-none absolute inset-x-[3.2%] top-[2.4%] h-[68.5%] overflow-hidden">
          <div className="absolute bottom-0 left-1/2 w-[64%] -translate-x-1/2">
            <AvatarPreview customization={you.look} width="100%" />
          </div>
        </div>
      </div>
    </Fit>
  );
}
