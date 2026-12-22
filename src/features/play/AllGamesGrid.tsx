"use client";

/**
 * Curated game sections for the Play page — two hand-picked, ordered rows
 * ("Daily Challenges" and "Play with coins") in a horizontal scroller, each an
 * artwork card reusing the /demos hub illustration (DemoModeArt). The order and
 * membership are owner-defined (see the slug arrays below); any mode not listed
 * is intentionally off the Play screen for now.
 *
 * Each row is ordered by the server (how many people play a game, how new it is, whether it is rising; see
 * playRanking.ts) and falls back to the hand-made order in playCatalog.ts. A game released in the last three
 * weeks wears a NEW ribbon and is listed under the New filter.
 *
 * A completed daily challenge shows a done state + an "unlocks in Hh Mm" timer and keeps its place. Auction and
 * Tic-Tac-Toe keep their own bespoke cards above these sections.
 */

import Image from "next/image";
import Link from "next/link";
import { trackPlayCardClicked } from "@/lib/analytics/game-events";
import { useCallback, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock3, Play, Search, User, Users, Wifi, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DemoModeArt } from "@/features/demos/DemoModeArt";
import { CARD_WIDTH, CardScroller } from "@/features/play/CardScroller";
import { type DemoModeCard, modeText } from "@/features/demos/demoModes";
import { useAllGameTexts, useGameTexts } from "@/features/demos/useGameTexts";
import type { DailyChallengeType } from "@/lib/domain/dailyChallenge";
import { useAuthStore } from "@/stores/auth.store";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { useLocale } from "@/contexts/LocaleContext";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import type { Locale } from "@/lib/i18n/messages";
import { PLAY_WITH_COINS_SLUGS } from "@/features/play/playCatalog";
import { usePlayOrder } from "@/features/play/PlayOrderProvider";
import {
  DAILY_CHALLENGE_MODES,
  MODAL_SLUGS,
  MODAL_WHEN_COMPLETED,
  PLAY_WITH_COINS_MODES,
  inOrder,
  matchesQuery,
  playCardHref,
  useDailyCompletion,
  useDailyResetCountdown,
  usePlayCardClick,
  useUnlockInLabel,
} from "@/features/play/playCards";
import { usePlayCardModals } from "@/features/play/PlayCardModals";
import { DailyDevResetButton } from "@/features/play/DailyDevResetButton";

/** Live matchmaking against a real opponent — the "online" badge (orange). */
const LIVE_ONLINE_SLUGS = new Set(["match", "auction", "mini-football-grid", "weekend-league"]);

/** Format badge: solo (yellow) / multiplayer with friends (green) / online (orange). */
type PlayFormat = "solo" | "multiplayer" | "online";
const FORMAT_LABEL: Record<PlayFormat, Record<string, string>> = {
  solo: { en: "Solo", ka: "სოლო", es: "Solo", tr: "Tek kişilik", ru: "Одиночная", pt: "Solo", de: "Solo", id: "Solo", ar: "فردي", it: "In solitaria", fr: "Solo", el: "ΑΤΟΜΙΚΟ" },
  multiplayer: { en: "Multiplayer", ka: "მულტიპლეიერი", es: "Multijugador", tr: "Çok oyunculu", ru: "Мультиплеер", pt: "Multijogador", de: "Mehrspieler", id: "Multipemain", ar: "متعدد اللاعبين", it: "Multigiocatore", fr: "Multijoueur", el: "ΠΟΛΛΩΝ ΠΑΙΚΤΩΝ" },
  online: { en: "Online 1v1", ka: "ონლაინ 1v1", es: "Online 1v1", tr: "Online 1v1", ru: "Онлайн 1 на 1", pt: "Online 1v1", de: "Online 1v1", id: "Online 1v1", ar: "مواجهة 1 ضد 1 عبر الإنترنت", it: "Online 1 contro 1", fr: "En ligne 1v1", el: "ONLINE 1v1" },
};
const FORMAT_STYLE: Record<PlayFormat, string> = {
  solo: "bg-brand-yellow text-black",
  multiplayer: "bg-brand-green text-white",
  online: "bg-brand-orange text-white",
};
function formatOf(slug: string): PlayFormat {
  if (LIVE_ONLINE_SLUGS.has(slug)) return "online";
  if (ONLINE_SLUGS.has(slug)) return "multiplayer";
  return "solo";
}

