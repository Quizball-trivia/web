"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AppLogo } from "@/components/AppLogo";
import { LogoSnow, TrophySnow, dropLogoSnow } from "./SidebarWinter";
import type { ShellChromeComponents } from "./app-shell/shellChrome.types";
import { isPathActive, visibleNavItems } from "./app-shell/appShell.helpers";
import { useShowsEventsTab } from "@/features/live-event/useShowsEventsTab";
import { TabSettled, useTabNavigation } from "./app-shell/tabNavigation";
import { StoreNewTag } from "@/features/store/news/StoreNewTag";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { openOwnCollection, useHasNewUnlocks, useRefreshNewUnlocksOnBrowse } from "@/features/unlock/newUnlocks";
import { NewDot } from "@/features/unlock/NewDot";

const NAV_ITEMS = [
  { path: "/play", labelKey: "navigation.play" },
  { path: "/social", labelKey: "navigation.friends" },
  { path: "/leaderboard", labelKey: "navigation.leaderboard" },
  { path: "/events", labelKey: "navigation.events" },
  { path: "/store", labelKey: "navigation.store" },
  { path: "/profile", labelKey: "navigation.profile" },
  { path: "/settings", labelKey: "navigation.settings" },
] as const;

interface SidebarProps {
  footerChrome: Pick<ShellChromeComponents, "SocialLinks" | "ContactModal">;
  currentPath: string;
  /** Logo + Play destination: the member Play or the guest's locale hub. */
  homeHref?: string;
  /** Guests should not download account-only routes behind the sign-in guard. */
  prefetchRoutes?: boolean;
  socialBadgeCount?: number;
  className?: string;
}

export function Sidebar({ currentPath, homeHref = "/play", prefetchRoutes = true, socialBadgeCount = 0, className, footerChrome }: SidebarProps) {
  const trophy = useRef<HTMLDivElement>(null);
  const { SocialLinks, ContactModal } = footerChrome;
  const { t } = useLocale();
  const hasNew = useHasNewUnlocks();
  useRefreshNewUnlocksOnBrowse();
  const items = visibleNavItems(NAV_ITEMS, useShowsEventsTab());
  const tabs = useTabNavigation(prefetchRoutes, items.length);

  return (
    <aside
      className={cn("sticky top-0 z-20 flex h-screen w-64 bg-surface shrink-0 flex-col self-start transition-all duration-300", className)}
      data-sidebar
    >
      <div className="flex items-center justify-center px-6 pt-8 pb-6">
        <div className="flex w-full items-center justify-center overflow-hidden">
          <Link
            href={homeHref}
            prefetch={prefetchRoutes ? undefined : false}
            className="relative transition-opacity hover:opacity-80"
            onClick={event => {
              if (trophy.current) dropLogoSnow(event.currentTarget, trophy.current);
            }}
          >
            <AppLogo size="xl" />
            <LogoSnow />
          </Link>
        </div>
      </div>

      <ScrollArea className="flex-1">
        {/* The space above is inside the scroll box: outside it, the box cuts the top off the first item's focus outline. */}
        <nav className="flex flex-col gap-1 px-4 py-2">
          {items.map((item, index) => {
            const isActive = tabs.tapped ? tabs.tapped === item.path : isPathActive(currentPath, item.path);
            const showSocialBadge = item.path === "/social" && socialBadgeCount > 0;
            const showNew = item.path === "/profile" && hasNew;
            const href = item.path === "/play" ? homeHref : showNew ? "/profile?tab=collection" : item.path;

            return (
              <Link
                key={item.path}
                aria-current={isActive ? "page" : undefined}
                href={href}
                onClick={showNew ? (event) => {
                  // A new tab or window opens its own Collection; this one stays where it is.
                  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) openOwnCollection();
                } : undefined}
                {...tabs.linkProps(item.path, href, index)}
                className={cn(
                  "relative flex h-12 w-full items-center rounded-xl px-4 text-base font-bold transition-colors",
                  isActive ? "bg-raised text-white" : "text-white/70 hover:text-white",
                )}
              >
                <TabSettled path={item.path} onSettled={tabs.settled} />
                <span className="truncate">{t(item.labelKey as MessageKey)}</span>
                {showSocialBadge && (
                  <span className="ms-auto min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-xs font-poppins font-semibold text-white">
                    {socialBadgeCount}
                  </span>
                )}
                {item.path === "/store" && <StoreNewTag className="ms-auto whitespace-nowrap" />}
                {showNew && <NewDot className="ms-auto" />}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="flex flex-col items-center gap-3 px-6 pb-8 pt-4">
        {/* Socials + Contact — moved here from the top navbar, sits above the
            World Cup trophy. Smaller (xs) tiles so the cluster stays compact. */}
        <div className="flex items-center justify-center gap-2">
          <SocialLinks size="xs" className="gap-2" />
          <ContactModal
            trigger={
              <button
                type="button"
                aria-label={t('feedback.contactUs')}
                title={t('feedback.contactUs')}
                className={cn(
                  'flex size-7 items-center justify-center rounded-lg bg-raised text-white',
                  'transition-transform hover:-translate-y-0.5 active:translate-y-0',
                )}
              >
                <MessageCircle className="size-3.5" />
              </button>
            }
          />
        </div>
        <div ref={trophy} className="relative">
          <Image
            src="/assets/brand/ucl-trophy.webp"
            alt="World Cup Trophy"
            width={96}
            height={96}
            className="h-16 w-auto object-contain opacity-95"
          />
          <TrophySnow />
        </div>
      </div>
    </aside>
  );
}
