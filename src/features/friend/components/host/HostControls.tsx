"use client";

import { DuelAvatar, seatAvatar } from "@/features/duel/DuelAvatar";
import { useEffect, useRef, useState } from "react";
import { useModalFocus } from "@/features/awards/ceremony/modal";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, Crown, Loader2, Users, UserX } from "lucide-react";
import { ModalCloseButton } from "@/components/shared/ModalCloseButton";
import { useLocale } from "@/contexts/LocaleContext";
import type { LobbyMember } from "@/lib/realtime/socket.types";
import { cn } from "@/lib/utils";

/** The crown on the host's avatar: who hosts must be obvious at a glance. */
export function HostCrown({ className }: { className?: string }) {
  const { t } = useLocale();
  return (
    <span data-host-crown="" title={t("lobbyHost.host")}
      className={cn("inline-flex items-center gap-1 rounded-full bg-brand-yellow px-1.5 py-0.5 text-[10px] font-black uppercase leading-none tracking-wide text-black shadow-[0_2px_8px_rgba(0,0,0,0.35)]", className)}>
      <Crown className="size-3" strokeWidth={2.75} aria-hidden="true" />
      {t("lobbyHost.host")}
    </span>
  );
}

/** "Host: Ana" for everyone; the host also gets "Manage players" while there is someone else in the room. */
export function HostStrip({ members, myUserId, onManage }: {
  members: readonly LobbyMember[];
  myUserId: string | null;
  onManage: () => void;
}) {
  const { t } = useLocale();
  const host = members.find((member) => member.isHost) ?? null;
  if (!host) return null;
  const mine = host.userId === myUserId;
  return (
    <div data-host-strip="" className="flex min-h-12 items-center gap-3 rounded-[14px] border border-brand-yellow/40 bg-brand-yellow/10 px-3 py-2">
      <Crown className="size-5 shrink-0 text-brand-yellow" strokeWidth={2.5} aria-hidden="true" />
      <p className="min-w-0 flex-1 truncate text-sm font-bold text-white">
        {mine ? t("lobbyHost.youAreHost") : t("lobbyHost.hostIs", { name: host.username })}
        {mine && members.length > 1 && <span className="ml-2 hidden text-xs font-semibold text-white/60 sm:inline">{t("lobbyHost.tapToManage")}</span>}
      </p>
      {mine && members.length > 1 && (
        <button type="button" data-manage-players="" onClick={onManage}
          className="min-h-9 shrink-0 rounded-full bg-brand-yellow px-3 text-xs font-black text-black transition-transform active:scale-[0.98]">
          {t("lobbyHost.managePlayers")}
        </button>
      )}
    </div>
  );
}

/**
 * The host's players: pick who hosts next, or remove someone. Every other member in one list (one row with one friend,
 * a scrolling list with nine); a member tapped on the roster arrives already picked. Removing asks once more, in the
 * player's own row.
 */