/** Games playable with other people (live or party-style); everything else is solo. */
/** Second format a mode also ships in (Missing XI: solo now, multiplayer coming). */
const EXTRA_FORMATS: Record<string, PlayFormat[]> = { "lab-missing-xi": ["multiplayer"], tenable: ["multiplayer"] };

const ONLINE_SLUGS = new Set([
  "lab-own-goal",
  "lab-say-it-with-memes",
  "lab-top-10-knockout",
  "lab-ball-knowledge",
  "lab-bingo-battle",
  "lab-connections-race",
  "lab-stat-501",
  "mini-golden-goal",
  "mini-career-race",
  "mini-quiz-board",
  "mini-last-one-standing",
  "mini-football-grid",
]);

/** Live HH:MM:SS to the daily reset, next to the Daily Challenges header. Own
 *  state/interval so its per-second re-render never touches the card list;
 *  renders nothing until mount (avoids a hydration mismatch). */
function DailyResetTimer() {
  const text = useDailyResetCountdown();
  if (!text) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase leading-none tracking-wide tabular-nums text-white/80 md:text-xs">
      <Clock3 className="size-3 text-brand-yellow" />
      {text}
    </span>
  );
}

/** The diagonal NEW band across a card's picture. A coin game's COINS pill has the right corner, so its band crosses the left one, below the format pill. */
function NewRibbon({ label, beside }: { label: string; beside: "left" | "right" }) {
  return (
    <span
      data-play-new
      className={`pointer-events-none absolute z-[6] w-32 bg-brand-green py-1 text-center font-poppins text-[9px] font-black uppercase tracking-[0.2em] text-white shadow-md shadow-black/40 md:text-[11px] ${
        beside === "left" ? "-left-10 top-12 -rotate-45 md:-left-9 md:top-14" : "-right-10 top-3 rotate-45 md:-right-9 md:top-4"
      }`}
    >
      {label}
    </span>
  );
}

