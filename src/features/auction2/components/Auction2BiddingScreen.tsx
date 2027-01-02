'use client';

import { latinDigits } from "@/lib/i18n/digits";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardList, Users, X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useSideways } from '@/hooks/useSideways';
import { useMutedEmotes } from '@/features/emotes/mute';
import type { AvatarCustomization } from '@/types/game';
import { formatMoney } from '@/features/auction/data';
import { POS_COLORS, poppins } from '@/features/auction/constants/auction.constants';

/** Auction 1.0's heavy type, for names, amounts and buttons. */
const heavy = { ...poppins, fontWeight: 700 } as const;
import { SCREEN_GLOW } from '@/features/auction/components/shared/ScreenBackdrop';
import { AuctionScreen } from '@/features/auction/components/shared/AuctionScreen';
import { lineFilled, myLotStatus, seatOf, squadAverage, squadCount } from '../logic';
import { lineBySlot, playedRating } from '../positions';
import { SQUAD_BESIDE_GAP, SQUAD_BOARD_H, WALL_SQUAD_W, squadBeside, squadStripFits } from '../roomLayout';
import { WAIT_GAME_LOTS, clockTotalMs, foldCost, lotsToSitOut, paceServer, type RatingBand } from '../pace';
import { FirstHint, RatingGame, ReactionButton, RoomNotices, useSeatNotices } from './Auction2RoomExtras';
import { styleEffect, styleName } from '../managers';
import { POSITIONS, type Auction2DealPick, type Auction2Lot, type Auction2ReactionKind, type Auction2ReactionPayload, type Auction2Seat, type Auction2State } from '../types';
import { useServerNow } from '../useAuction2Match';
import { CardPositions, FootballerPhoto, PlayerTypeTag, RatingChip, SeatAvatar, VersionTag } from './Auction2Bits';
import { SquadOnPitch } from './Auction2SetupScreens';
import { LastDealDock, LastDealStage, useLastDeal } from './Auction2LastDeal';
import { DEAL_FLIGHT_MS, dealRoomBelow } from '../lastDeal';
import { Auction2ManagerBar, MANAGER_BAR_GAP } from './Auction2ManagerBar';
import { AuctionRoom } from './AuctionRoom';
import { BotTakeoverTag } from './BotTakeover';
import { SilentAnnouncement, SilentControls, SilentReveal, useSilentReveal } from './Auction2SilentLot';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import { useGraphicsView } from '@/lib/graphics/graphicsView';

interface Auction2BiddingScreenProps {
  state: Auction2State;
  selfSeat: Auction2Seat | null;
  serverOffsetMs: number;
  selfCustomization?: AvatarCustomization | null;
  /** Last action the server refused, shown briefly under the bid buttons. */
  errorMessage?: string | null;
  onBid: (amount: number) => void;
  onOut: () => void;
  /** The last deal: the card he takes. */
  onDeal?: (pick: Auction2DealPick) => void;
  /** The silent auction: the number he has written, as the server holds it. */
  sealedHeld?: { lotId: string; amount: number } | null;
  /** Every emote he has, once he has bought any. */
  emotes?: readonly Auction2ReactionKind[];
  /** Reactions: how to send one, and what the room has just seen. */
  onReact?: (kind: Auction2ReactionKind) => boolean | void;
  reactions?: Auction2ReactionPayload[];
}

/** The bidding, with the numbers of a silent auction opened over it before their sale goes on. */
export function Auction2BiddingScreen(props: Auction2BiddingScreenProps) {
  const { shown, opened } = useSilentReveal(props.state);
  const lot = shown.currentLot;
  const held = shown !== props.state;
  return (
    <div className="relative">
      {/* While the numbers are opened over it, the lot underneath is closed: nothing in it can be pressed. */}
      <div className="contents" inert={held}>
        <BiddingRoom {...props} state={shown} selfSeat={held ? seatOf(shown, props.selfSeat?.seatId ?? null) : props.selfSeat} />
      </div>
      {lot?.silent && <SilentAnnouncement key={lot.lotId} lot={lot} serverOffsetMs={props.serverOffsetMs} />}
      <SilentReveal state={props.state} lot={opened} selfSeatId={props.selfSeat?.seatId ?? null} />
    </div>
  );
}

