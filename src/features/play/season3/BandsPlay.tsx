"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Plus, User } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { toast } from "sonner";
import { extractFriendInviteCode } from "@/lib/friend/inviteCode";
import { ensureGuestPrincipal } from "@/lib/realtime/realtime-principal";
import { GUEST_LOBBIES_ENABLED } from "@/lib/config";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { trackFriendInviteAccepted } from "@/lib/analytics/game-events";
import { colors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { useAllGameTexts } from "@/features/demos/useGameTexts";
import { matchesSearch } from "@/features/play/playCards";
import { usePlayOrder } from "../PlayOrderProvider";
import { featuredDailies, orderPlayList, type PlayLayout } from "./playLayout";
import type { CardEnv } from "./Season3Card";
import type { Season3Card } from "./season3Cards";
import { FilterBar, WordList, passes, type Actions, type Entry, type IndexFilter } from "./BigTypeIndex";

import styles from "./BandsPlay.module.css";

const INK = "var(--color-play-ink)";
const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

interface Tone {
  bg: string;
  fg: string;
  kicker: string;
}

const TONES = {
  friends: { bg: colors.blue.brand, fg: "#fff", kicker: colors.yellow.base },
  ranked: { bg: colors.green.base, fg: INK, kicker: INK },
  daily: { bg: colors.yellow.base, fg: INK, kicker: INK },
  library: { bg: "var(--color-play-panel)", fg: "#fff", kicker: "var(--color-play-muted)" },
} satisfies Record<string, Tone>;

type View = "ranked" | "daily" | "library";

/** Long words (Georgian, Greek, German) step down a size instead of breaking mid-word. */
const WORD = "uppercase leading-[0.9] tracking-[-0.04em] [overflow-wrap:normal] [hyphens:none]";
const wordSize = (length: number) => {
  if (length > 12) return "text-[clamp(30px,9vw,44px)] lg:text-[clamp(44px,4.4vw,68px)]";
  if (length > 8) return "text-[clamp(34px,10.5vw,52px)] lg:text-[clamp(52px,5.4vw,84px)]";
  return "text-[clamp(44px,13vw,64px)] lg:text-[clamp(64px,7vw,104px)]";
};
const KICKER = "font-poppins text-[11px] font-extrabold uppercase tracking-[0.14em] lg:text-xs";

function BandText({ tone, kicker, word }: { tone: Tone; kicker: ReactNode; word: ReactNode }) {
  const length = typeof word === "string" ? word.length : 0;
  return (
    <span className={cn(styles.heading, "flex min-w-0 flex-col gap-1.5")}>
      <span className={KICKER} style={{ color: tone.kicker }}>{kicker}</span>
      <span className={cn(WORD, wordSize(length), styles.title)} data-length={length > 12 ? "long" : length > 8 ? "medium" : "short"} style={heavy}>{word}</span>
    </span>
  );
}

/** The whole strip is the tap target. Longer translations scale down before wrapping. */
function MobileLabel({ word, children }: { word: string; children: ReactNode }) {
  const { locale } = useLocale();
  const width = locale === "en" ? 107 : 83;
  return (
    <span className={styles.label}>
      <span className={styles.word} style={{ ...heavy, fontSize: `min(${width / Math.max(7, word.length)}vw, 76px)` }}>{word}</span>
      <span className={styles.detail}>{children}</span>
    </span>
  );
}

/** A band that is one big link to its own page (Ranked, Daily, Library); the right side lists what is inside. */
function LinkBand({ tone, kicker, word, onOpen, names, testId, rp }: { rp?: number; tone: Tone; kicker: ReactNode; word: ReactNode; onOpen: () => void; names: string[]; testId: View }) {
  const { t } = useLocale();
  const visibleNames = testId === "ranked" ? names : names.slice(0, 4);
  return (
    <button type="button" onClick={onOpen} data-play-band={testId}
      className="group flex w-full flex-wrap items-center gap-x-8 gap-y-4 rounded-[24px] px-6 py-3 text-left transition-[filter] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:px-8"
      style={{ background: tone.bg, color: tone.fg }}>
      {testId === "ranked" ? (
        <MobileLabel word={t("playSeason3.ranked")}>
          <span className={styles.rank}>{rp == null ? `${names.length} ${t("home.statGames")}` : `${rp} RP`}</span>
        </MobileLabel>
      ) : testId === "daily" ? (
        <MobileLabel word={t("playSeason3.daily")}>{names.length} {t("home.statGames")}</MobileLabel>
      ) : <MobileLabel word={t("playSeason3.library")}>{t("playSeason3.allGames")}</MobileLabel>}
      <span className="hidden min-w-0 flex-[1_1_380px] md:block"><BandText tone={tone} kicker={kicker} word={word} /></span>
      <span className="hidden min-w-0 flex-[1_1_320px] flex-wrap gap-1.5 md:flex">
        {visibleNames.map((name) => (
          <span key={name} className="max-w-full rounded-full px-2.5 py-1 font-poppins text-[12px] font-bold uppercase [overflow-wrap:anywhere]" style={{ background: tone.fg === "#fff" ? INK : "rgba(11,16,32,0.12)" }}>{name}</span>
        ))}
        {names.length > visibleNames.length && <span className="px-1 py-1 font-poppins text-[12px] font-bold">+{names.length - visibleNames.length}</span>}
      </span>
      <span className="ml-auto hidden md:flex size-12 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-1" style={{ background: tone.fg === "#fff" ? colors.yellow.base : INK, color: tone.fg === "#fff" ? INK : "#fff" }}>
        <ArrowRight className="size-6" strokeWidth={2.6} />
      </span>
    </button>
  );
}

export function useRoomEntry(isGuest: boolean) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, navigate] = useTransition();
  const openAuth = useAuthPromptStore((state) => state.open);
  const enterRoom = (invite?: string) => {
    if (pending) return;
    const path = `/friend/room/${invite ?? "new"}`;
    if (isGuest && !GUEST_LOBBIES_ENABLED) {
      rememberPostAuthRedirect(path);
      openAuth();
      return;
    }
    // Overlap guest setup with navigation. The room reuses the in-flight request.
    if (isGuest) void ensureGuestPrincipal(locale);
    if (invite) trackFriendInviteAccepted(invite);
    // The room route owns the socket command and replaces /new with the host's invite URL.
    navigate(() => router.push(invite ? `${path}?source=manual_code&web=1` : path));
  };
  const join = (event: FormEvent) => {
    event.preventDefault();
    const invite = extractFriendInviteCode(code);
    if (!invite || invite === "NEW") {
      toast.error(t("friend.enterValidCode"));
      return;
    }
    event.currentTarget.closest("dialog")?.close();
    enterRoom(invite);
  };
  return { pending, code, setCode, enterRoom, join };
}

