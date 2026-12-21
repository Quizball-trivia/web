import { lobbyErrorKey } from "@/lib/lobby/lobbyErrors";
import { useState } from "react";
import { Plus, Lock, Globe, ArrowRight, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { trackFriendInviteAccepted } from "@/lib/analytics/game-events";
import { useLocale } from "@/contexts/LocaleContext";
import { extractFriendInviteCode } from "@/lib/friend/inviteCode";
import { useLobbyCommandMachine } from "../hooks/useLobbyCommandMachine";

type Action = "create" | "join";

/** Create, join by code and (below it, on the page) the public rooms, all on one screen without dialogs (owner 12-20). */

interface CreateJoinPanelProps {
  initialAction?: Action | null;
  disabled?: boolean;
  onActionTriggered?: (source: "create" | "manual_code") => void;
  onFailure?: () => void;
}

const cardStyle =
  "flex min-w-0 flex-col gap-3 rounded-3xl bg-linear-to-b from-brand-blue to-lobby-deep p-4 font-poppins text-white md:p-5";
const submitStyle =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow px-4 py-3 text-base font-bold text-black transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50";

export function CreateJoinPanel({
  initialAction = null,
  disabled,
  onActionTriggered,
  onFailure,
}: CreateJoinPanelProps) {
  const { t } = useLocale();
  const [inviteCode, setInviteCode] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const { createLobby, joinByCode, isBusy, isCreating, isJoining } = useLobbyCommandMachine();

  async function submit(mode: Action) {
    if (isBusy || disabled) return;
    const code = mode === "join" ? extractFriendInviteCode(inviteCode) : null;
    if (mode === "join" && !code) {
      toast.error(t("friend.enterValidCode"));
      return;
    }
    if (code) {
      try {
        trackFriendInviteAccepted(code);
      } catch (error) {
        console.error("Analytics trackFriendInviteAccepted failed", error);
      }
    }
    onActionTriggered?.(code ? "manual_code" : "create");
    const result = code
      ? await joinByCode(code)
      : await createLobby({ mode: "friendly", isPublic });
    if (!result || !result.ok) {
      onFailure?.();
      if (result) toast.error(t(lobbyErrorKey(result.code, code ? "join" : "create")));
    }
  }

  return (
    <div className="mb-6 grid min-w-0 gap-3 md:grid-cols-2 md:gap-4" data-rooms-actions>
      <section className={cardStyle} aria-labelledby="rooms-create-title">
        <h2 id="rooms-create-title" className="text-lg font-extrabold uppercase">
          {t("friend.startNewLobby")} <span className="text-brand-yellow">{t("friend.lobbySuffix")}</span>
        </h2>
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-black/25 p-3">
          <div className="min-w-0 space-y-0.5">
            <label htmlFor="public-mode" className="flex items-center gap-2 text-sm font-bold">
              {isPublic ? <Globe className="size-4 text-brand-yellow" /> : <Lock className="size-4" />}
              {t("friend.publicRoom")}
            </label>
            <p className="text-xs text-white/80">
              {t(isPublic ? "friend.publicAnyoneCanFind" : "friend.publicCodeOnly")}
            </p>
          </div>
          <Switch
            id="public-mode"
            disabled={isBusy}
            checked={isPublic}
            onCheckedChange={setIsPublic}
            className="h-6 w-11 shrink-0 cursor-pointer border-2 border-transparent data-[state=unchecked]:bg-white/30! data-[state=checked]:bg-brand-green! [&>span]:size-5 [&>span]:bg-white! [&>span[data-state=checked]]:translate-x-5"
          />
        </div>
        <button
          type="button"
          onClick={() => void submit("create")}
          disabled={isBusy || disabled}
          aria-busy={isCreating}
          className={submitStyle}
        >
          {isCreating ? <Loader2 className="size-5 animate-spin" /> : <Plus className="size-5" strokeWidth={3} />}
          {t(isCreating ? "friend.creating" : "friend.createRoom")}
        </button>
      </section>
      <section className={cardStyle} aria-labelledby="rooms-join-title">
        <h2 id="rooms-join-title" className="text-lg font-extrabold uppercase">
          {t("friend.haveACode")} <span className="text-brand-yellow">{t("friend.codeSuffix")}</span>
        </h2>
        <p className="text-sm text-white/80">{t("friend.haveACodeHint")}</p>
        <form
          className="mt-auto flex min-w-0 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submit("join");
          }}
        >
          <input
            id="invite-code"
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            maxLength={256}
            autoComplete="off"
            autoFocus={initialAction === "join"}
            spellCheck={false}
            disabled={isBusy}
            aria-label={t("friend.roomCodePlaceholder")}
            placeholder={t("friend.roomCodePlaceholder")}
            className="h-14 w-full min-w-0 flex-1 rounded-2xl border-none bg-black/25 px-3 text-center text-base font-bold uppercase tracking-widest text-white outline-none placeholder:text-white/60 focus:ring-2 focus:ring-white"
          />
          <button
            type="submit"
            disabled={isBusy || disabled || !inviteCode.trim()}
            aria-busy={isJoining}
            className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-base font-bold text-black transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isJoining ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
            <span className="max-sm:sr-only">{t(isJoining ? "friend.joining" : "friendPlay.join")}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
