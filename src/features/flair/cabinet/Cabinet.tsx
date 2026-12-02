"use client";

/**
 * The badge cabinet. Own (`/badges`): every badge by family, earned first then locked with the rule and progress, the
 * cabinet tier and the next rung, current vs best Matchday streak, "Almost there", unseen dots, and pinning (up to 3,
 * pin 1 on match cards). Someone else's (`/badges/<id>`): their earned badges and tier only.
 */

import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Flame, Lock, Pin, PinOff, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { BadgeMedal } from "../BadgeMedal";
import { PlayerTitle } from "../PlayerTitle";
import { useBadgeCabinet, useIdentityLoadout, useMarkBadgesSeen, usePublicBadges, useSetIdentityLoadout, type CabinetBadge } from "../api";
import { fill, useFlairCopy, type FlairCopy } from "../copy";
import { badgeArtOf, badgeGradeOf, badgeName, displayParams, titleView } from "../display";

const card = "rounded-[18px] bg-surface-play-card";
const FAMILY_ORDER = ["classics", "events", "feats", "specialist", "streak", "mastery", "breadth", "rank", "collect"] as const;
const TIER_TITLE = ["", "first_xi", "matchday_squad", "icon", "hall_of_famer"] as const;

function rule(copy: FlairCopy, badge: string, params: Record<string, string>, locale: string) {
  const text = (copy.badgeRules as Record<string, string>)[badge] ?? "";
  return fill(text, displayParams(params, copy, locale));
}

function Medal({ b, size }: { b: Pick<CabinetBadge, "badge" | "grade" | "locked">; size: number }) {
  const art = badgeArtOf(b.badge);
  if (!art) return null;
  return <BadgeMedal art={art} grade={badgeGradeOf(b.badge, Math.max(1, b.grade))} size={size} locked={b.locked} />;
}