function GameCard({
  mode,
  index,
  completed = false,
  unlockLabel = "",
  showDevReset = false,
  onOpenMode,
  isNew = false,
}: {
  mode: DemoModeCard;
  index: number;
  /** Released in the last three weeks: the card wears the NEW ribbon. */
  isNew?: boolean;
  completed?: boolean;
  unlockLabel?: string;
  showDevReset?: boolean;
  /** Modes with their own entry dialog (Missing XI) open it instead of navigating. */
  onOpenMode?: (slug: string) => void;
}) {
  const { t, locale } = useLocale();
  const { title, description } = modeText(mode, useGameTexts());
  const isGuest = useIsGuest();
  const onCardClick = usePlayCardClick();
  const devReset = showDevReset && mode.dailyType
    ? <DailyDevResetButton challengeType={mode.dailyType as DailyChallengeType} title={title} />
    : null;
  const format = formatOf(mode.slug);

  // Completed daily: a done state + reset timer, not tappable until it unlocks.
  if (completed) {
    return (
      <div
        className={`relative flex ${CARD_WIDTH} flex-col overflow-hidden rounded-xl bg-brand-blue/50`}
        aria-label={`${title} — ${t("play.completed")}`}
      >
        {devReset}
        <div className="relative aspect-video w-full overflow-hidden">
          <DemoModeArt slug={mode.slug} className="size-full opacity-25" />
          {isNew && <NewRibbon label={t("play.newBadge")} beside="right" />}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-center">
            <CheckCircle2 className="size-6 text-brand-green-light md:size-7" />
            <span className="font-poppins text-[9px] font-bold uppercase tracking-wide text-white md:text-[11px]">
              {t("play.completed")}
            </span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-2.5 md:p-3">
          <h3 className="line-clamp-2 font-poppins text-[12px] font-semibold uppercase text-white/70 md:text-[15px]">
            {title}
          </h3>
          {unlockLabel && (
            <p className="mt-2 flex items-center gap-1 font-poppins text-[9px] uppercase tracking-wide text-brand-yellow md:text-[10px]">
              <Clock3 className="size-2.5" /> {t("play.unlocksIn", { time: unlockLabel })}
            </p>
          )}
        </div>
        {onOpenMode && !isGuest && MODAL_WHEN_COMPLETED.has(mode.slug) && (
          <button type="button" className="absolute inset-0 z-[5] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70"
            aria-label={`${title} — ${t("play.completed")}`} aria-haspopup="dialog"
            onClick={() => { trackPlayCardClicked({ slug: mode.slug, group: "daily", destination: "modal" }); onOpenMode(mode.slug); }} />
        )}
      </div>
    );
  }

  return (
    <div className={`relative flex ${CARD_WIDTH} shrink-0`}>
    {devReset}
    <Link
      // Signed-out visitors go to the public page (or owning quiz) for the mode.
      href={playCardHref(mode, isGuest, locale)}
      onClick={(event) => onCardClick(event, mode, onOpenMode)}
      className={`group relative flex w-full animate-in fade-in slide-in-from-bottom-2 flex-col overflow-hidden rounded-xl bg-brand-blue duration-300 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60`}
      style={{ animationDelay: `${Math.min(index * 30, 420)}ms`, animationFillMode: "backwards" }}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <DemoModeArt
          slug={mode.slug}
          className="size-full transition-transform duration-300 group-hover:scale-[1.05]"
        />

        {/* Format badges — same pill as NEW, colour-coded so the three formats
            read at a glance: yellow solo, green multiplayer, orange online.
            Modes that ship in more than one format (Missing XI) show each. */}
        {PLAY_WITH_COINS_SLUGS.includes(mode.slug) && (
          <span className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full bg-brand-yellow shadow-md shadow-black/30 md:size-auto md:gap-1 md:px-2.5 md:py-1" title={t("play.coinsBadge")} aria-label={t("play.coinsBadge")}>
            <CoinIcon size={16} />
            <span className="hidden font-poppins text-[11px] font-bold uppercase leading-none tracking-wide text-black md:inline">{t("play.coinsBadge")}</span>
          </span>
        )}
        <span className="absolute left-2 top-2 flex items-center gap-1">
          {[format, ...(EXTRA_FORMATS[mode.slug] ?? [])].map((entry) => (
            <span
              key={entry}
              title={FORMAT_LABEL[entry][locale] ?? FORMAT_LABEL[entry].en}
              aria-label={FORMAT_LABEL[entry][locale] ?? FORMAT_LABEL[entry].en}
              className={`inline-flex items-center justify-center gap-1 rounded-full font-poppins text-[11px] font-bold uppercase leading-none tracking-wide shadow-md shadow-black/30 size-7 md:size-auto md:px-2.5 md:py-1 ${FORMAT_STYLE[entry]}`}
            >
              {entry === "online" ? <Wifi className="size-3.5 md:size-3" /> : entry === "multiplayer" ? <Users className="size-3.5 md:size-3" /> : <User className="size-3.5 md:size-3" />}
              {/* Phones: icon only — the text pill swamped the small cards. */}
              <span className="hidden md:inline">{FORMAT_LABEL[entry][locale] ?? FORMAT_LABEL[entry].en}</span>
            </span>
          ))}
        </span>

        {isNew && <NewRibbon label={t("play.newBadge")} beside={PLAY_WITH_COINS_SLUGS.includes(mode.slug) ? "left" : "right"} />}

        <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 font-poppins text-[11px] font-bold uppercase text-black md:text-xs">
            <Play className="size-3 fill-current" />
            {locale === "ka" ? "თამაში" : locale === "es" ? "Jugar" : locale === "tr" ? "Oyna" : locale === "ru" ? "Играть" : locale === "pt" ? "Jogue" : locale === "de" ? "Spielen" : locale === "it" ? "Gioca" : locale === "ar" ? "العب" : locale === "id" ? "Main" : locale === "fr" ? "Jouer" : locale === "el" ? "ΠΑΙΞΕ" : "Play"}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-2.5 md:p-3">
        <h3 className="line-clamp-2 font-poppins text-[12px] font-semibold uppercase text-white md:text-[15px]">
          {title}
        </h3>
        <p className="mt-1 line-clamp-2 font-poppins text-[10px] leading-snug text-white/70 md:text-[12px]">
          {description}
        </p>
        <p className="mt-2 flex items-center gap-1 font-poppins text-[9px] text-white/55 md:text-[10px]">
          <Clock3 className="size-2.5" /> {locale === "ka" ? "1–2 წთ" : locale === "tr" ? "1–2 dk" : locale === "ru" ? "1–2 мин" : locale === "pt" ? "1–2 min" : locale === "de" ? "1–2 Min." : locale === "it" ? "1–2 min" : locale === "ar" ? "1–2 د" : locale === "id" ? "1–2 mnt" : locale === "fr" ? "1–2 min" : locale === "el" ? "1–2 λεπ." : "1–2 min"}
        </p>
      </div>
    </Link>
    </div>
  );
}

