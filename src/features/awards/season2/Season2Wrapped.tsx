'use client';

/**
 * "Season 2 Wrapped" (owner 10 Dec): the first visit after the season closes plays the player's season back as a story —
 * full-screen slides, one fact each (days, games, favourites, streak, habits, the rival, the biggest day, a
 * personality) — then hands over to the rewards (badge, frame, medals, cups, Awards Night). Tap right / left to move,
 * slides also move on by themselves; a sound bed and short cues from the game's own sound files, with a mute switch.
 * Flat colour blocks and big type (owner rule: no glows, no chunky 3D).
 */

import { useSeasonText, type SeasonText } from './copy';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { CountryFlag } from '@/components/CountryFlag';
import { tierLabel } from '@/features/flair/catalog';
import type { AvatarCustomization } from '@/types/game';
import { GOLD, GOLD_LIGHT, NAVY, NAVY_2, Season2Badge } from './art';
import { Emblem } from './emblems';
import { awardsOf, type S2Pack, type S2Player, type S2Wrapped } from './pack';

/* ── sound: the game's own files, played on cue ──────────────────────── */

const SFX = {
  whistle: '/sounds/whistle.mp3',
  pass: '/sounds/pass.mp3',
  kick: '/sounds/kick.mp3',
  tick: '/sounds/correct_answer.mp3',
  star: '/sounds/draft/sign-star.mp3',
  glory: '/sounds/draft/glory.mp3',
  coins: '/sounds/draft/coins.mp3',
  unlock: '/sounds/mixkit-unlock-game-notification-253.wav',
  sign: '/sounds/draft/sign.mp3',
  cheer: '/sounds/final-third/goal-cheer.mp3',
  win: '/sounds/draft/match-win.mp3',
} as const;
export type Sfx = keyof typeof SFX;
const BED = '/sounds/gameplay_soundtrack.m4a';
const MUTE_KEY = 'quizball:wrapped-muted';

export function useWrappedSound() {
  const [muted, setMuted] = useState(() => {
    try {
      return window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const bed = useRef<HTMLAudioElement | null>(null);
  const cache = useRef(new Map<Sfx, HTMLAudioElement>());
  const play = useCallback(
    (name: Sfx, volume = 0.7) => {
      if (muted) return;
      let a = cache.current.get(name);
      if (!a) {
        a = new Audio(SFX[name]);
        cache.current.set(name, a);
      }
      a.volume = volume;
      a.currentTime = 0;
      void a.play().catch(() => undefined);
    },
    [muted],
  );
  const startBed = useCallback(() => {
    if (muted) return;
    if (!bed.current) {
      bed.current = new Audio(BED);
      bed.current.loop = true;
      bed.current.volume = 0.16;
    }
    void bed.current.play().catch(() => undefined);
  }, [muted]);
  const toggle = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      try {
        window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (next) bed.current?.pause();
      else void bed.current?.play().catch(() => undefined);
      return next;
    });
  }, []);
  useEffect(() => () => bed.current?.pause(), []);
  return { muted, play, startBed, toggle };
}

/* ── little helpers ──────────────────────────────────────────────────── */

/**
 * Copy rules (owner 10 Dec): every number is real, and none of them may look thin. Comparisons are against every
 * Season 2 player and shown only when they flatter (top 10 % or better); no "No. n of N"; a fact that would look
 * thin for this player is left out, not softened.
 */
