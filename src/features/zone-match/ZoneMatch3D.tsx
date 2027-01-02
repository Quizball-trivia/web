'use client';

/**
 * Zone match 3D duel view: the current duel as a 1v1 on a floodlit pitch (see ZoneMatch3DScene / zoneMatch3d.director),
 * with the playstyle cards playing out in it (zoneMatch3d.fx / ZoneMatch3DEffects). WebGL is lazy-loaded on the client
 * only; without WebGL (or if the scene fails) the `fallback` (the 2D ball strip) shows instead. Nameplates and the
 * speed-line / mud overlays are plain DOM driven from the scene.
 */

import dynamic from 'next/dynamic';
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import type { AvatarCustomization } from '@/types/game';
import type { CardEvent, MatchState } from './zoneMatch.machine';
import { otherZoneSide, type ZoneSide } from './zoneMatch.rules';
import type { DirectorInput, GoalBeats } from './zoneMatch3d.director';
import { slowWindow, type SlowMoClock } from './zoneMatch.replay';
import type { SceneInsets, ZoneMatch3DSceneProps } from './ZoneMatch3DScene';
import { useMyStadium } from '@/features/stage/myLoadout';
import { detailForTier } from '@/features/stadiums/themes';
import type { ThemeDetail } from '@/features/stadium/theme';
import { useGroundSettled } from '@/features/stadium/ground/load';
import { useHomeGround } from './useHomeGround';
import { initialTier } from '@/features/stage/stageTier';
import { cardFx, type CardFx } from './zoneMatch3d.fx';
import type { Mark } from './zoneMatch.reason';
import type { SceneWords } from './dark-arts/kit';
import { fullBodyColors } from './zoneMatch.fullBody';
import { CutoutLayer, createCutoutRegistry } from './ZoneMatch3DCutouts';
import { giveUp3D } from '@/lib/graphics/support3d';
import { useWebGL } from './zoneMatch3d.webgl';
import type { SceneClock } from './zoneMatch3d.clock';
import { SIDE_COLOR } from './zoneMatch3d.layout';
import { useZoneCopy } from './useZoneCopy';
import type { Said } from './useDuelLife';
import { useEquippedCelebration, useEquippedTifo } from '@/features/play-redesign/cosmetics/quizMatchItems';
import { hasMoment, pickMoment } from './dark-arts/moments';
import { useZoneLoadouts, useZoneMatchSeed } from './zoneMatch.loadouts';
import { SEASON_3_ENABLED } from '@/lib/config';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import { useClub } from '@/hooks/useClub';
import { crowdInput, standTeams, type CrowdInput } from './zoneMatch.crowd';
import { TifoOverride } from './zoneMatch.tifos';

// Raw colours live in style objects: the brand-colour audit forbids hex Tailwind classes.
const MUD_BROWN = '#4a2e17';
const YOU_INK = 'var(--color-friends)';
/** Behind the canvas until its first frame (WebGL check, scene build): dark stands over the pitch, not a dark field. */
const FRAME_BG = 'linear-gradient(180deg, #07111d 0%, #142036 20%, #1d5c45 30%, #2c7f5c 100%)';
const MARK_RIGHT = '#4BC81E';
const BOOKED_YELLOW = '#FFD60A';
const MARK_WRONG = '#FF6660';

const ZoneMatch3DScene = dynamic(() => import('./ZoneMatch3DScene'), { ssr: false, loading: () => null });

export interface ZoneMatch3DSeat {
  name: string;
  avatarCustomization: AvatarCustomization | null;
  /** Favourite club: the colours of that player's half of the stands (Season 3). */
  clubId?: string | null;
}

/** Season 3: the two halves' colours, from the real seats (stable while the seats' looks don't change). */
export function useStandTeams(player: ZoneMatch3DSeat, opponent: ZoneMatch3DSeat): StandTeams | null {
  const { avatarCustomization: a } = player;
  const { avatarCustomization: b } = opponent;
  const ac = useClub(player.clubId)?.primaryColor;
  const bc = useClub(opponent.clubId)?.primaryColor;
  return useMemo(() => (SEASON_3_ENABLED ? standTeams({ avatarCustomization: a, clubColor: ac }, { avatarCustomization: b, clubColor: bc }) : null), [a, ac, b, bc]);
}

