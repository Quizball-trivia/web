"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronDown, Check, Hourglass, Play, Plus, Search, Star, User, Users, Wifi, X, type LucideIcon } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { GameplayPreview } from "./GameplayPreview";
import { useAllGameTexts } from "@/features/demos/useGameTexts";
import { matchesSearch } from "@/features/play/playCards";
import { KIND_COLOR, KIND_LABEL_KEY } from "./gameKinds";
import { featuredDailies, cardBadges, type CardBadge, type PlayLayout } from "./playLayout";
import { useCardPlay, type CardEnv } from "./Season3Card";
import type { Season3Card } from "./season3Cards";

/** Light brand colours, so dark text reads on every one. */
const TINTS = [colors.blue.base, colors.green.light, colors.yellow.base, colors.orange.base, colors.purple.base];
const INK = "var(--color-play-ink)";
const LINE = "var(--color-play-divider)";
const MUTED = "var(--color-play-muted)";
const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

type PlayAction = (event: MouseEvent) => void;
export type Size = "xl" | "lg" | "md";

const BADGE: Record<CardBadge, { icon: LucideIcon; label: "playSeason3.online" | "playSeason3.badge.friends" | "playSeason3.badge.solo" | "playSeason3.daily" }> = {
  online: { icon: Wifi, label: "playSeason3.online" },
  friends: { icon: Users, label: "playSeason3.badge.friends" },
  solo: { icon: User, label: "playSeason3.badge.solo" },
  daily: { icon: CalendarDays, label: "playSeason3.daily" },
};

/* ───────────────────────── filters ───────────────────────── */

export type IndexFilter = { favourites?: boolean; online?: boolean };

export function passes(card: Season3Card, filter: IndexFilter, env: CardEnv): boolean {
  return (!filter.favourites || env.favs.includes(card.slug))
    && (!filter.online || cardBadges(card, env.onlineDialogSlugs).includes("online"));
}