const BEAT_MIN = 90;
/** Below these a "more than 99 %" reads as unbelievable to the player (owner 10 Dec), so it is left out. */
const BEAT_MIN_DAYS = 60;
const BEAT_MIN_PLAYS = 1000;
/** "More than 98 % of Season 2 players", from their top-x % (null when it would not flatter). */
const beats = (T: SeasonText, topPct: number | null | undefined) => {
  if (topPct == null) return null;
  const beat = Math.min(99, Math.floor(100 - topPct));
  return beat >= BEAT_MIN ? T.pct(beat) : null;
};
/** "21,000+": the season's players, rounded down. */
const playersText = (T: SeasonText, n: number) => `${T.num(Math.floor(n / 1000) * 1000)}+`;
/** "About 4 days a week": their days, without comparing them to anyone. */
const perWeek = (T: SeasonText, days: number, total: number) => {
  if (days >= total) return T.c.wrapped.everyDay;
  const x = (days / total) * 7;
  if (x >= 6.5) return T.c.wrapped.almostEveryDay;
  if (x < 0.75) return null;
  const n = Math.round(x);
  return n <= 1 ? T.c.wrapped.oncePerWeek : T.f(T.c.wrapped.perWeek, { n });
};
const GAME_EMBLEM: Record<string, string> = {
  'Kick Off': 'quiz-match', 'Tic Tac Toe': 'tic-tac-toe', Auction: 'auction', Tenable: 'tenable', 'Football Draft': 'football-draft',
  'Played for Both': 'played-for-both', Minesweeper: 'minesweeper', 'What Minute?': 'what-minute', 'Darts 501': 'darts-501', 'Name Chain': 'name-chain',
  'Closest Wins': 'closest-wins', Clues: 'clues', Codenames: 'codenames', 'Dato falso': 'dato-falso', Connections: 'connections', Horserace: 'horserace',
  Último: 'ultimo', 'Guess the Goal': 'guess-the-goal',
};
const KEY_EMBLEM: Record<string, string> = {
  quiz_match: 'quiz-match', tic_tac_toe: 'tic-tac-toe', auction: 'auction', tenable: 'tenable', draft: 'football-draft', shared_player: 'played-for-both',
  buscaminas: 'minesweeper', minuto: 'what-minute', darts501: 'darts-501', name_chain: 'name-chain', aproximado: 'closest-wins', pistas: 'clues',
  codenames: 'codenames', dato_falso: 'dato-falso', conexiones: 'connections', football_race: 'horserace', ultimo: 'ultimo', guess_the_goal: 'guess-the-goal',
};
const emblemOf = (game: string) => KEY_EMBLEM[game] ?? GAME_EMBLEM[game] ?? 'daily-classics';

/** Counts up to `to` once shown (reduced motion: the number at once). */
function CountUp({ to, ms = 1400, delay = 250, onEnd }: { to: number; ms?: number; delay?: number; onEnd?: () => void }) {
  const T = useSeasonText();
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const end = useRef(onEnd);
  useEffect(() => void (end.current = onEnd));
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else end.current?.();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay, reduce]);
  return <>{T.num(v)}</>;
}

/** The player's personality for the season, from how they played (its words: copy personas). */
export type PersonaId = keyof SeasonText['c']['personas'];
export function personaOf(w: S2Wrapped): { id: PersonaId; emblem: string; color: string; params: Record<string, string | number> } {
  const share = w.top[0] ? w.top[0].plays / Math.max(1, w.plays) : 0;
  const winRate = w.qm?.matches ? (w.qm.wins ?? 0) / w.qm.matches : 0;
  if (w.days.length >= 120) return { id: 'everPresent', emblem: 'calendar', color: '#0E9A97', params: {} };
  if ((w.qm?.matches ?? 0) >= 300 && winRate >= 0.8) return { id: 'finisher', emblem: 'lightning', color: '#E0457B', params: {} };
  if (w.favHour != null && w.favHour >= 0 && w.favHour <= 5) return { id: 'nightOwl', emblem: 'moon', color: '#273A8C', params: {} };
  if (w.favHour != null && w.favHour >= 6 && w.favHour <= 9) return { id: 'earlyBird', emblem: 'sunrise', color: '#F07B2E', params: {} };
  if (w.games >= 25) return { id: 'explorer', emblem: 'compass', color: '#1F9D55', params: { n: w.games } };
  if (share >= 0.6 && w.top[0]) return { id: 'specialist', emblem: emblemOf(w.top[0].key ?? w.top[0].game), color: '#7A4CD9', params: { game: w.top[0].key ?? w.top[0].game } };
  if (w.streak.len >= 30) return { id: 'grinder', emblem: 'star', color: '#D93A3A', params: { n: w.streak.len } };
  return { id: 'regular', emblem: 'star', color: '#1645FF', params: {} };
}
/** The persona's name and line in the player's language. */
export function personaText(T: SeasonText, p: ReturnType<typeof personaOf>): { name: string; line: string } {
  const words = T.c.personas[p.id];
  const params = { ...p.params, ...(typeof p.params.game === 'string' ? { game: T.game(p.params.game) } : {}), ...(typeof p.params.n === 'number' ? { n: T.num(p.params.n) } : {}) };
  return { name: words.name, line: T.f(words.line, params) };
}

