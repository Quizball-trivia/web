"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GUEST_LOBBIES_ENABLED, RANKED_V2_ENABLED, SEASON_3_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { RankedTicketOffer } from "@/features/store/tickets/RankedTicketOffer";
import { ModeConfirmModal } from "@/components/shared/ModeConfirmModal";
import { FriendPlayModal } from "@/components/shared/FriendPlayModal";
import { TrainingOfferModal } from "@/features/training/components/TrainingOfferModal";
import { AuctionModeModal } from "@/features/auction/components/AuctionModeModal";
import { RankedModeModal } from "@/features/play/RankedModeModal";
import { GameDialog } from "@/features/play/season3/GameDialog";
import { FootballGridModeModal } from "@/features/football-grid/components/FootballGridModeModal";
import { CodenamesModeModal } from "@/features/codenames/CodenamesModeModal";
import { setRoomPreset, writeBoard } from "@/features/codenames/codenames.board";
import type { BoardKind } from "@/features/codenames/codenames.view";
import { PracticeDemo } from "@/features/marketing/public/PracticeLayer";
import { useLocale } from "@/contexts/LocaleContext";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { useAuthStore } from "@/stores/auth.store";
import { useDirectFriendRoom } from "@/features/friend/hooks/useDirectFriendRoom";
import { useIsGuest } from "@/lib/auth/useIsGuest";
import { findPublicGameByModeId, publicGamePath as gamePagePath } from "@/lib/seo/public-games";

export type PlayMode = "ranked" | "friendly" | "solo";

export interface PlayModeFlowOptions {
  onSelectMode: (mode: PlayMode, onRankedBlocked?: (reason: "empty" | "unavailable") => void) => void;
  onCancelRanked?: () => void;
  onRankedGame?: (href: string, onEmpty: () => void) => void;
  /** Opens the normal confirmation modal immediately for deep-linked flows. */
  initialMode?: PlayMode;
  /** If provided, called when ranked card is clicked BEFORE the confirm modal opens.
   *  Return `true` to prevent the confirm modal from showing (i.e. the caller handles it). */
  onRankedIntercept?: () => boolean;
  /** New-player training gate: when `shouldOffer` is true, tapping the ranked card
   *  first offers a guided training match. Skip marks it seen and continues into
   *  the normal ranked confirm flow. */
  trainingOffer?: {
    shouldOffer: boolean;
    onPlayTraining: () => void;
    onSkip: () => void;
  };
  /** Auction tutorial gate: offered before the first "Find opponents" in the Auction dialog; "Training" there starts it directly. */
  auctionTraining?: {
    shouldOffer: boolean;
    onPlay: () => void;
    onSkip: () => void;
  };
  /** Tic Tac Toe tutorial gate — same shape, offered before the first "Find opponent" in the Tic Tac Toe dialog. */
  gridTraining?: {
    shouldOffer: boolean;
    onPlay: () => void;
    onSkip: () => void;
  };
  ticketsRemaining?: number;
}

/**
 * The Play screen's online-mode entries (Ranked, Friendly, Tic Tac Toe, Auction, Codenames): what a tap on each card
 * opens, for members and guests, and the dialogs behind them. Shared by today's mode screen and the Season 3 page.
 */
