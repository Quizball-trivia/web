'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { AuctionPrimaryButton } from '@/features/auction/components/shared/AuctionPrimaryButton';
import { PackWrapper } from '@/features/auction-packs/PackWrapper';
import { useAuctionFriendlyOptions } from '@/lib/queries/auctionFriendly.queries';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import { blockedBy, draftGrid } from '../packDraft';
import type { Auction2PackDraft as PackDraft, Auction2State } from '../types';
import { useServerNow } from '../useAuction2Match';
import { AuctionRoom } from './AuctionRoom';
import { TEAM_COLORS } from './MatchPitch';

const heavy = { ...poppins, fontWeight: 700 } as const;
/** The pack left over is held up this long before the formations (the server gives it a moment more). */
const REVEAL_MS = 2_800;
/** A pack he has picked but not confirmed is blocked when this little of his clock is left, rather than one drawn for him. */
const LAST_MOMENT_MS = 700;
/** A block the server has not shown by now may be lost (the connection dropped): the packs open again. */
const UNANSWERED_MS = 2_500;

/**
 * The table settles which pack it plays (ranked, and a friendly table whose host chose none). One pack more than the
 * managers who block hang in the auction house; each in his turn blocks one, and the auction is held on the one left. At
 * a friendly table of more than four, four drawn managers block. Everything shown is the server's (`state.packDraft`).
 */