/** About the colour of his shirt: the kit's socks, or its band when they are plain white. */
function shirtColor(customization: AvatarCustomization | null): string {
  const { socks, sockBand, shorts } = fullBodyColors(customization);
  return [socks, sockBand, shorts].find((c) => c !== '#F4F6F8') ?? socks;
}

const FALLBACK_AVATAR: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };

/** What the director needs from the match: which duel, the step it is at, and the cards that shape the result. */
export function directorInput(
  state: Pick<MatchState, 'battleStep' | 'possession' | 'outcome' | 'outcomeFrom' | 'outcomeNote' | 'duelNo'> & Partial<Pick<MatchState, 'score' | 'stage'>>,
  fx: Pick<CardFx, 'results' | 'gloves' | 'goldenBoot'>,
  salt = 0,
  celebrations?: DirectorInput['celebrations'],
  saves?: DirectorInput['saves'],
): DirectorInput {
  if (state.battleStep === 'outcome' && state.outcome && state.outcomeFrom) {
    const attacker = state.outcomeFrom.attacker;
    return {
      mode: 'outcome',
      possession: state.possession,
      from: state.outcomeFrom,
      outcome: state.outcome,
      key: `outcome-${state.duelNo}-${state.outcome.kind}`,
      // Goals count up, so no match repeats a goal or a celebration; the salt varies where each match starts. (Penalties
      // leave the score alone: each kick is a duel of its own.)
      seed: salt + (state.outcome.kind === 'goal' && state.score && state.stage !== 'shootout' ? state.score.player + state.score.opponent : state.duelNo),
      celebrations,
      saves,
      penalty: state.stage === 'shootout',
      cards: {
        results: fx.results,
        note: state.outcomeNote,
        keeperGloves: fx.gloves[otherZoneSide(attacker)],
        goldenBoot: fx.goldenBoot === attacker,
      },
    };
  }
  const mode = state.battleStep === 'numeric' ? 'bullet' : state.battleStep === 'numericReveal' ? 'sky' : 'idle';
  return {
    mode,
    possession: state.possession,
    from: null,
    outcome: null,
    key: `${mode}-${state.duelNo}`,
    seed: state.duelNo,
    cards: { results: [], note: null, keeperGloves: false, goldenBoot: false },
  };
}

/** Muddy Pitch: mud slaps onto the "lens" as the card fires. */
const MUD = [
  { left: '14%', top: '22%', size: 74, r: '58% 42% 63% 37% / 45% 55% 45% 55%' },
  { left: '64%', top: '14%', size: 52, r: '41% 59% 38% 62% / 60% 35% 65% 40%' },
  { left: '72%', top: '58%', size: 88, r: '63% 37% 52% 48% / 38% 62% 38% 62%' },
  { left: '30%', top: '66%', size: 44, r: '50% 50% 35% 65% / 62% 40% 60% 38%' },
];
function MudSplat() {
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-[5]"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.5, times: [0, 0.08, 0.7, 1] }}
    >
      {MUD.map((blob) => (
        <motion.span
          key={blob.left}
          className="absolute block"
          style={{ left: blob.left, top: blob.top, width: blob.size, height: blob.size * 0.8, borderRadius: blob.r, background: MUD_BROWN }}
          initial={{ scale: 0.2 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 14 }}
        />
      ))}
    </motion.div>
  );
}

/** ✓ / ✗ on a player's plate at a result, over the face: who was right (beside the plate it ran into the other one). */
function MarkBadge({ mark, delay }: { mark: Mark; delay: number }) {
  if (!mark) return null;
  const right = mark === 'right';
  return (
    <motion.span
      className="absolute -left-1.5 top-[calc(50%-18px)] grid size-9 place-items-center rounded-full border-[3px] border-white text-xl font-black text-white"
      style={{ background: right ? MARK_RIGHT : MARK_WRONG }}
      initial={{ scale: 0, rotate: -30 }}
      animate={{ scale: [0, 1.35, 1], rotate: 0 }}
      transition={{ delay, duration: 0.45, ease: 'easeOut' }}
    >
      {right ? '✓' : '✗'}
    </motion.span>
  );
}

