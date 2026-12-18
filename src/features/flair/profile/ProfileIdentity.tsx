"use client";

/**
 * The profile's identity line: the earned title under the name, then the 3 pinned badges (pin 1 shows on match
 * cards) with a link to the cabinet. Own profile with nothing pinned: a "Pin badges" button; others: nothing.
 */

import Link from "next/link";
import { ChevronRight, Pin } from "lucide-react";

import { cn } from "@/lib/utils";
import { BadgeMedal } from "../BadgeMedal";
import { PlayerTitle } from "../PlayerTitle";
import { useIdentityLoadout, type Flair } from "../api";
import { useFlairCopy } from "../copy";
import { badgeView, titleView } from "../display";

export function ProfileTitle({ flair, className }: { flair: Flair | null | undefined; className?: string }) {
  const { copy, locale } = useFlairCopy();
  if (!flair?.title) return null;
  return (
    <div className={cn("mt-1.5", className)} data-profile-title>
      <PlayerTitle title={titleView(flair.title, copy, locale)} size="lg" />
    </div>
  );
}

export function ProfilePins({ flair, isSelf, userId, onPinBadges, className }: {
  flair: Flair | null | undefined;
  isSelf: boolean;
  userId: string;
  /** Own profile: opens the editor's Badges tab. */
  onPinBadges?: () => void;
  className?: string;
}) {
  const { copy, locale } = useFlairCopy();
  const { loadout } = useIdentityLoadout(isSelf);
  const pins = (flair?.pins ?? []).map((p) => badgeView(p, copy, locale)).filter((v) => v !== null);
  const cabinetHref = isSelf ? "/badges" : `/badges/${userId}`;
  if (pins.length === 0) {
    if (!isSelf || !flair || !loadout?.badgesEnabled) return null;
    return (
      <div className={cn("mt-3 flex flex-wrap items-center gap-3", className)} data-profile-pins="empty">
        <button
          type="button"
          onClick={onPinBadges}
          className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-dashed border-white/25 px-3.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-white/75 transition-colors hover:bg-white/[0.06]"
        >
          <Pin className="size-3.5" aria-hidden />
          {copy.ui.pinBadges}
        </button>
        <Link href={cabinetHref} className="font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow hover:underline">{copy.ui.seeAll}</Link>
      </div>
    );
  }
  return (
    <div className={cn("mt-3 flex flex-wrap items-center gap-2", className)} data-profile-pins>
      <ul className="flex flex-wrap items-center gap-1.5" aria-label={copy.ui.pinned}>
        {pins.map((pin, i) => (
          <li key={pin.ref} title={pin.name} className="relative" data-pin={i + 1}>
            <BadgeMedal art={pin.art} grade={pin.grade} size={40} label={pin.name} />
          </li>
        ))}
      </ul>
      <Link
        href={cabinetHref}
        className="inline-flex max-w-full items-center gap-0.5 [overflow-wrap:anywhere] font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow hover:underline"
        data-profile-cabinet-link
      >
        {copy.ui.seeAll}
        <ChevronRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}