export function Auction2PackDraft({ state, draft, selfSeatId, selfCustomization, serverOffsetMs, refusedAt = null, onBan, onDone }: {
  state: Auction2State;
  draft: PackDraft;
  selfSeatId: string | null;
  selfCustomization?: AvatarCustomization | null;
  serverOffsetMs: number;
  /** When the server last refused something of his: a block he sent may not have counted. */
  refusedAt?: number | null;
  onBan: (slug: string) => void;
  /** The pack left over has been shown. */
  onDone: () => void;
}) {
  const { t, locale } = useLocale();
  const { playSfx } = useGameSounds();
  const still = useReducedMotion();
  const webgl = useWebGL();
  const { data: options } = useAuctionFriendlyOptions(true);
  const now = useServerNow(serverOffsetMs, 200);

  const { turnSeatId, bans } = draft;
  const settled = turnSeatId === null;
  const mine = !settled && turnSeatId === selfSeatId;
  const turnSeat = state.seats.find((seat) => seat.seatId === turnSeatId) ?? null;
  const startMs = Date.parse(draft.turnStartsAt);
  const endMs = Date.parse(draft.turnEndsAt);
  const leftMs = settled ? 0 : Math.max(0, Math.min(endMs - startMs, endMs - now));

  const packs = useMemo(() => {
    const known = new Map((options?.packs ?? []).map((pack) => [pack.slug, pack]));
    return draft.packs.map((pack) => {
      const more = known.get(pack.slug);
      return {
        slug: pack.slug,
        title: pack.title[locale] ?? pack.title.en ?? pack.slug,
        countLabel: more ? t('auctionPacks.cards', { count: more.cards.toLocaleString(locale) }) : undefined,
        faces: more?.cover,
      };
    });
  }, [draft.packs, locale, options?.packs, t]);
  const last = settled ? packs.find((pack) => !bans.some((ban) => ban.slug === pack.slug)) ?? null : null;

  // What he has picked, and what he has sent: both only for the turn they were made in.
  const [picked, setPicked] = useState<{ turn: number; slug: string } | null>(null);
  const [sent, setSent] = useState<{ turn: number; at: number } | null>(null);
  const choice = mine && picked?.turn === bans.length && !bans.some((ban) => ban.slug === picked.slug) ? picked.slug : null;
  const refused = mine && sent?.turn === bans.length && refusedAt !== null && refusedAt >= sent.at;
  const waiting = mine && sent?.turn === bans.length && now - serverOffsetMs - sent.at < UNANSWERED_MS && !refused;
  const canPick = mine && !waiting && now >= startMs - 200;
  const ban = (slug: string) => {
    if (!canPick) return;
    setSent({ turn: bans.length, at: Date.now() });
    onBan(slug);
  };
  const lastMoment = canPick && choice !== null && leftMs <= LAST_MOMENT_MS;
  // Once a turn: a block refused in this moment is not sent over and over, and he can still take another pack.
  const lastMomentOf = useRef<number | null>(null);
  useEffect(() => {
    if (!lastMoment || !choice || lastMomentOf.current === bans.length) return;
    lastMomentOf.current = bans.length;
    ban(choice);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the moment comes
  }, [lastMoment]);

  // The hammer for every block, the reveal for the last, and a nudge when it is his turn.
  const heard = useRef(bans.length);
  useEffect(() => {
    if (bans.length <= heard.current) return;
    heard.current = bans.length;
    playSfx('auctionGavel');
  }, [bans.length, playSfx]);
  useEffect(() => { if (mine) playSfx('auctionClue'); }, [mine, playSfx]);
  const hurry = canPick && leftMs > 0 && leftMs <= 3_000;
  useEffect(() => { if (hurry) playSfx('auctionWarning'); }, [hurry, playSfx]);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (!settled) return;
    const shown = window.setTimeout(() => playSfx('auctionReveal'), 500);
    const over = window.setTimeout(() => done.current(), REVEAL_MS);
    return () => { window.clearTimeout(shown); window.clearTimeout(over); };
  }, [playSfx, settled]);

  // The packs take what the header, the managers and the foot of the screen leave.
  const root = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0, head: 0, foot: 0 });
  useLayoutEffect(() => {
    const measure = () => setBox((old) => {
      const next = { width: root.current?.clientWidth ?? 0, height: root.current?.clientHeight ?? 0, head: header.current?.offsetHeight ?? 0, foot: Math.max(foot.current?.offsetHeight ?? 0, 0) };
      return old.width === next.width && old.height === next.height && old.head === next.head && old.foot === next.foot ? old : next;
    });
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of [root.current, header.current, foot.current]) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Too low for the managers as well (a phone on its side): the packs alone, over the room's colours.
  const low = box.height < 480;
  const room = webgl !== false && !low;
  const grid = draftGrid(box.width, box.height - box.head - box.foot, packs.length, room);

  return (
    <div ref={root} className="@container relative h-[var(--auction-h,100dvh)] w-full overflow-hidden bg-surface-page-alt text-white" data-pack-draft="">
      {!room && <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_20%,#3a2114,transparent)]" aria-hidden="true" />}
      {room && box.height > 0 && (
        <AuctionRoom
          fill
          noPlates
          state={state}
          lot={null}
          selfSeatId={selfSeatId}
          selfCustomization={selfCustomization}
          viewSeatId={null}
          onView={() => {}}
          insetTop={box.head + grid.height}
          insetBottom={box.foot}
          draft={{ turnSeatId, bans }}
        />
      )}

      <div ref={header} className="absolute inset-x-0 top-0 z-40 flex flex-col items-center gap-2 px-14 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-center sideways:pb-1 sideways:pt-2">
        <h1 className="w-full truncate pb-[0.25em] -mb-[0.25em] text-lg leading-tight @2xl:text-3xl sideways:text-base" style={heavy} role="status" aria-live="polite">
          {last ? t('auction2.packLabel') : mine ? <span className="text-brand-yellow">{t('auction2.draftYourTurn')}</span> : t('auction2.draftTheirTurn', { name: turnSeat?.displayName ?? '' })}
        </h1>
        {settled ? (
          <p className="text-xl leading-tight text-brand-yellow @2xl:text-3xl" style={heavy}>{last?.title}</p>
        ) : (
          <>
            <p className="text-xs leading-snug text-white/70 @2xl:text-sm sideways:hidden" style={poppins}>{t(draft.order.length < state.seats.length ? 'auction2.draftRuleDrawn' : 'auction2.draftRule')}</p>
            <div className="flex w-full max-w-md items-center gap-3 rounded-full border-2 border-line bg-surface-page-alt/90 px-3 py-1" role="timer">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-line/50">
                <span suppressHydrationWarning className={`block h-full rounded-full transition-[width] duration-200 ease-linear ${mine && leftMs <= 3_000 ? 'bg-tictactoe' : 'bg-brand-yellow'}`} style={{ width: `${(leftMs / Math.max(1, endMs - startMs)) * 100}%` }} />
              </span>
              <span suppressHydrationWarning className="w-6 text-right text-lg leading-none tabular-nums" style={heavy}>{Math.ceil(leftMs / 1000)}</span>
            </div>
          </>
        )}
      </div>

      {/* The packs. Each hangs in its own place; a blocked one is struck out where it hangs, and the last one comes to the middle. */}
      {box.width > 0 && (
        <div className="absolute inset-x-0 z-40 [perspective:900px]" style={{ top: box.head, height: grid.height }} role="group" aria-label={t('auction2.draftYourTurn')}>
          {packs.map((pack, index) => {
            const spot = grid.spots[index];
            const blocked = blockedBy(draft, state.seats, pack.slug);
            const chosen = choice === pack.slug;
            const won = last?.slug === pack.slug;
            const seatIndex = blocked ? state.seats.indexOf(blocked) : -1;
            const color = TEAM_COLORS[Math.max(0, seatIndex) % TEAM_COLORS.length];
            const wonScale = Math.min(1.45, (grid.height - 8) / (grid.pack * 1.4));
            return (
              <motion.button
                key={pack.slug}
                type="button"
                data-pack={pack.slug}
                data-blocked={blocked?.seatId}
                data-won={won || undefined}
                disabled={!canPick || blocked !== null}
                aria-pressed={chosen}
                aria-label={blocked ? `${pack.title}: ${t('auction2.draftBlockedBy', { name: blocked.displayName })}` : pack.title}
                // The first tap picks it, a second on the same pack (or the button below) blocks it.
                onClick={() => { if (chosen) ban(pack.slug); else setPicked({ turn: bans.length, slug: pack.slug }); }}
                className="absolute left-0 top-0 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-brand-yellow disabled:cursor-default"
                style={{ width: grid.pack, zIndex: won ? 3 : chosen ? 2 : 1, transformStyle: 'preserve-3d' }}
                initial={still ? false : { x: grid.width / 2 - grid.pack / 2, y: grid.height, rotateY: 180, scale: 0.4, opacity: 0 }}
                animate={{
                  x: won ? grid.width / 2 - grid.pack / 2 : spot.x,
                  y: won ? grid.height / 2 - grid.pack * 0.7 : spot.y + (blocked ? grid.pack * 0.04 : chosen ? -grid.pack * 0.06 : 0),
                  rotateY: won && !still ? 360 : 0,
                  rotateZ: blocked ? (index % 2 ? 5 : -5) : 0,
                  scale: won ? wonScale : chosen ? 1.06 : blocked ? 0.94 : 1,
                  opacity: settled && !won ? 0.15 : 1,
                }}
                transition={won ? { duration: 0.8, ease: [0.2, 0.9, 0.25, 1] } : { type: 'spring', stiffness: 210, damping: 20, delay: bans.length === 0 && !chosen && !mine ? index * 0.08 : 0 }}
              >
                <motion.span
                  className="block"
                  animate={blocked ? { filter: 'grayscale(1) brightness(0.6)' } : { filter: 'grayscale(0) brightness(1)' }}
                  transition={{ duration: 0.3 }}
                >
                  <PackWrapper slug={pack.slug} size="md" title={pack.title} countLabel={pack.countLabel} faces={pack.faces} lit={chosen || won} tilt={canPick && !blocked} delay={index * 120} className="w-full" />
                </motion.span>
                {blocked && (
                  <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <svg viewBox="0 0 100 140" className="absolute inset-0 size-full overflow-visible">
                      {['M20 24 L80 90', 'M80 24 L20 90'].map((path, stroke) => (
                        <motion.path
                          key={path} d={path} fill="none" stroke="#FF4B4B" strokeWidth={11} strokeLinecap="round"
                          initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.16, delay: stroke * 0.14, ease: 'easeOut' }}
                        />
                      ))}
                    </svg>
                    <motion.span
                      initial={still ? false : { scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 420, damping: 18 }}
                      className="absolute inset-x-0 -bottom-[3%] mx-auto block w-max max-w-full truncate rounded-lg px-2 py-0.5 text-xs text-black shadow-lg @2xl:text-sm"
                      style={{ ...heavy, backgroundColor: color }}
                    >
                      {blocked.displayName}
                    </motion.span>
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}

      <div ref={foot} className="absolute inset-x-0 bottom-0 z-40 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-1 @2xl:px-4 @2xl:pb-4">
        {refused && (
          <p className="absolute inset-x-0 bottom-full mx-auto w-max max-w-[92%] rounded-xl border-2 border-brand-red bg-surface-page-alt/95 px-3 py-1.5 text-center text-sm leading-snug text-white" style={poppins} role="alert">{t('auction2.draftRefused')}</p>
        )}
        {/* The managers who block, in the order they stand: what each has blocked, who is choosing, and whose turn comes when. */}
        <ol className="mx-auto flex w-full max-w-3xl gap-1 @2xl:gap-2">
          {state.seats.map((seat, index) => {
            if (!draft.order.includes(seat.seatId)) return null;
            const his = bans.find((entry) => entry.seatId === seat.seatId);
            const turn = draft.order.indexOf(seat.seatId) + 1;
            const active = seat.seatId === turnSeatId;
            return (
              <li
                key={seat.seatId}
                data-draft-seat={seat.seatId}
                aria-current={active ? 'step' : undefined}
                className={`flex min-w-0 flex-1 basis-0 flex-col items-center gap-0.5 rounded-xl border-2 px-1 py-1 text-xs leading-normal @2xl:text-sm ${active ? 'border-brand-yellow bg-raised' : 'border-line bg-surface-page-alt/95'}`}
                style={poppins}
              >
                <span className={`flex w-full items-center justify-center gap-1 ${seat.seatId === selfSeatId ? 'text-brand-yellow' : 'text-white'}`} style={heavy}>
                  <span className="grid size-4 shrink-0 place-items-center rounded-full text-xs leading-none text-black" style={{ backgroundColor: TEAM_COLORS[index % TEAM_COLORS.length] }} aria-hidden="true">{index + 1}</span>
                  <span dir="auto" className="min-w-0 truncate">{seat.displayName}</span>
                </span>
                {his
                  ? <span className="line-clamp-1 max-w-full text-brand-red-light line-through">{packs.find((pack) => pack.slug === his.slug)?.title}</span>
                  : active
                    ? <span className="animate-pulse text-brand-yellow motion-reduce:animate-none">{t('auction2.draftChoosing')}</span>
                    : <span className="text-white/70">{t('auction2.draftTurn', { turn })}</span>}
              </li>
            );
          })}
        </ol>
        {/* Always the same height, so nothing above it moves as the turns change. */}
        <div className={`mx-auto mt-2 flex w-full max-w-sm items-center justify-center ${selfSeatId ? 'h-16 sideways:h-12' : ''}`}>
          {mine && (
            <AuctionPrimaryButton variant={choice ? 'solid' : 'outline'} disabled={!choice || !canPick} onClick={() => { if (choice) ban(choice); }}>
              {choice ? t('auction2.draftBlock', { pack: packs.find((pack) => pack.slug === choice)?.title ?? '' }) : t('auction2.draftPick')}
            </AuctionPrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
}
