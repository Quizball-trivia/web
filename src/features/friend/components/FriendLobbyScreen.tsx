"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEnsureGuestPrincipal } from "@/lib/realtime/realtime-principal";
import { ZONE_BOT_ENABLED } from "@/lib/config";
import { CheckCircle2, Loader2, LogOut, Pause, Play, RotateCw, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/useMobile";
import { MobileLobby, useGridNavigation } from "./grid/MobileLobby";
import { ConnectingPitch } from "./grid/ConnectingPitch";
import { WinterPitch } from "./grid/WinterPitch";
import { LobbyHeader } from "./LobbyHeader";
import { LobbySettings } from "./LobbySettings";
import { type FriendLobbyInviteSource, useFriendLobbyLogic } from "../hooks/useFriendLobbyLogic";
import { AlreadyInLobbyModal } from "./AlreadyInLobbyModal";
import { HostStrip, ManagePlayersSheet } from "./host/HostControls";
import { useHostTransfer } from "./host/useHostTransfer";
import { useKickMember } from "./host/useKickMember";
import { InviteFailureScreen } from "./InviteFailureScreen";
import { useLocale } from "@/contexts/LocaleContext";
import { OtherMatchScreen } from "./OtherMatchScreen";
import type { DuelGameId, LobbySeenGame, RoomGameId } from "@/lib/realtime/socket.types";
import { auctionRoomSize, canHostStart, choicePlayable, lobbyModeCapabilities, settingsChoiceKey } from "@/lib/lobby/lobbyModes";
import { useAuctionFriendlyOptions, type AuctionFriendlyPack } from "@/lib/queries/auctionFriendly.queries";
import { useAuctionPackAsks } from "@/features/auction-packs/useAuctionPackAsks";
import { toast } from "sonner";

type ShownGame = { lobbyId: string | null; choiceKey: string; game: LobbySeenGame };
/** Longer than the server may itself wait for the room's lock (3.5 s) before it applies a change. */
const SETTINGS_CONFIRM_TIMEOUT_MS = 6_000;
const NO_PACKS: AuctionFriendlyPack[] = [];

interface FriendLobbyScreenProps {
  roomCode: string;
  isHost: boolean;
  inviteSource?: FriendLobbyInviteSource;
  /** `/friend/room/new?duel=<game>`: open the new room as a duel of that game. */
  newRoomDuelGame?: DuelGameId | null;
  /** `/friend/room/new?room=<game>`: open the new room as that room game. */
  newRoomRoomGame?: RoomGameId | null;
  /** `/friend/room/new?game=auction|football_grid`: open the new room in that game. */
  newRoomGameMode?: "auction" | "football_grid" | null;
}

export function FriendLobbyScreen({ roomCode, isHost, inviteSource, newRoomDuelGame, newRoomRoomGame, newRoomGameMode }: FriendLobbyScreenProps) {
  const { t, locale } = useLocale();
  useEnsureGuestPrincipal(locale);
  const {
    lobby,
    isAuctionLobby,
    isFootballGridLobby,
    isDuelLobby,
    isSittingOutRoomGame,
    members,
    lobbyCode,
    isResolvingInvite,
    isPreparingMatch,
    isInOtherMatch,
    roomHandoffStalled,
    inviteJoinFailure,
    targetInviteCode,
    me,
    h2hSummary,
    allCategories,
    settingsErrorVersion,
    settingsRefusedVersion,
    isStartingMatch,
    isLeaving,
    optimisticReady,
    actions
  } = useFriendLobbyLogic({ roomCode, isHost, inviteSource, newRoomDuelGame, newRoomRoomGame, newRoomGameMode });
  const displayedReady = optimisticReady ?? me?.isReady ?? false;
  const lobbyId = lobby?.lobbyId ?? null;
  const serverChoiceKey = settingsChoiceKey(lobby?.settings);
  // A game change the server never answered counts as refused: it bumps this, which rolls the settings screen back.
  const [abandonedVersion, setAbandonedVersion] = useState(0);
  const rollbackVersion = settingsErrorVersion + abandonedVersion;
  // The same for a room game's own options (Football Draft) that the server never answered.
  const handleSettingsAbandoned = useCallback(() => {
    setAbandonedVersion((version) => version + 1);
    toast.error(t("friend.toastLobbyError"));
  }, [t]);
  // What the settings screen shows and whether it still has changes on their way (see LobbySettings).
  const [shownGame, setShownGame] = useState<ShownGame | null>(null);
  const [settingsBusy, setSettingsBusy] = useState(false);
  // The same two for the click handlers: a click right behind a change must see it before the next render does.
  const shownGameRef = useRef<ShownGame | null>(null);
  const settingsBusyRef = useRef(false);
  const handleGameShown = useCallback((shown: ShownGame | null) => {
    shownGameRef.current = shown;
    setShownGame((current) => (current?.lobbyId === shown?.lobbyId && current?.choiceKey === shown?.choiceKey ? current : shown));
    // The settings screen went away (the match is being prepared): that confirms nothing.
    if (shown === null) setReadyHeld(null);
  }, []);
  // What Ready and Start tell the server they were pressed on: the game on this screen, in this room.
  const seenNow = () => (shownGameRef.current?.lobbyId === lobbyId ? shownGameRef.current.game : null);
  const handleSettingsBusy = useCallback((busy: boolean) => {
    settingsBusyRef.current = busy;
    setSettingsBusy(busy);
  }, []);
  // The screen shows a game the server does not hold (yet): a Ready or a Start now would be for the other game.
  const gameUnconfirmed = (shown: ShownGame | null) => shown !== null && shown.lobbyId === lobbyId && shown.choiceKey !== serverChoiceKey;
  const unconfirmedGame = gameUnconfirmed(shownGame) ? shownGame!.choiceKey : null;
  const holding = unconfirmedGame !== null || settingsBusy;
  const isHolding = () => gameUnconfirmed(shownGameRef.current) || settingsBusyRef.current;
  useEffect(() => {
    if (unconfirmedGame === null) return;
    const timer = setTimeout(() => {
      shownGameRef.current = null;
      setShownGame(null);
      setAbandonedVersion((version) => version + 1);
      toast.error(t("friend.toastLobbyError"));
    }, SETTINGS_CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [lobbyId, serverChoiceKey, t, unconfirmedGame]);

  // A Ready pressed meanwhile is held, and sent as "ready" for the game it was pressed on once the screen and the
  // server agree. It is dropped when the change is (refused or abandoned), when another game is chosen after it, or
  // when the room it was pressed in is no longer there to ready in.
  const [readyHeld, setReadyHeld] = useState<{ lobbyId: string; rollbackVersion: number; shown: ShownGame | null } | null>(null);
  const heldValid = Boolean(
    readyHeld && lobby && me && readyHeld.lobbyId === lobby.lobbyId && readyHeld.rollbackVersion === rollbackVersion
      && (readyHeld.shown?.choiceKey ?? null) === (shownGame?.lobbyId === lobbyId ? shownGame.choiceKey : null)
      && lobby.status === "waiting" && !displayedReady && !isSittingOutRoomGame && !isPreparingMatch && !isStartingMatch
  );
  const sentHeldRef = useRef<object | null>(null);
  const handleSetReady = actions.handleSetReady;
  useEffect(() => {
    if (!readyHeld || (heldValid && holding)) return;
    if (heldValid && sentHeldRef.current !== readyHeld) {
      sentHeldRef.current = readyHeld;
      handleSetReady(true, readyHeld.shown?.game);
    }
    const timer = setTimeout(() => setReadyHeld((held) => (held === readyHeld ? null : held)), 0);
    return () => clearTimeout(timer);
    // handleSetReady is the one of the render that found the wait over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyHeld, heldValid, holding]);
  // A double-click is one press: its second click (the browser counts it as click 2) would undo the Ready just sent.
  const handleReadyClick = (event?: { detail?: number }) => {
    if ((event?.detail ?? 0) > 1) return;
    if (heldValid) setReadyHeld(null);
    else if (lobby && !displayedReady && isHolding()) {
      const shown = shownGameRef.current?.lobbyId === lobbyId ? shownGameRef.current : null;
      setReadyHeld({ lobbyId: lobby.lobbyId, rollbackVersion, shown });
    }
    else actions.handleReadyToggle(seenNow());
  };
  const handleStartClick = () => {
    if (!isHolding()) actions.handleStartMatch(seenNow());
  };
  // Host has local `isStartingMatch`; non-host members infer "preparing"
  // from the broadcast lobby status flipping to "active" (server emits this
  // right after creating the match, before the match-start countdown fires).
  const matchIsStarting = isStartingMatch || (lobby?.status === "active" && !isSittingOutRoomGame);

  const settings = lobby?.settings;
  const modeCaps = lobbyModeCapabilities(settings?.gameMode);
  const isCurrentHost = me?.isHost ?? (isHost && roomCode.trim().toLowerCase() === "new");
  const readyButton = useRef<HTMLButtonElement>(null);
  const hostedRoom = useRef<string | null>(null);
  useEffect(() => {
    // The acknowledgement and the roster update can arrive in either order. The host controls
    // disappear on the roster update, even if the sheet already restored focus to its opener.
    const handedOver = lobbyId && hostedRoom.current === lobbyId && me?.isHost === false;
    hostedRoom.current = me?.isHost ? lobbyId : null;
    const focused = document.activeElement;
    if (handedOver && (focused === document.body || focused?.closest("[data-manage-players-sheet]"))) {
      readyButton.current?.focus();
    }
  }, [lobbyId, me?.isHost]);
  const mobile = useIsMobile();
  const [paused, setPaused] = useState(false);
  const navigation = useGridNavigation(isCurrentHost);
  const hostTransfer = useHostTransfer(lobby?.lobbyId ?? null, me?.userId ?? null, members);
  const kickMember = useKickMember(lobby?.lobbyId ?? null, members, actions.noteRemoval);
  /** Open with the member tapped on the roster (or nobody, from "Manage players"). */
  const [hostSheet, setHostSheet] = useState<{ initial: string | null } | null>(null);
  const canManagePlayers = isCurrentHost && lobby?.status === "waiting" && members.length > 1;
  // Nobody left to manage: closed for good, not waiting to reopen when the next player walks in.
  if (hostSheet !== null && !canManagePlayers) setHostSheet(null);
  // The control that opened the sheet can leave with the removed player (their own row, or "Manage players" once nobody
  // else is left), in the answer's render or in the room update after it: focus then goes to Ready.
  const removedRef = useRef<string | null>(null);
  const closeSheetAfterRemoval = (userId: string) => {
    removedRef.current = userId;
    setHostSheet(null);
  };
  useEffect(() => {
    // Settled only by the room update that drops them, once: a later change must not move the focus.
    if (!removedRef.current || hostSheet !== null || members.some((member) => member.userId === removedRef.current)) return;
    const timer = window.setTimeout(() => {
      removedRef.current = null;
      if (document.activeElement === document.body) readyButton.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hostSheet, members]);
  const pickHost = canManagePlayers ? (userId: string) => setHostSheet({ initial: userId }) : undefined;
  const hostStrip = lobby ? <HostStrip members={members} myUserId={me?.userId ?? null} onManage={() => setHostSheet({ initial: null })} /> : null;
  const allReady = members.length > 0 && members.every((member) => member.isReady);
  const isPartyMode =
    settings?.gameMode === "friendly_party_quiz" || (members.length > 2 && modeCaps.promotesToPartyQuiz);
  // How big an auction room is, is the server's call (Auction 2.0: the room is the table, 2 to 10; legacy: 3 seats
  // with bots). Asked for every room, so a bigger room can be offered the auction; the answer also carries what its host may set.
  const auctionOptionsQuery = useAuctionFriendlyOptions(Boolean(settings));
  const auctionOptions = auctionOptionsQuery.data ?? null;
  const auctionRoom = auctionRoomSize(auctionOptions, settings?.gameMode === "auction" ? members.length : 0);
  const showRoomSetup = () => navigation.picker.setOpen(false);
  useAuctionPackAsks(lobby?.lobbyId ?? null, isCurrentHost && settings?.gameMode === "auction", auctionOptions?.packs ?? NO_PACKS, showRoomSetup);
  // Seats shown by mode (lib/lobby/lobbyModes): party quiz 6, auction as above, every 1v1 mode 2.
  // Null while an auction room's size is still being asked for: the legacy three seats would be a wrong number.
  const lobbyMaxMembers = settings?.gameMode === "auction" && auctionOptionsQuery.isLoading ? null
    : settings ? choicePlayable(settings, auctionRoom) : modeCaps.playable;
  // Auction, grid and duels bring their own content: lobby quiz categories do not apply.
  const hasFriendlyCategories =
    !modeCaps.needsCategories ||
    settings?.friendlyRandom ||
    Boolean(settings?.friendlyCategoryAId);
  // A host alone in a zone-match room may start against the server bot (flag-gated; the server enforces it too).
  const soloVsBot =
    ZONE_BOT_ENABLED && settings?.gameMode === "room_game" && settings?.roomGame === "zone_match" && members.length === 1;
  const readyCopy = soloVsBot
    ? t("friend.readyCopyVsBot")
    : isAuctionLobby
    ? t("friend.readyCopyAuction")
    : isFootballGridLobby
      ? t("friend.readyCopyFootballGrid")
    : isDuelLobby
      ? t("friend.readyCopyDuel")
    : settings?.gameMode === "room_game"
      ? t(choicePlayable(settings) === 2 ? "friend.readyCopyDuel" : choicePlayable(settings) === 4 ? "friend.readyCopyRoomGameUpTo4" : choicePlayable(settings) === 8 ? "friend.readyCopyRoomGameUpTo8" : "friend.readyCopyRoomGame")
    : settings?.gameMode === "ranked_sim"
      ? t("friend.readyCopyRanked")
      : isPartyMode
        ? t("friend.readyCopyParty")
        : t("friend.readyCopyClassic");
  const isHostStartableMode = Boolean(settings) && modeCaps.hostStart !== null;
  const canStartMatch =
    Boolean(
      isCurrentHost &&
        allReady &&
        lobby?.status === "waiting" &&
        (canHostStart(settings?.gameMode, members.length, settings?.roomGame, auctionRoom) || soloVsBot) &&
        hasFriendlyCategories &&
        !isStartingMatch &&
        // Not while the settings screen shows a game the server has not confirmed: it would start the other one.
        !holding
    );
  const startLabel = isAuctionLobby
    ? t("friend.startAuction")
    : isFootballGridLobby
      ? t("friend.startFootballGrid")
    : isDuelLobby
      ? t("friend.startDuel")
    : soloVsBot
      ? t("friend.startVsBot")
    : settings?.gameMode === "room_game"
      ? t("friend.startRoomGame")
    : isPartyMode
      ? t("friend.startPartyQuiz")
      : t("friend.startMatch");
  const statusCopy = isSittingOutRoomGame
    ? t("friend.roomGameInProgress")
    : isAuctionLobby
    ? members.length < auctionRoom.min
      ? t("friend.waitingMorePlayers")
      : allReady
      ? t("friend.everyoneReady")
      : t("friend.waitingEveryoneReady")
    : allReady
    ? isPartyMode || settings?.gameMode === "room_game"
      ? t("friend.everyoneReady")
      : t("friend.bothPlayersReady")
    : members.length <= 1
      ? soloVsBot
        ? t("friend.readyCopyVsBot")
        : t("friend.waitingMorePlayers")
      : isPartyMode || settings?.gameMode === "room_game"
        ? t("friend.waitingEveryoneReady")
        : t("friend.waitingBothReady");

  const poppins = "'Poppins', sans-serif";

  if (isInOtherMatch) return <OtherMatchScreen />;

  if (isPreparingMatch && roomHandoffStalled) {
    // The match started but this screen never heard where to go: say so and offer a way on, never an endless spinner.
    return (
      <div className="container mx-auto max-w-5xl px-3 py-6 animate-in fade-in lg:px-0">
        <div className="flex min-h-[420px] flex-col items-center justify-center gap-5 rounded-[20px] border border-white/10 bg-white/[0.03] px-6 text-center">
          <div className="space-y-2">
            <h1
              className="text-white uppercase"
              style={{ fontFamily: poppins, fontWeight: 700, fontSize: 24, letterSpacing: '0.04em' }}
            >
              {t("friend.handoffStalledTitle")}
            </h1>
            <p className="max-w-sm text-sm text-white/65" style={{ fontFamily: poppins }}>
              {t("friend.handoffStalledText")}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              onClick={actions.handleRoomHandoffRetry}
              className="flex h-12 items-center justify-center gap-2 rounded-[16px] bg-brand-blue px-5 text-white uppercase transition-all hover:bg-brand-blue/90 active:scale-[0.98]"
              style={{ fontFamily: poppins, fontWeight: 600, fontSize: 13, letterSpacing: '0.04em' }}
            >
              <RotateCw className="size-4" />
              {t("friend.handoffRetry")}
            </button>
            <button
              onClick={actions.handleRoomHandoffExit}
              className="flex h-12 items-center justify-center gap-2 rounded-[16px] bg-brand-red px-5 text-white uppercase transition-all hover:bg-brand-red/90 active:scale-[0.98]"
              style={{ fontFamily: poppins, fontWeight: 600, fontSize: 13, letterSpacing: '0.04em' }}
            >
              <LogOut className="size-4" />
              {t("friend.handoffExit")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isPreparingMatch) {
    return (
      <div className="container mx-auto max-w-5xl px-3 py-6 animate-in fade-in lg:px-0">
        <div className="flex min-h-[420px] flex-col items-center justify-center gap-5 rounded-[20px] border border-white/10 bg-white/[0.03] px-6 text-center">
          <Loader2 className="size-9 animate-spin text-brand-yellow" />
          <div className="space-y-2">
            <h1
              className="text-white uppercase"
              style={{ fontFamily: poppins, fontWeight: 700, fontSize: 24, letterSpacing: '0.04em' }}
            >
              {t("friend.preparingMatchSpinner")}
            </h1>
            <p
              className="text-white/55 uppercase"
              style={{ fontFamily: poppins, fontWeight: 600, fontSize: 12, letterSpacing: '0.08em' }}
            >
              {t("friend.matchHandoffDescription")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isResolvingInvite) {
    return (
      <div className="container mx-auto max-w-5xl px-3 py-6 lg:px-0">
        <ConnectingPitch message={t("friend.joiningCode", { code: targetInviteCode ?? lobbyCode })} />
        <button onClick={actions.handleLeaveLobby}
          className="mt-4 flex h-12 items-center gap-2 rounded-[16px] bg-brand-red px-5 text-sm font-semibold text-white">
          <LogOut className="size-4" />
          {t("friend.leaveLobby")}
        </button>
      </div>
    );
  }

  if (inviteJoinFailure) {
    return (
      <InviteFailureScreen failure={inviteJoinFailure} code={inviteJoinFailure.inviteCode || targetInviteCode || lobbyCode}
        onRetry={actions.handleInviteRetry} onBack={actions.handleInviteBack} onSignUp={actions.handleInviteSignUp}
        onNewRoom={actions.handleInviteNewRoom} onTryAgain={actions.handleInviteTryAgain} />
    );
  }

  // The room itself is not here yet (or no longer): its game, seats and players are unknown, so none are shown.
  if (!lobby || members.length === 0) {
    return (
      <div data-lobby-loading className="container mx-auto max-w-5xl px-3 py-6 lg:px-0">
        <ConnectingPitch message={isLeaving ? t("friend.leavingLobby") : roomCode.trim().toLowerCase() === "new" ? t("friend.creatingRoom") : t("friend.joiningCode", { code: targetInviteCode ?? lobbyCode })} />
        <button onClick={actions.handleLeaveLobby} disabled={isLeaving}
          className="mt-4 flex h-12 items-center gap-2 rounded-[16px] bg-brand-red px-5 text-sm font-semibold text-white disabled:opacity-50">
          <LogOut className="size-4" />
          {t("friend.leaveLobby")}
        </button>
      </div>
    );
  }

  return (
    <div className={mobile ? undefined : "container mx-auto max-w-5xl px-3 py-6 animate-in fade-in space-y-6 lg:px-0"}>

      {!mobile && <LobbyHeader
        rosterScene={members.length ? <>
          <WinterPitch members={members} paused={paused} onPickHost={pickHost} pickLabel={(name) => t("lobbyHost.managePlayer", { name })}/>
          <button type="button" aria-label={t(paused ? "friend.gridPlay" : "friend.gridPause")}
            onClick={() => setPaused(!paused)}
            className="absolute top-2 right-2 grid size-11 place-items-center rounded-xl bg-black/65 text-white">
            {paused ? <Play size={16}/> : <Pause size={16}/>}
          </button>
        </> : <ConnectingPitch message={t("friend.creatingRoom")} />}
        lobbyName={lobby?.displayName}
        lobbyCode={lobbyCode}
        me={me}
        members={members}
        h2hSummary={h2hSummary}
        maxMembers={lobbyMaxMembers}
        onPickHost={pickHost}
      />}

      <ManagePlayersSheet
        open={hostSheet !== null && canManagePlayers}
        members={members}
        myUserId={me?.userId ?? null}
        initial={hostSheet?.initial ?? null}
        busy={hostTransfer.busy || kickMember.removing !== null}
        removing={kickMember.removing}
        onRemove={(userId) => void kickMember.kick(userId).then((done) => { if (done) closeSheetAfterRemoval(userId); })}
        onConfirm={(userId) => void hostTransfer.transfer(userId).then((done) => { if (done) setHostSheet(null); })}
        onClose={() => setHostSheet(null)}
      />

      <LobbySettings
        mobilePicker={mobile ? navigation.picker : undefined}
        isHost={isCurrentHost}
        lobby={lobby}
        categories={allCategories}
        onUpdateSettings={actions.handleUpdateSettings}
        onRoomOptions={actions.handleRoomOptions}
        auctionOptions={auctionOptions}
        settingsErrorVersion={rollbackVersion}
        settingsRefusedVersion={settingsRefusedVersion}
        onSavingChange={handleSettingsBusy}
        onSettingsAbandoned={handleSettingsAbandoned}
        onGameShown={handleGameShown}
        layout={(setup, controls) => mobile ? (
          <MobileLobby navigation={navigation} setup={setup} controls={controls} name={lobby?.displayName}
            code={lobbyCode} members={members} capacity={lobbyMaxMembers} h2h={h2hSummary}
            myUserId={me?.userId ?? null} hostStrip={hostStrip} onPickHost={pickHost}
            host={isCurrentHost} readyButton={readyButton} ready={displayedReady} held={heldValid} onReady={handleReadyClick}
            disabled={!lobby || isSittingOutRoomGame || matchIsStarting}
            status={matchIsStarting ? t("friend.preparingMatchSpinner") : statusCopy}
            onLeave={actions.handleLeaveLobby} leaving={!lobby || isLeaving}
            start={isCurrentHost && isHostStartableMode && allReady && (
              <button onClick={handleStartClick} disabled={!canStartMatch}>
                {isStartingMatch ? t("friend.startingMatch") : startLabel}
              </button>
            )}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">{setup}</div>
            <div className="min-w-0 space-y-4">
              <div className="rounded-[20px]">
                <div
                  className="rounded-[20px] px-7 py-7 space-y-5 lg:mt-5"
                  style={{
                    background: 'linear-gradient(180deg, #1645FF 35%, #1a35a1 100%)',
                  }}
                >
                  <p
                    className="text-white/90"
                    style={{ fontFamily: poppins, fontWeight: 500, fontSize: 13, lineHeight: 1.45 }}
                  >
                    {readyCopy}
                  </p>

                  <button
                    ref={readyButton}
                    onClick={handleReadyClick}
                    disabled={!lobby || isSittingOutRoomGame}
                    aria-busy={heldValid}
                    className={cn(
                      "w-full min-h-14 rounded-[20px] uppercase transition-colors flex items-center justify-center gap-3 py-3 px-4 disabled:opacity-60 active:scale-[0.98]",
                      displayedReady
                        ? "bg-black/30 text-white/70 hover:bg-black/40"
                        : "bg-surface-page text-white hover:bg-surface-page/90"
                    )}
                    style={{
                      fontFamily: poppins,
                      fontWeight: 600,
                      fontSize: 15,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {heldValid ? (
                      <Loader2 className="size-7 shrink-0 animate-spin text-brand-yellow" />
                    ) : (
                      <CheckCircle2
                        className={cn(
                          "size-7 shrink-0",
                          displayedReady ? "text-brand-green-light" : "text-brand-yellow"
                        )}
                        strokeWidth={displayedReady ? 2 : 2.5}
                      />
                    )}
                    <span className="text-center leading-tight">
                      {heldValid ? t("friend.savingSettings") : displayedReady ? t("friend.readyTapToUnready") : t("friend.markReady")}
                    </span>
                  </button>

                  {isHostStartableMode && (
                    <button
                      onClick={handleStartClick}
                      disabled={!canStartMatch}
                      className={cn(
                        "w-full h-14 rounded-[20px] uppercase transition-all flex items-center justify-center gap-2 active:scale-[0.98]",
                        canStartMatch
                          ? "bg-brand-green text-white hover:bg-brand-green-deep"
                          : "bg-black/20 text-white/35 cursor-not-allowed",
                        isStartingMatch && "cursor-wait opacity-90"
                      )}
                      style={{
                        fontFamily: poppins,
                        fontWeight: 600,
                        fontSize: 14,
                        letterSpacing: '0.04em',
                      }}
                    >
                      {isStartingMatch ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          {t("friend.startingMatch")}
                        </>
                      ) : (
                        startLabel
                      )}
                    </button>
                  )}

                  {matchIsStarting && (
                    <div className="bg-black/30 rounded-[14px] py-2 px-3 text-center animate-pulse flex items-center justify-center gap-2">
                      <Loader2 className="size-4 animate-spin text-brand-yellow" />
                      <span
                        className="text-brand-yellow uppercase"
                        style={{ fontFamily: poppins, fontWeight: 600, fontSize: 11, letterSpacing: '0.1em' }}
                      >
                        {t("friend.preparingMatchSpinner")}
                      </span>
                    </div>
                  )}

                  {canManagePlayers && (
                    <button
                      type="button"
                      data-manage-players=""
                      onClick={() => setHostSheet({ initial: null })}
                      className="w-full h-12 rounded-[20px] bg-brand-yellow text-black uppercase transition-[filter] hover:brightness-105 flex items-center justify-center gap-2 active:scale-[0.98]"
                      style={{ fontFamily: poppins, fontWeight: 600, fontSize: 13, letterSpacing: '0.04em' }}
                    >
                      <Users className="size-4" strokeWidth={2.5} />
                      {t("lobbyHost.managePlayers")}
                    </button>
                  )}

                  <button
                    onClick={actions.handleLeaveLobby}
                    disabled={!lobby || isLeaving}
                    aria-busy={isLeaving}
                    className="w-full h-12 rounded-[20px] bg-brand-red text-white uppercase transition-all hover:bg-brand-red/90 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98]"
                    style={{ fontFamily: poppins, fontWeight: 600, fontSize: 13, letterSpacing: '0.04em' }}
                  >
                    {isLeaving ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        {t("friend.leavingLobby")}
                      </>
                    ) : (
                      <>
                        <LogOut className="size-4" />
                        {t("friend.leaveLobby")}
                      </>
                    )}
                  </button>

                  <div className="py-1 text-center">
                    <span
                      className={cn(
                        "uppercase",
                        allReady ? "text-brand-green-light" : "text-white/80"
                      )}
                      style={{ fontFamily: poppins, fontWeight: 600, fontSize: 11, letterSpacing: '0.1em' }}
                    >
                      {statusCopy}
                    </span>
                  </div>
                </div>
              </div>
              {controls}
            </div>
          </div>
        )}
      />

      <AlreadyInLobbyModal
        currentLobbyCode={lobby?.inviteCode ?? null}
      />
    </div>
  );
}
