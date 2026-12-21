"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, Lock, Menu, Pencil, X } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AccountMenuContent } from "@/components/layout/app-shell/AccountMenuContent";
import { AppShellLogoutDialog } from "@/components/layout/app-shell/AppShellLogoutDialog";
import { useNicknameQuota } from "@/features/profile/season3/useNicknameQuota";
import { useOwnBestRankState } from "@/features/profile/season3/useOwnBestRank";
import { useSaveNickname } from "@/features/profile/useSaveNickname";
import { NewDot } from "@/features/unlock/NewDot";
import { useHasNewUnlocks } from "@/features/unlock/newUnlocks";
import { useLogOut } from "@/lib/auth/useLogOut";
import { useAuthStore } from "@/stores/auth.store";
import s from "./PlayProfile.module.css";

// The app shell's sidebar (Tailwind xl, 80rem), which has Settings.
const SIDEBAR_QUERY = "(min-width: 80rem)";
function subscribeSidebar(onChange: () => void) {
  const mql = window.matchMedia(SIDEBAR_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** Profile, Settings and Log out on the hero (owner 12-21: moved here from the navbar's avatar). */
export function HeroAccountMenu({ name, level }: { name: string; level: number }) {
  const { t, locale } = useLocale();
  const logOut = useLogOut();
  // The best Elo of any ranked game, as on the profile; no number before the first rank.
  const { best } = useOwnBestRankState();
  const [confirm, setConfirm] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Owner 12-21: Settings on phones and tablets; hidden where the sidebar already offers it.
  const sidebar = useSyncExternalStore(subscribeSidebar, () => window.matchMedia(SIDEBAR_QUERY).matches, () => false);
  // Computers have the dotted Profile link in the sidebar; phones reach the profile through this menu.
  const showNew = useHasNewUnlocks() && !sidebar;
  const label = t("accountMenu.open");
  return (
    <>
      <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"}>
        <DropdownMenuTrigger asChild>
          <button ref={buttonRef} type="button" className={s.menuBtn} aria-label={showNew ? `${label}, ${t("profileCollection.collection.newItems")}` : label} title={label} data-profile-menu>
            <Menu size={18} aria-hidden />
            {showNew && <NewDot className="absolute -right-0.5 -top-0.5" />}
          </button>
        </DropdownMenuTrigger>
        <AccountMenuContent username={name} level={level} rankPoints={best?.rp ?? null} align="end" showSettings={!sidebar} showNew={showNew} onRequestLogout={() => setConfirm(true)} />
      </DropdownMenu>
      {/* Opened from a menu item, not a trigger of its own: a cancelled log-out hands focus back to the menu button. */}
      <AppShellLogoutDialog
        open={confirm}
        onOpenChange={setConfirm}
        onConfirm={logOut}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          buttonRef.current?.focus();
        }}
      />
    </>
  );
}

/** The player's name with a quick rename, on the profile's rules: same quota, same server checks and messages. */
export function HeroName({ name, sub, flag }: { name: string; sub: string; flag: ReactNode }) {
  const { t } = useLocale();
  const remaining = useAuthStore((state) => state.user?.nickname_changes_remaining);
  const total = useAuthStore((state) => state.user?.nickname_changes_total);
  const nextChangeAt = useAuthStore((state) => state.user?.nickname_next_change_at ?? null);
  const quota = useNicknameQuota(remaining, total, nextChangeAt);
  const saveNickname = useSaveNickname();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  // The name the editor opened with: an untouched draft saves nothing, even if another tab renamed meanwhile.
  const [openedWith, setOpenedWith] = useState(name);
  const [saving, setSaving] = useState(false);
  // Phones have no hover title: a tap on the lock says when the next rename is possible.
  const [showWhy, setShowWhy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pencilRef = useRef<HTMLButtonElement>(null);
  const lockRef = useRef<HTMLButtonElement>(null);

  // The last change can be spent in another tab while the editor is open: it closes, and does not come back later
  // with the old draft.
  if (editing && !quota.canEdit) setEditing(false);

  const close = () => {
    // Focus goes back to the pencil (or the lock, once the last change is spent) only if it was still in the editor;
    // a save that lands after the player moved on leaves their focus alone.
    const active = document.activeElement;
    const reclaim = !active || active === document.body || !!formRef.current?.contains(active);
    setEditing(false);
    if (reclaim) requestAnimationFrame(() => (pencilRef.current ?? lockRef.current)?.focus());
  };
  const save = async () => {
    const next = draft.trim();
    if (saving) return;
    if (next === name || next === openedWith.trim()) return close();
    setSaving(true);
    try {
      await saveNickname(next);
      close();
    } catch {
      // The toast says why; the field stays open so what was typed isn't lost.
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className={s.id}>
        <form
          ref={formRef}
          className={s.nameEdit}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && close()}
            autoFocus
            disabled={saving}
            aria-label={t("profileScreen.editNickname")}
            data-profile-name-input
          />
          <button type="submit" className={s.nameSave} disabled={saving} aria-label={t("common.save")} title={t("common.save")}>
            <Check size={18} aria-hidden />
          </button>
          <button type="button" className={s.nameCancel} onClick={close} disabled={saving} aria-label={t("common.cancel")} title={t("common.cancel")}>
            <X size={18} aria-hidden />
          </button>
        </form>
        {quota.status && <span className={s.nameNote} data-profile-name-quota>{quota.status}</span>}
      </div>
    );
  }

  return (
    <div className={s.id}>
      <span className={s.name}>
        {flag}
        <span className={s.nameText}>{name}</span>
        {quota.canEdit ? (
          <button
            ref={pencilRef}
            type="button"
            className={s.nameEditBtn}
            onClick={() => {
              setDraft(name);
              setOpenedWith(name);
              setEditing(true);
            }}
            aria-label={t("profileScreen.editNickname")}
            title={t("profileScreen.editNickname")}
            data-profile-edit-name
          >
            <Pencil size={13} aria-hidden />
          </button>
        ) : (
          <button
            ref={lockRef}
            type="button"
            className={s.nameEditBtn + " " + s.nameLocked}
            onClick={() => setShowWhy(!showWhy)}
            aria-label={quota.status ?? t("profileScreen.editNickname")}
            aria-expanded={showWhy}
            title={quota.status ?? undefined}
            data-profile-name-locked
          >
            <Lock size={13} aria-hidden />
          </button>
        )}
      </span>
      {!quota.canEdit && showWhy && quota.status ? (
        <span className={s.nameNote} data-profile-name-quota>{quota.status}</span>
      ) : (
        <span className={s.sub}>{sub}</span>
      )}
    </div>
  );
}
