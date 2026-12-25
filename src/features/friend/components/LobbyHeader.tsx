import { useState } from "react";
import { AvatarDisplay } from "@/components/AvatarDisplay";
import { SeatFlairAvatar, SeatFlairTitle } from "@/features/flair/SeatFlair";
import { HostCrown } from "./host/HostControls";
import { DEFAULT_AVATAR_PRIMARY, DEFAULT_AVATAR_SECONDARY } from "@/lib/avatars";
import type { HeadToHeadSummary } from "@/lib/domain";
import type { LobbyMember } from "@/lib/realtime/socket.types";
import { buildFriendInvitePath, buildFriendInviteUrl } from "@/lib/auth/postAuthRedirect";
import { copyToClipboard } from "@/utils/clipboard";
import { cn } from "@/lib/utils";
import { Check, Copy, Users } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { trackFriendInviteSent } from "@/lib/analytics/game-events";

interface LobbyHeaderProps {
  rosterScene?: React.ReactNode;
  lobbyName?: string | null;
  lobbyCode: string | null;
  me?: LobbyMember;
  members: LobbyMember[];
  h2hSummary: HeadToHeadSummary | null;
  /** Max players for the current mode (classic 2, party quiz 6, ranked sim 2). */
  /** Null while the server has not said how many seats the room has. */
  maxMembers: number | null;
  /** The host taps another member to hand them the room; absent for everyone else. */
  onPickHost?: (userId: string) => void;
}

const labelStyle = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  fontSize: 11,
  letterSpacing: '0.08em',
} as const;

const pillStyle = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 12,
  fontWeight: 600,
} as const;

const inviteRowHeight = 'h-7';

function InviteCopyButton({
  onClick,
  disabled,
  ariaLabel,
}: {
  onClick: () => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        inviteRowHeight,
        'flex w-7 shrink-0 items-center justify-center rounded-[8px]',
        'border border-brand-yellow/55 bg-brand-yellow/20 text-brand-yellow',
        'transition-colors hover:border-brand-yellow hover:bg-brand-yellow/35',
        'disabled:pointer-events-none disabled:opacity-40',
      )}
    >
      <Copy className="size-3.5" strokeWidth={2.5} />
    </button>
  );
}

