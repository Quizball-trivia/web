'use client';

/**
 * Dev (/dev/match-intro): every online game's way into a match, played through with invented players: the game's own
 * search screen, its found moment, then Showdown v2 (design A, Panorama) for all of them. Shown side by side on a
 * desktop screen and a phone (each a real viewport in a frame), or full size. Each frame is this page with `?embed=1`
 * running the sequence itself, so the screens see their real width and height.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { Auction2SearchDemo } from '@/features/auction2/components/Auction2Search';
import { FOOTBALL_GRID_COPY, SearchScreen } from '@/features/football-grid/FootballGridFlowScreen';
import type { Flair } from '@/features/flair/api';
import { OnlineQueueView } from '@/features/online-kit/OnlineQueueScreen';
import { onlineBrand } from '@/features/online-kit/onlineBrands';
import { onlineCopy } from '@/features/online-kit/copy';
import { ONLINE_GAMES } from '@/features/online-kit/onlineGames';
import { PRESETS, infoOf, loadoutOf, type SideSetup } from '@/features/showdown/ShowdownLab';
import { ShowdownV2 } from '@/features/showdown/ShowdownV2';
import { SearchStadium3D } from '@/features/zone-match/search/SearchStadium3D';
import type { FutSeat } from '@/features/zone-match/ZoneMatchFutCard';
import { HELPLINES } from '@/features/zone-match/zoneMatch.cards';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';

type Kind = 'kit' | 'ttt' | 'quiz' | 'auction';
interface IntroGame { id: string; name: string; kind: Kind }

const KIT_NAMES: Record<string, string> = {
  tenable: 'Tenable', shared_player: 'Played for Both', draft: 'Football Draft', aproximado: 'Closest Wins', dato_falso: 'Odd One Out',
  name_chain: 'Name Chain', conexiones: 'Connections', football_race: 'Horserace', pistas: 'Clues', ultimo: 'Último',
  buscaminas: 'Minesweeper', minuto: 'What Minute?', countdown: 'Countdown', career_path: 'Career Path', darts501: 'Darts 501',
};

export const INTRO_GAMES: readonly IntroGame[] = [
  { id: 'zone_match', name: 'Quiz Match', kind: 'quiz' },
  { id: 'football_grid', name: 'Tic Tac Toe', kind: 'ttt' },
  ...ONLINE_GAMES.map((g) => ({ id: g.id, name: KIT_NAMES[g.id] ?? g.id, kind: 'kit' as const })),
  { id: 'auction', name: 'Auction', kind: 'auction' },
];

type Step = 'search' | 'found' | 'showdown' | 'end';
const STEPS: readonly Step[] = ['search', 'found', 'showdown', 'end'];
const STEP_LABEL: Record<Step, string> = { search: 'Search', found: 'Found', showdown: 'Showdown', end: 'Match starts' };
/** As the live screens hold them: the online kit's found moment is 2.4 s, Showdown v2 calls onComplete at 5 s. */
const FOUND_MS = 2400;
const END_MS = 1400;

/** The found seats wear a frame, as Season 3 sends them. */
const YOU_FLAIR: Flair = { frame: { item: 'frame_chalk', kind: 'store', stamp: null }, title: null, pins: [] };
const OPP_FLAIR: Flair = { frame: { item: 'frame_kit_georgia', kind: 'store', stamp: null }, title: null, pins: [] };

const gameById = (id: string | null) => INTRO_GAMES.find((g) => g.id === id) ?? INTRO_GAMES[0]!;
const presetById = (id: string | null) => PRESETS.find((p) => p.id === id) ?? PRESETS[1]!;
const stepOf = (v: string | null): Step => (STEPS as readonly string[]).includes(v ?? '') ? (v as Step) : 'search';
const formOf = (s: SideSetup) => s.form.split('').filter((c): c is 'W' | 'L' | 'D' => c === 'W' || c === 'L' || c === 'D');

export function MatchIntroLab() {
  const q = useSearchParams();
  return q.get('embed') === '1' ? <Embed /> : <Lab />;
}

/* ── one viewport: the sequence ──────────────────────────────────────── */

