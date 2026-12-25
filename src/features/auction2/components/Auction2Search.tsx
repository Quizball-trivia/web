'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { statusKey, useSearchSlots, type SearchScreenProps, type SearchSlot } from '@/features/auction/components/screens/searchLineup';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARM, FULL_GROUND, FULL_W, armJoints, idlePose, mixArms } from '@/features/zone-match/zoneMatch.fullBody';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { useMyCosmetics } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { ballImage, portraitBall } from '@/features/zone-match/zoneMatch.ballSkin';
import { CountryFlag } from '@/components/CountryFlag';
import { useHideRank } from '@/contexts/HideRankContext';
import { onlineCopy } from '@/features/online-kit/copy';
import { KarmaBadge } from '@/features/karma/KarmaParts';
import { StakesByPlace } from '@/features/online-kit/RankStakes';
import type { RankStakesPayload } from '@/lib/realtime/socket.types';
import { formatMoney } from '@/features/auction/data';
import { TIERS } from '@/features/flair/catalog';
import { EMBLEM } from '@/features/showdown/emblems';
import { getClub } from '@/lib/clubs';
import { BASE_H, BASE_W, Paddle } from './AuctionRoom';
import { ROOM_AVATAR_HEIGHT, ROOM_SPOTS, ROOM_WALL_Z, type Project, type WallRect } from './AuctionRoomScene';
import { GATHER_MS, TALL_ASPECT, type SearchStage } from './AuctionSearchScene';
import { TEAM_COLORS } from './MatchPitch';
import type { WallStyle } from './roomWalls';
import { BALL_GROUND, BALL_R, BALL_REST, DEFAULT_FX, ENTRANCE_SECONDS, PASS_AFTER, PASS_HOLD, PASS_SPOT, WALK_FROM, WALK_SECONDS, entranceAt, entranceFinish, fidgetAt, hash, juggleAt, juggler, mirrorArms, passFlight, passKickAt, passTrapAt, restArms, type SearchFx, type SeatMove } from './searchFx';

const AuctionSearchScene = dynamic(() => import('./AuctionSearchScene'), { ssr: false, loading: () => null });

/** The board on the wall is laid out at this size and scaled to its frame. */
const BOARD_W = 600;
/** Its height until the room says what the frame on the wall measures. */
const BOARD_H = 194;
const MAX_SEATS = ROOM_SPOTS.length;
const TIP_KEYS = ['auction2.searchTip1', 'auction2.searchTip2', 'auction2.searchTip3', 'auction2.searchTip4'] as const satisfies readonly MessageKey[];
const TIP_SECONDS = 5;

// The search screen and the full-table lineup are two mounts of this screen;
// the second picks the moment up from the first instead of knocking again.
let lastFullAt = Number.NEGATIVE_INFINITY;
const FULL_MOMENT_MS = 6000;
// When each manager took his seat, by who he is: kept across those two mounts, so nobody walks in a second time.
const arrivedAtTable = new Map<string, number>();
const HANDOVER_MS = 5000;
let mounts = 0;
let forget: ReturnType<typeof setTimeout> | undefined;

/** Figures are laid out larger than they show and scaled down, never up: scaling up blurs them. */
const FIGURE_W = BASE_W * 1.6;
const FIGURE_H = BASE_H * 1.6;
/** Art units to the figure's pixels. */
const ART = FIGURE_W / FULL_W;
/** After this long a manager's entrance is over and he can fidget or juggle. */
const SETTLE_MS = ENTRANCE_SECONDS * 1000;

/** Managers who join together walk in this far apart. */
const ARRIVE_GAP_MS = 300;
/** A manager's card comes up this long after he reaches his spot, as his paddle goes up. */
const CARD_AFTER_MS = 500;
/** The showdown, from the moment the last manager reaches his spot: everyone closes up, the camera moves in, and it holds. */
// The server gives the whole reveal six seconds (it was 12.5). With one manager seated and three walking in, the last
// is at his spot 2.1 s in, the camera starts in at 2.7 s and is close by 4.2 s; the cards are held until the formation
// pick takes over at 6 s.
const SHOWDOWN_GATHER_MS = 300;
const SHOWDOWN_ZOOM_MS = 600;
const SHOWDOWN_HOLD_MS = 2900;
/** A card's size in its own units; one unit is `--u` pixels, set every frame, so its text is always drawn at its real size. */
const CARD_W = 200;
const CARD_H = 152;
const u = (units: number) => `calc(var(--u) * ${units})`;

/** When the managers close up, when the camera moves in, and when the auction takes over, from the moment the table is full. */
export function showdownSchedule(fullAt: number) {
  const zoomAt = fullAt + SHOWDOWN_ZOOM_MS;
  return { gatherAt: fullAt + SHOWDOWN_GATHER_MS, zoomAt, doneAt: zoomAt + SHOWDOWN_HOLD_MS };
}

/** Everyone starts a ranked or practice table with this; the match state carries the real number once there is one. */
const STARTING_BUDGET = 300_000_000;

