'use client';

/**
 * Season 3's versus screen for a table of two to four managers: the 1v1 one's panorama, a band each. Phone: two by two
 * with VS and what each finishing place is worth on the seam; wide: side by side, the same strip along the foot.
 */

import { useCallback, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocale } from '@/contexts/LocaleContext';
import type { AuctionPlayer } from '@/features/auction/types';
import { useFlairCopy } from '@/features/flair/copy';
import { StakesByPlace } from '@/features/online-kit/RankStakes';
import { FramePanel, CornerMedallions, panelMetrics } from '@/features/showdown/framePanel';
import { AppBackground, Fig, FrameBorder, Grass, StadiumPanorama, UnitCtx, VsDisc, layoutFor, px, unitFor, useBoxSize, useSide, useU } from '@/features/showdown/parts';
import { useSeatLoadout } from '@/features/showdown/seatLoadout';
import type { RankStakesPayload } from '@/lib/realtime/socket.types';
import type { Auction2Seat, Auction2State } from '../types';

export const VERSUS_MAX_SEATS = 4;
const EASE = [0.2, 0.8, 0.2, 1] as const;

type Panel = { top: number; height: number; lines: 1 | 2 };

function SeatBand({ seat, look, rank, you, index, w, h, panelH, panelTop, panelLines, onPanel }: {
  seat: Auction2Seat; look: AuctionPlayer | undefined; rank: SeatRank | null; you: boolean; index: number; w: number; h: number;
  /** Every seat's panel as tall, and its nameplate as low, as the table's: the cards line up. */
  panelH: number; panelTop: number; panelLines: 1 | 2; onPanel: (seatId: string, m: Panel) => void;
}) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const loadout = useSeatLoadout({ customization: look?.avatarCustomization, flair: seat.card?.flair, tier: rank?.tier ?? seat.tier, ball: seat.ballId });
  const s = useSide({
    username: seat.displayName, avatar: 'avatar-1', avatarCustomization: look?.avatarCustomization, tier: rank?.tier, rankPoints: rank?.elo, placement: rank?.placement,
    countryCode: seat.card?.country ?? undefined, favoriteClub: seat.card?.clubId ?? null,
  }, loadout, you ? 'you' : 'opponent', false);
  const b = px(u, 3);
  const inset = px(u, 5);
  // (Some frames hang a crest below their edge.)
  const foot = px(u, 14);
  const floor = Math.max(panelH, panelMetrics(u, 'sm', 'tall', [s], false).height) + foot;
  const report = useCallback((m: Panel) => onPanel(seat.seatId, m), [onPanel, seat.seatId]);
  const sceneH = h - 2 * b - floor;
  const grass = sceneH * 0.2;
  // Clear of the badges above and inside its band (a figure is about half as wide as tall).
  const figH = Math.min(sceneH * 0.78, w * 1.6);
  const left = index % 2 === 0;
  const enter = 0.08 * index;
  return (
    <motion.section initial={reduce ? { opacity: 0 } : { y: index < 2 ? -30 : 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 + enter, duration: 0.45, ease: EASE }}
      className="relative shrink-0 overflow-hidden" style={{ width: w, height: h }} data-auction-versus-seat={you ? 'you' : 'rival'}>
      <div className="absolute overflow-hidden" style={{ inset: b }}>
        <StadiumPanorama id={s.stadium} night={s.night} h={`${(sceneH * 0.94).toFixed(0)}px`} bottom={`${(floor + grass * 0.8).toFixed(0)}px`} scene={s.loadout.stadiumScene} />
        <Grass night={s.night} style={{ height: floor + grass }} />
        <div className="absolute left-1/2 -translate-x-1/2" style={{ height: figH, bottom: floor + grass * 0.3 }}>
          <motion.div initial={reduce ? { opacity: 0 } : { y: '14%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + enter, duration: 0.5, ease: EASE }} className="relative h-full">
            <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/30" aria-hidden />
            <Fig s={s} mirror={!left} className="h-full" />
          </motion.div>
        </div>
        <motion.div initial={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 + enter, duration: 0.35, ease: EASE }} className="absolute" style={{ left: inset, bottom: foot }}>
          <FramePanel s={s} w={w - 2 * b - 2 * inset} size="sm" orient="tall" pingLabel="" end={false} delay={0.6 + enter} reduce={reduce} medallions={false} center align={{ top: panelTop, height: floor - foot, lines: panelLines }} onMetrics={report} />
        </motion.div>
      </div>
      <FrameBorder s={s} b={b} />
      <div className="absolute z-[3]" style={{ top: b + px(u, 8), ...(left ? { left: b + px(u, 8) } : { right: b + px(u, 8) }) }}>
        <CornerMedallions s={s} size={px(u, 28)} end={!left} delay={0.7 + enter} reduce={reduce} />
      </div>
    </motion.section>
  );
}

