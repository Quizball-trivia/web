"use client";

import { useRef } from "react";
import { Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLocale } from "@/contexts/LocaleContext";
import { useOwnBestRankState } from "@/features/profile/season3/useOwnBestRank";
import { useRoad } from "@/features/season-road/useRoad";
import { NewDot } from "@/features/unlock/NewDot";
import { useHasNewUnlocks } from "@/features/unlock/newUnlocks";
import { AccountMenuContent } from "./AccountMenuContent";

interface NavbarAccountMenuProps {
  variant: "desktop" | "mobile";
  username: string;
  level: number;
  onRequestLogout: () => void;
}

/** Profile, Settings and Log out in the top bar of every page (owner 12-27: moved here from the Play hero). */
export function NavbarAccountMenu({ variant, username, level, onRequestLogout }: NavbarAccountMenuProps) {
  const { t, locale } = useLocale();
  const { road } = useRoad();
  // The best Elo of any ranked game, as on the profile; no number before the first rank.
  const { best } = useOwnBestRankState();
  // The desktop sidebar already has Settings, and a dotted Profile link.
  const mobile = variant === "mobile";
  const showNew = useHasNewUnlocks() && mobile;
  const askedToLogOut = useRef(false);
  const label = t("accountMenu.open");
  return (
    <DropdownMenu dir={locale === "ar" ? "rtl" : "ltr"}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-qb-profile-trigger={variant}
          aria-label={showNew ? `${label}, ${t("profileCollection.collection.newItems")}` : label}
          title={label}
          className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white outline-none transition-colors hover:bg-white/[0.14] focus-visible:ring-2 focus-visible:ring-brand-yellow/60 data-[state=open]:bg-white/[0.14]"
        >
          <Menu className="size-[18px]" aria-hidden />
          {showNew && <NewDot className="absolute -right-0.5 -top-0.5" />}
        </button>
      </DropdownMenuTrigger>
      <AccountMenuContent
        username={username}
        level={road?.level ?? level}
        rankPoints={best?.rp ?? null}
        align="end"
        showSettings={mobile}
        showNew={showNew}
        onRequestLogout={() => {
          askedToLogOut.current = true;
          onRequestLogout();
        }}
        // Log out opens a question: focus belongs there, not back on this button.
        onCloseAutoFocus={(event) => {
          if (askedToLogOut.current) event.preventDefault();
          askedToLogOut.current = false;
        }}
      />
    </DropdownMenu>
  );
}
