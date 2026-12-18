import { lobbyErrorKey } from "@/lib/lobby/lobbyErrors";
import { useState } from "react";
import { Plus, Lock, Globe, ArrowRight, Loader2, Hash } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { trackFriendInviteAccepted } from "@/lib/analytics/game-events";
import { useLocale } from "@/contexts/LocaleContext";
import { extractFriendInviteCode } from "@/lib/friend/inviteCode";
import { useLobbyCommandMachine } from "../hooks/useLobbyCommandMachine";

type Action = "create" | "join";

interface CreateJoinPanelProps {
  initialAction?: Action | null;
  disabled?: boolean;
  onActionTriggered?: (source: "create" | "manual_code") => void;
  onFailure?: () => void;
}

const triggerStyle =
  "flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center font-poppins text-sm font-bold leading-tight transition hover:brightness-110 active:scale-[.98] disabled:opacity-50 sm:px-5";
const dialogStyle =
  "max-h-[90dvh] overflow-y-auto rounded-3xl border-white/10 bg-linear-to-b from-brand-blue to-lobby-deep font-poppins text-white sm:max-w-md";
const submitStyle =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-yellow px-4 py-3 text-base font-bold text-black transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50";

export function CreateJoinPanel({
  initialAction = null,
  disabled,
  onActionTriggered,
  onFailure,
}: CreateJoinPanelProps) {
  const { t } = useLocale();
  const [action, setAction] = useState(initialAction);
  const [inviteCode, setInviteCode] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const { createLobby, joinByCode, isBusy, isCreating, isJoining } = useLobbyCommandMachine();

  function changeAction(next: Action | null) {
    if (isBusy) return;
    if (next === "create") setIsPublic(false);
    setAction(next);
    if (next === null && initialAction) {
      const url = new URL(window.location.href);
      url.searchParams.delete("tab");
      window.history.replaceState(null, "", url);
    }
  }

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
    <div className="grid min-w-0 grid-cols-2 gap-2 md:my-3 md:gap-3">
      <Dialog open={action === "join"} onOpenChange={(open) => changeAction(open ? "join" : null)}>
        <DialogTrigger asChild>
          <button type="button" disabled={disabled} className={`${triggerStyle} bg-brand-blue text-white`}>
            <Hash aria-hidden className="size-5 shrink-0" />
            <span className="[overflow-wrap:anywhere]">{t("friendHub.joinByCode")}</span>
          </button>
        </DialogTrigger>
        <DialogContent className={dialogStyle}>
          <DialogTitle className="pr-6 text-2xl font-extrabold uppercase">
            {t("friend.haveACode")} <span className="text-brand-yellow">{t("friend.codeSuffix")}</span>
          </DialogTitle>
          <DialogDescription className="text-white/85">{t("friend.haveACodeHint")}</DialogDescription>
          <form
            className="grid gap-4"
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
              spellCheck={false}
              disabled={isBusy}
              aria-label={t("friend.roomCodePlaceholder")}
              placeholder={t("friend.roomCodePlaceholder")}
              className="h-16 w-full min-w-0 rounded-2xl border-none bg-black/25 px-3 text-center text-lg font-bold uppercase tracking-widest text-white outline-none placeholder:text-white/60 focus:ring-2 focus:ring-white"
            />
            <button
              type="submit"
              disabled={isBusy || !inviteCode.trim()}
              aria-busy={isJoining}
              className={submitStyle}
            >
              {isJoining ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
              {t(isJoining ? "friend.joining" : "friend.joinLobby")}
            </button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={action === "create"} onOpenChange={(open) => changeAction(open ? "create" : null)}>
        <DialogTrigger asChild>
          <button type="button" disabled={disabled} className={`${triggerStyle} bg-brand-yellow text-black`}>
            <Plus aria-hidden strokeWidth={3} className="size-5 shrink-0" />
            <span className="[overflow-wrap:anywhere]">{t("friend.createRoom")}</span>
          </button>
        </DialogTrigger>
        <DialogContent className={dialogStyle}>
          <DialogTitle className="pr-6 text-2xl font-extrabold uppercase">
            {t("friend.startNewLobby")} <span className="text-brand-yellow">{t("friend.lobbySuffix")}</span>
          </DialogTitle>
          <DialogDescription className="text-white/85">{t("friend.startNewLobbyHint")}</DialogDescription>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-black/25 p-4">
            <div className="space-y-1">
              <label htmlFor="public-mode" className="flex items-center gap-2 font-bold">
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
              className="h-6 w-11 cursor-pointer border-2 border-transparent data-[state=unchecked]:bg-white/30! data-[state=checked]:bg-brand-green! [&>span]:size-5 [&>span]:bg-white! [&>span[data-state=checked]]:translate-x-5"
            />
          </div>
          <button
            type="button"
            onClick={() => void submit("create")}
            disabled={isBusy}
            aria-busy={isCreating}
            className={submitStyle}
          >
            {isCreating ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Plus className="size-5" strokeWidth={3} />
            )}
            {t(isCreating ? "friend.creating" : "friend.createRoom")}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
