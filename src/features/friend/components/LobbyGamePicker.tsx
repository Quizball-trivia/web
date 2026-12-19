import { useId, useRef, useState } from "react";
import { ChevronDown, Lock, Search } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { choicePlayable, LOBBY_MODES, modeChoiceKey, type AuctionRoomSize, type LobbyModeChoice } from "@/lib/lobby/lobbyModes";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { cn } from "@/lib/utils";

const filters = ["filterAll", "filterQuiz", "filterGuess", "filterStrategy", "filterPuzzle"] as const;
type Filter = typeof filters[number];
const catalog: Record<string, [string, Exclude<Filter, "filterAll">]> = {
  friendly_possession: ["quiz-match", "filterQuiz"],
  friendly_party_quiz: ["squad-spin", "filterQuiz"],
  ranked_sim: ["football-treble", "filterQuiz"],
  football_grid: ["mini-football-grid", "filterPuzzle"],
  auction: ["auction", "filterStrategy"],
  aproximado: ["closest-wins", "filterGuess"],
  shared_player: ["shared-player", "filterGuess"],
  name_chain: ["name-chain", "filterGuess"],
  tenable: ["tenable", "filterGuess"],
  football_race: ["football-horserace", "filterStrategy"],
  codenames: ["football-codenames", "filterPuzzle"],
  dato_falso: ["dato-falso", "filterPuzzle"],
  conexiones: ["conexiones-futboleras", "filterPuzzle"],
  darts501: ["football-darts-501", "filterGuess"],
  draft: ["football-draft", "filterStrategy"],
  countdown: ["countdown", "filterQuiz"],
  career_path: ["career-path", "filterGuess"],
  football_treble: ["football-treble", "filterQuiz"],
  zone_match: ["quiz-match", "filterQuiz"],
  buscaminas: ["buscaminas", "filterPuzzle"],
  pistas: ["pistas", "filterGuess"],
  ultimo: ["ultimo", "filterQuiz"],
  minuto: ["minuto", "filterGuess"],
};

export type MobilePicker = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

type Props = {
  mobile?: MobilePicker;
  tabs: { choice: LobbyModeChoice; labelKey: MessageKey }[];
  selectedKey: string;
  description: string;
  memberCount: number;
  auctionRoom: AuctionRoomSize;
  hasGuest: boolean;
  canEdit: boolean;
  onSelect: (choice: LobbyModeChoice) => void;
  /** Desktop: the parent owns whether the list is open (else it starts open). */
  expanded?: MobilePicker;
};