export function FilterBar({ cards, env, filter, onFilter, query, onQuery }: {
  cards: Season3Card[];
  env: CardEnv;
  filter: IndexFilter;
  onFilter: (filter: IndexFilter) => void;
  query: string;
  onQuery: (query: string) => void;
}) {
  const { t } = useLocale();
  const searchInput = useRef<HTMLInputElement>(null);
  const options = [
    { key: "favourites", label: t("playSeason3.favourites"), icon: Star },
    { key: "online", label: t("playSeason3.online"), icon: Wifi },
  ] as const;
  return (
    <div className="flex items-center gap-2" data-play-index-filters>
      <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-brand-blue pl-4 pr-1.5 text-white focus-within:ring-2 focus-within:ring-white/80 md:max-w-sm">
        <Search className="size-[18px] shrink-0" aria-hidden />
        <input ref={searchInput} type="search" value={query} onChange={(event) => onQuery(event.target.value)}
          placeholder={t("playSeason3.searchPlaceholder")} aria-label={t("playSeason3.searchPlaceholder")}
          className="min-w-0 flex-1 bg-transparent font-poppins text-base font-semibold placeholder:text-white/80 focus:outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden" />
        {query && (
          <button type="button" aria-label={t("store.search.clear")} onClick={() => { onQuery(""); searchInput.current?.focus(); }}
            className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-white/15"><X className="size-4" aria-hidden /></button>
        )}
      </div>
      {options.map(({ key, label, icon: Icon }) => {
        const active = !!filter[key];
        const count = cards.filter((card) => passes(card, { [key]: true }, env)).length;
        return (
          <button key={key} type="button" aria-pressed={active} onClick={() => onFilter({ ...filter, [key]: !active })}
            data-play-index-filter={key} title={label}
            className={cn("flex h-11 shrink-0 items-center gap-1.5 rounded-full px-2.5 font-poppins text-[13px] font-extrabold uppercase tracking-wide focus-visible:outline-2 focus-visible:outline-white sm:gap-2 sm:px-3 md:px-4",
              active ? "bg-brand-yellow text-play-ink" : "bg-play-panel text-white hover:bg-play-panel-hover")}>
            <Icon aria-hidden className={cn("size-4", key === "favourites" && "fill-current", !active && (key === "favourites" ? "text-brand-yellow" : "text-brand-cyan"))} />
            <span className="max-sm:sr-only">{label}</span>
            <span className="tabular-nums">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────── entries ───────────────────────── */

/** One big word in the list: a game, the friends room, or the way into every other game. */
export type Entry =
  | { type: "game"; key: string; card: Season3Card; size: Size; tag?: string; no?: number }
  | { type: "friends"; key: "friends"; size: Size; no?: undefined }
  | { type: "library"; key: "library"; size: Size; cards: Season3Card[]; open: boolean; no?: undefined };

interface Look {
  tint: string;
  /** Text on the tint. */
  fg: string;
  /** The word's colour while picked. */
  pick: string;
}

function lookOf(entry: Entry, index: number): Look {
  if (entry.type === "friends") return { tint: colors.blue.brand, fg: "#fff", pick: "#6F8BFF" };
  if (entry.type === "library") return { tint: "var(--color-play-panel)", fg: "#fff", pick: colors.yellow.base };
  const tint = TINTS[index % TINTS.length];
  return { tint, fg: INK, pick: tint };
}

const WORD_SIZE: Record<Size, string> = {
  xl: "text-[clamp(28px,8.4vw,36px)] lg:text-[clamp(44px,4.6vw,68px)] lg:tracking-[-0.04em]",
  lg: "text-[clamp(24px,7.4vw,32px)] lg:text-[clamp(32px,3.4vw,48px)]",
  md: "text-[clamp(20px,6vw,26px)] lg:text-[clamp(26px,2.6vw,38px)]",
};

/** Desktop with a mouse: a click on a word plays it. Touch and narrow screens: a tap opens its panel under the word. */
const clickPlays = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (min-width: 1024px)").matches;

function FavStar({ card, env, className }: { card: Season3Card; env: CardEnv; className?: string }) {
  const { t } = useLocale();
  const on = env.favs.includes(card.slug);
  return (
    <button type="button" aria-pressed={on} onClick={() => env.onToggleFav(card.slug)}
      aria-label={t(on ? "playSeason3.unpin" : "playSeason3.pin", { title: card.title })} data-play-fav={card.slug}
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full transition-colors", on ? "text-brand-yellow" : "text-white/35 hover:text-white", className)}>
      <Star className={cn("size-[18px]", on && "fill-current")} strokeWidth={2.2} />
    </button>
  );
}

function RowTag({ entry, env }: { entry: Entry; env: CardEnv }) {
  const { t } = useLocale();
  if (entry.type === "friends") return <>{t("playSeason3.friendly")}</>;
  if (entry.type === "library") {
    return <span className="inline-flex items-center gap-1.5">{entry.cards.length}<ChevronDown className={cn("size-4 transition-transform", entry.open && "rotate-180")} /></span>;
  }
  const { card } = entry;
  if (card.dailyDone) return <span className="inline-flex items-center gap-1 text-brand-green-light"><Check className="size-3.5" strokeWidth={3} />{t("playSeason3.dailyDone")}</span>;
  if (card.soon) return <span className="text-brand-yellow">{t("playSeason3.soonBadge")}</span>;
  if (entry.tag) return <>{entry.tag}</>;
  const first = cardBadges(card, env.onlineDialogSlugs)[0];
  return first ? <>{t(BADGE[first].label)}</> : null;
}

function Word({ entry }: { entry: Entry }) {
  const { t } = useLocale();
  if (entry.type === "friends") return <>{t("playSeason3.badge.friends")}</>;
  if (entry.type === "library") return <>{t("playSeason3.allGames")}</>;
  return <>{entry.card.title}</>;
}

/* ───────────────────────── panels ───────────────────────── */

function Badges({ card, env }: { card: Season3Card; env: CardEnv }) {
  const { t } = useLocale();
  const badges = cardBadges(card, env.onlineDialogSlugs);
  const pill = "inline-flex h-6 items-center gap-1 rounded-full bg-black/15 px-2 font-poppins text-[10px] font-bold uppercase tracking-wide";
  return (
    <span className="flex flex-wrap gap-1.5">
      {badges.map((id) => {
        const { icon: Icon, label } = BADGE[id];
        return <span key={id} className={pill}><Icon className="size-3.5" aria-hidden />{t(label)}</span>;
      })}
      {card.dailyCoins != null && <span className={pill}><CoinIcon size={13} />{t("playSeason3.dailyReward", { count: card.dailyCoins })}</span>}
    </span>
  );
}

function Cta({ onClick, look, compact, children, testId }: { onClick: PlayAction | null; look: Look; compact: boolean; children: ReactNode; testId?: string }) {
  const { t } = useLocale();
  const shape = cn("flex w-full items-center justify-center gap-2 rounded-2xl uppercase", compact ? "h-12 text-lg" : "h-14 text-xl");
  if (!onClick) {
    return <span className={cn(shape, "bg-black/20 font-poppins !text-base font-bold")}><Check className="size-4" strokeWidth={3} />{t("playSeason3.dailyDone")}</span>;
  }
  const light = look.fg === "#fff";
  return (
    <button type="button" onClick={onClick} data-play-index-play={testId}
      className={cn(shape, "transition-transform hover:scale-[1.01] active:scale-[0.99]")}
      style={{ ...heavy, background: light ? colors.yellow.base : INK, color: light ? INK : "#fff" }}>
      {children}
    </button>
  );
}

function GameBody({ card, env, look, play, compact }: { card: Season3Card; env: CardEnv; look: Look; play: PlayAction | null; compact: boolean }) {
  const { t } = useLocale();
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-poppins text-[11px] font-extrabold uppercase tracking-[0.16em]">{t(KIND_LABEL_KEY[card.kind])}</div>
          {!compact && <h2 className="mt-1 text-balance text-[30px] uppercase leading-none tracking-[-0.02em] [overflow-wrap:anywhere]" style={heavy}>{card.title}</h2>}
        </div>
        <FavStar card={card} env={env} className={cn("size-9 bg-black/10", env.favs.includes(card.slug) ? "!text-play-ink" : "!text-play-ink/60 hover:!text-play-ink")} />
      </div>
      <div className={cn("relative flex aspect-[4/3] w-full shrink-0 items-center self-center overflow-hidden", compact ? "order-first rounded-[14px]" : "rounded-2xl")} style={{ background: INK }}>
        <GameplayPreview key={card.slug} slug={card.slug} glow={KIND_COLOR[card.kind]} />
      </div>
      <p className="font-poppins text-sm font-semibold leading-snug lg:text-[15px]">{card.description}</p>
      <Badges card={card} env={env} />
      <Cta onClick={play} look={look} compact={compact} testId={card.slug}>
        {card.soon ? <><Hourglass className="size-5" />{t("playSeason3.preview")}</> : <><Play className="size-5 fill-current" />{t("common.play")}</>}
      </Cta>
    </>
  );
}

function FriendsBody({ look, play, compact }: { look: Look; play: PlayAction; compact: boolean }) {
  const { t } = useLocale();
  return (
    <>
      <div className={cn("flex flex-col justify-center gap-4 bg-play-room p-5", compact ? "min-h-[150px] rounded-[14px]" : "min-h-[260px] rounded-[20px]")}>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-yellow text-play-ink"><User className="size-6" strokeWidth={2.4} /></span>
          {[0, 1, 2].map((slot) => (
            <span key={slot} aria-hidden className="flex size-14 items-center justify-center rounded-full border-2 border-dashed border-play-invite text-white"><Plus className="size-6" /></span>
          ))}
        </div>
      </div>
      {!compact && <h2 className="text-[34px] uppercase leading-none tracking-[-0.02em]" style={heavy}>{t("playSeason3.friendsTitle")}</h2>}
      <p className={cn("font-poppins font-semibold leading-snug", compact ? "text-sm" : "text-base")}>{t("playSeason3.friendlyDescription")}</p>
      <Cta onClick={play} look={look} compact={compact} testId="friendly">{t("playSeason3.createRoom")}</Cta>
    </>
  );
}

function LibraryBody({ cards, look, play, compact }: { cards: Season3Card[]; look: Look; play: PlayAction; compact: boolean }) {
  const { t } = useLocale();
  return (
    <>
      <div className={cn("flex flex-col gap-1.5 overflow-y-auto pr-1", compact ? "max-h-[220px]" : "max-h-[360px]")}>
        {cards.map((card) => (
          <span key={card.slug} className="flex min-h-11 items-center rounded-xl px-4 text-[15px] uppercase" style={{ ...heavy, fontWeight: 800, background: INK }}>{card.title}</span>
        ))}
      </div>
      {!compact && <h2 className="text-[34px] uppercase leading-none tracking-[-0.02em]" style={heavy}>{t("playSeason3.allGames")}</h2>}
      <Cta onClick={play} look={look} compact={compact} testId="library">{t("playSeason3.allGames")} · {cards.length}</Cta>
    </>
  );
}

/* ───────────────────────── list ───────────────────────── */

export interface Actions {
  onOpenFriendly: () => void;
  onOpenLibrary: () => void;
}

/** A row and its panels need the entry's action; for a game that is a hook (useCardPlay), so each kind has its own wrapper. */
function EntryAction({ entry, env, actions, children }: { entry: Entry; env: CardEnv; actions: Actions; children: (play: PlayAction | null) => ReactNode }) {
  if (entry.type === "game") return <GameAction card={entry.card} env={env}>{children}</GameAction>;
  return <>{children(entry.type === "friends" ? actions.onOpenFriendly : actions.onOpenLibrary)}</>;
}

function GameAction({ card, env, children }: { card: Season3Card; env: CardEnv; children: (play: PlayAction | null) => ReactNode }) {
  return <>{children(useCardPlay(card, env))}</>;
}

function PanelBody({ entry, env, look, play, compact }: { entry: Entry; env: CardEnv; look: Look; play: PlayAction | null; compact: boolean }) {
  if (entry.type === "game") return <GameBody card={entry.card} env={env} look={look} play={play} compact={compact} />;
  if (entry.type === "friends") return <FriendsBody look={look} play={play as PlayAction} compact={compact} />;
  return <LibraryBody cards={entry.cards} look={look} play={play as PlayAction} compact={compact} />;
}

function Row({ entry, look, selected, open, env, play, onSelect, onToggle }: {
  entry: Entry;
  look: Look;
  selected: boolean;
  open: boolean;
  env: CardEnv;
  play: PlayAction | null;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const { t } = useLocale();
  const card = entry.type === "game" ? entry.card : null;
  // Crossing another row on the way to Play shouldn't replace the game under the pointer.
  const hoverTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const onClick = (event: MouseEvent) => {
    // All games opens the other games right under it, on every screen.
    if (entry.type === "library" || clickPlays()) {
      onSelect();
      play?.(event);
    } else onToggle();
  };
  const idle = card?.dailyDone ? "rgba(255,255,255,0.45)" : "#fff";
  return (
    <li className="border-t-2" style={{ borderColor: LINE }} data-play-index-row={entry.key}>
      <div className="flex items-center gap-1" onFocus={onSelect}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && !selected) hoverTimer.current = window.setTimeout(onSelect, 140);
        }}
        onPointerLeave={() => window.clearTimeout(hoverTimer.current)}>
        <button type="button" onClick={onClick}
          aria-expanded={entry.type === "library" ? entry.open : open}
          className={cn("flex min-h-[52px] min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 lg:gap-5",
            entry.size === "xl" ? "py-2 lg:py-3" : "py-2 lg:py-2.5")}
          style={{ color: selected || open ? look.pick : idle }}>
          {entry.no !== undefined && <span className="w-6 shrink-0 font-poppins text-xs font-extrabold tabular-nums text-play-ordinal lg:w-8 lg:text-sm">{String(entry.no).padStart(2, "0")}</span>}
          <span className={cn("min-w-0 flex-1 text-balance uppercase tracking-[-0.03em] [overflow-wrap:anywhere]", WORD_SIZE[entry.size], "leading-[1.05]")} style={heavy}>
            <Word entry={entry} />
          </span>
          {card?.isNew && !card.soon && (
            <span className="shrink-0 self-center rounded bg-brand-red px-1.5 py-0.5 font-poppins text-[9px] font-black uppercase text-white">{t("play.newBadge")}</span>
          )}
          <span className="hidden shrink-0 font-poppins text-xs font-extrabold uppercase tracking-[0.12em] sm:inline" style={{ color: MUTED }}>
            <RowTag entry={entry} env={env} />
          </span>
        </button>
        {card && <FavStar card={card} env={env} className="hidden lg:flex" />}
      </div>
      <AnimatePresence initial={false}>
        {open && entry.type !== "library" && (
          <motion.div className="overflow-hidden lg:hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}>
            <div className="mb-4 mt-1 flex flex-col gap-3 rounded-[22px] p-3.5" style={{ background: look.tint, color: look.fg }} data-play-index-panel={entry.key}>
              <PanelBody entry={entry} env={env} look={look} play={play} compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function SidePanel({ entry, look, env, actions, step, steps }: { entry: Entry; look: Look; env: CardEnv; actions: Actions; step: number; steps: number }) {
  return (
    <aside className="sticky top-4 hidden max-h-[calc(100dvh-6rem)] flex-col gap-3 overflow-y-auto rounded-[28px] p-5 lg:flex [&>*]:shrink-0" style={{ background: look.tint, color: look.fg }} data-play-index-aside={entry.key}>
      {steps <= 12 && (
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: steps }, (_, i) => (
            <span key={i} className="h-[5px] flex-1 rounded-full" style={{ background: look.fg, opacity: i === step ? 1 : 0.3 }} />
          ))}
        </div>
      )}
      <EntryAction entry={entry} env={env} actions={actions}>
        {(play) => <PanelBody entry={entry} env={env} look={look} play={play} compact={false} />}
      </EntryAction>
    </aside>
  );
}

export function WordList({ entries, heading, env, actions, before, query, onlineOnly }: {
  entries: Entry[];
  heading?: ReactNode;
  env: CardEnv;
  actions: Actions;
  before?: ReactNode;
  query?: string;
  onlineOnly?: boolean;
}) {
  const { t } = useLocale();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const selectedIndex = Math.max(0, entries.findIndex((entry) => entry.key === selectedKey));
  const current = entries[selectedIndex];
  // A star can move even the initial preview. Keep that game selected by key.
  const previewEnv: CardEnv = {
    ...env,
    onToggleFav: (slug) => {
      if (current) setSelectedKey(current.key);
      env.onToggleFav(slug);
    },
  };
  return (
    <section data-play-section="index" className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] xl:gap-10">
      <nav aria-label={t("playSeason3.allGames")} className="min-w-0">
        {before}
        {heading && <h2 className="mb-3 font-poppins text-[13px] font-extrabold uppercase tracking-[0.16em] lg:text-[15px]" style={{ color: MUTED }}>{heading}</h2>}
        {entries.length === 0 ? (
          <p className="border-t-2 py-8 font-poppins text-sm font-semibold" style={{ borderColor: LINE, color: MUTED }}>{query?.trim() ? t("store.search.noResults", { query: query.trim() }) : onlineOnly ? t("play.finderNoMatches") : t("playSeason3.noFavourites")}</p>
        ) : (
          <ol>
            {entries.map((entry, index) => (
              <EntryAction key={entry.key} entry={entry} env={env} actions={actions}>
                {(play) => (
                  <Row entry={entry} look={lookOf(entry, index)} env={env} play={play}
                    selected={index === selectedIndex} open={openKey === entry.key}
                    onSelect={() => setSelectedKey(entry.key)}
                    onToggle={() => { setSelectedKey(entry.key); setOpenKey(openKey === entry.key ? null : entry.key); }} />
                )}
              </EntryAction>
            ))}
          </ol>
        )}
      </nav>
      {current && <SidePanel key={current.key} entry={current} look={lookOf(current, selectedIndex)} env={previewEnv} actions={actions} step={selectedIndex} steps={entries.length} />}
    </section>
  );
}

/* ───────────────────────── the two layouts ───────────────────────── */

export type IndexVariant = "index" | "words";

/**
 * Prototype from the "Play page layout concepts" canvas, with the filter row on top.
 * - `index` (concept 7 · Big type index): every game as one big numbered name.
 * - `words` (concept C · Type + reel, the default): huge words for Friends, the ranked games and the daily challenge,
 *   then All games, which opens every other game right under it. A filter or a search lists the matching games.
 * Desktop: hover a word to fill the side panel (live gameplay preview), click to play. Phone: tap a word to open it.
 */
export function BigTypeIndex({ variant, layout, env, onOpenFriendly }: { variant: IndexVariant; layout: PlayLayout; env: CardEnv; onOpenFriendly: () => void }) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<IndexFilter>({});
  const [query, setQuery] = useState("");
  const allTextsOf = useAllGameTexts(query.trim() !== "");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const all = useMemo(() => [...layout.ranked, ...layout.games, ...layout.daily, ...layout.other], [layout]);
  const front = layout.ranked;
  const challenges = featuredDailies(layout);
  const onFront = new Set([...front, ...challenges].map((card) => card.slug));
  const rest = all.filter((card) => !onFront.has(card.slug));

  const filtered = all.filter((card) => passes(card, filter, env) && (!query.trim() || matchesSearch([...card.searchTexts, ...(card.mode ? allTextsOf?.(card.slug) ?? [] : [])], query)));
  const narrowed = !!(filter.favourites || filter.online || query.trim());
  const actions: Actions = { onOpenFriendly, onOpenLibrary: () => setLibraryOpen((open) => !open) };

  const numberedGames = (cards: Season3Card[]): Entry[] => cards.map((card, i) => ({ type: "game", key: card.slug, card, size: "lg", no: i + 1 }));
  let entries: Entry[];
  let heading: ReactNode = null;
  if (variant === "index" || narrowed) {
    entries = numberedGames(filtered);
    heading = <>{t("playSeason3.allGames")} <span className="text-white/35">{filtered.length}</span></>;
  } else {
    entries = [
      { type: "friends", key: "friends", size: "xl" },
      ...front.map((card): Entry => ({ type: "game", key: card.slug, card, size: "xl", tag: t("playSeason3.ranked") })),
      ...challenges.map((card): Entry => ({ type: "game", key: `daily:${card.slug}`, card, size: "xl", tag: t("playSeason3.daily") })),
      { type: "library", key: "library", size: "md", cards: rest, open: libraryOpen },
      ...(libraryOpen ? numberedGames(rest) : []),
    ];
  }

  return (
    <div className="space-y-5">
      <FilterBar cards={all} env={env} filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />
      <WordList query={query} onlineOnly={filter.online} key={`${variant}-${!!filter.favourites}-${!!filter.online}-${narrowed}`} entries={entries} heading={heading} env={env} actions={actions} />
    </div>
  );
}