export function usePlayModeFlows({
  onSelectMode,
  onCancelRanked,
  onRankedGame,
  initialMode,
  onRankedIntercept,
  trainingOffer,
  auctionTraining,
  gridTraining,
  ticketsRemaining,
}: PlayModeFlowOptions) {
  const { t, locale } = useLocale();
  // Ranked and Friendly open the shared confirmation modal. Daily and the
  // optional modes navigate directly or open their own modal.
  const [selectedMode, setSelectedMode] = useState<PlayMode | null>(
    initialMode ?? null,
  );
  const [previousMode, setPreviousMode] = useState(initialMode);
  if (previousMode !== initialMode) {
    setPreviousMode(initialMode);
    setSelectedMode(initialMode ?? null);
  }
  const [emptyGame, setEmptyGame] = useState<string | null>(null);
  const playRanked = (href: string) => {
    if (SEASON_3_ENABLED && onRankedGame) onRankedGame(href, () => setEmptyGame(href));
    else router.push(href);
  };
  const [auctionModalOpen, setAuctionModalOpen] = useState(false);
  const [auctionOfferOpen, setAuctionOfferOpen] = useState(false);
  // The pack chosen before the Tic Tac Toe offer interrupted "Find opponent" — skipping continues with it.
  const [gridOffer, setGridOffer] = useState<{ pack: string } | null>(null);
  const [gridModalOpen, setGridModalOpen] = useState(false);
  const [trainingOfferOpen, setTrainingOfferOpen] = useState(false);

  // Deep-linked flows (`/play?mode=ranked`) open the ranked confirm modal
  // directly via `initialMode`, bypassing the card click. If the new-player
  // training offer is due, swap the confirm modal for the offer. Render-phase
  // state adjustment (React's recommended pattern) — the condition clears
  // itself immediately, and skipping flips `shouldOffer` off before the
  // confirm modal is restored.
  if (!SEASON_3_ENABLED && trainingOffer?.shouldOffer && selectedMode === 'ranked') {
    setSelectedMode(null);
    setTrainingOfferOpen(true);
  }

  const router = useRouter();
  // Guest mode: signed-out visitors browse the Play page and try demos, but any
  // action that needs an account opens the sign-in dialog instead.
  const isGuest = useIsGuest();
  // isGuest is also true while auth is still loading; only a settled anonymous
  // visitor is routed to the public pages (a returning member keeps the modal).
  const authStatus = useAuthStore((state) => state.status);
  const settledGuest = isGuest && authStatus === 'anonymous';
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  // Auction / Tic Tac Toe "Play with friend": straight into a private room in that mode.
  const { startFriendRoom } = useDirectFriendRoom({ onFallback: () => setSelectedMode('friendly') });
  // Guest "vs AI" demo runs the practice engine in a full-screen layer; the
  // /demos gallery is not served on production. Auction / Grid guests go to
  // their public pages.
  const [rankedDemoOpen, setRankedDemoOpen] = useState(false);
  const publicPageFor = (modeId: string) => {
    const game = findPublicGameByModeId(modeId);
    return game?.page ? gamePagePath(game, locale) : undefined;
  };
  // Signed-out visitors go straight to the public Auction / Tic Tac Toe page
  // (owner, 2026-09-16); the mode modal is for members. Ranked is untouched.
  const openAuctionCard = () => {
    if (settledGuest) {
      const href = publicPageFor('auction');
      if (href) { router.push(href); return; }
    }
    setAuctionModalOpen(true);
  };
  const openGridCard = () => {
    if (settledGuest) {
      const href = publicPageFor('grid');
      if (href) { router.push(href); return; }
    }
    setGridModalOpen(true);
  };
  // The hero opens the ranked dialog for everyone (same shape as Auction).
  // Codenames: guests read the public page (it hosts the daily, Words practice and the room link); members get the dialog.
  const [codenamesModalOpen, setCodenamesModalOpen] = useState(false);
  const openCodenamesCard = () => {
    // App routes read the stored language: a player on a localized hub keeps reading in it.
    storage.set(STORAGE_KEYS.LOCALE, locale);
    if (settledGuest) {
      const href = publicPageFor('codenames');
      if (href) { router.push(href); return; }
    }
    setCodenamesModalOpen(true);
  };
  const codenamesRoom = (board: BoardKind) => {
    setRoomPreset(board);
    router.push('/friend/room/new?room=codenames');
  };
  const codenamesDaily = () => {
    writeBoard('pictures');
    router.push('/codenames');
  };
  const openFriendly = () => (isGuest && !GUEST_LOBBIES_ENABLED ? openAuthPrompt() : setSelectedMode('friendly'));
  const [rankedModalOpen, setRankedModalOpen] = useState(false);
  const openRankedFlow = () => setRankedModalOpen(true);
  // "Find opponents": guests sign in; brand-new members get the training offer first. Under the Ranked 2.0 beta,
  // guests go straight to the queue instead — the beta is built for guest playtests (no RP, no tickets).
  const findRankedOpponents = () => {
    setRankedModalOpen(false);
    if (isGuest) {
      // Only a settled guest routes to the beta queue: isGuest is also true while auth is still loading, and a
      // member mid-load must not be sent down the guest path.
      if (settledGuest && RANKED_V2_ENABLED && ZONE_BOT_ENABLED && GUEST_LOBBIES_ENABLED) { router.push('/ranked2'); return; }
      openAuthPrompt();
      return;
    }
    if (onRankedIntercept?.()) return;
    // Season 3: Play goes straight to the match (no training offer, no old-rules confirm); Training stays behind the
    // dialog's "How to play" link.
    if (SEASON_3_ENABLED) {
      onSelectMode('ranked', reason => { if (reason === 'empty') setSelectedMode('ranked'); });
      return;
    }
    if (trainingOffer?.shouldOffer) {
      setTrainingOfferOpen(true);
      return;
    }
    setSelectedMode('ranked');
  };
  // Auction "Training": guests read the public Auction page (it hosts the same tutorial); members start it in place.
  const startAuctionTraining = () => {
    setAuctionModalOpen(false);
    if (isGuest) {
      const href = publicPageFor('auction');
      if (href) router.push(href);
      return;
    }
    auctionTraining?.onPlay();
  };
  const startGridTraining = () => {
    setGridModalOpen(false);
    if (isGuest) {
      const href = publicPageFor('grid');
      if (href) router.push(href);
      return;
    }
    gridTraining?.onPlay();
  };
  // "Training": guests read the public Ranked page (it hosts the same match); members start it in place.
  const startRankedTraining = () => {
    setRankedModalOpen(false);
    if (isGuest) {
      const href = publicPageFor('ranked');
      if (href) { router.push(href); return; }
      setRankedDemoOpen(true);
      return;
    }
    if (trainingOffer) { trainingOffer.onPlayTraining(); return; }
    setRankedDemoOpen(true);
  };

  const handleConfirm = () => {
    if (!selectedMode) return;
    // A ranked deep link can reach this dialog without going through Find opponents.
    if (selectedMode === 'ranked' && isGuest) {
      setSelectedMode(null);
      findRankedOpponents();
      return;
    }
    // Keep the modal OPEN: the PLAY button switches to its starting spinner
    // while onSelectMode does its pre-navigation work (ranked refetches the
    // live wallet before router.push) and the game route loads. Closing the
    // modal here left the play screen with zero feedback for that window,
    // which read as "the tap didn't register". The modal unmounts naturally
    // with the page on navigation.
    onSelectMode(selectedMode, reason => { if (reason === 'unavailable') setSelectedMode(null); });
  };

  const modals = (
    <>
      {emptyGame && <RankedTicketOffer onClose={() => setEmptyGame(null)} />}
      <ModeConfirmModal
        mode={selectedMode !== 'friendly' ? selectedMode : null}
        isOpen={!!selectedMode && selectedMode !== 'friendly'}
        onOpenChange={open => {
          if (open) return;
          if (selectedMode === 'ranked') onCancelRanked?.();
          setSelectedMode(null);
        }}
        onConfirm={handleConfirm}
        ticketsRemaining={ticketsRemaining}
      />
      {/* Friendly opens the dedicated create/join-room modal (prod parity). */}
      <FriendPlayModal
        isOpen={selectedMode === 'friendly'}
        onOpenChange={(open) => !open && setSelectedMode(null)}
      />
      {trainingOffer && (
        <TrainingOfferModal
          isOpen={trainingOfferOpen}
          onOpenChange={setTrainingOfferOpen}
          onPlayTraining={() => {
            setTrainingOfferOpen(false);
            trainingOffer.onPlayTraining();
          }}
          onSkip={() => {
            setTrainingOfferOpen(false);
            trainingOffer.onSkip();
            setSelectedMode('ranked');
          }}
        />
      )}
      <AuctionModeModal
        isOpen={auctionModalOpen}
        onOpenChange={setAuctionModalOpen}
        onCreateRoom={() => {}}
        onFindOnline={() => {
          setAuctionModalOpen(false);
          if (isGuest) {
            openAuthPrompt();
            return;
          }
          if (auctionTraining?.shouldOffer) {
            setAuctionOfferOpen(true);
            return;
          }
          playRanked('/auction');
        }}
        onTraining={startAuctionTraining}
        onPlayWithFriend={isGuest && !GUEST_LOBBIES_ENABLED ? undefined : () => { setAuctionModalOpen(false); void startFriendRoom('auction'); }}
      />
      {auctionTraining && (
        <TrainingOfferModal
          game="auction"
          isOpen={auctionOfferOpen}
          onOpenChange={setAuctionOfferOpen}
          onPlayTraining={() => {
            setAuctionOfferOpen(false);
            auctionTraining.onPlay();
          }}
          onSkip={() => {
            setAuctionOfferOpen(false);
            auctionTraining.onSkip();
            playRanked('/auction');
          }}
        />
      )}
      <CodenamesModeModal
        isOpen={codenamesModalOpen}
        onOpenChange={setCodenamesModalOpen}
        onPlayWithFriend={(board) => { setCodenamesModalOpen(false); codenamesRoom(board); }}
        onDaily={() => { setCodenamesModalOpen(false); codenamesDaily(); }}
      />
      <FootballGridModeModal
        isOpen={gridModalOpen}
        onOpenChange={setGridModalOpen}
        onFindOnline={(pack) => {
          setGridModalOpen(false);
          if (isGuest) {
            openAuthPrompt();
            return;
          }
          if (gridTraining?.shouldOffer) {
            setGridOffer({ pack });
            return;
          }
          playRanked(`/tic-tac-toe?source=matchmaking&pack=${pack}`);
        }}
        onTraining={startGridTraining}
        onPlayWithFriend={isGuest && !GUEST_LOBBIES_ENABLED ? undefined : () => { setGridModalOpen(false); void startFriendRoom('football_grid'); }}
        onSamePhone={() => { setGridModalOpen(false); router.push('/tic-tac-toe/local'); }}
        onDailyGrid={() => { setGridModalOpen(false); router.push('/daily-grid'); }}
      />
      {gridTraining && (
        <TrainingOfferModal
          game="grid"
          isOpen={gridOffer !== null}
          onOpenChange={(open) => { if (!open) setGridOffer(null); }}
          onPlayTraining={() => {
            setGridOffer(null);
            gridTraining.onPlay();
          }}
          onSkip={() => {
            const pack = gridOffer?.pack ?? 'european';
            setGridOffer(null);
            gridTraining.onSkip();
            playRanked(`/tic-tac-toe?source=matchmaking&pack=${pack}`);
          }}
        />
      )}
      {SEASON_3_ENABLED ? (
        <GameDialog
          isOpen={rankedModalOpen}
          onOpenChange={setRankedModalOpen}
          slug="match"
          title={t('playSeason3.quizMatch')}
          description={t('playSeason3.dialog.blurb')}
          onFindOpponent={findRankedOpponents}
          onPlayFriend={() => { setRankedModalOpen(false); openFriendly(); }}
          onHowToPlay={startRankedTraining}
          onTable={() => { setRankedModalOpen(false); router.push('/leaderboard?game=match'); }}
        />
      ) : (
        <RankedModeModal
          isOpen={rankedModalOpen}
          onOpenChange={setRankedModalOpen}
          onFindOpponents={findRankedOpponents}
          onTraining={startRankedTraining}
        />
      )}
      {rankedDemoOpen && (
        <PracticeDemo slug="match" title={t('play.guestDemoCta')} locale={locale} backHref="/play" onExit={() => setRankedDemoOpen(false)} />
      )}
    </>
  );

  return { openRankedFlow, openFriendly, openGridCard, openAuctionCard, openCodenamesCard, rankedDemoOpen, modals };
}