function GameSection({
  title,
  hint,
  modes,
  headerRight,
  isCompleted,
  unlockLabel,
  showDevReset = false,
  onOpenMode,
  isNew,
}: {
  isNew?: (mode: DemoModeCard) => boolean;
  title: string;
  /** Muted coin-flavoured hint next to the title ("Earn coins", …). */
  hint?: string;
  modes: DemoModeCard[];
  headerRight?: React.ReactNode;
  isCompleted?: (mode: DemoModeCard) => boolean;
  unlockLabel?: (slug: string) => string;
  showDevReset?: boolean;
  onOpenMode?: (slug: string) => void;
}) {
  if (modes.length === 0) return null;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <h2 className="font-poppins text-[16px] font-semibold uppercase leading-tight text-white md:text-[24px]">
            {title}
          </h2>
          {hint && (
            <span className="inline-flex items-center gap-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/50 md:text-xs">
              <Image
                src="/assets/coin-1.png?v=2"
                alt=""
                width={16}
                height={16}
                className="size-3.5 object-contain md:size-4"
              />
              {hint}
            </span>
          )}
        </div>
        {headerRight && <div className="flex shrink-0 items-center gap-2">{headerRight}</div>}
      </div>
      {/* Horizontal scroller — bleeds to the screen edges (-mx-4 px-4) so a card
          peeks past the viewport and invites the swipe; 3 cards fit per row. */}
      <CardScroller>
        {modes.map((mode, index) => (
          <GameCard
            key={mode.slug}
            mode={mode}
            index={index}
            completed={isCompleted?.(mode) ?? false}
            isNew={isNew?.(mode) ?? false}
            unlockLabel={unlockLabel?.(mode.slug)}
            showDevReset={showDevReset}
            onOpenMode={MODAL_SLUGS.has(mode.slug) ? onOpenMode : undefined}
          />
        ))}
      </CardScroller>
    </div>
  );
}


