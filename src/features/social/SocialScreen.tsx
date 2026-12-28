"use client";

import { LobbyHubLayout } from "./LobbyHubLayout";
import { SocialNavigation } from "./SocialNavigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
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
  DoorOpen,
  Gamepad2,
  Loader2,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Search,
  Swords,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/api";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { getSocket } from "@/lib/realtime/socket-client";
import { useFriendActivity, useInviteFriend } from "./useLiveFriends";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  openFriendChat,
  presenceKind,
  presenceRank,
  presenceText,
  presenceTone,
  type PresenceKind,
} from "./friendPresence";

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

const CARD_BASE = "relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2.5 sm:py-3";

const PILL_BASE =
  "flex shrink-0 items-center justify-center gap-1.5 rounded-full h-9 w-9 px-0 sm:w-auto sm:px-3.5 font-poppins text-[11px] font-semibold uppercase text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

const PILL_LABEL = "sr-only sm:not-sr-only";

/** The one action a friend row is about: always with its name, on phones too. */
const MAIN_PILL =
  "flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 max-[359px]:px-2.5 font-poppins text-[11px] font-semibold uppercase transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:px-5 sm:text-xs";

function CardShell({
  variant = "default",
  accent,
  highlight,
  children,
  index,
}: {
  variant?: "default" | "alert";
  /** A thin bar on the left in the friend's state colour. */
  accent?: string;
  highlight?: boolean;
  children: React.ReactNode;
  index: number;
}) {
  const surface =
    variant === "alert"
      ? "border-2 border-brand-red bg-transparent"
      : highlight
        ? "border-brand-yellow/40 bg-brand-yellow/[0.07]"
        : "border-white/10 bg-white/[0.04]";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 4) * 0.025, ease: "easeOut" }}
      className={cn(CARD_BASE, surface, accent && "pl-4")}
    >
      {accent && <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", accent)} />}
      {children}
    </motion.div>
  );
}

const KIND: Record<PresenceKind, { dot: string; text: string; icon?: LucideIcon }> = {
  join: { dot: "bg-brand-yellow", text: "text-brand-yellow", icon: DoorOpen },
  online: { dot: "bg-brand-green-light", text: "text-brand-green-light" },
  searching: { dot: "bg-brand-cyan", text: "text-brand-cyan", icon: Search },
  lobby: { dot: "bg-brand-purple", text: "text-brand-purple", icon: Users },
  ranked: { dot: "bg-brand-orange", text: "text-brand-orange", icon: Trophy },
  playing: { dot: "bg-brand-blue-light", text: "text-brand-blue-light", icon: Gamepad2 },
  idle: { dot: "bg-brand-slate-light", text: "text-brand-slate-light", icon: Moon },
  offline: { dot: "bg-brand-slate", text: "text-white/45" },
};

type Presence = { kind: PresenceKind; text: string };

function PresenceDot({ kind }: { kind: PresenceKind }) {
  return (
    <span
      aria-hidden
      data-kind={kind}
      className={cn(
        "absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full border-[3px] border-surface-page-alt sm:size-[18px]",
        KIND[kind].dot,
        kind === "searching" && "animate-pulse",
      )}
    >
      {kind === "idle" && <Moon className="size-2 fill-surface-page-alt text-surface-page-alt" strokeWidth={0} />}
    </span>
  );
}

function CardAvatar({ player, kind }: { player: SocialPlayer; kind?: PresenceKind }) {
  if (!kind) return <CardAvatarArt player={player} />;
  return (
    <div className={cn("relative shrink-0", kind === "offline" && "opacity-55 grayscale")}>
      <CardAvatarArt player={player} />
      <PresenceDot kind={kind} />
    </div>
  );
}

function CardAvatarArt({ player }: { player: SocialPlayer }) {
  const tier = player.ranked?.tier ?? "Academy";
  return (
    <div className="shrink-0">
      <div className="block sm:hidden">
        <TierFrameAvatar
          ballId={player.ballId}
          tier={tier}
          avatarCustomization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
          size="sm"
        />
      </div>
      <div className="hidden sm:block">
        <TierFrameAvatar
          ballId={player.ballId}
          tier={tier}
          avatarCustomization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
          size="md"
        />
      </div>
    </div>
  );
}

