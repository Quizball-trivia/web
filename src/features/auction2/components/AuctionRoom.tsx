'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bot, Crown, MailCheck, WifiOff } from 'lucide-react';
import type { MessageKey } from '@/lib/i18n/messages';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { formatMoney } from '@/features/auction/data';
import { poppins } from '@/features/auction/constants/auction.constants';

/** Auction 1.0's heavy type, for names and amounts. */
const heavy = { ...poppins, fontWeight: 700 } as const;
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { kitOf } from '@/features/card-animations/CardFigure';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARM, FULL_GROUND, FULL_H, FULL_W, armJoints, idlePose, mixArms, type ArmPose } from '@/features/zone-match/zoneMatch.fullBody';
import { Howl } from 'howler';
import { useEffectsOn } from '@/lib/sounds/useGameSounds';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { lineFilled, squadCount } from '../logic';
import { REACTION_SHOWN_MS, saleVerdict } from '../pace';
import { useShownReactions } from '../useShownReactions';
import { covers, placeSaid, type Said, type SaidBox } from '../bubbleStack';
import { isEmoteLine } from '@/features/emotes/emotes';
import { isCall, ReactionChip } from './Auction2RoomExtras';
import { SALE_LANDS_S, beatenSlump, confettiBurst, hashSeed, runnerUpSeatId } from '../saleMoment';
import { styleEffect, styleName } from '../managers';
import type { Auction2Lot, Auction2ReactionPayload, Auction2State } from '../types';
import { FootballerPhoto, RatingChip, VersionTag } from './Auction2Bits';
import { ROOM_MAX_SEATS, WALL_SQUAD_W, plateGap, type RoomLayout, type RoomSpot, type WallRect } from '../roomLayout';
import { ROOM_AVATAR_HEIGHT, ROOM_WALL_Z, type Project, type RoomStage } from './AuctionRoomScene';
import { MOMENT_TIMING, hasMoment, pickMoment, saleSceneShown } from '@/features/zone-match/dark-arts/moments';
import type { SceneHost } from '@/features/zone-match/dark-arts/host/sceneHost';
import { useSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import { TEAM_COLORS } from './MatchPitch';

const AuctionRoomScene = dynamic(() => import('./AuctionRoomScene'), { ssr: false, loading: () => null });

/** The avatar is laid out at this width and scaled to its place in the room. */
export const BASE_W = 200;
export const BASE_H = (BASE_W * FULL_H) / FULL_W;
const DISPLAY_W = 480;
const DISPLAY_H = 300;
/** The tail of a speech bubble hangs this far under it. */
const BUBBLE_TAIL = 16;
/** The smallest a name plate is drawn with its whole name; closer together, the name is cut first. */
const PLATE_MIN_SCALE = 0.55;
/** With the name cut, the budget alone may still need this. */
const PLATE_LAST_SCALE = 0.4;

// Arms as directions in degrees: 0 hangs straight down, 180 points straight up, 90 is towards the viewer's right.
export const ARMS_DOWN: ArmPose = {
  L: { upper: -9, fore: -3, hand: 0, shape: 'open' },
  // The paddle rests against the hip, face out.
  R: { upper: 8, fore: 42, hand: 108, shape: 'fist' },
};
export const ARMS_BID: ArmPose = {
  L: { upper: -9, fore: -3, hand: 0, shape: 'open' },
  R: { upper: 152, fore: 174, hand: 180, shape: 'fist' },
};
const ARMS_WON: ArmPose = {
  L: { upper: -150, fore: -172, hand: 180, shape: 'fist' },
  R: { upper: 150, fore: 172, hand: 180, shape: 'fist' },
};
/** Outbid at the last: the free hand out, palm up, the paddle hanging by his side. */
const ARMS_BEATEN: ArmPose = {
  L: { upper: -30, fore: -64, hand: -72, shape: 'open' },
  R: { upper: 4, fore: 8, hand: 14, shape: 'fist' },
};
/** A sale's celebration starts as the hammer comes down (s), and is over before the next lot. */
const CELEBRATE_AT_S = 0.28;
/** Kickoff's players are this tall; the scene is brought down to the managers' height. */
const SCENE_SCALE = ROOM_AVATAR_HEIGHT / 3.35;
/** The confetti over the winner: his colour, gold and white. */
const CONFETTI_GOLD = '#F5C542';
const CONFETTI_WHITE = '#FFFFFF';
const easeOutBack = (k: number) => { const c = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.4 * c * c * c + 1.4 * c * c; };
const smooth = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** How high the paddle is (0–1), `t` seconds after a bid: up fast, held, back down. The leader keeps it at his chest. */
export function paddleRaise(t: number, leading: boolean): number {
  const held = leading ? 0.3 : 0;
  if (t < 0) return held;
  if (t < 0.28) return held + (1 - held) * easeOutBack(t / 0.28);
  if (t < 1.35) return 1;
  return held + (1 - held) * (1 - smooth((t - 1.35) / 0.45));
}

/** The bidding paddle, drawn in the upper body's own coordinates and moved with the right hand every frame. */
export function Paddle({ number, color, keep }: { number: number; color: string; keep: (el: SVGGElement | null, text: SVGGElement | null) => void }) {
  const text = useRef<SVGGElement | null>(null);
  return (
    <svg className="pointer-events-none absolute inset-x-0 top-0 overflow-visible" style={{ aspectRatio: '496 / 543' }} viewBox="0 0 496 543" aria-hidden>
      <g ref={(el) => keep(el, text.current)}>
        <rect x={-9} y={-20} width={18} height={150} rx={8} fill="#8a5a2b" stroke="#2a170b" strokeWidth={5} />
        <g transform="translate(0 196)">
          <circle r={84} fill="#f6efe2" stroke="#2a170b" strokeWidth={7} />
          <circle r={68} fill="none" stroke={color} strokeWidth={10} />
          <g ref={text}>
            <text textAnchor="middle" dominantBaseline="central" fontSize={92} fontWeight={800} fill="#1b1f23" fontFamily="system-ui, sans-serif">{number}</text>
          </g>
        </g>
      </g>
    </svg>
  );
}

interface AuctionRoomProps {
  state: Auction2State;
  lot: Auction2Lot | null;
  selfSeatId: string | null;
  selfCustomization?: AvatarCustomization | null;
  viewSeatId: string | null;
  onView: (seatId: string) => void;
  /** Fill the parent instead of sitting in a framed strip. */
  fill?: boolean;
  /** Screen space covered on the right and at the bottom; the room is framed in the rest. */
  insetRight?: number;
  insetBottom?: number;
  insetTop?: number;
  /** The part of insetBottom that is the squad strip. */
  insetStrip?: number;
  /** A low screen: the name plates keep their phone size however wide it is, one thing under the other. */
  compact?: boolean;
  /** The managers' names and numbers stand somewhere else (an upright phone's bar): none hang in the room. */
  noPlates?: boolean;
  /** The lot's picture in its frame: where the signed player's flight to the squad starts. */
  photoRef?: RefObject<HTMLDivElement | null>;
  photoGone?: boolean;
  /** Before the auction: the packs are being blocked. The manager whose turn it is stands in the light, paddle up. */
  draft?: { turnSeatId: string | null; bans: readonly { seatId: string }[] };
  /** Hung on the wall beside the lot when the screen is wide enough: the squad. */
  wallSquad?: ReactNode;
  /** Told whenever the room starts or stops having space for the squad on the wall. */
  onWallSquadShown?: (shown: boolean) => void;
  /** What the managers have just sent to the room: each shows over its sender's head for a moment. */
  reactions?: Auction2ReactionPayload[];
}

/** The auction house: the managers in the room (four at a ranked table, two to ten at a friendly one), bidding with their paddles; the hammer falls on a sale. */
export function AuctionRoom({ state, lot, selfSeatId, selfCustomization, viewSeatId, onView, fill = false, insetRight = 0, insetBottom = 0, insetTop = 0, insetStrip = 0, compact = false, noPlates = false, draft, photoRef, photoGone = false, wallSquad, onWallSquadShown, reactions }: AuctionRoomProps) {
  const wallShown = useRef<boolean | null>(null);
  const tellWall = useRef(onWallSquadShown);
  useEffect(() => { tellWall.current = onWallSquadShown; }, [onWallSquadShown]);
  const { t } = useLocale();
  const { playSfx } = useGameSounds();
  const seats = state.seats.slice(0, ROOM_MAX_SEATS);
  const colors = useMemo(() => seats.map((_, index) => TEAM_COLORS[index % TEAM_COLORS.length]), [seats]);
  const customizations = useMemo(() => seats.map((seat) => (
    (seat.avatarCustomization as AvatarCustomization | null)
      ?? (seat.seatId === selfSeatId ? selfCustomization ?? null : null)
      ?? randomBotAvatar(seat.seatId)
    // A seat's look never changes during a match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  )), [seats.map((seat) => seat.seatId).join('|'), selfSeatId, selfCustomization]);
  const kits = useMemo(() => customizations.map(kitOf), [customizations]);

  const figures = useRef<(HTMLDivElement | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const bubbles = useRef<(HTMLDivElement | null)[]>([]);
  const root = useRef<HTMLDivElement | null>(null);
  const reacts = useRef<(HTMLDivElement | null)[]>([]);
  /** What is being said, the oldest first, and how far up each is, and whether it has made way for a newer one. */
  const lifts = useRef(new Map<string, { lift: number; gone: boolean }>());
  const [madeWay, setMadeWay] = useState<string[]>([]);
  const charges = useRef<(HTMLDivElement | null)[]>([]);
  const shownReactions = useShownReactions(reactions, REACTION_SHOWN_MS).filter((entry) => !madeWay.includes(entry.key));
  const spoken = useRef<string[]>([]);
  // (Before the next frame places them.)
  useLayoutEffect(() => { spoken.current = shownReactions.map((entry) => entry.key); });
  const display = useRef<HTMLDivElement | null>(null);
  const squadBoard = useRef<HTMLDivElement | null>(null);
  const els = useRef<(FullBodyEls | null)[]>([]);
  const paddles = useRef<({ group: SVGGElement | null; text: SVGGElement | null } | null)[]>([]);
  const bidTimes = useRef<number[]>([]);
  /** How far forward the front row stands. */
  const front = useRef(1.8);
  /** Whether the counts fit on every name plate, and the gap between two managers it was measured at. */
  const counts = useRef({ gap: -1, fit: true });
  // New budgets or counts: measured again.
  useLayoutEffect(() => { counts.current.gap = -1; });
  const stage = useRef<RoomStage>({ colors: [...TEAM_COLORS], insetRight, insetBottom, leader: -1, out: [], bidIndex: -1, bidAt: 0, soldAt: 0, onFrame: () => {} });
  const live = useRef({ leader: -1, out: [] as boolean[], winner: -1, runnerUp: -1, forfeited: [] as boolean[], tags: null as SceneHost['tags'] | null });
  const burst = useRef<HTMLDivElement | null>(null);
  const still = useReducedMotion();

  const indexOf = (seatId: string | null | undefined) => seats.findIndex((seat) => seat.seatId === seatId);
  const leader = draft ? indexOf(draft.turnSeatId) : lot && lot.resolution === null ? indexOf(lot.deal?.seatId ?? lot.highestBidderSeatId) : -1;
  const winner = lot && lot.resolution !== null && lot.resolution !== 'unsold' ? indexOf(lot.winnerSeatId) : -1;
  const lastBid = lot && lot.bids.length > 0 ? lot.bids[lot.bids.length - 1] : null;
  const bidCount = lot?.bids.length ?? 0;
  const lotId = lot?.lotId ?? null;
  const resolution = lot?.resolution ?? null;
  // The manager outbid last drops his shoulders when the hammer falls.
  const runnerUp = lot && winner >= 0 && lot.resolution === 'sold' ? indexOf(runnerUpSeatId(lot.bids, lot.winnerSeatId)) : -1;
  // The winner's celebration at the expense of the manager he outbid. Nobody outbid: nobody to do it to.
  const kit = useSceneKit(!still && hasMoment(seats.map((seat) => seat.moments), 'auctionWon'));
  const celebration = kit && winner >= 0 && runnerUp >= 0 && !seats[runnerUp].forfeited && lotId
    && saleSceneShown(lotId, seats[winner].seatId === selfSeatId || seats[runnerUp].seatId === selfSeatId) ? pickMoment(seats[winner].moments, 'auctionWon', lotId) : null;
  const confetti = useMemo(() => (lotId ? confettiBurst(hashSeed(lotId)) : []), [lotId]);

  useEffect(() => {
    const out = seats.map((seat) => Boolean(lot && lot.resolution === null && (lot.outSeatIds.includes(seat.seatId) || !lot.eligibleSeatIds.includes(seat.seatId))));
    live.current = { leader, out, winner, runnerUp, forfeited: seats.map((seat) => seat.forfeited && !seat.botTakeover), tags: kit?.host.tags ?? null };
    stage.current.leader = winner >= 0 ? winner : leader;
    stage.current.winner = winner;
    stage.current.out = out.map((value, index) => value || (seats[index].forfeited && !seats[index].botTakeover));
    stage.current.colors = colors;
    stage.current.insetRight = insetRight;
    stage.current.insetBottom = insetBottom;
    stage.current.insetTop = insetTop;
    stage.current.insetStrip = insetStrip;
    // (While the packs are blocked the room is as wide as its screen says, plates or not.)
    stage.current.upright = noPlates && !draft;
    stage.current.drafting = Boolean(draft);
    // The name plates hang under the managers' feet: the room is framed to keep them above the controls.
    stage.current.labelReserve = Math.max(0, ...labels.current.map((label) => label?.offsetHeight ?? 0)) + (noPlates ? 6 : 14);
  });

  // The murmur of the room, looping quietly under everything while the auction is on screen.
  const soundEnabled = useEffectsOn();
  useEffect(() => {
    if (!soundEnabled) return;
    const murmur = new Howl({ src: ['/sounds/auction/elevenlabs/room-crowd.mp3'], loop: true, volume: 0 });
    murmur.play();
    murmur.fade(0, 0.14, 800);
    // Silent while the tab is in the background, like the game's own music.
    const onVisibility = () => { if (document.hidden) murmur.pause(); else if (!murmur.playing()) murmur.play(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      murmur.fade(murmur.volume(), 0, 300);
      window.setTimeout(() => murmur.unload(), 350);
    };
  }, [soundEnabled]);

  // A new bid: that manager's paddle goes up.
  const lastBidSeatId = lastBid?.seatId ?? null;
  useEffect(() => {
    if (!lotId || bidCount === 0 || !lastBidSeatId) return;
    const index = seats.findIndex((seat) => seat.seatId === lastBidSeatId);
    if (index < 0) return;
    const now = performance.now();
    bidTimes.current[index] = now;
    stage.current.bidIndex = index;
    stage.current.bidAt = now;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lotId, bidCount, lastBidSeatId]);

  // A pack blocked: its manager's paddle goes up, and the hammer comes down.
  const blocks = draft?.bans.length ?? 0;
  const blocker = blocks > 0 ? draft!.bans[blocks - 1].seatId : null;
  const seenBlocks = useRef(blocks);
  useEffect(() => {
    if (blocks <= seenBlocks.current || !blocker) return;
    seenBlocks.current = blocks;
    const index = seats.findIndex((seat) => seat.seatId === blocker);
    if (index >= 0) bidTimes.current[index] = performance.now();
    stage.current.soldAt = performance.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, blocker]);

  // Sold: the hammer comes down twice.
  useEffect(() => {
    if (!lotId || (resolution !== 'sold' && resolution !== 'assigned')) { stage.current.soldAt = 0; return; }
    stage.current.soldAt = performance.now();
    const knocks = [160, 500].map((ms) => window.setTimeout(() => playSfx('auctionGavel'), ms));
    // The room reacts once the hammer has landed.
    knocks.push(window.setTimeout(() => playSfx('auctionCrowd'), 700));
    return () => knocks.forEach((id) => window.clearTimeout(id));
  }, [lotId, playSfx, resolution]);

  // It plays in front of the others, who stand and watch. A lot that was already sold when the room opened is not replayed.
  const opened = useRef<string | null>(null);
  useEffect(() => { if (lotId && resolution === null) opened.current = lotId; }, [lotId, resolution]);
  useEffect(() => {
    if (!kit || !celebration || !lotId || opened.current !== lotId) return;
    const who = (index: number) => ({ name: seats[index].displayName, look: customizations[index], color: colors[index] });
    const { host } = kit;
    host.play({
      key: lotId, art: celebration, scorer: who(winner), victim: who(runnerUp), dir: winner < runnerUp ? 1 : -1,
      at: host.clock() + CELEBRATE_AT_S, ...MOMENT_TIMING.auctionWon,
    });
    return () => host.stop();
    // Once a sale: what else changes in the room meanwhile does not start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kit, celebration, lotId]);
  const cut = useCallback((on: boolean) => {
    if (stage.current.cut === on) return;
    stage.current.cut = on;
    // The room's own names, bids and winner make way (globals of this element's children: see data-cut below).
    root.current?.toggleAttribute('data-cut', on);
  }, []);

  const onFrame = useCallback((project: Project, places: RoomSpot[], now: number, layout: RoomLayout) => {
    root.current?.removeAttribute('data-unplaced');
    // During a celebration the others have stepped aside to watch, so nobody stands right behind the two in it.
    let aside = 0;
    const spots = !stage.current.cut ? places : places.map((spot, index): RoomSpot => {
      if (index === live.current.winner || index === live.current.runnerUp) return spot;
      const side = aside % 2 ? 1 : -1;
      const out = 2.15 + 1.1 * Math.floor(aside / 2);
      aside += 1;
      return [side * out, front.current - 0.4];
    });
    const seconds = now / 1000;
    // A name plate is never wider than the gap to the next manager, so two plates cannot cover each other.
    const feetX = spots.map(([x, z, y = 0]) => project(x, y, z).x);
    front.current = Math.max(...spots.map((spot) => spot[1]));
    const saying: { el: HTMLDivElement; key: string; x: number; bottom: number; beside: boolean; before: number; boxes: SaidBox[] }[] = [];
    const gap = Math.min(plateGap(spots, feetX), 10_000);
    // A large table in a wide room stands in two staggered rows on one floor: their plates hang one under the other.
    const staggered = spots.length > 5 && spots.every(([, , y = 0]) => y === 0);
    // On the very smallest screens there is room for the budget only.
    let tight = gap < (staggered ? 68 : 56);
    // Shrunk to fit when the managers stand closer together than a plate is wide. Closer still, a long name is cut, and then the plate shrinks on.
    const plateMax = staggered ? '100vw' : `${Math.max(0, (gap - 4) / PLATE_MIN_SCALE).toFixed(0)}px`;
    if (!tight && !staggered) {
      if (Math.abs(counts.current.gap - gap) > 0.25) {
        const plates = labels.current.filter((label) => label !== null && label !== undefined);
        for (const label of plates) { label.dataset.tight = '0'; label.style.setProperty('--plate-max', plateMax); }
        counts.current = { gap, fit: plates.every((label) => label.offsetWidth * PLATE_LAST_SCALE <= gap - 4) };
      }
      tight = !counts.current.fit;
    }
    spots.forEach(([x, z, y = 0], index) => {
      const figure = figures.current[index];
      if (!figure) return;
      const feet = project(x, y, z);
      const head = project(x, y + ROOM_AVATAR_HEIGHT, z);
      const scale = (feet.y - head.y) / (BASE_H * FULL_GROUND);
      const won = live.current.winner === index;
      const hop = won ? Math.abs(Math.sin(seconds * 7)) * 0.09 * (feet.y - head.y) : 0;
      figure.style.transform = `translate3d(${(feet.x - (BASE_W * scale) / 2).toFixed(1)}px, ${(feet.y - BASE_H * FULL_GROUND * scale - hop).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      figure.style.opacity = live.current.forfeited[index] ? '0.25' : live.current.out[index] ? '0.55' : '1';
      figure.style.zIndex = String(10 + Math.round(z * 10));
      // The two in the celebration are down at the front: their places in the row are empty meanwhile.
      figure.style.visibility = stage.current.cut && (won || live.current.runnerUp === index) ? 'hidden' : '';

      const since = bidTimes.current[index] ? (now - bidTimes.current[index]) / 1000 : -1;
      const raise = paddleRaise(since, live.current.leader === index);
      const soldAt = stage.current.soldAt;
      const slump = soldAt && live.current.runnerUp === index ? beatenSlump((now - soldAt) / 1000) : 0;
      const bidding = mixArms(ARMS_DOWN, ARMS_BID, raise);
      const arms = won ? mixArms(ARMS_WON, ARMS_BID, 0.5 + 0.5 * Math.sin(seconds * 9)) : slump > 0 ? mixArms(bidding, ARMS_BEATEN, slump) : bidding;
      const parts = els.current[index];
      if (parts) {
        const pose = idlePose(seconds, index * 1.7);
        // Beaten: he sinks a little and leans away, shaking his head (a small sway).
        applyFullBodyPose(parts, {
          ...pose,
          bodyY: pose.bodyY - 6 * Math.max(0, raise - 0.6) + 7 * slump,
          lean: pose.lean + (raise > 0.3 ? -2 : 0) + slump * (4 + 1.5 * Math.sin(seconds * 6)),
          arms,
        });
      }
      // The confetti is thrown from over the winner's head, in his own size.
      if (won && burst.current) {
        const height = feet.y - head.y;
        burst.current.style.transform = `translate3d(${head.x.toFixed(1)}px, ${head.y.toFixed(1)}px, 0)`;
        // One em is the winner's height: the pieces are sized and thrown in ems.
        burst.current.style.fontSize = `${height.toFixed(1)}px`;
        burst.current.style.visibility = 'visible';
      }
      const paddle = paddles.current[index];
      if (paddle?.group) {
        const { wrist } = armJoints('R', arms.R);
        const along = arms.R.hand;
        const rad = (along * Math.PI) / 180;
        // Gripped in the fist, a little way up the handle.
        paddle.group.setAttribute('transform', `translate(${(wrist[0] + Math.sin(rad) * ARM.hand * 0.45).toFixed(1)} ${(wrist[1] + Math.cos(rad) * ARM.hand * 0.45).toFixed(1)}) rotate(${(-along).toFixed(1)})`);
        paddle.text?.setAttribute('transform', `rotate(${along.toFixed(1)})`);
      }

      const label = labels.current[index];
      if (label) label.dataset.tight = tight ? '1' : '0';
      if (label) label.style.setProperty('--plate-max', plateMax);
      const plate = label ? Math.max(staggered ? PLATE_MIN_SCALE : PLATE_LAST_SCALE, Math.min(1, (gap - 4) / Math.max(1, label.offsetWidth))) : 1;
      if (label) label.style.transform = `translate3d(${feet.x.toFixed(1)}px, ${(feet.y + 4).toFixed(1)}px, 0) translateX(-50%) scale(${plate.toFixed(3)})`;
      const bubble = bubbles.current[index];
      // Beside the bidder's head, clear of the boards on the wall.
      if (bubble) {
        bubble.style.transform = layout.squad
          ? `translate3d(${(head.x - (feet.y - head.y) * 0.22).toFixed(1)}px, ${(head.y + (feet.y - head.y) * 0.1).toFixed(1)}px, 0) translate(-100%, -50%)`
          // Shoulder to shoulder on a phone: there is only room above the paddle.
          : `translate3d(${head.x.toFixed(1)}px, ${(head.y - (feet.y - head.y) * 0.62).toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      const charge = charges.current[index];
      if (charge) charge.style.transform = `translate3d(${head.x.toFixed(1)}px, ${(head.y - (feet.y - head.y) * 0.03).toFixed(1)}px, 0) translate(-50%, -100%)`;
      // A reaction floats over the manager's head, on the side his bid is not called from.
      const react = reacts.current[index];
      if (react) {
        // (The last: one he sent before it may still be fading out.)
        const said = react.lastElementChild as HTMLElement | null;
        // (A long line at the end of the row stays on the screen.)
        const half = react.offsetWidth / 2 + 6;
        // (In the celebration he stands at the front, under the name it gives him.)
        const tag = said && stage.current.cut && (won || live.current.runnerUp === index) ? live.current.tags?.[won === (live.current.winner < live.current.runnerUp) ? 'player' : 'opponent'] : null;
        const plateBox = tag?.getBoundingClientRect();
        const roomBox = plateBox && root.current?.getBoundingClientRect();
        const over = plateBox && roomBox ? { x: plateBox.left - roomBox.left + plateBox.width / 2, y: plateBox.top - roomBox.top - 6 } : null;
        const overHead = Math.min(Math.max(over?.x ?? head.x, half), Math.max(half, (root.current?.clientWidth ?? 1e4) - half));
        // Beside his head where the board leaves no room above it; a line is too wide for that, and goes over the board.
        const line = isEmoteLine(said?.dataset.auctionReaction ?? '') || isCall(said?.dataset.auctionReaction ?? '');
        const beside = layout.squad !== null && !line && !over;
        const height = said?.offsetHeight ?? 0;
        const x = beside ? head.x + (feet.y - head.y) * 0.2 : overHead;
        const bottom = beside ? head.y - (feet.y - head.y) * 0.02 + height / 2 : over ? over.y - (line ? BUBBLE_TAIL : 0) : head.y - (feet.y - head.y) * 0.16;
        const left = beside ? x : x - react.offsetWidth / 2;
        react.style.transform = `translate3d(${x.toFixed(1)}px, ${bottom.toFixed(1)}px, 0) translate(${beside ? '0' : '-50%'}, -100%)`;
        if (said) {
          // (With the one before it, which stands on top of it while it fades out: its room is taken until it is gone.)
          const last = said.previousElementSibling as HTMLElement | null;
          const boxes: SaidBox[] = [{ left, right: left + said.offsetWidth, top: bottom - (last ? react.offsetHeight : height), bottom, tail: line ? BUBBLE_TAIL : 0 }];
          if (line) boxes.push({ left: x - 8, right: x + 8, top: bottom, bottom: bottom + BUBBLE_TAIL });
          saying.push({ el: react, key: said.dataset.reactionKey ?? '', x, bottom, beside, before: lifts.current.get(last?.dataset.reactionKey ?? '')?.lift ?? 0, boxes });
        }
      }
    });
    // Neighbours stand closer together than a line is wide: whoever speaks second is put above the first.
    for (const key of [...lifts.current.keys()]) if (!saying.some((entry) => entry.key === key)) lifts.current.delete(key);
    const order = [...lifts.current.keys()];
    const age = (key: string) => (lifts.current.has(key) ? order.indexOf(key) : order.length + spoken.current.indexOf(key));
    let said: Said[] = [];
    for (const { el, key, x, bottom, beside, before, boxes } of saying.sort((a, b) => age(a.key) - age(b.key))) {
      // (Settled once: it does not drop when the line under it goes. Unless the room moves and they meet after all: a turned phone.)
      let at = lifts.current.get(key);
      if (!at || (!at.gone && said.some((entry) => covers(boxes, at!.lift, entry)))) {
        // (A manager's next one stays as far up as his last, which is still fading out beside it.)
        const { lift, gone } = !at && before && !said.some((entry) => covers(boxes, before, entry)) ? { lift: before, gone: [] } : placeSaid(boxes, said);
        at = { lift, gone: false };
        lifts.current.set(key, at);
        said = said.filter((entry) => !gone.includes(entry.key));
        for (const old of gone) {
          lifts.current.get(old)!.gone = true;
          saying.find((entry) => entry.key === old)!.el.style.zIndex = '44';
        }
        if (gone.length) setMadeWay((keys) => [...keys, ...gone].slice(-20));
      }
      // A raised one's tail comes down behind the words under it; one on its way out is under the one it makes way for.
      el.style.zIndex = at.gone ? '44' : at.lift ? '45' : '';
      el.style.setProperty('--lift', `${at.lift.toFixed(1)}px`);
      if (!at.gone) said.push({ key, lift: at.lift, boxes });
      if (at.lift) el.style.transform = `translate3d(${x.toFixed(1)}px, ${(bottom - at.lift).toFixed(1)}px, 0) translate(${beside ? '0' : '-50%'}, -100%)`;
    }
    const hang = (el: HTMLDivElement | null, rect: WallRect | null, width: number) => {
      if (!el) return;
      el.style.display = rect ? '' : 'none';
      if (!rect) return;
      const left = project(rect.x - rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      const right = project(rect.x + rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      el.style.transform = `translate3d(${left.x.toFixed(1)}px, ${left.y.toFixed(1)}px, 0) scale(${((right.x - left.x) / width).toFixed(4)})`;
    };
    hang(display.current, layout.display, DISPLAY_W);
    hang(squadBoard.current, layout.squad, WALL_SQUAD_W);
    const shown = Boolean(layout.squad);
    if (wallShown.current !== shown) {
      wallShown.current = shown;
      tellWall.current?.(shown);
    }
  }, []);
  useEffect(() => { stage.current.onFrame = onFrame; }, [onFrame]);

  // (The last deal hangs its own two cards over the room.)
  const footballer = lot?.deal ? null : lot?.footballer ?? null;
  const verdict = lot ? saleVerdict(state, lot) : null;
  // Over a celebration, not on it.
  const stampTop = celebration ? ({ '--stamp-top': `${insetTop + 6}px` } as CSSProperties) : {};
  return (
    // (Until the room's first frame nobody has a place in it: only the lot shows, in the middle.)
    <div ref={root} data-unplaced="" className={fill ? 'absolute inset-0 isolate overflow-hidden bg-surface-page-alt' : 'relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-surface-page-alt sm:aspect-[16/7]'}>
      <AuctionRoomScene stage={stage} count={seats.length}>
        {kit && (
          <kit.SceneDriver
            host={kit.host}
            // (Before the room's own rig, which then places the others by the celebration's camera.)
            priority={-1}
            place={() => ({
              x: 0, y: 0, z: front.current + 1.1, scale: SCENE_SCALE, cut: true,
              open: { left: 0, right: stage.current.insetRight, top: (stage.current.insetTop ?? 0) + 40, bottom: stage.current.insetBottom },
            })}
            onFrame={() => cut(true)}
            onEnd={() => cut(false)}
          />
        )}
      </AuctionRoomScene>
      {kit && <kit.SceneLayer host={kit.host} className="z-[36]" />}

      {/* The lot, hanging in its frame on the back wall. */}
      <div ref={display} className="pointer-events-none absolute left-0 top-0 origin-top-left in-data-unplaced:left-1/2 in-data-unplaced:top-16 in-data-unplaced:origin-top in-data-unplaced:-translate-x-1/2 in-data-unplaced:scale-70 sm:in-data-unplaced:scale-100 [@media(max-height:500px)]:in-data-unplaced:invisible" style={{ width: DISPLAY_W, height: DISPLAY_H }}>
        {footballer && (
          <motion.div key={lot?.lotId} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex size-full items-center gap-5 px-6">
            <div className="relative shrink-0">
              <div ref={photoRef} className={`rounded-full transition-opacity duration-200 ${photoGone ? 'opacity-20' : ''}`}>
                <FootballerPhoto footballer={footballer} size={noPlates ? 160 : 198} className="border-4 border-auction-frame" />
              </div>
              <span className={`absolute -bottom-1 -right-2 origin-bottom-right scale-125 ${lot?.manager ? 'hidden' : ''}`}>
                {typeof footballer.rating === 'number'
                  ? <RatingChip rating={footballer.rating} size="xl" />
                  : <span className="inline-flex size-12 items-center justify-center rounded-xl bg-line/80 text-2xl text-white/70" style={poppins} aria-label={t('auction2.ratingHidden')}>?</span>}
              </span>
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${noPlates ? 'text-2xl' : 'text-sm'} text-auction-frame`} style={poppins}>
                <span className="flex flex-wrap">
                  {lot?.manager ? t('auction2.coach') : footballer.position ?? lot?.positionGroup}
                  {(footballer.altPositions ?? []).filter((position) => position !== footballer.position).map((position) => (
                    <span key={position} className="ms-2 whitespace-nowrap opacity-60">{position}</span>
                  ))}
                </span>
                <VersionTag version={footballer.version} size="lg" />
              </p>
              <p className="mt-1 text-balance leading-tight text-white" style={{
                ...poppins,
                fontSize: Math.max(17, Math.min(noPlates ? 34 : 30, (noPlates ? 400 : 345) / Math.max(...footballer.name.split(/\s+/).map(word => word.length), 1))),
              }}>{footballer.name}</p>
              {lot?.manager && (
                <p className={`mt-1 leading-snug text-white/70 ${noPlates ? 'text-2xl' : 'text-base'}`} style={poppins}>
                  <span className="text-brand-yellow">{styleName(lot.manager.style)}</span>
                  <span className={`block text-white/70 ${noPlates ? 'text-xl' : 'text-sm'}`}>{styleEffect(lot.manager.style)}</span>
                </p>
              )}
              {!lot?.manager && (footballer.currentClub || footballer.nationality) && (
                // Who he is, where a manager looks first: his club and his country.
                <dl className={`mt-1.5 grid ${noPlates ? 'grid-cols-1' : 'grid-cols-[auto_minmax(0,1fr)]'} gap-x-2.5 gap-y-0.5 leading-tight ${noPlates ? 'text-xl' : 'text-base'}`} style={poppins}>
                  {footballer.currentClub && (<><dt className={noPlates ? 'sr-only' : 'text-xs text-auction-frame/80'}>{t('auction2.lotClub')}</dt><dd className="truncate text-white">{footballer.currentClub}</dd></>)}
                  {footballer.nationality && (<><dt className={noPlates ? 'sr-only' : 'text-xs text-auction-frame/80'}>{t('auction2.lotCountry')}</dt><dd className="truncate text-white">{footballer.nationality}</dd></>)}
                </dl>
              )}
              {!lot?.manager && footballer.position && (
                // One line on the card itself: his role, and which of his ratings the card carries.
                <p className={`mt-1 leading-snug text-white/70 ${noPlates ? 'text-lg' : 'text-sm'}`} style={poppins}>
                  {footballer.version === 'prime' || footballer.version === 'today'
                    ? t(footballer.version === 'prime' ? 'auction2.whoPrime' : 'auction2.whoToday', { role: t(`auction2.pos${footballer.position}` as MessageKey) })
                    : t(`auction2.pos${footballer.position}` as MessageKey)}
                </p>
              )}
              {/* (On an upright phone the board is small: the price is in the controls and over the bidder's head, and the rest is written larger.) */}
              {!noPlates && lot && lot.highestBid > 0 && <p className="mt-2 text-4xl tabular-nums text-brand-yellow" style={poppins}>{formatMoney(lot.resolution ? lot.winningBid || lot.highestBid : lot.highestBid)}</p>}
            </div>
          </motion.div>
        )}
      </div>

      {wallSquad && (
        <div ref={squadBoard} className="absolute left-0 top-0 origin-top-left" style={{ width: WALL_SQUAD_W, display: 'none' }}>
          {wallSquad}
        </div>
      )}

      {seats.map((seat, index) => (
        <div
          key={seat.seatId}
          ref={(el) => { figures.current[index] = el; }}
          className="pointer-events-none absolute left-0 top-0 origin-top-left transition-opacity duration-300 will-change-transform in-data-unplaced:invisible"
          style={{ width: BASE_W }}
        >
          <AvatarFullBody
            customization={customizations[index]} kit={kits[index]}
            seed={index}
            movingArms
            onEls={(parts) => { els.current[index] = parts; }}
            upperUnderlay={<Paddle number={index + 1} color={colors[index]} keep={(group, text) => { paddles.current[index] = { group, text }; }} />}
          />
        </div>
      ))}

      {!noPlates && seats.map((seat, index) => {
        const mine = seat.seatId === selfSeatId;
        const leading = leader === index || winner === index;
        const line = lot ? lineFilled(seat, lot.positionGroup, state.required) : null;
        return (
          <div key={seat.seatId} ref={(el) => { labels.current[index] = el; }} className="group absolute left-0 top-0 z-30 origin-top in-data-cut:invisible in-data-unplaced:invisible">
            <button
              type="button"
              onClick={() => onView(seat.seatId)}
              aria-pressed={viewSeatId === seat.seatId}
              className={`flex flex-col items-center rounded-xl border-2 px-1 py-0.5 text-center shadow-lg ${compact ? '' : '@2xl:rounded-2xl @2xl:px-2 @2xl:py-1.5 @4xl:px-3'} ${leading ? 'border-brand-yellow bg-surface-page-alt/95' : viewSeatId === seat.seatId ? 'border-white/60 bg-surface-page-alt/95' : 'border-line bg-surface-page-alt/90'}`}
            >
              <span className={`flex items-center gap-1 text-xs leading-tight ${compact ? 'max-w-[min(11cqw,calc(var(--plate-max,100vw)-12px))]' : 'max-w-[min(18cqw,calc(var(--plate-max,100vw)-12px))] @2xl:max-w-[min(10rem,15cqw,calc(var(--plate-max,100vw)-28px))] @2xl:text-sm'} ${mine ? 'text-brand-yellow' : 'text-white'} `} style={heavy}>
                {leading && <Crown className={`size-3 shrink-0 text-brand-yellow ${compact ? '' : '@2xl:size-4'}`} aria-hidden="true" />}
                {seat.botTakeover && <Bot className="size-3 shrink-0 text-brand-yellow @2xl:size-4" aria-label={t('auction2.botPlays')} />}
                <span dir="auto" className="truncate">{seat.displayName}</span>
              </span>
              {seat.forfeited && !seat.botTakeover ? (
                <span className="text-xs text-white/70 @2xl:text-sm" style={poppins}>{t('auction2.left')}</span>
              ) : seat.away ? (
                // His connection is gone: his seat folds for him until he is back.
                <span className="mt-0.5 flex items-center gap-1 text-xs text-brand-yellow @2xl:text-xs" style={poppins}>
                  <WifiOff className="size-3 shrink-0" aria-hidden="true" />{t('auction2.away')}
                </span>
              ) : (
                // The two numbers a manager reads off a rival at a glance: what he can still spend, and how full his eleven is.
                <span className={`mt-0.5 flex items-center tabular-nums leading-none ${compact ? 'flex-col gap-0.5' : 'gap-1 @2xl:gap-2'}`} style={poppins}>
                  <span className={`text-xs ${lot?.resolution === 'unsold' && lot.penalties.some((penalty) => penalty.seatId === seat.seatId) ? 'text-brand-red-light' : 'text-brand-yellow'} @sm:text-xs ${compact ? '' : '@2xl:text-lg @4xl:text-xl'}`}>{formatMoney(seat.budget)}</span>
                  <span className={`whitespace-nowrap rounded-md bg-line/50 px-0.5 py-0.5 text-xs text-white/70 group-data-[tight=1]:hidden ${compact ? '' : '@2xl:rounded-lg @2xl:px-1.5 @2xl:text-sm'}`}>
                    {/* While a line is being bought: how many of that line he has, out of how many his formation needs. */}
                    {lot
                      ? `${lot.positionGroup} ${line?.have}/${line?.need}`
                      : `${squadCount(seat)}/11`}
                  </span>
                </span>
              )}
            </button>
          </div>
        );
      })}

      {/* The bid, called out over the bidder's head: always over what the others say. */}
      {seats.map((seat, index) => (
        <div key={seat.seatId} ref={(el) => { bubbles.current[index] = el; }} className="pointer-events-none absolute left-0 top-0 z-[47] in-data-cut:invisible in-data-unplaced:invisible">
          <AnimatePresence>
            {lastBid && lot?.resolution === null && lastBid.seatId === seat.seatId && (
              <motion.div
                key={`${lot.lotId}-${bidCount}`}
                initial={{ opacity: 0, y: 14, scale: 0.5 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                className="whitespace-nowrap rounded-xl px-2.5 py-1 text-sm tabular-nums text-black shadow-lg @2xl:text-lg"
                style={{ ...poppins, backgroundColor: colors[index] }}
              >
                {formatMoney(lastBid.amount)}
              </motion.div>
            )}
            {/* The silent auction: he has written his number; nobody sees what it is. */}
            {lot?.silent && lot.resolution === null && lot.silent.seatIds.includes(seat.seatId) && (
              <motion.div
                key={`${lot.lotId}-sealed`}
                initial={{ opacity: 0, y: 14, scale: 0.5 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                className="grid size-10 place-items-center rounded-xl bg-brand-yellow text-black shadow-lg @2xl:size-12"
                data-auction-sealed={seat.seatId}
              >
                <MailCheck className="size-6 @2xl:size-7" aria-hidden="true" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      {/* Nobody bid: what the pass cost him, dropped on his own head. */}
      {seats.map((seat, index) => (
        <div key={seat.seatId} ref={(el) => { charges.current[index] = el; }} className="pointer-events-none absolute left-0 top-0 z-[45] in-data-unplaced:invisible">
          <AnimatePresence>
            {lot?.resolution === 'unsold' && lot.penalties.filter((penalty) => penalty.seatId === seat.seatId && penalty.amount > 0).map((penalty) => (
              <motion.div
                key={`${lot.lotId}-penalty`}
                initial={{ opacity: 0, y: -46, scale: 0.4 }}
                animate={{ opacity: 1, y: [-46, 8, 0], scale: [0.4, 1.25, 1], rotate: [0, -5, 0] }}
                exit={{ opacity: 0, y: 24, scale: 0.7 }}
                transition={{ duration: 0.5, delay: 0.25, ease: 'easeOut' }}
                className="whitespace-nowrap rounded-xl border-2 border-white bg-brand-red px-2.5 py-0.5 text-lg tabular-nums text-play-ink @2xl:px-3 @2xl:py-1 @2xl:text-3xl"
                style={heavy}
                data-penalty={seat.seatId}
              >
                −{formatMoney(penalty.amount)}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ))}

      {/* A reaction, over its sender's head for a moment. */}
      {seats.map((seat, index) => {
        const shown = shownReactions.find((entry) => entry.seatId === seat.seatId);
        return (
          <div key={seat.seatId} ref={(el) => { reacts.current[index] = el; }} className="pointer-events-none absolute left-0 top-0 z-[46] in-data-unplaced:invisible">
            <AnimatePresence>
              {shown && (
                <motion.div
                  key={shown.key}
                  initial={{ opacity: 0, y: 18, scale: 0.4 }}
                  animate={{ opacity: 1, y: [18, -6, 0], scale: [0.4, 1.15, 1] }}
                  exit={{ opacity: 0, y: -22, scale: 0.9 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  data-auction-reaction={shown.kind}
                  data-reaction-key={shown.key}
                >
                  <ReactionChip kind={shown.kind} large mine={seat.seatId === selfSeatId} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}

      {/* Sold: confetti in the winner's colour over his head as the hammer lands. */}
      {/* Hidden until the scene has placed it over the winner: a room that is still loading must not throw it from the corner. */}
      {winner >= 0 && !still && !celebration && (
        <div key={`${lotId}-confetti`} ref={burst} className="pointer-events-none absolute left-0 top-0 z-[35]" style={{ fontSize: 72, visibility: 'hidden' }} aria-hidden="true" data-auction-confetti>
          {confetti.map((piece, index) => (
            <motion.span
              key={index}
              className="absolute left-0 top-0 block rounded-[2px]"
              style={{ width: piece.wide ? '0.07em' : '0.04em', height: piece.wide ? '0.04em' : '0.07em', backgroundColor: [colors[winner], CONFETTI_GOLD, CONFETTI_WHITE][piece.color] }}
              initial={{ x: '0em', y: '0em', opacity: 0, rotate: 0 }}
              animate={{
                x: ['0em', `${(piece.x * 0.6).toFixed(3)}em`, `${piece.x.toFixed(3)}em`],
                y: ['0em', `${(-piece.lift).toFixed(3)}em`, `${piece.y.toFixed(3)}em`],
                opacity: [0, 1, 1, 0],
                rotate: piece.turn,
              }}
              transition={{
                delay: SALE_LANDS_S + piece.delay,
                duration: piece.life,
                x: { delay: SALE_LANDS_S + piece.delay, duration: piece.life, times: [0, 0.3, 1], ease: 'easeOut' },
                y: { delay: SALE_LANDS_S + piece.delay, duration: piece.life, times: [0, 0.3, 1], ease: ['easeOut', 'easeIn'] },
                opacity: { delay: SALE_LANDS_S + piece.delay, duration: piece.life, times: [0, 0.08, 0.75, 1] },
                rotate: { delay: SALE_LANDS_S + piece.delay, duration: piece.life, ease: 'linear' },
              }}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {lot && lot.resolution !== null && !lot.deal && (
          <motion.div
            key={`${lot.lotId}-stamp`}
            initial={{ opacity: 0, scale: 2.6, rotate: -18 }}
            animate={{ opacity: 1, scale: 1, rotate: -8 }}
            exit={{ opacity: 0 }}
            transition={{ delay: lot.resolution === 'unsold' ? 0 : 0.7, type: 'spring', stiffness: 520, damping: 22 }}
            className="pointer-events-none absolute inset-x-0 top-[var(--stamp-top,44%)] z-40 flex justify-center [@media(min-height:501px)_and_(max-height:700px)]:in-data-cut:top-[56%]! [@media(min-height:501px)_and_(max-height:700px)]:@2xl:in-data-cut:top-2.5! sideways:in-data-cut:top-14!"
            // (A short phone has its room on the floor under the two of the celebration; a low laptop only over their names.)
            style={{ right: insetRight, ...stampTop }}
          >
            <span
              className={`rounded-2xl border-4 px-5 py-1 text-3xl @2xl:text-5xl [@media(max-height:700px)]:@2xl:in-data-cut:text-2xl! sideways:in-data-cut:text-xl! ${lot.resolution === 'unsold' ? 'border-white/60 text-white/70' : 'border-brand-yellow text-brand-yellow'}`}
              style={{ ...poppins, backgroundColor: 'rgba(0,0,0,0.55)' }}
            >
              {lot.resolution === 'unsold' ? t('auction2.unsold') : lot.resolution === 'sold' ? t('auction2.sold') : t('auction2.assigned')}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* What the sale was worth, stamped under "sold" once the rating is out: a steal, a fair price, or too much. */}
      <AnimatePresence>
        {verdict && lot && (
          <motion.div
            key={`${lot.lotId}-verdict`}
            initial={{ opacity: 0, scale: 2.2, rotate: 10 }}
            animate={{ opacity: 1, scale: 1, rotate: 4 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 1.05, type: 'spring', stiffness: 520, damping: 20 }}
            className="pointer-events-none absolute inset-x-0 top-[calc(var(--stamp-top,44%)_+_3.5rem)] z-40 flex justify-center @2xl:top-[calc(var(--stamp-top,44%)_+_5rem)] [@media(min-height:501px)_and_(max-height:700px)]:in-data-cut:top-[calc(56%_+_3.25rem)]! [@media(min-height:501px)_and_(max-height:700px)]:@2xl:in-data-cut:top-[4.5rem]! sideways:in-data-cut:top-[6.5rem]!"
            style={{ right: insetRight, ...stampTop }}
            data-auction-verdict={verdict}
          >
            <span
              className={`rounded-xl border-[3px] px-3 py-0.5 text-base @2xl:text-2xl [@media(max-height:700px)]:@2xl:in-data-cut:text-base! sideways:in-data-cut:text-sm! ${verdict === 'steal' ? 'border-brand-green text-brand-green' : verdict === 'overpaid' ? 'border-brand-red text-brand-red' : 'border-line text-white/70'}`}
              style={{ ...poppins, backgroundColor: 'rgba(0,0,0,0.6)' }}
            >
              {t(verdict === 'steal' ? 'auction2.verdictSteal' : verdict === 'overpaid' ? 'auction2.verdictOverpaid' : 'auction2.verdictFair')}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