// The finder lists the daily and coin games only, so a solo/multiplayer/online split would carry no information here.
type FinderFilter = "all" | "new" | "daily" | "coins";
const FINDER_FILTERS: Array<{ id: FinderFilter } & Record<Locale, string>> = [
  { id: "all", en: "All", ka: "ყველა", es: "Todos", tr: "Tümü", ru: "Все", pt: "Todos", de: "Alle", ar: "الكل", it: "Tutti", fr: "Tout", el: "ΟΛΑ" },
  { id: "new", en: "New", ka: "ახალი", es: "Nuevos", tr: "Yeni", ru: "Новые", pt: "Novos", de: "Neu", ar: "جديد", it: "Nuovo", fr: "Nouveaux", el: "ΝΕΑ" },
  { id: "daily", en: "Daily", ka: "დღიური", es: "Diarios", tr: "Günlük", ru: "Ежедневно", pt: "Diários", de: "Täglich", ar: "يومي", it: "Giornalieri", fr: "Du jour", el: "ΚΑΘΗΜΕΡΙΝΑ" },
  { id: "coins", en: "Coins", ka: "მონეტები", es: "Monedas", tr: "Jeton", ru: "Монеты", pt: "Moedas", de: "Münzen", ar: "عملات", it: "Monete", fr: "Pièces", el: "ΝΟΜΙΣΜΑΤΑ" },
];

function matchesFilter(section: "daily" | "coins", filter: FinderFilter, isNew: boolean): boolean {
  if (filter === "all") return true;
  if (filter === "new") return isNew;
  return section === filter;
}

/** Search icon that slides open into a field, plus the filter pills. */
function GamesFinder({
  query,
  onQuery,
  filter,
  onFilter,
  counts,
  hasNewGames,
}: {
  query: string;
  onQuery: (value: string) => void;
  filter: FinderFilter;
  onFilter: (value: FinderFilter) => void;
  counts: Record<FinderFilter, number>;
  /** Whether any game is new at all: the New pill does not come and go with what is typed in the search. */
  hasNewGames: boolean;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const label = locale === "ka" ? "მოძებნე თამაში" : locale === "es" ? "Buscar juegos" : locale === "tr" ? "Oyun ara" : locale === "ru" ? "Поиск игр" : locale === "pt" ? "Buscar jogos" : locale === "de" ? "Spiele suchen" : locale === "it" ? "Cerca giochi" : locale === "ar" ? "ابحث عن لعبة" : locale === "id" ? "Cari game" : locale === "fr" ? "Chercher des jeux" : locale === "el" ? "ΑΝΑΖΗΤΗΣΗ ΠΑΙΧΝΙΔΙΩΝ" : "Search games";
  const close = () => {
    onQuery("");
    setOpen(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => {
            if (open) close();
            else {
              setOpen(true);
              requestAnimationFrame(() => inputRef.current?.focus());
            }
          }}
          aria-label={label}
          aria-expanded={open}
          className={`relative z-10 flex size-9 items-center justify-center rounded-full transition-colors ${
            open ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]"
          }`}
        >
          {open ? <X className="size-4" /> : <Search className="size-4" />}
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="finder-field"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "min(260px, 60vw)", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
              className="overflow-hidden"
            >
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") close();
                }}
                placeholder={label}
                aria-label={label}
                className="font-poppins ml-2 h-9 w-full rounded-full border-none bg-brand-blue px-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-white outline-none placeholder:text-white/55 focus:outline-none"
                style={{ boxShadow: "0 1.76px 6.334px 1.32px rgba(22, 69, 255, 0.25)" }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* The New pill is there only while a game is new (or while it is the chosen filter). */}
      {FINDER_FILTERS.filter((entry) => entry.id !== "new" || hasNewGames || filter === "new").map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => onFilter(entry.id)}
          aria-pressed={filter === entry.id}
          data-play-filter={entry.id}
          className={`font-poppins inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors md:text-xs ${
            filter === entry.id ? "bg-brand-yellow text-black" : "bg-white/[0.07] text-white/60 hover:bg-white/[0.12]"
          }`}
        >
          {entry[locale] ?? entry.en}
          <span className={filter === entry.id ? "text-black/50" : "text-white/35"}>{counts[entry.id]}</span>
        </button>
      ))}
    </div>
  );
}

/** Named AllGamesGrid for backwards-compat with its single import; renders the
 *  two curated horizontal-scroll sections rather than a searchable grid. */
