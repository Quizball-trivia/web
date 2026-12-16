"use client";

import { LobbyHubLayout } from "./LobbyHubLayout";
import { SocialNavigation } from "./SocialNavigation";
import { useFrameResolver } from "@/features/flair/useCardFrame";
import { wlFramePlace } from "@/lib/avatars/frames";
import { WlFrameAvatar } from "@/features/weekend-league/rewards/WlFrame";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { skipToken, useMutation, useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { useProfileNavigation } from "@/lib/hooks/useProfileNavigation";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import {
  Bell,
  Check,
  ChevronDown,
  Clock3,
  Loader2,
  Search,
  Swords,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/api";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { getSocket } from "@/lib/realtime/socket-client";
import type { ErrorPayload, LobbyChallengeCreatedPayload } from "@/lib/realtime/socket.types";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { trackChallengeInviteSent } from "@/lib/analytics/game-events";
import {
  useFriendRequests,
  useSocialFriends,
  useSocialSearch,
  SEARCH_MIN_CHARS,
  type FriendRequestListItem,
  type SocialPlayer,
} from "@/lib/queries/social.queries";
import { removeFriend } from "@/lib/repositories/social.repo";
import { useFriendRequestMutations } from "@/features/social/hooks/useFriendRequestMutations";

import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import type { FriendActivity } from "@/lib/realtime/friend-chat.types";

type TranslateFn = (key: MessageKey, params?: Record<string, string | number>) => string;

function getRankedDisplay(player: SocialPlayer, t: TranslateFn) {
  const level = Number.isFinite(player.level) ? player.level : 1;
  const ranked = player.ranked;

  if (!ranked) {
    return {
      level,
      tierLabel: t("notifications.tierUnranked"),
      rpLabel: t("notifications.rpLabel", { rp: 0 }),
      highlightClass: "text-brand-slate",
    };
  }

  if (ranked.placementStatus !== "placed") {
    return {
      level,
      tierLabel: t("notifications.tierPlacement", {
        played: ranked.placementPlayed,
        required: ranked.placementRequired,
      }),
      rpLabel: t("notifications.rpLabel", { rp: 0 }),
      highlightClass: "text-brand-green-light",
    };
  }

  // Translate well-known tier names via the `tiers` namespace; falls back to
  // the raw API-supplied tier name if not yet in the dictionary.
  const tierKey = `tiers.${ranked.tier}` as MessageKey;
  const tierLabel = (() => {
    try {
      const translated = t(tierKey);
      return translated === tierKey ? ranked.tier : translated;
    } catch {
      return ranked.tier;
    }
  })();

  return {
    level,
    tierLabel,
    rpLabel: t("notifications.rpLabel", { rp: ranked.rp }),
    highlightClass: "text-brand-purple",
  };
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const payload = error.data;
    if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
      return payload.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

const CARD_BASE = "flex items-center gap-3 rounded-2xl border-2 bg-transparent px-3 py-3";

const PILL_BASE =
  "flex shrink-0 items-center justify-center gap-1.5 rounded-full h-9 w-9 px-0 sm:w-auto sm:px-3.5 font-poppins text-[11px] font-semibold uppercase text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

const PILL_LABEL = "sr-only sm:not-sr-only";

function CardShell({
  variant = "default",
  children,
  index,
}: {
  variant?: "default" | "alert";
  children: React.ReactNode;
  index: number;
}) {
  const borderClass = variant === "alert" ? "border-brand-red" : "border-brand-green";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 4) * 0.025, ease: "easeOut" }}
      className={`${CARD_BASE} ${borderClass}`}
    >
      {children}
    </motion.div>
  );
}

function CardAvatar({ player }: { player: SocialPlayer }) {
  const tier = player.ranked?.tier ?? "Academy";
  // Season 3: a store frame from the avatar while the server says items are on (no flair on this list).
  const flairFrame = useFrameResolver()(player.avatarCustomization, undefined, tier);
  const framePlace = wlFramePlace(player.avatarCustomization?.frame);
  if (framePlace && player.avatarCustomization) {
    return (
      <div className="shrink-0">
        <div className="block sm:hidden">
          <WlFrameAvatar ballId={player.ballId} place={framePlace} customization={player.avatarCustomization} size="xs" />
        </div>
        <div className="hidden sm:block">
          <WlFrameAvatar ballId={player.ballId} place={framePlace} customization={player.avatarCustomization} size="sm" />
        </div>
      </div>
    );
  }
  return (
    <div className="shrink-0">
      <div className="block sm:hidden">
        <TierFrameAvatar
          ballId={player.ballId}
          tier={tier}
          avatarCustomization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
          flairFrame={flairFrame}
          size="sm"
        />
      </div>
      <div className="hidden sm:block">
        <TierFrameAvatar
          ballId={player.ballId}
          tier={tier}
          avatarCustomization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
          flairFrame={flairFrame}
          size="md"
        />
      </div>
    </div>
  );
}