function Embed() {
  const q = useSearchParams();
  const tour = q.get('play') === 'tour';
  const auto = q.get('play') !== 'hold';
  const searchMs = Math.max(800, Number(q.get('search')) || 3500);
  const preset = presetById(q.get('preset'));
  const bot = q.get('opp') === 'bot';
  const [gameIndex, setGameIndex] = useState(() => INTRO_GAMES.indexOf(gameById(q.get('game'))));
  const game = INTRO_GAMES[gameIndex]!;
  const [step, setStep] = useState<Step>(() => stepOf(q.get('step')));
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    window.parent?.postMessage({ type: 'match-intro', game: game.id, step }, window.location.origin);
  }, [game.id, step]);

  const next = useCallback(() => {
    setStep((cur) => {
      if (cur === 'search') return game.kind === 'auction' ? 'showdown' : 'found';
      if (cur === 'found') return 'showdown';
      if (cur === 'showdown') return 'end';
      return cur;
    });
  }, [game.kind]);

  useEffect(() => {
    if (!auto) return;
    // Showdown v2 moves on by itself (onComplete).
    const ms = step === 'search' ? searchMs : step === 'found' ? FOUND_MS : step === 'end' ? END_MS : null;
    if (ms === null) return;
    const id = window.setTimeout(() => {
      if (step !== 'end') return next();
      if (!tour) return;
      setGameIndex((i) => (i + 1) % INTRO_GAMES.length);
      setStep('search');
      setStartedAt(Date.now());
    }, ms);
    return () => window.clearTimeout(id);
  }, [auto, step, searchMs, next, tour]);

  const mode = `${game.name} · Ranked`;
  const you = useMemo(() => ({ info: infoOf(preset.setup.you, 'you', true, game.name), loadout: loadoutOf(preset.setup.you, game.name) }), [preset, game.name]);
  const opp = useMemo(() => ({ info: { ...infoOf(preset.setup.opp, 'opp', true, game.name), isAi: bot }, loadout: loadoutOf(preset.setup.opp, game.name) }), [preset, game.name, bot]);
  const onShowdownDone = useCallback(() => { if (auto) next(); }, [auto, next]);

  if (step === 'showdown') {
    return (
      <ShowdownV2
        key={`${game.id}-${startedAt}`}
        design="a"
        playerUsername={preset.setup.you.name}
        playerAvatar="avatar-1"
        opponentUsername={preset.setup.opp.name}
        opponentAvatar="avatar-2"
        matchType="ranked"
        onComplete={onShowdownDone}
        playerInfo={you.info}
        opponentInfo={opp.info}
        playerLoadout={you.loadout}
        opponentLoadout={opp.loadout}
        gameMode={mode}
      />
    );
  }
  if (step === 'end') return <MatchStarts name={game.name} />;
  return <SearchFor game={game} found={step === 'found'} startedAt={startedAt} you={preset.setup.you} opp={preset.setup.opp} youLook={you.info.avatarCustomization} oppLook={opp.info.avatarCustomization} />;
}

/** The game's own search screen; `found` is its found moment (the same screen, so its own reveal plays). */
function SearchFor({ game, found, startedAt, you, opp, youLook, oppLook }: {
  game: IntroGame; found: boolean; startedAt: number; you: SideSetup; opp: SideSetup; youLook: AvatarCustomization; oppLook: AvatarCustomization;
}) {
  const { locale } = useLocale();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (found) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [found]);

  if (game.kind === 'auction') return <Auction2SearchDemo selfAvatarCustomization={youLook} />;
  if (game.kind === 'ttt') {
    return (
      <SearchScreen playerName={you.name} avatar="avatar-1" customization={youLook} status={found ? 'matched' : 'searching'}
        opponent={found ? { id: 'opp', username: opp.name, avatarUrl: null, avatarCustomization: oppLook } : null}
        queuedAt={new Date(startedAt).toISOString()} onCancel={() => undefined} copy={FOOTBALL_GRID_COPY[locale as keyof typeof FOOTBALL_GRID_COPY] ?? FOOTBALL_GRID_COPY.en} />
    );
  }
  if (game.kind === 'quiz') {
    const seat = (s: SideSetup, look: AvatarCustomization): FutSeat => ({ name: s.name, avatarCustomization: look, rankPoints: s.rp, form: formOf(s), clubId: null, flair: null, ballId: s.ball });
    return <SearchStadium3D self={seat(you, youLook)} deck={[...HELPLINES]} startedAt={startedAt} opponent={found ? seat(opp, oppLook) : null} onCancel={() => undefined} />;
  }
  const c = onlineCopy(locale);
  return (
    <OnlineQueueView
      gameId={game.id}
      brand={onlineBrand(game.id, locale)}
      phase={found ? 'found' : 'searching'}
      headline={found ? c.found : c.searching}
      elapsedMs={found ? null : now - startedAt}
      me={{ label: c.you, sub: you.name, customization: youLook, ballId: you.ball, flair: YOU_FLAIR }}
      opponent={found ? { name: opp.name, customization: oppLook, flair: OPP_FLAIR } : null}
      onExit={() => undefined}
      onCancel={() => undefined}
    />
  );
}

/** Where the live flow opens the match (the room, the board). */
function MatchStarts({ name }: { name: string }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-2 bg-surface-page font-poppins text-white">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">{name}</p>
      <p className="text-2xl font-black uppercase">Match starts</p>
    </div>
  );
}