export function AllGamesGrid() {
  const { t } = useLocale();
  const isGuest = useIsGuest();
  // Admin-only replay control (hidden for everyone else, including in prod).
  const canUseDevReset = useAuthStore((state) => state.user?.role) === "admin";
  const { completedByType, isDailyCompleted, dailyTotal, dailyDone } = useDailyCompletion();
  const unlockLabel = useUnlockInLabel();
  // Completed cards keep their curated position (owner call — no re-sort).

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FinderFilter>("all");
  const texts = useGameTexts();
  const allTextsOf = useAllGameTexts(query.trim() !== "");
  const matches = useCallback((mode: DemoModeCard) => matchesQuery(mode, query, texts, allTextsOf), [query, texts, allTextsOf]);
  const { openMode, modals } = usePlayCardModals({ completedByType, unlockLabel: unlockLabel("daily-statSniper") });
  // Decided on the server (see playOrder.server.ts): the rows arrive already in order and nothing moves afterwards.
  const playOrder = usePlayOrder();
  const isNew = useCallback((mode: DemoModeCard) => playOrder.newSlugs.includes(mode.slug), [playOrder.newSlugs]);
  const dailyModes = useMemo(() => inOrder(DAILY_CHALLENGE_MODES, playOrder.daily), [playOrder.daily]);
  const coinModes = useMemo(() => inOrder(PLAY_WITH_COINS_MODES, playOrder.coins), [playOrder.coins]);
  const visibleDaily = useMemo(
    () => dailyModes.filter((mode) => matchesFilter("daily", filter, isNew(mode)) && matches(mode)),
    [dailyModes, filter, isNew, matches],
  );
  const visibleCoins = useMemo(
    () => coinModes.filter((mode) => matchesFilter("coins", filter, isNew(mode)) && matches(mode)),
    [coinModes, filter, isNew, matches],
  );
  const counts = useMemo(() => {
    const all = [...DAILY_CHALLENGE_MODES.map((mode) => ({ mode, section: "daily" as const })), ...PLAY_WITH_COINS_MODES.map((mode) => ({ mode, section: "coins" as const }))]
      .filter(({ mode }) => matches(mode));
    const count = (id: FinderFilter) => all.filter(({ mode, section }) => matchesFilter(section, id, isNew(mode))).length;
    return { all: all.length, new: count("new"), daily: count("daily"), coins: count("coins") };
  }, [isNew, matches]);
  const nothing = visibleDaily.length === 0 && visibleCoins.length === 0;

  return (
    <div className="space-y-6 md:space-y-8">
      <GamesFinder query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} counts={counts}
        hasNewGames={DAILY_CHALLENGE_MODES.some(isNew) || PLAY_WITH_COINS_MODES.some(isNew)} />
      {modals}
      {nothing && (
        <p className="font-poppins text-sm text-white/55">{t("play.finderNoMatches")}</p>
      )}
      {visibleDaily.length > 0 && (
      <GameSection
        title={t("play.sectionDailyChallenges")}
        hint={t("play.sectionDailyChallengesHint")}
        modes={visibleDaily}
        onOpenMode={openMode}
        isNew={isNew}
        isCompleted={isDailyCompleted}
        unlockLabel={unlockLabel}
        showDevReset={canUseDevReset}
        headerRight={
          <>
            <DailyResetTimer />
            {/* Completion is an account concept — guests just see the timer. */}
            {!isGuest && dailyTotal > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 font-poppins text-[10px] font-bold uppercase leading-none tracking-wide tabular-nums text-white/80 md:text-xs">
                <CheckCircle2 className="size-3 text-brand-green-light" />
                {dailyDone}/{dailyTotal}
              </span>
            )}
          </>
        }
      />
      )}
      {visibleCoins.length > 0 && (
      <GameSection
        title={t("play.sectionPlayCoins")}
        hint={t("play.sectionPlayCoinsHint")}
        modes={visibleCoins}
        onOpenMode={openMode}
        isNew={isNew}
      />
      )}
    </div>
  );
}