function PresenceLine({ presence }: { presence: Presence }) {
  const { text, icon: Icon } = KIND[presence.kind];
  return (
    <p data-presence={presence.kind} className={cn("mt-0.5 flex items-start gap-1 text-xs font-bold", text)}>
      {Icon && <Icon aria-hidden className="mt-px size-3.5 shrink-0" />}
      <span className="line-clamp-2 sm:line-clamp-1">{presence.text}</span>
    </p>
  );
}

function CardIdentity({ player, presence }: { player: SocialPlayer; presence?: Presence }) {
  const { t } = useLocale();
  const rankedDisplay = getRankedDisplay(player, t);
  const isPendingDeletion = player.pendingDeletion === true;

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p
          className={cn(
            "truncate font-poppins text-sm font-semibold uppercase",
            presence?.kind === "offline" ? "text-white/60" : "text-white",
          )}
        >
          {player.nickname ?? "Unknown"}
        </p>
        {isPendingDeletion && (
          <span className="shrink-0 rounded-full bg-brand-red/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-brand-red">
            {t("social.pendingDeletion")}
          </span>
        )}
      </div>
      {presence && <PresenceLine presence={presence} />}
      <div
        className={cn(
          "mt-0.5 flex-wrap items-center gap-x-1.5 gap-y-0.5 [overflow-wrap:anywhere]",
          presence ? "hidden sm:flex" : "flex",
        )}
      >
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
function CardPersonLink({ player, presence }: { player: SocialPlayer; presence?: Presence }) {
  const nav = useProfileNavigation(player.id, false, player.nickname);
  return (
    <div {...nav.handlers} className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl", nav.className)}>
      <CardAvatar player={player} kind={presence?.kind} />
      <CardIdentity player={player} presence={presence} />
    </div>
  );
}

function PlayerCard({
  player,
  index,
  onSendRequest,
  onRespond,
  isPending,
}: {
  player: SocialPlayer;
  index: number;
  onSendRequest?: (id: string) => void;
  onRespond?: () => void;
  isPending?: boolean;
}) {
  const { t } = useLocale();
  const isPendingDeletion = player.pendingDeletion === true;
  const variant = isPendingDeletion ? "alert" : "default";

  return (
    <CardShell variant={variant} index={index}>
      <CardPersonLink player={player} />

      <div className="flex shrink-0 items-center gap-2">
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

        {player.friendStatus === "friends" && (
          <span className={`${PILL_BASE} bg-brand-slate`}>
            <UserCheck className="size-3.5" />
            <span className={PILL_LABEL}>{t("socialScreen.friends")}</span>
          </span>
        )}
      </div>
    </CardShell>
  );
}

const CHAT_AVAILABLE = process.env.NEXT_PUBLIC_NATIVE_APP !== "1";

function FriendRow({
  player,
  activity,
  presenceKnown,
  index,
  onChallenge,
  onJoin,
  onRemove,
  isChallenging,
  challengeDisabled,
  joinDisabled,
  isRemoving,
  removalBusy,
  now,
}: {
  player: SocialPlayer;
  activity: FriendActivity | undefined;
  presenceKnown: boolean;
  index: number;
  onChallenge: (id: string) => void;
  onJoin: (inviteCode: string) => void;
  onRemove: (id: string) => void;
  isChallenging: boolean;
  challengeDisabled: boolean;
  joinDisabled: boolean;
  isRemoving: boolean;
  removalBusy: boolean;
  now: number;
}) {
  const { t } = useLocale();
  const isPendingDeletion = player.pendingDeletion === true;
  const kind = presenceKind(activity);
  const name = player.nickname ?? "Unknown";
  const presence = presenceKnown ? { kind, text: presenceText(activity, t, now) } : undefined;
  const joinable = kind === "join";
  const unread = activity?.unread?.count ?? 0;

  return (
    <CardShell
      variant={isPendingDeletion ? "alert" : "default"}
      accent={presence && kind !== "offline" ? KIND[kind].dot : undefined}
      highlight={joinable}
      index={index}
    >
      <CardPersonLink player={player} presence={presence} />

      <div data-friend-actions className="flex shrink-0 flex-col-reverse items-end gap-0.5 sm:flex-row sm:items-center sm:gap-2">
        {joinable ? (
          <button
            type="button"
            onClick={() => onJoin(activity!.inviteCode!)}
            disabled={joinDisabled}
            className={cn(MAIN_PILL, "bg-brand-yellow text-black")}
          >
            <UserPlus className="hidden size-4 sm:block" />
            <span>{t("friendPlay.join")}</span>
          </button>
        ) : (
          (!presenceKnown || kind === "online" || kind === "idle") && (
            <button
              type="button"
              onClick={() => onChallenge(player.id)}
              disabled={isPendingDeletion || isChallenging || challengeDisabled}
              className={cn(MAIN_PILL, "bg-brand-cyan text-black")}
            >
              {isChallenging ? <Loader2 className="size-4 animate-spin" /> : <Swords className="size-4 max-[359px]:hidden" />}
              <span>{t("socialScreen.challenge")}</span>
            </button>
          )
        )}

        <div className="flex items-center gap-1">
          {CHAT_AVAILABLE && (
            <button
              type="button"
              data-friend-chat={player.id}
              onClick={() => openFriendChat(player.id)}
              aria-label={t("friendsPanel.chat", { name }) + (unread ? " · " + unread : "")}
              title={t("socialScreen.message")}
              className="relative grid size-9 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <MessageCircle className="size-4" />
              {unread > 0 && (
                <span
                  data-testid="friend-chat-unread"
                  className="absolute end-0 top-0 min-w-4 rounded-full bg-red-500 px-1 py-0.5 text-center text-[9px] font-black leading-none text-white"
                >
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              data-friend-more={player.id}
              aria-label={t("socialScreen.moreActions", { name })}
              disabled={removalBusy}
              className="grid size-9 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              {isRemoving ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-5" />}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem variant="destructive" onSelect={() => onRemove(player.id)}>
                <UserMinus className="size-4" />
                {t("socialScreen.removeFriend")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </CardShell>
  );
}

function RemoveFriendDialog({
  name,
  returnFocusTo,
  onCancel,
  onConfirm,
}: {
  name: string | null;
  returnFocusTo: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  return (
    <AlertDialog open={name !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnFocusTo) document.querySelector<HTMLElement>(`[data-friend-more="${CSS.escape(returnFocusTo)}"]`)?.focus();
        }}
        className="w-[min(92vw,420px)] max-w-[420px] rounded-[20px] border-[3px] p-7 text-center font-poppins shadow-none"
        style={{ background: "linear-gradient(to bottom, #1645FF 35%, #1A35A1)", borderColor: "#1A35A1" }}
      >
        <AlertDialogTitle className="text-xl font-semibold uppercase text-white [overflow-wrap:anywhere]">
          {t("socialScreen.removeConfirm", { name: name ?? "" })}
        </AlertDialogTitle>
        <AlertDialogDescription className="sr-only">{t("socialScreen.removeFriend")}</AlertDialogDescription>
        <div className="mt-6 flex flex-col gap-3">
          <AlertDialogAction
            onClick={onConfirm}
            className="h-12 w-full rounded-[20px] bg-brand-red font-semibold uppercase text-white transition hover:bg-brand-red hover:brightness-110"
          >
            {t("socialScreen.remove")}
          </AlertDialogAction>
          <AlertDialogCancel
            onClick={onCancel}
            className="h-12 w-full rounded-[20px] border-[3px] border-white/40 bg-transparent font-semibold uppercase text-white transition hover:bg-white/10 hover:text-white"
          >
            {t("common.cancel")}
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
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

const HEADER = "font-poppins text-sm font-semibold uppercase tracking-wide text-white/70";

function SectionHeader({ title }: { title: string }) {
  return <h2 className={HEADER}>{title}</h2>;
}

function GroupHeader({ title, online }: { title: string; online: boolean }) {
  return (
    <h2 className={cn(HEADER, "flex items-center gap-2")}>
      <span aria-hidden className={cn("size-2 rounded-full", online ? "bg-brand-green-light" : "bg-brand-slate")} />
      {title}
    </h2>
  );
}

function Disclosure({
  title,
  expanded,
  toggle,
  badge,
}: {
  title: string;
  expanded: boolean;
  toggle: () => void;
  badge?: number;
}) {
  return (
    <h2>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={toggle}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 font-poppins text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white/[0.08]"
      >
        <span className="min-w-0 flex-1 truncate text-left">{title}</span>
        {badge ? (
          <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand-red px-1.5 text-xs font-bold text-white">
            {badge}
          </span>
        ) : null}
        <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-white/70 transition-transform", expanded && "rotate-180")} />
      </button>
    </h2>
  );
}

export function SocialScreen() {
  const { t, locale } = useLocale();
  const router = useRouter();

  const [sentExpanded, setSentExpanded] = useState(false);
  const [requestsExpanded, setRequestsExpanded] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [lastRemoveId, setLastRemoveId] = useState<string | null>(null);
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
  const viewer = useRealtimePrincipal().userId;
  const lobby = useRealtimeMatchStore((state) => state.lobby);
  const hosting = lobby?.hostUserId === viewer && lobby.status === "waiting" && lobby.mode === "friendly";
  const enterInvitedRoom = useCallback((code: string) => {
    useRealtimeMatchStore.getState().beginLobbyHandoff(code);
    router.push(`/friend/room/${code}?source=challenge`);
  }, [router]);
  const { pending, sent, inSession, invite } = useInviteFriend(
    hosting ? lobby.lobbyId : undefined,
    enterInvitedRoom,
  );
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
    if (!getSocket().connected) {
      toast.error(t("socialScreen.challengeFailed"));
      return;
    }
    invite(friendUserId);
    toast.info(t("socialScreen.challengeSending"));
  };

  const handleJoin = (inviteCode: string) => {
    router.push(`/friend/room/${inviteCode}?source=public_lobby`);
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

  // The friends panel polls the same entry; without the panel (native shell) this page polls it itself.
  const { list: activityQuery, visible } = useFriendActivity(viewer, friendsQuery.dataUpdatedAt, !CHAT_AVAILABLE);
  const activity = activityQuery.data;
  const now = Math.max(Date.now(), activityQuery.dataUpdatedAt);
  const activityById = useMemo(() => new Map(activity?.map((row) => [row.friendId, row])), [activity]);
  const presenceKnown = activity !== undefined;
  const friends = useMemo(() => friendsQuery.data ?? [], [friendsQuery.data]);
  const orderedFriends = useMemo(() => {
    const name = (player: SocialPlayer) => player.nickname ?? "";
    return [...friends].sort((a, b) => {
      const left = activityById.get(a.id);
      const right = activityById.get(b.id);
      return (
        presenceRank(left) - presenceRank(right) ||
        (right?.lastSeenAt ?? 0) - (left?.lastSeenAt ?? 0) ||
        name(a).localeCompare(name(b), locale)
      );
    });
  }, [friends, activityById, locale]);
  const onlineFriends = orderedFriends.filter((friend) => presenceTone(activityById.get(friend.id)) !== "offline");
  const offlineFriends = orderedFriends.filter((friend) => presenceTone(activityById.get(friend.id)) === "offline");
  const incomingRequests = requestsQuery.data?.incoming ?? [];
  const outgoingRequests = requestsQuery.data?.outgoing ?? [];
  const term = query.trim().toLocaleLowerCase(locale);
  const matchingFriends = term
    ? orderedFriends.filter((friend) => friend.nickname?.toLocaleLowerCase(locale).includes(term))
    : [];
  const friendIds = new Set(friends.map((friend) => friend.id));
  const searchResults = (searchQuery.data ?? []).filter((player) => !friendIds.has(player.id));
  const friendsLoading = friendsQuery.isLoading || requestsQuery.isLoading;
  const friendsError = friendsQuery.isError || requestsQuery.isError ? t("social.errorFriendsLoad") : null;
  const globalSearchActive = query.trim().length >= SEARCH_MIN_CHARS;
  // A term too short for the player search only filters friends; with no match the full list stays.
  const searchActive = globalSearchActive || matchingFriends.length > 0;
  const isSearching = query.trim() !== debouncedQuery || searchQuery.isLoading || searchQuery.isPlaceholderData;
  const searchError = searchQuery.isError ? t("social.errorSearchFailed") : null;
  const hasNoSocialData =
    friendsQuery.isSuccess &&
    requestsQuery.isSuccess &&
    friends.length === 0 &&
    incomingRequests.length === 0 &&
    outgoingRequests.length === 0;
  const confirmRemoveName = confirmRemoveId
    ? (friends.find((friend) => friend.id === confirmRemoveId)?.nickname ?? "")
    : null;

  const renderFriend = (friend: SocialPlayer, index: number) => {
    const friendActivity = activityById.get(friend.id);
    return (
      <FriendRow
        key={friend.id}
        player={friend}
        activity={friendActivity}
        presenceKnown={presenceKnown}
        index={index}
        onChallenge={handleChallenge}
        onJoin={handleJoin}
        onRemove={(id) => {
          setConfirmRemoveId(id);
          setLastRemoveId(id);
        }}
        isChallenging={pending === friend.id}
        challengeDisabled={
          !!pending ||
          (inSession && !hosting) ||
          sent.includes(friend.id) ||
          !!lobby?.members.some((member) => member.userId === friend.id)
        }
        joinDisabled={!visible || inSession || !!pending}
        isRemoving={pendingRemoveId === friend.id}
        removalBusy={!!pendingRemoveId}
        now={now}
      />
    );
  };

  return (
    <LobbyHubLayout header={<SocialNavigation active="friends" incomingCount={requestsQuery.data?.incomingCount ?? 0} />}>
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
          <div className="mt-5 space-y-5" aria-live="polite">
            {matchingFriends.length > 0 && (
              <section className="space-y-3">
                <SectionHeader title={t("socialScreen.yourFriends")} />
                {matchingFriends.map(renderFriend)}
              </section>
            )}
            {globalSearchActive && (
              <section className="space-y-3">
                {matchingFriends.length > 0 && searchResults.length > 0 && (
                  <SectionHeader title={t("socialScreen.otherPlayers")} />
                )}
                {isSearching ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="size-7 animate-spin text-brand-green" />
                  </div>
                ) : searchError ? (
                  <p className="pt-8 text-center font-poppins text-sm font-semibold uppercase text-brand-red-light">
                    {searchError}
                  </p>
                ) : searchResults.length === 0 ? (
                  matchingFriends.length === 0 && (
                    <div className="pt-8 text-center">
                      <h2 className="font-poppins text-xl md:text-2xl font-semibold uppercase text-white">
                        {t("socialScreen.noPlayersFound")}
                      </h2>
                      <p className="mt-2 font-poppins text-[11px] md:text-xs font-semibold uppercase text-white/50">
                        {t("socialScreen.tryDifferentUsername")}
                      </p>
                    </div>
                  )
                ) : (
                  searchResults.map((player) => (
                    <PlayerCard
                      key={player.id}
                      player={player}
                      index={0}
                      onSendRequest={handleSendRequest}
                      onRespond={() => {
                        setRequestsExpanded(true);
                        setQuery("");
                      }}
                      isPending={pendingTargetId === player.id}
                    />
                  ))
                )}
              </section>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-6">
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
                    <Disclosure
                      title={t("friendsPanel.requests")}
                      badge={incomingRequests.length}
                      expanded={requestsExpanded}
                      toggle={() => setRequestsExpanded((value) => !value)}
                    />
                    {requestsExpanded && incomingRequests.map((item, index) => (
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

                {friends.length > 0 &&
                  (presenceKnown ? (
                    <>
                      <section className="space-y-3">
                        <GroupHeader online title={t("socialScreen.onlineGroup", { count: onlineFriends.length })} />
                        {onlineFriends.length === 0 ? (
                          <p className="py-2 text-sm font-semibold text-white/45">{t("friendsPanel.noOnline")}</p>
                        ) : (
                          onlineFriends.map(renderFriend)
                        )}
                      </section>
                      {offlineFriends.length > 0 && (
                        <section className="space-y-3">
                          <GroupHeader online={false} title={t("socialScreen.offlineGroup", { count: offlineFriends.length })} />
                          {offlineFriends.map(renderFriend)}
                        </section>
                      )}
                    </>
                  ) : (
                    <section className="space-y-3">
                      <SectionHeader title={t("socialScreen.friendsList", { count: friends.length })} />
                      {orderedFriends.map(renderFriend)}
                    </section>
                  ))}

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
              </>
            )}
          </div>
        )}
      </div>
      <RemoveFriendDialog
        name={confirmRemoveName}
        returnFocusTo={lastRemoveId}
        onCancel={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          const id = confirmRemoveId;
          setConfirmRemoveId(null);
          if (id) void handleRemoveFriend(id);
        }}
      />
    </LobbyHubLayout>
  );
}
