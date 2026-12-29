"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AppLogo } from "@/components/AppLogo";
import { LogoSnow, TrophySnow, dropLogoSnow } from "./SidebarWinter";
import type { ShellChromeComponents } from "./app-shell/shellChrome.types";
import { isPathActive, navItemsToday } from "./app-shell/appShell.helpers";
import { useEventToday } from "@/features/live-event/useEventToday";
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
  const items = navItemsToday(NAV_ITEMS, useEventToday());
  const tabs = useTabNavigation(prefetchRoutes, items.length);

  return (
    <aside
      className={cn("sticky top-0 z-20 flex h-screen w-64 shrink-0 flex-col self-start transition-all duration-300", className)}
      style={{ backgroundColor: "#000000" }}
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

      <ScrollArea className="flex-1 py-2">
        <nav className="flex flex-col items-center space-y-3 px-5">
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
                  "relative inline-flex items-center justify-center py-2.5 px-4 text-sm uppercase tracking-wide transition-all",
                  isActive
                    ? "rounded-full text-black min-w-[132px]"
                    : "text-center text-white/62 hover:text-white",
                )}
                style={{
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 700,
                  ...(isActive ? { backgroundColor: "#38B60E" } : {}),
                }}
              >
                <TabSettled path={item.path} onSettled={tabs.settled} />
                <span className="truncate">{t(item.labelKey as MessageKey)}</span>
                {showSocialBadge && (
                  <span className="absolute -right-6 top-1/2 min-w-5 -translate-y-1/2 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-poppins font-semibold text-white">
                    {socialBadgeCount}
                  </span>
                )}
                {item.path === "/store" && <StoreNewTag className="absolute start-[calc(100%-8px)] top-1/2 -translate-y-1/2 whitespace-nowrap" />}
                {showNew && <NewDot className="absolute -right-4 top-1/2 -translate-y-1/2" />}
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
                  'flex size-7 items-center justify-center rounded-[14px] bg-brand-yellow text-black',
                  'shadow-[0_4px_0_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-0.5 active:translate-y-0',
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
