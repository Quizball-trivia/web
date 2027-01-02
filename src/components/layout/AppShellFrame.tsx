"use client";

import { LogoSnow } from "./SidebarWinter";
import { AppLogo } from "@/components/AppLogo";
import { SEASON_3_ENABLED } from "@/lib/config";
import { Sidebar } from "@/components/layout/Sidebar";

import type { AppShellProps } from "./app-shell/appShell.types";
import { useAppShellViewModel } from "./app-shell/useAppShellViewModel";
import { FRIENDS_LAUNCHER_RELEASED } from "./app-shell/appShell.helpers";
import { AppShellPageChrome } from "./app-shell/AppShellPageChrome";
import { AppShellBanners } from "./app-shell/AppShellBanners";
import { ActiveGridBanner } from "@/features/football-grid/ActiveGridBanner";
import { ActiveRoomBanner } from "@/features/room/ActiveRoomBanner";
import dynamic from "next/dynamic";
import { AppShellCurrencyPills } from "./app-shell/AppShellCurrencyPills";
import { AppShellLobbyDebugBadge } from "./app-shell/AppShellLobbyDebugBadge";
import { AppShellMobileBottomNav } from "./app-shell/AppShellMobileBottomNav";
import { ConnectionQualitySignal } from "@/components/shared/ConnectionQualitySignal";
import { Suspense } from "react";
import type { ShellChromeComponents } from "./app-shell/shellChrome.types";
import { useChangeLanguage } from "@/lib/i18n/useChangeLanguage";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { hasSavedSession } from "@/lib/auth/accountScope";
import { pageWithLinkedDay, rememberForSignIn } from "@/lib/auth/postAuthRedirect";
import { useAuthStore } from "@/stores/auth.store";
import { hubPath, isGuestAllowedPath, isHubPath, publicLocaleOf } from "@/lib/routes/publicHub";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useLocale } from "@/contexts/LocaleContext";
import { DeferredShellRealtime } from "./app-shell/DeferredShellRealtime";
import { useRecapPending } from "@/lib/queries/seasonRecap.queries";
import { Flame } from "lucide-react";
import { openStreakSheet } from "@/features/streaks/streakSheetStore";

// Member notifications, invitations and rewards do not exist for guests. Load
// their animated UI after authentication; their stores and delivery stay intact.
const LiveFriendsLauncher = dynamic(() => import("@/features/social/LiveFriendsLauncher").then((module) => module.LiveFriendsLauncher), { ssr: false });
const StreakSheetHost = dynamic(() => import("@/features/streaks/StreakSheet").then((module) => module.StreakSheetHost), { ssr: false });
const ChallengeInvitePrompt = dynamic(() => import("@/components/layout/ChallengeInvitePrompt").then((module) => module.ChallengeInvitePrompt), { ssr: false });
const LetterPrompt = dynamic(() => import("@/components/layout/LetterPrompt").then((module) => module.LetterPrompt), { ssr: false });
const NotificationsDropdown = dynamic(() => import("@/components/layout/NotificationsDropdown").then((module) => module.NotificationsDropdown), { ssr: false });
const NavbarAccountMenu = dynamic(() => import("./app-shell/NavbarAccountMenu").then((module) => module.NavbarAccountMenu), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="size-9 shrink-0" />,
});
const EventAwardCeremony = dynamic(() => import("@/components/shared/EventAwardCeremony").then((module) => module.EventAwardCeremony), { ssr: false });
const SeasonRecapHost = dynamic(() => import("@/features/awards/season2/SeasonRecapHost").then((module) => module.SeasonRecapHost), { ssr: false });
const WlRewardCeremonyHost = dynamic(() => import("@/features/weekend-league/rewards/WlRewardCeremonyHost").then((module) => module.WlRewardCeremonyHost), { ssr: false });

