'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import type { AvatarCustomization } from '@/types/game';
import { poppins } from '@/features/auction/constants/auction.constants';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { statusKey, useSearchSlots, type SearchScreenProps } from '@/features/auction/components/screens/searchLineup';
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from '@/features/zone-match/AvatarFullBody';
import { ARM, FULL_GROUND, FULL_W, armJoints, idlePose, mixArms } from '@/features/zone-match/zoneMatch.fullBody';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { useMyCosmetics } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { matchBallImage, portraitBall } from '@/features/zone-match/zoneMatch.ballSkin';
import { ARMS_BID, BASE_H, BASE_W, Paddle, paddleRaise } from './AuctionRoom';
import { ROOM_AVATAR_HEIGHT, ROOM_SPOTS, ROOM_WALL_Z, type Project, type WallRect } from './AuctionRoomScene';
import type { SearchStage } from './AuctionSearchScene';
import { TEAM_COLORS } from './MatchPitch';
import type { WallStyle } from './roomWalls';
import { BALL_GROUND, BALL_R, DEFAULT_FX, PASS_AFTER, PASS_HOLD, PASS_SPOT, WALK_FROM, WALK_SECONDS, arrivalAt, fidgetAt, hash, juggleAt, juggler, mirrorArms, passFlight, passKickAt, passTrapAt, restArms, type SearchFx, type SeatMove } from './searchFx';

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
const joinedAt = new Map<string, number>();
const HANDOVER_MS = 5000;
let mounts = 0;
let forget: ReturnType<typeof setTimeout> | undefined;