function CardIdentity({ player }: { player: SocialPlayer }) {
  const { t } = useLocale();
  const rankedDisplay = getRankedDisplay(player, t);
  const isPendingDeletion = player.pendingDeletion === true;

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p className="truncate font-poppins text-sm font-semibold uppercase text-white">
          {player.nickname ?? "Unknown"}
        </p>
        {isPendingDeletion && (
          <span className="shrink-0 rounded-full bg-brand-red/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-brand-red">
            {t("social.pendingDeletion")}
          </span>
        )}
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 [overflow-wrap:anywhere]">
        <span className="text-[11px] font-bold text-brand-slate">Lvl {rankedDisplay.level}</span>
        <span className="text-[11px] font-bold text-brand-slate">·</span>
        <span className={`text-[11px] font-bold ${rankedDisplay.highlightClass}`}>{rankedDisplay.tierLabel}</span>
        <span className="text-[11px] font-bold text-brand-slate">·</span>
        <span className="text-[11px] font-bold text-brand-gold">{rankedDisplay.rpLabel}</span>
      </div>
    </div>
  );
}

// Avatar + name region that links to the player's profile. The card's action
// buttons (challenge/add/accept/…) sit OUTSIDE this wrapper so they aren't
// swallowed by the navigation click.
function CardPersonLink({ player }: { player: SocialPlayer }) {
  const nav = useProfileNavigation(player.id, false, player.nickname);
  return (
    <div {...nav.handlers} className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl", nav.className)}>
      <CardAvatar player={player} />
      <CardIdentity player={player} />
    </div>
  );
}