export function FriendsBand({ isGuest }: { isGuest: boolean }) {
  const { t } = useLocale();
  const tone = TONES.friends;
  const { pending, code, setCode, enterRoom, join } = useRoomEntry(isGuest);
  return (
    <section data-play-band="friends" className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[24px] px-6 py-3 lg:px-8" style={{ background: tone.bg, color: tone.fg }}>
      <button type="button" disabled={pending} onClick={() => enterRoom()} className="min-w-0 flex-[1_1_380px] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
        <MobileLabel word={t("playSeason3.badge.friends")}>{t("playSeason3.roomAction")}</MobileLabel>
        <span className="hidden md:block"><BandText tone={tone} kicker={t("playSeason3.friendsTitle")} word={t("playSeason3.badge.friends")} /></span>
      </button>
      <div className={cn(styles.room, "flex min-w-0 flex-[1_1_360px] flex-col gap-2")}>
        <div className={cn(styles.slots, "flex flex-wrap items-center gap-2.5")}>
          <span className="flex size-9 md:max-lg:hidden items-center justify-center rounded-full bg-brand-yellow text-play-ink"><span className="md:hidden">{t("common.you")}</span><User className="hidden size-5 md:block" strokeWidth={2.4} /></span>
          {[0, 1, 2].map((slot) => (
            <span key={slot} aria-hidden className="flex size-9 md:max-lg:hidden items-center justify-center rounded-full border-2 border-dashed border-play-invite"><Plus className="size-5" /></span>
          ))}
          <span className="min-w-0 flex-[1_1_160px] font-poppins text-[13px] font-semibold leading-snug text-white/90"><span className="md:hidden">{t("playSeason3.roomHint")}</span><span className="hidden md:inline">{t("playSeason3.friendlyDescription")}</span></span>
        </div>
        <button type="button" disabled={pending} onClick={() => enterRoom()} data-play-band-create
          className="min-h-11 px-2 py-1.5 [overflow-wrap:anywhere] rounded-2xl md:rounded-xl bg-brand-yellow text-lg uppercase text-play-ink transition-transform hover:scale-[1.01] active:scale-[0.99]" style={heavy}>
          {t("playSeason3.createRoom")}
        </button>
        <form onSubmit={join} className="flex gap-2">
          <input value={code} onChange={(event) => setCode(event.target.value)} placeholder={t("friend.roomCodePlaceholder")}
            aria-label={t("friend.roomCodePlaceholder")} disabled={pending} autoCapitalize="characters" autoComplete="off"
            className="h-12 md:h-11 min-w-0 flex-1 rounded-xl bg-white px-4 font-poppins text-[15px] font-extrabold uppercase tracking-[0.12em] text-play-ink placeholder:text-play-ink/40 focus:outline-none focus:ring-2 focus:ring-brand-yellow" />
          <button type="submit" disabled={pending || !code.trim()} className="min-h-12 md:min-h-11 max-w-[50%] [overflow-wrap:anywhere] rounded-xl px-3 py-1.5 font-poppins text-[15px] font-extrabold uppercase text-white disabled:opacity-50" style={{ background: INK }}>
            {t("friendPlay.join")}
          </button>
        </form>
      </div>
    </section>
  );
}

