"use client";

import { useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { AppShellPageChrome } from "@/components/layout/app-shell/AppShellPageChrome";
import { useLocale } from "@/contexts/LocaleContext";
import { cn } from "@/lib/utils";
import type { Achievement } from "@/types/game";
import { AchievementIcon } from "./achievementIcons";
import { card, Label, poppins } from "./sections";

function resolveText(field: Record<string, string> | string | undefined, locale: string): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  return field[locale] ?? field.en ?? Object.values(field)[0] ?? "";
}

const ratio = (a: Achievement) => (a.progress ?? 0) / Math.max(1, a.target ?? 1);

/** Earned in catalogue order; locked closest-first. Other players' locked progress is theirs, so it is never shown. */
export function splitAchievements(achievements: Achievement[], isSelf: boolean) {
  const earned = achievements.filter((a) => a.unlocked);
  const locked = isSelf ? achievements.filter((a) => !a.unlocked).sort((a, b) => ratio(b) - ratio(a)) : [];
  return { earned, locked, total: achievements.length };
}

function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-white/10", className)}>
      <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

function useEarnedDate() {
  const { t, locale } = useLocale();
  return (a: Achievement) => {
    const date = a.unlockedAt ? new Date(a.unlockedAt) : null;
    // A badge can be earned from match history before its unlock row exists: earned, no date.
    if (!date || Number.isNaN(date.getTime())) return t("profileS3.earned");
    return t("profileS3.earnedOn", { date: date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) });
  };
}

