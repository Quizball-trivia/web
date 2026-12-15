"use client";

import { Pencil } from "lucide-react";
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import { useAvatarKit } from "@/lib/avatars/kitContext";
import { useLocale } from "@/contexts/LocaleContext";
import type { AvatarCustomization } from "@/types/game";

/** The player's whole figure (kit, socks, boots) at the head of the profile; Season 3 only. */
export function ProfileFigure({ customization, onEdit, ballId }: { ballId?: string | null; customization: AvatarCustomization; onEdit?: () => void }) {
  const { t } = useLocale();
  const showKit = useAvatarKit();
  if (!showKit) return null;
  const figure = (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-[8%] bottom-[-3%] h-[7%] rounded-[50%] bg-black/45 blur-[6px]" />
      <CardRig frame={PORTRAIT_POSE} ballId={ballId ?? null} customization={customization} style={{ width: "100%" }} />
    </div>
  );
  const box = "relative w-[112px] shrink-0 sm:w-[132px] lg:w-[150px]";
  if (!onEdit) return <div className={box} data-testid="profile-figure">{figure}</div>;
  return (
    <button type="button" onClick={onEdit} aria-label={t("profileScreen.changeAvatar")} className={`group ${box}`} data-testid="profile-figure">
      {figure}
      <span className="absolute -right-2 top-[58%] flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/80 transition-colors group-hover:bg-brand-green group-hover:text-white">
        <Pencil className="size-3.5" />
      </span>
    </button>
  );
}