/* ── the slides ──────────────────────────────────────────────────────── */

interface Slide {
  id: string;
  bg: string;
  ink?: string;
  /** ms on screen before moving on by itself. */
  ms: number;
  sfx?: Sfx;
  body: (ctx: { play: (s: Sfx, v?: number) => void }) => ReactNode;
}

function Kicker({ children, ink }: { children: ReactNode; ink?: string }) {
  return <div className="text-[12px] font-black uppercase tracking-[0.28em]" style={{ color: ink ?? GOLD_LIGHT }}>{children}</div>;
}
function Big({ children }: { children: ReactNode }) {
  // Long words (other languages) wrap anywhere rather than run off the screen.
  return <div className="mt-2 max-w-full font-poppins text-[clamp(40px,14vw,64px)] font-black leading-[0.95] tracking-tight [overflow-wrap:anywhere] [hyphens:auto] sm:text-[88px]">{children}</div>;
}
function Line({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`mt-3 max-w-sm text-[17px] font-semibold leading-snug sm:text-[19px] ${className ?? ''}`}>{children}</p>;
}
const rise = (delay = 0) => ({ initial: { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { delay, type: 'spring' as const, stiffness: 240, damping: 24 } });

function Heatmap({ days, total }: { days: number[]; total: number }) {
  const set = new Set(days);
  return (
    <div className="mt-6 grid w-full max-w-[340px] grid-cols-[repeat(13,1fr)] gap-[3px]" aria-label={`${days.length} of ${total} days`} data-wrapped-heatmap>
      {Array.from({ length: total }, (_, i) => (
        <motion.span
          key={i}
          className="aspect-square rounded-[3px]"
          style={{ background: set.has(i) ? '#FFFFFF' : 'rgba(255,255,255,0.14)' }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5 + i * 0.008, type: 'spring', stiffness: 500, damping: 22 }}
        />
      ))}
    </div>
  );
}

function Avatar({ look, size = 72 }: { look: AvatarCustomization | null | undefined; size?: number }) {
  return (
    <span className="block overflow-hidden rounded-full" style={{ width: size, height: size, background: NAVY, border: `3px solid ${GOLD}` }}>
      <AvatarDisplay customization={look ?? { skin: 'skin_male_white', hair: 'hair_boy_basic', jersey: 'jersey_blue' }} size="lg" className="!size-full" />
    </span>
  );
}

/** Below these the slide is left out: a "biggest rival" met 3 times, or a "biggest day" of 4 games, reads as an empty game. */
const RIVAL_MIN = 5;
const BIG_DAY_MIN = 10;

