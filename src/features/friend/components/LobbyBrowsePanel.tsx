import { useState, useMemo } from "react";
import { Search, RotateCcw, ChevronDown, Users } from "lucide-react";
import { usePublicLobbies } from "@/lib/queries/lobbies.queries";
import { LobbyCard } from "./LobbyCard";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";

interface LobbyBrowsePanelProps {
  onJoin: (inviteCode: string) => void;
  isJoiningCode?: string | null;
  onActionTriggered?: () => void;
}

export function LobbyBrowsePanel({ onJoin, isJoiningCode, onActionTriggered }: LobbyBrowsePanelProps) {
  const { t } = useLocale();
  const { data: lobbies, isLoading, isFetching, refetch } = usePublicLobbies();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "open">("open");

  const filteredLobbies = useMemo(() => {
    if (!lobbies) return [];

    return lobbies.filter((lobby) => {
      // Search logic
      const matchesSearch =
        lobby.displayName.toLowerCase().includes(search.toLowerCase()) ||
        lobby.host.username.toLowerCase().includes(search.toLowerCase()) ||
        lobby.inviteCode.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      // Filter logic
      if (filter === "open") {
        return lobby.memberCount < lobby.maxMembers;
      }

      return true;
    });
  }, [lobbies, search, filter]);

  const handleJoin = (inviteCode: string) => {
    onActionTriggered?.();
    onJoin(inviteCode);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 font-poppins sm:gap-3">
        <label className="relative min-w-0 flex-1 max-[400px]:basis-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/75 sm:left-5 sm:size-5"
          />
          <input
            type="search"
            aria-label={t("friend.searchPlaceholder")}
            placeholder={t("friend.searchPlaceholder")}
            className="h-12 w-full rounded-2xl bg-brand-blue pl-9 pr-3 text-base font-semibold text-white outline-none placeholder:uppercase placeholder:tracking-wide placeholder:text-white/70 focus:ring-2 focus:ring-white sm:h-14 sm:pl-14"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="relative shrink-0 max-[400px]:grow">
          <select
            aria-label={t("friendHub.browseRooms")}
            className="h-12 max-[400px]:w-full cursor-pointer appearance-none rounded-2xl bg-white/10 pl-3 pr-8 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-brand-yellow sm:h-14 sm:pl-5 sm:pr-11"
            value={filter}
            onChange={(event) => setFilter(event.target.value === "open" ? "open" : "all")}
          >
            <option className="bg-surface-page" value="open">
              {t("friend.filterOpen")}
            </option>
            <option className="bg-surface-page" value="all">
              {t("friend.filterAll")}
            </option>
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 sm:right-4"
          />
        </label>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          title={t("friend.refresh")}
          aria-label={t("friend.refresh")}
          aria-busy={isFetching}
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-brand-yellow disabled:opacity-50 sm:size-14"
        >
          <RotateCcw className={cn("size-5", isFetching && "animate-spin")} />
        </button>
      </div>

      {/* List Content */}
      <div className="min-h-[300px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="size-8 animate-spin mb-2" />
            <p>{t("friend.findingMatches")}</p>
          </div>
        ) : filteredLobbies.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center px-4 py-12 text-center rounded-2xl bg-white/[0.035] text-white/60"
            style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500 }}
          >
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-white/5 text-brand-yellow">
              <Users className="size-6" />
            </div>
            <h3
              className="max-w-xs uppercase text-white"
              style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600 }}
            >
              {t("friend.noLobbiesFound")}
            </h3>
            <p className="mt-1 max-w-xs text-sm text-white/55">{t("friend.noLobbiesHint")}</p>
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,330px),1fr))]">
            {filteredLobbies.map((lobby) => (
              <LobbyCard
                key={lobby.lobbyId}
                lobby={lobby}
                onJoin={handleJoin}
                isJoining={isJoiningCode === lobby.inviteCode}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
