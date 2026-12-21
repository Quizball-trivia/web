"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Globe2, MessageCircle, Search, UserPlus, Users, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useRealtimeMatchStore } from "@/stores/realtimeMatch.store";
import { usePathname, useRouter } from "next/navigation";
import { AvatarDisplay } from "@/components/AvatarDisplay";
import { useLocale } from "@/contexts/LocaleContext";
import { profileHandle } from "@/lib/hooks/useProfileNavigation";
import { useSocialFriends, type SocialPlayer } from "@/lib/queries/social.queries";
import { friendPresets, type FriendPreset, type FriendActivity } from "@/lib/realtime/friend-chat.types";
import * as Dialog from "@radix-ui/react-dialog";
import { useLiveFriends, useInviteFriend } from "./useLiveFriends";
import { FRIEND_CHAT_EVENT, presenceText, presenceTone, takePendingFriendChat } from "./friendPresence";
import "@/features/play-redesign/v2/SocialHub.css";
import "./LiveFriends.css";

const compact = (count: number) => (count > 99 ? "99+" : count);
function Portrait({ player }: { player: SocialPlayer }) {
  return (
    <AvatarDisplay
      size="sm"
      className="livePortrait"
      customization={player.avatarCustomization ?? { base: player.avatarUrl ?? undefined }}
    />
  );
}