function slidesFor(p: S2Player, w: S2Wrapped, pack: S2Pack, T: SeasonText): Slide[] {
  const total = pack.seasonDays ?? 143;
  const W = T.c.wrapped;
  const season = pack.season ?? 2;
  const persona = personaOf(w);
  const personaWords = personaText(T, persona);
  const s: Slide[] = [
    {
      id: 'intro', bg: NAVY, ms: 4200, sfx: 'whistle',
      body: () => (
        <>
          <motion.div initial={{ scale: 0.3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
            <Season2Badge size={120} />
          </motion.div>
          <motion.div {...rise(0.35)}><Kicker>{W.fullTime}</Kicker></motion.div>
          <motion.div {...rise(0.5)}><Big>{T.f(W.introTitle, { season })}</Big></motion.div>
          <motion.div {...rise(0.8)}><Line className="text-white/70">{T.f(W.introLine, { days: T.num(total), players: playersText(T, pack.totals.members), nick: p.nick })}</Line></motion.div>
        </>
      ),
    },
    {
      id: 'days', bg: '#1645FF', ms: 5200, sfx: 'pass',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{W.showedUp}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><CountUp to={w.days.length} /> <span className="text-[34px] sm:text-[44px]">{T.f(W.ofDays, { total: T.num(total) })}</span></Big></motion.div>
          <Heatmap days={w.days} total={total} />
          {perWeek(T, w.days.length, total) && <motion.div {...rise(1.8)}><Line>{perWeek(T, w.days.length, total)}{w.days.length >= BEAT_MIN_DAYS && beats(T, w.topDaysPct) ? <> {T.f(W.moreDays, { pct: beats(T, w.topDaysPct), season })}</> : null}</Line></motion.div>}
        </>
      ),
    },
    {
      id: 'plays', bg: '#1F9D55', ms: 4800, sfx: 'coins',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{W.gamesPlayed}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><CountUp to={w.plays} ms={1700} /></Big></motion.div>
          <motion.div {...rise(1.2)}><Line>{T.f(W.acrossGames, { n: T.num(w.games) })}{w.plays >= BEAT_MIN_PLAYS && beats(T, w.topPlaysPct) ? <> {T.f(W.moreGames, { pct: beats(T, w.topPlaysPct), season })}</> : null}</Line></motion.div>
        </>
      ),
    },
  ];
  if (w.top.length) {
    const max = w.top[0].plays;
    s.push({
      id: 'top', bg: '#F07B2E', ms: 5600, sfx: 'kick',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{W.topGames}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><span className="text-[44px] sm:text-[60px]">{w.top[0].key ? T.game(w.top[0].key) : w.top[0].game}</span></Big></motion.div>
          <div className="mt-6 w-full max-w-sm space-y-2.5">
            {w.top.map((g, k) => (
              <motion.div key={g.game} className="flex items-center gap-2.5" {...rise(0.4 + k * 0.15)}>
                <span className="w-5 text-right text-lg font-black">{k + 1}</span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ background: NAVY }}><Emblem id={emblemOf(g.key ?? g.game)} className="size-[80%]" /></span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 text-left">
                  <span className="flex items-baseline justify-between gap-2 text-[13px] font-black">
                    <span className="truncate">{g.key ? T.game(g.key) : g.game}</span>
                    <span className="shrink-0 tabular-nums">{T.num(g.plays)}</span>
                  </span>
                  <span className="relative h-2.5 overflow-hidden rounded-full" style={{ background: 'rgba(0,0,0,0.2)' }}>
                    <motion.span className="absolute inset-y-0 left-0 rounded-full" style={{ background: '#FFFFFF' }} initial={{ width: 0 }} animate={{ width: `${Math.max(6, (g.plays / max) * 100)}%` }} transition={{ delay: 0.6 + k * 0.15, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} />
                  </span>
                </span>
              </motion.div>
            ))}
          </div>
        </>
      ),
    });
  }
  if (w.streak.len >= 5) {
    s.push({
      id: 'streak', bg: '#D93A3A', ms: 4600, sfx: 'star',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{W.longestStreak}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><CountUp to={w.streak.len} ms={1200} /> <span className="text-[34px] sm:text-[44px]">{W.daysInRow}</span></Big></motion.div>
          <motion.div className="mt-5 flex gap-1" {...rise(0.9)}>
            {Array.from({ length: Math.min(14, w.streak.len) }, (_, k) => (
              <motion.span key={k} className="h-7 w-3 rounded-sm" style={{ background: GOLD_LIGHT }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 1 + k * 0.05 }} />
            ))}
          </motion.div>
          <motion.div {...rise(1.4)}><Line>{T.f(W.streakLine, { from: T.day(w.streak.from), to: T.day(w.streak.to) })}</Line></motion.div>
        </>
      ),
    });
  }
  if (w.hours && w.hours >= 3) {
    const matches90 = Math.round((w.hours * 60) / 90);
    s.push({
      id: 'time', bg: '#7A4CD9', ms: 5000, sfx: 'tick',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{W.timeOnPitch}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><CountUp to={Math.round(w.hours ?? 0)} /> <span className="text-[34px] sm:text-[44px]">{W.hoursInMatches}</span></Big></motion.div>
          {matches90 >= 2 && <motion.div {...rise(1)}><Line>{T.f(W.fullMatches, { n: T.num(matches90) })}</Line></motion.div>}
          {w.favHour != null && (
            <motion.div {...rise(1.5)}>
              <Line className="text-white/85">{w.favDow ? T.f(W.kickoffTime, { hour: T.hour(w.favHour), day: T.weekday(w.favDow) }) : T.f(W.kickoffTimeOnly, { hour: T.hour(w.favHour) })}</Line>
            </motion.div>
          )}
        </>
      ),
    });
  }
  if (w.qm && (w.qm.matches ?? 0) >= 20) {
    const q = w.qm;
    s.push({
      id: 'brain', bg: '#0E9A97', ms: 5200, sfx: 'tick',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker ink="#FFFFFF">{T.game('quiz_match')}</Kicker></motion.div>
          <motion.div {...rise(0.15)}><Big><CountUp to={q.correct ?? 0} ms={1600} /> <span className="text-[34px] sm:text-[44px]">{W.rightAnswers}</span></Big></motion.div>
          <div className="mt-5 grid w-full max-w-sm grid-cols-3 gap-2">
            {[
              [W.goals, T.num(q.goals)],
              [W.wins, `${T.num(q.wins)} / ${T.num(q.matches)}`],
              [W.perAnswer, q.ms ? `${(q.ms / 1000).toLocaleString(T.locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s` : '–'],
            ].map(([l, v], k) => (
              <motion.div key={l} className="rounded-2xl p-3" style={{ background: 'rgba(0,0,0,0.2)' }} {...rise(0.9 + k * 0.15)}>
                <div className="text-[11px] font-bold uppercase tracking-wide text-white/70">{l}</div>
                <div className="mt-1 text-xl font-black tabular-nums">{v}</div>
              </motion.div>
            ))}
          </div>
        </>
      ),
    });
  }
  if (w.rival && w.rival.n >= RIVAL_MIN) {
    const r = w.rival;
    const them = pack.players[r.nick];
    const verdict = r.w > r.l ? W.upperHand : r.w < r.l ? W.betterOfYou : W.deadLevel;
    s.push({
      id: 'rival', bg: NAVY, ms: 5400, sfx: 'kick',
      body: () => (
        <>
          <motion.div {...rise()}><Kicker>{W.rival}</Kicker></motion.div>
          <div className="mt-6 flex items-center gap-5">
            <motion.div className="flex flex-col items-center gap-2" initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.2 }}>
              <Avatar look={p.look} size={84} />
              <span className="max-w-[110px] truncate text-sm font-black">{p.nick}</span>
              <span className="text-4xl font-black tabular-nums" style={{ color: GOLD_LIGHT }}>{r.w}</span>
            </motion.div>
            <motion.span className="text-2xl font-black text-white/50" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6, type: 'spring' }}>VS</motion.span>
            <motion.div className="flex flex-col items-center gap-2" initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.2 }}>
              <Avatar look={them?.look} size={84} />
              <span className="flex max-w-[120px] items-center gap-1 truncate text-sm font-black">
                {r.country && <span className="inline-block size-3.5 overflow-hidden rounded-full"><CountryFlag code={r.country.toLowerCase()} shape="1x1" className="!block !size-full" style={{ backgroundSize: 'cover' }} /></span>}
                {r.nick}
              </span>
              <span className="text-4xl font-black tabular-nums text-white/80">{r.l}</span>
            </motion.div>
          </div>
          <motion.div {...rise(1)}><Line>{T.f(W.rivalLine, { n: T.num(r.n) })} {verdict}</Line></motion.div>
        </>
      ),
    });
  }
  if (w.bigDay.plays >= BIG_DAY_MIN) s.push({
    id: 'bigday', bg: GOLD, ink: NAVY, ms: 4400, sfx: 'coins',
    body: () => (
      <>
        <motion.div {...rise()}><Kicker ink={NAVY}>{W.biggestDay}</Kicker></motion.div>
        <motion.div {...rise(0.15)}><Big>{T.day(w.bigDay.date)}</Big></motion.div>
        <motion.div {...rise(0.8)}><Line><b><CountUp to={w.bigDay.plays} delay={900} /></b> {W.gamesInDay}</Line></motion.div>
      </>
    ),
  });
  s.push({
    id: 'persona', bg: persona.color, ms: 5600, sfx: 'glory',
    body: () => (
      <>
        <motion.div {...rise()}><Kicker ink="#FFFFFF">{T.f(W.personality, { season })}</Kicker></motion.div>
        <motion.span className="mt-6 flex size-32 items-center justify-center rounded-full" style={{ background: NAVY, border: `5px solid ${GOLD}` }} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3, type: 'spring', stiffness: 180, damping: 13 }}>
          <Emblem id={persona.emblem} className="size-[78%]" />
        </motion.span>
        <motion.div {...rise(0.7)}><Big><span className="text-[46px] sm:text-[64px]">{personaWords.name}</span></Big></motion.div>
        <motion.div {...rise(1)}><Line>{personaWords.line}</Line></motion.div>
      </>
    ),
  });
  s.push({
    id: 'rewards', bg: NAVY, ms: 3600, sfx: 'cheer',
    body: () => (
      <>
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
          <Kicker>{W.andNow}</Kicker>
        </motion.div>
        <motion.div {...rise(0.3)}><Big><span style={{ color: GOLD_LIGHT }}>{W.yourRewards}</span></Big></motion.div>
        <motion.div {...rise(0.6)}><Line className="text-white/70">{awardsOf(pack, p.nick).wins.length ? W.silverware : T.f(W.everyoneGets, { season })}</Line></motion.div>
      </>
    ),
  });
  return s;
}

