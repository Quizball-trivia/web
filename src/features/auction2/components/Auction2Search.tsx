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
import { ARM, FULL_GROUND, armJoints, idlePose, mixArms } from '@/features/zone-match/zoneMatch.fullBody';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useGameSounds } from '@/lib/sounds/useGameSounds';
import { ARMS_BID, ARMS_DOWN, BASE_H, BASE_W, Paddle, paddleRaise } from './AuctionRoom';
import { ROOM_AVATAR_HEIGHT, ROOM_SPOTS, ROOM_WALL_Z, type Project, type WallRect } from './AuctionRoomScene';
import type { SearchStage } from './AuctionSearchScene';
import { TEAM_COLORS } from './MatchPitch';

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
      <div className="relative grid h-[230px] w-[146px] place-items-center overflow-hidden rounded-[22px] border-[3px] border-[#d7a53a]/60 bg-[#0d1418]/85">
        <span className="text-[86px] leading-none text-[#d7a53a]/75" style={poppins}>?</span>
        <motion.div
          className="absolute inset-x-0 h-12"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(215,165,58,0.5), transparent)' }}
          animate={{ top: ['-20%', '100%'] }}
          transition={{ duration: 1.7, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </div>
  );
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
}: SearchScreenProps) {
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
  const stage = useRef<SearchStage>({ total: seats, colors, filled: [], fullAt: 0, onFrame: () => {} });

  useEffect(() => {
    stage.current.total = seats;
    stage.current.colors = colors;
    stage.current.filled = Array.from({ length: seats }, (_, index) => Boolean(slots[index]));
  });

  // The moment the table fills is recorded once, on that transition only.
  useEffect(() => {
    if (!full) { stage.current.fullAt = 0; return; }
    const now = performance.now();
    if (now - lastFullAt >= FULL_MOMENT_MS) lastFullAt = now;
    stage.current.fullAt = lastFullAt;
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
    const fullAt = stage.current.fullAt;
    spots.forEach(([x, z], index) => {
      const feet = project(x, 0, z);
      const head = project(x, ROOM_AVATAR_HEIGHT, z);
      const scale = (feet.y - head.y) / (BASE_H * FULL_GROUND);
      const figure = figures.current[index];
      if (figure) {
        figure.style.transform = `translate3d(${(feet.x - (BASE_W * scale) / 2).toFixed(1)}px, ${(feet.y - BASE_H * FULL_GROUND * scale).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        figure.style.zIndex = String(10 + Math.round(z * 10));
      }
      // Full table: the paddles go up one after another along the line.
      const raise = fullAt ? paddleRaise((now - fullAt) / 1000 - 0.25 - index * 0.14, false) : 0;
      const arms = mixArms(ARMS_DOWN, ARMS_BID, raise);
      const parts = els.current[index];
      if (parts) {
        const pose = idlePose(seconds, index * 1.7);
        applyFullBodyPose(parts, { ...pose, bodyY: pose.bodyY - 6 * Math.max(0, raise - 0.6), arms });
      }
      const paddle = paddles.current[index];
      if (paddle?.group) {
        const { wrist } = armJoints('R', arms.R);
        const along = arms.R.hand;
        const rad = (along * Math.PI) / 180;
        paddle.group.setAttribute('transform', `translate(${(wrist[0] + Math.sin(rad) * ARM.hand * 0.45).toFixed(1)} ${(wrist[1] + Math.cos(rad) * ARM.hand * 0.45).toFixed(1)}) rotate(${(-along).toFixed(1)})`);
        paddle.text?.setAttribute('transform', `rotate(${along.toFixed(1)})`);
      }
      const label = labels.current[index];
      if (label) label.style.transform = `translate3d(${feet.x.toFixed(1)}px, ${(feet.y + 4).toFixed(1)}px, 0) translateX(-50%)`;
    });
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
    <div ref={root} className="@container relative isolate h-[var(--auction-h,100dvh)] overflow-hidden bg-[#060d0c] text-white">
      {room && <AuctionSearchScene stage={stage} />}

      {/* The board in its gold frame: the search clock, then the call to start. */}
      <div
        ref={board}
        className={room
          ? 'pointer-events-none absolute left-0 top-0 flex origin-top-left flex-col items-center justify-center opacity-0'
          : 'absolute left-1/2 top-[22%] flex max-w-[92cqw] -translate-x-1/2 flex-col items-center justify-center rounded-2xl border-4 border-[#d7a53a] bg-[#080d10] [zoom:0.55] sm:[zoom:0.8]'}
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
        <p className="mt-2 text-[26px] tabular-nums tracking-[0.3em] text-[#d7a53a]" style={poppins}>
          {Math.min(visibleJoined, seats)}/{seats}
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
                  initial={{ opacity: 0, y: 60, scale: 0.7 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  style={{ transformOrigin: '50% 100%' }}
                >
                  <AvatarFullBody
                    customization={looks[index] ?? null}
                    seed={index}
                    movingArms
                    onEls={(parts) => { els.current[index] = parts; }}
                    upperUnderlay={<Paddle number={index + 1} color={colors[index]} keep={(group, text) => { paddles.current[index] = { group, text }; }} />}
                  />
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

/** Dev preview: the table fills one seat at a time, holds full, and starts over. */
export function Auction2SearchDemo({ total = MAX_SEATS, selfAvatarCustomization }: { total?: number; selfAvatarCustomization?: AvatarCustomization | null }) {
  const [joined, setJoined] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => setJoined((value) => (value >= total + 2 ? 1 : value + 1)), 2600);
    return () => window.clearInterval(id);
  }, [total]);
  const count = Math.min(joined, total);
  return (
    <Auction2Search
      joined={count}
      total={total}
      players={DEMO_NAMES.slice(0, count).map((displayName, index) => ({ userId: `demo-${index}`, displayName }))}
      selfUserId="demo-0"
      selfDisplayName="You"
      selfAvatarCustomization={selfAvatarCustomization}
      onCancel={() => {}}
    />
  );
}