export function LiveFriendsLauncher({ viewer, requests }: { viewer: string; requests: number }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const roster = useSocialFriends();
  const [open, setOpen] = useState(false);
  const [selected, select] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [offline, setOffline] = useState(false);
  const [limit, setLimit] = useState(30);
  const log = useRef<HTMLDivElement>(null);
  const peer = open && roster.data?.some((p) => p.id === selected) ? selected : null;
  const { list, history, send, visible } = useLiveFriends(viewer, peer, roster.dataUpdatedAt);
  const lobby = useRealtimeMatchStore((s) => s.lobby);
  const invites = useRealtimeMatchStore((s) => s.challengeInvites.length);
  const hosting = lobby?.hostUserId === viewer && lobby.status === "waiting" && lobby.mode === "friendly";
  const pathname = usePathname();
  const close = useCallback(() => {
    select(null);
    setOpen(false);
  }, []);
  useEffect(() => {
    const openChat = () => {
      const friendId = takePendingFriendChat();
      if (!friendId) return;
      select(friendId);
      setOpen(true);
    };
    openChat();
    window.addEventListener(FRIEND_CHAT_EVENT, openChat);
    return () => window.removeEventListener(FRIEND_CHAT_EVENT, openChat);
  }, []);
  const enterInvitedRoom = useCallback(
    (code: string) => {
      const room = "/friend/room/" + code;
      // A host already looking at this room can keep inviting more friends.
      if (pathname?.toLowerCase() === room.toLowerCase()) return;
      useRealtimeMatchStore.getState().beginLobbyHandoff(code);
      close();
      router.push(room + "?source=challenge");
    },
    [close, pathname, router],
  );
  const { pending, inSession, sent, invite } = useInviteFriend(
    hosting ? lobby.lobbyId : undefined,
    enterInvitedRoom,
  );
  const client = useQueryClient();
  const lastMissing = useRef("");
  useEffect(() => {
    if (!roster.data || !list.data) return;
    const known = new Set(roster.data.map((p) => p.id));
    const missing = list.data
      .filter((a) => !known.has(a.friendId))
      .map((a) => a.friendId)
      .sort()
      .join(",");
    if (missing && missing !== lastMissing.current) {
      void client.invalidateQueries({ queryKey: queryKeys.social.friends() });
    }
    lastMissing.current = missing;
    // The roster decides: a friend added a moment ago is missing from the activity list until it refetches.
    if (selected && !known.has(selected)) queueMicrotask(() => select(null));
  }, [client, list.data, roster.data, selected]);
  const people = useMemo(() => {
    const byId = new Map(roster.data?.map((p) => [p.id, p]));
    return (list.data ?? [])
      .flatMap((activity) => {
        const player = byId.get(activity.friendId);
        return player ? [{ player, activity }] : [];
      })
      .sort(
        (a, b) =>
          Number(!!b.activity.unread) - Number(!!a.activity.unread) ||
          Number(b.activity.status === "hosting") - Number(a.activity.status === "hosting"),
      );
  }, [roster.data, list.data]);
  const active = people.find((p) => p.player.id === peer);
  const online = people.filter((p) => p.activity.status !== "offline");
  const away = people.filter((p) => p.activity.status === "offline");
  const unseen = people.reduce((sum, p) => sum + (p.activity.unread?.count ?? 0), 0);
  const alerts = requests + unseen + invites;
  const title = t("socialScreen.friends");
  const term = search.trim().toLocaleLowerCase(locale);
  const rows = term
    ? people.filter(({ player }) => player.nickname?.toLocaleLowerCase(locale).includes(term))
    : offline
      ? away
      : online;
  const nickname = (p: SocialPlayer) => p.nickname || t("leaderboard.colPlayer");
  function label(p: FriendPreset) {
    return p === "game" || p === "again" || p === "come" ? t(`friendsPanel.${p}`) : p;
  }
  const status = (a: FriendActivity) => presenceText(a, t);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history.data, active?.player.id]);
  function navigate(path: string) {
    close();
    router.push(path);
  }
  function tab(value: boolean) {
    setOffline(value);
    setSearch("");
    setLimit(30);
  }
  const closeButton = (
    <Dialog.Close aria-label={t("friendsPanel.close")}>
      <X />
    </Dialog.Close>
  );
  const panel = !open ? null : active ? (
    <>
      <div className="line">
        <button aria-label={t("friendsPanel.back")} onClick={() => select(null)}>
          <ArrowLeft />
        </button>
        <Portrait player={active.player} />
        <Dialog.Title asChild>
          <strong className="grow friendDetails">
            <bdi title={nickname(active.player)}>{nickname(active.player)}</bdi>
            <small className={{ free: "green", busy: "busy", idle: "idle", offline: "" }[presenceTone(active.activity)]}>
              {status(active.activity)}
            </small>
          </strong>
        </Dialog.Title>
        {closeButton}
      </div>
      <div className="thread">
        <div ref={log} role="log" aria-label={t("friendsPanel.chat", { name: nickname(active.player) })}>
          {history.isError ? (
            <p>{t("errors.INTERNAL_ERROR")}</p>
          ) : !history.data ? (
            <p>{t("common.loading")}</p>
          ) : !history.data.length ? (
            <p>{t("friendsPanel.hello", { name: nickname(active.player) })}</p>
          ) : (
            history.data.map((message) =>
              message.from === viewer ? (
                <div key={message.id}>{label(message.preset)}</div>
              ) : (
                <section key={message.id} className="reply">
                  <Portrait player={active.player} />
                  <span>{label(message.preset)}</span>
                </section>
              ),
            )
          )}
        </div>
        <div className="quick">
          {friendPresets.map((preset) => (
            <button
              key={preset}
              disabled={!visible || send.isPending || history.isError}
              onClick={() => send.mutate({ friendId: active.player.id, preset })}
            >
              {label(preset)}
            </button>
          ))}
        </div>
      </div>
    </>
  ) : (
    <>
      <div className="line">
        <Dialog.Title>{title}</Dialog.Title>
        <span className="badge">{t("friendsPanel.count", { count: online.length })}</span>
        {closeButton}
      </div>
      <button
        className="requests"
        onClick={() => {
          close();
          const hash = requests ? "#friends" : "#find";
          if (window.location.pathname === "/social") {
            window.location.hash = hash;
            window.dispatchEvent(new Event("hashchange"));
          } else router.push("/social" + hash);
        }}
      >
        <UserPlus />
        {t(requests ? "friendsPanel.requests" : "socialScreen.findFriends")}
        <b>{requests || ""}</b>
        <ChevronRight />
      </button>
      <button className="requests lobbyShortcut" onClick={() => navigate("/play/friend")}>
        <Globe2 />
        {t("navigation.rooms")}
        <ChevronRight />
      </button>
      <label className="roomSearch friendFilter">
        <Search />
        <input
          type="search"
          aria-label={t("friendsPanel.search")}
          placeholder={t("friendsPanel.search")}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(30);
          }}
        />
      </label>
      <div className="presenceTabs">
        <button aria-pressed={!offline && !term} onClick={() => tab(false)}>
          {t("playSeason3.online")} · {online.length}
        </button>
        <button aria-pressed={offline && !term} onClick={() => tab(true)}>
          {t("friendsPanel.offline")} · {away.length}
          {away.some((p) => p.activity.unread) && <i className="unseenDot" />}
        </button>
      </div>
      <div className="friendScroll" key={term || String(offline)}>
        {roster.isError || list.isError ? (
          <p>{t("social.errorFriendsLoad")}</p>
        ) : !list.data || !roster.data ? (
          <p>{t("common.loading")}</p>
        ) : !rows.length ? (
          <p>
            {t(term ? "friendsPanel.empty" : offline ? "friendsPanel.noOffline" : "friendsPanel.noOnline")}
          </p>
        ) : (
          rows.slice(0, limit).map(({ player, activity: a }) => {
            const name = nickname(player);
            const joined = lobby?.members.some((member) => member.userId === player.id);
            const tone = presenceTone(a);
            const busy = tone === "busy" || joined;
            const invited = sent.includes(player.id);
            return (
              <div key={player.id} className="person">
                <div className="line">
                  <button
                    className="identity"
                    onClick={() => navigate("/profile/" + profileHandle(player.id, player.nickname))}
                  >
                    <Portrait player={player} />
                    <span className="friendDetails">
                      <bdi title={name}>{name}</bdi>
                      <small className={busy ? "busy" : tone === "idle" ? "idle" : tone === "offline" ? "" : "green"}>
                        ● {status(a)}
                      </small>
                      {a.unread && <small className="latest">{label(a.unread.last)}</small>}
                    </span>
                  </button>
                  <button
                    className={a.unread ? "square unread" : "square"}
                    aria-label={t("friendsPanel.chat", { name }) + (a.unread ? " · " + a.unread.count : "")}
                    onClick={() => select(player.id)}
                  >
                    <MessageCircle />
                    {a.unread && <b>{a.unread.count}</b>}
                  </button>
                  {a.status === "hosting" ? (
                    <button
                      className="join"
                      disabled={!visible || !a.inviteCode || inSession || !!pending}
                      onClick={() => navigate("/friend/room/" + a.inviteCode + "?source=public_lobby")}
                    >
                      {t(a.inviteCode ? "friendPlay.join" : "friendsPanel.full")}
                    </button>
                  ) : (
                    a.status !== "offline" && (
                      <button
                        className="yellow"
                        disabled={busy || a.canInvite === false || invited || !visible || (!hosting && inSession) || !!pending}
                        onClick={() => invite(player.id)}
                      >
                        {joined
                          ? t("friendsPanel.joined")
                          : invited
                            ? t("socialScreen.sent")
                            : busy
                              ? t("friendsPanel.busy")
                              : pending === player.id
                                ? "…"
                                : t("friend.gridInvite")}
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
        {rows.length > limit && (
          <button onClick={() => setLimit((n) => n + 30)}>
            {t("friendsPanel.more", { count: rows.length - limit })}
          </button>
        )}
      </div>
    </>
  );
  return (
    <div className="qbHub friendsColumn liveFriends" lang={locale}>
      <Dialog.Root modal={false} open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
        <Dialog.Trigger
          className="friendsTrigger"
          aria-label={t("friendsPanel.trigger", { count: online.length, alerts })}
        >
          <Users />
          {compact(online.length)}
          {alerts > 0 && <b>{compact(alerts)}</b>}
        </Dialog.Trigger>
        <Dialog.Content className="friendsList" aria-describedby={undefined}>
          {panel}
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