function Progress({ value, target }: { value: number; target: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((100 * value) / Math.max(1, target))));
  return (
    <div className="mt-1.5 w-full" aria-hidden>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-brand-yellow" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function BadgeTile({ b, pinIndex, onOpen }: { b: CabinetBadge; pinIndex: number; onOpen: () => void }) {
  const { copy, locale } = useFlairCopy();
  const name = badgeName(b, copy, locale);
  return (
    <button type="button" onClick={onOpen} className={cn(card, "relative flex flex-col items-center gap-1.5 p-3 text-center transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70")}
      data-cabinet-badge={b.badge} data-locked={b.locked || undefined} aria-label={`${name}${b.locked ? `, ${copy.ui.locked}` : ""}`}>
      {b.unseen && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-brand-red" data-unseen aria-hidden />}
      {pinIndex >= 0 && <span className="absolute left-2 top-2 flex size-5 items-center justify-center rounded-full bg-brand-green font-poppins text-[10px] font-black text-black">{pinIndex + 1}</span>}
      <Medal b={b} size={56} />
      <span className={cn("line-clamp-2 font-poppins text-[11px] font-bold uppercase leading-tight", b.locked ? "text-white/45" : "text-white")}>{name}</span>
      {b.editions.length > 1 && <span className="font-poppins text-[10px] font-black text-brand-yellow">{fill(copy.ui.editions, { n: b.editions.length })}</span>}
      {b.progress && (
        <>
          <Progress value={b.progress.value} target={b.progress.target} />
          <span className="font-poppins text-[10px] font-semibold tabular-nums text-white/50">{fill(copy.ui.progress, { value: b.progress.value, target: b.progress.target })}</span>
        </>
      )}
    </button>
  );
}

function Detail({ b, onClose, pins, canPin, isPublic = false }: { b: CabinetBadge; onClose: () => void; pins: string[]; canPin: boolean; isPublic?: boolean }) {
  const { copy, locale } = useFlairCopy();
  const { t } = useLocale();
  const { set, busy } = useSetIdentityLoadout();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const name = badgeName(b, copy, locale);
  const pinned = b.ref ? pins.includes(b.ref) : false;
  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : copy.ui.legacyRecord);
  const togglePin = async () => {
    if (!b.ref) return;
    const next = pinned ? pins.filter((p) => p !== b.ref) : [...pins, b.ref].slice(0, 3);
    const result = await set({ pins: next });
    if (!result.ok) toast.error(copy.ui.saveFailed);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <div className={cn(card, "w-full max-w-md rounded-b-none p-5 sm:rounded-[18px]")} onClick={(e) => e.stopPropagation()} data-cabinet-detail={b.badge}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Medal b={b} size={72} />
            <div>
              <div className="font-poppins text-[18px] font-extrabold uppercase leading-tight text-white">{name}</div>
              {!b.locked && !isPublic && b.maxGrade > 1 && (
                <div className="mt-1 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">{copy.grades[badgeGradeOf(b.badge, b.grade) as "bronze" | "silver" | "gold"] ?? ""}</div>
              )}
            </div>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("rewards.close")} className="rounded-full p-2 text-white/60 hover:bg-white/10"><X className="size-4" /></button>
        </div>
        <p className="mt-4 font-poppins text-[13px] leading-snug text-white/75">{rule(copy, b.badge, b.params, locale)}</p>
        {b.progress && (
          <div className="mt-3">
            <Progress value={b.progress.value} target={b.progress.target} />
            <div className="mt-1 font-poppins text-[11px] font-semibold tabular-nums text-white/55">{fill(copy.ui.progress, { value: b.progress.value, target: b.progress.target })}</div>
          </div>
        )}
        {!b.locked && !isPublic && (
          <div className="mt-4 font-poppins text-[12px] text-white/60">
            {b.editions.length > 1 ? (
              <ul className="space-y-1">{b.editions.map((e) => <li key={e.ref}>{date(e.at)}{e.params.date ? ` · ${e.params.date}` : ""}</li>)}</ul>
            ) : (
              <span>{copy.ui.earned} · {date(b.earnedAt)}</span>
            )}
          </div>
        )}
        {canPin && !b.locked && b.ref && (
          <button type="button" disabled={busy || (!pinned && pins.length >= 3)} onClick={() => void togglePin()}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] border-2 border-brand-green font-poppins text-[13px] font-bold uppercase text-white hover:bg-brand-green/15 disabled:opacity-50" data-cabinet-pin>
            {pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
            {pinned ? copy.ui.unpin : copy.ui.pin}
          </button>
        )}
      </div>
    </div>
  );
}

/** Badges switched off on the server: back to the profile. */
function CabinetOff() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/profile");
  }, [router]);
  return null;
}