/** One unchanged frame/controller, shared by the two client entry bundles. */
export function AppShellFrame({ children, chrome }: AppShellProps & { chrome: ShellChromeComponents }) {
  const { LanguageSwitcher, InPlaceLanguageSwitcher, AppShellProfileMenu, AppShellLogoutDialog } = chrome;
  // Season 3: the header has coins, the bell and the account menu (owner 12-27: Log out within reach on every page).
  const vm = useAppShellViewModel();
  const friendsPanel = process.env.NEXT_PUBLIC_NATIVE_APP !== "1" && !!vm.friendsViewer;
  const friendsLauncher = FRIENDS_LAUNCHER_RELEASED && friendsPanel;
  // The Friends page Message button still needs the chat panel while the floating button is off.
  const friendsChatOnly = !FRIENDS_LAUNCHER_RELEASED && friendsPanel && vm.currentPath === "/social";
  const { t, locale } = useLocale();
  const { changeLanguage, savePreference } = useChangeLanguage();
  // Guest mode: signed-out visitors browsing the hub get a Sign-in button
  // instead of the profile/coins cluster, and any nav tap that isn't a public
  // surface opens the sign-in dialog instead of navigating.
  const isGuest = useIsGuest();
  const authLoading = useAuthStore((state) => state.status === "loading");
  const recapPending = useRecapPending();
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const setEarlyTap = useAuthPromptStore((state) => state.setEarlyTap);
  // Signed-out visitors stay on their locale hub; the geo redirect on "/" is
  // never the logo target, and members go to their Play.
  const playHub = SEASON_3_ENABLED && (vm.currentPath === "/play" || isHubPath(vm.currentPath));
  const gamePage = SEASON_3_ENABLED && vm.currentPath.startsWith("/play/game/");
  const publicLocale = publicLocaleOf(vm.currentPath);
  const homeHref = isGuest ? hubPath(publicLocale ?? locale) : "/play";
  const guestNavGuard = (event: React.MouseEvent) => {
    if (!isGuest) return;
    const href = (event.target as HTMLElement).closest("a")?.getAttribute("href");
    // Our Discord and social profiles are other sites: open to everyone.
    if (!href || !href.startsWith("/")) return;
    const path = href.split(/[?#]/)[0];
    const intent = ["/play/friend", "/social"].includes(path) ? "social" : "signin";
    // A member whose account is still being read: go there. The page's gate waits for the account, and asks if the sign-in is over.
    const early = authLoading && hasSavedSession();
    const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    // The locale hub is not a place to return a member to: they belong on /play.
    if (path.startsWith("/") && !newTab) setEarlyTap(early && !isHubPath(path) ? { path, intent } : null);
    if (early || isGuestAllowedPath(path)) return;
    event.preventDefault();
    event.stopPropagation();
    // Return to what they asked for after sign-in (non-returnable paths fall through to /play).
    rememberForSignIn(href);
    openAuthPrompt(intent);
  };
  const signIn = () => {
    rememberForSignIn(pageWithLinkedDay(vm.currentPath));
    openAuthPrompt();
  };
  const signInButton = (
    <div className="flex items-center gap-2" data-chrome="guest">
      {/* Suspense: the switcher reads search params, which must not bail the whole shell out of static rendering. */}
      {publicLocale && <Suspense fallback={null}><LanguageSwitcher locale={publicLocale} /></Suspense>}
      <button
        type="button"
        onClick={signIn}
        // On the Play hub the yellow button is "Play": Sign in stays in view, in outline.
        className={playHub
          ? "flex h-10 items-center justify-center rounded-xl border border-line px-4 font-poppins text-sm font-bold text-white transition-colors hover:bg-line/50"
          : "flex h-10 items-center justify-center rounded-xl bg-brand-yellow px-5 font-poppins text-sm font-black text-black transition-colors hover:bg-brand-yellow-deep"}
      >
        {t("welcome.signInTab")}
      </button>
    </div>
  );
  const {
    playerStats,
    authUser,
    showHeader,
    showNav,
    immersive,
    isPathActive,
    navbarCoins,
    socialBadgeCount,
    bellBadgeCount,
    showLobbyDebug,
    lobbyDebugMismatch,
    localWaitingLobbyId,
    sessionWaitingLobbyId,
    sessionStateLabel,
    rankedGeoHintDebug,
    showLogoutConfirm,
    setShowLogoutConfirm,
    handleLogout,
  } = vm;

  return (
    <div className="relative min-h-screen text-foreground" data-shell="app">
      <DeferredShellRealtime />
      {!isGuest && vm.navbarStreak && <StreakSheetHost streak={vm.navbarStreak} coins={vm.streakCoins} />}
      {!isGuest && <ChallengeInvitePrompt />}
      {!isGuest && <LetterPrompt paused={!showHeader} />}
      <AppShellPageChrome />

      <div className="relative z-10 flex min-h-screen flex-col xl:grid xl:h-dvh xl:grid-cols-[auto_minmax(0,1fr)] xl:overflow-hidden">
        {/* DESKTOP SIDEBAR (>= xl) */}
        {/* Covered by an immersive screen (the live show): out of the tab order too, so a key press can't leave the game. */}
        <div className="hidden xl:block" onClickCapture={guestNavGuard} inert={immersive || undefined}>
          <Sidebar currentPath={vm.navPath} homeHref={homeHref} prefetchRoutes={!isGuest} socialBadgeCount={socialBadgeCount} footerChrome={chrome} />
        </div>

        <div className="flex min-h-screen min-w-0 flex-col xl:min-h-0">
          {/* DESKTOP TOPBAR (>= xl) */}
          <header className="sticky top-0 z-30 hidden h-16 items-center justify-between bg-background/60 px-6 backdrop-blur-md xl:flex" inert={immersive || undefined}>
            {/* Left: the signed-in language switcher (flag only, in place, saved to the profile). Guests get theirs next to Sign in. */}
            <div className="flex items-center">
              {!isGuest && (publicLocale
                ? <Suspense fallback={null}><LanguageSwitcher locale={publicLocale} onSelect={savePreference} /></Suspense>
                : <InPlaceLanguageSwitcher locale={locale} onSelect={changeLanguage} />)}
            </div>

            <div className="flex items-center gap-4">
              {showLobbyDebug && (
                <AppShellLobbyDebugBadge
                  lobbyDebugMismatch={lobbyDebugMismatch}
                  localWaitingLobbyId={localWaitingLobbyId}
                  sessionWaitingLobbyId={sessionWaitingLobbyId}
                  sessionStateLabel={sessionStateLabel}
                  rankedGeoHintDebug={rankedGeoHintDebug}
                />
              )}
              <ConnectionQualitySignal />
              {isGuest ? (
                signInButton
              ) : (
                <>
                  <AppShellCurrencyPills variant="desktop" coins={navbarCoins} />

                  <div className="h-6 w-px bg-border/50" />

                  <NotificationsDropdown badgeCount={bellBadgeCount} />

                  {SEASON_3_ENABLED ? (
                    <NavbarAccountMenu
                      variant="desktop"
                      username={playerStats.username}
                      level={playerStats.level}
                      onRequestLogout={() => setShowLogoutConfirm(true)}
                    />
                  ) : (
                    <AppShellProfileMenu
                      variant="desktop"
                      playerStats={playerStats}
                      authUserCountry={authUser?.country}
                      onRequestLogout={() => setShowLogoutConfirm(true)}
                    />
                  )}
                </>
              )}
            </div>
          </header>

          {/* MOBILE / TABLET HEADER (< xl) */}
          {showHeader && (
            <div className="xl:hidden">
              <div className={playHub ? "px-4 max-md:bg-play-ink max-[375px]:px-2 md:pb-5 md:pt-6" : gamePage ? "px-4 pb-1 pt-4 md:pb-5 md:pt-6" : "px-4 pb-3 pt-4 max-[360px]:px-2"}>
                <div className={`relative flex items-center justify-between gap-2 ${playHub ? "max-md:h-14 max-md:gap-1 md:mb-3" : gamePage ? "md:mb-3" : "mb-3"}`}>
                  {playHub && (
                    <div className="relative me-auto shrink-0 md:hidden">
                      <AppLogo size="sm" />
                      <LogoSnow />
                    </div>
                  )}
                  {/* min-w-0 lets a long username truncate rather than push the
                      right cluster (incl. the bell) off-screen on narrow phones. */}
                  <div className={`z-10 flex min-w-0 items-center gap-2 ${playHub ? "max-md:order-last max-md:shrink-0" : ""}`}>
                    {!isGuest && !SEASON_3_ENABLED && (
                      <>
                        <AppShellProfileMenu
                          variant="mobile"
                          compactOnPhone={playHub}
                          playerStats={playerStats}
                          authUserCountry={authUser?.country}
                          onRequestLogout={() => setShowLogoutConfirm(true)}
                        />
                        {/* No language switcher on phones: it collided with the profile card; Settings → Language covers it. */}
                      </>
                    )}
                  </div>

                  {/* No ping pill on mobile — it crowded the row / pushed the
                      card down. It stays on desktop and in-match. shrink-0 keeps
                      coins/bell intact. */}
                  <div className="z-10 flex shrink-0 items-center gap-2 max-md:gap-1">
                    {isGuest ? (
                      signInButton
                    ) : (
                      <>
                        {/* The daily streak beside the coins on Play: the Longshot banner now sits under the ranked games. */}
                        {playHub && vm.navbarStreak && (
                          <button
                            type="button"
                            onClick={(event) => openStreakSheet("view", event.currentTarget)}
                            aria-label={t("rewards.streak", { count: vm.navbarStreak.days })}
                            data-header-streak={vm.navbarStreak.days}
                            className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-line/50 ps-2 pe-2.5 text-sm font-black tabular-nums text-white transition-colors hover:bg-line/80 md:hidden"
                          >
                            <Flame className={vm.navbarStreak.days > 0 ? "size-4 fill-brand-yellow text-brand-yellow" : "size-4 text-white/50"} aria-hidden />
                            {vm.navbarStreak.days}
                          </button>
                        )}
                        <AppShellCurrencyPills variant="mobile" coins={navbarCoins} />
                        <NotificationsDropdown badgeCount={bellBadgeCount} />
                        {SEASON_3_ENABLED && (
                          <NavbarAccountMenu
                            variant="mobile"
                            username={playerStats.username}
                            level={playerStats.level}
                            onRequestLogout={() => setShowLogoutConfirm(true)}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Shared page mount: chrome can be responsive, but route children must only mount once. */}
          {/* Below xl the document scrolls. Let the two-column game preview and store sidebar stick to that scrollport. */}
          <div className="min-h-0 flex-1 overflow-y-auto max-xl:has-[[data-store-tabs]]:overflow-visible pb-20 lg:max-xl:has-[[data-play-index-aside]]:overflow-clip md:max-xl:has-[[data-dressing-room]]:overflow-clip xl:overscroll-contain xl:pb-0 xl:scrollbar-hide">
            <ActiveRoomBanner className="px-4 pt-4 xl:px-6" />
            <ActiveGridBanner className="px-4 pt-4 xl:px-6" />
            <div className="hidden xl:block">
              <AppShellBanners variant="desktop" vm={vm} />
            </div>
            <div className="xl:hidden">
              <AppShellBanners variant="mobile" vm={vm} />
            </div>
            <main className={friendsLauncher ? "pb-20 xl:px-6 xl:pt-6" : "xl:p-6"}>{children}</main>
            {!isGuest && <SeasonRecapHost />}
            {/* A season recap shows its board trophies itself: the older ceremony waits until it is done. */}
            {!isGuest && !recapPending && <EventAwardCeremony />}
            {!isGuest && !recapPending && <WlRewardCeremonyHost />}
          </div>
        </div>
      </div>

      {/* MOBILE / TABLET BOTTOM NAV (< xl) */}
      {showNav && (
        <div className="xl:hidden" onClickCapture={guestNavGuard}>
          <AppShellMobileBottomNav
            isPathActive={isPathActive}
            homeHref={homeHref}
            prefetchRoutes={!isGuest}
            socialBadgeCount={socialBadgeCount}
          />
        </div>
      )}

      {(friendsLauncher || friendsChatOnly) && vm.friendsViewer && !vm.leavingLobby && (
        <LiveFriendsLauncher
          key={vm.friendsViewer}
          viewer={vm.friendsViewer}
          requests={vm.incomingFriendRequestCount}
          chatOnly={friendsChatOnly}
        />
      )}

      <AppShellLogoutDialog
        open={showLogoutConfirm}
        onOpenChange={setShowLogoutConfirm}
        onConfirm={handleLogout}
        // Opened from a menu item, not a trigger of its own: a cancelled log-out hands focus back to the menu button.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          [...document.querySelectorAll<HTMLElement>("[data-qb-profile-trigger]")].find((button) => button.getClientRects().length > 0)?.focus();
        }}
      />
    </div>
  );
}