/* ── the lab: controls + frames ──────────────────────────────────────── */

type View = 'both' | 'phone' | 'desktop' | 'full';
const PHONE = { w: 390, h: 844 };
const DESKTOP = { w: 1440, h: 900 };
type Play = 'game' | 'tour' | 'hold';

function Lab() {
  const q = useSearchParams();
  const [game, setGame] = useState(() => gameById(q.get('game')).id);
  const [preset, setPreset] = useState(() => presetById(q.get('preset')).id);
  const [opp, setOpp] = useState<'player' | 'bot'>(() => (q.get('opp') === 'bot' ? 'bot' : 'player'));
  const [play, setPlay] = useState<Play>(() => (q.get('play') === 'tour' ? 'tour' : q.get('play') === 'hold' ? 'hold' : 'game'));
  const [step, setStep] = useState<Step>(() => stepOf(q.get('step')));
  const [searchS, setSearchS] = useState(() => Number(q.get('search')) / 1000 || 3.5);
  // A narrow window (a real phone): the screens full size, no frames.
  const [view, setView] = useState<View>(() => (q.get('view') as View) || (window.innerWidth < 900 ? 'full' : 'both'));
  const [run, setRun] = useState(0);
  const [now, setNow] = useState<{ game: string; step: Step } | null>(null);
  const [more, setMore] = useState(false);

  const params = useMemo(() => {
    const p = new URLSearchParams({ game, preset, opp, play, step: play === 'hold' ? step : 'search', search: String(Math.round(searchS * 1000)) });
    return p;
  }, [game, preset, opp, play, step, searchS]);
  useEffect(() => {
    const p = new URLSearchParams(params);
    p.set('view', view);
    window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}`);
  }, [params, view]);
  const src = `/dev/match-intro?embed=1&${params.toString()}&run=${run}`;

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== 'match-intro') return;
      setNow({ game: e.data.game, step: e.data.step });
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);

  const pick = (id: string) => { setGame(id); setRun((r) => r + 1); };
  const shown = now ? gameById(now.game) : gameById(game);
  const narrow = useNarrow();
  const again = () => setRun((r) => r + 1);
  // One choice for what plays: the whole game, all games one after another, or one step held.
  const show = play === 'hold' ? step : play;
  const setShow = (v: string) => {
    if (v === 'game' || v === 'tour') setPlay(v);
    else { setPlay('hold'); setStep(stepOf(v)); }
    again();
  };
  const showOptions = [['game', 'Play game'], ['tour', 'All games'], ...STEPS.map((st) => [st, `Hold: ${STEP_LABEL[st]}`])] as const;
  const replay = (
    <button type="button" onClick={again} aria-label="Replay" className="flex h-8 shrink-0 items-center gap-1 rounded-[8px] bg-brand-yellow px-2.5 text-[11px] font-black uppercase text-surface-page">
      {play === 'hold' ? <Pause className="size-3.5" /> : run ? <RotateCcw className="size-3.5" /> : <Play className="size-3.5" />}{!narrow && ' Replay'}
    </button>
  );
  const presetSelect = (
    <select value={preset} onChange={(e) => { setPreset(e.target.value); again(); }} className={cn(field, 'min-w-0')}>
      {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
  const oppSeg = <Seg value={opp} onChange={(v) => { setOpp(v); again(); }} options={['player', 'bot'] as const} labels={{ player: 'vs player', bot: 'vs bot' }} />;
  const searchSelect = play !== 'hold' && (
    <label className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-white/60">
      Search
      <select value={searchS} onChange={(e) => { setSearchS(Number(e.target.value)); again(); }} className={field}>
        {[1.5, 3.5, 6, 12].map((sec) => <option key={sec} value={sec}>{sec}s</option>)}
      </select>
    </label>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-road-deep font-poppins text-white">
      {narrow ? (
        // A real phone: one row of controls, the rest behind "more"; the screen gets the height.
        <div className="z-20 flex flex-col gap-1.5 border-b border-white/10 px-2 py-1.5">
          <div className="flex items-center gap-1.5">
            <select value={game} onChange={(e) => pick(e.target.value)} className={cn(field, 'min-w-0 flex-1')} aria-label="Game">
              {INTRO_GAMES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <select value={show} onChange={(e) => setShow(e.target.value)} className={cn(field, 'min-w-0 flex-1')} aria-label="What plays">
              {showOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {replay}
            <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} aria-label="More settings"
              className={cn('flex size-8 shrink-0 items-center justify-center rounded-[8px]', more ? 'bg-white text-surface-page' : 'bg-white/[0.08]')}>
              <SlidersHorizontal className="size-4" />
            </button>
          </div>
          {more && (
            <div className="flex flex-wrap items-center gap-1.5">
              {presetSelect}{oppSeg}{searchSelect}
              <Seg value={view} onChange={setView} options={['full', 'phone', 'both'] as const} labels={{ full: 'Full', phone: 'Phone', both: 'Both' }} />
            </div>
          )}
          {play === 'tour' && <span className="text-[10px] font-bold text-white/50" data-now>{shown.name} · {STEP_LABEL[now?.step ?? step]}</span>}
        </div>
      ) : (
        <div className="z-20 flex flex-col gap-2 border-b border-white/10 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black uppercase tracking-wide">Match intro</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/80" data-now>
              {shown.name} · {STEP_LABEL[now?.step ?? step]}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <Seg value={play} onChange={(v) => { setPlay(v); again(); }} options={['game', 'tour', 'hold'] as const} labels={{ game: 'Play game', tour: 'All games', hold: 'Hold step' }} />
              {play === 'hold' && <Seg value={step} onChange={(v) => { setStep(v); again(); }} options={STEPS} labels={STEP_LABEL} />}
              <Seg value={view} onChange={setView} options={['both', 'desktop', 'phone', 'full'] as const} labels={{ both: 'Both', desktop: 'Web', phone: 'Phone', full: 'Full' }} />
              {presetSelect}{oppSeg}{searchSelect}{replay}
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {INTRO_GAMES.map((g) => (
              <button key={g.id} type="button" onClick={() => pick(g.id)} aria-pressed={g.id === game}
                className={cn('shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors', g.id === game ? 'bg-white text-surface-page' : 'bg-white/[0.07] text-white/70 hover:text-white', now?.game === g.id && g.id !== game && 'ring-1 ring-brand-yellow')}>
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1">
        {view === 'full' ? <iframe key={src} src={src} title="Match intro" className="size-full border-0" /> : <Frames view={view} src={src} />}
      </div>
    </div>
  );
}

const field = 'h-8 rounded-[8px] bg-white/[0.08] px-2 text-[11px] font-bold text-white';

/** Narrower than a tablet: the controls fold into one row. */
function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.innerWidth < 700);
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 700);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return narrow;
}

/** The desktop and/or phone frames, scaled to fit the space under the controls. */
function Frames({ view, src }: { view: View; src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const showDesk = view !== 'phone';
  const showPhone = view !== 'desktop';
  const gap = 24;
  const phoneW = PHONE.w + 24;
  const phoneH = PHONE.h + 24;
  let deskScale = 0;
  let phoneScale = 0;
  if (box) {
    const h = box.h - 16;
    if (showDesk && showPhone) {
      // Same height for both; widths share the row.
      const s = Math.min(h / DESKTOP.h, (box.w - gap - 32) / (DESKTOP.w + phoneW * (DESKTOP.h / phoneH)));
      deskScale = s;
      phoneScale = (DESKTOP.h * s) / phoneH;
    } else if (showDesk) deskScale = Math.min(h / DESKTOP.h, (box.w - 32) / DESKTOP.w);
    else phoneScale = Math.min(1, h / phoneH, (box.w - 32) / phoneW);
  }
  return (
    <div ref={ref} className="flex h-full items-start justify-center gap-6 p-2">
      {box && showDesk && (
        <Scaled w={DESKTOP.w} h={DESKTOP.h} scale={deskScale} label={`Web ${DESKTOP.w}×${DESKTOP.h}`}>
          <iframe key={src} src={src} title="Web" className="size-full rounded-[10px] border-0" />
        </Scaled>
      )}
      {box && showPhone && (
        <Scaled w={phoneW} h={phoneH} scale={phoneScale} label={`Phone ${PHONE.w}×${PHONE.h}`}>
          <div className="size-full rounded-[44px] border-[12px] border-black bg-black shadow-[0_0_0_2px_rgba(255,255,255,0.12)]">
            <iframe key={src} src={src} title="Phone" className="size-full rounded-[32px] border-0" />
          </div>
        </Scaled>
      )}
    </div>
  );
}

function Scaled({ w, h, scale, label, children }: { w: number; h: number; scale: number; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div style={{ width: w * scale, height: h * scale }}>
        <div className="origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>{children}</div>
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">{label}</span>
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange, labels }: { value: T; options: readonly T[]; onChange: (v: T) => void; labels?: Partial<Record<T, string>> }) {
  return (
    <div className="flex rounded-[8px] bg-white/[0.07] p-0.5">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o}
          className={cn('h-7 rounded-[6px] px-2 text-[10.5px] font-extrabold uppercase tracking-wide transition-colors', value === o ? 'bg-white text-surface-page' : 'text-white/55 hover:text-white')}>
          {labels?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}