/* ── the story player ────────────────────────────────────────────────── */

/** Plays the Wrapped, then `rewards` (the badge, frame, medals, cups and Awards Night) with the same sound. */
export function Season2Wrapped({ pack, nick, onDone, rewards, replay = false }: { pack: S2Pack; nick: string; onDone: () => void; /** Watched again from the profile: the tap on Watch was the gesture, so no start screen. */ replay?: boolean; rewards: (sound: ReturnType<typeof useWrappedSound>, done: () => void) => ReactNode }) {
  const p = pack.players[nick];
  const w = p?.wrapped;
  const T = useSeasonText();
  const season = pack.season ?? 2;
  const slides = useMemo(() => (p && w ? slidesFor(p, w, pack, T) : []), [p, w, pack, T]);
  const sound = useWrappedSound();
  const [started, setStarted] = useState(replay);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (replay) sound.startBed();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'story' | 'rewards'>(slides.length ? 'story' : 'rewards');
  const reduce = useReducedMotion();
  const slide = slides[i];

  const go = useCallback((to: number) => {
    if (to >= slides.length) {
      setPhase('rewards');
      return;
    }
    setI(Math.max(0, to));
  }, [slides.length]);

  // A cue when each slide comes in, and the slide moves on by itself.
  useEffect(() => {
    if (!started || phase !== 'story' || !slide) return;
    if (slide.sfx) sound.play(slide.sfx, slide.sfx === 'whistle' || slide.sfx === 'cheer' ? 0.55 : 0.45);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per slide
  }, [started, phase, i]);
  // The slide moves on by itself unless paused (a pause control for the moving story; WCAG 2.2.2).
  useEffect(() => {
    if (!started || paused || phase !== 'story' || !slide) return;
    const id = window.setTimeout(() => go(i + 1), reduce ? slide.ms + 2000 : slide.ms);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per slide and pause change
  }, [started, paused, phase, i]);
  // A modal: focus moves into it when it opens.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { root.current?.focus(); }, []);

  if (!p) return null;
  if (phase === 'rewards') return <>{rewards(sound, onDone)}</>;

  return (
    <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.f(T.c.wrapped.brand, { season })} className="fixed inset-0 z-[95] flex select-none flex-col font-poppins outline-none" style={{ background: slide?.bg ?? NAVY, color: slide?.ink ?? '#FFFFFF', transition: 'background-color 0.45s' }} data-wrapped={slide?.id}>
      {/* Progress: one bar per slide; the current one fills over its time. */}
      <div className="relative z-10 flex gap-1 px-3 pt-3">
        {slides.map((sl, k) => (
          <span key={sl.id} className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.3)' }}>
            {k < i && <span className="block h-full w-full" style={{ background: slide?.ink ?? '#FFFFFF' }} />}
            {k === i && started && !paused && <motion.span key={`${i}-fill`} className="block h-full" style={{ background: slide?.ink ?? '#FFFFFF' }} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: (reduce ? sl.ms + 2000 : sl.ms) / 1000, ease: 'linear' }} />}
          </span>
        ))}
      </div>
      <div className="relative z-10 flex items-center justify-between px-3 pt-2">
        <div className="flex min-w-0 items-center gap-2 text-[12px] font-black uppercase tracking-wide opacity-80">
          <Season2Badge size={20} /> <span className="truncate">{T.f(T.c.wrapped.brand, { season })}</span>
        </div>
        <div className="flex gap-2">
          {started && (
            <button type="button" onClick={() => setPaused((v) => !v)} className="flex size-9 items-center justify-center rounded-full" style={{ background: 'rgba(0,0,0,0.2)' }} aria-label={paused ? T.c.wrapped.resume : T.c.wrapped.pause} aria-pressed={paused} data-wrapped-pause>
              {paused ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
            </button>
          )}
          <button type="button" onClick={sound.toggle} className="flex size-9 items-center justify-center rounded-full" style={{ background: 'rgba(0,0,0,0.2)' }} aria-label={sound.muted ? T.c.wrapped.unmute : T.c.wrapped.mute} data-wrapped-mute>
            {sound.muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
          <button type="button" onClick={() => setPhase('rewards')} className="flex h-9 items-center gap-1 rounded-full px-3 text-[12px] font-black uppercase" style={{ background: 'rgba(0,0,0,0.2)' }} data-wrapped-skip>
            {T.c.wrapped.rewards} <X className="size-3.5" />
          </button>
        </div>
      </div>
      {/* Tap left: back; tap right: next. */}
      <div className="absolute inset-0 z-0 flex" aria-hidden>
        <button type="button" aria-label={T.c.wrapped.previous} className="h-full w-[30%] focus-visible:outline-none" onClick={() => started && go(i - 1)} />
        <button type="button" aria-label={T.c.wrapped.nextSlide} className="h-full flex-1 focus-visible:outline-none" onClick={() => (started ? go(i + 1) : undefined)} data-wrapped-next />
      </div>
      <div className="pointer-events-none relative z-[1] flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
        {started ? (
          <AnimatePresence mode="wait">
            <motion.div key={slide.id} className="flex w-full flex-col items-center lg:origin-center lg:scale-[1.35]" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.3 }}>
              {slide.body({ play: sound.play })}
            </motion.div>
          </AnimatePresence>
        ) : (
          <motion.div className="pointer-events-auto flex flex-col items-center lg:origin-center lg:scale-[1.25]" {...rise()}>
            <Season2Badge size={110} />
            <Big><span className="text-[52px] sm:text-[72px]">{T.f(T.c.wrapped.overTitle, { season })}</span></Big>
            <Line className="text-white/70">{T.c.wrapped.overLine}</Line>
            <button
              type="button"
              onClick={() => {
                setStarted(true);
                sound.startBed();
              }}
              className="mt-8 h-14 w-64 rounded-2xl text-base font-black uppercase tracking-wide"
              style={{ background: GOLD, color: NAVY }}
              data-wrapped-start
            >
              {T.c.wrapped.letsGo}
            </button>
            <span className="mt-3 text-[12px] text-white/50">{T.c.wrapped.soundHint}</span>
          </motion.div>
        )}
      </div>
      <div className="pointer-events-none relative z-[1] pb-4 text-center text-[11px] font-bold opacity-50">{started ? T.c.wrapped.tap : null}</div>
      {/* The player's rank chip, small, bottom-left. */}
      {p.tier && started && (
        <div className="pointer-events-none absolute bottom-4 left-4 z-[1] rounded-full px-3 py-1 text-[11px] font-black uppercase" style={{ background: NAVY_2, color: GOLD_LIGHT }}>
          {tierLabel(p.tier)}
        </div>
      )}
    </div>
  );
}