/**
 * A seat's Season 3 rank at this table, from the stakes answer. Null: the table isn't rated (a seat's points are then the
 * old ladder's, never shown as Elo). Rivals come in the table's seat order; a seat without a shown id is matched by it.
 */
type SeatRank = { elo?: number; tier?: string; placement?: { played: number; needed: number } };

export function seatRank(seats: readonly Auction2Seat[], seat: Auction2Seat, selfSeatId: string | null, stakes: RankStakesPayload | null, rated: boolean): SeatRank | null {
  if (!rated || !stakes) return null;
  if (seat.seatId === selfSeatId) return stakes;
  const at = seats.filter((s) => s.seatId !== selfSeatId).findIndex((s) => s.seatId === seat.seatId);
  return (seat.userId ? stakes.rivals.find((r) => r.userId === seat.userId) : undefined) ?? stakes.rivals[at] ?? {};
}

export function Auction2Versus({ state, selfSeatId, looks, stakes, rated }: {
  state: Auction2State; selfSeatId: string; looks: readonly AuctionPlayer[]; stakes: RankStakesPayload | null; rated: boolean;
}) {
  const { locale } = useLocale();
  const gameName = useFlairCopy().copy.games.auction;
  const reduce = !!useReducedMotion();
  const [ref, box] = useBoxSize<HTMLDivElement>();
  // The viewer's own seat first, on every screen.
  const seats = [...state.seats].sort((a, b) => Number(b.seatId === selfSeatId) - Number(a.seatId === selfSeatId));
  const layout = box ? layoutFor(box.w, box.h) : null;
  const wide = layout === 'horizontal';
  const u = box && layout ? unitFor(layout, box.w, box.h) : 1;
  const strip = px(u, wide ? 92 : 66);
  const cols = wide ? seats.length : 2;
  const rows = Math.ceil(seats.length / cols);
  const [panels, setPanels] = useState<Record<string, Panel>>({});
  const onPanel = useCallback((seatId: string, m: Panel) =>
    setPanels((was) => (was[seatId]?.top === m.top && was[seatId]?.height === m.height && was[seatId]?.lines === m.lines ? was : { ...was, [seatId]: m })), []);
  // One card whose rank takes two lines gives every card two, so the rows under it line up across the table.
  const panelLines: 1 | 2 = Object.values(panels).some((m) => m.lines === 2) ? 2 : 1;
  const panelTop = Math.max(0, ...Object.values(panels).map((m) => m.top));
  const panelH = Math.max(0, ...Object.values(panels).map((m) => m.height + panelTop - m.top));
  const rankOf = (seat: Auction2Seat) => seatRank(state.seats, seat, selfSeatId, stakes, rated);
  const band = (from: number, to: number) => box && (
    <div className="flex justify-center">
      {seats.slice(from, to).map((seat, i) => (
        <SeatBand key={seat.seatId} seat={seat} look={looks.find((p) => p.id === seat.seatId)} rank={rankOf(seat)} you={seat.seatId === selfSeatId} panelH={panelH} panelTop={panelTop} panelLines={panelLines} onPanel={onPanel}
          index={from + i} w={box.w / (to - from > seats.length - from ? seats.length - from : cols)} h={(box.h - strip) / rows} />
      ))}
    </div>
  );
  const seam = (
    <motion.div initial={reduce ? { opacity: 0 } : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.75, type: 'spring', stiffness: 220, damping: 16 }}
      className="relative z-10 flex items-center justify-center gap-3 px-3" style={{ height: strip }} data-auction-versus-seam>
      <VsDisc size={px(u, wide ? 60 : 42)} />
      {stakes ? <StakesByPlace stakes={stakes} locale={locale} /> : <span className="font-poppins text-sm font-semibold uppercase text-white">{gameName}</span>}
    </motion.div>
  );
  return (
    <div ref={ref} className="relative h-dvh overflow-hidden bg-surface-page" data-auction-versus={layout ?? 'measuring'}>
      <AppBackground />
      {box && layout && (
        <UnitCtx.Provider value={u}>
          <div dir="ltr" className="relative h-full">
            {band(0, cols)}
            {seam}
            {rows > 1 && band(cols, cols * 2)}
          </div>
        </UnitCtx.Provider>
      )}
    </div>
  );
}