/** Profile block: earned medals, then (own profile) the three closest to unlocking. Tapping it opens the collection. */
export function AchievementsSection({ achievements, isSelf, onOpen, className }: { achievements: Achievement[]; isSelf: boolean; onOpen: (opener: HTMLElement) => void; className?: string }) {
  const { t, locale } = useLocale();
  const { earned, locked, total } = useMemo(() => splitAchievements(achievements, isSelf), [achievements, isSelf]);
  const next = locked.slice(0, 3);
  if (total === 0) return null;
  return (
    <section className={className} data-profile-achievements>
      <Label
        right={
          <button type="button" onClick={(e) => onOpen(e.currentTarget)} className="inline-flex items-center gap-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50 hover:text-white" data-profile-achievements-all>
            <span className="tabular-nums text-white/50">{earned.length}/{total}</span>
            <span>{t("profileS3.seeAll")}</span>
            <ChevronRight className="size-3.5" />
          </button>
        }
      >
        {t("achievements.sectionTitle")}
      </Label>
      <button type="button" onClick={(e) => onOpen(e.currentTarget)} className={cn(card, "block w-full p-4 text-left transition-colors hover:bg-surface-play-card-hover")} data-profile-achievements-open>
        {earned.length > 0 ? (
          <div className="grid grid-cols-3 gap-x-2 gap-y-3">
            {earned.map((a) => (
              <div key={a.id} className="flex min-w-0 flex-col items-center px-1 text-center">
                <AchievementIcon id={a.id} size={52} />
                <span className="mt-1.5 line-clamp-2 font-poppins text-[10px] font-bold uppercase leading-tight text-white">{resolveText(a.title, locale)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-1 text-center font-poppins text-[12px] font-bold uppercase text-white/45">{t("profileS3.noAchievements")}</div>
        )}
        {next.length > 0 && (
          <div className="mt-3 space-y-2.5 border-t border-white/[0.07] pt-3">
            <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{t("profileS3.almostThere")}</div>
            {next.map((a) => {
              const target = Math.max(1, a.target ?? 1);
              const progress = Math.min(a.progress ?? 0, target);
              return (
                <div key={a.id} className="flex items-center gap-3">
                  <AchievementIcon id={a.id} size={40} locked />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-poppins text-[12px] font-bold uppercase text-white">{resolveText(a.title, locale)}</span>
                      <span className="shrink-0 font-poppins text-[10px] font-bold tabular-nums text-white/50">{progress}/{target}</span>
                    </div>
                    <Bar pct={(progress / target) * 100} className="mt-1" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </button>
    </section>
  );
}

function Tile({ a, onOpen }: { a: Achievement; onOpen: (opener: HTMLElement) => void }) {
  const { locale } = useLocale();
  const earnedDate = useEarnedDate();
  const target = Math.max(1, a.target ?? 1);
  const progress = Math.min(a.progress ?? 0, target);
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      className="flex min-w-0 flex-col items-center rounded-[16px] bg-white/[0.05] px-3 pb-3.5 pt-4 text-center ring-1 ring-white/10 transition-colors hover:bg-white/[0.09]"
      data-achievement-tile={a.id}
    >
      <AchievementIcon id={a.id} size={60} locked={!a.unlocked} />
      <span className={cn("mt-2.5 line-clamp-2 min-h-[2lh] font-poppins text-[12px] font-bold uppercase leading-tight", a.unlocked ? "text-white" : "text-white/60")}>
        {resolveText(a.title, locale)}
      </span>
      {a.unlocked ? (
        <span className="mt-1 font-poppins text-[10px] font-semibold uppercase tracking-wide text-brand-green-light">{earnedDate(a)}</span>
      ) : (
        <span className="mt-1.5 w-full">
          <Bar pct={(progress / target) * 100} />
          <span className="mt-1 block font-poppins text-[10px] font-bold tabular-nums text-white/60">{progress}/{target}</span>
        </span>
      )}
    </button>
  );
}

function Detail({ a, isSelf, onClose, returnFocus }: { a: Achievement; isSelf: boolean; onClose: () => void; returnFocus: () => void }) {
  const { t, locale } = useLocale();
  const earnedDate = useEarnedDate();
  const target = Math.max(1, a.target ?? 1);
  const progress = Math.min(a.progress ?? 0, target);
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[110] bg-black/65" />
        <DialogPrimitive.Content
          className="fixed inset-x-0 bottom-0 z-[120] mx-auto w-full max-w-sm rounded-t-[22px] bg-surface-play-card px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-6 text-center font-poppins focus:outline-none sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[22px] sm:pb-6"
          data-achievement-detail={a.id}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocus();
          }}
        >
          <AchievementIcon id={a.id} size={96} locked={!a.unlocked} className="mx-auto" />
          <div className={cn("mt-3 font-poppins text-[10px] font-black uppercase tracking-[0.14em]", a.unlocked ? "text-brand-green-light" : "text-white/45")}>
            {a.unlocked ? earnedDate(a) : t("achievements.locked")}
          </div>
          <DialogPrimitive.Title className="mt-1 text-[22px] uppercase leading-tight text-white" style={poppins}>{resolveText(a.title, locale)}</DialogPrimitive.Title>
          <div className="mt-3 rounded-[12px] bg-white/[0.05] px-4 py-3 text-left">
            <div className="font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{t("profileS3.howToEarn")}</div>
            <DialogPrimitive.Description className="mt-1 font-poppins text-[13px] text-white/80">{resolveText(a.description, locale)}</DialogPrimitive.Description>
            {!a.unlocked && isSelf && (
              <div className="mt-2.5 flex items-center gap-2.5">
                <Bar pct={(progress / target) * 100} className="flex-1" />
                <span className="shrink-0 font-poppins text-[11px] font-bold tabular-nums text-white/60">{progress}/{target}</span>
              </div>
            )}
          </div>
          <DialogPrimitive.Close className="mt-4 h-10 w-full rounded-[10px] bg-white/[0.08] font-poppins text-[12px] font-bold uppercase text-white/80 hover:bg-white/[0.12]">
            {t("common.close")}
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Grid({ list, onOpen }: { list: Achievement[]; onOpen: (a: Achievement, opener: HTMLElement) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {list.map((a) => <Tile key={a.id} a={a} onOpen={(opener) => onOpen(a, opener)} />)}
    </div>
  );
}

/** The whole collection: every real achievement, earned with its date, locked with progress (own profile only). */
export function AchievementsScreen({
  open,
  onOpenChange,
  achievements,
  isSelf,
  playerName,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  achievements: Achievement[];
  isSelf: boolean;
  playerName: string;
  /** Where focus goes on close: the screen is opened by plain buttons, not a Radix trigger. */
  returnFocus?: () => void;
}) {
  const { t } = useLocale();
  const tileRef = useRef<HTMLElement | null>(null);
  const { earned, locked, total } = useMemo(() => splitAchievements(achievements, isSelf), [achievements, isSelf]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = achievements.find((a) => a.id === detailId) ?? null;
  const pct = total > 0 ? (earned.length / total) * 100 : 0;
  const openDetail = (a: Achievement, opener: HTMLElement) => {
    tileRef.current = opener;
    setDetailId(a.id);
  };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => { if (!next) setDetailId(null); onOpenChange(next); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-surface-page-alt font-poppins focus:outline-none"
          data-achievements-screen={isSelf ? "self" : "other"}
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            if (!returnFocus) return;
            e.preventDefault();
            returnFocus();
          }}
        >
          <AppShellPageChrome />
          <div className="relative z-10 mx-auto max-w-5xl px-4 pb-12 pt-[max(16px,env(safe-area-inset-top))] md:px-6 lg:pt-8">
            <DialogPrimitive.Close className="inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.07] pl-1.5 pr-3 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/[0.12]">
              <ChevronLeft className="size-4" />
              {t("profileS3.backToProfile")}
            </DialogPrimitive.Close>
            <div className="mt-4">
              {!isSelf && <div className="truncate font-poppins text-[12px] font-bold uppercase tracking-wide text-white/50">{playerName}</div>}
              <DialogPrimitive.Title className="text-[28px] uppercase leading-none text-white md:text-[40px]" style={poppins}>{t("achievements.sectionTitle")}</DialogPrimitive.Title>
              <div className="mt-3 flex max-w-md items-center gap-3">
                <Bar pct={pct} className="h-2 flex-1" />
                <span className="shrink-0 font-poppins text-[12px] font-bold text-white/60" data-achievements-count>{t("profileS3.earnedCount", { earned: earned.length, total })}</span>
              </div>
            </div>

            <section className="mt-7">
              <div className="mb-2.5 flex items-baseline gap-2">
                <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{t("profileS3.earned")}</h2>
                <span className="font-poppins text-xs text-white/50">{earned.length}</span>
              </div>
              {earned.length > 0 ? (
                <Grid list={earned} onOpen={openDetail} />
              ) : (
                <div className="rounded-[16px] bg-white/[0.05] p-5 text-center font-poppins text-[12px] font-bold uppercase text-white/55 ring-1 ring-white/10">{t("profileS3.noAchievements")}</div>
              )}
            </section>

            {locked.length > 0 && (
              <section className="mt-7" data-achievements-locked>
                <div className="mb-2.5 flex items-baseline gap-2">
                  <h2 className="text-[15px] uppercase text-white md:text-base" style={poppins}>{t("achievements.locked")}</h2>
                  <span className="font-poppins text-xs text-white/50">{locked.length}</span>
                </div>
                <Grid list={locked} onOpen={openDetail} />
              </section>
            )}
          </div>
          {detail && <Detail a={detail} isSelf={isSelf} onClose={() => setDetailId(null)} returnFocus={() => tileRef.current?.focus()} />}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** The profile block and the collection it opens; focus returns to whichever button opened it. */
export function AchievementsBlock({ achievements, isSelf, playerName, className }: { achievements: Achievement[]; isSelf: boolean; playerName: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);
  return (
    <>
      <AchievementsSection
        achievements={achievements}
        isSelf={isSelf}
        className={className}
        onOpen={(opener) => {
          openerRef.current = opener;
          setOpen(true);
        }}
      />
      <AchievementsScreen
        open={open}
        onOpenChange={setOpen}
        achievements={achievements}
        isSelf={isSelf}
        playerName={playerName}
        returnFocus={() => openerRef.current?.focus()}
      />
    </>
  );
}