const SAID_LOOK: Record<Said['tone'], string> = {
  in: 'bg-brand-yellow text-surface-page',
  right: 'bg-brand-green text-surface-page',
  wrong: 'bg-brand-red text-play-ink',
};

function Nameplate({ side, seat, plateRef, mark, markKey, booked, said = null }: { side: ZoneSide; seat: ZoneMatch3DSeat; plateRef: RefObject<HTMLDivElement | null>; mark: Mark; markKey: string; booked: boolean; said?: Said | null }) {
  const { c } = useZoneCopy();
  const mine = side === 'player';
  // `side` is the seat shown (in a swapped shootout view, the scene's other slot).
  return (
    <div
      ref={plateRef}
      data-pitch-plate={side}
      className="pointer-events-none absolute left-0 top-0 z-10 flex items-center gap-1.5 rounded-full border-2 border-white/70 py-[2px] pl-[2px] pr-2 transition-opacity duration-200 will-change-transform"
      style={{ background: SIDE_COLOR[side], opacity: 0, transform: 'translate3d(-200px, -200px, 0)' }}
    >
      <span className="grid size-6 place-items-center overflow-hidden rounded-full bg-black/25">
        <AvatarDisplay customization={seat.avatarCustomization ?? FALLBACK_AVATAR} size="xs" className="size-6" />
      </span>
      <span className="max-w-[92px] truncate text-xs leading-none text-white" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>
        {seat.name}
      </span>
      {mine && seat.name.toLowerCase() !== 'you' && (
        <span className="rounded-full bg-white px-1 text-xs font-black leading-[14px]" style={{ color: YOU_INK }}>{c.common.youBadge}</span>
      )}
      {/* Yellow Card: booked — no cards for now. */}
      {booked && (
        <motion.span
          className="absolute -right-8 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-sm"
          style={{ background: BOOKED_YELLOW }}
          initial={{ scale: 0, rotate: 20 }}
          animate={{ scale: 1, rotate: 0 }}
          title={c.clash.noCard}
        >
          🔒
        </motion.span>
      )}
      <MarkBadge key={markKey} mark={mark} delay={side === 'player' ? 0.05 : 0.2} />
      {/* Hung on the plate's lower edge, so the plate stays as wide as it was measured. */}
      <AnimatePresence>
        {said && (
          <motion.span
            key={`${said.tone}-${said.text}`}
            className={cn('absolute left-1/2 top-[calc(100%-5px)] flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-black leading-none shadow-lg', SAID_LOOK[said.tone])}
            initial={{ x: '-50%', scale: 0, y: -6 }}
            animate={{ x: '-50%', scale: [0, 1.3, 1], y: 0 }}
            exit={{ x: '-50%', scale: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            data-zm-said={side}
          >
            {said.tone === 'right' && <Check className="size-3.5" strokeWidth={4} aria-hidden />}
            {said.tone === 'wrong' && <X className="size-3.5" strokeWidth={4} aria-hidden />}
            {said.text}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ZoneMatch3D({
  state,
  player,
  opponent,
  insets,
  fallback,
  moment,
  swapSides = false,
  underlay,
  replay,
  moods,
  onCue,
  said,
}: {
  /** While a question is open: how each seat takes it. */
  moods?: DirectorInput['moods'];
  /** The heard moments of a result, as the scene gets to them. */
  onCue?: DirectorInput['onCue'];
  /** A word on a seat's nameplate ("Answered"). */
  said?: Partial<Record<ZoneSide, Said | null>>;
  /** The full-time replay of a goal: the scene runs on this clock (slow through the shot) from another camera. */
  replay?: SlowMoClock;
  state: MatchState;
  /** The card moment the 2D pop-up shows right now (CardMoments); the scene plays its effect alongside. */
  moment: CardEvent | null;
  player: ZoneMatch3DSeat;
  opponent: ZoneMatch3DSeat;
  /**
   * The view fills its box (the whole screen); these px at the top (HUD) and bottom (question sheet, hand) are covered
   * by overlays, so the camera frames the players in the open band between them.
   */
  insets: SceneInsets;
  /** Shown when WebGL is unavailable or the scene fails. */
  fallback: ReactNode;
  swapSides?: boolean;
  underlay?: ReactNode;
}) {
  const fx = useMemo(() => cardFx(state, moment), [state, moment]);
  const matchSeed = useZoneMatchSeed();
  const [salt] = useState(() => (matchSeed ? matchSeed % 1000 : Math.floor(Math.random() * 1000)));
  // Your goals play the celebration you equipped (Season 3); a v5 match sends both seats' (the scorer's plays for both
  // viewers), otherwise the opponent's cycle the free set. In a swapped shootout view you stand in the other slot.
  const loadouts = useZoneLoadouts();
  const equippedCelebration = useEquippedCelebration();
  const mine = loadouts?.you.celebration ?? equippedCelebration;
  const theirs = loadouts?.them.celebration ?? null;
  const celebrations = useMemo(() => {
    if (!mine && !theirs) return undefined;
    const you = swapSides ? 'opponent' : 'player';
    const them = swapSides ? 'player' : 'opponent';
    return { ...(mine ? { [you]: mine } : {}), ...(theirs ? { [them]: theirs } : {}) };
  }, [mine, theirs, swapSides]);
  // A penalty saved: the keeper's own answer to it, the same one on both screens.
  const kick = state.stage === 'shootout' ? `${matchSeed}:${state.duelNo}` : null;
  const saves = useMemo(() => {
    const you = kick && pickMoment(loadouts?.you.moments, 'kickoffSave', kick);
    const them = kick && pickMoment(loadouts?.them.moments, 'kickoffSave', kick);
    if (!you && !them) return undefined;
    const [mineAt, theirsAt] = swapSides ? (['opponent', 'player'] as const) : (['player', 'opponent'] as const);
    return { ...(you ? { [mineAt]: you } : {}), ...(them ? { [theirsAt]: them } : {}) };
  }, [kick, loadouts, swapSides]);
  // (The scene of a win is played at full time, on a stage of its own: fetched while the match is still on.)
  const warm = hasMoment([loadouts?.you.moments, loadouts?.them.moments], 'kickoffWon');
  useEffect(() => { if (warm) void import('./dark-arts/host/sceneKit').catch(() => {}); }, [warm]);
  const input = useMemo(() => {
    const base: DirectorInput = {
      ...directorInput(state, fx, salt, celebrations, saves),
      onCue,
      moods: moods && swapSides ? { player: moods.opponent, opponent: moods.player } : moods,
    };
    // As the replay's goal starts, the director hands its beats over: the clock slows from just before the boot meets
    // the ball until the net has taken it.
    return replay ? { ...base, replay: { arm: (beats: GoalBeats) => replay.arm(slowWindow(beats)) } } : base;
  }, [state, fx, salt, celebrations, saves, replay, moods, onCue, swapSides]);
  // Season 3: home and away halves that follow the match, and both seats' tifos (from the server's loadouts in v5).
  const teams = useStandTeams(player, opponent);
  const equippedTifo = useEquippedTifo();
  const override = useContext(TifoOverride);
  const tifo = override === undefined ? loadouts?.you.tifo ?? equippedTifo : override;
  // A v5 match: the opponent's tifo goes up too (their first goal; the kick-off / last round when it is theirs).
  const theirTifo = loadouts ? loadouts.them.tifo : undefined;
  const crowd = useMemo(() => (teams ? crowdInput(state, teams, tifo, swapSides, theirTifo) : null), [state, teams, tifo, swapSides, theirTifo]);
  // Your home stadium (the profile's pick), drawn in as much detail as the device's 3D tier allows.
  const homeTheme = useMyStadium().theme?.stadium ?? null;
  const kit = useHomeGround();
  const ready = useGroundSettled(kit);
  const detail = useRef<ThemeDetail | null>(null);
  const stadium = useMemo(() => {
    if (!homeTheme) return null;
    // Probed once, and only with a stadium to draw.
    detail.current ??= detailForTier(initialTier());
    return { theme: homeTheme, detail: detail.current, kit };
  }, [homeTheme, kit]);
  // The sky shot labels each ball itself: the nameplates step out of its sky.
  return <ZoneMatch3DView input={input} fx={fx} player={player} opponent={opponent} insets={insets} fallback={fallback} plates={state.battleStep !== 'numericReveal' && !replay} swapSides={swapSides} underlay={underlay} teams={teams} crowd={crowd} clock={replay} stadium={stadium} ready={ready} score={state.score} said={said} />;
}

/** The 3D view from the director's input and the card effects directly (the match above; the dev animation lab). */
export function ZoneMatch3DView({
  input,
  fx,
  player,
  opponent,
  insets,
  fallback,
  plates: showPlates = true,
  clock,
  swapSides = false,
  underlay,
  score,
  teams = null,
  crowd = null,
  stadium = null,
  ready = true,
  said,
}: {
  said?: Partial<Record<ZoneSide, Said | null>>;
  /** The score as it stands (the player's goals first); omitted: nothing is written of it. */
  score?: Record<ZoneSide, number>;
  /** Season 3 crowd (zoneMatch.crowd): home and away colours, and what the match says to them. */
  teams?: StandTeams | null;
  crowd?: CrowdInput | null;
  /** Your home stadium (the profile's pick); omitted: the default bowl. */
  stadium?: ZoneMatch3DSceneProps['stadium'];
  /** False while the stadium's code is on its way: the scene is built once, with it. */
  ready?: boolean;
  input: DirectorInput;
  fx: CardFx;
  player: ZoneMatch3DSeat;
  opponent: ZoneMatch3DSeat;
  insets: SceneInsets;
  fallback: ReactNode;
  plates?: boolean;
  clock?: SceneClock;
  /**
   * The scene's player slot shows the opponent and vice versa — a penalty shootout taken at one goal, where whoever
   * shoots stands in the slot that attacks that goal. Seats, plates and rings follow the real seats.
   */
  swapSides?: boolean;
  /** Drawn over the pitch but under the players (a shootout's bar battle sits behind them). */
  underlay?: ReactNode;
}) {
  const webgl = useWebGL();
  const [failed, setFailed] = useState(false);
  // The rest of the match screen lays itself out for the 2D pitch too.
  const onFailure = useCallback(() => { setFailed(true); giveUp3D('crash'); }, []);
  const inputRef = useRef<DirectorInput>(input);
  const fxRef = useRef<CardFx>(fx);
  const crowdRef = useRef<CrowdInput | null>(crowd);
  useLayoutEffect(() => {
    inputRef.current = input;
    fxRef.current = fx;
    crowdRef.current = crowd;
  }, [input, fx, crowd]);
  const insetsRef = useRef<SceneInsets>(insets);
  useLayoutEffect(() => {
    insetsRef.current = insets;
  }, [insets]);
  const speedRef = useRef<HTMLDivElement>(null);
  const overlays = useMemo(() => ({ speed: speedRef }), []);

  // The players' cut-outs: DOM avatar art the scene positions every frame.
  const [cutouts] = useState(createCutoutRegistry);
  const scored = score?.player;
  const conceded = score?.opponent;
  const goals = useMemo<[number, number] | undefined>(() => (scored === undefined || conceded === undefined ? undefined : [scored, conceded]), [scored, conceded]);
  const customizations = useMemo(
    () => (swapSides ? { player: opponent.avatarCustomization, opponent: player.avatarCustomization } : { player: player.avatarCustomization, opponent: opponent.avatarCustomization }),
    [player.avatarCustomization, opponent.avatarCustomization, swapSides],
  );
  // (By slot: a swapped shootout view has them the other way round.)
  const words = useMemo((): SceneWords => {
    const [here, there] = swapSides ? [opponent.name, player.name] : [player.name, opponent.name];
    return { names: { player: here, opponent: there }, score: scored === undefined || conceded === undefined ? null : swapSides ? { player: conceded, opponent: scored } : { player: scored, opponent: conceded } };
  }, [player.name, opponent.name, scored, conceded, swapSides]);
  const kits = useMemo(() => ({ player: shirtColor(customizations.player), opponent: shirtColor(customizations.opponent) }), [customizations]);
  const playerPlate = useRef<HTMLDivElement>(null);
  const opponentPlate = useRef<HTMLDivElement>(null);
  const plates = useMemo(() => ({ player: playerPlate, opponent: opponentPlate }), []);
  const playerAnchor = useRef<HTMLDivElement>(null);
  const opponentAnchor = useRef<HTMLDivElement>(null);
  const anchors = useMemo(() => ({ player: playerAnchor, opponent: opponentAnchor }), []);
  const slotSeat = (slot: ZoneSide): ZoneSide => (swapSides ? (slot === 'player' ? 'opponent' : 'player') : slot);

  const wrapRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(true);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [webgl, failed]);

  if (webgl === false || failed) return <>{fallback}</>;

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 overflow-hidden"
      style={{ background: FRAME_BG }}
      data-zm-3d
      // Decorative: the duel banner and the result card say the same in words.
      aria-hidden
    >
      {webgl && ready && (
        <ZoneMatch3DScene input={inputRef} fx={fxRef} cutouts={cutouts} plates={plates} anchors={anchors} swapColors={swapSides} overlays={overlays} insets={insetsRef} visible={visibleRef} onFailure={onFailure} clock={clock} teams={teams} crowd={crowdRef} stadium={stadium} score={goals} words={words} kits={kits} />
      )}
      {/* Speed lines for a sprint or a break; the scene sets their opacity. */}
      <div
        ref={speedRef}
        className="pointer-events-none absolute inset-0 z-[4] opacity-0"
        style={{
          background: 'repeating-conic-gradient(from 3deg at 50% 50%, transparent 0deg 5deg, rgba(255,255,255,0.5) 5deg 5.6deg, transparent 5.6deg 11deg)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 42%, black 80%)',
          maskImage: 'radial-gradient(ellipse at center, transparent 42%, black 80%)',
        }}
      />
      {fx.moment?.card === 'muddy-pitch' && <MudSplat key={fx.moment.id} />}
      {underlay && <div className="pointer-events-none absolute inset-0 z-[2]">{underlay}</div>}
      {webgl && <CutoutLayer registry={cutouts} customizations={customizations} names={words.names} />}
      <div className="transition-opacity duration-300" style={{ opacity: showPlates ? 1 : 0 }}>
        <Nameplate side={slotSeat('player')} seat={swapSides ? opponent : player} plateRef={playerPlate} mark={fx.reason?.marks[slotSeat('player')] ?? null} markKey={`m-${fx.duelNo}`} booked={fx.booked.includes(slotSeat('player'))} said={said?.[slotSeat('player')]} />
        <Nameplate side={slotSeat('opponent')} seat={swapSides ? player : opponent} plateRef={opponentPlate} mark={fx.reason?.marks[slotSeat('opponent')] ?? null} markKey={`m-${fx.duelNo}`} booked={fx.booked.includes(slotSeat('opponent'))} said={said?.[slotSeat('opponent')]} />
      </div>
      {/* Each player's body on screen (the scene keeps these on them): score flights land here. */}
      <div ref={playerAnchor} className="pointer-events-none absolute left-0 top-0 z-10 size-px" data-pitch-avatar={slotSeat('player')} />
      <div ref={opponentAnchor} className="pointer-events-none absolute left-0 top-0 z-10 size-px" data-pitch-avatar={slotSeat('opponent')} />
      {/* A soft vignette; the reason line and the result title are the match screen's overlays. */}
      <div className="pointer-events-none absolute inset-0" />
    </div>
  );
}