/** Art units to the figure's pixels. */
const ART = BASE_W / FULL_W;
/** After this long the wave is over and a walked-in manager can fidget or juggle. */
const SETTLE_MS = (WALK_SECONDS + 1.2) * 1000;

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
    <div className="absolute inset-x-0 bottom-0 flex justify-center">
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
  fx = DEFAULT_FX,
  wall,
}: SearchScreenProps & { fx?: SearchFx; wall?: WallStyle }) {
  const { t } = useLocale();
  const { playSfx } = useGameSounds();
  const { soundEnabled } = useUserPreferences();
  // The room needs WebGL; where the browser has none the screen falls back to a plain lineup.
  const room = useWebGL() !== false;
  const seats = Math.max(1, Math.min(MAX_SEATS, total));
  const { slots, visibleJoined } = useSearchSlots({ total: seats, players, botPlayers, selfUserId, selfDisplayName, selfAvatarCustomization });
  // The server can call the table full before every seat's name has arrived.
  const full = joined >= total && visibleJoined >= seats;
  const elapsed = useElapsedSeconds();
  // Laid out for the space it is given, so a phone-sized frame gets the phone layout.
  const root = useRef<HTMLDivElement | null>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setPhone(entry.contentRect.width <= 640));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const myBall = useMyCosmetics().ball;
  const colors = useMemo(() => Array.from({ length: MAX_SEATS }, (_, index) => TEAM_COLORS[index % TEAM_COLORS.length]), []);

  const looks = useMemo(() => slots.map((slot) => (slot.avatarCustomization as AvatarCustomization | null | undefined) ?? randomBotAvatar(slot.userId)),
    // A seat's look never changes once it is taken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slots.map((slot) => slot.userId).join('|'), selfAvatarCustomization]);

  const figures = useRef<(HTMLDivElement | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const board = useRef<HTMLDivElement | null>(null);
  const els = useRef<(FullBodyEls | null)[]>([]);
  const paddles = useRef<({ group: SVGGElement | null; text: SVGGElement | null } | null)[]>([]);
  const flips = useRef<(HTMLDivElement | null)[]>([]);
  const balls = useRef<({ ball: HTMLDivElement | null; shadow: HTMLDivElement | null } | null)[]>([]);
  const stage = useRef<SearchStage>({ total: seats, colors, filled: [], fullAt: 0, fx, arrivals: [], onFrame: () => {} });
  // Passing: who has the ball, who it goes to, when it is kicked (ms), and who passed it last.
  const pass = useRef<{ from: number; to: number; kickAt: number; before: number; count: number } | null>(null);
  const passBall = useRef<{ ball: HTMLDivElement | null; shadow: HTMLDivElement | null; img: HTMLImageElement | null }>({ ball: null, shadow: null, img: null });
  // Each seat's ball picture: his own match-day ball, the free one when unknown.
  const ballSrcs = slots.map((slot) => matchBallImage(portraitBall(slot?.isSelf ? myBall : slot?.ballId)));
  const ballSrcsRef = useRef(ballSrcs);
  useEffect(() => { ballSrcsRef.current = ballSrcs; });
  useEffect(() => {
    mounts += 1;
    clearTimeout(forget);
    return () => {
      mounts -= 1;
      clearTimeout(forget);
      // No lineup took over: the next search starts with everyone walking in.
      forget = setTimeout(() => { if (mounts === 0) joinedAt.clear(); }, HANDOVER_MS);
    };
  }, []);

  const arrivalKey = slots.map((slot) => slot?.userId ?? '').join('|');
  const arrivals = useMemo(() => {
    const now = performance.now();
    // Whoever left walks in again if he comes back.
    const here = new Set(slots.map((slot) => slot?.userId));
    for (const id of [...joinedAt.keys()]) if (!here.has(id)) joinedAt.delete(id);
    return Array.from({ length: seats }, (_, index) => {
      const slot = slots[index];
      if (!slot) return 0;
      if (!joinedAt.has(slot.userId)) joinedAt.set(slot.userId, now);
      return (joinedAt.get(slot.userId) ?? now) + WALK_SECONDS * 1000;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrivalKey, seats]);
  // Walk-ins: the count on the board turns over as each manager reaches his spot.
  const [arrivedCount, setArrivedCount] = useState(() => { const now = performance.now(); return arrivals.filter((at) => at && at <= now).length; });
  useEffect(() => {
    if (!fx.walkIn) return;
    const update = () => { const now = performance.now(); setArrivedCount(arrivals.filter((at) => at && at <= now).length); };
    const now = performance.now();
    const ids = [0, ...arrivals.filter((at) => at > now).map((at) => at - now + 20)].map((delay) => window.setTimeout(update, delay));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [arrivals, fx.walkIn]);
  const arrived = fx.walkIn ? arrivedCount : Math.min(visibleJoined, seats);

  useEffect(() => {
    stage.current.total = seats;
    stage.current.colors = colors;
    stage.current.filled = Array.from({ length: seats }, (_, index) => Boolean(slots[index]));
    stage.current.fx = fx;
    stage.current.arrivals = arrivals;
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
    const { fullAt, fx: effects, arrivals: arrive, filled } = stage.current;
    // Fidgets, keepy-uppies and passing only while the search runs, and only for managers already settled on their spot.
    // A phone stands them shoulder to shoulder: the paddle rests close in, and each half of the line looks at the other.
    const compact = spots.length > 1 && Math.abs(spots[1][0] - spots[0][0]) < 2;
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
      let left = 0;
      if (effects.walkIn && filled[index]) {
        const walk = arrivalAt((now - (arrive[index] - WALK_SECONDS * 1000)) / 1000, rest);
        left = walk.left;
        move = walk.move;
      }
      if (!move && game && index === game.from) move = passKickAt((now - game.kickAt) / 1000, rest) ?? passTrapAt((now - (game.kickAt - PASS_HOLD * 1000)) / 1000, rest);
      if (!move && game && index === game.to) move = passTrapAt((now - game.kickAt - flightMs(game)) / 1000, rest);
      const juggling = !move && juggle?.seat === index ? juggleAt(juggle.t, compact) : null;
      if (juggling) move = juggling;
      if (!move && effects.fidget && !fullAt && settled[index] && !passing(index)) move = fidgetAt(seconds, index, rest);
      // From the outside edge of the room, towards the middle.
      const from = spotX < 0 || (spotX === 0 && index % 2 === 0) ? -1 : 1;
      const x = spotX + from * WALK_FROM * left;
      const faced = facing(index);
      const flipped = left > 0 ? from > 0 : faced ? faced < 0 : !juggling && compact && index > (spots.length - 1) / 2;
      // Drawn flipped, he still holds the paddle on the same side of the screen (in the other hand); not while juggling,
      // where the paddle and the ball go together.
      const otherHand = flipped && !juggling;
      const flip = flips.current[index];
      if (flip) flip.style.transform = flipped ? 'scaleX(-1)' : '';
      const ball = balls.current[index];
      if (ball?.ball && ball.shadow) {
        if (juggling) {
          const { x: bx, y: by, opacity } = juggling.ball;
          const r = BALL_R * ART;
          ball.ball.style.transform = `translate3d(${(bx * ART - r).toFixed(1)}px, ${(by * ART - r).toFixed(1)}px, 0) rotate(${(seconds * 540).toFixed(0)}deg)`;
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
      const scale = (feet.y - head.y) / (BASE_H * FULL_GROUND);
      const figure = figures.current[index];
      placed[index] = { x: feet.x - (BASE_W * scale) / 2, y: feet.y - BASE_H * FULL_GROUND * scale, scale, flipped, z: 10 + Math.round(z * 10) };
      if (figure) {
        figure.style.transform = `translate3d(${(feet.x - (BASE_W * scale) / 2).toFixed(1)}px, ${(feet.y - BASE_H * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        figure.style.zIndex = String(10 + Math.round(z * 10));
      }
      // Full table: the paddles go up one after another along the line. A practice bid goes up the same way.
      const raise = fullAt ? paddleRaise((now - fullAt) / 1000 - 0.25 - index * 0.14, false) : 0;
      const posed = mixArms(move?.arms ?? rest, ARMS_BID, raise);
      const arms = otherHand ? mirrorArms(posed) : posed;
      const parts = els.current[index];
      if (parts) {
        const pose = move?.pose ?? idlePose(seconds, index * 1.7);
        applyFullBodyPose(parts, { ...pose, bodyY: pose.bodyY - 6 * Math.max(0, raise - 0.6), arms });
      }
      const paddle = paddles.current[index];
      if (paddle?.group) {
        const hand = otherHand ? 'L' : 'R';
        const { wrist } = armJoints(hand, arms[hand]);
        const along = arms[hand].hand;
        const rad = (along * Math.PI) / 180;
        const spin = (move?.spin ?? 0) * (1 - raise) * (otherHand ? -1 : 1);
        paddle.group.setAttribute('transform', `translate(${(wrist[0] + Math.sin(rad) * ARM.hand * 0.45).toFixed(1)} ${(wrist[1] + Math.cos(rad) * ARM.hand * 0.45).toFixed(1)}) rotate(${(-along + spin).toFixed(1)})`);
        // The number stays upright, and reads the right way round while its manager walks in from the right.
        paddle.text?.setAttribute('transform', `rotate(${along.toFixed(1)})${flipped ? ' scale(-1 1)' : ''}`);
      }
      const label = labels.current[index];
      if (label) label.style.transform = `translate3d(${feet.x.toFixed(1)}px, ${(feet.y + 4).toFixed(1)}px, 0) translateX(-50%)`;
    });
    placePassBall(passBall.current, game, placed, now, flightMs);
    if (board.current) {
      const left = project(rect.x - rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      const right = project(rect.x + rect.width / 2, rect.y + rect.height / 2, ROOM_WALL_Z);
      board.current.style.height = `${((BOARD_W * rect.height) / rect.width).toFixed(1)}px`;
      board.current.style.transform = `translate3d(${left.x.toFixed(1)}px, ${left.y.toFixed(1)}px, 0) scale(${((right.x - left.x) / BOARD_W).toFixed(4)})`;
      board.current.style.opacity = '1';
    }
  }, []);
  useEffect(() => { stage.current.onFrame = onFrame; }, [onFrame]);

  const tip = TIP_KEYS[Math.floor(elapsed / TIP_SECONDS) % TIP_KEYS.length];
  // Full, the board on the wall makes the call; the heading steps aside.
  const status = t(statusKey(Math.min(visibleJoined, seats - 1), seats));

  return (
    <div ref={root} className="@container relative isolate h-[var(--auction-h,100dvh)] overflow-hidden bg-[#040818] text-white">
      {room && <AuctionSearchScene stage={stage} wall={wall} />}

      {/* The board in its gold frame: the search clock, then the call to start. */}
      <div
        ref={board}
        className={room
          ? 'pointer-events-none absolute left-0 top-0 flex origin-top-left flex-col items-center justify-center opacity-0'
          : 'absolute left-1/2 top-[22%] flex max-w-[92cqw] -translate-x-1/2 flex-col items-center justify-center rounded-2xl border-4 border-brand-blue bg-black ring-2 ring-inset ring-brand-yellow [zoom:0.55] sm:[zoom:0.8]'}
        style={{ width: BOARD_W, height: BOARD_H }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={full ? 'full' : 'searching'}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-full whitespace-nowrap px-6 text-center uppercase tabular-nums text-brand-yellow"
            style={{ ...poppins, fontSize: full ? 44 : 58, lineHeight: 1.1 }}
          >
            {full ? t('auctionGame.auctionStarting') : t('auction2.searchBoard', { clock: clockText(elapsed) })}
          </motion.p>
        </AnimatePresence>
        <p className="mt-2 flex text-[26px] tabular-nums tracking-[0.3em] text-white/85 [perspective:200px]" style={poppins}>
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
      </div>

      {/* No room to stand in: the lineup as a plain row of names. */}
      {!room && (
        <div className="absolute inset-x-0 top-[52%] flex flex-wrap items-start justify-center gap-2 px-4">
          {Array.from({ length: seats }, (_, index) => {
            const slot = slots[index];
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
            className="pointer-events-none absolute left-0 top-0 origin-top-left will-change-transform"
            style={{ width: BASE_W, height: BASE_H * FULL_GROUND }}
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
                    {fx.juggle && <Ball src={ballSrcs[index]} keep={(ball, shadow) => { balls.current[index] = { ball, shadow }; }} />}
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
        <p className="text-[10px] uppercase tracking-[0.3em] text-brand-yellow sm:text-xs" style={poppins}>{t('auctionGame.searchMode')}</p>
        <AnimatePresence mode="wait" initial={false}>
          {!full && (
          <motion.h1
            key={status}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="status"
            aria-live="polite"
            className={`mt-1 uppercase drop-shadow-lg ${phone ? 'text-xl' : 'text-3xl'}`}
            style={poppins}
          >
            {status}
          </motion.h1>
          )}
        </AnimatePresence>
      </div>

      {/* What the new auction is, a line at a time, while the table fills. */}
      {!full && total > 3 && (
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