/** The three lists share navigation, game previews and play actions. */
function SubPage({ view, source, env, actions, onBack }: { view: View; source: Season3Card[]; env: CardEnv; actions: Actions; onBack: () => void }) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<IndexFilter>({});
  const [query, setQuery] = useState("");
  const allTextsOf = useAllGameTexts(query.trim() !== "");
  const title = view === "daily" ? t("playSeason3.daily") : view === "ranked" ? t("playSeason3.ranked") : t("playSeason3.otherGames");
  const shown = view !== "library" ? source : source.filter((card) => passes(card, filter, env) && (!query.trim() || matchesSearch([...card.searchTexts, ...(card.mode ? allTextsOf?.(card.slug) ?? [] : [])], query)));
  const entries: Entry[] = shown.map((card, i) => ({ type: "game", key: card.slug, card, size: "lg", no: i + 1, ...(view !== "library" ? { tag: title } : {}) }));
  return (
    <div className="space-y-3 pt-2 md:space-y-5" data-play-band-page={view}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} data-play-band-back
          className="inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full bg-play-panel font-poppins text-[13px] font-extrabold uppercase tracking-wide text-white hover:bg-play-panel-hover md:w-auto md:pl-3 md:pr-4">
          <ArrowLeft className="size-[18px]" aria-hidden />
          <span className="max-md:sr-only">{t("common.back")}</span>
        </button>
        <h2 className="flex min-w-0 items-center gap-3 text-xl uppercase leading-tight tracking-tight text-white md:text-3xl" style={heavy}>
          <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{title}</span>
          <span className="rounded-full bg-play-panel px-3 py-1 text-sm font-bold tabular-nums tracking-normal text-play-muted">{source.length}</span>
        </h2>
      </div>
      {view === "library" && <FilterBar cards={source} env={env} filter={filter} onFilter={setFilter} query={query} onQuery={setQuery} />}
      <WordList query={query} onlineOnly={filter.online} key={`${view}-${!!filter.favourites}-${!!filter.online}-${query.trim() !== ""}`} entries={entries} env={env} actions={actions} />
    </div>
  );
}

/**
 * Prototype from the canvas, concept F · Colour bands: four bands, Friends (create a room or join by code), Ranked
 * (opens a page of the ranked games), Daily (Sky Shot and Football Draft), and the other games (opens a page with the filters).
 * The sub-pages live at ?view=ranked|daily|library on the same path, so the browser's back button works too.
 */
export function BandsPlay({ layout, env, onOpenFriendly, rp }: { rp?: number; layout: PlayLayout; env: CardEnv; onOpenFriendly: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = (["ranked", "daily", "library"] as const).find((v) => v === searchParams.get("view")) ?? null;

  const { weeklyPlayers } = usePlayOrder();
  const order = (cards: Season3Card[]) => orderPlayList(cards, env.favs, weeklyPlayers);
  const ranked = order(layout.ranked);
  const challenges = order(featuredDailies(layout));
  const rest = order([...layout.games, ...layout.daily.filter((card) => !challenges.includes(card)), ...layout.other]);

  const go = (next: View | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("view", next);
    else params.delete("view");
    const qs = params.toString();
    const target = qs ? `${pathname}?${qs}` : pathname;
    if (next) router.push(target, { scroll: true });
    else router.replace(target, { scroll: true });
  };
  const back = () => go(null);
  const actions: Actions = { onOpenFriendly, onOpenLibrary: () => go("library") };

  const lists = { ranked, daily: challenges, library: rest };
  if (view) return <SubPage key={view} view={view} source={lists[view]} env={env} actions={actions} onBack={back} />;

  return (
    <div className={cn(styles.bands, "flex flex-col md:gap-2.5")} data-play-section="bands">
      <FriendsBand isGuest={env.isGuest} />
      <LinkBand tone={TONES.ranked} testId="ranked" rp={rp} onOpen={() => go("ranked")}
        kicker={`${t("playSeason3.ranked")} · ${ranked.length}`} word={t("playSeason3.ranked")} names={ranked.map((card) => card.title)} />
      {challenges.length > 0 && (
        <LinkBand tone={TONES.daily} testId="daily" onOpen={() => go("daily")}
          kicker={`${t("playSeason3.dailyChallenge")} · ${challenges.length}`} word={t("playSeason3.daily")} names={challenges.map((card) => card.title)} />
      )}
      <LinkBand tone={TONES.library} testId="library" onOpen={() => go("library")}
        kicker={`${t("playSeason3.allGames")} · ${rest.length}`} word={t("playSeason3.otherGames")} names={rest.map((card) => card.title)} />
    </div>
  );
}