export function LobbyGamePicker({ mobile, tabs, selectedKey, description, memberCount, auctionRoom, hasGuest, canEdit, onSelect, expanded: controlled }: Props) {
  const { t, locale } = useLocale();
  const principal = useRealtimePrincipal();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const [expanded, setExpanded] = useState(true);
  const open = mobile?.open ?? controlled?.open ?? expanded;
  const setOpen = mobile?.setOpen ?? controlled?.setOpen ?? setExpanded;
  const [filter, setFilter] = useState<Filter>("filterAll");
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const normalize = (text: string) => text.toLocaleLowerCase(locale).normalize("NFD").replace(/\p{M}/gu, "").replace(/[\s-]/g, "");
  const entries = tabs.map(({ choice, labelKey }) => {
    const [art, group] = catalog[choice.roomGame ?? choice.duelGame ?? choice.gameMode] ?? catalog.friendly_possession;
    return { choice, key: modeChoiceKey(choice), group, label: t(labelKey), src: `/assets/play-redesign/art/${art}.webp` };
  });
  const current = entries.find(game => game.key === selectedKey);
  // An older room may still be playing Classic or Ranked Sim. Show its actual selection
  // until the host changes it, without offering those modes in a Kick Off lobby.
  const kickoff = entries.find(game => game.choice.roomGame === "zone_match");
  const rest = kickoff
    ? [kickoff, ...entries.filter(game => game !== kickoff && game.key !== "friendly_possession" && game.key !== "ranked_sim")]
    : entries;
  // Auction leads the list (owner 2026-12-16), then Kick Off.
  const auction = rest.find(game => game.choice.gameMode === "auction");
  const games = auction ? [auction, ...rest.filter(game => game !== auction)] : rest;
  const matches = games.filter(game => (filter === "filterAll" || game.group === filter) && normalize(game.label).includes(normalize(query)));
  if (mobile) {
    const full = (choice: LobbyModeChoice) => Number(memberCount > choicePlayable(choice, auctionRoom));
    matches.sort((a,b) => full(a.choice) - full(b.choice));
  }
  const search = t("friend.searchGames", { count: games.length });
  function close() {
    setOpen(false);
    setQuery("");
    setFilter("filterAll");
    trigger.current?.focus();
  }
  const panel = (
        <div id={id} data-catalog="" className="space-y-2 rounded-[14px] border border-white/10 bg-white/[0.03] p-2.5 backdrop-blur-sm">
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-3 start-3 size-4 text-white/70" />
            <input type="search" aria-label={search} placeholder={search} value={query}
              onChange={event => setQuery(event.target.value)}
              className="h-10 w-full rounded-[10px] border-2 border-brand-blue bg-black/40 pe-3 ps-9 text-base text-white placeholder:text-white/65 focus:ring-2 focus:ring-brand-blue focus:outline-none sm:text-sm" />
          </div>
          <div className="flex flex-wrap gap-1">
            {filters.filter(f => f === "filterAll" || games.some(game => game.group === f)).map(f => (
              <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}
                className={cn("min-h-8 rounded-full px-2.5 text-xs font-semibold", filter === f ? "bg-brand-yellow text-black" : "bg-white/10 text-white/85 hover:bg-white/15")}>
                {t(`friend.${f}`)}
              </button>
            ))}
          </div>
          <div data-games="" className="grid grid-cols-2 gap-1">
            {matches.map(({ key, choice, label, src }) => {
              const overCapacity = memberCount > choicePlayable(choice, auctionRoom);
              const guestLocked = hasGuest && !LOBBY_MODES[choice.gameMode].guestAllowed;
              return (
                <button type="button" key={key} aria-pressed={selectedKey === key} data-guest-locked={guestLocked || undefined}
                  disabled={guestLocked && principal.kind === "guest" ? overCapacity : !canEdit || overCapacity}
                  title={overCapacity ? t("friend.errorModeCapacity") : guestLocked ? t("friend.errorModeRequiresAccount") : undefined}
                  onClick={() => {
                    if (guestLocked) {
                      if (principal.kind === "guest") openAuthPrompt();
                      else toast.error(t("friend.errorModeRequiresAccount"));
                      return;
                    }
                    onSelect(choice);
                    // Desktop: the list stays open to browse on (owner 2026-12-16); Auction closes it so its packs
                    // show. The phone grid is its own step and always hands over to the game's setup.
                    if (mobile || choice.gameMode === "auction") close();
                  }}
                  className={cn("flex min-h-12 scroll-mt-44 items-center gap-2 rounded-[10px] px-2 py-1.5 text-start text-xs font-semibold text-white disabled:cursor-not-allowed sm:text-[13px]",
                    selectedKey === key ? "bg-brand-blue" : "bg-white/5 enabled:hover:bg-white/10", overCapacity && "opacity-40")}>
                  <span aria-hidden className="size-7 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${src})` }} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{label.replace(/(\d+)[–‑-](\d+)/g, (_, low, high) => {
                    const range = low + (mobile ? "‑" : "–") + high;
                    return locale === "ar" ? `\u2066${range}\u2069` : range;
                  })}</span>
                  {guestLocked && <Lock aria-hidden className="ms-auto size-3 shrink-0" />}
                </button>
              );
            })}
            {!matches.length && <p role="status" className="col-span-2 p-3 text-sm text-white/75">{t("friend.noGamesFound")}</p>}
          </div>
          {hasGuest && matches.some(({ choice }) => !LOBBY_MODES[choice.gameMode].guestAllowed) && (
            <p data-guest-lock-note className="flex items-start gap-1.5 px-1 text-xs leading-snug text-white/75">
              <Lock aria-hidden className="mt-0.5 size-3 shrink-0" />{t("friend.errorModeRequiresAccount")}
            </p>
          )}
        </div>
  );
  return (
    <div data-picker="" className="space-y-2" onKeyDown={event => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }}>
      <div data-current="" className="flex flex-wrap items-center gap-3 rounded-[14px] border border-white/15 bg-white/[0.04] p-3 backdrop-blur-sm">
        {current && <span aria-hidden className="size-11 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${current.src})` }} />}
        <div className="min-w-36 flex-1">
          <h3 className="text-sm font-semibold text-white">{current?.label ?? t("friend.roomGameUnknown")}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-white/75" title={description}>{description}</p>
        </div>
        <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? id : undefined}
          onClick={() => open ? close() : setOpen(true)}
          className="ms-auto flex min-h-10 items-center gap-1 rounded-[10px] bg-brand-blue px-3 text-xs font-semibold text-white">
          {t(open ? "friend.closePicker" : "friend.changeGame")}
          <ChevronDown aria-hidden className={cn("size-4", open && "rotate-180")} />
        </button>
      </div>
      {open && panel}
    </div>
  );
}