function BiddingRoom({
  state,
  selfSeat,
  serverOffsetMs,
  selfCustomization,
  errorMessage,
  onBid,
  onOut,
  onDeal,
  sealedHeld = null,
  emotes,
  onReact,
  reactions,
}: Auction2BiddingScreenProps) {
  const { t, locale } = useLocale();
  const webgl = useWebGL();
  useGraphicsView('auction');
  const lot = state.currentLot;
  const notices = useSeatNotices(state, selfSeat?.seatId ?? null);
  // Muted on this device: nobody's reactions are shown (the switch is in the emote tray).
  const [muted] = useMutedEmotes();
  const reacting = paceServer(state) && onReact && selfSeat && !selfSeat.forfeited ? onReact : null;
  // "Guess the rating": only for a manager whose line is full and who has a while to wait. It stays on this screen.
  const [ratingPick, setRatingPick] = useState<{ lotId: string; band: RatingBand } | null>(null);
  const picked = lot && ratingPick?.lotId === lot.lotId ? ratingPick.band : null;
  const deal = lot?.deal ?? null;
  const dealChoice = useLastDeal(lot, selfSeat, serverOffsetMs, onDeal);
  const ratingGame = lot && !deal && (picked || (lot.resolution === null && lotsToSitOut(state, selfSeat, lot) >= WAIT_GAME_LOTS))
    ? <RatingGame lot={lot} picked={picked} onPick={(band) => setRatingPick({ lotId: lot.lotId, band })} />
    : null;
  // One rule at a time, each the first time it matters: the lines, the manager lots, and money that will be left over.
  const firstLot = lot !== null && lot.lotIndex <= 2 && lot.resolution === null;
  const coachLot = lot?.positionGroup === 'MGR' && lot.resolution === null;
  const lastLine = lot?.positionGroup === 'FWD' && lot.resolution === null && Boolean(selfSeat && selfSeat.budget > 12 * state.rules.minBid);
  const hint = deal ? null : coachLot
    ? <FirstHint id="coach" show text={t('auction2.hintCoach')} />
    : lastLine
      ? <FirstHint id="leftover" show text={t(!state.friendly ? 'auction2.hintLeftoverRanked' : state.transfers ?? true ? 'auction2.hintLeftoverFriendly' : 'auction2.hintLeftover')} />
      : <FirstHint id="lines" show={firstLot} text={t('auction2.hintLines')} />;
  const [viewSeatId, setViewSeatId] = useState<string | null>(null);
  // The squad hangs on the wall only when the room is wide for its height; otherwise the squads below must stay reachable.
  const [wallSquadShown, setWallSquadShown] = useState(true);
  // A signing is shown where it lands: the squad panel turns to the buyer for the result, unless the viewer picks another.
  const [pickedDuringLotId, setPickedDuringLotId] = useState<string | null>(null);
  const signedBy = lot && lot.resolution !== null && lot.resolution !== 'unsold' ? seatOf(state, lot.winnerSeatId) : null;
  const viewedSeat = (signedBy && pickedDuringLotId !== lot?.lotId ? signedBy : null)
    ?? seatOf(state, viewSeatId) ?? selfSeat ?? state.seats[0];

  // The signed player travels from the block to his slot on the buyer's pitch; until he lands the slot waits for him.
  const photoRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<{ lotId: string; from: DOMRect; to: DOMRect } | null>(null);
  const [landedLotId, setLandedLotId] = useState<string | null>(null);
  const signingLotId = signedBy && lot ? lot.lotId : null;
  const signedId = signedBy && lot ? lot.footballer.id : null;
  // (After the last deal both cards are turned over first.)
  const flightMs = deal ? DEAL_FLIGHT_MS : 600;
  useEffect(() => {
    if (!signingLotId || !signedId) return;
    const id = window.setTimeout(() => {
      const from = photoRef.current?.getBoundingClientRect();
      // The squad is on the wall on a wide screen and in the slide-up panel on a phone: fly to the one that is shown.
      const to = [...document.querySelectorAll(`[data-squad-slot="${CSS.escape(signedId)}"]`)].map((slot) => slot.getBoundingClientRect()).find((rect) => rect.width > 0);
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!from || !to || still) setLandedLotId(signingLotId);
      else setFlight({ lotId: signingLotId, from, to });
      // The settled lot is on screen two seconds: he sets off as the hammer's second knock lands, and is in his slot before the next lot.
    }, flightMs);
    return () => window.clearTimeout(id);
  }, [flightMs, signedId, signingLotId]);
  const flying = flight !== null && flight.lotId === signingLotId;
  const landed = signingLotId !== null && landedLotId === signingLotId;
  // How much of the room the controls cover, so the room can frame itself in the rest.
  const dockRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [insets, setInsets] = useState({ controls: 0, now: 0, strip: 0, bar: 0, width: 0, height: 0, side: 0 });
  // A phone held sideways: the controls stand beside the room, which gets the whole height.
  const sideways = useSideways();
  useEffect(() => {
    if (!webgl) return;
    const measure = () => {
      const width = roomRef.current?.clientWidth ?? 0;
      // The squad strip is counted apart: whether the squad fits beside the room must not depend on the strip it would replace.
      const stripEl = dockRef.current?.querySelector<HTMLElement>('[data-squad-strip]');
      const stripHeight = stripEl && !sideways ? stripEl.offsetHeight + SQUAD_STRIP_GAP : 0;
      // So is the managers' bar: it takes the place of the plates under their feet.
      const barHeight = barRef.current ? barRef.current.offsetHeight + MANAGER_BAR_GAP : 0;
      const height = sideways ? 0 : (dockRef.current?.offsetHeight ?? 0) - stripHeight - barHeight;
      const side = sideways ? dockRef.current?.offsetWidth ?? 0 : 0;
      const roomHeight = roomRef.current?.clientHeight ?? 0;
      // The controls come and go with the manager's turn; the room is framed for the tallest they get, so it never moves.
      setInsets((old) => {
        const controls = old.width === width && !sideways && !old.side ? Math.max(old.controls, height) : height;
        return old.controls === controls && old.now === height && old.strip === stripHeight && old.bar === barHeight && old.width === width && old.height === roomHeight && old.side === side ? old : { controls, now: height, strip: stripHeight, bar: barHeight, width, height: roomHeight, side };
      });
    };
    const observer = new ResizeObserver(measure);
    if (dockRef.current) observer.observe(dockRef.current);
    if (roomRef.current) observer.observe(roomRef.current);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [webgl, sideways]);
  const low = insets.height < 480;
  // The last deal's controls are lower than the bidding's, and its cards need the room: the hall is framed for what there is.
  const controlsHeight = deal ? insets.now : insets.controls;
  const coveredBelow = controlsHeight + insets.strip + insets.bar;
  // Under the header: on a narrow screen its two lines, on a wider one its one.
  const dealTop = insets.width >= 576 ? (low ? 48 : 60) : 88;
  // An upright phone: the managers' names and numbers stand in a bar over the controls, where all of them can be read.
  const bar = insets.width > 0 && insets.width < 576 && !sideways;
  // A laptop: too low for the squad on the wall, wide enough to keep it beside the room. Only a phone has to open it.
  const beside = wallSquadShown ? null : squadBeside(insets.width, insets.height - insets.controls, state.seats.length);
  const categoryTitle = state.category ? state.category.title[locale] ?? state.category.title.en ?? null : null;

  const flightLayer = flying && flight && lot && (
    <motion.div
      key={flight.lotId}
      className="pointer-events-none fixed left-0 top-0 z-50"
      initial={{ x: flight.from.left, y: flight.from.top, width: flight.from.width, height: flight.from.height, rotate: 0 }}
      animate={{
        x: [flight.from.left, (flight.from.left + flight.to.left) / 2, flight.to.left + flight.to.width / 2 - 22],
        y: [flight.from.top, Math.min(flight.from.top, flight.to.top) - 90, flight.to.top + flight.to.height / 2 - 22],
        width: [flight.from.width, flight.from.width * 0.8, 44],
        height: [flight.from.height, flight.from.height * 0.8, 44],
        rotate: [0, -8, 0],
      }}
      transition={{ duration: 0.8, ease: [0.3, 0, 0.2, 1], times: [0, 0.45, 1] }}
      onAnimationComplete={() => { setLandedLotId(flight.lotId); setFlight(null); }}
    >
      <div className="size-full overflow-hidden rounded-full ring-4 ring-brand-yellow">
        <FlyingPhoto footballer={lot.footballer} />
      </div>
    </motion.div>
  );
  const onView = (seatId: string) => { setViewSeatId(seatId); if (lot?.resolution) setPickedDuringLotId(lot.lotId); };
  // Where the squad is not on the wall (a phone), it slides up over the room.
  const [squadOpen, setSquadOpen] = useState(false);
  const squadShown = wallSquadShown || beside !== null;
  // On a phone his squad is always there as a strip over the controls. (Without the height for it, the button in the header.)
  const strip = !squadShown && !low && squadStripFits(insets.height - insets.controls - Math.max(0, insets.bar - PLATE_ROOM), state.seats.length);
  const showSquad = () => { if (!squadShown) setSquadOpen(true); };
  // The window grew until the squad stands beside the room: the sheet is closed for good, not only while it does.
  if (beside && squadOpen) setSquadOpen(false);
  const sheetOpen = squadOpen && !squadShown;
  const sheet = useRef<HTMLDivElement>(null);
  const sheetClose = useRef<HTMLButtonElement>(null);
  // A modal sheet: focus moves into it and stays there, Escape closes it, and focus goes back to what opened it.
  useEffect(() => {
    if (!sheetOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheetClose.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSquadOpen(false);
      if (event.key !== 'Tab' || !sheet.current) return;
      const stops = [...sheet.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]')];
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement !== edge && sheet.current.contains(document.activeElement)) return;
      event.preventDefault();
      (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [sheetOpen]);
  // Flip through the squads in table order, starting from the one on show.
  const stepSquad = (direction: -1 | 1) => {
    const at = state.seats.findIndex((seat) => seat.seatId === viewedSeat?.seatId);
    const next = state.seats[(Math.max(0, at) + direction + state.seats.length) % state.seats.length];
    if (next) onView(next.seatId);
  };
  const squadPanel = viewedSeat && (
    <SquadPanel
      onStep={stepSquad}
      seat={viewedSeat}
      required={viewedSeat.required ?? state.required}
      isSelf={viewedSeat.seatId === selfSeat?.seatId}
      pendingId={signingLotId && !landed ? signedId : null}
      freshId={landed ? signedId : null}
    />
  );

  const wideSquad = viewedSeat && (
    <SquadPanel
      wide
      onStep={stepSquad}
      seat={viewedSeat}
      required={viewedSeat.required ?? state.required}
      isSelf={viewedSeat.seatId === selfSeat?.seatId}
      pendingId={signingLotId && !landed ? signedId : null}
      freshId={landed ? signedId : null}
    />
  );

  const dock = (
    <>
            {lot && deal ? (
              <LastDealDock state={state} lot={lot} deal={deal} selfSeat={selfSeat} choice={dealChoice} errorMessage={errorMessage} />
            ) : lot ? (
              <RoomDock state={state} lot={lot} selfSeat={selfSeat} errorMessage={errorMessage} onBid={onBid} onOut={onOut} sealedHeld={sealedHeld} ratingGame={ratingGame} />
            ) : (
              <div className="flex items-center justify-center gap-3 py-3 text-white">
                <div className="size-6 animate-spin rounded-full border-[3px] border-line border-t-brand-yellow" />
                <p className="text-sm @2xl:text-base" style={poppins}>{t('auction2.starting')}</p>
              </div>
            )}
    </>
  );

  // The whole auction happens in the room: the hall fills the screen, the controls and the squad sit on top of it.
  if (webgl) {
    return (
      <div className="@container h-[var(--auction-h,100dvh)] w-full overflow-y-auto overflow-x-hidden bg-surface-page-alt">
       <div ref={roomRef} className="relative h-[var(--auction-h,100dvh)] w-full overflow-hidden">
        <div className="contents" inert={sheetOpen}>
          <AuctionRoom
            onWallSquadShown={(shown) => { setWallSquadShown(shown); if (shown) setSquadOpen(false); }}
            fill
            state={state}
            lot={lot}
            selfSeatId={selfSeat?.seatId ?? null}
            selfCustomization={selfCustomization}
            viewSeatId={viewedSeat?.seatId ?? null}
            onView={(seatId) => { onView(seatId); showSquad(); }}
            insetRight={beside?.inset ?? insets.side}
            insetBottom={coveredBelow}
            insetStrip={insets.strip}
            // On a narrow screen the header and the clock; on a wider one the clock is in the controls and the boards may reach the top.
            insetTop={insets.width >= 576 ? (low ? 44 : 16) : 100}
            compact={low}
            noPlates={bar}
            reactions={muted ? undefined : reactions}
            photoRef={deal ? undefined : photoRef}
            photoGone={flying || landed}
            wallSquad={beside ? null : wideSquad}
          />
        </div>

        <div inert={sheetOpen} style={beside || insets.side ? { right: beside?.inset ?? insets.side } : undefined} className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent px-14 pb-10 sideways:pl-28 sideways:pr-3 @3xl:pl-28 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white/70">
          <div className="flex items-center justify-between gap-2">
            <div className="hidden min-w-0 @xl:block">
              <p className="truncate pb-[0.25em] -mb-[0.25em] text-xs @2xl:text-sm" style={poppins}>{categoryTitle ?? t('auction2.title')}</p>
              <p className="truncate pb-[0.25em] -mb-[0.25em] text-xs tabular-nums text-white/70 @2xl:text-xs" style={poppins}>
                {t('auction2.lotProgress', { current: Math.max(1, state.lotsPlayed), remaining: state.lotsRemaining })}
              </p>
            </div>
            {/* A narrow screen: the clock shares the top line with the squad button (a wider one has it in the controls). */}
            {lot && lot.resolution === null && !sideways ? (
              <div className="flex h-9 min-w-0 flex-1 items-center rounded-full border-2 border-line bg-surface-page-alt/90 px-3 @xl:hidden">
                <div className="w-full">
                  <LotClock wide lot={lot} totalMs={clockTotalMs(state.rules, lot)} serverOffsetMs={serverOffsetMs} />
                </div>
              </div>
            ) : <div className="flex-1 @xl:hidden" />}
            <button
              type="button"
              onClick={() => { onView(selfSeat?.seatId ?? state.seats[0].seatId); showSquad(); }}
              className={`pointer-events-auto flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-surface-page-alt/90 px-3 text-xs text-white ${strip ? 'hidden' : squadShown ? '@5xl:hidden' : ''}`}
              style={poppins}
            >
              <Users className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap leading-tight">{t('auction2.mySquad')}</span>
              <ChevronDown className="hidden size-4 shrink-0 @xl:block" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1.5 truncate pb-[0.25em] -mb-[0.25em] text-xs tabular-nums text-white/70 @xl:hidden" style={poppins}>
            {categoryTitle ?? t('auction2.title')} · {t('auction2.lotProgress', { current: Math.max(1, state.lotsPlayed), remaining: state.lotsRemaining })}
          </p>
        </div>

        {beside && wideSquad && <SquadBeside height={beside.height}>{wideSquad}</SquadBeside>}

        {/* The last deal hangs over the darkened wall; the managers stay in the light under it. */}
        {lot && deal && insets.height > 0 && (
          <div
            key={lot.lotId}
            inert={sheetOpen}
            // (Only the cards take taps: the managers and the squad behind it still open.)
            className="pointer-events-none absolute left-0 top-0 z-[5] flex flex-col bg-gradient-to-b from-black/95 via-black/80 to-transparent"
            style={{ right: beside?.inset ?? insets.side, bottom: coveredBelow, paddingTop: dealTop, paddingBottom: dealRoomBelow(insets.height - coveredBelow - dealTop) }}
          >
            <LastDealStage state={state} lot={lot} deal={deal} choice={dealChoice} photoRef={photoRef} photoGone={flying || landed} className="min-h-0 w-full flex-1 pt-1" />
          </div>
        )}

        {/* A manager dropped, came back or left: said once, under the header, where it covers nobody. */}
        <RoomNotices notices={notices} className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+6.75rem)] z-30 @xl:top-[calc(env(safe-area-inset-top)+4.25rem)]" />

        <div ref={dockRef} inert={sheetOpen} data-side-controls={sideways || undefined} className={sideways
          ? '@container pointer-events-none absolute inset-y-0 right-0 z-20 flex w-[min(24rem,48%)] flex-col justify-end py-2 pl-1 pr-[calc(env(safe-area-inset-right)+0.5rem)] *:pointer-events-auto *:shrink-0'
          : 'absolute inset-x-0 bottom-0 z-20 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] @2xl:px-4 @2xl:pb-4'}>
          {/* Floats over the floor in front of the controls: it is not part of their height, so the room does not move for it. Clear of the managers' numbers. */}
          <div className={sideways ? 'mb-2 [@media(max-height:360px)]:hidden' : `pointer-events-none absolute inset-x-2 bottom-full flex justify-center @2xl:inset-x-4 ${bar ? 'mb-2' : 'mb-20'}`}>
            <div className="pointer-events-auto w-full max-w-xl">{hint}</div>
          </div>
          {reacting && (
            <div className="mx-auto mb-1.5 flex w-full max-w-3xl justify-end">
              <ReactionButton onReact={reacting} owned={emotes} place="auctionBid" matchId={state.matchId} />
            </div>
          )}
          {bar && (
            <Auction2ManagerBar
              ref={barRef}
              state={state}
              lot={lot}
              selfSeatId={selfSeat?.seatId ?? null}
              viewSeatId={viewedSeat?.seatId ?? null}
              onView={(seatId) => { onView(seatId); showSquad(); }}
            />
          )}
          {strip && (
            <SquadStrip
              slim={insets.height - insets.controls < 520 || state.seats.length > 4}
              seat={selfSeat ?? viewedSeat ?? state.seats[0]}
              required={(selfSeat ?? viewedSeat)?.required ?? state.required}
              isSelf={selfSeat !== null}
              pendingId={signingLotId && !landed ? signedId : null}
              target={!sheetOpen}
              onOpen={() => { onView((selfSeat ?? viewedSeat ?? state.seats[0]).seatId); showSquad(); }}
            />
          )}
          <div className={`mx-auto w-full max-w-3xl rounded-xl border-2 border-line bg-surface-page-alt/95 p-3 @2xl:p-4 ${sideways ? 'flex min-h-24 shrink! flex-col' : ''}`}>
            {/* On a wider screen the clock runs along the top of the controls, where the manager is already looking. */}
            <div className={`mb-2 h-6 ${sideways ? 'shrink-0' : 'hidden @xl:block'}`}>
              {lot && lot.resolution === null && <LotClock wide lot={lot} totalMs={clockTotalMs(state.rules, lot)} serverOffsetMs={serverOffsetMs} />}
            </div>
            {/* (Too low for all of it: it scrolls under the clock.) */}
            <div className={sideways ? '-m-1 min-h-0 overflow-y-auto overscroll-contain p-1' : 'contents'}>{dock}</div>
          </div>
        </div>

        {/* Phone: the squad slides up over the room; the arrows flip to the other managers'. */}
        <AnimatePresence>
          {sheetOpen && squadPanel && (
            <>
              <motion.button
                key="squad-backdrop"
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => setSquadOpen(false)}
                className="absolute inset-0 z-30 bg-black/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <motion.div
                key="squad-sheet"
                ref={sheet}
                role="dialog"
                aria-modal="true"
                aria-label={t('auction2.mySquad')}
                className="absolute inset-x-0 bottom-0 z-40 mx-auto max-h-[85%] w-full max-w-xl overflow-y-auto rounded-t-xl border-2 border-b-0 border-line bg-surface-page-alt pb-[env(safe-area-inset-bottom)]"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              >
                <motion.div
                  onPanEnd={(_, info) => { if (info.offset.y > 24) setSquadOpen(false); }}
                  className="relative flex h-11 touch-none items-center justify-end px-2"
                >
                  <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-line/80" aria-hidden="true" />
                  <button
                    ref={sheetClose}
                    type="button"
                    onClick={() => setSquadOpen(false)}
                    aria-label={t('common.close')}
                    className="grid size-8 place-items-center rounded-full bg-line/50 text-white transition hover:bg-line/80"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </motion.div>
                {viewedSeat && (
                  <SquadPanel
                    bare
                    onStep={stepSquad}
                    seat={viewedSeat}
                    required={viewedSeat.required ?? state.required}
                    isSelf={viewedSeat.seatId === selfSeat?.seatId}
                    pendingId={signingLotId && !landed ? signedId : null}
                    freshId={landed ? signedId : null}
                  />
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
       </div>

        {flightLayer}
      </div>
    );
  }

  return (
    <AuctionScreen glow={SCREEN_GLOW.bidding} className="flex flex-col">
      <div className="@container relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 pb-6 pt-14 sm:px-6 sm:pt-6">
        <header className="flex items-center justify-between gap-3 pl-12 text-white/70 sm:pl-0">
          <span className="truncate pb-[0.25em] -mb-[0.25em] text-xs sm:text-sm" style={poppins}>
            {categoryTitle ?? t('auction2.title')}
          </span>
          <span className="shrink-0 text-xs tabular-nums sm:text-sm" style={poppins}>
            {t('auction2.lotProgress', { current: Math.max(1, state.lotsPlayed), remaining: state.lotsRemaining })}
          </span>
        </header>

        <RoomNotices notices={notices} />
        {hint}
        {webgl === false && (
          <SeatStrip
            state={state}
            lot={lot}
            selfSeatId={selfSeat?.seatId ?? null}
            selfCustomization={selfCustomization}
            viewSeatId={viewedSeat?.seatId ?? null}
            onView={onView}
          />
        )}

        <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="flex min-h-[380px] flex-col rounded-3xl bg-black/30 p-4 backdrop-blur-sm sm:p-6">
            {lot && deal ? (
              <>
                <div className="mb-3"><LotClock wide lot={lot} totalMs={clockTotalMs(state.rules, lot)} serverOffsetMs={serverOffsetMs} /></div>
                <LastDealStage key={lot.lotId} state={state} lot={lot} deal={deal} choice={dealChoice} photoRef={photoRef} photoGone={flying || landed} className="h-[26rem]" />
                <div className="mt-3"><LastDealDock state={state} lot={lot} deal={deal} selfSeat={selfSeat} choice={dealChoice} errorMessage={errorMessage} /></div>
              </>
            ) : lot ? (
              <LotPanel
                state={state}
                lot={lot}
                selfSeat={selfSeat}
                serverOffsetMs={serverOffsetMs}
                errorMessage={errorMessage}
                onBid={onBid}
                onOut={onOut}
                photoRef={photoRef}
                photoGone={flying || landed}
                sealedHeld={sealedHeld}
                ratingGame={ratingGame}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-white">
                <div className="size-9 animate-spin rounded-full border-[4px] border-line border-t-brand-yellow" />
                <p className="text-base sm:text-lg" style={poppins}>{t('auction2.starting')}</p>
              </div>
            )}
          </section>
          {squadPanel}
        </div>
      </div>
      {flightLayer}
    </AuctionScreen>
  );
}

/** What a manager lot shows where a player's positions would be. */
function ManagerBadge() {
  const { t } = useLocale();
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md bg-brand-yellow px-2 text-xs font-bold text-black" style={poppins}>
      <ClipboardList className="size-3.5" aria-hidden="true" />
      {t('auction2.coach')}
    </span>
  );
}

/** The lot's countdown, on its own so only it re-renders ten times a second. */
/** The full length of the clock now running: the opening clock until a lot has a bid, then the (shorter) raise clock. */
export { clockTotalMs };

function LotClock({ lot, totalMs, serverOffsetMs, wide = false }: { lot: Auction2Lot; totalMs: number; serverOffsetMs: number; wide?: boolean }) {
  const now = useServerNow(serverOffsetMs, 100, true);
  return <Clock wide={wide} remainingMs={lot.clockEndsAt ? Math.min(totalMs, Math.max(0, Date.parse(lot.clockEndsAt) - now)) : 0} totalMs={totalMs} />;
}

/** The bar at the bottom of the room: who is on the block, the price, and the manager's buttons. */
function RoomDock({
  state,
  lot,
  selfSeat,
  errorMessage,
  onBid,
  onOut,
  sealedHeld,
  ratingGame,
}: {
  ratingGame?: ReactNode;
  sealedHeld?: { lotId: string; amount: number } | null;
  state: Auction2State;
  lot: Auction2Lot;
  selfSeat: Auction2Seat | null;
  errorMessage?: string | null;
  onBid: (amount: number) => void;
  onOut: () => void;
}) {
  const { t } = useLocale();
  const bidding = lot.resolution === null;
  const leader = seatOf(state, lot.highestBidderSeatId);
  const winner = seatOf(state, lot.winnerSeatId);
  const status = myLotStatus(selfSeat, lot);
  const footballer = lot.footballer;
  const details = lot.manager
    ? [styleName(lot.manager.style), styleEffect(lot.manager.style)]
    : [footballer.currentClub, footballer.league, footballer.nationality].filter(Boolean) as string[];
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {lot.manager ? <ManagerBadge /> : <CardPositions footballer={footballer} />}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-white @2xl:text-base" style={heavy}>
              <span className="min-w-0 max-w-full truncate">{footballer.name}</span>
              <VersionTag version={footballer.version} size="sm" />
              {!lot.manager && <PlayerTypeTag type={footballer.playerType} />}
            </p>
            {details.length > 0 && <p className={`${lot.manager ? 'line-clamp-2 leading-tight' : 'truncate'} pb-[0.25em] -mb-[0.25em] text-xs text-white/70 @2xl:text-xs`} style={poppins}>{details.join(' · ')}</p>}
          </div>
        </div>
        <div className="shrink-0 text-right" role="status" aria-live="polite">
          {bidding ? (
            <>
              {lot.silent ? <p className="text-base leading-none text-brand-yellow sideways:@max-[22rem]:max-w-24 sideways:@max-[22rem]:text-xs sideways:@max-[22rem]:leading-tight @2xl:text-xl" style={heavy}>{t('auction2.silentTitle')}</p> : <>
              <p className="text-xl leading-none tabular-nums text-brand-yellow @2xl:text-2xl" style={heavy}>{leader ? formatMoney(lot.highestBid) : '—'}</p>
              <p className="mt-0.5 text-xs text-white/70 @2xl:text-xs" style={poppins}>{leader ? leader.displayName : t('auction2.noBids')}</p>
              </>}
            </>
          ) : lot.resolution === 'unsold' ? (
            <p className="text-base text-white @2xl:text-lg" style={poppins}>{t('auction2.unsold')}</p>
          ) : (
            <>
              <p className="text-base leading-none text-brand-yellow @2xl:text-lg" style={heavy}>
                {lot.resolution === 'sold' ? t('auction2.sold') : t('auction2.assigned')}
              </p>
              <p className="mt-0.5 text-xs text-white @2xl:text-sm" style={poppins}>
                {winner?.displayName ?? ''} · {lot.winningBid > 0 ? formatMoney(lot.winningBid) : t('auction2.free')}
              </p>
            </>
          )}
        </div>
      </div>

      {bidding && lot.silent && selfSeat && lot.eligibleSeatIds.includes(selfSeat.seatId) ? (
        <SilentControls key={lot.lotId} state={state} lot={lot} seat={selfSeat} held={sealedHeld?.lotId === lot.lotId ? sealedHeld.amount : null} onBid={onBid} onPass={onOut} />
      ) : bidding && status === 'can_bid' && selfSeat ? (
        <BidControls key={lot.lotId} lot={lot} seat={selfSeat} step={state.rules.bidStep} minPlayerCost={state.rules.minBid} onBid={onBid} onOut={onOut} />
      ) : (
        <>
          <p className={`rounded-2xl bg-line/30 px-4 text-center text-white/70 ${ratingGame ? 'py-1.5 text-xs' : 'py-3 text-sm'}`} style={poppins}>
            {!bidding && lot.resolution === 'unsold' && t('auction2.unsoldPenalty', { amount: formatMoney(state.rules.minBid) })}
            {!bidding && lot.resolution !== 'unsold' && typeof footballer.rating === 'number' && `${footballer.name} · ${footballer.rating}`}
            {bidding && <StatusLine state={state} lot={lot} selfSeat={selfSeat} />}
          </p>
          {ratingGame}
        </>
      )}
      {errorMessage && <p className="text-center text-xs text-brand-red" role="status">{errorMessage}</p>}
    </div>
  );
}

/** Why this manager is not bidding on the open lot, in his own case: he leads, he folded, the price left him behind, his line is full. */
function StatusLine({ state, lot, selfSeat }: { state: Auction2State; lot: Auction2Lot; selfSeat: Auction2Seat | null }) {
  const { t } = useLocale();
  const status = myLotStatus(selfSeat, lot);
  if (status === 'leading') return <>{t('auction2.youLead')}</>;
  if (status === 'priced_out') return <>{t('auction2.youPricedOut', { amount: formatMoney(selfSeat?.maxBid ?? 0) })}</>;
  if (status === 'out') return <>{t('auction2.youFolded')}</>;
  if (status === 'not_needed') return <>{t('auction2.notNeeded', { position: lot.manager ? t('auction2.coach') : lot.positionGroup })}</>;
  if (status === 'forfeited') return <>{t('auction2.left')}</>;
  void state;
  return <>{t('auction2.watching')}</>;
}

function SeatStrip({
  state,
  lot,
  selfSeatId,
  selfCustomization,
  viewSeatId,
  onView,
}: {
  state: Auction2State;
  lot: Auction2Lot | null;
  selfSeatId: string | null;
  selfCustomization?: AvatarCustomization | null;
  viewSeatId: string | null;
  onView: (seatId: string) => void;
}) {
  const { t } = useLocale();
  const total = POSITIONS.reduce((sum, position) => sum + state.required[position], 0);
  return (
    <div className={`grid grid-cols-2 gap-2 ${state.seats.length > 4 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
      {state.seats.map((seat) => {
        const isSelf = seat.seatId === selfSeatId;
        const bidding = lot?.resolution === null;
        const leading = lot?.highestBidderSeatId === seat.seatId && bidding;
        const won = lot?.winnerSeatId === seat.seatId && !bidding && lot.resolution !== 'unsold';
        const inLot = Boolean(lot?.eligibleSeatIds.includes(seat.seatId));
        const out = Boolean(lot?.outSeatIds.includes(seat.seatId));
        const dim = (seat.forfeited && !seat.botTakeover) || (bidding && (!inLot || out));
        const average = squadAverage(seat);
        const line = lot ? lineFilled(seat, lot.positionGroup, state.required) : null;
        return (
          <button
            key={seat.seatId}
            type="button"
            onClick={() => onView(seat.seatId)}
            aria-pressed={viewSeatId === seat.seatId}
            className={`flex items-center gap-2 rounded-2xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow ${
              leading || won
                ? 'border-white bg-raised'
                : viewSeatId === seat.seatId
                  ? 'border-line bg-line/50'
                  : 'border-line bg-black/30'
            } ${dim ? 'opacity-50' : ''}`}
          >
            <SeatAvatar seat={seat} size={36} selfCustomization={isSelf ? selfCustomization : null} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-xs text-white sm:text-sm" style={poppins}>
                <span dir="auto" className="truncate">{seat.displayName}</span>
                {seat.botTakeover && <Bot className="size-3.5 shrink-0 text-brand-yellow" aria-label={t('auction2.botPlays')} />}
                {isSelf && <span className="shrink-0 text-xs text-brand-yellow">{t('auctionGame.you')}</span>}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-white/70 sm:text-xs" style={poppins}>
                <span className="text-brand-green">{formatMoney(seat.budget)}</span>
                {lot?.resolution === 'unsold' && lot.penalties.filter((penalty) => penalty.seatId === seat.seatId).map((penalty) => (
                  <span key={penalty.seatId} className="rounded-md bg-brand-red px-1.5 text-play-ink" data-penalty={seat.seatId}>−{formatMoney(penalty.amount)}</span>
                ))}
                {line && lot && <span className="whitespace-nowrap text-white">{lot.positionGroup} {line.have}/{line.need}</span>}
                <span>{squadCount(seat)}/{total}</span>
                {average !== null && <span className="text-white/70">{average.toFixed(1)}</span>}
              </span>
              <span className="mt-1 block h-3 text-xs text-white/70" style={poppins}>
                {seat.forfeited && !seat.botTakeover
                  ? t('auction2.left')
                  : leading
                    ? t('auction2.leading')
                    : bidding && inLot && out
                      ? t('auction2.out')
                      : seat.botTakeover ? <BotTakeoverTag /> : ''}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function LotPanel({
  state,
  lot,
  selfSeat,
  serverOffsetMs,
  errorMessage,
  onBid,
  onOut,
  photoRef,
  photoGone,
  sealedHeld,
  ratingGame,
}: {
  ratingGame?: ReactNode;
  sealedHeld?: { lotId: string; amount: number } | null;
  /** The player's picture on the block: where his flight to the squad starts. */
  photoRef: RefObject<HTMLDivElement | null>;
  /** He has left for the buyer's squad. */
  photoGone: boolean;
  state: Auction2State;
  lot: Auction2Lot;
  selfSeat: Auction2Seat | null;
  serverOffsetMs: number;
  errorMessage?: string | null;
  onBid: (amount: number) => void;
  onOut: () => void;
}) {
  const { t } = useLocale();
  const bidding = lot.resolution === null;
  const now = useServerNow(serverOffsetMs, 100, bidding);
  const remainingMs = bidding && lot.clockEndsAt ? Math.min(clockTotalMs(state.rules, lot), Math.max(0, Date.parse(lot.clockEndsAt) - now)) : 0;
  const leader = seatOf(state, lot.highestBidderSeatId);
  const winner = seatOf(state, lot.winnerSeatId);
  const status = myLotStatus(selfSeat, lot);
  const footballer = lot.footballer;
  const details = lot.manager
    ? [styleName(lot.manager.style), styleEffect(lot.manager.style)]
    : [footballer.currentClub, footballer.league, footballer.nationality].filter(Boolean) as string[];

  return (
    <div className="flex flex-1 flex-col items-center gap-4 text-center">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-2">
          {lot.manager ? <ManagerBadge /> : <CardPositions footballer={footballer} />}
          <VersionTag version={footballer.version} />
        </div>
        {bidding && <Clock remainingMs={remainingMs} totalMs={clockTotalMs(state.rules, lot)} />}
      </div>

      <motion.div
        key={lot.lotId}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-2"
      >
        <div className={`relative transition-opacity duration-200 ${photoGone ? 'opacity-20' : ''}`}>
          <div ref={photoRef} className="rounded-full">
            <FootballerPhoto footballer={footballer} size={132} className="border-4 border-line" />
          </div>
          <span className="absolute -bottom-2 -right-2">
            {typeof footballer.rating === 'number' ? (
              <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} className="inline-block">
                <RatingChip rating={footballer.rating} size="xl" />
              </motion.span>
            ) : (
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-line/80 text-2xl text-white/70"
                style={poppins}
                aria-label={t('auction2.ratingHidden')}
                title={t('auction2.ratingHidden')}
              >
                ?
              </span>
            )}
          </span>
        </div>
        <h2 className="mt-2 text-2xl text-white sm:text-3xl" style={poppins}>{footballer.name}</h2>
        {!lot.manager && <PlayerTypeTag type={footballer.playerType} size="md" />}
        {details.length > 0 && (
          <p className="text-xs text-white/70 sm:text-sm" style={poppins}>{details.join(' · ')}</p>
        )}
      </motion.div>

      <AnimatePresence mode="wait">
        {bidding ? (
          <motion.div key="live" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <div className="mx-auto mb-4 max-w-sm rounded-2xl bg-black/40 px-4 py-3">
              <p className="text-xs text-white/70" style={poppins}>
                {t('auctionGame.highestBid')}
              </p>
              <p className="mt-1 text-3xl tabular-nums text-brand-yellow sm:text-4xl" style={poppins} aria-live="polite">
                {leader ? formatMoney(lot.highestBid) : '—'}
              </p>
              <p className="mt-1 h-4 text-xs text-white/70" style={poppins}>
                {leader ? leader.displayName : t('auction2.noBids')}
              </p>
            </div>

            {lot.silent && selfSeat && lot.eligibleSeatIds.includes(selfSeat.seatId) ? (
              <SilentControls key={lot.lotId} state={state} lot={lot} seat={selfSeat} held={sealedHeld?.lotId === lot.lotId ? sealedHeld.amount : null} onBid={onBid} onPass={onOut} />
            ) : status === 'can_bid' && selfSeat ? (
              <BidControls key={lot.lotId} lot={lot} seat={selfSeat} step={state.rules.bidStep} minPlayerCost={state.rules.minBid} onBid={onBid} onOut={onOut} />
            ) : (
              <div className="flex flex-col gap-2">
                <p className="rounded-2xl bg-line/30 px-4 py-3 text-sm text-white/70" style={poppins}>
                  <StatusLine state={state} lot={lot} selfSeat={selfSeat} />
                </p>
                {ratingGame}
              </div>
            )}
            <p className="mt-2 h-4 text-xs text-brand-red" role="status">{errorMessage ?? ''}</p>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full rounded-2xl bg-black/40 px-4 py-5"
            role="status"
          >
            {lot.resolution === 'unsold' ? (
              <>
                <p className="text-2xl text-white" style={poppins}>{t('auction2.unsold')}</p>
                <p className="mt-2 text-sm text-white/70" style={poppins}>
                  {t('auction2.unsoldPenalty', { amount: formatMoney(state.rules.minBid) })}
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl text-brand-yellow" style={poppins}>
                  {lot.resolution === 'sold' ? t('auction2.sold') : t('auction2.assigned')}
                </p>
                <p className="mt-2 text-lg text-white" style={poppins}>
                  {winner?.displayName ?? ''} · {lot.winningBid > 0 ? formatMoney(lot.winningBid) : t('auction2.free')}
                </p>
              </>
            )}
            {ratingGame && <div className="mt-3">{ratingGame}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Clock({ remainingMs, totalMs, wide = false }: { remainingMs: number; totalMs: number; wide?: boolean }) {
  const seconds = Math.ceil(remainingMs / 1000);
  const fraction = Math.max(0, Math.min(1, remainingMs / totalMs));
  const urgent = remainingMs <= 3000;
  return (
    <div className="flex items-center gap-2" role="timer" aria-label={`${seconds}`}>
      <div className={`overflow-hidden rounded-full bg-line/50 ${wide ? 'h-2.5 flex-1' : 'h-2 w-28 sm:w-40'}`}>
        <div
          className={`h-full rounded-full ${urgent ? 'bg-tictactoe' : 'bg-brand-yellow'}`}
          style={{ width: `${fraction * 100}%`, transition: 'width 100ms linear' }}
        />
      </div>
      <span className={`w-6 text-right text-lg tabular-nums ${urgent ? 'text-brand-red' : 'text-white'}`} style={poppins}>
        {seconds}
      </span>
    </div>
  );
}

const MILLION = 1_000_000;

/** The manager's buttons: raise by one step, by five, go all in, fold, or type an amount. */
function BidControls({
  lot,
  seat,
  step,
  minPlayerCost,
  onBid,
  onOut,
}: {
  lot: Auction2Lot;
  seat: Auction2Seat;
  step: number;
  /** What each place still empty after this lot must be able to cost: that much of the budget is out of reach. */
  minPlayerCost: number;
  onBid: (amount: number) => void;
  onOut: () => void;
}) {
  const { t } = useLocale();
  const [typed, setTyped] = useState('');
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const plusOne = lot.minBid;
  const reserve = minPlayerCost > 0 ? Math.max(0, seat.budget - seat.maxBid) : 0;
  const plusFive = Math.min(seat.maxBid, Math.max(lot.minBid, lot.highestBid + 5 * step));
  const typedAmount = typed === '' ? null : Math.round(Number(typed) * MILLION);
  const typedValid = typedAmount !== null && Number.isFinite(typedAmount)
    && typedAmount >= lot.minBid && typedAmount <= seat.maxBid && typedAmount % step === 0;
  const stepLabel = (steps: number) => `+${(steps * step) / MILLION}`;
  // Folding is free once somebody has bid. Before that it can cost: if the whole table passes, everyone who needed him pays.
  const cost = foldCost(seat, lot, minPlayerCost);
  const foldLine = !cost ? null : 'pay' in cost ? t('auction2.foldCost', { amount: formatMoney(cost.pay) }) : t('auction2.foldForced', { amount: formatMoney(cost.forced) });
  const raise = 'flex h-14 [@media(max-height:480px)]:h-11 flex-col items-center justify-center rounded-2xl px-3 text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40';

  // In the narrow controls of a small phone held sideways the amount to type needs a row of its own.
  const half = 'col-span-2 sideways:@max-[22rem]:col-span-3';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-6 gap-2 @xl:flex">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => onBid(plusOne)}
          aria-label={t('auction2.bidAmount', { amount: formatMoney(plusOne) })}
          className={`${raise} ${half} bg-brand-yellow !text-play-ink hover:bg-brand-yellow-deep @xl:order-2 @xl:flex-1`}
          style={poppins}
        >
          <span className="text-xl leading-none" style={heavy}>{stepLabel(1)}</span>
          <span className="mt-1 text-xs leading-none tabular-nums">{formatMoney(plusOne)}</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          disabled={plusFive <= plusOne}
          onClick={() => onBid(plusFive)}
          aria-label={t('auction2.bidAmount', { amount: formatMoney(plusFive) })}
          className={`${raise} ${half} bg-line/50 hover:bg-line/80 @xl:order-3 @xl:flex-1`}
          style={poppins}
        >
          <span className="text-xl leading-none" style={heavy}>{stepLabel(5)}</span>
          <span className="mt-1 text-xs leading-none tabular-nums text-white">{formatMoney(plusFive)}</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => { if (armed) { setArmed(false); onBid(seat.maxBid); } else setArmed(true); }}
          className={`${raise} ${half} @xl:order-5 @xl:flex-1 ${armed ? 'bg-tictactoe hover:bg-brand-red/90' : 'bg-brand-yellow !text-black hover:bg-brand-yellow/90'}`}
          style={poppins}
        >
          <span style={heavy} className="whitespace-nowrap text-sm leading-none tabular-nums @sm:text-base @xl:text-sm @3xl:text-base">{armed ? formatMoney(seat.maxBid) : t('auction2.allIn')}</span>
          <span className="mt-1 text-xs leading-none tabular-nums opacity-85">
            {armed ? t('auction2.allInConfirm') : formatMoney(seat.maxBid)}
          </span>
        </motion.button>
        <button
          type="button"
          onClick={onOut}
          aria-label={foldLine ?? t('auction2.fold')}
          title={foldLine ?? undefined}
          className={`${raise} ${half} bg-brand-red hover:bg-brand-red/90 @xl:order-1 @xl:w-20 @3xl:w-24`}
          style={poppins}
        >
          <span className="text-base leading-none" style={heavy}>{t('auction2.fold')}</span>
          {/* What it costs right now, on the button itself: the sentence is under the buttons. */}
          {cost && 'pay' in cost && <span className="mt-1 text-xs leading-none tabular-nums text-white">−{formatMoney(cost.pay)}</span>}
        </button>
        <form
          className="col-span-4 sideways:@max-[22rem]:col-span-6 flex h-14 [@media(max-height:480px)]:h-11 items-center gap-1 rounded-2xl border-2 border-line bg-line/30 pl-3 pr-1.5 focus-within:border-brand-green @xl:order-4 @xl:w-40 @3xl:w-56"
          onSubmit={(event) => { event.preventDefault(); if (typedValid && typedAmount !== null) { onBid(typedAmount); setTyped(''); } }}
        >
          <span className="text-lg text-white/70" style={poppins}>€</span>
          <input
            type="text"
            inputMode="numeric"
            value={typed}
            onChange={(event) => setTyped(latinDigits(event.target.value).replace(/[^0-9]/g, '').slice(0, 4))}
            placeholder={String(lot.minBid / MILLION)}
            aria-label={t('auction2.customBid')}
            className="w-full min-w-0 bg-transparent text-xl tabular-nums text-white outline-none placeholder:text-white/50"
            style={poppins}
          />
          <span className="text-lg text-white/70" style={poppins}>M</span>
          <button
            type="submit"
            disabled={!typedValid}
            className="ml-1 h-10 [@media(max-height:480px)]:h-8 shrink-0 rounded-xl bg-brand-yellow px-3 text-sm text-play-ink transition hover:bg-brand-yellow-deep/90 disabled:bg-line/50 disabled:text-white/50"
            style={poppins}
          >
            {t('auction2.bid')}
          </button>
        </form>
      </div>
      {foldLine && <p className="text-center text-xs text-brand-yellow" style={poppins} data-fold-cost>{foldLine}</p>}
      <p className="text-center text-xs text-white/70 [@media(max-height:480px)]:hidden" style={poppins}>
        {reserve > 0
          ? t('auction2.maxBidReserve', { amount: formatMoney(seat.maxBid), reserve: formatMoney(reserve), count: Math.round(reserve / minPlayerCost) })
          : t('auction2.maxBid', { amount: formatMoney(seat.maxBid) })}
      </p>
    </div>
  );
}

/** The picture in flight: fills whatever size the flight is at. */
function FlyingPhoto({ footballer }: { footballer: Auction2Lot['footballer'] }) {
  if (!footballer.imageUrl) {
    return <div className="flex size-full items-center justify-center bg-surface-page-alt text-lg font-bold text-white">{footballer.name.slice(0, 1)}</div>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- remote player photos of unknown size
  return <img src={footballer.imageUrl} alt="" className="size-full bg-surface-page-alt object-cover object-top" />;
}

const SQUAD_STRIP_GAP = 6;
/** What a row of name plates in the room takes, which the bar gives back when it stands there instead. */
const PLATE_ROOM = 50;

/** The manager's whole squad in one line, for a phone: a place per player, filled with his rating. A tap or a swipe up opens it. */
export function SquadStrip({ slim = false, seat, required, isSelf, pendingId, target, onOpen }: {
  /** Little room above the controls, or a crowded table: the places and how many are filled, in one line. */
  slim?: boolean;
  seat: Auction2Seat;
  required: Auction2State['required'];
  isSelf: boolean;
  /** Signed, and still on his way to his place. */
  pendingId: string | null;
  /** A signed player flies to his place here (not while the squad is open over it). */
  target: boolean;
  onOpen: () => void;
}) {
  const { t } = useLocale();
  const total = POSITIONS.reduce((sum, position) => sum + required[position], 0);
  const signed = POSITIONS.flatMap((position) => seat.squad[position]);
  const arriving = signed.some((footballer) => footballer.id === pendingId) ? 1 : 0;
  const average = squadAverage(seat);
  const name = isSelf ? t('auction2.mySquad') : seat.displayName;
  return (
    <motion.button
      type="button"
      data-squad-strip=""
      onClick={onOpen}
      onPanEnd={(_, info) => { if (info.offset.y < -24) onOpen(); }}
      aria-haspopup="dialog"
      aria-label={`${name} ${signed.length - arriving}/${total}`}
      style={{ ...poppins, marginBottom: SQUAD_STRIP_GAP }}
      className="mx-auto flex w-full max-w-3xl touch-none flex-col items-center gap-1 rounded-2xl border-2 border-line bg-surface-page-alt/95 px-2.5 pb-1.5 pt-1 text-white"
    >
      <span className="h-1 w-8 rounded-full bg-line/80" aria-hidden="true" />
      {!slim && <span className="flex w-full items-center justify-between gap-2 text-xs leading-tight">
        <span className="min-w-0 truncate">{name}</span>
        <span className="flex shrink-0 items-center gap-1.5 tabular-nums text-white/70">
          {signed.length - arriving}/{total}
          {average !== null && <RatingChip rating={Math.round(average)} />}
          <ChevronUp className="size-4" aria-hidden="true" />
        </span>
      </span>}
      <span className="flex w-full items-center justify-between" aria-hidden="true">
        {POSITIONS.map((position) => (
          <span key={position} className="flex gap-0.5">
            {lineBySlot(seat, position, Math.max(required[position], seat.squad[position].length)).map((footballer, index) => {
              const here = footballer && footballer.id !== pendingId;
              const rating = here ? playedRating(footballer) : null;
              return (
                <span
                  key={footballer?.id ?? index}
                  data-squad-slot={target ? footballer?.id : undefined}
                  className={`grid ${slim ? 'size-5' : 'size-6'} place-items-center rounded-full text-xs tabular-nums ${here ? 'text-black' : 'border border-dashed'}`}
                  style={here ? { backgroundColor: POS_COLORS[position] } : { borderColor: POS_COLORS[position] }}
                >
                  {here ? rating === null ? '✓' : Math.round(rating) : ''}
                </span>
              );
            })}
          </span>
        ))}
        {slim && <span className="flex items-center text-xs tabular-nums text-white/70">{signed.length - arriving}/{total}<ChevronUp className="size-4" /></span>}
      </span>
    </motion.button>
  );
}

/** The squad beside the room: as wide as the board on the wall, and shrunk only when a bench line makes it too tall. */
function SquadBeside({ height, children }: { height: number; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState(SQUAD_BOARD_H);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const measure = () => { if (el.offsetHeight > 0) setNatural(el.offsetHeight); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={panel} data-squad-beside="" className="absolute z-10 origin-top-right" style={{ top: SQUAD_BESIDE_GAP, right: SQUAD_BESIDE_GAP, width: WALL_SQUAD_W, transform: `scale(${Math.min(1, height / natural)})` }}>
      {children}
    </div>
  );
}

/** A manager's squad as it is being built: on the pitch, in his formation, with the gaps still to fill. */
export function SquadPanel({
  seat,
  required,
  isSelf,
  pendingId = null,
  freshId = null,
  wide = false,
  bare = false,
  onStep,
}: {
  wide?: boolean;
  /** Inside the phone sheet, which is already the box. */
  bare?: boolean;
  /** Shown as arrows either side of the name: look at the previous or the next manager's squad. */
  onStep?: (direction: -1 | 1) => void;
  seat: Auction2Seat;
  required: Auction2State['required'];
  isSelf: boolean;
  pendingId?: string | null;
  freshId?: string | null;
}) {
  const { t } = useLocale();
  const average = squadAverage(seat);
  const total = POSITIONS.reduce((sum, position) => sum + required[position], 0);
  // Only this squad's own signing is still on its way: another manager's must not change this count.
  const arriving = pendingId && POSITIONS.some((position) => seat.squad[position].some((footballer) => footballer.id === pendingId)) ? 1 : 0;
  return (
    <aside className={bare ? 'px-3 pb-3' : 'rounded-xl border-2 border-line bg-surface-page-alt/95 p-3'}>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <span className="flex min-w-0 items-center gap-1">
          {onStep && (
            <button type="button" onClick={() => onStep(-1)} aria-label={t('auction2.previousSquad')} className="grid size-7 shrink-0 place-items-center rounded-full bg-line/50 text-white transition hover:bg-line/80 active:scale-95">
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
          )}
          <h3 className="min-w-0 truncate pb-[0.25em] -mb-[0.25em] text-sm text-white" style={heavy}>
            {isSelf ? t('auction2.mySquad') : seat.displayName}
          </h3>
          {onStep && (
            <button type="button" onClick={() => onStep(1)} aria-label={t('auction2.nextSquad')} className="grid size-7 shrink-0 place-items-center rounded-full bg-line/50 text-white transition hover:bg-line/80 active:scale-95">
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-md bg-line/50 px-1.5 py-1 text-xs tabular-nums text-white/70" style={poppins}>
            {seat.formation ? `${seat.formation} · ` : ''}{squadCount(seat) - arriving}/{total}
          </span>
          {average !== null && <RatingChip rating={Math.round(average)} />}
        </span>
      </div>
      {(seat.manager || seat.managerNeeded) && (
        // The bench: the manager he bought, or the place still waiting for one.
        <p className="mb-2 flex items-center gap-1.5 rounded-xl bg-line/30 px-2 py-1 text-xs text-white/70" style={poppins}>
          <ClipboardList className="size-3.5 shrink-0 text-brand-yellow" aria-hidden="true" />
          {seat.manager ? (
            <>
              <span className="truncate text-white">{seat.manager.name}</span>
              <span className="shrink-0 text-brand-yellow">{styleName(seat.manager.style)}</span>
              <span className="ml-auto shrink-0 tabular-nums text-white/70">{seat.paid[`manager:${seat.manager.id}`] ? formatMoney(seat.paid[`manager:${seat.manager.id}`]) : ''}</span>
            </>
          ) : <span className="text-white/70">{t('auction2.coach')} 0/1</span>}
        </p>
      )}
      <SquadOnPitch
        wide={wide}
        seat={seat}
        required={required}
        pendingId={pendingId}
        freshId={freshId}
        priceOf={(footballer) => (footballer.academy ? t('auction2.academy') : seat.paid[footballer.id] ? formatMoney(seat.paid[footballer.id]) : '')}
      />
    </aside>
  );
}
