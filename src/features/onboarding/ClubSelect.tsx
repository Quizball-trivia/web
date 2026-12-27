"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import { CrestDisc } from "@/components/shared/CrestDisc";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useLocale } from "@/contexts/LocaleContext";
import { getClub, selectableClubs, type Club } from "@/lib/clubs";
import { useClubNames } from "@/hooks/useClubNames";
import { cn } from "@/lib/utils";

interface ClubSelectProps {
  value: string;
  onChange: (value: string) => void;
  /** Given: a player with a club can go back to having none, from the foot of the list. */
  onClear?: () => void;
  /** Opens the list at once (the profile's pencil already asked for it). */
  startOpen?: boolean;
  onClose?: () => void;
}

interface ListModule {
  default: ComponentType<{ value: string; onPick: (club: Club) => void }>;
}

let loaded: ListModule | null = null;
/** The names of 1,300 clubs in twelve languages: fetched when a player first opens the list. */
const loadList = () => import("./ClubPickerList").then((module) => (loaded = module));

export default function ClubSelect({ value, onChange, onClear, startOpen = false, onClose }: ClubSelectProps) {
  const { t } = useLocale();
  const nameOf = useClubNames(value !== "");
  const [open, setOpen] = useState(startOpen);
  const [list, setList] = useState<ListModule | null>(loaded);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLButtonElement>(null);
  // The picker's own row first: a hidden twin ("wl-galatasaray") can hold the same saved name.
  const selected = useMemo(() => (value ? selectableClubs(null).find((club) => club.value === value) ?? getClub(value) : null), [value]);

  useEffect(() => {
    if (!open || list || failed) return;
    let gone = false;
    loadList().then((module) => { if (!gone) setList(module); }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [open, list, failed]);

  const hide = () => {
    setOpen(false);
    onClose?.();
  };

  const List = list?.default;
  return (
    <>
      <button
        ref={field}
        type="button"
        onClick={() => { setFailed(false); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-club-field
        className="flex h-[56px] w-full min-w-0 items-center gap-3 rounded-[18px] bg-brand-blue px-4 text-start font-poppins text-[15px] font-semibold text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:h-[64px] md:text-[17px]"
      >
        {selected && <CrestDisc src={selected.logo} className="size-8" />}
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-white/75")}>
          {selected ? <bdi>{nameOf(value)}</bdi> : t("onboarding.searchAndSelectClub")}
        </span>
        <ChevronDown className="size-5 shrink-0 text-white/80" aria-hidden />
      </button>
      <Sheet open={open} onOpenChange={(next) => { if (!next) hide(); }}>
        <SheetContent
          side="bottom"
          // A phone's keyboard would cover the list the player came to see.
          onOpenAutoFocus={(event) => { if (!window.matchMedia("(pointer: fine)").matches) event.preventDefault(); }}
          onCloseAutoFocus={(event) => { event.preventDefault(); field.current?.focus(); }}
          className="mx-auto h-[85dvh] w-full max-w-lg gap-0 rounded-t-2xl border-0 bg-surface-card-deep text-white"
        >
          <SheetTitle className="pb-3 pe-12 ps-4 pt-3 rtl:pe-4 rtl:ps-12 font-poppins text-xl font-semibold text-white">{t("onboarding.pickYourClub")}</SheetTitle>
          <SheetDescription className="sr-only">{t("onboarding.searchAndSelectClub")}</SheetDescription>
          {List ? (
            <List value={value} onPick={(club) => { onChange(club.value); hide(); }} />
          ) : failed ? (
            <button type="button" onClick={() => setFailed(false)} className="m-auto px-6 py-3 text-center font-poppins text-sm font-medium text-white/70 underline underline-offset-4">
              {t("onboarding.clubsNotLoaded")}
            </button>
          ) : (
            <Loader2 className="m-auto size-7 animate-spin text-white/60 motion-reduce:animate-none" aria-hidden />
          )}
          {onClear && value && (
            <div className="shrink-0 border-t border-white/10 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 text-center">
              <button
                type="button"
                onClick={() => { onClear(); hide(); }}
                data-club-clear
                className="flex h-11 w-full items-center justify-center rounded-xl font-poppins text-[15px] font-semibold text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                {t("onboarding.noClub")}
              </button>
              <p className="font-poppins text-[12px] font-medium text-white/50">{t("onboarding.clubOnceAMonth")}</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