export function ManagePlayersSheet({ open, members, myUserId, initial, busy, removing, onConfirm, onRemove, onClose }: {
  open: boolean;
  members: readonly LobbyMember[];
  myUserId: string | null;
  /** The member tapped on the roster, picked already. */
  initial: string | null;
  /** A hand-over or a removal is on its way. */
  busy: boolean;
  /** The member being removed right now. */
  removing: string | null;
  onConfirm: (userId: string) => void;
  onRemove: (userId: string) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const others = members.filter((member) => member.userId !== myUserId);
  const [picked, setPicked] = useState<string | null>(initial);
  const [asking, setAsking] = useState<string | null>(null);
  /** Cancelled for this member: focus goes back to their remove button. */
  const [refocus, setRefocus] = useState<string | null>(null);
  const [pickedFor, setPickedFor] = useState({ open, initial });
  // Each opening starts from the member it was opened for.
  if (pickedFor.open !== open || pickedFor.initial !== initial) {
    setPickedFor({ open, initial });
    setPicked(initial);
    setAsking(null);
    setRefocus(null);
  }
  // One other member is picked for you; a picked member who left clears the pick (never moves it to someone else).
  const choice = picked !== null
    ? others.find((member) => member.userId === picked) ?? null
    : others.length === 1 ? others[0] : null;
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog, open);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !busy && onClose()}>
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="manage-players-title" data-manage-players-sheet=""
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[88vh] w-full max-w-[440px] flex-col rounded-t-[28px] bg-brand-blue outline-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6 shadow-[0_30px_80px_rgba(22,69,255,0.45)] ring-1 ring-white/20 sm:rounded-[28px]"
            style={{ backgroundImage: "radial-gradient(120% 60% at 50% 0%, rgba(255,255,255,0.18), transparent 60%), linear-gradient(180deg, transparent 40%, rgba(6,16,61,0.55) 100%)" }}>
            <div className="absolute end-3 top-3">
              <ModalCloseButton onClose={() => !busy && onClose()} />
            </div>
            <h2 id="manage-players-title" className="flex min-h-13 items-center gap-2 pe-16 text-2xl font-black leading-tight text-white">
              <Users className="size-6 shrink-0 text-brand-yellow" strokeWidth={2.5} aria-hidden="true" />
              {t("lobbyHost.managePlayers")}
            </h2>
            <p className="mt-2 text-sm font-medium leading-snug text-white/80">{t("lobbyHost.manageSub")}</p>
            {others.length === 0 ? (
              <p className="mt-5 text-sm font-semibold text-white/80">{t("lobbyHost.noOne")}</p>
            ) : (
              <ul role="radiogroup" aria-labelledby="manage-players-title" className="mt-4 -mx-1 flex-1 space-y-2 overflow-y-auto p-1">
                {others.map((member) => {
                  const selected = choice?.userId === member.userId;
                  if (asking === member.userId) {
                    return (
                      <li key={member.userId} data-remove-ask={member.userId} className="rounded-2xl bg-black/35 p-3 ring-2 ring-brand-red">
                        <p role="alert" className="text-sm font-bold leading-snug text-white">{t("lobbyHost.removeAsk", { name: member.username })}</p>
                        <div className="mt-3 flex gap-2">
                          <button type="button" autoFocus disabled={busy} onClick={() => { setAsking(null); setRefocus(member.userId); }}
                            className="min-h-11 flex-1 rounded-xl bg-white/15 px-3 text-sm font-black text-white disabled:opacity-50">
                            {t("lobbyHost.cancel")}
                          </button>
                          <button type="button" data-confirm-remove="" disabled={busy} onClick={() => onRemove(member.userId)}
                            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-red px-3 text-sm font-black text-white disabled:opacity-60">
                            {removing === member.userId ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <UserX className="size-4" strokeWidth={2.5} aria-hidden="true" />}
                            {t("lobbyHost.remove")}
                          </button>
                        </div>
                      </li>
                    );
                  }
                  return (
                    <li key={member.userId} className="flex items-stretch gap-2">
                      <button type="button" role="radio" aria-checked={selected} data-host-candidate={member.userId} disabled={busy}
                        onClick={() => setPicked(member.userId)}
                        className={cn("flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2 text-start ring-2 transition-colors",
                          selected ? "bg-white/20 ring-brand-yellow" : "bg-black/20 ring-transparent hover:bg-black/30")}>
                        <DuelAvatar size="sm" flair={member.flair} customization={seatAvatar(member)} />
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-[15px] font-black text-white">{member.username}</b>
                          {member.isGuest && <span className="text-[11px] font-semibold uppercase tracking-wide text-white/55">{t("friend.guestBadge")}</span>}
                        </span>
                        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2", selected ? "border-brand-yellow bg-brand-yellow text-black" : "border-white/40")}>
                          {selected && <Check className="size-4" strokeWidth={3.5} aria-hidden="true" />}
                        </span>
                      </button>
                      <button type="button" data-remove-player={member.userId} autoFocus={refocus === member.userId} disabled={busy} onClick={() => { setAsking(member.userId); setRefocus(null); }}
                        aria-label={t("lobbyHost.removeNamed", { name: member.username })} title={t("lobbyHost.removeNamed", { name: member.username })}
                        className="grid w-14 shrink-0 place-items-center rounded-2xl bg-brand-red text-white transition-[filter] hover:brightness-110 disabled:opacity-50">
                        <UserX className="size-5" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {others.length > 0 && (
              <button type="button" data-confirm-host="" disabled={!choice || busy} onClick={() => choice && onConfirm(choice.userId)}
                className="mt-4 flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-brand-yellow text-base font-black text-black transition-transform active:scale-[0.99] disabled:opacity-50">
                {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Crown className="size-5" strokeWidth={2.5} aria-hidden="true" />}
                {choice ? t("lobbyHost.confirm", { name: choice.username }) : t("lobbyHost.makeHost")}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