function PlayerCard({
  player,
  index,
  onSendRequest,
  onRespond,
  onChallenge,
  onRemove,
  isPending,
  isChallenging,
  isRemoving,
}: {
  player: SocialPlayer;
  index: number;
  onSendRequest?: (id: string) => void;
  onRespond?: () => void;
  onChallenge?: (id: string) => void;
  onRemove?: (id: string) => void;
  isPending?: boolean;
  isChallenging?: boolean;
  isRemoving?: boolean;
}) {
  const { t } = useLocale();
  const isPendingDeletion = player.pendingDeletion === true;
  const variant = isPendingDeletion ? "alert" : "default";

  return (
    <CardShell variant={variant} index={index}>
      <CardPersonLink player={player} />

      <div className="flex shrink-0 items-center gap-2">
        {onChallenge && player.friendStatus === "friends" && (
          <button
            type="button"
            onClick={() => onChallenge(player.id)}
            disabled={isPendingDeletion || isChallenging}
            className={`${PILL_BASE} bg-brand-cyan`}
          >
            {isChallenging ? <Loader2 className="size-3.5 animate-spin" /> : <Swords className="size-3.5" />}
            <span className={PILL_LABEL}>{t("socialScreen.challenge")}</span>
          </button>
        )}

        {onRemove && player.friendStatus === "friends" && (
          <button
            type="button"
            onClick={() => onRemove(player.id)}
            disabled={isRemoving}
            className={`${PILL_BASE} bg-brand-red sm:w-9! sm:px-0!`}
            title={t("socialScreen.removeFriend")}
          >
            {isRemoving ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
          </button>
        )}

        {player.friendStatus === "none" && onSendRequest && (
          <button
            type="button"
            onClick={() => onSendRequest(player.id)}
            disabled={isPending || isPendingDeletion}
            className={`${PILL_BASE} bg-brand-green`}
          >
            {isPending ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus className="size-3.5" />}
            <span className={PILL_LABEL}>{t("socialScreen.add")}</span>
          </button>
        )}

        {player.friendStatus === "pending_sent" && (
          <span className={`${PILL_BASE} bg-brand-gold text-black!`}>
            <Clock3 className="size-3.5" />
            <span className={PILL_LABEL}>{t("socialScreen.sent")}</span>
          </span>
        )}

        {player.friendStatus === "pending_received" && (
          <button type="button" onClick={onRespond} className={`${PILL_BASE} bg-brand-orange`}>
            <Bell className="size-3.5" />
            <span className={PILL_LABEL}>{t("socialScreen.respond")}</span>
          </button>
        )}

        {player.friendStatus === "friends" && !onChallenge && (
          <span className={`${PILL_BASE} bg-brand-slate`}>
            <UserCheck className="size-3.5" />
            <span className={PILL_LABEL}>{t("socialScreen.friends")}</span>
          </span>
        )}
      </div>
    </CardShell>
  );
}

function RequestCard({
  item,
  index,
  type,
  onAccept,
  onDecline,
  isPending,
}: {
  item: FriendRequestListItem;
  index: number;
  type: "incoming" | "outgoing";
  onAccept?: (requestId: string) => void;
  onDecline?: (requestId: string) => void;
  isPending?: boolean;
}) {
  const { t } = useLocale();
  const isIncoming = type === "incoming";
  const isPendingDeletion = item.user.pendingDeletion === true;
  const variant = isPendingDeletion ? "alert" : "default";

  return (
    <CardShell variant={variant} index={index}>
      <CardPersonLink player={item.user} />

      {isIncoming ? (
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onAccept?.(item.requestId)}
            disabled={isPending || isPendingDeletion}
            className={`${PILL_BASE} bg-brand-green`}
          >
            {isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            <span className={PILL_LABEL}>{t("socialScreen.accept")}</span>
          </button>
          <button
            type="button"
            onClick={() => onDecline?.(item.requestId)}
            disabled={isPending}
            className={`${PILL_BASE} bg-brand-red`}
          >
            <X className="size-3.5" />
            <span className={PILL_LABEL}>{t("socialScreen.decline")}</span>
          </button>
        </div>
      ) : (
        <span className={`${PILL_BASE} bg-brand-gold !text-black`}>
          <Clock3 className="size-3.5" />
          <span className={PILL_LABEL}>{t("socialScreen.pending")}</span>
        </span>
      )}
    </CardShell>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <h2 className="font-poppins text-base md:text-lg font-semibold uppercase text-white">{title}</h2>;
}

function Disclosure({ title, expanded, toggle }: { title: string; expanded: boolean; toggle: () => void }) {
  return (
    <h2>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={toggle}
        className="flex min-h-11 w-full items-center justify-between border-b border-white/15 font-poppins text-base font-semibold uppercase text-white hover:text-brand-yellow md:text-lg"
      >
        {title}
        <ChevronDown aria-hidden className={cn("size-5", expanded && "rotate-180")} />
      </button>
    </h2>
  );
}

export function SocialScreen() {
  const { t } = useLocale();
  const router = useRouter();

  const [friendsExpanded, setFriendsExpanded] = useState(false);
  const [sentExpanded, setSentExpanded] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const followLink = () => {
      if (location.hash === "#find") searchRef.current?.focus();
      if (location.hash === "#friends" || !location.hash) setQuery("");
    };
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, []);
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [pendingChallengeId, setPendingChallengeId] = useState<string | null>(null);
  const suppressLobbyBanner = useRealtimeMatchStore((state) => state.suppressLobbyBanner);
  const clearLobbyBannerSuppression = useRealtimeMatchStore((state) => state.clearLobbyBannerSuppression);
  const beginLobbyHandoff = useRealtimeMatchStore((state) => state.beginLobbyHandoff);
  const [pendingRequestAction, setPendingRequestAction] = useState<{
    requestId: string;
    action: "accept" | "decline";
  } | null>(null);

  const debouncedQuery = useDebounce(query.trim(), 180);

  const friendsQuery = useSocialFriends();
  const requestsQuery = useFriendRequests();
  const searchQuery = useSocialSearch(debouncedQuery);

  const { sendRequestMutation, acceptRequestMutation, declineRequestMutation, invalidateSocialQueries } =
    useFriendRequestMutations({
      send: {
        success: t("social.toastRequestSent"),
        error: (error) => getApiErrorMessage(error, t("social.toastFailedSend")),
      },
      accept: {
        success: t("social.toastRequestAccepted"),
        error: (error) => getApiErrorMessage(error, t("social.toastFailedAccept")),
      },
      decline: {
        success: t("social.toastRequestDeclined"),
        error: (error) => getApiErrorMessage(error, t("social.toastFailedDecline")),
      },
    });

  const removeFriendMutation = useMutation({
    mutationFn: (friendUserId: string) => removeFriend(friendUserId),
    onSuccess: async () => {
      await invalidateSocialQueries();
      toast.success(t("social.toastFriendRemoved"));
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, t("social.toastFailedRemove")));
    },
  });

  useEffect(() => {
    const socket = getSocket();
    const handleChallengeCreated = (payload: LobbyChallengeCreatedPayload) => {
      if (pendingChallengeId !== payload.toUserId) return;
      beginLobbyHandoff(payload.inviteCode);
      suppressLobbyBanner(8000, "challenge");
      setPendingChallengeId(null);
      router.push(`/friend/room/${payload.inviteCode}?source=challenge`);
    };
    const handleChallengeError = (payload: ErrorPayload) => {
      if (!pendingChallengeId) return;
      if (!payload.code.startsWith("LOBBY_CHALLENGE") && payload.code !== "TRANSITION_IN_PROGRESS") {
        return;
      }
      setPendingChallengeId(null);
      clearLobbyBannerSuppression();
      toast.error(payload.message || t("socialScreen.challengeFailed"));
    };

    socket.on("lobby:challenge_created", handleChallengeCreated);
    socket.on("error", handleChallengeError);
    return () => {
      socket.off("lobby:challenge_created", handleChallengeCreated);
      socket.off("error", handleChallengeError);
    };
  }, [beginLobbyHandoff, clearLobbyBannerSuppression, pendingChallengeId, router, suppressLobbyBanner, t]);

  const handleRemoveFriend = async (friendUserId: string) => {
    if (pendingRemoveId) return;
    setPendingRemoveId(friendUserId);
    try {
      await removeFriendMutation.mutateAsync(friendUserId);
    } catch {
      // Error toast is shown by the mutation's onError; swallow here so
      // the rejection doesn't bubble past the click handler as an
      // unhandled rejection (visible in tests + the browser console).
    } finally {
      setPendingRemoveId(null);
    }
  };

  const handleChallenge = (friendUserId: string) => {
    if (pendingChallengeId) return;
    setPendingChallengeId(friendUserId);
    suppressLobbyBanner(8000, "challenge");
    trackChallengeInviteSent(friendUserId);
    getSocket().emit("lobby:challenge", { toUserId: friendUserId, requireIdle: true });
    toast.info(t("socialScreen.challengeSending"));
  };

  const handleSendRequest = async (targetUserId: string) => {
    if (pendingTargetId || sendRequestMutation.isPending) return;
    setPendingTargetId(targetUserId);
    try {
      await sendRequestMutation.mutateAsync(targetUserId);
    } catch {
      // The mutation reports the failure and leaves the button available for retry.
    } finally {
      setPendingTargetId(null);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (pendingRequestAction) return;
    setPendingRequestAction({ requestId, action: "accept" });
    try {
      await acceptRequestMutation.mutateAsync(requestId);
    } finally {
      setPendingRequestAction(null);
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    if (pendingRequestAction) return;
    setPendingRequestAction({ requestId, action: "decline" });
    try {
      await declineRequestMutation.mutateAsync(requestId);
    } finally {
      setPendingRequestAction(null);
    }
  };

  // Observe the sidebar's presence data without adding another socket request or timer.
  const viewer = useRealtimePrincipal().userId;
  const { data: activity } = useQuery<FriendActivity[]>({
    queryKey: ["friend-activity", viewer],
    queryFn: skipToken,
    gcTime: 0,
  });
  const online = new Set(activity?.filter((row) => row.status !== "offline").map((row) => row.friendId));
  const friends = friendsQuery.data ?? [];
  const orderedFriends = friendsExpanded
    ? [...friends.filter((friend) => online.has(friend.id)), ...friends.filter((friend) => !online.has(friend.id))]
    : [];
  const incomingRequests = requestsQuery.data?.incoming ?? [];
  const outgoingRequests = requestsQuery.data?.outgoing ?? [];
  const incomingCount = requestsQuery.data?.incomingCount ?? 0;
  const searchResults = searchQuery.data ?? [];
  const friendsLoading = friendsQuery.isLoading || requestsQuery.isLoading;
  const friendsError = friendsQuery.isError || requestsQuery.isError ? t("social.errorFriendsLoad") : null;
  const searchActive = query.trim().length >= SEARCH_MIN_CHARS;
  const isSearching = query.trim() !== debouncedQuery || searchQuery.isLoading || searchQuery.isPlaceholderData;
  const searchError = searchQuery.isError ? t("social.errorSearchFailed") : null;
  const hasNoSocialData =
    friendsQuery.isSuccess &&
    requestsQuery.isSuccess &&
    friends.length === 0 &&
    incomingRequests.length === 0 &&
    outgoingRequests.length === 0;

  return (
    <LobbyHubLayout header={<SocialNavigation active="friends" incomingCount={incomingCount} />}>
      <div className="mx-auto max-w-3xl pb-6 font-fun">
        <div className="relative w-full">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/55 sm:left-5 sm:size-5"
          />
          <input
            ref={searchRef}
            aria-label={t("socialScreen.searchByUsername")}
            type="text"
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
            }}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("socialScreen.searchByUsername")}
            className="h-12 w-full rounded-[20px] bg-brand-blue pl-9 pr-10 font-poppins text-sm font-semibold uppercase tracking-[.06em] text-white outline-none placeholder:text-white/45 focus:ring-2 focus:ring-white sm:h-14 sm:pl-14 sm:text-base"
          />
          {query && (
            <button
              type="button"
              aria-label={t("store.search.clear")}
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
              className="absolute right-1 grid size-11 place-items-center top-1/2 -translate-y-1/2 text-white/70 transition-colors hover:text-white"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {searchActive ? (
          <div className="mt-5 space-y-3" aria-live="polite">
            {isSearching ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="size-7 animate-spin text-brand-green" />
              </div>
            ) : searchError ? (
              <p className="pt-8 text-center font-poppins text-sm font-semibold uppercase text-brand-red-light">
                {searchError}
              </p>
            ) : searchResults.length === 0 ? (
              <div className="pt-8 text-center">
                <h2 className="font-poppins text-xl md:text-2xl font-semibold uppercase text-white">
                  {t("socialScreen.noPlayersFound")}
                </h2>
                <p className="mt-2 font-poppins text-[11px] md:text-xs font-semibold uppercase text-white/50">
                  {t("socialScreen.tryDifferentUsername")}
                </p>
              </div>
            ) : (
              searchResults.map((player) => (
                <PlayerCard
                  key={player.id}
                  player={player}
                  index={0}
                  onSendRequest={handleSendRequest}
                  onRespond={() => setQuery("")}
                  isPending={pendingTargetId === player.id}
                />
              ))
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {friendsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="size-8 animate-spin text-brand-green" />
              </div>
            ) : friendsError ? (
              <div className="rounded-2xl border-2 border-brand-red p-6 text-center">
                <p className="font-poppins text-sm font-semibold text-brand-red-light">{friendsError}</p>
              </div>
            ) : hasNoSocialData ? (
              <div className="rounded-2xl border-2 border-brand-green p-8 text-center">
                <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-brand-blue">
                  <Users className="size-7 text-white" />
                </div>
                <h3 className="mb-1 font-poppins text-base font-semibold uppercase text-white">
                  {t("socialScreen.noFriendsYet")}
                </h3>
                <p className="mb-4 font-poppins text-xs font-semibold uppercase text-white/50">
                  {t("socialScreen.searchPrompt")}
                </p>
                <button
                  type="button"
                  onClick={() => searchRef.current?.focus()}
                  className="rounded-xl bg-brand-green px-5 py-2.5 font-poppins text-sm font-semibold uppercase text-white hover:brightness-110 transition-all"
                >
                  {t("socialScreen.findFriends")}
                </button>
              </div>
            ) : (
              <>
                {incomingRequests.length > 0 && (
                  <section className="space-y-3">
                    <SectionHeader
                      title={t("socialScreen.incomingRequests", { count: incomingRequests.length })}
                    />
                    {incomingRequests.map((item, index) => (
                      <RequestCard
                        key={item.requestId}
                        item={item}
                        index={index}
                        type="incoming"
                        onAccept={handleAcceptRequest}
                        onDecline={handleDeclineRequest}
                        isPending={pendingRequestAction?.requestId === item.requestId}
                      />
                    ))}
                  </section>
                )}

                {outgoingRequests.length > 0 && (
                  <section className="space-y-3">
                    <Disclosure
                      title={t("socialScreen.sentRequests", { count: outgoingRequests.length })}
                      expanded={sentExpanded}
                      toggle={() => setSentExpanded((value) => !value)}
                    />
                    {sentExpanded &&
                      outgoingRequests.map((item, index) => (
                        <RequestCard key={item.requestId} item={item} index={index} type="outgoing" />
                      ))}
                  </section>
                )}

                {friends.length > 0 && (
                  <section className="space-y-3">
                    <Disclosure
                      title={t("socialScreen.friendsList", { count: friends.length })}
                      expanded={friendsExpanded}
                      toggle={() => setFriendsExpanded((value) => !value)}
                    />
                    {orderedFriends.map((friend, index) => (
                      <PlayerCard
                        key={friend.id}
                        player={friend}
                        index={index}
                        onChallenge={handleChallenge}
                        onRemove={handleRemoveFriend}
                        isChallenging={pendingChallengeId === friend.id}
                        isRemoving={pendingRemoveId === friend.id}
                      />
                    ))}
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </LobbyHubLayout>
  );
}