export function LobbyHeader({
  rosterScene,
  lobbyName,
  lobbyCode,
  me,
  members,
  h2hSummary,
  maxMembers,
  onPickHost,
}: LobbyHeaderProps) {
  const { t } = useLocale();
  const inviteUrl = lobbyCode ? buildFriendInviteUrl(lobbyCode) : null;
  const invitePath = lobbyCode ? buildFriendInvitePath(lobbyCode) : null;

  const copyCode = async () => {
    if (!lobbyCode) return;
    const success = await copyToClipboard(lobbyCode);
    if (success) {
      try {
        trackFriendInviteSent('code_copy');
      } catch (error) {
        console.error('Analytics trackFriendInviteSent failed', error);
      }
      toast.success(t("friend.roomCodeCopied"));
    }
  };

  const copyInviteLink = async () => {
    if (!inviteUrl) return;
    const success = await copyToClipboard(inviteUrl);
    if (success) {
      try {
        trackFriendInviteSent('link_copy');
      } catch (error) {
        console.error('Analytics trackFriendInviteSent failed', error);
      }
      toast.success(t("friend.inviteLinkCopied"));
    }
  };

  const [details, setDetails] = useState(false);
  const roster = members.length > 0 ? members : me ? [me] : [];
  const opponents = roster.filter((member) => member.userId !== me?.userId);
  const showHeadToHead = Boolean(h2hSummary && opponents.length === 1 && h2hSummary.total > 0);

  const poppins = "'Poppins', sans-serif";

  return (
    <>
      <div className="rounded-t-[20px] bg-surface-card/40 p-5 pb-3 mb-0!">
        <div className="flex flex-row items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1
              className="uppercase text-white"
              style={{ fontFamily: poppins, fontWeight: 600, fontSize: 'clamp(18px, 2.2vw, 24px)', lineHeight: 1.05 }}
            >
              {lobbyName || t("friend.friendlyLobby")}
            </h1>

            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="shrink-0 uppercase text-white/55" style={labelStyle}>
                  {t("appShell.code")}
                </span>
                <span
                  className={cn(
                    inviteRowHeight,
                    'inline-flex shrink-0 select-all items-center rounded-[8px] bg-surface-deep px-2 font-mono uppercase tracking-wider text-white',
                  )}
                  style={pillStyle}
                >
                  {lobbyCode || "..."}
                </span>
                <InviteCopyButton
                  onClick={() => void copyCode()}
                  disabled={!lobbyCode}
                  ariaLabel={t("friend.copyLobbyCode")}
                />
              </div>

              <div className="flex min-w-0 max-w-full items-center gap-1.5">
                <span className="shrink-0 uppercase text-white/55" style={labelStyle}>
                  {t("friend.inviteLinkLabel")}
                </span>
                <span
                  className={cn(
                    inviteRowHeight,
                    'inline-flex min-w-0 max-w-[9.5rem] select-all items-center truncate rounded-[8px] bg-surface-deep px-2 font-mono text-white sm:max-w-[13rem]',
                  )}
                  style={pillStyle}
                  title={inviteUrl ?? undefined}
                >
                  {invitePath || "..."}
                </span>
                <InviteCopyButton
                  onClick={() => void copyInviteLink()}
                  disabled={!inviteUrl}
                  ariaLabel={t("friend.copyInviteLink")}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="text-right">
              <div
                className="uppercase text-white/45"
                style={{ fontFamily: poppins, fontWeight: 600, fontSize: 10, letterSpacing: '0.18em' }}
              >
                {t("friend.lobbySize")}
              </div>
              <div
                className="mt-1 text-white tabular-nums"
                style={{ fontFamily: poppins, fontWeight: 600, fontSize: 22, lineHeight: 1 }}
              >
                {roster.length}
                {maxMembers !== null && <span className="ml-1 text-sm text-white/45">/ {maxMembers}</span>}
              </div>
            </div>

            {showHeadToHead ? (
              <div className="text-right">
                <div
                  className="uppercase text-white/45"
                  style={{ fontFamily: poppins, fontWeight: 600, fontSize: 10, letterSpacing: '0.18em' }}
                >
                  {t("friend.headToHead")}
                </div>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <span
                    className="text-brand-cyan tabular-nums"
                    style={{ fontFamily: poppins, fontWeight: 600, fontSize: 16 }}
                  >
                    {h2hSummary?.winsA ?? 0}
                  </span>
                  <span className="text-[10px] text-white/45">-</span>
                  <span
                    className="text-brand-red-soft tabular-nums"
                    style={{ fontFamily: poppins, fontWeight: 600, fontSize: 16 }}
                  >
                    {h2hSummary?.winsB ?? 0}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>

      </div>
      {rosterScene && (
        <div className={cn("relative mb-0!", details && "[&_[data-winter-pitch]]:rounded-b-none!")}>
          {rosterScene}
          <button type="button" aria-expanded={details} onClick={() => setDetails(!details)}
            className="absolute top-2 left-2 flex min-h-11 items-center gap-2 rounded-xl bg-black/65 px-3 text-xs text-white">
            <Users size={16}/>{t("friend.lobbySize")} {roster.length}{maxMembers !== null && `/${maxMembers}`}
          </button>
        </div>
      )}
      {(!rosterScene || details) && <div className="sticky top-0 z-20 flex gap-5 overflow-x-auto rounded-b-[20px] bg-surface-card/95 px-5 py-3 backdrop-blur-md xl:top-16">

          {roster.map((member) => {
            const isMe = member.userId === me?.userId;
            const avatarBase =
              member.avatarUrl ?? (isMe ? DEFAULT_AVATAR_PRIMARY : DEFAULT_AVATAR_SECONDARY);
            const pickable = Boolean(onPickHost) && !isMe;

            return (
              <div
                key={member.userId}
                className="flex shrink-0 items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    {pickable && (
                      <button type="button" data-pick-host={member.userId} onClick={() => onPickHost?.(member.userId)}
                        aria-label={t("lobbyHost.managePlayer", { name: member.username })} title={t("lobbyHost.managePlayer", { name: member.username })}
                        className="absolute inset-0 z-30 rounded-full ring-brand-yellow transition-shadow hover:ring-2 focus-visible:ring-2 focus-visible:outline-none" />
                    )}
                    <SeatFlairAvatar
                      customization={member.avatarCustomization ?? { base: avatarBase }}
                      flair={member.flair}
                      width={52}
                      fallback={
                        <AvatarDisplay
                          customization={member.avatarCustomization ?? { base: avatarBase }}
                          size="md"
                          className="rounded-full"
                        />
                      }
                    />
                    {member.isReady ? (
                      <span
                        aria-label={t("friend.ready")}
                        title={t("friend.ready")}
                        className="absolute -top-2 left-1/2 z-20 flex size-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-surface-card bg-brand-green text-white shadow-[0_4px_12px_rgba(88,204,2,0.45)]"
                      >
                        <Check className="size-4" strokeWidth={3.5} />
                      </span>
                    ) : null}
                    {member.isHost ? <HostCrown className="absolute -top-2 -right-3 z-20" /> : null}
                  </div>

                  <div className="max-w-28">
                  <div
                    className="truncate text-white max-w-full"
                    style={{ fontFamily: poppins, fontWeight: 600, fontSize: 14 }}
                  >
                    {member.username}
                  </div>
                  <SeatFlairTitle flair={member.flair} className="mt-0.5 justify-center" />
                  {member.isGuest && (
                    <div
                      className="mt-0.5 rounded-full bg-white/10 px-1.5 py-[1px] uppercase text-white/60"
                      style={{ fontFamily: poppins, fontWeight: 600, fontSize: 8, letterSpacing: '0.08em' }}
                    >
                      {t("friend.guestBadge")}
                    </div>
                  )}
                  <div
                    className="mt-0.5 uppercase text-white/45 text-center"
                    style={{ fontFamily: poppins, fontWeight: 600, fontSize: 10, letterSpacing: '0.16em' }}
                  >
                    {isMe ? t("friend.you") : member.isReady ? t("friend.ready") : t("friend.waiting")}
                  </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>}
    </>
  );
}