function SeatCard({ number, info, color, ranked }: { number: number; info: SearchSlot; color: string; ranked: boolean }) {
  const { t, locale } = useLocale();
  const club = info.favoriteClub ? getClub(info.favoriteClub) : null;
  const tier = ranked ? TIERS.find((value) => value === info.tier) : undefined;
  const copy = onlineCopy(locale).result;
  const { placement } = info;
  return (
    <div className="relative bg-gradient-to-br from-[#122444] to-[#070e21] text-center uppercase leading-tight shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
      style={{ ...poppins, width: u(CARD_W), padding: `${u(12)} ${u(8)} ${u(8)}`, borderRadius: u(16), borderTop: `${u(5)} solid ${color}` }}>
      {info.isSelf && <small className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-[60%] rounded-full text-[#031426]" style={{ background: color, fontSize: u(12), padding: `${u(2)} ${u(12)}` }}>{t('common.you')}</small>}
      <span className="absolute grid place-items-center rounded-full bg-white text-[#111]" style={{ left: u(7), top: u(7), width: u(25), height: u(25), fontSize: u(13), border: `${u(3)} solid ${color}` }}>{number}</span>
      <strong className="block truncate" style={{ fontSize: u(20), padding: `0 ${u(26)}` }}>{info.displayName}</strong>
      {ranked && info.karma && <span className="absolute" style={{ right: u(8), top: u(9), fontSize: u(20) }}><KarmaBadge band={info.karma} size="1em" /></span>}
      {(info.country || club) && (
        <div className="flex items-center justify-center font-semibold normal-case" style={{ fontSize: u(13), marginTop: u(6), gap: u(6) }}>
          {info.country && <CountryFlag code={info.country} style={{ width: '1.65em', height: '1.15em' }} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {club && <><img src={club.logo} alt="" className="shrink-0 rounded-full bg-white object-contain" style={{ width: u(20), height: u(20), padding: 1 }} /><span className="truncate">{club.label}</span></>}
        </div>
      )}
      {ranked && (tier || info.rp != null || placement) && (
        <div className="flex items-center justify-center" style={{ fontSize: u(13), marginTop: u(5), gap: u(6) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {tier && <img src={`/dev-emblems/patch/${EMBLEM[tier]}.webp`} alt="" className="shrink-0 object-contain" style={{ width: u(42), height: u(42) }} />}
          <div className="min-w-0 text-left">
            {tier && <div className="truncate leading-normal">{t(`tiers.${tier}`)}</div>}
            {info.rp != null
              ? <b className="block text-[#ffdf23]" style={{ fontSize: u(16) }}>{info.rp.toLocaleString(locale)} {copy.rp}</b>
              : placement && <b className="block text-center normal-case text-[#ffdf23]" style={{ fontSize: u(12) }}>{placement.played >= placement.needed ? copy.placementWaiting : copy.placement(placement.played + 1, placement.needed)}</b>}
          </div>
        </div>
      )}
      <div className="flex items-center justify-center border-t border-white/15 text-[#d3dcee]" style={{ fontSize: u(11), marginTop: u(7), paddingTop: u(6), gap: u(6) }}>
        {t('auctionGame.budgetLabel')} <b className="text-[#91f8bb]" style={{ fontSize: u(15) }}>{formatMoney(info.budget ?? STARTING_BUDGET)}</b>
      </div>
    </div>
  );
}

const NO_FX: SearchFx = {};

const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function useElapsedSeconds(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const startedAt = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => window.clearInterval(id);
  }, []);
  return seconds;
}

/** An empty seat: a card face down, being scanned, until its manager walks in. */
function MysterySeat() {
  return (
    <div className="absolute inset-x-0 bottom-0 flex origin-bottom scale-[1.6] justify-center">
      <div className="relative grid h-[230px] w-[146px] place-items-center overflow-hidden rounded-[22px] border-[3px] border-brand-blue bg-gradient-to-b from-brand-blue/35 to-black/80">
        <span className="text-[86px] leading-none text-brand-yellow/85" style={poppins}>?</span>
        <motion.div
          className="absolute inset-x-0 h-12"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(255,229,0,0.35), transparent)' }}
          animate={{ top: ['-20%', '100%'] }}
          transition={{ duration: 1.7, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </div>
  );
}

/** The manager's own match-day ball for the keepy-uppies (the free one when unknown), and its shadow; placed every frame. */
function Ball({ src, keep }: { src: string; keep: (ball: HTMLDivElement | null, shadow: HTMLDivElement | null) => void }) {
  const shadow = useRef<HTMLDivElement | null>(null);
  const size = BALL_R * 2 * ART;
  return (
    <>
      <div ref={shadow} className="absolute left-0 top-0 rounded-[50%] bg-black/45 opacity-0" style={{ width: size * 1.1, height: size * 0.28 }} />
      <div ref={(el) => keep(el, shadow.current)} className="absolute left-0 top-0 opacity-0" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" draggable={false} className="size-full select-none object-contain" />
      </div>
    </>
  );
}

/** To the nearest whole pixel of the display. */
const snap = (px: number) => { const ratio = window.devicePixelRatio || 1; return Math.round(px * ratio) / ratio; };

type Placed = { x: number; y: number; scale: number; flipped: boolean; z: number };

/** A point of a figure's art (full-body units), on the screen, for the figure as placed this frame. */
function onScreen(at: Placed, [ax, ay]: [number, number]): [number, number] {
  const x = at.flipped ? FULL_W - ax : ax;
  return [at.x + x * ART * at.scale, at.y + ay * ART * at.scale];
}

/** The passed ball: at the passer's feet, then along the floor (or chipped, every third pass) to the next one. */
function placePassBall(
  el: { ball: HTMLDivElement | null; shadow: HTMLDivElement | null },
  game: { from: number; to: number; kickAt: number; count: number } | null,
  placed: Placed[],
  now: number,
  flightMs: (game: { from: number; to: number }) => number,
) {
  const { ball, shadow } = el;
  if (!ball || !shadow) return;
  const a = game && placed[game.from];
  const b = game && placed[game.to];
  if (!game || !a || !b) {
    ball.style.opacity = '0';
    shadow.style.opacity = '0';
    return;
  }
  const s = Math.min(1, Math.max(0, (now - game.kickAt) / flightMs(game)));
  const start = onScreen(a, PASS_SPOT);
  const end = onScreen(b, PASS_SPOT);
  const scale = a.scale + (b.scale - a.scale) * s;
  const r = BALL_R * ART * scale;
  const chip = game.count % 3 === 2;
  const distance = Math.abs(end[0] - start[0]);
  // Along the floor it skips once, low; a chip goes up and drops onto his boot.
  const lift = chip ? distance * 0.32 * 4 * s * (1 - s) : r * 0.5 * Math.abs(Math.sin(Math.PI * 2 * s)) * (1 - s);
  const x = start[0] + (end[0] - start[0]) * s;
  const y = start[1] + (end[1] - start[1]) * s - lift;
  const rolled = ((now - game.kickAt) / 1000) * (end[0] > start[0] ? 1 : -1);
  ball.style.transform = `translate3d(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px, 0) scale(${scale.toFixed(4)}) rotate(${(s > 0 && s < 1 ? rolled * 720 : 0).toFixed(0)}deg)`;
  ball.style.zIndex = String(Math.max(a.z, b.z) + 1);
  // The first ball fades in at the passer's feet.
  ball.style.opacity = (game.count === 0 ? Math.min(1, Math.max(0, (now - (game.kickAt - 1200)) / 400)) : 1).toFixed(2);
  const groundY = start[1] + (end[1] - start[1]) * s + r;
  shadow.style.transform = `translate3d(${(x - r * 1.1).toFixed(1)}px, ${(groundY - r * 0.14).toFixed(1)}px, 0) scale(${(scale * (1 - Math.min(0.5, lift / (r * 6)))).toFixed(4)})`;
  shadow.style.zIndex = String(Math.max(a.z, b.z));
  shadow.style.opacity = ball.style.opacity;
}

/**
 * Looking for a table, in the auction house: the room at night, a lamp over
 * each seat. Managers walk in under their lamps as they join; the board on the
 * wall counts the search. Full table: the lights come up, every paddle goes up
 * and the hammer knocks twice.
 */
export function Auction2Search({
  joined,
  total = MAX_SEATS,
  players,
  botPlayers,
  selfUserId,
  selfDisplayName,
  selfAvatarCustomization,
  onCancel,
  fx: chosenFx = DEFAULT_FX,
  wall,
  showdown,
  onLeave,
}: SearchScreenProps & {
  fx?: SearchFx;
  wall?: WallStyle;
  /** The table is found and being shown: a way out of the match before its first lot (asked twice: it is a forfeit). */
  onLeave?: () => void;
  /** Each manager's card comes up over his head as he arrives; with the table full the camera moves in, holds, then `onDone`. */
  showdown?: { ranked: boolean; stakes?: RankStakesPayload | null; onDone?: () => void };
}) {
  const { t, locale } = useLocale();
  const reduced = useReducedMotion();
  const fx = reduced ? NO_FX : chosenFx;
  const hideRank = useHideRank();
  const showRank = Boolean(showdown?.ranked) && !hideRank;
  const { playSfx } = useGameSounds();
  const { soundEnabled } = useUserPreferences();
  // The room needs WebGL; where the browser has none the screen falls back to a plain lineup.
  const room = useWebGL() !== false;
  const seats = Math.max(1, Math.min(MAX_SEATS, total));
  const { slots: seated, visibleJoined } = useSearchSlots({ total: seats, players, botPlayers, selfUserId, selfDisplayName, selfAvatarCustomization });
  // The server can call the table full before every seat's name has arrived.
  const full = joined >= total && visibleJoined >= seats;
  const elapsed = useElapsedSeconds();
  // Laid out for the space it is given, so a phone-sized frame gets the phone layout.
  const root = useRef<HTMLDivElement | null>(null);
  const [phone, setPhone] = useState(false);
  const frame = useRef({ width: 0, height: 0 });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      frame.current = { width: entry.contentRect.width, height: entry.contentRect.height };
      setPhone(entry.contentRect.width <= 640);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const myBall = useMyCosmetics().ball;
  const colors = useMemo(() => Array.from({ length: MAX_SEATS }, (_, index) => TEAM_COLORS[index % TEAM_COLORS.length]), []);

  const looks = useMemo(() => seated.map((slot) => (slot.avatarCustomization as AvatarCustomization | null | undefined) ?? randomBotAvatar(slot.userId)),
    // A seat's look never changes once it is taken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seated.map((slot) => slot.userId).join('|'), selfAvatarCustomization]);

  const figures = useRef<(HTMLDivElement | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const board = useRef<HTMLDivElement | null>(null);
  const els = useRef<(FullBodyEls | null)[]>([]);
  const paddles = useRef<({ group: SVGGElement | null; text: SVGGElement | null } | null)[]>([]);
  const flips = useRef<(HTMLDivElement | null)[]>([]);
  const balls = useRef<({ ball: HTMLDivElement | null; shadow: HTMLDivElement | null } | null)[]>([]);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const stage = useRef<SearchStage>({ total: seats, colors, filled: [], fullAt: 0, fx, arrivals: [], onFrame: () => {} });
  // Passing: who has the ball, who it goes to, when it is kicked (ms), and who passed it last.
  const pass = useRef<{ from: number; to: number; kickAt: number; before: number; count: number } | null>(null);
  const passBall = useRef<{ ball: HTMLDivElement | null; shadow: HTMLDivElement | null; img: HTMLImageElement | null }>({ ball: null, shadow: null, img: null });
  // Each seat's ball picture: his own match-day ball, the free one when unknown.
  const ballSrcs = seated.map((slot) => ballImage(portraitBall(slot?.isSelf ? myBall : slot?.ballId)));
  const ballSrcsRef = useRef(ballSrcs);
  useEffect(() => { ballSrcsRef.current = ballSrcs; });
  useEffect(() => {
    mounts += 1;
    clearTimeout(forget);
    return () => {
      mounts -= 1;
      clearTimeout(forget);
      // No lineup took over: the next search starts with everyone walking in.
      forget = setTimeout(() => { if (mounts === 0) arrivedAtTable.clear(); }, HANDOVER_MS);
    };
  }, []);

  const arrivalKey = seated.map((slot) => slot?.userId ?? '').join('|');
  const arrivals = useMemo(() => {
    const now = performance.now();
    // The server draws this page for many visitors: one must not find the previous one's arrival.
    const joinedAt = typeof window === 'undefined' ? new Map<string, number>() : arrivedAtTable;
    // Whoever left walks in again if he comes back.
    const here = new Set(seated.map((slot) => slot?.userId));
    for (const id of [...joinedAt.keys()]) if (!here.has(id)) joinedAt.delete(id);
    return Array.from({ length: seats }, (_, index) => {
      const slot = seated[index];
      if (!slot) return 0;
      // Several at once (the match found): one after another, so each entrance is seen.
      if (!joinedAt.has(slot.userId)) joinedAt.set(slot.userId, fx.walkIn ? Math.max(now, ...[...joinedAt.values()].map((at) => at + ARRIVE_GAP_MS)) : now);
      return (joinedAt.get(slot.userId) ?? now) + WALK_SECONDS * 1000;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivalKey, seats, fx.walkIn]);
  // Walk-ins: the count on the board turns over as each manager reaches his spot.
  const [clock, setClock] = useState(() => performance.now());
  useEffect(() => {
    if (!fx.walkIn) return;
    const update = () => setClock(performance.now());
    const now = performance.now();
    const moments = arrivals.flatMap((at) => (at ? [at - WALK_SECONDS * 1000, at] : [])).filter((at) => at > now);
    const ids = [0, ...moments.map((at) => at - now + 20)].map((delay) => window.setTimeout(update, delay));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [arrivals, fx.walkIn]);
  const arrived = fx.walkIn ? arrivals.filter((at) => at && at <= clock).length : Math.min(visibleJoined, seats);
  // His seat stays empty until he walks in, so a table filled at once looks the same as one that filled person by person.
  const slots = seated.map((slot, index) => (fx.walkIn && arrivals[index] - WALK_SECONDS * 1000 > clock ? undefined : slot));
  /** Found, and everyone is in the room: the board calls the auction. */
  const called = full && arrived >= seats;

  const showdownOn = Boolean(showdown) && room;
  // Leaving a found table is a forfeit: the button asks once more before it does it.
  const [leaveArmed, setLeaveArmed] = useState(false);
  useEffect(() => {
    if (!leaveArmed) return;
    const id = window.setTimeout(() => setLeaveArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [leaveArmed]);
  useEffect(() => {
    stage.current.total = seats;
    stage.current.colors = colors;
    stage.current.filled = Array.from({ length: seats }, (_, index) => Boolean(slots[index]));
    stage.current.fx = fx;
    stage.current.arrivals = arrivals;
    stage.current.cardsAt = showdownOn ? arrivals.map((at) => (at ? at + CARD_AFTER_MS : 0)) : undefined;
  });

  // The moment the table fills is recorded once, on that transition only. With walk-ins it waits for the last one to arrive.
  useEffect(() => {
    if (!full) { stage.current.fullAt = 0; return; }
    const now = performance.now();
    const at = fx.walkIn ? Math.max(now, ...arrivals) : now;
    if (now - lastFullAt >= FULL_MOMENT_MS) lastFullAt = at;
    stage.current.fullAt = lastFullAt;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);
  const onShowdownDone = useRef(showdown?.onDone);
  useEffect(() => { onShowdownDone.current = showdown?.onDone; });
  useEffect(() => {
    if (!full || !showdownOn) { stage.current.zoomAt = undefined; stage.current.gatherAt = undefined; return; }
    const { gatherAt, zoomAt, doneAt } = showdownSchedule(stage.current.fullAt);
    // Reduced motion: the cards alone, for as long.
    stage.current.gatherAt = reduced ? undefined : gatherAt;
    stage.current.zoomAt = reduced ? undefined : zoomAt;
    const id = window.setTimeout(() => onShowdownDone.current?.(), Math.max(0, doneAt - performance.now()));
    return () => window.clearTimeout(id);
  }, [full, showdownOn, reduced]);
  // Without the room there is nothing to show the cards in: the auction takes over once the table is full.
  useEffect(() => {
    if (!full || !showdown || room) return;
    const id = window.setTimeout(() => onShowdownDone.current?.(), 1500);
    return () => window.clearTimeout(id);
  }, [full, showdown, room]);
  useEffect(() => {
    if (!full || !soundEnabled) return;
    const now = performance.now();
    // Timed from the shared moment, so a knock still owed when the lineup takes over is not lost, and none is repeated.
    const knocks = [160, 500]
      .map((ms) => lastFullAt + ms - now)
      .filter((delay) => delay >= 0)
      .map((delay) => window.setTimeout(() => playSfx('auctionGavel'), delay));
    return () => knocks.forEach((id) => window.clearTimeout(id));
  }, [full, playSfx, soundEnabled]);

  const onFrame = useCallback((project: Project, spots: [number, number][], now: number, rect: WallRect) => {
    const seconds = now / 1000;
    const { fullAt, fx: effects, arrivals: arrive, filled, cardsAt, gatherAt } = stage.current;
    // Closing up for the showdown: a quick shuffle in, a little bounce on each step.
    const gathering = gatherAt && now >= gatherAt && now < gatherAt + GATHER_MS ? (now - gatherAt) / GATHER_MS : -1;
    const shuffle = gathering >= 0 ? Math.abs(Math.sin(gathering * Math.PI * 3)) * 12 : 0;
    // Fidgets, keepy-uppies and passing only while the search runs, and only for managers already settled on their spot.
    // A phone stands them shoulder to shoulder: the paddle rests close in, and each half of the line looks at the other.
    const { width: frameW, height: frameH } = frame.current;
    const compact = spots.length > 1 && frameH > 0 && frameW / frameH < TALL_ASPECT;
    const rest = restArms(compact);
    const settledAt = arrive.map((at) => at - WALK_SECONDS * 1000 + (effects.walkIn ? SETTLE_MS : 0));
    const settled = filled.map((on, index) => on && now >= settledAt[index]);

    // Two or more left waiting a while: they pass a ball about between them until the table is full.
    const passers = effects.pass && !fullAt ? settled.flatMap((on, index) => (on && now - settledAt[index] >= PASS_AFTER * 1000 ? [index] : [])) : [];
    let game = pass.current;
    if (game && (passers.length < 2 || !passers.includes(game.from) || !passers.includes(game.to))) game = null;
    const flightMs = (g: { from: number; to: number }) => passFlight(Math.abs(g.to - g.from)) * 1000;
    const nextTo = (from: number, count: number) => { const others = passers.filter((seat) => seat !== from); return others[hash(count * 7 + from) % others.length]; };
    if (!game && passers.length >= 2) {
      const from = passers[0];
      game = { from, to: nextTo(from, 0), kickAt: now + 1200, before: -1, count: 0 };
      if (passBall.current.img) passBall.current.img.src = ballSrcsRef.current[from] ?? '';
    }
    // The ball reached him: he keeps it a moment, then passes it on.
    while (game && now >= game.kickAt + flightMs(game)) {
      const arrivedAt = game.kickAt + flightMs(game);
      const count = game.count + 1;
      game = { from: game.to, to: nextTo(game.to, count), kickAt: arrivedAt + PASS_HOLD * 1000, before: game.from, count };
    }
    pass.current = game;
    const passing = (seat: number) => Boolean(game && (seat === game.from || seat === game.to || passers.includes(seat)));
    // Each passer faces the ball: the receiver turns to the kicker; with the ball, a moment later, to where it goes next.
    const facing = (seat: number): 1 | -1 | 0 => {
      if (!game) return 0;
      const toward = (other: number) => (spots[other] && spots[seat] ? (spots[other][0] < spots[seat][0] ? -1 : 1) : 0);
      if (seat === game.to) return toward(game.from);
      if (seat === game.from) return game.before >= 0 && now < game.kickAt - (PASS_HOLD - 0.45) * 1000 ? toward(game.before) : toward(game.to);
      return 0;
    };

    const juggle = effects.juggle && !fullAt ? juggler(seconds, settled.map((on, index) => on && !passing(index))) : null;
    const placed: { x: number; y: number; scale: number; flipped: boolean; z: number }[] = [];
    spots.forEach(([spotX, z], index) => {
      let move: SeatMove | null = null;
      const entrance = effects.walkIn && filled[index] ? entranceAt((now - (arrive[index] - WALK_SECONDS * 1000)) / 1000, index, seconds, rest) : null;
      const left = entrance?.left ?? 0;
      if (entrance) move = entrance;
      if (!move && game && index === game.from) move = passKickAt((now - game.kickAt) / 1000, rest) ?? passTrapAt((now - (game.kickAt - PASS_HOLD * 1000)) / 1000, rest);
      if (!move && game && index === game.to) move = passTrapAt((now - game.kickAt - flightMs(game)) / 1000, rest);
      const juggling = !move && juggle?.seat === index ? juggleAt(juggle.t, compact) : null;
      if (juggling) move = juggling;
      if (!move && effects.fidget && !fullAt && settled[index] && !passing(index)) move = fidgetAt(seconds, index, rest);
      // From the outside edge of the room, towards the middle.
      const from = spotX < 0 || (spotX === 0 && index % 2 === 0) ? -1 : 1;
      const x = spotX + from * WALK_FROM * left;
      const faced = facing(index);
      // He looks where he walks, then where the ball goes; standing, nobody is mirrored, so shirt numbers read right.
      const flipped = entrance?.walking ? from > 0 : faced < 0;
      // Turned round, he keeps the paddle on the same side of the screen, in the other hand.
      const otherHand = flipped && !entrance;
      // The showdown: everyone back into the pose he came in with, one after another.
      const poseAt = gatherAt ?? (cardsAt ? 0 : fullAt);
      const posing = poseAt ? Math.min(1, Math.max(0, (now - poseAt - index * 130) / 350)) : 0;
      const raise = posing * posing * (3 - 2 * posing);
      const flip = flips.current[index];
      if (flip) flip.style.transform = flipped ? 'scaleX(-1)' : '';
      const ball = balls.current[index];
      if (ball?.ball && ball.shadow) {
        const play = juggling?.ball ?? (entrance || raise > 0
          ? { x: entrance?.ball.x ?? BALL_REST[0], y: entrance?.ball.y ?? BALL_REST[1], opacity: Math.max(raise, entrance?.ball.opacity ?? 0) }
          : null);
        if (play) {
          const { x: bx, y: by, opacity } = play;
          const r = BALL_R * ART;
          ball.ball.style.transform = `translate3d(${(bx * ART - r).toFixed(1)}px, ${(by * ART - r).toFixed(1)}px, 0) rotate(${(juggling ? seconds * 540 : entrance?.ball.spin ?? 0).toFixed(0)}deg)`;
          ball.ball.style.opacity = opacity.toFixed(2);
          const lift = Math.max(0, BALL_GROUND - by - BALL_R) / 400;
          ball.shadow.style.transform = `translate3d(${(bx * ART - r * 1.1).toFixed(1)}px, ${(BALL_GROUND * ART - r * 0.14).toFixed(1)}px, 0) scale(${(1 - Math.min(0.6, lift)).toFixed(2)})`;
          ball.shadow.style.opacity = (opacity * (1 - Math.min(0.7, lift))).toFixed(2);
        } else if (ball.ball.style.opacity !== '0') {
          ball.ball.style.opacity = '0';
          ball.shadow.style.opacity = '0';
        }
      }
      const feet = project(x, 0, z);
      const head = project(x, ROOM_AVATAR_HEIGHT, z);
      const scale = (feet.y - head.y) / (FIGURE_H * FULL_GROUND);
      const figure = figures.current[index];
      placed[index] = { x: feet.x - (FIGURE_W * scale) / 2, y: feet.y - FIGURE_H * FULL_GROUND * scale, scale, flipped, z: 10 + Math.round(z * 10) };
      if (figure) {
        figure.style.transform = `translate(${placed[index].x.toFixed(1)}px, ${placed[index].y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
        figure.style.zIndex = String(10 + Math.round(z * 10));
      }
      const cardAt = cardsAt?.[index];
      const sinceCard = cardAt ? (now - cardAt) / 1000 : -1;
      const hop = Math.sin(Math.PI * posing) * 22;
      const posed = mixArms(move?.arms ?? rest, entranceFinish(index), entrance ? 0 : raise);
      const arms = otherHand ? mirrorArms(posed) : posed;
      const parts = els.current[index];
      if (parts) {
        const pose = move?.pose ?? idlePose(seconds, index * 1.7);
        applyFullBodyPose(parts, { ...pose, bodyY: pose.bodyY - hop - shuffle, arms });
      }
      const card = cards.current[index];
      if (card) {
        const reveal = sinceCard < 0 ? 0 : Math.min(1, sinceCard / 0.35);
        // Every card the same size (the back row's), whoever stands nearer the camera, and none off the edge of the screen.
        const gap = spots.length > 1 ? Math.min(...spots.slice(1).map((spot, at) => Math.abs(spot[0] - spots[at][0]))) : 2.4;
        const half = Math.min(1.05, gap * 0.46);
        const backZ = Math.min(...spots.map((spot) => spot[1]));
        const width = project(half, ROOM_AVATAR_HEIGHT + 0.5, backZ).x - project(-half, ROOM_AVATAR_HEIGHT + 0.5, backZ).x;
        const top = project(x, ROOM_AVATAR_HEIGHT + 0.5, z);
        let cardScale = width / CARD_W;
        let cardX = frameW ? Math.min(frameW - width / 2 - 8, Math.max(width / 2 + 8, top.x)) : top.x;
        let cardY = top.y;
        // Four across a phone would be too small to read: two rows of two over the heads, told apart by the paddle's number.
        if (compact) {
          const rows = Math.ceil(spots.length / 2);
          cardScale = Math.min((frameW * 0.46) / CARD_W, (top.y - 40) / (rows * (CARD_H + 14)));
          cardX = frameW * (index % 2 === 0 ? 0.26 : 0.74);
          cardY = top.y - (rows - 1 - Math.floor(index / 2)) * (CARD_H + 14) * cardScale;
        }
        // Pops up out of his lamp's light: a little past full size, then settles.
        const pop = reveal >= 1 || !effects.walkIn ? 1 : 0.6 + 0.4 * (1 + 2.2 * (reveal - 1) ** 3 + 1.2 * (reveal - 1) ** 2);
        // Laid out at its real size, on whole screen pixels: scaled text goes soft.
        const unit = Math.round(cardScale * 50) / 50;
        const unitText = `${unit}px`;
        if (card.style.getPropertyValue('--u') !== unitText) card.style.setProperty('--u', unitText);
        card.style.transform = `translate(${snap(cardX - (CARD_W * unit) / 2)}px, ${snap(cardY - frameH)}px)${pop < 1 ? ` scale(${pop.toFixed(3)})` : ''}`;
        card.style.opacity = reveal.toFixed(2);
      }
      const paddle = paddles.current[index];
      if (paddle?.group) {
        const hand = otherHand ? 'L' : 'R';
        const { wrist } = armJoints(hand, arms[hand]);
        const along = arms[hand].hand;
        const rad = (along * Math.PI) / 180;
        const spin = (move?.spin ?? 0) * (1 - raise) * (otherHand ? -1 : 1);
        const trick = entrance?.paddle;
        paddle.group.setAttribute('opacity', trick ? trick.opacity.toFixed(2) : '1');
        paddle.group.setAttribute('transform', `translate(${(wrist[0] + Math.sin(rad) * ARM.hand * 0.45).toFixed(1)} ${(wrist[1] + Math.cos(rad) * ARM.hand * 0.45 - (trick?.lift ?? 0)).toFixed(1)}) rotate(${(-along + spin).toFixed(1)})${trick ? ` rotate(${trick.spin.toFixed(1)} 0 ${trick.pivot}) scale(${trick.width.toFixed(3)} 1)` : ''}`);
        // The number stays upright, and reads the right way round while its manager walks in from the right.
        paddle.text?.setAttribute('transform', `rotate(${along.toFixed(1)})${flipped ? ' scale(-1 1)' : ''}`);
      }
      const label = labels.current[index];
      if (label) {
        label.style.transform = `translate(${snap(feet.x)}px, ${snap(feet.y + 4)}px) translateX(-50%)`;
        // His card says his name now.
        label.style.opacity = sinceCard >= 0 ? String(Math.max(0, 1 - sinceCard / 0.3)) : '1';
      }
    });
    placePassBall(passBall.current, game, placed, now, flightMs);
    if (board.current) {
      const left = project(rect.x - rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      const right = project(rect.x + rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      const unit = `${(Math.round(((right.x - left.x) / BOARD_W) * 50) / 50)}px`;
      if (board.current.style.getPropertyValue('--u') !== unit) board.current.style.setProperty('--u', unit);
      board.current.style.height = u((BOARD_W * rect.height) / rect.width);
      board.current.style.transform = `translate(${snap(left.x)}px, ${snap(left.y)}px)`;
      board.current.style.opacity = '1';
    }
  }, []);
  useEffect(() => { stage.current.onFrame = onFrame; }, [onFrame]);

  const tip = TIP_KEYS[Math.floor(elapsed / TIP_SECONDS) % TIP_KEYS.length];
  // Told by who has walked in, like the count: a table filled at once must not read as nearly full before anyone shows.
  const status = t(statusKey(Math.min(slots.filter(Boolean).length, seats - 1), seats));

  return (
    <div ref={root} className="@container relative isolate h-[var(--auction-h,100dvh)] overflow-hidden bg-[#040818] text-white">
      {room && <AuctionSearchScene stage={stage} wall={wall} />}

      {/* The board in its gold frame: the search clock, then the call to start. */}
      <div
        ref={board}
        className={room
          ? 'pointer-events-none absolute left-0 top-0 flex flex-col items-center justify-center opacity-0'
          : 'absolute left-1/2 top-[22%] flex max-w-[92cqw] -translate-x-1/2 flex-col items-center justify-center rounded-2xl border-4 border-brand-blue bg-black ring-2 ring-inset ring-brand-yellow [zoom:0.55] sm:[zoom:0.8]'}
        style={{ '--u': '1px', width: u(BOARD_W), height: u(BOARD_H) } as CSSProperties}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={called ? 'full' : 'searching'}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-full whitespace-nowrap px-6 text-center uppercase tabular-nums text-brand-yellow"
            style={{ ...poppins, fontSize: u(called ? 44 : 50), lineHeight: 1.1 }}
          >
            {called ? t('auctionGame.auctionStarting') : t('auction2.searchBoard', { clock: clockText(elapsed) })}
          </motion.p>
        </AnimatePresence>
        <p className="mt-[0.3em] flex tabular-nums tracking-[0.3em] text-white/85 [perspective:200px]" style={{ ...poppins, fontSize: u(26) }}>
          {fx.walkIn ? (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={arrived}
                className="inline-block rounded-md bg-brand-blue/40 px-1"
                initial={{ rotateX: -90, opacity: 0 }}
                animate={{ rotateX: 0, opacity: 1 }}
                exit={{ rotateX: 90, opacity: 0 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                {arrived}
              </motion.span>
            </AnimatePresence>
          ) : Math.min(visibleJoined, seats)}
          <span>/{seats}</span>
        </p>
        {!called && <p role="status" aria-live="polite" className="mt-[0.35em] max-w-full truncate px-4 text-white" style={{ ...poppins, fontSize: u(21) }}>{status}</p>}
      </div>

      {/* No room to stand in: the lineup as a plain row of names. */}
      {!room && (
        <div className="absolute inset-x-0 top-[44%] flex flex-wrap items-start justify-center gap-3 px-4" style={{ '--u': 'min(0.85px, calc((100cqw - 46px) / 400))' } as CSSProperties}>
          {Array.from({ length: seats }, (_, index) => {
            const slot = slots[index];
            if (slot && showdown) return <SeatCard key={index} number={index + 1} info={slot} color={colors[index]} ranked={showRank} />;
            return (
              <span
                key={index}
                className={`max-w-[42cqw] truncate rounded-xl border px-3 py-1.5 text-sm ${slot ? 'border-white/20 bg-black/60' : 'border-dashed border-white/15 text-white/45'} ${slot?.isSelf ? 'text-brand-yellow' : ''}`}
                style={poppins}
              >
                {slot?.displayName ?? t('auctionGame.waitingBidder')}
              </span>
            );
          })}
        </div>
      )}

      {room && Array.from({ length: seats }, (_, index) => {
        const slot = slots[index];
        return (
          <div
            key={index}
            ref={(el) => { figures.current[index] = el; }}
            className="pointer-events-none absolute left-0 top-0 origin-top-left"
            style={{ width: FIGURE_W, height: FIGURE_H * FULL_GROUND }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {slot ? (
                <motion.div
                  key={slot.userId}
                  initial={fx.walkIn ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.7 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={fx.walkIn ? { duration: 0.25 } : { type: 'spring', stiffness: 260, damping: 18 }}
                  style={{ transformOrigin: '50% 100%' }}
                >
                  <div ref={(el) => { flips.current[index] = el; }} className="relative">
                    <AvatarFullBody
                      customization={looks[index] ?? null}
                      seed={index}
                      movingArms
                      onEls={(parts) => { els.current[index] = parts; }}
                      upperUnderlay={<Paddle number={index + 1} color={colors[index]} keep={(group, text) => { paddles.current[index] = { group, text }; }} />}
                    />
                    {(fx.juggle || fx.walkIn) && <Ball src={ballSrcs[index]} keep={(ball, shadow) => { balls.current[index] = { ball, shadow }; }} />}
                  </div>
                </motion.div>
              ) : (
                <motion.div key="empty" className="absolute inset-0" exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.2 }}>
                  <MysterySeat />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}

      {room && Array.from({ length: seats }, (_, index) => {
        const slot = slots[index];
        return (
          <div key={index} ref={(el) => { labels.current[index] = el; }} className="pointer-events-none absolute left-0 top-0 z-30">
            <span
              className={`block truncate rounded-xl border px-2 py-0.5 text-center backdrop-blur-sm ${phone ? 'max-w-[21cqw] text-[9px]' : 'max-w-36 text-xs'} ${slot ? 'border-white/15 bg-black/60' : 'border-white/10 bg-black/40 text-white/45'} ${slot?.isSelf ? 'text-brand-yellow' : ''}`}
              style={poppins}
            >
              {slot?.displayName ?? t('auctionGame.waitingBidder')}
            </span>
          </div>
        );
      })}

      {showdownOn && Array.from({ length: seats }, (_, index) => {
        const slot = slots[index];
        if (!slot) return null;
        return (
          <div key={index} ref={(el) => { cards.current[index] = el; }} className="pointer-events-none absolute bottom-0 left-0 z-30 origin-bottom opacity-0">
            <SeatCard number={index + 1} info={slot} color={colors[index]} ranked={showRank} />
          </div>
        );
      })}

      {room && fx.pass && (
        <>
          <div ref={(el) => { passBall.current.shadow = el; }} className="pointer-events-none absolute left-0 top-0 origin-top-left rounded-[50%] bg-black/45 opacity-0" style={{ width: BALL_R * 2 * ART * 1.1, height: BALL_R * 2 * ART * 0.28 }} />
          <div ref={(el) => { passBall.current.ball = el; }} className="pointer-events-none absolute left-0 top-0 origin-top-left opacity-0" style={{ width: BALL_R * 2 * ART, height: BALL_R * 2 * ART }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={(el) => { passBall.current.img = el; }} alt="" draggable={false} className="size-full select-none object-contain" />
          </div>
        </>
      )}

      <div className={`pointer-events-none absolute inset-x-0 z-40 px-4 text-center ${phone ? 'top-[max(14px,env(safe-area-inset-top))]' : 'top-6'}`}>
        {!(called && showdownOn) && <p className="text-[10px] uppercase tracking-[0.3em] text-brand-yellow sm:text-xs" style={poppins}>{t('auctionGame.searchMode')}</p>}
      </div>

      {called && showRank && showdown?.stakes?.state === 'rated' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`pointer-events-none absolute inset-x-0 z-40 flex justify-center px-3 ${phone ? 'bottom-[max(18px,env(safe-area-inset-bottom))]' : 'bottom-[3%]'}`}
        >
          <StakesByPlace stakes={showdown.stakes} locale={locale} />
        </motion.div>
      )}

      {/* What the new auction is, a line at a time, while the table fills. */}
      {!called && total > 3 && (
        <div className={`pointer-events-none absolute inset-x-0 z-40 flex justify-center px-4 ${phone ? 'bottom-[max(76px,calc(env(safe-area-inset-bottom)+64px))]' : 'bottom-[5%]'}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={tip}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={`rounded-2xl bg-black/55 px-4 py-2 text-center backdrop-blur ${phone ? 'max-w-full text-xs' : 'max-w-[46cqw] text-sm'}`}
            >
              {t(tip)}
            </motion.p>
          </AnimatePresence>
        </div>
      )}

      {onLeave && full && (
        <button
          type="button"
          onClick={() => { if (leaveArmed) onLeave(); else setLeaveArmed(true); }}
          className={`absolute z-50 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm uppercase tracking-wide text-white backdrop-blur ${leaveArmed ? 'bg-brand-red hover:bg-brand-red/90' : 'bg-white/10 hover:bg-white/20'} ${phone ? 'left-3 top-[max(14px,env(safe-area-inset-top))] px-3.5 py-2 text-xs' : 'right-6 top-6'}`}
          style={poppins}
          data-table-leave
        >
          <X className="size-4" aria-hidden="true" /> {t(leaveArmed ? 'auction2.allInConfirm' : 'auction2.leaveMatch')}
        </button>
      )}

      {onCancel && !full && (
        <button
          type="button"
          onClick={onCancel}
          className={`absolute z-50 inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm uppercase tracking-wide text-white backdrop-blur hover:bg-white/20 ${phone ? 'bottom-[max(18px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2' : 'right-6 top-6'}`}
          style={poppins}
        >
          <X className="size-4" aria-hidden="true" /> {t('common.cancel')}
        </button>
      )}
    </div>
  );
}

/** Invented numbers. */
const DEMO_STAKES: RankStakesPayload = { source: 'auction', matchId: 'demo', game: 'auction', state: 'rated', elo: 9320, tier: 'GOAT', stakes: [20, 7, -7, -20], rivals: [] };
const DEMO_NAMES = ['You', 'Giorgi_10', 'ElTitan', 'Panenka'];
/** Rivals' equipped balls in the preview; the last has none and plays with the free one. */
const DEMO_BALLS = [null, 'waves22', 'neon', null];

/** Dev preview: the table fills one seat at a time, holds full, and starts over. */
export function Auction2SearchDemo({ total = MAX_SEATS, selfAvatarCustomization, fx, wall, holdAt }: {
  total?: number;
  selfAvatarCustomization?: AvatarCustomization | null;
  fx?: SearchFx;
  wall?: WallStyle;
  /** Stop filling at this many managers (to watch a long wait). */
  holdAt?: number;
}) {
  const [joined, setJoined] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => setJoined((value) => (holdAt && value >= holdAt ? holdAt : value >= total + 2 ? 1 : value + 1)), 2600);
    return () => window.clearInterval(id);
  }, [total, holdAt]);
  const count = Math.min(joined, total);
  return (
    <Auction2Search
      joined={count}
      total={total}
      players={DEMO_NAMES.slice(0, count).map((displayName, index) => ({ userId: `demo-${index}`, displayName, ballId: DEMO_BALLS[index] }))}
      selfUserId="demo-0"
      selfDisplayName="You"
      selfAvatarCustomization={selfAvatarCustomization}
      onCancel={() => {}}
      fx={fx}
      wall={wall}
    />
  );
}

const SHOWDOWN_DEMO_LOOKS: (AvatarCustomization | null)[] = [
  null,
  { skin: 'skin_male_dark_alt', jersey: 'jersey_wl_retro_home', boots: 'boots_golden_samba', hair: 'hair_ronaldo_goat', earwear: 'earwear_studs', socks: 'socks_ever_present_s3' },
  { skin: 'skin_male_white_alt', jersey: 'jersey_wl_retro_away', boots: 'boots_golden_farewell_06', hair: 'hair_ronaldo_brazil', glasses: 'glasses_aviator', socks: 'socks_ever_present_s3' },
  { skin: 'skin_male_dark', jersey: 'jersey_wl_retro_training', boots: 'boots_teal_pride_18', hair: 'hair_short_twists', hairColor: 'platinum', facialHair: 'stache_goatee', socks: 'socks_ever_present_s3' },
] as (AvatarCustomization | null)[];
const SHOWDOWN_DEMO_SEATS = [
  { country: 'GE', favoriteClub: 'arsenal', tier: 'GOAT', rp: 9320 },
  { country: 'TR', favoriteClub: 'inter-milan', tier: 'Legend', rp: 7840 },
  { country: 'AR', favoriteClub: 'ac-milan', tier: 'World-Class', rp: 5965 },
  { country: 'ES', favoriteClub: 'fc-barcelona', tier: 'Captain', rp: 4580 },
];

/** Dev preview of the search and the showdown as one scene: the table fills, the cards come up, the camera moves in, then `onDone`. */
export function Auction2SearchShowdownDemo({ selfAvatarCustomization, wall, ranked = true, joinEveryMs = 2600, onDone }: {
  selfAvatarCustomization?: AvatarCustomization | null;
  wall?: WallStyle;
  ranked?: boolean;
  joinEveryMs?: number;
  onDone?: () => void;
}) {
  const [joined, setJoined] = useState(1);
  useEffect(() => {
    if (joined >= MAX_SEATS) return;
    const id = window.setTimeout(() => setJoined((value) => value + 1), joinEveryMs);
    return () => window.clearTimeout(id);
  }, [joined, joinEveryMs]);
  return (
    <Auction2Search
      joined={joined}
      total={MAX_SEATS}
      players={DEMO_NAMES.slice(0, joined).map((displayName, index) => ({
        userId: `demo-${index}`, displayName, ballId: DEMO_BALLS[index], avatarCustomization: SHOWDOWN_DEMO_LOOKS[index], ...SHOWDOWN_DEMO_SEATS[index],
      }))}
      selfUserId="demo-0"
      selfDisplayName="You"
      selfAvatarCustomization={selfAvatarCustomization}
      wall={wall}
      showdown={{ ranked, stakes: DEMO_STAKES, onDone }}
    />
  );
}