export function OwnCabinet() {
  const { copy, locale } = useFlairCopy();
  const { t } = useLocale();
  const { data, isLoading, isError } = useBadgeCabinet();
  const { loadout } = useIdentityLoadout();
  const markSeen = useMarkBadgesSeen();
  const [family, setFamily] = useState<string>("all");
  const [open, setOpen] = useState<CabinetBadge | null>(null);
  const marked = useRef(false);
  // The dots show this visit; the next visit has them cleared.
  useEffect(() => {
    if (!data?.enabled || marked.current) return;
    marked.current = true;
    const refs = data.badges.filter((b) => b.unseen && b.ref).flatMap((b) => [b.ref!, ...b.editions.map((e) => e.ref)]);
    const all = [...new Set(refs)];
    for (let i = 0; i < all.length; i += 100) void markSeen(all.slice(i, i + 100));
  }, [data, markSeen]);
  const families = useMemo(() => FAMILY_ORDER.filter((f) => data?.badges.some((b) => b.family === f)), [data]);
  if (isError) return <p className="mx-auto mt-10 max-w-5xl px-4 font-poppins text-[14px] text-white/60">{copy.ui.saveFailed}</p>;
  if (isLoading || !data) return <div className="mx-auto mt-8 h-64 max-w-5xl animate-pulse rounded-[18px] bg-white/[0.04]" />;
  if (!data.enabled) return <CabinetOff />;
  const pins = loadout?.pins ?? data.pins;
  const tierTitle = TIER_TITLE[data.tier.grade];
  const nextTitle = TIER_TITLE[data.tier.grade + 1];
  const shown = data.badges.filter((b) => family === "all" || b.family === family);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 font-poppins md:px-6" data-badge-cabinet="own">
      <Link href="/profile" className="mb-3 inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wide text-white/60 hover:text-white"><ArrowLeft className="size-4" />{t("navigation.profile")}</Link>
      <h1 className="text-[28px] font-extrabold uppercase text-white sm:text-[34px]">{copy.ui.cabinet}</h1>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className={cn(card, "flex items-center gap-3 p-4")} data-cabinet-tier={data.tier.grade}>
          <Medal b={{ badge: "cabinet", grade: Math.max(1, data.tier.grade), locked: data.tier.grade === 0 }} size={52} />
          <div className="min-w-0">
            <div className="text-[20px] font-extrabold tabular-nums text-white">{fill(copy.ui.badgeCount, { n: data.tier.count })}</div>
            {tierTitle ? <PlayerTitle title={{ text: (copy.titles as Record<string, string>)[tierTitle]!, seal: (["bronze", "silver", "gold", "animated"] as const)[data.tier.grade - 1]! }} size="sm" /> : <span className="text-[11px] font-bold uppercase text-white/50">{copy.ui.tierNone}</span>}
            {data.tier.next !== null && nextTitle && (
              <div className="mt-1 text-[11px] font-semibold text-white/55">{fill(copy.ui.nextTier, { n: data.tier.next - data.tier.count, tier: (copy.titles as Record<string, string>)[nextTitle]! })}</div>
            )}
          </div>
        </div>
        <div className={cn(card, "flex items-center justify-around p-4")} data-cabinet-streak>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 text-[22px] font-extrabold tabular-nums text-white"><Flame className="size-5 text-brand-orange" />{data.streak.current}</div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-white/50">{copy.ui.streakCurrent}</div>
          </div>
          <div className="text-center">
            <div className="text-[22px] font-extrabold tabular-nums text-white">{data.streak.best}</div>
            <div className="text-[10px] font-bold uppercase tracking-wide text-white/50">{copy.ui.streakBest}</div>
          </div>
        </div>
        <div className={cn(card, "p-4")} data-cabinet-almost>
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-brand-yellow">{copy.ui.almostThere}</div>
          <ul className="space-y-2">
            {data.almostThere.map((b) => (
              <li key={`${b.badge}|${b.ref ?? ""}|${JSON.stringify(b.params)}`} className="flex items-center gap-2">
                <Medal b={{ ...b, locked: false, grade: b.grade + 1 }} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold uppercase text-white/85">{badgeName(b, copy, locale)}</div>
                  {b.progress && <Progress value={b.progress.value} target={b.progress.target} />}
                </div>
                {b.progress && <span className="shrink-0 text-[10px] font-semibold tabular-nums text-white/50">{b.progress.value}/{b.progress.target}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {loadout?.title.equipped && (
        <div className="mt-4"><PlayerTitle title={titleView(loadout.title.equipped, copy, locale)} size="lg" /></div>
      )}

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={copy.ui.badges}>
        {["all", ...families].map((f) => (
          <button key={f} type="button" onClick={() => setFamily(f)} aria-pressed={family === f}
            className={cn("rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wide transition-colors", family === f ? "bg-white text-black" : "bg-white/[0.07] text-white/75 hover:bg-white/[0.12]")}
            data-cabinet-filter={f}>
            {f === "all" ? copy.ui.all : (copy.families as Record<string, string>)[f]}
          </button>
        ))}
      </div>

      {(family === "all" ? families : [family]).map((f) => {
        const list = shown.filter((b) => b.family === f).sort((a, b) => Number(a.locked) - Number(b.locked));
        if (list.length === 0) return null;
        return (
          <section key={f} className="mt-6" data-cabinet-shelf={f}>
            <h2 className="mb-2 text-[12px] font-black uppercase tracking-wider text-white/55">{(copy.families as Record<string, string>)[f]}</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {list.map((b) => <BadgeTile key={`${b.badge}|${b.ref ?? JSON.stringify(b.params)}`} b={b} pinIndex={b.ref ? pins.indexOf(b.ref) : -1} onOpen={() => setOpen(b)} />)}
            </div>
          </section>
        );
      })}

      {data.coming.length > 0 && (
        <section className="mt-8" data-cabinet-coming>
          <h2 className="mb-2 text-[12px] font-black uppercase tracking-wider text-white/40">{copy.ui.coming}</h2>
          <div className="flex flex-wrap gap-2">
            {data.coming.map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1.5 text-[11px] font-bold uppercase text-white/45">
                <Lock className="size-3" aria-hidden />{badgeName({ badge: key, params: {} }, copy, locale)}
              </span>
            ))}
          </div>
        </section>
      )}

      {open && <Detail b={open} pins={pins} canPin onClose={() => setOpen(null)} />}
    </div>
  );
}

export function PublicCabinet({ userId }: { userId: string }) {
  const { copy } = useFlairCopy();
  const { t } = useLocale();
  const { data, isLoading, isError } = usePublicBadges(userId);
  const [open, setOpen] = useState<CabinetBadge | null>(null);
  if (isError) return <p className="mx-auto mt-10 max-w-5xl px-4 font-poppins text-[14px] text-white/60">{copy.ui.noBadges}</p>;
  if (isLoading || !data) return <div className="mx-auto mt-8 h-64 max-w-5xl animate-pulse rounded-[18px] bg-white/[0.04]" />;
  const badges: CabinetBadge[] = data.badges.map((b) => ({ ...b, maxGrade: 3, earnedAt: null, editions: [], progress: null, locked: false, unseen: false }));
  const families = FAMILY_ORDER.filter((f) => badges.some((b) => b.family === f));
  const tierTitle = TIER_TITLE[data.tier.grade];
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 font-poppins md:px-6" data-badge-cabinet="public">
      <Link href={`/profile/${userId}`} className="mb-3 inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wide text-white/60 hover:text-white"><ArrowLeft className="size-4" />{t("navigation.profile")}</Link>
      <h1 className="text-[28px] font-extrabold uppercase text-white sm:text-[34px]">{copy.ui.cabinet}</h1>
      <div className="mt-2 flex items-center gap-3">
        <span className="text-[18px] font-extrabold tabular-nums text-white">{fill(copy.ui.badgeCount, { n: data.tier.count })}</span>
        {tierTitle && <PlayerTitle title={{ text: (copy.titles as Record<string, string>)[tierTitle]!, seal: (["bronze", "silver", "gold", "animated"] as const)[data.tier.grade - 1]! }} size="sm" />}
      </div>
      {badges.length === 0 && <p className="mt-6 text-[14px] text-white/55">{copy.ui.noBadges}</p>}
      {families.map((f) => (
        <section key={f} className="mt-6" data-cabinet-shelf={f}>
          <h2 className="mb-2 text-[12px] font-black uppercase tracking-wider text-white/55">{(copy.families as Record<string, string>)[f]}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {badges.filter((b) => b.family === f).map((b) => <BadgeTile key={b.ref} b={b} pinIndex={-1} onOpen={() => setOpen(b)} />)}
          </div>
        </section>
      ))}
      {open && <Detail b={open} pins={[]} canPin={false} isPublic onClose={() => setOpen(null)} />}
    </div>
  );
}
